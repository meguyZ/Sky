#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde_json::{json, Value};
use std::fs;
use std::io::{BufRead, BufReader, Write};
use std::path::PathBuf;
use std::os::windows::process::CommandExt;
use std::process::{Child, Command, Stdio};
use std::sync::{Arc, Mutex};
use std::thread;
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder};
use tao::window::WindowBuilder;
use wry::WebViewBuilder;

enum UserEvent {
    WinCmd(String),
}

struct AppState {
    root: PathBuf,
    logs: Vec<Value>,
    bridge: Option<Child>,
    api_base: String,
}

impl AppState {
    fn add_log(&mut self, kind: &str, text: &str) {
        self.logs.push(json!({
            "ts": "now",
            "type": kind,
            "text": text,
        }));
        if self.logs.len() > 500 {
            let drain = self.logs.len() - 500;
            self.logs.drain(0..drain);
        }
    }

    fn send_bridge(&mut self, cmd_json: &str) -> Result<Value, String> {
        if self.bridge.is_none() {
            let exe = self.root.join("QuorumAPI").join("QuorumBridge.exe");
            let child = Command::new(exe)
                .args(["daemon", &self.api_base])
                .current_dir(self.root.join("QuorumAPI"))
                .creation_flags(0x08000000)
                .stdin(Stdio::piped())
                .stdout(Stdio::piped())
                .spawn()
                .map_err(|e| e.to_string())?;
            self.bridge = Some(child);
        }
        if let Some(ref mut child) = self.bridge {
            if let Some(ref mut stdin) = child.stdin {
                writeln!(stdin, "{}", cmd_json).map_err(|e| e.to_string())?;
                stdin.flush().map_err(|e| e.to_string())?;
            }
            if let Some(ref mut stdout) = child.stdout {
                let mut reader = BufReader::new(stdout);
                let mut line = String::new();
                reader.read_line(&mut line).map_err(|e| e.to_string())?;
                return serde_json::from_str(&line).map_err(|e| e.to_string());
            }
        }
        Err("Bridge unavailable".into())
    }
}

fn list_dir(dir: &PathBuf) -> Vec<String> {
    let mut out = Vec::new();
    if let Ok(entries) = fs::read_dir(dir) {
        for e in entries.flatten() {
            if e.path().is_file() {
                if let Some(s) = e.file_name().to_str() {
                    out.push(s.to_string());
                }
            }
        }
    }
    out.sort();
    out
}

