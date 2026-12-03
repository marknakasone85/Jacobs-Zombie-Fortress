'use strict';
// v0.32 CRYSTAL CAVERNS (the owner: "maybe a cave level", and "most levels are played by staying on a gun and shooting...
// the aerial animals make you think a little and the burrowing ones that get in"). A fort deep inside a giant cave.
//
// LIGHT. L.cave: past your walls it's DARK. You (and your tower guns firing on their own, and your soldiers) only see, and
// aim at, zombies in the light (caveSees): the fort's lamps (up to just past the outer wall spot: caveLampEdge), everybody's
// FLASHLIGHT (a cone where they aim), Glowshroom Zombies (T.glow) and the glowing spores they burst into (G.glows), fire on
// the ground, explosions for a moment (G.caveFlash)... and the giant CRYSTALS out on the field (L.crystals = [x]). A mouse
// player can still shoot into the dark. drawCaveDark paints the darkness over the world with holes for every light (eyes
// glow in the dark: drawCaveEyes).
//
// CRYSTALS (G.crystals = [{ x, glow, cd }]): a player's bullet or an explosion at a READY crystal makes it BLAZE (glow 1,
// fading over CAVE.crystal.time s): it lights up the field round it and its flash ZAPS the zombies close by. Then it
// recharges (cd). Auto-aim (keys, controller, phone) shoots a ready crystal for you when a crowd is round it in the dark
// (ripeCrystal, like Las Vegas's neon signs).
//
// CEILING CRAWLERS (T.ceiling): they crawl upside down along the cave roof (CAVE_CEIL, pose 4) and DROP into the fort at a
// spot over it (z.dropX). Stunned or hit hard up there, they fall off wherever they are. (ceilingCrawl)
//
// THE BAT QUEEN (body 'batqueen'): hovers under the roof in front of your outer wall (like the dragon) and SCREECHES every
// few seconds: the lights go out for QUEEN.out s (G.lightsOut: no flashlights, the lamps only light inside the walls) and
// bats pour out of her (T.raise, raiseMummies in js/bosses.js).
const CAVE_CEIL = GROUND - 380;   // the underside of the cave roof (world y); the theme draws the rock above it (js/cave.js)
const CAVE = { lampOut: 160, cone: [650, 0.34], dark: 0.93, dayDark: 0.55, glowR: 150, glowT: 7, flash: [200, 0.6], hitR: 26, h: 110,
  crystal: { r: 340, time: 18, recharge: 32, zapR: 160, stun: 1.3, dmg: 40, crowd: 8 } };
const QUEEN = { below: 150, every: [6, 9], screech: 1.0, out: 3, bats: 3 };

function caveSetup() {   // startLevel and every startWave: the crystals ready, no spores, the lights on
  const L = G.level;
  G.crystals = L && L.crystals ? L.crystals.map(x => ({ x, glow: 0, cd: 0 })) : null;
  G.glows = []; G.caveFlash = []; G.lightsOut = 0;
}
const caveLampEdge = () => (!G.fort ? 0 : G.lightsOut > 0 ? G.fort.hi + 30 : (G.fort.outer || G.fort.hi) + CAVE.lampOut);
const crystalR = cr => CAVE.crystal.r * (0.35 + 0.65 * cr.glow);
// Is (x, y) lit? (Everywhere is, except in a cave.)
function caveLit(x, y) {
  const L = G.level;
  if (!L || !L.cave) return true;
  if (x <= caveLampEdge()) return true;
  if (G.crystals) for (const cr of G.crystals) if (cr.glow > 0 && Math.abs(x - cr.x) < crystalR(cr) && y > GROUND - 420) return true;
  for (const g of G.glows || []) if (Math.hypot(x - g.x, y - g.y) < g.r * (g.t / g.max)) return true;
  for (const f of G.caveFlash || []) if (Math.hypot(x - f.x, y - f.y) < f.r) return true;
  for (const q of G.pools) if (q.kind === 'fire' && Math.abs(x - q.x) < q.w / 2 + 70) return true;
  for (const z of G.zombies) if (!z.dead && z.T.glow && Math.abs(x - z.x) < z.T.glow && Math.abs(y - (z.y - z.h * 0.5)) < z.T.glow) return true;
  if (!(G.lightsOut > 0)) for (const p of G.players) {   // flashlights: a cone where they aim
    if (p.dead) continue;
    const sx = p.x + p.facing * 3, sy = p.y - 44, dx = x - sx, dy = y - sy, d = Math.hypot(dx, dy);
    if (d < CAVE.cone[0] && Math.abs(angDiff(Math.atan2(dy, dx), p.aim)) < CAVE.cone[1]) return true;
  }
  return false;
}
const caveSees = z => caveLit(z.x, z.y - z.h * 0.5);
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

