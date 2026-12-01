'use strict';
// WASHINGTON DC (v0.20, fort 11): the capital, the night of the big parade. The fort stands on a paved stone plaza at the
// end of the long park in the middle of the city; the zombies come across the park's grass and gravel path, past the
// reflecting pool and what's left of the parade. It hooks into THEMES like js/dam.js.
//   backdrop  a night sky (a deep blue dusk in the day): stars, the moon, and now and then a leftover firework bursting and
//             fading. Far away on the horizon: the city's low buildings and their lit windows, a big white domed government
//             building (a made-up one: wings, columns, steps, the dome on its drum, a little lantern on top; floodlit at
//             night), a very tall white obelisk with red lights blinking on top, loose balloons drifting up, and a row of
//             cherry trees in pink blossom in front.
//   back      the plaza: pale stone slabs and a low stone balustrade with bunting along the back, a few things the marching
//             band dropped. A cherry tree and a street lamp behind the keep. Out on the field: grass, the gravel path the
//             zombies walk on, the long shallow reflecting pool behind it (the sky, the lamps and the obelisk in it), cherry
//             trees beyond it, street lamps with strings of red/white/blue bunting between them (one string snapped), metal
//             crowd barriers (some knocked over), a broken parade float with a giant drum, balloons tied on, confetti
//             everywhere. Nothing tall in the fort (x 420 to 1320), so walls, towers and traps read clearly.
//   front     confetti and cherry petals fluttering down (worked out from the clock: nothing to keep or send).
// The Guardian Mech's bay is in js/fortart.js (drawMechBay).

const CP_PLAZA = 1150;                  // the stone plaza ends here (just past the outer wall); the park's grass and gravel after it
const CP_POOL = [1430, 2600];           // the reflecting pool (world x), behind the path
const CP_LAMPS = [1385, 1695, 2005, 2315, 2625];   // street lamps on the field (bunting strung between them; CP_SNAP's string has snapped)
const CP_SNAP = 2;
const CP_DOME = [606, 0.03];            // the domed building in the backdrop: its middle x, parallax
const CP_OBEL = [872, 0.045];           // the obelisk: x, parallax
const CP_CITY = 0.06, CP_ROW = 0.1;     // parallax of the far city and of the row of cherry trees in front of it
const CP_FW = ['#ff5a5a', '#ffffff', '#6ab4ff', '#ffd25a', '#8aff7a', '#ff8ad8'];   // firework colours
const CP_CONF = ['#ff5a6e', '#ffd23f', '#5ab0ff', '#f4f4f4', '#7CFC4A', '#ffb0d0'];   // confetti (the last: cherry petals)
const CP_BUNT = ['#d8402f', '#f2efe8', '#2f5fb0'];   // bunting: plain red, white and blue triangles
const CP_MOONGLOW = [[70, 0.05], [44, 0.1]];   // the moon's glow: [radius, how bright] (rings, cheaper than a gradient)
const CP_SKY = [[0, [30, 40, 98], [7, 10, 30]], [0.4, [58, 66, 138], [14, 18, 52]], [0.68, [130, 96, 162], [30, 30, 74]],
  [0.86, [226, 138, 134], [52, 46, 92]], [1, [255, 192, 140], [86, 64, 98]]];   // the sky: [where, dusk (the day), night]
