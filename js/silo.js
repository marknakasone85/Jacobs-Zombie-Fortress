'use strict';
// v0.31 THE MOUNTAIN BUNKER (the owner: "something at NORAD"; and "most levels are played by staying on a gun and shooting...
// the aerial animals make you think a little and the burrowing ones that get in"). Three things live here:
//
// THE BIG RED BUTTON. L.silo = { console, hatch }: the LAUNCH CONSOLE stands inside the fort (x console), the missile SILO's
// hatch is in the ground behind the castle (x hatch). One missile a WAVE (G.silo.stock, refilled at every new wave). A player
// on the ground at the console presses DOWN (pressed, not held): a countdown (SILO.count s, sirens), the hatch opens, the
// missile flies up out of the silo (SILO.up s) and comes down (SILO.down s) where the player who pressed it AIMS with the
// mouse, or (keys, a controller, a phone) on the thickest crowd. Never closer than the outermost wall spot + SILO.safe. The target follows
// their aim until it starts coming down, then it's locked. BOOM: explode() with SILO.radius / blast / knock (zombies and
// barrels only, like every explosion). G.silo = { s: SILO_IDLE..SILO_DOWN, t, x, by, stock }.
//
// ROGUE DRONES (T.droneJam, fly): they fly straight to the nearest tower gun (jamTarget in js/fort.js, the one the Zombie
// Monkeys use), hover on it and ZAP it: JAMMED (pad.jamN, so updateTurret stops it) and they zap anyone standing up there.
// Shoot them down (releaseJam when they die, are knocked off, frozen or zapped).
//
// VENT CRAWLERS (T.dig + T.vent): diggers that crawl through the bunker's AIR DUCTS (no dirt mound, blasts can't reach them)
// and climb out of one of the VENT GRATES inside the fort (L.vents; updateDiggers in js/fort.js). A grate rattles when one is
// close below it (ventRattle).
const SILO = { reach: 40, count: 3, up: 1.3, down: 1.0, radius: 280, blast: 1100, knock: 900, safe: 150, crowd: 300 };
const SILO_IDLE = 0, SILO_COUNT = 1, SILO_UP = 2, SILO_DOWN = 3;
const RDRONE = { hover: 36, zapR: 60 };   // hover: how far above the gun's platform it hovers (its zap arc, drawRogueDrone, reaches 18 below it: onto the gun); zapR: how close a player on that tower gets zapped

function siloSetup() { G.silo = G.level && G.level.silo ? { s: SILO_IDLE, t: 0, x: 0, by: -1, stock: 1 } : null; }   // startLevel and every startWave
function siloWave() { if (G.silo) G.silo.stock = 1; }   // a new missile at every new wave (nextWave in js/game.js)
const siloReady = () => !!(G.silo && G.silo.s === SILO_IDLE && G.silo.stock > 0);
// Where the missile may land: past the outermost wall spot (standing or not), so it never hits your own fort.
const siloSafeX = () => (G.fort && G.fort.outer ? G.fort.outer : (G.fort ? G.fort.hi : 0)) + SILO.safe;
function siloCrowd() {   // the middle of the thickest bunch of zombies out on the field (the crowd at your outer wall too: siloAim keeps it past the wall)
  const lo = G.fort ? G.fort.outer : 0, xs = G.zombies.filter(z => !z.dead && !z.T.fly && z.x > lo).map(z => z.x).sort((a, b) => a - b);
  if (!xs.length) return siloSafeX() + 200;
  let best = 0, bx = xs[0];
  for (let i = 0, j = 0; i < xs.length; i++) { while (xs[i] - xs[j] > SILO.crowd) j++; if (i - j + 1 > best) { best = i - j + 1; bx = (xs[i] + xs[j]) / 2; } }
  return bx;
}
function siloAim(p) {   // where it comes down: where a mouse player points, else (keys, a controller, a phone) the biggest crowd
  let x;
  if (p && !p.dead && p.aimMode === 'mouse') x = p.remote ? +p.remote.mx : mouseWX();
  if (!Number.isFinite(x)) x = siloCrowd();
  return clamp(x, siloSafeX(), G.level.worldW - 60);
}
function updateSilo(dt) {   // host
  const S = G.silo, L = G.level;
  if (!S || !L.silo) return;
  if (G.state === 'playing') for (const p of G.players) {   // DOWN pressed (not held) at the console: LAUNCH
    const d = !p.dead && held(p, 'down');
    if (d && !p.siloDown && siloReady() && p.onGround && !p.onPlat && !p.mech && Math.abs(p.x - L.silo.console) < SILO.reach) siloLaunch(p);
    p.siloDown = d;
  }
  if (S.s === SILO_IDLE) return;
  S.t += dt;
  const by = G.players.find(p => p.id === S.by);
  if (S.s === SILO_COUNT) {
    S.x = siloAim(by);
    const n = Math.ceil(SILO.count - S.t);
    if (n !== S.said && n > 0) { S.said = n; addText(L.silo.console, GROUND - 96, String(n), '#ff5a3a', 26); Sound.play('beep', L.silo.console); }
    if (S.t >= SILO.count) { S.s = SILO_UP; S.t = 0; G.shake = Math.max(G.shake, 8); smoke(L.silo.hatch, GROUND - 10, 16, 22, '#d8d8e0'); flashAt(L.silo.hatch, GROUND - 40, 120); Sound.play('rocket', L.silo.hatch); }
  } else if (S.s === SILO_UP) {
    S.x = siloAim(by);
    if (Math.random() < dt * 30) smoke(L.silo.hatch + rand(-14, 14), GROUND - 8, 1, 14, '#cfcfd8');
    if (S.t >= SILO.up) { S.s = SILO_DOWN; S.t = 0; }
  } else if (S.s === SILO_DOWN && S.t >= SILO.down) siloBoom(S.x);
}
function siloLaunch(p) {
  const S = G.silo;
  Object.assign(S, { s: SILO_COUNT, t: 0, by: p.id, stock: 0, said: 0, x: siloAim(p) });
  banner('MISSILE LAUNCH!', p.aimMode === 'mouse' ? 'Point at the horde: it comes down where you aim!' : 'It comes down on the biggest crowd!', 2.4, '#ff5a3a');
  Sound.play('wave', p.x);
}
function siloBoom(x) {
  const S = G.silo, y = groundAt(x) - 8;
  S.s = SILO_IDLE; S.t = 0; S.by = -1;
  explode(x, y, { radius: SILO.radius, blast: SILO.blast, knock: SILO.knock });
  flashAt(x, y - 60, 420); ring(x, y, SILO.radius * 1.1, '#fff2c0', 0.6); ring(x, y, SILO.radius * 0.7, '#ff9a3a', 0.45);
  smoke(x, y - 40, 30, 40, '#4a4250'); fireBurst(x, y - 20, 50, 2.2);
  G.shake = Math.max(G.shake, 22); hitStop(0.1);
  addText(x, y - 150, 'KABOOM!', '#ffd23f', 30);
  Sound.play('bigboom', x);
}

