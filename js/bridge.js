'use strict';
// v0.35 APPALACHIAN HOLLOW (the owner: "An appilcha level would be cool"; and "the aerial animals make you think a little
// and the burrowing ones that get in"). A fort in the misty mountains behind a deep RAVINE (L.ravine = [near rim, far rim,
// depth, side]: the ground drops into it, groundAt in js/util.js), with a creek at the bottom.
//
// THE ROPE BRIDGE (L.bridge = { winch: x }, G.bridge): the only easy way over the ravine. While it's up it's a platform the
// zombies walk on (G.bridge.plat in G.platforms, made by fortPlatforms in js/fort.js; wobbly: BRIDGE.slow). A player on the
// ground at the WINCH inside the fort presses DOWN: the bridge DROPS, and everything on it falls into the ravine (bridgeLand:
// the little ones don't get up again, the big ones and bosses get hurt). With the bridge down the horde climbs down into
// the ravine and up the other side (slowly: CLIMB_SLOW in js/zombies.js). Holding DOWN at the winch winds the bridge back up
// (BRIDGE.wind seconds of winding; two players wind twice as fast), ready to drop again. It's up again every night.
//
// Also here: the Zombie Moths (mothFlit: straight for the generator's light), the Zombie Possum (possumAI: plays dead), and
// THE MOTH MONSTER (mothMonsterAI: swoops down, grabs a zombie off the field and carries it over your walls).
// up / down = how much the ravine's steep sides slow them (speed / (1 + up x steepness) climbing out, down going in; goats and
// other sure-footed ones not): the climb out is a long scramble, so the bridge is the quick way across (slow: a bit wobbly).
const BRIDGE = { reach: 55, wind: 6, fallT: 0.6, slow: 0.85, up: 2.6, down: 0.8, small: 1.3, fall: 0.45, big: 0.25, boss: 0.1, minFall: 36, crowd: 10 };
const BR_UP = 0, BR_FALL = 1, BR_DOWN = 2;

function bridgeSetup() {   // startLevel and every startWave: the bridge is up
  const L = G.level, R = L && L.ravine;
  G.bridge = R && L.bridge ? { s: BR_UP, t: 0, wind: 1, downAt: 0, n: 0, plat: { kind: 'bridge', bridge: true, x: R[0], w: R[1] - R[0], top: GROUND } } : null;
  if (G.fort) G.platforms = fortPlatforms();
}
const bridgeUp = () => !!(G.bridge && G.bridge.s === BR_UP);
// On the bridge (by where it is, so a guest can count them too): standing on the deck between the rims.
const onBridgeNow = z => { const R = G.level.ravine; return !z.dead && !z.T.fly && !z.heldBy && z.x > R[0] && z.x < R[1] && Math.abs(z.y - GROUND) < 6; };
function bridgeLoad() {   // how many are on it, and is a boss or a big one up there (the DROP IT! sign)
  let n = 0, big = false;
  if (bridgeUp()) for (const z of G.zombies) if (onBridgeNow(z)) { n++; if (z.T.boss || z.T.big) big = true; }
  return { n, big };
}
const bridgeRipe = () => { const b = bridgeLoad(); return b.n >= BRIDGE.crowd || b.big; };

