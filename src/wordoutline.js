// "Save as Word": reads every word on the slides (as they are now, with all changes made by hand)
// and puts them in order: sermon title, a heading for each main point, then its text, lists and verses.
// Result: [{ t: 'title'|'label'|'h1'|'h2'|'h3'|'p'|'strong'|'quote'|'ref'|'item'|'note', runs: [{ text, b, i, u }], list }]
/* global SlideRender */
(function (root) {
  const TITLE = ['btitle', 'ptitle', 'title', 'header'], KICK = ['kicker', 'pkicker', 'label'];
  const SUB = ['bandsub', 'psub', 'sub'];
  // slides that start a new part of the document even though there is no big heading slide before them
  const PART = /appl|conclu|discuss|reflect|respon|prayer|invitation|closing|summary|takeaway|aplikasyon|konklusyon|pagtapos|pangwakas|panalangin/i;
  const norm = (s) => String(s || '').toLowerCase().replace(/[“”"'‘’.,:;!?—–-]+/g, ' ').replace(/\s+/g, ' ').trim();

  // the lines of a text box, with bold / italic / underlined words kept
  function linesOf(e) {
    const box = document.createElement('div'); box.innerHTML = SlideRender.cleanHtml(e.html != null ? e.html : SlideRender.textToHtml(e.text));
    const rows = [...box.childNodes].map(row => {
      const runs = [];
      const walk = (n, f) => {
        if (n.nodeType === 3) { if (n.nodeValue) runs.push({ text: n.nodeValue.replace(/\s+/g, ' '), ...f }); return; }
        if (n.nodeType !== 1) return;
        if (n.tagName === 'BR') { runs.push({ text: ' ', ...f }); return; }
        const st = n.style || {}, tag = n.tagName, g = { ...f };
        if (tag === 'B' || tag === 'STRONG' || parseInt(st.fontWeight) >= 600 || st.fontWeight === 'bold') g.b = true;
        if (tag === 'I' || tag === 'EM' || st.fontStyle === 'italic') g.i = true;
        if (tag === 'U' || /underline/.test(st.textDecoration || st.textDecorationLine || '')) g.u = true;
        n.childNodes.forEach(c => walk(c, g));
      };
      walk(row, {});
      return runs;
    });
    return rows.filter(r => r.some(x => x.text.trim()));
  }
  const textOf = (rows) => rows.map(r => r.map(x => x.text).join('')).join(' ').replace(/\s+/g, ' ').trim();
  // "POINT 1" -> "Point 1" (labels are written in capitals on the slides)
  const calm = (s) => (s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[\s(·/-])([a-zà-ÿ])/g, (a, b, c) => b + c.toUpperCase()) : s);

  function outline(deck) {
    const out = [];
    let section = null, lastTitle = '', listNo = 0, first = true, sermon = '', lastRefs = '', refsAt = 0;
    const add = (t, runs, extra) => out.push({ t, runs: typeof runs === 'string' ? [{ text: runs }] : runs, ...extra });
    const addRows = (t, rows, extra) => rows.forEach(r => add(t, r, extra));
    (deck.slides || []).forEach((s) => {
      const els = (s.els || []).filter(e => e.type === 'text' && e.role !== 'qmark').map(e => ({ e, role: e.role || '', rows: linesOf(e) })).filter(x => x.rows.length);
      const take = (roles) => { const i = els.findIndex(x => roles.includes(x.role)); return i >= 0 ? els.splice(i, 1)[0] : null; };
      const kEl = take(KICK), tEl = take(TITLE);
      const kick = kEl ? calm(textOf(kEl.rows)) : '', title = tEl ? textOf(tEl.rows) : '';
      if (first && s.kind === 'title') {
        if (kick) add('label', kick);
        if (title) add('title', title);
        section = null; lastTitle = title; sermon = title;
      } else if (s.kind === 'section' || s.kind === 'title') {
        const head = [kick, title].filter(Boolean).join(': ');
        if (head) add('h1', head);
        section = { kick, title }; lastTitle = title;
      } else {
        const part = PART.test(kick) || (!kick && PART.test(title));
        // the sermon's own title is already at the top; a verse's heading is repeated in its reference line
        const refEl = els.find(x => x.role === 'cref' || x.role === 'ref');
        const known = title && (norm(title) === norm(sermon) || (refEl && norm(textOf(refEl.rows)).startsWith(norm(title))));
        const sameTitle = title && (norm(title) === norm(lastTitle) || (section && norm(title) === norm(section.title)));
        // a new part of the sermon (application, reflection...) gets its own main heading, once
        if (part && (!section || norm(section.kick) !== norm(kick || title))) {
          add('h1', kick || title); section = { kick: kick || title, title: '' };
          if (title && kick && !known && norm(title) !== norm(kick)) add('h2', title);
        } else {
          const kickNew = kick && !(section && norm(section.kick) === norm(kick)) && norm(kick) !== norm(title);
          if (known && !sameTitle && kickNew && !section) { add('h1', kick); }
          else if (title && !sameTitle && !known) { if (kickNew) add('label', kick); add(section ? 'h2' : 'h1', title); }
          else if (kickNew && norm(kick) !== norm(lastTitle) && !sameTitle) add('label', kick);
        }
        if (title) lastTitle = title;
      }
      first = false;
      // everything else on the slide, in order
      let inList = false;
      for (let i = 0; i < els.length; i++) {
        const { role, rows, e } = els[i], next = els[i + 1];
        if (role === 'numtxt' && next && next.role === 'ink') {      // numbered rows
          if (!inList) { listNo++; inList = true; }
          next.rows.forEach((r, k) => add(k ? 'p' : 'item', r, { list: listNo }));
          i++; continue;
        }
        if (role !== 'clabel') inList = false;
        if (role === 'numtxt') addRows('strong', rows);
        else if (role === 'clabel') {                                // idea boxes: "label: title"
          const lab = calm(textOf(rows));
          if (/^\d+$/.test(lab) && next && next.role === 'ctitle' && !(els[i + 2] && els[i + 2].role === 'cbody')) {   // short numbered ideas
            if (!inList) listNo++;
            inList = true;
            next.rows.forEach((r, k) => add(k ? 'p' : 'item', r, { list: listNo })); i++; continue;
          }
          inList = false;
          if (next && (next.role === 'ctitle' || next.role === 'ititle')) { add('h3', lab.replace(/[:.]$/, '') + (/^\d+$/.test(lab) ? '. ' : ': ') + textOf(next.rows)); i++; }
          else add('h3', lab);
        } else if (role === 'ctitle' || role === 'ititle' || role === 'ihuge') addRows(role === 'ihuge' ? 'h2' : 'h3', rows);
        else if (role === 'inkQuote' || role === 'verse') {
          const q = textOf(rows), marked = /^["“]/.test(q);
          rows.forEach((r, k) => add('quote', [...(!marked && k === 0 ? [{ text: '“' }] : []), ...r, ...(!marked && k === rows.length - 1 ? [{ text: '”' }] : [])]));
        } else if (role === 'cref' || role === 'ref') addRows('ref', rows);
        else if (SUB.includes(role)) { addRows('sub', rows); if (s.kind === 'section') { lastRefs = norm(textOf(rows)); refsAt = out.length - 1; } }
        else if (role === 'softtxt' && lastRefs && norm(textOf(rows)) === 'supporting verses ' + lastRefs) { out[refsAt].runs.unshift({ text: 'Supporting Verses: ', b: true }); lastRefs = ''; }   // already under the main point: only add the label there
        else if (role === 'ibig') addRows('strong', rows);
        else if (e.list) { listNo++; rows.forEach(r => add('item', r, { list: listNo, bullet: e.list === 'bullet' })); }
        else addRows('p', rows);
      }
      const notes = String(s.notes || '').trim();
      if (notes) notes.split(/\n+/).filter(l => l.trim()).forEach((l, k) => add('note', [...(k ? [] : [{ text: 'Notes: ', b: true }]), { text: l.trim() }]));
    });
    return out;
  }
  root.WordOutline = { outline };
})(typeof window !== 'undefined' ? window : globalThis);