// ---- Rogue Drones -----------------------------------------------------------------------------------------------------
// zombies.js hands a drone over to this every frame; false = no tower gun to go for (it flies at you like a bat) or it's
// stunned (it drops, like any flyer).
function droneAI(z, dt) {
  if (z.frozen > 0 || z.shocked > 0 || z.pinned > 0) { if (z.towerP) releaseJam(z, true); return false; }
  let pad = z.towerP && z.towerP.kind && z.towerP.plat ? z.towerP : null;
  if (!pad) { const t = jamTarget(z); pad = t ? t.tower : null; if (!pad) return false; z.towerP = pad; z.jamming = false; }
  const hx = pad.x + 4, hy = pad.plat.top - RDRONE.hover;
  if (!z.jamming) {
    const dx = hx - z.x, dy = hy - z.y, d = Math.hypot(dx, dy), step = z.speed * 1.15 * dt;
    if (d <= Math.max(6, step)) {
      z.jamming = true; pad.jamN = (pad.jamN || 0) + 1;
      if (!(G.t < G.jamSaidT)) { G.jamSaidT = G.t + 8; addText(pad.x, pad.plat.top - 70, 'GUN JAMMED! SHOOT IT DOWN!', '#ff9a4a', 13); }
      Sound.play('zap', pad.x);
    } else {
      z.prevY = z.y; z.x += dx / d * step; z.y += dy / d * step + Math.sin(G.t * 4 + z.phase) * 20 * dt;
      z.facing = dx >= 0 ? 1 : -1; z.pose = 0; z.walkT += dt * 8;
    }
  }
  if (z.jamming) {
    z.prevY = z.y; z.x = hx + Math.sin(G.t * 2.6 + z.phase) * 4; z.y = hy + Math.sin(G.t * 5 + z.phase) * 2;
    z.pose = 5; z.facing = -1; z.walkT += dt * 8;
    if (Math.random() < dt * 8) sparks(pad.x + rand(-10, 10), pad.plat.top - 14, 2, -Math.PI / 2, 1.6, '#9ad8ff', 180);
    if (z.atkCd <= 0) {   // zaps anyone up on that tower
      const p = G.players.find(q => !q.dead && q.onPlat === pad.plat && Math.abs(q.x - z.x) < RDRONE.zapR);
      if (p) { z.atkCd = z.atkRate; z.atkAnim = 0.35; zapArc(z.x, z.y + 4, p.x, p.y - 36); hurtPlayer(p, z.dmg, Math.sign(p.x - z.x) || 1, 0.6); Sound.play('zap', z.x); }
    }
  }
  z.vx = 0; z.vy = 0; z.kbx = 0; z.onGround = false;
  return true;
}

