'use strict';
// MOUNTAIN PEAK (v0.16, fort 5): the fort stands on a flat, snowy mountain top; past the lip (L.slope[0]) the mountain
// falls away to the right and the zombies CLIMB up it (groundAt / slopeAt in js/util.js). It hooks into THEMES like
// js/forest.js. The level has lift (L.lift): the world is drawn higher on screen, so you look down the mountain.
//   backdrop  an evening sky, snowy peaks catching the last pink light, and BELOW the horizon a sea of clouds with lower
//             ridges and a far valley under it (render() draws it shifted up, so its horizon, y = GROUND, meets the
//             mountain top; it is painted from y -60 down to MTN_BOT, so the bottom of the screen is never empty).
//   back      a weather mast and a SUMMIT sign behind the keep, small snowy pines and rocks on the slope, and the mountain
//             itself: snow on top, rock layers, a craggy lip at the edge, the slope down past the bottom of the screen.
//   front     wind-blown snow, and spindrift blowing off the lip (worked out from the clock: nothing to keep or send).
// Nothing tall stands between the keep and the lip, so walls, towers and traps read clearly. The cornice, boulder piles,
// avalanche and buried zombies are in js/fortart.js (drawCornice, drawBoulderPile, drawAvalanche, drawBuried).

const MTN_BOT = H + 340;                     // the backdrop is painted down to here (it is drawn shifted up)
const MTN_SLOPE = [1320, 2700, 420];         // (only if a level forgets its slope)
const MTN_SUN = [730, 112];                  // where the low sun is: x (it drifts a little with the camera), how high above the horizon
const MTN_BANDS = ['rgba(12,16,40,0.17)', 'rgba(170,190,235,0.11)', 'rgba(12,16,40,0.24)', 'rgba(255,255,255,0.06)'];   // the rock layers
const MTN_SX = new Float32Array(260), MTN_SY = new Float32Array(260);   // the ground's top edge this frame (reused)

// The mountain's top edge from xa to xb: flat up to the lip, then sampled every 16 px (on world x, so it doesn't shimmer).
function mtnSurface(xa, xb, lip) {
  let n = 0;
  const push = x => { MTN_SX[n] = x; MTN_SY[n] = groundAt(x); n++; };
  push(xa);
  if (xb > lip) {
    const from = Math.max(xa, lip), st = Math.max(16, Math.ceil((xb - from) / 240));
    if (lip > xa) push(lip);
    for (let x = Math.floor(from / st) * st + st; x < xb && n < 258; x += st) push(x);
  }
  push(xb);
  return n;
}
function mtnTrace(c, n, dy, back) {   // lineTo along that edge, dy below it (forwards, or backwards)
  if (!back) for (let i = 0; i < n; i++) c.lineTo(MTN_SX[i], MTN_SY[i] + dy);
  else for (let i = n - 1; i >= 0; i--) c.lineTo(MTN_SX[i], MTN_SY[i] + dy);
}

