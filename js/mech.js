'use strict';
// v0.20 WASHINGTON DC: THE GUARDIAN MECH, the army's secret giant robot suit, left behind at the big parade in the capital.
// A level with L.mech = { bay: x } has one, parked at G.mech.x inside the fort. At NIGHT a player standing on the ground next
// to it presses DOWN to climb in (p.mech = true). Then you ARE the mech: a slow, giant walker (MECH.speed, no jumping) whose
// cannon arm is up high (MECH.gunY), so it fires right over your walls; while you fire, its shoulder pods launch missiles
// (MECH.missile), and its feet STOMP the zombies that got inside the fort. It runs on POWER: MECH.power seconds of it a
// night, a little more at every new wave (MECH.wave). Empty, it shuts down and you climb out. Hits on you go into its armor
// (MECH.hp); wrecked, it blows up and is out until the next night. DOWN again: climb out (it stays where you left it).
// The host runs it (Wi-Fi guests send their buttons, js/netgame.js): player item 34 = in the mech, fortSnap me = mechSnap().
// Pictures: drawMech (js/specials.js), the HUD meter drawMechMeter (here).
const MECH = { power: 45, wave: 12, hp: 2400, speed: 115, gunX: 30, gunY: 148, reach: 48, stomp: [0.3, 140, 54], missile: [2.4, 2], ret: 0.6 };
// The cannon arm: big explosive-tipped 30mm rounds through 4 zombies each. (Not in the shop: only the mech has it.)
const MECH_GUN = { id: 'mechgun', name: 'Mech Cannon', cd: 0.09, pellets: 1, spread: 0.035, speed: 1900, dmg: 80, life: 0.8, knock: 150, pierce: 4,
  kind: 'slug', shake: 2.6, sfx: 'mini', len: 52, grip: 0, range: 1500 };
const MECH_MISSILE = { id: 'mechmissile', name: 'Mech Missile', cd: 0, pellets: 1, spread: 0, speed: 640, dmg: 260, life: 2.2, knock: 460, pierce: 1,
  kind: 'rocket', radius: 150, shake: 5, sfx: 'rocket', len: 0 };
const mechOn = p => !!(p && p.mech && G.mech);
const mechGun = p => (mechOn(p) ? MECH_GUN : WMAP[p.weapon]);

function mechSetup(L) {   // buildFort: the mech in its bay (or none)
  G.mech = L && L.mech ? { x: L.mech.bay, hp: MECH.hp, power: MECH.power, pilot: -1, wreck: 0, wv: -1, stompT: 0, misT: 0, hurtT: 0 } : null;
  for (const p of G.players) p.mech = false;
}
function mechNight() {   // startWave: repaired and charged for the night
  const M = G.mech;
  if (!M) return;
  Object.assign(M, { hp: MECH.hp, power: MECH.power, wreck: 0, wv: G.subWave, hurtT: 0 });
}
function mechPilot() { const M = G.mech; return M && M.pilot >= 0 ? G.players.find(p => p.id === M.pilot && p.mech) || null : null; }

