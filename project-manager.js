/* VENOM - 09 Autonomous Project Manager (STEVE + VENOM) */
(function () {
  'use strict';

  // ===== તમારા backend મુજબ ફક્ત આ ભાગ બદલો =====
  const BACKEND_URL = 'https://YOUR-APP.onrender.com/api/chat';
  async function askAgent(agent, message) {
    const res = await fetch(BACKEND_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent, message })
    });
    if (!res.ok) throw new Error('Backend error ' + res.status);
    const data = await res.json();
    const text = data.reply || data.response || data.text;
    if (!text) throw new Error('Backend ના જવાબમાં reply મળ્યો નથી');
    return text;
  }
  // ================================================

  const AGENTS = ['VENOM', 'JARVIS', 'TONY', 'VISION', 'KANG', 'STEVE'];
  const PRIORITY = { High: 0, Medium: 1, Low: 2 };
  const KEY = 'venom_project_manager';
  let project = { name: '', tasks: [] };
  let busy = false;

  try { project = JSON.parse(localStorage.getItem(KEY)) || project; } catch (e) {}
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(project)); }
    catch (e) { log('⚠️ Save થઈ શક્યું નહીં'); }
  }

  // ---------- તારીખ ----------
  const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const after = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return ymd(d); };

  // ---------- Task rules ----------
  const find = (id) => project.tasks.find((t) => t.id === id);
  const waiting = (t) => t.deps.filter((id) => find(id) && !find(id).done);
  const overdue = (t) => !t.done && t.due < ymd(new Date());
  function nextTask() {
    return project.tasks.filter((t) => !t.done && !waiting(t).length)
      .sort((a, b) => PRIORITY[a.priority] - PRIORITY[b.priority] || a.due.localeCompare(b.due))[0];
  }

  // AI કે test માંથી આવેલા tasks તપાસીને ગોઠવે
  function load(name, list) {
    if (!Array.isArray(list) || !list.length) throw new Error('કોઈ task મળ્યા નથી');
    const ids = list.map((t) => Number(t.id));
    const tasks = list.map((t, i) => ({
      id: ids[i],
      phase: String(t.phase || 'કામ'),
      title: String(t.title || 'Task ' + ids[i]),
      agent: AGENTS.includes(t.agent) ? t.agent : 'VENOM',
      priority: t.priority in PRIORITY ? t.priority : 'Medium',
      due: after(Math.max(0, Number(t.days) || 0)),
      // ફક્ત પહેલાંના tasks પર જ dependency, એટલે ગોળ ચક્કર ન બને
      deps: (t.deps || []).map(Number).filter((d) => ids.indexOf(d) > -1 && ids.indexOf(d) < i),
      done: false,
      output: ''
    }));
    if (new Set(ids).size !== ids.length || ids.some(isNaN)) throw new Error('Task id ખોટા છે, ફરી પ્રયત્ન કરો');
    project = { name, tasks };
    persist(); render();
  }

  function demo() {
    load('Website Project', [
      { id: 1, phase: '1. Planning', title: 'Website ના pages અને content નક્કી કરો', agent: 'JARVIS', priority: 'High', days: 1 },
      { id: 2, phase: '2. Design', title: 'Layout અને colours design કરો', agent: 'VISION', priority: 'High', days: 2, deps: [1] },
      { id: 3, phase: '2. Design', title: 'Banner image બનાવો', agent: 'KANG', priority: 'Low', days: 3, deps: [2] },
      { id: 4, phase: '3. Code', title: 'HTML, CSS, JS લખો', agent: 'TONY', priority: 'High', days: 4, deps: [2] },
      { id: 5, phase: '4. Testing', title: 'Mobile પર test કરો', agent: 'STEVE', priority: 'Medium', days: 5, deps: [3, 4] },
      { id: 6, phase: '5. Launch', title: 'છેલ્લો review અને launch', agent: 'VENOM', priority: 'Medium', days: 6, deps: [5] }
    ]);
  }

  // ---------- UI ----------
  const style = document.createElement('style');
  style.textContent = `
  #pm-open{position:fixed;right:12px;bottom:145px;z-index:9998;background:#7c3aed;color:#fff;border:0;border-radius:30px;padding:12px 16px;font-weight:bold}
  #pm{position:fixed;inset:0;z-index:9999;background:#0b0f1a;color:#e5e7eb;display:none;overflow:auto;padding:12px;font-family:sans-serif}
  #pm button,#pm select,#pm input{background:#1f2937;color:#fff;border:1px solid #374151;border-radius:8px;padding:8px;margin:3px}
  #pm textarea{width:100%;box-sizing:border-box;background:#111827;color:#e5e7eb;border:1px solid #374151;border-radius:8px;padding:8px}
  .pm-card{background:#111827;border-left:5px solid #7c3aed;border-radius:8px;padding:10px;margin:8px 0}
  .pm-card.done{border-color:#22c55e}.pm-card.late{border-color:#ef4444}.pm-card.lock{opacity:.6}
  .pm-card pre{white-space:pre-wrap;word-break:break-word}
  #pm progress{width:100%;height:18px}`;
  document.head.appendChild(style);

  const openBtn = document.createElement('button');
  openBtn.id = 'pm-open';
  openBtn.textContent = '📋 Project Manager';
  const box = document.createElement('div');
  box.id = 'pm';
  box.innerHTML = `
    <button data-a="close">✖ બંધ</button> <b>09. Project Manager — STEVE + VENOM</b>
    <textarea id="pm-goal" rows="3" placeholder="કયો project બનાવવો છે?"></textarea>
    <button data-a="plan">🧠 Roadmap બનાવો</button><button data-a="demo">🌐 Website Test</button>
    <div id="pm-dash"></div>
    <button data-a="next">▶ આગળનું Task ચલાવો</button><button data-a="all">⏩ બધા ચલાવો</button>
    <div id="pm-log"></div>
    <div id="pm-tasks"></div>`;
  document.body.append(openBtn, box);
  const slot = document.getElementById('cl-slot');
  if (slot) {
    openBtn.style.cssText = 'position:static;display:block;width:100%;margin:10px 0';
    slot.appendChild(openBtn);
  }

  const $ = (id) => box.querySelector('#' + id);
  function log(msg) { $('pm-log').textContent = msg; }
  function el(tag, text, parent) {
    const e = document.createElement(tag);
    if (text) e.textContent = text;
    parent.appendChild(e);
    return e;
  }

  function render() {
    const tasks = project.tasks, dash = $('pm-dash'), list = $('pm-tasks');
    dash.innerHTML = ''; list.innerHTML = '';
    if (!tasks.length) return;
    const done = tasks.filter((t) => t.done).length;
    el('h3', project.name + ' — ' + Math.round(done * 100 / tasks.length) + '%', dash);
    const bar = el('progress', '', dash); bar.max = tasks.length; bar.value = done;
    el('div', `✅ પૂરા ${done}  ⏳ બાકી ${tasks.length - done}  🔴 મોડા ${tasks.filter(overdue).length}`, dash);
    el('div', '👥 બાકી કામ: ' + AGENTS.map((a) => a + ' ' + tasks.filter((t) => !t.done && t.agent === a).length).join(' | '), dash);

    let phase = '';
    tasks.slice().sort((a, b) => a.phase.localeCompare(b.phase) || a.id - b.id).forEach((t) => {
      if (t.phase !== phase) { phase = t.phase; el('h4', '🗺 ' + phase, list); }
      const wait = waiting(t);
      const card = el('div', '', list);
      card.className = 'pm-card' + (t.done ? ' done' : overdue(t) ? ' late' : '') + (!t.done && wait.length ? ' lock' : '');
      card.dataset.id = t.id;
      el('b', `#${t.id} ${t.title}`, card);
      if (wait.length) el('div', '🔒 પહેલાં પૂરું કરો: #' + wait.join(', #'), card);

      const choose = (values, value, key) => {
        const s = el('select', '', card);
        values.forEach((v) => s.add(new Option(v, v, false, v === value)));
        s.onchange = () => { t[key] = s.value; persist(); render(); };
      };
      choose(AGENTS, t.agent, 'agent');
      choose(Object.keys(PRIORITY), t.priority, 'priority');
      const date = el('input', '', card); date.type = 'date'; date.value = t.due;
      date.onchange = () => { if (date.value) { t.due = date.value; persist(); render(); } };

      const tick = el('button', t.done ? '↩️ ફરી ખોલો' : '✔ પૂરું', card);
      tick.disabled = !t.done && wait.length > 0;
      tick.onclick = () => {
        t.done = !t.done;
        // ફરી ખોલો તો તેના પર આધારિત tasks પણ ખુલે
        if (!t.done) tasks.forEach((x) => { if (x.deps.some((d) => !find(d).done)) x.done = false; });
        persist(); render();
      };
      if (t.output) { const d = el('details', '', card); el('summary', 'Agent નો જવાબ', d); el('pre', t.output, d); }
    });
  }

  // ---------- Agents ----------
  async function plan() {
    const goal = $('pm-goal').value.trim();
    if (!goal) return log('પહેલાં project લખો.');
    if (project.tasks.length && !confirm('જૂનો project બદલવો?')) return;
    log('VENOM roadmap બનાવે છે...');
    const reply = await askAgent('VENOM',
      'Plan this project: ' + goal + '\nAgents: ' + AGENTS.join(', ') +
      '\nReply with ONLY JSON: {"tasks":[{"id":1,"phase":"1. Planning","title":"Gujarati title","agent":"TONY","priority":"High|Medium|Low","days":1,"deps":[]}]}' +
      '\ndays = deadline counted from today. deps may only list earlier ids.');
    const data = JSON.parse(reply.slice(reply.indexOf('{'), reply.lastIndexOf('}') + 1));
    load(goal, data.tasks);
    log('✅ Roadmap તૈયાર.');
  }

  async function work(t) {
    log(`${t.agent} કામ કરે છે: #${t.id}`);
    const context = t.deps.map((d) => find(d).title + ':\n' + find(d).output.slice(0, 1500)).join('\n\n');
    t.output = await askAgent(t.agent,
      'Project: ' + project.name + '\nTask: ' + t.title + '\nEarlier work:\n' + context + '\nAnswer in simple Gujarati.');
    t.done = true;
    persist(); render();
  }

  async function runTasks(all) {
    if (busy) return;
    busy = true;
    try {
      let t = nextTask();
      if (!t) return log('કોઈ બાકી task નથી.');
      do { await work(t); t = nextTask(); } while (all && t);
      log('✅ થઈ ગયું. દરેક task નો જવાબ ખોલીને તપાસો.');
    } finally { busy = false; }
  }

  const actions = {
    close: () => { box.style.display = 'none'; },
    plan,
    demo: () => {
      if (project.tasks.length && !confirm('જૂનો project બદલવો?')) return;
      demo(); log('🌐 Test project તૈયાર. Tasks Agents ને વહેંચાઈ ગયા.');
    },
    next: () => runTasks(false),
    all: () => runTasks(true)
  };
  box.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    try { await actions[b.dataset.a](); }
    catch (err) { log('❌ ' + err.message); }
  });
  openBtn.onclick = () => { box.style.display = 'block'; render(); };
})();
