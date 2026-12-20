<div align="center">
  <img src="assets/logo.png" alt="Sky" width="96" />
  <h1>Sky</h1>
  <p>Minimalist Luau Script Editor &amp; Executor for Windows</p>
  <p><sub>Built with 100% Rust Native &middot; Zero external dependencies</sub></p>

  <br />

  <a href="https://meguyz.github.io/Sky/">
    <img src="https://img.shields.io/badge/Website-meguyz.github.io%2FSky-27272a?style=for-the-badge&labelColor=18181b" alt="Sky Website" />
  </a>
  <a href="https://github.com/meguyZ/Sky/releases/latest">
    <img src="https://img.shields.io/badge/Download-SkySetup.exe-f4f4f5?style=for-the-badge&logo=windows11&logoColor=0c0c0e" alt="Download SkySetup.exe" />
  </a>
  <a href="https://github.com/meguyZ/Sky/releases">
    <img src="https://img.shields.io/github/v/release/meguyZ/Sky?style=for-the-badge&color=27272a&labelColor=18181b" alt="Latest Release" />
  </a>
  <img src="https://img.shields.io/badge/License-Proprietary%20Freeware-27272a?style=for-the-badge&labelColor=18181b" alt="License" />

  <br /><br />

  <a href="#ภาษาไทย">ภาษาไทย</a> &nbsp;&middot;&nbsp; <a href="#english">English</a>
</div>

<br />

<div align="center">
  <img src="assets/preview.png" alt="Sky Interface Preview" width="860" />
</div>

<br />

---

## ภาษาไทย

**Sky** คือโปรแกรมแก้ไขและรันสคริปต์ Luau สำหรับ Windows ที่เน้นความเรียบง่าย น้ำหนักเบา และเปิดใช้งานได้ทันทีโดยไม่ต้องติดตั้ง Node.js หรือ Runtime เสริม ตัวโปรแกรมหลักและตัวติดตั้งพัฒนาด้วย **Rust**

### ความสามารถหลัก
- **หน้าต่างไร้ขอบ (Frameless UI)** — โทนสีดำ/ขาวมินิมอล รองรับทั้งธีมมืดและธีมสว่าง พร้อมแอนิเมชันลื่นไหล
- **ไม่ต้องติดตั้งโปรแกรมเสริม** — ทำงานได้ทันทีบน Windows 10 และ Windows 11 (x64)
- **บันทึกงานอัตโนมัติ** — จำแท็บที่เปิด โค้ดที่พิมพ์ค้างไว้ และสถานะการเชื่อมต่อแม้ปิดแล้วเปิดใหม่
- **ตัวจัดการไฟล์สคริปต์** — รองรับโฟลเดอร์ `scripts/` และ `autoexec/` พร้อมการลากไฟล์ `.luau`, `.lua`, `.txt` มาวางเพื่อเปิดใช้งาน
- **เครื่องมือช่วยเขียนโค้ด** — รองรับ Monaco Editor, เมนูคลิกขวาเฉพาะของโปรแกรม, การจัดระเบียบโค้ด (`Format`), และคลิกขวาเปลี่ยนชื่อแท็บ
- **ระบบอัปเดตในตัว** — ตรวจสอบเวอร์ชันล่าสุดและอัปเดตผ่าน `SkySetup.exe` ได้โดยตรงโดยไม่ลบไฟล์สคริปต์เดิม
- **คีย์ลัด** — `Ctrl + Enter` เพื่อรันสคริปต์, `Ctrl + S` เพื่อบันทึกไฟล์

### สถานะเอนจิน
| สถานะ | UNC | sUNC | Level |
| :--- | :---: | :---: | :---: |
| พร้อมใช้งาน (Working) | 99% | 100% | 8 |

