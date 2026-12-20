// Drawing helpers for the Christmas backgrounds (1920x1080 canvas).
const W = 1920, H = 1080, TAU = Math.PI * 2;
function rng(seed) { let s = (seed >>> 0) || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
function lin(ctx, x0, y0, x1, y1, stops) { const g = ctx.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function rad(ctx, x, y, r0, r1, stops, x1, y1) { const g = ctx.createRadialGradient(x, y, r0, x1 ?? x, y1 ?? y, r1); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g; }
function fillAll(ctx, style) { ctx.fillStyle = style; ctx.fillRect(0, 0, W, H); }
function glow(ctx, x, y, r, c, a = 1, op = 'lighter') {
  if (r <= 0 || a <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = op;
  ctx.fillStyle = rad(ctx, x, y, 0, r, [[0, rgba(c, a)], [0.2, rgba(c, a * 0.5)], [0.5, rgba(c, a * 0.15)], [1, rgba(c, 0)]]);
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
}
function vignette(ctx, a = 0.6, inner = 0.45) {
  ctx.fillStyle = rad(ctx, W / 2, H / 2, H * inner, W * 0.62, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${a})`]]);
  ctx.fillRect(0, 0, W, H);
}
const wave = (t, T, k, ph) => Math.sin(TAU * k * t / T + ph);

function starfield(ctx, seed, n, t, T, yMax = H, bright = 1) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = Math.pow(r(), 1.6) * yMax, s = 0.5 + Math.pow(r(), 3) * 2.4;
    const k = 1 + Math.floor(r() * 3), ph = r() * TAU, base = 0.35 + r() * 0.65;
    const a = base * (0.45 + 0.55 * (0.5 + 0.5 * wave(t, T, k, ph))) * bright;
    ctx.fillStyle = `rgba(255,255,250,${a})`;
    ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill();
    if (s > 2) { glow(ctx, x, y, s * 6, [200, 220, 255], a * 0.5); ctx.fillRect(x - s * 4, y - 0.5, s * 8, 1); ctx.fillRect(x - 0.5, y - s * 4, 1, s * 8); }
  }
}

// The star of Bethlehem: soft halo, long cross spikes (longest pointing down), small diagonals.
function bigStar(ctx, x, y, size, pulse = 1, c = [255, 236, 190], rot = 0) {
  glow(ctx, x, y, size * 7, c, 0.22 * pulse);
  glow(ctx, x, y, size * 2.4, c, 0.75 * pulse);
  ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter';
  const spike = (len, wid, ang, a) => {
    ctx.save(); ctx.rotate(ang);
    const g = ctx.createLinearGradient(0, 0, len, 0); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.3, rgba(c, a * 0.55)); g.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -wid); ctx.quadraticCurveTo(len * 0.15, -wid * 0.25, len, 0); ctx.quadraticCurveTo(len * 0.15, wid * 0.25, 0, wid); ctx.closePath(); ctx.fill(); ctx.restore();
  };
  const p = 0.85 + 0.15 * pulse;
  spike(size * 5.5 * p, size * 0.22, Math.PI / 2, 0.95);
  spike(size * 3.2 * p, size * 0.2, -Math.PI / 2, 0.9);
  spike(size * 3.4 * p, size * 0.2, 0, 0.9);
  spike(size * 3.4 * p, size * 0.2, Math.PI, 0.9);
  for (let i = 0; i < 4; i++) spike(size * 1.5 * p, size * 0.12, Math.PI / 4 + i * Math.PI / 2 + rot, 0.7);
  ctx.restore();
  glow(ctx, x, y, size * 0.7, [255, 255, 255], 1);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, size * 0.14, 0, TAU); ctx.fill();
}

// Rolling ridge. Returns a function giving the ridge height at x.
function ridge(ctx, y0, amps, seed, fill, draw = true) {
  const r = rng(seed); const ph = amps.map(() => r() * TAU);
  const yAt = (x) => { let y = y0; amps.forEach(([a, f], i) => { y += a * Math.sin(x / W * TAU * f + ph[i]); }); return y; };
  if (draw) {
    ctx.beginPath(); ctx.moveTo(0, H + 2); for (let x = 0; x <= W; x += 6) ctx.lineTo(x, yAt(x)); ctx.lineTo(W, H + 2); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
  }
  return yAt;
}

// Pine tree: jagged tiers. snow = colour of snow caps (optional).
function pine(ctx, x, by, h, fill, seed, snow) {
  const r = rng(seed); const w = h * (0.34 + r() * 0.08); const tiers = 6 + Math.floor(r() * 3);
  ctx.fillStyle = fill; ctx.fillRect(x - h * 0.025, by - h * 0.12, h * 0.05, h * 0.13);
  const pts = [];
  for (let i = 0; i < tiers; i++) {
    const f = (i + 1) / tiers; const yb = by - h * 0.08 - (h * 0.92) * (1 - f) + h * 0.02 * r();
    const wi = w * Math.pow(f, 0.95) * (0.85 + 0.3 * r());
    pts.push({ yb, wi, yi: yb - h * (0.05 + 0.02 * r()), inner: wi * (0.35 + 0.15 * r()) });
  }
  const top = by - h;
  ctx.beginPath(); ctx.moveTo(x, top);
  pts.forEach((p, i) => { ctx.quadraticCurveTo(x + p.wi * 0.55, p.yb - (p.yb - (i ? pts[i - 1].yi : top)) * 0.25, x + p.wi, p.yb); if (i < tiers - 1) ctx.lineTo(x + p.inner, p.yi + h * 0.04); });
  ctx.lineTo(x, pts[tiers - 1].yb - h * 0.01);
  for (let i = tiers - 1; i >= 0; i--) { const p = pts[i]; if (i < tiers - 1) ctx.lineTo(x - p.inner, p.yi + h * 0.04); ctx.lineTo(x - p.wi, p.yb); ctx.quadraticCurveTo(x - p.wi * 0.55, p.yb - (p.yb - (i ? pts[i - 1].yi : top)) * 0.25, x, i ? pts[i - 1].yi + h * 0.04 : top); }
  ctx.closePath(); ctx.fill();
  if (snow) {
    ctx.strokeStyle = snow; ctx.lineCap = 'round';
    pts.forEach((p, i) => {
      const ys = i ? pts[i - 1].yi + h * 0.04 : top;
      ctx.lineWidth = Math.max(1.2, h * 0.011);
      [-1, 1].forEach(sd => {
        const bx = (f) => { const u = f, ax = x + sd * (i ? p.inner * 0.2 : 0), ay = ys + h * 0.006, cx = x + sd * p.wi * 0.5, cy = p.yb - (p.yb - ys) * 0.3, ex = x + sd * p.wi * 0.92, ey = p.yb - h * 0.006;
          return [(1 - u) * (1 - u) * ax + 2 * (1 - u) * u * cx + u * u * ex, (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * cy + u * u * ey]; };
        const f0 = 0.35 + r() * 0.2, f1 = 0.8 + r() * 0.15;
        ctx.beginPath(); for (let k = 0; k <= 8; k++) { const [px, py] = bx(f0 + (f1 - f0) * k / 8); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke();
      });
    });
  }
}

// Stable with the holy family, as a silhouette. Returns the manger position (for a glow).
function stable(ctx, cx, by, s, fill) {
  ctx.save(); ctx.translate(cx, by); ctx.scale(s, s); ctx.fillStyle = fill; ctx.strokeStyle = fill;
  // posts and beams
  ctx.fillRect(-205, -250, 16, 250); ctx.fillRect(189, -250, 16, 250); ctx.fillRect(-8, -330, 16, 70);
  ctx.beginPath(); ctx.moveTo(-260, -238); ctx.lineTo(0, -345); ctx.lineTo(260, -238); ctx.lineTo(255, -222); ctx.lineTo(0, -318); ctx.lineTo(-255, -222); ctx.closePath(); ctx.fill();
  // thatch fringe
  for (let x = -250; x <= 250; x += 9) { const y = -230 + (Math.abs(x) - 250) * 0.41 * -1 - 107 + 107; const yy = -238 + (250 - Math.abs(x)) * -0.41; ctx.fillRect(x, yy + 10, 5, 10 + (Math.abs(x * 7) % 9)); }
  ctx.fillRect(-205, -150, 410, 10);
  // Mary kneeling (left)
  ctx.beginPath(); ctx.arc(-95, -150, 19, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-112, -162); ctx.bezierCurveTo(-130, -120, -135, -60, -150, 0); ctx.lineTo(-45, 0); ctx.bezierCurveTo(-55, -30, -60, -70, -72, -95); ctx.bezierCurveTo(-60, -110, -50, -112, -48, -100); ctx.lineTo(-62, -128); ctx.bezierCurveTo(-70, -150, -78, -168, -95, -172); ctx.closePath(); ctx.fill();
  // Joseph standing with staff (right)
  ctx.beginPath(); ctx.arc(95, -212, 20, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(78, -222); ctx.bezierCurveTo(60, -170, 58, -80, 50, 0); ctx.lineTo(140, 0); ctx.bezierCurveTo(130, -80, 128, -160, 112, -222); ctx.bezierCurveTo(105, -236, 85, -236, 78, -222); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(150, 0); ctx.lineTo(150, -250); ctx.arc(135, -250, 15, 0, Math.PI, true); ctx.stroke();
  ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(118, -170); ctx.lineTo(148, -150); ctx.stroke();
  // manger
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(25, -58); ctx.moveTo(30, 0); ctx.lineTo(-25, -58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-42, -62); ctx.lineTo(42, -62); ctx.lineTo(32, -40); ctx.lineTo(-32, -40); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -66, 26, 11, 0, 0, TAU); ctx.fill();
  ctx.restore();
  return { x: cx, y: by - 70 * s };
}

function camel(ctx, x, by, s, fill, dir = 1, crown = true) {
  ctx.save(); ctx.translate(x, by); ctx.scale(s * dir, s); ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineCap = 'round';
  ctx.lineWidth = 9;
  [[-58, -8], [-42, 10], [44, -6], [60, 12]].forEach(([lx, d]) => { ctx.beginPath(); ctx.moveTo(lx, -120); ctx.quadraticCurveTo(lx + d * 0.3, -60, lx + d, 0); ctx.stroke(); });
  ctx.beginPath(); ctx.moveTo(-78, -122);
  ctx.bezierCurveTo(-84, -165, -45, -200, -5, -196);
  ctx.bezierCurveTo(35, -194, 68, -168, 78, -140);
  ctx.bezierCurveTo(98, -150, 108, -190, 118, -222);
  ctx.bezierCurveTo(126, -234, 150, -230, 160, -220); ctx.lineTo(162, -206); ctx.lineTo(130, -200);
  ctx.bezierCurveTo(120, -165, 106, -120, 74, -108);
  ctx.bezierCurveTo(30, -98, -40, -98, -78, -122); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-78, -125); ctx.quadraticCurveTo(-95, -110, -88, -80); ctx.stroke();
  // rider
  ctx.beginPath(); ctx.moveTo(-32, -182); ctx.lineTo(28, -186); ctx.bezierCurveTo(22, -230, 14, -260, 4, -272); ctx.lineTo(-6, -272); ctx.bezierCurveTo(-18, -255, -26, -225, -32, -182); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -284, 13, 0, TAU); ctx.fill();
  if (crown) { ctx.beginPath(); ctx.moveTo(-12, -294); ctx.lineTo(-12, -306); ctx.lineTo(-6, -299); ctx.lineTo(0, -310); ctx.lineTo(6, -299); ctx.lineTo(12, -306); ctx.lineTo(12, -294); ctx.closePath(); ctx.fill(); }
  // blanket hanging down
  ctx.beginPath(); ctx.moveTo(-40, -185); ctx.lineTo(36, -188); ctx.lineTo(30, -140); ctx.lineTo(-36, -140); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function sheep(ctx, x, by, s, fill, dir = 1) {
  ctx.save(); ctx.translate(x, by); ctx.scale(s * dir, s); ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineWidth = 6; ctx.lineCap = 'round';
  [[-25], [-12], [14], [26]].forEach(([lx]) => { ctx.beginPath(); ctx.moveTo(lx, -30); ctx.lineTo(lx, 0); ctx.stroke(); });
  [[-28, -45, 22], [-8, -52, 24], [14, -48, 22], [30, -42, 18], [0, -38, 26], [-20, -34, 18], [20, -34, 18]].forEach(([cx, cy, r]) => { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); });
  ctx.beginPath(); ctx.ellipse(52, -52, 13, 18, 0.5, 0, TAU); ctx.fill();
  ctx.restore();
}
function shepherd(ctx, x, by, s, fill, dir = 1) {
  ctx.save(); ctx.translate(x, by); ctx.scale(s * dir, s); ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, -205, 19, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-20, -205); ctx.bezierCurveTo(-28, -150, -40, -70, -45, 0); ctx.lineTo(42, 0); ctx.bezierCurveTo(36, -70, 26, -150, 20, -205); ctx.bezierCurveTo(14, -232, -14, -232, -20, -205); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(60, 0); ctx.lineTo(60, -250); ctx.arc(45, -250, 15, 0, Math.PI, true); ctx.stroke();
  ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(18, -170); ctx.lineTo(56, -185); ctx.stroke();
  ctx.restore();
}

function house(ctx, x, by, w, h, fill, snow, lit, litA = 1, steeple = false) {
  ctx.fillStyle = fill; ctx.fillRect(x, by - h, w, h);
  const rh = w * 0.45;
  ctx.beginPath(); ctx.moveTo(x - w * 0.08, by - h); ctx.lineTo(x + w / 2, by - h - rh); ctx.lineTo(x + w * 1.08, by - h); ctx.closePath(); ctx.fill();
  if (!steeple) ctx.fillRect(x + w * 0.7, by - h - rh * 0.9, w * 0.1, rh * 0.6);
  ctx.fillStyle = snow;
  ctx.beginPath(); ctx.moveTo(x - w * 0.1, by - h + 4); ctx.lineTo(x + w / 2, by - h - rh - 4); ctx.lineTo(x + w * 1.1, by - h + 4); ctx.lineTo(x + w * 1.06, by - h + 10); ctx.lineTo(x + w / 2, by - h - rh + 10); ctx.lineTo(x - w * 0.06, by - h + 10); ctx.closePath(); ctx.fill();
  if (steeple) {
    ctx.fillStyle = fill; const sw = w * 0.32, sx = x + w / 2 - sw / 2; ctx.fillRect(sx, by - h - rh - h * 0.9, sw, h * 0.9 + rh * 0.5);
    ctx.beginPath(); ctx.moveTo(sx - 6, by - h - rh - h * 0.9); ctx.lineTo(x + w / 2, by - h - rh - h * 0.9 - sw * 2); ctx.lineTo(sx + sw + 6, by - h - rh - h * 0.9); ctx.closePath(); ctx.fill();
    const ty = by - h - rh - h * 0.9 - sw * 2; ctx.fillRect(x + w / 2 - 3, ty - 46, 6, 50); ctx.fillRect(x + w / 2 - 15, ty - 34, 30, 6);
  }
  lit.forEach(([fx, fy, fw, fh], i) => {
    const a = Array.isArray(litA) ? litA[i % litA.length] : litA;
    const wx = x + fx * w, wy = by - h + fy * h, ww = fw * w, wh = fh * h;
    ctx.fillStyle = `rgba(255,${190 + 30 * a | 0},${90 + 40 * a | 0},${0.55 + 0.45 * a})`; ctx.fillRect(wx, wy, ww, wh);
    glow(ctx, wx + ww / 2, wy + wh / 2, Math.max(ww, wh) * 2.2, [255, 190, 90], 0.35 * a);
    ctx.fillStyle = fill; ctx.fillRect(wx + ww / 2 - 1.5, wy, 3, wh); ctx.fillRect(wx, wy + wh / 2 - 1.5, ww, 3);
  });
}

function bauble(ctx, x, y, r, c, topY, gold = [212, 168, 70]) {
  ctx.strokeStyle = rgba(gold, 0.8); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x, y - r - r * 0.25); ctx.stroke();
  glow(ctx, x, y, r * 2.2, c, 0.25);
  const hi = c.map(v => Math.min(255, v + 120)), dk = c.map(v => v * 0.25 | 0);
  ctx.fillStyle = rad(ctx, x - r * 0.35, y - r * 0.4, r * 0.05, r * 1.05, [[0, rgba(hi, 1)], [0.35, rgba(c, 1)], [0.85, rgba(c.map(v => v * 0.55 | 0), 1)], [1, rgba(dk, 1)]], x, y);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  // rim light
  ctx.strokeStyle = rgba(hi, 0.35); ctx.lineWidth = r * 0.06; ctx.beginPath(); ctx.arc(x, y, r * 0.93, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  // band
  ctx.strokeStyle = rgba(gold, 0.55); ctx.lineWidth = r * 0.07; ctx.beginPath(); ctx.ellipse(x, y, r * 0.98, r * 0.22, 0, 0, Math.PI); ctx.stroke();
  // shine
  ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.45, r * 0.16, r * 0.09, -0.7, 0, TAU); ctx.fill();
  glow(ctx, x - r * 0.38, y - r * 0.45, r * 0.4, [255, 255, 255], 0.5);
  // cap
  ctx.fillStyle = lin(ctx, x - r * 0.2, 0, x + r * 0.2, 0, [[0, rgba(gold.map(v => v * 0.6 | 0), 1)], [0.4, rgba(gold.map(v => Math.min(255, v + 60)), 1)], [1, rgba(gold.map(v => v * 0.5 | 0), 1)]]);
  ctx.fillRect(x - r * 0.2, y - r - r * 0.18, r * 0.4, r * 0.24);
  ctx.strokeStyle = rgba(gold, 1); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - r - r * 0.24, r * 0.07, 0, TAU); ctx.stroke();
}

function bokeh(ctx, x, y, r, c, a) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = rad(ctx, x, y, 0, r, [[0, rgba(c, a * 0.45)], [0.75, rgba(c, a * 0.6)], [0.92, rgba(c, a * 0.85)], [1, rgba(c, 0)]]);
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.restore();
}

function hollyLeaf(ctx, x, y, len, ang, c1 = '#1f5a2c', c2 = '#0e3418') {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const wd = len * 0.36, n = 4;
  ctx.beginPath(); ctx.moveTo(0, 0);
  for (let i = 1; i <= n; i++) { const xa = len * (i - 0.5) / n, xb = len * i / n; const wb = wd * Math.sin(Math.PI * Math.min(0.92, i / n)) * (i === n ? 0 : 1); ctx.quadraticCurveTo(xa, -wd * 0.45 * Math.sin(Math.PI * (i - 0.5) / n), xb, -wb - (i === n ? 0 : len * 0.03)); }
  for (let i = n; i >= 1; i--) { const xa = len * (i - 0.5) / n, xb = len * (i - 1) / n; const wb = wd * Math.sin(Math.PI * Math.min(0.92, (i - 1) / n)); ctx.quadraticCurveTo(xa, wd * 0.45 * Math.sin(Math.PI * (i - 0.5) / n), xb, wb + (i === 1 ? 0 : len * 0.03)); }
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -wd, 0, wd, [[0, c1], [1, c2]]); ctx.fill();
  ctx.strokeStyle = 'rgba(160,220,150,.35)'; ctx.lineWidth = Math.max(1, len * 0.02); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.95, 0); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.ellipse(len * 0.45, -wd * 0.25, len * 0.25, wd * 0.12, 0, 0, TAU); ctx.fill();
  ctx.restore();
}
function berries(ctx, x, y, r, n = 3, seed = 1) {
  const q = rng(seed);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + q(), bx = x + Math.cos(a) * r * 1.1, by = y + Math.sin(a) * r * 1.1;
    ctx.fillStyle = rad(ctx, bx - r * 0.3, by - r * 0.3, 0, r * 1.1, [[0, '#ff6b6b'], [0.4, '#c8101e'], [1, '#5a0006']], bx, by);
    ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(bx - r * 0.35, by - r * 0.35, r * 0.2, 0, TAU); ctx.fill();
  }
}
function holly(ctx, x, y, s, ang, seed) {
  hollyLeaf(ctx, x, y, 150 * s, ang - 0.5); hollyLeaf(ctx, x, y, 140 * s, ang + 0.55); hollyLeaf(ctx, x, y, 120 * s, ang + 1.6, '#24663a', '#103d1f');
  berries(ctx, x, y, 15 * s, 3, seed);
}

// Pine branch along a path of points: needles drawn as short strokes.
function branch(ctx, pts, len, seed, snow, density = 1) {
  const q = rng(seed);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#2a1a0e'; ctx.lineWidth = len * 0.09; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  const greens = ['#0d3b22', '#12502c', '#1a6a3a', '#0a2e1a', '#1f7a44', '#145c32'];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; const seg = Math.hypot(x1 - x0, y1 - y0); const ang = Math.atan2(y1 - y0, x1 - x0);
    const n = Math.ceil(seg / 2.2 * density);
    for (let k = 0; k < n; k++) {
      const f = k / n, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f;
      const side = q() < 0.5 ? -1 : 1, l = len * (0.6 + q() * 0.5), a = ang + side * (0.6 + q() * 0.7);
      ctx.strokeStyle = greens[(q() * greens.length) | 0]; ctx.lineWidth = 1.6 + q() * 1.6;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
  }
  if (snow) {
    for (let i = 0; i < pts.length - 1; i += 1) {
      const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6);
      for (let k = 0; k < n; k++) { const f = k / n, x = x0 + (x1 - x0) * f + (q() - 0.5) * len, y = y0 + (y1 - y0) * f - q() * len * 0.6; ctx.fillStyle = `rgba(255,255,255,${0.5 + q() * 0.5})`; ctx.beginPath(); ctx.arc(x, y, 2 + q() * len * 0.12, 0, TAU); ctx.fill(); }
    }
  }
}
function curvePts(x0, y0, x1, y1, bend, n = 40) {
  const pts = []; const mx = (x0 + x1) / 2, my = (y0 + y1) / 2; const nx = -(y1 - y0), ny = x1 - x0; const L = Math.hypot(nx, ny);
  const cx = mx + nx / L * bend, cy = my + ny / L * bend;
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push([(1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1]); }
  return pts;
}
// catenary-ish garland across the screen
function sagPts(x0, x1, y, sag, n = 80) { const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t, y + sag * (1 - Math.pow(2 * t - 1, 2))]); } return pts; }

function candle(ctx, x, by, w, h, flick, body = ['#fff6e0', '#e8d6b0', '#b89c70']) {
  // body
  ctx.fillStyle = lin(ctx, x - w / 2, 0, x + w / 2, 0, [[0, body[2]], [0.35, body[0]], [0.7, body[1]], [1, body[2]]]);
  ctx.fillRect(x - w / 2, by - h, w, h);
  ctx.fillStyle = body[1]; ctx.beginPath(); ctx.ellipse(x, by - h, w / 2, w * 0.12, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = body[0]; ctx.beginPath(); ctx.ellipse(x, by - h, w * 0.42, w * 0.08, 0, 0, TAU); ctx.fill();
  // drip
  ctx.fillStyle = body[0]; ctx.beginPath(); ctx.moveTo(x - w * 0.3, by - h); ctx.quadraticCurveTo(x - w * 0.34, by - h + w * 0.5, x - w * 0.27, by - h + w * 0.7); ctx.quadraticCurveTo(x - w * 0.2, by - h + w * 0.5, x - w * 0.18, by - h); ctx.fill();
  // wick
  ctx.strokeStyle = '#2a1a10'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, by - h - 2); ctx.quadraticCurveTo(x + 2, by - h - 12, x + 1, by - h - 18); ctx.stroke();
  // flame
  const { sx = 1, sy = 1, dx = 0, a = 1 } = flick || {};
  const fy = by - h - 14, fh = w * 1.05 * sy, fw = w * 0.22 * sx;
  glow(ctx, x + dx * 0.5, fy - fh * 0.4, w * 5.5, [255, 160, 60], 0.32 * a);
  glow(ctx, x + dx * 0.5, fy - fh * 0.4, w * 1.6, [255, 200, 110], 0.5 * a);
  const flame = (k, col) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, fy + fw * 0.4 * k);
    ctx.bezierCurveTo(x - fw * 1.1 * k, fy - fh * 0.15 * k, x - fw * 0.5 * k + dx * 0.4, fy - fh * 0.65 * k, x + dx, fy - fh * k);
    ctx.bezierCurveTo(x + fw * 0.5 * k + dx * 0.4, fy - fh * 0.65 * k, x + fw * 1.1 * k, fy - fh * 0.15 * k, x, fy + fw * 0.4 * k); ctx.fill();
  };
  flame(1, rad(ctx, x, fy - fh * 0.2, 0, fh, [[0, 'rgba(255,255,240,1)'], [0.35, 'rgba(255,220,120,1)'], [0.8, 'rgba(255,140,40,.9)'], [1, 'rgba(255,90,20,0)']]));
  flame(0.55, 'rgba(255,255,245,.9)');
  ctx.fillStyle = 'rgba(80,120,255,.45)'; ctx.beginPath(); ctx.ellipse(x, fy + 2, fw * 0.45, fw * 0.5, 0, 0, TAU); ctx.fill();
  // light on the candle top
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = lin(ctx, 0, by - h, 0, by - h + h * 0.5, [[0, `rgba(255,170,80,${0.3 * a})`], [1, 'rgba(255,170,80,0)']]); ctx.fillRect(x - w / 2, by - h, w, h * 0.5); ctx.restore();
}
function flicker(t, T, seed) {
  const q = rng(seed); const p = [q() * TAU, q() * TAU, q() * TAU, q() * TAU];
  return { sy: 1 + 0.07 * wave(t, T, 9, p[0]) + 0.05 * wave(t, T, 23, p[1]), sx: 1 + 0.06 * wave(t, T, 17, p[2]), dx: 3.5 * wave(t, T, 7, p[3]) + 1.5 * wave(t, T, 19, p[1]), a: 0.9 + 0.08 * wave(t, T, 13, p[2]) + 0.05 * wave(t, T, 31, p[0]) };
}

function snowflake(ctx, x, y, r, rot, a, c = [255, 255, 255]) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.strokeStyle = rgba(c, a); ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.2, r * 0.07);
  for (let i = 0; i < 6; i++) {
    ctx.save(); ctx.rotate(i * TAU / 6);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r); ctx.stroke();
    [[0.38, 0.28], [0.65, 0.22], [0.85, 0.12]].forEach(([p, l]) => { ctx.beginPath(); ctx.moveTo(-r * l * 0.87, -r * p - r * l * 0.5); ctx.lineTo(0, -r * p); ctx.lineTo(r * l * 0.87, -r * p - r * l * 0.5); ctx.stroke(); });
    ctx.restore();
  }
  ctx.beginPath(); for (let i = 0; i < 6; i++) { const aa = i * TAU / 6; ctx.lineTo(Math.sin(aa) * r * 0.18, -Math.cos(aa) * r * 0.18); } ctx.closePath(); ctx.stroke();
  ctx.restore();
}

// Falling snow that loops every T seconds. layers: [{n, size:[min,max], k (screens per loop), a, blur}]
function snowfall(ctx, t, T, seed, layers, c = [255, 255, 255]) {
  const q = rng(seed);
  layers.forEach(L => {
    for (let i = 0; i < L.n; i++) {
      const x0 = q() * W, y0 = q(), s = L.size[0] + q() * (L.size[1] - L.size[0]), j = 1 + Math.floor(q() * 2), ph = q() * TAU, amp = 10 + q() * 40, a = L.a * (0.6 + q() * 0.4);
      const span = H + 60; const y = ((y0 * span + L.k * span * t / T) % span) - 30; const x = x0 + amp * wave(t, T, j, ph) + (L.drift || 0) * W * t / T;
      const xx = ((x % W) + W) % W;
      if (s > 5) { ctx.fillStyle = rad(ctx, xx, y, 0, s, [[0, rgba(c, a)], [0.5, rgba(c, a * 0.7)], [1, rgba(c, 0)]]); ctx.beginPath(); ctx.arc(xx, y, s, 0, TAU); ctx.fill(); }
      else { ctx.fillStyle = rgba(c, a); ctx.beginPath(); ctx.arc(xx, y, s, 0, TAU); ctx.fill(); }
    }
  });
}

function stringLights(ctx, x0, x1, y, sag, n, t, T, seed, wire = '#1a1410') {
  const pts = sagPts(x0, x1, y, sag, 100);
  ctx.strokeStyle = wire; ctx.lineWidth = 3; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.stroke();
  const cols = [[255, 60, 60], [255, 200, 70], [70, 220, 110], [80, 150, 255], [255, 140, 40]];
  const q = rng(seed);
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, x = x0 + (x1 - x0) * f, yy = y + sag * (1 - Math.pow(2 * f - 1, 2));
    const c = cols[i % cols.length], k = 1 + Math.floor(q() * 3), ph = q() * TAU; const a = 0.55 + 0.45 * (0.5 + 0.5 * wave(t, T, k, ph));
    ctx.fillStyle = '#2a2a2a'; ctx.fillRect(x - 5, yy, 10, 10);
    glow(ctx, x, yy + 26, 70, c, 0.45 * a);
    ctx.fillStyle = rad(ctx, x - 3, yy + 20, 0, 16, [[0, rgba(c.map(v => Math.min(255, v + 150)), 1)], [0.6, rgba(c, 0.95 * a + 0.05)], [1, rgba(c.map(v => v * 0.5 | 0), 0.9)]], x, yy + 24);
    ctx.beginPath(); ctx.ellipse(x, yy + 24, 9, 15, 0, 0, TAU); ctx.fill();
  }
}

if (typeof module !== 'undefined') module.exports = {};
