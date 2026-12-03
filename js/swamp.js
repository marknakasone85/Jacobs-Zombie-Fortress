'use strict';
// FLORIDA SWAMP (v0.34, fort 15): a fort on a raised sandy platform at the edge of a big subtropical swamp, the night a
// HURRICANE comes in. It hooks into THEMES like js/zoo.js and js/vegas.js. (The lightning rods, the lightning bolt and the
// rain are drawLightningRod, drawLightningBolt and drawStormRain in js/fortart.js, for js/storm.js.)
//   backdrop  the sky (an eerie green-grey storm afternoon in the day, a black stormy night), a wall of thunderheads far
//             away with rain curtains hanging under it, and the far shore with an old lighthouse on it: all one picture, made
//             again only when the dark deepens a step or the view changes. The lighthouse's lamp and its turning beam are
//             live. Over it, two layers of storm clouds rolling by (the low ragged ones racing), lit up from inside by
//             lightning far away now and then (and brightly when the storm strikes close by: G.hurri.bolt). Nearer: cypress
//             domes and palms across the swamp; tall bald cypresses dripping with Spanish moss, cabbage palms and the old
//             FISH CAMP on stilts (a lit window and a lantern at night); sawgrass, cattails, mangroves and palms in front.
//             Everything bends in the wind, which blows out over the swamp (to the right, the way the keep's flag flies):
//             the trees are Path2D shapes made once and leaned over by the gusts every frame, and the palms' fronds stream
//             out and whip about (drawn live).
//   back      the fort's raised platform: sand on top (shells, puddles, sea oats along the back), a wooden bulkhead with
//             sandbags along its edge and the swamp water under it. Behind the keep: palms and a pole with the two red and
//             black HURRICANE WARNING flags snapping in the wind. Low sandbags, crates and fuel cans along the back of the
//             fort (nothing tall between x 420 and 1320). Past L.swamp (1240) the field is SHALLOW SWAMP WATER: its surface
//             (the sky in it far away, darker close by), ripples, lily pads, reeds and cypress knees along the far side; an
//             old boardwalk (it ends broken), a NO SWIMMING sign, the airboat dock with a rusty airboat bobbing at it (its
//             big fan turning in the wind), a channel marker, a sunk rowboat, a big bald cypress, palms and mangroves.
//   front     the water over the zombies' feet out in the swamp (a thin band: about 10 px of their legs) with rings round
//             everything wading, and leaves and bits of palm blown across. (It's drawn after the night's dark, so its
//             colours are darkened to match.)
//   (Speed: in a software-drawn test the backdrop costs about 4 ms a frame, a little more than the Roadside Zoo's and about
//   the same as Las Vegas's; a far flash adds about 1.5 ms for the half second it lasts. The world part about 1.5 ms.)
// drawSwampMapIcon(c) = the little picture on the journey map (js/story.js).

const FLS_SKYPAR = 0.01, FLS_FAR = 0.035, FLS_MID = 0.08, FLS_NEAR = 0.16;   // parallax: the sky picture, the far shore, the middle trees, the front
const FLS_EDGE = 1240;                       // where the fort's platform ends and the swamp water starts (L.swamp)
const FLS_FACE = [6, 40];                    // the platform's wooden bulkhead: from GROUND + 6 down to GROUND + 40, the water under it
const FLS_WTOP = GROUND - 16;                // the far side of the water (where its surface starts, seen from the side)
const FLS_LH = [808, GROUND - 46];           // the old lighthouse far away: sky picture x, its foot
const FLS_LHH = 92, FLS_LHK = 0.68;          // (how tall it's drawn, then scaled by FLS_LHK: the lamp is 8 below its top)
const FLS_MOON = [250, 150];                 // a pale glow behind the clouds where the sun (the moon at night) is (sky picture x, y)
const FLS_SHACK = 560;                       // the FISH CAMP on stilts (middle layer x of its middle)
const FLS_FLAG = 50;                         // the hurricane warning flags behind the keep (the pole's x)
const FLS_PALMS = [[14, 300, 0.03, 0], [88, 248, 0.09, 1.3], [1892, 236, 0.05, 2.1], [2452, 272, 0.07, 0.7]];   // palms in the world: x, height, lean, phase
const FLS_WALK = [1372, 1708];               // the old boardwalk along the back of the swamp (it ends broken)
const FLS_SIGN = 1632, FLS_DOCK = 1996, FLS_MARK = 2168, FLS_ROW = 2300, FLS_CYP = 2574, FLS_MANG = 2680;   // more things out in the swamp (their middles)
const FLS_BITS = [[604, 'bags'], [714, 'crates'], [818, 'cans'], [966, 'bags2'], [1080, 'rope']];   // low things along the back of the fort (in the gaps)
const FLS_SKY = [[0, [50, 58, 66], [5, 7, 13]], [0.35, [72, 82, 86], [10, 13, 24]], [0.62, [106, 114, 102], [17, 22, 35]],
  [0.84, [148, 150, 112], [27, 34, 46]], [1, [178, 172, 122], [38, 47, 56]]];   // the sky: [where, day, night] (the eerie green-yellow light before a hurricane)
const FLS_WATER = [[0, [116, 126, 110], [36, 46, 60]], [0.12, [84, 96, 82], [22, 30, 42]], [0.34, [58, 70, 56], [14, 20, 30]], [1, [38, 48, 38], [9, 13, 20]]];   // the swamp water, from its far side down: [where, day, night]
const FLS_WY = [FLS_WTOP, GROUND + 76];      // (the water's colours run between these two y)
const FLS_PALS = {   // [day, night]
  cloud: [[58, 64, 72], [12, 16, 28]], cloudLt: [[98, 102, 102], [28, 34, 52]], cloudDk: [[48, 54, 62], [9, 12, 22]],
  roll: [[70, 76, 82], [16, 21, 34]], rollLt: [[124, 126, 114], [36, 43, 62]], rollDk: [[60, 66, 72], [13, 17, 29]],
  scud: [[86, 92, 92], [21, 26, 39]], scudLt: [[132, 134, 120], [40, 48, 66]], scudDk: [[78, 84, 86], [18, 22, 34]],
  wall: [[100, 106, 106], [20, 25, 38]], wallLt: [[156, 156, 130], [38, 44, 62]], haze: [[168, 170, 140], [36, 46, 60]],
  shore: [[78, 94, 80], [13, 19, 28]], farWater: [[120, 128, 110], [24, 32, 46]], sheen: [[164, 168, 140], [48, 60, 80]],
  far: [[70, 88, 72], [12, 18, 28]], farHi: [[84, 102, 82], [17, 24, 35]],
  mid: [[46, 64, 50], [8, 13, 22]], midMoss: [[118, 128, 108], [30, 38, 52]], midWater: [[88, 102, 90], [16, 23, 35]],
  near: [[30, 44, 34], [5, 9, 15]], nearHi: [[42, 60, 42], [9, 14, 23]], cattail: [[92, 60, 38], [20, 16, 20]],
};
const FLS_PAL = {}, FLS_SPR = {}, FLS_GL = {};
let FLS_GC = null, FLS_GN = -1, FLS_SKYC = null, FLS_GLC = null, FLS_BEAM = null, FLS_WG = null, FLS_WGC = null, FLS_WGN = -1;
const flsLerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const flsRgb = (a, al) => (al === undefined ? `rgb(${Math.round(a[0])},${Math.round(a[1])},${Math.round(a[2])})` : `rgba(${Math.round(a[0])},${Math.round(a[1])},${Math.round(a[2])},${al})`);
const flsMix = (a, b, k) => flsRgb(flsLerp3(a, b, k));
const flsWrap = (v, span) => ((v % span) + span) % span;
const flsFontOK = () => !document.fonts || !document.fonts.check || document.fonts.check('12px ' + FONT);
// The wind, 0..1: it gusts (worked out from the clock, so every screen has the same wind).
const flsWind = t => clamp(0.55 + 0.25 * Math.sin(t * 0.83) + 0.22 * Math.sin(t * 2.1 + 1.3) * Math.sin(t * 0.31 + 0.4), 0, 1);
// Lean everything drawn after this over to the right (downwind: the wind blows out over the swamp, the way the keep's flag
// flies): s px for every px above y.
const flsLean = (c, y, s) => c.transform(1, 0, -s, 1, s * y, 0);

