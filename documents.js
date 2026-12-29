/* VENOM - 10 Document Intelligence (TONY + STEVE) — મુખ્ય chat માટે, કોઈ button નહીં */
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

  // document = સાદા text ની lines. Table ની line માં ખાના વચ્ચે |
  let doc = null;
  const downloads = [];
  const enc = new TextEncoder();

  const SAMPLE = {
    title: 'VENOM Sample Business Report',
    text: 'માસિક વેચાણનો અહેવાલ\n\nProduct | Units | Price | Amount\nWebsite | 4 | 5000 | 20000\nApp | 2 | 12000 | 24000\nSupport | 6 | 1000 | 6000\nTotal | =SUM(B4:B6) | | =SUM(D4:D6)\n\nસારાંશ: App માંથી સૌથી વધુ આવક થઈ.'
  };

  const rows = () => doc.text.split('\n').map((l) => l.includes('|') ? l.split('|').map((c) => c.trim()) : [l]);
  const isNum = (v) => /^-?(0|[1-9]\d{0,14})(\.\d+)?$/.test(v);
  // =SUM(B4:B6), AVERAGE, MIN, MAX, MEDIAN ની કિંમત
  const FORMULA = /^=(SUM|AVERAGE|MIN|MAX|MEDIAN)\(([A-Z]+)(\d+):\2(\d+)\)$/;
  const colName = (i) => (i >= 26 ? colName(Math.floor(i / 26) - 1) : '') + String.fromCharCode(65 + (i % 26));
  function value(cell, table) {
    const m = cell.match(FORMULA);
    if (!m) return cell;
    const col = Array.from(m[2]).reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
    const list = [];
    for (let r = Number(m[3]); r <= Number(m[4]); r++) {
      const v = (table[r - 1] || [])[col];
      if (v !== undefined && v !== '' && !isNaN(v)) list.push(Number(v));
    }
    if (!list.length) return '0';
    const sum = list.reduce((a, b) => a + b, 0);
    list.sort((a, b) => a - b);
    const mid = list.length >> 1;
    const out = { SUM: sum, AVERAGE: sum / list.length, MIN: list[0], MAX: list[list.length - 1],
      MEDIAN: list.length % 2 ? list[mid] : (list[mid - 1] + list[mid]) / 2 }[m[1]];
    return String(Math.round(out * 100) / 100);
  }
  const plainLines = () => { const t = rows(); return t.map((r) => r.map((c) => value(c, t)).join('   |   ')); };

  // ---------- ZIP ----------
  function crc32(b) {
    let c = ~0;
    for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); }
    return ~c >>> 0;
  }
  function bin(size, fields) {
    const v = new DataView(new ArrayBuffer(size));
    fields.forEach(([at, val, len]) => len === 2 ? v.setUint16(at, val, true) : v.setUint32(at, val, true));
    return new Uint8Array(v.buffer);
  }
  function zip(map, type) {
    const parts = [], dir = [];
    let offset = 0, size = 0;
    Object.entries(map).forEach(([name, text]) => {
      const n = enc.encode(name), d = enc.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' + text), crc = crc32(d);
      parts.push(bin(30, [[0, 0x04034b50], [4, 20, 2], [12, 33, 2], [14, crc], [18, d.length], [22, d.length], [26, n.length, 2]]), n, d);
      dir.push(bin(46, [[0, 0x02014b50], [4, 20, 2], [6, 20, 2], [14, 33, 2], [16, crc], [20, d.length], [24, d.length], [28, n.length, 2], [42, offset]]), n);
      offset += 30 + n.length + d.length;
      size += 46 + n.length;
    });
    const count = Object.keys(map).length;
    return new Blob([...parts, ...dir, bin(22, [[0, 0x06054b50], [8, count, 2], [10, count, 2], [12, size], [16, offset]])], { type });
  }

  // ---------- Office files ----------
  const x = (s) => String(s).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const OD = 'application/vnd.openxmlformats-officedocument.';
  const rels = (list) => '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    list.map(([type, target], i) => `<Relationship Id="rId${i + 1}" Type="${R}/${type}" Target="${target}"/>`).join('') + '</Relationships>';
  const types = (list) => '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>' +
    list.map(([p, t]) => `<Override PartName="/${p}" ContentType="${OD}${t}+xml"/>`).join('') + '</Types>';

  function makeXlsx() {
    const table = rows();
    const data = table.map((r, i) => `<row r="${i + 1}">` + r.map((c, j) => {
      const ref = colName(j) + (i + 1);
      if (FORMULA.test(c)) return `<c r="${ref}"><f>${c.slice(1)}</f><v>${value(c, table)}</v></c>`;
      if (isNum(c)) return `<c r="${ref}"><v>${c}</v></c>`;
      return c ? `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${x(c)}</t></is></c>` : '';
    }).join('') + '</row>').join('');
    const S = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    return zip({
      '[Content_Types].xml': types([['xl/workbook.xml', 'spreadsheetml.sheet.main'], ['xl/worksheets/sheet1.xml', 'spreadsheetml.worksheet']]),
      '_rels/.rels': rels([['officeDocument', 'xl/workbook.xml']]),
      'xl/workbook.xml': `<workbook xmlns="${S}" xmlns:r="${R}"><sheets><sheet name="Report" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      'xl/_rels/workbook.xml.rels': rels([['worksheet', 'worksheets/sheet1.xml']]),
      'xl/worksheets/sheet1.xml': `<worksheet xmlns="${S}"><cols><col min="1" max="8" width="22" customWidth="1"/></cols><sheetData>${data}</sheetData></worksheet>`
    }, OD + 'spreadsheetml.sheet');
  }

  function makeDocx() {
    const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const p = (t, size) => `<w:p><w:r><w:rPr><w:sz w:val="${size}"/><w:szCs w:val="${size}"/></w:rPr><w:t xml:space="preserve">${x(t)}</w:t></w:r></w:p>`;
    return zip({
      '[Content_Types].xml': types([['word/document.xml', 'wordprocessingml.document.main']]),
      '_rels/.rels': rels([['officeDocument', 'word/document.xml']]),
      'word/document.xml': `<w:document xmlns:w="${W}"><w:body>${p(doc.title, 36)}${plainLines().map((l) => p(l, 24)).join('')}</w:body></w:document>`
    }, OD + 'wordprocessingml.document');
  }

  function makePptx() {
    const NS = `xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="${R}" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"`;
    const tree = (shapes) => `<p:cSld><p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>${shapes}</p:spTree></p:cSld>`;
    const boxShape = (id, y, h, size, lines) => `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="457200" y="${y}"/><a:ext cx="8229600" cy="${h}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr><p:txBody><a:bodyPr wrap="square"/><a:lstStyle/>${lines.map((l) => `<a:p><a:r><a:rPr lang="en-US" sz="${size}"/><a:t>${x(l)}</a:t></a:r></a:p>`).join('')}</p:txBody></p:sp>`;
    const lines = plainLines().filter((l) => l.trim());
    const pages = [];
    for (let i = 0; i < Math.max(lines.length, 1); i += 8) pages.push(lines.slice(i, i + 8));
    const color = (n, v) => `<a:${n}><a:srgbClr val="${v}"/></a:${n}>`;
    const font = (n) => `<a:${n}><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface="Shruti"/></a:${n}>`;
    const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
    const three = (s) => s + s + s;
    const map = {
      '[Content_Types].xml': types([['ppt/presentation.xml', 'presentationml.presentation.main'], ['ppt/slideMasters/slideMaster1.xml', 'presentationml.slideMaster'], ['ppt/slideLayouts/slideLayout1.xml', 'presentationml.slideLayout'], ['ppt/theme/theme1.xml', 'theme'], ...pages.map((_, i) => [`ppt/slides/slide${i + 1}.xml`, 'presentationml.slide'])]),
      '_rels/.rels': rels([['officeDocument', 'ppt/presentation.xml']]),
      'ppt/presentation.xml': `<p:presentation ${NS}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst>${pages.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 2}"/>`).join('')}</p:sldIdLst><p:sldSz cx="9144000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
      'ppt/_rels/presentation.xml.rels': rels([['slideMaster', 'slideMasters/slideMaster1.xml'], ...pages.map((_, i) => ['slide', `slides/slide${i + 1}.xml`])]),
      'ppt/slideMasters/slideMaster1.xml': `<p:sldMaster ${NS}>${tree('')}<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`,
      'ppt/slideMasters/_rels/slideMaster1.xml.rels': rels([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['theme', '../theme/theme1.xml']]),
      'ppt/slideLayouts/slideLayout1.xml': `<p:sldLayout ${NS} type="blank">${tree('')}</p:sldLayout>`,
      'ppt/slideLayouts/_rels/slideLayout1.xml.rels': rels([['slideMaster', '../slideMasters/slideMaster1.xml']]),
      'ppt/theme/theme1.xml': `<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="V"><a:themeElements><a:clrScheme name="V">${color('dk1', '000000')}${color('lt1', 'FFFFFF')}${color('dk2', '1F2937')}${color('lt2', 'E5E7EB')}${['E11D48', '7C3AED', '22C55E', '0EA5E9', 'F59E0B', '64748B'].map((c, i) => color('accent' + (i + 1), c)).join('')}${color('hlink', '0000FF')}${color('folHlink', '800080')}</a:clrScheme><a:fontScheme name="V">${font('majorFont')}${font('minorFont')}</a:fontScheme><a:fmtScheme name="V"><a:fillStyleLst>${three(fill)}</a:fillStyleLst><a:lnStyleLst>${three('<a:ln>' + fill + '</a:ln>')}</a:lnStyleLst><a:effectStyleLst>${three('<a:effectStyle><a:effectLst/></a:effectStyle>')}</a:effectStyleLst><a:bgFillStyleLst>${three(fill)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`
    };
    pages.forEach((page, i) => {
      map[`ppt/slides/slide${i + 1}.xml`] = `<p:sld ${NS}>${tree(boxShape(2, 400000, 900000, 2800, [doc.title]) + boxShape(3, 1500000, 4900000, 1800, page.length ? page : ['']))}</p:sld>`;
      map[`ppt/slides/_rels/slide${i + 1}.xml.rels`] = rels([['slideLayout', '../slideLayouts/slideLayout1.xml']]);
    });
    return zip(map, OD + 'presentationml.presentation');
  }

  // ---------- PDF (ગુજરાતી બરાબર દેખાય એટલે page ને ચિત્ર તરીકે) ----------
  function drawPages() {
    const pages = [];
    let ctx, y;
    const newPage = () => {
      const c = document.createElement('canvas'); c.width = 1240; c.height = 1754;
      ctx = c.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height); ctx.fillStyle = '#111';
      pages.push(c); y = 110;
    };
    const write = (text, size) => {
      const font = size + 'px "Noto Sans Gujarati", sans-serif';
      let line = '';
      const flush = () => {
        if (y > 1660) newPage();
        ctx.font = font; ctx.fillStyle = '#111'; ctx.fillText(line, 90, y); y += size * 1.7; line = '';
      };
      ctx.font = font;
      for (const word of text.split(' ')) {
        if (line && ctx.measureText(line + ' ' + word).width > 1060) { flush(); ctx.font = font; }
        line = line ? line + ' ' + word : word;
        while (ctx.measureText(line).width > 1060) { // બહુ લાંબો શબ્દ
          const rest = []; const chars = Array.from(line);
          while (chars.length > 1 && ctx.measureText(chars.join('')).width > 1060) rest.unshift(chars.pop());
          line = chars.join(''); flush(); ctx.font = font; line = rest.join('');
        }
      }
      flush();
    };
    newPage();
    write(doc.title, 44);
    plainLines().forEach((l) => write(l, 28));
    // charts (canvas) હોય તો PDF માં અલગ page પર
    (doc.images || []).forEach((img, i) => {
      if (i % 2 === 0) newPage();
      ctx.drawImage(img, 90, i % 2 ? 900 : 100, 1060, 1060 * img.height / img.width);
    });
    return pages;
  }
  function makePdf() {
    const images = drawPages().map((c) => Uint8Array.from(atob(c.toDataURL('image/jpeg', 0.92).split(',')[1]), (ch) => ch.charCodeAt(0)));
    const parts = [], offsets = [];
    let pos = 0;
    const put = (d) => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); pos += b.length; };
    const obj = (id, body, stream) => {
      offsets[id] = pos;
      put(`${id} 0 obj\n${body}\n`);
      if (stream) { put('stream\n'); put(stream); put('\nendstream\n'); }
      put('endobj\n');
    };
    put('%PDF-1.4\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => (3 + i * 3) + ' 0 R').join(' ')}] >>`);
    images.forEach((img, i) => {
      const id = 3 + i * 3, content = 'q 595 0 0 842 0 0 cm /I Do Q';
      obj(id, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /I ${id + 2} 0 R >> >> /Contents ${id + 1} 0 R >>`);
      obj(id + 1, `<< /Length ${content.length} >>`, content);
      obj(id + 2, `<< /Type /XObject /Subtype /Image /Width 1240 /Height 1754 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>`, img);
    });
    const total = 3 + images.length * 3, xref = pos;
    put(`xref\n0 ${total}\n0000000000 65535 f \n`);
    for (let i = 1; i < total; i++) put(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    put(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  // ---------- Reading ----------
  async function unzip(buf) {
    const v = new DataView(buf), dec = new TextDecoder(), out = {};
    let end = buf.byteLength - 22;
    while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) throw new Error('File ખરાબ છે');
    let p = v.getUint32(end + 16, true);
    for (let i = v.getUint16(end + 10, true); i > 0; i--) {
      const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true);
      const local = v.getUint32(p + 42, true);
      const name = dec.decode(new Uint8Array(buf, p + 46, nl));
      const start = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true);
      if (/\.xml$/.test(name)) {
        let data = new Uint8Array(buf, start, size);
        if (method === 8) data = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
        out[name] = dec.decode(data);
      }
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
    return out;
  }
  const xml = (s) => new DOMParser().parseFromString(s, 'application/xml');
  const tags = (node, name) => Array.from(node.getElementsByTagNameNS('*', name));
  const textOf = (node) => tags(node, 't').map((t) => t.textContent).join('');
  const byNumber = (a, b) => a.localeCompare(b, undefined, { numeric: true });

  async function readFile(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (['txt', 'csv', 'md'].includes(ext)) {
      const t = await file.text();
      return ext === 'csv' ? t.replace(/,/g, ' | ') : t;
    }
    if (ext === 'pdf') {
      // PDF વાંચવા માટે internet પરથી pdf.js આવે છે
      const base = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
      const pdfjs = await import(base + 'pdf.min.mjs');
      pdfjs.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      let out = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const content = await (await pdf.getPage(i)).getTextContent();
        out += content.items.map((it) => it.str + (it.hasEOL ? '\n' : '')).join('') + '\n';
      }
      if (!out.trim()) throw new Error('આ PDF માં text નથી (scan કરેલી કે ચિત્ર વાળી છે)');
      return out;
    }
    if (!['docx', 'xlsx', 'pptx'].includes(ext)) throw new Error('આ file type વાંચી શકાતો નથી');
    const files = await unzip(await file.arrayBuffer());
    if (ext === 'docx') return tags(xml(files['word/document.xml']), 'p').map(textOf).join('\n');
    if (ext === 'pptx') return Object.keys(files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort(byNumber)
      .map((n) => tags(xml(files[n]), 'p').map(textOf).join('\n')).join('\n\n');
    const shared = files['xl/sharedStrings.xml'] ? tags(xml(files['xl/sharedStrings.xml']), 'si').map(textOf) : [];
    return Object.keys(files).filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort(byNumber).map((n) =>
      tags(xml(files[n]), 'row').map((row) => {
        const cells = [];
        tags(row, 'c').forEach((c) => {
          let col = 0;
          for (const ch of (c.getAttribute('r') || '').replace(/\d/g, '')) col = col * 26 + ch.charCodeAt(0) - 64;
          const v = tags(c, 'v')[0];
          let val = c.getAttribute('t') === 'inlineStr' ? textOf(c) : v ? v.textContent : '';
          if (c.getAttribute('t') === 's') val = shared[Number(val)] || '';
          cells[col ? col - 1 : cells.length] = val;
        });
        return Array.from(cells, (c) => c || '').join(' | ');
      }).join('\n')).join('\n\n');
  }

  // ---------- Chat ----------
  const MAKERS = { pdf: makePdf, word: makeDocx, excel: makeXlsx, ppt: makePptx };
  const EXT = { pdf: 'pdf', word: 'docx', excel: 'xlsx', ppt: 'pptx' };

  function say(chat, text) {
    const d = document.createElement('div');
    d.style.cssText = 'white-space:pre-wrap;word-break:break-word;background:#111827;color:#e5e7eb;border-radius:10px;padding:10px;margin:8px 0';
    d.textContent = text;
    chat.appendChild(d);
    d.scrollIntoView({ block: 'end' });
    return d;
  }
  function link(parent, item) {
    const a = document.createElement('a');
    a.href = item.url; a.download = item.name; a.textContent = '⬇️ ' + item.name;
    a.style.cssText = 'display:block;color:#38bdf8;padding:8px 0';
    parent.appendChild(a);
  }
  function exportDoc(kind, chat) {
    const item = { name: doc.title.replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').trim().replace(/ +/g, '-') || 'document' };
    item.name += '.' + EXT[kind];
    item.url = URL.createObjectURL(MAKERS[kind]());
    downloads.push(item);
    link(say(chat, '✅ ' + kind.toUpperCase() + ' તૈયાર'), item);
  }
  function pick(chat) {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.pdf,.docx,.xlsx,.pptx,.txt,.csv,.md';
    const holder = say(chat, '📂 File પસંદ કરો: ');
    holder.appendChild(input);
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      try {
        doc = { title: file.name.replace(/\.[^.]+$/, ''), text: await readFile(file) };
        say(chat, '📖 ' + file.name + ' વાંચી:\n\n' + doc.text.slice(0, 3000));
      } catch (e) { say(chat, '❌ ' + e.message); }
    };
  }

  const HELP = '/report  sample report → PDF + Excel\n/doc વિષય  TONY document લખે\n/read  file વાંચો\n/show  હાલનું document\n/replace જૂનું => નવું\n/pdf  /word  /excel  /ppt\n/downloads  બધી files\n/docs  આ યાદી';

  // સંદેશ document માટે હોય તો true, નહીં તો false (સામાન્ય chat ચાલુ રહે)
  async function chat(message, chatBox) {
    const m = message.trim().match(/^\/(report|doc|docs|read|show|replace|pdf|word|excel|ppt|downloads)(?:\s+([\s\S]*))?$/i);
    if (!m) return false;
    const cmd = m[1].toLowerCase(), arg = (m[2] || '').trim();
    say(chatBox, '🧑 ' + message.trim());
    try {
      if (cmd === 'docs') say(chatBox, HELP);
      else if (cmd === 'read') pick(chatBox);
      else if (cmd === 'report') { doc = { ...SAMPLE }; say(chatBox, doc.text); exportDoc('pdf', chatBox); exportDoc('excel', chatBox); }
      else if (cmd === 'downloads') {
        const d = say(chatBox, downloads.length ? '📥 Download Center' : 'હજી કોઈ file બની નથી.');
        downloads.forEach((i) => link(d, i));
      } else if (cmd === 'doc') {
        if (!arg) return say(chatBox, 'વિષય લખો. દા.ત. /doc માસિક અહેવાલ'), true;
        say(chatBox, 'TONY લખે છે...');
        doc = { title: arg.slice(0, 60), text: await askAgent('TONY', 'Write a document about: ' + arg + '\nPlain text only, no markdown. Write table rows as cell | cell | cell.') };
        say(chatBox, doc.text);
      } else if (!doc) say(chatBox, 'પહેલાં /report, /doc કે /read વાપરો.');
      else if (cmd === 'show') say(chatBox, doc.text);
      else if (cmd === 'replace') {
        const [from, to] = arg.split('=>').map((s) => (s || '').trim());
        if (!from || !arg.includes('=>')) say(chatBox, 'આ રીતે લખો: /replace જૂનું => નવું');
        else if (!doc.text.includes(from)) say(chatBox, '"' + from + '" મળ્યું નહીં.');
        else { doc.text = doc.text.split(from).join(to); say(chatBox, '✏️ બદલાયું:\n\n' + doc.text); }
      } else exportDoc(cmd, chatBox);
    } catch (e) { say(chatBox, '❌ ' + e.message); }
    return true;
  }

  // બીજાં features (Data Analyst) આ જ tools વાપરે છે
  function exportData(data, kind, chatBox) { doc = data; exportDoc(kind, chatBox); }
  window.VenomDocs = { chat, say, link, readFile, exportData, askAgent, downloads };
})();
