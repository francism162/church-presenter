// Shared slide renderer used by the projector window and the operator previews.
// Everything is laid out on a 1920x1080 "stage"; previews scale the stage down with CSS.
(function (root) {
  // the stored pictures: "stock:cross-03" is data/pictures/cross/cross-03.webp
  const PICS = (() => { try { return new URL('pictures/', (new URLSearchParams(location.search).get('extras') || new URL('../data', location.href).href) + '/').href; } catch { return '../data/pictures/'; } })();
  function fileUrl(p) {
    if (!p) return '';
    if (/^stock:[a-z0-9-]+$/.test(p)) { const id = p.slice(6); return PICS + id.replace(/-\d+$/, '') + '/' + id + '.webp'; }
    if (/^(data:|https?:|file:)/.test(p)) return p;
    return 'file:///' + p.replace(/\\/g, '/').replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/').replace(/^([A-Za-z])%3A/, '$1:');
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // Shrink font until the text box fits in its area.
  function fit(box, maxSize, minSize) {
    let lo = minSize, hi = maxSize, best = minSize;
    const area = box.parentElement;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      box.style.fontSize = mid + 'px';
      if (box.scrollHeight <= area.clientHeight && box.scrollWidth <= area.clientWidth + 1) { best = mid; lo = mid + 1; } else hi = mid - 1;
    }
    box.style.fontSize = best + 'px';
  }

  function layers(stage) {
    if (!stage._layers) {
      stage.innerHTML = '';
      const bg = el('div', 'bglayer'), dim = el('div', 'dim'), fg = el('div', 'fg');
      const logo = el('div', 'logolayer'), black = el('div', 'blackout');
      const logoBg = el('div', 'bglayer'), logoDim = el('div', 'dim');
      logo.append(logoBg, logoDim);
      stage.append(bg, dim, fg, logo, black);
      stage._layers = { bg, dim, fg, logo, logoBg, logoDim, black };
    }
    return stage._layers;
  }

  // ---------------------------------------------------------------- designed slides (Slide Maker)
  // Only simple formatting is kept from text boxes: bold, italic, underline, colour, line breaks.
  const OK_TAGS = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', SPAN: 'span', FONT: 'span', DIV: 'div', P: 'div', BR: 'br', LI: 'div' };
  function cleanHtml(html) {
    const src = document.createElement('div');
    src.innerHTML = String(html || '');
    const out = document.createElement('div');
    const walk = (from, to) => {
      for (const n of [...from.childNodes]) {
        if (n.nodeType === 3) { to.appendChild(document.createTextNode(n.nodeValue)); continue; }
        if (n.nodeType !== 1) continue;
        const tag = OK_TAGS[n.tagName];
        if (!tag) { walk(n, to); continue; }
        const e = document.createElement(tag);
        const col = n.style && n.style.color || n.getAttribute('color');
        if (col && /^[#a-z0-9(),.\s%]+$/i.test(col) && tag !== 'br') e.style.color = col;
        if (tag === 'span' && n.getAttribute && n.getAttribute('data-lead') === '1') e.setAttribute('data-lead', '1');
        if (n.style && n.style.fontWeight) { if (/^(bold|[6-9]00)$/.test(n.style.fontWeight)) e.style.fontWeight = '700'; else if (/^(normal|[1-4]00)$/.test(n.style.fontWeight)) e.style.fontWeight = '400'; }
        if (n.style && n.style.fontStyle) { if (n.style.fontStyle === 'italic') e.style.fontStyle = 'italic'; else if (n.style.fontStyle === 'normal') e.style.fontStyle = 'normal'; }
        if (n.style && /underline/.test(n.style.textDecoration || n.style.textDecorationLine || '')) e.style.textDecoration = 'underline';
        to.appendChild(e);
        if (tag !== 'br') walk(n, e);
      }
    };
    walk(src, out);
    // one <div> per line: wrap loose text at the top level
    const lines = document.createElement('div'); let cur = null;
    for (const n of [...out.childNodes]) {
      if (n.nodeType === 1 && n.tagName === 'DIV') { cur = null; lines.appendChild(n); continue; }
      if (n.nodeType === 1 && n.tagName === 'BR' && !cur) { const d = document.createElement('div'); d.appendChild(document.createElement('br')); lines.appendChild(d); continue; }
      if (!cur) { cur = document.createElement('div'); lines.appendChild(cur); }
      cur.appendChild(n);
      if (n.nodeType === 1 && n.tagName === 'BR') cur = null;
    }
    return lines.innerHTML;
  }
  function textToHtml(t) {
    return String(t || '').split('\n').map(l => '<div>' + (l ? l.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])) : '<br>') + '</div>').join('');
  }
  function hexA(hex, a) {
    const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return hex || 'transparent';
    const n = parseInt(m[1], 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }
  // Builds one element (text box, shape or picture) of a designed slide
  function buildEl(e) {
    const d = el('div', 'del del-' + e.type + (e.type === 'shape' ? ' sh-' + (e.shape || 'rect') : ''));
    d.dataset.id = e.id || '';
    Object.assign(d.style, { left: e.x + 'px', top: e.y + 'px', width: e.w + 'px', height: e.h + 'px' });
    if (e.rot) d.style.transform = `rotate(${e.rot}deg)`;
    if (e.opacity != null && e.opacity !== 1) d.style.opacity = e.opacity;
    if (e.type === 'shape') {
      const sh = e.shape || 'rect';
      if (sh === 'line') {
        d.style.height = Math.max(2, e.h) + 'px';
        d.style.background = e.fill || '#ffffff';
        d.style.borderRadius = '99px';
      } else {
        d.style.background = e.fill || 'transparent';
        if (e.stroke && e.strokeW) d.style.border = `${e.strokeW}px solid ${e.stroke}`;
        if (e.shadow) d.style.boxShadow = '0 6px 18px rgba(0,0,0,.22)';
        d.style.borderRadius = sh === 'ellipse' ? '50%' : sh === 'round' ? (e.radius ?? 36) + 'px' : (e.radius || 0) + 'px';
      }
    } else if (e.type === 'image') {
      const img = el('img'); img.src = fileUrl(e.src); img.draggable = false;
      img.style.objectFit = e.fit || 'cover';
      if (e.pos) img.style.objectPosition = `${e.pos[0]}% ${e.pos[1]}%`;   // which part of a cropped picture is shown
      d.style.borderRadius = (e.radius || 0) + 'px';
      if (e.stroke && e.strokeW) d.style.border = `${e.strokeW}px solid ${e.stroke}`;
      d.appendChild(img);
    } else {
      if (e.fill) d.style.background = hexA(e.fill, e.fillA ?? 1);
      d.style.borderRadius = (e.radius || 0) + 'px';
      const pad = e.pad ?? (e.fill ? 40 : 0);
      d.style.padding = pad + 'px';
      d.style.justifyContent = { top: 'flex-start', bottom: 'flex-end' }[e.valign] || 'center';
      const t = el('div', 'dtxt' + (e.list === 'bullet' ? ' bul' : e.list === 'number' ? ' num' : ''));
      t.innerHTML = cleanHtml(e.html != null ? e.html : textToHtml(e.text));
      Object.assign(t.style, {
        fontFamily: `"${e.font || 'Segoe UI'}", "Segoe UI", Arial, sans-serif`, fontSize: (e.size || 60) + 'px',
        color: e.color || '#ffffff', textAlign: e.align || 'left', lineHeight: e.lh || 1.25,
        fontWeight: e.bold ? '700' : '400', fontStyle: e.italic ? 'italic' : 'normal', textDecoration: e.underline ? 'underline' : 'none',
        textTransform: e.caps ? 'uppercase' : 'none', letterSpacing: e.ls ? e.ls + 'px' : '',
      });
      t.style.setProperty('--acc', e.bulletColor || e.color || '#fff');
      t.style.setProperty('--gap', (e.gap ?? (e.list ? 0.35 : 0)) + 'em');
      if (e.shadow) t.style.textShadow = '0 3px 10px rgba(0,0,0,.75), 0 0 2px rgba(0,0,0,.8)';
      d.appendChild(t);
    }
    return d;
  }
  // minFont: the smallest size allowed (a deck setting); text that still does not fit is marked .over
  function fitAll(container, els, minFont) {
    els.forEach(e => {
      if (e.type !== 'text') return;
      const d = container.querySelector(`.del[data-id="${e.id}"]`); if (!d) return;
      const t = d.querySelector('.dtxt'); if (!t) return;
      if (e.fit === false) { if (minFont && (e.size || 60) < minFont) t.style.fontSize = minFont + 'px'; return; }
      // the inner area of the box (inside the padding)
      const cs = getComputedStyle(d);
      const ih = d.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const iw = d.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (!ih) return;
      const top = Math.max(e.size || 60, minFont || 0), floor = Math.max(8, minFont || 12);
      let lo = floor, hi = top, best = floor;
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        t.style.fontSize = mid + 'px';
        if (t.scrollHeight <= ih + 1 && t.scrollWidth <= iw + 1) { best = mid; lo = mid + 1; } else hi = mid - 1;
      }
      t.style.fontSize = best + 'px';
      d.dataset.fs = best;
      d.classList.toggle('over', t.scrollHeight > ih + 2);
    });
  }
  // Draws all elements of a designed slide into a container (the slide is 1920x1080)
  function drawDesign(container, slide) {
    container.innerHTML = '';
    const els = slide.els || [];
    els.forEach(e => container.appendChild(buildEl(e)));
    fitAll(container, els, slide.minFont);
  }

  // Draws a state on a 1920x1080 stage.
  // Black / Clear / Logo fade in and out; the background keeps running underneath.
  // state.static = true draws a still picture (used for the small slides, to keep the laptop fast).
  function render(stage, state) {
    const L = layers(stage);
    const theme = (state && state.theme) || {};
    const mode = state ? state.mode : 'clear';
    const slide = state && state.slide;
    const isStatic = !!(state && state.static);
    const bgTheme = slide && slide.type === 'design' ? (slide.bg || { background: 'solid', bg: '#000' }) : theme;
    stage.classList.toggle('static', isStatic);
    stage.style.background = '#000';
    if (window.Backgrounds) window.Backgrounds.mount(L.bg, bgTheme, fileUrl, isStatic);
    L.dim.style.opacity = bgTheme.bgDim ?? 0;

    // Logo layer with its own background
    const lt = (state && state.logoTheme) || { background: 'solid', bg: '#000000' };
    const logoKey = JSON.stringify([state && state.logo, lt.background, lt.bg, lt.bgImage, lt.bgVideo, lt.bgDim, lt.logoSize]);
    if (mode === 'logo' && L.logo.dataset.key !== logoKey) {
      L.logo.dataset.key = logoKey;
      if (window.Backgrounds) window.Backgrounds.mount(L.logoBg, lt, fileUrl, isStatic);
      L.logoDim.style.opacity = lt.bgDim ?? 0;
      L.logo.querySelectorAll('img').forEach(i => i.remove());
      if (state.logo) {
        const img = el('img', 'logo'); img.src = fileUrl(state.logo);
        const sz = lt.logoSize || 70;
        img.style.inset = `${(100 - sz) / 2}%`; img.style.width = sz + '%'; img.style.height = sz + '%';
        L.logo.appendChild(img);
      }
    }
    L.logo.style.opacity = mode === 'logo' ? 1 : 0;
    L.black.style.opacity = mode === 'black' ? 1 : 0;

    // Text / picture layer: rebuilt only when the slide changes; Clear just fades it out
    const show = mode === 'normal' && slide;
    L.fg.style.opacity = show ? 1 : 0;
    if (!show && mode !== 'clear') { /* keep whatever is there under the black/logo cover */ }
    if (!show) {
      if (!slide && mode === 'normal') { L.fg.innerHTML = ''; stage._fgKey = ''; }
      return;
    }
    const key = slide.type === 'design' ? 'design|' + slide.id + '|' + (slide.rev || 0) : JSON.stringify([slide, theme.font, theme.color, theme.refColor, theme.bold, theme.uppercase, theme.shadow, theme.maxFont, theme.align, theme.verseNumbers]);
    if (stage._fgKey === key) return;
    stage._fgKey = key;
    L.fg.innerHTML = '';
    L.fg.classList.toggle('imgslide', slide.type === 'image');

    if (slide.type === 'design') { drawDesign(L.fg, slide); return; }

    if (slide.type === 'image') {
      const img = el('img', 'full'); img.src = fileUrl(slide.src); L.fg.appendChild(img);
      return;
    }

    // Title / service slide: big main text, optional heading above and smaller line below
    if (slide.kind === 'card') {
      const wrap = el('div', 'textwrap cardslide');
      wrap.style.fontFamily = `"${theme.font || 'Segoe UI'}", "Segoe UI", Arial, sans-serif`;
      wrap.style.color = theme.color || '#fff';
      wrap.style.textAlign = theme.align || 'center';
      if (theme.shadow !== false) wrap.classList.add('shadow');
      L.fg.appendChild(wrap);
      if (slide.heading) { const h = el('div', 'cardhead', slide.heading); h.style.color = theme.refColor || '#ffd479'; wrap.appendChild(h); }
      const area = el('div', 'area'), box = el('div', 'box');
      box.textContent = theme.uppercase ? (slide.text || '').toUpperCase() : (slide.text || '');
      box.style.fontWeight = theme.bold ? '700' : '400';
      area.appendChild(box); wrap.appendChild(area);
      if (slide.sub) { const sb = el('div', 'cardsub', slide.sub); sb.style.color = slide.plainSub ? (theme.color || '#fff') : (theme.refColor || '#ffd479'); if (slide.plainSub) sb.style.opacity = '.85'; wrap.appendChild(sb); }
      const big = (theme.maxFont || 100) * (slide.big ? 1.35 : 1);
      fit(box, big, 16);
      return;
    }

    // Text slide (lyrics or Bible)
    const wrap = el('div', 'textwrap');
    wrap.style.fontFamily = `"${theme.font || 'Segoe UI'}", "Segoe UI", Arial, sans-serif`;
    wrap.style.color = theme.color || '#fff';
    wrap.style.textAlign = slide.align || theme.align || 'center';
    if (theme.shadow !== false) wrap.classList.add('shadow');
    L.fg.appendChild(wrap);

    const parts = [{ text: slide.text, footer: slide.footer, verseNums: slide.verseNums }];
    if (slide.second) parts.push(slide.second);
    const isBible = slide.kind === 'bible';
    parts.forEach((p, i) => {
      const area = el('div', 'area' + (parts.length > 1 ? ' half' : ''));
      const box = el('div', 'box', null);
      box.style.fontWeight = theme.bold ? '700' : (isBible ? '500' : '400');
      const txt = (theme.uppercase && !isBible) ? (p.text || '').toUpperCase() : (p.text || '');
      if (isBible && p.verseNums) {
        p.verseNums.forEach((v, j) => {
          if (v.n != null && (p.verseNums.length > 1 || parts.length > 1 || theme.verseNumbers !== false)) {
            const sup = el('sup', 'vnum', String(v.n)); sup.style.color = theme.refColor || '#ffd479'; box.appendChild(sup);
          }
          box.appendChild(document.createTextNode(v.text + (j < p.verseNums.length - 1 ? ' ' : '')));
        });
      } else box.textContent = txt;
      if (isBible) box.style.textAlign = (parts.length > 1 || (p.verseNums && p.verseNums.length > 2)) ? 'left' : 'center';
      area.appendChild(box);
      wrap.appendChild(area);
      if (p.footer) {
        const f = el('div', 'footer' + (isBible ? '' : ' small'), p.footer);
        f.style.color = theme.refColor || '#ffd479';
        wrap.appendChild(f);
      }
      if (i < parts.length - 1) wrap.appendChild(el('div', 'divider'));
    });
    const maxF = (theme.maxFont || 100) * (parts.length > 1 ? 0.8 : 1);
    wrap.querySelectorAll('.box').forEach(b => fit(b, maxF, 16));
    if (parts.length > 1) {
      const sizes = [...wrap.querySelectorAll('.box')].map(b => parseInt(b.style.fontSize));
      const m = Math.min(...sizes);
      wrap.querySelectorAll('.box').forEach(b => b.style.fontSize = m + 'px');
    }
  }

  root.SlideRender = { render, fileUrl, buildEl, drawDesign, fitAll, cleanHtml, textToHtml, hexA };
})(window);
