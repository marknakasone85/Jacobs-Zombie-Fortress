'use strict';
// The newer bosses (their stats are in ZTYPES in js/zombies.js, and each level names its boss in js/levels.js):
//   Mr. Mower (Maple Street)     a grumpy zombie dad in a bathrobe on a ride-on mower. Revs up, then charges.
//   The Rat King (Downtown)      a giant sewer rat with a crown. Huge pounces.
//   The Yeti (Frozen Forest)     throws giant snowballs and stomps the ground.
//   King Bloat (Desert Gas Stop) spits goo and belly-flops. When he pops, four little bloaters burst out.
//   The Zombie Tank (Military Base, Part 2) parks out of reach and SHELLS your walls, then the generator (tankAI).
//                (its picture is drawZombieTank in js/creatures.js)
//   The Mummy King (Desert Fort, Part 2) stops now and then, raises his staff, and mummies climb out of the sand.
//                (his pictures are in js/specials.js, with the mummy's bandages)
// Also here: the things bosses throw at you (G.shots).

const SHOT_KINDS = Object.assign(Object.create(null), {   // no prototype, like WMAP
  snow: { r: 13, dmg: 16, knock: 1.3 },   // the Yeti's snowballs
  goo: { r: 11, dmg: 14, knock: 1 },      // King Bloat's goo
  brick: { r: 9, dmg: 10, knock: 1 },     // the Junk Thrower's junk (js/specials.js): bricks, tin cans and old boots
  can: { r: 8, dmg: 8, knock: 0.8 },
  boot: { r: 9, dmg: 9, knock: 0.9 },
  coconut: { r: 11, dmg: 16, knock: 1.2 },   // Captain Crab's coconuts (js/creatures.js)
  rock: { r: 12, dmg: 18, knock: 1.4 },      // Bigfoot's rocks (v0.13)
  shell: { r: 10, dmg: 24, knock: 1.6, wall: 80, blast: 95 },   // the Zombie Tank's shells: they blow up (wall = damage to walls, half to the generator)
  bomb: { r: 9, dmg: 16, knock: 1.4, wall: 45, blast: 75 },     // v0.14: bombs from an empty Zombie Helicopter (they blow up like shells)
  fire: { r: 10, dmg: 6, knock: 0.5, wall: 10, blast: 38, pool: { w: 40, t: 2.5, dps: 25 } },   // v0.17: the Zombie Dragon's fire breath (sets wooden walls alight)
  jug: { r: 9, dmg: 10, knock: 0.8, wall: 12, blast: 40, pool: { w: 44, t: 3, dps: 20 } },   // v0.35: a Jug Thrower's flaming clay jug (like the dragon's fire: wood catches fire)
  boulder: { r: 16, dmg: 26, knock: 1.8, wall: 130, blast: 70 },   // v0.44: a Zombie Catapult's boulder (js/siege.js): walls and tower guns
  fireball: { r: 18, dmg: 24, knock: 1.6, wall: 140, blast: 100, pool: { w: 80, t: 4, dps: 35 } },   // v0.44: a Zombie Trebuchet's flaming shot at the generator
});
const JUNK = ['brick', 'can', 'boot'];
const SHOT_IDS = Object.keys(SHOT_KINDS);
const SHOT_G = 980, THROW_WIND = 0.55;
const GRASS = ['#7ccf4a', '#5fae3a', '#a8e070'];

