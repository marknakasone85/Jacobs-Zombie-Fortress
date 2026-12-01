'use strict';
// THE FOREST (Part 2: the Forest Fort): a deep green pine-and-oak forest at dusk. It hooks into THEMES like js/themes.js.
// An orange-pink sky, blue-green mountains, three layers of trees, ferns, mushrooms, mossy rocks and fallen logs,
// a dirt path, a little mist, and fireflies (worked out from the clock, so nothing is sent over Wi-Fi).
// The middle of the map (FOREST_CALM, where the fort stands) only gets small things, so walls, towers and traps read clearly.

const FOREST_CALM = [0, 1160];   // the fort (one-sided since v0.8: the generator at 300, the outer wall at 1080)
const forestCalm = x => x > FOREST_CALM[0] && x < FOREST_CALM[1];
// A pine: a trunk and four layers of branches. base = where it meets the ground, h = how tall.
function forestPine(c, x, base, h, col, trunk) {
  const w = h * 0.36;
  c.fillStyle = trunk || col; c.fillRect(x - h * 0.03, base - h * 0.2, h * 0.06, h * 0.2);
  for (let i = 0; i < 4; i++) {
    const t = i / 4, y = base - h * 0.14 - t * h * 0.66, ww = w * (1 - t * 0.62);
    poly(c, [x - ww, y, x - ww * 0.35, y - h * 0.05, x, y - h * 0.3, x + ww * 0.35, y - h * 0.05, x + ww, y], col);
  }
}
// A round leafy oak, or a birch (birch = the colour of its white trunk with black marks; hazier far away).
function forestOak(c, x, base, h, col, trunk, birch) {
  c.fillStyle = birch || trunk; c.fillRect(x - h * 0.045, base - h * 0.5, h * 0.09, h * 0.5);
  if (birch) { c.fillStyle = '#2a2622'; for (let k = 0; k < 4; k++) c.fillRect(x - h * 0.045, base - h * (0.12 + k * 0.1), h * 0.05, h * 0.015); }
  circle(c, x, base - h * 0.64, h * 0.27, col); circle(c, x - h * 0.2, base - h * 0.52, h * 0.2, col);
  circle(c, x + h * 0.21, base - h * 0.55, h * 0.22, col); circle(c, x + h * 0.02, base - h * 0.84, h * 0.19, col);
}
function forestFern(c, x, s, sway) {
  c.strokeStyle = '#3f7a3a'; c.lineWidth = 2; c.lineCap = 'round';
  for (let k = -2; k <= 2; k++) {
    const a = -Math.PI / 2 + k * 0.42 + sway * 0.08, len = (16 - Math.abs(k) * 3) * s, ex = x + Math.cos(a) * len, ey = GROUND - 12 + Math.sin(a) * len;
    c.beginPath(); c.moveTo(x, GROUND - 12); c.quadraticCurveTo(x + Math.cos(a) * len * 0.5 + k * 2, ey + len * 0.2, ex, ey); c.stroke();
  }
  c.lineCap = 'butt';
}
function forestShroom(c, x, s) {
  c.fillStyle = '#efe6d2'; c.fillRect(x - 2 * s, GROUND - 13 - 7 * s, 4 * s, 7 * s);
  c.fillStyle = '#d8402e'; c.beginPath(); c.ellipse(x, GROUND - 13 - 7 * s, 7 * s, 5 * s, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#fff4e4'; circle(c, x - 3 * s, GROUND - 15 - 8 * s, 1.2 * s); circle(c, x + 2.5 * s, GROUND - 14 - 9 * s, 1 * s);
}
function forestRock(c, x, s) {
  c.fillStyle = '#6a7068'; c.beginPath(); c.ellipse(x, GROUND - 12, 22 * s, 14 * s, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#4f8a3c'; c.beginPath(); c.ellipse(x - 4 * s, GROUND - 12 - 10 * s, 15 * s, 6 * s, -0.1, Math.PI, 0); c.fill();   // moss on top
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.ellipse(x + 8 * s, GROUND - 18 * s, 6 * s, 3 * s, 0.4, 0, Math.PI * 2); c.fill();
}
function forestLog(c, x, s) {
  fillRR(c, x - 46 * s, GROUND - 12 - 18 * s, 92 * s, 18 * s, 8 * s, '#6a4a2c');
  c.fillStyle = '#4f8a3c'; fillRR(c, x - 30 * s, GROUND - 12 - 20 * s, 40 * s, 6 * s, 3 * s, '#4f8a3c');
  circle(c, x + 46 * s, GROUND - 12 - 9 * s, 9 * s, '#c8a070'); circle(c, x + 46 * s, GROUND - 12 - 9 * s, 5 * s, '#a8804e');   // the cut end with its rings
  c.strokeStyle = '#4a3220'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 30 * s, GROUND - 12 - 9 * s); c.lineTo(x + 20 * s, GROUND - 12 - 8 * s); c.stroke();
}

THEMES.forest = {
  fog: [255, 190, 170, 0.08],
  bg(bg, L, r) {
    bg.clouds = Array.from({ length: 6 }, () => ({ x: r() * (W + 500) - 250, y: 60 + r() * 150, w: 120 + r() * 200 }));
    bg.far = []; for (let x = -40; x < L.worldW * 0.15 + W + 200; x += 16 + r() * 18) bg.far.push({ x, h: 60 + r() * 50 });
    bg.mid = []; for (let x = -60; x < L.worldW * 0.32 + W + 200; x += 46 + r() * 60) bg.mid.push({ x, h: 110 + r() * 80, oak: r() < 0.35, birch: r() < 0.15 });
    bg.big = []; for (let x = 40; x < L.worldW - 40; x += 230 + r() * 220) if (!forestCalm(x)) bg.big.push({ x, h: 260 + r() * 120, oak: r() < 0.4 });
    bg.floor = [];
    for (let x = 30; x < L.worldW - 30; x += 40 + r() * 90) {
      const calm = forestCalm(x), k = r();
      bg.floor.push({ x, s: 0.7 + r() * 0.6, kind: calm ? (k < 0.6 ? 'fern' : 'shroom') : k < 0.4 ? 'fern' : k < 0.6 ? 'shroom' : k < 0.82 ? 'rock' : 'log' });
    }
  },
  backdrop(c, L, camX, bg) {
    const g = c.createLinearGradient(0, 0, 0, GROUND);   // dusk: deep blue up high, pink, then orange at the horizon
    g.addColorStop(0, '#2c355f'); g.addColorStop(0.42, '#8a5a86'); g.addColorStop(0.72, '#e07a6a'); g.addColorStop(1, '#f6b05e');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const sx = 640 - camX * 0.02; glow(c, sx, 330, 240, '255,190,120', 0.55); circle(c, sx, 330, 34, '#ffd89a');
    c.fillStyle = 'rgba(255,190,190,0.35)';
    for (const cl of bg.clouds) { const x = ((cl.x - camX * 0.03 + G.t * 4) % (W + 500) + W + 500) % (W + 500) - 250; fillRR(c, x, cl.y, cl.w, 7, 4, 'rgba(255,196,196,0.35)'); fillRR(c, x + cl.w * 0.2, cl.y - 6, cl.w * 0.5, 7, 4, 'rgba(255,214,200,0.3)'); }
    ridge(c, camX, 0.03, 300, 46, 0.004, '#6a6f9a', 1);   // far mountains, blue-green with the evening haze
    ridge(c, camX, 0.06, 340, 34, 0.007, '#4f6f84', 2);
    const fo = camX * 0.15;   // a far wall of small pines
    for (const t of bg.far) { const x = t.x - fo; if (x > -40 && x < W + 40) forestPine(c, x, GROUND - 46, t.h, '#2f5a5a'); }
    c.fillStyle = '#2f5a5a'; c.fillRect(0, GROUND - 50, W, 50);
    const mo = camX * 0.32;   // a nearer layer of pines, oaks and birches
    for (const t of bg.mid) {
      const x = t.x - mo; if (x < -100 || x > W + 100) continue;
      if (t.oak || t.birch) forestOak(c, x, GROUND - 24, t.h, t.birch ? '#2c5a44' : '#24503e', '#2a3a2e', t.birch && '#8f9c92'); else forestPine(c, x, GROUND - 24, t.h, '#1f4a3a', '#2a3226');
    }
    c.fillStyle = '#1f4a3a'; c.fillRect(0, GROUND - 28, W, 28);
    const mist = c.createLinearGradient(0, GROUND - 90, 0, GROUND - 10);   // evening mist between the trees
    mist.addColorStop(0, 'rgba(255,200,200,0)'); mist.addColorStop(1, 'rgba(255,210,200,0.28)');
    c.fillStyle = mist; c.fillRect(0, GROUND - 90, W, 80);
  },
  back(c, L, camX, bg, x0, x1, vis) {
    for (const t of bg.big) if (vis(t.x, 160)) {   // big trees close by (never in the middle, where the fort is)
      if (t.oak) forestOak(c, t.x, GROUND - 6, t.h, '#2e6a3c', '#4a3424', ''); else forestPine(c, t.x, GROUND - 6, t.h, '#245a3a', '#4a3424');
    }
    c.fillStyle = '#3f7a34'; c.fillRect(x0, GROUND - 14, x1 - x0, 14);   // the forest floor: grass and moss
    c.fillStyle = '#5a9a40'; for (let gx = Math.floor(x0 / 7) * 7; gx < x1; gx += 7) { const h = 3 + hash(gx) * 7; c.fillRect(gx, GROUND - 14 - h, 2, h); }
    for (const f of bg.floor) {
      if (!vis(f.x, 60)) continue;
      if (f.kind === 'fern') forestFern(c, f.x, f.s, Math.sin(G.t * 1.3 + f.x));
      else if (f.kind === 'shroom') forestShroom(c, f.x, f.s);
      else if (f.kind === 'rock') forestRock(c, f.x, f.s);
      else forestLog(c, f.x, f.s);
    }
    c.fillStyle = '#7a5a3a'; c.fillRect(x0, GROUND, x1 - x0, 14);   // the dirt path, with fallen leaves
    c.fillStyle = '#9a7650'; c.fillRect(x0, GROUND, x1 - x0, 2);
    c.fillStyle = '#4e3a26'; c.fillRect(x0, GROUND + 14, x1 - x0, H - GROUND);
    for (let sx = Math.floor(x0 / 26) * 26; sx < x1; sx += 26) {
      const k = hash(sx);
      if (k > 0.45) { c.fillStyle = k > 0.8 ? '#c86a2a' : k > 0.62 ? '#d8a030' : '#8a4a2a'; c.beginPath(); c.ellipse(sx + hash(sx * 3) * 18, GROUND + 6 + hash(sx * 7) * 50, 3, 1.6, k * 6, 0, Math.PI * 2); c.fill(); }
    }
  },
  front(c, L, camX) {   // fireflies: brighter as night falls (this is drawn over the dark of night)
    const n = IS_TOUCH ? 22 : 40, span = VW + 60, k = 0.35 + 0.65 * (G.night || 0);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const x = camX + ((((hash(i) * span + G.t * (6 + hash(i + 3) * 10) + Math.sin(G.t * 0.7 + i) * 30) % span) + span) % span) - 30;
      const y = 180 + hash(i + 7) * 270 + Math.sin(G.t * (0.8 + hash(i + 9)) + i * 2) * 22;
      const blink = Math.max(0, Math.sin(G.t * (1.4 + hash(i + 2) * 1.6) + i * 4)) * k;
      if (blink < 0.05) continue;
      glow(c, x, y, 12, '220,255,120', 0.45 * blink); circle(c, x, y, 1.6, `rgba(250,255,190,${blink})`);
    }
    c.restore();
  },
};
