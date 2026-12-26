const { app, BrowserWindow, ipcMain, dialog, screen, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { execFile } = require('child_process');
const JSZip = require('jszip');
const Books = require('./src/books.js');
const Folders = require('./folders.js');
const SongModel = require('./src/songmodel.js');
let folders = null;
let extras = null;      // the stored pictures and Christmas backgrounds (see extras.js)
const pageOpts = () => ({ query: { extras: require('url').pathToFileURL(extras.base).href } });

let operatorWin = null;
let outputWin = null;
let lastOutputState = null;

const USER = () => app.getPath('userData');
const P = {
  songs: () => path.join(USER(), 'songs.json'),
  settings: () => path.join(USER(), 'settings.json'),
  bibles: () => path.join(USER(), 'bibles'),
  cache: () => path.join(USER(), 'slide-cache'),
};

// ---------------- helpers ----------------
function readJSON(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}
function writeJSON(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 1), 'utf8');
  fs.renameSync(tmp, file);
}
function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    execFile(cmd, args, { windowsHide: true, timeout: 180000, ...opts }, (err, stdout, stderr) => {
      resolve({ ok: !err, err, stdout: String(stdout || ''), stderr: String(stderr || '') });
    });
  });
}

// ---------------- settings ----------------
const BASE_THEME = {
  background: 'midnight', bg: '#0b1a33', bgImage: '', bgVideo: '', bgDim: 0, font: 'Segoe UI', color: '#ffffff', refColor: '#ffd479',
  shadow: true, uppercase: false, bold: true, maxFont: 100, align: 'center', bgSpeed: 1,
};
const DEFAULT_SETTINGS = {
  outputDisplayId: null,
  outputEnabled: true,
  maxLinesPerSlide: 4,
  splitMode: 'even',     // even: 5 lines -> 3+2   fill: 5 lines -> 4+1
  slideMode: 'order',    // order: follow the arrangement   free: each section once
  bibleMain: 'KJV',
  bibleSecond: '',
  logo: '',
  songTheme: { ...BASE_THEME, background: 'aurora-blue', bgDim: 0.1 },
  bibleTheme: { ...BASE_THEME, background: 'midnight', bold: false, font: 'Georgia' },
  dictTheme: { ...BASE_THEME, background: 'slate', bold: false, font: 'Georgia', maxFont: 85 },
  worship: [null, null, null, null, null],
  logoTheme: { background: 'solid', bg: '#000000', bgImage: '', bgVideo: '', bgDim: 0, logoSize: 70, bgSpeed: 1 },
  fixed: {},
};
// Fixed service slides (buttons WS, OP, BR, TO, AN, CP, BS, CL)
const FIXED_THEME = { ...BASE_THEME, background: 'royal', bold: true, maxFont: 120 };
const FIXED_DEFAULTS = {
  WS: { name: 'Welcoming Slide', text: 'Welcome!', sub: 'I was glad when they said unto me, Let us go into the house of the LORD.\nPsalm 122:1 (KJV)', big: true, theme: { background: 'rays' } },
  OP: { name: 'Opening Prayer', text: 'Opening Prayer', theme: { background: 'midnight' } },
  BR: { name: 'Bible Reading', text: 'Bible Reading', theme: { background: 'midnight' } },
  TO: { name: 'Tithes & Offering', text: 'Tithes & Offering', sub: '', theme: { background: 'aurora-gold' } },
  AN: { name: 'Announcements', heading: 'Announcements', text: 'Type your announcements in Settings → Service slides', theme: { background: 'charcoal', bold: false, maxFont: 80 } },
  CP: { name: 'Closing Prayer', text: 'Closing Prayer', theme: { background: 'midnight' } },
  BS: { name: 'Benediction Song', title: '', text: '', theme: { background: 'stars', maxFont: 90 } },
  CL: { name: 'Closing', text: 'See you next Sunday!', big: true, theme: { background: 'flow-sunset' } },
};
// ---------------------------------------------------------------- free AI services (all speak the same "OpenAI style" language)
const AI_PROVIDERS = {
  gemini: { name: 'Google Gemini', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', models: 'https://generativelanguage.googleapis.com/v1beta/openai/models', model: 'gemini-flash-latest', keyPage: 'https://aistudio.google.com/apikey' },
  groq: { name: 'Groq', url: 'https://api.groq.com/openai/v1/chat/completions', models: 'https://api.groq.com/openai/v1/models', model: 'openai/gpt-oss-120b', keyPage: 'https://console.groq.com/keys' },
  openrouter: { name: 'OpenRouter', url: 'https://openrouter.ai/api/v1/chat/completions', models: '', model: 'openrouter/free', keyPage: 'https://openrouter.ai/settings/keys' },
};
const aiModelCache = {};
function encKey(k) {
  if (!k) return '';
  try { const { safeStorage } = require('electron'); if (safeStorage.isEncryptionAvailable()) return 'enc:' + safeStorage.encryptString(k).toString('base64'); } catch {}
  return k;
}
function decKey(v) {
  if (!v) return '';
  if (!v.startsWith('enc:')) return v;
  try { const { safeStorage } = require('electron'); return safeStorage.decryptString(Buffer.from(v.slice(4), 'base64')); } catch { return ''; }
}
// Chromium's network first (uses Windows proxy and certificate settings), plain Node fetch as a backup
async function xfetch(url, opts) {
  try { const { net } = require('electron'); return await net.fetch(url, opts); }
  catch (e) { if (e && e.name === 'AbortError') throw e; return fetch(url, opts); }
}
async function aiPost(url, key, body, id, waitMs) {
  const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key };
  if (id === 'openrouter') headers['X-Title'] = 'Praisenter';
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), waitMs || 90000);
  try {
    const r = await xfetch(url, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined, signal: ctrl.signal });
    const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch {}
    if (Array.isArray(j)) j = j[0];
    if (!r.ok) { const err = new Error((j && j.error && (j.error.message || j.error)) || txt.slice(0, 200) || ('HTTP ' + r.status)); err.status = r.status; throw err; }
    return j;
  } finally { clearTimeout(t); }
}
// If a model name stops working (they get renamed), pick a current one from the service's list
async function aiPickModel(id, key) {
  const pr = AI_PROVIDERS[id];
  if (!pr.models) return null;
  const j = await aiPost(pr.models, key, null, id);
  const ids = ((j && j.data) || []).map(m => String(m.id || '').replace(/^models\//, ''));
  const bad = /(image|tts|audio|live|embed|vision|guard|whisper|orpheus|native|robotics|computer|nano|veo|imagen|lyria)/i;
  const want = id === 'gemini' ? [/flash-latest$/, /^gemini-[\d.]+-flash$/, /flash/] : [/gpt-oss-120b/, /llama.*70b/, /qwen/];
  for (const w of want) { const hit = ids.filter(x => w.test(x) && !bad.test(x)).sort().reverse()[0]; if (hit) return hit; }
  return null;
}
async function aiCall(id, key, model, messages, opts = {}) {
  const pr = AI_PROVIDERS[id];
  let use = model || aiModelCache[id] || pr.model;
  let extra = {};
  if (opts.maxTokens) extra.max_tokens = opts.maxTokens;
  if (opts.json) extra.response_format = { type: 'json_object' };
  if (opts.json && (id === 'gemini' || id === 'groq')) extra.reasoning_effort = 'low';   // faster, and leaves room for the slides
  const post = (m) => aiPost(pr.url, key, { model: m, messages, temperature: 0.4, ...extra }, id, opts.waitMs);
  // some models refuse "JSON mode" or a big answer size: ask again plainly
  const send = async (m) => {
    try { return await post(m); } catch (err) {
      if (err.status !== 400 || !Object.keys(extra).length) throw err;
      extra = {}; return post(m);
    }
  };
  let j;
  try { j = await send(use); } catch (err) {
    if (model || !(err.status === 404 || err.status === 400 && /model/i.test(err.message))) throw err;
    const alt = await aiPickModel(id, key).catch(() => null);
    if (!alt || alt === use) throw err;
    aiModelCache[id] = use = alt;
    j = await send(use);
  }
  const c = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
  if (!c || !String(c).trim()) {
    const why = j && j.choices && j.choices[0] && j.choices[0].finish_reason;
    throw new Error(why === 'length' ? 'the AI ran out of room before writing its answer. Try again, or paste a shorter sermon.' : 'The AI sent an empty answer. Please ask again.');
  }
  return String(c).replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}
function aiFriendly(err) {
  if (err.name === 'AbortError') return 'no answer in time. Check the internet connection.';
  if (err.status === 401 || err.status === 403 || /api.key/i.test(err.message || '')) return 'the key was not accepted. Copy it again from the website and paste it in Settings → Chatbot.';
  if (err.status === 429) return 'the free limit is used up for now. Wait a minute (or until tomorrow), or add a second free service in Settings → Chatbot.';
  if (err.status === 404) return 'the AI model name was not found. Clear the “Model” box in Settings → Chatbot to use the default.';
  if (!err.status) return 'could not reach the internet (' + (err.message || err) + ').';
  return String(err.message || err).slice(0, 300);
}
function getSettings() {
  const s = readJSON(P.settings(), {});
  return {
    ...DEFAULT_SETTINGS, ...s,
    songTheme: { ...DEFAULT_SETTINGS.songTheme, ...(s.songTheme || {}) },
    bibleTheme: { ...DEFAULT_SETTINGS.bibleTheme, ...(s.bibleTheme || {}) },
    dictTheme: { ...DEFAULT_SETTINGS.dictTheme, ...(s.dictTheme || {}) },
    worship: Array.from({ length: 5 }, (_, i) => (s.worship || [])[i] || null),
    logoTheme: { ...DEFAULT_SETTINGS.logoTheme, ...(s.logoTheme || {}) },
    fixed: Object.fromEntries(Object.entries(FIXED_DEFAULTS).map(([k, d]) => {
      const u = (s.fixed || {})[k] || {};
      return [k, { ...d, ...u, theme: { ...FIXED_THEME, ...d.theme, ...(u.theme || {}) } }];
    })),
  };
}

// ---------------- songs ----------------
function setSettingsRaw(patch) { const cur = readJSON(P.settings(), {}); writeJSON(P.settings(), { ...cur, ...patch }); }
function getSongs() {
  let songs = readJSON(P.songs(), null);
  if (!songs) {
    songs = readJSON(path.join(__dirname, 'data', 'hymns.json'), []);
    writeJSON(P.songs(), songs);
  }
  // Songs from older versions: convert lyrics to sections once
  if (songs.some(s => !Array.isArray(s.sections))) {
    const samples = readJSON(path.join(__dirname, 'data', 'hymns.json'), []);
    songs = songs.map(s => {
      const fresh = samples.find(x => x.id === s.id);
      const out = fresh || SongModel.ensureSections(s);
      delete out.repeatChorus;
      return { ...out, lyrics: SongModel.toLyrics(out) };
    });
    writeJSON(P.songs(), songs);
  }
  return songs;
}
function newId() { return crypto.randomBytes(6).toString('hex'); }

function songFromText(text, fallbackTitle) {
  // Plain text: first line "Title: X" optional; blank lines separate slides.
  let lines = text.replace(/\r/g, '').split('\n');
  let title = fallbackTitle, author = '', copyright = '', ccli = '';
  const meta = /^(title|author|copyright|ccli)\s*:\s*(.*)$/i;
  while (lines.length && (meta.test(lines[0].trim()) || !lines[0].trim())) {
    const m = lines.shift().trim().match(meta);
    if (!m) continue;
    const k = m[1].toLowerCase();
    if (k === 'title') title = m[2]; else if (k === 'author') author = m[2];
    else if (k === 'copyright') copyright = m[2]; else ccli = m[2];
  }
  return { id: newId(), title: title || 'Untitled', author, copyright, ccli, lyrics: lines.join('\n').trim() };
}

// ---------------- bibles ----------------
const bibleCache = new Map();
function bibleFiles() {
  const list = [];
  const dirs = [path.join(__dirname, 'data', 'bibles'), P.bibles()];
  for (const d of dirs) {
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) if (f.endsWith('.json')) list.push(path.join(d, f));
  }
  return list;
}
let bibleIndex = null;
function listBibles() {
  if (bibleIndex) return bibleIndex;
  bibleIndex = [];
  for (const f of bibleFiles()) {
    try {
      // Read only the header cheaply by loading the file (files are ~4MB; acceptable once)
      const b = loadBibleFile(f);
      bibleIndex.push({ id: b.id, name: b.name, language: b.language, license: b.license, file: f, builtIn: f.startsWith(path.join(__dirname, 'data')) });
    } catch (e) { console.error('Bad bible file', f, e.message); }
  }
  return bibleIndex;
}
function loadBibleFile(f) {
  for (const b of bibleCache.values()) if (b.__file === f) return b;
  const b = JSON.parse(fs.readFileSync(f, 'utf8'));
  b.__file = f;
  bibleCache.set(b.id, b);
  return b;
}
function getBible(id) {
  if (bibleCache.has(id)) return bibleCache.get(id);
  const info = listBibles().find(x => x.id === id);
  if (!info) return null;
  return loadBibleFile(info.file);
}

// Parse imported Bible files: our JSON, scrollmapper JSON, eBible VPL text, USFM (.usfm/.sfm or a .zip of them)
function cleanUsfmText(s) {
  return s
    .replace(/\\f\s.*?\\f\*/g, '').replace(/\\x\s.*?\\x\*/g, '').replace(/\\fe\s.*?\\fe\*/g, '')
    .replace(/\\w\s+([^|\\]*?)(\|[^\\]*?)?\\w\*/g, '$1')
    .replace(/\\\+?[a-z0-9]+\*?/gi, '')
    .replace(/\s+/g, ' ').trim();
}
function parseUsfmBook(text, books) {
  const idm = text.match(/\\id\s+([0-9A-Z]{3})/);
  if (!idm) return;
  const code = idm[1];
  const bi = Books.BOOKS.findIndex(b => b.code === code);
  if (bi < 0) return; // skip apocrypha / front matter
  const chapters = [];
  let ch = null;
  let curV = null;
  const tokens = text.replace(/\r/g, '').split(/(?=\\c\s+\d+)|(?=\\v\s+\d+)/);
  for (const t of tokens) {
    let m;
    if ((m = t.match(/^\\c\s+(\d+)/))) { ch = parseInt(m[1], 10); chapters[ch - 1] = chapters[ch - 1] || []; curV = null; continue; }
    if ((m = t.match(/^\\v\s+(\d+)(?:-\d+)?\s*([\s\S]*)$/)) && ch) {
      curV = parseInt(m[1], 10);
      // Remove headings/section titles that come after the verse text
      const body = m[2].replace(/\\(s\d?|ms\d?|mr|r|d|sp|cl|qa)\s[^\n]*/g, '');
      chapters[ch - 1][curV - 1] = cleanUsfmText(body);
    }
  }
  for (let i = 0; i < chapters.length; i++) {
    chapters[i] = chapters[i] || [];
    for (let j = 0; j < chapters[i].length; j++) chapters[i][j] = chapters[i][j] || '';
  }
  books[bi] = chapters;
}
const VPL_CODES = { 'EZE': 'EZK', 'JOE': 'JOL', 'NAH': 'NAM', 'SOL': 'SNG', 'SON': 'SNG', 'PHI': 'PHP', 'JAM': 'JAS', 'MAR': 'MRK', 'JOH': 'JHN' };
function parseVpl(text, books) {
  for (const line of text.replace(/\r/g, '').split('\n')) {
    const m = line.match(/^\s*([0-9A-Z]{3})\s+(\d+):(\d+)\s+(.*)$/);
    if (!m) continue;
    const code = VPL_CODES[m[1]] || m[1];
    const bi = Books.BOOKS.findIndex(b => b.code === code);
    if (bi < 0) continue;
    const c = parseInt(m[2], 10), v = parseInt(m[3], 10);
    books[bi] = books[bi] || [];
    books[bi][c - 1] = books[bi][c - 1] || [];
    books[bi][c - 1][v - 1] = m[4].trim();
  }
}
function xmlText(s) {
  return s.replace(/<note[\s\S]*?<\/note>/g, '').replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCharCode(n))
    .replace(/\s+/g, ' ').trim();
}
const OSIS_BOOKS = 'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split(' ');
function putVerse(books, bi, c, v, t) {
  if (bi < 0 || bi > 65 || !c || !v) return;
  books[bi] = books[bi] || []; books[bi][c - 1] = books[bi][c - 1] || []; books[bi][c - 1][v - 1] = t;
}
function parseXmlBible(xml, books) {
  if (/<XMLBIBLE|<BIBLEBOOK/i.test(xml)) {           // Zefania
    const bookRe = /<BIBLEBOOK\b([^>]*)>([\s\S]*?)<\/BIBLEBOOK>/gi;
    let bm;
    while ((bm = bookRe.exec(xml))) {
      const num = parseInt((bm[1].match(/bnumber="(\d+)"/i) || [])[1], 10);
      const chRe = /<CHAPTER\b([^>]*)>([\s\S]*?)<\/CHAPTER>/gi; let cm;
      while ((cm = chRe.exec(bm[2]))) {
        const c = parseInt((cm[1].match(/cnumber="(\d+)"/i) || [])[1], 10);
        const vRe = /<VERS\b([^>]*)>([\s\S]*?)<\/VERS>/gi; let vm;
        while ((vm = vRe.exec(cm[2]))) putVerse(books, num - 1, c, parseInt((vm[1].match(/vnumber="(\d+)"/i) || [])[1], 10), xmlText(vm[2]));
      }
    }
    return;
  }
  // OSIS: <verse osisID="Gen.1.1">text</verse>  or milestones <verse sID="Gen.1.1"/>text<verse eID="Gen.1.1"/>
  const cont = /<verse\b([^>]*?)osisID="([^"]+)"([^>]*?)>([\s\S]*?)<\/verse>/g; let m, found = 0;
  while ((m = cont.exec(xml))) {
    if (/\/$/.test(m[3])) continue;
    const [b, c, v] = m[2].split(' ')[0].split('.');
    putVerse(books, OSIS_BOOKS.indexOf(b), parseInt(c, 10), parseInt(v, 10), xmlText(m[4])); found++;
  }
  if (found) return;
  const ms = /<verse\b[^>]*sID="([^"]+)"[^>]*\/>([\s\S]*?)<verse\b[^>]*eID="\1"[^>]*\/>/g;
  while ((m = ms.exec(xml))) {
    const id = (m[0].match(/osisID="([^"]+)"/) || [null, m[1]])[1];
    const [b, c, v] = id.split(' ')[0].split('.');
    putVerse(books, OSIS_BOOKS.indexOf(b), parseInt(c, 10), parseInt(v, 10), xmlText(m[2]));
  }
}
async function importBible(file, meta) {
  const ext = path.extname(file).toLowerCase();
  const books = [];
  if (ext === '.json') {
    const d = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (Array.isArray(d.books) && Array.isArray(d.books[0])) books.push(...d.books);
    else if (Array.isArray(d.books)) {
      d.books.forEach((b, i) => {
        const bi = Books.findBook(b.name);
        books[bi >= 0 ? bi : i] = b.chapters.map(ch => { const a = []; ch.verses.forEach(v => { a[v.verse - 1] = v.text; }); return a; });
      });
    } else throw new Error('Unrecognised JSON Bible format.');
  } else if (ext === '.zip') {
    const zip = await JSZip.loadAsync(fs.readFileSync(file));
    for (const name of Object.keys(zip.files)) {
      if (/\.(usfm|sfm)$/i.test(name)) parseUsfmBook(await zip.files[name].async('string'), books);
      else if (/\.(xml|osis)$/i.test(name)) parseXmlBible(await zip.files[name].async('string'), books);
      else if (/vpl\.txt$/i.test(name)) parseVpl(await zip.files[name].async('string'), books);
    }
  } else if (ext === '.xml' || ext === '.osis') {
    parseXmlBible(fs.readFileSync(file, 'utf8'), books);
  } else if (ext === '.usfm' || ext === '.sfm') {
    parseUsfmBook(fs.readFileSync(file, 'utf8'), books);
  } else if (ext === '.txt') {
    parseVpl(fs.readFileSync(file, 'utf8'), books);
  } else throw new Error('Unsupported file type ' + ext);
  const count = books.filter(Boolean).length;
  if (!count) throw new Error('No Bible books were found in that file.');
  for (let i = 0; i < 66; i++) {
    books[i] = books[i] || [];
    for (let c = 0; c < books[i].length; c++) {
      books[i][c] = books[i][c] || [];
      for (let v = 0; v < books[i][c].length; v++) books[i][c][v] = (books[i][c][v] || '').replace(/\s+/g, ' ').trim();
    }
  }
  const id = (meta.id || path.basename(file, ext)).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 20) || 'BIBLE';
  const out = { id, name: meta.name || id, language: meta.language || 'English', license: meta.license || '', books };
  fs.mkdirSync(P.bibles(), { recursive: true });
  writeJSON(path.join(P.bibles(), id + '.json'), out);
  bibleCache.delete(id);
  bibleIndex = null;
  return { id, books: count };
}

