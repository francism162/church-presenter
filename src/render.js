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
      stage.append(bg, dim, fg);
      stage._layers = { bg, dim, fg };
    }
    return stage._layers;
  }

  function render(stage, state) {
    const L = layers(stage);
    const theme = (state && state.theme) || {};
    const mode = state ? state.mode : 'clear';
    const slide = state && state.slide;
    L.fg.innerHTML = '';
    stage.style.background = '#000';
    const hideBg = mode === 'black' || mode === 'logo' || (slide && slide.type === 'image' && mode !== 'clear');
    L.bg.style.display = hideBg ? 'none' : '';
    L.dim.style.display = hideBg ? 'none' : '';
    if (!hideBg) {
      if (window.Backgrounds) window.Backgrounds.mount(L.bg, theme, fileUrl);
      L.dim.style.opacity = theme.bgDim ?? 0;
    }
    // Pause videos that are hidden
    const vid = L.bg.querySelector('video'); if (vid) { if (hideBg) vid.pause(); else vid.play().catch(() => {}); }

    if (mode === 'black') return;
    if (mode === 'logo') {
      if (state.logo) { const img = el('img', 'logo'); img.src = fileUrl(state.logo); L.fg.appendChild(img); }
      return;
    }
    if (mode === 'clear' || !slide) return;

    if (slide.type === 'image') {
      const img = el('img', 'full'); img.src = fileUrl(slide.src); L.fg.appendChild(img);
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
