'use strict';
// v0.33 UNCLE BO'S ROADSIDE ZOO (the owner: "funny red neck zoo in the south... including monkeys or gorillas as zombies").
//
// THE ANIMAL PENS. L.pens = [[x, kind]]: pens out on the field with a padlocked gate on their right. A PLAYER's bullet or beam
// at a ready pen's padlock (or an explosion next to it) opens it (penOpen): its animal (Rosie the rhino, Big Bertha the
// elephant: zoo animals on YOUR side, they never turned) charges out at the horde: right to pen.x + PENS.reach, back to just
// in front of your walls (never past G.fort.outer + PENS.wall), and again, until PENS.time is up; then it trots home and rests
// (PENS.rest s) before you can let it out again. Every zombie it runs into is trampled once a pass (hurt, thrown); a boss or a
// big one stops it: BONK, one hit, and it trots home (v0.36). It can't be hurt. Auto-aim shoots a ready padlock for you when a crowd is in its path
// (ripePen, like Las Vegas's signs). G.pens = [{ x, kind, s, ax, dir, t, cd, hit }].
//
// ZOMBIE RACCOONS (T.thief): they climb in over the walls and bite your WALLET, not you (thiefSteal: THIEF.steal coins from
// the player they reach, or from the richest one when they get to the generator), then leap back out over the walls and run
// for the far end of the field (thiefFlee). Shoot one on the way and your coins drop back out (killZombie); if it gets away,
// they're gone. ZOMBIE PARROTS (T.squawk) squawk BRAINS! now and then.
const PENS = { reach: 760, wall: 130, time: 16, rest: 40, lock: [60, 40], hitR: [16, 20], crowd: 8,
  rhino: { speed: 440, dmg: 130, knock: 720, w: 110, toss: -420 }, elephant: { speed: 310, dmg: 180, knock: 900, w: 150, toss: -520 } };
const PEN_IDLE = 0, PEN_OUT = 1, PEN_HOME = 2;
const THIEF = { steal: 20, flee: 1.7, leap: [820, 620] };

function penSetup() {   // startLevel and every startWave: every animal home and ready
  const L = G.level;
  G.pens = L && L.pens ? L.pens.map(([x, kind]) => ({ x, kind: PENS[kind] && kind !== 'reach' ? kind : 'rhino', s: PEN_IDLE, ax: x, dir: 1, t: 0, cd: 0, hit: new Set() })) : null;
}
const penLock = pen => [pen.x + PENS.lock[0], GROUND - PENS.lock[1]];
const penReady = pen => pen.s === PEN_IDLE && pen.cd <= 0;
function penOpen(pen) {
  if (!penReady(pen)) return;
  Object.assign(pen, { s: PEN_OUT, ax: pen.x, dir: 1, t: 0, hit: new Set() });
  const [lx, ly] = penLock(pen);
  sparks(lx, ly, 10, -Math.PI / 2, 1.4, '#ffd23f', 260); Sound.play('clang', lx);
  addText(pen.x, GROUND - 120, pen.kind === 'rhino' ? 'GO GET EM, ROSIE!' : 'STAMPEDE, BERTHA!', '#ffd23f', 18);
  Sound.play('stomp', pen.x);
}
// A player's bullet at a ready padlock (updateBullets in js/game.js).
function penHit(b) {
  if ((b.owner === null || b.owner === undefined) && !b.hand) return false;   // (not auto-fire's or soldiers' bullets; a player firing a tower gun can, v0.36)
  for (const pen of G.pens) {
    if (!penReady(pen)) continue;
    const [lx, ly] = penLock(pen);
    if (Math.abs(b.x - lx) < PENS.hitR[0] && Math.abs(b.y - ly) < PENS.hitR[1]) { penOpen(pen); return true; }
  }
  return false;
}
function penRay(sx, sy, dx, dy, end) {   // a laser, railgun or lightning beam through a padlock (fireLaser, fireTesla)
  for (const pen of G.pens) {
    if (!penReady(pen)) continue;
    const [lx, ly] = penLock(pen), t = rayBox(sx, sy, dx, dy, lx - PENS.hitR[0], ly - PENS.hitR[1], lx + PENS.hitR[0], ly + PENS.hitR[1]);
    if (t !== null && t <= end) penOpen(pen);
  }
}
function penBlast(x, y) {   // an explosion next to a padlock (worldBlast in js/game.js)
  if (!G.pens || Net.isGuest) return;
  for (const pen of G.pens) { const [lx, ly] = penLock(pen); if (Math.hypot(x - lx, y - ly) < 90) penOpen(pen); }
}
function ripePen(x, facing, range) {   // a ready pen with a crowd in its path: auto-aim shoots the padlock for you
  if (!G.pens || G.state !== 'playing') return null;
  let best = null, bn = 0;
  for (const pen of G.pens) {
    const [lx] = penLock(pen);
    if (!penReady(pen) || (lx - x) * facing <= 0 || Math.abs(lx - x) > range) continue;
    const n = G.zombies.reduce((k, z) => k + (!z.dead && !z.T.fly && z.onGround && z.x > pen.x - 200 && z.x < pen.x + PENS.reach ? 1 : 0), 0);
    if (n >= PENS.crowd && n > bn) { bn = n; best = pen; }
  }
  return best;
}
function penTarget(pen) { const [lx, ly] = penLock(pen), t = pen.tgt || (pen.tgt = { x: lx, y: ly + 18, h: 36, w: 20, vx: 0, uid: 0, T: {}, pen }); t.dead = !penReady(pen); return t; }