function updateCave(dt) {   // host
  const L = G.level;
  if (!L || !L.cave) return;
  G.lightsOut = Math.max(0, (G.lightsOut || 0) - dt);
  for (let i = G.glows.length - 1; i >= 0; i--) if ((G.glows[i].t -= dt) <= 0) G.glows.splice(i, 1);
  for (let i = G.caveFlash.length - 1; i >= 0; i--) if ((G.caveFlash[i].t -= dt) <= 0) G.caveFlash.splice(i, 1);
  if (G.crystals) for (const cr of G.crystals) { cr.glow = Math.max(0, cr.glow - dt / CAVE.crystal.time); cr.cd = Math.max(0, cr.cd - dt); }
}
// A Glowshroom Zombie burst: its spores glow for a while (killZombie in js/zombies.js).
function caveSpores(z) {
  if (!G.glows) return;
  G.glows.push({ x: z.x, y: z.y - 20, r: CAVE.glowR, t: CAVE.glowT, max: CAVE.glowT });
  if (G.glows.length > 30) G.glows.shift();
  for (let i = 0; i < 14; i++) addPart({ type: 'spark', x: z.x + rand(-14, 14), y: z.y - rand(10, 50), vx: rand(-60, 60), vy: rand(-90, -20), g: -20, life: rand(0.8, 1.6), size: rand(2, 3.5), col: pick(['#7affd8', '#b8ffe8', '#9affb0']) });
}
// An explosion lights the cave up for a moment, and sets off a ready crystal next to it (worldBlast in js/game.js).
function caveBlast(x, y) {
  if (!G.level || !G.level.cave) return;
  G.caveFlash.push({ x, y, r: CAVE.flash[0], t: CAVE.flash[1] });
  if (G.caveFlash.length > 12) G.caveFlash.shift();
  if (G.crystals && !Net.isGuest) for (const cr of G.crystals) if (cr.cd <= 0 && Math.abs(x - cr.x) < 110 && y > GROUND - CAVE.h - 60) crystalBlaze(cr);
}
// A player's bullet at a ready crystal (updateBullets in js/game.js): it blazes.
function crystalHit(b) {
  if ((b.owner === null || b.owner === undefined) && !b.hand) return false;   // (not auto-fire's or soldiers' stray bullets; a player firing a tower gun can, v0.36)
  for (const cr of G.crystals) {
    if (cr.cd > 0 || Math.abs(b.x - cr.x) > CAVE.hitR || b.y < GROUND - CAVE.h || b.y > GROUND) continue;
    crystalBlaze(cr); return true;
  }
  return false;
}
function crystalBlaze(cr) {
  const C = CAVE.crystal;
  cr.glow = 1; cr.cd = C.time + C.recharge;
  flashAt(cr.x, GROUND - 60, 260); ring(cr.x, GROUND - 50, C.zapR, '#bff4ff', 0.5);
  sparks(cr.x, GROUND - 60, 26, -Math.PI / 2, Math.PI, '#dff8ff', 420);
  for (const z of G.zombies) {   // the flash zaps the zombies close by
    if (z.dead || Math.abs(z.x - cr.x) > C.zapR || z.y < GROUND - 200) continue;
    hurtZombie(z, C.dmg * (G.level.hp || 1), 0, 0, true);
    if (!z.dead) z.shocked = Math.max(z.shocked || 0, C.stun * (z.T.boss ? 0.4 : 1));
  }
  addText(cr.x, GROUND - 150, 'CRYSTAL BLAZE!', '#bff4ff', 18);
  Sound.play('zap', cr.x); Sound.play('laser', cr.x);
}
// A laser, railgun or lightning beam through a ready crystal (fireLaser, fireTesla in js/game.js): it blazes.
function crystalRay(sx, sy, dx, dy, end) {
  for (const cr of G.crystals) {
    if (cr.cd > 0) continue;
    const t = rayBox(sx, sy, dx, dy, cr.x - CAVE.hitR, GROUND - CAVE.h, cr.x + CAVE.hitR, GROUND);
    if (t !== null && t <= end) crystalBlaze(cr);
  }
}
// A ready crystal with a crowd round it in the dark: auto-aim shoots it for you (updateAim in js/player.js).
function ripeCrystal(x, facing, range) {
  if (!G.crystals || G.state !== 'playing') return null;
  let best = null, bn = 0;
  for (const cr of G.crystals) {
    if (cr.cd > 0 || (cr.x - x) * facing <= 0 || Math.abs(cr.x - x) > range) continue;
    const n = G.zombies.reduce((k, z) => k + (!z.dead && !z.T.fly && Math.abs(z.x - cr.x) < CAVE.crystal.r * 0.8 ? 1 : 0), 0);
    if (n >= CAVE.crystal.crowd && n > bn) { bn = n; best = cr; }
  }
  return best;
}
function crystalTarget(cr) { const t = cr.tgt || (cr.tgt = { x: cr.x, y: GROUND - 20, h: 60, w: 30, vx: 0, uid: 0, T: {}, crystal: cr }); t.dead = cr.cd > 0; return t; }

