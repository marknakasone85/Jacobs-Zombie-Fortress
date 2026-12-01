'use strict';
// THE DAM (v0.18, fort 4): a fort on the river bank right below a giant concrete dam. It hooks into THEMES like js/volcano.js.
//   backdrop  a clear evening sky with soft clouds. On the LEFT the giant curved concrete dam, set between two green hills
//             with pines: the reservoir glints above its crest, spillway chutes run down its face, a road with lamps and a
//             control house along the top. Pylons carry the power away over the hills on the right. The lamps and windows
//             light up at night. If js/fort.js has floodFlow() (0..1), white water pours down the chutes while it's > 0.
//   back      the river bank under the fort (grass, a gravel path, pines behind the keep), the bank's concrete edge
//             (DAM_BANK), then the DRY RIVERBED: wet sand, pebbles, puddles, reeds on the far bank, rocks, a tyre, driftwood,
//             an old upside-down rowboat, and big pylons far off on the right. Nothing tall in the fort (DAM_CALM).
//   front     low mist drifting over the ground, fine spray and moths fluttering (worked out from the clock: nothing to keep
//             or send).
// The floodgate lever, the spillway outlet and the flood itself are in js/fortart.js (drawFloodLever, drawSpillway, drawFlood).

const DAM_CALM = [420, 1300];          // the fort: only small things here (so walls, towers and traps read clearly)
const DAM_BANK = 1294;                 // the river bank's concrete edge: the dry riverbed starts right of it
const DAM_AT = [300, 0.04];            // the big dam in the backdrop: its middle x (backdrop pixels), parallax
const DAM_TOP = 192, DAM_HW = 214;     // its crest: y at both ends (it sags 10 px in the middle), half its width
const DAM_FOOT = 422;                  // the bottom of its face (the near hills in front always cover it from here down)
const DAM_SKY = [[0, [44, 70, 134], [16, 20, 52]], [0.42, [96, 126, 188], [30, 38, 82]], [0.7, [208, 164, 178], [56, 54, 100]],
  [0.88, [250, 198, 146], [80, 68, 108]], [1, [255, 224, 170], [100, 82, 112]]];   // [where, day, night] (the land gets a dark wash at night)
// The hills on both sides (their top edge, x from the dam's middle; everything below it is hill). The dam's ends are set
// into them, so each hill's inner slope runs down along the dam's side.
const DAM_LEFT = [[-640, 160], [-500, 128], [-410, 112], [-330, 126], [-270, 150], [-232, 176], [-216, 196], [-204, 244], [-186, 304], [-164, 376], [-140, 452]];
const DAM_RIGHT = [[140, 452], [164, 376], [186, 304], [204, 244], [216, 196], [236, 166], [272, 152], [318, 158], [370, 188],
  [424, 232], [486, 276], [560, 308], [660, 332], [800, 346], [980, 356], [1200, 362]];
const DAM_FAR = [[-640, 240], [-470, 140], [-400, 112], [-330, 128], [-250, 92], [-170, 118], [-90, 84], [-10, 110], [70, 78], [150, 104],
  [236, 90], [316, 120], [400, 150], [480, 196], [600, 262], [760, 330], [900, 360]];   // hazy mountains behind the reservoir
const DAM_CHUTES = [-50, -8, 34];      // the spillway chutes down its face (x from the middle)
const DAM_LIP = 318;                   // where they end: a ski-jump lip that throws the water out
const DAM_LAMPS = [-140, -96, -52, 12, 56, 100, 144, 188];   // lamps along the road on top (x from the middle)
const DAM_PYLONS = [[290, 162, 28], [384, 204, 34], [480, 278, 42], [604, 330, 52], [764, 358, 62], [956, 372, 72]];   // [x from the middle, foot y, height]
const DM_DASH = [10, 14], DM_NODASH = [];
const DM_SUNGLOW = [[150, 0.05], [104, 0.08], [70, 0.12], [44, 0.18]];   // the sun's glow: [radius, how bright]
const damFlow = () => (typeof floodFlow === 'function' ? clamp(+floodFlow() || 0, 0, 1) : 0);
const dmFrac = v => v - Math.floor(v);
const dmCrest = x => DAM_TOP + 10 * (1 - x * x / (DAM_HW * DAM_HW));   // the crest's y at x from the dam's middle
const dmMix = (a, b, k) => `rgb(${Math.round(lerp(a[0], b[0], k))},${Math.round(lerp(a[1], b[1], k))},${Math.round(lerp(a[2], b[2], k))})`;
let DM_GL = null, DM_GLC = null;
function dmGlow(c, x, y, r, a, warm) {   // a soft round light (one cached radial gradient, scaled; 'lighter' is the caller's)
  if (DM_GLC !== c) {
    DM_GL = [false, true].map(w => { const gr = c.createRadialGradient(0, 0, 0, 0, 0, 1); const col = w ? '255,214,140' : '255,90,70'; gr.addColorStop(0, `rgba(${col},1)`); gr.addColorStop(0.35, `rgba(${col},0.4)`); gr.addColorStop(1, `rgba(${col},0)`); return gr; });
    DM_GLC = c;
  }
  c.save(); c.translate(x, y); c.scale(r, r); c.globalAlpha = a; c.fillStyle = DM_GL[warm ? 1 : 0]; c.fillRect(-1, -1, 2, 2); c.restore();
}
function dmChainY(ch, x) {   // a hill's top edge at x (from the dam's middle)
  if (x <= ch[0][0]) return ch[0][1];
  for (let i = 1; i < ch.length; i++) if (x <= ch[i][0]) { const a = ch[i - 1], b = ch[i]; return lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0])); }
  return ch[ch.length - 1][1];
}

