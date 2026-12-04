// Watched folders in Documents\Praisenter:
//   Songs  - every .md / .txt file is a song (title, author, lyrics)
//   Bibles - every Bible file dropped here is added as a Bible version
const fs = require('fs');
const path = require('path');
const SongModel = require('./src/songmodel.js');

const SONG_TEMPLATE = `# Song Title Here
Author: Writer or band name
CCLI:
Arrangement: Instrumental, Verse 1, Chorus, Verse 2, Chorus, Bridge, Chorus

<!--
How to write a song file (this part between the arrows is ignored):
- The first line starting with "# " is the song title.
- "Author:" is the writer or band, so songs with the same title can be told apart.
- Each part of the song starts with "## " and a name: ## Verse 1, ## Chorus, ## Bridge ...
- Use ## Instrumental (with nothing under it) for a music-only part.
- An empty line inside a part starts a new slide at that spot.
- "Arrangement:" is the order the song is sung in (repeats allowed). Leave it empty to use the order of the parts.
- Save the file in this Songs folder. Praisenter adds or updates it by itself.
- Files whose name starts with _ (like this one) are ignored.
-->

## Instrumental

## Verse 1
First line of verse one
Second line of verse one

## Chorus
First line of the chorus
Second line of the chorus

## Verse 2
First line of verse two

## Bridge
Bridge line
`;

const BIBLES_README = `Put Bible files in this folder and Praisenter adds them as Bible versions by itself.

Supported files: USFM zip (from ebible.org), Zefania or OSIS .xml, VPL .txt, Praisenter .json

Name the file like this so Praisenter knows what it is:
    SHORTNAME - Full name - Language.zip
For example:
    HIL - Ang Pulong Sang Dios - Hiligaynon.zip
    NIV - New International Version - English.xml

Only add Bibles that your church is allowed to use (many modern versions are copyrighted).
To remove a version, delete its file from this folder.
`;

