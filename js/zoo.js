'use strict';
// UNCLE BO'S ROADSIDE ZOO (v0.33, fort 13): a ramshackle family-run roadside zoo down South, on a warm, sticky summer
// night. It hooks into THEMES like js/vegas.js and js/bunker.js. (The ANIMAL PENS out on the field, Rosie the rhino and Big
// Bertha the elephant are drawZooPen, drawZooRhino and drawZooElephant in js/fortart.js, for js/pens.js.)
//   backdrop  the sky (a hot, hazy golden afternoon in the day, a warm humid night with a big moon in it), long thin clouds,
//             low hills with a tree line far away (all one picture, made again only when the dark deepens a step or the view
//             changes). Nearer: a line of tall Southern pines and spreading live oaks with Spanish moss hanging off them and
//             Uncle Bo's WATER TOWER (UNCLE BO'S painted on it, a red light blinking on top); then a red barn with PETTING ZOO
//             on its roof, more mossy oaks, a split-rail fence and a string of coloured lights on poles all along the zoo;
//             palmettos in front. (Path2D shapes made once, filled every frame in the colours of the dark.)
//   back      behind the keep the GIFT SHOP: an old mobile home on cinder blocks (TICKETS window, pink plastic flamingos), a
//             giant fiberglass gorilla on its roof in a straw hat holding up a GIFT SHOP sign, and a roadside sign UNCLE BO'S
//             ROADSIDE ZOO with chasing bulbs and a flickering OPEN sign. The fort stands on packed dirt with hay strewn about
//             (a few hay bales, crates and feed sacks along the back, all low). Out on the field the gravel road, grass on
//             both sides, red clay under it; a big live oak with two tire swings, the BAIT & SNACKS stand, a rusty pickup with
//             hay in the back, the billboard SEE THE WORLD'S BIGGEST GATOR! over the old gator pit (empty: BACK SOON), the
//             PETTING ZOO sign, round hay bales and the kiddie train going round and round. Nothing tall in the fort (x 420 to
//             1320), and nothing within 100 px of the animal pens (L.pens: x 1380 and 1900).
//   (Speed: in a software-drawn test the backdrop costs a little less than Las Vegas's or the Mountain Bunker's, the
//   world part about the same as Las Vegas's.)
//   front     fireflies blinking over the field at night (a little fluff drifting in the day). Worked out from the clock.
// drawZooMapIcon(c) = the little picture on the journey map (js/story.js).

const RZ_DIRT = 1200;                      // the fort's packed dirt ends here; the gravel road after it
const RZ_SKYPAR = 0.01, RZ_FAR = 0.035, RZ_MID = 0.08, RZ_NEAR = 0.16;   // parallax: the sky picture, the pines and the water tower, the barn and the lights, the palmettos
const RZ_MOON = [712, 120], RZ_SUN = [250, 170];   // sky picture x, y
const RZ_TOWER = 590;                      // the water tower (far layer x)
const RZ_BARN = 880;                       // the PETTING ZOO barn (mid layer x)
const RZ_SHOP = [-60, 340];                // the gift shop (an old mobile home) behind the keep: left and right end (world x)
const RZ_GORILLA = 214;                    // the fiberglass gorilla on its roof (world x of his middle)
const RZ_SIGN = [436, GROUND - 352];       // the roadside sign: its pole x, the top of its board
const RZ_OAK = 1612;                       // the big live oak with the tire swings (trunk x; its crown stays right of x 1480, clear of Rosie's pen)
const RZ_SWINGS = [[1566, 107, 62, 0], [1652, 100, 58, 1.9]];   // tire swings: x, where the limb is (above the oak's foot), rope length, phase
const RZ_BAIT = 1712;                      // the BAIT & SNACKS stand (its middle)
const RZ_TRUCK = 2104;                     // the rusty pickup (its middle)
const RZ_BOARD = 2282;                     // the billboard (its middle), the gator pit under it
const RZ_PET = 2474;                       // the PETTING ZOO sign
const RZ_TRAIN = [2592, 58];               // the kiddie train's track: its middle, how far it goes each way
const RZ_BALES = [[2410, 1]];               // round hay bales out on the field: x, a second one on top
const RZ_FORTBITS = [[604, 'hay'], [714, 'crates'], [826, 'sacks'], [962, 'hay2'], [1088, 'crate']];   // low things along the back of the fort (in the gaps)
const RZ_SKY = [[0, [62, 116, 186], [6, 8, 26]], [0.42, [118, 168, 212], [16, 20, 54]], [0.7, [202, 210, 200], [34, 34, 80]],
  [0.86, [244, 214, 162], [64, 48, 94]], [1, [252, 196, 136], [94, 64, 92]]];   // the sky: [where, day, night]