// ---- Far away (screen space) ----------------------------------------------------------------------------------------
// A soft evening cloud: shady puffs underneath, lit puffs on top, a flat bottom.
const DM_PUFF = [[0, 0, 15], [17, -9, 19], [38, -5, 16], [55, 1, 11], [-14, 4, 9]];
function dmCloud(c, x, y, s, lit, shade) {
  for (let pass = 0; pass < 2; pass++) {
    c.fillStyle = pass ? lit : shade; c.beginPath();
    for (const [dx, dy, r] of DM_PUFF) { const px = x + dx * s, py = y + (dy + (pass ? 0 : 4)) * s, pr = r * s; c.moveTo(px + pr, py); c.arc(px, py, pr, 0, Math.PI * 2); }
    c.rect(x - 14 * s, y + (pass ? 0 : 4) * s, 70 * s, 9 * s);
    c.fill();
  }
}
// One of the hills the dam is set into (filled below its top edge; the lit colour shows as a rim along the top).
function dmHill(c, ch, X, lit, shade) {
  for (let pass = 0; pass < 2; pass++) {
    const dy = pass ? 7 : 0;
    c.fillStyle = pass ? shade : lit; c.beginPath(); c.moveTo(X + ch[0][0], DAM_FOOT);
    for (const p of ch) c.lineTo(X + p[0], Math.min(p[1] + dy, DAM_FOOT));
    c.lineTo(X + ch[ch.length - 1][0], DAM_FOOT); c.closePath(); c.fill();
  }
}
// Little pines on the hills (made once in bg: [x from the dam's middle, foot y, height]), all in one path, lit on the right.
function dmHillPines(c, list, X) {
  for (let pass = 0; pass < 2; pass++) {
    c.fillStyle = pass ? '#3f6f4c' : '#2a5040'; c.beginPath();
    for (const [x, y, h] of list) {
      const px = X + x, w = h * 0.34;
      if (px < -20 || px > W + 60) continue;
      if (pass) { c.moveTo(px, y - h); c.lineTo(px + w * 0.7, y - h * 0.45); c.lineTo(px + w * 0.45, y - h * 0.45); c.lineTo(px + w, y); c.lineTo(px, y); }
      else { c.moveTo(px - w, y); c.lineTo(px - w * 0.45, y - h * 0.45); c.lineTo(px - w * 0.7, y - h * 0.45); c.lineTo(px, y - h); c.lineTo(px + w * 0.7, y - h * 0.45); c.lineTo(px + w * 0.45, y - h * 0.45); c.lineTo(px + w, y); }
      c.closePath();
    }
    c.fill();
  }
}
// A steel lattice pylon, h tall, its feet at y foot (backdrop and world). Its wires hang from dmWireX/dmWireY.
function dmPylon(c, x, foot, h, col) {
  const lw = Math.max(0.8, h / 60), top = foot - h, wb = h * 0.2, wt = h * 0.05, yt = foot - h * 0.86, n = 6;
  c.strokeStyle = col; c.lineWidth = lw * 1.6; c.beginPath();
  c.moveTo(x - wb, foot); c.lineTo(x - wt, yt); c.lineTo(x, top); c.lineTo(x + wt, yt); c.lineTo(x + wb, foot);
  for (const [f, aw] of [[0.8, 0.3], [0.62, 0.22]]) { c.moveTo(x - h * aw, foot - h * f); c.lineTo(x + h * aw, foot - h * f); }
  c.stroke();
  c.lineWidth = lw * 0.7; c.beginPath();
  for (let i = 0; i < n; i++) {
    const ya = foot - i * (foot - yt) / n, yb = foot - (i + 1) * (foot - yt) / n, wa = lerp(wb, wt, i / n), wq = lerp(wb, wt, (i + 1) / n);
    c.moveTo(x - wa, ya); c.lineTo(x + wq, yb); c.moveTo(x + wa, ya); c.lineTo(x - wq, yb); c.moveTo(x - wq, yb); c.lineTo(x + wq, yb);
  }
  for (const [f, aw] of [[0.8, 0.3], [0.62, 0.22]]) { c.moveTo(x - h * aw, foot - h * f); c.lineTo(x - wt * 1.4, foot - h * (f - 0.07)); c.moveTo(x + h * aw, foot - h * f); c.lineTo(x + wt * 1.4, foot - h * (f - 0.07)); }
  c.stroke();
}
// Where a pylon's 4 wires hang from (k = 0..3), and a sagging wire from one pylon to the next (added to the current path).
const dmWireX = (x, h, k) => x + (k & 1 ? 1 : -1) * h * (k < 2 ? 0.3 : 0.22);
const dmWireY = (foot, h, k) => foot - h * (k < 2 ? 0.8 : 0.62) + h * 0.05;
function dmWires(c, ax, af, ah, bx, bf, bh) {
  const sag = Math.abs(bx - ax) * 0.06;
  for (let k = 0; k < 4; k++) {
    const x0 = dmWireX(ax, ah, k), y0 = dmWireY(af, ah, k), x1 = dmWireX(bx, bh, k), y1 = dmWireY(bf, bh, k);
    c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1);
  }
}
// The reservoir, glimpsed above the dam's crest (drawn before the dam, so only its far part shows): sky in it, glints.
function dmLake(c, X, t, n) {
  const y0 = DAM_TOP - 26, y1 = DAM_TOP + 14;
  c.fillStyle = n > 0.5 ? '#5c6890' : '#b2bad6'; c.fillRect(X - 330, y0, 660, y1 - y0);
  c.fillStyle = n > 0.5 ? '#46527a' : '#93a2c8'; c.fillRect(X - 330, y0 + 9, 660, y1 - y0 - 9);
  c.fillStyle = '#4e6a6a'; c.fillRect(X - 330, y0 - 1, 660, 2.5);   // the far shore
  c.fillStyle = n > 0.5 ? 'rgba(255,240,200,0.4)' : 'rgba(255,246,228,0.75)';   // glints
  for (let i = 0; i < 14; i++) {
    const x = X - 300 + hash(i * 1.7) * 600 + Math.sin(t * 0.5 + i) * 6, y = y0 + 3 + hash(i * 2.3) * 20, w = 6 + hash(i * 3.1) * 18;
    if (Math.sin(t * 1.3 + i * 2.1) > -0.3) c.fillRect(x, y, w, 1.3);
  }
}
// The giant concrete dam: X = its middle, fl = how hard the floodgates pour (white water down the chutes).
const DAM_SHADE = [[-1, '#8c8d93'], [-0.62, '#9e9d9c'], [-0.28, '#b0ada7'], [0.08, '#bfbab1'], [0.42, '#cbc4b7'], [0.74, '#c2baab']];   // the face's shading, left to right (stepped, no gradient: [from u, colour])
const DAM_HAZE = [[300, 0.1], [340, 0.18], [376, 0.28], [404, 0.4]];   // evening mist gathering at its foot: [from y, how thick]
function dmDam(c, X, t, fl) {
  const hw = DAM_HW, bot = DAM_FOOT, bw = 150, hwAt = y => hw - (hw - bw) * (y - DAM_TOP) / (bot - DAM_TOP);
  // the face (a curved wall: in shade on the left, the low sun on the right), as upright strips of flat colour
  for (let i = 0; i < DAM_SHADE.length; i++) {
    const u0 = DAM_SHADE[i][0], u1 = i + 1 < DAM_SHADE.length ? DAM_SHADE[i + 1][0] : 1;
    c.fillStyle = DAM_SHADE[i][1]; c.beginPath(); c.moveTo(X + u0 * hw, dmCrest(u0 * hw));
    for (let u = u0 + 0.1; u < u1; u += 0.1) c.lineTo(X + u * hw, dmCrest(u * hw));
    c.lineTo(X + u1 * hw, dmCrest(u1 * hw)); c.lineTo(X + u1 * bw, bot); c.lineTo(X + u0 * bw, bot); c.closePath(); c.fill();
  }
  c.strokeStyle = 'rgba(76,74,72,0.24)'; c.lineWidth = 1; c.beginPath();   // the lifts (sagging like the crest) and the blocks
  for (let k = 1; k < 11; k++) {
    let on = false;
    for (let x = -hw; x <= hw; x += 24) {
      const y = dmCrest(x) + k * 22 + k * 0.9 * (1 - x * x / (hw * hw)), e = hwAt(y) - 1;
      if (x < -e || x > e) { on = false; continue; }
      if (on) c.lineTo(X + x, y); else { c.moveTo(X + Math.max(x, -e), y); on = true; }
    }
  }
  for (let j = -6; j <= 6; j++) { c.moveTo(X + j * 32, dmCrest(j * 32)); c.lineTo(X + j * 32 * bw / hw, bot); }
  c.stroke();
  c.fillStyle = 'rgba(62,66,66,0.15)';   // damp streaks down the face
  for (let i = 0; i < 12; i++) {
    const x = (hash(i * 3.31) - 0.5) * 2 * (bw - 14);
    if (Math.abs(x - DAM_CHUTES[0]) < 18 || Math.abs(x - DAM_CHUTES[1]) < 18 || Math.abs(x - DAM_CHUTES[2]) < 18) continue;
    const w = 3 + hash(i * 5.7) * 6, len = 40 + hash(i * 7.9) * 150;
    c.fillRect(X + x, dmCrest(x) + 4, w, len); c.fillRect(X + x + w * 0.25, dmCrest(x) + 4 + len, w * 0.5, Math.max(0, Math.min(len * 0.3, bot - dmCrest(x) - 4 - len)));
  }
  // the spillway chutes: a channel (lit wall on the left, shady on the right) ending in a ski-jump lip
  const b = DAM_LIP;
  for (const cx of DAM_CHUTES) {
    const top = dmCrest(cx) + 2, x = X + cx;
    poly(c, [x - 9, top, x + 9, top, x + 11, b, x - 11, b], '#9d998f');
    poly(c, [x - 9, top, x - 6, top, x - 8, b, x - 11, b], '#c9c3b6');
    poly(c, [x + 1, top, x + 9, top, x + 11, b, x + 2, b], '#827e76');
    poly(c, [x + 6, top, x + 9, top, x + 11, b, x + 8, b], '#5f5c57');
    c.fillStyle = '#a19c91'; c.beginPath(); c.moveTo(x - 14, b - 3); c.quadraticCurveTo(x, b + 9, x + 14, b - 3); c.lineTo(x + 14, b + 3); c.quadraticCurveTo(x, b + 13, x - 14, b + 3); c.closePath(); c.fill();
    c.fillStyle = 'rgba(62,66,66,0.2)'; c.fillRect(x - 5, b + 6, 10, 60);
    if (fl > 0.02) {   // white water rushing down, thrown off the lip in a plume that falls to the foot
      const ww = 4 + 4 * fl;
      c.fillStyle = `rgba(236,247,255,${(0.6 + 0.4 * fl).toFixed(3)})`; c.beginPath();
      c.moveTo(x - ww * 0.8, top); c.lineTo(x + ww * 0.8, top); c.lineTo(x + ww, b); c.lineTo(x - ww, b); c.closePath(); c.fill();
      c.setLineDash(DM_DASH); c.lineDashOffset = -t * 190; c.strokeStyle = 'rgba(140,196,222,0.9)'; c.lineWidth = 1.3; c.beginPath();
      c.moveTo(x - 2.5, top); c.lineTo(x - 3.2, b); c.moveTo(x + 2.5, top + 7); c.lineTo(x + 3.2, b); c.stroke(); c.setLineDash(DM_NODASH);
      c.fillStyle = `rgba(240,248,255,${(0.75 * fl).toFixed(3)})`; c.beginPath();
      c.moveTo(x - ww, b); c.quadraticCurveTo(x + 6, b - 8, x + 26 * fl + 6, b + 30); c.quadraticCurveTo(x + 30 * fl + 10, b + 70, x + 34 * fl + 6, bot);
      c.lineTo(x + 6 - 8 * fl, bot); c.quadraticCurveTo(x + 8, b + 50, x - ww, b + 4); c.closePath(); c.fill();
      c.fillStyle = `rgba(250,252,255,${(0.6 * fl).toFixed(3)})`; c.beginPath();
      for (let i = 0; i < 8; i++) {
        const ph = dmFrac(t * 0.9 + i / 8), px = x + 10 + 26 * fl + (hash(i * 2.9) - 0.5) * 22 + ph * 10, py = b + 20 + ph * 80, r = (3 + 7 * ph) * fl;
        c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2);
      }
      c.fill();
    } else { c.fillStyle = 'rgba(66,68,66,0.35)'; c.fillRect(x - 1.5, top, 3, b - top); }
  }
  // haze: evening mist gathering in the valley at its foot (thicker lower down)
  c.fillStyle = '#c4c4dc';
  for (const [y0, a] of DAM_HAZE) {
    c.globalAlpha = a; c.beginPath(); c.moveTo(X - hwAt(y0), y0); c.lineTo(X + hwAt(y0), y0); c.lineTo(X + bw, bot); c.lineTo(X - bw, bot); c.closePath(); c.fill();
  }
  c.globalAlpha = 1;
  // The road along the top: its side, the kerb catching the light, a railing, gate houses over the chutes, lamps, the control house.
  c.fillStyle = '#7a766f'; c.beginPath();
  for (let x = -hw; x <= hw; x += 24) c.lineTo(X + x, dmCrest(x) - 5);
  for (let x = hw; x >= -hw; x -= 24) c.lineTo(X + x, dmCrest(x) + 4);
  c.closePath(); c.fill();
  c.strokeStyle = '#e8e1d4'; c.lineWidth = 1.6; c.beginPath();
  for (let x = -hw; x <= hw; x += 24) c.lineTo(X + x, dmCrest(x) - 5);
  c.stroke();
  c.strokeStyle = '#5e5a55'; c.lineWidth = 1; c.beginPath();
  for (let x = -hw; x <= hw; x += 24) c.lineTo(X + x, dmCrest(x) - 10);
  for (let x = -hw + 4; x < hw; x += 8) { c.moveTo(X + x, dmCrest(x) - 10); c.lineTo(X + x, dmCrest(x) - 5); }
  c.stroke();
  for (const cx of DAM_CHUTES) {
    const y = dmCrest(cx), x = X + cx;
    fillRR(c, x - 14, y - 21, 28, 16, 2, '#cbc4b7'); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x + 7, y - 21, 7, 16);
    poly(c, [x - 16, y - 20, x - 11, y - 27, x + 11, y - 27, x + 16, y - 20], '#5f8592');
    c.fillStyle = '#3c4a52'; c.fillRect(x - 4, y - 15, 8, 10);
  }
  c.strokeStyle = '#4e4b47'; c.lineWidth = 1.2; c.beginPath();
  for (const lx of DAM_LAMPS) { const y = dmCrest(lx); c.moveTo(X + lx, y - 5); c.lineTo(X + lx, y - 25); c.lineTo(X + lx + 4, y - 26); }
  c.stroke();
  c.fillStyle = '#e8e2d0'; for (const lx of DAM_LAMPS) c.fillRect(X + lx + 2.5, dmCrest(lx) - 27, 4, 2.4);
  const hx = X - 186, hy = dmCrest(-186);   // the control house (and its aerial)
  fillRR(c, hx - 20, hy - 33, 40, 29, 2, '#d2cbbd'); c.fillStyle = 'rgba(0,0,0,0.13)'; c.fillRect(hx + 10, hy - 33, 10, 29);
  poly(c, [hx - 23, hy - 32, hx - 16, hy - 40, hx + 16, hy - 40, hx + 23, hy - 32], '#8a4e3e');
  c.fillStyle = '#39454e'; for (const wx of [-14, -4, 6]) c.fillRect(hx + wx, hy - 26, 7, 8);
  c.strokeStyle = '#4e4b47'; c.beginPath(); c.moveTo(hx + 12, hy - 40); c.lineTo(hx + 12, hy - 58); c.moveTo(hx + 8, hy - 52); c.lineTo(hx + 16, hy - 52); c.stroke();
}
// The lights on the dam (after the dark wash of night): the road's lamps, the control house's windows, the gate houses.
function dmDamLights(c, X, t, n) {
  if (n < 0.05) return;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const lx of DAM_LAMPS) {
    const x = X + lx + 4.5, y = dmCrest(lx) - 25;
    dmGlow(c, x, y + 3, 14, 0.5 * n, true);
    c.globalAlpha = n; circle(c, x, y, 1.8, '#fff2c4');
  }
  const hx = X - 186, hy = dmCrest(-186);
  c.globalAlpha = 0.85 * n; c.fillStyle = '#ffcf6a';
  for (const wx of [-14, -4, 6]) if (hash(wx + 3) < 0.8 || Math.sin(t * 0.7) > 0) c.fillRect(hx + wx, hy - 26, 7, 8);
  for (const cx of DAM_CHUTES) c.fillRect(X + cx - 4, dmCrest(cx) - 15, 8, 10);
  dmGlow(c, hx - 4, hy - 22, 30, 0.3 * n, true);
  const on = Math.sin(t * 3) > 0.2;   // a red light on the aerial
  c.globalAlpha = on ? n : 0.3 * n; circle(c, hx + 12, hy - 59, 1.8, '#ff5a4a');
  c.restore();
}

