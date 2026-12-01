'use strict';
// OIL RIG AT SEA (v0.19, fort 10): the fort stands on the steel deck of an oil rig far out at sea. The deck is flat ground
// up to the ladder (L.slope[0]); the ladder goes down to the sea (L.slope = [deck end, sea, drop]: groundAt in js/util.js),
// and past it (L.sea) is open water, its surface L.slope[2] px below the deck. The zombies SWIM in from the right. The level
// has lift (L.lift): the world is drawn higher on screen, so you see under the deck, down into the sea. Hooks into THEMES
// like js/mountain.js.
//   backdrop  an evening sky over the ocean: soft clouds, gulls, the low sun (the moon at night) with a glittering path
//             under it, the flat dark sea to the horizon with glints, a far-away oil rig burning off gas on its flare boom,
//             and a tanker creeping along the horizon (render() draws it shifted up, so its horizon, y = GROUND, meets the
//             deck; below the horizon it's just more sea, painted down to SEA_BOT).
//   back      behind the keep: the derrick (a tall lattice tower) and a helipad; a low yellow railing along the deck, pipes,
//             valves and oil drums. Then the sea (from js/fortart.js: the same water drawSeaFront paints over the swimmers),
//             the rig's legs and braces going down into it with foam round them, the deck itself (steel plates, grating, a
//             yellow-black safety edge, the girders under it) and the ladder down to the water. A buoy bobs far out.
//             Nothing tall between the keep and the ladder (x 420 to 1260), so walls, towers and traps read clearly.
//   front     sea spray blowing in the wind and banks of mist drifting over the water (worked out from the clock: nothing
//             to keep or send).
// The water over the swimmers, the oil slick and the sea on fire are in js/fortart.js (drawSeaFront, drawOilSlick,
// drawSeaFire; ocSea, ocWave, ocLine, ocCache and ocSoft are shared from there).

const SEA_BOT = H + 340;                     // the backdrop is painted down to here (it is drawn shifted up)
const RIG_SUN = [880, 62];                   // the low evening sun: x (it drifts a little with the camera), how high above the horizon
const RIG_FAR = [790, 0.03];                 // the far-away rig on the horizon: x, parallax
const RIG_LEGS = [64, 440, 820, 1196];       // the rig's legs under the deck
const RIG_SUNGLOW = [[132, 0.06], [86, 0.1], [54, 0.17]];   // the sun's glow: [radius, how bright] (rings, cheaper than a gradient)
const RIG_STEP = new Float32Array(2 * 24);   // the ladder's steps [x, y] (worked out once, js/util.js groundAt)
let RIG_NSTEP = 0, RIG_STEPAT = '';
const RIG_SKYS = [[0, [18, 26, 70], [6, 9, 30]], [0.34, [38, 56, 124], [12, 20, 56]], [0.58, [79, 90, 164], [24, 36, 86]], [0.76, [154, 116, 168], [40, 52, 108]],
  [0.89, [238, 143, 134], [58, 66, 122]], [0.96, [255, 181, 134], [72, 78, 132]], [1, [255, 210, 154], [86, 90, 140]]];   // the sky: [where, evening, night]
const RIG_SEAS = [[0, [122, 124, 176], [70, 78, 130]], [0.05, [76, 90, 152], [34, 44, 92]], [0.3, [52, 80, 142], [24, 38, 84]], [1, [36, 68, 118], [18, 32, 72]]];   // the far sea
const RIG_PALS = { rig: [[90, 90, 138], [36, 38, 72]], rigDk: [[74, 74, 122], [28, 30, 60]], hull: [[83, 56, 90], [38, 28, 50]], hullTop: [[59, 51, 84], [26, 24, 44]],
  deck: [[70, 62, 100], [32, 30, 54]], bridge: [[76, 70, 112], [34, 32, 58]], funnel: [[60, 54, 88], [28, 26, 48]], stripe: [[122, 74, 90], [58, 38, 54]] };   // far away: [evening, night]
