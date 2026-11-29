'use strict';
// The fort's pictures, all drawn in code: the keep, the generator (the fort's heart), walls, towers,
// fixed weapons, traps, build signs, a digging zombie's dirt mound and the Wall Breaker's wrecking ball.
// Everything stands on GROUND. t = time (G.t). night = 0 (day) .. 1 (night): lamps and windows light up at night.
// Uses rr fillRR circle poly text shade hash clamp (js/util.js), glow (js/levels.js), drawDrum drawTank (js/barrels.js).

const FORT_ICON = Object.create(null), FORT_ICON_URL = Object.create(null);   // shop pictures: id -> canvas / PNG

// Rows of stone blocks inside a rectangle (every other row shifted half a block).
function faStones(c, x0, y0, w, h, bw, bh, col, seed) {
  c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip();
  c.fillStyle = shade(col, -0.38); c.fillRect(x0, y0, w, h);
  for (let r = 0, y = y0 + h; y > y0 - bh; r++, y -= bh) {
    for (let bx = x0 - (r % 2) * bw / 2; bx < x0 + w; bx += bw) {
      c.fillStyle = shade(col, (hash(seed + r * 17.3 + bx * 0.71) - 0.5) * 0.22);
      c.fillRect(bx + 1, y - bh + 1, bw - 2, bh - 2);
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(bx + 1, y - bh + 1, bw - 2, 2);
    }
  }
  c.restore();
}
function faWheel(c, x, y, r, rim, spoke) {
  circle(c, x, y, r, rim); circle(c, x, y, r - 3, spoke === rim ? '#2a2a2e' : '#6a4a2a');
  c.strokeStyle = spoke; c.lineWidth = 2.4; c.beginPath();
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * (r - 2), y + Math.sin(a) * (r - 2)); }
  c.stroke(); circle(c, x, y, r * 0.28, rim);
}
function faHammer(c, x, y, s) {
  c.save(); c.translate(x, y); c.rotate(-0.7); c.scale(s, s);
  fillRR(c, -1.8, -4, 3.6, 16, 1.5, '#b07a42');
  fillRR(c, -7, -8, 14, 6, 1.5, '#c8ccd4'); c.fillStyle = '#8a909a'; c.fillRect(-7, -4, 14, 2);
  c.restore();
}

// ---- The keep: the stone fort building behind everything ---------------------------------
function drawKeep(c, x, night) {
  const g = GROUND, stone = '#938c7c', t = G.t;
  for (const [x0, w, h] of [[x - 190, 72, 214], [x + 118, 72, 214], [x - 120, 240, 170]]) {
    faStones(c, x0, g - h, w, h, 24, 13, stone, x0);
    const n = Math.max(3, Math.round(w / 22));
    for (let i = 0; i < n; i++) { const mw = w / (n * 2 - 1); faStones(c, x0 + i * mw * 2, g - h - 13, mw, 13, mw, 13, stone, x0 + i); }
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x0 + w - 12, g - h - 13, 12, h + 13);
  }
  // Windows: arrow slits in the towers, two arched windows in the hall. They glow warm at night.
  const wins = [];
  for (const tx of [x - 154, x + 154]) wins.push([tx - 3, g - 176, 7, 24, 3], [tx - 3, g - 112, 7, 24, 3]);
  wins.push([x - 92, g - 136, 20, 30, 10], [x + 72, g - 136, 20, 30, 10]);
  for (const [wx, wy, ww, wh, r] of wins) {
    fillRR(c, wx - 2, wy - 2, ww + 4, wh + 4, r + 2, '#5f5a4e'); fillRR(c, wx, wy, ww, wh, r, '#231e28');
    if (night > 0.02) {
      c.globalAlpha = night; fillRR(c, wx, wy, ww, wh, r, hash(wx) < 0.8 ? '#ffcf6a' : '#ffb04a'); c.globalAlpha = 1;
      c.save(); c.globalCompositeOperation = 'lighter'; glow(c, wx + ww / 2, wy + wh / 2, 34, '255,190,90', 0.35 * night); c.restore();
    }
  }
  // The gate: an arched wooden door with iron bands.
  const gate = (pad, col) => { c.fillStyle = col; c.beginPath(); c.moveTo(x - 38 - pad, g); c.lineTo(x - 38 - pad, g - 66); c.arc(x, g - 66, 38 + pad, Math.PI, 0); c.lineTo(x + 38 + pad, g); c.fill(); };
  gate(7, '#6c6658'); gate(0, '#7a4e2a');
  c.fillStyle = '#5e3a1e'; for (let i = -28; i <= 28; i += 14) c.fillRect(x + i - 1, g - 100, 2, 100);
  for (const by of [g - 76, g - 30]) { c.fillStyle = '#3a3530'; c.fillRect(x - 38, by, 76, 7); for (let i = -30; i <= 30; i += 15) circle(c, x + i, by + 3.5, 2, '#8a8478'); }
  circle(c, x + 18, g - 50, 3.5, '#3a3530');
  // Torches either side of the gate, and the flag on top.
  for (const s of [-1, 1]) {
    c.fillStyle = '#3a3530'; c.fillRect(x + s * 58 - 2, g - 100, 4, 16);
    const f = 0.8 + 0.2 * Math.sin(t * 13 + s * 2);
    c.save(); c.globalCompositeOperation = 'lighter';
    circle(c, x + s * 58, g - 106, 5 * f, '#ff8a2e'); circle(c, x + s * 58, g - 107, 2.6 * f, '#fff0a0');
    glow(c, x + s * 58, g - 104, 60, '255,150,60', 0.15 + 0.35 * night);
    c.restore();
  }
  c.fillStyle = '#4a4440'; c.fillRect(x - 2, g - 262, 4, 92); circle(c, x, g - 263, 3.5, '#ffd23f');
  c.fillStyle = '#d8402f'; c.beginPath(); c.moveTo(x + 2, g - 258);
  for (let i = 0; i <= 10; i++) c.lineTo(x + 2 + i * 5, g - 258 + Math.sin(t * 5 - i * 0.6) * 3 * (i / 10));
  for (let i = 10; i >= 0; i--) c.lineTo(x + 2 + i * 5, g - 230 + Math.sin(t * 5 - i * 0.6) * 3 * (i / 10));
  c.fill();
  c.fillStyle = '#ffd23f'; c.beginPath();
  for (let i = 0; i <= 10; i++) c.lineTo(x + 2 + i * 5, g - 246 + Math.sin(t * 5 - i * 0.6) * 3 * (i / 10));
  for (let i = 10; i >= 0; i--) c.lineTo(x + 2 + i * 5, g - 241 + Math.sin(t * 5 - i * 0.6) * 3 * (i / 10));
  c.fill();
}