function updateBridge(dt) {   // host
  const B = G.bridge, L = G.level;
  if (!B) return;
  const wx = L.bridge.winch;
  let winding = 0;
  for (const p of G.players) {   // at the winch: DOWN pressed drops it, DOWN held winds it back up
    const d = !p.dead && held(p, 'down'), at = G.state === 'playing' && !p.dead && p.onGround && !p.onPlat && !p.mech && Math.abs(p.x - wx) < BRIDGE.reach;
    if (d && !p.bridgeDown) p.bridgeHold = G.t;   // (when this press started)
    if (at && d && !p.bridgeDown && B.s === BR_UP) bridgeDrop(p);
    else if (at && d && B.s === BR_DOWN && p.bridgeHold > B.downAt) winding++;   // (a new press after it fell: no winding by just holding on)
    p.bridgeDown = d;
  }
  if (B.s === BR_FALL && (B.t += dt) >= BRIDGE.fallT) { B.s = BR_DOWN; B.t = 0; }
  if (B.s === BR_DOWN && winding) {
    B.wind = Math.min(1, B.wind + dt * winding / BRIDGE.wind);
    if (Math.random() < dt * 8) Sound.play('click', wx);
    if (B.wind >= 1) { B.s = BR_UP; B.wind = 1; G.platforms = fortPlatforms(); addText(wx, GROUND - 120, 'BRIDGE UP!', '#ffd23f', 15); Sound.play('levelup', wx); }
  }
  for (const z of G.zombies) if (z.bfall !== undefined && (z.dead || z.onGround)) { const h = z.y - z.bfall; z.bfall = undefined; if (!z.dead) bridgeLand(z, h); }
}
function bridgeDrop(p) {
  const B = G.bridge, R = G.level.ravine;
  B.s = BR_FALL; B.t = 0; B.wind = 0; B.downAt = G.t; B.n = 0;
  for (const z of G.zombies) if (onBridgeNow(z)) { z.onGround = false; z.onPlat = null; z.vy = Math.max(z.vy, 40); z.bfall = z.y; B.n++; }
  G.platforms = fortPlatforms();
  G.shake = Math.max(G.shake, 8);
  addText((R[0] + R[1]) / 2, GROUND - 70, B.n >= 6 ? `TIMBER! ${B.n} ZOMBIES DOWN!` : 'BRIDGE DOWN!', '#ffd23f', B.n >= 6 ? 20 : 16);
  addText(G.level.bridge.winch, GROUND - 110, 'HOLD DOWN TO WIND IT BACK UP', '#e8e0c8', 10);
  Sound.play('crack', R[0] + 40); Sound.play('crack', R[1] - 40); Sound.play('thud', (R[0] + R[1]) / 2);
  for (let i = 0; i < 18; i++) addPart({ type: 'shell', x: rand(R[0] + 10, R[1] - 10), y: GROUND - rand(0, 6), vx: rand(-60, 60), vy: rand(-120, 20), g: 1500, life: rand(0.7, 1.2), size: rand(2.5, 4.5), col: pick(['#8a6a44', '#6a5034', '#a08058']), rot: rand(6), vr: rand(-12, 12), bounce: 0.2 });   // splinters off the planks
}
// A zombie that fell off the dropped bridge hits the bottom: the little ones don't get up again, the big ones and bosses get hurt.
function bridgeLand(z, h) {
  if (h < BRIDGE.minFall) return;
  const R = G.level.ravine, k = clamp(h / R[2], 0, 1);
  dust(z.x, z.y, 6 + Math.round(6 * k)); Sound.play('land', z.x);
  if (z.y > GROUND + R[2] * 0.85) for (let i = 0; i < 5; i++) addPart({ type: 'goo', x: z.x + rand(-10, 10), y: z.y - 4, vx: rand(-90, 90), vy: rand(-260, -120), g: 1300, life: 0.6, size: rand(2.5, 4), col: '#9ac8e8' });   // splash: the creek
  if (!z.T.boss && !z.T.big && z.mass <= BRIDGE.small && k > 0.6) {   // SPLAT
    if (Math.random() < 0.3) addText(z.x, z.y - 30, 'SPLAT!', '#ffd23f', 12);
    hurtZombie(z, z.hp + 999, 0, 0, false);
    return;
  }
  const share = z.T.boss ? BRIDGE.boss : z.T.big || z.mass >= 3 ? BRIDGE.big : BRIDGE.fall;
  hurtZombie(z, z.maxHp * share * k, 0, 0, true);
  if (z.T.boss) { G.shake = Math.max(G.shake, 10); addText(z.x, z.y - z.h - 20, 'CRASH!', '#ff7a59', 18); }
}

// ---- The Zombie Possum: playing dead -------------------------------------------------------------------------------------
const POSSUM = { at: 0.5, t: [2.4, 3.4] };
const playingDead = z => !!(z.T.possum && z.pose === 4 && !z.dead);   // (by its pose, so a guest's auto-aim leaves it alone too)
function possumFlop(z) {   // hurtZombie: the first time it's badly hurt, it flops over
  z.played = true; z.playDead = rand(POSSUM.t[0], POSSUM.t[1]); z.pose = 4; z.vx = 0; z.climbW = null;
  addText(z.x, z.y - 30, 'PLAYING DEAD...', '#d8d0e8', 11);
}
function possumAI(z, dt) {   // lying there, legs in the air
  z.vx = 0; z.vy = Math.min(z.vy + GRAV * dt, 1400); z.prevY = z.y; z.y += z.vy * dt;
  z.x = clamp(z.x + z.kbx * dt, 10, G.level.worldW - 10); z.kbx *= Math.exp(-7 * dt);
  land(z); fortClamp(z);
  if ((z.playDead -= dt) <= 0) {   // SURPRISE!
    z.pose = 0; z.playDead = 0;
    if (z.onGround) { z.vy = -320; z.onGround = false; }
    addText(z.x, z.y - 34, 'SURPRISE!', '#ff7a59', 13); Sound.zombie(z, 'screech');
  }
  return true;
}