function flsGrads(c, n) {   // the far colours: worked out again only when the canvas or the dark changes (21 steps)
  const k = Math.round(clamp(n, 0, 1) * 20);
  if (FLS_GC === c && FLS_GN === k) return;
  FLS_GC = c; FLS_GN = k;
  for (const key in FLS_PALS) FLS_PAL[key] = flsMix(FLS_PALS[key][0], FLS_PALS[key][1], k / 20);
}
function flsWaterAt(y, n) {   // the water's colour at world y (for the strip over the zombies' feet)
  const u = clamp((y - FLS_WY[0]) / (FLS_WY[1] - FLS_WY[0]), 0, 1);
  let i = 0; while (i < FLS_WATER.length - 2 && u > FLS_WATER[i + 1][0]) i++;
  const [a0, d0, n0] = FLS_WATER[i], [a1, d1, n1] = FLS_WATER[i + 1], k = clamp((u - a0) / (a1 - a0), 0, 1);
  return flsLerp3(flsLerp3(d0, n0, n), flsLerp3(d1, n1, n), k);
}
function flsWaterGrad(c, n) {   // the water (world y): made again only when the canvas or the dark changes
  const k = Math.round(clamp(n, 0, 1) * 20);
  if (FLS_WGC === c && FLS_WGN === k && FLS_WG) return FLS_WG;
  FLS_WGC = c; FLS_WGN = k;
  FLS_WG = c.createLinearGradient(0, FLS_WY[0], 0, FLS_WY[1]);
  for (const [at, d, nt] of FLS_WATER) FLS_WG.addColorStop(at, flsMix(d, nt, k / 20));
  return FLS_WG;
}
function flsGlow(c, x, y, rx, ry, a, rgb) {   // a soft light in any colour (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  if (FLS_GLC !== c) { FLS_GLC = c; for (const k in FLS_GL) delete FLS_GL[k]; }
  let gr = FLS_GL[rgb];
  if (!gr) { gr = FLS_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
// A picture that never changes, drawn once at twice the size into a little canvas and stamped from there (like rzStamp in
// js/zoo.js): the picture called key covers the box (x - ox, y - oy, w, h); draw(g, a, b) draws it there.
// (Pictures with writing on them wait until the game's font has loaded: until then they're drawn straight.)
function flsStamp(c, key, x, y, w, h, ox, oy, draw, a, b) {
  let cv = FLS_SPR[key];
  if (!cv) {
    if (!flsFontOK()) { draw(c, a, b); return; }
    cv = FLS_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, a, b);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
function flsStamp2(c, key, x, y, w, h, ox, oy, draw, n) {   // a day picture and a night one, faded between (far layers)
  if (n < 0.98) flsStamp(c, key + 0, x, y, w, h, ox, oy, draw, x, 0);
  if (n > 0.02) { c.globalAlpha = n; flsStamp(c, key + 1, x, y, w, h, ox, oy, draw, x, 1); c.globalAlpha = 1; }
}
// Shapes added to a Path2D always go round the same way (so overlapping ones join up instead of cutting holes).
function flsPoly(P, pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i += 2) { const j = (i + 2) % pts.length; a += pts[i] * pts[j + 1] - pts[j] * pts[i + 1]; }
  if (a < 0) { const q = []; for (let i = pts.length - 2; i >= 0; i -= 2) q.push(pts[i], pts[i + 1]); pts = q; }
  P.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) P.lineTo(pts[i], pts[i + 1]); P.closePath();
}
const flsOval = (P, x, y, rx, ry) => { P.moveTo(x + rx, y); P.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };

// ---- Trees and grass (made once into Path2D shapes; the wind leans them over when they're drawn) -----------------------
// A frond: a tapered leaf along a curve from (x0, y0), pointing at angle a, len long, wid wide, its tip droop px lower.
// Added to the current path of c (a canvas or a Path2D). LL (a Path2D) = also its leaflets, little lines off both sides.
function flsLeaf(c, x0, y0, a, len, wid, droop, LL) {
  const ca = Math.cos(a), sa = Math.sin(a), cx = x0 + ca * len * 0.55, cy = y0 + sa * len * 0.55, ex = x0 + ca * len, ey = y0 + sa * len + droop, N = 6;
  const px = [], py = [], nx = [], ny = [], hw = [];
  for (let k = 0; k <= N; k++) {
    const u = k / N, iu = 1 - u, dx = 2 * iu * (cx - x0) + 2 * u * (ex - cx), dy = 2 * iu * (cy - y0) + 2 * u * (ey - cy), d = Math.hypot(dx, dy) || 1;
    px[k] = iu * iu * x0 + 2 * u * iu * cx + u * u * ex; py[k] = iu * iu * y0 + 2 * u * iu * cy + u * u * ey;
    nx[k] = -dy / d; ny[k] = dx / d; hw[k] = wid * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, u * 1.04))), 0.7) * (1 - 0.35 * u);
  }
  c.moveTo(px[0], py[0]);
  for (let k = 1; k <= N; k++) c.lineTo(px[k] + nx[k] * hw[k], py[k] + ny[k] * hw[k]);
  for (let k = N - 1; k >= 1; k--) c.lineTo(px[k] - nx[k] * hw[k], py[k] - ny[k] * hw[k]);
  c.closePath();
  if (LL) for (let k = 1; k < N; k++) {
    const s = wid * 2 + 1, fx = (px[k + 1] - px[k]) * 0.7, fy = (py[k + 1] - py[k]) * 0.7;
    LL.moveTo(px[k], py[k]); LL.lineTo(px[k] + nx[k] * s + fx, py[k] + ny[k] * s + fy);
    LL.moveTo(px[k], py[k]); LL.lineTo(px[k] - nx[k] * s + fx, py[k] - ny[k] * s + fy);
  }
}
// A palm in the storm, drawn live: its foot at (x, base), h tall, leaning over to the right by lean x h at the top (the wind
// bends it further in the gusts), its fronds streaming out to the right and whipping about. ph = its own phase. C = [trunk,
// trunk rings, fronds, coconuts]. fine = leaflets, rings round the trunk and coconuts (close by).
function flsPalm(c, x, base, h, lean, w, t, ph, C, fine) {
  const gs = 0.5 + 0.5 * Math.sin(t * 1.7 + ph) * Math.sin(t * 0.53 + ph * 2.3);
  const bend = (lean + 0.03 + 0.09 * w * (0.5 + 0.5 * gs)) * h, tx = x + bend, ty = base - h + bend * bend / h * 0.4, cx = x + bend * 0.08, cy = base - h * 0.5;
  const w0 = Math.max(1.3, h * 0.03), w1 = w0 * 0.62;
  c.fillStyle = C[0]; c.beginPath();
  c.moveTo(x - w0 * 1.35, base); c.quadraticCurveTo(cx - w0, cy, tx - w1, ty); c.lineTo(tx + w1, ty); c.quadraticCurveTo(cx + w0, cy, x + w0 * 1.35, base); c.closePath(); c.fill();
  if (fine) {   // rings round the trunk
    c.strokeStyle = C[1]; c.lineWidth = 1; c.beginPath();
    for (let k = 1; k < 16; k++) { const u = k / 16, iu = 1 - u, px = iu * iu * x + 2 * u * iu * cx + u * u * tx, py = iu * iu * base + 2 * u * iu * cy + u * u * ty, r = lerp(w0 * 1.2, w1, u); c.moveTo(px - r, py + 1); c.lineTo(px + r, py - 0.6); }
    c.stroke();
  }
  const nf = fine ? 11 : 8, L0 = h * 0.29, pull = 0.3 + 0.42 * w * (0.55 + 0.45 * gs), LL = fine ? new Path2D() : null;
  c.fillStyle = C[2]; c.beginPath();
  for (let i = 0; i < nf; i++) {   // the fronds: a fan from down-left round over the top to down-right, all pulled round to the right
    const a0 = -Math.PI - 0.45 + (i / (nf - 1)) * (Math.PI + 0.9), fl = Math.sin(t * (6 + 5 * hash(i * 1.3 + ph)) + i * 2.1 + ph) * (0.05 + 0.13 * w);
    const a = lerp(a0, 0.1, pull) + fl, len = L0 * (0.72 + 0.4 * hash(i * 3.1 + ph));
    flsLeaf(c, tx, ty, a, len, len * 0.1, len * 0.24 * (1 - pull * 0.6), LL);
  }
  c.fill();
  if (LL) { c.strokeStyle = C[2]; c.lineWidth = 1.2; c.stroke(LL); c.fillStyle = C[3]; c.beginPath(); for (const [dx, dy] of [[-2.6, 3], [2, 3.6], [-0.4, 5.6]]) { c.moveTo(tx + dx + 2.4, ty + dy); c.arc(tx + dx, ty + dy, 2.4, 0, Math.PI * 2); } c.fill(); }
}
// A palm made once into a Path2D (far away: it only leans with its layer).
function flsPalmPath(P, r, x, base, h, lean) {
  const tx = x + lean * h, ty = base - h, w0 = Math.max(1, h * 0.028);
  flsPoly(P, [x - w0, base, x - w0 + lean * h * 0.3, base - h * 0.5, tx - w0 * 0.6, ty, tx + w0 * 0.6, ty, x + w0 + lean * h * 0.3, base - h * 0.5, x + w0, base]);
  for (let i = 0; i < 7; i++) {
    const a = lerp(-Math.PI - 0.4 + i * (Math.PI + 0.8) / 6, 0.1, 0.45) + (r() - 0.5) * 0.3, len = h * (0.2 + r() * 0.1), Q = new Path2D();
    const pts = []; const tmp = { moveTo: (a1, b1) => pts.push(a1, b1), lineTo: (a1, b1) => pts.push(a1, b1), closePath() {} };
    flsLeaf(tmp, tx, ty, a, len, len * 0.11, len * 0.2);
    flsPoly(P, pts);
  }
}
// A bald cypress: a flared, buttressed foot, a straight trunk, a few bare limbs and a flat, ragged crown of feathery tufts;
// Spanish moss hanging off it in long beards (into M). Cypress knees poke up round its foot.
function flsCypressPath(P, Cr, M, r, x, base, h, knees = true) {
  const tw = Math.max(2, h * 0.045), fl = tw * 2.6;
  flsPoly(P, [x - fl, base, x - fl * 0.55, base - h * 0.06, x - tw * 1.05, base - h * 0.2, x - tw * 0.6, base - h * 0.84, x + tw * 0.6, base - h * 0.84, x + tw * 1.05, base - h * 0.2, x + fl * 0.55, base - h * 0.06, x + fl, base]);
  for (let k = 0; k < 5; k++) {   // bare limbs reaching out
    const by = base - h * (0.5 + r() * 0.34), s = k % 2 ? 1 : -1, len = h * (0.12 + r() * 0.16), lw = Math.max(0.8, tw * 0.35);
    flsPoly(P, [x, by + lw * 2, x + s * len * 0.6, by - len * 0.18, x + s * len, by - len * 0.42, x + s * len, by - len * 0.42 - lw, x + s * len * 0.6, by - len * 0.18 - lw * 1.4, x, by - lw * 2]);
  }
  const n = 6 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {   // the crown: flat tufts, the flat top highest
    const u = r(), cx = x + (u - 0.5) * h * 0.55, cy = base - h * (0.66 + (1 - Math.abs(u - 0.5) * 1.4) * 0.3 + (r() - 0.5) * 0.05), rx = h * (0.07 + r() * 0.07), ry = h * (0.028 + r() * 0.022);
    flsOval(Cr, cx, cy, rx, ry); flsOval(Cr, cx + rx * 0.5, cy - ry * 0.5, rx * 0.6, ry * 0.8);
    for (let j = 0; j < 3; j++) {   // the moss under it
      const mx = cx + (r() - 0.5) * rx * 1.6, my = cy + ry * 0.4, len = h * (0.07 + r() * 0.15), wd = 0.7 + r() * 1.4 + h * 0.006, sw = (r() - 0.5) * 3;
      flsPoly(M, [mx - wd, my, mx - wd * 0.6 + sw * 0.3, my + len * 0.4, mx - wd * 0.3 + sw * 0.6, my + len * 0.7, mx + sw, my + len, mx + wd * 0.3 + sw * 0.6, my + len * 0.65, mx + wd * 0.5 + sw * 0.3, my + len * 0.35, mx + wd, my]);
    }
  }
  if (knees) for (let j = 0; j < 4; j++) { const kx = x + (j % 2 ? 1 : -1) * (fl + 3 + r() * 18), kh = 3 + r() * 7, kw = 2 + r() * 1.6; flsPoly(P, [kx - kw, base + 1, kx - kw * 0.3, base - kh, kx + kw * 0.3, base - kh, kx + kw, base + 1]); }
}
// A cypress dome far away (a clump of cypresses, tallest in the middle).
function flsDomePath(P, r, x, base, w, h) {
  P.rect(x - w * 0.5, base - h * 0.35, w, h * 0.35 + 6);
  const n = Math.max(4, Math.round(w / 12));
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, e = Math.pow(Math.sin(u * Math.PI), 0.7), cx = x + (u - 0.5) * w, cy = base - h * (0.3 + 0.62 * e) + r() * 4; flsOval(P, cx, cy, w / n * (0.8 + r() * 0.5), h * (0.1 + r() * 0.08)); P.rect(cx - 0.6, cy, 1.2, base - cy); }
}
// Sawgrass and reeds: a clump of thin blades (into P), and now and then cattails (their heads into Hd).
function flsGrassPath(P, Hd, r, x, base, h) {
  const n = 3 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 1.1 + (r() - 0.5) * 0.2, len = h * (0.55 + r() * 0.45), ex = x + Math.cos(a) * len, ey = base + Math.sin(a) * len, bw = 1 + h * 0.03;
    flsPoly(P, [x - bw + i * 0.8 - n * 0.4, base, ex, ey, x + bw + i * 0.8 - n * 0.4, base]);
  }
  if (Hd && r() < 0.35) for (let k = 0; k < 2; k++) { const cx = x + (k - 0.5) * 6, top = base - h * (1.1 + r() * 0.3); P.rect(cx - 0.5, top, 1, base - top); Hd.rect(cx - 1.6, top + 3, 3.2, h * 0.22); }
}
// A mangrove clump: a rounded crown on thin trunks, its arching prop roots (stroked: R) down into the water.
function flsMangrovePath(P, R, r, x, base, w, h) {
  const cy = base - h * 0.62;
  for (let i = 0; i < 7; i++) { const u = i / 6, e = Math.sin(u * Math.PI); flsOval(P, x + (u - 0.5) * w, cy - e * h * 0.26 + r() * 4, w * (0.13 + r() * 0.06), h * (0.17 + e * 0.12)); }
  for (let i = 0; i < 6; i++) {
    const rx0 = x + (r() - 0.5) * w * 0.5, ry0 = cy + h * 0.1, s = r() < 0.5 ? -1 : 1, rx1 = rx0 + s * (w * 0.12 + r() * w * 0.25);
    R.moveTo(rx0, ry0); R.quadraticCurveTo(lerp(rx0, rx1, 0.6) + s * w * 0.06, ry0 + (base - ry0) * 0.05, rx1, base + 2);
  }
  P.rect(x - w * 0.36, cy, w * 0.72, h * 0.08);
}
// A palmetto: a fan of stiff spiky leaves.
function flsPalmettoPath(P, r, x, base, s) {
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI + 0.3 + i * (Math.PI - 0.6) / 8 + (r() - 0.5) * 0.14, len = s * (0.7 + r() * 0.4), ca = Math.cos(a), sa = Math.sin(a);
    flsPoly(P, [x - sa * 2.2, base + ca * 2.2, x + ca * len, base + sa * len * 0.9, x + sa * 2.2, base - ca * 2.2]);
  }
}

