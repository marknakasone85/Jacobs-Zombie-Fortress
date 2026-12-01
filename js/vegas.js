'use strict';
// LAS VEGAS (v0.22, fort 4): the neon Strip in the desert, the night of the big show. It hooks into THEMES like
// js/newyork.js. (The giant neon signs out on the field, the ones you can topple onto the horde, are drawn by
// drawNeonSign in js/fortart.js for js/neon.js.)
//   backdrop  the desert sky (a pink and orange dusk in the day, a deep starry night), a big moon, two ranges of purple
//             mountains, the Strip glowing low in the sky. Far away (Path2D shapes made once, like New York's skyline): hotel
//             towers with gold window bands and coloured crowns, a tall needle tower with a pod on top, a hotel with a
//             roller coaster looping round it (a train racing along), a fairy-tale castle hotel, a black glass pyramid
//             with a beam of light going straight up, a giant observation wheel turning. Nearer: the show palaces (WEDDINGS,
//             BUFFET, MAGIC, ARCADE, SHOW, marquee bulbs chasing round their signs), a lake with dancing fountains, and the
//             open-air stage of the big show, its spotlights sweeping the sky. Palm silhouettes in front of it all.
//   back      behind the keep the SHOW PALACE: a tall blade sign, the marquee (TONIGHT: THE GREAT ZOMBINI), a giant top hat
//             on the roof with a bunny peeking out. Palm trees with coloured uplights. The fort's plaza (pink stone, gold
//             stars, a hedge along the back); out on the field the Strip (asphalt, sand blowing in from the desert on its far
//             side, the giant signs' neon reflected in the road at night) and a smashed JUST MARRIED limo past the last
//             sign. Nothing tall in the fort (x 420 to 1320) or round the giant signs, so walls, towers, traps and the signs
//             read clearly.
//   front     show flyers tumbling down the Strip (worked out from the clock: nothing to keep or send).
// (Uses nsStarPath from js/fortart.js for its stars.)

const VG_WALK = 1160;                    // the fort's plaza ends here (just past the outer wall); the Strip after it
const VG_SKYPAR = 0.01;                  // parallax of the sky picture (the moon and the mountains: vgSky)
const VG_FAR = 0.035, VG_MID = 0.075, VG_NEAR = 0.14;   // the far towers, the show palaces, the palms in front
const VG_LM = { coaster: 40, needle: 300, castle: 430, pyramid: 640, wheel: 880 };   // the far landmarks (far layer x)
const VG_HALL = [-40, 400, 270];         // the show palace behind the keep: left, right, height of its main block
const VG_MARQ = [136, GROUND - 352, 260, 70];   // the show palace's marquee on its roof: x, y, w, h
const VG_PALMS = [[64, 156, -0.07], [1336, 178, 0.07], [1612, 196, -0.05], [1912, 170, 0.08], [2216, 190, -0.06], [2448, 172, 0.05]];   // world x, height, lean
const VG_LIMO = 2296;
const VG_SIGNRGB = { cowboy: '90,230,255', guitar: '255,84,190', star: '255,210,60' };   // the giant signs' neon, reflected in the road
const VG_SKY = [[0, [42, 32, 102], [5, 5, 24]], [0.36, [92, 54, 148], [16, 12, 52]], [0.6, [186, 88, 150], [46, 22, 92]],
  [0.74, [246, 126, 124], [112, 34, 122]], [0.86, [255, 150, 124], [176, 52, 150]], [1, [255, 196, 132], [206, 76, 156]]];   // the sky: [where, dusk (the day), night] (the Strip's glow low down)
const VG_PALS = {   // [dusk, night]
  hillFar: [[150, 98, 168], [50, 32, 90]], hillNear: [[114, 70, 140], [34, 22, 68]],
  far: [[84, 56, 124], [28, 20, 60]], farLit: [[132, 94, 170], [56, 42, 104]],
  pyrL: [[46, 38, 82], [12, 10, 30]], pyrR: [[78, 60, 116], [24, 20, 50]],
  water: [[214, 128, 156], [36, 22, 78]], waterHi: [[255, 200, 176], [110, 70, 170]],
  near: [[46, 26, 72], [12, 8, 28]],
};
const VG_PAL = {};
const VG_SPR = {};
let VG_GC = null, VG_GN = -1;
const vgMix = (a, b, k) => `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
const vgWrap = (v, span) => ((v % span) + span) % span;
const vgFrac = v => v - Math.floor(v);
const VG_GL = {};
let VG_GLC = null;
function vgGlow(c, x, y, rx, ry, a, rgb) {   // a soft light in any colour (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  if (VG_GLC !== c) { VG_GLC = c; for (const k in VG_GL) delete VG_GL[k]; }
  let gr = VG_GL[rgb];
  if (!gr) { gr = VG_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = a; c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
function vgGrads(c, n) {   // the far colours: worked out again only when the canvas or the dark changes (21 steps)
  const k = Math.round(clamp(n, 0, 1) * 20);
  if (VG_GC === c && VG_GN === k) return;
  VG_GC = c; VG_GN = k;
  for (const key in VG_PALS) VG_PAL[key] = vgMix(VG_PALS[key][0], VG_PALS[key][1], k / 20);
}
// A picture that never changes, drawn once at twice the size into a little canvas and stamped from there (like nyStamp in
// js/newyork.js): the picture called key covers the box (x - ox, y - oy, w, h); draw(g, a, b, d) draws it there.
// (Pictures with writing on them wait until the game's font has loaded: until then they're drawn straight.)
// (VG_BAKING: a picture is being drawn into its own little canvas, so it may tint itself with 'source-atop'.)
const vgFontOK = () => !document.fonts || !document.fonts.check || document.fonts.check('12px ' + FONT);
let VG_BAKING = false;
function vgStamp(c, key, x, y, w, h, ox, oy, draw, a, b, d) {
  let cv = VG_SPR[key];
  if (!cv) {
    if (!vgFontOK()) { draw(c, a, b, d); return; }
    cv = VG_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y);
    VG_BAKING = true; try { draw(g, a, b, d); } finally { VG_BAKING = false; }
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
function vgNeonText(c, s, x, y, size, col, rgb) {   // glowing writing (for pictures made once: three soft strokes, then the letters)
  c.font = `${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = `rgba(${rgb},0.18)`; c.lineWidth = size * 0.7; c.strokeText(s, x, y);
  c.strokeStyle = `rgba(${rgb},0.4)`; c.lineWidth = size * 0.36; c.strokeText(s, x, y);
  c.strokeStyle = `rgb(${rgb})`; c.lineWidth = size * 0.14; c.strokeText(s, x, y);
  c.fillStyle = col; c.fillText(s, x, y);
}
function vgBulbsRound(out, x, y, w, h, step) {   // bulbs all round a box's edge, in order
  const per = 2 * (w + h), n = Math.max(4, Math.round(per / step));
  for (let i = 0; i < n; i++) {
    let d = i * per / n;
    if (d < w) out.push([x + d, y]); else if ((d -= w) < h) out.push([x + w, y + d]); else if ((d -= h) < w) out.push([x + w - d, y + h]); else out.push([x, y + h - (d - w)]);
  }
  return out;
}
// Chasing bulbs: made once into three Path2D groups (every third bulb); the lit group moves along (k = which one is lit).
function vgBulbPaths(pts, s) {
  const P = [new Path2D(), new Path2D(), new Path2D()];
  pts.forEach(([x, y], i) => P[i % 3].rect(x - s / 2, y - s / 2, s, s));
  return P;
}
function vgChase(c, P, k, a) {
  c.fillStyle = '#6a5440'; c.fill(P[(k + 1) % 3]); c.fill(P[(k + 2) % 3]);
  c.fillStyle = '#fff2c0'; c.fill(P[k % 3]);
  c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.strokeStyle = '#ffc860'; c.lineWidth = 3; c.stroke(P[k % 3]); c.restore();
}