const RZ_PALS = {   // [day, night]
  hill: [[164, 180, 168], [34, 36, 70]], hillTree: [[132, 156, 138], [24, 28, 56]], cloud: [[255, 248, 232], [92, 86, 132]],
  far: [[100, 132, 112], [16, 22, 42]], farMoss: [[156, 168, 146], [46, 52, 74]],
  mid: [[62, 92, 68], [11, 17, 30]], midMoss: [[130, 144, 118], [38, 44, 62]],
  near: [[38, 60, 40], [6, 10, 18]], haze: [[246, 220, 176], [74, 62, 104]],
  pole: [[96, 74, 54], [20, 18, 28]], wire: [[60, 50, 42], [12, 12, 20]],
};
const RZ_PAL = {}, RZ_SPR = {}, RZ_GL = {};
let RZ_GC = null, RZ_GN = -1, RZ_SKYC = null, RZ_GLC = null, RZ_MOONC = null;
const rzMix = (a, b, k) => `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
const rzWrap = (v, span) => ((v % span) + span) % span;
const rzFontOK = () => !document.fonts || !document.fonts.check || document.fonts.check('12px ' + FONT);

function rzGrads(c, n) {   // the far colours: worked out again only when the canvas or the dark changes (21 steps)
  const k = Math.round(clamp(n, 0, 1) * 20);
  if (RZ_GC === c && RZ_GN === k) return;
  RZ_GC = c; RZ_GN = k;
  for (const key in RZ_PALS) RZ_PAL[key] = rzMix(RZ_PALS[key][0], RZ_PALS[key][1], k / 20);
}
function rzGlow(c, x, y, rx, ry, a, rgb) {   // a soft light in any colour (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  if (RZ_GLC !== c) { RZ_GLC = c; for (const k in RZ_GL) delete RZ_GL[k]; }   // (gradients belong to one canvas)
  let gr = RZ_GL[rgb];
  if (!gr) { gr = RZ_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
// A picture that never changes, drawn once at twice the size into a little canvas and stamped from there (like vgStamp in
// js/vegas.js): the picture called key covers the box (x - ox, y - oy, w, h); draw(g, a, b, d) draws it there.
// (Pictures with writing on them wait until the game's font has loaded: until then they're drawn straight.)
function rzStamp(c, key, x, y, w, h, ox, oy, draw, a, b, d) {
  let cv = RZ_SPR[key];
  if (!cv) {
    if (!rzFontOK()) { draw(c, a, b, d); return; }
    cv = RZ_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, a, b, d);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
// A day picture and a night one, faded between (for the far and middle layers, where the dark isn't laid over them).
function rzStamp2(c, key, x, y, w, h, ox, oy, draw, n) {
  if (n < 0.98) rzStamp(c, key + 0, x, y, w, h, ox, oy, draw, x, 0);
  if (n > 0.02) { c.globalAlpha = n; rzStamp(c, key + 1, x, y, w, h, ox, oy, draw, x, 1); c.globalAlpha = 1; }
}
// Shapes added to a Path2D always go round the same way (so overlapping ones join up instead of cutting holes).
function rzPoly(P, pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i += 2) { const j = (i + 2) % pts.length; a += pts[i] * pts[j + 1] - pts[j] * pts[i + 1]; }
  if (a < 0) { const q = []; for (let i = pts.length - 2; i >= 0; i -= 2) q.push(pts[i], pts[i + 1]); pts = q; }
  P.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) P.lineTo(pts[i], pts[i + 1]); P.closePath();
}
const rzOval = (P, x, y, rx, ry) => { P.moveTo(x + rx, y); P.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); };

// ---- Trees (made once into Path2D: the body, and the Spanish moss hanging off it) ------------------------------------
// A live oak: a short thick trunk, big limbs reaching out sideways, a wide low crown of lumps, moss hanging under it.
function rzOakPath(P, M, r, x, base, h, w) {
  const tw = Math.max(3, h * 0.1), th = h * 0.38, ty = base - th;
  rzPoly(P, [x - tw * 0.9, base, x - tw * 0.45, base - th * 0.5, x - tw * 0.4, ty, x + tw * 0.4, ty, x + tw * 0.5, base - th * 0.5, x + tw * 0.9, base]);
  for (const s of [-1, 1]) rzPoly(P, [x, ty + tw * 0.5, x + s * w * 0.22, ty - h * 0.06, x + s * w * 0.44, ty - h * 0.1, x + s * w * 0.44, ty - h * 0.1 - tw * 0.45, x + s * w * 0.2, ty - h * 0.06 - tw * 0.5, x, ty - tw * 0.4]);
  const n = 7 + ((r() * 3) | 0);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), cx = x + (u - 0.5) * w * 0.86, dome = Math.sin(u * Math.PI);
    const cy = ty - h * 0.14 - dome * h * 0.3 + r() * h * 0.05, rx = w * (0.11 + r() * 0.06), ry = h * (0.12 + r() * 0.06);
    rzOval(P, cx, cy, rx, ry);
    for (let k = 0; k < 3; k++) {   // moss
      const mx = cx + (r() - 0.5) * rx * 1.5, my = cy + ry * 0.5, len = h * (0.1 + r() * 0.2), wd = 1 + r() * 2 + h * 0.008;
      rzPoly(M, [mx - wd, my, mx - wd * 0.6, my + len * 0.5, mx + (r() - 0.5) * 2, my + len, mx + wd * 0.5, my + len * 0.6, mx + wd, my]);
    }
  }
}
// A tall Southern pine: a long bare trunk, a tufty crown up top.
function rzPinePath(P, r, x, base, h) {
  const tw = Math.max(1.4, h * 0.035);
  P.rect(x - tw / 2, base - h * 0.74, tw, h * 0.74);
  for (let k = 0; k < 7; k++) {
    const y = base - h * (0.58 + r() * 0.36), s = k % 2 ? 1 : -1, dx = s * h * (0.03 + r() * 0.12), rx = h * (0.045 + r() * 0.05), ry = h * (0.035 + r() * 0.025);
    rzOval(P, x + dx, y, rx, ry);
    rzPoly(P, [x, y + 3, x + dx, y + 1, x + dx, y - 1, x, y - 1]);
  }
  rzOval(P, x, base - h * 0.97, h * 0.05, h * 0.045);
}
// A palmetto: a fan of stiff spiky leaves.
function rzPalmettoPath(P, x, base, s, r) {
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI + 0.25 + i * (Math.PI - 0.5) / 8 + (r() - 0.5) * 0.12, len = s * (0.75 + r() * 0.35), ca = Math.cos(a), sa = Math.sin(a);
    rzPoly(P, [x - sa * 2.4, base + ca * 2.4, x + ca * len, base + sa * len * 0.9, x + sa * 2.4, base - ca * 2.4]);
  }
}

// ---- Far away (screen space) ----------------------------------------------------------------------------------------
// The sky, the sun and the moon, the clouds and the low hills don't change while the dark stays the same, so they're drawn
// into one picture at the screen's own resolution (again when the dark deepens a step or the view changes) and copied onto
// the screen pixel for pixel (like vgSky in js/vegas.js). It slides by at RZ_SKYPAR.
function rzSky(c, L, bg, camX, n) {
  const k = Math.round(clamp(n, 0, 1) * 20), m = c.getTransform(), sc = m.a, span = W + 40 + Math.ceil(RZ_SKYPAR * L.worldW);
  let S = RZ_SKYC;
  if (!S || S.k !== k || S.sc !== sc || S.span !== span || S.bg !== bg) {
    const cv = S && S.sc === sc && S.span === span ? S.cv : document.createElement('canvas');
    cv.width = Math.ceil(span * sc); cv.height = Math.ceil((GROUND + 16) * sc);
    rzSkyArt(cv.getContext('2d'), bg, k / 20, sc);
    S = RZ_SKYC = { cv, k, sc, span, bg };
  }
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(S.cv, Math.round(m.e - camX * RZ_SKYPAR * sc), Math.round(m.f - 10 * sc));
  c.restore();
}
function rzSkyArt(g, bg, u, sc) {   // (u = how dark: 0 day, 1 night)
  g.setTransform(sc, 0, 0, sc, 0, 10 * sc);
  const wd = g.canvas.width / sc + 2, P = {};
  for (const key of ['hill', 'hillTree', 'cloud', 'haze']) P[key] = rzMix(RZ_PALS[key][0], RZ_PALS[key][1], u);
  const sky = g.createLinearGradient(0, 0, 0, GROUND);
  for (const [at, d, nt] of RZ_SKY) sky.addColorStop(at, rzMix(d, nt, u));
  g.fillStyle = sky; g.fillRect(0, -10, wd, GROUND + 18);
  if (u < 0.98) {   // the hazy afternoon sun
    const [sx, sy] = RZ_SUN, a = 1 - u, gr = g.createRadialGradient(sx, sy, 0, sx, sy, 220);
    gr.addColorStop(0, `rgba(255,252,236,${a})`); gr.addColorStop(0.11, `rgba(255,246,214,${0.95 * a})`); gr.addColorStop(0.16, `rgba(255,232,180,${0.45 * a})`);
    gr.addColorStop(0.4, `rgba(255,220,160,${0.18 * a})`); gr.addColorStop(1, 'rgba(255,210,150,0)');
    g.fillStyle = gr; g.fillRect(sx - 220, sy - 220, 440, 440);
  }
  const [mx, my] = RZ_MOON, ma = 0.08 + 0.92 * u;   // the big moon (a pale ghost of it in the day), a humid ring round it at night
  const hal = g.createRadialGradient(mx, my, 40, mx, my, 170);
  hal.addColorStop(0, `rgba(255,240,200,${0.26 * ma})`); hal.addColorStop(0.35, `rgba(255,236,196,${0.1 * ma})`); hal.addColorStop(1, 'rgba(255,230,190,0)');
  g.fillStyle = hal; g.fillRect(mx - 170, my - 170, 340, 340);
  if (!RZ_MOONC) {   // the moon itself, drawn once (so it fades in as one piece, craters and all)
    const m = RZ_MOONC = document.createElement('canvas'); m.width = m.height = 216; const q = m.getContext('2d'); q.scale(2, 2); q.translate(54, 54);
    circle(q, 0, 0, 52, '#fbf1d2');
    q.fillStyle = '#ecdcb0'; circle(q, -16, -12, 10); circle(q, 18, 14, 8); circle(q, 10, -24, 5); circle(q, -22, 18, 4.6); circle(q, 26, -4, 3.6);
    q.fillStyle = 'rgba(255,255,255,0.35)'; circle(q, -6, 26, 3);
  }
  g.globalAlpha = ma; g.drawImage(RZ_MOONC, mx - 54, my - 54, 108, 108);
  g.globalAlpha = 0.07 * u; g.strokeStyle = '#ffe8b8'; g.lineWidth = 6; g.beginPath(); g.arc(mx, my, 116, 0, Math.PI * 2); g.stroke();
  g.globalAlpha = 1;
  g.fillStyle = P.cloud;   // long thin clouds (one passing in front of the moon)
  for (const [cx, cy, cw, a] of bg.clouds) {
    g.globalAlpha = a * (0.55 + 0.15 * u); g.beginPath();
    for (let i = 0; i < 5; i++) { const k = i / 4; g.ellipse(cx + (k - 0.5) * cw * 0.8, cy - Math.sin(k * Math.PI) * 4, cw * 0.22, 4 + Math.sin(k * Math.PI) * 3, 0, 0, Math.PI * 2); }
    g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = P.haze;   // humid haze low down (bands, cheaper than a gradient)
  for (let i = 0; i < 4; i++) { g.globalAlpha = 0.08 + i * 0.06; g.fillRect(0, GROUND - 150 + i * 30, wd, 30 + (i === 3 ? 60 : 0)); }
  g.globalAlpha = 1;
  g.fillStyle = P.hill; g.fill(bg.hills);
  g.fillStyle = P.hillTree; g.fill(bg.hillTrees);
}
function rzHills(r, span) {   // low rolling hills far away with a tree line on them (sky picture x)
  const P = new Path2D(), T = new Path2D(), s1 = r() * 9, s2 = r() * 9, top = x => GROUND - 62 - 18 * Math.sin(x * 0.006 + s1) - 9 * Math.sin(x * 0.017 + s2);
  P.moveTo(-20, GROUND + 20);
  for (let x = -20; x <= span + 20; x += 10) P.lineTo(x, top(x));
  P.lineTo(span + 20, GROUND + 20); P.closePath();
  for (let x = -10; x < span + 10; x += 5 + r() * 5) { const y = top(x), rr = 3 + r() * 5; T.moveTo(x + rr, y + 2); T.arc(x, y + 2, rr, 0, Math.PI * 2); }
  T.rect(-20, GROUND - 40, span + 40, 60);
  return { P, T };
}

// Uncle Bo's water tower (far layer; X = its middle, standing on the far ground): four legs with cross braces, a ladder, a
// catwalk round the bottom of the tank, the tank with UNCLE BO'S hand-painted on it (rust running down from the letters), a
// cone roof. (night: the darker version; its red light on top is drawn live.)
function rzTowerArt(c, X, night) {
  const g = GROUND - 30, top = g - 176, leg = night ? '#2c3448' : '#7c8a90', legDk = night ? '#222a3a' : '#66747a';
  const tank = night ? '#4a5878' : '#a4b4ba', tankDk = night ? '#3a4664' : '#8698a0', tankLt = night ? '#5c6c90' : '#bccacc', roof = night ? '#3c4868' : '#8496a0';
  c.strokeStyle = leg; c.lineWidth = 4;
  c.beginPath(); c.moveTo(X - 46, g); c.lineTo(X - 32, top); c.moveTo(X + 46, g); c.lineTo(X + 32, top); c.stroke();
  c.lineWidth = 3; c.strokeStyle = legDk; c.beginPath(); c.moveTo(X - 14, g); c.lineTo(X - 10, top); c.moveTo(X + 14, g); c.lineTo(X + 10, top); c.stroke();
  c.lineWidth = 1.2; c.strokeStyle = leg; c.beginPath();
  for (let k = 0; k < 4; k++) {
    const y0 = g - k * 44, y1 = y0 - 44, w0 = 46 - k * 3.5, w1 = 46 - (k + 1) * 3.5;
    c.moveTo(X - w0, y0); c.lineTo(X + w1, y1); c.moveTo(X + w0, y0); c.lineTo(X - w1, y1); c.moveTo(X - w1, y1); c.lineTo(X + w1, y1);
  }
  c.stroke();
  c.strokeStyle = legDk; c.lineWidth = 1; c.beginPath(); c.moveTo(X + 4, g); c.lineTo(X + 4, top - 6); c.moveTo(X + 10, g); c.lineTo(X + 10, top - 6);   // the ladder
  for (let y = g - 6; y > top; y -= 6) { c.moveTo(X + 4, y); c.lineTo(X + 10, y); }
  c.stroke();
  const ty = top - 58;   // the tank
  c.fillStyle = tank; c.beginPath(); c.moveTo(X - 58, ty); c.lineTo(X + 58, ty); c.lineTo(X + 58, top - 8); c.quadraticCurveTo(X, top + 12, X - 58, top - 8); c.closePath(); c.fill();
  c.fillStyle = tankDk; c.beginPath(); c.moveTo(X + 34, ty); c.lineTo(X + 58, ty); c.lineTo(X + 58, top - 8); c.quadraticCurveTo(X + 48, top - 2, X + 34, top); c.closePath(); c.fill();
  c.fillStyle = tankLt; c.fillRect(X - 46, ty + 2, 8, 46);
  c.strokeStyle = tankDk; c.lineWidth = 1; c.beginPath(); for (const y of [ty + 16, ty + 34]) { c.moveTo(X - 58, y); c.lineTo(X + 58, y); } c.stroke();
  c.fillStyle = night ? 'rgba(90,40,30,0.5)' : 'rgba(150,80,40,0.45)';   // rust streaks
  for (const [dx, h] of [[-30, 22], [-8, 30], [14, 18], [36, 26]]) c.fillRect(X + dx, ty + 30, 2, h);
  c.save(); c.translate(X - 2, ty + 25); c.rotate(-0.04);   // the hand-painted name
  text(c, "UNCLE BO'S", 0, 0, { size: 15, color: night ? '#c8584a' : '#c8483a', stroke: night ? '#d8d0c0' : '#f2ece0', lw: 4 });
  c.restore();
  c.fillStyle = night ? '#2a3448' : '#6e7e86'; c.fillRect(X - 64, top - 4, 128, 3);   // the catwalk and its railing
  c.strokeStyle = night ? '#2a3448' : '#6e7e86'; c.lineWidth = 1; c.beginPath(); c.moveTo(X - 64, top - 14); c.lineTo(X + 64, top - 14);
  for (let x = X - 64; x <= X + 64; x += 8) { c.moveTo(x, top - 14); c.lineTo(x, top - 3); }
  c.stroke();
  poly(c, [X - 62, ty + 1, X, ty - 30, X + 62, ty + 1], roof);   // the cone roof
  poly(c, [X, ty - 30, X + 62, ty + 1, X + 20, ty + 1], night ? '#323c58' : '#7a8c94');
  c.fillStyle = night ? '#2a3448' : '#5a6870'; c.fillRect(X - 1, ty - 40, 2, 11);
}
// The red barn with PETTING ZOO painted on its roof (middle layer, X = its middle).
function rzBarnArt(c, X, night) {
  const g = GROUND - 22, red = night ? '#44223a' : '#a4523e', redDk = night ? '#361a2e' : '#8a4232', trim = night ? '#7a7a92' : '#ece4d4', roof = night ? '#2a2a40' : '#5e5250';
  c.fillStyle = red; c.fillRect(X - 62, g - 70, 124, 70);
  c.fillStyle = redDk; for (let x = X - 56; x < X + 62; x += 9) c.fillRect(x, g - 70, 1.6, 70);
  poly(c, [X - 72, g - 68, X - 52, g - 104, X, g - 124, X + 52, g - 104, X + 72, g - 68], roof);
  poly(c, [X - 66, g - 72, X - 48, g - 102, X, g - 120, X + 48, g - 102, X + 66, g - 72], night ? '#34344c' : '#6e5c58');
  c.save(); c.translate(X, g - 92); c.rotate(-0.02);
  text(c, 'PETTING', -2, -8, { size: 10, color: trim }); text(c, 'ZOO', 2, 6, { size: 12, color: trim });
  c.restore();
  c.fillStyle = trim; c.fillRect(X - 26, g - 46, 52, 46);
  c.fillStyle = red; c.fillRect(X - 22, g - 42, 21, 42); c.fillRect(X + 1, g - 42, 21, 42);
  c.strokeStyle = trim; c.lineWidth = 2.4; c.beginPath();
  c.moveTo(X - 22, g - 42); c.lineTo(X - 1, g); c.moveTo(X - 1, g - 42); c.lineTo(X - 22, g); c.moveTo(X + 1, g - 42); c.lineTo(X + 22, g); c.moveTo(X + 22, g - 42); c.lineTo(X + 1, g); c.stroke();
  c.fillStyle = night ? '#1a1a2a' : '#3a2a22'; c.fillRect(X - 10, g - 64, 20, 14);   // the hay loft door
  c.fillStyle = night ? '#6a5a2a' : '#e2c25a'; c.fillRect(X - 8, g - 56, 16, 6);
  c.strokeStyle = night ? '#2a2a3a' : '#3a3030'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(X, g - 124); c.lineTo(X, g - 140); c.moveTo(X - 6, g - 134); c.lineTo(X + 6, g - 134); c.stroke();   // a weathervane rooster
  poly(c, [X - 5, g - 140, X + 6, g - 141, X + 8, g - 146, X + 3, g - 144, X - 2, g - 149, X - 6, g - 144], night ? '#2a2a3a' : '#3a3030');
}
// The string of coloured lights all along the zoo (middle layer, made once): poles, sagging wires, bulbs in five colours.
const RZ_BULBS = ['#ff5a4a', '#ffd23f', '#5ae06a', '#4ab0ff', '#ff9a3a'];
const RZ_BULBRGB = ['255,90,74', '255,210,63', '90,224,106', '74,176,255', '255,154,58'];
function rzLights(r, span) {
  const poles = new Path2D(), wire = new Path2D(), bulbs = RZ_BULBS.map(() => new Path2D()), glows = RZ_BULBS.map(() => new Path2D());
  const g = GROUND - 26, pts = [];
  for (let x = -60; x < span + 260; x += 210 + r() * 70) pts.push([x, g - 128 - r() * 16]);
  let n = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i];
    poles.rect(x - 1.6, y - 4, 3.2, g - y + 4); poles.rect(x - 6, y - 4, 12, 2);
    if (i === pts.length - 1) break;
    const [x2, y2] = pts[i + 1], mx = (x + x2) / 2, my = (y + y2) / 2 + 30;
    wire.moveTo(x, y); wire.quadraticCurveTo(mx, my, x2, y2);
    const m = Math.round((x2 - x) / 15);
    for (let k = 1; k < m; k++) {
      const u = k / m, bx = (1 - u) * (1 - u) * x + 2 * u * (1 - u) * mx + u * u * x2, by = (1 - u) * (1 - u) * y + 2 * u * (1 - u) * my + u * u * y2 + 3, j = n++ % 5;
      rzOval(bulbs[j], bx, by, 1.8, 2.4); rzOval(glows[j], bx, by + 0.5, 5.5, 5.5);
    }
  }
  return { poles, wire, bulbs, glows };
}

// ---- Close by (world space) -------------------------------------------------------------------------------------------
// The gift shop behind the keep: an old single-wide mobile home on cinder blocks, cream on top and turquoise below with a
// brown stripe, rust and patches, a door with tin steps, the TICKETS window under a striped awning, GIFTS on the door, a
// window unit air conditioner, a satellite dish, pink plastic flamingos in front. (Its windows light up at night: live.)
const RZ_SHOPWIN = [[182, 220, 30], [262, 300, 26], [350, 390, 26]];   // windows: left, right, height (from the top of the body)
function rzShopArt(c) {
  const g = GROUND - 10, [a, b] = RZ_SHOP, top = g - 94, bot = g - 14;
  c.fillStyle = '#7a7a7a'; for (let x = a + 14; x < b - 10; x += 52) { c.fillRect(x, bot, 16, 14); c.fillStyle = '#5e5e5e'; c.fillRect(x + 7, bot + 2, 2, 10); c.fillStyle = '#7a7a7a'; }   // cinder blocks
  c.fillStyle = 'rgba(30,20,10,0.35)'; c.fillRect(a + 4, bot, b - a - 8, 3);
  fillRR(c, a, top, b - a, bot - top, 8, '#efe4c6');
  c.fillStyle = '#5ea8a2'; c.fillRect(a, top + 46, b - a, bot - top - 46);   // turquoise below
  c.fillStyle = '#7a4a2e'; c.fillRect(a, top + 42, b - a, 5);   // the stripe
  c.fillStyle = 'rgba(120,90,60,0.12)'; for (let x = a + 6; x < b; x += 7) c.fillRect(x, top + 3, 1.4, bot - top - 4);   // the ribbed siding
  c.fillStyle = 'rgba(160,80,40,0.4)'; for (const [x, h] of [[a + 30, 20], [a + 118, 26], [a + 214, 18], [b - 30, 22]]) c.fillRect(x, top + 47, 2, h);
  fillRR(c, a + 30, top + 56, 34, 20, 2, '#c8ccc4'); c.fillStyle = '#9aa09a'; c.fillRect(a + 34, top + 60, 26, 1.4); c.fillRect(a + 34, top + 64, 26, 1.4);   // a patch of tin
  fillRR(c, a - 4, top - 6, b - a + 8, 9, 4, '#d8d0b8'); c.fillStyle = '#b8ae96'; c.fillRect(a, top + 1, b - a, 2);   // the roof
  c.fillStyle = 'rgba(150,80,40,0.35)'; c.fillRect(a + 40, top - 5, 30, 4); c.fillRect(a + 200, top - 5, 44, 4);
  // the door (GIFTS painted on it) and its tin steps
  const dx = a + 132;
  fillRR(c, dx, top + 18, 26, bot - top - 18, 2, '#d8d0b4'); fillRR(c, dx + 3, top + 21, 20, bot - top - 21, 1, '#b8463a');
  fillRR(c, dx + 7, top + 26, 12, 10, 2, '#3a4a5a'); circle(c, dx + 20, top + 52, 1.6, '#e8d070');
  c.save(); c.translate(dx + 13, top + 46); c.rotate(-Math.PI / 2); text(c, 'GIFTS', 0, 0, { size: 7, color: '#fbe8b0' }); c.restore();
  c.fillStyle = '#9a9e9a'; c.fillRect(dx - 6, bot, 38, 4); c.fillRect(dx - 2, bot + 4, 30, 4); c.fillRect(dx + 2, bot + 8, 22, 4);
  c.strokeStyle = '#6a6e6a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(dx + 34, bot + 12); c.lineTo(dx + 34, bot - 14); c.lineTo(dx + 26, bot - 18); c.stroke();   // the handrail
  for (const [w0, w1, wh] of RZ_SHOPWIN) {   // the windows (dark in the day)
    fillRR(c, a + w0 - 3, top + 12, w1 - w0 + 6, wh + 6, 2, '#a09a86');
    c.fillStyle = '#3a4a5e'; c.fillRect(a + w0, top + 15, w1 - w0, wh); c.fillStyle = 'rgba(200,220,240,0.25)'; c.fillRect(a + w0 + 3, top + 17, 4, wh - 4);
    c.fillStyle = '#a09a86'; c.fillRect(a + (w0 + w1) / 2 - 1, top + 15, 2, wh);
  }
  // the TICKETS window: a striped awning over it, a hand-painted sign above, a little counter
  const tx = a + 76;
  fillRR(c, tx - 3, top + 12, 44, 36, 2, '#a09a86'); c.fillStyle = '#3a4a5e'; c.fillRect(tx, top + 15, 38, 30);
  c.fillStyle = 'rgba(200,220,240,0.25)'; c.fillRect(tx + 3, top + 17, 4, 26); c.fillStyle = '#a09a86'; c.fillRect(tx + 8, top + 38, 22, 7);   // (the little hole you pay through)
  c.fillStyle = '#5a3a24'; c.fillRect(tx - 6, top + 46, 50, 5);   // the counter
  for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#f4f0e4' : '#d0402e'; poly(c, [tx - 8 + i * 8.6, top + 2, tx + 0.6 + i * 8.6, top + 2, tx + 1.6 + i * 8.6, top + 12, tx - 7 + i * 8.6, top + 12]); }
  c.fillStyle = '#d0402e'; c.beginPath(); for (let i = 0; i < 6; i++) c.arc(tx - 3 + i * 8.6, top + 12, 4.3, 0, Math.PI); c.fill();
  c.save(); c.translate(tx + 18, top - 18); c.rotate(-0.05); fillRR(c, -30, -8, 60, 16, 2, '#f6ecd0'); c.strokeStyle = '#6a4a2a'; c.lineWidth = 1.4; rr(c, -30, -8, 60, 16, 2); c.stroke();
  text(c, 'TICKETS', 0, 0.5, { size: 9, color: '#2a6a8a' }); c.restore();
  c.fillStyle = '#5a3a24'; c.fillRect(tx - 6, top - 10, 2, 10); c.fillRect(tx + 40, top - 10, 2, 10);
  fillRR(c, a + 232, top + 15, 30, 22, 2, '#c8c8bc'); c.fillStyle = '#8a8e88'; for (let y = top + 18; y < top + 35; y += 3) c.fillRect(a + 235, y, 24, 1.4);   // the window air conditioner (dripping)
  c.save(); c.translate(a + 270, top - 6); c.rotate(-0.5);   // the satellite dish (no name on it)
  c.fillStyle = '#c8c8c0'; c.beginPath(); c.ellipse(0, -10, 12, 6, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#8a8a84'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -10); c.lineTo(10, -20); c.moveTo(0, -4); c.lineTo(0, 4); c.stroke();
  c.restore();
  for (const [fx, f] of [[a + 66, 1], [a + 112, -1]]) rzFlamingo(c, fx, g + 6, f);
}
function rzFlamingo(c, x, y, f) {   // a pink plastic lawn flamingo on wire legs
  c.save(); c.translate(x, y); c.scale(f, 1);
  c.strokeStyle = '#4a4a4a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-1, 0); c.lineTo(0, -16); c.moveTo(3, 0); c.lineTo(1, -16); c.stroke();
  c.fillStyle = '#f26aa0'; c.beginPath(); c.ellipse(0, -21, 9, 6, -0.2, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#d64a86'; c.beginPath(); c.ellipse(-3, -21, 5, 3.4, -0.3, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#f26aa0'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(6, -24); c.quadraticCurveTo(12, -30, 8, -36); c.quadraticCurveTo(5, -42, 9, -43); c.stroke(); c.lineCap = 'butt';
  circle(c, 9.5, -43, 3, '#f26aa0'); poly(c, [11.5, -44, 16, -41, 12, -40], '#2a2a2a'); circle(c, 10, -44, 0.8, '#1a1a1a');
  c.restore();
}
// The giant fiberglass gorilla on the gift shop's roof (x = his middle, y = the roof he stands on): glossy black paint (a
// little faded), a big friendly grin, a straw hat, holding a GIFT SHOP sign up over his head. About 190 tall.
function rzGorillaArt(c, x, y) {
  const fur = '#2c2a30', furLt = '#4a4652', skin = '#5e5258', skinLt = '#7a6c72', gl = 'rgba(255,255,255,0.28)';
  c.save(); c.translate(x, y);
  fillRR(c, -40, -6, 80, 6, 2, '#6a5a4a');   // the plank he's bolted to
  for (const s of [-1, 1]) {   // legs
    c.fillStyle = fur; c.beginPath(); c.moveTo(s * 8, -70); c.quadraticCurveTo(s * 30, -60, s * 28, -30); c.lineTo(s * 30, -6); c.lineTo(s * 12, -6); c.quadraticCurveTo(s * 10, -40, s * 4, -60); c.closePath(); c.fill();
    fillRR(c, s > 0 ? 8 : -34, -12, 26, 9, 4, skin);   // feet
  }
  c.fillStyle = fur; c.beginPath(); c.moveTo(-32, -66); c.quadraticCurveTo(-40, -120, -26, -138); c.lineTo(26, -138); c.quadraticCurveTo(40, -120, 32, -66); c.quadraticCurveTo(0, -52, -32, -66); c.closePath(); c.fill();   // the body
  c.fillStyle = skin; c.beginPath(); c.ellipse(0, -100, 20, 26, 0, 0, Math.PI * 2); c.fill();   // the chest
  c.strokeStyle = skinLt; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-12, -110); c.quadraticCurveTo(0, -104, 12, -110); c.moveTo(-10, -96); c.quadraticCurveTo(0, -91, 10, -96); c.stroke();
  for (const s of [-1, 1]) {   // arms up, holding the sign
    c.fillStyle = fur; c.beginPath(); c.moveTo(s * 24, -136); c.quadraticCurveTo(s * 50, -140, s * 52, -166); c.lineTo(s * 46, -192); c.lineTo(s * 32, -190); c.quadraticCurveTo(s * 36, -160, s * 16, -128); c.closePath(); c.fill();
    fillRR(c, s * 39 - 9, -200, 18, 14, 6, skin);   // hands
  }
  c.fillStyle = fur; c.beginPath(); c.ellipse(0, -150, 21, 20, 0, 0, Math.PI * 2); c.fill();   // the head
  c.beginPath(); c.ellipse(0, -164, 14, 9, 0, 0, Math.PI * 2); c.fill();   // (the crest)
  c.fillStyle = skin; c.beginPath(); c.ellipse(0, -144, 15, 13, 0, 0, Math.PI * 2); c.fill();   // the face
  c.fillStyle = skinLt; c.beginPath(); c.ellipse(0, -138, 11, 7, 0, 0, Math.PI * 2); c.fill();   // the muzzle
  c.fillStyle = '#1a181c'; c.fillRect(-11, -155, 22, 3);   // the brow
  circle(c, -6, -150, 2.6, '#f4f0e8'); circle(c, 6, -150, 2.6, '#f4f0e8'); circle(c, -5.5, -150, 1.3, '#1a1a1a'); circle(c, 6.5, -150, 1.3, '#1a1a1a');   // painted eyes, a bit wonky
  c.fillStyle = '#1a181c'; circle(c, -3, -141, 1.4); circle(c, 3, -141, 1.4);
  c.fillStyle = '#6a2a2a'; c.beginPath(); c.moveTo(-8, -136); c.quadraticCurveTo(0, -128, 8, -136); c.closePath(); c.fill();   // a big grin
  c.fillStyle = '#f4f0e8'; c.fillRect(-6, -136, 12, 2);
  // the straw hat
  c.fillStyle = '#d8b85a'; c.beginPath(); c.ellipse(0, -166, 30, 6, -0.06, 0, Math.PI * 2); c.fill();
  fillRR(c, -15, -184, 30, 18, 6, '#e2c46a'); c.fillStyle = '#b8402e'; c.fillRect(-15, -172, 30, 4);
  c.strokeStyle = '#b8984a'; c.lineWidth = 0.8; c.beginPath(); for (let k = -12; k <= 12; k += 4) { c.moveTo(k, -183); c.lineTo(k + 1, -168); } c.stroke();
  c.fillStyle = gl; c.beginPath(); c.ellipse(-14, -100, 4, 18, 0.2, 0, Math.PI * 2); c.ellipse(-9, -156, 5, 3, -0.4, 0, Math.PI * 2); c.ellipse(-42, -160, 2.4, 12, 0.3, 0, Math.PI * 2); c.fill();   // the shine of the fiberglass
  c.fillStyle = 'rgba(220,220,230,0.12)'; c.beginPath(); c.ellipse(20, -80, 6, 12, 0, 0, Math.PI * 2); c.fill();   // (paint wearing off)
  // the GIFT SHOP sign he holds up
  c.save(); c.translate(0, -212); c.rotate(0.03);
  c.fillStyle = '#5a3a24'; c.fillRect(-46, 6, 4, 12); c.fillRect(42, 6, 4, 12);
  fillRR(c, -60, -20, 120, 30, 3, '#f2d64a'); c.strokeStyle = '#8a5a2a'; c.lineWidth = 2; rr(c, -60, -20, 120, 30, 3); c.stroke();
  text(c, 'GIFT SHOP', 0, -4, { size: 15, color: '#c83a2a' });
  c.fillStyle = '#2a6a3a'; c.fillRect(-52, 5, 104, 1.6);
  c.restore();
  c.restore();
}
// The roadside sign behind the keep (RZ_SIGN = its pole x, the top of its board): a tall pole, a board UNCLE BO'S
// ROADSIDE ZOO with bulbs all round it (chasing: live), a little EXOTIC ANIMALS plank, and an OPEN sign hanging under it on
// chains (lit, flickering now and then: live).
const RZ_SIGNBOX = [-100, 0, 200, 62];   // the board, from the pole x and the board's top: x, y, w, h
function rzSignArt(c) {
  const [px, y] = RZ_SIGN, g = GROUND, [bx, by, bw, bh] = RZ_SIGNBOX;
  c.fillStyle = '#5a4a3a'; c.fillRect(px - 4, y + bh, 8, g - y - bh); c.fillStyle = '#6e5c48'; c.fillRect(px - 4, y + bh, 2.4, g - y - bh);
  c.strokeStyle = '#4a4048'; c.lineWidth = 1; c.beginPath(); c.moveTo(px - 30, y + bh + 2); c.lineTo(px - 30, y + bh + 30); c.moveTo(px + 30, y + bh + 2); c.lineTo(px + 30, y + bh + 30); c.stroke();   // the OPEN sign's chains
  fillRR(c, px + bx - 6, y + by - 6, bw + 12, bh + 12, 6, '#2a2030');   // the board: a dark frame for the bulbs
  fillRR(c, px + bx + 4, y + by + 4, bw - 8, bh - 8, 3, '#f6e8c0');
  c.fillStyle = '#e8d6a6'; c.fillRect(px + bx + 4, y + by + bh - 18, bw - 8, 14);
  text(c, "UNCLE BO'S", px, y + 22, { size: 20, color: '#c8302a', stroke: '#2a2030', lw: 1.6 });
  text(c, 'ROADSIDE ZOO', px, y + bh - 11, { size: 11, color: '#2a6a8a' });
  c.fillStyle = '#e8a83a'; c.beginPath(); nsStarPath(c, px + bx + 16, y + 22, 7, 2.8); nsStarPath(c, px + bx + bw - 16, y + 22, 7, 2.8); c.fill();   // (nsStarPath: js/fortart.js)
  c.save(); c.translate(px + 58, y - 6); c.rotate(0.12);   // a plank nailed on top, a bit crooked
  fillRR(c, -36, -9, 72, 15, 2, '#2a8a5a'); text(c, 'EXOTIC ANIMALS', 0, -1.5, { size: 6.4, color: '#fbf6e0' }); c.restore();
  fillRR(c, px - 40, y + bh + 28, 80, 22, 3, '#1e1a26'); c.strokeStyle = '#4a4258'; c.lineWidth = 1.4; rr(c, px - 40, y + bh + 28, 80, 22, 3); c.stroke();
}
let RZ_SIGNB = null;
function rzSignBulbs() {   // bulbs all round the board, in order (made once), three groups for chasing
  const [px, y] = RZ_SIGN, [bx, by, bw, bh] = RZ_SIGNBOX, x0 = px + bx - 1, y0 = y + by - 1, w = bw + 2, h = bh + 2, per = 2 * (w + h), n = Math.round(per / 9);
  const P = [new Path2D(), new Path2D(), new Path2D()];
  for (let i = 0; i < n; i++) {
    let d = i * per / n, bx2, by2;
    if (d < w) { bx2 = x0 + d; by2 = y0; } else if ((d -= w) < h) { bx2 = x0 + w; by2 = y0 + d; } else if ((d -= h) < w) { bx2 = x0 + w - d; by2 = y0 + h; } else { bx2 = x0; by2 = y0 + h - (d - w); }
    rzOval(P[i % 3], bx2, by2, 2.2, 2.2);
  }
  return P;
}
function rzSignLights(c, t, n) {
  const [px, y] = RZ_SIGN, bh = RZ_SIGNBOX[3], oy = y + bh + 39;
  if (!RZ_SIGNB) RZ_SIGNB = rzSignBulbs();
  const P = RZ_SIGNB, k = Math.floor(t * 6) % 3;
  c.fillStyle = '#7a6040'; c.fill(P[(k + 1) % 3]); c.fill(P[(k + 2) % 3]);
  c.fillStyle = '#fff4c0'; c.fill(P[k]);
  const on = hash(Math.floor(t * 5)) > 0.06 || n < 0.05;   // the OPEN sign flickers now and then
  c.save(); c.globalCompositeOperation = 'lighter';
  c.globalAlpha = 0.3 + 0.4 * n; c.strokeStyle = '#ffc860'; c.lineWidth = 3; c.stroke(P[k]);
  c.globalAlpha = 1;
  if (on) rzGlow(c, px, oy, 64, 24, 0.2 + 0.45 * n, '255,60,90');
  if (n > 0.05) rzGlow(c, px, y + 30, 150, 56, 0.16 * n, '255,214,150');
  c.restore();
  c.font = `14px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = on ? '#ffe0e8' : '#5a2a36'; c.fillText('OPEN', px, oy + 1);
  if (on) { c.strokeStyle = 'rgba(255,70,110,0.9)'; c.lineWidth = 1; c.strokeText('OPEN', px, oy + 1); }
}
function rzShopLights(c, t, n) {   // the gift shop's windows and a porch bulb at night
  if (n < 0.05) return;
  const [a] = RZ_SHOP, top = GROUND - 104;
  c.fillStyle = '#ffd88a'; c.globalAlpha = 0.85 * n; c.fillRect(a + 76, top + 15, 38, 30); c.globalAlpha = 1;   // the ticket window
  c.fillStyle = '#ffd88a'; c.globalAlpha = 0.85 * n;
  for (const [w0, w1, wh] of RZ_SHOPWIN) { c.fillRect(a + w0, top + 15, (w1 - w0) / 2 - 1, wh); c.fillRect(a + (w0 + w1) / 2 + 1, top + 15, (w1 - w0) / 2 - 1, wh); }
  c.globalAlpha = 1;
  c.save(); c.globalCompositeOperation = 'lighter';
  rzGlow(c, a + 96, top + 30, 70, 40, 0.3 * n, '255,200,120');
  rzGlow(c, a + 145, top + 12, 30, 30, 0.6 * n * (0.9 + 0.1 * Math.sin(t * 9)), '255,230,170');
  c.restore();
  circle(c, a + 145, top + 12, 2.4, '#fff6d0');
}

