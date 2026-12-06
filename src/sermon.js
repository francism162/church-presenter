// Slide Maker helpers: slide designs, ready-made layouts and the "paste your sermon" splitter.
// Every slide is 1920x1080. Elements carry a "role" so a new design can restyle a whole deck.
/* global Books */
(function (root) {
  let idN = Date.now();
  const uid = () => 'e' + (++idN).toString(36);

  // ---------------------------------------------------------------- designs
  // bg = normal slides, bg2 = title and section slides
  const DESIGNS = [
    { id: 'midnight', name: 'Midnight Gold', bg: { background: 'midnight' }, bg2: { background: 'cross-gold' }, title: 'Segoe UI Semibold', body: 'Segoe UI', color: '#ffffff', accent: '#ffd479', shadow: true },
    { id: 'royal', name: 'Royal Purple', bg: { background: 'royal' }, bg2: { background: 'flow-royal' }, title: 'Segoe UI Semibold', body: 'Segoe UI', color: '#ffffff', accent: '#e4c6ff', shadow: true },
    { id: 'aurora', name: 'Aurora Blue (moving)', bg: { background: 'aurora-blue', bgDim: 0.25 }, bg2: { background: 'aurora-blue' }, title: 'Segoe UI Semibold', body: 'Segoe UI', color: '#ffffff', accent: '#8fd8ff', shadow: true },
    { id: 'sunset', name: 'Sunset', bg: { background: 'dusk', bgDim: 0.35 }, bg2: { background: 'flow-sunset' }, title: 'Segoe UI Semibold', body: 'Segoe UI', color: '#ffffff', accent: '#ffd9a8', shadow: true },
    { id: 'forest', name: 'Forest', bg: { background: 'forest' }, bg2: { background: 'flow-emerald' }, title: 'Segoe UI Semibold', body: 'Segoe UI', color: '#ffffff', accent: '#b9f2a8', shadow: true },
    { id: 'cross', name: 'Cross of Light', bg: { background: 'ocean-deep' }, bg2: { background: 'cross-blue' }, title: 'Georgia', body: 'Segoe UI', color: '#ffffff', accent: '#a8d4ff', shadow: true },
    { id: 'charcoal', name: 'Modern Charcoal', bg: { background: 'charcoal' }, bg2: { background: 'spotlight' }, title: 'Segoe UI Black', body: 'Segoe UI', color: '#ffffff', accent: '#ff9466', shadow: true },
    { id: 'white', name: 'Clean White', bg: { background: 'white' }, bg2: { background: 'solid', bg: '#1d4fa3' }, title: 'Segoe UI Semibold', body: 'Segoe UI', color: '#1c2430', accent: '#1d63d8', shadow: false, color2: '#ffffff', accent2: '#ffd479' },
    { id: 'parchment', name: 'Parchment', bg: { background: 'parchment' }, bg2: { background: 'cream' }, title: 'Georgia', body: 'Georgia', color: '#33240f', accent: '#8a2b1a', shadow: false },
  ];
  const designById = (id) => DESIGNS.find(d => d.id === id) || DESIGNS[0];

  // Styles each role gets from a design
  function roleStyle(role, D, onBg2) {
    const color = onBg2 && D.color2 ? D.color2 : D.color;
    const accent = onBg2 && D.accent2 ? D.accent2 : D.accent;
    const base = { shadow: !!D.shadow };
    switch (role) {
      case 'title': return { ...base, font: D.title, color, bold: true };
      case 'sub': return { ...base, font: D.body, color: accent, bold: false };
      case 'label': return { ...base, font: D.body, color: accent, bold: true };
      case 'header': return { ...base, font: D.title, color: accent, bold: true };
      case 'body': return { ...base, font: D.body, color, bulletColor: accent };
      case 'verse': return { ...base, font: 'Georgia', color };
      case 'ref': return { ...base, font: D.body, color: accent, bold: true };
      case 'line': return { fill: accent };
      case 'card': return { fill: D.shadow ? '#000000' : '#ffffff' };
      default: return {};
    }
  }
  function applyDesign(slide, designId) {
    const D = designById(designId);
    const onBg2 = slide.kind === 'title' || slide.kind === 'section';
    slide.bg = { ...(onBg2 ? D.bg2 : D.bg) };
    (slide.els || []).forEach(e => { if (e.role) Object.assign(e, roleStyle(e.role, D, onBg2)); });
    slide.rev = (slide.rev || 0) + 1;
    return slide;
  }

  // ---------------------------------------------------------------- layouts
  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const lines = (t) => String(t || '').split('\n').map(l => '<div>' + (l.trim() ? esc(l) : '<br>') + '</div>').join('');
  const wordsOf = (t) => (String(t || '').match(/\S+/g) || []).length;
  function T(role, x, y, w, h, html, extra) { return { id: uid(), type: 'text', role, x, y, w, h, html, align: 'center', valign: 'middle', size: 80, lh: 1.25, fit: true, ...extra }; }
  function line(x, y, w, h) { return { id: uid(), type: 'shape', shape: 'line', role: 'line', x, y, w, h: h || 6 }; }
  // a comfortable size for body text: fewer words, bigger letters
  function bodySize(n) { return n <= 8 ? 104 : n <= 16 ? 92 : n <= 26 ? 82 : n <= 36 ? 72 : 64; }

  const LAYOUTS = {
    title: (p) => [
      T('title', 160, 250, 1600, 330, lines(p.title || 'Sermon Title'), { size: 130, valign: 'bottom', lh: 1.1 }),
      line(860, 615, 200, 7),
      T('sub', 260, 660, 1400, 200, lines(p.sub || ''), { size: 56, valign: 'top' }),
    ],
    section: (p) => [
      ...(p.label ? [T('label', 260, 300, 1400, 100, lines(p.label), { size: 56, valign: 'bottom', caps: true, ls: 6 })] : []),
      T('title', 160, p.label ? 410 : 330, 1600, p.label ? 300 : 340, lines(p.title || ''), { size: 124, lh: 1.1 }),
      line(860, p.label ? 745 : 700, 200, 7),
    ],
    content: (p) => p.header ? [
      T('header', 140, 70, 1640, 120, lines(p.header), { size: 60, align: 'left', lh: 1.1 }),
      line(140, 200, 160, 7),
      T('body', 140, 250, 1640, 760, lines(p.text), { size: bodySize(wordsOf(p.text)), align: 'left', lh: 1.3 }),
    ] : [T('body', 180, 140, 1560, 800, lines(p.text), { size: bodySize(wordsOf(p.text)) + 6, lh: 1.3 })],
    statement: (p) => [T('body', 200, 160, 1520, 760, lines(p.text), { size: Math.min(120, bodySize(wordsOf(p.text)) + 14), bold: true, lh: 1.2 })],
    points: (p) => [
      ...(p.header ? [T('header', 140, 70, 1640, 120, lines(p.header), { size: 60, align: 'left', lh: 1.1 }), line(140, 200, 160, 7)] : []),
      T('body', 140, p.header ? 250 : 140, 1640, p.header ? 760 : 840, (p.points || []).map(x => '<div>' + esc(x) + '</div>').join(''),
        { size: bodySize(wordsOf((p.points || []).join(' ')) + 4), align: 'left', valign: 'middle', list: 'bullet', gap: 0.45, lh: 1.25 }),
    ],
    verse: (p) => [
      T('verse', 200, 120, 1520, 720, lines(p.text ? '“' + p.text.replace(/^["“]|["”]$/g, '') + '”' : 'Type the verse here'), { size: Math.min(96, bodySize(wordsOf(p.text)) + 4), lh: 1.35 }),
      line(860, 880, 200, 6),
      T('ref', 200, 905, 1520, 100, lines(p.ref || ''), { size: 58 }),
    ],
    quote: (p) => [
      T('verse', 220, 150, 1480, 680, lines('“' + String(p.text || '').replace(/^["“]|["”]$/g, '') + '”'), { size: Math.min(96, bodySize(wordsOf(p.text)) + 4), italic: true, lh: 1.35 }),
      T('ref', 220, 860, 1480, 100, lines(p.by ? '— ' + p.by : ''), { size: 52, bold: false }),
    ],
    blank: () => [],
  };
  const LAYOUT_NAMES = { title: 'Title', section: 'Big heading', content: 'Heading + text', points: 'Points (bullets)', verse: 'Bible verse', statement: 'Big statement', quote: 'Quote', blank: 'Blank' };
  function makeSlide(layout, p, designId) {
    const fn = LAYOUTS[layout] || LAYOUTS.content;
    const slide = { id: uid(), kind: layout, els: fn(p || {}) };
    return applyDesign(slide, designId);
  }

  // ---------------------------------------------------------------- the splitter
  const ABBR = /\b(Mr|Mrs|Ms|Dr|St|Sr|Jr|Rev|Ptr|Pr|Bro|Sis|Atty|Engr|Hon|Gen|Ex|Exod|Lev|Num|Deut|Josh|Judg|Sam|Kgs|Chr|Neh|Esth|Ps|Psa|Prov|Eccl|Isa|Jer|Lam|Ezek|Dan|Hos|Obad|Mic|Nah|Hab|Zeph|Hag|Zech|Mal|Matt|Mt|Mk|Lk|Jn|Rom|Cor|Gal|Eph|Phil|Col|Thess|Tim|Tit|Philem|Heb|Jas|Pet|Rev|vs|v|vv|ch|cf|etc|e\.g|i\.e|No|approx|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\.$/i;
  function sentences(text) {
    const parts = String(text || '').replace(/\s+/g, ' ').trim().split(/(?<=[.!?…]["”’')\]]*)\s+(?=["“‘(\[]?[A-Z0-9ÁÉÍÓÚÑ])/);
    const out = [];
    for (const p of parts) {
      if (out.length && (ABBR.test(out[out.length - 1]) || /\b[A-Z]\.$/.test(out[out.length - 1]))) out[out.length - 1] += ' ' + p;
      else out.push(p);
    }
    return out.filter(Boolean);
  }
  // A sentence that is too long for one slide is cut at a comma, semicolon, dash or a joining word near its middle
  function splitLong(s, max) {
    const w = s.split(' ');
    if (w.length <= max) return [s];
    const mid = w.length / 2;
    let best = -1, bestScore = Infinity;
    for (let i = 3; i < w.length - 3; i++) {
      let score = Math.abs(i - mid);
      if (/[;:]$|[—–]$/.test(w[i - 1])) score -= 6;
      else if (/,$/.test(w[i - 1])) score -= 4;
      else if (/^(and|but|because|so|that|which|who|when|while|if|for|or|yet|until|unless|although|though|since|where|at|ngunit|pero|kag|apang|at|dahil|kay|kung)$/i.test(w[i])) score -= 2;
      else score += 3;
      if (score < bestScore) { bestScore = score; best = i; }
    }
    if (best < 0) best = Math.round(mid);
    return [...splitLong(w.slice(0, best).join(' '), max), ...splitLong(w.slice(best).join(' '), max)];
  }
  // Put whole sentences together into slides of about the same size, never more than max words
  function chunkSentences(text, max) {
    const sents = sentences(text).flatMap(s => splitLong(s, max));
    const wc = sents.map(wordsOf);
    const total = wc.reduce((a, b) => a + b, 0);
    if (total <= max) return [sents.join(' ')];
    const n0 = Math.ceil(total / max), target = total / n0;
    // best split: chunks close to the target size, as few slides as possible
    const N = sents.length, best = new Array(N + 1).fill(Infinity), prev = new Array(N + 1).fill(0);
    best[0] = 0;
    for (let i = 1; i <= N; i++) {
      let words = 0;
      for (let j = i - 1; j >= 0; j--) {
        words += wc[j];
        if (words > max && j < i - 1) break;
        const cost = best[j] + (words - target) ** 2 + target * target * 0.35;
        if (cost < best[i]) { best[i] = cost; prev[i] = j; }
      }
    }
    const out = []; let i = N;
    while (i > 0) { out.unshift(sents.slice(prev[i], i).join(' ')); i = prev[i]; }
    return out;
  }
  // Split a list into groups of about the same size (5 -> 3 + 2)
  function evenGroups(list, maxItems, maxWords) {
    let n = Math.ceil(list.length / maxItems);
    const words = list.reduce((a, x) => a + wordsOf(x), 0);
    n = Math.max(n, Math.ceil(words / maxWords));
    n = Math.min(n, list.length);
    const out = []; let k = 0;
    for (let g = 0; g < n; g++) { const size = Math.ceil((list.length - k) / (n - g)); out.push(list.slice(k, k + size)); k += size; }
    return out.filter(x => x.length);
  }

  // Bible references inside a line, e.g. "John 3:16", "1 Cor. 13:4-7 (NIV)", "Juan 3:16"
  const REF_RE = /((?:[1-3]|I{1,3})\s?[A-Za-zÀ-ÿ]+\.?|(?:Mga\s|Ang\s)?[A-ZÀ-Ý][A-Za-zÀ-ÿ]+\.?(?:\s(?:of\s)?(?:Songs|Solomon|Awit|Hari|Juan))?)\s+(\d{1,3})(?:\s*:\s*(\d{1,3})(?:\s*[-–]\s*\d{1,3}(?:\s*:\s*\d{1,3})?)?(?:\s*,\s*\d{1,3}(?:\s*[-–]\s*\d{1,3})?)*)?(?:\s*\(?\b(KJV|NKJV|NIV|ESV|NLT|NASB|CSB|AMP|MSG|NRSV|RSV|ASV|WEB|MBB|ADB|ASND|RTPV|APSD|HIL|TAG)\b\)?)?/g;
  function findRef(line) {
    if (typeof Books === 'undefined') return null;
    REF_RE.lastIndex = 0;
    let m;
    while ((m = REF_RE.exec(line))) {
      const refStr = m[0].replace(/\s*\(?\b(KJV|NKJV|NIV|ESV|NLT|NASB|CSB|AMP|MSG|NRSV|RSV|ASV|WEB|MBB|ADB|ASND|RTPV|APSD|HIL|TAG)\b\)?\s*$/, '').trim();
      const parsed = Books.parseReference(refStr);
      if (parsed && (m[3] || line.replace(m[0], '').replace(/[^A-Za-z0-9]/g, '').length < 3)) {
        return { text: m[0].trim(), refStr, version: m[4] || '', parsed, index: m.index, end: m.index + m[0].length };
      }
    }
    return null;
  }
  const LABEL_RE = /^(text|scripture|scriptures|reading|bible reading|key verse|key text|memory verse|read|verse|basahin|teksto|bersikulo|kasulatan)\s*[:\-–—]\s*/i;
  const QUOTED = /^["“'‘].+["”'’][.!?]?$/;
  const stripQuotes = (s) => s.replace(/^["“'‘]\s*/, '').replace(/\s*["”'’]([.!?]?)$/, '$1').trim();

  function classify(raw) {
    let s = raw.trim();
    if (!s) return { t: 'blank' };
    s = s.replace(/\*\*(.+?)\*\*/g, '$1').replace(/__(.+?)__/g, '$1');
    let m;
    if ((m = s.match(/^#{1,6}\s+(.*)$/))) {
      const inner = classify(m[1]);
      if (inner.t === 'verse' || inner.t === 'main') return inner;
      return { t: 'heading', text: m[1].trim(), strong: /^#{1,2}\s/.test(s) };
    }
    if ((m = s.match(/^((?:point|part|step|lesson|key|truth|principle|reason|punto|bahin)\s*(?:\d+|one|two|three|four|five|six|seven|[ivx]{1,4}))\s*[:.\-–—)]?\s*(.*)$/i)) && wordsOf(m[2]) <= 14)
      return { t: 'main', label: m[1].replace(/\s+/g, ' '), text: m[2].trim() };
    // a reference line ("John 3:16", "Text: Romans 8:28", "“For God so loved…” - John 3:16")
    const body = s.replace(LABEL_RE, '');
    const ref = findRef(body);
    if (ref) {
      const before = body.slice(0, ref.index).replace(/[\s\-–—(,:]+$/, '').trim();
      const after = body.slice(ref.end).replace(/^[\s\-–—):,.]+/, '').trim();
      const rest = (before + ' ' + after).trim();
      if (!rest.replace(/[^A-Za-zÀ-ÿ0-9]/g, '')) return { t: 'verse', ref, text: '' };
      if (before && !after && (QUOTED.test(before) || /^["“]/.test(before)) ) return { t: 'verse', ref, text: stripQuotes(before) };
      if (after && !before && (QUOTED.test(after) || LABEL_RE.test(s) || /^[-–—:]/.test(body.slice(ref.end).trim()))) return { t: 'verse', ref, text: stripQuotes(after) };
    }
    if ((m = s.match(/^([IVX]{1,4}|\d{1,2}|[A-Ha-h])[.)]\s+(.+)$/))) {
      if (wordsOf(m[2]) <= 10 && !/[.,;!?]$/.test(m[2]) && /^[IVX]+$/.test(m[1])) return { t: 'main', label: '', num: m[1], text: m[2] };
      return { t: 'bullet', text: m[2].trim(), numbered: true };
    }
    if ((m = s.match(/^[-*•·▪◦‣>✓✔→]\s*(.+)$/))) return { t: 'bullet', text: m[1].trim() };
    if ((m = s.match(/^["“](.+)["”]\s*[-–—]+\s*(.{2,60})$/))) return { t: 'quote', text: m[1].trim(), by: m[2].trim() };
    const wc = wordsOf(s);
    if (wc <= 12 && s === s.toUpperCase() && /[A-Z]/.test(s)) return { t: 'heading', text: s, strong: true };
    if (wc <= 9 && !/[.,;!?…"”]$/.test(s) && /^[A-Z0-9¿¡"“'‘]/.test(s)) return { t: 'heading', text: s.replace(/:$/, '') , intro: /:$/.test(s) };
    return { t: 'para', text: s };
  }
  const titleCase = (s) => s === s.toUpperCase() && /[A-Z]/.test(s) ? s.toLowerCase().replace(/(^|[\s(“"-])([a-zà-ÿ])/g, (a, b, c) => b + c.toUpperCase()) : s;

  // Turns pasted sermon text into slide plans: [{layout, ...}]
  // opts: { maxWords (per slide), maxPoints }
  function planSermon(text, opts = {}) {
    const max = opts.maxWords || 28, maxPts = opts.maxPoints || 4;
    const src = String(text || '').replace(/\r\n?/g, '\n').replace(/\t/g, ' ').replace(/ /g, ' ');
    let blocks = src.split(/\n\s*\n/).map(b => b.split('\n').map(l => l.trim()).filter(Boolean)).filter(b => b.length);
    if (!blocks.length) return [];
    // pasted without empty lines: every line is its own paragraph
    if (blocks.length === 1 && blocks[0].length > 4) blocks = blocks[0].map(l => [l]);
    const items = [];
    blocks.forEach((b, bi) => {
      let para = [];
      const flush = () => { if (para.length) items.push({ t: 'para', text: para.join(' '), block: bi }); para = []; };
      b.forEach(l => {
        const c = classify(l); c.block = bi;
        if (c.t === 'para') {
          // a wrapped paragraph continues on the next line
          para.push(c.text);
        } else { flush(); items.push(c); }
      });
      flush();
    });

    const plans = [];
    let header = '';
    let i = 0;
    // Title: the first short line, with up to two short lines under it (preacher, date, text)
    if (items.length > 1 && ['heading', 'para', 'main'].includes(items[0].t) && wordsOf(items[0].text) <= 14 && !/[.!?]$/.test(items[0].text || '')) {
      const t = items[0]; i = 1;
      const sub = []; const titleVerses = [];
      while (i < items.length && sub.length < 3) {
        const x = items[i];
        if (x.block !== t.block && !(x.t === 'verse' && i === 1)) break;
        if (x.t === 'verse') { sub.push(x.ref.text); titleVerses.push(x); i++; continue; }
        if (wordsOf(x.text) <= 12 && x.t !== 'bullet') { sub.push(x.text); i++; continue; }
        break;
      }
      plans.push({ layout: 'title', title: titleCase(t.label ? t.label + ': ' + t.text : t.text), sub: sub.join('\n') });
      titleVerses.forEach(v => plans.push({ layout: 'verse', ref: v.ref, text: v.text }));
    }
    for (; i < items.length; i++) {
      const it = items[i];
      const next = items[i + 1];
      if (it.t === 'main') {
        const label = it.label ? titleCase(it.label) : '';
        const title = titleCase(it.text || '');
        plans.push({ layout: 'section', label: label || (it.num ? it.num + '.' : ''), title: title || label });
        header = title ? (label ? `${label}: ${title}` : (it.num ? it.num + '. ' : '') + title) : label;
      } else if (it.t === 'heading') {
        const h = titleCase(it.text);
        if (!next || next.t === 'heading' || next.t === 'main') plans.push({ layout: 'statement', text: h });
        else if (it.strong) { plans.push({ layout: 'section', title: h }); header = h; }
        else header = h;
      } else if (it.t === 'bullet') {
        const list = [it.text];
        while (items[i + 1] && items[i + 1].t === 'bullet') list.push(items[++i].text);
        const long = list.some(x => wordsOf(x) > max);
        if (long) list.forEach(x => chunkSentences(x, max).forEach(c => plans.push({ layout: header ? 'content' : 'statement', header, text: c })));
        else evenGroups(list, maxPts, Math.round(max * 1.5)).forEach(g => plans.push({ layout: 'points', header, points: g }));
      } else if (it.t === 'verse') {
        let text = it.text;
        // the verse words may be on the next line, in quotes
        if (!text && next && next.t === 'para' && /^["“]/.test(next.text)) { text = stripQuotes(next.text); i++; }
        plans.push({ layout: 'verse', ref: it.ref, text });
      } else if (it.t === 'quote') {
        plans.push({ layout: 'quote', text: it.text, by: it.by });
      } else if (it.t === 'para') {
        const chunks = chunkSentences(it.text, max);
        chunks.forEach(c => {
          if (!header && wordsOf(c) <= 14) plans.push({ layout: 'statement', text: c });
          else plans.push({ layout: 'content', header, text: c });
        });
      }
    }
    return plans;
  }

  // Splits long verse plans into several slides (by verse when we have the verses)
  function splitVerse(p, max) {
    const lim = Math.round(max * 1.6);
    if (p.verses && p.verses.length > 1) {
      const groups = []; let cur = [];
      const wc = (g) => g.reduce((a, v) => a + wordsOf(v.text), 0);
      p.verses.forEach(v => { if (cur.length && wc(cur) + wordsOf(v.text) > lim) { groups.push(cur); cur = []; } cur.push(v); });
      if (cur.length) groups.push(cur);
      return groups.map(g => ({ layout: 'verse', text: g.map(v => v.text).join(' '), refLabel: p.label ? p.label(g) : p.refLabel }));
    }
    if (wordsOf(p.text) > lim) return chunkSentences(p.text, lim).map(t => ({ layout: 'verse', text: t, refLabel: p.refLabel }));
    return [{ layout: 'verse', text: p.text, refLabel: p.refLabel }];
  }

  // Plans -> slides. lookup(refObject) may fill in verse words from the Bible in the app.
  async function buildFromPlans(plans, designId, opts = {}) {
    const max = opts.maxWords || 28;
    const out = [];
    for (const p of plans) {
      if (p.layout === 'verse') {
        let vp = { ...p, refLabel: p.ref ? (p.ref.text || p.ref) : '' };
        if (p.ref && p.ref.parsed && opts.lookup) {
          try {
            const r = await opts.lookup(p.ref);
            if (r && !p.text) vp = { ...vp, text: r.text, verses: r.verses, label: r.label, refLabel: r.refLabel || vp.refLabel };
            else if (r && r.refLabel && !p.ref.version) vp.refLabel = p.ref.text;
          } catch {}
        }
        if (!vp.text) { out.push(makeSlide('verse', { text: '', ref: vp.refLabel }, designId)); out[out.length - 1].els[0].html = '<div>' + esc(vp.refLabel) + '</div>'; continue; }
        splitVerse(vp, max).forEach(s => out.push(makeSlide('verse', { text: s.text, ref: s.refLabel }, designId)));
        continue;
      }
      if ((p.layout === 'content' || p.layout === 'statement') && wordsOf(p.text) > max * 1.25) {
        chunkSentences(p.text, max).forEach(c => out.push(makeSlide(p.layout, { ...p, text: c }, designId)));
        continue;
      }
      if (p.layout === 'points' && p.points && (p.points.length > (opts.maxPoints || 4) + 1)) {
        evenGroups(p.points, opts.maxPoints || 4, Math.round(max * 1.5)).forEach(g => out.push(makeSlide('points', { ...p, points: g }, designId)));
        continue;
      }
      out.push(makeSlide(LAYOUTS[p.layout] ? p.layout : 'content', p, designId));
    }
    return out;
  }

  // ---------------------------------------------------------------- AI help
  function aiMessages(text, opts = {}) {
    const max = opts.maxWords || 28;
    const sys = `You turn a pastor's sermon notes into presentation slides for a church projector. The congregation must read every slide easily from the back of the church.
Reply with JSON only (no markdown, no comments), in this exact shape:
{"slides":[{"layout":"title","title":"...","sub":"..."},{"layout":"section","label":"Point 1","title":"..."},{"layout":"content","header":"...","text":"..."},{"layout":"points","header":"...","points":["...","..."]},{"layout":"verse","ref":"John 3:16","text":"..."},{"layout":"statement","text":"..."},{"layout":"quote","text":"...","by":"..."}]}
Rules:
- Follow the order of the sermon. Cover all of it.
- First slide: "title" with the sermon title; "sub" can hold the preacher, date or main text.
- Each main point gets a "section" slide, then its content slides use that point as "header" (keep headers under 8 words).
- At most ${max} words of text on a "content", "statement" or "verse" slide, and at most 4 short points on a "points" slide. Use more slides rather than crowding one.
- Split only between sentences or at natural pauses. Never cut a sentence in the middle of a thought.
- Lists in the notes become "points" slides. A short, strong sentence becomes a "statement" slide.
- Bible references become "verse" slides. If the notes include the verse words, copy them exactly into "text"; if they only give the reference, leave "text" empty ("") and the app fills it in. Never write verse words from memory.
- ${opts.shorten ? 'You may shorten long paragraphs into their key sentences, using the pastor\'s own words. Do not add new ideas.' : 'Keep the pastor\'s own words. Do not reword, summarise or add anything; only decide where each slide starts and ends.'}
- Keep the language of the notes (English, Tagalog/Filipino, Hiligaynon or mixed).`;
    return [{ role: 'system', content: sys }, { role: 'user', content: 'Sermon notes:\n\n' + text }];
  }
  function parseAi(reply) {
    let s = String(reply || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    const a2 = s.indexOf('['), b2 = s.lastIndexOf(']');
    let j = null;
    try { j = JSON.parse(s.slice(a, b + 1)); } catch { try { j = { slides: JSON.parse(s.slice(a2, b2 + 1)) }; } catch {} }
    const list = j && (Array.isArray(j) ? j : j.slides);
    if (!Array.isArray(list) || !list.length) return null;
    const ok = ['title', 'section', 'content', 'points', 'verse', 'statement', 'quote'];
    return list.filter(x => x && typeof x === 'object').map(x => {
      const layout = ok.includes(x.layout) ? x.layout : 'content';
      const str = (v) => (v == null ? '' : String(v)).trim();
      const p = { layout, title: str(x.title), sub: str(x.sub), label: str(x.label), header: str(x.header), text: str(x.text), by: str(x.by), points: Array.isArray(x.points) ? x.points.map(str).filter(Boolean) : [] };
      if (layout === 'verse') {
        const refText = str(x.ref);
        const found = refText && findRef(refText);
        p.ref = found || { text: refText };
      }
      if (layout === 'points' && !p.points.length && p.text) { p.points = p.text.split('\n').filter(Boolean); }
      if (layout === 'section' && !p.title) p.title = p.label;
      return p;
    }).filter(p => p.title || p.text || p.points.length || (p.ref && p.ref.text));
  }

  root.Sermon = { DESIGNS, designById, applyDesign, roleStyle, LAYOUTS, LAYOUT_NAMES, makeSlide, planSermon, buildFromPlans, aiMessages, parseAi, sentences, chunkSentences, uid, wordsOf };
})(typeof window !== 'undefined' ? window : globalThis);
