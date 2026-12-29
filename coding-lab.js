/* VENOM - AI Coding Lab (Agent: TONY) */
(function () {
  'use strict';

  // ===== તમારા backend મુજબ ફક્ત આ ભાગ બદલો =====
  const BACKEND_URL = 'https://YOUR-APP.onrender.com/api/chat';
  async function askTony(prompt) {
    const res = await fetch(BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent: 'TONY', message: prompt })
    });
    if (!res.ok) throw new Error('Backend error ' + res.status);
    const data = await res.json();
    const text = data.reply || data.response || data.text;
    if (!text) throw new Error('Backend ના જવાબમાં reply મળ્યો નથી');
    return text;
  }
  // ================================================

  const KEY = 'venom_coding_lab';
  let files = { 'index.html': '', 'style.css': '', 'app.js': '' };
  let history = [];
  let current = 'index.html';
  let lastErrors = [];
  let pending = null;
  let runId = 0;

  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) { files = s.files; history = s.history; current = Object.keys(files)[0]; }
  } catch (e) {}

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify({ files, history })); }
    catch (e) { log('⚠️ Save થઈ શક્યું નહીં (storage ભરાઈ ગયું હોઈ શકે)'); }
  }

  // ---------- UI ----------
  const style = document.createElement('style');
  style.textContent = `
  #cl-open{position:fixed;right:12px;bottom:90px;z-index:9998;background:#e11d48;color:#fff;border:0;border-radius:30px;padding:12px 16px;font-weight:bold}
  #cl{position:fixed;inset:0;z-index:9999;background:#0b0f1a;color:#e5e7eb;display:none;overflow:auto;padding:12px;font-family:sans-serif}
  #cl button{background:#1f2937;color:#fff;border:1px solid #374151;border-radius:8px;padding:9px 11px;margin:3px}
  #cl button.on{background:#e11d48}
  #cl textarea,#cl select{width:100%;box-sizing:border-box;background:#111827;color:#e5e7eb;border:1px solid #374151;border-radius:8px;padding:8px}
  #cl-code{height:260px;font-family:monospace;font-size:13px;white-space:pre}
  #cl-log{background:#000;border-radius:8px;padding:10px;white-space:pre-wrap;word-break:break-word;min-height:80px;font-size:13px}
  #cl-frame{width:100%;height:220px;background:#fff;border:0;border-radius:8px}`;
  document.head.appendChild(style);

  const openBtn = document.createElement('button');
  openBtn.id = 'cl-open';
  openBtn.textContent = '🧪 Coding Lab';

  const box = document.createElement('div');
  box.id = 'cl';
  box.innerHTML = `
    <button data-a="close">✖ બંધ</button> <b>07. AI Coding Lab — TONY</b>
    <textarea id="cl-task" rows="3" placeholder="કેવી website બનાવવી છે તે લખો"></textarea>
    <button data-a="generate">⚡ Code બનાવો</button><button data-a="demo">🐞 Test Case</button>
    <div id="cl-tabs"></div>
    <button data-a="add">＋ File</button><button data-a="del">🗑 File</button>
    <textarea id="cl-code" spellcheck="false"></textarea>
    <button data-a="run">▶ Test ચલાવો</button><button data-a="review">🔍 Review</button>
    <button data-a="fix">🛠 Fix સૂચવો</button><button data-a="apply">✅ Fix લાગુ કરો</button>
    <button data-a="save">💾 Version Save</button><button data-a="zip">📦 ZIP</button>
    <select id="cl-history"></select>
    <div id="cl-log"></div>
    <iframe id="cl-frame" sandbox="allow-scripts"></iframe>`;
  document.body.append(openBtn, box);
  // cl-slot હોય તો button ત્યાં ગોઠવાય, નહીં તો ખૂણામાં તરતું રહે
  const slot = document.getElementById('cl-slot');
  if (slot) {
    openBtn.style.cssText = 'position:static;display:block;width:100%;margin:10px 0';
    slot.appendChild(openBtn);
  }

  const $ = (id) => box.querySelector('#' + id);
  function log(msg) { $('cl-log').textContent += msg + '\n'; }
  function clearLog() { $('cl-log').textContent = ''; }

  function render() {
    if (!(current in files)) current = Object.keys(files)[0];
    $('cl-tabs').innerHTML = '';
    Object.keys(files).forEach((name) => {
      const b = document.createElement('button');
      b.textContent = name;
      if (name === current) b.className = 'on';
      b.onclick = () => { current = name; render(); };
      $('cl-tabs').appendChild(b);
    });
    $('cl-code').value = files[current] || '';
    const sel = $('cl-history');
    sel.innerHTML = '<option value="">🕘 Version History</option>';
    history.forEach((v, i) => sel.add(new Option(v.time + ' — ' + v.note, i)));
  }

  function snapshot(note) {
    history.unshift({ time: new Date().toLocaleString(), note, files: { ...files } });
    history = history.slice(0, 15);
    persist();
  }

  // ---------- AI ----------
  function parseFiles(text) {
    const data = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    const out = data.files;
    if (!out || !Object.keys(out).length || Object.values(out).some((v) => typeof v !== 'string')) {
      throw new Error('TONY એ સાચા format માં files આપી નથી. ફરી પ્રયત્ન કરો.');
    }
    return out;
  }
  const FORMAT = 'Reply with ONLY JSON: {"files":{"filename":"full content"},"note":"short Gujarati explanation"}';
  const project = () => JSON.stringify(files);

  async function generate() {
    const task = $('cl-task').value.trim();
    if (!task) return log('પહેલાં લખો કે શું બનાવવું છે.');
    log('TONY code બનાવે છે...');
    const out = parseFiles(await askTony(
      'You are TONY, a coding agent. Build a small website with index.html, style.css, app.js. Task: ' + task + '\n' + FORMAT));
    snapshot('Generate પહેલાં');
    files = out; lastErrors = []; pending = null;
    snapshot('TONY એ બનાવ્યું');
    render(); log('✅ Files તૈયાર. હવે Test ચલાવો.');
  }

  async function review() {
    clearLog(); log('TONY review કરે છે...');
    log(await askTony('Review this project for bugs and security problems. Answer in simple Gujarati with file names.\n' + project()));
  }

  // AI વગર ચાલતા સામાન્ય typo fixes
  const TYPOS = [
    [/getElementByID\b/g, 'getElementById'],
    [/addEventlistener\b/g, 'addEventListener'],
    [/\.innerHtml\b/g, '.innerHTML'],
    [/\.textcontent\b/g, '.textContent'],
    [/querySelecter\b/g, 'querySelector']
  ];
  function localFix() {
    const out = { ...files }, notes = [];
    Object.keys(out).filter((n) => /\.(js|html)$/.test(n) && n !== 'test.js').forEach((n) => {
      TYPOS.forEach(([bad, good]) => {
        const found = out[n].match(bad);
        if (found) { notes.push(n + ': ' + found[0] + ' → ' + good); out[n] = out[n].replace(bad, good); }
      });
    });
    return notes.length ? { files: out, note: notes.join('\n') } : null;
  }

  async function fix() {
    pending = localFix();
    if (!pending) {
      log('TONY fix શોધે છે...');
      const reply = await askTony('Fix the bugs. Do not change test.js. Errors: ' + lastErrors.join(' | ') +
        '\nProject: ' + project() + '\n' + FORMAT);
      const changed = parseFiles(reply);
      delete changed['test.js'];
      pending = { files: { ...files, ...changed }, note: 'TONY ફેરફાર: ' + Object.keys(changed).join(', ') };
    }
    log('💡 સૂચન:\n' + pending.note + '\n"Fix લાગુ કરો" દબાવો.');
  }

  function apply() {
    if (!pending) return log('પહેલાં "Fix સૂચવો" દબાવો.');
    snapshot('Fix પહેલાં');
    files = pending.files; pending = null;
    snapshot('Fix પછી');
    render(); log('✅ Fix લાગુ થયું. ફરી Test ચલાવો.');
  }

  // ---------- Testing Runner ----------
  function buildPage(id) {
    const hook = `<script>
      function send(t,m){parent.postMessage({lab:${id},type:t,msg:m},'*')}
      window.onerror=function(m,s,l){send('error',m+'|'+l)};
      window.onunhandledrejection=function(e){send('error',String(e.reason)+'|0')};
      console.error=function(){send('error',Array.from(arguments).join(' ')+'|0')};
      function check(name,ok){send(ok?'pass':'fail',name)}
      window.addEventListener('load',function(){setTimeout(function(){send('done','')},300)});
    <\/script>`;
    let html = (files['index.html'] || '')
      .replace(/<link[^>]+href=["'](?:\.\/)?([^"']+\.css)["'][^>]*>/gi,
        (m, n) => files[n] !== undefined ? '<style>' + files[n] + '</style>' : m)
      .replace(/<script[^>]+src=["'](?:\.\/)?([^"']+\.js)["'][^>]*><\/script>/gi,
        (m, n) => files[n] !== undefined ? '<script>/*FILE:' + n + '*/\n' + files[n] + '\n<\/script>' : m);
    if (files['test.js']) html += '\n<script>/*FILE:test.js*/\n' + files['test.js'] + '\n<\/script>';
    return hook + '\n' + html;
  }

  // પેજની line ને સાચી file અને line માં ફેરવે
  function locate(page, line) {
    const rows = page.split('\n');
    for (let i = Math.min(line, rows.length) - 1; i >= 0; i--) {
      const m = rows[i].match(/\/\*FILE:(.+?)\*\//);
      if (m) return m[1] + ' line ' + (line - i - 1);
      if (i < line - 1 && rows[i].includes('</scr' + 'ipt>')) break;
    }
    return '';
  }

  let listener = null;
  function run() {
    clearLog(); lastErrors = [];
    const id = ++runId, page = buildPage(id);
    let failed = 0, passed = 0;
    if (listener) window.removeEventListener('message', listener);
    listener = (e) => {
      const d = e.data;
      if (e.source !== $('cl-frame').contentWindow || !d || d.lab !== id) return;
      if (d.type === 'error') {
        const cut = d.msg.lastIndexOf('|');
        const text = d.msg.slice(0, cut) + ' ' + locate(page, Number(d.msg.slice(cut + 1)));
        lastErrors.push(text); log('❌ Error: ' + text);
      }
      if (d.type === 'pass') { passed++; log('✅ PASS: ' + d.msg); }
      if (d.type === 'fail') { failed++; lastErrors.push('FAIL: ' + d.msg); log('❌ FAIL: ' + d.msg); }
      if (d.type === 'done') {
        const bad = lastErrors.length;
        log(bad ? '\n🔴 સમસ્યા મળી: ' + bad : '\n🟢 કોઈ error નથી. Test pass: ' + passed);
      }
    };
    window.addEventListener('message', listener);
    log('Test ચાલે છે...');
    $('cl-frame').srcdoc = page;
  }

  // ---------- ZIP (library વગર) ----------
  function crc32(bytes) {
    let c = ~0;
    for (const b of bytes) {
      c ^= b;
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
    }
    return ~c >>> 0;
  }
  function makeZip(map) {
    const enc = new TextEncoder(), parts = [], dir = [];
    const bin = (size, fields) => {
      const v = new DataView(new ArrayBuffer(size));
      fields.forEach(([at, val, len]) => len === 2 ? v.setUint16(at, val, true) : v.setUint32(at, val, true));
      return new Uint8Array(v.buffer);
    };
    let offset = 0, dirSize = 0;
    Object.entries(map).forEach(([name, text]) => {
      const n = enc.encode(name), d = enc.encode(text), crc = crc32(d);
      const local = bin(30, [[0, 0x04034b50], [4, 20, 2], [6, 0x800, 2], [12, 33, 2], [14, crc], [18, d.length], [22, d.length], [26, n.length, 2]]);
      const central = bin(46, [[0, 0x02014b50], [4, 20, 2], [6, 20, 2], [8, 0x800, 2], [14, 33, 2], [16, crc], [20, d.length], [24, d.length], [28, n.length, 2], [42, offset]]);
      parts.push(local, n, d);
      dir.push(central, n);
      offset += 30 + n.length + d.length;
      dirSize += 46 + n.length;
    });
    const count = Object.keys(map).length;
    const end = bin(22, [[0, 0x06054b50], [8, count, 2], [10, count, 2], [12, dirSize], [16, offset]]);
    return new Blob([...parts, ...dir, end], { type: 'application/zip' });
  }
  function zip() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(makeZip(files));
    a.download = 'venom-project.zip';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  // ---------- Test Case (જાણી જોઈને ભૂલ) ----------
  function demo() {
    snapshot('Test Case પહેલાં');
    files = {
      'index.html': '<!DOCTYPE html>\n<meta charset="utf-8">\n<link rel="stylesheet" href="style.css">\n<h2>Counter</h2>\n<p id="count">0</p>\n<button id="btn">+1</button>\n<script src="app.js"><\/script>\n',
      'style.css': 'body { font-family: sans-serif; text-align: center; }\nbutton { padding: 12px 24px; }\n',
      'app.js': "let n = 0;\nconst out = document.getElementById('count');\n// નીચેની line માં જાણી જોઈને ભૂલ છે\nconst btn = document.getElementByID('btn');\nbtn.addEventListener('click', () => {\n  out.textContent = ++n;\n});\n",
      'test.js': "document.getElementById('btn').click();\ncheck('button દબાવતાં count 1 થાય', document.getElementById('count').textContent === '1');\n"
    };
    current = 'app.js'; lastErrors = []; pending = null;
    persist(); render(); clearLog();
    log('🐞 Test Case તૈયાર. "Test ચલાવો" દબાવો.');
  }

  // ---------- Buttons ----------
  const actions = {
    close: () => { box.style.display = 'none'; },
    generate, review, fix, apply, run, zip, demo,
    save: () => { snapshot('Manual save'); render(); log('💾 Version save થયું.'); },
    add: () => {
      const n = (prompt('File નું નામ (દા.ત. about.html)') || '').trim();
      if (n && !(n in files)) { files[n] = ''; current = n; persist(); render(); }
    },
    del: () => {
      if (Object.keys(files).length > 1 && confirm(current + ' કાઢી નાખવી?')) {
        snapshot('Delete પહેલાં'); delete files[current]; persist(); render();
      }
    }
  };
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    b.disabled = true;
    try { await actions[b.dataset.a](); }
    catch (err) { log('❌ ' + err.message); }
    b.disabled = false;
  });
  $('cl-code').addEventListener('input', (e) => { files[current] = e.target.value; pending = null; persist(); });
  $('cl-history').addEventListener('change', (e) => {
    const v = history[e.target.value];
    if (!v || !confirm('આ version પાછું લાવવું?')) { e.target.value = ''; return; }
    snapshot('Restore પહેલાં');
    files = { ...v.files }; pending = null;
    persist(); render(); log('↩️ Version પાછું આવ્યું.');
  });
  openBtn.onclick = () => { box.style.display = 'block'; };
  render();
})();