// ---- Far away (screen space) ----------------------------------------------------------------------------------------
// The sky, the far wall of thunderheads, the rain curtains, the far shore, the far water and the lighthouse don't change
// while the dark stays the same, so they're drawn into one picture at the screen's own resolution (again when the dark
// deepens a step or the view changes) and copied onto the screen pixel for pixel. It slides by at FLS_SKYPAR.
function flsSky(c, L, bg, camX, n) {
  const k = Math.round(clamp(n, 0, 1) * 20), m = c.getTransform(), sc = m.a, span = W + 40 + Math.ceil(FLS_SKYPAR * L.worldW);
  let S = FLS_SKYC;
  if (!S || S.k !== k || S.sc !== sc || S.span !== span || S.bg !== bg) {
    const cv = S && S.sc === sc && S.span === span ? S.cv : document.createElement('canvas');
    cv.width = Math.ceil(span * sc); cv.height = Math.ceil((GROUND + 16) * sc);
    flsSkyArt(cv.getContext('2d'), bg, k / 20, sc);
    S = FLS_SKYC = { cv, k, sc, span, bg };
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(S.cv, Math.round(m.e - camX * FLS_SKYPAR * sc), Math.round(m.f - 10 * sc));
  c.restore();
}
function flsSkyArt(g, bg, u, sc) {   // (u = how dark: 0 day, 1 night)
  g.setTransform(sc, 0, 0, sc, 0, 10 * sc);
  const wd = g.canvas.width / sc + 2, P = {}, A = {};
  for (const key in FLS_PALS) { A[key] = flsLerp3(FLS_PALS[key][0], FLS_PALS[key][1], u); P[key] = flsRgb(A[key]); }
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  for (const [at, d, nt] of FLS_SKY) sky.addColorStop(at, flsMix(d, nt, u));
  g.fillStyle = sky; g.fillRect(0, -10, wd, GROUND + 18);
  const [mx, my] = FLS_MOON, mc = u > 0.5 ? '168,186,226' : '255,238,186', ma = u > 0.5 ? 0.2 * u : 0.3 * (1 - u);   // the sun (the moon) somewhere behind the clouds
  const gr = g.createRadialGradient(mx, my, 0, mx, my, 250);
  gr.addColorStop(0, `rgba(${mc},${ma})`); gr.addColorStop(0.35, `rgba(${mc},${ma * 0.4})`); gr.addColorStop(1, `rgba(${mc},0)`);
  g.fillStyle = gr; g.fillRect(mx - 250, my - 250, 500, 500);
  // The wall of thunderheads far away (lit tops), with rain curtains hanging under it down to the shore.
  g.fillStyle = P.wallLt; g.fill(bg.wall.Lt);   // (the light tops first: the billows cover all but a rim of it)
  g.fillStyle = P.wall; g.fill(bg.wall.P);
  const cg = g.createLinearGradient(0, GROUND - 156, 0, GROUND - 40);
  cg.addColorStop(0, flsRgb(A.wall, 0.75)); cg.addColorStop(0.6, flsRgb(A.wall, 0.35)); cg.addColorStop(1, flsRgb(A.wall, 0));
  g.fillStyle = cg;
  for (const [x, w, k] of bg.curtains) { g.globalAlpha = k; g.beginPath(); g.moveTo(x, GROUND - 152); g.lineTo(x + w, GROUND - 152); g.lineTo(x + w + 46, GROUND - 40); g.lineTo(x + 46, GROUND - 40); g.closePath(); g.fill(); }
  g.globalAlpha = 0.25; g.strokeStyle = P.wall; g.lineWidth = 1; g.stroke(bg.streaks);
  g.globalAlpha = 1;
  g.fillStyle = P.haze;   // haze low down (bands, cheaper than a gradient)
  for (let i = 0; i < 4; i++) { g.globalAlpha = 0.06 + i * 0.05; g.fillRect(0, GROUND - 150 + i * 28, wd, 28 + (i === 3 ? 80 : 0)); }
  g.globalAlpha = 1;
  // The far shore, the far water, the old lighthouse on its point.
  g.fillStyle = P.farWater; g.fillRect(0, GROUND - 40, wd, 50);
  g.fillStyle = P.sheen; g.globalAlpha = 0.5; g.fill(bg.farSheen); g.globalAlpha = 1;
  g.fillStyle = P.shore; g.fill(bg.shore);
  flsLighthouseArt(g, FLS_LH[0], FLS_LH[1], u);
}
function flsWallPath(r, span) {   // the far wall of thunderheads (sky picture x): towers of billows on a flat dark base, their tops lit
  const P = new Path2D(), Lt = new Path2D(), base = GROUND - 150;
  const lump = (x, y, rx, ry) => { flsOval(P, x, y, rx, ry); flsOval(Lt, x - rx * 0.05, y - Math.max(2.4, ry * 0.16), rx, ry); };
  for (let x = -40; x < span + 60; x += 38 + r() * 46) {
    const tall = 24 + r() * 46 + 84 * Math.max(0, Math.sin(x * 0.0062 + 1.4)), rx = 40 + r() * 36;
    for (let k = 0; k < 3; k++) { const u = k / 2; lump(x + (r() - 0.5) * 20 - u * 14, base - tall * u, rx * (1 - u * 0.42), rx * (0.34 - u * 0.08) + 4); }
  }
  lump(350, base - 168, 190, 13); lump(292, base - 158, 110, 20);   // an anvil spreading out on top of the tallest
  P.rect(-60, base - 10, span + 120, 26);
  return { P, Lt };
}
// The old lighthouse on a point of the far shore (x = its middle, base = its foot): it tapers, white with two red bands,
// windows up it, the gallery with its railing, the lantern room and a cap; the keeper's cottage beside it.
function flsLighthouseArt(g, x, base, u) {
  g.save(); g.translate(x, base); g.scale(FLS_LHK, FLS_LHK); g.translate(-x, -base);
  const C = (d, nt) => flsMix(d, nt, u), h = FLS_LHH, w0 = 9.5, w1 = 6, top = base - h, at = y => lerp(w0, w1, (base - y) / h);
  g.fillStyle = C([74, 88, 74], [13, 19, 28]); g.beginPath(); g.ellipse(x + 8, base + 3, 52, 9, 0, Math.PI, 0); g.fill();   // the point it stands on
  g.fillStyle = C([168, 160, 146], [40, 44, 58]); g.fillRect(x + 16, base - 12, 22, 12);   // the keeper's cottage
  poly(g, [x + 14, base - 12, x + 27, base - 21, x + 40, base - 12], C([120, 70, 60], [34, 28, 40]));
  g.fillStyle = u > 0.5 ? '#c8a05a' : C([60, 66, 72], [30, 30, 40]); g.fillRect(x + 22, base - 9, 4, 4); g.fillRect(x + 30, base - 9, 4, 4);
  poly(g, [x - w0, base, x - w1, top, x + w1, top, x + w0, base], C([222, 220, 210], [56, 62, 80]));   // the tower
  for (const [y0, y1] of [[base - 30, base - 42], [base - 62, base - 72]]) poly(g, [x - at(y0), y0, x - at(y1), y1, x + at(y1), y1, x + at(y0), y0], C([168, 58, 48], [46, 28, 38]));
  poly(g, [x + 1.5, base, x + 1, top, x + w1, top, x + w0, base], 'rgba(0,0,0,0.16)');   // (the shady side)
  g.fillStyle = C([60, 66, 72], [20, 22, 30]); for (const wy of [base - 20, base - 52, base - 82]) g.fillRect(x - 1, wy, 2, 4);
  g.fillStyle = C([50, 52, 56], [14, 16, 22]); g.fillRect(x - w1 - 3.5, top - 2.4, (w1 + 3.5) * 2, 2.6);   // the gallery
  g.fillRect(x - w1 - 3.5, top - 7, (w1 + 3.5) * 2, 0.8); for (let k = 0; k <= 4; k++) g.fillRect(x - w1 - 3.5 + k * (w1 + 3.5) / 2, top - 7, 0.8, 5);
  g.fillStyle = C([64, 74, 84], [18, 22, 32]); g.fillRect(x - 4.5, top - 14, 9, 11.6);   // the lantern room's glass
  g.fillStyle = C([40, 42, 46], [12, 14, 20]); g.fillRect(x - 0.4, top - 14, 0.8, 11.6);
  poly(g, [x - 6, top - 14, x - 3, top - 19, x + 3, top - 19, x + 6, top - 14], C([60, 62, 66], [18, 20, 28]));   // the cap
  g.fillRect(x - 0.6, top - 23, 1.2, 4); circle(g, x, top - 23.5, 1.3, C([60, 62, 66], [18, 20, 28]));
  g.restore();
}
function flsBeamArt() {   // the lighthouse's beam: a long wedge of light fading out (drawn once, then scaled to however it points)
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64;
  const g = cv.getContext('2d');
  for (const [hw, a] of [[30, 0.35], [18, 0.5], [8, 0.8]]) {
    const gr = g.createLinearGradient(0, 0, 512, 0);
    gr.addColorStop(0, `rgba(255,244,206,${a})`); gr.addColorStop(0.2, `rgba(255,240,200,${a * 0.5})`); gr.addColorStop(1, 'rgba(255,236,190,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 30); g.lineTo(512, 32 - hw); g.lineTo(512, 32 + hw); g.lineTo(0, 34); g.closePath(); g.fill();
  }
  return cv;
}
function flsLamp(c, camX, t, n) {   // the lighthouse's lamp and its beam going round (two beams, opposite ways)
  const x = FLS_LH[0] - camX * FLS_SKYPAR, y = FLS_LH[1] - (FLS_LHH + 8) * FLS_LHK, th = t * 0.8, a0 = 0.22 + 0.6 * n;
  if (!FLS_BEAM) FLS_BEAM = flsBeamArt();
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const k of [0, Math.PI]) {
    const s = Math.sin(th + k), cz = Math.cos(th + k), len = 600 * Math.abs(s);
    if (len > 6) { c.save(); c.translate(x, y); c.scale((s < 0 ? -len : len) / 512, 0.55 + 0.45 * Math.abs(cz)); c.globalAlpha = a0 * (0.6 + 0.4 * cz); c.drawImage(FLS_BEAM, 0, -32); c.restore(); }
    if (cz > 0.2) { const f = cz ** 8; flsGlow(c, x, y, 6 + 30 * f, 5 + 22 * f, a0 * (0.5 + 0.5 * f), '255,242,204'); }
  }
  flsGlow(c, x, y, 7, 6, a0, '255,236,190');
  c.restore();
  circle(c, x, y, 1.8, '#fff6d8');
}

// The storm clouds rolling by (three layers drifting right on the wind, the lower ones faster): each lump's light rim is
// filled first (Rim, a little lower), then the cloud over it (P), so a thin lit edge shows along every roll; Tx = darker
// streaks inside. The lumps are also kept in chunks FLS_CH wide (Ch), so a flash lights just the ones near it (solid fills:
// a gradient over the whole cloud cost too much on computers without a graphics chip).
const FLS_CH = 160;
function flsCloudLayer(r, span, kind) {
  const P = new Path2D(), Rim = new Path2D(), Tx = new Path2D(), Ch = [];
  const lump = (x, y, rx, ry) => {
    flsOval(P, x, y, rx, ry); flsOval(Rim, x + rx * 0.05, y + Math.max(1.6, ry * 0.15), rx, ry);
    const i = Math.max(0, Math.floor((x + 80) / FLS_CH)); while (Ch.length <= i) Ch.push(new Path2D()); flsOval(Ch[i], x, y, rx, ry);
  };
  if (kind === 0) {   // the overcast deck high up, its underside in long rolls
    P.rect(-80, -60, span + 160, 140);
    for (let x = -60; x < span + 60; x += 36 + r() * 46) lump(x, 82 + r() * 24 + 12 * Math.sin(x * 0.009), 60 + r() * 70, 14 + r() * 14);
    for (let i = 0; i < 16; i++) flsOval(Tx, r() * span, 8 + r() * 70, 80 + r() * 160, 4 + r() * 8);
  } else if (kind === 1) {   // long rolls of cloud lower down, in patches
    for (let x = 0; x < span; x += 200 + r() * 240) {
      const len = 180 + r() * 260, y = 142 + r() * 46, m = Math.round(len / 34);
      for (let k = 0; k < m; k++) { const u = k / (m - 1), e = Math.sin(u * Math.PI); lump(x + u * len + (r() - 0.5) * 10, y + (1 - e) * 8 + r() * 5, 26 + 36 * e + r() * 14, 6 + 16 * e + r() * 3); }
      flsOval(Tx, x + len * 0.5, y - 6, len * 0.32, 4);
    }
  } else {   // ragged scud racing by underneath
    for (let x = 0; x < span; x += 80 + r() * 140) {
      const len = 50 + r() * 130, y = 210 + r() * 80, m = Math.round(len / 12);
      for (let k = 0; k < m; k++) { const u = k / (m - 1), e = Math.pow(Math.sin(u * Math.PI), 0.8); lump(x + u * len + (r() - 0.5) * 6, y + (r() - 0.5) * 4 - e * 3, 8 + 14 * e, 1.6 + 5 * e * (0.6 + r() * 0.6)); }
    }
  }
  return { P, Rim, Tx, Ch, span };
}
// Lightning far away: now and then a flash inside the clouds (two or three quick flickers), sometimes a thin bolt down to
// the horizon. null most of the time. (From the clock: the same on every screen.)
function flsFlash(t) {
  const per = 1.7, s = Math.floor(t / per);
  if (hash(s * 3.17 + 0.5) > 0.62) return null;
  const d = t - s * per - hash(s * 5.1) * 0.8;
  if (d < 0 || d > 0.5) return null;
  const k = Math.max(0, 1 - d / 0.09) + 0.75 * Math.max(0, 1 - Math.abs(d - 0.2) / 0.06) + 0.45 * Math.max(0, 1 - Math.abs(d - 0.36) / 0.08);
  return { k: Math.min(1, k) * (0.45 + 0.55 * hash(s * 9.3)), x: 60 + hash(s * 7.7) * (W - 120), y: 120 + hash(s * 2.3) * 100, s, bolt: hash(s * 4.4) < 0.4 };
}
function flsClouds(c, bg, camX, t, n) {
  const P = FLS_PAL, f = flsFlash(t), hb = G.hurri && G.hurri.bolt;
  let fx = 0, fy = 0, fk = 0, fr = 260;
  if (f) { fx = f.x; fy = f.y; fk = f.k * (0.4 + 0.5 * n); }
  if (hb && hb.max > 0) {   // the storm striking close by lights up the whole sky over it
    const k = clamp(hb.t / hb.max, 0, 1), m = c.getTransform(), bx = (hb.x1 - camX) * ZOOM * RES / (m.a || RES);
    if (k * 0.9 > fk) { fx = bx; fy = 150; fk = k * 0.9; fr = 560; }
  }
  for (const Ly of bg.clouds) {
    const off = flsWrap(camX * Ly.par - t * Ly.v, Ly.span);
    for (let i = 0; i < 2; i++) {
      const ox = i * Ly.span - off;
      if (ox > W + 160 || ox + Ly.span < -160) continue;   // (that copy is off the screen)
      c.save(); c.translate(ox, 0);
      c.fillStyle = P[Ly.col + 'Lt']; c.fill(Ly.Rim);
      c.fillStyle = P[Ly.col]; c.fill(Ly.P);
      c.fillStyle = P[Ly.col + 'Dk']; c.fill(Ly.Tx);
      if (fk > 0.02 && fx + fr > ox - 120 && fx - fr < ox + Ly.span + 120) {   // lit up from inside: the lumps near the flash
        c.fillStyle = '#b4c6fa';
        for (let j = 0; j < Ly.Ch.length; j++) {
          const d = Math.abs(ox + j * FLS_CH - 80 + FLS_CH / 2 - fx), fall = 1 - d / (fr + FLS_CH * 0.5);
          if (fall <= 0) continue;
          c.globalAlpha = 0.5 * fk * fall * fall; c.fill(Ly.Ch[j]);
        }
        c.globalAlpha = 1;
      }
      c.restore();
    }
  }
  if (fk > 0.02) { c.save(); c.globalCompositeOperation = 'lighter'; flsGlow(c, fx, fy + 30, fr * 0.8, fr * 0.36, 0.24 * fk, '120,140,210'); c.restore(); }
  if (f && f.bolt && f.k > 0.25) {   // a thin bolt far away, down to the horizon
    const r = seeded(f.s * 31 + 7), x1 = f.x + (r() - 0.5) * 140, y1 = GROUND - 44;
    c.strokeStyle = `rgba(214,228,255,${0.7 * f.k})`; c.lineWidth = 1.1; c.lineJoin = 'round'; c.beginPath(); c.moveTo(f.x, f.y + 26);
    for (let i = 1; i <= 9; i++) { const u = i / 9; c.lineTo(lerp(f.x, x1, u) + (i < 9 ? (r() - 0.5) * 22 : 0), lerp(f.y + 26, y1, u)); }
    c.stroke();
  }
}

// The FISH CAMP on stilts (middle layer; X = its middle): a plank shack on posts out in the water, a rusty tin roof with a
// stovepipe, one window boarded up for the hurricane (an X of planks), one window and a lantern on the porch that light up at
// night (live), crab traps on the porch, a FISH CAMP sign.
function flsShackArt(c, X, night) {
  const k = night ? 1 : 0, C = (d, nt) => flsMix(d, nt, k);
  const g = GROUND - 24, fl = g - 38, top = fl - 48, wd = 104, x0 = X - wd / 2;
  const post = C([72, 70, 60], [16, 20, 30]), plank = C([116, 110, 92], [30, 36, 50]), plankDk = C([98, 94, 80], [24, 29, 42]), roof = C([112, 110, 102], [32, 36, 50]), rust = C([128, 92, 64], [40, 32, 40]);
  c.fillStyle = post;   // the stilts and their braces
  for (const px of [x0 + 6, x0 + 38, x0 + 70, x0 + wd - 6, x0 + wd + 30]) c.fillRect(px - 2.4, fl, 4.8, g - fl + 4);
  c.strokeStyle = post; c.lineWidth = 1.4; c.beginPath();
  for (const [a, b] of [[x0 + 6, x0 + 38], [x0 + 38, x0 + 70], [x0 + 70, x0 + wd - 6]]) { c.moveTo(a, fl + 2); c.lineTo(b, g - 4); c.moveTo(b, fl + 2); c.lineTo(a, g - 4); }
  c.stroke();
  c.fillStyle = plankDk; c.fillRect(x0 - 4, fl - 4, wd + 40, 5);   // the floor and the porch out to the right
  c.fillStyle = post; c.fillRect(x0 + wd + 2, fl - 26, 2.4, 22); c.fillRect(x0 + wd + 32, fl - 26, 2.4, 22); c.fillRect(x0 + wd + 2, fl - 26, 32.4, 2); c.fillRect(x0 + wd + 2, fl - 15, 32.4, 1.6);   // the porch rail
  c.fillStyle = plank; c.fillRect(x0, top, wd, fl - top - 4);   // the walls: planks
  c.fillStyle = plankDk; for (let y = top + 6; y < fl - 5; y += 6) c.fillRect(x0, y, wd, 1);
  c.fillStyle = C([60, 54, 46], [14, 17, 26]); c.fillRect(x0 + 12, top + 10, 26, 20); c.fillRect(x0 + 56, top + 10, 24, 20);   // the windows
  c.fillStyle = C([130, 116, 96], [36, 40, 54]); c.save(); c.translate(x0 + 25, top + 20);   // boarded up: an X of planks
  for (const a of [0.62, -0.62]) { c.save(); c.rotate(a); c.fillRect(-18, -2.6, 36, 5.2); c.restore(); }
  c.restore();
  c.fillStyle = C([80, 72, 60], [20, 24, 34]); c.fillRect(x0 + 67, top + 10, 1.6, 20); c.fillRect(x0 + 56, top + 19, 24, 1.6);   // (the other window's frame)
  c.fillStyle = C([70, 58, 44], [18, 20, 30]); c.fillRect(x0 + wd - 22, top + 8, 15, fl - top - 12);   // the door
  circle(c, x0 + wd - 10, top + 26, 1.2, C([200, 180, 110], [70, 64, 50]));
  poly(c, [x0 - 12, top + 3, x0 + wd * 0.42, top - 26, x0 + wd + 14, top + 3], roof);   // the tin roof, rust running down it
  c.fillStyle = rust; for (const [dx, w] of [[10, 8], [34, 12], [70, 10], [92, 6]]) c.fillRect(x0 + dx, top - 6 + Math.abs(dx - wd * 0.42) * 0.2, w, 4);
  c.strokeStyle = C([84, 80, 76], [24, 28, 40]); c.lineWidth = 0.8; c.beginPath(); for (let dx = -6; dx < wd + 10; dx += 7) { const yy = top + 3 - Math.max(0, 26 - Math.abs(x0 + dx - x0 - wd * 0.42) * 26 / (wd * 0.55)); c.moveTo(x0 + dx, top + 3); c.lineTo(x0 + dx + (x0 + wd * 0.42 - x0 - dx) * 0.12, yy + 2); } c.stroke();
  c.fillStyle = C([60, 60, 62], [18, 20, 28]); c.fillRect(x0 + 74, top - 30, 4, 18);   // the stovepipe
  c.fillStyle = C([200, 190, 160], [54, 58, 70]); c.fillRect(x0 + wd + 6, fl - 36, 26, 9);   // the FISH CAMP sign on the porch post
  text(c, 'FISH CAMP', x0 + wd + 19, fl - 31.4, { size: 4.6, color: C([150, 50, 40], [60, 34, 44]) });
  c.strokeStyle = C([96, 90, 70], [26, 30, 40]); c.lineWidth = 0.6;   // crab traps stacked on the porch
  for (const [bx, by] of [[x0 + wd + 8, fl - 14], [x0 + wd + 20, fl - 14], [x0 + wd + 13, fl - 24]]) { c.fillStyle = C([70, 70, 60], [20, 24, 32]); c.fillRect(bx, by, 11, 10); c.beginPath(); for (let q = 2; q < 11; q += 3) { c.moveTo(bx + q, by); c.lineTo(bx + q, by + 10); c.moveTo(bx, by + q); c.lineTo(bx + 11, by + q); } c.stroke(); }
  c.fillStyle = C([90, 80, 66], [22, 26, 36]); for (let i = 0; i < 6; i++) c.fillRect(x0 + wd + 36, fl + i * 6, 6, 1.4);   // the ladder down to the water
  c.fillRect(x0 + wd + 36, fl - 2, 1.2, 38); c.fillRect(x0 + wd + 41, fl - 2, 1.2, 38);
}
function flsShackLights(c, X, t, n) {   // its window and the porch lantern at night
  if (n < 0.05) return;
  const g = GROUND - 24, fl = g - 38, top = fl - 48, x0 = X - 52, fk = 0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 2.3);
  c.fillStyle = '#ffcf7a'; c.globalAlpha = 0.9 * n * fk; c.fillRect(x0 + 56, top + 10, 11, 9); c.fillRect(x0 + 68.6, top + 10, 11.4, 9); c.fillRect(x0 + 56, top + 20.6, 11, 9.4); c.fillRect(x0 + 68.6, top + 20.6, 11.4, 9.4); c.globalAlpha = 1;
  c.save(); c.globalCompositeOperation = 'lighter';
  flsGlow(c, x0 + 68, top + 20, 40, 30, 0.35 * n * fk, '255,190,110');
  const lx = x0 + 104 + 18 + Math.sin(t * 2.6) * 1.6, ly = fl - 44;   // the lantern swings in the wind
  flsGlow(c, lx, ly, 26, 26, 0.55 * n * fk, '255,200,120');
  flsGlow(c, lx, g + 6, 30, 5, 0.3 * n * fk, '255,190,110');   // (its light on the water)
  c.restore();
  circle(c, lx, ly, 2, '#fff0c0');
}

