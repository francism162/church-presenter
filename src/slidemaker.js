// Slide Maker: build simple sermon slides inside Praisenter (PPT tab).
/* global extrasReady, Pictures, WordOutline, Sermon, SlideRender, Backgrounds, S, bridge, toast, esc, FONTS, showItem, goLive, pushOutput, libAddFile, libFindPath, renderMediaList, getVerses, ensureStructure, langOf, refText, openSettings */
const SM = (() => {
  const W = 1920, H = 1080;
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  let deck = null, path = null, cur = 0, sel = null, editing = null, editSnap = null;
  let dirty = false, scale = 0.5, hist = [], redo = [], lastPush = 0, saveTimer = null, thumbTimer = null, clip = null;

  // ---------------------------------------------------------------- deck helpers
  const DEFAULT_MIN = 40;
  function newDeck(title) {
    const d = { format: 'praisenter-slides', version: 1, title: title || 'New Sermon', design: 'navy', minFont: DEFAULT_MIN, slides: [] };
    d.slides.push(Sermon.makeSlide('title', { kicker: 'Sunday Message', title: d.title, sub: "Preacher's name · " + new Date().toLocaleDateString() }, d.design));
    return d;
  }
  const slide = () => deck.slides[cur];
  const elById = (id) => slide() && slide().els.find(e => e.id === id);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  function withNewIds(s) { const c = clone(s); c.id = Sermon.uid(); c.rev = 1; c.els.forEach(e => { e.id = Sermon.uid(); }); return c; }
  const plain = (html) => { const d = document.createElement('div'); d.innerHTML = SlideRender.cleanHtml(html); return [...d.children].map(x => x.textContent).join('\n'); };
  function slideLabel(s, i) {
    const t = (s.els || []).filter(e => e.type === 'text').map(e => plain(e.html).replace(/\s+/g, ' ').trim()).find(Boolean) || '';
    return t.length > 38 ? t.slice(0, 36) + '…' : (t || 'Slide ' + (i + 1));
  }
  // The slides as the projector shows them
  function deckItem(d, file) {
    const slides = d.slides.map((s, i) => ({ ...s, type: 'design', minFont: d.minFont || 0, label: slideLabel(s, i) }));
    const title = d.title || (file ? file.split(/[\\/]/).pop().replace(/\.sermon$/i, '') : 'Slides');
    return { title, sub: 'Made in Praisenter · ✎ Edit slides to change them', kind: 'deck', deck: d, slides, theme: S.settings.bibleTheme, path: file || null, source: file ? { type: 'media', path: file, title } : null };
  }

  // ---------------------------------------------------------------- history
  const snapshot = () => JSON.stringify({ deck, cur });
  function pushUndo(snap) { hist.push(snap || snapshot()); if (hist.length > 60) hist.shift(); redo = []; lastPush = Date.now(); updBar(); }
  function pushUndoSoft() { if (Date.now() - lastPush > 700) pushUndo(); lastPush = Date.now(); }
  function restore(str) { const o = JSON.parse(str); deck = o.deck; cur = Math.min(o.cur, deck.slides.length - 1); sel = null; editing = null; deck.slides.forEach(s => s.rev = (s.rev || 0) + 1); changed(true); }
  function undo() { endEdit(); if (!hist.length) return; redo.push(snapshot()); restore(hist.pop()); }
  function redoIt() { endEdit(); if (!redo.length) return; hist.push(snapshot()); restore(redo.pop()); }

  // something changed: redraw and save soon
  function changed(all) {
    if (slide()) slide().rev = (slide().rev || 0) + 1;
    dirty = true;
    drawCanvas();
    if (all) renderThumbs(); else { clearTimeout(thumbTimer); thumbTimer = setTimeout(() => renderThumb(cur), 250); }
    renderProps();
    updBar();
    if (path) { clearTimeout(saveTimer); saveTimer = setTimeout(() => save(false), 1500); }
  }
  function updBar() {
    $('#smUndo').disabled = !hist.length; $('#smRedo').disabled = !redo.length;
    $('#smStatus').textContent = !path ? 'Not saved yet' : dirty ? 'Saving…' : 'All changes saved';
  }

  // ---------------------------------------------------------------- canvas
  function fitCanvas() {
    const wrap = $('#smCanvasWrap'); if (!wrap.clientWidth) return;
    scale = Math.min((wrap.clientWidth - 30) / W, (wrap.clientHeight - 30) / H);
    const st = $('#smStage');
    st.style.transform = `scale(${scale})`;
    st.style.left = Math.round((wrap.clientWidth - W * scale) / 2) + 'px';
    st.style.top = Math.round((wrap.clientHeight - H * scale) / 2) + 'px';
    st.style.setProperty('--hs', (12 / scale) + 'px');
    st.style.setProperty('--bw', (1.5 / scale) + 'px');
  }
  function elsLayer() {
    const st = $('#smStage');
    let l = st.querySelector('.smels');
    if (!l) { l = document.createElement('div'); l.className = 'smels'; st.appendChild(l); bindCanvas(l); }
    return l;
  }
  function drawCanvas() {
    const st = $('#smStage'), s = slide(); if (!s) return;
    SlideRender.render(st, { mode: 'clear', slide: { type: 'design', id: 'bg', rev: JSON.stringify(s.bg), bg: s.bg, els: [] }, static: true });
    const l = elsLayer();
    if (editing) return;   // keep the box being typed in
    l.innerHTML = '';
    s.els.forEach(e => l.appendChild(SlideRender.buildEl(e)));
    SlideRender.fitAll(l, s.els, deck.minFont);
    drawSel();
    const over = l.querySelectorAll('.del.over').length;
    $('#smWarn').classList.toggle('hidden', !over);
  }
  function refitOne(e) {
    const l = elsLayer();
    SlideRender.fitAll(l, [e], deck.minFont);
    const over = l.querySelectorAll('.del.over').length;
    $('#smWarn').classList.toggle('hidden', !over);
  }
  function redrawOne(e) {
    const l = elsLayer(), old = l.querySelector(`.del[data-id="${e.id}"]`);
    const n = SlideRender.buildEl(e);
    if (old) old.replaceWith(n); else l.appendChild(n);
    refitOne(e);
    drawSel();
  }
  function drawSel() {
    const l = elsLayer();
    l.querySelectorAll('.smsel, .smguide').forEach(x => x.remove());
    const e = sel && elById(sel); if (!e) return;
    const b = document.createElement('div'); b.className = 'smsel' + (editing ? ' editing' : '');
    Object.assign(b.style, { left: e.x + 'px', top: e.y + 'px', width: e.w + 'px', height: (e.shape === 'line' ? Math.max(2, e.h) : e.h) + 'px' });
    const hs = e.shape === 'line' ? ['w', 'e'] : ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];
    if (!editing) hs.forEach(h => { const d = document.createElement('div'); d.className = 'smh h-' + h; d.dataset.h = h; b.appendChild(d); });
    l.appendChild(b);
  }
  function select(id) {
    if (editing && editing !== id) endEdit();
    sel = id; drawSel(); renderProps();
  }

  // dragging, resizing, snapping
  function guides(xs, ys) {
    const l = elsLayer();
    l.querySelectorAll('.smguide').forEach(x => x.remove());
    xs.forEach(x => { const g = document.createElement('div'); g.className = 'smguide v'; g.style.left = x + 'px'; l.appendChild(g); });
    ys.forEach(y => { const g = document.createElement('div'); g.className = 'smguide h'; g.style.top = y + 'px'; l.appendChild(g); });
  }
  function snapMove(e, nx, ny) {
    const T = 10 / Math.max(scale, 0.2) * 0.5 + 4;
    const others = slide().els.filter(o => o.id !== e.id);
    const tx = [0, W / 2, W, 140, W - 140, ...others.flatMap(o => [o.x, o.x + o.w / 2, o.x + o.w])];
    const ty = [0, H / 2, H, ...others.flatMap(o => [o.y, o.y + o.h / 2, o.y + o.h])];
    const gx = [], gy = [];
    let best = T + 1;
    for (const [off, k] of [[0, 'l'], [e.w / 2, 'c'], [e.w, 'r']]) for (const t of tx) { const d = Math.abs(nx + off - t); if (d < best) { best = d; gx[0] = t; nx = t - off; } }
    best = T + 1;
    for (const off of [0, e.h / 2, e.h]) for (const t of ty) { const d = Math.abs(ny + off - t); if (d < best) { best = d; gy[0] = t; ny = t - off; } }
    return { nx, ny, gx: gx.filter(x => x != null), gy: gy.filter(x => x != null) };
  }
  function bindCanvas(l) {
    l.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const h = ev.target.closest('.smh');
      const d = ev.target.closest('.del');
      if (editing && d && d.dataset.id === editing) return;      // clicking inside the text being typed
      if (!h && !d) { select(null); return; }
      const e = h ? elById(sel) : elById(d.dataset.id);
      if (!e) return;
      if (!h) select(e.id);
      ev.preventDefault();
      const sx = ev.clientX, sy = ev.clientY, o = { x: e.x, y: e.y, w: e.w, h: e.h };
      const before = snapshot(); let moved = false;
      const node = () => l.querySelector(`.del[data-id="${e.id}"]`);
      const onMove = (mv) => {
        const dx = (mv.clientX - sx) / scale, dy = (mv.clientY - sy) / scale;
        if (!moved && Math.abs(dx) + Math.abs(dy) < 3) return;
        moved = true;
        if (!h) {
          let nx = Math.round(o.x + dx), ny = Math.round(o.y + dy), gx = [], gy = [];
          if (!mv.altKey) ({ nx, ny, gx, gy } = snapMove(e, nx, ny));
          e.x = nx; e.y = ny;
          const n = node(); if (n) { n.style.left = e.x + 'px'; n.style.top = e.y + 'px'; }
          drawSel(); guides(gx, gy);
        } else {
          const k = h.dataset.h; let { x, y, w, h: hh } = o;
          if (k.includes('e')) w = o.w + dx;
          if (k.includes('s')) hh = o.h + dy;
          if (k.includes('w')) { w = o.w - dx; x = o.x + dx; }
          if (k.includes('n')) { hh = o.h - dy; y = o.y + dy; }
          const keep = (e.type === 'image' || e.shape === 'ellipse') !== mv.shiftKey && k.length === 2;
          if (keep) { const r = o.w / o.h; if (w / hh > r) { w = hh * r; } else { hh = w / r; } if (k.includes('w')) x = o.x + o.w - w; if (k.includes('n')) y = o.y + o.h - hh; }
          const minS = 24;
          if (w < minS) { if (k.includes('w')) x -= minS - w; w = minS; }
          if (hh < (e.shape === 'line' ? 2 : minS)) { if (k.includes('n')) y -= minS - hh; hh = e.shape === 'line' ? Math.max(2, hh) : minS; }
          Object.assign(e, { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(hh) });
          redrawOne(e);
        }
      };
      const onUp = () => {
        window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp);
        l.querySelectorAll('.smguide').forEach(x => x.remove());
        if (moved) { pushUndo(before); changed(); }
      };
      window.addEventListener('pointermove', onMove); window.addEventListener('pointerup', onUp);
    });
    l.addEventListener('dblclick', (ev) => {
      const d = ev.target.closest('.del-text'); if (!d) return;
      beginEdit(d.dataset.id, ev);
    });
  }

  // ---------------------------------------------------------------- typing in a text box
  let savedRange = null;
  function beginEdit(id, ev) {
    const e = elById(id); if (!e || e.type !== 'text') return;
    if (editing) endEdit();
    sel = id; editing = id; editSnap = snapshot();
    const n = elsLayer().querySelector(`.del[data-id="${id}"]`); const t = n.querySelector('.dtxt');
    n.classList.add('typing');
    t.contentEditable = 'true'; t.spellcheck = true;
    try { document.execCommand('styleWithCSS', false, true); document.execCommand('defaultParagraphSeparator', false, 'div'); } catch {}
    t.focus();
    // put the cursor where the person clicked (or select everything for new boxes)
    const r = document.createRange();
    if (ev && document.caretRangeFromPoint) { const cr = document.caretRangeFromPoint(ev.clientX, ev.clientY); if (cr && t.contains(cr.startContainer)) { r.setStart(cr.startContainer, cr.startOffset); r.collapse(true); } else { r.selectNodeContents(t); r.collapse(false); } }
    else r.selectNodeContents(t);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    t.oninput = () => { refitOne(e); };
    t.onpaste = (pe) => { pe.preventDefault(); const txt = (pe.clipboardData || window.clipboardData).getData('text/plain'); document.execCommand('insertText', false, txt); };
    drawSel(); renderProps();
  }
  function endEdit() {
    if (!editing) return;
    const id = editing; editing = null;
    const e = elById(id);
    const n = elsLayer().querySelector(`.del[data-id="${id}"]`);
    if (e && n) {
      const t = n.querySelector('.dtxt');
      const html = SlideRender.cleanHtml(t.innerHTML) || '<div><br></div>';
      if (html !== SlideRender.cleanHtml(e.html || '')) { e.html = html; pushUndo(editSnap); changed(); return; }
    }
    drawCanvas(); renderProps();
  }
  document.addEventListener('selectionchange', () => {
    if (!editing) return;
    const s = getSelection(); if (!s.rangeCount) return;
    const n = elsLayer().querySelector(`.del[data-id="${editing}"] .dtxt`);
    if (n && n.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange();
  });
  function hasTextSelection() {
    if (!editing || !savedRange || savedRange.collapsed) return false;
    const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange);
    return true;
  }

  // ---------------------------------------------------------------- slide list (left)
  function thumbStage(holder, s) {
    holder.innerHTML = '';
    const st = document.createElement('div'); st.className = 'stage'; holder.appendChild(st);
    st.style.transform = `scale(${(holder.clientWidth || 196) / W})`;
    SlideRender.render(st, { mode: 'normal', slide: { ...s, type: 'design', minFont: deck.minFont }, static: true });
    return st;
  }
  function renderThumb(i) {
    const box = $$('#smThumbs .smthumb')[i]; if (!box) return renderThumbs();
    const st = thumbStage(box.querySelector('.tpv'), deck.slides[i]);
    markOver(box, st, deck.slides[i]);
    $('#smOverCount').textContent = overCount() ? `⚠ ${overCount()} slide(s) have too much text` : '';
  }
  // slides whose main text can be cut in two automatically
  const SPLITTABLE = ['text', 'verse', 'question', 'statement', 'quote', 'content', 'points', undefined];
  // boxes that may grow when the smallest text size needs more room
  const GROWABLE = ['kicker', 'btitle', 'cref', 'clabel', 'bandsub', 'header', 'title', 'sub', 'ref', 'label', 'softtxt'];
  function markOver(t, st, s) {
    t.classList.toggle('over', !!st.querySelector('.del.over'));
    const m = mainText(s);
    // title and big-heading slides are never cut automatically
    t.dataset.mainOver = m && SPLITTABLE.includes(s.kind) && st.querySelector(`.del.over[data-id="${m.id}"]`) ? '1' : '';
  }
  function overCount() { return $$('#smThumbs .smthumb.over').length; }
  let dragFrom = null;
  function renderThumbs() {
    const box = $('#smThumbs'); box.innerHTML = '';
    deck.slides.forEach((s, i) => {
      const t = document.createElement('div'); t.className = 'smthumb' + (i === cur ? ' sel' : ''); t.draggable = true;
      t.innerHTML = `<span class="n">${i + 1}</span><div class="tpv"></div>`;
      t.onclick = () => go(i);
      t.ondragstart = (e) => { dragFrom = i; e.dataTransfer.effectAllowed = 'move'; };
      t.ondragover = (e) => { e.preventDefault(); t.classList.add('dropbefore'); };
      t.ondragleave = () => t.classList.remove('dropbefore');
      t.ondrop = (e) => { e.preventDefault(); t.classList.remove('dropbefore'); if (dragFrom == null || dragFrom === i) return; moveSlide(dragFrom, i); dragFrom = null; };
      box.appendChild(t);
      const st = thumbStage(t.querySelector('.tpv'), s);
      markOver(t, st, s);
    });
    $('#smOverCount').textContent = overCount() ? `⚠ ${overCount()} slide(s) have too much text` : '';
    const selT = box.children[cur]; if (selT) selT.scrollIntoView({ block: 'nearest' });
  }
  function go(i) {
    endEdit();
    cur = Math.max(0, Math.min(deck.slides.length - 1, i)); sel = null;
    $$('#smThumbs .smthumb').forEach((t, k) => t.classList.toggle('sel', k === cur));
    const t = $$('#smThumbs .smthumb')[cur]; if (t) t.scrollIntoView({ block: 'nearest' });
    $('#smNotes').value = slide().notes || '';
    drawCanvas(); renderProps();
  }
  function moveSlide(from, to) {
    pushUndo();
    const [s] = deck.slides.splice(from, 1); deck.slides.splice(to, 0, s);
    cur = to; changed(true); go(cur);
  }
  function addSlide(layout, place) {
    endEdit(); pushUndo();
    const P = {
      title: { kicker: 'Sunday Message', title: 'Sermon Title', sub: "Preacher's name · Date" }, section: { kicker: 'Point 1', title: 'Main point', sub: 'Supporting verses' },
      overview: { kicker: 'Sermon overview', title: 'Big Idea & Main Truth', text: 'The big idea of the sermon in one sentence.', cards: [1, 2, 3].map(n => ({ label: n + '. Label', title: 'Main point ' + n, text: 'Verse references' })) },
      cards: { kicker: 'Point 1', title: 'Heading', cards: [1, 2, 3].map(n => ({ label: String(n), title: 'Idea ' + n, text: '' })) },
      list: { kicker: 'Point 1', title: 'Heading', items: ['First point', 'Second point', 'Third point'] },
      text: { kicker: 'Point 1', title: 'Heading', lead: 'Lead words', text: 'Type your text here.', verses: 'Book 1:1 • Book 2:2' },
      verse: { kicker: 'Scripture', title: 'Book 1:1', text: 'Type the verse here', ref: 'Book 1:1' },
      question: { kicker: 'Discussion & reflection', title: 'Reflection Questions', label: 'Question 1', text: 'Type the question here?' },
      compare: { kicker: 'Point 1', title: 'Heading', left: { label: 'Before', title: 'Title', text: 'Text' }, right: { label: 'After', title: 'Title', text: 'Text' } },
      steps: { kicker: 'Point 1', title: 'Heading', items: ['First step', 'Second step', 'Third step'] },
      bigword: { kicker: 'Point 1', title: 'Grace', text: 'One short line that explains the word.' },
      statement: { text: 'A short, strong sentence.' }, quote: { text: 'Type the quote here', by: 'Name' }, blank: {},
    }[layout] || {};
    if (place) {
      // a preset with a picture: a sample picture is already there, one click changes it
      if (layout === 'text' && (place === 'wide' || place === 'strip')) delete P.verses;
      const x = Pictures.pick({ title: 'sunrise', section: 'mountains', verse: 'bible', list: 'path', quote: 'candles', statement: 'light', question: 'friends', bigword: 'sky' }[layout] || 'cross', '', usedPictures(), place === 'wide' || place === 'strip');
      if (x) P.pic = { src: x.src, place };
    }
    const s = Sermon.makeSlide(layout, P, deck.design);
    deck.slides.splice(cur + 1, 0, s); cur++;
    changed(true); go(cur);
  }
  function dupSlide() { endEdit(); pushUndo(); deck.slides.splice(cur + 1, 0, withNewIds(slide())); cur++; changed(true); go(cur); }
  function delSlide() {
    endEdit();
    if (deck.slides.length === 1) { pushUndo(); deck.slides[0] = Sermon.makeSlide('blank', {}, deck.design); changed(true); go(0); return; }
    pushUndo(); deck.slides.splice(cur, 1); cur = Math.min(cur, deck.slides.length - 1); changed(true); go(cur);
  }

  // Too much text for the smallest size: split the slide in two, at a sentence (or between points)
  // the main text of a slide: the body or verse text if there is one, otherwise the longest text
  function mainText(s) {
    const texts = s.els.filter(e => e.type === 'text');
    const pri = (e) => (['body', 'verse', 'ink', 'inkQuote', 'ibig'].includes(e.role) ? 1000 : 0) + Sermon.wordsOf(plain(e.html));
    return texts.slice().sort((a, b) => pri(b) - pri(a))[0] || null;
  }
  function splitSlideAt(i) {
    const s = deck.slides[i];
    const main = mainText(s);
    if (!main) return false;
    const box = document.createElement('div'); box.innerHTML = SlideRender.cleanHtml(main.html);
    const rows = [...box.children].map(x => x.innerHTML).filter(x => x && x !== '<br>');
    let parts;
    if (rows.length > 1) {
      const half = Math.ceil(rows.length / 2);
      parts = [rows.slice(0, half), rows.slice(half)].map(g => g.map(r => `<div>${r}</div>`).join(''));
    } else {
      let txt = plain(main.html).replace(/\s+/g, ' ').trim();
      const quoted = /^“.*”$/.test(txt); if (quoted) txt = txt.slice(1, -1);
      const words = Sermon.wordsOf(txt); if (words < 4) return false;
      const chunks = Sermon.chunkSentences(txt, Math.ceil(words / 2));
      if (chunks.length < 2) return false;
      const half = Math.ceil(chunks.length / 2);
      parts = [chunks.slice(0, half).join(' '), chunks.slice(half).join(' ')].map(t => `<div>${esc(quoted ? '“' + t + '”' : t)}</div>`);
    }
    const idx = s.els.indexOf(main);
    const copies = parts.map(p => { const c = withNewIds(s); c.els[idx].html = p; return c; });
    deck.slides.splice(i, 1, ...copies);
    return true;
  }
  // Small boxes (heading, reference, title) that are too small for the smallest text size grow,
  // and the text below or above them makes room.
  function growBoxes(i) {
    const s = deck.slides[i], m = mainText(s);
    const th = $$('#smThumbs .smthumb')[i]; if (!th) return false;
    let did = false;
    th.querySelectorAll('.del.over').forEach(n => {
      const e = s.els.find(x => x.id === n.dataset.id);
      if (!e || (e === m && SPLITTABLE.includes(s.kind)) || (!GROWABLE.includes(e.role) && e !== m)) return;
      const t = n.querySelector('.dtxt'); const cs = getComputedStyle(n);
      const need = Math.ceil(t.scrollHeight + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + 4);
      const d = need - e.h; if (d <= 0) return;
      const top = e.y, bottom = e.y + e.h;
      if (e.y + e.h / 2 < H / 2) {
        e.h = need;
        s.els.forEach(o => { if (o !== e && o.y >= bottom - 1) { o.y += d; if (o.type === 'text') o.h = Math.max(80, o.h - d); } });
      } else {
        e.y = Math.max(0, e.y - d); e.h = need;
        s.els.forEach(o => { if (o !== e && o.y + o.h <= top + 1) { if (o.type === 'text') o.h = Math.max(80, o.h - d); else o.y -= d; } });
      }
      did = true;
    });
    if (did) s.rev = (s.rev || 0) + 1;
    return did;
  }
  // keep splitting until every slide fits at the smallest text size
  function fixOverflow(range) {
    let guard = 0, fixed = 0;
    renderThumbs();
    let grew = false;
    $$('#smThumbs .smthumb').forEach((t, i) => { if (t.classList.contains('over') && (!range || (i >= range[0] && i < range[1]))) grew = growBoxes(i) || grew; });
    if (grew) renderThumbs();
    while (guard++ < 6) {
      const over = $$('#smThumbs .smthumb').map((t, i) => t.dataset.mainOver ? i : -1).filter(i => i >= 0 && (!range || (i >= range[0] && i < range[1] + fixed)));
      if (!over.length) break;
      let did = false;
      for (const i of over.reverse()) if (splitSlideAt(i)) { did = true; fixed++; }
      if (!did) break;
      renderThumbs();
    }
    return fixed;
  }

  // ---------------------------------------------------------------- properties panel (right)
  const SW = ['#ffffff', '#000000', '#ffd479', '#ff9466', '#e74c3c', '#8fd8ff', '#1d63d8', '#b9f2a8', '#e4c6ff', '#33240f'];
  function swatches(k) { return `<div class="smsw" data-k="${k}">` + SW.map(c => `<span style="background:${c}" data-c="${c}"></span>`).join('') + `<input type="color" data-k="${k}"></div>`; }
  let sliding = false;       // a slider in the panel is being dragged: do not rebuild the panel under the mouse
  function renderProps() {
    const p = $('#smProps'); if (!deck || sliding) return;
    const e = sel && elById(sel);
    const fontOpts = FONTS.map(f => `<option style="font-family:'${f}'">${f}</option>`).join('');
    const arrange = `<h4>Arrange</h4><div class="row">
      <button class="btn small" data-a="front">⬆ To front</button><button class="btn small" data-a="back">⬇ To back</button>
      <button class="btn small" data-a="cx" title="Centre left-right">↔ Centre</button><button class="btn small" data-a="cy" title="Centre top-bottom">↕ Middle</button></div>
      <div class="row"><button class="btn small" data-a="dup">⧉ Duplicate</button><button class="btn small" data-a="copy">Copy</button><button class="btn small danger" data-a="del">🗑 Delete</button></div>
      <p class="hint">Drag to move (hold Alt to stop snapping). Drag the corners to resize. Arrow keys move it a little.</p>`;
    if (!e) {
      const pl = slide().plan, hasPic = slidePic(slide());
      const picPart = pl && Sermon.canPic(pl.layout) ? `<h4>Picture on this slide</h4>${placeButtons(hasPic && pl.pic ? pl.pic.place : '')}
        ${hasPic ? '<div class="row"><button class="btn small" data-a="picchange">🖼 Change picture…</button><button class="btn small" data-a="picoff">Remove picture</button></div>' : '<p class="hint">Click where the picture should be, then choose one.</p>'}` : '';
      p.innerHTML = `<h4>Slide background</h4><div class="smbg" id="smBgGrid"></div>
        <div class="row"><label>Plain colour<input type="color" data-k="bgc"></label><button class="btn small" data-a="bgpic">🖼 Picture…</button></div>
        <label>Darken background<input type="range" data-k="bgDim" min="0" max="0.85" step="0.05"></label>
        <button class="btn small" data-a="bgall">Use this background on all slides</button>
        ${picPart}
        <h4>Layout</h4><p class="hint">Click a text box, shape or picture on the slide to change it. Double-click text to type.</p>
        <button class="btn small" data-a="relayout">✨ Re-apply the design to this slide</button>`;
      buildBgGrid();
      const s = slide();
      p.querySelectorAll('[data-place]').forEach(b => { b.onclick = () => { const o = slidePic(s); if (o) setSlidePicture(o.src, b.dataset.place); else choosePicture(src => setSlidePicture(src, b.dataset.place)); }; });
      if (hasPic && picPart) {
        p.querySelector('[data-a=picchange]').onclick = () => choosePicture(src => { sel = hasPic.id; changePicture(src); sel = null; drawSel(); renderProps(); }, hasPic.src);
        p.querySelector('[data-a=picoff]').onclick = () => setSlidePicture(null);
      }
      p.querySelector('[data-k=bgc]').value = (s.bg && s.bg.bg) || '#000000';
      p.querySelector('[data-k=bgDim]').value = (s.bg && s.bg.bgDim) || 0;
      p.querySelector('[data-k=bgc]').oninput = (ev) => { pushUndoSoft(); s.bg = { ...s.bg, background: 'solid', bg: ev.target.value }; changed(); };
      p.querySelector('[data-k=bgDim]').oninput = (ev) => { pushUndoSoft(); s.bg = { ...s.bg, bgDim: parseFloat(ev.target.value) }; changed(); };
      p.querySelector('[data-a=bgpic]').onclick = () => choosePicture(url => { pushUndo(); s.bg = { background: 'image', bgImage: url, bgDim: 0.35 }; changed(); }, s.bg && s.bg.bgImage);
      p.querySelector('[data-a=bgall]').onclick = () => { pushUndo(); deck.slides.forEach(x => { x.bg = clone(s.bg); x.rev = (x.rev || 0) + 1; }); changed(true); toast('Background used on all slides'); };
      p.querySelector('[data-a=relayout]').onclick = () => { pushUndo(); Sermon.applyDesign(s, deck.design); changed(); };
      return;
    }
    if (e.type === 'text') {
      p.innerHTML = `<h4>Text ${editing ? '<span class="hint">(typing: select words to change only those)</span>' : ''}</h4>
        <label>Font<select data-k="font">${fontOpts}</select></label>
        <div class="row"><label>Size<span class="row"><button class="btn small" data-a="smaller">A−</button><input type="number" data-k="size" min="8" max="300" style="width:70px"><button class="btn small" data-a="bigger">A+</button></span></label></div>
        <label class="check"><input type="checkbox" data-k="fit"> Shrink text to fit the box (never below the smallest size)</label>
        <div class="row smfmt">
          <button class="btn small" data-a="bold" title="Bold"><b>B</b></button><button class="btn small" data-a="italic" title="Italic"><i>I</i></button><button class="btn small" data-a="underline" title="Underline"><u>U</u></button>
          <span class="sep"></span>
          <button class="btn small" data-al="left" title="Left">Left</button><button class="btn small" data-al="center" title="Centre">Centre</button><button class="btn small" data-al="right" title="Right">Right</button>
        </div>
        <div class="row smfmt"><span class="hint">Up/down:</span><button class="btn small" data-va="top">Top</button><button class="btn small" data-va="middle">Middle</button><button class="btn small" data-va="bottom">Bottom</button></div>
        <div class="row smfmt"><span class="hint">List:</span><button class="btn small" data-li="">None</button><button class="btn small" data-li="bullet">• Bullets</button><button class="btn small" data-li="number">1. Numbers</button></div>
        <label>Text colour</label>${swatches('color')}
        <label>Line spacing<input type="range" data-k="lh" min="0.9" max="2" step="0.05"></label>
        <div class="row"><label class="check"><input type="checkbox" data-k="caps"> ALL CAPS</label><label class="check"><input type="checkbox" data-k="shadow"> Shadow</label></div>
        <h4>Box behind the text</h4>
        <div class="row"><label class="check"><input type="checkbox" data-k="hasFill"> Coloured box</label><input type="color" data-k="fill"></div>
        <label>See-through<input type="range" data-k="fillA" min="0.1" max="1" step="0.05"></label>
        <label>Round corners<input type="range" data-k="radius" min="0" max="80" step="2"></label>` + arrange;
      const q = (k) => p.querySelector(`[data-k="${k}"]`);
      q('font').value = e.font || 'Segoe UI'; q('size').value = e.size || 60; q('fit').checked = e.fit !== false;
      q('lh').value = e.lh || 1.25; q('caps').checked = !!e.caps; q('shadow').checked = !!e.shadow;
      q('hasFill').checked = !!e.fill; q('fill').value = e.fill || '#000000'; q('fillA').value = e.fillA ?? 0.6; q('radius').value = e.radius || 0;
      p.querySelector('.smsw input').value = /^#[0-9a-f]{6}$/i.test(e.color || '') ? e.color : '#ffffff';
      p.querySelectorAll('[data-al]').forEach(b => b.classList.toggle('on', (e.align || 'left') === b.dataset.al));
      p.querySelectorAll('[data-va]').forEach(b => b.classList.toggle('on', (e.valign || 'middle') === b.dataset.va));
      p.querySelectorAll('[data-li]').forEach(b => b.classList.toggle('on', (e.list || '') === b.dataset.li));
      ['bold', 'italic', 'underline'].forEach(k => p.querySelector(`[data-a=${k}]`).classList.toggle('on', !!e[k]));
      q('font').onchange = (ev) => set({ font: ev.target.value });
      q('size').oninput = (ev) => set({ size: Math.max(8, parseInt(ev.target.value) || 60) }, true);
      q('fit').onchange = (ev) => set({ fit: ev.target.checked });
      q('lh').oninput = (ev) => set({ lh: parseFloat(ev.target.value) }, true);
      q('caps').onchange = (ev) => set({ caps: ev.target.checked });
      q('shadow').onchange = (ev) => set({ shadow: ev.target.checked });
      q('hasFill').onchange = (ev) => set(ev.target.checked ? { fill: q('fill').value === '#000000' && !e.fill ? '#000000' : q('fill').value, fillA: e.fillA ?? 0.6, pad: 40, radius: e.radius ?? 20 } : { fill: '', pad: 0 });
      q('fill').oninput = (ev) => set({ fill: ev.target.value, pad: e.pad ?? 40 }, true);
      q('fillA').oninput = (ev) => set({ fillA: parseFloat(ev.target.value) }, true);
      q('radius').oninput = (ev) => set({ radius: parseInt(ev.target.value) }, true);
      p.querySelector('[data-a=smaller]').onclick = () => set({ size: Math.max(8, Math.round((e.size || 60) * 0.9)) });
      p.querySelector('[data-a=bigger]').onclick = () => set({ size: Math.round((e.size || 60) * 1.1) });
      ['bold', 'italic', 'underline'].forEach(k => {
        const b = p.querySelector(`[data-a=${k}]`);
        b.onmousedown = (ev) => ev.preventDefault();
        b.onclick = () => { if (hasTextSelection()) { document.execCommand(k); refitOne(e); } else set({ [k]: !e[k] }); };
      });
      p.querySelectorAll('[data-al]').forEach(b => { b.onmousedown = (ev) => ev.preventDefault(); b.onclick = () => set({ align: b.dataset.al }); });
      p.querySelectorAll('[data-va]').forEach(b => { b.onmousedown = (ev) => ev.preventDefault(); b.onclick = () => set({ valign: b.dataset.va }); });
      p.querySelectorAll('[data-li]').forEach(b => { b.onmousedown = (ev) => ev.preventDefault(); b.onclick = () => set({ list: b.dataset.li, gap: b.dataset.li ? 0.35 : 0 }); });
      const applyColor = (c) => { if (hasTextSelection()) { document.execCommand('foreColor', false, c); refitOne(e); } else set({ color: c, bulletColor: c === e.color ? e.bulletColor : e.bulletColor }, true); };
      p.querySelectorAll('.smsw span').forEach(sp => { sp.onmousedown = (ev) => ev.preventDefault(); sp.onclick = () => applyColor(sp.dataset.c); });
      p.querySelector('.smsw input').onchange = (ev) => applyColor(ev.target.value);
    } else if (e.type === 'shape') {
      const sh = e.shape || 'rect';
      p.innerHTML = `<h4>${{ rect: 'Box', round: 'Rounded box', ellipse: 'Circle', line: 'Line' }[sh] || 'Shape'}</h4>
        <label>Colour</label>${swatches('fill')}
        <label>See-through<input type="range" data-k="opacity" min="0.05" max="1" step="0.05"></label>
        ${sh !== 'line' ? `<div class="row"><label class="check"><input type="checkbox" data-k="hasStroke"> Border</label><input type="color" data-k="stroke"><label>Thickness<input type="range" data-k="strokeW" min="1" max="30" step="1"></label></div>` : '<label>Thickness<input type="range" data-k="h" min="2" max="40" step="1"></label>'}
        ${sh === 'rect' || sh === 'round' ? '<label>Round corners<input type="range" data-k="radius" min="0" max="200" step="2"></label>' : ''}
        ${sh !== 'line' ? '<label class="check"><input type="checkbox" data-k="nofill"> No colour inside (border only)</label>' : ''}` + arrange;
      const q = (k) => p.querySelector(`[data-k="${k}"]`);
      p.querySelector('.smsw input').value = /^#[0-9a-f]{6}$/i.test(e.fill || '') ? e.fill : '#ffffff';
      const pick = (c) => set({ fill: c }, true);
      p.querySelectorAll('.smsw span').forEach(sp => sp.onclick = () => pick(sp.dataset.c));
      p.querySelector('.smsw input').oninput = (ev) => pick(ev.target.value);
      q('opacity').value = e.opacity ?? 1; q('opacity').oninput = (ev) => set({ opacity: parseFloat(ev.target.value) }, true);
      if (q('hasStroke')) {
        q('hasStroke').checked = !!(e.stroke && e.strokeW); q('stroke').value = e.stroke || '#ffffff'; q('strokeW').value = e.strokeW || 6;
        q('hasStroke').onchange = (ev) => set(ev.target.checked ? { stroke: q('stroke').value, strokeW: parseInt(q('strokeW').value) } : { strokeW: 0 });
        q('stroke').oninput = (ev) => set({ stroke: ev.target.value, strokeW: e.strokeW || 6 }, true);
        q('strokeW').oninput = (ev) => set({ strokeW: parseInt(ev.target.value), stroke: e.stroke || '#ffffff' }, true);
        q('nofill').checked = e.fill === 'transparent';
        q('nofill').onchange = (ev) => set(ev.target.checked ? { fill: 'transparent', stroke: e.stroke || '#ffffff', strokeW: e.strokeW || 6 } : { fill: '#ffffff' });
      }
      if (q('h')) { q('h').value = e.h; q('h').oninput = (ev) => set({ h: parseInt(ev.target.value) }, true); }
      if (q('radius')) { q('radius').value = e.radius ?? (sh === 'round' ? 36 : 0); q('radius').oninput = (ev) => set({ radius: parseInt(ev.target.value), shape: parseInt(ev.target.value) ? 'round' : 'rect' }, true); }
    } else if (e.type === 'image') {
      const inPlan = e.role === 'pic' && slide().plan && slide().plan.pic && Sermon.canPic(slide().plan.layout);
      p.innerHTML = `<h4>Picture</h4>
        <div class="row"><button class="btn small primary" data-a="replace">🖼 Change picture…</button><button class="btn small" data-a="remove">Remove picture</button></div>
        ${inPlan ? '<label>Where the picture is</label>' + placeButtons(slide().plan.pic.place) : ''}
        <div class="row"><button class="btn small" data-fit="cover">Fill the box</button><button class="btn small" data-fit="contain">Show whole picture</button></div>
        ${(e.fit || 'cover') === 'cover' ? `<label>Move the picture inside the box: left / right<input type="range" data-k="px" min="0" max="100"></label>
        <label>up / down<input type="range" data-k="py" min="0" max="100"></label>` : ''}
        <label>See-through<input type="range" data-k="opacity" min="0.05" max="1" step="0.05"></label>
        <label>Round corners<input type="range" data-k="radius" min="0" max="300" step="2"></label>
        <div class="row"><label class="check"><input type="checkbox" data-k="hasStroke"> Border</label><input type="color" data-k="stroke"></div>
        <button class="btn small" data-a="asbg">Use as the slide background</button>` + arrange;
      const q = (k) => p.querySelector(`[data-k="${k}"]`);
      p.querySelectorAll('[data-fit]').forEach(b => { b.classList.toggle('on', (e.fit || 'cover') === b.dataset.fit); b.onclick = () => set({ fit: b.dataset.fit }); });
      q('opacity').value = e.opacity ?? 1; q('opacity').oninput = (ev) => set({ opacity: parseFloat(ev.target.value) }, true);
      q('radius').value = e.radius || 0; q('radius').oninput = (ev) => set({ radius: parseInt(ev.target.value) }, true);
      q('hasStroke').checked = !!e.strokeW; q('stroke').value = e.stroke || '#ffffff';
      q('hasStroke').onchange = (ev) => set({ strokeW: ev.target.checked ? 8 : 0, stroke: q('stroke').value });
      q('stroke').oninput = (ev) => set({ stroke: ev.target.value, strokeW: e.strokeW || 8 }, true);
      const pos = e.pos || [50, 50];
      const move = (np) => { if (inPlan) slide().plan.pic.pos = np; set({ pos: np }, true); };
      if (q('px')) { q('px').value = pos[0]; q('py').value = pos[1]; q('px').oninput = (ev) => move([+ev.target.value, (e.pos || pos)[1]]); q('py').oninput = (ev) => move([(e.pos || pos)[0], +ev.target.value]); }
      p.querySelectorAll('[data-place]').forEach(b => { b.onclick = () => setSlidePicture(e.src, b.dataset.place); });
      p.querySelector('[data-a=replace]').onclick = () => choosePicture(changePicture, e.src);
      p.querySelector('[data-a=remove]').onclick = () => { if (!(inPlan && setSlidePicture(null))) deleteEl(); };
      p.querySelector('[data-a=asbg]').onclick = () => { pushUndo(); slide().bg = { background: 'image', bgImage: e.src, bgDim: 0.35 }; slide().els = slide().els.filter(x => x !== e); sel = null; changed(); };
    }
    p.querySelectorAll('[data-a]').forEach(b => {
      const a = b.dataset.a; if (b.onclick) return;
      const acts = {
        front: () => { pushUndo(); const s = slide(); s.els = s.els.filter(x => x !== e).concat(e); changed(); },
        back: () => { pushUndo(); const s = slide(); s.els = [e].concat(s.els.filter(x => x !== e)); changed(); },
        cx: () => set({ x: Math.round((W - e.w) / 2) }), cy: () => set({ y: Math.round((H - e.h) / 2) }),
        dup: () => duplicateEl(), copy: () => { clip = clone(e); toast('Copied. Press Ctrl+V on any slide to paste.'); }, del: () => deleteEl(),
      };
      if (acts[a]) b.onclick = acts[a];
    });
  }
  // another picture in the same box
  function changePicture(src) {
    const e = sel && elById(sel); if (!e) return;
    const s = slide(), pos = Pictures.posFor(src, e.w, e.h);
    pushUndo();
    if (e.role === 'pic' && s.plan && s.plan.pic) s.plan.pic = { src, place: s.plan.pic.place };
    e.src = src; if (pos) e.pos = pos; else delete e.pos;
    changed();
  }
  // change the selected element
  function set(patch, soft) {
    const e = sel && elById(sel); if (!e) return;
    if (soft) pushUndoSoft(); else pushUndo();
    Object.assign(e, patch);
    if (editing) { redrawEditing(e); dirty = true; slide().rev++; return; }
    changed();
  }
  // style change while typing: keep the typed text and cursor
  function redrawEditing(e) {
    const n = elsLayer().querySelector(`.del[data-id="${e.id}"]`); if (!n) return;
    const t = n.querySelector('.dtxt');
    e.html = SlideRender.cleanHtml(t.innerHTML);
    const fresh = SlideRender.buildEl(e);
    n.setAttribute('style', fresh.getAttribute('style'));
    const ft = fresh.querySelector('.dtxt');
    t.setAttribute('style', ft.getAttribute('style')); t.className = ft.className;
    refitOne(e);
    renderProps();
  }
  function deleteEl() { const s = slide(); if (!sel) return; pushUndo(); s.els = s.els.filter(x => x.id !== sel); sel = null; editing = null; changed(); }
  function duplicateEl(src) {
    const e = src || (sel && elById(sel)); if (!e) return;
    pushUndo();
    const c = clone(e); c.id = Sermon.uid(); if (!src) { c.x += 30; c.y += 30; }
    slide().els.push(c); sel = c.id; changed();
  }
  let bgTiles = null;
  function buildBgGrid() {
    const g = $('#smBgGrid'); if (!g) return;
    if (!bgTiles) {
      bgTiles = document.createElement('div'); bgTiles.className = 'bggrid smbgtiles';
      let lastGroup = null;
      for (const b of Backgrounds.LIST) {
        if (b.id === 'solid') continue;
        if ((b.group || '') !== lastGroup) { lastGroup = b.group || ''; const hd = document.createElement('div'); hd.className = 'bghead'; hd.textContent = Backgrounds.GROUPS[lastGroup] || ''; bgTiles.appendChild(hd); }
        const t = document.createElement('div'); t.className = 'tile'; t.dataset.id = b.id; t.title = b.name + (b.moving ? ' (moving)' : '');
        t.innerHTML = '<div class="tpv"></div>';
        bgTiles.appendChild(t);
        t.onclick = () => { pushUndo(); const s = slide(); s.bg = { background: b.id, bgDim: (s.bg && s.bg.bgDim) || 0 }; changed(); };
      }
    }
    g.appendChild(bgTiles);
    requestAnimationFrame(() => {
      bgTiles.querySelectorAll('.tile').forEach(t => {
        const pv = t.querySelector('.tpv');
        if (!pv.firstChild && pv.clientWidth) { const st = document.createElement('div'); st.className = 'stage'; pv.appendChild(st); st.style.transform = `scale(${pv.clientWidth / W})`; SlideRender.render(st, { mode: 'clear', theme: { background: t.dataset.id }, static: true }); }
        t.classList.toggle('sel', !!(slide().bg && slide().bg.background === t.dataset.id));
      });
    });
  }

  // ---------------------------------------------------------------- inserting things
  function addEl(e) { endEdit(); pushUndo(); e.id = Sermon.uid(); slide().els.push(e); sel = e.id; changed(); return e; }
  function addText() {
    const D = Sermon.designById(deck.design);
    const onBand = slide().kind === 'section';
    const e = addEl({ type: 'text', role: onBand ? 'btitle' : 'ink', x: 460, y: 440, w: 1000, h: 200, html: '<div>Type here</div>', align: 'center', valign: 'middle', size: 64, lh: 1.25, fit: true, ...Sermon.roleStyle(onBand ? 'btitle' : 'ink', D) });
    setTimeout(() => { beginEdit(e.id); const t = elsLayer().querySelector(`.del[data-id="${e.id}"] .dtxt`); if (t) { const r = document.createRange(); r.selectNodeContents(t); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } }, 30);
  }
  function addShape(shape) {
    const D = Sermon.designById(deck.design);
    const g = { rect: [560, 340, 800, 400], round: [560, 340, 800, 400], ellipse: [760, 340, 400, 400], line: [660, 537, 600, 6] }[shape];
    const role = shape === 'line' ? 'bandline' : shape === 'round' ? 'card' : 'cardDark';
    addEl({ type: 'shape', shape, role, x: g[0], y: g[1], w: g[2], h: g[3], radius: shape === 'round' ? 16 : 0, ...Sermon.roleStyle(role, D) });
  }
  async function shrinkImage(file, maxW, maxH, opaque) {
    const url = await bridge.invoke('file:dataUrl', file);
    const img = new Image(); img.src = url; await img.decode();
    const r = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
    const isPng = /^data:image\/png/.test(url) && !opaque;
    if (r === 1 && /^data:image\/(png|jpeg)/.test(url) && url.length < 4e6) return url;
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * r); c.height = Math.round(img.naturalHeight * r);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return isPng ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', 0.9);
  }
  const addPicture = () => { endEdit(); choosePicture(placePicture); };
  async function placePicture(src) {
    try {
      const img = new Image(); img.src = SlideRender.fileUrl(src); await img.decode();
      const r = Math.min(900 / img.naturalWidth, 700 / img.naturalHeight, 1);
      const w = Math.round(img.naturalWidth * r), h = Math.round(img.naturalHeight * r);
      addEl({ type: 'image', src, x: Math.round((W - w) / 2), y: Math.round((H - h) / 2), w, h, fit: 'cover', radius: 0 });
    } catch (err) { toast('Could not use that picture: ' + (err.message || err), true); }
  }
  // ---------------------------------------------------------------- the stored pictures
  const usedPictures = () => new Set(deck.slides.flatMap(s => (s.els || []).filter(e => e.type === 'image' && /^stock:/.test(e.src || '')).map(e => e.src)));
  let pickDone = null, pickCat = '';
  // Opens the chooser. done(src) gets "stock:…" or the picture from the computer.
  function choosePicture(done, now) {
    if (!extrasReady) toast('The stored pictures are not on this computer yet. Connect to the internet and restart Praisenter, or use a picture from your computer.', true);
    pickDone = done;
    const cur0 = Pictures.get(now);
    if (cur0) pickCat = cur0.cat; else if (!pickCat) pickCat = 'cross';
    $('#smPicFind').value = '';
    $('#smPicPanel').classList.remove('hidden');
    drawPictures(now);
    setTimeout(() => $('#smPicFind').focus(), 0);
  }
  function drawPictures(now) {
    const q = $('#smPicFind').value.trim();
    const cats = $('#smPicCats'), grid = $('#smPicGrid');
    const at = cats.scrollTop;
    cats.innerHTML = Pictures.GROUPS.map(g => `<button data-c="${g[0]}" class="${!q && g[0] === pickCat ? 'on' : ''}">${esc(g[1])} <span>${Pictures.inCategory(g[0]).length}</span></button>`).join('');
    cats.scrollTop = at;
    const on = cats.querySelector('.on'); if (on && now) on.scrollIntoView({ block: 'nearest' });
    cats.querySelectorAll('button').forEach(b => { b.onclick = () => { pickCat = b.dataset.c; $('#smPicFind').value = ''; drawPictures(); }; });
    const list = q ? Pictures.search(q).slice(0, 60) : Pictures.inCategory(pickCat);
    grid.scrollTop = 0;
    grid.innerHTML = list.length ? '' : '<p class="hint">No stored picture fits that word. Try another word, or use a picture from your computer.</p>';
    list.forEach(p => {
      const b = document.createElement('button'); b.title = Pictures.NAME[p.cat]; b.className = p.src === now ? 'on' : '';
      const im = document.createElement('img'); im.loading = 'lazy'; im.src = SlideRender.fileUrl(p.src); b.appendChild(im);
      b.onclick = () => pickedPicture(p.src);
      grid.appendChild(b);
    });
  }
  function pickedPicture(src) { const f = pickDone; closePictures(); if (f && src) f(src); }
  function closePictures() { pickDone = null; $('#smPicPanel').classList.add('hidden'); $('#smPicGrid').innerHTML = ''; }
  async function pictureFromFile() {
    const f = await bridge.invoke('media:pickImage'); if (!f) return;
    try { pickedPicture(await shrinkImage(f, 1920, 1080)); } catch (err) { toast('Could not use that picture: ' + (err.message || err), true); }
  }
  const slidePic = (s) => (s.els || []).find(e => e.type === 'image' && e.role === 'pic');
  // put a picture on this slide, move it to another place, or take it off (the words make room or spread out again)
  function setSlidePicture(src, place) {
    const s = slide(), old = slidePic(s);
    const pic = src ? { src, place: place || (s.plan && s.plan.pic && s.plan.pic.place) || 'right', ...(old && old.src === src && s.plan && s.plan.pic && s.plan.pic.place === place && old.pos ? { pos: old.pos } : {}) } : null;
    const n = Sermon.withPicture(s, pic, deck.design);
    if (!n) return false;
    pushUndo(); deck.slides[cur] = n; sel = null; changed(true);
    return true;
  }
  const placeButtons = (now) => `<div class="smplaces">` + Object.entries(Sermon.PIC_PLACES).map(([k, name]) => `<button class="btn small${k === now ? ' on' : ''}" data-place="${k}" title="${esc(name)}"><i class="smplace ${k}"></i></button>`).join('') + `</div>`;

  // Bible verses from the Bible versions in the app
  async function lookup(ref) {
    let id = S.settings.bibleMain;
    if (ref.version) { const b = S.bibles.find(x => x.id.toUpperCase() === ref.version.toUpperCase()); if (b) id = b.id; }
    const p = ref.parsed; if (!p) return null;
    await ensureStructure(id);
    const vs = await getVerses(id, p);
    if (!vs.length) return null;
    const lang = langOf(id);
    const label = (g) => {
      const a = g[0], b = g[g.length - 1];
      const multi = b.chapter !== a.chapter;
      return refText(p.book, a.chapter, a.verse, (b.verse !== a.verse || multi) ? b.verse : null, lang, multi ? b.chapter : null) + ` (${id})`;
    };
    return { text: vs.map(v => v.text).join(' '), verses: vs, label, refLabel: label(vs) };
  }
  async function addVerse() {
    const v = $('#smVerseRef').value.trim(); if (!v) return;
    const parsed = Books.parseReference(v.replace(/\s*\(?\b[A-Z]{2,5}\)?\s*$/, (m) => (S.bibles.some(b => b.id.toUpperCase() === m.replace(/[()\s]/g, '').toUpperCase()) ? '' : m)));
    if (!parsed) { toast('I could not understand that reference. Try e.g. “John 3:16-18”.', true); return; }
    const verMatch = v.match(/\b([A-Za-z]{2,5})\)?\s*$/);
    const ref = { text: v, parsed, version: verMatch && S.bibles.some(b => b.id.toUpperCase() === verMatch[1].toUpperCase()) ? verMatch[1] : '' };
    endEdit(); pushUndo();
    const slides = await Sermon.buildFromPlans([{ layout: 'verse', ref }], deck.design, { maxWords: wordsSetting(), lookup });
    deck.slides.splice(cur + 1, 0, ...slides);
    const from = cur + 1;
    fixOverflow([from, from + slides.length]);
    cur = from;
    $('#smVersePanel').classList.add('hidden');
    changed(true); go(cur);
    toast(slides.length > 1 ? `Added ${slides.length} verse slides` : 'Verse slide added');
  }

  // ---------------------------------------------------------------- sermon -> slides
  const wordsSetting = () => ({ fewer: 18, normal: 28, more: 40 }[$('#smWords').value] || 28);
  // ready designs, plus the ones the AI made for this deck
  function designOptions() {
    const own = new Set((deck.customDesigns || []).map(d => d.id));
    return Sermon.DESIGNS.filter(d => !d.custom || own.has(d.id) || d.id === deck.design).map(d => `<option value="${d.id}">${esc(d.name)}</option>`).join('');
  }
  function useCustom(d) {
    Sermon.addDesign(d);
    deck.customDesigns = [...(deck.customDesigns || []).filter(x => x.id !== d.id), d].slice(-4);
  }
  function openSermonPanel() {
    endEdit();
    $('#smSermonPanel').classList.remove('hidden');
    $('#smSDesign').innerHTML = '<option value="auto">✨ Match my wishes (the AI picks the colours)</option>' + designOptions();
    $('#smSBible').textContent = S.settings.bibleMain;
    $('#smPicCount').textContent = Pictures.LIST.length;
    $('#smPics').checked = localStorage.getItem('smPics') !== '0';
    const fresh = deck.slides.length <= 1;
    $$('input[name=smWhere]').forEach(r => { r.checked = r.value === (fresh ? 'replace' : 'after'); });
    $('#smSMsg').textContent = '';
    if (!$('#smPrefs').value) $('#smPrefs').value = localStorage.getItem('smPrefs') || '';
    $('#smSDesign').value = $('#smPrefs').value.trim() || deck.slides.length <= 1 ? 'auto' : deck.design;
    if (!$('#smSDesign').value) $('#smSDesign').value = 'auto';
    setTimeout(() => $('#smSermonText').focus(), 0);
  }
  let aiState = null, run = 0;      // what the AI is doing now (asking another one, waiting); which "make" is the newest
  // Cancel, or "Make slides (no AI)" pressed while the AI is still working
  function stopAi() { if (aiState) { aiState = null; run++; bridge.invoke('ai:stop'); $$('#smSermonPanel button').forEach(b => b.disabled = false); $('#smSMsg').textContent = ''; } }
  async function makeFromSermon(useAI) {
    stopAi();
    const me = ++run;
    const text = $('#smSermonText').value.trim();
    if (!text) { toast('Paste the sermon in the big box first.'); return; }
    const max = wordsSetting(), prefs = $('#smPrefs').value;
    let design = $('#smSDesign').value;
    const auto = design === 'auto';
    const btns = $$('#smSermonPanel button').filter(b => !useAI || !['smSCancel', 'smSMake'].includes(b.id)); btns.forEach(b => b.disabled = true);
    const msg = $('#smSMsg');
    msg.classList.remove('bad');
    const fail = (html) => { msg.classList.add('bad'); msg.innerHTML = html + '<br><button id="smSNow" class="btn small primary">⚡ Make the slides now without AI</button> All your words, big letters, ready in a few seconds. Or press <b>✨ Make slides with AI</b> to try again.'; $('#smSNow').onclick = () => makeFromSermon(false); };
    let tick = null;
    try {
      let plans = null, aiName = '';
      if (useAI) {
        const t0 = Date.now();
        aiState = { tried: 0, wait: 0, at: t0 };
        const say = () => {
          const s = aiState; if (!s || me !== run) return;
          const sec = Math.round((Date.now() - t0) / 1000) + 's', hurry = ' In a hurry? Press ⚡ Make slides (no AI).';
          msg.textContent = s.wait ? `⏳ Many people are using the free AI right now. Trying again by itself in ${Math.max(1, Math.round((s.at - Date.now()) / 1000 + s.wait))}s… (${sec})` + hurry
            : s.tried ? `✨ That AI did not answer, so Praisenter is asking another free one (try ${s.tried + 1})… ${sec}.` + hurry
            : `✨ The AI is reading the sermon and planning the slides… ${sec} (this can take up to 2 minutes)`;
        };
        say(); tick = setInterval(say, 1000);
        let r;
        try { r = await bridge.invoke('ai:chat', Sermon.aiMessages(text, { maxWords: max, shorten: $('#smShorten').checked, prefs, aiDesign: auto, pictures: $('#smPics').checked && extrasReady }), { json: true, maxTokens: 16000, waitMs: 110000 }); }
        catch (e) { r = { error: String(e.message || e) }; }
        clearInterval(tick); tick = null;
        if (me !== run) return;      // cancelled, or the slides were made without the AI
        aiState = null;
        if (r.error === 'nokey') { fail('The AI needs a free key first. Open <b>⚙ Settings → 💬 Chatbot</b> and add one.'); return; }
        if (r.busy) { fail(`⚠ The free AI has too many users right now. Praisenter asked ${r.tried} times and got no answer. Your sermon and your key are fine.<br><span class="hint">Tip: a second free key helps. Add <b>OpenRouter</b> in <b>⚙ Settings → 💬 Chatbot</b>, and Praisenter uses it when Google is full.</span>`); return; }
        if (r.error) { fail('⚠ The AI could not make the slides: ' + esc(r.error.split('\n').join(' · '))); return; }
        plans = Sermon.parseAi(r.text);
        if (!plans || plans.length < 2) {
          console.warn('[Slide Maker] AI answer could not be read (' + String(r.text || '').length + ' characters):', r.text);
          fail('⚠ The AI answered, but not in the slide format the app understands' + (r.provider ? ' (' + esc(r.provider) + ')' : '') + '.');
          return;
        }
        aiName = r.provider || 'AI';
      } else {
        try { plans = Sermon.planSermon(text, { maxWords: max }); } catch (e) { console.warn('[Slide Maker] planner:', e); plans = Sermon.plainPlans(text, { maxWords: max }); }
      }
      const base = auto ? Sermon.guessDesign(prefs, deck.slides.length > 1 ? deck.design : 'navy') : design;
      design = base;
      if (plans.design) {
        // the AI's own colours (when it was asked to choose), or just its choice of look
        const d = auto ? Sermon.makeDesign(plans.design, base)
          : (Sermon.STYLES.includes(String(plans.design.style || '').toLowerCase()) && String(plans.design.style).toLowerCase() !== (Sermon.designById(base).style || 'band')
            ? Sermon.makeDesign({ ...Sermon.designById(base), name: Sermon.designById(base).name.replace(/\s*\(.*\)$/, '') + ' ' + plans.design.style, style: plans.design.style, lightCards: plans.design.style !== 'band' }, base) : null);
        if (d) { useCustom(d); design = d.id; }
      }
      if (!plans.length) { msg.textContent = 'Nothing to make slides from.'; return; }
      msg.textContent = 'Making slides…';
      const replacing = document.querySelector('input[name=smWhere]:checked').value === 'replace';
      if ($('#smPics').checked && extrasReady) try { Sermon.choosePictures(plans, { maxWords: max, used: replacing ? [] : usedPictures() }); } catch (e) { console.warn('[Slide Maker] pictures:', e); }
      else plans.forEach(p => { delete p.wish; });
      const slides = await Sermon.buildFromPlans(plans, design, { maxWords: max, lookup: $('#smFillVerses').checked ? lookup : null });
      pushUndo();
      deck.design = design; $('#smDesign').innerHTML = designOptions(); $('#smDesign').value = design;
      const title = plans[0] && plans[0].layout === 'title' ? plans[0].title : '';
      let from;
      if (replacing) { deck.slides = slides; from = 0; if (title && (!deck.title || /^New Sermon$/.test(deck.title))) { deck.title = title; $('#smTitle').value = title; } }
      else { from = cur + 1; deck.slides.splice(from, 0, ...slides); }
      const extra = fixOverflow([from, from + slides.length]);
      cur = from;
      $('#smSermonPanel').classList.add('hidden');
      changed(true); go(cur);
      const dn = Sermon.designById(design).name.replace(/^✨\s*/, '');
      toast(aiName ? `✨ The AI (${aiName}) made ${slides.length + extra} slides in the design “${dn}”. Check them and change anything you like.`
        : `Made ${slides.length + extra} slides without AI${$('#smPrefs').value.trim() ? '. Your wishes for the AI were not used: press ✨ Make slides with AI for that' : ''}. Check them and change anything you like.`);
    } catch (err) { msg.classList.add('bad'); msg.textContent = 'Something went wrong: ' + (err.message || err); }
    finally { if (tick) clearInterval(tick); if (me === run) { aiState = null; btns.forEach(b => b.disabled = false); } }
  }

  // ---------------------------------------------------------------- save / open / present
  async function save(ask) {
    endEdit();
    deck.title = $('#smTitle').value.trim() || deck.title || 'Sermon';
    const file = await bridge.invoke('sermon:save', deck, ask ? null : path);
    if (!file) return false;
    const isNew = file !== path;
    path = file; dirty = false; updBar();
    // keep the PPT list and anything showing these slides up to date
    const node = libAddFile(file, deck.title);
    if (isNew) { S.selectedPPT = node; S.libSel = node.id; }
    refreshShown();
    renderMediaList();
    return true;
  }
  function refreshShown() {
    if (!path) return;
    const item = deckItem(clone(deck), path);
    const ex = S.media.findIndex(m => m.path === path);
    if (ex >= 0) S.media[ex] = item; else S.media.push(item);
    if (S.current && S.current.path === path) showItem(item);
    if (S.live && S.live.path === path) { S.live = item; S.liveIndex = Math.min(S.liveIndex, item.slides.length - 1); pushOutput(); }
  }
  async function exportPptx() {
    endEdit();
    deck.title = $('#smTitle').value.trim() || deck.title;
    const off = bridge.on ? null : null; void off;
    toast('Making the PowerPoint file…');
    try {
      const f = await bridge.invoke('sermon:exportPptx', deck);
      if (f) toast('Saved as PowerPoint: ' + f.split(/[\\/]/).pop());
    } catch (err) { toast('Could not make the PowerPoint file: ' + String(err.message || err).replace(/^Error invoking remote method[^:]*: (Error: )?/, ''), true); }
  }
  // every word on the slides in an organised Word document
  async function exportWord() {
    endEdit();
    deck.title = $('#smTitle').value.trim() || deck.title;
    const blocks = WordOutline.outline(deck);
    if (!blocks.length) { toast('There are no words on these slides yet.'); return; }
    try {
      const f = await bridge.invoke('sermon:exportWord', deck.title || 'Sermon', blocks);
      if (f) toast('Saved as Word: ' + f.split(/[\\/]/).pop());
    } catch (err) { toast('Could not make the Word file: ' + String(err.message || err).replace(/^Error invoking remote method[^:]*: (Error: )?/, ''), true); }
  }
  async function present() {
    endEdit();
    if (path && dirty) await save(false);
    const item = deckItem(clone(deck), path);
    if (path) { const ex = S.media.findIndex(m => m.path === path); if (ex >= 0) S.media[ex] = item; else S.media.push(item); }
    const at = cur;
    close(true);
    showItem(item);
    goLive(item, at);
    if (!path) toast('Showing your slides. Save them (💾) to add them to the service list.');
  }
  function close(force) {
    endEdit();
    if (!force && dirty && !path && deck.slides.length > 1 && !confirm('These slides are not saved yet. Close without saving?')) return;
    if (path && dirty) save(false);
    $('#smModal').classList.add('hidden');
    $('#smSermonPanel').classList.add('hidden');
    $('#smVersePanel').classList.add('hidden');
    closePictures();
  }
  function open(d, file) {
    deck = d ? clone(d) : newDeck();
    if (!deck.design) deck.design = 'midnight';
    (deck.customDesigns || []).forEach(x => Sermon.addDesign(x));
    if (deck.minFont == null) deck.minFont = DEFAULT_MIN;
    if (!deck.slides.length) deck.slides.push(Sermon.makeSlide('title', { title: deck.title }, deck.design));
    path = file || null; cur = 0; sel = null; editing = null; hist = []; redo = []; dirty = false;
    $('#smTitle').value = deck.title || '';
    $('#smDesign').innerHTML = designOptions();
    $('#smDesign').value = deck.design;
    $('#smMin').value = deck.minFont || '';
    $('#smModal').classList.remove('hidden');
    requestAnimationFrame(() => { fitCanvas(); renderThumbs(); go(0); updBar(); });
  }
  async function openFile(file) {
    try { const d = await bridge.invoke('sermon:read', file); open(d, file); }
    catch (err) { toast('Could not open the slides: ' + String(err.message || err).replace(/^Error invoking remote method[^:]*: (Error: )?/, ''), true); }
  }
  const isOpen = () => !$('#smModal').classList.contains('hidden');

  // ---------------------------------------------------------------- keys
  function onKey(e) {
    if (!isOpen()) return;
    const tag = (e.target.tagName || '').toLowerCase();
    const typing = editing || e.target.isContentEditable;
    const ctrl = e.ctrlKey || e.metaKey;
    if (!$('#smPicPanel').classList.contains('hidden')) { if (e.key === 'Escape') closePictures(); return; }
    if (e.key === 'Escape') {
      if (!$('#smSermonPanel').classList.contains('hidden')) { stopAi(); $('#smSermonPanel').classList.add('hidden'); return; }
      if (!$('#smVersePanel').classList.contains('hidden')) { $('#smVersePanel').classList.add('hidden'); return; }
      if (editing) { endEdit(); return; }
      if (sel) { select(null); return; }
      return;
    }
    if (ctrl && e.key.toLowerCase() === 's') { e.preventDefault(); save(!path); return; }
    if (typing || ['input', 'textarea', 'select'].includes(tag)) return;
    if (ctrl && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redoIt() : undo(); return; }
    if (ctrl && e.key.toLowerCase() === 'y') { e.preventDefault(); redoIt(); return; }
    if (ctrl && e.key.toLowerCase() === 'd') { e.preventDefault(); sel ? duplicateEl() : dupSlide(); return; }
    if (ctrl && e.key.toLowerCase() === 'c' && sel) { clip = clone(elById(sel)); return; }
    if (ctrl && e.key.toLowerCase() === 'v' && clip) { e.preventDefault(); duplicateEl(clip); return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); deleteEl(); return; }
    if (e.key === 'Enter' && sel && elById(sel).type === 'text') { e.preventDefault(); beginEdit(sel); return; }
    if (sel && e.key.startsWith('Arrow')) {
      e.preventDefault();
      const d = e.shiftKey ? 20 : 4, el = elById(sel);
      pushUndoSoft();
      if (e.key === 'ArrowLeft') el.x -= d; if (e.key === 'ArrowRight') el.x += d; if (e.key === 'ArrowUp') el.y -= d; if (e.key === 'ArrowDown') el.y += d;
      changed(); return;
    }
    if (!sel && (e.key === 'PageDown' || e.key === 'ArrowDown' || e.key === 'ArrowRight')) { e.preventDefault(); go(cur + 1); return; }
    if (!sel && (e.key === 'PageUp' || e.key === 'ArrowUp' || e.key === 'ArrowLeft')) { e.preventDefault(); go(cur - 1); return; }
  }

  // ---------------------------------------------------------------- wiring
  function bind() {
    document.addEventListener('keydown', onKey);
    new ResizeObserver(() => { if (isOpen()) fitCanvas(); }).observe($('#smCanvasWrap'));
    $('#smClose').onclick = () => close(false);
    $('#smSave').onclick = () => save(!path);
    $('#smSaveAs').onclick = () => save(true);
    $('#smPptx').onclick = exportPptx;
    $('#smWord').onclick = exportWord;
    $('#smPresent').onclick = present;
    $('#smUndo').onclick = undo; $('#smRedo').onclick = redoIt;
    $('#smTitle').oninput = () => { deck.title = $('#smTitle').value; dirty = true; updBar(); if (path) { clearTimeout(saveTimer); saveTimer = setTimeout(() => save(false), 1500); } };
    $('#smDesign').onchange = (ev) => {
      if (!confirm('Use this design on all slides? Your words stay the same; colours, fonts and backgrounds change. (You can press Undo.)')) { ev.target.value = deck.design; return; }
      pushUndo(); deck.design = ev.target.value; deck.slides = deck.slides.map(s => Sermon.restyle(s, deck.design)); changed(true); go(cur);
    };
    $('#smMin').onchange = (ev) => {
      pushUndo(); deck.minFont = Math.max(0, Math.min(200, parseInt(ev.target.value) || 0));
      ev.target.value = deck.minFont || '';
      deck.slides.forEach(s => s.rev = (s.rev || 0) + 1); changed(true);
      // text that no longer fits moves onto new slides by itself (Undo brings it back)
      const n = fixOverflow();
      if (n) { changed(true); go(cur); }
      const left = overCount();
      toast((n ? `Moved the extra text onto ${n} new slide(s). ` : '') + (left ? `${left} slide(s) still have a box that is too small (marked in red): make that box bigger or its words fewer.` : (n ? '' : 'All text fits at this size.')));
    };
    $('#smFixAll').onclick = () => { endEdit(); pushUndo(); const n = fixOverflow(); changed(true); go(cur); toast(n ? `Moved the extra text onto ${n} new slide(s).` : 'Every slide already fits.'); };
    $('#smSplit').onclick = () => { endEdit(); pushUndo(); if (splitSlideAt(cur)) { changed(true); go(cur); toast('Split into two slides'); } else toast('This slide cannot be split further.'); };
    $('#smAddSlide').onclick = (ev) => { ev.stopPropagation(); $('#smLayoutMenu').classList.toggle('hidden'); };
    const PRESETS = [['title', 'right', 'Title, picture on the right'], ['title', 'wide', 'Title, wide picture on top'], ['section', 'right', 'Big heading, picture on the right'], ['section', 'wide', 'Big heading, wide picture on top'],
      ['text', 'right', 'Text, picture on the right'], ['text', 'frame', 'Text, framed picture'], ['text', 'wide', 'Text, wide picture on top'], ['text', 'strip', 'Text, wide picture in the middle'],
      ['verse', 'right', 'Bible verse, picture on the right'], ['verse', 'strip', 'Bible verse, wide picture'], ['list', 'frame', 'Numbered list, framed picture'], ['question', 'right', 'Question, picture on the right'], ['quote', 'right', 'Quote, picture on the right'], ['statement', 'wide', 'Big statement, wide picture']];
    $('#smLayoutMenu').innerHTML = `<div class="cols"><div class="col"><div class="head">Without a picture</div>${Object.entries(Sermon.LAYOUT_NAMES).map(([k, n]) => `<button data-l="${k}">${n}</button>`).join('')}</div>
      <div class="col"><div class="head">With a picture</div>${PRESETS.map(([k, pl, n]) => `<button class="pl" data-l="${k}" data-p="${pl}"><i class="smplace ${pl}"></i>${n}</button>`).join('')}</div></div>`;
    $$('#smLayoutMenu button').forEach(b => b.onclick = () => { $('#smLayoutMenu').classList.add('hidden'); addSlide(b.dataset.l, b.dataset.p); });
    document.addEventListener('click', () => $('#smLayoutMenu').classList.add('hidden'));
    $('#smDupSlide').onclick = dupSlide; $('#smDelSlide').onclick = delSlide;
    $('#smInsText').onclick = addText;
    $('#smInsRect').onclick = () => addShape('round');
    $('#smInsCircle').onclick = () => addShape('ellipse');
    $('#smInsLine').onclick = () => addShape('line');
    $('#smInsPic').onclick = addPicture;
    $('#smPicFind').oninput = () => drawPictures();
    $('#smPicFile').onclick = pictureFromFile;
    $('#smPicCancel').onclick = closePictures;
    $('#smPics').onchange = () => localStorage.setItem('smPics', $('#smPics').checked ? '1' : '0');
    $('#smProps').addEventListener('pointerdown', (ev) => { sliding = ev.target.type === 'range'; });
    window.addEventListener('pointerup', () => { sliding = false; });
    $('#smInsVerse').onclick = () => { $('#smVersePanel').classList.remove('hidden'); $('#smVerseBible').textContent = S.settings.bibleMain; $('#smVerseRef').focus(); $('#smVerseRef').select(); };
    $('#smVerseAdd').onclick = addVerse;
    $('#smVerseCancel').onclick = () => $('#smVersePanel').classList.add('hidden');
    $('#smVerseRef').onkeydown = (e) => { if (e.key === 'Enter') addVerse(); };
    $('#smSermonBtn').onclick = openSermonPanel;
    $('#smPrefs').oninput = () => localStorage.setItem('smPrefs', $('#smPrefs').value);
    $('#smSCancel').onclick = () => { stopAi(); $('#smSermonPanel').classList.add('hidden'); };
    bridge.on('ai:status', (s) => { if (aiState) aiState = { ...s, at: Date.now() }; });
    $('#smSMake').onclick = () => makeFromSermon(false);
    $('#smSAI').onclick = () => makeFromSermon(true);
    $('#smSChat').onclick = () => { openSettings(); const b = document.querySelector('#setTabs [data-st=chat]'); if (b) b.click(); };
    $('#smNotes').oninput = () => { slide().notes = $('#smNotes').value; dirty = true; updBar(); if (path) { clearTimeout(saveTimer); saveTimer = setTimeout(() => save(false), 1500); } };
    bridge.on('sermon:exportProgress', ({ i, n }) => toast(`Making the PowerPoint file… ${i} / ${n}`));
  }

  return { bind, open, openFile, isOpen, deckItem, newDeck, openSermon: () => { open(null); setTimeout(openSermonPanel, 50); } };
})();
