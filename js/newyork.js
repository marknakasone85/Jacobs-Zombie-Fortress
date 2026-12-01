'use strict';
// NEW YORK CITY (v0.21, fort 12): the biggest city of all, at night. The fort stands on a wide sidewalk at the end of a
// street; out on the field the zombies come down the street along the old subway tracks (js/subway.js; the tracks, the
// station, the tunnel, the signal lever and the express train are drawn in js/fortart.js). It hooks into THEMES like
// js/capital.js.
//   backdrop  the night sky (a purple dusk in the day): a few stars, the moon, two searchlights sweeping. Three layers of
//             skyscrapers (far away, in the middle, near rooftops) with lit windows (each layer is made once into Path2D shapes,
//             so a layer's thousand windows cost one fill), water towers, antennas with blinking red lights, fire escapes and
//             glowing rooftop signs; a made-up stepped tower with a lit crown, a slim tower with a needle, and a big
//             suspension bridge with strings of lights on its cables. The city glows low in the sky.
//   back      behind the keep an old brick apartment building (fire escapes, a water tower on the roof, a pizza shop with a
//             neon sign, an old painted ad); an iron railing along the fort's sidewalk, a fire hydrant and a newspaper box.
//             Out on the field: the asphalt street, street lamps, giant glowing billboards with silly made-up ads (a giant
//             pizza slice, a hot dog, BRAIN FLAKES cereal), smashed cars and a hot dog cart. In front of it all the road:
//             lane lines, a crosswalk, manholes. Nothing tall in the fort (x 420 to 1320), so walls, towers and traps read
//             clearly.
//   front     steam rising from the manholes and old newspapers blowing down the street (worked out from the clock: nothing
//             to keep or send).

const NY_WALK = 1160;                    // the fort's sidewalk ends here (just past the outer wall); the street after it
const NY_FAR = 0.02, NY_MID = 0.07, NY_NEAR = 0.13;   // parallax of the three skyline layers
const NY_BRIDGE = [700, 0.04];           // the suspension bridge: its middle x (backdrop pixels), parallax
const NY_LAMPS = [70, 1540, 1925];       // street lamps (world x)
const NY_BOARDS = [[1680, 0, 150], [2015, 1, 150], [2560, 2, 236]];   // billboards: [middle x, which ad, how high its bottom is]
const NY_CARS = [[1625, 0], [2150, 1]];  // smashed cars: [middle x, which]
const NY_CART = 1990, NY_HYDRANT = 505, NY_NEWS = 715;
const NY_HOLES = [612, 1432, 1990, 2505];   // manholes in the road (steam rises from the ones on the field)
const NY_ZEBRA = [560, 780];             // the crosswalk in front of the fort
const NY_TEN = [-34, 330, 300];          // the old apartment building behind the keep: left, right, height
const NY_SKY = [[0, [38, 40, 98], [6, 8, 26]], [0.4, [72, 62, 142], [16, 16, 48]], [0.62, [150, 92, 160], [40, 28, 76]],
  [0.8, [238, 132, 132], [84, 46, 96]], [1, [255, 178, 126], [132, 66, 104]]];   // the sky: [where, dusk (the day), night] (the city's glow low down)