// ---- Close by (world space) -----------------------------------------------------------------------------------------
const FLS_TREE = { trunk: '#5e5446', ring: '#463e34', frond: '#48663a', nut: '#4a3a24' };
const FLS_TREEC = [FLS_TREE.trunk, FLS_TREE.ring, FLS_TREE.frond, FLS_TREE.nut];
// The fort's raised platform: sand on top (shells, puddles, sea oats along the back), the wooden bulkhead under it with
// sandbags along its top edge. a..b (world x); edge = where it ends (the swamp starts).
function flsPlatform(c, a, b, t, w, edge) {
  const g = GROUND, f0 = g + FLS_FACE[0], f1 = g + FLS_FACE[1];
  c.fillStyle = '#b6a27a'; c.fillRect(a, g - 14, b - a, 14 + FLS_FACE[0]);   // the sand
  c.fillStyle = '#9c8862'; c.fillRect(a, g - 14, b - a, 2.6);   // (wet along the back)
  c.fillStyle = '#c6b28a'; c.fillRect(a, g - 9, b - a, 1.2); c.fillRect(a, g + 1, b - a, 1.6);
  c.fillStyle = '#a8946e'; c.fillRect(a, g - 5, b - a, 1.2);
  c.fillStyle = '#ece4d0'; c.beginPath();   // shells and bits of coral
  for (let x = Math.floor(a / 17) * 17; x < b; x += 17) { const k = hash(x * 0.71); if (k < 0.45) continue; const sx = x + k * 11, sy = g - 11 + hash(x * 1.9) * 15; c.moveTo(sx + 1.8, sy); c.ellipse(sx, sy, 1.8, 1.1, 0, Math.PI, 0); }
  c.fill();
  c.fillStyle = '#857558'; c.beginPath(); for (let x = Math.floor(a / 11) * 11; x < b; x += 11) { const k = hash(x * 0.53); c.rect(x + k * 7, g - 12 + hash(x * 2.7) * 16, 1.4, 1.1); } c.fill();
  c.fillStyle = 'rgba(70,84,90,0.55)'; c.beginPath();   // puddles (the rain makes rings on them: drawStormRain)
  for (let x = Math.floor(a / 97) * 97; x < b; x += 97) { const k = hash(x * 0.17); if (k < 0.45 || x > edge - 60) continue; c.moveTo(x + k * 40 + 10 + k * 12, g - 4 + k * 6); c.ellipse(x + k * 40, g - 4 + k * 6, 10 + k * 12, 2.2, 0, 0, Math.PI * 2); }
  c.fill();
  c.strokeStyle = '#6e7a4a'; c.lineWidth = 1; c.beginPath();   // sea oats along the back, bending in the wind
  const sw = 3 + 4 * w, heads = [];
  for (let x = Math.floor(a / 29) * 29; x < b; x += 29) {
    const k = hash(x * 0.37); if (k < 0.4) continue;
    for (let j = -2; j <= 2; j++) { const bx = x + k * 12 + j * 2.4, h = 10 + hash(x + j) * 12, ex = bx + sw * h / 18 + Math.sin(t * 5 + x + j) * 1.2; c.moveTo(bx, g - 13); c.quadraticCurveTo(bx, g - 13 - h * 0.6, ex, g - 13 - h); if (j === 0 || j === 2) heads.push(ex, g - 13 - h); }
  }
  c.stroke();
  c.fillStyle = '#c8b480'; c.beginPath(); for (let i = 0; i < heads.length; i += 2) { c.moveTo(heads[i] + 1.4, heads[i + 1] + 2); c.ellipse(heads[i], heads[i + 1] + 2, 1.4, 3.2, -0.4, 0, Math.PI * 2); } c.fill();
  // the bulkhead: planks, posts, a cap rail
  c.fillStyle = '#5c4a38'; c.fillRect(a, f0, b - a, f1 - f0);
  c.fillStyle = '#4a3a2c'; for (let y = f0 + 7; y < f1; y += 7) c.fillRect(a, y, b - a, 1.2);
  c.fillStyle = 'rgba(30,40,30,0.35)'; c.fillRect(a, f1 - 9, b - a, 9);   // (green slime where the water laps)
  c.fillStyle = '#423428'; c.beginPath(); c.fillStyle = '#6e5a44';
  for (let x = Math.floor(a / 72) * 72; x < b; x += 72) { if (x > edge - 10) continue; c.rect(x - 4.5, f0 - 2, 9, f1 - f0 + 12); }
  c.fill();
  c.fillStyle = '#86705a'; c.beginPath(); for (let x = Math.floor(a / 72) * 72; x < b; x += 72) { if (x > edge - 10) continue; c.rect(x - 4.5, f0 - 2, 2.4, f1 - f0 + 12); c.moveTo(x + 4.5, f0 - 2); c.ellipse(x, f0 - 2, 4.5, 1.8, 0, 0, Math.PI * 2); } c.fill();
  c.fillStyle = '#7a6650'; c.fillRect(a, f0 - 1, Math.min(b, edge) - a, 3);   // the cap rail
  flsBagRow(c, a, Math.min(b, edge - 26), f0 + 2, t);   // sandbags along the edge
}
// A row of sandbags along y (one fill for the dark, one for the bags, one for the light on them), a second layer here and there.
function flsBagRow(c, a, b, y, t) {
  const bags = [];
  for (let x = Math.floor(a / 23) * 23; x < b + 23; x += 23) {
    if (x > b) break;
    const k = hash(x * 0.29); if (k < 0.12) continue;
    bags.push(x + k * 3, y, 11.5 + k * 1.5, 4.8);
    if (hash(x * 0.61) < 0.3 && x + 34 < b) bags.push(x + 11 + k * 3, y - 7.2, 11 + k * 1.2, 4.6);
  }
  const pass = (col, dy, kx, ky) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < bags.length; i += 4) { const [bx, by, rx, ry] = [bags[i], bags[i + 1] + dy, bags[i + 2] * kx, bags[i + 3] * ky]; c.moveTo(bx + rx, by); c.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2); } c.fill(); };
  pass('#7a6c4a', 0.6, 1, 1.04); pass('#b0a072', -0.2, 0.94, 0.86); pass('#c8ba8c', -2, 0.62, 0.32);
  c.fillStyle = '#7a6c4a'; c.beginPath(); for (let i = 0; i < bags.length; i += 4) c.rect(bags[i] + bags[i + 2] * 0.6, bags[i + 1] - 3.4, 1, 6); c.fill();   // (the tied ends)
}
// The water (from y0 down to bot, a..b): one fill of the water's colours, ripples coming and going on it.
function flsWater(c, a, b, y0, bot, t, n) {
  c.fillStyle = FLS_WG; c.fillRect(a, y0, b - a, bot - y0);
  c.fillStyle = flsMix([170, 176, 150], [60, 74, 96], n); c.globalAlpha = 0.45; c.beginPath();
  for (let gx = Math.floor(a / 19) * 19; gx < b; gx += 19) {
    const h = hash(gx * 0.31), y = y0 + 2 + (h * h) * (bot - y0 - 6), s = Math.sin(t * (1.1 + h * 1.8) + gx * 0.9);
    if (s < 0.25) continue;
    c.rect(gx + hash(gx * 1.7) * 12, y, (3 + h * 10) * (0.7 + 0.6 * (y - y0) / 60), 1);
  }
  c.fill(); c.globalAlpha = 1;
}
// The swamp out past the edge: the water, wind streaks on it, lily pads, cypress knees along the far side.
function flsSwampWater(c, a, b, bot, t, n, w, camX) {
  const top = FLS_WTOP;
  flsWater(c, a, b, top, bot, t, n);
  c.fillStyle = flsMix([44, 54, 40], [8, 12, 18], n); c.fillRect(a, top - 1, b - a, 2.6);   // the far bank's dark edge
  c.fillStyle = flsMix([180, 186, 160], [70, 86, 110], n);   // gusts ruffling the water: pale streaks sliding by
  for (let i = 0; i < 5; i++) {
    const span = VW + 500, x = camX - 250 + flsWrap(hash(i * 5.7) * span + t * (50 + 26 * i) * (0.6 + 0.6 * w), span), y = top + 6 + hash(i * 2.9) * 54;
    if (x + 140 < a || x - 140 > b) continue;
    c.globalAlpha = 0.07 + 0.06 * w; c.beginPath(); c.ellipse(x, y, 90 + hash(i) * 60, 1.6 + (y - top) * 0.04, 0, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  // lily pads (a notch cut in each), some with a flower; they bob
  const pads = [], flw = [];
  for (let x = Math.floor(a / 41) * 41; x < b; x += 41) {
    const k = hash(x * 0.47); if (k > 0.5) continue;
    const near = hash(x * 1.3) < 0.75, px = x + hash(x * 2.1) * 30, py = near ? GROUND + 12 + hash(x * 3.3) * 50 : top + 4 + hash(x * 3.3) * 5, r = (near ? 6 + k * 10 : 3 + k * 4) * (0.7 + 0.5 * (py - top) / 70);
    pads.push(px, py + Math.sin(t * 1.3 + x) * 0.5, r, hash(x * 5.1) * 6);
    if (hash(x * 0.83) < 0.3) flw.push(px + r * 0.2, py - 1, hash(x * 7.7) < 0.5);
  }
  const padPass = (col, kr, dy) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < pads.length; i += 4) { const [px, py, r, a0] = [pads[i], pads[i + 1] + dy, pads[i + 2] * kr, pads[i + 3]]; c.moveTo(px, py); c.ellipse(px, py, r, r * 0.3, 0, a0 + 0.3, a0 + Math.PI * 2 - 0.15); c.closePath(); } c.fill(); };
  padPass('#2e4a2a', 1.06, 0.6); padPass('#4a7a3c', 1, 0); padPass('#6a9a52', 0.55, -0.5);
  for (let i = 0; i < flw.length; i += 3) {
    const fx = flw[i], fy = flw[i + 1];
    c.fillStyle = flw[i + 2] ? '#f2e8ee' : '#f0a8c4'; c.beginPath(); for (const [dx, dy] of [[-2.4, 0], [2.4, 0], [-1.2, -1.6], [1.2, -1.6], [0, -2.4]]) { c.moveTo(fx + dx + 1.4, fy + dy); c.ellipse(fx + dx, fy + dy, 1.4, 2, dx * 0.3, 0, Math.PI * 2); } c.fill();
    circle(c, fx, fy - 0.6, 1, '#f2d24a');
  }
  c.fillStyle = '#5a5044'; c.beginPath();   // cypress knees poking up along the far side
  for (let x = Math.floor(a / 57) * 57; x < b; x += 57) { const k = hash(x * 0.93); if (k < 0.55) continue; for (let j = 0; j < 3; j++) { const kx = x + j * 7 + k * 20, kh = 4 + hash(x + j * 3) * 7, kw = 2 + k; c.moveTo(kx - kw, top + 3); c.lineTo(kx - 0.6, top + 2 - kh); c.lineTo(kx + 0.6, top + 2 - kh); c.lineTo(kx + kw, top + 3); c.closePath(); } }
  c.fill();
}
// Reeds and cattails along the far side of the water (live: they bend in the wind).
function flsReeds(c, a, b, t, w) {
  const top = FLS_WTOP + 2, sw = 4 + 9 * w, heads = [];
  c.strokeStyle = '#4e5e36'; c.lineWidth = 1.1; c.beginPath();
  for (let x = Math.floor(a / 23) * 23; x < b; x += 23) {
    const k = hash(x * 0.41); if (k < 0.3) continue;
    const m = 3 + Math.floor(k * 4);
    for (let j = 0; j < m; j++) {
      const bx = x + k * 10 + j * 2.6, h = 12 + hash(x * 0.3 + j) * 22, ex = bx + sw * h / 30 + Math.sin(t * (4 + k * 3) + x * 0.1 + j) * (1 + 1.6 * w);
      c.moveTo(bx, top); c.quadraticCurveTo(bx, top - h * 0.55, ex, top - h);
      if (j === 1 && k > 0.75) heads.push(ex + (bx - ex) * 0.12, top - h * 0.86);
    }
  }
  c.stroke();
  c.fillStyle = '#6a4a2e'; c.beginPath(); for (let i = 0; i < heads.length; i += 2) { c.moveTo(heads[i] + 1.6, heads[i + 1]); c.ellipse(heads[i], heads[i + 1], 1.6, 4.4, 0.3 * w, 0, Math.PI * 2); } c.fill();
}
// The two red and black HURRICANE WARNING flags on their pole behind the keep, snapping in the wind (live).
function flsFlags(c, px, t, w) {
  const g = GROUND - 11, top = g - 290;
  fillRR(c, px - 2.6, top, 5.2, g - top, 2, '#8a9098'); c.fillStyle = '#c0c6ce'; c.fillRect(px - 1.6, top + 2, 1.3, g - top - 4);
  circle(c, px, top - 3, 4, '#c8a040'); circle(c, px - 1.2, top - 4.2, 1.4, '#f0d080');
  fillRR(c, px - 10, g - 6, 20, 9, 2, '#7a7a76');
  c.strokeStyle = '#d8d0c0'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(px - 3, top + 4); c.quadraticCurveTo(px - 3 + 4 * w, (top + g) / 2, px - 3, g - 40); c.stroke();   // the rope, blowing
  fillRR(c, px - 1, g - 42, 5, 3, 1, '#5a5a5a');   // its cleat
  flsFlag(c, px + 2.6, top + 8, 40, 32, t, 0, w); flsFlag(c, px + 2.6, top + 48, 40, 32, t, 1.9, w);
}
function flsFlag(c, x, y, fw, fh, t, ph, w) {   // one square red flag with a black square in the middle, flying out to the right
  const sp = 11 + 5 * w, amp = 1.8 + 3 * w, N = 8;
  const px = u => x + u * fw * (0.95 + 0.05 * Math.cos(t * sp + ph - u * 5.5)), py = (u, v) => y + v * fh + Math.sin(t * sp + ph - u * 5.5) * amp * u + u * u * (1 - w) * 5;
  const quad = (u0, u1, v0, v1) => { c.beginPath(); for (let i = 0; i <= N; i++) { const u = lerp(u0, u1, i / N); i ? c.lineTo(px(u), py(u, v0)) : c.moveTo(px(u), py(u, v0)); } for (let i = N; i >= 0; i--) { const u = lerp(u0, u1, i / N); c.lineTo(px(u), py(u, v1)); } c.closePath(); c.fill(); };
  c.fillStyle = '#cc3028'; quad(0, 1, 0, 1);
  c.fillStyle = '#18161a'; quad(0.3, 0.7, 0.3, 0.7);
  c.fillStyle = 'rgba(0,0,0,0.16)';   // shade in the folds
  for (let k = 0; k < 3; k++) { const u = flsWrap((t * sp + ph) / 5.5 + k * 1.14, 3.43) / 3.43; if (u > 0.08 && u < 0.92) quad(Math.max(0, u - 0.07), Math.min(1, u + 0.07), 0, 1); }
  c.fillStyle = '#9aa0a8'; c.fillRect(x - 2, y - 1, 3, 3); c.fillRect(x - 2, y + fh - 2, 3, 3);   // the clips
}
function flsBag(c, x, y, w, h, a) {   // one sandbag lying on its side, its middle at (x, y)
  c.save(); c.translate(x, y); if (a) c.rotate(a);
  fillRR(c, -w / 2, -h / 2, w, h, h * 0.45, '#7e7050'); fillRR(c, -w / 2 + 0.8, -h / 2 + 0.6, w - 1.6, h - 2, h * 0.4, '#b4a476');
  c.fillStyle = 'rgba(255,250,220,0.25)'; c.fillRect(-w / 2 + 3, -h / 2 + 1.4, w - 8, 1.4);
  c.fillStyle = '#7e7050'; c.fillRect(w / 2 - 4, -h / 2 + 1, 1, h - 2);
  c.restore();
}
// Low things along the back of the fort (in the gaps between the towers, walls and spots): x = the middle.
function flsBitArt(c, x, kind) {
  const g = GROUND - 12;
  const crate = (bx, by, s, word, col = '#a88452') => {
    fillRR(c, bx, by - s, s, s, 1, col); c.strokeStyle = '#6e5232'; c.lineWidth = 1.4; c.strokeRect(bx + 1.5, by - s + 1.5, s - 3, s - 3);
    c.beginPath(); c.moveTo(bx + 2, by - s + 2); c.lineTo(bx + s - 2, by - 2); c.stroke();
    if (word) { fillRR(c, bx + 2.5, by - s * 0.6, s - 5, 8, 1, 'rgba(238,230,206,0.9)'); text(c, word, bx + s / 2, by - s * 0.6 + 4.2, { size: Math.min(5.2, (s - 7) / (word.length * 0.9)), color: '#2a4a6a' }); }
  };
  const can = (cx, by, col) => { fillRR(c, cx - 6, by - 17, 12, 17, 2, col); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(cx + 3, by - 16, 2.4, 15); fillRR(c, cx - 4, by - 21, 5, 5, 1, col); c.fillStyle = '#2a2a2a'; c.fillRect(cx + 1, by - 20, 4, 2.4); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(cx - 4.5, by - 14, 1.6, 10); };
  if (kind === 'bags' || kind === 'bags2') {
    for (const [dx, dy, a] of [[-14, -4.5, 0], [0, -4.5, 0], [14, -4.5, 0], [-7, -12.5, 0.04], [7, -12.5, -0.04], [0, -20.5, 0]]) if (kind === 'bags' || Math.abs(dx) < 14) flsBag(c, x + dx, g + dy, 16, 8.5, a);
    if (kind === 'bags2') {   // a shovel stuck in the pile
      c.save(); c.translate(x + 10, g - 12); c.rotate(0.35); c.fillStyle = '#7a5a3a'; c.fillRect(-1.2, -30, 2.4, 26); c.fillRect(-4, -32, 8, 2.4); fillRR(c, -4, -5, 8, 10, 2, '#7a8288'); c.restore();
    }
  } else if (kind === 'crates') { crate(x - 20, g, 22, 'WATER', '#6a8aa0'); crate(x + 3, g, 18, 'FOOD'); crate(x - 13, g - 22, 15, ''); }
  else if (kind === 'cans') { can(x - 7, g, '#c83a2a'); can(x + 7, g, '#d8a82a'); }
  else if (kind === 'rope') {
    fillRR(c, x + 2, g - 14, 22, 14, 3, '#3a7ab8'); fillRR(c, x + 1, g - 16, 24, 4, 2, '#f2f2ee'); c.fillStyle = '#2a5a8a'; c.fillRect(x + 10, g - 10, 7, 2);   // a cooler
    c.strokeStyle = '#c8b07a'; c.lineWidth = 2; for (const ry of [0, -3, -6]) { c.beginPath(); c.ellipse(x - 12, g - 3 + ry, 10, 3, 0, 0, Math.PI * 2); c.stroke(); }   // a coil of rope
    c.strokeStyle = '#6a6e74'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 26, g); c.lineTo(x - 22, g - 26); c.moveTo(x - 29, g - 20); c.lineTo(x - 16, g - 23); c.stroke();   // an anchor leaning on it
    c.beginPath(); c.arc(x - 24, g - 5, 7, 0.1, Math.PI - 0.3); c.stroke(); c.lineCap = 'butt';
  }
}
// The old boardwalk at the back of the swamp (FLS_WALK = from, to): a plank deck on posts, a railing; it ends broken, a
// rail hanging and planks floating.
function flsWalkArt(c) {
  const [a, b] = FLS_WALK, top = GROUND - 34, wt = FLS_WTOP, wood = '#7a6e5e', dk = '#4e463c', lt = '#9a8e7a';
  c.fillStyle = dk; for (let x = a; x < b - 20; x += 56) c.fillRect(x - 3, top, 6, wt - top + 3);   // posts down into the water
  c.fillStyle = wood; c.fillRect(a - 6, top - 4, b - 40 - a + 6, 5); c.fillStyle = lt; c.fillRect(a - 6, top - 4, b - 40 - a + 6, 1.2);   // the deck
  c.fillStyle = dk; for (let x = a; x < b - 40; x += 9) c.fillRect(x, top - 4, 0.8, 5);
  c.fillStyle = wood; for (let x = a; x < b - 40; x += 56) c.fillRect(x - 2, top - 28, 4, 25);   // the railing
  c.fillRect(a - 4, top - 28, b - 60 - a, 3); c.fillRect(a - 4, top - 17, b - 60 - a, 2);
  c.fillStyle = lt; c.fillRect(a - 4, top - 28, b - 60 - a, 1);
  c.save(); c.translate(b - 60, top - 27); c.rotate(0.5); c.fillStyle = wood; c.fillRect(0, -1.5, 34, 3); c.restore();   // the broken end: a rail hanging down
  c.save(); c.translate(b - 42, top - 2); c.rotate(0.42); c.fillStyle = wood; c.fillRect(0, -2.5, 30, 5); c.restore();   // a plank slid into the water
  c.fillStyle = dk; c.fillRect(b - 20 - 3, top + 4, 6, wt - top - 1);   // (a snapped post)
  poly(c, [b - 23, top + 4, b - 20, top - 2, b - 17, top + 4], dk);
  c.fillStyle = wood; c.fillRect(b + 4, wt + 1, 26, 3); c.fillRect(b + 40, wt + 4, 18, 3);   // planks floating
}
// The NO SWIMMING sign (x = its post), leaning, with a gator on it.
function flsSignArt(c, x) {
  const wt = FLS_WTOP;
  c.save(); c.translate(x, wt + 3); c.rotate(0.07);
  c.fillStyle = '#5a4a3a'; c.fillRect(-2.5, -62, 5, 62);
  fillRR(c, -28, -82, 56, 30, 2, '#f2eee2'); c.strokeStyle = '#c8302a'; c.lineWidth = 2.4; rr(c, -26, -80, 52, 26, 2); c.stroke();
  text(c, 'NO SWIMMING', 0, -73, { size: 6.4, color: '#c8302a' });
  c.fillStyle = '#4a7a3a'; c.beginPath(); c.ellipse(-4, -62, 13, 3.2, 0, 0, Math.PI * 2); c.fill();   // the gator on it
  poly(c, [6, -63, 19, -61.6, 6, -60], '#4a7a3a'); poly(c, [-16, -62, -24, -60, -16, -60.4], '#4a7a3a');
  c.fillStyle = '#2a4a2a'; for (let i = -12; i < 6; i += 4) c.fillRect(i, -65.4, 2, 1.4);
  circle(c, 4, -64.6, 1.1, '#f2d24a'); c.fillStyle = '#fff'; for (let i = 8; i < 18; i += 2.4) poly(c, [i, -61.6, i + 1, -59.8, i + 2, -61.6]);
  c.restore();
}
// The airboat dock (x = its middle): a plank pier on pilings at the back of the swamp, a tyre for a bumper, a sign.
function flsDockArt(c, x) {
  const top = GROUND - 32, wt = FLS_WTOP, wood = '#7e6e58', dk = '#4a4036';
  c.fillStyle = dk; for (const px of [x - 66, x - 22, x + 22, x + 66]) { c.fillRect(px - 3.4, top - 14, 6.8, wt - top + 17); c.fillStyle = '#6a5c4a'; c.beginPath(); c.ellipse(px, top - 14, 3.4, 1.4, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = dk; }
  c.fillStyle = wood; c.fillRect(x - 74, top - 4, 148, 5); c.fillStyle = '#9a8a72'; c.fillRect(x - 74, top - 4, 148, 1.2);
  c.fillStyle = dk; for (let px = x - 72; px < x + 74; px += 8) c.fillRect(px, top - 4, 0.8, 5);
  c.fillStyle = '#1e1e22'; c.beginPath(); c.ellipse(x + 22, top + 5, 4, 6.5, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#3a3a40'; c.beginPath(); c.ellipse(x + 22, top + 5, 1.8, 3.6, 0, 0, Math.PI * 2); c.fill();   // a tyre bumper
  c.fillStyle = '#5a4a3a'; c.fillRect(x + 56, top - 46, 3, 42);   // the AIRBOAT RIDES sign
  fillRR(c, x + 32, top - 58, 52, 17, 2, '#e8d68a'); c.strokeStyle = '#6a4a2a'; c.lineWidth = 1.2; rr(c, x + 32, top - 58, 52, 17, 2); c.stroke();
  text(c, 'AIRBOAT', x + 58, top - 53.4, { size: 5.6, color: '#2a5a7a' }); text(c, 'RIDES', x + 58, top - 46, { size: 5, color: '#c8402a' });
}
// The rusty old airboat (x = its middle, y = its waterline): a flat aluminium hull with its bow turned up, benches, the
// driver's tall seat, the engine and the big FAN in its cage at the back, rudders behind it. (The propeller is live.)
const FLS_FAN = [-56, -42, 13, 30];   // the fan's cage: middle x, y (from the boat's x and waterline), half width, half height
function flsBoatArt(c, x, y) {
  const al = '#8e989c', alDk = '#6a7276', rust = '#9a5a32';
  poly(c, [x - 66, y - 11, x + 46, y - 11, x + 64, y - 18, x + 68, y - 16, x + 56, y + 3, x - 66, y + 3], alDk);   // the hull
  poly(c, [x - 66, y - 9, x + 46, y - 9, x + 62, y - 15, x + 63, y - 12, x + 52, y + 1, x - 66, y + 1], al);
  c.fillStyle = '#2a6a8a'; c.fillRect(x - 66, y - 9, 114, 1.8);
  c.fillStyle = rust; for (const [dx, w, h] of [[-58, 10, 5], [-26, 6, 4], [20, 12, 4], [40, 5, 6]]) c.fillRect(x + dx, y - 5, w, h);
  text(c, 'SWAMP TOURS', x - 4, y - 4.4, { size: 4.2, color: '#f2eee2' });
  fillRR(c, x - 2, y - 17, 18, 6, 1.5, '#a0522e'); fillRR(c, x + 22, y - 17, 18, 6, 1.5, '#a0522e');   // the benches
  fillRR(c, x + 4, y - 23, 6, 7, 1, '#e8e8e0'); c.fillStyle = '#c83a2a'; c.fillRect(x + 4, y - 20, 6, 1.6);   // (a cooler)
  c.strokeStyle = '#5a6066'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 34, y - 11); c.lineTo(x - 28, y - 40); c.moveTo(x - 20, y - 11); c.lineTo(x - 26, y - 40); c.stroke();   // the driver's tall seat
  fillRR(c, x - 34, y - 46, 14, 6, 2, '#2a2a2e'); fillRR(c, x - 35, y - 60, 5, 16, 2, '#2a2a2e');
  c.strokeStyle = '#3a3a3e'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 22, y - 42); c.lineTo(x - 14, y - 52); c.stroke();   // the stick
  fillRR(c, x - 52, y - 28, 16, 17, 2, '#3e4246'); c.fillStyle = '#5e6266'; c.fillRect(x - 50, y - 26, 12, 3);   // the engine
  c.fillStyle = '#2a2a2a'; c.fillRect(x - 40, y - 34, 3, 7);
  for (const dx of [-74, -79]) { c.fillStyle = '#5a6268'; c.fillRect(x + dx, y - 60, 3.4, 44); }   // the rudders, behind the fan
  c.strokeStyle = '#5a6268'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 76, y - 38); c.lineTo(x - 66, y - 38); c.stroke();
}
function flsBoatCage(c, x, y) {   // the fan's cage (over the propeller)
  const [fx, fy, rx, ry] = FLS_FAN;
  c.strokeStyle = '#3e4448'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(x + fx, y + fy, rx, ry, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = '#7a8288'; c.lineWidth = 1.4; c.stroke();
  c.strokeStyle = 'rgba(70,76,80,0.8)'; c.lineWidth = 0.6; c.beginPath();
  for (const k of [0.4, 0.75]) { c.moveTo(x + fx + rx * k, y + fy); c.ellipse(x + fx, y + fy, rx * k, ry * k, 0, 0, Math.PI * 2); }
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.moveTo(x + fx, y + fy); c.lineTo(x + fx + Math.cos(a) * rx, y + fy + Math.sin(a) * ry); }
  c.stroke();
  c.strokeStyle = '#4a5054'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + fx + 4, y + fy + ry - 2); c.lineTo(x + fx + 12, y - 11); c.moveTo(x + fx - 6, y + fy + ry - 4); c.lineTo(x + fx - 2, y - 11); c.stroke();   // its stand
}
function flsAirboat(c, x, t, w) {   // bobbing at the dock, its fan turning slowly in the wind, tied on with ropes
  const wl = FLS_WTOP + 5, bob = Math.sin(t * 1.8) * 1.4, tilt = Math.sin(t * 1.15 + 0.6) * 0.018;
  c.strokeStyle = '#c8b48a'; c.lineWidth = 1; c.beginPath();   // the ropes to the dock
  c.moveTo(x + 56, wl - 12 + bob); c.quadraticCurveTo(x + 64, wl - 6, x + 66 - 4, GROUND - 46 + 6);
  c.moveTo(x - 64, wl - 10 + bob); c.quadraticCurveTo(x - 66, wl - 4, x - 66 + 4, GROUND - 46 + 6); c.stroke();
  c.save(); c.translate(x, wl + bob); c.rotate(tilt); c.translate(-x, -wl);
  flsStamp(c, 'boat', x, wl, 160, 76, 84, 66, flsBoatArt, x, wl);
  const [fx, fy, rx, ry] = FLS_FAN, th = t * (1.2 + 2.4 * w);   // the propeller (two blades, seen a little from the side)
  c.fillStyle = '#5a4030'; c.beginPath();
  for (const k of [0, Math.PI]) { const ca = Math.cos(th + k), sa = Math.sin(th + k), ex = x + fx + ca * rx * 0.9, ey = wl + fy + sa * ry * 0.9, nx = -sa * 3.4 * (rx / ry), ny = ca * 3.4; c.moveTo(x + fx, wl + fy); c.quadraticCurveTo((x + fx + ex) / 2 + nx, (wl + fy + ey) / 2 + ny, ex, ey); c.quadraticCurveTo((x + fx + ex) / 2 - nx * 0.3, (wl + fy + ey) / 2 - ny * 0.3, x + fx, wl + fy); }
  c.fill();
  circle(c, x + fx, wl + fy, 3, '#2a2a2e');
  flsBoatCage(c, x, wl);
  c.restore();
  c.fillStyle = FLS_WG; c.fillRect(x - 70, wl - 1, 140, 8);   // the water over its bottom
  c.strokeStyle = 'rgba(190,200,180,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 70, wl - 1 + bob * 0.3); c.quadraticCurveTo(x, wl + 1, x + 66, wl - 1 - bob * 0.3); c.stroke();
}
// A channel marker (x = its piling): a green square sign with a number on a post, a reflector strip.
function flsMarkArt(c, x) {
  const wt = FLS_WTOP;
  c.fillStyle = '#4a4036'; c.fillRect(x - 3.5, wt - 88, 7, 92); c.fillStyle = '#6a5c4a'; c.fillRect(x - 3.5, wt - 88, 2, 92);
  fillRR(c, x - 13, wt - 96, 26, 26, 1, '#f2f2ea'); fillRR(c, x - 11, wt - 94, 22, 22, 1, '#2a8a4a');
  text(c, '5', x, wt - 82.6, { size: 11, color: '#f2f2ea' });
  c.fillStyle = '#e8e8e0'; c.fillRect(x - 11, wt - 74, 22, 1.6);
}
// A rowboat sunk at the stern, its bow sticking up out of the water (x = its middle). (The water goes over its sunk end.)
function flsRowArt(c, x) {
  const wt = FLS_WTOP + 4;
  c.save(); c.translate(x, wt); c.rotate(-0.22);
  poly(c, [-34, -4, 26, -4, 36, -14, 30, 4, -34, 4], '#6a4a30'); poly(c, [-34, -2, 26, -2, 33, -11, 28, 2, -34, 2], '#8a6440');
  c.fillStyle = '#5a3e28'; c.fillRect(-10, -8, 4, 5); c.fillRect(12, -8, 4, 5);
  c.fillStyle = '#e8e0cc'; c.fillRect(-30, -4, 60, 1.2);
  c.restore();
  c.strokeStyle = '#8a6440'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 36, wt + 4); c.lineTo(x + 62, wt + 2); c.stroke(); fillRR(c, x + 58, wt, 10, 4, 2, '#8a6440');   // an oar floating
}