const CP_PALS = {   // far away: [dusk, night] (the white stone is floodlit at night, so it stays bright)
  lit: [[238, 230, 238], [234, 226, 206]], wall: [[214, 206, 222], [204, 194, 178]], shade: [[176, 168, 198], [156, 148, 142]],
  dark: [[110, 104, 140], [80, 76, 88]], dome: [[242, 236, 244], [240, 232, 212]], domeSh: [[196, 188, 214], [182, 172, 160]],
  city: [[90, 86, 138], [26, 30, 62]], bloom: [[246, 176, 206], [146, 98, 136]],
  bloomSh: [[212, 130, 172], [108, 70, 108]], leaf: [[66, 100, 82], [28, 44, 58]], trunk: [[76, 54, 66], [30, 26, 40]],
  grass: [[52, 82, 64], [18, 30, 38]], haze: [[255, 206, 192], [96, 92, 150]], mound: [[64, 98, 74], [24, 38, 46]],
  poolFar: [[226, 168, 170], [58, 56, 102]], poolMid: [[150, 120, 170], [36, 42, 86]], poolNear: [[78, 86, 148], [20, 26, 60]],
  balR: [[226, 74, 70], [130, 52, 70]], balW: [[236, 232, 236], [150, 150, 170]], balB: [[64, 104, 196], [40, 58, 120]],
};
const CP_PAL = {}, CP_BALS = ['', '', ''], CP_BALW = ['#e2453f', '#f2efe8', '#3c6cc8'];   // (balloon colours: far away, mixed for the dark; close by)
let CP_GC = null, CP_GN = -1, CP_SKYG = null;
const cpMix = (a, b, k) => `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
const cpWrap = (v, span) => ((v % span) + span) % span;

function cpGrads(c, n) {   // the sky and the far colours: made again only when the canvas or the dark changes (21 steps)
  const k = Math.round(clamp(n, 0, 1) * 20);
  if (CP_GC === c && CP_GN === k) return;
  CP_GC = c; CP_GN = k;
  CP_SKYG = c.createLinearGradient(0, 0, 0, GROUND);
  for (const [at, d, nt] of CP_SKY) CP_SKYG.addColorStop(at, cpMix(d, nt, k / 20));
  for (const key in CP_PALS) CP_PAL[key] = cpMix(CP_PALS[key][0], CP_PALS[key][1], k / 20);
}

// ---- Far away (screen space) ----------------------------------------------------------------------------------------
// Leftover fireworks: a few slots, each now and then sending a rocket up and bursting (sparks flying out, drooping, fading).
function cpFireworks(c, camX, t, n, few) {
  const g = GROUND;
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let k = 0, nk = few ? 2 : 3; k < nk; k++) {
    const P = 5.5 + 3 * hash(k * 3.7), u = t / P + hash(k * 9.1), cyc = Math.floor(u), ph = u - cyc;
    if (ph > 0.6) continue;   // (a quiet gap before the next one)
    const x = 110 + hash(k * 5.3 + cyc * 0.71) * (W - 220) - camX * 0.01, y = 64 + hash(k * 2.9 + cyc * 1.37) * 150;
    const col = CP_FW[Math.floor(hash(k * 1.3 + cyc * 3.3) * CP_FW.length)], a0 = 0.5 + 0.5 * n;
    if (ph < 0.1) {   // the rocket going up, with a fading tail
      const p = ph / 0.1, ry = lerp(g - 30, y, 1 - (1 - p) * (1 - p)), rx = x + (1 - p) * 14;
      c.strokeStyle = '#ffe2a8'; c.lineWidth = 1.4; c.globalAlpha = 0.7 * a0;
      c.beginPath(); c.moveTo(rx, ry); c.lineTo(rx + 2, ry + 16); c.stroke();
      continue;
    }
    const p = (ph - 0.1) / 0.5, R = 34 + 30 * hash(k + cyc * 0.37), r = R * (1 - (1 - p) ** 3), dr = 22 * p * p, fade = (1 - p) ** 1.4;
    if (p < 0.12) { const f = 1 - p / 0.12; c.globalAlpha = f * 0.25 * a0; circle(c, x, y, 10 + 20 * p, col); c.globalAlpha = f * 0.8 * a0; circle(c, x, y, 3 + 4 * f, '#fff8e0'); }   // the flash
    const ns = 18, sp = hash(k + cyc) * 2;
    c.strokeStyle = col; c.lineWidth = 1; c.globalAlpha = fade * a0 * 0.45; c.beginPath();
    for (let i = 0; i < ns; i++) {   // sparks: trails flying out from the middle and drooping...
      const an = (i / ns) * Math.PI * 2 + sp, ca = Math.cos(an), sa = Math.sin(an);
      c.moveTo(x + ca * r * 0.3, y + sa * r * 0.3 + dr * 0.2); c.quadraticCurveTo(x + ca * r * 0.75, y + sa * r * 0.75 + dr * 0.4, x + ca * r, y + sa * r + dr);
    }
    c.stroke();
    c.fillStyle = col; c.globalAlpha = fade * a0; c.beginPath();
    for (let i = 0; i < ns; i++) { const an = (i / ns) * Math.PI * 2 + sp, px = x + Math.cos(an) * r, py = y + Math.sin(an) * r + dr; c.rect(px - 1.3, py - 1.3, 2.6, 2.6); }   // ...with bright heads
    c.fill();
    if (hash(k * 4.4 + cyc) < 0.5) {   // some have a second, smaller ring in white
      c.fillStyle = '#fff4dc'; c.globalAlpha = fade * a0 * 0.8; c.beginPath();
      for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2 + sp + 0.2, px = x + Math.cos(an) * r * 0.55, py = y + Math.sin(an) * r * 0.55 + dr * 0.8; c.rect(px - 1, py - 1, 2, 2); }
      c.fill();
    }
    if (p > 0.45) {   // glitter twinkling as it dies away
      c.fillStyle = '#fff6d8'; c.globalAlpha = fade * a0 * 1.6;
      for (let i = 0; i < 10; i++) if (Math.sin(t * 30 + i * 7.1) > 0.2) { const an = i * 2.3 + cyc; c.fillRect(x + Math.cos(an) * r * 0.9, y + Math.sin(an) * r * 0.9 + dr * 1.2, 1.6, 1.6); }
    }
  }
  c.restore();
}
// The far city along the horizon: low buildings (made once in bg), their lit windows (all in one path).
function cpCity(c, bg, camX, n) {
  const g = GROUND, off = camX * CP_CITY, xr = W + 40, dx = CP_DOME[0] - camX * CP_DOME[1];
  const hid = (x, b) => x > xr || x + b.w < 0 || (b.h < 70 && x > dx - 150 && x + b.w < dx + 150);   // (off screen, or behind the domed building's wings)
  c.fillStyle = CP_PAL.city; c.beginPath();
  for (const b of bg.city) { const x = b.x - off; if (hid(x, b)) continue; c.rect(x, g - b.h, b.w, b.h); if (b.cap) c.rect(x + b.w * 0.4, g - b.h - b.cap, 3, b.cap); }
  c.fill();
  c.fillStyle = '#ffd98a'; c.globalAlpha = 0.3 + 0.6 * n; c.beginPath();
  for (const b of bg.city) {
    const x = b.x - off; if (hid(x, b)) continue;
    const wn = b.win, y0 = g - b.h;
    for (let i = 0; i < wn.length; i += 2) { const y = y0 + wn[i + 1]; if (y > g - 38) break; c.rect(x + wn[i], y, 1.8, 2.4); }   // (lower down, the cherry trees hide them)
  }
  c.fill(); c.globalAlpha = 1;
  if (n > 0.05) {   // red lights on the tall ones
    c.fillStyle = '#ff5a4a'; c.globalAlpha = n * (Math.sin(G.t * 2.1) > 0 ? 1 : 0.3);
    for (const b of bg.city) { if (!b.cap) continue; const x = b.x - off; if (x > -4 && x < xr) c.fillRect(x + b.w * 0.4, g - b.h - b.cap - 2, 3, 2.4); }
    c.globalAlpha = 1;
  }
}
// The big white domed government building (a made-up one), X = its middle, standing on the horizon: a terrace with steps,
// two wings with porticoes, the middle block with eight columns and a pediment, the drum (a ring of columns), the ribbed
// dome and a little lantern on top. Floodlit at night, with lit windows.
function cpDome(c, X, t, n) {   // (each colour in one path, back to front)
  const P = CP_PAL, PX = [-138, 138];   // the wings' porticoes
  c.save(); c.translate(X, GROUND); c.scale(0.76, 0.76);
  c.fillStyle = P.wall; c.beginPath();   // walls: the wings and the balustrades on their roofs, the middle block and a band over its porch, the drum's base, the attic, the lantern
  c.rect(-204, -88, 132, 54); c.rect(72, -88, 132, 54); c.rect(-204, -99, 132, 6); c.rect(72, -99, 132, 6);
  c.rect(-72, -106, 144, 72); c.rect(-70, -108, 140, 6); c.rect(-60, -144, 120, 12); c.rect(-49, -212, 98, 11); c.rect(-10, -290, 20, 20);
  c.fill();
  c.fillStyle = P.shade; c.beginPath();   // in shade: the terrace, the wings' far ends, the porches behind the columns, the drum's wall
  c.rect(-216, -32, 432, 32); c.rect(-204, -88, 20, 54); c.rect(184, -88, 20, 54);
  for (const px of PX) c.rect(px - 32, -90, 64, 56);
  c.rect(-64, -102, 128, 68); c.rect(-52, -196, 104, 52);
  c.fill();
  c.fillStyle = P.dark; c.beginPath();   // the doors and windows in the middle porch, tall windows round the drum
  c.rect(-10, -60, 20, 26); c.rect(-40, -86, 14, 18); c.rect(26, -86, 14, 18);
  for (let i = 0; i < 8; i++) c.rect(-44 + i * 12, -186, 5, 14);
  c.fill();
  c.fillStyle = P.lit; c.beginPath();   // in the light: the terrace's edge, every other step, cornices, columns, pediments
  c.rect(-218, -35, 436, 4);
  for (let i = 0; i < 5; i += 2) c.rect(-46 - i * 7, -32 + i * 6.4, 92 + i * 14, 6.4);
  c.rect(-207, -93, 138, 5); c.rect(69, -93, 138, 5);
  for (const px of PX) { for (let i = 0; i < 6; i++) c.rect(px - 30 + i * 11.6, -90, 4.4, 56); c.moveTo(px - 36, -92); c.lineTo(px, -110); c.lineTo(px + 36, -92); c.closePath(); }
  for (let i = 0; i < 8; i++) c.rect(-62 + i * 17.4, -102, 5.4, 68);
  c.moveTo(-74, -108); c.lineTo(0, -134); c.lineTo(74, -108); c.closePath();
  for (let i = 0; i < 9; i++) c.rect(-50 + i * 12, -196, 4, 52);
  c.rect(-57, -201, 114, 6);
  c.fill();
  c.fillStyle = P.shade; c.beginPath();   // inside the pediments
  for (const px of PX) { c.moveTo(px - 28, -94); c.lineTo(px, -106); c.lineTo(px + 28, -94); c.closePath(); }
  c.moveTo(-62, -110); c.lineTo(0, -128); c.lineTo(62, -110); c.closePath();
  c.fill();
  c.fillStyle = P.wall; c.beginPath(); c.rect(-53, -25.6, 106, 6.4); c.rect(-67, -12.8, 134, 6.4); c.fill();   // the other steps
  c.fillStyle = P.dark; c.beginPath();   // the balusters on the wings' roofs, their windows (two rows), the attic's windows
  for (const px of PX) {
    const x0 = px < 0 ? -204 : 72;
    for (let bx = x0 + 3; bx < x0 + 130; bx += 6) if (Math.abs(bx + 1 - px) > 36) c.rect(bx, -98, 2, 4);
    for (let wx = x0 + 8; wx < x0 + 126; wx += 12) if (Math.abs(wx + 2 - px) > 34) { c.rect(wx, -80, 5, 9); c.rect(wx, -61, 5, 9); }
  }
  for (let i = 0; i < 9; i++) c.rect(-42 + i * 10.5, -209, 4, 5);
  c.fill();
  if (n > 0.05) {   // lit windows at night
    c.fillStyle = '#ffe3a0'; c.globalAlpha = 0.85 * n; c.beginPath();
    for (const px of PX) {
      const x0 = px < 0 ? -204 : 72;
      for (let wx = x0 + 8; wx < x0 + 126; wx += 12) if (Math.abs(wx + 2 - px) > 34) { if (hash(wx * 0.37) < 0.6) c.rect(wx, -80, 5, 9); if (hash(wx * 0.71) < 0.5) c.rect(wx, -61, 5, 9); }
    }
    for (let i = 0; i < 8; i++) c.rect(-44 + i * 12, -186, 5, 14);
    c.fill(); c.globalAlpha = 1;
  }
  c.fillStyle = P.dome; c.beginPath(); c.ellipse(0, -212, 47, 60, 0, Math.PI, 0); c.fill();   // the dome
  c.fillStyle = P.domeSh; c.beginPath(); c.ellipse(0, -212, 47, 60, 0, -Math.PI / 2, 0); c.ellipse(9, -212, 30, 54, 0, 0, -Math.PI / 2, true); c.fill();   // its shady side
  c.strokeStyle = P.shade; c.lineWidth = 1.1; c.beginPath();   // ribs
  for (const u of [0.28, 0.58, 0.84]) { c.moveTo(-47 * u, -212); c.ellipse(0, -212, 47 * u, 60, 0, Math.PI, Math.PI * 1.5); c.moveTo(47 * u, -212); c.ellipse(0, -212, 47 * u, 60, 0, 0, -Math.PI / 2, true); }
  c.moveTo(0, -212); c.lineTo(0, -272);
  c.stroke();
  c.fillStyle = P.dark; c.beginPath(); for (let i = 0; i < 7; i++) c.rect(-33 + i * 11, -224, 3, 5); c.fill();   // little round windows at its foot
  c.fillStyle = n > 0.05 ? '#ffe3a0' : P.dark; c.beginPath(); c.rect(-7, -287, 3, 14); c.rect(-1.5, -287, 3, 14); c.rect(4, -287, 3, 14); c.fill();   // the lantern on top: between its columns, a cap and a tip
  c.fillStyle = P.dome; c.beginPath(); c.ellipse(0, -290, 11, 8, 0, Math.PI, 0); c.rect(-1.2, -306, 2.4, 10); c.moveTo(2.2, -307); c.arc(0, -307, 2.2, 0, Math.PI * 2); c.fill();
  c.restore();
}
// The very tall white obelisk on a grassy mound (X = its middle, on the horizon), red lights blinking near the top.
function cpObelisk(c, X, t, n) {
  const P = CP_PAL, g = GROUND, h = 330, b = 13, tp = 8.6, ty = g - h + 24;
  c.fillStyle = P.mound; c.beginPath(); c.ellipse(X, g + 2, 76, 18, 0, Math.PI, 0); c.fill();
  poly(c, [X - b, g - 12, X - tp, ty, X, ty, X, g - 12], P.lit);
  poly(c, [X, g - 12, X, ty, X + tp, ty, X + b, g - 12], P.shade);
  c.fillStyle = 'rgba(120,100,90,0.07)'; c.fillRect(X - b, g - 102, b * 2, 90);   // the lower part is a slightly different stone
  poly(c, [X - tp, ty, X, g - h, X, ty], P.dome); poly(c, [X, ty, X, g - h, X + tp, ty], P.domeSh);   // the pointed tip
  c.fillStyle = P.dark; c.fillRect(X - 5, ty + 8, 2, 4.5); c.fillRect(X + 3, ty + 8, 2, 4.5);   // little windows near the top
  const on = (t % 1.6) < 0.8, ly = ty + 2;   // the red warning lights
  c.fillStyle = on ? '#ff4a3a' : '#8a3a34'; c.fillRect(X - 6.5, ly, 2.4, 2.4); c.fillRect(X + 4, ly, 2.4, 2.4);
  if (on) { c.save(); c.globalCompositeOperation = 'lighter'; dmGlow(c, X, ly + 1, 10 + 10 * n, 0.5 + 0.4 * n, false); c.restore(); }   // (js/dam.js)
}
// One cherry tree in blossom (x, foot y, height; s = how big the crown is): a dark trunk and branches, puffs of pink
// (shade underneath, light on top). col: [lit, shade] blossom, trunk colour. Also for the far row (small, no branches).
const CP_PUFFS = [[0, -1, 1], [-0.72, -0.72, 0.78], [0.74, -0.74, 0.74], [-0.38, -0.5, 0.7], [0.4, -0.46, 0.72], [0.05, -1.32, 0.66], [-1.05, -0.42, 0.5], [1.06, -0.4, 0.5]];
function cpCrown(c, x, y, r, np, dy) {   // the puffs of a crown, added to the current path
  for (let i = 0; i < np; i++) { const p = CP_PUFFS[i], px = x + p[0] * r, py = y + p[1] * r * 0.62 + dy, pr = r * p[2] * 0.62; c.moveTo(px + pr, py); c.arc(px, py, pr, 0, Math.PI * 2); }
}
// The row of cherry trees along the horizon (backdrop: made once in bg), a few green ones among them.
function cpTreeRow(c, bg, camX) {
  const g = GROUND, off = camX * CP_ROW, xr = W + 60;
  c.fillStyle = CP_PAL.trunk; c.beginPath();
  for (const tr of bg.row) { const x = tr.x - off; if (x < -40 || x > xr) continue; c.rect(x - 1.6, g - tr.h * 0.5, 3.2, tr.h * 0.5); }
  c.fill();
  for (let pass = 0; pass < 3; pass++) {   // the green ones, then blossom: shade, then light
    c.fillStyle = pass === 0 ? CP_PAL.leaf : pass === 1 ? CP_PAL.bloomSh : CP_PAL.bloom; c.beginPath();
    for (const tr of bg.row) {
      const x = tr.x - off; if (x < -40 || x > xr || (pass === 0) !== tr.green) continue;
      cpCrown(c, x, g - tr.h * 0.62, tr.r, 3, pass === 1 ? 3 : 0);
    }
    c.fill();
  }
}
// A balloon (x, y = the balloon's middle, s = size, col), its string trailing down (sw = how it swings; null: no string, the
// caller draws one). pic: stamp it from a little picture made once per colour (the ones close by, in fixed colours).
function cpBalloon(c, x, y, s, col, sw, pic) {
  if (sw !== null) { c.strokeStyle = 'rgba(230,226,240,0.55)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(x, y + 9 * s); c.quadraticCurveTo(x + sw * 4 * s, y + 18 * s, x - sw * 2 * s, y + 28 * s); c.stroke(); }
  if (pic) {
    let cv = CP_SPR[col];
    if (!cv) { cv = CP_SPR[col] = document.createElement('canvas'); cv.width = 40; cv.height = 56; const g = cv.getContext('2d'); g.scale(2.5, 2.5); cpBalloon(g, 8, 10, 1, col, null, false); }
    c.drawImage(cv, x - 8 * s, y - 10 * s, 16 * s, 22.4 * s);
    return;
  }
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y, 7 * s, 9 * s, 0, 0, Math.PI * 2); c.fill();
  poly(c, [x - 2 * s, y + 10.5 * s, x, y + 8 * s, x + 2 * s, y + 10.5 * s]);
  c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(x - 2.6 * s, y - 3.2 * s, 1.6 * s, 2.6 * s, -0.4, 0, Math.PI * 2); c.fill();
}

// ---- Close by (world space) -----------------------------------------------------------------------------------------
// Things that never change (the cherry trees up close, the float, the barriers, the lamp posts) are drawn once, at twice
// the size, into a little canvas of their own and stamped from there: much cheaper than drawing them shape by shape every
// frame. cpStamp: the picture called key covers the world box (x - ox, y - oy, w, h); the first time, draw(g, a, b, d, e)
// draws it there in world space. (Keys are made once, in bg, so nothing new is made while drawing.)
const CP_SPR = {};
function cpStamp(c, key, x, y, w, h, ox, oy, draw, a, b, d, e) {
  let cv = CP_SPR[key];
  if (!cv) {
    cv = CP_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, a, b, d, e);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
// The ground (drawn straight, not stamped: big flat areas are cheaper as plain fills than as pictures). Small bits in one path.
function cpConfetti(c, a, b, keep) {   // confetti on the ground from x a to b (keep = how much of it)
  const g = GROUND;
  for (let k = 0; k < CP_CONF.length; k++) {
    c.fillStyle = CP_CONF[k]; c.beginPath();
    for (let sx = Math.floor(a / 27) * 27 + k * 4.3; sx < b; sx += 27) {
      const h = hash(sx * 0.73 + k * 11.3);
      if (h < 1 - keep) continue;
      c.rect(sx + h * 21, g - 10 + hash(sx * 1.9 + k) * 20, 2.6, 1.5);
    }
    c.fill();
  }
}
function cpPlaza(c, a, b, bot) {   // pale stone slabs (seen from a little above), their front edge, big stone blocks under them
  const g = GROUND;
  c.fillStyle = '#bdb5a8'; c.fillRect(a, g - 13, b - a, 13);
  c.strokeStyle = '#a69e91'; c.lineWidth = 1; c.beginPath(); c.moveTo(a, g - 6.5); c.lineTo(b, g - 6.5);
  for (let sx = Math.floor(a / 48) * 48; sx < b; sx += 48) { c.moveTo(sx + 3, g - 13); c.lineTo(sx, g); }
  c.stroke();
  c.fillStyle = '#d4ccbd'; c.fillRect(a, g, b - a, 11);
  c.fillStyle = '#ebe5d8'; c.fillRect(a, g, b - a, 1.6);
  c.fillStyle = '#9e9688'; c.beginPath(); for (let sx = Math.floor(a / 48) * 48; sx < b; sx += 48) c.rect(sx, g, 1.4, 11); c.fill();
  c.fillStyle = '#6e665c'; c.fillRect(a, g + 11, b - a, bot - g - 11);
  c.fillStyle = '#5e574e'; c.beginPath();
  for (let row = 0, y = g + 14; y < bot; row++, y += 18) { c.rect(a, y + 16, b - a, 2); for (let sx = Math.floor(a / 64) * 64 + (row % 2) * 32; sx < b; sx += 64) c.rect(sx, y, 2, 16); }
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.06)'; c.beginPath(); for (let y = g + 14; y < bot; y += 18) c.rect(a, y, b - a, 2); c.fill();
  cpConfetti(c, a, b, 0.3);
}
function cpPark(c, a, b, bot) {   // grass (blades sticking up), the gravel path, grass on its edge, then the earth with stones in it
  const g = GROUND;
  c.fillStyle = '#4d7a40'; c.fillRect(a, g - 14, b - a, 14);
  c.fillStyle = '#62924c'; c.beginPath();
  for (let gx = Math.floor(a / 9) * 9; gx < b; gx += 9) { const h = 3 + hash(gx * 0.91) * 6; c.rect(gx, g - 14 - h, 2, h + 2); }
  c.fill();
  c.fillStyle = '#c6b490'; c.fillRect(a, g, b - a, 12);
  c.fillStyle = '#dccca8'; c.fillRect(a, g, b - a, 2);
  c.fillStyle = '#9e8c6a'; c.beginPath();
  for (let gx = Math.floor(a / 13) * 13; gx < b; gx += 13) { const k = hash(gx * 0.53); c.rect(gx + k * 8, g + 3 + k * 6, 1.8 + k, 1.4); }
  c.fill();
  c.fillStyle = '#3e6a34'; c.fillRect(a, g + 12, b - a, 5);
  c.fillStyle = '#4a3a2c'; c.fillRect(a, g + 17, b - a, bot - g - 17);
  c.fillStyle = '#5c4a38'; c.beginPath();
  for (let gx = Math.floor(a / 31) * 31; gx < b; gx += 31) { const k = hash(gx * 0.77); if (k < 0.4) continue; const py = g + 28 + hash(gx * 3.1) * 60; c.moveTo(gx + 4 + k * 3, py); c.ellipse(gx + k * 10, py, 3 + k * 3, 2 + k, 0, 0, Math.PI * 2); }
  c.fill();
  cpConfetti(c, a, b, 0.55);
}
// A street lamp (x, foot y): a fluted iron post, a collar, and a glass lantern on top, lit warm (brighter at night).
function cpLamp(c, x, y, t, n) {
  const lit = n > 0.05;
  cpStamp(c, lit ? 'lampOn' : 'lampOff', x, y, 24, 146, 12, 142, cpLampPost, x, y, lit);
  const on = 0.35 + 0.65 * n;
  c.save(); c.globalCompositeOperation = 'lighter';
  dmGlow(c, x, y - 116, 26 + 26 * n, 0.45 * on, true);   // (js/dam.js)
  c.fillStyle = 'rgba(255,220,150,0.08)'; c.globalAlpha = on; c.beginPath(); c.ellipse(x, y + 1, 44, 6, 0, 0, Math.PI * 2); c.fill();   // light on the ground
  c.restore();
}
function cpLampPost(c, x, y, lit) {
  c.fillStyle = '#232a2a'; c.fillRect(x - 7, y - 22, 14, 22); c.fillRect(x - 9, y - 4, 18, 4);   // the base
  c.fillStyle = '#3a4444'; c.fillRect(x - 5, y - 20, 2, 16); c.fillRect(x + 1, y - 20, 2, 16);
  c.fillStyle = '#232a2a'; c.fillRect(x - 2.6, y - 104, 5.2, 84);   // the post
  c.fillStyle = '#4a5656'; c.fillRect(x - 1.6, y - 102, 1.4, 80);
  c.fillStyle = '#232a2a'; c.fillRect(x - 5, y - 106, 10, 4); c.fillRect(x - 10, y - 94, 20, 2.4);   // the collar, and the arms the bunting hangs from
  c.fillStyle = lit ? '#fff0c0' : '#f4e6c0';   // the lantern: glass panes in a frame, a cap and a finial
  poly(c, [x - 7, y - 124, x + 7, y - 124, x + 4.5, y - 106, x - 4.5, y - 106]);
  c.fillStyle = '#232a2a'; c.fillRect(x - 0.8, y - 124, 1.6, 18); c.fillRect(x - 8, y - 126, 16, 3);
  poly(c, [x - 8, y - 126, x, y - 135, x + 8, y - 126]); c.fillRect(x - 1, y - 140, 2, 6);
}
// A cherry tree up close (x, foot y, h = height): trunk and branches, then the blossom.
function cpCherry(c, x, y, h) {
  const r = h * 0.34, cy = y - h * 0.64;
  c.strokeStyle = '#4a3036'; c.lineCap = 'round'; c.lineWidth = h * 0.07; c.beginPath();
  c.moveTo(x, y); c.quadraticCurveTo(x - 4, y - h * 0.3, x + 2, y - h * 0.46);
  c.stroke(); c.lineWidth = h * 0.035; c.beginPath();
  c.moveTo(x + 2, y - h * 0.46); c.quadraticCurveTo(x - r * 0.4, y - h * 0.56, x - r * 0.9, cy - r * 0.1);
  c.moveTo(x + 2, y - h * 0.46); c.quadraticCurveTo(x + r * 0.4, y - h * 0.6, x + r * 0.85, cy - r * 0.2);
  c.moveTo(x + 1, y - h * 0.5); c.lineTo(x, cy - r * 0.5);
  c.stroke(); c.lineCap = 'butt';
  c.fillStyle = '#d27aa4'; c.beginPath(); cpCrown(c, x, cy, r, 8, 4); c.fill();
  c.fillStyle = '#f4a8c8'; c.beginPath(); cpCrown(c, x, cy, r, 8, 0); c.fill();
  c.fillStyle = '#ffd6e6'; c.beginPath(); cpCrown(c, x - r * 0.12, cy - r * 0.14, r * 0.55, 5, 0); c.fill();   // light on top
  c.fillStyle = '#4a3036'; c.beginPath(); for (let i = 0; i < 5; i++) c.rect(x - r * 0.8 + hash(x + i) * r * 1.6, cy - r * 0.1 + hash(x * 1.3 + i) * r * 0.5, 2.2, 1.6); c.fill();   // bits of branch showing through
  c.fillStyle = '#f6b4ce'; c.beginPath();   // petals fallen under it
  for (let i = 0; i < 14; i++) { const px = x - r * 1.1 + hash(x * 2.1 + i) * r * 2.2, py = y - 1 + hash(x + i * 3.3) * 5; c.rect(px, py, 2.4, 1.4); }
  c.fill();
}
// A metal crowd barrier (x = its left end, y = its feet): rails, upright bars, splayed feet. down: knocked over, lying flat.
function cpBarrier(c, x, y, down, tilt) {
  c.save(); c.translate(x, y);
  if (down) c.scale(1, 0.24); else if (tilt) c.rotate(tilt);
  c.strokeStyle = '#646a78'; c.lineWidth = 2.4; c.beginPath();   // the feet
  c.moveTo(-6, 0); c.lineTo(4, -8); c.lineTo(10, 0); c.moveTo(48, 0); c.lineTo(56, -8); c.lineTo(66, 0); c.stroke();
  c.strokeStyle = '#8e95a4'; c.lineWidth = 1.5; c.beginPath();   // the bars
  for (let bx = 9; bx < 56; bx += 5.2) { c.moveTo(bx, -32); c.lineTo(bx, -8); }
  c.stroke();
  c.strokeStyle = '#b6bcc8'; c.lineWidth = 3; c.beginPath();   // the frame
  c.moveTo(4, -6); c.lineTo(4, -34); c.lineTo(60, -34); c.lineTo(60, -6); c.moveTo(4, -9); c.lineTo(60, -9); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(4, -35); c.lineTo(60, -35); c.stroke();
  c.restore();
}
// The broken parade float (x = its middle): a flatbed (a wheel came off, so it leans) with a fringed red, white and blue
// skirt, a giant bass drum with a hole in it and two giant drumsticks. (Balloons are tied on: bg.tied.)
function cpFloat(c, x) {
  const g = GROUND - 6;
  c.fillStyle = 'rgba(20,24,20,0.3)'; c.beginPath(); c.ellipse(x, g + 2, 100, 6, 0, 0, Math.PI * 2); c.fill();   // its shadow
  c.save(); c.translate(x + 64, g); c.rotate(-0.07); c.translate(-64, 0);   // (leaning onto its broken corner)
  circle(c, 64, -12, 12, '#1e1e24'); circle(c, 64, -12, 5.5, '#8a8e98'); circle(c, 64, -12, 2, '#1e1e24');   // the wheel that's left
  c.fillStyle = '#2a2c34'; c.fillRect(-84, -26, 168, 7);   // the chassis
  for (let i = 0; i < 21; i++) { c.fillStyle = CP_BUNT[i % 3]; c.fillRect(-88 + i * 8.4, -44, 8.6, 22); }   // the skirt: stripes...
  c.fillStyle = '#2a2c34'; c.beginPath(); for (let i = 0; i < 21; i++) { const sx = -88 + i * 8.4 + 4.2; c.moveTo(sx + 4.2, -22); c.arc(sx, -22, 4.2, 0, Math.PI); } c.fill();   // ...a scalloped hem (the dark under it)
  c.fillStyle = '#e8b830'; c.fillRect(-90, -50, 180, 7); c.fillStyle = '#ffd860'; c.fillRect(-90, -50, 180, 2);   // the deck's gold edge
  c.fillStyle = '#c89418'; for (let i = 0; i < 30; i++) c.fillRect(-89 + i * 6, -43, 2, 4);   // fringe
  // The giant bass drum on its edge, its head facing us: the shell (seen a little from the side), the hoop and lugs, the
  // head with a hole torn in it.
  const dx = -12, dy = -96, R = 44;
  c.fillStyle = '#9a2a22'; c.beginPath(); c.ellipse(dx + 14, dy, R * 0.5, R, 0, -Math.PI / 2, Math.PI / 2); c.fill();   // the shell's side
  c.fillRect(dx, dy - R, 14, R * 2);
  c.strokeStyle = '#f2efe8'; c.lineWidth = 1.6; c.beginPath();   // the white cord zig-zagging round the shell
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i * Math.PI / 8, px = dx + 14 + Math.cos(a) * R * 0.5 * (i % 2 ? 0.6 : 0.96), py = dy + Math.sin(a) * R * (i % 2 ? 0.94 : 0.99); if (i) c.lineTo(px, py); else c.moveTo(px, py); }
  c.stroke();
  circle(c, dx, dy, R, '#c8372b'); circle(c, dx, dy, R - 6, '#efe4cc');   // the hoop and the head
  c.fillStyle = '#b8bcc6'; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5; c.fillRect(dx + Math.cos(a) * (R - 3) - 1.6, dy + Math.sin(a) * (R - 3) - 1.6, 3.2, 3.2); }   // the lugs
  c.strokeStyle = '#e8b830'; c.lineWidth = 3; c.beginPath(); c.arc(dx, dy, R - 15, 0, Math.PI * 2); c.stroke();   // a painted gold ring
  c.fillStyle = '#d8402f'; c.beginPath(); c.arc(dx, dy, R - 21, 0, Math.PI * 2); c.fill();
  poly(c, [dx + 2, dy - 18, dx + 16, dy - 10, dx + 9, dy - 3, dx + 22, dy + 6, dx + 6, dy + 14, dx + 10, dy + 2, dx - 4, dy - 4], '#2a2228');   // the hole
  c.strokeStyle = '#efe4cc'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(dx + 2, dy - 18); c.lineTo(dx - 6, dy - 26); c.moveTo(dx + 22, dy + 6); c.lineTo(dx + 30, dy + 9); c.stroke();   // cracks
  c.strokeStyle = '#d8b07a'; c.lineCap = 'round'; c.lineWidth = 6; c.beginPath();   // two giant drumsticks leaning on it
  c.moveTo(34, -52); c.lineTo(60, -128); c.moveTo(48, -52); c.lineTo(40, -134); c.stroke(); c.lineCap = 'butt';
  circle(c, 60, -132, 8, '#f4f0e6'); circle(c, 40, -138, 8, '#f4f0e6'); circle(c, 58, -134, 3, '#ffffff');
  c.restore();
  c.save(); c.translate(x - 104, GROUND - 3); c.scale(1, 0.4); circle(c, 0, 0, 12, '#1e1e24'); circle(c, 0, 0, 5.5, '#8a8e98'); c.restore();   // the wheel that came off
}
// Bunting: a string of triangles from (xa, ya) to (xb, yb) sagging sag px, swaying. All three colours from one call.
const cpSag = (u, ya, yb, sag, sw) => lerp(ya, yb, u) + sag * 4 * u * (1 - u) + sw * Math.sin(u * Math.PI);   // a sagging string's y at u (0..1 along it)
function cpBunting(c, xa, ya, xb, yb, sag, t) {
  const len = xb - xa, np = Math.max(2, Math.floor(len / 15)), sw = Math.sin(t * 1.3 + xa * 0.01) * 2;
  c.strokeStyle = 'rgba(40,36,44,0.7)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(xa, ya);
  for (let i = 1; i <= 8; i++) c.lineTo(xa + len * i / 8, cpSag(i / 8, ya, yb, sag, sw));
  c.stroke();
  for (let k = 0; k < 3; k++) {
    c.fillStyle = CP_BUNT[k]; c.beginPath();
    for (let i = k; i < np; i += 3) {
      const u = (i + 0.5) / np, px = xa + len * u, py = cpSag(u, ya, yb, sag, sw), f = Math.sin(t * 3 + i) * 1.2;
      c.moveTo(px - 4.5, py); c.lineTo(px + 4.5, py); c.lineTo(px + f, py + 11);
    }
    c.fill();
  }
}
// The snapped string: hanging down from the lamp at xa, its far end lying on the grass.
const cpDownX = (u, xa, sw) => (u < 0.5 ? xa + 6 + u * 2 * 24 + sw * u : xa + 30 + (u - 0.5) * 2 * 120);   // the snapped string: x and y at u
const cpDownY = (u, ya) => (u < 0.5 ? lerp(ya, GROUND - 8, u * 2) : GROUND - 8 + Math.sin(u * 20) * 1.2);
function cpBuntingDown(c, xa, ya, t) {
  const sw = Math.sin(t * 1.1) * 3;
  c.strokeStyle = 'rgba(40,36,44,0.7)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(xa, ya);
  for (let i = 1; i <= 10; i++) c.lineTo(cpDownX(i / 10, xa, sw), cpDownY(i / 10, ya));
  c.stroke();
  for (let k = 0; k < 3; k++) {
    c.fillStyle = CP_BUNT[k]; c.beginPath();
    for (let i = k; i < 12; i += 3) {
      const u = (i + 0.5) / 12, x = cpDownX(u, xa, sw), y = cpDownY(u, ya);
      if (u < 0.5) { c.moveTo(x, y - 4.5); c.lineTo(x, y + 4.5); c.lineTo(x + 10, y + 1); }   // hanging: they point sideways
      else { c.moveTo(x - 4.5, y); c.lineTo(x + 4.5, y); c.lineTo(x + 1.5, y + 4); }   // lying on the grass: flattened
    }
    c.fill();
  }
}
// Things the marching band dropped on the plaza: a tall hat with a plume (x), a trumpet (x2).
function cpDropped(c, x, x2) {
  const g = GROUND - 3;
  c.save(); c.translate(x, g); c.rotate(-1.35);   // the hat, lying on its side
  fillRR(c, -7, -16, 14, 16, 2, '#2a3f8a'); c.fillStyle = '#f2efe8'; c.fillRect(-7, -4, 14, 3); c.fillStyle = '#e8b830'; c.fillRect(-7, -16, 14, 2.4);
  c.fillStyle = '#1e1e24'; c.fillRect(-9, -1, 18, 2.4);
  c.fillStyle = '#e8413a'; c.beginPath(); c.ellipse(0, -22, 3, 7, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  c.strokeStyle = '#e8b830'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x2 - 16, g - 3); c.lineTo(x2 + 6, g - 3); c.stroke();   // the trumpet
  c.beginPath(); c.ellipse(x2 - 4, g - 5, 5, 2.6, 0, 0, Math.PI * 2); c.stroke();
  poly(c, [x2 + 6, g - 4, x2 + 15, g - 9, x2 + 15, g + 3], '#e8b830'); c.fillStyle = '#ffe080'; c.fillRect(x2 + 13, g - 8, 2, 10);
  c.fillStyle = '#c89418'; c.fillRect(x2 - 18, g - 5, 3, 4);
}

THEMES.capital = {
  fog: [150, 140, 210, 0.07],
  bg(bg, L, r) {
    bg.stars = Array.from({ length: 90 }, () => ({ x: r() * (W + 40), y: r() * 300, s: 0.6 + r() * 1.3, p: r() * 6 }));
    bg.city = [];   // the far city (backdrop pixels; parallax CP_CITY): low buildings, a few taller ones with a red light
    for (let x = -60; x < W + 160;) {
      const w = (24 + r() * 52) | 0, tall = r() < 0.14, h = (tall ? 62 + r() * 40 : 16 + r() * 40) | 0, win = [];
      for (let wy = 5; wy < h - 4; wy += 7) for (let wx = 3; wx < w - 4; wx += 5) if (r() < 0.26) win.push(wx, wy);
      bg.city.push({ x, w, h, cap: tall && r() < 0.7 ? 8 + ((r() * 10) | 0) : 0, win });
      x += w + ((r() * 8) | 0) - 2;
    }
    bg.row = [];   // the row of cherry trees in front of it (parallax CP_ROW)
    for (let x = -30; x < W + 240; x += 26 + r() * 34) bg.row.push({ x, h: 40 + r() * 26, r: 15 + r() * 9, green: r() < 0.28 });
    bg.balloons = Array.from({ length: 5 }, (_, i) => ({ x: r() * (W + 200), p: r() * 10, v: 9 + r() * 8, s: 0.55 + r() * 0.4, k: i % 3 }));
    // Close by (world x). The cherry trees out on the field stand beyond the pool (only small things in the fort).
    bg.trees = [[46, GROUND - 30, 176], [1560, GROUND - 56, 150], [1880, GROUND - 58, 168], [2160, GROUND - 56, 140], [2470, GROUND - 58, 160]].map(([x, y, h]) => ({ x, y, h, key: 'tree' + x }));
    bg.barriers = [[1420, 0, 0], [1484, 0, 0], [1600, 1, 0], [1790, 0, -0.08], [2380, 1, 0], [2520, 0, 0], [2584, 0, 0.05]].map(([x, down, lean]) => ({ x, down, lean, key: 'bar' + down + lean }));   // knocked over, leaning
    bg.tied = [[1452, GROUND - 40, 0, 46], [1540, GROUND - 40, 2, 52], [2068, GROUND - 58, 1, 50], [2090, GROUND - 58, 0, 62], [2206, GROUND - 60, 2, 56], [2548, GROUND - 40, 1, 48]];   // balloons tied on: [x, where the string is tied, colour, string length]
    bg.float = 2140;
  },
  backdrop(c, L, camX, bg) {
    const g = GROUND, t = G.t, n = G.night || 0, few = IS_TOUCH, P = CP_PAL;
    cpGrads(c, n);
    c.fillStyle = CP_SKYG; c.fillRect(0, -10, W + 40, g + 16);
    c.fillStyle = '#fff';   // stars: all of them at night, only the high ones at dusk (four groups twinkling, one path each)
    const sy = n > 0.5 ? 400 : 130 + 540 * n;
    for (let k = 0; k < 4; k++) {
      c.globalAlpha = (0.3 + 0.7 * n) * (0.35 + 0.65 * Math.sin(t * (1.1 + k * 0.23) + k * 1.7) ** 2); c.beginPath();
      for (let i = k; i < bg.stars.length; i += 4) { const st = bg.stars[i]; if (st.y < sy) c.rect(st.x, st.y, st.s, st.s); }
      c.fill();
    }
    const mx = 176 - camX * 0.008, my = 92, ma = 0.55 + 0.45 * n;   // the moon (pale at dusk)
    c.fillStyle = '#c8d6ff';
    for (const [rad, a] of CP_MOONGLOW) { c.globalAlpha = a * ma; circle(c, mx, my, rad); }
    c.globalAlpha = ma; circle(c, mx, my, 26, '#eef1fa');
    c.fillStyle = '#d6dcec'; circle(c, mx - 8, my - 6, 5.5); circle(c, mx + 9, my + 7, 4); circle(c, mx + 4, my - 12, 2.6);
    c.globalAlpha = 1;
    cpFireworks(c, camX, t, n, few);
    c.fillStyle = P.haze;   // the city's glow low in the sky (bands, cheaper than a gradient)
    for (let k = 0; k < 3; k++) { c.globalAlpha = 0.06 + k * 0.05; c.fillRect(0, g - 96 + k * 26, W + 40, 26); }
    c.globalAlpha = 1;
    cpCity(c, bg, camX, n);
    cpDome(c, CP_DOME[0] - camX * CP_DOME[1], t, n);
    cpObelisk(c, CP_OBEL[0] - camX * CP_OBEL[1], t, n);
    const bc = CP_BALS; bc[0] = P.balR; bc[1] = P.balW; bc[2] = P.balB;   // loose balloons drifting up into the sky
    for (const b of bg.balloons) {
      const y = g - 30 - cpWrap(t * b.v + b.p * 60, 560), x = cpWrap(b.x + Math.sin(t * 0.4 + b.p) * 24 - camX * 0.03, W + 200) - 100;
      if (y > -40) cpBalloon(c, x, y, b.s, bc[b.k], Math.sin(t * 1.2 + b.p));
    }
    cpTreeRow(c, bg, camX);
    c.fillStyle = P.grass; c.fillRect(0, g - 6, W + 40, 12);   // the park's far grass
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const g = GROUND, t = G.t, n = G.night || 0, PZ = CP_PLAZA, bot = Math.max(H, VY1) + 20;
    // The cherry trees: one behind the keep, the rest out beyond the pool. A street lamp next to the keep.
    for (const tr of bg.trees) if (vis(tr.x, tr.h * 0.55)) cpStamp(c, tr.key, tr.x, tr.y, tr.h * 1.1, tr.h * 1.16, tr.h * 0.55, tr.h * 1.1, cpCherry, tr.x, tr.y, tr.h);
    // The reflecting pool, behind the path: its far edge, the water (the glow low in the sky in it at the far side, darker
    // sky nearer; the obelisk, the domed building, the cherry trees and the lamps reflected; ripples), its near edge.
    const pa = Math.max(x0, CP_POOL[0]), pb = Math.min(x1, CP_POOL[1]), P = CP_PAL;
    if (pb > pa) {
      c.fillStyle = '#cfc8ba'; c.fillRect(pa, g - 54, pb - pa, 4);
      c.fillStyle = P.poolFar; c.fillRect(pa, g - 50, pb - pa, 8);
      c.fillStyle = P.poolMid; c.fillRect(pa, g - 42, pb - pa, 10);
      c.fillStyle = P.poolNear; c.fillRect(pa, g - 32, pb - pa, 12);
      const hy = (GROUND - VY0) * ZOOM, kb = hy / GROUND, sw = x => camX + x * kb / ZOOM;   // (backdrop x -> where it is seen from here)
      const ox = sw(CP_OBEL[0] - camX * CP_OBEL[1]), dx = sw(CP_DOME[0] - camX * CP_DOME[1]);
      if (dx > pa - 140 && dx < pb + 140) {   // the domed building: a wide pale smear
        c.fillStyle = n > 0.5 ? 'rgba(220,210,190,0.28)' : 'rgba(240,226,236,0.35)';
        c.beginPath(); for (let k = 0; k < 4; k++) { const w = (150 - k * 28) * kb / ZOOM, a = Math.max(pa, dx - w), b = Math.min(pb, dx + w); if (b > a) c.rect(a, g - 49 + k * 5, b - a, 3); } c.fill();
      }
      if (ox > pa - 10 && ox < pb + 10) {   // the obelisk: a long wobbly streak, its red light at the end
        c.fillStyle = n > 0.5 ? 'rgba(230,222,206,0.5)' : 'rgba(246,238,240,0.6)';
        c.beginPath(); for (let k = 0; k < 9; k++) c.rect(ox - 4 + k * 0.35 + Math.sin(t * 2 + k * 1.7) * 1.2, g - 49 + k * 3.2, 8 - k * 0.7, 2.2); c.fill();
        if ((t % 1.6) < 0.8) { c.fillStyle = '#ff6a5a'; c.fillRect(ox - 1.2, g - 19.5, 2.4, 1.6); }
      }
      c.fillStyle = 'rgba(244,170,200,0.35)'; c.beginPath();   // the cherry trees beyond it
      for (const tr of bg.trees) if (tr.x > pa - 60 && tr.x < pb + 60) for (let k = 0; k < 3; k++) { const a = Math.max(pa, tr.x - 46 + k * 9), b = Math.min(pb, tr.x + 46 - k * 9); if (b > a) c.rect(a, g - 49 + k * 4, b - a, 3); }
      c.fill();
      c.fillStyle = 'rgba(255,230,170,0.6)'; c.beginPath();   // the lamps
      for (const lx of CP_LAMPS) if (lx > pa - 10 && lx < pb + 10) for (let k = 0; k < 5; k++) c.rect(lx - 3 + Math.sin(t * 2.4 + k * 2 + lx) * 1.5, g - 40 + k * 4, 6 - k, 1.6);
      c.fill();
      c.fillStyle = 'rgba(230,236,255,0.32)'; c.beginPath();   // ripples
      for (let sx = Math.floor(pa / 41) * 41; sx < pb; sx += 41) { const h = hash(sx * 0.37); if (Math.sin(t * (1 + h) + sx) > 0) c.rect(Math.max(pa, sx + h * 30), g - 46 + hash(sx * 1.3) * 24, 6 + h * 12, 1); }
      c.fill();
      c.fillStyle = '#ddd6c8'; c.fillRect(pa, g - 20, pb - pa, 4);   // the near edge
      c.fillStyle = '#a19a8e'; c.fillRect(pa, g - 16, pb - pa, 3);
    }
    // The back of the plaza: a low white stone balustrade, bunting along its rail.
    const ba = x0, bb = Math.min(x1, PZ);
    if (bb > ba) {
      c.fillStyle = '#c4bcae'; c.fillRect(ba, g - 18, bb - ba, 5);   // its plinth
      c.fillStyle = '#e2dccf'; c.beginPath();   // the balusters
      for (let bx = Math.floor(ba / 10) * 10; bx < bb; bx += 10) c.rect(bx + 2.5, g - 30, 5, 12);
      c.fill();
      c.fillStyle = '#ece6da'; c.fillRect(ba, g - 34, bb - ba, 5);   // the rail
      c.fillStyle = '#b4ac9e'; c.fillRect(ba, g - 30, bb - ba, 1.4);
      c.fillStyle = '#d6cfc1'; for (let px = Math.floor(ba / 108) * 108; px < bb; px += 108) c.fillRect(px - 5, g - 36, 10, 23);   // posts
      for (let px = Math.floor(ba / 108) * 108; px < bb; px += 108) if (px + 108 <= PZ) cpBunting(c, px + 5, g - 33, px + 103, g - 33, 7, t);
    }
    // Street lamps along the path (bunting strung between them on the field; one string has snapped).
    for (let i = 0; i + 1 < CP_LAMPS.length; i++) {
      const a = CP_LAMPS[i], b = CP_LAMPS[i + 1];
      if (b < x0 - 20 || a > x1 + 20) continue;
      if (i === CP_SNAP) cpBuntingDown(c, a + 10, g - 101, t); else cpBunting(c, a + 10, g - 101, b - 10, g - 101, 26, t);
    }
    if (vis(84, 80)) cpLamp(c, 84, g - 12, t, n);
    for (const lx of CP_LAMPS) if (vis(lx, 80)) cpLamp(c, lx, g - 10, t, n);
    if (vis(bg.float, 140)) cpStamp(c, 'float', bg.float, g, 260, 196, 135, 180, cpFloat, bg.float);
    for (const b of bg.barriers) if (vis(b.x + 30, 50)) cpStamp(c, b.key, b.x, g - 5, 90, 56, 16, 48, cpBarrier, b.x, g - 5, b.down, b.lean);
    const bc = CP_BALW;   // balloons tied to the barriers and the float, bobbing
    for (const [bx, by, k, len] of bg.tied) {
      if (!vis(bx, 40)) continue;
      const sw = Math.sin(t * 1.4 + bx) * 5, tx = bx + sw, ty = by - len;
      c.strokeStyle = 'rgba(240,236,246,0.75)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx + sw * 0.2, by - len * 0.5, tx, ty + 10); c.stroke();
      cpBalloon(c, tx, ty, 1.15, bc[k], null, true);
    }
    if (vis(bg.float, 60)) for (let i = 0; i < 2; i++) {   // and now and then one comes loose from the float and drifts up
      const P = 16 + i * 5, ph = faFrac(t / P + i * 0.5), y = g - 120 - ph * 900;
      if (y < VY0 - 40) continue;
      cpBalloon(c, bg.float - 60 + i * 110 + Math.sin(t * 0.7 + i) * 18 + ph * 60, y, 1.1, bc[(i + 1) % 3], Math.sin(t * 1.3 + i), true);
    }
    // The ground: the plaza (pale stone slabs) up to its curb, then the park: grass, and the gravel path the zombies walk on.
    // Confetti everywhere (less on the plaza).
    if (bb > ba) {
      cpPlaza(c, ba, bb, bot);
      if (vis(712, 30)) cpDropped(c, 712, 1042);
    }
    const fa = Math.max(x0, PZ), fb = x1;
    if (fb > fa) {
      cpPark(c, fa, fb, bot);
    }
    if (vis(PZ, 20)) {   // the plaza's end: a stone curb, and the edge of the stone blocks under it
      c.fillStyle = '#5e574e'; c.fillRect(PZ - 4, g + 11, 6, bot - g - 11);
      c.fillStyle = '#c8c0b2'; c.fillRect(PZ - 6, g - 14, 10, 26); c.fillStyle = '#e6e0d4'; c.fillRect(PZ - 6, g - 14, 10, 2);
    }
  },
  front(c, L, camX) {   // confetti and cherry petals fluttering down, spinning
    const t = G.t, few = IS_TOUCH, span = VW + 60, vh = VY1 - VY0 + 30;
    for (let k = 0; k < CP_CONF.length; k++) {
      c.fillStyle = CP_CONF[k]; c.beginPath();
      for (let i = k; i < (few ? 18 : 36); i += CP_CONF.length) {
        const d = 0.4 + hash(i + 51) * 0.6;
        const x = camX + cpWrap(hash(i + 3) * span + t * 7 * d + Math.sin(t * 0.9 + i * 2) * 26 * d - camX * (0.3 + 0.7 * d), span) - 30;
        const y = VY0 + cpWrap(hash(i + 13) * vh + t * (16 + 22 * d), vh) - 15;
        const s = Math.abs(Math.sin(t * (2.6 + 2 * hash(i + 7)) + i));
        c.rect(x, y, (0.6 + 3 * s) * d, 2.2 * d);
      }
      c.globalAlpha = 0.8; c.fill();
    }
    c.globalAlpha = 1;
  },
};
