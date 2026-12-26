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
    { ...LIGHT, id: 'blush', name: 'Soft Pink & Rose (light)', page: '#fffafb', band: '#b85c7e', accent: '#f4bfd0', accentInk: '#ad4870', bar: '#e48fab', soft: '#fdebf1', cardLine: '#f3d4de', ink: '#3b2a33', cardDarkBody: '#fde9f0', bandSub: '#f9dde7' },
    { ...LIGHT, id: 'blush-soft', name: 'Soft Pink, airy (white, no bands)', style: 'minimal', lightCards: true, page: '#ffffff', band: '#c46b8c', accent: '#e9a2b8', accentInk: '#ad4870', bar: '#eeb3c5', soft: '#fdeef3', cardLine: '#f5d6e0', ink: '#3b2a33', cardDarkBody: '#3b2a33', bandSub: '#ad4870' },
    { ...LIGHT, id: 'clean', name: 'Clean White, airy (no bands)', style: 'minimal', lightCards: true, page: '#ffffff', band: '#2b2f3a', accent: '#d9a441', accentInk: '#8a6420', bar: '#e2b765', soft: '#f7f1e6', cardLine: '#eadfca', ink: '#22252d', title: 'Segoe UI Semibold', body: 'Segoe UI' },
    { ...LIGHT, id: 'sage', name: 'Sage Side Panel (light)', style: 'side', page: '#f7f8f3', band: '#5f7a63', accent: '#ecd29c', accentInk: '#4b6a50', bar: '#8aa58e', soft: '#e7eee4', cardLine: '#d5dfd1', ink: '#263027', title: 'Constantia', body: 'Calibri' },
    { ...LIGHT, id: 'sunrise', name: 'Warm Sunrise, centred (light)', style: 'centered', page: '#fffaf3', band: '#c8643b', accent: '#f2c27b', accentInk: '#b0532d', bar: '#e89a62', soft: '#fdeedd', cardLine: '#f1dcc4', ink: '#33261f', title: 'Georgia', body: 'Candara' },
    { id: 'midnight', name: 'Midnight Gold (dark)', bg: { background: 'midnight' }, page: '#0b1a33', band: 'rgba(0,0,0,0.45)', bandText: '#ffffff', accent: '#ffd479', accentInk: '#ffd479', bar: '#ffd479', ink: '#ffffff', card: 'rgba(255,255,255,0.08)', cardLine: 'rgba(255,255,255,0.18)', soft: 'rgba(255,212,121,0.14)', cardDarkBody: '#e6e6e6', bandSub: '#d8d8d8', title: 'Georgia', body: 'Segoe UI', shadow: true, cardShadow: false },
    { id: 'aurora', name: 'Aurora Blue (dark, moving)', bg: { background: 'aurora-blue', bgDim: 0.3 }, page: '#050b1f', band: 'rgba(0,0,0,0.45)', bandText: '#ffffff', accent: '#8fd8ff', accentInk: '#8fd8ff', bar: '#8fd8ff', ink: '#ffffff', card: 'rgba(0,0,0,0.35)', cardLine: 'rgba(255,255,255,0.18)', soft: 'rgba(143,216,255,0.14)', cardDarkBody: '#e6e6e6', bandSub: '#d8d8d8', title: 'Segoe UI Semibold', body: 'Segoe UI', shadow: true, cardShadow: false },
    { id: 'royal', name: 'Royal Purple (dark)', bg: { background: 'royal' }, page: '#2e1350', band: 'rgba(0,0,0,0.4)', bandText: '#ffffff', accent: '#e4c6ff', accentInk: '#e4c6ff', bar: '#e4c6ff', ink: '#ffffff', card: 'rgba(255,255,255,0.08)', cardLine: 'rgba(255,255,255,0.18)', soft: 'rgba(228,198,255,0.14)', cardDarkBody: '#e6e6e6', bandSub: '#d8d8d8', title: 'Georgia', body: 'Segoe UI', shadow: true, cardShadow: false },
  ];
  // decks made with version 1.9 used these names
  const OLD = { cross: 'midnight', sunset: 'crimson', charcoal: 'midnight', white: 'blue', parchment: 'navy' };
  const designById = (id) => (id && typeof id === 'object' ? id : DESIGNS.find(d => d.id === (OLD[id] || id))) || DESIGNS[0];
  // a design the AI made from the user's wishes (kept in the deck file so it opens the same next time)
  function addDesign(d) { if (!d || !d.id) return; const i = DESIGNS.findIndex(x => x.id === d.id); if (i >= 0) DESIGNS[i] = d; else DESIGNS.push(d); }
  const STYLES = ['band', 'minimal', 'centered', 'side'];
  // fonts every Windows PC has
  const FONTS = ['Georgia', 'Calibri', 'Cambria', 'Candara', 'Constantia', 'Corbel', 'Segoe UI', 'Segoe UI Semibold', 'Segoe UI Light', 'Palatino Linotype', 'Book Antiqua', 'Garamond', 'Trebuchet MS', 'Verdana', 'Arial', 'Tahoma', 'Century Gothic', 'Times New Roman'];
  function hexOf(v) {
    let m = String(v || '').trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i); if (!m) return null;
    let h = m[1]; if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return '#' + h.toLowerCase();
  }
  function lum(hex) { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  function mix(a, b, t) { const p = (h, i) => parseInt(h.slice(i, i + 2), 16); return '#' + [1, 3, 5].map(i => Math.round(p(a, i) * (1 - t) + p(b, i) * t).toString(16).padStart(2, '0')).join(''); }
  // darken (or lighten) a colour until it reads well on a background
  function readable(c, bg, need) { let x = c; for (let k = 0; k < 12 && contrast(x, bg) < need; k++) x = mix(x, lum(bg) > 0.4 ? '#000000' : '#ffffff', 0.18); return x; }
  function fontOf(f, dflt) { const n = String(f || '').trim().toLowerCase(); return FONTS.find(x => x.toLowerCase() === n) || FONTS.find(x => n && x.toLowerCase().startsWith(n)) || dflt; }
  // The quick way (and the AI when it gives no colours) picks a ready design from words in the wishes
  function guessDesign(text, dflt) {
    const t = String(text || '').toLowerCase();
    const airy = /minimal|airy|white space|whitespace|simple|clean|no band|soft/.test(t);
    if (/pink|rose|blush|peach/.test(t)) return airy ? 'blush-soft' : 'blush';
    if (/purple|plum|violet|lavender/.test(t)) return /dark/.test(t) ? 'royal' : 'plum';
    if (/sage|olive|green|forest/.test(t)) return /side/.test(t) || /sage/.test(t) ? 'sage' : 'forest';
    if (/crimson|maroon|red|burgundy/.test(t)) return 'crimson';
    if (/orange|sunrise|sunset|warm/.test(t) && !/navy/.test(t)) return 'sunrise';
    if (/teal|turquoise|slate/.test(t)) return 'teal';
    if (/navy/.test(t)) return 'navy';
    if (/blue/.test(t)) return /dark/.test(t) ? 'aurora' : 'blue';
    if (/dark|black|night/.test(t)) return 'midnight';
    if (airy || /white/.test(t)) return 'clean';
    return dflt || 'navy';
  }
  // Turn the AI's colour ideas into a safe, readable design
  function makeDesign(a, baseId) {
    const B = designById(baseId);
    if (!a || typeof a !== 'object') return null;
    const g = (k, d) => hexOf(a[k]) || d;
    const page = g('page', g('background', B.page && B.page.startsWith('#') ? B.page : '#ffffff'));
    const light = lum(page) > 0.4;
    const ink = readable(g('ink', g('text', light ? '#22252d' : '#ffffff')), page, 7);
    let card = g('card', light ? '#ffffff' : mix(page, '#ffffff', 0.08));
    if (contrast(ink, card) < 6) card = light ? '#ffffff' : mix(page, '#000000', 0.3);
    const band = g('band', g('main', g('primary', B.band && B.band.startsWith('#') ? B.band : '#2b2f3a')));
    const bandText = contrast('#ffffff', band) >= 3.2 ? '#ffffff' : readable(ink, band, 5);
    const accent = g('accent', B.accent && B.accent.startsWith('#') ? B.accent : '#d9a441');
    const accentInk = readable(g('accentInk', g('accentText', accent)), card, 3.6);
    const style = STYLES.includes(String(a.style || '').toLowerCase()) ? String(a.style).toLowerCase() : (B.style || 'band');
    const lightCards = a.lightCards != null ? !!a.lightCards : style !== 'band' || !!B.lightCards;
    const soft = g('soft', mix(accent, light ? '#ffffff' : page, 0.82));
    const name = String(a.name || 'Your design').replace(/[<>]/g, '').slice(0, 40);
    let hsh = 0; for (const ch of JSON.stringify([page, band, accent, ink, style, a.title, a.body, name])) hsh = (hsh * 31 + ch.charCodeAt(0)) >>> 0;
    return {
      id: 'ai-' + hsh.toString(36), custom: true, name: '✨ ' + name, style, lightCards, page, band, bandText, accent, accentInk,
      bar: g('bar', accent), ink, card, cardLine: mix(card, accentInk, 0.22), soft,
      cardDarkBody: lightCards ? ink : (bandText === '#ffffff' ? '#f3eef0' : ink), bandSub: bandText === '#ffffff' ? mix(band, '#ffffff', 0.8) : accentInk,
      title: fontOf(a.titleFont || a.title, B.title || 'Georgia'), body: fontOf(a.bodyFont || a.body, B.body || 'Calibri'),
      shadow: !light, cardShadow: light && a.shadows !== false,
    };
  }

  // Styles each role gets from a design
  function roleStyle(role, D) {
    const tx = { shadow: !!D.shadow };
    // accent words on the band must still be readable (soft colours can be too pale)
    const hex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
    const onBand = hex(D.accent) && hex(D.band) && contrast(D.accent, D.band) < 2.2 ? (D.bandText || '#ffffff') : D.accent;
    switch (role) {
      // shapes
      case 'band': return { fill: D.band, stroke: '', strokeW: 0 };
      case 'bandline': case 'line': return { fill: D.accent };
      case 'card': return { fill: D.card, stroke: D.cardLine, strokeW: 2, shadow: !!D.cardShadow };
      case 'cardDark': return D.lightCards ? { fill: D.soft, stroke: D.cardLine, strokeW: 2, shadow: false } : { fill: D.band, stroke: '', strokeW: 0, shadow: !!D.cardShadow };
      case 'blob': return { fill: D.soft, stroke: '', strokeW: 0, shadow: false };
      case 'ring': return { fill: 'rgba(0,0,0,0)', stroke: D.accent, strokeW: 6, shadow: false };
      case 'bar': return { fill: D.bar || D.accent };
      case 'soft': return { fill: D.soft, stroke: D.accent, strokeW: 2, shadow: false };
      // text on the band or on dark boxes
      case 'kicker': return { ...tx, font: D.body, color: onBand, bold: true };
      case 'btitle': return { ...tx, font: D.title, color: D.bandText, bold: true };
      case 'bandsub': return { ...tx, font: D.body, color: D.bandSub, bold: false, italic: true };
      case 'clabel': return { ...tx, font: D.body, color: D.lightCards ? D.accentInk : onBand, bold: true };
      case 'ctitle': return { ...tx, font: D.title, color: D.lightCards ? D.ink : D.bandText, bold: true };
      case 'cbody': return { ...tx, font: D.body, color: D.lightCards ? D.ink : D.cardDarkBody, bold: false };
      case 'numtxt': return { ...tx, font: D.title, color: D.lightCards ? D.accentInk : onBand, bold: true };
      // title words straight on the page (designs without a title band)
      case 'pkicker': return { ...tx, font: D.body, color: D.accentInk, bold: true };
      case 'ptitle': return { ...tx, font: D.title, color: D.ink, bold: true };
      case 'psub': return { ...tx, font: D.body, color: D.accentInk, bold: false, italic: true };
      case 'ihuge': return { ...tx, font: D.title, color: D.accentInk, bold: true };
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
  // the biggest size at which the longest word still fits on one line of a box this wide
  function wordFit(t, w) { return Math.max(44, Math.floor(w / (0.68 * Math.max(1, ...String(t || '').split(/[\s-]+/).map(x => x.length))))); }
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
    ].map(e => ({ ...e, hdr: true }));
  }
  // the same heading for the other looks
  function headerFor(st, p) {
    const k = p.kicker || p.label || '', c = st === 'centered';
    if (st === 'side') return [
      R('band', 0, 0, 600, 1080), R('bandline', 600, 0, 10, 1080),
      ...(k ? [T('kicker', 70, 250, 460, 110, lines(up(k)), { size: 40, valign: 'bottom', lh: 1.15, ls: 2 })] : []),
      R('bandline', 70, 380, 110, 6),
      T('btitle', 70, 410, 460, 470, lines(p.title || ''), { size: Math.min(76, wordFit(p.title, 460)), valign: 'top', lh: 1.1 }),
    ];
    return [
      ...(k ? [T('pkicker', 140, 52, 1640, 56, lines(up(k)), { size: 38, valign: 'bottom', lh: 1.1, ls: 3, align: c ? 'center' : 'left' })] : []),
      T('ptitle', 140, k ? 108 : 60, 1640, k ? 104 : 150, lines(p.title || ''), { size: 74, lh: 1.05, align: c ? 'center' : 'left' }),
      R('bandline', c ? 890 : 140, 222, 140, 6),
    ];
  }
  // moves a layout made for the full width into the right-hand part of the slide (side panel look)
  function intoSide(els) {
    const X0 = 110, Y0 = 240, sx = (1850 - 670) / 1700, sy = (1000 - 80) / 800, fs = 0.8;
    return els.map(e => {
      const n = { ...e, x: Math.round(670 + (e.x - X0) * sx), y: Math.round(80 + (e.y - Y0) * sy), w: Math.round(e.w * sx), h: Math.round(e.h * sy) };
      if (e.type === 'text' && e.size) n.size = Math.round(e.size * fs);
      if (e.type === 'shape' && e.shape === 'ellipse') { const d = Math.min(n.w, n.h); n.x += Math.round((n.w - d) / 2); n.y += Math.round((n.h - d) / 2); n.w = n.h = d; }
      return n;
    });
  }
  // light box with a coloured bar on the left
  const card = (x, y, w, h, bar = true) => [RR('card', x, y, w, h), ...(bar ? [R('bar', x, y, 18, h)] : [])];

  const LAYOUTS = {
    title: (p) => p._st === 'side' ? [
      R('band', 0, 0, 1080, 1080), R('bandline', 1080, 0, 14, 1080),
      ...(p.kicker ? [T('kicker', 120, 230, 860, 70, lines(up(p.kicker)), { size: 44, valign: 'bottom', ls: 3 })] : []),
      T('btitle', 120, 320, 860, 470, lines(p.title || 'Sermon Title'), { size: 116, lh: 1.05, valign: 'top' }),
      R('bandline', 1180, 330, 120, 8),
      T('ink', 1180, 370, 640, 420, lines(p.sub || ''), { size: 54, valign: 'top' }),
    ] : p._st === 'minimal' || p._st === 'centered' ? [
      RR('blob', 1420, -260, 760, 760, { shape: 'ellipse' }), RR('blob', -240, 760, 560, 560, { shape: 'ellipse' }),
      ...(p.kicker ? [T('pkicker', 200, 240, 1520, 70, lines(up(p.kicker)), { size: 44, align: 'center', valign: 'bottom', ls: 5 })] : []),
      T('ptitle', 200, 320, 1520, 340, lines(p.title || 'Sermon Title'), { size: 124, lh: 1.05, align: 'center' }),
      R('bandline', 860, 690, 200, 8),
      T('psub', 200, 730, 1520, 220, lines(p.sub || ''), { size: 52, align: 'center', valign: 'top' }),
    ] : [
      R('band', 0, 0, 1920, 640),
      R('bandline', 0, 640, 1920, 10),
      ...(p.kicker ? [T('kicker', 150, 170, 1620, 70, lines(up(p.kicker)), { size: 44, valign: 'bottom' })] : []),
      T('btitle', 150, 250, 1620, 330, lines(p.title || 'Sermon Title'), { size: 124, lh: 1.05, valign: 'top' }),
      T('ink', 150, 700, 1620, 300, lines(p.sub || ''), { size: 54, valign: 'top' }),
    ],
    section: (p) => p._st === 'side' ? [
      R('band', 0, 0, 760, 1080), R('bandline', 760, 0, 12, 1080),
      T('kicker', 80, 300, 600, 480, lines(up(p.kicker || '')), { size: 72, align: 'center', lh: 1.15, ls: 3 }),
      T('ptitle', 860, 260, 960, 400, lines(p.title || ''), { size: 104, lh: 1.08 }),
      R('bandline', 860, 690, 160, 8),
      ...(p.sub ? [T('psub', 860, 730, 960, 160, lines(p.sub), { size: 46, valign: 'top' })] : []),
    ] : p._st === 'minimal' || p._st === 'centered' ? [
      RR('blob', 1380, 600, 700, 700, { shape: 'ellipse' }), RR('ring', -180, -180, 520, 520, { shape: 'ellipse' }),
      ...(p.kicker ? [T('pkicker', 160, 250, 1600, 80, lines(up(p.kicker)), { size: 54, align: 'center', valign: 'bottom', ls: 5 })] : []),
      T('ptitle', 160, 340, 1600, 300, lines(p.title || ''), { size: 116, align: 'center', lh: 1.08 }),
      R('bandline', 860, 670, 200, 8),
      ...(p.sub ? [T('psub', 160, 710, 1600, 140, lines(p.sub), { size: 46, align: 'center', valign: 'top' })] : []),
    ] : [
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
      // three boxes beside a side panel are too narrow for big words: a list reads better
      if (p._st === 'side' && n === 3 && !cards.some(c => c.text)) return LAYOUTS.list({ ...p, items: cards.map(c => c.title) });
      const out = header(p);
      const grid = n === 4;
      cards.forEach((c, i) => {
        const cols = grid ? 2 : n, gap = 40, w = (1640 - gap * (cols - 1)) / cols;
        const h = grid ? 365 : 750, x = 140 + (i % cols) * (w + gap), y = 260 + (grid ? Math.floor(i / 2) * (h + 30) : 0);
        const hasText = !!c.text;
        out.push(RR('cardDark', x, y, w, h, { radius: 12 }),
          T('clabel', x + 36, y + 26, w - 72, 56, lines(up(c.label || `${i + 1}`)), { size: 38, valign: 'top', lh: 1.1 }),
          T('ctitle', x + 36, y + 90, w - 72, hasText ? (grid ? 120 : 250) : h - 130, lines(c.title || ''), { size: Math.min(hasText ? (grid ? 56 : 66) : grid ? 72 : 88, ...cards.map(x => wordFit(x.title, (w - 72) * (p._st === 'side' ? 0.86 : 1)))), valign: hasText ? 'top' : 'middle', lh: 1.15 }),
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
          T('numtxt', 140, y, 140, rh, lines(String(i + 1 + (p.start || 0))), { size: Math.min(72, rh * 0.5), align: 'center' }),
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
    // numbered steps on a line with circles
    steps: (p) => {
      const items = (p.items || []).slice(0, 5), n = Math.max(1, items.length), w = 1640 / n, out = header(p);
      out.push(R('bandline', 140 + w / 2, 497, 1640 - w, 6));
      items.forEach((t, i) => {
        const cx = 140 + w * i + w / 2;
        out.push(RR('cardDark', cx - 85, 415, 170, 170, { shape: 'ellipse' }),
          T('numtxt', cx - 85, 415, 170, 170, lines(String(i + 1)), { size: 80, align: 'center' }),
          T('ink', cx - w / 2 + 20, 620, w - 40, 380, lines(t), { size: Math.min(64, inkSize(wordsOf(t))), align: 'center', valign: 'top' }));
      });
      return out;
    },
    // one big word or short phrase, with a line under it
    bigword: (p) => [
      RR('blob', 660, 90, 600, 600, { shape: 'ellipse' }),
      ...(p.kicker ? [T('pkicker', 160, 120, 1600, 70, lines(up(p.kicker)), { size: 44, align: 'center', valign: 'bottom', ls: 5 })] : []),
      T('ihuge', 100, 200, 1720, 400, lines(p.title || p.word || ''), { size: wordsOf(p.title) <= 1 ? 240 : wordsOf(p.title) <= 3 ? 170 : 130, align: 'center', lh: 1.02 }),
      R('bandline', 860, 640, 200, 8),
      T('ink', 240, 690, 1440, 300, lines(p.text || ''), { size: Math.min(72, inkSize(wordsOf(p.text))), align: 'center', valign: 'top' }),
    ],
    blank: () => [],
  };
  // older names
  LAYOUTS.content = (p, D) => LAYOUTS.text({ kicker: p.kicker || '', title: p.header || p.title || '', text: p.text, lead: p.lead, verses: p.verses }, D);
  LAYOUTS.points = (p) => LAYOUTS.list({ kicker: p.kicker || '', title: p.header || p.title || '', items: p.points || p.items || [] });
  const LAYOUT_NAMES = { title: 'Title', section: 'Big heading (main point)', overview: 'Big idea + idea boxes', cards: 'Idea boxes', list: 'Numbered list', text: 'Heading + text in a box', verse: 'Bible verse', question: 'Question', compare: 'Two sides (compare)', quote: 'Quote', statement: 'Big statement', steps: 'Steps in a row', bigword: 'One big word', blank: 'Blank' };
  // ---------------------------------------------------------------- slides with a picture
  // place: 'right' = full-height picture on the right, 'frame' = framed picture on the right under the title,
  //        'wide' = wide, short picture across the top, 'strip' = wide, short picture under the title.
  // The picture always fills its box by cropping (never stretched).
  const PIC_PLACES = { right: 'Picture on the right (full height)', frame: 'Picture on the right (in a frame)', wide: 'Wide picture across the top', strip: 'Wide picture under the title' };
  const PIC_LAYOUTS = ['title', 'section', 'text', 'content', 'verse', 'list', 'points', 'question', 'quote', 'statement', 'bigword'];
  function picEl(pic, src, x, y, w, h, extra) {
    const pos = pic.pos || (root.Pictures && root.Pictures.posFor(src, w, h));     // keep the main thing of the picture in view
    return { id: uid(), type: 'image', role: 'pic', src, x, y, w, h, fit: 'cover', radius: 0, ...(pos ? { pos: pos.slice() } : {}), ...extra };
  }
  const unquote = (t) => String(t || '').replace(/^["“]|["”]$/g, '');
  // the words of a slide inside a given area
  function picBody(layout, p, D, x, y, w, h) {
    const scale = Math.min(1, Math.sqrt((w * h) / (1520 * 600))), sz = (n, max = 80) => Math.max(44, Math.round(Math.min(max, inkSize(n)) * scale));
    if (layout === 'list' || layout === 'points') {
      const items = (p.items || p.points || []).slice(0, 5), n = Math.max(1, items.length), gap = 22;
      const two = h < 500 && n > 2, cols = two ? 2 : 1, rows = Math.ceil(n / cols), cw = (w - 30 * (cols - 1)) / cols, rh = Math.min(210, (h - gap * (rows - 1)) / rows);
      return items.flatMap((t, i) => {
        const cx = x + (i % cols) * (cw + 30), cy = y + Math.floor(i / cols) * (rh + gap);
        return [RR('card', cx, cy, cw, rh, { radius: 12 }), RR('cardDark', cx, cy, 110, rh, { radius: 12 }),
          T('numtxt', cx, cy, 110, rh, lines(String(i + 1 + (p.start || 0))), { size: Math.min(64, rh * 0.5), align: 'center' }),
          T('ink', cx + 136, cy + 8, cw - 160, rh - 16, lines(t), { size: Math.min(56, rh * 0.36) })];
      });
    }
    if (layout === 'verse' || layout === 'quote') {
      const ref = layout === 'verse' ? (p.ref || '') : (p.by ? '— ' + p.by : '');
      const rh = ref ? 70 : 0;
      return [...card(x, y, w, h), T('inkQuote', x + 56, y + 24, w - 96, h - 48 - rh, lines(p.text ? '“' + unquote(p.text) + '”' : 'Type the verse here'), { size: sz(wordsOf(p.text), 72), lh: 1.3 }),
        ...(ref ? [T('cref', x + 56, y + h - rh - 18, w - 96, rh, lines(ref), { size: 42, align: 'right' })] : [])];
    }
    if (layout === 'question') {
      return [RR('card', x, y, w, h, { radius: 16 }), RR('cardDark', x, y, w, 90, { radius: 16 }),
        T('clabel', x + 40, y, w - 80, 90, lines(up(p.label || 'Question')), { size: 40 }),
        T('ink', x + 40, y + 104, w - 80, h - 124, lines(p.text || ''), { size: sz(wordsOf(p.text), 76), lh: 1.28 })];
    }
    const out = []; let top = y;
    if (p.verses) {
      out.push(RR('soft', x, y, w, 84, { radius: 8 }), T('softtxt', x + 34, y, w - 68, 84, `<div><span data-lead="1" style="color:${D.accentInk};font-weight:700">Supporting Verses:</span> <i>${esc(p.verses)}</i></div>`, { size: 40 }));
      top = y + 108;
    }
    const bh = y + h - top;
    out.push(...card(x, top, w, bh), T('ink', x + 56, top + 22, w - 96, bh - 44, leadHtml(p.lead, p.text, D), { size: sz(wordsOf(p.text) + wordsOf(p.lead)), lh: 1.28 }));
    return out;
  }
  function picSlide(layout, p, D, st) {
    const P = (...a) => picEl(p.pic, ...a);
    const src = p.pic.src, place = PIC_PLACES[p.pic.place] ? p.pic.place : 'right', side = place === 'right' || place === 'frame';
    const band = st === 'band' || st === 'side', al = st === 'centered' ? 'center' : 'left';
    // big slides: the sermon title, a main point, a strong sentence, one big word
    if (['title', 'section', 'statement', 'bigword'].includes(layout)) {
      const kicker = p.kicker || '', big = layout === 'statement' ? (p.text || '') : (p.title || p.word || (layout === 'title' ? 'Sermon Title' : ''));
      const sub = layout === 'statement' ? '' : layout === 'bigword' ? (p.text || '') : (p.sub || '');
      const n = wordsOf(big), ls = { kicker: band ? 'kicker' : 'pkicker', title: band ? 'btitle' : layout === 'bigword' ? 'ihuge' : 'ptitle', sub: band ? 'bandsub' : 'psub' };
      if (side) {
        const fr = place === 'frame', px = fr ? 1130 : 1080, tw = 880;
        return [
          ...(band ? [R('band', 0, 0, fr ? 1920 : px, 1080)] : fr ? [] : [RR('blob', -220, 760, 560, 560, { shape: 'ellipse' })]),
          fr ? P(src, px, 110, 680, 860, { radius: 24 }) : P(src, px, 0, 1920 - px, 1080),
          ...(fr ? [] : [R('bandline', px - 6, 0, 12, 1080)]),
          ...(kicker ? [T(ls.kicker, 110, 170, tw, 70, lines(up(kicker)), { size: 42, valign: 'bottom', ls: 3, align: al })] : []),
          T(ls.title, 110, kicker ? 256 : 190, tw, sub ? 410 : 560, lines(big), { size: n <= 2 ? 150 : n <= 6 ? 116 : n <= 14 ? 92 : 74, lh: 1.08, align: al }),
          R('bandline', al === 'center' ? 110 + tw / 2 - 80 : 110, sub ? 700 : 800, 160, 8),
          ...(sub ? [T(ls.sub, 110, 736, tw, 230, lines(sub), { size: 48, valign: 'top', align: al })] : []),
        ];
      }
      const top = place === 'wide', py = top ? 0 : 620, ph = 460, ty = top ? 490 : 40;
      return [
        ...(band ? [R('band', 0, top ? ph : 0, 1920, 620)] : []),
        P(src, 0, py, 1920, ph), R('bandline', 0, top ? ph : py - 10, 1920, 10),
        ...(kicker ? [T(ls.kicker, 140, ty, 1640, 64, lines(up(kicker)), { size: 42, valign: 'bottom', ls: 3, align: al })] : []),
        T(ls.title, 140, ty + (kicker ? 74 : 20), 1640, sub ? 280 : 440, lines(big), { size: n <= 2 ? 170 : n <= 7 ? 116 : 84, lh: 1.06, align: al }),
        ...(sub ? [T(ls.sub, 140, ty + (kicker ? 370 : 320), 1640, 150, lines(sub), { size: 46, valign: 'top', align: al })] : []),
      ];
    }
    const h = { kicker: p.kicker || (layout === 'verse' ? 'Scripture' : ''), title: p.title || p.header || (layout === 'verse' ? p.ref : '') || '' };
    const head = (x, y, w, page) => {     // the heading, on a coloured band or straight on the page
      const b = band && !page, noT = !h.title && !h.kicker;
      return noT ? [] : [
        ...(h.kicker ? [T(b ? 'kicker' : 'pkicker', x, y, w, 52, lines(up(h.kicker)), { size: 38, valign: 'bottom', lh: 1.1, ls: 2, align: al })] : []),
        T(b ? 'btitle' : 'ptitle', x, y + (h.kicker ? 56 : 10), w, h.kicker ? 104 : 140, lines(h.title), { size: 68, lh: 1.05, align: al }),
      ];
    };
    const bare = !h.title && !h.kicker;      // no heading (quotes): the words get the whole height
    if (bare && side) return [
      ...picBody(layout, p, D, 90, 150, place === 'frame' ? 1050 : 1060, 780),
      ...(place === 'frame' ? [P(src, 1190, 150, 640, 780, { radius: 18 })] : [P(src, 1230, 0, 690, 1080), R('bandline', 1224, 0, 10, 1080)]),
    ];
    if (bare && place === 'strip') return [P(src, 0, 0, 1920, 440), R('bandline', 0, 440, 1920, 10), ...picBody(layout, p, D, 140, 500, 1640, 520)];
    if (place === 'right') return [
      ...(band ? [R('band', 0, 0, 1230, 210), R('bandline', 0, 210, 1230, 8)] : [R('bandline', al === 'center' ? 545 : 90, 224, 140, 6)]),
      ...head(90, 26, 1060), ...picBody(layout, p, D, 90, 262, 1060, 768),
      P(src, 1230, 0, 690, 1080), R('bandline', 1224, 0, 10, 1080),
    ];
    if (place === 'frame') return [
      ...(band ? [R('band', 0, 0, 1920, 210), R('bandline', 0, 210, 1920, 8)] : [R('bandline', al === 'center' ? 890 : 110, 224, 140, 6)]),
      ...head(110, 26, 1700), ...picBody(layout, p, D, 110, 262, 1030, 768), P(src, 1190, 262, 620, 768, { radius: 18 }),
    ];
    if (place === 'wide') return [
      P(src, 0, 0, 1920, 390), R('bandline', 0, 390, 1920, 10),
      ...head(140, 416, 1640, true), ...picBody(layout, p, D, 140, h.title || h.kicker ? 600 : 440, 1640, h.title || h.kicker ? 430 : 590),
    ];
    return [
      ...(band ? [R('band', 0, 0, 1920, 210)] : []), ...head(140, 26, 1640),
      P(src, 0, 210, 1920, 350), R('bandline', 0, 560, 1920, 8), ...picBody(layout, p, D, 140, 600, 1640, 430),
    ];
  }
  const canPic = (layout) => PIC_LAYOUTS.includes(layout);
  // Give a slide a picture, move it to another place, or (pic = null) take it away. The slide is made again
  // in its layout; words that were changed by hand and boxes that were added stay. null = not possible for this slide.
  function withPicture(slide, pic, designId) {
    const plan = slide.plan; if (!plan || !slide.sig || !canPic(plan.layout)) return null;
    const p = { ...plan }; delete p.pic; if (pic) p.pic = pic;
    const n = makeSlide(p.layout, p, designId);
    let was = []; try { was = JSON.parse(slide.sig).map(([type, role, , , , , html]) => ({ type, role, html })); } catch { return null; }
    const edits = [], extra = [];
    (slide.els || []).forEach(e => {
      const o = was.find(x => !x.used && x.type === e.type && x.role === e.role);
      if (!o) { if (e.role !== 'pic') extra.push(e); return; }
      o.used = true;
      if (e.type === 'text' && (e.html || '') !== o.html) edits.push([o.html, e.html]);
    });
    edits.forEach(([from, to]) => { const e = n.els.find(x => x.type === 'text' && x.html === from && !x._e); if (e) { e.html = to; e._e = 1; } });
    n.els.forEach(e => { delete e._e; });
    n.els.push(...extra);
    n.id = slide.id; n.notes = slide.notes; n.rev = (slide.rev || 0) + 1; if (slide.bg) n.bg = slide.bg;
    return n;
  }

  // ---------------------------------------------------------------- choosing pictures for a whole deck
  // the words of a plan
  const planTitle = (p) => [p.title, p.layout === 'title' ? '' : p.kicker, p.lead, p.layout === 'statement' || p.layout === 'quote' ? p.text : ''].filter(Boolean).join(' ');
  const planWords = (p) => [p.text, p.sub, ...(p.items || []), p.by].filter(Boolean).join(' ');
  const SIDE_OR_WIDE = { title: ['right', 'wide'], section: ['right', 'wide', 'frame'], statement: ['right', 'wide'], bigword: ['wide', 'right'], quote: ['right', 'wide'], question: ['right', 'frame'], verse: ['right', 'strip', 'frame', 'wide'], text: ['right', 'frame', 'strip', 'wide'], list: ['frame', 'right'] };
  // Gives some of the slides a picture from the stored folder. The AI's own wishes (p.wish) come first.
  // Not every slide gets one: at most about half, and never slides that are full of words.
  function choosePictures(plans, opts = {}) {
    const Pics = root.Pictures; if (!Pics || !Pics.LIST.length) return plans;
    const used = new Set(opts.used || []), max = opts.maxWords || 28, catUse = {};
    const lay = (p) => (p.layout === 'content' ? 'text' : p.layout === 'points' ? 'list' : p.layout);
    const count = (p) => wordsOf(planWords(p));
    const fits = (p) => canPic(p.layout) && !(lay(p) === 'list' && ((p.items || p.points || []).length > 4 || (p.items || p.points || []).some(x => wordsOf(x) > 11))) && count(p) <= Math.max(34, max * 1.3);
    const wished = plans.filter(p => p.wish && fits(p)).length;
    const budget = Math.max(1, Math.round(plans.length * 0.5));
    let given = 0, turn = 0;
    const give = (p, cat, about, place) => {
      if ((catUse[cat] || 0) >= (wished ? 3 : 2)) return false;
      const places = SIDE_OR_WIDE[lay(p)] || ['right'];
      let where = PIC_PLACES[place] ? place : places[turn++ % places.length];
      // short, wide pictures leave less room for words
      if ((where === 'wide' || where === 'strip') && (lay(p) === 'list' || lay(p) === 'question' || count(p) + (p.verses ? 8 : 0) > 26)) where = 'right';
      const x = Pics.pick(cat, [about, planTitle(p), planWords(p)].join(' '), used, where === 'wide' || where === 'strip');
      if (!x) return false;
      p.pic = { src: x.src, place: where }; catUse[cat] = (catUse[cat] || 0) + 1; given++;
      return true;
    };
    const near = (i) => (plans[i - 1] && plans[i - 1].pic) && (plans[i - 2] && plans[i - 2].pic);   // never three in a row
    if (wished) plans.forEach((p, i) => { if (p.wish && fits(p) && given < Math.max(budget, 2) && !near(i)) give(p, p.wish.cat, p.wish.about, p.wish.place); });
    else {
      // no wishes (the quick way, or an AI that forgot): match the words of each slide with the categories
      const order = plans.map((p, i) => ({ p, i, s: fits(p) ? Pics.scoreAll(planTitle(p), planWords(p)) : [] })).filter(x => x.s.length);
      const worth = (x) => x.s[0][1] + ({ title: 9, section: 4, statement: 2, quote: 1 }[x.p.layout] || 0);
      order.sort((a, b) => worth(b) - worth(a));
      const lim = Math.max(1, Math.round(plans.length * 0.4));
      for (const x of order) {
        if (given >= lim) break;
        const prev = plans[x.i - 1], next = plans[x.i + 1];
        if (x.p.layout !== 'title' && x.p.layout !== 'section' && ((prev && prev.pic) || (next && next.pic))) continue;
        for (const [cat] of x.s.slice(0, 4).sort((a, b) => (catUse[a[0]] || 0) - (catUse[b[0]] || 0) || b[1] - a[1])) if (give(x.p, cat, '')) break;
      }
    }
    plans.forEach(p => { delete p.wish; });
    return plans;
  }
  function makeSlide(layout, p, designId) {
    const D = designById(designId);
    const fn = LAYOUTS[layout] || LAYOUTS.text;
    p = p || {};
    const st = STYLES.includes(p.style) ? p.style : (D.style || 'band');
    const withPic = p.pic && p.pic.src && canPic(layout);
    let els = withPic ? picSlide(layout, p, D, st) : fn({ ...p, _st: st }, D);
    if (!withPic && st !== 'band' && els.some(e => e.hdr)) {
      const body = els.filter(e => !e.hdr);
      els = [...headerFor(st, p), ...(st === 'side' ? intoSide(body) : body)];
    }
    els.forEach(e => { delete e.hdr; });
    const slide = { id: uid(), kind: layout, els };
    try { slide.plan = JSON.parse(JSON.stringify({ layout, ...p, ref: typeof p.ref === 'object' ? undefined : p.ref })); } catch {}
    applyDesign(slide, designId);
    slide.sig = sigOf(slide);
    return slide;
  }
  // "has this slide been changed by hand since it was made?"
  function sigOf(slide) { return JSON.stringify((slide.els || []).map(e => [e.type, e.role, e.x, e.y, e.w, e.h, e.html || '', e.src ? 1 : 0])); }
  // Use a design on a slide; when the design has another look (band, side panel…) and the slide
  // was not changed by hand, the slide is made again in that look.
  function restyle(slide, designId) {
    const D = designById(designId);
    if (slide.plan && slide.sig && slide.sig === sigOf(slide) && LAYOUTS[slide.plan.layout]) {
      const p = { ...slide.plan }; delete p.style;
      const n = makeSlide(p.layout, p, designId);
      n.id = slide.id; n.notes = slide.notes; n.rev = (slide.rev || 0) + 1;
      return n;
    }
    applyDesign(slide, D);
    return slide;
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
    s = s.replace(/^>\s*(?=["“])/, '');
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
    if ((m = s.match(/^[-–—*•·▪◦‣>✓✔→]\s*(.+)$/))) return { t: 'bullet', text: m[1].trim() };
    if ((m = s.match(/^["“](.+)["”]\s*[-–—]+\s*(.{2,60})$/))) return { t: 'quote', text: m[1].trim(), by: m[2].trim() };
    const wc = wordsOf(s);
    if (wc >= 5 && /^["“].+["”][.!?]?$/.test(s) && !/["”].+["“]/.test(s.slice(1, -1))) return { t: 'quote', text: stripQuotes(s), by: '' };
    const plain = s.replace(/:$/, '').trim();
    if (PART_RE.test(plain)) return { t: 'part', text: titleCase(plain) };
    if ((m = plain.match(/^([^:]{4,30}):\s+(.{3,})$/)) && PART_RE.test(m[1].trim()) && wordsOf(m[2]) <= 12) return { t: 'part', text: titleCase(m[1].trim()), title: titleCase(m[2].trim()) };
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
          const lm = c.text.match(/^([^:]{3,40}):\s+(.{3,})$/);
          cs[k] = { t: 'main', num: true, label: lm ? lm[1].trim() : '', text: (lm ? lm[2] : c.text).trim() };
        }
      });
      cs.forEach(c => {
        c.block = bi;
        if (c.t === 'para') para.push(c.text); else { flush(); items.push(c); }
      });
      flush();
    });

    // numbered lines right after each other with nothing between them are a list, not main points
    for (let a = 0; a < items.length; a++) {
      if (!(items[a].t === 'main' && items[a].num === true)) continue;
      let b = a; while (items[b + 1] && items[b + 1].t === 'main' && items[b + 1].num === true) b++;
      if (b > a) for (let k = a; k <= b; k++) items[k] = { t: 'bullet', text: (items[k].label ? items[k].label + ': ' : '') + items[k].text, numbered: true, block: items[k].block };
      a = b;
    }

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
      const span = (r) => { const p = r && r.parsed; if (!p || p.verseStart == null) return 1; return p.endChapter && p.endChapter !== p.chapter ? 99 : (p.verseEnd || p.verseStart) - p.verseStart + 1; };
      titleTexts = titleVerses.filter(v => v.text || span(v.ref) <= 10);
    }
    const overviewAt = plans.length;
    let bigIdea = '', bigAt = -1;
    const here = () => cur || { kicker: intro.length || !points.length ? 'Introduction' : '', title: sermonTitle, refs: [] };
    const push = (p) => {
      if (cur && cur.fresh) {
        if (p.layout === 'statement') p = { layout: 'text', kicker: cur.kicker, title: cur.title, text: p.text };
        else if (['verse', 'quote', 'compare'].includes(p.layout) && p.title !== cur.title) { if (p.layout === 'verse' && wordsOf(cur.title) <= 6) p.kicker = cur.title; else plans.push({ layout: 'statement', text: cur.title }); }
        cur.fresh = false;
      }
      plans.push(p); if (cur) cur.plans.push(p);
    };
    let qn = 0;
    for (; i < items.length; i++) {
      const it = items[i];
      const next = items[i + 1];
      if (it.t === 'main') {
        const n = points.length + 1;
        const named = it.label && !/^(point|part|step|punto|bahin)\b/i.test(it.label);
        const label = it.label ? titleCase(it.label) : (it.num ? 'Point ' + n : '');
        // "Jesus Is in the Boat (Mark 4:38)": the verse goes under the title, so the title can be big
        let words = it.text || ''; const own = [];
        const rm = words.match(/^(.{3,}?)\s*[(\[]([^()\[\]]*\d+:\d+[^()\[\]]*)[)\]]\s*$/);
        if (rm && findRef(rm[2])) { words = rm[1]; own.push(rm[2].trim()); }
        const title = titleCase(words) || label;
        cur = { kicker: named ? 'Point ' + n : (label || 'Point ' + n), name: named ? label : '', title, refs: own, plans: [] };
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
        cur = { kicker: it.text, title: it.title || sermonTitle || it.text, refs: [], plans: [], part: true };
        if (it.title && next && !['heading', 'main', 'part'].includes(next.t)) push({ layout: 'section', kicker: it.text, title: it.title });
        else if (!next || ['heading', 'main', 'part'].includes(next.t)) push({ layout: 'statement', text: it.title ? it.text + ': ' + it.title : it.text });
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
        const row = [it]; while (!it.strong && items[i + row.length] && items[i + row.length].t === 'heading' && !items[i + row.length].strong) row.push(items[i + row.length]);
        const after = items[i + row.length];
        // the last short line belongs to what follows it, when something follows
        if (after && ['para', 'bullet', 'quote', 'verse', 'refs'].includes(after.t)) row.pop();
        if (row.length >= 3) {
          // "What are the small things?" right before the list is its title
          const lastP = plans[plans.length - 1], before = items[i - 1];
          if (before && before.t === 'para' && /[?:]$/.test(before.text) && lastP && lastP.layout === 'statement' && lastP.text === before.text) {
            plans.pop(); if (cur) cur.plans.pop();
            cur = { ...(cur || { refs: [], plans: [], part: true, kicker: '' }), title: before.text.replace(/:$/, '') };
            evenGroups(row.map(x => titleCase(x.text)), maxPts, Math.round(max * 1.6)).forEach((g, k, all) => push({ layout: 'list', kicker: cur.kicker, title: cur.title, items: g, start: all.slice(0, k).flat().length }));
            i += row.length - 1; continue;
          }
          const intro1 = row[0].intro || /\?$/.test(row[0].text) || row.length > 3;
          const its = row.slice(intro1 ? 1 : 0).map(x => titleCase(x.text)), hh = here();
          if (intro1) cur = { ...(cur || { refs: [], plans: [], part: true, kicker: '' }), title: titleCase(row[0].text) };
          evenGroups(its, maxPts, Math.round(max * 1.6)).forEach((g, k, all) => push({ layout: 'list', kicker: intro1 ? (hh.kicker === 'Introduction' ? '' : hh.kicker) : hh.kicker, title: intro1 ? cur.title : hh.title, items: g, start: all.slice(0, k).flat().length }));
          i += row.length - 1; continue;
        }
        if (!next || next.t === 'heading' || next.t === 'main') push({ layout: 'statement', text: h });
        else if (it.strong) {
          // a part like APPLICATION or CONCLUSION
          const caps = it.text === it.text.toUpperCase();
          cur = { kicker: caps ? h : '', title: caps ? (sermonTitle || h) : h, refs: [], plans: [] };
          plans.push({ layout: 'section', kicker: '', title: h });
        } else if (/^(quotes?|quotation|sipi)$/i.test(it.text) && next.t === 'quote') { /* the quote slide says enough */ }
        else if (cur && !cur.part) cur = { ...cur, title: h, plans: cur.plans, fresh: true };
        else cur = { kicker: '', title: h, refs: [], plans: [], part: true, fresh: true };
      } else if (it.t === 'bullet') {
        const list = [it.text];
        while (items[i + 1] && items[i + 1].t === 'bullet') list.push(items[++i].text);
        const h = here();
        if (list.every(isQuestion)) { list.forEach(q => push({ layout: 'question', kicker: /question|reflect|discuss|tanong|pamangkot/i.test(h.kicker || '') ? h.kicker : 'Discussion & reflection', title: h.title || sermonTitle, label: 'Question ' + (++qn), text: q })); continue; }
        if (list.length === 1) { push(wordsOf(list[0]) <= 16 ? { layout: 'statement', text: list[0] } : { layout: 'text', kicker: h.kicker, title: h.title, text: list[0] }); continue; }
        const short = list.every(x => wordsOf(x) <= 8);
        if (short && list.length >= 2 && list.length <= 4) push({ layout: 'cards', kicker: h.kicker, title: h.title, cards: list.map((x, k) => ({ label: String(k + 1), title: x })) });
        else if (list.some(x => wordsOf(x) > max)) list.forEach(x => chunkSentences(x, max).forEach(c => push({ layout: 'text', kicker: h.kicker, title: h.title, text: c })));
        else evenGroups(list, maxPts, Math.round(max * 1.6)).forEach((g, k, all) => push({ layout: 'list', kicker: h.kicker, title: h.title, items: g, start: all.slice(0, k).flat().length }));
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
          sents.forEach(q => push({ layout: 'question', kicker: /question|reflect|discuss|tanong|pamangkot/i.test(h.kicker || '') ? h.kicker : 'Discussion & reflection', title: h.title, label: 'Question ' + (++qn), text: q }));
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
      const refs = uniq(pt.refs).slice(0, 5).join(' • ');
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
      if (big && big === bigIdea && bigAt >= 0 && points.length <= 4) plans.splice(plans.findIndex(p => p.big), 1);
      const ov = points.length <= 4
        ? { layout: 'overview', kicker: 'Sermon overview', title: big ? 'Big Idea & Main Points' : 'Main Points', text: big, cards: points.map((p, k) => ({ label: p.name ? `${k + 1}. ${p.name}` : p.kicker && !/^point/i.test(p.kicker) ? `${k + 1}. ${p.kicker}` : `Point ${k + 1}`, title: p.title, text: p.cardText || '' })) }
        : { layout: 'list', kicker: 'Sermon overview', title: 'Main Points', items: points.map(p => p.title) };
      plans.splice(overviewAt, 0, ov);
    }
    // the sermon text(s) come right after the title and overview
    const tv = titleTexts.map(v => ({ layout: 'verse', kicker: 'Our text today', ref: v.ref, text: v.text }));
    plans.splice(points.length >= 2 ? overviewAt + 1 : overviewAt, 0, ...tv);
    plans.forEach(p => { delete p.big; });
    return addMissing(plans, src, max);
  }

  // Safety net: every line of the sermon must be on a slide. Whatever the splitter above did not use
  // gets its own slide, right after the slide with the line before it.
  const plainWords = (s) => String(s || '').toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  function planText(p) {
    const out = [];
    const walk = (v) => { if (typeof v === 'string') out.push(plainWords(v)); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if (!['parsed', 'pic', 'wish', 'layout'].includes(k)) walk(x); }); };
    walk(p); return ' ' + out.join(' | ') + ' ';
  }
  function addMissing(plans, src, max) {
    const texts = plans.map(planText);
    // where a piece of text is: the slide that has most of its groups of three words
    const find = (s) => {
      const w = plainWords(s).split(' ').filter(Boolean); if (!w.length) return { at: -1, ok: true };
      const n = Math.min(3, w.length), g = []; for (let k = 0; k + n <= w.length; k++) g.push(' ' + w.slice(k, k + n).join(' ') + ' ');
      let at = -1, best = 0, seen = 0;
      const cnt = texts.map(() => 0);
      g.forEach(x => { let hit = false; texts.forEach((t, k) => { if (t.includes(x)) { cnt[k]++; hit = true; } }); if (hit) seen++; });
      cnt.forEach((c, k) => { if (c > best) { best = c; at = k; } });
      return { at, ok: seen >= g.length * (g.length < 4 ? 1 : 0.6) };
    };
    const extra = []; let at = Math.min(0, plans.length - 1);
    src.split('\n').forEach(raw => {
      const line = raw.replace(/\*\*|__|^\s*#{1,6}\s+/g, '').trim(); if (!line) return;
      sentences(line).forEach((s, k) => {
        let r = find(s);
        // "Text:", "1.", "Point 2:" and bullets are not words of the sermon
        if (!r.ok && k === 0) r = find(s.replace(/^\s*(?:[-–—*•·▪◦‣>✓✔→]|(?:[IVX]{1,4}|\d{1,2}|[A-Ha-h])[.)])\s+/, '').replace(LABEL_RE, '').replace(/^(?:point|part|step|punto|bahin)\s*\w+\s*[:.\-–—)]\s*/i, '').replace(BIG_RE, '$2'));
        if (r.ok) { if (r.at > at) at = r.at; return; }
        if (!/[\p{L}\p{N}]/u.test(s) || /^(quotes?|quotation|sipi)$/i.test(s) || /^[\p{N}\s.)]+$/u.test(s)) return;
        const last = extra[extra.length - 1];
        if (last && last.at === at) last.text += ' ' + s; else extra.push({ at, text: s });
      });
    });
    extra.reverse().forEach(x => {
      const near = plans[x.at] || {};
      const add = chunkSentences(x.text, max).map(c => ({ layout: 'text', kicker: near.kicker && near.layout !== 'title' ? near.kicker : '', title: near.layout === 'verse' ? '' : near.title || '', text: c }));
      plans.splice(x.at + 1, 0, ...add);
    });
    return plans;
  }
  // The plainest way, if the planner ever stumbles over a strange text: every paragraph on its own slides
  function plainPlans(text, opts = {}) {
    const paras = String(text || '').split(/\n+/).map(s => s.trim()).filter(Boolean); if (!paras.length) return [];
    const first = wordsOf(paras[0]) <= 14 ? paras.shift() : '';
    return [...(first ? [{ layout: 'title', kicker: 'Sunday Message', title: first, sub: '' }] : []), ...paras.flatMap(x => chunkSentences(x, opts.maxWords || 28).map(c => ({ layout: 'text', kicker: '', title: first, text: c })))];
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
    const add = (layout, p) => { const s = makeSlide(layout, p, designId); out.push(s); };
    for (const p0 of plans) {
      const p = { ...p0 };
      if (p.layout === 'verse') {
        let vp = { refLabel: p.ref ? (p.ref.text || p.ref) : '' , text: p.text };
        if (p.ref && p.ref.parsed && opts.lookup && !p.text) {
          try { const r = await opts.lookup(p.ref); if (r) vp = { ...vp, text: r.text, verses: r.verses, label: r.label, refLabel: r.refLabel || vp.refLabel }; } catch {}
        }
        if (!vp.text) { add('verse', { kicker: p.kicker, title: vp.refLabel, ref: '', text: '', pic: p.pic }); out[out.length - 1].els.find(e => e.role === 'inkQuote').html = '<div>' + esc(vp.refLabel) + '</div>'; continue; }
        const parts = splitVerse(vp, max);
        parts.forEach((s, k) => add('verse', { kicker: p.kicker, title: s.refLabel.replace(/\s*\([A-Z0-9]+\)$/, ''), ref: s.refLabel, text: s.text, pic: k ? undefined : p.pic }));
        continue;
      }
      if ((p.layout === 'text' || p.layout === 'content' || p.layout === 'statement' || p.layout === 'question') && wordsOf(p.text) > max * 1.3) {
        chunkSentences(p.text, max).forEach((c, k) => add(p.layout === 'content' ? 'text' : p.layout, { ...p, text: c, lead: k ? '' : p.lead, verses: k ? '' : p.verses, pic: k ? undefined : p.pic }));
        continue;
      }
      if (p.layout === 'steps' && (p.items || []).length > 5) {
        evenGroups(p.items, maxPts, Math.round(max * 1.6)).forEach((g, k, all) => add('list', { ...p, items: g, start: all.slice(0, k).flat().length, pic: k ? undefined : p.pic }));
        continue;
      }
      if ((p.layout === 'list' || p.layout === 'points') && (p.items || p.points || []).length > maxPts + 1) {
        evenGroups(p.items || p.points, maxPts, Math.round(max * 1.6)).forEach((g, k, all) => add('list', { ...p, items: g, start: all.slice(0, k).flat().length, pic: k ? undefined : p.pic }));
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
    const pics = opts.pictures && root.Pictures ? `
Pictures: the app has a folder of good photos, sorted by category. To put one on a slide add "picture":{"category":"...","about":"2-5 words on what should be in it","place":"right | frame | wide | strip"}.
Only these layouts can have a picture: title, section, text, verse, list (at most 4 items), question, quote, statement, bigword. Never on overview, cards, compare or steps.
Places: "right" = tall picture on the right side, "frame" = framed picture on the right under the title, "wide" = wide, short picture across the top, "strip" = wide, short picture under the title ("wide" and "strip" only when the slide has 25 words or fewer).
Give the title slide a picture and about a third of the other slides: the ones where a picture really helps people see the idea. Leave the rest without. Never more than two slides with pictures in a row. Use many different categories and different places. Choose by the meaning of the slide (e.g. prayer -> praying, forgiveness -> cross or helping, a storm in life -> storm).
Categories (use the word before the dash): ${root.Pictures.GROUPS.map(g => g[0] + ' - ' + g[1]).join('; ')}.
` : '';
    const sys = `You are a presentation designer for a church. You turn a pastor's sermon into well-organised, beautiful projector slides, like a skilled designer would: clear structure, a title band on every slide, and the words sitting in neat boxes. The congregation must read every slide easily from the back of the church.

Reply with JSON only (no markdown, no comments) in this shape: {"design":{...},"slides":[ ... ]}
${opts.aiDesign ? `"design" is the look of the whole deck. Make it fit the user's wishes (colours, mood, plain or bold) — do not fall back to navy and gold unless they ask for it:
{"name":"2-4 words","style":"band | minimal | centered | side","page":"#rrggbb slide background","ink":"#rrggbb main text colour","band":"#rrggbb main colour (title band / side panel / dark boxes)","accent":"#rrggbb small labels, lines and shapes","accentInk":"#rrggbb a darker accent that reads on white","card":"#rrggbb boxes the words sit on","soft":"#rrggbb a very pale tint for soft boxes","lightCards":true or false,"titleFont":"...","bodyFont":"..."}
Styles: "band" = a coloured title band across the top of each slide; "minimal" = no bands, title words straight on the page with a short accent line, soft round shapes, lots of white space; "centered" = like minimal but centred titles; "side" = a coloured panel on the left with the heading, content on the right. "lightCards": true makes all boxes pale and soft (best for soft, clean, airy looks), false makes the idea boxes solid in the main colour.
Fonts (pick from these only): ${FONTS.join(', ')}.
For soft/pastel wishes keep "page" white or nearly white, make "band" and "accent" the soft colour (a little deeper so white words on it still read), "ink" a dark warm grey, and choose "minimal" or "centered" with "lightCards": true.` : `The colours are chosen by the user in the app, so "design" may be {} — but you may still set "design":{"style":"band | minimal | centered | side"} if the user's wishes ask for a look without bands or with a side panel.`}
Every slide has "layout" plus the fields of that layout, and may have "style" (band, minimal, centered or side) to differ from the deck's style — use this only now and then, for example to make main-point slides stand out. "kicker" is a small label above the title (2-4 words, e.g. "POINT 2", "SERMON OVERVIEW", "SCRIPTURE", "APPLICATION"). "title" is the slide heading (at most 8 words).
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
- {"layout":"steps","kicker":"...","title":"...","items":["...", ...]}  (2 to 5 short steps in a row with numbered circles, each max 10 words)
- {"layout":"bigword","kicker":"...","title":"ONE big word or 2-3 word phrase","text":"one short line that explains it"}
${pics}
How to design the deck:
- Follow the order of the sermon and cover all of it.
- Start with "title", then an "overview" with the big idea and the main points as cards.
- Make the deck varied and interesting to look at: never use the same layout more than twice in a row, use idea boxes in different counts (2, 3 or 4), and use "steps", "bigword", "statement" and "quote" where they fit. Follow every wish of the user about layouts, slide order and colours exactly.
- Give each main point a "section" slide (unless the user wishes otherwise), then explain it with a mix of layouts: use "cards" when there are 2-4 parallel ideas, "list" for steps or several points, "compare" for contrasts (before/after, law/grace), "verse" for Bible passages, "text" (with a "lead" and "verses" when it fits) for explanations, "statement" for a strong one-liner, "quote" for quotations. Do not use the same layout many times in a row when another layout fits better.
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
    const design = j && !Array.isArray(j) && (j.design || j.theme || j.style);
    const ok = Object.keys(LAYOUTS).filter(k => k !== 'blank');
    const str = (v) => (v == null ? '' : Array.isArray(v) ? v.join(' • ') : String(v)).trim();
    const cardOf = (c) => (c && typeof c === 'object' ? { label: str(c.label || c.kicker), title: str(c.title || c.heading), text: str(c.text || c.verses || c.body) } : { label: '', title: str(c), text: '' });
    const plans = list.filter(x => x && typeof x === 'object').map(x => {
      const lname = String(x.layout || '').toLowerCase().trim();
      const layout = ok.includes(lname) ? lname : ({ content: 'text', points: 'list', bullets: 'list', scripture: 'verse', bible: 'verse', divider: 'section', heading: 'section', boxes: 'cards', grid: 'cards', contrast: 'compare', versus: 'compare' }[lname] || 'text');
      const p = { layout, style: STYLES.includes(str(x.style).toLowerCase()) ? str(x.style).toLowerCase() : undefined, kicker: str(x.kicker), title: str(x.title || x.header), sub: str(x.sub), label: str(x.label), text: str(x.text || x.bigIdea), lead: str(x.lead), verses: str(x.verses), by: str(x.by) };
      if (!p.kicker && x.label && layout !== 'question') p.kicker = str(x.label);
      p.items = Array.isArray(x.items) ? x.items.map(str).filter(Boolean) : Array.isArray(x.points) ? x.points.map(str).filter(Boolean) : [];
      p.cards = Array.isArray(x.cards) ? x.cards.map(cardOf).filter(c => c.title || c.text) : [];
      if (x.left || x.right) { p.left = cardOf(x.left || {}); p.right = cardOf(x.right || {}); }
      if (layout === 'verse') { const refText = str(x.ref); const found = refText && findRef(refText); p.ref = found || { text: refText }; }
      if ((layout === 'list' || layout === 'steps') && !p.items.length && p.text) p.items = p.text.split('\n').filter(Boolean);
      if (layout === 'bigword' && !p.title) p.title = str(x.word);
      if (layout === 'cards' && !p.cards.length && p.items.length) p.cards = p.items.map((t, k) => ({ label: String(k + 1), title: t, text: '' }));
      if (layout === 'section' && !p.title) p.title = p.kicker;
      const pw = x.picture || x.image || x.photo;
      if (pw && root.Pictures) {
        const o = typeof pw === 'object' ? pw : { category: pw };
        const cat = root.Pictures.category(str(o.category)) || root.Pictures.category(str(o.about || o.description));
        if (cat) p.wish = { cat, about: str(o.about || o.description), place: str(o.place || o.position).toLowerCase() };
      }
      return p;
    }).filter(p => p.title || p.text || p.items.length || p.cards.length || (p.ref && p.ref.text) || p.left);
    if (design && typeof design === 'object') plans.design = design;
    return plans;
  }

  root.Sermon = { DESIGNS, STYLES, FONTS, designById, addDesign, makeDesign, guessDesign, restyle, sigOf, applyDesign, roleStyle, LAYOUTS, LAYOUT_NAMES, makeSlide, PIC_PLACES, canPic, withPicture, choosePictures, planSermon, plainPlans, buildFromPlans, aiMessages, parseAi, sentences, chunkSentences, uid, wordsOf };
})(typeof window !== 'undefined' ? window : globalThis);
