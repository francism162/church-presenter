// Built-in backgrounds: moving (CSS animated) and still designs.
// Everything is drawn with CSS on the 1920x1080 stage, so it is light on old laptops.
(function (root) {
  // Small seeded random generator so the projector and previews look the same
  function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function div(cls, style) { const d = document.createElement('div'); d.className = cls; if (style) d.setAttribute('style', style); return d; }

  function aurora(base, colors) {
    return (layer) => {
      layer.style.background = base;
      colors.forEach((c, i) => {
        const b = div('bg-blob anim-blob' + (i % 3), `background: radial-gradient(circle at center, ${c} 0%, transparent 65%);` +
          `left:${[-10, 45, 15, 55][i % 4]}%; top:${[-20, 30, 40, -25][i % 4]}%; animation-duration:${22 + i * 7}s;`);
        layer.appendChild(b);
      });
    };
  }
  function bokeh(base, color, count, seed) {
    return (layer) => {
      layer.style.background = base;
      const r = rng(seed);
      for (let i = 0; i < count; i++) {
        const size = 40 + r() * 160;
        const d = div('bg-bokeh', `width:${size}px;height:${size}px;left:${r() * 100}%;top:${r() * 100}%;` +
          `background: radial-gradient(circle, ${color} 0%, transparent 70%); opacity:${0.25 + r() * 0.5};` +
          `animation-duration:${18 + r() * 24}s, ${4 + r() * 6}s; animation-delay:-${r() * 30}s, -${r() * 6}s;`);
        layer.appendChild(d);
      }
    };
  }
  function particles(base, color, seed) {
    return (layer) => {
      layer.style.background = base;
      const r = rng(seed);
      for (let i = 0; i < 70; i++) {
        const s = 3 + r() * 6;
        layer.appendChild(div('bg-particle', `width:${s}px;height:${s}px;left:${r() * 100}%;background:${color};` +
          `box-shadow:0 0 ${s * 3}px ${color};animation-duration:${14 + r() * 20}s;animation-delay:-${r() * 34}s;`));
      }
    };
  }
  function stars(base, seed) {
    return (layer) => {
      layer.style.background = base;
      const field = div('bg-starfield');
      const r = rng(seed);
      for (let i = 0; i < 160; i++) {
        const s = 1 + r() * 3;
        field.appendChild(div('bg-star', `width:${s}px;height:${s}px;left:${r() * 100}%;top:${r() * 100}%;animation-duration:${2 + r() * 5}s;animation-delay:-${r() * 6}s;`));
      }
      layer.appendChild(field);
      layer.appendChild(div('bg-glow', 'background: radial-gradient(ellipse at 50% 120%, rgba(90,120,255,.35), transparent 60%);'));
    };
  }
  function waves(base, fills) {
    const svg = (fill) => `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1920 300' preserveAspectRatio='none'><path fill='${fill}' d='M0 150 C 320 60 640 60 960 150 C 1280 240 1600 240 1920 150 L1920 300 L0 300 Z'/></svg>`)}")`;
    return (layer) => {
      layer.style.background = base;
      fills.forEach((f, i) => layer.appendChild(div('bg-wave', `background-image:${svg(f)}; bottom:${i * 70 - 20}px; height:${360 - i * 60}px; animation-duration:${26 - i * 6}s; ${i % 2 ? 'animation-direction:reverse;' : ''}`)));
    };
  }
  function rays(base, color) {
    return (layer) => {
      layer.style.background = base;
      layer.appendChild(div('bg-rays', `background: repeating-conic-gradient(from 0deg at 50% 50%, ${color} 0deg 6deg, transparent 6deg 18deg);`));
      layer.appendChild(div('bg-glow', `background: radial-gradient(ellipse at 50% -10%, ${color.replace(/[\d.]+\)$/, '0.55)')}, transparent 60%);`));
    };
  }
  function flow(colors) {
    return (layer) => {
      layer.appendChild(div('bg-flow', `background: linear-gradient(120deg, ${colors.join(', ')}); background-size: 400% 400%;`));
    };
  }
  function still(css) { return (layer) => { layer.style.background = css; }; }
  function snow(base, color, seed) {
    return (layer) => {
      layer.style.background = base;
      const r = rng(seed);
      for (let i = 0; i < 110; i++) {
        const s = 3 + r() * 9;
        layer.appendChild(div('bg-snow', `--y:${r() * 100}%;width:${s}px;height:${s}px;left:${r() * 100}%;background:${color};opacity:${0.35 + r() * 0.6};` +
          `filter:blur(${s > 9 ? 1.5 : 0}px);animation-duration:${12 + r() * 18}s;animation-delay:-${r() * 30}s;`));
      }
    };
  }
  function clouds(base, color) {
    return (layer) => {
      layer.style.background = base;
      [[-20, 10, 1600, 70], [40, 45, 1400, 55], [10, 60, 1800, 90], [60, -10, 1300, 65]].forEach(([x, y, w, d], i) => {
        layer.appendChild(div('bg-cloud', `left:${x}%;top:${y}%;width:${w}px;height:${w * 0.45}px;background:radial-gradient(ellipse at center, ${color} 0%, transparent 70%);animation-duration:${d}s;${i % 2 ? 'animation-direction:alternate-reverse;' : ''}`));
      });
    };
  }
  function cross(base, glow, beam) {
    return (layer) => {
      layer.style.background = base;
      layer.appendChild(div('bg-glow', `background: radial-gradient(ellipse at 50% 42%, ${glow}, transparent 55%);`));
      layer.appendChild(div('bg-cross', `--beam:${beam};`));
    };
  }
  // Ready-made Christmas pictures and video loops, shipped in data/backgrounds/christmas.
  // In the installed app they are in Praisenter's data folder (extras.js gets them on the first start).
  const XMAS = (() => {
    try { return new URL('backgrounds/christmas/', (new URLSearchParams(location.search).get('extras') || new URL('../data', location.href).href) + '/').href; } catch { return '../data/backgrounds/christmas/'; }
  })();
  function photo(file) {
    return (layer) => { layer.appendChild(div('bg-cover', `background-image:url("${XMAS + file}");`)); };
  }
  // A looping video. Small previews (still) show its first frame as a picture, so the laptop stays fast.
  function movie(name) {
    return (layer, still) => {
      layer.appendChild(div('bg-cover', `background-image:url("${XMAS + name}-poster.jpg");`));
      if (still) return;
      const v = document.createElement('video');
      v.className = 'bg-video'; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.preload = 'auto';
      v.src = XMAS + name + '.mp4'; v.play().catch(() => {});
      layer.appendChild(v);
    };
  }
  // speed up / slow down every moving part (1 = normal)
  function applySpeed(layer, speed) {
    const sp = Math.max(0.1, Math.min(6, Number(speed) || 1));
    try { layer.getAnimations({ subtree: true }).forEach(a => { a.playbackRate = sp; }); } catch {}
    const v = layer.querySelector('video'); if (v) v.playbackRate = sp;
  }

  const LIST = [
    // Christmas: moving videos
    { id: 'xmas-v-snowy-night', name: 'Snowy Night', group: 'xmas-moving', moving: true, draw: movie('xmas-v-snowy-night') },
    { id: 'xmas-v-bethlehem', name: 'Star of Bethlehem', group: 'xmas-moving', moving: true, draw: movie('xmas-v-bethlehem') },
    { id: 'xmas-v-tree', name: 'Christmas Tree', group: 'xmas-moving', moving: true, draw: movie('xmas-v-tree') },
    { id: 'xmas-v-candles', name: 'Candlelight', group: 'xmas-moving', moving: true, draw: movie('xmas-v-candles') },
    { id: 'xmas-v-village', name: 'Snowy Village', group: 'xmas-moving', moving: true, draw: movie('xmas-v-village') },
    { id: 'xmas-v-lights', name: 'Christmas Lights', group: 'xmas-moving', moving: true, draw: movie('xmas-v-lights') },
    { id: 'xmas-v-gold-glitter', name: 'Gold Glitter', group: 'xmas-moving', moving: true, draw: movie('xmas-v-gold-glitter') },
    { id: 'xmas-v-snowflakes', name: 'Snowflakes', group: 'xmas-moving', moving: true, draw: movie('xmas-v-snowflakes') },
    // Christmas: still pictures
    { id: 'xmas-nativity', name: 'Nativity at Sunset', group: 'xmas-still', draw: photo('xmas-nativity.jpg') },
    { id: 'xmas-holy-night', name: 'O Holy Night', group: 'xmas-still', draw: photo('xmas-holy-night.jpg') },
    { id: 'xmas-wise-men', name: 'Wise Men', group: 'xmas-still', draw: photo('xmas-wise-men.jpg') },
    { id: 'xmas-shepherds', name: 'Shepherds’ Field', group: 'xmas-still', draw: photo('xmas-shepherds.jpg') },
    { id: 'xmas-village', name: 'Christmas Village', group: 'xmas-still', draw: photo('xmas-village.jpg') },
    { id: 'xmas-silent-forest', name: 'Silent Night Forest', group: 'xmas-still', draw: photo('xmas-silent-forest.jpg') },
    { id: 'xmas-advent', name: 'Advent Wreath', group: 'xmas-still', draw: photo('xmas-advent.jpg') },
    { id: 'xmas-ornaments', name: 'Red Ornaments', group: 'xmas-still', draw: photo('xmas-ornaments.jpg') },
    { id: 'xmas-garland', name: 'Pine Garland', group: 'xmas-still', draw: photo('xmas-garland.jpg') },
    { id: 'xmas-royal', name: 'Royal Christmas', group: 'xmas-still', draw: photo('xmas-royal.jpg') },
    { id: 'xmas-holly-cream', name: 'Holly & Cream (dark text)', group: 'xmas-still', draw: photo('xmas-holly-cream.jpg'), dark: true },
    { id: 'xmas-snow-white', name: 'Snowy White (dark text)', group: 'xmas-still', draw: photo('xmas-snow-white.jpg'), dark: true },
    // Moving
    { id: 'aurora-blue', name: 'Aurora Blue', moving: true, draw: aurora('#050b1f', ['rgba(40,110,255,.55)', 'rgba(0,200,220,.40)', 'rgba(110,60,255,.45)', 'rgba(20,60,160,.5)']) },
    { id: 'aurora-purple', name: 'Aurora Purple', moving: true, draw: aurora('#12051f', ['rgba(170,60,255,.5)', 'rgba(255,70,170,.35)', 'rgba(80,60,255,.45)', 'rgba(120,20,140,.5)']) },
    { id: 'aurora-gold', name: 'Golden Glory', moving: true, draw: aurora('#1a0e02', ['rgba(255,180,40,.45)', 'rgba(255,110,30,.35)', 'rgba(255,220,120,.30)', 'rgba(160,70,10,.5)']) },
    { id: 'bokeh-gold', name: 'Gold Lights', moving: true, draw: bokeh('radial-gradient(ellipse at center, #2a1a05 0%, #0c0702 100%)', 'rgba(255,200,90,.9)', 34, 7) },
    { id: 'bokeh-blue', name: 'Blue Lights', moving: true, draw: bokeh('radial-gradient(ellipse at center, #08183a 0%, #020610 100%)', 'rgba(110,170,255,.9)', 34, 11) },
    { id: 'particles', name: 'Rising Sparks', moving: true, draw: particles('linear-gradient(180deg, #050510 0%, #1a1030 100%)', 'rgba(255,230,170,.9)', 3) },
    { id: 'stars', name: 'Starry Night', moving: true, draw: stars('linear-gradient(180deg, #02030a 0%, #0b1236 100%)', 5) },
    { id: 'waves-ocean', name: 'Ocean Waves', moving: true, draw: waves('linear-gradient(180deg, #021428 0%, #06345c 100%)', ['rgba(30,140,220,.35)', 'rgba(20,110,200,.35)', 'rgba(60,180,240,.25)']) },
    { id: 'waves-sunset', name: 'Sunset Waves', moving: true, draw: waves('linear-gradient(180deg, #2a0b2e 0%, #7a2a3a 100%)', ['rgba(255,120,80,.30)', 'rgba(255,170,90,.25)', 'rgba(255,90,120,.25)']) },
    { id: 'rays', name: 'Heaven Rays', moving: true, draw: rays('radial-gradient(ellipse at 50% 0%, #3a2a08 0%, #0b0803 70%)', 'rgba(255,215,130,.12)') },
    { id: 'flow-sunset', name: 'Sunset Flow', moving: true, draw: flow(['#2b1055', '#7597de', '#d16ba5', '#ff9a5a', '#2b1055']) },
    { id: 'flow-emerald', name: 'Emerald Flow', moving: true, draw: flow(['#032b25', '#0b6e4f', '#08415c', '#1b998b', '#032b25']) },
    { id: 'flow-royal', name: 'Royal Flow', moving: true, draw: flow(['#0f0c29', '#302b63', '#24243e', '#5b2a86', '#0f0c29']) },
    { id: 'aurora-green', name: 'Northern Lights', moving: true, draw: aurora('#020f12', ['rgba(30,220,150,.45)', 'rgba(0,170,200,.40)', 'rgba(90,255,180,.25)', 'rgba(20,90,120,.5)']) },
    { id: 'aurora-rose', name: 'Rose Glow', moving: true, draw: aurora('#1c0510', ['rgba(255,90,140,.45)', 'rgba(255,150,120,.30)', 'rgba(200,60,160,.40)', 'rgba(120,20,60,.5)']) },
    { id: 'aurora-teal', name: 'Peaceful Teal', moving: true, draw: aurora('#03161a', ['rgba(0,180,170,.45)', 'rgba(40,120,220,.35)', 'rgba(120,230,210,.25)', 'rgba(10,80,90,.5)']) },
    { id: 'clouds', name: 'Heavenly Clouds', moving: true, draw: clouds('linear-gradient(180deg, #4a78b8 0%, #9cc3e8 70%, #dfeaf4 100%)', 'rgba(255,255,255,.75)') },
    { id: 'clouds-dusk', name: 'Evening Clouds', moving: true, draw: clouds('linear-gradient(180deg, #1b1440 0%, #5b3a78 60%, #c76b6b 100%)', 'rgba(255,200,220,.35)') },
    { id: 'snow', name: 'Christmas Snow', moving: true, draw: snow('linear-gradient(180deg, #06122b 0%, #17315e 100%)', '#ffffff', 21) },
    { id: 'snow-gold', name: 'Golden Dust', moving: true, draw: snow('radial-gradient(ellipse at center, #241605 0%, #070401 100%)', 'rgba(255,205,110,1)', 33) },
    { id: 'bokeh-rose', name: 'Rose Lights', moving: true, draw: bokeh('radial-gradient(ellipse at center, #2c0816 0%, #0d0207 100%)', 'rgba(255,120,170,.9)', 34, 17) },
    { id: 'bokeh-green', name: 'Emerald Lights', moving: true, draw: bokeh('radial-gradient(ellipse at center, #062618 0%, #010a06 100%)', 'rgba(110,240,170,.85)', 34, 23) },
    { id: 'particles-blue', name: 'Blue Sparks', moving: true, draw: particles('linear-gradient(180deg, #020818 0%, #0b2350 100%)', 'rgba(140,200,255,.95)', 9) },
    { id: 'stars-galaxy', name: 'Galaxy', moving: true, draw: (layer) => { stars('radial-gradient(ellipse at 30% 40%, #3a1460 0%, #10062a 45%, #02010a 100%)', 13)(layer); } },
    { id: 'waves-gold', name: 'Golden Waves', moving: true, draw: waves('linear-gradient(180deg, #1c1103 0%, #4a2c06 100%)', ['rgba(255,190,80,.28)', 'rgba(255,150,40,.25)', 'rgba(255,220,140,.20)']) },
    { id: 'waves-emerald', name: 'Emerald Waves', moving: true, draw: waves('linear-gradient(180deg, #02171a 0%, #064a45 100%)', ['rgba(40,220,170,.28)', 'rgba(20,160,150,.30)', 'rgba(120,240,200,.20)']) },
    { id: 'rays-blue', name: 'Blue Rays', moving: true, draw: rays('radial-gradient(ellipse at 50% 0%, #0c2a55 0%, #030914 70%)', 'rgba(140,190,255,.12)') },
    { id: 'rays-white', name: 'Glory Light', moving: true, draw: rays('radial-gradient(ellipse at 50% 0%, #5a5a6e 0%, #121218 70%)', 'rgba(255,255,255,.10)') },
    { id: 'flow-ocean', name: 'Ocean Flow', moving: true, draw: flow(['#021b3a', '#0b5fa5', '#0a7f9c', '#123c7a', '#021b3a']) },
    { id: 'flow-fire', name: 'Holy Fire', moving: true, draw: flow(['#2a0500', '#a32200', '#e86a10', '#7a1500', '#2a0500']) },
    { id: 'flow-rose', name: 'Rose Flow', moving: true, draw: flow(['#2a0a24', '#a83279', '#e07a9a', '#5a1748', '#2a0a24']) },
    { id: 'flow-dawn', name: 'Dawn Flow', moving: true, draw: flow(['#1d2b64', '#4c4f9e', '#f8a978', '#c06c84', '#1d2b64']) },
    // Still
    { id: 'midnight', name: 'Midnight Blue', draw: still('linear-gradient(160deg, #0b1a33 0%, #050a16 100%)') },
    { id: 'royal', name: 'Royal Purple', draw: still('linear-gradient(160deg, #2e1350 0%, #0e0620 100%)') },
    { id: 'sunrise', name: 'Sunrise', draw: still('linear-gradient(180deg, #1d2b64 0%, #f8a978 100%)') },
    { id: 'forest', name: 'Forest', draw: still('linear-gradient(160deg, #0f3d2e 0%, #04140f 100%)') },
    { id: 'crimson', name: 'Crimson', draw: still('linear-gradient(160deg, #5a0f1c 0%, #1a0306 100%)') },
    { id: 'charcoal', name: 'Charcoal', draw: still('radial-gradient(ellipse at center, #3a3d44 0%, #121316 100%)') },
    { id: 'parchment', name: 'Parchment (dark text)', draw: still('radial-gradient(ellipse at center, #f6ecd2 0%, #d9c39a 100%)'), dark: true },
    { id: 'cross-gold', name: 'Golden Cross', draw: cross('radial-gradient(ellipse at center, #241805 0%, #050301 100%)', 'rgba(255,200,100,.35)', 'rgba(255,215,140,.16)') },
    { id: 'cross-blue', name: 'Cross of Light', draw: cross('radial-gradient(ellipse at center, #0b2142 0%, #02060f 100%)', 'rgba(120,180,255,.35)', 'rgba(190,220,255,.14)') },
    { id: 'ocean-deep', name: 'Deep Ocean', draw: still('linear-gradient(180deg, #03243f 0%, #011020 100%)') },
    { id: 'sky', name: 'Morning Sky', draw: still('linear-gradient(180deg, #2b5fa8 0%, #8fbde6 100%)') },
    { id: 'dusk', name: 'Dusk', draw: still('linear-gradient(180deg, #141e46 0%, #6b3f7a 55%, #e0866b 100%)') },
    { id: 'gold', name: 'Gold', draw: still('radial-gradient(ellipse at 50% 30%, #6b4a12 0%, #1c1204 100%)') },
    { id: 'teal', name: 'Teal', draw: still('linear-gradient(160deg, #0c4a4f 0%, #031617 100%)') },
    { id: 'rose', name: 'Rose', draw: still('linear-gradient(160deg, #5a1c3c 0%, #1a0510 100%)') },
    { id: 'slate', name: 'Slate', draw: still('linear-gradient(160deg, #2f3b4c 0%, #0f141b 100%)') },
    { id: 'earth', name: 'Earth', draw: still('linear-gradient(160deg, #4a3220 0%, #140c06 100%)') },
    { id: 'olive', name: 'Olive Grove', draw: still('linear-gradient(160deg, #3d4a1e 0%, #101406 100%)') },
    { id: 'spotlight', name: 'Spotlight', draw: still('radial-gradient(ellipse at 50% 35%, #4a4f5c 0%, #0a0b0e 65%)') },
    { id: 'white', name: 'Clean White (dark text)', draw: still('radial-gradient(ellipse at center, #ffffff 0%, #e4e8ee 100%)'), dark: true },
    { id: 'cream', name: 'Cream (dark text)', draw: still('linear-gradient(160deg, #fbf4e4 0%, #eadcbc 100%)'), dark: true },
    { id: 'solid', name: 'Plain colour', draw: null },
  ];
  const BY_ID = Object.fromEntries(LIST.map(b => [b.id, b]));
  // Headings for the background pickers
  const GROUPS = { 'xmas-moving': '🎄 Christmas: moving videos', 'xmas-still': '🎄 Christmas: still pictures', '': 'All other backgrounds' };

  function signature(theme) {
    return [theme.background, theme.bg, theme.bgImage, theme.bgVideo].join('|');
  }
  // Mount (or keep) the background into a layer element.
  function mount(layer, theme, fileUrl, still) {
    const sig = signature(theme) + (still ? '|still' : '');
    if (layer.dataset.sig === sig) { if (!still) applySpeed(layer, theme.bgSpeed); return; }
    layer.dataset.sig = sig;
    layer.innerHTML = '';
    layer.removeAttribute('style');
    const id = theme.background || 'solid';
    if (id === 'image' && theme.bgImage) {
      layer.appendChild(div('bg-cover', `background-image:url("${fileUrl(theme.bgImage)}");`));
    } else if (id === 'video' && theme.bgVideo) {
      const v = document.createElement('video');
      v.className = 'bg-video'; v.src = fileUrl(theme.bgVideo); v.muted = true; v.loop = true; v.playsInline = true;
      if (still) { v.preload = 'metadata'; v.currentTime = 1; } else { v.autoplay = true; v.play().catch(() => {}); }
      layer.appendChild(v);
    } else {
      const b = BY_ID[id];
      if (b && b.draw) b.draw(layer, still); else layer.style.background = theme.bg || '#000';
    }
    if (!still) applySpeed(layer, theme.bgSpeed);
  }
  root.Backgrounds = { LIST, BY_ID, GROUPS, mount };
})(window);
