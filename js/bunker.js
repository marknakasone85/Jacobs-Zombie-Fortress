'use strict';
// THE MOUNTAIN BUNKER (v0.31, fort 9): a made-up command bunker dug into a granite mountain, high in the snowy peaks, on a
// clear cold night. It hooks into THEMES like js/vegas.js. (The launch console, the silo hatch, the missile, its target
// marker and the air-vent grates are drawn in js/fortart.js for js/silo.js.)
//   backdrop  the sky (a clear, cold blue afternoon in the day, a deep starry night), the moon, and far away a range of
//             jagged snowy peaks (all one picture, made again only when the dark deepens a step or the view changes).
//             Nearer: a lower snowy ridge with a pine forest at its foot, searchlights sweeping the sky at night, and the
//             huge granite MOUNTAIN the bunker is dug into: on its top the radar station (a radome, radar dishes slowly
//             turning, masts with blinking red lights), and at its foot the tunnel entrance: a concrete portal with a giant
//             round blast door rolled half open, the tunnel lit up inside. (Path2D shapes made once, filled every frame in
//             the colours of the dark: nothing to re-draw when night falls.)
//   back      behind the keep: the concrete blast berm behind the silo. The fort stands on a concrete apron (painted lines,
//             snow drifts, a row of low concrete barriers along the back). Out on the field the road (asphalt, snow on
//             both edges, a faded centre line), and behind it a chain-link fence with barbed wire and plain stencil signs
//             (RESTRICTED AREA, AUTHORIZED PERSONNEL ONLY, DANGER: BLAST ZONE), parked olive trucks with no markings,
//             concrete barriers (one knocked over), floodlights and snowy pines. Nothing tall in the fort (x 420 to 1320),
//             so walls, towers and traps read clearly.
//   front     light snow falling (worked out from the clock: nothing to keep or send).
// drawBunkerMapIcon(c) = the little picture on the journey map (js/story.js).

const BK_APRON = 1160;                  // the fort's concrete apron ends here (just past the outer wall spot); the road after it
const BK_FENCE = [1345, 92];            // the chain-link fence: where it starts (past the last trap spot), a panel's width
const BK_SKYPAR = 0.01, BK_RIDGE = 0.04, BK_BEAMPAR = 0.07, BK_MAS = 0.18;   // parallax: the sky picture, the snowy ridge, the searchlights in the valley, the mountain
const BK_MOON = [742, 88];              // the moon (sky picture x, y)
const BK_DOOR = (() => {   // the tunnel portal (mountain x): the opening's middle and radius, its floor; the blast door (radius dr) rolled roll px to the right; the headwall from hx0 to hx1, its top hy
  const r = 54, x = 720, floor = 452, y = floor - Math.round(r * 0.86), roll = Math.round(r * 1.62), dr = r + 6;
  return { x, y, r, floor, roll, dr, hx0: x - r - 36, hx1: x + roll + dr + 12, hy: y - r - 24 };
})();
const BK_RADOME = [271, 161];          // the radome: its middle (mountain x, y)
const BK_DISH = [[340, 134, 22, 0.5, 0], [172, 146, 10, -0.9, 2.1]];   // radar dishes on the mountain: x, y (the pivot), radius, turning speed, phase
const BK_MASTS = [[456, 194, 92], [592, 230, 150], [226, 157, 122]];   // masts: x, foot y, top y (red lights at the top, and half way on the tall one)
const BK_BEAMS = [[132, 182, 0, 1], [404, 186, 2.2, 1], [960, 476, 4.1, 0], [1240, 476, 1.3, 0]];   // searchlights: x, y, phase, on the mountain (1) or down in the valley (0)
const BK_SIGNS = [[1392, 'RESTRICTED|AREA', 0], [1760, 'AUTHORIZED|PERSONNEL ONLY', 1], [2126, 'DANGER:|BLAST ZONE', 2], [2496, 'RESTRICTED|AREA', 0], [2680, 'DANGER:|BLAST ZONE', 2]];   // on the fence: x, words (| = new line), style
const BK_TRUCKS = [[1590, -1], [2290, 1]];   // parked trucks behind the fence: x (middle), which way they face
const BK_JERSEY = [[1500, 0], [1838, 1], [2188, 0], [2560, 0], [2620, 0]];   // concrete barriers on the far side of the road: x, knocked over
const BK_LIGHTS = [1470, 1960, 2420];   // floodlight poles behind the fence
const BK_PINES = [[1420, 150], [1700, 178], [1880, 132], [2030, 166], [2370, 188], [2600, 150], [-36, 170]];   // snowy pines behind the fence (and one behind the silo): x, height
const BK_BACKROW = [[590, 30], [886, 48], [1006, 56]];   // low concrete barriers along the back of the apron (in the gaps between the towers and walls): x, length
const BK_SKY = [[0, [44, 86, 160], [4, 6, 20]], [0.42, [92, 142, 204], [11, 17, 44]], [0.72, [164, 198, 230], [22, 32, 72]],
  [0.9, [214, 228, 240], [38, 50, 96]], [1, [238, 230, 216], [56, 64, 110]]];   // the sky: [where, day, night]
