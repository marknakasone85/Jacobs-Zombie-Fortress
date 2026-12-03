'use strict';
// v0.44 ZOMBIE SIEGE WEAPONS (the owner: "What if the zombies were also setting up their own stuff? Like building a catapult,
// siege weapons etc. those could have their own health... Otherwise a lot of sitting there holding the trigger"; picked the
// Catapult, the Siege Tower and the Trebuchet, "throwing stuff but not all of them"). They're zombies (ZTYPES, T.siege), so
// every gun, trap and blast hurts them, the kill counter counts them and Wi-Fi sends them like any zombie (item 25 = build).
// - CATAPULT: rolled out to a spot SIEGE.catapult.spot past your outer wall, then BUILT there (z.build 0 -> 1 over `build` s:
//   a building site you can see growing; stop it before it's done). Built, it lobs boulders at your outermost wall, or now
//   and then at a tower gun (a hit knocks the gun out for a few seconds, like the Florida Swamp's lightning: pad.stormT).
// - TREBUCHET: built further out (the long guns' job), it throws flaming shots right over the walls at the generator.
// - SIEGE TOWER: no throwing. Pushed slowly to your outermost standing wall; there its ramp comes down (pose 1) and the
//   zombies inside (T.carry) climb out over the top of the wall, one every SIEGE.tower.every s. Wrecked, the rest bail out.
// They're wooden (T.burn: fire hurts them double) and too big to freeze, pin or lift (T.vehicle).
const SIEGE = {
  catapult: { spot: [430, 700], build: 9, every: [4.5, 6.5], windup: 0.55, towerShot: 0.35, shot: 'boulder', name: 'CATAPULT' },
  trebuchet: { spot: [800, 1080], build: 13, every: [7, 9], windup: 0.9, shot: 'fireball', name: 'TREBUCHET' },
  tower: { every: 0.75 },
  launch: { catapult: [17, -71], trebuchet: [61, -188] },   // where the shot leaves (local units of the drawing at BASE_H, at the throw: the bucket, the sling)
};
function siegeAI(z, dt) {   // zombies.js, before the usual moving: it does its own moving (true = done)
  const S = z.T.siege, F = G.fort;
  if (!z.siegeOn) {   // (its own flag: a scene or a test may set z.build first)
    z.siegeOn = true; if (z.build === undefined) z.build = S === 'tower' ? 1 : 0; if (z.cd === undefined) z.cd = rand(1.5, 3); z.unT = z.unT || 1; z.carried = z.carried || 0;
    if (S !== 'tower' && z.spotX === undefined) { const C = SIEGE[S], out = F ? F.outer : G.level.worldW * 0.4; z.spotX = clamp(out + rand(C.spot[0], C.spot[1]), out + 220, G.level.worldW - 90); const m = G.level.moat; if (m && z.spotX > m[0] - 40 && z.spotX < m[1] + 40) z.spotX = m[1] + 60; }   // (not in the Volcano's lava)
  }
  z.vx = 0;
  if (z.poseT > 0 && (z.poseT -= dt) <= 0) z.pose = 0;
  if (S === 'tower') siegeTower(z, dt);
  else if (Math.abs(z.x - z.spotX) > 3 && z.build <= 0) { z.vx = Math.sign(z.spotX - z.x) * z.speed; z.facing = -1; }   // rolling out to its spot (back out too, when it came in nearer than that)
  else if (z.build < 1) {   // the zombies building it
    z.build = Math.min(1, z.build + dt / SIEGE[S].build);
    if (Math.random() < dt * 3) { Sound.play('clink', z.x); sparks(z.x + rand(-z.w * 0.4, z.w * 0.4), z.y - rand(10, z.h * z.build + 10), 2, -Math.PI / 2, 1.2, '#ffe0a0', 160); }
    if (z.build >= 1) { addText(z.x, z.y - z.h - 20, SIEGE[S].name + ' READY!', '#ff9a4a', 15); Sound.play('thud', z.x); }
  } else if (z.throwT > 0) { if ((z.throwT -= dt) <= 0) siegeLaunch(z); }
  else if ((z.cd -= dt) <= 0) z.throwT = SIEGE[S].windup;
  z.x = clamp(z.x + (z.vx + z.kbx) * dt, 30, G.level.worldW - 30); z.kbx *= Math.exp(-6 * dt);
  z.prevY = z.y; z.y = groundAt(z.x); z.vy = 0; z.onGround = true; z.walkT += Math.abs(z.vx) * dt / 10;
  return true;
}
function siegeLaunch(z) {
  const S = z.T.siege, C = SIEGE[S], L = SIEGE.launch[S], s = z.h / (BASE_H[z.T.body] || z.h), F = G.fort;
  const x = z.x + z.facing * L[0] * s, y = z.y + L[1] * s;
  let tx, ty, pad = null;
  if (S === 'trebuchet' || !F) { tx = F ? F.gen.x : z.x - 600; ty = GROUND - 50; }
  else {
    const guns = F.pads.filter(p => p.type === 'tower' && p.kind && !p.fixed);
    const wall = F.pads.filter(p => p.type === 'wall' && wallStanding(p) && p.x < z.x).sort((a, b) => b.x - a.x)[0];
    if (guns.length && (Math.random() < C.towerShot || !wall)) { pad = pick(guns); tx = pad.x; ty = turretBase(pad) - 20; }
    else if (wall) { tx = wall.x + rand(-6, 6); ty = GROUND - WALLS[wall.kind].h + 8; }
    else { tx = F.gen.x; ty = GROUND - 50; }
  }
  const d = Math.max(150, Math.abs(tx - x));
  let v = Math.sqrt(SHOT_G * d) * 1.08, a = shotLob(x, y, tx, ty, v);
  if (a === null) { v *= 1.25; a = shotLob(x, y, tx, ty, v); }
  if (a === null) a = Math.PI + 0.8;
  G.shots.push({ kind: C.shot, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 7, rot: 0 });
  z.pose = 1; z.poseT = 0.7; z.cd = rand(C.every[0], C.every[1]);
  Sound.play(S === 'trebuchet' ? 'fireball' : 'thud', z.x); dust(z.x, z.y, 6);
}
// The siege tower: roll up to the outermost standing wall, ramp down, zombies out over the top.
function siegeTower(z, dt) {
  const F = G.fort;
  const w = F ? F.pads.filter(p => p.type === 'wall' && wallStanding(p) && p.x < z.x).sort((a, b) => b.x - a.x)[0] : null;
  const face = w ? w.x + WALLS[w.kind].w / 2 + z.w * 0.45 : (F ? F.gen.x + 70 + z.w / 2 : -1e9);
  z.facing = -1;
  if (z.x > face + 2) { z.vx = -z.speed; z.pose = 0; return; }
  z.x = Math.max(z.x, face); z.pose = 1;   // the ramp is down
  if (z.carried < z.T.carry && (z.unT -= dt) <= 0) { z.unT = SIEGE.tower.every; siegeTroop(z, w); }
}
function siegeTroop(z, w) {
  z.carried++;
  const tr = z.T.troop, m = spawnZombie(tr[randi(0, tr.length - 1)]);
  const top = w ? GROUND - WALLS[w.kind].h : GROUND - 40, x = w ? w.x - WALLS[w.kind].w / 2 - 8 : z.x - z.w / 2 - 10;
  Object.assign(m, { x, y: top - 6, prevY: top - 6, vy: -160, onGround: false, kbx: -rand(40, 120), facing: -1 });
  dust(x, top, 3);
  if (!G.siegeSaid) { G.siegeSaid = true; addText(z.x, z.y - z.h - 20, 'OVER THE WALL!', '#ff7a59', 15); }
}
// A boulder or a fireball hitting a wall or a tower gun on the way (bosses.js updateShots).
function siegeShotHit(q) {
  const F = G.fort, S = SHOT_KINDS[q.kind];
  if (!F) return false;
  for (const w of F.pads) if (w.type === 'wall' && wallStanding(w) && Math.abs(q.x - w.x) < WALLS[w.kind].w / 2 + S.r && q.y > GROUND - WALLS[w.kind].h) return true;
  if (q.kind === 'boulder') for (const p of F.pads) if (p.type === 'tower' && p.kind && Math.abs(q.x - p.x) < 34 && q.y > turretBase(p) - 50 && q.y < turretBase(p) + 6) { q.tower = p; return true; }
  return false;
}
function siegeSplat(q, y) {   // bosses.js shotSplat
  const S = SHOT_KINDS[q.kind];
  fortBlast(q.x, y, S.blast, S.wall);
  for (const p of G.players) if (!p.dead && Math.hypot(p.x - q.x, (p.y - 30) - y) < S.blast) hurtPlayer(p, S.dmg, Math.sign(p.x - q.x) || 1, S.knock);
  if (q.tower && !q.tower.fixed) { q.tower.stormT = Math.max(q.tower.stormT || 0, 4); addText(q.tower.x, turretBase(q.tower) - 70, 'GUN HIT!', '#ffb02e', 14); }   // (KNOCKED OUT! over it, like a lightning strike)
  G.shake = Math.max(G.shake, q.kind === 'fireball' ? 10 : 8);
  if (q.kind === 'boulder') {
    dust(q.x, y, 14, '#9a968e'); smoke(q.x, y - 4, 5, 12, '#8a867e');
    for (let i = 0; i < 10; i++) addPart({ type: 'shell', x: q.x + rand(-8, 8), y: y - rand(2, 12), vx: rand(-280, 280), vy: rand(-420, -160), g: 1500, life: rand(0.7, 1.2), size: rand(2.4, 4.6), col: pick(['#85858c', '#6a6a72', '#a8a8b0']), rot: rand(6), vr: rand(-12, 12), bounce: 0.3 });
    Sound.play('thud', q.x);
  } else {   // the fireball: a burst of flame, a big fire, wooden walls alight
    const P = S.pool;
    flashAt(q.x, y, 120); fireBurst(q.x, y, 24, 1.1); smoke(q.x, y, 8, 14, '#3e3846'); ring(q.x, y, S.blast, '#ffb02e', 0.4);
    if (G.fort) for (const w of G.fort.pads) if (w.type === 'wall' && Math.abs(w.x - q.x) < S.blast + WALLS.wood.w) igniteWall(w);
    if (y > groundAt(q.x) - 14) G.pools.push({ kind: 'fire', x: q.x, y: groundAt(q.x), w: P.w, t: P.t, max: P.t, dps: P.dps, tick: 0 });
    Sound.play('boom', q.x);
  }
}