// ---------------- presentations ----------------
function findLibreOffice() {
  const cands = process.platform === 'win32'
    ? [process.env.ProgramFiles, process.env['ProgramFiles(x86)']].filter(Boolean).map(p => path.join(p, 'LibreOffice', 'program', 'soffice.exe'))
    : ['/usr/bin/soffice', '/usr/local/bin/soffice', '/Applications/LibreOffice.app/Contents/MacOS/soffice'];
  return cands.find(c => fs.existsSync(c)) || null;
}
function psScriptPath() {
  return path.join(__dirname, 'scripts', 'pptx-export.ps1').replace('app.asar', 'app.asar.unpacked');
}
async function pptxText(file) {
  const zip = await JSZip.loadAsync(fs.readFileSync(file));
  const names = Object.keys(zip.files).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => parseInt(a.match(/\d+/)[0]) - parseInt(b.match(/\d+/)[0]));
  const slides = [];
  for (const n of names) {
    const xml = await zip.files[n].async('string');
    const paras = xml.split(/<a:p>|<a:p /).slice(1).map(p => (p.match(/<a:t>([^<]*)<\/a:t>/g) || []).map(t => t.replace(/<\/?a:t>/g, '')).join(''));
    const text = paras.join('\n').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/\n{2,}/g, '\n').trim();
    slides.push({ type: 'text', text });
  }
  return slides;
}
function listPngs(dir) {
  return fs.readdirSync(dir).filter(f => /^slide-\d+\.png$/.test(f)).sort().map(f => path.join(dir, f));
}
async function openPresentation(file) {
  const ext = path.extname(file).toLowerCase();
  const title = path.basename(file);
  if (['.png', '.jpg', '.jpeg', '.gif', '.bmp', '.webp'].includes(ext)) {
    return { title, kind: 'images', slides: [{ type: 'image', src: file }] };
  }
  const st = fs.statSync(file);
  const key = crypto.createHash('sha1').update('v2|' + file + '|' + st.size + '|' + st.mtimeMs).digest('hex').slice(0, 16);
  const dir = path.join(P.cache(), key);
  fs.mkdirSync(dir, { recursive: true });
  const cached = listPngs(dir);
  if (cached.length && fs.existsSync(path.join(dir, 'done'))) {
    return { title, kind: 'images', slides: cached.map(src => ({ type: 'image', src })) };
  }
  if (ext === '.pdf') return { title, kind: 'pdf', pdf: file, cacheDir: dir };
  if (!['.ppt', '.pptx', '.pps', '.ppsx', '.odp', '.key'].includes(ext)) throw new Error('Unsupported file type: ' + ext);

  const notes = [];
  // 1) Microsoft PowerPoint (best quality) on Windows
  if (process.platform === 'win32') {
    const r = await run('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', psScriptPath(), '-In', file, '-Out', dir]);
    const pdf = path.join(dir, 'slides.pdf');
    if (r.ok && fs.existsSync(pdf)) return { title, kind: 'pdf', pdf, cacheDir: dir, via: 'PowerPoint' };
    const pngs = listPngs(dir);
    if (r.ok && pngs.length) {
      fs.writeFileSync(path.join(dir, 'done'), '1');
      return { title, kind: 'images', slides: pngs.map(src => ({ type: 'image', src })), via: 'PowerPoint' };
    }
    notes.push('PowerPoint not available' + (r.stderr ? ': ' + r.stderr.split('\n')[0] : ''));
  }
  // 2) LibreOffice (free) -> PDF, rendered by the app
  const soffice = findLibreOffice();
  if (soffice) {
    const r = await run(soffice, ['--headless', '--convert-to', 'pdf', '--outdir', dir, file]);
    const pdf = path.join(dir, path.basename(file, ext) + '.pdf');
    if (r.ok && fs.existsSync(pdf)) return { title, kind: 'pdf', pdf, cacheDir: dir, via: 'LibreOffice' };
    notes.push('LibreOffice conversion failed');
  }
  // 3) Text only fallback
  if (ext === '.pptx' || ext === '.ppsx') {
    const slides = await pptxText(file);
    return { title, kind: 'text', slides, warning: 'Showing text only. Install Microsoft PowerPoint or the free LibreOffice to show slides with their pictures and design.' };
  }
  throw new Error('This file needs Microsoft PowerPoint or LibreOffice installed to open. ' + notes.join('; '));
}