// The big live oak out on the field (x = its trunk): a thick twisting trunk, long limbs, a wide crown, Spanish moss hanging
// everywhere. (The tire swings hang from its limbs: live.)
function rzOakArt(c, x) {
  const g = GROUND - 12, r = seeded(4242);
  c.fillStyle = '#4a3a2c';
  c.beginPath(); c.moveTo(x - 18, g); c.quadraticCurveTo(x - 10, g - 50, x - 14, g - 96); c.lineTo(x + 12, g - 96); c.quadraticCurveTo(x + 8, g - 50, x + 18, g); c.closePath(); c.fill();
  c.fillStyle = '#5a4836'; c.fillRect(x - 6, g - 90, 4, 80);
  c.strokeStyle = '#4a3a2c'; c.lineCap = 'round';
  for (const [s, ex, ey, w] of [[-1, -104, -130, 9], [1, 112, -122, 10], [1, 60, -168, 7], [-1, -40, -176, 7]]) {
    c.lineWidth = w; c.beginPath(); c.moveTo(x, g - 92); c.quadraticCurveTo(x + ex * 0.4, g + ey * 0.8, x + ex, g + ey); c.stroke();
  }
  c.lineCap = 'butt';
  const lumps = [];
  for (let i = 0; i < 11; i++) { const u = i / 10, e = Math.sin(u * Math.PI); lumps.push([x + (u - 0.5) * 206, g - 140 - e * 62 + r() * 14, (30 + r() * 18) * (0.62 + 0.38 * e), (22 + r() * 12) * (0.75 + 0.25 * e)]); }   // (smaller lumps at the ends: the crown stays between x - 133 and x + 133)
  c.fillStyle = '#25402a'; c.beginPath(); for (const [lx, ly, rx, ry] of lumps) { c.moveTo(lx + rx, ly); c.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); } c.fill();
  c.fillStyle = '#2f5032'; c.beginPath(); for (const [lx, ly, rx, ry] of lumps) { c.moveTo(lx + rx * 0.7, ly - ry * 0.35); c.ellipse(lx - rx * 0.1, ly - ry * 0.35, rx * 0.7, ry * 0.55, 0, 0, Math.PI * 2); } c.fill();
  c.fillStyle = '#3e6240'; c.beginPath(); for (const [lx, ly, rx, ry] of lumps) { c.moveTo(lx - rx * 0.1 + rx * 0.3, ly - ry * 0.6); c.ellipse(lx - rx * 0.25, ly - ry * 0.6, rx * 0.3, ry * 0.25, 0, 0, Math.PI * 2); } c.fill();
  c.fillStyle = '#66745e'; c.beginPath();   // Spanish moss: ragged grey-green beards, in clumps
  for (const [lx, ly, rx, ry] of lumps) for (let k = 0; k < 3; k++) {
    const u = (r() - 0.5) * 1.3, mx = lx + u * rx, my = ly + ry * Math.sqrt(1 - u * u) * 0.9 - 3, len = 10 + r() * 30, wd = 2.6 + r() * 3, sw = (r() - 0.5) * 6;
    c.moveTo(mx - wd, my); c.lineTo(mx - wd * 0.7 + sw * 0.3, my + len * 0.35); c.lineTo(mx - wd * 0.2 + sw * 0.6, my + len * 0.55); c.lineTo(mx - wd * 0.4 + sw * 0.8, my + len * 0.75);
    c.lineTo(mx + sw, my + len); c.lineTo(mx + wd * 0.2 + sw * 0.7, my + len * 0.62); c.lineTo(mx + wd * 0.6 + sw * 0.4, my + len * 0.45); c.lineTo(mx + wd * 0.5 + sw * 0.2, my + len * 0.25); c.lineTo(mx + wd, my); c.closePath();
  }
  c.fill();
  c.strokeStyle = '#8a967c'; c.lineWidth = 0.8; c.beginPath();   // a few loose strands catching the light
  for (const [lx, ly, rx, ry] of lumps) for (let k = 0; k < 2; k++) { const u = (r() - 0.5) * 1.2, mx = lx + u * rx, my = ly + ry * Math.sqrt(1 - u * u) * 0.9 - 2; c.moveTo(mx, my); c.quadraticCurveTo(mx + 2, my + 10, mx - 1, my + 14 + r() * 16); }
  c.stroke();
}
function rzSwing(c, x, hy, len, ph, t) {   // a tire swing on a rope, swaying a little in the warm breeze
  const top = GROUND - 12 - hy, a = Math.sin(t * 1.1 + ph) * 0.07, bx = x + Math.sin(a) * len, by = top + Math.cos(a) * len;
  c.strokeStyle = '#c8b48a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, top); c.lineTo(bx, by - 10); c.stroke();
  c.save(); c.translate(bx, by); c.rotate(a);
  c.fillStyle = '#1e1e22'; c.beginPath(); c.ellipse(0, 0, 9, 13, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#3a3a40'; c.beginPath(); c.ellipse(0, 0, 4, 8, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(-7, -6, 2, 10);
  c.restore();
}
// The BAIT & SNACKS stand (x = its middle): a little plank shack with a tin roof, its shutter propped open over the counter,
// a hand-painted sign on the roof, LIVE WORMS and COLD DRINKS signs, a cooler, a bare bulb (lit at night: live).
function rzBaitArt(c, x) {
  const g = GROUND - 12, w = 96, top = g - 66;
  c.fillStyle = '#8a6440'; c.fillRect(x - w / 2, top, w, g - top);
  c.fillStyle = '#74522e'; for (let px = x - w / 2 + 8; px < x + w / 2; px += 8) c.fillRect(px, top, 1.4, g - top);
  c.fillStyle = '#9e7650'; c.fillRect(x + 12, top + 6, 26, 2); c.fillRect(x - 40, top + 50, 22, 2);   // patched planks
  c.fillStyle = '#2a1e16'; c.fillRect(x - 34, top + 14, 68, 26);   // the open window, dark inside
  c.fillStyle = '#e8dcc0'; for (let i = 0; i < 5; i++) c.fillRect(x - 30 + i * 13, top + 18, 9, 5);   // jars on a shelf
  c.fillStyle = '#c8402e'; for (let i = 0; i < 4; i++) c.fillRect(x - 26 + i * 15, top + 27, 8, 9);
  c.fillStyle = '#6a4a2a'; c.fillRect(x - 40, top + 40, 80, 6);   // the counter
  poly(c, [x - 38, top + 14, x + 38, top + 14, x + 44, top - 6, x - 44, top - 6], '#9a7450');   // the shutter propped up
  c.strokeStyle = '#4a3420'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 34, top + 40); c.lineTo(x - 40, top - 4); c.moveTo(x + 34, top + 40); c.lineTo(x + 40, top - 4); c.stroke();
  poly(c, [x - w / 2 - 8, top + 2, x + w / 2 + 8, top - 10, x + w / 2 + 8, top - 4, x - w / 2 - 8, top + 8], '#9aa2a6');   // the tin roof
  c.fillStyle = '#7a8286'; for (let px = x - w / 2 - 4; px < x + w / 2 + 6; px += 6) c.fillRect(px, top - 8 + (px - x) * -0.06, 1.2, 10);
  c.fillStyle = 'rgba(160,80,40,0.45)'; c.fillRect(x + 10, top - 7, 18, 4);
  c.save(); c.translate(x, top - 22); c.rotate(-0.05);   // the sign
  c.fillStyle = '#4a3420'; c.fillRect(-36, 8, 3, 10); c.fillRect(33, 6, 3, 10);
  fillRR(c, -50, -12, 100, 22, 2, '#f4ecd4'); c.strokeStyle = '#4a3420'; c.lineWidth = 1.4; rr(c, -50, -12, 100, 22, 2); c.stroke();
  text(c, 'BAIT & SNACKS', 0, -0.5, { size: 10, color: '#c8302a' });
  c.restore();
  c.save(); c.translate(x + w / 2 + 10, g - 46); c.rotate(0.08);   // LIVE WORMS on a stake
  c.fillStyle = '#4a3420'; c.fillRect(-1.5, 8, 3, 38);
  fillRR(c, -20, -6, 40, 18, 2, '#f2d64a'); text(c, 'LIVE', 0, -0.5, { size: 6, color: '#2a2a2a' }); text(c, 'WORMS', 0, 6.5, { size: 6, color: '#2a2a2a' });
  c.restore();
  fillRR(c, x - w / 2 + 4, top + 50, 34, 16, 2, '#4a7ab8'); fillRR(c, x - w / 2 + 2, top + 48, 38, 5, 2, '#f2f2ea'); c.fillStyle = '#f2f2ea'; c.fillRect(x - w / 2 + 16, top + 56, 10, 3);   // the cooler
  fillRR(c, x + 8, top + 48, 36, 14, 1, '#2a6a8a'); text(c, 'COLD DRINKS', x + 26, top + 55, { size: 4.6, color: '#f4f0e0' });
}
function rzBaitLight(c, x, t, n) {   // the bare bulb under the shutter
  const g = GROUND - 12, top = g - 66;
  c.strokeStyle = '#2a2a2a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, top - 2); c.lineTo(x, top + 8); c.stroke();
  circle(c, x, top + 10, 2.6, n > 0.05 ? '#fff4c8' : '#e8e0c8');
  if (n < 0.05) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  const f = 0.9 + 0.1 * Math.sin(t * 13 + 2);
  rzGlow(c, x, top + 12, 60, 46, 0.5 * n * f, '255,214,140'); rzGlow(c, x, top + 10, 12, 12, 0.8 * n, '255,240,200');
  c.restore();
}
// The rusty old pickup (x = its middle): faded turquoise and rust, round headlights, a chrome bumper, one flat tyre, hay and
// a bucket in the back, a spare tyre leaning on it. Facing left (towards the fort). No name on it.
function rzTruckArt(c, x) {
  const g = GROUND - 10;
  c.fillStyle = 'rgba(20,14,10,0.3)'; c.beginPath(); c.ellipse(x, g, 78, 4, 0, 0, Math.PI * 2); c.fill();
  c.save(); c.translate(x, g); c.rotate(0.02);
  const body = '#5e9e9a', bodyDk = '#4a807c', rust = '#9a5a32';
  poly(c, [-76, -20, -74, -38, -44, -42, -34, -62, 4, -62, 10, -42, 72, -42, 74, -18, -76, -16], body);   // cab and hood
  c.fillStyle = bodyDk; c.fillRect(-74, -24, 150, 6);
  c.fillStyle = '#2a3a46'; poly(c, [-30, -44, -24, -58, 0, -58, 4, -44]); c.fillStyle = 'rgba(200,230,240,0.3)'; c.fillRect(-20, -56, 4, 10);   // the window
  c.fillStyle = body; c.fillRect(10, -54, 64, 14);   // the bed's side
  c.fillStyle = bodyDk; c.fillRect(10, -42, 64, 2);
  c.fillStyle = rust; for (const [rx, ry, rw, rh] of [[-70, -30, 14, 8], [40, -38, 20, 10], [60, -24, 10, 6], [-40, -22, 8, 5], [22, -52, 10, 5]]) { c.beginPath(); c.ellipse(x * 0 + rx, ry, rw / 2, rh / 2, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#c8ccd0'; fillRR(c, -80, -22, 10, 8, 2, '#c8ccd0'); fillRR(c, 70, -22, 8, 7, 2, '#c8ccd0');   // bumpers
  circle(c, -72, -34, 4.5, '#e8e4c8'); circle(c, -72, -34, 2.4, '#f8f4e0');   // the headlight
  c.fillStyle = '#3a3e42'; for (let i = 0; i < 4; i++) c.fillRect(-77, -40 + i * 4, 3, 2);   // the grille
  c.fillStyle = '#2a2a2a'; c.fillRect(-8, -38, 8, 2);   // the door handle
  fillRR(c, 16, -66, 22, 14, 3, '#dcbc5e'); c.fillStyle = '#c4a04a'; c.fillRect(18, -62, 18, 1); c.fillRect(18, -58, 18, 1);   // hay in the back
  fillRR(c, 40, -64, 16, 12, 2, '#dcbc5e');
  poly(c, [58, -62, 70, -62, 68, -52, 60, -52], '#8a9096');   // a bucket
  for (const [wx, flat] of [[-50, 0], [46, 1]]) {
    c.fillStyle = '#18181c'; c.beginPath(); if (flat) c.ellipse(wx, -9, 15, 9, 0, 0, Math.PI * 2); else c.arc(wx, -12, 12, 0, Math.PI * 2); c.fill();
    circle(c, wx, flat ? -10 : -12, 5, '#8a8e94'); circle(c, wx, flat ? -10 : -12, 2, '#5a5e64');
  }
  c.restore();
  c.fillStyle = '#1e1e22'; c.beginPath(); c.ellipse(x + 86, g - 14, 7, 14, 0.15, 0, Math.PI * 2); c.fill(); c.fillStyle = '#3a3a40'; c.beginPath(); c.ellipse(x + 86, g - 14, 3, 7, 0.15, 0, Math.PI * 2); c.fill();   // the spare
}
// The billboard (x = its middle): SEE THE WORLD'S BIGGEST GATOR! with a grinning painted gator, on wooden legs with a
// catwalk, paint peeling. Two lamps on arms over it (they light it up at night: live).
function rzBoardArt(c, x) {
  const g = GROUND - 12, top = g - 198, bh = 96, w = 224, L = x - w / 2;
  c.fillStyle = '#5a4430'; for (const dx of [-80, -20, 40, 90]) c.fillRect(x + dx, top + bh - 4, 7, g - top - bh + 4);
  c.strokeStyle = '#5a4430'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 76, g - 20); c.lineTo(x - 16, top + bh + 10); c.moveTo(x - 16, g - 20); c.lineTo(x - 76, top + bh + 10); c.moveTo(x + 44, g - 20); c.lineTo(x + 94, top + bh + 10); c.moveTo(x + 94, g - 20); c.lineTo(x + 44, top + bh + 10); c.stroke();
  c.fillStyle = '#4a3828'; c.fillRect(L - 4, top + bh + 2, w + 8, 4);   // the catwalk
  fillRR(c, L - 3, top - 3, w + 6, bh + 6, 2, '#3a2c20');
  c.fillStyle = '#7cc4e0'; c.fillRect(L, top, w, bh);   // a sky painted on it
  c.fillStyle = '#a6daea'; c.fillRect(L, top + bh * 0.55, w, bh * 0.45);
  c.fillStyle = '#4a9a4a'; c.fillRect(L, top + bh - 18, w, 18);   // painted swamp grass
  c.fillStyle = '#3a8a3a'; for (let k = 0; k < 22; k++) poly(c, [L + k * 10, top + bh - 16, L + k * 10 + 4, top + bh - 28 - (k % 3) * 4, L + k * 10 + 7, top + bh - 16]);
  // the gator (painted), grinning, from the left, with sunglasses on his head
  const gx = L + 14, gy = top + bh - 22;
  c.fillStyle = '#3a8a42'; c.beginPath(); c.moveTo(gx, gy); c.quadraticCurveTo(gx + 10, gy - 30, gx + 60, gy - 30); c.lineTo(gx + 110, gy - 22); c.quadraticCurveTo(gx + 116, gy - 10, gx + 104, gy - 6); c.lineTo(gx + 64, gy - 6); c.quadraticCurveTo(gx + 30, gy, gx, gy); c.fill();
  c.fillStyle = '#2e7234'; for (let k = 0; k < 6; k++) poly(c, [gx + 8 + k * 9, gy - 22 - Math.sin(k / 5 * Math.PI) * 6, gx + 12 + k * 9, gy - 30 - Math.sin(k / 5 * Math.PI) * 6, gx + 16 + k * 9, gy - 22 - Math.sin(k / 5 * Math.PI) * 6]);
  c.fillStyle = '#e8d890'; c.beginPath(); c.moveTo(gx + 62, gy - 14); c.lineTo(gx + 108, gy - 14); c.quadraticCurveTo(gx + 104, gy - 7, gx + 62, gy - 8); c.fill();   // the grin
  c.fillStyle = '#fbfaf2'; for (let k = 0; k < 7; k++) poly(c, [gx + 66 + k * 6, gy - 14, gx + 69 + k * 6, gy - 10, gx + 72 + k * 6, gy - 14]);
  circle(c, gx + 70, gy - 30, 7, '#3a8a42'); circle(c, gx + 70, gy - 30, 4.6, '#fbfaf2'); circle(c, gx + 71.5, gy - 30, 2.2, '#1a1a1a');
  c.fillStyle = '#1a1a22'; c.fillRect(gx + 54, gy - 41, 30, 4); circle(c, gx + 60, gy - 39, 5.4); circle(c, gx + 76, gy - 39, 5.4);   // sunglasses up on his head
  // the words
  c.save(); c.translate(L + w * 0.66, top + 16); c.rotate(-0.03);
  text(c, 'SEE THE', 0, 0, { size: 10, color: '#2a2a3a' });
  text(c, "WORLD'S BIGGEST", 0, 17, { size: 12, color: '#f6f0e0', stroke: '#2a2a3a', lw: 3 });
  text(c, 'GATOR!', 0, 40, { size: 24, color: '#e8402e', stroke: '#2a2a3a', lw: 3.4 });
  c.restore();
  c.fillStyle = '#f2d64a'; poly(c, [L + w - 36, top + bh - 28, L + w - 14, top + bh - 28, L + w - 14, top + bh - 38, L + w - 2, top + bh - 22, L + w - 14, top + bh - 6, L + w - 14, top + bh - 16, L + w - 36, top + bh - 16]);   // an arrow: down there!
  text(c, 'NEXT EXIT', L + w - 60, top + bh - 7, { size: 6, color: '#2a2a3a' });
  c.fillStyle = 'rgba(240,236,220,0.75)'; for (const [px, py, pw, ph] of [[L + 6, top + 6, 18, 8], [L + w - 30, top + 4, 22, 6], [L + 92, top + bh - 12, 14, 7], [L + 150, top + 4, 10, 5]]) fillRR(c, px, py, pw, ph, 2, 'rgba(232,226,206,0.85)');   // paint peeling
  for (const s of [-1, 1]) {   // the lamps on their arms
    const lx = x + s * 62;
    c.strokeStyle = '#3a3a40'; c.lineWidth = 2; c.beginPath(); c.moveTo(lx, top - 2); c.lineTo(lx, top - 18); c.lineTo(lx + 6, top - 24); c.stroke();
    poly(c, [lx + 2, top - 26, lx + 14, top - 28, lx + 12, top - 20, lx + 4, top - 20], '#4a4a52');
  }
}
function rzBoardLights(c, x, n) {
  if (n < 0.05) return;
  const top = GROUND - 12 - 198;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const s of [-1, 1]) {
    const lx = x + s * 62 + 8, ly = top - 22;
    c.fillStyle = '#fff2cc'; c.globalAlpha = 0.09 * n; c.beginPath(); c.moveTo(lx - 4, ly); c.lineTo(lx + 4, ly); c.lineTo(lx + 66, ly + 104); c.lineTo(lx - 66, ly + 104); c.closePath(); c.fill();
    c.globalAlpha = 1; rzGlow(c, lx, ly + 2, 14, 10, 0.8 * n, '255,240,200');
  }
  rzGlow(c, x, top + 48, 140, 60, 0.16 * n, '255,230,180');
  c.restore();
}
// The old gator pit in front of the billboard: a pond of murky water with a concrete rim (seen from a little above), lily
// pads, a log, a little picket fence in front and a sign: GATOR PIT, and a note: BACK SOON. (He's out. Where'd he go?)
function rzPitArt(c, x) {
  const g = GROUND;
  c.fillStyle = '#8a8a80'; c.beginPath(); c.ellipse(x, g - 7, 92, 8, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#3a5a3a'; c.beginPath(); c.ellipse(x, g - 7, 86, 6, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#4a6e44'; c.beginPath(); c.ellipse(x - 10, g - 8.4, 70, 3, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#5a8a4a'; for (const [lx, ly] of [[-60, -7], [-44, -5], [30, -8], [58, -6]]) { c.beginPath(); c.ellipse(x + lx, g + ly, 6, 2, 0, 0.3, Math.PI * 2); c.lineTo(x + lx, g + ly); c.fill(); }
  fillRR(c, x + 4, g - 11, 34, 5, 2.5, '#5a4430');   // a log
  c.fillStyle = '#e8e4d8'; for (let k = -76; k <= 76; k += 8) { c.fillRect(x + k - 1.5, g - 24, 3, 18); poly(c, [x + k - 1.5, g - 24, x + k, g - 27, x + k + 1.5, g - 24]); }   // the picket fence
  c.fillRect(x - 78, g - 20, 158, 2); c.fillRect(x - 78, g - 12, 158, 2);
  c.fillStyle = '#5a4430'; c.fillRect(x - 64, g - 46, 3, 26);   // the sign on a stake
  fillRR(c, x - 90, g - 58, 56, 16, 2, '#f4ecd4'); c.strokeStyle = '#4a3420'; c.lineWidth = 1.2; rr(c, x - 90, g - 58, 56, 16, 2); c.stroke();
  text(c, 'GATOR PIT', x - 62, g - 49.5, { size: 7, color: '#2a6a3a' });
  c.save(); c.translate(x - 48, g - 39); c.rotate(0.12); fillRR(c, -11, -5, 22, 10, 1, '#fff6b0'); text(c, 'BACK', 0, -1.6, { size: 3.6, color: '#3a3a3a' }); text(c, 'SOON', 0, 2.6, { size: 3.6, color: '#3a3a3a' }); c.restore();
}
// The PETTING ZOO sign (x = its middle): a hand-painted arrow board on two posts, a cartoon duck, and a plank under it.
function rzPetArt(c, x) {
  const g = GROUND - 12;
  c.fillStyle = '#5a4430'; c.fillRect(x - 30, g - 70, 4, 70); c.fillRect(x + 26, g - 70, 4, 70);
  poly(c, [x - 46, g - 86, x + 34, g - 86, x + 52, g - 71, x + 34, g - 56, x - 46, g - 56], '#2a8a5a');
  poly(c, [x - 43, g - 83, x + 33, g - 83, x + 48, g - 71, x + 33, g - 59, x - 43, g - 59], '#36a86c');
  text(c, 'PETTING', x - 2, g - 77, { size: 9, color: '#fbf6e0' }); text(c, 'ZOO', x - 2, g - 65, { size: 10, color: '#ffe27a' });
  fillRR(c, x - 42, g - 50, 84, 14, 2, '#f4ecd4'); text(c, "DON'T FEED THE GOATS", x, g - 43, { size: 4.8, color: '#8a3a2a' });
  c.fillStyle = '#f2d64a'; c.beginPath(); c.ellipse(x - 56, g - 66, 7, 5, 0, 0, Math.PI * 2); c.fill(); circle(c, x - 61, g - 73, 4);   // a painted duck on the post
  poly(c, [x - 65, g - 73, x - 70, g - 71, x - 65, g - 70], '#e88a2a'); circle(c, x - 62, g - 74, 0.9, '#1a1a1a');
}
// A round hay bale (x = its middle, y = the ground it lies on): the curved side, the spiral end, loose straw.
function rzBaleArt(c, x, y, r) {
  fillRR(c, x - r * 1.1, y - r * 1.9, r * 2.2, r * 1.9, r * 0.5, '#c8a24c');
  c.fillStyle = '#b08a3a'; for (let k = 0; k < 5; k++) c.fillRect(x - r * 1.05, y - r * 1.75 + k * r * 0.36, r * 2.1, 1.2);
  circle(c, x + r * 0.9, y - r * 0.95, r * 0.95, '#d8b45a');
  c.strokeStyle = '#b8943e'; c.lineWidth = 1.2; c.beginPath(); for (let k = r * 0.8; k > 2; k -= 4) { c.moveTo(x + r * 0.9 + k, y - r * 0.95); c.arc(x + r * 0.9, y - r * 0.95, k, 0, Math.PI * 1.75); } c.stroke();
  c.strokeStyle = '#e2c46a'; c.lineWidth = 1; c.beginPath(); for (let k = -3; k <= 3; k++) { c.moveTo(x + k * r * 0.3, y); c.lineTo(x + k * r * 0.3 + 3, y - 4); } c.stroke();
}
// The low things in the fort: a square hay bale, stacked crates (BANANAS!), feed sacks, a single crate.
function rzFortBitArt(c, x, kind) {
  const g = GROUND - 12;
  const bale = (bx, by, w, h) => { fillRR(c, bx, by - h, w, h, 3, '#dcbc5e'); c.fillStyle = '#c4a04a'; for (let sy = by - h + 4; sy < by - 2; sy += 4) c.fillRect(bx + 2, sy, w - 4, 1); c.fillStyle = '#8a6a2a'; c.fillRect(bx + w * 0.3, by - h, 1.6, h); c.fillRect(bx + w * 0.7, by - h, 1.6, h); };
  const crate = (bx, by, s, word) => {
    fillRR(c, bx, by - s, s, s, 1, '#b48a54'); c.strokeStyle = '#7a5a34'; c.lineWidth = 1.6; c.strokeRect(bx + 1.5, by - s + 1.5, s - 3, s - 3);
    c.beginPath(); c.moveTo(bx + 2, by - s + 2); c.lineTo(bx + s - 2, by - 2); c.stroke();
    if (word) { fillRR(c, bx + 3, by - s * 0.62, s - 6, 9, 1, 'rgba(240,230,200,0.85)'); text(c, word, bx + s / 2, by - s * 0.62 + 4.6, { size: word.length > 6 ? 4.4 : 5.4, color: '#a83a2a' }); }
  };
  if (kind === 'hay') bale(x - 18, g, 36, 18);
  else if (kind === 'hay2') { bale(x - 26, g, 34, 16); bale(x + 6, g, 30, 14); bale(x - 12, g - 16, 30, 14); }
  else if (kind === 'crates') { crate(x - 18, g, 22, 'BANANAS'); crate(x + 4, g, 16, ''); crate(x - 12, g - 22, 15, ''); }
  else if (kind === 'crate') { c.save(); c.translate(x, g - 10); c.rotate(Math.PI); crate(-10, 10, 20, 'UP'); c.restore(); }   // a crate that says THIS SIDE UP, upside down
  else if (kind === 'sacks') {
    for (const [sx, h, col] of [[-12, 18, '#b89868'], [2, 16, '#a88a5a'], [-5, 13, '#c4a474']]) {   // burlap feed sacks
      const by = sx === -5 ? g - 14 : g;
      c.fillStyle = '#6e5434'; c.beginPath(); c.moveTo(x + sx - 8, by); c.quadraticCurveTo(x + sx - 10, by - h * 0.6, x + sx - 6, by - h - 1); c.lineTo(x + sx + 6, by - h - 1); c.quadraticCurveTo(x + sx + 10, by - h * 0.6, x + sx + 8, by); c.closePath(); c.fill();
      c.fillStyle = col; c.beginPath(); c.moveTo(x + sx - 7, by); c.quadraticCurveTo(x + sx - 9, by - h * 0.6, x + sx - 5, by - h); c.lineTo(x + sx + 5, by - h); c.quadraticCurveTo(x + sx + 9, by - h * 0.6, x + sx + 7, by); c.closePath(); c.fill();
      c.fillStyle = '#b8402e'; c.fillRect(x + sx - 4, by - h * 0.6, 8, 3); c.fillStyle = '#8a6a44'; c.fillRect(x + sx - 4, by - h + 1, 8, 1.4);
    }
  }
}
// The kiddie train going round its little oval track (live): an engine with a smokestack and a cowcatcher, two cars.
function rzTrain(c, t, n, vis) {
  const [cx, rx] = RZ_TRAIN, g = GROUND, ry = 6, cy = g - 8;
  if (!vis(cx, rx + 40)) return;
  c.strokeStyle = '#6a6a72'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); c.ellipse(cx, cy, rx - 6, ry - 3, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = '#5a4430'; c.lineWidth = 2; c.beginPath(); for (let a = 0; a < Math.PI * 2; a += 0.26) { const ex = cx + Math.cos(a) * (rx - 3), ey = cy + Math.sin(a) * (ry - 1.5); c.moveTo(ex - 1.5, ey - 1); c.lineTo(ex + 1.5, ey + 1); } c.stroke();
  const th = t * 0.45, parts = [];
  for (let k = 0; k < 3; k++) { const a = th - k * 0.42; parts.push([k, a, Math.sin(a)]); }
  parts.sort((p, q) => p[2] - q[2]);   // the far side first
  for (const [k, a, s] of parts) {
    const px = cx + Math.cos(a) * (rx - 3), py = cy + s * (ry - 1.5), dir = Math.sin(a) > 0 ? -1 : 1, sc = 0.92 + 0.08 * s;
    c.save(); c.translate(px, py + 1); c.scale(dir * sc, sc);
    if (k === 0) {   // the engine
      fillRR(c, -10, -16, 20, 13, 2, '#c8302a'); fillRR(c, -10, -24, 9, 9, 1, '#c8302a'); c.fillStyle = '#2a2a30'; c.fillRect(-12, -26, 13, 3);
      c.fillStyle = '#2a2a30'; c.fillRect(4, -24, 4, 9); c.fillRect(3, -26, 6, 2);
      c.fillStyle = '#f2d64a'; c.fillRect(-10, -8, 20, 2); poly(c, [10, -6, 14, -1, 10, -1], '#2a2a30');
      circle(c, 9, -12, 2, n > 0.05 ? '#fff4c0' : '#e8e0b0');
    } else {
      fillRR(c, -9, -12, 18, 9, 2, k === 1 ? '#f2d64a' : '#4a90d8'); c.fillStyle = '#2a2a30'; c.fillRect(-9, -13, 18, 2);
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-6, -11, 12, 3);
    }
    c.fillStyle = '#1e1e22'; circle(c, -5, -2.5, 2.6); circle(c, 5, -2.5, 2.6);
    c.restore();
  }
  const ex = cx + Math.cos(th) * (rx - 3), ey = cy + Math.sin(th) * (ry - 1.5);   // puffs of smoke
  c.fillStyle = 'rgba(235,235,240,0.5)'; c.beginPath();
  for (let i = 0; i < 4; i++) { const k = rzWrap(t * 1.4 + i / 4, 1); c.moveTo(ex + 2 + k * 14 + 3 + k * 4, ey - 28 - k * 22); c.arc(ex + 2 + k * 14, ey - 28 - k * 22, 3 + k * 4, 0, Math.PI * 2); }
  c.fill();
}
function rzTrainSignArt(c, x) {
  const g = GROUND - 12;
  c.fillStyle = '#5a4430'; c.fillRect(x - 1.5, g - 50, 3, 50);
  fillRR(c, x - 28, g - 62, 56, 22, 3, '#f2d64a'); c.strokeStyle = '#c8302a'; c.lineWidth = 1.6; rr(c, x - 28, g - 62, 56, 22, 3); c.stroke();
  text(c, 'KIDDIE', x, g - 55.5, { size: 7, color: '#c8302a' }); text(c, 'TRAIN', x, g - 46.5, { size: 7, color: '#2a5aa8' });
}

