// Christmas scenes. Each scene draws one frame at time t (seconds) of a loop of T seconds.
const CACHE = {};
function once(key, fn) {
  if (CACHE[key]) return CACHE[key];
  const c = document.createElement('canvas'); c.width = W; c.height = H; fn(c.getContext('2d')); return (CACHE[key] = c);
}

function nightSky(ctx, stops) { fillAll(ctx, lin(ctx, 0, 0, 0, H, stops)); }

function snowyNightBase(ctx, pal) {
  nightSky(ctx, pal.sky);
  glow(ctx, pal.moon[0], pal.moon[1], 520, [180, 200, 255], 0.28);
  ctx.fillStyle = '#f4f6ff'; ctx.beginPath(); ctx.arc(pal.moon[0], pal.moon[1], 62, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(190,200,230,.35)'; [[-18, -10, 14], [16, 14, 10], [8, -24, 7], [-10, 22, 6]].forEach(([dx, dy, r]) => { ctx.beginPath(); ctx.arc(pal.moon[0] + dx, pal.moon[1] + dy, r, 0, TAU); ctx.fill(); });
  glow(ctx, pal.moon[0], pal.moon[1], 160, [230, 236, 255], 0.5);
}
function snowyNightLand(ctx, pal) {
  const far = ridge(ctx, 820, [[30, 1.3], [18, 3.1], [8, 7]], 3, pal.far);
  for (let i = 0; i < 46; i++) { const x = (i * 43.7 + (i * i * 13) % 37) % W; pine(ctx, x, far(x) + 12, 70 + (i * 17) % 50, pal.farTree, 100 + i); }
  const mid = ridge(ctx, 900, [[40, 0.9], [20, 2.3], [6, 6]], 8, lin(ctx, 0, 820, 0, H, [[0, pal.snow1], [1, pal.snow2]]));
  const r = rng(77);
  for (let i = 0; i < 16; i++) { const x = r() * W; if (x > 560 && x < 1360 && r() < 0.8) continue; const h = 160 + r() * 200; pine(ctx, x, mid(x) + 14, h, pal.tree, 200 + i, pal.treeSnow); }
  const near = ridge(ctx, 1010, [[30, 0.7], [12, 2.1]], 12, lin(ctx, 0, 960, 0, H, [[0, pal.snow3], [1, pal.snow2]]));
  [[90, 430], [250, 330], [1690, 380], [1840, 470]].forEach(([x, h], i) => pine(ctx, x, near(x) + 18, h, pal.tree, 300 + i, pal.treeSnow));
}
const PAL_NIGHT = { sky: [[0, '#030716'], [0.45, '#0b1a44'], [0.8, '#23407a'], [1, '#3d5f9a']], moon: [1740, 120], far: '#1c3463', farTree: '#152a52', snow1: '#7f97c6', snow2: '#c9d6ee', snow3: '#dfe8f7', tree: '#0a1f2e', treeSnow: 'rgba(235,242,255,.92)' };
const PAL_VIOLET = { sky: [[0, '#08051a'], [0.45, '#1f1446'], [0.8, '#4b3477'], [1, '#7b5f9e']], moon: [190, 125], far: '#2c2058', farTree: '#22194a', snow1: '#9a8cc4', snow2: '#d8d2ee', snow3: '#ebe6f8', tree: '#120c26', treeSnow: 'rgba(240,236,255,.92)' };

function bethlehemTown(ctx, by, fill, x0, x1, seed) {
  const q = rng(seed); ctx.fillStyle = fill;
  for (let x = x0; x < x1;) {
    const w = 40 + q() * 70, h = 30 + q() * 70; ctx.fillRect(x, by - h, w, h + 40);
    if (q() < 0.3) { ctx.beginPath(); ctx.arc(x + w / 2, by - h, w * 0.35, Math.PI, 0); ctx.fill(); }
    if (q() < 0.25) { ctx.fillRect(x + w * 0.4, by - h - 60, w * 0.2, 60); }
    if (q() < 0.35) { ctx.save(); ctx.fillStyle = 'rgba(255,190,90,.75)'; ctx.fillRect(x + w * 0.3, by - h * 0.6, 6, 8); ctx.restore(); }
    x += w - 4;
  }
}
function palm(ctx, x, by, h, fill) {
  ctx.strokeStyle = fill; ctx.fillStyle = fill; ctx.lineCap = 'round';
  ctx.lineWidth = h * 0.05; ctx.beginPath(); ctx.moveTo(x, by); ctx.quadraticCurveTo(x + h * 0.14, by - h * 0.5, x + h * 0.06, by - h); ctx.stroke();
  const tx = x + h * 0.06, ty = by - h;
  [[-2.9, 0.42], [-2.45, 0.5], [-2.0, 0.42], [-1.45, 0.3], [-1.0, 0.44], [-0.55, 0.5], [-0.15, 0.42]].forEach(([a, L]) => {
    const len = h * L, ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.55 + len * 0.45;
    const mx = tx + Math.cos(a) * len * 0.55, my = ty + Math.sin(a) * len * 0.75 - len * 0.05;
    const nx = -(ey - ty), ny = ex - tx, nl = Math.hypot(nx, ny) || 1, wd = h * 0.045;
    ctx.beginPath(); ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(mx + nx / nl * wd, my + ny / nl * wd, ex, ey);
    ctx.quadraticCurveTo(mx - nx / nl * wd * 0.6, my - ny / nl * wd * 0.6, tx, ty); ctx.fill();
  });
  ctx.beginPath(); ctx.arc(tx, ty + h * 0.03, h * 0.035, 0, TAU); ctx.fill();
}

const SCENES = {
  // ---------- videos ----------
  'xmas-v-snowy-night': { video: true, name: 'Snowy Night', draw(ctx, t, T) {
    ctx.drawImage(once('sn-sky', c => snowyNightBase(c, PAL_NIGHT)), 0, 0);
    starfield(ctx, 5, 260, t, T, 760);
    snowfall(ctx, t, T, 41, [{ n: 260, size: [1, 2.2], k: 1, a: 0.6 }]);
    ctx.drawImage(once('sn-land', c => snowyNightLand(c, PAL_NIGHT)), 0, 0);
    snowfall(ctx, t, T, 42, [{ n: 170, size: [2, 4], k: 2, a: 0.85 }, { n: 30, size: [6, 10], k: 3, a: 0.75 }]);
  } },
  'xmas-v-bethlehem': { video: true, name: 'Star of Bethlehem', draw(ctx, t, T) {
    ctx.drawImage(once('bt-sky', c => { nightSky(c, [[0, '#02040f'], [0.5, '#0a1638'], [0.85, '#1d2f63'], [1, '#2f3f6e']]); glow(c, 1400, 900, 900, [120, 90, 160], 0.25); }), 0, 0);
    starfield(ctx, 11, 340, t, T, 820);
    // slowly turning halo of rays
    const sx = 1420, sy = 230;
    const wheel = CACHE['bt-wheel'] || (CACHE['bt-wheel'] = (() => { const c = document.createElement('canvas'); c.width = c.height = 2000; const x = c.getContext('2d');
      const g = x.createConicGradient(0, 1000, 1000); for (let i = 0; i <= 16; i++) { g.addColorStop(i / 16, 'rgba(255,230,170,0.09)'); if (i < 16) g.addColorStop((i + 0.5) / 16, 'rgba(255,230,170,0)'); }
      x.fillStyle = g; x.fillRect(0, 0, 2000, 2000); x.globalCompositeOperation = 'destination-in';
      x.fillStyle = rad(x, 1000, 1000, 0, 1000, [[0, 'rgba(0,0,0,1)'], [0.4, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']]); x.fillRect(0, 0, 2000, 2000); return c; })());
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(TAU / 16 * t / T); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(wheel, -1000, -1000); ctx.restore();
    bigStar(ctx, sx, sy, 46, 0.85 + 0.15 * wave(t, T, 3, 0), [255, 236, 190], 0);
    ctx.drawImage(once('bt-land', c => {
      const far = ridge(c, 930, [[25, 1.2], [10, 3.3]], 21, '#111a38');
      bethlehemTown(c, 905, '#0c1430', 1080, 1760, 5);
      const near = ridge(c, 990, [[45, 0.8], [15, 2.6]], 22, '#060a1a');
      palm(c, 180, near(180) + 10, 300, '#060a1a'); palm(c, 1810, near(1810) + 10, 260, '#060a1a');
      const m = stable(c, 560, near(560) + 6, 0.95, '#04060f');
      glow(c, m.x, m.y, 220, [255, 210, 130], 0.45);
    }), 0, 0);
    glow(ctx, 560, 925, 90 + 10 * wave(t, T, 2, 1), [255, 220, 150], 0.35);
  } },
  'xmas-v-lights': { video: true, name: 'Christmas Lights', draw(ctx, t, T) {
    ctx.drawImage(once('lt-bg', c => { fillAll(c, rad(c, W / 2, H / 2, 0, W * 0.7, [[0, '#1a0c08'], [0.6, '#0b0504'], [1, '#030101']])); }), 0, 0);
    const q = rng(9); const cols = [[255, 70, 60], [255, 190, 80], [80, 220, 120], [255, 220, 150], [255, 120, 60], [90, 160, 255]];
    for (let i = 0; i < 55; i++) {
      const x0 = q() * W, y0 = q() * H, r = 25 + q() * 95, c = cols[(q() * cols.length) | 0], ax = 30 + q() * 80, ay = 20 + q() * 60, ph = q() * TAU, k = 1 + Math.floor(q() * 2), tw = q() * TAU;
      const x = x0 + ax * Math.cos(TAU * t / T + ph), y = y0 + ay * Math.sin(TAU * k * t / T + ph);
      bokeh(ctx, x, y, r, c, (0.10 + 0.16 * (0.5 + 0.5 * wave(t, T, 2, tw))) * (r > 90 ? 0.55 : 1));
    }
    stringLights(ctx, -40, W + 40, 40, 130, 26, t, T, 3);
    stringLights(ctx, -40, W + 40, H - 120, -90, 24, t, T, 5);
    vignette(ctx, 0.35);
  } },
  'xmas-v-candles': { video: true, name: 'Candlelight', draw(ctx, t, T) {
    ctx.drawImage(once('cd-bg', c => {
      fillAll(c, rad(c, W / 2, H * 0.8, 0, W * 0.75, [[0, '#2a1406'], [0.5, '#120803'], [1, '#040201']]));
      const q = rng(4); for (let i = 0; i < 40; i++) bokeh(c, q() * W, q() * H * 0.75, 30 + q() * 90, [255, 170 + (q() * 50 | 0), 80], 0.035 + q() * 0.07);
    }), 0, 0);
    const cs = [[640, 1000, 92, 330, 1], [960, 1010, 110, 460, 2], [1290, 1000, 92, 280, 3]];
    cs.forEach(([x, by, w, h, s]) => glow(ctx, x, by - h, 600, [255, 150, 60], 0.12 * flicker(t, T, s).a));
    ctx.drawImage(once('cd-holly', c => {
      c.fillStyle = lin(c, 0, 960, 0, H, [[0, '#1d1009'], [1, '#090402']]); c.fillRect(0, 990, W, 90);
      branch(c, curvePts(250, 1060, 1700, 1050, -40), 46, 7, false, 1.2);
      holly(c, 470, 1010, 0.9, -0.3, 1); holly(c, 1470, 1015, 0.9, 3.6, 2); holly(c, 820, 1040, 0.7, 0.2, 3); holly(c, 1120, 1045, 0.7, 2.9, 4);
    }), 0, 0);
    cs.forEach(([x, by, w, h, s]) => candle(ctx, x, by, w, h, flicker(t, T, s)));
    ctx.drawImage(CACHE['cd-holly'], 0, 990, W, 90, 0, 990, W, 90);
    vignette(ctx, 0.45);
  } },
  'xmas-v-tree': { video: true, name: 'Christmas Tree', draw(ctx, t, T) {
    const tx = 1500, top = 150, base = 1000;
    ctx.drawImage(once('tr-bg', c => {
      fillAll(c, rad(c, tx, 560, 0, W * 0.8, [[0, '#14321f'], [0.4, '#0a1a12'], [1, '#020604']]));
      const q = rng(12); for (let i = 0; i < 30; i++) bokeh(c, q() * W, q() * H, 40 + q() * 90, [[255, 200, 120], [255, 90, 70], [120, 220, 140]][i % 3], 0.03 + q() * 0.05);
      c.fillStyle = lin(c, 0, 960, 0, H, [[0, '#cfd9e8'], [1, '#8fa0bb']]); c.beginPath(); c.moveTo(0, H); c.lineTo(0, 1010); c.quadraticCurveTo(W / 2, 960, W, 1000); c.lineTo(W, H); c.fill();
      // tree tiers
      const tiers = 7;
      for (let i = 0; i < tiers; i++) {
        const f0 = i / tiers, f1 = (i + 1.35) / tiers; const y0 = top + 60 + (base - top - 60) * f0, y1 = Math.min(base - 20, top + 60 + (base - top - 60) * f1); const w1 = 70 + 360 * Math.min(1, f1);
        c.fillStyle = lin(c, tx - w1, 0, tx + w1, 0, [[0, '#06240f'], [0.45, '#145a2a'], [0.6, '#0f4a22'], [1, '#041a0b']]);
        c.beginPath(); c.moveTo(tx, y0 - 40); c.quadraticCurveTo(tx - w1 * 0.4, y1 - 80, tx - w1, y1);
        for (let k = 0; k <= 8; k++) c.quadraticCurveTo(tx - w1 + (2 * w1) * (k + 0.5) / 9, y1 + 18, tx - w1 + (2 * w1) * (k + 1) / 9, y1);
        c.quadraticCurveTo(tx + w1 * 0.4, y1 - 80, tx, y0 - 40); c.fill();
        branch(c, curvePts(tx - w1 * 0.95, y1 - 4, tx + w1 * 0.95, y1 - 4, -16, 30), 22, 50 + i, false, 0.6);
      }
      c.fillStyle = '#3a2412'; c.fillRect(tx - 30, base - 20, 60, 40);
      [[tx - 230, 1010, 120, 80, [190, 20, 30]], [tx + 150, 1015, 140, 70, [30, 90, 170]], [tx - 60, 1030, 100, 60, [210, 170, 60]]].forEach(([x, y, w, h, col]) => {
        c.fillStyle = rgba(col, 1); c.fillRect(x, y - h, w, h); c.fillStyle = 'rgba(255,230,160,.9)'; c.fillRect(x + w / 2 - 7, y - h, 14, h); c.fillRect(x, y - h / 2 - 7, w, 14);
      });
      const q2 = rng(31); const bc = [[200, 20, 30], [212, 168, 70], [190, 190, 210], [40, 90, 200]];
      for (let i = 0; i < 22; i++) { const f = 0.15 + q2() * 0.8, y = top + 60 + (base - top - 100) * f, w = (70 + 360 * f) * 0.8; const x = tx + (q2() * 2 - 1) * w; bauble(c, x, y, 14 + q2() * 10, bc[i % 4], y - 30); }
    }), 0, 0);
    // twinkling lights in garlands
    const q = rng(77); const cols = [[255, 210, 120], [255, 80, 70], [120, 230, 150], [120, 170, 255], [255, 240, 200]];
    for (let g = 0; g < 9; g++) {
      for (let k = 0; k < 18; k++) {
        const f = (g + k / 18) / 9; if (f < 0.04) continue; const y = top + 70 + (base - top - 120) * f; const w = (60 + 370 * f) * 0.92; const x = tx - w + 2 * w * (k / 18) + (g % 2 ? 10 : 0);
        const c = cols[(g * 3 + k) % cols.length], ph = q() * TAU, kk = 1 + Math.floor(q() * 3); const a = 0.45 + 0.55 * (0.5 + 0.5 * wave(t, T, kk, ph));
        glow(ctx, x, y, 34, c, 0.5 * a); ctx.fillStyle = rgba(c.map(v => Math.min(255, v + 60)), 0.6 + 0.4 * a); ctx.beginPath(); ctx.arc(x, y, 4.5, 0, TAU); ctx.fill();
      }
    }
    bigStar(ctx, tx, top + 10, 30, 0.8 + 0.2 * wave(t, T, 2, 0), [255, 220, 140]);
    snowfall(ctx, t, T, 61, [{ n: 160, size: [1, 3], k: 1, a: 0.55 }, { n: 40, size: [4, 8], k: 2, a: 0.6 }]);
    vignette(ctx, 0.4);
  } },
  'xmas-v-gold-glitter': { video: true, name: 'Gold Glitter', draw(ctx, t, T) {
    ctx.drawImage(once('gg-bg', c => { fillAll(c, rad(c, W / 2, H * 0.45, 0, W * 0.7, [[0, '#6e0b16'], [0.55, '#3a050b'], [1, '#120103']])); }), 0, 0);
    const q = rng(18);
    for (let i = 0; i < 320; i++) {
      const x0 = q() * W, y0 = q(), s = 1 + Math.pow(q(), 3) * 5, k = 1 + Math.floor(q() * 2), ph = q() * TAU, tw = 1 + Math.floor(q() * 4);
      const span = H + 40, y = ((y0 * span + k * span * t / T) % span) - 20, x = x0 + 25 * wave(t, T, 1, ph);
      const a = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * wave(t, T, tw * 2, ph * 3), 3);
      ctx.fillStyle = `rgba(255,${200 + (q() * 40 | 0)},${110 + (q() * 50 | 0)},${a})`; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
      if (s > 3 && a > 0.65) { glow(ctx, x, y, s * 8, [255, 210, 120], (a - 0.6) * 1.2); ctx.fillStyle = `rgba(255,240,200,${a - 0.55})`; ctx.fillRect(x - s * 5, y - 0.7, s * 10, 1.4); ctx.fillRect(x - 0.7, y - s * 5, 1.4, s * 10); }
    }
    const q2 = rng(5); for (let i = 0; i < 18; i++) { const x = q2() * W, y = q2() * H, r = 40 + q2() * 80, ph = q2() * TAU; bokeh(ctx, x + 40 * Math.cos(TAU * t / T + ph), y + 30 * Math.sin(TAU * t / T + ph), r, [255, 190, 90], 0.08 + 0.06 * wave(t, T, 2, ph)); }
    vignette(ctx, 0.5);
  } },
  'xmas-v-snowflakes': { video: true, name: 'Snowflakes', draw(ctx, t, T) {
    ctx.drawImage(once('sf-bg', c => { fillAll(c, rad(c, W / 2, H * 0.3, 0, W * 0.8, [[0, '#2f6fae'], [0.5, '#143f78'], [1, '#061a3a']])); }), 0, 0);
    snowfall(ctx, t, T, 81, [{ n: 220, size: [1, 2.5], k: 1, a: 0.5 }]);
    const q = rng(14);
    for (let i = 0; i < 26; i++) {
      const x0 = q() * W, y0 = q(), r = 18 + Math.pow(q(), 2) * 60, k = 1, ph = q() * TAU, dir = q() < 0.5 ? -1 : 1, a = 0.35 + q() * 0.45;
      const span = H + 200, y = ((y0 * span + k * span * t / T) % span) - 100, x = x0 + 50 * wave(t, T, 1, ph);
      glow(ctx, x, y, r * 1.6, [200, 230, 255], 0.12 * a);
      snowflake(ctx, x, y, r, dir * TAU / 6 * t / T + ph, a);
    }
    snowfall(ctx, t, T, 82, [{ n: 60, size: [3, 6], k: 2, a: 0.6 }]);
    vignette(ctx, 0.35);
  } },
  'xmas-v-village': { video: true, name: 'Snowy Village', draw(ctx, t, T) {
    ctx.drawImage(once('vl-sky', c => snowyNightBase(c, { ...PAL_NIGHT, moon: [180, 120] })), 0, 0);
    starfield(ctx, 15, 220, t, T, 700);
    snowfall(ctx, t, T, 91, [{ n: 200, size: [1, 2], k: 1, a: 0.55 }]);
    const lights = [0, 1, 2, 3].map(i => 0.75 + 0.25 * wave(t, T, 2 + i, i * 1.7));
    drawVillage(ctx, lights);
    snowfall(ctx, t, T, 92, [{ n: 150, size: [2, 4], k: 2, a: 0.85 }, { n: 25, size: [6, 10], k: 3, a: 0.7 }]);
  } },

  // ---------- still pictures ----------
  'xmas-nativity': { name: 'Nativity at Sunset', draw(ctx) {
    fillAll(ctx, lin(ctx, 0, 0, 0, H, [[0, '#120a2c'], [0.35, '#3d1f55'], [0.62, '#9a3f55'], [0.8, '#e2763f'], [0.92, '#f6b45e'], [1, '#fbd88a']]));
    starfield(ctx, 3, 140, 0, 1, 420, 0.8);
    glow(ctx, 960, 980, 900, [255, 170, 80], 0.35);
    bigStar(ctx, 1380, 200, 44, 1, [255, 240, 210]);
    const far = ridge(ctx, 905, [[18, 1.4], [8, 4]], 31, '#5a2a3c');
    bethlehemTown(ctx, 900, '#4a2232', 1150, 1800, 8);
    const near = ridge(ctx, 985, [[40, 0.7], [14, 2.4]], 32, '#1a0a14');
    palm(ctx, 1640, near(1640) + 10, 330, '#1a0a14'); palm(ctx, 1760, near(1760) + 10, 260, '#1a0a14');
    stable(ctx, 520, near(520) + 6, 0.95, '#1a0a14');
    glow(ctx, 520, near(520) - 60, 130, [255, 210, 140], 0.4);
  } },
  'xmas-wise-men': { name: 'Wise Men', draw(ctx) {
    fillAll(ctx, lin(ctx, 0, 0, 0, H, [[0, '#030616'], [0.5, '#101e4a'], [0.78, '#3c3566'], [0.9, '#7a4f6a'], [1, '#a5677a']]));
    starfield(ctx, 7, 320, 0, 1, 820);
    bigStar(ctx, 380, 190, 50);
    ridge(ctx, 870, [[30, 1.1], [12, 3]], 41, '#3a2a40');
    const mid = ridge(ctx, 940, [[40, 0.8], [20, 2]], 42, '#24182c');
    [[1220, 0.85], [1430, 0.8], [1630, 0.75]].forEach(([x, s]) => camel(ctx, x, mid(x) + 4, s, '#24182c', -1));
    ridge(ctx, 1025, [[30, 0.6], [10, 2.5]], 43, '#0f0912');
  } },
  'xmas-ornaments': { name: 'Red Ornaments', draw(ctx) {
    fillAll(ctx, rad(ctx, W / 2, H * 0.55, 0, W * 0.7, [[0, '#7a0c18'], [0.5, '#460610'], [1, '#160105']]));
    const q = rng(3); for (let i = 0; i < 60; i++) bokeh(ctx, q() * W, q() * H, 20 + q() * 60, [255, 190, 90], 0.05 + q() * 0.09);
    branch(ctx, sagPts(-60, W + 60, -20, 70, 60), 60, 5, false, 1.4);
    branch(ctx, sagPts(-60, W + 60, -40, 40, 60), 55, 6, false, 1.2);
    const gold = [212, 168, 70], red = [200, 20, 30], silver = [200, 205, 220];
    [[150, 330, 70, red], [300, 220, 48, gold], [420, 420, 58, red], [560, 180, 36, silver], [1360, 190, 36, silver], [1500, 410, 58, red], [1630, 230, 50, gold], [1780, 330, 72, red], [80, 150, 34, gold], [1860, 150, 34, gold]].forEach(([x, y, r, c]) => bauble(ctx, x, y, r, c, 40));
    holly(ctx, 700, 70, 0.7, 0.4, 2); holly(ctx, 1220, 70, 0.7, 2.7, 3);
    vignette(ctx, 0.4);
  } },
  'xmas-silent-forest': { name: 'Silent Night Forest', draw(ctx) {
    snowyNightBase(ctx, PAL_VIOLET); starfield(ctx, 9, 260, 0, 1, 760); snowyNightLand(ctx, PAL_VIOLET);
    snowfall(ctx, 0.3, 1, 44, [{ n: 220, size: [1, 3], k: 1, a: 0.7 }, { n: 25, size: [5, 8], k: 1, a: 0.6 }]);
  } },
  'xmas-shepherds': { name: 'Shepherds’ Field', draw(ctx) {
    fillAll(ctx, lin(ctx, 0, 0, 0, H, [[0, '#0b0f2a'], [0.6, '#16244f'], [1, '#273a63']]));
    starfield(ctx, 21, 240, 0, 1, 800);
    ctx.save(); ctx.translate(980, -120); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createConicGradient(Math.PI / 2, 0, 0); for (let i = 0; i <= 40; i++) g.addColorStop(i / 40, `rgba(255,225,160,${i % 2 ? 0 : 0.10})`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 1500, 0.15 * Math.PI, 0.85 * Math.PI); ctx.closePath(); ctx.fill(); ctx.restore();
    glow(ctx, 980, -60, 900, [255, 220, 150], 0.55); glow(ctx, 980, 0, 360, [255, 245, 220], 0.8);
    const far = ridge(ctx, 880, [[30, 1.2], [12, 3.2]], 51, '#18244a');
    const near = ridge(ctx, 975, [[35, 0.8], [12, 2.6]], 52, '#0a1228');
    shepherd(ctx, 300, near(300) + 6, 0.95, '#060b1a', 1); shepherd(ctx, 470, near(470) + 6, 0.8, '#060b1a', -1);
    [[1250, 0.8, 1], [1400, 0.7, -1], [1540, 0.85, 1], [1700, 0.65, -1], [1350, 0.55, 1]].forEach(([x, s, d]) => sheep(ctx, x, near(x) + 6, s, '#060b1a', d));
    // edge light on the hills
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lin(ctx, 0, 840, 0, 1000, [[0, 'rgba(255,220,150,.10)'], [1, 'rgba(0,0,0,0)']]); ctx.fillRect(0, 840, W, 160); ctx.restore();
  } },
  'xmas-garland': { name: 'Pine Garland', draw(ctx) {
    fillAll(ctx, rad(ctx, W / 2, H / 2, 0, W * 0.65, [[0, '#164a30'], [0.55, '#0a2a1b'], [1, '#020c07']]));
    const q = rng(8); for (let i = 0; i < 40; i++) bokeh(ctx, q() * W, q() * H, 20 + q() * 60, [255, 220, 150], 0.05 + q() * 0.08);
    const top = sagPts(-80, W + 80, 30, 150, 90), bot = sagPts(-80, W + 80, H - 30, -120, 90);
    branch(ctx, top, 58, 3, false, 1.5); branch(ctx, bot, 58, 4, false, 1.5);
    stringLightsStatic(ctx, top, 22); stringLightsStatic(ctx, bot, 22);
    [[300, 1], [960, 2], [1620, 3]].forEach(([x, s]) => { const y = 30 + 150 * (1 - Math.pow(2 * (x + 80) / (W + 160) - 1, 2)); holly(ctx, x, y + 10, 0.8, 1.2 + s, s); });
    [[480, [200, 20, 30]], [1440, [212, 168, 70]], [760, [212, 168, 70]], [1160, [200, 20, 30]]].forEach(([x, c], i) => { const y = 30 + 150 * (1 - Math.pow(2 * (x + 80) / (W + 160) - 1, 2)); bauble(ctx, x, y + 70 + (i % 2) * 30, 34, c, y); });
    vignette(ctx, 0.35);
  } },
  'xmas-holly-cream': { name: 'Holly & Cream (dark text)', dark: true, draw(ctx) {
    fillAll(ctx, rad(ctx, W / 2, H / 2, 0, W * 0.7, [[0, '#fffaf0'], [0.7, '#f3e7cc'], [1, '#dcc79c']]));
    const q = rng(6); for (let i = 0; i < 26; i++) snowflake(ctx, q() * W, q() * H, 14 + q() * 28, q() * TAU, 0.18, [190, 150, 70]);
    ctx.fillStyle = 'rgba(255,250,240,.55)'; ctx.fillRect(260, 160, W - 520, H - 320);
    branch(ctx, curvePts(-40, 170, 420, -40, 40), 46, 2, false, 1.3); branch(ctx, curvePts(-40, 330, 260, -40, 30), 40, 3, false, 1.2);
    holly(ctx, 130, 110, 1.1, 0.3, 1); holly(ctx, 330, 60, 0.85, 1.0, 2);
    branch(ctx, curvePts(W + 40, H - 170, W - 420, H + 40, 40), 46, 4, false, 1.3); branch(ctx, curvePts(W + 40, H - 330, W - 260, H + 40, 30), 40, 5, false, 1.2);
    holly(ctx, W - 130, H - 110, 1.1, 3.4, 3); holly(ctx, W - 330, H - 60, 0.85, 4.1, 4);
    ctx.strokeStyle = 'rgba(176,130,50,.55)'; ctx.lineWidth = 3; ctx.strokeRect(60, 60, W - 120, H - 120); ctx.lineWidth = 1.5; ctx.strokeRect(78, 78, W - 156, H - 156);
  } },
  'xmas-snow-white': { name: 'Snowy White (dark text)', dark: true, draw(ctx) {
    fillAll(ctx, rad(ctx, W / 2, H * 0.45, 0, W * 0.7, [[0, '#ffffff'], [0.6, '#eaf1f9'], [1, '#c6d6ea']]));
    const q = rng(9); for (let i = 0; i < 40; i++) snowflake(ctx, q() * W, q() * H, 10 + q() * 40, q() * TAU, 0.22, [120, 160, 210]);
    [[0, 1], [W, -1]].forEach(([x0, d], j) => { branch(ctx, curvePts(x0 - d * 40, 260, x0 + d * 520, -40, d * -50), 50, 10 + j, true, 1.3); branch(ctx, curvePts(x0 - d * 40, 440, x0 + d * 300, -40, d * -30), 44, 12 + j, true, 1.2); });
    bauble(ctx, 330, 230, 42, [200, 20, 30], 40); bauble(ctx, W - 330, 230, 42, [200, 20, 30], 40); bauble(ctx, 180, 330, 30, [212, 168, 70], 120); bauble(ctx, W - 180, 330, 30, [212, 168, 70], 120);
    snowfall(ctx, 0.2, 1, 33, [{ n: 120, size: [2, 5], k: 1, a: 0.9 }], [255, 255, 255]);
    ctx.fillStyle = lin(ctx, 0, H - 120, 0, H, [[0, 'rgba(255,255,255,0)'], [1, 'rgba(255,255,255,.95)']]); ctx.fillRect(0, H - 120, W, 120);
  } },
  'xmas-holy-night': { name: 'O Holy Night', draw(ctx) {
    fillAll(ctx, lin(ctx, 0, 0, 0, H, [[0, '#01020a'], [0.6, '#081537'], [1, '#14275a']]));
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.35); glowE(ctx, 0, 0, 1300, 260, [120, 110, 190], 0.22); ctx.restore();
    starfield(ctx, 31, 600, 0, 1, H);
    bigStar(ctx, W / 2, 180, 60, 1);
    bethlehemTown(ctx, 1000, '#03050d', -20, W + 20, 12);
    ctx.fillStyle = '#03050d'; ctx.fillRect(0, 1000, W, 80);
  } },
  'xmas-village': { name: 'Christmas Village', draw(ctx) {
    snowyNightBase(ctx, { ...PAL_NIGHT, sky: [[0, '#060a1e'], [0.5, '#16275a'], [0.85, '#3c5590'], [1, '#6079b0']], moon: [1740, 120] });
    starfield(ctx, 17, 200, 0, 1, 700);
    drawVillage(ctx, [1, 0.9, 0.95, 1]);
    snowfall(ctx, 0.4, 1, 93, [{ n: 260, size: [1, 3.5], k: 1, a: 0.75 }]);
  } },
  'xmas-advent': { name: 'Advent Wreath', draw(ctx) {
    fillAll(ctx, rad(ctx, W / 2, H * 0.85, 0, W * 0.8, [[0, '#2a1308'], [0.5, '#100703'], [1, '#030100']]));
    const q = rng(15); for (let i = 0; i < 30; i++) bokeh(ctx, q() * W, q() * H * 0.7, 30 + q() * 80, [255, 180, 90], 0.03 + q() * 0.06);
    const cx = W / 2, cy = 1010;
    for (let ring = 0; ring < 2; ring++) branch(ctx, ellipsePts(cx, cy, 560 - ring * 40, 90 - ring * 15, 80), 52, 20 + ring, false, 1.4);
    const purple = ['#e8d8f8', '#b48ad8', '#6a3d96'], pink = ['#ffe6f0', '#f2a6c6', '#b05a82'];
    [[cx - 380, 1020, purple, 300], [cx - 130, 1050, pink, 330], [cx + 130, 1050, purple, 360], [cx + 380, 1020, purple, 390]].forEach(([x, by, b, h], i) => {
      glow(ctx, x, by - h, 500, [255, 150, 60], 0.08); candle(ctx, x, by, 78, h * 0.6 + 60, { sy: 1, sx: 1, dx: i % 2 ? 2 : -2, a: 1 }, b);
    });
    [[cx - 520, 1010, 0.3], [cx, 1070, 1.6], [cx + 520, 1010, 2.8], [cx - 260, 1065, 1.2], [cx + 260, 1065, 2]].forEach(([x, y, a], i) => holly(ctx, x, y, 0.8, a, i + 3));
    vignette(ctx, 0.4);
  } },
  'xmas-royal': { name: 'Royal Christmas', draw(ctx) {
    fillAll(ctx, rad(ctx, W / 2, H / 2, 0, W * 0.65, [[0, '#13295c'], [0.6, '#0a1637'], [1, '#030816']]));
    const q = rng(27); for (let i = 0; i < 50; i++) { const x = q() * W, y = q() * H; if (Math.abs(x - W / 2) < 640 && Math.abs(y - H / 2) < 330) continue; snowflake(ctx, x, y, 12 + q() * 36, q() * TAU, 0.25 + q() * 0.3, [222, 184, 100]); }
    const q2 = rng(4); for (let i = 0; i < 160; i++) { const x = q2() * W, y = q2() * H, s = 0.6 + q2() * 2; ctx.fillStyle = `rgba(255,215,140,${0.3 + q2() * 0.6})`; ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill(); }
    ctx.strokeStyle = 'rgba(222,184,100,.7)'; ctx.lineWidth = 3; ctx.strokeRect(70, 70, W - 140, H - 140); ctx.lineWidth = 1.2; ctx.strokeRect(88, 88, W - 176, H - 176);
    [[70, 70], [W - 70, 70], [70, H - 70], [W - 70, H - 70]].forEach(([x, y]) => bigStar(ctx, x, y, 10, 0.7, [255, 220, 150]));
    bigStar(ctx, W / 2, 70, 16, 0.8, [255, 220, 150]);
    vignette(ctx, 0.35);
  } },
};

function glowE(ctx, x, y, rx, ry, c, a) { ctx.save(); ctx.translate(x, y); ctx.scale(1, ry / rx); glow(ctx, 0, 0, rx, c, a); ctx.restore(); }
function ellipsePts(cx, cy, rx, ry, n) { const p = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return p; }
function stringLightsStatic(ctx, pts, n) {
  const cols = [[255, 70, 60], [255, 210, 100], [100, 230, 130], [255, 240, 200]];
  for (let i = 1; i < n; i++) { const p = pts[Math.round(i / n * (pts.length - 1))]; const c = cols[i % 4]; const y = p[1] + (i % 2 ? 22 : -8); glow(ctx, p[0], y, 50, c, 0.5); ctx.fillStyle = rgba(c.map(v => Math.min(255, v + 80)), 1); ctx.beginPath(); ctx.arc(p[0], y, 6, 0, TAU); ctx.fill(); }
}
function drawVillage(ctx, lights) {
  const far = ridge(ctx, 860, [[20, 1.5], [10, 4]], 61, '#2a4272');
  for (let i = 0; i < 40; i++) { const x = (i * 51.3) % W; pine(ctx, x, far(x) + 10, 60 + (i * 23) % 45, '#20365f', 400 + i); }
  const mid = ridge(ctx, 905, [[14, 1.1], [6, 3]], 62, '#a9bbdb');
  const dark = '#14182c', snow = '#eef3fb';
  const win = (n) => { const a = []; for (let i = 0; i < n; i++) a.push([0.15 + i * (0.7 / n), 0.35, 0.12, 0.25]); return a; };
  [[150, 140, 110], [330, 120, 90], [1540, 130, 100], [1720, 160, 120], [520, 100, 80], [1350, 110, 85]].forEach(([x, w, h], i) => house(ctx, x, mid(x + w / 2) + 30, w, h, dark, snow, win(2), lights.map(v => v * (0.8 + 0.2 * (i % 2)))));
  house(ctx, 860, mid(960) + 30, 200, 150, dark, snow, [[0.18, 0.3, 0.14, 0.4], [0.68, 0.3, 0.14, 0.4], [0.42, 0.55, 0.16, 0.45]], lights, true);
  const near = ridge(ctx, 990, [[20, 0.7], [8, 2.5]], 63, lin(ctx, 0, 960, 0, H, [[0, '#dfe8f7'], [1, '#b8c8e4']]));
  [[60, 300], [1860, 340], [700, 180], [1230, 200]].forEach(([x, h], i) => pine(ctx, x, near(x) + 16, h, '#0b1a28', 500 + i, 'rgba(240,245,255,.9)'));
  // lamp posts
  [[440, lights[0]], [1460, lights[2]]].forEach(([x, a]) => { const y = near(x) + 10; ctx.fillStyle = dark; ctx.fillRect(x - 4, y - 150, 8, 150); ctx.fillRect(x - 14, y - 168, 28, 22); glow(ctx, x, y - 157, 120, [255, 200, 110], 0.5 * a); ctx.fillStyle = `rgba(255,220,150,${0.8 * a})`; ctx.fillRect(x - 9, y - 164, 18, 14); });
}