function updateMech(dt) {   // host
  const M = G.mech;
  if (!M) return;
  M.hurtT = Math.max(0, M.hurtT - dt);
  for (const p of G.players) {   // DOWN pressed (not held): in or out
    const d = !p.dead && held(p, 'down');
    if (d && !p.mechDown) mechToggle(p);
    p.mechDown = d;
  }
  let pl = mechPilot();
  if (M.pilot >= 0 && !pl) { M.pilot = -1; for (const p of G.players) p.mech = false; }   // (a Wi-Fi friend left while in it)
  if (pl && (G.state === 'day' || pl.dead)) { mechOut(pl, ''); pl = null; }
  if (G.state === 'playing' && G.subWave !== M.wv) { M.wv = G.subWave; if (!M.wreck) M.power = Math.min(MECH.power, M.power + MECH.wave); }   // a new wave: a bit more power
  if (!pl) return;
  M.x = pl.x;
  if (G.state !== 'playing') return;
  M.power -= dt;
  if (M.power <= 0) { M.power = 0; mechOut(pl, 'OUT OF POWER!'); return; }
  // STOMP: zombies under its feet (the ones that got inside the fort) get squashed.
  if ((M.stompT -= dt) <= 0) {
    M.stompT = MECH.stomp[0];
    let n = 0;
    const hi = playerBounds()[1];   // (only inside the fort: its feet don't reach over the wall)
    for (const z of G.zombies) {
      if (z.dead || z.T.fly || z.x > hi || Math.abs(z.x - pl.x) > MECH.stomp[2] + z.w * 0.3 || z.y < GROUND - 60) continue;
      hurtZombie(z, MECH.stomp[1], (Math.sign(z.x - pl.x) || pl.facing) * (z.T.boss ? 60 : 340), -200, true);
      n++;
    }
    if (n && Math.abs(pl.vx) > 20) { dust(pl.x, GROUND, 8); if (Math.random() < 0.4) addText(pl.x, GROUND - 190, 'STOMP!', '#ffd23f', 14); Sound.play('stomp', pl.x); }
  }
  // MISSILES from the shoulder pods while you fire.
  if ((M.misT -= dt) <= 0 && pl.firing) {
    M.misT = MECH.missile[0];
    const sx = pl.x - pl.facing * 18, sy = pl.y - MECH.gunY - 34;
    for (let i = 0; i < MECH.missile[1]; i++) {
      const tz = pl.target && !pl.target.dead ? pl.target : null;
      const a = tz ? Math.atan2(tz.y - tz.h * 0.5 - sy, tz.x - sx) + (i - 0.5) * 0.12 : pl.aim + (i - 0.5) * 0.12;
      G.bullets.push({ x: sx, y: sy - i * 6, vx: Math.cos(a) * MECH_MISSILE.speed, vy: Math.sin(a) * MECH_MISSILE.speed, life: MECH_MISSILE.life, max: MECH_MISSILE.life, dist: 0, hide: 0,
        dmg: MECH_MISSILE.dmg, pierce: 1, hit: new Set(), kind: 'rocket', knock: MECH_MISSILE.knock, wp: MECH_MISSILE, owner: pl });
    }
    smoke(sx, sy, 6, 8, '#8a8090'); Sound.play('rocket', pl.x);
  }
}
function mechToggle(p) {
  const M = G.mech;
  if (p.mech) { mechOut(p, ''); return; }
  if (!M || M.pilot >= 0 || !p.onGround || p.onPlat || Math.abs(p.x - M.x) > MECH.reach) return;
  if (G.state === 'day') { addText(M.x, GROUND - 210, 'GET IN AT NIGHT!', '#ffd23f', 13); return; }
  if (G.state !== 'playing') return;
  if (M.wreck) { addText(M.x, GROUND - 210, 'WRECKED! Fixed by tomorrow night', '#ff9a8a', 12); Sound.play('nope', M.x); return; }
  if (M.power < 1) { addText(M.x, GROUND - 210, 'NO POWER LEFT TONIGHT', '#ff9a8a', 12); Sound.play('nope', M.x); return; }
  Object.assign(p, { mech: true, x: M.x, y: GROUND, prevY: GROUND, vx: 0, vy: 0, onGround: true, onPlat: null, manning: null });
  M.pilot = p.id; M.misT = 0.8;
  if (!G.mechSaid) { G.mechSaid = true; banner('GUARDIAN MECH ONLINE!', 'Its cannon fires over the walls. Stomp the zombies inside! DOWN to climb out.', 2.4, '#7fd0ff'); }
  else addText(M.x, GROUND - 210, 'MECH ONLINE!', '#7fd0ff', 15);
  ring(M.x, GROUND - 90, 70, '#7fd0ff', 0.4); Sound.play('levelup', M.x); G.shake = Math.max(G.shake, 6);
}
function mechOut(p, why) {   // climb out (or get thrown out): the mech stays where it stands
  const M = G.mech;
  p.mech = false;
  if (M && M.pilot === p.id) { M.pilot = -1; M.x = p.x; }
  Object.assign(p, { y: GROUND - 120, prevY: GROUND - 120, vy: -320, vx: -p.facing * 120, onGround: false, onPlat: null, inv: Math.max(p.inv, 1) });
  if (why) addText(p.x, GROUND - 210, why, '#ff9a8a', 15);
}
function mechHurt(p, dmg) {   // hurtPlayer: the armor takes it
  const M = G.mech;
  M.hp -= dmg; M.hurtT = 0.15;
  sparks(p.x, p.y - 100, 6, -Math.PI / 2, 1.4, '#ffd27a', 260); Sound.play('clang', p.x);
  if (Math.random() < 0.5) addText(p.x, p.y - 200, `-${Math.round(dmg)}`, '#8fd4ff', 13);
  if (M.hp > 0) return;
  M.hp = 0; M.wreck = 1;
  mechOut(p, '');
  explode(M.x, GROUND - 80, { radius: 170, dmg: 300, blast: 300, knock: 500 });   // (zombies and barrels only: you get thrown clear)
  banner('MECH WRECKED!', 'The mechanics will have it fixed by tomorrow night.', 2.2, '#ff7a59');
  G.shake = Math.max(G.shake, 14); Sound.play('bigboom', M.x);
}
// Walking in the mech (walk() in js/player.js hands over to this): slow, heavy, no jumping, always on the ground.
function mechWalk(p, dt) {
  const move = (held(p, 'right') ? 1 : 0) - (held(p, 'left') ? 1 : 0);
  p.vx = approach(p.vx, move * MECH.speed, 900 * dt);
  const lockedOn = held(p, 'fire') && p.target && !p.target.dead;
  if (move && p.aimMode !== 'mouse' && !lockedOn) p.facing = move;
  const [lo, hi] = playerBounds();
  p.x = clamp(p.x + p.vx * dt, lo + 30, hi - 30);
  p.prevY = p.y; p.y = GROUND; p.vy = 0; p.onGround = true; p.onPlat = null; p.jumpBuf = 0; p.coyote = 0;
  if (Math.abs(p.vx) > 20) { const w0 = p.walkT; p.walkT += dt * Math.abs(p.vx) / 40; if (Math.floor(w0 / Math.PI) !== Math.floor(p.walkT / Math.PI)) { dust(p.x + p.facing * 20, GROUND, 4); G.shake = Math.max(G.shake, 2.5); Sound.play('thud', p.x); } }
}
const mechSnap = () => { const M = G.mech; return M ? [Math.round(M.x), Math.round(clamp(M.hp / MECH.hp, 0, 1) * 100) / 100, Math.round(clamp(M.power / MECH.power, 0, 1) * 100) / 100, M.pilot, M.wreck ? 1 : 0] : 0; };
function applyMechSnap(a) {
  if (!G.level || !G.level.mech || !Array.isArray(a)) { G.mech = null; return; }
  const M = G.mech || (G.mech = { wv: -1, stompT: 0, misT: 0, hurtT: 0 }), hp = clamp(+a[1] || 0, 0, 1) * MECH.hp;
  if (hp < (M.hp || 0) - 1) M.hurtT = 0.15;
  Object.assign(M, { x: clamp(+a[0] || 0, 0, G.level.worldW), hp, power: clamp(+a[2] || 0, 0, 1) * MECH.power, pilot: Number.isInteger(a[3]) && a[3] >= 0 && a[3] < 4 ? a[3] : -1, wreck: a[4] === 1 ? 1 : 0 });
}