fn start_http_server(state: Arc<Mutex<AppState>>) -> u16 {
    let server = tiny_http::Server::http("127.0.0.1:38225")
        .or_else(|_| tiny_http::Server::http("127.0.0.1:0"))
        .expect("Failed to bind HTTP server");
    let port = server.server_addr().to_ip().map(|a| a.port()).unwrap_or(38225);
    thread::spawn(move || {
        for mut req in server.incoming_requests() {
            let url = req.url().to_string();
            let path_only = url.split('?').next().unwrap_or("/");
            let method = req.method().as_str().to_string();

            let mut body_str = String::new();
            let _ = req.as_reader().read_to_string(&mut body_str);

            if path_only == "/api/health" {
                let resp = tiny_http::Response::from_string(r#"{"ok":true}"#)
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/state" && method == "GET" {
                let st = state.lock().unwrap();
                let settings_raw = fs::read_to_string(st.root.join("settings.json")).unwrap_or_else(|_| "{}".into());
                let settings: Value = serde_json::from_str(&settings_raw).unwrap_or(json!({}));
                let payload = json!({
                    "settings": settings,
                    "mcpStatus": { "listening": true, "port": 8226 },
                    "scripts": list_dir(&st.root.join("scripts")),
                    "autoexec": list_dir(&st.root.join("autoexec")),
                    "logs": st.logs,
                });
                let resp = tiny_http::Response::from_string(payload.to_string())
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/roblox-status" && method == "GET" {
                let out = Command::new("tasklist").args(["/FI", "IMAGENAME eq RobloxPlayerBeta.exe"]).output();
                let running = out.map(|o| String::from_utf8_lossy(&o.stdout).contains("RobloxPlayerBeta.exe")).unwrap_or(false);
                let resp = tiny_http::Response::from_string(json!({ "running": running }).to_string())
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/scripthub" && method == "GET" {
                let q = url.split("q=").nth(1).unwrap_or("").split('&').next().unwrap_or("");
                let api_url = if q.is_empty() {
                    "https://scriptblox.com/api/script/fetch?page=1".to_string()
                } else {
                    format!("https://scriptblox.com/api/script/search?q={}&page=1", q)
                };
                let ps = format!("(Invoke-WebRequest -Uri '{}' -UseBasicParsing).Content", api_url.replace('\'', ""));
                let out = Command::new("powershell")
                    .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &ps])
                    .output();
                let body = out.map(|o| String::from_utf8_lossy(&o.stdout).to_string()).unwrap_or_else(|_| "{}".into());
                let resp = tiny_http::Response::from_string(body)
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json; charset=utf-8"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/self-update" && method == "POST" {
                let ps = r#"$u='https://github.com/meguyZ/Sky/releases/latest/download/SkySetup.exe'; $p=Join-Path $env:TEMP 'SkySetup.exe'; Invoke-WebRequest -Uri $u -OutFile $p -UseBasicParsing; Start-Process $p"#;
                let _ = Command::new("powershell")
                    .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", ps])
                    .spawn();
                let resp = tiny_http::Response::from_string(r#"{"ok":true}"#)
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/kill-roblox" && method == "POST" {
                let _ = Command::new("taskkill").args(["/F", "/IM", "RobloxPlayerBeta.exe"]).output();
                let mut st = state.lock().unwrap();
                st.add_log("system", "ปิดเกม Roblox แล้ว");
                let resp = tiny_http::Response::from_string(r#"{"ok":true}"#)
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/set-base" && method == "POST" {
                let v: Value = serde_json::from_str(&body_str).unwrap_or(json!({}));
                let base = v["base"].as_str().unwrap_or("WutWare").to_string();
                let mut st = state.lock().unwrap();
                if st.api_base != base {
                    st.api_base = base.clone();
                    if let Some(mut c) = st.bridge.take() {
                        let _ = c.kill();
                    }
                    st.add_log("system", &format!("เปลี่ยน API เป็น {} แล้ว", base));
                }
                let resp = tiny_http::Response::from_string(json!({ "ok": true, "base": base }).to_string())
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/attach" && method == "POST" {
                let mut st = state.lock().unwrap();
                let res = st.send_bridge(r#"{"cmd":"attach"}"#);
                let out = match res {
                    Ok(v) => {
                        if v["ok"].as_bool() == Some(true) {
                            st.add_log("system", "เชื่อมต่อสำเร็จ");
                            // Auto-Execute scripts in autoexec/
                            let auto_dir = st.root.join("autoexec");
                            for name in list_dir(&auto_dir) {
                                if let Ok(code) = fs::read_to_string(auto_dir.join(&name)) {
                                    let tmp = st.root.join("QuorumAPI").join("_exec_tmp.luau");
                                    let _ = fs::write(&tmp, &code);
                                    let cmd = json!({ "cmd": "execute", "file": tmp.to_string_lossy() }).to_string();
                                    let _ = st.send_bridge(&cmd);
                                    st.add_log("system", &format!("รันอัตโนมัติ \"{}\" แล้ว", name));
                                }
                            }
                        } else {
                            st.add_log("error", "เชื่อมต่อไม่สำเร็จ (กรุณาเปิดเกมก่อน)");
                        }
                        v
                    }
                    Err(e) => {
                        st.add_log("error", &e);
                        json!({ "ok": false, "error": e })
                    }
                };
                let resp = tiny_http::Response::from_string(out.to_string())
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/execute" && method == "POST" {
                let v: Value = serde_json::from_str(&body_str).unwrap_or(json!({}));
                let name = v["name"].as_str().unwrap_or("untitled").to_string();
                let code = v["code"].as_str().unwrap_or("").to_string();
                let mut st = state.lock().unwrap();
                let tmp = st.root.join("QuorumAPI").join("_exec_tmp.luau");
                let _ = fs::write(&tmp, &code);
                let cmd = json!({ "cmd": "execute", "file": tmp.to_string_lossy() }).to_string();
                let out = match st.send_bridge(&cmd) {
                    Ok(r) => {
                        if r["ok"].as_bool() == Some(true) {
                            st.add_log("system", &format!("รัน \"{}\" แล้ว", name));
                        } else {
                            st.add_log("error", &format!("รัน \"{}\" ไม่สำเร็จ", name));
                        }
                        r
                    }
                    Err(e) => {
                        st.add_log("error", &e);
                        json!({ "ok": false, "error": e })
                    }
                };
                let resp = tiny_http::Response::from_string(out.to_string())
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/console/log" && method == "POST" {
                let v: Value = serde_json::from_str(&body_str).unwrap_or(json!({}));
                let mut st = state.lock().unwrap();
                st.add_log(v["type"].as_str().unwrap_or("output"), v["text"].as_str().unwrap_or(""));
                let resp = tiny_http::Response::from_string(json!({ "logs": st.logs }).to_string())
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/console/clear" && method == "POST" {
                let mut st = state.lock().unwrap();
                st.logs.clear();
                let resp = tiny_http::Response::from_string(json!({ "logs": st.logs }).to_string())
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/scripts/save" && method == "POST" {
                let v: Value = serde_json::from_str(&body_str).unwrap_or(json!({}));
                let folder = if v["folder"].as_str() == Some("autoexec") { "autoexec" } else { "scripts" };
                let name = v["name"].as_str().unwrap_or("untitled.luau");
                let content = v["content"].as_str().unwrap_or("");
                let mut st = state.lock().unwrap();
                let dir = st.root.join(folder);
                let _ = fs::create_dir_all(&dir);
                let _ = fs::write(dir.join(name), content);
                st.add_log("system", &format!("บันทึกสคริปต์ \"{}\" เรียบร้อยแล้ว", name));
                let payload = json!({
                    "ok": true,
                    "name": name,
                    "scripts": list_dir(&st.root.join("scripts")),
                    "autoexec": list_dir(&st.root.join("autoexec")),
                });
                let resp = tiny_http::Response::from_string(payload.to_string())
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/scripts/delete" && method == "POST" {
                let v: Value = serde_json::from_str(&body_str).unwrap_or(json!({}));
                let folder = if v["folder"].as_str() == Some("autoexec") { "autoexec" } else { "scripts" };
                let name = v["name"].as_str().unwrap_or("");
                let st = state.lock().unwrap();
                let _ = fs::remove_file(st.root.join(folder).join(name));
                let payload = json!({
                    "ok": true,
                    "scripts": list_dir(&st.root.join("scripts")),
                    "autoexec": list_dir(&st.root.join("autoexec")),
                });
                let resp = tiny_http::Response::from_string(payload.to_string())
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only == "/api/settings" && method == "POST" {
                let patch: Value = serde_json::from_str(&body_str).unwrap_or(json!({}));
                let st = state.lock().unwrap();
                let settings_path = st.root.join("settings.json");
                let mut cur: Value = fs::read_to_string(&settings_path)
                    .ok()
                    .and_then(|s| serde_json::from_str(&s).ok())
                    .unwrap_or(json!({}));
                if let (Some(c_obj), Some(p_obj)) = (cur.as_object_mut(), patch.as_object()) {
                    for (k, val) in p_obj {
                        c_obj.insert(k.clone(), val.clone());
                    }
                }
                let _ = fs::write(&settings_path, serde_json::to_string_pretty(&cur).unwrap_or_default());
                let payload = json!({ "settings": cur, "mcpStatus": { "listening": true, "port": 8226 } });
                let resp = tiny_http::Response::from_string(payload.to_string())
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            if path_only.starts_with("/api/") {
                let resp = tiny_http::Response::from_string(r#"{"ok":true}"#)
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], &b"application/json"[..]).unwrap());
                let _ = req.respond(resp);
                continue;
            }

            // Static files from public/
            let rel = if path_only == "/" { "index.html" } else { path_only.trim_start_matches('/') };
            let st = state.lock().unwrap();
            let file_path = st.root.join("public").join(rel);
            drop(st);

            if let Ok(bytes) = fs::read(&file_path) {
                let mime = if rel.ends_with(".html") {
                    "text/html; charset=utf-8"
                } else if rel.ends_with(".css") {
                    "text/css; charset=utf-8"
                } else if rel.ends_with(".js") {
                    "application/javascript; charset=utf-8"
                } else if rel.ends_with(".png") {
                    "image/png"
                } else {
                    "application/octet-stream"
                };
                let resp = tiny_http::Response::from_data(bytes)
                    .with_header(tiny_http::Header::from_bytes(&b"Content-Type"[..], mime.as_bytes()).unwrap());
                let _ = req.respond(resp);
            } else {
                let _ = req.respond(tiny_http::Response::from_string("Not found").with_status_code(404));
            }
        }
    });
    port
}

fn resolve_root() -> PathBuf {
    if let Ok(exe) = std::env::current_exe() {
        if let Some(dir) = exe.parent() {
            if dir.join("public").exists() {
                return dir.to_path_buf();
            }
        }
    }
    let cwd = std::env::current_dir().unwrap_or_else(|_| PathBuf::from("."));
    if cwd.join("public").exists() {
        return cwd;
    }
    PathBuf::from(r"C:\Users\meguy\.gemini\antigravity\scratch\SkyRustWeb")
}

fn main() -> wry::Result<()> {
    let root = resolve_root();
    let state = Arc::new(Mutex::new(AppState {
        root,
        logs: vec![json!({ "ts": "now", "type": "system", "text": "พร้อมใช้งานแล้ว" })],
        bridge: None,
        api_base: "Rosemary".to_string(),
    }));

    let port = start_http_server(Arc::clone(&state));
    let app_url = format!("http://127.0.0.1:{}", port);

    // Discord Rich Presence (best-effort, non-blocking)
    thread::spawn(|| {
        if let Ok(mut pipe) = fs::OpenOptions::new().read(true).write(true).open(r"\\.\pipe\discord-ipc-0") {
            let hs = r#"{"v":1,"client_id":"1318000000000000000"}"#.as_bytes();
            let mut pkt = Vec::with_capacity(8 + hs.len());
            pkt.extend_from_slice(&0u32.to_le_bytes());
            pkt.extend_from_slice(&(hs.len() as u32).to_le_bytes());
            pkt.extend_from_slice(hs);
            let _ = pipe.write_all(&pkt);
            let act = r#"{"cmd":"SET_ACTIVITY","args":{"pid":1,"activity":{"details":"Sky — Luau Editor","state":"Ready"}},"nonce":"1"}"#.as_bytes();
            let mut pkt2 = Vec::with_capacity(8 + act.len());
            pkt2.extend_from_slice(&1u32.to_le_bytes());
            pkt2.extend_from_slice(&(act.len() as u32).to_le_bytes());
            pkt2.extend_from_slice(act);
            let _ = pipe.write_all(&pkt2);
        }
    });

    let event_loop = EventLoopBuilder::<UserEvent>::with_user_event().build();
    let proxy = event_loop.create_proxy();

    let window = WindowBuilder::new()
        .with_title("Sky")
        .with_inner_size(tao::dpi::LogicalSize::new(880.0, 560.0))
        .with_decorations(false)
        .build(&event_loop)
        .unwrap();

    let _webview = WebViewBuilder::new()
        .with_url(&app_url)
        .with_ipc_handler(move |req| {
            let _ = proxy.send_event(UserEvent::WinCmd(req.body().to_string()));
        })
        .build(&window)?;

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        match event {
            Event::UserEvent(UserEvent::WinCmd(cmd)) => match cmd.as_str() {
                "min" => window.set_minimized(true),
                "max" => window.set_maximized(!window.is_maximized()),
                "close" => {
                    if let Ok(mut st) = state.lock() {
                        if let Some(mut c) = st.bridge.take() {
                            let _ = c.kill();
                        }
                    }
                    *control_flow = ControlFlow::Exit;
                }
                "drag" => {
                    let _ = window.drag_window();
                }
                "top_on" => window.set_always_on_top(true),
                "top_off" => window.set_always_on_top(false),
                _ => {}
            },
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                if let Ok(mut st) = state.lock() {
                    if let Some(mut c) = st.bridge.take() {
                        let _ = c.kill();
                    }
                }
                *control_flow = ControlFlow::Exit;
            }
            _ => {}
        }
    });
}