// ---- The generator: the fort's heart. If the zombies wreck it, the lights go out (game over). ----
function drawGenerator(c, x, hpK, t, night, hurt) {
  const g = GROUND, flick = hpK < 0.25 && hash(Math.floor(t * 13)) < 0.4, mx = x + 30, top = g - 170;
  // The floodlight mast (behind the generator), with a lamp facing each way.
  c.fillStyle = '#4a4e58'; c.fillRect(mx - 3, top, 6, g - 60 - top);
  c.strokeStyle = '#3a3e48'; c.lineWidth = 1.5; c.beginPath();
  for (let y = top + 8; y < g - 70; y += 16) { c.moveTo(mx - 3, y); c.lineTo(mx + 3, y + 8); c.moveTo(mx + 3, y); c.lineTo(mx - 3, y + 8); }
  c.stroke();
  fillRR(c, mx - 34, top - 2, 68, 6, 2, '#4a4e58');
  for (const d of [-1, 1]) {
    const lx = mx + d * 30;
    c.save(); c.translate(lx, top - 2); c.scale(d, 1);
    fillRR(c, -8, -9, 18, 15, 3, '#5a5e68'); fillRR(c, 7, -10, 5, 17, 2, '#3a3e48');
    fillRR(c, 9, -8, 3, 13, 1.5, night > 0.02 && !flick ? '#fff6d0' : '#c8ccd4');
    c.restore();
  }
  if (night > 0.02 && !flick) {   // light cones out over the walls
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const d of [-1, 1]) {
      const lx = mx + d * 41, ly = top - 2, gr = c.createLinearGradient(lx, ly, lx + d * 560, ly + 120);
      gr.addColorStop(0, `rgba(255,244,200,${0.3 * night})`); gr.addColorStop(1, 'rgba(255,244,200,0)');
      c.fillStyle = gr; c.beginPath(); c.moveTo(lx, ly - 6); c.lineTo(lx + d * 600, g - 190); c.lineTo(lx + d * 600, g); c.lineTo(lx + d * 320, g); c.lineTo(lx, ly + 6); c.fill();
      glow(c, lx, ly, 30, '255,244,200', 0.8 * night);
    }
    c.restore();
  }
  // Cables snaking off to the walls.
  c.strokeStyle = '#1a1a1e'; c.lineWidth = 3; c.beginPath();
  c.moveTo(x - 50, g - 14); c.bezierCurveTo(x - 80, g - 2, x - 110, g + 2, x - 170, g - 1);
  c.moveTo(x + 50, g - 14); c.bezierCurveTo(x + 80, g, x + 120, g + 3, x + 170, g - 1); c.stroke();
  // Exhaust smoke (thicker and darker when it's hurt).
  const hurtSmoke = hpK < 0.5;
  for (let i = 0; i < 4; i++) {
    const ph = (t * (hurtSmoke ? 0.9 : 0.6) + i / 4) % 1;
    circle(c, x + 38 + ph * 14, g - 90 - ph * 46, (hurtSmoke ? 6 : 4) + ph * (hurtSmoke ? 12 : 8), hurtSmoke ? `rgba(50,46,54,${(1 - ph) * 0.55})` : `rgba(120,120,130,${(1 - ph) * 0.3})`);
  }
  c.fillStyle = '#2a2a30'; c.fillRect(x + 32, g - 88, 10, 24); c.fillRect(x + 30, g - 90, 14, 4);
  // The body: skids, a yellow housing, a vent grille, the control panel and a red fuel tank.
  fillRR(c, x - 64, g - 9, 128, 9, 4, '#33343a');
  fillRR(c, x - 58, g - 68, 116, 60, 7, '#e8ae28');
  c.fillStyle = '#c48a16'; c.fillRect(x - 58, g - 22, 116, 14);
  fillRR(c, x - 60, g - 72, 120, 10, 4, '#f6c84a');
  for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#1a1a1e' : '#ffd23f'; poly(c, [x - 54 + i * 9, g - 72, x - 48 + i * 9, g - 72, x - 51 + i * 9, g - 62, x - 57 + i * 9, g - 62]); }
  fillRR(c, x + 6, g - 58, 44, 32, 4, '#2a2a30');
  c.fillStyle = '#4a4a52'; for (let i = 0; i < 6; i++) c.fillRect(x + 10 + i * 7, g - 55, 3, 26);
  fillRR(c, x - 50, g - 58, 46, 32, 4, '#30343c');
  const lights = flick ? [] : [[x - 42, '#7CFC4A', 2.2], [x - 33, '#ffd23f', 3.1], [x - 24, hpK < 0.5 ? '#ff4a3a' : '#5ab0ff', 5.3]];
  for (const [lx, col, sp] of lights) { const on = Math.sin(t * sp + lx) > -0.3; circle(c, lx, g - 50, 3, on ? col : '#1a1a1e'); if (on) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, lx, g - 50, 9, '255,255,220', 0.4); c.restore(); } }
  circle(c, x - 24, g - 36, 7, '#e8e8e0'); circle(c, x - 24, g - 36, 5.5, '#f8f8f0');   // a gauge: the needle shows its health
  const na = Math.PI * (0.85 + 1.3 * (1 - clamp(hpK, 0, 1)));
  c.strokeStyle = '#d8402f'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 24, g - 36); c.lineTo(x - 24 - Math.cos(na) * 5, g - 36 - Math.sin(na) * 5); c.stroke();
  c.fillStyle = '#7CFC4A'; c.fillRect(x - 46, g - 33, 12, 3);
  fillRR(c, x - 82, g - 50, 24, 42, 5, '#c8372b'); fillRR(c, x - 82, g - 50, 24, 8, 4, '#e24a3a');
  c.fillStyle = '#ffd23f'; c.fillRect(x - 82, g - 32, 24, 5); fillRR(c, x - 76, g - 56, 8, 7, 2, '#3a3530');
  if (hpK < 0.6) {   // dents and scorch marks
    c.fillStyle = 'rgba(40,30,20,.45)'; c.beginPath(); c.ellipse(x + 30, g - 18, 10, 5, 0.4, 0, Math.PI * 2); c.fill();
    if (hpK < 0.35) { c.beginPath(); c.ellipse(x - 12, g - 64, 12, 4, 0, 0, Math.PI * 2); c.fill(); }
  }
  if (hpK < 0.5 && hash(Math.floor(t * 18)) < 0.55) {   // sparks
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#ffe08a'; c.lineWidth = 1.6; c.beginPath();
    const sx = x - 4 + hash(Math.floor(t * 18) * 1.7) * 30, sy = g - 64;
    for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (hash(k + Math.floor(t * 18)) - 0.5) * 2.4; c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * 12, sy + Math.sin(a) * 12); }
    c.stroke(); glow(c, sx, sy, 16, '255,220,120', 0.6); c.restore();
  }
  if (hurt > 0) { c.globalAlpha = Math.min(0.75, hurt); fillRR(c, x - 84, g - 74, 148, 74, 8, hurt > 0.55 ? '#ffffff' : '#ff4a3a'); c.globalAlpha = 1; }
}

