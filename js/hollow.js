'use strict';
// APPALACHIAN HOLLOW (v0.35, fort 16): a fort in the misty Appalachian mountains on an autumn evening, behind a deep RAVINE
// (L.ravine = [near rim, far rim, depth, side]: groundAt in js/util.js). It hooks into THEMES like js/zoo.js and js/swamp.js.
// (The rope bridge over the ravine, the winch and its rope are drawRopeBridge, drawBridgeWinch and drawWinchRope in
// js/fortart.js, for js/bridge.js.)
//   backdrop  the sky (a soft blue autumn afternoon in the day, a deep blue night with a big moon), and the Blue Ridge: long
//             rolling ridges one behind the other, paler and bluer the further away they are, with mist lying in the valleys
//             between them (all one picture, made again only when the dark deepens a step or the view changes). Nearer: a
//             tree-covered ridge, then a forest of pines and hardwoods in their autumn colours (orange, gold, red), mist
//             drifting through it, and dark woods in front. (Path2D shapes made once, filled in the colours of the dark.)
//   back      the ground: grass with fallen leaves over dark earth and layers of rock (the level is drawn higher, L.lift, so
//             you see down into the ground). THE RAVINE is cut into it exactly along groundAt: its rock walls in cross-section
//             (the same layers of rock), roots and ferns at the rims, vines down its sides; behind it the gorge goes on into
//             the dark (its far wall, with a thin waterfall), and along its flat bottom a little rushing CREEK the zombies
//             wade through. Behind the keep: tall pines and a big maple. Along the back of the fort, only low things (a
//             water pump, a woodpile, pumpkins, a lantern on a stump). Across the ravine: the sign ONE AT A TIME!, a rickety
//             fence, the old COAL MINE (timbers round its mouth, a lantern, a mine cart full of coal on its rails), a big
//             maple, the LOG CABIN (a porch, a rocking chair rocking, a banjo leaning on the wall, a lit window, smoke from
//             the chimney) and the OUTHOUSE with a moon on its door.
//   front     the creek's water over the feet of the zombies wading in it (a thin line), fireflies blinking at night and
//             leaves drifting down in the day. Worked out from the clock.
// drawHollowMapIcon(c) = the little picture on the journey map (js/story.js).

const HLW_SKYPAR = 0.01, HLW_FAR = 0.03, HLW_MID = 0.07, HLW_NEAR = 0.14;   // parallax: the sky picture, the wooded ridge, the forest, the dark woods in front
const HLW_RAV = [1420, 1780, 150, 110];      // (only if a level forgets its ravine)
const HLW_MOON = [716, 236], HLW_SUN = [262, 262];   // sky picture x, y (low enough to be seen under the lifted view)
const HLW_FALL = 0.64;                       // the little waterfall down the gorge's far wall: how far across the ravine (it lands in the creek)
const HLW_MINE = 2128, HLW_CABIN = 2440, HLW_PRIVY = 2640, HLW_MAPLE = 2286, HLW_SIGN = 1828;   // across the ravine (their middles)
const HLW_FENCES = [[1972, 2034], [2540, 2588]];   // the rickety fence (from, to)
const HLW_TREES = [[38, 'pine', 330], [150, 'maple', 230], [244, 'pine', 286], [2010, 'pine', 236], [2716, 'pine', 300]];   // world trees: x, kind, height
const HLW_BITS = [[604, 'pump'], [714, 'logs'], [962, 'pumpkins'], [1060, 'stump']];   // low things along the back of the fort (in the gaps)
const HLW_SKY = [[0, [92, 136, 184], [5, 8, 26]], [0.42, [146, 178, 208], [14, 22, 54]], [0.72, [204, 212, 212], [30, 42, 82]],
  [0.88, [232, 216, 188], [44, 58, 98]], [1, [240, 204, 166], [56, 70, 108]]];   // the sky: [where, day, night]
const HLW_PALS = {   // [day, night]
  r1: [[184, 198, 210], [46, 58, 96]], r2: [[156, 176, 192], [36, 48, 82]], r3: [[126, 150, 166], [28, 38, 68]], r4: [[98, 124, 134], [21, 30, 56]],
  r4t: [[112, 128, 118], [24, 32, 58]], fog: [[238, 240, 238], [122, 142, 190]], cloud: [[250, 246, 240], [70, 80, 120]],
  far: [[70, 96, 96], [15, 21, 41]], farLeaf: [[150, 112, 72], [28, 28, 48]],
  pine: [[40, 64, 52], [9, 14, 27]], orange: [[198, 112, 48], [27, 21, 36]], gold: [[214, 166, 66], [30, 28, 40]],
  red: [[164, 62, 44], [26, 17, 32]], green: [[80, 110, 64], [13, 19, 32]], trunk: [[72, 58, 50], [11, 11, 21]],
  near: [[30, 44, 36], [5, 8, 15]], nearLeaf: [[116, 66, 34], [13, 11, 19]], haze: [[226, 222, 214], [66, 80, 118]],
};
const HLW_PAL = {}, HLW_SPR = {}, HLW_GL = {};
let HLW_GC = null, HLW_GN = -1, HLW_SKYC = null, HLW_GLC = null, HLW_MOONC = null;
const hlwLerp3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const hlwRgb = (a, al) => (al === undefined ? `rgb(${Math.round(a[0])},${Math.round(a[1])},${Math.round(a[2])})` : `rgba(${Math.round(a[0])},${Math.round(a[1])},${Math.round(a[2])},${al})`);
const hlwMix = (a, b, k) => hlwRgb(hlwLerp3(a, b, k));
const hlwWrap = (v, span) => ((v % span) + span) % span;
const hlwFontOK = () => !document.fonts || !document.fonts.check || document.fonts.check('12px ' + FONT);
const hlwRav = L => (L && L.ravine) || HLW_RAV;

