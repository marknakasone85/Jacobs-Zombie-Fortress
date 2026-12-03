'use strict';
// TEXAS RANCH (v0.38, fort 14): a little ranch town out on the Texas prairie, with WEATHER. It hooks into THEMES like
// js/hollow.js and js/swamp.js. (The BBQ smoker, the prairie grass and its fires, the twister, the tornado siren and the
// lasso are drawBBQSmoker, drawPrairie, drawTwister, drawTornadoSiren and drawLasso in js/fortart.js, for js/ranch.js.)
// The weather comes from texasWeather() (js/ranch.js): kind 'clear' | 'wind' | 'storm' | 'drystorm', k 0..1 = how strong it
// is right now (it fades in and out), wind -1..1 (+ = blowing out to the right, over the field), rain 0..1. By day and by night.
//   backdrop  the sky: a hot blue sky in the day, a deep blue night with a big moon and lots of stars; hazy and dusty in the
//             wind, dark green-grey storm clouds in a storm, an angry orange-brown sky in a dry storm. Far away: red mesas and
//             buttes. (The sky with the mesas is one picture for each weather, made again only when the dark deepens a step;
//             the weather's picture is laid over the clear one by k.) Over it, live: puffy clouds (racing in the wind), the
//             storm's cloud deck and its ragged scud, rain curtains far away, LIGHTNING now and then (from the clock: the
//             clouds light up, a bolt comes down behind the mesas), a rolling dust wall in the dry storm. Then the prairie
//             far out with OIL PUMPJACKS nodding, cattle and telephone poles; the RANCH TOWN: the adobe MISSION CHAPEL (its
//             bell swings in the wind), the WATER TOWER with a big lone star (a windsock on its catwalk, a red light at
//             night), the GENERAL STORE, the BBQ JOINT (smoke from its chimney), the TACO TRUCK (TACOS, a pinata hanging from
//             its awning), the CHILI COOK-OFF banner (string lights at night), the RODEO ARENA (bleachers, the RODEO sign,
//             pennants flapping) and a red barn; in front a barbed-wire fence, mesquite trees, prickly pears, hay rolls and
//             bluebonnets. Lit windows at night. (Path2D shapes and little pictures made once, filled in the colours of the
//             dark and the weather.)
//   back      the ground: dry red-brown Texas dirt (a little short grass and bluebonnets inside the fort; out on the field it's
//             under the prairie grass, drawPrairie), darker and shiny with puddles in the rain. Behind the keep a big
//             WINDMILL (its wheel turns, fast in the wind; its tail points downwind) and a mesquite. Low things along the back
//             of the fort (hay bales, a longhorn skull on a fence post, bluebonnets, a water trough). Out on the field, far
//             back and small: a barbed-wire fence, little mesquites, a skull post; at the far end the ranch gate HOWDY Y'ALL!
//   front     the weather in front of everything: rain (drawStormRain, js/fortart.js), blowing dust and a dusty veil,
//             TUMBLEWEEDS rolling through in the wind, and the lightning's flash lighting up the whole view.
// drawTexasMapIcon(c) = the little picture on the journey map (js/story.js).

const TXS_SKYPAR = 0.01, TXS_FAR = 0.035, TXS_MID = 0.08, TXS_NEAR = 0.15;   // parallax: the sky picture, the far prairie, the town, the fence in front
const TXS_SUN = [772, 92], TXS_MOON = [690, 112];   // sky picture x, y
const TXS_MB = GROUND - 18, TXS_TOWNK = 0.8;         // the town's ground (middle layer), and how big it's drawn
const TXS_FIELD = 1210;                              // where the prairie grass starts (L.prairie[0]): the fort's own ground stops here
const TXS_MILL = 205;                                // the big windmill behind the keep (world x)
const TXS_GATE = 2470;                               // the ranch gate at the far end of the field
const TXS_KINDS = ['clear', 'wind', 'storm', 'drystorm'];
const TXS_ST = { t: -1, cloud: 0, deck: 0, scud: 0, mill: 0 };   // things that move at the wind's speed (added up frame by frame)
const TXS_SPR = {}, TXS_GL = {}, TXS_PAL = {};
let TXS_GLC = null, TXS_MOONC = null, TXS_PALKEY = '';
const txsLerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const txsRgb = (a, al) => (al === undefined ? `rgb(${Math.round(a[0])},${Math.round(a[1])},${Math.round(a[2])})` : `rgba(${Math.round(a[0])},${Math.round(a[1])},${Math.round(a[2])},${al})`);
const txsWrap = (v, span) => ((v % span) + span) % span;
const txsFontOK = () => !document.fonts || !document.fonts.check || document.fonts.check('12px ' + FONT);
const txsLean = (c, y, s) => c.transform(1, 0, -s, 1, s * y, 0);   // lean what's drawn next s px to the right for every px above y

// The weather now (texasWeather in js/ranch.js), checked: k here = how much of the weather's own look shows (0 = clear).
function txsWx() {
  let w = null;
  try { w = typeof texasWeather === 'function' ? texasWeather() : null; } catch (e) { w = null; }
  const kind = w && TXS_KINDS.includes(w.kind) ? w.kind : 'clear', k = kind === 'clear' ? 0 : clamp(+(w && w.k) || 0, 0, 1);
  const wind = clamp(+(w && w.wind) || 0, -1, 1), rain = clamp(+(w && w.rain) || 0, 0, 1);
  return { kind, k, wind, rain, storm: kind === 'storm' || kind === 'drystorm' ? k : 0, dust: kind === 'wind' ? k : kind === 'drystorm' ? k * 0.8 : 0, wet: kind === 'storm' ? k : 0 };
}
function txsTick(wx) {   // (backdrop, once a frame) the clouds, the cloud deck, the scud and the windmill move at the wind's speed
  const S = TXS_ST, t = G.t || 0, dt = S.t < 0 ? 0 : clamp(t - S.t, 0, 0.1), ws = Math.abs(wx.wind), dir = wx.wind < -0.05 ? -1 : 1;
  S.t = t;
  S.cloud += dt * dir * (5 + 60 * ws);
  S.deck += dt * dir * (7 + 22 * ws);
  S.scud += dt * dir * (26 + 70 * ws);
  S.mill += dt * (0.6 + 7.5 * ws);
}
// Lightning (storm and dry storm), worked out from the clock (the same on every screen, nothing to keep): now and then a
// flash, flickering twice, sometimes with a bolt. f = how bright (times the storm's k), x = where (screen x).
function txsFlash(t, wx) {
  if (wx.storm <= 0.01) return null;
  const P = 2.6, slot = Math.floor(t / P), dry = wx.kind === 'drystorm';
  if (hash(slot * 3.17 + 1.3) > (dry ? 0.62 : 0.5)) return null;
  const u = t - slot * P - hash(slot * 7.1) * 1.8;
  if (u < 0 || u > 0.46) return null;
  const f = u < 0.07 ? 1 : u < 0.13 ? 0.25 : u < 0.22 ? 0.85 : 0.85 * (1 - (u - 0.22) / 0.24);
  return { f: f * wx.storm, x: 110 + hash(slot * 5.3) * (W - 220), dx: (hash(slot * 2.9) - 0.5) * 140, seed: slot, bolt: hash(slot * 9.1) < (dry ? 0.85 : 0.7) };
}