// ---- Throwing -------------------------------------------------------------------
// Stop, wind up (pose 1) and throw at whoever is closest, now and then.
function bossThrowAI(z, target, adx, dir, dt) {
  z.throwCd -= dt;
  if (z.throwT > 0) {
    z.throwT -= dt; z.vx = 0; z.pose = 1;
    if (z.throwT <= 0) { z.pose = 0; bossThrow(z, target); z.throwCd = rand(2.6, 4.2); }
    return;
  }
  if (z.onGround && z.throwCd <= 0 && adx > 140 && adx < 700 && !(z.chargeT > 0) && !(z.windT > 0)) { z.throwT = THROW_WIND; z.facing = dir; Sound.zombie(z, 'screech'); }
}
// Lobs it in an arc so it comes down where the player is (or is about to be).
function bossThrow(z, target) {
  const kind = z.T.throws === 'junk' ? pick(JUNK) : z.T.throws, S = SHOT_KINDS[kind];
  if (!S) return;
  const sx = z.x + z.facing * z.w * 0.3, sy = z.y - z.h * 0.92;
  const tx = target.x + (target.vx || 0) * 0.25, ty = target.y - 30, t = clamp(Math.abs(tx - sx) / 520, 0.5, 1.0);
  G.shots.push({ kind, x: sx, y: sy, vx: (tx - sx) / t, vy: (ty - sy - 0.5 * SHOT_G * t * t) / t, rot: 0, life: 3 });
  Sound.play('toss', z.x);
  if (kind === 'goo') goo(sx, sy, 6, z.facing);
}
function updateShots(dt) {
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const q = G.shots[i], S = SHOT_KINDS[q.kind];
    q.life -= dt; q.vy += SHOT_G * dt; q.x += q.vx * dt; q.y += q.vy * dt;
    q.rot = q.kind === 'shell' || q.kind === 'bomb' ? Math.atan2(q.vy, q.vx) : q.rot + dt * 7 * (Math.sign(q.vx) || 1);   // a shell points the way it flies
    let hit = false;
    for (const p of G.players) {
      if (p.dead || Math.abs(p.x - q.x) > p.w / 2 + S.r || q.y < p.y - p.h - S.r || q.y > p.y + S.r) continue;
      hurtPlayer(p, S.dmg, Math.sign(q.vx) || 1, S.knock); hit = true; break;
    }
    if (!hit && (q.kind === 'boulder' || q.kind === 'fireball') && siegeShotHit(q)) hit = true;   // (a siege weapon's shot on a wall or a tower gun, v0.44)
    if (!hit && (q.kind === 'fire' || q.kind === 'jug') && G.fort) for (const w of G.fort.pads) if (wallStanding(w) && Math.abs(q.x - w.x) < WALLS[w.kind].w / 2 + S.r && q.y > GROUND - WALLS[w.kind].h) { hit = true; break; }   // dragon fire splashes on a wall
    if (hit || q.y >= groundAt(q.x) - 4 || q.life <= 0 || q.x < -50 || q.x > G.level.worldW + 50) { shotSplat(q); G.shots.splice(i, 1); }
  }
}
function shotSplat(q) {
  const y = Math.min(q.y, groundAt(q.x) - 4);
  if (q.kind === 'snow') {   // POOF
    smoke(q.x, y, 9, 10, '#f0f6ff'); sparks(q.x, y, 14, -Math.PI / 2, 1.3, '#ffffff', 320);
    Sound.play('crack', q.x);
  } else if (q.kind === 'coconut') {   // BONK: it cracks in half
    for (const d of [-1, 1]) addPart({ type: 'goo', x: q.x, y, vx: d * rand(80, 160), vy: rand(-260, -160), g: 1400, life: 0.8, size: 5, col: '#6a4a2a', floor: true });
    sparks(q.x, y, 8, -Math.PI / 2, 1.2, '#f4f0e8', 220); Sound.play('drumhit', q.x);
  } else if (q.kind === 'rock') {   // CRUNCH: Bigfoot's rock breaks up into dust and gravel
    dust(q.x, y, 8, '#9a968e'); smoke(q.x, y - 4, 3, 8, '#8a867e');
    for (let i = 0; i < 7; i++) addPart({ type: 'shell', x: q.x + rand(-6, 6), y: y - rand(2, 10), vx: rand(-220, 220), vy: rand(-360, -140), g: 1500, life: rand(0.7, 1.1), size: rand(1.8, 3.6), col: pick(['#85858c', '#6a6a72', '#a8a8b0']), rot: rand(6), vr: rand(-14, 14), bounce: 0.3 });
    Sound.play('thud', q.x);
  } else if (q.kind === 'shell' || q.kind === 'bomb') {   // BOOM: it hurts the walls (and the generator) and anyone close, not the zombies
    const S = SHOT_KINDS[q.kind];
    fortBlast(q.x, y, S.blast, S.wall);
    for (const p of G.players) if (!p.dead && Math.hypot(p.x - q.x, (p.y - 30) - y) < S.blast) hurtPlayer(p, S.dmg, Math.sign(p.x - q.x) || 1, S.knock);
    flashAt(q.x, y, 110); fireBurst(q.x, y, 20, 0.9); smoke(q.x, y, 10, 14, '#3e3846'); ring(q.x, y, S.blast, '#ffd27a', 0.4);
    G.shake = Math.max(G.shake, 9); Sound.play('boom', q.x);
  } else if (q.kind === 'fire' || q.kind === 'jug') {   // the dragon's fire (and a flaming jug, v0.35): it splashes, scorches the walls, sets wood alight and leaves a little fire
    const S = SHOT_KINDS[q.kind], P = S.pool;
    if (q.kind === 'jug') { for (let i = 0; i < 6; i++) addPart({ type: 'shell', x: q.x + rand(-5, 5), y: y - rand(2, 8), vx: rand(-200, 200), vy: rand(-300, -120), g: 1500, life: rand(0.6, 1), size: rand(2, 3.4), col: pick(['#a8703a', '#8a5a2e', '#c89a5a']), rot: rand(6), vr: rand(-14, 14), bounce: 0.3 }); Sound.play('clink', q.x); }   // (bits of the jug)
    fortBlast(q.x, y, S.blast, S.wall);
    if (G.fort) for (const w of G.fort.pads) if (w.type === 'wall' && Math.abs(w.x - q.x) < S.blast + WALLS.wood.w) igniteWall(w);   // (js/fort.js)
    for (const p of G.players) if (!p.dead && Math.hypot(p.x - q.x, (p.y - 30) - y) < S.blast) hurtPlayer(p, S.dmg, Math.sign(p.x - q.x) || 1, S.knock);
    if (y > groundAt(q.x) - 12) G.pools.push({ kind: 'fire', x: q.x, y: groundAt(q.x), w: P.w, t: P.t, max: P.t, dps: P.dps, tick: 0 });
    fireBurst(q.x, y, 5, 0.5);
  } else if (q.kind === 'boulder' || q.kind === 'fireball') {   // a siege weapon's shot (v0.44, js/siege.js)
    siegeSplat(q, y);
  } else if (JUNK.includes(q.kind)) {   // clonk
    dust(q.x, y, 4, q.kind === 'brick' ? '#b8705a' : '#a8a4b0'); Sound.play('clink', q.x);
  } else {
    goo(q.x, y, 16, 0, 1.4); Sound.play('splat', q.x);
  }
}
function drawShots(c) {
  for (const q of G.shots) {
    c.save(); c.translate(q.x, q.y); c.rotate(q.rot || 0);
    if (q.kind === 'snow') {
      circle(c, 0, 0, 13, '#e2eef8'); circle(c, -2.5, -2.5, 9, '#f6fbff'); circle(c, -5, -5, 3, '#ffffff');
      c.fillStyle = 'rgba(120,150,190,0.35)'; c.beginPath(); c.arc(0, 0, 13, 0.4, Math.PI - 0.4); c.fill();
    } else if (JUNK.includes(q.kind)) {
      drawJunk(c, q.kind);   // js/specials.js
    } else if (q.kind === 'jug') {   // a flaming clay jug, tumbling (js/specials.js)
      if (typeof drawFlamingJug === 'function') drawFlamingJug(c, G.t); else { circle(c, 0, 0, 8, '#a8703a'); circle(c, 0, -9, 4, '#ffb02e'); }
    } else if (q.kind === 'fire') {   // a blob of dragon fire (js/fortart.js)
      if (typeof drawFireball === 'function') drawFireball(c, 0, 0, 10, G.t + q.x * 0.01); else circle(c, 0, 0, 9, '#ff9a2a');
    } else if (q.kind === 'shell') {   // a tank shell with a glowing tail
      c.globalCompositeOperation = 'lighter'; poly(c, [-8, -3, -26, 0, -8, 3], 'rgba(255,170,60,0.8)'); c.globalCompositeOperation = 'source-over';
      fillRR(c, -9, -4, 16, 8, 3, '#8a8a6a'); poly(c, [7, -4, 14, 0, 7, 4], '#b8a050'); c.fillStyle = '#5a5a44'; c.fillRect(-4, -4, 2, 8);
    } else if (q.kind === 'bomb') {   // a fat little bomb with fins and a blinking light
      fillRR(c, -9, -5, 17, 10, 5, '#4a4e3a'); poly(c, [-8, -2, -15, -6, -15, 6, -8, 2], '#3a3e2e'); c.fillStyle = '#c9a227'; c.fillRect(-2, -5, 2, 10);
      if (Math.floor(G.t * 10) % 2) circle(c, 6, 0, 2, '#ff4a3a');
    } else if (q.kind === 'boulder') {   // a Zombie Catapult's boulder (v0.44: js/creatures.js)
      c.rotate(-(q.rot || 0)); if (typeof sgDrawBoulderShot === 'function') sgDrawBoulderShot(c, 16, q.rot || 0); else drawBoulder(c, 16, false, q.rot || 0);   // (it turns itself: the light stays up top)
    } else if (q.kind === 'fireball') {   // a Zombie Trebuchet's flaming shot
      c.rotate(-(q.rot || 0));
      if (typeof sgDrawFireballShot === 'function') sgDrawFireballShot(c, 18, G.t, Math.atan2(q.vy, q.vx)); else if (typeof drawFireball === 'function') drawFireball(c, 0, 0, 18, G.t); else circle(c, 0, 0, 16, '#ff9a2a');
    } else if (q.kind === 'rock') {   // a lumpy grey boulder (drawBoulder in js/creatures.js: it tumbles, lit from the top left)
      c.rotate(-(q.rot || 0)); drawBoulder(c, 12, false, q.rot || 0);
    } else if (q.kind === 'coconut') {
      circle(c, 0, 0, 11, '#6a4a2a'); c.strokeStyle = '#4a3218'; c.lineWidth = 1.2; c.beginPath();
      for (let i = 0; i < 5; i++) { c.moveTo(-9 + i * 4, -7); c.lineTo(-7 + i * 4, 7); } c.stroke();
      for (const [ex, ey] of [[-3, -4], [2, -5], [0, 0]]) circle(c, ex, ey, 1.3, '#2a1a0a');
    } else {
      circle(c, 0, 0, 11, '#7aa82a'); circle(c, -1.5, -1.5, 8.5, '#9acd32'); circle(c, -4, -4, 2.6, '#e0ff9a');
      circle(c, 7, 6, 4, '#9acd32'); circle(c, -8, 5, 3, '#7aa82a');
    }
    c.restore();
  }
}

// ---- Special touches --------------------------------------------------------------
function bossExtras(z, dt) {
  if (z.T.body !== 'mower' || z.dead) return;
  const fast = z.chargeT > 0;
  if (z.onGround && Math.abs(z.vx) > 20 && Math.random() < dt * (fast ? 40 : 10)) {   // grass clippings fly out the side
    addPart({ type: 'goo', x: z.x - z.facing * 10, y: z.y - 6, vx: -z.facing * rand(60, 220), vy: rand(-280, -90), g: 1200, life: rand(0.4, 0.8), size: rand(1.5, 2.6), col: pick(GRASS), floor: true });
  }
  if ((z.windT > 0 || fast) && Math.random() < dt * 20) smoke(z.x - z.facing * 47, z.y - 74, 1, 6, '#6a6474');   // exhaust
}
// SPLOOOSH! A huge goo blast... and four little bloaters burst out of him.
function kingBloatPop(z) {
  const x = z.x, y = z.y - z.h * 0.5;
  goo(x, y, 60, 0, 2.4); ring(x, y, 200, '#c8f05a', 0.5); ring(x, y, 120, '#e8ff9a', 0.35); flashAt(x, y, 160);
  G.shake = Math.max(G.shake, 18);
  Sound.play('slime', x);
  for (const q of G.zombies) if (!q.dead && q !== z && Math.hypot(q.x - x, (q.y - q.h / 2) - y) < 200) hurtZombie(q, 120, (Math.sign(q.x - x) || 1) * 320, -220, true);
  for (const p of G.players) if (!p.dead && Math.hypot(p.x - x, (p.y - 32) - y) < 130) hurtPlayer(p, 16, Math.sign(p.x - x) || 1, 1.4);
  blastBarrels(x, y, 200);
  for (let i = 0; i < z.T.minis; i++) {   // the kill counter already counts them (waveSize)
    const b = spawnZombie('bloater');
    const off = i - (z.T.minis - 1) / 2;
    b.x = clamp(x + off * 34, 30, G.level.worldW - 30); b.y = z.y - 30; b.prevY = b.y;
    b.vy = -rand(420, 560); b.kbx = off * 170; b.onGround = false;
  }
}