// ---- Far away (screen space) ----------------------------------------------------------------------------------------
// The sky, the big moon and the two ranges of mountains don't change while the dark stays the same, so they're drawn into
// one picture at the screen's own resolution (again when the dusk deepens a step or the view changes) and copied onto
// the screen pixel for pixel: one copy instead of a big gradient and three more layers on top of it. They all slide by at
// the same slow rate (VG_SKYPAR).
const VG_MOON = [700, 104];
let VG_SKYC = null;
function vgSky(c, L, bg, camX, n) {
  const k = Math.round(clamp(n, 0, 1) * 20), m = c.getTransform(), sc = m.a, span = W + 40 + Math.ceil(VG_SKYPAR * L.worldW);
  let S = VG_SKYC;
  if (!S || S.k !== k || S.sc !== sc || S.span !== span || S.bg !== bg) {
    const cv = S && S.sc === sc && S.span === span ? S.cv : document.createElement('canvas');
    cv.width = Math.ceil(span * sc); cv.height = Math.ceil((GROUND + 16) * sc);
    vgSkyArt(cv.getContext('2d'), bg, k / 20, sc);
    S = VG_SKYC = { cv, k, sc, span, bg };
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(S.cv, Math.round(-camX * VG_SKYPAR * sc), Math.round(m.f - 10 * sc));
  c.restore();
}
function vgSkyArt(g, bg, u, sc) {   // (u = how dark: 0 dusk, 1 night)
  g.setTransform(sc, 0, 0, sc, 0, 10 * sc);
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  for (const [at, d, nt] of VG_SKY) sky.addColorStop(at, vgMix(d, nt, u));
  g.fillStyle = sky; g.fillRect(0, -10, g.canvas.width / sc + 2, GROUND + 18);
  const [mx, my] = VG_MOON, ma = 0.55 + 0.45 * u;   // the big desert moon
  g.fillStyle = '#ffe8d8'; g.globalAlpha = 0.05 * ma; circle(g, mx, my, 96); g.globalAlpha = 0.08 * ma; circle(g, mx, my, 66);
  g.globalAlpha = ma; circle(g, mx, my, 40, '#fbf4e8');
  g.fillStyle = '#e8dccc'; circle(g, mx - 12, my - 9, 8); circle(g, mx + 13, my + 11, 6); circle(g, mx + 8, my - 18, 4); circle(g, mx - 16, my + 14, 3.6);
  g.globalAlpha = 1;
  g.fillStyle = vgMix(VG_PALS.hillFar[0], VG_PALS.hillFar[1], u); g.fill(bg.hills[0]);   // the mountains
  g.fillStyle = vgMix(VG_PALS.hillNear[0], VG_PALS.hillNear[1], u); g.fill(bg.hills[1]);
}
// A mountain range (made once in bg, in its own x): jagged desert peaks.
function vgRange(r, span, base, amp, step) {
  const P = new Path2D(), s1 = r() * 9, s2 = r() * 9, s3 = r() * 9;
  P.moveTo(-20, GROUND - 54);
  for (let x = -20; x <= span; x += step) {
    const y = base - amp * (0.55 * Math.abs(Math.sin(x * 0.0042 + s1)) + 0.3 * (0.5 + 0.5 * Math.sin(x * 0.011 + s2)) + 0.15 * Math.abs(Math.sin(x * 0.031 + s3))) - r() * 4;
    P.lineTo(x, y);
  }
  P.lineTo(span, GROUND - 54); P.lineTo(-20, GROUND - 54); P.closePath();
  return P;
}
// The row of hotel towers (made once in bg): x, width, height, top (0 flat, 1 rounded, 2 slanted, 3 stepped with a
// spire), a band of coloured light round the top (crown 0 pink, 1 cyan, 2 gold, -1 none). Low ones round the landmarks.
function vgRow(r, x0, x1, lows) {
  const out = [];
  for (let x = x0; x < x1;) {
    const w = Math.round(22 + r() * 40), lo = lows.find(([a, b]) => x + w > a && x < b);
    const h = Math.round(lo ? lo[2] + r() * (lo[3] - lo[2]) : 96 + r() * 140);
    out.push({ x, w, h, top: (r() * 4) | 0, crown: r() < 0.55 ? (r() * 3) | 0 : -1 });
    x += w + (r() < 0.35 ? Math.round(4 + r() * 16) : -3);
  }
  return out;
}
function vgShapes(row) {   // made once: the towers, their lit edges, the window bands, the coloured crowns
  if (row.P) return row.P;
  const g = GROUND, r = seeded(9191);
  const P = row.P = { body: new Path2D(), rim: new Path2D(), win: new Path2D(), crown: [new Path2D(), new Path2D(), new Path2D()] };
  for (const b of row) {
    const top = g - b.h, B = P.body, x = b.x, w = b.w;
    B.rect(x, top, w, b.h + 2);
    if (b.top === 1) { B.moveTo(x, top + 1); B.quadraticCurveTo(x + w / 2, top - w * 0.36, x + w, top + 1); B.closePath(); }
    else if (b.top === 2) { B.moveTo(x, top + 1); B.lineTo(x, top - 16); B.lineTo(x + w, top + 1); B.closePath(); }
    else if (b.top === 3) { B.rect(x + w * 0.18, top - 9, w * 0.64, 10); B.rect(x + w * 0.36, top - 17, w * 0.28, 9); B.rect(x + w / 2 - 1, top - 40, 2, 24); }
    P.rim.rect(x + w - 2.5, top, 2.5, b.h);
    for (let y = top + 7; y < g - 30; y += 6) {   // floors of gold windows (some floors dark)
      if (r() < 0.22) continue;
      for (let wx = x + 3; wx < x + w - 4;) { const len = 3 + r() * 12; if (r() < 0.75) P.win.rect(wx, y, Math.min(len, x + w - 3 - wx), 2); wx += len + 1.5; }
    }
    if (b.crown >= 0) P.crown[b.crown].rect(x, top + 2, w, 3);
  }
  return P;
}
const VG_CROWN = ['#ff6ad0', '#6ae8ff', '#ffd23f'];
function vgTowers(c, row, off, n) {
  const P = vgShapes(row);
  c.save(); c.translate(-off, 0);
  c.fillStyle = VG_PAL.far; c.fill(P.body);
  c.fillStyle = VG_PAL.farLit; c.fill(P.rim);
  c.globalAlpha = 0.22 + 0.4 * n; c.fillStyle = '#ffd27a'; c.fill(P.win);
  c.globalAlpha = 0.35 + 0.35 * n; for (let k = 0; k < 3; k++) { c.fillStyle = VG_CROWN[k]; c.fill(P.crown[k]); }
  c.globalAlpha = 1;
  c.restore();
}
// The tall needle tower (X = its middle): a slim shaft on splayed legs, a pod of round floors near the top (lit windows,
// lights chasing round its rim at night), a spire with a red light.
function vgNeedle(c, X, t, n) {
  const g = GROUND, py = g - 300;
  c.fillStyle = VG_PAL.far; c.beginPath();
  c.moveTo(X - 9, g); c.lineTo(X - 3.5, py); c.lineTo(X + 3.5, py); c.lineTo(X + 9, g); c.closePath();
  c.moveTo(X - 26, g); c.lineTo(X - 4, g - 130); c.lineTo(X - 2, g - 124); c.lineTo(X - 18, g); c.closePath();
  c.moveTo(X + 26, g); c.lineTo(X + 4, g - 130); c.lineTo(X + 2, g - 124); c.lineTo(X + 18, g); c.closePath();
  c.moveTo(X - 13, py + 14); c.lineTo(X - 25, py + 1); c.lineTo(X - 21, py - 8); c.lineTo(X - 15, py - 22); c.lineTo(X + 15, py - 22); c.lineTo(X + 21, py - 8); c.lineTo(X + 25, py + 1); c.lineTo(X + 13, py + 14); c.closePath();
  c.rect(X - 7, py - 34, 14, 12); c.rect(X - 1.4, py - 84, 2.8, 52);
  c.fill();
  c.fillStyle = VG_PAL.farLit; c.fillRect(X + 1.5, py, 2, 300); c.fillRect(X + 12, py - 21, 3, 20);
  c.fillStyle = '#ffd98a'; c.globalAlpha = 0.3 + 0.6 * n; c.fillRect(X - 21, py - 6, 42, 2.4); c.fillRect(X - 15, py - 16, 30, 2); c.fillRect(X - 5, py - 30, 10, 2); c.globalAlpha = 1;
  if (n > 0.05) {
    const k = Math.floor(t * 8);
    c.fillStyle = '#ff7ae0'; c.beginPath(); for (let i = 0; i < 12; i++) if ((i + k) % 3 === 0) c.rect(X - 24 + i * 4.2, py + 0.4, 2, 2); c.fill();
    c.save(); c.globalCompositeOperation = 'lighter'; vgGlow(c, X, py - 6, 30, 18, 0.2 * n, '255,120,220'); c.restore();
  }
  circle(c, X, py - 85, 1.8, n > 0.05 && Math.sin(t * 2.6) > 0 ? '#ff5040' : '#7a3a3a');
}
// The roller coaster's track (made once in bg, far layer x): off the hotel's roof, a big drop, a loop, a camel-back hill,
// back along the bottom to the hotel and straight up its lift. Points about 2.5 px apart.
function vgTrack(X) {
  const g = GROUND, pts = [], top = g - 232, bot = g - 132;
  const add = (f, len) => { const m = Math.max(2, Math.round(len / 4)); for (let i = 0; i < m; i++) pts.push(f(i / m)); };
  const q = (a, b, k) => u => [(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * k[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * k[1] + u * u * b[1]];
  const cx = X + 112, cy = bot - 30, R = 30;
  add(u => [X + 22 + u * 14, top], 14);
  add(q([X + 36, top], [X + 84, bot], [X + 74, top]), 130);
  add(u => [X + 84 + u * (cx - X - 84), bot], cx - X - 84);
  add(u => { const a = Math.PI / 2 - u * Math.PI * 2; return [cx + Math.cos(a) * R + u * 7, cy + Math.sin(a) * R]; }, 190);
  add(u => [cx + 7 + u * 26, bot], 26);
  add(q([cx + 33, bot], [cx + 96, bot + 26], [cx + 62, g - 236]), 160);
  add(q([cx + 96, bot + 26], [X + 22, bot + 32], [cx + 70, bot + 44]), 190);
  add(u => [X + 22, bot + 32 + u * (top - bot - 32)], bot + 32 - top);
  return pts;
}
function vgCoaster(c, X, track, t, n) {
  const g = GROUND, top = g - 240;
  c.fillStyle = VG_PAL.far; c.beginPath();   // its hotel: a tall slab with a rounded crown
  c.rect(X - 22, top, 44, 240); c.moveTo(X - 22, top + 1); c.quadraticCurveTo(X, top - 18, X + 22, top + 1); c.fill();
  c.fillStyle = VG_PAL.farLit; c.fillRect(X + 19, top, 3, 240);
  c.fillStyle = '#ffd27a'; c.globalAlpha = 0.28 + 0.6 * n; c.beginPath();
  for (let y = top + 10, i = 0; y < g - 30; y += 6, i++) if (hash(i * 3.3 + X) > 0.2) c.rect(X - 18, y, 34 - hash(i * 1.7) * 14, 2);
  c.fill(); c.globalAlpha = 1;
  c.fillStyle = '#6ae8ff'; c.globalAlpha = 0.5 + 0.5 * n; c.fillRect(X - 22, top + 2, 44, 3); c.globalAlpha = 1;
  c.strokeStyle = VG_PAL.far; c.lineWidth = 1.6; c.beginPath();   // the supports
  for (let i = 30; i < track.length - 60; i += 14) { const [px, py] = track[i]; if (px > X + 24) { c.moveTo(px, py + 2); c.lineTo(px, g); } }
  c.stroke();
  c.beginPath(); c.moveTo(track[0][0], track[0][1]); for (let i = 1; i < track.length; i++) c.lineTo(track[i][0], track[i][1]); c.closePath();
  c.strokeStyle = VG_PAL.far; c.lineWidth = 3.2; c.stroke();
  c.strokeStyle = n > 0.05 ? '#ff8ad8' : VG_PAL.farLit; c.globalAlpha = 0.5 + 0.4 * n; c.lineWidth = 1.1; c.stroke(); c.globalAlpha = 1;
  const N = track.length, h = Math.floor(t * 30) % N;   // the train: four cars
  c.lineCap = 'round'; c.lineWidth = 4;
  for (let k = 0; k < 4; k++) {
    const a = track[(h - k * 3 + N * 2) % N], b = track[(h - k * 3 - 2 + N * 2) % N];
    c.strokeStyle = k ? '#ffd23f' : '#ff4a5a'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  }
  c.lineCap = 'butt';
}
// The fairy-tale castle hotel (stamped, a dusk picture and a floodlit night one, faded between).
const VG_TOWERS = [[-64, 18, 116, 0], [-40, 22, 150, 1], [-14, 26, 178, 2], [14, 22, 140, 0], [38, 20, 160, 1], [60, 16, 112, 2]];
function vgCastleArt(c, X, night) {
  const g = GROUND, wall = night ? '#6e5e98' : '#eadcf2', dark = night ? '#54467a' : '#c8b2da', roofs = night ? ['#a82a46', '#2a4aa8', '#c08a26'] : ['#e8485a', '#4270e8', '#f6bc3a'];
  const win = night ? '#ffd98a' : '#7a5a9a';
  c.fillStyle = wall; c.fillRect(X - 74, g - 92, 148, 92);
  c.fillStyle = dark; c.fillRect(X + 40, g - 92, 34, 92);
  c.fillStyle = wall; for (let x = X - 74; x < X + 74; x += 10) c.fillRect(x, g - 98, 6, 6);
  for (const [dx, w, h, ri] of VG_TOWERS) {
    const x = X + dx;
    c.fillStyle = wall; c.fillRect(x - w / 2, g - h, w, h - 90);
    c.fillStyle = dark; c.fillRect(x + w * 0.2, g - h, w * 0.3, h - 90);
    poly(c, [x - w / 2 - 3, g - h + 1, x, g - h - w * 1.5, x + w / 2 + 3, g - h + 1], roofs[ri]);
    poly(c, [x, g - h - w * 1.5, x + w / 2 + 3, g - h + 1, x + 2, g - h + 1], 'rgba(0,0,0,0.18)');
    c.fillStyle = '#3a2a4a'; c.fillRect(x - 0.6, g - h - w * 1.5 - 12, 1.2, 12);
    poly(c, [x + 0.6, g - h - w * 1.5 - 12, x + 9, g - h - w * 1.5 - 9, x + 0.6, g - h - w * 1.5 - 6], roofs[(ri + 1) % 3]);   // a pennant
    c.fillStyle = win; for (let y = g - h + 10; y < g - 100; y += 16) { c.beginPath(); c.arc(x, y, 2.4, Math.PI, 0); c.lineTo(x + 2.4, y + 5); c.lineTo(x - 2.4, y + 5); c.fill(); }
  }
  c.fillStyle = win; for (let y = g - 80; y < g - 30; y += 14) for (let x = X - 66; x < X + 66; x += 12) c.fillRect(x, y, 4, 6);
}
// The black glass pyramid (X = its middle): two faces, the glass in rows, its edges lit at night, and the beam of light
// shining straight up out of its top.
function vgPyramid(c, X, t, n) {
  const g = GROUND, h = 148, hw = 118, ay = g - h, mx = X + 22;
  poly(c, [X - hw, g, X, ay, mx, g], VG_PAL.pyrL); poly(c, [mx, g, X, ay, X + hw, g], VG_PAL.pyrR);
  c.strokeStyle = n > 0.5 ? 'rgba(160,140,220,0.18)' : 'rgba(255,220,240,0.16)'; c.lineWidth = 1; c.beginPath();
  for (let y = ay + 10; y < g - 28; y += 7) { const k = (y - ay) / h; c.moveTo(X - hw * k, y); c.lineTo(X + hw * k, y); }
  c.stroke();
  c.strokeStyle = n > 0.05 ? '#ffe8b0' : '#c8b0d8'; c.globalAlpha = 0.35 + 0.5 * n; c.lineWidth = 1.4; c.beginPath();
  c.moveTo(X - hw, g); c.lineTo(X, ay); c.lineTo(X + hw, g); c.moveTo(X, ay); c.lineTo(mx, g); c.stroke(); c.globalAlpha = 1;
  c.save(); c.globalCompositeOperation = 'lighter';
  c.fillStyle = '#e8f0ff'; c.globalAlpha = 0.05 + 0.1 * n; c.beginPath(); c.moveTo(X - 4, ay); c.lineTo(X + 4, ay); c.lineTo(X + 34, -60); c.lineTo(X - 34, -60); c.closePath(); c.fill();
  c.globalAlpha = 0.14 + 0.36 * n; c.beginPath(); c.moveTo(X - 2, ay); c.lineTo(X + 2, ay); c.lineTo(X + 9, -60); c.lineTo(X - 9, -60); c.closePath(); c.fill();
  vgGlow(c, X, ay, 30, 30, 0.35 + 0.45 * n, '230,240,255');
  c.restore();
}
// The giant observation wheel (X = its middle): an A-frame, the rim and its spokes turning, pods round the rim; at night
// its lights change colour round and round.
const VG_WHEEL = ['#ff6ad0', '#6ae8ff', '#ffd23f', '#8aff8a', '#c08aff'];
function vgWheel(c, X, t, n) {
  const g = GROUND, cy = g - 132, R = 94, rot = t * 0.06;
  c.strokeStyle = VG_PAL.far; c.lineWidth = 4; c.beginPath();
  c.moveTo(X - 44, g); c.lineTo(X, cy); c.lineTo(X + 44, g); c.moveTo(X - 30, g - 40); c.lineTo(X + 30, g - 40); c.stroke();
  c.lineWidth = 1; c.strokeStyle = n > 0.05 ? 'rgba(255,160,230,0.55)' : VG_PAL.farLit; c.beginPath();
  for (let i = 0; i < 12; i++) { const a = rot + i * Math.PI / 6; c.moveTo(X, cy); c.lineTo(X + Math.cos(a) * R, cy + Math.sin(a) * R); }
  c.stroke();
  c.strokeStyle = n > 0.05 ? VG_WHEEL[Math.floor(t * 1.5) % VG_WHEEL.length] : VG_PAL.farLit; c.lineWidth = 2.6; c.beginPath(); c.arc(X, cy, R, 0, Math.PI * 2); c.stroke();
  c.fillStyle = VG_PAL.far; c.beginPath();
  for (let i = 0; i < 24; i++) { const a = rot + i * Math.PI / 12; c.rect(X + Math.cos(a) * (R + 4) - 3.5, cy + Math.sin(a) * (R + 4) - 1.5, 7, 7); }
  c.fill();
  c.fillStyle = '#ffe6a0'; c.globalAlpha = 0.3 + 0.6 * n; c.beginPath();
  for (let i = 0; i < 24; i++) { const a = rot + i * Math.PI / 12; c.rect(X + Math.cos(a) * (R + 4) - 2, cy + Math.sin(a) * (R + 4), 4, 2.2); }
  c.fill(); c.globalAlpha = 1;
  circle(c, X, cy, 7, VG_PAL.far); circle(c, X, cy, 3, n > 0.05 ? '#ffd23f' : VG_PAL.farLit);
}

// ---- The show palaces (the middle layer) -----------------------------------------------------------------------------
// [kind, left x, width, height]: each has a building (stamped, darkened at night) and a sign (stamped, glowing; its bulbs
// chase round it). The lake (no building: you see the pyramid over it) has dancing fountains.
const VG_MIDS = [['chapel', 16, 74, 60], ['buffet', 104, 132, 84], ['magic', 252, 122, 96], ['lake', 390, 300, 0], ['stage', 702, 178, 90], ['arcade', 896, 122, 80], ['show', 1036, 150, 92]];
function vgMidArt(c, kind, x, night) {   // the building (ground = GROUND), the legs of its sign, the haze (darker at night)
  const g = GROUND, [, , w, h] = VG_MIDS.find(m => m[0] === kind), s = VG_MSIGNS[kind];
  vgMidBuilding(c, kind, x, w, h);
  if (s) { c.fillStyle = '#3a3448'; c.fillRect(x + s[0] + 8, g - s[1] + s[3], 3, s[1] - s[3] - 40); c.fillRect(x + s[0] + s[2] - 11, g - s[1] + s[3], 3, s[1] - s[3] - 40); }
  if (VG_BAKING) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = night ? 'rgba(16,8,40,0.62)' : 'rgba(150,92,150,0.16)'; c.fillRect(x - 20, g - h - 100, w + 40, h + 110); c.globalCompositeOperation = 'source-over'; }
}
function vgMidBuilding(c, kind, x, w, h) {
  const g = GROUND;
  if (kind === 'chapel') {   // a little white wedding chapel: a pitched roof, a steeple, an arched door, a round window
    c.fillStyle = '#e8d0e0'; c.fillRect(x + 6, g - h, w - 12, h);
    c.fillStyle = '#c8a8c4'; c.fillRect(x + w - 22, g - h, 16, h);
    poly(c, [x + 1, g - h + 1, x + w / 2, g - h - 22, x + w - 1, g - h + 1], '#8a4a8a');
    c.fillStyle = '#e8d0e0'; c.fillRect(x + w / 2 - 7, g - h - 44, 14, 26);
    poly(c, [x + w / 2 - 9, g - h - 43, x + w / 2, g - h - 66, x + w / 2 + 9, g - h - 43], '#8a4a8a');
    c.fillStyle = '#5a3060'; c.fillRect(x + w / 2 - 0.8, g - h - 76, 1.6, 12); c.fillRect(x + w / 2 - 4, g - h - 72, 8, 1.6);
    c.fillStyle = '#5a3060'; c.beginPath(); c.arc(x + w / 2, g - 26, 9, Math.PI, 0); c.lineTo(x + w / 2 + 9, g); c.lineTo(x + w / 2 - 9, g); c.fill();
    circle(c, x + w / 2, g - h - 31, 4, '#ffd98a');
  } else if (kind === 'buffet') {   // a palace with a pediment and columns, lit windows between them
    c.fillStyle = '#7a3448'; c.fillRect(x, g - h, w, h);
    poly(c, [x - 4, g - h + 2, x + w / 2, g - h - 16, x + w + 4, g - h + 2], '#e8d6b8');
    poly(c, [x + 10, g - h, x + w / 2, g - h - 11, x + w - 10, g - h], '#7a3448');
    c.fillStyle = '#e8d6b8'; c.fillRect(x - 4, g - h, w + 8, 5);
    for (let k = 0; k < 7; k++) { const cx = x + 8 + k * (w - 16) / 6; c.fillStyle = '#f2e4c8'; c.fillRect(cx - 3, g - h + 5, 6, h - 5); c.fillStyle = '#c8b494'; c.fillRect(cx + 1.5, g - h + 5, 1.5, h - 5); }
    c.fillStyle = '#ffd98a'; for (let k = 0; k < 6; k++) { const cx = x + 8 + (k + 0.5) * (w - 16) / 6; c.fillRect(cx - 5, g - h + 16, 10, 14); c.fillRect(cx - 5, g - h + 40, 10, 10); }
  } else if (kind === 'magic') {   // a dark purple theatre painted with stars, a big arched window
    c.fillStyle = '#3a2066'; c.fillRect(x, g - h, w, h);
    c.fillStyle = '#4a2a80'; c.fillRect(x, g - h, w, 6); c.fillRect(x + w - 14, g - h, 14, h);
    c.fillStyle = '#ffe27a'; for (let k = 0; k < 9; k++) { c.beginPath(); nsStarPath(c, x + 10 + hash(k * 3.1) * (w - 26), g - h + 12 + hash(k * 7.7) * (h - 40), 3.4, 1.4); c.fill(); }
    c.fillStyle = '#ff9ad8'; c.beginPath(); c.arc(x + w / 2, g - 40, 18, Math.PI, 0); c.lineTo(x + w / 2 + 18, g); c.lineTo(x + w / 2 - 18, g); c.fill();
    c.fillStyle = '#2a1448'; c.beginPath(); c.arc(x + w / 2, g - 40, 14, Math.PI, 0); c.lineTo(x + w / 2 + 14, g); c.lineTo(x + w / 2 - 14, g); c.fill();
  } else if (kind === 'stage') {   // the open-air stage: a shell of arches over it, red curtains, a truss tower at each end
    const cx = x + w / 2;
    c.fillStyle = '#2a1e3e'; c.fillRect(x + 20, g - 36, w - 40, 36);
    c.fillStyle = '#1a1028'; c.beginPath(); c.moveTo(x + 22, g - 36); c.quadraticCurveTo(cx, g - h - 40, x + w - 22, g - 36); c.closePath(); c.fill();
    c.strokeStyle = '#4a3a6a'; c.lineWidth = 3; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(x + 22 + k * 7, g - 36); c.quadraticCurveTo(cx, g - h - 40 + k * 14, x + w - 22 - k * 7, g - 36); c.stroke(); }
    c.fillStyle = '#b81a3a'; c.beginPath(); c.moveTo(x + 30, g - 36); c.quadraticCurveTo(x + 44, g - 74, x + 58, g - 76); c.lineTo(x + 50, g - 36); c.fill();
    c.beginPath(); c.moveTo(x + w - 30, g - 36); c.quadraticCurveTo(x + w - 44, g - 74, x + w - 58, g - 76); c.lineTo(x + w - 50, g - 36); c.fill();
    c.strokeStyle = '#4a4060'; c.lineWidth = 1.4;
    for (const tx of [x + 6, x + w - 14]) {
      c.strokeRect(tx, g - h - 14, 8, h + 14); c.beginPath(); for (let y = g - h - 14; y < g; y += 8) { c.moveTo(tx, y); c.lineTo(tx + 8, y + 8); } c.stroke();
      c.fillStyle = '#2a2438'; c.fillRect(tx - 3, g - h - 22, 14, 8);
    }
  } else if (kind === 'arcade') {   // a teal building with a checkered band, round windows
    c.fillStyle = '#1e566a'; c.fillRect(x, g - h, w, h);
    c.fillStyle = '#2a6e86'; c.fillRect(x, g - h, 10, h);
    for (let k = 0; k < w / 8; k++) { c.fillStyle = k % 2 ? '#f2f2f2' : '#1a1a2a'; c.fillRect(x + k * 8, g - h + 8, 8, 5); c.fillStyle = k % 2 ? '#1a1a2a' : '#f2f2f2'; c.fillRect(x + k * 8, g - h + 13, 8, 5); }
    for (let k = 0; k < 4; k++) circle(c, x + 18 + k * (w - 36) / 3, g - h + 34, 7, '#8af2ff');
  } else if (kind === 'show') {   // a deco palace: gold stripes, a stepped top
    c.fillStyle = '#4a2a6a'; c.fillRect(x, g - h, w, h); c.fillRect(x + 20, g - h - 12, w - 40, 12); c.fillRect(x + 44, g - h - 22, w - 88, 10);
    c.fillStyle = '#e8b838'; for (let k = 0; k < 9; k++) c.fillRect(x + 8 + k * (w - 16) / 8, g - h + 6, 2.4, h - 6);
    c.fillStyle = '#ffd98a'; for (let k = 0; k < 8; k++) { const cx = x + 8 + (k + 0.5) * (w - 16) / 8; c.fillRect(cx - 3.5, g - h + 14, 7, 9); c.fillRect(cx - 3.5, g - h + 32, 7, 9); }
  }
}
// The signs on them: [kind, x, y (top), w, h] boxes (for the bulbs and glows) and the picture.
const VG_MTOP = { chapel: 80, buffet: 20, magic: 10, stage: 48, arcade: 6, show: 26 };   // how far above its top a building's picture goes
const VG_MPAD = { chapel: [10, 16], buffet: [16, 10], magic: [10, 36], stage: [10, 10], arcade: [10, 10], show: [24, 10] };   // a sign picture's margins: sides, top
const VG_MSIGNS = { chapel: [8, 92, 58, 13], buffet: [16, 122, 100, 24], magic: [8, 132, 106, 28], stage: [19, 124, 140, 28], arcade: [10, 112, 102, 22], show: [26, 140, 98, 30] };
const VG_MRGB = { chapel: '255,110,190', buffet: '255,200,60', magic: '220,120,255', stage: '255,230,160', arcade: '110,255,170', show: '255,90,120' };
function vgMidSign(c, kind, x) {
  vgMidSignArt(c, kind, x);
  if (VG_BAKING) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(40,20,72,0.2)'; c.fillRect(x - 60, GROUND - 200, 400, 200); c.globalCompositeOperation = 'source-over'; }   // a little haze
}
function vgMidSignArt(c, kind, x) {
  const g = GROUND, [sx, sy, sw, sh] = VG_MSIGNS[kind], bx = x + sx, by = g - sy;
  fillRR(c, bx, by, sw, sh, 3, '#3a3448');
  const face = { chapel: '#5a1a4a', buffet: '#a8201e', magic: '#4a1a80', stage: '#1a1430', arcade: '#103a3a', show: '#5a0e2a' }[kind];
  fillRR(c, bx + 2, by + 2, sw - 4, sh - 4, 2, face);
  const mx = bx + sw / 2, my = by + sh / 2 + 0.5, rgb = VG_MRGB[kind];
  if (kind === 'chapel') {
    vgNeonText(c, 'WEDDINGS', mx, my, 8, '#ffe0f0', rgb);
    c.lineWidth = 1.6; c.strokeStyle = '#ff7ac8'; c.beginPath(); heartPath(c, x + 37, g - 104, 12); c.stroke();   // a neon heart over the door
  } else if (kind === 'buffet') {
    vgNeonText(c, 'BUFFET', mx, my, 15, '#fff2c0', rgb);
    c.strokeStyle = '#ffe27a'; c.lineWidth = 1.6; c.beginPath();   // a fork and a spoon on either side
    c.moveTo(bx - 8, by - 2); c.lineTo(bx - 8, by + sh + 2); for (let k = -1; k <= 1; k++) { c.moveTo(bx - 8 + k * 2.4, by - 4); c.lineTo(bx - 8 + k * 2.4, by + 4); }
    c.moveTo(bx + sw + 8, by + 5); c.lineTo(bx + sw + 8, by + sh + 2); c.stroke();
    c.beginPath(); c.ellipse(bx + sw + 8, by + 1, 3, 4.4, 0, 0, Math.PI * 2); c.stroke();
  } else if (kind === 'magic') {
    vgNeonText(c, 'MAGIC', mx + 6, my, 17, '#ffe8ff', rgb);
    fillRR(c, bx - 2, by - 30, 26, 24, 2, '#16101e'); fillRR(c, bx - 8, by - 9, 38, 5, 2, '#16101e'); c.fillStyle = '#c8203a'; c.fillRect(bx - 2, by - 14, 26, 4);   // a top hat
    c.strokeStyle = '#f2f2f2'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx + 26, by - 4); c.lineTo(bx + 42, by - 24); c.stroke();
    c.fillStyle = '#ffe27a'; c.beginPath(); nsStarPath(c, bx + 44, by - 27, 6, 2.5); c.fill();
  } else if (kind === 'stage') {
    vgNeonText(c, 'TONIGHT!', mx, my - 6.5, 7, '#ffe27a', '255,210,60'); vgNeonText(c, 'THE GREAT ZOMBINI', mx, my + 5, 9, '#fff0f8', '255,84,190');
  } else if (kind === 'arcade') {
    vgNeonText(c, 'ARCADE', mx + 8, my, 14, '#e8fff0', rgb);
    c.strokeStyle = '#ff7ac8'; c.lineWidth = 1.6; c.beginPath();   // a neon rocket
    c.moveTo(bx + 6, by + sh - 4); c.quadraticCurveTo(bx + 8, by + 4, bx + 13, by + 2); c.quadraticCurveTo(bx + 16, by + 8, bx + 15, by + sh - 4); c.closePath(); c.stroke();
  } else if (kind === 'show') {
    vgNeonText(c, 'SHOW', mx, my, 20, '#fff0f4', rgb);
    c.fillStyle = '#ffd23f'; c.beginPath(); nsStarPath(c, bx - 10, my, 9, 3.6); nsStarPath(c, bx + sw + 10, my, 9, 3.6); c.fill();
  }
}
function vgMidBulbs() {   // every sign's bulbs (made once), and the stage's lights along its arch
  const pts = [];
  for (const [kind, x] of VG_MIDS) { const s = VG_MSIGNS[kind]; if (s) vgBulbsRound(pts, x + s[0], GROUND - s[1], s[2], s[3], 6); }
  return vgBulbPaths(pts, 2.4);
}
// The lake: water (the sky's glow in it, lights shimmering), its stone edge, and the fountains, dancing to the music:
// four dances, one after the other (a wave, all of them shooting up, every other one, a burst from the middle).
function vgLake(c, x, w, t, n) {
  const g = GROUND, y0 = g - 60, y1 = g - 32, jn = 15, dance = Math.floor(t / 6) % 4, ph = vgFrac(t / 6);
  c.fillStyle = VG_PAL.water; c.fillRect(x, y0, w, y1 - y0);
  c.fillStyle = VG_PAL.waterHi; c.globalAlpha = 0.6; c.beginPath();
  for (let i = 0; i < 14; i++) { const sx = x + vgWrap(i * 37 + t * (6 + i % 3 * 3), w - 20), sy = y0 + 3 + (i % 5) * 5; c.rect(sx, sy, 8 + (i % 4) * 5, 1.2); }
  c.fill(); c.globalAlpha = 1;
  c.beginPath();
  for (let i = 0; i < jn; i++) {
    const u = i / (jn - 1), jx = x + 18 + u * (w - 36);
    let h;
    if (dance === 0) h = 26 + 50 * (0.5 + 0.5 * Math.sin(t * 2.6 - i * 0.55));
    else if (dance === 1) h = 14 + 96 * Math.sin(Math.min(1, ph * 1.6) * Math.PI) ** 0.7;
    else if (dance === 2) h = 18 + 60 * Math.abs(Math.sin(t * 3 + (i % 2) * Math.PI / 2));
    else h = 16 + 100 * Math.max(0, 1 - Math.abs(u - 0.5) * 2.2) * (0.6 + 0.4 * Math.sin(t * 4));
    const lean = (u - 0.5) * 18;
    c.moveTo(jx, y0 + 4); c.quadraticCurveTo(jx + lean * 0.3, y0 - h * 0.9, jx + lean, y0 - h);
  }
  c.strokeStyle = '#eef6ff'; c.lineWidth = 2.6; c.globalAlpha = 0.55; c.lineCap = 'round'; c.stroke();
  c.lineWidth = 6; c.globalAlpha = 0.14; c.stroke(); c.globalAlpha = 1; c.lineCap = 'butt';
  if (n > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#7ae8ff'; c.globalAlpha = 0.25 * n; c.lineWidth = 3; c.stroke(); c.restore(); }
  c.fillStyle = '#d8c8e0'; c.fillRect(x - 4, y1 - 6, w + 8, 4);   // the stone edge, its balusters
  c.fillStyle = '#a898b8'; c.fillRect(x - 4, y1 - 2, w + 8, 4);
  c.fillStyle = '#c8b8d4'; c.beginPath(); for (let bx = x; bx < x + w; bx += 7) c.rect(bx, y1 + 2, 3, 6); c.fill();
}
// The stage's spotlights sweeping the sky (from the tops of its truss towers) and its warm light.
function vgStageLights(c, x, w, t, n) {
  const g = GROUND, h = VG_MIDS[4][3];
  c.save(); c.globalCompositeOperation = 'lighter';
  vgGlow(c, x + w / 2, g - 50, w * 0.36, 22, 0.25 + 0.3 * n, '255,200,140');
  const cols = ['#ff9ae0', '#9ae8ff'];
  for (let k = 0; k < 2; k++) {
    const sx = k ? x + w - 7 : x + 10, sy = g - h - 18, a = -Math.PI / 2 + Math.sin(t * (0.4 + k * 0.13) + k * 2.1) * 0.6, a0 = a - 0.035, a1 = a + 0.035;
    c.fillStyle = cols[k]; c.globalAlpha = 0.05 + 0.08 * n; c.beginPath(); c.moveTo(sx, sy);
    c.lineTo(sx + Math.cos(a0) * 440, sy + Math.sin(a0) * 440); c.lineTo(sx + Math.cos(a1) * 440, sy + Math.sin(a1) * 440); c.closePath(); c.fill();
  }
  c.restore();
}
function vgMid(c, bg, off, t, n) {
  const g = GROUND;
  c.save(); c.translate(-off, 0);
  const vis = (x, w) => x + w > off - 30 && x < off + W + 60;
  for (const [kind, x, w, h] of VG_MIDS) {   // the buildings: a dusk picture and a darker night one (both hazy), faded between
    if (kind === 'lake' || !vis(x, w)) continue;
    const tp = h + VG_MTOP[kind];
    if (n < 0.98) vgStamp(c, 'mb0' + kind, x, g, w + 24, tp - 12, 12, tp, vgMidArt, kind, x, 0);
    if (n > 0.02) { c.globalAlpha = n; vgStamp(c, 'mb1' + kind, x, g, w + 24, tp - 12, 12, tp, vgMidArt, kind, x, 1); c.globalAlpha = 1; }
  }
  const [, lx, lw] = VG_MIDS[3], [, sx, sw] = VG_MIDS[4];
  if (vis(lx, lw)) vgLake(c, lx, lw, t, n);
  if (vis(sx - 200, sw + 400)) vgStageLights(c, sx, sw, t, n);
  for (const [kind, x, w] of VG_MIDS) {
    const s = VG_MSIGNS[kind];
    if (!s || !vis(x - 30, w + 60)) continue;
    const on = hash(Math.floor(t * 7) + x * 0.37) > 0.025;
    const [pw, pt] = VG_MPAD[kind];
    vgStamp(c, 'ms' + kind, x + s[0], g - s[1], s[2] + pw * 2, s[3] + pt + 8, pw, pt, vgMidSign, kind, x);
    if (!on) { c.fillStyle = 'rgba(10,6,24,0.45)'; c.fillRect(x + s[0], g - s[1], s[2], s[3]); }
  }
  vgChase(c, bg.midBulbs, Math.floor(t * 7), 0.25 + 0.3 * n);
  c.restore();
}
// Palm trees seen against the lights (made once into one Path2D: thin curved trunks, drooping fronds).
function vgPalmPath(P, x, base, h, lean) {
  const tx = x + lean * h, ty = base - h;
  P.moveTo(x - 2.4, base); P.quadraticCurveTo(x + lean * h * 0.3 - 2, base - h * 0.55, tx - 1.2, ty); P.lineTo(tx + 1.2, ty); P.quadraticCurveTo(x + lean * h * 0.3 + 2, base - h * 0.55, x + 2.4, base); P.closePath();
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.55, len = h * (0.36 + (i % 2) * 0.08), ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * 0.45 + h * 0.16;
    P.moveTo(tx, ty); P.quadraticCurveTo(tx + Math.cos(a) * len * 0.6, ty + Math.sin(a) * len * 0.5 - h * 0.08, ex, ey);
    P.quadraticCurveTo(tx + Math.cos(a) * len * 0.45, ty + Math.sin(a) * len * 0.25, tx, ty + 3); P.closePath();
  }
}