// ---- Far away (screen space) ----------------------------------------------------------------------------------------
// A snowy peak: middle x, foot y, width w, height h, sk = how far the summit leans. col = [rock, its shady side, snow,
// the snow's shady side]. The light comes from the low sun on the right, so the left sides are in shadow.
function mtnPeak(c, x, base, w, h, sk, col) {
  const tx = x + sk, ty = base - h, lx = x - w / 2, rx = x + w / 2;
  const lsx = lerp(tx, lx, 0.5) - w * 0.04, lsy = lerp(ty, base, 0.42), rsx = lerp(tx, rx, 0.46) + w * 0.03, rsy = lerp(ty, base, 0.36);
  poly(c, [lx, base, lsx, lsy, tx, ty, rsx, rsy, rx, base], col[0]);
  poly(c, [lx, base, lsx, lsy, tx, ty, tx - w * 0.07, lerp(ty, base, 0.5), tx - w * 0.02, base], col[1]);
  const ax = lerp(tx, lsx, 0.82), ay = lerp(ty, lsy, 0.82), bx = lerp(tx, rsx, 0.78), by = lerp(ty, rsy, 0.78);   // the snow cap
  const p = (f, dy) => [lerp(ax, bx, f), lerp(ay, by, f) + dy * h];
  const [p1x, p1y] = p(0.2, -0.1), [p2x, p2y] = p(0.38, 0.05), [p3x, p3y] = p(0.6, -0.08), [p4x, p4y] = p(0.8, 0.04);
  poly(c, [tx, ty, ax, ay, p1x, p1y, p2x, p2y, p3x, p3y, p4x, p4y, bx, by], col[2]);
  poly(c, [tx, ty, ax, ay, p1x, p1y, p2x, p2y, tx - w * 0.05, lerp(ty, p2y, 0.6)], col[3]);
}
function mtnPeaks(c, list, off, base, col) {
  for (const pk of list) { const x = pk.x - off; if (x + pk.w / 2 > -10 && x - pk.w / 2 < W + 50) mtnPeak(c, x, base + pk.b, pk.w, pk.h, pk.sk, col); }
}
// One row of cloud puffs, all in one path: off = how far it has scrolled, y = the row's middle, r = puff size.
function mtnPuffs(c, off, y, r, seed, col, dx, dy, k) {
  const step = r * 1.15, i0 = Math.floor((off - r * 1.4) / step), i1 = Math.ceil((off + W + 40 + r * 1.4) / step);
  c.fillStyle = col; c.beginPath();
  for (let i = i0; i <= i1; i++) {
    const rr = r * (0.55 + 0.6 * hash(i * 1.37 + seed)) * (0.8 + 0.3 * Math.sin(i * 0.9 + seed)) * k, px = i * step - off + dx, py = y - rr * 0.3 + dy;
    c.moveTo(px + rr, py); c.arc(px, py, rr, 0, Math.PI * 2);
  }
  c.fill();
}
// A bank of clouds: shady puffs, lit puffs on top, then the flat deck under them (deckH tall), with puffs hanging under it.
function mtnCloudBank(c, off, y, r, seed, top, shade, deck, deckH) {
  if (deck) { c.fillStyle = deck; c.fillRect(0, y, W + 40, deckH); if (deckH < 200) mtnPuffs(c, off + r * 0.5, y + deckH, r * 0.8, seed + 5, deck, 0, r * 0.15, 1); }
  mtnPuffs(c, off, y, r, seed, shade, r * 0.14, r * 0.2, 1);
  mtnPuffs(c, off, y, r, seed, top, 0, 0, 1);
}