// ---- The Zombie Tank ------------------------------------------------------------------------
// It drives at the fort, but when a standing wall (or, with no walls left on its side, the generator) is in range it
// stops out of reach (min..range away) and shells it every few seconds (pose 1 for a moment = the gun recoils).
const TANK = { range: 640, min: 190, every: [2.4, 3.2], first: [1, 2] };
function tankAI(z, dt) {
  if (!G.fort) return;
  if (z.fireT > 0 && (z.fireT -= dt) <= 0) z.pose = 0;
  const gx = G.fort.gen.x, side = Math.sign(z.x - gx) || 1;
  let tx = null;   // the outer face of the nearest standing wall between it and the generator
  for (const w of G.fort.pads) {
    if (!wallStanding(w) || w.side !== side || (z.x - w.x) * side <= 0) continue;
    const face = w.x + side * (WALLS[w.kind].w / 2 + 8);
    if (tx === null || Math.abs(face - z.x) < Math.abs(tx - z.x)) tx = face;
  }
  if (tx === null) tx = gx + side * 70;
  const d = Math.abs(tx - z.x);
  if (z.tankCd === undefined) z.tankCd = rand(TANK.first[0], TANK.first[1]);
  if (d > TANK.range || d < TANK.min || !z.onGround) return;
  z.vx = 0; z.facing = -side;   // park and aim
  if ((z.tankCd -= dt) > 0) return;
  z.tankCd = rand(TANK.every[0], TANK.every[1]); z.pose = 1; z.fireT = 0.3;
  const sx = z.x - side * z.w * (z.T.gunX || 0.5), sy = z.y - z.h * (z.T.gunY || 0.72), ty = GROUND - 8;   // (the Zombie Mech's cannon arm is up high, v0.20)
  for (let i = 0; i < (z.T.salvo || 1); i++) {   // (the Zombie Mech fires two at a time: one a bit short, one a bit long)
    const t = clamp(d / 520, 0.7, 1.3) * (1 + i * 0.12), aim = tx + side * i * 30;
    G.shots.push({ kind: 'shell', x: sx, y: sy, vx: (aim - sx) / t, vy: (ty - sy - 0.5 * SHOT_G * t * t) / t, rot: 0, life: 3 });
  }
  flashAt(sx, sy, 70); smoke(sx, sy, 6, 12, '#6a6474'); G.shake = Math.max(G.shake, 5);
  Sound.play('hcannon', z.x);
}

// ---- The Mummy King -------------------------------------------------------------------------
// Every few seconds he stops and holds his staff up high (pose 1), and RAISE.n mummies climb out of the sand behind him.
// T.raise = how many he raises in all. When he falls, the rest climb out at once (killZombie), so the kill counter
// (brood in js/zombies.js) stays exact.
const RAISE = { first: [3, 5], every: [7, 10], wind: 1.1, n: 2 };
function mummyKingAI(z, dt) {
  if (z.raised === undefined) { z.raised = 0; z.raiseCd = rand(RAISE.first[0], RAISE.first[1]); }
  if (z.raiseT > 0) {
    z.vx = 0; z.pose = 1;
    if (Math.random() < dt * 25) addPart({ type: 'spark', x: z.x + z.facing * 40 + rand(-10, 10), y: z.y - z.h - rand(0, 20), vx: rand(-40, 40), vy: rand(-120, -40), g: 0, life: 0.5, size: 3, col: z.T.raiseType === 'bunny' ? '#e8b8ff' : z.T.raiseRun ? '#ffe08a' : '#7affd8' });   // (The Great Zombini's magic is lilac)
    if ((z.raiseT -= dt) <= 0) { z.raiseT = 0; z.pose = 0; raiseMummies(z, z.T.raiseN || RAISE.n); z.raiseCd = rand(RAISE.every[0], RAISE.every[1]); }   // (raiseN: the Guinea Pig King's stampede, v0.40)
    return;
  }
  if (z.raised >= z.T.raise || !z.onGround || z.stomping) return;
  if ((z.raiseCd -= dt) <= 0) {
    z.raiseT = RAISE.wind; z.pose = 1;
    addText(z.x, z.y - z.h - 30, z.T.raiseText || 'RISE, MY MUMMIES!', '#7affd8', 15);   // (The Great Zombini: ABRACADABRA!, v0.22)
    Sound.zombie(z, 'screech');
  }
}
function raiseMummies(z, n) {
  n = Math.min(n, z.T.raise - (z.raised || 0));
  for (let i = 0; i < n; i++) {
    z.raised = (z.raised || 0) + 1;
    const hat = z.T.raiseType === 'bunny' || z.T.raiseType === 'croc';   // The Great Zombini (v0.22): bunnies jump out of his hat, not out of the sand; Momma Gator's babies jump off her back (v0.34)
    if (ZTYPES[z.T.raiseType] && ZTYPES[z.T.raiseType].fly) {   // The Bat Queen (v0.32): bats fly out from under her wings
      const b = spawnZombie(z.T.raiseType), x = clamp(z.x + rand(-z.w * 0.4, z.w * 0.4), 30, G.level.worldW - 30), y = z.y - z.h * rand(0.3, 0.7);
      Object.assign(b, { x, y, prevY: y, vy: 0, kbx: -rand(80, 200), facing: -1 }); smoke(x, y, 3, 8, '#6a4a7a'); continue;
    }
    if (z.T.raiseRun) {   // The Guinea Pig King (v0.40, js/kings.js): a STAMPEDE bursts out from under his cape and runs on ahead, wild for a few
      // seconds (born behind him they piled up behind his big body and never got past it)
      const r = spawnZombie(z.T.raiseType), x = clamp(z.x + z.facing * (z.w * 0.4 + 16 + i * 26) + rand(-8, 8), 30, G.level.worldW - 30), y = groundAt(x);
      Object.assign(r, { x, y, prevY: y, vy: -rand(120, 240), onGround: false, kbx: z.facing * rand(120, 260), facing: z.facing, rage: rand(3, 5) });
      dust(x, y, 6); continue;
    }
    const m = spawnZombie(z.T.raiseType || 'mummy'), x = clamp(hat ? z.x + rand(-10, 10) : z.x - z.facing * (60 + i * 55) + rand(-15, 15), 30, G.level.worldW - 30);
    const y = hat ? z.y - z.h * 1.2 : GROUND;
    Object.assign(m, { x, y, prevY: y, vy: hat ? -rand(300, 420) : -360, onGround: false, kbx: hat ? z.facing * rand(60, 200) : 0, facing: z.facing });
    if (hat) { smoke(x, y, 6, 10, z.T.raiseType === 'croc' ? '#9ab8a0' : '#d8c8f0'); if (z.T.raiseType !== 'croc') sparks(x, y, 8, -Math.PI / 2, 1.2, '#e8b8ff', 260); }
    else { dust(x, GROUND, 14); smoke(x, GROUND - 10, 5, 10, '#c8a070'); ring(x, GROUND - 8, 44, '#e8c080', 0.35); }
  }
  if (n > 0) Sound.play('thud', z.x);
}