// ---- Close by (world space) -----------------------------------------------------------------------------------------
// The show palace behind the keep (stamped): a plum art-deco block with gold trim, a stepped tower, the tall blade sign
// SHOW, the marquee (TONIGHT: THE GREAT ZOMBINI) and, on the roof, a giant top hat with a bunny peeking out and a magic wand.
function vgHallArt(c) {
  const g = GROUND, [a, b, h] = VG_HALL, top = g - h;
  c.fillStyle = '#4a2462'; c.fillRect(a, top, b - a, h);
  c.fillStyle = '#5e3080'; for (let x = a + 10; x < b - 10; x += 34) c.fillRect(x, top + 10, 8, h - 10);
  c.fillStyle = '#e0b040'; c.fillRect(a, top, b - a, 4); c.fillRect(a, top + 8, b - a, 2);
  c.beginPath(); for (let x = a; x < b; x += 14) { c.moveTo(x, top); c.lineTo(x + 7, top - 7); c.lineTo(x + 14, top); } c.fill();   // a zig-zag along the top
  c.fillStyle = '#ffd98a'; for (const wx of [-24, 86]) for (let y = top + 30; y < g - 130; y += 34) { c.beginPath(); c.arc(wx, y, 7, 0, Math.PI * 2); c.fill(); }   // round windows on the left
  // the entrance on the left: gold doors under a little canopy
  fillRR(c, -36, g - 112, 146, 20, 3, '#2a1438'); c.fillStyle = '#e0b040'; c.fillRect(-36, g - 92, 146, 3);
  vgNeonText(c, 'SHOW TONIGHT', 37, g - 102, 9, '#fff0c0', '255,200,80');
  for (let k = 0; k < 3; k++) { const dx = -22 + k * 40; fillRR(c, dx, g - 86, 34, 72, 3, '#e0b040'); c.fillStyle = '#3a1a14'; c.fillRect(dx + 3, g - 83, 13, 69); c.fillRect(dx + 18, g - 83, 13, 69); c.fillStyle = '#ffd98a'; c.fillRect(dx + 5, g - 80, 9, 24); c.fillRect(dx + 20, g - 80, 9, 24); }
  // the blade sign
  const bx = 22, bw = 42, by = top - 30, bh = 176;
  c.fillStyle = '#3a3448'; c.fillRect(bx + bw, by + 40, 10, 4); c.fillRect(bx + bw, by + bh - 30, 10, 4);
  fillRR(c, bx, by, bw, bh, 6, '#e0b040'); fillRR(c, bx + 4, by + 4, bw - 8, bh - 8, 4, '#b81a3a');
  ['S', 'H', 'O', 'W'].forEach((ch, i) => vgNeonText(c, ch, bx + bw / 2, by + 26 + i * 41, 28, '#fff2d8', '255,214,90'));
  // the marquee on the roof (above the keep's flag)
  const [mx, my, mw, mh] = VG_MARQ;
  c.fillStyle = '#3a3448'; c.fillRect(mx + 30, my + mh, 6, top - my - mh); c.fillRect(mx + mw - 36, my + mh, 6, top - my - mh);
  fillRR(c, mx - 6, my - 6, mw + 12, mh + 12, 6, '#e0b040'); fillRR(c, mx, my, mw, mh, 4, '#140c2a');
  vgNeonText(c, 'TONIGHT:', mx + mw / 2, my + 17, 12, '#fff2b0', '255,210,60');
  vgNeonText(c, 'THE GREAT ZOMBINI', mx + mw / 2, my + 46, 17, '#ffe0f6', '255,84,190');
  c.fillStyle = '#ffd23f'; c.beginPath(); nsStarPath(c, mx + 22, my + 17, 8, 3.2); nsStarPath(c, mx + mw - 22, my + 17, 8, 3.2); c.fill();
  // the top hat on the marquee: a bunny peeking out, a wand with a star
  const hx = mx + mw / 2, hy = my - 7;
  c.save(); c.translate(hx, hy); c.rotate(-0.08);
  c.fillStyle = '#f2eef6'; c.beginPath(); c.ellipse(-9, -64, 5, 15, -0.2, 0, Math.PI * 2); c.ellipse(9, -64, 5, 15, 0.25, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#ffb0c8'; c.beginPath(); c.ellipse(-9, -63, 2.2, 10, -0.2, 0, Math.PI * 2); c.ellipse(9, -63, 2.2, 10, 0.25, 0, Math.PI * 2); c.fill();
  circle(c, 0, -48, 13, '#f2eef6'); circle(c, -5, -50, 2, '#2a1a2a'); circle(c, 5, -50, 2, '#2a1a2a'); circle(c, 0, -45, 2, '#ff8ab0');
  fillRR(c, -30, -44, 60, 42, 4, '#16101e'); c.fillStyle = '#2a2236'; c.fillRect(-26, -42, 8, 38);
  c.fillStyle = '#c8203a'; c.fillRect(-30, -15, 60, 8);
  fillRR(c, -46, -5, 92, 8, 4, '#16101e');
  c.restore();
  c.save(); c.translate(hx + 50, hy - 4); c.rotate(0.5);
  fillRR(c, -2.5, -44, 5, 48, 2, '#16101e'); c.fillStyle = '#f2f2f2'; c.fillRect(-2.5, -44, 5, 8);
  c.fillStyle = '#ffd23f'; c.beginPath(); nsStarPath(c, 0, -50, 8, 3.2); c.fill();
  c.restore();
}
function vgHallBulbs() {   // the blade sign's, the marquee's and the canopy's bulbs (made once, world)
  const g = GROUND, h = VG_HALL[2], top = g - h, pts = [];
  vgBulbsRound(pts, 24, top - 28, 38, 172, 8);
  vgBulbsRound(pts, VG_MARQ[0] - 3, VG_MARQ[1] - 3, VG_MARQ[2] + 6, VG_MARQ[3] + 6, 8);
  for (let x = -32; x < 108; x += 8) pts.push([x, g - 90.5]);
  return vgBulbPaths(pts, 3.2);
}
let VG_HALLB = null;
function vgHallLights(c, t, n) {
  const g = GROUND, top = g - VG_HALL[2];
  c.save(); c.globalCompositeOperation = 'lighter';
  vgGlow(c, VG_MARQ[0] + VG_MARQ[2] / 2, VG_MARQ[1] + VG_MARQ[3] / 2, 180, 70, (0.12 + 0.3 * n) * (hash(Math.floor(t * 8)) > 0.03 ? 1 : 0.5), '255,84,190');
  vgGlow(c, 37, g - 70, 90, 40, 0.1 + 0.2 * n, '255,200,120');
  c.restore();
  if (!VG_HALLB) VG_HALLB = vgHallBulbs();
  vgChase(c, VG_HALLB, Math.floor(t * 8), 0.35 + 0.4 * n);
}
// A palm tree (stamped; x = its foot): a ringed trunk curving up, drooping fronds in two greens, coconuts.
function vgPalmArt(c, x, h, lean) {
  const base = vgPalmFoot(x), tx = x + lean * h, ty = base - h;
  c.strokeStyle = '#5e4630'; c.lineWidth = h * 0.055; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x + lean * h * 0.25, base - h * 0.5, tx, ty); c.stroke();
  c.strokeStyle = 'rgba(40,24,10,0.4)'; c.lineWidth = 1.4; c.beginPath();
  for (let u = 0.06; u < 0.95; u += 0.07) { const px = x + lean * h * (0.5 * u + 0.5 * u * u) , py = base - h * u; c.moveTo(px - h * 0.028, py); c.lineTo(px + h * 0.028, py - 2.5); }
  c.stroke(); c.lineCap = 'butt';
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * 0.42, len = h * (0.34 + (i % 2) * 0.09);
    c.fillStyle = i % 2 ? '#24704a' : '#1a5a3c'; c.beginPath(); c.moveTo(tx, ty);
    c.quadraticCurveTo(tx + Math.cos(a) * len * 0.6, ty + Math.sin(a) * len * 0.4 - h * 0.07, tx + Math.cos(a) * len, ty + Math.sin(a) * len * 0.45 + h * 0.16);
    c.quadraticCurveTo(tx + Math.cos(a) * len * 0.5, ty + Math.sin(a) * len * 0.2, tx, ty + 4); c.fill();
  }
  for (const [cx, cy] of [[-4, 5], [4, 6], [0, 9]]) circle(c, tx + cx, ty + cy, 3.6, '#6a4a2a');
}
const vgPalmFoot = x => GROUND - (x < VG_WALK ? 12 : 22);   // (on the plaza in the fort, in the sand out on the field)
function vgPalm(c, [x, h, lean], i, n) {
  const base = vgPalmFoot(x);
  vgPalmArt(c, x, h, lean);
  if (n > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; vgGlow(c, x + lean * h * 0.12, base - h * 0.16, 22, h * 0.24, 0.3 * n, i % 2 ? '255,90,200' : '90,220,255'); c.restore(); }   // a coloured light at its foot
}
// The smashed stretch limo (stamped; x = its middle): white, long, its front crumpled, a flat tyre, JUST MARRIED on the
// back window, tin cans tied on behind and a heart-shaped balloon.
function vgLimoArt(c, x) {
  const y = GROUND - 12;
  c.fillStyle = 'rgba(10,8,20,0.3)'; c.beginPath(); c.ellipse(x, y + 2, 124, 5, 0, 0, Math.PI * 2); c.fill();
  c.save(); c.translate(x, y); c.rotate(-0.025);
  c.fillStyle = '#eceaf2'; c.beginPath();
  c.moveTo(-122, -10); c.lineTo(-118, -24); c.lineTo(-96, -26); c.lineTo(-90, -40); c.lineTo(84, -40); c.lineTo(96, -26); c.lineTo(118, -24); c.lineTo(122, -10); c.closePath(); c.fill();
  c.fillStyle = '#c8c6d4'; c.fillRect(-122, -14, 244, 5);
  c.fillStyle = '#d8d6e2'; c.beginPath(); c.moveTo(-122, -10); c.lineTo(-114, -20); c.lineTo(-106, -16); c.lineTo(-100, -26); c.lineTo(-96, -26); c.lineTo(-118, -24); c.closePath(); c.fill();   // the crumpled hood
  c.fillStyle = '#1e2030'; c.beginPath(); c.moveTo(-86, -28); c.lineTo(-81, -37); c.lineTo(80, -37); c.lineTo(86, -28); c.closePath(); c.fill();
  c.fillStyle = '#eceaf2'; for (let k = -60; k <= 60; k += 30) c.fillRect(k - 1.5, -37, 3, 9);
  c.strokeStyle = 'rgba(230,240,255,0.7)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-74, -34); c.lineTo(-68, -30); c.moveTo(-74, -34); c.lineTo(-78, -30); c.stroke();
  c.fillStyle = '#9aa0ae'; c.fillRect(-120, -20, 240, 1.4);
  text(c, 'JUST MARRIED', 52, -19.5, { size: 7, color: '#e83a8a' });
  c.fillStyle = '#ffe9a0'; c.fillRect(-123, -22, 4, 4); c.fillStyle = '#c83a2a'; c.fillRect(119, -22, 4, 5);
  for (const [wx, flat] of [[-84, 1], [-50, 0], [60, 0], [92, 0]]) {
    c.fillStyle = '#141418'; c.beginPath(); if (flat) c.ellipse(wx, -6, 12, 7, 0, 0, Math.PI * 2); else c.arc(wx, -8, 10, 0, Math.PI * 2); c.fill();
    circle(c, wx, flat ? -7 : -8, 4.5, '#b8bcc8');
  }
  c.restore();
  c.strokeStyle = 'rgba(230,230,240,0.7)'; c.lineWidth = 0.8; c.beginPath();
  for (const [dx, dy] of [[150, -4], [162, -2], [140, -1]]) { c.moveTo(x + 120, y - 14); c.quadraticCurveTo(x + dx - 8, y - 2, x + dx, y + dy - 4); }
  c.moveTo(x + 104, y - 38); c.quadraticCurveTo(x + 112, y - 60, x + 106, y - 76); c.stroke();
  c.fillStyle = '#c8ccd4'; for (const [dx, dy] of [[150, -4], [162, -2], [140, -1]]) { c.fillRect(x + dx - 3, y + dy - 6, 6, 7); }
  c.fillStyle = '#ff4a8a'; c.beginPath(); heartPath(c, x + 106, y - 92, 16); c.fill();
}
// The ground. In the fort: a hedge in a planter along the back, the plaza (pink stone, gold stars set in it), its curb.
function vgPlanter(c, a, b) {
  const g = GROUND;
  c.fillStyle = '#6a4a6e'; c.fillRect(a, g - 30, b - a, 16);
  c.fillStyle = '#8a6a8e'; c.fillRect(a, g - 31, b - a, 3);
  c.fillStyle = '#2a5a3e'; c.beginPath(); for (let x = Math.floor(a / 11) * 11; x < b; x += 11) { const r = 6 + hash(x * 0.21) * 3; c.moveTo(x + r, g - 31); c.arc(x, g - 31, r, Math.PI, 0); } c.fill();
  c.fillStyle = '#3c7450'; c.beginPath(); for (let x = Math.floor(a / 11) * 11; x < b; x += 11) { c.rect(x - 3, g - 36 - hash(x * 0.21) * 3, 4, 2); } c.fill();
  c.fillStyle = '#ff8ac8'; c.beginPath(); for (let x = Math.floor(a / 23) * 23; x < b; x += 23) { const k = hash(x * 0.53); if (k < 0.6) c.rect(x + k * 9, g - 34 + k * 4, 2.4, 2.4); } c.fill();
  c.fillStyle = '#ffe27a'; c.beginPath(); for (let x = Math.floor(a / 29) * 29; x < b; x += 29) { const k = hash(x * 0.77); if (k < 0.5) c.rect(x + k * 11, g - 33 + k * 3, 2.2, 2.2); } c.fill();
}
function vgPlaza(c, a, b) {
  const g = GROUND;
  c.fillStyle = '#a8889e'; c.fillRect(a, g - 14, b - a, 14);
  c.fillStyle = '#c0a2b6'; c.fillRect(a, g - 14, b - a, 2);
  c.strokeStyle = '#8e7086'; c.lineWidth = 1; c.beginPath();
  for (let sx = Math.floor(a / 48) * 48; sx < b; sx += 48) { c.moveTo(sx + 5, g - 14); c.lineTo(sx, g); }
  c.moveTo(a, g - 7); c.lineTo(b, g - 7); c.stroke();
  c.fillStyle = '#ecc85a'; c.beginPath(); for (let sx = Math.floor(a / 192) * 192 + 96; sx < b + 10; sx += 192) nsStarPath(c, sx, g - 7, 5, 2); c.fill();   // (nsStarPath: js/fortart.js)
  c.fillStyle = '#d6c8d8'; c.fillRect(a, g, b - a, 7); c.fillStyle = '#eee2ee'; c.fillRect(a, g, b - a, 1.6);
  c.fillStyle = '#b4a6b8'; c.beginPath(); for (let sx = Math.floor(a / 70) * 70; sx < b; sx += 70) c.rect(sx, g + 1.6, 1.2, 5.4); c.fill();
}
// Out on the field: sand banked up behind the Strip (scrub, stones), its far kerb, the asphalt (sand blowing across it more
// and more towards the desert end).
function vgStrip(c, a, b) {
  const g = GROUND;
  c.fillStyle = '#b48a64'; c.beginPath(); c.moveTo(a, g - 14);
  for (let x = Math.floor(a / 30) * 30; x <= b + 30; x += 30) c.lineTo(x, g - 27 - hash(x * 0.013) * 7);
  c.lineTo(b + 30, g - 14); c.closePath(); c.fill();
  c.fillStyle = '#5a5a34'; c.beginPath();
  for (let x = Math.floor(a / 53) * 53; x < b; x += 53) { const k = hash(x * 0.41); if (k > 0.55) continue; const bx = x + k * 30; c.moveTo(bx + 6, g - 21); c.arc(bx, g - 21, 6, Math.PI, 0); c.moveTo(bx + 11, g - 20); c.arc(bx + 6, g - 20, 5, Math.PI, 0); }
  c.fill();
  c.fillStyle = '#8a7a6a'; c.beginPath(); for (let x = Math.floor(a / 41) * 41; x < b; x += 41) { const k = hash(x * 0.67); if (k < 0.4) c.ellipse(x + k * 20, g - 19, 3 + k * 4, 2 + k * 2, 0, 0, Math.PI * 2); } c.fill();
  c.fillStyle = '#5e586c'; c.fillRect(a, g - 19, b - a, 5);
  c.fillStyle = '#7a7488'; c.fillRect(a, g - 19, b - a, 1.4);
  c.fillStyle = '#3a3648'; c.fillRect(a, g - 14, b - a, 14);
  c.fillStyle = '#a8845e'; c.beginPath();
  for (let x = Math.floor(a / 64) * 64; x < b; x += 64) { const k = hash(x * 0.29), p = clamp((x - 1500) / 900, 0.15, 0.9); if (k < p) c.ellipse(x + k * 40, g - 12 + k * 8, 14 + k * 30, 1.6 + k * 2, 0, 0, Math.PI * 2); }
  c.fill();
}
// The Strip in front of everything (below GROUND): asphalt, a dashed lane line, a double yellow one, the giant signs' neon
// and the show palace's lights reflected in it at night.
function vgRoad(c, a, b, bot, n, t) {
  const g = GROUND;
  c.fillStyle = '#262338'; c.fillRect(a, g, b - a, bot - g);
  c.fillStyle = '#2e2b42'; c.fillRect(a, g + 7, b - a, 3);
  c.fillStyle = '#d6d4e4'; c.globalAlpha = 0.5; c.beginPath(); for (let dx = Math.floor(a / 100) * 100; dx < b; dx += 100) c.rect(dx, g + 34, 50, 3); c.fill(); c.globalAlpha = 1;
  c.fillStyle = '#e8c030'; c.globalAlpha = 0.7; c.fillRect(a, g + 58, b - a, 2); c.fillRect(a, g + 62, b - a, 2); c.globalAlpha = 1;
  if (n < 0.05) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  if (a < VG_HALL[1]) vgGlow(c, 180, g + 30, 200, 26, 0.2 * n, '255,84,190');
  if (G.signs) for (const s of G.signs) if (s.fall < 0 && s.x > a - 140 && s.x < b + 140) vgGlow(c, s.x, g + 28, 90, 22, 0.24 * n * (0.85 + 0.15 * Math.sin(t * 7 + s.x)), VG_SIGNRGB[s.kind] || '255,200,120');
  c.restore();
}

