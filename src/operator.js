/* global Books, SlideRender */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const bridge = window.api;

const S = {
  settings: null,
  songs: [],
  bibles: [],
  structure: {},          // bible id -> [[verseCount per chapter]]
  current: null,          // item shown in the centre {title, sub, kind, slides, source}
  live: null,             // item on the projector
  liveIndex: -1,
  mode: 'clear',          // normal | black | clear | logo
  media: [],              // opened presentations [{title, path, slides}]
  service: [],
  bibleBook: 42, bibleChapter: 3,
};

// ---------------------------------------------------------------- utils
function toast(msg, err) {
  const t = $('#toast');
  t.textContent = msg; t.className = 'show' + (err ? ' err' : '');
  clearTimeout(toast._t); toast._t = setTimeout(() => (t.className = ''), err ? 6000 : 2500);
}
function esc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function scaleStage(pv, stage) {
  const s = pv.clientWidth / 1920;
  stage.style.transform = `scale(${s})`;
}
function bibleInfo(id) { return S.bibles.find(b => b.id === id); }

// ---------------------------------------------------------------- output
function outputState() {
  const slide = S.live && S.liveIndex >= 0 ? S.live.slides[S.liveIndex] : null;
  return { mode: S.mode === 'normal' && !slide ? 'clear' : S.mode, slide, theme: S.settings.theme, logo: S.settings.logo };
}
function pushOutput() {
  const st = outputState();
  bridge.send('output:state', st);
  SlideRender.render($('#liveStage'), st);
  const next = S.live && S.live.slides[S.liveIndex + 1];
  SlideRender.render($('#nextStage'), next ? { mode: 'normal', slide: next, theme: S.settings.theme } : { mode: 'clear', theme: S.settings.theme });
  $('#btnBlack').classList.toggle('active', S.mode === 'black');
  $('#btnClear').classList.toggle('active', S.mode === 'clear' && !!S.live);
  $('#btnLogo').classList.toggle('active', S.mode === 'logo');
  $('#liveMode').textContent = { black: 'BLACK SCREEN', clear: S.live ? 'TEXT HIDDEN' : '', logo: 'LOGO' }[S.mode] || '';
  $$('#slides .card').forEach((c, i) => c.classList.toggle('live', S.current === S.live && i === S.liveIndex));
}
function goLive(item, index) {
  S.live = item; S.liveIndex = index; S.mode = 'normal';
  pushOutput();
  const card = $$('#slides .card')[index];
  if (card && S.current === item) card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function step(d) {
  if (!S.live) { if (S.current && S.current.slides.length) goLive(S.current, 0); return; }
  if (S.mode !== 'normal') { S.mode = 'normal'; pushOutput(); return; }
  const i = S.liveIndex + d;
  if (i < 0 || i >= S.live.slides.length) return;
  goLive(S.live, i);
}
function setMode(m) { S.mode = S.mode === m ? 'normal' : m; pushOutput(); }

// ---------------------------------------------------------------- centre slide list
function showItem(item) {
  S.current = item;
  $('#itemTitle').textContent = item.title;
  $('#itemSub').textContent = item.sub || '';
  $('#itemEdit').classList.toggle('hidden', item.kind !== 'song');
  $('#itemAdd').classList.toggle('hidden', !item.source);
  const box = $('#slides'); box.innerHTML = '';
  item.slides.forEach((sl, i) => {
    const c = document.createElement('div'); c.className = 'card';
    const lab = document.createElement('div'); lab.className = 'lab';
    lab.innerHTML = `<span>${esc(sl.label || '')}</span><span>${i + 1}</span>`;
    c.appendChild(lab);
    if (sl.type === 'image') {
      const img = document.createElement('img'); img.loading = 'lazy'; img.src = SlideRender.fileUrl(sl.src); c.appendChild(img);
    } else {
      const t = document.createElement('div'); t.className = 'txt';
      if (sl.verseNums) t.innerHTML = sl.verseNums.map(v => (v.n != null ? `<span class="vn">${v.n}</span>` : '') + esc(v.text)).join(' ');
      else t.textContent = sl.text;
      if (sl.second) { const s2 = document.createElement('div'); s2.className = 'sub'; s2.style.marginTop = '6px'; s2.textContent = sl.second.text; t.appendChild(s2); }
      c.appendChild(t);
    }
    c.onclick = () => goLive(item, i);
    box.appendChild(c);
  });
  pushOutput();
}

// ---------------------------------------------------------------- songs
function parseSections(lyrics) {
  const blocks = (lyrics || '').replace(/\r/g, '').split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
  return blocks.map(b => {
    const lines = b.split('\n').map(l => l.trim());
    let label = '';
    const m = lines[0].match(/^\[(.+?)\]$/) || lines[0].match(/^((?:verse|chorus|refrain|bridge|pre-?chorus|koro|tag|ending|intro|outro)\s*\d*)\s*:?$/i);
    if (m) { label = m[1].trim(); lines.shift(); }
    return { label, lines };
  });
}
function isChorus(label) { return /^(chorus|refrain|koro)/i.test(label || ''); }
function isVerse(label) { return !label || /^(verse|v\s*\d|\d)/i.test(label); }
function songSlides(song) {
  const maxLines = S.settings.maxLinesPerSlide || 6;
  let secs = parseSections(song.lyrics);
  // A label on its own (e.g. "[Chorus]") repeats the earlier section with that label
  const byLabel = {};
  secs.forEach(s => { const k = s.label.toLowerCase(); if (s.lines.length && k && !byLabel[k]) byLabel[k] = s.lines; });
  secs = secs.map(s => (!s.lines.length && byLabel[s.label.toLowerCase()]) ? { ...s, lines: byLabel[s.label.toLowerCase()] } : s).filter(s => s.lines.length);
  const chorus = secs.find(s => isChorus(s.label));
  const hasExplicitRepeats = secs.filter(s => isChorus(s.label)).length > 1;
  if (song.repeatChorus !== false && chorus && !hasExplicitRepeats) {
    const out = [];
    secs.forEach((s, i) => {
      out.push(s);
      const next = secs[i + 1];
      if (!isChorus(s.label) && isVerse(s.label) && !(next && isChorus(next.label))) out.push(chorus);
    });
    secs = out;
  }
  const slides = [];
  secs.forEach(s => {
    const n = Math.ceil(s.lines.length / maxLines);
    const per = Math.ceil(s.lines.length / n);
    for (let k = 0; k < n; k++) {
      slides.push({ type: 'text', kind: 'song', label: s.label + (n > 1 ? ` (${k + 1}/${n})` : ''), text: s.lines.slice(k * per, (k + 1) * per).join('\n') });
    }
  });
  if (slides.length && (song.copyright || song.ccli)) {
    slides[0].footer = [song.title, song.author, song.copyright, song.ccli ? 'CCLI #' + song.ccli : ''].filter(Boolean).join('  •  ');
  }
  return slides;
}
function songItem(song) {
  return { title: song.title, sub: [song.author, song.copyright].filter(Boolean).join(' · '), kind: 'song', slides: songSlides(song), source: { type: 'song', id: song.id, title: song.title }, song };
}
async function loadSongs() { S.songs = await bridge.invoke('songs:list'); renderSongList(); }
function renderSongList() {
  const q = Books.norm($('#songSearch').value);
  const list = $('#songList'); list.innerHTML = '';
  const songs = S.songs.filter(s => !q || Books.norm(s.title).includes(q) || Books.norm(s.lyrics).includes(q))
    .sort((a, b) => {
      if (q) { const at = Books.norm(a.title).includes(q), bt = Books.norm(b.title).includes(q); if (at !== bt) return at ? -1 : 1; }
      return a.title.localeCompare(b.title);
    });
  songs.forEach(s => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="t">${esc(s.title)}</span><span class="s">${esc(s.author || '')}</span>`;
    li.title = 'Click to open. Double-click to add to the service.';
    li.onclick = () => { $$('#songList li').forEach(x => x.classList.remove('sel')); li.classList.add('sel'); showItem(songItem(s)); };
    li.ondblclick = () => addToService({ type: 'song', id: s.id, title: s.title });
    list.appendChild(li);
  });
  if (!songs.length) list.innerHTML = '<li class="s">No songs found. Click “+ New song” to add one.</li>';
}
let editingSong = null;
function openSongEditor(song) {
  editingSong = song || null;
  $('#songModalTitle').textContent = song ? 'Edit song' : 'New song';
  $('#sTitle').value = song?.title || ''; $('#sAuthor').value = song?.author || '';
  $('#sCopyright').value = song?.copyright || ''; $('#sCcli').value = song?.ccli || '';
  $('#sLyrics').value = song?.lyrics || ''; $('#sRepeat').checked = song ? song.repeatChorus !== false : true;
  $('#sDelete').classList.toggle('hidden', !song);
  $('#songModal').classList.remove('hidden');
  $('#sTitle').focus();
}
async function saveSong() {
  const song = { ...(editingSong || {}), title: $('#sTitle').value.trim() || 'Untitled', author: $('#sAuthor').value.trim(), copyright: $('#sCopyright').value.trim(), ccli: $('#sCcli').value.trim(), lyrics: $('#sLyrics').value, repeatChorus: $('#sRepeat').checked };
  const saved = await bridge.invoke('songs:save', song);
  $('#songModal').classList.add('hidden');
  await loadSongs();
  showItem(songItem(saved));
  toast('Song saved');
}

// ---------------------------------------------------------------- bible
async function loadBibles() {
  S.bibles = await bridge.invoke('bible:list');
  const fill = (sel, withNone) => {
    sel.innerHTML = (withNone ? '<option value="">(none)</option>' : '') +
      S.bibles.map(b => `<option value="${esc(b.id)}">${esc(b.id)} – ${esc(b.name)} (${esc(b.language)})</option>`).join('');
  };
  fill($('#bibleMain'), false); fill($('#bibleSecond'), true);
  if (!bibleInfo(S.settings.bibleMain) && S.bibles[0]) S.settings.bibleMain = S.bibles[0].id;
  $('#bibleMain').value = S.settings.bibleMain;
  $('#bibleSecond').value = bibleInfo(S.settings.bibleSecond) ? S.settings.bibleSecond : '';
  await ensureStructure(S.settings.bibleMain);
  renderBookSelect();
  renderBibleManage();
}
async function ensureStructure(id) {
  if (!id || S.structure[id]) return S.structure[id];
  S.structure[id] = await bridge.invoke('bible:structure', id);
  return S.structure[id];
}
function langOf(id) { return (bibleInfo(id) || {}).language || 'English'; }
function renderBookSelect() {
  const lang = langOf(S.settings.bibleMain);
  const st = S.structure[S.settings.bibleMain] || [];
  const sel = $('#bibleBook');
  const opt = (b) => (st[b.index] && st[b.index].length) ? `<option value="${b.index}">${esc(Books.bookName(b.index, lang))}${lang !== 'English' ? ' · ' + esc(b.en) : ''}</option>` : '';
  sel.innerHTML = `<optgroup label="Old Testament">${Books.BOOKS.slice(0, 39).map(opt).join('')}</optgroup><optgroup label="New Testament">${Books.BOOKS.slice(39).map(opt).join('')}</optgroup>`;
  sel.value = S.bibleBook;
  renderChapters();
}
function renderChapters() {
  const st = S.structure[S.settings.bibleMain] || [];
  const n = (st[S.bibleBook] || []).length;
  const g = $('#chapterGrid'); g.innerHTML = '';
  for (let c = 1; c <= n; c++) {
    const b = document.createElement('button'); b.textContent = c;
    if (c === S.bibleChapter) b.classList.add('sel');
    b.onclick = () => openPassage({ book: S.bibleBook, chapter: c, verseStart: null });
    g.appendChild(b);
  }
}
function refText(book, ch, vs, ve, lang, endCh) {
  let r = `${Books.bookName(book, lang)} ${ch}`;
  if (vs != null) {
    r += `:${vs}`;
    if (endCh && endCh !== ch) r += `-${endCh}:${ve}`;
    else if (ve != null && ve !== vs) r += `-${ve}`;
  }
  return r;
}
// Gather verses [{chapter, verse, text}] for a parsed reference
async function getVerses(id, ref) {
  const out = [];
  const endCh = ref.endChapter || ref.chapter;
  for (let c = ref.chapter; c <= endCh; c++) {
    const vs = await bridge.invoke('bible:chapter', id, ref.book, c);
    if (!vs) continue;
    let from = 1, to = vs.length;
    if (ref.verseStart != null) {
      if (c === ref.chapter) from = ref.verseStart;
      if (c === endCh) to = Math.min(ref.verseEnd != null ? ref.verseEnd : (endCh === ref.chapter ? ref.verseStart : vs.length), vs.length);
    }
    for (let v = from; v <= to; v++) out.push({ chapter: c, verse: v, text: vs[v - 1] || '' });
  }
  for (const [a, b] of (ref.extra || [])) {
    const vs = await bridge.invoke('bible:chapter', id, ref.book, endCh);
    for (let v = a; v <= b && vs && v <= vs.length; v++) out.push({ chapter: endCh, verse: v, text: vs[v - 1] || '' });
  }
  return out.filter(v => v.text);
}
async function openPassage(ref, goLiveNow) {
  const main = S.settings.bibleMain, second = S.settings.bibleSecond;
  const st = await ensureStructure(main);
  if (!st || !st[ref.book] || !st[ref.book].length) { toast('That book is not in this Bible version.', true); return; }
  const maxCh = st[ref.book].length;
  if (ref.chapter > maxCh) { toast(`${Books.bookName(ref.book, langOf(main))} has only ${maxCh} chapters.`, true); return; }
  S.bibleBook = ref.book; S.bibleChapter = ref.chapter;
  $('#bibleBook').value = ref.book; renderChapters();

  const wholeChapter = ref.verseStart == null;
  const chapterRef = { ...ref, verseStart: null, verseEnd: null, endChapter: ref.endChapter || ref.chapter, extra: [] };
  const verses = await getVerses(main, wholeChapter ? chapterRef : ref);
  if (!verses.length) { toast('Verse not found.', true); return; }
  let verses2 = [];
  if (second) { await ensureStructure(second); verses2 = await getVerses(second, wholeChapter ? chapterRef : ref); }
  const lang1 = langOf(main), lang2 = langOf(second);
  const slides = verses.map(v => {
    const s = {
      type: 'text', kind: 'bible', label: `${v.chapter}:${v.verse}`,
      text: v.text, verseNums: [{ n: v.verse, text: v.text }],
      footer: `${refText(ref.book, v.chapter, v.verse, null, lang1)} (${main})`,
    };
    const v2 = verses2.find(x => x.chapter === v.chapter && x.verse === v.verse);
    if (v2) s.second = { text: v2.text, verseNums: [{ n: v2.verse, text: v2.text }], footer: `${refText(ref.book, v.chapter, v.verse, null, lang2)} (${second})` };
    return s;
  });
  const title = wholeChapter ? refText(ref.book, ref.chapter, null, null, lang1) : refText(ref.book, ref.chapter, ref.verseStart, ref.verseEnd, lang1, ref.endChapter);
  const item = { title: `${title} (${main}${second ? ' + ' + second : ''})`, sub: 'Click a verse to show it. → / Space for the next verse.', kind: 'bible', slides, source: { type: 'bible', ref, title } };
  showItem(item);
  if (goLiveNow && !wholeChapter) goLive(item, 0);
  else if (!wholeChapter) { /* reference given: jump list to it */ }
  else if (ref.verseStart == null) $('#slides').scrollTop = 0;
}
function onRefInput() {
  const r = Books.parseReference($('#bibleRef').value);
  const h = $('#bibleRefHint');
  if (!$('#bibleRef').value.trim()) { h.textContent = ''; return; }
  h.textContent = r ? '→ ' + refText(r.book, r.chapter, r.verseStart, r.verseEnd, 'English', r.endChapter) + '   (Enter = open & show,  Shift+Enter = open only)' : 'Book not recognised yet…';
}
async function doBibleSearch() {
  const q = $('#bibleSearch').value.trim();
  const ul = $('#bibleResults'); ul.innerHTML = '';
  if (q.length < 3) return;
  const res = await bridge.invoke('bible:search', S.settings.bibleMain, q, 200);
  const lang = langOf(S.settings.bibleMain);
  res.forEach(r => {
    const li = document.createElement('li');
    li.innerHTML = `<b>${esc(refText(r.book, r.chapter, r.verse, null, lang))}</b> ${esc(r.text)}`;
    li.onclick = () => openPassage({ book: r.book, chapter: r.chapter, verseStart: r.verse, verseEnd: r.verse, endChapter: r.chapter, extra: [] });
    ul.appendChild(li);
  });
  if (!res.length) ul.innerHTML = '<li class="s">No verses found.</li>';
  else if (res.length >= 200) ul.insertAdjacentHTML('beforeend', '<li class="s">Showing first 200 results. Add more words to narrow it down.</li>');
}
function renderBibleManage() {
  const ul = $('#bibleManage'); ul.innerHTML = '';
  S.bibles.forEach(b => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="t"><b>${esc(b.id)}</b> ${esc(b.name)} <span class="s">(${esc(b.language)}${b.license ? ', ' + esc(b.license) : ''})</span></span>`;
    if (!b.builtIn) {
      const x = document.createElement('span'); x.className = 'x'; x.textContent = '🗑'; x.title = 'Remove this Bible';
      x.onclick = async () => { if (confirm(`Remove ${b.name}?`)) { await bridge.invoke('bible:delete', b.id); delete S.structure[b.id]; await loadBibles(); } };
      li.appendChild(x);
    }
    ul.appendChild(li);
  });
}
async function importBibleFile() {
  const file = await bridge.invoke('bible:pickFile');
  if (!file) return;
  toast('Importing Bible… this can take a few seconds');
  try {
    const r = await bridge.invoke('bible:import', file, { id: $('#biId').value.trim(), name: $('#biName').value.trim(), language: $('#biLang').value, license: $('#biLic').value.trim() });
    delete S.structure[r.id];
    await loadBibles();
    toast(`Imported ${r.id}: ${r.books} books`);
  } catch (e) { toast('Could not import: ' + e.message, true); }
}