function safeName(s) { return String(s || '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 80); }

function parseSongMd(text, fallbackTitle) {
  let t = String(text).replace(/^﻿/, '').replace(/\r/g, '').replace(/<!--[\s\S]*?-->/g, '');
  const meta = {};
  const fm = t.match(/^---\n([\s\S]*?)\n---\n?/);
  if (fm) { fm[1].split('\n').forEach(l => { const m = l.match(/^(\w+)\s*:\s*(.*)$/); if (m) meta[m[1].toLowerCase()] = m[2].trim().replace(/^["']|["']$/g, ''); }); t = t.slice(fm[0].length); }
  const body = [];
  let started = false;
  for (const raw of t.split('\n')) {
    const line = raw.trimEnd();
    let m;
    if (!started && !meta.title && (m = line.match(/^#\s+(.+)$/))) { meta.title = m[1].trim(); continue; }
    if (!started && (m = line.match(/^(title|author|by|writer|artist|copyright|ccli|key|arrangement|order)\s*:\s*(.*)$/i))) {
      const k = m[1].toLowerCase();
      const key = { by: 'author', writer: 'author', artist: 'author', order: 'arrangement' }[k] || k;
      if (!meta[key]) meta[key] = m[2].trim();
      continue;
    }
    if (line.trim()) started = true;
    body.push(line.replace(/^\s*[-*]\s+(?=\S)/, ''));
  }
  const r = SongModel.fromText(body.join('\n'));
  let arrangement = r.arrangement;
  if (meta.arrangement) {
    const names = r.sections.map(x => x.name);
    const want = meta.arrangement.split(/[,>→]+/).map(x => x.trim()).filter(Boolean).map(x => {
      if (names.includes(x)) return x;
      const [type, num] = SongModel.parseLabel(x);   // allow short forms like V1, C, B
      return names.find(n => { const [t2, n2] = SongModel.parseLabel(n); return t2 === type && (num == null ? true : n2 === num); });
    }).filter(Boolean);
    if (want.length) arrangement = want;
  }
  const song = { title: meta.title || fallbackTitle || 'Untitled', author: meta.author || '', copyright: meta.copyright || '', ccli: meta.ccli || '', sections: r.sections, arrangement };
  song.lyrics = SongModel.toLyrics(song);
  return song;
}

function songToMd(song) {
  song = SongModel.ensureSections(song);
  const head = [`# ${song.title || 'Untitled'}`, `Author: ${song.author || ''}`];
  if (song.copyright) head.push(`Copyright: ${song.copyright}`);
  head.push(`CCLI: ${song.ccli || ''}`);
  head.push(`Arrangement: ${(song.arrangement || []).join(', ')}`);
  const secs = song.sections || [];
  const body = secs.length
    ? secs.map(x => `## ${x.name}\n${(x.text || '').trim()}`.trim()).join('\n\n')
    : '<!-- Add the song parts here: ## Verse 1, ## Chorus, ## Bridge ... with the lyrics under each. -->';
  return head.join('\n') + '\n\n' + body + '\n';
}

function setup({ app, readJSON, writeJSON, songsFile, importBible, bibleUserDir, onSongsChanged, onBiblesChanged, seedList, getSettings, setSettings }) {
  const root = path.join(app.getPath('documents'), 'Praisenter');
  const songsDir = path.join(root, 'Songs');
  const biblesDir = path.join(root, 'Bibles');
  fs.mkdirSync(songsDir, { recursive: true });
  fs.mkdirSync(biblesDir, { recursive: true });
  const tpl = path.join(songsDir, '_TEMPLATE - copy me.md');
  if (!fs.existsSync(tpl) || !fs.readFileSync(tpl, 'utf8').includes('Arrangement:')) fs.writeFileSync(tpl, SONG_TEMPLATE, 'utf8');
  const rd = path.join(biblesDir, '_READ ME.txt');
  if (!fs.existsSync(rd)) fs.writeFileSync(rd, BIBLES_README, 'utf8');

  // First run: create a file for each song of the church's usual line-up (lyrics to be pasted in)
  const st = getSettings();
  if (!st.seededSongFiles && Array.isArray(seedList)) {
    for (const [title, author] of seedList) {
      const f = path.join(songsDir, safeName(title + (author ? ' - ' + author : '')) + '.md');
      if (!fs.existsSync(f)) fs.writeFileSync(f, songToMd({ title, author, lyrics: '' }), 'utf8');
    }
    setSettings({ seededSongFiles: true });
  }

  // One-time conversion of song files to the sections format
  if (!getSettings().sectionsMigrated) {
    for (const f of fs.readdirSync(songsDir)) {
      if (!/\.(md|markdown|txt)$/i.test(f) || f.startsWith('_')) continue;
      const full = path.join(songsDir, f);
      try { fs.writeFileSync(full, songToMd(parseSongMd(fs.readFileSync(full, 'utf8'), path.basename(f, path.extname(f)))), 'utf8'); } catch (e) { console.error('convert', f, e.message); }
    }
    setSettings({ sectionsMigrated: true, maxLinesPerSlide: 4 });
  }

  function songId(file) { return 'file:' + path.basename(file).toLowerCase(); }

  function scanSongs() {
    const songs = readJSON(songsFile(), []);
    const files = fs.readdirSync(songsDir).filter(f => /\.(md|markdown|txt)$/i.test(f) && !f.startsWith('_') && !f.startsWith('~'));
    const seen = new Set();
    let changed = false;
    for (const f of files) {
      const full = path.join(songsDir, f);
      let stt; try { stt = fs.statSync(full); } catch { continue; }
      const id = songId(full); seen.add(id);
      const cur = songs.find(s => s.id === id);
      if (cur && cur.fileMtime === stt.mtimeMs) continue;
      let parsed;
      try { parsed = parseSongMd(fs.readFileSync(full, 'utf8'), path.basename(f, path.extname(f))); } catch { continue; }
      const song = { ...(cur || {}), ...parsed, id, file: full, fileMtime: stt.mtimeMs };
      delete song.repeatChorus;
      if (cur) songs[songs.indexOf(cur)] = song; else songs.push(song);
      changed = true;
    }
    const kept = songs.filter(s => !(s.id || '').startsWith('file:') || seen.has(s.id));
    if (kept.length !== songs.length) changed = true;
    if (changed) { writeJSON(songsFile(), kept); onSongsChanged(); }
  }

  function saveSongFile(song) {
    let file = song.file;
    if (!file || !fs.existsSync(path.dirname(file))) file = path.join(songsDir, safeName(song.title + (song.author ? ' - ' + song.author : '')) + '.md');
    fs.writeFileSync(file, songToMd(song), 'utf8');
    const stt = fs.statSync(file);
    return { ...song, id: songId(file), file, fileMtime: stt.mtimeMs };
  }

  const BIBLE_EXT = /\.(zip|usfm|sfm|xml|osis|json|txt)$/i;
  async function scanBibles() {
    const state = getSettings().bibleFolderState || {};
    const files = fs.readdirSync(biblesDir).filter(f => BIBLE_EXT.test(f) && !f.startsWith('_'));
    let changed = false;
    const next = {};
    for (const f of files) {
      const full = path.join(biblesDir, f);
      let stt; try { stt = fs.statSync(full); } catch { continue; }
      const prev = state[f];
      if (prev && prev.mtime === stt.mtimeMs) { next[f] = prev; continue; }
      const parts = path.basename(f, path.extname(f)).split(/\s+-\s+/);
      const meta = { id: parts[0], name: parts[1] || parts[0], language: parts[2] || 'Other', license: 'Added from the Bibles folder' };
      try {
        const r = await importBible(full, meta);
        next[f] = { mtime: stt.mtimeMs, id: r.id };
        changed = true;
      } catch (e) { next[f] = { mtime: stt.mtimeMs, error: e.message }; console.error('Bible import failed', f, e.message); }
    }
    // Files removed from the folder: remove their Bible version
    for (const [f, info] of Object.entries(state)) {
      if (!next[f] && info.id) {
        const p = path.join(bibleUserDir(), info.id + '.json');
        if (fs.existsSync(p)) { fs.unlinkSync(p); changed = true; }
      }
    }
    setSettings({ bibleFolderState: next });
    if (changed) onBiblesChanged();
  }

  const debounce = (fn, ms) => { let t; return () => { clearTimeout(t); t = setTimeout(() => { Promise.resolve().then(fn).catch(e => console.error(e)); }, ms); }; };
  const rescanSongs = debounce(scanSongs, 700);
  const rescanBibles = debounce(scanBibles, 1500);
  try { fs.watch(songsDir, rescanSongs); } catch (e) { console.error('watch songs', e); }
  try { fs.watch(biblesDir, rescanBibles); } catch (e) { console.error('watch bibles', e); }
  // Also re-check every 20 seconds in case the folder watcher misses something (e.g. network folders)
  setInterval(() => { rescanSongs(); rescanBibles(); }, 20000).unref?.();

  scanSongs();
  scanBibles().catch(e => console.error(e));
  return { songsDir, biblesDir, saveSongFile, scanSongs };
}

module.exports = { setup, parseSongMd, songToMd };
