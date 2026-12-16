using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using System.Windows.Forms;

class DarkProgressBar : Control
{
    private int val = 0;
    public int Value { get { return val; } set { val = Math.Max(0, Math.Min(100, value)); Invalidate(); } }
    public DarkProgressBar() { SetStyle(ControlStyles.AllPaintingInWmPaint | ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer, true); }
    protected override void OnPaint(PaintEventArgs e)
    {
        e.Graphics.SmoothingMode = SmoothingMode.AntiAlias;
        using (var bg = new SolidBrush(Color.FromArgb(35, 35, 40)))
            e.Graphics.FillRectangle(bg, 0, 0, Width, Height);
        int w = (int)(Width * (val / 100.0));
        if (w > 0)
        {
            using (var fg = new SolidBrush(Color.FromArgb(228, 228, 231)))
                e.Graphics.FillRectangle(fg, 0, 0, w, Height);
        }
    }
}

class SkySetupForm : Form
{
    [DllImport("user32.dll")]
    static extern bool ReleaseCapture();
    [DllImport("user32.dll")]
    static extern IntPtr SendMessage(IntPtr hWnd, int Msg, int wParam, int lParam);

    private TextBox txtPath;
    private CheckBox chkDesktop;
    private DarkProgressBar progress;
    private Label lblStatus;
    private Button btnInstall;
    private bool installed = false;

    public SkySetupForm()
    {
        this.Text = "Sky Installer";
        this.FormBorderStyle = FormBorderStyle.None;
        this.StartPosition = FormStartPosition.CenterScreen;
        this.Size = new Size(480, 345);
        this.BackColor = Color.FromArgb(21, 21, 22);
        this.ForeColor = Color.FromArgb(228, 228, 231);
        this.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        this.Paint += (s, e) =>
        {
            using (var pen = new Pen(Color.FromArgb(46, 46, 54), 1))
                e.Graphics.DrawRectangle(pen, 0, 0, Width - 1, Height - 1);
        };

        var titleBar = new Panel { Dock = DockStyle.Top, Height = 40, BackColor = Color.FromArgb(26, 26, 28) };
        titleBar.MouseDown += (s, e) => { if (e.Button == MouseButtons.Left) { ReleaseCapture(); SendMessage(this.Handle, 0xA1, 0x2, 0); } };
        var lblTitle = new Label { Text = "Sky Installer  •  v1.0.0", Location = new Point(16, 11), AutoSize = true, Font = new Font("Leelawadee UI", 9.5f, FontStyle.Bold), ForeColor = Color.FromArgb(220, 220, 225) };
        var btnClose = new Button { Text = "✕", Size = new Size(40, 40), Dock = DockStyle.Right, FlatStyle = FlatStyle.Flat, ForeColor = Color.FromArgb(140, 140, 150), BackColor = Color.Transparent, Cursor = Cursors.Hand };
        btnClose.FlatAppearance.BorderSize = 0;
        btnClose.FlatAppearance.MouseOverBackColor = Color.FromArgb(45, 45, 50);
        btnClose.Click += (s, e) => this.Close();
        titleBar.Controls.Add(lblTitle);
        titleBar.Controls.Add(btnClose);
        this.Controls.Add(titleBar);

        var lblHeader = new Label { Text = "ติดตั้งโปรแกรม Sky", Location = new Point(26, 58), AutoSize = true, Font = new Font("Leelawadee UI", 15f, FontStyle.Bold), ForeColor = Color.White };
        var lblSub = new Label { Text = "เลือกโฟลเดอร์สำหรับติดตั้งระบบทั้งหมด (ไม่ต้องลงโปรแกรมเสริม)", Location = new Point(26, 92), AutoSize = true, Font = new Font("Leelawadee UI", 9f), ForeColor = Color.FromArgb(145, 145, 155) };

        string defaultDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Sky");
        bool alreadyInstalled = File.Exists(Path.Combine(defaultDir, "Sky.exe"));
        if (alreadyInstalled)
        {
            lblHeader.Text = "อัปเดตโปรแกรม Sky";
            lblSub.Text = "ตรวจพบ Sky ติดตั้งอยู่แล้ว กดอัปเดตเพื่อรับเวอร์ชันล่าสุด";
        }
        txtPath = new TextBox { Text = defaultDir, Location = new Point(26, 124), Size = new Size(336, 28), BackColor = Color.FromArgb(14, 14, 16), ForeColor = Color.FromArgb(235, 235, 240), BorderStyle = BorderStyle.FixedSingle, Font = new Font("Segoe UI", 9.5f) };

        var btnBrowse = new Button { Text = "เลือก...", Location = new Point(370, 123), Size = new Size(84, 27), FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(34, 34, 38), ForeColor = Color.FromArgb(228, 228, 231), Cursor = Cursors.Hand };
        btnBrowse.FlatAppearance.BorderColor = Color.FromArgb(56, 56, 64);
        btnBrowse.Click += (s, e) =>
        {
            using (var fbd = new FolderBrowserDialog { SelectedPath = txtPath.Text })
            {
                if (fbd.ShowDialog() == DialogResult.OK) txtPath.Text = Path.Combine(fbd.SelectedPath, "Sky");
            }
        };

        chkDesktop = new CheckBox { Text = "สร้างทางลัดบน Desktop", Checked = true, Location = new Point(26, 164), AutoSize = true, Font = new Font("Leelawadee UI", 9.5f), ForeColor = Color.FromArgb(200, 200, 208) };
        var chkStartMenu = new CheckBox { Text = "สร้างทางลัดใน Start Menu", Checked = true, Location = new Point(220, 164), AutoSize = true, Font = new Font("Leelawadee UI", 9.5f), ForeColor = Color.FromArgb(200, 200, 208) };
        this.Controls.Add(chkStartMenu);

        progress = new DarkProgressBar { Location = new Point(26, 212), Size = new Size(428, 6) };
        lblStatus = new Label { Text = "พร้อมติดตั้ง", Location = new Point(26, 228), AutoSize = true, Font = new Font("Leelawadee UI", 9f), ForeColor = Color.FromArgb(145, 145, 155) };

        btnInstall = new Button { Text = alreadyInstalled ? "อัปเดตเลย" : "ติดตั้งเลย", Location = new Point(324, 282), Size = new Size(130, 36), FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(244, 244, 245), ForeColor = Color.FromArgb(20, 20, 22), Font = new Font("Leelawadee UI", 9.5f, FontStyle.Bold), Cursor = Cursors.Hand };
        btnInstall.FlatAppearance.BorderSize = 0;

        var btnUninstall = new Button { Text = "ถอนการติดตั้ง", Location = new Point(26, 282), Size = new Size(110, 36), FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(34, 34, 38), ForeColor = Color.FromArgb(220, 220, 225), Font = new Font("Leelawadee UI", 9f), Cursor = Cursors.Hand };
        btnUninstall.FlatAppearance.BorderColor = Color.FromArgb(56, 56, 64);
        btnUninstall.Click += (s, e) =>
        {
            string targetDir = txtPath.Text.Trim();
            try
            {
                if (Directory.Exists(targetDir)) Directory.Delete(targetDir, true);
                string lnk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Sky.lnk");
                if (File.Exists(lnk)) File.Delete(lnk);
                lblStatus.Text = "ถอนการติดตั้งเรียบร้อยแล้ว";
                progress.Value = 0;
            }
            catch (Exception ex) { lblStatus.Text = "ลบไม่สำเร็จ: " + ex.Message; }
        };
        this.Controls.Add(btnUninstall);
        btnInstall.Click += async (s, e) =>
        {
            if (installed)
            {
                string exe = Path.Combine(txtPath.Text, "Sky.exe");
                if (File.Exists(exe)) Process.Start(exe);
                this.Close();
                return;
            }
            await RunInstall();
        };

        this.Controls.AddRange(new Control[] { lblHeader, lblSub, txtPath, btnBrowse, chkDesktop, progress, lblStatus, btnInstall });
    }

