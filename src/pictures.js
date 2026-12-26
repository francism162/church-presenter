// The stored pictures (data/pictures/<category>/<category>-NN.webp) and how Praisenter picks from them.
// A picture on a slide is written as "stock:cross-03", so sermon files stay small and work on every start.
/* global PICTURE_LIST */
(function (root) {
  // [category, name in the chooser, words that call for it (English and Filipino)]
  const GROUPS = [
    ['cross', 'Cross', 'cross calvary golgotha crucified crucify crucifixion krus atonement sacrifice redeemed redemption'],
    ['jesus', 'Jesus (statues and crucifixes)', 'jesus christ savior saviour messiah hesus kristo tagapagligtas lord'],
    ['bible', 'Bible', 'bible scripture scriptures word gospel verse bibliya kasulatan salita testament commandment commandments law'],
    ['reading', 'Person reading the Bible', 'read reading meditate meditation study devotion devotional magbasa pagbasa listen hear'],
    ['praying', 'Person praying', 'pray prayer prayers praying kneel kneeling bow surrender humble repent repentance confess confession panalangin manalangin dalangin intercession petition'],
    ['worship', 'Worship', 'worship praise sing singing glory glorify hallelujah exalt adore pagsamba papuri sambahin'],
    ['church', 'Church', 'church chapel temple congregation pastor sabbath sunday iglesia simbahan tabernacle sanctuary'],
    ['candles', 'Candles', 'candle candles vigil remember remembrance kandila advent silent'],
    ['stained-glass', 'Stained glass', 'saint saints apostle apostles disciple disciples angel angels holy tradition prophet prophets'],
    ['communion', 'Bread and wine (communion)', 'communion bread wine cup supper body blood covenant tinapay banal'],
    ['baptism', 'Baptism and water', 'baptism baptize baptized water wash washed cleanse cleansed clean pure bautismo tubig'],
    ['sheep', 'Sheep and shepherd', 'sheep shepherd lamb flock lost pasture tupa pastol kordero leads'],
    ['birds', 'Birds and doves', 'dove bird birds spirit worry worries anxious anxiety sparrow wings kalapati ibon'],
    ['christmas', 'Christmas (nativity)', 'christmas nativity manger bethlehem born birth mary joseph magi incarnation pasko sabsaban'],
    ['empty-tomb', 'Empty tomb', 'tomb grave risen resurrection resurrected rose easter raised death died buried alive libingan nabuhay muling'],
    ['sunrise', 'Sunrise', 'sunrise morning dawn new hope mercies umaga pag-asa tomorrow'],
    ['sunset', 'Sunset', 'sunset evening rest finish closing gabi'],
    ['light', 'Rays of light', 'light shine shining illuminate revelation truth liwanag ilaw presence reveal'],
    ['sky', 'Sky and clouds', 'sky heaven heavens heavenly cloud clouds langit ascended ascension eternal eternity'],
    ['stars', 'Stars at night', 'star stars night universe creation created creator bituin abraham vast'],
    ['mountains', 'Mountains', 'mountain mountains majesty great greatness almighty bundok sinai strength mighty power'],
    ['path', 'Road or path', 'path road walk walking journey follow following direction guide guidance daan landas lakad narrow decision choose choice'],
    ['trees', 'Trees and roots', 'tree trees root roots rooted planted grow deep puno ugat firm'],
    ['ocean', 'Ocean', 'ocean sea wave waves depth deep dagat vast love unfailing'],
    ['river', 'River and waterfall', 'river stream streams living flow overflow abundant ilog thirst refresh refreshing'],
    ['storm', 'Storm', 'storm storms trial trials trouble troubles suffering tribulation wind fear afraid bagyo unos pagsubok takot difficult'],
    ['rainbow', 'Rainbow', 'rainbow promise promises noah covenant faithful faithfulness bahaghari pangako'],
    ['desert', 'Desert and dry ground', 'desert wilderness dry thirsty exodus israel temptation tempted disyerto ilang barren'],
    ['harvest', 'Harvest and wheat', 'harvest wheat field reap workers labor laborers grain ani bukid evangelism mission missions'],
    ['vine-fruit', 'Vines, olives and fruit', 'vine branch branches fruit fruits abide remain grapes olive ubas bunga spirit'],
    ['seed-growth', 'Seeds and young plants', 'seed seeds sow sower plant growth growing grow mustard binhi tanim potential patience'],
    ['flowers', 'Flowers', 'flower flowers lily lilies beauty beautiful bulaklak grass fade bloom season spring'],
    ['boat', 'Boats', 'boat ship fishermen fisherman nets galilee peter sail bangka calm disciples'],
    ['lighthouse', 'Lighthouse and anchor', 'lighthouse anchor steadfast secure guide parola angkla safe'],
    ['rock', 'Rock and stone', 'rock stone stones foundation built cornerstone solid bato pundasyon fortress refuge'],
    ['bridge', 'Bridge', 'bridge reconcile reconciled reconciliation mediator gap connect tulay peace separated'],
    ['door-key', 'Door and key', 'door gate key keys open opportunity knock enter entrance pinto susi opportunities'],
    ['helping', 'Helping hands', 'help helping serve serving service servant hand hands compassion kindness mercy tulong lingkod paglilingkod kamay neighbor care comfort forgive forgiveness patawad'],
    ['family', 'Family', 'family father mother parent parents home household pamilya ama ina magulang son daughter anak'],
    ['baby', 'Baby', 'baby newborn infant sanggol born conceived womb innocent'],
    ['children', 'Children', 'child children kids bata young youth kabataan'],
    ['friends', 'Friends and small group', 'friend friends fellowship together unity community kaibigan kapatid sisters encourage united'],
    ['marriage', 'Marriage', 'marriage married husband wife wedding bride bridegroom kasal asawa'],
    ['crowd', 'Crowd of people', 'crowd people world nations multitude society tao bayan'],
    ['sad', 'Sad or alone', 'sad alone lonely loneliness grief grieve cry tears pain broken brokenness sorrow despair weary tired guilt shame sin sinner sinners malungkot kasalanan luha weak weakness discouraged depression hopeless'],
    ['joy', 'Joy and freedom', 'joy joyful rejoice happy thankful thanksgiving gratitude thank celebrate victory saya galak pasasalamat blessed blessing blessings grace'],
    ['fire', 'Fire', 'fire flame burn burning pentecost holy refine refined zeal passion apoy hell judgment'],
    ['lamp', 'Lamp', 'lamp lantern oil virgins watch watchful keep wisdom wise lampara idea darkness dark'],
    ['time', 'Clock and time', 'time hour clock wait waiting season oras panahon delay'],
    ['study', 'Books and study', 'learn learning teach teaching teacher books write wrote written notes lesson discipleship aral turo knowledge introduction'],
    ['music', 'Music', 'music song songs psalm psalms instrument guitar piano awit musika'],
    ['heart', 'Heart and love', 'love loved loves heart hearts beloved pag-ibig puso mahal'],
    ['freedom', 'Chains and freedom', 'free freedom chain chains bondage slave slavery deliver deliverance prison captive captives kalayaan malaya salvation saved rescue rescued'],
    ['compass', 'Compass and map', 'compass map plan purpose direction lead calling called plano layunin'],
    ['city', 'City', 'city town jerusalem community nation lungsod siyudad babylon culture'],
    ['holy-land', 'Old towns and ruins', 'ancient history ruins israel egypt nazareth jericho walls jerusalem kasaysayan old village'],
    ['crown', 'Crown, throne and thorns', 'king kings kingdom crown throne reign royal thorns hari kaharian korona lord majesty authority'],
    ['armor', 'Armour', 'armor armour shield sword helmet battle fight warfare enemy satan devil soldier kalasag laban'],
    ['lion-eagle', 'Lion and eagle', 'lion eagle eagles strength strong renew soar courage courageous bold leon agila judah daniel'],
    ['climb', 'Climbing and running', 'climb run race endure endurance perseverance persevere overcome goal press hike tiis takbo finish strive discipline training'],
    ['food', 'Food and shared meals', 'food eat meal table feast hungry hunger provide provision daily pagkain gutom hospitality banquet'],
    ['gift', 'Gifts', 'gift gifts giving offering generous generosity tithe tithes regalo kaloob handog free'],
    ['philippines', 'Rice fields, carabao and old churches', 'philippines filipino pilipinas pilipino farmer rice palay magsasaka barangay work'],
    ['potter', 'Potter and clay', 'potter clay mold molded shape shaped transform transformed transformation formed vessel palayok change changed maker'],
    ['building', 'Building work', 'build building builder builders construct wall rebuild nehemiah work craftsman carpenter tayo gawa edify'],
    ['earth', 'Earth and globe', 'earth world nations globe mundo daigdig missionary global ends'],
  ];
  const NAME = Object.fromEntries(GROUPS.map(g => [g[0], g[1]]));
  const CALLS = GROUPS.map(g => [g[0], new Set(g[2].split(' '))]);
  const LIST = (root.PICTURE_LIST || []).map(([id, cat, ratio, fx, fy, words]) => ({ id, cat, src: 'stock:' + id, ratio, fx: fx / 100, fy: fy / 100, words: words.split(' ') }));
  const BY = new Map(LIST.map(p => [p.src, p]));
  const inCategory = (cat) => LIST.filter(p => p.cat === cat);
  // words only; Bible references such as "Psalm 34:19" do not count
  const tokens = (t) => (String(t || '').replace(/\b(?:[1-3]\s?)?[A-Za-zÀ-ÿ]+\.?\s\d+(?::[\d\-–, ]+)?/g, ' ').toLowerCase().match(/[a-zà-ÿ][a-zà-ÿ-]{2,}/g) || []);

  // CSS object-position (in %) that keeps the main thing of the picture in view in a box of w x h
  function posFor(src, w, h) {
    const p = BY.get(src); if (!p) return null;
    const box = w / h, at = (f, part) => (part >= 0.999 ? 50 : Math.round(100 * Math.min(1, Math.max(0, (f - part / 2) / (1 - part)))));
    return [at(p.fx, Math.min(1, box / p.ratio)), at(p.fy, Math.min(1, p.ratio / box))];
  }

  // which category fits these words best ('' when nothing fits)
  const COMMON = new Set(['jesus', 'christ', 'lord', 'word', 'hesus', 'kristo', 'people', 'give', 'great', 'work', 'world']);   // in every sermon, so they say little
  function scoreAll(title, text) {
    const T = new Set(tokens(title)), B = new Set(tokens(text));
    return CALLS.map(([cat, call]) => { let s = 0; call.forEach(w => { const k = COMMON.has(w) ? 0.3 : 1; if (T.has(w)) s += 3 * k; else if (B.has(w)) s += k; }); return [cat, s]; }).filter(x => x[1] > 0.8).sort((a, b) => b[1] - a[1]);
  }
  // a category name as the AI wrote it -> one of ours
  function category(name) {
    const n = String(name || '').toLowerCase().trim(); if (!n) return '';
    const slug = n.replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '');
    if (NAME[slug]) return slug;
    const hit = GROUPS.find(g => g[1].toLowerCase() === n); if (hit) return hit[0];
    const best = scoreAll(n, '')[0]; return best ? best[0] : '';
  }
  // Picks one picture of a category that was not used yet; words about the slide decide between them.
  function pick(cat, words, used, wide) {
    const want = new Set(tokens(words));
    const pool = inCategory(cat).filter(p => !used.has(p.src) && !(wide && p.ratio < 1.15));
    if (!pool.length) return null;
    const best = pool.map(p => [p, p.words.reduce((s, w) => s + (want.has(w) ? 1 : 0), 0) + Math.random() * 1.5]).sort((a, b) => b[1] - a[1])[0][0];
    used.add(best.src);
    return best;
  }
  function search(q) {
    const t = tokens(q); if (!t.length) return [];
    const hit = (w, x) => w === x || (x.length > 3 && w.startsWith(x));
    return LIST.map(p => { const names = tokens(NAME[p.cat]); const call = [...CALLS.find(c => c[0] === p.cat)[1]];
      return [p, t.reduce((s, x) => s + (names.some(w => hit(w, x)) ? 4 : call.some(w => hit(w, x)) ? 2 : 0) + (p.words.some(w => hit(w, x)) ? 3 : 0), 0)]; })
      .filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  }

  root.Pictures = { GROUPS, NAME, LIST, get: (src) => BY.get(src), inCategory, posFor, scoreAll, category, pick, search };
})(typeof window !== 'undefined' ? window : globalThis);