function updatePens(dt) {   // host
  if (!G.pens) return;
  const F = G.fort, near = (F ? F.outer : 0) + PENS.wall;
  for (const pen of G.pens) {
    if (pen.s === PEN_IDLE) { pen.cd = Math.max(0, pen.cd - dt); continue; }
    const A = PENS[pen.kind];
    pen.t += dt;
    if (pen.s === PEN_OUT) {
      pen.ax += pen.dir * A.speed * dt;
      if (pen.dir > 0 && pen.ax >= pen.x + PENS.reach) { pen.dir = -1; pen.hit.clear(); }
      else if (pen.dir < 0 && pen.ax <= Math.max(near, pen.x - 260)) { pen.dir = 1; pen.hit.clear(); }
      if (Math.random() < dt * 14) dust(pen.ax - pen.dir * A.w * 0.4, GROUND, 3);
      for (const z of G.zombies) {   // TRAMPLE
        if (z.dead || z.T.fly || z.ceil || pen.hit.has(z) || z.y < GROUND - 140 || Math.abs(z.x - pen.ax) > A.w / 2 + z.w / 2) continue;
        pen.hit.add(z);
        hurtZombie(z, A.dmg * (G.level.hp || 1), pen.dir * A.knock, A.toss, true);
        if (Math.random() < 0.5) Sound.play('thud', z.x);
        if (!z.dead && (z.T.boss || z.mass >= 8 || z.T.vehicle)) { pen.s = PEN_HOME; pen.dir = pen.ax > pen.x ? -1 : 1; G.shake = Math.max(G.shake, 6); addText(pen.ax, GROUND - 130, 'BONK!', '#ffd23f', 16); break; }   // a big one: BONK, and it trots home (v0.36: it used to turn round and ram it again and again, and killed a boss in a few seconds)
      }
      if (pen.t >= PENS.time) { pen.s = PEN_HOME; pen.dir = pen.ax > pen.x ? -1 : 1; }
    } else if (pen.s === PEN_HOME) {   // trotting home
      pen.ax += pen.dir * A.speed * 0.45 * dt;
      if ((pen.ax - pen.x) * pen.dir >= 0) { Object.assign(pen, { s: PEN_IDLE, ax: pen.x, dir: 1, cd: PENS.rest, t: 0 }); Sound.play('clang', pen.x); }
    }
  }
}

