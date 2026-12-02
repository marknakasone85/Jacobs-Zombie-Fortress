'use strict';
// CRYSTAL CAVERNS (v0.32, fort 11): a fort deep inside a giant cave. It hooks into THEMES like js/vegas.js and js/bunker.js.
// The darkness out past the walls is NOT drawn here: js/caverns.js lays it over everything at night. (The giant crystals
// you shoot and the lanterns are drawCaveCrystal and drawCaveLantern in js/fortart.js.) In a cave "day" is only a little
// brighter: the cave mouth far away lets in some daylight.
//   backdrop  far away (one picture, made again only when the dark deepens a step or the view changes): the cavern's back
//             wall in layers of rock, flowstone curtains, stalactites far up, glowing crystal veins, and the cave mouth in the
//             distance (daylight in the day, a dark blue sky with stars at night). Nearer (slower parallax): an underground
//             waterfall falling into a lake that shimmers with the crystals' light, an old mine headframe (its big pulley
//             wheel turning slowly, a cage on the cable, a little winding house with a lit window), and nearer still big
//             rock pillars (stalactites grown into stalagmites) with glowing crystal clusters at their feet and glowing
//             mushrooms on their ledges. (Path2D shapes made once, filled every frame in the colours of the dark: nothing
//             to re-draw when night falls.)
//   back      the cave ROOF across the top: rock up past the top of the screen in every view, its underside at CAVE_CEIL
//             (js/caverns.js: Ceiling Crawlers crawl along it, so it's nearly even), stalactites hanging from it only
//             outside the fort. The fort's plank floor with mine-cart rails, lanterns hanging from the roof, a work light on
//             a post by the outer wall and the old MINE SHAFT 3 behind the keep (the game's barricade at x 0 closes it off):
//             the lit part of the cave. Out on the field the rough rock floor with puddles, little crystals, glowing
//             mushrooms, stalagmites, a tipped-over mine cart, a DANGER sign and two great rock columns. Nothing tall in the
//             fort (x 420 to 1320), and nothing right next to the giant crystals (L.crystals).
//   (Speed: in a software-drawn test the backdrop costs about what Mountain Bunker's does, the world part about 1.5-2.5 ms;
//   gradients over big areas are slow to fill there, so the roof's dark rock is plain bands of colour.)
//   front     dust and spores drifting, drips falling from the stalactites (worked out from the clock: nothing to keep or send).
// drawCaveMapIcon(c) = the little picture on the journey map (js/story.js).