THEMES.vegas = {
  fog: [255, 120, 210, 0.05],
  bg(bg, L, r) {
    bg.stars = Array.from({ length: 80 }, () => ({ x: r() * (W + 40), y: r() * 300, s: 0.6 + r() * 1.3 }));
    bg.hills = [vgRange(r, W + VG_SKYPAR * L.worldW + 120, GROUND - 90, 92, 12), vgRange(r, W + VG_SKYPAR * L.worldW + 120, GROUND - 58, 64, 10)];
    const lm = VG_LM;
    bg.far = vgRow(r, -60, W + VG_FAR * L.worldW + 120, [[lm.needle - 30, lm.needle + 30, 30, 60], [lm.coaster - 30, lm.coaster + 240, 30, 80], [lm.castle - 90, lm.castle + 90, 40, 80], [lm.pyramid - 130, lm.pyramid + 130, 26, 60], [lm.wheel - 110, lm.wheel + 110, 50, 100]]);
    bg.track = vgTrack(lm.coaster);
    bg.midBulbs = vgMidBulbs();
    bg.palms = new Path2D();
    for (let x = 40 + r() * 60; x < W + VG_NEAR * L.worldW + 80; x += 240 + r() * 200) vgPalmPath(bg.palms, x, GROUND - 26, 64 + r() * 50, (r() - 0.5) * 0.3);
    bg.flyers = Array.from({ length: 4 }, (_, i) => ({ p: r() * 30, v: 34 + r() * 40, y: r() * 6, c: ['#ff8ad0', '#ffe27a', '#8ae8ff', '#ffffff'][i] }));
  },
  backdrop(c, L, camX, bg) {
    const g = GROUND, t = G.t, n = G.night || 0, P = VG_PAL;
    vgGrads(c, n);
    vgSky(c, L, bg, camX, n);   // the sky, the big moon and the mountains (one picture)
    c.fillStyle = '#fff';   // stars: all of them at night, only the high ones at dusk (three groups twinkling; none on the moon)
    const sy = n > 0.5 ? 262 : Math.min(262, 120 + 560 * n), mx = VG_MOON[0] - camX * VG_SKYPAR, my = VG_MOON[1];
    for (let k = 0; k < 3; k++) {
      c.globalAlpha = (0.25 + 0.75 * n) * (0.35 + 0.65 * Math.sin(t * (1.1 + k * 0.3) + k * 2) ** 2); c.beginPath();
      for (let i = k; i < bg.stars.length; i += 3) { const s = bg.stars[i]; if (s.y < sy && Math.abs(s.x - mx) + Math.abs(s.y - my) > 60) c.rect(s.x, s.y, s.s, s.s); }
      c.fill();
    }
    c.globalAlpha = 1;
    // Far away: the hotel towers, then the landmarks in front of them.
    const off = camX * VG_FAR, lm = VG_LM;
    vgTowers(c, bg.far, off, n);
    c.save(); c.translate(-off, 0);
    vgNeedle(c, lm.needle, t, n);
    vgCoaster(c, lm.coaster, bg.track, t, n);
    if (n < 0.98) vgStamp(c, 'castle0', lm.castle, g - 40, 160, 194, 80, 194, vgCastleArt, lm.castle, false);
    if (n > 0.02) { c.globalAlpha = n; vgStamp(c, 'castle1', lm.castle, g - 40, 160, 194, 80, 194, vgCastleArt, lm.castle, true); c.globalAlpha = 1; }
    vgPyramid(c, lm.pyramid, t, n);
    vgWheel(c, lm.wheel, t, n);
    c.restore();
    // Nearer: the show palaces, the lake and its fountains, the stage; palm trees in front.
    vgMid(c, bg, camX * VG_MID, t, n);
    c.save(); c.translate(-camX * VG_NEAR, 0); c.fillStyle = P.near; c.fill(bg.palms); c.restore();
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const g = GROUND, t = G.t, n = G.night || 0, bot = Math.max(H, VY1) + 20;
    // Behind the keep: the show palace (its bulbs chasing round the blade sign, the marquee and the canopy).
    const [ha, hb, hh] = VG_HALL;
    if (x0 < hb + 60) { vgStamp(c, 'hall', ha, g, hb - ha + 60, hh + 210, 20, hh + 204, vgHallArt); vgHallLights(c, t, n); }
    // Palm trees (with coloured lights at their feet at night) and, past the last giant sign, the smashed limo.
    VG_PALMS.forEach((p, i) => { if (vis(p[0], 130)) vgPalm(c, p, i, n); });
    if (vis(VG_LIMO, 180)) vgStamp(c, 'limo', VG_LIMO, g, 300, 130, 130, 120, vgLimoArt, VG_LIMO);
    // The ground: the Strip in front of everything, the plaza in the fort, the field's sand and asphalt.
    vgRoad(c, x0, x1, bot, n, t);
    const wb = Math.min(x1, VG_WALK);
    if (wb > x0) { if (wb > hb) vgPlanter(c, Math.max(x0, hb), wb); vgPlaza(c, x0, wb); }
    const fa = Math.max(x0, VG_WALK);
    if (x1 > fa) vgStrip(c, fa, x1);
    if (vis(VG_WALK, 20)) { c.fillStyle = '#eee2ee'; c.fillRect(VG_WALK - 3, g - 14, 4, 21); c.fillStyle = '#c0a2b6'; c.fillRect(VG_WALK - 3, g - 14, 4, 2); }   // the plaza's end
  },
  front(c, L, camX) {   // show flyers tumbling down the Strip
    const t = G.t, g = GROUND, bg = bgData(L), span = VW + 200;
    for (const p of bg.flyers) {
      const x = camX + vgWrap(p.p * 97 - t * p.v - camX * 0.2, span) - 100, ph = t * 3 + p.p, y = g - 6 - p.y - Math.abs(Math.sin(ph)) * 22;
      c.save(); c.translate(x, y); c.rotate(Math.sin(ph * 0.7) * 1.2); c.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(ph)));
      c.fillStyle = p.c; c.fillRect(-6, -8, 12, 16); c.fillStyle = 'rgba(40,20,60,0.6)'; c.fillRect(-4, -6, 8, 2); c.fillRect(-4, -2, 8, 5); c.fillRect(-4, 4, 6, 1.4);
      c.restore();
    }
  },
};