// ---------------------------------------------------------------- media
let pdfjs = null;
async function renderPdf(pdfPath, cacheDir, onProgress) {
  if (!pdfjs) {
    pdfjs = await import('../node_modules/pdfjs-dist/build/pdf.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('../node_modules/pdfjs-dist/build/pdf.worker.mjs', location.href).toString();
  }
  const data = await fetch(SlideRender.fileUrl(pdfPath)).then(r => r.arrayBuffer());
  const doc = await pdfjs.getDocument({ data }).promise;
  const pages = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const vp0 = page.getViewport({ scale: 1 });
    const vp = page.getViewport({ scale: 1920 / vp0.width });
    const cv = document.createElement('canvas'); cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
    await page.render({ canvasContext: cv.getContext('2d'), viewport: vp, canvas: cv }).promise;
    pages.push(cv.toDataURL('image/png'));
    onProgress && onProgress(i, doc.numPages);
  }
  return bridge.invoke('media:savePages', cacheDir, pages);
}
async function openMedia(file) {
  const name = file.split(/[\\/]/).pop();
  toast('Opening ' + name + '…');
  try {
    let r = await bridge.invoke('media:open', file);
    if (r.kind === 'pdf') {
      const paths = await renderPdf(r.pdf, r.cacheDir, (i, n) => toast(`Preparing slides ${i} / ${n}…`));
      r = { ...r, kind: 'images', slides: paths.map(src => ({ type: 'image', src })) };
    }
    const slides = r.slides.map((s, i) => ({ ...s, label: 'Slide ' + (i + 1) }));
    const item = { title: r.title, sub: r.warning || (r.via ? `Opened with ${r.via}` : ''), kind: 'media', slides, source: { type: 'media', path: file, title: r.title }, path: file };
    const ex = S.media.findIndex(m => m.path === file);
    if (ex >= 0) S.media[ex] = item; else S.media.push(item);
    renderMediaList();
    $$('.tabs button').find(b => b.dataset.tab === 'media').click();
    showItem(item);
    if (r.warning) toast(r.warning, true); else toast(`${name}: ${slides.length} slides ready`);
    return item;
  } catch (e) { toast('Could not open ' + name + ': ' + (e.message || e).replace(/^Error invoking remote method[^:]*: (Error: )?/, ''), true); }
}
function renderMediaList() {
  const ul = $('#mediaList'); ul.innerHTML = '';
  S.media.forEach((m, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="t">${esc(m.title)}</span><span class="s">${m.slides.length} slides</span>`;
    li.onclick = () => showItem(m);
    const x = document.createElement('span'); x.className = 'x'; x.textContent = '✕'; x.title = 'Close';
    x.onclick = (e) => { e.stopPropagation(); S.media.splice(i, 1); renderMediaList(); };
    li.appendChild(x);
    ul.appendChild(li);
  });
}

// ---------------------------------------------------------------- service
function addToService(src) {
  S.service.push(src); renderService(); toast(`Added “${src.title}” to the service`);
}
function renderService() {
  const ul = $('#serviceList'); ul.innerHTML = '';
  S.service.forEach((it, i) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="ty">${{ song: 'Song', bible: 'Bible', media: 'Slides' }[it.type]}</span><span class="t">${esc(it.title)}</span>`;
    const mk = (txt, title, fn) => { const s = document.createElement('span'); s.className = 'x'; s.textContent = txt; s.title = title; s.onclick = (e) => { e.stopPropagation(); fn(); }; li.appendChild(s); };
    mk('▲', 'Move up', () => { if (i > 0) { [S.service[i - 1], S.service[i]] = [S.service[i], S.service[i - 1]]; renderService(); } });
    mk('▼', 'Move down', () => { if (i < S.service.length - 1) { [S.service[i + 1], S.service[i]] = [S.service[i], S.service[i + 1]]; renderService(); } });
    mk('✕', 'Remove', () => { S.service.splice(i, 1); renderService(); });
    li.onclick = () => { $$('#serviceList li').forEach(x => x.classList.remove('sel')); li.classList.add('sel'); openServiceItem(it); };
    ul.appendChild(li);
  });
  if (!S.service.length) ul.innerHTML = '<li class="s">Nothing in the service yet.</li>';
}
async function openServiceItem(it) {
  if (it.type === 'song') {
    const s = S.songs.find(x => x.id === it.id) || S.songs.find(x => x.title === it.title);
    if (s) showItem(songItem(s)); else toast('Song not found in the library: ' + it.title, true);
  } else if (it.type === 'bible') openPassage(it.ref);
  else if (it.type === 'media') {
    const m = S.media.find(x => x.path === it.path);
    if (m) showItem(m); else openMedia(it.path);
  }
}