// ---- Zombie Raccoons and Parrots -----------------------------------------------------------------------------------------
// It reached you (or the generator: then the player with the most coins): it grabs a handful of coins and runs.
function thiefSteal(z, p) {
  if (!p) p = G.players.filter(q => !q.dead && q.prof).sort((a, b) => b.prof.coins - a.prof.coins)[0];
  const n = p && p.prof ? Math.min(THIEF.steal, Math.max(0, Math.floor(p.prof.coins))) : 0;
  if (p && n > 0) { p.prof.coins -= n; p.coinPulse = 1; addText(p.x, p.y - 80, `-${n} COINS! RACCOON!`, '#ffd23f', 14); }
  z.loot = n; z.fleeing = true; z.atkAnim = 0.35;
  Object.assign(z, { vy: -THIEF.leap[0], kbx: THIEF.leap[1], onGround: false, onPlat: null, climbW: null, pose: 0 });   // a big leap back out over the walls
  Sound.zombie(z, 'screech');
}
// zombies.js hands a raccoon running off with your coins over to this every frame.
function thiefFlee(z, dt) {
  z.facing = 1; z.walkT += dt * 2.5;
  z.vy = Math.min(z.vy + GRAV * dt, 1400); z.prevY = z.y; z.y += z.vy * dt;
  z.x += (z.speed * THIEF.flee + z.kbx) * dt; z.kbx *= Math.exp(-2 * dt);
  land(z);
  if (z.onGround && G.fort && G.fort.pads.some(w => w.type === 'wall' && wallStanding(w) && w.x > z.x && w.x - z.x < WALLS[w.kind].w / 2 + 30)) { z.vy = -THIEF.leap[0]; z.onGround = false; }   // a wall in the way: up and over it
  if (z.x > G.level.worldW - 30) {   // it got away!
    if (z.loot > 0) addText(G.level.worldW - 200, GROUND - 80, `A RACCOON GOT AWAY WITH ${z.loot} COINS!`, '#ff9a4a', 13);
    z.loot = 0; z.noCoins = true; z.hp = 0; killZombie(z, 0);
  }
  return true;
}
const SQUAWKS = ['BRAINS!', 'SQUAWK!', 'BRAAAINS!', 'POLLY WANTS BRAINS!'];
function squawk(z, dt) { if (Math.random() < dt * 0.22) addText(z.x, z.y - z.h - 12, pick(SQUAWKS), '#ffe14a', 11); }

// ---- Wi-Fi --------------------------------------------------------------------------------------------------------------
const penSnap = () => (G.pens ? G.pens.map(p => [p.s, Math.round(p.ax), p.dir, Math.round(p.cd), Math.round(p.t * 10) / 10]) : 0);
function applyPenSnap(a) {
  const L = G.level;
  if (!L || !L.pens) { G.pens = null; return; }
  if (!G.pens || G.pens.length !== L.pens.length) penSetup();
  if (!Array.isArray(a)) return;
  G.pens.forEach((pen, i) => {
    const v = Array.isArray(a[i]) ? a[i] : null;
    if (!v) return;
    pen.s = [PEN_IDLE, PEN_OUT, PEN_HOME].includes(v[0]) ? v[0] : PEN_IDLE;
    pen.ax = clamp(Number.isFinite(+v[1]) ? +v[1] : pen.x, 0, L.worldW); pen.dir = v[2] < 0 ? -1 : 1;
    pen.cd = clamp(+v[3] || 0, 0, PENS.rest); pen.t = clamp(+v[4] || 0, 0, 60);
  });
}

// ---- Drawing ------------------------------------------------------------------------------------------------------------
// drawFortBack: the pens. drawFortFront: the animals out of them (in front of the zombies they trample).
function drawPensBack(c) {
  if (!G.pens || typeof drawZooPen !== 'function') return;
  for (const pen of G.pens) {
    if (pen.x < G.camX - 200 || pen.x > G.camX + VW + 200) continue;
    // (open while she's out or on her way home, so the pen doesn't draw her asleep inside at the same time; it swings shut just after she's in)
    const open = pen.s === PEN_OUT ? Math.min(1, pen.t * 3) : pen.s === PEN_HOME ? 1 : pen.cd > PENS.rest - 0.4 ? clamp((pen.cd - (PENS.rest - 0.4)) / 0.4, 0, 1) : 0;
    drawZooPen(c, pen.x, pen.kind, open, penReady(pen), G.t);
  }
}
function drawPensLight(c) {   // after the night's darkness: a ready padlock still shines (drawFortHints in js/fort.js)
  if (!G.pens || typeof drawZooPenLight !== 'function') return;
  for (const pen of G.pens) if (pen.x > G.camX - 200 && pen.x < G.camX + VW + 200) drawZooPenLight(c, pen.x, penReady(pen), G.t);
}
function drawPensFront(c) {
  if (!G.pens) return;
  for (const pen of G.pens) {
    if (pen.s === PEN_IDLE || pen.ax < G.camX - 200 || pen.ax > G.camX + VW + 200) continue;
    const f = pen.kind === 'elephant' ? (typeof drawZooElephant === 'function' ? drawZooElephant : null) : (typeof drawZooRhino === 'function' ? drawZooRhino : null);
    if (f) f(c, pen.ax, GROUND, pen.dir, G.t, pen.s === PEN_OUT);
  }
}