// ---- Zombie vehicles (v0.14) --------------------------------------------------------------------------------------------
// The Zombie Helicopter (ZTYPES.heli) flies in high over the field, stops over a spot out in front of your walls and
// drops its paratroopers a few at a time (pose 1 = the side door is open); the last ones it drops over the fort, so they
// land inside. Empty, it hovers over your outer wall and drops bombs on it until you shoot it down: it CRASHES in a big
// blast that hurts the zombies under it (heliCrash). alt = how high it flies, front = how far out in front of the outer wall
// it stops, group = troopers per drop.
const HELI = { alt: [230, 290], front: [140, 420], first: [1, 1.8], every: [2.2, 3.2], group: 2, bomb: [5, 7], crash: { radius: 230, dmg: 420, knock: 600, blast: 420 }, wreck: { w: 170, t: 5, dps: 45 }, after: [0.3, 0.65], small: { radius: 120, dmg: 180, knock: 360, blast: 180 } };
const heliSpot = (z, inside) => {
  const F = G.fort, out = F ? F.outer : G.camX + VW * 0.6;
  return clamp(inside && F ? rand(F.gen.x + 260, out - 40) : out + rand(HELI.front[0], HELI.front[1]), 80, G.level.worldW - 80);
};
function heliAI(z, dt) {
  const T = z.T, F = G.fort;
  if (z.alt === undefined) { z.alt = T.alt ? rand(T.alt[0], T.alt[1]) : rand(HELI.alt[0], HELI.alt[1]);   // (the Zombie Blimp flies higher, v0.21)
    z.carried = 0; z.dropCd = rand(HELI.first[0], HELI.first[1]); z.bombCd = rand(HELI.bomb[0], HELI.bomb[1]); z.spot = heliSpot(z, false); }
  if (z.doorT > 0 && (z.doorT -= dt) <= 0) z.pose = 0;
  const dx = z.spot - z.x, ty = GROUND - z.alt + Math.sin(G.t * 1.7 + z.phase) * 9;
  z.vx = Math.abs(dx) < 6 ? 0 : Math.sign(dx) * Math.min(z.speed, Math.abs(dx) * 1.4 + 20);
  if (F || z.vx) z.facing = F ? -1 : Math.sign(z.vx);   // nose towards the fort
  z.prevY = z.y; z.y += (ty - z.y) * Math.min(1, dt * 2); z.vy = 0;
  z.x = clamp(z.x + (z.vx + z.kbx) * dt, 30, G.level.worldW - 30); z.kbx *= Math.exp(-3 * dt);
  z.walkT += dt; z.onGround = false;
  if (Math.abs(dx) > 40) return;
  if (z.carried < T.carry) {   // over the spot: open the door and drop a few
    if ((z.dropCd -= dt) > 0) return;
    for (let i = 0; i < HELI.group && z.carried < T.carry; i++) dropTrooper(z, i);
    z.pose = 1; z.doorT = 0.7; z.dropCd = rand(HELI.every[0], HELI.every[1]);
    z.spot = heliSpot(z, T.carry - z.carried <= HELI.group);   // move on (the last ones land inside the fort)
    return;
  }
  // Empty: bomb the outer wall that's still standing (or the generator).
  const w = F && F.pads.filter(p => p.type === 'wall' && wallStanding(p) && p.side > 0).sort((a, b) => b.x - a.x)[0];
  z.spot = clamp(w ? w.x + 20 : F ? F.gen.x + 60 : z.x, 80, G.level.worldW - 80);
  if ((z.bombCd -= dt) > 0) return;
  z.bombCd = rand(HELI.bomb[0], HELI.bomb[1]); z.pose = 1; z.doorT = 0.5;
  for (let i = 0; i < (T.bombs || 1); i++) G.shots.push({ kind: 'bomb', x: z.x + (i - ((T.bombs || 1) - 1) / 2) * 34, y: z.y - 14 + i * 6, vx: z.vx * 0.5, vy: 40 + i * 20, rot: Math.PI / 2, life: 4 });   // (the Zombie Blimp drops three, v0.21)
  Sound.play('whistle', z.x);
}
// v0.17 THE ZOMBIE DRAGON (ZTYPES.dragon, the Volcano's boss): it flies in, hovers in front of your outermost standing wall
// (like the helicopter) and every few seconds BREATHES FIRE for DRAGON.burst seconds (pose 1): a stream of fire shots
// (SHOT_KINDS.fire) at the nearest player in reach, or else at that wall, which sets wooden walls alight. Then it moves to a
// new spot. Freeze or zap it and it drops (the stun code in js/zombies.js); shot down, it crashes (heliCrash).
const DRAGON = { alt: [180, 240], front: [120, 380], breath: [2.4, 3.8], burst: 1.3, rate: 0.075, speed: 700, reach: 650, mouth: [0.64, 0.2] };   // (mouth: where its jaws are while breathing fire, from drawDragon)
function dragonSpot() {
  const F = G.fort, w = F && F.pads.filter(p => p.type === 'wall' && wallStanding(p) && p.side > 0).sort((a, b) => b.x - a.x)[0];
  return clamp((w ? w.x : F ? F.gen.x + 200 : G.camX + VW * 0.6) + rand(DRAGON.front[0], DRAGON.front[1]), 80, G.level.worldW - 80);
}
const dragonMouth = z => [z.x + z.facing * z.w * DRAGON.mouth[0], z.y - z.h * DRAGON.mouth[1]];
function dragonAI(z, dt) {
  if (z.alt === undefined) { z.alt = rand(DRAGON.alt[0], DRAGON.alt[1]); z.breathCd = rand(1.5, 2.5); z.spot = dragonSpot(); }
  const dx = z.spot - z.x, ty = GROUND - z.alt + Math.sin(G.t * 1.3 + z.phase) * 14;
  z.vx = Math.abs(dx) < 6 ? 0 : Math.sign(dx) * Math.min(z.speed, Math.abs(dx) * 1.4 + 20);
  z.facing = G.fort ? -1 : Math.sign(z.vx) || z.facing;   // it faces the fort
  z.prevY = z.y; z.y += (ty - z.y) * Math.min(1, dt * 2); z.vy = 0;
  z.x = clamp(z.x + (z.vx + z.kbx) * dt, 30, G.level.worldW - 30); z.kbx *= Math.exp(-3 * dt);
  z.walkT += dt * (z.breathT > 0 ? 0.6 : 1); z.onGround = false;
  if (z.breathT > 0) {   // FIRE!
    z.breathT -= dt; z.pose = 1;
    if ((z.fireCd -= dt) <= 0) { z.fireCd = DRAGON.rate; dragonFire(z); }
    if (z.breathT <= 0) { z.pose = 0; z.spot = dragonSpot(); z.breathCd = rand(DRAGON.breath[0], DRAGON.breath[1]); }
    return;
  }
  z.pose = 0;
  if (Math.abs(dx) < 50 && (z.breathCd -= dt) <= 0) { z.breathT = DRAGON.burst; z.fireCd = 0; Sound.zombie(z, 'roar'); Sound.play('fireball', z.x); }
}
// The angle that lobs a shot at speed v from (x, y) onto (tx, ty) under the shots' gravity (the low arc), or null if it can't reach.
function shotLob(x, y, tx, ty, v) {
  const dx = tx - x, up = y - ty, d = Math.abs(dx), g = SHOT_G, disc = v ** 4 - g * (g * d * d + 2 * up * v * v);
  if (disc < 0 || d < 1) return null;
  const th = Math.atan((v * v - Math.sqrt(disc)) / (g * d));
  return dx >= 0 ? -th : Math.PI + th;
}
function dragonFire(z) {
  const [mx, my] = dragonMouth(z), sp = DRAGON.speed;
  const F = G.fort, w = F && F.pads.filter(q => q.type === 'wall' && wallStanding(q) && q.side > 0).sort((a, b) => b.x - a.x)[0];
  // A player in reach (that the fire can get to), else the outermost wall standing, else the generator.
  const goals = G.players.filter(q => !q.dead && Math.hypot(q.x - mx, q.y - my) < DRAGON.reach).sort((a, b) => Math.abs(a.x - mx) - Math.abs(b.x - mx)).map(q => [q.x, q.y - 30]);
  if (w) goals.push([w.x + 10, GROUND - WALLS[w.kind].h * 0.6]); else if (F) goals.push([F.gen.x, GROUND - 40]);
  let a = null;
  for (const [tx, ty] of goals) if ((a = shotLob(mx, my, tx, ty, sp)) !== null) break;
  if (a === null) a = Math.PI * 0.75;   // (nothing in reach: down and forward)
  a += rand(-0.05, 0.05);
  G.shots.push({ kind: 'fire', x: mx, y: my, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: 0, life: 2.2 });
}
// v0.19 THE ZOMBIE BOAT (ZTYPES.zboat, Oil Rig at Sea): it speeds across the sea to the ladder (L.sea + SEA.dock), stops
// with its bow ramp down (pose 1) and lets its zombies out into the water BOAT.group at a time, then bobs there, empty.
const BOAT = { every: 0.6, group: 2 };
function boatAI(z, dt) {
  const L = G.level, dock = (L.sea || (G.fort ? G.fort.outer : z.x)) + SEA.dock + z.w * 0.45;
  if (z.carried === undefined) z.carried = 0;
  if (z.x > dock + 4 && z.carried < z.T.carry) { z.vx = -z.speed; z.pose = 0; z.facing = -1; if (Math.random() < dt * 14) addPart({ type: 'smoke', x: z.x + z.w * 0.5, y: z.y - 4, vx: rand(20, 80), vy: rand(-40, -10), g: 0, life: 0.5, size: rand(4, 8), col: '#e8f0f8' }); }
  else if (z.carried < z.T.carry) { z.vx = 0; z.pose = 1; if ((z.unloadCd = (z.unloadCd || 0) - dt) <= 0) { z.unloadCd = BOAT.every; for (let i = 0; i < BOAT.group && z.carried < z.T.carry; i++) boatTroop(z); } }
  else { z.vx = 0; z.pose = 0; }   // empty: it bobs there
}
function boatTroop(z) {   // one zombie over the side, into the water towards the ladder
  z.carried = (z.carried || 0) + 1;
  const tr = z.T.troop, m = spawnZombie(tr[randi(0, tr.length - 1)]), x = clamp(z.x - z.w * 0.4 - rand(0, 20), 20, G.level.worldW - 20);
  Object.assign(m, { x, y: groundAt(x) - 24, prevY: groundAt(x) - 24, vy: -240, onGround: false, kbx: -rand(60, 140), facing: -1 });
  if (Math.random() < 0.5) Sound.play('splash', x);
}
// v0.19 THE KRAKEN (ZTYPES.kraken, Oil Rig at Sea's boss): it comes in through the sea to KRAKEN.stop past the ladder and
// stays there, and every few seconds slams a tentacle down: first the water ripples / a marker shows where (KRAKEN.warn s),
// then SLAM (krakenSlam) on that spot of the deck: walls, players and zombies there all get it. Its target: a player on the
// deck in reach, else the outermost wall still standing in reach, else the generator if it's in reach. G.krak = { x, t } (drawKrakenTentacle).
const KRAKEN = { stop: 180, every: [2.6, 3.8], warn: 0.9, slam: 0.3, lie: 0.6, total: 1.8, reach: 700, radius: 80, wall: 260, hurt: 26, crush: 140 };
function krakenAI(z, dt) {
  const L = G.level, spot = (L.sea || 1300) + KRAKEN.stop;
  z.vx = z.x > spot ? -z.speed : 0; z.facing = -1;
  z.x = Math.max(spot, z.x + (z.vx + z.kbx) * dt); z.kbx *= Math.exp(-3 * dt);
  z.prevY = z.y; z.y = groundAt(z.x); z.vy = 0; z.onGround = true; z.walkT += dt;
  const K = G.krak, stun = z.frozen > 0 || z.shocked > 0;
  if (K && K.by === z.uid && stun && !K.hit) { G.krak = null; K.by = -1; z.krakCd = 1; }   // frozen or zapped: the tentacle sinks back
  if (K && K.by === z.uid) {
    K.t += dt; z.pose = 1;
    if (!K.hit && K.t >= KRAKEN.warn + KRAKEN.slam) { K.hit = true; krakenSlam(K.x); }   // (when the drawn tentacle lands)
    if (K.t >= KRAKEN.total) { G.krak = null; z.pose = 0; z.krakCd = rand(KRAKEN.every[0], KRAKEN.every[1]); }
    return;
  }
  z.pose = 0;
  if (stun) return;
  if ((z.krakCd = (z.krakCd === undefined ? 2 : z.krakCd) - dt) > 0 || z.x > spot + 320) return;
  const F = G.fort, ps = G.players.filter(p => !p.dead && p.onGround && Math.abs(p.x - z.x) < KRAKEN.reach && p.x < (L.sea || 1e9));
  const w = F && F.pads.filter(p => p.type === 'wall' && wallStanding(p) && z.x - p.x < KRAKEN.reach).sort((a, b) => b.x - a.x)[0];
  const tx = ps.length ? pick(ps).x : w ? w.x : F && z.x - F.gen.x < KRAKEN.reach ? F.gen.x : null;
  if (tx === null) { z.krakCd = 1; return; }   // nothing its tentacles can reach (the generator is too far in)
  G.krak = { x: tx, t: 0, by: z.uid };
  Sound.zombie(z, 'roar');
}
function krakenSlam(x) {
  fortBlast(x, GROUND - 20, KRAKEN.radius, KRAKEN.wall);
  for (const p of G.players) if (!p.dead && Math.abs(p.x - x) < KRAKEN.radius && p.y > GROUND - 200) hurtPlayer(p, KRAKEN.hurt, Math.sign(p.x - x) || 1, 2);
  blastZombies(x, GROUND - 20, KRAKEN.radius, KRAKEN.crush, 300);   // (it squashes its own zombies too)
  dust(x, GROUND, 18); ring(x, GROUND - 10, KRAKEN.radius + 20, '#c890b0', 0.4); G.shake = Math.max(G.shake, 14);
  addText(x, GROUND - 120, 'SLAM!', '#e8a0c8', 18); Sound.play('thud', x); Sound.play('stomp', x);
}
// One paratrooper out of the door: a normal Paratrooper (its parachute opens at once, paraDrop in js/fort.js).
function dropTrooper(z, i) {
  z.carried = (z.carried || 0) + 1;
  const tr = z.T.troop, m = spawnZombie(tr[randi(0, tr.length - 1)]), x = clamp(z.x + (i - 0.5) * 80 + rand(-10, 10), 30, G.level.worldW - 30), y = z.y - z.h * 0.3 + i * 30;
  Object.assign(m, { x, y, prevY: y, kbx: 0 });
}
// The Zombie Troop Truck (ZTYPES.truck) comes in at full speed (chargeT) and RAMS the first wall (the ram in fortContact,
// js/fort.js), stops and unloads its zombies out of the back (pose 1), smashes the wall like a big zombie, and every few
// seconds backs up and rams it again (pose 2 = it just rammed). With no wall left it rams the generator.
const TRUCK = { first: 30, every: 0.5, group: 2, back: [0.8, 140], again: [4, 6], charge: 1.7, fast: 1.6 };
function truckAI(z, touching, dt) {
  const T = z.T;
  if (z.carried === undefined) { z.carried = 0; z.rams = 0; z.chargeT = TRUCK.first; z.backT = 0; z.againT = rand(TRUCK.again[0], TRUCK.again[1]); }
  if (z.ramT > 0 && (z.ramT -= dt) <= 0 && z.pose === 2) z.pose = 0;
  if (z.rams > 0 && z.carried < T.carry) {   // rammed: open the back and let them out
    z.vx = 0; z.chargeT = 0; z.pose = 1;
    if ((z.unloadCd = (z.unloadCd || 0) - dt) <= 0) { z.unloadCd = TRUCK.every; for (let i = 0; i < TRUCK.group && z.carried < T.carry; i++) unloadTroop(z); }
    if (z.carried >= T.carry) z.pose = 0;
    return;
  }
  if (z.backT > 0) {   // backing up for another run at it
    z.backT -= dt; z.vx = -z.facing * TRUCK.back[1]; z.chargeT = 0;
    if (z.backT <= 0) { z.chargeT = TRUCK.charge; Sound.zombie(z, 'screech'); }
    return;
  }
  if (z.chargeT > 0) {   // full speed ahead (fortContact rams with it)
    z.vx = z.facing * z.speed * TRUCK.fast;
    if (Math.random() < dt * 20) dust(z.x - z.facing * z.w * 0.45, z.y, 1);
    if (!T.carry || z.rams) z.chargeT -= dt;
    return;
  }
  if (touching && (z.againT -= dt) <= 0) { z.againT = rand(TRUCK.again[0], TRUCK.again[1]); z.backT = TRUCK.back[0]; }
}
function unloadTroop(z) {
  z.carried = (z.carried || 0) + 1;
  const tr = z.T.troop, m = spawnZombie(tr[randi(0, tr.length - 1)]), x = clamp(z.x - z.facing * (z.w * 0.5 + 8) + rand(-10, 10), 20, G.level.worldW - 20);
  Object.assign(m, { x, y: groundAt(x) - 30, prevY: groundAt(x) - 30, vy: -320, onGround: false, kbx: -z.facing * rand(40, 160), facing: z.facing });
  dust(x, groundAt(x), 6);
}
// Wrecked with zombies still inside: they all jump out at once (so the kill counter stays exact).
function bailOut(z) {
  const left = z.T.carry - (z.carried || 0);
  for (let i = 0; i < left; i++) z.T.body === 'heli' || z.T.body === 'blimp' ? dropTrooper(z, i % 3) : z.T.body === 'boat' ? boatTroop(z) : unloadTroop(z);   // (the Zombie Blimp's troopers parachute out too, v0.21)
}
// A shot-down helicopter hits the ground: a huge blast (zombies under it get it; your walls don't).
// v0.18 (the owner: "shouldn't a falling helicopter make a big explosion and kill zombies also"): a bigger blast, the fuel
// tanks going up a moment later (HELI.after, in the dead-zombie code in js/zombies.js), and a burning wreck on the ground.
function heliCrash(z) {
  z.crashed = true; z.wreckT = HELI.after.slice();
  const y = Math.min(z.y, groundAt(z.x)) - 20, W = HELI.wreck;
  explode(z.x, y, z.T.crash || HELI.crash);   // (the Zombie Blimp's crash is even bigger, v0.21)
  G.pools.push({ kind: 'fire', x: z.x, y: groundAt(z.x), w: W.w, t: W.t, max: W.t, dps: W.dps, tick: 0 });   // the burning wreck
  fireBurst(z.x, y, 40, 1.6); smoke(z.x, y - 20, 18, 24, '#2a2630');
  for (let i = 0; i < 14; i++) addPart({ type: 'shell', x: z.x + rand(-60, 60), y: y - rand(0, 40), vx: rand(-420, 420), vy: rand(-620, -200), g: 1500, life: 1.5, size: rand(3, 7), col: pick(['#3a3e2e', '#4e5a34', '#2a2a2a']), rot: rand(6), vr: rand(-16, 16), bounce: 0.3 });
  G.shake = Math.max(G.shake, 20); hitStop(0.1);
  addText(z.x, y - 70, 'CRASH!', '#ffb02e', 22);
}
function wreckBoom(z) {   // a fuel tank going up in the wreck
  const x = z.x + rand(-60, 60), y = groundAt(z.x) - rand(15, 50);
  explode(x, y, HELI.small); fireBurst(x, y, 16, 1); G.shake = Math.max(G.shake, 10);
}