// ---------------------------------------------------------------- settings
const FONTS = ['Segoe UI', 'Arial', 'Calibri', 'Verdana', 'Tahoma', 'Trebuchet MS', 'Georgia', 'Times New Roman', 'Cambria', 'Century Gothic', 'Franklin Gothic Medium', 'Impact', 'Montserrat', 'Open Sans'];
async function saveSettings(patch) {
  S.settings = await bridge.invoke('settings:set', patch);
  pushOutput(); renderSettingsPreview();
  if (S.current && S.current.kind === 'song' && 'maxLinesPerSlide' in patch) showItem(songItem(S.current.song));
}
function renderSettingsPreview() {
  const sample = (S.live && S.live.slides[S.liveIndex]) || { type: 'text', kind: 'song', text: 'Amazing grace how sweet the sound\nThat saved a wretch like me\nI once was lost but now am found\nWas blind but now I see' };
  SlideRender.render($('#setStage'), { mode: 'normal', slide: sample, theme: S.settings.theme });
  scaleStage($('#setPv'), $('#setStage'));
}
function openSettings() {
  const t = S.settings.theme;
  $('#tFont').innerHTML = FONTS.map(f => `<option>${f}</option>`).join('');
  $('#tBg').value = t.bg; $('#tDim').value = t.bgDim; $('#tFont').value = t.font; $('#tColor').value = t.color; $('#tRef').value = t.refColor;
  $('#tMax').value = t.maxFont; $('#tBold').checked = t.bold; $('#tUpper').checked = t.uppercase; $('#tShadow').checked = t.shadow;
  $('#tLines').value = S.settings.maxLinesPerSlide;
  $('#tBgName').textContent = t.bgImage ? t.bgImage.split(/[\\/]/).pop() : 'none';
  $('#logoName').textContent = S.settings.logo ? S.settings.logo.split(/[\\/]/).pop() : 'none';
  $('#setModal').classList.remove('hidden');
  requestAnimationFrame(renderSettingsPreview);
}
function bindSettings() {
  const th = (k, v) => saveSettings({ theme: { [k]: v } });
  $('#tBg').oninput = e => th('bg', e.target.value);
  $('#tDim').oninput = e => th('bgDim', parseFloat(e.target.value));
  $('#tFont').onchange = e => th('font', e.target.value);
  $('#tColor').oninput = e => th('color', e.target.value);
  $('#tRef').oninput = e => th('refColor', e.target.value);
  $('#tMax').oninput = e => th('maxFont', parseInt(e.target.value));
  $('#tBold').onchange = e => th('bold', e.target.checked);
  $('#tUpper').onchange = e => th('uppercase', e.target.checked);
  $('#tShadow').onchange = e => th('shadow', e.target.checked);
  $('#tLines').onchange = e => saveSettings({ maxLinesPerSlide: Math.max(2, parseInt(e.target.value) || 6) });
  $('#tBgPick').onclick = async () => { const f = await bridge.invoke('media:pickImage'); if (f) { await th('bgImage', f); $('#tBgName').textContent = f.split(/[\\/]/).pop(); } };
  $('#tBgClear').onclick = async () => { await th('bgImage', ''); $('#tBgName').textContent = 'none'; };
  $('#logoPick').onclick = async () => { const f = await bridge.invoke('media:pickImage'); if (f) { await saveSettings({ logo: f }); $('#logoName').textContent = f.split(/[\\/]/).pop(); } };
  $('#logoClear').onclick = async () => { await saveSettings({ logo: '' }); $('#logoName').textContent = 'none'; };
  $('#biPick').onclick = importBibleFile;
  $('#biHil').onclick = () => {
    $('#biId').value = 'HIL'; $('#biName').value = 'Ang Pulong Sang Dios (Biblica Libre)';
    $('#biLang').value = 'Hiligaynon'; $('#biLic').value = 'CC BY-SA 4.0, Biblica, Inc.';
    bridge.invoke('open:url', 'https://ebible.org/details.php?id=hil');
    toast('On that page, download the “USFM” zip, then click “Choose Bible file and import…” here.');
  };
  $('#setClose').onclick = () => $('#setModal').classList.add('hidden');
}