// ---- Zombie Moths: straight for the light ------------------------------------------------------------------------------
function mothFlit(z, dt) {
  const g = G.fort.gen, tx = g.x + Math.sin(G.t * 2.3 + z.phase * 3) * 46, ty = GROUND - 78 + Math.sin(G.t * 3.7 + z.phase * 2) * 30;
  const sp = z.speed * (Math.abs(tx - z.x) < 260 ? 0.8 : 1);
  const wantX = clamp((tx - z.x) * 2, -sp, sp) + Math.sin(G.t * 9 + z.phase * 5) * 60, wantY = clamp((ty - z.y) * 2.4, -sp, sp) + Math.sin(G.t * 11 + z.phase) * 50;   // (fluttering about)
  const k = Math.min(1, dt * 3);
  z.vx += (wantX - z.vx) * k; z.vy += (wantY - z.vy) * k;
  z.x = clamp(z.x + (z.vx + z.kbx) * dt, 10, G.level.worldW - 10); z.kbx *= Math.exp(-6 * dt);
  z.prevY = z.y; z.y = clamp(z.y + z.vy * dt, 60, GROUND - 2);
  if (Math.abs(z.vx) > 25) z.facing = z.vx > 0 ? 1 : -1;
  z.onGround = false; z.walkT += dt * 18; z.pose = 0;
  if (Math.abs(z.x - g.x) < 70 && z.y > GROUND - 120 && z.atkCd <= 0) {   // it bashes into the generator's light
    z.atkCd = z.atkRate; z.atkAnim = 0.35; hitGen(z.dmg); z.vy = -160; z.kbx += (z.x < g.x ? -1 : 1) * 120;
  }
  return true;
}