// ---- Drawing ----------------------------------------------------------------------------------------------------
// The parked mech (drawFortBack) and the one with you in it (drawPlayer). drawMech is the picture (js/specials.js).
function drawParkedMech(c) {
  const M = G.mech;
  if (!M || M.pilot >= 0 || typeof drawMech !== 'function') return;
  drawMech(c, M.x, GROUND, { facing: 1, aim: 0.5, walkT: 0, firing: false, recoil: 0, power: M.power / MECH.power, hp: M.hp / MECH.hp, look: null, zombie: false, wreck: !!M.wreck, hurt: 0, t: G.t });
  const night = G.state === 'playing', near = G.players.some(p => !p.dead && !p.mech && Math.abs(p.x - M.x) < MECH.reach + 30);
  if (M.wreck) text(c, 'WRECKED', M.x, GROUND - 200, { size: 9, color: '#ff9a8a', stroke: 'rgba(0,0,0,.7)', lw: 3 });
  else if (near) text(c, night ? (M.power >= 1 ? 'PRESS DOWN: GET IN THE MECH' : 'NO POWER TONIGHT') : 'GUARDIAN MECH: GET IN AT NIGHT (PRESS DOWN)', M.x, GROUND - 200 + Math.sin(G.t * 4) * 3, { size: 9, color: night ? '#7fd0ff' : '#ffe9a8', stroke: 'rgba(0,0,0,.75)', lw: 3 });
}
function drawPilotMech(c, p) {
  const M = G.mech;
  if (typeof drawMech !== 'function') return;
  drawMech(c, p.x, p.y, { facing: p.facing, aim: localAim(p), walkT: p.walkT, firing: p.flashT > 0, recoil: p.recoil, power: M ? M.power / MECH.power : 1, hp: M ? M.hp / MECH.hp : 1, look: p.look, zombie: false, wreck: false, hurt: M ? M.hurtT : 0, t: G.t });
  if (G.players.length > 1) text(c, p.look.tag, p.x, p.y - 215, { size: 9, color: p.look.tagCol, stroke: 'rgba(0,0,0,.7)', lw: 3 });
}
function drawMechMeter(c, x, y) {   // the HUD at night: power left, and the armor
  const M = G.mech, w = 110;
  if (!M) return;
  const k = M.wreck ? 0 : M.power / MECH.power, on = M.pilot >= 0;
  fillRR(c, x - 3, y - 3, w + 6, 16, 7, 'rgba(10,6,24,.7)');
  if (k > 0) fillRR(c, x, y, Math.max(10, w * k), 10, 5, k < 0.2 && Math.sin(G.t * 10) > 0 ? '#ff6a5a' : on ? '#5ab8ff' : '#3f7fb8');
  if (!M.wreck && M.hp < MECH.hp) fillRR(c, x, y + 8, w * clamp(M.hp / MECH.hp, 0, 1), 2, 1, '#ffd23f');
  text(c, M.wreck ? 'MECH WRECKED' : on ? 'MECH POWER' : k >= 0.02 ? 'MECH READY: PRESS DOWN' : 'MECH: NO POWER', x + w / 2, y + 5.5, { size: 6.5, stroke: 'rgba(0,0,0,.7)', lw: 2.5 });
}