    private async Task RunInstall()
    {
        btnInstall.Enabled = false;
        txtPath.Enabled = false;
        string targetDir = txtPath.Text.Trim();
        lblStatus.Text = "กำลังแตกไฟล์ระบบ...";
        progress.Value = 25;

        try
        {
            await Task.Run(() =>
            {
                Directory.CreateDirectory(targetDir);
                string tmpZip = Path.Combine(Path.GetTempPath(), "sky_install_tmp.zip");
                using (var res = Assembly.GetExecutingAssembly().GetManifestResourceStream("dist.zip"))
                using (var fs = File.Create(tmpZip))
                {
                    res.CopyTo(fs);
                }
                using (var archive = ZipFile.OpenRead(tmpZip))
                {
                    foreach (var entry in archive.Entries)
                    {
                        string dest = Path.Combine(targetDir, entry.FullName);
                        if (string.IsNullOrEmpty(entry.Name))
                        {
                            Directory.CreateDirectory(dest);
                        }
                        else
                        {
                            Directory.CreateDirectory(Path.GetDirectoryName(dest));
                            entry.ExtractToFile(dest, true);
                        }
                    }
                }
                File.Delete(tmpZip);
            });

            progress.Value = 85;
            if (chkDesktop.Checked)
            {
                lblStatus.Text = "กำลังสร้างทางลัดบน Desktop...";
                CreateShortcut(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "Sky.lnk"), Path.Combine(targetDir, "Sky.exe"), targetDir);
            }

            progress.Value = 100;
            lblStatus.Text = "ติดตั้งเสร็จสมบูรณ์!";
            installed = true;
            btnInstall.Text = "เปิด Sky เลย";
            btnInstall.Enabled = true;
        }
        catch (Exception ex)
        {
            lblStatus.Text = "เกิดข้อผิดพลาด: " + ex.Message;
            btnInstall.Enabled = true;
            txtPath.Enabled = true;
        }
    }

    private void CreateShortcut(string shortcutPath, string targetPath, string workDir)
    {
        Type shellType = Type.GetTypeFromProgID("WScript.Shell");
        dynamic shell = Activator.CreateInstance(shellType);
        var shortcut = shell.CreateShortcut(shortcutPath);
        shortcut.TargetPath = targetPath;
        shortcut.WorkingDirectory = workDir;
        shortcut.IconLocation = targetPath;
        shortcut.Save();
    }

    [STAThread]
    static void Main()
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new SkySetupForm());
    }
}