const BK_PALS = {   // [day, night]
  far: [[136, 152, 182], [40, 48, 82]], farSh: [[106, 122, 158], [28, 34, 62]], farSnow: [[246, 249, 253], [148, 162, 204]], farSnowSh: [[194, 210, 234], [88, 102, 150]],
  haze: [[224, 234, 246], [56, 68, 116]],
  rdg: [[184, 200, 226], [70, 84, 128]], rdgSnow: [[236, 243, 250], [122, 136, 180]], rdgRock: [[100, 112, 138], [28, 34, 58]],
  forest: [[50, 76, 84], [12, 22, 36]], forestSnow: [[214, 226, 240], [86, 100, 144]],
  gr: [[150, 152, 160], [56, 60, 84]], grMid: [[130, 132, 142], [46, 50, 72]], grSh: [[104, 107, 120], [34, 38, 58]], grLn: [[84, 87, 100], [24, 28, 44]],
  snow: [[244, 247, 251], [162, 174, 210]], snowSh: [[200, 212, 232], [102, 114, 158]],
  pine: [[38, 62, 60], [12, 22, 32]], pineSnow: [[226, 235, 244], [110, 124, 166]],
  conc: [[186, 184, 178], [80, 84, 102]], concSh: [[148, 146, 142], [56, 60, 78]], concDk: [[108, 108, 110], [36, 40, 56]],
  steel: [[132, 140, 150], [58, 64, 82]], steelDk: [[82, 88, 100], [32, 36, 52]], steelLt: [[188, 196, 206], [100, 108, 130]],
  win: [[64, 78, 96], [255, 212, 128]],   // windows: dark in the day, lit at night
  yel: [[232, 186, 40], [140, 112, 40]], blk: [[40, 40, 44], [20, 20, 28]],
};
const BK_PAL = {}, BK_SPR = {}, BK_GL = {};
let BK_GC = null, BK_GN = -1, BK_SKYC = null, BK_GLC = null, BK_BEAMG = null;
const bkMix = (a, b, k) => `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
const bkWrap = (v, span) => ((v % span) + span) % span;
const bkFontOK = () => !document.fonts || !document.fonts.check || document.fonts.check('12px ' + FONT);

function bkGrads(c, n) {   // the far colours: worked out again only when the canvas or the dark changes (21 steps)
  const k = Math.round(clamp(n, 0, 1) * 20);
  if (BK_GC === c && BK_GN === k) return;
  BK_GC = c; BK_GN = k;
  for (const key in BK_PALS) BK_PAL[key] = bkMix(BK_PALS[key][0], BK_PALS[key][1], k / 20);
}
function bkCanvas(c) { if (BK_GLC !== c) { BK_GLC = c; BK_BEAMG = null; for (const k in BK_GL) delete BK_GL[k]; } }   // (gradients belong to one canvas)
function bkGlow(c, x, y, rx, ry, a, rgb) {   // a soft light in any colour (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  bkCanvas(c);
  let gr = BK_GL[rgb];
  if (!gr) { gr = BK_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = a; c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
// A picture that never changes, drawn once at twice the size into a little canvas and stamped from there (like vgStamp in
// js/vegas.js): the picture called key covers the box (x - ox, y - oy, w, h); draw(g, a, b, d, e) draws it there.
// (Pictures with writing on them wait until the game's font has loaded: until then they're drawn straight.)
function bkStamp(c, key, x, y, w, h, ox, oy, draw, a, b, d, e) {
  let cv = BK_SPR[key];
  if (!cv) {
    if (!bkFontOK()) { draw(c, a, b, d, e); return; }
    cv = BK_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, a, b, d, e);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
const bkPath = (P, pts) => { P.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) P.lineTo(pts[i], pts[i + 1]); P.closePath(); };

// ---- Far away (screen space) ----------------------------------------------------------------------------------------
// The far range: jagged snowy peaks. Each one = its outline (left foot, up the ridge to the summit, down to the right foot)
// with jagged steps, the shady left side, the snow cap with tongues of snow reaching down, and the cap's shady side.
// The light comes from the moon on the right.
function bkPeak(r, x, base, w, h) {
  const tx = x + (r() - 0.5) * w * 0.24, ty = base - h, lx = x - w / 2, rx = x + w / 2, L = [], R = [];
  for (let i = 1; i < 5; i++) {   // the ridges: 4 points each, every other one stepped out (jagged)
    const f = i / 5, j = i % 2 ? 1 : -1;
    L.push(lerp(lx, tx, f) + j * w * 0.025 * r(), lerp(base, ty, f) - j * h * 0.05 * r());
    R.push(lerp(rx, tx, f) - j * w * 0.025 * r(), lerp(base, ty, f) - j * h * 0.05 * r());
  }
  const out = [lx, base, ...L, tx, ty];
  for (let i = R.length - 2; i >= 0; i -= 2) out.push(R[i], R[i + 1]);
  out.push(rx, base);
  const sx = tx - w * 0.06, shade = [lx, base, ...L, tx, ty, tx - w * 0.02, lerp(ty, base, 0.3), sx, lerp(ty, base, 0.6), sx + w * 0.03, base];
  // The snow cap: the ridge points above the snow line, then a ragged edge back (tongues of snow in the gullies).
  const sl = 0.42 + r() * 0.2, yS = ty + h * sl, cap = [tx, ty], capSh = [tx, ty];
  for (let i = L.length - 2; i >= 0; i -= 2) if (L[i + 1] < yS) { cap.push(L[i], L[i + 1]); capSh.push(L[i], L[i + 1]); }
  const ax = lerp(tx, lx, sl), bx = lerp(tx, rx, sl);
  cap.push(ax, yS); capSh.push(ax, yS);
  for (let i = 1; i < 6; i++) {
    const px = lerp(ax, bx, i / 6), py = yS + (i % 2 ? h * (0.1 + 0.12 * r()) : -h * 0.04 * r());
    cap.push(px, py);
    if (px < sx + w * 0.02) capSh.push(px, py);
  }
  capSh.push(tx - w * 0.04, lerp(ty, yS, 0.7));
  cap.push(bx, yS);
  for (let i = 0; i < R.length; i += 2) if (R[i + 1] < yS) cap.push(R[i], R[i + 1]);
  return { out, shade, cap, capSh };
}
function bkRange(r, span) {   // the far range (sky picture x), and its skyline (every 4 px) so stars never show in front of it
  const peaks = [], sky = new Float32Array(Math.ceil(span / 4) + 2).fill(GROUND);
  for (let x = -120; x < span + 140; x += 80 + r() * 100) {
    const h = 110 + r() * 160;
    peaks.push(bkPeak(r, x, GROUND - 24 - r() * 16, 160 + r() * 170, h));
  }
  for (const p of peaks) {
    const o = p.out;
    for (let i = 0; i + 3 < o.length; i += 2) {
      const [x1, y1, x2, y2] = [o[i], o[i + 1], o[i + 2], o[i + 3]], a = Math.min(x1, x2), b = Math.max(x1, x2);
      for (let s = Math.max(0, Math.floor(a / 4)); s <= Math.min(sky.length - 1, Math.ceil(b / 4)); s++) {
        const u = b > a ? clamp((s * 4 - x1) / (x2 - x1), 0, 1) : 0;
        sky[s] = Math.min(sky[s], lerp(y1, y2, u));
      }
    }
  }
  return { peaks, sky };
}
// The sky, the moon and the far range don't change while the dark stays the same, so they're drawn into one picture at the
// screen's own resolution (again when the dark deepens a step or the view changes) and copied onto the screen pixel for
// pixel (like vgSky in js/vegas.js). It slides by at BK_SKYPAR.
function bkSky(c, L, bg, camX, n) {
  const k = Math.round(clamp(n, 0, 1) * 20), m = c.getTransform(), sc = m.a, span = W + 40 + Math.ceil(BK_SKYPAR * L.worldW);
  let S = BK_SKYC;
  if (!S || S.k !== k || S.sc !== sc || S.span !== span || S.bg !== bg) {
    const cv = S && S.sc === sc && S.span === span ? S.cv : document.createElement('canvas');
    cv.width = Math.ceil(span * sc); cv.height = Math.ceil((GROUND + 16) * sc);
    bkSkyArt(cv.getContext('2d'), bg, k / 20, sc);
    S = BK_SKYC = { cv, k, sc, span, bg };
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(S.cv, Math.round(m.e - camX * BK_SKYPAR * sc), Math.round(m.f - 10 * sc));
  c.restore();
}
function bkSkyArt(g, bg, u, sc) {   // (u = how dark: 0 day, 1 night)
  g.setTransform(sc, 0, 0, sc, 0, 10 * sc);
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  for (const [at, d, nt] of BK_SKY) sky.addColorStop(at, bkMix(d, nt, u));
  g.fillStyle = sky; g.fillRect(0, -10, g.canvas.width / sc + 2, GROUND + 18);
  const [mx, my] = BK_MOON, ma = 0.5 + 0.5 * u;   // the moon (pale in the day)
  g.fillStyle = '#dfe8ff'; g.globalAlpha = 0.05 * ma; circle(g, mx, my, 92); g.globalAlpha = 0.08 * ma; circle(g, mx, my, 60); g.globalAlpha = 0.12 * ma; circle(g, mx, my, 40);
  g.globalAlpha = ma; circle(g, mx, my, 27, '#f2f4fb');
  g.fillStyle = '#d4dbec'; circle(g, mx - 9, my - 7, 6); circle(g, mx + 10, my + 8, 4.4); circle(g, mx + 5, my - 13, 2.8); circle(g, mx - 12, my + 11, 2.6);
  g.globalAlpha = 1;
  const P = {}; for (const key of ['far', 'farSh', 'farSnow', 'farSnowSh', 'haze']) P[key] = bkMix(BK_PALS[key][0], BK_PALS[key][1], u);
  const fillPts = (pts, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  for (const p of bg.range.peaks) { fillPts(p.out, P.far); fillPts(p.shade, P.farSh); fillPts(p.cap, P.farSnow); fillPts(p.capSh, P.farSnowSh); }
  g.fillStyle = P.haze;   // haze over the far range's feet (bands, cheaper than a gradient)
  for (let i = 0; i < 4; i++) { g.globalAlpha = 0.1 + i * 0.07; g.fillRect(0, GROUND - 110 + i * 26, g.canvas.width / sc + 2, 26 + (i === 3 ? 20 : 0)); }
  g.globalAlpha = 1;
}
// The lower snowy ridge in front of the far range (made once in bg, in its own x; parallax BK_RIDGE): the hills, the lit
// snow on their crests, rocks poking out, and a pine forest along their foot.
function bkRidge(r, span) {
  const s1 = r() * 9, s2 = r() * 9, s3 = r() * 9, top = x => GROUND - 70 - 44 * (0.5 + 0.5 * Math.sin(x * 0.0068 + s1)) - 30 * Math.abs(Math.sin(x * 0.0149 + s2)) - 7 * Math.abs(Math.sin(x * 0.057 + s3));
  const R = { body: new Path2D(), lit: new Path2D(), rock: new Path2D(), forest: new Path2D(), fsnow: new Path2D() };
  R.body.moveTo(-40, GROUND + 4);
  for (let x = -40; x <= span; x += 8) R.body.lineTo(x, top(x));
  R.body.lineTo(span, GROUND + 4); R.body.closePath();
  for (let x = -40; x < span; x += 8) {   // the lit crest: where the ground faces the moon (falls away to the right), a band of bright snow
    const y0 = top(x), y1 = top(x + 8);
    if (y1 < y0 - 0.6) continue;
    const d = 10 + 14 * hash(x * 0.37), e = 10 + 14 * hash((x + 8) * 0.37);
    R.lit.moveTo(x, y0); R.lit.lineTo(x + 8.6, y1); R.lit.lineTo(x + 8.6, y1 + e); R.lit.lineTo(x, y0 + d); R.lit.closePath();
  }
  for (let x = 20 + r() * 60; x < span; x += 70 + r() * 110) {   // rocks poking out of the snow, just under the crest
    const y = top(x) + 8 + r() * 26, w = 7 + r() * 12, h = 6 + r() * 12;
    bkPath(R.rock, [x - w, y + h * 0.5, x - w * 0.2, y - h, x + w * 0.4, y - h * 0.4, x + w, y + h * 0.5]);
  }
  for (let x = -40; x < span; x += 6 + r() * 7) {   // the forest: overlapping pines, snow on their tips
    const h = 16 + r() * 26 + 10 * Math.sin(x * 0.02), w = h * 0.34, y = GROUND - 6 + r() * 4;
    bkPath(R.forest, [x - w, y, x - w * 0.55, y - h * 0.45, x - w * 0.75, y - h * 0.45, x, y - h, x + w * 0.75, y - h * 0.45, x + w * 0.55, y - h * 0.45, x + w, y]);
    if (r() < 0.75) bkPath(R.fsnow, [x - w * 0.3, y - h * 0.72, x, y - h, x + w * 0.3, y - h * 0.72, x + w * 0.05, y - h * 0.68]);
  }
  return R;
}

// ---- The mountain (backdrop x; parallax BK_MAS) -----------------------------------------------------------------------
// One big granite mountain behind the fort and the left half of the field: a flat top (the radar station), a rocky notch,
// a long shoulder over the tunnel portal, then its flank falling to the valley floor on the right. Its shapes are made once
// (bkMassif) into Path2Ds, one per colour, filled every frame (back to front).
const BK_EDGE = [-80, 250, -40, 232, 0, 218, 34, 208, 64, 198, 96, 190, 124, 184, 160, 182, 220, 180, 290, 183, 350, 179, 398, 184, 420, 196,
  446, 190, 468, 202, 492, 212, 520, 216, 548, 222, 580, 228, 620, 232, 660, 236, 700, 240, 740, 243, 780, 246, 820, 252, 850, 262, 876, 280,
  900, 304, 924, 332, 948, 362, 972, 392, 996, 422, 1020, 450, 1044, 474];   // its top edge (x, y pairs)
function bkEdgeY(x) {   // the mountain's top at x
  const E = BK_EDGE;
  if (x <= E[0]) return E[1];
  for (let i = 2; i < E.length; i += 2) if (x <= E[i]) return lerp(E[i - 1], E[i + 1], (x - E[i - 2]) / (E[i] - E[i - 2]));
  return GROUND + 10;
}
function bkMassif(r) {
  const M = {}, g = GROUND, D = BK_DOOR;
  for (const k of ['gr', 'grMid', 'grSh', 'grLn', 'snowSh', 'snow', 'pine', 'pineSnow', 'concSh', 'conc', 'concDk', 'steelDk', 'steel', 'steelLt', 'win', 'yel', 'blk', 'radome', 'radomeSh', 'mast', 'snowTop', 'hole']) M[k] = new Path2D();
  // The body, then the granite's big columns (lighter and darker bands running down the face) and the shady left faces.
  M.gr.moveTo(BK_EDGE[0], g + 16); for (let i = 0; i < BK_EDGE.length; i += 2) M.gr.lineTo(BK_EDGE[i], BK_EDGE[i + 1]); M.gr.lineTo(1050, g + 16); M.gr.closePath();
  for (const [x, w, k] of [[150, 46, 0], [262, 30, 1], [372, 54, 0], [500, 40, 1], [560, 34, 0], [640, 40, 1], [870, 30, 0], [930, 24, 1]]) {
    const y0 = bkEdgeY(x) + 6, sk = 10 + r() * 16, P = k ? M.grSh : M.grMid;
    bkPath(P, [x, y0, x + w * 0.6, y0 + 4, x + w + sk * 0.5, g - 140, x + w + sk, g + 16, x + sk * 0.4, g + 16, x - 4, g - 160]);
  }
  bkPath(M.grSh, [-80, 250, 124, 184, 118, 230, 70, 290, 40, 360, 10, g + 16, -80, g + 16]);   // the shady west face
  bkPath(M.grSh, [420, 196, 446, 190, 440, 240, 426, 300, 400, 280, 408, 226]);   // the notch's shady side
  bkPath(M.grSh, [876, 280, 900, 304, 924, 332, 914, 370, 890, 330]);   // a gully on the flank
  // Cracks and joints: long ones down the face, short ones across (the granite's sheets).
  const { hx0, hx1, hy } = D;   // (the portal's headwall)
  for (let x = -60; x < 1030; x += 26 + r() * 40) {
    const y0 = bkEdgeY(x) + 10 + r() * 30, len = 40 + r() * 140;
    if (y0 + 10 > g || (x > hx0 - 16 && x < hx1 + 16 && y0 + len > hy - 14)) continue;   // (not across the portal)
    M.grLn.moveTo(x, y0); M.grLn.lineTo(x + (r() - 0.5) * 10, y0 + len * 0.5); M.grLn.lineTo(x + (r() - 0.5) * 14, Math.min(g, y0 + len));
    if (r() < 0.5) { const yy = y0 + r() * len * 0.8; M.grLn.moveTo(x - 6, yy); M.grLn.lineTo(x + 18 + r() * 20, yy + (r() - 0.5) * 6); }
  }
  // Snow: on the flat top (a thick layer, its edge drooping), on ledges down the face, along the shoulder, drifts at the foot.
  const snowAlong = (P, xa, xb, th, drop) => {   // a layer of snow along the top edge from xa to xb (th thick), its edge drooping
    P.moveTo(xa, bkEdgeY(xa) - 1.5);
    for (let x = xa; x <= xb; x += 6) P.lineTo(x, bkEdgeY(x) - 2);
    for (let x = xb; x >= xa; x -= 6) P.lineTo(x, bkEdgeY(x) + th * (0.55 + 0.45 * Math.abs(Math.sin(x * 0.11))) + (hash(x * 0.3) < 0.18 ? drop : 0));
    P.closePath();
  };
  snowAlong(M.snowSh, -80, 870, 12, 10); snowAlong(M.snow, -80, 870, 8, 6);
  for (const [x, y, w] of [[20, 290, 50], [196, 250, 60], [300, 300, 50], [470, 270, 44], [540, 330, 40], [600, 290, 44], [940, 380, 28], [90, 360, 44], [380, 350, 36]]) {
    bkPath(M.grSh, [x - w * 0.5, y + 1.5, x + w * 0.5, y + 1, x + w * 0.38, y + 6, x - w * 0.4, y + 5]);   // a ledge: its shadow, the snow on it
    bkPath(M.snow, [x - w * 0.5, y + 0.5, x - w * 0.3, y - 2.6, x + w * 0.2, y - 2, x + w * 0.5, y + 0.6, x + w * 0.1, y + 2, x - w * 0.35, y + 2.4]);
    M.grLn.moveTo(x - w * 0.5 - 12, y + 4); M.grLn.lineTo(x - w * 0.5, y + 2); M.grLn.moveTo(x + w * 0.5, y + 1.5); M.grLn.lineTo(x + w * 0.5 + 16, y + 3.5);   // the crack it sits in
  }
  for (let x = -70; x < 1040; x += 30 + r() * 30) {   // drifts at the foot
    const w = 26 + r() * 40, h = 5 + r() * 9;
    M.snow.moveTo(x - w, g + 2); M.snow.quadraticCurveTo(x - w * 0.3, g - h, x, g - h * 0.8); M.snow.quadraticCurveTo(x + w * 0.5, g - h * 0.6, x + w, g + 2); M.snow.closePath();
  }
  // Pines on the lower slopes, either side of the portal (snow on their branches).
  const pine = (x, h) => {
    const y = g - 4, w = h * 0.36;
    for (let k = 0; k < 3; k++) {   // three tiers
      const ty = y - h * (0.18 + k * 0.27), by = y - h * (k * 0.27) - h * 0.02, tw = w * (1 - k * 0.24);
      bkPath(M.pine, [x - tw, by, x, ty - h * 0.18, x + tw, by]);
      bkPath(M.pineSnow, [x - tw * 0.86, by - 1, x - tw * 0.3, by - h * 0.08, x + tw * 0.1, by - h * 0.05, x - tw * 0.1, by + 1]);
    }
    M.pine.rect(x - 1.6, y - 4, 3.2, 6);
  };
  for (const [x, h] of [[528, 44], [552, 58], [574, 40], [596, 52], [614, 34], [896, 44], [920, 58], [944, 40], [968, 50], [994, 36], [1016, 28], [-50, 60], [-20, 44], [30, 52]]) pine(x, h);
  // The radar station on the flat top: a block with windows, a radome on a drum, the big dish's lattice tower, the masts.
  const top = 181;
  M.conc.rect(140, top - 22, 74, 24); M.concSh.rect(140, top - 22, 12, 24); M.concDk.rect(136, top - 25, 82, 4);   // the block, its shady end, its roof
  for (let x = 158; x < 210; x += 13) M.win.rect(x, top - 15, 6, 6);
  M.conc.rect(250, top - 16, 42, 18); M.concSh.rect(250, top - 16, 8, 18); M.concDk.rect(247, top - 19, 48, 4);   // the radome's drum
  M.radome.arc(BK_RADOME[0], BK_RADOME[1], 26, Math.PI * 0.94, Math.PI * 2.06); M.radome.closePath();   // the radome (a big white ball)
  M.radomeSh.arc(BK_RADOME[0], BK_RADOME[1], 26, Math.PI * 0.94, Math.PI * 1.5); M.radomeSh.quadraticCurveTo(BK_RADOME[0] - 17, BK_RADOME[1] - 4, BK_RADOME[0] - 13, BK_RADOME[1] + 6); M.radomeSh.closePath();
  M.conc.rect(370, top - 13, 28, 15); M.concSh.rect(370, top - 13, 6, 15); M.concDk.rect(368, top - 15, 32, 3); M.win.rect(384, top - 9, 8, 5);   // the dish's equipment hut
  const lattice = (P, x, y0, y1, w0, w1) => {   // a tapering lattice from (x, y0) at the foot (w0 wide) up to y1 (w1 wide)
    const L = (y) => lerp(w0, w1, (y0 - y) / (y0 - y1)) / 2;
    P.moveTo(x - w0 / 2, y0); P.lineTo(x - w1 / 2, y1); P.moveTo(x + w0 / 2, y0); P.lineTo(x + w1 / 2, y1);
    for (let y = y0, s = 0; y > y1 + 3; y -= 9, s++) { const yn = Math.max(y1, y - 9); P.moveTo(x - L(y), y); P.lineTo(x + L(yn), yn); P.moveTo(x + L(y), y); P.lineTo(x - L(yn), yn); }
  };
  lattice(M.mast, 340, top - 2, BK_DISH[0][1] + 4, 16, 5);
  for (const [x, y0, y1] of BK_MASTS) lattice(M.mast, x, y0, y1, y0 - y1 > 60 ? 10 : 6, 2);
  for (const [x, y0, y1] of BK_MASTS) { M.mast.moveTo(x, y0 - (y0 - y1) * 0.6); M.mast.lineTo(x - 22, y0 + 4); M.mast.moveTo(x, y0 - (y0 - y1) * 0.6); M.mast.lineTo(x + 22, y0 + 6); }   // guy wires
  // The tunnel portal: a concrete headwall cut into the rock, a cornice, pilasters, stains; the round opening with a
  // yellow and black hazard ring; the rail the blast door rolls on.
  bkPath(M.grSh, [hx0 - 26, g + 10, hx0 - 14, hy - 20, hx1 + 14, hy - 26, hx1 + 30, g + 10]);   // the cut in the rock round it
  M.conc.rect(hx0, hy, hx1 - hx0, g + 10 - hy);
  M.concSh.rect(hx0, hy, 16, g + 10 - hy); M.concSh.rect(hx1 - 16, hy, 16, g + 10 - hy);   // pilasters
  for (let x = hx0 + 30; x < hx1 - 20; x += 22 + r() * 18) M.concSh.rect(x, hy + 8, 2 + r() * 3, 20 + r() * 50);   // streaks
  M.concDk.rect(hx0 - 8, hy - 9, hx1 - hx0 + 16, 10); M.conc.rect(hx0 - 8, hy - 9, hx1 - hx0 + 16, 3);   // the cornice
  M.snowTop.moveTo(hx0 - 10, hy - 8); M.snowTop.quadraticCurveTo((hx0 + hx1) / 2, hy - 17, hx1 + 10, hy - 8); M.snowTop.lineTo(hx1 + 10, hy - 6); M.snowTop.lineTo(hx0 - 10, hy - 6); M.snowTop.closePath();   // snow on it
  M.concDk.rect(D.x - D.r - 12, D.floor, D.roll + D.dr * 2 + 26, 8);   // the door's rail slot
  M.hole.arc(D.x, D.y, D.r, Math.PI, 0); M.hole.lineTo(D.x + D.r, D.floor); M.hole.lineTo(D.x - D.r, D.floor); M.hole.closePath();   // the opening (a dimmer over the tunnel's light in the day)
  const segs = 20, R0 = D.r + 3, R1 = D.r + 10;   // the hazard ring
  for (let i = 0; i < segs; i++) {
    const a0 = Math.PI * 2 * i / segs, a1 = Math.PI * 2 * (i + 1) / segs, P = i % 2 ? M.blk : M.yel;
    P.moveTo(D.x + Math.cos(a0) * R0, D.y + Math.sin(a0) * R0); P.arc(D.x, D.y, R1, a0, a1); P.arc(D.x, D.y, R0, a1, a0, true); P.closePath();
  }
  return M;
}
// The lit tunnel inside the opening (the same colours day and night: it's lit inside): rings of the tunnel's ribs getting
// smaller towards the far end, lights along the roof, the road going in. (Stamped: it never changes.)
function bkTunnelArt(c) {
  const D = BK_DOOR, vx = D.x - D.r * 0.25, vy = D.y + D.r * 0.11;
  c.save(); c.beginPath(); c.arc(D.x, D.y, D.r, Math.PI, 0); c.lineTo(D.x + D.r, D.floor); c.lineTo(D.x - D.r, D.floor); c.closePath(); c.clip();
  c.fillStyle = '#c89a52'; c.fillRect(D.x - D.r, D.y - D.r, D.r * 2, D.r * 2);
  const rings = [[1, '#e0b46a'], [0.74, '#ecc77e'], [0.52, '#f6d996'], [0.34, '#ffe8b4'], [0.18, '#fff6dc']];
  for (const [k, col] of rings) { c.fillStyle = col; c.beginPath(); c.arc(lerp(vx, D.x, k), lerp(vy, D.y, k), D.r * k * 0.94, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = 'rgba(120,80,30,0.45)'; c.lineWidth = 2;   // the ribs
  for (const k of [0.86, 0.63, 0.43, 0.26]) { c.beginPath(); c.arc(lerp(vx, D.x, k), lerp(vy, D.y, k), D.r * k * 0.94, 0, Math.PI * 2); c.stroke(); }
  c.fillStyle = '#5a5048'; c.beginPath(); c.moveTo(D.x - D.r * 0.8, D.floor); c.lineTo(vx - 4, vy + 4); c.lineTo(vx + 4, vy + 4); c.lineTo(D.x + D.r * 0.8, D.floor); c.closePath(); c.fill();   // the road in
  c.strokeStyle = '#ffd860'; c.lineWidth = 1.4; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(D.x - 8, D.floor); c.lineTo(vx, vy + 4); c.stroke(); c.setLineDash([]);
  c.fillStyle = '#ffffff';   // lights along the roof
  for (const k of [0.95, 0.74, 0.55, 0.4, 0.28]) { const cx = lerp(vx, D.x, k), cy = lerp(vy, D.y, k) - D.r * k * 0.86; c.fillRect(cx - 3 * k - 1, cy, 6 * k + 2, 2 * k + 1); }
  c.fillStyle = 'rgba(60,40,20,0.5)'; c.fillRect(vx - 11, vy - 5, 5, 9); c.fillRect(vx + 7, vy - 3, 4, 7);   // crates far inside
  c.restore();
}
// The blast door: a giant steel disc on its edge (rolled half open, to the right of the opening): the rim, its bolts, two
// rings, a hub with spokes, a highlight on its top right. (Stamped twice: in the colours of the day and of the night.)
function bkDoorArt(c, night) {
  const D = BK_DOOR, x = D.x + D.roll, y = D.y, R = D.dr, P = night ? 1 : 0, col = key => bkMix(BK_PALS[key][0], BK_PALS[key][1], P);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.arc(x - 6, y + 4, R, 0, Math.PI * 2); c.fill();   // its shadow on the wall
  circle(c, x, y, R, col('steelDk')); circle(c, x, y, R - 7, col('steel'));
  c.strokeStyle = col('steelDk'); c.lineWidth = 3; c.beginPath(); c.arc(x, y, R * 0.7, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 2; c.beginPath(); c.arc(x, y, R * 0.46, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; c.moveTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); c.lineTo(x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.7); } c.stroke();   // spokes
  circle(c, x, y, 14, col('steelDk')); circle(c, x, y, 8, col('steel')); circle(c, x - 2, y - 2, 4, col('steelLt'));   // the hub
  c.fillStyle = col('steelLt'); c.beginPath(); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; c.moveTo(x + Math.cos(a) * (R - 3.5) + 2.2, y + Math.sin(a) * (R - 3.5)); c.arc(x + Math.cos(a) * (R - 3.5), y + Math.sin(a) * (R - 3.5), 2.2, 0, Math.PI * 2); } c.fill();   // bolts
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, R - 9, -1.25, -0.2); c.stroke();   // the light on its rim
  c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, R - 9, 1.9, 2.9); c.stroke();
  c.fillStyle = col('steelDk'); c.fillRect(x - R * 0.7, D.floor - 4, R * 1.4, 6);   // its wheels' carriage on the rail
  c.fillStyle = col('yel'); for (let i = 0; i < 6; i++) c.fillRect(x - R * 0.66 + i * R * 0.24, D.floor - 3, R * 0.12, 3);
}
// A radar dish turning slowly round its upright (a = its angle): seen side on it's an ellipse, the bright inside when it
// faces us, the dark back and its struts when it faces away. The feed horn sticks out of its middle.
function bkDish(c, x, y, R, a, P) {
  const ca = Math.cos(a), sa = Math.sin(a), rx = Math.max(1.6, R * Math.abs(ca)), front = ca > 0, fx = x + sa * R * 0.95, cx = x - sa * R * 0.12;
  const feed = () => { c.strokeStyle = P.steelDk; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx, y - R * 0.55); c.lineTo(fx, y); c.lineTo(cx, y + R * 0.55); c.moveTo(cx, y); c.lineTo(fx, y); c.stroke(); circle(c, fx, y, 2.2, P.steel); };
  if (!front) feed();
  c.fillStyle = front ? P.steelLt : P.steelDk; c.beginPath(); c.ellipse(cx, y, rx, R, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = front ? P.steel : P.steelLt; c.lineWidth = 1.4; c.stroke();
  if (front && rx > 5) { c.fillStyle = 'rgba(0,0,0,0.12)'; c.beginPath(); c.ellipse(cx + (sa > 0 ? 1 : -1) * rx * 0.25, y + R * 0.1, rx * 0.7, R * 0.78, 0, 0, Math.PI * 2); c.fill(); }
  if (!front && rx > 4) { c.strokeStyle = P.steel; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - rx * 0.6, y - R * 0.6); c.lineTo(cx + rx * 0.6, y + R * 0.6); c.moveTo(cx + rx * 0.6, y - R * 0.6); c.lineTo(cx - rx * 0.6, y + R * 0.6); c.stroke(); }
  if (front) feed();
  c.fillStyle = P.steelDk; c.fillRect(x - 2.5, y + R * 0.2, 5, R * 0.9);   // the mount
}
// The mountain, every frame: the shapes (back to front), then what moves or blinks: the dishes, the red lights, the
// portal's lights.
function bkMountain(c, bg, camX, t, n) {
  const M = bg.massif, P = BK_PAL, D = BK_DOOR, off = camX * BK_MAS;
  c.save(); c.translate(-off, 0);
  c.fillStyle = P.gr; c.fill(M.gr); c.fillStyle = P.grMid; c.fill(M.grMid); c.fillStyle = P.grSh; c.fill(M.grSh);
  c.strokeStyle = P.grLn; c.lineWidth = 1.3; c.stroke(M.grLn);
  c.fillStyle = P.snowSh; c.fill(M.snowSh); c.fillStyle = P.snow; c.fill(M.snow);
  c.fillStyle = P.pine; c.fill(M.pine); c.fillStyle = P.pineSnow; c.fill(M.pineSnow);
  c.fillStyle = P.conc; c.fill(M.conc); c.fillStyle = P.concSh; c.fill(M.concSh); c.fillStyle = P.concDk; c.fill(M.concDk);
  c.fillStyle = P.snow; c.fill(M.snowTop);
  c.fillStyle = P.win; c.fill(M.win);
  c.fillStyle = P.snow; c.fill(M.radome); c.fillStyle = P.snowSh; c.fill(M.radomeSh);
  c.strokeStyle = P.snowSh; c.lineWidth = 0.9; c.beginPath();   // the radome's panels
  const [rx, ry] = BK_RADOME;
  for (const k of [-0.5, 0, 0.5]) { c.moveTo(rx + k * 30, ry + 4); c.quadraticCurveTo(rx + k * 34, ry - 14, rx + k * 10, ry - 25); }
  c.moveTo(rx - 24, ry - 9); c.quadraticCurveTo(rx, ry - 3, rx + 24, ry - 9); c.moveTo(rx - 17, ry - 20); c.quadraticCurveTo(rx, ry - 15, rx + 17, ry - 20); c.stroke();
  c.strokeStyle = P.steelDk; c.lineWidth = 1.2; c.stroke(M.mast);
  c.fillStyle = P.yel; c.fill(M.yel); c.fillStyle = P.blk; c.fill(M.blk);
  bkStamp(c, 'tunnel', D.x, D.y, D.r * 2 + 4, D.floor - D.y + D.r + 4, D.r + 2, D.r + 2, bkTunnelArt);
  if (n < 0.95) { c.fillStyle = '#1e2436'; c.globalAlpha = 0.42 * (1 - n); c.fill(M.hole); c.globalAlpha = 1; }   // (in the day the tunnel's lights look dimmer)
  const dk = D.x + D.roll, dw = D.dr * 2 + 20, dh = D.dr + D.floor - D.y + 10;
  if (n < 0.98) bkStamp(c, 'door0', dk, D.y, dw, dh, D.dr + 10, D.dr + 2, bkDoorArt, false);
  if (n > 0.02) { c.globalAlpha = n; bkStamp(c, 'door1', dk, D.y, dw, dh, D.dr + 10, D.dr + 2, bkDoorArt, true); c.globalAlpha = 1; }
  c.fillStyle = P.haze;   // haze over the mountain's foot (it's far away): bands, cheaper than a gradient
  for (let i = 0; i < 4; i++) { c.globalAlpha = 0.05 + i * 0.05; c.fillRect(off - 10, GROUND - 132 + i * 30, W + 60, i === 3 ? 60 : 30); }
  c.globalAlpha = 1;
  for (const [x, y, R, sp, ph] of BK_DISH) bkDish(c, x, y, R, t * sp + ph, P);
  const lit = n > 0.05;   // the red lights on the masts (and the station's roof), blinking
  for (let i = 0; i < BK_MASTS.length; i++) {
    const [x, y0, y1] = BK_MASTS[i], on = ((t + i * 0.37) % 1.5) < 0.75;
    c.fillStyle = on ? '#ff3a2a' : '#7a2a26'; c.fillRect(x - 1.8, y1 - 2.5, 3.6, 3.6);
    if (y0 - y1 > 60) c.fillRect(x - 1.6, (y0 + y1) / 2 - 2, 3.2, 3.2);
    if (on) { c.save(); c.globalCompositeOperation = 'lighter'; bkGlow(c, x, y1 - 1, 9 + 9 * n, 9 + 9 * n, 0.45 + 0.4 * n, '255,70,50'); c.restore(); }
  }
  c.save(); c.globalCompositeOperation = 'lighter';   // the tunnel's light spilling out, the portal's lamps, an amber beacon
  const fl = 0.9 + 0.1 * Math.sin(t * 13) * Math.sin(t * 5.3);
  bkGlow(c, D.x - 6, D.y + 8, D.r * 1.3, D.r * 1.15, (0.05 + 0.32 * n) * fl, '255,214,140');
  bkGlow(c, D.x - 6, D.floor + 4, D.r * 2.1, 14, (0.04 + 0.3 * n) * fl, '255,214,140');
  for (const lx of [D.hx0 + 16, D.hx1 - 16]) { c.fillStyle = '#fff4d0'; c.fillRect(lx - 3.5, D.hy + 2, 7, 3.4); if (lit) bkGlow(c, lx, D.hy + 7, 28, 18, 0.55 * n, '255,236,190'); }
  const bon = (t % 1.1) < 0.55;
  if (bon) { c.fillStyle = '#ffb02a'; c.fillRect(D.x - 3, D.hy - 14, 6, 5); bkGlow(c, D.x, D.hy - 12, 14 + 10 * n, 14 + 10 * n, 0.5 + 0.3 * n, '255,176,42'); }
  if (lit) { c.fillStyle = '#ffd98a'; c.globalAlpha = 0.25 * n; c.fill(M.win); c.globalAlpha = 1; }
  c.restore();
  c.restore();
}
// Searchlights sweeping the sky at night: a long pale beam (one cached gradient, turned and stretched) and a bright spot
// where the lamp is. on: the ones on the mountain move with it (BK_MAS), the others with the valley (BK_BEAMPAR).
function bkBeams(c, camX, t, n, onMountain) {
  if (n < 0.05) return;
  bkCanvas(c);
  if (!BK_BEAMG) { BK_BEAMG = c.createLinearGradient(0, 0, 1, 0); BK_BEAMG.addColorStop(0, 'rgba(225,236,255,0.55)'); BK_BEAMG.addColorStop(0.5, 'rgba(210,226,255,0.2)'); BK_BEAMG.addColorStop(1, 'rgba(200,220,255,0)'); }
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [x0, y, ph, on] of BK_BEAMS) {
    if (!!on !== onMountain) continue;
    const x = x0 - camX * (on ? BK_MAS : BK_BEAMPAR);
    if (x < -300 || x > W + 300) continue;
    const a = -Math.PI / 2 + Math.sin(t * 0.32 + ph) * 0.62 + Math.sin(t * 0.13 + ph * 2) * 0.18, len = on ? 560 : 680;
    c.save(); c.translate(x, y); c.rotate(a); c.scale(len, 1);
    c.globalAlpha = 0.55 * n; c.fillStyle = BK_BEAMG; c.beginPath(); c.moveTo(0, -2.5); c.lineTo(1, -34); c.lineTo(1, 34); c.lineTo(0, 2.5); c.closePath(); c.fill();
    c.restore();
    if (on) bkGlow(c, x, y - 4, 14, 10, 0.8 * n, '230,240,255');
  }
  c.restore();
}

// ---- Close by (world space) -------------------------------------------------------------------------------------------
// The ground. The fort's concrete apron (slabs seen from a little above, a painted safety line, snow drifting along the back,
// its front edge), and out on the field the road: a snowbank on the far side, asphalt with a faded centre line and cracks,
// gravel and snow on the near side. Under both: frozen rocky ground with snow in it.
function bkApron(c, a, b, bot) {
  const g = GROUND;
  c.fillStyle = '#9a9ea4'; c.fillRect(a, g - 14, b - a, 14);
  c.fillStyle = '#b0b4ba'; c.fillRect(a, g - 14, b - a, 2);
  c.strokeStyle = '#80848c'; c.lineWidth = 1; c.beginPath(); c.moveTo(a, g - 7); c.lineTo(b, g - 7);
  for (let sx = Math.floor(a / 64) * 64; sx < b; sx += 64) { c.moveTo(sx + 4, g - 14); c.lineTo(sx, g); }
  c.stroke();
  c.fillStyle = '#e8b830'; c.beginPath(); for (let sx = Math.floor(a / 40) * 40; sx < b; sx += 40) c.rect(sx, g - 3.4, 26, 1.8); c.fill();   // the painted line
  c.fillStyle = 'rgba(40,44,52,0.18)'; c.beginPath();   // stains
  for (let sx = Math.floor(a / 97) * 97; sx < b; sx += 97) { const h = hash(sx * 0.13); if (h < 0.5) continue; c.moveTo(sx + 30 + h * 20, g - 6); c.ellipse(sx + 20 + h * 20, g - 6, 9 + h * 10, 2.4, 0, 0, Math.PI * 2); }
  c.fill();
  c.fillStyle = '#f2f6fa'; c.beginPath();   // snow drifting along the back edge
  for (let sx = Math.floor(a / 23) * 23; sx < b; sx += 23) { const h = hash(sx * 0.71); if (h < 0.3) continue; const w = 10 + h * 18; c.moveTo(sx - w, g - 12); c.quadraticCurveTo(sx, g - 17 - h * 3, sx + w, g - 12); }
  c.fill();
  c.fillStyle = '#868a92'; c.fillRect(a, g, b - a, 10);   // the apron's front edge
  c.fillStyle = '#c2c6cc'; c.fillRect(a, g, b - a, 1.6);
  c.fillStyle = '#6e727a'; c.beginPath(); for (let sx = Math.floor(a / 64) * 64; sx < b; sx += 64) c.rect(sx, g, 1.4, 10); c.fill();
  bkUnder(c, a, b, bot, g + 10);
}
function bkRoad(c, a, b, bot) {
  const g = GROUND;
  c.fillStyle = '#d8e2ec'; c.fillRect(a, g - 14, b - a, 8);   // the far snowbank (with grey slush at its foot)
  c.fillStyle = '#f4f8fb'; c.beginPath();
  for (let sx = Math.floor(a / 17) * 17; sx < b; sx += 17) { const h = hash(sx * 0.53); c.moveTo(sx - 12, g - 10); c.quadraticCurveTo(sx, g - 18 - h * 5, sx + 12, g - 10); }
  c.rect(a, g - 11, b - a, 3); c.fill();
  c.fillStyle = '#8a929c'; c.fillRect(a, g - 7, b - a, 2);
  c.fillStyle = '#41444c'; c.fillRect(a, g - 5, b - a, 16);   // the asphalt
  c.fillStyle = '#4c5058'; c.fillRect(a, g - 5, b - a, 1.4);
  c.fillStyle = 'rgba(232,192,60,0.6)'; c.beginPath(); for (let sx = Math.floor(a / 70) * 70; sx < b; sx += 70) c.rect(sx, g + 3, 36, 1.8); c.fill();   // the faded centre line
  c.strokeStyle = '#2e3036'; c.lineWidth = 1; c.beginPath();   // cracks and patches
  for (let sx = Math.floor(a / 83) * 83; sx < b; sx += 83) { const h = hash(sx * 0.29); if (h < 0.45) continue; const x = sx + h * 40; c.moveTo(x, g - 3); c.lineTo(x + 6, g + 2); c.lineTo(x + 3, g + 6); c.lineTo(x + 12, g + 9); }
  c.stroke();
  c.fillStyle = 'rgba(230,238,246,0.5)'; c.beginPath();   // slush and snow blown onto the road
  for (let sx = Math.floor(a / 59) * 59; sx < b; sx += 59) { const h = hash(sx * 0.91); if (h < 0.4) continue; const x = sx + h * 30; c.moveTo(x + 14, g + 8 - h * 8); c.ellipse(x, g + 8 - h * 8, 8 + h * 12, 1.6, 0, 0, Math.PI * 2); }
  c.fill();
  c.fillStyle = '#6c6862'; c.fillRect(a, g + 11, b - a, 4);   // gravel
  c.fillStyle = '#8c8680'; c.beginPath(); for (let sx = Math.floor(a / 9) * 9; sx < b; sx += 9) { const h = hash(sx * 0.77); c.rect(sx + h * 5, g + 11.5 + h * 2, 1.8, 1.2); } c.fill();
  c.fillStyle = '#e6eef5'; c.fillRect(a, g + 15, b - a, 5);   // the near snowbank
  c.fillStyle = '#f6f9fc'; c.beginPath();
  for (let sx = Math.floor(a / 21) * 21; sx < b; sx += 21) { const h = hash(sx * 0.41); c.moveTo(sx - 13, g + 17); c.quadraticCurveTo(sx, g + 11 - h * 3, sx + 13, g + 17); }
  c.fill();
  bkUnder(c, a, b, bot, g + 20);
}
function bkUnder(c, a, b, bot, y0) {   // frozen rocky ground, stones and snow in it
  c.fillStyle = '#33353c'; c.fillRect(a, y0, b - a, bot - y0);
  c.fillStyle = '#3e4048'; c.beginPath();
  for (let sx = Math.floor(a / 37) * 37; sx < b; sx += 37) { const k = hash(sx * 0.67); if (k < 0.35) continue; const py = y0 + 12 + hash(sx * 2.3) * 70; c.moveTo(sx + 5 + k * 4, py); c.ellipse(sx + k * 12, py, 4 + k * 5, 2.4 + k * 1.6, 0, 0, Math.PI * 2); }
  c.fill();
  c.fillStyle = 'rgba(226,234,244,0.7)'; c.beginPath();
  for (let sx = Math.floor(a / 53) * 53; sx < b; sx += 53) { const k = hash(sx * 1.37); if (k < 0.55) continue; const py = y0 + 8 + hash(sx * 3.1) * 60; c.moveTo(sx + 12 + k * 10, py); c.ellipse(sx + k * 10, py, 7 + k * 10, 1.8 + k, 0, 0, Math.PI * 2); }
  c.fill();
}
// The blast berm behind the silo (left of the keep): a sloped concrete wall that throws the rocket's blast up, hazard
// stripes along its top, a DANGER: BLAST ZONE sign on it.
function bkBermArt(c) {
  const g = GROUND;
  poly(c, [-60, g - 10, -60, g - 52, 4, g - 52, 30, g - 34, 108, g - 30, 108, g - 10], '#8e9298');
  poly(c, [4, g - 52, 30, g - 34, 108, g - 30, 108, g - 26, 30, g - 30, 4, g - 48], '#a8acb2');
  c.fillStyle = '#7a7e86'; for (let x = -50; x < 100; x += 30) c.fillRect(x, g - 28, 1.4, 18);
  for (let x = -60, i = 0; x < 4; x += 8, i++) { c.fillStyle = i % 2 ? '#2a2a2e' : '#e8b830'; c.fillRect(x, g - 52, 8, 4); }
  c.fillStyle = '#f2f6fa'; c.beginPath(); c.moveTo(-62, g - 52); c.quadraticCurveTo(-30, g - 58, 4, g - 52); c.lineTo(-62, g - 50); c.closePath(); c.fill();
  bkSignArt(c, -28, g - 40, 'DANGER:|BLAST ZONE', 2, 0.8);
}
// A plain stencil sign (x = its middle, y = its top; words with | = new line; style 0 white with red writing, 1 white with
// black writing and a red band, 2 yellow with black writing). No pictures, no emblems.
function bkSignArt(c, x, y, words, style, s = 1) {
  const w = 70 * s, h = 26 * s, [l1, l2] = words.split('|');
  fillRR(c, x - w / 2 - 1, y - 1, w + 2, h + 2, 2, '#2a2c30');
  fillRR(c, x - w / 2, y, w, h, 2, style === 2 ? '#f2c230' : '#f4f2ea');
  if (style === 1) { c.fillStyle = '#c8322a'; c.fillRect(x - w / 2, y, w, 7 * s); }
  const col = style === 0 ? '#c8322a' : '#1e1e22', y1 = style === 1 ? y + 11.5 * s : y + 8.5 * s;
  text(c, l1, x, y1, { size: (style === 1 ? 6 : 7) * s, color: col });
  text(c, l2 || '', x, y1 + (style === 1 ? 8.5 : 9.5) * s, { size: (l2 && l2.length > 10 ? 5.2 : 7) * s, color: col });
  c.fillStyle = '#6a6e76'; circle(c, x - w / 2 + 3 * s, y + 3 * s, 1.1 * s); circle(c, x + w / 2 - 3 * s, y + 3 * s, 1.1 * s);
}
// A low concrete barrier (x = its left end, y = the ground, len long): its sloped face, snow on top. down: knocked over.
function bkJerseyArt(c, x, y, len, down) {
  c.save(); c.translate(x, y);
  if (down) { c.translate(len * 0.5, 0); c.rotate(-0.08); c.translate(-len * 0.5, 0); c.scale(1, 0.62); }
  poly(c, [0, 0, 2, -8, 6, -12, 7, -26, len - 7, -26, len - 6, -12, len - 2, -8, len, 0], '#a2a4a6');
  c.fillStyle = '#b8babc'; c.fillRect(7, -26, len - 14, 3);
  c.fillStyle = '#868a8e'; c.fillRect(2, -8, len - 4, 2); c.fillRect(0, -2, len, 2);
  c.fillStyle = '#6e7276'; c.fillRect(len * 0.3, -4, 6, 4); c.fillRect(len * 0.66, -4, 6, 4);   // the forklift slots
  c.fillStyle = '#f4f8fb'; c.beginPath(); c.moveTo(5, -26); c.quadraticCurveTo(len * 0.4, -32, len - 5, -26); c.lineTo(len - 6, -24); c.lineTo(6, -24); c.closePath(); c.fill();
  c.restore();
}
// An olive army truck with no markings (x = its middle, y = the ground, face = 1 facing right): a flat-nosed cab, a canvas
// cover over the back on hoops, six wheels, snow on its roofs.
function bkTruckArt(c, x, y, face) {
  c.save(); c.translate(x, y); c.scale(face, 1);
  const ol = '#5c6638', od = '#454e2a', ok = '#6e7a44', cv = '#707648';
  c.fillStyle = 'rgba(20,24,30,0.3)'; c.beginPath(); c.ellipse(0, -1, 82, 5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#26282c'; c.fillRect(-74, -26, 138, 8);   // the chassis
  fillRR(c, -78, -70, 104, 46, 3, cv); c.fillStyle = '#5e6438'; for (let i = 1; i < 5; i++) c.fillRect(-78 + i * 21, -70, 2, 46);   // the canvas cover and its hoops
  c.fillStyle = '#82885a'; c.fillRect(-78, -70, 104, 3);
  c.fillStyle = od; c.fillRect(-80, -28, 108, 8);   // the bed's side
  fillRR(c, 30, -60, 40, 38, 4, ol); c.fillStyle = ok; c.fillRect(30, -60, 40, 3);   // the cab
  c.fillStyle = '#2a3a46'; c.fillRect(48, -55, 19, 14); c.fillStyle = 'rgba(190,220,240,0.35)'; c.fillRect(50, -54, 5, 12);   // its window
  c.fillStyle = od; c.fillRect(34, -38, 12, 2); c.fillRect(66, -30, 8, 8);   // a door handle, the bumper
  c.fillStyle = '#1e2024'; for (let i = 0; i < 4; i++) c.fillRect(70, -36 + i * 3, 4, 1.6);   // the grille
  circle(c, 72, -42, 2.6, '#d8d4c0');   // a headlight
  for (const wx of [-56, -34, 48]) { circle(c, wx, -12, 12, '#1c1d20'); circle(c, wx, -12, 5.5, '#5a5e48'); circle(c, wx, -12, 2, '#1c1d20'); }
  c.fillStyle = '#f2f6fa'; c.beginPath();   // snow on the cover and the cab roof
  c.moveTo(-80, -69); c.quadraticCurveTo(-60, -78, -30, -72); c.quadraticCurveTo(0, -77, 26, -69); c.lineTo(26, -66); c.lineTo(-80, -66); c.closePath();
  c.moveTo(29, -59); c.quadraticCurveTo(50, -66, 71, -59); c.lineTo(71, -57); c.lineTo(29, -57); c.closePath(); c.fill();
  c.restore();
}
// A snowy pine (x, foot y, h tall): five tiers, snow lying on each one.
function bkPineArt(c, x, y, h) {
  const w = h * 0.36;
  c.fillStyle = '#3a2a22'; c.fillRect(x - 3, y - h * 0.12, 6, h * 0.12);
  for (let k = 0; k < 5; k++) {
    const by = y - h * 0.08 - k * h * 0.17, ty = by - h * 0.3, tw = w * (1 - k * 0.17);
    poly(c, [x - tw, by, x - tw * 0.3, by - h * 0.06, x, ty, x + tw * 0.3, by - h * 0.06, x + tw, by], k % 2 ? '#24423c' : '#2a4a42');
    poly(c, [x - tw * 0.96, by - 1, x - tw * 0.4, by - h * 0.1, x, ty + h * 0.08, x + tw * 0.25, by - h * 0.12, x + tw * 0.9, by - 1, x + tw * 0.3, by - h * 0.04, x - tw * 0.3, by - h * 0.03], '#eef4f9');
  }
  poly(c, [x - 4, y - h * 0.86, x, y - h - 2, x + 4, y - h * 0.86], '#f6f9fc');
}
// A floodlight pole (x, foot y): a steel pole, a crossbar with three lamps. (The light itself: bkFlood.)
function bkPoleArt(c, x, y) {
  c.fillStyle = '#3a3e46'; c.fillRect(x - 2.6, y - 164, 5.2, 164); c.fillStyle = '#5a606a'; c.fillRect(x - 1.4, y - 162, 1.4, 160);
  fillRR(c, x - 7, y - 10, 14, 10, 2, '#2c3036');
  c.fillStyle = '#3a3e46'; c.fillRect(x - 24, y - 166, 48, 4);
  for (const dx of [-18, 0, 18]) { fillRR(c, x + dx - 6, y - 176, 12, 10, 2, '#2c3036'); c.fillStyle = '#dfe6ee'; c.fillRect(x + dx - 4.5, y - 167, 9, 2); }
  c.fillStyle = '#f2f6fa'; c.fillRect(x - 24, y - 168, 48, 2);
}
function bkFlood(c, x, y, n) {   // its light at night: the lamps, a cone down onto the road, a pool of light
  if (n < 0.05) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  c.fillStyle = '#fff6dc'; c.globalAlpha = 0.07 * n; c.beginPath(); c.moveTo(x - 24, y - 166); c.lineTo(x + 24, y - 166); c.lineTo(x + 120, y + 6); c.lineTo(x - 120, y + 6); c.closePath(); c.fill();
  bkGlow(c, x, y - 168, 46, 26, 0.6 * n, '255,240,210');
  bkGlow(c, x, y + 4, 140, 16, 0.3 * n, '255,236,200');
  c.restore();
}
// One panel of the chain-link fence (x = its left post, y = the ground): the post, rails, the mesh (diagonal wires), the
// barbed wire on the angled arm at the top.
function bkFenceArt(c, x, y) {
  const w = BK_FENCE[1], top = y - 92;
  c.save(); c.beginPath(); c.rect(x, top, w, 88); c.clip();
  c.strokeStyle = 'rgba(176,184,194,0.55)'; c.lineWidth = 0.7; c.beginPath();   // the mesh: wires both ways
  for (let d = -96; d < w + 96; d += 7) { c.moveTo(x + d, y - 4); c.lineTo(x + d + 92, top - 4); c.moveTo(x + d, y - 4); c.lineTo(x + d - 92, top - 4); }
  c.stroke(); c.restore();
  c.fillStyle = '#7a828c'; c.fillRect(x, top, w, 2.4); c.fillRect(x, y - 6, w, 1.6);   // the top rail and the bottom wire
  c.fillStyle = '#5c636c'; c.fillRect(x - 2, top - 2, 4, 94);   // the post, its angled arm
  c.strokeStyle = '#5c636c'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, top); c.lineTo(x - 8, top - 12); c.stroke();
  c.strokeStyle = '#8a929c'; c.lineWidth = 0.9; c.beginPath();   // barbed wire: two strands and a coil
  c.moveTo(x - 4, top - 6); c.lineTo(x + w - 4, top - 6); c.moveTo(x - 7, top - 10); c.lineTo(x + w - 7, top - 10);
  for (let k = 0; k < w; k += 9) { c.moveTo(x + k + 4.5, top - 12); c.ellipse(x + k, top - 12, 4.5, 4, 0, 0, Math.PI * 2); }
  c.stroke();
  c.fillStyle = '#c8d0d8'; for (let k = 3; k < w; k += 11) { c.fillRect(x + k, top - 7, 1.4, 2.4); c.fillRect(x + k + 5, top - 11, 1.4, 2.4); }   // the barbs
  c.fillStyle = '#f2f6fa'; c.fillRect(x - 3, top - 4, 6, 2.4); c.fillRect(x, top - 1.4, w, 1.4);   // snow on the post and the rail
}

THEMES.bunker = {
  fog: [190, 210, 240, 0.08],
  bg(bg, L, r) {
    bg.range = bkRange(r, W + 40 + Math.ceil(BK_SKYPAR * L.worldW));
    bg.stars = [];
    for (let i = 0; i < 120; i++) {
      const s = { x: r() * (W + 40), y: r() * 340, s: 0.6 + r() * 1.3 };
      const j = Math.round(s.x / 4);
      if (s.y < (bg.range.sky[j] === undefined ? GROUND : bg.range.sky[j]) - 6 && Math.hypot(s.x - BK_MOON[0], s.y - BK_MOON[1]) > 40) bg.stars.push(s);   // (none in front of the far peaks or the moon)
    }
    bg.ridge = bkRidge(r, W + 80 + Math.ceil(BK_RIDGE * L.worldW));
    bg.massif = bkMassif(r);
    bg.flakes = IS_TOUCH ? 34 : 60;
  },
  backdrop(c, L, camX, bg) {
    const t = G.t, n = G.night || 0, P = BK_PAL;
    bkGrads(c, n);
    bkSky(c, L, bg, camX, n);   // the sky, the moon and the far range (one picture)
    if (n > 0.02) {   // stars (four groups twinkling, one path each), only above the far peaks
      c.fillStyle = '#fff'; const ox = camX * BK_SKYPAR;
      for (let k = 0; k < 4; k++) {
        c.globalAlpha = n * (0.35 + 0.65 * Math.sin(t * (1.1 + k * 0.23) + k * 1.7) ** 2); c.beginPath();
        for (let i = k; i < bg.stars.length; i += 4) { const s = bg.stars[i]; c.rect(s.x - ox, s.y, s.s, s.s); }
        c.fill();
      }
      c.globalAlpha = 1;
    }
    const R = bg.ridge;   // the snowy ridge and the forest along its foot
    c.save(); c.translate(-camX * BK_RIDGE, 0);
    c.fillStyle = P.rdg; c.fill(R.body); c.fillStyle = P.rdgSnow; c.fill(R.lit); c.fillStyle = P.rdgRock; c.fill(R.rock);
    c.fillStyle = P.forest; c.fill(R.forest); c.fillStyle = P.forestSnow; c.fill(R.fsnow);
    c.restore();
    c.fillStyle = P.haze; c.globalAlpha = 0.16; c.fillRect(0, GROUND - 40, W + 40, 50); c.globalAlpha = 1;   // a little mist in the valley
    bkBeams(c, camX, t, n, false);   // searchlights from the valley (behind the mountain)
    bkMountain(c, bg, camX, t, n);
    bkBeams(c, camX, t, n, true);   // and the two on the mountain top
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const g = GROUND, t = G.t, n = G.night || 0, bot = Math.max(H, VY1) + 20;
    // Behind the silo: its blast berm, a pine. Behind the fort: low concrete barriers along the back of the apron.
    if (x0 < 120) bkStamp(c, 'berm', 20, g, 176, 64, 82, 62, bkBermArt);
    for (const [x, h] of BK_PINES) if (vis(x, h * 0.4)) bkStamp(c, 'pine' + h, x, g - 10, h * 0.8, h + 8, h * 0.4, h + 4, bkPineArt, x, g - 10, h);
    // Out on the field, behind the fence: floodlights, the parked trucks. Then the fence itself, its signs, and the concrete
    // barriers on the far side of the road.
    for (const x of BK_LIGHTS) if (vis(x, 60)) bkStamp(c, 'pole', x, g - 10, 56, 184, 28, 180, bkPoleArt, x, g - 10);
    for (const [x, f] of BK_TRUCKS) if (vis(x, 100)) bkStamp(c, 'truck' + f, x, g - 12, 180, 84, 90, 80, bkTruckArt, x, g - 12, f);
    const [fx, fw] = BK_FENCE;
    for (let x = Math.max(fx, fx + Math.floor((x0 - fx - fw) / fw) * fw); x < Math.min(x1, L.worldW + fw); x += fw) bkStamp(c, 'fence', x, g - 10, fw + 14, 112, 10, 108, bkFenceArt, x, g - 10);
    if (vis(fx, 10)) { c.fillStyle = '#5c636c'; c.fillRect(fx - 3, g - 104, 6, 96); }   // the end post
    for (const [x, words, st] of BK_SIGNS) if (vis(x, 50)) bkStamp(c, 'sign' + x, x, g - 70, 76, 32, 38, 3, bkSignArt, x, g - 70, words, st);
    for (const [x, len] of BK_BACKROW) if (vis(x + len / 2, len)) bkStamp(c, 'jb' + len, x, g - 11, len + 4, 36, 2, 34, bkJerseyArt, x, g - 11, len, false);
    for (const [x, down] of BK_JERSEY) if (vis(x + 30, 50)) bkStamp(c, 'jr' + down, x, g - 11, 70, 40, 4, 36, bkJerseyArt, x, g - 11, 62, down);
    for (const x of BK_LIGHTS) if (vis(x, 140)) bkFlood(c, x, g - 10, n);
    // The ground: the apron in the fort, the road out on the field, a curb where one meets the other.
    const ab = Math.min(x1, BK_APRON);
    if (ab > x0) bkApron(c, x0, ab, bot);
    const ra = Math.max(x0, BK_APRON);
    if (x1 > ra) bkRoad(c, ra, x1, bot);
    if (vis(BK_APRON, 20)) {
      c.fillStyle = '#7e8288'; c.fillRect(BK_APRON - 4, g - 15, 8, 25);
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#2a2a2e' : '#e8b830'; c.fillRect(BK_APRON - 4, g - 15 + i * 6, 8, 6); }
    }
  },
  front(c, L, camX) {   // light snow falling, drifting with the wind (close flakes bigger and faster)
    const t = G.t, span = VW + 60, vh = VY1 - VY0 + 30, nf = bgData(L).flakes || 40;
    c.fillStyle = '#ffffff'; c.globalAlpha = 0.8; c.beginPath();
    for (let i = 0; i < nf; i++) {
      const d = 0.35 + hash(i + 31) * 0.65, s = 0.8 + 2 * d;
      const x = camX + bkWrap(hash(i + 3) * span - t * 14 * d + Math.sin(t * 0.7 + i * 1.3) * 16 * d - camX * (0.3 + 0.7 * d), span) - 30;
      const y = VY0 + bkWrap(hash(i + 9) * vh + t * (22 + 34 * d), vh) - 15;
      c.moveTo(x + s, y); c.arc(x, y, s, 0, Math.PI * 2);
    }
    c.fill(); c.globalAlpha = 1;
  },
};

// The little picture on the journey map (js/story.js), about 26 across, centred on (0, 0), standing on y = 9: a snowy
// mountain with a round blast door at its foot and a radar dish on its top.
function drawBunkerMapIcon(c) {
  const ink = typeof STORY_INK !== 'undefined' ? STORY_INK : '#4a3420';
  poly(c, [-13, 9, -4, -7, 0, -5, 4, -9, 13, 9], '#9a958c');   // the mountain
  poly(c, [-4, -7, 0, -5, 4, -9, 7, -3, 3, -4, 0, -1, -3, -3, -6, -3], '#f6f2e6');   // snow on top
  c.strokeStyle = ink; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-13, 9); c.lineTo(-4, -7); c.lineTo(0, -5); c.lineTo(4, -9); c.lineTo(13, 9); c.stroke();
  c.fillStyle = '#ffd86a'; c.beginPath(); c.arc(-2, 5, 4, Math.PI, 0); c.lineTo(2, 9); c.lineTo(-6, 9); c.closePath(); c.fill();   // the lit tunnel
  circle(c, 3.6, 5, 3.6, '#7a828c');   // the blast door, rolled half open
  c.strokeStyle = ink; c.lineWidth = 0.9; c.beginPath(); c.arc(3.6, 5, 3.6, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(-2, 5, 4, Math.PI, 0); c.stroke();
  c.fillStyle = ink; c.fillRect(3.4, -13, 1.2, 5);   // the radar dish on a stand, tipped up to the sky
  c.save(); c.translate(4, -13.5); c.rotate(-0.6);
  c.fillStyle = '#e8e6de'; c.beginPath(); c.moveTo(-5, -1); c.quadraticCurveTo(0, 6, 5, -1); c.closePath(); c.fill();
  c.strokeStyle = ink; c.lineWidth = 0.9; c.stroke();
  c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -4); c.stroke(); circle(c, 0, -4.4, 1, ink);
  c.restore();
  circle(c, -1, -9.5, 1.3, '#c0392b');   // a red light on the summit
}