// ---- The ground --------------------------------------------------------------------------------------------------------
// In the fort: packed dirt seen from a little above (tyre tracks, hay strewn about, a few tufts of grass along the back),
// its front edge, earth under it. Out on the field: tall grass along the back, the gravel road, grass in front of it, the
// red clay under it all.
function rzDirt(c, a, b, bot) {
  const g = GROUND;
  c.fillStyle = '#a88458'; c.fillRect(a, g - 14, b - a, 14);
  c.fillStyle = '#bc9868'; c.fillRect(a, g - 14, b - a, 2);
  c.fillStyle = '#967246'; c.fillRect(a, g - 9, b - a, 1.6); c.fillRect(a, g - 4, b - a, 1.6);   // tyre tracks
  c.fillStyle = '#5e7a3a'; c.beginPath();   // tufts along the back
  for (let x = Math.floor(a / 31) * 31; x < b; x += 31) { const k = hash(x * 0.37); if (k < 0.45) continue; const tx = x + k * 14; for (let j = -2; j <= 2; j++) { c.moveTo(tx + j * 2 - 1, g - 13); c.lineTo(tx + j * 3, g - 19 - hash(x + j) * 5); c.lineTo(tx + j * 2 + 1, g - 13); } }
  c.fill();
  c.strokeStyle = '#e2c46a'; c.lineWidth = 1; c.beginPath();   // hay strewn about
  for (let x = Math.floor(a / 13) * 13; x < b; x += 13) { const k = hash(x * 0.61); if (k < 0.5) continue; const hx = x + k * 9, hy = g - 12 + hash(x * 1.3) * 11, d = (hash(x * 2.1) - 0.5) * 8; c.moveTo(hx, hy); c.lineTo(hx + 6, hy + d * 0.3); }
  c.stroke();
  c.fillStyle = '#7e5c38'; c.fillRect(a, g, b - a, 9);   // the front edge
  c.fillStyle = '#9a7448'; c.fillRect(a, g, b - a, 1.6);
  rzUnder(c, a, b, bot, g + 9, '#5e4430', '#6e5038');
}
function rzRoad(c, a, b, bot) {
  const g = GROUND;
  c.fillStyle = '#4e7a36'; c.fillRect(a, g - 18, b - a, 6);   // grass along the back (taller tufts, a few wildflowers)
  c.fillStyle = '#5e8a3e'; c.beginPath();
  for (let x = Math.floor(a / 9) * 9; x < b; x += 9) { const k = hash(x * 0.43), h = 6 + k * 10; c.moveTo(x - 2, g - 14); c.lineTo(x + k * 3, g - 14 - h); c.lineTo(x + 2, g - 14); }
  c.fill();
  c.fillStyle = '#f2e6a0'; c.beginPath(); for (let x = Math.floor(a / 47) * 47; x < b; x += 47) { const k = hash(x * 0.29); if (k < 0.6) continue; c.rect(x + k * 20, g - 22 - k * 6, 2.4, 2.4); } c.fill();
  c.fillStyle = '#e88aa8'; c.beginPath(); for (let x = Math.floor(a / 61) * 61; x < b; x += 61) { const k = hash(x * 0.71); if (k < 0.65) continue; c.rect(x + k * 24, g - 20 - k * 5, 2.4, 2.4); } c.fill();
  c.fillStyle = '#a89a82'; c.fillRect(a, g - 14, b - a, 22);   // the gravel road
  c.fillStyle = '#bcae94'; c.fillRect(a, g - 14, b - a, 1.6);
  c.fillStyle = '#948670'; c.fillRect(a, g - 10, b - a, 2.4); c.fillRect(a, g + 1, b - a, 2.4);   // ruts
  c.fillStyle = '#c4b8a0'; c.beginPath(); for (let x = Math.floor(a / 7) * 7; x < b; x += 7) { const k = hash(x * 0.77); c.rect(x + k * 4, g - 13 + hash(x * 1.9) * 19, 1.6, 1.2); } c.fill();
  c.fillStyle = '#7a6e5a'; c.beginPath(); for (let x = Math.floor(a / 11) * 11; x < b; x += 11) { const k = hash(x * 0.53); c.rect(x + k * 6, g - 12 + hash(x * 2.7) * 18, 1.4, 1.2); } c.fill();
  c.fillStyle = 'rgba(90,70,50,0.25)'; c.beginPath(); for (let x = Math.floor(a / 89) * 89; x < b; x += 89) { const k = hash(x * 0.17); if (k < 0.5) continue; c.ellipse(x + k * 40, g - 3 + k * 6, 12 + k * 14, 2, 0, 0, Math.PI * 2); } c.fill();   // puddle marks
  c.fillStyle = '#4e7a36'; c.fillRect(a, g + 8, b - a, 5);   // grass in front
  c.fillStyle = '#5e8a3e'; c.beginPath(); for (let x = Math.floor(a / 8) * 8; x < b; x += 8) { const k = hash(x * 0.91); c.moveTo(x - 2, g + 10); c.lineTo(x + k * 2, g + 4 - k * 5); c.lineTo(x + 2, g + 10); } c.fill();
  rzUnder(c, a, b, bot, g + 13, '#8a4428', '#9a5232');
}
function rzUnder(c, a, b, bot, y0, col, lt) {   // earth (red clay out on the field), stones and roots in it
  c.fillStyle = col; c.fillRect(a, y0, b - a, bot - y0);
  c.fillStyle = lt; c.fillRect(a, y0 + 22, b - a, 3); c.fillRect(a, y0 + 48, b - a, 2);
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath();
  for (let x = Math.floor(a / 37) * 37; x < b; x += 37) { const k = hash(x * 0.67); if (k < 0.35) continue; const py = y0 + 10 + hash(x * 2.3) * 70; c.moveTo(x + 5 + k * 4, py); c.ellipse(x + k * 12, py, 4 + k * 5, 2.4 + k * 1.6, 0, 0, Math.PI * 2); }
  c.fill();
  c.fillStyle = 'rgba(255,240,210,0.16)'; c.beginPath();
  for (let x = Math.floor(a / 53) * 53; x < b; x += 53) { const k = hash(x * 1.37); if (k < 0.5) continue; const py = y0 + 6 + hash(x * 3.1) * 60; c.rect(x + k * 20, py, 3 + k * 4, 2); }
  c.fill();
}