// ---- Ceiling Crawlers ----------------------------------------------------------------------------------------------------
// zombies.js hands one over every frame: true = handled (crawling along the roof), false = it's down (falling or walking).
function ceilingCrawl(z, dt) {
  const F = G.fort;
  if (z.ceil === undefined) { z.ceil = !!F; z.dropX = F ? rand(F.lo + 90, F.hi - 40) : 0; if (z.ceil) { z.y = z.prevY = CAVE_CEIL + z.h; z.pose = 4; } }
  if (!z.ceil) {
    if (z.falling && z.onGround) { z.falling = false; z.pose = 0; dust(z.x, z.y, 8); Sound.play('land', z.x); }
    return false;
  }
  if (z.frozen > 0 || z.shocked > 0 || z.pinned > 0 || Math.abs(z.kbx) > 140) { ceilingFall(z); return false; }   // knocked off the roof
  z.prevY = z.y; z.y = CAVE_CEIL + z.h; z.vy = 0; z.onGround = false; z.pose = 4; z.facing = -1;   // (v0.36: its feet are what's lowest... upside down, that's its head: the box it's hit in is where it hangs)
  z.x = Math.max(z.dropX, z.x - z.speed * dt); z.walkT += dt * 5; z.kbx *= Math.exp(-7 * dt);
  if (z.x <= z.dropX + 1) { ceilingFall(z); if (!(G.t < G.dropSaidT)) { G.dropSaidT = G.t + 10; addText(z.x, CAVE_CEIL + 60, 'FROM THE CEILING!', '#ffe14a', 14); } }
  return true;
}
function ceilingFall(z) { z.ceil = false; z.falling = true; z.pose = 3; z.vy = 40; z.onGround = false; Sound.zombie(z, 'screech'); }

// ---- The Bat Queen ---------------------------------------------------------------------------------------------------------
function batQueenAI(z, dt) {
  if (z.spot === undefined) { z.spot = dragonSpot(); z.screechCd = rand(3, 5); }
  const dx = z.spot - z.x, ty = CAVE_CEIL + QUEEN.below + Math.sin(G.t * 1.6 + z.phase) * 16;
  z.vx = Math.abs(dx) < 6 ? 0 : Math.sign(dx) * Math.min(z.speed, Math.abs(dx) * 1.4 + 20);
  z.facing = -1;
  z.prevY = z.y; z.y += (ty - z.y) * Math.min(1, dt * 2); z.vy = 0;
  z.x = clamp(z.x + (z.vx + z.kbx) * dt, 30, G.level.worldW - 30); z.kbx *= Math.exp(-3 * dt);
  z.walkT += dt * (z.screechT > 0 ? 0.4 : 1.2); z.onGround = false;
  if (z.screechT > 0) { if ((z.screechT -= dt) <= 0) { z.pose = 0; z.spot = dragonSpot(); z.screechCd = rand(QUEEN.every[0], QUEEN.every[1]); } return; }
  z.pose = 0;
  if (Math.abs(dx) < 60 && (z.screechCd -= dt) <= 0) {   // SCREEEECH: the lights go out, and out come the bats
    z.screechT = QUEEN.screech; z.pose = 1;
    G.lightsOut = QUEEN.out; G.shake = Math.max(G.shake, 10);
    ring(z.x - 40, z.y - z.h * 0.5, 220, '#ff9aa8', 0.5); ring(z.x - 40, z.y - z.h * 0.5, 140, '#ffd0d8', 0.4);
    addText(z.x, z.y - z.h - 20, 'SCREEEECH!', '#ff9aa8', 18);
    raiseMummies(z, QUEEN.bats);
    Sound.zombie(z, 'roar'); Sound.play('scream', z.x);
  }
}