const CCV_FAR = 0.03, CCV_MID = 0.12, CCV_NEAR = 0.3;   // parallax: the far picture, the waterfall layer, the pillars
const CCV_DECK = 1200;                   // the fort's plank floor ends here: rough rock floor after it
const CCV_MOUTH = [830, 422, 38, 82];    // the cave mouth far away (far picture x, its floor y, half width, height)
const CCV_FALL = [712, 170, 434, 22];    // the waterfall (mid x, where it comes out of the rock, the lake's surface, its width)
const CCV_LAKE = [548, 930];             // the lake (mid x from, to)
const CCV_SCAFF = 476;                   // the old mine headframe (mid x of the shaft under it)
const CCV_LANTERNS = [[150, 64], [430, 46], [604, 80], [716, 54], [944, 72], [1080, 50], [1200, 84]];   // lanterns hanging from the roof over the fort: x, chain length
const CCV_POSTS = [[1088, 1]];           // work lights on posts: x, which way the lamp points
const CCV_SHAFT = 50;                    // the old mine shaft behind the keep (the game's barricade at x 0 stands in front of it)
const CCV_CART = 2140;                   // an old mine cart tipped over out on the field
const CCV_COLUMNS = [[1572, 66], [2330, 84]];   // great rock columns out on the field (floor to roof): x, width
const CCV_MITES = [[1450, 40], [1800, 66], [1898, 30], [2215, 54], [2474, 40], [2560, 82], [2650, 28]];   // stalagmites on the field: x, height
const CCV_PUDDLES = [[1340, 44], [1640, 30], [1990, 56], [2260, 40], [2520, 50]];   // puddles: x, width
const CCV_SHROOMS = [[1482, 3, 0], [1776, 2, 1], [1922, 3, 0], [2190, 2, 2], [2432, 2, 0], [2612, 3, 1]];   // glowing mushrooms on the floor: x, how many, colour
const CCV_SHARDS = [[1296, 9, 0], [1494, 12, 2], [1625, 8, 1], [1852, 12, 0], [2266, 14, 0], [2410, 9, 2], [2520, 10, 1], [2606, 12, 2]];   // little crystals on the floor: x, size, colour
// Crystal colours: [light face, dark face, the glow (r,g,b)]: blue, purple, teal.
const CCV_CRY = [['#9ad8ff', '#3a78c4', '120,200,255'], ['#d0a4ff', '#7448bc', '190,140,255'], ['#7cf6e2', '#24988f', '100,240,220']];
const CCV_SHROOM = [['#6af0c8', '#2a9c80', '110,250,200'], ['#ff8ad8', '#b0408e', '255,130,220'], ['#8ab8ff', '#4060c0', '140,180,255']];   // mushroom caps: [cap, underside, glow]
const CCV_PALS = {   // [day, night]
  top: [[24, 24, 40], [6, 6, 14]], wall: [[56, 58, 86], [20, 20, 40]], wallLt: [[72, 74, 104], [28, 28, 52]], wallDk: [[42, 43, 66], [14, 14, 29]],
  haze: [[92, 110, 146], [34, 44, 84]], curtain: [[64, 64, 92], [25, 25, 47]], curtainLn: [[46, 46, 70], [15, 15, 30]],
  tites: [[30, 30, 48], [9, 9, 20]], mites: [[48, 50, 76], [17, 17, 34]], mitesLt: [[62, 66, 94], [24, 26, 48]],
  sky: [[206, 228, 242], [24, 34, 72]], skyLt: [[255, 250, 232], [40, 54, 100]], halo: [[150, 170, 196], [42, 52, 96]], outside: [[96, 130, 110], [14, 20, 40]],
  mid: [[48, 48, 74], [18, 18, 35]], midLt: [[66, 68, 96], [27, 28, 51]], midDk: [[35, 35, 55], [11, 11, 24]],
  lake: [[32, 62, 94], [10, 27, 55]], lakeLt: [[130, 190, 220], [80, 160, 210]], water: [[150, 196, 222], [80, 140, 190]],
  wood: [[76, 66, 66], [34, 29, 32]], woodDk: [[54, 47, 50], [22, 19, 23]], rope: [[100, 94, 96], [46, 44, 50]],
  near: [[46, 44, 68], [18, 17, 33]], nearLt: [[64, 62, 90], [27, 26, 49]], nearDk: [[33, 31, 51], [10, 10, 22]], rim: [[106, 150, 182], [66, 138, 186]],
  rubble: [[38, 36, 56], [13, 12, 25]],
};
const CCV_PAL = {}, CCV_SPR = {}, CCV_GL = {};
let CCV_GC = null, CCV_GN = -1, CCV_FARC = null, CCV_GLC = null;
const ccvMix = (a, b, k) => `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
const ccvWrap = (v, span) => ((v % span) + span) % span;
const ccvCeil = () => (typeof CAVE_CEIL === 'number' ? CAVE_CEIL : GROUND - 380);   // (js/caverns.js loads after this file)
const ccvFontOK = () => !document.fonts || !document.fonts.check || document.fonts.check('12px ' + FONT);

function ccvGrads(c, n) {   // the backdrop's colours: worked out again only when the canvas or the dark changes (21 steps)
  const k = Math.round(clamp(n, 0, 1) * 20);
  if (CCV_GC === c && CCV_GN === k) return;
  CCV_GC = c; CCV_GN = k;
  for (const key in CCV_PALS) CCV_PAL[key] = ccvMix(CCV_PALS[key][0], CCV_PALS[key][1], k / 20);
}
function ccvCanvas(c) { if (CCV_GLC !== c) { CCV_GLC = c; for (const k in CCV_GL) delete CCV_GL[k]; } }   // (gradients belong to one canvas)
function ccvGlow(c, x, y, rx, ry, a, rgb) {   // a soft light in any colour (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  ccvCanvas(c);
  let gr = CCV_GL[rgb];
  if (!gr) { gr = CCV_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = a; c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
// A picture that never changes, drawn once at twice the size into a little canvas and stamped from there (like bkStamp in
// js/bunker.js): the picture called key covers the box (x - ox, y - oy, w, h); draw(g, a, b, d, e) draws it there.
function ccvStamp(c, key, x, y, w, h, ox, oy, draw, a, b, d, e) {
  let cv = CCV_SPR[key];
  if (!cv) {
    if (!ccvFontOK()) { draw(c, a, b, d, e); return; }
    cv = CCV_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, a, b, d, e);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
const ccvPath = (P, pts) => { P.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) P.lineTo(pts[i], pts[i + 1]); P.closePath(); };
// A crystal shard (a long prism seen from the side: a light face and a dark face meeting along its ridge, a pointed tip):
// foot at (x, y), leaning a radians from straight up, len long, w wide. Adds to the light path Lp and the dark path Dp.
function ccvShard(Lp, Dp, x, y, a, len, w) {
  const dx = Math.sin(a), dy = -Math.cos(a), nx = Math.cos(a), ny = Math.sin(a), h = w / 2;
  const bl = [x - nx * h, y - ny * h], br = [x + nx * h, y + ny * h], sh = len * 0.76;
  const tip = [x + dx * len, y + dy * len], ridge = [x + dx * len * 0.8 - nx * h * 0.15, y + dy * len * 0.8 - ny * h * 0.15], mid = [x - nx * h * 0.15, y - ny * h * 0.15];
  ccvPath(Lp, [bl[0], bl[1], bl[0] + dx * sh, bl[1] + dy * sh, tip[0], tip[1], ridge[0], ridge[1], mid[0], mid[1]]);
  ccvPath(Dp, [mid[0], mid[1], ridge[0], ridge[1], tip[0], tip[1], br[0] + dx * sh, br[1] + dy * sh, br[0], br[1]]);
}
function ccvCluster(Lp, Dp, r, x, y, s, n) {   // a little cluster of n shards fanning out from (x, y), the tallest s long
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) - 0.5 : 0, len = s * (1 - Math.abs(u) * 0.9) * (0.75 + r() * 0.25);
    ccvShard(Lp, Dp, x + u * s * 0.5, y + Math.abs(u) * 2, u * 1.1 + (r() - 0.5) * 0.25, len, Math.max(2.4, len * 0.3));
  }
}
const ccvCryPaths = () => CCV_CRY.map(() => [new Path2D(), new Path2D()]);

// ---- Far away: the cavern's back wall (one cached picture; far picture x, parallax CCV_FAR) ---------------------------
function ccvFarData(r, span) {
  const F = { strata: [], curtain: new Path2D(), curtainLn: new Path2D(), tites: new Path2D(), mites: new Path2D(), mitesLt: new Path2D(), veins: [], cry: ccvCryPaths(), nodes: [], stars: [] };
  // Layers of rock across the wall (bands between two wavy lines, lighter or darker), thinner further down.
  for (let y = 40; y < 410;) {
    const th = 10 + r() * 20, p1 = r() * 9, p2 = r() * 9, a1 = 5 + r() * 12, f1 = 0.003 + r() * 0.005, P = new Path2D();
    const top = x => y + a1 * Math.sin(x * f1 + p1) + 2.5 * Math.sin(x * 0.031 + p2);
    P.moveTo(-10, top(-10)); for (let x = -10; x <= span + 10; x += 12) P.lineTo(x, top(x));
    for (let x = span + 10; x >= -10; x -= 12) P.lineTo(x, top(x) + th * (0.55 + 0.45 * Math.sin(x * 0.009 + p2)));
    P.closePath();
    F.strata.push([P, r() < 0.5 ? 'wallLt' : 'wallDk', 0.45 + r() * 0.5]);
    y += th + 10 + r() * 28;
  }
  // Flowstone curtains hanging from up high: a scalloped hem, grooves running down.
  for (let x = 40 + r() * 80; x < span; x += 150 + r() * 200) {
    const w = 50 + r() * 70, y1 = 150 + r() * 110, P = F.curtain;
    P.moveTo(x - w / 2, -12); P.lineTo(x - w / 2 + 4, y1 * 0.6);
    for (let k = 0; k <= 6; k++) { const px = x - w / 2 + 4 + (w - 8) * k / 6, py = y1 - (k % 2 ? 0 : 14) - 10 * Math.sin(k + x); P.lineTo(px, py); }
    P.lineTo(x + w / 2, -12); P.closePath();
    for (let k = 1; k < 5; k++) { const gx = x - w / 2 + w * k / 5; F.curtainLn.moveTo(gx, 0); F.curtainLn.quadraticCurveTo(gx + 3, y1 * 0.5, gx - 1, y1 - 16); }
  }
  // Stalactites far up (a jagged dark fringe along the top) and stalagmites far down (a ridge along the far floor).
  F.tites.moveTo(-10, -12);
  for (let x = -10; x < span + 20;) { const w = 10 + r() * 26, d = 20 + r() * 70 + (r() < 0.2 ? 60 : 0); F.tites.lineTo(x, 24 + r() * 10); F.tites.lineTo(x + w * 0.5, 24 + d); x += w; }
  F.tites.lineTo(span + 20, -12); F.tites.closePath();
  F.mites.moveTo(-10, GROUND + 12);
  for (let x = -10; x < span + 20;) {
    const w = 14 + r() * 34, h = 14 + r() * 40 + (r() < 0.18 ? 36 : 0), base = GROUND - 30 - r() * 10;
    if (Math.abs(x - CCV_MOUTH[0]) < CCV_MOUTH[2] + 30) { F.mites.lineTo(x, GROUND - 40); x += w; continue; }   // (low in front of the cave mouth)
    F.mites.lineTo(x, base); F.mites.lineTo(x + w * 0.5, base - h); F.mitesLt.moveTo(x + w * 0.5, base - h); F.mitesLt.lineTo(x + w * 0.68, base + 2); F.mitesLt.lineTo(x + w * 0.5, base + 2); F.mitesLt.closePath();
    x += w;
  }
  F.mites.lineTo(span + 20, GROUND + 12); F.mites.closePath();
  // Crystal veins: thin cracks across the wall, crystal showing in them, little clusters along them (glowing, pulsing: F.nodes).
  for (let i = 0; i < 8; i++) {
    const col = i % 3, x0 = 40 + (i + r() * 0.8) * (span - 80) / 8, y0 = 170 + r() * 220, pts = [x0, y0];
    let x = x0, y = y0, a = (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 1.2;
    for (let k = 0, n = 4 + (r() * 4 | 0); k < n; k++) { a += (r() - 0.5) * 0.9; const l = 8 + r() * 12; x += Math.cos(a) * l; y += Math.sin(a) * l * 0.7; pts.push(x, y); }
    F.veins.push([pts, col]);
    for (let k = 0, m = 1 + (r() < 0.5 ? 1 : 0); k < m; k++) {
      const j = 2 * (1 + ((r() * (pts.length / 2 - 1)) | 0)), s = 6 + r() * 8;
      ccvCluster(F.cry[col][0], F.cry[col][1], r, pts[j], pts[j + 1] + 2, s, 3);
      F.nodes.push([pts[j], pts[j + 1] - s * 0.3, s, col, r() * 6]);
    }
  }
  for (let i = 0; i < 6; i++) F.stars.push([CCV_MOUTH[0] + (r() - 0.5) * CCV_MOUTH[2] * 1.4, CCV_MOUTH[1] - 20 - r() * (CCV_MOUTH[3] - 30), 0.6 + r() * 0.8]);
  return F;
}
// The far picture: drawn into one canvas at the screen's own resolution (again when the dark deepens a step or the view
// changes) and copied onto the screen pixel for pixel (like bkSky in js/bunker.js). It slides by at CCV_FAR.
function ccvFar(c, L, bg, camX, n) {
  const k = Math.round(clamp(n, 0, 1) * 20), m = c.getTransform(), sc = m.a, span = bg.farSpan;
  let S = CCV_FARC;
  if (!S || S.k !== k || S.sc !== sc || S.bg !== bg) {
    const cv = S && S.sc === sc ? S.cv : document.createElement('canvas');
    cv.width = Math.ceil(span * sc); cv.height = Math.ceil((GROUND + 26) * sc);
    ccvFarArt(cv.getContext('2d'), bg.far, k / 20, sc, span);
    S = CCV_FARC = { cv, k, sc, bg };
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(S.cv, Math.round(m.e - camX * CCV_FAR * sc), Math.round(m.f - 10 * sc));
  c.restore();
}
function ccvFarArt(g, F, u, sc, span) {   // (u = how dark: 0 day, 1 night)
  g.setTransform(sc, 0, 0, sc, 0, 10 * sc);
  const P = {}; for (const key in CCV_PALS) P[key] = ccvMix(CCV_PALS[key][0], CCV_PALS[key][1], u);
  const gr = g.createLinearGradient(0, 0, 0, GROUND);
  gr.addColorStop(0, P.top); gr.addColorStop(0.35, P.wall); gr.addColorStop(0.8, P.wall); gr.addColorStop(1, P.haze);
  g.fillStyle = gr; g.fillRect(0, -10, span + 2, GROUND + 36);
  for (const [path, key, a] of F.strata) { g.fillStyle = P[key]; g.globalAlpha = a; g.fill(path); }
  g.globalAlpha = 1;
  g.fillStyle = P.curtain; g.fill(F.curtain); g.strokeStyle = P.curtainLn; g.lineWidth = 2; g.stroke(F.curtainLn);
  // The cave mouth far away: a halo of light on the rock round it, the tunnel's walls (lit near the opening), the opening
  // (daylight, or the night sky with stars), a hill and pines outside, shafts of daylight reaching in, its light on the floor.
  const [mx, my, hw, mh] = CCV_MOUTH, d = 1 - u, cy = my - mh * 0.45;
  const halo = g.createRadialGradient(mx, cy, 4, mx, cy, mh * 2.6);
  halo.addColorStop(0, `rgba(${d > 0.5 ? '236,234,220' : '110,130,190'},${0.2 + 0.32 * d})`); halo.addColorStop(1, 'rgba(110,130,190,0)');
  g.fillStyle = halo; g.fillRect(mx - mh * 2.8, my - mh * 3.2, mh * 5.6, mh * 3.6);
  const hole = (k, dx) => {   // the opening's outline, k times as big (dx: moved sideways)
    const P = new Path2D(), x = mx + dx, w = hw * k, h = mh * k;
    P.moveTo(x - w, my); P.lineTo(x - w * 1.06, my - h * 0.42); P.lineTo(x - w * 0.84, my - h * 0.76); P.lineTo(x - w * 0.4, my - h * 0.95); P.lineTo(x + w * 0.08, my - h);
    P.lineTo(x + w * 0.56, my - h * 0.9); P.lineTo(x + w * 0.9, my - h * 0.62); P.lineTo(x + w * 1.05, my - h * 0.22); P.lineTo(x + w, my); P.closePath();
    return P;
  };
  const tun = g.createRadialGradient(mx, cy, mh * 0.3, mx, cy, mh * 0.75);   // the tunnel's walls: lit near the opening
  tun.addColorStop(0, d > 0.5 ? P.halo : P.wall); tun.addColorStop(1, P.tites);
  g.fillStyle = tun; g.fill(hole(1.32, -3));
  const mouth = hole(1, 0), sky = g.createLinearGradient(0, my - mh, 0, my);
  sky.addColorStop(0, P.sky); sky.addColorStop(1, P.skyLt);
  g.fillStyle = sky; g.fill(mouth);
  g.save(); g.clip(mouth);
  if (u > 0.4) { g.fillStyle = '#fff'; g.globalAlpha = (u - 0.4) / 0.6; for (const [x, y, s] of F.stars) g.fillRect(x, y, s, s); g.globalAlpha = 1; }
  g.fillStyle = P.outside; g.beginPath(); g.moveTo(mx - hw - 4, my); g.quadraticCurveTo(mx - hw * 0.4, my - 16, mx + hw * 0.3, my - 9); g.quadraticCurveTo(mx + hw * 0.8, my - 6, mx + hw + 4, my - 13); g.lineTo(mx + hw + 4, my + 2); g.lineTo(mx - hw - 4, my + 2); g.closePath(); g.fill();
  for (const [tx, th] of [[-0.72, 18], [-0.55, 12], [0.42, 15], [0.62, 22], [0.8, 13]]) { const x = mx + tx * hw, y = my - 6 - (tx < 0 ? 5 : 2); g.beginPath(); g.moveTo(x - th * 0.22, y); g.lineTo(x, y - th); g.lineTo(x + th * 0.22, y); g.closePath(); g.fill(); }
  g.restore();
  if (d > 0.05) {   // shafts of daylight reaching into the cave, and the light lying on the floor in front of the mouth
    g.fillStyle = P.skyLt;
    for (const [a0, a1, al] of [[-0.25, 0.9, 0.09], [0.1, 1.5, 0.06], [-0.6, -0.1, 0.05]]) {
      g.globalAlpha = al * d; g.beginPath(); g.moveTo(mx - hw * 0.5, my - mh * 0.7); g.lineTo(mx + hw * 0.5, my - mh * 0.7);
      g.lineTo(mx + hw + a1 * 260, GROUND + 10); g.lineTo(mx - hw + a0 * 260, GROUND + 10); g.closePath(); g.fill();
    }
    g.globalAlpha = 0.25 * d; g.beginPath(); g.ellipse(mx, my + 8, hw * 2.6, 9, 0, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
  }
  // The crystal veins: a soft glow, the bright line, the little clusters.
  for (const [pts, col] of F.veins) {
    g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = `rgba(${CCV_CRY[col][2]},${0.05 + 0.07 * u})`; g.lineWidth = 7; g.stroke();
    g.strokeStyle = P.wallDk; g.lineWidth = 2.2; g.stroke();
    g.strokeStyle = CCV_CRY[col][0]; g.globalAlpha = 0.3 + 0.35 * u; g.lineWidth = 0.9; g.stroke(); g.globalAlpha = 1;
  }
  for (let i = 0; i < 3; i++) { g.fillStyle = CCV_CRY[i][1]; g.fill(F.cry[i][1]); g.fillStyle = CCV_CRY[i][0]; g.fill(F.cry[i][0]); }
  g.fillStyle = P.tites; g.fill(F.tites);
  g.fillStyle = P.mites; g.fill(F.mites); g.fillStyle = P.mitesLt; g.fill(F.mitesLt);
  g.fillStyle = P.haze;   // haze over the far floor (bands, cheaper than a gradient)
  for (let i = 0; i < 4; i++) { g.globalAlpha = 0.08 + i * 0.06; g.fillRect(0, GROUND - 96 + i * 22, span + 2, i === 3 ? 60 : 22); }
  g.globalAlpha = 1;
}

// ---- The waterfall layer (mid x; parallax CCV_MID): the lake, the waterfall, the old mine scaffold ------------------
function ccvMidData(r, span) {
  const M = {}, g = GROUND;
  for (const k of ['mid', 'midLt', 'midDk', 'lake', 'wood', 'woodDk', 'rope']) M[k] = new Path2D();
  M.cry = ccvCryPaths(); M.glows = [];
  const [fx, fy, ly, fw] = CCV_FALL, [la, lb] = CCV_LAKE;
  // The floor of this layer: low banks either side of the lake, broad mounds of rock, a few stubby stalagmites.
  const floor = x => (x > la && x < lb ? ly + 4 : g - 34 - 14 * Math.abs(Math.sin(x * 0.013)) - 8 * Math.sin(x * 0.041));
  M.mid.moveTo(-20, g + 10);
  for (let x = -20; x <= span + 20; x += 10) M.mid.lineTo(x, Math.min(floor(x), x > la - 40 && x < la ? lerp(floor(la - 40), ly + 4, (x - la + 40) / 40) : x > lb && x < lb + 40 ? lerp(ly + 4, floor(lb + 40), (x - lb) / 40) : 1e9));
  M.mid.lineTo(span + 20, g + 10); M.mid.closePath();
  for (let x = 20 + r() * 40; x < span; x += 70 + r() * 90) {
    if (x > la - 50 && x < lb + 30) continue;
    const h = 20 + r() * 50, w = 16 + r() * 18, y = floor(x) + 4;
    ccvPath(M.mid, [x - w, y, x - w * 0.2, y - h, x + w * 0.15, y - h * 0.96, x + w, y]);
    ccvPath(M.midLt, [x + w * 0.15, y - h * 0.96, x + w, y, x + w * 0.4, y]);
  }
  // A big hanging mass of rock: the waterfall comes out of a crack at its foot.
  M.midDk.moveTo(fx - 120, -12); M.midDk.lineTo(fx - 110, 60); M.midDk.lineTo(fx - 70, 120); M.midDk.lineTo(fx - 30, fy - 6); M.midDk.lineTo(fx - fw * 0.6, fy + 4);
  M.midDk.lineTo(fx + fw * 0.6, fy + 4); M.midDk.lineTo(fx + 40, fy - 14); M.midDk.lineTo(fx + 90, 100); M.midDk.lineTo(fx + 130, 30); M.midDk.lineTo(fx + 150, -12); M.midDk.closePath();
  ccvPath(M.mid, [fx + 40, fy - 14, fx + 90, 100, fx + 130, 30, fx + 150, -12, fx + 118, -12, fx + 96, 56, fx + 62, 118]);
  for (const [x0, y0, x1, y1] of [[fx - 110, 60, fx - 30, fy - 6], [fx + 40, fy - 14, fx + 130, 30]]) for (let k = 0.15; k < 0.95; k += 0.2 + r() * 0.12) {   // little stalactites under its edges
    const x = lerp(x0, x1, k), y = lerp(y0, y1, k) - 3, len = 10 + r() * 22, w = 4 + r() * 4;
    ccvPath(M.midDk, [x - w, y, x, y + len, x + w, y]);
  }
  M.midLn = new Path2D();   // cracks across it
  for (const [y, a, b] of [[70, -96, 120], [118, -64, 80], [150, -28, 40]]) { M.midLn.moveTo(fx + a, y); M.midLn.lineTo(fx + (a + b) / 2, y + 4); M.midLn.lineTo(fx + b, y - 2); }
  // The lake's banks (rocks along its far shore) and crystal clusters on them, reflected in the water.
  for (const [x, s, col] of [[la + 30, 22, 0], [la + 150, 14, 2], [lb - 140, 18, 1], [lb - 40, 26, 2], [fx - 60, 12, 0]]) {
    ccvPath(M.midLt, [x - s * 0.7, ly + 2, x - s * 0.4, ly - 6, x + s * 0.5, ly - 5, x + s * 0.8, ly + 2]);
    ccvCluster(M.cry[col][0], M.cry[col][1], r, x, ly - 3, s, 3 + (s > 20 ? 1 : 0));
    M.glows.push([x, ly - s * 0.45, s, col, r() * 6]);
  }
  M.lake.rect(la, ly, lb - la, 20);
  M.fall = new Path2D(); M.fall.moveTo(fx - fw / 2, fy); M.fall.quadraticCurveTo(fx - fw * 0.55, ly - 120, fx - fw * 0.85, ly); M.fall.lineTo(fx + fw * 0.85, ly); M.fall.quadraticCurveTo(fx + fw * 0.55, ly - 120, fx + fw / 2, fy); M.fall.closePath();
  M.fallCore = new Path2D(); M.fallCore.moveTo(fx - fw * 0.22, fy); M.fallCore.quadraticCurveTo(fx - fw * 0.2, ly - 120, fx - fw * 0.36, ly); M.fallCore.lineTo(fx + fw * 0.3, ly); M.fallCore.quadraticCurveTo(fx + fw * 0.16, ly - 120, fx + fw * 0.2, fy); M.fallCore.closePath();
  // Crystal clusters on the rock elsewhere in this layer.
  for (const [x, s, col] of [[120, 18, 1], [300, 16, 0], [1090, 22, 2], [1250, 14, 1]]) {
    const y = floor(x) + 2;
    ccvCluster(M.cry[col][0], M.cry[col][1], r, x, y, s, 3);
    M.glows.push([x, y - s * 0.45, s, col, r() * 6]);
  }
  // The old mine headframe over a shaft: two legs leaning together (an A) and a back leg, cross beams, the big pulley
  // wheel on top, its cable down the shaft (a cage hanging on it) and over to the little winding house, a lamp on a beam.
  const sx = CCV_SCAFF, base = floor(sx) + 4, top = base - 168;
  const beam = (P, x0, y0, x1, y1, w) => { const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2; ccvPath(P, [x0 + nx, y0 + ny, x1 + nx, y1 + ny, x1 - nx, y1 - ny, x0 - nx, y0 - ny]); };
  const legL = y => lerp(sx - 36, sx - 7, (base - y) / (base - top)), legR = y => lerp(sx + 36, sx + 7, (base - y) / (base - top));
  beam(M.wood, sx - 36, base, sx - 7, top, 6); beam(M.wood, sx + 36, base, sx + 7, top, 6);
  beam(M.woodDk, sx - 92, base, sx - 8, top + 26, 5);   // the back leg
  for (const y of [base - 40, base - 84, base - 126]) beam(M.wood, legL(y) - 3, y, legR(y) + 3, y, 3.4);
  beam(M.woodDk, legL(base - 40), base - 40, legR(base - 84), base - 84, 2.4); beam(M.woodDk, legR(base - 84), base - 84, legL(base - 126), base - 126, 2.4);
  M.wood.rect(sx - 12, top - 4, 24, 5);   // the head beam the wheel sits on
  M.wheel = new Path2D(); const wy = top - 14, wr = 15;
  M.wheel.arc(sx, wy, wr, 0, Math.PI * 2);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; M.wheel.moveTo(sx, wy); M.wheel.lineTo(sx + Math.cos(a) * wr, wy + Math.sin(a) * wr); }
  M.wheelAt = [sx, wy, wr];
  M.rope.moveTo(sx + wr, wy); M.rope.lineTo(sx + wr, base - 2);   // down the shaft
  M.rope.moveTo(sx - wr * 0.7, wy - wr * 0.7); M.rope.lineTo(sx - 126, base - 34);   // over to the winding house
  ccvPath(M.woodDk, [sx + wr - 9, base - 74, sx + wr + 9, base - 74, sx + wr + 9, base - 50, sx + wr - 9, base - 50]);   // the cage
  M.wood.rect(sx + wr - 10, base - 76, 20, 3); M.wood.rect(sx + wr - 10, base - 52, 20, 3);
  M.midDk.rect(sx - 30, base - 3, 60, 6);   // the shaft's mouth
  M.wood.rect(sx - 34, base - 6, 68, 3);
  ccvPath(M.wood, [sx - 156, base, sx - 156, base - 34, sx - 134, base - 50, sx - 110, base - 34, sx - 110, base]);   // the winding house
  ccvPath(M.woodDk, [sx - 160, base - 32, sx - 134, base - 52, sx - 106, base - 32, sx - 106, base - 28, sx - 134, base - 47, sx - 160, base - 28]);
  M.woodDk.rect(sx - 124, base - 22, 4, 22);
  M.win = [sx - 150, base - 26, 11, 9];
  M.lampAt = [legR(base - 84) - 2, base - 96];
  return M;
}
function ccvMidLayer(c, bg, camX, t, n) {
  const M = bg.mid, P = CCV_PAL, off = Math.round(camX * CCV_MID), [fx, fy, ly, fw] = CCV_FALL, [la, lb] = CCV_LAKE;
  c.save(); c.translate(-off, 0);
  c.fillStyle = P.midDk; c.fill(M.midDk); c.strokeStyle = P.mid; c.lineWidth = 1.4; c.stroke(M.midLn);
  c.fillStyle = P.lake; c.fill(M.lake);
  c.fillStyle = P.mid; c.fill(M.mid); c.fillStyle = P.midLt; c.fill(M.midLt);
  c.strokeStyle = P.rope; c.lineWidth = 1.2; c.stroke(M.rope);
  c.fillStyle = P.wood; c.fill(M.wood); c.fillStyle = P.woodDk; c.fill(M.woodDk);
  c.strokeStyle = P.woodDk; c.lineWidth = 2.4; c.save(); c.translate(M.wheelAt[0], M.wheelAt[1]); c.rotate(t * 0.4); c.translate(-M.wheelAt[0], -M.wheelAt[1]); c.stroke(M.wheel); c.restore();
  c.fillStyle = P.wood; circle(c, M.wheelAt[0], M.wheelAt[1], 3.4);
  c.fillStyle = '#ffc46a'; c.globalAlpha = 0.55 + 0.35 * n; c.fillRect(M.win[0], M.win[1], M.win[2], M.win[3]); c.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { c.fillStyle = CCV_CRY[i][1]; c.fill(M.cry[i][1]); c.fillStyle = CCV_CRY[i][0]; c.fill(M.cry[i][0]); }
  // The waterfall: the falling water (a pale band, darker at its edges), streaks rushing down it, spray where it lands.
  c.fillStyle = P.water; c.globalAlpha = 0.5; c.fill(M.fall); c.globalAlpha = 0.45; c.fillStyle = '#e4f4ff'; c.fill(M.fallCore); c.globalAlpha = 1;
  c.strokeStyle = '#eef8ff'; c.lineWidth = 1.5; c.setLineDash([18, 10, 6, 12]); c.globalAlpha = 0.7;
  for (let i = 0; i < 6; i++) { const u = i / 5 - 0.5; c.lineDashOffset = -t * (170 + i * 19) - hash(i + 4) * 40; c.beginPath(); c.moveTo(fx + u * fw * 0.8, fy + 3); c.quadraticCurveTo(fx + u * fw * 0.9, ly - 120, fx + u * fw * 1.5, ly); c.stroke(); }
  c.setLineDash([]); c.lineDashOffset = 0;
  c.fillStyle = '#f4fbff'; c.globalAlpha = 0.6; c.beginPath();   // white water where it pours over the lip, and where it lands
  c.moveTo(fx - fw * 0.55, fy + 1); for (let i = 0; i <= 6; i++) { const x = fx - fw * 0.55 + fw * 1.1 * i / 6; c.lineTo(x, fy + 4 + (i % 2 ? 2.5 : 0) + Math.sin(t * 6 + i * 1.7) * 1.2); }
  c.lineTo(fx + fw * 0.55, fy + 1); c.closePath();
  c.moveTo(fx + fw * 1.1, ly + 1); c.ellipse(fx, ly + 1, fw * 1.1, 3.2, 0, 0, Math.PI * 2);
  c.fill(); c.globalAlpha = 1;
  c.strokeStyle = '#d4ecff'; c.lineWidth = 1;   // rings of ripples spreading across the lake
  for (let i = 0; i < 3; i++) { const k = ccvWrap(t * 0.45 + i / 3, 1); c.globalAlpha = 0.5 * (1 - k); c.beginPath(); c.ellipse(fx, ly + 3, fw * (1.2 + 4 * k), 2 + 3 * k, 0, 0, Math.PI * 2); c.stroke(); }
  c.globalAlpha = 1;
  // The lake: ripples shimmering across it, the crystals' light reflected.
  c.strokeStyle = P.lakeLt; c.lineWidth = 1.2; c.setLineDash([22, 30, 8, 26]); c.lineDashOffset = -Math.sin(t * 0.6) * 30; c.globalAlpha = 0.5; c.beginPath();
  for (let i = 0; i < 4; i++) { const y = ly + 3 + i * 4.2; c.moveTo(la + 10 + i * 9, y); c.lineTo(lb - 10 - i * 7, y); }
  c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
  c.globalAlpha = 1;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [x, y, s, col, ph] of M.glows) {
    const p = 0.7 + 0.3 * Math.sin(t * 1.3 + ph);
    ccvGlow(c, x, y, s * 2.4, s * 2, (0.3 + 0.3 * n) * p, CCV_CRY[col][2]);
    if (y > ly - 40 && x > la && x < lb) { c.fillStyle = CCV_CRY[col][0]; for (let k = 0; k < 3; k++) { c.globalAlpha = (0.35 - k * 0.1) * p; c.fillRect(x - s * 0.3 + Math.sin(t * 2 + k + ph) * 2, ly + 2 + k * 5, s * 0.6, 2); } c.globalAlpha = 1; }   // its reflection
  }
  const fl = 0.85 + 0.15 * Math.sin(t * 2.1) * Math.sin(t * 3.7);
  ccvGlow(c, fx, ly, fw * 2.2, 12, 0.35 * fl, '200,230,255');   // the spray
  ccvGlow(c, M.lampAt[0], M.lampAt[1], 26, 22, 0.55 * fl, '255,190,110');   // the headframe's lamp
  ccvGlow(c, M.win[0] + M.win[2] / 2, M.win[1] + M.win[3] / 2, 22, 16, (0.3 + 0.3 * n) * fl, '255,190,110');   // the winding house's window
  c.restore();
  c.fillStyle = '#e8f6ff'; c.globalAlpha = 0.3; c.beginPath();   // spray puffs
  for (let i = 0; i < 6; i++) { const k = ccvWrap(t * 0.8 + i / 6, 1), x = fx + (i - 2.5) * fw * 0.32 * (1 + k), y = ly - 2 - k * 14, s = 3 + k * 5; c.moveTo(x + s, y); c.arc(x, y, s, 0, Math.PI * 2); }
  c.fill(); c.globalAlpha = 1;
  fillRR(c, M.lampAt[0] - 3, M.lampAt[1] - 4, 6, 8, 1.5, '#ffd27a');
  c.restore();
}

// ---- The pillars (near x; parallax CCV_NEAR): stalactites grown into stalagmites, crystals at their feet, mushrooms ----
function ccvNearData(r, span) {
  const N = {}, g = GROUND;
  for (const k of ['near', 'nearLt', 'nearDk', 'rim', 'rubble']) N[k] = new Path2D();
  N.cry = ccvCryPaths(); N.glows = []; N.shrooms = []; N.caps = CCV_SHROOM.map(() => [new Path2D(), new Path2D()]); N.stems = new Path2D();
  const shroom = (x, y, s, col) => {   // a little glowing mushroom (stem, cap and its underside)
    N.stems.rect(x - s * 0.12, y - s * 0.8, s * 0.24, s * 0.8);
    const [C, U] = N.caps[col];
    C.moveTo(x - s * 0.55, y - s * 0.75); C.quadraticCurveTo(x - s * 0.5, y - s * 1.35, x, y - s * 1.4); C.quadraticCurveTo(x + s * 0.5, y - s * 1.35, x + s * 0.55, y - s * 0.75); C.closePath();
    U.rect(x - s * 0.5, y - s * 0.8, s, s * 0.12);
  };
  let i = 0;
  for (let x = 110 + r() * 60; x < span; x += 380 + r() * 220, i++) {
    const w = 46 + r() * 44, waist = 10 + r() * 16, wy = 190 + r() * 120, gap = i % 3 === 1, P = N.near;
    // The column: wide where it hangs from the roof (off the top) and where it stands on the floor, thin in the middle.
    const L0 = x - w * 0.5, R0 = x + w * 0.5, L1 = x - w * 0.62, R1 = x + w * 0.66;
    if (gap) {   // not joined yet: a stalactite from above and a stalagmite from below, a drip between
      const ty = 140 + r() * 50, by = g - 96 - r() * 40;
      P.moveTo(L0, -20); P.quadraticCurveTo(x - waist * 0.4, ty - 60, x, ty); P.quadraticCurveTo(x + waist * 0.4, ty - 60, R0, -20); P.closePath();
      P.moveTo(L1, g + 10); P.quadraticCurveTo(x - waist * 0.5, by + 70, x + 1, by); P.quadraticCurveTo(x + waist * 0.5, by + 70, R1, g + 10); P.closePath();
      N.rim.moveTo(x + 1, by); N.rim.quadraticCurveTo(x + waist * 0.5, by + 70, R1, g + 10); N.rim.lineTo(R1 - 12, g + 10); N.rim.quadraticCurveTo(x + waist * 0.15, by + 76, x + 1, by); N.rim.closePath();
      N.nearDk.moveTo(L0, -20); N.nearDk.quadraticCurveTo(x - waist * 0.4, ty - 60, x, ty); N.nearDk.quadraticCurveTo(x - 4, ty - 80, L0 + w * 0.22, -20); N.nearDk.closePath();
      N.drip = N.drip || []; N.drip.push([x, ty, by]);
    } else {
      P.moveTo(L0, -20); P.quadraticCurveTo(x - waist * 0.5, wy - 40, x - waist * 0.5, wy); P.quadraticCurveTo(x - waist * 0.5, wy + 60, L1, g + 10);
      P.lineTo(R1, g + 10); P.quadraticCurveTo(x + waist * 0.5, wy + 60, x + waist * 0.5, wy); P.quadraticCurveTo(x + waist * 0.5, wy - 40, R0, -20); P.closePath();
      N.nearDk.moveTo(L0, -20); N.nearDk.quadraticCurveTo(x - waist * 0.5, wy - 40, x - waist * 0.5, wy); N.nearDk.quadraticCurveTo(x - waist * 0.5, wy + 60, L1, g + 10);
      N.nearDk.lineTo(L1 + w * 0.26, g + 10); N.nearDk.quadraticCurveTo(x - waist * 0.1, wy + 60, x - waist * 0.1, wy); N.nearDk.quadraticCurveTo(x - waist * 0.1, wy - 40, L0 + w * 0.2, -20); N.nearDk.closePath();
      N.rim.moveTo(R0, -20); N.rim.quadraticCurveTo(x + waist * 0.5, wy - 40, x + waist * 0.5, wy); N.rim.quadraticCurveTo(x + waist * 0.5, wy + 60, R1, g + 10);
      N.rim.lineTo(R1 - w * 0.22, g + 10); N.rim.quadraticCurveTo(x + waist * 0.1, wy + 60, x + waist * 0.1, wy); N.rim.quadraticCurveTo(x + waist * 0.1, wy - 40, R0 - w * 0.2, -20); N.rim.closePath();
      for (let k = 0; k < 4; k++) {   // flowstone rings round it
        const y = wy - 70 + k * 46 + r() * 10, hw = (y < wy ? lerp(waist * 0.5, w * 0.5, (wy - y) / (wy + 20)) : lerp(waist * 0.5, w * 0.64, (y - wy) / (g - wy))) + 1;
        N.nearLt.moveTo(x - hw, y); N.nearLt.quadraticCurveTo(x, y + 6, x + hw, y); N.nearLt.quadraticCurveTo(x, y + 3, x - hw, y); N.nearLt.closePath();
      }
    }
    // A ledge on its side with mushrooms; crystals at its foot.
    const ly = 300 + r() * 90, side = r() < 0.5 ? -1 : 1, lx = x + side * (waist * 0.5 + 6);
    if (!gap) {
      ccvPath(N.nearLt, [lx - 16, ly, lx + 16, ly, lx + 10, ly + 5, lx - 12, ly + 5]);
      const col = (r() * 3) | 0;
      for (let k = 0; k < 3; k++) shroom(lx - 9 + k * 8 + r() * 3, ly + 0.5, 5 + r() * 4, col);
      N.shrooms.push([lx, ly - 6, col]);
    }
    const col = i % 3, fx = x + (r() - 0.5) * w * 0.6, s = 22 + r() * 22;
    ccvCluster(N.cry[col][0], N.cry[col][1], r, fx, g - 22, s, 4);
    N.glows.push([fx, g - 22 - s * 0.45, s, col, r() * 6]);
  }
  // Rubble along the bottom of this layer.
  N.rubble.moveTo(-20, g + 10);
  for (let x = -20; x < span + 20; x += 8 + r() * 14) N.rubble.lineTo(x, g - 18 - r() * 12 - (hash(x * 0.01) < 0.2 ? 10 : 0));
  N.rubble.lineTo(span + 20, g + 10); N.rubble.closePath();
  return N;
}
function ccvNearLayer(c, bg, camX, t, n) {
  const N = bg.near, P = CCV_PAL, off = Math.round(camX * CCV_NEAR);
  c.save(); c.translate(-off, 0);
  c.fillStyle = P.rubble; c.fill(N.rubble);
  c.fillStyle = P.near; c.fill(N.near); c.fillStyle = P.nearDk; c.fill(N.nearDk); c.fillStyle = P.nearLt; c.fill(N.nearLt);
  c.fillStyle = P.rim; c.globalAlpha = 0.22; c.fill(N.rim); c.globalAlpha = 1;
  for (let i = 0; i < 3; i++) { c.fillStyle = CCV_CRY[i][1]; c.fill(N.cry[i][1]); c.fillStyle = CCV_CRY[i][0]; c.fill(N.cry[i][0]); }
  c.fillStyle = '#cfd6e6'; c.fill(N.stems);
  for (let i = 0; i < 3; i++) { c.fillStyle = CCV_SHROOM[i][0]; c.fill(N.caps[i][0]); c.fillStyle = CCV_SHROOM[i][1]; c.fill(N.caps[i][1]); }
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [x, y, s, col, ph] of N.glows) {
    if (x - off < -120 || x - off > W + 120) continue;
    ccvGlow(c, x, y, s * 2.6, s * 2.1, (0.32 + 0.3 * n) * (0.75 + 0.25 * Math.sin(t * 1.1 + ph)), CCV_CRY[col][2]);
  }
  for (const [x, y, col] of N.shrooms) if (x - off > -80 && x - off < W + 80) ccvGlow(c, x, y, 30, 20, 0.3 + 0.3 * n, CCV_SHROOM[col][2]);
  c.restore();
  if (N.drip) {   // drips falling between the stalactite and the stalagmite that hasn't reached it yet
    c.fillStyle = '#bfe8ff';
    for (const [x, ty, by] of N.drip) { const k = ccvWrap(t * 0.55, 1), y = ty + (by - ty) * k * k; c.globalAlpha = 0.8; c.fillRect(x - 1, y, 2, 4); c.globalAlpha = 1; }
  }
  c.restore();
}

// ---- Close by (world space) -------------------------------------------------------------------------------------------
// The cave ROOF: rock from above the top of the screen (in every view) down to its underside at CAVE_CEIL (small bumps
// only: the Ceiling Crawlers crawl along it), layers and cracks in the rock, the underside's lip catching the light from
// below, little crystals stuck in it, and stalactites hanging from it (only outside the fort, x 420 to 1320). Made once
// into Path2Ds in chunks CCV_CHUNK wide, and only the chunks on screen are drawn; the dark rock high up is one plain
// rectangle (a gradient: darker further up).
const CCV_CHUNK = 320;
function ccvRoofData(r, L) {
  const C = ccvCeil(), x0 = -CCV_CHUNK, x1 = L.worldW + CCV_CHUNK, top = -470, nC = Math.ceil((x1 - x0) / CCV_CHUNK);   // (the HUGE view's top is about y -280)
  const R = { chunks: [], drips: [], glints: [], veins: [], top: C - 46 };
  for (let i = 0; i < nC; i++) {
    const k = { x0: x0 + i * CCV_CHUNK, x1: x0 + (i + 1) * CCV_CHUNK, cry: ccvCryPaths() };
    k.min = k.x0 - 8; k.max = k.x1 + 8;
    for (const key of ['body', 'band', 'lip', 'hi', 'lines', 'blocks', 'chips', 'tites', 'titesLt']) k[key] = new Path2D();
    R.chunks.push(k);
  }
  const at = (xa, xb = xa) => { const k = R.chunks[clamp(Math.floor((xa - x0) / CCV_CHUNK), 0, nC - 1)]; k.min = Math.min(k.min, xa, xb); k.max = Math.max(k.max, xa, xb); return k; };   // the chunk something from xa to xb goes into
  const s1 = r() * 9, s2 = r() * 9, U = [];
  for (let x = x0; x <= x1; x += 6) U.push(x, C - 1.6 + 1.8 * Math.sin(x * 0.045 + s1) + 1.4 * Math.sin(x * 0.11 + s2) + (hash(Math.floor(x / 54) * 1.7) < 0.25 ? -2.2 : 0));
  const uAt = x => { const i = Math.max(0, Math.min(U.length / 2 - 1, Math.round((x - x0) / 6))); return U[i * 2 + 1]; };
  R.uAt = uAt;
  // The strips along the underside, chunk by chunk (each one a sample wider on both sides, so they meet without a seam).
  const band = x => 22 + 9 * Math.sin(x * 0.013 + s2) + 5 * Math.sin(x * 0.047 + s1), lip = x => 7 + 2.5 * Math.sin(x * 0.03 + s1);
  for (const k of R.chunks) {
    const ia = Math.max(0, Math.round((k.x0 - x0) / 6) - 1) * 2, ib = Math.min(U.length / 2 - 1, Math.round((k.x1 - x0) / 6) + 1) * 2;
    const along = (P, th, dy1) => {   // from th(x) above the underside down to dy1 above it
      P.moveTo(U[ia], U[ia + 1] - th(U[ia])); for (let i = ia + 2; i <= ib; i += 2) P.lineTo(U[i], U[i + 1] - th(U[i]));
      for (let i = ib; i >= ia; i -= 2) P.lineTo(U[i], U[i + 1] - dy1);
      P.closePath();
    };
    k.body.moveTo(U[ia], R.top - 1); k.body.lineTo(U[ib], R.top - 1); for (let i = ib; i >= ia; i -= 2) k.body.lineTo(U[i], U[i + 1]); k.body.closePath();
    along(k.band, band, 0); along(k.lip, lip, 0); along(k.hi, () => 2.6, 0);
  }
  // Layers in the rock (each: a long wavy crack along its top, lighter slabs of rock under it), chips of lighter rock,
  // short cracks running up from the lip.
  for (let y = C - 40; y > top; y -= 34 + r() * 30) {
    const p = r() * 9, a = 3 + r() * 6, ly = x => y + a * Math.sin(x * 0.01 + p);
    for (let x = x0 + r() * 100; x < x1;) {
      const len = 100 + r() * 200, k = at(x, x + len);
      k.lines.moveTo(x, ly(x));
      for (let j = 12; j <= len; j += 12) k.lines.lineTo(x + j, ly(x + j) + (r() - 0.5) * 1.5);
      if (r() < 0.7) {
        const th = 8 + r() * 14, b0 = x + 6 + r() * 20, b1 = x + len - 6 - r() * 20;
        k.blocks.moveTo(b0, ly(b0) + 2);
        for (let bx = b0; bx <= b1; bx += 12) k.blocks.lineTo(bx, ly(bx) + 2);
        k.blocks.lineTo(b1, ly(b1) + 2);
        for (let bx = b1; bx >= b0; bx -= 16) k.blocks.lineTo(bx, ly(bx) + th * (0.5 + 0.5 * hash(bx * 0.37)));
        k.blocks.closePath();
      }
      x += len + 30 + r() * 120;
    }
  }
  for (let i = 0; i < L.worldW / 40; i++) {
    const x = x0 + r() * (x1 - x0), y = C - 30 - r() * (C - 30 - top), w = 8 + r() * 16, h = 4 + r() * 6;
    ccvPath(at(x - w, x + w).chips, [x - w, y + h * 0.4, x - w * 0.4, y - h, x + w * 0.6, y - h * 0.7, x + w, y + h * 0.5, x, y + h]);
  }
  for (let x = x0 + r() * 40; x < x1; x += 40 + r() * 70) { const y = C - 6, k = at(x - 8, x + 8); k.lines.moveTo(x, y); k.lines.lineTo(x + (r() - 0.5) * 8, y - 10 - r() * 14); k.lines.lineTo(x + (r() - 0.5) * 14, y - 20 - r() * 20); }
  // Crystal veins in the rock.
  for (let x = x0 + 200 + r() * 200; x < x1; x += 380 + r() * 420) {
    const col = (r() * 3) | 0, pts = [x, C - 40 - r() * 200];
    let a = (r() - 0.5) * 1.2 + (r() < 0.5 ? Math.PI : 0);
    for (let k = 0; k < 5; k++) { a += (r() - 0.5) * 0.9; pts.push(pts[pts.length - 2] + Math.cos(a) * (10 + r() * 14), pts[pts.length - 1] + Math.sin(a) * 8); }
    R.veins.push([pts, col]);
  }
  // Little crystals stuck in the underside, pointing down (a few over the fort too: they're small), a glint on each.
  for (const [x, s, col] of [[260, 9, 0], [520, 7, 2], [890, 8, 1], [1270, 10, 0], [1480, 12, 2], [1750, 9, 1], [2010, 13, 0], [2250, 8, 2], [2520, 11, 1]]) {
    const y = uAt(x) - 1, k = at(x - s, x + s);
    for (let j = 0; j < 3; j++) { const u = j - 1, len = s * (1 - Math.abs(u) * 0.35); ccvShard(k.cry[col][0], k.cry[col][1], x + u * s * 0.35, y - 1, Math.PI + u * 0.5, len, Math.max(2.4, len * 0.32)); }
    R.glints.push([x, y + s * 0.5, s, col]);
  }
  // Stalactites: only outside the fort (420 to 1320) and not right over the keep's towers.
  for (let x = x0 + 40; x < x1 - 20; x += 26 + r() * 60) {
    if (x > 380 && x < 1340) continue;
    const len = 14 + r() * 56 + (r() < 0.2 ? 30 : 0), w = 9 + len * 0.22 + r() * 6, y = uAt(x) - 3, k = at(x - w / 2, x + w / 2);
    ccvPath(k.tites, [x - w / 2, y, x - w * 0.28, y + len * 0.45, x - 1.2, y + len, x + 1.2, y + len, x + w * 0.3, y + len * 0.42, x + w / 2, y]);
    ccvPath(k.titesLt, [x + w * 0.1, y + 2, x + w * 0.42, y + 2, x + w * 0.26, y + len * 0.42, x + 1.2, y + len - 1]);
    if (len > 30) R.drips.push([x, y + len]);
  }
  return R;
}
// The rock high up, darker further up: plain bands of colour (a gradient over that much of the screen is slow to fill).
const CCV_ROOFBANDS = [[0, '#2a2739'], [60, '#272436'], [110, '#252233'], [160, '#221f30'], [215, '#1f1c2c'], [270, '#1c1928'], [330, '#191624'], [390, '#151320'], [460, '#12101b'], [540, '#0e0c16']];
function ccvRoof(c, bg, x0, x1, t, n) {
  const R = bg.roof, K = R.chunks.filter(k => k.min < x1 && k.max > x0), top = Math.min(VY0, 0) - 40;
  for (let i = 0; i < CCV_ROOFBANDS.length; i++) {
    const [d, col] = CCV_ROOFBANDS[i], yb = R.top + 6 - d, ya = i + 1 < CCV_ROOFBANDS.length ? R.top + 6 - CCV_ROOFBANDS[i + 1][0] : top;
    if (yb <= top) break;
    c.fillStyle = col; c.fillRect(x0, Math.max(top, ya), x1 - x0, yb - Math.max(top, ya) + (i ? 0.5 : 0));
  }
  c.fillStyle = CCV_ROOFBANDS[0][1];
  for (const k of K) c.fill(k.body);
  c.fillStyle = '#3a3552'; c.globalAlpha = 0.22; for (const k of K) c.fill(k.blocks); c.globalAlpha = 1;
  c.fillStyle = '#2f2b42'; for (const k of K) c.fill(k.chips);
  c.strokeStyle = '#1c1a28'; c.lineWidth = 1.6; for (const k of K) c.stroke(k.lines);
  c.lineJoin = 'round'; c.lineCap = 'round';
  for (const [pts, col] of R.veins) {
    if (pts[0] < x0 - 120 || pts[0] > x1 + 120) continue;
    c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.strokeStyle = '#141220'; c.lineWidth = 2.6; c.stroke();
    c.strokeStyle = CCV_CRY[col][0]; c.globalAlpha = 0.45 + 0.3 * n; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1;
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
  c.fillStyle = '#322e47'; for (const k of K) c.fill(k.band);
  c.fillStyle = '#433e5c'; for (const k of K) c.fill(k.lip);
  c.fillStyle = '#5c5679'; for (const k of K) c.fill(k.hi);
  c.fillStyle = '#2e2a40'; for (const k of K) c.fill(k.tites);
  c.fillStyle = '#433e5c'; for (const k of K) c.fill(k.titesLt);
  for (const k of K) for (let i = 0; i < 3; i++) { c.fillStyle = CCV_CRY[i][1]; c.fill(k.cry[i][1]); c.fillStyle = CCV_CRY[i][0]; c.fill(k.cry[i][0]); }
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const [x, y, s, col] of R.glints) if (x > x0 - 60 && x < x1 + 60) ccvGlow(c, x, y, s * 2.6, s * 2, (0.3 + 0.35 * n) * (0.8 + 0.2 * Math.sin(t * 1.7 + x)), CCV_CRY[col][2]);
  for (const [pts, col] of R.veins) if (pts[0] > x0 - 120 && pts[0] < x1 + 120) ccvGlow(c, pts[4], pts[5], 46, 20, (0.12 + 0.16 * n) * (0.7 + 0.3 * Math.sin(t * 0.8 + pts[0])), CCV_CRY[col][2]);
  c.restore();
}
// The fort's plank floor seen from a little above: boards running along it, the mine-cart rails on their sleepers, the
// front beam with its bolts, timber props under it in the rock.
function ccvDeck(c, a, b, bot) {
  const g = GROUND;
  c.fillStyle = '#6e4b2f'; c.fillRect(a, g - 14, b - a, 14);
  c.fillStyle = '#7d5735'; c.fillRect(a, g - 14, b - a, 4.6); c.fillStyle = '#76522f'; c.fillRect(a, g - 9.4, b - a, 4.6);
  c.fillStyle = '#4a321e'; c.fillRect(a, g - 9.6, b - a, 0.8); c.fillRect(a, g - 5, b - a, 0.8);   // the seams between the boards
  c.beginPath();   // the boards' ends, staggered
  for (let sx = Math.floor(a / 90) * 90; sx < b; sx += 90) { c.rect(sx, g - 14, 1, 4.6); c.rect(sx + 34, g - 9.4, 1, 4.6); c.rect(sx + 66, g - 4.8, 1, 4.8); }
  c.fill();
  c.fillStyle = '#3e2a1a'; c.beginPath(); for (let sx = Math.floor(a / 22) * 22; sx < b; sx += 22) c.rect(sx, g - 12.6, 6, 11.4); c.fill();   // the sleepers
  c.fillStyle = '#5a3c24'; c.beginPath(); for (let sx = Math.floor(a / 22) * 22; sx < b; sx += 22) c.rect(sx, g - 12.6, 6, 1.4); c.fill();
  for (const y of [g - 11.2, g - 4.2]) { c.fillStyle = '#4a4e58'; c.fillRect(a, y, b - a, 2.4); c.fillStyle = '#a8b0bc'; c.fillRect(a, y, b - a, 0.8); }   // the rails
  c.fillStyle = '#4e331e'; c.fillRect(a, g, b - a, 10);   // the front beam
  c.fillStyle = '#7a5434'; c.fillRect(a, g, b - a, 1.6);
  c.fillStyle = '#2e1e12'; c.beginPath(); for (let sx = Math.floor(a / 120) * 120; sx < b; sx += 120) { c.rect(sx, g, 1.4, 10); c.moveTo(sx + 9, g + 5); c.arc(sx + 7.6, g + 5, 1.4, 0, Math.PI * 2); c.moveTo(sx + 112, g + 5); c.arc(sx + 110.6, g + 5, 1.4, 0, Math.PI * 2); } c.fill();
  ccvUnder(c, a, b, bot, g + 10, true);
}
// Out on the field: the rough rock floor (slabs with cracks, pebbles), its uneven front edge.
function ccvFloor(c, a, b, bot) {
  const g = GROUND;
  c.fillStyle = '#3a364b'; c.fillRect(a, g - 14, b - a, 14);
  c.fillStyle = '#4a4662'; c.beginPath();   // slabs
  for (let sx = Math.floor(a / 46) * 46; sx < b; sx += 46) { const h = hash(sx * 0.31); if (h < 0.3) continue; const x = sx + h * 12, w = 18 + h * 22; c.moveTo(x, g - 13); c.lineTo(x + w, g - 13.5); c.lineTo(x + w - 4, g - 6 - h * 4); c.lineTo(x + 3, g - 7); c.closePath(); }
  c.fill();
  c.fillStyle = '#56526f'; c.beginPath();   // their lit top edges
  for (let sx = Math.floor(a / 46) * 46; sx < b; sx += 46) { const h = hash(sx * 0.31); if (h < 0.3) continue; const x = sx + h * 12, w = 18 + h * 22; c.rect(x + 1, g - 13.4, w - 2, 1.2); }
  c.fill();
  c.strokeStyle = '#28253a'; c.lineWidth = 1; c.beginPath();   // cracks
  for (let sx = Math.floor(a / 67) * 67; sx < b; sx += 67) { const h = hash(sx * 0.53); if (h < 0.4) continue; const x = sx + h * 30; c.moveTo(x, g - 13); c.lineTo(x + 5, g - 8); c.lineTo(x + 2, g - 4); c.lineTo(x + 9, g); }
  c.stroke();
  c.fillStyle = '#5a5672'; c.beginPath(); for (let sx = Math.floor(a / 13) * 13; sx < b; sx += 13) { const h = hash(sx * 0.77); if (h < 0.45) continue; c.rect(sx + h * 7, g - 3 - h * 9, 2 + h * 1.6, 1.4 + h); } c.fill();   // pebbles
  c.fillStyle = '#2c293c'; c.beginPath(); c.moveTo(a, g + 12);   // the front edge
  for (let sx = Math.floor(a / 16) * 16; sx <= b + 16; sx += 16) c.lineTo(sx, g + 1 + hash(sx * 0.91) * 5);
  c.lineTo(b + 16, g + 12); c.closePath(); c.fill();
  c.fillStyle = '#4c4864'; c.fillRect(a, g - 0.5, b - a, 1.2);
  ccvUnder(c, a, b, bot, g + 6, false);
}
function ccvUnder(c, a, b, bot, y0, props) {   // the rock under the floor: stones, crystal flecks (and timber props under the planks)
  c.fillStyle = '#1d1b28'; c.fillRect(a, y0, b - a, bot - y0);
  c.fillStyle = '#272436'; c.beginPath();
  for (let sx = Math.floor(a / 37) * 37; sx < b; sx += 37) { const k = hash(sx * 0.67); if (k < 0.35) continue; const py = y0 + 12 + hash(sx * 2.3) * 60; c.moveTo(sx + 6 + k * 4, py); c.ellipse(sx + k * 12, py, 5 + k * 6, 2.6 + k * 1.8, 0, 0, Math.PI * 2); }
  c.fill();
  c.fillStyle = '#5ab8d8'; c.globalAlpha = 0.5; c.beginPath();
  for (let sx = Math.floor(a / 29) * 29; sx < b; sx += 29) { const k = hash(sx * 1.37); if (k < 0.7) continue; c.rect(sx + k * 10, y0 + 8 + hash(sx * 3.1) * 50, 1.6, 1.6); }
  c.fill(); c.globalAlpha = 1;
  if (props) { c.fillStyle = '#3a2716'; c.beginPath(); for (let sx = Math.floor(a / 120) * 120 + 60; sx < b; sx += 120) c.rect(sx - 3, y0, 6, 30); c.fill(); }
}
// A puddle on the rock floor (x = its middle, w wide): dark water, the crystals' light shimmering on it.
function ccvPuddle(c, x, w, t, n) {
  const g = GROUND;
  c.fillStyle = '#1a2c40'; c.beginPath(); c.ellipse(x, g - 7, w / 2, 3.6, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#2a4a66'; c.beginPath(); c.ellipse(x - w * 0.06, g - 7.6, w * 0.4, 2.2, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#9ae4ff'; c.globalAlpha = 0.45 + 0.25 * Math.sin(t * 1.6 + x); c.fillRect(x - w * 0.25 + Math.sin(t * 0.9 + x) * w * 0.08, g - 8.4, w * 0.3, 1.1); c.globalAlpha = 1;
}
// A little crystal cluster on the floor (x, size s, colour col): three or four shards. (Stamped.)
function ccvShardsArt(c, x, s, col) {
  const g = GROUND - 4, r = seeded(x * 7 + s), Lp = new Path2D(), Dp = new Path2D();
  ccvCluster(Lp, Dp, r, x, g, s, s > 10 ? 4 : 3);
  c.fillStyle = '#2c2940'; c.beginPath(); c.ellipse(x, g + 1, s * 0.7, 3, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = CCV_CRY[col][1]; c.fill(Dp); c.fillStyle = CCV_CRY[col][0]; c.fill(Lp);
  c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(x - s * 0.08, g - s * 0.85, 1, s * 0.4);
}
// A few glowing mushrooms on the floor (x, how many, colour). (Stamped.)
function ccvShroomsArt(c, x, k, col) {
  const g = GROUND - 5, [cap, und] = CCV_SHROOM[col];
  for (let i = 0; i < k; i++) {
    const s = 6 + hash(x + i * 3.1) * 7, px = x + (i - (k - 1) / 2) * 9 + hash(x * 2 + i) * 4, lean = (hash(x + i) - 0.5) * 0.4;
    c.save(); c.translate(px, g); c.rotate(lean);
    c.fillStyle = '#d8dce8'; c.fillRect(-s * 0.13, -s * 0.9, s * 0.26, s * 0.9);
    c.fillStyle = cap; c.beginPath(); c.moveTo(-s * 0.6, -s * 0.85); c.quadraticCurveTo(-s * 0.55, -s * 1.5, 0, -s * 1.55); c.quadraticCurveTo(s * 0.55, -s * 1.5, s * 0.6, -s * 0.85); c.closePath(); c.fill();
    c.fillStyle = und; c.fillRect(-s * 0.55, -s * 0.9, s * 1.1, s * 0.12);
    c.fillStyle = 'rgba(255,255,255,0.75)'; circle(c, -s * 0.2, -s * 1.25, s * 0.1); circle(c, s * 0.18, -s * 1.15, s * 0.08);
    c.restore();
  }
}
// A stalagmite on the field (x, h tall): a lumpy cone, its lit side, rings.
function ccvMiteArt(c, x, h) {
  const g = GROUND - 6, w = 12 + h * 0.36;
  c.fillStyle = '#34304a'; c.beginPath(); c.moveTo(x - w, g + 4); c.quadraticCurveTo(x - w * 0.4, g - h * 0.4, x - 2, g - h); c.lineTo(x + 2, g - h); c.quadraticCurveTo(x + w * 0.45, g - h * 0.4, x + w, g + 4); c.closePath(); c.fill();
  c.fillStyle = '#48435f'; c.beginPath(); c.moveTo(x + 2, g - h); c.quadraticCurveTo(x + w * 0.45, g - h * 0.4, x + w, g + 4); c.lineTo(x + w * 0.45, g + 4); c.quadraticCurveTo(x + w * 0.2, g - h * 0.4, x + 1, g - h + 2); c.closePath(); c.fill();
  c.strokeStyle = '#2a263c'; c.lineWidth = 1.2; c.beginPath();
  for (let k = 1; k < 4; k++) { const y = g - h * k * 0.24, hw = w * (1 - k * 0.24) * 0.8; c.moveTo(x - hw, y); c.quadraticCurveTo(x, y + 3, x + hw, y); }
  c.stroke();
  c.fillStyle = '#5c5679'; c.fillRect(x - 1, g - h, 2.4, 2.4);
}
// A great rock column out on the field (x, w wide): from the floor up into the roof, thin in its middle, flowstone rings,
// its lit right side.
function ccvColumnArt(c, x, w) {
  const g = GROUND - 4, C = ccvCeil(), wy = lerp(C, g, 0.55), wa = w * 0.32;
  c.fillStyle = '#2e2a40'; c.beginPath();
  c.moveTo(x - w * 0.8, C - 4); c.quadraticCurveTo(x - wa, C + 60, x - wa, wy); c.quadraticCurveTo(x - wa, g - 60, x - w * 0.9, g + 6);
  c.lineTo(x + w * 0.9, g + 6); c.quadraticCurveTo(x + wa, g - 60, x + wa, wy); c.quadraticCurveTo(x + wa, C + 60, x + w * 0.8, C - 4); c.closePath(); c.fill();
  c.fillStyle = '#433e5c'; c.beginPath();
  c.moveTo(x + w * 0.8, C - 4); c.quadraticCurveTo(x + wa, C + 60, x + wa, wy); c.quadraticCurveTo(x + wa, g - 60, x + w * 0.9, g + 6);
  c.lineTo(x + w * 0.5, g + 6); c.quadraticCurveTo(x + wa * 0.35, g - 60, x + wa * 0.35, wy); c.quadraticCurveTo(x + wa * 0.35, C + 60, x + w * 0.4, C - 4); c.closePath(); c.fill();
  c.fillStyle = '#24213a'; c.beginPath();
  c.moveTo(x - w * 0.8, C - 4); c.quadraticCurveTo(x - wa, C + 60, x - wa, wy); c.quadraticCurveTo(x - wa, g - 60, x - w * 0.9, g + 6);
  c.lineTo(x - w * 0.55, g + 6); c.quadraticCurveTo(x - wa * 0.6, g - 60, x - wa * 0.6, wy); c.quadraticCurveTo(x - wa * 0.6, C + 60, x - w * 0.5, C - 4); c.closePath(); c.fill();
  c.strokeStyle = '#3c3854'; c.lineWidth = 2; c.beginPath();   // flowstone rings
  for (let k = 0; k < 9; k++) {
    const y = C + 30 + k * (g - C - 50) / 8, f = Math.abs(y - wy) / (wy - C), hw = wa + (w * 0.85 - wa) * f * f;
    c.moveTo(x - hw, y); c.quadraticCurveTo(x, y + 5, x + hw, y);
  }
  c.stroke();
}
// A plain wooden sign on a post (x, words): no pictures, no emblems.
function ccvSignArt(c, x, words) {
  const g = GROUND - 6, y = g - 58;
  c.fillStyle = '#4a3220'; c.fillRect(x - 2.5, y, 5, 58);
  fillRR(c, x - 32, y - 2, 64, 22, 2, '#2a1c10'); fillRR(c, x - 31, y - 1, 62, 20, 2, '#8a6440');
  c.fillStyle = '#7a5636'; c.fillRect(x - 31, y + 8.5, 62, 1);
  for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#2a2a2e' : '#e8b830'; c.fillRect(x - 31 + i * 7.75, y + 15, 7.75, 3.4); }
  text(c, words, x, y + 6.8, { size: 8, color: '#e8d8b0' });
  c.fillStyle = '#c8c0a8'; circle(c, x - 28, y + 2, 1); circle(c, x + 28, y + 2, 1);
}
// The mine shaft behind the keep (x = its middle): a timber frame round a dark opening the rails run into, the sign
// MINE SHAFT 3 on its lintel, an old mine cart parked by it (no markings).
function ccvShaftArt(c, x) {
  const g = GROUND - 6, w = 92, h = 116, l = x - w / 2, r = x + w / 2;
  c.fillStyle = '#0c0a12'; c.fillRect(l, g - h, w, h + 6);   // the dark inside
  c.fillStyle = '#16131e'; c.fillRect(l + 10, g - h + 22, w - 20, h - 22);
  c.fillStyle = 'rgba(255,190,110,0.12)'; c.beginPath(); c.arc(x, g - 30, 26, 0, Math.PI * 2); c.fill();   // a faint lamp far inside
  fillRR(c, x - 2, g - 34, 4, 5, 1, '#ffcf80');
  for (const px of [l, r - 12]) { c.fillStyle = '#5e4028'; c.fillRect(px, g - h, 12, h + 6); c.fillStyle = '#7a5636'; c.fillRect(px, g - h, 3, h + 6); c.fillStyle = '#3e2a1a'; c.fillRect(px + 10, g - h, 2, h + 6); }   // the posts
  c.fillStyle = '#5e4028'; c.fillRect(l - 10, g - h - 16, w + 20, 18); c.fillStyle = '#7a5636'; c.fillRect(l - 10, g - h - 16, w + 20, 3);   // the lintel
  c.fillStyle = '#3e2a1a'; c.fillRect(l - 10, g - h, w + 20, 2);
  poly(c, [l + 12, g - h + 2, l + 30, g - h + 2, l + 12, g - h + 20], '#4e341f'); poly(c, [r - 12, g - h + 2, r - 30, g - h + 2, r - 12, g - h + 20], '#4e341f');   // corner braces
  fillRR(c, x - 34, g - h - 34, 68, 18, 2, '#2a1c10'); fillRR(c, x - 33, g - h - 33, 66, 16, 2, '#c8a46a');
  text(c, 'MINE SHAFT 3', x, g - h - 25, { size: 7, color: '#3a2412' });
  c.fillStyle = '#6a5a4a'; circle(c, x - 29, g - h - 29, 1); circle(c, x + 29, g - h - 29, 1);
  c.fillStyle = '#4a3a2a'; c.fillRect(x - 30, g - h - 16, 1.4, 2); c.fillRect(x + 29, g - h - 16, 1.4, 2);
}
function ccvCartArt(c, x, tipped) {   // an old mine cart (x = its middle): a riveted iron tub, ore in it, two wheels. tipped: lying on its side, the ore spilled
  const g = GROUND - 7;
  if (tipped) {
    c.fillStyle = '#4a4454'; c.beginPath(); c.moveTo(x - 6, g + 4); c.quadraticCurveTo(x - 20, g - 12, x - 40, g + 4); c.closePath(); c.fill();   // the spilled ore
    c.fillStyle = '#5e5870'; circle(c, x - 28, g - 2, 4); circle(c, x - 16, g - 4, 3.4); circle(c, x - 42, g + 1, 3);
    c.fillStyle = '#8ad8ff'; poly(c, [x - 22, g - 4, x - 18, g - 13, x - 16, g - 4]); poly(c, [x - 34, g, x - 33, g - 7, x - 30, g - 1]);
    c.save(); c.translate(x + 8, g + 4); c.rotate(-1.25); c.translate(-x, -g);
  }
  poly(c, [x - 30, g - 34, x + 30, g - 34, x + 24, g - 8, x - 24, g - 8], '#5a5048');
  c.fillStyle = '#6e645a'; c.fillRect(x - 31, g - 36, 62, 4);
  c.fillStyle = '#463e38'; c.fillRect(x - 27, g - 22, 54, 2); c.fillRect(x - 1, g - 32, 2, 24);
  c.fillStyle = '#8a8070'; for (let i = -24; i <= 24; i += 8) { circle(c, x + i, g - 29, 0.9); circle(c, x + i * 0.9, g - 13, 0.9); }
  c.fillStyle = '#7a3a2a'; c.globalAlpha = 0.35; c.fillRect(x - 20, g - 20, 14, 8); c.fillRect(x + 10, g - 30, 8, 12); c.globalAlpha = 1;   // rust
  if (!tipped) {
    c.fillStyle = '#4a4454'; c.beginPath(); c.moveTo(x - 28, g - 35); c.quadraticCurveTo(x - 10, g - 50, x + 4, g - 44); c.quadraticCurveTo(x + 18, g - 50, x + 28, g - 35); c.closePath(); c.fill();   // ore heaped up
    c.fillStyle = '#5e5870'; circle(c, x - 12, g - 41, 4); circle(c, x + 10, g - 42, 3.6); circle(c, x - 1, g - 44, 3);
  }
  for (const wx of [x - 16, x + 16]) { circle(c, wx, g - 5, 6, '#2a2630'); circle(c, wx, g - 5, 2.4, '#7a7280'); }
  if (tipped) c.restore();
}
// A work light on a post (x = the post, dir = which way the lamp points): a timber pole, a cable, a lamp head.
function ccvPostArt(c, x, dir) {
  const g = GROUND - 6, top = g - 150;
  c.fillStyle = '#4a3220'; c.fillRect(x - 3, top, 6, 150); c.fillStyle = '#6a4a2e'; c.fillRect(x - 3, top, 2, 150);
  c.fillStyle = '#3a2818'; c.fillRect(x - 5, g - 8, 10, 8);
  c.strokeStyle = '#1a1a20'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 3, top + 6); c.quadraticCurveTo(x + 9, top + 70, x + 4, g - 10); c.stroke();
  c.save(); c.translate(x, top + 4); c.scale(dir, 1); c.rotate(0.45);
  c.fillStyle = '#2c2c34'; c.fillRect(-2, -2, 10, 4);
  poly(c, [6, -8, 20, -11, 20, 11, 6, 8], '#3a3a44'); c.fillStyle = '#fff2c8'; c.fillRect(19, -9, 2.6, 18);
  c.restore();
}
function ccvPostLight(c, x, dir, n, t) {   // its light: the lamp, a cone down onto the floor, a pool
  const top = GROUND - 152, lx = x + dir * 18, ly = top + 12, f = 0.95 + 0.05 * Math.sin(t * 17 + x);
  c.save(); c.globalCompositeOperation = 'lighter';
  c.fillStyle = '#ffe6b0'; c.globalAlpha = (0.06 + 0.06 * n) * f; c.beginPath(); c.moveTo(lx, ly - 6); c.lineTo(lx + dir * 170, GROUND); c.lineTo(lx - dir * 10, GROUND); c.closePath(); c.fill();
  ccvGlow(c, lx, ly, 34, 26, 0.7 * f, '255,226,170');
  ccvGlow(c, lx + dir * 80, GROUND - 6, 120, 16, (0.2 + 0.15 * n) * f, '255,210,150');
  c.restore();
}

THEMES.cave = {
  fog: [70, 96, 150, 0.14],
  bg(bg, L, r) {
    bg.farSpan = W + 40 + Math.ceil(CCV_FAR * L.worldW);
    bg.far = ccvFarData(r, bg.farSpan);
    bg.mid = ccvMidData(r, W + 80 + Math.ceil(CCV_MID * L.worldW));
    bg.near = ccvNearData(r, W + 120 + Math.ceil(CCV_NEAR * L.worldW));
    bg.roof = ccvRoofData(r, L);
    bg.motes = IS_TOUCH ? 22 : 40;
    const cry = L.crystals || [], clear = x => cry.every(cx => Math.abs(cx - x) > 70);   // (nothing right next to a giant crystal)
    bg.mites = CCV_MITES.filter(([x]) => clear(x)); bg.shards = CCV_SHARDS.filter(([x]) => clear(x)); bg.shrooms = CCV_SHROOMS.filter(([x]) => clear(x)); bg.columns = CCV_COLUMNS.filter(([x, w]) => cry.every(cx => Math.abs(cx - x) > w + 50));
  },
  backdrop(c, L, camX, bg) {
    const t = G.t, n = G.night || 0, F = bg.far;
    ccvGrads(c, n);
    ccvFar(c, L, bg, camX, n);   // the back wall, its crystal veins and the cave mouth (one picture)
    c.save(); c.globalCompositeOperation = 'lighter';   // the veins' crystals pulsing
    const fo = camX * CCV_FAR;
    for (const [x, y, s, col, ph] of F.nodes) ccvGlow(c, x - fo, y, s * 2.4, s * 2, (0.22 + 0.28 * n) * (0.6 + 0.4 * Math.sin(t * 0.9 + ph)), CCV_CRY[col][2]);
    c.restore();
    ccvMidLayer(c, bg, camX, t, n);
    ccvNearLayer(c, bg, camX, t, n);
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const g = GROUND, t = G.t, n = G.night || 0, bot = Math.max(H, VY1) + 20, C = ccvCeil(), R = bg.roof;
    // Out on the field (behind the zombies): the great columns, stalagmites, a sign.
    for (const [x, w] of bg.columns) if (vis(x, w)) ccvStamp(c, 'col' + x, x, g, w * 2 + 8, g - C + 20, w + 4, g - C + 10, ccvColumnArt, x, w);
    for (const [x, h] of bg.mites) if (vis(x, 40)) ccvStamp(c, 'mite' + h, x, g, 2 * (14 + h * 0.36) + 4, h + 12, 14 + h * 0.36 + 2, h + 8, ccvMiteArt, x, h);
    if (vis(1960, 40)) ccvStamp(c, 'sign', 1960, g, 70, 70, 35, 68, ccvSignArt, 1960, 'DANGER');
    if (vis(CCV_CART, 50)) ccvStamp(c, 'cart', CCV_CART, g, 90, 70, 45, 64, ccvCartArt, CCV_CART, true);
    // Behind the keep: the mine shaft the rails run into (its lantern below); the work lights on their posts.
    if (vis(CCV_SHAFT, 80)) ccvStamp(c, 'shaft', CCV_SHAFT, g, 120, 160, 60, 158, ccvShaftArt, CCV_SHAFT);
    for (const [x, d] of CCV_POSTS) if (vis(x, 60)) ccvStamp(c, 'post' + d, x, g, 60, 164, 30, 160, ccvPostArt, x, d);
    // The ground: the plank floor in the fort, the rock floor out on the field (its edge: a buffer stop at the rails' end).
    const db = Math.min(x1, CCV_DECK);
    if (db > x0) ccvDeck(c, x0, db, bot);
    const fa = Math.max(x0, CCV_DECK);
    if (x1 > fa) ccvFloor(c, fa, x1, bot);
    if (vis(CCV_DECK, 20)) {
      c.fillStyle = '#4e331e'; c.fillRect(CCV_DECK - 3, g - 16, 6, 26);
      c.fillStyle = '#3e2a1a'; c.fillRect(CCV_DECK - 10, g - 22, 9, 22);
      for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? '#2a2a2e' : '#e8b830'; c.fillRect(CCV_DECK - 11, g - 22 + i * 4.4, 11, 4.4); }
    }
    for (const [x, w] of CCV_PUDDLES) if (vis(x, w)) ccvPuddle(c, x, w, t, n);
    for (const [x, s, col] of bg.shards) if (vis(x, 20)) ccvStamp(c, 'sh' + x, x, g, s * 2 + 8, s + 10, s + 4, s + 6, ccvShardsArt, x, s, col);
    for (const [x, k, col] of bg.shrooms) if (vis(x, 30)) ccvStamp(c, 'mu' + x, x, g, 60, 30, 30, 28, ccvShroomsArt, x, k, col);
    c.save(); c.globalCompositeOperation = 'lighter';   // the little crystals and mushrooms glowing
    for (const [x, s, col] of bg.shards) if (vis(x, 40)) ccvGlow(c, x, g - 4 - s * 0.4, s * 2.4, s * 1.8, (0.3 + 0.35 * n) * (0.8 + 0.2 * Math.sin(t * 1.3 + x)), CCV_CRY[col][2]);
    for (const [x, , col] of bg.shrooms) if (vis(x, 40)) ccvGlow(c, x, g - 12, 30, 16, 0.3 + 0.35 * n, CCV_SHROOM[col][2]);
    c.restore();
    // The roof across the top (in front of the columns' tops), lanterns hanging from it, the work lights' glow.
    ccvRoof(c, bg, x0, x1, t, n);
    for (const [x, len] of CCV_LANTERNS) {
      if (!vis(x, 60)) continue;
      const y0 = R.uAt(x) - 4, y1 = y0 + len;
      c.strokeStyle = '#1e1c26'; c.lineWidth = 1.4; c.setLineDash([2.4, 1.6]); c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke(); c.setLineDash([]);
      if (typeof drawCaveLantern === 'function') drawCaveLantern(c, x, y1, t);
    }
    if (vis(CCV_SHAFT, 60) && typeof drawCaveLantern === 'function') { const lx = CCV_SHAFT + 34, ly = g - 6 - 116 - 16; c.fillStyle = '#2a1c10'; c.fillRect(lx - 1, ly - 4, 2, 6); drawCaveLantern(c, lx, ly + 1, t + 0.7); }
    for (const [x, d] of CCV_POSTS) if (vis(x, 200)) ccvPostLight(c, x, d, n, t);
    c.save(); c.globalCompositeOperation = 'lighter';   // the lanterns' light pooling on the plank floor
    for (const [x] of CCV_LANTERNS) if (vis(x, 80)) ccvGlow(c, x, g - 7, 72, 8, 0.16 + 0.12 * n, '255,200,130');
    c.restore();
  },
  front(c, L, camX) {   // dust and spores drifting in the air, drips falling from the stalactites
    const t = G.t, span = VW + 60, top = Math.max(VY0, ccvCeil()), vh = GROUND - top, nm = bgData(L).motes || 30;
    c.fillStyle = '#e4f0ff'; c.beginPath();
    for (let i = 0; i < nm; i++) {
      const d = 0.3 + hash(i + 51) * 0.7, s = 0.6 + 1.1 * d;
      const x = camX + ccvWrap(hash(i + 13) * span + Math.sin(t * 0.3 + i) * 30 * d - camX * (0.2 + 0.8 * d) + t * 6 * d, span) - 30;
      const y = top + ccvWrap(hash(i + 29) * vh - t * (4 + 8 * d), vh);
      c.moveTo(x + s, y); c.arc(x, y, s, 0, Math.PI * 2);
    }
    c.globalAlpha = 0.28; c.fill(); c.globalAlpha = 1;
    const R = bgData(L).roof;
    c.fillStyle = '#bfe8ff';
    for (let i = 0; i < R.drips.length; i++) {
      const [x, y0] = R.drips[i];
      if (x < camX - 20 || x > camX + VW + 20) continue;
      const per = 2.2 + hash(i * 3.7) * 2.6, k = ccvWrap(t / per + hash(i), 1) * per, fall = Math.sqrt(2 * (GROUND - y0) / 900);
      if (k < fall) { const y = y0 + 450 * k * k; c.globalAlpha = 0.75; c.beginPath(); c.ellipse(x, y, 1.2, 2.6, 0, 0, Math.PI * 2); c.fill(); }
      else if (k < fall + 0.3) { const s = (k - fall) / 0.3; c.globalAlpha = 0.6 * (1 - s); c.strokeStyle = '#bfe8ff'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, GROUND - 6, 2 + 9 * s, 1 + 1.6 * s, 0, 0, Math.PI * 2); c.stroke(); }
      else { const s = (k - fall - 0.3) / (per - fall - 0.3); c.globalAlpha = 0.7; c.beginPath(); c.arc(x, y0 + 1 + s * 1.5, 0.6 + s * 1.2, 0, Math.PI * 2); c.fill(); }   // the next drop growing on the tip
    }
    c.globalAlpha = 1;
  },
};

// The little picture on the journey map (js/story.js), about 26 across, centred on (0, 0), standing on y = 9: a rocky
// hill with a dark cave mouth and a glowing crystal at its foot.
function drawCaveMapIcon(c) {
  const ink = typeof STORY_INK !== 'undefined' ? STORY_INK : '#4a3420';
  poly(c, [-13, 9, -9, -3, -4, -8, 2, -10, 8, -5, 13, 9], '#8a8296');   // the hill
  poly(c, [-4, -8, 2, -10, 8, -5, 4, -6, 0, -4, -3, -5], '#a49cb0');
  c.strokeStyle = ink; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-13, 9); c.lineTo(-9, -3); c.lineTo(-4, -8); c.lineTo(2, -10); c.lineTo(8, -5); c.lineTo(13, 9); c.stroke();
  c.fillStyle = '#1e1a2a'; c.beginPath(); c.moveTo(-7, 9); c.quadraticCurveTo(-7, -2, 0, -2); c.quadraticCurveTo(7, -2, 7, 9); c.closePath(); c.fill();   // the cave mouth
  c.lineWidth = 0.9; c.stroke();
  c.fillStyle = 'rgba(120,210,255,0.35)'; c.beginPath(); c.arc(1.5, 4.5, 5.5, 0, Math.PI * 2); c.fill();   // the crystal's glow
  poly(c, [-1, 9, 0.5, 0, 2.5, 9], '#9ad8ff'); poly(c, [1.5, 9, 4, 2.5, 5, 9], '#5aa8e8'); poly(c, [-3.5, 9, -2, 4, -0.5, 9], '#c8a4ff');   // the crystal
  c.strokeStyle = ink; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-1, 9); c.lineTo(0.5, 0); c.lineTo(2.5, 9); c.moveTo(1.5, 9); c.lineTo(4, 2.5); c.lineTo(5, 9); c.stroke();
  c.fillStyle = '#fff'; c.fillRect(0.2, 2, 0.8, 3);
}