function hlwGrads(c, n) {   // the far colours: worked out again only when the canvas or the dark changes (21 steps)
  const k = Math.round(clamp(n, 0, 1) * 20);
  if (HLW_GC === c && HLW_GN === k) return;
  HLW_GC = c; HLW_GN = k;
  for (const key in HLW_PALS) HLW_PAL[key] = hlwMix(HLW_PALS[key][0], HLW_PALS[key][1], k / 20);
}
function hlwGlow(c, x, y, rx, ry, a, rgb) {   // a soft light in any colour (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  if (HLW_GLC !== c) { HLW_GLC = c; for (const k in HLW_GL) delete HLW_GL[k]; }   // (gradients belong to one canvas)
  let gr = HLW_GL[rgb];
  if (!gr) { gr = HLW_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
// A picture that never changes, drawn once at twice the size into a little canvas and stamped from there (like rzStamp in
// js/zoo.js): the picture called key covers the box (x - ox, y - oy, w, h); draw(g, a, b) draws it there.
// (Pictures with writing on them wait until the game's font has loaded: until then they're drawn straight.)
function hlwStamp(c, key, x, y, w, h, ox, oy, draw, a, b) {
  let cv = HLW_SPR[key];
  if (!cv) {
    if (!hlwFontOK()) { draw(c, a, b); return; }
    cv = HLW_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, a, b);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
// Shapes added to a Path2D always go round the same way (so overlapping ones join up instead of cutting holes).
function hlwPoly(P, pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i += 2) { const j = (i + 2) % pts.length; a += pts[i] * pts[j + 1] - pts[j] * pts[i + 1]; }
  if (a < 0) { const q = []; for (let i = pts.length - 2; i >= 0; i -= 2) q.push(pts[i], pts[i + 1]); pts = q; }
  P.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) P.lineTo(pts[i], pts[i + 1]); P.closePath();
}
const hlwOval = (P, x, y, rx, ry) => { P.moveTo(x + rx, y); P.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };

// ---- Far away (screen space) ----------------------------------------------------------------------------------------
// A long rolling ridge (sky picture x): its top line, and the shape down to below the horizon. bumps = little trees on top.
function hlwRidge(r, span, base, amp, wl, bumps) {
  const P = new Path2D(), T = bumps ? new Path2D() : null, p1 = r() * 9, p2 = r() * 9, p3 = r() * 9;
  const top = x => base - amp * (0.6 + 0.28 * Math.sin(x / wl + p1) + 0.14 * Math.sin(x / (wl * 0.37) + p2) + 0.06 * Math.sin(x / (wl * 0.13) + p3));
  P.moveTo(-20, GROUND + 40);
  for (let x = -20; x <= span + 20; x += 8) P.lineTo(x, top(x));
  P.lineTo(span + 20, GROUND + 40); P.closePath();
  if (T) for (let x = -14; x < span + 14; x += bumps * (0.6 + r() * 0.8)) { const y = top(x), rr = bumps * (0.45 + r() * 0.5); T.moveTo(x + rr, y + 1); T.arc(x, y + 1, rr, 0, Math.PI * 2); if (r() < 0.3) hlwPoly(T, [x - rr * 0.7, y + 1, x, y - rr * 2.6, x + rr * 0.7, y + 1]); }
  return { P, T, top };
}
// The sky, the sun and the moon, the clouds and the far ridges with the mist between them don't change while the dark stays
// the same: one picture at the screen's own resolution (made again when the dark deepens a step or the view changes), copied
// onto the screen pixel for pixel, sliding by at HLW_SKYPAR (like rzSky in js/zoo.js).
function hlwSky(c, L, bg, camX, n) {
  const k = Math.round(clamp(n, 0, 1) * 20), m = c.getTransform(), sc = m.a, span = W + 40 + Math.ceil(HLW_SKYPAR * L.worldW);
  let S = HLW_SKYC;
  if (!S || S.k !== k || S.sc !== sc || S.span !== span || S.bg !== bg) {
    const cv = S && S.sc === sc && S.span === span ? S.cv : document.createElement('canvas');
    cv.width = Math.ceil(span * sc); cv.height = Math.ceil((GROUND + 16) * sc);
    hlwSkyArt(cv.getContext('2d'), bg, k / 20, sc);
    S = HLW_SKYC = { cv, k, sc, span, bg };
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(S.cv, Math.round(m.e - camX * HLW_SKYPAR * sc), Math.round(m.f - 10 * sc));
  c.restore();
}
function hlwSkyArt(g, bg, u, sc) {   // (u = how dark: 0 day, 1 night)
  g.setTransform(sc, 0, 0, sc, 0, 10 * sc);
  g.clearRect(-10, -20, g.canvas.width / sc + 20, GROUND + 40);
  const wd = g.canvas.width / sc + 2, P = {}, A = {};
  for (const key in HLW_PALS) { A[key] = hlwLerp3(HLW_PALS[key][0], HLW_PALS[key][1], u); P[key] = hlwRgb(A[key]); }
  const sky = g.createLinearGradient(0, 40, 0, GROUND);
  for (const [at, d, nt] of HLW_SKY) sky.addColorStop(at, hlwMix(d, nt, u));
  g.fillStyle = sky; g.fillRect(0, -10, wd, GROUND + 18);
  if (u < 0.98) {   // a soft autumn sun, low in the west
    const [sx, sy] = HLW_SUN, a = 1 - u, gr = g.createRadialGradient(sx, sy, 0, sx, sy, 230);
    gr.addColorStop(0, `rgba(255,250,232,${a})`); gr.addColorStop(0.1, `rgba(255,244,210,${0.9 * a})`); gr.addColorStop(0.15, `rgba(255,228,176,${0.42 * a})`);
    gr.addColorStop(0.42, `rgba(255,214,160,${0.15 * a})`); gr.addColorStop(1, 'rgba(255,210,150,0)');
    g.fillStyle = gr; g.fillRect(sx - 230, sy - 230, 460, 460);
  }
  const [mx, my] = HLW_MOON, ma = 0.05 + 0.95 * u * u;   // the big moon (a pale ghost of it in the day), a halo round it at night
  const hal = g.createRadialGradient(mx, my, 30, mx, my, 200);
  hal.addColorStop(0, `rgba(226,236,255,${0.3 * ma})`); hal.addColorStop(0.3, `rgba(200,216,250,${0.12 * ma})`); hal.addColorStop(1, 'rgba(190,210,250,0)');
  g.fillStyle = hal; g.fillRect(mx - 200, my - 200, 400, 400);
  if (!HLW_MOONC) {   // the moon itself, drawn once (so it fades in as one piece, craters and all)
    const m = HLW_MOONC = document.createElement('canvas'); m.width = m.height = 200; const q = m.getContext('2d'); q.scale(2, 2); q.translate(50, 50);
    circle(q, 0, 0, 44, '#f4f2e4');
    q.fillStyle = '#e2dcc6'; circle(q, -14, -10, 9); circle(q, 15, 12, 7); circle(q, 8, -21, 4.4); circle(q, -19, 16, 4); circle(q, 22, -5, 3.2); circle(q, -2, 4, 5);
    q.fillStyle = 'rgba(255,255,255,0.35)'; circle(q, -5, 24, 2.6); circle(q, 26, 10, 2);
  }
  g.globalAlpha = ma; g.drawImage(HLW_MOONC, mx - 50, my - 50, 100, 100);
  g.globalAlpha = 1;
  g.fillStyle = P.cloud;   // long thin clouds (one passing over the moon)
  for (const [cx, cy, cw, a] of bg.clouds) {
    g.globalAlpha = a * (0.5 + 0.2 * u); g.beginPath();
    for (let i = 0; i < 5; i++) { const k = i / 4; g.ellipse(cx + (k - 0.5) * cw * 0.8, cy - Math.sin(k * Math.PI) * 4, cw * 0.22, 3.5 + Math.sin(k * Math.PI) * 3, 0, 0, Math.PI * 2); }
    g.fill();
  }
  g.globalAlpha = 1;
  // The ridges, far to near, each with mist lying along its foot (the next ridge covers the bottom of the mist).
  const keys = ['r1', 'r2', 'r3', 'r4'];
  bg.ridges.forEach((Rg, i) => {
    g.fillStyle = P[keys[i]]; g.fill(Rg.P);
    if (Rg.T) { g.fillStyle = P.r4t; g.fill(Rg.T); }
    const fy = Rg.base, mist = g.createLinearGradient(0, fy - 46, 0, fy + 14);
    mist.addColorStop(0, hlwRgb(A.fog, 0)); mist.addColorStop(0.7, hlwRgb(A.fog, 0.5 - i * 0.06)); mist.addColorStop(1, hlwRgb(A.fog, 0.62 - i * 0.06));
    g.fillStyle = mist; g.fillRect(0, fy - 46, wd, 60 + (i === 3 ? 30 : 0));
  });
}

// ---- Trees (made once into Path2D: shapes grouped by colour) ------------------------------------------------------
// A pine (an eastern hemlock or white pine): a narrow tower of drooping tiers.
function hlwPinePath(P, x, base, h, r) {
  const w = h * (0.26 + r() * 0.08), n = 5 + ((h / 40) | 0);
  P.rect(x - h * 0.02, base - h * 0.2, h * 0.04, h * 0.2);
  for (let i = 0; i < n; i++) {
    const k = i / n, y = base - h * 0.12 - k * h * 0.86, hw = w * (1 - k * 0.82) * (0.85 + r() * 0.3);
    hlwPoly(P, [x - hw, y, x - hw * 0.35, y - h * 0.12, x, y - h * 0.22 - (i === n - 1 ? h * 0.06 : 0), x + hw * 0.35, y - h * 0.12, x + hw, y, x, y - h * 0.035]);
  }
}
// A hardwood (a maple or an oak): a short trunk and a round crown of lumps. Its lumps go into crown, the trunk into Tr.
function hlwCrownPath(crown, Tr, x, base, h, r) {
  const w = h * (0.55 + r() * 0.25), cy = base - h * 0.62;
  hlwPoly(Tr, [x - h * 0.05, base, x - h * 0.025, cy, x + h * 0.025, cy, x + h * 0.05, base]);
  hlwPoly(Tr, [x, cy + h * 0.12, x - w * 0.26, cy - h * 0.06, x - w * 0.24, cy - h * 0.1, x, cy + h * 0.04]);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + r(), d = i ? 0.55 + r() * 0.2 : 0;
    hlwOval(crown, x + Math.cos(a) * w * 0.32 * d, cy - h * 0.06 + Math.sin(a) * h * 0.18 * d, w * (0.2 + r() * 0.08), h * (0.16 + r() * 0.06));
  }
}
// A fern: fronds arching out from (x, base), each with little leaflets (stroked).
function hlwFern(c, x, base, s, sway) {
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.55 + sway, len = s * (0.75 + 0.25 * Math.cos(i * 1.7)), ex = x + Math.cos(a) * len, ey = base + Math.sin(a) * len * 0.75;
    const mx = x + Math.cos(a) * len * 0.5, my = base + Math.sin(a) * len * 0.7 - s * 0.12;
    c.moveTo(x, base); c.quadraticCurveTo(mx, my, ex, ey + s * 0.18);
    for (let k = 1; k <= 4; k++) {
      const u = k / 5, px = lerp(lerp(x, mx, u), lerp(mx, ex, u), u), py = lerp(lerp(base, my, u), lerp(my, ey + s * 0.18, u), u), l = s * 0.2 * (1 - u * 0.6);
      c.moveTo(px, py); c.lineTo(px - l * 0.7, py - l * 0.5); c.moveTo(px, py); c.lineTo(px + l * 0.7, py - l * 0.5);
    }
  }
  c.stroke();
}

