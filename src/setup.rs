#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use serde_json::{json, Value};
use std::fs;
use std::io::{Cursor, Read, Write};
use std::path::{Path, PathBuf};
use std::os::windows::process::CommandExt;
use std::process::Command;
use std::thread;
use std::time::Instant;
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder};
use tao::window::WindowBuilder;
use wry::WebViewBuilder;

const DIST_ZIP: &[u8] = include_bytes!("../dist.zip");
const SETUP_HTML: &str = include_str!("setup_ui.html");

enum SetupEvent {
    Ipc(String),
    EvalJs(String),
}

fn default_install_dir() -> PathBuf {
    let base = std::env::var("LOCALAPPDATA").unwrap_or_else(|_| r"C:\Users\Public".into());
    PathBuf::from(base).join("Sky")
}

fn create_shortcut(lnk_path: &Path, target: &Path, work_dir: &Path) {
    let ps = format!(
        "$s=(New-Object -COM WScript.Shell).CreateShortcut('{}');$s.TargetPath='{}';$s.WorkingDirectory='{}';$s.IconLocation='{}';$s.Save()",
        lnk_path.to_string_lossy().replace('\'', "''"),
        target.to_string_lossy().replace('\'', "''"),
        work_dir.to_string_lossy().replace('\'', "''"),
        target.to_string_lossy().replace('\'', "''"),
    );
    let _ = Command::new("powershell")
        .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &ps])
        .creation_flags(0x08000000)
        .output();
}

