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
// kind mg / xbow / gl40 / minigun / cannon / missile / flame / sniper / tesla / railgun / cryo, standing on a platform at
// (x, y). The barrel turns round a pivot 26 px above y. aim: 0 = pointing right, PI = pointing left. recoil 0..1. level 2+ =
// auto-fire sensor, level 3 = gold trim, bigger barrel. Muzzles (MUZZLE in js/fort.js): mg 62, xbow 50, gl40 41, minigun 58,
// cannon 38, missile 40, flame 45, sniper 69 (the muzzle brake's front), tesla 37 (the front of the ball), railgun 72 (between
// the rails' tips), cryo 37 (the nozzle's icy rim). The sniper cannon kicks back twice as far (12 px), its bipod's legs are
// drawn in world space so they always stand on the sandbags; the cryo turret's mist is drawn in world space so it rises.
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
  } else if (kind === 'sniper') {   // a low pile of sandbags, a steel yoke, and the bipod's legs resting on the bags
    for (let i = -1; i <= 1; i++) tgBag(c, x + i * 17, y, 18, TG_BAGS[i + 1]);
    for (const i of [-1, 1]) tgBag(c, x + i * 9, y - 7, 18, TG_BAGS[i < 0 ? 2 : 0]);
    fillRR(c, x - 3, py + 2, 6, 11, 1.5, '#3a3f47'); fillRR(c, x - 7, py - 1, 14, 5, 2, '#4a5058');   // the yoke it swivels on
    const r = clamp(recoil, 0, 1), s = gold ? 1.15 : 1, f = left ? -1 : 1, ca = Math.cos(aim), sa = Math.sin(aim);
    const ux = s * (18 - 6 * r) - 6 * r, uy = f * s * 3, ax = x + ux * ca - uy * sa, ay = py + ux * sa + uy * ca;   // the bipod's clamp under the barrel
    const footY = fx => Math.abs(fx - x) < 17 ? y - 14 : Math.abs(fx - x) < 26 ? y - 7 : y;
    if (ay < y - 17) {   // aimed steeply down it would be inside the bags: folded away then
      c.strokeStyle = '#2a2e34'; c.lineWidth = 2; c.beginPath();
      for (const dx of [-6, 6]) { c.moveTo(ax, ay); c.lineTo(ax + dx, footY(ax + dx)); }
      c.stroke(); c.fillStyle = '#23272c'; for (const dx of [-6, 6]) c.fillRect(ax + dx - 2, footY(ax + dx) - 1.5, 4, 2);
    }
  } else if (kind === 'tesla') {   // a copper coil tower on an insulated post, a hazard-striped foot (none of it turns)
    poly(c, [x - 16, y, x - 13, y - 6, x + 13, y - 6, x + 16, y], '#ffd23f');
    c.fillStyle = '#1a1a1e'; for (let i = 0; i < 4; i++) { const bx = x - 12 + i * 7.5; poly(c, [bx, y, bx + 3.5, y, bx + 7, y - 6, bx + 3.5, y - 6]); }   // hazard stripes
    c.fillStyle = '#2e3238'; c.fillRect(x - 3.5, py + 2, 7, y - py - 8);   // the insulated post
    for (let i = 0; i < 5; i++) { const ry = y - 9 - i * 3.9; fillRR(c, x - 10 + i * 0.6, ry - 1.7, 20 - i * 1.2, 3.4, 1.7, '#b8662a'); c.fillStyle = '#f0a860'; c.fillRect(x - 7, ry - 1.4, 9, 1); }   // copper rings
    fillRR(c, x - 7, py - 2, 14, 5, 2.5, '#e8e0cc'); c.fillStyle = '#b8ae96'; c.fillRect(x - 6, py + 1.5, 12, 1.2);   // a ceramic insulator cap
    if (recoil > 0.02 || t % 1.3 < 0.1) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y - 17, 18, '90,200,255', 0.25 + 0.35 * clamp(recoil, 0, 1)); c.restore(); }   // the coil hums
  } else if (kind === 'railgun') {   // a sturdy steel pedestal with a glowing slot, and a thick power cable
    c.strokeStyle = '#1a1a1e'; c.lineWidth = 3.2; c.beginPath(); c.moveTo(x - 7, y - 10); c.quadraticCurveTo(x - 22, y - 14, x - 25, y - 1); c.stroke();
    fillRR(c, x - 18, y - 7, 36, 7, 2, '#3a4250'); for (const s of [-1, 1]) circle(c, x + s * 14, y - 3.5, 1.6, '#8a94a2');
    poly(c, [x - 12, y - 6, x - 7, py + 3, x + 7, py + 3, x + 12, y - 6], '#5a6474');
    c.fillStyle = 'rgba(0,0,0,.22)'; poly(c, [x + 2, y - 6, x + 2, py + 3, x + 7, py + 3, x + 12, y - 6]);
    fillRR(c, x - 2, py + 7, 4, 10, 2, '#141820'); c.fillStyle = '#5ad0ff'; c.globalAlpha = 0.55 + 0.45 * Math.sin(t * 4 + x); c.fillRect(x - 1, py + 8, 2, 8); c.globalAlpha = 1;   // the charge slot
    c.fillStyle = '#3a4250'; c.beginPath(); c.ellipse(x, py + 3, 12, 3.5, 0, 0, Math.PI * 2); c.fill();   // the turntable
  } else if (kind === 'cryo') {   // a squat base, one small coolant tank at the back, frost round its foot
    fillRR(c, x - 25, y - 20, 11, 20, 5, '#8fd0f0'); c.fillStyle = '#eaf6ff'; c.fillRect(x - 25, y - 13, 11, 3); c.fillStyle = 'rgba(255,255,255,.4)'; c.fillRect(x - 23, y - 18, 2, 14);
    fillRR(c, x - 21.5, y - 24, 4, 5, 1, '#3a3e48');
    fillRR(c, x - 11, py + 1, 22, y - py - 1, 5, '#7c8a9a'); c.fillStyle = '#5ab4e0'; c.fillRect(x - 11, y - 13, 22, 3);
    c.fillStyle = 'rgba(0,0,0,.16)'; c.fillRect(x + 4, py + 3, 6, y - py - 4);
    c.strokeStyle = '#1a1a1e'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 19.5, y - 24); c.quadraticCurveTo(x - 14, py - 10, x - 2, py - 3); c.stroke();   // the coolant hose
    c.fillStyle = '#eaf6ff'; for (const [dx, rr0] of [[-23, 2.4], [-9, 3], [-2, 2.2], [8, 2.8], [13, 2]]) { c.beginPath(); c.arc(x + dx, y - 0.5, rr0, Math.PI, 0); c.fill(); }   // frost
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
  } else if (kind === 'sniper') {   // SNIPER CANNON: an olive stock, a chunky receiver, a long thin barrel, a big muzzle brake, a big scope
    c.translate(-clamp(recoil, 0, 1) * 6, 0);   // it kicks back twice as far as the others
    poly(c, [-27, -4.5, -10, -5, -10, 5, -17, 5.5, -27, 9], '#55653a'); c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(-25, -4, 14, 1.5);   // the stock
    fillRR(c, -30, -5.5, 4.5, 16, 1.5, '#23272c');   // the butt pad
    c.strokeStyle = '#2a2e34'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-7, 4); c.lineTo(manned ? -12 : -9, 12); c.stroke(); c.lineCap = 'butt';   // the grip
    fillRR(c, -11, -5.5, 28, 11, 2, '#3a3f47'); c.fillStyle = '#4e545e'; c.fillRect(-9, -5.5, 24, 2.5);   // the receiver
    fillRR(c, 2, 4, 8, 7.5, 1.5, '#2a2e34'); c.fillStyle = '#d9a83a'; c.fillRect(3.5, 4, 5, 1.6);   // the magazine (a fat brass round on top)
    fillRR(c, 16, -3.4, 15, 6.8, 1.5, '#2e3238'); fillRR(c, 15.5, 2, 5, 3, 1, '#23272c');   // the barrel's thick end, the bipod clamp
    fillRR(c, 29, -2, 31, 4, 1.2, '#2a2e34'); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(18, -2.8, 41, 1.2);   // the long thin barrel
    fillRR(c, 57, -5.2, 12, 10.4, 1.5, trim || '#3a3f47'); c.fillStyle = '#141618'; c.fillRect(59.5, -3.2, 2.2, 6.4); c.fillRect(63.5, -3.2, 2.2, 6.4); c.fillRect(68, -1.6, 1, 3.2);   // the muzzle brake and its ports
    c.fillStyle = '#23272c'; c.fillRect(15, -9, 3, 4); c.fillRect(25, -9, 3, 6);   // scope mounts
    fillRR(c, 9, -15.5, 5, 8, 1.5, '#23272c'); fillRR(c, 12, -14.5, 18, 6, 3, '#2e3238'); fillRR(c, 28, -16.5, 7, 10, 2, '#23272c');   // the scope
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(13, -13.8, 15, 1.4); c.fillStyle = '#7fd4ff'; c.fillRect(34, -15, 1.6, 7);   // its lens
    const gl = Math.sin(t * 1.7 + x * 0.013);
    if (gl > 0.86) {   // now and then the lens glints
      const k = (gl - 0.86) / 0.14 * 5; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ffffff';
      poly(c, [35, -11.5 - k, 36, -12.5, 35 + k, -11.5, 36, -10.5, 35, -11.5 + k, 34, -10.5, 35 - k, -11.5, 34, -12.5]); glow(c, 35, -11.5, 6 + k, '200,240,255', 0.6); c.restore();
    }
    if (trim) { c.fillStyle = trim; c.fillRect(-9, -1, 24, 2); c.fillRect(13, -15, 1.6, 7); }
  } else if (kind === 'tesla') {   // TESLA COIL: a short emitter prong with a glowing ball at its tip, sparks crackling round it
    const hot = clamp(recoil, 0, 1), bx = 31;
    fillRR(c, -11, -8, 19, 16, 4, '#3a3f47'); c.fillStyle = '#4e545e'; c.fillRect(-9, -8, 15, 3);   // the swivel head
    fillRR(c, -5, -8, 4, 16, 1, trim || '#c87533');   // a copper band
    fillRR(c, 7, -2.4, 19, 4.8, 2, '#8a94a2');   // the prong
    for (let i = 0; i < 3; i++) { fillRR(c, 9.5 + i * 5.5, -4.6, 3, 9.2, 1.5, '#e8e0cc'); c.fillStyle = '#b8ae96'; c.fillRect(9.5 + i * 5.5, 1.5, 3, 2.5); }   // ceramic insulators
    if (trim) fillRR(c, 23.5, -3.8, 2.6, 7.6, 1, trim);
    const pulse = 0.85 + 0.15 * Math.sin(t * 9 + x);
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, bx, 0, 15 + 9 * hot, '90,200,255', 0.32 + 0.5 * hot); c.restore();
    circle(c, bx, 0, 6.6, '#2a8ad8'); circle(c, bx + 0.3, -0.3, 5.2 * pulse, hot > 0.3 ? '#bff0ff' : '#5ad0ff'); circle(c, bx - 1.8, -2, 2, '#ecfcff');   // the ball
    const seed = Math.floor(t * 14), n = hot > 0.05 ? 4 : 3;
    c.beginPath();
    for (let k = 0; k < n; k++) {   // sparks: a few short zigzags off the ball (always right after a shot)
      if (hot <= 0.05 && hash(seed * 3.1 + k * 1.7 + x) > 0.3) continue;
      const a = hash(seed + k * 7.3 + x * 0.31) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), len = 6 + hot * 6;
      c.moveTo(bx + ca * 6.5, sa * 6.5);
      for (let j = 1; j <= 3; j++) { const d = 6.5 + len * j / 3, w = (hash(seed + k + j * 2.9) - 0.5) * 5; c.lineTo(bx + ca * d - sa * w, sa * d + ca * w); }
    }
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#bff0ff'; c.lineWidth = 1.3; c.stroke(); c.restore();
    c.strokeStyle = '#2a2e34'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-11, -5); c.lineTo(manned ? -19 : -16, -9); c.moveTo(-11, 4); c.lineTo(manned ? -19 : -16, 7); c.stroke();
  } else if (kind === 'railgun') {   // RAILGUN: two long rails with glowing coil bands, a capacitor box at the back with a charge light
    const hot = clamp(recoil, 0, 1), pulse = 0.55 + 0.45 * Math.sin(t * 4 + x);
    fillRR(c, -26, -11, 22, 22, 3, '#3a4250'); c.fillStyle = '#4c5666'; c.fillRect(-24, -11, 18, 3);   // the capacitor box
    c.fillStyle = '#262c36'; for (const vy of [-6, -3, 0, 3, 6]) c.fillRect(-24, vy - 0.6, 5, 1.2);   // its cooling slots
    circle(c, -11, 2, 3.6, '#141820'); c.globalAlpha = 0.35 + 0.65 * pulse; circle(c, -11, 2, 2.6, '#5ad0ff'); c.globalAlpha = 1;   // the charge light
    fillRR(c, -5, -9, 16, 18, 2, '#2a2e34'); c.fillStyle = '#3e4450'; c.fillRect(-4, -9, 14, 2.5);   // the breech
    c.fillStyle = '#10141c'; c.fillRect(9, -3.5, 59, 7); c.fillStyle = '#5ad0ff'; c.globalAlpha = 0.22 + 0.18 * pulse; c.fillRect(11, -1, 56, 2); c.globalAlpha = 1;   // the gap the slug flies down
    for (const ry of [-8.5, 3.5]) {   // the rails, pointed at the front (e = the outer edge, n = the edge by the gap)
      const e = ry < 0 ? ry : ry + 5, n = ry < 0 ? ry + 5 : ry;
      poly(c, [9, e, 67, e, 73, e + (n - e) * 0.6, 73, n, 9, n], '#8a94a2');
      c.fillStyle = '#c4ccd6'; c.fillRect(10, ry, 56, 1.3); c.fillStyle = '#5e6674'; c.fillRect(10, ry + 3.8, 56, 1.2);
      if (trim) { c.fillStyle = trim; c.fillRect(64, ry, 2, 5); }
    }
    c.fillStyle = '#2a2e34'; for (const bx of [17, 30, 43, 56]) { c.fillRect(bx, -10.5, 5, 7.5); c.fillRect(bx, 3, 5, 7.5); }   // the coil bands
    c.fillStyle = '#7fe0ff'; for (const bx of [17, 30, 43, 56]) { c.fillRect(bx + 1.8, -9.7, 1.4, 5.9); c.fillRect(bx + 1.8, 3.8, 1.4, 5.9); }
    c.save(); c.globalCompositeOperation = 'lighter';
    c.globalAlpha = 0.3 * pulse; circle(c, -11, 2, 6.5, '#5ad0ff'); c.globalAlpha = 1;
    if (hot > 0.02) {   // just fired: the rails glow white-blue
      c.globalAlpha = 0.8 * hot; c.fillStyle = '#aae1ff'; c.fillRect(9, -8.5, 60, 5); c.fillRect(9, 3.5, 60, 5);
      c.globalAlpha = hot; c.fillStyle = '#e6faff'; c.fillRect(9, -3.5, 60, 7); c.globalAlpha = 1; glow(c, 70, 0, 24, '150,220,255', 0.7 * hot);
    }
    c.restore();
    if (trim) { c.fillStyle = trim; c.fillRect(-26, -1, 22, 2); }
    c.strokeStyle = '#2a2e34'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-26, -6); c.lineTo(manned ? -34 : -31, -10); c.moveTo(-26, 6); c.lineTo(manned ? -34 : -31, 9); c.stroke();
  } else if (kind === 'cryo') {   // CRYO TURRET: a white pressure tank with a frost-blue band, a stubby wide nozzle rimmed with ice
    fillRR(c, -22, -9.5, 32, 19, 9.5, '#e6eef5'); fillRR(c, -19, 2.5, 26, 6.5, 3.2, '#c4d2de'); fillRR(c, -17, -7.6, 22, 2.4, 1.2, '#ffffff');   // the tank
    c.fillStyle = '#5ab4e0'; c.fillRect(-6, -9.4, 5, 18.8);   // the band
    c.strokeStyle = '#7cc4ea'; c.lineWidth = 1.2; c.beginPath();   // a snowflake on the tank
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, dx = Math.cos(a) * 3.4, dy = Math.sin(a) * 3.4; c.moveTo(-14 - dx, 0.5 - dy); c.lineTo(-14 + dx, 0.5 + dy); }
    c.stroke();
    circle(c, 4, -9.5, 3.2, '#3a3e48'); circle(c, 4, -9.5, 2.3, '#f6fbff'); c.strokeStyle = '#d8402e'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(4, -9.5); c.lineTo(5.4, -11); c.stroke();   // a pressure gauge
    fillRR(c, 9, -5, 15, 10, 2, '#8a98a8'); c.fillStyle = '#5a6878'; for (const fx of [12, 16, 20]) c.fillRect(fx, -6, 1.8, 12);   // the neck and its cooling fins
    poly(c, [23, -5.5, 33, -9, 33, 9, 23, 5.5], '#6a7888'); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(24, -6, 8, 1.4);   // the nozzle
    fillRR(c, 32, -10.5, 5, 21, 2.2, '#d8f0ff'); c.fillStyle = '#1e3a4e'; c.fillRect(35.5, -7, 1.5, 14);   // the frosty rim and the dark mouth
    poly(c, [32.5, -10, 34, -14, 35.5, -10], '#f4fbff'); poly(c, [32.5, 10, 33.6, 13.5, 35, 10], '#f4fbff');   // ice spikes
    for (const [fx, fy, fr] of [[31, -8.5, 1.8], [31.2, 8.6, 1.7], [36.5, -5, 1.4], [36.5, 4, 1.5]]) circle(c, fx, fy, fr, '#f4fbff');
    if (trim) { c.fillStyle = trim; c.fillRect(-7.6, -9.3, 1.6, 18.6); c.fillRect(-1, -9.3, 1.6, 18.6); c.fillRect(9, -5, 2, 10); }
    c.strokeStyle = '#2a2e34'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-21, -5); c.lineTo(manned ? -29 : -26, -9); c.moveTo(-21, 4); c.lineTo(manned ? -29 : -26, 7); c.stroke();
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
  else if (kind === 'cryo') {   // cold mist curling up off the nozzle (in world space, so it always rises)
    const L = 37 * (gold ? 1.15 : 1) - clamp(recoil, 0, 1) * 6, ca = Math.cos(aim), sa = Math.sin(aim), mx = x + ca * L, my = py + sa * L;
    const op = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter';   // it glows a little, day or night
    for (let i = 0; i < 3; i++) {
      const ph = (t * 0.7 + i / 3 + hash(x)) % 1, d = ph * 12;
      c.globalAlpha = 0.3 * (1 - ph) * Math.min(1, ph * 5); c.fillStyle = '#9cc8e0'; c.beginPath();
      c.arc(mx + ca * d + Math.sin(ph * 5 + i * 2) * 3, my + sa * d - ph * 12, 1.5 + ph * 4, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = op;
  }
}
// tg* = little helpers for the tower guns. A sandbag sitting on y (the sniper cannon's pedestal).
const TG_BAGS = ['#c8b07a', '#b8a06a', '#d2ba84'], TG_ICON_T = 0.4;   // TG_ICON_T: a moment when the Tesla coil's build card shows sparks
function tgBag(c, bx, by, w, col) { fillRR(c, bx - w / 2, by - 8, w, 8, 4, col); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(bx - w / 2 + 3, by - 2.5, w - 6, 1.5); }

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

// ==== MOUNTAIN PEAK (v0.16) =========================================================================================
// The Boulder Pile trap, the snow cornice on the lip of the slope, THE AVALANCHE, and zombies buried in snow. The slope's
// ground is groundAt(x) (js/util.js); its lip is L.slope[0]. mt* = little helpers for this section only.

// BOULDER PILE (the trap 'rocks', only on the mountain, on the trap spots at the edge of the top): big boulders stacked on
// a log cradle that tips towards the slope, held back by a wedge, a stake and a rope: ready to roll RIGHT, down the
// mountain. Feet at (x, GROUND), about 80 wide (lv 1) or 100 (lv 2: bigger boulders, iron bands, a second rope).
// left = 0..1 how many boulders are left tonight (fewer as it runs out, the top one first; 0 = an empty frame).
// The rolling boulders are drawBoulder (js/creatures.js), the same as the ones in the pile.
const MT_PILE = [[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1], [1, 2]];   // where the boulders sit: [across, row]
function drawBoulderPile(c, x, lv, left, t) {
  const g = GROUND, big = lv >= 2, w = big ? 100 : 80, hw = w / 2, r = big ? 15.5 : 12.4, sp = 2 * r - 1;
  const wood = '#8a5a32', bark = '#5e3c1e', cut = '#d6ae76', snow = '#f2f7fd';
  const n = clamp(Math.ceil(clamp(+left || 0, 0, 1) * MT_PILE.length - 1e-6), 0, MT_PILE.length);
  const lx = x - hw, rx = x + hw, yl = g - 16, yr = g - 9, topAt = px => lerp(yl, yr, (px - lx) / w);   // the cradle's top: higher at the back
  c.fillStyle = 'rgba(20,30,60,.25)'; c.beginPath(); c.ellipse(x + 4, g, hw + 12, 4, 0, 0, Math.PI * 2); c.fill();
  const ph = big ? 62 : 52, bx = lx + 2;   // the back post and its brace (behind the boulders)
  c.save(); c.translate(bx - 14, g); c.rotate(0.52); fillRR(c, -3, -40, 6, 42, 2, bark); c.restore();
  fillRR(c, bx - 4.5, g - ph, 9, ph, 3, wood); c.fillStyle = bark; c.fillRect(bx + 1.5, g - ph + 3, 2, ph - 6);
  c.fillStyle = cut; c.beginPath(); c.ellipse(bx, g - ph + 1, 4.5, 2.2, 0, 0, Math.PI * 2); c.fill();
  if (big) for (const by of [g - ph + 12, g - 28]) { fillRR(c, bx - 5.5, by, 11, 4, 1, '#6a7078'); circle(c, bx, by + 2, 1.2, '#c8ccd4'); }
  poly(c, [lx - 6, g, lx + 16, g, lx - 6, g - 8], '#a8784a');   // the wedge under the back end of the cradle
  c.save(); c.translate(x, (yl + yr) / 2 + 4.5); c.rotate(Math.atan2(yr - yl, w));   // the cradle: one big log
  fillRR(c, -hw - 6, -4.5, w + 12, 9, 4.5, wood); c.fillStyle = bark; c.fillRect(-hw, 0.5, w * 0.7, 1.4); c.fillRect(-hw * 0.3, -2.5, w * 0.5, 1.2);
  circle(c, hw + 6, 0, 4.5, cut); c.strokeStyle = '#a8804e'; c.lineWidth = 1; c.beginPath(); c.arc(hw + 6, 0, 2.4, 0, Math.PI * 2); c.stroke();
  c.restore();
  let top = yl + 6;   // the boulders, bottom row first
  for (let i = 0; i < n; i++) {
    const [a, row] = MT_PILE[i], px = x + (a - 1) * sp, py = topAt(px) - r + 2 - row * r * 1.68, rr = r * (0.94 + 0.12 * hash(i * 2.9 + lv));
    c.save(); c.translate(px, py);
    if (typeof drawBoulder === 'function') drawBoulder(c, rr, false, hash(i * 3.7 + lv) * 6); else circle(c, 0, 0, rr, '#85858c');
    c.restore();
    c.fillStyle = snow; c.beginPath(); c.ellipse(px - rr * 0.1, py - rr * 0.74, rr * 0.62, rr * 0.27, -0.12, 0, Math.PI * 2); c.fill();
    top = Math.min(top, py - rr);
  }
  if (!n) for (const [dx, pr] of [[-14, 3], [-3, 2.4], [9, 3.4]]) { circle(c, x + dx, topAt(x + dx) - pr + 1, pr, '#6c6c74'); circle(c, x + dx - 0.8, topAt(x + dx) - pr, pr * 0.45, '#9a9aa2'); }
  const bxR = x + sp;   // the wedge against the bottom right boulder, and the stake that holds it all back
  poly(c, [bxR + r * 0.55, yr + 2, rx + 10, yr + 2, rx + 8, yr - 4, bxR + r * 0.9, yr - r * 0.8], '#b07a44');
  c.strokeStyle = bark; c.lineWidth = 1.2; c.beginPath(); c.moveTo(bxR + r * 0.9, yr - r * 0.8); c.lineTo(rx + 8, yr - 4); c.stroke();
  const sh = big ? 48 : 40, ang = -0.16, sx = rx + 5, stx = sx + Math.sin(ang) * sh, sty = g + 2 - Math.cos(ang) * sh;
  c.save(); c.translate(sx, g + 2); c.rotate(ang);
  fillRR(c, -4.5, -sh, 9, sh, 3, wood); c.fillStyle = bark; c.fillRect(1.2, -sh + 3, 2, sh - 6);
  c.fillStyle = cut; c.beginPath(); c.ellipse(0, -sh + 1, 4.5, 2.2, 0, 0, Math.PI * 2); c.fill();
  if (big) { fillRR(c, -5.5, -sh + 10, 11, 4, 1, '#6a7078'); fillRR(c, -5.5, -16, 11, 4, 1, '#6a7078'); }
  c.restore();
  // The rope across the front of the pile, from the back post to the stake (lv 2: two, crossed); slack once it's empty.
  const ropes = big ? [[g - ph * 0.62, sty + 5], [g - ph + 8, g - sh * 0.45]] : [[g - ph * 0.62, sty + 5]];
  c.lineCap = 'round';
  for (const [ay, ey] of ropes) {
    const ax = bx + 2, ex = stx + (ey > sty + 10 ? 3 : -1), my = n ? Math.max(ay, ey) + 10 : g + 6;
    c.strokeStyle = '#5e4220'; c.lineWidth = 3.6; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(x, my, ex, ey); c.stroke();
    c.strokeStyle = '#dcc088'; c.lineWidth = 2; c.stroke();
    c.strokeStyle = '#a8884e'; c.lineWidth = 0.8; c.setLineDash([2, 3]); c.stroke(); c.setLineDash([]);   // the twist in it
  }
  c.lineCap = 'butt';
  const fl = Math.sin(t * 6 + x) * 1.6;   // a little red pennant: ready to roll!
  poly(c, [stx, sty + 1, stx + 14, sty + 4 + fl, stx, sty + 8], '#e0442f');
  fillRR(c, bx - 6, g - ph - 3, 12, 5, 2.5, snow); fillRR(c, stx - 6, sty - 3, 12, 5, 2.5, snow);   // snow on the post tops
  c.fillStyle = snow; c.beginPath(); c.ellipse(lx - 2, g - 2, 15, 5, 0, Math.PI, 0); c.fill();
  c.beginPath(); c.ellipse(rx + 16, g - 1, 9, 3.5, 0, Math.PI, 0); c.fill();
}

// The heavy snow CORNICE on the lip of the slope at x0, and the snowpack down the top of the slope (world space, behind
// the zombies). load = 0..1 how close it is to breaking loose: it grows fatter and hangs further out as it loads, cracks
// appear from 0.4 and grow, and above 0.85 it trembles and puffs of snow fall off it. At 0 (just after an avalanche) it
// is a thin layer.
function drawCornice(c, x0, load, t) {
  load = clamp(+load || 0, 0, 1);
  const g = GROUND, th = 5 + 26 * load, ov = 8 + 50 * load, back = 18 + 34 * load, span = 140 + 260 * load;
  const shake = load > 0.85 ? (load - 0.85) / 0.15 : 0, ck = clamp((load - 0.4) / 0.45, 0, 1);
  const pack = x => (3 + 15 * load) * Math.pow(Math.max(0, 1 - (x - x0) / span), 0.6);   // how thick the snowpack is at x
  c.save();
  if (shake > 0) c.translate(Math.sin(t * 57) * 1.4 * shake, Math.cos(t * 43) * 0.7 * shake);
  c.beginPath();   // the snowpack: a pale band down the top of the slope, with a shady underside
  for (let x = x0; x <= x0 + span + 8; x += 16) c.lineTo(x, groundAt(x) - pack(x) * 0.6);
  for (let x = x0 + span + 8; x >= x0; x -= 16) c.lineTo(Math.min(x, x0 + span + 8), groundAt(x) + 4 + pack(x) * 0.45);
  c.closePath(); c.fillStyle = '#c3d3ea'; c.fill();
  c.beginPath();
  for (let x = x0; x <= x0 + span + 8; x += 16) c.lineTo(x, groundAt(x) - pack(x) * 0.6);
  for (let x = x0 + span + 8; x >= x0; x -= 16) c.lineTo(x, groundAt(x) + pack(x) * 0.15);
  c.closePath(); c.fillStyle = '#eef4fb'; c.fill();
  // the cornice: a fat curl of snow at the lip, its nose rolling over and hanging out above the slope
  const shape = (lift, pull) => {
    c.moveTo(x0 - back, g + 2);
    c.bezierCurveTo(x0 - back * 0.55, g - th * 0.7, x0 - back * 0.2, g - th, x0 + ov * 0.4, g - th);
    c.bezierCurveTo(x0 + ov + 6 - pull, g - th, x0 + ov + 7 - pull, g - th * 0.42, x0 + ov - 2 - pull, g - th * 0.24 - lift);
    c.quadraticCurveTo(x0 + ov * 0.5, g - th * 0.32 - lift, x0 + 2, g + 2 - lift * 0.4);
  };
  c.beginPath(); shape(0, 0); c.lineTo(x0 - back, g + 6); c.closePath(); c.fillStyle = '#a9bedd'; c.fill();
  c.beginPath(); shape(th * 0.2 + 1, 3); c.lineTo(x0 - back, g + 6); c.closePath(); c.fillStyle = '#f4f8fd'; c.fill();
  c.strokeStyle = 'rgba(110,138,186,.85)'; c.lineWidth = 1.3; c.beginPath(); shape(0, 0); c.stroke();
  c.strokeStyle = 'rgba(176,198,230,.9)'; c.lineWidth = 1.2; c.beginPath();   // ripples the wind made on top
  for (const f of [0.5, 0.72, 0.92]) { const ax = lerp(x0 - back, x0 + ov * 0.4, f), ay = g + 5 - (th + 2) * Math.sin(f * 1.5708), rw = 6 + th * 0.4; if (th > 9) { c.moveTo(ax, ay); c.quadraticCurveTo(ax + rw * 0.5, ay - 2, ax + rw, ay); } }
  c.stroke();
  if (load > 0.2) {   // icicles under the nose
    c.fillStyle = '#cfe8ff';
    for (let i = 0; i < 4; i++) {
      const u = 0.25 + i * 0.2, ix = x0 + ov * u, iy = lerp(g + 2, g - th * 0.24, u) - th * 0.3 * 4 * u * (1 - u) * 0.5 + 1, len = (4 + 9 * hash(i * 3.1)) * load;
      poly(c, [ix - 2, iy - 2, ix + 2, iy - 2, ix, iy + len]);
    }
  }
  if (ck > 0) {   // cracks: across the cornice's root, and along the snowpack where the slab will break away
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const [col, lw, oy] of [['rgba(255,255,255,.75)', 1.2, 1.4], ['#3f5f92', 1.8, 0]]) {
      c.strokeStyle = col; c.lineWidth = lw;
      c.setLineDash([th * 1.5 * ck, 999]); c.beginPath();
      c.moveTo(x0 - 6, g - th + 1 + oy); c.lineTo(x0 - 1, g - th * 0.72 + oy); c.lineTo(x0 - 8, g - th * 0.45 + oy); c.lineTo(x0 - 2, g - th * 0.18 + oy); c.lineTo(x0 - 7, g + 3 + oy);
      c.stroke();
      const run = (span - 40) * ck;
      c.setLineDash([]); c.beginPath();
      for (let x = x0 + 18, i = 0; x <= x0 + 18 + run; x += 12, i++) c.lineTo(x, groundAt(x) - pack(x) * 0.3 + (i % 2 ? 1.2 : -1.2) + oy);
      for (const fx of [70, 140, 220, 300]) {   // little cracks up to the top of the snowpack
        if (fx > run + 10) break;
        const px = x0 + 18 + fx, py = groundAt(px) - pack(px) * 0.3;
        c.moveTo(px, py + oy); c.lineTo(px + 3, py - pack(px) * 0.15 + oy); c.lineTo(px + 1, py - pack(px) * 0.3 + oy);
      }
      c.stroke();
    }
    c.setLineDash([]); c.lineCap = 'butt'; c.lineJoin = 'miter';
  }
  c.restore();
  if (shake > 0) {   // little puffs of snow falling off the nose
    for (let i = 0; i < 7; i++) {
      const ph = (t * (0.9 + hash(i) * 0.7) + hash(i * 3.7)) % 1, px = x0 + ov * (0.35 + hash(i * 5.1) * 0.6) + ph * (8 + 18 * hash(i * 2.2));
      const py = Math.min(groundAt(px) - 2, g - th * 0.3 + ph * ph * 70), pr = 1.4 + ph * 4.5;
      circle(c, px, py, pr, `rgba(246,250,255,${((1 - ph) * 0.9 * shake).toFixed(3)})`);
    }
  }
}

// THE AVALANCHE (world space, drawn IN FRONT of the zombies: they get buried). S = the slope [x0, x1, drop]; front = the
// world x of the wave's front (from x0 to past x1 in about 2.5 s); t = seconds since it broke loose; k = 1 -> 0 as it
// fades out at the end. A huge churning wall of snow (90-140 tall, tallest at the front) rolling down the slope, a powder
// cloud trailing back up to the lip, snow blocks and spray thrown ahead of it, and fresh smooth snow left behind.
// Worked out from front, t and hashes: nothing to keep or send.
const MT_AV = new Float32Array(3 * 40);   // the billows this frame: x, y, r (reused)
function mtAvH(d, hf) {   // how tall the wall is at d px behind its front: a round nose, the crest, then a long tail
  if (d < -10) return 0;
  const nose = 1 - Math.pow(1 - Math.min(1, (d + 10) / 80), 2.2);
  return hf * nose * (d < 240 ? 1 - 0.45 * Math.pow(d / 240, 1.2) : Math.max(0.28, 0.55 - (d - 240) / 1600));
}
function drawAvalanche(c, S, front, t, k) {
  k = clamp(+k || 0, 0, 1);
  if (!(k > 0) || !S) return;
  const x0 = S[0], F = front, lo = G.camX - 160, hi = G.camX + VW + 160, few = typeof IS_TOUCH !== 'undefined' && IS_TOUCH;
  const hf = (126 + 14 * Math.sin(t * 3.1)) * clamp(0.35 + t * 1.6, 0, 1) * (0.25 + 0.75 * k), solid = Math.min(1, k * 3);   // (as it fades it slumps down, then melts away)
  const tail = F - x0, taper = x => clamp((x - x0) / 110, 0, 1);   // (it thins out to nothing at the lip, where it broke away)
  c.save();
  // 1. fresh smooth snow left on the slope, from the lip to the front
  const fa = Math.max(x0, lo), fb = Math.min(F - 20, hi);
  if (fb > fa) {
    c.globalAlpha = 0.95 * k; c.beginPath();
    const th = x => 0.25 + 0.75 * taper(x + 60);
    for (let x = fa; x < fb; x += 20) c.lineTo(x, groundAt(x) - 10 * th(x));
    c.lineTo(fb, groundAt(fb) - 10);
    for (let x = fb; x > fa; x -= 20) c.lineTo(x, groundAt(x) + 12 * th(x));
    c.lineTo(fa, groundAt(fa) + 12 * th(fa)); c.closePath(); c.fillStyle = '#f6faff'; c.fill();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2.5; c.beginPath();
    for (let x = fa; x < fb; x += 20) c.lineTo(x, groundAt(x) - 9 * th(x));
    c.stroke();
    c.strokeStyle = '#b7cbe8'; c.lineWidth = 3; c.beginPath();
    for (let x = fa; x < fb; x += 20) c.lineTo(x, groundAt(x) + 11 * th(x));
    c.stroke();
  }
  // 2. the powder cloud trailing back up the slope (soft and see-through)
  c.globalAlpha = 1;
  for (let i = 0, nt = few ? 7 : 12; i < nt; i++) {
    const u = (i + hash(i * 1.3)) / nt, x = F - 140 - u * Math.max(0, tail - 140) + Math.sin(t * 1.3 + i) * 8;
    if (x < x0 - 30 || x < lo || x > hi) continue;
    const h = mtAvH(F - x, hf) * taper(x), r = 30 + h * 0.6 + hash(i * 4.1) * 18, y = groundAt(x) - h * 0.7 - 8 - Math.sin(t * 1.7 + i * 2) * 5;
    const gr = c.createRadialGradient(x, y, 0, x, y, r), a = (0.62 * k * (1 - u * 0.6)).toFixed(3);
    gr.addColorStop(0, `rgba(244,248,255,${a})`); gr.addColorStop(0.55, `rgba(236,243,253,${(a * 0.55).toFixed(3)})`); gr.addColorStop(1, 'rgba(236,243,253,0)');
    c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 4; i++) {   // and a big powder plume boiling up over the head
    const d = 40 + i * 70 + Math.sin(t * 1.1 + i) * 10, x = F - d;
    if (x < x0 || x < lo || x > hi) continue;
    const h = mtAvH(d, hf), r = 60 + 22 * i + Math.sin(t * 2 + i * 1.7) * 8, y = groundAt(x) - h * (1.05 + 0.12 * i) - 10;
    const gr = c.createRadialGradient(x, y, 0, x, y, r), a = (0.5 * k * clamp(t * 2, 0, 1)).toFixed(3);
    gr.addColorStop(0, `rgba(246,250,255,${a})`); gr.addColorStop(0.6, `rgba(236,243,253,${(a * 0.5).toFixed(3)})`); gr.addColorStop(1, 'rgba(236,243,253,0)');
    c.fillStyle = gr; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // 3. the wall itself: a solid core (so there are no gaps), then billows rolling up and over its top, leaning forward
  // at the crest like a breaking wave, with a big rolling ball of snow at the nose. Drawn in passes: a dark blue outline,
  // the shady side, the snow, the light.
  const ca = Math.max(x0, lo), cb = Math.min(F + 12, hi), cs = Math.max(12, (cb - ca) / 150);
  if (cb > ca) {   // (the river of snow behind the head: its top churns)
    const top = x => groundAt(x) - mtAvH(F - x, hf) * 0.78 * taper(x) + (Math.sin(x * 0.045 + t * 5) * 3 + Math.sin(x * 0.11 - t * 7) * 2) * taper(x);
    c.globalAlpha = solid; c.fillStyle = '#d6e2f3'; c.beginPath();
    for (let x = ca; x < cb; x += cs) c.lineTo(x, top(x));
    c.lineTo(cb, top(cb));
    for (let x = cb; x > ca; x -= cs * 1.5) c.lineTo(x, groundAt(x) + 12);
    c.lineTo(ca, groundAt(ca) + 12); c.closePath(); c.fill();
    c.lineJoin = 'round';
    for (const [col, lw, oy] of [['#7f98c2', 3.2, 0], ['#ffffff', 2, 2]]) {
      c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
      for (let x = ca; x < Math.min(cb, F - 60); x += cs) c.lineTo(x, top(x) + oy);
      c.stroke();
    }
    c.lineJoin = 'miter';
  }
  c.globalAlpha = solid;
  let nb = 0;
  const nh = few ? 22 : 36;
  for (let i = 0; i < nh; i++) {
    const ph = (t * (0.7 + 0.5 * hash(i * 2.3)) + hash(i * 7.1)) % 1, reach = 30 + 240 * Math.pow(hash(i * 1.7), 1.4);
    const d = Math.min(-4 + ph * reach, tail + 10);
    const h = mtAvH(d, hf) * taper(F - d), r = (15 + 22 * hash(i * 9.1)) * (0.65 + 0.45 * Math.sin(Math.min(1, ph * 1.6) * 1.5708)) * (0.5 + 0.5 * Math.min(1, h / hf * 1.5));
    const vf = clamp(hash(i * 5.3) * 0.8 + ph * 0.35, 0, 1), x = F - d + vf * Math.min(h, 120) * 0.16;
    if (x < lo || x > hi || x < x0 - 10) continue;
    MT_AV[nb * 3] = x; MT_AV[nb * 3 + 1] = groundAt(x) - r * 0.55 - Math.max(0, h - r * 1.1) * vf; MT_AV[nb * 3 + 2] = r; nb++;
  }
  const big = Math.min(hf * 0.36, 50), nx = F - big * 0.5, ny = groundAt(nx) - big * 0.85;   // the big rolling ball at the nose
  if (nx > lo && nx < hi + 60 && nb < 40) { MT_AV[nb * 3] = nx; MT_AV[nb * 3 + 1] = ny; MT_AV[nb * 3 + 2] = big; nb++; }
  for (const [col, ox, oy, s, add] of [['#6f88b6', 0.05, 0.08, 1, 2.6], ['#9db3d6', 0.13, 0.17, 1, 0], ['#f3f7fd', 0, 0, 0.98, 0], ['#ffffff', -0.3, -0.34, 0.48, 0]]) {
    c.fillStyle = col; c.beginPath();
    for (let j = 0; j < nb; j++) { const r = MT_AV[j * 3 + 2] * s + add, px = MT_AV[j * 3] + MT_AV[j * 3 + 2] * ox, py = MT_AV[j * 3 + 1] + MT_AV[j * 3 + 2] * oy; c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2); }
    c.fill();
  }
  c.strokeStyle = '#a6bbdd'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath();   // curls of snow churning round
  for (let j = 0; j < nb; j += 4) { const r = MT_AV[j * 3 + 2], a = t * 5 + j; c.moveTo(MT_AV[j * 3] + Math.cos(a) * r * 0.55, MT_AV[j * 3 + 1] + Math.sin(a) * r * 0.55); c.arc(MT_AV[j * 3], MT_AV[j * 3 + 1], r * 0.55, a, a + 1.9); }
  if (nx > lo && nx < hi + 60) { const a = t * 7; c.moveTo(nx + Math.cos(a) * big * 0.62, ny + Math.sin(a) * big * 0.62); c.arc(nx, ny, big * 0.62, a, a + 2.6); }
  c.stroke(); c.lineCap = 'butt';
  const hy = groundAt(F) - hf * 0.45;   // a little snow dust hanging round the head
  if (F > lo - 200 && F - 300 < hi) glow(c, F - 40, hy, hf * 1.6, '240,246,255', 0.28);
  if (F > lo - 160 && F < hi + 160) {
    // 4. snow blocks (and a few rocks) thrown ahead of it, tumbling
    for (let i = 0, nn = few ? 5 : 9; i < nn; i++) {
      const ph = (t * (1 + 0.5 * hash(i * 4.4)) + hash(i * 6.2)) % 1, x = F + 6 + ph * (50 + 110 * hash(i * 2.6));
      const y0 = hf * (0.3 + 0.45 * hash(i * 2.1)), y = groundAt(x) - Math.max(5, y0 * (1 + 1.2 * ph - 2.4 * ph * ph)), s = 4 + 6 * hash(i * 8.3);
      c.save(); c.translate(x, y); c.rotate(t * 7 * (hash(i * 3.9) - 0.5) * 2 + i);
      if (i % 4 === 3) { c.fillStyle = '#6c6c78'; c.beginPath(); c.moveTo(-s, -s * 0.3); c.lineTo(-s * 0.2, -s); c.lineTo(s, -s * 0.4); c.lineTo(s * 0.7, s * 0.8); c.lineTo(-s * 0.6, s * 0.7); c.closePath(); c.fill(); }
      else { fillRR(c, -s, -s * 0.8, s * 2, s * 1.6, s * 0.35, '#b2c6e2'); fillRR(c, -s, -s * 0.8, s * 1.7, s * 1.25, s * 0.35, '#f4f8fd'); }
      c.restore();
    }
    // 5. spray flying off the crest
    c.fillStyle = '#ffffff';
    for (let i = 0, nn = few ? 14 : 30; i < nn; i++) {
      const ph = (t * (1.5 + hash(i * 5.5)) + hash(i * 6.7)) % 1, d0 = 10 + 120 * hash(i), sx = F - d0, sy = groundAt(sx) - mtAvH(d0, hf) * 0.95;
      const x = sx + ph * (50 + 120 * hash(i * 3.3)), y = sy - ph * (30 + 50 * hash(i * 5.1)) + ph * ph * 80, r = 1.2 + 2.4 * hash(i * 7.7) * (1 - ph * 0.4);
      c.globalAlpha = (1 - ph) * 0.9 * k; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    }
  }
  c.restore();
}

// A zombie BURIED by the avalanche: a snow mound over the lower half of it (z.x, z.y = its feet, z.w, z.h = its size).
// z.buried = seconds left: it shrinks away in the last 0.3 s. Draw it after the zombie.
function drawBuried(c, z) {
  const s = clamp((+z.buried || 0) / 0.3, 0, 1);
  if (!(s > 0)) return;
  const hw = ((z.w || 30) * 0.5 + 12) * (0.8 + 0.2 * s), h = ((z.h || 56) * 0.56 + 4) * s, x = z.x, y = z.y + 3, k = slopeAt(x);
  const by = dx => y + k * dx;   // the ground under it (on the slope the left side is higher)
  c.fillStyle = '#a9bedc'; c.beginPath(); c.moveTo(x - hw - 3, by(-hw - 3) + 2);   // its shady side
  c.bezierCurveTo(x - hw * 0.9, y - h * 1.25 + 3, x + hw * 1.05, y - h * 1.25 + 4, x + hw + 6, by(hw + 6) + 2); c.closePath(); c.fill();
  c.fillStyle = '#f1f6fc'; c.beginPath(); c.moveTo(x - hw - 2, by(-hw - 2));
  c.bezierCurveTo(x - hw * 0.95, y - h * 1.3, x + hw * 0.85, y - h * 1.3, x + hw + 1, by(hw + 1) - 2); c.closePath(); c.fill();
  const lump = Math.min(hw, h);   // lumpy top
  circle(c, x - hw * 0.38, y - h * 0.72, lump * 0.3); circle(c, x + hw * 0.12, y - h * 0.86, lump * 0.33); circle(c, x + hw * 0.5, y - h * 0.55, lump * 0.26);
  c.fillStyle = 'rgba(255,255,255,.95)'; c.beginPath(); c.ellipse(x - hw * 0.25, y - h * 0.8, hw * 0.28, Math.max(1, h * 0.1), -0.25, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#e4edf8';   // clumps thrown round it
  for (const [dx, r] of [[-hw - 9, 3.2], [hw + 10, 3.8], [hw + 17, 2.4]]) { c.beginPath(); c.arc(x + dx, by(dx) - r * 0.4, r * s, 0, Math.PI * 2); c.fill(); }
}

// ---- Shop pictures (240x96, the same size as the gun pictures) --------------------------------------
function makeFortIcons() {
  const make = (id, draw) => {
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 96;
    const c = cv.getContext('2d'); draw(c); FORT_ICON[id] = cv; FORT_ICON_URL[id] = cv.toDataURL();
  };
  const onGround = (c, s) => { c.translate(120, 90); c.scale(s, s); c.translate(0, -GROUND); };
  for (const k of ['wood', 'stone', 'steel']) make(k, c => { onGround(c, 0.72); drawWall(c, 0, k, 56, 104, 1, -1, 0, 0); });
  for (const k of ['mg', 'xbow', 'gl40', 'minigun', 'cannon', 'missile', 'nest', 'flame', 'sniper', 'tesla', 'railgun', 'cryo']) make(k, c => {
    const long = k === 'sniper' || k === 'railgun';   // the two long ones a bit smaller and further left, so they fit the card
    onGround(c, long ? 1.4 : 1.55); fillRR(c, -32, GROUND - 6, 64, 8, 3, '#a8784a'); drawTurret(c, long ? -12 : 0, GROUND - 6, k, 1, -0.12, 0, false, k === 'tesla' ? TG_ICON_T : 0.3);
  });
  for (const k of ['spike', 'slime', 'mines', 'quick', 'fence']) make(k, c => { onGround(c, k === 'mines' || k === 'fence' ? 1.35 : 1.6); c.translate(0, k === 'slime' || k === 'quick' ? -8 : k === 'fence' ? -2 : 0); drawTrap(c, 0, k, 1, null, 0.4); });
  make('rocks', c => { onGround(c, 1.02); drawBoulderPile(c, 0, 1, 1, 0.4); });   // the Boulder Pile (Mountain Peak)
  make('rod', c => { onGround(c, 0.5); if (typeof drawLightningRod === 'function') drawLightningRod(c, 0, 1, 0.6, 0); });   // the Lightning Rod (Florida Swamp, v0.34)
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

// ==== THE SUPER FORTRESS (the final level) =========================================================================
// The final wall, the power plant (many generators), gun bunkers, the fortress's own flags, searchlights, and the
// ALLIED AIR SUPPORT. Everything stands on GROUND, the zombies come from the right. Lamps that light up at night take an
// optional last argument night (0..1); left out, they read G.night. sf* = little helpers for this section only.
const TITAN_W = 76, TITAN_H = 170;   // the final wall: x = its middle; the walkway on top is flat at GROUND - TITAN_H
const SF_BITES = [[68, 26, 22], [118, 24, 18], [34, 18, 14]];   // chunks blown out of its front: [y below the top, height, depth]
const SF_HOLES = [[-18, 42, 9], [-4, 146, 9], [-26, 124, 7]];   // holes in its face: [x from the middle, y below the top, size]
function sfNight(n) { return n === undefined || n === null ? (G.night || 0) : n; }
function sfStripes(c, x, y, w, h, k) {   // yellow and black warning stripes filling a box
  k = k || 8;
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = '#ffd23f'; c.fillRect(x, y, w, h); c.fillStyle = '#1a1a1e';
  for (let i = -h; i < w; i += k * 2) poly(c, [x + i, y + h, x + i + k, y + h, x + i + k + h, y, x + i + h, y]);
  c.restore();
}
function sfRivet(c, x, y) { circle(c, x, y, 1.8, '#4a525c'); circle(c, x - 0.5, y - 0.6, 0.75, '#d6dde6'); }
function sfBag(c, bx, by, w, col) { fillRR(c, bx - w / 2, by - 7, w, 8, 4, col); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(bx - w / 2 + 3, by - 2, w - 6, 1.5); }
// A coil of razor wire seen end on: middle (cx, cy), radius r.
function sfWire(c, cx, cy, r) {
  c.save(); c.strokeStyle = '#7e868f'; c.lineWidth = 1.2; c.beginPath();
  for (let j = 0; j < 5; j++) {
    const a = j * 1.26, ex = cx + Math.cos(a * 2.3) * r * 0.24, ey = cy + Math.sin(a * 2.3) * r * 0.24;
    c.moveTo(ex + Math.cos(a) * r * 0.9, ey + Math.sin(a) * r * 0.9); c.ellipse(ex, ey, r * 0.9, r * 0.62, a, 0, Math.PI * 2);
  }
  c.stroke();
  c.strokeStyle = '#d2d8e0'; c.lineWidth = 1; c.beginPath();   // the barbs
  for (let j = 0; j < 9; j++) {
    const a = j * 0.7 + hash(cx + j) * 0.5, d = r * (0.75 + hash(j * 3.1 + cx) * 0.3), px = cx + Math.cos(a) * d, py = cy + Math.sin(a) * d * 0.85;
    c.moveTo(px - 1.7, py - 1.7); c.lineTo(px + 1.7, py + 1.7); c.moveTo(px + 1.7, py - 1.7); c.lineTo(px - 1.7, py + 1.7);
  }
  c.stroke(); c.restore();
}
// The fortress's badge: a red shield with a fortress crown on top and a lightning bolt. (x, y) = its middle, s = scale (1 = 28 x 36).
function sfEmblem(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(-12, -16);
  for (const [px, py] of [[-7, -16], [-7, -12.5], [-2.5, -12.5], [-2.5, -16], [2.5, -16], [2.5, -12.5], [7, -12.5], [7, -16], [12, -16], [12, 0]]) c.lineTo(px, py);
  c.quadraticCurveTo(12, 10, 0, 17); c.quadraticCurveTo(-12, 10, -12, 0); c.closePath();
  c.lineJoin = 'round'; c.strokeStyle = '#f4f1e8'; c.lineWidth = 4; c.stroke();
  c.fillStyle = '#d8402f'; c.fill();
  c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, -17, 13, 35); c.restore();
  poly(c, [3.5, -11, -6, 2, -0.5, 2, -3.5, 12.5, 7, -2.5, 1.5, -2.5, 5.5, -11], '#ffd23f');
  c.strokeStyle = '#6a1a10'; c.lineWidth = 1; c.stroke();
  c.restore();
}
// A floodlight head at (x, y) pointing along ang. And a soft light cone ('lighter' blend; the caller sets it).
function sfLamp(c, x, y, ang, on) {
  c.save(); c.translate(x, y); c.rotate(ang);
  fillRR(c, -9, -7, 17, 14, 3, '#4a4f5a'); fillRR(c, 6, -8.5, 5, 17, 2, '#30343c');
  fillRR(c, 8.5, -6.5, 2.5, 13, 1, on ? '#fff6d0' : '#8a909a');
  c.restore();
}
function sfCone(c, x, y, ang, len, spread, a, rgb) {
  rgb = rgb || '255,244,200';
  const ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len, px = -Math.sin(ang), py = Math.cos(ang), w0 = Math.min(5, spread * 0.1);
  const gr = c.createLinearGradient(x, y, ex, ey);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(0.55, `rgba(${rgb},${a * 0.4})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = gr; c.beginPath(); c.moveTo(x + px * w0, y + py * w0); c.lineTo(ex + px * spread, ey + py * spread);
  c.lineTo(ex - px * spread, ey - py * spread); c.lineTo(x - px * w0, y - py * w0); c.fill();
}

// ---- 1. THE FINAL WALL --------------------------------------------------------------------------------------------
// TITAN_W (76) wide, TITAN_H (170) tall, x = its middle, feet on GROUND, the front (right) faces the zombies. Reinforced
// concrete, riveted steel armour down the front, a flat steel walkway on top (players stand on it) with a railing at the
// back, warning stripes, floodlights, spikes and razor wire. hpK 1 = new .. 0 = wrecked: cracks, holes, chunks blown out
// of the front (the top stays flat), under 0.4 smoke, sparks, bent spikes and armour hanging off. hpK <= 0: a pile of
// rubble and twisted steel about 40 tall. flash (true or 0..1) = drawn lighter for a moment when it's hit.
function sfTitanPath(c, x0, x1, top, g, bites) {
  c.beginPath(); c.moveTo(x0, g); c.lineTo(x0, top); c.lineTo(x1, top);
  for (const [by, bh, dep] of SF_BITES.slice(0, bites).sort((p, q) => p[0] - q[0])) {
    const y = top + by;
    c.lineTo(x1, y - bh / 2); c.lineTo(x1 - dep * 0.6, y - bh * 0.35); c.lineTo(x1 - dep, y - bh * 0.05);
    c.lineTo(x1 - dep * 0.7, y + bh * 0.3); c.lineTo(x1 - dep * 0.25, y + bh * 0.38); c.lineTo(x1, y + bh / 2);
  }
  c.lineTo(x1, g); c.closePath();
}
function drawTitanWall(c, x, hpK, t, flash, night) {
  const g = GROUND;
  if (!(hpK > 0)) { sfTitanRubble(c, x, t); return; }
  night = sfNight(night);
  const k = Math.min(1, hpK), dmg = 1 - k, x0 = x - TITAN_W / 2, x1 = x + TITAN_W / 2, top = g - TITAN_H;
  const fl = flash === true ? 0.6 : Math.min(0.85, +flash || 0), bites = k < 0.2 ? 3 : k < 0.4 ? 2 : k < 0.6 ? 1 : 0;
  const lampOK = k >= 0.22, flick = k < 0.4 && hash(Math.floor(t * 13) + x) < 0.35;
  c.save();
  c.translate(x, g); c.rotate(-dmg * dmg * 0.018); c.translate(-x, -g);   // it leans back a little as it gets smashed
  c.fillStyle = 'rgba(20,16,12,.35)'; c.beginPath(); c.ellipse(x + 6, g, 62, 7, 0, 0, Math.PI * 2); c.fill();
  // The body, clipped to its outline so the blown-out chunks show.
  c.save(); sfTitanPath(c, x0, x1, top, g, bites); c.clip();
  c.fillStyle = '#a29e93'; c.fillRect(x0, top, TITAN_W, TITAN_H);
  for (let y = top + 52; y < g - 40; y += 40) { c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(x0, y, TITAN_W, 2); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x0, y + 2, TITAN_W, 1.5); }
  for (let r = 0; r < 6; r++) for (let i = 0; i < 3; i++) circle(c, x0 + 8 + i * 16 + (r % 2) * 8, top + 30 + r * 20, 1.3, 'rgba(70,64,58,.45)');
  c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x0, top, 6, TITAN_H);
  for (const by of [top + 60, top + 112]) {   // two riveted steel belts
    c.fillStyle = '#6e7884'; c.fillRect(x0, by, TITAN_W, 8); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x0, by, TITAN_W, 1.5);
    for (let i = 0; i < 6; i++) sfRivet(c, x0 + 6 + i * 12, by + 4.5);
  }
  sfEmblem(c, x - 12, top + 87, 0.9);
  for (let i = 0; i < 3; i++) {   // the steel armour plates down the front
    const py = top + 17 + i * 39, px = x1 - 24;
    if (i === 1 && k < 0.5) {   // torn off: only the bolt holes are left
      c.fillStyle = 'rgba(40,36,32,.3)'; c.fillRect(px, py, 24, 38);
      for (const [rx, ry] of [[5, 5], [19, 5], [5, 33], [19, 33]]) circle(c, px + rx, py + ry, 1.6, '#2a2622');
      continue;
    }
    if (i === 0 && k < 0.3) continue;   // bent off (drawn below, sticking out)
    fillRR(c, px, py, 24, 38, 2, i % 2 ? '#78828e' : '#86909c');
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(px + 1, py + 1, 2, 36); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(px, py + 36, 24, 2);
    for (const [rx, ry] of [[5, 5], [19, 5], [5, 19], [19, 19], [5, 33], [19, 33]]) sfRivet(c, px + rx, py + ry);
  }
  sfStripes(c, x0, top + 9, TITAN_W, 8, 7);
  sfStripes(c, x0, g - 36, TITAN_W, 20, 9);
  if (k < 0.6) for (const [sx, sy, r] of [[x1 - 6, top + 68, 30], [x1 - 4, top + 118, 26], [x - 10, top + 40, 22]].slice(0, k < 0.2 ? 3 : k < 0.4 ? 2 : 1)) {   // scorch marks
    const gr = c.createRadialGradient(sx, sy, 0, sx, sy, r); gr.addColorStop(0, 'rgba(30,24,20,.6)'); gr.addColorStop(1, 'rgba(30,24,20,0)');
    c.fillStyle = gr; c.fillRect(sx - r, sy - r, r * 2, r * 2);
  }
  const holes = k < 0.25 ? 3 : k < 0.45 ? 2 : k < 0.7 ? 1 : 0;
  for (let i = 0; i < holes; i++) {   // holes punched in: broken concrete, rusty rebar across them
    const [hx, hy, s] = SF_HOLES[i], cx = x + hx, cy = top + hy, out = [], inn = [];
    for (let j = 0; j < 9; j++) { const a = j / 9 * Math.PI * 2, r = s * (0.75 + hash(i * 9 + j + x) * 0.5); out.push(cx + Math.cos(a) * r * 1.25, cy + Math.sin(a) * r); inn.push(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.62); }
    poly(c, out, '#5f5a51'); poly(c, inn, '#1e1c1a');
    c.strokeStyle = '#9a5a32'; c.lineWidth = 1.4; c.beginPath();
    c.moveTo(cx - s, cy - s * 0.3); c.lineTo(cx + s, cy - s * 0.2); c.moveTo(cx - s * 0.9, cy + s * 0.3); c.quadraticCurveTo(cx, cy + s * 0.65, cx + s * 0.9, cy + s * 0.2);
    c.moveTo(cx - s * 0.25, cy - s * 0.8); c.lineTo(cx - s * 0.35, cy + s * 0.8); c.moveTo(cx + s * 0.45, cy - s * 0.75); c.lineTo(cx + s * 0.4, cy + s * 0.7);
    c.stroke();
  }
  if (dmg > 0.1) {   // cracks running back from the front
    c.strokeStyle = 'rgba(30,26,24,.65)'; c.lineWidth = 1.3; c.beginPath();
    for (let i = 0; i < Math.ceil(dmg * 6); i++) {
      let cx = x1 - 2, cy = top + 26 + i * 21 + hash(i + x) * 8;
      c.moveTo(cx, cy);
      for (let j = 0; j < 5; j++) {
        cx -= 4 + hash(i * 5 + j) * 7; cy += (hash(i * 3 + j + x) - 0.45) * 12; c.lineTo(cx, cy);
        if (j === 2) { c.moveTo(cx, cy); c.lineTo(cx - 5, cy + 8); c.moveTo(cx, cy); }
      }
    }
    c.stroke();
  }
  if (fl > 0) { c.fillStyle = `rgba(255,255,255,${fl})`; c.fillRect(x0, top, TITAN_W, TITAN_H); }
  c.restore();
  sfTitanPath(c, x0, x1, top, g, bites); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; c.stroke();
  if (bites) {   // rebar sticking out of the blown-out chunks
    c.strokeStyle = '#94562e'; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i < bites; i++) {
      const [by, bh, dep] = SF_BITES[i];
      for (let j = 0; j < 3; j++) { const ry = top + by - bh * 0.3 + j * bh * 0.3; c.moveTo(x1 - dep * 0.85, ry); c.quadraticCurveTo(x1 - dep * 0.3, ry + (j - 1) * 3, x1 + 3 + j * 2, ry + (hash(j + i * 4) - 0.5) * 10); }
    }
    c.stroke();
  }
  // The walkway on top (flat at top), the railing at the back and a floodlight mast.
  fillRR(c, x0 - 5, top, TITAN_W + 10, 9, 2, '#5a626e');
  c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(x0 - 4, top, TITAN_W + 8, 1.8);
  c.fillStyle = '#454c56'; for (let i = 0; i < 10; i++) c.fillRect(x0 - 1 + i * 8.5, top + 3.5, 4, 2);
  if (fl > 0) { c.fillStyle = `rgba(255,255,255,${fl})`; c.fillRect(x0 - 5, top, TITAN_W + 10, 9); }
  c.fillStyle = '#4a4e58'; c.fillRect(x0 + 4, top - 50, 4, 50);
  c.fillStyle = '#c99a1c'; for (const px of [x0 - 3, x0 + 13, x0 + 29]) c.fillRect(px, top - 24, 3.5, 24);
  fillRR(c, x0 - 4, top - 27, 37, 4.5, 2, '#ffd23f'); c.fillStyle = '#e0b42a'; c.fillRect(x0 - 3, top - 14, 35, 3);
  sfLamp(c, x0 + 8, top - 52, 0.18, night > 0.02 && !flick);
  // Razor wire on an outrigger at the top front.
  c.strokeStyle = '#4e5660'; c.lineWidth = 3; c.beginPath(); c.moveTo(x1 + 2, top + 14); c.lineTo(x1 + 18, top - 12); c.stroke();
  sfWire(c, x1 + 13, top - 9, 9);
  // Spikes down the front (gone where a chunk is blown out, bent when it's badly hurt).
  [48, 72, 96, 142].forEach((sy, i) => {
    if (SF_BITES.slice(0, bites).some(([by, bh]) => Math.abs(sy - by) < bh / 2 + 5)) return;
    c.save(); c.translate(x1, top + sy); c.rotate(k < 0.4 && i % 2 === 0 ? 0.6 : 0);
    fillRR(c, -3, -6, 7, 12, 2, '#4e5660');
    poly(c, [3, -5, 26, 0, 3, 5], '#c8d0da'); poly(c, [3, 0, 26, 0, 3, 5], '#8a94a0');
    c.restore();
  });
  // A floodlight on the front (smashed when it's nearly gone).
  c.fillStyle = '#3a3e48'; c.fillRect(x1 - 1, top + 28, 8, 4);
  if (lampOK) sfLamp(c, x1 + 9, top + 31, 0.45, night > 0.02 && !flick);
  else { c.save(); c.translate(x1 + 7, top + 31); c.rotate(1.35); fillRR(c, -3, -6, 15, 12, 3, '#3a3e46'); c.restore(); }
  if (k < 0.3) {   // an armour plate bent off the front
    c.save(); c.translate(x1 - 2, top + 55); c.rotate(0.6);
    fillRR(c, -22, -38, 24, 38, 2, '#7e8894'); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-22, -38, 24, 5);
    for (const [rx, ry] of [[-17, -33], [-3, -33], [-17, -19], [-3, -19]]) sfRivet(c, rx, ry);
    c.restore();
  }
  // The footing, and a stack of razor wire coils along the foot of the front.
  fillRR(c, x0 - 8, g - 14, TITAN_W + 16, 14, 3, '#858177');
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x0 - 7, g - 14, TITAN_W + 14, 2); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x0 - 8, g - 4, TITAN_W + 16, 4);
  sfWire(c, x1 + 17, g - 11, 11); sfWire(c, x1 + 39, g - 10, 10); sfWire(c, x1 + 28, g - 28, 10);
  if (k < 0.4) {   // smoke pouring out and sparks
    for (let i = 0; i < 5; i++) { const ph = (t * 0.5 + i / 5) % 1; circle(c, x1 - 12 - ph * 16 + Math.sin(ph * 6 + i) * 4, top + 62 - ph * 120, 6 + ph * 16, `rgba(48,44,48,${(1 - ph) * 0.5})`); }
    const fr = Math.floor(t * 18);
    if (hash(fr + x * 0.31) < 0.55) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#ffe08a'; c.lineWidth = 1.6; c.beginPath();
      const sx = x1 - 4 - hash(fr * 1.7) * 14, sy = top + 30 + hash(fr * 2.3) * 110;
      for (let j = 0; j < 5; j++) { const a = (hash(j + fr) - 0.5) * 2.6; c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * 13, sy + Math.sin(a) * 13); }
      c.stroke(); glow(c, sx, sy, 16, '255,220,120', 0.6); c.restore();
    }
  }
  if (night > 0.02 && !flick) {   // the floodlights' beams out over the field
    c.save(); c.globalCompositeOperation = 'lighter';
    sfCone(c, x0 + 19, top - 50, 0.2, 540, 120, 0.26 * night); glow(c, x0 + 19, top - 50, 26, '255,244,200', 0.8 * night);
    if (lampOK) { sfCone(c, x1 + 20, top + 36, 0.5, 280, 80, 0.3 * night); glow(c, x1 + 20, top + 36, 22, '255,244,200', 0.8 * night); }
    c.restore();
  }
  c.restore();
}
// What's left of the final wall: a broken stump, concrete chunks, twisted rebar and bent armour, still smoking.
function sfTitanRubble(c, x, t) {
  const g = GROUND;
  c.fillStyle = 'rgba(20,14,10,.38)'; c.beginPath(); c.ellipse(x, g, 72, 7, 0, 0, Math.PI * 2); c.fill();
  poly(c, [x - 64, g, x - 50, g - 12, x - 36, g - 18, x + 36, g - 20, x + 50, g - 13, x + 66, g], '#6e6a62');   // the heap of broken concrete
  for (let i = 0; i < 3; i++) { const ph = (t * 0.3 + i / 3) % 1; circle(c, x - 6 + ph * 14 + Math.sin(ph * 5 + i) * 5, g - 36 - ph * 90, 7 + ph * 16, `rgba(60,56,60,${(1 - ph) * 0.4})`); }
  const stump = [x - 38, g, x - 38, g - 30, x - 31, g - 38, x - 24, g - 29, x - 15, g - 41, x - 8, g - 27, x + 2, g - 34, x + 10, g - 21, x + 19, g - 27, x + 28, g - 14, x + 38, g - 18, x + 38, g];
  c.save(); poly(c, stump, '#9a968b'); c.clip();
  sfStripes(c, x - 38, g - 24, TITAN_W, 12, 9);
  const gr = c.createLinearGradient(0, g - 42, 0, g); gr.addColorStop(0, 'rgba(30,24,20,.2)'); gr.addColorStop(1, 'rgba(30,24,20,0)');
  c.fillStyle = gr; c.fillRect(x - 40, g - 42, 80, 42);
  c.restore();
  poly(c, stump); c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = '#8a4e2a'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();   // twisted rebar
  for (const [bx, by, cx, cy, ex, ey] of [[-26, -30, -30, -48, -20, -56], [-14, -38, -12, -54, -24, -62], [-2, -30, 4, -46, -6, -52], [6, -30, 12, -44, 22, -46], [16, -24, 18, -38, 10, -44]]) {
    c.moveTo(x + bx, g + by); c.quadraticCurveTo(x + cx, g + cy, x + ex, g + ey);
  }
  c.stroke(); c.lineCap = 'butt';
  const chunk = (px, py, s, rot, col) => { c.save(); c.translate(px, py); c.rotate(rot); poly(c, [-s, s * 0.45, -s * 0.6, -s * 0.6, s * 0.3, -s * 0.75, s, -s * 0.1, s * 0.7, s * 0.5], col); c.restore(); };
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1, d = hash(i * 2.3 + x), px = x + side * (14 + d * 46), s = 5 + hash(i * 3.7 + x) * 9;
    chunk(px, g - s * 0.45 - (1 - d) * 14, s, (hash(i * 5.1) - 0.5) * 2, shade('#a29e93', (hash(i) - 0.5) * 0.35));
  }
  for (const [px, py, rot, col] of [[x + 30, g - 16, -0.7, '#7e8894'], [x - 44, g - 11, 0.25, '#86909c']]) {   // bent armour plates
    c.save(); c.translate(px, py); c.rotate(rot);
    fillRR(c, -12, -15, 24, 30, 2, col); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(-12, 9, 24, 6);
    sfRivet(c, -7, -10); sfRivet(c, 7, -10); sfRivet(c, -7, 6); sfRivet(c, 7, 6);
    c.restore();
  }
  c.save(); c.translate(x + 52, g - 4); c.rotate(0.2); poly(c, [-10, -4, 12, 0, -10, 4], '#a8b0ba'); c.restore();   // a snapped spike
  chunk(x + 12, g - 8, 9, 0.4, '#8e8a80'); chunk(x - 18, g - 7, 8, -0.3, '#9a968b');
  c.save(); c.globalCompositeOperation = 'lighter';   // embers
  for (let i = 0; i < 4; i++) { const on = Math.sin(t * (5 + i) + i * 2) > 0; if (on) { const ex = x - 20 + i * 13, ey = g - 6 - hash(i + x) * 8; circle(c, ex, ey, 1.6, '#ffb050'); glow(c, ex, ey, 7, '255,140,50', 0.5); } }
  c.restore();
}

// ---- 2. THE POWER PLANT --------------------------------------------------------------------------------------------
// A row of power generators between x0 and x1 (4 to 6, about 58 px each), a control hut at the back (left, 56 px), two
// pylons with power lines, thick cables along the ground (the last one runs about 26 px past x1 towards the walls).
// hpK 1..0: the generators blow one by one from the front (right) to the back; the last one stays until hpK = 0. A blown
// one is a smoking black wreck with embers and sparks. hurt 0..1 (optional) flashes the ones still running.
// Returns { n, w, xs } (sfPlantUnits): how many, how wide each slot is and their middles (for explosions when one blows).
function sfPlantUnits(x0, x1) {
  const hut = 56, n = clamp(Math.round((x1 - x0 - hut) / 58), 4, 6), w = (x1 - x0 - hut) / n;
  return { n, w, hut, xs: Array.from({ length: n }, (_, i) => x0 + hut + w * (i + 0.5)) };
}
function sfPylon(c, x, h) {   // a steel lattice pylon, h tall, with two crossarms
  const g = GROUND, top = g - h, n = 7;
  c.strokeStyle = '#5a616b'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 16, g); c.lineTo(x - 4, top + 8); c.lineTo(x + 4, top + 8); c.lineTo(x + 16, g); c.stroke();
  c.lineWidth = 1.2; c.beginPath();
  for (let i = 0; i < n; i++) {
    const ya = g - i * (h - 8) / n, yb = g - (i + 1) * (h - 8) / n, wa = 16 - 12 * i / n, wb = 16 - 12 * (i + 1) / n;
    c.moveTo(x - wa, ya); c.lineTo(x + wb, yb); c.moveTo(x + wa, ya); c.lineTo(x - wb, yb); c.moveTo(x - wb, yb); c.lineTo(x + wb, yb);
  }
  c.stroke();
  for (const [ay, aw] of [[top + 14, 24], [top + 34, 17]]) {
    fillRR(c, x - aw, ay - 2, aw * 2, 4, 1, '#4e555f');
    for (const s of [-1, 1]) fillRR(c, x + s * aw - 1.5, ay + 1, 3, 6, 1, '#e8e4d8');
  }
  poly(c, [x - 4, top + 8, x, top - 2, x + 4, top + 8], '#4e555f');
  const on = Math.sin(G.t * 3 + x) > 0.3; circle(c, x, top - 3, 2.2, on ? '#ff4a3a' : '#5a1a14');
  if (on) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, top - 3, 10, '255,74,58', 0.6); c.restore(); }
}
function sfHut(c, x0, t, night) {   // the control hut: screens, blinking panel, an antenna, a door with a HIGH VOLTAGE sign
  const g = GROUND, top = g - 62;
  fillRR(c, x0, top, 50, 62, 3, '#8b887e'); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x0 + 41, top, 9, 62);
  c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x0, top + 30, 50, 1.5);
  fillRR(c, x0 - 3, top - 5, 56, 7, 2, '#6a675f');
  for (const ix of [x0 + 12, x0 + 22]) fillRR(c, ix - 2, top - 11, 4, 7, 1.5, '#e8e4d8');
  c.fillStyle = '#4a4e58'; c.fillRect(x0 + 42, top - 30, 2, 26);
  const bl = Math.sin(t * 4) > 0.4; circle(c, x0 + 43, top - 31, 2.2, bl ? '#ff4a3a' : '#6a1a14');
  c.save(); c.translate(x0 + 33, top - 9); c.rotate(-0.5); c.fillStyle = '#c8ccd4'; c.beginPath(); c.ellipse(0, 0, 7, 3.5, 0, Math.PI, Math.PI * 2); c.fill(); c.restore();
  c.fillStyle = '#4a4e58'; c.fillRect(x0 + 32, top - 8, 2, 4);
  fillRR(c, x0 + 5, top + 9, 30, 18, 2, '#5d5a52'); fillRR(c, x0 + 7, top + 11, 26, 14, 1.5, '#0e1a14');
  c.strokeStyle = '#5aff8a'; c.lineWidth = 1.2; c.beginPath();
  for (let i = 0; i <= 24; i++) { const px = x0 + 8 + i, py = top + 18 + Math.sin(t * 6 + i * 0.7) * 3.5; i ? c.lineTo(px, py) : c.moveTo(px, py); }
  c.stroke();
  c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x0 + 20, top + 18, 26, '90,255,140', 0.12 + 0.35 * night); c.restore();
  for (let i = 0; i < 4; i++) { const on = Math.sin(t * (3 + i) + i * 2) > 0; circle(c, x0 + 9 + i * 6, top + 35, 1.8, on ? ['#7CFC4A', '#ffd23f', '#5ab0ff', '#ff4a3a'][i] : '#2a2a2e'); }
  poly(c, [x0 + 19, g - 28, x0 + 28, g - 12, x0 + 10, g - 12], '#ffd23f'); c.strokeStyle = '#1a1a1e'; c.lineWidth = 1; c.stroke();
  poly(c, [x0 + 20, g - 25, x0 + 16.5, g - 19, x0 + 19, g - 19, x0 + 18, g - 14, x0 + 22, g - 21, x0 + 19.5, g - 21], '#1a1a1e');
  fillRR(c, x0 + 33, g - 40, 13, 40, 2, '#5d6672'); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(x0 + 34, g - 39, 2, 38);
  circle(c, x0 + 36.5, g - 20, 1.4, '#c8ccd4');
}
// One generator: a steel housing with a glowing power core, cooling fins, a fan, status lights, an exhaust stack and a
// beacon. life 0..1 (under 0.5: sparks, black smoke, the core flickers orange); life < 0 = blown (sfPowerWreck).
function sfPowerUnit(c, cx, bw, t, night, life) {
  const g = GROUND, uh = 90, a = cx - bw / 2, b = cx + bw / 2, top = g - uh;
  fillRR(c, a - 4, g - 8, bw + 8, 8, 3, '#2a2c32');
  if (life < 0) { sfPowerWreck(c, cx, bw, t); return; }
  const hurt = life < 0.5, flick = hurt && hash(Math.floor(t * 12) + cx) < 0.3, pulse = 0.78 + 0.22 * Math.sin(t * 4 + cx * 0.05);
  c.fillStyle = '#2e3036'; c.fillRect(a + 6, top - 20, 8, 22); fillRR(c, a + 4, top - 23, 12, 5, 2, '#3a3d44');
  for (let i = 0; i < 3; i++) {
    const ph = (t * (hurt ? 0.9 : 0.5) + i / 3 + hash(cx)) % 1;
    circle(c, a + 10 + ph * 10, top - 26 - ph * 40, (hurt ? 5 : 3.5) + ph * (hurt ? 11 : 7), hurt ? `rgba(46,42,48,${(1 - ph) * 0.55})` : `rgba(170,175,185,${(1 - ph) * 0.28})`);
  }
  fillRR(c, a, top, bw, uh - 7, 6, '#4b5664');
  c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(a + 2, top + 4, 4, uh - 14); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(b - 8, top + 4, 6, uh - 14);
  fillRR(c, a - 2, top - 4, bw + 4, 9, 3, '#5f6d7c'); c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(a, top - 4, bw, 1.5);
  sfStripes(c, a + 2, top + 6, bw - 4, 6, 5);
  c.fillStyle = '#323a44'; for (let fx = a + 5; fx < cx - 11; fx += 4) c.fillRect(fx, top + 18, 2, 44);
  fillRR(c, cx - 9, top + 16, 18, 46, 9, '#141c24');   // the power core
  const core = flick ? '#2a3038' : hurt ? (Math.sin(t * 9) > 0 ? '#ffb03a' : '#ff6a3a') : '#4af0ff';
  c.globalAlpha = flick ? 1 : pulse; fillRR(c, cx - 6, top + 19, 12, 40, 6, core); c.globalAlpha = 1;
  if (!flick) fillRR(c, cx - 4, top + 22, 2.5, 30, 1.2, 'rgba(255,255,255,.5)');
  poly(c, [cx + 2.5, top + 24, cx - 4, top + 41, cx, top + 41, cx - 2.5, top + 55, cx + 4.5, top + 36, cx + 0.5, top + 36, cx + 3.5, top + 24], flick ? '#3a4048' : '#ffffff');
  if (!flick) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, cx, top + 39, 34, hurt ? '255,160,60' : '90,230,255', (0.2 + 0.5 * night) * pulse); c.restore(); }
  for (let i = 0; i < 3; i++) {
    const on = !flick && Math.sin(t * (2 + i * 1.3) + cx + i) > -0.2, lx = cx + Math.min(16, bw / 2 - 9), ly = top + 22 + i * 8;
    circle(c, lx, ly, 2.2, on ? ['#7CFC4A', '#ffd23f', hurt ? '#ff4a3a' : '#5ab0ff'][i] : '#1a1a1e');
  }
  circle(c, cx, g - 18, 8, '#232830');   // the fan
  c.save(); c.translate(cx, g - 18); c.rotate(t * (hurt ? 6 : 14) + cx);
  for (let i = 0; i < 3; i++) { c.rotate(Math.PI * 2 / 3); fillRR(c, -1.8, -7, 3.6, 7, 1.5, '#6a7480'); }
  c.restore(); circle(c, cx, g - 18, 2, '#8a94a0');
  const bon = Math.sin(t * 6 + cx) > 0.2, bx = b - 8;   // the beacon on top
  c.fillStyle = bon ? '#ffb02a' : '#7a4a14'; c.beginPath(); c.arc(bx, top - 4, 4, Math.PI, 0); c.fill();
  if (bon) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, bx, top - 5, 14, '255,176,42', 0.35 + 0.4 * night); c.restore(); }
  if (hurt) {   // dents, and sparks now and then
    c.fillStyle = 'rgba(30,24,20,.45)'; c.beginPath(); c.ellipse(a + bw * 0.3, top + 70, 9, 5, 0.3, 0, Math.PI * 2); c.fill();
    const fr = Math.floor(t * 18);
    if (hash(fr + cx * 0.7) < 0.55) {
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#ffe08a'; c.lineWidth = 1.6; c.beginPath();
      const sx = a + 6 + hash(fr * 1.7) * (bw - 12), sy = top + 2;
      for (let j = 0; j < 5; j++) { const an = -Math.PI / 2 + (hash(j + fr) - 0.5) * 2.4; c.moveTo(sx, sy); c.lineTo(sx + Math.cos(an) * 12, sy + Math.sin(an) * 12); }
      c.stroke(); glow(c, sx, sy, 16, '255,220,120', 0.6); c.restore();
    }
  }
}
function sfPowerWreck(c, cx, bw, t) {   // a blown generator: a torn black shell, a burst core, embers, smoke and sparks
  const g = GROUND, a = cx - bw / 2, b = cx + bw / 2;
  c.save(); c.translate(a + 9, g - 52); c.rotate(-0.55); fillRR(c, -4, -24, 8, 24, 1, '#1e1d1f'); c.restore();
  const shell = [a, g - 8, a, g - 50, a + bw * 0.18, g - 64, a + bw * 0.34, g - 47, a + bw * 0.5, g - 68, a + bw * 0.66, g - 43, a + bw * 0.82, g - 57, b, g - 38, b, g - 8];
  poly(c, shell, '#2b2826');
  c.strokeStyle = '#6e665d'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(shell[2], shell[3]);
  for (let i = 4; i < shell.length - 2; i += 2) c.lineTo(shell[i], shell[i + 1]);
  c.stroke();
  c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(a + 2, g - 46, 4, 36);
  fillRR(c, cx - 8, g - 52, 16, 36, 7, '#0e0c0c');
  c.strokeStyle = '#3a3532'; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 7, g - 44); c.lineTo(cx + 2, g - 36); c.lineTo(cx - 3, g - 24); c.moveTo(cx + 7, g - 48); c.lineTo(cx + 1, g - 40); c.stroke();
  c.save(); c.globalCompositeOperation = 'lighter';
  glow(c, cx, g - 30, 18, '255,120,40', 0.35 + 0.15 * Math.sin(t * 7 + cx));
  for (let i = 0; i < 5; i++) { if (Math.sin(t * (4 + i) + i * 1.7 + cx) < -0.1) continue; const ex = a + 6 + hash(i * 3.3 + cx) * (bw - 12), ey = g - 14 - hash(i * 7.1 + cx) * 40; circle(c, ex, ey, 1.5, '#ffb050'); }
  c.restore();
  for (let i = 0; i < 6; i++) { const ph = (t * 0.35 + i / 6 + hash(cx)) % 1; circle(c, cx + Math.sin(ph * 5 + i) * 6 + ph * 18, g - 62 - ph * 130, 7 + ph * 20, `rgba(34,32,36,${(1 - ph) * 0.55})`); }
  const fr = Math.floor(t * 14);
  if (hash(fr + cx * 0.37) < 0.3) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#ffe08a'; c.lineWidth = 1.5; c.beginPath();
    const sx = a + 8 + hash(fr * 1.3 + cx) * (bw - 16), sy = g - 50 - hash(fr * 2.1) * 12;
    for (let j = 0; j < 6; j++) { const an = -Math.PI / 2 + (hash(j * 1.9 + fr) - 0.5) * 3; c.moveTo(sx, sy); c.lineTo(sx + Math.cos(an) * 14, sy + Math.sin(an) * 14); }
    c.stroke(); glow(c, sx, sy, 18, '255,220,120', 0.55); c.restore();
  }
}
function drawPowerPlant(c, x0, x1, hpK, t, night, hurt) {
  night = sfNight(night);
  const g = GROUND, P = sfPlantUnits(x0, x1), { n, w, xs } = P, k = clamp(hpK || 0, 0, 1);
  const alive = k <= 0 ? 0 : Math.max(1, Math.ceil(k * n - 1e-6)), front = k * n - (alive - 1), bw = Math.min(62, w - 8);
  const pa = x0 + P.hut - 2, pb = (xs[n - 2] + xs[n - 1]) / 2, ph = 150, ptop = g - ph;
  sfPylon(c, pa, ph); sfPylon(c, pb, ph);
  c.strokeStyle = '#22242a'; c.lineWidth = 1.3; c.beginPath();   // the power lines
  for (const [dx, dy] of [[-24, 21], [24, 21], [-17, 41], [17, 41]]) { c.moveTo(pa + dx, ptop + dy); c.quadraticCurveTo((pa + pb) / 2 + dx, ptop + dy + 18, pb + dx, ptop + dy); }
  c.moveTo(pa - 24, ptop + 21); c.quadraticCurveTo(x0 + 14, g - 84, x0 + 12, g - 72);
  c.moveTo(pa - 17, ptop + 41); c.quadraticCurveTo(x0 + 24, g - 80, x0 + 22, g - 72);
  c.stroke();
  sfHut(c, x0, t, night);
  for (let i = 0; i < n; i++) sfPowerUnit(c, xs[i], bw, t, night, i < alive ? (i === alive - 1 ? front : 1) : -1);
  // A cable duct along the ground in front, with a thick cable from each generator (and the hut) plugged into it.
  c.strokeStyle = '#17181b'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath();
  c.moveTo(x0 + 48, g - 26); c.quadraticCurveTo(x0 + 56, g - 22, x0 + 54, g - 6);
  for (let i = 0; i < n; i++) { const sb = xs[i] + bw / 2; c.moveTo(sb - 3, g - 40); c.quadraticCurveTo(sb + 6, g - 34, sb + Math.min(3, (w - bw) / 2), g - 6); }
  c.stroke(); c.lineCap = 'butt';
  const dx0 = x0 + 44, dx1 = x1 + 26;
  fillRR(c, dx0, g - 6, dx1 - dx0, 6, 2, '#2a2d33'); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(dx0 + 2, g - 6, dx1 - dx0 - 4, 1.2);
  c.fillStyle = '#ffd23f'; for (let px = dx0 + 12; px < dx1 - 6; px += 34) c.fillRect(px, g - 4.5, 6, 2.5);
  if (hurt > 0) {
    c.globalAlpha = Math.min(0.7, hurt);
    for (let i = 0; i < alive; i++) fillRR(c, xs[i] - bw / 2 - 2, g - 96, bw + 4, 96, 6, hurt > 0.55 ? '#ffffff' : '#ff4a3a');
    c.globalAlpha = 1;
  }
  return P;
}

// ---- 3. A GUN BUNKER -------------------------------------------------------------------------------------------------
// A concrete bunker, x = its middle, feet on GROUND, w about 150-220 wide, h about 80-110 tall. Its roof is flat and clear
// at GROUND - h from x - w/2 to x + w/2: stand guns on it with drawTurret(c, gx, GROUND - h, ...). Firing slits on the
// front (they glow at night), an armoured door at the back (left), sandbags, warning stripes and the fortress badge.
function drawBunker(c, x, w, h, t, night) {
  night = sfNight(night);
  const g = GROUND, x0 = x - w / 2, x1 = x + w / 2, top = g - h;
  c.fillStyle = 'rgba(20,16,12,.3)'; c.beginPath(); c.ellipse(x, g, w * 0.62, 7, 0, 0, Math.PI * 2); c.fill();
  const body = () => { c.beginPath(); c.moveTo(x0 - 4, g); c.lineTo(x0 + 5, top + 10); c.lineTo(x1 - 5, top + 10); c.lineTo(x1 + 4, g); c.closePath(); };
  c.save(); body(); c.clip();
  c.fillStyle = '#928f85'; c.fillRect(x0 - 6, top, w + 12, h);
  for (let y = top + 34; y < g - 6; y += 22) { c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(x0 - 6, y, w + 12, 2); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(x0 - 6, y + 2, w + 12, 1.5); }
  for (let r = 0; r < 4; r++) for (let px = x0 + 10 + (r % 2) * 10; px < x1 - 6; px += 20) circle(c, px, top + 28 + r * 18, 1.2, 'rgba(70,64,58,.4)');
  c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(x0 - 6, top, 12, h); c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(x1 - 14, top, 20, h);
  sfStripes(c, x0 - 6, top + 10, w + 12, 7, 7);
  c.restore();
  body(); c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 2; c.stroke();
  fillRR(c, x0, top, w, 12, 3, '#7a776e');   // the roof slab: flat on top
  c.fillStyle = '#aaa699'; c.fillRect(x0 + 2, top, w - 4, 2.5); c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x0 + 2, top + 9, w - 4, 3);
  fillRR(c, x1 - 7, top, 9, 12, 2, '#5a626e'); fillRR(c, x0 - 2, top, 9, 12, 2, '#5a626e');
  sfRivet(c, x1 - 2.5, top + 6); sfRivet(c, x0 + 2.5, top + 6);
  // The firing slits on the front half, a gun barrel poking out of one.
  const sw = w * 0.15, sy = top + h * 0.42;
  for (const sx of [x + w * 0.06, x + w * 0.27]) {
    fillRR(c, sx - 3, sy - 6, sw + 6, 6, 2, '#aaa699'); fillRR(c, sx, sy, sw, 8, 2, '#141518');
    if (night > 0.02) {
      c.globalAlpha = night; fillRR(c, sx + 2, sy + 2, sw - 4, 4, 1.5, '#ffb84a'); c.globalAlpha = 1;
      c.save(); c.globalCompositeOperation = 'lighter'; glow(c, sx + sw / 2, sy + 4, 26, '255,180,80', 0.4 * night); c.restore();
    }
  }
  c.fillStyle = '#2a2e34'; c.fillRect(x + w * 0.27 + sw - 4, sy + 3, 16, 2.6); c.fillRect(x + w * 0.27 + sw + 10, sy + 2, 3, 4.6);
  sfEmblem(c, x0 + 14 + Math.min(28, w * 0.14) + 26, top + h * 0.55, 0.85);
  // The armoured door at the back, in a striped frame, with a lamp over it.
  const dw = clamp(w * 0.14, 20, 28), dh = Math.min(h - 26, 56), dx = x0 + 14;
  sfStripes(c, dx - 4, g - dh - 4, dw + 8, dh + 4, 5);
  fillRR(c, dx, g - dh, dw, dh, 2, '#5d6672');
  c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(dx + 1, g - dh + 1, 2, dh - 2); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(dx, g - dh / 2, dw, 2);
  for (const [rx, ry] of [[4, 4], [dw - 4, 4], [4, dh - 4], [dw - 4, dh - 4]]) sfRivet(c, dx + rx, g - dh + ry);
  c.strokeStyle = '#2e3238'; c.lineWidth = 2; c.beginPath(); c.arc(dx + dw / 2, g - dh * 0.68, 4.5, 0, Math.PI * 2); c.moveTo(dx + dw / 2 - 6, g - dh * 0.68); c.lineTo(dx + dw / 2 + 6, g - dh * 0.68); c.moveTo(dx + dw / 2, g - dh * 0.68 - 6); c.lineTo(dx + dw / 2, g - dh * 0.68 + 6); c.stroke();
  const lon = Math.sin(t * 3) > 0, ly = g - dh - 11;
  fillRR(c, dx + dw / 2 - 5, ly - 3, 10, 6, 2, '#3a3e48'); circle(c, dx + dw / 2, ly - 3, 3, lon ? '#ff4a3a' : '#6a1a14');
  if (lon) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, dx + dw / 2, ly - 3, 16, '255,74,58', 0.4 + 0.4 * night); c.restore(); }
  // Sandbags: a berm against the front, a few at the back corner.
  const tan = ['#c8b07a', '#b8a06a', '#d2ba84'];
  for (let r = 0; r < 4; r++) for (let i = 3 - r; i >= 0; i--) sfBag(c, x1 - 1 - r * 1.5 + i * 14 + (r % 2) * 4, g - r * 7, 16, tan[(i + r) % 3]);
  for (let r = 0; r < 2; r++) for (let i = 1 - r; i >= 0; i--) sfBag(c, x0 + 1 + r * 1.5 - i * 13 - (r % 2) * 4, g - r * 7, 15, tan[(i + r + 1) % 3]);
}

// ---- 4. THE FORTRESS'S FLAGS -------------------------------------------------------------------------------------------
// A tall flag on a pole: the pole's foot at (x, y), the pole h tall, the flag (about h * 0.45 wide, 36..110) waving to
// the right. kind 0 = the THUNDER SHIELD (the fortress badge on dark blue with gold edges and stars), 1 = the STAR-BURST
// (a spiky yellow burst and a white star over a castle wall, on purple), 2 = NO ZOMBIES (a crossed-out zombie face on
// black with green hazard stripes). All invented, nothing real. The designs are drawn once into small canvases.
const SF_FLAGS = [];
function sfFlagArt(kind) {
  if (SF_FLAGS[kind]) return SF_FLAGS[kind];
  const cv = document.createElement('canvas'); cv.width = 240; cv.height = 150;
  const c = cv.getContext('2d'); c.scale(2, 2);   // drawn on a 120 x 75 flag
  if (kind === 0) {
    c.fillStyle = '#ffc83a'; c.fillRect(0, 0, 120, 75); c.fillStyle = '#16265a'; c.fillRect(4, 4, 112, 67);
    c.fillStyle = '#22387e'; c.fillRect(4, 4, 112, 22);
    for (const sx of [24, 96]) { c.save(); c.translate(sx, 38); c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4 : 9; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fillStyle = '#f4f1e8'; c.fill(); c.restore(); }
    sfEmblem(c, 60, 38, 1.75);
  } else if (kind === 1) {
    c.fillStyle = '#4b2a8c'; c.fillRect(0, 0, 120, 75); c.fillStyle = '#3a1f70'; c.fillRect(0, 0, 120, 8);
    c.beginPath(); for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, r = i % 2 ? 14 : 27 + (i % 4 === 0 ? 4 : 0); c.lineTo(60 + Math.cos(a) * r, 32 + Math.sin(a) * r * 0.92); } c.closePath();
    c.fillStyle = '#ff8a2e'; c.fill(); c.strokeStyle = '#ffd23f'; c.lineWidth = 2.5; c.stroke();
    c.beginPath(); for (let i = 0; i < 28; i++) { const a = i * Math.PI / 14, r = i % 2 ? 10 : 19; c.lineTo(60 + Math.cos(a) * r, 32 + Math.sin(a) * r * 0.92); } c.closePath(); c.fillStyle = '#ffd23f'; c.fill();
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.5 : 11; c.lineTo(60 + Math.cos(a) * r, 31 + Math.sin(a) * r); } c.closePath(); c.fillStyle = '#ffffff'; c.fill();
    c.fillStyle = '#8e8a96'; c.fillRect(0, 54, 120, 21);
    for (let i = 0; i < 7; i++) c.fillRect(i * 18 + 1, 46, 10, 9);
    c.fillStyle = '#6e6a78'; for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) c.fillRect(i * 14 + (r % 2) * 7 - 4, 58 + r * 6, 12, 1.4);
    c.fillStyle = '#1e1a28'; c.fillRect(54, 62, 12, 13); c.beginPath(); c.arc(60, 62, 6, Math.PI, 0); c.fill();
  } else {
    c.fillStyle = '#14161a'; c.fillRect(0, 0, 120, 75);
    for (const by of [0, 67]) { c.save(); c.beginPath(); c.rect(0, by, 120, 8); c.clip(); c.fillStyle = '#7CFC4A'; c.fillRect(0, by, 120, 8); c.fillStyle = '#14161a'; for (let i = -8; i < 120; i += 12) poly(c, [i, by + 8, i + 6, by + 8, i + 14, by, i + 8, by]); c.restore(); }
    const zx = 60, zy = 38;
    c.fillStyle = '#8fb36a'; c.beginPath(); c.ellipse(zx, zy, 17, 19, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6f9450'; c.beginPath(); c.ellipse(zx + 6, zy + 4, 8, 11, 0, 0, Math.PI * 2); c.fill();
    circle(c, zx - 7, zy - 5, 5.5, '#f4f1e0'); circle(c, zx - 6, zy - 4, 2.4, '#d8302a');
    circle(c, zx + 7, zy - 4, 3.6, '#f4f1e0'); circle(c, zx + 7.5, zy - 3.5, 1.6, '#d8302a');
    fillRR(c, zx - 9, zy + 6, 18, 7, 2, '#3a1a1a'); c.fillStyle = '#f4f1e0'; for (const tx of [-7, -2, 3]) c.fillRect(zx + tx, zy + 6, 3, 3);
    c.strokeStyle = '#3a2a2a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(zx + 3, zy - 16); c.lineTo(zx + 12, zy - 10); for (let i = 0; i < 3; i++) { c.moveTo(zx + 5 + i * 3, zy - 16 + i * 2); c.lineTo(zx + 4 + i * 3, zy - 12 + i * 2); } c.stroke();
    c.strokeStyle = '#e0302a'; c.lineWidth = 6; c.beginPath(); c.arc(zx, zy, 25, 0, Math.PI * 2); c.moveTo(zx - 17.5, zy - 17.5); c.lineTo(zx + 17.5, zy + 17.5); c.stroke();
  }
  return SF_FLAGS[kind] = cv;
}
function drawFortFlag(c, x, y, h, t, kind) {
  kind = ((kind | 0) % 3 + 3) % 3;
  const fw = clamp(h * 0.45, 36, 110), fh = fw * 0.625, top = y - h + 5, art = sfFlagArt(kind), N = 16, sw = art.width / N, stw = fw / N;
  fillRR(c, x - 8, y - 6, 16, 6, 2, '#7a776e');   // the pole, its footing and a gold ball on top
  fillRR(c, x - 2.5, y - h, 5, h, 2, '#9aa2ac'); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(x - 1.5, y - h + 2, 1.2, h - 4); c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(x + 1, y - h + 2, 1.5, h - 4);
  circle(c, x, y - h - 2.5, 4, '#ffd23f'); circle(c, x - 1.2, y - h - 3.6, 1.4, '#fff6c8');
  const wave = u => Math.sin(t * 5.5 - u * 6 + x * 0.013) * fh * 0.1 * Math.min(1, u * 1.6), fx = x + 2.5;
  for (let i = 0; i < N; i++) {   // the cloth in strips, each one sheared to follow the wave
    const ya = wave(i / N), yb = wave((i + 1) / N);
    c.save(); c.translate(fx + i * stw, top + ya); c.transform(1, (yb - ya) / stw, 0, 1, 0, 0);
    c.drawImage(art, i * sw, 0, sw, art.height, 0, 0, stw + 0.7, fh);
    c.restore();
  }
  const sh = c.createLinearGradient(fx, 0, fx + fw, 0);   // light and shade over the folds
  c.beginPath();
  for (let i = 0; i <= N; i++) {
    const u = i / N, sl = (wave(Math.min(1, u + 0.02)) - wave(Math.max(0, u - 0.02))) / (fw * 0.04);
    sh.addColorStop(u, sl > 0 ? `rgba(0,0,0,${Math.min(0.3, sl * 0.9)})` : `rgba(255,255,255,${Math.min(0.2, -sl * 0.6)})`);
    c.lineTo(fx + u * fw, top + wave(u));
  }
  for (let i = N; i >= 0; i--) c.lineTo(fx + i / N * fw, top + wave(i / N) + fh);
  c.closePath(); c.fillStyle = sh; c.fill();
}

// ---- 5. ALLIED AIR SUPPORT ---------------------------------------------------------------------------------------------
// Copied from Part 1 (Jacob-ZombieSurvival js/finale.js: drawJet, drawBomber, drawHeavyBomber, drawBomb, drawGunship),
// renamed so they never clash; same signatures and sizes. Plain grey, no markings. They use G.t for engines and lights.
// A fighter jet (twin tails, afterburner), about 150 long. dir 1 = flying right, -1 = left.
function drawAllyJet(c, x, y, dir = 1) {
  c.save(); c.translate(x, y); c.scale(dir, 1);
  c.globalCompositeOperation = 'lighter';
  const L = 34 + Math.sin(G.t * 60) * 6;
  c.fillStyle = 'rgba(255,140,40,0.8)'; c.beginPath(); c.moveTo(-70, -5); c.lineTo(-70 - L, 0); c.lineTo(-70, 5); c.fill();
  c.fillStyle = 'rgba(255,240,190,0.9)'; c.beginPath(); c.moveTo(-70, -2.5); c.lineTo(-70 - L * 0.55, 0); c.lineTo(-70, 2.5); c.fill();
  c.globalCompositeOperation = 'source-over';
  poly(c, [-50, -8, -70, -32, -61, -32, -38, -8], '#6e7682');               // the far tail
  poly(c, [84, 0, 52, -7, 10, -10, -40, -10, -72, -6, -72, 5, -40, 8, 44, 7], '#8a929e');   // body
  poly(c, [-46, -8, -64, -28, -56, -28, -34, -8], '#7a828e');               // the near tail
  c.fillStyle = '#26344e'; c.beginPath(); c.ellipse(42, -9, 17, 5.5, 0, 0, Math.PI * 2); c.fill();   // cockpit
  c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.ellipse(46, -11, 6, 1.6, 0, 0, Math.PI * 2); c.fill();
  poly(c, [16, 3, -42, 3, -30, 13], '#6a727e');                              // wing
  fillRR(c, -22, 10, 32, 3.5, 1.5, '#dcdcdc'); poly(c, [10, 10, 15, 11.7, 10, 13.5], '#d6452f');   // a missile under the wing
  c.fillStyle = '#5a626e'; c.fillRect(-4, -2, 22, 7);                        // air intake
  c.restore();
}
// A stealth bomber: a big flying wing (about 190 wide, 130 deep), seen from below as it goes over, flying left.
function drawAllyBomber(c, x, y) {
  c.save(); c.translate(x, y); c.scale(1.45, 0.5);
  poly(c, [-62, 0, 50, -130, 62, -110, 40, -70, 64, -36, 40, 0, 64, 36, 40, 70, 62, 110, 50, 130], '#23252c');
  c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-40, 0); c.lineTo(44, -100); c.moveTo(-40, 0); c.lineTo(44, 100); c.stroke();
  for (const ey of [-26, 26]) { c.fillStyle = '#30333c'; c.beginPath(); c.ellipse(-10, ey, 26, 12, 0, 0, Math.PI * 2); c.fill(); }   // engines
  c.restore();
  if (Math.floor(G.t * 2) % 2) { circle(c, x + 70, y - 62, 2.5, '#ff4040'); circle(c, x + 70, y + 62, 2.5, '#5aff5a'); }   // wingtip lights
}
// A huge eight-engine heavy bomber seen from the side (about 260 long), flying right, with its bomb bay open (drop bombs
// from about x - 10, y + 8).
function drawAllyHeavy(c, x, y) {
  c.save(); c.translate(x, y); c.scale(0.85, 0.85);
  const body = '#6a7064', dark = '#4e5450', light = '#8a9084';
  poly(c, [-40, -4, -150, -30, -136, -32, -20, -10], dark);                  // the far wing, sweeping back
  for (const ex of [-70, -112]) fillRR(c, ex, -24, 26, 7, 3.5, '#3e4440');   // its engine pods
  poly(c, [-118, -6, -150, -64, -126, -64, -100, -8], body);                 // the tall tail fin
  c.fillStyle = body; c.beginPath();                                          // the long body
  c.moveTo(140, 2); c.quadraticCurveTo(140, -12, 118, -13); c.lineTo(-120, -9); c.lineTo(-138, -4); c.lineTo(-120, 6); c.lineTo(118, 9); c.quadraticCurveTo(138, 9, 140, 2); c.fill();
  c.fillStyle = light; c.fillRect(-110, -9, 220, 3);
  c.fillStyle = '#26344e'; for (const wx of [114, 104, 94]) c.fillRect(wx, -11, 7, 4);   // cockpit windows
  c.fillStyle = '#1a1c1e'; c.fillRect(-36, 5, 52, 5);                                 // the open bomb bay
  poly(c, [-130, -2, -158, 4, -150, 8, -122, 4], dark);                       // tail wing
  poly(c, [20, 4, -96, 26, -82, 30, 34, 10], light);                          // the near wing
  for (const ex of [-12, -58]) { fillRR(c, ex, 18 + (ex < -30 ? 8 : 0), 30, 8, 4, '#3e4440'); c.fillStyle = '#1e2020'; c.fillRect(ex + 26, 19 + (ex < -30 ? 8 : 0), 4, 6); }   // its engine pods
  for (let i = 0; i < 4; i++) { const u = (G.t * 2 + i / 4) % 1; circle(c, -150 - u * 120, -2 + Math.sin(i) * 6, 6 + u * 10, `rgba(150,150,160,${0.3 * (1 - u)})`); }   // smoke trails (Part 1: 'lighter')
  c.restore();
  if (Math.floor(G.t * 2) % 2) circle(c, x - 128, y - 54, 2.5, '#ff4040');   // the light on its tail
}
// A falling bomb, about 27 long; rot = the way it's falling (atan2(vy, vx)).
function drawAllyBomb(c, x, y, rot) {
  c.save(); c.translate(x, y); c.rotate(rot);
  fillRR(c, -11, -4, 20, 8, 4, '#3a3e48'); c.fillStyle = '#ffd23f'; c.fillRect(2, -4, 2, 8);
  poly(c, [-11, -4, -16, -8, -14, 0], '#2a2e36'); poly(c, [-11, 4, -16, 8, -14, 0], '#2a2e36');
  c.restore();
}
// An attack gunship (about 190 long with its rotor): tandem cockpits, stub wings with rocket pods, a chin gun (its muzzle
// at about x + 57 * face, y + 15). face = which way the nose points (1 right, -1 left), tilt = nose-down lean in radians.
function drawAllyGunship(c, x, y, face, tilt) {
  c.save(); c.translate(x, y); c.scale(face, 1); c.rotate(tilt);
  fillRR(c, -124, -11, 92, 9, 4, '#3e4a2c');                                  // tail boom
  poly(c, [-120, -9, -132, -38, -124, -38, -110, -9], '#3e4a2c');             // tail fin
  c.fillStyle = 'rgba(40,40,50,0.6)'; c.beginPath(); c.ellipse(-128, -26, 3, 14 * Math.abs(Math.sin(G.t * 50)) + 2, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#4a5834'; c.beginPath();                                     // the narrow body
  c.moveTo(58, 4); c.quadraticCurveTo(62, -10, 42, -16); c.lineTo(-30, -20); c.lineTo(-46, -4); c.lineTo(-30, 10); c.lineTo(42, 12); c.closePath(); c.fill();
  c.fillStyle = '#7ab0d0'; c.beginPath(); c.ellipse(32, -13, 13, 8, 0, 0, Math.PI * 2); c.fill();   // front cockpit
  c.beginPath(); c.ellipse(9, -20, 13, 9, 0, 0, Math.PI * 2); c.fill();                              // back cockpit (higher)
  fillRR(c, -28, -30, 36, 12, 5, '#3e4a2c'); c.fillStyle = '#2a3020'; c.fillRect(-30, -26, 4, 6);    // engines
  fillRR(c, -16, 2, 36, 5, 2, '#3a4428');                                     // stub wing
  fillRR(c, -12, 7, 24, 9, 4, '#2a3020'); for (const ry of [9.5, 13.5]) circle(c, 12, ry, 1.6, '#555');   // rocket pod
  fillRR(c, 4, 3, 22, 3, 1.5, '#d0d0d0');                                    // missile
  c.fillStyle = '#1a1a1a'; c.fillRect(36, 10, 5, 6); c.fillRect(39, 14, 18, 3);   // chin gun
  c.strokeStyle = '#2a2a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-20, 10); c.lineTo(-22, 22); c.moveTo(30, 12); c.lineTo(30, 22); c.stroke();
  circle(c, -22, 23, 3.5, '#1a1a1a'); circle(c, 30, 23, 3.5, '#1a1a1a');    // wheels
  c.fillStyle = '#2a2a2a'; c.fillRect(-3, -40, 6, 10);                       // rotor
  c.fillStyle = 'rgba(200,200,210,0.18)'; c.beginPath(); c.ellipse(0, -40, 118, 6, 0, 0, Math.PI * 2); c.fill();
  for (const a of [G.t * 42, G.t * 42 + Math.PI / 2]) { const w = 116 * Math.cos(a); fillRR(c, Math.min(0, w), -42, Math.abs(w), 4, 2, 'rgba(50,50,60,0.85)'); }
  c.restore();
}

// ---- 6. SEARCHLIGHTS ---------------------------------------------------------------------------------------------------
// 2 (or 3 when x1 - x0 > 500) big beams sweeping the night sky from lamps spread between x0 and x1, standing on GROUND.
// k = how strong (optional, default G.night; nothing is drawn under 0.01; above 1 is brighter). part (optional) = 'lamps'
// (just the lamps on their stands), 'beams' (just the light, 'lighter' blend) or both (default). Best: the lamps behind the
// fort before the night darkness, the beams right after the darkness (drawNight) so they stay bright.
function drawSearchlights(c, x0, x1, t, k, part) {
  k = sfNight(k); if (!(k > 0.01) && part !== 'lamps') return;
  const g = GROUND, n = x1 - x0 > 500 ? 3 : 2, lamps = [];
  for (let i = 0; i < n; i++) {
    const bx = x0 + (x1 - x0) * i / (n - 1), by = g - 22;
    lamps.push([bx, by, -Math.PI / 2 + Math.sin(t * (0.23 + i * 0.07) + i * 2.3) * 0.6 + (i - (n - 1) / 2) * 0.2]);
  }
  if (part !== 'lamps') {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const [bx, by, a] of lamps) {
      sfCone(c, bx, by, a, 780, 70, 0.2 * k, '210,225,255');
      sfCone(c, bx, by, a, 700, 20, 0.16 * k, '245,248,255');
    }
    c.restore();
  }
  if (part !== 'beams') for (const [bx, by, a] of lamps) {   // the lamps: a drum on a stand
    c.strokeStyle = '#2e3238'; c.lineWidth = 3; c.beginPath(); c.moveTo(bx - 9, g); c.lineTo(bx, by + 4); c.lineTo(bx + 9, g); c.stroke();
    c.save(); c.translate(bx, by); c.rotate(a);
    fillRR(c, -12, -9, 22, 18, 4, '#3a3f48'); fillRR(c, 8, -11, 5, 22, 2, '#2a2e36');
    fillRR(c, 10.5, -8.5, 2.5, 17, 1, k > 0.01 ? '#f4f8ff' : '#8a909a');
    c.restore();
    if (k > 0.01) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, bx + Math.cos(a) * 12, by + Math.sin(a) * 12, 26, '220,232,255', 0.7 * Math.min(1, k)); c.restore(); }
  }
}

// ---- v0.17 THE VOLCANO: the lava moat, burning walls, lava bombs and dragon fire -------------------------------------
// Fire and lava glow: their soft light is drawn with 'lighter', so they stay bright under the dark of night.
const faFrac = v => v - Math.floor(v);
const FA_FL = new Float32Array(5 * 48);   // flame tongues this frame: x, base y, width, height, sway (reused)
// n flame tongues from FA_FL, in three layers (red-orange, orange, a yellow core), one path each.
function faFlames(c, n) {
  const F = FA_FL, cols = ['#ff4a14', '#ff9c26', '#ffd545'], kw = [1, 0.64, 0.34], kh = [1, 0.7, 0.42];
  for (let k = 0; k < 3; k++) {
    c.fillStyle = cols[k]; c.beginPath();
    for (let i = 0; i < n; i++) {
      const x = F[i * 5], y = F[i * 5 + 1], w = F[i * 5 + 2] * kw[k], h = F[i * 5 + 3] * kh[k], s = F[i * 5 + 4] * kh[k];
      if (h < 1) continue;
      c.moveTo(x - w / 2, y);
      c.quadraticCurveTo(x - w * 0.62, y - h * 0.5, x + s, y - h);
      c.quadraticCurveTo(x + w * 0.62, y - h * 0.5, x + w / 2, y);
      c.quadraticCurveTo(x, y + w * 0.28, x - w / 2, y);
    }
    c.fill();
  }
}
function faFlame(i, x, y, w, h, s) { const F = FA_FL; F[i * 5] = x; F[i * 5 + 1] = y; F[i * 5 + 2] = w; F[i * 5 + 3] = h; F[i * 5 + 4] = s; return i + 1; }

// THE LAVA MOAT (drawLavaMoat), seen from the side: a channel cut into the rock (GROUND down LAVA_DEEP) between x0 and x1,
// full of lava. Its top surface runs back into the distance like the ground's own strip: a band from yf (far) to yn (near).
// The lava is full to the brim: its waterline (yz) is at GROUND+1, where a zombie wading through is cut off. It is drawn
// MOAT.sink px lower (js/fort.js), so part 'front' paints the lava again from the waterline down to below its feet, over
// its legs, with a glowing ripple round them, plus the near lips of both banks. surge 0..1 = an eruption: the lava rises
// (up to 7 px), glows brighter, spurts and burns. part 'back' = all of it, behind the zombies; part 'glow' (optional) =
// just its light, for after drawNight.
const LAVA_DEEP = 40;
const lvLevels = surge => { const lift = surge * 7; return [GROUND - 12 - lift * 0.5, GROUND + 1 - lift, GROUND + 8 - lift * 0.6]; };   // yf, yz, yn
const lvWave = (x, t, k) => Math.sin(x * 0.09 + t * 2.2) * 1.1 + Math.sin(x * 0.23 - t * 3.3) * 0.6 * k;
const lvInset = y => { const d = y - GROUND - 4; return d <= 0 ? 1 : 1 + 23 * Math.min(1, d / (LAVA_DEEP - 4)) ** 2; };   // the channel's sides close in at the bottom
// The lava from ya (a wavy top when wavy) down to yb, inside the channel; out = that much bigger all round (the rock lining).
function lvPath(c, x0, x1, ya, yb, t, k, out, wavy) {
  const ia = lvInset(ya) - out, n = Math.max(4, Math.round((x1 - x0) / 12)), y0 = Math.max(ya, GROUND + 4);
  c.beginPath();
  for (let i = 0; i <= n; i++) { const x = lerp(x0 + ia, x1 - ia, i / n); c.lineTo(x, ya - out + (wavy ? lvWave(x, t, k) : 0)); }
  for (let y = y0; y < yb; y += 6) c.lineTo(x1 - lvInset(y) + out, y);
  c.lineTo(x1 - lvInset(yb) + out, yb + out); c.lineTo(x0 + lvInset(yb) - out, yb + out);
  for (let y = yb - 6; y >= y0; y -= 6) c.lineTo(x0 + lvInset(y) - out, y);
  c.closePath();
}
function lvGrad(c, yf, yz, yn, bot, surge) {   // dim far away, bright just under the waterline (yz), deep red at the bottom
  const g = c.createLinearGradient(0, yf, 0, bot), d = bot - yf, pz = clamp((yz - yf) / d, 0.05, 0.6), pn = clamp((yn - yf) / d, pz + 0.05, 0.8);
  g.addColorStop(0, surge > 0.5 ? '#e0521c' : '#b43818'); g.addColorStop(pz - 0.02, '#f06a1e'); g.addColorStop(pz + 0.02, '#ffd050');
  g.addColorStop(pn, '#ffa22c'); g.addColorStop(0.7, '#e04a1a'); g.addColorStop(1, '#9a1c0e');
  return g;
}
// The waterline (where the waders are cut off): a bright wavy line with a soft glow.
function lvLine(c, x0, x1, y, t, k) {
  c.beginPath();
  for (let x = x0 + 2; x <= x1 - 2; x += 6) { const py = y + lvWave(x, t, k); x === x0 + 2 ? c.moveTo(x, py) : c.lineTo(x, py); }
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,190,70,0.4)'; c.lineWidth = 5; c.stroke(); c.restore();
  c.strokeStyle = '#fff0a0'; c.lineWidth = 1.8; c.stroke();
}
// A glowing ripple round the legs of each zombie wading through (inMoat in js/fort.js): its back half behind the zombie
// ('back'), its front half over it ('front').
function lvWaders(c, x0, x1, y, t, front) {
  if (typeof inMoat !== 'function' || !G.zombies) return;
  c.save(); c.beginPath(); c.rect(x0 + 3, y - 12, x1 - x0 - 6, 24); c.clip();
  c.beginPath();
  for (const z of G.zombies) {
    if (z.dead || !inMoat(z)) continue;
    const rx = z.w * 0.55 + 4 + Math.sin(t * 6 + z.x) * 1.2, ry = 2.6 + Math.sin(t * 5 + z.x * 0.3) * 0.5;
    c.moveTo(z.x + rx, y); c.ellipse(z.x, y, rx, ry, 0, 0, Math.PI, !front);
  }
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,170,60,0.5)'; c.lineWidth = 4; c.stroke(); c.restore();
  c.strokeStyle = '#fff3b0'; c.lineWidth = 1.5; c.stroke();
  c.restore();
}
// Crust plates drifting on the surface (they float from the far edge to the near one), all in one path; only those below ymin.
function lvCrust(c, x0, x1, yf, yn, t, ymin) {
  const w = x1 - x0;
  c.fillStyle = '#8a2a12'; c.beginPath();
  for (let i = 0; i < 10; i++) {
    const u = t * 0.07 + hash(i * 1.3), cyc = Math.floor(u), ph = u - cyc, y = lerp(yf + 1.5, yn - 1, ph);
    if (y < ymin) continue;
    const x = x0 + 9 + hash(i * 2.7 + cyc * 0.61) * (w - 18) + Math.sin(t * 0.5 + i) * 3, sw = (4 + 6 * hash(i * 4.1 + cyc)) * (0.55 + 0.6 * ph) * Math.min(1, ph * 8), sh = 1.2 + 1.6 * ph;
    c.moveTo(x - sw, y); c.lineTo(x - sw * 0.4, y - sh); c.lineTo(x + sw * 0.7, y - sh * 0.8); c.lineTo(x + sw, y + sh * 0.3); c.lineTo(x + sw * 0.2, y + sh); c.lineTo(x - sw * 0.6, y + sh * 0.7); c.closePath();
  }
  c.fill();
}
// Darker swirls in the lava under the surface, sliding along (y = how far below the near edge yn: only those from ya to yb).
function lvVeins(c, x0, x1, yn, t, ya, yb) {
  c.strokeStyle = 'rgba(130,24,8,0.5)'; c.lineWidth = 2; c.beginPath();
  for (const [dy, sp, k] of [[6, 9, 0], [18, -6, 1], [28, 4, 2]]) {
    const y = yn + dy; if (y < ya || y > yb) continue;
    const ins = lvInset(y) + 4, off = t * sp;
    for (let x = x0 + ins; x <= x1 - ins; x += 6) { const py = y + Math.sin((x + off) * 0.11 + k) * 2; x === x0 + ins ? c.moveTo(x, py) : c.lineTo(x, py); }
  }
  c.stroke();
}
// Bubbles that swell up and pop (only those at or below ymin).
function lvBubbles(c, x0, x1, yf, yn, t, surge, ymin) {
  const w = x1 - x0, nb = 5 + Math.round(4 * surge);
  for (let i = 0; i < nb; i++) {
    const P = 1.3 + hash(i * 3.7) * 1.1, u = t / P + hash(i * 5.9), cyc = Math.floor(u), ph = u - cyc;
    const y = lerp(yf + 3, yn - 1.5, hash(i * 2.1 + cyc * 0.77)); if (y < ymin) continue;
    const x = x0 + 10 + hash(i * 7.3 + cyc * 1.37) * (w - 20), s = 0.6 + 0.6 * (y - yf) / (yn - yf);
    if (ph < 0.72) {   // swelling
      const r = (1.5 + 4.5 * ph / 0.72) * s;
      c.fillStyle = '#ff7a1c'; c.beginPath(); c.ellipse(x, y, r + 0.8, r * 0.85 + 0.8, 0, Math.PI, 0); c.fill();
      c.fillStyle = '#ffd860'; c.beginPath(); c.ellipse(x, y, r, r * 0.85, 0, Math.PI, 0); c.fill();
      circle(c, x - r * 0.35, y - r * 0.5, r * 0.25, '#fff6c8');
    } else {   // pop! a ring and three drops
      const q = (ph - 0.72) / 0.28;
      c.globalAlpha = 1 - q;
      c.strokeStyle = '#ffe08a'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, (3 + 7 * q) * s, (1.2 + 1.6 * q) * s, 0, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#ffb02e'; c.beginPath();
      for (let j = -1; j <= 1; j++) { const dx = x + j * 6 * q * s, dy = y - Math.sin(q * Math.PI) * (8 + 3 * (1 - Math.abs(j))) * s; c.moveTo(dx + 1.5, dy); c.arc(dx, dy, 1.5, 0, Math.PI * 2); }
      c.fill(); c.globalAlpha = 1;
    }
  }
}
// The far banks (behind the zombies) at both ends: dark rock, lit orange on the lava side. dir = +1 at x0, -1 at x1.
function lvBank(c, xe, dir) {
  const g = GROUND, p = (dx, y) => [xe + dir * dx, y];
  const pts = [p(-16, g + 4), p(-13, g - 9), p(-6, g - 15), p(2, g - 14), p(6, g - 8), p(5, g - 1), p(1, g + 6), p(-16, g + 6)].flat();
  poly(c, pts, '#3a2c2e');
  poly(c, [p(-13, g - 9), p(-6, g - 15), p(2, g - 14), p(-4, g - 9)].flat(), '#5a4442');
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,120,40,0.75)'; c.lineWidth = 1.6; c.beginPath();
  c.moveTo(...p(2, g - 14)); c.lineTo(...p(6, g - 8)); c.lineTo(...p(5, g - 1)); c.stroke(); c.restore();
}
// The near lips of the banks (in front of the zombies' feet as they step in and out).
function lvLip(c, xe, dir) {
  const g = GROUND, p = (dx, y) => [xe + dir * dx, y];
  poly(c, [p(-13, g + 22), p(-11, g + 3), p(-5, g - 2), p(2, g - 1), p(7, g + 6), p(6, g + 22)].flat(), '#2e2226');
  poly(c, [p(-11, g + 3), p(-5, g - 2), p(2, g - 1), p(-2, g + 3)].flat(), '#5e4844');
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,120,40,0.85)'; c.lineWidth = 1.6; c.beginPath();
  c.moveTo(...p(2, g - 1)); c.lineTo(...p(7, g + 6)); c.lineTo(...p(6, g + 21)); c.stroke(); c.restore();
}
// Flames dancing on the lava in a surge (only those with their foot at or below ymin).
function lvFire(c, x0, x1, yf, yn, t, surge, ymin) {
  let n = 0;
  for (let i = 0; i < 7; i++) {
    const y = lerp(yf + 2, yn, hash(i * 3.3)); if (y < ymin) continue;
    const x = x0 + 12 + hash(i * 5.7) * (x1 - x0 - 24) + Math.sin(t * 0.8 + i) * 6;
    const h = (12 + 18 * hash(i * 1.9)) * surge * (0.7 + 0.3 * Math.sin(t * (9 + i) + i * 2) + 0.12 * Math.sin(t * 21 + i));
    n = faFlame(n, x, y + 1, 9 + 4 * hash(i * 8.1), h, Math.sin(t * 6 + i * 1.7) * 3);
  }
  faFlames(c, n);
}
function drawLavaMoat(c, x0, x1, t, surge, part) {
  surge = clamp(+surge || 0, 0, 1);
  const g = GROUND, w = x1 - x0, [yf, yz, yn] = lvLevels(surge), bot = g + LAVA_DEEP, mid = (x0 + x1) / 2, k = 0.6 + 0.8 * surge;
  if (part === 'glow') {   // its light (after the dark of night)
    c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, mid, g - 6, w * 0.95, '255,110,30', (0.16 + 0.24 * surge) * (0.5 + 0.5 * (G.night || 0)));
    c.restore();
    return;
  }
  if (part === 'front') {   // the near half of the surface and the lava just under it, over the waders' legs
    const yb = Math.max(yn + 12, g + (typeof MOAT !== 'undefined' && MOAT.sink > 0 ? MOAT.sink : 12) + 6);   // (always below their feet)
    lvPath(c, x0, x1, yz, yb, t, k, 0, true); c.fillStyle = lvGrad(c, yf, yz, yn, bot, surge); c.fill();
    if (surge > 0.01) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = `rgba(255,120,40,${(0.2 * surge).toFixed(3)})`; c.fill(); c.restore(); }
    lvVeins(c, x0, x1, yn, t, yz, yb - 3);
    lvCrust(c, x0, x1, yf, yn, t, yz + 1);
    lvLine(c, x0, x1, yz, t, k);
    lvWaders(c, x0, x1, yz + 1, t, true);
    lvBubbles(c, x0, x1, yf, yn, t, surge, yz + 1);
    if (surge > 0.02) lvFire(c, x0, x1, yf, yn, t, surge, yz + 1);
    lvLip(c, x0, 1); lvLip(c, x1, -1);
    return;
  }
  // 'back': the rock lining of the channel, glowing where the lava touches it, then the lava itself
  lvPath(c, x0, x1, g + 1, bot, t, k, 4, false); c.fillStyle = '#1c1214'; c.fill();
  lvPath(c, x0, x1, yf, bot, t, k, 0, false);
  c.fillStyle = lvGrad(c, yf, yz, yn, bot, surge); c.fill();
  c.save(); c.globalCompositeOperation = 'lighter';
  c.strokeStyle = `rgba(255,100,30,${(0.45 + 0.3 * surge).toFixed(3)})`; c.lineWidth = 4; c.stroke();
  if (surge > 0.01) { c.fillStyle = `rgba(255,120,40,${(0.2 * surge).toFixed(3)})`; c.fill(); }
  c.restore();
  lvVeins(c, x0, x1, yn, t, -1e4, 1e4);
  lvCrust(c, x0, x1, yf, yn, t, -1e4);
  lvLine(c, x0, x1, yz, t, k);
  lvWaders(c, x0, x1, yz + 1, t, false);
  lvBubbles(c, x0, x1, yf, yn, t, surge, -1e4);
  lvBank(c, x0, 1); lvBank(c, x1, -1);
  // Heat: a warm haze over it and shimmering lines rising (brighter in a surge), then spurts and flames in a surge.
  c.save(); c.globalCompositeOperation = 'lighter';
  glow(c, mid, yf + 4, w * 0.7 + 20 * surge, '255,90,30', 0.22 + 0.3 * surge);
  c.lineWidth = 2;
  for (let j = 0; j < 3; j++) {
    const ph = faFrac(t * 0.55 + j / 3), y = yf - 4 - ph * 60;
    c.strokeStyle = `rgba(255,190,140,${(0.16 * (1 - ph) * Math.min(1, ph * 5)).toFixed(3)})`; c.beginPath();
    for (let x = x0 + 8; x <= x1 - 8; x += 7) { const py = y + Math.sin(x * 0.13 + t * 4 + j * 2) * 2.2; x === x0 + 8 ? c.moveTo(x, py) : c.lineTo(x, py); }
    c.stroke();
  }
  c.restore();
  if (surge > 0.02) {   // spurts of lava shooting up
    c.fillStyle = '#ffa832'; c.beginPath();
    for (let i = 0; i < 4; i++) {
      const P = 0.8 + hash(i * 6.3) * 0.5, u = t / P + hash(i * 9.1), cyc = Math.floor(u), ph = u - cyc;
      const jx = x0 + 14 + hash(i * 3.9 + cyc * 0.7) * (w - 28), jy = lerp(yf + 2, yz, hash(i * 2.7 + cyc)), hgt = (22 + 44 * hash(i * 6.1 + cyc)) * surge;
      for (let j = 0; j < 5; j++) {
        const s = ph - j * 0.045; if (s < 0) continue;
        const px = jx + (hash(i * 4 + j) - 0.5) * 14 * s, py = jy - hgt * 4 * s * (1 - s), r = 3.4 - j * 0.5;
        c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
      }
    }
    c.fill();
    lvFire(c, x0, x1, yf, yn, t, surge, -1e4);
  }
}

// A burning wooden wall (w wide, h tall, centred on x, standing on GROUND): flames on top and in patches on its face,
// flame blobs breaking off, smoke, embers flying up and the soft light of the fire. Drawn over the wall.
function drawWallFire(c, x, w, h, t) {
  const g = GROUND, top = g - h, fl = 0.85 + 0.15 * Math.sin(t * 17 + x) * Math.sin(t * 7.3 + x * 0.3);
  c.fillStyle = 'rgb(48,40,42)';   // smoke rolling up (blown a little to the left)
  for (let i = 0; i < 6; i++) {
    const ph = faFrac(t * 0.42 + i / 6 + x * 0.01), r = 7 + ph * 17;
    c.globalAlpha = 0.5 * (1 - ph) * Math.min(1, ph * 5);
    c.beginPath(); c.arc(x + Math.sin(t * 0.9 + i * 2.3) * 6 - ph * ph * 30, top - 18 - ph * 115, r, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
  c.save(); c.globalCompositeOperation = 'lighter';
  glow(c, x, top + 2, 74 * fl, '255,100,30', 0.36);
  c.restore();
  let n = 0;
  const nt = Math.max(3, Math.round(w / 9)), fw = (w / nt) * 1.9;
  for (let i = 0; i < nt; i++) {   // along the top
    const fx = x - w / 2 + (i + 0.5) * w / nt, fh = (26 + 16 * hash(i * 3.1 + x)) * (0.78 + 0.22 * Math.sin(t * (9 + i) + i * 2.1) + 0.12 * Math.sin(t * 23 + i * 1.3));
    n = faFlame(n, fx, top + 10, fw, fh, Math.sin(t * 6 + i * 1.7) * 4 - 2);
  }
  c.fillStyle = 'rgba(30,14,8,0.5)'; c.beginPath();   // scorch marks over the patches burning on its face
  for (let j = 0; j < 3; j++) {
    const fx = x + (hash(j * 5.1 + x) - 0.5) * w * 0.6, fy = top + h * (0.4 + 0.2 * j);
    c.moveTo(fx - 6, fy + 2); c.quadraticCurveTo(fx - 5, fy - 20, fx + 1, fy - 30); c.quadraticCurveTo(fx + 5, fy - 18, fx + 6, fy + 2); c.closePath();
  }
  c.fill();
  for (let j = 0; j < 3; j++) {   // patches burning on its face
    const fx = x + (hash(j * 5.1 + x) - 0.5) * w * 0.6, fy = top + h * (0.4 + 0.2 * j), fh = (13 + 8 * hash(j * 2.3 + x)) * (0.75 + 0.25 * Math.sin(t * (11 + j) + j * 3));
    n = faFlame(n, fx, fy, 11, fh, Math.sin(t * 7 + j) * 2.5);
  }
  faFlames(c, n);
  c.fillStyle = '#ff9c26'; c.beginPath();   // flame blobs breaking off the top
  for (let i = 0; i < 3; i++) {
    const ph = faFrac(t * 1.7 + i / 3 + x * 0.003), r = 4.5 * (1 - ph), bx = x + (hash(i * 7.7) - 0.5) * w * 0.7 + Math.sin(t * 5 + i) * 3, by = top - 22 - ph * 34;
    c.moveTo(bx + r, by); c.arc(bx, by, r, 0, Math.PI * 2);
  }
  c.fill();
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ffc04a';   // embers flying up
  for (let i = 0; i < 10; i++) {
    const ph = faFrac(t * (0.6 + hash(i * 1.1) * 0.5) + hash(i * 3.7)), s = 2.2 * (1 - ph) + 0.6;
    c.globalAlpha = 1 - ph;
    c.fillRect(x + (hash(i * 5.3) - 0.5) * w * 1.2 + Math.sin(t * 3 + i) * 10 * ph - s / 2, top - ph * 120 - s / 2, s, s);
  }
  c.restore();
}
// A lava bomb from the volcano: a molten rock about 16 px across, flying along angle a, with a short fiery trail.
function drawLavaBomb(c, x, y, a, t) {
  const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca, wob = Math.sin(t * 30 + x * 0.1) * 2.5, L = 40;
  c.save(); c.globalCompositeOperation = 'lighter';
  poly(c, [x + nx * 8, y + ny * 8, x - ca * L * 0.5 + nx * (5 + wob), y - sa * L * 0.5 + ny * (5 + wob), x - ca * L + nx * wob, y - sa * L + ny * wob, x - nx * 8, y - ny * 8], 'rgba(255,80,20,0.55)');
  poly(c, [x + nx * 5, y + ny * 5, x - ca * L * 0.62 - nx * wob, y - sa * L * 0.62 - ny * wob, x - nx * 5, y - ny * 5], 'rgba(255,200,80,0.6)');
  circle(c, x, y, 16, 'rgba(255,90,20,0.2)'); circle(c, x, y, 11.5, 'rgba(255,140,40,0.25)');
  c.fillStyle = '#ffb03a'; c.beginPath();   // sparks falling off behind it
  for (let j = 0; j < 3; j++) { const f = faFrac(t * 4 + j / 3), px = x - ca * (12 + f * 34) + nx * Math.sin(t * 9 + j * 2) * 6, py = y - sa * (12 + f * 34) + ny * Math.sin(t * 9 + j * 2) * 6, r = 2.2 * (1 - f); c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2); }
  c.fill();
  c.restore();
  c.save(); c.translate(x, y); c.rotate(x * 0.06 + t * 2);
  c.fillStyle = '#3e1e16'; c.beginPath();   // a lumpy black rock...
  for (let k = 0; k < 9; k++) { const ak = k * 0.698, r = 8 * (0.84 + 0.28 * hash(k * 2.7)); k ? c.lineTo(Math.cos(ak) * r, Math.sin(ak) * r) : c.moveTo(r, 0); }
  c.closePath(); c.fill();
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,110,30,0.7)'; c.lineWidth = 2.2; c.stroke(); c.restore();
  c.beginPath();   // ...split by glowing cracks
  c.moveTo(-6.5, -2.5); c.lineTo(-2.5, -0.5); c.lineTo(0.5, -4.5); c.lineTo(3, -6.5);
  c.moveTo(-2.5, -0.5); c.lineTo(1, 2); c.lineTo(5.5, 1); c.lineTo(7, 3.5);
  c.moveTo(1, 2); c.lineTo(-1, 6.5); c.moveTo(-2.5, -0.5); c.lineTo(-5, 4);
  c.lineJoin = 'round'; c.strokeStyle = '#ff8a22'; c.lineWidth = 2.4; c.stroke();
  c.strokeStyle = '#ffe680'; c.lineWidth = 1; c.stroke(); c.lineJoin = 'miter';
  c.restore();
  circle(c, x - 3, y - 3.4, 1.8, 'rgba(255,240,190,0.85)');   // a shine
}
// One blob of dragon fire, radius r (about 8-12): a lumpy orange flame with a yellow middle and a white-hot heart.
function drawFireball(c, x, y, r, t) {
  const R = r * (1 + 0.1 * Math.sin(t * 31 + x * 0.3 + y * 0.2));
  c.save(); c.globalCompositeOperation = 'lighter';
  circle(c, x, y, R * 1.9, 'rgba(255,90,20,0.18)'); circle(c, x, y, R * 1.35, 'rgba(255,140,40,0.22)');
  c.restore();
  c.fillStyle = '#ff5a14'; c.beginPath();
  for (let k = 0; k < 5; k++) {
    const a = t * 5 + k * 1.2566, d = R * 0.4, rr = R * (0.6 + 0.12 * Math.sin(t * 23 + k * 2)), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    c.moveTo(px + rr, py); c.arc(px, py, rr, 0, Math.PI * 2);
  }
  c.moveTo(x + R * 0.85, y); c.arc(x, y, R * 0.85, 0, Math.PI * 2);
  c.fill();
  circle(c, x + Math.sin(t * 13) * R * 0.08, y, R * 0.68, '#ffa424');
  circle(c, x, y, R * 0.44, '#ffe46a');
  circle(c, x, y, R * 0.22, '#fffbe8');
}

// ---- THE DAM (v0.18) ----------------------------------------------------------------------------------------------------
// The FLOODGATE LEVER inside the fort (standing on GROUND at x): a sturdy steel control box with a warning sign (a wave on a
// yellow triangle), a beacon light on its roof and a big red-handled lever on its left side (it swings down towards the
// keep, so Tower 1 never hides it).
//   ready   the lever is up, the light blinks green and the red handle glows: pull me!
//   hold    0..1: a player is pulling it: the lever moves down and a blue ring fills round the box.
//   open    the floodgates are open: the lever is down, the light flashes blue and sweeps round.
//   neither ready nor open: used for tonight: the lever is down, the light is red.
const FL_LEVER = [-1.36, -3.86];   // the lever's angle up (ready) and down (pulled, down to the left)
function flWaveSign(c, x, y, s) {   // a yellow warning triangle with a blue wave in it: middle (x, y), half width s
  poly(c, [x, y - s * 1.12, x + s * 1.14, y + s * 0.8, x - s * 1.14, y + s * 0.8], '#1a1a1e');
  poly(c, [x, y - s * 0.84, x + s * 0.9, y + s * 0.63, x - s * 0.9, y + s * 0.63], '#ffd23f');
  const k = s / 16, y0 = y + 1.5 * k;
  c.fillStyle = '#1d6fd6'; c.beginPath();   // a curling wave over a ripple
  c.moveTo(x - 9 * k, y0 + 4 * k); c.quadraticCurveTo(x - 7 * k, y0 - 7 * k, x + 1 * k, y0 - 7 * k); c.quadraticCurveTo(x + 7 * k, y0 - 7 * k, x + 7.5 * k, y0 - 1.5 * k);
  c.quadraticCurveTo(x + 4.5 * k, y0 - 4.5 * k, x + 2 * k, y0 - 2 * k); c.quadraticCurveTo(x - 0.5 * k, y0 + 1.5 * k, x + 6 * k, y0 + 4 * k); c.closePath(); c.fill();
  c.strokeStyle = '#1d6fd6'; c.lineWidth = 2 * k; c.lineCap = 'round'; c.beginPath();
  c.moveTo(x - 9 * k, y0 + 7.5 * k); c.quadraticCurveTo(x - 6.5 * k, y0 + 5.5 * k, x - 4 * k, y0 + 7.5 * k); c.quadraticCurveTo(x - 1.5 * k, y0 + 9.5 * k, x + 1 * k, y0 + 7.5 * k);
  c.quadraticCurveTo(x + 3.5 * k, y0 + 5.5 * k, x + 6 * k, y0 + 7.5 * k); c.quadraticCurveTo(x + 7.5 * k, y0 + 8.7 * k, x + 9 * k, y0 + 7.5 * k); c.stroke();
  c.lineCap = 'butt';
}
function drawFloodLever(c, x, ready, hold, open, t) {
  hold = clamp(+hold || 0, 0, 1);
  const g = GROUND, bx = x - 20, by = g - 66, bw = 40, bh = 60, live = ready && !open;
  const pull = live ? hold * hold * (3 - 2 * hold) : 1;
  // the concrete pad, and a conduit running from the box down into the ground
  fillRR(c, x - 29, g - 7, 58, 10, 2, '#8d8a82'); c.fillStyle = '#aaa69d'; c.fillRect(x - 29, g - 7, 58, 2);
  fillRR(c, x + 21, by + 18, 7, g - 7 - by - 18, 2, '#22303c'); c.fillStyle = '#4a5a68'; c.fillRect(x + 22, by + 18, 2, g - 7 - by - 18);
  // the box: a dark outline, steel-blue paint with a bevel, a shady side, warning stripes along the bottom, a roof
  fillRR(c, bx - 2, by - 1, bw + 4, bh + 2, 4, '#14263a');
  fillRR(c, bx, by, bw, bh, 3, '#3a78a6');
  c.fillStyle = '#64a2ce'; c.fillRect(bx + 2, by + 2, bw - 5, 2.5); c.fillRect(bx + 2, by + 2, 2.5, bh - 13);
  c.fillStyle = '#2a5c84'; c.fillRect(bx + bw - 6, by + 3, 4, bh - 13);
  sfStripes(c, bx, by + bh - 10, bw, 10, 5);
  c.fillStyle = '#14263a'; c.fillRect(bx, by + bh - 11, bw, 1.6);
  c.fillStyle = 'rgba(10,22,36,0.45)'; c.fillRect(bx + 5, by + 7, bw - 12, 1.2); c.fillRect(bx + 5, by + bh - 15, bw - 12, 1.2);
  sfRivet(c, bx + 4.5, by + 4.5); sfRivet(c, bx + bw - 5, by + 4.5); sfRivet(c, bx + 4.5, by + bh - 15); sfRivet(c, bx + bw - 5, by + bh - 15);
  poly(c, [bx - 4, by + 2, bx - 1, by - 5, bx + bw + 1, by - 5, bx + bw + 4, by + 2], '#1f3a54');
  c.fillStyle = '#3d6488'; c.fillRect(bx - 1, by - 5, bw + 2, 1.8);
  flWaveSign(c, x + 2, by + 27, 14);
  // The beacon on the roof: blinking green = ready, flashing blue (and sweeping round) = the gates are open, red = used.
  const lx = x + 8, ly = by - 11;
  let col = '#ff4a3a', rgb = '255,74,58', a = 0.3;
  if (open) { const on = faFrac(t * 3.2) < 0.5; col = on ? '#7ae2ff' : '#2a6aa0'; rgb = on ? '90,200,255' : null; a = 0.8; }
  else if (ready) { const on = faFrac(t * 1.5) < 0.62; col = on ? '#8aff5a' : '#2f5a2a'; rgb = on ? '120,255,90' : null; a = 0.6; }
  circle(c, lx, ly + 1, 6.5, '#14263a'); circle(c, lx, ly + 1, 5.5, col); circle(c, lx - 2, ly - 1, 1.8, 'rgba(255,255,255,0.75)');
  fillRR(c, lx - 8, ly + 2, 16, 5, 2, '#1f3a54');
  if (rgb || open) {
    c.save(); c.globalCompositeOperation = 'lighter';
    if (rgb) glow(c, lx, ly + 1, 28, rgb, a);
    if (open) {   // the beam sweeping round
      const sw = Math.cos(t * 7);
      c.globalAlpha = 0.22 * Math.abs(sw); c.fillStyle = '#7ad8ff'; c.beginPath();
      c.moveTo(lx, ly + 1); c.lineTo(lx + sw * 70, ly - 12); c.lineTo(lx + sw * 70, ly + 14); c.closePath(); c.fill();
    }
    c.restore();
  }
  // The lever, on a quadrant plate on the box's left side (green dot at the top, red at the bottom), with its big red grip.
  const px = bx - 2, py = by + 26, ang = lerp(FL_LEVER[0], FL_LEVER[1], pull), len = 52, ca = Math.cos(ang), sa = Math.sin(ang), up = ca < 0 ? -1 : 1;   // (up: keeps the shine on its top side)
  c.fillStyle = '#1f3a54'; c.beginPath(); c.moveTo(px, py); c.arc(px, py, 18, FL_LEVER[1] - 0.14, FL_LEVER[0] + 0.14); c.closePath(); c.fill();
  c.strokeStyle = '#5a86ac'; c.lineWidth = 1.5; c.beginPath(); c.arc(px, py, 14, FL_LEVER[1], FL_LEVER[0]); c.stroke();
  circle(c, px + Math.cos(FL_LEVER[0]) * 14, py + Math.sin(FL_LEVER[0]) * 14, 2.6, '#7CFC4A');
  circle(c, px + Math.cos(FL_LEVER[1]) * 14, py + Math.sin(FL_LEVER[1]) * 14, 2.6, '#ff5a4a');
  if (live) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, px + ca * (len + 2), py + sa * (len + 2), 24, '255,90,70', 0.3 + 0.22 * Math.sin(t * 5)); c.restore(); }
  c.lineCap = 'round';
  c.strokeStyle = '#20262e'; c.lineWidth = 6.5; c.beginPath(); c.moveTo(px, py); c.lineTo(px + ca * (len - 16), py + sa * (len - 16)); c.stroke();
  c.strokeStyle = '#a2acb6'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + ca * 6 - sa * 1.2 * up, py + sa * 6 + ca * 1.2 * up); c.lineTo(px + ca * (len - 18) - sa * 1.2 * up, py + sa * (len - 18) + ca * 1.2 * up); c.stroke();
  c.lineCap = 'butt';
  c.save(); c.translate(px, py); c.rotate(ang); c.scale(1, up);
  fillRR(c, len - 22, -6, 25, 12, 6, '#8a1610'); fillRR(c, len - 21, -5, 23, 9.5, 4.8, '#e0302a'); fillRR(c, len - 18, -4, 16, 2.8, 1.4, '#ff8070');
  c.fillStyle = 'rgba(80,10,8,0.5)'; for (let k = 0; k < 4; k++) c.fillRect(len - 17 + k * 4, 1, 1.4, 3);   // grip ridges
  circle(c, len + 4, 0, 7.5, '#8a1610'); circle(c, len + 4, 0, 6.4, '#f03a2e'); circle(c, len + 2.2, -2.2, 2.3, '#ffb4a4');
  c.restore();
  circle(c, px, py, 5.8, '#14263a'); circle(c, px, py, 3.6, '#8a96a2'); circle(c, px - 1, py - 1, 1.2, '#eef3f8');
  // Pulling it: a ring fills round the box (a bright head on its end).
  if (live && hold > 0.001) {
    const rx = x - 6, ry = g - 50, R = 52, e = -Math.PI / 2 + hold * Math.PI * 2;
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(8,16,34,0.6)'; c.lineWidth = 10; c.beginPath(); c.arc(rx, ry, R, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#2aa8f0'; c.lineWidth = 7; c.beginPath(); c.arc(rx, ry, R, -Math.PI / 2, e); c.stroke();
    c.strokeStyle = '#c8f0ff'; c.lineWidth = 2.4; c.stroke();
    c.lineCap = 'butt';
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, rx + Math.cos(e) * R, ry + Math.sin(e) * R, 18, '120,220,255', 0.8); c.restore();
  }
}

// The SPILLWAY OUTLET (x = its mouth, on GROUND, facing right): a big round concrete pipe (FL_R * 2 = 70 high) coming out of
// a concrete headwall set into the grassy river bank (a yellow railing on top), over a concrete apron. flow 0..1 = water
// gushing out: a thick white-blue jet with streaks and foam that lands in a boil of foam and spray (flow sets how thick and
// how far). 0 = dry: dark inside, a trickle running out onto the apron.
// (Draw it AFTER drawFlood's 'back' part: the jet and the pipe stand in front of the far water; the 'front' part then
// covers the bottom of both.)
const FL_R = 35, FL_JD = [14, 18];
const flJetTop = (u, top0, f) => lerp(top0, GROUND - 5, u * u) - 10 * f * u * (1 - u);   // the jet's top edge (u = 0 at the mouth .. 1 where it lands)
function drawSpillway(c, x, flow, t) {
  flow = clamp(+flow || 0, 0, 1);
  const g = GROUND, R = FL_R, cy = g - R - 2, few = typeof IS_TOUCH !== 'undefined' && IS_TOUCH, hx0 = x - 62, hx1 = x - 20, top = g - 96;
  // the river bank heaped up round the headwall: earth with grass on top (it runs down into the bank on the left)
  c.fillStyle = '#6a5638'; c.beginPath(); c.moveTo(hx0 - 74, g + 2); c.quadraticCurveTo(hx0 - 40, g - 30, hx0 - 12, top + 10); c.lineTo(hx0 + 4, top + 8); c.lineTo(hx0 + 4, g + 2); c.closePath(); c.fill();
  c.fillStyle = '#5d8b3f'; c.beginPath(); c.moveTo(hx0 - 76, g + 1); c.quadraticCurveTo(hx0 - 42, g - 32, hx0 - 13, top + 7); c.lineTo(hx0 + 4, top + 5); c.lineTo(hx0 + 4, top + 14); c.lineTo(hx0 - 10, top + 16);
  c.quadraticCurveTo(hx0 - 38, g - 20, hx0 - 66, g + 1); c.closePath(); c.fill();
  c.fillStyle = '#74a44a';
  for (let k = 0; k < 9; k++) {   // grass tufts along its top
    const f = (k + 0.5) / 9, u = 1 - f, gx = u * u * (hx0 - 76) + 2 * u * f * (hx0 - 42) + f * f * (hx0 - 13), gy = u * u * (g + 1) + 2 * u * f * (g - 32) + f * f * (top + 7);
    c.fillRect(gx - 1, gy - 3 - hash(k * 3.1 + x) * 4, 2, 6); c.fillRect(gx + 2.5, gy - 2 - hash(k * 5.3) * 3, 1.6, 5);
  }
  c.fillStyle = 'rgba(120,100,70,0.6)'; c.beginPath(); c.ellipse(hx0 - 30, g - 14, 4, 2.5, 0, 0, Math.PI * 2); c.ellipse(hx0 - 14, g - 40, 3, 2, 0, 0, Math.PI * 2); c.fill();   // stones in the bank
  // the headwall: board-marked concrete, a shady right side, damp streaks, moss at its foot, a cap and a yellow railing
  c.fillStyle = '#b3ada1'; c.fillRect(hx0, top, hx1 - hx0, g + 2 - top);
  c.fillStyle = '#c6c0b4'; c.fillRect(hx0, top, 8, g + 2 - top);
  c.fillStyle = '#9a9488'; c.fillRect(hx1 - 7, top, 7, g + 2 - top);
  c.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = top + 14; y < g; y += 14) c.fillRect(hx0, y, hx1 - hx0, 1.2);
  c.fillStyle = 'rgba(62,66,62,0.2)'; c.fillRect(hx0 + 10, top + 4, 4, 34); c.fillRect(hx0 + 24, top + 4, 3, 52);
  c.fillStyle = '#5f8a44'; c.beginPath(); c.ellipse((hx0 + hx1) / 2, g + 1, (hx1 - hx0) / 2 + 3, 4.5, 0, Math.PI, 0); c.fill();
  fillRR(c, hx0 - 4, top - 6, hx1 - hx0 + 10, 9, 2, '#d2ccbf'); c.fillStyle = 'rgba(0,0,0,0.14)'; c.fillRect(hx0 - 4, top + 1, hx1 - hx0 + 10, 2);
  c.fillStyle = '#e5b92e';
  for (const rx of [hx0 + 1, hx0 + 20, hx1 - 2]) c.fillRect(rx, top - 24, 3, 19);
  c.fillRect(hx0, top - 25, hx1 - hx0 + 3, 3); c.fillRect(hx0 + 1, top - 15, hx1 - hx0 + 1, 2);
  c.fillStyle = '#9a7a1a'; c.fillRect(hx0, top - 22, hx1 - hx0 + 3, 1);
  // the apron in front (with two blocks that break the water's rush)
  fillRR(c, x - 8, g - 4, 74, 9, 2, '#a8a397'); c.fillStyle = '#cac4b7'; c.fillRect(x - 8, g - 4, 74, 1.8);
  for (const bx of [x + 36, x + 52]) { poly(c, [bx - 4, g - 3, bx - 3, g - 12, bx + 4, g - 12, bx + 5, g - 3], '#9a948a'); c.fillStyle = '#c2bcaf'; c.fillRect(bx - 3, g - 12, 7, 2); }
  // the pipe: its barrel, the collar round its mouth (catching the light at the top), and the dark inside
  c.fillStyle = '#a9a397'; c.fillRect(hx1, cy - R, x - hx1, 2 * R);
  c.fillStyle = '#ccc6b9'; c.fillRect(hx1, cy - R, x - hx1, 9);
  c.fillStyle = '#8a8478'; c.fillRect(hx1, cy + R - 9, x - hx1, 9);
  c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(hx1 + 9, cy - R, 2, 2 * R);
  c.fillStyle = '#6e6a62'; c.beginPath(); c.ellipse(x, cy, 20, R + 6, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#c6c0b3'; c.beginPath(); c.ellipse(x, cy, 18.5, R + 4.5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#e2dccf'; c.beginPath(); c.ellipse(x, cy, 18.5, R + 4.5, 0, Math.PI * 1.05, Math.PI * 1.55); c.ellipse(x, cy, 13.5, R - 1, 0, Math.PI * 1.55, Math.PI * 1.05, true); c.fill();
  c.fillStyle = '#2b2f33'; c.beginPath(); c.ellipse(x + 1, cy, 12.5, R - 3, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#0f1113'; c.beginPath(); c.ellipse(x - 1.5, cy + 2, 7.5, R - 11, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#4f7a3a'; c.beginPath(); c.ellipse(x + 1, cy + R - 6, 9, 3, 0, 0, Math.PI * 2); c.fill();   // slime at the bottom
  if (flow < 0.04) {   // dry: a trickle running out onto the apron, glinting, into a little puddle
    const k = 1 - flow / 0.04;
    c.globalAlpha = k;
    c.fillStyle = '#7da4bc'; c.beginPath(); c.ellipse(x + 30, g - 3, 13, 1.8, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#8cc4dc'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 4, cy + R - 7); c.quadraticCurveTo(x + 10, g - 5, x + 20, g - 3.5); c.stroke();
    c.setLineDash(FL_JD); c.lineDashOffset = -t * 30; c.strokeStyle = 'rgba(236,250,255,0.9)'; c.lineWidth = 1; c.stroke(); c.setLineDash(FL_D0); c.lineCap = 'butt';
    const ph = faFrac(t * 0.8);   // a drip
    if (ph < 0.6) circle(c, x + 6 + ph * 4, cy + R - 6 + ph * ph * 10, 1.4, '#a8d8ee');
    c.globalAlpha = 1;
    if (flow <= 0) return;
  }
  // Flowing: the jet, from the bottom of the pipe up to top0 (the whole mouth at full flow), landing Lj px out.
  const f = flow, top0 = cy + R - 6 - (2 * R - 13) * f, Lj = 34 + 170 * f, yb = g - 3;
  c.fillStyle = '#bfe8f6'; c.beginPath(); c.ellipse(x + 1, (top0 + cy + R - 3) / 2, 11.5, (cy + R - 3 - top0) / 2, 0, 0, Math.PI * 2); c.fill();   // water filling the pipe
  c.fillStyle = '#e2f5fc'; c.beginPath(); c.moveTo(x - 2, yb);
  for (let i = 0; i <= 12; i++) { const u = i / 12; c.lineTo(x - 2 + u * (Lj + 2), flJetTop(u, top0, f)); }
  c.lineTo(x + Lj + 4, yb); c.closePath(); c.fill();
  c.fillStyle = '#a2d8ee'; c.beginPath(); c.moveTo(x, yb);   // its solid core
  for (let i = 0; i <= 12; i++) { const u = i / 12, yt = flJetTop(u, top0, f); c.lineTo(x + u * Lj, lerp(yt, yb, 0.38)); }
  c.lineTo(x + Lj, yb); c.closePath(); c.fill();
  c.setLineDash(FL_JD); c.lineCap = 'round';   // streaks rushing along it
  for (let s = 0; s < 4; s++) {
    const fr = 0.12 + s * 0.22;
    c.lineDashOffset = -t * 420 - s * 9; c.strokeStyle = s ? 'rgba(104,176,210,0.75)' : 'rgba(255,255,255,0.95)'; c.lineWidth = s ? 1.8 : 2.2; c.beginPath();
    for (let i = 0; i <= 10; i++) { const u = i / 10 * 0.94, yt = flJetTop(u, top0, f); if (i) c.lineTo(x + u * Lj, lerp(yt, yb, fr)); else c.moveTo(x + 2, lerp(yt, yb, fr)); }
    c.stroke();
  }
  c.setLineDash(FL_D0); c.lineCap = 'butt';
  c.fillStyle = '#ffffff'; c.beginPath();   // foam riding the top of it
  for (let i = 0; i < 8; i++) { const u = faFrac(t * 1.8 + i / 8), r = (2 + 5 * u) * f; c.moveTo(x + u * Lj + r, flJetTop(u, top0, f) + 1); c.arc(x + u * Lj, flJetTop(u, top0, f) + 1, r, 0, Math.PI * 2); }
  c.fill();
  const lx = x + Lj;   // where it lands: a boil of foam, mist and spray
  for (let pass = 0; pass < 2; pass++) {
    c.fillStyle = pass ? '#f6fcff' : '#b6dcea'; c.beginPath();
    for (let i = 0; i < 9; i++) {
      const r = (6 + 10 * hash(i * 2.3)) * (0.4 + 0.6 * f) * (0.82 + 0.18 * Math.sin(t * 9 + i * 1.7)) * (pass ? 0.9 : 1);
      const px = lx - 18 + i * 6 + Math.sin(t * 7 + i * 2) * 3 + (pass ? 0 : 2), py = yb - 2 - r * 0.5 - hash(i * 3.7) * 16 * f + (pass ? 0 : 3);
      c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
    }
    c.fill();
  }
  flPuff(c, lx, g - 26, 56 * f, 0.5 * f); flPuff(c, lx - 34, g - 56, 40 * f, 0.35 * f);
  c.fillStyle = '#f4fcff';
  for (let i = 0, ns = few ? 10 : 20; i < ns; i++) {
    const ph = faFrac(t * (1.1 + hash(i * 1.9) * 0.8) + hash(i * 3.1)), vx = (hash(i * 7.1) - 0.3) * 130, vy = 60 + hash(i * 9.3) * 100;
    const px = lx - 8 + hash(i * 5.3) * 18 + vx * ph, py = yb - 8 - vy * ph * f + 170 * ph * ph;
    if (py > yb) continue;
    c.globalAlpha = (1 - ph) * 0.9; c.beginPath(); c.arc(px, py, (1.2 + 2.2 * hash(i * 4.4)) * (0.5 + 0.5 * f), 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}

// THE FLOOD (world space). at = the spillway's mouth, x1 = the end of the map, front = the x of the wave's front (moving
// right from at to past x1 in about 2 s), level 0..1 = how deep the water stands behind it (FL_DEEP px at 1: its surface,
// where the zombies wading are cut off, at GROUND - FL_DEEP * level). The water also spreads FLOOD.back px back behind the
// outlet (js/fort.js counts zombies as wet from there), ending in a shallow rounded edge.
//   part 'back'  (behind the zombies): the water from there to min(front, x1): the far half of its surface with the sky in
//                it, a foamy edge lapping the far bank, ripples, foam lines and planks and leaves floating along, and the muddy
//                water down to below the waders' feet (they're drawn up to FL_SINK px lower).
//   part 'front' (in front of the zombies): the near half of the surface, from the waterline down to below their feet, with
//                ripples round their legs, mud swirling in it and a foam boil at the outlet; then, while front < x1 + 200,
//                the WAVE (flWave): a curling wall of water about 100 px tall at front, foam on its crest, a crashing lip,
//                white water and spray at its foot and thrown ahead of it, things tumbling in it, and its churning trail
//                settling down to the level behind it.
// As the level drains below 0.25 the water fades away; nothing is drawn once level is 0 and the wave has gone.
// Worked out from the clock and hashes (nothing to keep or send); no allocations per frame (two cached gradients per canvas).
const FL_DEEP = 16, FL_SINK = 14, FL_BOT = GROUND + FL_SINK + 7;
const FL_D0 = [], FL_D1 = [16, 24], FL_D2 = [22, 30], FL_D3 = [5, 9];
const FL_WT = new Float32Array(2 * 64);   // the wave's top edge this frame: x, y (reused)
let FL_GR = null, FL_GRC = null, FL_PF = null, FL_PFC = null;
const flWob = (x, t) => Math.sin(x * 0.06 + t * 2.4) * 1.1 + Math.sin(x * 0.017 - t * 1.3) * 1.3;
const flBack = () => (typeof FLOOD !== 'undefined' && FLOOD && FLOOD.back > 0 ? FLOOD.back : 0);   // how far behind the outlet the water spreads
function flGrad(c) {   // the wave's colours, top to bottom (it only depends on world y, so it's made once per canvas)
  if (FL_GRC !== c) {   // (from GROUND - 16 down it matches the standing water)
    const gr = c.createLinearGradient(0, GROUND - 118, 0, FL_BOT);
    gr.addColorStop(0, '#d2f6ee'); gr.addColorStop(0.16, '#9adacd'); gr.addColorStop(0.45, '#74b0a5'); gr.addColorStop(0.734, '#62998f');
    gr.addColorStop(0.806, '#4c7c70'); gr.addColorStop(0.95, '#41675a'); gr.addColorStop(1, '#3d6255');
    FL_GR = gr; FL_GRC = c;
  }
  return FL_GR;
}
function flPuff(c, x, y, r, a) {   // a soft white puff of mist or spray (one cached radial gradient, scaled)
  if (!(r > 1) || !(a > 0.005)) return;
  if (FL_PFC !== c) {
    const gr = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, 'rgba(246,252,252,1)'); gr.addColorStop(0.5, 'rgba(238,248,248,0.55)'); gr.addColorStop(1, 'rgba(238,248,248,0)');
    FL_PF = gr; FL_PFC = c;
  }
  c.save(); c.translate(x, y); c.scale(r, r); c.globalAlpha *= Math.min(1, a); c.fillStyle = FL_PF; c.fillRect(-1, -1, 2, 2); c.restore();
}
// The water's wavy surface at x (y = its level), sloping down to ye over its last 34 px at the back end xs.
function flY(x, y, t, k, xs, ye) {
  const yy = y + flWob(x, t) * k, e = (x - xs) / 34;
  if (e >= 1) return yy;
  return ye + (yy - ye) * (e <= 0 ? 0 : e * e * (3 - 2 * e));
}
function flLine(c, xa, xb, y, t, k, xs, ye) {   // that surface from xa to xb (lineTo, so it can continue a path)
  c.lineTo(xa, flY(xa, y, t, k, xs, ye));
  for (let x = Math.floor(xa / 12) * 12 + 12; x < xb; x += 12) c.lineTo(x, flY(x, y, t, k, xs, ye));
  c.lineTo(xb, flY(xb, y, t, k, xs, ye));
}
// Planks, sticks and leaves floating along with the current (ya..yb = where on the surface), coming out of the outlet.
function flDebris(c, at, x1, xe, ya, yb, t, n, seed, lo, hi) {
  const span = Math.max(100, x1 - at - 40);
  for (let i = 0; i < n; i++) {
    const v = 26 + 34 * hash(i * 3.3 + seed), x = at + 30 + (hash(i * 1.7 + seed) * span + t * v) % span;
    if (x > xe - 14 || x < lo || x > hi) continue;
    const y = lerp(ya, yb, hash(i * 5.1 + seed)) + Math.sin(t * 2.2 + i * 1.9) * 1.2, a = Math.sin(t * 1.3 + i) * 0.12 + (hash(i * 7.7 + seed) - 0.5) * 0.6;
    c.save(); c.translate(x, y); c.rotate(a);
    const kind = (i + Math.floor(seed)) % 4;
    if (kind === 0) { fillRR(c, -12, -2.5, 24, 5, 1, '#7e5632'); c.fillStyle = '#ae8050'; c.fillRect(-11, -2.5, 22, 1.6); circle(c, 8, 0, 0.9, '#3a3a3e'); }
    else if (kind === 1) { c.fillStyle = '#7aa04a'; c.beginPath(); c.ellipse(0, 0, 4.5, 2, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#d8a040'; c.beginPath(); c.ellipse(6, 1, 3.5, 1.6, 0.6, 0, Math.PI * 2); c.fill(); }
    else if (kind === 2) { c.strokeStyle = '#6a4a2c'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, 0); c.lineTo(10, 0); c.moveTo(2, 0); c.lineTo(7, -4); c.stroke(); c.lineCap = 'butt'; }
    else { c.fillStyle = '#c8682a'; c.beginPath(); c.ellipse(0, 0, 4, 1.8, 0.3, 0, Math.PI * 2); c.fill(); c.fillStyle = '#9ab848'; c.beginPath(); c.ellipse(-5, 0.5, 3.2, 1.5, -0.4, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
}
// Ripples round the legs of the zombies wading in it: the far half of each ring ('back') or the near half ('front').
function flWaders(c, xa, xb, y, t, front) {
  if (!G.zombies) return;
  c.beginPath();
  let k = 0;
  for (const z of G.zombies) {
    if (z.dead || z.x < xa || z.x > xb || (z.T && z.T.fly) || z.y < GROUND - 30) continue;
    if (++k > 90) break;
    const rx = (z.w || 30) * 0.55 + 6 + Math.sin(t * 6 + z.x) * 1.3, ry = 3.2 + Math.sin(t * 5 + z.x * 0.3) * 0.7;
    c.moveTo(z.x + rx, y); c.ellipse(z.x, y, rx, ry, 0, 0, Math.PI, !front);
  }
  if (!k) return;
  c.strokeStyle = 'rgba(214,244,238,0.45)'; c.lineWidth = 4; c.stroke();
  c.strokeStyle = '#f4fcfa'; c.lineWidth = 1.7; c.stroke();
}
function flTop(x, F, Hh, yL, t) {   // the top of the wave and its trail at x (it settles down to the water's level, yL)
  const d = F - x, e = Math.exp(-Math.max(0, d - 34) / 120), ch = clamp((d - 40) / 40, 0, 1) * Math.min(1, e * 4);
  return yL - (yL - (GROUND - Hh)) * e + (Math.sin(x * 0.09 + t * 7) * 2.5 + Math.sin(x * 0.033 - t * 4.3) * 3.5) * ch;
}
const flBez = (a, b, cc, d, s) => { const u = 1 - s; return u * u * u * a + 3 * u * u * s * b + 3 * u * s * s * cc + s * s * s * d; };
function flWave(c, at, F, yL, A, t, few, lo, hi) {
  const g = GROUND, grow = clamp((F - at - 20) / 140, 0, 1), sg = grow * grow * (3 - 2 * grow);
  const Hh = (104 + 6 * Math.sin(t * 3.1) + 3 * Math.sin(t * 7.3)) * (0.4 + 0.6 * sg), cy0 = g - Hh;   // how tall, and where its crest is
  const xL = Math.max(at + 16, F - 560), xc = Math.max(F - 34, xL + 1);
  if (F + 200 < lo || xL > hi) return;
  // The trail's top edge (kept in FL_WT for the streaks and foam); its far end thins out if the standing water has drained.
  let n = 0;
  const st = Math.max(10, (xc - xL) / 46);
  for (let x = xL; x < xc && n < 63; x += st) {
    FL_WT[n * 2] = x; FL_WT[n * 2 + 1] = flTop(x, F, Hh, yL, t); n++;
  }
  FL_WT[n * 2] = xc; FL_WT[n * 2 + 1] = cy0 + 2; n++;
  flPuff(c, F - 10, cy0 + 10, Hh * 0.9, 0.35);   // spray hanging round the crest
  // The dark hollow inside the curl (behind the body), then the body: the trail rising to the crest, the lip curling over
  // and down, back in under it, and the face (scooped out under the lip) down to its foot.
  c.fillStyle = '#2a5450'; c.beginPath(); c.ellipse(F + 14, cy0 + Hh * 0.62, 19, Hh * 0.27, 0, 0, Math.PI * 2); c.fill();
  const yw = yL + 3 + (1 - A) * (FL_BOT - yL - 3), xd = Math.max(xL, F - 200);   // (behind the front its bottom is the waterline)
  c.beginPath(); c.moveTo(xL, yw);
  for (let i = 0; i < n; i++) c.lineTo(FL_WT[i * 2], Math.min(FL_WT[i * 2 + 1], yw));
  c.bezierCurveTo(F - 12, cy0 - 8, F + 22, cy0 - 3, F + 38, cy0 + Hh * 0.2);
  c.bezierCurveTo(F + 50, cy0 + Hh * 0.34, F + 45, cy0 + Hh * 0.52, F + 29, cy0 + Hh * 0.5);
  c.quadraticCurveTo(F + 22, cy0 + Hh * 0.35, F + 8, cy0 + Hh * 0.37);
  c.bezierCurveTo(F - 9, cy0 + Hh * 0.43, F - 9, cy0 + Hh * 0.8, F + 6, cy0 + Hh * 0.94);
  c.lineTo(F + 10, FL_BOT); c.lineTo(xd + 60, FL_BOT); c.quadraticCurveTo(xd, FL_BOT, xd - 40, yw); c.closePath();
  c.fillStyle = flGrad(c); c.fill();
  c.save(); c.clip();
  c.fillStyle = 'rgba(122,98,62,0.22)'; c.fillRect(F - 150, g - 26, 210, FL_BOT - g + 26);   // mud stirred up at its foot
  c.fillStyle = 'rgba(122,98,62,0.14)'; c.fillRect(F - 320, g - 14, 170, FL_BOT - g + 14);
  c.setLineDash(FL_D1); c.lineCap = 'round';   // streaks surging along inside it
  for (let s = 0; s < 3; s++) {
    c.lineDashOffset = -t * (260 + s * 40) - s * 13; c.strokeStyle = s ? 'rgba(210,244,236,0.32)' : 'rgba(236,252,248,0.55)'; c.lineWidth = 2.2 - s * 0.4; c.beginPath();
    for (let i = 0; i < n; i++) { const y = FL_WT[i * 2 + 1] + 10 + s * 15; if (i) c.lineTo(FL_WT[i * 2], y); else c.moveTo(FL_WT[i * 2], y); }
    c.lineTo(F - 4, cy0 + Hh * (0.18 + s * 0.17)); c.stroke();
  }
  c.setLineDash(FL_D0);
  c.strokeStyle = 'rgba(24,62,58,0.4)'; c.lineWidth = 18; c.beginPath();   // the face, in the shadow of the lip
  c.moveTo(F + 8, cy0 + Hh * 0.37); c.bezierCurveTo(F - 9, cy0 + Hh * 0.43, F - 9, cy0 + Hh * 0.8, F + 6, cy0 + Hh * 0.94); c.stroke();
  c.strokeStyle = 'rgba(220,252,246,0.6)'; c.lineWidth = 10; c.beginPath();   // the lip, lit through
  c.moveTo(xc - 30, flTop(xc - 30, F, Hh, yL, t)); c.lineTo(xc, cy0 + 2); c.bezierCurveTo(F - 12, cy0 - 8, F + 22, cy0 - 3, F + 38, cy0 + Hh * 0.2);
  c.bezierCurveTo(F + 50, cy0 + Hh * 0.34, F + 45, cy0 + Hh * 0.52, F + 29, cy0 + Hh * 0.5); c.stroke();
  c.lineCap = 'butt';
  c.restore();
  c.setLineDash(FL_D3); c.lineDashOffset = t * 20; c.strokeStyle = 'rgba(246,252,250,0.7)'; c.lineWidth = 2; c.beginPath();   // foamy scum along the trail
  for (let i = 0; i < n - 3; i++) { const y = FL_WT[i * 2 + 1] + 3; if (i) c.lineTo(FL_WT[i * 2], y); else c.moveTo(FL_WT[i * 2], y); }
  c.stroke(); c.setLineDash(FL_D0);
  // Things tumbling in it: a plank, a log, a branch.
  for (let i = 0; i < 3; i++) {
    const px = F - 40 - i * 70 + Math.sin(t * 2.3 + i * 2) * 14, py = i ? flTop(px, F, Hh, yL, t) + 8 + i * 4 : cy0 + Hh * 0.42 + Math.sin(t * 3) * 8;
    if (px < xL + 10 || px < lo || px > hi) continue;
    c.save(); c.translate(px, py); c.rotate(t * (i === 1 ? 1.6 : 4.2) + i * 2);
    if (i === 0) { fillRR(c, -15, -3, 30, 6, 1, '#7e5632'); c.fillStyle = '#ae8050'; c.fillRect(-14, -3, 28, 2); }
    else if (i === 1) { fillRR(c, -20, -4.5, 40, 9, 4.5, '#6a4a2c'); circle(c, 20, 0, 4.5, '#c8a070'); circle(c, 20, 0, 2.2, '#a8804e'); }
    else { c.strokeStyle = '#5a3e24'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-12, 0); c.lineTo(12, 0); c.moveTo(0, 0); c.lineTo(7, -7); c.moveTo(5, 0); c.lineTo(10, 6); c.stroke(); c.lineCap = 'butt'; circle(c, 7, -8, 3, '#6e9a3e'); }
    c.restore();
  }
  // Foam: clumps churning along the trail (bigger near the crest), a thick rim of it over the crest and the lip.
  for (let pass = 0; pass < 2; pass++) {
    c.fillStyle = pass ? '#f6fcfa' : '#a9cfc8'; c.beginPath();
    const oy = pass ? 0 : 2, k2 = pass ? 1 : 1.14;
    for (let i = 0, nf = few ? 14 : 24; i < nf; i++) {
      const d = 40 + (hash(i * 1.37) * 440 + t * 26) % 440, x = F - d;
      if (x < xL + 6 || x < lo - 20 || x > hi + 20) continue;
      const k = 1 - d / 480, r = (1.8 + 6 * k * k) * (0.75 + 0.25 * Math.sin(t * 6 + i * 2.3)) * k2, y = flTop(x, F, Hh, yL, t) + 2 + oy;
      c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2);
      c.moveTo(x + r * 2.2, y + 1); c.arc(x + r * 1.4, y + 1, r * 0.7, 0, Math.PI * 2);
      if (hash(i * 4.1) > 0.4) { c.moveTo(x - r * 0.6, y + 1.5); c.arc(x - r * 1.2, y + 1.5, r * 0.55, 0, Math.PI * 2); }
    }
    for (let i = 0; i < 11; i++) {   // over the crest and the lip
      const s = i / 10, seg = s < 0.62, q = seg ? s / 0.62 : (s - 0.62) / 0.38;
      const bx = seg ? flBez(xc, F - 12, F + 22, F + 38, q) : flBez(F + 38, F + 50, F + 45, F + 29, q);
      const by = seg ? flBez(cy0 + 2, cy0 - 8, cy0 - 3, cy0 + Hh * 0.2, q) : flBez(cy0 + Hh * 0.2, cy0 + Hh * 0.34, cy0 + Hh * 0.52, cy0 + Hh * 0.5, q);
      const r = (5.5 + 4.5 * hash(i * 2.9)) * (0.85 + 0.15 * Math.sin(t * 9 + i)) * (0.55 + 0.45 * sg) * k2;
      c.moveTo(bx + r + (pass ? 0 : 1), by + oy); c.arc(bx + (pass ? 0 : 1), by + oy, r, 0, Math.PI * 2);
    }
    c.fill();
  }
  // The lip crashing down in front of the hollow (a white curtain), and white water boiling and splashing up at its foot.
  const wob = Math.sin(t * 13) * 2;
  c.fillStyle = 'rgba(244,252,250,0.92)'; c.beginPath();
  c.moveTo(F + 25, cy0 + Hh * 0.5); c.quadraticCurveTo(F + 24 + wob, cy0 + Hh * 0.75, F + 20, FL_BOT - 6);
  c.lineTo(F + 52, FL_BOT - 6); c.quadraticCurveTo(F + 42 - wob, cy0 + Hh * 0.72, F + 34, cy0 + Hh * 0.46); c.closePath(); c.fill();
  for (let i = 0; i < 3; i++) {   // splashes shooting up from the foot
    const ph = faFrac(t * 2.2 + i / 3), h = (24 + 26 * hash(i * 2.7)) * Math.sin(ph * Math.PI) * (0.5 + 0.5 * sg);
    flPuff(c, F + 30 + i * 16, FL_BOT - 12 - h, 12 + 10 * ph, 0.8 * (1 - ph * 0.6));
  }
  for (let pass = 0; pass < 2; pass++) {
    c.fillStyle = pass ? '#f6fcfa' : '#a9cfc8'; c.beginPath();
    for (let i = 0; i < 12; i++) {
      const r = (8 + 11 * hash(i * 1.9)) * (0.85 + 0.15 * Math.sin(t * 11 + i)) * (0.55 + 0.45 * sg), px = F - 2 + i * 7 + Math.sin(t * 9 + i * 2) * 3 + (pass ? 0 : 2);
      const py = FL_BOT - 4 - r * 0.5 - hash(i * 3.3) * 26 * (0.4 + 0.6 * sg) + (pass ? 0 : 3);
      c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
    }
    c.fill();
  }
  // Mist over the crest, and spray flying out ahead of it.
  for (let i = 0; i < 4; i++) flPuff(c, F - 60 + i * 30 + Math.sin(t * 1.7 + i) * 6, cy0 - 2 - Math.sin(t * 2.1 + i * 1.3) * 6 - (i === 2 ? 12 : 0), (34 + 10 * Math.sin(t * 1.3 + i * 2)) * (0.5 + 0.5 * sg), 0.42);
  c.fillStyle = '#f4fcfa';
  for (let i = 0, ns = few ? 16 : 34; i < ns; i++) {
    const ph = faFrac(t * (1.3 + hash(i * 2.1)) + hash(i * 4.7)), h0 = Hh * (0.15 + 0.8 * hash(i * 3.9));
    const px = F + 26 + ph * (50 + 150 * hash(i * 5.3)), py = g - h0 - ph * (18 + 46 * hash(i * 6.1)) + ph * ph * 120;
    if (py > FL_BOT - 2) continue;
    c.globalAlpha = (1 - ph) * 0.95; c.beginPath(); c.arc(px, py, (1.5 + 3 * hash(i * 7.3)) * (1 - ph * 0.5), 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}
function drawFlood(c, at, x1, front, level, t, part) {
  const lv = clamp(+level || 0, 0, 1), F = +front || 0, waving = F > at && F < x1 + 200;
  if ((!(lv > 0.002) && !waving) || !(F > at)) return;
  const few = typeof IS_TOUCH !== 'undefined' && IS_TOUCH, lo = G.camX - 40, hi = G.camX + VW + 40, xs = at - flBack();
  const D = FL_DEEP * lv, yS = GROUND - D, yF = yS - 12, yN = yS + 10, A = clamp(lv / 0.25, 0, 1), xe = Math.min(F, x1);
  c.save();
  if (xs + 60 > lo) {   // (round off the bottom of the water's back end)
    c.beginPath(); c.moveTo(xs - 2, GROUND - 500); c.lineTo(hi + 300, GROUND - 500); c.lineTo(hi + 300, FL_BOT + 4); c.lineTo(xs + 44, FL_BOT + 4);
    c.quadraticCurveTo(xs + 4, FL_BOT + 2, xs - 2, GROUND - 3); c.closePath(); c.clip();
  }
  const xa = Math.max(xs, lo), xb = Math.min(xe, hi);
  if (part !== 'front') {
    if (A > 0 && xb > xa) {
      c.globalAlpha = A;
      // the water, from where it laps the far bank down to below the waders' feet
      c.beginPath(); c.moveTo(xa, FL_BOT); flLine(c, xa, xb, yF, t, 0.7, xs, GROUND - 1); c.lineTo(xb, FL_BOT); c.closePath();
      c.fillStyle = '#5e958d'; c.fill();
      c.beginPath(); c.moveTo(xa, yS); flLine(c, xa, xb, yF, t, 0.7, xs, GROUND - 1); c.lineTo(xb, yS); c.closePath();   // the far half: the sky in it
      c.fillStyle = '#9cc8c0'; c.fill();
      c.fillStyle = '#bfe0da'; c.fillRect(Math.max(xa, xs + 30), yF + 2, xb - Math.max(xa, xs + 30), 3);
      c.fillStyle = '#4c7c70'; c.fillRect(xa, yN, xb - xa, FL_BOT - yN);
      c.fillStyle = '#3d6255'; c.fillRect(xa, FL_BOT - 6, xb - xa, 6);
      c.lineJoin = 'round'; c.strokeStyle = '#e8f8f4'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(xa, flY(xa, yF, t, 0.7, xs, GROUND - 1)); flLine(c, xa, xb, yF, t, 0.7, xs, GROUND - 1); c.stroke();
      c.setLineDash(FL_D1); c.lineDashOffset = -t * 48; c.strokeStyle = 'rgba(244,252,250,0.7)'; c.lineWidth = 1.6; c.beginPath();
      c.moveTo(xa, flY(xa, yF + 6, t + 1.7, 0.5, xs, GROUND)); flLine(c, xa, xb, yF + 6, t + 1.7, 0.5, xs, GROUND); c.stroke();
      c.setLineDash(FL_D0); c.lineJoin = 'miter';
      c.fillStyle = 'rgba(236,250,248,0.55)';   // ripples drifting along
      for (let sx = Math.floor(xa / 46) * 46; sx < xb; sx += 46) {
        const k = hash(sx * 0.37), px = sx + (k * 46 + t * (30 + 20 * k)) % 46, py = lerp(yF + 3, yS - 2, hash(sx * 1.3));
        if (px < xb - 6 && px > xs + 30) c.fillRect(px, py, 6 + k * 12, 1.4);
      }
      flDebris(c, at, x1, xe, yF + 3, yS - 2, t, few ? 5 : 9, 0, lo, hi);
      flWaders(c, xs, xe, yS, t, false);
    }
  } else {
    if (A > 0 && xb > xa) {
      // the near half, over the waders' legs: from the waterline down to below their feet
      c.globalAlpha = A * 0.9; c.beginPath(); c.moveTo(xa, FL_BOT); flLine(c, xa, xb, yS, t, 0.8, xs, GROUND + 2); c.lineTo(xb, FL_BOT); c.closePath();
      c.fillStyle = '#62998f'; c.fill();
      c.globalAlpha = A; c.beginPath(); c.moveTo(xa, FL_BOT); flLine(c, xa, xb, yN, t + 0.8, 0.4, xs, GROUND + 8); c.lineTo(xb, FL_BOT); c.closePath();
      c.fillStyle = '#4c7c70'; c.fill();
      c.globalAlpha = A; c.fillStyle = '#3d6255'; c.fillRect(xa, FL_BOT - 6, xb - xa, 6);
      c.fillStyle = 'rgba(176,150,104,0.4)';   // mud swirling in it
      for (let sx = Math.floor(xa / 23) * 23; sx < xb; sx += 23) {
        const k = hash(sx * 0.53); if (k < 0.4) continue;
        const px = sx + (k * 23 + t * (16 + 10 * k)) % 23, py = yN + 3 + hash(sx * 2.1) * (FL_BOT - yN - 8) + Math.sin(t * 2 + sx) * 1.5;
        if (px < xb && px > xs + 20) c.fillRect(px, py, 2 + k * 2, 1.4);
      }
      c.lineJoin = 'round';
      c.strokeStyle = 'rgba(196,232,226,0.5)'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(xa, flY(xa, yN, t + 0.8, 0.4, xs, GROUND + 8)); flLine(c, xa, xb, yN, t + 0.8, 0.4, xs, GROUND + 8); c.stroke();
      c.setLineDash(FL_D2); c.lineDashOffset = -t * 66; c.strokeStyle = 'rgba(244,252,250,0.7)'; c.lineWidth = 1.8; c.beginPath();
      c.moveTo(xa, flY(xa, yS + 5, t + 3.1, 0.5, xs, GROUND + 5)); flLine(c, xa, xb, yS + 5, t + 3.1, 0.5, xs, GROUND + 5); c.stroke();
      c.setLineDash(FL_D0);
      c.strokeStyle = 'rgba(214,244,238,0.5)'; c.lineWidth = 4; c.beginPath(); c.moveTo(xa, flY(xa, yS, t, 0.8, xs, GROUND + 2)); flLine(c, xa, xb, yS, t, 0.8, xs, GROUND + 2); c.stroke();   // the waterline
      c.strokeStyle = '#f2fcf8'; c.lineWidth = 1.8; c.stroke();
      c.lineJoin = 'miter';
      flWaders(c, xs, xe, yS, t, true);
      flDebris(c, at, x1, xe, yS + 3, yN - 1, t, few ? 3 : 5, 4, lo, hi);
      const boil = clamp((typeof floodFlow === 'function' ? +floodFlow() || 0 : (lv - 0.3) / 0.7), 0, 1) * A;   // where the water pours in from the outlet: a boil of foam
      if (boil > 0.01 && at + 170 > lo && at < hi) {
        for (let pass = 0; pass < 2; pass++) {
          c.fillStyle = pass ? '#f6fcfa' : '#a9cfc8'; c.beginPath();
          for (let i = 0; i < 12; i++) {
            const u = hash(i * 1.31), px = at + 22 + u * 150 + Math.sin(t * 5 + i * 2) * 5, r = (4 + 9 * (1 - u) * hash(i * 2.7 + 1)) * boil * (0.8 + 0.2 * Math.sin(t * 8 + i)) * (pass ? 1 : 1.15);
            if (px > xe) continue;
            const py = yS + 2 - r * 0.3 + hash(i * 4.3) * 6 + (pass ? 0 : 2);
            c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
          }
          c.fill();
        }
        flPuff(c, at + 60, yS - 8, 46, 0.4 * boil);
      }
    }
    c.globalAlpha = 1;
    if (waving && F > at + 30) flWave(c, at, F, yS, A, t, few, lo, hi);
  }
  c.restore();
}

// ---- v0.19 OIL RIG AT SEA: the sea's surface over the swimmers, the oil slick and the sea on fire --------------------
// The sea (past the ladder, L.sea) has its surface at ocSea() = GROUND + 46 (L.slope[2]). Swimmers are drawn lower in it
// (SEA.sink in js/fort.js), so the near half of the water is painted again OVER them (drawSeaFront). ocWave = the gentle
// waves on it, ocLine = that surface as a path, ocCache = the water's colours by depth (gradients made once per canvas:
// js/sea.js paints the same water behind everything, so the two meet without a seam).
//   drawSeaFront(c, x0, x1, t)               the water from the waterline down OC_DEEP px (solid for OC_SOLID, then fading
//                                            into the water behind): a lighter band under the surface, the waterline, foam,
//                                            ripples round every swimmer, and the oil slick's near half (G.oil, if it isn't
//                                            burning) and foam where the ladder goes into the water (x0).
//   drawOilSlick(c, x0, x1, thick, t, part)  the slick floating on the sea between x0 and x1. thick 0..1 (0 = nothing): as it
//                                            grows it spreads out from the middle and gets darker and thicker. A rainbow
//                                            sheen, ragged ends with blobs drifting off them, the whole slick drifting
//                                            slowly. part 'front' = only its near half (drawSeaFront calls that), otherwise
//                                            all of it (the far half lies on the surface band behind the swimmers).
//   drawSeaFire(c, x0, x1, k, t)             the slick on fire, in front of the swimmers. k 0..1 = how hard it burns (1 = a
//                                            roaring wall of flames, 0.3 = dying flames): charred, glowing oil on the water,
//                                            two rows of flames dancing, big tongues flaring up, smoke rising, embers, and
//                                            the fire's light on the water and on everything near it ('lighter').
// Worked out from the clock and hashes: nothing to keep or send, no allocations per frame (the flames go through FA_FL).
const OC_DEEP = 48, OC_SOLID = 28;   // the front strip: solid down to OC_SOLID below the waterline, faded out by OC_DEEP
const OC_COLS = [[0, [74, 156, 200]], [7, [54, 128, 180]], [40, [38, 98, 150]], [100, [28, 74, 124]], [200, [20, 54, 98]]];   // the water by depth
const OC_SHEEN = ['#b06bff', '#4fb8ff', '#58f0a0', '#ffd84a', '#ff6ac8'];   // the oil's rainbow sheen
const OC_DASH = [[10, 18], [14, 24], [8, 20], [12, 16], [6, 22]], OC_NODASH = [], OC_FOAM = [3, 7, 9, 5];
const OC_NIGHT = [12, 30, 64], OC_NK = 0.4;   // the water at night: this much closer to a deep navy
let OC_C = null, OC_Y = 0, OC_N = -1, OC_BODY = null, OC_FRONT = null, OC_BAND = null, OC_SC = null, OC_SOFT = null;
const ocSea = () => GROUND + (G.level && G.level.slope ? G.level.slope[2] : 46);
const ocWave = (x, t) => Math.sin(x * 0.045 + t * 1.7) * 1.4 + Math.sin(x * 0.012 - t * 0.8) * 1.3;
function ocCol(d, a, nk) {   // the water's colour d px below the surface (nk = how far towards night)
  let i = 1; while (i < OC_COLS.length - 1 && OC_COLS[i][0] < d) i++;
  const [da, ca] = OC_COLS[i - 1], [db, cb] = OC_COLS[i], u = clamp((d - da) / (db - da), 0, 1), m = j => Math.round(lerp(lerp(ca[j], cb[j], u), OC_NIGHT[j], nk));
  return `rgba(${m(0)},${m(1)},${m(2)},${a})`;
}
function ocCache(c, yS) {   // the water's gradients (world y): made again only when the canvas or the dusk changes
  const nq = Math.round(clamp(G.night || 0, 0, 1) * 10);
  if (OC_C === c && OC_Y === yS && OC_N === nq) return;
  OC_C = c; OC_Y = yS; OC_N = nq;
  const nk = nq / 10 * OC_NK;
  OC_BODY = c.createLinearGradient(0, yS - 3, 0, yS + 200);   // the water itself, down to the bottom of the screen
  for (const [d] of OC_COLS) OC_BODY.addColorStop(clamp((d + 3) / 203, 0, 1), ocCol(d, 1, nk));
  OC_FRONT = c.createLinearGradient(0, yS - 3, 0, yS + OC_DEEP);   // the same water over the swimmers, fading out at the bottom
  for (const [d, a] of [[0, 1], [7, 1], [OC_SOLID, 1], [OC_SOLID + 8, 0.75], [OC_DEEP, 0]]) OC_FRONT.addColorStop((d + 3) / (OC_DEEP + 3), ocCol(d, a, nk));
  OC_BAND = c.createLinearGradient(0, yS - 20, 0, yS + 1);   // the near surface just above the waterline: the sky in it
  OC_BAND.addColorStop(0, 'rgba(122,170,214,0)'); OC_BAND.addColorStop(0.5, 'rgba(122,176,218,0.5)'); OC_BAND.addColorStop(1, 'rgba(128,190,226,0.95)');
}
function ocSoft(c, x, y, rx, ry, a, kind) {   // a soft round blob, kind 0 = the fire's light, 1 = smoke, 2 = mist (cached per canvas)
  if (!(rx > 0.5) || !(ry > 0.5) || !(a > 0.004)) return;
  if (OC_SC !== c) {
    OC_SOFT = [['255,140,40', 0.45], ['34,28,34', 0.55], ['226,240,250', 0.5]].map(([rgb, m]) => {
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(m, `rgba(${rgb},0.5)`); gr.addColorStop(1, `rgba(${rgb},0)`);
      return gr;
    });
    OC_SC = c;
  }
  const ga = c.globalAlpha;
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = ga * Math.min(1, a); c.fillStyle = OC_SOFT[kind]; c.fillRect(-1, -1, 2, 2); c.restore();
}
// The wavy surface from xa to xb (either way), y = its level, ph = a phase (lineTo, so it can continue a path).
function ocLine(c, xa, xb, y, t, ph = 0, k = 1) {
  c.lineTo(xa, y + ocWave(xa + ph, t) * k);
  if (xb > xa) for (let x = Math.floor(xa / 12) * 12 + 12; x < xb; x += 12) c.lineTo(x, y + ocWave(x + ph, t) * k);
  else for (let x = Math.ceil(xa / 12) * 12 - 12; x > xb; x -= 12) c.lineTo(x, y + ocWave(x + ph, t) * k);
  c.lineTo(xb, y + ocWave(xb + ph, t) * k);
}
function drawSeaFront(c, x0, x1, t) {
  const lo = Math.max(x0, G.camX - 30), hi = Math.min(x1, G.camX + VW + 30);
  if (!(hi > lo)) return;
  const yS = ocSea(), few = typeof IS_TOUCH !== 'undefined' && IS_TOUCH;
  ocCache(c, yS);
  c.beginPath(); c.moveTo(lo, yS + OC_DEEP); ocLine(c, lo, hi, yS, t); c.lineTo(hi, yS + OC_DEEP); c.closePath();   // the water over the swimmers
  c.fillStyle = OC_FRONT; c.fill();
  c.beginPath(); c.moveTo(lo, yS + 6); ocLine(c, lo, hi, yS, t); ocLine(c, hi, lo, yS + 7, t + 0.7, 40, 0.8); c.closePath();   // the lighter band just under the surface
  c.fillStyle = 'rgba(160,220,244,0.32)'; c.fill();
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(196,236,250,0.18)'; c.lineWidth = 1.4; c.beginPath();   // ripples of light under it
  c.moveTo(lo, yS + 15 + ocWave(lo + 90, t * 1.3) * 1.6); ocLine(c, lo, hi, yS + 15, t * 1.3, 90, 1.6); c.stroke();
  c.beginPath(); c.moveTo(lo, yS); ocLine(c, lo, hi, yS, t); c.strokeStyle = 'rgba(214,244,255,0.4)'; c.lineWidth = 4.5; c.stroke();   // the waterline
  c.strokeStyle = '#effbff'; c.lineWidth = 1.7; c.stroke();
  c.setLineDash(OC_FOAM); c.lineDashOffset = -t * 14; c.strokeStyle = 'rgba(240,252,255,0.75)'; c.lineWidth = 1.5; c.beginPath();   // foam lines drifting along
  c.moveTo(lo, yS + 4 + ocWave(lo + 30, t + 1.1) * 0.6); ocLine(c, lo, hi, yS + 4, t + 1.1, 30, 0.6); c.stroke();
  c.setLineDash(OC_NODASH); c.lineDashOffset = 0;
  // Ripples round every swimmer (the near half of the ring), and a splash now and then as they paddle.
  if (G.zombies && G.zombies.length) {
    c.beginPath(); let k = 0;
    for (const z of G.zombies) {
      if (z.dead || (z.T && z.T.fly) || z.x < lo - 30 || z.x > hi + 30 || z.x < x0 || z.y < yS - 6) continue;
      if (++k > (few ? 50 : 90)) break;
      const wy = yS + ocWave(z.x, t), rx = (z.w || 30) * 0.55 + 6 + Math.sin(t * 6 + z.x) * 1.4, ry = 3.4 + Math.sin(t * 5 + z.x * 0.3) * 0.7;
      c.moveTo(z.x + rx, wy); c.ellipse(z.x, wy, rx, ry, 0, 0, Math.PI);
      c.moveTo(z.x + rx + 9, wy + 1); c.ellipse(z.x, wy + 1, rx + 9, ry + 2, 0, 0.35, Math.PI - 0.35);
    }
    if (k) {
      c.strokeStyle = 'rgba(214,244,255,0.5)'; c.lineWidth = 3.5; c.stroke(); c.strokeStyle = '#f4fdff'; c.lineWidth = 1.5; c.stroke();
      c.fillStyle = '#f4fdff'; c.beginPath(); k = 0;
      for (const z of G.zombies) {
        if (z.dead || (z.T && z.T.fly) || z.x < lo || z.x > hi || z.x < x0 || z.y < yS - 6) continue;
        if (++k > (few ? 30 : 60)) break;
        const ph = faFrac(t * 1.9 + hash(z.x * 0.013)), wy = yS + ocWave(z.x, t), f = z.facing || -1;
        for (let j = 0; j < 3; j++) {   // droplets kicked up in front of it
          const s = ph - j * 0.07; if (s < 0 || s > 0.5) continue;
          const u = s * 2, px = z.x + f * ((z.w || 30) * 0.4 + 4 + u * (8 + 5 * j)), py = wy - 4 - Math.sin(u * Math.PI) * (7 + 3 * j), r = 1.7 - j * 0.35;
          c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
        }
      }
      c.fill();
    }
  }
  if (G.oil && G.level && G.level.oil && !(G.oil.burnT > 0)) drawOilSlick(c, G.level.oil[0], G.level.oil[1], G.oil.thick, t, 'front');   // the slick's near half
  if (x0 > lo - 30 && x0 < hi + 30) {   // foam where the ladder goes into the water
    c.fillStyle = 'rgba(244,252,255,0.85)'; c.beginPath();
    for (let i = 0; i < 6; i++) {
      const px = x0 - 6 + i * 4 + Math.sin(t * 3 + i) * 1.5, py = yS + 1 + Math.sin(t * 4.2 + i * 1.7) * 1.2, r = 2.2 + 1.6 * hash(i * 2.3) + Math.sin(t * 5 + i) * 0.6;
      c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
    }
    c.fill();
  }
  c.lineJoin = 'miter';
}
// How thick the slick is at x (0 outside it): full in the middle, thinning raggedly towards its ends (xa, xb).
function ocOilAt(x, xa, xb, t) {
  const e = Math.min(x - xa, xb - x);
  if (e <= 0) return 0;
  const r = Math.min(1, e / 80), jag = 0.78 + 0.22 * Math.sin(x * 0.083 + t * 0.35) * Math.sin(x * 0.031 - t * 0.2 + 1.3);
  return Math.sqrt(r) * jag * (r < 1 ? 0.55 + 0.45 * hash(Math.floor(x / 14) * 0.37) : 1);
}
function drawOilSlick(c, x0, x1, thick, t, part) {
  const A = clamp(+thick || 0, 0, 1);
  if (A < 0.02 || !(x1 > x0)) return;
  const yS = ocSea(), mid = (x0 + x1) / 2 + Math.sin(t * 0.11) * 16, hw = (x1 - x0) / 2 * (0.5 + 0.5 * A) + Math.sin(t * 0.17 + 1) * 6;
  const xa = mid - hw, xb = mid + hw, lo = Math.max(xa - 60, G.camX - 30), hi = Math.min(xb + 60, G.camX + VW + 30);
  if (!(hi > lo)) return;
  const D = 3 + 9 * A, HB = 6 + 15 * A, sa = Math.max(xa, lo), sb = Math.min(xb, hi), front = part === 'front';
  const top = x => yS + ocWave(x, t) - 1 - HB * ocOilAt(x, xa, xb, t) * (0.82 + 0.18 * Math.sin(x * 0.05 + t));   // the far edge of the slick
  c.lineJoin = 'round';
  if (sb > sa) {
    if (!front) {   // the far half: the slick lying on the surface above the waterline (seen from a little above)
      c.beginPath(); c.moveTo(sa, yS + ocWave(sa, t));
      for (let x = Math.floor(sa / 10) * 10 + 10; x < sb; x += 10) c.lineTo(x, top(x));
      c.lineTo(sb, yS + ocWave(sb, t)); c.closePath();
      c.fillStyle = `rgba(24,17,28,${(0.55 + 0.4 * A).toFixed(3)})`; c.fill();
      c.strokeStyle = `rgba(150,120,190,${(0.45 * A).toFixed(3)})`; c.lineWidth = 1.2; c.beginPath();   // its far edge catching the light
      for (let x = Math.floor(sa / 10) * 10 + 10, s = 0; x < sb; x += 10, s++) { if (s) c.lineTo(x, top(x)); else c.moveTo(x, top(x)); }
      c.stroke();
      c.lineWidth = 1.6;   // the rainbow sheen: flat swirls of colour drifting on it (one path per colour)
      for (let k = 0; k < OC_SHEEN.length; k++) {
        c.strokeStyle = OC_SHEEN[k]; c.globalAlpha = 0.6 * A; c.beginPath();
        for (let sx = Math.floor((sa - t * 4) / 26) * 26; sx < sb; sx += 26) {
          const i = Math.round(sx / 26); if (((i % 5) + 5) % 5 !== k) continue;
          const x = sx + t * 4 + hash(i * 1.3) * 10, th = ocOilAt(x, xa, xb, t);
          if (th < 0.35) continue;
          const y = yS + ocWave(x, t) - 1 - HB * th * (0.3 + 0.4 * hash(i * 2.1)), rx = (6 + 9 * hash(i * 3.3)) * th, ry = 1.6 + 2.2 * th * hash(i * 4.7);
          const a0 = t * 0.3 + hash(i) * 6;
          c.moveTo(x + Math.cos(a0) * rx, y + Math.sin(a0) * ry); c.ellipse(x, y, rx, ry, 0, a0, a0 + 4.2);
        }
        c.stroke();
      }
      c.globalAlpha = 1;
    }
    // the near half: a dark layer floating on the water, from the waterline down (over the swimmers when part is 'front')
    c.beginPath(); c.moveTo(sa, yS + ocWave(sa, t)); ocLine(c, sa, sb, yS, t);
    for (let x = Math.ceil(sb / 10) * 10 - 10; x > sa; x -= 10) c.lineTo(x, yS + ocWave(x, t) + 1 + D * ocOilAt(x, xa, xb, t) * (0.85 + 0.15 * Math.sin(x * 0.09 - t)));
    c.closePath(); c.fillStyle = `rgba(18,13,22,${(0.65 + 0.32 * A).toFixed(3)})`; c.fill();
    for (let i = 0; i < 3; i++) {   // the sheen along its top edge, sliding along
      c.setLineDash(OC_DASH[i + 1]); c.lineDashOffset = (i % 2 ? -1 : 1) * t * (7 + i * 3) + i * 9;
      c.strokeStyle = OC_SHEEN[(i * 2 + 1) % OC_SHEEN.length]; c.globalAlpha = 0.7 * A; c.lineWidth = 1.5; c.beginPath();
      c.moveTo(sa + 6, yS + ocWave(sa + 6, t) + 1 + i * 1.3); ocLine(c, sa + 6, sb - 6, yS + 1 + i * 1.3, t); c.stroke();
    }
    c.setLineDash(OC_NODASH); c.globalAlpha = 1;
  }
  c.fillStyle = '#fbf2ff';   // glossy glints on it
  for (let gx = Math.floor(sa / 47) * 47; gx < sb; gx += 47) {
    const h = hash(gx * 0.29), a = Math.sin(t * (1.3 + h) + gx);
    if (a < 0.45 || ocOilAt(gx + 20, xa, xb, t) < 0.5) continue;
    c.globalAlpha = Math.min(1, (a - 0.45) * 1.8) * A; c.fillRect(gx + 20 + h * 20, yS + ocWave(gx + 20, t) + (front ? 2 : -3 - h * HB * 0.6), 5 + h * 7, 1.3);
  }
  c.globalAlpha = 1;
  c.fillStyle = `rgba(20,14,24,${(0.55 + 0.35 * A).toFixed(3)})`; c.beginPath();   // blobs of oil drifting off its ragged ends
  for (let i = 0; i < 12; i++) {
    const end = i % 2 ? 1 : -1, d = 6 + 50 * hash(i * 3.7) + Math.sin(t * 0.3 + i) * 5, x = (end > 0 ? xb : xa) + end * d;
    if (x < lo || x > hi) continue;
    const rx = (4 + 10 * hash(i * 1.9)) * (0.4 + 0.6 * A) * (1 - d / 72), ry = rx * (front ? 0.3 : 0.35);
    if (rx < 1) continue;
    const y = yS + ocWave(x, t) + (front ? ry * 0.7 : -ry * 0.6);
    c.moveTo(x + rx, y); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  }
  c.fill();
  c.lineJoin = 'miter';
}
function drawSeaFire(c, x0, x1, k, t) {
  k = clamp(+k || 0, 0, 1);
  if (k < 0.01 || !(x1 > x0)) return;
  const yS = ocSea(), lo = Math.max(x0 - 30, G.camX - 60), hi = Math.min(x1 + 30, G.camX + VW + 60);
  if (!(hi > lo)) return;
  const few = typeof IS_TOUCH !== 'undefined' && IS_TOUCH, mid = (x0 + x1) / 2, hw = (x1 - x0) / 2, vlo = G.camX - 200, vhi = G.camX + VW + 200;
  const cx = clamp(mid, vlo, vhi), sa = Math.max(x0, lo), sb = Math.min(x1, hi);
  // The fire's light: a warm glow in the air over it ('lighter'), and the water round it tinted orange.
  c.save(); c.globalCompositeOperation = 'lighter';
  ocSoft(c, cx, yS - 40 - 25 * k, Math.min(hw + 110, VW), 55 + 70 * k, 0.32 + 0.38 * k, 0);
  c.restore();
  ocSoft(c, cx, yS + 16, Math.min(hw + 90, VW), 34, 0.3 + 0.35 * k, 0);
  // Smoke rolling up from it and drifting off with the wind (behind the flames).
  const ns = few ? 7 : 12;
  for (let i = 0; i < ns; i++) {
    const P = 3.4 + 2.4 * hash(i * 2.9), u = t / P + hash(i * 6.1), cyc = Math.floor(u), ph = u - cyc;
    const sx = x0 + 20 + hash(i * 4.3 + cyc * 0.71) * (x1 - x0 - 40) + ph * (50 + 50 * hash(i)), sy = yS - 40 - 50 * k - ph * (160 + 140 * hash(i * 1.7));
    if (sx < vlo || sx > vhi) continue;
    const r = (18 + 38 * ph) * (0.55 + 0.45 * k);
    ocSoft(c, sx, sy, r * 1.25, r, (0.55 + 0.25 * k) * Math.sin(ph * Math.PI) ** 0.6, 1);
  }
  if (sb > sa) {
    // The burning oil on the water (charred, glowing), its ends ragged like the slick's.
    c.beginPath(); c.moveTo(sa, yS + ocWave(sa, t)); ocLine(c, sa, sb, yS - 1, t);
    for (let x = Math.ceil(sb / 10) * 10 - 10; x > sa; x -= 10) c.lineTo(x, yS + ocWave(x, t) + 1 + 9 * ocOilAt(x, x0, x1, t));
    c.closePath(); c.fillStyle = '#2c1410'; c.fill();
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = `rgba(255,96,24,${(0.3 + 0.35 * k).toFixed(3)})`; c.fill();
    c.restore();
    // Its reflection flickering in the water under it.
    c.fillStyle = '#ffb040';
    for (let rx = Math.floor(sa / 19) * 19; rx < sb; rx += 19) {
      const h = hash(rx * 0.41), f = Math.sin(t * (6 + 5 * h) + rx), th = ocOilAt(rx, x0, x1, t);
      if (f < -0.2 || th < 0.2) continue;
      const ry = yS + 9 + h * 26 + Math.sin(t * 2 + rx) * 1.5, w = (5 + 14 * hash(rx * 1.3)) * th * (1 - (ry - yS) / 50);
      c.globalAlpha = (0.25 + 0.4 * k) * (f + 0.2) * (1 - (ry - yS - 9) / 40); c.fillRect(rx + h * 10 - w / 2, ry, w, 1.6);
    }
    c.globalAlpha = 1;
  }
  // Flames: tall ones at the back (a little see-through, with gaps, so the burning swimmers show), low ones licking the
  // water in front, and every so often a big tongue roaring up. Fewer and smaller as it dies down.
  for (let row = 0; row < 2; row++) {
    const sp = row ? 13 : 17, i0 = Math.max(0, Math.floor((lo - x0) / sp) - 1), i1 = Math.min(Math.ceil((x1 - x0) / sp), Math.ceil((hi - x0) / sp) + 1);
    let n = 0;
    for (let i = i0; i <= i1 && n < 42; i++) {
      const hs = hash(i * 3.7 + row * 11);
      if (hs > 0.25 + 0.75 * k || (!row && hash(i * 9.3 + Math.floor(t * 0.7 + hash(i) * 3)) < 0.18)) continue;   // (gaps that come and go)
      const x = x0 + (i + (row ? (hash(i * 4.1) - 0.5) * 0.7 : 0.5)) * sp + Math.sin(t * 0.9 + i) * 3, e = clamp(Math.min(x - x0, x1 - x) / 70, 0, 1);
      if (e <= 0) continue;
      const dance = 0.68 + 0.22 * Math.sin(t * (7 + 4 * hash(i * 1.1 + row)) + i * 1.3) + 0.12 * Math.sin(t * 17.3 + i * 2.1);
      const tall = !row && hash(i * 5.3) < 0.28;
      const h = (row ? 5 + 20 * hash(i * 1.7 + 5) ** 1.5 : tall ? 58 + 40 * hash(i * 1.7) : 22 + 30 * hash(i * 1.7)) * (0.35 + 0.65 * k) * dance * (0.3 + 0.7 * e);
      const w = (row ? 10 + 7 * hash(i * 2.9) : 15 + 12 * hash(i * 2.9)) * (0.6 + 0.4 * k) * (0.5 + 0.5 * e);
      n = faFlame(n, x, yS + (row ? 4 : -1) + hash(i * 2.2) * 2, w, h, Math.sin(t * 5 + i * 1.9) * 5 * k + (tall ? 5 : 2.5));
    }
    if (!row) for (let j = 0; j < 5 && n < 48; j++) {   // big tongues roaring up
      const P = 1.2 + 0.9 * hash(j * 5.1), u = t / P + hash(j * 2.3), cyc = Math.floor(u), ph = u - cyc;
      const x = x0 + 40 + hash(j * 7.7 + cyc * 0.53) * (x1 - x0 - 80);
      if (x < lo || x > hi || hash(j * 1.3 + cyc) > 0.3 + 0.7 * k) continue;
      n = faFlame(n, x, yS - 1, 22 + 12 * k, Math.sin(ph * Math.PI) ** 2 * (60 + 70 * hash(j + cyc)) * k + 8, Math.sin(t * 4 + j) * 7 + 6);
    }
    if (!n) continue;
    if (!row) c.globalAlpha = 0.82;
    faFlames(c, n);
    c.globalAlpha = 1;
  }
  // Embers flying up out of it.
  c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#ffd36a'; c.beginPath();
  const ne = (few ? 14 : 28) * (0.4 + 0.6 * k);
  for (let i = 0; i < ne; i++) {
    const P = 1.4 + 1.2 * hash(i * 1.9), u = t / P + hash(i * 3.1), cyc = Math.floor(u), ph = u - cyc;
    const ex = x0 + 10 + hash(i * 5.3 + cyc * 0.9) * (x1 - x0 - 20) + Math.sin(t * 3 + i) * 8 + ph * 30, ey = yS - 14 - ph * (80 + 110 * hash(i * 2.7)) * (0.5 + 0.5 * k);
    if (ex < lo || ex > hi) continue;
    const r = (1.1 + 1.4 * hash(i * 7.1)) * (1 - ph * 0.6);
    c.moveTo(ex + r, ey); c.arc(ex, ey, r, 0, Math.PI * 2);
  }
  c.fill(); c.restore();
}

// ---- Washington DC (v0.20): the Guardian Mech's bay ---------------------------------------------------------------
// drawFortBack draws it just before the parked mech: x = the bay's middle, on the plaza at GROUND; night 0..1. A concrete
// pad (flush with the plaza) with yellow-and-black hazard stripes along its front and painted parking marks; behind it a
// yellow steel gantry (two lattice posts with docking arms, a ladder, a box beam across the top with a hoist hook; open in
// the middle, so the mech shows in front of it); a thick power cable from the beam sagging over to a socket box on the
// keep's wall on the left; a floodlight on the beam that lights the pad at night, and an amber beacon. It looks right
// empty too (the hook and the charging lead swing a little more when the mech has walked off).
const BAY_DIM = { hw: 72, post: 62, top: 204, beam: 14 };   // the pad's half width, the posts' distance from the middle, the beam's top (above GROUND), its depth
const BAY_Y = '#e8b42a', BAY_YD = '#b4841a', BAY_YL = '#ffd860', BAY_STEEL = '#2a2c34', BAY_DASH = [2.4, 1.6], BAY_NODASH = [];
function bayPost(c, x, y0, y1) {   // a lattice post (x = its middle) from y0 (top) down to y1: two rails and zig-zag bracing
  c.fillStyle = BAY_YD; c.fillRect(x - 7, y0, 3.4, y1 - y0); c.fillRect(x + 3.6, y0, 3.4, y1 - y0);
  c.fillStyle = BAY_Y; c.fillRect(x - 6.4, y0, 2, y1 - y0); c.fillRect(x + 4.2, y0, 2, y1 - y0);
  c.strokeStyle = BAY_YD; c.lineWidth = 1.6; c.beginPath();
  for (let y = y1, s = 0; y > y0 + 10; y -= 14, s++) { c.moveTo(x - 4, y); c.lineTo(x + 4, y - 14); if (s % 3 === 0) { c.moveTo(x - 4, y); c.lineTo(x + 4, y); } }
  c.stroke();
}
function drawMechBay(c, x, night, t) {
  const g = GROUND, B = BAY_DIM, hw = B.hw, top = g - B.top, by = top + B.beam, n = clamp(night || 0, 0, 1);
  const M = typeof G !== 'undefined' ? G.mech : null, empty = !M || M.pilot >= 0 || Math.abs((M.x || 0) - x) > 40;
  const xl = x - B.post, xr = x + B.post;
  // The power cable: from the beam's left end, sagging over to a socket box on the keep's wall (left of the generator).
  const kx = (G.fort && G.fort.gen ? G.fort.gen.x : x - 125) - 46, ky = g - 140;
  const ax = xl - 10, ay = top + 8, cx = (ax + kx) / 2, cy = Math.max(ay, ky) + 46;
  c.lineCap = 'round';
  c.strokeStyle = '#16161a'; c.lineWidth = 6; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(cx, cy, kx + 9, ky + 4); c.stroke();
  c.strokeStyle = '#4a4c58'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(ax, ay - 2); c.quadraticCurveTo(cx, cy - 2, kx + 9, ky + 2); c.stroke();
  c.fillStyle = '#f0c030';   // yellow bands along it
  for (let i = 1; i < 6; i++) { const u = i / 6, px = (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * cx + u * u * (kx + 9), py = (1 - u) * (1 - u) * ay + 2 * u * (1 - u) * cy + u * u * (ky + 4); c.fillRect(px - 1.5, py - 3.4, 3, 6.8); }
  c.lineCap = 'butt';
  fillRR(c, kx - 9, ky - 12, 20, 24, 3, '#5a5e68'); fillRR(c, kx - 7, ky - 10, 16, 20, 2, '#70747e');   // the socket box
  poly(c, [kx + 1, ky - 7, kx - 4, ky + 1, kx, ky + 1, kx - 2, ky + 7, kx + 5, ky - 2, kx + 1, ky - 2], '#f0c030');   // a lightning bolt on it
  const on = Math.sin(t * 3) > -0.2;
  circle(c, kx + 6, ky + 8, 1.8, on ? '#7CFC4A' : '#2a4a2a');
  // The gantry: the beam across the top (a box girder with lattice sides), the posts, the docking arms, a ladder.
  bayPost(c, xl, by - 2, g - 10); bayPost(c, xr, by - 2, g - 10);
  fillRR(c, xl - 12, g - 16, 24, 8, 2, BAY_STEEL); fillRR(c, xr - 12, g - 16, 24, 8, 2, BAY_STEEL);   // their feet, bolted down
  c.fillStyle = BAY_YD; c.fillRect(xl - 12, top, xr - xl + 24, B.beam);
  c.fillStyle = BAY_Y; c.fillRect(xl - 12, top, xr - xl + 24, 3); c.fillRect(xl - 12, by - 3, xr - xl + 24, 3);
  c.fillStyle = BAY_YL; c.fillRect(xl - 12, top, xr - xl + 24, 1);
  c.strokeStyle = BAY_Y; c.lineWidth = 1.6; c.beginPath();
  for (let bx = xl - 10, s = 0; bx < xr + 8; bx += 11, s++) { c.moveTo(bx, by - 3); c.lineTo(bx + 11, top + 3); }
  c.stroke();
  fillRR(c, x - 24, top + 3, 48, 8, 2, '#1e2028');   // its sign
  text(c, 'MECH BAY', x, top + 7.5, { size: 5.5, color: '#ffd860' });
  for (let d = 1; d >= -1; d -= 2) {   // the docking arms, folded back (the mech's shoulders sit between them)
    const ex = d > 0 ? xl : xr;
    c.fillStyle = BAY_STEEL; c.fillRect(ex + d * 5, g - 126, d * 16, 7); fillRR(c, ex + d * 19 - 3, g - 130, 6, 15, 2, '#3a3d48');
    c.fillStyle = BAY_Y; c.fillRect(ex + d * 5, g - 126, d * 16, 2);
    c.fillStyle = BAY_STEEL; c.fillRect(ex + d * 5, g - 64, d * 12, 6);
  }
  c.strokeStyle = '#5a5e68'; c.lineWidth = 1.6; c.beginPath();   // a ladder up the left post
  c.moveTo(xl - 15, g - 10); c.lineTo(xl - 15, by); c.moveTo(xl - 22, g - 10); c.lineTo(xl - 22, by);
  for (let y = g - 18; y > by + 4; y -= 9) { c.moveTo(xl - 22, y); c.lineTo(xl - 15, y); }
  c.stroke();
  // The hoist on the beam: a trolley, its chain and a hook, and the charging lead hanging down (they swing).
  const sw = Math.sin(t * (empty ? 1.3 : 0.6)) * (empty ? 4 : 1.2), hx = x + 22, hy = g - 150;
  fillRR(c, hx - 9, by - 2, 18, 8, 2, BAY_STEEL); circle(c, hx - 5, by + 6, 2.4, '#5a5e68'); circle(c, hx + 5, by + 6, 2.4, '#5a5e68');
  c.strokeStyle = '#6a6e78'; c.lineWidth = 1.6; c.setLineDash(BAY_DASH); c.beginPath(); c.moveTo(hx, by + 6); c.lineTo(hx + sw, hy); c.stroke(); c.setLineDash(BAY_NODASH);
  c.strokeStyle = '#3a3d48'; c.lineWidth = 3; c.beginPath(); c.arc(hx + sw, hy + 6, 5, -0.3, Math.PI * 1.1); c.stroke();
  fillRR(c, hx + sw - 4, hy - 4, 8, 6, 2, '#e8b42a');
  const lx = x - 30, lsw = Math.sin(t * (empty ? 1.1 : 0.5) + 1) * (empty ? 5 : 1.5);
  c.strokeStyle = '#16161a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(lx, by); c.quadraticCurveTo(lx - 6 + lsw * 0.4, g - 150, lx + 4 + lsw, g - 112); c.stroke();
  fillRR(c, lx + lsw, g - 114, 9, 13, 2, '#5a5e68'); c.fillStyle = '#f0c030'; c.fillRect(lx + lsw + 2, g - 104, 5, 2);   // its plug
  // The pad, flush with the plaza: seen from a little above (painted marks), then its front edge with hazard stripes.
  c.fillStyle = '#9c9a94'; c.fillRect(x - hw, g - 13, hw * 2, 13);
  c.fillStyle = '#86847e'; c.fillRect(x - hw, g - 13, hw * 2, 2);
  c.fillStyle = '#f0c030'; c.fillRect(x - hw + 6, g - 9, 18, 2.2); c.fillRect(x + hw - 24, g - 9, 18, 2.2); c.fillRect(x - 12, g - 6, 24, 2.2);   // parking marks
  c.fillStyle = 'rgba(30,30,36,0.25)'; c.beginPath(); c.ellipse(x + 6, g - 5, 30, 3.2, 0, 0, Math.PI * 2); c.fill();   // an oil stain
  c.fillStyle = '#1c1c20'; c.fillRect(x - hw, g, hw * 2, 11);
  c.fillStyle = '#f0c030'; c.beginPath();
  for (let sx = x - hw - 6; sx < x + hw; sx += 12) { const a = Math.max(x - hw, sx), b = Math.min(x + hw, sx + 6); if (b > a) { c.moveTo(a, g + 11); c.lineTo(Math.min(x + hw, a + 5), g + 1); c.lineTo(Math.min(x + hw, b + 5), g + 1); c.lineTo(b, g + 11); } }
  c.fill();
  c.fillStyle = '#d8d6d0'; c.fillRect(x - hw, g, hw * 2, 1.4);
  c.fillStyle = '#5a5850'; c.fillRect(x - hw - 1, g - 13, 2, 24); c.fillRect(x + hw - 1, g - 13, 2, 24);
  // The floodlight on the beam's left end (lighting the pad at night), and an amber beacon on its right end.
  const fx = xl + 4, fy = top - 6;
  c.fillStyle = BAY_STEEL; c.fillRect(fx - 1.5, top - 4, 3, 4);
  c.save(); c.translate(fx, fy); c.rotate(0.55); fillRR(c, -8, -6, 16, 11, 3, '#3a3d48'); c.fillStyle = n > 0.05 ? '#fff6d0' : '#c8ccd4'; c.fillRect(6, -4.5, 3, 8); c.restore();
  const bon = (t % 1.2) < 0.5;
  fillRR(c, xr + 2, top - 9, 8, 9, 2, BAY_STEEL); circle(c, xr + 6, top - 10, 4, bon ? '#ffb02a' : '#8a5a1a');
  c.save(); c.globalCompositeOperation = 'lighter';
  if (bon) dmGlow(c, xr + 6, top - 10, 22 + 14 * n, 0.5 + 0.3 * n, true);   // (a cached glow: js/dam.js)
  if (n > 0.05) {
    c.fillStyle = '#fff4c8'; c.globalAlpha = 0.1 * n; c.beginPath(); c.moveTo(fx + 4, fy + 3); c.lineTo(fx + 10, fy - 2); c.lineTo(x + hw + 10, g); c.lineTo(x - hw + 30, g); c.closePath(); c.fill();   // the light cone down onto the pad
    c.globalAlpha = 0.12 * n; c.beginPath(); c.ellipse(x + 10, g - 6, hw * 0.9, 9, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1;
    dmGlow(c, fx + 7, fy + 1, 28, 0.75 * n, true);
  }
  c.restore();
}

// ---- NEW YORK CITY (v0.21): THE SUBWAY ----------------------------------------------------------------------------------
// The pictures for js/subway.js. Out on the field the street has old subway tracks in it, from the BUFFER STOP (x = buffer,
// just in front of the outer wall, next to a little old station) to the TUNNEL (x = tunnel): a concrete portal in a high
// retaining wall that runs on to the end of the world. The train comes out of it front first (its left end) and backs in again.
//   drawSubwayTracks(c, buffer, tunnel, warn, night, t)   behind the zombies: the station, the track (gravel, sleepers,
//        rails), the buffer stop, crossing signals, the tunnel and its wall. warn = a train is on its way: the crossing
//        lights flash red, the portal's signal turns red and the tunnel lights up inside.
//   drawSignalLever(c, x, ready, holdK, busy, t)          inside the fort, on the ground at x: a signal post (red, yellow
//        and green lights) and a big pull lever on a cast-iron frame. ready: green light, the lever and a spot on the
//        ground glow (stand here!); holdK 0..1: the lever swings over and a ring fills round it; busy (the train is out):
//        the lever is pulled and the light is red. Neither: the yellow light (wait).
//   drawSubwayTrain(c, frontX, groundY, len, tunnelX, moving, night, t)   in front of the zombies: the EXPRESS, three
//        silver cars len long. The part still in the tunnel is drawn dark inside the opening and the portal's near pillar
//        is drawn again over it, so it comes out of the tunnel. moving: 1 = racing in (headlight beams, sparks, streaks),
//        -0.4 = backing out (red lights at the front), 0 = stopped.
// The portal's face (its two pillars and the arch round the opening) stands in front of the track; the low wing wall that
// slopes down to the left stands behind it. Pictures that never change are drawn once into little canvases (swStamp).
const SW_OPEN = 150, SW_JAMB = 26, SW_SPRING = 92, SW_TOP = 228;   // the portal: the opening's width, a pillar's width, where the arch starts, its top (above GROUND)
const SW_WALL = 202, SW_WING = 150;      // the retaining wall's height; how far left the wing wall reaches
const SW_PLAT = [24, 214];               // the station's platform: from buffer + [0] to buffer + [1]
const SW_GAP = 10, SW_PX = 6, SW_PY = 112, SW_PH = 116;   // between the cars; a car picture's margin, top (above the rails) and height
const SW_SPR = {}, SW_CARS = {}, SW_GL = {}, SW_WHEELS = [], SW_AXLES = [16, 44];   // (the wheels: 16 and 44 px in from each end of a car)
const swWrap = (v, span) => ((v % span) + span) % span;
let SW_GLC = null, SW_BED = null, SW_BEDC = null;
const swFontOK = () => !document.fonts || !document.fonts.check || document.fonts.check('12px ' + FONT);
function swStamp(c, key, x, y, w, h, ox, oy, draw, a, b, d) {   // like cpStamp (js/capital.js): drawn once at twice the size, then stamped
  let cv = SW_SPR[key];
  if (!cv) {
    if (!swFontOK()) { draw(c, a, b, d); return null; }   // (writing waits for the game's font)
    cv = SW_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, a, b, d);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
  return cv;
}
function swGlow(c, x, y, r, a, rgb) {   // a soft round light in any colour (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  if (SW_GLC !== c) { SW_GLC = c; for (const k in SW_GL) delete SW_GL[k]; }
  let gr = SW_GL[rgb];
  if (!gr) { gr = SW_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(r, r); c.globalAlpha = a; c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
function swOpening(c, X) {   // the tunnel's opening (added to the current path): straight sides, the arch, down to the ground's front edge
  const g = GROUND, R = SW_OPEN / 2;
  c.moveTo(X, g + 4); c.lineTo(X, g - SW_SPRING); c.arc(X + R, g - SW_SPRING, R, Math.PI, 0); c.lineTo(X + SW_OPEN, g + 4); c.closePath();
}

// The track bed: gravel and wooden sleepers, as one repeating picture (a pattern lined up with the world), then the rails.
function swBedPattern(c) {
  if (SW_BEDC === c && SW_BED) return SW_BED;
  const cv = document.createElement('canvas'); cv.width = 80; cv.height = 30;
  const g = cv.getContext('2d'); g.scale(2, 2);
  g.fillStyle = '#58544e'; g.fillRect(0, 0, 40, 15);
  const cols = ['#6e6a62', '#46423e', '#7e786e', '#3a3734'];
  for (let i = 0; i < 46; i++) { g.fillStyle = cols[i % 4]; g.fillRect(hash(i * 3.3) * 39, hash(i * 7.1 + 2) * 14, 1.6 + hash(i) * 1.6, 1.2 + hash(i * 1.7) * 1.2); }
  for (const sx of [4, 24]) {   // the sleepers, seen from a little above: dark wood, a lighter top, a bolt plate at each rail
    g.fillStyle = '#3e2c22'; g.beginPath(); g.moveTo(sx + 3, 1); g.lineTo(sx + 12, 1); g.lineTo(sx + 10, 15); g.lineTo(sx, 15); g.closePath(); g.fill();
    g.fillStyle = '#5a4030'; g.beginPath(); g.moveTo(sx + 3, 1); g.lineTo(sx + 7, 1); g.lineTo(sx + 4.6, 15); g.lineTo(sx, 15); g.closePath(); g.fill();
    g.fillStyle = '#2a2a30'; g.fillRect(sx + 3, 2.5, 7, 1.6); g.fillRect(sx + 1.2, 11, 8, 2);
  }
  SW_BED = c.createPattern(cv, 'repeat'); SW_BEDC = c;
  if (SW_BED && SW_BED.setTransform && typeof DOMMatrix === 'function') SW_BED.setTransform(new DOMMatrix([0.5, 0, 0, 0.5, 0, GROUND - 13]));
  return SW_BED;
}
function swRails(c, a, b) {   // the far rail and the near rail (the train's wheels run on it), steel with a shiny top
  const g = GROUND;
  c.fillStyle = '#2e2e36'; c.fillRect(a, g - 11, b - a, 2.4); c.fillRect(a, g - 3, b - a, 3.4);
  c.fillStyle = '#a6aab6'; c.fillRect(a, g - 11.4, b - a, 1); c.fillStyle = '#d2d6e0'; c.fillRect(a, g - 3.4, b - a, 1.3);
}

// The old station by the buffer stop (stamped; x0 = the platform's left end): a platform behind the track with a yellow
// edge, green iron columns holding up a canopy with a frilly edge, the station's sign (BAGEL ST, a made-up street) hanging a
// bit crooked, the route's Z sign, a bench, a bin, two green globe lamps at the ends (their glow: swStationLights).
function swStationArt(c, x0) {
  const g = GROUND, x1 = x0 + SW_PLAT[1] - SW_PLAT[0], py = g - 30, w = x1 - x0;
  c.fillStyle = '#8a8478'; c.fillRect(x0, py, w, 18);   // the platform: its face towards the track, its edge
  c.fillStyle = '#76706a'; for (let bx = x0; bx < x1; bx += 30) c.fillRect(bx, py + 3, 1.2, 15);
  c.fillStyle = '#2a2830'; c.fillRect(x0, g - 15, w, 3);
  c.fillStyle = '#a8a296'; c.fillRect(x0, py - 4, w, 4);
  c.fillStyle = '#e8c030'; c.fillRect(x0, py - 1.6, w, 2.2);
  const cols = [x0 + 32, x0 + 95, x0 + 158], roof = g - 118;
  c.fillStyle = '#2f5a44';   // the columns, their bases and capitals
  for (const cx of cols) { c.fillRect(cx - 2.6, roof + 6, 5.2, py - 4 - roof - 6); c.fillRect(cx - 5, py - 9, 10, 5); c.fillRect(cx - 6, roof + 6, 12, 4); }
  c.fillStyle = '#4a8064'; for (const cx of cols) c.fillRect(cx - 1.6, roof + 10, 1.4, py - roof - 22);
  c.strokeStyle = '#2f5a44'; c.lineWidth = 1.6; c.beginPath();   // little curly brackets under the canopy
  for (const cx of cols) for (const d of [-1, 1]) { c.moveTo(cx, roof + 22); c.quadraticCurveTo(cx + d * 4, roof + 10, cx + d * 16, roof + 8); }
  c.stroke();
  c.fillStyle = '#244636'; c.fillRect(x0 - 6, roof - 6, w + 12, 12);   // the canopy, its frilly edge
  c.fillStyle = '#3a6a52'; c.fillRect(x0 - 6, roof - 6, w + 12, 3);
  c.fillStyle = '#244636'; c.beginPath(); for (let vx = x0 - 6; vx < x1 + 6; vx += 8) { c.moveTo(vx + 8, roof + 6); c.arc(vx + 4, roof + 6, 4, 0, Math.PI); } c.fill();
  c.fillStyle = '#1a2a24'; c.fillRect(x0 + 120, roof - 6, 14, 3);   // a missing panel
  // The station's sign on two chains (a bit crooked), the round Z sign next to it.
  c.strokeStyle = '#2a2830'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0 + 52, roof + 6); c.lineTo(x0 + 52, roof + 20); c.moveTo(x0 + 128, roof + 6); c.lineTo(x0 + 128, roof + 23); c.stroke();
  c.save(); c.translate(x0 + 90, roof + 30); c.rotate(0.04);
  fillRR(c, -44, -10, 88, 20, 2, '#141418'); c.strokeStyle = '#f2f2f2'; c.lineWidth = 1; c.strokeRect(-41, -7, 82, 14);
  text(c, 'BAGEL ST', 0, 0.6, { size: 10, color: '#ffffff' });
  c.restore();
  circle(c, x0 + 150, roof + 31, 9, '#141418'); circle(c, x0 + 150, roof + 31, 7.4, '#e8402a'); text(c, 'Z', x0 + 150, roof + 31.6, { size: 9, color: '#ffffff' });
  c.strokeStyle = '#2a2830'; c.beginPath(); c.moveTo(x0 + 150, roof + 6); c.lineTo(x0 + 150, roof + 22); c.stroke();
  // A bench and a bin on the platform.
  const bx = x0 + 112, by = py - 4;
  c.fillStyle = '#2a2830'; c.fillRect(bx - 22, by - 12, 2.4, 12); c.fillRect(bx + 20, by - 12, 2.4, 12);
  c.fillStyle = '#9a6a3a'; c.fillRect(bx - 25, by - 13, 50, 3); c.fillRect(bx - 25, by - 22, 50, 2.6); c.fillRect(bx - 25, by - 27, 50, 2.6);
  c.fillStyle = '#2a2830'; c.fillRect(bx - 22, by - 28, 2, 16); c.fillRect(bx + 20, by - 28, 2, 16);
  fillRR(c, x0 + 60, by - 20, 13, 20, 2, '#3a4a42'); c.fillStyle = '#4e6258'; c.fillRect(x0 + 61, by - 19, 3, 18); c.fillStyle = '#2a3430'; c.fillRect(x0 + 59, by - 21, 15, 3);
  // The globe lamps: posts with a ring, the glass globes.
  for (const lx of [x0 + 8, x1 - 8]) {
    c.fillStyle = '#2f5a44'; c.fillRect(lx - 1.6, py - 52, 3.2, 48); c.fillRect(lx - 4, py - 8, 8, 4); c.fillRect(lx - 3.6, py - 54, 7.2, 3);
    circle(c, lx, py - 61, 7, '#7ad890'); circle(c, lx - 2, py - 63, 2.4, '#d8ffe0');
  }
}
function swStationLights(c, x0, t, n) {
  const x1 = x0 + SW_PLAT[1] - SW_PLAT[0], y = GROUND - 91;
  c.save(); c.globalCompositeOperation = 'lighter';
  swGlow(c, x0 + 8, y, 26 + 26 * n, 0.3 + 0.45 * n, '120,255,150'); swGlow(c, x1 - 8, y, 26 + 26 * n, 0.3 + 0.45 * n, '120,255,150');
  c.restore();
}

// The buffer stop at the end of the track (stamped; x = the buffers' faces, towards the tunnel): the rails bend up into it,
// two braces behind, a beam with red and white stripes, a round buffer, a red lamp on top (its glow: drawSubwayTracks).
function swBufferArt(c, x) {
  const g = GROUND, b0 = x - 36, b1 = x - 6, by = g - 36;
  c.strokeStyle = '#3a3a42'; c.lineWidth = 4; c.beginPath();   // the braces down to the track behind it, the rails bent up
  c.moveTo(b0 + 4, by + 6); c.lineTo(b0 - 26, g - 4); c.moveTo(b1 - 6, by + 8); c.lineTo(b0 - 12, g - 4);
  c.moveTo(b1 - 2, g - 2); c.quadraticCurveTo(b1 - 2, by + 14, b1 - 6, by + 12);
  c.stroke();
  c.fillStyle = '#2a2a30'; c.fillRect(b0 - 32, g - 5, 48, 4);
  fillRR(c, b0, by, b1 - b0, 16, 2, '#f2efe8');   // the beam
  c.save(); c.beginPath(); c.rect(b0, by, b1 - b0, 16); c.clip();
  c.fillStyle = '#d8302a'; for (let i = -16; i < 40; i += 12) poly(c, [b0 + i, by + 16, b0 + i + 6, by + 16, b0 + i + 22, by, b0 + i + 16, by]);
  c.restore();
  c.strokeStyle = '#2a2a30'; c.lineWidth = 1.4; c.strokeRect(b0, by, b1 - b0, 16);
  fillRR(c, b1, by + 3, 4, 10, 1, '#3a3a42'); fillRR(c, b1 + 3, by + 1, 3, 14, 1.5, '#5a5e68'); c.fillStyle = '#9aa0aa'; c.fillRect(b1 + 3.6, by + 2, 1, 12);   // the buffer and its plate
  c.fillStyle = '#2a2a30'; c.fillRect(b0 + 13, by - 12, 4, 12);   // the lamp
  fillRR(c, b0 + 9, by - 22, 12, 11, 3, '#2a2a30'); circle(c, b0 + 15, by - 16.5, 3.6, '#8a2a24');
}

// A crossing signal by the track (stamped; x = its post): a white post, a crossbuck, two round lights on a black bar, a
// little box at its foot. (The lights: drawSubwayTracks.)
function swCrossArt(c, x) {
  const g = GROUND - 14;
  fillRR(c, x - 7, g - 20, 14, 20, 2, '#2a2a32'); c.fillStyle = '#3e3e48'; c.fillRect(x - 6, g - 19, 3, 18);
  c.fillStyle = '#d8d8e0'; c.fillRect(x - 2.4, g - 128, 4.8, 110);
  c.fillStyle = '#1e1e24'; for (let y = g - 40; y < g - 20; y += 8) c.fillRect(x - 2.4, y, 4.8, 4);
  c.fillStyle = '#9a9aa6'; c.fillRect(x + 1, g - 126, 1.4, 106);
  for (const a of [0.62, -0.62]) {   // the crossbuck: two white boards with black edges
    c.save(); c.translate(x, g - 118); c.rotate(a);
    fillRR(c, -25, -4.5, 50, 9, 2, '#1e1e24'); fillRR(c, -23.6, -3.2, 47.2, 6.4, 1.6, '#f4f4f0');
    c.restore();
  }
  circle(c, x, g - 118, 2.2, '#5a5a66');
  fillRR(c, x - 24, g - 92, 48, 5, 2, '#1e1e24');   // the bar and the lights' black backs, with hoods
  for (const d of [-1, 1]) {
    circle(c, x + d * 16, g - 89.5, 9.5, '#1e1e24'); circle(c, x + d * 16, g - 89.5, 6, '#4a1414');
    c.strokeStyle = '#1e1e24'; c.lineWidth = 2.6; c.beginPath(); c.arc(x + d * 16, g - 89.5, 9, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
  }
}
const SW_CROSS = [0, 0, 0];
function swCrossings(buffer, tunnel) { SW_CROSS[0] = buffer + 232; SW_CROSS[1] = (buffer + tunnel) / 2 + 60; SW_CROSS[2] = tunnel - 66; return SW_CROSS; }   // where the crossing signals stand

// The wing wall behind the track on the left of the portal (stamped): its top slopes down to the ground, with a coping.
function swWingArt(c, X) {
  const g = GROUND, xa = X - SW_WING, xb = X - SW_JAMB + 6, ya = g - 18, yb = g - 162, foot = g - 12;
  c.fillStyle = '#6a6660'; c.beginPath(); c.moveTo(xa, foot); c.lineTo(xa, ya); c.lineTo(xb, yb); c.lineTo(xb, foot); c.closePath(); c.fill();
  c.save(); c.clip();
  c.fillStyle = '#5c5852'; for (let y = foot - 16; y > yb; y -= 18) c.fillRect(xa, y, xb - xa, 1.4);
  for (let vx = xa + 30; vx < xb; vx += 34) c.fillRect(vx, yb, 1.4, foot - yb);
  c.fillStyle = 'rgba(30,26,34,0.18)'; for (let i = 0; i < 6; i++) { const sx = xa + 14 + i * 21; c.fillRect(sx, ya - (sx - xa) * (ya - yb) / (xb - xa), 3, 60 + hash(i) * 50); }   // water stains
  c.restore();
  c.fillStyle = '#8e8a84'; c.beginPath(); c.moveTo(xa - 3, ya + 2); c.lineTo(xa - 3, ya - 4); c.lineTo(xb, yb - 6); c.lineTo(xb, yb); c.closePath(); c.fill();   // the coping
  c.fillStyle = '#4a7a3a'; c.beginPath();   // tufts of weeds on top
  for (let i = 0; i < 9; i++) { const u = 0.06 + i * 0.11 + hash(i * 1.3) * 0.04, px = lerp(xa, xb, u), py = lerp(ya, yb, u) - 4; for (let b = -2; b <= 2; b++) { c.moveTo(px + b * 2 - 1.2, py + 1); c.lineTo(px + b * 3.4 + hash(i + b) * 2, py - 5 - hash(i * 2 + b) * 6); c.lineTo(px + b * 2 + 1.2, py + 1); } }
  c.fill();
}
function swIvy(c, x, y, len, seed) {   // a strand of ivy hanging down from (x, y): a thin stem with leaves on both sides, smaller at the end
  c.strokeStyle = '#2e4a26'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x, y);
  for (let d = 4; d <= len; d += 4) c.lineTo(x + Math.sin(d * 0.12 + seed) * 2.6, y + d);
  c.stroke();
  for (let pass = 0; pass < 2; pass++) {
    c.fillStyle = pass ? '#5a8a44' : '#3a6a30'; c.beginPath();
    for (let d = 2, i = 0; d < len; d += 5, i++) {
      const sx = x + Math.sin(d * 0.12 + seed) * 2.6, side = i % 2 ? 1 : -1, r = 3.4 * (1 - 0.5 * d / len), lx = sx + side * r * 0.9, ly = y + d + (pass ? -0.6 : 0.4);
      c.moveTo(lx + r, ly); c.ellipse(lx, ly, r, r * 0.7, side * 0.5, 0, Math.PI * 2);
    }
    c.fill();
  }
}
// The tunnel portal and the retaining wall to the end of the world (stamped; X = the opening's left side): concrete blocks,
// the arch of big stones with a keystone, the pillars' plinths and capitals, a cornice, the line's name on a plaque, a lamp
// over the arch, water stains, ivy hanging over the wall's top and an iron railing along it. The opening is left empty
// (the dark inside is drawn first, by swTunnelInside).
function swPortalArt(c, X, x9) {
  const g = GROUND, R = SW_OPEN / 2, cx = X + R, sy = g - SW_SPRING, x0 = X - SW_JAMB, x1 = X + SW_OPEN + SW_JAMB, top = g - SW_TOP, wt = g - SW_WALL;
  // The retaining wall on the right: big concrete panels, a footing, a coping, ivy, the railing on top.
  c.fillStyle = '#6e6a66'; c.fillRect(x1, wt, x9 - x1, SW_WALL + 4);
  c.fillStyle = '#5e5a56'; for (let px = x1 + 64; px < x9; px += 64) c.fillRect(px, wt, 1.6, SW_WALL);
  c.fillRect(x1, g - 104, x9 - x1, 1.6);
  c.fillStyle = 'rgba(30,26,34,0.16)'; for (let px = x1 + 10; px < x9; px += 23) c.fillRect(px + hash(px) * 10, wt + 8, 2.6, 40 + hash(px * 1.7) * 110);
  c.fillStyle = '#54504c'; c.fillRect(x1, g - 10, x9 - x1, 14);
  c.fillStyle = '#8e8a84'; c.fillRect(x1, wt - 8, x9 - x1, 8); c.fillStyle = '#a6a29a'; c.fillRect(x1, wt - 8, x9 - x1, 2);
  c.fillStyle = '#1e1e26'; c.fillRect(x1, wt - 34, x9 - x1, 2.4); c.fillRect(x1, wt - 22, x9 - x1, 1.4);
  for (let px = x1 + 4; px < x9; px += 9) c.fillRect(px, wt - 34, 1.4, 26);
  for (let px = x1 + 10; px < x9; px += 13) { const k = hash(px * 0.37); if (k > 0.45) swIvy(c, px, wt - 3, 16 + k * 70, px); }   // ivy hanging over
  // The portal's face: blocks of concrete round the opening.
  c.fillStyle = '#86807a'; c.beginPath(); c.rect(x0, top, x1 - x0, g + 4 - top); swOpening(c, X); c.fill('evenodd');
  c.save(); c.beginPath(); c.rect(x0, top, x1 - x0, g + 4 - top); swOpening(c, X); c.clip('evenodd');
  c.fillStyle = '#74706a'; for (let y = g - 18, r = 0; y > top; y -= 18, r++) { c.fillRect(x0, y, x1 - x0, 1.4); for (let bx = x0 + (r % 2) * 22; bx < x1; bx += 44) c.fillRect(bx, y - 17, 1.4, 17); }
  c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x1 - 8, top, 8, g + 4 - top);
  c.fillStyle = 'rgba(30,26,34,0.15)'; for (let i = 0; i < 9; i++) { const sx = x0 + 6 + i * 22; c.fillRect(sx, top + 12, 3, 40 + hash(i * 2.2) * 70); }
  c.restore();
  // The arch: big stones in a ring, a keystone, then the pillars' plinths and capitals and the cornice.
  c.fillStyle = '#a49e92'; c.beginPath(); c.arc(cx, sy, R + 18, Math.PI, 0); c.arc(cx, sy, R, 0, Math.PI, true); c.closePath(); c.fill();
  c.strokeStyle = '#8a8476'; c.lineWidth = 1.4; c.beginPath();
  for (let k = 1; k < 13; k++) { const a = Math.PI + k * Math.PI / 13; c.moveTo(cx + Math.cos(a) * R, sy + Math.sin(a) * R); c.lineTo(cx + Math.cos(a) * (R + 18), sy + Math.sin(a) * (R + 18)); }
  c.stroke();
  poly(c, [cx - 9, sy - R + 1, cx + 9, sy - R + 1, cx + 12, sy - R - 24, cx - 12, sy - R - 24], '#c2bcae');
  c.fillStyle = '#a49e92'; c.fillRect(x0 - 4, sy - 2, SW_JAMB + 8, 9); c.fillRect(x1 - SW_JAMB - 4, sy - 2, SW_JAMB + 8, 9);
  c.fillStyle = '#d2cbbb'; c.fillRect(x0 - 4, sy - 2, SW_JAMB + 8, 2.4); c.fillRect(x1 - SW_JAMB - 4, sy - 2, SW_JAMB + 8, 2.4);
  c.fillStyle = '#8a8476'; c.fillRect(x0 - 3, g - 16, SW_JAMB + 6, 20); c.fillRect(x1 - SW_JAMB - 3, g - 16, SW_JAMB + 6, 20);
  c.fillStyle = '#a8a294'; c.fillRect(x0 - 3, g - 16, SW_JAMB + 6, 2.4); c.fillRect(x1 - SW_JAMB - 3, g - 16, SW_JAMB + 6, 2.4);
  c.fillStyle = '#a49e92'; c.fillRect(x0 - 8, top - 10, x1 - x0 + 16, 10); c.fillStyle = '#d2cbbb'; c.fillRect(x0 - 8, top - 10, x1 - x0 + 16, 2.6);
  c.fillStyle = '#8a8476'; c.fillRect(x0 - 6, top, x1 - x0 + 12, 2.4); for (let dx = x0 - 4; dx < x1 + 4; dx += 8) c.fillRect(dx, top + 2, 4, 3);
  // The plaque: EXPRESS LINE in gold on dark green, a Z sign on each side.
  const py = top + 22;
  fillRR(c, cx - 60, py - 10, 120, 20, 3, '#c8a24a'); fillRR(c, cx - 58, py - 8, 116, 16, 2, '#1e3a2c');
  text(c, 'EXPRESS LINE', cx, py + 0.6, { size: 9, color: '#f0d27a' });
  for (const d of [-1, 1]) { circle(c, cx + d * 76, py, 9, '#c8a24a'); circle(c, cx + d * 76, py, 7.6, '#e8402a'); text(c, 'Z', cx + d * 76, py + 0.6, { size: 9, color: '#ffffff' }); }
  // The lamp over the keystone (lit: drawSubwayTracks), and the portal's little signal on the left pillar.
  c.fillStyle = '#2a2a30'; c.fillRect(cx - 1.4, sy - R - 30, 2.8, 8); fillRR(c, cx - 6, sy - R - 40, 12, 11, 3, '#2a2a30'); c.fillStyle = '#f0e2b0'; c.fillRect(cx - 3.6, sy - R - 37, 7.2, 6);
  fillRR(c, x0 + 5, g - 76, 16, 30, 4, '#1e1e24'); circle(c, x0 + 13, g - 68, 4.6, '#3a1414'); circle(c, x0 + 13, g - 55, 4.6, '#143a1e');
}
function swPortalSignal(c, X, warn, t) {   // the portal's little signal on its near pillar: green, flashing red when a train is coming
  const sx = X - SW_JAMB + 13, y = warn ? GROUND - 68 : GROUND - 55, on = !warn || Math.sin(t * 9) > -0.3;
  circle(c, sx, y, 3.8, warn ? (on ? '#ff4a3a' : '#7a2a24') : '#5aff7a');
  if (on) { c.save(); c.globalCompositeOperation = 'lighter'; swGlow(c, sx, y, 18, 0.55, warn ? '255,80,60' : '110,255,140'); c.restore(); }
}
function swPortal(c, X, part) {   // part: 'all', or 'jamb' = just the near pillar (drawn again over the train)
  const x9 = (G.level && G.level.worldW || X + 400) + 30, x0 = X - SW_JAMB - 10, w = x9 - x0, top = GROUND - SW_TOP - 14, h = SW_TOP + 22;
  if (part !== 'jamb') { swStamp(c, 'portal' + X + '_' + x9, X, GROUND, w, h, X - x0, GROUND - top, swPortalArt, X, x9); return; }
  const cv = SW_SPR['portal' + X + '_' + x9];
  if (!cv) return;
  const sx0 = X - SW_JAMB - 4, sy0 = GROUND - SW_SPRING - 8;   // (the pillar and its capital, down to the ground's front edge)
  c.drawImage(cv, (sx0 - x0) * 2, (sy0 - top) * 2, (SW_JAMB + 4) * 2, (GROUND + 4 - sy0) * 2, sx0, sy0, SW_JAMB + 4, GROUND + 4 - sy0);
}
// Inside the tunnel's mouth: dark, the lining catching a little light, two dim lamps, the rails going in. warn: the light of
// the train coming lights it up from deep inside.
function swTunnelInside(c, X, warn, t, n) {
  const g = GROUND, R = SW_OPEN / 2;
  c.save(); c.beginPath(); swOpening(c, X); c.clip();
  c.fillStyle = '#0a0a12'; c.fillRect(X, g - SW_SPRING - R - 2, SW_OPEN, SW_SPRING + R + 8);
  c.strokeStyle = '#1e1c28'; c.lineWidth = 12; c.beginPath(); c.arc(X + R, g - SW_SPRING, R - 5, Math.PI, 0); c.lineTo(X + SW_OPEN - 5, g); c.moveTo(X + 5, g); c.lineTo(X + 5, g - SW_SPRING); c.stroke();
  c.strokeStyle = '#14121c'; c.lineWidth = 8; c.beginPath(); c.arc(X + R, g - SW_SPRING + 6, R - 22, Math.PI, 0); c.stroke();   // the next ring further in
  c.globalAlpha = 0.35; c.fillStyle = swBedPattern(c) || '#3a3630'; c.fillRect(X, g - 13, SW_OPEN, 14); swRails(c, X, X + SW_OPEN); c.globalAlpha = 1;
  c.save(); c.globalCompositeOperation = 'lighter';
  swGlow(c, X + 16, g - 74, 14, 0.5, '255,170,80'); swGlow(c, X + 128, g - 70, 14, 0.5, '255,170,80');   // two dim lamps
  c.fillStyle = '#ffb860'; c.fillRect(X + 14.5, g - 75.5, 3, 3); c.fillRect(X + 126.5, g - 71.5, 3, 3);
  if (warn) {   // here it comes!
    const p = 0.6 + 0.4 * Math.sin(t * 9);
    swGlow(c, X + 100, g - 52, 110 + 30 * p, 0.55 + 0.25 * p, '255,236,180');
    swGlow(c, X + 112, g - 34, 34 + 10 * p, 0.8, '255,250,225');
    swGlow(c, X + 112, g - 36, 9 + 4 * p, 1, '255,255,240'); swGlow(c, X + 112, g - 28, 9 + 4 * p, 1, '255,255,240');
  }
  c.restore();
  c.restore();
}

function drawSubwayTracks(c, buffer, tunnel, warn, night, t) {
  const g = GROUND, n = clamp(+night || 0, 0, 1), xa = G.camX - 40, xb = G.camX + VW + 40;
  const p0 = buffer + SW_PLAT[0], p1 = buffer + SW_PLAT[1];
  // Behind the track: the wing wall left of the portal, the station.
  if (tunnel - SW_WING < xb && tunnel > xa) swStamp(c, 'wing' + tunnel, tunnel, g, SW_WING + 10, 180, SW_WING + 6, 172, swWingArt, tunnel);
  if (p1 + 10 > xa && p0 - 10 < xb) { swStamp(c, 'station' + p0, p0, g, p1 - p0 + 20, 140, 10, 132, swStationArt, p0); swStationLights(c, p0, t, n); }
  // The track: gravel and sleepers, the rails, from just behind the buffer stop into the tunnel.
  const a = Math.max(xa, buffer - 40), b = Math.min(xb, tunnel);
  if (b > a) { c.fillStyle = swBedPattern(c) || '#58544e'; c.fillRect(a, g - 13, b - a, 14); c.fillStyle = '#7a7468'; c.fillRect(a, g + 1, b - a, 2); swRails(c, a, b); }
  // The buffer stop and its red lamp.
  if (buffer + 20 > xa && buffer - 80 < xb) {
    swStamp(c, 'buffer', buffer, g, 92, 66, 72, 62, swBufferArt, buffer);
    const lx = buffer - 21, ly = g - 52.5, on = warn ? Math.sin(t * 10) > 0 : true;
    if (on) { circle(c, lx, ly, 3.2, '#ff4a3a'); c.save(); c.globalCompositeOperation = 'lighter'; dmGlow(c, lx, ly, 16 + 14 * n, 0.5 + 0.3 * n, false); c.restore(); }   // (js/dam.js)
  }
  // Crossing signals: their lights flash in turn when a train is coming.
  for (const x of swCrossings(buffer, tunnel)) {
    if (x < xa - 30 || x > xb + 30) continue;
    swStamp(c, 'cross', x, g, 56, 156, 28, 152, swCrossArt, x);
    if (warn) {
      const side = Math.sin(t * 9) > 0 ? -1 : 1, lx = x + side * 16, ly = g - 14 - 89.5;
      circle(c, lx, ly, 6, '#ff3a2a'); circle(c, lx - 1.6, ly - 1.6, 2, '#ffc0b0');
      c.save(); c.globalCompositeOperation = 'lighter'; dmGlow(c, lx, ly, 34, 0.75, false); c.restore();
    }
  }
  // The tunnel: its dark inside, then the portal (with the wall to the end of the world), its lights.
  if (tunnel - SW_JAMB - 10 < xb) {   // (the wall runs on to the end of the world)
    if (tunnel + SW_OPEN > xa && tunnel < xb) swTunnelInside(c, tunnel, warn, t, n);
    swPortal(c, tunnel, 'all');
    const cx = tunnel + SW_OPEN / 2, ly = g - SW_SPRING - SW_OPEN / 2 - 34;
    c.save(); c.globalCompositeOperation = 'lighter';
    dmGlow(c, cx, ly, 20 + 26 * n, 0.35 + 0.4 * n, true);
    if (n > 0.05) { c.fillStyle = '#ffe8b0'; c.globalAlpha = 0.07 * n; c.beginPath(); c.moveTo(cx - 4, ly + 3); c.lineTo(cx + 4, ly + 3); c.lineTo(cx + 46, ly + 60); c.lineTo(cx - 46, ly + 60); c.closePath(); c.fill(); }
    c.restore();
    swPortalSignal(c, tunnel, warn, t);

  }
}

// ---- The signal lever ----
// (x = where to stand, on the ground. It stands between Tower 3 and the inner wall, so it is narrow: the frame sits a little
// right of x (Tower 3's leg comes down just left of it), the signal post right next to the wall.)
const SW_LF = 5, SW_LM = 17;   // the lever's frame and the signal post: how far right of x
const SW_LEVER = [0.2, -0.8];   // the lever's angle from upright: ready (leaning towards the wall), pulled (towards the keep)
function swLeverArt(c, x0) {   // the parts that never change: the frame, the post, the signal's housing, a sign
  const g = GROUND, mx = x0 + SW_LM, x = x0 + SW_LF;
  fillRR(c, x - 20, g - 7, 46, 9, 2, '#8d8a82'); c.fillStyle = '#a6a39a'; c.fillRect(x - 20, g - 7, 46, 2);   // a concrete pad
  c.fillStyle = '#4a4e58'; c.fillRect(mx - 2, g - 124, 4, 118); c.fillStyle = '#6e7480'; c.fillRect(mx - 1, g - 122, 1.2, 114);   // the signal post
  fillRR(c, mx - 6, g - 14, 12, 8, 2, '#3a3e48');
  fillRR(c, mx - 9, g - 160, 18, 44, 5, '#16181e');   // the signal's housing: three lights with hoods
  c.strokeStyle = '#16181e'; c.lineWidth = 2.4; c.beginPath();
  for (let k = 0; k < 3; k++) { const ly = g - 150 + k * 13; c.moveTo(mx - 6.5, ly - 2); c.quadraticCurveTo(mx, ly - 9, mx + 6.5, ly - 2); }
  c.stroke();
  circle(c, mx, g - 150, 4.6, '#4a1612'); circle(c, mx, g - 137, 4.6, '#4a3a12'); circle(c, mx, g - 124, 4.6, '#123a1c');
  fillRR(c, mx - 7, g - 110, 14, 6, 2, '#16181e');
  fillRR(c, mx - 10, g - 96, 20, 22, 2, '#f4f2ea'); c.strokeStyle = '#16181e'; c.lineWidth = 1.2; c.strokeRect(mx - 8.5, g - 94.5, 17, 19);   // a sign: a little train
  fillRR(c, mx - 6.5, g - 90, 13, 8, 2, '#e8402a'); c.fillStyle = '#ffe8a8'; c.fillRect(mx - 5, g - 88.6, 3, 3); c.fillRect(mx - 1, g - 88.6, 3, 3); c.fillStyle = '#16181e'; c.fillRect(mx - 6, g - 81.6, 12, 2); circle(c, mx - 3, g - 80, 1.4); circle(c, mx + 3, g - 80, 1.4);
  fillRR(c, x - 13, g - 26, 26, 20, 3, '#24402e');   // the lever's cast-iron frame, a quadrant on top for the lever
  c.fillStyle = '#365a44'; c.fillRect(x - 11, g - 24, 22, 2.4); c.fillStyle = '#1a2e22'; c.fillRect(x - 13, g - 10, 26, 4);
  c.fillStyle = '#1a2e22'; c.beginPath(); c.moveTo(x, g - 22); c.arc(x, g - 22, 15, Math.PI + 0.55, -0.42); c.closePath(); c.fill();
  c.strokeStyle = '#5a7a66'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, g - 22, 12, Math.PI + 0.62, -0.5); c.stroke();
  text(c, 'PULL', x, g - 15.6, { size: 5.5, color: '#ffd23f' });
}
function drawSignalLever(c, x0, ready, holdK, busy, t) {
  const g = GROUND, mx = x0 + SW_LM, x = x0 + SW_LF, k = clamp(+holdK || 0, 0, 1), pull = busy ? 1 : ready ? k * k * (3 - 2 * k) : 0;
  if (ready) {   // a glowing spot on the ground: stand here!
    const p = 0.5 + 0.5 * Math.sin(t * 4);
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = '#7CFC4A'; c.globalAlpha = 0.18 + 0.16 * p; c.beginPath(); c.ellipse(x0, g - 4, 34, 8, 0, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 0.3 + 0.2 * p; c.beginPath(); c.ellipse(x0, g - 4, 20, 4.5, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  swStamp(c, 'lever', x0, g, 64, 170, 22, 164, swLeverArt, x0);
  // The lever: a red shaft on its pivot, a white handle with a catch.
  const ang = lerp(SW_LEVER[0], SW_LEVER[1], pull), px = x, py = g - 22, len = 50, s = Math.sin(ang), co = Math.cos(ang);
  const tx = px + s * len, ty = py - co * len;
  if (ready && k < 0.02) { c.save(); c.globalCompositeOperation = 'lighter'; swGlow(c, tx, ty, 22, 0.35 + 0.2 * Math.sin(t * 5), '160,255,120'); c.restore(); }
  c.lineCap = 'round';
  c.strokeStyle = '#5a1410'; c.lineWidth = 6; c.beginPath(); c.moveTo(px, py); c.lineTo(px + s * (len - 10), py - co * (len - 10)); c.stroke();
  c.strokeStyle = '#d8302a'; c.lineWidth = 4; c.stroke();
  c.strokeStyle = '#ff7a6a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(px + s * 6 - co * 1.2, py - co * 6 - s * 1.2); c.lineTo(px + s * (len - 12) - co * 1.2, py - co * (len - 12) - s * 1.2); c.stroke();
  c.strokeStyle = '#e8e6e0'; c.lineWidth = 5.4; c.beginPath(); c.moveTo(px + s * (len - 11), py - co * (len - 11)); c.lineTo(tx, ty); c.stroke();   // the handle
  c.strokeStyle = '#9a988f'; c.lineWidth = 2; c.beginPath(); c.moveTo(px + s * (len - 24) + co * 5, py - co * (len - 24) + s * 5); c.lineTo(px + s * (len - 14) + co * 5, py - co * (len - 14) + s * 5); c.stroke();   // its catch
  c.lineCap = 'butt';
  circle(c, px, py, 4.6, '#16181e'); circle(c, px, py, 2.4, '#8a909c');
  // The signal's lights: green = pull it now, red = the train is out, yellow = wait.
  const ly = busy ? g - 150 : ready ? g - 124 : g - 137, col = busy ? '#ff4a3a' : ready ? '#6aff6a' : '#ffc23a', rgb = busy ? '255,80,60' : ready ? '120,255,110' : '255,190,60';
  const on = busy ? Math.sin(t * 8) > -0.4 : ready ? Math.sin(t * 5) > -0.6 : true;
  if (on) {
    circle(c, mx, ly, 4.6, col); circle(c, mx - 1.4, ly - 1.4, 1.5, 'rgba(255,255,255,0.8)');
    c.save(); c.globalCompositeOperation = 'lighter'; swGlow(c, mx, ly, ready || busy ? 30 : 16, ready || busy ? 0.7 : 0.35, rgb); c.restore();
  }
  // Pulling it: a ring fills round the signal (up there it's seen over the wall and the player), a bright head on its end.
  if (ready && k > 0.001) {
    const rx = mx, ry = g - 143, R = 25, e = -Math.PI / 2 + k * Math.PI * 2;
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(8,16,24,0.6)'; c.lineWidth = 10; c.beginPath(); c.arc(rx, ry, R, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#ffd23f'; c.lineWidth = 7; c.beginPath(); c.arc(rx, ry, R, -Math.PI / 2, e); c.stroke();
    c.strokeStyle = '#fff4c0'; c.lineWidth = 2.4; c.stroke();
    c.lineCap = 'butt';
    c.save(); c.globalCompositeOperation = 'lighter'; swGlow(c, rx + Math.cos(e) * R, ry + Math.sin(e) * R, 18, 0.8, '255,230,120'); c.restore();
  }
}

// ---- The express train ----
// One car (drawn at its left end, on the rail: x 0..CL, y up from 0): k 0 = the front car (the cab on the left, the
// cow-catcher, the EXPRESS sign, the Z sign, the driver waving), 1 = a middle car, 2 = the back car (a cab on the right).
// Silver with ribbed sides and a red stripe, three sets of doors, lit windows, the roof's air units, two wheel trucks.
function swCabNose(c, xa) {   // the cab's front (seen a little from the side): the windscreen, a sign, headlights
  c.fillStyle = '#a3abb6'; c.beginPath(); c.moveTo(xa + 2, -97); c.quadraticCurveTo(2, -96, 1, -84); c.lineTo(0, -30); c.quadraticCurveTo(0, -20, 6, -20); c.lineTo(xa + 2, -20); c.closePath(); c.fill();
  c.fillStyle = '#c8ced6'; c.fillRect(xa - 3, -90, 2, 66);
  c.fillStyle = '#7a828e'; c.fillRect(xa + 1, -96, 1.6, 76);
  c.fillStyle = '#1a2230'; c.beginPath(); c.moveTo(3.4, -84); c.lineTo(xa - 1, -86); c.lineTo(xa - 1, -58); c.lineTo(2.4, -58); c.closePath(); c.fill();
  c.fillStyle = 'rgba(200,220,255,0.35)'; c.beginPath(); c.moveTo(4, -80); c.lineTo(7, -84); c.lineTo(4.4, -66); c.closePath(); c.fill();
  c.fillStyle = '#16161c'; c.fillRect(2.6, -94, xa - 4, 6); c.fillStyle = '#ffb030'; c.fillRect(3.6, -93, xa - 6, 4);   // the sign over the windscreen
  for (const hy of [-36, -28]) { circle(c, 5, hy, 3.4, '#3a3e48'); circle(c, 5, hy, 2.4, '#f4f2e8'); }
  c.fillStyle = '#e8402a'; c.fillRect(1.4, -50, xa - 2, 4);
  c.fillStyle = '#5a626e'; c.fillRect(1, -22, xa, 3);
}
const SW_LAYOUT = [   // where the doors and windows are on each car (x for a car 180 long; the cabs take the ends)
  { doors: [86, 150], wins: [[98, 116], [120, 138], [162, 172]], sign: [42, 74], cab: [15, 35] },
  { doors: [50, 130], wins: [[8, 34], [64, 87], [93, 116], [146, 172]] },
  { doors: [44, 118], wins: [[8, 30], [58, 80], [84, 104]], cab: [145, 165] },
];
function swCar(c, k, CL) {
  const front = k === 0, back = k === 2, xa = front ? 12 : 2, xb = back ? CL - 12 : CL - 2, bw = xb - xa;
  // Under it: the wheel trucks and boxes of gear.
  c.fillStyle = '#2c2f36'; c.fillRect(60, -21, CL - 120, 9); c.fillStyle = '#3c4049'; c.fillRect(64, -19, 22, 5); c.fillRect(CL - 100, -19, 30, 5);
  for (const bx of [30, CL - 30]) {
    fillRR(c, bx - 26, -23, 52, 11, 3, '#30333b'); c.fillStyle = '#4a4e58'; c.fillRect(bx - 24, -22, 48, 1.6);
    c.strokeStyle = '#5a5e68'; c.lineWidth = 1.4; c.beginPath(); for (const d of [-6, 2]) { c.moveTo(bx + d, -22); c.lineTo(bx + d + 4, -20); c.lineTo(bx + d, -18); c.lineTo(bx + d + 4, -16); } c.stroke();
    for (const wx of [bx - 14, bx + 14]) { circle(c, wx, -9, 9, '#1b1c21'); c.strokeStyle = '#4c5059'; c.lineWidth = 1.6; c.beginPath(); c.arc(wx, -9, 7, 0, Math.PI * 2); c.stroke(); circle(c, wx, -9, 2.8, '#9aa0aa'); }
  }
  // The body: ribbed silver, a red stripe, its roof and air units.
  const gr = c.createLinearGradient(0, -96, 0, -20);
  gr.addColorStop(0, '#e4e8ee'); gr.addColorStop(0.45, '#bcc3cc'); gr.addColorStop(1, '#949ca8');
  fillRR(c, xa, -96, bw, 77, 5, gr);
  c.fillStyle = '#8a929e'; rr(c, xa + 2, -101, bw - 4, 8, 4); c.fill(); c.fillStyle = '#b4bac4'; c.fillRect(xa + 6, -100, bw - 12, 1.4);
  c.fillStyle = '#7a828e'; for (const u of [0.22, 0.62]) fillRR(c, xa + bw * u, -106, 30, 7, 2, '#7a828e');
  c.fillStyle = 'rgba(255,255,255,0.22)'; for (let y = -44; y < -22; y += 3) c.fillRect(xa + 1, y, bw - 2, 1);
  c.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = -43; y < -22; y += 3) c.fillRect(xa + 1, y, bw - 2, 1);
  c.fillStyle = '#e8402a'; c.fillRect(xa, -51, bw, 5); c.fillStyle = '#ff7a5a'; c.fillRect(xa, -51, bw, 1.2);
  // Doors (two sets), windows: lit warm, with a few people looking out. (SW_LAYOUT: x for a 180 long car.)
  const L = SW_LAYOUT[k], sc = CL / 180, doors = L.doors.map(d => d * sc);
  L.wins.forEach(([w0, w1], wi) => {
    const wx = w0 * sc, ww = (w1 - w0) * sc;
    fillRR(c, wx - 1.4, -79.4, ww + 2.8, 26.8, 3, '#5a626e'); fillRR(c, wx, -78, ww, 24, 2, '#ffe39a'); c.fillStyle = '#fff4d0'; c.fillRect(wx + 1, -77, ww - 2, 6);
    if (hash(wi * 3.7 + k * 11) < 0.5) { const hx = wx + ww * (0.3 + hash(wi + k) * 0.4); c.fillStyle = 'rgba(70,50,40,0.55)'; c.beginPath(); c.arc(hx, -64, 4.2, 0, Math.PI * 2); c.fill(); c.fillRect(hx - 6, -60, 12, 6); }
  });
  for (const dc of doors) {
    c.fillStyle = '#a7afba'; c.fillRect(dc - 12, -88, 24, 68); c.strokeStyle = '#6b737f'; c.lineWidth = 1; c.strokeRect(dc - 12, -88, 24, 68);   // (a door: two halves with windows, a light over it)
    c.beginPath(); c.moveTo(dc, -88); c.lineTo(dc, -20); c.stroke();
    fillRR(c, dc - 9, -80, 6.5, 26, 2, '#ffe39a'); fillRR(c, dc + 2.5, -80, 6.5, 26, 2, '#ffe39a');
    c.fillStyle = '#ffb030'; c.fillRect(dc - 2, -93, 4, 2.4);
  }
  c.fillStyle = '#3a3d46'; c.fillRect(xa + 2, -21, bw - 4, 3);
  if (front) {   // the cab: its nose, the driver at the side window, the EXPRESS sign, the Z sign, the cow-catcher
    swCabNose(c, xa);
    const [c0, c1] = L.cab.map(v => v * sc), [s0, s1] = L.sign.map(v => v * sc), dx = (c0 + c1) / 2;
    fillRR(c, c0 - 1.4, -81, c1 - c0 + 2.8, 27, 3, '#5a626e'); fillRR(c, c0, -79.6, c1 - c0, 24, 2, '#1e2836');   // the cab's side window: the driver in his cap, waving
    c.fillStyle = 'rgba(200,220,255,0.18)'; c.fillRect(c0 + 1, -78, 3, 20);
    circle(c, dx - 1, -66, 5.4, '#f0c8a0'); circle(c, dx - 3, -67, 0.9, '#2a1a10');
    c.strokeStyle = '#2a1a10'; c.lineWidth = 0.9; c.beginPath(); c.arc(dx - 2, -65, 2.4, 0.3, Math.PI - 0.4); c.stroke();
    c.fillStyle = '#2a5ab8'; c.beginPath(); c.arc(dx - 1, -68.5, 5.6, Math.PI, 0); c.fill(); c.fillRect(dx - 9, -69.2, 9, 1.8);
    c.fillRect(dx - 6, -60, 10, 4.4);
    c.strokeStyle = '#f0c8a0'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(dx + 4, -60); c.lineTo(dx + 6, -71); c.stroke(); c.lineCap = 'butt';
    fillRR(c, s0 - 1.4, -79.4, s1 - s0 + 2.8, 26.8, 3, '#5a626e'); fillRR(c, s0, -78, s1 - s0, 24, 2, '#121218');   // the side sign: EXPRESS and the Z
    text(c, 'EXPRESS', (s0 + s1) / 2, -72.4, { size: 5.4, color: '#ffb030' });
    circle(c, (s0 + s1) / 2, -61.6, 6, '#f2f2f2'); circle(c, (s0 + s1) / 2, -61.6, 5, '#e8402a'); text(c, 'Z', (s0 + s1) / 2, -61.2, { size: 6.2, color: '#ffffff' });
    c.save(); c.beginPath(); c.moveTo(16, -28); c.lineTo(16, -1); c.lineTo(-0.5, -1); c.closePath(); c.clip();
    c.fillStyle = '#ffd23f'; c.fillRect(-1, -29, 18, 29); c.fillStyle = '#1a1a1e';
    for (let i = -30; i < 20; i += 9) poly(c, [i, 0, i + 4.5, 0, i + 34.5, -30, i + 30, -30]);
    c.restore();
    c.strokeStyle = '#1a1a1e'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(16, -28); c.lineTo(16, -1); c.lineTo(-0.5, -1); c.closePath(); c.stroke();
  }
  if (back) {   // the back car's cab: its side window (nobody in it), its nose
    const [c0, c1] = L.cab.map(v => v * sc);
    fillRR(c, c0 - 1.4, -81, c1 - c0 + 2.8, 27, 3, '#5a626e'); fillRR(c, c0, -79.6, c1 - c0, 24, 2, '#1e2836'); c.fillStyle = 'rgba(200,220,255,0.18)'; c.fillRect(c0 + 1, -78, 3, 20);
    c.save(); c.translate(CL, 0); c.scale(-1, 1); swCabNose(c, 12); c.restore();
  }
}
function swCarPic(k, CL, dark) {   // a car's picture (made once, at twice the size); null while the font is loading
  const key = k + '_' + CL + (dark ? 'd' : '');
  let cv = SW_CARS[key];
  if (cv || !swFontOK()) return cv || null;
  cv = SW_CARS[key] = document.createElement('canvas'); cv.width = (CL + SW_PX * 2) * 2; cv.height = SW_PH * 2;
  const g = cv.getContext('2d'); g.scale(2, 2); g.translate(SW_PX, SW_PY); swCar(g, k, CL);
  if (dark) {   // in the tunnel's dark: only the windows still glow a little
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(6,6,14,0.84)'; g.fillRect(0, 0, cv.width, cv.height);
  }
  return cv;
}
function swCars(c, fx, gy, CL, a, b, dark) {   // the three cars and the bellows between them, where they're between x a and b
  for (let i = 0; i < 3; i++) {
    const x = fx + i * (CL + SW_GAP);
    if (x - SW_PX > b || x + CL + SW_PX < a) continue;
    const cv = swCarPic(i, CL, dark);
    if (cv) c.drawImage(cv, x - SW_PX, gy - SW_PY, CL + SW_PX * 2, SW_PH);
    else { c.save(); c.translate(x, gy); swCar(c, i, CL); c.restore(); }
    if (i < 2) {
      const ex = x + CL - 2;
      c.fillStyle = dark ? '#08080e' : '#24252c'; c.fillRect(ex, gy - 88, SW_GAP + 4, 62);
      c.fillStyle = dark ? '#101018' : '#3a3c44'; for (let px = ex + 2; px < ex + SW_GAP + 3; px += 3) c.fillRect(px, gy - 86, 1.2, 58);
      c.fillStyle = dark ? '#0c0c14' : '#3a3d46'; c.fillRect(ex - 1, gy - 24, SW_GAP + 6, 4);
    }
  }
}
function drawSubwayTrain(c, frontX, groundY, len, tunnelX, moving, night, t) {
  const n = clamp(+night || 0, 0, 1), gy = groundY, CL = Math.round((len - SW_GAP * 2) / 3);
  const va = G.camX - 40, vb = G.camX + VW + 40, out = Math.min(vb, tunnelX - SW_JAMB), end = Math.min(vb, tunnelX + SW_OPEN);
  if (frontX - 20 > end || frontX + len < va) return;
  const fast = moving > 0.5, back = moving < -0.05, outside = frontX < out;
  // The headlight beams down the street ahead (once its front is out of the tunnel).
  if (outside && !back) {
    const k = fast ? 1 : 0.6, hx = frontX + 4, hy = gy - 32;
    c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#fff2c8';
    c.globalAlpha = (0.08 + 0.08 * n) * k; c.beginPath(); c.moveTo(hx, hy - 6); c.lineTo(hx - 260, hy - 52); c.lineTo(hx - 260, gy + 8); c.lineTo(hx, hy + 6); c.closePath(); c.fill();
    c.globalAlpha = (0.08 + 0.1 * n) * k; c.beginPath(); c.moveTo(hx, hy - 3); c.lineTo(hx - 170, hy - 22); c.lineTo(hx - 170, gy + 4); c.lineTo(hx, hy + 3); c.closePath(); c.fill();
    c.restore();
  }
  // The cars: out in the open, then (clipped to the opening) in the tunnel's dark, then the portal's near pillar over them.
  if (outside && out > va) { c.save(); c.beginPath(); c.rect(va, gy - 130, out - va, 140); c.clip(); swCars(c, frontX, gy, CL, va, out, false); c.restore(); }
  if (end > tunnelX && frontX + len > tunnelX) { c.save(); c.beginPath(); swOpening(c, tunnelX); c.clip(); swCars(c, frontX, gy, CL, Math.max(va, tunnelX), end, true); c.restore(); }
  if (tunnelX + 4 > va && tunnelX - SW_JAMB - 4 < vb && frontX < tunnelX) { swPortal(c, tunnelX, 'jamb'); swPortalSignal(c, tunnelX, moving > 0.5, t); }
  // Its lights: blazing headlights at the front (red lights when it backs out), dim ones in the tunnel's dark.
  const hx = frontX + 5, inside = !outside;
  c.save(); c.globalCompositeOperation = 'lighter';
  if (back) { swGlow(c, hx, gy - 36, 10, inside ? 0.3 : 0.6, '255,60,40'); swGlow(c, hx, gy - 28, 10, inside ? 0.3 : 0.6, '255,60,40'); swGlow(c, hx + 4, gy - 91, 14, 0.4, '255,60,40'); }
  else { const r = (fast ? 26 : 16) * (inside ? 0.7 : 1), a = inside ? 0.75 : 0.95; swGlow(c, hx, gy - 36, r, a, '255,248,220'); swGlow(c, hx, gy - 28, r, a, '255,248,220'); }
  c.restore();
  if (!outside) return;
  const wheels = SW_WHEELS; wheels.length = 0;   // (the wheels out in the open and on screen: SW_AXLES along each car)
  for (let i = 0; i < 3; i++) { const x = frontX + i * (CL + SW_GAP); for (let j = 0; j < 4; j++) { const wx = x + (j < 2 ? SW_AXLES[j] : CL - SW_AXLES[3 - j]); if (wx < out - 8 && wx > va) wheels.push(wx); } }
  if (fast) {   // sparks flying back off the wheels
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let pass = 0; pass < 2; pass++) {
      c.strokeStyle = pass ? '#ffd23f' : '#ff8a2a'; c.lineWidth = pass ? 1.2 : 1.8; c.beginPath();
      for (let i = 0; i < wheels.length; i++) {
        for (let s = 0; s < 3; s++) {
          const h = hash(Math.floor(t * 30) * 1.7 + i * 7.3 + s * 3.1 + pass * 0.37);
          if (h < 0.35) continue;
          const dx = 5 + h * 15, dy = 3 + hash(h * 9 + s) * 13;
          c.moveTo(wheels[i] + 6, gy - 1); c.lineTo(wheels[i] + 6 + dx, gy - 1 - dy);
        }
      }
      c.stroke();
    }
    c.restore();
  }
  // The wheels turning: a blur when it races, a spoke going round when it's slow.
  if (wheels.length && moving !== 0) {
    c.strokeStyle = fast ? 'rgba(200,206,220,0.35)' : '#c8ccd4'; c.lineWidth = fast ? 2.4 : 1.6; c.beginPath();
    const rot = -t * (fast ? 40 : -6), rx = Math.cos(rot) * 6.5, ry = Math.sin(rot) * 6.5;
    for (const wx of wheels) {
      if (fast) { c.moveTo(wx + 6, gy - 9); c.arc(wx, gy - 9, 6, 0, Math.PI * 2); }
      else { c.moveTo(wx + rx, gy - 9 + ry); c.lineTo(wx - rx, gy - 9 - ry); }
    }
    c.stroke();
  }
  // Speed streaks streaming back along it, dust kicked up in front.
  if (fast) {
    const a0 = Math.max(va, frontX + 20), a1 = Math.min(out, frontX + len + 160);
    c.save(); c.beginPath(); c.rect(a0, gy - 140, Math.max(0, a1 - a0), 150); c.clip();
    c.strokeStyle = '#ffffff'; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const y = gy - 112 + hash(i * 5.1) * 100, L = 50 + hash(i * 2.3) * 110, x = frontX + 20 + swWrap(i * 97 + t * 1400, len + 140);
      c.globalAlpha = 0.18 + 0.2 * hash(i * 1.3); c.lineWidth = 1 + hash(i * 3.7) * 1.6;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + L, y); c.stroke();
    }
    c.globalAlpha = 1; c.lineCap = 'butt';
    c.restore();
    c.fillStyle = 'rgba(200,190,170,0.35)'; c.beginPath();   // dust kicked up in front of the cow-catcher
    for (let i = 0; i < 5; i++) { const h = hash(Math.floor(t * 20) + i * 3.3), px = frontX - 6 - h * 26, py = gy - 4 - hash(h * 7) * 14; c.moveTo(px + 5, py); c.arc(px, py, 3 + h * 5, 0, Math.PI * 2); }
    c.fill();
  }
}

// ---- Las Vegas (v0.22): the GIANT NEON SIGNS out on the field (the logic is in js/neon.js) ------------------------------
// drawNeonSign(c, x, kind, fall, hpK, night, t): a giant neon sign on a tall steel pole standing at world x on GROUND (about
// SIGN.h tall): 'cowboy' (a cowboy waving his hand, HOWDY!), 'guitar' (a giant guitar, its strings humming, music notes
// popping out, LIVE MUSIC) or 'star' (a big smiling star, its rays flashing, bulbs chasing round their tips). Bulbs chase
// up the pole. night 0..1: the glow it throws round itself (the tubes are lit in the day too, just softer).
//   hpK  0..1 = what the pole has left: cracks in its concrete foot, dents, bulbs going out, sparks from the fuse box, the
//        neon flickering more and more; below 0.3 it leans towards the fort and sways, smoke at its foot.
//   fall -1 = standing; 0..1 = toppling over to the LEFT (towards the fort) about its foot (x, GROUND): slow, then fast, the
//        sign turning face-up as it comes down; 1 = lying flat on the road from about x - 290 to x (two little bounces as
//        it lands: NS_LAND remembers when), broken: most tubes dark, a few still flickering, sparks, smoke, glass on the road.
// The painted parts are drawn once into little canvases (the pole, each sign: nsCanvas); the neon tubes are Path2D shapes
// (made once) stroked three times: a wide soft glow, a narrower one, then the bright core.
const NS = { top: -165, sq: 0.36, tilt: 0.2 };   // the pole's top (the sign sits on it), how flat a fallen sign looks, the guitar's tilt
const NS_RGB = { cyan: '90,230,255', pink: '255,84,190', yellow: '255,210,60', white: '210,200,255', green: '110,255,150', orange: '255,150,50' };
const NS_CSS = {}, NS_CORE = { cyan: '#e0fcff', pink: '#ffdcf2', yellow: '#fff6c8', white: '#ffffff', green: '#e2ffe8', orange: '#ffe8cc' };
for (const k in NS_RGB) NS_CSS[k] = `rgb(${NS_RGB[k]})`;
const NS_ART = {}, NS_SEEN = {}, NS_LAND = {}, NS_ON = [];
const NS_RAYS = Array.from({ length: 11 }, (_, i) => -Math.PI / 2 + i * Math.PI * 2 / 11);   // the star's rays (none straight down: its mast)
let NS_POLE = null;
const NS_GL = {};
let NS_GLC = null;
function nsGlow(c, x, y, rx, ry, a, rgb) {   // a soft light (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  if (NS_GLC !== c) { NS_GLC = c; for (const k in NS_GL) delete NS_GL[k]; }
  let gr = NS_GL[rgb];
  if (!gr) { gr = NS_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},0.9)`); gr.addColorStop(0.45, `rgba(${rgb},0.3)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = a; c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
function nsCanvas(x0, y0, w, h, draw) {   // a picture drawn once at twice the size; (x0, y0, w, h) = its box in the sign's own coordinates
  const cv = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
  const g = cv.getContext('2d'); g.scale(2, 2); g.translate(-x0, -y0); draw(g);
  return { cv, x0, y0, w, h };
}
const nsBlit = (c, s) => c.drawImage(s.cv, s.x0, s.y0, s.w, s.h);
function nsRR(P, x, y, w, h, r) { P.moveTo(x + r, y); P.arcTo(x + w, y, x + w, y + h, r); P.arcTo(x + w, y + h, x, y + h, r); P.arcTo(x, y + h, x, y, r); P.arcTo(x, y, x + w, y, r); P.closePath(); }
function nsStarPath(P, cx, cy, R, r) {
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r : R; if (i) P.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); else P.moveTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); }
  P.closePath();
}
function nsBoardBulbs(x, y, w, h, step) {   // bulbs all round a board's edge, in order
  const out = [], per = 2 * (w + h), n = Math.round(per / step);
  for (let i = 0; i < n; i++) {
    let d = i * per / n;
    if (d < w) out.push([x + d, y]); else if ((d -= w) < h) out.push([x + w, y + d]); else if ((d -= h) < w) out.push([x + w - d, y + h]); else out.push([x, y + h - (d - w)]);
  }
  return out;
}
function nsGuitarBody(P) {   // a double-cutaway guitar body (origin = its middle, the neck pointing up)
  P.moveTo(0, 30);
  P.bezierCurveTo(-22, 32, -36, 26, -35, 12);
  P.bezierCurveTo(-34, 2, -24, 0, -25, -8);
  P.bezierCurveTo(-26, -16, -34, -22, -30, -31);
  P.bezierCurveTo(-26, -38, -16, -32, -12, -25);
  P.bezierCurveTo(-9, -20, -6, -21, -5, -24);
  P.lineTo(5, -24);
  P.bezierCurveTo(6, -21, 10, -20, 13, -23);
  P.bezierCurveTo(18, -29, 29, -30, 30, -21);
  P.bezierCurveTo(31, -12, 24, -7, 25, 0);
  P.bezierCurveTo(26, 6, 36, 6, 35, 15);
  P.bezierCurveTo(34, 28, 20, 32, 0, 30);
  P.closePath();
}

// The painted parts (drawn once). The pole: dark steel with collars, a fuse box (its cable into the ground), a bracket on top.
function nsPaintPole(g) {
  const T = NS.top;
  g.fillStyle = '#464a5e'; g.fillRect(-6, T, 12, -T);
  g.fillStyle = '#6a7088'; g.fillRect(-4.5, T, 2.5, -T);
  g.fillStyle = '#30334a'; g.fillRect(3.5, T, 2.5, -T);
  for (const y of [-56, -110, T + 14]) {
    g.fillStyle = '#5a5e74'; g.fillRect(-8, y - 3, 16, 6); g.fillStyle = '#7e849c'; g.fillRect(-8, y - 3, 16, 1.5);
    g.fillStyle = '#2a2c3c'; g.fillRect(-6.5, y, 1.6, 1.6); g.fillRect(4.9, y, 1.6, 1.6);
  }
  g.strokeStyle = '#1e1e28'; g.lineWidth = 2; g.beginPath(); g.moveTo(12, -30); g.quadraticCurveTo(15, -12, 10, 2); g.stroke();
  fillRR(g, 6, -50, 13, 20, 2, '#7c8092'); g.fillStyle = '#9a9eae'; g.fillRect(7, -49, 11, 2);
  poly(g, [13.5, -46, 10, -39.5, 12.6, -39.5, 11, -33.5, 16, -41.5, 13.2, -41.5, 15, -46], '#ffd23f');   // a lightning sticker
  g.strokeStyle = '#3a3e52'; g.lineWidth = 3; g.beginPath(); g.moveTo(-4, T + 36); g.lineTo(-30, T + 1); g.moveTo(4, T + 36); g.lineTo(30, T + 1); g.stroke();
  fillRR(g, -36, T - 3, 72, 6, 2, '#3a3e52'); g.fillStyle = '#5a5e74'; g.fillRect(-35, T - 3, 70, 1.5);
}
function nsBoard(g, x, y, w, h) {   // the board a sign's words are on: a steel frame, a dark face
  fillRR(g, x, y, w, h, 6, '#3a3e52'); fillRR(g, x + 3, y + 3, w - 6, h - 6, 4, '#1a1434');
}
// The cowboy (B = the pole's top): pointy boots, jeans, a big gold buckle, a checked shirt and a vest with a star, a
// bandana, a handlebar moustache and a big smile, a ten-gallon hat. His waving arm is drawn live (nsCowboyArm).
function nsPaintCowboy(g) {
  const B = NS.top, skin = '#f2c08a';
  nsBoard(g, -44, B - 24, 88, 24);
  g.fillStyle = '#7a4420'; poly(g, [-4, B - 24, -4, B - 34, -15, B - 34, -15, B - 29, -23, B - 24]); poly(g, [4, B - 24, 4, B - 34, 15, B - 34, 15, B - 29, 23, B - 24]);
  g.fillStyle = '#4a2810'; g.fillRect(-7, B - 27, 3, 3); g.fillRect(4, B - 27, 3, 3);
  g.fillStyle = '#e8c060'; g.fillRect(-15, B - 34, 11, 2); g.fillRect(4, B - 34, 11, 2);
  fillRR(g, -14, B - 58, 12, 26, 3, '#3a5ab0'); fillRR(g, 2, B - 58, 12, 26, 3, '#3a5ab0');
  g.fillStyle = '#5a7ad0'; g.fillRect(-12, B - 56, 2, 21); g.fillRect(4, B - 56, 2, 21);
  g.fillStyle = '#4a2a14'; g.fillRect(-15, B - 61, 30, 5);
  fillRR(g, -6, B - 63, 12, 9, 2, '#ffd23f'); g.fillStyle = '#c8961e'; g.fillRect(-3, B - 60, 6, 3);
  fillRR(g, -17, B - 86, 34, 27, 6, '#d8383a');
  g.strokeStyle = 'rgba(110,10,20,0.4)'; g.lineWidth = 1; g.beginPath();
  for (let k = -12; k <= 12; k += 6) { g.moveTo(k, B - 84); g.lineTo(k, B - 60); }
  for (let y = B - 80; y < B - 60; y += 6) { g.moveTo(-15, y); g.lineTo(15, y); }
  g.stroke();
  poly(g, [-17, B - 82, -7, B - 84, -9, B - 59, -17, B - 59], '#a8742e'); poly(g, [17, B - 82, 7, B - 84, 9, B - 59, 17, B - 59], '#a8742e');
  g.beginPath(); nsStarPath(g, -12.5, B - 74, 3.6, 1.5); g.fillStyle = '#ffe27a'; g.fill();
  poly(g, [-8, B - 86, 8, B - 86, 0, B - 77], '#2a66d8');
  g.strokeStyle = '#d8383a'; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round';   // the arm on his hip
  g.beginPath(); g.moveTo(-15, B - 81); g.lineTo(-26, B - 70); g.lineTo(-17, B - 62); g.stroke(); g.lineCap = 'butt'; g.lineJoin = 'miter';
  circle(g, -16, B - 62, 4, skin);
  g.fillStyle = skin; g.fillRect(-4, B - 91, 8, 6);
  circle(g, -11.5, B - 98, 3.5, '#e0a878'); circle(g, 11.5, B - 98, 3.5, '#e0a878');
  circle(g, 0, B - 98, 11.5, skin);
  circle(g, -6.5, B - 93, 2.6, 'rgba(255,110,110,0.45)'); circle(g, 6.5, B - 93, 2.6, 'rgba(255,110,110,0.45)');
  g.fillStyle = '#1e1a2a'; g.beginPath(); g.ellipse(-4, B - 100, 1.7, 2.5, 0, 0, Math.PI * 2); g.ellipse(4, B - 100, 1.7, 2.5, 0, 0, Math.PI * 2); g.fill();
  circle(g, -3.4, B - 101, 0.7, '#fff'); circle(g, 4.6, B - 101, 0.7, '#fff');
  g.strokeStyle = '#7a2a20'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, B - 94, 5, 0.25, Math.PI - 0.25); g.stroke();
  g.fillStyle = '#6a3a1a'; g.beginPath();   // the moustache
  g.moveTo(0, B - 95.5); g.quadraticCurveTo(-5, B - 98, -9, B - 94); g.quadraticCurveTo(-5, B - 95, 0, B - 94); g.quadraticCurveTo(5, B - 95, 9, B - 94); g.quadraticCurveTo(5, B - 98, 0, B - 95.5); g.fill();
  g.fillStyle = '#b8803a'; g.beginPath();   // the hat: a brim turned up at the ends, a dented crown, a band
  g.moveTo(-27, B - 112); g.quadraticCurveTo(-20, B - 104, 0, B - 105); g.quadraticCurveTo(20, B - 104, 27, B - 112); g.quadraticCurveTo(18, B - 107, 0, B - 109); g.quadraticCurveTo(-18, B - 107, -27, B - 112); g.fill();
  g.fillStyle = '#c8904a'; g.beginPath();
  g.moveTo(-12, B - 108); g.lineTo(-13, B - 122); g.quadraticCurveTo(-6, B - 128, 0, B - 123); g.quadraticCurveTo(6, B - 128, 13, B - 122); g.lineTo(12, B - 108); g.closePath(); g.fill();
  g.fillStyle = '#5a2a14'; g.fillRect(-12.5, B - 113, 25, 4);
  g.fillStyle = 'rgba(255,240,200,0.3)'; g.fillRect(-10, B - 121, 3, 8);
}
const NS_WAVE = [[15, -81, 26, -93, 30, -109], [15, -81, 30, -87, 42, -99]];   // his waving arm: shoulder, elbow, hand (from B), two frames
function nsCowboyArm(c, t, fall) {   // the waving arm (painted), the frame the neon shows
  const B = NS.top, w = NS_WAVE[fall >= 0 ? 0 : Math.floor(t * 2.2) % 2];
  c.strokeStyle = '#d8383a'; c.lineWidth = 7; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(w[0], B + w[1]); c.lineTo(w[2], B + w[3]); c.lineTo(w[4], B + w[5]); c.stroke(); c.lineCap = 'butt'; c.lineJoin = 'miter';
  circle(c, w[4], B + w[5] - 2, 4.6, '#f2c08a');
}
// The guitar (tilted a little): a red body with a cream scratch plate, pickups and gold knobs, a fretted neck, a headstock.
function nsPaintGuitar(g) {
  const B = NS.top;
  nsBoard(g, -42, B - 20, 84, 20);
  g.fillStyle = '#3a3e52'; g.fillRect(-4, B - 40, 8, 22);
  g.save(); g.translate(0, B - 48); g.rotate(NS.tilt);
  fillRR(g, -5.5, -78, 11, 58, 2, '#8a5a2a'); g.fillStyle = '#3a2414'; g.fillRect(-3.8, -78, 7.6, 56);
  g.fillStyle = '#c8ccd4'; for (let y = -74; y < -26; y += 5.5) g.fillRect(-3.8, y, 7.6, 0.8);
  for (const y of [-63, -52, -41]) circle(g, 0, y, 1.1, '#f2ead8');
  poly(g, [-5.5, -78, -8.5, -95, 7.5, -98, 6, -78], '#2a1a10');
  for (let k = 0; k < 3; k++) { circle(g, -9.5, -82 - k * 5, 2.1, '#c8ccd4'); circle(g, 9, -83 - k * 5, 2.1, '#c8ccd4'); }
  g.beginPath(); nsGuitarBody(g); g.fillStyle = '#a81c36'; g.fill();
  g.save(); g.scale(0.8, 0.82); g.beginPath(); nsGuitarBody(g); g.fillStyle = '#d83450'; g.fill(); g.restore();
  g.save(); g.scale(0.45, 0.5); g.beginPath(); nsGuitarBody(g); g.fillStyle = '#f0606e'; g.fill(); g.restore();
  poly(g, [6, -16, 20, -14, 27, 6, 18, 22, 4, 20, 8, 4], '#f2ead8');
  fillRR(g, -8, -15, 16, 5, 1.5, '#1e1a22'); fillRR(g, -8, -4, 16, 5, 1.5, '#1e1a22');
  g.fillStyle = '#8a8e98'; for (const y of [-12.5, -1.5]) for (let k = -6; k <= 6; k += 4) g.fillRect(k - 0.6, y - 0.6, 1.2, 1.2);
  fillRR(g, -9, 10, 18, 4, 1, '#c8ccd4');
  for (const [kx, ky] of [[17, 8], [21, 15], [13, 17]]) circle(g, kx, ky, 2.6, '#ffd23f');
  g.strokeStyle = 'rgba(240,240,250,0.8)'; g.lineWidth = 0.6; g.beginPath();
  for (let k = -3; k <= 3; k += 2) { g.moveTo(k, 12); g.lineTo(k * 0.55, -78); }
  g.stroke();
  g.restore();
}
// The star: a big yellow star with an orange heart and a happy face, on a mast, its rays on metal arms with bulb sockets.
function nsPaintStar(g) {
  const B = NS.top, cx = 0, cy = B - 66;
  g.fillStyle = '#3a3e52'; g.fillRect(-4, cy, 8, B - cy + 1);
  g.strokeStyle = '#3a3e52'; g.lineWidth = 3; g.beginPath();
  for (const a of NS_RAYS) { g.moveTo(cx + Math.cos(a) * 40, cy + Math.sin(a) * 40); g.lineTo(cx + Math.cos(a) * 66, cy + Math.sin(a) * 66); }
  g.stroke();
  for (const a of NS_RAYS) circle(g, cx + Math.cos(a) * 68, cy + Math.sin(a) * 68, 3.4, '#2a2c3c');
  g.beginPath(); nsStarPath(g, cx, cy, 48, 21); g.fillStyle = '#e8a020'; g.fill();
  g.beginPath(); nsStarPath(g, cx, cy, 44, 19); g.fillStyle = '#ffd23f'; g.fill();
  g.beginPath(); nsStarPath(g, cx, cy, 28, 12.5); g.fillStyle = '#ffb630'; g.fill();
  g.fillStyle = 'rgba(255,250,220,0.55)'; g.beginPath(); g.moveTo(cx - 3, cy - 40); g.lineTo(cx - 8, cy - 22); g.lineTo(cx - 4, cy - 22); g.closePath(); g.fill();
  g.fillStyle = '#3a1a10'; g.beginPath(); g.ellipse(cx - 7, cy - 3, 2.6, 3.8, 0, 0, Math.PI * 2); g.ellipse(cx + 7, cy - 3, 2.6, 3.8, 0, 0, Math.PI * 2); g.fill();
  circle(g, cx - 6, cy - 4.5, 1, '#fff'); circle(g, cx + 8, cy - 4.5, 1, '#fff');
  circle(g, cx - 12, cy + 3, 3, 'rgba(255,90,90,0.4)'); circle(g, cx + 12, cy + 3, 3, 'rgba(255,90,90,0.4)');
  g.strokeStyle = '#6a2a10'; g.lineWidth = 2.2; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy + 2, 7, 0.25, Math.PI - 0.25); g.stroke(); g.lineCap = 'butt';
}
// Each sign, made the first time it's drawn: its picture, its glow colour, its tubes (col = colour; f/fr = which frame of
// an animation, at fr frames a second; seq(t) = lit in a sequence; keep = still flickers once it has crashed; txt = words)
// and its bulbs.
const NS_MAKE = {
  cowboy(B) {
    const hat = new Path2D(), body = new Path2D(), arms = [new Path2D(), new Path2D()];
    hat.moveTo(-14, B - 108); hat.lineTo(-15, B - 124); hat.quadraticCurveTo(-7, B - 131, 0, B - 126); hat.quadraticCurveTo(7, B - 131, 15, B - 124); hat.lineTo(14, B - 108);
    hat.moveTo(-30, B - 113); hat.quadraticCurveTo(-21, B - 102, 0, B - 103); hat.quadraticCurveTo(21, B - 102, 30, B - 113);
    body.arc(0, B - 98, 14, Math.PI * 0.62, Math.PI * 2.38); nsRR(body, -20, B - 88, 40, 31, 8);
    body.moveTo(-16, B - 57); body.lineTo(-16, B - 36); body.lineTo(-25, B - 26); body.moveTo(16, B - 57); body.lineTo(16, B - 36); body.lineTo(25, B - 26);
    NS_WAVE.forEach((w, i) => { const P = arms[i]; P.moveTo(w[0] + 3, B + w[1] + 4); P.lineTo(w[2] + 4, B + w[3] + 3); P.lineTo(w[4] + 4, B + w[5] + 6); P.moveTo(w[4] + 7.5, B + w[5] - 2); P.arc(w[4], B + w[5] - 2, 7.5, 0, Math.PI * 2); });
    return {
      pic: nsCanvas(-50, B - 132, 100, 134, nsPaintCowboy), rgb: NS_RGB.cyan, live: nsCowboyArm,
      tubes: [{ p: hat, col: 'yellow', keep: true }, { p: body, col: 'cyan' }, { p: arms[0], col: 'pink', f: 0, fr: 2.2 }, { p: arms[1], col: 'pink', f: 1, fr: 2.2 },
        { txt: ['HOWDY!', 0, B - 11.5, 12], col: 'pink', keep: true }],
      bulbs: nsBoardBulbs(-44, B - 24, 88, 24, 7.5),
    };
  },
  guitar(B) {
    const m = new DOMMatrix().translate(0, B - 48).rotate(NS.tilt * 180 / Math.PI);
    const body = new Path2D(), neck = new Path2D(), strings = [new Path2D(), new Path2D()], notes = [new Path2D(), new Path2D(), new Path2D()];
    const rb = new Path2D(); nsGuitarBody(rb); body.addPath(rb, m.scale(1.1, 1.08));
    const rn = new Path2D(); rn.moveTo(-7, -22); rn.lineTo(-7, -78); rn.lineTo(-11, -99); rn.lineTo(9.5, -102); rn.lineTo(8, -78); rn.lineTo(7, -22); neck.addPath(rn, m);
    strings.forEach((P, i) => { const r = new Path2D(); for (let k = -3; k <= 3; k += 2) { r.moveTo(k, 12); r.quadraticCurveTo(k + (i ? -2 : 2), -34, k * 0.55, -78); } P.addPath(r, m); });
    [[-50, B - 62], [50, B - 78], [-36, B - 112]].forEach(([nx, ny], i) => { const P = notes[i]; P.ellipse(nx, ny, 5, 3.6, -0.4, 0, Math.PI * 2); P.moveTo(nx + 4.6, ny - 1.5); P.lineTo(nx + 4.6, ny - 18); P.quadraticCurveTo(nx + 12, ny - 14, nx + 10, ny - 6); });
    const note = i => t => Math.floor(t * 2.6) % 4 > i;
    return {
      pic: nsCanvas(-46, B - 140, 92, 142, nsPaintGuitar), rgb: NS_RGB.pink,
      tubes: [{ p: body, col: 'pink', keep: true }, { p: neck, col: 'yellow' }, { p: strings[0], col: 'cyan', f: 0, fr: 14 }, { p: strings[1], col: 'cyan', f: 1, fr: 14 },
        { p: notes[0], col: 'green', seq: note(0) }, { p: notes[1], col: 'green', seq: note(1), keep: true }, { p: notes[2], col: 'green', seq: note(2) },
        { txt: ['LIVE MUSIC', 0, B - 9.5, 9], col: 'yellow' }],
      bulbs: nsBoardBulbs(-42, B - 20, 84, 20, 7.5),
    };
  },
  star(B) {
    const cy = B - 66, outer = new Path2D(), inner = new Path2D(), rays = [new Path2D(), new Path2D()];
    nsStarPath(outer, 0, cy, 53, 24); nsStarPath(inner, 0, cy, 33, 14.5);
    NS_RAYS.forEach((a, i) => { const P = rays[i % 2]; P.moveTo(Math.cos(a) * 44, cy + Math.sin(a) * 44); P.lineTo(Math.cos(a) * 62, cy + Math.sin(a) * 62); });
    const blink = k => t => Math.floor(t * 3.2) % 2 === k;
    return {
      pic: nsCanvas(-74, cy - 74, 148, B - cy + 76, nsPaintStar), rgb: NS_RGB.yellow, ring: true,
      tubes: [{ p: outer, col: 'yellow', keep: true }, { p: inner, col: 'orange' }, { p: rays[0], col: 'cyan', seq: blink(0) }, { p: rays[1], col: 'pink', seq: blink(1), keep: true }],
      bulbs: NS_RAYS.map(a => [Math.cos(a) * 68, cy + Math.sin(a) * 68]),
    };
  },
};
function nsArt(kind) {
  if (NS_ART[kind] !== undefined) return NS_ART[kind];
  if (!NS_POLE) NS_POLE = nsCanvas(-38, NS.top - 6, 60, -NS.top + 8, nsPaintPole);
  const make = Object.prototype.hasOwnProperty.call(NS_MAKE, kind) ? NS_MAKE[kind] : null;
  return (NS_ART[kind] = make ? make(NS.top) : null);
}
// The tubes: which are lit this frame (a flicker now and then, more when it's hurt or falling; a crashed sign only a few,
// and only now and then), then all the glows (two wide soft strokes, 'lighter'), then the cores (dark glass when unlit).
function nsTubes(c, A, x, hp, fall, t, glow) {
  const L = A.tubes, on = NS_ON, tk = Math.floor(t * 12), off = fall >= 0 ? 0.3 : 0.015 + (1 - hp) * 0.18, tk2 = Math.floor(t * 9);
  for (let i = 0; i < L.length; i++) {
    const tb = L[i];
    if (tb.f !== undefined && (fall >= 0 ? 0 : Math.floor(t * tb.fr) % 2) !== tb.f) { on[i] = -1; continue; }   // (an animation frame not showing; frozen once it falls)
    let lit = hash(tk * 0.37 + i * 3.71 + x * 0.013) > off && (!tb.seq || tb.seq(t));
    if (fall >= 1) lit = !!tb.keep && hash(tk2 * 0.29 + i * 5.3 + x * 0.07) > 0.5;
    on[i] = lit ? 1 : 0;
  }
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.globalCompositeOperation = 'lighter';
  for (let pass = 0; pass < 2; pass++) {
    const lw = pass ? 5 : 11;
    c.globalAlpha = (pass ? 0.34 : 0.13) * glow;
    for (let i = 0; i < L.length; i++) {
      if (on[i] !== 1) continue;
      const tb = L[i];
      c.strokeStyle = NS_CSS[tb.col];
      if (tb.txt) { c.font = `${tb.txt[3]}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = lw * 0.8; c.strokeText(tb.txt[0], tb.txt[1], tb.txt[2]); }
      else { c.lineWidth = lw; c.stroke(tb.p); }
    }
  }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.lineWidth = 2.2;
  for (let i = 0; i < L.length; i++) {
    if (on[i] < 0) continue;
    const tb = L[i], col = on[i] ? NS_CORE[tb.col] : '#4a3e5a';
    if (tb.txt) { c.font = `${tb.txt[3]}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = on[i] ? col : '#5a4a66'; c.fillText(tb.txt[0], tb.txt[1], tb.txt[2]); }
    else { c.strokeStyle = col; c.stroke(tb.p); }
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
// Bulbs (pts = [[x, y], ...] in the sign's coordinates): every third one lit, the lit ones moving along (a chase); some
// blown (more as it gets hurt; nearly all once it has crashed).
function nsBulbs(c, pts, x, hp, fall, t, glow, speed, seed) {
  const k = Math.floor(t * speed), dead = fall >= 1 ? 0.8 : fall >= 0 ? 0.3 : (1 - hp) * 0.55;
  c.fillStyle = '#2e2838'; c.beginPath();
  for (let i = 0; i < pts.length; i++) if (hash(i * 3.17 + seed + x * 0.011) < dead) c.rect(pts[i][0] - 1.5, pts[i][1] - 1.5, 3, 3);
  c.fill();
  c.fillStyle = '#7a6444'; c.beginPath();
  for (let i = 0; i < pts.length; i++) if (hash(i * 3.17 + seed + x * 0.011) >= dead && (i + k) % 3) c.rect(pts[i][0] - 1.5, pts[i][1] - 1.5, 3, 3);
  c.fill();
  c.beginPath();
  for (let i = 0; i < pts.length; i++) if (hash(i * 3.17 + seed + x * 0.011) >= dead && !((i + k) % 3)) c.rect(pts[i][0] - 1.7, pts[i][1] - 1.7, 3.4, 3.4);
  c.fillStyle = '#fff4c4'; c.fill();
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5 * glow; c.lineWidth = 4; c.strokeStyle = '#ffc860'; c.stroke(); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}
const NS_POLEBULBS = Array.from({ length: 14 }, (_, i) => [0, -16 - i * 10.4]);
// Its concrete foot (it stays put): cracks as the pole gets hurt, a chunk gone and the steel bars showing, and once it has
// gone over the jagged stump of the pole.
function nsFoot(c, x, hp, gone) {
  const g = GROUND;
  if (gone) {
    poly(c, [x - 6, g - 14, x - 5, g - 22, x - 2, g - 17, x + 1, g - 25, x + 3, g - 18, x + 6, g - 21, x + 6, g - 14], '#3a3e52');
    c.fillStyle = '#6a7088'; c.fillRect(x - 5, g - 20, 1.5, 6);
  }
  fillRR(c, x - 21, g - 15, 42, 17, 2, '#8a8494'); c.fillStyle = '#a49eae'; c.fillRect(x - 20, g - 15, 40, 2.5);
  c.fillStyle = '#5a5664'; c.fillRect(x - 16, g - 9, 3, 3); c.fillRect(x + 13, g - 9, 3, 3);
  if (hp > 0.8 && !gone) return;
  const k = gone ? 1 : clamp((0.8 - hp) / 0.6, 0, 1);
  c.strokeStyle = '#4a4654'; c.lineWidth = 1.1; c.beginPath();
  c.moveTo(x - 5, g - 15); c.lineTo(x - 9, g - 10); c.lineTo(x - 6, g - 5); c.lineTo(x - 11, g);
  if (k > 0.35) { c.moveTo(x + 6, g - 15); c.lineTo(x + 9, g - 9); c.lineTo(x + 7, g - 3); c.moveTo(x + 9, g - 9); c.lineTo(x + 15, g - 7); }
  if (k > 0.7) { c.moveTo(x - 21, g - 6); c.lineTo(x - 13, g - 8); c.lineTo(x - 9, g - 10); }
  c.stroke();
  if (k > 0.55) {   // a chunk knocked out of the corner, the steel bars inside showing
    poly(c, [x + 21, g - 15, x + 12, g - 15, x + 15, g - 9, x + 21, g - 6], '#4e4858');
    c.strokeStyle = '#8a5a3a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + 14, g - 13); c.lineTo(x + 20, g - 12); c.moveTo(x + 16, g - 10); c.lineTo(x + 21, g - 9); c.stroke();
  }
}
function drawNeonSign(c, x, kind, fall, hpK, night, t) {
  const A = nsArt(kind);
  if (!A) return;
  const g = GROUND, hp = clamp(+hpK || 0, 0, 1), n = clamp(+night || 0, 0, 1), glow = 0.5 + 0.5 * n, down = fall >= 1, f = Number.isFinite(fall) ? fall : -1;
  // How far it's over: below 0.3 health it leans towards the fort and sways; falling, slow then fast; then two little bounces.
  const prev = NS_SEEN[x]; NS_SEEN[x] = f;
  if (f < 0) delete NS_LAND[x]; else if (down && prev !== undefined && prev >= 0 && prev < 1) NS_LAND[x] = t;
  const weak = clamp((0.3 - hp) / 0.3, 0, 1), lean = 0.06 * weak;
  let a = lean + Math.sin(t * 2.3 + x) * 0.014 * weak, sq = 1;
  if (f >= 0) {
    a = lean + (Math.PI / 2 - lean) * (down ? 1 : Math.pow(f, 2.4));
    const d = NS_LAND[x] === undefined ? 9 : t - NS_LAND[x];
    if (d >= 0 && d < 0.6) a -= Math.abs(Math.sin(d * Math.PI / 0.3)) * 0.12 * (1 - d / 0.6);
    sq = 1 - (1 - NS.sq) * clamp((a - 0.8) / (Math.PI / 2 - 0.8), 0, 1);
  }
  const ca = Math.cos(a), sa = Math.sin(a);   // (a point (lx, ly) of the sign is at x + lx*ca + ly*sa, g - lx*sa + ly*ca)
  if (!down) { c.fillStyle = 'rgba(12,8,24,0.28)'; c.beginPath(); c.ellipse(x - sa * 70, g + 2, 26 + sa * 70, 4, 0, 0, Math.PI * 2); c.fill(); }
  c.save(); c.globalCompositeOperation = 'lighter';   // the light it throws round itself
  if (!down) { const my = NS.top - 62; nsGlow(c, x + my * sa, g + my * ca, 120, 108, (0.14 + 0.32 * n) * (f >= 0 ? 0.6 : 1) * (hp < 0.3 && hash(Math.floor(t * 12) + x) < 0.3 ? 0.5 : 1), A.rgb); }
  else if (hash(Math.floor(t * 9) * 0.31 + x) > 0.45) nsGlow(c, x - 215, g - 4, 110, 26, 0.08 + 0.14 * n, A.rgb);
  c.restore();
  c.save(); c.translate(x, g); c.rotate(-a);
  nsBlit(c, NS_POLE);
  if (hp < 0.6 || f >= 0) {   // dents near the bottom of the pole
    c.fillStyle = 'rgba(18,16,30,0.55)'; c.beginPath(); c.ellipse(-2, -26, 3, 5, 0.3, 0, Math.PI * 2); if (hp < 0.35 || f >= 0) c.ellipse(3, -14, 2.6, 4, -0.2, 0, Math.PI * 2); c.fill();
  }
  nsBulbs(c, NS_POLEBULBS, x, hp, f, t, glow, 9, 0.5);
  c.scale(sq, 1);
  nsBlit(c, A.pic);
  if (A.live) A.live(c, t, f);
  nsBulbs(c, A.bulbs, x, hp, f, t, glow, A.ring ? 6 : 8, 7.7);
  nsTubes(c, A, x, hp, f, t, glow);
  c.restore();
  nsFoot(c, x, hp, f >= 0);
  // Sparks from the fuse box as it gets hurt, smoke at its foot when it's about to go, a shower of them as it tears off its
  // foot; on the ground: sparks, smoke and broken glass.
  const tk = Math.floor(t * 18);
  const sparks = (sx, sy, k, len, up) => {
    c.beginPath();
    for (let i = 0; i < 6; i++) { const an = (up ? -Math.PI : -Math.PI * 1.1) + hash(k * 1.3 + i * 2.7) * Math.PI * (up ? 1 : 1.2), l = len * (0.4 + hash(k * 0.7 + i * 1.9)); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(an) * l, sy + Math.sin(an) * l); }
    c.strokeStyle = '#ffe38a'; c.lineWidth = 1.3; c.stroke();
    c.save(); c.globalCompositeOperation = 'lighter'; nsGlow(c, sx, sy, 14, 14, 0.7, '255,220,120'); c.restore();
  };
  if (f < 0 && hp < 0.55 && hash(tk * 0.71 + x) < (0.62 - hp) * 1.3) sparks(x + 12 * ca - 40 * sa, g - 12 * sa - 40 * ca, tk, 14, false);
  if (f >= 0 && f < 1) sparks(x - 2, g - 16, tk, 22, true);
  if (f < 0 && hp < 0.3 || down) {
    const spots = down ? [[x - 225, -6], [x - 120, -4]] : [[x - 2, -16]];
    c.fillStyle = '#5a5664';
    for (let s = 0; s < spots.length; s++) for (let i = 0; i < 2; i++) {
      const ph = faFrac(t * 0.45 + i * 0.5 + s * 0.27);
      c.globalAlpha = 0.32 * (1 - ph) * Math.min(1, ph * 5); circle(c, spots[s][0] + ph * 14 + Math.sin(t + i) * 3, g + spots[s][1] - ph * 60, 5 + ph * 11);
    }
    c.globalAlpha = 1;
  }
  if (down) {
    if (hash(tk * 0.53 + x) < 0.35) sparks(x - 250 + hash(tk + x) * 200, g - 4, tk, 12, true);
    c.beginPath();   // broken glass on the road
    for (let i = 0; i < 12; i++) { const sx = x - 280 + hash(i * 4.1 + x) * 270, sy = g + 3 + hash(i * 2.3 + x) * 11, s = 1.5 + hash(i * 7.7) * 2; c.moveTo(sx, sy); c.lineTo(sx + s * 1.6, sy - s * 0.4); c.lineTo(sx + s * 0.6, sy + s * 0.9); c.closePath(); }
    c.fillStyle = 'rgba(200,236,255,0.75)'; c.fill();
  }
}

// ---- THE MOUNTAIN BUNKER (v0.31): THE BIG RED BUTTON --------------------------------------------------------------------
// The pictures for js/silo.js (the theme itself is js/bunker.js). All in world space, y down, the ground at GROUND:
//   drawLaunchConsole(c, x, state, t)   inside the fort, standing on the ground at x (46 wide, about 60 tall with its
//        siren): a steel cabinet with a little screen and blinking lights, and on top the BIG RED BUTTON under a flip-up
//        safety cover. state 0 = ready (cover up, the button glowing and pulsing: press me!), 1 = launching (lights
//        flashing red, the siren on top spinning, the button pressed in), 2 = used / reloading (cover down, button dark,
//        a slow amber light, the screen filling up).
//   drawSiloHatch(c, x, open, t)        the silo's hatch, flush in the ground at x (74 wide): a concrete rim with warning
//        stripes, two steel doors that slide apart as open goes 0..1, the dark shaft; steam and red lights while open.
//   drawSiloMissile(c, x, y, ang, t)    the missile, its nose at (x, y), pointing along ang (0 = right, -PI/2 = up): 94
//        long, 16 wide, a red nose cone, four fins, a flickering flame and a short smoke trail. No flags, no writing.
//        Anything below the ground (GROUND - 5) is cut off; while its tail is still in the silo, fire and smoke burst out
//        of the ground where it comes up.
//   drawSiloTarget(c, x, locked, t)     where it will land, flat on the ground at x: a red crosshair ring (120 wide) and a
//        red beam with chevrons pointing down from the sky. locked = it's coming down: solid, blinking fast.
//   drawVentGrate(c, x, rattle, t)      an air-vent grate flush in the ground at x (44 wide). rattle 0..1 = a Vent
//        Crawler is close below: it shakes, dust and steam puff out, and close up two eyes glint under the slats.
// Pictures that never change are drawn once at twice the size into little canvases (bsStamp).
const BS_SPR = {}, BS_GL = {};
let BS_GLC = null;
function bsStamp(c, key, x, y, w, h, ox, oy, draw, a) {   // like cpStamp (js/capital.js): drawn once at twice the size, then stamped
  let cv = BS_SPR[key];
  if (!cv) {
    cv = BS_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, x, y, a);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
function bsGlow(c, x, y, rx, ry, a, rgb) {   // a soft light in any colour (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  if (BS_GLC !== c) { BS_GLC = c; for (const k in BS_GL) delete BS_GL[k]; }
  let gr = BS_GL[rgb];
  if (!gr) { gr = BS_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = a; c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
function bsPuffs(c, x, y, n, t, k, spread, rise, col) {   // little puffs rising from (x, y) and fading (n of them, k = how strong)
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const ph = faFrac(t * (0.9 + 0.2 * hash(i * 3.1)) + i / n), px = x + (hash(i * 7.7) - 0.5) * spread + Math.sin(t * 2 + i) * 4 * ph;
    c.globalAlpha = k * 0.55 * (1 - ph) * Math.min(1, ph * 6);
    circle(c, px, y - ph * rise, 3 + ph * 9);
  }
  c.globalAlpha = 1;
}

// ---- The launch console ----
function bsConsoleArt(c, x) {   // the parts that never change: the plinth, the cabinet, the screen's frame, switches, a key, the siren's post
  const g = GROUND;
  fillRR(c, x - 26, g - 7, 52, 9, 2, '#4a4e56'); c.fillStyle = '#6a6e78'; c.fillRect(x - 26, g - 7, 52, 2);   // the plinth
  sfStripes(c, x - 24, g - 4, 48, 3, 3);
  fillRR(c, x - 22, g - 48, 44, 42, 4, '#1e2228');   // the cabinet: a dark outline, blue-grey steel, a lit edge and a shady side
  fillRR(c, x - 21, g - 47, 42, 40, 3, '#76828f');
  c.fillStyle = '#9aa6b2'; c.fillRect(x - 20, g - 46, 2, 37); c.fillRect(x - 20, g - 46, 39, 2);
  c.fillStyle = '#5e6874'; c.fillRect(x + 16, g - 45, 4, 37);
  c.fillStyle = '#2a3038'; for (let i = 0; i < 4; i++) c.fillRect(x - 15, g - 17 + i * 2.6, 22, 1.2);   // a vent grille
  sfRivet(c, x - 18, g - 11); sfRivet(c, x + 14, g - 11);
  fillRR(c, x - 17, g - 43, 22, 16, 2, '#14181c');   // the screen's frame
  fillRR(c, x + 7, g - 43, 11, 16, 2, '#2a3038');   // the lights' panel
  c.fillStyle = '#2a3038'; c.fillRect(x - 17, g - 24, 24, 5);   // the switches
  for (let i = 0; i < 4; i++) { c.fillStyle = '#d8dde4'; c.fillRect(x - 15 + i * 6, g - 27, 1.6, 4); c.fillStyle = i % 2 ? '#e8b830' : '#c8d0d8'; c.fillRect(x - 15.6 + i * 6, g - 28, 2.8, 2); }
  circle(c, x + 13, g - 22, 2.8, '#2a3038'); circle(c, x + 13, g - 22, 1.6, '#d8b040'); c.fillStyle = '#d8b040'; c.fillRect(x + 12.4, g - 22, 1.2, 4); fillRR(c, x + 11, g - 18, 4, 3, 1, '#d8b040');   // a key in its lock
  fillRR(c, x - 24, g - 51, 48, 5, 2, '#2e343c'); c.fillStyle = '#4e5662'; c.fillRect(x - 23, g - 51, 46, 1.4);   // the top
  fillRR(c, x - 10, g - 55, 20, 5, 2, '#1a1a1e'); sfStripes(c, x - 9, g - 54.5, 18, 3.4, 2.5);   // the button's collar
  c.fillStyle = '#3a4048'; c.fillRect(x - 19, g - 60, 3.4, 10);   // the siren's post
  fillRR(c, x + 8, g - 55, 5, 4, 1, '#3a4048');   // the cover's hinge
}
function bsLid(c, x, open) {   // the button's clear plastic cover with a yellow frame, on its hinge at the button's right (open: flipped up)
  c.save(); c.translate(x + 10, GROUND - 54); c.rotate(open ? 1.85 : 0);
  c.fillStyle = 'rgba(255,236,170,0.32)'; c.fillRect(-21, -9, 21, 9);
  c.strokeStyle = '#e8b830'; c.lineWidth = 1.4; c.strokeRect(-21, -9, 21, 9);
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(-19, -7.5, 8, 1.4);
  c.restore();
}
function drawLaunchConsole(c, x, state, t) {
  const g = GROUND, st = state === 1 ? 1 : state === 2 ? 2 : 0;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5), fl = Math.sin(t * 16) > 0;
  if (st === 0) {   // a glowing spot on the ground: stand here and press DOWN
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = '#ff5a3a'; c.globalAlpha = 0.12 + 0.12 * pulse; c.beginPath(); c.ellipse(x, g - 3, 38, 7, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  bsStamp(c, 'console', x, g, 56, 70, 28, 66, bsConsoleArt);
  // The screen: a radar sweep (ready), flashing red (launching), an amber bar filling up (reloading).
  if (st === 0) {
    fillRR(c, x - 16, g - 42, 20, 14, 1.5, '#0a2a1a');
    c.strokeStyle = 'rgba(90,255,140,0.35)'; c.lineWidth = 0.7; c.beginPath(); c.arc(x - 6, g - 35, 5.5, 0, Math.PI * 2); c.moveTo(x - 15, g - 35); c.lineTo(x + 3, g - 35); c.moveTo(x - 6, g - 41.5); c.lineTo(x - 6, g - 28.5); c.stroke();
    const a = t * 3; c.strokeStyle = '#7CFC4A'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 6, g - 35); c.lineTo(x - 6 + Math.cos(a) * 6.5, g - 35 + Math.sin(a) * 6.5); c.stroke();
    if (faFrac(t * 0.7) < 0.6) circle(c, x - 2, g - 38, 1.1, '#b8ffb0');   // a blip
  } else if (st === 1) {
    fillRR(c, x - 16, g - 42, 20, 14, 1.5, fl ? '#c8221c' : '#5a0e0c');
    poly(c, [x - 6, g - 40, x - 0.5, g - 30, x - 11.5, g - 30], fl ? '#ffe8a0' : '#c8221c'); c.fillStyle = fl ? '#c8221c' : '#5a0e0c'; c.fillRect(x - 6.6, g - 37, 1.2, 3.6); c.fillRect(x - 6.6, g - 32.4, 1.2, 1.2);   // a warning triangle
  } else {
    fillRR(c, x - 16, g - 42, 20, 14, 1.5, '#1e1608');
    fillRR(c, x - 14, g - 36, 16, 3, 1, '#3a2a10'); fillRR(c, x - 14, g - 36, 16 * faFrac(t * 0.25), 3, 1, '#ffb02a');
  }
  // The lights: busy little blinks (ready), all flashing red (launching), dark with one slow amber light (reloading).
  for (let i = 0; i < 6; i++) {
    const lx = x + 10 + (i % 2) * 5, ly = g - 39 + Math.floor(i / 2) * 4.6;
    let col = '#2a2e34';
    if (st === 0) col = i === 0 ? '#7CFC4A' : hash(Math.floor(t * 3) * 1.7 + i * 3.1) < 0.5 ? ['#7CFC4A', '#ffd23f', '#5ab0ff'][i % 3] : '#2a3a2e';
    else if (st === 1) col = (i + (fl ? 1 : 0)) % 2 ? '#ff3a2a' : '#5a1410';
    else if (i === 0 && faFrac(t * 0.8) < 0.5) col = '#ffb02a';
    circle(c, lx, ly, 1.6, col);
  }
  // The BIG RED BUTTON (pressed in while it launches), and its flip-up cover (up = ready to press; down = used).
  const by = g - 55 + (st === 1 ? 1.4 : 0), red = st === 2 ? '#6a1a16' : st === 1 ? '#ff3a2a' : '#e02a22';
  if (st !== 2) bsLid(c, x, true);
  c.fillStyle = '#4a0e0c'; c.beginPath(); c.ellipse(x, by + 1, 7.5, 3, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = red; c.beginPath(); c.ellipse(x, by, 7.5, 3, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(x, by, 7, 5.5, 0, Math.PI, 0); c.fill();
  if (st !== 2) { c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(x - 2.6, by - 3, 2.2, 1.2, -0.3, 0, Math.PI * 2); c.fill(); }
  if (st === 2) bsLid(c, x, false);
  // The siren on its post: spinning red while it launches.
  const sx = x - 17.3, sy = g - 62;
  fillRR(c, sx - 4.5, sy + 1, 9, 3, 1, '#2a2e34');
  c.fillStyle = st === 1 ? (fl ? '#ff4a3a' : '#c8221c') : '#6a2420'; c.beginPath(); c.ellipse(sx, sy + 1, 4, 5, 0, Math.PI, 0); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(sx - 2.4, sy - 2.5, 1.2, 2.5);
  c.save(); c.globalCompositeOperation = 'lighter';
  if (st === 0) {   // the button glowing, and a ring of light growing out of it now and then: press me!
    bsGlow(c, x, by - 1, 16 + 6 * pulse, 12 + 5 * pulse, 0.45 + 0.35 * pulse, '255,60,40');
    const ph = faFrac(t * 0.9);
    c.strokeStyle = '#ff6a4a'; c.globalAlpha = 0.6 * (1 - ph); c.lineWidth = 2; c.beginPath(); c.ellipse(x, by - 1, 8 + ph * 22, 4 + ph * 11, 0, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
  } else if (st === 1) {
    bsGlow(c, x, by - 1, 22, 16, fl ? 0.9 : 0.5, '255,60,40');
    const sw = Math.cos(t * 9);   // the siren's beam sweeping round
    c.fillStyle = '#ff4a3a'; c.globalAlpha = 0.28 * Math.abs(sw); c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + sw * 80, sy - 16); c.lineTo(sx + sw * 80, sy + 16); c.closePath(); c.fill(); c.globalAlpha = 1;
    bsGlow(c, sx, sy, 26, 26, 0.7, '255,60,40');
    bsGlow(c, x + 13, g - 34, 16, 14, fl ? 0.5 : 0.2, '255,60,40');
  } else if (faFrac(t * 0.8) < 0.5) bsGlow(c, x + 10, g - 39, 9, 9, 0.6, '255,176,42');
  c.restore();
}

// ---- The silo hatch ----
function bsHatchArt(c, x) {   // the rim (concrete with warning stripes, seen from a little above), the shaft's dark mouth
  const g = GROUND;
  fillRR(c, x - 39, g - 14, 78, 17, 5, '#5e6268'); fillRR(c, x - 38, g - 13.4, 76, 15, 4.5, '#8c9096');
  c.fillStyle = '#a8acb2'; c.fillRect(x - 35, g - 13.4, 70, 1.6);
  c.save(); c.beginPath(); rr(c, x - 35, g - 12, 70, 12, 4); c.clip();
  sfStripes(c, x - 35, g - 12, 70, 12, 4);
  c.restore();
  fillRR(c, x - 31, g - 10, 62, 8.6, 3, '#08090c');   // the shaft (its far wall a little lit)
  c.fillStyle = '#2a2e36'; c.fillRect(x - 29, g - 10, 58, 2.4);
  c.fillStyle = '#5a6068'; c.fillRect(x - 40, g + 2, 80, 2);   // the rim's front edge
  for (const sx of [x - 36, x + 33]) { fillRR(c, sx, g - 16, 3.4, 4, 1, '#2a2e34'); }   // the warning lights' sockets
}
function drawSiloHatch(c, x, open, t) {
  const g = GROUND, k = clamp(+open || 0, 0, 1), e = k * k * (3 - 2 * k);
  bsStamp(c, 'hatch', x, g, 84, 26, 42, 20, bsHatchArt);
  if (k > 0.05) {   // looking down the shaft: a red glow far below (the missile's lights) once it's open
    c.save(); c.globalCompositeOperation = 'lighter'; bsGlow(c, x, g - 6, 26, 5, 0.35 * e, '255,90,60'); c.restore();
  }
  // The two doors, sliding apart under the rim: ribbed steel, yellow and black stripes along the edges where they meet.
  c.save(); c.beginPath(); rr(c, x - 31, g - 11, 62, 10, 3); c.clip();
  const hw = 31 * (1 - e);
  for (const s of [-1, 1]) {
    if (hw < 0.5) break;
    const ex = x + s * 31 * e, ox = x + s * 33;   // the inner edge, the outer end (under the rim)
    const a = Math.min(ex, ox), b = Math.max(ex, ox);
    c.fillStyle = '#6e7680'; c.fillRect(a, g - 11, b - a, 10);
    c.fillStyle = '#8c949e'; c.fillRect(a, g - 11, b - a, 2);
    c.fillStyle = '#5a626c'; for (let rx = 0; rx < 31; rx += 5) { const px = ex + s * (rx + 3); if (px > a && px < b - 1) c.fillRect(px, g - 9, 1.6, 7); }
    const sx = s < 0 ? ex - 4 : ex;   // the stripes on the meeting edge
    c.save(); c.beginPath(); c.rect(sx, g - 11, 4, 10); c.clip(); sfStripes(c, sx, g - 11, 4, 10, 2); c.restore();
  }
  c.restore();
  // Warning lights at its corners (flashing while it's open), steam puffing out of the shaft.
  const on = k > 0.02 && faFrac(t * 3) < 0.5;
  for (const lx of [x - 34.3, x + 34.7]) circle(c, lx, g - 17, 2.4, on ? '#ff3a2a' : '#6a1a16');
  if (k > 0.02) {
    bsPuffs(c, x, g - 8, 7, t * 1.2, e, 50, 70, '#e8ecf0');
    c.save(); c.globalCompositeOperation = 'lighter';
    if (on) for (const lx of [x - 34.3, x + 34.7]) bsGlow(c, lx, g - 17, 16, 16, 0.75, '255,60,40');
    c.restore();
  }
}

// ---- The missile ----
function bsMissileArt(c) {   // nose at (0, 0) pointing right; the tail at -94 (drawn once: bsStamp at (0, 0))
  poly(c, [-92, -2, -96, -5, -96, 5, -92, 2], '#3a3e46');   // the nozzle
  poly(c, [-90, -6, -78, -6, -70, -18, -86, -18], '#b8221c'); poly(c, [-90, 6, -78, 6, -70, 18, -86, 18], '#b8221c');   // the fins (top and bottom)
  c.fillStyle = '#8a1814'; c.fillRect(-88, -16, 12, 2); c.fillRect(-88, 14, 12, 2);
  fillRR(c, -92, -8, 80, 16, 3, '#e8ebef');   // the body: white, a shady side, a shine
  c.fillStyle = '#c2c8d0'; c.fillRect(-90, 2.6, 76, 5);
  c.fillStyle = '#ffffff'; c.fillRect(-88, -5.6, 72, 2.4);
  c.fillStyle = '#2a2e36'; c.fillRect(-68, -8, 3, 16); c.fillRect(-36, -8, 2, 16); c.fillRect(-52, -8, 1.4, 16);   // bands
  c.fillStyle = '#7a1612'; c.fillRect(-91, -0.9, 16, 1.8);   // the fin seen edge-on
  c.fillStyle = '#d8302a'; c.beginPath(); c.moveTo(-14, -8); c.quadraticCurveTo(-5, -7, 0, 0); c.quadraticCurveTo(-5, 7, -14, 8); c.closePath(); c.fill();   // the red nose cone
  c.fillStyle = '#ff7a6a'; c.beginPath(); c.moveTo(-13, -6); c.quadraticCurveTo(-6, -5, -2, -1.2); c.lineTo(-13, -3.6); c.closePath(); c.fill();
  c.fillStyle = '#8a1814'; c.fillRect(-14.5, -8, 1.4, 16);
}
function drawSiloMissile(c, x, y, ang, t) {
  const cut = GROUND - 5, ca = Math.cos(ang), sa = Math.sin(ang), tx = x - ca * 96, ty = y - sa * 96;
  if (y > cut + 2 && ty > cut + 2) return;   // (all of it still in the silo)
  c.save();
  c.beginPath(); c.rect(Math.min(x, tx) - 400, Math.min(y, ty) - 600, 800 + Math.abs(x - tx), cut - (Math.min(y, ty) - 600)); c.clip();
  c.translate(x, y); c.rotate(ang);
  const fk = 0.75 + 0.25 * Math.sin(t * 47) * Math.sin(t * 31 + 1), len = 40 + 18 * fk;
  for (let i = 0; i < 6; i++) {   // the smoke trail behind it
    const d = 100 + i * 22 + faFrac(t * 3) * 22, wob = Math.sin(t * 5 + i * 1.7) * (2 + i);
    c.globalAlpha = 0.5 * (1 - i / 6); circle(c, -d, wob, 6 + i * 3.2, '#d8dce2');
  }
  c.globalAlpha = 1;
  c.save(); c.globalCompositeOperation = 'lighter';   // the flame: orange round the outside, yellow, a white-hot core
  bsGlow(c, -100, 0, 34, 22, 0.7, '255,150,60');
  c.fillStyle = '#ff7a2a'; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(-95, -6); c.quadraticCurveTo(-96 - len * 0.5, -9 * fk, -96 - len, 0); c.quadraticCurveTo(-96 - len * 0.5, 9 * fk, -95, 6); c.closePath(); c.fill();
  c.fillStyle = '#ffd84a'; c.globalAlpha = 1; c.beginPath(); c.moveTo(-95, -4.4); c.quadraticCurveTo(-96 - len * 0.35, -5.5 * fk, -96 - len * 0.7, 0); c.quadraticCurveTo(-96 - len * 0.35, 5.5 * fk, -95, 4.4); c.closePath(); c.fill();
  c.fillStyle = '#fffbe8'; c.beginPath(); c.moveTo(-95, -2.4); c.quadraticCurveTo(-98 - len * 0.15, -2.6, -98 - len * 0.32, 0); c.quadraticCurveTo(-98 - len * 0.15, 2.6, -95, 2.4); c.closePath(); c.fill();
  c.restore();
  bsStamp(c, 'missile', 0, 0, 102, 40, 98, 20, bsMissileArt);
  c.restore();
  if (ty > cut - 4 && sa < -0.5) {   // still coming up out of the silo: fire and smoke bursting out of the ground round it
    const ex = x - ca * Math.max(0, (cut - y) / -sa), f = 0.8 + 0.2 * Math.sin(t * 40);
    c.save(); c.globalCompositeOperation = 'lighter';
    bsGlow(c, ex, cut - 4, 60, 26, 0.85 * f, '255,170,80');
    c.fillStyle = '#ffd84a'; c.globalAlpha = 0.8; c.beginPath();
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.42, l = 16 + 14 * hash(i + Math.floor(t * 20) * 0.37); c.moveTo(ex + Math.cos(a - 0.12) * 6, cut - 2); c.lineTo(ex + Math.cos(a) * l * 1.6, cut - 2 + Math.sin(a) * l); c.lineTo(ex + Math.cos(a + 0.12) * 6, cut - 2); }
    c.fill(); c.restore();
    bsPuffs(c, ex, cut - 4, 8, t * 2.4, 1, 90, 50, '#dfe3e8');
  }
}

// ---- The target marker ----
function drawSiloTarget(c, x, locked, t) {
  const g = GROUND, blink = locked ? faFrac(t * 8) < 0.55 : true, p = 0.5 + 0.5 * Math.sin(t * (locked ? 14 : 4)), a = blink ? 1 : 0.35;
  const top = (typeof VY0 === 'number' ? VY0 : 0) - 20;
  c.save(); c.globalCompositeOperation = 'lighter';
  c.fillStyle = '#ff3a2a'; c.globalAlpha = (locked ? 0.16 : 0.1) * a; c.beginPath(); c.moveTo(x - 6, top); c.lineTo(x + 6, top); c.lineTo(x + 22, g - 2); c.lineTo(x - 22, g - 2); c.closePath(); c.fill();   // the beam from the sky
  c.globalAlpha = (locked ? 0.3 : 0.18) * a; c.beginPath(); c.moveTo(x - 1.5, top); c.lineTo(x + 1.5, top); c.lineTo(x + 4, g - 2); c.lineTo(x - 4, g - 2); c.closePath(); c.fill();
  bsGlow(c, x, g - 2, 70, 14, (0.3 + 0.25 * p) * a, '255,60,40');
  c.strokeStyle = '#ff5a3a'; c.lineWidth = 3; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();   // chevrons sliding down the beam
  const sp = locked ? 260 : 120, gap = 46;
  for (let i = 0; i < 4; i++) {
    const cy = g - 40 - i * gap - (gap - faFrac(t * sp / gap) * gap), w = 9 + 3 * (1 - i / 4);
    if (cy > g - 30) continue;
    c.moveTo(x - w, cy - w * 0.7); c.lineTo(x, cy); c.lineTo(x + w, cy - w * 0.7);
  }
  c.globalAlpha = 0.9 * a; c.stroke();
  c.restore();
  // The crosshair, flat on the ground: an outer ring (dashed and turning until it locks), an inner ring, the cross, ticks.
  c.save(); c.lineCap = 'round';
  const R = 60, ry = 11;
  c.strokeStyle = 'rgba(40,0,0,0.45)'; c.lineWidth = 5; c.beginPath(); c.ellipse(x, g - 1, R, ry, 0, 0, Math.PI * 2); c.stroke();   // a dark edge so it shows on the snow
  c.strokeStyle = blink ? '#ff3a2a' : '#8a1a14'; c.lineWidth = 3;
  if (!locked) { c.setLineDash([14, 8]); c.lineDashOffset = -t * 30; }
  c.beginPath(); c.ellipse(x, g - 1, R, ry, 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
  c.lineWidth = 2; c.beginPath(); c.ellipse(x, g - 1, R * 0.5, ry * 0.5, 0, 0, Math.PI * 2);
  c.moveTo(x - R - 12, g - 1); c.lineTo(x - R * 0.2, g - 1); c.moveTo(x + R * 0.2, g - 1); c.lineTo(x + R + 12, g - 1);
  c.moveTo(x, g - 1 - ry - 4); c.lineTo(x, g - 1 - ry * 0.25); c.moveTo(x, g - 1 + ry * 0.25); c.lineTo(x, g - 1 + ry + 4);
  c.stroke();
  const s = 1 + 0.25 * (1 - faFrac(t * (locked ? 2.5 : 1.2)));   // a ring pulsing out
  c.globalAlpha = (1 - faFrac(t * (locked ? 2.5 : 1.2))) * 0.8 * a; c.lineWidth = 2; c.beginPath(); c.ellipse(x, g - 1, R * s, ry * s, 0, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
  circle(c, x, g - 1, 2.6, blink ? '#fff0e0' : '#ff3a2a');
  c.restore();
}

// ---- The air-vent grates ----
function bsVentArt(c, x) {   // a steel frame flush in the ground, the dark duct under slats
  const g = GROUND;
  fillRR(c, x - 23, g - 11, 46, 11, 2, '#3a3e46'); c.fillStyle = '#5a6068'; c.fillRect(x - 22, g - 11, 44, 1.4);
  fillRR(c, x - 20, g - 9.4, 40, 7.6, 1.5, '#08090c');
  c.fillStyle = '#5a6068'; c.fillRect(x - 24, g, 48, 2);
}
function drawVentGrate(c, x, rattle, t) {
  const g = GROUND, k = clamp(+rattle || 0, 0, 1);
  bsStamp(c, 'vent', x, g, 50, 16, 25, 13, bsVentArt);
  if (k > 0.55) {   // two eyes glinting in the duct below
    const on = faFrac(t * 0.7 + x * 0.01) < 0.85, ex = x - 6 + Math.sin(t * 1.3) * 5;
    if (on) { c.fillStyle = '#c8ff5a'; c.globalAlpha = (k - 0.55) / 0.45; c.fillRect(ex - 3, g - 6.5, 2.4, 1.6); c.fillRect(ex + 2.6, g - 6.5, 2.4, 1.6); c.globalAlpha = 1; }
  }
  // The grate itself (it jumps and rattles): slats seen from a little above, two bolts.
  const sh = k > 0.02 ? Math.sin(t * 57 + x) * 1.2 * k : 0, up = k > 0.02 ? -Math.abs(Math.sin(t * 23 + x)) * 2.2 * k : 0;
  c.save(); c.translate(x + sh, up); if (k > 0.02) { c.translate(0, g); c.rotate(Math.sin(t * 31) * 0.03 * k); c.translate(0, -g); }
  c.strokeStyle = '#8c949e'; c.lineWidth = 2.2; c.beginPath();
  for (let i = -17; i <= 17; i += 4.25) { c.moveTo(i + 1, g - 9); c.lineTo(i - 1, g - 2); }
  c.stroke();
  c.strokeStyle = '#b8c0ca'; c.lineWidth = 0.8; c.beginPath();
  for (let i = -17; i <= 17; i += 4.25) { c.moveTo(i + 0.6, g - 9); c.lineTo(i - 0.4, g - 6); }
  c.stroke();
  c.fillStyle = '#6a727c'; c.fillRect(-20, g - 10, 40, 1.8); c.fillRect(-20, g - 2.6, 40, 1.8);
  circle(c, -19, g - 6, 1.3, '#c8d0d8'); circle(c, 19, g - 6, 1.3, '#c8d0d8');
  c.restore();
  if (k > 0.05) bsPuffs(c, x, g - 6, 4, t * 1.6, k, 34, 30, '#c8ccd2');   // dust and steam puffing out
}

// ==== v0.32 CRYSTAL CAVERNS: the giant crystals you shoot, and the lanterns (js/caverns.js, js/cave.js) ===============
// The cave's darkness is drawn by js/caverns.js on top; these give off a little light of their own so you can find them
// in the dark. Pictures that never change are drawn once into little canvases (ccrStamp).
const CCR_SPR = {}, CCR_GL = {};
let CCR_GLC = null;
function ccrStamp(c, key, x, y, w, h, ox, oy, draw, a) {   // like bsStamp: drawn once at twice the size, then stamped
  let cv = CCR_SPR[key];
  if (!cv) {
    cv = CCR_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox, oy); draw(g, a);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
function ccrGrad(c, rgb) {   // a soft round light in any colour, radius 1 round the origin (cached per colour; gradients belong to one canvas)
  if (CCR_GLC !== c) { CCR_GLC = c; for (const k in CCR_GL) delete CCR_GL[k]; }
  let gr = CCR_GL[rgb];
  if (!gr) { gr = CCR_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},0.4)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  return gr;
}
function ccrGlow(c, x, y, rx, ry, a, rgb) {   // that light, rx by ry at (x, y) ('lighter' is the caller's)
  const gr = ccrGrad(c, rgb);
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
function ccrSparkle(c, x, y, s) {   // a four-pointed twinkle (added to the current path)
  const k = s * 0.16;
  c.moveTo(x, y - s); c.lineTo(x + k, y - k); c.lineTo(x + s, y); c.lineTo(x + k, y + k); c.lineTo(x, y + s); c.lineTo(x - k, y + k); c.lineTo(x - s, y); c.lineTo(x - k, y - k); c.closePath();
}

// ---- The giant crystal --------------------------------------------------------------------------------------------
// A cluster of long hexagonal crystal spikes on a mound of rock, about 70 wide and 110 tall (foot at the ground, x in the
// middle). Each spike is a prism seen from the side: three faces (a dark left one, a bright middle one, a middle-dark right
// one) and a pointed tip with its own three facets. Three versions, each stamped: 0 = glowing (ready), 1 = white-hot
// (blazing), 2 = dull and dark (recharging). The spikes: [foot x, foot height, lean, length, width, colour set].
const CCR_SPIKES = [[-24, 8, -0.62, 44, 12, 1], [25, 8, 0.56, 50, 13, 1], [-13, 11, -0.24, 80, 19, 0], [13, 11, 0.26, 68, 17, 0],
  [0, 13, 0.03, 106, 25, 0], [-31, 4, -1.0, 24, 9, 2], [34, 4, 1.05, 22, 8, 2], [7, 3, 0.5, 30, 10, 2], [-6, 2, -0.42, 22, 8, 1]];
const CCR_TIPS = CCR_SPIKES.map(([fx, fy, a, len]) => [fx + Math.sin(a) * len, -fy - Math.cos(a) * len]);   // where each spike's tip is (from the foot)
// Colours: [left face, middle face, right face, left tip, middle tip, right tip, the edges, the outline], per colour set
// (blue-white, teal, pale violet), per version.
const CCR_COLS = [
  [['#3f8fd0', '#bdeaff', '#78c4f2', '#6cb0e6', '#f2fcff', '#a4d8fc', '#ffffff', '#16406e'],
    ['#1a9696', '#8cf2e2', '#48cec4', '#38b6b0', '#d8fff8', '#84e8dc', '#effffc', '#0a4a4c'],
    ['#7660c6', '#dccbff', '#a68eea', '#9880de', '#f6f0ff', '#c4b0f6', '#ffffff', '#36286e']],
  [['#bfe6ff', '#ffffff', '#e2f6ff', '#dff2ff', '#ffffff', '#f0faff', '#ffffff', '#5aa4e0'],
    ['#b8fff4', '#ffffff', '#dcfffa', '#d4fff8', '#ffffff', '#ecfffc', '#ffffff', '#3ab8b0'],
    ['#e2d8ff', '#ffffff', '#f0eaff', '#ece4ff', '#ffffff', '#f8f4ff', '#ffffff', '#8a74e0']],
  [['#16243a', '#2e4a66', '#213850', '#203450', '#3e5e7c', '#2a425c', '#56809e', '#080e18'],
    ['#10282a', '#25504e', '#1a3c3c', '#18383a', '#346462', '#224a4a', '#4a8a86', '#061214'],
    ['#1e1838', '#3c3264', '#2c244c', '#2a2248', '#4a3e76', '#362c5a', '#6a5a9a', '#0c0a18']],
];
function ccrPrism(g, fx, fy, a, len, w, C) {   // one spike: foot (fx, -fy), leaning a, len long, w wide, colours C
  const tl = w * 0.95, yo = -(len - tl), yi = -(len - tl * 0.55), ax = w * 0.06, ay = -len, h = w / 2, q = w / 4;
  g.save(); g.translate(fx, -fy); g.rotate(a);
  const face = (pts, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
  g.fillStyle = C[7]; g.beginPath(); g.moveTo(-h - 1.2, 2); g.lineTo(-h - 1.2, yo); g.lineTo(ax, ay - 1.8); g.lineTo(h + 1.2, yo); g.lineTo(h + 1.2, 2); g.closePath(); g.fill();   // the outline
  face([-h, 2, -q, 2, -q, yi, -h, yo], C[0]); face([-q, 2, q, 2, q, yi, -q, yi], C[1]); face([q, 2, h, 2, h, yo, q, yi], C[2]);
  face([-h, yo, -q, yi, ax, ay], C[3]); face([-q, yi, q, yi, ax, ay], C[4]); face([q, yi, h, yo, ax, ay], C[5]);
  g.strokeStyle = C[6]; g.globalAlpha = 0.55; g.lineWidth = 0.9; g.beginPath();   // the edges between the faces
  g.moveTo(-q, 2); g.lineTo(-q, yi); g.lineTo(ax, ay); g.lineTo(q, yi); g.lineTo(q, 2); g.moveTo(-q, yi); g.lineTo(q, yi); g.stroke();
  g.globalAlpha = 0.6; g.fillStyle = C[6]; g.fillRect(-q * 0.55, yi * 0.85, Math.max(1, w * 0.07), -yi * 0.6);   // a streak of light inside the middle face
  g.globalAlpha = 0.3; g.fillStyle = '#000'; g.fillRect(-h, -len * 0.16, w, len * 0.16 + 2);   // darker where it grows out of the rock
  g.globalAlpha = 1; g.restore();
}
function ccrArt(g, v) {   // version v: the rock mound, the spikes (the ones at the back first), pebbles in front
  const C = CCR_COLS[v];
  g.fillStyle = '#26223a'; g.beginPath(); g.moveTo(-42, 2); g.lineTo(-36, -8); g.lineTo(-22, -15); g.lineTo(-4, -19); g.lineTo(16, -17); g.lineTo(32, -10); g.lineTo(42, 2); g.closePath(); g.fill();
  g.fillStyle = '#3a3552'; g.beginPath(); g.moveTo(-36, -8); g.lineTo(-22, -15); g.lineTo(-4, -19); g.lineTo(16, -17); g.lineTo(32, -10); g.lineTo(18, -12); g.lineTo(-4, -14); g.lineTo(-24, -10); g.closePath(); g.fill();
  for (const i of [0, 1, 5, 6, 2, 3, 4, 7, 8]) { const [fx, fy, a, len, w, k] = CCR_SPIKES[i]; ccrPrism(g, fx, fy, a, len, w, C[k]); }
  g.fillStyle = '#2e2a44'; for (const [px, py, r] of [[-30, -1, 6], [-18, 1, 5], [20, 0, 7], [33, 0, 4.5], [4, 2, 4]]) { g.beginPath(); g.ellipse(px, py, r, r * 0.6, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#4a4466'; for (const [px, py, r] of [[-31, -3, 3], [19, -3, 3.4], [3, 0, 2]]) { g.beginPath(); g.ellipse(px, py, r, r * 0.45, 0, 0, Math.PI * 2); g.fill(); }
}
// drawCaveCrystal(c, x, glow, ready, t, charge): the giant crystal standing on the ground at x.
//   glow 0..1 = blazing right now (1 = just shot, fading to 0): white-hot, very bright, rays and sparkles.
//   ready = it can be shot: it glows and shimmers (a band of light runs up it now and then), sparkles, a ring pulses at
//           its foot ("shoot me").
//   not ready and not blazing = recharging: dull and dark, a faint slow glow; charge 0..1 (optional) = how far it has
//           recharged: the light fills it back up from the bottom.
function drawCaveCrystal(c, x, glow, ready, t, charge) {
  const g = GROUND, gl = clamp(+glow || 0, 0, 1), heart = g - 58, H = 126, f = 0.93 + 0.07 * Math.sin(t * 13 + x) * Math.sin(t * 7.3);
  const stamp = (v, a) => { if (a <= 0.01) return; c.globalAlpha = Math.min(1, a); ccrStamp(c, 'ccr' + v, x, g, 104, 132, 52, 127, ccrArt, v); c.globalAlpha = 1; };
  c.save(); c.globalCompositeOperation = 'lighter';
  if (gl > 0) {   // blazing: a big halo and rays turning slowly behind it
    ccrGlow(c, x, heart, 96 + 130 * gl, 80 + 96 * gl, (0.45 + 0.45 * gl) * f, '150,220,255');
    ccrGlow(c, x, g - 4, 130 + 120 * gl, 18 + 8 * gl, 0.5 * gl * f, '170,230,255');   // light on the floor round it
    const R = 110 + 150 * gl;   // (the rays fade out: each pass is drawn where the cached glow gradient is as long as its rays)
    for (let pass = 0; pass < 2; pass++) {
      const k = pass ? 0.62 : 1;
      c.save(); c.translate(x, heart); c.scale(R * k, R * k);
      c.fillStyle = ccrGrad(c, '210,240,255'); c.globalAlpha = (pass ? 0.3 : 0.36) * gl * f; c.beginPath();
      for (let i = pass; i < 14; i += 2) {   // (fanned out above the floor)
        const a = -Math.PI * (i + 0.5) / 14 + Math.sin(t * 0.35 + i * 2.1) * 0.08, len = 0.85 + 0.15 * Math.sin(t * 2 + i), wd = i % 3 ? 0.035 : 0.06;
        c.moveTo(0, 0); c.lineTo(Math.cos(a - wd) * len, Math.sin(a - wd) * len); c.lineTo(Math.cos(a + wd) * len, Math.sin(a + wd) * len); c.closePath();
      }
      c.fill(); c.restore();
    }
  } else if (ready) {
    const p = 0.5 + 0.5 * Math.sin(t * 2.2 + x * 0.01);
    ccrGlow(c, x, heart, 64 + 10 * p, 66 + 10 * p, 0.3 + 0.14 * p, '110,200,255');
  } else ccrGlow(c, x, heart, 46, 52, 0.08 + 0.05 * (charge === undefined ? 0.5 + 0.5 * Math.sin(t * 0.7 + x) : charge), '90,160,230');
  c.restore();
  if (gl > 0) { stamp(0, 1); stamp(1, Math.min(1, gl * 1.4) * f); }
  else if (ready) { stamp(0, 1); }
  else {
    stamp(2, 1);
    const k = charge === undefined ? -1 : clamp(+charge || 0, 0, 1);
    if (k < 0) stamp(0, 0.1 + 0.08 * Math.sin(t * 0.7 + x));   // a faint slow glow
    else if (k > 0) {   // the light filling it back up from the bottom
      const top = g - 6 - k * (H - 10);
      c.save(); c.beginPath(); c.rect(x - 60, top, 120, g - top + 8); c.clip(); stamp(0, 0.55 + 0.1 * Math.sin(t * 3)); c.restore();
      c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = '#8fd8ff'; c.globalAlpha = 0.5; c.fillRect(x - 26, top - 0.8, 52, 1.6); c.restore(); c.globalAlpha = 1;
    }
  }
  c.save(); c.globalCompositeOperation = 'lighter';
  if (ready && gl <= 0) {   // "shoot me": a band of light running up it now and then, a ring pulsing out at its foot
    const k = faFrac(t / 2.6 + x * 0.003), by = g + 10 - k * 1.6 * (H + 30);
    if (k < 0.62) { c.save(); c.beginPath(); c.moveTo(x - 60, by + 6); c.lineTo(x + 60, by - 14); c.lineTo(x + 60, by - 40); c.lineTo(x - 60, by - 20); c.closePath(); c.clip(); stamp(1, 0.75); c.restore(); }
    const rk = faFrac(t / 2.6 + x * 0.003 + 0.5);
    c.strokeStyle = '#8fdcff'; c.globalAlpha = 0.5 * (1 - rk); c.lineWidth = 2; c.beginPath(); c.ellipse(x, g - 3, 34 + 40 * rk, 5 + 6 * rk, 0, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
  }
  if (gl > 0) ccrGlow(c, x, heart + 6, 34, 50, 0.55 * gl * f, '230,250,255');   // the white-hot heart
  // Sparkles on the tips and edges: a few when it's ready, lots when it blazes.
  const n = gl > 0 ? 9 : ready ? 4 : 0;
  if (n) {
    c.fillStyle = '#ffffff'; c.beginPath();
    for (let i = 0; i < n; i++) {
      const per = 1.3 + faFrac(i * 0.618) * 1.2, k = faFrac(t / per + i * 0.37 + x * 0.01);
      if (k > 0.35) continue;
      const s = Math.sin(k / 0.35 * Math.PI) * (gl > 0 ? 7 + 5 * gl : 5.5), [tx, ty] = CCR_TIPS[(i * 4 + Math.floor(t / per)) % CCR_TIPS.length], j = (i % 3) * 0.18;
      ccrSparkle(c, x + tx * (1 - j), g + ty * (1 - j) - 2, s);
    }
    c.globalAlpha = gl > 0 ? 0.95 : 0.85; c.fill(); c.globalAlpha = 1;
  }
  c.restore();
}

// ---- A lantern ------------------------------------------------------------------------------------------------------
// drawCaveLantern(c, x, y, t): a small iron lantern (about 14 wide, 26 tall) hanging from (x, y) (its ring), a warm flame
// flickering inside, its glow.
function ccrLanternArt(g) {   // the iron frame (origin = the ring), drawn over the lit glass
  g.strokeStyle = '#26222c'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 2, 2, 0, Math.PI * 2); g.stroke();
  poly(g, [-3, 4, 3, 4, 7, 9, -7, 9], '#2e2a34'); g.fillStyle = '#4a4552'; g.fillRect(-6, 8, 12, 1.6);   // the cap
  g.fillStyle = '#2e2a34'; g.fillRect(-7, 9, 14, 1.8); g.fillRect(-7, 21, 14, 2);   // the frame's top and bottom rims
  g.fillRect(-7, 9, 1.6, 14); g.fillRect(5.4, 9, 1.6, 14); g.fillRect(-0.7, 9, 1.4, 14);   // the bars
  poly(g, [-6, 23, 6, 23, 3, 26, -3, 26], '#2e2a34');   // the base
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-4.6, 10.6, 1.2, 8);   // a glint on the glass
}
function drawCaveLantern(c, x, y, t) {
  const f = 0.82 + 0.1 * Math.sin(t * 11 + x) + 0.08 * Math.sin(t * 23.7 + x * 1.7), sw = Math.sin(t * 1.3 + x * 0.07) * 0.5;
  c.save(); c.globalCompositeOperation = 'lighter';
  ccrGlow(c, x, y + 16, 46 * f, 40 * f, 0.5 * f, '255,180,90');
  c.restore();
  fillRR(c, x - 5.6, y + 10.6, 11.2, 10.6, 1.5, '#ffbe58');   // the lit glass
  c.fillStyle = '#ffe9a8'; c.globalAlpha = 0.6 + 0.3 * f; c.fillRect(x - 4, y + 12, 8, 8); c.globalAlpha = 1;
  c.fillStyle = '#ff9a2a'; c.beginPath(); c.moveTo(x - 2.4, y + 19); c.quadraticCurveTo(x - 2.6, y + 15.5, x + sw, y + 12 - 1.5 * f); c.quadraticCurveTo(x + 2.6, y + 15.5, x + 2.4, y + 19); c.closePath(); c.fill();   // the flame
  c.fillStyle = '#fffbe0'; c.beginPath(); c.moveTo(x - 1.1, y + 19); c.quadraticCurveTo(x - 1.2, y + 16.5, x + sw * 0.5, y + 14.6 - f); c.quadraticCurveTo(x + 1.2, y + 16.5, x + 1.1, y + 19); c.closePath(); c.fill();
  ccrStamp(c, 'lantern', x, y, 18, 30, 9, 1, ccrLanternArt);
  c.save(); c.globalCompositeOperation = 'lighter';
  ccrGlow(c, x, y + 15, 12, 11, 0.7 * f, '255,230,160');
  c.restore();
}

// ==== v0.33 UNCLE BO'S ROADSIDE ZOO: the animal pens, Rosie the rhino and Big Bertha the elephant (js/pens.js) ========
// Friendly zoo animals on YOUR side (healthy colours, no wounds: they never turned). Pictures that never change are drawn
// once into little canvases (rzaStamp); the moving bits are drawn live.
const RZA_SPR = {}, RZA_GL = {};
let RZA_GLC = null;
const rzaFontOK = () => !document.fonts || !document.fonts.check || document.fonts.check('12px ' + FONT);
function rzaStamp(c, key, x, y, w, h, ox, oy, draw, a, b) {   // drawn once at twice the size round its own origin (ox, oy into the box), then stamped at (x, y)
  let cv = RZA_SPR[key];
  if (!cv) {
    if (!rzaFontOK()) { c.save(); c.translate(x, y); draw(c, a, b); c.restore(); return; }   // (writing waits for the game's font)
    cv = RZA_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox, oy); draw(g, a, b);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
function rzaGlow(c, x, y, rx, ry, a, rgb) {   // a soft light (one cached radial gradient per colour, scaled; 'lighter' is the caller's)
  if (RZA_GLC !== c) { RZA_GLC = c; for (const k in RZA_GL) delete RZA_GL[k]; }
  let gr = RZA_GL[rgb];
  if (!gr) { gr = RZA_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
const rzaFrac = v => v - Math.floor(v);
function rzaQuad(x0, y0, x1, y1, x2, y2, n) {   // points along a curve (for the elephant's trunk)
  const out = [];
  for (let i = 0; i <= n; i++) { const u = i / n, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u; out.push([a * x0 + b * x1 + d * x2, a * y0 + b * y1 + d * y2]); }
  return out;
}
function rzaTube(c, pts, w0, w1, fill, edge) {   // a tube along pts, w0 wide at the start and w1 at the end, with a dark edge
  const Lf = [], Rt = [], n = pts.length - 1;
  for (let i = 0; i <= n; i++) {
    const [x, y] = pts[i], [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n, i + 1)];
    let nx = ay - by, ny = bx - ax; const l = Math.hypot(nx, ny) || 1, w = lerp(w0, w1, i / n) / 2; nx /= l; ny /= l;
    Lf.push(x + nx * w, y + ny * w); Rt.push(x - nx * w, y - ny * w);
  }
  c.beginPath(); c.moveTo(Lf[0], Lf[1]);
  for (let i = 2; i < Lf.length; i += 2) c.lineTo(Lf[i], Lf[i + 1]);
  const [ex, ey] = pts[n]; c.arc(ex, ey, w1 / 2, Math.atan2(Lf[Lf.length - 1] - ey, Lf[Lf.length - 2] - ex), Math.atan2(Rt[Rt.length - 1] - ey, Rt[Rt.length - 2] - ex));
  for (let i = Rt.length - 2; i >= 0; i -= 2) c.lineTo(Rt[i], Rt[i + 1]);
  c.closePath();
  c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = 2.4; c.stroke(); c.fillStyle = fill; c.fill();
}
function rzaPuffs(c, x, y, t, k, dir, n, col) {   // dust kicked up behind running feet (k = how much)
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const ph = rzaFrac(t * 2.2 + i / n), r = 3 + ph * 9 * k;
    c.globalAlpha = (1 - ph) * 0.55 * k; c.beginPath(); c.arc(x - dir * (ph * 40 + i * 6), y - 2 - ph * 12 - (i % 2) * 4, r, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = 1;
}

// ---- The pen ---------------------------------------------------------------------------------------------------------
// drawZooPen(c, x, kind, open, ready, t, part): a sturdy wooden pen standing on the ground, centred on x (about 156 wide
// and 70 tall), seen a little from above (the back fence is higher up), its GATE at the right-hand end (two leaves, the
// animal charges out to the right). The PADLOCK hangs on the chain where the leaves meet: its middle is at
// (x + RZA_LOCK[0], GROUND + RZA_LOCK[1]) = (x + 60, GROUND - 40), about 14 x 18. Inside: straw, a water trough, hay.
// A hand-painted sign on a post in front: ROSIE THE RHINO / BIG BERTHA THE ELEPHANT.
//   kind 'rhino' | 'elephant'. open 0..1 = the gate swinging open (1 = wide open, the padlock lies broken on the ground).
//   ready = the padlock shines and pulses ("shoot me!"), and the animal (inside, its head over the fence) is wide awake.
//   Not ready and open 0 = the animal is resting inside: a sleepy head over the fence, Zzz now and then.
//   (With open > 0 the pen is empty: the game draws the animal itself, drawZooRhino / drawZooElephant.)
//   part (optional): 'back' = the back fence, the floor, the trough, the hay, the resting animal's body and the far gate
//   leaf; 'front' = the front fence, the sign, the resting animal's head, the near gate leaf, the chain and the padlock.
//   Draw 'back', then the animal, then 'front' and it looks like it's inside the pen; left out = both.
const RZA_PEN = { fl: -72, fr: 42, dx: 36, dy: -14, post: 54, rails: [12, 28, 46] };   // the front fence from fl to fr (from x), the depth (the back fence is dx right and dy up), post height, rail heights
const RZA_LOCK = [60, -40];   // the padlock's middle (from x, GROUND)
const RZA_WOOD = ['#86603c', '#5a3e24', '#a07a50'];   // fence: wood, its dark edge, the lit top
const RZA_GATE = ['#9a6236', '#5e3a1e', '#b8804c'];
function rzaRail(c, x0, y0, x1, y1, w, C) {   // a plank from (x0, y0) to (x1, y1), w thick (its dark edge, the wood, a lit top)
  c.lineCap = 'butt';
  c.strokeStyle = C[1]; c.lineWidth = w + 1.6; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  c.strokeStyle = C[0]; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  c.strokeStyle = C[2]; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y0 - w / 2 + 0.6); c.lineTo(x1, y1 - w / 2 + 0.6); c.stroke();
}
function rzaPost(c, x, y, h, w, C) {   // a post with a cut top
  fillRR(c, x - w / 2 - 0.8, y - h - 0.8, w + 1.6, h + 0.8, 1.2, C[1]);
  c.fillStyle = C[0]; c.fillRect(x - w / 2, y - h, w, h);
  c.fillStyle = C[2]; c.fillRect(x - w / 2, y - h, w, 1.6); c.fillRect(x - w / 2, y - h, 1.2, h);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x - w / 2, y - 4, w, 4);
}
function rzaPenBackArt(c) {   // (origin = the pen's middle on the ground)
  const P = RZA_PEN, bx0 = P.fl + P.dx, bx1 = P.fr + P.dx, by = P.dy;
  c.fillStyle = 'rgba(30,20,10,0.25)'; c.beginPath(); c.moveTo(P.fl - 6, 3); c.lineTo(P.fr + 6, 3); c.lineTo(bx1 + 8, by); c.lineTo(bx0 - 4, by); c.closePath(); c.fill();   // shadow
  c.fillStyle = '#b4965e'; c.beginPath(); c.moveTo(P.fl, 0); c.lineTo(P.fr, 0); c.lineTo(bx1, by); c.lineTo(bx0, by); c.closePath(); c.fill();   // the straw floor
  c.strokeStyle = '#d8bc6a'; c.lineWidth = 1; c.beginPath();
  for (let i = 0; i < 26; i++) { const u = hash(i * 3.1), v = hash(i * 7.7), sx = lerp(P.fl + 4, P.fr, u) + v * P.dx, sy = v * by + 1; c.moveTo(sx, sy); c.lineTo(sx + 5 + hash(i) * 4, sy - 1 + hash(i * 2) * 2); }
  c.stroke();
  for (let k = 0; k < 4; k++) rzaPost(c, bx0 + k * (bx1 - bx0) / 3, by, P.post, 5, RZA_WOOD);   // the back fence
  for (const h of P.rails) rzaRail(c, bx0, by - h, bx1, by - h, 4.4, RZA_WOOD);
  for (const h of P.rails) rzaRail(c, P.fl, -h, bx0, by - h, 4, RZA_WOOD);   // the left end
  rzaPost(c, P.fl + P.dx / 2, by / 2, P.post, 4.4, RZA_WOOD);
  // the water trough (a tin tub) along the back, hay piled in the corner
  fillRR(c, -54, -18, 38, 12, 3, '#5e666e'); fillRR(c, -53, -17, 36, 10, 3, '#8a949c');
  c.fillStyle = '#5a9ac8'; c.beginPath(); c.ellipse(-35, -16.5, 16, 2.6, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-44, -17.4, 8, 1);
  c.fillStyle = '#6e7880'; c.fillRect(-50, -11, 30, 1.4);
  c.fillStyle = '#c8a24a'; c.beginPath(); c.moveTo(4, -6); c.quadraticCurveTo(14, -30, 34, -24); c.quadraticCurveTo(52, -26, 58, -10); c.lineTo(56, -6); c.closePath(); c.fill();
  c.fillStyle = '#e2c46a'; c.beginPath(); c.moveTo(10, -8); c.quadraticCurveTo(18, -26, 34, -21); c.quadraticCurveTo(48, -22, 52, -10); c.closePath(); c.fill();
  c.strokeStyle = '#f2dc8a'; c.lineWidth = 1; c.beginPath(); for (let i = 0; i < 9; i++) { const sx = 12 + i * 5; c.moveTo(sx, -12 - hash(i) * 8); c.lineTo(sx + 4 - hash(i * 3) * 8, -22 - hash(i * 5) * 6); } c.stroke();
}
function rzaPenFrontArt(c) {
  const P = RZA_PEN;
  for (let k = 0; k < 4; k++) rzaPost(c, P.fl + k * (P.fr - P.fl) / 3, 0, P.post, 6, RZA_WOOD);
  for (const h of P.rails) rzaRail(c, P.fl, -h, P.fr, -h, 5, RZA_WOOD);
  c.fillStyle = '#5a3e24'; for (let k = 0; k < 4; k++) for (const h of P.rails) circle(c, P.fl + k * (P.fr - P.fl) / 3 + 1.2, -h, 0.9);   // nails
}
function rzaSignArt(c, kind) {   // the sign on its post (origin = the post's foot)
  const el = kind === 'elephant', name = el ? 'BIG BERTHA' : 'ROSIE', sub = el ? 'THE ELEPHANT' : 'THE RHINO';
  rzaPost(c, 0, 0, 72, 4.4, RZA_WOOD);
  c.save(); c.translate(0, -68); c.rotate(el ? 0.04 : -0.05);
  const hw = el ? 48 : 42;
  fillRR(c, -hw - 2, -14, hw * 2 + 4, 28, 3, '#3e2a18'); fillRR(c, -hw, -12, hw * 2, 24, 2, el ? '#f6e8c8' : '#fbe4e8');
  c.fillStyle = 'rgba(120,80,40,0.25)'; c.fillRect(-hw, -2, hw * 2, 1); c.fillRect(-hw, 6, hw * 2, 1);   // the planks
  text(c, name, el ? -2 : -2, -4, { size: el ? 10.5 : 13, color: el ? '#3a5aa8' : '#c83a6a' });
  text(c, sub, 0, 7, { size: 6, color: '#5a3a24' });
  c.fillStyle = el ? '#e8402e' : '#ff7ab0'; c.beginPath(); heartPath(c, hw - 6, -10, 6); c.fill();   // a painted heart
  c.fillStyle = '#5a3e24'; circle(c, -hw + 3, -9, 1); circle(c, hw - 3, 9, 1);
  c.restore();
}
function rzaLeaf(c, hx, hy, ux, uy, C) {   // one gate leaf from its hinge (hx, hy), its bottom edge going (ux, uy): stiles, three rails, a brace
  const h = 46;
  for (const r of [6, 22, 40]) rzaRail(c, hx, hy - r, hx + ux, hy + uy - r, 4, C);
  rzaRail(c, hx + ux * 0.08, hy + uy * 0.08 - 8, hx + ux * 0.92, hy + uy * 0.92 - 38, 2.8, C);   // the brace
  c.lineCap = 'butt';
  for (const [sx, sy] of [[hx, hy], [hx + ux, hy + uy]]) { c.strokeStyle = C[1]; c.lineWidth = 5; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx, sy - h); c.stroke(); c.strokeStyle = C[0]; c.lineWidth = 3.4; c.beginPath(); c.moveTo(sx, sy - 0.8); c.lineTo(sx, sy - h + 0.8); c.stroke(); }
}
function rzaLeafDir(open, back) {   // where a gate leaf's free end is (from its hinge): shut, it points along the end of the pen; open, out to the right
  const P = RZA_PEN, a = clamp(open, 0, 1) * 1.6, ex = P.dx / 2, ey = P.dy / 2, s = back ? -1 : 1;
  return [Math.cos(a) * ex * s + Math.sin(a) * 38, Math.cos(a) * ey * s];
}
function rzaLeafArt(c, open, back) { const [ux, uy] = rzaLeafDir(open, back); rzaLeaf(c, 0, 0, ux, uy, RZA_GATE); }
function rzaGateLeaf(c, x, y, open, back) {   // a gate leaf stamped (one picture per 1/24th of the way open)
  const q = Math.round(clamp(open, 0, 1) * 24);
  rzaStamp(c, 'gate' + (back ? 'B' : 'F') + q, x, y, 70, 64, 25, 54, rzaLeafArt, q / 24, back);
}
function rzaPadlock(c, x, y, ready, t) {   // the padlock, its middle at (x, y)
  c.strokeStyle = '#5a5e66'; c.lineWidth = 3.6; c.beginPath(); c.moveTo(x - 4.4, y - 3); c.lineTo(x - 4.4, y - 7); c.arc(x, y - 7, 4.4, Math.PI, 0); c.lineTo(x + 4.4, y - 3); c.stroke();
  c.strokeStyle = ready ? '#d8dee6' : '#9aa0a8'; c.lineWidth = 2; c.stroke();
  fillRR(c, x - 7.5, y - 4.5, 15, 13, 3, '#6a4a0e');
  fillRR(c, x - 6.5, y - 3.5, 13, 11, 2.4, ready ? '#f6c630' : '#b8963a');
  c.fillStyle = ready ? '#fff2a8' : '#d2b66a'; c.fillRect(x - 5, y - 2.5, 2, 8);
  circle(c, x, y + 0.8, 1.9, '#3a2a0a'); c.fillStyle = '#3a2a0a'; c.fillRect(x - 0.8, y + 0.8, 1.6, 4);
}
function rzaChain(c, x, y) {   // a chain wrapped round the two leaves' stiles where they meet, the padlock hanging off it
  c.strokeStyle = '#4a4e56'; c.lineWidth = 1.4; c.beginPath();
  for (const [lx, ly, a] of [[x - 7, y - 13, 0.5], [x - 3.6, y - 10.5, -0.3], [x + 3.6, y - 10.5, 0.3], [x + 7, y - 13, -0.5], [x - 6, y - 18, 1.2], [x + 6, y - 18, 1.9]]) c.ellipse(lx, ly, 2.4, 1.5, a, 0, Math.PI * 2);
  c.stroke();
}
// The resting (or wide awake) animal inside the pen: its body lying down behind the front fence (part 'back') and its head
// with its chin on the top rail, poking over the fence (part 'front'). Stamped: one body, a sleepy head and an awake head.
function rzaPenBodyArt(c, kind) {
  if (kind === 'elephant') {
    c.fillStyle = '#626878'; c.beginPath(); c.ellipse(-20, -42, 54, 38, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#9aa0b0'; c.beginPath(); c.ellipse(-20, -42, 52, 36, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#868c9c'; c.beginPath(); c.ellipse(-24, -20, 46, 16, 0, 0, Math.PI * 2); c.fill();
    rzaBlanket(c, -20, -74, 0.9);
    c.strokeStyle = '#626878'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-74, -40); c.quadraticCurveTo(-82, -30, -80, -18); c.stroke();   // the tail
    c.fillStyle = '#4a4e5a'; c.beginPath(); c.ellipse(-80, -16, 2, 4, 0, 0, Math.PI * 2); c.fill();
  } else {
    c.fillStyle = '#5e626a'; c.beginPath(); c.ellipse(-22, -30, 46, 26, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#8e939b'; c.beginPath(); c.ellipse(-22, -30, 44, 24, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#7a7f88'; c.beginPath(); c.ellipse(-26, -14, 38, 10, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#6e737c'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(4, -48); c.quadraticCurveTo(10, -36, 4, -22); c.moveTo(-46, -46); c.quadraticCurveTo(-52, -34, -46, -20); c.stroke();   // skin folds
    c.strokeStyle = '#5e626a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-64, -34); c.quadraticCurveTo(-72, -30, -72, -22); c.stroke();
    c.fillStyle = '#3e4048'; c.beginPath(); c.ellipse(-72, -20, 1.8, 3.4, 0, 0, Math.PI * 2); c.fill();
  }
}
function rzaPenHeadArt(c, kind, awake) {   // (origin = where the chin rests on the top rail)
  if (kind === 'elephant') {
    c.save(); c.translate(2, -18); c.rotate(0.12);
    rzaElephantHead(c, awake ? 1 : 0, 'drape');
    c.restore();
  } else {
    c.save(); c.translate(-14, -10); c.rotate(awake ? 0.12 : 0.28);
    rzaRhinoHead(c, awake ? 1 : 0);
    c.restore();
  }
}
const RZA_HEAD = { rhino: [20, -48], elephant: [-2, -48] };   // where the head rests on the top rail (from x, GROUND)
function drawZooPen(c, x, kind, open, ready, t, part) {
  const P = RZA_PEN, g = GROUND, el = kind === 'elephant', k = clamp(+open || 0, 0, 1), home = k <= 0.001;
  const back = part !== 'front', front = part !== 'back', [lx, ly] = RZA_LOCK;
  const rattle = ready && home ? Math.sin(t * 31) * Math.max(0, Math.sin(t * 1.7)) * 0.7 : 0;   // the animal nudging the gate: let me out!
  const hb = [x + P.fr + P.dx, g + P.dy], hf = [x + P.fr, g];   // the leaves' hinges (the far one, the near one)
  if (back) {
    rzaStamp(c, 'penB', x, g, 180, 86, 90, 82, rzaPenBackArt);
    if (home) {
      const br = ready ? 0 : Math.sin(t * 1.6) * 0.8;   // breathing
      rzaStamp(c, 'penBody' + kind, x, g + br, 150, 110, 92, 104, rzaPenBodyArt, kind);
    }
    rzaGateLeaf(c, hb[0] + rattle, hb[1], k, true);
  }
  if (!front) return;
  rzaStamp(c, 'penF', x, g, 130, 64, 76, 60, rzaPenFrontArt);
  rzaStamp(c, 'penSign' + kind, x - 58, g, 110, 92, 55, 88, rzaSignArt, kind);
  if (home) {   // the animal's head over the fence: asleep (breathing, Zzz) or wide awake (looking out, a little bounce)
    const [hx, hy] = RZA_HEAD[kind], bob = ready ? -Math.abs(Math.sin(t * 3.2)) * 1.6 : Math.sin(t * 1.6) * 0.8;
    rzaStamp(c, 'penHead' + kind + (ready ? 1 : 0), x + hx, g + hy + bob, 120, 140, 50, 100, rzaPenHeadArt, kind, !!ready);
    if (!ready) {   // Zzz, now and then
      const on = clamp((Math.sin(t * 0.8 + x) + 0.3) * 2, 0, 1);
      if (on > 0) for (let i = 0; i < 3; i++) {
        const q = rzaFrac(t * 0.45 + i / 3), zx = x + hx + (el ? 34 : 14) + q * 18 + Math.sin(q * 7) * 3, zy = g + hy - (el ? 74 : 48) - q * 30;
        c.globalAlpha = on * Math.sin(q * Math.PI) * 0.95;
        text(c, 'Z', zx, zy, { size: 6 + q * 7, color: '#eef4ff', stroke: '#2a3a5a', lw: 2.2 });
      }
      c.globalAlpha = 1;
    } else if (!el) {   // Rosie snorting little puffs
      const q = rzaFrac(t * 1.3);
      c.fillStyle = '#f2f2f2'; c.globalAlpha = (1 - q) * 0.6; circle(c, x + hx + 40 + q * 10, g + hy - 4 - q * 6, 2 + q * 3.5); circle(c, x + hx + 44 + q * 12, g + hy - 1 - q * 3, 1.5 + q * 3); c.globalAlpha = 1;
    }
  }
  rzaGateLeaf(c, hf[0] + rattle, hf[1], k, false);
  if (home) {   // the chain and the padlock where the leaves meet ("shoot me": it shines and pulses when ready)
    const px = x + lx + rattle, py = g + ly;
    rzaChain(c, px, py);
    if (ready) {
      const p = 0.5 + 0.5 * Math.sin(t * 5);
      c.save(); c.globalCompositeOperation = 'lighter';
      rzaGlow(c, px, py + 1, 22 + 6 * p, 22 + 6 * p, 0.35 + 0.3 * p, '255,214,80');
      const q = rzaFrac(t * 0.8);
      c.strokeStyle = '#ffe27a'; c.globalAlpha = 0.7 * (1 - q); c.lineWidth = 2; c.beginPath(); c.arc(px, py + 1, 10 + q * 22, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
      c.restore();
    }
    rzaPadlock(c, px, py, ready, t);
    if (ready) {   // a glint running across it
      const q = rzaFrac(t * 0.6);
      if (q < 0.3) { const s = Math.sin(q / 0.3 * Math.PI) * 6; c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(px + 4, py - 2 - s); c.lineTo(px + 5, py - 3); c.lineTo(px + 4 + s, py - 2); c.lineTo(px + 5, py - 1); c.lineTo(px + 4, py - 2 + s); c.lineTo(px + 3, py - 1); c.lineTo(px + 4 - s, py - 2); c.lineTo(px + 3, py - 3); c.closePath(); c.fill(); }
    }
  } else {   // shot off: the chain dangling from the near leaf, the broken padlock in the dirt
    const [ux, uy] = rzaLeafDir(Math.round(k * 24) / 24, false), ex = hf[0] + ux, ey = hf[1] + uy;
    c.strokeStyle = '#4a4e56'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 3; i++) c.ellipse(ex + Math.sin(t * 3 + i) * k * 0.6, ey - 36 + i * 3.6, 1.5, 2.2, 0, 0, Math.PI * 2); c.stroke();
    c.save(); c.translate(x + lx + 8, g - 4); c.rotate(1.3);
    fillRR(c, -6.5, -5.5, 13, 11, 2.4, '#8a6a1e'); c.fillStyle = '#c8a040'; c.fillRect(-5, -4, 2, 7);
    c.strokeStyle = '#7a7e86'; c.lineWidth = 2; c.beginPath(); c.moveTo(-4.4, -5.5); c.arc(0, -9, 4.4, Math.PI, Math.PI * 1.7); c.stroke();
    c.restore();
  }
}

// drawZooPenLight(c, x, ready, t): only the ready padlock's glow again, as strong as it is dark (G.night): call it after
// the dark of night is laid over the world (drawNight) so the padlock still shines at night. Nothing in the day.
function drawZooPenLight(c, x, ready, t) {
  const n = G.night || 0;
  if (!ready || n < 0.05) return;
  const px = x + RZA_LOCK[0], py = GROUND + RZA_LOCK[1], p = 0.5 + 0.5 * Math.sin(t * 5);
  c.save(); c.globalCompositeOperation = 'lighter';
  rzaGlow(c, px, py + 1, 26 + 6 * p, 26 + 6 * p, (0.3 + 0.25 * p) * n, '255,214,80');
  c.restore();
}

// ---- Rosie the rhino ---------------------------------------------------------------------------------------------------
// Her head (also used in the pen), facing right, origin = where it joins the neck. mood 0 asleep, 1 awake and happy,
// 2 charging (angry eyebrows, a gritted grin). Grey, chunky, a pink flower behind her ear, eyelashes.
function rzaRhinoHead(c, mood) {
  const skin = '#8e939b', edge = '#5e626a', shade = '#7a7f88', horn = '#efe4c4', hornE = '#a89a78';
  c.fillStyle = edge; c.beginPath(); c.ellipse(-2, -16, 5.4, 9.4, -0.5, 0, Math.PI * 2); c.fill();   // the ear (behind)
  c.fillStyle = skin; c.beginPath(); c.ellipse(-2, -16, 4, 8, -0.5, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#e8a6b0'; c.beginPath(); c.ellipse(-1.4, -16, 1.8, 5, -0.5, 0, Math.PI * 2); c.fill();
  const head = () => { c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(4, -16, 22, -11); c.quadraticCurveTo(34, -8, 40, 0); c.quadraticCurveTo(44, 8, 36, 12); c.quadraticCurveTo(22, 17, 6, 14); c.quadraticCurveTo(-6, 10, -6, -8); c.closePath(); };
  head(); c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = 2.6; c.stroke(); c.fillStyle = skin; c.fill();
  c.fillStyle = shade; c.beginPath(); c.moveTo(-4, 6); c.quadraticCurveTo(14, 16, 34, 10); c.quadraticCurveTo(22, 17, 6, 14); c.closePath(); c.fill();   // under the jaw
  c.fillStyle = 'rgba(255,150,170,0.35)'; c.beginPath(); c.ellipse(20, 6, 5, 3, 0, 0, Math.PI * 2); c.fill();   // a rosy cheek
  // the horns: the big one on her nose, a little one behind it
  c.beginPath(); c.moveTo(25, -9); c.quadraticCurveTo(33, -18, 38, -34); c.quadraticCurveTo(39, -20, 37, -4); c.closePath();
  c.strokeStyle = hornE; c.lineWidth = 2; c.stroke(); c.fillStyle = horn; c.fill();
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.moveTo(28, -10); c.quadraticCurveTo(33, -18, 36, -28); c.quadraticCurveTo(33, -16, 30, -9); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(14, -12); c.quadraticCurveTo(18, -16, 19, -22); c.quadraticCurveTo(22, -16, 22, -11); c.closePath(); c.strokeStyle = hornE; c.lineWidth = 1.6; c.stroke(); c.fillStyle = horn; c.fill();
  // the flower behind her ear
  c.fillStyle = '#ff7ab0'; for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; c.beginPath(); c.ellipse(-6 + Math.cos(a) * 3.2, -10 + Math.sin(a) * 3.2, 2.6, 1.8, a, 0, Math.PI * 2); c.fill(); }
  circle(c, -6, -10, 1.8, '#ffd23f');
  c.fillStyle = '#5ab04a'; c.beginPath(); c.ellipse(-10, -5, 3, 1.4, 0.6, 0, Math.PI * 2); c.fill();
  // the face
  c.fillStyle = edge; c.beginPath(); c.ellipse(38, 2, 1.6, 1.1, 0.4, 0, Math.PI * 2); c.fill();   // a nostril
  c.strokeStyle = edge; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath();
  if (mood === 2) { c.moveTo(24, 9); c.lineTo(36, 8); } else { c.moveTo(24, 8); c.quadraticCurveTo(30, 12, 36, 8); }   // the mouth
  c.stroke();
  if (mood === 2) { c.fillStyle = '#fbfaf2'; c.fillRect(27, 7.4, 7, 2); }   // gritted teeth
  if (mood === 0) {   // asleep: a closed eye with lashes
    c.strokeStyle = '#2a2a30'; c.lineWidth = 1.4; c.beginPath(); c.arc(14, -3, 3.4, 0.2, Math.PI - 0.2); c.stroke();
    c.lineWidth = 1; c.beginPath(); c.moveTo(11.4, -1); c.lineTo(10, 1); c.moveTo(14, 0.4); c.lineTo(14, 2.6); c.moveTo(16.6, -1); c.lineTo(18, 1); c.stroke();
  } else {
    circle(c, 14, -3, 3.6, '#ffffff'); circle(c, 15.4, -3, 2, '#2a2a30'); circle(c, 16, -3.8, 0.7, '#ffffff');
    c.strokeStyle = '#2a2a30'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(10.6, -5.6); c.lineTo(9, -7.4); c.moveTo(12.4, -6.6); c.lineTo(11.6, -8.8); c.stroke();   // lashes
    if (mood === 2) { c.fillStyle = edge; c.beginPath(); c.moveTo(9, -9.6); c.lineTo(19, -5.6); c.lineTo(19, -3.6); c.lineTo(9, -7.6); c.closePath(); c.fill(); }   // a determined brow
  }
  c.lineCap = 'butt';
}
// The body, the legs and the head together. x = her middle, y = the ground under her feet, dir 1 right / -1 left.
// About 136 long (tail at x - 62 * dir, horn tip at x + 74 * dir) and 75 tall.
const RZA_RHINO_LEGS = [[-28, 0.5, 15], [30, 0, 15], [-38, 0, 17], [20, 0.5, 17]];   // [hip x, phase (in half steps), width]: far back, far front, near back, near front
function drawZooRhino(c, x, y, dir, t, charging) {
  const ch = !!charging, sp = ch ? 11 : 6, p = t * sp, bob = -Math.abs(Math.sin(p)) * (ch ? 4 : 1.4), amp = ch ? 0.62 : 0.28;
  const skin = '#8e939b', far = '#767b84', edge = '#5e626a', shade = '#7a7f88';
  c.save(); c.translate(x, y); c.scale(dir < 0 ? -0.92 : 0.92, 0.92);
  if (ch) { rzaPuffs(c, -40, 0, t, 1, 1, 4, '#c8b48a'); rzaPuffs(c, 18, 0, t + 0.37, 0.7, 1, 3, '#c8b48a'); }
  c.translate(0, bob); c.rotate(ch ? 0.04 : 0);
  const leg = ([hx, ph, w], col) => {   // a stubby leg swinging from the hip, the foot lifting as it comes forward
    const a = Math.sin(p + ph * Math.PI) * amp, lift = Math.max(0, Math.cos(p + ph * Math.PI)) * (ch ? 7 : 2.5), len = 24;
    c.save(); c.translate(hx, -26); c.rotate(-a);
    fillRR(c, -w / 2 - 1.2, -2, w + 2.4, len + 2.4 - lift, 5, edge);
    fillRR(c, -w / 2, -2, w, len + 1 - lift, 4.5, col);
    c.fillStyle = '#e8e0c8'; for (const tx of [-w * 0.28, 0, w * 0.28]) { c.beginPath(); c.ellipse(tx, len - 1.4 - lift, 2, 1.4, 0, 0, Math.PI * 2); c.fill(); }   // toenails
    c.restore();
  };
  leg(RZA_RHINO_LEGS[0], far); leg(RZA_RHINO_LEGS[1], far);
  c.strokeStyle = edge; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-58, -46); c.quadraticCurveTo(-68, -44 + Math.sin(t * (ch ? 14 : 4)) * 4, -66, -32); c.stroke(); c.lineCap = 'butt';   // the tail, wagging
  c.fillStyle = '#3e4048'; c.beginPath(); c.ellipse(-66, -30, 2, 3.6, 0.2, 0, Math.PI * 2); c.fill();
  const body = () => { c.beginPath(); c.moveTo(-50, -58); c.quadraticCurveTo(-24, -68, 2, -66); c.quadraticCurveTo(24, -76, 38, -56); c.quadraticCurveTo(44, -36, 32, -22); c.quadraticCurveTo(0, -14, -40, -20); c.quadraticCurveTo(-66, -24, -63, -44); c.quadraticCurveTo(-60, -56, -50, -58); c.closePath(); };
  body(); c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = 2.8; c.stroke(); c.fillStyle = skin; c.fill();
  c.fillStyle = shade; c.beginPath(); c.moveTo(-58, -34); c.quadraticCurveTo(-30, -22, 0, -22); c.quadraticCurveTo(26, -22, 36, -32); c.quadraticCurveTo(32, -22, 0, -17); c.quadraticCurveTo(-40, -20, -58, -34); c.closePath(); c.fill();   // the belly's shadow
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.ellipse(-12, -58, 30, 4, -0.04, 0, Math.PI * 2); c.fill();   // light on her back
  c.strokeStyle = shade; c.lineWidth = 1.6; c.beginPath(); c.moveTo(14, -62); c.quadraticCurveTo(20, -46, 14, -28); c.moveTo(-36, -60); c.quadraticCurveTo(-42, -46, -36, -26); c.stroke();   // the folds of her armour
  c.strokeStyle = 'rgba(94,98,106,0.5)'; c.lineWidth = 1; c.beginPath(); for (const [bx, by] of [[-24, -48], [-8, -42], [-18, -34], [2, -52], [24, -44]]) { c.moveTo(bx - 2, by); c.arc(bx, by, 2, Math.PI, Math.PI * 2); } c.stroke();   // bumpy skin
  leg(RZA_RHINO_LEGS[2], skin); leg(RZA_RHINO_LEGS[3], skin);
  c.save(); c.translate(32, -46 + (ch ? 3 : Math.sin(p * 2) * 0.8)); c.rotate(ch ? 0.32 : 0.1);   // the head (lowered, horn first, when she charges)
  rzaRhinoHead(c, ch ? 2 : 1);
  c.restore();
  if (ch) { c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); for (const [sy, l] of [[-52, 22], [-38, 30], [-24, 18]]) { const o = rzaFrac(t * 3 + sy * 0.1) * 10; c.moveTo(-70 - o, sy); c.lineTo(-70 - o - l, sy); } c.stroke(); c.lineCap = 'butt'; }   // speed lines
  c.restore();
}

// ---- Big Bertha the elephant ---------------------------------------------------------------------------------------------
// Her circus blanket (red with gold diamonds and a fringe) draped over her back: x, y = the middle of its top, s = size.
function rzaBlanket(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.beginPath(); c.moveTo(-34, -6); c.quadraticCurveTo(0, -14, 34, -6); c.lineTo(30, 30); c.quadraticCurveTo(0, 36, -30, 30); c.closePath();
  c.strokeStyle = '#7a1a22'; c.lineWidth = 2; c.stroke(); c.fillStyle = '#c8303a'; c.fill();
  c.fillStyle = '#f2c230'; c.fillRect(-30, 24, 60, 3);   // the gold band, the diamonds, the fringe
  c.beginPath(); for (const dx of [-18, 0, 18]) { c.moveTo(dx, 0); c.lineTo(dx + 6, 9); c.lineTo(dx, 18); c.lineTo(dx - 6, 9); c.closePath(); } c.fill();
  c.fillStyle = '#ffe9a0'; c.beginPath(); for (const dx of [-18, 0, 18]) { c.moveTo(dx, 5); c.lineTo(dx + 2.5, 9); c.lineTo(dx, 13); c.lineTo(dx - 2.5, 9); c.closePath(); } c.fill();
  c.fillStyle = '#f2c230'; for (let i = -28; i <= 28; i += 4) c.fillRect(i, 30 + Math.abs(i) * 0.03, 2, 5);
  c.restore();
}
// Her head (also used in the pen), facing right, origin = where it joins the neck. mood 0 asleep, 1 awake, 2 charging
// (trunk up, TRUMPETING, ears out). trunk = 'drape' in the pen (hanging down over the fence). A little red hat with a tassel.
function rzaElephantHead(c, mood, trunk, t = 0) {
  const skin = '#9aa0b0', edge = '#626878', shade = '#868c9c', ear = '#e8a8b8';
  const flap = mood === 2 ? Math.sin(t * 16) * 0.12 + 0.2 : 0;
  c.save(); c.translate(-2, -8); c.rotate(-flap); c.scale(1 + flap, 1);   // the big ear (behind the head)
  c.beginPath(); c.moveTo(4, -26); c.quadraticCurveTo(-26, -30, -22, 0); c.quadraticCurveTo(-20, 26, 6, 22); c.closePath();
  c.strokeStyle = edge; c.lineWidth = 2.4; c.stroke(); c.fillStyle = shade; c.fill();
  c.fillStyle = ear; c.beginPath(); c.moveTo(2, -20); c.quadraticCurveTo(-18, -22, -16, 0); c.quadraticCurveTo(-14, 18, 4, 16); c.closePath(); c.fill();
  c.restore();
  // the trunk: hanging and curling up at the tip (calm), raised high and open (trumpeting), or draped over the fence
  let pts;
  if (mood === 2) pts = rzaQuad(30, 2, 54, -6, 50, -44, 10);
  else if (trunk === 'drape') pts = rzaQuad(30, 4, 46, 10, 44, 40, 10);
  else pts = rzaQuad(30, 4, 46, 26, 50, 42, 10);
  if (trunk !== 'drape' && mood !== 2) pts.push([54, 42], [57, 39]);   // a little curl
  rzaTube(c, pts, 14, 7, skin, edge);
  c.strokeStyle = shade; c.lineWidth = 1; c.beginPath();   // its wrinkles
  for (let i = 2; i < 9; i += 2) { const [ax, ay] = pts[i - 1], [bx, by] = pts[i + 1], [mx, my] = pts[i], nx = ay - by, ny = bx - ax, l = Math.hypot(nx, ny) || 1, w = lerp(14, 7, i / 10) * 0.42; c.moveTo(mx + nx / l * w, my + ny / l * w); c.lineTo(mx - nx / l * w, my - ny / l * w); }
  c.stroke();
  if (mood === 2) { const [ex, ey] = pts[pts.length - 1]; c.fillStyle = '#e8a8b8'; c.beginPath(); c.ellipse(ex, ey - 1, 4, 2.2, 0.3, 0, Math.PI * 2); c.fill(); }   // the open end, trumpeting
  // the head
  c.beginPath(); c.arc(14, -12, 24, Math.PI * 0.62, Math.PI * 2.2); c.quadraticCurveTo(38, 4, 30, 10); c.quadraticCurveTo(16, 16, 4, 8); c.closePath();
  c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = 2.6; c.stroke(); c.fillStyle = skin; c.fill();
  c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.ellipse(10, -28, 12, 5, -0.2, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,150,170,0.3)'; c.beginPath(); c.ellipse(22, -2, 5, 3, 0, 0, Math.PI * 2); c.fill();   // a rosy cheek
  c.beginPath(); c.moveTo(28, 6); c.quadraticCurveTo(36, 10, 40, 6); c.quadraticCurveTo(37, 11, 30, 10); c.closePath(); c.strokeStyle = '#b8ac8a'; c.lineWidth = 1.4; c.stroke(); c.fillStyle = '#f4ecd6'; c.fill();   // a little tusk
  c.strokeStyle = edge; c.lineWidth = 1.4; c.lineCap = 'round'; c.beginPath();
  if (mood === 2) { c.moveTo(20, 8); c.quadraticCurveTo(25, 14, 30, 9); } else { c.moveTo(19, 7); c.quadraticCurveTo(24, 11, 28, 8); }   // the mouth (wide open when she trumpets)
  c.stroke();
  if (mood === 2) { c.fillStyle = '#7a2a3a'; c.beginPath(); c.moveTo(20, 8); c.quadraticCurveTo(25, 15, 30, 9); c.closePath(); c.fill(); }
  if (mood === 0) {
    c.strokeStyle = '#2a2a30'; c.lineWidth = 1.4; c.beginPath(); c.arc(22, -14, 3.6, 0.2, Math.PI - 0.2); c.stroke();
    c.lineWidth = 1; c.beginPath(); c.moveTo(19.4, -12); c.lineTo(18, -10); c.moveTo(22, -10.6); c.lineTo(22, -8.4); c.moveTo(24.6, -12); c.lineTo(26, -10); c.stroke();
  } else {
    circle(c, 22, -14, 3.8, '#ffffff'); circle(c, 23.4, -14, 2.1, '#2a2a30'); circle(c, 24, -14.8, 0.7, '#ffffff');
    c.strokeStyle = '#2a2a30'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(18.6, -16.6); c.lineTo(17, -18.4); c.moveTo(20.4, -17.6); c.lineTo(19.6, -19.8); c.stroke();
    if (mood === 2) { c.fillStyle = edge; c.beginPath(); c.moveTo(16, -21); c.lineTo(28, -16.4); c.lineTo(28, -14.4); c.lineTo(16, -19); c.closePath(); c.fill(); }   // a determined brow
  }
  c.lineCap = 'butt';
  // the little red hat (a pillbox with a gold band and a tassel), at a jaunty angle
  c.save(); c.translate(10, -35); c.rotate(-0.25);
  c.fillStyle = '#7a1a22'; c.beginPath(); c.ellipse(0, 0, 10, 3, 0, 0, Math.PI * 2); c.fill();
  fillRR(c, -8, -10, 16, 10, 2, '#c8303a'); c.fillStyle = '#f2c230'; c.fillRect(-8, -3, 16, 2.4);
  c.fillStyle = '#e8b830'; c.beginPath(); c.ellipse(0, -10, 8, 2.4, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#2a2030'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -11); c.quadraticCurveTo(7, -12, 9, -4); c.stroke();
  c.fillStyle = '#f2c230'; c.fillRect(8, -5, 2.4, 5);
  c.restore();
}
// The body, the legs and the head together. x = her middle, y = the ground under her feet, dir 1 right / -1 left.
// About 164 long (tail at x - 82 * dir, trunk tip at x + 84 * dir) and 122 tall (the hat).
const RZA_ELE_LEGS = [[-36, 0.5, 18], [26, 0, 18], [-50, 0, 21], [12, 0.5, 21]];   // [hip x, phase (in half steps), width]: far back, far front, near back, near front
function drawZooElephant(c, x, y, dir, t, charging) {
  const ch = !!charging, sp = ch ? 9 : 4.6, p = t * sp, bob = -Math.abs(Math.sin(p)) * (ch ? 4.5 : 1.6), amp = ch ? 0.5 : 0.22;
  const skin = '#9aa0b0', far = '#828898', edge = '#626878', shade = '#868c9c';
  c.save(); c.translate(x, y); c.scale(dir < 0 ? -0.9 : 0.9, 0.9);
  if (ch) { rzaPuffs(c, -54, 0, t, 1.2, 1, 5, '#c8b48a'); rzaPuffs(c, 8, 0, t + 0.41, 0.8, 1, 3, '#c8b48a'); }
  c.translate(0, bob);
  const leg = ([hx, ph, w], col) => {   // a thick round leg, stomping
    const a = Math.sin(p + ph * Math.PI) * amp, lift = Math.max(0, Math.cos(p + ph * Math.PI)) * (ch ? 8 : 2.5), len = 40;
    c.save(); c.translate(hx, -40); c.rotate(-a);
    fillRR(c, -w / 2 - 1.2, -4, w + 2.4, len + 5.2 - lift, 6, edge);
    fillRR(c, -w / 2, -4, w, len + 4 - lift, 5.5, col);
    c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(-w / 2 + 2, len * 0.45 - lift, w - 4, 1.4); c.fillRect(-w / 2 + 3, len * 0.6 - lift, w - 6, 1.2);   // wrinkles
    c.fillStyle = '#f2ead6'; for (const tx of [-w * 0.3, 0, w * 0.3]) { c.beginPath(); c.ellipse(tx, len - 1.4 - lift, 2.6, 1.7, 0, 0, Math.PI * 2); c.fill(); }   // toenails
    c.restore();
  };
  leg(RZA_ELE_LEGS[0], far); leg(RZA_ELE_LEGS[1], far);
  c.strokeStyle = edge; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-78, -78); c.quadraticCurveTo(-88, -70 + Math.sin(t * (ch ? 12 : 3)) * 4, -86, -54); c.stroke(); c.lineCap = 'butt';   // the tail
  c.fillStyle = '#4a4e5a'; c.beginPath(); c.ellipse(-86, -52, 2.4, 4.4, 0.2, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(-70, -94); c.quadraticCurveTo(-40, -118, 2, -112); c.quadraticCurveTo(34, -108, 42, -86); c.quadraticCurveTo(48, -60, 36, -40); c.quadraticCurveTo(0, -30, -50, -36); c.quadraticCurveTo(-80, -42, -80, -66); c.quadraticCurveTo(-80, -86, -70, -94); c.closePath();
  c.lineJoin = 'round'; c.strokeStyle = edge; c.lineWidth = 2.8; c.stroke(); c.fillStyle = skin; c.fill();
  c.fillStyle = shade; c.beginPath(); c.moveTo(-78, -56); c.quadraticCurveTo(-40, -40, 0, -40); c.quadraticCurveTo(30, -40, 42, -54); c.quadraticCurveTo(40, -40, 36, -40); c.quadraticCurveTo(0, -30, -50, -36); c.quadraticCurveTo(-76, -42, -78, -56); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.ellipse(-24, -110, 30, 4, -0.08, 0, Math.PI * 2); c.fill();
  rzaBlanket(c, -20, -106, 1.1);
  leg(RZA_ELE_LEGS[2], skin); leg(RZA_ELE_LEGS[3], skin);
  c.save(); c.translate(38, -82 + (ch ? -2 : Math.sin(p * 2) * 0.8)); c.rotate(ch ? -0.08 : 0.05);
  rzaElephantHead(c, ch ? 2 : 1, null, t);
  c.restore();
  if (ch) {   // TRUMPETING: sound lines coming out of her raised trunk
    const ex = 38 + 50 - 3, ey = -82 - 44 - 8 - 4;
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < 3; i++) { const q = rzaFrac(t * 2.5 + i / 3), r = 6 + q * 18, a0 = -1.9, a1 = -0.5; c.moveTo(ex + Math.cos(a0) * r, ey + Math.sin(a0) * r); c.arc(ex, ey, r, a0, a1); }
    c.stroke(); c.lineCap = 'butt';
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); for (const [sy, l] of [[-100, 26], [-76, 34], [-52, 22]]) { const o = rzaFrac(t * 3 + sy * 0.1) * 10; c.moveTo(-92 - o, sy); c.lineTo(-92 - o - l, sy); } c.stroke(); c.lineCap = 'butt';   // speed lines
  }
  c.restore();
}

// ---- FLORIDA SWAMP (v0.34): the lightning rod, the lightning bolt and the hurricane's rain (for js/storm.js) ------------
//   drawLightningRod(c, x, lv, glow, t)   a lightning rod standing on the ground at x (a trap spot, 40 wide; 50 at level 2):
//        a steel lattice mast on a concrete block with sandbags round it, guy cables, a copper down-cable, a little yellow
//        warning sign, and the COPPER TIP at (x, GROUND - FLA_ROD_TIP[lv - 1]): 150 at level 1, 175 at level 2 (level 2:
//        a copper coil, a crown of copper spikes and a red light blinking on top). A faint blue glow flickers on the tip
//        all the time (it's charged). glow 0..1 = it was just struck: blue-white sparks crackle up and down it and out
//        into the water round its foot, and the tip blazes (fading with glow).
//   drawLightningBolt(c, x0, y0, x1, y1, t, seed, k)   a jagged lightning bolt from (x0, y0) up in the sky down to (x1, y1),
//        with two to four branches, a white core and a blue glow, and a flash where it lands. The same seed (and the same
//        ends) = the same shape. k (optional, 0..1, default 1) = how much of it is left (pass bolt.t / bolt.max to fade).
//   drawStormRain(c, camX, t, power)   heavy rain slanting in on the wind (blowing to the right, like the keep's flag) over the whole view (world coordinates: G.camX to
//        G.camX + VW, VY0 to VY1), sheets of rain sweeping across, and splashes on the ground (rings out on the swamp water,
//        L.swamp, and in the water under the fort's bulkhead). power 0..1 = how hard it rains.
// The rod is drawn once per level into a little picture (flaStamp); the rest is lines and a few soft lights.
const FLA_ROD_TIP = [150, 175];   // how high the copper tip is above the ground (level 1, level 2): js/storm.js STORM.tip
const FLA_ROD_MAST = [112, 127];  // how high the steel mast goes (the insulators and the copper parts are on top of it)
const FLA_FACE = [6, 40];         // (the Florida Swamp's wooden bulkhead under the fort, js/swamp.js: no splashes on it)
const FLA_SPR = {}, FLA_GL = {}, FLA_BOLTS = new Map();
let FLA_GLC = null;
const flaWrap = (v, span) => ((v % span) + span) % span;
function flaStamp(c, key, x, y, w, h, ox, oy, draw, a) {   // drawn once at twice the size, then stamped (like bsStamp)
  let cv = FLA_SPR[key];
  if (!cv) {
    cv = FLA_SPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, x, y, a);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
function flaGlow(c, x, y, rx, ry, a, rgb) {   // a soft light in any colour (one cached radial gradient per colour, scaled)
  if (FLA_GLC !== c) { FLA_GLC = c; for (const k in FLA_GL) delete FLA_GL[k]; }
  let gr = FLA_GL[rgb];
  if (!gr) { gr = FLA_GL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.35, `rgba(${rgb},0.4)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
// A jagged line from (x0, y0) to (x1, y1): the middle of every piece pushed sideways, depth times over (rough = how far).
function flaJag(r, x0, y0, x1, y1, depth, rough) {
  let pts = [x0, y0, x1, y1], amp = Math.hypot(x1 - x0, y1 - y0) * rough;
  for (let d = 0; d < depth; d++) {
    const q = [pts[0], pts[1]];
    for (let i = 0; i < pts.length - 2; i += 2) {
      const ax = pts[i], ay = pts[i + 1], bx = pts[i + 2], by = pts[i + 3], dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, o = (r() - 0.5) * amp;
      q.push((ax + bx) / 2 - dy / L * o, (ay + by) / 2 + dx / L * o, bx, by);
    }
    pts = q; amp *= 0.52;
  }
  return pts;
}
const flaLine = (c, p) => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); };

// ---- The lightning rod ----
function flaSandbag(c, x, y, w, h, tilt) {   // one sandbag lying on its side, its middle at (x, y)
  c.save(); c.translate(x, y); c.rotate(tilt || 0);
  fillRR(c, -w / 2, -h / 2, w, h, h * 0.45, '#8e8058'); fillRR(c, -w / 2 + 0.8, -h / 2 + 0.6, w - 1.6, h - 2, h * 0.4, '#b8a87a');
  c.fillStyle = 'rgba(255,250,220,0.25)'; c.fillRect(-w / 2 + 3, -h / 2 + 1.4, w - 8, 1.4);   // (the light on top)
  c.strokeStyle = '#7a6c48'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(w / 2 - 4, -h / 2 + 1); c.lineTo(w / 2 - 4, h / 2 - 1); c.moveTo(-w / 4, -h / 2 + 2); c.lineTo(-w / 4 + 1, h / 2 - 2); c.stroke();   // the tied end, a seam
  c.restore();
}
function flaRodArt(c, x, y, lv) {   // (origin = the rod's foot on the ground; everything up from there)
  const g = GROUND, big = lv >= 2, tip = FLA_ROD_TIP[big ? 1 : 0], mt = g - FLA_ROD_MAST[big ? 1 : 0], bw = big ? 19 : 16, bh = big ? 20 : 17;
  const steel = '#9aa2aa', steelDk = '#5e666e', cu = '#d4813e', cuLt = '#f6b77a', cuDk = '#8e4e22';
  c.strokeStyle = '#3a3e44'; c.lineWidth = 0.8; c.beginPath();   // the guy cables, out to anchors in the ground
  for (const s of [-1, 1]) { c.moveTo(x + s * 2, g - (big ? 98 : 86)); c.lineTo(x + s * (big ? 34 : 30), g - 3); c.moveTo(x + s * 3, g - 50); c.lineTo(x + s * (big ? 34 : 30), g - 3); }
  c.stroke();
  for (const s of [-1, 1]) { fillRR(c, x + s * (big ? 34 : 30) - 3, g - 5, 6, 5, 1, '#6e7076'); c.fillStyle = '#c8cad0'; c.fillRect(x + s * (big ? 21 : 19) - 1, g - 26 - (big ? 1 : 0), 2, 5); }   // anchors, turnbuckles
  // the mast: a steel lattice, narrower at the top
  const lx0 = x - 6.5, lx1 = x - 2.4, rx0 = x + 6.5, rx1 = x + 2.4, y0 = g - bh, at = u => g - bh + (mt - g + bh) * u;
  c.strokeStyle = steelDk; c.lineWidth = 2.6; c.beginPath(); c.moveTo(lx0, y0); c.lineTo(lx1, mt); c.moveTo(rx0, y0); c.lineTo(rx1, mt); c.stroke();
  c.strokeStyle = steel; c.lineWidth = 1.6; c.stroke();
  c.strokeStyle = steelDk; c.lineWidth = 0.9; c.beginPath();   // the zig-zag braces
  const n = big ? 11 : 9;
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, ya = at(u0), yb = at(u1), la = lerp(lx0, lx1, u0), ra = lerp(rx0, rx1, u0), lb = lerp(lx0, lx1, u1), rb = lerp(rx0, rx1, u1);
    if (i % 2) { c.moveTo(la, ya); c.lineTo(rb, yb); } else { c.moveTo(ra, ya); c.lineTo(lb, yb); }
    c.moveTo(lb, yb); c.lineTo(rb, yb);
  }
  c.stroke();
  // the concrete block, and sandbags piled round it
  fillRR(c, x - bw, g - bh, bw * 2, bh + 2, 2, '#8c8c86'); c.fillStyle = '#a8a8a0'; c.fillRect(x - bw, g - bh, bw * 2, 3); c.fillStyle = '#74746e'; c.fillRect(x + bw - 4, g - bh + 3, 4, bh - 1);
  c.fillStyle = '#5a5a56'; circle(c, x - bw + 4, g - bh + 7, 1.2); circle(c, x + bw - 7, g - bh + 7, 1.2);   // bolts
  for (const [dx, dy, w, h, a] of [[-bw - 5, -4.5, 17, 9, 0], [bw + 5, -4.5, 17, 9, 0], [-bw - 3, -12.5, 15, 8, -0.12], [bw + 3, -12.5, 15, 8, 0.12]]) flaSandbag(c, x + dx, g + dy, w, h, a);
  // the warning sign on the mast: a yellow triangle with a lightning flash on it
  const sy = g - 50;
  poly(c, [x, sy - 12, x + 11, sy + 7, x - 11, sy + 7], '#2a2a2a'); poly(c, [x, sy - 9.4, x + 8.6, sy + 5.4, x - 8.6, sy + 5.4], '#ffd23f');
  poly(c, [x + 1.4, sy - 5.6, x - 2.8, sy + 0.8, x - 0.2, sy + 0.8, x - 1.6, sy + 4.6, x + 3, sy - 1.6, x + 0.4, sy - 1.6], '#1a1a1a');
  // insulators at the top of the mast (white ribbed discs), then the copper parts
  const iy = mt;
  c.fillStyle = '#d8dce0'; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x, iy - 2 - k * 3.4, 4.2, 1.6, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = '#9aa0a8'; c.fillRect(x - 1.2, iy - 11, 2.4, 11);
  c.fillStyle = '#d8dce0'; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(x, iy - 2 - k * 3.4, 4.2, 1.4, 0, 0, Math.PI); c.fill(); }
  if (!big) {   // level 1: a copper rod with a ball and a sharp point
    const ty = g - tip;
    c.fillStyle = cu; c.fillRect(x - 1.4, ty + 8, 2.8, iy - 10 - ty - 8); c.fillStyle = cuLt; c.fillRect(x - 1.4, ty + 8, 1, iy - 10 - ty - 8);
    circle(c, x, ty + 10, 3.6, cuDk); circle(c, x, ty + 10, 3, cu); circle(c, x - 1, ty + 9, 1.1, cuLt);
    poly(c, [x - 1.6, ty + 8, x, ty, x + 1.6, ty + 8], cu); poly(c, [x - 1.6, ty + 8, x, ty, x - 0.2, ty + 8], cuLt);
  } else {   // level 2: a copper coil, then a crown of copper spikes round a tall middle one
    const ty = g - tip, cy = iy - 18;
    c.fillStyle = cu; c.fillRect(x - 1.6, cy - 8, 3.2, 10);
    for (let k = 0; k < 4; k++) {   // the coil: copper rings
      const ry = cy + 2 - k * 3.2, rw = 13 - k * 1.2;
      c.fillStyle = cuDk; c.beginPath(); c.ellipse(x, ry + 0.8, rw, 2.6, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = cu; c.beginPath(); c.ellipse(x, ry, rw, 2.4, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = cuLt; c.beginPath(); c.ellipse(x - rw * 0.35, ry - 0.8, rw * 0.4, 0.8, 0, 0, Math.PI * 2); c.fill();
    }
    const by = cy - 12;   // the crown's ring and its spikes
    fillRR(c, x - 9, by - 2, 18, 4, 2, cuDk); fillRR(c, x - 9, by - 2.4, 18, 3, 1.5, cu);
    for (const [dx, h, lean] of [[-8, 9, -0.35], [-4, 12, -0.15], [4, 12, 0.15], [8, 9, 0.35]]) {
      const ex = x + dx + Math.sin(lean) * h, ey = by - Math.cos(lean) * h;
      poly(c, [x + dx - 1.2, by, ex, ey, x + dx + 1.2, by], cu); poly(c, [x + dx - 1.2, by, ex, ey, x + dx - 0.2, by], cuLt);
    }
    c.fillStyle = cu; c.fillRect(x - 1.5, ty + 7, 3, by - ty - 7); c.fillStyle = cuLt; c.fillRect(x - 1.5, ty + 7, 1, by - ty - 7);
    poly(c, [x - 1.8, ty + 8, x, ty, x + 1.8, ty + 8], cu); poly(c, [x - 1.8, ty + 8, x, ty, x - 0.2, ty + 8], cuLt);
    fillRR(c, x + 9, by - 1, 5, 5, 1.5, '#3a3a3a');   // the red light's housing
  }
  c.strokeStyle = cuDk; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();   // the copper down-cable to the ground, clipped to the mast
  c.moveTo(x + 2, iy - 2); c.quadraticCurveTo(x + 6, iy + 6, rx1 + 1.6, iy + 12); c.lineTo(rx0 + 1.6, y0 - 2); c.quadraticCurveTo(rx0 + 3, g - 6, x + bw + 1, g - 2);
  c.stroke(); c.strokeStyle = cu; c.lineWidth = 1; c.stroke(); c.lineCap = 'butt';
  c.fillStyle = '#4a4a4a'; for (let k = 1; k < 6; k++) { const u = k / 6, yy = lerp(iy + 12, y0 - 2, u); c.fillRect(lerp(rx1, rx0, u) - 0.5, yy - 1, 3.6, 2); }
}
function drawLightningRod(c, x, lv, glow, t) {
  const big = lv >= 2, tip = FLA_ROD_TIP[big ? 1 : 0], g = GROUND, ty = g - tip;
  flaStamp(c, big ? 'rod2' : 'rod1', x, g, 80, tip + 14, 40, tip + 8, flaRodArt, big ? 2 : 1);
  if (big) {   // the red light on top blinks
    const on = faFrac(t * 0.8 + x * 0.001) < 0.25;
    const ly = g - FLA_ROD_MAST[1] - 30 + 1.5;
    circle(c, x + 11.5, ly, 1.8, on ? '#ff4a3a' : '#7a2a24');
    if (on) { c.save(); c.globalCompositeOperation = 'lighter'; flaGlow(c, x + 11.5, ly, 10, 10, 0.55, '255,70,50'); c.restore(); }
  }
  c.save(); c.globalCompositeOperation = 'lighter';
  const idle = 0.18 + 0.12 * Math.sin(t * 9 + x) + 0.1 * hash(Math.floor(t * 14) + x);   // St. Elmo's fire: it's charged
  flaGlow(c, x, ty + 2, 9, 9, idle, '140,190,255');
  const k = clamp(+glow || 0, 0, 1);
  if (k > 0.01) {
    const mt = g - FLA_ROD_MAST[big ? 1 : 0];
    flaGlow(c, x, ty + 2, 30 + 40 * k, 30 + 40 * k, 0.9 * k, '170,210,255');   // the tip blazes
    flaGlow(c, x, (ty + g) / 2, 26 + 14 * k, tip * 0.6, 0.35 * k, '120,170,255');   // the whole mast glows
    flaGlow(c, x, g - 2, 70 + 50 * k, 12, 0.55 * k, '150,200,255');   // the strike spreading into the water round its foot
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.strokeStyle = `rgba(150,200,255,${0.5 * k})`; c.lineWidth = 6; c.beginPath(); c.moveTo(x, ty); c.lineTo(x, mt); c.lineTo(x + 6.5, g - 18); c.stroke();
    c.strokeStyle = `rgba(235,245,255,${k})`; c.lineWidth = 1.6; c.stroke();
    // sparks crackling: new ones 30 times a second, more when it's freshly struck
    const fr = Math.floor(t * 30), na = Math.ceil(k * 7), r = seeded(fr * 131 + Math.round(x));
    c.beginPath();
    for (let i = 0; i < na; i++) {   // up and down the mast
      const sy = lerp(ty + 6, g - 18, r()), s = r() < 0.5 ? -1 : 1, len = 10 + r() * 24 * k;
      flaLine(c, flaJag(r, x + s * 3, sy, x + s * (3 + len), sy + (r() - 0.3) * 22, 3, 0.35));
    }
    for (let i = 0; i < na + 2; i++) {   // out into the water round its foot
      const s = r() < 0.5 ? -1 : 1, len = 24 + r() * 90 * k;
      flaLine(c, flaJag(r, x + s * 14, g - 2, x + s * (14 + len), g - 4 + r() * 9, 3, 0.25));
    }
    c.strokeStyle = `rgba(140,190,255,${0.55 * k})`; c.lineWidth = 3.4; c.stroke();
    c.strokeStyle = `rgba(240,248,255,${0.95 * k})`; c.lineWidth = 1.1; c.stroke();
    c.fillStyle = `rgba(255,255,255,${k})`; c.beginPath(); c.arc(x, ty + 1, 2.4 + 3 * k, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

// ---- The lightning bolt ----
function flaBolt(x0, y0, x1, y1, seed) {   // its shape (kept for as long as the same bolt shows)
  const key = `${seed | 0}|${Math.round(x0)}|${Math.round(y0)}|${Math.round(x1)}|${Math.round(y1)}`;
  let B = FLA_BOLTS.get(key);
  if (B) return B;
  if (FLA_BOLTS.size > 12) FLA_BOLTS.clear();
  const r = seeded((seed | 0) * 7919 + 1013), len = Math.hypot(x1 - x0, y1 - y0), main = flaJag(r, x0, y0, x1, y1, 7, 0.16), branches = [], twigs = [];
  const nb = 2 + Math.floor(r() * 3), np = main.length / 2;
  for (let i = 0; i < nb; i++) {
    const j = Math.floor((0.12 + r() * 0.55) * (np - 1)) * 2, bx = main[j], by = main[j + 1], side = (i % 2 ? 1 : -1) * (r() < 0.8 ? 1 : -1);
    const ang = Math.atan2(y1 - y0, x1 - x0) + side * (0.4 + r() * 0.55), bl = len * (0.12 + r() * 0.2);
    const b = flaJag(r, bx, by, bx + Math.cos(ang) * bl, by + Math.sin(ang) * bl, 5, 0.26);
    branches.push(b);
    const m = Math.floor((0.3 + r() * 0.4) * (b.length / 2 - 1)) * 2, a2 = ang + (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.4), tl = bl * (0.3 + r() * 0.3);   // a twig off it
    twigs.push(flaJag(r, b[m], b[m + 1], b[m] + Math.cos(a2) * tl, b[m + 1] + Math.sin(a2) * tl, 3, 0.3));
  }
  B = { main, branches, twigs }; FLA_BOLTS.set(key, B);
  return B;
}
function drawLightningBolt(c, x0, y0, x1, y1, t, seed, k = 1) {
  const B = flaBolt(x0, y0, x1, y1, seed), fl = hash(Math.floor(t * 30) + (seed | 0) * 0.37);
  const a = clamp(k, 0, 1) * (fl < 0.16 ? 0.5 : 0.86 + 0.14 * fl);   // it flickers
  if (a <= 0.01) return;
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineJoin = 'round'; c.lineCap = 'round';
  c.beginPath(); flaLine(c, B.main);   // the glow round the main bolt
  c.strokeStyle = '#5a8cff'; c.globalAlpha = 0.14 * a; c.lineWidth = 22; c.stroke();
  c.strokeStyle = '#8ab4ff'; c.globalAlpha = 0.3 * a; c.lineWidth = 9; c.stroke();
  c.beginPath(); for (const b of B.branches) flaLine(c, b); for (const b of B.twigs) flaLine(c, b);   // the branches
  c.strokeStyle = '#8ab4ff'; c.globalAlpha = 0.28 * a; c.lineWidth = 6; c.stroke();
  c.strokeStyle = '#d8eaff'; c.globalAlpha = 0.85 * a; c.lineWidth = 1.4; c.stroke();
  c.beginPath(); flaLine(c, B.main);   // the white-hot core
  c.strokeStyle = '#e4f0ff'; c.globalAlpha = a; c.lineWidth = 3.6; c.stroke();
  c.strokeStyle = '#ffffff'; c.lineWidth = 1.6; c.stroke();
  c.globalAlpha = 1;
  flaGlow(c, x1, y1, 60, 40, 0.85 * a, '180,214,255'); flaGlow(c, x1, y1, 16, 16, a, '255,255,255');   // where it lands
  flaGlow(c, x0, y0 + 40, 140, 60, 0.4 * a, '150,180,255');   // the cloud it came out of
  c.restore();
}

// ---- The rain ----
const FLA_RAIN = [[0.2, '170,188,214', 0.26, 0.9], [0.55, '192,208,230', 0.34, 1.2], [1, '214,228,248', 0.46, 1.6]];   // far to near: depth, colour, how bright, how thick
function drawStormRain(c, camX, t, power) {
  const p = clamp(+power || 0, 0, 1);
  if (p <= 0.01) return;
  const few = typeof IS_TOUCH !== 'undefined' && IS_TOUCH, top = VY0 - 40, hgt = VY1 - VY0 + 80, spanX = VW + 260;
  const gust = 0.5 + 0.5 * Math.sin(t * 0.7) * Math.sin(t * 1.9 + 1), slant = 0.36;
  c.save();
  c.fillStyle = '#c4d2e6';   // sheets of rain sweeping across in the gusts
  for (let i = 0; i < 3; i++) {
    const sw = 150 + 150 * hash(i * 3.1), sx = camX - 120 - hgt * slant + flaWrap(hash(i * 7.3) * spanX + t * (300 + 70 * i) - camX * 0.3, spanX + sw) - sw * 0.5;
    c.globalAlpha = (0.03 + 0.05 * gust) * p;
    poly(c, [sx, top, sx + sw, top, sx + sw + hgt * slant, top + hgt, sx + hgt * slant, top + hgt]);
  }
  c.globalAlpha = 1; c.lineCap = 'round';
  const N = Math.round((few ? 180 : 330) * p);
  for (let L = 0; L < 3; L++) {   // the streaks: far, middle and near drops, one batch each
    const [d, rgb, a, lw] = FLA_RAIN[L], sp = 880 + 620 * d, len = (12 + 28 * d) * (0.85 + 0.35 * gust), par = 0.4 + 0.6 * d;
    c.beginPath();
    for (let i = L; i < N; i += 3) {
      const h1 = hash(i * 1.37 + 3), h2 = hash(i * 2.71 + 9), v = sp * (0.85 + 0.3 * h1), fall = h2 * hgt + t * v;
      const y = top + flaWrap(fall, hgt), x = camX - 130 + flaWrap(h1 * 9.7 * spanX + fall * slant - camX * par, spanX);
      c.moveTo(x, y); c.lineTo(x - len * slant, y - len);
    }
    c.strokeStyle = `rgba(${rgb},${a * (0.6 + 0.4 * p)})`; c.lineWidth = lw; c.stroke();
  }
  c.lineCap = 'butt';
  // splashes on the ground: rings on the water, little crowns on the sand
  const L = typeof G !== 'undefined' && G.level, sw = L && L.swamp, M = Math.round((few ? 30 : 60) * p), y0 = GROUND - 13, yb = Math.min(VY1, GROUND + 74);
  const rings = [new Path2D(), new Path2D()], crowns = new Path2D();
  for (let j = 0; j < M; j++) {
    const ph = t * 3.4 + hash(j * 1.9), s = Math.floor(ph), k = ph - s;
    const x = camX + hash(j * 13.1 + s * 7.31) * VW, y = y0 + hash(j * 5.3 + s * 3.7) ** 1.6 * (yb - y0);
    const wet = sw ? x > sw || y > GROUND + FLA_FACE[1] + 2 : false;
    if (!wet && y > GROUND + FLA_FACE[0] - 1) continue;   // (not on the bulkhead's face, nor below the ground in other forts)
    if (wet) { const rx = 1.5 + 9 * k * (0.6 + 0.4 * (y - y0) / 80), P = rings[k < 0.45 ? 0 : 1]; P.moveTo(x + rx, y); P.ellipse(x, y, rx, rx * 0.28, 0, 0, Math.PI * 2); }
    else if (k < 0.35) { const u = k / 0.35, hh = 2 + 4 * Math.sin(u * Math.PI); crowns.moveTo(x - 1 - 3 * u, y - hh); crowns.lineTo(x, y); crowns.lineTo(x + 1 + 3 * u, y - hh); }
  }
  c.lineWidth = 1;
  c.strokeStyle = `rgba(205,222,240,${0.5 * (0.5 + 0.5 * p)})`; c.stroke(rings[0]);
  c.strokeStyle = `rgba(205,222,240,${0.22 * (0.5 + 0.5 * p)})`; c.stroke(rings[1]);
  c.strokeStyle = `rgba(225,235,250,${0.55 * (0.5 + 0.5 * p)})`; c.stroke(crowns);
  c.restore();
}

// ---- v0.35 Appalachian Hollow: the rope bridge, the winch and its rope (for js/bridge.js) ------------------------------
// The bridge is a chain of HLW_BN planks from the far rim's posts (node 0, at x1) to the near end (node HLW_BN, at x0).
//   'up'    straight across at the deck height y (zombies walk on that line); the handrails sag and sway a little.
//   'fall'  k 0..1: the near end is let go. It drops onto the near wall of the ravine and slides down it to the bottom while
//           the rest of the bridge swings down from the far posts (sagging extra as it falls, planks flying off), until at
//           k = 1 it hangs down the far wall and lies along the bottom: the same picture as 'down' with k = 0.
//   'down'  k 0..1 = how far it's wound back up: the winch rope (over the near post's pulley) hauls the free end up the near
//           wall; the bridge hangs from the far posts in a deep curve that straightens as it rises; at k = 1 it's 'up'.
// Where the free end is and the bridge's shape between the far posts and it are worked out each frame (a hanging curve of
// the bridge's length, resting on the rock where it would go into it: groundAt), into HLW_BX/HLW_BY (reused).
const HLW_BN = 30, HLW_BX = new Float32Array(HLW_BN + 1), HLW_BY = new Float32Array(HLW_BN + 1), HLW_BS = new Float32Array(HLW_BN + 1);
const HLW_FX = new Float32Array(121), HLW_FY = new Float32Array(121), HLW_FL = new Float32Array(121);
const HLW_POST = 6, HLW_RAIL = 48, HLW_PULLEY = 30;   // posts stand this far out from the rims; the handrails tie on this high; the pulley on the near post
const HLW_GONE = [4, 11, 12, 19, 25], HLW_BROKE = [8, 22];   // missing planks, broken ones
const HLW_FLY = [[3, -70, -260, 7], [9, 40, -320, -9], [14, -30, -220, 11], [17, 80, -300, -6], [23, -60, -280, 8], [27, 30, -200, -12]];   // planks flying off as it falls: [plank, vx, vy, spin]
function hlwSurf(x) { return typeof groundAt === 'function' ? groundAt(x) : GROUND; }
// Where on the ravine's surface (leftwards from the far rim x1) you are after walking s px along it. (Sampled every 4 px.)
function hlwSurfAt(x0, x1, s) {
  let px = x1, py = hlwSurf(x1), acc = 0;
  for (let x = x1 - 4; x >= x0 - 4; x -= 4) {
    const y = hlwSurf(x), d = Math.hypot(4, y - py);
    if (acc + d >= s) { const f = (s - acc) / d; return [px - 4 * f, py + (y - py) * f]; }
    acc += d; px = x; py = y;
  }
  return [px, py];
}
function hlwSurfLen(x0, x1) { let acc = 0, py = hlwSurf(x1); for (let x = x1 - 4; x >= x0; x -= 4) { const y = hlwSurf(x); acc += Math.hypot(4, y - py); py = y; } return acc; }
let HLW_SURFC = null;   // the ravine's surface length, for the x0/x1 it was worked out for
// A hanging curve from A to E of length len (a parabola sagging f px straight down, f found by halving), sampled into
// HLW_FX/FY, then nodes spaced evenly along it; extra = more sag (while it falls); then any node inside the rock sits on it.
function hlwHang(ax, ay, ex, ey, len, extra) {
  const M = 120, curve = f => { let L = 0, px = ax, py = ay; for (let i = 1; i <= 24; i++) { const u = i / 24, x = ax + (ex - ax) * u, y = ay + (ey - ay) * u + 4 * f * u * (1 - u); L += Math.hypot(x - px, y - py); px = x; py = y; } return L; };
  let lo = 0, hi = 600, f = 0;
  if (curve(0) < len) { for (let i = 0; i < 18; i++) { f = (lo + hi) / 2; if (curve(f) < len) lo = f; else hi = f; } f = (lo + hi) / 2; }
  f += extra;
  let acc = 0;
  for (let i = 0; i <= M; i++) {
    const u = i / M; HLW_FX[i] = ax + (ex - ax) * u; HLW_FY[i] = ay + (ey - ay) * u + 4 * f * u * (1 - u);
    if (i) acc += Math.hypot(HLW_FX[i] - HLW_FX[i - 1], HLW_FY[i] - HLW_FY[i - 1]);
    HLW_FL[i] = acc;
  }
  for (let n = 0, j = 0; n <= HLW_BN; n++) {
    const s = acc * n / HLW_BN;
    while (j < M - 1 && HLW_FL[j + 1] < s) j++;
    const d = HLW_FL[j + 1] - HLW_FL[j] || 1, q = clamp((s - HLW_FL[j]) / d, 0, 1), x = HLW_FX[j] + (HLW_FX[j + 1] - HLW_FX[j]) * q;
    HLW_BX[n] = x; HLW_BY[n] = Math.min(HLW_FY[j] + (HLW_FY[j + 1] - HLW_FY[j]) * q, hlwSurf(x) - 1);
  }
}
// The bridge's nodes for this mode and k. Returns [free end x, y, how straight it is 0..1].
function hlwBridgeNodes(x0, x1, y, mode, k) {
  const len = x1 - x0;
  if (mode === 'up' || (mode === 'down' && k >= 1) || (mode === 'fall' && k <= 0)) {
    for (let n = 0; n <= HLW_BN; n++) { HLW_BX[n] = x1 - len * n / HLW_BN; HLW_BY[n] = y; }
    return [x0, y, 1];
  }
  if (!HLW_SURFC || HLW_SURFC[0] !== x0 || HLW_SURFC[1] !== x1 || HLW_SURFC[3] !== hlwSurf((x0 + x1) / 2)) HLW_SURFC = [x0, x1, hlwSurfLen(x0, x1), hlwSurf((x0 + x1) / 2)];
  const all = HLW_SURFC[2], rest = Math.min(all - 4, len * 0.97);   // (lying down: the free end ends up this far along the rock from the far rim)
  const e = mode === 'fall' ? k * k : 1 - k, [ex, ey] = hlwSurfAt(x0, x1, lerp(all, rest, e));
  const whip = mode === 'fall' ? 70 * Math.sin(Math.PI * Math.min(1, k * 1.15)) * (1 - k * 0.4) : 0;
  hlwHang(x1, y, ex, Math.min(ey, hlwSurf(ex) - 1), len, whip);
  return [ex, ey, clamp(Math.hypot(ex - x1, ey - y) / len, 0, 1)];
}
// Planks: the top of each (lighter, seen from a little above, d px deep) and its end (darker, 4 px thick), along the chain.
function hlwPlanks(c, from, to, deep) {
  const T = new Path2D(), E = new Path2D(), B = new Path2D();
  for (let i = from; i < to; i++) {
    if (HLW_GONE.includes(i)) continue;
    let ax = HLW_BX[i], ay = HLW_BY[i], bx = HLW_BX[i + 1], by = HLW_BY[i + 1];
    const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, nx = -uy, ny = ux;   // (n: the deck's up side: it runs from the far posts on the right to the near end on the left)
    const g0 = 1.4, g1 = HLW_BROKE.includes(i) ? d * 0.45 : 1.4;
    ax += ux * g0; ay += uy * g0; bx -= ux * g1; by -= uy * g1;
    const tilt = HLW_BROKE.includes(i) ? 2.5 : 0;
    hlwPoly(T, [ax, ay, bx, by + tilt, bx + nx * deep, by + tilt + ny * deep, ax + nx * deep, ay + ny * deep]);
    hlwPoly(E, [ax, ay, bx, by + tilt, bx - nx * 4, by + tilt - ny * 4, ax - nx * 4, ay - ny * 4]);
    if (HLW_BROKE.includes(i)) hlwPoly(B, [bx, by + tilt, bx + nx * deep, by + tilt + ny * deep, bx - ux * 2 + nx * deep * 0.5, by + tilt + 3 + ny * deep * 0.5, bx - nx * 4, by + tilt - ny * 4]);
  }
  c.fillStyle = '#9a7a52'; c.fill(T);
  c.fillStyle = '#5e4630'; c.fill(E);
  c.fillStyle = '#3a2a1c'; c.fill(B);
  c.strokeStyle = 'rgba(60,40,24,0.55)'; c.lineWidth = 0.8; c.stroke(T);
}
function hlwRopeLine(c, xs, ys, from, to, dx, dy) {   // a line through nodes from..to (shifted dx, dy)
  c.moveTo(xs[from] + dx, ys[from] + dy);
  for (let i = from + 1; i <= to; i++) c.lineTo(xs[i] + dx, ys[i] + dy);
}
function hlwRope(c, w, col) {   // a rope: a dark edge, then the rope (call after building the path)
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#4a3a26'; c.lineWidth = w + 1.4; c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
function hlwPostPair(c, x, y, pulley) {   // two posts at a rim (the back one a little up and right, darker), rope wound round their tops
  const h = HLW_RAIL + 6;
  for (const [dx, dy, col, dk] of [[3, -4, '#5e4630', '#463424'], [0, 0, '#7a5a3a', '#5a4028']]) {
    const px = x + dx, py = y + dy;
    fillRR(c, px - 3.6, py - h, 7.2, h + 8, 2.4, col);
    c.fillStyle = dk; c.fillRect(px + 1.2, py - h + 2, 2, h + 4);
    c.beginPath(); c.ellipse(px, py - h, 3.6, 1.6, 0, 0, Math.PI * 2); c.fillStyle = '#a88a60'; c.fill();
    c.fillStyle = '#c8b088'; for (let i = 0; i < 3; i++) c.fillRect(px - 4.2, py - HLW_RAIL - 3 + i * 2.6, 8.4, 1.6);   // rope wound round it
    c.fillStyle = '#c8b088'; c.fillRect(px - 4.2, py - 3, 8.4, 1.6);
  }
  if (pulley) {   // the winch rope's pulley on the near post
    const py = y - HLW_PULLEY;
    c.fillStyle = '#4a4a50'; c.fillRect(x - 1, py - 1, 9, 3);
    circle(c, x + 7, py, 4.6, '#5a5a62'); circle(c, x + 7, py, 3, '#3a3a40'); circle(c, x + 7, py, 1.2, '#9a9aa2');
  }
}
// THE ROPE BRIDGE. x0 = the near rim, x1 = the far rim, y = the deck (GROUND); mode/k as above; layer 'back' or 'front'.
function drawRopeBridge(c, x0, x1, y, mode, k, t, layer) {
  const [ex, ey, st] = hlwBridgeNodes(x0, x1, y, mode, k), up = mode === 'up' || st > 0.999;
  const nx0 = x0 - HLW_POST, nx1 = x1 + HLW_POST;
  if (layer === 'front') {   // only when it's up: the near handrail and its hanging lines, in front of the zombies' legs
    if (mode !== 'up') return;
    c.beginPath(); hlwRailPath(c, nx0, nx1, y, t, 0, 0, true);
    c.strokeStyle = '#4a3a26'; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#b8a07a'; c.lineWidth = 1; c.stroke();
    c.beginPath(); hlwRailPath(c, nx0, nx1, y, t, 0, 0, false); hlwRope(c, 2.6, '#c8b088');
    return;
  }
  // 'back': the posts at both rims, the far handrail, the planks, the deck ropes.
  hlwPostPair(c, nx1, y, false);
  hlwPostPair(c, nx0, y, true);
  if (up) {
    hlwRails(c, nx0, nx1, y, t, 3, -4);   // the far handrail and its lines (behind)
    c.beginPath(); hlwRailPath(c, nx0, nx1, y, t, 3, -4, true); c.strokeStyle = 'rgba(70,56,40,0.9)'; c.lineWidth = 1; c.stroke();
    c.beginPath(); hlwRopeLine(c, HLW_BX, HLW_BY, 0, HLW_BN, 0, -6); c.moveTo(nx1, y - 6); c.lineTo(HLW_BX[0], HLW_BY[0] - 6); c.moveTo(HLW_BX[HLW_BN], y - 6); c.lineTo(nx0, y - 6);
    hlwRope(c, 1.8, '#a88e66');   // the far deck rope
    hlwPlanks(c, 0, HLW_BN, 6);
    c.beginPath(); hlwRopeLine(c, HLW_BX, HLW_BY, 0, HLW_BN, 0, 1.5); c.moveTo(nx1, y + 1.5); c.lineTo(HLW_BX[0], y + 1.5); c.moveTo(HLW_BX[HLW_BN], y + 1.5); c.lineTo(nx0, y + 1.5);
    hlwRope(c, 2.2, '#c8b088');   // the near deck rope (the planks hang on it)
    return;
  }
  // Down (falling, hanging, or being wound up): the winch rope from the near post's pulley to the free end; the bridge's
  // handrails lie along it (they stand up again as it straightens), planks flying off while it falls.
  const q = clamp((st - 0.9) / 0.1, 0, 1), hx = [], hy = [];
  for (let n = 0; n <= HLW_BN; n++) {
    const a = Math.max(0, n - 1), b = Math.min(HLW_BN, n + 1), dx = HLW_BX[b] - HLW_BX[a], dy = HLW_BY[b] - HLW_BY[a], d = Math.hypot(dx, dy) || 1, u = n / HLW_BN;
    const h = 5 + (HLW_RAIL - 18 * 4 * u * (1 - u) - 5) * q;
    hx.push(HLW_BX[n] - (dy / d) * h); hy.push(HLW_BY[n] + (dx / d) * h);
  }
  c.beginPath(); c.moveTo(nx0 + 7, y - HLW_PULLEY - 4.6); c.lineTo(ex, ey - 2); hlwRope(c, 1.8, '#c8b088');   // the winch rope down to the free end
  c.beginPath(); for (let n = 0; n <= HLW_BN; n += 2) { c.moveTo(hx[n] + 2, hy[n] - 3); c.lineTo(HLW_BX[n] + 2, HLW_BY[n] - 3); } c.strokeStyle = 'rgba(70,56,40,0.9)'; c.lineWidth = 1; c.stroke();
  c.beginPath(); c.moveTo(nx1 + 3, y - HLW_RAIL - 4); hlwRopeLine(c, hx, hy, 0, HLW_BN, 2, -3); hlwRope(c, 1.6, '#a88e66');   // far handrail
  c.beginPath(); c.moveTo(nx1, y - 6); hlwRopeLine(c, HLW_BX, HLW_BY, 0, HLW_BN, 0, 0); hlwRope(c, 1.8, '#a88e66');
  hlwPlanks(c, 0, HLW_BN, 6);
  c.beginPath(); c.moveTo(nx1, y + 1.5); hlwRopeLine(c, HLW_BX, HLW_BY, 0, HLW_BN, 0, 1.5); hlwRope(c, 2.2, '#c8b088');
  c.beginPath(); for (let n = 0; n <= HLW_BN; n += 2) { c.moveTo(hx[n], hy[n]); c.lineTo(HLW_BX[n], HLW_BY[n]); } c.strokeStyle = '#4a3a26'; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#b8a07a'; c.lineWidth = 1; c.stroke();
  c.beginPath(); c.moveTo(nx1, y - HLW_RAIL); hlwRopeLine(c, hx, hy, 0, HLW_BN, 0, 0); hlwRope(c, 2.4, '#c8b088');   // near handrail
  if (mode === 'fall' && k > 0 && k < 1) {   // planks flying off
    const tt = k * 0.6, P = new Path2D(), len = x1 - x0;
    for (const [i, vx, vy, spin] of HLW_FLY) {
      const px = x1 - len * (i + 0.5) / HLW_BN + vx * tt, py0 = y + vy * tt + 650 * tt * tt, py = Math.min(py0, hlwSurf(px) - 2), a = spin * tt, ca = Math.cos(a) * 5, sa = Math.sin(a) * 5, cb = -Math.sin(a) * 2.4, sb = Math.cos(a) * 2.4;
      hlwPoly(P, [px - ca - cb, py - sa - sb, px + ca - cb, py + sa - sb, px + ca + cb, py + sa + sb, px - ca + cb, py - sa + sb]);
    }
    c.fillStyle = '#8a6a44'; c.fill(P); c.strokeStyle = '#4a3a26'; c.lineWidth = 0.8; c.stroke(P);
  }
}
// The handrails when it's up: from the near post's top to the far one's, sagging, swaying a little (dx, dy: the far one is
// drawn a little up and right). lines = the hanging lines down to the deck.
function hlwRailY(u, y, t) { return y - HLW_RAIL + 18 * 4 * u * (1 - u) + Math.sin(t * 1.3 + u * 3) * 1.6 * 4 * u * (1 - u); }
function hlwRailPath(c, nx0, nx1, y, t, dx, dy, lines) {
  if (lines) { for (let n = 1; n < HLW_BN; n += 2) { const u = n / HLW_BN, x = lerp(nx1, nx0, u) + dx; c.moveTo(x, hlwRailY(u, y, t) + dy); c.lineTo(x + Math.sin(t * 1.3 + u * 3) * 0.6, y + dy - (dy ? 6 : 0)); } return; }
  c.moveTo(nx1 + dx, y - HLW_RAIL + dy);
  for (let n = 1; n <= HLW_BN; n++) { const u = n / HLW_BN; c.lineTo(lerp(nx1, nx0, u) + dx, hlwRailY(u, y, t) + dy); }
}
function hlwRails(c, nx0, nx1, y, t, dx, dy) { c.beginPath(); hlwRailPath(c, nx0, nx1, y, t, dx, dy, false); hlwRope(c, 1.8, '#a88e66'); }

// THE WINCH (on the ground at x, inside the fort, squeezed in between Tower 3's leg and the inner wall, so it's drawn tall and
// narrow, its middle HLW_WOFF right of x): a wooden A-frame, the rope drum seen end on through its spoked wheel (the more
// rope wound on it, the fatter the coil), the iron crank (its angle comes from wind, so it only turns while rope winds on
// or runs off), and the release lever on a post above it: standing up with a glowing red knob and a little arrow while the
// bridge is up and ready to drop, thrown over once it's been dropped. wind 0..1 = how much rope is on the drum.
const HLW_DRUM = 40, HLW_WOFF = 10;   // the drum's middle: this high, this far right of the winch's x
const hlwDrumR = wind => 5 + 7 * clamp(wind, 0, 1);
function drawBridgeWinch(c, x, wind, ready, t) {
  const g = GROUND, cx = x + HLW_WOFF, dy = g - HLW_DRUM, r = hlwDrumR(wind);
  hlwStamp(c, 'winchBack', cx, g, 60, 80, 30, 78, hlwWinchBackArt, cx);   // the frame and the lever's post
  // The lever (behind the wheel's top): up and ready, or thrown over.
  const lx = cx, ly = g - 58, la = ready ? -1.78 : -0.5, kx = lx + Math.cos(la) * 20, ky = ly + Math.sin(la) * 20;
  c.strokeStyle = '#5a5a62'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(lx, ly); c.lineTo(kx, ky); c.stroke(); c.lineCap = 'butt';
  circle(c, lx, ly, 3, '#3a3a40');
  if (ready) {   // its knob glows and a little arrow bobs over it: press DOWN here
    const p = 0.5 + 0.5 * Math.sin(t * 5);
    c.save(); c.globalCompositeOperation = 'lighter'; hlwGlow(c, kx, ky, 13 + 4 * p, 13 + 4 * p, 0.35 + 0.35 * p, '255,70,50'); c.restore();
    const ay = ky - 9 - 3 * Math.abs(Math.sin(t * 4));
    c.beginPath(); c.moveTo(kx - 5, ay - 6); c.lineTo(kx + 5, ay - 6); c.lineTo(kx, ay); c.closePath(); c.fillStyle = '#ffd23f'; c.fill(); c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 1; c.stroke();
  }
  circle(c, kx, ky, 4.2, ready ? '#e8322a' : '#9a3a30'); circle(c, kx - 1.2, ky - 1.2, 1.4, ready ? '#ff9a8a' : '#c86a60');
  // The rope on the drum (rings), behind the spoked wheel.
  circle(c, cx, dy, r + 0.8, '#5a4630');
  c.fillStyle = '#c8b088'; c.beginPath(); c.arc(cx, dy, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#8a7450'; c.lineWidth = 0.8; c.beginPath(); for (let rr = 5.4; rr < r - 0.4; rr += 1.8) { c.moveTo(cx + rr, dy); c.arc(cx, dy, rr, 0, Math.PI * 2); } c.stroke();
  // The spoked wheel over it (the drum's end), turning with the crank.
  const ang = wind * Math.PI * 2 * 5;
  c.strokeStyle = '#5a4028'; c.lineWidth = 1; c.beginPath(); c.arc(cx, dy, 15.4, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = '#7a5a3a'; c.lineWidth = 2.6; c.beginPath(); c.arc(cx, dy, 14, 0, Math.PI * 2); c.stroke();
  c.lineWidth = 2; c.beginPath();
  for (let i = 0; i < 6; i++) { const a = ang + i * Math.PI / 3; c.moveTo(cx + Math.cos(a) * 3, dy + Math.sin(a) * 3); c.lineTo(cx + Math.cos(a) * 13, dy + Math.sin(a) * 13); }
  c.stroke();
  circle(c, cx, dy, 3.4, '#4a4a52'); circle(c, cx, dy, 1.3, '#9a9aa2');
  // The crank: an iron arm and a wooden handle.
  const ca = ang + 0.6, hx = cx + Math.cos(ca) * 11, hy = dy + Math.sin(ca) * 11;
  c.strokeStyle = '#3a3a40'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, dy); c.lineTo(hx, hy); c.stroke(); c.lineCap = 'butt';
  fillRR(c, hx - 2.4, hy - 2.4, 4.8, 4.8, 2.4, '#8a6440'); circle(c, hx, hy, 1.1, '#c8a070');
}
function hlwWinchBackArt(c, cx) {   // the winch's wooden frame: a skid on the ground, two A-frame legs, a post up to the lever
  const g = GROUND, dy = g - HLW_DRUM;
  fillRR(c, cx - 22, g - 7, 44, 8, 2, '#6a4a2e'); c.fillStyle = '#8a6440'; c.fillRect(cx - 22, g - 7, 44, 2);
  c.lineCap = 'round';
  c.strokeStyle = '#5e4630'; c.lineWidth = 5; c.beginPath(); c.moveTo(cx - 13, g - 6); c.lineTo(cx + 3, dy - 4); c.lineTo(cx + 19, g - 6); c.stroke();   // the back legs
  c.strokeStyle = '#7a5a3a'; c.lineWidth = 5.6; c.beginPath(); c.moveTo(cx - 16, g - 4); c.lineTo(cx, dy - 4); c.lineTo(cx + 16, g - 4); c.stroke();   // the front legs
  c.lineWidth = 3.4; c.beginPath(); c.moveTo(cx - 10, g - 18); c.lineTo(cx + 10, g - 18); c.stroke();
  c.lineWidth = 5; c.beginPath(); c.moveTo(cx, dy - 2); c.lineTo(cx, g - 60); c.stroke();   // the post up to the lever
  c.lineCap = 'butt';
  c.fillStyle = '#3a3a40'; for (const [px, py] of [[cx - 10, g - 18], [cx + 10, g - 18], [cx - 14, g - 5], [cx + 14, g - 5]]) circle(c, px, py, 1.3);
  c.fillStyle = '#4a4a52'; c.fillRect(cx - 4, g - 61, 8, 7);   // the lever's iron bracket, its ratchet teeth
  c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(cx - 4 + i * 2, g - 54); c.lineTo(cx - 3 + i * 2, g - 51.5); c.lineTo(cx - 2 + i * 2, g - 54); } c.fill();
}
// THE WINCH ROPE from the drum's top, over the fort's walls (it rests on the top of each one standing between the winch and
// the bridge; with no wall there it sags further, down to the ground if it has to), to the pulley on the near post at ax.
// Taut while the bridge is up and while it's being wound up; slack after it's been dropped (wind = 0).
function drawWinchRope(c, wx, ax, mode, k, t) {
  const wind = mode === 'up' ? 1 : mode === 'fall' ? 1 - k : k, r = hlwDrumR(wind);
  const pts = [[wx + HLW_WOFF + 1, GROUND - HLW_DRUM - r]];
  if (G.fort && G.fort.pads) for (const p of G.fort.pads) {
    if (p.type !== 'wall' || p.x <= wx + 20 || p.x >= ax - 20) continue;
    const up = typeof wallStanding === 'function' ? wallStanding(p) : p.kind && !p.broken;
    if (up && WALLS[p.kind]) pts.push([p.x, GROUND - WALLS[p.kind].h - 2.5]);
  }
  pts.sort((a, b) => a[0] - b[0]);
  pts.push([ax - HLW_POST + 7, GROUND - HLW_PULLEY - 4.6]);
  const slack = mode === 'up' ? 0 : mode === 'fall' ? k * k : 1 - clamp(k / 0.12, 0, 1);
  const sagK = 0.03 + 0.15 * slack + (mode === 'fall' ? 0.03 * Math.sin(k * Math.PI * 3) * (1 - k) : 0) + 0.004 * Math.sin(t * 1.1);
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax0, ay0] = pts[i], [bx0, by0] = pts[i + 1], span = bx0 - ax0, sag = span * sagK, n = Math.max(4, Math.ceil(span / 24));
    for (let j = 1; j <= n; j++) { const u = j / n, x = ax0 + span * u; c.lineTo(x, Math.min(lerp(ay0, by0, u) + 4 * sag * u * (1 - u), hlwSurf(x) - 2)); }
  }
  hlwRope(c, 2, '#c8b088');
}

// ---- v0.38 TEXAS RANCH: the BBQ smoker, the prairie grass and its fire, the twister, the tornado siren, the lasso ------
// (for js/ranch.js; the town and the weather are js/texas.js). All in world coordinates; n = G.night (0 day .. 1 night).
//   drawBBQSmoker(c, x, smoke, meat, lv, t, n)   a backyard barrel smoker standing on the ground at x (a trap spot): the lid
//        propped open over the rack, a firebox on the left, a tall chimney on the right, legs with a shelf of firewood, a
//        little BBQ sign stuck in the dirt in front. Level 1: one barrel, about 85 wide (x - 47 .. x + 37) and 105 tall (its
//        chimney top at GROUND - 104); level 2: two barrels on one long frame, about 125 wide (x - 66 .. x + 63), 117 tall. smoke 0..1 = how hard it's
//        smoking (big puffs rolling up out of the chimney and drifting off downwind, the firebox glowing); meat 0..1 = how
//        much is left on the rack (ribs, brisket, sausages; 0 = an empty rack).
//   drawPrairie(c, x0, cellW, fuel, fire, t, n, wind, layer)   the prairie grass from world x0, one cell per cellW px:
//        fuel[i] 0..1 (1 = tall golden grass about 34 px, a little = short regrowth, under 0.12 = black stubble, under
//        0.08 with no fire = embers glowing in it, just burnt), fire[i] = flames on that cell (clamped to 0..1, so seconds
//        of burning left works too: the flames die down over the last second; up to about 70 px tall), wind -1..1 leans
//        the grass, the flames and the smoke. layer 'back' = before the zombies (the grass behind them, burnt ground, the
//        flames' back row and smoke), 'front' = after the zombies (short grass over their feet, the front flames, sparks,
//        embers), 'light' = (optional) after the night's dark: the fire's glow, so a grass fire lights up the night.
//        Only the cells in view are drawn (G.camX .. G.camX + VW).
//   drawTwister(c, x, h, k, t, n, fire)   a tornado touching down at x: a dusty grey funnel h px tall (about 520) under
//        its cloud, swirling bands, a dust cloud round its foot, planks, a tumbleweed, a hay bale and a board flying round
//        it. k 0..1 = forming/dying (thinner and see-through when small). fire (true or 0..1) = a FIRENADO: orange-red,
//        flames spiralling up it, glowing.
//   drawTornadoSiren(c, x, on, t, n)   a tornado siren on a pole (about 190 tall to the light on top, the horn at GROUND - 176): a horn on a drum that
//        turns round when on (sound waves out of it, the red light flashing), a grey control box at player height (GROUND
//        - 70 .. GROUND - 40) with a big red lever: up when off, pulled down when on.
//   drawLasso(c, x0, y0, x1, y1, k, t)   a rope from a hand at (x0, y0) to a lasso loop round (x1, y1): k 0..1 = in flight
//        (a slack, swinging rope and a loop about 24 x 10 spinning, the knot running round it), at 1 tight round something.
const TXS_FSPR = {}, TXS_FGL = {};
let TXS_FGLC = null, TXS_FRND = null, TXS_FPCK = -1, TXS_FPC = null;
const txsFWrap = (v, span) => ((v % span) + span) % span;
function txsFStamp(c, key, x, y, w, h, ox, oy, draw, a) {   // drawn once at twice the size, then stamped (like flaStamp)
  let cv = TXS_FSPR[key];
  if (!cv) {
    if (document.fonts && document.fonts.check && !document.fonts.check('12px ' + FONT)) { draw(c, x, a); return; }   // (it has writing: wait for the font)
    cv = TXS_FSPR[key] = document.createElement('canvas'); cv.width = Math.ceil(w * 2); cv.height = Math.ceil(h * 2);
    const g = cv.getContext('2d'); g.scale(2, 2); g.translate(ox - x, oy - y); draw(g, x, a);
  }
  c.drawImage(cv, x - ox, y - oy, w, h);
}
function txsFGlow(c, x, y, rx, ry, a, rgb) {   // a soft light in any colour (one cached gradient per colour, scaled; 'lighter' is the caller's)
  if (TXS_FGLC !== c) { TXS_FGLC = c; for (const k in TXS_FGL) delete TXS_FGL[k]; }
  let gr = TXS_FGL[rgb];
  if (!gr) { gr = TXS_FGL[rgb] = c.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(0.4, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`); }
  c.save(); c.translate(x, y); c.scale(rx, ry); c.globalAlpha = clamp(a, 0, 1); c.fillStyle = gr; c.fillRect(-1, -1, 2, 2); c.restore();
}
const txsFRnd = i => { if (!TXS_FRND) { const r = seeded(3301); TXS_FRND = new Float32Array(4096); for (let k = 0; k < 4096; k++) TXS_FRND[k] = r(); } return TXS_FRND[i & 4095]; };
function txsFWindNow() { try { const w = typeof texasWeather === 'function' ? texasWeather() : null; return clamp(+(w && w.wind) || 0, -1, 1); } catch (e) { return 0; } }
// A flame tongue (added to path P): its foot (x, y) w px either side, its tip h px up and leaning to tipx.
function txsFlamePath(P, x, y, w, h, tipx) {
  const mx = (x + tipx) / 2;
  P.moveTo(x - w, y); P.quadraticCurveTo(x - w * 1.08, y - h * 0.42, mx - w * 0.3, y - h * 0.68); P.quadraticCurveTo(tipx - w * 0.15, y - h * 0.86, tipx, y - h);
  P.quadraticCurveTo(tipx + w * 0.32, y - h * 0.74, mx + w * 0.42, y - h * 0.52); P.quadraticCurveTo(x + w * 1.1, y - h * 0.3, x + w, y); P.closePath();
}

// ---- The BBQ smoker ----
// per level: barrels [[middle, half length]], their radius, the axle height (the rack), the firebox [from, to], the chimneys
// [[x, top]], the legs, the wheel, the sign; the picture's box (w, h, ox, oy).
const TXS_SMK = [
  { bar: [[2, 26]], r: 13, ay: 50, box: [-44, -24], chim: [[23, 103]], legs: [-16, 20], wheel: 30, sign: -2, w: 96, h: 112, ox: 50, oy: 108 },
  { bar: [[-24, 24], [28, 24]], r: 15, ay: 54, box: [-66, -48], chim: [[48, 116], [2, 100]], legs: [-40, -6, 10, 44], wheel: 56, sign: -22, w: 140, h: 124, ox: 72, oy: 120 },
];
// The meat on the rack: [x from the barrel's middle, kind] (r = ribs, b = brisket, s = sausages).
const TXS_MEAT = [[-15, 'r'], [-1, 'b'], [12, 'r'], [21, 's']];
function txsSmokerArt(g, x, lv) {   // everything that doesn't move (origin: its middle on the ground)
  const S = TXS_SMK[lv - 1], gy = GROUND, ay = gy - S.ay, r = S.r, l0 = S.legs[0], l1 = S.legs[S.legs.length - 1];
  // chimneys (behind the barrels)
  for (const [cx, top] of S.chim) {
    g.fillStyle = '#262224'; g.fillRect(x + cx - 3.4, gy - top + 3, 6.8, top - S.ay - 6);
    g.fillStyle = '#4a4446'; g.fillRect(x + cx - 2.4, gy - top + 3, 1.4, top - S.ay - 6);
    g.fillStyle = '#1e1a1c'; g.beginPath(); g.moveTo(x + cx - 7, gy - top + 3); g.lineTo(x + cx, gy - top - 1); g.lineTo(x + cx + 7, gy - top + 3); g.closePath(); g.fill();   // the cap
    g.fillRect(x + cx - 1, gy - top + 3, 2, 3);
  }
  // legs (A-frames), a shelf with firewood, a wheel
  g.strokeStyle = '#2a2628'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath();
  for (const lx of S.legs) { g.moveTo(x + lx - 5, gy - 1); g.lineTo(x + lx, ay + 4); g.moveTo(x + lx + 5, gy - 1); g.lineTo(x + lx, ay + 4); }
  g.stroke(); g.lineCap = 'butt';
  g.fillStyle = '#6a5038'; g.fillRect(x + l0 - 4, gy - 17, l1 - l0 + 8, 3); g.fillStyle = '#4a3828'; g.fillRect(x + l0 - 4, gy - 14.5, l1 - l0 + 8, 1);
  for (let i = 0; i < (lv > 1 ? 9 : 5); i++) { const lx = x + l0 + 3 + i * 6.4, ly = gy - 20.5 - (i % 2) * 2.4; circle(g, lx, ly, 3.4, '#7a5434'); circle(g, lx, ly, 2.2, '#c8a070'); }
  circle(g, x + S.wheel, gy - 7, 7, '#1e1c1e'); circle(g, x + S.wheel, gy - 7, 2.6, '#8a8a90');
  g.strokeStyle = '#2a2628'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x + l1 + 4, ay + 8); g.lineTo(x + S.wheel, gy - 7); g.stroke();
  // the firebox: a smaller drum on the left, lower down, a door with vent slits (the glow is live)
  const [b0, b1] = S.box, fy = ay - 6;
  fillRR(g, x + b0, fy, b1 - b0 + 3, 26, 4, '#2c282a');
  g.fillStyle = '#48424a'; g.fillRect(x + b0 + 2, fy + 2, b1 - b0 - 1, 2);
  fillRR(g, x + b0 + 3, fy + 6, b1 - b0 - 4, 15, 2, '#3a3436');
  g.fillStyle = '#121012'; for (let k = 0; k < 3; k++) g.fillRect(x + b0 + 5, fy + 9 + k * 4, b1 - b0 - 8, 1.6);   // vent slits
  g.strokeStyle = '#b8b0a0'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x + b0 - 1, fy + 12); g.lineTo(x + b0 - 5, fy + 12); g.lineTo(x + b0 - 5, fy + 16); g.stroke();   // its handle
  for (const [bx, hl] of S.bar) {
    const X = x + bx;
    // the lid, propped open: we see inside it (dark), its handle along the top
    g.fillStyle = '#3a3436'; g.beginPath(); g.moveTo(X - hl, ay); g.lineTo(X - hl, ay - r * 1.5); g.quadraticCurveTo(X - hl, ay - r * 2.3, X - hl + r * 0.7, ay - r * 2.3); g.lineTo(X + hl - r * 0.7, ay - r * 2.3); g.quadraticCurveTo(X + hl, ay - r * 2.3, X + hl, ay - r * 1.5); g.lineTo(X + hl, ay); g.closePath(); g.fill();
    g.fillStyle = '#231e1e'; g.beginPath(); g.moveTo(X - hl + 3, ay); g.lineTo(X - hl + 3, ay - r * 1.45); g.quadraticCurveTo(X - hl + 3, ay - r * 2.05, X - hl + r * 0.8, ay - r * 2.05); g.lineTo(X + hl - r * 0.8, ay - r * 2.05); g.quadraticCurveTo(X + hl - 3, ay - r * 2.05, X + hl - 3, ay - r * 1.45); g.lineTo(X + hl - 3, ay); g.closePath(); g.fill();
    const ig = g.createLinearGradient(0, ay - r * 2, 0, ay); ig.addColorStop(0, 'rgba(120,80,50,0.35)'); ig.addColorStop(1, 'rgba(255,140,60,0.18)'); g.fillStyle = ig; g.fillRect(X - hl + 3, ay - r * 2, hl * 2 - 6, r * 2);   // smoky inside, lit by the fire below
    g.fillStyle = '#5a5458'; for (const hx of [X - hl * 0.55, X + hl * 0.55]) g.fillRect(hx - 1, ay - r * 2.3 - 5, 2, 5);
    fillRR(g, X - hl * 0.62, ay - r * 2.3 - 7, hl * 1.24, 3.4, 1.7, '#9a7448');
    // the rack
    g.fillStyle = '#9a9aa2'; g.fillRect(X - hl + 1, ay - 1.6, hl * 2 - 2, 1.6);
    g.fillStyle = '#6a6a72'; for (let k = X - hl + 4; k < X + hl - 2; k += 4) g.fillRect(k, ay - 1.6, 0.8, 1.6);
    // the bowl (the bottom half of the barrel)
    g.fillStyle = '#383234'; g.beginPath(); g.moveTo(X - hl - 1, ay); g.lineTo(X + hl + 1, ay); g.lineTo(X + hl + 1, ay + r * 0.45); g.quadraticCurveTo(X + hl, ay + r, X + hl - r * 0.7, ay + r); g.lineTo(X - hl + r * 0.7, ay + r); g.quadraticCurveTo(X - hl, ay + r, X - hl - 1, ay + r * 0.45); g.closePath(); g.fill();
    g.fillStyle = '#5e575a'; g.fillRect(X - hl + 3, ay + r * 0.28, hl * 2 - 6, 2.4); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(X - hl + 6, ay + r * 0.28, hl * 0.8, 1);   // its shine
    g.fillStyle = '#4a4446'; g.fillRect(X - hl - 2, ay, hl * 2 + 4, 2.4);   // the rim
    circle(g, X - hl * 0.5, ay + r * 0.55, 3.4, '#8a8a90'); circle(g, X - hl * 0.5, ay + r * 0.55, 2.5, '#f2eee2');   // a thermometer
    g.strokeStyle = '#c02a1a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(X - hl * 0.5, ay + r * 0.55); g.lineTo(X - hl * 0.5 + 1.6, ay + r * 0.55 - 1.4); g.stroke();
    g.fillStyle = '#5e585c'; for (const rx of [X - hl + 2.5, X + hl - 2.5]) for (const ry of [ay + 4, ay + r * 0.7]) circle(g, rx, ry, 0.9);
  }
  if (S.bar.length > 1) { g.fillStyle = '#2a2628'; g.fillRect(x + S.bar[0][0] + S.bar[0][1], ay + 2, S.bar[1][0] - S.bar[1][1] - S.bar[0][0] - S.bar[0][1], 6); }   // the pipe between the barrels
  // the little sign stuck in the dirt in front
  const sx = x + S.sign;
  g.fillStyle = '#6a4a2e'; g.fillRect(sx - 1.2, gy - 24, 2.4, 24);
  g.save(); g.translate(sx, gy - 27); g.rotate(-0.06);
  fillRR(g, -14, -7, 28, 14, 2, '#f0dcae'); g.strokeStyle = '#8a5a30'; g.lineWidth = 1.2; rr(g, -14, -7, 28, 14, 2); g.stroke();
  text(g, 'BBQ', 0, 0.6, { size: 8, color: '#c0281a' });
  g.restore();
}
function txsMeatPiece(c, x, y, kind, s) {   // one piece of meat on the rack (its foot on the rack at x, y), s = how much of it is left
  if (s <= 0.02) return;
  if (kind === 'r') {   // a rack of ribs: dark bark, a shiny glaze, the bones sticking out
    const w = 13 * s;
    fillRR(c, x - w / 2, y - 6, w, 6, 2.6, '#8a3016'); c.fillStyle = '#c8562a'; c.fillRect(x - w / 2 + 1.5, y - 5.2, w - 3, 1.4);
    c.fillStyle = '#f2e4c6'; for (let bx = x - w / 2 + 2; bx < x + w / 2 - 1; bx += 3.4) c.fillRect(bx, y - 1.6, 1.4, 2.4);
  } else if (kind === 'b') {   // a brisket: a black crust, its cut end pink with the smoke ring
    const w = 12 * s;
    fillRR(c, x - w / 2, y - 8, w, 8, 2.4, '#4a2014'); c.fillStyle = '#6a3420'; c.fillRect(x - w / 2 + 1.4, y - 7.2, w - 3, 1.4);
    c.fillStyle = '#b84a3a'; c.fillRect(x + w / 2 - 2.6, y - 7, 2.6, 7); c.fillStyle = '#e09080'; c.fillRect(x + w / 2 - 1.8, y - 6, 1.4, 5);
  } else {   // two sausages
    c.fillStyle = '#b8401e'; c.beginPath(); c.ellipse(x - 2.4 * s, y - 2.6, 3.6 * s, 2.4, 0, 0, Math.PI * 2); c.ellipse(x + 2.8 * s, y - 2.6, 3.6 * s, 2.4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,200,160,0.5)'; c.fillRect(x - 4 * s, y - 4.2, 2.4 * s, 0.9); c.fillRect(x + 1.4 * s, y - 4.2, 2.4 * s, 0.9);
  }
}
function drawBBQSmoker(c, x, smoke, meat, lv, t, n) {
  const L = lv >= 2 ? 2 : 1, S = TXS_SMK[L - 1], g = GROUND, ay = g - S.ay, sm = clamp(+smoke || 0, 0, 1), mt = clamp(+meat || 0, 0, 1), nn = clamp(+n || 0, 0, 1);
  txsFStamp(c, 'smoker' + L, x, g, S.w, S.h, S.ox, S.oy, txsSmokerArt, L);
  // the fire in the firebox: the vent slits glow (brighter while it smokes)
  const fl = 0.7 + 0.3 * Math.sin(t * 13 + x) * Math.sin(t * 7.3 + 1), [b0, b1] = S.box, fy = ay - 6, fa = (0.3 + 0.7 * sm) * fl;
  c.fillStyle = `rgba(255,${Math.round(110 + 90 * fl)},40,${fa})`; for (let k = 0; k < 3; k++) c.fillRect(x + b0 + 5, fy + 9 + k * 4, b1 - b0 - 8, 1.6);
  c.save(); c.globalCompositeOperation = 'lighter'; txsFGlow(c, x + (b0 + b1) / 2, fy + 13, 24 + 10 * sm, 18 + 6 * sm, (0.15 + 0.45 * sm) * fl * (0.6 + 0.6 * nn), '255,130,40'); c.restore();
  // the meat on the rack: the pieces go one by one as it runs out
  const N = TXS_MEAT.length * S.bar.length, v = mt * N;
  let i = 0;
  for (const [bx, hl] of S.bar) for (const [mx, kind] of TXS_MEAT) { txsMeatPiece(c, x + bx + mx * hl / 26, ay - 1.6, kind, clamp(v - i, 0, 1)); i++; }
  if (sm < 0.02) return;
  // the smoke: big puffs rolling up out of the chimneys and drifting off downwind; a little curling off the meat
  const wd = txsFWindNow(), dir = wd < -0.05 ? -1 : 1, ws = Math.abs(wd), Pk = [new Path2D(), new Path2D(), new Path2D()], Hi = new Path2D();
  S.chim.forEach(([cx, top], ci) => {
    const nP = ci ? 5 : 9, sx = x + cx, sy = g - top - 2, big = ci ? 0.7 : 1;
    for (let j = 0; j < nP; j++) {
      const u = txsFWrap(t * (0.32 + 0.1 * sm) + j / nP + ci * 0.37, 1), px = sx + dir * u * (26 + 90 * ws) + Math.sin(t * 1.3 + j * 2.1) * 5 * u, py = sy - u * (115 - 55 * ws) * big;
      const rr2 = (4 + u * (16 + 12 * sm)) * big, k = Math.min(2, Math.floor(u * 3));
      if (u > 0.92) continue;
      Pk[k].moveTo(px + rr2, py); Pk[k].arc(px, py, rr2, 0, Math.PI * 2);
      Hi.moveTo(px - rr2 * 0.25 + rr2 * 0.5, py - rr2 * 0.3); Hi.arc(px - rr2 * 0.25, py - rr2 * 0.3, rr2 * 0.5, 0, Math.PI * 2);
    }
  });
  const sc = nn > 0.5 ? '150,150,166' : '214,210,204';
  c.fillStyle = `rgba(${sc},${0.62 * sm})`; c.fill(Pk[0]); c.fillStyle = `rgba(${sc},${0.42 * sm})`; c.fill(Pk[1]); c.fillStyle = `rgba(${sc},${0.22 * sm})`; c.fill(Pk[2]);
  c.fillStyle = `rgba(255,255,255,${0.18 * sm * (1 - nn * 0.6)})`; c.fill(Hi);
  if (mt > 0.02) {   // wisps curling up off the meat
    c.strokeStyle = `rgba(240,236,230,${0.35 * sm})`; c.lineWidth = 1.2; c.beginPath();
    for (const [bx, hl] of S.bar) for (let j = 0; j < 3; j++) { const u = txsFWrap(t * 0.7 + j / 3 + bx * 0.01, 1), wx = x + bx + (j - 1) * hl * 0.6, wy = ay - 6 - u * 18; c.moveTo(wx, wy); c.quadraticCurveTo(wx + 4 * Math.sin(t * 3 + j), wy - 5, wx + dir * 3, wy - 10); }
    c.stroke();
  }
}

// ---- The prairie grass and its fire ----
function txsPrairieCols(n) {   // the grass colours (a little darker and bluer at night; the night's dark goes over them too)
  const k = Math.round(clamp(+n || 0, 0, 1) * 10);
  if (k === TXS_FPCK) return TXS_FPC;
  TXS_FPCK = k;
  const d = k / 10 * 0.3, m = a => { const q = [lerp(a[0], 30, d), lerp(a[1], 30, d), lerp(a[2], 60, d)]; return `rgb(${q.map(Math.round).join(',')})`; };
  TXS_FPC = { back: m([168, 128, 58]), mid: m([200, 156, 72]), lit: m([222, 184, 92]), head: m([238, 212, 136]), fr0: m([150, 112, 48]), fr1: m([184, 142, 62]), stub: m([34, 26, 22]),
    soot: ['rgba(60,40,28,0.25)', 'rgba(40,28,22,0.5)', 'rgba(28,20,18,0.72)', 'rgba(20,14,12,0.88)'].map(s => s) };
  return TXS_FPC;
}
function drawPrairie(c, x0, cellW, fuel, fire, t, n, wind, layer) {
  if (!fuel || !fuel.length) return;
  const cw = +cellW || 24, N = fuel.length, cam = G.camX || 0, g = GROUND;
  const i0 = Math.max(0, Math.floor((cam - 70 - x0) / cw)), i1 = Math.min(N - 1, Math.ceil((cam + VW + 70 - x0) / cw));
  if (i1 < i0) return;
  const wd = clamp(+wind || 0, -1, 1), aw = Math.abs(wd), C = txsPrairieCols(n), fireAt = i => (fire ? clamp(+fire[i] || 0, 0, 1) : 0);
  if (layer === 'light') {   // after the night's dark: the fire lights up the night
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = i0 - (i0 & 1); i <= i1; i += 2) { const fi = Math.max(fireAt(i), i + 1 < N ? fireAt(i + 1) : 0); if (fi > 0.02) { const fl = 0.85 + 0.15 * Math.sin(t * 9 + i * 1.7); txsFGlow(c, x0 + (i + 1) * cw + wd * 10, g - 30, 76, 60, fi * fl * (0.14 + 0.5 * clamp(+n || 0, 0, 1)), '255,140,50'); } }
    c.restore();
    return;
  }
  const front = layer === 'front', Fl = [new Path2D(), new Path2D(), new Path2D()];
  let anyFire = false;
  if (!front) {
    // 1. burnt ground under the grass (darker the less is left), 2. the grass: three rows of blades, seed heads, stubble
    const Sd = [new Path2D(), new Path2D(), new Path2D(), new Path2D()], B = [new Path2D(), new Path2D(), new Path2D()], Hd = new Path2D(), St = new Path2D(), Sm = [new Path2D(), new Path2D(), new Path2D()];
    for (let i = i0; i <= i1; i++) {
      const fu = clamp(+fuel[i] || 0, 0, 1), fi = fireAt(i), cx = x0 + i * cw, ri = i * 16;
      if (fu < 0.97) Sd[Math.min(3, Math.floor((1 - fu) * 4))].rect(cx, g - 14, cw + 0.6, 15.5);
      if (fu >= 0.12) {
        const sw = Math.sin(t * (1.5 + 1.6 * aw) + cx * 0.04) * (0.07 + 0.22 * aw);   // (the wind sways each cell as one)
        for (let j = 0; j < 9; j++) {
          const row = j % 3, bx = cx + (j + 0.2 + txsFRnd(ri + j) * 0.6) * cw / 9, by = g - 12 + row * 3.4, h = 34 * fu * (0.62 + 0.38 * txsFRnd(ri + j + 7)) * (1 - 0.1 * row);
          const lean = wd * 0.55 + sw * (0.8 + 0.4 * txsFRnd(ri + j + 3)), tx = bx + lean * h, ty = by - h * (1 - 0.16 * Math.abs(lean));
          B[row].moveTo(bx - 2.1, by); B[row].quadraticCurveTo(bx + lean * h * 0.25, by - h * 0.55, tx, ty); B[row].lineTo(bx + 2.1, by);
          if (row === 1 && fu > 0.55) { Hd.moveTo(tx + 1.4, ty + 2.4); Hd.ellipse(tx, ty + 2.4, 1.4, 3.4, lean, 0, Math.PI * 2); }
        }
      } else for (let j = 0; j < 6; j++) { const bx = cx + (j + 0.3) * cw / 6, by = g - 11 + (j % 3) * 3.4, h = 2.5 + txsFRnd(ri + j) * 3.5 + fu * 20; St.rect(bx, by - h, 1.3, h); }
      if (fi > 0.02) {   // the back row of flames, smoke rising
        anyFire = true;
        for (let j = 0; j < 2; j++) {
          const fl = 0.5 + 0.5 * Math.sin(t * (8 + 5 * txsFRnd(ri + j + 3)) + i * 1.7 + j * 2.3), bx = cx + cw * (0.28 + 0.46 * j) + (txsFRnd(ri + j + 5) - 0.5) * 4;
          const fh = 70 * fi * (0.55 + 0.45 * fl) * (0.7 + 0.3 * txsFRnd(ri + j + 9)), w = cw * 0.42 * (0.7 + 0.3 * fi), tx = bx + wd * fh * 0.45 + Math.sin(t * 6 + i + j) * 3;
          txsFlamePath(Fl[0], bx, g - 8, w, fh, tx); txsFlamePath(Fl[1], bx, g - 8, w * 0.68, fh * 0.7, lerp(bx, tx, 0.7)); txsFlamePath(Fl[2], bx, g - 8, w * 0.4, fh * 0.42, lerp(bx, tx, 0.4));
        }
      }
      const smk = fi > 0.02 ? fi : fu < 0.06 ? (0.06 - fu) * 6 : 0;   // smoke from the fire, a thin wisp from grass just burnt
      if (smk > 0.02) for (let j = 0; j < (fi > 0.02 ? 3 : 1); j++) {
        const u = txsFWrap(t * 0.3 + txsFRnd(ri + j + 11), 1), r = (fi > 0.02 ? 12 : 4) + u * (fi > 0.02 ? 34 : 12);
        const sx = cx + cw / 2 + u * (20 + 90 * aw) * (wd < -0.05 ? -1 : 1) + Math.sin(t * 1.3 + i + j) * 6 * u, sy = g - 24 - fi * 36 - u * (150 - 50 * aw);
        Sm[Math.min(2, Math.floor(u * 3))].moveTo(sx + r, sy); Sm[Math.min(2, Math.floor(u * 3))].arc(sx, sy, r, 0, Math.PI * 2);
      }
    }
    for (let k = 0; k < 4; k++) { c.fillStyle = C.soot[k]; c.fill(Sd[k]); }
    c.fillStyle = C.stub; c.fill(St);
    c.fillStyle = C.back; c.fill(B[0]); c.fillStyle = C.mid; c.fill(B[1]); c.fillStyle = C.lit; c.fill(B[2]); c.fillStyle = C.head; c.fill(Hd);
    if (anyFire) {
      c.save(); c.globalCompositeOperation = 'lighter';
      for (let i = i0 - (i0 & 1); i <= i1; i += 2) { const fi = Math.max(fireAt(i), i + 1 < N ? fireAt(i + 1) : 0); if (fi > 0.02) txsFGlow(c, x0 + (i + 1) * cw, g - 22, 56, 40, 0.22 * fi * (1 + clamp(+n || 0, 0, 1)), '255,120,40'); }
      c.restore();
      c.fillStyle = '#e4421a'; c.fill(Fl[0]); c.fillStyle = '#ff9420'; c.fill(Fl[1]); c.fillStyle = '#ffe27a'; c.fill(Fl[2]);
    }
    c.fillStyle = 'rgba(74,66,62,0.24)'; c.fill(Sm[0]); c.fillStyle = 'rgba(92,86,82,0.16)'; c.fill(Sm[1]); c.fillStyle = 'rgba(110,104,100,0.09)'; c.fill(Sm[2]);
    return;
  }
  // 'front': short grass over the zombies' feet, stubble, embers, the front flames, sparks
  const F0 = new Path2D(), F1 = new Path2D(), St = new Path2D(), Em = new Path2D(), Em2 = new Path2D(), Sp = new Path2D();
  for (let i = i0; i <= i1; i++) {
    const fu = clamp(+fuel[i] || 0, 0, 1), fi = fireAt(i), cx = x0 + i * cw, ri = i * 16 + 8;
    const sw = fu >= 0.12 ? Math.sin(t * (1.6 + 1.6 * aw) + cx * 0.05) * (0.08 + 0.2 * aw) : 0;
    if (fu >= 0.12) for (let j = 0; j < 4; j++) {
      const bx = cx + (j + 0.15 + txsFRnd(ri + j) * 0.7) * cw / 4, by = g + 2 + txsFRnd(ri + j + 4) * 2.4, h = 15 * fu * (0.6 + 0.4 * txsFRnd(ri + j + 2));
      const lean = wd * 0.5 + sw * (0.8 + 0.4 * txsFRnd(ri + j + 1)), P = j % 2 ? F1 : F0;
      P.moveTo(bx - 1.6, by); P.quadraticCurveTo(bx + lean * h * 0.3, by - h * 0.55, bx + lean * h, by - h); P.lineTo(bx + 1.6, by);
    } else for (let j = 0; j < 4; j++) { const bx = cx + (j + 0.4) * cw / 4, h = 2 + txsFRnd(ri + j) * 3 + fu * 14; St.rect(bx, g + 2 - h, 1.4, h); }
    if (fu < 0.08 && fi < 0.05) for (let j = 0; j < 3; j++) {   // embers glowing in grass just burnt
      const on = Math.sin(t * (5 + 3 * txsFRnd(ri + j + 1)) + j * 2 + i) > 0.1, ex = cx + (j + 0.3 + txsFRnd(ri + j + 6) * 0.5) * cw / 3, ey = g - 2 - txsFRnd(ri + j + 9) * 9;
      if ((0.08 - fu) / 0.08 < txsFRnd(ri + j + 12) * 0.6) continue;
      (on ? Em : Em2).rect(ex, ey, 1.8, 1.4);
    }
    if (fi > 0.02) {
      anyFire = true;
      const fl = 0.5 + 0.5 * Math.sin(t * (9 + 4 * txsFRnd(ri + 1)) + i * 2.1), bx = cx + cw * 0.5, fh = 44 * fi * (0.55 + 0.45 * fl), w = cw * 0.38, tx = bx + wd * fh * 0.4 + Math.sin(t * 7 + i) * 2.5;
      txsFlamePath(Fl[0], bx, g + 4, w, fh, tx); txsFlamePath(Fl[1], bx, g + 4, w * 0.66, fh * 0.68, lerp(bx, tx, 0.68)); txsFlamePath(Fl[2], bx, g + 4, w * 0.38, fh * 0.4, lerp(bx, tx, 0.4));
      for (let j = 0; j < 3; j++) {   // sparks flying up
        const u = txsFWrap(t * (0.8 + 0.4 * txsFRnd(ri + j + 13)) + txsFRnd(ri + j + 14), 1);
        if (u > 0.85) continue;
        Sp.rect(cx + txsFRnd(ri + j + 15) * cw + u * wd * 70 + Math.sin(t * 5 + i + j) * 5, g - 10 - u * 130 * (0.5 + 0.5 * fi), 1.7, 1.7);
      }
    }
  }
  c.fillStyle = C.fr0; c.fill(F0); c.fillStyle = C.fr1; c.fill(F1); c.fillStyle = C.stub; c.fill(St);
  c.fillStyle = '#ff7a26'; c.fill(Em); c.fillStyle = '#8a2a10'; c.fill(Em2);
  if (anyFire) { c.fillStyle = '#e4421a'; c.fill(Fl[0]); c.fillStyle = '#ff9420'; c.fill(Fl[1]); c.fillStyle = '#ffe27a'; c.fill(Fl[2]); c.fillStyle = '#ffd87a'; c.fill(Sp); }
}

// ---- The twister ----
const TXS_TW = { dust: [[160, 142, 112], [110, 70, 46]], top: [[56, 58, 64], [70, 22, 14]], mid: [[92, 90, 90], [204, 74, 22]], bot: [[146, 128, 102], [255, 178, 70]], cap: [[54, 56, 62], [48, 38, 38]],
  lite: [[190, 186, 176], [255, 226, 130]], dark: [[30, 30, 36], [110, 20, 10]] };
const txsTwCol = (k, fk, n, al) => { const C = TXS_TW[k], a = C[0].map((v, i) => lerp(lerp(v, C[1][i], fk), [18, 20, 40][i], 0.35 * n * (1 - fk))); return `rgba(${a.map(Math.round).join(',')},${al === undefined ? 1 : al})`; };
function drawTwister(c, x, h, k, t, n, fire) {
  const K = clamp(+k || 0, 0, 1), fk = fire === true ? 1 : clamp(+fire || 0, 0, 1), g = GROUND, H = Math.max(80, +h || 520), nn = clamp(+n || 0, 0, 1);
  if (K <= 0.01) return;
  const top = g - H, wid = u => (16 + 34 * u + 160 * Math.pow(u, 2.3)) * (0.4 + 0.6 * K);
  const cxu = u => x + Math.sin(u * 2.4 + t * 1.1) * 40 * u * (1 - u) + Math.sin(t * 0.7) * 12 * u + Math.sin(t * 3.1 + u * 9) * 6 * (1 - u);
  const edge = (u, s) => wid(u) / 2 * (1 + 0.08 * Math.sin(u * 23 - t * 9 + s) + 0.05 * Math.sin(u * 51 + t * 14 + s * 2));   // ragged, churning edges
  const NS = 24, al = 0.3 + 0.7 * K, CX = [], WL = [], WR = [];
  for (let i = 0; i <= NS; i++) { const u = i / NS; CX.push(cxu(u)); WL.push(edge(u, 0)); WR.push(edge(u, 1.7)); }   // (worked out once, used by every outline)
  const shape = (wk, dx, u0) => {   // the funnel's outline from height share u0 up (wk = how wide, dx = shifted sideways by that share of its width)
    c.beginPath();
    const i0 = Math.round(u0 * NS);
    for (let i = i0; i <= NS; i++) { const w = WL[i] * wk, y = g - i / NS * H; i > i0 ? c.lineTo(CX[i] - w + dx * w, y) : c.moveTo(CX[i] - w + dx * w, y); }
    for (let i = NS; i >= i0; i--) { const w = WR[i] * wk; c.lineTo(CX[i] + w + dx * w, g - i / NS * H); }
    c.closePath();
  };
  c.save();
  // the funnel: dark at the top, dusty (or burning) lower down, lit on its left side, shady on its right
  const gr = c.createLinearGradient(0, top, 0, g);
  gr.addColorStop(0, txsTwCol('top', fk, nn, al)); gr.addColorStop(0.55, txsTwCol('mid', fk, nn, al * 0.94)); gr.addColorStop(1, txsTwCol('bot', fk, nn, al * 0.88));
  c.fillStyle = gr; shape(1, 0, 0); c.fill();
  c.fillStyle = txsTwCol('lite', fk, nn, 0.22 * al); shape(0.45, -0.42, 0.04); c.fill();
  c.fillStyle = txsTwCol('dark', fk, nn, 0.22 * al); shape(0.35, 0.6, 0.04); c.fill();
  // bands swirling up it (the front half of each turn), light and dark
  const BL = new Path2D(), BD = new Path2D();
  for (let j = 0; j < 14; j++) {
    const v = txsFWrap(j / 14 + t * 0.4, 1), cx = cxu(v), w = edge(v, 0.8) * 0.96, y = g - v * H, P = j % 2 ? BL : BD, ry = 1.5 + w * 0.1;
    P.moveTo(cx + w, y); P.ellipse(cx, y, w, ry, 0, 0, Math.PI * (0.55 + 0.45 * hash(j)));
  }
  c.lineCap = 'round';
  c.lineWidth = 3; c.strokeStyle = txsTwCol('lite', fk, nn, 0.4 * al); c.stroke(BL);
  c.lineWidth = 2.6; c.strokeStyle = txsTwCol('dark', fk, nn, 0.35 * al); c.stroke(BD);
  c.lineCap = 'butt';
  // the cloud it hangs from
  c.fillStyle = txsTwCol('cap', fk, nn, al); c.beginPath();
  const cw2 = 110 + 80 * K;
  for (let j = 0; j < 8; j++) { const u = j / 7 - 0.5, px = cxu(1) + u * cw2 * 2, py = top - 6 + Math.abs(u) * 12 + Math.sin(t * 0.8 + j) * 3, rx = (56 + 22 * Math.cos(u * 3)) * (0.6 + 0.4 * K), ry = 26 + 6 * Math.cos(j); c.moveTo(px + rx, py); c.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); }
  for (let j = 0; j < 5; j++) { const u = j / 4 - 0.5, px = cxu(1) + u * cw2 * 1.3 + 10, py = top - 30 - Math.cos(u * 2.6) * 10 + Math.sin(t * 0.6 + j * 2) * 3, r = (30 + 12 * Math.cos(j * 1.7)) * (0.6 + 0.4 * K); c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2); }   // billows on top
  c.fill();
  c.fillStyle = txsTwCol('top', fk, nn, 0.7 * al); c.beginPath(); c.ellipse(cxu(1), top + 14, wid(1) * 0.7, 12, 0, 0, Math.PI * 2); c.fill();   // where the funnel goes into it
  if (fk > 0.02) {   // the firenado: glowing, flames licking out of it all the way up, embers flung out
    c.globalCompositeOperation = 'lighter';
    for (const u of [0.08, 0.3, 0.55, 0.8]) txsFGlow(c, cxu(u), g - u * H, wid(u) * 0.8 + 50, 80, 0.3 * fk * al, '255,110,30');
    txsFGlow(c, cxu(1), top + 18, cw2 * 1.2, 40, 0.35 * fk * al, '255,100,30');
    c.fillStyle = `rgba(255,220,120,${0.25 * fk * al})`; shape(0.3, -0.1, 0); c.fill();   // its white-hot core
    c.globalCompositeOperation = 'source-over';
    const F = [new Path2D(), new Path2D(), new Path2D()];
    for (let j = 0; j < 18; j++) {
      const u = txsFWrap(j / 18 + t * 0.45, 1), side = j % 2 ? 1 : -1, w = edge(u, side) * 0.85, px = cxu(u) + side * w, py = g - u * H;
      const fh = (16 + 26 * (1 - u * 0.6)) * fk * (0.7 + 0.3 * Math.sin(t * 9 + j * 1.9)), tip = px + side * fh * 0.5;
      txsFlamePath(F[0], px, py, 6 + 4 * (1 - u), fh, tip); txsFlamePath(F[1], px, py, 4 + 2.4 * (1 - u), fh * 0.66, lerp(px, tip, 0.66)); txsFlamePath(F[2], px, py, 2.2 + (1 - u), fh * 0.36, lerp(px, tip, 0.36));
    }
    c.globalAlpha = al; c.fillStyle = '#e8401a'; c.fill(F[0]); c.fillStyle = '#ff9a22'; c.fill(F[1]); c.fillStyle = '#ffe27a'; c.fill(F[2]);
    c.fillStyle = '#ffd27a'; c.beginPath();
    for (let j = 0; j < 14; j++) { const u = txsFWrap(t * 0.6 + j / 14, 1), a = t * 3 + j * 2.1, rr2 = wid(u * 0.7) * 0.5 + u * 70, ex = cxu(u * 0.7) + Math.cos(a) * rr2, ey = g - u * H * 0.7 - 10; c.rect(ex, ey, 2.2, 2.2); }
    c.fill(); c.globalAlpha = 1;
  }
  // things flying round it (in front when they come round the front), dust specks swirling
  c.fillStyle = txsTwCol('dust', fk, nn, 0.8 * al); c.beginPath();
  for (let j = 0; j < 16; j++) { const u = 0.05 + 0.5 * hash(j * 1.7), a = t * (4 - u * 2) + j * 2.4; if (Math.sin(a) < 0) continue; const px = cxu(u) + Math.cos(a) * (edge(u, 0) + 6), py = g - u * H + Math.sin(a) * 4; c.rect(px, py, 2.2, 2.2); }
  c.fill();
  for (let j = 0; j < 5; j++) {
    const hk = 0.1 + j * 0.15, a = t * (3.4 - hk * 1.6) + j * 1.26, cx = cxu(hk), w = wid(hk) / 2 + 14, px = cx + Math.cos(a) * w, py = g - hk * H + Math.sin(a) * w * 0.14 - 6;
    if (Math.sin(a) < -0.3 && K > 0.5) continue;   // (behind the funnel: hidden)
    c.save(); c.translate(px, py); c.rotate(t * (3 + j) + j); c.globalAlpha = al;
    if (j === 0 || j === 3) { fillRR(c, -12, -2.2, 24, 4.4, 1, j ? '#b0926a' : '#8a6440'); c.fillStyle = '#5a4028'; c.fillRect(-12, 1.2, 24, 1); }
    else if (j === 1) { c.strokeStyle = '#9a7a44'; c.lineWidth = 1.3; for (let q = 0; q < 3; q++) { c.beginPath(); c.ellipse(0, 0, 8, 3 + q * 2.4, q, 0, Math.PI * 2); c.stroke(); } }
    else if (j === 2) { fillRR(c, -8, -5.5, 16, 11, 2, '#dcbc62'); c.fillStyle = '#b8984a'; c.fillRect(-8, -2, 16, 1.2); c.fillRect(-8, 2, 16, 1.2); }
    else { fillRR(c, -6, -1.6, 12, 3.2, 1, '#7a5434'); }
    if (fk > 0.3) { c.fillStyle = '#ff9a22'; c.beginPath(); c.moveTo(-4, -2); c.quadraticCurveTo(0, -12, 3, -2); c.closePath(); c.fill(); }
    c.restore();
  }
  // the dust cloud boiling round its foot
  const D = new Path2D();
  for (let j = 0; j < 14; j++) { const a = t * 2.4 + j * 0.45, lv = j % 4, px = cxu(lv * 0.03) + Math.cos(a) * (26 + 26 * K + lv * 6) * (1 - lv * 0.12), py = g - 8 - lv * 11 + Math.sin(a) * 4, r = (13 + 9 * ((j * 7) % 5) / 5 + 7 * K) * (1 - lv * 0.12); D.moveTo(px + r, py); D.arc(px, py, r, 0, Math.PI * 2); }
  D.moveTo(x + 90 * K + 20, g - 4); D.ellipse(x, g - 4, 90 * K + 20, 10, 0, 0, Math.PI * 2);
  c.fillStyle = txsTwCol('dust', fk, nn, 0.5 * al); c.fill(D);
  c.fillStyle = txsTwCol('lite', fk, nn, 0.2 * al); c.save(); c.translate(-4, -5); c.fill(D); c.restore();
  c.restore();
}

// ---- The tornado siren ----
const TXS_SIREN_H = 176;   // the horn's middle above the ground
function txsSirenArt(g, x) {   // the pole, its foot, the cable, the control box (the horn, the light and the lever are live)
  const gy = GROUND, top = gy - TXS_SIREN_H + 10;
  fillRR(g, x - 12, gy - 8, 24, 9, 2, '#9a968e'); g.fillStyle = '#b6b2aa'; g.fillRect(x - 12, gy - 8, 24, 2);
  g.fillStyle = '#868c92'; g.beginPath(); g.moveTo(x - 3.6, gy - 8); g.lineTo(x - 2.4, top); g.lineTo(x + 2.4, top); g.lineTo(x + 3.6, gy - 8); g.closePath(); g.fill();
  g.fillStyle = '#b4bac0'; g.fillRect(x - 2.2, top + 2, 1.3, gy - 10 - top);
  for (let k = 0; k < 5; k++) { g.fillStyle = k % 2 ? '#222' : '#ffcc2a'; g.fillRect(x - 3.6, gy - 32 + k * 4.8, 7.2, 4.8); }   // stripes at the bottom
  g.strokeStyle = '#2a2a2c'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x + 2.6, top + 4); g.lineTo(x + 3.4, gy - 74); g.quadraticCurveTo(x + 4, gy - 71, x + 8, gy - 70); g.stroke();   // the cable
  g.fillStyle = '#4e5258'; g.fillRect(x - 9, top - 2, 18, 5);   // the bracket at the top
  // the control box
  fillRR(g, x + 3, gy - 70, 24, 31, 2.4, '#5e646a'); fillRR(g, x + 5, gy - 68, 20, 27, 1.6, '#767c82');
  g.fillStyle = '#1e1e20'; g.fillRect(x + 6, gy - 67, 18, 7); text(g, 'SIREN', x + 15, gy - 63.3, { size: 4.6, color: '#ffd23f' });
  for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#222' : '#ffcc2a'; g.fillRect(x + 5 + k * 5, gy - 44, 5, 3); }
  circle(g, x + 15, gy - 54, 3.4, '#3e4248');   // the lever's pivot
}
function drawTornadoSiren(c, x, on, t, n) {
  const gy = GROUND, hy = gy - TXS_SIREN_H, nn = clamp(+n || 0, 0, 1);
  txsFStamp(c, 'siren', x, gy, 64, TXS_SIREN_H + 14, 30, TXS_SIREN_H + 8, txsSirenArt);
  // the lever: up when off, pulled down when on (a big red knob)
  const la = on ? 1.05 : -1.05, kx = x + 15 + Math.cos(la) * 14, ky = gy - 54 + Math.sin(la) * 14;
  c.strokeStyle = '#2e3236'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 15, gy - 54); c.lineTo(kx, ky); c.stroke(); c.lineCap = 'butt';
  circle(c, kx, ky, 4.4, '#9a1a10'); circle(c, kx, ky, 3.6, '#e8321e'); circle(c, kx - 1.2, ky - 1.2, 1.2, '#ff9a8a');
  const blink = on && Math.sin(t * 14) > 0;
  circle(c, x + 22, gy - 47, 1.6, on ? (blink ? '#ff4a3a' : '#6a1a14') : '#4ad04a');   // a little lamp on the box
  // the horn on its drum: it turns round when it's on
  const a = on ? t * 2.6 + x * 0.01 : 0.55, ca = Math.cos(a), sa = Math.sin(a), len = 34 * Math.abs(ca) + 4, xm = x + Math.sign(ca || 1) * len, mrx = 2 + 11 * Math.abs(sa);
  const horn = () => {
    c.fillStyle = '#aab0b6'; c.beginPath(); c.moveTo(x + Math.sign(ca || 1) * 5, hy - 5); c.lineTo(xm, hy - 12.5); c.lineTo(xm, hy + 12.5); c.lineTo(x + Math.sign(ca || 1) * 5, hy + 5); c.closePath(); c.fill();
    c.fillStyle = '#868c92'; c.beginPath(); c.moveTo(x + Math.sign(ca || 1) * 5, hy + 1); c.lineTo(xm, hy + 3); c.lineTo(xm, hy + 12.5); c.lineTo(x + Math.sign(ca || 1) * 5, hy + 5); c.closePath(); c.fill();
    c.fillStyle = '#c8ced4'; c.beginPath(); c.ellipse(xm, hy, mrx, 13, 0, 0, Math.PI * 2); c.fill();
    if (sa > 0.05) { c.fillStyle = '#2a2e34'; c.beginPath(); c.ellipse(xm, hy, mrx * 0.72, 9.6, 0, 0, Math.PI * 2); c.fill(); }   // its mouth, when it faces you
  };
  if (sa <= 0) horn();
  fillRR(c, x - 9, hy - 9, 18, 18, 4, '#7e848a'); c.fillStyle = '#9aa0a6'; for (let k = 0; k < 3; k++) c.fillRect(x - 8, hy - 6 + k * 5, 16, 1.6);   // the drum
  if (sa > 0) horn();
  // the red light on top
  const ly = hy - 12;
  c.fillStyle = '#3a3e44'; c.fillRect(x - 4, ly + 1, 8, 2.4);
  c.fillStyle = on ? (blink ? '#ff3a2a' : '#b8281c') : '#6a2420'; c.beginPath(); c.arc(x, ly + 1, 4, Math.PI, 0); c.fill();
  if (on) {
    c.save(); c.globalCompositeOperation = 'lighter';
    if (blink) txsFGlow(c, x, ly - 1, 34, 30, 0.6 + 0.3 * nn, '255,60,40');
    c.restore();
    if (Math.abs(ca) > 0.2) {   // sound waves out of the horn: WOOOO
      c.lineWidth = 2; const d = ca > 0 ? 0 : Math.PI;
      for (let j = 0; j < 3; j++) { const u = txsFWrap(t * 1.5 + j / 3, 1), r = 14 + u * 70; c.strokeStyle = `rgba(255,255,255,${(1 - u) * 0.6 * Math.abs(ca)})`; c.beginPath(); c.arc(xm, hy, r, d - 0.55, d + 0.55); c.stroke(); }
    }
  }
}

// ---- The lasso ----
function txsRope(c, lw) {   // stroke the current path as a rope: dark edge, tan rope, light twist
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#5a3a1c'; c.lineWidth = lw + 1.4; c.stroke();
  c.strokeStyle = '#c8954e'; c.lineWidth = lw; c.stroke();
  c.setLineDash([2, 3.4]); c.strokeStyle = '#ecc888'; c.lineWidth = lw * 0.45; c.stroke(); c.setLineDash([]);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
function drawLasso(c, x0, y0, x1, y1, k, t) {
  const K = clamp(+k || 0, 0, 1), tight = K >= 0.999, d = Math.hypot(x1 - x0, y1 - y0), dir = x1 >= x0 ? 1 : -1;
  const rx = tight ? 10 : 12, ry = tight ? 6.5 : 5, spin = tight ? Math.PI : t * 16, tilt = tight ? 0 : Math.sin(t * 9) * 0.2;
  // the knot runs round the loop while it spins; the rope goes to it
  const kx = tight ? x1 - dir * rx : x1 + Math.cos(spin) * rx, ky = tight ? y1 : y1 + Math.sin(spin) * ry;
  const sag = tight ? 2 : (1 - K * 0.7) * Math.min(60, d * 0.22) + 4, mx = (x0 + kx) / 2 + Math.sin(t * 11) * 3 * (1 - K), my = (y0 + ky) / 2 + sag + Math.sin(t * 7) * 4 * (1 - K);
  c.save();
  c.beginPath(); c.ellipse(x1, y1, rx, ry, tilt, Math.PI, Math.PI * 2); txsRope(c, 1.6);   // the back of the loop
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, kx, ky); txsRope(c, 2);   // the rope
  c.beginPath(); c.ellipse(x1, y1, rx, ry, tilt, 0, Math.PI); txsRope(c, 2);   // the front of the loop
  circle(c, kx, ky, 2.6, '#8a5a2a'); circle(c, kx - 0.6, ky - 0.6, 1.2, '#e0b878');   // the knot
  c.restore();
}