// ---------------------------------------------------------------- projector status
function renderOutputStatus(st) {
  const p = $('#projStatus');
  p.textContent = !st.open ? 'Projector off' : st.external ? 'Projector on' : 'Projector window (no 2nd screen found)';
  p.className = 'pill ' + (!st.open ? '' : st.external ? 'on' : 'warn');
  $('#projToggle').textContent = st.open ? 'Turn off' : 'Turn on';
  $('#projToggle').dataset.on = st.open ? '1' : '';
  $('#displaySelect').innerHTML = st.displays.map(d => `<option value="${d.id}">${esc(d.label)}</option>`).join('');
  $('#displaySelect').value = st.displayId;
  $('#displaySelect').classList.toggle('hidden', st.displays.length < 2);
}

// ---------------------------------------------------------------- keyboard
function handleKey(key, e) {
  switch (key) {
    case 'ArrowRight': case 'ArrowDown': case 'PageDown': case ' ': case 'Enter': step(1); break;
    case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace': step(-1); break;
    case 'b': case 'B': case '.': setMode('black'); break;
    case 'c': case 'C': setMode('clear'); break;
    case 'l': case 'L': setMode('logo'); break;
    case 'Escape': S.mode = 'clear'; pushOutput(); break;
    default: return false;
  }
  if (e) e.preventDefault();
  return true;
}

