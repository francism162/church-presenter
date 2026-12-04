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

  function render(stage, state) {
    const theme = (state && state.theme) || {};
    stage.innerHTML = '';
    stage.style.background = theme.bg || '#000';
    const mode = state ? state.mode : 'clear';
    const slide = state && state.slide;

    if (mode === 'black') { stage.style.background = '#000'; return; }
    if (mode === 'logo') {
      stage.style.background = '#000';
      if (state.logo) { const img = el('img', 'logo'); img.src = fileUrl(state.logo); stage.appendChild(img); }
      return;
    }

    const isImage = slide && slide.type === 'image' && mode !== 'clear';
    if (!isImage && theme.bgImage) {
      const bg = el('div', 'bg'); bg.style.backgroundImage = `url("${fileUrl(theme.bgImage)}")`; stage.appendChild(bg);
      const dim = el('div', 'dim'); dim.style.opacity = theme.bgDim ?? 0.35; stage.appendChild(dim);
    }
    if (mode === 'clear' || !slide) return;

    if (slide.type === 'image') {
      stage.style.background = '#000';
      const img = el('img', 'full'); img.src = fileUrl(slide.src); stage.appendChild(img);
      return;
    }

    // Text slide (lyrics or Bible)
    const wrap = el('div', 'textwrap');
    wrap.style.fontFamily = `"${theme.font || 'Segoe UI'}", "Segoe UI", Arial, sans-serif`;
    wrap.style.color = theme.color || '#fff';
    wrap.style.textAlign = slide.align || theme.align || 'center';
    if (theme.shadow !== false) wrap.classList.add('shadow');
    stage.appendChild(wrap);

    const parts = [{ text: slide.text, footer: slide.footer, verseNums: slide.verseNums }];
    if (slide.second) parts.push(slide.second);
    const isBible = slide.kind === 'bible';
    parts.forEach((p, i) => {
      const area = el('div', 'area' + (parts.length > 1 ? ' half' : ''));
      const box = el('div', 'box', null);
      box.style.fontWeight = (theme.bold !== false && !isBible) ? '700' : (isBible ? '500' : '400');
      const txt = (theme.uppercase && !isBible) ? (p.text || '').toUpperCase() : (p.text || '');
      if (isBible && p.verseNums) {
        // Show small verse numbers inside text
        p.verseNums.forEach((v, j) => {
          if (v.n != null) { const sup = el('sup', 'vnum', String(v.n)); sup.style.color = theme.refColor || '#ffd479'; box.appendChild(sup); }
          box.appendChild(document.createTextNode(v.text + (j < p.verseNums.length - 1 ? ' ' : '')));
        });
      } else box.textContent = txt;
      if (isBible) box.style.textAlign = parts.length > 1 ? 'left' : 'center';
      area.appendChild(box);
      wrap.appendChild(area);
      if (p.footer) {
        const f = el('div', 'footer' + (isBible ? '' : ' small'), p.footer);
        f.style.color = theme.refColor || '#ffd479';
        wrap.appendChild(f);
      }
      if (i < parts.length - 1) wrap.appendChild(el('div', 'divider'));
    });
    // Fit after layout
    const maxF = (theme.maxFont || 100) * (parts.length > 1 ? 0.8 : 1);
    wrap.querySelectorAll('.box').forEach(b => fit(b, maxF, 18));
    // Use same size for both halves for a tidy look
    if (parts.length > 1) {
      const sizes = [...wrap.querySelectorAll('.box')].map(b => parseInt(b.style.fontSize));
      const m = Math.min(...sizes);
      wrap.querySelectorAll('.box').forEach(b => b.style.fontSize = m + 'px');
    }
  }

  root.SlideRender = { render, fileUrl };
})(window);
