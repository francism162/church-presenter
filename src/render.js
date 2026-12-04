// Shared slide renderer used by the projector window and the operator previews.
// Everything is laid out on a 1920x1080 "stage"; previews scale the stage down with CSS.
(function (root) {
  function fileUrl(p) {
    if (!p) return '';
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

  // Draws a state on a 1920x1080 stage.
  // Black / Clear / Logo fade in and out; the background keeps running underneath.
  // state.static = true draws a still picture (used for the small slides, to keep the laptop fast).
  function render(stage, state) {
    const L = layers(stage);
    const theme = (state && state.theme) || {};
    const mode = state ? state.mode : 'clear';
    const slide = state && state.slide;
    const isStatic = !!(state && state.static);
    stage.classList.toggle('static', isStatic);
    stage.style.background = '#000';
    if (window.Backgrounds) window.Backgrounds.mount(L.bg, theme, fileUrl, isStatic);
    L.dim.style.opacity = theme.bgDim ?? 0;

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
    const key = JSON.stringify([slide, theme.font, theme.color, theme.refColor, theme.bold, theme.uppercase, theme.shadow, theme.maxFont, theme.align, theme.verseNumbers]);
    if (stage._fgKey === key) return;
    stage._fgKey = key;
    L.fg.innerHTML = '';
    L.fg.classList.toggle('imgslide', slide.type === 'image');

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

  root.SlideRender = { render, fileUrl };
})(window);