// ---------------------------------------------------------------- init
async function init() {
  S.settings = await bridge.invoke('settings:get');
  // Tabs
  $$('.tabs button').forEach(b => b.onclick = () => {
    $$('.tabs button').forEach(x => x.classList.toggle('active', x === b));
    $$('.tab').forEach(t => t.classList.toggle('active', t.id === 'tab-' + b.dataset.tab));
    if (b.dataset.tab === 'bible') setTimeout(() => $('#bibleRef').focus(), 0);
  });
  // Header buttons
  $('#btnBlack').onclick = () => setMode('black');
  $('#btnClear').onclick = () => setMode('clear');
  $('#btnLogo').onclick = () => { if (!S.settings.logo) toast('Choose your church logo in Settings first.'); setMode('logo'); };
  $('#btnSettings').onclick = openSettings;
  $('#btnPrev').onclick = () => step(-1);
  $('#btnNext').onclick = () => step(1);
  $('#projToggle').onclick = async () => {
    const on = !$('#projToggle').dataset.on;
    renderOutputStatus(await bridge.invoke('output:toggle', on));
    await saveSettings({ outputEnabled: on });
  };
  $('#displaySelect').onchange = e => saveSettings({ outputDisplayId: Number(e.target.value) });
  bridge.on('output:status', renderOutputStatus);
  bridge.on('output:key', key => handleKey(key));
  renderOutputStatus(await bridge.invoke('output:status'));

  // Songs
  $('#songSearch').oninput = renderSongList;
  $('#songNew').onclick = () => openSongEditor(null);
  $('#songImport').onclick = async () => { const n = await bridge.invoke('songs:import'); if (n) { await loadSongs(); toast(`Imported ${n} song(s)`); } };
  $('#songBackup').onclick = async () => { if (await bridge.invoke('songs:export')) toast('Backup saved'); };
  $('#sSave').onclick = saveSong;
  $('#sCancel').onclick = () => $('#songModal').classList.add('hidden');
  $('#sDelete').onclick = async () => {
    if (!editingSong || !confirm(`Delete “${editingSong.title}”?`)) return;
    await bridge.invoke('songs:delete', editingSong.id);
    $('#songModal').classList.add('hidden'); await loadSongs(); toast('Song deleted');
  };
  $('#itemEdit').onclick = () => S.current && S.current.song && openSongEditor(S.songs.find(s => s.id === S.current.song.id) || S.current.song);
  $('#itemAdd').onclick = () => S.current && S.current.source && addToService(S.current.source);

  // Bible
  $('#bibleMain').onchange = async e => { await saveSettings({ bibleMain: e.target.value }); await ensureStructure(e.target.value); renderBookSelect(); if (S.current?.kind === 'bible') openPassage(S.current.source.ref); };
  $('#bibleSecond').onchange = async e => { await saveSettings({ bibleSecond: e.target.value }); if (S.current?.kind === 'bible') openPassage(S.current.source.ref); };
  $('#bibleBook').onchange = e => { S.bibleBook = parseInt(e.target.value); S.bibleChapter = 1; renderChapters(); openPassage({ book: S.bibleBook, chapter: 1, verseStart: null }); };
  $('#bibleRef').oninput = onRefInput;
  $('#bibleRef').onkeydown = async e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const r = Books.parseReference($('#bibleRef').value);
    if (!r) { toast('I could not understand that reference. Try e.g. “John 3:16”.', true); return; }
    await openPassage(r, !e.shiftKey);
    $('#bibleRef').select();
  };
  let st;
  $('#bibleSearch').oninput = () => { clearTimeout(st); st = setTimeout(doBibleSearch, 350); };

  // Media
  $('#mediaOpen').onclick = async () => { for (const f of await bridge.invoke('media:pick')) await openMedia(f); };
  const dz = $('#dropZone');
  document.addEventListener('dragover', e => { e.preventDefault(); dz.classList.add('over'); });
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) dz.classList.remove('over'); });
  document.addEventListener('drop', async e => {
    e.preventDefault(); dz.classList.remove('over');
    for (const f of e.dataTransfer.files) {
      const p = bridge.pathForFile(f);
      if (/\.(txt)$/i.test(p)) continue;
      await openMedia(p);
    }
  });

  // Service
  $('#svcNew').onclick = () => { if (!S.service.length || confirm('Start a new empty service?')) { S.service = []; renderService(); } };
  $('#svcSave').onclick = async () => { if (await bridge.invoke('service:save', { version: 1, items: S.service })) toast('Service saved'); };
  $('#svcOpen').onclick = async () => { const d = await bridge.invoke('service:open'); if (d && d.items) { S.service = d.items; renderService(); toast('Service opened'); } };

  // Keys
  document.addEventListener('keydown', e => {
    if (!$('#songModal').classList.contains('hidden') || !$('#setModal').classList.contains('hidden')) {
      if (e.key === 'Escape') { $('#songModal').classList.add('hidden'); $('#setModal').classList.add('hidden'); }
      return;
    }
    const tag = (e.target.tagName || '').toLowerCase();
    if (['input', 'textarea', 'select'].includes(tag)) {
      if (e.key === 'Escape') e.target.blur();
      if (e.key === 'PageDown' || e.key === 'PageUp') handleKey(e.key, e); // clicker still works
      return;
    }
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    handleKey(e.key, e);
  });

  bindSettings();
  const rescale = () => { scaleStage($('#livePv'), $('#liveStage')); scaleStage($('#nextPv'), $('#nextStage')); };
  new ResizeObserver(rescale).observe($('#right'));
  rescale();

  await loadSongs();
  await loadBibles();
  renderService();
  pushOutput();
}
init().catch(e => { console.error(e); toast('Startup problem: ' + e.message, true); });