// ---- Wi-Fi --------------------------------------------------------------------------------------------------------------
const caveSnap = () => (G.level && G.level.cave ? {
  c: (G.crystals || []).map(cr => [Math.round(cr.glow * 100) / 100, Math.round(cr.cd)]),
  g: (G.glows || []).map(g => [Math.round(g.x), Math.round(g.y), Math.round(g.t * 10) / 10]),
  f: (G.caveFlash || []).map(f => [Math.round(f.x), Math.round(f.y), Math.round(f.t * 100) / 100]),
  o: Math.round((G.lightsOut || 0) * 10) / 10 } : 0);
function applyCaveSnap(s) {
  const L = G.level;
  if (!L || !L.cave || !s || typeof s !== 'object') { if (L && L.cave) caveSetup(); return; }
  const n = (v, lo, hi) => clamp(Number.isFinite(+v) ? +v : 0, lo, hi), W2 = L.worldW + 500;
  G.crystals = (L.crystals || []).map((x, i) => { const a = Array.isArray(s.c) && Array.isArray(s.c[i]) ? s.c[i] : [0, 0]; return { x, glow: n(a[0], 0, 1), cd: n(a[1], 0, 999) }; });
  G.glows = (Array.isArray(s.g) ? s.g.slice(0, 30) : []).filter(Array.isArray).map(a => ({ x: n(a[0], -500, W2), y: n(a[1], -2000, 2000), r: CAVE.glowR, t: n(a[2], 0, CAVE.glowT), max: CAVE.glowT }));
  G.caveFlash = (Array.isArray(s.f) ? s.f.slice(0, 12) : []).filter(Array.isArray).map(a => ({ x: n(a[0], -500, W2), y: n(a[1], -2000, 2000), r: CAVE.flash[0], t: n(a[2], 0, CAVE.flash[1]) }));
  G.lightsOut = n(s.o, 0, QUEEN.out);
}

