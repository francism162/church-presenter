// Book names (English / Tagalog / Hiligaynon) and a Bible reference parser.
// Works both in Node (main process) and in the browser (operator window).
(function (root) {
  const RAW = [
    ['GEN', 'Genesis', 'Genesis', 'Genesis', 'gen ge gn'],
    ['EXO', 'Exodus', 'Exodo', 'Exodo', 'ex exo exod'],
    ['LEV', 'Leviticus', 'Levitico', 'Levitico', 'lev le lv'],
    ['NUM', 'Numbers', 'Mga Bilang', 'Numeros', 'num nu nm bilang'],
    ['DEU', 'Deuteronomy', 'Deuteronomio', 'Deuteronomio', 'deut deu dt'],
    ['JOS', 'Joshua', 'Josue', 'Josue', 'josh jos'],
    ['JDG', 'Judges', 'Mga Hukom', 'Mga Hukom', 'judg jdg jg hukom'],
    ['RUT', 'Ruth', 'Ruth', 'Rut', 'ru rut'],
    ['1SA', '1 Samuel', '1 Samuel', '1 Samuel', '1sam 1sa 1 sam'],
    ['2SA', '2 Samuel', '2 Samuel', '2 Samuel', '2sam 2sa 2 sam'],
    ['1KI', '1 Kings', '1 Mga Hari', '1 Mga Hari', '1kgs 1ki 1 kgs 1 hari'],
    ['2KI', '2 Kings', '2 Mga Hari', '2 Mga Hari', '2kgs 2ki 2 kgs 2 hari'],
    ['1CH', '1 Chronicles', '1 Mga Cronica', '1 Cronicas', '1chr 1ch 1 chr 1 cronica 1 cronicas'],
    ['2CH', '2 Chronicles', '2 Mga Cronica', '2 Cronicas', '2chr 2ch 2 chr 2 cronica 2 cronicas'],
    ['EZR', 'Ezra', 'Ezra', 'Esdras', 'ezr'],
    ['NEH', 'Nehemiah', 'Nehemias', 'Nehemias', 'neh ne'],
    ['EST', 'Esther', 'Esther', 'Ester', 'est esth'],
    ['JOB', 'Job', 'Job', 'Job', 'jb'],
    ['PSA', 'Psalms', 'Mga Awit', 'Salmo', 'ps psa psalm pss awit salmos'],
    ['PRO', 'Proverbs', 'Mga Kawikaan', 'Hulubaton', 'prov pro prv pr kawikaan'],
    ['ECC', 'Ecclesiastes', 'Eclesiastes', 'Manugwali', 'eccl ecc ec qoh mangangaral'],
    ['SNG', 'Song of Solomon', 'Awit ni Solomon', 'Ambahanon ni Solomon', 'song sos sng song of songs awit ng mga awit ambahanon'],
    ['ISA', 'Isaiah', 'Isaias', 'Isaias', 'isa is'],
    ['JER', 'Jeremiah', 'Jeremias', 'Jeremias', 'jer je jr'],
    ['LAM', 'Lamentations', 'Mga Panaghoy', 'Panalabiton', 'lam la panaghoy'],
    ['EZK', 'Ezekiel', 'Ezekiel', 'Ezequiel', 'ezek eze ezk'],
    ['DAN', 'Daniel', 'Daniel', 'Daniel', 'dan da dn'],
    ['HOS', 'Hosea', 'Oseas', 'Oseas', 'hos ho'],
    ['JOL', 'Joel', 'Joel', 'Joel', 'jl'],
    ['AMO', 'Amos', 'Amos', 'Amos', 'am'],
    ['OBA', 'Obadiah', 'Obadias', 'Abdias', 'obad ob'],
    ['JON', 'Jonah', 'Jonas', 'Jonas', 'jnh'],
    ['MIC', 'Micah', 'Mikas', 'Miqueas', 'mic mi'],
    ['NAM', 'Nahum', 'Nahum', 'Nahum', 'nah na'],
    ['HAB', 'Habakkuk', 'Habacuc', 'Habacuc', 'hab hb'],
    ['ZEP', 'Zephaniah', 'Sofonias', 'Sofonias', 'zeph zep zp'],
    ['HAG', 'Haggai', 'Hagai', 'Hageo', 'hag hg'],
    ['ZEC', 'Zechariah', 'Zacarias', 'Zacarias', 'zech zec zc'],
    ['MAL', 'Malachi', 'Malakias', 'Malaquias', 'mal ml'],
    ['MAT', 'Matthew', 'Mateo', 'Mateo', 'matt mat mt'],
    ['MRK', 'Mark', 'Marcos', 'Marcos', 'mrk mk mr'],
    ['LUK', 'Luke', 'Lucas', 'Lucas', 'luk lk'],
    ['JHN', 'John', 'Juan', 'Juan', 'jn jhn joh'],
    ['ACT', 'Acts', 'Mga Gawa', 'Binuhatan', 'act ac gawa'],
    ['ROM', 'Romans', 'Roma', 'Roma', 'rom ro rm'],
    ['1CO', '1 Corinthians', '1 Corinto', '1 Corinto', '1cor 1co 1 cor'],
    ['2CO', '2 Corinthians', '2 Corinto', '2 Corinto', '2cor 2co 2 cor'],
    ['GAL', 'Galatians', 'Galacia', 'Galacia', 'gal ga'],
    ['EPH', 'Ephesians', 'Efeso', 'Efeso', 'eph ep'],
    ['PHP', 'Philippians', 'Filipos', 'Filipos', 'phil php pp'],
    ['COL', 'Colossians', 'Colosas', 'Colosas', 'col'],
    ['1TH', '1 Thessalonians', '1 Tesalonica', '1 Tesalonica', '1thess 1th 1 thess'],
    ['2TH', '2 Thessalonians', '2 Tesalonica', '2 Tesalonica', '2thess 2th 2 thess'],
    ['1TI', '1 Timothy', '1 Timoteo', '1 Timoteo', '1tim 1ti 1 tim'],
    ['2TI', '2 Timothy', '2 Timoteo', '2 Timoteo', '2tim 2ti 2 tim'],
    ['TIT', 'Titus', 'Tito', 'Tito', 'tit ti'],
    ['PHM', 'Philemon', 'Filemon', 'Filemon', 'phlm phm'],
    ['HEB', 'Hebrews', 'Mga Hebreo', 'Hebreo', 'heb hebreo'],
    ['JAS', 'James', 'Santiago', 'Santiago', 'jas jm'],
    ['1PE', '1 Peter', '1 Pedro', '1 Pedro', '1pet 1pe 1 pet'],
    ['2PE', '2 Peter', '2 Pedro', '2 Pedro', '2pet 2pe 2 pet'],
    ['1JN', '1 John', '1 Juan', '1 Juan', '1jn 1jo 1 jn'],
    ['2JN', '2 John', '2 Juan', '2 Juan', '2jn 2jo 2 jn'],
    ['3JN', '3 John', '3 Juan', '3 Juan', '3jn 3jo 3 jn'],
    ['JUD', 'Jude', 'Judas', 'Judas', 'jud jd'],
    ['REV', 'Revelation', 'Apocalipsis', 'Bugna', 'rev re rv pahayag revelations'],
  ];

  const BOOKS = RAW.map(([code, en, tl, hil, ab], i) => ({ index: i, code, en, tl, hil, abbr: ab.split(' ') }));

  function norm(s) {
    return String(s).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\b(i{1,3})\s+(?=[a-z])/g, (m, r) => r.length + ' ')  // "II Kings" -> "2 kings"
      .replace(/\b(first|una|unang)\s+/g, '1 ').replace(/\b(second|ikalawang)\s+/g, '2 ').replace(/\b(third|ikatlong)\s+/g, '3 ')
      .replace(/\bst\.?\s+/g, '')
      .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  // Build lookup table of all names -> book index
  const NAME_MAP = new Map();
  function addName(n, i) {
    const k = norm(n);
    if (!k) return;
    if (!NAME_MAP.has(k)) NAME_MAP.set(k, i);
    const nospace = k.replace(/ /g, '');
    if (!NAME_MAP.has(nospace)) NAME_MAP.set(nospace, i);
    const noMga = k.replace(/\bmga /, '');
    if (!NAME_MAP.has(noMga)) NAME_MAP.set(noMga, i);
  }
  BOOKS.forEach(b => { [b.en, b.tl, b.hil, b.code, ...b.abbr].forEach(n => addName(n, b.index)); });

  function findBook(name) {
    const k = norm(name);
    if (!k) return -1;
    if (NAME_MAP.has(k)) return NAME_MAP.get(k);
    const ns = k.replace(/ /g, '');
    if (NAME_MAP.has(ns)) return NAME_MAP.get(ns);
    // Prefix match (e.g. "phili" -> Philippians, "genes" -> Genesis)
    let best = -1, bestLen = 1e9;
    for (const [n, i] of NAME_MAP) {
      if (n.startsWith(k) || n.replace(/ /g, '').startsWith(ns)) {
        if (n.length < bestLen) { best = i; bestLen = n.length; }
      }
    }
    return best;
  }

  // Parse "John 3:16", "jn 3 16-18", "1 cor 13", "Juan 3:16,18", "Rom 8:28-9:2"
  function parseReference(input) {
    let s = String(input || '').trim();
    if (!s) return null;
    const m = s.match(/^\s*((?:[1-3]|i{1,3})?\s*[^\d:.]+?)\s*(\d+)?(?:\s*[:.\s]\s*(\d+))?(?:\s*-\s*(\d+)(?:\s*[:.]\s*(\d+))?)?\s*((?:,\s*\d+(?:\s*-\s*\d+)?\s*)*)$/i);
    if (!m) return null;
    const book = findBook(m[1]);
    if (book < 0) return null;
    const chapter = m[2] ? parseInt(m[2], 10) : 1;
    let verseStart = m[3] ? parseInt(m[3], 10) : null;
    let endChapter = chapter, verseEnd = verseStart;
    if (m[4]) {
      if (m[5]) { endChapter = parseInt(m[4], 10); verseEnd = parseInt(m[5], 10); }
      else if (verseStart == null) { endChapter = parseInt(m[4], 10); }
      else verseEnd = parseInt(m[4], 10);
    }
    const extra = [];
    if (m[6]) {
      m[6].split(',').map(x => x.trim()).filter(Boolean).forEach(part => {
        const [a, b] = part.split('-').map(x => parseInt(x, 10));
        extra.push([a, b || a]);
      });
    }
    return { book, chapter, verseStart, endChapter, verseEnd, extra };
  }

  function bookName(index, lang) {
    const b = BOOKS[index];
    if (!b) return '';
    if (lang === 'Tagalog' || lang === 'Filipino') return b.tl;
    if (lang === 'Hiligaynon') return b.hil;
    return b.en;
  }

  const api = { BOOKS, findBook, parseReference, bookName, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Books = api;
})(typeof window !== 'undefined' ? window : globalThis);
