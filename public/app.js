(() => {
  const EXPLORE_TEMPLATES = [
    {
      id: 'fps-counter',
      title: 'ตัวแสดงผล FPS & Ping UI',
      category: 'ui',
      tag: 'UI',
      views: 342,
      code: `-- ตัวแสดงผล FPS แบบเรียลไทม์สำหรับ Roblox Studio\nlocal RunService = game:GetService("RunService")\nlocal frames, last = 0, os.clock()\nRunService.RenderStepped:Connect(function()\n    frames += 1\n    if os.clock() - last >= 1 then\n        print("FPS:", frames)\n        frames = 0\n        last = os.clock()\n    end\nend)\n`,
    },
    {
      id: 'leaderstats',
      title: 'ระบบ Leaderstats (เหรียญ & เลเวล)',
      category: 'studio',
      tag: 'Studio',
      views: 518,
      code: `-- สร้างระบบ Leaderstats เมื่อผู้เล่นเข้าเกม\nlocal Players = game:GetService("Players")\nPlayers.PlayerAdded:Connect(function(player)\n    local stats = Instance.new("Folder")\n    stats.Name = "leaderstats"\n    stats.Parent = player\n\n    local coins = Instance.new("IntValue")\n    coins.Name = "Coins"\n    coins.Value = 100\n    coins.Parent = stats\nend)\n`,
    },
    {
      id: 'tween-helper',
      title: 'ตัวช่วยแอนิเมชัน TweenService',
      category: 'utility',
      tag: 'สากล',
      views: 274,
      code: `-- ฟังก์ชันช่วยเล่น Tween แบบสั้นกระชับ\nlocal TweenService = game:GetService("TweenService")\nlocal function tween(obj, duration, props)\n    local info = TweenInfo.new(duration, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)\n    local t = TweenService:Create(obj, info, props)\n    t:Play()\n    return t\nend\nprint("พร้อมใช้งาน Tween Helper")\n`,
    },
    {
      id: 'datastore-safe',
      title: 'ตัวจัดการ DataStore พร้อม Retry',
      category: 'studio',
      tag: 'Studio',
      views: 412,
      code: `-- โหลดและบันทึกข้อมูลผู้เล่นอย่างปลอดภัยด้วย pcall\nlocal DataStoreService = game:GetService("DataStoreService")\nlocal store = DataStoreService:GetDataStore("SkyPlayerData_v1")\n\nlocal function safeGet(key)\n    for i = 1, 3 do\n        local ok, res = pcall(function() return store:GetAsync(key) end)\n        if ok then return res end\n        task.wait(1)\n    end\n    return nil\nend\nprint("โหลด DataStore Wrapper สำเร็จ")\n`,
    },
    {
      id: 'smooth-camera',
      title: 'กล้องติดตามแบบนุ่มนวล (Smooth Cam)',
      category: 'ui',
      tag: 'UI',
      views: 196,
      code: `-- กล้องติดตามเป้าหมายด้วย Lerp\nlocal RunService = game:GetService("RunService")\nlocal camera = workspace.CurrentCamera\nlocal smoothness = 0.12\nprint("เปิดใช้งาน Smooth Camera:", smoothness)\n`,
    },
    {
      id: 'debounce-util',
      title: 'โมดูล Debounce & Cooldown Manager',
      category: 'utility',
      tag: 'สากล',
      views: 164,
      code: `-- จัดการคูลดาวน์สกิลหรือปุ่มกด\nlocal Cooldowns = {}\nlocal function canUse(key, seconds)\n    local now = os.clock()\n    if Cooldowns[key] and now < Cooldowns[key] then\n        return false\n    end\n    Cooldowns[key] = now + seconds\n    return true\nend\nprint("Cooldown Manager พร้อมใช้งาน:", canUse("dash", 2))\n`,
    },
  ];

  const state = {
    settings: null,
    mcpStatus: { listening: false, port: 8226, error: null },
    scripts: [],
    autoexec: [],
    logs: [],
    recent: [],
    connected: false,
    consoleTab: 'console',
    consoleFilters: { output: true, warning: true, error: true, system: true },
    settingsPage: 'appearance',
    tabs: [
      { id: 'start', kind: 'start', title: 'เริ่มต้น' },
      { id: 'tab-1', kind: 'editor', title: 'ไม่มีชื่อ 1', content: 'print("สวัสดีจาก Sky!");\n', dirty: true, savedName: null, folder: 'scripts' },
    ],
    activeTabId: 'start',
    nextTabNum: 2,
    savedAtLeastOnce: false,
  };

  const $ = (id) => document.getElementById(id);

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...opts,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    return res.json();
  }

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function highlightLuau(code) {
    const kw = /\b(local|function|end|if|then|else|elseif|for|while|do|repeat|until|return|break|continue|and|or|not|in|true|false|nil)\b/g;
    const fn = /\b(print|warn|error|pcall|xpcall|pairs|ipairs|tostring|tonumber|type|typeof|wait|task|game|workspace|script|Instance|Vector3|CFrame|Enum|TweenInfo|os|math|string|table)\b/g;
    const lines = code.split('\n');
    return lines.map((line) => {
      const comIdx = line.indexOf('--');
      const head = comIdx >= 0 ? line.slice(0, comIdx) : line;
      const tail = comIdx >= 0 ? line.slice(comIdx) : '';
      let out = escapeHtml(head)
        .replace(/(&quot;[^&]*?&quot;|"[^"]*?"|'[^']*?')/g, '<span class="tok-str">$1</span>')
        .replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>')
        .replace(kw, '<span class="tok-kw">$1</span>')
        .replace(fn, '<span class="tok-fn">$1</span>');
      if (state.settings?.editor?.bracketPairColors) {
        out = out.replace(/([()[\]{}])/g, '<span class="tok-brk">$1</span>');
      }
      if (tail) out += `<span class="tok-com">${escapeHtml(tail)}</span>`;
      return out;
    }).join('\n') + '\n';
  }

  function analyzeLuau(code) {
    if (!state.settings?.analysis?.errorsAndWarnings) return [];
    const problems = [];
    const lines = code.split('\n');
    let paren = 0, brace = 0, blocks = 0;
    lines.forEach((raw, idx) => {
      const line = raw.replace(/--.*$/, '');
      const dq = (line.match(/"/g) || []).length;
      if (dq % 2 !== 0) problems.push({ line: idx + 1, type: 'error', text: 'เครื่องหมายคำพูด (") ยังไม่ถูกปิด' });
      for (const ch of line) {
        if (ch === '(') paren++;
        else if (ch === ')') paren--;
        else if (ch === '{') brace++;
        else if (ch === '}') brace--;
      }
      const opens = (line.match(/\b(function|if|for|while)\b/g) || []).length;
      const closes = (line.match(/\bend\b/g) || []).length;
      blocks += opens - closes;
    });
    if (paren !== 0) problems.push({ line: lines.length, type: 'error', text: 'วงเล็บ ( ) ไม่สมดุล' });
    if (brace !== 0) problems.push({ line: lines.length, type: 'error', text: 'ปีกกา { } ไม่สมดุล' });
    if (blocks > 0) problems.push({ line: lines.length, type: 'warning', text: `อาจขาดคำสั่ง "end" จำนวน ${blocks} จุด` });
    return problems;
  }

  function applySettingsToDom() {
    const s = state.settings;
    if (!s) return;
    const r = document.documentElement.style;
    if (s.appearance.theme === 'light') {
      r.setProperty('--bg-app', '#f3f3f5');
      r.setProperty('--bg-chrome', '#e7e7eb');
      r.setProperty('--bg-sidebar', '#ededf0');
      r.setProperty('--bg-card', '#ffffff');
      r.setProperty('--text', '#18181b');
      r.setProperty('--text-muted', '#5b5b66');
      r.setProperty('--border', '#d4d4da');
    } else if (s.appearance.theme === 'dark') {
      r.setProperty('--bg-app', '#151516');
      r.setProperty('--bg-chrome', '#1a1a1b');
      r.setProperty('--bg-sidebar', '#141415');
      r.setProperty('--bg-card', '#1c1c1e');
      r.setProperty('--text', '#e6e6e8');
      r.setProperty('--text-muted', '#8a8a90');
      r.setProperty('--border', '#28282b');
    } else {
      r.setProperty('--bg-app', s.appearance.bgApp || '#151516');
      r.setProperty('--bg-chrome', s.appearance.bgChrome || '#1a1a1b');
      r.setProperty('--bg-sidebar', s.appearance.bgSidebar || '#141415');
      r.setProperty('--bg-card', '#1c1c1e');
      r.setProperty('--text', '#e6e6e8');
      r.setProperty('--text-muted', '#8a8a90');
      r.setProperty('--border', '#28282b');
    }

    r.setProperty('--editor-font-size', `${s.editor.fontSize || 15}px`);
    document.body.classList.toggle('streamer-mode', !!s.appearance.streamerMode);
    $('workspace').classList.toggle('sidebar-right', s.window.explorerSide === 'right');
    $('lineNumbers').classList.toggle('hidden', !s.editor.lineNumbers);
    $('minimap').classList.toggle('hidden', !s.editor.minimap);
    $('codeInput').parentElement.classList.toggle('word-wrap', !!s.editor.wordWrap);
    $('consolePanel').classList.toggle('hidden', !s.console.showConsole);
    $('startUsername').textContent = s.account.username || 'ผู้ใช้ Sky';

    const indentLabel = s.editor.insertSpaces ? `เว้นวรรค: ${s.editor.indentWidth}` : `แท็บ: ${s.editor.indentWidth}`;
    $('statusIndent').textContent = indentLabel;
    $('indentSpacesTag').textContent = s.editor.insertSpaces ? 'ปัจจุบัน' : '';
    $('indentTabsTag').textContent = !s.editor.insertSpaces ? 'ปัจจุบัน' : '';
    renderEditorContent();
    renderConsole();
  }

  async function saveSettingsPatch(patch) {
    const res = await api('/api/settings', { method: 'POST', body: patch });
    state.settings = res.settings;
    state.mcpStatus = res.mcpStatus;
    applySettingsToDom();
    if (!$('settingsOverlay').classList.contains('hidden')) renderSettingsPage();
  }

  function renderSidebar() {
    const q = ($('filterScripts').value || '').trim().toLowerCase();
    const renderList = (elId, items, folder, emptyText) => {
      const el = $(elId);
      const filtered = items.filter((n) => !q || n.toLowerCase().includes(q));
      if (!filtered.length) {
        el.innerHTML = `<div class="file-empty">${emptyText}</div>`;
        return;
      }
      el.innerHTML = '';
      filtered.forEach((name) => {
        const row = document.createElement('div');
        row.className = 'file-item';
      const svgFile = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px;opacity:.75"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>';
      row.innerHTML = `<span>${svgFile}${escapeHtml(name)}</span><button class="file-del" title="ลบไฟล์">✕</button>`;
        row.addEventListener('click', (e) => {
          if (e.target.classList.contains('file-del')) return;
          openSavedFile(folder, name);
        });
        row.querySelector('.file-del').addEventListener('click', async () => {
          const res = await api('/api/scripts/delete', { method: 'POST', body: { folder, name } });
          state.scripts = res.scripts;
          state.autoexec = res.autoexec;
          renderSidebar();
          showToast(`ลบ "${name}" แล้ว`);
        });
        el.appendChild(row);
      });
    };
    renderList('scriptsList', state.scripts, 'scripts', 'ยังไม่มีสคริปต์');
    renderList('autoexecList', state.autoexec, 'autoexec', 'ไม่มีรายการรันอัตโนมัติ');
  }

  async function openSavedFile(folder, name) {
    const existing = state.tabs.find((t) => t.kind === 'editor' && t.savedName === name && t.folder === folder);
    if (existing) {
      setActiveTab(existing.id);
      return;
    }
    const res = await api(`/api/scripts/read?folder=${encodeURIComponent(folder)}&name=${encodeURIComponent(name)}`);
    if (res.error) return showToast('ไม่สามารถเปิดไฟล์ได้');
    const id = 'tab-' + Date.now();
    state.tabs.push({ id, kind: 'editor', title: name, content: res.content, dirty: false, savedName: name, folder });
    if (!state.recent.includes(name)) state.recent.unshift(name);
    renderRecent();
    setActiveTab(id);
  }

  function renderRecent() {
    const el = $('recentScriptsList');
    if (!state.recent.length) {
      el.innerHTML = '<div class="muted-small">สคริปต์ที่คุณเปิดจะแสดงที่นี่.</div>';
      return;
    }
    el.innerHTML = '';
    state.recent.slice(0, 5).forEach((name) => {
      const b = document.createElement('button');
      b.className = 'start-link';
      b.innerHTML = `<span class="ico"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg></span> ${escapeHtml(name)}`;
      b.addEventListener('click', () => openSavedFile('scripts', name));
      el.appendChild(b);
    });
  }

  function skyPrompt(title, defaultVal = '') {
    return new Promise((resolve) => {
      const overlay = document.createElement('div');
      overlay.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,0.55);display:flex;align-items:center;justify-content:center;animation:skyFadeSlide .15s ease-out;';
      const box = document.createElement('div');
      box.style.cssText = 'width:340px;background:#1a1a1d;border:1px solid #2e2e35;border-radius:10px;padding:16px;box-shadow:0 16px 40px rgba(0,0,0,0.5);display:flex;flex-direction:column;gap:12px;';
      box.innerHTML = `
        <div style="font-size:13.5px;font-weight:600;color:#e4e4e7;">${escapeHtml(title)}</div>
        <input type="text" id="skyPromptInp" style="width:100%;box-sizing:border-box;background:#131315;border:1px solid #32323a;border-radius:6px;padding:8px 10px;color:#f4f4f5;font-size:13px;outline:none;font-family:inherit;" />
        <div style="display:flex;justify-content:flex-end;gap:8px;">
          <button id="skyPromptCancel" style="background:#26262b;border:1px solid #34343c;color:#d4d4d8;border-radius:6px;padding:6px 14px;font-size:12.5px;cursor:pointer;">ยกเลิก</button>
          <button id="skyPromptOk" style="background:#e4e4e7;border:none;color:#141416;font-weight:600;border-radius:6px;padding:6px 14px;font-size:12.5px;cursor:pointer;">ตกลง</button>
        </div>`;
      overlay.appendChild(box);
      document.body.appendChild(overlay);
      const inp = box.querySelector('#skyPromptInp');
      inp.value = defaultVal;
      inp.focus();
      inp.select();
      const done = (val) => { overlay.remove(); resolve(val); };
      box.querySelector('#skyPromptOk').onclick = () => done(inp.value);
      box.querySelector('#skyPromptCancel').onclick = () => done(null);
      overlay.onclick = (e) => { if (e.target === overlay) done(null); };
      inp.onkeydown = (e) => {
        if (e.key === 'Enter') done(inp.value);
        if (e.key === 'Escape') done(null);
      };
    });
  }

  function renderTabs() {
    const bar = $('tabsBar');
    bar.innerHTML = '';
    state.tabs.forEach((tab) => {
      const btn = document.createElement('div');
      btn.className = 'tab-item' + (tab.id === state.activeTabId ? ' active' : '');
      const ico = tab.kind === 'start'
        ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
        : tab.kind === 'explore'
        ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/></svg>'
        : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>';
      btn.innerHTML = `<span>${ico}</span><span>${escapeHtml(tab.title)}</span>`;
      if (tab.kind === 'editor') {
        btn.addEventListener('contextmenu', async (e) => {
          e.preventDefault();
          const next = await skyPrompt('ตั้งชื่อแท็บใหม่', tab.title);
          if (next && next.trim()) {
            tab.title = next.trim();
            renderTabs();
            if (tab.id === state.activeTabId) setActiveTab(tab.id);
          }
        });
      }
      if (tab.kind !== 'start') {
        if (tab.dirty) {
          const dot = document.createElement('span');
          dot.className = 'tab-dot';
          btn.appendChild(dot);
        }
        const close = document.createElement('button');
        close.className = 'tab-close';
        close.textContent = '✕';
        close.addEventListener('click', (e) => {
          e.stopPropagation();
          closeTab(tab.id);
        });
        btn.appendChild(close);
      }
      btn.addEventListener('click', () => setActiveTab(tab.id));
      bar.appendChild(btn);
    });
    api('/api/tabs/sync', { method: 'POST', body: { tabs: state.tabs.map((t) => ({ id: t.id, title: t.title, kind: t.kind })) } }).catch(() => {});
    try {
      localStorage.setItem('sky_tabs_state', JSON.stringify({
        tabs: state.tabs,
        activeTabId: state.activeTabId,
      }));
    } catch {}
  }

  function closeTab(id) {
    const idx = state.tabs.findIndex((t) => t.id === id);
    if (idx < 0 || state.tabs[idx].kind === 'start') return;
    state.tabs.splice(idx, 1);
    if (state.activeTabId === id) {
      state.activeTabId = state.tabs[Math.max(0, idx - 1)].id;
    }
    setActiveTab(state.activeTabId);
  }

  function createEditorTab(title, content = '') {
    const id = 'tab-' + Date.now() + '-' + state.nextTabNum;
    const t = title || `ไม่มีชื่อ ${state.nextTabNum++}`;
    state.tabs.push({ id, kind: 'editor', title: t, content, dirty: true, savedName: null, folder: 'scripts' });
    setActiveTab(id);
  }

  function openExploreTab() {
    let tab = state.tabs.find((t) => t.kind === 'explore');
    if (!tab) {
      tab = { id: 'explore', kind: 'explore', title: 'สำรวจสคริปต์' };
      state.tabs.push(tab);
    }
    setActiveTab(tab.id);
  }

  function setActiveTab(id) {
    state.activeTabId = id;
    const tab = state.tabs.find((t) => t.id === id) || state.tabs[0];
    $('startView').classList.toggle('hidden', tab.kind !== 'start');
    $('editorView').classList.toggle('hidden', tab.kind !== 'editor');
    $('exploreView').classList.toggle('hidden', tab.kind !== 'explore');
    $('btnRun').classList.toggle('hidden', tab.kind !== 'editor');

    const isEd = tab.kind === 'editor';
    $('statusTabName').textContent = `<> ${tab.title}`;
    $('statusDiag').classList.toggle('hidden', !isEd);
    $('statusCursor').classList.toggle('hidden', !isEd);
    $('statusIndent').classList.toggle('hidden', !isEd);
    $('statusEncoding').classList.toggle('hidden', !isEd);
    $('statusLang').classList.toggle('hidden', !isEd);

    if (isEd) {
      $('editorBreadcrumb').innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px;margin-right:4px;opacity:.75"><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/></svg>${escapeHtml(tab.title)}`;
      $('codeInput').value = tab.content || '';
      renderEditorContent();
    } else if (tab.kind === 'explore') {
      renderExplore();
    }
    renderTabs();
  }

  function renderEditorContent() {
    const tab = state.tabs.find((t) => t.id === state.activeTabId);
    if (!tab || tab.kind !== 'editor') return;
    const code = $('codeInput').value;
    tab.content = code;
    $('codeHighlight').innerHTML = highlightLuau(code);
    $('minimap').textContent = code;
    const lineCount = Math.max(1, code.split('\n').length);
    $('lineNumbers').textContent = Array.from({ length: lineCount }, (_, i) => i + 1).join('\n');

    const problems = analyzeLuau(code);
    const errs = problems.filter((p) => p.type === 'error').length;
    const warns = problems.filter((p) => p.type === 'warning').length;
    $('errCount').textContent = errs;
    $('warnCount').textContent = warns;
    const badge = $('problemsBadge');
    badge.textContent = problems.length;
    badge.classList.toggle('hidden', problems.length === 0);

    const pb = $('problemsBody');
    if (!problems.length) {
      pb.innerHTML = '<div class="muted-small">ไม่พบข้อผิดพลาดหรือคำเตือนในสคริปต์นี้</div>';
    } else {
      pb.innerHTML = problems.map((p) =>
        `<div class="log-line log-type-${p.type}"><span class="log-ts">บรรทัด ${p.line}</span><span>${escapeHtml(p.text)}</span></div>`
      ).join('');
    }
  }

  function updateCursorPos() {
    const ta = $('codeInput');
    const before = ta.value.slice(0, ta.selectionStart);
    const lines = before.split('\n');
    $('statusCursor').textContent = `บรรทัด ${lines.length}, คอลัมน์ ${lines[lines.length - 1].length + 1}`;
  }

  function renderConsole() {
    const body = $('consoleBody');
    const q = ($('consoleSearch').value || '').trim().toLowerCase();
    const showTs = state.settings?.console?.timestamps ?? true;
    const filtered = state.logs.filter((l) =>
      state.consoleFilters[l.type] && (!q || l.text.toLowerCase().includes(q))
    );
    body.innerHTML = filtered.map((l) =>
      `<div class="log-line log-type-${l.type}">${showTs ? `<span class="log-ts">${l.ts}</span>` : ''}<span>${escapeHtml(l.text)}</span></div>`
    ).join('');
    body.scrollTop = body.scrollHeight;
  }

  async function logConsole(type, text) {
    const res = await api('/api/console/log', { method: 'POST', body: { type, text } });
    state.logs = res.logs;
    renderConsole();
  }

  function renderExplore() {
    const src = $('exploreSource').value;
    const q = ($('exploreSearch').value || '').trim().toLowerCase();
    const sort = $('exploreSort').value;
    let items = EXPLORE_TEMPLATES.filter((it) =>
      (src === 'all' || it.category === src) && (!q || it.title.toLowerCase().includes(q) || it.tag.toLowerCase().includes(q))
    );
    if (sort === 'popular') items = [...items].sort((a, b) => b.views - a.views);

    const grid = $('exploreGrid');
    grid.innerHTML = '';
    items.forEach((it) => {
      const card = document.createElement('div');
      card.className = 'script-card';
      card.innerHTML = `
        <div class="card-banner">
          <div class="card-badges">
            <span class="card-badge">✓ ฟรี</span>
            <span class="card-badge">🌐 ${escapeHtml(it.tag)}</span>
          </div>
          <span class="card-views">👁 ${it.views}</span>
        </div>
        <div class="card-body">
          <div class="card-title">${escapeHtml(it.title)}</div>
          <div class="card-meta">แม่แบบ Luau • Sky</div>
          <div class="card-actions">
            <button class="card-btn-primary">▶ รัน</button>
            <button class="card-btn-secondary">↗ เปิดในแท็บ</button>
          </div>
        </div>`;
      card.querySelector('.card-btn-primary').addEventListener('click', () => runScriptText(it.title, it.code));
      card.querySelector('.card-btn-secondary').addEventListener('click', () => createEditorTab(it.title + '.luau', it.code));
      grid.appendChild(card);
    });
  }

  async function runScriptText(name, code) {
    const problems = analyzeLuau(code);
    const errs = problems.filter((p) => p.type === 'error');
    if (errs.length) {
      await logConsole('error', `[${name}] พบข้อผิดพลาด ${errs.length} จุด: ${errs[0].text}`);
      showToast('สคริปต์มีข้อผิดพลาด ตรวจสอบที่แท็บปัญหา');
      return;
    }
    if (state.connected) {
      try {
        const res = await fetch('/api/execute', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, code }),
        });
        const data = await res.json();
        if (data.ok) {
          showToast(`ส่ง "${name}" แล้ว`);
        } else {
          showToast(data.error || 'ส่งสคริปต์ไม่สำเร็จ');
        }
        return;
      } catch (e) {
        await logConsole('error', e.message);
        showToast('ส่งสคริปต์ไม่สำเร็จ');
        return;
      }
    }
    const prints = [...code.matchAll(/print\s*\(([^)]+)\)/g)].map((m) => m[1].replace(/^["']|["']$/g, ''));
    await logConsole('system', `รันสคริปต์ "${name}" ในโหมดจำลองภายใน Sky`);
    if (prints.length) {
      for (const p of prints) await logConsole('output', p);
    } else {
      await logConsole('output', 'ทำงานเสร็จสิ้น (ไม่มีข้อความ print)');
    }
    showToast(`รัน "${name}" เรียบร้อย`);
  }

  async function saveCurrentScript(folder = 'scripts') {
    const tab = state.tabs.find((t) => t.id === state.activeTabId);
    if (!tab || tab.kind !== 'editor') return;
    let name = tab.savedName;
    if (!name || tab.folder !== folder) {
      name = await skyPrompt(folder === 'autoexec' ? 'ตั้งชื่อไฟล์สำหรับรันอัตโนมัติ' : 'ตั้งชื่อไฟล์สคริปต์', tab.title.endsWith('.luau') ? tab.title : `${tab.title}.luau`);
      if (!name) return;
    }
    const res = await api('/api/scripts/save', { method: 'POST', body: { folder, name, content: tab.content } });
    tab.savedName = res.name;
    tab.folder = folder;
    tab.title = res.name;
    tab.dirty = false;
    state.scripts = res.scripts;
    state.autoexec = res.autoexec;
    state.savedAtLeastOnce = true;
    $('chkSaveScript').classList.add('done');
    $('chkSaveScript').querySelector('.check-dot').textContent = '✓';
    $('checklistProgress').textContent = '4 จาก 4';
    if (!state.recent.includes(res.name)) state.recent.unshift(res.name);
    renderRecent();
    renderSidebar();
    setActiveTab(tab.id);
    showToast(`บันทึก "${res.name}" เรียบร้อยแล้ว`);
  }

  // --- Settings UI ---
  function toggleHtml(path, checked) {
    return `<label class="toggle"><input type="checkbox" data-spath="${path}" ${checked ? 'checked' : ''} /><span class="toggle-slider"></span></label>`;
  }

  function renderSettingsPage() {
    const s = state.settings;
    const body = $('settingsBody');
    const page = state.settingsPage;
    let html = '';

    if (page === 'appearance') {
      html = `
        <h2 class="settings-h2">รูปลักษณ์</h2>
        <div class="settings-card">
          <div class="srow"><div><div class="srow-title">ธีมสี</div><div class="srow-desc">เลือกธีมมาตรฐานหรือปรับแต่งสีเอง</div></div>
            <select class="sky-select" data-spath="appearance.theme">
              <option value="custom" ${s.appearance.theme === 'custom' ? 'selected' : ''}>กำหนดเอง</option>
              <option value="dark" ${s.appearance.theme === 'dark' ? 'selected' : ''}>มืด (Dark)</option>
              <option value="light" ${s.appearance.theme === 'light' ? 'selected' : ''}>สว่าง (Light)</option>
            </select>
          </div>
          <div class="srow"><div><div class="srow-title">โหมดสตรีมเมอร์</div><div class="srow-desc">เบลอข้อมูลสำคัญ เช่น ชื่อผู้ใช้ และ Bearer Token</div></div>${toggleHtml('appearance.streamerMode', s.appearance.streamerMode)}</div>
          <div class="srow"><div><div class="srow-title">คำแนะนำเครื่องมือ (Tooltips)</div><div class="srow-desc">แสดงป้ายอธิบายเล็กๆ เมื่อชี้เมาส์บนปุ่มควบคุม</div></div>${toggleHtml('appearance.tooltips', s.appearance.tooltips)}</div>
        </div>
        <h3 class="settings-h3">ธีมกำหนดเอง</h3>
        <div class="settings-card">
          <div class="srow"><div><div class="srow-title">พื้นหลังแอป</div><div class="srow-desc">--bg-app</div></div>
            <div class="color-pair"><input type="color" data-spath="appearance.bgApp" value="${s.appearance.bgApp}" /><input type="text" data-spath="appearance.bgApp" value="${s.appearance.bgApp}" /></div>
          </div>
          <div class="srow"><div><div class="srow-title">แถบชื่อเรื่อง</div><div class="srow-desc">--bg-chrome</div></div>
            <div class="color-pair"><input type="color" data-spath="appearance.bgChrome" value="${s.appearance.bgChrome}" /><input type="text" data-spath="appearance.bgChrome" value="${s.appearance.bgChrome}" /></div>
          </div>
          <div class="srow"><div><div class="srow-title">แถบตัวสำรวจ</div><div class="srow-desc">--bg-sidebar</div></div>
            <div class="color-pair"><input type="color" data-spath="appearance.bgSidebar" value="${s.appearance.bgSidebar}" /><input type="text" data-spath="appearance.bgSidebar" value="${s.appearance.bgSidebar}" /></div>
          </div>
        </div>`;
    } else if (page === 'editor') {
      html = `
        <h2 class="settings-h2">ตัวแก้ไขโค้ด</h2>
        <div class="settings-card">
          <div class="srow"><div><div class="srow-title">ขนาดตัวอักษร</div><div class="srow-desc">10–24 พิกเซล</div></div>
            <div class="stepper"><button data-step="editor.fontSize:-1:10:24">−</button><span>${s.editor.fontSize}</span><button data-step="editor.fontSize:1:10:24">+</button></div>
          </div>
          <div class="srow"><div><div class="srow-title">ความกว้างการเยื้อง</div><div class="srow-desc">จำนวนช่องว่างต่อ 1 ระดับการเยื้อง</div></div>
            <select class="sky-select" data-spath="editor.indentWidth" data-num="1">
              <option value="2" ${s.editor.indentWidth === 2 ? 'selected' : ''}>2 คอลัมน์</option>
              <option value="4" ${s.editor.indentWidth === 4 ? 'selected' : ''}>4 คอลัมน์</option>
              <option value="8" ${s.editor.indentWidth === 8 ? 'selected' : ''}>8 คอลัมน์</option>
            </select>
          </div>
          <div class="srow"><div><div class="srow-title">ใช้เว้นวรรคแทนแท็บ</div><div class="srow-desc">ปิดตัวเลือกนี้เพื่อเยื้องด้วยแท็บจริง</div></div>${toggleHtml('editor.insertSpaces', s.editor.insertSpaces)}</div>
          <div class="srow"><div><div class="srow-title">ตัดบรรทัดอัตโนมัติ (Word wrap)</div><div class="srow-desc">ตัดบรรทัดยาวให้พอดีกับความกว้างหน้าต่าง</div></div>${toggleHtml('editor.wordWrap', s.editor.wordWrap)}</div>
          <div class="srow"><div><div class="srow-title">แผนที่ย่อ (Minimap)</div><div class="srow-desc">แสดงตัวอย่างโค้ดแบบย่อด้านขวา</div></div>${toggleHtml('editor.minimap', s.editor.minimap)}</div>
          <div class="srow"><div><div class="srow-title">เลขบรรทัด</div><div class="srow-desc">แสดงหมายเลขบรรทัดด้านซ้ายของโค้ด</div></div>${toggleHtml('editor.lineNumbers', s.editor.lineNumbers)}</div>
          <div class="srow"><div><div class="srow-title">สีคู่วงเล็บ</div><div class="srow-desc">เน้นสีให้วงเล็บแต่ละคู่เพื่อให้ดูง่าย</div></div>${toggleHtml('editor.bracketPairColors', s.editor.bracketPairColors)}</div>
          <div class="srow"><div><div class="srow-title">เคอร์เซอร์ลื่นไหล</div><div class="srow-desc">เลื่อนเคอร์เซอร์อย่างนุ่มนวล</div></div>${toggleHtml('editor.smoothCursor', s.editor.smoothCursor)}</div>
        </div>`;
    } else if (page === 'analysis') {
      html = `
        <h2 class="settings-h2">การวิเคราะห์โค้ด</h2>
        <div class="settings-card">
          <div class="srow"><div><div class="srow-title">เติมโค้ดอัตโนมัติ (Autocomplete)</div><div class="srow-desc">แนะนำคำสั่งและฟังก์ชัน Luau ขณะพิมพ์</div></div>${toggleHtml('analysis.autocomplete', s.analysis.autocomplete)}</div>
          <div class="srow"><div><div class="srow-title">ข้อผิดพลาดและคำเตือน</div><div class="srow-desc">ตรวจหาจุดผิดพลาดเบื้องต้นและนับจำนวนบนแถบสถานะ</div></div>${toggleHtml('analysis.errorsAndWarnings', s.analysis.errorsAndWarnings)}</div>
        </div>`;
    } else if (page === 'window') {
      html = `
        <h2 class="settings-h2">หน้าต่าง</h2>
        <div class="settings-card">
          <div class="srow"><div><div class="srow-title">ตำแหน่งแถบตัวสำรวจ</div><div class="srow-desc">เลือกว่าจะให้แถบไฟล์อยู่ด้านซ้ายหรือขวา</div></div>
            <select class="sky-select" data-spath="window.explorerSide">
              <option value="left" ${s.window.explorerSide === 'left' ? 'selected' : ''}>ซ้าย</option>
              <option value="right" ${s.window.explorerSide === 'right' ? 'selected' : ''}>ขวา</option>
            </select>
          </div>
          <div class="srow"><div><div class="srow-title">อยู่บนสุดเสมอ (Always on top)</div><div class="srow-desc">ปักหมุดหน้าต่างให้อยู่เหนือแอปอื่น</div></div>${toggleHtml('window.alwaysOnTop', s.window.alwaysOnTop)}</div>
        </div>`;
    } else if (page === 'client') {
      html = `
        <h2 class="settings-h2">ไคลเอนต์</h2>
        <div class="settings-card">
          <div class="srow"><div><div class="srow-title">เลือก API (QuorumAPI)</div><div class="srow-desc">สลับเอนจินสำหรับเชื่อมต่อและรันสคริปต์ (พร้อมสถานะ &amp; UNC/sUNC)</div></div><select id="selApiBase" onchange="localStorage.setItem('sky_api_base', this.value); fetch('/api/set-base',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({base:this.value})});"><option value="Rosemary">Rosemary [WORKING] (99% UNC | 100% sUNC | Lv.8)</option><option value="Xeno">Xeno [WORKING] (90% UNC | 41% sUNC | Lv.3)</option><option value="WeAreDevs">WeAreDevs [WORKING] (80% UNC | Lv.3)</option><option value="WutWare">WutWare [DOWNGRADE] (99% UNC | 100% sUNC | Lv.8)</option><option value="Velocity">Velocity [DOWNGRADE] (100% UNC | 100% sUNC | Lv.8)</option><option value="Tricore">Tricore [DOWNGRADE] (99% UNC | 100% sUNC | Lv.8)</option><option value="SupQ">supQ [DISCONTINUED] (99% UNC | 100% sUNC | Lv.8)</option></select></div>
          <div class="srow"><div><div class="srow-title">เชื่อมต่ออัตโนมัติ</div><div class="srow-desc">ตั้งค่าการเชื่อมต่ออัตโนมัติในพื้นที่ทำงาน Sky (โหมดท้องถิ่น)</div></div>${toggleHtml('client.autoAttach', s.client.autoAttach)}</div>
          <div class="srow"><div><div class="srow-title">รองรับหลายหน้าต่าง</div><div class="srow-desc">จัดการหลายเซสชันพร้อมกัน</div></div>${toggleHtml('client.multiInstance', s.client.multiInstance)}</div>
          <div class="srow"><div><div class="srow-title">แสดงชื่อผู้ใช้</div><div class="srow-desc">แสดงชื่อผู้ใช้แทนหมายเลขโปรเซส</div></div>${toggleHtml('client.showUsernames', s.client.showUsernames)}</div>
        </div>
        <h3 class="settings-h3">สภาพแวดล้อม</h3>
        <div class="settings-card">
          <div class="srow"><div><div class="srow-title">เปิดใช้งานการเชื่อมต่อเครือข่าย</div><div class="srow-desc">อนุญาตฟังก์ชันเสริมด้านเครือข่ายในเวิร์กสเปซ</div></div>${toggleHtml('client.enableNetwork', s.client.enableNetwork)}</div>
          <div class="srow"><div><div class="srow-title">ป้องกันการซื้อโดยไม่ตั้งใจ</div><div class="srow-desc">แสดงกล่องยืนยันก่อนทำรายการซื้อใดๆ</div></div>${toggleHtml('client.blockPurchases', s.client.blockPurchases)}</div>
        </div>`;
    } else if (page === 'agent') {
      const endpoint = `http://127.0.0.1:${s.agent.port}/mcp`;
      const statusText = state.mcpStatus.listening ? 'กำลังรอรับคำสั่งจากเอเจนต์' : (state.mcpStatus.error ? `ข้อผิดพลาด: ${state.mcpStatus.error}` : 'ปิดอยู่');
      html = `
        <h2 class="settings-h2">การเข้าถึงของเอเจนต์ (MCP)</h2>
        <div class="settings-card">
          <div class="srow"><div><div class="srow-title">เซิร์ฟเวอร์ MCP</div><div class="srow-desc">อนุญาตให้ AI เอเจนต์บนเครื่องนี้ดูแท็บ อ่านคอนโซล และจัดการสคริปต์ได้</div></div>${toggleHtml('agent.enabled', s.agent.enabled)}</div>
          <div class="srow"><div><div class="srow-title">พอร์ต</div><div class="srow-desc">เข้าถึงได้เฉพาะเครื่องนี้เท่านั้น ไม่เปิดออกเครือข่ายภายนอก</div></div>
            <div class="stepper"><button data-step="agent.port:-1:1024:65535">−</button><span>${s.agent.port}</span><button data-step="agent.port:1:1024:65535">+</button></div>
          </div>
          <div class="agent-box">
            <div class="agent-status"><i class="dot ${state.mcpStatus.listening ? 'green' : 'red'}"></i> <span>${escapeHtml(statusText)}</span></div>
            <div class="field-label">ENDPOINT</div>
            <input class="mono-input" readonly value="${endpoint}" />
            <div class="field-label">BEARER TOKEN</div>
            <input class="mono-input sensitive" readonly value="${s.agent.token}" />
            <div style="margin-top:12px;display:flex;align-items:center;gap:12px;">
              <button class="btn-attach" id="btnCopyMcpConfig">คัดลอกการตั้งค่าเอเจนต์</button>
              <span class="srow-desc">ผู้ที่มีโทเค็นนี้สามารถเรียกใช้เครื่องมือ MCP ได้ โปรดเก็บเป็นความลับ</span>
            </div>
          </div>
        </div>
        <h3 class="settings-h3">ไคลเอนต์เอเจนต์ที่รองรับ</h3>
        <div class="settings-card">
          <div class="srow"><div><div class="srow-title">Antigravity</div><div class="srow-desc">พร้อมเชื่อมต่อผ่าน mcp_config.json</div></div><span class="card-badge">พร้อมใช้</span></div>
          <div class="srow"><div><div class="srow-title">Claude Code</div><div class="srow-desc">รองรับ Streamable HTTP / JSON-RPC</div></div><span class="muted-small">คัดลอก config ด้านบน</span></div>
        </div>`;
    } else if (page === 'console') {
      html = `
        <h2 class="settings-h2">คอนโซล</h2>
        <div class="settings-card">
          <div class="srow"><div><div class="srow-title">แสดงคอนโซล</div><div class="srow-desc">แสดงแผงเอาต์พุตใต้ตัวแก้ไขโค้ด</div></div>${toggleHtml('console.showConsole', s.console.showConsole)}</div>
          <div class="srow"><div><div class="srow-title">เวลาประทับ (Timestamps)</div><div class="srow-desc">แสดงเวลาที่ได้รับข้อความไว้ด้านหน้าทุกบรรทัด</div></div>${toggleHtml('console.timestamps', s.console.timestamps)}</div>
          <div class="srow"><div><div class="srow-title">จำนวนบรรทัดย้อนหลัง</div><div class="srow-desc">จำนวนบรรทัดสูงสุดที่จะเก็บไว้ในคอนโซล</div></div>
            <div class="stepper"><button data-step="console.scrollback:-100:100:5000">−</button><span>${s.console.scrollback}</span><button data-step="console.scrollback:100:100:5000">+</button></div>
          </div>
          <div class="srow"><div><div class="srow-title">ส่งต่อเอาต์พุต</div><div class="srow-desc">แสดงข้อความเอาต์พุตทั้งหมดในคอนโซลนี้</div></div>${toggleHtml('console.redirectOutput', s.console.redirectOutput)}</div>
          <div class="srow"><div><div class="srow-title">ส่งต่อข้อผิดพลาด</div><div class="srow-desc">แสดงข้อผิดพลาดและคำเตือนในคอนโซลนี้ด้วย</div></div>${toggleHtml('console.redirectErrors', s.console.redirectErrors)}</div>
          <div class="srow"><div><div class="srow-title">ล้างเมื่อย้ายเซิร์ฟเวอร์</div><div class="srow-desc">ล้างคอนโซลอัตโนมัติเมื่อเริ่มเซสชันใหม่</div></div>${toggleHtml('console.clearOnTeleport', s.console.clearOnTeleport)}</div>
        </div>`;
    } else if (page === 'account') {
      html = `
        <h2 class="settings-h2">บัญชี</h2>
        <div class="settings-card">
          <div class="srow"><div><div class="srow-title">ชื่อผู้ใช้ที่แสดง</div><div class="srow-desc">แสดงบนหน้าเริ่มต้นของ Sky</div></div>
            <input class="mono-input" style="width:220px" data-spath="account.username" value="${escapeHtml(s.account.username)}" />
          </div>
          <div class="srow"><div><div class="srow-title">รีเซ็ตการตั้งค่าทั้งหมด</div><div class="srow-desc">คืนค่าธีม ตัวแก้ไขโค้ด และคอนโซลเป็นค่าเริ่มต้น</div></div>
            <button class="btn-attach" id="btnResetSettings">รีเซ็ตเป็นค่าเริ่มต้น</button>
          </div>
        </div>`;
    }

    body.innerHTML = html;

    body.querySelectorAll('[data-spath]').forEach((el) => {
      const ev = el.tagName === 'INPUT' && el.type === 'text' ? 'change' : 'change';
      el.addEventListener(ev, () => {
        const [sec, key] = el.dataset.spath.split('.');
        let val = el.type === 'checkbox' ? el.checked : el.value;
        if (el.dataset.num) val = Number(val);
        saveSettingsPatch({ [sec]: { [key]: val } });
      });
    });

    body.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [path, delta, min, max] = btn.dataset.step.split(':');
        const [sec, key] = path.split('.');
        const cur = Number(state.settings[sec][key]) || 0;
        const next = Math.min(Number(max), Math.max(Number(min), cur + Number(delta)));
        saveSettingsPatch({ [sec]: { [key]: next } });
      });
    });

    const copyBtn = $('btnCopyMcpConfig');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const cfg = JSON.stringify({
          sky: {
            type: 'streamable-http',
            url: `http://127.0.0.1:${s.agent.port}/mcp`,
            headers: { Authorization: `Bearer ${s.agent.token}` },
          },
        }, null, 2);
        navigator.clipboard?.writeText(cfg);
        showToast('คัดลอกการตั้งค่า MCP เรียบร้อยแล้ว');
      });
    }
    const resetBtn = $('btnResetSettings');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        const res = await api('/api/settings/reset', { method: 'POST' });
        state.settings = res.settings;
        state.mcpStatus = res.mcpStatus;
        applySettingsToDom();
        renderSettingsPage();
        showToast('รีเซ็ตการตั้งค่าเรียบร้อยแล้ว');
      });
    }
  }

  function openSettings(page = 'appearance') {
    state.settingsPage = page;
    document.querySelectorAll('.snav-item').forEach((b) => b.classList.toggle('active', b.dataset.spage === page));
    $('settingsOverlay').classList.remove('hidden');
    renderSettingsPage();
  }

  // --- Wire Events ---
  $('btnWinClose').addEventListener('click', () => window.close());
  $('btnWinMax').addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });
  $('btnWinMin').addEventListener('click', () => showToast('ย่อหน้าต่างผ่านแถบงาน Windows ได้เลย'));

  $('btnCollapseSidebar').addEventListener('click', () => {
    $('sidebar').classList.add('collapsed');
    $('btnExpandSidebar').classList.remove('hidden');
  });
  $('btnExpandSidebar').addEventListener('click', () => {
    $('sidebar').classList.remove('collapsed');
    $('btnExpandSidebar').classList.add('hidden');
  });

  document.querySelectorAll('.section-toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      const list = btn.nextElementSibling;
      list.classList.toggle('hidden');
      const chev = btn.querySelector('.chev');
      if (chev) chev.style.transform = list.classList.contains('hidden') ? 'rotate(-90deg)' : 'rotate(0deg)';
    });
  });

  $('filterScripts').addEventListener('input', renderSidebar);
  $('btnNewTab').addEventListener('click', () => createEditorTab());
  $('actNewScript').addEventListener('click', () => createEditorTab());
  $('actExplore').addEventListener('click', openExploreTab);
  $('actSettings').addEventListener('click', () => openSettings('appearance'));
  $('actAssistant').addEventListener('click', () => openSettings('agent'));

  $('btnAttach').addEventListener('click', async () => {
    const btn = $('btnAttach');
    if (!state.connected) {
      btn.disabled = true;
      btn.innerHTML = '<span>...</span> กำลังเชื่อมต่อ';
      try {
        const res = await fetch('/api/attach', { method: 'POST' });
        const data = await res.json();
        if (data.ok) {
          state.connected = true;
        } else {
          state.connected = false;
          await logConsole('error', data.error || 'เชื่อมต่อไม่สำเร็จ');
        }
      } catch (e) {
        state.connected = false;
        await logConsole('error', e.message);
      } finally {
        btn.disabled = false;
      }
    } else {
      state.connected = false;
      await logConsole('system', 'ยกเลิกการเชื่อมต่อพื้นที่ทำงาน');
    }
    btn.classList.toggle('connected', state.connected);
    btn.innerHTML = state.connected
      ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> เชื่อมต่อแล้ว'
      : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg> เชื่อมต่อ';
    $('statusClient').innerHTML = state.connected
      ? '<i class="dot green"></i> เชื่อมต่อ Potassium.dll แล้ว'
      : '<i class="dot red"></i> ยังไม่ได้เชื่อมต่อ';
    $('startClientText').textContent = state.connected ? 'เชื่อมต่อ WutWare พร้อมใช้งาน.' : 'ยังไม่ได้เชื่อมต่อไคลเอนต์.';
    try { localStorage.setItem('sky_connected', state.connected ? '1' : '0'); } catch {}
  });

  $('btnRun').addEventListener('click', () => {
    const tab = state.tabs.find((t) => t.id === state.activeTabId);
    if (tab && tab.kind === 'editor') runScriptText(tab.title, tab.content);
  });

  $('btnSaveScript').addEventListener('click', () => saveCurrentScript('scripts'));
  $('btnSaveAutoexec').addEventListener('click', () => saveCurrentScript('autoexec'));

  const codeInput = $('codeInput');
  codeInput.addEventListener('input', () => {
    const tab = state.tabs.find((t) => t.id === state.activeTabId);
    if (tab) tab.dirty = true;
    renderEditorContent();
    renderTabs();
    updateCursorPos();
    try {
      localStorage.setItem('sky_tabs_state', JSON.stringify({
        tabs: state.tabs,
        activeTabId: state.activeTabId,
      }));
    } catch {}
  });
  codeInput.addEventListener('scroll', () => {
    $('codeHighlight').scrollTop = codeInput.scrollTop;
    $('codeHighlight').scrollLeft = codeInput.scrollLeft;
    $('lineNumbers').scrollTop = codeInput.scrollTop;
  });
  codeInput.addEventListener('click', updateCursorPos);
  codeInput.addEventListener('keyup', updateCursorPos);
  codeInput.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const s = state.settings?.editor;
      const ins = s?.insertSpaces ? ' '.repeat(s.indentWidth || 4) : '\t';
      const start = codeInput.selectionStart;
      codeInput.value = codeInput.value.slice(0, start) + ins + codeInput.value.slice(codeInput.selectionEnd);
      codeInput.selectionStart = codeInput.selectionEnd = start + ins.length;
      renderEditorContent();
      updateCursorPos();
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      saveCurrentScript('scripts');
    }
  });

  // Console controls
  document.querySelectorAll('.console-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.consoleTab = btn.dataset.ctab;
      document.querySelectorAll('.console-tab').forEach((b) => b.classList.toggle('active', b === btn));
      $('consoleBody').classList.toggle('hidden', state.consoleTab !== 'console');
      $('problemsBody').classList.toggle('hidden', state.consoleTab !== 'problems');
    });
  });
  $('consoleSearch').addEventListener('input', renderConsole);
  $('btnClearConsole').addEventListener('click', async () => {
    const res = await api('/api/console/clear', { method: 'POST' });
    state.logs = res.logs;
    renderConsole();
  });
  $('btnConsoleFilter').addEventListener('click', (e) => {
    e.stopPropagation();
    $('consoleFilterMenu').classList.toggle('hidden');
  });
  document.querySelectorAll('[data-ftype]').forEach((cb) => {
    cb.addEventListener('change', () => {
      state.consoleFilters[cb.dataset.ftype] = cb.checked;
      renderConsole();
    });
  });
  $('btnToggleConsole').addEventListener('click', () => $('consolePanel').classList.toggle('collapsed'));
  $('btnCloseConsole').addEventListener('click', () => saveSettingsPatch({ console: { showConsole: false } }));

  // Indentation modal
  $('statusIndent').addEventListener('click', () => $('indentModal').classList.remove('hidden'));
  $('indentModal').addEventListener('click', (e) => {
    if (e.target === $('indentModal')) $('indentModal').classList.add('hidden');
  });
  document.querySelectorAll('[data-indent]').forEach((btn) => {
    btn.addEventListener('click', () => {
      saveSettingsPatch({ editor: { insertSpaces: btn.dataset.indent === 'spaces' } });
      $('indentModal').classList.add('hidden');
    });
  });

  // Explore controls
  $('exploreSource').addEventListener('change', renderExplore);
  $('exploreSearch').addEventListener('input', renderExplore);
  $('exploreSort').addEventListener('change', renderExplore);

  // Settings controls
  $('btnCloseSettings').addEventListener('click', () => $('settingsOverlay').classList.add('hidden'));
  document.querySelectorAll('.snav-item').forEach((btn) => {
    btn.addEventListener('click', () => openSettings(btn.dataset.spage));
  });
  $('settingsSearch').addEventListener('input', (e) => {
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('.snav-item').forEach((b) => {
      b.classList.toggle('hidden', q && !b.textContent.toLowerCase().includes(q));
    });
  });

  document.addEventListener('click', () => $('consoleFilterMenu').classList.add('hidden'));
  document.addEventListener('dragover', (e) => { e.preventDefault(); });
  document.addEventListener('drop', async (e) => {
    e.preventDefault();
    const files = e.dataTransfer?.files;
    if (!files || !files.length) return;
    for (const f of files) {
      if (/\.(luau|lua|txt)$/i.test(f.name)) {
        const text = await f.text();
        createEditorTab(f.name, text);
        showToast(`เปิดไฟล์ "${f.name}" แล้ว`);
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      $('settingsOverlay').classList.add('hidden');
      $('indentModal').classList.add('hidden');
      $('consoleFilterMenu').classList.add('hidden');
    }
  });

  // Init
  let skyCtxMenu = null;
  function closeSkyCtx() {
    if (skyCtxMenu) { skyCtxMenu.remove(); skyCtxMenu = null; }
  }
  document.addEventListener('click', closeSkyCtx);

  document.addEventListener('contextmenu', (e) => {
    const inp = e.target.closest('#codeInput');
    if (inp) {
      e.preventDefault();
      closeSkyCtx();
      const menu = document.createElement('div');
      menu.style.cssText = `position:fixed;left:${e.clientX}px;top:${e.clientY}px;z-index:9999;min-width:160px;background:#1a1a1d;border:1px solid #2e2e36;border-radius:8px;padding:4px;box-shadow:0 12px 32px rgba(0,0,0,0.55);font-size:12.5px;color:#e4e4e7;animation:skyFadeSlide .12s ease-out;`;
      const items = [
        ['ตัด (Cut)', () => { const s = inp.value.slice(inp.selectionStart, inp.selectionEnd); if (s) { navigator.clipboard?.writeText(s); inp.setRangeText('', inp.selectionStart, inp.selectionEnd, 'end'); inp.dispatchEvent(new Event('input')); } }],
        ['คัดลอก (Copy)', () => { const s = inp.value.slice(inp.selectionStart, inp.selectionEnd); if (s) navigator.clipboard?.writeText(s); }],
        ['วาง (Paste)', async () => { try { const t = await navigator.clipboard.readText(); inp.setRangeText(t, inp.selectionStart, inp.selectionEnd, 'end'); inp.dispatchEvent(new Event('input')); } catch {} }],
        ['เลือกทั้งหมด (Select All)', () => { inp.focus(); inp.select(); }],
        ['จัดระเบียบโค้ด (Format)', () => {
          const lines = inp.value.replace(/\r\n/g, '\n').split('\n');
          let indent = 0;
          const out = [];
          for (const raw of lines) {
            const t = raw.trim();
            if (!t) { out.push(''); continue; }
            if (/^(end|until|else|elseif|\}|\))\b/.test(t)) indent = Math.max(0, indent - 1);
            out.push('    '.repeat(indent) + t);
            if (/\b(then|do|repeat|function\s*\([^)]*\)|\{|\()\s*$/.test(t) && !/\bend\s*$/.test(t)) indent++;
          }
          inp.value = out.join('\n');
          inp.dispatchEvent(new Event('input'));
          showToast('จัดระเบียบโค้ดแล้ว');
        }],
        ['ปลดล็อก FPS (999)', () => { runScriptText('FPS Unlocker', 'if setfpscap then setfpscap(999) end'); }],
        ['ล้างโค้ด (Clear)', () => { inp.value = ''; inp.dispatchEvent(new Event('input')); }],
      ];
      for (const [label, fn] of items) {
        const b = document.createElement('button');
        b.textContent = label;
        b.style.cssText = 'display:block;width:100%;text-align:left;background:transparent;border:none;color:#e4e4e7;padding:6px 10px;border-radius:5px;cursor:pointer;font-family:inherit;font-size:12.5px;';
        b.onmouseenter = () => b.style.background = '#2a2a30';
        b.onmouseleave = () => b.style.background = 'transparent';
        b.onclick = () => { closeSkyCtx(); fn(); };
        menu.appendChild(b);
      }
      document.body.appendChild(menu);
      skyCtxMenu = menu;
      return;
    }
    if (!e.target.closest('.tab')) {
      e.preventDefault();
    }
  });

  $('btnKillRoblox')?.addEventListener('click', async () => {
    await fetch('/api/kill-roblox', { method: 'POST' });
    state.connected = false;
    try { localStorage.setItem('sky_connected', '0'); } catch {}
    const btn = $('btnAttach');
    btn.classList.remove('connected');
    btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg> เชื่อมต่อ';
    $('statusClient').innerHTML = '<i class="dot red"></i> ยังไม่ได้เชื่อมต่อ';
    $('startClientText').textContent = 'ยังไม่ได้เชื่อมต่อไคลเอนต์.';
    showToast('ปิดเกม Roblox แล้ว');
  });

  setInterval(async () => {
    if (state.settings?.client?.autoAttach && !state.connected) {
      try {
        const r = await fetch('/api/roblox-status').then((x) => x.json());
        if (r.running) $('btnAttach')?.click();
      } catch {}
    }
  }, 3000);

  document.addEventListener('dragover', (e) => { e.preventDefault(); });
  document.addEventListener('drop', async (e) => {
    e.preventDefault();
    const files = e.dataTransfer?.files;
    if (!files || !files.length) return;
    for (const f of files) {
      if (/\.(luau|lua|txt)$/i.test(f.name)) {
        const text = await f.text();
        createEditorTab(f.name, text);
        showToast(`เปิดไฟล์ "${f.name}" แล้ว`);
      }
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.key === 'Enter') {
      e.preventDefault();
      $('btnRun')?.click();
    } else if (e.ctrlKey && e.key.toLowerCase() === 's') {
      e.preventDefault();
      $('btnSaveScript')?.click();
    }
  });

  $('btnWinMin')?.addEventListener('click', () => window.chrome?.webview?.postMessage('min'));
  $('btnWinMax')?.addEventListener('click', () => window.chrome?.webview?.postMessage('max'));
  $('btnWinClose')?.addEventListener('click', () => window.chrome?.webview?.postMessage('close'));
  document.querySelector('.titlebar')?.addEventListener('mousedown', (e) => {
    if (e.button === 0 && !e.target.closest('button')) {
      window.chrome?.webview?.postMessage('drag');
    }
  });

  (async function init() {
    try {
    const data = await api('/api/state');
    const def = {
      appearance: { theme: 'custom', streamerMode: false, tooltips: true, baseTheme: 'dark', bgApp: '#151516', bgChrome: '#1a1a1b', bgSidebar: '#141415' },
      editor: { fontSize: 15, indentWidth: 4, insertSpaces: true, wordWrap: false, minimap: false, lineNumbers: true, bracketPairColors: true, smoothCursor: true },
      analysis: { autocomplete: true, errorsAndWarnings: true },
      window: { explorerSide: 'left', alwaysOnTop: false },
      client: { autoAttach: false, multiInstance: false, showUsernames: true, enableNetwork: false, blockPurchases: true },
      agent: { enabled: true, port: 8226, token: '' },
      console: { showConsole: true, timestamps: true, scrollback: 500, redirectOutput: true, redirectErrors: true, clearOnTeleport: false },
      account: { username: 'ผู้ใช้ Sky' },
    };
    const ds = data.settings || {};
    state.settings = {
      appearance: { ...def.appearance, ...(ds.appearance || {}) },
      editor: { ...def.editor, ...(ds.editor || {}) },
      analysis: { ...def.analysis, ...(ds.analysis || {}) },
      window: { ...def.window, ...(ds.window || {}) },
      client: { ...def.client, ...(ds.client || {}) },
      agent: { ...def.agent, ...(ds.agent || {}) },
      console: { ...def.console, ...(ds.console || {}) },
      account: { ...def.account, ...(ds.account || {}) },
    };
    state.mcpStatus = data.mcpStatus;
    state.scripts = data.scripts || [];
    state.autoexec = data.autoexec || [];
    state.logs = data.logs || [];
    applySettingsToDom();
    renderSidebar();
    if (localStorage.getItem('sky_connected') === '1') {
      state.connected = true;
      const btn = $('btnAttach');
      btn.classList.add('connected');
      btn.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg> เชื่อมต่อแล้ว';
      $('statusClient').innerHTML = '<i class="dot green"></i> เชื่อมต่อ WutWare แล้ว';
      $('startClientText').textContent = 'เชื่อมต่อ WutWare พร้อมใช้งาน.';
    }
    let restored = false;
    try {
      const saved = JSON.parse(localStorage.getItem('sky_tabs_state') || 'null');
      if (saved && Array.isArray(saved.tabs) && saved.tabs.length > 0) {
        state.tabs = saved.tabs;
        setActiveTab(saved.activeTabId || state.tabs[0].id);
        restored = true;
      }
    } catch {}
    if (!restored) setActiveTab('start');
    const isNewerVer = (remote, local) => {
      const a = String(remote || '').replace(/^v/i, '').split('.').map(Number);
      const b = String(local || '').replace(/^v/i, '').split('.').map(Number);
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        if ((a[i] || 0) > (b[i] || 0)) return true;
        if ((a[i] || 0) < (b[i] || 0)) return false;
      }
      return false;
    };
    fetch('https://api.github.com/repos/meguyZ/Sky/releases/latest')
      .then((r) => r.json())
      .then((rel) => {
        if (rel && rel.tag_name && isNewerVer(rel.tag_name, 'v1.0.2')) {
          logConsole('system', `พบเวอร์ชันใหม่ ${rel.tag_name}`);
          const bar = document.createElement('div');
          bar.style.cssText = 'position:fixed;bottom:34px;right:16px;z-index:9997;background:#1a1a1d;border:1px solid #32323a;border-radius:8px;padding:10px 14px;display:flex;align-items:center;gap:12px;box-shadow:0 10px 28px rgba(0,0,0,0.5);animation:skyFadeSlide .2s ease-out;font-size:12.5px;color:#e4e4e7;';
          bar.innerHTML = `<span>มีอัปเดตใหม่ <b>${escapeHtml(rel.tag_name)}</b></span><button id="btnDoUpdate" style="background:#e4e4e7;color:#141416;border:none;border-radius:5px;padding:5px 10px;font-weight:600;cursor:pointer;font-size:12px;">อัปเดตเลย</button><button id="btnDismissUpd" style="background:transparent;border:none;color:#8a8a93;cursor:pointer;font-size:13px;">✕</button>`;
          document.body.appendChild(bar);
          bar.querySelector('#btnDismissUpd').onclick = () => bar.remove();
          bar.querySelector('#btnDoUpdate').onclick = async () => {
            bar.querySelector('#btnDoUpdate').textContent = 'กำลังโหลด...';
            await fetch('/api/self-update', { method: 'POST' });
            setTimeout(() => window.chrome?.webview?.postMessage('close'), 1500);
          };
        }
      })
      .catch(() => {});
    } catch (err) {
      console.error('Sky init error:', err);
    } finally {
      const loader = $('loadingOverlay');
      if (loader) {
        loader.style.opacity = '0';
        setTimeout(() => loader.remove(), 260);
      }
    }
  })();
})();