// ---- Vent Crawlers ----------------------------------------------------------------------------------------------------
// How hard each vent grate rattles (0..1): a Vent Crawler in the ducts close to it. On a Wi-Fi guest, from G.ventX.
function ventRattle(vx) {
  let k = 0;
  if (Net.isGuest) { for (const x of G.ventX || []) k = Math.max(k, 1 - Math.abs(x - vx) / 260); return clamp(k, 0, 1); }
  for (const z of G.diggers) if (z.T && z.T.vent && z.digTo === vx) k = Math.max(k, 1 - Math.abs(z.x - vx) / 260);
  return clamp(k, 0, 1);
}

// ---- Wi-Fi ------------------------------------------------------------------------------------------------------------
const siloSnap = () => (G.silo ? [G.silo.s, Math.round(G.silo.t * 100) / 100, Math.round(G.silo.x), G.silo.stock] : 0);
function applySiloSnap(a) {
  if (!G.level || !G.level.silo || !Array.isArray(a)) { G.silo = G.level && G.level.silo ? { s: SILO_IDLE, t: 0, x: 0, by: -1, stock: 0 } : null; return; }
  const s = Number.isInteger(a[0]) && a[0] >= SILO_IDLE && a[0] <= SILO_DOWN ? a[0] : SILO_IDLE;
  G.silo = { s, t: clamp(+a[1] || 0, 0, 10), x: clamp(+a[2] || 0, 0, G.level.worldW), by: -1, stock: a[3] ? 1 : 0 };
}

// ---- Drawing ----------------------------------------------------------------------------------------------------------
// drawFortBack: the silo hatch, the vent grates and the launch console. drawFortFront: the missile and its target marker.
function siloHatchOpen() {
  const S = G.silo;
  if (!S) return 0;
  return S.s === SILO_COUNT ? clamp((S.t - (SILO.count - 1.2)) / 1.2, 0, 1) : S.s === SILO_UP ? 1 : S.s === SILO_DOWN ? clamp(1 - S.t / 0.8, 0, 1) : 0;
}
function drawSiloBack(c) {
  const L = G.level, S = G.silo;
  if (!L.silo) return;
  if (typeof drawSiloHatch === 'function') drawSiloHatch(c, L.silo.hatch, siloHatchOpen(), G.t);
  if (L.vents && typeof drawVentGrate === 'function') for (const x of L.vents) drawVentGrate(c, x, ventRattle(x), G.t);
  if (typeof drawLaunchConsole === 'function') drawLaunchConsole(c, L.silo.console, !S ? 2 : S.s !== SILO_IDLE ? 1 : S.stock > 0 ? 0 : 2, G.t);
}
function drawSiloFront(c) {
  const L = G.level, S = G.silo;
  if (!L.silo || !S || S.s === SILO_IDLE) return;
  if (typeof drawSiloTarget === 'function') drawSiloTarget(c, S.x, S.s === SILO_DOWN, G.t);
  if (typeof drawSiloMissile !== 'function') return;
  if (S.s === SILO_UP) {   // up out of the silo, faster and faster, off the top of the screen
    const u = clamp(S.t / SILO.up, 0, 1), y = GROUND - 10 - (GROUND - VY0 + 500) * u * u;
    drawSiloMissile(c, L.silo.hatch, y, -Math.PI / 2, G.t);
  } else if (S.s === SILO_DOWN) {   // down out of the sky onto the target
    const u = clamp(S.t / SILO.down, 0, 1), top = VY0 - 200, gy = groundAt(S.x) - 8;
    drawSiloMissile(c, S.x, top + (gy - top) * u * u, Math.PI / 2, G.t);
  }
}
function drawSiloMeter(c, x, y) {   // the HUD at night
  const S = G.silo, w = 110;
  if (!S) return;
  const on = S.s !== SILO_IDLE, ready = !on && S.stock > 0;
  fillRR(c, x - 3, y - 3, w + 6, 16, 7, 'rgba(10,6,24,.7)');
  fillRR(c, x, y, ready || on ? w : 10, 10, 5, on ? (Math.sin(G.t * 12) > 0 ? '#ffd23f' : '#ff4a2a') : ready ? (Math.sin(G.t * 6) > 0 ? '#ff5a3a' : '#c83a2a') : '#6a6a80');
  text(c, on ? 'MISSILE LAUNCHING!' : ready ? 'MISSILE READY: PRESS DOWN AT THE CONSOLE' : 'NEXT MISSILE: NEXT WAVE', x + w / 2, y + 5.5, { size: ready ? 5 : 6.5, stroke: 'rgba(0,0,0,.7)', lw: 2.5 });
}