// ---- Close by (world space) -----------------------------------------------------------------------------------------
// A weather mast behind the keep: a lattice mast on guy wires, a windsock, cups spinning in the wind and a red light on top.
function mtnMast(c, x, t, n) {
  const g = GROUND, h = 252, top = g - h;
  c.strokeStyle = 'rgba(36,42,62,0.6)'; c.lineWidth = 1; c.beginPath();
  c.moveTo(x, top + 24); c.lineTo(x - 66, g); c.moveTo(x, top + 24); c.lineTo(x + 44, g); c.moveTo(x, top + 130); c.lineTo(x - 46, g); c.stroke();
  c.fillStyle = '#4a5266'; c.fillRect(x - 5, top, 2.6, h); c.fillRect(x + 2.4, top, 2.6, h);
  c.strokeStyle = '#78829a'; c.lineWidth = 1.2; c.beginPath();
  for (let y = top + 4; y < g - 8; y += 14) { c.moveTo(x - 4, y); c.lineTo(x + 4, y + 7); c.lineTo(x - 4, y + 14); }
  c.stroke();
  c.save(); c.translate(x - 4, g - 150); c.rotate(-0.55);   // a solar panel
  fillRR(c, -24, -2, 24, 15, 1.5, '#23336a'); c.strokeStyle = '#6a86c8'; c.lineWidth = 0.8; c.beginPath();
  for (const gx of [-16, -8]) { c.moveTo(gx, -2); c.lineTo(gx, 13); }
  c.moveTo(-24, 5.5); c.lineTo(0, 5.5); c.stroke(); c.restore();
  fillRR(c, x - 11, g - 112, 22, 17, 2.5, '#e6ebf2'); c.fillStyle = '#98a2b6'; c.fillRect(x - 11, g - 100, 22, 3);   // the instrument box
  circle(c, x + 5, g - 106, 2, '#7CFC4A');
  c.fillStyle = '#4a5266'; c.fillRect(x + 4, top + 44, 20, 2.6);   // the windsock (the wind blows to the right, down the mountain)
  for (let i = 0; i < 5; i++) {
    const s0 = x + 24 + i * 6, f0 = Math.sin(t * 7 - i * 0.9) * i * 0.6, f1 = Math.sin(t * 7 - (i + 1) * 0.9) * (i + 1) * 0.6;
    const h0 = 6.5 - i * 0.7, h1 = 6.5 - (i + 1) * 0.7, y0 = top + 45 + i * 1.2, y1 = top + 45 + (i + 1) * 1.2;
    poly(c, [s0, y0 - h0 + f0, s0 + 6.4, y1 - h1 + f1, s0 + 6.4, y1 + h1 + f1, s0, y0 + h0 + f0], i % 2 ? '#f4f1ea' : '#ff7a2e');
  }
  c.fillStyle = '#4a5266'; c.fillRect(x - 1, top - 16, 2, 16);   // the cups, spinning
  c.strokeStyle = '#4a5266'; c.lineWidth = 1.4; c.beginPath();
  for (let k = 0; k < 3; k++) { const a = t * 9 + k * 2.094; c.moveTo(x, top - 15); c.lineTo(x + Math.cos(a) * 12, top - 15 + Math.sin(a) * 2); }
  c.stroke();
  for (let k = 0; k < 3; k++) { const a = t * 9 + k * 2.094; circle(c, x + Math.cos(a) * 12, top - 15 + Math.sin(a) * 2, 2.6 + Math.sin(a) * 0.8, '#e6ebf2'); }
  const on = (t % 1.6) < 0.3;
  circle(c, x, top - 19, 2.8, on ? '#ff4a3a' : '#7a2a24');
  if (on) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, top - 19, 14 + 10 * n, '255,70,50', 0.4 + 0.4 * n); c.restore(); }
}
// The wooden SUMMIT sign (a made-up height, of course).
function mtnSummitSign(c, x) {
  const g = GROUND;
  for (const px of [x - 20, x + 20]) { fillRR(c, px - 3, g - 58, 6, 60, 2, '#6a4426'); c.fillStyle = '#4e301a'; c.fillRect(px + 1, g - 58, 2, 60); }
  fillRR(c, x - 35, g - 66, 70, 25, 4, '#5a3a1e'); fillRR(c, x - 33, g - 64, 66, 21, 3, '#a8743e');
  c.fillStyle = '#8a5a2e'; c.fillRect(x - 31, g - 57, 62, 1.2); c.fillRect(x - 29, g - 49, 58, 1.2);
  text(c, 'SUMMIT', x, g - 53, { size: 11, color: '#fff3d6', stroke: '#5a3a1e', lw: 3 });
  fillRR(c, x - 25, g - 37, 50, 14, 3, '#5a3a1e'); fillRR(c, x - 24, g - 36, 48, 12, 2.5, '#94622f');
  text(c, '4,207 m', x, g - 29.5, { size: 8, color: '#ffe7b8' });
  fillRR(c, x - 37, g - 70, 74, 7, 3.5, '#f4f8fd'); circle(c, x - 24, g - 69, 4.5, '#f4f8fd'); circle(c, x + 14, g - 69, 5, '#f4f8fd');   // snow on top
}
// A rock half buried in snow, with a snow cap. y = where it sits.
function mtnRock(c, x, y, s) {
  poly(c, [x - 20 * s, y + 4, x - 13 * s, y - 13 * s, x + 2 * s, y - 19 * s, x + 17 * s, y - 10 * s, x + 21 * s, y + 4], '#5d6784');
  poly(c, [x - 20 * s, y + 4, x - 13 * s, y - 13 * s, x - 3 * s, y - 6 * s, x - 2 * s, y + 4], '#454e6a');
  c.fillStyle = '#f2f7fd'; c.beginPath(); c.ellipse(x + 1 * s, y - 15 * s, 13 * s, 5 * s, 0.12, 0, Math.PI * 2); c.fill();
  circle(c, x - 8 * s, y - 12 * s, 4 * s);
}
// The craggy lip at the edge of the mountain top: a big rock jutting out under the snow, with icicles hanging off it.
function mtnLip(c, lip, t) {
  const g = GROUND;
  poly(c, [lip - 34, g + 14, lip - 12, g + 2, lip + 12, g + 4, lip + 30, g + 22, lip + 24, g + 46, lip - 6, g + 52, lip - 30, g + 36], '#58627f');
  poly(c, [lip - 12, g + 2, lip + 12, g + 4, lip + 30, g + 22, lip + 8, g + 18], '#7d88a6');   // its top, in the light
  poly(c, [lip - 30, g + 36, lip - 6, g + 52, lip + 24, g + 46, lip + 4, g + 34], '#3e4662');
  c.fillStyle = '#cfe8ff';
  for (const [dx, len] of [[-2, 14], [6, 9], [14, 17], [21, 8]]) {
    const y = g + 46 - (dx > 10 ? 3 : 0) + (dx < 0 ? 4 : 0);
    poly(c, [lip + dx - 2.4, y, lip + dx + 2.4, y, lip + dx, y + len]);
  }
  fillRR(c, lip - 16, g - 1, 40, 8, 4, '#f2f7fd');
}

