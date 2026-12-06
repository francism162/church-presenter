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