// ---- Pictures (facing right, feet at (0, 0)) ----------------------------------------
// Mr. Mower. pose 1 = revving up (shaking, smoke), pose 2 = charging (flames out of the exhaust!).
function drawMower(c, z, k, atk) {
  const fl = k.fl, charge = z.pose === 2 && !z.dead, rev = z.pose === 1 && !z.dead;
  const spin = z.dead ? 0 : G.t * (charge ? 28 : Math.abs(z.vx) > 10 ? 9 : 0);
  const red = fl ? '#ffffff' : '#d8402f', redDark = fl ? '#eeeeee' : '#a02a20', black = fl ? '#eeeeee' : '#1e1e24', steel = fl ? '#dddddd' : '#6a6e78';
  const robe = k.two, skin = k.fur;
  c.save(); c.translate(0, rev ? Math.sin(G.t * 70) * 1.3 : charge ? Math.sin(G.t * 40) * 0.8 : 0);
  fillRR(c, -42, -17, 86, 9, 4, fl ? '#eeeeee' : '#3a3a42');   // the cutting deck
  fillRR(c, -50, -74, 6, 30, 2, steel);                         // exhaust pipe
  if (charge) {
    c.globalCompositeOperation = 'lighter';
    flameShape(c, -47, -72, 5, 16 + Math.sin(G.t * 50) * 5, 'rgba(255,120,30,0.85)');
    flameShape(c, -47, -72, 2.5, 9, 'rgba(255,240,170,0.9)');
    c.globalCompositeOperation = 'source-over';
  }
  fillRR(c, -50, -48, 64, 32, 9, red);   // the body under the seat
  fillRR(c, 6, -42, 50, 26, 9, red);     // the hood
  c.fillStyle = redDark; c.fillRect(-50, -24, 106, 5);
  c.fillStyle = fl ? '#ffffff' : '#ffd23f'; c.fillRect(14, -37, 32, 3);
  circle(c, 54, -33, 4.5, fl ? '#ffffff' : '#fff6b0');   // headlight
  const wheel = (x, r) => {
    circle(c, x, -r, r, black); circle(c, x, -r, r * 0.5, fl ? '#ffffff' : '#b8b8c0');
    c.strokeStyle = fl ? '#dddddd' : '#55555e'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < 3; i++) { const a = spin + i * 2.09; c.moveTo(x + Math.cos(a) * r * 0.5, -r + Math.sin(a) * r * 0.5); c.lineTo(x + Math.cos(a) * r * 0.92, -r + Math.sin(a) * r * 0.92); }
    c.stroke();
  };
  wheel(-30, 18); wheel(38, 12);
  fillRR(c, -44, -62, 30, 15, 5, black); fillRR(c, -48, -86, 9, 38, 4, black);   // seat
  c.strokeStyle = steel; c.lineWidth = 3; c.beginPath(); c.moveTo(20, -42); c.lineTo(8, -70); c.stroke();
  c.save(); c.translate(8, -72); c.rotate(-0.45); c.strokeStyle = black; c.lineWidth = 3; c.beginPath(); c.ellipse(0, 0, 9, 3.5, 0, 0, Math.PI * 2); c.stroke(); c.restore();
  // the driver: a grumpy zombie dad in a pink bathrobe and fuzzy blue slippers
  fillRR(c, -32, -66, 36, 12, 6, robe);
  fillRR(c, -3, -63, 9, 20, 4, skin);
  fillRR(c, -5, -47, 17, 8, 4, fl ? '#ffffff' : '#7ab0e8');
  c.save(); c.translate(-26, -62); c.rotate(0.12 + (charge ? 0.22 : 0));
  fillRR(c, -11, -42, 28, 44, 11, robe);
  c.fillStyle = fl ? '#ffffff' : shade(z.shirt, -0.25); c.fillRect(-11, -12, 28, 4);   // the robe's belt
  poly(c, [5, -42, 13, -42, 9, -27], skin);
  c.save(); c.translate(8, -33); c.rotate(0.5 - atk * 0.9);   // arm on the steering wheel
  fillRR(c, -3, -5, 17, 10, 5, robe); fillRR(c, 12, -4, 19, 8, 4, skin); c.restore();
  c.save(); c.translate(6, -52); c.rotate(-0.05 + Math.sin(G.t * 3 + z.phase) * 0.06);
  fillRR(c, -11, -13, 23, 25, 10, skin);
  c.strokeStyle = fl ? '#ffffff' : '#2a2a2a'; c.lineWidth = 1.6; c.beginPath();   // his comb-over
  for (let i = 0; i < 3; i++) { c.moveTo(-10, -5 - i * 2.5); c.quadraticCurveTo(0, -17 - i, 11, -9 - i * 1.5); }
  c.stroke();
  zEye(c, 3, -2, 1.8, z.eye, z.dead); zEye(c, 11, -2.5, 1.6, z.eye, z.dead);
  c.strokeStyle = black; c.lineWidth = 1.5; c.beginPath(); c.arc(3, -2, 4.4, 0, Math.PI * 2); c.moveTo(15.4, -2.5); c.arc(11, -2.5, 4.4, 0, Math.PI * 2); c.moveTo(7.4, -2.2); c.lineTo(6.6, -2.2); c.stroke();   // big glasses
  const shout = 3 + atk * 4 + (charge || rev ? 3 : 0);
  fillRR(c, 2, 5, 11, shout, 2, '#2a0f12');
  c.fillStyle = '#e8e0c8'; c.fillRect(3.5, 5, 2, 1.6); c.fillRect(8, 5, 2, 1.6);
  c.restore();
  c.restore();
  c.restore();
}
// The Rat King: a long pink tail, mangy fur, buck teeth, and a little gold crown.
function drawRat(c, z, k, atk) {
  const fl = k.fl, walk = z.dead ? 0 : Math.sin(z.walkT * 1.3), air = !z.onGround && !z.dead;
  const pink = fl ? '#ffffff' : z.shirt, fur = k.fur, dark = k.dark;
  c.lineCap = 'round';
  for (let i = 0; i < 14; i++) {   // the tail, thinner towards the end
    const p = t => [-52 - t * 80, -26 - Math.sin(t * 4 + G.t * 5 + z.phase) * 12 * t + t * 14], t0 = i / 14;
    const [x0, y0] = p(t0), [x1, y1] = p((i + 1) / 14);
    c.strokeStyle = pink; c.lineWidth = 7 * (1 - t0) + 1.5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
  c.lineCap = 'butt';
  const leg = (x, a, col) => { c.save(); c.translate(x, -18); c.rotate(a); fillRR(c, -5, 0, 10, 18, 4, col); fillRR(c, -4, 15, 13, 5, 2.5, pink); c.restore(); };
  leg(-36, walk * 0.5 - (air ? 0.7 : 0), dark); leg(26, -walk * 0.5 + (air ? 0.7 : 0), dark);
  c.fillStyle = fur; c.beginPath(); c.ellipse(-6, -36, 54, 27, -0.05, 0, Math.PI * 2); c.fill();
  if (!fl) {
    c.fillStyle = dark; c.beginPath(); c.ellipse(-26, -40, 13, 8, 0.2, 0, Math.PI * 2); c.fill();   // mangy patch
    ribs(c, -8, -42, 5, 10);
    for (let i = 0; i < 6; i++) circle(c, -44 + i * 13, -60 + Math.abs(i - 2.5) * 1.6, 3, dark);   // a bumpy spine
  }
  leg(-26, -walk * 0.5 - (air ? 0.7 : 0), fur); leg(36, walk * 0.5 + (air ? 0.7 : 0), fur);
  c.save(); c.translate(44, -40); c.rotate(-0.05 - atk * 0.2 + Math.sin(G.t * 3 + z.phase) * 0.05);
  circle(c, -6, -18, 11, fur); circle(c, -6, -18, 7, pink);   // ear
  c.fillStyle = fur; c.beginPath();
  c.moveTo(-14, -14); c.quadraticCurveTo(10, -18, 40, -2); c.quadraticCurveTo(44, 2, 38, 6); c.quadraticCurveTo(10, 16, -14, 12); c.closePath(); c.fill();
  circle(c, 41, 0, 4, pink);   // nose
  c.strokeStyle = fl ? '#ffffff' : '#d8d0c0'; c.lineWidth = 0.8; c.beginPath();
  for (const a of [-0.35, -0.05, 0.25]) { c.moveTo(34, 1); c.lineTo(34 + 22 * Math.cos(a), 1 + 22 * Math.sin(a)); }
  c.stroke();
  c.fillStyle = '#2a0f12'; c.fillRect(18, 6, 18, 2 + atk * 6);   // mouth
  c.fillStyle = fl ? '#ffffff' : '#f0d878'; c.fillRect(29, 6, 3.2, 6.5); c.fillRect(32.8, 6, 3.2, 6.5);   // buck teeth
  zEye(c, 16, -6, 3, z.eye, z.dead);
  if (z.T.boss) { c.save(); c.translate(-2, -25); c.rotate(-0.25);   // the crown (only the Rat King has one)
  poly(c, [-12, 0, -12, -12, -6, -5, 0, -15, 6, -5, 12, -12, 12, 0], fl ? '#ffffff' : '#f0c030');
  circle(c, 0, -3.5, 2.2, fl ? '#ffffff' : '#e8413a'); circle(c, -7.5, -3, 1.4, fl ? '#ffffff' : '#4ab0ff'); circle(c, 7.5, -3, 1.4, fl ? '#ffffff' : '#4ab0ff');
  c.restore(); }
  c.restore();
}
// The Yeti: a big shaggy snow monster with horns. pose 1 = about to throw a snowball.
function drawYeti(c, z, k, atk) {
  const fl = k.fl, walk = z.dead ? 0 : Math.sin(z.walkT * 0.8), throwing = z.pose === 1 && !z.dead;
  const fur = k.fur, back = k.dark, skin = fl ? '#ffffff' : z.shirt;
  const leg = (x, a, col) => { c.save(); c.translate(x, -44); c.rotate(a); fillRR(c, -11, 0, 22, 40, 10, col); fillRR(c, -12, 35, 31, 10, 5, skin); c.restore(); };
  const arm = (x, y, a, col, ball) => {
    c.save(); c.translate(x, y); c.rotate(a);
    fillRR(c, -10, -10, 54, 20, 10, col); fillRR(c, 38, -11, 20, 22, 10, skin);
    if (ball) { circle(c, 52, 0, 13, '#e2eef8'); circle(c, 50, -2, 9, '#f6fbff'); }
    c.restore();
  };
  leg(-14, walk * 0.35, back);
  arm(-22, -106, 1.45 - walk * 0.15, back, false);
  const tuft = (cx, cy, rx, ry, n, col) => {   // shaggy fur: little points all round an oval
    c.fillStyle = col; c.beginPath();
    for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? 1.12 : 0.96; c.lineTo(cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r); }
    c.closePath(); c.fill();
    if (!fl) { c.strokeStyle = 'rgba(100,130,170,0.6)'; c.lineWidth = 1.6; c.stroke(); }   // so the white head stands out from the white body
  };
  tuft(0, -84, 42, 46, 16, fur);
  if (!fl) { c.fillStyle = 'rgba(120,150,180,0.18)'; c.beginPath(); c.ellipse(8, -76, 22, 28, 0, 0, Math.PI * 2); c.fill(); }
  leg(14, -walk * 0.35, fur);
  if (throwing) arm(18, -106, -2.3, fur, true);   // the snowball goes up behind its head
  c.save(); c.translate(6, -128); c.rotate(Math.sin(G.t * 2 + z.phase) * 0.05 + (throwing ? -0.12 : 0));
  c.strokeStyle = fl ? '#ffffff' : '#e8dcc0'; c.lineWidth = 5; c.lineCap = 'round';   // horns
  c.beginPath(); c.arc(-14, -14, 9, Math.PI * 0.9, Math.PI * 1.6); c.moveTo(16, -22); c.arc(19, -14, 9, Math.PI * 1.4, Math.PI * 2.1); c.stroke();
  c.lineCap = 'butt';
  tuft(0, 0, 22, 21, 10, fur);
  c.fillStyle = skin; c.beginPath(); c.ellipse(6, 4, 15, 13, 0, 0, Math.PI * 2); c.fill();   // face
  c.strokeStyle = fl ? '#ffffff' : '#2a3448'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-4, -5); c.lineTo(5, -2); c.moveTo(18, -5); c.lineTo(10, -2); c.stroke();   // angry brows
  zEye(c, 1, 0, 2.4, z.eye, z.dead); zEye(c, 13, 0, 2.4, z.eye, z.dead);
  const open = 4 + atk * 8 + (throwing ? 4 : 0);
  fillRR(c, -2, 8, 17, open, 3, '#1a0a14');
  poly(c, [0, 8, 2.5, 8, 1.2, 12], '#ffffff'); poly(c, [10, 8, 12.5, 8, 11.2, 12], '#ffffff');   // fangs
  c.restore();
  if (!throwing) arm(18, -106, 1.25 + walk * 0.15 - atk * 1.3, fur, false);
}
// King Bloat's head extras (drawn inside drawZombie's head): a tiny crown, and goo when he's about to spit.
function kingBloatHead(c, z, fl) {
  c.save(); c.translate(2, -9); c.rotate(-0.2);
  poly(c, [-6, 0, -6, -6, -3, -2.5, 0, -7.5, 3, -2.5, 6, -6, 6, 0], fl ? '#ffffff' : '#f0c030');
  circle(c, 0, -1.6, 1.2, fl ? '#ffffff' : '#e8413a');
  c.restore();
  if (z.pose === 1 && !z.dead) { circle(c, 5, 5, 4.2, '#9acd32'); circle(c, 4, 4, 1.4, '#e0ff9a'); }
}
// The Sewer Gator (New York City): a giant zombie alligator. pose 1 = jaws wide open (about to lunge), pose 2 = lunging.
function drawGator(c, z, k, atk) {
  const fl = k.fl, walk = z.dead ? 0 : Math.sin(z.walkT * 1.2), sway = Math.sin(G.t * 3 + z.phase);
  const open = z.dead ? 0.1 : Math.max(atk, z.pose === 1 ? 0.65 + Math.sin(G.t * 20) * 0.12 : z.pose === 2 ? 0.45 : 0.1);
  const skin = k.fur, dark = k.dark, belly = fl ? '#ffffff' : z.shirt;
  c.fillStyle = dark; c.beginPath();   // the long tail
  c.moveTo(-60, -40); c.quadraticCurveTo(-120, -34 + sway * 6, -178, -14 + sway * 12); c.quadraticCurveTo(-118, -10, -60, -14); c.closePath(); c.fill();
  for (let i = 0; i < 8; i++) { const u = i / 8, x = -70 - u * 100, y = -38 + u * 18 + sway * 8 * u; poly(c, [x - 5, y + 2, x, y - 7 + u * 3, x + 5, y + 2], dark); }   // spiky ridge
  const leg = (x, a, col) => { c.save(); c.translate(x, -18); c.rotate(a); fillRR(c, -6, 0, 12, 18, 5, col); for (const tx of [-5, 0, 5]) poly(c, [tx - 2, 16, tx + 2, 16, tx + 4, 21], fl ? '#ffffff' : '#e8e0c8'); c.restore(); };
  leg(-42, walk * 0.5, dark); leg(28, -walk * 0.5, dark);
  c.fillStyle = skin; c.beginPath(); c.ellipse(-6, -30, 72, 25, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = belly; c.beginPath(); c.ellipse(-6, -13, 62, 8, 0, 0, Math.PI * 2); c.fill();
  if (!fl) {
    for (let i = 0; i < 10; i++) circle(c, -62 + i * 12, -50 + Math.abs(i - 4.5) * 0.9, 4, dark);   // bumpy scales
    c.fillStyle = shade(z.skin, -0.45); c.beginPath(); c.ellipse(-24, -30, 15, 9, 0.2, 0, Math.PI * 2); c.fill();   // rotten patch
    ribs(c, -30, -34, 5, 9, 'rgba(230,220,190,0.6)');
  }
  if (z.type === 'kingcroc') kingCrocBody(c, z, fl, sway);   // King Croc (js/creatures.js): battle scars and river weed
  else if (z.type === 'mommagator') mommaGatorBack(c, z, fl, sway);   // Momma Gator (js/creatures.js): a mossy back, her babies riding on it
  leg(-30, -walk * 0.5, skin); leg(42, walk * 0.5, skin);
  c.save(); c.translate(56, -32);
  c.fillStyle = '#3a0a10'; poly(c, [0, -2, 64, -2 - open * 34, 62, 4 + open * 22], '#3a0a10');   // inside the mouth
  c.save(); c.rotate(open * 0.32);   // the lower jaw
  poly(c, [0, 2, 66, 2, 70, 7, 0, 12], skin);
  c.fillStyle = fl ? '#ffffff' : '#f0ead8'; for (let x = 10; x < 64; x += 8) poly(c, [x, 2, x + 3, -4, x + 6, 2]);
  c.restore();
  c.save(); c.rotate(-open * 0.42);   // the upper jaw, eye and nostrils
  poly(c, [0, -14, 64, -8, 74, -3, 70, 2, 0, 3], skin);
  c.fillStyle = fl ? '#ffffff' : '#f0ead8'; for (let x = 8; x < 66; x += 8) poly(c, [x, 1, x + 3, 7, x + 6, 1]);
  if (z.type === 'kingcroc') kingCrocHead(c, z, fl);   // King Croc (js/creatures.js): his gold crown, a gold tooth and a scar
  circle(c, 14, -14, 7, dark); zEye(c, 15, -15, 3, z.eye, z.dead);
  if (z.type === 'mommagator') mommaGatorHead(c, z, fl);   // Momma Gator (js/creatures.js): a big toothy grin, eyelashes and a pink bow
  circle(c, 68, -6, 1.6, '#1a1a1a');
  c.restore();
  c.restore();
}
// The Road Hulk (Highway Escape) is drawn like a huge zombie (drawZombie) with road-warrior gear on top:
function roadHulkBody(c, tw, fl) {   // studs down the leather vest and a chain across the chest
  const metal = fl ? '#ffffff' : '#c0c4cc';
  for (let i = 0; i < 6; i++) { circle(c, -tw + 2, -24 + i * 4.2, 0.9, metal); circle(c, tw - 2, -24 + i * 4.2, 0.9, metal); }
  c.strokeStyle = metal; c.lineWidth = 1.1;
  for (let i = 0; i < 7; i++) { const u = i / 6; c.beginPath(); c.ellipse(-tw * 0.8 + u * tw * 1.6, -22 + u * 16, 1.6, 1, 0.6, 0, Math.PI * 2); c.stroke(); }
}
function roadHulkHead(c, fl) {   // a red mohawk and goggles pushed up on his forehead
  poly(c, [-7, -8, -6, -15, -3, -9, -1, -17, 1, -9, 4, -16, 6, -8], fl ? '#ffffff' : '#e8402a');
  c.fillStyle = fl ? '#eeeeee' : '#2a2420'; c.fillRect(-8, -7.5, 17, 2.6);
  for (const gx of [1.5, 6.5]) { circle(c, gx, -6.2, 2.4, fl ? '#ffffff' : '#5a4a3a'); circle(c, gx, -6.2, 1.5, fl ? '#ffffff' : '#ffb84a'); }
}
function roadHulkPad(c, bw, fl) {   // a spiked metal shoulder pad
  c.save(); c.translate(2 * bw, -21);
  for (const a of [-1.9, -1.4, -0.9]) poly(c, [Math.cos(a - 0.25) * 6, Math.sin(a - 0.25) * 6, Math.cos(a) * 13, Math.sin(a) * 13, Math.cos(a + 0.25) * 6, Math.sin(a + 0.25) * 6], fl ? '#ffffff' : '#d8dce4');
  c.fillStyle = fl ? '#ffffff' : '#8a8e98'; c.beginPath(); c.ellipse(0, -1, 7.5, 5.5, -0.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = fl ? '#eeeeee' : '#6a6e78'; c.fillRect(-5, -1, 10, 1.4);
  c.restore();
}
