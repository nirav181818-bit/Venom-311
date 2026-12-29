/* VENOM - 08 Data Analyst (VISION + TONY) — મુખ્ય chat માં /data commands
   documents.js પછી load કરવી */
(function () {
  'use strict';
  const D = window.VenomDocs;
  if (!D) { console.error('data-analyst.js: પહેલાં documents.js load કરો'); return; }

  let data = null;        // { name, head: [], rows: [[]] }
  let undoStack = [];
  let charts = [];
  let notes = [];         // report માટે વિશ્લેષણ

  const SAMPLE = `Month,Product,Sales,Units,Cost
Jan,Website,20000,4,8000
Feb,App,24000,2,11000
Mar,Website,30000,6,12000
Apr,App,36000,3,15000
May,Support,9000,9,3000
Jun,Website,40000,8,16000`;

  // ---------- મદદરૂપ functions ----------
  const num = (v) => {
    const s = String(v).replace(/[₹$,\s]/g, '');
    return /^-?(\d+(\.\d*)?|\.\d+)%?$/.test(s) ? parseFloat(s) : NaN;
  };
  const fmt = (n) => Number.isFinite(n) ? String(Math.round(n * 100) / 100) : '—';
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const mean = (a) => sum(a) / a.length;
  const quantile = (a, q) => {
    const s = [...a].sort((x, y) => x - y), p = (s.length - 1) * q, i = Math.floor(p);
    return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (p - i);
  };
  const stdev = (a) => a.length < 2 ? 0 : Math.sqrt(sum(a.map((x) => (x - mean(a)) ** 2)) / (a.length - 1));
  const colName = (i) => (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
  const range = (i) => `${colName(i)}2:${colName(i)}${data.rows.length + 1}`;
  const numbers = (i, rows = data.rows) => rows.map((r) => num(r[i])).filter((v) => !isNaN(v));
  const isNumeric = (i) => {
    const filled = data.rows.filter((r) => r[i] !== '');
    return filled.length > 0 && numbers(i).length >= filled.length * 0.8;
  };
  const numericCols = () => data.head.map((_, i) => i).filter(isNumeric);

  // લખાણની શરૂઆતમાંથી column નામ ઓળખો (નામમાં space હોય તો પણ)
  function takeCol(text) {
    const t = text.trim(), low = t.toLowerCase();
    const found = data.head.map((h, i) => [h.toLowerCase(), i])
      .filter(([h]) => low === h || low.startsWith(h + ' '))
      .sort((a, b) => b[0].length - a[0].length)[0];
    if (!found) throw new Error('Column મળ્યો નહીં: "' + t + '"\nColumns: ' + data.head.join(', '));
    return [found[1], t.slice(found[0].length).trim()];
  }
  function takeNum(text) {
    const [i, rest] = takeCol(text);
    if (!isNumeric(i)) throw new Error(data.head[i] + ' માં આંકડા નથી');
    return [i, rest];
  }

  // ---------- Import ----------
  function parseCsv(text) {
    const first = text.split('\n')[0];
    const sep = first.includes('\t') ? '\t' : first.split(';').length > first.split(',').length ? ';' : ',';
    const out = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') quoted = false;
        else cell += c;
      } else if (c === '"' && cell === '') quoted = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); out.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); out.push(row); }
    return out;
  }
  function setData(name, table) {
    const rows = table.filter((r) => r.some((c) => String(c).trim() !== ''));
    if (rows.length < 2) throw new Error('Heading અને ઓછામાં ઓછી એક data row જોઈએ');
    const width = Math.max(...rows.map((r) => r.length));
    const head = Array.from({ length: width }, (_, i) => String(rows[0][i] || '').trim() || 'Column' + (i + 1));
    data = { name, head, rows: rows.slice(1).map((r) => head.map((_, i) => String(r[i] ?? ''))) };
    undoStack = []; charts = []; notes = [];
  }
  async function readTable(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (ext === 'csv') return parseCsv((await file.text()).replace(/^\uFEFF/, ''));
    if (ext !== 'xlsx') throw new Error('ફક્ત .csv કે .xlsx file આપો (જૂની .xls ને .xlsx તરીકે save કરો)');
    const text = await D.readFile(file);
    return text.split('\n\n')[0].split('\n').map((l) => l.split('|').map((c) => c.trim())); // પહેલી sheet
  }
  function pickFile(chat, done) {
    const holder = D.say(chat, '📂 CSV કે Excel file પસંદ કરો: ');
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.csv,.xlsx';
    holder.appendChild(input);
    input.onchange = async () => {
      if (!input.files[0]) return;
      try { done(input.files[0].name, await readTable(input.files[0])); }
      catch (e) { D.say(chat, '❌ ' + e.message); }
    };
  }

  // ---------- Table બતાવો ----------
  function showTable(chat, title, head, rows, limit = 15) {
    const box = D.say(chat, title);
    const wrap = document.createElement('div'); wrap.style.overflowX = 'auto';
    const table = document.createElement('table'); table.style.borderCollapse = 'collapse';
    [head, ...rows.slice(0, limit)].forEach((r, i) => {
      const tr = table.insertRow();
      r.forEach((c) => {
        const td = document.createElement(i ? 'td' : 'th');
        td.textContent = c; td.style.cssText = 'border:1px solid #374151;padding:4px 8px;white-space:nowrap';
        tr.appendChild(td);
      });
    });
    wrap.appendChild(table); box.appendChild(wrap);
    if (rows.length > limit) box.append('… કુલ ' + rows.length + ' rows');
  }

  // ---------- Cleaning ----------
  function change() { undoStack.push(JSON.stringify(data)); undoStack = undoStack.slice(-10); }
  function clean() {
    change();
    let spaces = 0, dupes = 0, filled = 0, converted = 0;
    data.rows.forEach((r) => r.forEach((c, i) => {
      const t = c.trim().replace(/\s+/g, ' ');
      if (t !== c) spaces++;
      r[i] = /^(na|n\/a|null|none|-)$/i.test(t) ? '' : t;
    }));
    const seen = new Set();
    data.rows = data.rows.filter((r) => {
      const k = JSON.stringify(r);
      if (seen.has(k)) { dupes++; return false; }
      seen.add(k); return true;
    });
    data.head.forEach((_, i) => {
      if (!isNumeric(i)) return;
      const values = numbers(i), median = quantile(values, 0.5);
      data.rows.forEach((r) => {
        if (r[i] === '') { r[i] = String(median); filled++; }
        else if (!isNaN(num(r[i])) && String(num(r[i])) !== r[i]) { r[i] = String(num(r[i])); converted++; }
      });
    });
    const bad = data.rows.reduce((n, r) => n + numericCols().filter((i) => isNaN(num(r[i]))).length, 0);
    return `🧹 Cleaning પૂરું\nવધારાની space: ${spaces}\nDuplicate rows કાઢી: ${dupes}\nખાલી આંકડા (median થી ભર્યા): ${filled}\nઆંકડા સુધાર્યા (₹, comma): ${converted}\nઆંકડાના column માં ખોટું લખાણ: ${bad}\nપાછું લાવવા: /data undo`;
  }

  // ---------- Analysis ----------
  function summary(chat) {
    const rows = numericCols().map((i) => {
      const a = numbers(i);
      return [data.head[i], a.length, fmt(sum(a)), fmt(mean(a)), fmt(quantile(a, 0.5)), fmt(Math.min(...a)), fmt(Math.max(...a)), fmt(stdev(a))];
    });
    if (!rows.length) throw new Error('આંકડાનો કોઈ column નથી');
    const head = ['Column', 'Count', 'Total', 'Average', 'Median', 'Min', 'Max', 'StdDev'];
    showTable(chat, `📊 ${data.name}: ${data.rows.length} rows, ${data.head.length} columns`, head, rows, 50);
    notes.push('Summary', head.join(' | '), ...rows.map((r) => r.join(' | ')), '');
  }
  function group(i, j, how) {
    const map = new Map();
    data.rows.forEach((r) => { if (!map.has(r[i])) map.set(r[i], []); map.get(r[i]).push(r); });
    return Array.from(map, ([k, rs]) => {
      const a = numbers(j, rs);
      const v = how === 'count' ? rs.length : !a.length ? 0 : how === 'avg' ? mean(a) : sum(a);
      return [k || '(ખાલી)', Math.round(v * 100) / 100];
    });
  }
  function regression(a) {
    const xs = a.map((_, i) => i), mx = mean(xs), my = mean(a);
    const slope = sum(xs.map((x) => (x - mx) * (a[x] - my))) / sum(xs.map((x) => (x - mx) ** 2));
    const start = my - slope * mx;
    const total = sum(a.map((y) => (y - my) ** 2));
    const r2 = total ? 1 - sum(a.map((y, x) => (y - start - slope * x) ** 2)) / total : 1;
    return { slope, start, r2 };
  }
  function correl(i, j) {
    const pairs = data.rows.map((r) => [num(r[i]), num(r[j])]).filter(([a, b]) => !isNaN(a) && !isNaN(b));
    const a = pairs.map((p) => p[0]), b = pairs.map((p) => p[1]);
    const ma = mean(a), mb = mean(b);
    const d = Math.sqrt(sum(a.map((x) => (x - ma) ** 2)) * sum(b.map((y) => (y - mb) ** 2)));
    return d ? sum(pairs.map(([x, y]) => (x - ma) * (y - mb))) / d : NaN;
  }
  function formulas(i) {
    const r = range(i), c = colName(i), n = data.rows.length + 1;
    const text = data.head.findIndex((_, k) => !isNumeric(k));
    let out = `🧮 ${data.head[i]} (column ${c}) નાં Excel formulas\nTotal: =SUM(${r})\nAverage: =AVERAGE(${r})\nMedian: =MEDIAN(${r})\nMin / Max: =MIN(${r})  =MAX(${r})\nCount: =COUNT(${r})\nStdDev: =STDEV(${r})\nRank: =RANK(${c}2,$${c}$2:$${c}$${n})\nTotal માં ભાગ %: =${c}2/SUM($${c}$2:$${c}$${n})*100\nપાછલી row થી વધારો %: =(${c}3-${c}2)/${c}2*100\n3 ની Moving Average: =AVERAGE(${c}2:${c}4)\nઆગળનો અંદાજ: =FORECAST(${n},${r},ROW(${r}))\nOutlier ઉપરની હદ: =QUARTILE(${r},3)+1.5*(QUARTILE(${r},3)-QUARTILE(${r},1))`;
    if (text > -1) {
      const key = colName(text) + '2';
      out += `\nSUMIF: =SUMIF(${range(text)},${key},${r})\nAVERAGEIF: =AVERAGEIF(${range(text)},${key},${r})\nCOUNTIF: =COUNTIF(${range(text)},${key})`;
    }
    return out;
  }

  // નવો column: Profit = Sales - Cost  (eval વાપર્યા વગર)
  function calc(expr) {
    const m = expr.match(/^([^=|]+)=(.+)$/);
    if (!m) throw new Error('આ રીતે લખો: /data calc Profit = Sales - Cost');
    const name = m[1].trim();
    if (data.head.some((h) => h.toLowerCase() === name.toLowerCase())) throw new Error('આ નામનો column પહેલેથી છે');
    const cols = data.head.map((h, i) => [h.toLowerCase(), i]).sort((a, b) => b[0].length - a[0].length);
    const tokens = [];
    let s = m[2].trim();
    while (s) {
      const col = cols.find(([h]) => s.toLowerCase().startsWith(h));
      const other = s.match(/^(\d+(\.\d+)?|[-+*/()])/);
      if (col) { tokens.push({ col: col[1] }); s = s.slice(col[0].length).trim(); }
      else if (other) { tokens.push(other[0]); s = s.slice(other[0].length).trim(); }
      else throw new Error('સમજાયું નહીં: ' + s);
    }
    let p = 0;
    const factor = () => {
      const t = tokens[p++];
      if (t === '-') { const f = factor(); return (r) => -f(r); }
      if (t === '(') { const e = add(); if (tokens[p++] !== ')') throw new Error(') ખૂટે છે'); return e; }
      if (t && t.col !== undefined) return (r) => num(r[t.col]);
      if (t !== undefined && !isNaN(t)) return () => Number(t);
      throw new Error('Formula અધૂરું છે');
    };
    const mul = () => {
      let a = factor();
      while (tokens[p] === '*' || tokens[p] === '/') {
        const op = tokens[p++], l = a, r = factor();
        a = op === '*' ? (x) => l(x) * r(x) : (x) => l(x) / r(x);
      }
      return a;
    };
    const add = () => {
      let a = mul();
      while (tokens[p] === '+' || tokens[p] === '-') {
        const op = tokens[p++], l = a, r = mul();
        a = op === '+' ? (x) => l(x) + r(x) : (x) => l(x) - r(x);
      }
      return a;
    };
    const f = add();
    if (p < tokens.length) throw new Error('Formula ખોટું છે');
    change();
    data.head.push(name);
    data.rows.forEach((r) => { const v = f(r); r.push(Number.isFinite(v) ? String(Math.round(v * 100) / 100) : ''); });
    const excel = tokens.map((t) => t.col !== undefined ? colName(t.col) + '2' : t).join('');
    return `➕ નવો column "${name}" બન્યો\nExcel formula (${colName(data.head.length - 1)}2 માં લખી નીચે ખેંચો): =${excel}`;
  }

  // ---------- Charts ----------
  const COLORS = ['#e11d48', '#7c3aed', '#22c55e', '#0ea5e9', '#f59e0b', '#64748b', '#ec4899', '#14b8a6'];
  function drawChart(chat, type, title, labels, values) {
    if (!values.length) throw new Error('Chart માટે data નથી');
    const c = document.createElement('canvas'); c.width = 900; c.height = 560;
    c.style.cssText = 'width:100%;border-radius:8px;margin-top:8px';
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 560);
    g.fillStyle = '#111'; g.font = 'bold 26px sans-serif'; g.fillText(title, 20, 36, 860);
    g.font = '18px sans-serif';
    if (type === 'pie') {
      if (values.some((v) => v < 0)) throw new Error('Pie chart માં ઋણ આંકડા ન ચાલે, bar વાપરો');
      const total = sum(values);
      let angle = -Math.PI / 2;
      values.forEach((v, i) => {
        const next = angle + (v / total) * Math.PI * 2;
        g.fillStyle = COLORS[i % 8];
        g.beginPath(); g.moveTo(280, 310); g.arc(280, 310, 220, angle, next); g.fill();
        g.fillRect(550, 80 + i * 32, 18, 18);
        g.fillStyle = '#111'; g.fillText(`${labels[i]}: ${fmt(v)} (${fmt(v * 100 / total)}%)`, 578, 96 + i * 32, 310);
        angle = next;
      });
    } else {
      const isScatter = type === 'scatter';
      const lo = Math.min(0, ...values), hi = Math.max(0, ...values);
      const Y = (v) => 480 - ((v - lo) / (hi - lo || 1)) * 400;
      for (let k = 0; k <= 5; k++) {
        const v = lo + ((hi - lo) * k) / 5;
        g.strokeStyle = '#ddd'; g.beginPath(); g.moveTo(90, Y(v)); g.lineTo(880, Y(v)); g.stroke();
        g.fillStyle = '#555'; g.fillText(fmt(v), 8, Y(v) + 6, 78);
      }
      const xs = isScatter ? labels.map(Number) : labels.map((_, i) => i);
      const xLo = Math.min(...xs), xHi = Math.max(...xs), slot = 790 / values.length;
      const X = (i) => isScatter ? 100 + ((xs[i] - xLo) / (xHi - xLo || 1)) * 760 : 90 + slot * (i + 0.5);
      if (type === 'line') {
        g.strokeStyle = COLORS[0]; g.lineWidth = 4; g.beginPath();
        values.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v)));
        g.stroke();
      }
      const step = Math.ceil(values.length / 12);
      values.forEach((v, i) => {
        g.fillStyle = COLORS[type === 'line' || isScatter ? 0 : i % 8];
        if (type === 'bar' || type === 'hist') {
          const w = slot * (type === 'hist' ? 0.96 : 0.65);
          g.fillRect(X(i) - w / 2, Math.min(Y(v), Y(0)), w, Math.abs(Y(v) - Y(0)));
        } else { g.beginPath(); g.arc(X(i), Y(v), 6, 0, 7); g.fill(); }
        g.fillStyle = '#111'; g.textAlign = 'center';
        if (values.length <= 12) g.fillText(fmt(v), X(i), Y(v) - 10, slot);
        if (!isScatter && i % step === 0) g.fillText(labels[i], X(i), 510, slot * step - 4);
        g.textAlign = 'left';
      });
      if (isScatter) { g.fillText(fmt(xLo), 100, 510); g.fillText(fmt(xHi), 820, 510); }
    }
    const box = D.say(chat, '📈 ' + title);
    box.appendChild(c);
    D.link(box, { name: `chart-${charts.length + 1}.png`, url: c.toDataURL('image/png') });
    charts.push(c);
  }
  function chartCommand(chat, args) {
    const m = args.match(/^(bar|line|pie|scatter|hist)\s+(.+)$/i);
    if (!m) throw new Error('આ રીતે લખો: /data chart bar Month Sales\nપ્રકાર: bar, line, pie, scatter, hist');
    const type = m[1].toLowerCase();
    if (type === 'hist') {
      const [i] = takeNum(m[2]), a = numbers(i);
      const lo = Math.min(...a), size = (Math.max(...a) - lo) / 6 || 1;
      const bins = Array(6).fill(0);
      a.forEach((v) => bins[Math.min(5, Math.floor((v - lo) / size))]++);
      return drawChart(chat, type, data.head[i] + ' distribution', bins.map((_, k) => fmt(lo + k * size) + '+'), bins);
    }
    const [x, rest] = takeCol(m[2]), [y] = takeNum(rest);
    const title = `${data.head[y]} vs ${data.head[x]}`;
    if (type === 'scatter') {
      const pts = data.rows.map((r) => [num(r[x]), num(r[y])]).filter(([a, b]) => !isNaN(a) && !isNaN(b));
      return drawChart(chat, type, title, pts.map((p) => p[0]), pts.map((p) => p[1]));
    }
    const g = group(x, y, 'sum'); // એક જ નામ વારંવાર આવે તો સરવાળો
    if (type === 'pie' && g.length > 8) throw new Error('Pie માટે 8 થી ઓછા ભાગ જોઈએ, bar વાપરો');
    drawChart(chat, type, title, g.map((r) => r[0]), g.map((r) => r[1]));
  }

  // ---------- Export ----------
  const safe = (v) => String(v).replace(/[|\r\n]/g, ' ');
  function exportReport(chat, kind) {
    const name = data.name.replace(/\.[^.]+$/, '') + '-report';
    if (kind === 'csv') {
      const q = (v) => {
        const s = /^[=+@-]/.test(v) && isNaN(num(v)) ? "'" + v : v; // formula injection રોકો
        return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      };
      const text = [data.head, ...data.rows].map((r) => r.map(q).join(',')).join('\n');
      const item = { name: name + '.csv', url: URL.createObjectURL(new Blob(['\uFEFF' + text], { type: 'text/csv' })) };
      D.downloads.push(item);
      return D.link(D.say(chat, '✅ CSV તૈયાર'), item);
    }
    // data માં = થી શરૂ થતું લખાણ formula ન બને
    const table = [data.head, ...data.rows].map((r) => r.map((c) => safe(c).replace(/^=/, "'=")).join(' | '));
    const cols = numericCols(), n = data.rows.length + 1;
    const total = (fn, label) => {
      // Excel માં formula, બીજી files માં ગણેલી કિંમત
      const row = data.head.map((_, i) => !cols.includes(i) ? ''
        : kind === 'excel' ? `=${fn}(${colName(i)}2:${colName(i)}${n})`
        : fmt(fn === 'SUM' ? sum(numbers(i)) : mean(numbers(i))));
      if (!cols.includes(0)) row[0] = label;
      return row.join(' | ');
    };
    table.push(total('SUM', 'Total'), total('AVERAGE', 'Average'));
    const text = kind === 'excel'
      ? [...table, '', ...notes].join('\n') // data row 1 થી, જેથી formula સાચાં રહે
      : [...notes, 'Data', ...table].join('\n');
    D.exportData({ title: name, text, images: charts }, kind, chat);
  }

  const HELP = `📊 Data Analyst (VISION + TONY)
/data open  CSV કે Excel import
/data sample  test data
/data show
/data clean      /data undo
/data summary
/data formula Sales
/data calc Profit = Sales - Cost
/data group Product Sales sum|avg|count
/data pivot Product Month Sales
/data filter Sales > 20000
/data sort Sales desc
/data top 3 Sales
/data chart bar|line|pie|scatter Month Sales
/data chart hist Sales
/data compare Sales Cost
/data compare file
/data trend Sales
/data corr
/data outliers Sales
/data ask તમારો સવાલ
/data export excel|pdf|word|ppt|csv`;

  async function run(chat, line) {
    const [, cmd = 'help', args = ''] = line.match(/^(\S+)?\s*([\s\S]*)$/);
    const c = cmd.toLowerCase();
    if (c === 'help') return D.say(chat, HELP);
    if (c === 'open') return pickFile(chat, (name, t) => { setData(name, t); showTable(chat, '📥 ' + name + ' import થઈ', data.head, data.rows, 8); summary(chat); });
    if (c === 'sample') {
      setData('sample.csv', parseCsv(SAMPLE));
      showTable(chat, '📥 Sample CSV', data.head, data.rows);
      summary(chat);
      return chartCommand(chat, 'bar Month Sales');
    }
    if (!data) return D.say(chat, 'પહેલાં /data open કે /data sample લખો.');

    if (c === 'show') showTable(chat, data.name, data.head, data.rows, 30);
    else if (c === 'clean') D.say(chat, clean());
    else if (c === 'undo') {
      if (!undoStack.length) return D.say(chat, 'Undo કરવા જેવું કંઈ નથી.');
      data = JSON.parse(undoStack.pop()); D.say(chat, '↩️ પાછું આવ્યું.');
    }
    else if (c === 'summary') summary(chat);
    else if (c === 'formula') D.say(chat, formulas(takeNum(args)[0]));
    else if (c === 'calc') D.say(chat, calc(args));
    else if (c === 'group') {
      const [i, r1] = takeCol(args), [j, r2] = takeCol(r1), how = (r2 || 'sum').toLowerCase();
      if (!['sum', 'avg', 'count'].includes(how)) throw new Error('sum, avg કે count લખો');
      const out = group(i, j, how).sort((a, b) => b[1] - a[1]);
      const head = [data.head[i], how + ' ' + data.head[j]];
      showTable(chat, '🗂 Group', head, out, 50);
      const fn = { sum: 'SUMIF', avg: 'AVERAGEIF', count: 'COUNTIF' }[how];
      D.say(chat, `Excel formula: =${fn}(${range(i)},"${out[0][0]}"${how === 'count' ? '' : ',' + range(j)})`);
      notes.push(head.join(' | '), ...out.map((r) => r.map(safe).join(' | ')), '');
    }
    else if (c === 'pivot') {
      const [i, r1] = takeCol(args), [j, r2] = takeCol(r1), [k] = takeNum(r2);
      const keys = [...new Set(data.rows.map((r) => r[j]))];
      const out = [...new Set(data.rows.map((r) => r[i]))].map((a) => {
        const cells = keys.map((b) => sum(numbers(k, data.rows.filter((r) => r[i] === a && r[j] === b))));
        return [a, ...cells.map(fmt), fmt(sum(cells))];
      });
      showTable(chat, '🔀 Pivot: ' + data.head[k], [data.head[i], ...keys, 'Total'], out, 50);
      D.say(chat, `Excel formula: =SUMIFS(${range(k)},${range(i)},"${out[0][0]}",${range(j)},"${keys[0]}")`);
    }
    else if (c === 'filter') {
      const [i, rest] = takeCol(args), m = rest.match(/^(>=|<=|!=|>|<|=)\s*(.+)$/);
      if (!m) throw new Error('આ રીતે લખો: /data filter Sales > 20000');
      const op = m[1], v = m[2].trim();
      const test = (cell) => {
        if (op === '=' || op === '!=') {
          const same = !isNaN(num(v)) ? num(cell) === num(v) : cell.toLowerCase() === v.toLowerCase();
          return op === '=' ? same : !same;
        }
        const a = num(cell), b = num(v);
        return op === '>' ? a > b : op === '<' ? a < b : op === '>=' ? a >= b : a <= b;
      };
      const out = data.rows.filter((r) => test(r[i]));
      showTable(chat, `🔎 ${out.length} rows મળી`, data.head, out, 30);
    }
    else if (c === 'sort' || c === 'top') {
      let count = 0, text = args;
      if (c === 'top') { const m = args.match(/^(\d+)\s+(.+)$/); if (!m) throw new Error('/data top 3 Sales'); count = Number(m[1]); text = m[2]; }
      const [i, dir] = takeCol(text), desc = c === 'top' || /desc/i.test(dir);
      const out = [...data.rows].sort((a, b) => (isNumeric(i) ? (num(a[i]) || 0) - (num(b[i]) || 0) : a[i].localeCompare(b[i])) * (desc ? -1 : 1));
      if (c === 'sort') { change(); data.rows = out; }
      showTable(chat, c === 'top' ? '🏆 Top ' + count : '↕️ Sort થયું', data.head, count ? out.slice(0, count) : out, 30);
    }
    else if (c === 'chart') chartCommand(chat, args);
    else if (c === 'compare' && args.toLowerCase() === 'file') {
      const base = data;
      pickFile(chat, (name, t) => {
        const other = t.filter((r) => r.some((v) => v !== ''));
        const out = [];
        base.head.forEach((h, i) => {
          const k = other[0].findIndex((x) => String(x).trim().toLowerCase() === h.toLowerCase());
          const a = base.rows.map((r) => num(r[i])).filter((v) => !isNaN(v));
          const b = k < 0 ? [] : other.slice(1).map((r) => num(r[k] ?? '')).filter((v) => !isNaN(v));
          if (a.length && b.length) out.push([h, fmt(sum(a)), fmt(sum(b)), fmt(sum(b) - sum(a)), sum(a) ? fmt((sum(b) - sum(a)) * 100 / Math.abs(sum(a))) + '%' : '—']);
        });
        if (!out.length) return D.say(chat, '❌ બંને files માં સરખા નામનો આંકડાનો column નથી');
        showTable(chat, `⚖️ ${base.name} vs ${name}`, ['Column', 'Total 1', 'Total 2', 'ફરક', 'ફરક %'], out, 50);
      });
    }
    else if (c === 'compare') {
      const [i, rest] = takeNum(args), [j] = takeNum(rest);
      const a = sum(numbers(i)), b = sum(numbers(j));
      D.say(chat, `⚖️ ${data.head[i]} vs ${data.head[j]}\nTotal: ${fmt(a)} / ${fmt(b)}\nAverage: ${fmt(mean(numbers(i)))} / ${fmt(mean(numbers(j)))}\nફરક: ${fmt(a - b)}${b ? ' (' + fmt((a - b) * 100 / Math.abs(b)) + '%)' : ''}\nExcel formula: =SUM(${range(i)})-SUM(${range(j)})`);
      const label = data.head.findIndex((_, k) => !isNumeric(k));
      drawChart(chat, 'bar', `${data.head[i]} vs ${data.head[j]} (Total)`, [data.head[i], data.head[j]], [a, b]);
      if (label > -1) drawChart(chat, 'bar', `${data.head[i]} − ${data.head[j]} by ${data.head[label]}`,
        group(label, i, 'sum').map((r) => r[0]), group(label, i, 'sum').map((r, k) => r[1] - group(label, j, 'sum')[k][1]));
    }
    else if (c === 'trend') {
      const [i] = takeNum(args), a = numbers(i);
      if (a.length < 3) throw new Error('Trend માટે ઓછામાં ઓછા 3 આંકડા જોઈએ');
      const { slope, start, r2 } = regression(a);
      const next = [0, 1, 2].map((k) => fmt(start + slope * (a.length + k)));
      const growth = a[0] ? fmt((a[a.length - 1] - a[0]) * 100 / Math.abs(a[0])) + '%' : '—';
      const text = `📉 ${data.head[i]} trend: ${slope > 0 ? 'વધે છે ⬆️' : slope < 0 ? 'ઘટે છે ⬇️' : 'સ્થિર'}\nદર row સરેરાશ ફેરફાર: ${fmt(slope)}\nશરૂઆતથી અંત: ${growth}\nR²: ${fmt(r2)} (${r2 > 0.7 ? 'trend મજબૂત' : 'trend નબળો, અંદાજ પર ભરોસો ઓછો'})\nઆગળના 3 અંદાજ: ${next.join(', ')}\nExcel formula: =FORECAST(${a.length + 2},${range(i)},ROW(${range(i)}))`;
      D.say(chat, text); notes.push(...text.split('\n'), '');
      drawChart(chat, 'line', data.head[i] + ' trend (row ના ક્રમમાં)', a.map((_, k) => k + 1), a);
    }
    else if (c === 'corr') {
      const cols = numericCols();
      if (cols.length < 2) throw new Error('2 આંકડાના columns જોઈએ');
      showTable(chat, '🔗 Correlation (1 = સાથે વધે, -1 = ઊલટું, 0 = સંબંધ નથી)', ['', ...cols.map((i) => data.head[i])],
        cols.map((i) => [data.head[i], ...cols.map((j) => fmt(correl(i, j)))]), 50);
      D.say(chat, `Excel formula: =CORREL(${range(cols[0])},${range(cols[1])})`);
    }
    else if (c === 'outliers') {
      const [i] = takeNum(args), a = numbers(i);
      const q1 = quantile(a, 0.25), q3 = quantile(a, 0.75), lo = q1 - 1.5 * (q3 - q1), hi = q3 + 1.5 * (q3 - q1);
      const out = data.rows.filter((r) => num(r[i]) < lo || num(r[i]) > hi);
      showTable(chat, `🚨 ${data.head[i]}: ${out.length} outlier (હદ ${fmt(lo)} થી ${fmt(hi)})`, data.head, out, 30);
    }
    else if (c === 'ask') {
      if (!args) throw new Error('સવાલ લખો');
      D.say(chat, 'VISION વિચારે છે... (data ની પહેલી 50 rows backend ને મોકલાય છે)');
      const stats = numericCols().map((i) => `${data.head[i]}: total ${fmt(sum(numbers(i)))}, avg ${fmt(mean(numbers(i)))}`).join('; ');
      D.say(chat, await D.askAgent('VISION', `You are a data analyst. Answer in simple Gujarati, include Excel formulas where useful.\nColumns: ${data.head.join(', ')}\nRows: ${data.rows.length}\nFull-data stats: ${stats}\nSample rows:\n${data.rows.slice(0, 50).map((r) => r.join(',')).join('\n')}\nQuestion: ${args}`));
    }
    else if (c === 'export') {
      const kind = (args || 'excel').toLowerCase();
      if (!['excel', 'pdf', 'word', 'ppt', 'csv'].includes(kind)) throw new Error('excel, pdf, word, ppt કે csv લખો');
      exportReport(chat, kind);
    }
    else D.say(chat, HELP);
  }

  // Documents ના એ જ chat hook માં જોડાય છે, નવી line કે button નહીં
  const next = D.chat;
  D.chat = async (message, chatBox) => {
    const m = message.trim().match(/^\/data(?:\s+([\s\S]*))?$/i);
    if (!m) return next(message, chatBox);
    D.say(chatBox, '🧑 ' + message.trim());
    try { await run(chatBox, (m[1] || '').trim()); }
    catch (e) { D.say(chatBox, '❌ ' + e.message); }
    return true;
  };
})();