const RIG_PAL = {};
let RIG_GC = null, RIG_GN = -1, RIG_SKY = null, RIG_SEA = null, RIG_SHC = null, RIG_SHADE = null, RIG_SHY = 0;
const rigMix = (a, b, k) => `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
const rigEnd = L => (L.slope ? L.slope[0] : 1260);

function rigGrads(c, n) {   // the sky and the far sea (backdrop pixels): made again only when the canvas or the dusk changes
  const k = Math.round(clamp(n, 0, 1) * 20);
  if (RIG_GC === c && RIG_GN === k) return;
  RIG_GC = c; RIG_GN = k;
  RIG_SKY = c.createLinearGradient(0, -60, 0, GROUND);
  for (const [at, d, nt] of RIG_SKYS) RIG_SKY.addColorStop(at, rigMix(d, nt, k / 20));
  RIG_SEA = c.createLinearGradient(0, GROUND - 2, 0, GROUND + 130);
  for (const [at, d, nt] of RIG_SEAS) RIG_SEA.addColorStop(at, rigMix(d, nt, k / 20));
  for (const key in RIG_PALS) RIG_PAL[key] = rigMix(RIG_PALS[key][0], RIG_PALS[key][1], k / 20);   // the far rig's and the ship's colours
}
function rigSteps(L) {   // the ladder's steps, every 7.5 px along the curve from the deck down to the water
  const S = L.slope || [1260, 1300, 46], key = S.join();
  if (RIG_STEPAT === key) return RIG_NSTEP;
  let n = 0, len = 0, px = S[0], py = groundAt(S[0]);
  RIG_STEP[0] = px; RIG_STEP[1] = py; n = 1;
  for (let x = S[0] + 0.5; x <= S[1] && n < 24; x += 0.5) {
    const y = groundAt(x); len += Math.hypot(x - px, y - py); px = x; py = y;
    if (len >= 7.5) { RIG_STEP[n * 2] = x; RIG_STEP[n * 2 + 1] = y; n++; len = 0; }
  }
  RIG_NSTEP = n; RIG_STEPAT = key;
  return n;
}

// ---- Far away (screen space) ----------------------------------------------------------------------------------------
// A far-away oil rig standing on the horizon (g), x = its middle: a dark hazy shape with a flare burning on its boom.
function rigFarRig(c, x0, g0, t, n) {
  const col = RIG_PAL.rig, dk = RIG_PAL.rigDk, x = 0, g = 0;
  c.save(); c.translate(x0, g0); c.scale(0.62, 0.62);
  c.fillStyle = dk;
  for (const lx of [-26, -9, 9, 26]) c.fillRect(x + lx - 1.6, g - 18, 3.2, 18);   // legs
  c.strokeStyle = dk; c.lineWidth = 1; c.beginPath();
  for (const lx of [-26, -9, 9]) { c.moveTo(x + lx, g - 3); c.lineTo(x + lx + 17, g - 15); c.moveTo(x + lx, g - 15); c.lineTo(x + lx + 17, g - 3); }
  c.stroke();
  c.fillStyle = col; c.fillRect(x - 34, g - 24, 68, 7); c.fillRect(x - 28, g - 33, 44, 9); c.fillRect(x + 18, g - 30, 14, 6);   // the decks
  poly(c, [x - 12, g - 33, x - 4, g - 76, x - 1, g - 76, x + 7, g - 33], col);   // the derrick
  c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath();
  c.moveTo(x + 22, g - 30); c.lineTo(x + 30, g - 56); c.lineTo(x + 52, g - 40);   // a crane
  c.moveTo(x + 34, g - 22); c.lineTo(x + 66, g - 52);   // the flare boom
  c.stroke();
  const f = 0.75 + 0.15 * Math.sin(t * 9) + 0.1 * Math.sin(t * 23 + 1), fx = x + 67, fy = g - 53;   // the flare
  c.save(); c.globalCompositeOperation = 'lighter';
  c.fillStyle = n > 0.5 ? '#ffb45a' : '#ffc27a';
  for (const [r, a] of [[14, 0.06], [8, 0.14], [5, 0.3]]) { c.globalAlpha = a * (0.6 + 0.6 * n) * f; circle(c, fx + 1, fy - 6, r * (0.8 + 0.4 * n)); }
  c.restore();
  poly(c, [fx - 3, fy, fx - 2 + Math.sin(t * 7) * 1.5, fy - 12 * f, fx + 1 + Math.sin(t * 11) * 2, fy - 16 * f, fx + 3, fy], '#ff7a2a');
  poly(c, [fx - 1.5, fy, fx + Math.sin(t * 9) * 1, fy - 9 * f, fx + 1.8, fy], '#ffe07a');
  if (n > 0.05) {   // its lights at night
    c.fillStyle = '#ffe9a8'; c.globalAlpha = n;
    for (const [lx, ly] of [[-30, -21], [-18, -21], [-4, -21], [10, -21], [24, -21], [-22, -30], [-8, -30], [6, -30]]) c.fillRect(x + lx, g + ly, 1.6, 1.6);
    c.fillStyle = '#ff5a4a'; if (Math.sin(t * 2.2) > 0) c.fillRect(x - 3.4, g - 79, 2.2, 2.2);
    c.globalAlpha = 1;
  }
  c.restore();
}
// A tanker ship on the horizon (g), x = its middle, heading right: a long low hull, the bridge at the back, a funnel.
function rigTanker(c, x0, g0, n) {
  const x = 0, g = 0;
  c.save(); c.translate(x0, g0); c.scale(0.72, 0.72);
  poly(c, [x - 92, g - 12, x + 84, g - 12, x + 96, g - 15, x + 90, g + 1, x - 88, g + 1], RIG_PAL.hull);   // the hull (red down below)
  c.fillStyle = RIG_PAL.hullTop; c.fillRect(x - 92, g - 12, 176, 4);
  c.fillStyle = RIG_PAL.deck; c.fillRect(x - 70, g - 15, 140, 3);   // pipes on the deck
  c.fillStyle = RIG_PAL.bridge; c.fillRect(x - 86, g - 31, 22, 19); c.fillRect(x - 89, g - 35, 28, 4);   // the bridge
  c.fillStyle = RIG_PAL.funnel; c.fillRect(x - 80, g - 44, 9, 10);   // the funnel
  c.fillStyle = RIG_PAL.stripe; c.fillRect(x - 80, g - 42, 9, 2.5);
  c.fillRect(x + 80, g - 24, 1.6, 10);   // the bow mast
  c.fillStyle = 'rgba(255,230,210,0.35)'; c.fillRect(x - 84, g - 27, 18, 1.6);   // windows catching the light
  c.strokeStyle = 'rgba(230,236,255,0.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 94, g + 1.5); c.lineTo(x - 140, g + 2); c.stroke();   // its wake
  if (n > 0.05) {
    c.globalAlpha = n; c.fillStyle = '#ffe2a0';
    for (let i = 0; i < 4; i++) c.fillRect(x - 84 + i * 5, g - 27, 2.4, 1.6);
    c.fillRect(x - 85, g - 21, 2, 1.4); c.fillRect(x - 76, g - 21, 2, 1.4);
    circle(c, x + 81, g - 25, 1.3, '#ffffff'); circle(c, x + 86, g - 13, 1.2, '#5aff7a');
    c.globalAlpha = 1;
  }
  c.restore();
}
function rigGulls(c, bg, camX, t, n) {
  c.strokeStyle = '#2a2c48'; c.lineWidth = 1.8; c.lineCap = 'round'; c.globalAlpha = 1 - 0.75 * n; c.beginPath();
  for (const gl of bg.gulls) {
    const x = ((gl.x + t * gl.v - camX * 0.04) % (W + 240) + W + 240) % (W + 240) - 120, y = gl.y + Math.sin(t * 0.6 + gl.p) * 10;
    const f = Math.sin(t * gl.f + gl.p), s = gl.s, up = f * 5 * s;   // flapping
    c.moveTo(x - 9 * s, y - up); c.quadraticCurveTo(x - 4 * s, y - 5 * s - up * 0.4, x, y);
    c.quadraticCurveTo(x + 4 * s, y - 5 * s - up * 0.4, x + 9 * s, y - up);
  }
  c.stroke(); c.lineCap = 'butt'; c.globalAlpha = 1;
}

// ---- Close by (world space) -----------------------------------------------------------------------------------------
// The derrick behind the keep: a tall steel lattice tower (x = its middle), a crown block and a travelling block on top,
// a red light on its tip (and floodlights at night).
function rigDerrick(c, x, t, n) {
  const g = GROUND, top = g - 350, bw = 54, tw = 13, lx = y => lerp(bw, tw, (g - y) / (g - top));
  c.fillStyle = '#56607a';
  poly(c, [x - bw, g, x - tw, top, x - tw + 5, top, x - bw + 6, g]); poly(c, [x + bw, g, x + tw, top, x + tw - 5, top, x + bw - 6, g]);
  c.strokeStyle = '#6b7690'; c.lineWidth = 2; c.beginPath();   // the bracing
  for (let y = g - 8, s = 0; y > top + 10; y -= 30, s++) {
    const a = lx(y), b = lx(y - 30);
    c.moveTo(x - a + 3, y); c.lineTo(x + a - 3, y);
    if (s % 2) { c.moveTo(x - a + 3, y); c.lineTo(x + b - 3, y - 30); } else { c.moveTo(x + a - 3, y); c.lineTo(x - b + 3, y - 30); }
  }
  c.stroke();
  c.fillStyle = '#8e9ab4'; c.fillRect(x - bw + 1, g - 2, 3, 2); c.fillRect(x - tw, top, 2.2, 20);   // edges in the light
  fillRR(c, x - 24, g - 238, 48, 6, 2, '#4a5268'); c.fillStyle = '#d8b032'; c.fillRect(x - 24, g - 240, 48, 2);   // the monkey board
  fillRR(c, x - 20, top - 14, 40, 15, 3, '#4a5268'); c.fillStyle = '#d8b032'; c.fillRect(x - 20, top - 3, 40, 3);   // the crown block
  const by = g - 210 + Math.sin(t * 0.4) * 30;   // the travelling block, going up and down slowly
  c.strokeStyle = '#2e3446'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 3, top); c.lineTo(x - 3, by); c.moveTo(x + 3, top); c.lineTo(x + 3, by); c.stroke();
  fillRR(c, x - 8, by, 16, 20, 3, '#e0b028'); c.fillStyle = '#9a7418'; c.fillRect(x - 8, by + 8, 16, 3);
  c.strokeStyle = '#3a4054'; c.lineWidth = 2.4; c.beginPath(); c.arc(x, by + 26, 5, -0.2, Math.PI * 1.1); c.stroke();   // its hook
  const on = (t % 1.4) < 0.35;   // the red light on top
  circle(c, x, top - 17, 3.2, on ? '#ff4a3a' : '#7a2a24');
  if (on || n > 0.05) {
    c.save(); c.globalCompositeOperation = 'lighter';
    if (on) ocSoft(c, x, top - 17, 16 + 10 * n, 16 + 10 * n, 0.35 + 0.4 * n, 0);
    if (n > 0.05) {   // floodlights on the monkey board, lighting the deck
      for (const d of [-1, 1]) { circle(c, x + d * 20, g - 236, 2.6, '#fff4d0'); ocSoft(c, x + d * 70, g - 120, 60, 130, 0.12 * n, 2); }
    }
    c.restore();
  }
}
// A helipad on stilts behind the keep's left tower: its deck (seen a little from above: the yellow ring and the H), the
// net round its edge, the lights round it and a windsock.
function rigHelipad(c, x, t, n) {
  const g = GROUND, y = g - 176, hw = 86;
  c.strokeStyle = '#4f5870'; c.lineWidth = 4; c.beginPath();   // the stilts and their bracing
  for (const sx of [x - 52, x + 52]) { c.moveTo(sx, y + 6); c.lineTo(sx, g); }
  c.stroke(); c.lineWidth = 2; c.beginPath();
  for (let yy = y + 10; yy < g - 20; yy += 46) { c.moveTo(x - 52, yy); c.lineTo(x + 52, yy + 46); c.moveTo(x + 52, yy); c.lineTo(x - 52, yy + 46); }
  c.stroke();
  c.strokeStyle = 'rgba(40,44,60,0.7)'; c.lineWidth = 1; c.beginPath();   // the safety net, sloping out from the edge
  for (let i = 0; i <= 14; i++) { const nx = x - hw - 10 + i * (hw * 2 + 20) / 14; c.moveTo(nx, y + 9); c.lineTo(nx + (nx < x ? -6 : 6), y + 3); }
  c.moveTo(x - hw - 16, y + 3); c.lineTo(x + hw + 16, y + 3); c.stroke();
  c.fillStyle = '#39453c'; c.beginPath(); c.ellipse(x, y, hw, 10, 0, 0, Math.PI * 2); c.fill();   // the deck, from a little above
  c.fillRect(x - hw, y, hw * 2, 8); c.beginPath(); c.ellipse(x, y + 8, hw, 10, 0, 0, Math.PI); c.fill();
  c.fillStyle = '#4b5a4e'; c.beginPath(); c.ellipse(x, y, hw - 2, 8.6, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#f2c230'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(x, y, hw * 0.62, 5.2, 0, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#f4f6f2'; c.fillRect(x - 15, y - 1.8, 5, 3.6); c.fillRect(x + 10, y - 1.8, 5, 3.6); c.fillRect(x - 10, y - 0.6, 20, 1.2);   // the H
  c.fillStyle = '#f2c230';   // its edge, striped
  for (let sx = x - hw + 4; sx < x + hw - 6; sx += 14) c.fillRect(sx, y + 9, 7, 3);
  c.fillStyle = '#4f5870'; c.fillRect(x + hw - 6, y - 34, 2.4, 34);   // the windsock
  for (let i = 0; i < 4; i++) {
    const s0 = x + hw - 4 + i * 6, f0 = Math.sin(t * 6 - i * 0.9) * i * 0.7, f1 = Math.sin(t * 6 - (i + 1) * 0.9) * (i + 1) * 0.7;
    const h0 = 5 - i * 0.7, h1 = 5 - (i + 1) * 0.7, y0 = y - 32 + i * 1.2, y1 = y - 32 + (i + 1) * 1.2;
    poly(c, [s0, y0 - h0 + f0, s0 + 6, y1 - h1 + f1, s0 + 6, y1 + h1 + f1, s0, y0 + h0 + f0], i % 2 ? '#f4f1ea' : '#ff7a2e');
  }
  if (n > 0.05) {   // the lights round its edge
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#9aff7a'; c.globalAlpha = n;
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.05 + 0.9 * i / 8); circle(c, x - Math.cos(a) * (hw - 3), y + Math.sin(a) * 8.5, 1.5); }
    c.restore();
  }
}
// Oil drums (x = the middle of the first, k of them side by side, top = one on top of the middle one).
function rigDrums(c, x, k, top) {
  const one = (dx, dy, col) => {
    fillRR(c, dx - 11, dy - 30, 22, 30, 3, col); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(dx - 11, dy - 21, 22, 2.4); c.fillRect(dx - 11, dy - 10, 22, 2.4);
    c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(dx - 8, dy - 28, 3, 26);
    c.fillStyle = shade(col, 0.2); c.beginPath(); c.ellipse(dx, dy - 30, 10.5, 2.6, 0, 0, Math.PI * 2); c.fill();
  };
  const cols = ['#2f6a8e', '#b0402e', '#3e7a46'];
  for (let i = 0; i < k; i++) one(x + i * 23, GROUND, cols[i % 3]);
  if (top) one(x + (k - 1) * 11.5, GROUND - 31, '#c8902a');
}
// Pipes running low along the back of the deck from xa to xb, with flanges, a riser and a red valve wheel.
function rigPipes(c, xa, xb, x0, x1) {
  const a = Math.max(xa, x0 - 10), b = Math.min(xb, x1 + 10);
  if (b <= a) return;
  const g = GROUND;
  for (const [y, r, col] of [[g - 7, 5, '#7a8496'], [g - 17, 3.6, '#b8762e']]) {
    c.fillStyle = col; c.fillRect(a, y - r, b - a, r * 2);
    c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(a, y - r + 1, b - a, 1.4);
    c.fillStyle = shade(col, -0.3);
    for (let fx = Math.ceil(a / 64) * 64; fx < b; fx += 64) c.fillRect(fx - 2, y - r - 1.5, 4, r * 2 + 3);   // flanges
  }
  c.fillStyle = '#4a5264'; for (let sx = Math.ceil(a / 64) * 64 + 30; sx < b; sx += 64) c.fillRect(sx - 3, g - 3, 6, 3);   // the stands
  if (xb > x0 && xb < x1 + 30) {   // where it ends: a riser going up, and a valve
    c.fillStyle = '#7a8496'; c.fillRect(xb - 4, g - 34, 8, 30); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(xb - 3, g - 34, 1.4, 30);
    c.fillStyle = '#5a6274'; c.fillRect(xb - 7, g - 26, 14, 5);
    c.strokeStyle = '#d23a2c'; c.lineWidth = 2.4; c.beginPath(); c.arc(xb, g - 38, 7, 0, Math.PI * 2);
    c.moveTo(xb - 7, g - 38); c.lineTo(xb + 7, g - 38); c.moveTo(xb, g - 45); c.lineTo(xb, g - 31); c.stroke();
    circle(c, xb, g - 38, 2, '#8a2218');
  }
}
// The low yellow railing along the back of the deck (from x 0 to the deck's end), with a life ring here and there.
function rigRailing(c, x0, x1, end) {
  const g = GROUND, a = Math.max(0, Math.floor(x0 / 40) * 40), b = Math.min(end - 6, x1);
  if (b <= a) return;
  c.fillStyle = '#a8862c';
  for (let px = a; px <= b; px += 40) c.fillRect(px - 1.2, g - 25, 2.4, 25);
  c.fillRect(a, g - 26, b - a, 2.4); c.fillRect(a, g - 14, b - a, 2);
  c.fillStyle = 'rgba(255,236,160,.35)'; c.fillRect(a, g - 26, b - a, 0.8);
  for (const rx of [612, 1004]) {   // life rings
    if (rx < x0 - 20 || rx > x1 + 20 || rx > end) continue;
    c.strokeStyle = '#ff6a2a'; c.lineWidth = 4; c.beginPath(); c.arc(rx, g - 16, 6.5, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#f4f1ea'; c.beginPath();
    for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2 + 0.4; c.moveTo(rx + Math.cos(an) * 6.5, g - 16 + Math.sin(an) * 6.5); c.arc(rx, g - 16, 6.5, an, an + 0.45); }
    c.stroke();
  }
}
// One of the rig's legs (x = its middle) from under the deck down into the sea: painted steel above the water with a yellow
// band where the waves splash, darker and covered in barnacles and weed under it, foam round it at the waterline.
function rigLeg(c, x, yS, bot, t) {
  const g = GROUND, r = 15;
  c.fillStyle = '#566174'; c.fillRect(x - r, g + 20, r * 2, yS - g - 20);
  c.fillStyle = '#8a96aa'; c.fillRect(x - r + 4, g + 20, 3.5, yS - g - 20);
  c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x + r - 7, g + 20, 7, yS - g - 20);
  c.fillStyle = '#e4b42c'; c.fillRect(x - r, yS - 14, r * 2, 14);   // the splash zone
  c.fillStyle = '#b88a1e'; c.fillRect(x - r, yS - 14, r * 2, 2); c.fillStyle = '#fff0a8'; c.fillRect(x - r + 4, yS - 12, 3.5, 12);
  c.fillStyle = '#2c5672'; c.fillRect(x - r, yS, r * 2, bot - yS);   // under the water
  c.fillStyle = '#3d6e8c'; c.fillRect(x - r + 4, yS, 3.5, bot - yS);
  c.fillStyle = 'rgba(8,24,44,.3)'; c.fillRect(x + r - 7, yS, 7, bot - yS);
  fillRR(c, x - r - 4, yS + 62, r * 2 + 8, 14, 4, '#28506c');   // a collar where the braces meet
  c.fillStyle = '#5d8898';   // barnacles and mussels
  for (let i = 0; i < 9; i++) { const by = yS + 3 + hash(x + i * 3.1) * 50, bx = x - r + 2 + hash(x * 1.7 + i) * (r * 2 - 4); c.fillRect(bx, by, 2.4, 2); }
  c.strokeStyle = '#3c7a5a'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath();   // weed waving in the water
  for (let i = 0; i < 3; i++) {
    const sx = x - r + 4 + i * 11, sy = yS + 40 + hash(x + i) * 30, sw = Math.sin(t * 1.4 + i + x) * 5;
    c.moveTo(sx, sy); c.quadraticCurveTo(sx - 3 + sw * 0.5, sy - 10, sx + sw, sy - 20 - 6 * hash(i + x));
  }
  c.stroke(); c.lineCap = 'butt';
}
function rigLegFoam(c, x, yS, t) {   // foam round a leg at the waterline (the waves slap it)
  const r = 15, w = ocWave(x, t);
  c.fillStyle = 'rgba(240,252,255,0.9)'; c.beginPath();
  for (let i = 0; i < 7; i++) {
    const side = i < 4 ? -1 : 1, j = i % 4, px = x + side * (r + 2 + j * 4.5) + Math.sin(t * 2.6 + i) * 1.4, py = yS + w + 1 + Math.sin(t * 3.4 + i * 1.3) * 1.2;
    const pr = (3.2 - j * 0.6) * (0.8 + 0.25 * Math.sin(t * 4 + i * 2));
    c.moveTo(px + pr, py); c.arc(px, py, pr, 0, Math.PI * 2);
  }
  c.fill();
  c.strokeStyle = 'rgba(240,252,255,0.55)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, yS + w + 2, r + 10 + Math.sin(t * 2) * 2, 3, 0, 0.1, Math.PI - 0.1); c.stroke();
}
// The ladder from the deck's end down to the water: a steel stair (treads with yellow noses) following the ramp (groundAt),
// a handrail on each side and a striped post at the top with a lamp.
function rigLadder(c, L, yS, t, n) {
  const S = L.slope || [1260, 1300, 46], ns = rigSteps(L), g = GROUND, xe = S[0];
  c.strokeStyle = '#3a4250'; c.lineWidth = 2; c.beginPath();   // the far handrail (a little higher, darker)
  for (let i = 0; i < ns; i++) { const sx = RIG_STEP[i * 2] - 3, sy = RIG_STEP[i * 2 + 1] - 30; if (i) c.lineTo(sx, sy); else c.moveTo(sx, sy); }
  c.stroke();
  c.fillStyle = '#434c5c'; c.beginPath(); c.moveTo(xe - 2, g + 4);   // the stringer under the steps, into the water
  for (let i = 0; i < ns; i++) c.lineTo(RIG_STEP[i * 2] + 2, RIG_STEP[i * 2 + 1] + 3);
  c.lineTo(S[1] + 10, yS + 4); c.lineTo(S[1] + 10, yS + 12);
  for (let i = ns - 1; i >= 0; i--) c.lineTo(RIG_STEP[i * 2] - 3, RIG_STEP[i * 2 + 1] + 10);
  c.lineTo(xe - 6, g + 12); c.closePath(); c.fill();
  c.strokeStyle = '#4a5464'; c.lineWidth = 3; c.beginPath(); c.moveTo(xe - 30, g + 21); c.lineTo(RIG_STEP[Math.min(ns - 1, 3) * 2], RIG_STEP[Math.min(ns - 1, 3) * 2 + 1] + 9); c.stroke();   // a strut from the deck
  for (let i = 1; i < ns; i++) {   // the treads
    const x = RIG_STEP[i * 2], y = RIG_STEP[i * 2 + 1];
    c.fillStyle = '#6c7888'; c.fillRect(x - 4, y, 8, 3); c.fillStyle = '#e8bc2e'; c.fillRect(x - 4, y, 8, 1.2);
  }
  c.strokeStyle = '#d8ac2c'; c.lineWidth = 2.4; c.beginPath();   // the near handrail and its posts
  for (let i = 0; i < ns; i++) { const sx = RIG_STEP[i * 2], sy = RIG_STEP[i * 2 + 1] - 26; if (i) c.lineTo(sx, sy); else c.moveTo(sx, sy); }
  for (const i of [0, Math.floor(ns / 2), ns - 1]) { c.moveTo(RIG_STEP[i * 2], RIG_STEP[i * 2 + 1] - 26); c.lineTo(RIG_STEP[i * 2], RIG_STEP[i * 2 + 1]); }
  c.stroke();
  const px = xe - 5;   // the striped post at the top, with a lamp
  c.fillStyle = '#1e1e24'; c.fillRect(px - 2.5, g - 34, 5, 34);
  c.fillStyle = '#f2c230'; for (let y = g - 34; y < g; y += 8) c.fillRect(px - 2.5, y, 5, 4);
  fillRR(c, px - 5, g - 42, 10, 8, 2, '#3a4252'); c.fillStyle = n > 0.05 ? '#fff0b0' : '#c8c8b8'; c.fillRect(px - 3, g - 38, 6, 3);
  c.strokeStyle = '#ff6a2a'; c.lineWidth = 3.4; c.beginPath(); c.arc(px - 9, g - 20, 5.5, 0, Math.PI * 2); c.stroke();   // a life ring on it
  c.strokeStyle = '#f4f1ea'; c.beginPath(); c.arc(px - 9, g - 20, 5.5, 0.3, 0.8); c.moveTo(px - 9 + Math.cos(3.4) * 5.5, g - 20 + Math.sin(3.4) * 5.5); c.arc(px - 9, g - 20, 5.5, 3.4, 3.9); c.stroke();
  if (n > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; ocSoft(c, px, g - 37, 34, 30, 0.35 * n, 0); ocSoft(c, px + 20, yS - 10, 50, 40, 0.12 * n, 2); c.restore(); }
}
// The deck's front from x0 to its end (xe): the steel plate (solid panels with rivets, grating panels), the yellow-black
// safety edge, the big girder under it and a pipe hanging under that; the end of the deck at xe.
function rigDeck(c, x0, x1, xe, t) {
  const g = GROUND, a = x0, b = Math.min(x1, xe);
  if (b <= a) return;
  c.fillStyle = '#636f7e'; c.fillRect(a, g, b - a, 8);
  c.fillStyle = '#2b323c';   // grating panels (every other panel), the rest solid plate with rivets
  for (let px = Math.floor(a / 96) * 96; px < b; px += 96) {
    if ((px / 96) % 2) { for (let sx = Math.max(px + 3, a); sx < Math.min(px + 93, b); sx += 4) c.fillRect(sx, g + 1.6, 2, 5); }
  }
  c.fillStyle = '#4a5462'; for (let px = Math.floor(a / 96) * 96; px < b; px += 96) c.fillRect(px, g, 1.5, 8);
  c.fillStyle = '#8c98a8'; for (let px = Math.floor(a / 96) * 96; px < b; px += 96) if (!((px / 96) % 2)) for (let k = 8; k < 92; k += 12) c.fillRect(px + k, g + 4.2, 1.6, 1.6);
  c.fillStyle = '#b4c2d2'; c.fillRect(a, g, b - a, 1.4);   // the top edge, in the light
  c.fillStyle = '#1c1c22'; c.fillRect(a, g + 8, b - a, 5);   // the safety edge: yellow and black stripes
  c.fillStyle = '#f0c030'; c.beginPath();
  for (let hx = Math.floor(a / 14) * 14; hx < b; hx += 14) { c.moveTo(hx, g + 13); c.lineTo(hx + 5, g + 8); c.lineTo(hx + 11, g + 8); c.lineTo(hx + 6, g + 13); }
  c.fill();
  c.fillStyle = '#3a424e'; c.fillRect(a, g + 13, b - a, 10);   // the girder
  c.fillStyle = '#56606e'; c.fillRect(a, g + 13, b - a, 1.6); c.fillRect(a, g + 21, b - a, 2);
  c.fillStyle = '#2a3038'; for (let px = Math.floor(a / 32) * 32; px < b; px += 32) c.fillRect(px, g + 14.6, 2, 6.4);
  c.fillStyle = '#6c7686'; c.fillRect(a, g + 27, b - a, 5); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(a, g + 28, b - a, 1.2);   // a pipe under it
  c.fillStyle = '#2e3440'; for (let px = Math.floor(a / 64) * 64 + 20; px < b; px += 64) c.fillRect(px, g + 23, 2, 5);
  if (xe >= x0 && xe <= x1 + 20) {   // the end of the deck
    c.fillStyle = '#1c1c22'; c.fillRect(xe - 6, g - 1, 6, 24);
    c.fillStyle = '#f0c030'; for (let y = g - 1; y < g + 23; y += 6) c.fillRect(xe - 6, y, 6, 3);
  }
}
// A navigation buoy bobbing far out (x), red and white with a light on top, cut off by the water in front of it.
function rigBuoy(c, x, yS, t, n) {
  const y = yS + ocWave(x, t) + Math.sin(t * 1.7) * 1.5, a = Math.sin(t * 1.1) * 0.08;
  c.save(); c.translate(x, y); c.rotate(a);
  poly(c, [-12, 10, -9, -12, 9, -12, 12, 10], '#d8402f'); c.fillStyle = '#f4f1ea'; c.fillRect(-10, -4, 20, 6);
  c.fillStyle = '#3a3a44'; c.fillRect(-1.5, -30, 3, 18); c.fillRect(-7, -20, 14, 2);
  poly(c, [-5, -30, 0, -38, 5, -30], '#3a3a44');
  const on = (t % 2.2) < 0.4;
  circle(c, 0, -34, 2.4, on ? '#ffe680' : '#8a8058');
  if (on) { c.globalCompositeOperation = 'lighter'; ocSoft(c, 0, -34, 18 + 12 * n, 18 + 12 * n, 0.4 + 0.4 * n, 0); }
  c.restore();
}

THEMES.sea = {
  fog: [200, 222, 242, 0.08],
  bg(bg, L, r) {
    bg.stars = Array.from({ length: 50 }, () => ({ x: r() * W, y: 20 + r() * 300, s: 0.6 + r() * 1.2, p: r() * 6 }));
    bg.clouds = Array.from({ length: 6 }, () => ({ x: r() * (W + 400) - 200, y: 70 + r() * 150, s: 0.6 + r() * 0.8 }));
    bg.streaks = Array.from({ length: 6 }, () => ({ x: r() * (W + 500) - 250, y: 330 + r() * 90, w: 90 + r() * 200 }));
    bg.gulls = Array.from({ length: 6 }, () => ({ x: r() * (W + 240), y: 150 + r() * 170, s: 0.7 + r() * 0.5, v: 10 + r() * 16, f: 5 + r() * 3, p: r() * 6 }));
  },
  backdrop(c, L, camX, bg) {
    const g = GROUND, t = G.t, n = G.night || 0;
    rigGrads(c, n);
    // Only paint the rows of the backdrop that are on screen (y0..y1, from the transform render() set), like js/mountain.js.
    const T = c.getTransform ? c.getTransform() : null, ks = T && T.d > 0 ? T.d : RES;
    const y0 = T ? Math.max(-60, -T.f / ks - 2) : -60, y1 = T ? Math.min(SEA_BOT, (H * RES - T.f) / ks + 2) : SEA_BOT;
    c.fillStyle = RIG_SKY; c.fillRect(0, y0, W + 40, g + 2 - y0);
    if (n > 0.02) {   // stars come out at night
      c.fillStyle = '#fff';
      for (const s of bg.stars) { if (s.y < y0) continue; c.globalAlpha = n * (0.35 + 0.65 * Math.sin(t * 1.3 + s.p) ** 2); c.fillRect(s.x, s.y, s.s, s.s); }
      c.globalAlpha = 1;
    }
    const sx = RIG_SUN[0] - camX * 0.012, sy = g - RIG_SUN[1], moon = n > 0.5;   // the low sun (at night the moon)
    c.fillStyle = moon ? '#c8d6ff' : '#ffd6a0';
    for (const [rad, a] of RIG_SUNGLOW) { c.globalAlpha = a * (moon ? 0.6 : 1 - n); circle(c, sx, sy, rad); }
    c.globalAlpha = 1;
    circle(c, sx, sy, 30, moon ? '#eef1fa' : '#ffefc4');
    if (moon) { circle(c, sx - 9, sy - 6, 6, '#d6dcec'); circle(c, sx + 10, sy + 8, 4.5, '#d6dcec'); circle(c, sx + 4, sy - 13, 3, '#d6dcec'); }
    const lit = moon ? '#6a7094' : '#fff0e6', shd = moon ? '#4a5076' : '#e2aab8';
    for (const cl of bg.clouds) { const x = ((cl.x - camX * 0.02 + t * 2.5) % (W + 400) + W + 400) % (W + 400) - 200; dmCloud(c, x, cl.y, cl.s, lit, shd); }   // (js/dam.js)
    for (const s of bg.streaks) {   // thin streaks of cloud low over the sea, lit pink by the sun
      const x = ((s.x - camX * 0.03 + t * 4) % (W + 500) + W + 500) % (W + 500) - 250;
      fillRR(c, x, s.y, s.w, 4.5, 2.2, moon ? 'rgba(120,130,180,0.4)' : 'rgba(255,178,190,0.5)'); fillRR(c, x + s.w * 0.3, s.y - 5, s.w * 0.4, 4, 2, moon ? 'rgba(140,150,200,0.3)' : 'rgba(255,206,200,0.42)');
    }
    rigGulls(c, bg, camX, t, n);
    // The sea, out to the horizon: hazy where it meets the sky, then deep blue, with the sun's glittering path and glints.
    c.fillStyle = RIG_SEA; c.fillRect(0, g - 1, W + 40, Math.max(0, y1 - g + 1));
    c.fillStyle = moon ? 'rgba(220,230,255,0.5)' : 'rgba(255,226,190,0.7)'; c.fillRect(0, g - 1, W + 40, 1.6);   // the horizon line
    const yG = Math.min(y1, g + 70);
    c.fillStyle = moon ? '#dfe8ff' : '#ffdca0';
    for (let y = g + 2, row = 0; y < yG; y += 3, row++) {   // the glittering path under the sun
      const d = y - g, spread = 10 + d * 1.6;
      for (let j = 0; j < 3; j++) {
        const h = hash(row * 7.3 + j * 1.9 + Math.floor(t * 3 + j) * 0.37);
        if (h < 0.35) continue;
        c.globalAlpha = (moon ? 0.5 : 0.85 - 0.4 * n) * (1 - d / 90) * h;
        c.fillRect(sx + (h - 0.5) * 2 * spread - 4, y, 4 + d * 0.15 + h * 8, 1.2 + d * 0.012);
      }
    }
    c.fillStyle = '#ffffff';   // glints all over
    for (let i = 0; i < 46; i++) {
      const gy = g + 3 + hash(i * 2.7) * (yG - g - 3), a = Math.sin(t * (1.4 + hash(i) * 2) + i * 3);
      if (a < 0.5) continue;
      const gx = ((hash(i * 5.1) * (W + 200) - camX * (0.05 + (gy - g) * 0.004)) % (W + 200) + W + 200) % (W + 200) - 100;
      c.globalAlpha = (a - 0.5) * 1.2 * (1 - 0.5 * n); c.fillRect(gx, gy, 3 + (gy - g) * 0.12, 1);
    }
    c.globalAlpha = 1;
    // Far away on the horizon: an oil rig with its flare, and a tanker creeping along.
    rigTanker(c, ((330 + t * 2.2 - camX * 0.025) % (W + 560) + W + 560) % (W + 560) - 280, g, n);
    rigFarRig(c, RIG_FAR[0] - camX * RIG_FAR[1], g, t, n);
    if (n > 0.01) {   // (the sky, the sea, the rig and the ship are darker at night already: just the flare's glow)
      c.save(); c.globalCompositeOperation = 'lighter'; const fx = RIG_FAR[0] - camX * RIG_FAR[1] + 67 * 0.62;
      c.fillStyle = '#ff9a4a'; c.globalAlpha = 0.3 * n; circle(c, fx, g - 59 * 0.62, 4); c.restore();
    }
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const t = G.t, n = G.night || 0, xe = rigEnd(L), yS = ocSea(), bot = VY1 + 20, g = GROUND;
    // Behind the keep: the derrick and the helipad. Pipes, a valve and oil drums at the back of the deck, and the railing.
    if (vis(300, 80)) rigDerrick(c, 300, t, n);
    if (vis(36, 110)) rigHelipad(c, 36, t, n);
    rigPipes(c, 0, 502, x0, x1);
    if (vis(80, 60)) rigDrums(c, 62, 2, true);
    rigRailing(c, x0, x1, xe);
    // The sea (the same water js/fortart.js paints over the swimmers), under the deck too.
    ocCache(c, yS);
    c.beginPath(); c.moveTo(x0, yS - 20); c.lineTo(x1, yS - 20); ocLine(c, x1, x0, yS, t); c.closePath();   // the near surface, the sky in it
    c.fillStyle = OC_BAND; c.fill();
    c.beginPath(); c.moveTo(x0, bot); ocLine(c, x0, x1, yS, t); c.lineTo(x1, bot); c.closePath();
    c.fillStyle = OC_BODY; c.fill();
    c.strokeStyle = 'rgba(214,244,255,0.4)'; c.lineWidth = 4.5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x0, yS); ocLine(c, x0, x1, yS, t); c.stroke();
    c.strokeStyle = '#effbff'; c.lineWidth = 1.7; c.stroke(); c.lineJoin = 'miter';
    c.fillStyle = '#ffffff';   // glints on the surface
    for (let gx = Math.floor(x0 / 37) * 37; gx < x1; gx += 37) {
      const h = hash(gx * 0.19), a = Math.sin(t * (1.5 + h * 2) + gx * 0.7);
      if (a < 0.35) continue;
      c.globalAlpha = (a - 0.35) * 1.3; c.fillRect(gx + h * 30, yS - 3 - hash(gx * 1.3) * 12 + ocWave(gx, t) * 0.5, 4 + h * 9, 1.2);
    }
    c.globalAlpha = 1;
    c.fillStyle = 'rgba(190,232,255,0.07)';   // shafts of light down into the water (swaying slowly), and bubbles
    for (let sx = Math.floor(x0 / 170) * 170; sx < x1 + 60; sx += 170) {
      if (sx < xe - 60 || hash(sx * 0.11) < 0.3) continue;
      const sw = Math.sin(t * 0.5 + sx) * 10, w = 18 + hash(sx) * 16;
      poly(c, [sx + sw, yS + 4, sx + sw + w, yS + 4, sx + 70 + w * 1.8, bot, sx + 40, bot]);
    }
    c.fillStyle = 'rgba(210,240,255,0.5)'; c.beginPath();
    for (let bx = Math.floor(x0 / 110) * 110; bx < x1; bx += 110) {
      const P = 3 + hash(bx) * 2, ph = faFrac(t / P + hash(bx * 1.7)), by = bot - ph * (bot - yS - 52), px = bx + hash(bx * 2.3) * 80 + Math.sin(t * 2 + bx) * 3, r = 1.5 + hash(bx * 3.1) * 1.8;
      if (by > yS + 52) { c.moveTo(px + r, by); c.arc(px, by, r, 0, Math.PI * 2); }
    }
    c.fill();
    // Under the deck: its shadow, the legs and their braces, foam round the legs.
    const ue = Math.min(x1, xe);
    if (ue > x0) {
      if (RIG_SHC !== c || RIG_SHY !== yS) {   // (made once per canvas)
        RIG_SHC = c; RIG_SHY = yS; RIG_SHADE = c.createLinearGradient(0, g + 18, 0, yS + 50);
        RIG_SHADE.addColorStop(0, 'rgba(10,16,34,0.62)'); RIG_SHADE.addColorStop(0.45, 'rgba(10,18,40,0.42)'); RIG_SHADE.addColorStop(1, 'rgba(10,20,44,0)');
      }
      c.fillStyle = RIG_SHADE; c.fillRect(x0, g + 18, Math.min(ue, xe - 4) - x0, yS + 32 - g);
      if (xe < x1 + 30) { for (let j = 0; j < 4; j++) { c.globalAlpha = 0.8 - j * 0.2; c.fillRect(xe - 4 + j * 8, g + 18, 8, yS + 32 - g); } c.globalAlpha = 1; }   // (fading out past the deck's end)
      c.strokeStyle = '#26486a'; c.lineWidth = 7; c.beginPath();   // the braces under the water
      for (let i = 0; i + 1 < RIG_LEGS.length; i++) {
        const a = RIG_LEGS[i], b = RIG_LEGS[i + 1];
        if (b < x0 - 20 || a > x1 + 20) continue;
        c.moveTo(a, yS + 69); c.lineTo(b, yS + 69); c.moveTo(a, yS + 69); c.lineTo(lerp(a, b, 0.5), yS + 150); c.moveTo(b, yS + 69); c.lineTo(lerp(a, b, 0.5), yS + 150);
        c.moveTo(a, yS + 16); c.lineTo(lerp(a, b, 0.5), yS + 69); c.moveTo(b, yS + 16); c.lineTo(lerp(a, b, 0.5), yS + 69);
      }
      c.stroke();
      c.strokeStyle = '#4c5668'; c.lineWidth = 6; c.beginPath();   // and the one above it
      for (let i = 0; i + 1 < RIG_LEGS.length; i++) { const a = RIG_LEGS[i], b = RIG_LEGS[i + 1]; if (b < x0 - 20 || a > x1 + 20) continue; c.moveTo(a, g + 36); c.lineTo(b, g + 36); }
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1.4; c.beginPath();
      for (let i = 0; i + 1 < RIG_LEGS.length; i++) { const a = RIG_LEGS[i], b = RIG_LEGS[i + 1]; if (b < x0 - 20 || a > x1 + 20) continue; c.moveTo(a, g + 34.4); c.lineTo(b, g + 34.4); }
      c.stroke();
      for (const lx of RIG_LEGS) if (vis(lx, 30)) { rigLeg(c, lx, yS, bot, t); rigLegFoam(c, lx, yS, t); }
    }
    rigDeck(c, x0, x1, xe, t);
    if (vis(xe + 20, 60)) rigLadder(c, L, yS, t, n);
    if (vis(2330, 40)) rigBuoy(c, 2330, yS, t, n);
  },
  front(c, L, camX) {   // sea spray blowing in the wind, and banks of mist drifting low over the water
    const t = G.t, few = IS_TOUCH, yS = ocSea(), span = VW + 60;
    for (let i = 0; i < (few ? 3 : 6); i++) {   // mist
      const x = camX + ((((hash(i * 3.3) * span + t * (8 + 6 * hash(i)) - camX * 0.2) % span) + span) % span) - 30;
      const y = yS - 6 - hash(i * 1.7) * 26 + Math.sin(t * 0.3 + i) * 4, a = 0.07 + 0.05 * Math.sin(t * 0.4 + i * 2);
      ocSoft(c, x, y, 130 + 90 * hash(i * 5.1), 12 + 8 * hash(i * 2.2), a, 2);
    }
    c.fillStyle = '#f2fbff';
    const ns = few ? 18 : 36, gust = Math.sin(t * 0.5) * 30, xs = rigEnd(L) - 40;
    c.beginPath();
    for (let i = 0; i < ns; i++) {   // fine spray blowing low over the water (each drop lifts off a wave, drifts and falls back)
      const d = 0.3 + hash(i + 31) * 0.7, sp = 70 + 120 * d;
      const x = camX + ((((hash(i) * span + t * sp + gust * d - camX * (0.3 + 0.7 * d)) % span) + span) % span) - 30;
      if (x < xs) continue;
      const ph = faFrac(t * (0.35 + 0.3 * hash(i + 3)) + hash(i + 9)), y = yS - 2 - Math.sin(ph * Math.PI) * (8 + 30 * hash(i + 5) * d), r = 0.7 + 1.2 * d;
      c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2);
    }
    c.globalAlpha = 0.55; c.fill();
    const xe = rigEnd(L);   // spray thrown up where the waves hit the rig's legs and the ladder
    for (let j = 0; j <= RIG_LEGS.length; j++) {
      const lx = j < RIG_LEGS.length ? RIG_LEGS[j] : xe + 40;
      if (lx < camX - 60 || lx > camX + VW + 60) continue;
      for (let i = 0; i < (few ? 4 : 7); i++) {
        const P = 1.6 + hash(lx + i) * 0.8, ph = faFrac(t / P + hash(i * 2.9 + lx)), px = lx + (hash(i * 4.1) - 0.5) * 30 + ph * 26;
        const py = yS - Math.sin(ph * Math.PI) * (10 + 22 * hash(i * 1.3 + lx)) + ph * 6, r = 1 + 1.6 * hash(i * 6.7);
        c.globalAlpha = (1 - ph) * 0.8; c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
      }
    }
    c.globalAlpha = 1;
  },
};