// ---- THE MOTH MONSTER: it carries zombies over your walls --------------------------------------------------------------
const MOTHMON = { alt: [160, 190], every: [4, 6.5], swoop: 380, carry: 210, low: 150, drop: 0.05, claw: 0.12 };
function mothVictim(m) {   // the nearest one out on the field it can lift (not a boss, a big one or a flyer)
  const F = G.fort;
  let best = null, bd = 1e9;
  for (const z of G.zombies) {
    if (z.dead || z.T.fly || z.T.boss || z.T.big || z.T.vehicle || z.T.sea || z.mass > 2 || z.heldBy || z.climbW || z.towerP || z.chute || z.bfall !== undefined || z.pinned > 0 || z.frozen > 0 || z.shocked > 0 || z.buried > 0 || playingDead(z) || z.x < F.outer + 80) continue;   // (a possum playing dead fools it too)
    const d = Math.abs(z.x - m.x) + Math.abs(z.y - m.y) * 0.3;
    if (d < bd) { bd = d; best = z; }
  }
  return best;
}
function mothDropX() {   // somewhere inside the fort on the GROUND (not on a tower or the castle roof, where it used to land)
  const F = G.fort, free = [];
  for (let x = F.gen.x + 120; x < F.hi - 30; x += 6) if (!G.platforms.some(q => q.fort && x > q.x - 8 && x < q.x + q.w + 8)) free.push(x);   // (the gaps between the castle and the towers)
  return free.length ? pick(free) : rand(F.gen.x + 130, F.hi - 60);
}
function mothRelease(m, hit) {   // lets go: on purpose over the fort, or because it was hit hard (then it's a fall)
  const z = m.cargo;
  m.cargo = null;
  if (!z || z.dead) return;
  z.heldBy = null; z.vy = 60; z.onGround = false; z.pose = 0;
  if (hit) { z.bfall = z.y; addText(m.x, m.y - m.h - 10, 'DROPPED IT!', '#ffd23f', 14); }
}
function mothMonsterAI(z, dt) {
  const F = G.fort;
  if (z.mode === undefined) { z.mode = 'hover'; z.cd = rand(2.5, 3.5); z.spot = dragonSpot(); z.alt = rand(MOTHMON.alt[0], MOTHMON.alt[1]); }
  if (z.cargo && (z.cargo.dead || z.cargo.heldBy !== z)) z.cargo = null;
  let tx = z.x, ty = z.y, sp = z.speed;
  z.pose = 0;
  if (z.mode === 'hover' || !F) {
    tx = z.spot; ty = GROUND - z.alt + Math.sin(G.t * 1.6 + z.phase) * 18;
    if (F && Math.abs(z.x - z.spot) < 80 && (z.cd -= dt) <= 0) {
      const v = mothVictim(z);
      if (v) { z.mode = 'swoop'; z.prey = v; Sound.zombie(z, 'screech'); } else z.cd = 1;
    }
  } else if (z.mode === 'swoop') {   // down onto it
    const v = z.prey;
    z.pose = 1;
    if (!v || v.dead || v.heldBy || v.bfall !== undefined || v.climbW || v.towerP) { z.mode = 'hover'; z.cd = 0.8; z.prey = null; }
    else {
      tx = v.x; ty = v.y - v.h * 0.85 - z.h * MOTHMON.claw; sp = MOTHMON.swoop;
      if (Math.abs(z.x - tx) < 26 && Math.abs(z.y - ty) < 26) {   // GOT ONE
        z.cargo = v; v.heldBy = z; v.onGround = false; v.onPlat = null; v.climbW = null;
        z.mode = 'carry'; z.prey = null; z.hpAt = z.hp;
        z.dropX = mothDropX();
        Sound.zombie(z, 'roar');
      }
    }
  } else {   // 'carry': up over the walls and down into the fort (pose 2: claws gripping, so a Wi-Fi guest sees it too)
    z.pose = 2;
    if (!z.cargo) { z.mode = 'hover'; z.cd = rand(MOTHMON.every[0], MOTHMON.every[1]); z.spot = dragonSpot(); }
    else if (z.hpAt - z.hp > z.maxHp * MOTHMON.drop) { mothRelease(z, true); z.mode = 'hover'; z.cd = rand(MOTHMON.every[0], MOTHMON.every[1]); z.spot = dragonSpot(); }   // hit hard: it drops it
    else {
      const near = Math.abs(z.x - z.dropX) < 70;
      tx = z.dropX; ty = GROUND - (near ? MOTHMON.low : z.alt + 20); sp = MOTHMON.carry;
      if (near && Math.abs(z.x - z.dropX) < 24 && z.y > GROUND - MOTHMON.low - 30) { mothRelease(z, false); z.mode = 'hover'; z.cd = rand(MOTHMON.every[0], MOTHMON.every[1]); z.spot = dragonSpot(); }
    }
  }
  const dx = tx - z.x, dy = ty - z.y, d = Math.hypot(dx, dy) || 1, v = Math.min(sp, d * 2.4 + 20);
  z.vx = dx / d * v; z.vy = 0;
  z.x = clamp(z.x + (z.vx + z.kbx) * dt, 30, G.level.worldW - 30); z.kbx *= Math.exp(-3 * dt);
  z.prevY = z.y; z.y += dy / d * v * dt;
  if (Math.abs(z.vx) > 15) z.facing = z.vx > 0 ? 1 : -1;
  z.onGround = false; z.walkT += dt * (z.mode === 'swoop' ? 1.8 : 1.2);
}
function carriedAI(z, dt) {   // hanging from the Moth Monster's claws, legs kicking
  const m = z.heldBy;
  if (!m || m.dead || m.cargo !== z || m.frozen > 0 || m.shocked > 0 || z.frozen > 0 || z.shocked > 0) {   // it let go (or got frozen or zapped: it falls)
    if (m && m.cargo === z) m.cargo = null;
    z.heldBy = null; z.vy = 0; z.onGround = false; if (m) z.bfall = z.y;   // (v0.36: when it dies too)
    return false;
  }
  z.x = m.x + m.facing * 6; z.y = m.y - m.h * MOTHMON.claw + z.h * 0.85; z.prevY = z.y; z.vy = 0; z.vx = 0;
  z.onGround = false; z.onPlat = null; z.walkT += dt * 3; z.pose = 0;
  return true;
}