// ---------------- windows ----------------
function pickOutputDisplay() {
  const s = getSettings();
  const displays = screen.getAllDisplays();
  const primary = screen.getPrimaryDisplay();
  let d = displays.find(x => x.id === s.outputDisplayId);
  if (!d) d = displays.find(x => x.id !== primary.id);
  return { display: d || primary, external: !!d && d.id !== primary.id };
}
function createOutput() {
  if (outputWin && !outputWin.isDestroyed()) return positionOutput();
  const { display, external } = pickOutputDisplay();
  outputWin = new BrowserWindow({
    x: display.bounds.x + (external ? 0 : 60), y: display.bounds.y + (external ? 0 : 60),
    width: external ? display.bounds.width : 960, height: external ? display.bounds.height : 540,
    frame: !external, fullscreen: external, backgroundColor: '#000000', title: 'Praisenter - Projector',
    autoHideMenuBar: true, show: false,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true },
  });
  outputWin.setMenuBarVisibility(false);
  outputWin.loadFile(path.join(__dirname, 'src', 'output.html'), pageOpts());
  outputWin.once('ready-to-show', () => { outputWin.showInactive(); if (operatorWin) operatorWin.focus(); });
  outputWin.webContents.on('did-finish-load', () => { if (lastOutputState) outputWin.webContents.send('output:state', lastOutputState); });
  outputWin.on('closed', () => { outputWin = null; sendOperator('output:status', outputStatus()); });
  sendOperator('output:status', outputStatus());
}
function positionOutput() {
  if (!outputWin || outputWin.isDestroyed()) return;
  const { display, external } = pickOutputDisplay();
  outputWin.setFullScreen(false);
  if (external) {
    outputWin.setBounds(display.bounds);
    outputWin.setFullScreen(true);
  } else {
    outputWin.setBounds({ x: display.bounds.x + 60, y: display.bounds.y + 60, width: 960, height: 540 });
  }
  sendOperator('output:status', outputStatus());
}
function outputStatus() {
  const { display, external } = pickOutputDisplay();
  return {
    open: !!(outputWin && !outputWin.isDestroyed()),
    external,
    displayId: display.id,
    displays: screen.getAllDisplays().map((d, i) => ({ id: d.id, label: `Screen ${i + 1} (${d.size.width}x${d.size.height})${d.id === screen.getPrimaryDisplay().id ? ' - main' : ''}` })),
  };
}
function sendOperator(ch, data) { if (operatorWin && !operatorWin.isDestroyed()) operatorWin.webContents.send(ch, data); }