THEMES.swamp = {
  fog: [110, 140, 128, 0.12],
  bg(bg, L, r) {
    const skySpan = W + 40 + Math.ceil(FLS_SKYPAR * L.worldW);
    bg.wall = flsWallPath(r, skySpan);
    bg.curtains = [];
    for (let x = -20; x < skySpan; x += 90 + r() * 160) bg.curtains.push([x, 40 + r() * 80, 0.35 + r() * 0.45]);
    bg.streaks = new Path2D();
    for (const [x, w] of bg.curtains) for (let k = 0; k < w / 6; k++) { const sx = x + r() * w, y0 = GROUND - 150 + r() * 30; bg.streaks.moveTo(sx, y0); bg.streaks.lineTo(sx + 30 + r() * 10, GROUND - 46); }
    bg.shore = new Path2D(); bg.shore.moveTo(-20, GROUND - 38);
    for (let x = -20; x <= skySpan + 20; x += 6) bg.shore.lineTo(x, GROUND - 40 - 3 * Math.sin(x * 0.02 + 1) - (hash(x * 0.37) > 0.6 ? 4 + hash(x) * 6 : 0) - (Math.abs(x - FLS_LH[0]) < 70 ? 3 : 0));
    bg.shore.lineTo(skySpan + 20, GROUND - 34); bg.shore.lineTo(-20, GROUND - 34); bg.shore.closePath();
    bg.farSheen = new Path2D();
    for (let i = 0; i < 40; i++) bg.farSheen.rect(r() * skySpan, GROUND - 32 + r() * 34, 10 + r() * 40, 1);
    bg.clouds = [Object.assign(flsCloudLayer(r, W + 360, 0), { v: 4, par: 0.012, col: 'cloud' }), Object.assign(flsCloudLayer(r, W + 640, 1), { v: 10, par: 0.02, col: 'roll' }),
      Object.assign(flsCloudLayer(r, W + 520, 2), { v: 28, par: 0.03, col: 'scud' })];
    const farSpan = W + Math.ceil(FLS_FAR * L.worldW) + 160, midSpan = W + Math.ceil(FLS_MID * L.worldW) + 220, nearSpan = W + Math.ceil(FLS_NEAR * L.worldW) + 200;
    bg.far = new Path2D(); bg.farHi = new Path2D();   // cypress domes and palms across the swamp (the lighthouse stays clear)
    for (let x = -60; x < farSpan; x += 70 + r() * 110) {
      if (Math.abs(x - FLS_LH[0]) < 110) continue;
      const w = 60 + r() * 120, h = 26 + r() * 40;
      flsDomePath(bg.far, r, x, GROUND - 30, w, h);
      if (r() < 0.6) flsPalmPath(bg.far, r, x + (r() - 0.5) * w * 0.6, GROUND - 30 - h * 0.4, 30 + r() * 30, 0.12);
      flsOval(bg.farHi, x - w * 0.1, GROUND - 30 - h * 0.78, w * 0.25, h * 0.1);
    }
    bg.far.rect(-60, GROUND - 31, farSpan + 60, 3);
    bg.mid = new Path2D(); bg.midMoss = new Path2D(); bg.midLow = new Path2D(); bg.midSheen = new Path2D();
    for (let x = 40 + r() * 60; x < midSpan; x += 170 + r() * 170) {
      if (Math.abs(x - FLS_SHACK) < 130) continue;
      flsCypressPath(bg.mid, bg.mid, bg.midMoss, r, x, GROUND - 22, 120 + r() * 80);
    }
    for (let x = -30; x < midSpan; x += 26 + r() * 30) flsOval(bg.midLow, x, GROUND - 24, 14 + r() * 16, 6 + r() * 10);   // low mangrove scrub along the water
    for (let i = 0; i < 50; i++) bg.midSheen.rect(r() * midSpan, GROUND - 20 + r() * 22, 8 + r() * 30, 1);
    bg.midPalms = [];
    for (let x = 180 + r() * 100; x < midSpan; x += 260 + r() * 260) if (Math.abs(x - FLS_SHACK) > 110) bg.midPalms.push([x, 104 + r() * 50, 0.04 + r() * 0.08, r() * 6]);
    bg.near = new Path2D(); bg.nearHd = new Path2D(); bg.nearRoots = new Path2D(); bg.nearHi = new Path2D();
    for (let x = -20; x < nearSpan; x += 13 + r() * 22) flsGrassPath(bg.near, bg.nearHd, r, x, GROUND - 12, 14 + r() * 22);
    for (let x = 90 + r() * 80; x < nearSpan; x += 240 + r() * 260) {
      if (r() < 0.55) flsMangrovePath(bg.near, bg.nearRoots, r, x, GROUND - 12, 70 + r() * 60, 56 + r() * 34);
      else flsPalmettoPath(bg.near, r, x, GROUND - 12, 20 + r() * 14);
    }
    for (let x = -20; x < nearSpan; x += 14 + r() * 10) flsOval(bg.nearHi, x, GROUND - 12, 8 + r() * 10, 3 + r() * 4);
    bg.near.rect(-20, GROUND - 13, nearSpan + 40, 20);
    bg.nearPalms = [];
    for (let x = 300 + r() * 200; x < nearSpan; x += 420 + r() * 380) bg.nearPalms.push([x, 128 + r() * 46, 0.05 + r() * 0.07, r() * 6]);
    // out in the world: a big bald cypress and a mangrove clump (Path2D, leaned over by the wind)
    bg.cyp = new Path2D(); bg.cypCrown = new Path2D(); bg.cypMoss = new Path2D(); flsCypressPath(bg.cyp, bg.cypCrown, bg.cypMoss, seeded(9137), FLS_CYP, FLS_WTOP + 2, 330);
    bg.mang = new Path2D(); bg.mangRoots = new Path2D(); flsMangrovePath(bg.mang, bg.mangRoots, seeded(5521), FLS_MANG, FLS_WTOP + 2, 150, 120);
    bg.leaves = IS_TOUCH ? 7 : 12;
  },
  backdrop(c, L, camX, bg) {
    const t = G.t, n = G.night || 0, P = FLS_PAL, w = flsWind(t);
    flsGrads(c, n);
    flsSky(c, L, bg, camX, n);   // the sky, the thunderheads far away, rain curtains, the far shore and the lighthouse (one picture)
    flsLamp(c, camX, t, n);
    flsClouds(c, bg, camX, t, n);
    // Across the swamp: cypress domes and palms, leaning in the gusts.
    let off = camX * FLS_FAR;
    c.save(); c.translate(-off, 0); flsLean(c, GROUND - 30, 0.02 + 0.05 * w);
    c.fillStyle = P.far; c.fill(bg.far); c.fillStyle = P.farHi; c.fill(bg.farHi);
    c.restore();
    c.fillStyle = P.haze; c.globalAlpha = 0.16; c.fillRect(0, GROUND - 58, W + 40, 60); c.globalAlpha = 1;   // mist over the water
    // The middle: the water, tall cypresses with moss blowing, palms, the FISH CAMP on its stilts.
    off = camX * FLS_MID;
    c.save(); c.translate(-off, 0);
    c.fillStyle = P.midWater; c.fillRect(off - 20, GROUND - 26, W + 80, 30);
    c.fillStyle = P.sheen; c.globalAlpha = 0.4; c.fill(bg.midSheen); c.globalAlpha = 1;
    if (FLS_SHACK - off > -150 && FLS_SHACK - off < W + 150) {
      c.save(); c.translate(FLS_SHACK, GROUND - 24); c.scale(0.8, 0.8); c.translate(-FLS_SHACK, -GROUND + 24);
      flsStamp2(c, 'shack', FLS_SHACK, GROUND - 24, 190, 150, 78, 132, flsShackArt, n);
      flsShackLights(c, FLS_SHACK, t, n);
      c.restore();
    }
    c.save(); flsLean(c, GROUND - 22, 0.015 + 0.04 * w); c.fillStyle = P.mid; c.fill(bg.mid);
    flsLean(c, GROUND - 22, 0.03 + 0.05 * w); c.fillStyle = P.midMoss; c.fill(bg.midMoss); c.restore();
    const cm = [P.mid, P.mid, P.mid, P.mid];
    for (const [x, h, lean, ph] of bg.midPalms) if (x - off > -120 && x - off < W + 60) flsPalm(c, x, GROUND - 22, h, lean, w, t, ph, cm, false);
    c.fillStyle = P.mid; c.fill(bg.midLow);
    c.restore();
    // In front: sawgrass, cattails, mangroves and palmettos, palms whipping in the wind.
    off = camX * FLS_NEAR;
    c.save(); c.translate(-off, 0);
    c.save(); flsLean(c, GROUND - 12, 0.04 + 0.1 * w); c.fillStyle = P.near; c.fill(bg.near); c.fillStyle = P.cattail; c.fill(bg.nearHd); c.restore();
    c.strokeStyle = P.near; c.lineWidth = 2.2; c.stroke(bg.nearRoots);
    c.fillStyle = P.nearHi; c.fill(bg.nearHi);
    const cn = [P.near, P.near, P.near, P.near];
    for (const [x, h, lean, ph] of bg.nearPalms) if (x - off > -140 && x - off < W + 60) flsPalm(c, x, GROUND - 12, h, lean, w, t, ph, cn, false);
    c.restore();
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const g = GROUND, t = G.t, n = G.night || 0, w = flsWind(t), edge = L.swamp || FLS_EDGE, bot = Math.max(H, VY1) + 20;
    flsWaterGrad(c, n);
    // The water: the whole swamp past the edge, and under the fort's bulkhead.
    const wa = Math.max(x0, edge - 8);
    if (x1 > wa) flsSwampWater(c, wa, x1, bot, t, n, w, camX);
    const pb = Math.min(x1, edge);
    if (pb > x0) { flsWater(c, x0, pb, g + FLS_FACE[1], bot, t, n); flsPlatform(c, x0, pb, t, w, edge); }
    if (vis(edge, 60)) flsEdge(c, edge, t);
    const ra = Math.max(x0, edge + 10);
    if (x1 > ra) flsReeds(c, ra, x1, t, w);   // (reeds along the far side, behind everything standing in the water)
    // Behind the keep: palms and the hurricane flags.
    for (const [px, h, lean, ph] of FLS_PALMS) if (px < 400 && vis(px + h * 0.15, h * 0.5)) flsPalm(c, px, g - 12, h, lean, w, t, ph, FLS_TREEC, true);
    if (vis(FLS_FLAG, 60)) flsFlags(c, FLS_FLAG, t, w);
    // The low things along the back of the fort.
    for (const [x, kind] of FLS_BITS) if (vis(x, 40)) flsStamp(c, 'fb' + kind, x, g - 12, 70, 50, 35, 46, flsBitArt, x, kind);
    // Out in the swamp.
    if (x1 > FLS_WALK[0] - 20 && x0 < FLS_WALK[1] + 80) flsStamp(c, 'walk', FLS_WALK[0], g - 34, FLS_WALK[1] - FLS_WALK[0] + 80, 62, 10, 36, flsWalkArt);
    if (vis(FLS_SIGN, 40)) flsStamp(c, 'sign', FLS_SIGN, FLS_WTOP, 70, 96, 35, 90, flsSignArt, FLS_SIGN);
    if (vis(FLS_DOCK, 110)) { flsStamp(c, 'dock', FLS_DOCK, GROUND - 32, 180, 84, 90, 62, flsDockArt, FLS_DOCK); flsAirboat(c, FLS_DOCK + 4, t, w); }
    if (vis(FLS_MARK, 30)) flsStamp(c, 'mark', FLS_MARK, FLS_WTOP, 34, 104, 17, 100, flsMarkArt, FLS_MARK);
    if (vis(FLS_ROW, 70)) { flsStamp(c, 'row', FLS_ROW, FLS_WTOP, 120, 40, 44, 30, flsRowArt, FLS_ROW); c.fillStyle = FLS_WG; c.fillRect(FLS_ROW - 40, FLS_WTOP + 4, 80, 6); }
    if (vis(FLS_CYP, 160)) {   // the big bald cypress, its moss blowing
      c.save(); flsLean(c, FLS_WTOP, 0.01 + 0.035 * w); c.fillStyle = '#4e463e'; c.fill(bg.cyp); c.fillStyle = '#3c5032'; c.fill(bg.cypCrown);
      flsLean(c, FLS_WTOP, 0.02 + 0.05 * w); c.fillStyle = '#7a866e'; c.fill(bg.cypMoss); c.restore();
    }
    if (vis(FLS_MANG, 100)) { c.save(); flsLean(c, FLS_WTOP, 0.01 + 0.03 * w); c.fillStyle = '#34482e'; c.fill(bg.mang); c.restore(); c.strokeStyle = '#4a3e32'; c.lineWidth = 2.6; c.stroke(bg.mangRoots); }
    for (const [px, h, lean, ph] of FLS_PALMS) if (px > 400 && vis(px + h * 0.15, h * 0.5)) flsPalm(c, px, FLS_WTOP + 2, h, lean, w, t, ph, FLS_TREEC, true);
  },
  front(c, L, camX) {
    const t = G.t, n = G.night || 0, edge = L.swamp || FLS_EDGE, dk = n * (L.dark || 0.3), lo = Math.max(edge, camX - 30), hi = camX + VW + 30;
    if (hi > lo) flsWaterFront(c, lo, hi, t, n, dk, edge);
    flsDebris(c, L, camX, t, dk);
  },
};
// Where the platform ends: the bulkhead's corner post, the sand sloping down into the water, sandbags piled at the corner.
function flsEdge(c, x, t) {
  const g = GROUND, f0 = g + FLS_FACE[0], f1 = g + FLS_FACE[1];
  poly(c, [x - 4, g - 14, x + 6, g - 13, x + 16, g - 6, x + 20, g + 2, x + 8, f0, x - 4, f0], '#a8946c');   // the sand slopes into the water
  c.strokeStyle = 'rgba(220,226,210,0.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 6, g - 13 + 0.6); c.quadraticCurveTo(x + 18 + Math.sin(t * 2) * 1.5, g - 6, x + 21, g + 3); c.stroke();   // foam along the water's edge
  fillRR(c, x - 8, f0 - 4, 10, f1 - f0 + 14, 2, '#5a4836'); c.fillStyle = '#7a6650'; c.fillRect(x - 8, f0 - 4, 3, f1 - f0 + 14);   // the corner post
  for (const [dx, dy, a] of [[-30, -18.5, 0], [-15, -18.5, 0], [0, -17.5, 0.08], [-22, -26.5, 0], [-8, -26, 0.06], [-15, -34, 0]]) flsBag(c, x + dx, g + dy, 16, 8.5, a);
}
// The water over the zombies' feet out in the swamp: a thin band of water in front of them, its waterline wobbling, rings
// round everything wading. (After the night's dark: its colours are darkened by dk to match.)
function flsWaterFront(c, lo, hi, t, n, dk, edge) {
  const night = [6, 10, 34], wc = flsLerp3(flsWaterAt(GROUND - 1, n), night, dk), wl = x => GROUND - 9 + 1.1 * Math.sin(x * 0.05 + t * 2.2) + 0.7 * Math.sin(x * 0.13 - t * 3.1);
  const x0 = Math.floor(lo / 14) * 14;
  c.beginPath(); c.moveTo(lo, GROUND + 5); c.lineTo(lo, wl(lo));
  for (let x = x0 + 14; x < hi; x += 14) c.lineTo(x, wl(x));
  c.lineTo(hi, wl(hi)); c.lineTo(hi, GROUND + 5); c.closePath();
  c.fillStyle = flsRgb(wc, 0.62); c.fill();
  const lt = flsLerp3(flsLerp3([200, 206, 184], [86, 104, 132], n), night, dk);
  c.beginPath(); c.moveTo(lo, wl(lo)); for (let x = x0 + 14; x < hi; x += 14) c.lineTo(x, wl(x)); c.lineTo(hi, wl(hi));
  c.strokeStyle = flsRgb(lt, 0.55); c.lineWidth = 1.2; c.stroke();
  if (!G.zombies || !G.zombies.length) return;
  c.beginPath(); let k = 0;   // rings round everything wading (the near half), a second ring spreading out
  for (const z of G.zombies) {
    if (z.dead || (z.T && z.T.fly) || z.ceil || z.x < lo - 20 || z.x > hi + 20 || z.x <= edge || z.y < GROUND - 3) continue;
    if (++k > 90) break;
    const y = wl(z.x) + 0.5, rx = (z.w || 30) * 0.5 + 4 + Math.sin(t * 6 + z.x) * 1.2, sp = flsWrap(t * 0.9 + hash(z.x * 0.01), 1);
    c.moveTo(z.x + rx, y); c.ellipse(z.x, y, rx, 2.6, 0, 0, Math.PI);
    c.moveTo(z.x + rx + 4 + sp * 14, y); c.ellipse(z.x, y, rx + 4 + sp * 14, 2.6 + sp * 3, 0, 0.2, Math.PI - 0.2);
  }
  if (k) { c.strokeStyle = flsRgb(lt, 0.6); c.lineWidth = 1.2; c.stroke(); }
}
// Leaves and bits of palm frond blowing across in the hurricane (from the clock; more in the gusts).
function flsDebris(c, L, camX, t, dk) {
  const w = flsWind(t), N = Math.round((bgData(L).leaves || 10) * (0.4 + 0.6 * w)), span = VW + 240, night = [6, 10, 34];
  const leaf = flsRgb(flsLerp3([74, 96, 52], night, dk)), dry = flsRgb(flsLerp3([132, 112, 70], night, dk));
  for (let i = 0; i < N; i++) {
    const d = 0.4 + 0.6 * hash(i + 2), sp = (300 + 360 * d) * (0.6 + 0.5 * w), x = camX - 120 + flsWrap(hash(i) * span * 3 + t * sp, span);
    const y = GROUND - 30 - hash(i + 5) * (GROUND - VY0 - 80) + Math.sin(t * 2.3 + i * 1.7) * 26 * d, rot = t * (5 + 7 * hash(i + 9)) + i;
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, 0.25 + 0.75 * Math.abs(Math.sin(rot * 0.7)));
    c.fillStyle = i % 3 ? leaf : dry;
    if (i % 4 === 3) { c.strokeStyle = c.fillStyle; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-10 * d, 0); c.quadraticCurveTo(0, -4, 10 * d, 0); for (let j = -2; j <= 2; j++) { c.moveTo(j * 4 * d, -2); c.lineTo(j * 4 * d - 3, -7 * d); } c.stroke(); }   // a bit of frond
    else { c.beginPath(); c.ellipse(0, 0, 3 + 3.6 * d, 1.4 + 1.2 * d, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
}

// The little picture on the journey map (js/story.js), about 26 across, centred on (0, 0), standing on y = 9: a palm tree
// leaning over the water, and a gator's head poking up out of it.
function drawSwampMapIcon(c) {
  const ink = typeof STORY_INK !== 'undefined' ? STORY_INK : '#4a3420';
  c.fillStyle = '#5aa0b0'; c.beginPath(); c.moveTo(-13, 3); c.quadraticCurveTo(0, 1, 13, 3); c.lineTo(13, 9); c.lineTo(-13, 9); c.closePath(); c.fill();   // the water
  c.fillStyle = '#9a7a4e'; c.beginPath(); c.moveTo(-10, 9); c.quadraticCurveTo(-9, -3, -4, -13); c.lineTo(-2.4, -12.4); c.quadraticCurveTo(-6.4, -3, -7, 9); c.closePath(); c.fill();   // the palm's trunk
  c.strokeStyle = ink; c.lineWidth = 0.9; c.stroke();
  c.fillStyle = '#4a9a4a';
  for (const [a, l] of [[-2.7, 9], [-2.2, 8], [-1.3, 8.5], [-0.5, 9], [0.2, 8]]) { c.beginPath(); flsLeaf(c, -3.2, -13, a, l, 1.9, 2.2); c.fill(); c.stroke(); }   // its fronds
  circle(c, -3.6, -11.4, 1.2, '#6a4a2a'); circle(c, -2, -11, 1.1, '#6a4a2a');
  c.fillStyle = '#5a8a3a'; c.beginPath(); c.moveTo(0.4, 5); c.quadraticCurveTo(0.8, 1.6, 2.6, 1.2); c.arc(4.4, 1.2, 1.8, Math.PI, 0); c.quadraticCurveTo(9, 1.8, 12, 2); c.arc(12.4, 2.6, 1.1, -2, 0.4); c.lineTo(13.4, 4.6); c.lineTo(5, 5); c.closePath(); c.fill(); c.stroke();   // the gator's head: an eye bump, a long snout, a bump for its nostrils
  c.fillStyle = '#f6f2e6'; for (let x = 6.4; x < 12.6; x += 1.6) poly(c, [x, 4.9, x + 0.6, 3.6, x + 1.2, 4.9]);   // its teeth
  circle(c, 4.4, 1, 0.95, '#f2d24a'); c.fillStyle = ink; c.fillRect(4.1, 0.3, 0.6, 1.4);
  c.strokeStyle = '#e8f4f8'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-0.5, 5.6); c.quadraticCurveTo(6, 7.2, 14, 5.4); c.moveTo(-12, 6.6); c.lineTo(-10.6, 6.6); c.stroke();   // ripples
}