THEMES.mountain = {
  fog: [220, 232, 255, 0.1],
  bg(bg, L, r) {
    const S = L.slope || MTN_SLOPE;
    // far peaks (above the horizon), middle peaks (rising out of the clouds), and two rows of lower ridges below the horizon
    // The low sun (MTN_SUN) sets in a dip: no far or middle peak is tall enough to cover it.
    const dip = (pk, room) => { const d = Math.abs(MTN_SUN[0] - 12 - (pk.x + pk.sk)) - 30, hw = pk.w * 0.55; if (d < hw) pk.h = Math.min(pk.h, room / (1 - d / hw)); return pk; };
    bg.peaksA = []; for (let x = -220; x < W + 260; x += 170 + r() * 160) bg.peaksA.push(dip({ x, w: 280 + r() * 220, h: 120 + r() * 110, sk: (r() - 0.5) * 70, b: 14 }, 14 + MTN_SUN[1] - 44));
    bg.peaksB = []; for (let x = -160; x < W + 330; x += 140 + r() * 150) bg.peaksB.push(dip({ x, w: 170 + r() * 150, h: 90 + r() * 90, sk: (r() - 0.5) * 50, b: 34 }, 34 + MTN_SUN[1] - 44));
    bg.peaksC = []; for (let x = -140; x < W + 420; x += 120 + r() * 140) bg.peaksC.push({ x, w: 150 + r() * 130, h: 70 + r() * 50, sk: (r() - 0.5) * 40, b: 0 });
    bg.peaksD = []; for (let x = -160; x < W + 700; x += 190 + r() * 200) bg.peaksD.push({ x, w: 260 + r() * 180, h: 150 + r() * 70, sk: (r() - 0.5) * 60, b: 0 });
    bg.wisps = Array.from({ length: 5 }, () => ({ x: r() * (W + 500) - 250, y: 205 + r() * 150, w: 90 + r() * 170 }));
    bg.stars = Array.from({ length: 46 }, () => ({ x: r() * W, y: 120 + r() * 250, s: 0.6 + r() * 1.3, p: r() * 6 }));
    bg.pines = []; for (let x = S[0] + 170; x < Math.min(S[1], L.worldW) - 40; x += 170 + r() * 230) bg.pines.push({ x, h: 50 + r() * 42, two: r() < 0.45 });
    bg.rocks = []; for (let x = S[0] + 100; x < L.worldW + 40; x += 130 + r() * 210) bg.rocks.push({ x, s: 0.55 + r() * 0.55 });
    bg.tufts = []; for (let x = 140; x < S[0] - 60; x += 70 + r() * 120) bg.tufts.push({ x, s: 0.45 + r() * 0.35, rock: r() < 0.4 });
  },
  backdrop(c, L, camX, bg) {
    const g = GROUND, t = G.t, n = G.night || 0, S = L.slope || MTN_SLOPE;
    // Only paint what can be seen (big fills are what cost the most on a slow screen): the rows of the backdrop that are on
    // screen (y0..y1, from the transform render() set), and below the horizon only right of the lip (vx = the lip in
    // backdrop pixels): left of it the mountain itself covers everything below the horizon.
    const T = c.getTransform ? c.getTransform() : null, ks = T && T.d > 0 ? T.d : RES;
    const y0 = T ? Math.max(-60, -T.f / ks - 2) : -60, y1 = T ? Math.min(MTN_BOT, (H * RES - T.f) / ks + 2) : MTN_BOT;
    const vx = clamp((S[0] - camX) * ZOOM * RES / (T ? T.a : RES) - 40, 0, W + 40), below = vx < W && y1 > g;
    const sky = c.createLinearGradient(0, -60, 0, g);   // a clear, deep blue sky, warm at the horizon
    sky.addColorStop(0, '#0b1540'); sky.addColorStop(0.42, '#1d3274'); sky.addColorStop(0.64, '#3d5aa8'); sky.addColorStop(0.8, '#8a8cca');
    sky.addColorStop(0.92, '#e9a6a8'); sky.addColorStop(1, '#ffd49c');
    c.fillStyle = sky; c.fillRect(0, y0, W + 40, g + 4 - y0);
    if (n > 0.02) {   // stars come out at night
      c.fillStyle = '#fff';
      for (const s of bg.stars) { if (s.y < y0) continue; c.globalAlpha = n * (0.35 + 0.65 * Math.sin(t * 1.3 + s.p) ** 2); c.fillRect(s.x, s.y, s.s, s.s); }
      c.globalAlpha = 1;
    }
    const sx = MTN_SUN[0] - camX * 0.012, sy = g - MTN_SUN[1];   // the low sun (at night it turns into the moon)
    if (n < 0.98) {   // its warm glow (one gradient: bright round the sun, fading out)
      const sg = c.createRadialGradient(sx, sy, 0, sx, sy, 200), a = 1 - n;
      sg.addColorStop(0, `rgba(255,238,204,${(0.85 * a).toFixed(3)})`); sg.addColorStop(0.3, `rgba(255,212,164,${(0.45 * a).toFixed(3)})`); sg.addColorStop(1, 'rgba(255,200,150,0)');
      c.fillStyle = sg; c.fillRect(sx - 200, Math.max(y0, sy - 200), 400, sy + 200 - Math.max(y0, sy - 200));
    }
    if (n > 0.02) glow(c, sx, sy, 120, '200,216,255', 0.35 * n);
    circle(c, sx, sy, 31, n > 0.5 ? '#eef1fa' : '#fff2d2');
    if (n > 0.5) { circle(c, sx - 9, sy - 6, 6, '#d6dcec'); circle(c, sx + 10, sy + 8, 4.5, '#d6dcec'); circle(c, sx + 4, sy - 13, 3, '#d6dcec'); }
    for (const w of bg.wisps) {   // thin pink streaks of cloud
      const x = ((w.x - camX * 0.025 + t * 3) % (W + 500) + W + 500) % (W + 500) - 250;
      fillRR(c, x, w.y, w.w, 5, 2.5, 'rgba(255,196,206,0.45)'); fillRR(c, x + w.w * 0.25, w.y - 5, w.w * 0.45, 5, 2.5, 'rgba(255,214,214,0.38)');
    }
    mtnPeaks(c, bg.peaksA, camX * 0.02, g, ['#8e91c4', '#7579ad', '#ffe4e6', '#d4c2dc']);   // the far peaks in the last pink light
    const sea = c.createLinearGradient(0, g - 4, 0, g + 260);   // the sea of clouds below us
    sea.addColorStop(0, '#ffe6d0'); sea.addColorStop(0.18, '#f3d8e0'); sea.addColorStop(0.5, '#c4c0e2'); sea.addColorStop(1, '#8085bc');
    if (below) { c.fillStyle = sea; c.fillRect(vx, g - 4, W + 40 - vx, Math.min(y1, g + 108) - g + 4); }
    mtnCloudBank(c, camX * 0.03 + t * 1.5, g, 9, 1, '#fff3e6', '#f2d6da', null, 0);
    mtnPeaks(c, bg.peaksB, camX * 0.05, g, ['#5f6ca6', '#4b5792', '#f6f2f9', '#bcc2e2']);   // nearer peaks sticking out of the clouds
    if (below && sx + 170 > vx) glow(c, sx, g + 10, 170, '255,214,176', 0.4 * (1 - n));   // the sun lights up the cloud tops
    if (below) {
      c.save(); c.beginPath(); c.rect(vx, g + 2, W + 40 - vx, y1 - g); c.clip();
      mtnCloudBank(c, camX * 0.06 + t * 2.5, g + 32, 14, 7, '#fdf2ef', '#d9c8e0', '#efdfe8', 22);
      mtnPeaks(c, bg.peaksC, camX * 0.1, g + 150, ['#4a5791', '#3b467d', '#e9eefa', '#aeb8da']);   // lower ridges
      if (y1 > g + 104) {   // far down: a valley with forests and a river, seen through a gap in the clouds
        const vo = camX * 0.15, vg = c.createLinearGradient(0, g + 104, 0, g + 300);
        vg.addColorStop(0, '#4b5f90'); vg.addColorStop(1, '#283460');
        c.fillStyle = vg; c.fillRect(vx, g + 104, W + 40 - vx, Math.min(y1, g + 232) - g - 104);
        c.fillStyle = '#3c5080'; c.beginPath(); c.moveTo(vx, g + 232);   // rolling hills down there
        for (let x = vx - vx % 20; x <= W + 40; x += 20) c.lineTo(x, g + 132 + Math.sin((x + vo) * 0.011) * 9 + Math.sin((x + vo) * 0.027) * 4);
        c.lineTo(W + 40, g + 232); c.fill();
        c.fillStyle = '#26385e'; c.beginPath();   // forests
        for (let i = Math.floor((vo + vx) / 13) - 1, e = Math.ceil((vo + W + 40) / 13); i <= e; i++) {
          if (hash(i * 0.73) < 0.35) continue;
          const x = i * 13 - vo, y = g + 140 + Math.sin((x + vo) * 0.011) * 9 + hash(i * 2.1) * 26, s = 4 + hash(i * 3.3) * 3;
          c.moveTo(x - s, y); c.lineTo(x, y - s * 2.4); c.lineTo(x + s, y);
        }
        c.fill();
        c.strokeStyle = '#b6ccef'; c.lineWidth = 2.4; c.beginPath();   // the river, glinting
        for (let x = vx - vx % 16 - 16; x <= W + 50; x += 16) { const y = g + 182 + Math.sin((x + vo) * 0.0072) * 16 + Math.sin((x + vo) * 0.019) * 5; if (x < vx) c.moveTo(x, y); else c.lineTo(x, y); }
        c.stroke();
      }
      mtnCloudBank(c, camX * 0.12 + t * 3.5, g + 96, 20, 13, '#f6eff7', '#c8c4e2', '#e4dff0', 24);
      if (y1 > g + 150) {
        mtnPeaks(c, bg.peaksD, camX * 0.2, g + 330, ['#35427a', '#2a3466', '#e2e9f7', '#a6b1d4']);   // nearer ridges
        mtnCloudBank(c, camX * 0.24 + t * 5, g + 214, 26, 19, '#ebebf6', '#b5b8da', '#d2d4ec', Math.max(0, y1 - g - 214));   // low mist
      }
      c.restore();
    }
    if (n > 0.01) {   // far away gets darker at night
      c.fillStyle = `rgba(10,16,46,${(0.3 * n).toFixed(3)})`; c.fillRect(0, y0, W + 40, g + 2 - y0);
      if (below) c.fillRect(vx, g + 2, W + 40 - vx, y1 - g - 2);
    }
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const S = L.slope || MTN_SLOPE, lip = S[0], g = GROUND, bot = VY1 + 20, t = G.t, n = G.night || 0;
    // Behind the keep: the weather mast and the SUMMIT sign. Little snowy pines on the slope (their roots under the snow).
    if (vis(204, 80)) mtnMast(c, 204, t, n);   // (behind the keep's hall: the top sticks out above it)
    if (vis(76, 50)) mtnSummitSign(c, 76);   // (just right of the barricade at the world's edge)
    for (const p of bg.pines) {
      if (!vis(p.x, 70)) continue;
      const gy = groundAt(p.x) + 7;
      drawPine(c, p.x, gy, p.h, '#1f3f46', '#eef5fb');
      if (p.two) drawPine(c, p.x + p.h * 0.42, groundAt(p.x + p.h * 0.42) + 8, p.h * 0.68, '#26494e', '#eef5fb');
    }
    // The mountain: one shape from the flat top down the slope to below the bottom of the screen.
    const np = mtnSurface(x0, x1, lip);
    c.beginPath(); c.moveTo(x0, bot); mtnTrace(c, np, 0); c.lineTo(x1, bot); c.closePath();
    const body = c.createLinearGradient(0, g, 0, g + 420);
    body.addColorStop(0, '#78849f'); body.addColorStop(0.25, '#58638a'); body.addColorStop(0.82, '#2f3557'); body.addColorStop(1, '#252a46');
    c.fillStyle = body; c.fill();
    c.save(); c.clip();
    // Layers of rock, like a cake (the slope cuts through them): lighter and darker bands, a crack along each one's top.
    const sx0 = Math.floor(x0 / 40) * 40 - 40, sx1 = x1 + 40;
    const edge = (x, k) => g + 28 + k * 40 + Math.sin(x * 0.011 + k * 1.7) * 5 + Math.sin(x * 0.034 + k) * 2;
    for (let k = 1; g + 28 + k * 40 < bot; k += 2) {   // (every other layer: the rock itself shows between them)
      if (g + 28 + (k + 1) * 40 + 8 < VY0) continue;
      c.fillStyle = MTN_BANDS[(k >> 1) % MTN_BANDS.length]; c.beginPath();
      for (let x = sx0; x <= sx1; x += 40) c.lineTo(x, edge(x, k));
      for (let x = sx1; x >= sx0; x -= 40) c.lineTo(x, edge(x, k + 1));
      c.fill();
    }
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? 'rgba(206,220,246,0.2)' : 'rgba(14,18,42,0.42)'; c.lineWidth = pass ? 1.4 : 2; c.beginPath();
      for (let k = 0; g + 28 + k * 40 < bot; k++) {
        c.moveTo(sx0, edge(sx0, k) + pass * 2.6);
        for (let x = sx0 + 40; x <= sx1; x += 40) c.lineTo(x, edge(x, k) + pass * 2.6);
      }
      c.stroke();
    }
    // Chunks of rock stuck in it (dark, with a lit top), now and then a sparkly ice crystal or a fossil shell.
    const cx0 = Math.floor(x0 / 90) * 90 - 90;
    for (let pass = 0; pass < 3; pass++) {
      c.fillStyle = pass === 0 ? '#353d5a' : pass === 1 ? '#7f8aaa' : '#c4e8ff'; c.beginPath();
      for (let cx = cx0; cx < x1 + 90; cx += 90) {
        for (let k = 0; g + 46 + k * 56 < bot + 10; k++) {
          const h = hash(cx * 0.173 + k * 9.7); if (h < 0.62) continue;
          const sx = cx + hash(cx + k * 3.3) * 60, sy = g + 46 + k * 56 + hash(cx * 2.1 + k) * 26;
          if (sy < groundAt(sx) + 28) continue;
          if (h > 0.95) { if (pass === 2) { c.moveTo(sx, sy - 10); c.lineTo(sx + 5, sy); c.lineTo(sx, sy + 10); c.lineTo(sx - 5, sy); c.closePath(); } continue; }
          if (pass === 2) continue;
          const sz = (7 + (h - 0.62) * 40) * (pass ? 0.5 : 1), mx = sx - (pass ? sz * 0.35 : 0), my = sy - (pass ? sz * 0.45 : 0), a0 = hash(cx * 1.3 + k) * 6;
          for (let j = 0; j < 6; j++) {
            const rj = sz * (0.72 + 0.4 * hash(cx + k * 7 + j)), a = a0 + j * 1.047;
            if (j) c.lineTo(mx + Math.cos(a) * rj * 1.3, my + Math.sin(a) * rj * 0.75); else c.moveTo(mx + Math.cos(a) * rj * 1.3, my + Math.sin(a) * rj * 0.75);
          }
          c.closePath();
        }
      }
      c.fill();
    }
    c.strokeStyle = 'rgba(226,232,248,0.45)'; c.lineWidth = 1.6; c.beginPath();
    for (let fx = Math.floor(x0 / 300) * 300; fx < x1 + 300; fx += 300) {
      if (hash(fx * 0.37) < 0.55) continue;
      const px = fx + hash(fx * 1.1) * 200, py = g + 90 + hash(fx * 2.9) * 190;
      if (py > bot || py < groundAt(px) + 40) continue;
      c.moveTo(px + 2, py);
      for (let a = 0.4; a < 12.6; a += 0.4) { const r = 2 + a * 1.05; c.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r * 0.85); }
      for (let a = 6.6; a < 12.6; a += 0.9) { const r = 2 + a * 1.05, r0 = r - 6.5; c.moveTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0 * 0.85); c.lineTo(px + Math.cos(a) * r, py + Math.sin(a) * r * 0.85); }   // its ribs
    }
    c.stroke();
    c.restore();
    // The snow on top (it follows the slope down), with a shady underside and soft lumps.
    c.beginPath(); mtnTrace(c, np, -2); mtnTrace(c, np, 16, true); c.closePath(); c.fillStyle = '#e6eef8'; c.fill();
    c.beginPath(); mtnTrace(c, np, 10); mtnTrace(c, np, 17, true); c.closePath(); c.fillStyle = '#b4c6df'; c.fill();
    c.fillStyle = '#e6eef8'; c.beginPath();
    for (let x = Math.floor(x0 / 22) * 22; x < x1 + 22; x += 22) { const r = 5 + hash(x * 0.71) * 4.5, y = groundAt(x) + 3; c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); }
    c.fill();
    c.strokeStyle = '#fbfdff'; c.lineWidth = 2; c.beginPath(); mtnTrace(c, np, -1.5); c.stroke();
    // Where the rock layers come out on the slope: little ledges with snow on them. The lip, and rocks on the slope.
    for (let k = 0; k < 12; k++) {
      const dy = 30 + k * 42; if (dy >= S[2] - 6) break;
      const x = lip + (S[1] - lip) * (1 - Math.sqrt(1 - dy / S[2]));
      if (!vis(x, 40)) continue;
      const y = groundAt(x) + 6, s = 0.7 + hash(k * 5.7) * 0.4;
      poly(c, [x - 20 * s, y + 10, x - 10 * s, y - 8 * s, x + 12 * s, y - 6 * s, x + 24 * s, y + 8], '#55607e');
      poly(c, [x - 10 * s, y - 8 * s, x + 12 * s, y - 6 * s, x + 20 * s, y + 2, x - 2 * s, y - 1], '#7a86a4');
      c.fillStyle = '#f2f7fd'; c.beginPath(); c.ellipse(x + 1 * s, y - 7 * s, 13 * s, 4 * s, 0.15, 0, Math.PI * 2); c.fill();
    }
    for (const rk of bg.rocks) if (vis(rk.x, 40)) mtnRock(c, rk.x, groundAt(rk.x) + 2, rk.s);
    for (const tf of bg.tufts) {
      if (!vis(tf.x, 30)) continue;
      if (tf.rock) mtnRock(c, tf.x, g + 3, tf.s);
      else { c.fillStyle = '#f2f7fd'; c.beginPath(); c.ellipse(tf.x, g - 1, 16 * tf.s, 6 * tf.s, 0, Math.PI, 0); c.fill(); }
    }
    if (vis(lip, 60)) mtnLip(c, lip, t);
    c.fillStyle = '#ffffff';   // the snow sparkles
    for (let gx = Math.floor(x0 / 60) * 60; gx < x1; gx += 60) {
      const h = hash(gx * 0.31); if (h < 0.6) continue;
      const a = Math.sin(t * (2 + h * 2) + gx); if (a < 0.4) continue;
      const px = gx + hash(gx * 1.9) * 40, py = groundAt(px) + 4 + hash(gx * 2.3) * 8, s = (a - 0.4) * 5;
      c.globalAlpha = a; c.fillRect(px - s, py - 0.6, s * 2, 1.2); c.fillRect(px - 0.6, py - s, 1.2, s * 2);
    }
    c.globalAlpha = 1;
  },
  front(c, L, camX) {   // wind-blown snow (blowing to the right, down the mountain), and spindrift off the lip
    const t = G.t, n = IS_TOUCH ? 50 : 100, span = VW + 60, vh = VY1 - VY0 + 30, gust = Math.sin(t * 0.45) * 40 + Math.sin(t * 1.3) * 12;
    c.fillStyle = '#ffffff';
    for (let i = 0; i < n; i++) {
      const d = 0.3 + hash(i + 17) * 0.7, sp = 70 + 150 * d;
      const x = camX + ((((hash(i) * span + t * sp + gust * d - camX * (0.3 + 0.7 * d)) % span) + span) % span) - 30;
      const y = VY0 + ((hash(i + 5) * vh + t * (22 + 34 * d) + Math.sin(t * 1.7 + i) * 12 * d) % vh) - 15;
      c.globalAlpha = 0.35 + 0.55 * d;
      c.fillRect(x, y, 1.4 + 4.5 * d, 1 + 1.6 * d);
    }
    const S = L.slope || MTN_SLOPE, lip = S[0];
    if (lip > camX - 250 && lip < camX + VW + 40) {
      for (let i = 0; i < (IS_TOUCH ? 10 : 18); i++) {
        const ph = (t * (0.5 + hash(i * 2.7) * 0.4) + hash(i * 3.3)) % 1, x = lip - 30 + ph * (150 + 90 * hash(i));
        const y = GROUND - 7 - Math.sin(ph * Math.PI) * (8 + 16 * hash(i * 5.1)) + ph * ph * 36, r = 1 + ph * 2.6;
        c.globalAlpha = (1 - ph) * 0.6; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      }
    }
    c.globalAlpha = 1;
  },
};
