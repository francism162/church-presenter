// Used by "Save as PowerPoint": draws one slide's background, and measures its text boxes.
/* global SlideRender */
const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
function rgbHex(c) {
  const m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); if (!m) return '';
  return '#' + [m[1], m[2], m[3]].map(x => (+x).toString(16).padStart(2, '0')).join('');
}
window.exportRender = async function (slide) {
  slide = { ...slide, type: 'design', rev: Date.now() };
  const bg = document.getElementById('bg'), m = document.getElementById('m');
  bg._fgKey = m._fgKey = '';
  SlideRender.render(bg, { mode: 'clear', slide: { ...slide, els: [] }, static: true });
  await document.fonts.ready;
  SlideRender.render(m, { mode: 'normal', slide, static: true });
  await frame();
  const texts = {};
  m.querySelectorAll('.del-text').forEach(d => {
    const t = d.querySelector('.dtxt');
    const lines = [...t.children].map(div => {
      const segs = [];
      const walk = (n) => {
        if (n.nodeType === 3) {
          if (!n.nodeValue) return;
          const cs = getComputedStyle(n.parentElement);
          segs.push({ text: n.nodeValue, b: parseInt(cs.fontWeight) >= 600, i: cs.fontStyle === 'italic', u: !!n.parentElement.closest('u') || /underline/.test(n.parentElement.style.textDecoration || '') || /underline/.test(getComputedStyle(t).textDecorationLine), color: rgbHex(cs.color) });
        } else n.childNodes.forEach(walk);
      };
      walk(div);
      return segs;
    });
    texts[d.dataset.id] = { fs: parseFloat(d.dataset.fs || t.style.fontSize) || 60, lines };
  });
  await frame();
  return { texts };
};

// A picture cut to its box exactly as the slide shows it (never stretched), as something PowerPoint can open.
window.exportPicture = async function (e) {
  const blob = await (await fetch(SlideRender.fileUrl(e.src))).blob();
  const img = await createImageBitmap(blob);
  const c = document.createElement('canvas');
  const contain = e.fit === 'contain', box = e.w / e.h, ratio = img.width / img.height;
  let sw = img.width, sh = img.height, out = { x: e.x, y: e.y, w: e.w, h: e.h };
  if (contain) {
    if (ratio > box) { out.h = e.w / ratio; out.y += (e.h - out.h) / 2; } else { out.w = e.h * ratio; out.x += (e.w - out.w) / 2; }
  } else if (ratio > box) sw = sh * box; else sh = sw / box;
  const [px, py] = e.pos || [50, 50], sx = (img.width - sw) * px / 100, sy = (img.height - sh) * py / 100;
  const k = Math.min(1, 1920 / sw, 1.5 * out.w / sw);
  c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k));
  const g = c.getContext('2d'), r = Math.min(e.radius || 0, out.w / 2, out.h / 2) * c.width / out.w;
  if (r > 0) { g.beginPath(); g.roundRect(0, 0, c.width, c.height, r); g.clip(); }
  g.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);
  const seeThrough = r > 0 || /png|webp|gif|svg/.test(blob.type) && !/^stock:/.test(e.src);
  return { ...out, data: seeThrough ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.88) };
};

// Used by the Worship tab's "Save as PowerPoint": draws one song slide the way the projector shows it.
// Returns the text boxes (position, font, size, colour) so they stay editable in PowerPoint.
window.exportSongRender = async function (slide, theme) {
  const bg = document.getElementById('bg'), m = document.getElementById('m');
  bg._fgKey = m._fgKey = '';
  SlideRender.render(bg, { mode: 'clear', slide: { ...slide, text: '' }, theme, static: true });
  await document.fonts.ready;
  SlideRender.render(m, { mode: 'normal', slide, theme, static: true });
  await frame();
  const origin = m.getBoundingClientRect();
  const boxes = [];
  const add = (node, area, kind) => {
    if (!node || !node.textContent.trim()) return;
    const cs = getComputedStyle(node);
    const r = (area || node).getBoundingClientRect();
    const fs = parseFloat(cs.fontSize) || 60;
    const lh = parseFloat(cs.lineHeight);
    boxes.push({
      kind, text: node.textContent, x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height, fs,
      lh: lh && isFinite(lh) ? lh / fs : 1.22, font: (cs.fontFamily.split(',')[0] || 'Segoe UI').replace(/["']/g, '').trim(),
      bold: parseInt(cs.fontWeight) >= 600, color: rgbHex(cs.color) || '#ffffff', opacity: parseFloat(cs.opacity) || 1,
      align: cs.textAlign === 'start' ? 'left' : cs.textAlign === 'end' ? 'right' : cs.textAlign,
      shadow: !!(cs.textShadow && cs.textShadow !== 'none'),
    });
  };
  m.querySelectorAll('.cardhead').forEach(n => add(n, null, 'head'));
  m.querySelectorAll('.area').forEach(a => add(a.querySelector('.box'), a, 'main'));
  m.querySelectorAll('.cardsub, .footer').forEach(n => add(n, null, 'sub'));
  await frame();
  return { boxes };
};