fn main() -> wry::Result<()> {
    let event_loop = EventLoopBuilder::<SetupEvent>::with_user_event().build();
    let proxy = event_loop.create_proxy();
    let proxy_ipc = event_loop.create_proxy();

    let window = WindowBuilder::new()
        .with_title("Sky Installer")
        .with_inner_size(tao::dpi::LogicalSize::new(620.0, 390.0))
        .with_resizable(false)
        .with_decorations(false)
        .build(&event_loop)
        .unwrap();

    let webview = WebViewBuilder::new()
        .with_html(SETUP_HTML)
        .with_ipc_handler(move |req| {
            let _ = proxy_ipc.send_event(SetupEvent::Ipc(req.body().to_string()));
        })
        .build(&window)?;

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        match event {
            Event::UserEvent(SetupEvent::EvalJs(js)) => {
                let _ = webview.evaluate_script(&js);
            }
            Event::UserEvent(SetupEvent::Ipc(raw)) => {
                let v: Value = serde_json::from_str(&raw).unwrap_or(json!({}));
                let cmd = v["cmd"].as_str().unwrap_or("");
                match cmd {
                    "close" => *control_flow = ControlFlow::Exit,
                    "drag" => {
                        let _ = window.drag_window();
                    }
                    "ready" => {
                        let dir = default_install_dir();
                        let installed = dir.join("Sky.exe").exists();
                        let info = json!({
                            "defaultPath": dir.to_string_lossy(),
                            "installed": installed,
                        });
                        let _ = webview.evaluate_script(&format!("window.__skyInit({});", info));
                    }
                    "open" => {
                        let dir = PathBuf::from(v["path"].as_str().unwrap_or(""));
                        let exe = dir.join("Sky.exe");
                        if exe.exists() {
                            let _ = Command::new(&exe).current_dir(&dir).spawn();
                        }
                        *control_flow = ControlFlow::Exit;
                    }
                    "uninstall" => {
                        let dir = PathBuf::from(v["path"].as_str().unwrap_or(""));
                        let _ = Command::new("taskkill").args(["/F", "/IM", "Sky.exe"]).creation_flags(0x08000000).output();
                        let _ = fs::remove_dir_all(&dir);
                        if let Ok(prof) = std::env::var("USERPROFILE") {
                            let _ = fs::remove_file(PathBuf::from(&prof).join("Desktop").join("Sky.lnk"));
                        }
                        if let Ok(appdata) = std::env::var("APPDATA") {
                            let _ = fs::remove_file(
                                PathBuf::from(&appdata)
                                    .join(r"Microsoft\Windows\Start Menu\Programs\Sky.lnk"),
                            );
                        }
                        let _ = webview.evaluate_script("window.__skyUninstalled();");
                    }
                    "install" => {
                        let target_dir = PathBuf::from(v["path"].as_str().unwrap_or(""));
                        let desktop = v["desktop"].as_bool().unwrap_or(true);
                        let start_menu = v["startMenu"].as_bool().unwrap_or(true);
                        let p = proxy.clone();

                        thread::spawn(move || {
                            let _ = Command::new("taskkill").args(["/F", "/IM", "Sky.exe"]).creation_flags(0x08000000).output();
                            if let Err(e) = fs::create_dir_all(&target_dir) {
                                let _ = p.send_event(SetupEvent::EvalJs(format!(
                                    "window.__skyError({});",
                                    json!(e.to_string())
                                )));
                                return;
                            }

                            let reader = Cursor::new(DIST_ZIP);
                            let mut archive = match zip::ZipArchive::new(reader) {
                                Ok(a) => a,
                                Err(e) => {
                                    let _ = p.send_event(SetupEvent::EvalJs(format!(
                                        "window.__skyError({});",
                                        json!(e.to_string())
                                    )));
                                    return;
                                }
                            };

                            let mut total_bytes: u64 = 0;
                            for i in 0..archive.len() {
                                if let Ok(f) = archive.by_index(i) {
                                    total_bytes += f.size();
                                }
                            }
                            let total_mb = (total_bytes as f64) / (1024.0 * 1024.0);
                            let start_time = Instant::now();
                            let mut done_bytes: u64 = 0;
                            let mut buf = vec![0u8; 64 * 1024];

                            for i in 0..archive.len() {
                                if let Ok(mut file) = archive.by_index(i) {
                                    let out_path = target_dir.join(file.name());
                                    if file.is_dir() {
                                        let _ = fs::create_dir_all(&out_path);
                                    } else {
                                        if let Some(parent) = out_path.parent() {
                                            let _ = fs::create_dir_all(parent);
                                        }
                                        if let Ok(mut out_file) = fs::File::create(&out_path) {
                                            while let Ok(n) = file.read(&mut buf) {
                                                if n == 0 {
                                                    break;
                                                }
                                                let _ = out_file.write_all(&buf[..n]);
                                                done_bytes += n as u64;
                                                let elapsed = start_time.elapsed().as_secs_f64().max(0.05);
                                                let done_mb = (done_bytes as f64) / (1024.0 * 1024.0);
                                                let speed = done_mb / elapsed;
                                                let pct = ((done_bytes as f64 / total_bytes.max(1) as f64) * 100.0).min(100.0);
                                                let _ = p.send_event(SetupEvent::EvalJs(format!(
                                                    "window.__skyProgress({:.2}, {:.2}, {:.2}, {:.1});",
                                                    done_mb, total_mb, speed, pct
                                                )));
                                            }
                                        }
                                    }
                                }
                            }

                            let exe = target_dir.join("Sky.exe");
                            if desktop {
                                if let Ok(prof) = std::env::var("USERPROFILE") {
                                    create_shortcut(&PathBuf::from(prof).join("Desktop").join("Sky.lnk"), &exe, &target_dir);
                                }
                            }
                            if start_menu {
                                if let Ok(appdata) = std::env::var("APPDATA") {
                                    create_shortcut(
                                        &PathBuf::from(appdata).join(r"Microsoft\Windows\Start Menu\Programs\Sky.lnk"),
                                        &exe,
                                        &target_dir,
                                    );
                                }
                            }

                            let _ = p.send_event(SetupEvent::EvalJs("window.__skyDone();".into()));
                        });
                    }
                    _ => {}
                }
            }
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => *control_flow = ControlFlow::Exit,
            _ => {}
        }
    });
}
