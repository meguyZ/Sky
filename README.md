<div align="center">
  <img src="assets/logo.png" alt="Sky Logo" width="110" />
  <h1>Sky</h1>
  <p><strong>Lightweight, Frameless Luau Script Editor &amp; Executor UI</strong></p>
  <p>Built with <b>Rust</b> (<code>tao</code> + <code>wry</code> + <code>tiny_http</code>) &bull; Zero External Dependencies</p>

  ![Windows](https://img.shields.io/badge/Windows-10%20%2F%2011-0078D6?style=flat-square&logo=windows)
  ![Rust](https://img.shields.io/badge/Rust-Native%20%2B%20WebView2-orange?style=flat-square&logo=rust)
  ![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)
</div>

---

## Features
- **Frameless Dark UI** — Sleek monochrome dark &amp; light themes with smooth micro-animations
- **Zero Dependencies** — Runs natively on Windows 10/11 without Node.js or external runtimes
- **Persistent Workspace** — Auto-saves open tabs, script contents, and connection state
- **Custom Context Menu &amp; Modals** — Right-click tab renaming and custom dark editor menu
- **QuorumAPI Integration** — Direct `Attach` and `Execute` via `QuorumBridge.exe`
- **Single-File Installer** — Includes `SkySetup.exe` for one-click installation

## Quick Start
1. Download **`SkySetup.exe`** from the [Releases](../../releases) page.
2. Run `SkySetup.exe` (Administrator privileges requested automatically).
3. Click **Install** and launch **Sky** from your Desktop or Start Menu.

## Build from Source
```powershell
cargo build --release
```
The compiled binary will be generated at `target/release/Sky.exe`.

## License
[MIT](LICENSE)