THEMES.roadzoo = {
  fog: [255, 210, 160, 0.06],
  bg(bg, L, r) {
    const skySpan = W + 40 + Math.ceil(RZ_SKYPAR * L.worldW), H2 = rzHills(r, skySpan);
    bg.hills = H2.P; bg.hillTrees = H2.T;
    bg.clouds = [[160, 92, 260, 0.6], [470, 58, 200, 0.45], [760, 150, 230, 0.55], [960, 84, 180, 0.4]];
    bg.stars = [];
    for (let i = 0; i < 70; i++) { const s = { x: r() * skySpan, y: r() * 280, s: 0.6 + r() * 1.2 }; if (Math.hypot(s.x - RZ_MOON[0], s.y - RZ_MOON[1]) > 70) bg.stars.push(s); }
    const farSpan = W + Math.ceil(RZ_FAR * L.worldW) + 160, midSpan = W + Math.ceil(RZ_MID * L.worldW) + 220, nearSpan = W + Math.ceil(RZ_NEAR * L.worldW) + 200;
    bg.far = new Path2D(); bg.farMoss = new Path2D();
    for (let x = -60; x < farSpan; x += 26 + r() * 46) {
      if (Math.abs(x - RZ_TOWER) < 40) continue;
      if (r() < 0.55) rzPinePath(bg.far, r, x, GROUND - 30, 90 + r() * 70);
      else { rzOakPath(bg.far, bg.farMoss, r, x, GROUND - 30, 50 + r() * 26, 90 + r() * 60); x += 30; }
    }
    bg.far.rect(-60, GROUND - 34, farSpan + 60, 40);
    bg.mid = new Path2D(); bg.midMoss = new Path2D();
    for (let x = 80 + r() * 60; x < midSpan; x += 230 + r() * 200) {
      if (Math.abs(x - RZ_BARN) < 120) x += 160;
      rzOakPath(bg.mid, bg.midMoss, r, x, GROUND - 22, 84 + r() * 34, 160 + r() * 80);
    }
    bg.mid.rect(-60, GROUND - 26, midSpan + 60, 30);
    bg.lights = rzLights(r, midSpan);
    bg.rail = new Path2D();   // a split-rail fence along the zoo
    for (let x = -40; x < midSpan; x += 46) { bg.rail.rect(x, GROUND - 50, 3, 26); }
    bg.rail.rect(-40, GROUND - 46, midSpan + 40, 2.4); bg.rail.rect(-40, GROUND - 36, midSpan + 40, 2.4);
    bg.near = new Path2D();
    for (let x = 20 + r() * 40; x < nearSpan; x += 90 + r() * 140) rzPalmettoPath(bg.near, x, GROUND - 14, 22 + r() * 16, r);
    for (let x = 0; x < nearSpan; x += 14 + r() * 10) rzOval(bg.near, x, GROUND - 12, 10 + r() * 10, 6 + r() * 6);
    bg.flies = IS_TOUCH ? 16 : 26;
  },
  backdrop(c, L, camX, bg) {
    const t = G.t, n = G.night || 0, P = RZ_PAL;
    rzGrads(c, n);
    rzSky(c, L, bg, camX, n);   // the sky, the sun, the moon, the clouds and the hills (one picture)
    if (n > 0.02) {   // stars (fewer: it's a hazy night), three groups twinkling
      c.fillStyle = '#fff'; const ox = camX * RZ_SKYPAR;
      for (let k = 0; k < 3; k++) {
        c.globalAlpha = n * 0.8 * (0.35 + 0.65 * Math.sin(t * (1.1 + k * 0.27) + k * 1.9) ** 2); c.beginPath();
        for (let i = k; i < bg.stars.length; i += 3) { const s = bg.stars[i]; c.rect(s.x - ox, s.y, s.s, s.s); }
        c.fill();
      }
      c.globalAlpha = 1;
    }
    // Far away: the pines and oaks, Uncle Bo's water tower (its red light blinking at night).
    let off = camX * RZ_FAR;
    c.save(); c.translate(-off, 0);
    c.fillStyle = P.far; c.fill(bg.far); c.fillStyle = P.farMoss; c.fill(bg.farMoss);
    rzStamp2(c, 'tower', RZ_TOWER, GROUND - 30, 140, 294, 70, 290, rzTowerArt, n);
    const blink = Math.sin(t * 2.4) > 0.2;
    circle(c, RZ_TOWER, GROUND - 30 - 176 - 58 - 41, 2.2, n > 0.05 && blink ? '#ff4a3a' : '#7a3a3a');
    if (n > 0.05 && blink) { c.save(); c.globalCompositeOperation = 'lighter'; rzGlow(c, RZ_TOWER, GROUND - 30 - 275, 16, 16, 0.6 * n, '255,80,60'); c.restore(); }
    c.restore();
    c.fillStyle = P.haze; c.globalAlpha = 0.14; c.fillRect(0, GROUND - 60, W + 40, 70); c.globalAlpha = 1;   // a little mist
    // Nearer: the mossy oaks, the PETTING ZOO barn, the split-rail fence, the string of lights.
    off = camX * RZ_MID;
    c.save(); c.translate(-off, 0);
    c.fillStyle = P.mid; c.fill(bg.mid); c.fillStyle = P.midMoss; c.fill(bg.midMoss);
    if (RZ_BARN - off > -120 && RZ_BARN - off < W + 120) { c.save(); c.translate(RZ_BARN, GROUND - 22); c.scale(0.78, 0.78); c.translate(-RZ_BARN, -GROUND + 22); rzStamp2(c, 'barn', RZ_BARN, GROUND - 22, 160, 152, 80, 150, rzBarnArt, n); c.restore(); }
    c.fillStyle = P.pole; c.fill(bg.rail);
    const Lg = bg.lights;
    c.fill(Lg.poles);
    c.strokeStyle = P.wire; c.lineWidth = 1; c.stroke(Lg.wire);
    for (let j = 0; j < 5; j++) { c.fillStyle = RZ_BULBS[j]; c.globalAlpha = 0.55 + 0.45 * n; c.fill(Lg.bulbs[j]); }
    if (n > 0.05) {
      c.globalCompositeOperation = 'lighter';
      for (let j = 0; j < 5; j++) { c.fillStyle = `rgba(${RZ_BULBRGB[j]},1)`; c.globalAlpha = n * (0.22 + 0.06 * Math.sin(t * 2 + j)); c.fill(Lg.glows[j]); }
      c.globalCompositeOperation = 'source-over';
    }
    c.globalAlpha = 1;
    c.restore();
    c.save(); c.translate(-camX * RZ_NEAR, 0); c.fillStyle = P.near; c.fill(bg.near); c.restore();   // palmettos and scrub in front
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const g = GROUND, t = G.t, n = G.night || 0, bot = Math.max(H, VY1) + 20;
    // The ground: packed dirt in the fort, the gravel road out on the field.
    const db = Math.min(x1, RZ_DIRT);
    if (db > x0) rzDirt(c, x0, db, bot);
    const ra = Math.max(x0, RZ_DIRT);
    if (x1 > ra) rzRoad(c, ra, x1, bot);
    // Behind the keep: the gift shop, its gorilla, the arrow sign.
    if (x0 < RZ_SHOP[1] + 60) {
      rzStamp(c, 'sign', RZ_SIGN[0], RZ_SIGN[1], 236, g - RZ_SIGN[1] + 24, 118, 24, rzSignArt);
      rzSignLights(c, t, n);
      rzStamp(c, 'shop', RZ_SHOP[0], g - 10, RZ_SHOP[1] - RZ_SHOP[0] + 40, 140, 20, 130, rzShopArt);
      rzStamp(c, 'gorilla', RZ_GORILLA, g - 104, 136, 250, 68, 238, rzGorillaArt, RZ_GORILLA, g - 104);
      rzShopLights(c, t, n);
    }
    // The low things along the back of the fort.
    for (const [x, kind] of RZ_FORTBITS) if (vis(x, 40)) rzStamp(c, 'fb' + kind, x, g - 12, 64, 50, 32, 46, rzFortBitArt, x, kind);
    // Out on the field.
    if (vis(RZ_OAK, 160)) { rzStamp(c, 'oak', RZ_OAK, g - 12, 300, 270, 150, 262, rzOakArt, RZ_OAK); for (const [x, top, len, ph] of RZ_SWINGS) rzSwing(c, x, top, len, ph, t); }
    if (vis(RZ_BAIT, 80)) { rzStamp(c, 'bait', RZ_BAIT, g - 12, 150, 110, 70, 102, rzBaitArt, RZ_BAIT); rzBaitLight(c, RZ_BAIT, t, n); }
    if (vis(RZ_TRUCK, 110)) rzStamp(c, 'truck', RZ_TRUCK, g - 10, 200, 90, 96, 80, rzTruckArt, RZ_TRUCK);
    for (const [x, two] of RZ_BALES) if (vis(x, 40)) { rzStamp(c, 'bale', x, g - 11, 58, 34, 26, 32, rzBaleArt, x, g - 11, 15); if (two) rzStamp(c, 'bale', x + 8, g - 39, 58, 34, 26, 32, rzBaleArt, x + 8, g - 39, 15); }
    if (vis(RZ_BOARD, 140)) { rzStamp(c, 'board', RZ_BOARD, g - 12, 250, 238, 125, 234, rzBoardArt, RZ_BOARD); rzBoardLights(c, RZ_BOARD, n); rzStamp(c, 'pit', RZ_BOARD, g, 200, 64, 100, 62, rzPitArt, RZ_BOARD); }
    if (vis(RZ_PET, 80)) rzStamp(c, 'pet', RZ_PET, g - 12, 130, 96, 74, 92, rzPetArt, RZ_PET);
    if (vis(RZ_TRAIN[0], 40)) rzStamp(c, 'tsign', RZ_TRAIN[0], g - 12, 60, 70, 30, 66, rzTrainSignArt, RZ_TRAIN[0]);
    rzTrain(c, t, n, vis);
  },
  front(c, L, camX) {   // fireflies blinking over the field at night (in the day, a little cottonwood fluff drifting)
    const t = G.t, n = G.night || 0, span = VW + 60, nf = bgData(L).flies || 20;
    if (n < 0.95) {
      c.fillStyle = 'rgba(255,255,250,0.75)'; c.globalAlpha = 1 - n; c.beginPath();
      for (let i = 0; i < 12; i++) { const x = camX + rzWrap(hash(i + 50) * span + t * (14 + hash(i + 3) * 16) - camX * 0.2, span) - 30, y = GROUND - 40 - hash(i + 9) * 260 + Math.sin(t * 0.8 + i) * 14; c.moveTo(x + 1.4, y); c.arc(x, y, 1.4, 0, Math.PI * 2); }
      c.fill(); c.globalAlpha = 1;
    }
    if (n < 0.05) return;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < nf; i++) {
      const b = Math.sin(t * (1.3 + hash(i + 2) * 1.4) + i * 2.3), a = n * Math.max(0, b) ** 3;
      if (a < 0.03) continue;
      const x = camX + rzWrap(hash(i * 5 + 1) * span + Math.sin(t * 0.3 + i) * 50 + t * 6 * (hash(i) - 0.5) - camX * 0.1, span) - 30;
      const y = GROUND - 16 - hash(i + 7) * 190 + Math.sin(t * 0.9 + i * 2) * 16;
      rzGlow(c, x, y, 9, 9, 0.55 * a, '200,255,110');
      c.fillStyle = '#f2ffc0'; c.globalAlpha = a; c.fillRect(x - 1, y - 1, 2, 2); c.globalAlpha = 1;
    }
    c.restore();
  },
};