// ---- Washington DC's zombies (ZTYPES in js/zombies.js) ------------------------------------------------------------
// The Zombie Drummer: every beat (DRUM.every s) the zombies within DRUM.r MARCH (z.march s) at DRUM.fast x their speed.
const DRUM = { every: 0.8, r: 220, march: 1.2, fast: 1.3 };
function drumBeat(z, dt) {
  if ((z.drumT = (z.drumT === undefined ? rand(0, DRUM.every) : z.drumT) - dt) > 0) return;
  z.drumT = DRUM.every; z.atkAnim = Math.max(z.atkAnim, 0.25);
  for (const q of G.zombies) if (!q.dead && q !== z && !q.T.boss && !q.T.fly && !q.T.vehicle && Math.abs(q.x - z.x) < DRUM.r && Math.abs(q.y - z.y) < 160) q.march = DRUM.march;
  if (Math.random() < 0.3) { Sound.play('drumhit', z.x); addText(z.x + rand(-10, 10), z.y - z.h - 16, 'BOOM', '#ffd23f', 10); }
}
// The Marble Statue: x hit from bullets, traps and the like, x blast from explosions (G.blasting, blastZombies in js/game.js).
const STONE = { hit: 0.5, blast: 1.5 };
// The Zombie Mech going up when it's wrecked (the dead branch in updateZombies).
function zombieMechBlast(z) {
  z.crashed = true;
  explode(z.x, z.y - z.h * 0.5, { radius: 200, dmg: 400, blast: 400, knock: 520 });   // (zombies and barrels only)
  G.shake = Math.max(G.shake, 16); Sound.play('bigboom', z.x);
  for (let i = 0; i < 10; i++) addPart({ type: 'shell', x: z.x + rand(-30, 30), y: z.y - rand(40, 150), vx: rand(-300, 300), vy: rand(-600, -200), g: 1400, life: 1.4, size: rand(4, 8), col: pick(['#5a5a50', '#7a6a4a', '#3a3a34']), rot: rand(6), vr: rand(-12, 12), bounce: 0.3 });
}
// The Zombie Mech in drawAnimal (drawn facing right at its feet, like every animal): the same robot as yours, rusty, with a
// zombie at the controls.
function drawZombieMech(c, z, col, atk) {
  if (typeof drawMech !== 'function') return;
  drawMech(c, 0, 0, { facing: 1, aim: z.pose === 1 ? -0.45 : 0.15, moving: Net.isGuest ? undefined : Math.abs(z.vx) > 4, walkT: z.walkT, firing: z.pose === 1, recoil: z.pose === 1 ? 1 : 0, power: 1, hp: z.hp / z.maxHp, look: null, zombie: true, wreck: !!z.dead, hurt: z.flash, t: G.t, deadT: z.dead ? z.deadT : 0 });   // (drawAnimal already scaled it: BASE_H.mech = 170)
}
// Down where the gun bar goes, while you're in the mech (1 player): what it does and how to get out.
function drawMechBar(c) {
  const w = 330, h = 34, x = IS_TOUCH ? W - w - 16 : (W - w) / 2, y = IS_TOUCH ? 96 : H - h - 16;
  fillRR(c, x, y, w, h, 9, 'rgba(10,6,24,.7)'); c.lineWidth = 2; c.strokeStyle = '#5ab8ff'; rr(c, x, y, w, h, 9); c.stroke();
  text(c, 'GUARDIAN MECH', x + w / 2, y + 11, { size: 11, color: '#7fd0ff', stroke: 'rgba(0,0,0,.6)', lw: 3 });
  text(c, `30mm CANNON + MISSILES  ·  ${IS_TOUCH ? 'DOWN BUTTON' : 'DOWN or S'}: CLIMB OUT`, x + w / 2, y + 25, { size: 8, color: 'rgba(230,220,255,.85)' });
}