THEMES.hollow = {
  fog: [190, 205, 225, 0.12],
  bg(bg, L, r) {
    const skySpan = W + 40 + Math.ceil(HLW_SKYPAR * L.worldW);
    bg.clouds = [[150, 150, 250, 0.5], [430, 108, 190, 0.35], [700, 222, 240, 0.4], [920, 176, 170, 0.35]];
    bg.ridges = [hlwRidge(r, skySpan, GROUND - 110, 92, 140, 0), hlwRidge(r, skySpan, GROUND - 84, 78, 110, 0), hlwRidge(r, skySpan, GROUND - 58, 62, 90, 0), hlwRidge(r, skySpan, GROUND - 36, 50, 70, 3.2)];
    bg.ridges.forEach((Rg, i) => { Rg.base = [GROUND - 110, GROUND - 84, GROUND - 58, GROUND - 36][i]; });
    bg.stars = [];
    for (let i = 0; i < 90; i++) { const s = { x: r() * skySpan, y: 20 + r() * 300, s: 0.6 + r() * 1.3 }; if (Math.hypot(s.x - HLW_MOON[0], s.y - HLW_MOON[1]) > 70) bg.stars.push(s); }
    // The wooded ridge nearer (its crest bumpy with trees, specks of autumn colour on it).
    const farSpan = W + Math.ceil(HLW_FAR * L.worldW) + 160, midSpan = W + Math.ceil(HLW_MID * L.worldW) + 220, nearSpan = W + Math.ceil(HLW_NEAR * L.worldW) + 200;
    const fr = hlwRidge(r, farSpan, GROUND - 16, 46, 120, 4.4);
    bg.far = fr.P; bg.far.addPath(fr.T); bg.farLeaf = new Path2D();
    for (let x = -10; x < farSpan; x += 3 + r() * 9) { const y = fr.top(x) + 4 + r() * 30; if (r() < 0.55) hlwOval(bg.farLeaf, x, y, 2 + r() * 3, 1.5 + r() * 2); }
    // The forest: pines and hardwoods in autumn colours.
    bg.mid = { pine: new Path2D(), orange: new Path2D(), gold: new Path2D(), red: new Path2D(), green: new Path2D(), trunk: new Path2D() };
    const cols = ['orange', 'gold', 'red', 'green', 'orange', 'gold'];
    for (let x = -40; x < midSpan; x += 22 + r() * 34) {
      if (r() < 0.42) hlwPinePath(bg.mid.pine, x, GROUND - 18, 48 + r() * 44, r);
      else hlwCrownPath(bg.mid[cols[(r() * cols.length) | 0]], bg.mid.trunk, x, GROUND - 18, 38 + r() * 26, r);
    }
    bg.mid.green.rect(-40, GROUND - 30, midSpan + 60, 40);
    bg.wisps = [];   // mist drifting through the forest
    for (let i = 0; i < 5; i++) bg.wisps.push([r() * (W + 600), GROUND - 40 - r() * 50, 120 + r() * 140, 16 + r() * 16, 4 + r() * 6]);
    bg.near = new Path2D(); bg.nearLeaf = new Path2D();
    for (let x = -20; x < nearSpan; x += 200 + r() * 260) {
      if (r() < 0.5) hlwPinePath(bg.near, x, GROUND - 6, 80 + r() * 50, r);
      else hlwCrownPath(bg.nearLeaf, bg.near, x, GROUND - 6, 60 + r() * 30, r);
    }
    for (let x = -20; x < nearSpan; x += 14 + r() * 14) hlwOval(bg.near, x, GROUND - 8, 10 + r() * 14, 6 + r() * 8);   // bushes
    bg.near.rect(-20, GROUND - 9, nearSpan + 40, 30);
    // The ravine's outline (from groundAt, once), and things in it.
    const R = hlwRav(L);
    bg.rav = R; bg.prof = [];
    for (let x = R[0]; x <= R[1]; x += 4) bg.prof.push(x, groundAtR(R, x));
    if (bg.prof[bg.prof.length - 2] !== R[1]) bg.prof.push(R[1], GROUND);
    bg.flies = IS_TOUCH ? 16 : 28;
  },
  backdrop(c, L, camX, bg) {
    const t = G.t, n = G.night || 0, P = HLW_PAL;
    hlwGrads(c, n);
    hlwSky(c, L, bg, camX, n);   // the sky, the moon, the clouds and the far ridges with the mist in their valleys (one picture)
    if (n > 0.02) {   // stars, three groups twinkling
      c.fillStyle = '#fff'; const ox = camX * HLW_SKYPAR;
      for (let k = 0; k < 3; k++) {
        c.globalAlpha = n * 0.85 * (0.35 + 0.65 * Math.sin(t * (1.1 + k * 0.27) + k * 1.9) ** 2); c.beginPath();
        for (let i = k; i < bg.stars.length; i += 3) { const s = bg.stars[i]; c.rect(s.x - ox, s.y, s.s, s.s); }
        c.fill();
      }
      c.globalAlpha = 1;
    }
    // The wooded ridge.
    let off = camX * HLW_FAR;
    c.save(); c.translate(-off, 0); c.fillStyle = P.far; c.fill(bg.far); c.fillStyle = P.farLeaf; c.fill(bg.farLeaf); c.restore();
    c.fillStyle = P.haze; c.globalAlpha = 0.22; c.fillRect(0, GROUND - 40, W + 40, 34); c.globalAlpha = 0.12; c.fillRect(0, GROUND - 64, W + 40, 24); c.globalAlpha = 1;   // mist in front of it
    // The forest in its autumn colours, mist drifting through it.
    off = camX * HLW_MID;
    c.save(); c.translate(-off, 0);
    const M = bg.mid;
    c.fillStyle = P.trunk; c.fill(M.trunk);
    for (const k of ['green', 'orange', 'gold', 'red', 'pine']) { c.fillStyle = P[k]; c.fill(M[k]); }
    c.restore();
    const fc = n > 0.5 ? '150,170,214' : '236,236,232';
    for (const [x, y, rx, ry, v] of bg.wisps) hlwGlow(c, hlwWrap(x + t * v - camX * HLW_MID * 1.4, W + 600) - 300, y, rx, ry, 0.32 - 0.08 * n, fc);
    // Dark woods in front.
    off = camX * HLW_NEAR;
    c.save(); c.translate(-off, 0); c.fillStyle = P.near; c.fill(bg.near); c.fillStyle = P.nearLeaf; c.fill(bg.nearLeaf); c.restore();
    c.fillStyle = P.near; c.fillRect(0, GROUND + 10, W + 40, 340);   // (under the horizon: the world covers it, but the lifted view slides it up)
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const g = GROUND, t = G.t, n = G.night || 0, bot = Math.max(H, VY1) + 20, R = bg.rav || hlwRav(L);
    // Behind the keep: tall pines and a big maple.
    for (const [x, kind, h] of HLW_TREES) if (x < 400 && vis(x, h * 0.4)) hlwTree(c, x, kind, h, n);
    // Across the ravine (behind the ground's strip): the trees, the mine, the cabin, the outhouse, the fence, the sign.
    for (const [x, kind, h] of HLW_TREES) if (x > 1800 && vis(x, h * 0.4)) hlwTree(c, x, kind, h, n);
    if (vis(HLW_MAPLE, 120)) hlwTree(c, HLW_MAPLE, 'maple', 196, n);
    if (vis(HLW_MINE, 160)) { hlwStamp(c, 'mine', HLW_MINE, g - 12, 330, 170, 175, 160, hlwMineArt, HLW_MINE); hlwMineLight(c, HLW_MINE, t, n); }
    if (vis(HLW_CABIN, 170)) { hlwStamp(c, 'cabin', HLW_CABIN, g - 12, 300, 210, 150, 200, hlwCabinArt, HLW_CABIN); hlwCabinLive(c, HLW_CABIN, t, n); }
    if (vis(HLW_PRIVY, 50)) { hlwStamp(c, 'privy', HLW_PRIVY, g - 12, 70, 110, 35, 104, hlwPrivyArt, HLW_PRIVY); if (n > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; hlwGlow(c, HLW_PRIVY + 1, g - 12 - 68, 7, 7, 0.5 * n, '255,200,110'); c.restore(); } }
    for (const [a, b] of HLW_FENCES) if (x1 > a - 20 && x0 < b + 20) hlwStamp(c, 'fence' + a, a, g - 12, b - a + 20, 50, 10, 44, hlwFenceArt, a, b);
    if (vis(HLW_SIGN, 40)) hlwStamp(c, 'sign', HLW_SIGN, g - 12, 80, 70, 40, 66, hlwSignArt, HLW_SIGN);
    // The low things along the back of the fort.
    for (const [x, kind] of HLW_BITS) if (vis(x, 40)) hlwStamp(c, 'fb' + kind, x, g - 12, 70, 54, 35, 50, hlwBitArt, x, kind);
    if (vis(1060, 40) && n > 0.02) { c.save(); c.globalCompositeOperation = 'lighter'; const f = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3); hlwGlow(c, 1062, g - 44, 30 * f, 26 * f, 0.55 * n, '255,190,100'); c.restore(); }
    // The ground and the ravine.
    hlwGround(c, L, bg, R, Math.max(x0, -40), Math.min(x1, L.worldW + 40), bot, t, n);
  },
  front(c, L, camX) {
    const t = G.t, n = G.night || 0, span = VW + 60, R = hlwRav(L), dk = n * (L.dark || 0.35);
    // The creek over the feet of everything wading in it.
    const a = R[0] + R[3], b = R[1] - R[3];
    if (camX + VW + 30 > a && camX - 30 < b) hlwCreekFront(c, a, b, GROUND + R[2], t, dk);
    // Leaves drifting down in the day, fireflies at night.
    if (n < 0.95) {
      c.globalAlpha = (1 - n) * 0.9;
      for (let i = 0; i < 14; i++) {
        const d = 0.5 + 0.5 * hash(i + 3), x = camX + hlwWrap(hash(i + 50) * span + t * (12 + 18 * d) - camX * 0.15, span) - 30;
        const y = VY0 + hlwWrap(hash(i + 9) * 600 + t * (22 + 20 * d), GROUND + 40 - VY0), rot = t * (2 + 3 * hash(i)) + i, sx = Math.sin(t * 1.7 + i) * 10;
        c.save(); c.translate(x + sx, y); c.rotate(rot); c.scale(1, 0.3 + 0.7 * Math.abs(Math.sin(rot * 0.8)));
        c.fillStyle = ['#c86a2e', '#d8a23a', '#a8442e'][i % 3]; c.beginPath(); c.ellipse(0, 0, 3 + 2 * d, 1.8 + d, 0, 0, Math.PI * 2); c.fill();
        c.restore();
      }
      c.globalAlpha = 1;
    }
    if (n < 0.05) return;
    const nf = bgData(L).flies || 20;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < nf; i++) {
      const bl = Math.sin(t * (1.3 + hash(i + 2) * 1.4) + i * 2.3), al = n * Math.max(0, bl) ** 3;
      if (al < 0.03) continue;
      const x = camX + hlwWrap(hash(i * 5 + 1) * span + Math.sin(t * 0.3 + i) * 50 + t * 6 * (hash(i) - 0.5) - camX * 0.1, span) - 30;
      let y = GROUND - 14 - hash(i + 7) * 200 + Math.sin(t * 0.9 + i * 2) * 16;
      if (x > R[0] && x < R[1] && i % 3 === 0) y += R[2] * 0.6;   // (some down in the ravine)
      hlwGlow(c, x, y, 9, 9, 0.55 * al, '200,255,110');
      c.fillStyle = '#f2ffc0'; c.globalAlpha = al; c.fillRect(x - 1, y - 1, 2, 2); c.globalAlpha = 1;
    }
    c.restore();
  },
};
// The ravine's profile for any ravine (the same sum as groundAt in js/util.js, for the level's own ravine before G.level is set).
function groundAtR(R, x) { return x <= R[0] || x >= R[1] ? GROUND : GROUND + R[2] * ravineSide(R, x); }