// The little picture on the journey map (js/story.js), about 26 across, centred on (0, 0), standing on y = 9: a wooden zoo
// gate (two posts and an arched sign board over them) with a giraffe looking over it.
function drawZooMapIcon(c) {
  const ink = typeof STORY_INK !== 'undefined' ? STORY_INK : '#4a3420';
  c.fillStyle = '#e8b84a'; c.beginPath(); c.moveTo(1, 9); c.lineTo(2.4, -12); c.lineTo(5.6, -12); c.lineTo(6, 9); c.closePath(); c.fill();   // the giraffe's neck, behind the gate
  c.fillStyle = '#a8642a'; c.beginPath(); c.arc(3.4, -6, 1.2, 0, Math.PI * 2); c.arc(4.4, 1, 1.2, 0, Math.PI * 2); c.arc(3.2, 6, 1, 0, Math.PI * 2); c.fill();
  c.strokeStyle = ink; c.lineWidth = 0.9; c.beginPath(); c.moveTo(2.4, -12); c.lineTo(1, 9); c.moveTo(5.6, -12); c.lineTo(6, 9); c.stroke();
  c.beginPath(); c.moveTo(3.4, -17); c.lineTo(2.8, -20.4); c.moveTo(5.6, -17.2); c.lineTo(6, -20.6); c.stroke();   // its little horns
  circle(c, 2.8, -20.8, 1, ink); circle(c, 6, -21, 1, ink);
  c.fillStyle = '#e8b84a'; c.beginPath(); c.ellipse(6.6, -14.4, 6, 3.4, 0.3, 0, Math.PI * 2); c.fill(); c.stroke();   // its head
  circle(c, 7.4, -15.6, 0.9, ink); c.fillStyle = '#c88a3a'; c.beginPath(); c.ellipse(11.6, -12.6, 1.6, 1.2, 0.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#8a5a34'; c.fillRect(-12, -6, 3.4, 15); c.fillRect(8.6, -6, 3.4, 15);   // the gate posts
  c.fillStyle = '#c8302a'; c.beginPath(); c.moveTo(-13.5, -4); c.quadraticCurveTo(0, -13, 13.5, -4); c.lineTo(13.5, 0); c.quadraticCurveTo(0, -9, -13.5, 0); c.closePath(); c.fill();   // the arched board
  c.fillStyle = '#ffe9a0'; for (let k = -2; k <= 2; k++) { const x = k * 4.4; c.fillRect(x - 0.8, -6.6 + Math.abs(k) * 1.3, 1.6, 1.6); }
  c.strokeStyle = ink; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-13.5, -4); c.quadraticCurveTo(0, -13, 13.5, -4); c.lineTo(13.5, 0); c.quadraticCurveTo(0, -9, -13.5, 0); c.closePath(); c.stroke();
  c.strokeRect(-12, -1, 3.4, 10); c.strokeRect(8.6, -1, 3.4, 10);
  c.strokeStyle = '#8a5a34'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8.6, 3); c.lineTo(8.6, 3); c.moveTo(-8.6, 7); c.lineTo(8.6, 7); c.stroke();   // the gate's rails
}