// ---- Walls ------------------------------------------------------------------------------
// kind wood / stone / steel, centered at x, w wide and h tall. side -1 = a left wall (its outside faces left).
// Damage takes bites out of the outside face, adds cracks and holes; the top stays flat (players stand on it).
function faPath(c, x, w, h, hpK, side) {
  const g = GROUND, top = g - h, o = side < 0 ? -1 : 1, outX = x + o * w / 2, inX = x - o * w / 2;
  const nb = hpK < 0.25 ? 3 : hpK < 0.5 ? 2 : hpK < 0.8 ? 1 : 0, slots = [1, 2, 0].slice(0, nb).sort();
  c.beginPath(); c.moveTo(inX, g); c.lineTo(inX, top); c.lineTo(outX, top);
  for (const i of slots) {
    const by = top + h * (0.22 + i * 0.27) + (hash(i + x) - 0.5) * h * 0.08, bh = 12 + hash(i * 3 + x) * 12, dep = 5 + hash(i * 7 + x) * w * 0.28;
    c.lineTo(outX, by - bh / 2); c.lineTo(outX - o * dep, by - bh / 5); c.lineTo(outX - o * dep * 0.7, by + bh / 4); c.lineTo(outX, by + bh / 2);
  }
  c.lineTo(outX, g); c.closePath();
}
function drawWall(c, x, kind, w, h, hpK, side, t, flash) {
  const g = GROUND, x0 = x - w / 2, top = g - h, dmg = 1 - clamp(hpK, 0, 1), o = side < 0 ? -1 : 1, outX = x + o * w / 2;
  c.save();
  c.translate(x, g); c.rotate(-o * dmg * dmg * 0.035); c.translate(-x, -g);   // it leans in a little as it gets smashed
  c.save(); faPath(c, x, w, h, hpK, side); c.clip();
  if (kind === 'stone') {
    faStones(c, x0, top, w, h, 22, 12, '#a39e92', x);
  } else if (kind === 'steel') {
    c.fillStyle = '#7d8794'; c.fillRect(x0, top, w, h);
    const pw = w / 2;
    for (let i = 0; i < 2; i++) {
      const px = x0 + i * pw;
      c.fillStyle = i ? '#717b88' : '#8a94a0'; c.fillRect(px + 1, top, pw - 2, h);
      for (let y = top + 8; y < g - 16; y += 16) { circle(c, px + 4, y, 1.8, '#4e5660'); circle(c, px + pw - 4, y, 1.8, '#4e5660'); circle(c, px + 3.5, y - 0.6, 0.7, '#c8d0da'); }
    }
    c.fillStyle = 'rgba(255,255,255,.14)'; poly(c, [x0, top + h * 0.2, x0 + w, top, x0 + w, top + 14, x0, top + h * 0.2 + 14]);
    c.fillStyle = '#ffd23f'; c.fillRect(x0, g - 16, w, 16);
    c.fillStyle = '#1a1a1e'; for (let i = -2; i < w / 8 + 2; i++) poly(c, [x0 + i * 10, g, x0 + i * 10 + 5, g, x0 + i * 10 + 14, g - 16, x0 + i * 10 + 9, g - 16]);
    fillRR(c, x0 - 1, top, w + 2, 6, 2, '#4e5660');
    for (let i = 0; i < Math.round(dmg * 5); i++) {   // dents
      const dx = x0 + 6 + hash(i * 4.1 + x) * (w - 12), dy = top + 14 + hash(i * 2.3 + x) * (h - 40);
      c.fillStyle = 'rgba(30,34,40,.45)'; c.beginPath(); c.ellipse(dx, dy, 5, 4, 0, 0, Math.PI * 2); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1; c.beginPath(); c.arc(dx, dy, 4.5, Math.PI * 1.1, Math.PI * 1.7); c.stroke();
    }
  } else {   // wood: a palisade of logs with rope bands
    c.fillStyle = '#4a2e18'; c.fillRect(x0, top, w, h);
    const lw = w / Math.max(2, Math.round(w / 13));
    for (let i = 0, lx = x0; lx < x0 + w - 1; i++, lx += lw) {
      const col = shade('#9a6a3c', (hash(i * 2.7 + x) - 0.5) * 0.3);
      fillRR(c, lx + 0.6, top, lw - 1.2, h, 4, col);
      c.fillStyle = 'rgba(255,255,255,.13)'; c.fillRect(lx + 2.5, top + 2, 2.2, h - 4);
      c.fillStyle = 'rgba(60,30,10,.35)'; for (let k = 0; k < 3; k++) { const ky = top + 10 + hash(i * 9 + k) * (h - 20); c.beginPath(); c.ellipse(lx + lw / 2, ky, 2.2, 3.4, 0, 0, Math.PI * 2); c.fill(); }
      if (hash(i * 5.3 + x) < dmg * 0.9) {   // a smashed log: a dark splintered hole
        const hy = top + 10 + hash(i * 3.1 + x) * (h * 0.6);
        poly(c, [lx + 1, hy, lx + lw * 0.6, hy - 6, lx + lw - 1, hy + 2, lx + lw - 1, hy + 18, lx + lw * 0.3, hy + 22, lx + 1, hy + 14], '#2a1a10');
      }
    }
    for (const by of [top + h * 0.24, top + h * 0.72]) {
      c.fillStyle = '#c8a868'; c.fillRect(x0, by, w, 6);
      c.strokeStyle = '#8a6a38'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < w; i += 4) { c.moveTo(x0 + i, by + 6); c.lineTo(x0 + i + 3, by); } c.stroke();
    }
    fillRR(c, x0 - 1, top, w + 2, 6, 2, '#6a4022');
  }
  if (kind !== 'wood' && dmg > 0.15) {   // cracks running from the bites
    c.strokeStyle = 'rgba(30,26,24,.7)'; c.lineWidth = 1.3; c.beginPath();
    for (let i = 0; i < Math.ceil(dmg * 4); i++) {
      let cx = outX - o * 2, cy = top + h * (0.2 + 0.25 * i) + hash(i + x) * 10;
      c.moveTo(cx, cy);
      for (let k = 0; k < 4; k++) { cx -= o * (3 + hash(i * 5 + k) * 6); cy += (hash(i * 3 + k + x) - 0.4) * 12; c.lineTo(cx, cy); }
    }
    c.stroke();
  }
  if (flash > 0) { c.fillStyle = `rgba(255,255,255,${Math.min(0.85, flash)})`; c.fillRect(x0 - 2, top - 2, w + 4, h + 4); }
  c.restore();
  faPath(c, x, w, h, hpK, side); c.strokeStyle = 'rgba(0,0,0,.42)'; c.lineWidth = 2; c.stroke();
  // Things on the outside face: sharpened stakes (wood), a parapet (stone), spikes (steel).
  if (kind === 'wood') {
    const lw = w / Math.max(2, Math.round(w / 13)), n = Math.round(w / lw);
    for (let i = 0; i < n; i++) {   // the outer logs stick up in sharp points
      if ((o < 0 ? i : n - 1 - i) > Math.max(0, Math.floor(n * 0.4) - 1)) continue;
      const lx = x0 + i * lw;
      poly(c, [lx + 0.6, top + 1, lx + lw / 2, top - 10, lx + lw - 0.6, top + 1], shade('#9a6a3c', (hash(i * 2.7 + x) - 0.5) * 0.3));
      poly(c, [lx + lw / 2, top - 10, lx + lw - 0.6, top + 1, lx + lw / 2, top + 1], 'rgba(0,0,0,.18)');
    }
    for (let i = 0; i < 3; i++) {
      const sy = top + h * (0.35 + i * 0.22);
      c.save(); c.translate(outX, sy); c.rotate(o > 0 ? -0.45 : Math.PI + 0.45);
      fillRR(c, -4, -2.5, 20, 5, 2, '#8a5a32'); poly(c, [15, -2.5, 23, 0, 15, 2.5], '#d8c09a');
      c.restore();
    }
  } else if (kind === 'stone') {
    const n = Math.max(2, Math.round(w / 16)), mw = w / (n * 2 - 1);
    for (let i = 0; i < n; i++) {
      const mx = x0 + i * mw * 2;
      faStones(c, mx, top - 10, mw, 10, mw, 10, '#a39e92', x + i);
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.5; c.strokeRect(mx, top - 10, mw, 10);
    }
  } else if (kind === 'steel') {
    for (let i = 0; i < 4; i++) {
      const sy = top + 14 + i * (h - 34) / 3;
      poly(c, [outX, sy - 5, outX + o * 17, sy, outX, sy + 5], '#c8d0da'); poly(c, [outX, sy, outX + o * 17, sy, outX, sy + 5], '#8a94a0');
    }
  }
  c.restore();
}
// The low pile left when a wall is smashed.
function drawRubble(c, x, kind, w) {
  const g = GROUND;
  c.fillStyle = 'rgba(20,14,10,.35)'; c.beginPath(); c.ellipse(x, g, w * 0.75, 6, 0, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < 11; i++) {
    const px = x + (hash(i * 2.1 + x) - 0.5) * w * 1.3, s = 5 + hash(i * 3.7 + x) * 9, py = g - s * 0.5 - (1 - Math.abs(px - x) / w) * 10 * hash(i + 9);
    c.save(); c.translate(px, py); c.rotate((hash(i * 5.9 + x) - 0.5) * 2.4);
    if (kind === 'wood') { fillRR(c, -s, -3, s * 2, 6, 3, shade('#9a6a3c', (hash(i) - 0.5) * 0.3)); poly(c, [s, -3, s + 5, 0, s, 3], '#d8c09a'); }
    else if (kind === 'steel') { fillRR(c, -s, -2.5, s * 2, 5, 1, i % 3 ? '#8a94a0' : '#ffd23f'); circle(c, -s + 3, 0, 1.2, '#4e5660'); }
    else poly(c, [-s, s * 0.4, -s * 0.6, -s * 0.6, s * 0.3, -s * 0.7, s, -s * 0.1, s * 0.7, s * 0.5], shade('#a39e92', (hash(i) - 0.5) * 0.3));
    c.restore();
  }
}
// An empty wall spot: survey stakes and a dashed outline.
function drawWallPad(c, x, w) {
  const g = GROUND;
  c.save(); c.setLineDash([6, 5]); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2;
  c.strokeRect(x - w / 2, g - 34, w, 34); c.restore();
  for (const s of [-1, 1]) {
    c.fillStyle = '#b08a5a'; c.fillRect(x + s * w / 2 - 1.5, g - 44, 3, 44);
    poly(c, [x + s * w / 2 + 1.5, g - 44, x + s * w / 2 + 11, g - 40, x + s * w / 2 + 1.5, g - 36], '#ff8a2e');
  }
}

