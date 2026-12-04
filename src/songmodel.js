// Song sections and arrangement. Shared by the main process (files) and the operator window.
// A song has: sections: [{ name: 'Verse 1', text: '...' }], arrangement: ['Verse 1', 'Chorus', ...]
(function (root) {
  const TYPES = ['Instrumental', 'Intro', 'Verse', 'Pre-Chorus', 'Chorus', 'Bridge', 'Tag', 'Ending'];
  const SHORT = { Instrumental: 'Inst', Intro: 'In', Verse: 'V', 'Pre-Chorus': 'PC', Chorus: 'C', Bridge: 'B', Tag: 'T', Ending: 'E' };

  // Map any label to [type, number|null]. Unknown labels keep their own name as type.
  function parseLabel(label) {
    let l = String(label || '').trim().replace(/[:.]+$/, '');
    const m = l.match(/^(.*?)[\s#]*(\d+)$/);
    let base = m ? m[1].trim() : l, num = m ? parseInt(m[2], 10) : null;
    const b = base.toLowerCase().replace(/[^a-z]/g, '');
    const map = {
      instrumental: 'Instrumental', inst: 'Instrumental', interlude: 'Instrumental', musicbreak: 'Instrumental', solo: 'Instrumental',
      intro: 'Intro', introduction: 'Intro',
      verse: 'Verse', v: 'Verse', stanza: 'Verse', berso: 'Verse',
      prechorus: 'Pre-Chorus', pc: 'Pre-Chorus', pre: 'Pre-Chorus', lift: 'Pre-Chorus', channel: 'Pre-Chorus',
      chorus: 'Chorus', c: 'Chorus', refrain: 'Chorus', koro: 'Chorus',
      bridge: 'Bridge', b: 'Bridge',
      tag: 'Tag',
      ending: 'Ending', outro: 'Ending', end: 'Ending', coda: 'Ending', e: 'Ending',
    };
    const type = map[b] || base || 'Verse';
    return [type, num];
  }
  function typeOf(name) { return parseLabel(name)[0]; }

  // Give sections their proper names: Verse always numbered; others numbered only if there are 2+.
  // If every part of a type already has its own number, that numbering is kept (closed up 1, 2, 3...),
  // so moving the boxes around never renames them. Otherwise parts are numbered by position.
  function nameSections(list) {   // list: [{type, num?, ...}] -> sets .name and .num
    const byType = {};
    list.forEach(s => (byType[s.type] = byType[s.type] || []).push(s));
    for (const [type, arr] of Object.entries(byType)) {
      const nums = arr.map(s => s.num);
      const keep = nums.every(n => n != null) && new Set(nums).size === nums.length;
      const ordered = keep ? arr.slice().sort((a, b) => a.num - b.num) : arr;
      ordered.forEach((s, i) => {
        s.num = i + 1;
        s.name = (type === 'Verse' || arr.length > 1) ? `${type} ${i + 1}` : type;
      });
    }
    return list;
  }

  function isLabelLine(line) {
    const t = line.trim();
    let m;
    if ((m = t.match(/^#{2,6}\s+(.+?)\s*:?\s*$/))) return m[1];
    if ((m = t.match(/^\[(.+?)\]$/))) return m[1];
    if ((m = t.match(/^\*\*(.+?)\*\*:?$/))) return m[1];
    if ((m = t.match(/^\(?\s*((?:verse|chorus|refrain|bridge|pre-?chorus|tag|ending|intro|outro|koro|instrumental|interlude)\s*\d*)\s*\)?\s*:?$/i))) return m[1];
    return null;
  }

  // Turn free text (old lyrics with [Labels], pasted lyrics, or markdown body) into sections + arrangement
  function fromText(text) {
    const lines = String(text || '').replace(/\r/g, '').split('\n');
    const order = [];          // labels in the order they appear (repeats included)
    const byKey = new Map();   // normalized label -> section
    let cur = null;
    const keyOf = (type, num) => type + '|' + (num == null ? '' : num);
    const DISCARD = { discard: true, lines: [] };
    for (const raw of lines) {
      const label = isLabelLine(raw);
      if (label != null) {
        const [type, num] = parseLabel(label);
        const k = keyOf(type, num);
        let sec = byKey.get(k);
        if (!sec) { sec = { type, num, lines: [] }; byKey.set(k, sec); cur = sec; }
        else cur = sec.lines.join('').trim() ? DISCARD : sec;   // repeated label: its words are already known
        order.push(sec);
        continue;
      }
      if (!cur) {
        if (!raw.trim()) continue;
        cur = { type: 'Verse', num: 1, lines: [] }; byKey.set(keyOf('Verse', 1), cur); order.push(cur);
      }
      if (cur.discard) continue;
      cur.lines.push(raw.replace(/\s+$/, ''));
    }
    const secs = [...byKey.values()];
    // Keep numbering the writer used where possible, otherwise number by order
    secs.forEach(s => { s.text = s.lines.join('\n').replace(/^\n+|\n+$/g, '').replace(/\n{3,}/g, '\n\n'); });
    nameSections(secs);
    const sections = secs.map(s => ({ name: s.name, text: s.type === 'Instrumental' ? '' : s.text }));
    const arrangementNames = order.map(o => o.name);
    const hasRepeats = new Set(arrangementNames).size !== arrangementNames.length;
    return { sections, arrangement: hasRepeats ? arrangementNames : [] };
  }

  function toLyrics(song) {   // plain text with [Labels], used for search and old code paths
    return (song.sections || []).map(s => `[${s.name}]\n${s.text || ''}`.trim()).join('\n\n');
  }

  function ensureSections(song) {
    if (Array.isArray(song.sections)) return song;
    const r = fromText(song.lyrics || '');
    return { ...song, sections: r.sections, arrangement: r.arrangement };
  }

  const FREE_RANK = { Instrumental: 0, Intro: 1, Verse: 2, 'Pre-Chorus': 3, Chorus: 4, Bridge: 5, Tag: 6, Ending: 7 };
  // Free Flow: every section once, Instrumental first (added if the song has none)
  function freeOrder(song) {
    const secs = (song.sections || []).map((s, i) => ({ ...s, i }));
    if (!secs.some(s => typeOf(s.name) === 'Instrumental')) secs.push({ name: 'Instrumental', text: '', i: -1, virtual: true });
    const num = (x) => { const n = parseLabel(x.name)[1]; return n == null ? 0 : n; };
    return secs.sort((a, b) => ((FREE_RANK[typeOf(a.name)] ?? 8) - (FREE_RANK[typeOf(b.name)] ?? 8)) || (num(a) - num(b)) || (a.i - b.i));
  }
  // Song Order: the arrangement (repeats allowed), or creation order if no arrangement
  function songOrder(song) {
    const secs = song.sections || [];
    const arr = (song.arrangement || []).filter(n => secs.some(s => s.name === n));
    if (!arr.length) return secs.slice();
    return arr.map(n => secs.find(s => s.name === n));
  }
  function shortName(name) {
    const [type, num] = parseLabel(name);
    return (SHORT[type] || name) + (num != null ? num : '');
  }

  const api = { TYPES, parseLabel, typeOf, nameSections, fromText, toLyrics, ensureSections, freeOrder, songOrder, shortName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SongModel = api;
})(typeof window !== 'undefined' ? window : globalThis);