// ---- Close by (world space) -----------------------------------------------------------------------------------------
// A pine (behind the keep): two layers of branches, lit on the right.
function dmPine(c, x, base, h) {
  c.fillStyle = '#4a3424'; c.fillRect(x - h * 0.03, base - h * 0.2, h * 0.06, h * 0.2);
  for (let i = 0; i < 4; i++) {
    const f = i / 4, y = base - h * 0.14 - f * h * 0.66, w = h * 0.34 * (1 - f * 0.62);
    poly(c, [x - w, y, x - w * 0.35, y - h * 0.05, x, y - h * 0.3, x + w * 0.35, y - h * 0.05, x + w, y], '#2a5a3e');
    poly(c, [x, y - h * 0.3, x + w * 0.35, y - h * 0.05, x + w, y, x + w * 0.2, y + h * 0.01], '#387352');
  }
}
// A river rock, rounded by the water (some with moss on top). y = where it sits.
function dmRock(c, x, y, s, moss) {
  c.fillStyle = 'rgba(60,46,30,0.3)'; c.beginPath(); c.ellipse(x + 2 * s, y + 1, 17 * s, 3.5 * s, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#7f8483'; c.beginPath(); c.ellipse(x, y, 15 * s, 11 * s, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#a2a7a4'; c.beginPath(); c.ellipse(x - 3 * s, y - 5 * s, 8 * s, 4.5 * s, -0.2, 0, Math.PI * 2); c.fill();
  if (moss) { c.fillStyle = '#5d8a44'; c.beginPath(); c.ellipse(x + 2 * s, y - 9 * s, 9 * s, 3.2 * s, 0.1, 0, Math.PI * 2); c.fill(); }
}
// The old rowboat lying upside down on the sand: faded blue planks, a cream stripe, a hole, an oar beside it.
function dmRowboat(c, x) {
  const g = GROUND;
  c.fillStyle = 'rgba(60,46,30,0.35)'; c.beginPath(); c.ellipse(x + 4, g - 3, 62, 5, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.moveTo(x - 56, g - 5); c.lineTo(x - 52, g - 25); c.quadraticCurveTo(x - 8, g - 35, x + 40, g - 28);
  c.quadraticCurveTo(x + 58, g - 24, x + 62, g - 9); c.lineTo(x + 56, g - 5); c.closePath();
  c.fillStyle = '#5a86a2'; c.fill();
  c.save(); c.clip();
  c.fillStyle = '#7ea8c0'; c.fillRect(x - 40, g - 34, 30, 6); c.fillRect(x + 6, g - 26, 18, 5);   // paint peeling
  c.strokeStyle = '#3f6680'; c.lineWidth = 1.4; c.beginPath();
  for (const dy of [9, 17]) { c.moveTo(x - 56, g - 5 - dy); c.quadraticCurveTo(x, g - 12 - dy * 1.1, x + 62, g - 6 - dy * 0.8); }
  c.stroke();
  c.fillStyle = '#e8dfc8'; c.fillRect(x - 60, g - 10, 124, 5);   // the stripe along the edge
  c.restore();
  c.strokeStyle = '#7a5a3a'; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath();   // the keel
  c.moveTo(x - 50, g - 27); c.quadraticCurveTo(x - 8, g - 37, x + 40, g - 30); c.quadraticCurveTo(x + 52, g - 27, x + 57, g - 20); c.stroke();
  c.lineCap = 'butt';
  c.fillStyle = '#1f2326'; c.beginPath(); c.ellipse(x + 12, g - 21, 7, 4, -0.1, 0, Math.PI * 2); c.fill();   // a hole, with broken planks
  poly(c, [x + 6, g - 24, x + 9, g - 18, x + 11, g - 23], '#5a86a2'); poly(c, [x + 15, g - 25, x + 17, g - 19, x + 19, g - 24], '#5a86a2');
  c.fillStyle = '#5d8a44'; c.beginPath(); c.ellipse(x - 30, g - 6, 9, 2.5, 0, 0, Math.PI * 2); c.ellipse(x + 34, g - 6, 7, 2, 0, 0, Math.PI * 2); c.fill();   // weed
  c.strokeStyle = '#a58456'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - 36, g + 4); c.lineTo(x + 26, g + 1); c.stroke();   // an oar in front
  c.fillStyle = '#b8955f'; c.beginPath(); c.ellipse(x + 34, g + 0.5, 10, 3.2, -0.05, 0, Math.PI * 2); c.fill();
}
function dmTyre(c, x) {   // an old tyre half sunk in the sand
  const y = GROUND - 2;
  c.fillStyle = '#26272a'; c.beginPath(); c.arc(x, y, 13, Math.PI, 0); c.fill();
  c.fillStyle = '#8a7452'; c.beginPath(); c.arc(x, y, 6, Math.PI, 0); c.fill();
  c.strokeStyle = '#3c3d42'; c.lineWidth = 1.4; c.beginPath();
  for (let a = Math.PI + 0.3; a < Math.PI * 2; a += 0.45) { c.moveTo(x + Math.cos(a) * 8, y + Math.sin(a) * 8); c.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); }
  c.stroke();
}
function dmDriftwood(c, x) {   // a bleached log washed up on the sand, with a broken branch
  const y = GROUND - 6;
  c.strokeStyle = '#a7998a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + 10, y - 5); c.lineTo(x + 22, y - 18); c.moveTo(x + 17, y - 12); c.lineTo(x + 26, y - 13); c.stroke(); c.lineCap = 'butt';
  fillRR(c, x - 40, y - 7, 78, 11, 5.5, '#bdb09c'); c.fillStyle = '#9d8f7b'; c.fillRect(x - 34, y, 66, 2);
  c.fillStyle = '#d8ccb8'; c.beginPath(); c.ellipse(x + 37, y - 1.5, 3.5, 5.5, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#a7998a'; c.lineWidth = 1; c.beginPath(); c.ellipse(x + 37, y - 1.5, 1.6, 2.8, 0, 0, Math.PI * 2); c.stroke();
}

THEMES.dam = {
  fog: [210, 225, 240, 0.08],
  bg(bg, L, r) {
    const B = DAM_BANK, ends = L.worldW;
    const traps = L.fort ? L.fort.traps : [];
    const clear = (x, pad) => !traps.some(tx => Math.abs(tx - x) < pad);   // (keep the trap spots in the riverbed tidy)
    bg.clouds = Array.from({ length: 7 }, () => ({ x: r() * (W + 400) - 200, y: 36 + r() * 120, s: 0.55 + r() * 0.7 }));
    bg.stars = Array.from({ length: 50 }, () => ({ x: r() * W, y: r() * 250, s: 0.6 + r() * 1.2, p: r() * 6 }));
    bg.hillPines = [];
    for (let i = 0; i < 150; i++) {
      const left = i < 75, x = left ? -620 + r() * 450 : 180 + r() * 560, top = dmChainY(left ? DAM_LEFT : DAM_RIGHT, x);
      const y = top + 4 + r() * Math.min(130, GROUND - 40 - top), h = 7 + (y - 100) / 34 + r() * 5;
      bg.hillPines.push([x, y, h]);
    }
    bg.hillPines.sort((a, b) => a[1] - b[1]);
    bg.pines = [{ x: 36, h: 128 }, { x: 82, h: 92 }, { x: 236, h: 232 }];   // (behind the keep)
    bg.reeds = []; for (let x = B + 70; x < ends - 20; x += 80 + r() * 170) bg.reeds.push({ x, n: 3 + Math.floor(r() * 5), h: 22 + r() * 22, front: r() < 0.3 && clear(x, 60) });
    bg.rocks = []; for (let x = B + 50; x < ends; x += 90 + r() * 190) if (clear(x, 40)) bg.rocks.push({ x, s: 0.4 + r() * 0.6, moss: r() < 0.4, dy: r() * 7 });
    bg.bankRocks = []; for (let x = 20; x < B - 40; x += 140 + r() * 220) bg.bankRocks.push({ x, s: x > DAM_CALM[0] && x < DAM_CALM[1] ? 0.28 + r() * 0.2 : 0.4 + r() * 0.3 });
    bg.puddles = []; for (let x = B + 90; x < ends - 30; x += 150 + r() * 260) bg.puddles.push({ x, w: 16 + r() * 30, dy: r() * 4 });
    bg.boat = 2070; bg.tyre = 1770; bg.log = 2390;
    bg.pylons = [[1900, 92], [2480, 98], [3060, 98]];   // far off, behind the riverbed: [x, height]
  },
  backdrop(c, L, camX, bg) {
    const g = GROUND, t = G.t, n = G.night || 0, X = DAM_AT[0] - camX * DAM_AT[1], fl = damFlow();
    // A clear evening sky: deep blue up high, pink, then a warm glow at the horizon (one gradient, its colours mixed by night).
    const sky = c.createLinearGradient(0, 0, 0, g);
    for (const [at, d, nt] of DAM_SKY) sky.addColorStop(at, dmMix(d, nt, n));
    c.fillStyle = sky; c.fillRect(0, 0, W + 40, g + 4);
    if (n > 0.02) {   // stars come out
      c.fillStyle = '#fff';
      for (const s of bg.stars) { c.globalAlpha = n * (0.35 + 0.65 * Math.sin(t * 1.3 + s.p) ** 2); c.fillRect(s.x, s.y, s.s, s.s); }
      c.globalAlpha = 1;
    }
    const sx = 846 - camX * 0.012, sy = 214;   // the low sun on the right (the moon at night)
    c.fillStyle = n > 0.5 ? '#c8d6ff' : '#ffdcae';   // its glow: rings of light (cheaper than a big gradient)
    for (const [r, a] of DM_SUNGLOW) { c.globalAlpha = a * (n > 0.5 ? 0.6 : 1 - n); circle(c, sx, sy, r); }
    c.globalAlpha = 1;
    circle(c, sx, sy, 27, n > 0.5 ? '#eef1fa' : '#fff0cc');
    if (n > 0.5) { circle(c, sx - 8, sy - 6, 5, '#d6dcec'); circle(c, sx + 9, sy + 7, 4, '#d6dcec'); circle(c, sx + 3, sy - 12, 2.6, '#d6dcec'); }
    const lit = n > 0.5 ? '#6a7094' : '#fff1e4', shade = n > 0.5 ? '#4a5076' : '#e6b8c0';
    for (const cl of bg.clouds) { const x = ((cl.x - camX * 0.02 + t * 3) % (W + 400) + W + 400) % (W + 400) - 200; dmCloud(c, x, cl.y, cl.s, lit, shade); }
    // Far away: low hazy hills on the right, the mountains behind the reservoir, the reservoir, then the dam between its hills.
    ridge(c, camX, 0.025, g - 140, 16, 0.006, '#9aa6be', 4);
    c.fillStyle = '#9799c2'; c.beginPath(); c.moveTo(X + DAM_FAR[0][0], 300);
    for (const p of DAM_FAR) c.lineTo(X + p[0], p[1]);
    c.lineTo(X + DAM_FAR[DAM_FAR.length - 1][0], 300); c.closePath(); c.fill();
    c.fillStyle = '#8586b2'; c.beginPath(); c.moveTo(X - 640, 300);   // a nearer, darker range under it (down into the hills at both ends)
    for (let x = -640; x <= 520; x += 40) c.lineTo(X + x, 146 - Math.sin(x * 0.016) * 9 - Math.sin(x * 0.041 + 1) * 5 + (x > 250 ? (x - 250) * 0.6 : 0) + (x < -420 ? (-420 - x) * 0.4 : 0));
    c.lineTo(X + 520, 300); c.closePath(); c.fill();
    dmLake(c, X, t, n);
    dmDam(c, X, t, fl);
    dmHill(c, DAM_LEFT, X, '#7aa25c', '#5b8a4e');
    dmHill(c, DAM_RIGHT, X, '#73a05a', '#4f7c48');
    dmHillPines(c, bg.hillPines, X);
    // Pylons carrying the power away over the right-hand hill, with their wires (one path), a red light on each top.
    c.strokeStyle = 'rgba(48,52,60,0.75)'; c.lineWidth = 0.8; c.beginPath();
    for (let i = 0; i + 1 < DAM_PYLONS.length; i++) { const a = DAM_PYLONS[i], b = DAM_PYLONS[i + 1]; dmWires(c, X + a[0], a[1], a[2], X + b[0], b[1], b[2]); }
    c.stroke();
    for (const [px, foot, h] of DAM_PYLONS) if (X + px > -40 && X + px < W + 80) dmPylon(c, X + px, foot, h, '#4a4f5a');
    ridge(c, camX, 0.07, g - 78, 18, 0.006, '#5f8a4e', 3);   // the green hills in front
    ridge(c, camX, 0.12, g - 40, 12, 0.012, '#477447', 8);
    const to = camX * 0.18;   // a line of pines at the foot of the hills
    c.fillStyle = '#2f5a42'; c.beginPath();
    for (let i = Math.floor(to / 15) - 1, e = Math.ceil((to + W + 40) / 15); i <= e; i++) {
      if (hash(i * 0.71) < 0.3) continue;
      const x = i * 15 - to, h = 18 + hash(i * 1.9) * 16, y = g - 8;
      c.moveTo(x - h * 0.32, y); c.lineTo(x, y - h); c.lineTo(x + h * 0.32, y);
    }
    c.fill();
    c.fillStyle = '#2f5a42'; c.fillRect(0, g - 9, W + 40, 13);
    c.fillStyle = n > 0.5 ? '#7882aa' : '#ffdcc8';   // evening haze in the valley (bands, cheaper than a gradient)
    for (let k = 0; k < 4; k++) { c.globalAlpha = 0.06 + k * 0.05; c.fillRect(0, g - 84 + k * 22, W + 40, 22); }
    c.globalAlpha = 1;
    if (n > 0.01) { c.fillStyle = `rgba(10,14,42,${(0.34 * n).toFixed(3)})`; c.fillRect(0, 60, W + 40, g - 56); }   // (the sky is already darker)
    dmDamLights(c, X, t, n);
    if (n > 0.05) {   // the pylons' red lights blink
      c.save(); c.globalCompositeOperation = 'lighter';
      for (const [px, foot, h] of DAM_PYLONS) { const a = Math.sin(t * 2.4 + px) > 0.3 ? n : 0.25 * n; c.globalAlpha = a; circle(c, X + px, foot - h - 1, 1.6, '#ff5a4a'); dmGlow(c, X + px, foot - h - 1, 7, a * 0.6, false); }
      c.restore();
    }
  },
  back(c, L, camX, bg, x0, x1, vis) {
    const g = GROUND, t = G.t, B = DAM_BANK, bot = Math.max(H, VY1) + 20;
    // Far off on the right, behind the riverbed: big pylons and their wires.
    if (x1 > bg.pylons[0][0] - 120) {
      c.strokeStyle = 'rgba(60,66,80,0.45)'; c.lineWidth = 0.9; c.beginPath();
      for (let i = 0; i + 1 < bg.pylons.length; i++) { const [ax, ah] = bg.pylons[i], [bx, bh] = bg.pylons[i + 1]; if (bx > x0 - 60 && ax < x1 + 60) dmWires(c, ax, g - 24, ah, bx, g - 24, bh); }
      c.stroke();
      c.globalAlpha = 0.8; for (const [px, h] of bg.pylons) if (vis(px, 50)) dmPylon(c, px, g - 24, h, '#6e7584');
      c.globalAlpha = 1;
    }
    for (const p of bg.pines) if (vis(p.x, 80)) dmPine(c, p.x, g - 8, p.h);
    // The far bank of the river, behind the riverbed: a low grassy slope (reeds on it), from the bank's concrete edge on.
    const ra = Math.max(x0, B + 4), rb = x1;
    if (rb > ra) {
      const top = x => g - 27 - Math.sin(x * 0.013) * 4 - Math.sin(x * 0.041) * 2 - (x < B + 60 ? (B + 60 - x) * 0.1 : 0);
      const fa = Math.floor(ra / 16) * 16;
      c.fillStyle = '#7a6749'; c.beginPath(); c.moveTo(ra, g - 8);
      for (let x = fa; x <= rb + 16; x += 16) c.lineTo(Math.max(x, ra), top(Math.max(x, ra)));
      c.lineTo(rb + 16, g - 8); c.closePath(); c.fill();
      c.lineJoin = 'round';
      for (const [col, lw, dy] of [['#5f8c42', 6, 1], ['#7dad52', 2.2, -1.5]]) {
        c.strokeStyle = col; c.lineWidth = lw; c.beginPath();
        for (let x = fa; x <= rb + 16; x += 16) { const px = Math.max(x, ra); c.lineTo(px, top(px) + dy); }
        c.stroke();
      }
      c.lineJoin = 'miter';
      c.fillStyle = '#6d9a48';
      for (let gx = Math.floor(ra / 6) * 6; gx < rb; gx += 6) { const h = 2 + hash(gx * 0.37) * 6; c.fillRect(gx, top(gx) - h + 1, 1.6, h); }
    }
    // Reeds and bulrushes on the far bank (and a few clumps out on the sand), swaying.
    c.strokeStyle = '#5e7e38'; c.lineWidth = 1.7; c.beginPath();
    for (const r of bg.reeds) {
      if (!vis(r.x, 40)) continue;
      const base = r.front ? g - 6 : g - 24;
      for (let k = 0; k < r.n; k++) {
        const x = r.x + (k - r.n / 2) * 5, h = r.h * (0.6 + 0.5 * hash(r.x + k * 3.7)), sw = Math.sin(t * 1.4 + x * 0.05) * 3;
        c.moveTo(x, base); c.quadraticCurveTo(x + sw * 0.4, base - h * 0.5, x + sw, base - h);
      }
    }
    c.stroke();
    c.fillStyle = '#6a4a2a'; c.beginPath();
    for (const r of bg.reeds) {
      if (!vis(r.x, 40)) continue;
      const base = r.front ? g - 6 : g - 24;
      for (let k = 1; k < r.n; k += 2) {
        const x = r.x + (k - r.n / 2) * 5, h = r.h * (0.6 + 0.5 * hash(r.x + k * 3.7)), sw = Math.sin(t * 1.4 + x * 0.05) * 3;
        c.moveTo(x + sw + 2.4, base - h + 3); c.ellipse(x + sw * 0.95, base - h + 4, 2.4, 6, 0, 0, Math.PI * 2);
      }
    }
    c.fill();
    // The ground: the river bank (grass, then a gravel path) up to its concrete edge, then the riverbed (wet sand, then silt).
    const ba = x0, bb = Math.min(x1, B), ca = Math.max(x0, B), cb = x1;
    if (bb > ba) {
      c.fillStyle = '#5d8b3f'; c.fillRect(ba, g - 14, bb - ba, 14);
      c.fillStyle = '#74a44a';
      for (let gx = Math.floor(ba / 7) * 7; gx < bb; gx += 7) { const h = 3 + hash(gx * 0.91) * 6; c.fillRect(gx, g - 14 - h, 2, h + 2); }
      c.fillStyle = '#f4f0dc';   // daisies
      for (let gx = Math.floor(ba / 37) * 37; gx < bb; gx += 37) if (hash(gx * 1.7) > 0.6) { const px = gx + hash(gx) * 30, py = g - 5 - hash(gx * 2.3) * 7; c.fillRect(px - 1.5, py - 0.6, 3, 1.2); c.fillRect(px - 0.6, py - 1.5, 1.2, 3); }
      c.fillStyle = '#9a917f'; c.fillRect(ba, g, bb - ba, 12);
      c.fillStyle = '#bcb29c'; c.fillRect(ba, g, bb - ba, 2);
      c.fillStyle = '#5a4634'; c.fillRect(ba, g + 12, bb - ba, bot - g - 12);
      c.fillStyle = '#7c7465'; c.beginPath();   // gravel, and stones in the earth
      for (let gx = Math.floor(ba / 9) * 9; gx < bb; gx += 9) { const k = hash(gx * 0.53); c.moveTo(gx + 3.2, g + 4 + k * 6); c.ellipse(gx + k * 4, g + 4 + k * 6, 1.6 + k, 1.1, 0, 0, Math.PI * 2); }
      for (let gx = Math.floor(ba / 31) * 31; gx < bb; gx += 31) { const k = hash(gx * 0.77); if (k < 0.4) continue; const py = g + 22 + hash(gx * 3.1) * 70; c.moveTo(gx + 4 + k * 3, py); c.ellipse(gx + k * 10, py, 3 + k * 3, 2 + k, 0, 0, Math.PI * 2); }
      c.fill();
      for (const rk of bg.bankRocks) if (vis(rk.x, 30) && rk.x < bb) dmRock(c, rk.x, g - 4, rk.s, true);
    }
    if (cb > ca) {
      c.fillStyle = '#b8a27a'; c.fillRect(ca, g - 12, cb - ca, 12);
      c.fillStyle = '#a28b63';   // damp patches
      for (let sx = Math.floor(ca / 70) * 70; sx < cb; sx += 70) { const k = hash(sx * 0.29); if (k > 0.45) { c.beginPath(); c.ellipse(sx + k * 40, g - 6 + hash(sx) * 3, 16 + k * 22, 3 + k * 2, 0, 0, Math.PI * 2); c.fill(); } }
      for (const pd of bg.puddles) {   // puddles, with the sky in them
        if (!vis(pd.x, pd.w + 10)) continue;
        const y = g - 5 + pd.dy * 0.5;
        c.fillStyle = '#8c7553'; c.beginPath(); c.ellipse(pd.x, y, pd.w + 3, 4.6, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#7d9db2'; c.beginPath(); c.ellipse(pd.x, y, pd.w, 3.2, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#c9dbe6'; c.beginPath(); c.ellipse(pd.x - pd.w * 0.3, y - 0.8, pd.w * 0.35, 0.9, 0, 0, Math.PI * 2); c.fill();
      }
      for (let pass = 0; pass < 2; pass++) {   // pebbles
        c.fillStyle = pass ? '#e2ddd2' : '#857f76'; c.beginPath();
        for (let sx = Math.floor(ca / 11) * 11; sx < cb; sx += 11) {
          const k = hash(sx * 0.61 + pass * 7.3); if (k < 0.45) continue;
          const px = sx + hash(sx * 1.3 + pass) * 9, py = g - 2 - hash(sx * 2.7 + pass) * 9, r = 0.9 + k * 1.6;
          c.moveTo(px + r * 1.4, py); c.ellipse(px, py, r * 1.4, r, 0, 0, Math.PI * 2);
        }
        c.fill();
      }
      for (const rk of bg.rocks) if (vis(rk.x, 40)) dmRock(c, rk.x, g - 4 - rk.dy, rk.s, rk.moss);
      if (vis(bg.tyre, 30)) dmTyre(c, bg.tyre);
      if (vis(bg.log, 60)) dmDriftwood(c, bg.log);
      if (vis(bg.boat, 80)) dmRowboat(c, bg.boat);
      c.fillStyle = '#a68e66'; c.fillRect(ca, g, cb - ca, 12);   // the near edge: damp sand with ripple marks
      c.fillStyle = '#c4ad84'; c.fillRect(ca, g, cb - ca, 2);
      c.strokeStyle = '#8c7450'; c.lineWidth = 1.2; c.beginPath();
      for (let sx = Math.floor(ca / 13) * 13; sx < cb; sx += 13) { const py = g + 5 + hash(sx * 0.7) * 4; c.moveTo(sx, py + 1); c.quadraticCurveTo(sx + 4, py - 1.5, sx + 8, py + 1); }
      c.stroke();
      c.fillStyle = '#6a5440'; c.fillRect(ca, g + 12, cb - ca, bot - g - 12);   // layers of river silt
      for (const [dy, col, a] of [[16, '#7b6549', 4], [40, '#5c4836', 3], [64, '#76603f', 5]]) {
        if (g + dy > bot) break;
        c.fillStyle = col; c.beginPath(); const fa = Math.floor(ca / 24) * 24;
        for (let x = fa; x <= cb + 24; x += 24) c.lineTo(x, g + dy + Math.sin(x * 0.02 + dy) * 2);
        for (let x = cb + 24; x >= fa; x -= 24) c.lineTo(x, g + dy + a + 3 + Math.sin(x * 0.03 + dy) * 1.5);
        c.closePath(); c.fill();
      }
      c.fillStyle = 'rgba(226,218,200,0.5)'; c.beginPath();   // little shells and pebbles in the silt
      for (let sx = Math.floor(ca / 27) * 27; sx < cb; sx += 27) { const k = hash(sx * 0.43); if (k < 0.45) continue; const py = g + 18 + hash(sx * 1.9) * 80; c.moveTo(sx + 2.5, py); c.ellipse(sx, py, 2.5, 1.3, k * 3, 0, Math.PI * 2); }
      c.fill();
    }
    // The bank's concrete edge (a retaining wall down into the ground), with a few big stones at its foot.
    if (vis(B, 40)) {
      fillRR(c, B - 16, g - 20, 24, 56, 2, '#a59f93');
      c.fillStyle = '#c9c3b6'; c.fillRect(B - 18, g - 22, 28, 5);
      c.fillStyle = '#878175'; c.fillRect(B + 3, g - 17, 5, 53);
      c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(B - 16, g + 8, 24, 1.5); c.fillRect(B - 16, g + 24, 24, 1.5);
      c.fillStyle = '#7d776c'; c.fillRect(B - 22, g + 34, 36, 6);
      c.fillStyle = 'rgba(70,90,50,0.45)'; c.fillRect(B - 16, g - 4, 24, 4);
      for (const [dx, s] of [[14, 0.45], [30, 0.32], [24, 0.25]]) dmRock(c, B + dx, g - 2, s, false);
    }
  },
  front(c, L, camX) {   // low mist drifting along the ground, fine spray in the air, and moths fluttering
    const t = G.t, n = G.night || 0, span = VW + 60, vh = VY1 - VY0 + 30, few = IS_TOUCH;
    c.fillStyle = n > 0.5 ? '#aebbd8' : '#eef2f6';
    c.globalAlpha = 0.07 + 0.03 * n; c.beginPath();
    for (let i = 0, nm = few ? 7 : 13; i < nm; i++) {
      const x = camX + ((((hash(i * 3.1) * span + t * (7 + 6 * hash(i)) - camX * 0.12) % span) + span) % span) - 30;
      const y = GROUND - 6 - hash(i * 5.3) * 26 + Math.sin(t * 0.3 + i) * 3, r = 40 + hash(i * 7.7) * 50;
      c.moveTo(x + r * 1.7, y); c.ellipse(x, y, r * 1.7, r * 0.3, 0, 0, Math.PI * 2);
    }
    c.fill();
    c.fillStyle = '#e8f4ff';   // spray drifting down the valley
    for (let i = 0, ns = few ? 22 : 44; i < ns; i++) {
      const d = 0.3 + hash(i + 41) * 0.7;
      const x = camX + ((((hash(i + 3) * span + t * (12 + 26 * d) - camX * (0.3 + 0.7 * d)) % span) + span) % span) - 30;
      const y = VY0 + ((hash(i + 13) * vh + t * (5 + 10 * d) + Math.sin(t * 1.1 + i) * 8) % vh) - 15;
      c.globalAlpha = 0.14 + 0.3 * d;
      c.fillRect(x, y, 1 + 1.4 * d, 1 + 1.4 * d);
    }
    c.globalAlpha = 1;
    const k = 0.5 + 0.5 * n;   // moths: pale, wings flapping, a little brighter at night
    c.fillStyle = '#f2e8cc';
    for (let i = 0, nm = few ? 6 : 12; i < nm; i++) {
      const x = camX + ((((hash(i + 71) * span + Math.sin(t * 0.7 + i * 2) * 40 + t * 9 - camX * 0.25) % span) + span) % span) - 30;
      const y = GROUND - 40 - hash(i + 77) * 190 + Math.sin(t * (1.3 + hash(i + 79)) + i * 3) * 18;
      const f = Math.abs(Math.sin(t * 22 + i * 1.7)), s = 2.2 + hash(i + 83) * 1.4;
      c.globalAlpha = 0.55 * k + 0.25;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x - s * 1.6, y - s * f); c.lineTo(x - s * 0.5, y + s * 0.4); c.closePath();
      c.moveTo(x, y); c.lineTo(x + s * 1.6, y - s * f); c.lineTo(x + s * 0.5, y + s * 0.4); c.closePath(); c.fill();
    }
    c.globalAlpha = 1;
  },
};