// ---- Towers and the fixed weapons on them -----------------------------------------------------
function drawTower(c, x, top, w) {
  const g = GROUND, wood = '#8a5a32', dk = '#5e3a1e', a = x - w / 2, b = x + w / 2;
  for (const s of [-1, 1]) poly(c, [x + s * (w / 2 - 12), top + 8, x + s * (w / 2 - 4), top + 8, x + s * (w / 2 + 6), g, x + s * (w / 2 - 4), g], wood);
  c.strokeStyle = dk; c.lineWidth = 4; c.beginPath();
  const mid = (top + g) / 2;
  c.moveTo(a + 6, top + 14); c.lineTo(b + 1, mid); c.moveTo(b - 6, top + 14); c.lineTo(a - 1, mid);
  c.moveTo(a + 1, mid); c.lineTo(b + 4, g - 8); c.moveTo(b - 1, mid); c.lineTo(a - 4, g - 8);
  c.stroke();
  c.fillStyle = dk; c.fillRect(a - 1, mid - 3, w + 2, 6);
  c.fillStyle = '#6a4022'; c.fillRect(x - 11, top + 8, 3.5, g - top - 8); c.fillRect(x + 7.5, top + 8, 3.5, g - top - 8);   // the ladder
  for (let y = top + 18; y < g - 4; y += 13) c.fillRect(x - 9, y, 18, 3);
  fillRR(c, a - 5, top, w + 10, 11, 3, '#a8784a');
  c.fillStyle = '#7a4e2a'; for (let i = a + 8; i < b; i += 13) c.fillRect(i, top + 1, 1.5, 9);
  c.fillStyle = dk; c.fillRect(a - 2, top + 9, w + 4, 4);
}
// kind mg / xbow / gl40 / minigun / cannon / missile / flame, standing on a platform at (x, y). The barrel turns round a pivot
// 26 px above y. aim: 0 = pointing right, PI = pointing left. recoil 0..1. level 2+ = auto-fire sensor, level 3 = gold trim,
// bigger barrel. Muzzles (MUZZLE in js/fort.js): mg 62, xbow 50, gl40 41, minigun 58, cannon 38, missile 40, flame 45.
// The Gunner's Nest (v0.11): sandbags on the tower's platform (y = the top), where you fire your own gun. Level 2: a higher,
// thicker wall of sandbags with a steel plate; level 3: a scope on a stand and an ammo box. The front wall is drawn over
// the player's legs (cover).
function drawNest(c, x, y, level, t) {
  const bag = (bx, by, w, col) => { fillRR(c, bx - w / 2, by - 7, w, 8, 4, col); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(bx - w / 2 + 3, by - 2, w - 6, 1.5); };
  const rows = level >= 2 ? 3 : 2, tan = ['#c8b07a', '#b8a06a', '#d2ba84'];
  for (let r = 0; r < rows; r++) for (let i = 0; i < 2 - (r === rows - 1 ? 1 : 0) + 1; i++) bag(x + 22 + i * 11 - r * 3 + (r % 2) * 5, y - r * 7, 16, tan[(i + r) % 3]);   // the front wall (towards the zombies)
  for (let i = 0; i < 2; i++) bag(x - 28 + i * 10, y, 14, tan[i % 3]);   // a few at the back
  if (level >= 2) { fillRR(c, x + 30, y - rows * 7 - 10, 7, 12, 2, '#5a6270'); c.fillStyle = '#8a94a2'; c.fillRect(x + 31, y - rows * 7 - 9, 2, 10); }   // a steel plate
  if (level >= 3) {   // a scope on a stand, and an ammo box
    c.strokeStyle = '#3a3f48'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + 14, y - rows * 7); c.lineTo(x + 14, y - rows * 7 - 14); c.stroke();
    fillRR(c, x + 6, y - rows * 7 - 20, 18, 6, 3, '#2a2e36'); circle(c, x + 24, y - rows * 7 - 17, 2.6, '#7fd4ff');
    fillRR(c, x - 24, y - 16, 14, 9, 2, '#4e5a38'); c.fillStyle = '#ffd23f'; c.fillRect(x - 21, y - 13, 8, 2);
  }
  // a little flag so you can spot it from afar
  c.fillStyle = '#6a4a2a'; c.fillRect(x - 33, y - 34, 2, 34);
  poly(c, [x - 31, y - 34, x - 17, y - 30 + Math.sin(t * 4 + x) * 1.5, x - 31, y - 26], '#9fe8ff');
}
function drawTurret(c, x, y, kind, level, aim, recoil, manned, t) {
  if (kind === 'nest') { drawNest(c, x, y, level, t); return; }
  const py = y - 26, left = Math.cos(aim) < 0, gold = level >= 3, trim = gold ? '#ffd23f' : null;
  if (kind === 'mg' || kind === 'gl40' || kind === 'minigun') {   // tripod (the minigun's is heavier, with a post)
    const heavy = kind === 'minigun';
    c.strokeStyle = '#2e3238'; c.lineWidth = heavy ? 5 : 4; c.lineCap = 'round'; c.beginPath();
    c.moveTo(x, py + 4); c.lineTo(x - 20, y - 1); c.moveTo(x, py + 4); c.lineTo(x + 20, y - 1); c.moveTo(x, py + 4); c.lineTo(x - 3, y - 1); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#3a3f47'; c.fillRect(x - (heavy ? 4.5 : 3), py, heavy ? 9 : 6, heavy ? 14 : 10);
    if (heavy) fillRR(c, x - 8, py + 10, 16, 5, 2, '#4a5058');
  } else if (kind === 'xbow') {   // a wooden trestle with iron bands, and the crank wheel
    poly(c, [x - 18, y - 2, x - 6, py + 4, x + 6, py + 4, x + 18, y - 2], '#8a5a30');
    poly(c, [x - 10, y - 2, x - 3, py + 8, x + 3, py + 8, x + 10, y - 2], '#6a4220');
    c.fillStyle = '#3a3f47'; c.fillRect(x - 14, y - 12, 28, 3); c.fillRect(x - 5, py + 2, 10, 4);
  } else if (kind === 'missile') {   // a steel pedestal on a turntable, with a power cable
    fillRR(c, x - 16, y - 7, 32, 7, 2, '#3a3f47');
    fillRR(c, x - 7, py + 2, 14, y - py - 6, 3, '#4e5a38'); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x + 2, py + 2, 5, y - py - 6);
    c.fillStyle = '#3a3f47'; c.beginPath(); c.ellipse(x, py + 3, 12, 3.5, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#1a1a1e'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 6, y - 8); c.quadraticCurveTo(x - 20, y - 12, x - 22, y - 2); c.stroke();
    for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? '#1a1a1e' : '#ffd23f'; c.fillRect(x - 16 + i * 8, y - 7, 8, 2.5); }   // hazard stripes
  } else if (kind === 'cannon') {   // a wooden carriage (the near wheel is drawn after the barrel)
    poly(c, [x - 20, y - 2, x - 15, py + 4, x + 15, py + 4, x + 20, y - 2], '#7a4e2a');
    c.fillStyle = '#5e3a1e'; c.fillRect(x - 20, y - 6, 40, 4);
  } else {   // flame: a squat base and two fuel tanks
    for (const s of [-1, 1]) { fillRR(c, x + s * 15 - 6, y - 24, 12, 24, 5, '#c8372b'); c.fillStyle = '#ffd23f'; c.fillRect(x + s * 15 - 6, y - 14, 12, 3); fillRR(c, x + s * 15 - 2, y - 28, 4, 5, 1, '#3a3e48'); }
    fillRR(c, x - 9, py, 18, y - py, 4, '#5a5f68');
    c.strokeStyle = '#1a1a1e'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 15, y - 28); c.quadraticCurveTo(x - 10, py - 14, x, py - 4); c.stroke();
  }
  c.save(); c.translate(x, py); c.rotate(aim); if (left) c.scale(1, -1); c.translate(-clamp(recoil, 0, 1) * 6, 0);
  if (gold) c.scale(1.15, 1.15);
  if (kind === 'mg') {
    fillRR(c, -11, 5, 15, 12, 2, '#55653a'); c.fillStyle = '#d9a83a'; for (let i = 0; i < 4; i++) c.fillRect(-7 + i * 3.5, 1 + i * 0.3, 2.2, 5);   // ammo box and belt
    fillRR(c, -18, -7, 32, 13, 2, '#3a3f47'); c.fillStyle = '#4e545e'; c.fillRect(-16, -7, 28, 3);
    poly(c, [6, -25, 12, -23, 12, 13, 6, 16], '#5a6a3a'); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(7, -22, 2, 34);   // the shield plate
    fillRR(c, 12, -4.5, 36, 9, 3, '#4a5058'); for (let i = 0; i < 5; i++) circle(c, 17 + i * 6.5, 0, 1.6, '#23272c');
    c.fillStyle = '#2a2e34'; c.fillRect(47, -2.2, 12, 4.4); fillRR(c, 57, -3.6, 8, 7.2, 1.5, '#2a2e34');
    c.strokeStyle = '#2a2e34'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-18, -5); c.lineTo(manned ? -26 : -23, -9); c.moveTo(-18, 4); c.lineTo(manned ? -26 : -23, 7); c.stroke();
    if (trim) { c.fillStyle = trim; c.fillRect(-16, -1, 28, 2); c.fillRect(46, -4.6, 2, 9.2); }
  } else if (kind === 'minigun') {   // six barrels in a spinning cluster, an ammo box and a belt
    fillRR(c, -16, 5, 16, 13, 2, '#55653a'); c.fillStyle = '#3e4a2a'; c.fillRect(-16, 9, 16, 1.5);
    c.fillStyle = '#d9a83a'; for (let i = 0; i < 5; i++) c.fillRect(-3 + i * 2.2, 4 - i * 1.4, 2, 4);   // the belt going up into the gun
    fillRR(c, -20, -8, 30, 16, 3, '#3a3f47'); c.fillStyle = '#4e545e'; c.fillRect(-18, -8, 26, 3);   // motor housing
    circle(c, -6, 0, 3, '#23272c');
    c.strokeStyle = '#2a2e34'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-20, -6); c.lineTo(manned ? -28 : -25, -10); c.moveTo(-20, 5); c.lineTo(manned ? -28 : -25, 8); c.stroke();
    const spin = t * (recoil > 0.05 ? 45 : 2.5), bars = [];
    for (let k = 0; k < 6; k++) { const a = spin + k * Math.PI / 3; bars.push([Math.sin(a) * 4.6, Math.cos(a)]); }
    bars.sort((p, q) => p[1] - q[1]);
    for (const [by, d] of bars) fillRR(c, 9, by - 1.6, 46, 3.2, 1.4, d > 0 ? '#5a606a' : '#2e3238');
    for (const rx of [14, 33, 50]) fillRR(c, rx, -6.8, 4, 13.6, 1.5, '#3a3f47');   // clamps round the cluster
    fillRR(c, 53, -6.5, 5, 13, 2, trim || '#23272c');   // the muzzle ring
    if (recoil > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 58, 0, 10, '255,210,120', 0.35 * recoil); c.restore(); }   // hot barrels
    if (trim) { c.fillStyle = trim; c.fillRect(-18, -1, 26, 2); }
  } else if (kind === 'gl40') {   // a short fat barrel, a drum magazine underneath and a ladder sight on top
    fillRR(c, -17, -7, 24, 14, 3, '#3a3f47'); c.fillStyle = '#4e545e'; c.fillRect(-15, -7, 20, 3);
    fillRR(c, -14, 4, 19, 16, 6, '#4a5058'); c.fillStyle = '#3a3f47'; for (const ry of [8, 12, 16]) c.fillRect(-13, ry, 17, 1.6);   // the drum magazine
    fillRR(c, -8, 6, 7, 4, 1.5, '#23272c'); c.fillStyle = '#d9a83a'; c.fillRect(-7, 7, 2, 2); c.fillRect(-4, 7, 2, 2);   // a little window: grenades inside
    fillRR(c, 6, -6.5, 30, 13, 4, '#2e3238'); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(8, -5, 26, 2.5);   // the fat barrel
    fillRR(c, 34, -7.5, 7, 15, 2.5, trim || '#23272c'); c.fillStyle = '#0e0f11'; c.fillRect(39, -4.5, 2, 9);   // muzzle
    c.strokeStyle = '#2a2e34'; c.lineWidth = 1.4; c.strokeRect(10, -17, 6, 10.5);   // ladder sight
    c.beginPath(); for (const ly of [-14, -11]) { c.moveTo(10, ly); c.lineTo(16, ly); } c.stroke();
    c.strokeStyle = '#2a2e34'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-17, -5); c.lineTo(manned ? -25 : -22, -9); c.moveTo(-17, 4); c.lineTo(manned ? -25 : -22, 7); c.stroke();
    if (trim) { c.fillStyle = trim; c.fillRect(-15, -1, 20, 2); c.fillRect(20, -6.5, 2, 13); }
  } else if (kind === 'xbow') {   // a mounted ballista: a steel bow, a taut string and a giant bolt (gone, string forward, just after a shot)
    const shot = recoil > 0.3, nock = shot ? 14 : -12;
    fillRR(c, -22, -4, 60, 8, 2.5, '#8a5a30'); c.fillStyle = '#6a4220'; c.fillRect(-22, 1, 60, 3);   // the wooden rail
    c.fillStyle = '#3a3f47'; for (const bx of [-14, 4, 28]) c.fillRect(bx, -4.5, 3, 9);   // iron bands
    c.strokeStyle = trim || '#5a606a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();   // the bow
    c.moveTo(12, -28); c.quadraticCurveTo(22, -14, 20, 0); c.quadraticCurveTo(22, 14, 12, 28); c.stroke();
    c.lineWidth = 2; c.strokeStyle = '#2e3238'; c.beginPath(); c.moveTo(12, -28); c.quadraticCurveTo(22, -14, 20, 0); c.quadraticCurveTo(22, 14, 12, 28); c.stroke();
    c.lineCap = 'butt';
    c.strokeStyle = '#e8e0c8'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(12, -28); c.lineTo(nock, 0); c.lineTo(12, 28); c.stroke();   // the string
    if (!shot) {   // the bolt: steel head, wooden shaft, fletching
      c.fillStyle = '#c8a060'; c.fillRect(-12, -1.4, 52, 2.8);
      poly(c, [40, -4.5, 52, 0, 40, 4.5], '#b8bec8'); poly(c, [40, -4.5, 52, 0, 46, 0], '#e8ecf2');
      poly(c, [-12, -1.4, -4, -1.4, -10, -6], '#c83a2a'); poly(c, [-12, 1.4, -4, 1.4, -10, 6], '#c83a2a');
    }
    fillRR(c, -22, -6, 8, 12, 2, '#3a3f47');   // the crank box at the back
    c.strokeStyle = '#2a2e34'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-22, -4); c.lineTo(manned ? -30 : -27, -8); c.moveTo(-22, 4); c.lineTo(manned ? -30 : -27, 7); c.stroke();
  } else if (kind === 'missile') {   // a launcher box with four tubes (two rows) and the rockets' noses showing
    const loaded = recoil < 0.35;
    fillRR(c, -18, -15, 52, 30, 4, '#55603e'); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(-16, -15, 48, 3);
    for (const ty of [-13, 1]) { fillRR(c, -14, ty, 46, 12, 3, '#4a5436'); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(-14, ty + 8, 46, 4); }
    for (const ty of [-7, 7]) {
      fillRR(c, 31, ty - 6.5, 5, 13, 2, '#2e3422'); circle(c, 33.5, ty, 4.4, '#141614');   // tube mouths
      if (loaded) { poly(c, [34, ty - 4, 42, ty, 34, ty + 4], '#e8e4d8'); poly(c, [36.5, ty - 2.8, 42, ty, 36.5, ty + 2.8], '#d8402e'); }
    }
    c.fillStyle = '#1e221a'; for (let i = 0; i < 3; i++) c.fillRect(-17, -10 + i * 7, 3, 4);   // exhaust vents at the back
    fillRR(c, -4, -21, 12, 6, 2, '#3a3f47'); circle(c, 8, -18, 2, '#7affd8');   // a targeting sight
    c.fillStyle = '#ffd23f'; c.font = '900 7px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.save(); c.translate(2, 0.5); c.scale(left ? -1 : 1, 1); c.fillText('04', 0, 0); c.restore();   // a plain stencilled number (never mirrored)
    if (gold) { c.fillStyle = '#ffd23f'; c.fillRect(-18, -1, 52, 2); poly(c, [-18, -15, -26, -21, -18, -9], '#ffd23f'); poly(c, [-18, 15, -26, 21, -18, 9], '#ffd23f'); }   // gold trim and fins
    if (!loaded) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 38, 0, 16, '255,190,110', 0.5 * recoil); c.restore(); }
    c.strokeStyle = '#2a2e34'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-18, -3); c.lineTo(manned ? -26 : -23, -7); c.moveTo(-18, 6); c.lineTo(manned ? -26 : -23, 9); c.stroke();
  } else if (kind === 'cannon') {
    circle(c, -17, 0, 5, '#2a2a2e');
    poly(c, [-14, -10, 30, -7.5, 30, 7.5, -14, 10], '#2e2e34');
    fillRR(c, 28, -9.5, 9, 19, 3, '#3a3a42'); c.fillStyle = '#141416'; c.fillRect(35, -5.5, 2, 11);
    c.fillStyle = trim || '#46464e'; for (const bx of [-10, 4, 18]) c.fillRect(bx, -9 + bx * 0.03, 3, 18 - bx * 0.06);
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-12, -7, 40, 2.5);
    circle(c, -8, -9.5, 1.8, '#8a6a3a');
  } else {
    fillRR(c, -14, -7, 28, 14, 6, '#6a707a'); c.fillStyle = '#c8372b'; c.fillRect(-6, -7, 6, 14);
    fillRR(c, 12, -3.5, 30, 7, 3, '#4a4f58'); poly(c, [40, -5, 47, -3, 47, 3, 40, 5], trim || '#2e3238');
    const f = 0.75 + 0.25 * Math.sin(t * 23);
    c.save(); c.globalCompositeOperation = 'lighter';
    circle(c, 49, 0, 3.4 * f, 'rgba(90,170,255,.85)'); circle(c, 51, -0.5, 2.2 * f, '#ffd27a'); glow(c, 50, 0, 12, '255,170,80', 0.45);
    c.restore();
    if (trim) { c.fillStyle = trim; c.fillRect(-14, -1, 28, 2); }
  }
  if (level >= 2) {   // the auto-fire sensor: a little box with a blinking light
    fillRR(c, -6, -16, 13, 8, 2, '#22262c'); c.fillStyle = '#22262c'; c.fillRect(-4, -21, 1.5, 5);
    const on = Math.sin(t * 7) > 0;
    circle(c, 4, -12, 2.2, on ? '#7CFC4A' : '#ff4a3a');
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 4, -12, 7, on ? '124,252,74' : '255,74,58', 0.6); c.restore();
  }
  c.restore();
  if (kind === 'cannon') faWheel(c, x, y - 13, 13, '#3a2a1e', '#a8784a');
}

