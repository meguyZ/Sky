<div align="center">
  <img src="assets/logo.png" alt="Sky Logo" width="110" />
  <h1>Sky</h1>
  <p><strong>Lightweight, Frameless Luau Script Editor &amp; Executor UI</strong></p>
  <p>ตัวแก้ไขและรันสคริปต์ Luau น้ำหนักเบา เขียนด้วย <b>Rust</b> (<code>tao</code> + <code>wry</code> + <code>tiny_http</code>) &bull; ไม่ต้องลงโปรแกรมเสริม</p>

  [![Release](https://img.shields.io/badge/Download-SkySetup.exe-e4e4e7?style=for-the-badge&logo=windows&logoColor=141416)](https://github.com/meguyZ/Sky/releases/latest)
  ![Rust](https://img.shields.io/badge/Rust-Native%20%2B%20WebView2-orange?style=for-the-badge&logo=rust)
  ![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)
</div>

<br />

<div align="center">
  <img src="assets/preview.png" alt="Sky Preview" width="820" />
</div>

---

## ✨ ความสามารถหลัก (Features)

| ฟีเจอร์ | รายละเอียด |
| :--- | :--- |
| **Frameless Dark &amp; Light UI** | หน้าต่างไร้ขอบสไตล์มินิมอล พร้อมธีมมืด/สว่าง และแอนิเมชั่นลื่นๆ |
| **Zero Dependencies** | ทำงานได้ทันทีบน Windows 10/11 (ไม่ต้องลง Node.js หรือ Runtime เพิ่ม) |
| **Auto-Save Workspace** | บันทึกแท็บที่เปิด, โค้ดสคริปต์, และสถานะเชื่อมต่ออัตโนมัติแม้ปิดเปิดใหม่ |
| **Custom Context Menu** | คลิกขวาเปลี่ยนชื่อแท็บได้ และมีเมนูคลิกขวาธีมมืดเฉพาะในช่องโค้ด |
| **QuorumAPI (WutWare)** | เชื่อมต่อและรันสคริปต์เข้าเกมผ่าน `QuorumBridge.exe` โดยตรง |
| **One-Click Installer** | มี `SkySetup.exe` ตัวติดตั้งไฟล์เดียวจบ พร้อมสร้างทางลัด Desktop &amp; Start Menu |

---

## 🚀 วิธีติดตั้งและใช้งาน (Quick Start)

1. ดาวน์โหลดไฟล์ **`SkySetup.exe`** จากหน้า [Releases](https://github.com/meguyZ/Sky/releases/latest)
2. ดับเบิลคลิกเปิด `SkySetup.exe` (ระบบจะขอสิทธิ์ Administrator ให้อัตโนมัติ)
3. เลือกโฟลเดอร์ที่ต้องการแล้วกด **ติดตั้งเลย**
4. เปิด **Sky** จากไอคอนบน Desktop หรือ Start Menu ได้ทันที

---

## 🛠️ การคอมไพล์จากซอร์สโค้ด (Build from Source)

```powershell
# คอมไพล์ตัวโปรแกรมหลัก (Rust + WebView2)
cargo build --release
```
ไฟล์ที่ได้จะอยู่ที่ `target/release/Sky.exe`

---

## 📄 License
Licensed under the [MIT License](LICENSE).