// ---- Drawing ------------------------------------------------------------------------------------------------------------
// drawFortBack: the crystals. After the night's darkness (render in js/game.js): drawCaveDark, then the zombies' eyes.
function drawCaveCrystals(c) {
  if (!G.crystals || typeof drawCaveCrystal !== 'function') return;
  for (const cr of G.crystals) if (cr.x > G.camX - 120 && cr.x < G.camX + VW + 120) drawCaveCrystal(c, cr.x, cr.glow, cr.cd <= 0, G.t, cr.cd > 0 && cr.glow <= 0 ? clamp(1 - cr.cd / CAVE.crystal.recharge, 0, 1) : undefined);   // (charge: the light filling it up again)
}
let CAVE_CV = null, CAVE_CX = null, CAVE_SOFT = null;
function caveSoft() {   // one soft round light, made once: every light hole is this, drawn bigger or smaller (a new gradient per light every frame was slow)
  const S = 64, cv = document.createElement('canvas'); cv.width = cv.height = S * 2;
  const x = cv.getContext('2d'), g = x.createRadialGradient(S, S, 0, S, S, S);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(0,0,0,0.75)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, S * 2, S * 2); return cv;
}
function drawCaveDark(c) {
  if (!CAVE_CV) { CAVE_CV = document.createElement('canvas'); CAVE_CX = CAVE_CV.getContext('2d'); CAVE_SOFT = caveSoft(); }
  const w = Math.ceil(W / 2), h = Math.ceil(H / 2), k = ZOOM / 2, d = CAVE_CX;   // half size: the darkness is soft anyway
  if (CAVE_CV.width !== w || CAVE_CV.height !== h) { CAVE_CV.width = w; CAVE_CV.height = h; }
  const sx = x => (x - G.camX) * k, sy = y => (y - VY0) * k, night = G.night || 0, inGame = G.state !== 'title' && G.state !== 'lobby';
  const a = CAVE.dayDark + (CAVE.dark - CAVE.dayDark) * night;
  d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, w, h);
  d.fillStyle = `rgba(2,3,10,${a})`; d.fillRect(0, 0, w, h);
  d.globalCompositeOperation = 'destination-out';
  const hole = (x, y, r, s = 1) => {
    const X = sx(x), Y = sy(y), R = r * k;
    if (X + R < 0 || X - R > w || Y + R < 0 || Y - R > h || R < 1) return;
    d.globalAlpha = s; d.drawImage(CAVE_SOFT, X - R, Y - R, R * 2, R * 2); d.globalAlpha = 1;
  };
  // The fort's lamps: everything up to the lamp edge (it flickers when the Bat Queen screeches)
  const ex = sx(caveLampEdge()) + (G.lightsOut > 0 ? Math.sin(G.t * 40) * 4 : 0), soft = 70 * k;
  if (ex > -soft) {
    const g = d.createLinearGradient(ex - soft, 0, ex + soft, 0);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = 'rgba(0,0,0,1)'; d.fillRect(0, 0, Math.max(0, ex - soft), h);
    d.fillStyle = g; d.fillRect(Math.max(0, ex - soft), 0, soft * 2, h);
  }
  if (G.crystals) for (const cr of G.crystals) { if (cr.glow > 0) hole(cr.x, GROUND - 80, crystalR(cr), 0.95); else hole(cr.x, GROUND - 50, 70, cr.cd <= 0 ? 0.45 : 0.2); }
  if (inGame) {
    for (const g of G.glows || []) hole(g.x, g.y, g.r * (g.t / g.max), 0.9);
    for (const f of G.caveFlash || []) hole(f.x, f.y, f.r * (0.6 + 0.4 * f.t / CAVE.flash[1]), 0.9);
    for (const q of G.pools) if (q.kind === 'fire') hole(q.x, q.y - 20, q.w / 2 + 70, 0.85);
    for (const z of G.zombies) if (!z.dead && z.T.glow) hole(z.x, z.y - z.h * 0.5, z.T.glow * 1.2, 0.8);
    for (const b of G.bullets) if (b.kind === 'rocket' || b.kind === 'ball' || b.kind === 'hrocket' || isFlame(b.kind)) hole(b.x, b.y, 60, 0.6);
    if (!(G.lightsOut > 0)) for (const p of G.players) {   // flashlights
      if (p.dead) continue;
      const X = sx(p.x + p.facing * 3), Y = sy(p.y - 44), R = CAVE.cone[0] * k, A = p.aim, H2 = CAVE.cone[1];
      const g = d.createRadialGradient(X, Y, 4 * k, X, Y, R);
      g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(0.7, 'rgba(0,0,0,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = g; d.beginPath(); d.moveTo(X, Y); d.arc(X, Y, R, A - H2, A + H2); d.closePath(); d.fill();
      hole(p.x, p.y - 30, 60, 0.6);   // a little light round you
    }
  }
  d.globalCompositeOperation = 'source-over';
  c.drawImage(CAVE_CV, G.camX, VY0, W / ZOOM, H / ZOOM);
  if (inGame) drawCaveEyes(c);
}
// Eyes glowing in the dark: the zombies you can't see yet.
function drawCaveEyes(c) {
  const x0 = G.camX - 40, x1 = G.camX + VW + 40;
  for (const z of G.zombies) {
    if (z.dead || z.x < x0 || z.x > x1 || caveSees(z) || Math.sin(G.t * 1.7 + z.phase * 5) > 0.93) continue;   // (now and then they blink)
    const b = z.T.body, k = z.h / (BASE_H[b] || z.h), up = b === 'dropper' && z.pose === 4;   // (by pose, so guests have it too)
    let hx, hy, s = Math.max(1.3, Math.min(3, z.h / 30)), gap = 1.6;
    if (b === 'dropper') { hx = z.x + z.facing * z.w * 0.55; hy = up ? z.y - z.h + 25 * k : z.y - 23 * k; }   // (where drawDropper has them)
    else if (b === 'batqueen') { hx = z.x + z.facing * 9 * k; hy = z.y - 90 * k; s = 2.6; gap = 2; }
    else { hx = z.x + z.facing * z.w * (b ? 0.3 : 0.12); hy = z.y - z.h * (b ? 0.62 : 0.86); }
    c.fillStyle = z.T.eye || '#ff3a2e';
    c.beginPath(); c.arc(hx - z.facing * s * gap, hy, s, 0, Math.PI * 2); c.arc(hx + z.facing * s * gap, hy, s, 0, Math.PI * 2); c.fill();
  }
}