### วิธีติดตั้ง
1. ดาวน์โหลด **`SkySetup.exe`** จากหน้า [Releases](https://github.com/meguyZ/Sky/releases/latest)
2. เปิดไฟล์ `SkySetup.exe` (ระบบจะขอสิทธิ์ Administrator อัตโนมัติ)
3. เลือกโฟลเดอร์สำหรับติดตั้ง แล้วกด **ติดตั้งเลย** (หากติดตั้งอยู่แล้วจะขึ้น **อัปเดตเลย**)
4. เปิด **Sky** จากทางลัดบน Desktop หรือ Start Menu

### ความต้องการของระบบ
| รายการ | ขั้นต่ำ (Minimum) | แนะนำ (Recommended) |
| :--- | :--- | :--- |
| **OS** | Windows 10 (64-bit, 21H2 ขึ้นไป) | Windows 11 (64-bit, เวอร์ชันล่าสุด) |
| **CPU** | Intel Core i3 / AMD Ryzen 3 (2 Cores, 2.0 GHz+) | Intel Core i5 / AMD Ryzen 5 (4 Cores, 3.0 GHz+) |
| **RAM** | 4 GB | 8 GB ขึ้นไป |
| **GPU** | รองรับ DirectX 11 / Intel HD Graphics 4000+ | การ์ดจอแยก หรือ iGPU รุ่นใหม่ที่รองรับ Hardware Acceleration |
| **Storage** | พื้นที่ว่าง 150 MB | พื้นที่ว่าง 500 MB (SSD) สำหรับเก็บสคริปต์และข้อมูลโปรแกรม |
| **Runtime** | ไม่มี (Built-in Rust Runtime) | ไม่มี (Built-in Rust Runtime) |
| **Network** | เชื่อมต่ออินเทอร์เน็ต (สำหรับตรวจสอบอัปเดต) | อินเทอร์เน็ตความเร็วสูงเสถียร |
| **สิทธิ์การใช้งาน** | Administrator | Administrator |

---

## English

**Sky** is a lightweight Luau script editor and executor for Windows built with **100% Rust Native**. It ships as a clean single-file installer with no external runtimes or Node.js required.

### Features
- **Frameless UI** — Minimal monochrome interface with dark and light themes
- **Zero External Dependencies** — Runs directly on Windows 10 and Windows 11 (x64)
- **Persistent Workspace** — Automatically restores open tabs, unsaved script contents, and session state
- **Script Management** — Dedicated `scripts/` and `autoexec/` folders with drag-and-drop support (`.luau`, `.lua`, `.txt`)
- **Editor Tooling** — Monaco Editor integration, custom context menu, code formatter, and right-click tab renaming
- **Built-in Updater** — Checks for newer releases and updates cleanly via `SkySetup.exe` without wiping user scripts
- **Keyboard Shortcuts** — `Ctrl + Enter` to execute, `Ctrl + S` to save

### Engine Status
| Status | UNC | sUNC | Level |
| :--- | :---: | :---: | :---: |
| Working | 99% | 100% | 8 |

### Installation
1. Download **`SkySetup.exe`** from [Releases](https://github.com/meguyZ/Sky/releases/latest)
2. Launch `SkySetup.exe` (requests Administrator privileges automatically)
3. Choose the installation directory and click **Install** (existing installations switch to **Update** automatically)
4. Launch **Sky** from your Desktop or Start Menu shortcut

### System Requirements
| Component | Minimum | Recommended |
| :--- | :--- | :--- |
| **OS** | Windows 10 (64-bit, 21H2 or newer) | Windows 11 (64-bit, latest) |
| **CPU** | Intel Core i3 / AMD Ryzen 3 (2 Cores, 2.0 GHz+) | Intel Core i5 / AMD Ryzen 5 (4 Cores, 3.0 GHz+) |
| **RAM** | 4 GB | 8 GB or more |
| **GPU** | DirectX 11 compatible / Intel HD Graphics 4000+ | Dedicated GPU or modern iGPU with Hardware Acceleration |
| **Storage** | 150 MB free disk space | 500 MB free (SSD) for scripts and app data |
| **Runtime** | None (Built-in Rust Runtime) | None (Built-in Rust Runtime) |
| **Network** | Internet connection (for update checks) | Stable broadband connection |
| **Privileges** | Administrator | Administrator |

---

## License &amp; Terms

**Sky** is distributed as **Closed-Source Freeware**. All rights reserved. See [LICENSE](LICENSE) for full terms.

> โปรแกรมนี้แจกฟรี 100% หากคุณเสียเงินซื้อแปลว่าถูกหลอก  
> This software is 100% free. If you paid for it, you have been scammed.
