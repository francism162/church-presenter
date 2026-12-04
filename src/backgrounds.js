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

  const LIST = [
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
    // Still
    { id: 'midnight', name: 'Midnight Blue', draw: still('linear-gradient(160deg, #0b1a33 0%, #050a16 100%)') },
    { id: 'royal', name: 'Royal Purple', draw: still('linear-gradient(160deg, #2e1350 0%, #0e0620 100%)') },
    { id: 'sunrise', name: 'Sunrise', draw: still('linear-gradient(180deg, #1d2b64 0%, #f8a978 100%)') },
    { id: 'forest', name: 'Forest', draw: still('linear-gradient(160deg, #0f3d2e 0%, #04140f 100%)') },
    { id: 'crimson', name: 'Crimson', draw: still('linear-gradient(160deg, #5a0f1c 0%, #1a0306 100%)') },
    { id: 'charcoal', name: 'Charcoal', draw: still('radial-gradient(ellipse at center, #3a3d44 0%, #121316 100%)') },
    { id: 'parchment', name: 'Parchment (dark text)', draw: still('radial-gradient(ellipse at center, #f6ecd2 0%, #d9c39a 100%)'), dark: true },
    { id: 'solid', name: 'Plain colour', draw: null },
  ];
  const BY_ID = Object.fromEntries(LIST.map(b => [b.id, b]));

  function signature(theme) {
    return [theme.background, theme.bg, theme.bgImage, theme.bgVideo].join('|');
  }
  // Mount (or keep) the background into a layer element.
  function mount(layer, theme, fileUrl, still) {
    const sig = signature(theme) + (still ? '|still' : '');
    if (layer.dataset.sig === sig) return;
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
      if (b && b.draw) b.draw(layer); else layer.style.background = theme.bg || '#000';
    }
  }
  root.Backgrounds = { LIST, BY_ID, mount };
})(window);