// ---- The ground and the ravine (world space) ---------------------------------------------------------------------
// The rock layers: k = which edge, x = where. (The same edges run through the ground's cut face and the gorge's far wall.)
const HLW_STRATA = [[85, 74, 64], [78, 70, 62], [90, 78, 66], [72, 64, 58]];
const HLW_BANDC = []; let HLW_BANDN = -1;
function hlwBandCols(n) {   // each layer's colour: darker the deeper it is, and at night (worked out again only when the dark changes a step)
  const s = Math.round(clamp(n, 0, 1) * 20);
  if (s === HLW_BANDN) return HLW_BANDC;
  HLW_BANDN = s;
  for (let k = 0; k < 24; k++) {
    const d = clamp((22 + k * 26 - 30) / 230, 0, 1) * 0.7, base = hlwLerp3(HLW_STRATA[k % HLW_STRATA.length], [12, 9, 12], d);
    HLW_BANDC[k] = hlwRgb(hlwLerp3(base, [4, 6, 18], 0.22 * s / 20));
  }
  HLW_BANDC.top = hlwRgb(hlwLerp3([60, 48, 38], [4, 6, 18], 0.22 * s / 20));
  return HLW_BANDC;
}
const hlwLayer = (x, k) => GROUND + 22 + k * 26 + Math.sin(x * 0.012 + k * 1.9) * 4 + Math.sin(x * 0.041 + k * 0.7) * 1.6;
function hlwGround(c, L, bg, R, xa, xb, bot, t, n) {
  const g = GROUND, inR = xb > R[0] && xa < R[1], bx0 = R[0] + R[3], bx1 = R[1] - R[3], by = g + R[2];
  // 1. The gorge going on into the dark behind the ravine: its far wall (a picture), darker at night, the waterfall, mist.
  if (inR) {
    hlwStamp(c, 'gorge', R[0], g - 16, R[1] - R[0], R[2] + 30, 0, 0, hlwGorgeArt, R);
    if (n > 0.02) { c.fillStyle = `rgba(4,6,18,${0.38 * n})`; c.fillRect(R[0], g - 16, R[1] - R[0], R[2] + 30); }
    hlwWaterfall(c, R[0] + (R[1] - R[0]) * HLW_FALL, g - 15, by - 14, t, n);
    c.save(); c.beginPath(); c.rect(R[0], g - 16, R[1] - R[0], R[2] + 30); c.clip();
    for (let i = 0; i < 3; i++) hlwGlow(c, R[0] + hlwWrap(i * 150 + t * (6 + i * 3), R[1] - R[0] + 200) - 100, by - 30 - i * 12, 120, 22, 0.16 + 0.08 * n, n > 0.5 ? '150,176,220' : '226,232,236');
    c.restore();
  }
  // 2. The ground's top (seen from a little above): grass and fallen leaves on the flat; in the ravine, rock down its sides
  //    and the creek along its bottom.
  const P = bg.prof;
  if (xa < R[0]) hlwGrass(c, xa, Math.min(xb, R[0]), t);
  if (xb > R[1]) hlwGrass(c, Math.max(xa, R[1]), xb, t);
  if (inR) {
    c.beginPath(); c.moveTo(P[0], P[1] - 14);
    for (let i = 2; i < P.length; i += 2) c.lineTo(P[i], P[i + 1] - 14);
    for (let i = P.length - 2; i >= 0; i -= 2) c.lineTo(P[i], P[i + 1]);
    c.closePath(); c.fillStyle = '#7a7266'; c.fill();
    c.fillStyle = '#8e8676'; c.beginPath(); for (let i = 0; i < P.length - 2; i += 2) { if (P[i + 1] > by - 1) continue; c.rect(P[i], P[i + 1] - 14, 4.4, 2); } c.fill();   // its lit far edge
    c.fillStyle = '#5e574e'; c.beginPath();   // pebbles and cracks
    for (let i = 0; i < P.length - 2; i += 6) { if (P[i + 1] > by - 1) continue; const k = hash(P[i] * 0.37); c.moveTo(P[i] + 3 + k * 5, P[i + 1] - 4 - k * 6); c.ellipse(P[i] + k * 5, P[i + 1] - 4 - k * 6, 2 + k * 2, 1.2 + k, 0, 0, Math.PI * 2); }
    c.fill();
    hlwCreek(c, bx0, bx1, by, t, n);
  }
  // 3. The cut face: everything below the ground's top, down to the bottom of the screen: dark earth, then layers of rock
  //    (low and dark, so the fort and the ravine stand out above them) with seams of coal in them, darker deeper down.
  c.beginPath(); c.moveTo(xa, bot); c.lineTo(xa, g);
  if (inR) { c.lineTo(R[0], g); for (let i = 0; i < P.length; i += 2) if (P[i] > xa - 6 && P[i] < xb + 6) c.lineTo(P[i], P[i + 1]); c.lineTo(R[1], g); }
  c.lineTo(xb, g); c.lineTo(xb, bot); c.closePath();
  c.save(); c.clip();
  const BC = hlwBandCols(n), sx0 = Math.floor(xa / 40) * 40 - 40, sx1 = xb + 40;
  c.fillStyle = BC.top; c.fillRect(xa, g, xb - xa, 36);
  for (let k = 0; hlwLayer(0, k) < bot + 10; k++) {   // layers of rock, like a cake: the ravine cuts through them (the last one to the bottom)
    if (hlwLayer(0, k + 1) + 6 < VY0) continue;
    const last = hlwLayer(0, k + 1) >= bot + 10;
    c.fillStyle = BC[Math.min(k, 23)]; c.beginPath();
    for (let x = sx0; x <= sx1; x += 40) c.lineTo(x, hlwLayer(x, k));
    if (last) { c.lineTo(sx1, bot + 20); c.lineTo(sx0, bot + 20); }
    else for (let x = sx1; x >= sx0; x -= 40) c.lineTo(x, hlwLayer(x, k + 1));
    c.fill();
  }
  for (const [k, th] of [[2, 7], [6, 4]]) {   // seams of coal (shiny specks in them)
    c.fillStyle = '#1c1a1e'; c.beginPath();
    for (let x = sx0; x <= sx1; x += 40) c.lineTo(x, hlwLayer(x, k) + 8);
    for (let x = sx1; x >= sx0; x -= 40) c.lineTo(x, hlwLayer(x, k) + 8 + th + Math.sin(x * 0.05 + k) * 1.5);
    c.fill();
    c.fillStyle = 'rgba(170,180,210,0.5)'; c.beginPath();
    for (let x = Math.floor(xa / 23) * 23; x < xb; x += 23) { const q = hash(x * 0.37 + k); if (q < 0.5) continue; c.rect(x + q * 10, hlwLayer(x, k) + 9 + q * (th - 2), 1.4, 1.2); }
    c.fill();
  }
  c.strokeStyle = 'rgba(20,14,12,0.3)'; c.lineWidth = 1.4; c.beginPath();   // a crack along each layer's top
  for (let k = 0; hlwLayer(0, k) < bot + 10; k++) { c.moveTo(sx0, hlwLayer(sx0, k)); for (let x = sx0 + 40; x <= sx1; x += 40) c.lineTo(x, hlwLayer(x, k)); }
  c.stroke();
  c.fillStyle = '#3c3026'; c.beginPath(); c.moveTo(xa, g);   // the dark earth on top (the topsoil), its bottom wavy (and the stones etc. are dimmed by the night's dark)
  for (let x = Math.floor(xa / 16) * 16; x <= xb + 16; x += 16) c.lineTo(x, g + 16 + Math.sin(x * 0.09) * 2 + hash(x * 0.29) * 3);
  c.lineTo(xb + 16, g); c.closePath(); c.fill();
  c.strokeStyle = '#5e4632'; c.lineWidth = 1.1; c.beginPath();   // roots in it
  for (let x = Math.floor(xa / 47) * 47; x < xb; x += 47) { const k = hash(x * 0.53); if (k < 0.35) continue; const rx = x + k * 20; c.moveTo(rx, g + 3); c.quadraticCurveTo(rx + 6 - k * 12, g + 12, rx + 3 - k * 8, g + 16 + k * 10); c.moveTo(rx + 1, g + 9); c.lineTo(rx + 7, g + 13); }
  c.stroke();
  for (let pass = 0; pass < 2; pass++) {   // stones in the rock (a lit top on each)
    c.fillStyle = pass ? 'rgba(150,140,124,0.5)' : '#3a3430'; c.beginPath();
    for (let x = Math.floor(xa / 61) * 61; x < xb; x += 61) { const k = hash(x * 0.67); if (k < 0.4) continue; const px = x + k * 20, py = g + 34 + hash(x * 2.3) * 150, rx = 5 + k * 6, ry = 3 + k * 2.4; if (pass) { c.moveTo(px + rx * 0.6, py - ry * 0.45); c.ellipse(px - rx * 0.1, py - ry * 0.45, rx * 0.6, ry * 0.35, 0, 0, Math.PI * 2); } else { c.moveTo(px + rx, py); c.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); } }
    c.fill();
  }
  if (inR) {   // the ravine's walls: a crust of grey rock along them, in chunks
    c.fillStyle = '#6a6660'; c.beginPath(); c.moveTo(P[0], P[1] + 12);
    for (let i = 0; i < P.length; i += 2) c.lineTo(P[i], P[i + 1] + 12 + hash(P[i] * 0.21) * 6);
    for (let i = P.length - 2; i >= 0; i -= 2) c.lineTo(P[i], P[i + 1] - 1);
    c.fill();
    c.strokeStyle = 'rgba(30,26,24,0.5)'; c.lineWidth = 1; c.beginPath();   // the cracks between the chunks
    for (let i = 4; i < P.length - 4; i += 10) { const y = P[i + 1], q = hash(P[i] * 0.13); if (q < 0.35) continue; c.moveTo(P[i], y + 2); c.lineTo(P[i] + 3 - q * 6, y + 8 + q * 4); c.lineTo(P[i] + 1 - q * 3, y + 12 + hash(P[i] * 0.21) * 5); }
    c.stroke();
  }
  c.restore();
  // The cut's top edge: grass hanging over it on the flat, the lit lip of the rock down the ravine's sides.
  if (xa < R[0]) hlwLip(c, xa, Math.min(xb, R[0]));
  if (xb > R[1]) hlwLip(c, Math.max(xa, R[1]), xb);
  if (inR) {
    c.strokeStyle = '#a8a294'; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i < P.length; i += 2) { const y = P[i + 1]; if (P[i] < bx0 || P[i] > bx1 || i === 0) c.lineTo(P[i], y + 1); else c.moveTo(P[i], y + 1); }
    c.stroke();
    hlwRavineRims(c, R, t);
  }
}
function hlwGrass(c, a, b, t) {   // the grass on top (the back of the ground's strip), tufts and fallen leaves
  const g = GROUND;
  c.fillStyle = '#56763a'; c.fillRect(a, g - 14, b - a, 14);
  c.fillStyle = '#6a8a46'; c.fillRect(a, g - 14, b - a, 2);
  c.fillStyle = '#4a6a32'; c.fillRect(a, g - 6, b - a, 1.4);
  c.fillStyle = '#62843e'; c.beginPath();
  for (let x = Math.floor(a / 9) * 9; x < b; x += 9) { const k = hash(x * 0.43), h = 4 + k * 9; c.moveTo(x - 2, g - 12); c.lineTo(x + k * 3, g - 12 - h); c.lineTo(x + 2, g - 12); }
  c.fill();
  const LV = ['#c86a2e', '#d8a23a', '#a8442e', '#8a5a2a'];
  for (let j = 0; j < 4; j++) {
    c.fillStyle = LV[j]; c.beginPath();
    for (let x = Math.floor(a / 17) * 17; x < b; x += 17) { const k = hash(x * 0.61 + j * 3.1); if (k < 0.55) continue; const lx = x + k * 13, ly = g - 13 + hash(x * 1.7 + j) * 12; c.moveTo(lx + 2.6, ly); c.ellipse(lx, ly, 2.6, 1.3, hash(x + j) * 3, 0, Math.PI * 2); }
    c.fill();
  }
}
function hlwLip(c, a, b) {   // the front edge of the flat ground: earth, grass hanging over it
  const g = GROUND;
  c.fillStyle = '#3c3026'; c.fillRect(a, g, b - a, 5);
  c.fillStyle = '#4e6e34'; c.fillRect(a, g - 0.5, b - a, 2.6);
  c.beginPath();
  for (let x = Math.floor(a / 6) * 6; x < b; x += 6) { const k = hash(x * 0.91); if (k < 0.3) continue; c.moveTo(x - 1.6, g + 1); c.lineTo(x + k * 2, g + 2 + k * 5); c.lineTo(x + 1.6, g + 1); }
  c.fill();
}
// The rims: ferns and stones at the edges, roots sticking out of the rock just under them, vines hanging down the sides.
function hlwRavineRims(c, R, t) {
  const g = GROUND, sw = Math.sin(t * 0.9) * 0.05;
  c.strokeStyle = '#5a4430'; c.lineWidth = 1.4; c.beginPath();   // roots out of the rock near the top
  for (const [x0, dir] of [[R[0], 1], [R[1], -1]]) for (let i = 0; i < 4; i++) {
    const x = x0 + dir * (8 + i * 11), y = groundAtR(R, x) + 2;
    c.moveTo(x, y); c.quadraticCurveTo(x + dir * 7, y + 3 + i, x + dir * (4 + i * 2), y + 9 + i * 3);
  }
  c.stroke();
  c.strokeStyle = '#3e6a34'; c.lineWidth = 1.3; c.beginPath();   // vines down the sides (just off the rock)
  for (const [x0, dir, len] of [[R[0] + 4, 1, 90], [R[0] + 20, 1, 60], [R[1] - 6, -1, 110], [R[1] - 26, -1, 70]]) {
    c.moveTo(x0, groundAtR(R, x0) - 3);
    for (let s = 8; s <= len; s += 8) { const x = x0 + dir * s * 0.55, y = groundAtR(R, x) - 3 + Math.sin(s * 0.3 + t * 1.3) * 0.8; c.lineTo(x - dir * 2, y); }
  }
  c.stroke();
  c.fillStyle = '#4e8a3e'; c.beginPath();   // their leaves
  for (const [x0, dir, len] of [[R[0] + 4, 1, 90], [R[0] + 20, 1, 60], [R[1] - 6, -1, 110], [R[1] - 26, -1, 70]]) for (let s = 10; s <= len; s += 12) {
    const x = x0 + dir * s * 0.55 - dir * 2, y = groundAtR(R, x) - 4; c.moveTo(x + 2.6, y); c.ellipse(x, y, 2.6, 1.6, dir * 0.6, 0, Math.PI * 2);
  }
  c.fill();
  c.fillStyle = '#7e786c'; c.beginPath();   // stones at the rims
  for (const [x, w, h] of [[R[0] - 22, 9, 6], [R[0] - 8, 6, 4], [R[1] + 14, 11, 7], [R[1] + 30, 6, 4]]) { c.moveTo(x + w, g - 3); c.ellipse(x, g - 3, w, h, 0, Math.PI, 0); }
  c.fill();
  c.strokeStyle = '#4e7e3a'; c.lineWidth = 1.2;
  hlwFern(c, R[0] - 30, g - 4, 16, sw); hlwFern(c, R[0] - 2, g - 2, 13, -sw); hlwFern(c, R[1] + 4, g - 3, 15, sw); hlwFern(c, R[1] + 40, g - 5, 12, -sw);
}
// The far wall of the gorge, seen past the ravine's cut: grey rock fading into the dark, the same layers as the cut face
// (fainter), ledges with ferns, moss and vines hanging from the top (R = the ravine; the picture's top left is (R[0], g - 16)).
function hlwGorgeArt(c, R) {
  const g = GROUND, x0 = R[0], x1 = R[1], top = g - 16, by = g + R[2], w = x1 - x0;
  const gr = c.createLinearGradient(0, top, 0, by + 14);
  gr.addColorStop(0, '#4a4c50'); gr.addColorStop(0.3, '#383a42'); gr.addColorStop(0.7, '#24262c'); gr.addColorStop(1, '#18191e');
  c.fillStyle = gr; c.fillRect(x0, top, w, by + 14 - top);
  c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1.4; c.beginPath();   // the rock layers, far away
  for (let k = 0; hlwLayer(0, k) < by; k++) { c.moveTo(x0, hlwLayer(x0, k) - 6); for (let x = x0 + 20; x <= x1; x += 20) c.lineTo(x, hlwLayer(x, k) - 6 + Math.sin(x * 0.07 + k) * 1.5); }
  c.stroke();
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.2; c.beginPath();   // cracks
  const rr = seeded(4411);
  for (let i = 0; i < 14; i++) { let x = x0 + 10 + rr() * (w - 20), y = top + 8 + rr() * (by - top - 30); c.moveTo(x, y); for (let s = 0; s < 4; s++) { x += (rr() - 0.5) * 8; y += 6 + rr() * 8; c.lineTo(x, y); } }
  c.stroke();
  c.fillStyle = 'rgba(150,150,150,0.16)'; c.beginPath();   // lit ledges
  for (let i = 0; i < 9; i++) { const x = x0 + 14 + rr() * (w - 40), y = top + 14 + rr() * (by - top - 40), lw = 14 + rr() * 26; c.rect(x, y, lw, 1.6); }
  c.fill();
  c.strokeStyle = '#34502e'; c.lineWidth = 1; c.beginPath();   // little ferns on the ledges
  for (let i = 0; i < 9; i++) { const x = x0 + 14 + rr() * (w - 40), y = top + 18 + rr() * (by - top - 50); for (let j = -2; j <= 2; j++) { c.moveTo(x, y); c.quadraticCurveTo(x + j * 3, y - 6, x + j * 5, y - 4 + Math.abs(j)); } }
  c.stroke();
  c.fillStyle = '#4a6a3a'; c.fillRect(x0, top, w, 4);   // the far rim: grass along the top, moss and vines hanging from it
  c.beginPath(); for (let x = x0; x < x1; x += 5) { const k = hash(x * 0.71); if (k < 0.4) continue; c.moveTo(x, top + 3); c.lineTo(x + 1.5 + k, top + 4 + k * 7); c.lineTo(x + 4, top + 3); } c.fill();
  c.strokeStyle = '#3a5a32'; c.lineWidth = 1.2; c.beginPath();
  for (let i = 0; i < 7; i++) { const x = x0 + 18 + i * (w - 36) / 6 + (rr() - 0.5) * 20, len = 30 + rr() * 70; c.moveTo(x, top + 3); c.bezierCurveTo(x + 4, top + len * 0.3, x - 4, top + len * 0.7, x + 1, top + 3 + len); }
  c.stroke();
  c.fillStyle = '#1e2024'; c.fillRect(x0, by - 22, w, 36);   // where the creek runs back into the dark
  const fx = x0 + w * HLW_FALL;   // the waterfall's wet streak down the rock, its ledges
  c.fillStyle = 'rgba(10,12,16,0.45)'; c.beginPath(); c.moveTo(fx - 10, top + 2); c.lineTo(fx + 10, top + 2); c.lineTo(fx + 15, by - 10); c.lineTo(fx - 15, by - 10); c.closePath(); c.fill();
  c.fillStyle = 'rgba(150,150,150,0.25)'; for (const [dx, y] of [[-2, top + 40], [3, top + 86]]) c.fillRect(fx + dx - 12, y, 24, 2.4);
}
// The thin waterfall down the gorge's far wall into the creek: white water sliding down, a splash at its foot.
function hlwWaterfall(c, x, y0, y1, t, n) {   // over the far rim, down two ledges, into the creek (it steps over a little at each)
  const col = n > 0.5 ? '150,178,214' : '206,228,236', a1 = y0 + 56, a2 = y0 + 102, xs = [x, x - 2, x + 3];
  c.fillStyle = `rgba(${col},0.5)`; c.beginPath();
  const seg = (xa, ya, yb, w0, w1) => { c.moveTo(xa - w0, ya); c.lineTo(xa + w0, ya); c.lineTo(xa + w1, yb); c.lineTo(xa - w1, yb); c.closePath(); };
  seg(xs[0], y0, a1, 3.5, 5); seg(xs[1], a1, a2, 4.5, 6); seg(xs[2], a2, y1, 5.5, 7.5);
  c.fill();
  c.fillStyle = `rgba(255,255,255,${0.62 - 0.2 * n})`; c.beginPath();
  for (let i = 0; i < 12; i++) {
    const u = hlwWrap(i / 12 + t * 0.8, 1), y = y0 + u * (y1 - y0), j = y < a1 ? 0 : y < a2 ? 1 : 2, xx = xs[j] - 3 + hash(i) * 6;
    c.rect(xx, y, 1.2, 4 + u * 6);
  }
  for (const [xx, y] of [[xs[1], a1], [xs[2], a2]]) { const r = 3 + Math.sin(t * 7 + y) * 1; c.moveTo(xx + 7, y); c.ellipse(xx, y, 7, r * 0.6, 0, 0, Math.PI * 2); }   // foam at each ledge
  c.fill();
  c.fillStyle = `rgba(255,255,255,${0.5 - 0.15 * n})`; c.beginPath();
  for (let i = 0; i < 4; i++) { const r = 3 + 2 * Math.sin(t * 6 + i * 2); c.moveTo(xs[2] + (i - 1.5) * 5 + r, y1); c.arc(xs[2] + (i - 1.5) * 5, y1, Math.max(1, r), Math.PI, 0); }
  c.fill();
}
// The creek along the ravine's flat bottom, seen from a little above (it runs towards you): water, white streaks coming
// towards you, rocks with foam round them; then its channel in the cut face.
function hlwCreek(c, a, b, by, t, n) {
  const top = by - 14;
  const wg = c.createLinearGradient(0, top, 0, by + 6);
  wg.addColorStop(0, '#9ac0c8'); wg.addColorStop(0.45, '#5e8c9a'); wg.addColorStop(1, '#3a6476');
  c.fillStyle = wg; c.beginPath(); c.moveTo(a - 4, top + 2); c.lineTo(b + 4, top + 2); c.lineTo(b + 8, by + 6); c.lineTo(a - 8, by + 6); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath();   // streaks rushing towards you (they get longer as they come)
  for (let i = 0; i < 16; i++) { const u = hlwWrap(hash(i * 1.7) + t * (0.7 + hash(i) * 0.5), 1), y = top + 2 + u * 16, x = a + 4 + hash(i * 3.1) * (b - a - 8); c.rect(x, y, 1.4 + u * 1.2, 2 + u * 6); }
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath();
  for (let i = 0; i < 7; i++) { const x = a + 10 + hash(i * 5.3) * (b - a - 20), y = top + 4 + hash(i * 2.9) * 10; c.moveTo(x + 5, y); c.ellipse(x, y, 4 + 2 * Math.sin(t * 5 + i), 1.2, 0, 0, Math.PI * 2); }
  c.fill();
  for (const [x, w, h] of [[a + 18, 8, 6], [a + 66, 6, 4], [b - 30, 10, 7], [b - 8, 5, 4]]) {   // rocks in it, foam round them
    c.fillStyle = '#6a6c6a'; c.beginPath(); c.ellipse(x, by - 4, w, h, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#8a8c88'; c.beginPath(); c.ellipse(x - w * 0.25, by - 4 - h * 0.55, w * 0.45, h * 0.3, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.ellipse(x, by - 3, w + 3 + Math.sin(t * 7 + x) * 1.2, 1.8, 0, 0, Math.PI * 2); c.fill();
  }
  if (n > 0.5) { c.fillStyle = `rgba(150,180,230,${0.12 * n})`; c.fillRect(a, top, b - a, 14); }   // moonlight on the water
}
// The water over the feet of the zombies down in the creek (a thin line: about 5 px of their legs), with ripples round them.
// (After the night's dark: its colours are darkened by dk to match.)
function hlwCreekFront(c, a, b, by, t, dk) {
  const night = [6, 10, 34], wc = hlwLerp3([74, 124, 140], night, dk), lt = hlwLerp3([226, 240, 244], night, dk * 0.8);
  const wl = x => by - 5 + 0.8 * Math.sin(x * 0.08 + t * 3) + 0.5 * Math.sin(x * 0.19 - t * 4.1);
  c.beginPath(); c.moveTo(a - 6, by + 2); c.lineTo(a - 4, wl(a));
  for (let x = Math.floor(a / 10) * 10 + 10; x < b; x += 10) c.lineTo(x, wl(x));
  c.lineTo(b + 4, wl(b)); c.lineTo(b + 6, by + 2); c.closePath();
  c.fillStyle = hlwRgb(wc, 0.6); c.fill();
  c.beginPath(); c.moveTo(a - 4, wl(a)); for (let x = Math.floor(a / 10) * 10 + 10; x < b; x += 10) c.lineTo(x, wl(x)); c.lineTo(b + 4, wl(b));
  c.strokeStyle = hlwRgb(lt, 0.6); c.lineWidth = 1.1; c.stroke();
  if (!G.zombies || !G.zombies.length) return;
  c.beginPath(); let k = 0;
  for (const z of G.zombies) {
    if (z.dead || (z.T && z.T.fly) || z.x < a - 4 || z.x > b + 4 || z.y < by - 3) continue;
    if (++k > 40) break;
    const y = wl(z.x) + 0.5, rx = (z.w || 30) * 0.5 + 3 + Math.sin(t * 7 + z.x) * 1.2;
    c.moveTo(z.x + rx, y); c.ellipse(z.x, y, rx, 2.2, 0, 0, Math.PI);
  }
  if (k) { c.strokeStyle = hlwRgb(lt, 0.75); c.lineWidth = 1.2; c.stroke(); }
}

// ---- Things in the world (stamps: drawn once) -------------------------------------------------------------------------
// A day picture and a night one (darker and bluer: tall trees stand against the night sky, where the night's dark laid over
// the world isn't enough), faded between.
function hlwStamp2(c, key, x, y, w, h, ox, oy, draw, a, b, n) {
  if (n < 0.98) hlwStamp(c, key + 'd', x, y, w, h, ox, oy, draw, a, b);
  if (n > 0.02) {
    if (!HLW_SPR[key + 'n'] && hlwFontOK()) {   // (the night one: the day one, darkened)
      hlwStamp(c, key + 'd', x, y, w, h, ox, oy, draw, a, b);
      const d = HLW_SPR[key + 'd'], cv = HLW_SPR[key + 'n'] = document.createElement('canvas'); cv.width = d.width; cv.height = d.height;
      const g = cv.getContext('2d'); g.drawImage(d, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(12,16,36,0.62)'; g.fillRect(0, 0, cv.width, cv.height);
    }
    const cv = HLW_SPR[key + 'n'];
    if (cv) { c.globalAlpha = n; c.drawImage(cv, x - ox, y - oy, w, h); c.globalAlpha = 1; }
  }
}
function hlwTree(c, x, kind, h, n) {
  if (kind === 'pine') hlwStamp2(c, 'pine' + h, x, GROUND - 12, h * 0.62, h + 6, h * 0.31, h + 2, hlwPineArt, x, h, n);
  else hlwStamp2(c, 'maple' + h, x, GROUND - 12, h * 1.1, h + 6, h * 0.55, h + 2, hlwMapleArt, x, h, n);
}
function hlwPineArt(c, x, h) {   // a tall eastern hemlock: a dark trunk, drooping tiers, lighter tips on the sunny side
  const g = GROUND - 12, r = seeded(Math.round(x * 7 + h));
  c.fillStyle = '#4a3428'; c.fillRect(x - h * 0.025, g - h * 0.25, h * 0.05, h * 0.25);
  const P = new Path2D(), Hi = new Path2D();
  hlwPinePath(P, x, g, h, r);
  for (let i = 0; i < 9; i++) { const k = i / 9, y = g - h * 0.18 - k * h * 0.74, hw = h * 0.2 * (1 - k * 0.8); hlwOval(Hi, x + hw * 0.4, y - h * 0.03, hw * 0.45, h * 0.022); }
  c.fillStyle = '#25402e'; c.fill(P); c.fillStyle = '#35583c'; c.fill(Hi);
}
function hlwMapleArt(c, x, h) {   // a big autumn maple: a grey-brown trunk with branches, a crown of orange and red lumps
  const g = GROUND - 12, r = seeded(Math.round(x * 3 + h));
  const Tr = new Path2D(), C1 = new Path2D(), C2 = new Path2D(), C3 = new Path2D(), cy = g - h * 0.56, w = h * 0.86;
  hlwPoly(Tr, [x - h * 0.07, g, x - h * 0.035, cy, x + h * 0.035, cy, x + h * 0.07, g]);
  for (const s of [-1, 1]) hlwPoly(Tr, [x, cy + h * 0.14, x + s * w * 0.3, cy - h * 0.08, x + s * w * 0.3, cy - h * 0.12, x, cy + h * 0.06]);
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()), P = i % 3 === 0 ? C1 : i % 3 === 1 ? C2 : C3;
    hlwOval(P, x + Math.cos(a) * w * 0.32 * d, cy - h * 0.14 + Math.sin(a) * h * 0.2 * d, w * (0.13 + r() * 0.05), h * (0.1 + r() * 0.04));
  }
  c.fillStyle = '#5e4c40'; c.fill(Tr);
  c.fillStyle = '#9a4030'; c.fill(C1); c.fillStyle = '#ba6430'; c.fill(C2); c.fillStyle = '#c8963e'; c.fill(C3);
  c.fillStyle = 'rgba(255,230,160,0.25)'; c.beginPath(); for (let i = 0; i < 9; i++) { const a = -2.4 + r() * 1.6, d = 0.5 + r() * 0.5; const px = x + Math.cos(a) * w * 0.34 * d, py = cy - h * 0.12 + Math.sin(a) * h * 0.22 * d; c.moveTo(px + 6, py); c.ellipse(px, py, 6, 4, 0, 0, Math.PI * 2); } c.fill();
  c.fillStyle = '#c86a2e'; c.beginPath(); for (let i = 0; i < 14; i++) { const lx = x + (r() - 0.5) * w * 0.9, ly = g - 2 + r() * 4; c.moveTo(lx + 2.4, ly); c.ellipse(lx, ly, 2.4, 1.2, 0, 0, Math.PI * 2); } c.fill();   // leaves fallen round it
}
// The old coal mine: a rocky bank with timbers round the dark mouth, rails coming out of it with a cart full of coal.
function hlwMineArt(c, X) {
  const g = GROUND - 12, r = seeded(707);
  // The rocky bank (it's the hillside the mine goes into), grass and a sapling on top.
  c.fillStyle = '#5e564c'; c.beginPath(); c.moveTo(X - 170, g + 2);
  c.bezierCurveTo(X - 150, g - 60, X - 110, g - 128, X - 30, g - 140); c.bezierCurveTo(X + 50, g - 150, X + 120, g - 110, X + 150, g - 50); c.lineTo(X + 168, g + 2); c.closePath(); c.fill();
  c.fillStyle = '#6e665a'; for (let i = 0; i < 16; i++) { const a = r(), bx = X - 150 + a * 300, by = g - 10 - r() * 110 * Math.sin(a * Math.PI); c.beginPath(); c.ellipse(bx, by, 8 + r() * 12, 5 + r() * 7, r(), 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#4c463e'; for (let i = 0; i < 10; i++) { const a = r(), bx = X - 140 + a * 280, by = g - 6 - r() * 90 * Math.sin(a * Math.PI); c.beginPath(); c.ellipse(bx, by, 5 + r() * 8, 3 + r() * 4, r(), 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#56763a'; c.beginPath(); c.moveTo(X - 120, g - 98); c.bezierCurveTo(X - 90, g - 134, X - 40, g - 146, X - 30, g - 140); c.bezierCurveTo(X + 40, g - 152, X + 110, g - 116, X + 132, g - 80);
  c.bezierCurveTo(X + 100, g - 104, X + 40, g - 132, X - 20, g - 128); c.bezierCurveTo(X - 70, g - 126, X - 100, g - 110, X - 120, g - 98); c.fill();
  c.fillStyle = '#c86a2e'; c.beginPath(); c.ellipse(X + 76, g - 132, 14, 10, 0, 0, Math.PI * 2); c.ellipse(X + 86, g - 140, 10, 8, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#4a3a2e'; c.fillRect(X + 79, g - 128, 3, 14);
  // The mouth: dark, timbers round it (two posts, a cap beam), a board nailed across with OLD MINE on it.
  const mw = 74, mh = 92, mx = X - 18;
  c.fillStyle = '#0e0c0c'; c.beginPath(); c.moveTo(mx - mw / 2, g); c.lineTo(mx - mw / 2, g - mh + 18); c.quadraticCurveTo(mx, g - mh - 8, mx + mw / 2, g - mh + 18); c.lineTo(mx + mw / 2, g); c.closePath(); c.fill();
  const tg = c.createLinearGradient(0, g - mh, 0, g); tg.addColorStop(0, 'rgba(40,32,28,0)'); tg.addColorStop(1, 'rgba(40,32,28,0.6)'); c.fillStyle = tg; c.fillRect(mx - mw / 2, g - mh, mw, mh);
  c.fillStyle = '#7a5a3a'; c.fillRect(mx - mw / 2 - 8, g - mh + 6, 11, mh - 6); c.fillRect(mx + mw / 2 - 3, g - mh + 6, 11, mh - 6);
  c.fillStyle = '#8a6a44'; c.fillRect(mx - mw / 2 - 16, g - mh - 4, mw + 32, 13);
  c.fillStyle = '#5a4028'; c.fillRect(mx - mw / 2 - 8, g - mh + 6, 3, mh - 6); c.fillRect(mx + mw / 2 + 5, g - mh + 6, 3, mh - 6); c.fillRect(mx - mw / 2 - 16, g - mh + 7, mw + 32, 2);
  c.fillStyle = '#3a2a1a'; for (const [px, py] of [[mx - mw / 2 - 11, g - mh + 1], [mx + mw / 2 + 9, g - mh + 1]]) circle(c, px, py, 1.6);
  c.save(); c.translate(mx, g - mh + 30); c.rotate(-0.08); fillRR(c, -32, -8, 64, 16, 2, '#a08058'); c.fillStyle = '#6a4e30'; c.fillRect(-32, 5, 64, 2);
  if (hlwFontOK()) text(c, 'OLD MINE', 0, 0.5, { size: 8.5, color: '#3a2414' }); c.restore();
  c.save(); c.translate(mx + 2, g - 40); c.rotate(0.12); c.fillStyle = '#8a6a44'; c.fillRect(-mw / 2 - 2, -4, mw + 4, 8); c.fillStyle = '#5a4028'; c.fillRect(-mw / 2 - 2, 2, mw + 4, 2); c.restore();   // a board across it (half fallen)
  // The rails out of the mouth, the cart on them, full of coal.
  c.fillStyle = '#5a4028'; for (let x = mx - 26; x < X + 150; x += 13) c.fillRect(x, g - 3, 9, 4);
  c.fillStyle = '#7a7a80'; c.fillRect(mx - 30, g - 5, X + 156 - mx, 2.4); c.fillStyle = '#a0a0a8'; c.fillRect(mx - 30, g - 5, X + 156 - mx, 0.8);
  const cx = X + 88, cy = g - 7;
  c.fillStyle = '#5a4a40'; c.beginPath(); c.moveTo(cx - 30, cy - 30); c.lineTo(cx + 30, cy - 30); c.lineTo(cx + 24, cy - 6); c.lineTo(cx - 24, cy - 6); c.closePath(); c.fill();
  c.fillStyle = '#7a6656'; c.fillRect(cx - 31, cy - 32, 62, 4);
  c.fillStyle = '#3e3430'; c.fillRect(cx - 22, cy - 26, 3, 18); c.fillRect(cx + 19, cy - 26, 3, 18); c.fillRect(cx - 2, cy - 26, 3, 18);
  c.fillStyle = '#16141a'; c.beginPath(); for (let i = 0; i < 9; i++) { const lx = cx - 24 + i * 6, ly = cy - 33 - (i % 3) * 2.2 - Math.sin(i) * 1.5; c.moveTo(lx + 5, ly); c.arc(lx, ly, 5, 0, Math.PI * 2); } c.fill();
  c.fillStyle = 'rgba(160,170,200,0.45)'; for (let i = 0; i < 5; i++) c.fillRect(cx - 20 + i * 9, cy - 37 - (i % 2) * 2, 2, 1.4);   // shiny bits of coal
  for (const wx of [cx - 16, cx + 16]) { circle(c, wx, cy - 2, 6, '#2a2626'); circle(c, wx, cy - 2, 2.2, '#6a6a70'); }
  c.fillStyle = '#16141a'; for (const [lx, ly] of [[cx - 44, g - 2], [cx - 50, g - 4], [cx + 40, g - 2]]) { c.beginPath(); c.arc(lx, ly, 3.4, Math.PI, 0); c.fill(); }   // coal spilt by the rails
  // A pick leaning by the mouth.
  c.strokeStyle = '#8a6a44'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(mx - mw / 2 - 20, g); c.lineTo(mx - mw / 2 - 10, g - 34); c.stroke();
  c.strokeStyle = '#6a6a70'; c.lineWidth = 3; c.beginPath(); c.moveTo(mx - mw / 2 - 22, g - 32); c.quadraticCurveTo(mx - mw / 2 - 10, g - 38, mx - mw / 2 + 2, g - 31); c.stroke();
}
function hlwMineLight(c, X, t, n) {   // the lantern hanging from the cap beam (lit at night, swinging a little)
  const mx = X - 18, y0 = GROUND - 12 - 92 + 4, a = Math.sin(t * 1.3) * 0.12, lx = mx + 30 + Math.sin(a) * 16, ly = y0 + 16 + Math.cos(a) * 2;
  c.strokeStyle = '#2a2a2a'; c.lineWidth = 1; c.beginPath(); c.moveTo(mx + 30, y0); c.lineTo(lx, ly - 6); c.stroke();
  fillRR(c, lx - 4, ly - 6, 8, 11, 2, '#3a3430');
  c.fillStyle = n > 0.05 ? '#ffd27a' : '#c8b088'; c.fillRect(lx - 2.6, ly - 4, 5.2, 7);
  if (n > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; const f = 0.85 + 0.15 * Math.sin(t * 11) * Math.sin(t * 4.7); hlwGlow(c, lx, ly, 44 * f, 40 * f, 0.6 * n, '255,190,100'); c.restore(); }
}
// The log cabin: logs with round ends, a stone chimney, a tin roof, the porch on the left (facing the fort) with the banjo
// leaning on the wall; the window (lit at night) and the rocking chair are live (hlwCabinLive).
const HLW_CAB = { w: 170, h: 96, porch: 64 };
function hlwCabinArt(c, X) {
  const g = GROUND - 12, { w, h, porch } = HLW_CAB, a = X - w / 2 + porch * 0.5, b = X + w / 2 + porch * 0.5, top = g - h;
  // The chimney on the right (stones), behind the roof.
  c.fillStyle = '#7a6e62'; c.fillRect(b - 30, top - 52, 24, h + 52);
  c.fillStyle = '#5e544a'; for (let y = top - 50; y < g; y += 9) for (let x = b - 30 + ((y / 9) % 2 ? 0 : 6); x < b - 8; x += 12) { c.beginPath(); c.ellipse(x + 4, y + 4, 5, 3.4, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#4a4038'; c.fillRect(b - 33, top - 56, 30, 6);
  // The logs.
  for (let y = top + 10, i = 0; y < g; y += 11, i++) {
    fillRR(c, a - 6, y, b - a + 12, 11, 5, i % 2 ? '#8a5e3a' : '#7e5434');
    c.fillStyle = 'rgba(255,220,170,0.15)'; c.fillRect(a, y + 1.5, b - a, 1.6);
    c.fillStyle = '#5a3a22'; c.fillRect(a - 6, y + 9.4, b - a + 12, 1.6);
    for (const ex of [a - 2, b + 2]) { circle(c, ex, y + 5.5, 5, '#c8a070'); c.strokeStyle = '#8a6440'; c.lineWidth = 0.8; c.beginPath(); c.arc(ex, y + 5.5, 3, 0, Math.PI * 2); c.stroke(); }
  }
  // The door (between the porch and the window).
  fillRR(c, a + 22, g - 62, 30, 62, 2, '#5a3a22'); c.fillStyle = '#4a2e1a'; c.fillRect(a + 26, g - 58, 22, 3); c.fillRect(a + 26, g - 30, 22, 3); c.fillRect(a + 36, g - 58, 2, 56);
  circle(c, a + 47, g - 32, 1.8, '#c8a050');
  // The window frame (the glass is live: lit at night).
  c.fillStyle = '#4a2e1a'; c.fillRect(a + 76, g - 66, 40, 34);
  // The roof: rusty tin, sloping over the porch.
  c.fillStyle = '#8a6a5a'; c.beginPath(); c.moveTo(a - 16 - porch, g - h + 12); c.lineTo(a + 20, top - 34); c.lineTo(b + 12, top - 34); c.lineTo(b + 20, top + 12); c.closePath(); c.fill();
  c.fillStyle = '#a07a62'; for (let x = a - 10 - porch; x < b + 14; x += 8) { const yt = x < a + 20 ? lerp(g - h + 12, top - 34, (x - (a - 16 - porch)) / (porch + 36)) : top - 34; c.fillRect(x, yt + 1, 2, g - h + 12 - yt - 2 > 0 ? Math.min(46, top + 12 - yt) : 4); }
  c.fillStyle = 'rgba(140,60,30,0.45)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(a + i * 30 - 20, top - 10 + (i % 2) * 8, 9, 4, 0.3, 0, Math.PI * 2); c.fill(); }   // rust
  c.fillStyle = '#5e4638'; c.fillRect(a - 18 - porch, g - h + 10, b - a + porch + 40, 4);
  // The porch: posts, a rail, boards; the banjo leaning on the wall.
  c.fillStyle = '#7a5434'; c.fillRect(a - porch - 8, g - 4, porch + 10, 6);
  c.fillStyle = '#6a4a2e'; c.fillRect(a - porch - 10, g - h + 12, 5, h - 12); c.fillRect(a - porch * 0.45, g - h + 14, 4, h - 14);
  c.fillRect(a - porch - 8, g - 34, porch + 6, 3);
  for (let x = a - porch - 4; x < a - 4; x += 8) c.fillRect(x, g - 31, 2, 27);
  const bx = a - 6, byy = g - 4;   // the banjo
  c.save(); c.translate(bx, byy); c.rotate(-0.22);
  c.fillStyle = '#6a4a2e'; c.fillRect(-1.6, -50, 3.2, 34);
  fillRR(c, -3, -56, 6, 8, 1.5, '#4a3020');
  c.fillStyle = '#d8cfb8'; c.beginPath(); c.arc(0, -10, 10, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#8a6a3a'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = 'rgba(80,60,40,0.7)'; c.lineWidth = 0.4; c.beginPath(); for (const dx of [-1, 0, 1]) { c.moveTo(dx * 0.8, -54); c.lineTo(dx * 0.8, -4); } c.stroke();
  c.fillStyle = '#6a4a2e'; c.fillRect(-3, -6, 6, 2);
  c.restore();
}
function hlwCabinLive(c, X, t, n) {   // the window (warm light at night), the rocking chair rocking, smoke from the chimney
  const g = GROUND - 12, { w, h, porch } = HLW_CAB, a = X - w / 2 + porch * 0.5, b = X + w / 2 + porch * 0.5;
  c.fillStyle = n > 0.05 ? hlwMix([60, 80, 100], [255, 206, 120], clamp(n * 1.4, 0, 1)) : '#5a7a94'; c.fillRect(a + 79, g - 63, 34, 28);
  c.fillStyle = '#4a2e1a'; c.fillRect(a + 95, g - 63, 2, 28); c.fillRect(a + 79, g - 50, 34, 2);
  c.fillStyle = 'rgba(200,60,50,0.8)'; c.fillRect(a + 79, g - 63, 6, 28); c.fillRect(a + 107, g - 63, 6, 28);   // little curtains
  if (n > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; hlwGlow(c, a + 96, g - 49, 60, 46, 0.5 * n, '255,190,100'); hlwGlow(c, a + 96, g - 2, 40, 8, 0.3 * n, '255,180,90'); c.restore(); }
  // the rocking chair on the porch
  const rx = a - porch * 0.62, ang = Math.sin(t * 1.6) * 0.12;
  c.save(); c.translate(rx, g - 4); c.rotate(ang);
  c.strokeStyle = '#6a4628'; c.lineWidth = 3; c.beginPath(); c.arc(0, -40, 40, Math.PI / 2 - 0.36, Math.PI / 2 + 0.36); c.stroke();   // the rocker
  c.lineWidth = 2.6; c.beginPath();
  c.moveTo(-10, -2); c.lineTo(-11, -18); c.moveTo(8, -2); c.lineTo(8, -18); c.moveTo(-13, -18); c.lineTo(10, -18);   // legs, seat
  c.moveTo(-11, -18); c.lineTo(-14, -44); c.moveTo(-4, -18); c.lineTo(-7, -43);   // the back
  c.moveTo(-15, -44); c.lineTo(-5, -43); c.moveTo(-14, -36); c.lineTo(-6, -35); c.moveTo(-13, -28); c.lineTo(-5, -27);
  c.moveTo(-12, -28); c.lineTo(9, -27); c.moveTo(9, -27); c.lineTo(8, -18);   // the arm
  c.stroke();
  c.restore();
  // smoke
  c.fillStyle = n > 0.5 ? 'rgba(150,160,190,0.22)' : 'rgba(220,220,224,0.35)'; c.beginPath();
  for (let i = 0; i < 6; i++) { const u = hlwWrap(t * 0.18 + i / 6, 1), sx = b - 18 + u * 30 + Math.sin(t + i * 2) * 4 * u, sy = g - h - 60 - u * 110, sr = 4 + u * 12; c.moveTo(sx + sr, sy); c.arc(sx, sy, sr, 0, Math.PI * 2); }
  c.fill();
}
function hlwPrivyArt(c, X) {   // the outhouse: boards, a slanted roof, a crescent moon cut in the door
  const g = GROUND - 12;
  c.fillStyle = '#7e6446'; c.fillRect(X - 22, g - 84, 44, 84);
  c.fillStyle = '#6a5238'; for (let x = X - 22; x < X + 22; x += 8) c.fillRect(x, g - 84, 1.4, 84);
  c.fillStyle = '#5a4430'; c.beginPath(); c.moveTo(X - 28, g - 80); c.lineTo(X + 28, g - 92); c.lineTo(X + 28, g - 86); c.lineTo(X - 28, g - 74); c.closePath(); c.fill();
  fillRR(c, X - 15, g - 72, 30, 72, 2, '#8a6e4c');
  c.fillStyle = '#5a4430'; c.fillRect(X - 15, g - 62, 30, 3); c.fillRect(X - 15, g - 16, 30, 3); c.fillRect(X - 15, g - 60, 3, 44); c.save(); c.translate(X, g - 38); c.rotate(-0.86); c.fillRect(-28, -1.5, 56, 3); c.restore();
  c.fillStyle = '#1e1810'; c.beginPath(); c.arc(X + 1, g - 68 + 12, 6, 0, Math.PI * 2); c.fill();   // the moon (a dark crescent hole)
  c.fillStyle = '#8a6e4c'; c.beginPath(); c.arc(X + 4, g - 68 + 10.5, 5.4, 0, Math.PI * 2); c.fill();
  circle(c, X + 11, g - 34, 1.6, '#3a2a1a');
}
function hlwFenceArt(c, a, b) {   // a rickety split-rail fence: leaning posts, one rail fallen
  const g = GROUND - 12, r = seeded(a);
  c.strokeStyle = '#7a6046'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
  const posts = [];
  for (let x = a; x <= b; x += 30) { const lean = (r() - 0.5) * 0.3; posts.push([x, lean]); c.moveTo(x, g); c.lineTo(x + Math.sin(lean) * 36, g - 36); }
  c.stroke();
  c.lineWidth = 3; c.strokeStyle = '#8a6e50'; c.beginPath();
  for (let i = 0; i + 1 < posts.length; i++) {
    const [xa, la] = posts[i], [xb, lb] = posts[i + 1];
    c.moveTo(xa + Math.sin(la) * 28, g - 28); c.lineTo(xb + Math.sin(lb) * 28, g - 28 + (i % 2 ? 4 : 0));
    if (i !== 1) { c.moveTo(xa + Math.sin(la) * 14, g - 14); c.lineTo(xb + Math.sin(lb) * 14, g - 14); }
    else { c.moveTo(xa + Math.sin(la) * 14, g - 14); c.lineTo(xb + Math.sin(lb) * 4, g - 2); }   // (fallen)
  }
  c.stroke(); c.lineCap = 'butt';
}
function hlwSignArt(c, X) {   // the hand-painted sign at the far end of the bridge: ONE AT A TIME!
  const g = GROUND - 12;
  c.fillStyle = '#6a4e30'; c.fillRect(X - 2, g - 52, 4, 52);
  c.save(); c.translate(X, g - 46); c.rotate(-0.05);
  fillRR(c, -34, -12, 68, 24, 2, '#b89a6a'); c.fillStyle = '#8a6e48'; c.fillRect(-34, -1, 68, 1.4);
  c.fillStyle = 'rgba(80,50,30,0.3)'; c.fillRect(-34, 9, 68, 3);
  if (hlwFontOK()) { text(c, 'ONE AT', 0, -5, { size: 8, color: '#8a2a1a' }); text(c, 'A TIME!', 0, 5, { size: 8, color: '#8a2a1a' }); }
  c.restore();
}
function hlwBitArt(c, x, kind) {   // low things along the back of the fort
  const g = GROUND - 12;
  if (kind === 'pump') {   // an old hand water pump on a wooden platform, a bucket under it
    c.fillStyle = '#7a5e40'; c.fillRect(x - 18, g - 4, 36, 5);
    c.fillStyle = '#4a5a5a'; c.fillRect(x - 4, g - 34, 8, 30); c.fillRect(x - 6, g - 38, 12, 6);
    c.fillRect(x + 3, g - 28, 10, 4); c.strokeStyle = '#3a4848'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 2, g - 36); c.lineTo(x - 18, g - 44); c.stroke();
    c.fillStyle = '#8a8a92'; c.beginPath(); c.moveTo(x + 7, g - 18); c.lineTo(x + 19, g - 18); c.lineTo(x + 17, g - 4); c.lineTo(x + 9, g - 4); c.closePath(); c.fill();
    c.strokeStyle = '#6a6a72'; c.lineWidth = 1; c.beginPath(); c.arc(x + 13, g - 18, 6, Math.PI, 0); c.stroke();
  } else if (kind === 'logs') {   // a woodpile: split logs stacked, an axe in the chopping block
    for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) { const lx = x - 22 + row * 5 + i * 10, ly = g - 5 - row * 9; circle(c, lx, ly, 5, '#8a6440'); circle(c, lx, ly, 3.4, '#c8a070'); circle(c, lx, ly, 1.2, '#8a6440'); }
    fillRR(c, x + 22, g - 12, 14, 12, 2, '#7a5a3a'); c.fillStyle = '#b89870'; c.fillRect(x + 22, g - 12, 14, 2.4);
    c.strokeStyle = '#6a4a2e'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 30, g - 13); c.lineTo(x + 38, g - 32); c.stroke();
    c.fillStyle = '#8a8a92'; c.beginPath(); c.moveTo(x + 26, g - 16); c.lineTo(x + 31, g - 11); c.lineTo(x + 35, g - 17); c.closePath(); c.fill();
  } else if (kind === 'pumpkins') {   // pumpkins and a hay bale
    fillRR(c, x - 24, g - 18, 30, 18, 3, '#d8b860'); c.fillStyle = '#b8984a'; c.fillRect(x - 24, g - 12, 30, 1.4); c.fillRect(x - 24, g - 6, 30, 1.4);
    for (const [px, s] of [[x + 14, 9], [x - 8, 7.5], [x + 26, 6]]) {
      const py = px === x - 8 ? g - 18 - s * 0.8 : g - s * 0.8;
      c.fillStyle = '#d87a24'; c.beginPath(); c.ellipse(px, py, s * 1.2, s * 0.85, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#b05a14'; c.lineWidth = 1; c.beginPath(); c.ellipse(px, py, s * 0.45, s * 0.85, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#4a6a2a'; c.fillRect(px - 1, py - s * 0.85 - 3, 2.2, 4);
    }
  } else {   // a lantern on a tree stump (its glow is live)
    fillRR(c, x - 12, g - 22, 24, 22, 3, '#6a4a30'); c.fillStyle = '#b89470'; c.beginPath(); c.ellipse(x, g - 22, 12, 3, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#8a6a48'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(x, g - 22, 7, 1.8, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#2e2a26'; c.fillRect(x - 5, g - 38, 10, 3); c.fillRect(x - 5, g - 25, 10, 3); c.fillRect(x - 5, g - 38, 1.6, 15); c.fillRect(x + 3.4, g - 38, 1.6, 15);
    c.fillStyle = '#ffd88a'; c.fillRect(x - 3.4, g - 35, 6.8, 10); c.fillStyle = '#fff4c8'; c.fillRect(x - 1, g - 33, 2, 5);
    c.strokeStyle = '#2e2a26'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, g - 39, 4, Math.PI, 0); c.stroke();
  }
}

// The little picture on the journey map (js/story.js), about 26 across, centred on (0, 0), standing on y = 9: two green
// mountain tops with a deep gap between them and a little rope bridge hanging across it.
function drawHollowMapIcon(c) {
  const ink = typeof STORY_INK !== 'undefined' ? STORY_INK : '#4a3420';
  const L = [-14, 9, -10.5, -4, -7, -9.5, -3.5, -6, -2.2, -2.5, -0.6, 7, -0.6, 9], Rt = [0.6, 9, 0.6, 7, 2.2, -2.5, 4, -7.5, 8, -11, 11.5, -5, 14, 9];
  const hill = (pts, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill(); };
  hill(L, '#6a9a5a'); hill(Rt, '#6a9a5a');   // two wooded mountains, the ravine between them
  hill([-14, 9, -10.5, -4, -7, -9.5, -8, -3, -9, 9], '#4e7e44'); hill([0.6, 9, 0.6, 7, 2.2, -2.5, 4, -7.5, 4.6, 0, 3.4, 9], '#4e7e44');   // (their shady sides)
  c.fillStyle = '#d8823a'; circle(c, -6, -3, 1.3); circle(c, 9, -4, 1.3); circle(c, 6.5, 2, 1.1); c.fillStyle = '#c8402a'; circle(c, -4, 1.5, 1.1); circle(c, 10.5, 1.5, 1.1); c.fillStyle = '#e0b040'; circle(c, -8.5, 3, 1.1);   // autumn trees
  c.fillStyle = '#3a6a9a'; c.fillRect(-1.2, 7, 2.4, 2);   // the creek at the bottom
  c.strokeStyle = ink; c.lineWidth = 1; c.lineJoin = 'round'; c.beginPath();
  c.moveTo(-14, 9); for (let i = 2; i < L.length - 2; i += 2) c.lineTo(L[i], L[i + 1]);
  c.moveTo(Rt[2], Rt[3]); for (let i = 4; i < Rt.length; i += 2) c.lineTo(Rt[i], Rt[i + 1]);
  c.stroke(); c.lineJoin = 'miter';
  c.strokeStyle = '#8a5a34'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-3.2, -5.6); c.quadraticCurveTo(0, -3.4, 3.2, -5.6); c.stroke();   // the handrail
  c.lineWidth = 0.5; c.beginPath(); for (const x of [-1.6, 0, 1.6]) { c.moveTo(x, -4.5 + Math.abs(x) * -0.25); c.lineTo(x, -2.3 - Math.abs(x) * 0.35); } c.stroke();
  c.strokeStyle = ink; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3.2, -2.6); c.quadraticCurveTo(0, -0.6, 3.2, -2.6); c.stroke();   // the deck
  c.fillStyle = ink; c.fillRect(-3.9, -6.4, 1.1, 4.2); c.fillRect(2.8, -6.4, 1.1, 4.2);   // the posts
}
