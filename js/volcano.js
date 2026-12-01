'use strict';
// THE VOLCANO (v0.17, fort 5): a fort at the foot of an erupting volcano. It hooks into THEMES like js/forest.js.
//   backdrop  a dark, smoky sky glowing red-orange at the horizon, ash clouds, a small far cone on the left and the HUGE
//             volcano up and to the right (slow parallax) with a glowing crater and lava streams down its sides. When it
//             ERUPTS (eruptGlow() in js/fort.js: 0..1) a column of smoke and ash grows out of the crater, lava fountains and
//             lava bombs fly out of it (only for show: js/fort.js launches the real ones) and the sky glows redder.
//             At 0 the crater just smoulders.
//   back      dark basalt ground with glowing cracks, charred dead trees, basalt columns, rocks and steam vents. Nothing tall
//             stands where the fort is (VOLC_CALM), and nothing on the lava moat (L.moat: drawLavaMoat in js/fortart.js).
//   front     drifting ash and glowing embers floating up (worked out from the clock: nothing to keep or send).

const VOLC_CALM = [420, 1250];          // the fort: only small rocks here
const VOLC_PEAK = [770, 150, 0.035];    // the big volcano: x of its crater (backdrop pixels), the crater's height, parallax
const VOLC_SKY = [[0, [46, 28, 36], [14, 6, 12], [96, 24, 22]], [0.38, [74, 34, 40], [34, 16, 26], [150, 36, 24]], [0.64, [122, 46, 36], [74, 26, 26], [210, 60, 26]],
  [0.85, [196, 80, 30], [160, 56, 26], [255, 100, 30]], [1, [255, 154, 58], [255, 122, 42], [255, 170, 70]]];   // [where, day, night, erupting]
const vlErupt = () => (typeof eruptGlow === 'function' ? clamp(+eruptGlow() || 0, 0, 1) : 0);
const vlFrac = v => v - Math.floor(v);

