// Slide Maker helpers: slide designs, ready-made layouts and the "paste your sermon" splitter.
// Every slide is 1920x1080. Elements carry a "role" so a new design can restyle a whole deck.
/* global Books */
(function (root) {
  let idN = Date.now();
  const uid = () => 'e' + (++idN).toString(36);

  // ---------------------------------------------------------------- designs
  // Each design is a colour palette. All layouts work with every design.
  // page = slide background, band = the title band and dark boxes, card = the light boxes the words sit on,
  // ink = the words on the page and in the boxes, accent = small labels and lines.
  const LIGHT = { page: '#f7f5f0', bandText: '#ffffff', ink: '#1f2430', card: '#ffffff', cardLine: '#ddd3bf', soft: '#f3e7d3', cardDarkBody: '#e9e3d6', bandSub: '#d9d0bf', title: 'Georgia', body: 'Calibri', shadow: false, cardShadow: true };
  const DESIGNS = [
    { ...LIGHT, id: 'navy', name: 'Navy & Gold (light)', band: '#1b2236', accent: '#c49a4a', accentInk: '#9a6f22', bar: '#c49a4a' },
    { ...LIGHT, id: 'crimson', name: 'Crimson & Gold (light)', band: '#7d2830', accent: '#c49a4a', accentInk: '#7d2830', bar: '#7d2830' },
    { ...LIGHT, id: 'forest', name: 'Forest & Sand (light)', band: '#1f3d33', accent: '#c9a75a', accentInk: '#2f6b55', bar: '#2f6b55', soft: '#e9efe3' },
    { ...LIGHT, id: 'teal', name: 'Slate & Teal (light)', page: '#f3f6f8', band: '#22313f', accent: '#3aa6a0', accentInk: '#1f7d78', bar: '#3aa6a0', soft: '#e0f0ef', cardLine: '#cfdde3' },
    { ...LIGHT, id: 'plum', name: 'Plum & Gold (light)', band: '#3b2346', accent: '#d4a45a', accentInk: '#6b3d7d', bar: '#6b3d7d', soft: '#efe6f2' },
    { ...LIGHT, id: 'blue', name: 'Clean Blue (light)', page: '#f5f7fb', band: '#1d4fa3', accent: '#f2b33d', accentInk: '#1d4fa3', bar: '#1d4fa3', soft: '#e6eefb', cardLine: '#cdd9ee', title: 'Segoe UI Semibold', body: 'Segoe UI' },
    { id: 'midnight', name: 'Midnight Gold (dark)', bg: { background: 'midnight' }, page: '#0b1a33', band: 'rgba(0,0,0,0.45)', bandText: '#ffffff', accent: '#ffd479', accentInk: '#ffd479', bar: '#ffd479', ink: '#ffffff', card: 'rgba(255,255,255,0.08)', cardLine: 'rgba(255,255,255,0.18)', soft: 'rgba(255,212,121,0.14)', cardDarkBody: '#e6e6e6', bandSub: '#d8d8d8', title: 'Georgia', body: 'Segoe UI', shadow: true, cardShadow: false },
    { id: 'aurora', name: 'Aurora Blue (dark, moving)', bg: { background: 'aurora-blue', bgDim: 0.3 }, page: '#050b1f', band: 'rgba(0,0,0,0.45)', bandText: '#ffffff', accent: '#8fd8ff', accentInk: '#8fd8ff', bar: '#8fd8ff', ink: '#ffffff', card: 'rgba(0,0,0,0.35)', cardLine: 'rgba(255,255,255,0.18)', soft: 'rgba(143,216,255,0.14)', cardDarkBody: '#e6e6e6', bandSub: '#d8d8d8', title: 'Segoe UI Semibold', body: 'Segoe UI', shadow: true, cardShadow: false },
    { id: 'royal', name: 'Royal Purple (dark)', bg: { background: 'royal' }, page: '#2e1350', band: 'rgba(0,0,0,0.4)', bandText: '#ffffff', accent: '#e4c6ff', accentInk: '#e4c6ff', bar: '#e4c6ff', ink: '#ffffff', card: 'rgba(255,255,255,0.08)', cardLine: 'rgba(255,255,255,0.18)', soft: 'rgba(228,198,255,0.14)', cardDarkBody: '#e6e6e6', bandSub: '#d8d8d8', title: 'Georgia', body: 'Segoe UI', shadow: true, cardShadow: false },
  ];
  // decks made with version 1.9 used these names
  const OLD = { cross: 'midnight', sunset: 'crimson', charcoal: 'midnight', white: 'blue', parchment: 'navy' };
  const designById = (id) => DESIGNS.find(d => d.id === (OLD[id] || id)) || DESIGNS[0];

  // Styles each role gets from a design
  function roleStyle(role, D) {
    const tx = { shadow: !!D.shadow };
    switch (role) {
      // shapes
      case 'band': return { fill: D.band, stroke: '', strokeW: 0 };
      case 'bandline': case 'line': return { fill: D.accent };
      case 'card': return { fill: D.card, stroke: D.cardLine, strokeW: 2, shadow: !!D.cardShadow };
      case 'cardDark': return { fill: D.band, stroke: '', strokeW: 0, shadow: !!D.cardShadow };
      case 'bar': return { fill: D.bar || D.accent };
      case 'soft': return { fill: D.soft, stroke: D.accent, strokeW: 2, shadow: false };
      // text on the band or on dark boxes
      case 'kicker': return { ...tx, font: D.body, color: D.accent, bold: true };
      case 'btitle': return { ...tx, font: D.title, color: D.bandText, bold: true };
      case 'bandsub': return { ...tx, font: D.body, color: D.bandSub, bold: false, italic: true };
      case 'clabel': return { ...tx, font: D.body, color: D.accent, bold: true };
      case 'ctitle': return { ...tx, font: D.title, color: D.bandText, bold: true };
      case 'cbody': return { ...tx, font: D.body, color: D.cardDarkBody, bold: false };
      case 'numtxt': return { ...tx, font: D.title, color: D.accent, bold: true };
      // text on the page and on light boxes
      case 'ink': return { ...tx, font: D.body, color: D.ink, bold: false, bulletColor: D.accentInk };
      case 'inkQuote': return { ...tx, font: 'Georgia', color: D.ink, bold: false, italic: true };
      case 'ititle': return { ...tx, font: D.title, color: D.accentInk, bold: true };
      case 'ibig': return { ...tx, font: D.title, color: D.ink, bold: true };
      case 'cref': return { ...tx, font: D.body, color: D.accentInk, bold: true };
      case 'softtxt': return { ...tx, font: D.body, color: D.ink, bold: false };
      case 'qmark': return { ...tx, font: 'Georgia', color: D.accent, bold: true };
      // roles from version 1.9
      case 'title': case 'header': return { ...tx, font: D.title, color: D.ink, bold: true };
      case 'sub': case 'label': case 'ref': return { ...tx, font: D.body, color: D.accentInk, bold: true };
      case 'body': return { ...tx, font: D.body, color: D.ink, bulletColor: D.accentInk };
      case 'verse': return { ...tx, font: 'Georgia', color: D.ink };
      default: return {};
    }
  }
  function pageBg(D) { return D.bg ? { ...D.bg } : { background: 'solid', bg: D.page }; }
  function applyDesign(slide, designId) {
    const D = designById(designId);
    slide.bg = pageBg(D);
    (slide.els || []).forEach(e => { if (e.role) Object.assign(e, roleStyle(e.role, D)); });
    // the coloured word at the start of a text ("Hope for every season:") follows the design too
    (slide.els || []).forEach(e => { if (e.type === 'text' && e.html && e.html.includes('data-lead')) e.html = e.html.replace(/(<span data-lead="1" style="color:)[^;"]+/g, '$1' + D.accentInk); });
    slide.rev = (slide.rev || 0) + 1;
    return slide;
  }

  // ---------------------------------------------------------------- layouts
  const esc = (s) => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const lines = (t) => String(t || '').split('\n').map(l => '<div>' + (l.trim() ? esc(l) : '<br>') + '</div>').join('');
  const wordsOf = (t) => (String(t || '').match(/\S+/g) || []).length;
  const up = (s) => String(s || '').toUpperCase();
  function T(role, x, y, w, h, html, extra) { return { id: uid(), type: 'text', role, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), html, align: 'left', valign: 'middle', size: 60, lh: 1.25, fit: true, ...extra }; }
  function R(role, x, y, w, h, extra) { return { id: uid(), type: 'shape', shape: 'rect', role, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), ...extra }; }
  const RR = (role, x, y, w, h, extra) => R(role, x, y, w, h, { shape: 'round', radius: 16, ...extra });
  // a comfortable size for text in a box: fewer words, bigger letters
  function inkSize(n) { return n <= 10 ? 100 : n <= 20 ? 90 : n <= 32 ? 80 : n <= 45 ? 68 : 58; }
  // "Hope for every season: Because God…" -> coloured lead words
  function leadHtml(lead, text, D) {
    const body = esc(text || '');
    if (!lead) return lines(text);
    return `<div><span data-lead="1" style="color:${D ? D.accentInk : '#9a6f22'};font-weight:700">${esc(lead.replace(/:?\s*$/, ':'))}</span> ${body}</div>`;
  }
  // the title band at the top of a slide
  function header(p) {
    const k = p.kicker || p.label || '';
    return [
      R('band', 0, 0, 1920, 200),
      R('bandline', 0, 200, 1920, 8),
      ...(k ? [T('kicker', 120, 26, 1680, 56, lines(up(k)), { size: 40, valign: 'bottom', lh: 1.1 })] : []),
      T('btitle', 120, k ? 84 : 30, 1680, k ? 104 : 150, lines(p.title || ''), { size: 72, lh: 1.05 }),
    ];
  }
  // light box with a coloured bar on the left
  const card = (x, y, w, h, bar = true) => [RR('card', x, y, w, h), ...(bar ? [R('bar', x, y, 18, h)] : [])];

  const LAYOUTS = {
    title: (p) => [
      R('band', 0, 0, 1920, 640),
      R('bandline', 0, 640, 1920, 10),
      ...(p.kicker ? [T('kicker', 150, 170, 1620, 70, lines(up(p.kicker)), { size: 44, valign: 'bottom' })] : []),
      T('btitle', 150, 250, 1620, 330, lines(p.title || 'Sermon Title'), { size: 124, lh: 1.05, valign: 'top' }),
      T('ink', 150, 700, 1620, 300, lines(p.sub || ''), { size: 54, valign: 'top' }),
    ],
    section: (p) => [
      R('band', 0, 0, 1920, 1080),
      ...(p.kicker ? [T('kicker', 160, 260, 1600, 80, lines(up(p.kicker)), { size: 56, align: 'center', valign: 'bottom', ls: 4 })] : []),
      T('btitle', 160, 350, 1600, 280, lines(p.title || ''), { size: 116, align: 'center', lh: 1.08 }),
      R('bandline', 860, 660, 200, 8),
      ...(p.sub ? [T('bandsub', 160, 700, 1600, 140, lines(p.sub), { size: 46, align: 'center', valign: 'top' })] : []),
    ],
    // big idea in a box + a row of idea boxes
    overview: (p) => {
      const cards = (p.cards || []).slice(0, 4), n = Math.max(1, cards.length), gap = 40, w = (1640 - gap * (n - 1)) / n;
      const big = !!p.text, y0 = big ? 640 : 280, h = big ? 400 : 740;
      return [
        ...header({ kicker: p.kicker || 'Sermon overview', title: p.title || 'Big Idea & Main Points' }),
        ...(big ? [...card(140, 245, 1640, 360), T('inkQuote', 200, 265, 1540, 320, lines('“' + p.text.replace(/^["“]|["”]$/g, '') + '”'), { size: 60, lh: 1.3 })] : []),
        ...cards.flatMap((c, i) => {
          const x = 140 + i * (w + gap);
          return [
            RR('cardDark', x, y0, w, h, { radius: 12 }),
            T('clabel', x + 34, y0 + 24, w - 68, 56, lines(up(c.label || `${i + 1}.`)), { size: 36, valign: 'top', lh: 1.1 }),
            T('ctitle', x + 34, y0 + 84, w - 68, big ? 160 : 300, lines(c.title || ''), { size: big ? 54 : 70, valign: 'top', lh: 1.08 }),
            ...(c.text ? [T('cbody', x + 34, y0 + (big ? 255 : 400), w - 68, big ? 125 : 290, lines(c.text), { size: 36, valign: 'top' })] : []),
          ];
        }),
      ];
    },
    // two to four idea boxes (dark), or a 2x2 grid
    cards: (p) => {
      const cards = (p.cards || []).slice(0, 4), n = Math.max(1, cards.length);
      const out = header(p);
      const grid = n === 4;
      cards.forEach((c, i) => {
        const cols = grid ? 2 : n, gap = 40, w = (1640 - gap * (cols - 1)) / cols;
        const h = grid ? 365 : 750, x = 140 + (i % cols) * (w + gap), y = 260 + (grid ? Math.floor(i / 2) * (h + 30) : 0);
        const hasText = !!c.text;
        out.push(RR('cardDark', x, y, w, h, { radius: 12 }),
          T('clabel', x + 36, y + 26, w - 72, 56, lines(up(c.label || `${i + 1}`)), { size: 38, valign: 'top', lh: 1.1 }),
          T('ctitle', x + 36, y + 90, w - 72, hasText ? (grid ? 120 : 250) : h - 130, lines(c.title || ''), { size: grid ? 56 : 66, valign: 'top', lh: 1.1 }),
          ...(hasText ? [T('cbody', x + 36, y + (grid ? 215 : 360), w - 72, grid ? 130 : 360, lines(c.text), { size: 40, valign: 'top' })] : []));
      });
      return out;
    },
    // numbered rows on light boxes
    list: (p) => {
      const items = (p.items || []).slice(0, 5), n = Math.max(1, items.length), gap = 26;
      const top = 250, rh = Math.min(220, (790 - gap * (n - 1)) / n);
      const out = header(p);
      items.forEach((t, i) => {
        const y = top + i * (rh + gap);
        out.push(RR('card', 140, y, 1640, rh, { radius: 12 }), RR('cardDark', 140, y, 140, rh, { radius: 12 }),
          T('numtxt', 140, y, 140, rh, lines(String(i + 1)), { size: Math.min(72, rh * 0.5), align: 'center' }),
          T('ink', 320, y + 10, 1420, rh - 20, lines(t), { size: Math.min(72, inkSize(wordsOf(t)), rh * 0.4) }));
      });
      return out;
    },
    // words in a box, with an optional "Supporting verses" strip above
    text: (p, D) => {
      const out = header(p);
      let y = 250;
      if (p.verses) {
        out.push(RR('soft', 140, 240, 1640, 100, { radius: 8 }),
          T('softtxt', 180, 240, 1560, 100, `<div><span data-lead="1" style="color:${D ? D.accentInk : '#9a6f22'};font-weight:700">Supporting Verses:</span> <i>${esc(p.verses)}</i></div>`, { size: 40 }));
        y = 380;
      }
      out.push(...card(140, y, 1640, 1030 - y), T('ink', 210, y + 40, 1520, 1030 - y - 80, leadHtml(p.lead, p.text, D), { size: inkSize(wordsOf(p.text) + wordsOf(p.lead)), lh: 1.3 }));
      return out;
    },
    verse: (p) => [
      ...header({ kicker: p.kicker || 'Scripture', title: p.title || p.ref || '' }),
      ...card(140, 250, 1640, 780),
      T('inkQuote', 220, 290, 1480, 600, lines(p.text ? '“' + p.text.replace(/^["“]|["”]$/g, '') + '”' : 'Type the verse here'), { size: Math.min(70, inkSize(wordsOf(p.text)) + 4), lh: 1.35 }),
      T('cref', 220, 910, 1480, 80, lines(p.ref || ''), { size: 44, align: 'right' }),
    ],
    question: (p) => [
      ...header({ kicker: p.kicker || 'Discussion & reflection', title: p.title || 'Reflection Questions' }),
      RR('card', 110, 250, 1700, 760, { radius: 18 }),
      RR('cardDark', 140, 280, 290, 700, { radius: 10 }),
      T('clabel', 150, 280, 270, 700, lines(up(p.label || 'Question')), { size: 42, align: 'center', lh: 1.2 }),
      T('ink', 480, 290, 1290, 680, lines(p.text || ''), { size: Math.min(72, inkSize(wordsOf(p.text)) + 6), lh: 1.3 }),
    ],
    compare: (p) => {
      const out = header(p);
      [p.left || {}, p.right || {}].forEach((c, i) => {
        const x = 140 + i * 840;
        out.push(RR('card', x, 250, 800, 780, { radius: 14 }), RR('cardDark', x, 250, 800, 110, { radius: 14 }),
          T('clabel', x + 36, 250, 728, 110, lines(up(c.label || (i ? 'After' : 'Before'))), { size: 40 }),
          ...(c.title && c.text ? [T('ititle', x + 40, 390, 720, 170, lines(c.title), { size: 58, valign: 'top', lh: 1.1 }),
            T('ink', x + 40, 570, 720, 420, lines(c.text), { size: 52, valign: 'top' })]
            : c.title ? [T('ititle', x + 40, 400, 720, 590, lines(c.title), { size: 76, lh: 1.15 })]
            : [T('ink', x + 40, 400, 720, 590, lines(c.text || ''), { size: Math.min(68, inkSize(wordsOf(c.text)) - 8), lh: 1.25 })]));
      });
      return out;
    },
    quote: (p) => [
      ...card(200, 180, 1520, 640),
      T('qmark', 250, 150, 200, 220, lines('“'), { size: 240, fit: false, valign: 'top', lh: 1 }),
      T('inkQuote', 300, 260, 1340, 500, lines(String(p.text || '').replace(/^["“]|["”]$/g, '')), { size: Math.min(72, inkSize(wordsOf(p.text)) + 6), lh: 1.3 }),
      T('cref', 300, 850, 1420, 90, lines(p.by ? '— ' + p.by : ''), { size: 48, align: 'right' }),
    ],
    statement: (p) => [
      R('bandline', 860, 300, 200, 8),
      T('ibig', 200, 340, 1520, 400, lines(p.text || ''), { size: Math.min(104, inkSize(wordsOf(p.text)) + 24), align: 'center', lh: 1.2 }),
      R('bandline', 860, 780, 200, 8),
    ],
    blank: () => [],
  };
  // older names
  LAYOUTS.content = (p, D) => LAYOUTS.text({ kicker: p.kicker || '', title: p.header || p.title || '', text: p.text, lead: p.lead, verses: p.verses }, D);
  LAYOUTS.points = (p) => LAYOUTS.list({ kicker: p.kicker || '', title: p.header || p.title || '', items: p.points || p.items || [] });
  const LAYOUT_NAMES = { title: 'Title', section: 'Big heading (main point)', overview: 'Big idea + idea boxes', cards: 'Idea boxes', list: 'Numbered list', text: 'Heading + text in a box', verse: 'Bible verse', question: 'Question', compare: 'Two sides (compare)', quote: 'Quote', statement: 'Big statement', blank: 'Blank' };
  function makeSlide(layout, p, designId) {
    const D = designById(designId);
    const fn = LAYOUTS[layout] || LAYOUTS.text;
    const slide = { id: uid(), kind: layout, els: fn(p || {}, D) };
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
  const BIG_RE = /^((?:the\s+)?(?:big|main|key|central|core)\s+(?:idea|truth|point|thought)|theme|thesis|proposition|bottom line|takeaway|sentrong mensahe|pangunahing ideya)\s*[:\-–—]\s*(.+)$/i;
  const PART_RE = /^(intro|introduction|opening|application|applications|apply it|conclusion|closing|summary|response|our response|invitation|prayer|closing prayer|reflection|reflections|reflection questions|small group questions|small group|discussion|discussion questions|questions|takeaways?|panimula|aplikasyon|konklusyon|pagtapos|pangwakas|panalangin)$/i;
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
    if ((m = s.match(BIG_RE)) && wordsOf(m[2]) >= 4) return { t: 'big', label: m[1], text: m[2].trim() };
    // a reference line ("John 3:16", "Text: Romans 8:28", "“For God so loved…” - John 3:16")
    const body = s.replace(LABEL_RE, '');
    // only references: "Genesis 3:15, Isaiah 7:14" or "Text: Isaiah 9:6; Luke 2:10-11"
    const refsHere = allRefs(body);
    if (refsHere.length >= 2 && body.replace(REF_RE, ' ').replace(/\b(and|at|kag|&)\b/gi, ' ').replace(/[^A-Za-zÀ-ÿ]/g, '').length < 3)
      return { t: 'refs', refs: uniq(refsHere), label: LABEL_RE.test(s) };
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
      const short = wordsOf(m[2]) <= 12 && !/[.,;!?]$/.test(m[2]);
      if (short && /^[IVX]+$/.test(m[1]) && wordsOf(m[2]) <= 10) return { t: 'main', label: '', num: m[1], text: m[2] };
      return { t: 'bullet', text: m[2].trim(), numbered: true, maybeMain: short && /^\d+$/.test(m[1]) };
    }
    if ((m = s.match(/^[-*•·▪◦‣>✓✔→]\s*(.+)$/))) return { t: 'bullet', text: m[1].trim() };
    if ((m = s.match(/^["“](.+)["”]\s*[-–—]+\s*(.{2,60})$/))) return { t: 'quote', text: m[1].trim(), by: m[2].trim() };
    const wc = wordsOf(s);
    const plain = s.replace(/:$/, '').trim();
    if (PART_RE.test(plain)) return { t: 'part', text: titleCase(plain) };
    if (wc <= 9 && (m = plain.match(/^(.{2,40}?)\s+(?:vs\.?|versus|v\.)\s+(.{2,40})$/i))) return { t: 'versus', text: titleCase(plain), a: m[1].trim(), b: m[2].trim() };
    if (wc <= 12 && s === s.toUpperCase() && /[A-Z]/.test(s)) return { t: 'heading', text: s, strong: true };
    if (wc <= 9 && !/[.,;!?…"”]$/.test(s) && /^[A-Z0-9¿¡"“'‘]/.test(s)) return { t: 'heading', text: s.replace(/:$/, '') , intro: /:$/.test(s) };
    return { t: 'para', text: s };
  }
  const titleCase = (s) => s === s.toUpperCase() && /[A-Z]/.test(s) ? s.toLowerCase().replace(/(^|[\s(“"-])([a-zà-ÿ])/g, (a, b, c) => b + c.toUpperCase()) : s;

  // all Bible references in a piece of text ("… as Romans 8:28 says …")
  function allRefs(text) {
    if (typeof Books === 'undefined') return [];
    const out = []; REF_RE.lastIndex = 0; let m;
    while ((m = REF_RE.exec(text))) {
      if (!m[3]) continue;
      const refStr = m[0].replace(/\s*\(?\b(KJV|NKJV|NIV|ESV|NLT|NASB|CSB|AMP|MSG|NRSV|RSV|ASV|WEB|MBB|ADB|ASND|RTPV|APSD|HIL|TAG)\b\)?\s*$/, '').trim();
      if (Books.parseReference(refStr)) out.push(refStr);
    }
    return out;
  }
  const uniq = (a) => [...new Set(a)];
  const isQuestion = (t) => /\?["”’)]?\s*$/.test(t) && wordsOf(t) >= 4;
  // "Hope for every season: Because God kept …" -> lead + text
  function splitLead(t) {
    const m = String(t).match(/^([^:.!?]{3,48}):\s+(.{12,})$/);
    if (m && wordsOf(m[1]) <= 6 && !/\d$/.test(m[1])) return { lead: m[1].trim(), text: m[2].trim() };
    return { lead: '', text: t };
  }

  // Turns pasted sermon text into organised slide plans: [{layout, ...}]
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
      const cs = b.map(l => classify(l));
      cs.forEach((c, k) => {
        if (c.maybeMain && !(cs[k - 1] && cs[k - 1].numbered) && !(cs[k + 1] && cs[k + 1].numbered) && (k === 0 || cs[k - 1].t === 'heading')) {
          const lm = c.text.match(/^([^:]{3,40}):\s*(.{3,})$/);
          cs[k] = { t: 'main', num: true, label: lm ? lm[1].trim() : '', text: (lm ? lm[2] : c.text).trim() };
        }
      });
      cs.forEach(c => {
        c.block = bi;
        if (c.t === 'para') para.push(c.text); else { flush(); items.push(c); }
      });
      flush();
    });

    const plans = [];
    let i = 0, sermonTitle = '', titleTexts = [];
    const points = [];          // main points, for the overview slide
    let cur = null;             // the point (or part) we are in: { kicker, title, refs, plans }
    let intro = [];             // paragraphs before the first point
    // Title: the first short line, with up to three short lines under it (preacher, date, text)
    if (items.length > 1 && ['heading', 'para', 'main'].includes(items[0].t) && wordsOf(items[0].text) <= 14 && !/[.!?]$/.test(items[0].text || '')) {
      const t = items[0]; i = 1;
      const sub = []; const titleVerses = [];
      while (i < items.length && sub.length < 3) {
        const x = items[i];
        if (x.block !== t.block && !(x.t === 'verse' && i === 1)) break;
        if (x.t === 'verse') { sub.push(x.ref.text); titleVerses.push(x); i++; continue; }
        if (x.t === 'refs') { sub.push(x.refs.join(' • ')); x.refs.forEach(r => { const f = findRef(r); if (f) titleVerses.push({ ref: f, text: '' }); }); i++; continue; }
        if (wordsOf(x.text) <= 12 && x.t !== 'bullet') { sub.push(x.text); i++; continue; }
        break;
      }
      sermonTitle = titleCase(t.label ? t.label + ': ' + t.text : t.text);
      plans.push({ layout: 'title', kicker: 'Sunday Message', title: sermonTitle, sub: sub.join('\n') });
      titleTexts = titleVerses;
    }
    const overviewAt = plans.length;
    let bigIdea = '', bigAt = -1;
    const here = () => cur || { kicker: intro.length || !points.length ? 'Introduction' : '', title: sermonTitle, refs: [] };
    const push = (p) => { plans.push(p); if (cur) cur.plans.push(p); };
    let qn = 0;
    for (; i < items.length; i++) {
      const it = items[i];
      const next = items[i + 1];
      if (it.t === 'main') {
        const n = points.length + 1;
        const named = it.label && !/^(point|part|step|punto|bahin)\b/i.test(it.label);
        const label = it.label ? titleCase(it.label) : (it.num ? 'Point ' + n : '');
        const title = titleCase(it.text || '') || label;
        cur = { kicker: named ? 'Point ' + n : (label || 'Point ' + n), name: named ? label : '', title, refs: [], plans: [] };
        cur.section = { layout: 'section', kicker: named ? `Point ${n} · ${label}` : cur.kicker, title };
        points.push(cur);
        plans.push(cur.section);
      } else if (it.t === 'big') {
        bigIdea = it.text;
        bigAt = plans.length;
        push({ layout: 'text', kicker: 'The Big Idea', title: sermonTitle || 'The Big Idea', text: it.text, big: true });
      } else if (it.t === 'refs') {
        if (cur) cur.refs.push(...it.refs);
        else it.refs.forEach(r => { const f = findRef(r); if (f) push({ layout: 'verse', kicker: 'Scripture', ref: f, text: '' }); });
      } else if (it.t === 'part') {
        cur = { kicker: it.text, title: sermonTitle || it.text, refs: [], plans: [], part: true };
        if (!next || ['heading', 'main', 'part'].includes(next.t)) push({ layout: 'statement', text: it.text });
      } else if (it.t === 'versus') {
        // "Manger vs. Cross": sentences about each side go in their own box
        const sents = [];
        while (items[i + 1] && items[i + 1].t === 'para') sents.push(...sentences(items[++i].text));
        const key = (x) => x.replace(/^(the|a|an|ang|si)\s+/i, '').split(/\s+/)[0].toLowerCase().replace(/[^a-zà-ÿ]/g, '');
        const ka = key(it.a), kb = key(it.b);
        const L = [], R = [], both = [];
        sents.forEach(t => { const lo = t.toLowerCase(), ha = ka && lo.includes(ka), hb = kb && lo.includes(kb); (ha && hb ? both : ha ? L : hb ? R : both).push(t); });
        const h = here();
        if (L.length && R.length) {
          const side = (lab, arr) => { const t = arr.join(' '); return wordsOf(t) <= 14 ? { label: lab, title: t, text: '' } : { label: lab, title: '', text: t }; };
          cur = { kicker: 'Compare', title: it.text, refs: [], plans: [], part: true };
          push({ layout: 'compare', kicker: 'Compare', title: it.text, left: side(titleCase(it.a), L), right: side(titleCase(it.b), R) });
          both.forEach(t => push(wordsOf(t) <= 22 ? { layout: 'statement', text: t } : { layout: 'text', kicker: 'Compare', title: it.text, text: t }));
        } else {
          chunkSentences(sents.join(' '), max).forEach(c => push({ layout: 'text', kicker: h.kicker, title: it.text, text: c }));
          if (!sents.length) push({ layout: 'statement', text: it.text });
        }
      } else if (it.t === 'heading') {
        const h = titleCase(it.text);
        if (!next || next.t === 'heading' || next.t === 'main') push({ layout: 'statement', text: h });
        else if (it.strong) {
          // a part like APPLICATION or CONCLUSION
          const caps = it.text === it.text.toUpperCase();
          cur = { kicker: caps ? h : '', title: caps ? (sermonTitle || h) : h, refs: [], plans: [] };
          plans.push({ layout: 'section', kicker: '', title: h });
        } else if (cur) cur = { ...cur, title: h, plans: cur.plans };
        else cur = { kicker: '', title: h, refs: [], plans: [] };
      } else if (it.t === 'bullet') {
        const list = [it.text];
        while (items[i + 1] && items[i + 1].t === 'bullet') list.push(items[++i].text);
        const h = here();
        if (list.every(isQuestion)) { list.forEach(q => push({ layout: 'question', kicker: 'Discussion & reflection', title: h.title || sermonTitle, label: 'Question ' + (++qn), text: q })); continue; }
        if (list.length === 1) { push(wordsOf(list[0]) <= 16 ? { layout: 'statement', text: list[0] } : { layout: 'text', kicker: h.kicker, title: h.title, text: list[0] }); continue; }
        const short = list.every(x => wordsOf(x) <= 8);
        if (short && list.length >= 2 && list.length <= 4) push({ layout: 'cards', kicker: h.kicker, title: h.title, cards: list.map((x, k) => ({ label: String(k + 1), title: x })) });
        else if (list.some(x => wordsOf(x) > max)) list.forEach(x => chunkSentences(x, max).forEach(c => push({ layout: 'text', kicker: h.kicker, title: h.title, text: c })));
        else evenGroups(list, maxPts, Math.round(max * 1.6)).forEach(g => push({ layout: 'list', kicker: h.kicker, title: h.title, items: g }));
      } else if (it.t === 'verse') {
        let text = it.text;
        if (!text && next && next.t === 'para' && /^["“]/.test(next.text)) { text = stripQuotes(next.text); i++; }
        if (cur) cur.refs.push(it.ref.refStr || it.ref.text);
        const h = here();
        push({ layout: 'verse', kicker: h.kicker && h.kicker !== 'Introduction' ? h.kicker : 'Scripture', ref: it.ref, text });
      } else if (it.t === 'quote') {
        push({ layout: 'quote', text: it.text, by: it.by });
      } else if (it.t === 'para') {
        if (cur) cur.refs.push(...allRefs(it.text));
        const h = here();
        if (!cur && points.length === 0) intro.push(it.text);
        const sents = sentences(it.text);
        // questions on their own become question slides
        if (sents.length && sents.every(isQuestion) && /question|reflect|discuss|tanong|pamangkot/i.test((h.kicker || '') + ' ' + (h.title || ''))) {
          sents.forEach(q => push({ layout: 'question', kicker: 'Discussion & reflection', title: h.title, label: 'Question ' + (++qn), text: q }));
          continue;
        }
        const { lead, text: body } = splitLead(it.text);
        const chunks = chunkSentences(body, max);
        chunks.forEach((c, k) => {
          if (wordsOf(c) <= 12 && chunks.length === 1 && !lead) push({ layout: 'statement', text: c });
          else push({ layout: 'text', kicker: h.kicker, title: h.title, text: c, lead: k === 0 ? lead : '' });
        });
      }
    }
    // supporting verses: under each point's big heading and on its first text slide
    points.forEach(pt => {
      const refs = uniq(pt.refs).slice(0, 4).join(' • ');
      if (!refs) return;
      pt.section.sub = refs;
      const first = pt.plans.find(p => p.layout === 'text');
      if (first) first.verses = refs;
      pt.cardText = refs;
    });
    // overview: the big idea and the main points side by side
    if (points.length >= 2) {
      const firstIntro = intro.length ? sentences(intro[0]) : [];
      let big = bigIdea && wordsOf(bigIdea) <= 34 ? bigIdea : '';
      if (bigIdea && !big) big = sentences(bigIdea).find(s => wordsOf(s) >= 6 && wordsOf(s) <= 32) || '';
      if (!big) big = firstIntro.find(s => wordsOf(s) >= 8 && wordsOf(s) <= 32) || '';
      if (big && big === bigIdea && bigAt >= 0) plans.splice(plans.findIndex(p => p.big), 1);
      const ov = points.length <= 4
        ? { layout: 'overview', kicker: 'Sermon overview', title: big ? 'Big Idea & Main Points' : 'Main Points', text: big, cards: points.map((p, k) => ({ label: p.name ? `${k + 1}. ${p.name}` : p.kicker && !/^point/i.test(p.kicker) ? `${k + 1}. ${p.kicker}` : `Point ${k + 1}`, title: p.title, text: p.cardText || '' })) }
        : { layout: 'list', kicker: 'Sermon overview', title: 'Main Points', items: points.map(p => p.title) };
      plans.splice(overviewAt, 0, ov);
    }
    // the sermon text(s) come right after the title and overview
    const tv = titleTexts.map(v => ({ layout: 'verse', kicker: 'Our text today', ref: v.ref, text: v.text }));
    plans.splice(points.length >= 2 ? overviewAt + 1 : overviewAt, 0, ...tv);
    plans.forEach(p => { delete p.big; });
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
      return groups.map(g => ({ text: g.map(v => v.text).join(' '), refLabel: p.label ? p.label(g) : p.refLabel }));
    }
    if (wordsOf(p.text) > lim) return chunkSentences(p.text, lim).map(t => ({ text: t, refLabel: p.refLabel }));
    return [{ text: p.text, refLabel: p.refLabel }];
  }

  // Plans -> slides. lookup(refObject) may fill in verse words from the Bible in the app.
  async function buildFromPlans(plans, designId, opts = {}) {
    const max = opts.maxWords || 28, maxPts = opts.maxPoints || 4;
    const out = [];
    const add = (layout, p) => { const s = makeSlide(layout, p, designId); s.plan = { layout, ...p, ref: undefined }; out.push(s); };
    for (const p0 of plans) {
      const p = { ...p0 };
      if (p.layout === 'verse') {
        let vp = { refLabel: p.ref ? (p.ref.text || p.ref) : '' , text: p.text };
        if (p.ref && p.ref.parsed && opts.lookup && !p.text) {
          try { const r = await opts.lookup(p.ref); if (r) vp = { ...vp, text: r.text, verses: r.verses, label: r.label, refLabel: r.refLabel || vp.refLabel }; } catch {}
        }
        if (!vp.text) { add('verse', { kicker: p.kicker, title: vp.refLabel, ref: '', text: '' }); out[out.length - 1].els.find(e => e.role === 'inkQuote').html = '<div>' + esc(vp.refLabel) + '</div>'; continue; }
        const parts = splitVerse(vp, max);
        parts.forEach(s => add('verse', { kicker: p.kicker, title: s.refLabel.replace(/\s*\([A-Z0-9]+\)$/, ''), ref: s.refLabel, text: s.text }));
        continue;
      }
      if ((p.layout === 'text' || p.layout === 'content' || p.layout === 'statement' || p.layout === 'question') && wordsOf(p.text) > max * 1.3) {
        chunkSentences(p.text, max).forEach((c, k) => add(p.layout === 'content' ? 'text' : p.layout, { ...p, text: c, lead: k ? '' : p.lead, verses: k ? '' : p.verses }));
        continue;
      }
      if ((p.layout === 'list' || p.layout === 'points') && (p.items || p.points || []).length > maxPts + 1) {
        evenGroups(p.items || p.points, maxPts, Math.round(max * 1.6)).forEach(g => add('list', { ...p, items: g }));
        continue;
      }
      if ((p.layout === 'cards' || p.layout === 'overview') && (p.cards || []).length > 4) {
        add('list', { kicker: p.kicker, title: p.title, items: p.cards.map(c => c.title) });
        continue;
      }
      add(LAYOUTS[p.layout] ? p.layout : 'text', p);
    }
    return out;
  }

  // ---------------------------------------------------------------- AI help
  function aiMessages(text, opts = {}) {
    const max = opts.maxWords || 28;
    const sys = `You are a presentation designer for a church. You turn a pastor's sermon into well-organised, beautiful projector slides, like a skilled designer would: clear structure, a title band on every slide, and the words sitting in neat boxes. The congregation must read every slide easily from the back of the church.

Reply with JSON only (no markdown, no comments) in this shape: {"slides":[ ... ]}
Every slide has "layout" plus the fields of that layout. "kicker" is a small label above the title (2-4 words, e.g. "POINT 2", "SERMON OVERVIEW", "SCRIPTURE", "APPLICATION"). "title" is the slide heading (at most 8 words).
Layouts:
- {"layout":"title","kicker":"...","title":"sermon title","sub":"preacher, date, main text"}
- {"layout":"overview","kicker":"Sermon Overview","title":"Big Idea & Main Truth","text":"the big idea in one sentence (max 30 words)","cards":[{"label":"1. Before the birth","title":"God Planned the Rescue","text":"Isaiah 7:14 • Gen. 3:15"}, ... 2 to 4 cards]}
- {"layout":"section","kicker":"Point 1","title":"the point","sub":"supporting verse references"}  (a big divider slide for each main point)
- {"layout":"cards","kicker":"...","title":"...","cards":[{"label":"short label","title":"3-7 words","text":"optional short line or verse references"}, ... 2 to 4]}  (ideas side by side)
- {"layout":"list","kicker":"...","title":"...","items":["...", ...]}  (2 to 5 numbered steps or points, each max 15 words)
- {"layout":"text","kicker":"...","title":"...","verses":"optional supporting references, e.g. Isaiah 53:5 • Luke 23:34","lead":"optional 2-5 word lead phrase","text":"max ${max} words"}
- {"layout":"verse","kicker":"Scripture","ref":"John 3:16","text":"verse words, or \\"\\" to let the app fill them in"}
- {"layout":"question","kicker":"Discussion & Devotional","title":"...","label":"Question 1","text":"one question"}
- {"layout":"compare","kicker":"...","title":"...","left":{"label":"Before","title":"...","text":"..."},"right":{"label":"After","title":"...","text":"..."}}
- {"layout":"quote","text":"...","by":"who said it"}
- {"layout":"statement","text":"one short, strong sentence"}

How to design the deck:
- Follow the order of the sermon and cover all of it.
- Start with "title", then an "overview" with the big idea and the main points as cards.
- Give each main point a "section" slide, then explain it with a mix of layouts: use "cards" when there are 2-4 parallel ideas, "list" for steps or several points, "compare" for contrasts (before/after, law/grace), "verse" for Bible passages, "text" (with a "lead" and "verses" when it fits) for explanations, "statement" for a strong one-liner, "quote" for quotations. Do not use the same layout many times in a row when another layout fits better.
- End with application or response slides, and "question" slides (one question each) if the sermon has questions for reflection.
- At most ${max} words on a "text" or "verse" slide; card titles 3-7 words. Use more slides rather than crowding one.
- Split only between sentences. Never cut a sentence in the middle of a thought.
- You may write short titles, kickers, labels and card titles that summarise the pastor's ideas. ${opts.shorten ? 'You may also shorten long paragraphs into their key sentences, using the pastor\'s own words. Do not add new ideas.' : 'For the main "text" of slides, keep the pastor\'s own words; do not reword or add ideas.'}
- Bible words: copy them exactly from the sermon if they are there. If only a reference is given, use "text":"" and the app fills in the words. Never write verse words from memory.
- Make every slide feel full and finished, like the pastor's own slides: every card gets a label, a title AND a text line (a short explanation or its verse references); a "section" slide gets its verse references in "sub"; a "text" slide gets a "lead" and its "verses" when the sermon gives any. Never leave a box with only one or two words.
- Keep the language of the sermon (English, Tagalog/Filipino, Hiligaynon or mixed).
- Your whole answer must be one JSON object that starts with {"slides":[ and nothing else.`;
    const msgs = [{ role: 'system', content: sys }];
    const prefs = String(opts.prefs || '').trim();
    let user = 'Sermon:\n\n' + text;
    if (prefs) user = 'My wishes for these slides (follow them as long as the JSON shape above is kept):\n' + prefs + '\n\n' + user;
    msgs.push({ role: 'user', content: user });
    return msgs;
  }
  // An answer that was cut off (the AI ran out of room) still has good slides at the start:
  // keep every slide object that was finished and close the brackets.
  function repairJson(s) {
    const start = s.search(/[[{]/); if (start < 0) return null;
    const stack = []; let inStr = false, esc = false, lastGood = -1, goodStack = null;
    for (let i = start; i < s.length; i++) {
      const ch = s[i];
      if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') inStr = true;
      else if (ch === '{' || ch === '[') stack.push(ch);
      else if (ch === '}' || ch === ']') {
        stack.pop();
        // a slide just ended: we are back inside the slides array
        if (ch === '}' && stack.length && stack[stack.length - 1] === '[') { lastGood = i; goodStack = stack.slice(); }
      }
    }
    if (lastGood < 0) return null;
    const close = goodStack.reverse().map(c => (c === '{' ? '}' : ']')).join('');
    try { return JSON.parse(s.slice(start, lastGood + 1) + close); } catch { return null; }
  }
  function aiList(j) {
    if (!j) return null;
    if (Array.isArray(j)) return j;
    for (const k of ['slides', 'deck', 'presentation', 'data', 'result']) {
      const v = j[k];
      if (Array.isArray(v)) return v;
      if (v && typeof v === 'object') { const w = aiList(v); if (w) return w; }
    }
    return null;
  }
  function parseAi(reply) {
    let s = String(reply || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    const a = s.indexOf('{'), b = s.lastIndexOf('}');
    const a2 = s.indexOf('['), b2 = s.lastIndexOf(']');
    let j = null;
    try { j = JSON.parse(s.slice(a, b + 1)); } catch { try { j = JSON.parse(s.slice(a2, b2 + 1)); } catch {} }
    if (!aiList(j)) j = repairJson(s);
    let list = aiList(j);
    if (!Array.isArray(list) || !list.length) return null;
    list = list.map(x => (x && typeof x === 'object' && !x.layout && (x.type || x.kind) ? { ...x, layout: x.type || x.kind } : x));
    const ok = Object.keys(LAYOUTS).filter(k => k !== 'blank');
    const str = (v) => (v == null ? '' : Array.isArray(v) ? v.join(' • ') : String(v)).trim();
    const cardOf = (c) => (c && typeof c === 'object' ? { label: str(c.label || c.kicker), title: str(c.title || c.heading), text: str(c.text || c.verses || c.body) } : { label: '', title: str(c), text: '' });
    return list.filter(x => x && typeof x === 'object').map(x => {
      const lname = String(x.layout || '').toLowerCase().trim();
      const layout = ok.includes(lname) ? lname : ({ content: 'text', points: 'list', bullets: 'list', scripture: 'verse', bible: 'verse', divider: 'section', heading: 'section', boxes: 'cards', grid: 'cards', contrast: 'compare', versus: 'compare' }[lname] || 'text');
      const p = { layout, kicker: str(x.kicker), title: str(x.title || x.header), sub: str(x.sub), label: str(x.label), text: str(x.text || x.bigIdea), lead: str(x.lead), verses: str(x.verses), by: str(x.by) };
      if (!p.kicker && x.label && layout !== 'question') p.kicker = str(x.label);
      p.items = Array.isArray(x.items) ? x.items.map(str).filter(Boolean) : Array.isArray(x.points) ? x.points.map(str).filter(Boolean) : [];
      p.cards = Array.isArray(x.cards) ? x.cards.map(cardOf).filter(c => c.title || c.text) : [];
      if (x.left || x.right) { p.left = cardOf(x.left || {}); p.right = cardOf(x.right || {}); }
      if (layout === 'verse') { const refText = str(x.ref); const found = refText && findRef(refText); p.ref = found || { text: refText }; }
      if (layout === 'list' && !p.items.length && p.text) p.items = p.text.split('\n').filter(Boolean);
      if (layout === 'cards' && !p.cards.length && p.items.length) p.cards = p.items.map((t, k) => ({ label: String(k + 1), title: t, text: '' }));
      if (layout === 'section' && !p.title) p.title = p.kicker;
      return p;
    }).filter(p => p.title || p.text || p.items.length || p.cards.length || (p.ref && p.ref.text) || p.left);
  }

  root.Sermon = { DESIGNS, designById, applyDesign, roleStyle, LAYOUTS, LAYOUT_NAMES, makeSlide, planSermon, buildFromPlans, aiMessages, parseAi, sentences, chunkSentences, uid, wordsOf };
})(typeof window !== 'undefined' ? window : globalThis);