// ---- Wi-Fi --------------------------------------------------------------------------------------------------------------
const bridgeSnap = () => (G.bridge ? [G.bridge.s, Math.round(G.bridge.wind * 100) / 100, Math.round(G.bridge.t * 100) / 100] : 0);
function applyBridgeSnap(a) {
  if (!G.level || !G.level.ravine) { G.bridge = null; return; }
  if (!G.bridge) bridgeSetup();
  if (!Array.isArray(a)) return;
  const s = Number.isInteger(a[0]) && a[0] >= BR_UP && a[0] <= BR_DOWN ? a[0] : BR_UP;
  G.bridge.s = s; G.bridge.wind = clamp(+a[1] || 0, 0, 1); G.bridge.t = clamp(+a[2] || 0, 0, 2);
}

// ---- Drawing ------------------------------------------------------------------------------------------------------------
// drawFortBack: the winch, the anchor posts and the bridge (the zombies walk on it, so it's behind them). drawFortFront:
// its near handrail rope, in front of them. drawFortHints (after the dark): DROP IT! when there's a crowd on it.
function bridgeDrawState() {   // [mode, k] for drawRopeBridge: 'up' (k = sway), 'fall' (k 0..1 swinging down), 'down' (k = wound up 0..1)
  const B = G.bridge;
  return !B || B.s === BR_UP ? ['up', 0] : B.s === BR_FALL ? ['fall', clamp(B.t / BRIDGE.fallT, 0, 1)] : ['down', B.wind];
}
function drawBridgeBack(c) {
  const L = G.level, R = L.ravine;
  if (!R || !L.bridge) return;
  const [mode, k] = bridgeDrawState(), wx = L.bridge.winch;
  if (typeof drawBridgeWinch === 'function') drawBridgeWinch(c, wx, mode === 'fall' ? 1 - k : mode === 'down' ? k : 1, bridgeUp(), G.t);   // (the rope runs off the drum as it falls)
  if (typeof drawWinchRope === 'function') drawWinchRope(c, wx, R[0], mode, k, G.t);
  if (typeof drawRopeBridge === 'function') drawRopeBridge(c, R[0], R[1], GROUND, mode, k, G.t, 'back');
}
function drawBridgeFront(c) {
  const L = G.level, R = L.ravine;
  if (!R || !L.bridge || typeof drawRopeBridge !== 'function') return;
  const [mode, k] = bridgeDrawState();
  drawRopeBridge(c, R[0], R[1], GROUND, mode, k, G.t, 'front');
}
function drawBridgeHint(c) {
  const L = G.level;
  if (!G.bridge || G.state !== 'playing') return;
  const wx = L.bridge.winch, blink = Math.sin(G.t * 8) > 0;
  if (bridgeRipe()) {
    const R = L.ravine;
    text(c, 'DROP IT!', (R[0] + R[1]) / 2, GROUND - 120 + Math.sin(G.t * 6) * 3, { size: 14, color: blink ? '#ffd23f' : '#ff7a59', stroke: 'rgba(0,0,0,.75)', lw: 3 });
    text(c, 'DOWN AT THE WINCH!', wx, GROUND - 96, { size: 9, color: blink ? '#ffd23f' : '#ffffff', stroke: 'rgba(0,0,0,.75)', lw: 3 });
  } else if (G.bridge.s === BR_DOWN) text(c, `HOLD DOWN: WIND IT UP ${Math.round(G.bridge.wind * 100)}%`, wx, GROUND - 96, { size: 8, color: '#e8e0c8', stroke: 'rgba(0,0,0,.75)', lw: 3 });
}
function drawBridgeMeter(c, x, y) {   // the HUD at night
  const B = G.bridge, w = 110;
  if (!B) return;
  const up = B.s === BR_UP, n = up ? bridgeLoad().n : 0, ripe = up && bridgeRipe();
  fillRR(c, x - 3, y - 3, w + 6, 16, 7, 'rgba(10,6,24,.7)');
  const k = up ? 1 : B.s === BR_FALL ? 0 : B.wind;
  if (k > 0) fillRR(c, x, y, Math.max(10, w * k), 10, 5, ripe ? (Math.sin(G.t * 10) > 0 ? '#ffd23f' : '#ff6a2a') : up ? '#c8a060' : '#6a6a80');
  text(c, up ? (n ? `BRIDGE: ${n} ON IT${ripe ? ': DROP IT!' : ''}` : 'BRIDGE UP') : B.s === BR_FALL ? 'BRIDGE DOWN!' : `WIND IT UP ${Math.round(B.wind * 100)}%`, x + w / 2, y + 5.5, { size: 6.5, stroke: 'rgba(0,0,0,.7)', lw: 2.5 });
}