function createOperator() {
  operatorWin = new BrowserWindow({
    width: 1400, height: 860, minWidth: 1100, minHeight: 650, backgroundColor: '#14161a', title: 'Praisenter', icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true },
  });
  operatorWin.maximize();
  operatorWin.loadFile(path.join(__dirname, 'src', 'operator.html'), pageOpts());
  operatorWin.on('closed', () => { operatorWin = null; if (outputWin) outputWin.close(); app.quit(); });
}

// ---------------- IPC ----------------
function registerIpc() {
  ipcMain.handle('settings:get', () => getSettings());
  ipcMain.handle('settings:set', (e, s) => {
    const cur = getSettings();
    const fixed = { ...cur.fixed };
    for (const [k, v] of Object.entries(s.fixed || {})) fixed[k] = { ...fixed[k], ...v, theme: { ...(fixed[k] || {}).theme, ...(v.theme || {}) } };
    const next = { ...cur, ...s, songTheme: { ...cur.songTheme, ...(s.songTheme || {}) }, bibleTheme: { ...cur.bibleTheme, ...(s.bibleTheme || {}) }, dictTheme: { ...cur.dictTheme, ...(s.dictTheme || {}) },
      logoTheme: { ...cur.logoTheme, ...(s.logoTheme || {}) }, fixed };
    delete next.theme;
    writeJSON(P.settings(), next);
    if ('outputDisplayId' in s) positionOutput();
    return next;
  });

  ipcMain.handle('songs:list', () => getSongs());
  // PowerPoint library with folders
  ipcMain.handle('library:get', () => readJSON(path.join(USER(), 'library.json'), { items: [] }));
  ipcMain.handle('library:set', (e, lib) => { writeJSON(path.join(USER(), 'library.json'), lib); return true; });

  // Original looks, for the "Reset to original" buttons
  ipcMain.handle('settings:defaults', () => ({
    songTheme: DEFAULT_SETTINGS.songTheme, bibleTheme: DEFAULT_SETTINGS.bibleTheme, dictTheme: DEFAULT_SETTINGS.dictTheme, logoTheme: DEFAULT_SETTINGS.logoTheme,
    fixed: Object.fromEntries(Object.entries(FIXED_DEFAULTS).map(([k, d]) => [k, { ...FIXED_THEME, ...d.theme }])),
  }));

  // ---------------------------------------------------------------- dictionary (Book tab)
  let easton = null;
  const loadEaston = () => easton || (easton = readJSON(path.join(__dirname, 'data', 'dict', 'easton.json'), {}));
  ipcMain.handle('dict:easton', (e, q) => {
    const d = loadEaston(); const k = String(q || '').trim().toLowerCase();
    if (!k) return [];
    const terms = Object.keys(d);
    const exact = terms.filter(t => t.toLowerCase() === k);
    const starts = terms.filter(t => t.toLowerCase().startsWith(k) && !exact.includes(t));
    const inside = k.length > 2 ? terms.filter(t => t.toLowerCase().includes(k) && !exact.includes(t) && !starts.includes(t)) : [];
    return [...exact, ...starts, ...inside].slice(0, 25).map(t => ({ word: t, source: "Easton's Bible Dictionary (1897)", text: d[t] }));
  });
  const stripHtml = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
  async function wiktionary(word, code) {
    const r = await xfetch('https://en.wiktionary.org/api/rest_v1/page/definition/' + encodeURIComponent(word.replace(/ /g, '_')),
      { headers: { 'Api-User-Agent': 'Praisenter/1.6 (church presentation app)', Accept: 'application/json' } });
    if (r.status === 404) return [];
    if (!r.ok) throw new Error('Wiktionary answered ' + r.status);
    const j = await r.json();
    return (j[code] || []).map(x => ({
      pos: stripHtml(x.partOfSpeech),
      defs: (x.definitions || []).map(d => ({ text: stripHtml(d.definition), example: stripHtml((d.parsedExamples && d.parsedExamples[0] && d.parsedExamples[0].example) || (d.examples && d.examples[0]) || '') })).filter(d => d.text),
    })).filter(x => x.defs.length);
  }
  ipcMain.handle('dict:lookup', async (e, lang, word) => {
    word = String(word || '').trim();
    if (!word) return { senses: [] };
    const code = { English: 'en', Tagalog: 'tl', Hiligaynon: 'hil' }[lang] || 'en';
    const tries = [...new Set([word, word.toLowerCase()])];
    const errors = [];
    if (code === 'en') {
      for (const w of tries) {
        try {
          const r = await xfetch('https://api.dictionaryapi.dev/api/v2/entries/en/' + encodeURIComponent(w));
          if (r.ok) {
            const j = await r.json();
            const senses = [];
            (Array.isArray(j) ? j : []).forEach(en => (en.meanings || []).forEach(m => senses.push({ pos: m.partOfSpeech || '', defs: (m.definitions || []).map(d => ({ text: d.definition, example: d.example || '' })) })));
            if (senses.length) return { word: (j[0] && j[0].word) || w, source: 'Free Dictionary (dictionaryapi.dev, from Wiktionary)', senses };
          }
        } catch (err) { errors.push(String(err.message || err)); }
      }
    }
    for (const w of tries) {
      try {
        const senses = await wiktionary(w, code);
        if (senses.length) return { word: w, source: 'Wiktionary (CC BY-SA)', senses };
      } catch (err) { errors.push(String(err.message || err)); }
    }
    return { word, senses: [], error: errors.length === tries.length * (code === 'en' ? 2 : 1) ? 'Could not reach the online dictionary. Check the internet connection.' : '' };
  });

  // ---------------------------------------------------------------- free AI chat (Chat tab)
  const aiPath = () => path.join(USER(), 'ai.json');
  const readAi = () => { const d = readJSON(aiPath(), {}); return { provider: AI_PROVIDERS[d.provider] ? d.provider : 'gemini', models: d.models || {}, keys: d.keys || {} }; };
  ipcMain.handle('ai:get', () => {
    const d = readAi();
    return {
      provider: d.provider,
      providers: Object.fromEntries(Object.entries(AI_PROVIDERS).map(([id, pr]) => [id, { name: pr.name, defaultModel: pr.model, model: d.models[id] || '', hasKey: !!decKey(d.keys[id]) }])),
    };
  });
  ipcMain.handle('ai:set', (e, patch) => {
    const d = readAi();
    if (patch.provider && AI_PROVIDERS[patch.provider]) d.provider = patch.provider;
    if (patch.id && AI_PROVIDERS[patch.id]) {
      if ('key' in patch) d.keys[patch.id] = encKey(String(patch.key || '').trim());
      if ('model' in patch) d.models[patch.id] = String(patch.model || '').trim();
    }
    writeJSON(aiPath(), d);
    return true;
  });
  ipcMain.handle('ai:keyPage', (e, id) => { const pr = AI_PROVIDERS[id]; if (pr) shell.openExternal(pr.keyPage); });
  ipcMain.handle('ai:test', async (e, id) => {
    const d = readAi(), key = decKey(d.keys[id]);
    if (!key) return { error: 'Paste the key first.' };
    try { await aiCall(id, key, d.models[id], [{ role: 'user', content: 'Reply with the single word: Amen' }]); return { ok: true }; }
    catch (err) { return { error: aiFriendly(err) }; }
  });
  // Voice: speech to text (Groq Whisper or Gemini, both free with their keys)
  ipcMain.handle('ai:transcribe', async (e, b64wav) => {
    const d = readAi();
    const can = ['gemini', 'groq'].filter(id => decKey(d.keys[id]));
    if (!can.length) return { error: 'novoice' };
    if (can.includes(d.provider)) can.sort((a, b) => (b === d.provider) - (a === d.provider));
    const errors = [];
    for (const id of can) {
      try {
        const key = decKey(d.keys[id]);
        if (id === 'groq') {
          const fd = new FormData();
          fd.append('file', new Blob([Buffer.from(b64wav, 'base64')], { type: 'audio/wav' }), 'speech.wav');
          fd.append('model', 'whisper-large-v3-turbo');
          fd.append('response_format', 'json');
          const r = await xfetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + key }, body: fd });
          const j = await r.json().catch(() => null);
          if (!r.ok) { const err = new Error((j && j.error && j.error.message) || 'HTTP ' + r.status); err.status = r.status; throw err; }
          return { text: String((j && j.text) || '').trim() };
        }
        const model = d.models.gemini || aiModelCache.gemini || AI_PROVIDERS.gemini.model;
        const r = await xfetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
          body: JSON.stringify({ contents: [{ parts: [
            { text: 'Transcribe exactly what is said in this recording. The speaker may use English, Tagalog/Filipino or Hiligaynon. Reply with only the words that were said, nothing else. If nobody speaks, reply with an empty answer.' },
            { inline_data: { mime_type: 'audio/wav', data: b64wav } }] }], generationConfig: { temperature: 0 } }),
        });
        const j = await r.json().catch(() => null);
        if (!r.ok) { const err = new Error((j && j.error && j.error.message) || 'HTTP ' + r.status); err.status = r.status; throw err; }
        const parts = (j && j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
        return { text: parts.map(x => x.text || '').join('').trim() };
      } catch (err) { errors.push(`${AI_PROVIDERS[id].name}: ${aiFriendly(err)}`); }
    }
    return { error: errors.join('\n') };
  });
  ipcMain.handle('ai:chat', async (e, messages, opts) => {
    const d = readAi();
    // the chosen service first; if it fails (e.g. free limit reached), any other service that has a key
    const order = [d.provider, ...Object.keys(AI_PROVIDERS).filter(x => x !== d.provider)].filter(id => decKey(d.keys[id]));
    if (!order.length) return { error: 'nokey' };
    const errors = [];
    for (const id of order) {
      try { return { text: await aiCall(id, decKey(d.keys[id]), d.models[id], messages, opts || {}), provider: AI_PROVIDERS[id].name }; }
      catch (err) { errors.push(`${AI_PROVIDERS[id].name}: ${aiFriendly(err)}`); }
    }
    return { error: errors.join('\n') };
  });
  ipcMain.handle('songs:save', (e, song) => {
    const songs = getSongs();
    song = SongModel.ensureSections(song);
    delete song.repeatChorus;
    song.lyrics = SongModel.toLyrics(song);
    const oldId = song.id;
    if (folders && (!song.id || String(song.id).startsWith('file:'))) {
      song = folders.saveSongFile(song);           // songs live as .md files in Documents\Praisenter\Songs
      if (oldId && oldId !== song.id) { const k = songs.findIndex(s => s.id === oldId); if (k >= 0) songs.splice(k, 1); }
    }
    if (!song.id) song.id = newId();
    const i = songs.findIndex(s => s.id === song.id);
    if (i >= 0) songs[i] = song; else songs.push(song);
    writeJSON(P.songs(), songs);
    return song;
  });
  ipcMain.handle('songs:saveMany', (e, list) => {
    const songs = getSongs();
    for (let song of list) {
      song = SongModel.ensureSections(song); song.lyrics = SongModel.toLyrics(song);
      if (folders) song = folders.saveSongFile(song);
      if (!song.id) song.id = newId();
      if (!songs.some(s => s.id === song.id)) songs.push(song);
    }
    writeJSON(P.songs(), songs);
    return list.length;
  });
  ipcMain.handle('songs:delete', (e, id) => {
    const song = getSongs().find(s => s.id === id);
    if (song && song.file && fs.existsSync(song.file)) fs.unlinkSync(song.file);
    writeJSON(P.songs(), getSongs().filter(s => s.id !== id)); return true;
  });
  ipcMain.handle('folders:open', (e, which) => { if (folders) shell.openPath(which === 'bibles' ? folders.biblesDir : folders.songsDir); });
  ipcMain.handle('folders:paths', () => folders ? { songs: folders.songsDir, bibles: folders.biblesDir } : null);
  ipcMain.handle('songs:import', async () => {
    const r = await dialog.showOpenDialog(operatorWin, { title: 'Import songs', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Song files', extensions: ['txt', 'json'] }] });
    if (r.canceled) return 0;
    const songs = getSongs();
    let n = 0;
    for (const f of r.filePaths) {
      if (f.toLowerCase().endsWith('.json')) {
        const d = readJSON(f, []);
        for (const s of (Array.isArray(d) ? d : [d])) if (s && s.lyrics) { songs.push({ ...s, id: newId() }); n++; }
      } else {
        // One file can hold many songs separated by a line of --- (each starting with "Title: ...")
        const parts = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n\s*-{3,}\s*\r?\n/);
        for (const part of parts) {
          if (!part.trim()) continue;
          songs.push(songFromText(part, parts.length > 1 ? 'Untitled' : path.basename(f, path.extname(f)))); n++;
        }
      }
    }
    writeJSON(P.songs(), songs);
    return n;
  });
  ipcMain.handle('songs:export', async () => {
    const r = await dialog.showSaveDialog(operatorWin, { title: 'Back up songs', defaultPath: 'songs-backup.json', filters: [{ name: 'JSON', extensions: ['json'] }] });
    if (r.canceled) return false;
    writeJSON(r.filePath, getSongs());
    return true;
  });

  ipcMain.handle('bible:list', () => listBibles().map(({ file, ...x }) => x));
  ipcMain.handle('bible:structure', (e, id) => {
    const b = getBible(id); if (!b) return null;
    return b.books.map(chs => chs.map(c => c.length));
  });
  ipcMain.handle('bible:chapter', (e, id, book, ch) => {
    const b = getBible(id); if (!b) return null;
    return (b.books[book] || [])[ch - 1] || null;
  });
  ipcMain.handle('bible:search', (e, id, q, limit = 200) => {
    const b = getBible(id); if (!b) return [];
    const words = Books.norm(q).split(' ').filter(Boolean);
    if (!words.length) return [];
    const res = [];
    for (let bi = 0; bi < b.books.length && res.length < limit; bi++) {
      const chs = b.books[bi];
      for (let c = 0; c < chs.length && res.length < limit; c++) {
        for (let v = 0; v < chs[c].length; v++) {
          const t = Books.norm(chs[c][v]);
          if (words.every(w => t.includes(w))) { res.push({ book: bi, chapter: c + 1, verse: v + 1, text: chs[c][v] }); if (res.length >= limit) break; }
        }
      }
    }
    return res;
  });
  ipcMain.handle('bible:pickFile', async () => {
    const r = await dialog.showOpenDialog(operatorWin, { title: 'Choose a Bible file', properties: ['openFile'], filters: [{ name: 'Bible files', extensions: ['zip', 'usfm', 'sfm', 'txt', 'json', 'xml', 'osis'] }] });
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle('bible:import', async (e, file, meta) => importBible(file, meta));
  ipcMain.handle('bible:delete', (e, id) => {
    const info = listBibles().find(x => x.id === id);
    if (!info || info.builtIn) return false;
    fs.unlinkSync(info.file); bibleCache.delete(id); bibleIndex = null; return true;
  });

  ipcMain.handle('media:pick', async () => {
    const r = await dialog.showOpenDialog(operatorWin, {
      title: 'Open presentation', properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Presentations, PDFs and pictures', extensions: ['sermon', 'pptx', 'ppt', 'ppsx', 'pps', 'odp', 'pdf', 'png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'] }],
    });
    return r.canceled ? [] : r.filePaths;
  });
  ipcMain.handle('media:open', async (e, file) => openPresentation(file));
  ipcMain.handle('media:savePage', (e, dir, i, dataUrl) => {
    const f = path.join(dir, 'slide-' + String(i).padStart(3, '0') + '.png');
    fs.writeFileSync(f, Buffer.from(dataUrl.split(',')[1], 'base64'));
    return f;
  });
  ipcMain.handle('media:pagesDone', (e, dir) => { fs.writeFileSync(path.join(dir, 'done'), '1'); return true; });
  ipcMain.handle('media:savePages', (e, dir, pages) => {
    const out = pages.map((dataUrl, i) => {
      const f = path.join(dir, 'slide-' + String(i + 1).padStart(3, '0') + '.png');
      fs.writeFileSync(f, Buffer.from(dataUrl.split(',')[1], 'base64'));
      return f;
    });
    fs.writeFileSync(path.join(dir, 'done'), '1');
    return out;
  });
  ipcMain.handle('open:url', (e, url) => { if (/^https:\/\/(ebible\.org|www\.google\.com\/search)/.test(url)) shell.openExternal(url); });
  ipcMain.handle('media:openExternal', (e, file) => shell.openPath(file));
  ipcMain.handle('media:pickImage', async () => {
    const r = await dialog.showOpenDialog(operatorWin, { title: 'Choose picture', properties: ['openFile'], filters: [{ name: 'Pictures', extensions: ['png', 'jpg', 'jpeg', 'gif', 'bmp', 'webp'] }] });
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle('media:pickVideo', async () => {
    const r = await dialog.showOpenDialog(operatorWin, { title: 'Choose moving background (video)', properties: ['openFile'], filters: [{ name: 'Videos', extensions: ['mp4', 'webm', 'mov', 'm4v'] }] });
    return r.canceled ? null : r.filePaths[0];
  });

  ipcMain.handle('service:save', async (e, data) => {
    const r = await dialog.showSaveDialog(operatorWin, { title: 'Save service', defaultPath: 'Sunday Service.church.json', filters: [{ name: 'Service', extensions: ['json'] }] });
    if (r.canceled) return false;
    writeJSON(r.filePath, data); return true;
  });
  ipcMain.handle('service:open', async () => {
    const r = await dialog.showOpenDialog(operatorWin, { title: 'Open service', properties: ['openFile'], filters: [{ name: 'Service', extensions: ['json'] }] });
    return r.canceled ? null : readJSON(r.filePaths[0], null);
  });

  ipcMain.on('output:state', (e, state) => {
    lastOutputState = state;
    if (outputWin && !outputWin.isDestroyed()) outputWin.webContents.send('output:state', state);
  });
  ipcMain.handle('output:status', () => outputStatus());
  ipcMain.handle('output:toggle', (e, on) => {
    if (on) createOutput(); else if (outputWin) outputWin.close();
    return outputStatus();
  });
  ipcMain.on('output:key', (e, key) => sendOperator('output:key', key));
}

// ---------------- Slide Maker: sermon decks (.sermon files) and PowerPoint export ----------------
function sermonsDir() {
  const d = path.join(app.getPath('documents'), 'Praisenter', 'Sermons');
  fs.mkdirSync(d, { recursive: true });
  return d;
}
function safeFileName(s) { return String(s || 'Sermon').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Sermon'; }
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.bmp': 'image/bmp', '.webp': 'image/webp' };
function registerSermonIpc() {
  ipcMain.handle('sermon:read', (e, file) => {
    const d = readJSON(file, null);
    if (!d || !Array.isArray(d.slides)) throw new Error('This is not a Praisenter slides file.');
    return d;
  });
  ipcMain.handle('sermon:save', async (e, deck, file) => {
    if (!file) {
      const r = await dialog.showSaveDialog(operatorWin, { title: 'Save slides', defaultPath: path.join(sermonsDir(), safeFileName(deck.title) + '.sermon'), filters: [{ name: 'Praisenter slides', extensions: ['sermon'] }] });
      if (r.canceled) return null;
      file = r.filePath;
    }
    writeJSON(file, deck);
    return file;
  });
  ipcMain.handle('sermon:open', async () => {
    const r = await dialog.showOpenDialog(operatorWin, { title: 'Open slides', defaultPath: sermonsDir(), properties: ['openFile'], filters: [{ name: 'Praisenter slides', extensions: ['sermon'] }] });
    return r.canceled ? null : r.filePaths[0];
  });
  ipcMain.handle('file:dataUrl', (e, file) => {
    const ext = path.extname(file).toLowerCase();
    if (!MIME[ext]) throw new Error('Not a picture');
    return 'data:' + MIME[ext] + ';base64,' + fs.readFileSync(file).toString('base64');
  });
  ipcMain.handle('sermon:exportPptx', async (e, deck) => {
    const r = await dialog.showSaveDialog(operatorWin, { title: 'Save as PowerPoint', defaultPath: path.join(sermonsDir(), safeFileName(deck.title) + '.pptx'), filters: [{ name: 'PowerPoint', extensions: ['pptx'] }] });
    if (r.canceled) return null;
    await exportPptx(deck, r.filePath, (i, n) => sendOperator('sermon:exportProgress', { i, n }));
    return r.filePath;
  });
  // every word on the slides as a Word document (no pictures)
  ipcMain.handle('sermon:exportWord', async (e, title, blocks) => {
    const r = await dialog.showSaveDialog(operatorWin, { title: 'Save as Word', defaultPath: path.join(sermonsDir(), safeFileName(title) + '.docx'), filters: [{ name: 'Word document', extensions: ['docx'] }] });
    if (r.canceled) return null;
    const buf = await require('./wordfile').wordFile(title, blocks);
    try { fs.writeFileSync(r.filePath, buf); }
    catch (err) { throw ['EBUSY', 'EPERM', 'EACCES'].includes(err.code) ? new Error('That file is open in Word. Close it there, or save with another name.') : err; }
    return r.filePath;
  });
  // Worship tab: the songs in the worship slots as one PowerPoint file (a backup if Praisenter cannot run)
  ipcMain.handle('worship:exportPptx', async (e, set) => {
    const d = new Date(), name = `Worship songs ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const r = await dialog.showSaveDialog(operatorWin, { title: 'Save worship songs as PowerPoint', defaultPath: path.join(sermonsDir(), name + '.pptx'), filters: [{ name: 'PowerPoint', extensions: ['pptx'] }] });
    if (r.canceled) return null;
    await exportSongsPptx(set, r.filePath, (i, n) => sendOperator('worship:exportProgress', { i, n }));
    return r.filePath;
  });
}
// Draws each slide in a hidden window: the background becomes a picture, text, shapes and pictures stay editable in PowerPoint.
async function exportPptx(deck, file, onProgress) {
  const PptxGenJS = require('pptxgenjs');
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_WIDE';            // 13.333 x 7.5 inches = 1920 x 1080 at 144 px per inch
  pres.title = deck.title || 'Sermon';
  const IN = (px) => +(px / 144).toFixed(3);
  const PT = (px) => +(px * 0.5).toFixed(1);
  const hex = (c, def) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (m) return m[1].toUpperCase();
    const r = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || ''); if (r) return [r[1], r[2], r[3]].map(x => (+x).toString(16).padStart(2, '0')).join('').toUpperCase();
    return def;
  };
  // see-through part of an rgba() colour, as PowerPoint transparency (0-100)
  const alphaT = (c, base) => { const r = /rgba\([^)]*,\s*([\d.]+)\)/.exec(c || ''); const a = r ? parseFloat(r[1]) : 1; return Math.round(100 - (100 - (base || 0)) * a); };
  const win = new BrowserWindow({ show: false, width: 1920, height: 1080, useContentSize: true, webPreferences: { offscreen: true, contextIsolation: true } });
  try {
    await win.loadFile(path.join(__dirname, 'src', 'export.html'), pageOpts());
    win.webContents.setFrameRate(30);
    const slides = deck.slides || [];
    for (let i = 0; i < slides.length; i++) {
      const sl = slides[i];
      const info = await win.webContents.executeJavaScript(`exportRender(${JSON.stringify({ ...sl, minFont: deck.minFont || 0 })})`);
      await new Promise(res => setTimeout(res, 250));
      const img = await win.webContents.capturePage({ x: 0, y: 0, width: 1920, height: 1080 });
      const ps = pres.addSlide();
      ps.background = { data: 'image/png;base64,' + img.toPNG().toString('base64') };
      for (const el of sl.els || []) {
        const base = { x: IN(el.x), y: IN(el.y), w: IN(el.w), h: IN(el.h), rotate: el.rot || 0 };
        const transparency = el.opacity != null && el.opacity < 1 ? Math.round((1 - el.opacity) * 100) : 0;
        if (el.type === 'shape') {
          const sh = el.shape || 'rect';
          if (sh === 'line') { ps.addShape(pres.ShapeType.roundRect, { ...base, h: IN(Math.max(2, el.h)), fill: { color: hex(el.fill, 'FFFFFF'), transparency: alphaT(el.fill, transparency) }, rectRadius: IN(Math.max(2, el.h) / 2), line: { type: 'none' } }); continue; }
          const opts = { ...base, fill: el.fill && el.fill !== 'transparent' ? { color: hex(el.fill, 'FFFFFF'), transparency: alphaT(el.fill, transparency) } : { type: 'none' } };
          opts.line = el.stroke && el.strokeW ? { color: hex(el.stroke, 'FFFFFF'), width: PT(el.strokeW), transparency: alphaT(el.stroke, 0) } : { type: 'none' };
          if (el.shadow) opts.shadow = { type: 'outer', blur: 8, offset: 3, angle: 90, color: '000000', opacity: 0.22 };
          if (sh === 'round') opts.rectRadius = IN(Math.min(el.radius ?? 36, Math.min(el.w, el.h) / 2));
          ps.addShape(sh === 'ellipse' ? pres.ShapeType.ellipse : sh === 'round' ? pres.ShapeType.roundRect : pres.ShapeType.rect, opts);
        } else if (el.type === 'image') {
          if (!el.src) continue;
          // cut to its box here, because PowerPoint would stretch it
          const pic = await win.webContents.executeJavaScript(`exportPicture(${JSON.stringify({ src: el.src, x: el.x, y: el.y, w: el.w, h: el.h, fit: el.fit, pos: el.pos, radius: el.radius })})`).catch(() => null);
          if (!pic) continue;
          const o = { x: IN(pic.x), y: IN(pic.y), w: IN(pic.w), h: IN(pic.h), rotate: el.rot || 0, data: pic.data.replace(/^data:/, '') };
          if (transparency) o.transparency = transparency;
          ps.addImage(o);
          if (el.strokeW) ps.addShape(el.radius ? pres.ShapeType.roundRect : pres.ShapeType.rect, { ...base, fill: { type: 'none' }, line: { color: hex(el.stroke, 'FFFFFF'), width: PT(el.strokeW) }, ...(el.radius ? { rectRadius: IN(Math.min(el.radius, Math.min(el.w, el.h) / 2)) } : {}) });
        } else if (el.type === 'text') {
          const t = info.texts[el.id]; if (!t) continue;
          const color = hex(el.color, 'FFFFFF');
          const runs = [];
          t.lines.forEach((ln, li) => {
            const segs = ln.length ? ln : [{ text: ' ' }];
            segs.forEach((sg, si) => runs.push({ text: sg.text, options: {
              bold: sg.b != null ? sg.b : !!el.bold, italic: sg.i != null ? sg.i : !!el.italic, underline: (sg.u != null ? sg.u : !!el.underline) ? { style: 'sng' } : undefined,
              color: hex(sg.color, color), breakLine: si === segs.length - 1 && li < t.lines.length - 1,
              ...(si === 0 && el.list === 'bullet' ? { bullet: { indent: PT(t.fs * 1.1) } } : {}),
              ...(si === 0 && el.list === 'number' ? { bullet: { type: 'number', indent: PT(t.fs * 1.4) } } : {}),
              ...(si === 0 && el.gap && li > 0 ? { paraSpaceBefore: PT(t.fs * el.gap) } : {}),
            } }));
          });
          const pad = el.pad ?? (el.fill ? 40 : 0);
          const o = { ...base, fontFace: el.font || 'Segoe UI', fontSize: PT(t.fs), align: el.align || 'left', valign: { top: 'top', bottom: 'bottom' }[el.valign] || 'middle',
            lineSpacingMultiple: el.lh || 1.25, margin: PT(pad), fit: 'none', wrap: true };
          if (el.caps) runs.forEach(rn => { rn.text = rn.text.toUpperCase(); });
          if (el.ls) o.charSpacing = PT(el.ls);
          if (el.fill) o.fill = { color: hex(el.fill, '000000'), transparency: Math.round((1 - (el.fillA ?? 1)) * 100) };
          if (el.radius && el.fill) { o.shape = pres.ShapeType.roundRect; o.rectRadius = IN(Math.min(el.radius, Math.min(el.w, el.h) / 2)); }
          if (el.shadow) o.shadow = { type: 'outer', blur: 6, offset: 2, angle: 90, color: '000000', opacity: 0.7 };
          if (transparency) o.transparency = transparency;
          ps.addText(runs, o);
        }
      }
      if (sl.notes) ps.addNotes(String(sl.notes));
      onProgress && onProgress(i + 1, slides.length);
    }
    const buf = await pres.write({ outputType: 'nodebuffer' });
    fs.writeFileSync(file, buf);
  } finally { if (!win.isDestroyed()) win.destroy(); }
}

// Song slides: the background (with its dim) becomes a picture, the lyrics stay editable text in the same font, size and colour.
async function exportSongsPptx(set, file, onProgress) {
  const PptxGenJS = require('pptxgenjs');
  const pres = new PptxGenJS();
  pres.layout = 'LAYOUT_WIDE';            // 13.333 x 7.5 inches = 1920 x 1080 at 144 px per inch
  pres.title = 'Worship songs';
  const IN = (px) => +(px / 144).toFixed(3);
  const PT = (px) => +(px * 0.5).toFixed(1);
  const hex = (c) => (/^#?([0-9a-f]{6})$/i.exec(c || '') || [0, 'FFFFFF'])[1].toUpperCase();
  const songs = (set && set.songs) || [];
  const total = songs.reduce((n, s) => n + s.slides.length, 0);
  if (!total) throw new Error('No worship songs to save.');
  const win = new BrowserWindow({ show: false, width: 1920, height: 1080, useContentSize: true, webPreferences: { offscreen: true, contextIsolation: true } });
  let done = 0;
  try {
    await win.loadFile(path.join(__dirname, 'src', 'export.html'), pageOpts());
    win.webContents.setFrameRate(30);
    for (const song of songs) {
      let lastBg = null, lastImg = null;
      for (const sl of song.slides) {
        const info = await win.webContents.executeJavaScript(`exportSongRender(${JSON.stringify(sl)}, ${JSON.stringify(song.theme)})`);
        // the background is the same for the whole song: draw it once
        if (!lastImg || lastBg !== sl.kind) {
          await new Promise(res => setTimeout(res, 350));
          lastImg = (await win.webContents.capturePage({ x: 0, y: 0, width: 1920, height: 1080 })).toJPEG(92).toString('base64');
          lastBg = sl.kind;
        }
        const ps = pres.addSlide();
        ps.background = { data: 'image/jpeg;base64,' + lastImg };
        for (const b of info.boxes) {
          const o = { x: IN(b.x), y: IN(b.y), w: IN(b.w), h: IN(b.h), fontFace: b.font || 'Segoe UI', fontSize: PT(b.fs), color: hex(b.color), bold: b.bold,
            align: ['left', 'right', 'center', 'justify'].includes(b.align) ? b.align : 'center', valign: 'middle', lineSpacingMultiple: +(b.lh || 1.22).toFixed(2),
            margin: 0, fit: 'none', wrap: true };
          if (b.opacity < 1) o.transparency = Math.round((1 - b.opacity) * 100);
          if (b.shadow) o.shadow = { type: 'outer', blur: 6, offset: 2, angle: 90, color: '000000', opacity: 0.75 };
          ps.addText(b.text.replace(/\r/g, ''), o);
        }
        ps.addNotes(`${song.title} - ${sl.label || sl.section || ''}`);
        onProgress && onProgress(++done, total);
      }
    }
    const buf = await pres.write({ outputType: 'nodebuffer' });
    fs.writeFileSync(file, buf);
  } finally { if (!win.isDestroyed()) win.destroy(); }
}

function migrateOldData() {
  try {
    const oldDir = path.join(app.getPath('appData'), 'Church Presenter');
    if (!fs.existsSync(oldDir) || fs.existsSync(P.songs())) return;
    fs.mkdirSync(USER(), { recursive: true });
    for (const f of ['songs.json', 'settings.json']) if (fs.existsSync(path.join(oldDir, f))) fs.copyFileSync(path.join(oldDir, f), path.join(USER(), f));
    if (fs.existsSync(path.join(oldDir, 'bibles'))) fs.cpSync(path.join(oldDir, 'bibles'), P.bibles(), { recursive: true });
  } catch (e) { console.error('migration', e); }
}

app.whenReady().then(() => {
  migrateOldData();
  Menu.setApplicationMenu(null);
  extras = require('./extras').setup({ app, onChange: (s) => sendOperator('extras:status', s) });
  ipcMain.handle('extras:status', () => extras.status());
  ipcMain.handle('extras:start', () => { extras.start(); return extras.status(); });
  registerIpc();
  registerSermonIpc();
  getSongs();   // make sure the song library exists before the Songs folder is read
  try {
    folders = Folders.setup({
      app, readJSON, writeJSON, songsFile: P.songs, importBible, bibleUserDir: P.bibles,
      onSongsChanged: () => sendOperator('songs:changed'),
      onBiblesChanged: () => { bibleIndex = null; sendOperator('bibles:changed'); },
      seedList: readJSON(path.join(__dirname, 'data', 'church-songs.json'), []),
      getSettings, setSettings: setSettingsRaw,
    });
  } catch (e) { console.error('folders', e); }
  createOperator();
  if (getSettings().outputEnabled) createOutput();
  const refresh = () => { positionOutput(); sendOperator('output:status', outputStatus()); };
  screen.on('display-added', refresh);
  screen.on('display-removed', refresh);
});
app.on('window-all-closed', () => app.quit());