// One row of puffs, all in one path (the ash clouds): off = how far it has scrolled, y = the row's middle, r = puff size.
function vlPuffs(c, off, y, r, seed, col, dy) {
  const step = r * 1.2, i0 = Math.floor((off - r * 1.4) / step), i1 = Math.ceil((off + W + 40 + r * 1.4) / step);
  c.fillStyle = col; c.beginPath();
  for (let i = i0; i <= i1; i++) {
    const rr = r * (0.55 + 0.6 * hash(i * 1.37 + seed)), px = i * step - off, py = y + dy + (hash(i * 2.9 + seed) - 0.5) * r * 0.5;
    c.moveTo(px + rr, py); c.arc(px, py, rr, 0, Math.PI * 2);
  }
  c.fill();
}
// A volcano's cone (concave sides, steep near the top): crater middle x, crater height top, foot y base, half width hw.
function vlConePath(c, x, top, base, hw, cw) {
  c.beginPath();
  c.moveTo(x - hw, base + 40); c.lineTo(x - hw, base);
  c.quadraticCurveTo(x - hw * 0.34, base - 24, x - cw, top + 6);
  c.lineTo(x - cw + 10, top); c.lineTo(x - cw * 0.4, top + 8); c.lineTo(x - 4, top + 3); c.lineTo(x + cw * 0.34, top + 9);
  c.lineTo(x + cw - 8, top - 1); c.lineTo(x + cw, top + 4);
  c.quadraticCurveTo(x + hw * 0.36, base - 20, x + hw * 1.05, base);
  c.lineTo(x + hw * 1.05, base + 40); c.closePath();
}
// The lava streams down the big volcano: [start x from the crater, which way, how far down (share of its height), wiggle seed].
const VOLC_STREAMS = [[-30, -1, 0.62, 1], [6, 1, 0.5, 2], [-14, -1, 0.3, 3], [26, 1, 0.78, 4]];
function vlStreams(c, x, top, base, t, e) {
  const hgt = base - top;
  c.beginPath();
  for (let s = 0; s < VOLC_STREAMS.length; s++) {
    const [sx, dir, len0, seed] = VOLC_STREAMS[s], len = s === 3 ? 0.12 + 0.66 * e : len0;   // the 4th one only flows while it erupts
    if (len < 0.13) continue;
    for (let k = 0; k <= 14; k++) {
      const f = k / 14, y = top + 7 + f * len * hgt, px = x + sx + dir * Math.pow(f, 1.5) * 150 * len + Math.sin(f * 8 + seed * 2) * 5 * f;
      if (k) c.lineTo(px, y); else c.moveTo(px, y);
    }
  }
}
// The huge volcano, with its crater, the lava streams, and (e = eruptGlow) the eruption: smoke column, fountains, bombs.
function vlVolcano(c, x, top, base, t, e, n) {
  const hw = 440, cw = 54;
  if (e > 0.01) {   // the sky round it glows red (the whole sky turns redder too: VOLC_SKY)
    c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, x, top + 30, 260, '255,70,20', 0.4 * e);
    c.restore();
  }
  // lava brimming in the crater: drawn first, so only what peeks through the dips in the rim shows
  c.fillStyle = '#ffb43a'; c.beginPath(); c.ellipse(x - 4, top + 9, cw - 6, 9 + 4 * e, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#ffd25a'; c.beginPath(); c.ellipse(x - 4, top + 9, cw * 0.55, 5 + 3 * e, 0, Math.PI, 0); c.fill();
  vlConePath(c, x, top, base, hw, cw);
  const gr = c.createLinearGradient(0, top, 0, base), mix = (d, k) => `rgb(${Math.round(d[0] * k)},${Math.round(d[1] * k)},${Math.round(d[2] * k)})`, dk = 1 - 0.3 * n;   // (darker at night)
  gr.addColorStop(0, mix([60, 32, 37], dk)); gr.addColorStop(0.55, mix([76, 40, 41], dk)); gr.addColorStop(1, mix([122, 60, 48], dk));
  c.fillStyle = gr; c.fill();
  c.fillStyle = 'rgba(10,4,8,0.3)'; c.beginPath();   // its shady right side
  c.moveTo(x + 4, top + 6); c.quadraticCurveTo(x + 40, base - 130, x + hw * 0.24, base);
  c.lineTo(x + hw * 1.05, base); c.quadraticCurveTo(x + hw * 0.36, base - 20, x + cw, top + 4); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(16,6,10,0.4)'; c.lineWidth = 2.2; c.beginPath();   // gullies
  for (const [dx, dir, len] of [[-40, -1, 170], [-22, -1, 230], [-4, -1, 120], [16, 1, 200], [36, 1, 150], [44, 1, 260]]) {
    c.moveTo(x + dx, top + 16); c.quadraticCurveTo(x + dx + dir * len * 0.12, top + 16 + len * 0.6, x + dx + dir * len * 0.42, top + 16 + len);
  }
  c.stroke();
  // The smoke and ash column (puffs from the clock; more, bigger and higher while it erupts; at 0 a thin smoulder).
  const np = 10 + Math.ceil(26 * e), tone = ['#2c2226', '#40302f', '#6a3a2e'];
  for (let band = 0; band < 3; band++) {
    c.fillStyle = tone[band]; c.beginPath();
    for (let i = 0; i < np; i++) {
      const wgt = i < 10 ? 1 : clamp(e * 26 - (i - 10), 0, 1), ph = vlFrac(t / (6 + hash(i * 3.1) * 3) + hash(i * 7.7));
      if (wgt <= 0 || (band === 0 ? ph < 0.55 : band === 1 ? ph < 0.2 || ph >= 0.55 : ph >= 0.2)) continue;
      const py = top - 2 - ph * (70 + 210 * e), px = x - 4 + (hash(i * 5.3) - 0.5) * (18 + 40 * ph + 220 * ph * ph * e) - ph * ph * 130 * (1 - 0.6 * e);
      const r = (4 + 22 * ph) * (1 + 1.6 * e) * wgt * (ph > 0.8 ? (1 - ph) / 0.2 : 1) * Math.min(1, ph * 8 + 0.3);
      c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
    }
    c.fill();
  }
  // the lava streams: a soft glow, the lava, and bright blobs flowing down
  vlStreams(c, x, top, base, t, e);
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(255,80,20,${(0.3 + 0.25 * e).toFixed(3)})`; c.lineWidth = 9; c.stroke(); c.restore();
  c.strokeStyle = '#d8501a'; c.lineWidth = 3.4; c.stroke();
  c.setLineDash([9, 15]); c.lineDashOffset = -t * 14; c.strokeStyle = '#ffc24a'; c.lineWidth = 1.7; c.stroke(); c.setLineDash([]);
  // the crater: its jagged rim lit from inside, a glow over it (much bigger while it erupts) and on the smoke above it
  c.strokeStyle = '#ff8a3a'; c.lineWidth = 2; c.beginPath();
  c.moveTo(x - cw, top + 6); c.lineTo(x - cw + 10, top); c.lineTo(x - cw * 0.4, top + 8); c.lineTo(x - 4, top + 3); c.lineTo(x + cw * 0.34, top + 9); c.lineTo(x + cw - 8, top - 1); c.lineTo(x + cw, top + 4);
  c.stroke();
  c.lineJoin = 'miter'; c.lineCap = 'butt';
  c.save(); c.globalCompositeOperation = 'lighter';
  glow(c, x - 3, top, 70 + 120 * e, '255,80,20', 0.4 + 0.3 * e + 0.05 * Math.sin(t * 3));
  glow(c, x - 6, top - 40 - 120 * e, 60 + 150 * e, '255,60,20', 0.16 + 0.26 * e);
  c.restore();
  if (e > 0.05) {
    // lava fountains: a bright jet and droplets arcing out and falling back
    const jh = (24 + 66 * e) * (0.92 + 0.08 * Math.sin(t * 11)), wob = Math.sin(t * 9) * 4;
    c.globalAlpha = Math.min(1, e * 2);
    c.fillStyle = '#ff6a1a'; c.beginPath();   // a fat jet of lava, splashing out at the top
    c.moveTo(x - 30, top + 7); c.quadraticCurveTo(x - 14 + wob, top - jh * 0.5, x - 18 + wob, top - jh); c.quadraticCurveTo(x - 2 + wob, top - jh * 1.12, x + 14 + wob, top - jh);
    c.quadraticCurveTo(x + 8 + wob, top - jh * 0.5, x + 24, top + 7); c.fill();
    for (let j = 0; j < 5; j++) circle(c, x - 18 + j * 8 + wob, top - jh - 3 + Math.sin(t * 13 + j * 2) * 4, 5 + hash(j * 3.1) * 3);
    c.fillStyle = '#ffa82e'; c.beginPath();
    c.moveTo(x - 16, top + 7); c.quadraticCurveTo(x - 6 + wob, top - jh * 0.5, x - 6 + wob, top - jh * 0.88); c.quadraticCurveTo(x + 2 + wob, top - jh * 0.95, x + 6 + wob, top - jh * 0.85);
    c.quadraticCurveTo(x + 4 + wob, top - jh * 0.5, x + 10, top + 7); c.fill();
    c.fillStyle = '#ffc244'; c.beginPath(); c.ellipse(x - 1 + wob * 0.5, top - jh * 0.3, 4.5, jh * 0.22, 0, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
    for (let pass = 0; pass < 2; pass++) {
      c.fillStyle = pass ? '#ffc040' : '#ff6a1a'; c.beginPath();
      for (let i = pass, nd = Math.round(34 * e); i < nd; i += 2) {
        const P = 0.9 + hash(i * 1.9) * 0.7, T = vlFrac(t / P + hash(i * 7.1)) * P, vx = (hash(i * 3.3) - 0.5) * 150, vy = -(120 + hash(i * 5.1) * 190) * (0.6 + 0.5 * e);
        const px = x - 3 + vx * T, py = top + 4 + vy * T + 210 * T * T;
        if (py > top + 30) continue;
        const r = 1.6 + hash(i * 2.2) * 2; c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
      }
      c.fill();
    }
  }
  if (e > 0.3) {   // big lava bombs flying out (for show), with short fiery streaks behind them
    const k = clamp((e - 0.3) / 0.25, 0, 1), nb = Math.round(9 * e);
    c.lineCap = 'round';
    for (let i = 0; i < nb; i++) {
      const P = 1.7 + hash(i * 4.3) * 0.9, T = vlFrac(t / P + hash(i * 11.3)) * P, vx = (hash(i * 2.3) - 0.5) * 360, vy = -(230 + hash(i * 4.7) * 220);
      const at = s => [x - 3 + vx * s, top + vy * s + 150 * s * s], [hx, hy] = at(T), [ax, ay] = at(Math.max(0, T - 0.05)), [bx, by] = at(Math.max(0, T - 0.13));
      c.globalAlpha = k * Math.min(1, (P - T) * 2, T * 8);
      c.strokeStyle = 'rgba(255,80,30,0.55)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(bx, by); c.lineTo(ax, ay); c.stroke();
      c.strokeStyle = '#ffa030'; c.lineWidth = 4; c.beginPath(); c.moveTo(ax, ay); c.lineTo(hx, hy); c.stroke();
      circle(c, hx, hy, 3.2, '#4a2016'); circle(c, hx - 0.8, hy - 0.8, 1.6, '#ffd060');
    }
    c.globalAlpha = 1; c.lineCap = 'butt';
  }
}
// A small far-off volcano on the left, hazy and smoking quietly.
function vlFarCone(c, x, base, t) {
  vlConePath(c, x, base - 104, base, 170, 22);
  c.fillStyle = '#5a3036'; c.fill();
  c.fillStyle = 'rgba(70,34,40,0.55)'; c.beginPath();
  for (let i = 0; i < 6; i++) {
    const ph = vlFrac(t / 9 + i / 6), r = 4 + ph * 14, px = x - 2 - ph * ph * 60 + Math.sin(i * 2.1) * 4, py = base - 108 - ph * 90;
    c.moveTo(px + r, py); c.arc(px, py, r * (ph > 0.8 ? (1 - ph) / 0.2 : 1), 0, Math.PI * 2);
  }
  c.fill();
  c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x - 2, base - 104, 40, '255,100,40', 0.3); c.restore();
}

// ---- Close by (world space) -----------------------------------------------------------------------------------------
// A burnt dead tree (segments from deadTree in js/levels.js), drawn as one shape, with embers still glowing on it.
function vlTree(c, tr, t, n) {
  const x = tr.x, y = GROUND - 8;
  c.fillStyle = '#1c1214'; c.beginPath();
  for (const [ax, ay, bx, by, w] of tr.segs) {
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2;
    c.moveTo(x + ax + nx, y + ay + ny); c.lineTo(x + bx + nx * 0.62, y + by + ny * 0.62); c.lineTo(x + bx - nx * 0.62, y + by - ny * 0.62); c.lineTo(x + ax - nx, y + ay - ny); c.closePath();
    c.moveTo(x + ax + w / 2, y + ay); c.arc(x + ax, y + ay, w / 2, 0, Math.PI * 2);
  }
  c.fill();
  c.save(); c.globalCompositeOperation = 'lighter';   // embers in the bark, glowing on and off
  for (let k = 0; k < 3; k++) {
    const s = tr.segs[(k * 3 + 1) % tr.segs.length], a = 0.4 + 0.4 * Math.sin(t * (1.6 + k) + tr.glow * 9 + k * 2);
    if (a < 0.1) continue;
    const ex = x + (s[0] + s[2]) / 2, ey = y + (s[1] + s[3]) / 2;
    glow(c, ex, ey, 9, '255,110,30', a * (0.6 + 0.4 * n)); circle(c, ex, ey, 1.4, `rgba(255,190,90,${a.toFixed(3)})`);
  }
  c.restore();
}
// A cluster of six-sided basalt columns (cooled lava), different heights.
function vlColumns(c, cl) {
  const g = GROUND - 6;
  for (let j = 0; j < cl.n; j++) {
    const cx = cl.x + (j - (cl.n - 1) / 2) * 15, h = cl.h * (0.45 + 0.55 * hash(cl.seed * 10 + j)), top = g - h;
    c.fillStyle = '#2a1f23'; c.fillRect(cx - 7.5, top, 15, h);
    c.fillStyle = '#3e2e32'; c.fillRect(cx - 7.5, top, 5, h);
    c.fillStyle = '#1a1215'; c.fillRect(cx + 5, top, 2.5, h);
    poly(c, [cx - 7.5, top, cx - 4, top - 3.5, cx + 4, top - 3.5, cx + 7.5, top, cx + 4, top + 3, cx - 4, top + 3], '#5c4648');
    c.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = top + 18 + hash(j + cl.seed) * 10; y < g - 6; y += 22) c.fillRect(cx - 7.5, y, 15, 1.5);
  }
}
// A rock of black basalt (some still have a glowing crack). y = where it sits.
function vlRock(c, x, y, s, hot, t) {
  poly(c, [x - 18 * s, y + 2, x - 12 * s, y - 11 * s, x + 1 * s, y - 16 * s, x + 14 * s, y - 9 * s, x + 19 * s, y + 2], '#33272a');
  poly(c, [x - 12 * s, y - 11 * s, x + 1 * s, y - 16 * s, x + 14 * s, y - 9 * s, x + 2 * s, y - 8 * s], '#54403f');
  if (hot) {
    c.strokeStyle = '#ff7a24'; c.lineWidth = 1.4 * s + 0.4; c.beginPath();
    c.moveTo(x - 9 * s, y - 2 * s); c.lineTo(x - 3 * s, y - 7 * s); c.lineTo(x + 3 * s, y - 3 * s); c.lineTo(x + 9 * s, y - 9 * s); c.stroke();
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y - 5 * s, 16 * s, '255,100,30', 0.3 + 0.1 * Math.sin(t * 2 + x)); c.restore();
  }
}
// A steam vent: a hot crack in the ground, with steam puffing up (from the clock).
function vlVent(c, v, t) {
  const x = v.x, y = GROUND - 5;
  c.fillStyle = '#140c0e'; c.beginPath(); c.ellipse(x, y, 10, 2.6, 0, 0, Math.PI * 2); c.fill();
  c.save(); c.globalCompositeOperation = 'lighter';
  glow(c, x, y - 2, 22, '255,120,40', 0.4); c.fillStyle = '#ff9a3a'; c.fillRect(x - 6, y - 0.8, 12, 1.6);
  c.restore();
  c.fillStyle = 'rgb(226,214,214)'; c.beginPath();
  for (let i = 0; i < 6; i++) {
    const ph = vlFrac(t * 0.32 + i / 6 + v.p), r = (3 + ph * 17) * Math.min(1, ph * 6) * (ph > 0.75 ? (1 - ph) / 0.25 : 1);
    const px = x + Math.sin(t * 1.1 + i * 2 + v.p) * 4 * ph - ph * ph * 34, py = y - 4 - ph * 120;
    c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
  }
  c.globalAlpha = 0.2; c.fill(); c.globalAlpha = 1;
}

THEMES.volcano = {
  fog: [255, 110, 40, 0.1],
  bg(bg, L, r) {
    const M = L.moat || [-1e4, -1e4], wet = (x, pad) => x > M[0] - pad && x < M[1] + pad;   // (the moat: drawLavaMoat)
    const calm = x => x > VOLC_CALM[0] - 30 && x < VOLC_CALM[1];
    bg.trees = []; for (let x = 30; x < L.worldW - 30; x += 150 + r() * 230) {
      const segs = deadTree(r, 0, 0, -Math.PI / 2 + (r() - 0.5) * 0.3, 45 + r() * 45, 8 + r() * 4, 0), g = r();
      if (!calm(x) && !wet(x, 90) && !(x > 100 && x < 500)) bg.trees.push({ x, segs, glow: g });   // (not behind the keep either)
    }
    bg.cols = []; for (let x = 1530; x < L.worldW - 60; x += 330 + r() * 420) { const c = { x, n: 3 + Math.floor(r() * 4), h: 40 + r() * 60, seed: r() }; if (!wet(c.x, 90)) bg.cols.push(c); }
    bg.rocks = []; for (let x = 20; x < L.worldW; x += 60 + r() * 130) { const s = calm(x) ? 0.32 + r() * 0.3 : 0.5 + r() * 0.7, hot = r() < 0.3; if (!wet(x, 30)) bg.rocks.push({ x, s, hot }); }
    bg.vents = [{ x: 70, p: r() }]; for (let x = 1480; x < L.worldW - 40; x += 260 + r() * 320) { const p = r(); if (!wet(x, 40)) bg.vents.push({ x, p }); }
  },
  backdrop(c, L, camX, bg) {
    const g = GROUND, t = G.t, n = G.night || 0, e = vlErupt();
    // A dark, smoky sky, glowing red-orange near the horizon: darker at night (one gradient, its colours mixed by night).
    const sky = c.createLinearGradient(0, 0, 0, g);
    for (const [at, d, nt, er] of VOLC_SKY) {   // (and redder while it erupts)
      const ch = j => Math.round(lerp(lerp(d[j], nt[j], n), er[j], e * 0.55));
      sky.addColorStop(at, `rgb(${ch(0)},${ch(1)},${ch(2)})`);
    }
    c.fillStyle = sky; c.fillRect(0, 0, W + 40, g + 4);
    // ash clouds, lit red from below
    const co = camX * 0.02 + t * 2.5;
    vlPuffs(c, co * 0.8, 28, 50, 3, '#4e2624', 18); vlPuffs(c, co * 0.8, 28, 50, 3, '#22141a', 0);
    vlPuffs(c, co + 300, 104, 32, 9, '#6a3226', 12); vlPuffs(c, co + 300, 104, 32, 9, '#3a2026', 0);
    vlFarCone(c, 150 - camX * 0.015, g - 26, t);
    vlVolcano(c, VOLC_PEAK[0] - camX * VOLC_PEAK[2], VOLC_PEAK[1], g - 30, t, e, n);
    ridge(c, camX, 0.04, g - 44, 22, 0.006, '#3a2026', 7);   // dark rocky hills
    ridge(c, camX, 0.09, g - 16, 13, 0.015, '#22141a', 11);
    c.save(); c.globalCompositeOperation = 'lighter';   // the glow of lava down in the valleys
    const hz = c.createLinearGradient(0, g - 50, 0, g + 4);
    hz.addColorStop(0, 'rgba(255,90,30,0)'); hz.addColorStop(1, `rgba(255,90,30,${(0.22 + 0.15 * e).toFixed(3)})`);
    c.fillStyle = hz; c.fillRect(0, g - 50, W + 40, 54);
    c.restore();
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const g = GROUND, t = G.t, n = G.night || 0, bot = Math.max(H, VY1) + 20, M = L.moat || [-1e4, -1e4];
    for (const tr of bg.trees) if (vis(tr.x, 120)) vlTree(c, tr, t, n);
    for (const cl of bg.cols) if (vis(cl.x, 70)) vlColumns(c, cl);
    // The far edge of the ground (a strip with lumpy rocks on top; flat over the moat, where the lava runs back).
    c.fillStyle = '#3a2c2e'; c.beginPath(); c.moveTo(x0, g + 2);
    for (let gx = Math.floor(x0 / 10) * 10; gx <= x1 + 10; gx += 10) c.lineTo(gx, gx > M[0] - 8 && gx < M[1] + 8 ? g - 12 : g - 12 - hash(gx * 0.13) * 5);
    c.lineTo(x1 + 10, g + 2); c.fill();
    for (const v of bg.vents) if (vis(v.x, 60)) vlVent(c, v, t);
    for (const rk of bg.rocks) if (vis(rk.x, 30)) vlRock(c, rk.x, g - 3, rk.s, rk.hot, t);
    // The ground you walk on, and the rock under it.
    c.fillStyle = '#4e3c3a'; c.fillRect(x0, g, x1 - x0, 10);
    c.fillStyle = '#7a5c50'; c.fillRect(x0, g, x1 - x0, 2);
    c.fillStyle = '#2a1e22'; c.fillRect(x0, g + 10, x1 - x0, bot - g - 10);
    c.fillStyle = 'rgba(110,80,80,0.28)';   // flecks in the rock
    for (let sx = Math.floor(x0 / 23) * 23; sx < x1; sx += 23) { const k = hash(sx * 0.7); if (k > 0.5) c.fillRect(sx + hash(sx * 3) * 16, g + 16 + hash(sx * 7) * 70, 2 + k * 3, 1.6); }
    // Glowing cracks in the rock (and a few hot slits in the ground), all in one path.
    c.beginPath();
    for (let cx = Math.floor(x0 / 150) * 150 - 150; cx < x1 + 150; cx += 150) {
      if (hash(cx * 0.37 + 3) < 0.35 || (cx + 140 > M[0] - 30 && cx < M[1] + 30)) continue;
      let px = cx + 20 + hash(cx * 1.7) * 100, py = g + 13 + hash(cx * 2.9) * 16;
      c.moveTo(px, py);
      for (let k = 0; k < 5; k++) {
        px += (hash(cx + k * 3.1) - 0.5) * 22; py += 8 + hash(cx * 0.3 + k) * 12; c.lineTo(px, py);
        if (k === 1) { c.lineTo(px + 14 + hash(cx + 9) * 10, py + 10); c.moveTo(px, py); }
      }
      if (hash(cx * 4.1) > 0.5) { const sx = cx + hash(cx * 5.3) * 120; c.moveTo(sx - 10, g + 6); c.lineTo(sx - 3, g + 4.5); c.lineTo(sx + 4, g + 6.5); c.lineTo(sx + 11, g + 5); }
    }
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = `rgba(255,80,20,${(0.26 + 0.08 * Math.sin(t * 1.4) + 0.12 * n).toFixed(3)})`; c.lineWidth = 6; c.stroke();
    c.restore();
    c.lineJoin = 'round'; c.strokeStyle = '#ff8a2a'; c.lineWidth = 1.6; c.stroke();
    c.lineJoin = 'miter'; c.lineCap = 'butt';
  },
  front(c, L, camX) {   // ash drifting down (blown towards the fort) and embers floating up; more while it erupts
    const t = G.t, e = vlErupt(), span = VW + 60, vh = VY1 - VY0 + 30;
    const na = Math.round((IS_TOUCH ? 35 : 70) * (1 + 0.8 * e));
    c.fillStyle = '#b8aca8';
    for (let i = 0; i < na; i++) {
      const d = 0.3 + hash(i + 31) * 0.7;
      const x = camX + ((((hash(i) * span - t * (14 + 30 * d) + Math.sin(t * 0.9 + i) * 14 * d - camX * (0.3 + 0.7 * d)) % span) + span) % span) - 30;
      const y = VY0 + ((hash(i + 8) * vh + t * (16 + 30 * d)) % vh) - 15;
      c.globalAlpha = 0.22 + 0.4 * d;
      c.fillRect(x, y, 1.2 + 2.6 * d, 1 + 1.3 * d);
    }
    c.globalAlpha = 1;
    const ne = Math.round((IS_TOUCH ? 16 : 32) * (1 + e));
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < ne; i++) {
      const d = 0.3 + hash(i + 51) * 0.7;
      const x = camX + ((((hash(i + 50) * span + Math.sin(t * 1.3 + i) * 20 * d - t * 10 - camX * (0.3 + 0.7 * d)) % span) + span) % span) - 30;
      const y = VY0 + vh - ((hash(i + 60) * vh + t * (28 + 50 * d)) % vh) - 15;
      const a = (0.55 + 0.45 * Math.sin(t * (4 + hash(i + 70) * 6) + i)) * clamp((y - VY0) / (vh * 0.45), 0, 1);
      if (a < 0.05) continue;
      c.globalAlpha = a;
      circle(c, x, y, 2.6 + 4 * d, 'rgba(255,90,20,0.3)');
      circle(c, x, y, 0.8 + 1.3 * d, '#ffc04a');
    }
    c.restore();
  },
};