// ---- Colours --------------------------------------------------------------------------------------------------------
const TXS_STOPS = [0, 0.5, 0.82, 1];
const TXS_SKYDEF = {   // [day, night] x the sky's four stops (top to the horizon)
  clear: [[[36, 116, 214], [92, 166, 232], [168, 212, 240], [240, 228, 192]], [[4, 8, 26], [12, 22, 60], [30, 44, 94], [58, 60, 104]]],
  wind: [[[118, 146, 164], [172, 170, 152], [214, 186, 136], [230, 198, 144]], [[8, 10, 24], [26, 28, 48], [52, 46, 60], [82, 66, 62]]],
  storm: [[[34, 44, 42], [62, 78, 72], [100, 116, 100], [146, 156, 128]], [[4, 6, 8], [12, 16, 18], [22, 28, 28], [36, 42, 40]]],
  drystorm: [[[64, 32, 22], [136, 68, 34], [200, 114, 54], [228, 164, 90]], [[14, 6, 6], [42, 18, 12], [72, 34, 18], [98, 52, 28]]],
};
const TXS_FOG = { clear: [0.3, 0.55], wind: [0.55, 0.74], storm: [0.5, 0.68], drystorm: [0.46, 0.64] };   // the mesas' haze: [near row, far row]
const TXS_MESA = { face: [[206, 120, 80], [46, 40, 72]], shade: [[158, 84, 60], [34, 30, 56]], top: [[230, 160, 106], [60, 54, 88]], line: [[176, 98, 66], [38, 34, 62]] };
const TXS_TINT = { wind: [[204, 172, 122], 0.36], storm: [[56, 70, 66], 0.42], drystorm: [[168, 90, 46], 0.4] };   // the weather's colour over the far layers
const TXS_PALS = {   // [day, night]
  land: [[198, 162, 104], [34, 32, 56]], scrub: [[132, 128, 78], [22, 26, 42]], pump: [[62, 56, 54], [12, 12, 24]], pole: [[100, 82, 66], [16, 16, 28]],
  cow: [[120, 74, 48], [18, 16, 30]], midTree: [[104, 114, 64], [16, 20, 34]], midTrunk: [[96, 74, 54], [14, 14, 26]],
  nearGround: [[182, 136, 86], [30, 26, 44]], nearTrunk: [[86, 62, 44], [12, 12, 22]], nearLeaf: [[96, 112, 56], [14, 20, 30]], nearLeaf2: [[132, 144, 74], [18, 24, 36]],
  cactus: [[96, 140, 72], [14, 24, 32]], cactusDk: [[70, 106, 56], [10, 18, 26]], flower: [[236, 96, 70], [44, 30, 50]], hay: [[222, 188, 102], [36, 32, 42]], hayDk: [[176, 140, 70], [26, 24, 34]],
  fence: [[112, 88, 64], [18, 16, 28]], bonnet: [[70, 102, 214], [30, 38, 84]], bonnetW: [[244, 244, 252], [60, 64, 90]],
  haze: [[238, 216, 180], [60, 64, 100]], dust: [[206, 168, 116], [62, 52, 58]],
};
function txsPal(n, wx) {   // the far colours for the dark (21 steps) and the weather (11 steps): worked out only when they change
  const u = Math.round(clamp(n, 0, 1) * 20), kq = Math.round(wx.k * 10), key = u + wx.kind + kq;
  if (key === TXS_PALKEY) return TXS_PAL;
  TXS_PALKEY = key;
  const T = TXS_TINT[wx.kind], amt = T ? T[1] * (kq / 10) * (1 - 0.55 * u / 20) : 0;
  for (const k in TXS_PALS) { let a = txsLerp3(TXS_PALS[k][0], TXS_PALS[k][1], u / 20); if (amt) a = txsLerp3(a, T[0], amt); TXS_PAL[k] = txsRgb(a); if (k === 'haze') TXS_PAL.hazeA = txsRgb(a, 0.3 - 0.12 * u / 20); }
  const d = 0.4 * u / 20;   // the ground in the fort: darker at night
  TXS_PAL.dirt = TXS_DIRT.map(col => txsRgb(txsLerp3(col, [16, 14, 34], d)));
  for (const k in TXS_GROUND) TXS_PAL[k] = txsRgb(txsLerp3(TXS_GROUND[k], [16, 14, 34], d));
  return TXS_PAL;
}
function txsGlow(c, x, y, rx, ry, a, rgb) {   // a soft light in any colour (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  if (TXS_GLC !== c) { TXS_GLC = c; for (const k in TXS_GL) delete TXS_GL[k]; }
  let gr = TXS_GL[rgb];
  if (!gr) { gr = TXS_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
// A picture that never changes, drawn once at twice the size into a little canvas and stamped from there: it covers the
// box (x - ox, y - oy, w, h); draw(g, a, b) draws it there. (Pictures with writing wait for the game's font.)
function txsStamp(c, key, x, y, w, h, ox, oy, draw, a, b) {
  let cv = TXS_SPR[key];
  if (!cv) {
    if (!txsFontOK()) { draw(c, a, b); return; }
    cv = TXS_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, a, b);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
// The same, with a night picture (darker and bluer) faded in by n (tall things stand against the night sky).
function txsStamp2(c, key, x, y, w, h, ox, oy, draw, a, b, n) {
  if (n < 0.98) txsStamp(c, key + 'd', x, y, w, h, ox, oy, draw, a, b);
  if (n > 0.02) {
    if (!TXS_SPR[key + 'n'] && txsFontOK()) {
      txsStamp(c, key + 'd', x, y, w, h, ox, oy, draw, a, b);
      const d = TXS_SPR[key + 'd'], cv = TXS_SPR[key + 'n'] = document.createElement('canvas'); cv.width = d.width; cv.height = d.height;
      const g = cv.getContext('2d'); g.drawImage(d, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(12,16,38,0.6)'; g.fillRect(0, 0, cv.width, cv.height);
    }
    const cv = TXS_SPR[key + 'n'];
    if (cv) { c.globalAlpha = n; c.drawImage(cv, x - ox, y - oy, w, h); c.globalAlpha = 1; }
  }
}
const txsOval = (P, x, y, rx, ry) => { P.moveTo(x + rx, y); P.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };
function txsStar(c, x, y, r, rot = 0) {   // a five-pointed star path (added to the current path)
  for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.42 : r; i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.closePath();
}

// ---- The sky (one picture for each weather) --------------------------------------------------------------------------
function txsMesas(r, span, base, step, wMin, wMax, hMin, hMax) {   // a row of mesas and buttes (sky picture x): outline, lit top, shady side, rock bands
  const P = new Path2D(), T = new Path2D(), S = new Path2D(), L = new Path2D();
  for (let x = -60 + r() * 80; x < span + 60; x += step * (0.7 + r() * 0.7)) {
    const butte = r() < 0.3, w = butte ? 28 + r() * 34 : wMin + r() * (wMax - wMin), h = butte ? hMax * (0.85 + r() * 0.3) : hMin + r() * (hMax - hMin), tal = 14 + r() * 26;
    const l = x - w / 2, rg = x + w / 2, top = base - h, foot = base - h * 0.34, pts = [l - tal, base, l - tal * 0.45, foot + (base - foot) * 0.45, l, foot, l + 2, top + 4, l + 5, top];
    for (let xx = l + 12; xx < rg - 10; xx += 10 + r() * 14) pts.push(xx, top + (r() < 0.3 ? 1.5 : 0));
    pts.push(rg - 5, top, rg - 2, top + 5, rg, foot, rg + tal * 0.45, foot + (base - foot) * 0.45, rg + tal, base);
    P.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) P.lineTo(pts[i], pts[i + 1]); P.closePath();
    T.rect(l + 3, top, w - 7, 2.6);
    const sx = rg - w * (butte ? 0.4 : 0.22);
    S.moveTo(sx, top); S.lineTo(rg - 5, top); S.lineTo(rg - 2, top + 5); S.lineTo(rg, foot); S.lineTo(rg + tal * 0.45, foot + (base - foot) * 0.45); S.lineTo(rg + tal, base);
    S.lineTo(sx + w * 0.06, base); S.lineTo(sx - 3, foot + 6); S.closePath();
    for (const q of [0.22, 0.45, 0.6]) { const y = top + h * q + (r() - 0.5) * 3; L.moveTo(l - 2, y); L.lineTo(rg + 2, y + (r() - 0.5) * 2); }
  }
  return { P, T, S, L };
}
function txsSkyPic(kind, bg, u20, sc, span) {   // the picture for one weather (made again when the dark changes a step or the view changes)
  let S = TXS_SPR['sky' + kind];
  if (!S || S.k !== u20 || S.sc !== sc || S.span !== span || S.bg !== bg) {
    const cv = S && S.sc === sc && S.span === span ? S.cv : document.createElement('canvas');
    cv.width = Math.ceil(span * sc); cv.height = Math.ceil((GROUND + 16) * sc);
    txsSkyArt(cv.getContext('2d'), bg, kind, u20 / 20, sc);
    S = TXS_SPR['sky' + kind] = { cv, k: u20, sc, span, bg };
  }
  return S.cv;
}
function txsMoonPic() {   // the moon, drawn once (so it fades in as one piece, craters and all)
  if (TXS_MOONC) return TXS_MOONC;
  const m = TXS_MOONC = document.createElement('canvas'); m.width = m.height = 200; const q = m.getContext('2d'); q.scale(2, 2); q.translate(50, 50);
  circle(q, 0, 0, 44, '#f6f2e2');
  q.fillStyle = '#e4dcc4'; circle(q, -14, -10, 9); circle(q, 15, 12, 7); circle(q, 8, -21, 4.4); circle(q, -19, 16, 4); circle(q, 22, -5, 3.2); circle(q, -2, 4, 5);
  q.fillStyle = 'rgba(255,255,255,0.4)'; circle(q, -5, 24, 2.6); circle(q, 26, 10, 2);
  return m;
}
function txsSkyArt(g, bg, kind, u, sc) {   // (u = how dark: 0 day, 1 night)
  g.setTransform(sc, 0, 0, sc, 0, 10 * sc);
  g.clearRect(-10, -20, g.canvas.width / sc + 20, GROUND + 40);
  const wd = g.canvas.width / sc + 2, D = TXS_SKYDEF[kind], cols = D[0].map((d, i) => txsLerp3(d, D[1][i], u)), hz = cols[3], day = 1 - u, ma = u * u;
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  TXS_STOPS.forEach((at, i) => sky.addColorStop(at, txsRgb(cols[i])));
  g.fillStyle = sky; g.fillRect(0, -10, wd, GROUND + 18);
  const [sx, sy] = TXS_SUN, [mx, my] = TXS_MOON;
  const disc = (x, y, R, a, inner, rgb, mid) => {   // a sun: a glow and a bright disc
    const gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.1, `rgba(${rgb},${0.9 * a})`); gr.addColorStop(0.16, `rgba(${rgb},${mid * a})`); gr.addColorStop(0.45, `rgba(${rgb},${0.12 * a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr; g.fillRect(x - R, y - R, R * 2, R * 2);
    if (inner) { g.globalAlpha = a * inner[1]; circle(g, x, y, inner[0], inner[2]); g.globalAlpha = 1; }
  };
  if (day > 0.02) {
    if (kind === 'clear') disc(sx, sy, 250, day, [24, 1, '#fffbea'], '255,248,220', 0.5);
    else if (kind === 'wind') disc(sx, sy, 190, 0.55 * day, [24, 0.75, '#fff4dc'], '255,236,196', 0.4);
    else if (kind === 'drystorm') disc(sx, sy + 46, 170, 0.6 * day, [30, 0.7, '#ffb266'], '255,150,74', 0.45);
    else disc(sx, sy, 220, 0.14 * day, null, '226,236,214', 0.3);
  }
  if (ma > 0.01 && kind !== 'storm') {   // the big moon (dim and orange through the dust)
    const a = (kind === 'clear' ? 1 : kind === 'wind' ? 0.6 : 0.5) * ma, hal = g.createRadialGradient(mx, my, 30, mx, my, 210);
    const hc = kind === 'drystorm' ? '240,150,90' : kind === 'wind' ? '230,210,180' : '210,224,255';
    hal.addColorStop(0, `rgba(${hc},${0.32 * a})`); hal.addColorStop(0.3, `rgba(${hc},${0.12 * a})`); hal.addColorStop(1, `rgba(${hc},0)`);
    g.fillStyle = hal; g.fillRect(mx - 210, my - 210, 420, 420);
    g.globalAlpha = a; g.drawImage(txsMoonPic(), mx - 44, my - 44, 88, 88);
    if (kind !== 'clear') { g.globalAlpha = 0.45 * a; circle(g, mx, my, 44, kind === 'drystorm' ? '#e0783a' : '#d8b890'); }
    g.globalAlpha = 1;
  }
  if (kind !== 'clear') {   // dust or murk lying low over the land
    const dc = kind === 'storm' ? txsLerp3([120, 134, 112], [30, 36, 34], u) : kind === 'wind' ? txsLerp3([226, 194, 140], [86, 70, 62], u) : txsLerp3([214, 130, 64], [92, 46, 26], u);
    const dg = g.createLinearGradient(0, GROUND - 200, 0, GROUND - 20);
    dg.addColorStop(0, txsRgb(dc, 0)); dg.addColorStop(1, txsRgb(dc, kind === 'storm' ? 0.35 : 0.55)); g.fillStyle = dg; g.fillRect(0, GROUND - 200, wd, 200);
  }
  const fog = TXS_FOG[kind];
  [[bg.mesas[0], fog[1]], [bg.mesas[1], fog[0]]].forEach(([R, f]) => {   // the mesas, far row then near row, hazy with the distance
    const col = key => txsRgb(txsLerp3(txsLerp3(TXS_MESA[key][0], TXS_MESA[key][1], u), hz, f));
    g.fillStyle = col('face'); g.fill(R.P);
    g.save(); g.clip(R.P); g.strokeStyle = col('line'); g.lineWidth = 1.3; g.stroke(R.L); g.restore();
    g.fillStyle = col('shade'); g.fill(R.S);
    g.fillStyle = col('top'); g.fill(R.T);
  });
  const hg = g.createLinearGradient(0, GROUND - 74, 0, GROUND - 22);   // haze at their feet
  hg.addColorStop(0, txsRgb(hz, 0)); hg.addColorStop(1, txsRgb(hz, 0.75)); g.fillStyle = hg; g.fillRect(0, GROUND - 74, wd, 92);
}

// ---- Clouds (made once: little pictures, a day one and a night one) ------------------------------------------------
function txsPuff(i, night) {   // a puffy fair-weather cloud (220 x 90)
  const key = 'puff' + i + (night ? 'n' : 'd');
  if (TXS_SPR[key]) return TXS_SPR[key];
  const cv = TXS_SPR[key] = document.createElement('canvas'); cv.width = 440; cv.height = 180;
  const g = cv.getContext('2d'), r = seeded(300 + i * 17); g.scale(2, 2);
  const top = night ? '#5a6490' : '#ffffff', bot = night ? '#363e64' : '#c4d2e4', B = new Path2D();
  const n = 5 + ((r() * 3) | 0), x0 = 30, x1 = 190;
  for (let k = 0; k < n; k++) { const u = k / (n - 1), x = lerp(x0 + 14, x1 - 14, u), rr = (16 + r() * 10) * (0.55 + 0.6 * Math.sin(u * Math.PI)); txsOval(B, x, 66 - rr * 0.7, rr, rr); }
  B.rect(x0 + 6, 52, x1 - x0 - 12, 18);
  g.fillStyle = bot; g.fill(B);
  g.save(); g.translate(0, -5); g.fillStyle = top; g.fill(B); g.restore();
  g.fillStyle = night ? 'rgba(130,140,180,0.3)' : 'rgba(255,255,255,0.8)'; g.beginPath();
  for (let k = 0; k < 3; k++) { const x = lerp(x0 + 30, x1 - 40, r()), y = 34 + r() * 10; g.moveTo(x + 9, y); g.ellipse(x, y, 9, 5, 0, 0, Math.PI * 2); }
  g.fill();
  return cv;
}
const TXS_DECKW = 1400;
// The storm's cloud deck (kind 'storm' or 'dry', TXS_DECKW x 250) and the ragged scud racing under it (TXS_DECKW x 120).
// Drawn at the screen's size (they're soft), the same at both ends so they tile.
function txsDeck(kind, night, scud) {
  const key = (scud ? 'scud' : 'deck') + kind + (night ? 'n' : 'd');
  if (TXS_SPR[key]) return TXS_SPR[key];
  const hgt = scud ? 120 : 250, cv = TXS_SPR[key] = document.createElement('canvas'); cv.width = TXS_DECKW; cv.height = hgt;
  const g = cv.getContext('2d'), r = seeded(scud ? 913 : 517), dry = kind === 'dry';
  const C = dry ? { base: [[112, 62, 40], [34, 16, 12]], under: [[72, 36, 24], [20, 10, 8]], lit: [[214, 132, 66], [96, 44, 22]] }
    : { base: [[72, 84, 80], [20, 24, 26]], under: [[44, 54, 52], [10, 12, 14]], lit: [[124, 140, 128], [40, 46, 50]] };
  const col = k => txsRgb(C[k][night ? 1 : 0]);
  const blob = (P, x, y, rx, ry) => { for (const dx of [-TXS_DECKW, 0, TXS_DECKW]) if (x + dx + rx > -2 && x + dx - rx < TXS_DECKW + 2) txsOval(P, x + dx, y, rx, ry); };
  const rows = scud ? [[50, 40, 70, 40, 0.6]] : [[30, 36, 56, 34, 0], [78, 30, 48, 30, 1], [118, 26, 40, 26, 2], [150, 22, 34, 20, 3]];   // [y, size, step, wobble, row]
  if (!scud) { g.fillStyle = col('base'); g.fillRect(0, 0, TXS_DECKW, 96); }
  for (const [y0, sz, step, wob, row] of rows) {   // row by row, top to bottom: each billow dark underneath, lit on its top edge
    const U = new Path2D(), Lt = new Path2D(), B = new Path2D();
    for (let x = r() * step; x < TXS_DECKW; x += step * (0.6 + r() * 0.8)) {
      if (scud && r() < 0.35) { x += step * 2; continue; }   // (the scud is ragged: gaps)
      const y = y0 + (r() - 0.5) * wob, rx = sz * (0.8 + r() * 0.6) * (scud ? 1.3 : 1), ry = rx * (scud ? 0.16 : 0.72);
      blob(U, x + 3, y + ry * 0.35, rx * 1.02, ry); blob(Lt, x - rx * 0.12, y - ry * 0.16, rx * 0.96, ry * 0.95); blob(B, x + rx * 0.05, y + ry * 0.06, rx * 0.97, ry * 0.94);
    }
    g.globalAlpha = scud ? 0.85 : 1; g.fillStyle = col('under'); g.fill(U);
    g.globalAlpha = (scud ? 0.5 : 0.75) * (dry ? 1 : 0.8); g.fillStyle = col('lit'); g.fill(Lt);
    g.globalAlpha = scud ? 0.9 : 1; g.fillStyle = col(row > 1 || scud ? 'under' : 'base'); if (!scud && row > 1) { g.fillStyle = txsRgb(txsLerp3(C.base[night ? 1 : 0], C.under[night ? 1 : 0], (row - 1) * 0.35)); } g.fill(B);
    g.globalAlpha = 1;
  }
  if (!scud) { const sh = g.createLinearGradient(0, 0, 0, 80); sh.addColorStop(0, 'rgba(0,0,0,0.28)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(0, 0, TXS_DECKW, 80); }
  return cv;
}
function txsDustWall(night) {   // a rolling wall of dust far away (TXS_DECKW x 130), for the wind and the dry storm
  const key = 'dustwall' + (night ? 'n' : 'd');
  if (TXS_SPR[key]) return TXS_SPR[key];
  const cv = TXS_SPR[key] = document.createElement('canvas'); cv.width = TXS_DECKW; cv.height = 130;
  const g = cv.getContext('2d'), r = seeded(771), P = new Path2D(), H = new Path2D();
  for (let x = 0; x < TXS_DECKW; x += 22 + r() * 28) {
    const y = 60 + r() * 30, rr = 22 + r() * 30;
    for (const dx of [-TXS_DECKW, 0, TXS_DECKW]) { txsOval(P, x + dx, y, rr * 1.3, rr); txsOval(H, x + dx - rr * 0.3, y - rr * 0.45, rr * 0.6, rr * 0.3); }
  }
  P.rect(0, 70, TXS_DECKW, 60);
  g.fillStyle = night ? '#4a3a36' : '#b88a5a'; g.fill(P);
  g.globalAlpha = 0.45; g.fillStyle = night ? '#6a5650' : '#e0b882'; g.fill(H); g.globalAlpha = 1;
  return cv;
}

// ---- Far away: the prairie with oil pumpjacks, cattle and telephone poles ------------------------------------------
const TXS_PUMPS = [[58, 1.2, 0], [252, 1.05, 1.7], [436, 1.35, 0.6], [604, 1.1, 2.4], [792, 1.3, 1.1], [978, 1.15, 2.9], [1164, 1.3, 0.3]];   // far layer x, size, phase
function txsPumpjack(c, x, base, s, t, ph) {   // an oil pumpjack nodding: the walking beam rocks on its A-frame, the crank turns
  const a = Math.sin(t * 1.5 + ph) * 0.24, px = x, py = base - 22 * s, ca = t * 1.5 + ph;
  const hx = px + Math.cos(a) * 18 * s, hy = py + Math.sin(a) * 18 * s, tx = px - Math.cos(a) * 15 * s, ty = py - Math.sin(a) * 15 * s;
  const kx = x - 15 * s, ky = base - 8 * s, pinx = kx + Math.cos(ca) * 4.5 * s, piny = ky + Math.sin(ca) * 4.5 * s;
  c.beginPath();
  c.rect(x - 22 * s, base - 2 * s, 46 * s, 2.4 * s);   // the skid
  c.moveTo(px - 7 * s, base); c.lineTo(px, py); c.lineTo(px + 7 * s, base); c.lineTo(px + 5 * s, base); c.lineTo(px, py + 4 * s); c.lineTo(px - 5 * s, base); c.closePath();   // the A-frame
  c.moveTo(kx + 4.5 * s, ky); c.arc(kx, ky, 4.5 * s, 0, Math.PI * 2);   // the crank
  c.moveTo(hx, hy - 4 * s); c.quadraticCurveTo(hx + 6 * s, hy, hx, hy + 6 * s); c.lineTo(hx - 1.5 * s, hy - 3 * s); c.closePath();   // the horse's head
  c.rect(x + 18 * s, base - 5 * s, 4 * s, 5 * s);   // the wellhead
  c.fill();
  c.lineWidth = 2.2 * s; c.beginPath(); c.moveTo(tx, ty); c.lineTo(hx, hy); c.stroke();   // the beam
  c.lineWidth = 1 * s; c.beginPath(); c.moveTo(tx, ty); c.lineTo(pinx, piny); c.moveTo(hx + 1 * s, hy + 5 * s); c.lineTo(x + 20 * s, base - 5 * s); c.stroke();   // the pitman arm, the polished rod
}
function txsCow(P, x, base, s, dir) {   // a little longhorn far away, grazing (Path2D)
  txsOval(P, x, base - 5 * s, 6 * s, 3 * s);
  txsOval(P, x + dir * 6.5 * s, base - 3.4 * s, 2 * s, 1.6 * s);
  for (const lx of [-4, -2, 2, 4]) P.rect(x + lx * s - 0.5 * s, base - 3 * s, 1 * s, 3 * s);
  P.rect(x + dir * 5.4 * s - 3 * s, base - 5.4 * s, 6 * s, 0.7 * s);   // the long horns
}

// ---- The town (middle layer): little pictures, a day one and a night one ----------------------------------------------
// [x (middle layer), kind, picture width, height, x of its anchor in it, y of the ground in it]
const TXS_TOWN = [[70, 'chapel', 200, 120, 100, 112], [300, 'tower', 120, 196, 60, 190], [412, 'store', 130, 100, 64, 94], [548, 'bbq', 170, 130, 74, 118],
  [704, 'taco', 130, 100, 60, 92], [832, 'chili', 150, 90, 74, 82], [930, 'rodeo', 270, 130, 30, 120], [1262, 'barn', 140, 110, 66, 104]];
function txsChapelArt(g, X) {   // the little adobe mission chapel: a curvy front with a bell in its arch, the long hall behind it
  const b = TXS_MB;
  fillRR(g, X - 92, b - 13, 30, 13, 3, '#dcbc8e'); g.fillStyle = '#c4a072'; g.fillRect(X - 92, b - 4, 30, 4);   // a low adobe wall
  g.fillStyle = '#5a9a4a'; g.beginPath(); txsOval(g, X - 80, b - 19, 5, 6.5); txsOval(g, X - 74, b - 24, 4, 5.5); txsOval(g, X - 71, b - 16, 4.5, 5); g.fill();   // a prickly pear on it
  fillRR(g, X - 8, b - 50, 76, 50, 4, '#dbb98a');   // the hall
  g.fillStyle = '#c29a6c'; g.fillRect(X + 52, b - 50, 16, 50);
  g.fillStyle = '#eccfa2'; g.fillRect(X - 8, b - 50, 76, 3);
  g.fillStyle = '#6a4426'; for (let x = X - 2; x < X + 64; x += 9) g.fillRect(x, b - 43, 4.5, 3);   // the beam ends sticking out
  for (const wx of [X + 12, X + 36]) { fillRR(g, wx - 4.5, b - 34, 9, 16, 4.5, '#5a3a26'); }
  // the front: a curvy top with an arch for the bell
  const l = X - 62, r = X - 4, c = (l + r) / 2;
  g.fillStyle = '#ebd3a8'; g.beginPath(); g.moveTo(l, b); g.lineTo(l, b - 60); g.quadraticCurveTo(l, b - 68, l + 7, b - 70);
  g.bezierCurveTo(c - 16, b - 72, c - 14, b - 90, c - 6, b - 94); g.lineTo(c + 6, b - 94); g.bezierCurveTo(c + 14, b - 90, c + 16, b - 72, r - 7, b - 70);
  g.quadraticCurveTo(r, b - 68, r, b - 60); g.lineTo(r, b); g.closePath(); g.fill();
  g.fillStyle = '#d2b282'; g.fillRect(r - 6, b - 64, 6, 64);   // its shady edge
  g.fillStyle = '#e2c494'; g.beginPath(); g.moveTo(l - 6, b); g.lineTo(l - 1, b - 30); g.lineTo(l + 2, b - 30); g.lineTo(l + 2, b); g.closePath(); g.fill();   // buttresses
  g.beginPath(); g.moveTo(r + 6, b); g.lineTo(r + 1, b - 30); g.lineTo(r - 2, b - 30); g.lineTo(r - 2, b); g.closePath(); g.fill();
  fillRR(g, c - 7, b - 88, 14, 18, 7, '#4a3020');   // the bell's arch (the bell is live)
  g.fillStyle = '#d2b282'; g.fillRect(c - 9, b - 70, 18, 2.4);
  fillRR(g, c - 10, b - 32, 20, 32, 10, '#7a4a28');   // the big wooden door
  g.fillStyle = '#5a3420'; g.fillRect(c - 0.8, b - 30, 1.6, 30); for (const y of [b - 22, b - 12]) g.fillRect(c - 9, y, 18, 1.4);
  g.fillStyle = '#c8a050'; circle(g, c + 3, b - 14, 1.3); circle(g, c - 3, b - 14, 1.3);
  circle(g, c, b - 50, 6, '#c29a6c'); circle(g, c, b - 50, 4.4, '#5a3a26');   // the round window
}
function txsTowerArt(g, X) {   // the water tower: four legs, the tank with a big lone star, a catwalk, a pointy roof
  const b = TXS_MB, tb = b - 116, tt = tb - 58;
  g.strokeStyle = '#686c72'; g.lineWidth = 2; g.beginPath(); g.moveTo(X - 12, b); g.lineTo(X - 9, tb); g.moveTo(X + 12, b); g.lineTo(X + 9, tb); g.stroke();   // the legs at the back
  g.strokeStyle = '#7a7e84'; g.lineWidth = 3; g.beginPath();
  for (const [x0, x1] of [[-30, -21], [30, 21]]) { g.moveTo(X + x0, b); g.lineTo(X + x1, tb); }
  g.stroke();
  g.strokeStyle = '#9a9ea4'; g.lineWidth = 1.2; g.beginPath();   // braces
  for (let k = 0; k < 4; k++) {
    const y0 = b - k * 29, y1 = y0 - 29, w0 = lerp(30, 21, k / 4), w1 = lerp(30, 21, (k + 1) / 4);
    g.moveTo(X - w0, y0); g.lineTo(X + w1, y1); g.moveTo(X + w0, y0); g.lineTo(X - w1, y1); g.moveTo(X - w1, y1); g.lineTo(X + w1, y1);
  }
  g.stroke();
  g.strokeStyle = '#8a8e94'; g.lineWidth = 0.8; g.beginPath(); for (let y = b - 6; y > tb; y -= 6) { const w = lerp(27, 19, (b - y) / (b - tb)); g.moveTo(X + w - 3, y); g.lineTo(X + w + 1, y); } g.stroke();   // the ladder
  // the tank: shiny silver, a rounded bottom
  const tk = g.createLinearGradient(X - 38, 0, X + 38, 0);
  tk.addColorStop(0, '#b8c0c8'); tk.addColorStop(0.3, '#eef2f4'); tk.addColorStop(0.7, '#cfd5da'); tk.addColorStop(1, '#98a0a8');
  g.fillStyle = tk; g.beginPath(); g.moveTo(X - 38, tt); g.lineTo(X + 38, tt); g.lineTo(X + 38, tb - 6); g.quadraticCurveTo(X, tb + 12, X - 38, tb - 6); g.closePath(); g.fill();
  g.fillStyle = 'rgba(90,100,110,0.3)'; for (const sx of [-27, 27]) g.fillRect(X + sx, tt + 2, 0.8, tb - tt - 8);
  // the roof: a cone with a ball on top
  g.fillStyle = '#a8b0b8'; g.beginPath(); g.moveTo(X - 41, tt + 1); g.lineTo(X, tt - 22); g.lineTo(X + 41, tt + 1); g.closePath(); g.fill();
  g.fillStyle = '#c8ced4'; g.beginPath(); g.moveTo(X - 41, tt + 1); g.lineTo(X, tt - 22); g.lineTo(X - 6, tt + 1); g.closePath(); g.fill();
  circle(g, X, tt - 23, 3, '#8a9098');
  // the lone star
  g.beginPath(); txsStar(g, X, tt + 24, 19); g.fillStyle = '#c8901a'; g.fill();
  g.beginPath(); txsStar(g, X, tt + 24, 16.5); g.fillStyle = '#ffcf3a'; g.fill();
  g.beginPath(); g.moveTo(X, tt + 7.5); g.lineTo(X + 3.9, tt + 18.6); g.lineTo(X, tt + 24); g.closePath(); g.fillStyle = '#ffe48a'; g.fill();
  // the catwalk round the bottom of the tank
  g.fillStyle = '#6a6e74'; g.fillRect(X - 45, tb - 5, 90, 2.6);
  g.strokeStyle = '#6a6e74'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(X - 45, tb - 14); g.lineTo(X + 45, tb - 14);
  for (let x = X - 45; x <= X + 45; x += 11.25) { g.moveTo(x, tb - 14); g.lineTo(x, tb - 3); } g.stroke();
  g.fillStyle = '#5a5e64'; g.fillRect(X + 44, tb - 40, 1.6, 36);   // the windsock's pole (the sock is live)
}
function txsStoreArt(g, X) {   // the GENERAL STORE: a wooden false front, a porch, barrels
  const b = TXS_MB;
  g.fillStyle = '#9a6a42'; g.fillRect(X - 46, b - 54, 92, 54);   // the building
  g.fillStyle = '#b07a4a'; g.beginPath(); g.moveTo(X - 50, b); g.lineTo(X - 50, b - 74); g.lineTo(X - 44, b - 74); g.lineTo(X - 44, b - 80); g.lineTo(X + 44, b - 80); g.lineTo(X + 44, b - 74); g.lineTo(X + 50, b - 74); g.lineTo(X + 50, b); g.closePath(); g.fill();
  g.fillStyle = '#946238'; for (let y = b - 74; y < b; y += 5) g.fillRect(X - 50, y, 100, 0.8);
  g.fillStyle = '#6a4024'; g.fillRect(X - 52, b - 82, 104, 3);
  fillRR(g, X - 42, b - 72, 84, 22, 2, '#f4e6c2'); g.strokeStyle = '#6a4024'; g.lineWidth = 1.4; rr(g, X - 42, b - 72, 84, 22, 2); g.stroke();
  if (txsFontOK()) { text(g, 'GENERAL', X, b - 66, { size: 8, color: '#9a2a1a' }); text(g, 'STORE', X, b - 56.5, { size: 8, color: '#9a2a1a' }); }
  g.fillStyle = '#4a3a30'; g.fillRect(X - 40, b - 36, 16, 18); g.fillRect(X + 24, b - 36, 16, 18);   // windows (lit at night: live)
  g.fillStyle = '#f0e0c0'; g.fillRect(X - 41, b - 37, 18, 1.6); g.fillRect(X + 23, b - 37, 18, 1.6); g.fillRect(X - 41, b - 19, 18, 1.6); g.fillRect(X + 23, b - 19, 18, 1.6);
  fillRR(g, X - 8, b - 34, 16, 32, 1.5, '#6a4024'); g.fillStyle = '#4a3a30'; g.fillRect(X - 5, b - 30, 10, 10);
  g.fillStyle = '#7a6e64'; g.beginPath(); g.moveTo(X - 56, b - 38); g.lineTo(X + 56, b - 38); g.lineTo(X + 54, b - 44); g.lineTo(X - 54, b - 44); g.closePath(); g.fill();   // the porch roof
  g.fillStyle = '#9a8e84'; for (let x = X - 52; x < X + 54; x += 6) g.fillRect(x, b - 44, 1.2, 6);
  g.fillStyle = '#6a4a2e'; for (const px of [X - 52, X - 18, X + 16, X + 50]) g.fillRect(px - 1.5, b - 38, 3, 36);
  g.fillStyle = '#8a6040'; g.fillRect(X - 56, b - 4, 112, 4);
  for (const bx of [X + 33, X + 41]) { fillRR(g, bx - 4, b - 15, 8, 11, 2, '#8a5a30'); g.fillStyle = '#5a5a5a'; g.fillRect(bx - 4, b - 13, 8, 1); g.fillRect(bx - 4, b - 7, 8, 1); }
  g.fillStyle = '#7a5434'; g.fillRect(X - 34, b - 12, 18, 2.4); g.fillRect(X - 33, b - 10, 2, 6); g.fillRect(X - 19, b - 10, 2, 6);   // a bench
}
function txsBBQArt(g, X) {   // the BBQ JOINT: a red shack with a big BBQ sign on the roof, a brick chimney, a smoker trailer
  const b = TXS_MB;
  g.fillStyle = '#7a2a22'; g.fillRect(X + 16, b - 96, 12, 50); g.fillStyle = '#5a1e18'; for (let y = b - 94; y < b - 46; y += 5) for (let x = X + 16 + ((y / 5) % 2 ? 0 : 3); x < X + 27; x += 6) g.fillRect(x, y, 4.4, 0.9);   // the chimney
  g.fillStyle = '#4a4040'; g.fillRect(X + 14, b - 99, 16, 3);
  g.fillStyle = '#b03a2a'; g.fillRect(X - 56, b - 48, 92, 48);   // the shack
  g.fillStyle = '#8a2c20'; for (let x = X - 52; x < X + 36; x += 6) g.fillRect(x, b - 48, 1, 48);
  g.fillStyle = '#f2ead8'; g.fillRect(X - 56, b - 48, 92, 2); g.fillRect(X - 56, b - 48, 2, 48); g.fillRect(X + 34, b - 48, 2, 48);
  g.fillStyle = '#6e625a'; g.beginPath(); g.moveTo(X - 62, b - 46); g.lineTo(X - 40, b - 60); g.lineTo(X + 20, b - 60); g.lineTo(X + 42, b - 46); g.closePath(); g.fill();   // the tin roof
  g.fillStyle = '#8a7e74'; for (let x = X - 54; x < X + 36; x += 6) g.fillRect(x, b - 58, 1.2, 12);
  g.fillStyle = '#4a3a30'; g.fillRect(X - 48, b - 36, 18, 16); g.fillRect(X + 6, b - 36, 18, 16);   // windows (lit at night: live)
  g.fillStyle = '#f2ead8'; g.fillRect(X - 49, b - 37, 20, 1.5); g.fillRect(X + 5, b - 37, 20, 1.5);
  fillRR(g, X - 20, b - 34, 16, 34, 1.5, '#5a3a24'); circle(g, X - 7, b - 17, 1.2, '#c8a050');
  // the big sign on the roof: BBQ with flames
  g.fillStyle = '#5a3a24'; g.fillRect(X - 30, b - 72, 3, 14); g.fillRect(X + 4, b - 72, 3, 14);
  fillRR(g, X - 44, b - 92, 64, 26, 4, '#f6e6c0'); g.strokeStyle = '#c0281a'; g.lineWidth = 2.4; rr(g, X - 44, b - 92, 64, 26, 4); g.stroke();
  g.fillStyle = '#ff8a1a'; for (const fx of [X - 37, X + 13]) { g.beginPath(); g.moveTo(fx - 4, b - 71); g.quadraticCurveTo(fx - 5, b - 80, fx, b - 87); g.quadraticCurveTo(fx + 1, b - 80, fx + 4, b - 77); g.quadraticCurveTo(fx + 5, b - 74, fx + 4, b - 71); g.closePath(); g.fill(); }
  if (txsFontOK()) text(g, 'BBQ', X - 12, b - 78.5, { size: 15, color: '#c0281a', stroke: '#5a1008', lw: 1.6 });
  // a smoker trailer outside
  const sx = X + 58;
  g.fillStyle = '#2a2828'; fillRR(g, sx - 18, b - 26, 36, 14, 7, '#2a2828'); g.fillStyle = '#444042'; g.fillRect(sx - 16, b - 24, 32, 2);
  g.fillStyle = '#2a2828'; g.fillRect(sx + 12, b - 44, 4, 20); g.fillRect(sx + 11, b - 46, 6, 2.4);
  g.strokeStyle = '#3a3636'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(sx - 18, b - 14); g.lineTo(sx - 28, b - 6); g.stroke();
  circle(g, sx, b - 7, 6, '#1e1e20'); circle(g, sx, b - 7, 2, '#7a7a80');
  fillRR(g, X - 84, b - 14, 24, 3, 1, '#8a6a44'); g.fillStyle = '#7a5a3a'; g.fillRect(X - 82, b - 11, 2, 11); g.fillRect(X - 64, b - 11, 2, 11); g.fillRect(X - 86, b - 6, 28, 2);   // a picnic table
}
function txsTacoArt(g, X) {   // the TACO TRUCK: cream and teal, a striped awning, TACOS on its side, a giant taco on the roof
  const b = TXS_MB;
  fillRR(g, X - 50, b - 58, 82, 48, 5, '#f4efe0');   // the box
  g.fillStyle = '#2aa89a'; g.fillRect(X - 50, b - 26, 82, 16);
  g.fillStyle = '#ff7a2a'; g.fillRect(X - 50, b - 29, 82, 3);
  g.fillStyle = '#2aa89a'; g.beginPath(); g.moveTo(X + 32, b - 10); g.lineTo(X + 32, b - 46); g.lineTo(X + 44, b - 46); g.lineTo(X + 54, b - 30); g.lineTo(X + 56, b - 10); g.closePath(); g.fill();   // the cab
  g.fillStyle = '#a8dcec'; g.beginPath(); g.moveTo(X + 36, b - 43); g.lineTo(X + 43, b - 43); g.lineTo(X + 51, b - 31); g.lineTo(X + 36, b - 31); g.closePath(); g.fill();
  g.fillStyle = '#ffe9a0'; g.fillRect(X + 52, b - 22, 4, 4);
  g.fillStyle = '#3a3030'; g.fillRect(X - 40, b - 50, 46, 18);   // the serving window (lit at night: live)
  g.fillStyle = '#9a9a9a'; g.fillRect(X - 42, b - 32, 50, 2.4);
  for (let i = 0; i < 9; i++) {   // the awning, red and white stripes, with a scalloped edge
    g.fillStyle = i % 2 ? '#ffffff' : '#e8382a'; const x = X - 44 + i * 6;
    g.beginPath(); g.moveTo(x, b - 56); g.lineTo(x + 6, b - 56); g.lineTo(x + 7, b - 49); g.arc(x + 3.5, b - 49, 3.5, 0, Math.PI); g.closePath(); g.fill();
  }
  if (txsFontOK()) text(g, 'TACOS', X - 12, b - 17.5, { size: 10, color: '#ffe36b', stroke: '#14524a', lw: 2 });
  for (const wx of [X - 32, X + 38]) { circle(g, wx, b - 8, 7.5, '#1e1e22'); circle(g, wx, b - 8, 2.6, '#9a9aa0'); }
  // a giant taco on the roof
  const tx = X - 14, ty = b - 60;
  g.fillStyle = '#7ac04a'; g.beginPath(); g.arc(tx, ty, 13, Math.PI, 0); g.fill();
  g.fillStyle = '#e83a2a'; circle(g, tx - 5, ty - 9, 2.2); circle(g, tx + 4, ty - 10, 2.2); circle(g, tx + 9, ty - 5, 1.8);
  g.fillStyle = '#f2c44a'; g.beginPath(); g.arc(tx, ty, 13, Math.PI, 0); g.lineTo(tx + 10, ty); g.arc(tx, ty, 10, 0, Math.PI, true); g.closePath(); g.fill();
  g.fillStyle = '#f6d878'; g.beginPath(); g.arc(tx, ty, 13, Math.PI, Math.PI * 1.4); g.lineTo(tx - 8, ty - 6); g.arc(tx, ty, 10, Math.PI * 1.4, Math.PI, true); g.closePath(); g.fill();
  g.fillStyle = '#7a7a80'; g.fillRect(tx - 1, ty, 2, 2.5);
}
function txsChiliArt(g, X) {   // the CHILI COOK-OFF: a banner on two poles, a big pot on a burner, a picnic table
  const b = TXS_MB;
  g.fillStyle = '#7a5a3a'; g.fillRect(X - 62, b - 66, 3, 66); g.fillRect(X + 59, b - 66, 3, 66);
  g.fillStyle = '#c8281e'; g.beginPath(); g.moveTo(X - 58, b - 64); g.lineTo(X + 58, b - 64); g.lineTo(X + 58, b - 46); g.quadraticCurveTo(X, b - 42, X - 58, b - 46); g.closePath(); g.fill();
  g.strokeStyle = '#ffd23f'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(X - 56, b - 62); g.lineTo(X + 56, b - 62); g.moveTo(X - 56, b - 47.5); g.quadraticCurveTo(X, b - 44, X + 56, b - 47.5); g.stroke();
  if (txsFontOK()) text(g, 'CHILI COOK-OFF', X, b - 54.5, { size: 7.5, color: '#ffe06a', stroke: '#6a1008', lw: 1.4 });
  for (const [px, d] of [[X - 66, -1], [X + 66, 1]]) {   // a chili pepper on each pole
    g.fillStyle = '#d82a1a'; g.beginPath(); g.moveTo(px, b - 70); g.quadraticCurveTo(px + d * 7, b - 66, px + d * 3, b - 56); g.quadraticCurveTo(px - d * 1, b - 64, px - d * 2, b - 69); g.closePath(); g.fill();
    g.fillStyle = '#3a8a2a'; g.fillRect(px - 2, b - 73, 4, 3);
  }
  g.fillStyle = '#4a4a50'; g.fillRect(X - 30, b - 8, 2, 8); g.fillRect(X - 14, b - 8, 2, 8);   // the burner
  fillRR(g, X - 34, b - 24, 26, 16, 3, '#5a5a62'); g.fillStyle = '#7a7a84'; g.fillRect(X - 36, b - 25, 30, 2.4);
  g.fillStyle = '#9a2a14'; g.fillRect(X - 33, b - 24, 24, 2);
  fillRR(g, X + 6, b - 15, 34, 3, 1, '#8a6a44'); g.fillStyle = '#7a5a3a'; g.fillRect(X + 8, b - 12, 2, 12); g.fillRect(X + 36, b - 12, 2, 12); g.fillRect(X + 4, b - 6, 38, 2);   // the table
  g.fillStyle = '#e83a2a'; for (let x = X + 8; x < X + 40; x += 6) g.fillRect(x, b - 15, 3, 3);   // its checked cloth
}
function txsRodeoArt(g, X) {   // the RODEO ARENA: bleachers, the white board fence, the arch sign with a star, floodlights
  const b = TXS_MB;
  for (let k = 0; k < 5; k++) {   // the bleachers, stepping up
    const y = b - 12 - k * 9, x0 = X + 14 + k * 6, x1 = X + 206 - k * 6;
    g.fillStyle = '#8a7c6c'; g.fillRect(x0, y - 9, x1 - x0, 9); g.fillStyle = '#b4a690'; g.fillRect(x0, y - 9, x1 - x0, 2.4);
  }
  g.fillStyle = '#5a5048'; for (let x = X + 20; x < X + 204; x += 20) g.fillRect(x, b - 14, 2, 14);
  g.fillStyle = '#6a5a4a'; g.fillRect(X + 18, b - 56, 4, 44); g.fillRect(X + 198, b - 56, 4, 44);
  g.fillStyle = '#7a5a3a'; g.fillRect(X + 64, b - 90, 5, 90); g.fillRect(X + 152, b - 90, 5, 90);   // the arch's posts
  g.fillStyle = '#8a5a32'; g.beginPath(); g.moveTo(X + 58, b - 72); g.lineTo(X + 58, b - 86); g.quadraticCurveTo(X + 110, b - 104, X + 162, b - 86); g.lineTo(X + 162, b - 72); g.quadraticCurveTo(X + 110, b - 86, X + 58, b - 72); g.closePath(); g.fill();
  g.strokeStyle = '#5a3a20'; g.lineWidth = 1.4; g.stroke();
  if (txsFontOK()) text(g, 'RODEO', X + 110, b - 85, { size: 12, color: '#fff2c8', stroke: '#4a2a14', lw: 2 });
  g.beginPath(); txsStar(g, X + 110, b - 103, 8); g.fillStyle = '#c8901a'; g.fill(); g.beginPath(); txsStar(g, X + 110, b - 103, 6.5); g.fillStyle = '#ffcf3a'; g.fill();
  for (const [lx, h] of [[X + 2, 110], [X + 232, 110]]) {   // floodlight poles (their lamps light up at night: live)
    g.fillStyle = '#6a6e74'; g.fillRect(lx - 1.5, b - h, 3, h);
    g.fillStyle = '#4a4e54'; g.fillRect(lx - 10, b - h - 6, 20, 7); g.fillStyle = '#d8dce0'; for (const dx of [-7, -2, 3]) g.fillRect(lx + dx, b - h - 1, 4, 2);
  }
  // the white board fence in front
  g.fillStyle = '#ebe4d6'; for (let x = X - 6; x <= X + 236; x += 22) g.fillRect(x, b - 30, 3.2, 30);
  for (const y of [b - 28, b - 19, b - 10]) { g.fillStyle = '#f4eee2'; g.fillRect(X - 8, y, 246, 3.4); g.fillStyle = '#c4bcaa'; g.fillRect(X - 8, y + 2.6, 246, 0.8); }
}
function txsBarnArt(g, X) {   // a red barn and round hay bales
  if (typeof farmBarn === 'function') farmBarn(g, X - 48, TXS_MB, 0.86);
  for (const [hx, r] of [[X + 56, 10], [X + 44, 9]]) { circle(g, hx, TXS_MB - r, r, '#d8b860'); g.strokeStyle = '#b8984a'; g.lineWidth = 1; g.beginPath(); g.arc(hx, TXS_MB - r, r * 0.55, 0, Math.PI * 2); g.stroke(); }
}
const TXS_ART = { chapel: txsChapelArt, tower: txsTowerArt, store: txsStoreArt, bbq: txsBBQArt, taco: txsTacoArt, chili: txsChiliArt, rodeo: txsRodeoArt, barn: txsBarnArt };
function txsTownLive(c, kind, X, t, n, wx) {   // what moves and what lights up at night, on top of the pictures
  const b = TXS_MB, ws = clamp(Math.abs(wx.wind) + 0.15, 0, 1.2), dir = wx.wind < -0.05 ? -1 : 1, lit = n > 0.05;
  const win = (x, y, w, h) => { c.fillStyle = lit ? `rgba(255,206,120,${clamp(n * 1.4, 0, 1)})` : 'rgba(0,0,0,0)'; if (lit) c.fillRect(x, y, w, h); };
  const glowOn = (x, y, rx, ry, a, rgb) => { if (!lit) return; c.save(); c.globalCompositeOperation = 'lighter'; txsGlow(c, x, y, rx, ry, a * n, rgb); c.restore(); };
  if (kind === 'chapel') {   // the bell swings in the wind
    const c0 = X - 33, a = Math.sin(t * (2 + ws)) * (0.08 + 0.4 * ws * ws);
    c.save(); c.translate(c0, b - 87); c.rotate(a); c.fillStyle = '#b08a3a'; c.beginPath(); c.moveTo(-5, 12); c.quadraticCurveTo(-5, 2, 0, 1.5); c.quadraticCurveTo(5, 2, 5, 12); c.closePath(); c.fill();
    c.fillStyle = '#7a5a20'; c.fillRect(-0.8, 0, 1.6, 2); circle(c, 0, 12.5, 1.4); c.restore();
    if (lit) { c.fillStyle = `rgba(255,206,120,${clamp(n * 1.4, 0, 1)})`; circle(c, c0, b - 50, 4.4); for (const wx2 of [X + 12, X + 36]) win(wx2 - 3.5, b - 31, 7, 12); glowOn(c0, b - 50, 22, 18, 0.5, '255,190,100'); }
  } else if (kind === 'tower') {   // the windsock, and a red light on top at night
    const tb = b - 116, px = X + 45, py = tb - 38, sw = clamp(Math.abs(wx.wind) * 1.1 + 0.08, 0, 1), flap = Math.sin(t * (6 + 8 * sw)) * (1 - sw * 0.6);
    const L = 9 + 15 * sw, dy = (1 - sw) * 12;
    for (let i = 0; i < 4; i++) {   // the sock: orange and white bands, droopy in a breeze, straight out in the wind
      const u0 = i / 4, u1 = (i + 1) / 4, x0 = px + dir * L * u0, x1 = px + dir * L * u1, y0 = py + dy * u0 * u0 + flap * 1.5 * u0, y1 = py + dy * u1 * u1 + flap * 1.5 * u1, h0 = 3.4 - 1.4 * u0, h1 = 3.4 - 1.4 * u1;
      c.fillStyle = i % 2 ? '#f4f0e8' : '#ff6a2a'; c.beginPath(); c.moveTo(x0, y0 - h0); c.lineTo(x1, y1 - h1); c.lineTo(x1, y1 + h1); c.lineTo(x0, y0 + h0); c.closePath(); c.fill();
    }
    if (lit) { const on = Math.sin(t * 3) > 0.3, ly = tb - 58 - 27; circle(c, X, ly, 2.2, on ? '#ff3a2a' : '#7a2a24'); if (on) glowOn(X, ly, 12, 12, 0.8, '255,60,40'); }
  } else if (kind === 'store') {
    if (lit) { win(X - 40, b - 36, 16, 18); win(X + 24, b - 36, 16, 18); glowOn(X, b - 26, 70, 26, 0.45, '255,190,100'); }
  } else if (kind === 'bbq') {   // the chimney smokes (it's always cooking), the smoker trailer a little too
    c.fillStyle = lit ? 'rgba(150,150,170,0.28)' : 'rgba(226,222,216,0.42)'; c.beginPath();
    for (let i = 0; i < 7; i++) { const u = txsWrap(t * 0.22 + i / 7, 1), sx = X + 22 + dir * u * (20 + 50 * ws) + Math.sin(t + i * 2) * 3 * u, sy = b - 100 - u * (90 - 40 * ws), r = 4 + u * 13; c.moveTo(sx + r, sy); c.arc(sx, sy, r, 0, Math.PI * 2); }
    for (let i = 0; i < 3; i++) { const u = txsWrap(t * 0.3 + i / 3, 1), sx = X + 72 + dir * u * 30, sy = b - 48 - u * 40, r = 2 + u * 6; c.moveTo(sx + r, sy); c.arc(sx, sy, r, 0, Math.PI * 2); }
    c.fill();
    if (lit) { win(X - 48, b - 36, 18, 16); win(X + 6, b - 36, 18, 16); glowOn(X - 12, b - 78, 46, 22, 0.35, '255,170,110'); glowOn(X - 12, b - 28, 60, 24, 0.45, '255,190,100'); }
  } else if (kind === 'taco') {   // the pinata swings from the awning; the window and a string of lights at night
    const a = Math.sin(t * (1.8 + ws)) * (0.12 + 0.4 * ws) + dir * 0.25 * ws * ws, px = X + 8, py = b - 50;
    c.strokeStyle = '#4a4a4a'; c.lineWidth = 0.6; c.save(); c.translate(px, py); c.rotate(a);
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 9); c.stroke();
    const cols = ['#ff4a8a', '#ffd23f', '#3ac8e8', '#7ad84a', '#ff8a2a'];
    for (let i = 0; i < 5; i++) { const an = -Math.PI / 2 + i * Math.PI * 2 / 5; c.fillStyle = cols[i]; c.beginPath(); c.moveTo(Math.cos(an - 0.5) * 3.5, 15 + Math.sin(an - 0.5) * 3.5); c.lineTo(Math.cos(an) * 9, 15 + Math.sin(an) * 9); c.lineTo(Math.cos(an + 0.5) * 3.5, 15 + Math.sin(an + 0.5) * 3.5); c.closePath(); c.fill(); }
    circle(c, 0, 15, 4.4, '#ff6ab0'); c.fillStyle = '#ffd23f'; c.fillRect(-4.4, 14, 8.8, 1.6);
    c.restore();
    if (lit) {
      win(X - 40, b - 50, 46, 18); glowOn(X - 17, b - 40, 50, 26, 0.55, '255,200,120');
      c.save(); c.globalCompositeOperation = 'lighter'; const LC = ['255,80,80', '255,220,80', '80,200,255', '120,255,120'];
      for (let i = 0; i < 8; i++) { const x = X - 48 + i * 11, y = b - 61 + Math.sin(i / 7 * Math.PI) * 3; txsGlow(c, x, y, 5, 5, 0.9 * n, LC[i % 4]); }
      c.restore();
    }
  } else if (kind === 'chili') {   // steam off the pot; string lights at night
    c.fillStyle = lit ? 'rgba(170,170,190,0.25)' : 'rgba(255,255,255,0.45)'; c.beginPath();
    for (let i = 0; i < 4; i++) { const u = txsWrap(t * 0.45 + i / 4, 1), sx = X - 21 + dir * u * 14 + Math.sin(t * 2 + i) * 2, sy = b - 27 - u * 26, r = 2 + u * 5; c.moveTo(sx + r, sy); c.arc(sx, sy, r, 0, Math.PI * 2); }
    c.fill();
    if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; const LC = ['255,90,70', '255,220,90', '120,220,255', '255,150,60'];
      for (let i = 0; i < 11; i++) { const u = i / 10, x = X - 58 + u * 116, y = b - 40 + Math.sin(u * Math.PI) * 6; txsGlow(c, x, y, 5, 5, 0.9 * n, LC[i % 4]); } c.restore(); }
  } else if (kind === 'rodeo') {   // pennants flapping on strings from the arch to the floodlights; the floodlights at night
    const flags = ['#e8382a', '#ffd23f', '#2a7ad8', '#ffffff', '#3ab84a'];
    for (const [x0, y0, x1, y1] of [[X + 2, b - 108, X + 64, b - 88], [X + 157, b - 88, X + 232, b - 108]]) {
      c.strokeStyle = '#4a4a4a'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 8, x1, y1); c.stroke();
      for (let i = 1; i < 8; i++) {
        const u = i / 8, x = lerp(lerp(x0, (x0 + x1) / 2, u), lerp((x0 + x1) / 2, x1, u), u), y = lerp(lerp(y0, Math.max(y0, y1) + 8, u), lerp(Math.max(y0, y1) + 8, y1, u), u);
        const fl = Math.sin(t * (5 + 6 * ws) + i * 1.3) * (1 - 0.5 * ws), tipx = x + dir * 6 * ws + fl * 1.5, tipy = y + 8 - 5 * ws;
        c.fillStyle = flags[i % 5]; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 3, y); c.lineTo(tipx, tipy); c.closePath(); c.fill();
      }
    }
    if (lit) for (const lx of [X + 2, X + 232]) glowOn(lx, b - 112, 46, 30, 0.7, '240,240,210');
  } else if (kind === 'barn' && lit) glowOn(X - 4, b - 30, 30, 20, 0.35, '255,190,100');
}

// ---- Things in the world (pictures drawn once) ------------------------------------------------------------------------
function txsMillArt(g, X) {   // the big windmill's lattice tower (the wheel and its tail are live: txsMillLive)
  const b = GROUND - 8, top = b - 236;
  g.strokeStyle = '#7e848a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(X - 28, b); g.lineTo(X - 6, top); g.moveTo(X + 28, b); g.lineTo(X + 6, top); g.stroke();
  g.strokeStyle = '#9aa0a6'; g.lineWidth = 1.1; g.beginPath();
  for (let k = 0; k < 7; k++) {
    const y0 = b - k * 236 / 7, y1 = y0 - 236 / 7, w0 = lerp(28, 6, k / 7), w1 = lerp(28, 6, (k + 1) / 7);
    g.moveTo(X - w0, y0); g.lineTo(X + w1, y1); g.moveTo(X + w0, y0); g.lineTo(X - w1, y1); g.moveTo(X - w1, y1); g.lineTo(X + w1, y1);
  }
  g.stroke();
  g.strokeStyle = '#5a5e64'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X, top); g.lineTo(X, b); g.stroke();   // the pump rod
  g.fillStyle = '#6a7076'; g.fillRect(X - 12, top - 2, 24, 4);   // the little platform
  fillRR(g, X - 7, top - 14, 14, 13, 2, '#5e646a');   // the gearbox
}
const TXS_WHEEL = 40;
function txsWheelPic() {   // the windmill's wheel, face on (drawn once, turned as it spins)
  if (TXS_SPR.wheel) return TXS_SPR.wheel;
  const R = TXS_WHEEL, cv = TXS_SPR.wheel = document.createElement('canvas'); cv.width = cv.height = R * 4 + 8;
  const g = cv.getContext('2d'); g.scale(2, 2); g.translate(R + 2, R + 2);
  for (let i = 0; i < 18; i++) {   // the sails: little curved blades between two rings
    const a = i * Math.PI * 2 / 18, d = 0.15;
    g.fillStyle = i % 2 ? '#c8ccd0' : '#b4babf'; g.beginPath();
    g.moveTo(Math.cos(a - d * 0.6) * R * 0.3, Math.sin(a - d * 0.6) * R * 0.3); g.lineTo(Math.cos(a - d) * R * 0.98, Math.sin(a - d) * R * 0.98);
    g.lineTo(Math.cos(a + d * 0.9) * R * 0.98, Math.sin(a + d * 0.9) * R * 0.98); g.lineTo(Math.cos(a + d * 0.5) * R * 0.3, Math.sin(a + d * 0.5) * R * 0.3); g.closePath(); g.fill();
    g.strokeStyle = '#7a8086'; g.lineWidth = 0.6; g.stroke();
  }
  g.strokeStyle = '#6a7076'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, R * 0.98, 0, Math.PI * 2); g.moveTo(R * 0.66, 0); g.arc(0, 0, R * 0.66, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.moveTo(0, 0); g.lineTo(Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66); } g.stroke();
  circle(g, 0, 0, 5, '#4e5458'); circle(g, -1, -1, 2, '#8a9096');
  return cv;
}
function txsMillLive(c, X, t, n, wx) {   // the tail vane (pointing downwind) and the wheel turning
  const top = GROUND - 8 - 236, hy = top - 8, dir = wx.wind < -0.05 ? -1 : 1, R = TXS_WHEEL;
  c.strokeStyle = '#5e646a'; c.lineWidth = 2; c.beginPath(); c.moveTo(X, hy); c.lineTo(X + dir * 52, hy - 3); c.stroke();
  c.fillStyle = '#c8ccd0'; c.beginPath(); c.moveTo(X + dir * 34, hy - 14); c.lineTo(X + dir * 62, hy - 16); c.lineTo(X + dir * 62, hy + 7); c.lineTo(X + dir * 34, hy + 3); c.closePath(); c.fill();
  c.strokeStyle = '#7a8086'; c.lineWidth = 1; c.stroke();
  c.beginPath(); txsStar(c, X + dir * 48, hy - 4.6, 5.5); c.fillStyle = '#d8402a'; c.fill();
  const cv = txsWheelPic();
  c.save(); c.translate(X, hy); c.rotate(TXS_ST.mill * dir); c.drawImage(cv, -R - 2, -R - 2, R * 2 + 4, R * 2 + 4); c.restore();
}
function txsMesqArt(g, X, h) {   // a mesquite tree: a short crooked trunk, a wide flat crown of little leaves
  const b = GROUND - 8, r = seeded(Math.round(X * 3 + h)), w = h * 1.5, cy = b - h * 0.72;
  g.strokeStyle = '#5a4430'; g.lineCap = 'round';
  g.lineWidth = h * 0.08; g.beginPath(); g.moveTo(X, b); g.quadraticCurveTo(X - h * 0.08, b - h * 0.3, X + h * 0.02, b - h * 0.45); g.stroke();
  g.lineWidth = h * 0.045; g.beginPath();
  for (const s of [-1, 1, -0.4, 0.6]) { g.moveTo(X + h * 0.02, b - h * 0.45); g.quadraticCurveTo(X + s * w * 0.18, b - h * 0.55, X + s * w * 0.34, cy + h * 0.04); }
  g.stroke(); g.lineCap = 'butt';
  const C1 = new Path2D(), C2 = new Path2D(), C3 = new Path2D();
  for (let i = 0; i < 26; i++) {
    const u = r() * 2 - 1, x = X + u * w * 0.46, y = cy - (1 - u * u) * h * 0.18 + (r() - 0.5) * h * 0.14, rx = w * (0.07 + r() * 0.05), ry = rx * 0.55;
    txsOval(i % 3 === 0 ? C1 : i % 3 === 1 ? C2 : C3, x, y, rx, ry);
  }
  g.fillStyle = '#5a6a32'; g.fill(C1); g.fillStyle = '#7a8a44'; g.fill(C2); g.fillStyle = '#94a256'; g.fill(C3);
}
function txsGateArt(g, X) {   // the ranch gate at the far end: two big log posts and an arch board, HOWDY Y'ALL! with a star
  const b = GROUND - 8;
  for (const px of [X - 70, X + 70]) { fillRR(g, px - 6, b - 112, 12, 112, 3, '#7a5434'); g.fillStyle = '#5a3a20'; g.fillRect(px + 2, b - 112, 3, 112); g.fillStyle = '#9a7048'; g.fillRect(px - 5, b - 112, 2, 112); }
  g.fillStyle = '#6a4628'; g.fillRect(X - 80, b - 106, 160, 6);
  g.fillStyle = '#8a5a32'; g.beginPath(); g.moveTo(X - 64, b - 100); g.lineTo(X + 64, b - 100); g.lineTo(X + 64, b - 84); g.lineTo(X - 64, b - 84); g.closePath(); g.fill();
  g.strokeStyle = '#4a2a14'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(X - 40, b - 100); g.lineTo(X - 40, b - 108); g.moveTo(X + 40, b - 100); g.lineTo(X + 40, b - 108); g.stroke();
  if (txsFontOK()) text(g, "HOWDY Y'ALL!", X, b - 91.5, { size: 9.5, color: '#fff2c8', stroke: '#3a2010', lw: 1.6 });
  g.beginPath(); txsStar(g, X, b - 118, 10); g.fillStyle = '#c8901a'; g.fill(); g.beginPath(); txsStar(g, X, b - 118, 8); g.fillStyle = '#ffcf3a'; g.fill();
  g.strokeStyle = '#5a3a20'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(X, b - 108); g.lineTo(X, b - 106); g.stroke();
  // a longhorn skull on top of the left post
  txsSkull(g, X - 70, b - 116, 0.8);
}
function txsSkull(g, x, y, s) {   // a bleached longhorn skull (its middle at x, y)
  g.save(); g.translate(x, y); g.scale(s, s);
  g.strokeStyle = '#e8e0cc'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath();
  g.moveTo(-5, -3); g.quadraticCurveTo(-18, -6, -26, -14); g.moveTo(5, -3); g.quadraticCurveTo(18, -6, 26, -14); g.stroke();
  g.strokeStyle = '#4a4036'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-23.5, -11.5); g.lineTo(-26, -14); g.moveTo(23.5, -11.5); g.lineTo(26, -14); g.stroke(); g.lineCap = 'butt';
  g.fillStyle = '#f2ecdc'; g.beginPath(); g.moveTo(-7, -5); g.lineTo(7, -5); g.lineTo(5, 6); g.lineTo(2.6, 12); g.lineTo(-2.6, 12); g.lineTo(-5, 6); g.closePath(); g.fill();
  g.fillStyle = '#3a3028'; circle(g, -3.2, 0, 1.8); circle(g, 3.2, 0, 1.8); g.fillRect(-1.6, 8, 1, 2.4); g.fillRect(0.6, 8, 1, 2.4);
  g.restore();
}
function txsBitArt(g, x, kind) {   // low things along the back of the fort (on the dirt)
  const b = GROUND - 7;
  if (kind === 'hay') {   // square hay bales, one on top
    for (const [hx, hy] of [[x - 15, b], [x + 15, b], [x, b - 14]]) { fillRR(g, hx - 14, hy - 14, 28, 14, 2, '#dcbc62'); g.fillStyle = '#bc9c48'; g.fillRect(hx - 14, hy - 10, 28, 1.2); g.fillRect(hx - 14, hy - 5, 28, 1.2); g.fillStyle = '#8a6a3a'; g.fillRect(hx - 8, hy - 14, 1, 14); g.fillRect(hx + 7, hy - 14, 1, 14); }
    g.fillStyle = '#e8cc7a'; g.beginPath(); for (let i = 0; i < 9; i++) { const sx = x - 26 + i * 6; g.moveTo(sx, b - 14); g.lineTo(sx + 2, b - 18); g.lineTo(sx + 3, b - 14); } g.fill();
  } else if (kind === 'skull') {   // a fence post with a longhorn skull on it, a prickly pear in flower
    fillRR(g, x - 3, b - 38, 6, 38, 1.5, '#7a5a3a'); g.fillStyle = '#5a3e24'; g.fillRect(x + 1, b - 38, 2, 38);
    txsSkull(g, x, b - 36, 0.62);
    const P = new Path2D(); txsOval(P, x + 15, b - 8, 6, 8); txsOval(P, x + 22, b - 15, 5, 7); txsOval(P, x + 11, b - 18, 4.5, 6); txsOval(P, x + 24, b - 5, 5, 5);
    g.fillStyle = '#5a9a4a'; g.fill(P); g.fillStyle = '#e8564a'; circle(g, x + 22, b - 23, 2); circle(g, x + 11, b - 25, 1.8);
    g.fillStyle = 'rgba(255,255,220,0.8)'; for (const [dx, dy] of [[14, -10], [17, -5], [21, -17], [24, -12], [10, -19]]) g.fillRect(x + dx, b + dy, 0.8, 0.8);
  } else if (kind === 'bonnets') {   // a patch of bluebonnets and a cowboy boot full of them
    g.fillStyle = '#5a8a3a'; g.beginPath(); for (let i = 0; i < 10; i++) { const sx = x - 14 + i * 3; g.moveTo(sx, b); g.lineTo(sx + 1, b - 7 - hash(i) * 5); g.lineTo(sx + 2, b); } g.fill();
    for (let i = 0; i < 8; i++) { const sx = x - 13 + i * 3.6, sy = b - 9 - hash(i + 3) * 6; g.fillStyle = '#4a6ad8'; g.fillRect(sx - 1.4, sy, 2.8, 5); g.fillStyle = '#f4f4fa'; g.fillRect(sx - 0.8, sy - 1, 1.6, 1.6); }
    g.fillStyle = '#8a4a24'; g.beginPath(); g.moveTo(x + 8, b); g.lineTo(x + 8, b - 16); g.lineTo(x + 16, b - 16); g.lineTo(x + 16, b - 6); g.quadraticCurveTo(x + 24, b - 5, x + 25, b); g.closePath(); g.fill();
    g.fillStyle = '#c87a3a'; g.fillRect(x + 8, b - 12, 8, 1.4); g.fillStyle = '#4a2a14'; g.fillRect(x + 7, b - 2, 19, 2);
    for (let i = 0; i < 3; i++) { g.fillStyle = '#4a6ad8'; g.fillRect(x + 9 + i * 2.6, b - 22 + (i % 2) * 2, 2.4, 5); }
  } else {   // a water trough
    g.fillStyle = '#6a6e74'; g.fillRect(x - 18, b - 3, 3, 3); g.fillRect(x + 15, b - 3, 3, 3);
    g.fillStyle = '#9aa2aa'; g.beginPath(); g.moveTo(x - 20, b - 15); g.lineTo(x + 20, b - 15); g.lineTo(x + 17, b - 3); g.lineTo(x - 17, b - 3); g.closePath(); g.fill();
    g.fillStyle = '#c8ced4'; g.fillRect(x - 20, b - 16, 40, 2); g.fillStyle = '#5a8aa8'; g.fillRect(x - 18, b - 14, 36, 2);
    g.fillStyle = '#7a8086'; for (const dx of [-8, 0, 8]) g.fillRect(x + dx, b - 13, 0.8, 10);
  }
}
const TXS_BITS = [[604, 'hay'], [714, 'skull'], [957, 'bonnets'], [1068, 'trough']];   // in the gaps along the back of the fort
const TXS_FIELD_TREES = [[1396, 64], [1836, 74], [2214, 58], [2620, 92]];   // little mesquites far back on the field (x, height)
const TXS_PUDDLES = [[522, 24], [628, 16], [742, 20], [900, 26], [1046, 22], [1158, 18]];   // where the rain lies in the fort (x, half width)

THEMES.texas = {
  fog: [236, 204, 156, 0.07],
  bg(bg, L, r) {
    const skySpan = W + 40 + Math.ceil(TXS_SKYPAR * L.worldW);
    bg.mesas = [txsMesas(r, skySpan, GROUND - 34, 230, 140, 300, 44, 82), txsMesas(r, skySpan, GROUND - 26, 300, 90, 210, 30, 58)];
    bg.stars = [];
    for (let i = 0; i < 120; i++) { const s = { x: r() * skySpan, y: 8 + r() * 300, s: 0.6 + r() * 1.4 }; if (Math.hypot(s.x - TXS_MOON[0], s.y - TXS_MOON[1]) > 64) bg.stars.push(s); }
    bg.puffs = [];
    for (let i = 0; i < 7; i++) bg.puffs.push([i * 210 + r() * 120, 34 + r() * 150, 0.55 + r() * 0.55, i % 5]);
    bg.curtains = new Path2D();   // rain hanging under the clouds far away
    for (let x = 0; x < skySpan; x += 140 + r() * 200) { const w = 50 + r() * 90; for (let k = 0; k < w / 5; k++) { const sx = x + r() * w, y0 = 150 + r() * 50; bg.curtains.moveTo(sx, y0); bg.curtains.lineTo(sx + 26 + r() * 8, GROUND - 40); } }
    // The prairie far out: the land, scrub, cattle, telephone poles and their wires.
    const farSpan = W + Math.ceil(TXS_FAR * L.worldW) + 200;
    bg.farLand = new Path2D(); bg.farLand.moveTo(-20, GROUND + 40);
    const fy = x => GROUND - 34 - 2.5 * Math.sin(x * 0.004 + 1) - 1.5 * Math.sin(x * 0.013);
    for (let x = -20; x <= farSpan + 20; x += 10) bg.farLand.lineTo(x, fy(x));
    bg.farLand.lineTo(farSpan + 20, GROUND + 40); bg.farLand.closePath();
    bg.farScrub = new Path2D();
    for (let x = -10; x < farSpan; x += 5 + r() * 16) if (r() < 0.6) txsOval(bg.farScrub, x, fy(x) + 1, 2.5 + r() * 6, 1.5 + r() * 3);
    bg.farCows = new Path2D();
    for (const [x, s, d] of [[150, 1.1, 1], [172, 1, -1], [520, 1.2, 1], [700, 1.1, -1], [724, 0.95, 1], [1060, 1.1, 1]]) txsCow(bg.farCows, x, fy(x) + 2, s, d);
    bg.farPoles = new Path2D(); bg.farWires = new Path2D();
    for (let x = 40; x < farSpan; x += 118) {
      const y = fy(x); bg.farPoles.rect(x - 0.8, y - 30, 1.6, 30); bg.farPoles.rect(x - 6, y - 28, 12, 1.4);
      if (x + 118 < farSpan + 40) for (const dx of [-5, 5]) { bg.farWires.moveTo(x + dx, y - 27.5); bg.farWires.quadraticCurveTo(x + 59 + dx, y - 20, x + 118 + dx, fy(x + 118) - 27.5); }
    }
    // The town's trees (mesquites between the buildings).
    bg.midTree = new Path2D(); bg.midTrunk = new Path2D();
    for (const [x, h] of [[-46, 44], [196, 40], [358, 34], [640, 38], [1206, 42], [1350, 46], [1420, 36]]) {
      bg.midTrunk.rect(x - 1.6, TXS_MB - h * 0.5, 3.2, h * 0.5);
      for (let i = 0; i < 9; i++) { const u = r() * 2 - 1; txsOval(bg.midTree, x + u * h * 0.7, TXS_MB - h * 0.62 - (1 - u * u) * h * 0.2 + (r() - 0.5) * h * 0.14, h * (0.16 + r() * 0.1), h * (0.09 + r() * 0.05)); }
    }
    // In front: a barbed-wire fence, mesquites, prickly pears, round hay bales, bluebonnets, the ground.
    const nearSpan = W + Math.ceil(TXS_NEAR * L.worldW) + 220, nb = GROUND - 8;
    bg.nearPosts = new Path2D(); bg.nearWires = new Path2D();
    for (let x = -20; x < nearSpan; x += 46) { bg.nearPosts.rect(x - 1.6, nb - 24 + (hash(x) - 0.5) * 2, 3.2, 26); if (x + 46 < nearSpan + 30) for (const y of [nb - 20, nb - 11]) { bg.nearWires.moveTo(x, y); bg.nearWires.quadraticCurveTo(x + 23, y + 2.5, x + 46, y); } }
    bg.nearTrunk = new Path2D(); bg.nearLeaf = new Path2D(); bg.nearLeaf2 = new Path2D();
    for (let x = 120 + r() * 100; x < nearSpan; x += 300 + r() * 280) {
      const h = 58 + r() * 34, w = h * 1.4;
      bg.nearTrunk.moveTo(x - 2.6, nb); bg.nearTrunk.quadraticCurveTo(x - 6, nb - h * 0.3, x - 1, nb - h * 0.55); bg.nearTrunk.lineTo(x + 2, nb - h * 0.55); bg.nearTrunk.quadraticCurveTo(x - 1, nb - h * 0.3, x + 3, nb); bg.nearTrunk.closePath();
      for (const s of [-1, 1]) { bg.nearTrunk.moveTo(x, nb - h * 0.5); bg.nearTrunk.lineTo(x + s * w * 0.3, nb - h * 0.7); bg.nearTrunk.lineTo(x + s * w * 0.3, nb - h * 0.66); bg.nearTrunk.lineTo(x, nb - h * 0.44); bg.nearTrunk.closePath(); }
      for (let i = 0; i < 16; i++) { const u = r() * 2 - 1, P = i % 3 ? bg.nearLeaf : bg.nearLeaf2; txsOval(P, x + u * w * 0.46, nb - h * 0.74 - (1 - u * u) * h * 0.16 + (r() - 0.5) * h * 0.12, w * (0.08 + r() * 0.05), h * (0.07 + r() * 0.04)); }
    }
    bg.nearCactus = new Path2D(); bg.nearFlower = new Path2D();
    for (let x = 40 + r() * 80; x < nearSpan; x += 170 + r() * 220) {
      const s = 0.8 + r() * 0.5;
      txsOval(bg.nearCactus, x, nb - 7 * s, 6 * s, 8 * s); txsOval(bg.nearCactus, x + 7 * s, nb - 15 * s, 5 * s, 7 * s); txsOval(bg.nearCactus, x - 6 * s, nb - 16 * s, 4.5 * s, 6 * s); txsOval(bg.nearCactus, x + 10 * s, nb - 5 * s, 5 * s, 5 * s);
      if (r() < 0.7) { txsOval(bg.nearFlower, x + 8 * s, nb - 22.5 * s, 2 * s, 1.6 * s); txsOval(bg.nearFlower, x - 6 * s, nb - 22.5 * s, 1.8 * s, 1.4 * s); }
    }
    bg.nearHay = new Path2D(); bg.nearHayRing = new Path2D();
    for (let x = 260 + r() * 200; x < nearSpan; x += 420 + r() * 360) for (const [dx, rr] of [[0, 11], [20, 10]]) { txsOval(bg.nearHay, x + dx, nb - rr + 2, rr, rr); bg.nearHayRing.moveTo(x + dx + rr * 0.55, nb - rr + 2); bg.nearHayRing.arc(x + dx, nb - rr + 2, rr * 0.55, 0, Math.PI * 2); }
    bg.nearGround = new Path2D(); bg.nearGround.rect(-20, nb - 2, nearSpan + 40, 40);
    for (let x = -20; x < nearSpan; x += 9 + r() * 12) txsOval(bg.nearGround, x, nb - 1, 5 + r() * 8, 2 + r() * 4);
    bg.nearBonnet = new Path2D(); bg.nearBonnetW = new Path2D();
    for (let x = 0; x < nearSpan; x += 60 + r() * 140) for (let i = 0; i < 6 + r() * 8; i++) { const fx = x + r() * 40, fy2 = nb - 2 - r() * 6; bg.nearBonnet.rect(fx, fy2, 1.8, 3.4); bg.nearBonnetW.rect(fx + 0.3, fy2 - 0.8, 1.2, 1.2); }
    bg.weeds = IS_TOUCH ? 2 : 3;
    bg.specks = IS_TOUCH ? 40 : 70;
  },
  backdrop(c, L, camX, bg) {
    const t = G.t || 0, n = G.night || 0, wx = txsWx(), P = txsPal(n, wx);
    txsTick(wx);
    // The sky and the mesas: the clear picture, the weather's picture over it by k.
    const m = c.getTransform(), sc = m.a, span = W + 40 + Math.ceil(TXS_SKYPAR * L.worldW), u20 = Math.round(clamp(n, 0, 1) * 20);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    const dx = Math.round(m.e - camX * TXS_SKYPAR * sc), dy = Math.round(m.f - 10 * sc);
    if (wx.k < 0.995) c.drawImage(txsSkyPic('clear', bg, u20, sc, span), dx, dy);
    if (wx.k > 0.005) { c.globalAlpha = wx.k; c.drawImage(txsSkyPic(wx.kind, bg, u20, sc, span), dx, dy); }
    c.restore();
    const sky0 = camX * TXS_SKYPAR, calm = 1 - wx.storm;
    if (n > 0.02 && calm > 0.05) {   // stars, three groups twinkling (hidden by the storm, dimmed by the dust)
      c.fillStyle = '#fff';
      for (let k = 0; k < 3; k++) {
        c.globalAlpha = n * calm * (1 - 0.6 * wx.dust) * 0.9 * (0.35 + 0.65 * Math.sin(t * (1.1 + k * 0.27) + k * 1.9) ** 2); c.beginPath();
        for (let i = k; i < bg.stars.length; i += 3) { const s = bg.stars[i]; c.rect(s.x - sky0, s.y, s.s, s.s); }
        c.fill();
      }
      c.globalAlpha = 1;
    }
    // Puffy clouds (racing and stretched in the wind; gone under the storm).
    if (calm > 0.02) {
      const ps = W + 560, st = 1 + 0.4 * wx.dust, al = calm * (1 - 0.3 * wx.dust);
      for (const [px, py, s, i] of bg.puffs) {
        const x = txsWrap(px + TXS_ST.cloud - camX * 0.015, ps) - 280, w = 220 * s * st, h = 90 * s;
        if (n < 0.98) { c.globalAlpha = al * (1 - n); c.drawImage(txsPuff(i, false), x, py, w, h); }
        if (n > 0.02) { c.globalAlpha = al * n * 0.8; c.drawImage(txsPuff(i, true), x, py, w, h); }
      }
      c.globalAlpha = 1;
    }
    // The storm: its cloud deck, rain hanging under it far away, the lightning, the scud racing low.
    const F = txsFlash(t, wx);
    if (wx.storm > 0.01) {
      const kd = wx.kind === 'drystorm' ? 'dry' : 'storm', o1 = txsWrap(TXS_ST.deck + camX * 0.02, TXS_DECKW), o2 = txsWrap(TXS_ST.scud + camX * 0.03, TXS_DECKW);
      for (const [night, a] of [[false, 1 - n], [true, n]]) {
        if (a < 0.02) continue;
        const D = txsDeck(kd, night, false);
        c.globalAlpha = wx.storm * a; c.drawImage(D, -o1, -36); c.drawImage(D, TXS_DECKW - o1, -36);
      }
      c.globalAlpha = 1;
      if (wx.rain > 0.01) { c.save(); c.translate(-sky0, 0); c.strokeStyle = n > 0.5 ? 'rgba(90,100,110,0.35)' : 'rgba(150,164,160,0.4)'; c.globalAlpha = wx.rain * wx.storm; c.lineWidth = 1.4; c.stroke(bg.curtains); c.restore(); c.globalAlpha = 1; }
      if (F) {
        c.save(); c.globalCompositeOperation = 'lighter';
        txsGlow(c, F.x, 100, 320, 140, 0.55 * F.f, wx.kind === 'drystorm' ? '255,180,120' : '200,214,255');
        c.restore();
        if (F.bolt && typeof drawLightningBolt === 'function') drawLightningBolt(c, F.x, 130, F.x + F.dx, GROUND - 40, t, F.seed, F.f);
      }
      for (const [night, a] of [[false, 1 - n], [true, n]]) {
        if (a < 0.02) continue;
        const D = txsDeck(kd, night, true);
        c.globalAlpha = wx.storm * a * 0.6; c.drawImage(D, -o2, 140); c.drawImage(D, TXS_DECKW - o2, 140);
      }
      c.globalAlpha = 1;
      if (F) { c.fillStyle = `rgba(255,255,255,${0.1 * F.f})`; c.fillRect(0, -10, W + 40, GROUND + 10); }
    }
    // A rolling wall of dust far away (the wind, the dry storm).
    if (wx.dust > 0.01) {
      const o = txsWrap(TXS_ST.scud * 0.5 + camX * 0.03, TXS_DECKW), a = wx.dust * (wx.kind === 'drystorm' ? 0.8 : 0.5);
      for (const [night, b] of [[false, 1 - n], [true, n]]) { if (b < 0.02) continue; const D = txsDustWall(night); c.globalAlpha = a * b; c.drawImage(D, -o, GROUND - 150); c.drawImage(D, TXS_DECKW - o, GROUND - 150); }
      c.globalAlpha = 1;
    }
    // The prairie far out: oil pumpjacks nodding, cattle, telephone poles.
    let off = camX * TXS_FAR;
    c.save(); c.translate(-off, 0);
    c.fillStyle = P.land; c.fill(bg.farLand);
    c.fillStyle = P.scrub; c.fill(bg.farScrub);
    c.fillStyle = P.cow; c.fill(bg.farCows);
    c.fillStyle = P.pole; c.fill(bg.farPoles); c.strokeStyle = P.pole; c.lineWidth = 0.6; c.stroke(bg.farWires);
    c.fillStyle = P.pump; c.strokeStyle = P.pump;
    for (const [x, s, ph] of TXS_PUMPS) if (x - off > -40 && x - off < W + 40) txsPumpjack(c, x, GROUND - 32 - 2.5 * Math.sin(x * 0.004 + 1) - 1.5 * Math.sin(x * 0.013), s, t, ph);
    c.restore();
    c.fillStyle = P.haze; c.globalAlpha = 0.2 + 0.25 * wx.dust; c.fillRect(0, GROUND - 58, W + 40, 34); c.globalAlpha = 1;
    // The town.
    off = camX * TXS_MID;
    c.save(); c.translate(-off, TXS_MB); c.scale(TXS_TOWNK, TXS_TOWNK); c.translate(0, -TXS_MB);   // (drawn smaller: it's further away)
    c.fillStyle = P.midTrunk; c.fill(bg.midTrunk);
    c.save(); txsLean(c, TXS_MB, 0.03 * wx.wind); c.fillStyle = P.midTree; c.fill(bg.midTree); c.restore();
    for (const [x, kind, w, h, ox, oy] of TXS_TOWN) {
      if ((x - ox) * TXS_TOWNK - off > W + 20 || (x - ox + w) * TXS_TOWNK - off < -20) continue;
      txsStamp2(c, 'town' + kind, x, TXS_MB, w, h, ox, oy, TXS_ART[kind], x, null, n * 0.9);
      txsTownLive(c, kind, x, t, n, wx);
    }
    c.restore();
    const hz = c.createLinearGradient(0, GROUND - 160, 0, GROUND - 14);   // haze over the town (it's a little way off)
    hz.addColorStop(0, 'rgba(0,0,0,0)'); hz.addColorStop(1, P.hazeA); c.fillStyle = hz; c.fillRect(0, GROUND - 160, W + 40, 146);
    const T = TXS_TINT[wx.kind];   // the weather over the town: dust, the storm's gloom, the dry storm's orange
    if (T && wx.k > 0.01) {
      const tc = txsLerp3(T[0], [20, 22, 40], n * 0.6), tg = c.createLinearGradient(0, GROUND - 230, 0, GROUND - 10);
      tg.addColorStop(0, txsRgb(tc, 0)); tg.addColorStop(0.45, txsRgb(tc, 0.2 * wx.k)); tg.addColorStop(1, txsRgb(tc, 0.32 * wx.k));
      c.fillStyle = tg; c.fillRect(0, GROUND - 230, W + 40, 220);
    }
    // In front: the fence, mesquites, prickly pears, hay rolls, bluebonnets.
    off = camX * TXS_NEAR;
    c.save(); c.translate(-off, 0);
    c.fillStyle = P.fence; c.fill(bg.nearPosts); c.strokeStyle = P.fence; c.lineWidth = 0.9; c.stroke(bg.nearWires);
    c.fillStyle = P.nearTrunk; c.fill(bg.nearTrunk);
    c.save(); txsLean(c, GROUND - 8, 0.05 * wx.wind + 0.01 * Math.sin(t * 1.7) * Math.abs(wx.wind)); c.fillStyle = P.nearLeaf; c.fill(bg.nearLeaf); c.fillStyle = P.nearLeaf2; c.fill(bg.nearLeaf2); c.restore();
    c.fillStyle = P.cactus; c.fill(bg.nearCactus); c.fillStyle = P.flower; c.fill(bg.nearFlower);
    c.fillStyle = P.hay; c.fill(bg.nearHay); c.strokeStyle = P.hayDk; c.lineWidth = 1; c.stroke(bg.nearHayRing);
    c.fillStyle = P.nearGround; c.fill(bg.nearGround);
    c.fillStyle = P.bonnet; c.fill(bg.nearBonnet); c.fillStyle = P.bonnetW; c.fill(bg.nearBonnetW);
    c.restore();
    c.fillStyle = P.nearGround; c.fillRect(0, GROUND + 10, W + 40, 340);   // (under the horizon: the world covers it)
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const g = GROUND, t = G.t || 0, n = G.night || 0, wx = txsWx(), bot = Math.max(H, VY1) + 20;
    txsGround(c, Math.max(x0, -40), Math.min(x1, L.worldW + 40), bot, t, n, wx);
    // Behind the keep: a big mesquite and the windmill (its wheel over the keep's roof).
    if (vis(52, 120)) txsStamp2(c, 'wmesq', 52, g - 8, 244, 156, 122, 150, txsMesqArt, 52, 128, n * 0.7);
    if (vis(TXS_MILL, 80)) { txsStamp2(c, 'mill', TXS_MILL, g - 8, 70, 254, 35, 252, txsMillArt, TXS_MILL, null, n * 0.7); txsMillLive(c, TXS_MILL, t, n, wx); }
    // Far back on the field: the barbed-wire fence (behind the grass), little mesquites, a skull on a post; the ranch gate.
    const fa = Math.max(x0, 1232), fb = Math.min(x1, L.worldW + 20);
    if (fb > fa) {
      c.fillStyle = '#7a5e44'; c.beginPath();
      for (let x = Math.ceil((fa - 20) / 64) * 64 + 20; x < fb + 20; x += 64) c.rect(x - 1.6, g - 58 + hash(x) * 3, 3.2, 50);
      c.fill();
      c.strokeStyle = 'rgba(80,72,64,0.8)'; c.lineWidth = 0.8; c.beginPath();
      for (let x = Math.ceil((fa - 84) / 64) * 64 + 20; x < fb; x += 64) for (const y of [g - 54, g - 44]) { c.moveTo(x, y); c.quadraticCurveTo(x + 32, y + 3, x + 64, y); }
      c.stroke();
    }
    for (const [x, h] of TXS_FIELD_TREES) if (vis(x, h)) txsStamp2(c, 'fmesq' + h, x, g - 8, h * 1.9, h * 1.15 + 8, h * 0.95, h * 1.12 + 6, txsMesqArt, x, h, n * 0.7);
    if (vis(1640, 40)) txsStamp(c, 'skullpost', 1640, g - 7, 64, 50, 32, 46, txsBitArt, 1640, 'skull');
    if (vis(TXS_GATE, 100)) txsStamp2(c, 'gate', TXS_GATE, g - 8, 180, 140, 90, 136, txsGateArt, TXS_GATE, null, n * 0.7);
    if (vis(2330, 40)) txsStamp(c, 'fhay', 2330, g - 7, 64, 40, 32, 36, txsBitArt, 2330, 'hay');
    // The low things along the back of the fort.
    for (const [x, kind] of TXS_BITS) if (vis(x, 40)) txsStamp(c, 'bit' + kind, x, g - 7, 64, 50, 32, 46, txsBitArt, x, kind);
  },
  front(c, L, camX) {
    const t = G.t || 0, n = G.night || 0, wx = txsWx(), dk = n * (L.dark || 0.3), bg = bgData(L), night = [6, 10, 34];
    // Blowing dust: a dusty veil low down, specks racing along on the wind.
    if (wx.dust > 0.01) {
      const dc = txsLerp3(wx.kind === 'drystorm' ? [196, 128, 70] : [214, 180, 128], night, dk), y0 = VY0, y1 = GROUND + 40;
      const gr = c.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, txsRgb(dc, 0.05 * wx.dust)); gr.addColorStop(1, txsRgb(dc, 0.26 * wx.dust));
      c.fillStyle = gr; c.fillRect(camX - 30, y0, VW + 60, y1 - y0);
      const N = Math.round((bg.specks || 60) * wx.dust), span = VW + 80, sp = 140 + 260 * Math.abs(wx.wind), dir = wx.wind < -0.05 ? -1 : 1;
      c.fillStyle = txsRgb(txsLerp3([240, 214, 170], night, dk), 1); c.beginPath();
      for (let i = 0; i < N; i++) {
        const d = 0.3 + hash(i + 21) * 0.7, x = camX - 40 + txsWrap(hash(i) * span + dir * t * sp * (0.5 + d) - camX * (0.3 + 0.7 * d), span);
        const y = GROUND - 6 - hash(i + 3) * (GROUND - VY0) * (0.9 - d * 0.5) + Math.sin(t * 3 + i) * 6;
        c.rect(x, y, 4 + 14 * d, 1 + 1.2 * d);
      }
      c.globalAlpha = 0.5; c.fill(); c.globalAlpha = 1;
    }
    // Tumbleweeds rolling through on the wind.
    const tw = wx.kind === 'wind' ? wx.k : wx.kind === 'drystorm' ? wx.k * 0.6 : 0;
    if (tw > 0.02) {
      const nW = bg.weeds || 3, span = VW + 700, dir = wx.wind < -0.05 ? -1 : 1;
      for (let i = 0; i < nW; i++) {
        const v = (150 + 80 * hash(i + 4)) * (0.5 + Math.abs(wx.wind)), r = 13 + 6 * hash(i + 9), x = camX - 300 + txsWrap(hash(i * 3.7) * span + dir * t * v - camX * 0.4, span);
        if (x < camX - 60 || x > camX + VW + 60) continue;
        const hop = Math.abs(Math.sin(t * (3.6 + hash(i)) + i * 2)), y = GROUND - r - 2 - hop * (16 + 12 * hash(i + 1));
        txsWeed(c, x, y, dir * (x / r), r, tw, n);
      }
    }
    // Rain (drawStormRain in js/fortart.js: the same rain as the Florida Swamp's hurricane).
    if (wx.rain > 0.01 && wx.kind === 'storm' && typeof drawStormRain === 'function') drawStormRain(c, camX, t, wx.rain * wx.k);
    // The lightning's flash lights up everything for a moment.
    const F = txsFlash(t, wx);
    if (F) { c.fillStyle = wx.kind === 'drystorm' ? `rgba(255,226,200,${0.16 * F.f})` : `rgba(226,234,255,${0.16 * F.f})`; c.fillRect(camX - 30, VY0 - 10, VW + 60, VY1 - VY0 + 20); }
  },
};
function txsWeedPic(night) {   // a tumbleweed: a tangle of dry twigs (drawn once)
  const key = 'weed' + (night ? 'n' : 'd');
  if (TXS_SPR[key]) return TXS_SPR[key];
  const cv = TXS_SPR[key] = document.createElement('canvas'); cv.width = cv.height = 88;
  const g = cv.getContext('2d'), r = seeded(461); g.scale(2, 2); g.translate(22, 22);
  g.strokeStyle = night ? '#4a4038' : '#9a7a44'; g.lineWidth = 1.4;
  for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(0, 0, 19, 19 * (0.3 + r() * 0.6), r() * Math.PI, 0, Math.PI * 2); g.stroke(); }
  g.strokeStyle = night ? '#6a5a48' : '#c8a46a'; g.lineWidth = 0.9;
  for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(0, 0, 15, 15 * (0.2 + r() * 0.6), r() * Math.PI, 0, Math.PI * 2); g.stroke(); }
  g.strokeStyle = night ? '#3a3230' : '#7a5a30'; g.lineWidth = 0.7; g.beginPath();
  for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = 4 + r() * 10; g.moveTo(Math.cos(a) * d, Math.sin(a) * d); g.lineTo(Math.cos(a + 0.6) * (d + 6), Math.sin(a + 0.6) * (d + 6)); }
  g.stroke();
  return cv;
}
function txsWeed(c, x, y, rot, r, a, n) {
  c.globalAlpha = 0.3 * a; c.fillStyle = '#000'; c.beginPath(); c.ellipse(x, GROUND - 1, r * 0.9, 2.6, 0, 0, Math.PI * 2); c.fill();
  c.save(); c.translate(x, y); c.rotate(rot); const s = r / 20;
  if (n < 0.98) { c.globalAlpha = a; c.drawImage(txsWeedPic(false), -22 * s, -22 * s, 44 * s, 44 * s); }
  if (n > 0.02) { c.globalAlpha = a * n; c.drawImage(txsWeedPic(true), -22 * s, -22 * s, 44 * s, 44 * s); }
  c.restore(); c.globalAlpha = 1;
}

// ---- The ground (world space) -------------------------------------------------------------------------------------------
const txsLayer = (x, k) => GROUND + 12 + k * 22 + Math.sin(x * 0.011 + k * 1.9) * 3 + Math.sin(x * 0.037 + k * 0.7) * 1.4;
const TXS_DIRT = [[164, 106, 60], [148, 96, 58], [134, 84, 47], [122, 74, 42], [106, 64, 38]];
const TXS_GROUND = { gTop: [192, 142, 90], gLit: [214, 166, 116], gDk: [176, 126, 76], gPeb: [154, 108, 64], gLip: [122, 74, 40], gGrass: [168, 158, 78] };
function txsGround(c, xa, xb, bot, t, n, wx) {
  const g = GROUND, wet = wx.wet, fx = Math.min(xb, TXS_FIELD + 30), P = txsPal(n, wx), D = P.dirt;
  // The top (seen from a little above): dry red-brown dirt, pebbles and cracks.
  c.fillStyle = P.gTop; c.fillRect(xa, g - 14, xb - xa, 14);
  c.fillStyle = P.gLit; c.fillRect(xa, g - 14, xb - xa, 2);
  c.fillStyle = P.gDk; c.fillRect(xa, g - 5, xb - xa, 5);
  c.fillStyle = P.gPeb; c.beginPath();
  for (let x = Math.floor(xa / 11) * 11; x < xb; x += 11) { const k = hash(x * 0.37); if (k < 0.45) continue; c.rect(x + k * 6, g - 12 + hash(x * 1.3) * 10, 1.6 + k * 1.4, 1.2); }
  c.fill();
  c.strokeStyle = 'rgba(110,70,40,0.5)'; c.lineWidth = 0.8; c.beginPath();   // dry cracks
  for (let x = Math.floor(xa / 37) * 37; x < xb; x += 37) { const k = hash(x * 0.71); if (k < 0.5) continue; const cx = x + k * 20, cy = g - 10 + k * 6; c.moveTo(cx, cy); c.lineTo(cx + 5, cy + 1.5); c.lineTo(cx + 9, cy + 0.5); c.moveTo(cx + 5, cy + 1.5); c.lineTo(cx + 6, cy + 4); }
  c.stroke();
  // The cut face: layers of red dirt and caliche, darker deeper down.
  c.fillStyle = D[0]; c.fillRect(xa, g, xb - xa, bot - g);
  const sx0 = Math.floor(xa / 40) * 40 - 40, sx1 = xb + 40;
  for (let k = 0; txsLayer(0, k) < bot + 10; k++) {
    c.fillStyle = D[Math.min(k + 1, D.length - 1)]; c.beginPath(); c.moveTo(sx0, bot + 20);
    for (let x = sx0; x <= sx1; x += 40) c.lineTo(x, txsLayer(x, k));
    c.lineTo(sx1, bot + 20); c.closePath(); c.fill();
  }
  c.fillStyle = 'rgba(236,220,190,0.35)'; c.beginPath();   // caliche: pale lumps in a band
  for (let x = Math.floor(xa / 29) * 29; x < xb; x += 29) { const k = hash(x * 0.53); if (k < 0.4) continue; const px = x + k * 14, py = txsLayer(x, 0) + 4 + hash(x * 2.1) * 8; c.moveTo(px + 4, py); c.ellipse(px, py, 3 + k * 4, 1.6 + k, 0, 0, Math.PI * 2); }
  c.fill();
  c.fillStyle = '#5e3e28'; c.beginPath();   // stones
  for (let x = Math.floor(xa / 53) * 53; x < xb; x += 53) { const k = hash(x * 0.67); if (k < 0.45) continue; const px = x + k * 20, py = g + 8 + hash(x * 2.3) * 56, rx = 3 + k * 5; c.moveTo(px + rx, py); c.ellipse(px, py, rx, rx * 0.55, 0, 0, Math.PI * 2); }
  c.fill();
  c.fillStyle = P.gLip; c.fillRect(xa, g, xb - xa, 2.4);   // the lip
  // Inside the fort: short dry grass in tufts and bluebonnets (out on the field it's the prairie: drawPrairie).
  if (fx > xa) {
    const sw = Math.sin(t * 2.1) * (0.05 + 0.2 * Math.abs(wx.wind)), lean = 0.45 * wx.wind;
    c.fillStyle = P.gGrass; c.beginPath();
    for (let x = Math.floor(xa / 13) * 13; x < fx; x += 13) {
      const k = hash(x * 0.43); if (k < 0.4) continue;
      const bx = x + k * 6, by = g - 10 + hash(x * 0.9) * 9, h = 5 + k * 8, l = (lean + sw * Math.sin(x * 0.05)) * h;
      for (let j = -1; j <= 1; j++) { c.moveTo(bx + j * 2.2 - 1.2, by); c.lineTo(bx + j * 2.6 + l + j * 1.5, by - h * (1 - Math.abs(j) * 0.25)); c.lineTo(bx + j * 2.2 + 1.2, by); }
    }
    c.fill();
    c.fillStyle = '#4a6ad8'; c.beginPath(); const W2 = new Path2D();
    for (let x = Math.floor(xa / 19) * 19; x < fx; x += 19) { const k = hash(x * 0.29 + 4); if (k < 0.78) continue; for (let i = 0; i < 4; i++) { const px = x + i * 3 + k * 5, py = g - 7 + hash(x + i) * 5 - (i % 2) * 2; c.rect(px, py, 1.8, 3.6); W2.rect(px + 0.3, py - 0.8, 1.2, 1.2); } }
    c.fill(); c.fillStyle = '#f4f4fa'; c.fill(W2);
  }
  // Rain: the dirt goes dark and puddles shine (rings when the rain hits them).
  if (wet > 0.01) {
    c.fillStyle = `rgba(40,22,14,${0.3 * wet})`; c.fillRect(xa, g - 14, xb - xa, bot - g + 14);
    const sh = n > 0.5 ? [90, 104, 120] : [176, 190, 186];
    for (const [px, w] of TXS_PUDDLES) {
      if (px + w < xa || px - w > xb) continue;
      c.fillStyle = txsRgb(txsLerp3([120, 90, 70], sh, 0.8), 0.85 * wet); c.beginPath(); c.ellipse(px, g - 6, w, 3.2, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = `rgba(255,255,255,${0.45 * wet})`; c.fillRect(px - w * 0.5, g - 7.6, w * 0.6, 0.9);
      if (wx.rain > 0.05) {
        c.strokeStyle = `rgba(230,240,250,${0.5 * wet})`; c.lineWidth = 0.7; c.beginPath();
        for (let i = 0; i < 2; i++) { const ph = txsWrap(t * 1.6 + hash(px + i * 7), 1), rx = 1 + ph * 6, cx = px + (hash(px * 0.3 + i + Math.floor(t * 1.6 + hash(px + i * 7))) - 0.5) * w; c.moveTo(cx + rx, g - 6); c.ellipse(cx, g - 6, rx, rx * 0.3, 0, 0, Math.PI * 2); }
        c.stroke();
      }
    }
  }
}

// The little picture on the journey map (js/story.js), about 26 across, centred on (0, 0), standing on y = 9: the water
// tower with its big lone star.
function drawTexasMapIcon(c) {
  const ink = typeof STORY_INK !== 'undefined' ? STORY_INK : '#4a3420';
  c.strokeStyle = ink; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-7, 9); c.lineTo(-5, -2); c.moveTo(7, 9); c.lineTo(5, -2); c.moveTo(-6, 4); c.lineTo(6, 4); c.moveTo(-6.5, 6.5); c.lineTo(5.2, 1.2); c.stroke();   // the legs
  c.fillStyle = '#dfe4e8'; c.beginPath(); c.moveTo(-9, -12); c.lineTo(9, -12); c.lineTo(9, -3); c.quadraticCurveTo(0, 1, -9, -3); c.closePath(); c.fill(); c.stroke();   // the tank
  c.fillStyle = '#b8c0c8'; c.beginPath(); c.moveTo(-10, -12); c.lineTo(0, -18); c.lineTo(10, -12); c.closePath(); c.fill(); c.stroke();   // its roof
  c.beginPath(); txsStar(c, 0, -6.6, 4.6); c.fillStyle = '#f2b81e'; c.fill(); c.lineWidth = 0.6; c.stroke();   // the star
  c.fillStyle = '#c8a060'; c.fillRect(-13, 9, 26, 1.6);
}