const NY_PALS = {   // [dusk, night]
  far: [[112, 98, 166], [40, 38, 84]], farLit: [[140, 120, 186], [56, 52, 104]],
  bridge: [[88, 76, 136], [34, 34, 72]],
  mid: [[70, 58, 120], [24, 24, 56]], midLit: [[92, 76, 140], [36, 36, 72]],
  near: [[46, 38, 84], [14, 14, 34]], nearLit: [[64, 52, 106], [26, 26, 52]],
  esc: [[30, 24, 56], [8, 8, 20]],
};
const NY_PAL = {};
// Lit windows in each layer (far, middle, near): [cell w, cell h, window w, window h, how many lit]. CUT = how far above the
// ground each layer's buildings stop (the nearer layers hide their feet, so they aren't painted for nothing).
const NY_WIN = [[6, 8, 1.8, 2.6, 0.2], [9, 12, 2.8, 3.8, 0.26], [12, 15, 3.8, 5.2, 0.3]], NY_CUT = [36, 30, 0];
const NY_SPR = {};
let NY_GC = null, NY_GN = -1, NY_SKYG = null, NY_DECOW = null;
const nyMix = (a, b, k) => `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
const nyWrap = (v, span) => ((v % span) + span) % span;
const nyFrac = v => v - Math.floor(v);
const NY_GL = {};
let NY_GLC = null;
function nyGlow(c, x, y, r, a, rgb) {   // a soft round light in any colour (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  if (NY_GLC !== c) { NY_GLC = c; for (const k in NY_GL) delete NY_GL[k]; }
  let gr = NY_GL[rgb];
  if (!gr) { gr = NY_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(r, r); c.globalAlpha = a; c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}

function nyGrads(c, n) {   // the sky and the far colours: made again only when the canvas or the dark changes (21 steps)
  const k = Math.round(clamp(n, 0, 1) * 20);
  if (NY_GC === c && NY_GN === k) return;
  NY_GC = c; NY_GN = k;
  NY_SKYG = c.createLinearGradient(0, 0, 0, GROUND);
  for (const [at, d, nt] of NY_SKY) NY_SKYG.addColorStop(at, nyMix(d, nt, k / 20));
  for (const key in NY_PALS) NY_PAL[key] = nyMix(NY_PALS[key][0], NY_PALS[key][1], k / 20);
}
// A picture that never changes, drawn once at twice the size into a little canvas and stamped from there (like cpStamp in
// js/capital.js): the picture called key covers the world box (x - ox, y - oy, w, h); draw(g, a, b, d, e) draws it there.
// (Pictures with writing on them wait until the game's font has loaded: until then they're drawn straight.)
const nyFontOK = () => !document.fonts || !document.fonts.check || document.fonts.check('12px ' + FONT);
function nyStamp(c, key, x, y, w, h, ox, oy, draw, a, b, d, e) {
  let cv = NY_SPR[key];
  if (!cv) {
    if (!nyFontOK()) { draw(c, a, b, d, e); return; }
    cv = NY_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, a, b, d, e);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}

// ---- Far away (screen space) ----------------------------------------------------------------------------------------
// A row of buildings for one layer (made once in bg): x, width, height, what's on top (cap: 0 flat, 1 antenna, 2 setbacks,
// 3 water tower), where (cx) and how tall (ch) that is, fire escapes (esc), and the box its windows fill (on the layer's grid).
function nyRow(r, x0, x1, wMin, wMax, hMin, hMax, cw, ch, caps, low) {
  const out = [];
  for (let x = x0; x < x1;) {
    const w = Math.round((wMin + r() * (wMax - wMin)) / cw) * cw, lo = low && x > low[0] && x < low[1];
    const h = Math.round((lo ? low[2] + r() * (low[3] - low[2]) : hMin + r() * (hMax - hMin)) / ch) * ch + 3;
    const k = r(), cap = k < caps[0] ? 1 : k < caps[1] ? 2 : k < caps[2] ? 3 : 0;
    const wx0 = Math.ceil((x + 3) / cw) * cw, wx1 = Math.floor((x + w - 3) / cw) * cw;
    const wy0 = Math.ceil((GROUND - h + 5) / ch) * ch, wy1 = Math.floor((GROUND - 2) / ch) * ch;
    out.push({ x, w, h, cap, cx: x + Math.round(w * (0.2 + r() * 0.5)), ch: 10 + r() * 22, esc: r() < 0.45, win: [wx0, wy0, wx1 - wx0, wy1 - wy0] });
    x += w + Math.round(r() * 3 - 1) * cw;
  }
  return out;
}
// A layer's shapes, made once (Path2D, in the layer's own x): the buildings and what's on top of them, a lighter edge on
// their right (the city's glow), the lit windows (warm and a few cool office ones; some floors nearly all lit), fire escapes
// (iron balconies zig-zagging down a front, joined by ladders) and the antennas' red lights.
function nyShapes(row, k) {
  if (row.P) return row.P;
  const g = GROUND, [cw, ch, ww, wh, p] = NY_WIN[k], cut = NY_CUT[k], foot = g - cut, r = seeded(4242 + k * 77);
  const P = row.P = { body: new Path2D(), rim: new Path2D(), warm: new Path2D(), cool: new Path2D(), esc: new Path2D(), ant: new Path2D() };
  for (const b of row) {
    const top = g - b.h, B = P.body;
    B.rect(b.x, top, b.w, foot - top + 2);
    if (b.cap === 1) { B.rect(b.cx - 1, top - b.ch - 6, 2, b.ch + 6); B.rect(b.cx - 3, top - 5, 6, 5); P.ant.rect(b.cx - 1.3, top - b.ch - 8, 2.6, 2.6); }   // an antenna
    else if (b.cap === 2) { const sw = b.w * 0.6; B.rect(b.x + (b.w - sw) / 2, top - 12, sw, 12); B.rect(b.x + (b.w - sw * 0.5) / 2, top - 20, sw * 0.5, 8); }   // setbacks
    else if (b.cap === 3) {   // a water tower: legs, a wooden tank, a pointed roof
      const tx = b.cx, tw = 7 + b.w * 0.06, th = tw * 1.1;
      B.rect(tx - tw * 0.45, top - 7, 1.4, 7); B.rect(tx + tw * 0.45 - 1.4, top - 7, 1.4, 7); B.rect(tx - tw * 0.5, top - 5, tw, 1.2);
      B.rect(tx - tw / 2, top - 7 - th, tw, th);
      B.moveTo(tx - tw / 2 - 1, top - 7 - th); B.lineTo(tx, top - 13 - th * 1.35); B.lineTo(tx + tw / 2 + 1, top - 7 - th); B.closePath();
    }
    P.rim.rect(b.x + b.w - 3, top, 3, foot - top); P.rim.rect(b.x, top, b.w, 1.4);
    const [wx0, wy0, wW, wH] = b.win;
    for (let wy = wy0; wy + ch <= wy0 + wH && wy + ch <= foot - (k === 2 ? 14 : 0); wy += ch) {
      const rp = p * (r() < 0.22 ? 2.6 : 0.75);
      for (let wx = wx0; wx + cw <= wx0 + wW; wx += cw) { const q = r(); if (q < rp) (q < rp * 0.2 ? P.cool : P.warm).rect(wx + (cw - ww) / 2, wy + (ch - wh) / 2, ww, wh); }
    }
    if (b.esc && b.h >= 50) {
      const ex = b.x + 6, ew = Math.min(30, b.w * 0.4), E = P.esc;
      for (let y = top + 16, s = 0; y < g - 14; y += 15, s++) {
        E.moveTo(ex, y); E.lineTo(ex + ew, y); E.moveTo(ex, y - 5); E.lineTo(ex + ew, y - 5);
        if (y + 15 < g - 14) { if (s % 2) { E.moveTo(ex + 3, y); E.lineTo(ex + ew * 0.55, y + 15); } else { E.moveTo(ex + ew - 3, y); E.lineTo(ex + ew * 0.45, y + 15); } }
      }
    }
  }
  return P;
}
// One layer (k: 0 far, 1 middle, 2 near), off = how far it has scrolled. a = how bright the windows are.
function nyLayer(c, row, k, off, col, lit, a, t, n) {
  const P = nyShapes(row, k);
  c.save(); c.translate(-off, 0);
  c.fillStyle = col; c.fill(P.body);
  c.fillStyle = lit; c.fill(P.rim);
  c.globalAlpha = a; c.fillStyle = '#ffd98a'; c.fill(P.warm); c.fillStyle = '#bfe4ff'; c.fill(P.cool); c.globalAlpha = 1;
  if (k === 2) { c.strokeStyle = NY_PAL.esc; c.lineWidth = 1.2; c.stroke(P.esc); }
  if (n > 0.05) { c.fillStyle = '#ff5040'; c.globalAlpha = n * (Math.sin(t * 2.3) > 0 ? 1 : 0.25); c.fill(P.ant); c.globalAlpha = 1; }   // the antennas' lights blink
  c.restore();
}
// The made-up stepped tower (X = its middle): setbacks, a crown of rings of pointed windows (lit at night) and a needle.
function nyDeco(c, X, off, t, n) {   // (X in the far layer's own x: it moves with it)
  const g = GROUND, P = NY_PAL, top = g - 236;
  c.save(); c.translate(-off, 0);
  c.fillStyle = P.far; c.beginPath();
  c.rect(X - 34, top, 68, 238 - NY_CUT[0]); c.rect(X - 26, top - 26, 52, 26); c.rect(X - 19, top - 46, 38, 20); c.rect(X - 13, top - 60, 26, 14);
  c.moveTo(X - 13, top - 60); c.quadraticCurveTo(X - 12, top - 92, X, top - 104); c.quadraticCurveTo(X + 12, top - 92, X + 13, top - 60);   // the crown
  c.rect(X - 1.2, top - 160, 2.4, 60);   // the needle
  c.fill();
  c.fillStyle = P.farLit; c.beginPath(); c.rect(X + 30, top, 4, 236 - NY_CUT[0]); c.rect(X + 22, top - 26, 4, 26); c.rect(X + 15, top - 46, 4, 20); c.fill();
  if (!NY_DECOW) {   // its windows (made once)
    const r = seeded(777); NY_DECOW = new Path2D();
    for (let y = Math.ceil((top + 6) / 8) * 8; y < g - NY_CUT[0] - 4; y += 8) { const rp = r() < 0.22 ? 0.5 : 0.15; for (let x = X - 30; x < X + 26; x += 6) if (r() < rp) NY_DECOW.rect(x + 2.1, y + 2.7, 1.8, 2.6); }
  }
  c.fillStyle = '#ffd98a'; c.globalAlpha = 0.22 + 0.6 * n; c.fill(NY_DECOW); c.globalAlpha = 1;
  c.fillStyle = '#ffe8b0'; c.globalAlpha = 0.35 + 0.65 * n; c.beginPath();   // the crown's pointed windows, ring above ring
  for (let k = 0; k < 4; k++) {
    const y = top - 62 - k * 9, hw = 11 - k * 2.4;
    for (let i = -2; i <= 2; i++) { const px = X + i * hw * 0.42; c.moveTo(px - 1.4, y); c.lineTo(px, y - 6); c.lineTo(px + 1.4, y); }
  }
  c.fill(); c.globalAlpha = 1;
  if (n > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; dmGlow(c, X, top - 74, 46, 0.3 * n, true); c.restore(); }   // (js/dam.js)
  circle(c, X, top - 161, 1.8, n > 0.05 && Math.sin(t * 2.6) > 0 ? '#ff5040' : '#7a3a3a');
  c.restore();
}
// The slim modern tower with a needle on top.
function nyNeedle(c, X, off, t, n) {
  const g = GROUND, P = NY_PAL, top = g - 300;
  c.save(); c.translate(-off, 0);
  c.fillStyle = P.far; c.beginPath(); c.moveTo(X - 23, g - NY_CUT[0]); c.lineTo(X - 23, top + 14); c.lineTo(X - 9, top); c.lineTo(X + 23, top); c.lineTo(X + 23, g - NY_CUT[0]); c.closePath();
  c.rect(X - 1, top - 70, 2, 70); c.rect(X - 5, top - 10, 10, 10); c.fill();
  c.fillStyle = P.farLit; c.fillRect(X + 19, top, 4, 300 - NY_CUT[0]);
  c.fillStyle = '#bfe4ff'; c.globalAlpha = 0.12 + 0.3 * n; c.beginPath(); for (let y = top + 8; y < g - NY_CUT[0]; y += 7) c.rect(X - 20, y, 38, 1.2); c.fill(); c.globalAlpha = 1;   // its glass floors
  circle(c, X, top - 71, 1.8, n > 0.05 && Math.sin(t * 2.6 + 1.5) > 0 ? '#ff5040' : '#7a3a3a');
  c.restore();
}
// The big suspension bridge (X = its middle): stone towers with two pointed arches, the main cables sagging between them
// and down to the ends, thin cables hanging down to the deck, a truss under it. Strings of lights at night.
const NY_BR = { deck: 118, top: 250, sag: 134, half: 145, endL: -330, endR: 430 };   // (heights above GROUND; x from the middle)
const nyCableY = (u, a, cy, b) => (1 - u) * (1 - u) * a + 2 * u * (1 - u) * cy + u * u * b;
function nyBridge(c, X, t, n) {
  const g = GROUND, B = NY_BR, P = NY_PAL, deck = g - B.deck, top = g - B.top, T1 = X - B.half, T2 = X + B.half;
  const AL = X + B.endL, AR = X + B.endR, cy = 2 * (g - B.sag) - top, cyL = (deck + top) / 2 + 22;
  if (AR < -20 || AL > W + 40) return;
  c.strokeStyle = P.bridge; c.lineWidth = 0.8; c.beginPath();   // the thin cables hanging down
  for (let x = AL + 9; x < AR; x += 9) {
    if (Math.abs(x - T1) < 9 || Math.abs(x - T2) < 9) continue;
    const y = x < T1 ? nyCableY((x - AL) / (T1 - AL), deck, cyL, top) : x < T2 ? nyCableY((x - T1) / (T2 - T1), top, cy, top) : nyCableY((x - T2) / (AR - T2), top, cyL, deck);
    c.moveTo(x, y); c.lineTo(x, deck);
  }
  c.stroke();
  c.lineWidth = 2.4; c.beginPath();   // the main cables
  c.moveTo(AL, deck); c.quadraticCurveTo((AL + T1) / 2, cyL, T1, top); c.quadraticCurveTo(X, cy, T2, top); c.quadraticCurveTo((T2 + AR) / 2, cyL, AR, deck);
  c.stroke();
  c.fillStyle = P.bridge; c.fillRect(AL - 10, deck - 2, AR - AL + 20, 7);   // the deck, and the truss under it
  c.lineWidth = 1; c.beginPath(); c.moveTo(AL, deck + 5); c.lineTo(AR, deck + 5); c.moveTo(AL, deck + 13); c.lineTo(AR, deck + 13);
  for (let x = AL; x < AR; x += 10) { c.moveTo(x, deck + 5); c.lineTo(x + 5, deck + 13); c.lineTo(x + 10, deck + 5); }
  c.stroke();
  for (const T of [T1, T2]) {   // the towers: two legs, crossbeams, two pointed arches (cut out: the sky shows through)
    c.fillStyle = P.bridge; c.beginPath();
    c.rect(T - 15, top - 10, 30, g - top + 10);
    for (const ax of [T - 9, T + 3]) { c.moveTo(ax, top + 62); c.lineTo(ax, top + 26); c.quadraticCurveTo(ax + 3, top + 14, ax + 3, top + 12); c.quadraticCurveTo(ax + 3, top + 14, ax + 6, top + 26); c.lineTo(ax + 6, top + 62); c.closePath(); }
    for (const ax of [T - 9, T + 3]) { c.moveTo(ax, deck - 8); c.lineTo(ax, top + 82); c.lineTo(ax + 6, top + 82); c.lineTo(ax + 6, deck - 8); c.closePath(); }
    c.fill('evenodd');
    c.fillStyle = P.farLit; c.fillRect(T + 11, top - 10, 4, g - top + 10); c.fillRect(T - 17, top - 13, 34, 4);
  }
  if (n > 0.04) {   // strings of lights along the cables and the deck, red lights on the towers
    c.fillStyle = '#fff2c4'; c.globalAlpha = 0.9 * n; c.beginPath();
    for (let x = AL + 4; x < AR; x += 8) {
      const y = x < T1 ? nyCableY((x - AL) / (T1 - AL), deck, cyL, top) : x < T2 ? nyCableY((x - T1) / (T2 - T1), top, cy, top) : nyCableY((x - T2) / (AR - T2), top, cyL, deck);
      if (x > -4 && x < W + 4) c.rect(x - 0.9, y - 0.9, 1.8, 1.8);
    }
    for (let x = AL; x < AR; x += 11) if (x > -4 && x < W + 4) c.rect(x - 0.8, deck - 3.6, 1.6, 1.6);
    c.fill(); c.globalAlpha = 1;
    c.fillStyle = Math.sin(t * 2) > 0 ? '#ff5040' : '#8a3030'; c.fillRect(T1 - 1.4, top - 14, 2.8, 2.8); c.fillRect(T2 - 1.4, top - 14, 2.8, 2.8);
  }
}
// Two glowing signs on the near rooftops (on b, a building in the near layer: its middle and top).
const NY_ROOFADS = [['PIZZA', '#ff5a4a', '255,90,74'], ['HOT DOGS', '#ffd23f', '255,210,63'], ['HOTEL', '#5ad8ff', '90,216,255']];
function nyRoofSign(c, x, top, k, t, n) {
  const [word, col, rgb] = NY_ROOFADS[k], w = 12 + word.length * 6.6, on = hash(Math.floor(t * 7) + k * 13) > 0.04 ? 1 : 0.35;
  c.fillStyle = NY_PAL.esc; c.fillRect(x - w / 2 + 3, top - 7, 1.6, 7); c.fillRect(x + w / 2 - 4.6, top - 7, 1.6, 7);   // its legs
  fillRR(c, x - w / 2, top - 23, w, 16, 2, 'rgba(10,8,22,0.85)');
  if (n > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; nyGlow(c, x, top - 15, w * 0.6, 0.45 * n * on, rgb); c.restore(); }
  c.globalAlpha = 0.55 + 0.45 * on; text(c, word, x, top - 14.6, { size: 8.5, color: col }); c.globalAlpha = 1;
}

// ---- Close by (world space) -----------------------------------------------------------------------------------------
// The old brick apartment building behind the keep (stamped): 6 floors of brick with stone lintels, a fire escape on the
// left, a cornice, a water tower on the roof, a pizza shop on the ground floor (awning, window, door) and an old painted
// ad high on the wall. Its lit windows are drawn on top (they change with the night).
const NY_TENW = (() => {   // the windows: [x, y, w, h] (world), not where the painted ad is
  const out = [], [x0, x1] = NY_TEN;
  for (let f = 0; f < 5; f++) for (let wx = x0 + 22; wx < x1 - 24; wx += 42) {
    const y = GROUND - 104 - f * 42;
    if (wx > 170 && y < GROUND - 196) continue;
    out.push([wx, y, 18, 26]);
  }
  return out;
})();
function nyTenement(c) {
  const g = GROUND, [x0, x1, h] = NY_TEN, top = g - h;
  c.fillStyle = '#6e3830'; c.fillRect(x0, top, x1 - x0, h);
  c.fillStyle = '#5a2c26'; c.beginPath();   // brick courses
  for (let y = top + 4, row = 0; y < g; y += 5, row++) { c.rect(x0, y, x1 - x0, 0.8); for (let bx = x0 + (row % 2) * 6; bx < x1; bx += 12) c.rect(bx, y - 4, 0.8, 4); }
  c.fill();
  c.fillStyle = 'rgba(255,190,160,0.07)'; c.beginPath(); for (let i = 0; i < 70; i++) c.rect(x0 + hash(i * 3.1) * (x1 - x0), top + hash(i * 7.7) * h, 6, 3); c.fill();   // a few lighter bricks
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x1 - 18, top, 18, h);   // its far corner in shade
  for (const [wx, wy, ww, wh] of NY_TENW) {   // the windows: a stone lintel and sill, a frame, dark glass, a sash bar
    c.fillStyle = '#b8a890'; c.fillRect(wx - 3, wy - 5, ww + 6, 4); c.fillRect(wx - 2, wy + wh, ww + 4, 3);
    c.fillStyle = '#e8e0d0'; c.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
    c.fillStyle = '#26222e'; c.fillRect(wx, wy, ww, wh);
    c.fillStyle = 'rgba(160,180,220,0.18)'; c.fillRect(wx + 1, wy + 1, 4, wh / 2 - 2);
    c.fillStyle = '#e8e0d0'; c.fillRect(wx, wy + wh / 2 - 1, ww, 2);
  }
  // The painted ad (faded): HOT DOGS 5¢ and a hot dog.
  c.globalAlpha = 0.5;
  fillRR(c, 186, top + 16, 132, 62, 3, '#d8c8a0');
  text(c, 'HOT DOGS', 252, top + 33, { size: 15, color: '#9a2a22' }); text(c, 'ONLY 5¢', 252, top + 52, { size: 10, color: '#2a3a6a' });
  fillRR(c, 214, top + 62, 76, 10, 5, '#c89058'); fillRR(c, 210, top + 64, 84, 6, 3, '#a03a2a'); c.fillStyle = '#e8c030'; c.fillRect(220, top + 66, 64, 1.6);
  c.globalAlpha = 1;
  // The cornice along the top, with brackets under it, and the roof's edge.
  c.fillStyle = '#8a7a66'; c.fillRect(x0 - 6, top - 10, x1 - x0 + 12, 10); c.fillStyle = '#a8987e'; c.fillRect(x0 - 6, top - 10, x1 - x0 + 12, 3);
  c.fillStyle = '#6e604e'; for (let bx = x0; bx < x1; bx += 22) c.fillRect(bx, top, 6, 7);
  // The water tower on the roof: legs with cross braces, a wooden tank with iron hoops, a pointed roof and a finial.
  const tx = 232, ty = top - 10;
  c.strokeStyle = '#2a2428'; c.lineWidth = 2.4; c.beginPath();
  for (const lx of [-18, -6, 6, 18]) { c.moveTo(tx + lx, ty); c.lineTo(tx + lx * 0.9, ty - 28); }
  c.stroke(); c.lineWidth = 1; c.beginPath(); c.moveTo(tx - 18, ty - 2); c.lineTo(tx + 16, ty - 26); c.moveTo(tx + 18, ty - 2); c.lineTo(tx - 16, ty - 26); c.stroke();
  c.fillStyle = '#7a5236'; c.fillRect(tx - 22, ty - 70, 44, 42);
  c.fillStyle = '#8e6444'; for (let sx = tx - 22; sx < tx + 22; sx += 5) c.fillRect(sx, ty - 70, 2.4, 42);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(tx + 10, ty - 70, 12, 42);
  c.fillStyle = '#2a2428'; for (const hy of [ty - 62, ty - 49, ty - 36]) c.fillRect(tx - 23, hy, 46, 2);
  poly(c, [tx - 25, ty - 70, tx, ty - 90, tx + 25, ty - 70], '#4a3a34'); poly(c, [tx, ty - 90, tx + 25, ty - 70, tx + 8, ty - 70], '#3a2e2a');
  c.fillStyle = '#2a2428'; c.fillRect(tx - 1, ty - 98, 2, 9); circle(c, tx, ty - 99, 2.2);
  // The fire escape on the left: a balcony at each floor (railings, a grating), ladders zig-zagging between them, the drop
  // ladder pulled up at the bottom.
  const ex0 = x0 + 8, ex1 = x0 + 112;
  c.strokeStyle = '#1c1a22'; c.lineWidth = 1.4; c.beginPath();
  for (let f = 0; f < 5; f++) {
    const y = g - 74 - f * 42;
    c.moveTo(ex0, y); c.lineTo(ex1, y); c.moveTo(ex0, y - 14); c.lineTo(ex1, y - 14);
    for (let bx = ex0; bx <= ex1; bx += 6.5) { c.moveTo(bx, y); c.lineTo(bx, y - 14); }
    if (f < 4) { const a = f % 2 ? ex0 + 12 : ex1 - 12, b = f % 2 ? ex0 + 48 : ex1 - 48; c.moveTo(a, y - 42); c.lineTo(b, y); c.moveTo(a + 5, y - 42); c.lineTo(b + 5, y); }
  }
  c.moveTo(ex1 - 14, g - 74); c.lineTo(ex1 - 14, g - 50); c.moveTo(ex1 - 8, g - 74); c.lineTo(ex1 - 8, g - 50);
  c.stroke();
  c.fillStyle = '#1c1a22'; for (let f = 0; f < 5; f++) c.fillRect(ex0, g - 75 - f * 42, ex1 - ex0, 2.6);
  // The pizza shop: a striped awning, the window (a pizza on a counter), a door, a step.
  c.fillStyle = '#2a2026'; c.fillRect(x0, g - 60, x1 - x0, 60);
  fillRR(c, x0 + 14, g - 52, 76, 40, 2, '#3a3040'); c.fillStyle = '#4a4050'; c.fillRect(x0 + 14, g - 52, 76, 3);
  fillRR(c, x0 + 98, g - 54, 22, 50, 2, '#4a2a22'); c.fillStyle = '#2a1e2a'; c.fillRect(x0 + 102, g - 50, 14, 18);
  for (let i = 0; i < 8; i++) poly(c, [x0 + 8 + i * 15, g - 66, x0 + 23 + i * 15, g - 66, x0 + 25 + i * 15, g - 54, x0 + 10 + i * 15, g - 54], i % 2 ? '#f2efe8' : '#c8302a');
  c.fillStyle = '#8a1e1a'; c.fillRect(x0 + 6, g - 68, 122, 3);
}
function nyTenLights(c, n) {   // the lit windows (left and right panes, the sash bar between them stays)
  const ws = NY_TENW;
  c.fillStyle = '#ffd98a'; c.globalAlpha = 0.25 + 0.7 * n; c.beginPath();
  ws.forEach(([wx, wy, ww, wh], i) => { if (hash(i * 2.3 + 1) < 0.45) { c.rect(wx + 1, wy + 1, ww - 2, wh / 2 - 2); c.rect(wx + 1, wy + wh / 2 + 1, ww - 2, wh / 2 - 2); } });
  c.fill();
  c.fillStyle = '#9ad0ff'; c.beginPath();   // a TV glowing blue in one or two
  ws.forEach(([wx, wy, ww, wh], i) => { if (hash(i * 5.7 + 3) < 0.1) c.rect(wx + 1, wy + wh / 2 + 1, ww - 2, wh / 2 - 2); });
  c.globalAlpha = (0.2 + 0.6 * n) * (0.8 + 0.2 * Math.sin(G.t * 9)); c.fill();
  c.globalAlpha = 1;
}
function nyPizzaSign(c, t, n) {   // the shop's neon: PIZZA in red, a slice in yellow, flickering now and then
  const x = NY_TEN[0] + 52, y = GROUND - 84, on = hash(Math.floor(t * 9)) > 0.05 ? 1 : 0.3;
  fillRR(c, x - 34, y - 11, 68, 20, 4, '#1a1420');
  c.save(); c.globalCompositeOperation = 'lighter'; nyGlow(c, x, y, 70, (0.16 + 0.4 * n) * on, '255,80,70'); c.restore();
  c.globalAlpha = 0.5 + 0.5 * on; text(c, 'PIZZA', x - 6, y + 0.5, { size: 12, color: '#ff6a5a' });
  poly(c, [x + 22, y - 6, x + 31, y - 6, x + 26.5, y + 7], '#ffd23f'); c.globalAlpha = 1;
}
// A street lamp (x, foot y = GROUND - 12): a fluted post, a curved arm (a shepherd's crook) and a lantern hanging from it.
function nyLampPost(c, x, y, lit) {
  c.fillStyle = '#1e2626'; fillRR(c, x - 7, y - 26, 14, 26, 3, '#1e2626'); c.fillRect(x - 9, y - 4, 18, 4);
  c.fillStyle = '#34403e'; c.fillRect(x - 4, y - 24, 2, 20);
  c.fillStyle = '#1e2626'; c.fillRect(x - 2.4, y - 140, 4.8, 116);
  c.fillStyle = '#3e4a48'; c.fillRect(x - 1.4, y - 138, 1.2, 112);
  c.strokeStyle = '#1e2626'; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath();
  c.moveTo(x, y - 138); c.quadraticCurveTo(x + 2, y - 158, x + 16, y - 158); c.quadraticCurveTo(x + 28, y - 157, x + 28, y - 146); c.stroke();
  c.lineWidth = 1.4; c.beginPath(); c.arc(x + 9, y - 145, 5, 0, Math.PI * 2); c.stroke(); c.lineCap = 'butt';   // a curl under the arm
  c.fillStyle = '#1e2626'; c.fillRect(x + 22, y - 146, 12, 3);
  poly(c, [x + 21, y - 143, x + 35, y - 143, x + 32, y - 128, x + 24, y - 128], lit ? '#fff0c0' : '#e8dcc0');
  c.fillStyle = '#1e2626'; c.fillRect(x + 23, y - 129, 10, 3);
}
function nyLamp(c, x, t, n) {
  const y = GROUND - 12, lit = n > 0.05;
  nyStamp(c, lit ? 'lampOn' : 'lampOff', x, y, 52, 166, 14, 162, nyLampPost, x, y, lit);
  c.save(); c.globalCompositeOperation = 'lighter';
  dmGlow(c, x + 28, y - 136, 22 + 26 * n, 0.4 + 0.4 * n, true);   // (js/dam.js)
  if (n > 0.05) { c.fillStyle = '#ffe2a0'; c.globalAlpha = 0.07 * n; c.beginPath(); c.moveTo(x + 23, y - 128); c.lineTo(x + 33, y - 128); c.lineTo(x + 86, y + 10); c.lineTo(x - 30, y + 10); c.closePath(); c.fill(); }
  c.restore();
}
// The fort's sidewalk (pale concrete slabs seen from a little above, its granite curb) and the iron railing behind it.
function nySidewalk(c, a, b) {
  const g = GROUND;
  c.fillStyle = '#8e8c98'; c.fillRect(a, g - 14, b - a, 14);
  c.fillStyle = '#a2a0ac'; c.fillRect(a, g - 14, b - a, 2);
  c.strokeStyle = '#74727e'; c.lineWidth = 1; c.beginPath();
  for (let sx = Math.floor(a / 56) * 56; sx < b; sx += 56) { c.moveTo(sx + 4, g - 14); c.lineTo(sx, g); }
  c.moveTo(a, g - 7); c.lineTo(b, g - 7);
  c.stroke();
  c.fillStyle = '#5e5c68'; c.beginPath(); for (let sx = Math.floor(a / 37) * 37; sx < b; sx += 37) { const k = hash(sx * 0.37); if (k < 0.45) c.rect(sx + k * 30, g - 12 + k * 9, 2.4, 1.4); } c.fill();   // old gum
  c.fillStyle = '#b8b6c0'; c.fillRect(a, g, b - a, 7); c.fillStyle = '#d8d6de'; c.fillRect(a, g, b - a, 1.6);   // the curb
  c.fillStyle = '#9a98a4'; c.beginPath(); for (let sx = Math.floor(a / 70) * 70; sx < b; sx += 70) c.rect(sx, g + 1.6, 1.2, 5.4); c.fill();
}
function nyRailing(c, a, b) {
  const g = GROUND - 14;
  c.fillStyle = '#1e1c26'; c.beginPath();
  for (let bx = Math.floor(a / 7) * 7; bx < b; bx += 7) { c.rect(bx, g - 24, 1.5, 24); c.moveTo(bx - 1, g - 24); c.lineTo(bx + 0.75, g - 28); c.lineTo(bx + 2.5, g - 24); }
  c.rect(a, g - 23, b - a, 2); c.rect(a, g - 5, b - a, 2);
  for (let px = Math.floor(a / 84) * 84; px < b; px += 84) { c.rect(px - 2.5, g - 28, 5, 28); c.moveTo(px + 3, g - 31); c.arc(px, g - 31, 3, 0, Math.PI * 2); }
  c.fill();
}
// The street out on the field: asphalt (cracks, a few lighter patches), the far curb behind it.
function nyAsphalt(c, a, b) {
  const g = GROUND;
  c.fillStyle = '#4c4a56'; c.fillRect(a, g - 19, b - a, 5);   // the far sidewalk, seen edge on
  c.fillStyle = '#6e6c78'; c.fillRect(a, g - 15, b - a, 1.6);
  c.fillStyle = '#3a3944'; c.fillRect(a, g - 14, b - a, 14);
  c.fillStyle = '#44434e'; c.beginPath(); for (let sx = Math.floor(a / 90) * 90; sx < b; sx += 90) { const k = hash(sx * 0.13); if (k < 0.5) c.rect(sx + k * 40, g - 13 + k * 6, 30 + k * 40, 3 + k * 3); } c.fill();   // patches
  c.strokeStyle = '#2a2932'; c.lineWidth = 0.9; c.beginPath();   // cracks
  for (let sx = Math.floor(a / 64) * 64; sx < b; sx += 64) { const k = hash(sx * 0.71); if (k > 0.55) continue; const x = sx + k * 50; c.moveTo(x, g - 12); c.lineTo(x + 6, g - 8); c.lineTo(x + 3, g - 4); c.lineTo(x + 10, g - 1); }
  c.stroke();
}
// The road in front of everything (below GROUND): asphalt, a dashed lane line, the crosswalk in front of the fort, manholes.
function nyRoad(c, a, b, bot) {
  const g = GROUND, y0 = g + 7;
  c.fillStyle = '#2c2b35'; c.fillRect(a, g, b - a, bot - g);
  c.fillStyle = '#34333e'; c.fillRect(a, y0, b - a, 3);
  c.fillStyle = '#d6d4dc'; c.globalAlpha = 0.6; c.beginPath();
  for (let dx = Math.floor(a / 100) * 100; dx < b; dx += 100) if (dx + 50 < NY_ZEBRA[0] - 10 || dx > NY_ZEBRA[1] + 10) c.rect(dx, g + 36, 50, 3);   // the lane line
  const za = Math.max(a, NY_ZEBRA[0]), zb = Math.min(b, NY_ZEBRA[1]);
  for (let zx = NY_ZEBRA[0]; zx < NY_ZEBRA[1]; zx += 26) if (zx + 14 > za && zx < zb) c.rect(zx, y0 + 4, 14, bot - y0 - 4);   // the crosswalk
  c.fill(); c.globalAlpha = 1;
  c.fillStyle = '#e8c030'; c.globalAlpha = 0.7; c.fillRect(a, g + 60, b - a, 2); c.fillRect(a, g + 64, b - a, 2); c.globalAlpha = 1;   // the double yellow line
  for (const mx of NY_HOLES) {
    if (mx < a - 30 || mx > b + 30) continue;
    c.fillStyle = '#1c1b22'; c.beginPath(); c.ellipse(mx, g + 22, 21, 5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#4a4854'; c.beginPath(); c.ellipse(mx, g + 21.5, 18, 4, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2e2d36'; c.lineWidth = 0.8; c.beginPath(); for (let k = -2; k <= 2; k++) { c.moveTo(mx + k * 6 - 3, g + 19); c.lineTo(mx + k * 6 + 3, g + 24); } c.stroke();
  }
}
// A fire hydrant (x, on the sidewalk): a fat red body, a cap, side nozzles, a chain.
function nyHydrant(c, x) {
  const y = GROUND - 6;
  fillRR(c, x - 8, y - 4, 16, 4, 1, '#8a1e1a');
  fillRR(c, x - 6, y - 24, 12, 21, 3, '#d8382e'); c.fillStyle = '#f06a5a'; c.fillRect(x - 4, y - 22, 2, 17);
  fillRR(c, x - 8, y - 26, 16, 5, 2, '#b82a22'); c.beginPath(); c.fillStyle = '#d8382e'; c.ellipse(x, y - 27, 6, 5, 0, Math.PI, 0); c.fill();
  circle(c, x, y - 32, 2, '#b82a22');
  fillRR(c, x - 11, y - 18, 5, 6, 1.5, '#b82a22'); fillRR(c, x + 6, y - 18, 5, 6, 1.5, '#b82a22');
  circle(c, x, y - 13, 3, '#f2e8c8');
}
// A newspaper box: a yellow box on a post, a little window with the paper in it.
function nyNewsBox(c, x) {
  const y = GROUND - 8;
  c.fillStyle = '#2a2830'; c.fillRect(x - 2, y - 14, 4, 14);
  fillRR(c, x - 13, y - 46, 26, 34, 3, '#e8b818'); c.fillStyle = '#ffd84a'; c.fillRect(x - 12, y - 45, 24, 3);
  fillRR(c, x - 9, y - 38, 18, 12, 1.5, '#2a2a34'); c.fillStyle = '#e8e4dc'; c.fillRect(x - 7, y - 36, 14, 9);
  c.fillStyle = '#2a2a34'; c.fillRect(x - 6, y - 35, 12, 1.6); c.fillRect(x - 6, y - 32, 7, 1); c.fillRect(x - 6, y - 30, 9, 1);
  text(c, 'NEWS', x, y - 20, { size: 5.5, color: '#3a2a10' });
}
// A billboard (stamped): its ad (a picture and writing), a frame of lights round it.
const NY_ADS = [
  { bg: '#c8302a', bg2: '#e2503a', rgb: '255,120,80', a: 'GIANT SLICE!', b: 'IT FEEDS A WHOLE FORT', ca: '#ffe25a', cb: '#ffffff' },
  { bg: '#2a5ab8', bg2: '#3a74d8', rgb: '110,170,255', a: 'HOT DOG', b: 'HEAVEN', c2: '2 FEET LONG!', ca: '#ffd23f', cb: '#ffffff' },
  { bg: '#6a2a9a', bg2: '#8a3ab8', rgb: '200,120,255', a: 'BRAIN FLAKES', b: "ZOMBIES LOVE 'EM!", ca: '#ffe25a', cb: '#ffd0f0' },
];
const NY_BW = 214, NY_BH = 104;
function nyAdArt(c, x, y, k) {   // the panel, its top left at (x, y)
  const A = NY_ADS[k], w = NY_BW, h = NY_BH;
  fillRR(c, x - 4, y - 4, w + 8, h + 8, 4, '#16141c');
  c.fillStyle = A.bg; c.fillRect(x, y, w, h);
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();   // rays of light behind the picture
  c.fillStyle = A.bg2; c.beginPath(); for (let i = 0; i < 9; i++) { const a0 = i * 0.7; c.moveTo(x + 52, y + h * 0.56); c.lineTo(x + 52 + Math.cos(a0) * 200, y + h * 0.56 + Math.sin(a0) * 200); c.lineTo(x + 52 + Math.cos(a0 + 0.32) * 200, y + h * 0.56 + Math.sin(a0 + 0.32) * 200); c.closePath(); } c.fill();
  c.restore();
  if (k === 0) {   // a giant pizza slice: crust on top, cheese dripping, pepperoni, a bite out of it
    const px = x + 18, py = y + 14;
    poly(c, [px, py + 6, px + 72, py, px + 44, py + 82], '#f2c23a');
    c.fillStyle = '#ffdc5a'; c.beginPath(); c.moveTo(px + 6, py + 10); c.lineTo(px + 62, py + 6); c.lineTo(px + 42, py + 66); c.closePath(); c.fill();
    fillRR(c, px - 4, py - 2, 80, 12, 6, '#c8843a'); c.fillStyle = '#e8a456'; c.fillRect(px, py, 70, 3);
    c.fillStyle = '#f2c23a'; for (const [dx, dl] of [[16, 14], [34, 22], [52, 10]]) { fillRR(c, px + dx, py + 18, 6, dl + 6, 3, '#f2c23a'); }
    for (const [dx, dy, r] of [[24, 22, 7], [46, 24, 6.5], [36, 42, 6], [42, 60, 4.5], [18, 36, 4]]) { circle(c, px + dx, py + dy, r, '#b8281e'); circle(c, px + dx - r * 0.3, py + dy - r * 0.3, r * 0.3, '#e85a48'); }
    circle(c, px + 70, py + 4, 9, A.bg); circle(c, px + 63, py + 2, 6, A.bg);   // the bite
  } else if (k === 1) {   // a happy hot dog: the bun, the sausage with a mustard zigzag, a face
    const px = x + 12, py = y + 46;
    fillRR(c, px, py + 6, 92, 26, 13, '#d89048'); c.fillStyle = '#f0b468'; c.fillRect(px + 10, py + 8, 72, 4);
    fillRR(c, px - 6, py - 4, 104, 20, 10, '#c83a2a'); c.fillStyle = '#e8604a'; c.fillRect(px + 4, py - 1, 84, 3);
    c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.lineJoin = 'round'; c.beginPath(); c.moveTo(px + 6, py + 6);
    for (let i = 1; i < 12; i++) c.lineTo(px + 6 + i * 7.6, py + (i % 2 ? 0 : 8));
    c.stroke();
    fillRR(c, px + 4, py + 16, 84, 20, 10, '#e8a458'); c.fillStyle = '#f8c478'; c.fillRect(px + 14, py + 18, 64, 3);
    circle(c, px + 34, py - 20, 6, '#fff'); circle(c, px + 56, py - 20, 6, '#fff'); circle(c, px + 35, py - 19, 3, '#1a1a1a'); circle(c, px + 57, py - 19, 3, '#1a1a1a');
    c.strokeStyle = '#1a1a1a'; c.lineWidth = 2.4; c.beginPath(); c.arc(px + 45, py - 14, 8, 0.25, Math.PI - 0.25); c.stroke();
    text(c, A.c2, x + w - 62, y + 86, { size: 10, color: '#ffffff', stroke: 'rgba(0,0,0,0.4)', lw: 2.4 });
  } else {   // a box of BRAIN FLAKES: a yellow box with a smiling pink brain on it, a bowl in front
    const px = x + 16, py = y + 10;
    fillRR(c, px, py, 58, 82, 3, '#ffd23f'); c.fillStyle = '#e8b420'; c.fillRect(px + 50, py, 8, 82);
    fillRR(c, px + 4, py + 5, 46, 16, 2, '#c83a7a'); text(c, 'BRAIN', px + 27, py + 10, { size: 7.5, color: '#fff' }); text(c, 'FLAKES', px + 27, py + 17, { size: 6, color: '#ffe0f0' });
    c.fillStyle = '#ff9ac8'; c.beginPath(); for (const [dx, dy, r] of [[18, 40, 10], [30, 36, 11], [40, 42, 9], [24, 50, 10], [36, 51, 9]]) { c.moveTo(px + dx + r, py + dy); c.arc(px + dx, py + dy, r, 0, Math.PI * 2); } c.fill();
    c.strokeStyle = '#d8609a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(px + 29, py + 28); c.quadraticCurveTo(px + 25, py + 44, px + 30, py + 58); c.moveTo(px + 14, py + 42); c.quadraticCurveTo(px + 20, py + 38, px + 24, py + 46); c.moveTo(px + 38, py + 40); c.quadraticCurveTo(px + 44, py + 44, px + 40, py + 50); c.stroke();
    circle(c, px + 23, py + 44, 2.6, '#fff'); circle(c, px + 35, py + 44, 2.6, '#fff'); circle(c, px + 23.5, py + 44.5, 1.3, '#1a1a1a'); circle(c, px + 35.5, py + 44.5, 1.3, '#1a1a1a');
    c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.4; c.beginPath(); c.arc(px + 29, py + 48, 4, 0.3, Math.PI - 0.3); c.stroke();
    c.fillStyle = '#f2efe8'; c.beginPath(); c.ellipse(px + 58, py + 80, 22, 8, 0, 0, Math.PI); c.fill();   // the bowl
    c.fillStyle = '#ffb4d8'; for (let i = 0; i < 6; i++) circle(c, px + 42 + i * 6, py + 78 - (i % 2) * 2, 3);
    c.fillStyle = '#d8d4cc'; c.fillRect(px + 36, py + 78, 44, 2);
  }
  const tx = x + w - 62;   // the writing
  text(c, A.a, tx, y + (k === 1 ? 32 : 40), { size: k === 2 ? 15 : 17, color: A.ca, stroke: 'rgba(0,0,0,0.45)', lw: 3 });
  text(c, A.b, tx, y + (k === 1 ? 56 : 66), { size: k === 1 ? 17 : 8, color: k === 1 ? A.ca : A.cb, stroke: 'rgba(0,0,0,0.4)', lw: k === 1 ? 3 : 2.4 });
}
function nyBoardFrame(c, x, bot) {   // the steel legs, cross braces and a catwalk under the panel (x = its middle, bot = the panel's bottom y)
  const g = GROUND - 14, lx = [x - 74, x + 74];
  c.fillStyle = '#24222c'; for (const l of lx) c.fillRect(l - 3, bot, 6, g - bot);
  c.strokeStyle = '#24222c'; c.lineWidth = 1.6; c.beginPath();
  for (let y = bot + 6; y < g - 20; y += 34) { c.moveTo(lx[0], y); c.lineTo(lx[1], y + 30); c.moveTo(lx[1], y); c.lineTo(lx[0], y + 30); }
  c.stroke();
  c.fillStyle = '#2e2c36'; c.fillRect(x - 100, bot + 4, 200, 4);
  c.strokeStyle = '#2e2c36'; c.lineWidth = 1; c.beginPath(); for (let px = x - 98; px <= x + 98; px += 8) { c.moveTo(px, bot + 4); c.lineTo(px, bot - 6); } c.moveTo(x - 100, bot - 6); c.lineTo(x + 100, bot - 6); c.stroke();
}
function nyBoard(c, x, k, up, t, n) {
  const bot = GROUND - 14 - up, y = bot - NY_BH - 8, A = NY_ADS[k], on = hash(Math.floor(t * 6) + k * 7.1) > 0.03 ? 1 : 0.5;
  nyStamp(c, 'boardFrame' + up, x, bot, 214, up + 12, 107, 2, nyBoardFrame, x, bot);
  if (n > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; nyGlow(c, x, y + NY_BH / 2, 100, 0.26 * n * on, A.rgb); c.restore(); }
  nyStamp(c, 'ad' + k, x, y, NY_BW + 8, NY_BH + 8, NY_BW / 2 + 4, 4, nyAdArt, x - NY_BW / 2, y, k);
  if (on < 1) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x - NY_BW / 2, y, NY_BW, NY_BH); }
  c.fillStyle = '#2a2832'; c.beginPath();   // the floodlights on arms over the top
  for (let i = -1; i <= 1; i++) { const lx = x + i * 70; c.rect(lx - 1, y - 16, 2, 12); c.rect(lx - 5, y - 20, 10, 6); }
  c.fill();
  c.fillStyle = (Math.floor(t * 5) % 2) ? '#fff4c0' : '#8a7848'; c.beginPath();   // light bulbs chasing round the frame
  for (let i = 0; i < 14; i++) { if ((i + Math.floor(t * 5)) % 2) continue; c.rect(x - NY_BW / 2 + 4 + i * 15.6, y - 4.8, 3, 3); c.rect(x - NY_BW / 2 + 4 + i * 15.6, y + NY_BH + 2, 3, 3); }
  c.fill();
  if (n > 0.05) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#fff2c8'; c.globalAlpha = 0.06 * n; c.beginPath();
    for (let i = -1; i <= 1; i++) { const lx = x + i * 70; c.moveTo(lx - 4, y - 14); c.lineTo(lx + 4, y - 14); c.lineTo(lx + 40, y + NY_BH); c.lineTo(lx - 40, y + NY_BH); c.closePath(); }
    c.fill(); c.restore();
  }
}
// A smashed car (stamped; x = its middle): k 0 = a blue sedan, 1 = a red one tilted nose-down into a pothole. Both have the
// roof caved in, cracked windows, a flat tyre and a big dent.
function nyCarArt(c, x, k) {
  const y = GROUND - 12, col = k ? '#8a3a40' : '#3a6a9e', dk = k ? '#5e2228' : '#244a72', li = k ? '#b25a60' : '#5a8ac0';
  c.save(); c.translate(x, y);
  if (k) c.rotate(-0.06);
  c.fillStyle = 'rgba(10,10,16,0.35)'; c.beginPath(); c.ellipse(0, 2, 56, 5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = col; c.beginPath();   // the body: hood, a caved-in roof, the trunk
  c.moveTo(-54, -10); c.lineTo(-52, -26); c.lineTo(-24, -30); c.lineTo(-14, -46); c.lineTo(4, -40); c.lineTo(18, -47); c.lineTo(30, -30); c.lineTo(52, -28); c.lineTo(54, -10); c.closePath(); c.fill();
  c.fillStyle = li; c.fillRect(-50, -27, 26, 2.4); c.fillRect(30, -29, 20, 2.4);
  c.fillStyle = dk; c.fillRect(-54, -14, 108, 5);
  c.fillStyle = '#1e2230'; c.beginPath(); c.moveTo(-20, -30); c.lineTo(-12, -42); c.lineTo(2, -37); c.lineTo(2, -30); c.closePath(); c.fill();   // the windows
  c.beginPath(); c.moveTo(6, -30); c.lineTo(6, -38); c.lineTo(17, -43); c.lineTo(26, -30); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(230,240,255,0.7)'; c.lineWidth = 0.8; c.beginPath();   // cracks
  c.moveTo(-8, -36); c.lineTo(-14, -32); c.moveTo(-8, -36); c.lineTo(-4, -31); c.moveTo(-8, -36); c.lineTo(-10, -41); c.moveTo(16, -37); c.lineTo(22, -33); c.moveTo(16, -37); c.lineTo(10, -33);
  c.stroke();
  c.strokeStyle = dk; c.lineWidth = 1; c.beginPath(); c.moveTo(4, -30); c.lineTo(4, -12); c.moveTo(-26, -28); c.lineTo(-27, -12); c.stroke();   // door lines
  c.fillStyle = dk; c.beginPath(); c.ellipse(-30, -21, 9, 4, 0.3, 0, Math.PI * 2); c.fill();   // a big dent
  c.fillStyle = '#ffe9a0'; c.fillRect(-55, -24, 4, 5); c.fillStyle = '#c83a2a'; c.fillRect(51, -25, 4, 6);   // the lights
  c.fillStyle = '#c8ccd4'; c.fillRect(-56, -13, 8, 3); c.fillRect(48, -13, 8, 3);   // bumpers
  for (const [wx, flat] of [[-34, 0], [34, 1]]) {   // the wheels (one flat)
    c.fillStyle = '#141418'; c.beginPath(); if (flat) c.ellipse(wx, -6, 12, 7.5, 0, 0, Math.PI * 2); else c.arc(wx, -9, 10, 0, Math.PI * 2); c.fill();
    circle(c, wx, flat ? -7 : -9, 4.5, '#8a8e98');
  }
  c.restore();
}
// The hot dog cart (stamped; x = its middle): a steel cart with a striped umbrella (torn), HOT DOGS on its side.
function nyCartArt(c, x) {
  const y = GROUND - 12;
  c.fillStyle = 'rgba(10,10,16,0.3)'; c.beginPath(); c.ellipse(x, y + 2, 36, 4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#4a4e58'; c.fillRect(x - 1.5, y - 92, 3, 60);
  for (let i = 0; i < 6; i++) poly(c, [x, y - 96, x - 42 + i * 14, y - 76, x - 28 + i * 14, y - 76], i % 2 ? '#f2efe8' : (i % 4 ? '#2a6ad8' : '#ffd23f'));
  poly(c, [x + 14, y - 76, x + 28, y - 76, x + 20, y - 84], '#2a2832');   // the tear
  c.fillStyle = '#2a2832'; c.fillRect(x - 1, y - 100, 2, 5);
  fillRR(c, x - 30, y - 42, 60, 30, 3, '#c0c6d0'); c.fillStyle = '#e2e6ee'; c.fillRect(x - 28, y - 40, 56, 3);
  c.fillStyle = '#2a6ad8'; c.fillRect(x - 30, y - 30, 60, 8);
  text(c, 'HOT DOGS', x, y - 25.6, { size: 6.5, color: '#ffffff' });
  fillRR(c, x - 26, y - 50, 18, 9, 2, '#8a8e98'); fillRR(c, x + 6, y - 50, 18, 9, 2, '#8a8e98');   // the steamer lids
  c.fillStyle = '#5a5e68'; c.fillRect(x + 30, y - 36, 12, 2.4); c.fillRect(x + 40, y - 36, 2.4, 10);   // the handle
  circle(c, x - 18, y - 6, 7, '#1e1e24'); circle(c, x - 18, y - 6, 3, '#8a8e98'); circle(c, x + 18, y - 6, 7, '#1e1e24'); circle(c, x + 18, y - 6, 3, '#8a8e98');
}

THEMES.newyork = {
  fog: [160, 130, 210, 0.07],
  bg(bg, L, r) {
    bg.stars = Array.from({ length: 40 }, () => ({ x: r() * (W + 40), y: r() * 230, s: 0.6 + r() * 1.1, p: r() * 6 }));
    const bx = NY_BRIDGE[0] - 340;   // (the middle layer is lower under the bridge, so its deck shows)
    bg.far = nyRow(r, -60, W + 120, 24, 60, 100, 250, 6, 8, [0.16, 0.36, 0.42], null);
    bg.mid = nyRow(r, -80, W + 0.07 * L.worldW + 100, 36, 96, 80, 196, 9, 12, [0.12, 0.26, 0.46], [bx + 90, bx + 860, 40, 100]);
    bg.near = nyRow(r, -80, W + 0.13 * L.worldW + 100, 60, 132, 36, 116, 12, 15, [0.08, 0.14, 0.5], null);
    bg.signs = [];   // glowing signs on some of the middle layer's roofs
    for (let i = 2, k = 0; i < bg.mid.length && k < 4; i += 2 + ((r() * 3) | 0)) { const b = bg.mid[i]; if (b.cap === 0 && b.w > 54 && b.h > 110) bg.signs.push([b.x + b.w / 2, b.h, k++ % 3]); }
    bg.papers = Array.from({ length: 4 }, () => ({ p: r() * 30, v: 30 + r() * 40, y: r() * 6 }));
  },
  backdrop(c, L, camX, bg) {
    const g = GROUND, t = G.t, n = G.night || 0, P = NY_PAL;
    nyGrads(c, n);
    c.fillStyle = NY_SKYG; c.fillRect(0, -10, W + 40, g + 16);
    c.fillStyle = '#fff';   // a few stars (the city's lights hide the rest)
    for (let k = 0; k < 2; k++) {
      c.globalAlpha = (0.15 + 0.6 * n) * (0.4 + 0.6 * Math.sin(t * (1.2 + k * 0.4) + k * 2) ** 2); c.beginPath();
      for (let i = k; i < bg.stars.length; i += 2) { const s = bg.stars[i]; c.rect(s.x, s.y, s.s, s.s); }
      c.fill();
    }
    const mx = 592 - camX * 0.006, my = 138, ma = 0.5 + 0.5 * n;   // the moon, just over the skyline
    c.fillStyle = '#d8e0ff'; c.globalAlpha = 0.06 * ma; circle(c, mx, my, 64); c.globalAlpha = 0.1 * ma; circle(c, mx, my, 40);
    c.globalAlpha = ma; circle(c, mx, my, 24, '#f2f0e8'); c.fillStyle = '#dcd8cc'; circle(c, mx - 7, my - 5, 5); circle(c, mx + 8, my + 7, 3.6); circle(c, mx + 5, my - 11, 2.4);
    c.globalAlpha = 1;
    c.save(); c.globalCompositeOperation = 'lighter';   // two searchlights sweeping the sky
    for (let k = 0; k < 2; k++) {
      const sx = (k ? 640 : 150) - camX * 0.03, a = -Math.PI / 2 + Math.sin(t * 0.35 + k * 2.2) * 0.55, a0 = a - 0.045, a1 = a + 0.045;
      c.fillStyle = '#c8d4ff'; c.globalAlpha = 0.03 + 0.05 * n; c.beginPath(); c.moveTo(sx, g - 120);
      c.lineTo(sx + Math.cos(a0) * 620, g - 120 + Math.sin(a0) * 620); c.lineTo(sx + Math.cos(a1) * 620, g - 120 + Math.sin(a1) * 620); c.closePath(); c.fill();
    }
    c.restore();
    // Far away: the skyline with its two tall towers, the bridge; then the middle layer, more glow, the near rooftops.
    const offF = camX * NY_FAR;
    nyLayer(c, bg.far, 0, offF, P.far, P.farLit, 0.22 + 0.6 * n, t, n);
    nyDeco(c, 286, offF, t, n);
    nyNeedle(c, 506, offF, t, n);
    nyBridge(c, NY_BRIDGE[0] - camX * NY_BRIDGE[1], t, n);
    const offM = camX * NY_MID;
    nyLayer(c, bg.mid, 1, offM, P.mid, P.midLit, 0.25 + 0.65 * n, t, n);
    for (const [x, h, k] of bg.signs) { const sx = x - offM; if (sx > -40 && sx < W + 40) nyRoofSign(c, sx, g - h, k, t, n); }
    const offN = camX * NY_NEAR;
    nyLayer(c, bg.near, 2, offN, P.near, P.nearLit, 0.3 + 0.65 * n, t, n);
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const g = GROUND, t = G.t, n = G.night || 0, bot = Math.max(H, VY1) + 20;
    // Behind the keep: the old apartment building (its lit windows and the pizza shop's neon on top), a street lamp.
    const [ta, tb, th] = NY_TEN;
    if (x0 < tb + 30) {
      nyStamp(c, 'tenement', ta, g, tb - ta + 12, th + 118, 6, th + 112, nyTenement);
      nyTenLights(c, n); nyPizzaSign(c, t, n);
    }
    if (vis(NY_LAMPS[0], 60)) nyLamp(c, NY_LAMPS[0], t, n);
    // The fort's sidewalk: the iron railing along the back, a hydrant and a newspaper box. Then the street on the field.
    const wa = x0, wb = Math.min(x1, NY_WALK);
    if (wb > wa) nyRailing(c, Math.max(wa, ta + 120), wb);
    if (vis(NY_HYDRANT, 20)) nyHydrant(c, NY_HYDRANT);
    if (vis(NY_NEWS, 20)) nyStamp(c, 'news', NY_NEWS, g, 30, 52, 15, 50, nyNewsBox, NY_NEWS);
    // Out on the field: billboards, street lamps, smashed cars, the hot dog cart.
    for (const [bx, k, up] of NY_BOARDS) if (vis(bx, 130)) nyBoard(c, bx, k, up, t, n);
    for (let i = 1; i < NY_LAMPS.length; i++) if (vis(NY_LAMPS[i], 60)) nyLamp(c, NY_LAMPS[i], t, n);
    for (const [cx, k] of NY_CARS) if (vis(cx, 70)) nyStamp(c, 'car' + k, cx, g, 124, 62, 62, 58, nyCarArt, cx, k);
    if (vis(NY_CART, 50)) nyStamp(c, 'cart', NY_CART, g, 96, 118, 48, 114, nyCartArt, NY_CART);
    // The ground: the road in front of everything, the sidewalk in the fort, the asphalt street out on the field.
    nyRoad(c, x0, x1, bot);
    if (wb > wa) nySidewalk(c, wa, wb);
    const fa = Math.max(x0, NY_WALK);
    if (x1 > fa) nyAsphalt(c, fa, x1);
    if (vis(NY_WALK, 20)) { c.fillStyle = '#d8d6de'; c.fillRect(NY_WALK - 3, g - 14, 4, 21); c.fillStyle = '#b8b6c0'; c.fillRect(NY_WALK - 3, g - 14, 4, 2); }   // the sidewalk's end
  },
  front(c, L, camX) {   // steam rising out of the manholes on the field (soft puffs), newspapers blowing down the street
    const t = G.t, g = GROUND, few = IS_TOUCH;
    for (const mx of NY_HOLES) {
      if (mx < NY_WALK || mx < camX - 120 || mx > camX + VW + 120) continue;
      for (let k = 0, nk = few ? 4 : 6; k < nk; k++) {
        const ph = nyFrac(t * 0.3 + k / nk + mx * 0.001), x = mx + Math.sin(t * 0.9 + k * 1.7 + ph * 3) * 8 + ph * ph * 36, y = g + 20 - ph * 170;
        nyGlow(c, x, y, 12 + ph * 30, Math.min(1, ph * 6) * (1 - ph) * 0.45, '226,222,240');
      }
    }
    const bg = bgData(L), span = VW + 200;   // newspaper pages tumbling along the street
    for (const p of bg.papers) {
      const x = camX + nyWrap(p.p * 97 - t * p.v - camX * 0.2, span) - 100, ph = t * 3 + p.p, y = g - 6 - p.y - Math.abs(Math.sin(ph)) * 22;
      c.save(); c.translate(x, y); c.rotate(Math.sin(ph * 0.7) * 1.2); c.scale(1, 0.4 + 0.6 * Math.abs(Math.cos(ph)));
      c.fillStyle = '#e8e4d8'; c.fillRect(-7, -5, 14, 10); c.fillStyle = '#8a8680'; c.fillRect(-5, -3, 10, 1.2); c.fillRect(-5, 0, 7, 1); c.fillRect(-5, 2, 9, 1);
      c.restore();
    }
  },
};