// ---- Traps on the ground ---------------------------------------------------------------------
// spike = a plank of steel spikes, slime = a sticky pink pit, mines = three landmines (mines[i] = still armed?),
// quick = quicksand (Desert Fort), fence = an electric fence (Military Base).
// v0.12: zombie bodies piling up on a spike strip as it wears out (full = 0..1; at 1 the spikes are covered and stop
// hurting). Up to 6 cartoon bodies lying across it, each one appearing as it fills; the same pile every time (hash).
function drawSpikeBodies(c, x, level, full) {
  if (!(full > 0.04)) return;
  const g = GROUND, w = level >= 2 ? 130 : 110, n = Math.min(6, Math.ceil(full * 6));
  const skins = ['#8fb36a', '#7fa35e', '#9cbf78', '#86a874'], shirts = ['#5a4a7a', '#7a3a3a', '#3a5a7a', '#6a6a3a', '#4a6a4a', '#7a5a3a'];
  for (let i = 0; i < n; i++) {
    const r = hash(i * 7.3 + x), bx = x - w / 2 + 14 + ((i * 0.61 + r * 0.3) % 1) * (w - 28), by = g - 12 - (i >= 3 ? 9 : 0) - r * 3;
    const dir = hash(i + x * 0.37) > 0.5 ? 1 : -1, tilt = (r - 0.5) * 0.35, skin = skins[i % skins.length];
    c.save(); c.translate(bx, by); c.rotate(tilt); c.scale(dir, 1);
    c.fillStyle = '#3e4a5a'; c.fillRect(-26, -3, 12, 6);                                   // legs
    c.fillStyle = shirts[(i + Math.floor(r * 5)) % shirts.length];
    c.beginPath(); c.ellipse(-4, 0, 13, 7, 0, 0, Math.PI * 2); c.fill();                   // body
    circle(c, 13, -2, 7, skin);                                                            // head
    c.fillStyle = '#2a1a1a'; c.fillRect(11, -5, 2.5, 2.5); c.fillRect(15, -5, 2.5, 2.5);     // x-ed out eyes
    c.strokeStyle = skin; c.lineWidth = 4; c.lineCap = 'round';                            // an arm sticking up
    c.beginPath(); c.moveTo(0, -4); c.lineTo(4 + r * 6, -15 - r * 4); c.stroke();
    c.restore();
  }
  if (full >= 1) { c.fillStyle = 'rgba(70,110,40,.55)'; c.beginPath(); c.ellipse(x, g - 4, w / 2, 5, 0, 0, Math.PI * 2); c.fill(); }   // green goo under them
}
function drawTrap(c, x, kind, level, mines, t) {
  const g = GROUND, big = level >= 2;
  if (kind === 'spike') {
    const w = big ? 130 : 110, n = big ? 15 : 11, sh = big ? 20 : 14, sw = w / n;
    for (let i = 0; i < n; i++) {
      const sx = x - w / 2 + i * sw, hh = sh * (0.85 + hash(i + x) * 0.3);
      poly(c, [sx + 1, g - 5, sx + sw / 2, g - 5 - hh, sx + sw - 1, g - 5], '#b8c0cc');
      poly(c, [sx + sw / 2, g - 5 - hh, sx + sw - 1, g - 5, sx + sw / 2, g - 5], '#7d8794');
    }
    fillRR(c, x - w / 2 - 4, g - 7, w + 8, 7, 2, '#7a4e2a'); c.fillStyle = '#5e3a1e'; c.fillRect(x - w / 2 - 4, g - 2, w + 8, 2);
  } else if (kind === 'slime') {
    const w = big ? 150 : 120;
    c.fillStyle = '#5a1f74'; c.beginPath(); c.ellipse(x, g, w / 2 + 4, 9, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8a2fae'; c.beginPath(); c.ellipse(x, g - 1, w / 2, 7, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#d65cf0'; c.beginPath(); c.ellipse(x, g - 2.5, w / 2 - 10, 4.5, 0, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < (big ? 9 : 7); i++) {
      const ph = (t * 0.7 + hash(i * 2.3 + x)) % 1, bx = x + (hash(i * 7.3 + x) - 0.5) * (w - 24);
      c.globalAlpha = ph < 0.85 ? 0.95 : (1 - ph) * 6;
      circle(c, bx, g - 3 - ph * 6, 2 + ph * 4.5, '#ff9af2'); circle(c, bx - 1 - ph, g - 4 - ph * 7.5, 0.8 + ph, '#ffffff');
    }
    c.globalAlpha = 0.6; c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x - w * 0.18, g - 4, w * 0.12, 1.2, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = '#e070f0'; c.lineWidth = 2; c.beginPath();   // goo dripping over the rim
    for (const s of [-1, 1]) { c.moveTo(x + s * (w / 2 - 2), g - 3); c.quadraticCurveTo(x + s * (w / 2 + 6), g - 2, x + s * (w / 2 + 5), g + 2); }
    c.stroke();
  } else if (kind === 'mines') {
    for (let i = 0; i < 3; i++) {
      const mx = x + (i - 1) * 50;
      if (mines && mines[i] === false) {   // a scorched crater where one went off
        c.fillStyle = '#2a2420'; c.beginPath(); c.ellipse(mx, g, 16, 4, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#5a5048'; for (let k = 0; k < 4; k++) circle(c, mx + (hash(k + mx) - 0.5) * 26, g - 1, 1.6);
        continue;
      }
      c.fillStyle = '#3a4026'; c.beginPath(); c.ellipse(mx, g - 1, 16, 9, 0, Math.PI, 0); c.fill();
      fillRR(c, mx - 17, g - 4, 34, 5, 2, '#2e3220');
      fillRR(c, mx - 7, g - 13, 14, 5, 1.5, '#6a7040'); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(mx - 11, g - 8, 7, 1.6);
      const on = Math.sin(t * 6 + i * 2) > 0.2;
      circle(c, mx + 9, g - 7, 2.2, on ? '#ff3a2a' : '#5a1a14');
      if (on) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, mx + 9, g - 7, 10, '255,60,40', 0.7); c.restore(); }
    }
    if (big) {   // a little warning sign
      c.fillStyle = '#6a4022'; c.fillRect(x + 78, g - 30, 2.5, 30);
      poly(c, [x + 79, g - 44, x + 90, g - 26, x + 68, g - 26], '#ffd23f');
      text(c, '!', x + 79, g - 31, { size: 10, color: '#1a1a1e' });
    }
  } else if (kind === 'quick') {   // QUICKSAND (Desert Fort only): a swirling pit of wet sand that pulls zombies down
    const w = big ? 150 : 120, hw = w / 2;
    c.fillStyle = '#c08648'; c.beginPath(); c.ellipse(x, g, hw + 8, 10, 0, 0, Math.PI * 2); c.fill();   // a dry, raised rim
    c.fillStyle = '#8a5c2c'; c.beginPath(); c.ellipse(x, g + 0.5, hw, 7.5, 0, 0, Math.PI * 2); c.fill();   // wet sand
    c.fillStyle = '#5e3c1a'; c.beginPath(); c.ellipse(x, g + 1, hw * 0.5, 3.8, 0, 0, Math.PI * 2); c.fill();   // the deep middle
    c.lineWidth = 1.4;
    for (let r = 0; r < 3; r++) {   // ripples swirling round, in and out
      const k = 0.88 - r * 0.24, a0 = t * (0.9 + r * 0.55) * (r % 2 ? -1 : 1) + r * 2.1;
      c.strokeStyle = r === 2 ? 'rgba(200,150,90,0.5)' : 'rgba(236,196,128,0.6)';
      c.beginPath(); c.ellipse(x, g + 0.5, hw * k, 7 * k, 0, a0, a0 + 2.1); c.stroke();
      c.beginPath(); c.ellipse(x, g + 0.5, hw * k, 7 * k, 0, a0 + Math.PI, a0 + Math.PI + 1.5); c.stroke();
    }
    for (let i = 0; i < (big ? 12 : 9); i++) {   // grains trickling into the middle
      const ph = (t * 0.35 + hash(i * 3.1 + x)) % 1, a = hash(i * 7.7 + x) * Math.PI * 2 + ph * 2.5, rr = 1 - ph;
      circle(c, x + Math.cos(a) * hw * 0.9 * rr, g + 0.5 + Math.sin(a) * 6.5 * rr, 1.3, ph > 0.75 ? 'rgba(236,196,128,0.45)' : '#ecc480');
    }
    const hb = Math.sin(t * 0.9 + x) * 2, hx = x + hw * 0.36;   // a zombie hand sticking out, slowly sinking
    fillRR(c, hx - 2.8, g - 9 + hb, 5.6, 12, 2, '#7fa865');
    c.fillStyle = '#8fb573'; for (const [fx, fh] of [[-2.6, 5], [-0.7, 6.5], [1.2, 6], [3, 4]]) fillRR(c, hx + fx - 0.8, g - 9 + hb - fh, 1.8, fh + 1, 0.9, '#8fb573');
    c.fillStyle = '#c08648'; c.beginPath(); c.ellipse(hx, g + 1.5, 6, 2.2, 0, 0, Math.PI * 2); c.fill();
    const bx = x - hw * 0.48;   // and an old bone
    c.save(); c.translate(bx, g - 1); c.rotate(-0.18);
    fillRR(c, -7, -1.2, 14, 2.4, 1.2, '#efe6cf');
    for (const ex of [-7, 7]) { circle(c, ex, -1.3, 1.8, '#efe6cf'); circle(c, ex, 1.3, 1.8, '#efe6cf'); }
    c.restore();
    if (big) {   // a warning post: DANGER, sinking sand
      const px = x + hw + 14;
      c.fillStyle = '#6a4022'; c.fillRect(px, g - 32, 2.5, 32);
      fillRR(c, px - 9, g - 46, 21, 15, 2, '#ffd23f'); c.strokeStyle = '#1a1a1e'; c.lineWidth = 1.5; c.beginPath();
      for (const wy of [-41, -36]) { c.moveTo(px - 6, g + wy); c.quadraticCurveTo(px - 2, g + wy - 3, px + 1, g + wy); c.quadraticCurveTo(px + 5, g + wy + 3, px + 9, g + wy); }
      c.stroke();
    }
  } else if (kind === 'fence') {   // ELECTRIC FENCE (Military Base only): steel posts, humming wires and crackling sparks
    const w = big ? 140 : 110, h = big ? 58 : 46, n = big ? 4 : 3, nw = big ? 4 : 3, x0 = x - w / 2;
    const posts = Array.from({ length: n }, (_, i) => x0 + 4 + i * (w - 8) / (n - 1));
    const wireY = k => g - 10 - k * (h - 16) / (nw - 1);
    fillRR(c, x0 - 4, g - 5, w + 8, 6, 2, '#5a5e5a'); c.fillStyle = '#3e423e'; c.fillRect(x0 - 4, g - 1, w + 8, 2);   // a concrete footing
    c.strokeStyle = '#9aa2ac'; c.lineWidth = 1.3; c.beginPath();   // the wires, sagging a little between the posts
    for (let k = 0; k < nw; k++) for (let i = 0; i < n - 1; i++) { const y = wireY(k); c.moveTo(posts[i], y); c.quadraticCurveTo((posts[i] + posts[i + 1]) / 2, y + 3, posts[i + 1], y); }
    c.stroke();
    for (const px of posts) {   // steel posts with white insulators
      fillRR(c, px - 2.5, g - h, 5, h, 1.5, '#6a7078'); c.fillStyle = '#8a9098'; c.fillRect(px - 2.5, g - h, 1.5, h);
      fillRR(c, px - 4, g - h - 3, 8, 4, 1.5, '#4a5058');
      for (let k = 0; k < nw; k++) { circle(c, px, wireY(k), 2.4, '#e8eef4'); circle(c, px, wireY(k), 1.1, '#6aa8d8'); }
    }
    const sx = posts[Math.floor((n - 1) / 2)] + (n % 2 ? 0 : (w - 8) / (n - 1) / 2), sy = (wireY(0) + wireY(1)) / 2;   // the warning sign
    fillRR(c, sx - 8, sy - 7, 16, 14, 2, '#ffd23f'); c.strokeStyle = '#1a1a1e'; c.lineWidth = 1; c.strokeRect(sx - 7, sy - 6, 14, 12);
    poly(c, [sx + 1.5, sy - 5, sx - 3.5, sy + 1, sx - 0.2, sy + 1, sx - 1.5, sy + 5, sx + 3.5, sy - 1, sx + 0.2, sy - 1], '#1a1a1e');
    c.save(); c.globalCompositeOperation = 'lighter';   // sparks crackling along the wires
    for (let k = 0; k < nw; k++) for (let i = 0; i < n - 1; i++) {
      const seed = hash(k * 7.3 + i * 3.1 + x), ph = (t * (0.9 + seed) + seed) % 1;
      if (Math.sin(t * (9 + seed * 7) + seed * 20) < 0.25) continue;   // on and off
      const ax = lerp(posts[i], posts[i + 1], ph), u = ph, ay = wireY(k) + 3 * 4 * u * (1 - u) * 0.75;
      c.strokeStyle = 'rgba(160,230,255,0.9)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ax - 6, ay);
      for (let j = 1; j <= 3; j++) c.lineTo(ax - 6 + j * 4, ay + (hash(seed * 50 + j + Math.floor(t * 20)) - 0.5) * 7);
      c.stroke(); glow(c, ax, ay, 9, '140,220,255', 0.55); circle(c, ax, ay, 1.4, '#ffffff');
    }
    c.restore();
  }
}
// The near edge of a quicksand pit, drawn AFTER the zombies (js/fort.js): wet sand over the legs of the ones sinking in.
// x = the middle of the pit, w = how wide it is.
function drawQuicksandFront(c, x, w, t) {
  const g = GROUND, hw = w / 2, n = 14;
  c.beginPath(); c.moveTo(x - hw - 4, g + 2);
  for (let i = 0; i <= n; i++) c.lineTo(x - hw + (w * i) / n, g - 2.5 + Math.sin(t * 2 + i * 1.3 + x) * 0.8 + Math.abs(i - n / 2) * 0.25);
  c.lineTo(x + hw + 4, g + 2);
  c.quadraticCurveTo(x + hw + 8, g + 18, x + hw - 12, g + 18);
  c.lineTo(x - hw + 12, g + 18);
  c.quadraticCurveTo(x - hw - 8, g + 18, x - hw - 4, g + 2);
  c.closePath();
  const gr = c.createLinearGradient(0, g - 3, 0, g + 18);
  gr.addColorStop(0, '#9a6a34'); gr.addColorStop(0.4, '#b47e44'); gr.addColorStop(1, '#d09a58');
  c.fillStyle = gr; c.fill();
  c.strokeStyle = '#e2b474'; c.lineWidth = 1.5; c.beginPath();   // the wet rim catching the light
  for (let i = 0; i <= n; i++) { const px = x - hw + (w * i) / n, py = g - 2.5 + Math.sin(t * 2 + i * 1.3 + x) * 0.8 + Math.abs(i - n / 2) * 0.25; i ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.stroke();
  c.strokeStyle = 'rgba(240,204,140,0.5)'; c.lineWidth = 1.1; c.beginPath();   // ripples sliding along
  for (const [ry, sp, k] of [[4.5, 14, 0.7], [10, -10, 0.55]]) {
    const off = ((t * sp) % 30 + 30) % 30;
    for (let rx = -hw * k + off - 30; rx < hw * k; rx += 30) { const a = Math.max(-hw * k, rx), b = Math.min(hw * k, rx + 16); if (b > a) { c.moveTo(x + a, g + ry); c.quadraticCurveTo(x + (a + b) / 2, g + ry - 1.6, x + b, g + ry); } }
  }
  c.stroke();
}
// A SANDSTORM over the whole screen (screen space, 0..W x 0..H). k = 0..1 how strong. camX = the camera, t = the clock.
// A warm haze (thicker near the ground), big soft dust clouds drifting through, and fast streaks of sand. No random numbers.
function drawSandstorm(c, k, camX, t) {
  if (!(k > 0)) return;
  k = Math.min(1, k);
  c.save();
  const hz = c.createLinearGradient(0, 0, 0, H);
  hz.addColorStop(0, `rgba(190,124,60,${0.1 * k})`); hz.addColorStop(0.65, `rgba(204,138,70,${0.2 * k})`); hz.addColorStop(1, `rgba(214,150,80,${0.3 * k})`);
  c.fillStyle = hz; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 4; i++) {   // big soft dust clouds
    const span = W + 700, cx = ((hash(i * 5.3) * span + t * (90 + i * 35) - camX * 0.25) % span + span) % span - 350;
    const cy = 150 + hash(i * 2.9) * 300 + Math.sin(t * 0.5 + i) * 30, r = 180 + hash(i * 8.1) * 140;
    const gr = c.createRadialGradient(cx, cy, 0, cx, cy, r);
    gr.addColorStop(0, `rgba(222,160,92,${0.3 * k})`); gr.addColorStop(0.6, `rgba(222,160,92,${0.14 * k})`); gr.addColorStop(1, 'rgba(222,160,92,0)');
    c.fillStyle = gr; c.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  const n = Math.round((IS_TOUCH ? 45 : 110) * k), span = W + 140;   // fast streaks of sand
  c.fillStyle = '#f4d29a';
  for (let i = 0; i < n; i++) {
    const d = 0.3 + hash(i + 41) * 0.7, len = 16 + 42 * d;
    const sx = ((hash(i * 1.7) * span + t * (520 + 700 * d) - camX * (0.4 + 0.6 * d)) % span + span) % span - 70;
    const sy = hash(i * 3.3 + 9) * H * 0.96 + Math.sin(t * 2.4 + i) * 8;
    c.globalAlpha = (0.18 + 0.42 * d) * k;
    c.fillRect(sx, sy, len, 1 + 1.4 * d); c.fillRect(sx + len * 0.6, sy + 1 + 1.4 * d, len * 0.4, 0.8);
  }
  c.restore();
}
// An empty barrel spot: a pallet and a chalk outline of a barrel with an X.
function drawBarrelPad(c, x) {
  const g = GROUND;
  fillRR(c, x - 22, g - 7, 44, 4, 1.5, '#a8784a'); c.fillStyle = '#7a4e2a';
  for (const bx of [-20, -2, 16]) c.fillRect(x + bx, g - 3, 5, 3);
  c.save(); c.setLineDash([4, 4]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.6;
  rr(c, x - 15, g - 58, 30, 50, 5); c.stroke(); c.setLineDash([]);
  c.beginPath(); c.moveTo(x - 8, g - 41); c.lineTo(x + 8, g - 25); c.moveTo(x + 8, g - 41); c.lineTo(x - 8, g - 25); c.stroke();
  c.restore();
}
// A glowing build sign bobbing above a build spot by day. (x, y) = the sign's bottom tip.
function drawBuildSign(c, x, y, label, price, can, hover, t) {
  const by = y + Math.sin(t * 3 + x * 0.013) * 3, maxed = label === 'MAX', paid = !!price && !maxed, ok = can || !paid;
  c.save(); c.translate(x, by); if (hover) c.scale(1.18, 1.18);
  c.font = `12px ${FONT}`;
  const w = Math.max(66, c.measureText(label).width + 40), h = paid ? 46 : 30, top = -h - 9;
  c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, top + h / 2, w * 0.75, ok ? '255,210,80' : '170,170,200', hover ? 0.5 : 0.28); c.restore();
  poly(c, [-7, -10, 7, -10, 0, 0], ok ? '#ffd23f' : '#8a86a0');
  fillRR(c, -w / 2, top, w, h, 9, ok ? 'rgba(26,18,44,.92)' : 'rgba(40,36,54,.88)');
  c.strokeStyle = maxed ? '#7CFC4A' : ok ? '#ffd23f' : '#8a86a0'; c.lineWidth = hover ? 2.6 : 2; rr(c, -w / 2, top, w, h, 9); c.stroke();
  faHammer(c, -w / 2 + 14, top + 15, 0.9);
  text(c, label, 9, top + 15.5, { size: 12, color: maxed ? '#7CFC4A' : ok ? '#ffffff' : '#b8b4c8' });
  if (paid) {
    c.font = `13px ${FONT}`;
    const pw = c.measureText(String(price)).width, px = -(pw + 16) / 2;
    drawCoin(c, px + 6, top + 33, 6, 1);
    text(c, String(price), px + 16, top + 33.5, { size: 13, align: 'left', color: can ? '#7CFC4A' : '#ff8a7a' });
  }
  c.restore();
}

// ---- Bits for zombies -------------------------------------------------------------------------
// A digging zombie's dirt mound moving along under the ground, with clods popping out.
function drawDirtMound(c, x, t) {
  const g = GROUND, b = Math.sin(t * 11) * 1.5;
  c.fillStyle = 'rgba(30,20,10,.35)'; c.beginPath(); c.ellipse(x, g + 1, 28, 4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6a4a2a'; c.beginPath(); c.ellipse(x, g, 23, 12 + b, 0, Math.PI, 0); c.fill();
  for (const [dx, r] of [[-12, 7], [1, 8.5], [12, 6.5]]) circle(c, x + dx, g - 6 - b * 0.5, r, '#7a5632');
  c.fillStyle = '#9a7246'; for (const [dx, dy] of [[-14, -10], [3, -13], [10, -8]]) c.fillRect(x + dx, g + dy - b, 3, 2);
  for (let i = 0; i < 5; i++) {
    const ph = (t * 1.7 + i * 0.23) % 1, cx = x + (hash(i * 3.3) - 0.5) * 34 + (hash(i) - 0.5) * ph * 20, cy = g - 10 - Math.sin(ph * Math.PI) * 24;
    c.globalAlpha = 1 - ph * 0.6; c.fillStyle = i % 2 ? '#5a3a1e' : '#7a5632'; c.fillRect(cx - 2, cy - 2, 3.5 + (i % 2), 3.5);
  }
  c.globalAlpha = 1;
}
// A spiked iron wrecking ball on a chain from the hand point (hx, hy). ang = 0 hangs straight down.
// The chain is r * 2.4 + 10 long; returns where the ball's middle is (for hitting walls).
function drawWreckingBall(c, hx, hy, ang, r) {
  const L = r * 2.4 + 10, bx = hx + Math.sin(ang) * L, by = hy + Math.cos(ang) * L;
  const n = Math.max(4, Math.round((L - r) / 7));
  for (let i = 0; i <= n; i++) {
    const k = i / n * (L - r * 0.8) / L, lx = hx + (bx - hx) * k, ly = hy + (by - hy) * k;
    c.save(); c.translate(lx, ly); c.rotate(-ang + (i % 2 ? Math.PI / 2 : 0));
    c.strokeStyle = '#5a5e68'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(0, 0, 2.4, 4.4, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
  for (let k = 0; k < 10; k++) {
    const a = k * Math.PI / 5 + ang;
    poly(c, [bx + Math.cos(a - 0.22) * r * 0.9, by + Math.sin(a - 0.22) * r * 0.9, bx + Math.cos(a) * r * 1.42, by + Math.sin(a) * r * 1.42, bx + Math.cos(a + 0.22) * r * 0.9, by + Math.sin(a + 0.22) * r * 0.9], '#9aa2ac');
  }
  const gr = c.createRadialGradient(bx - r * 0.35, by - r * 0.35, r * 0.1, bx, by, r);
  gr.addColorStop(0, '#6a707a'); gr.addColorStop(1, '#202228');
  c.fillStyle = gr; c.beginPath(); c.arc(bx, by, r, 0, Math.PI * 2); c.fill();
  circle(c, bx - r * 0.35, by - r * 0.4, r * 0.18, 'rgba(255,255,255,.35)');
  return { x: bx, y: by };
}

// ---- Shop pictures (240x96, the same size as the gun pictures) --------------------------------------
function makeFortIcons() {
  const make = (id, draw) => {
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 96;
    const c = cv.getContext('2d'); draw(c); FORT_ICON[id] = cv; FORT_ICON_URL[id] = cv.toDataURL();
  };
  const onGround = (c, s) => { c.translate(120, 90); c.scale(s, s); c.translate(0, -GROUND); };
  for (const k of ['wood', 'stone', 'steel']) make(k, c => { onGround(c, 0.72); drawWall(c, 0, k, 56, 104, 1, -1, 0, 0); });
  for (const k of ['mg', 'xbow', 'gl40', 'minigun', 'cannon', 'missile', 'nest', 'flame']) make(k, c => { onGround(c, 1.55); fillRR(c, -32, GROUND - 6, 64, 8, 3, '#a8784a'); drawTurret(c, 0, GROUND - 6, k, 1, -0.12, 0, false, 0.3); });
  for (const k of ['spike', 'slime', 'mines', 'quick', 'fence']) make(k, c => { onGround(c, k === 'mines' || k === 'fence' ? 1.35 : 1.6); c.translate(0, k === 'slime' || k === 'quick' ? -8 : k === 'fence' ? -2 : 0); drawTrap(c, 0, k, 1, null, 0.4); });
  make('auto', c => {
    c.translate(120, 48); c.scale(2.6, 2.6);
    fillRR(c, -14, -9, 28, 18, 4, '#22262c'); c.fillStyle = '#22262c'; c.fillRect(-9, -17, 2.5, 8);
    circle(c, -7.75, -18, 2.4, '#7CFC4A'); circle(c, 7, 0, 5, '#7CFC4A'); circle(c, 7, 0, 2.5, '#eaffda');
    poly(c, [-3, -6, -9, 1, -5, 1, -8, 7, -1, -1, -5, -1], '#ffd23f');
  });
  make('power', c => {
    c.save(); onGround(c, 1.4); fillRR(c, -32, GROUND - 6, 64, 8, 3, '#a8784a'); drawTurret(c, -10, GROUND - 6, 'mg', 3, -0.12, 0, false, 0); c.restore();
    poly(c, [196, 10, 222, 40, 207, 40, 207, 82, 185, 82, 185, 40, 170, 40], '#ffd23f');
    c.strokeStyle = '#a87a10'; c.lineWidth = 3; c.stroke();
  });
  for (const k of Object.keys(BARRELS)) make('barrel_' + k, c => {
    const T = BARRELS[k]; c.translate(120, 88); c.scale(1.45, 1.45);
    if (T.shape === 'tank') drawTank(c, T, k); else drawDrum(c, T, k);
  });
}
