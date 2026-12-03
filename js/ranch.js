'use strict';
// TEXAS RANCH (v0.38, fort 14, between Uncle Bo's Zoo and the Oil Rig). The owner: "texas seems empty is there a unique level
// there with texas themes, texmex, steers, cowboys", then of four tricks offered: "you can mix all of those for Texas, its
// cool to change the weather and stuff at days too". So this fort has all four, and its own WEATHER:
//   WEATHER (L.waves[k].weather): each night has its own, and the DAY before it shows it already (the sky, the forecast):
//     clear = sunny and dry (the grass burns), wind = the fire runs out across the field fast and the BBQ smoke carries
//     further, storm = rain (too wet to burn) and TWISTERS, drystorm (the boss night) = twisters AND dry lightning that
//     lights the grass. texasWeather() is what the pictures read (js/texas.js).
//   THE BBQ SMOKER (TRAPS.bbq, js/fort.js updateTrap): built on a trap spot out on the field, it smokes on and off at night.
//     While it smokes, the zombies round it can't resist: they walk over and stop to EAT (bbqStart / bbqEat), bunched up
//     right where your guns, mines and barrels are. It runs out of meat (TRAP_WEAR.bbq servings), topped up every wave.
//   PRAIRIE FIRE (L.prairie = [x0, x1]): dry grass in cells of PRAIRIE.cell px. An explosion on it (worldBlast) or a fire
//     pool lights it; the fire runs out across the field (fast with the wind, slowly back towards the fort, never past x0:
//     the firebreak in front of your outer wall) and burns the zombies in it. Burnt grass grows back slowly; full every night.
//   TWISTERS (storm nights): one touches down far out now and then and wanders the field, sucking up zombies (spinning them
//     up, then flinging them: a fall hurts, the little ones don't get up). Never closer than outer + TWISTER.safe...
//   THE SIREN (L.siren = x, inside the fort): ...unless you press DOWN at the tornado siren: then it comes for your fort at
//     full speed (into the thickest of the horde at your wall) and if it reaches your outer wall it hurts it, and throws
//     anyone on it back inside. Over burning grass a twister becomes a FIRENADO for a while.
//   THE LASSO (L.lasso): every player has one here (C, or L; the LASSO button on phones). Rope a zombie: a small one is
//     flung far out over your walls (it lands hard and bowls over the ones it lands on), a big one or a boss is held still
//     for a moment (z.roped). The ZOMBIE COWBOYS (T.lasso) lasso YOU: they twirl, throw, and yank you off a wall or a tower.
// Host only, except texasWeather (everyone) and the drawing. Wi-Fi: fortSnap 'tx' = ranchSnap().

const WX = Object.assign(Object.create(null), {
  clear: { name: 'SUNNY AND DRY', line: 'Sunny and dry tonight: the prairie grass will BURN!', wind: 0.15, rain: 0, twister: false, dry: true },
  wind: { name: 'WINDY', line: 'Windy tonight! A grass fire runs out across the field FAST, and the BBQ smoke carries further.', wind: 1, rain: 0, twister: false, dry: true },
  storm: { name: 'THUNDERSTORMS', line: 'Thunderstorms tonight: TORNADO WATCH! The rain keeps the grass too wet to burn.', wind: 0.5, rain: 1, twister: true, dry: false },
  drystorm: { name: 'DRY STORM', line: 'A dry storm tonight: TWISTERS, and dry lightning that sets the grass on fire. Watch out for FIRENADOES!', wind: 0.7, rain: 0, twister: true, dry: true, lightning: true },
});
const WX_KINDS = ['clear', 'wind', 'storm', 'drystorm'];
const PRAIRIE = { cell: 24, burn: 4, out: 0.34, back: 1.6, windOut: 0.55, windBack: 2.2, regrow: 70, dps: 34, need: 0.45, lightning: [38, 55] };
const SMOKER = { on: 10, off: 13, r: 430, windR: 1.5, eat: [3, 5], full: 25, spot: 46 };
const TWISTER = { first: [10, 18], every: [30, 46], life: 26, speed: 52, r: 70, lift: [130, 230], rise: 170, hold: [1.5, 2.5], safe: 260, pull: 170, wallDps: 140, hurt: 10, fire: 8, fireDps: 40 };
const SIREN = { reach: 40, time: 10, cool: 25 };
const LASSO = { cd: 2.2, range: 520, fly: 0.22, hold: 1.2, small: 3, throwX: [460, 640], flight: 1.0, splat: 150, bowl: 56, bowlDmg: 22, show: 0.18 };
const COWBOY = { range: 380, twirl: 1.2, cd: [7, 10], fly: 0.3, hurt: 6, first: [2, 5] };
const ROLLUP = { armor: 0.15, t: [2.4, 3.4], fast: 2.2, at: 0.85 };

const ranchOn = () => !!(G.ranch && G.level && G.level.prairie);
// The weather now: tonight's (in the day: the coming night's). Everyone works it out (guests too: the wave and the state).
function texasWeather() {
  const L = G.level, R = G.ranch;
  if (!L || !L.prairie) return { kind: 'clear', k: 1, wind: 0, rain: 0 };
  const kind = (L.waves[clamp(G.waveIndex || 0, 0, L.waves.length - 1)] || {}).weather || 'clear', W = WX[kind] || WX.clear;
  const k = R ? clamp((G.t - (R.wxAt || 0)) / 3, 0, 1) : 1;   // fades in over 3 s when it changes (a new day)
  return { kind, k, wind: W.wind * (G.state === 'playing' ? 1 : 0.6), rain: W.rain };
}
const wxNow = () => WX[texasWeather().kind] || WX.clear;
function ranchForecast(k) {   // the day banner's line (startDay)
  const L = G.level, wv = L && L.prairie && L.waves[k];
  return wv && wv.weather ? `FORECAST: ${WX[wv.weather].line}` : null;
}

// ---- Setup ---------------------------------------------------------------------------------------------------------------
function ranchSetup() {   // startLevel (and the menu's fort): grass, no twisters, no ropes
  const L = G.level;
  if (!L || !L.prairie) { G.ranch = null; return; }
  const x0 = L.prairie[0], n = Math.ceil((Math.min(L.prairie[1], L.worldW) - x0) / PRAIRIE.cell);
  G.ranch = { x0, n, fuel: new Float32Array(n).fill(1), burn: new Float32Array(n), sOut: new Float32Array(n), sBack: new Float32Array(n),
    tw: [], twCd: rand(TWISTER.first[0], TWISTER.first[1]), siren: 0, sirenCd: 0, ropes: [], bolt: null, boltCd: rand(PRAIRIE.lightning[0], PRAIRIE.lightning[1]),
    tick: 0, said: {}, wx: null, wxAt: G.t, nextId: 1 };
}
function ranchNight() {   // startWave: a fresh night (grass grown back, the sky clear of twisters)
  if (!G.level || !G.level.prairie) return;
  if (!G.ranch) ranchSetup();
  const R = G.ranch;
  R.fuel.fill(1); R.burn.fill(0); R.tw.length = 0; R.ropes.length = 0; R.siren = 0; R.sirenCd = 0; R.bolt = null;
  R.twCd = rand(TWISTER.first[0], TWISTER.first[1]); R.boltCd = rand(PRAIRIE.lightning[0], PRAIRIE.lightning[1]) * 0.5; R.said = {};
  for (const p of G.players) p.lassoCd = 0;
}
function ranchDay() { if (G.ranch) { G.ranch.fuel.fill(1); G.ranch.burn.fill(0); G.ranch.tw.length = 0; G.ranch.ropes.length = 0; G.ranch.siren = 0; } }

// ---- Prairie fire --------------------------------------------------------------------------------------------------------
const cellOf = x => Math.floor((x - G.ranch.x0) / PRAIRIE.cell);
const cellX = i => G.ranch.x0 + (i + 0.5) * PRAIRIE.cell;
function lightCell(i) {
  const R = G.ranch;
  if (i < 0 || i >= R.n || R.burn[i] > 0 || R.fuel[i] < PRAIRIE.need) return false;
  const w = texasWeather().wind;
  R.burn[i] = PRAIRIE.burn * (0.6 + 0.4 * R.fuel[i]);
  R.sOut[i] = PRAIRIE.out * (1 - w * (1 - PRAIRIE.windOut)) * rand(0.8, 1.2);
  R.sBack[i] = PRAIRIE.back * (1 + w * (PRAIRIE.windBack - 1)) * rand(0.8, 1.2);
  return true;
}
// Something hot on the grass between xa and xb (an explosion, a fire pool, lightning, a firenado).
function prairieIgnite(xa, xb, quiet) {
  if (!ranchOn() || Net.isGuest || !(G.state === 'playing' || G.state === 'day')) return false;
  const R = G.ranch;
  if (xb < R.x0) return false;
  if (!wxNow().dry) { if (!quiet && !R.said.wet) { R.said.wet = true; addText((xa + xb) / 2, GROUND - 80, 'TOO WET TO BURN!', '#bfe8ff', 13); } return false; }
  let lit = 0;
  for (let i = Math.max(0, cellOf(xa)); i <= Math.min(R.n - 1, cellOf(xb)); i++) if (lightCell(i)) lit++;
  if (lit && !R.said.fire) { R.said.fire = true; addText((xa + xb) / 2, GROUND - 90, 'PRAIRIE FIRE!', '#ffb02e', 18); toast('PRAIRIE FIRE! It runs out across the field and burns the horde. The grass grows back slowly.'); }
  if (lit) Sound.play('fireball', (xa + xb) / 2);
  return lit > 0;
}
function prairieBlast(x, y, dmg) { if (dmg >= 60 && y > GROUND - 140) prairieIgnite(x - 30, x + 30); }   // worldBlast (js/game.js)
const burningAt = x => { const R = G.ranch; if (!R) return false; const i = cellOf(x); return i >= 0 && i < R.n && R.burn[i] > 0; };
function updatePrairie(dt) {
  const R = G.ranch, wx = wxNow(), playing = G.state === 'playing';
  const lit = [];
  for (let i = 0; i < R.n; i++) {
    if (R.burn[i] > 0) {
      R.burn[i] -= dt * (wx.rain ? 3 : 1);   // (rain puts it out fast)
      R.fuel[i] = Math.max(0, R.fuel[i] - dt / PRAIRIE.burn);
      if ((R.sOut[i] -= dt) <= 0 && R.sOut[i] > -dt * 1.5) lit.push(i + 1);
      if ((R.sBack[i] -= dt) <= 0 && R.sBack[i] > -dt * 1.5) lit.push(i - 1);
      if (R.burn[i] <= 0) { R.burn[i] = 0; R.fuel[i] = 0; }
      if (Math.random() < dt * 5) addPart({ type: 'fire', x: cellX(i) + rand(-10, 10), y: GROUND - rand(4, 30), vx: rand(-20, 40), vy: rand(-140, -70), g: 0, life: rand(0.3, 0.6), size: rand(3, 6) });
    } else if (R.fuel[i] < 1 && playing) R.fuel[i] = Math.min(1, R.fuel[i] + dt / PRAIRIE.regrow);
  }
  if (wx.dry) for (const i of lit) lightCell(i);
  // the zombies in the flames
  if ((R.tick -= dt) > 0) return;
  R.tick = 0.25;
  for (const z of G.zombies) {
    if (z.dead || z.T.fly || z.twist || z.flung || z.y < groundAt(z.x) - 8 || !burningAt(z.x) || !burnK(z)) continue;
    hurtZombie(z, PRAIRIE.dps * 0.25 * burnK(z), 0, 0, true, false);
    if (Math.random() < 0.5) addPart({ type: 'fire', x: z.x + rand(-z.w / 2, z.w / 2), y: z.y - rand(0, z.h * 0.6), vx: rand(-20, 20), vy: rand(-120, -50), g: 0, life: rand(0.25, 0.5), size: rand(3, 5) });
  }
  for (const q of G.pools) if (q.kind === 'fire' && q.x + q.w / 2 > R.x0) prairieIgnite(q.x - q.w / 2, q.x + q.w / 2, true);   // a fire pool on the grass
}

// ---- The BBQ smoker --------------------------------------------------------------------------------------------------------
// updateTrap (js/fort.js) runs its smoke: pad.smoking (on/off), pad.smoke 0..1 (how hard, for the picture).
function bbqTrap(pad, dt, live) {
  if (pad.smoking === undefined) { pad.smoking = false; pad.tick = SMOKER.off * (0.25 + 0.5 * ((pad.x / 97) % 1)); }   // (each smoker starts at its own time)
  pad.tick -= dt;
  if (pad.tick <= 0) { pad.smoking = !pad.smoking; pad.tick = pad.smoking ? SMOKER.on : SMOKER.off; if (pad.smoking && live && G.state === 'playing') { addText(pad.x, GROUND - 120, 'BBQ!', '#ffb060', 14); Sound.play('fireball', pad.x); } }
  pad.smoke = approach(pad.smoke || 0, pad.smoking && live && G.state === 'playing' ? 1 : 0, dt * 0.8);
}
function smokerFor(z) {   // fortTarget (js/fort.js): a smoking BBQ close by beats everything for a hungry zombie
  if (!G.fort || z.T.fly || z.T.boss || z.T.vehicle || z.T.sea || z.T.lasso && z.twirlT > 0 || z.fleeing || z.climbW || z.towerP || z.twist || z.flung || z.heldBy || G.t < (z.fullT || 0)) return null;
  if (z.x < G.fort.outer + 20) return null;   // (not one inside your walls: it would walk out through them)
  const r = SMOKER.r * (texasWeather().kind === 'wind' ? SMOKER.windR : 1);
  let best = null, bd = r;
  for (const p of G.fort.pads) {
    if (p.type !== 'trap' || p.kind !== 'bbq' || !p.smoking || !(p.wear > 0)) continue;
    const d = Math.abs(p.x - z.x);
    if (d < bd) { bd = d; best = p; }
  }
  if (!best) return null;
  if (z.eatOff === undefined) z.eatOff = rand(-SMOKER.spot, SMOKER.spot);
  return { x: best.x + z.eatOff, y: GROUND, w: 60, h: 40, bbq: best };
}
function bbqStart(z, pad) {   // zombies.js: it got there
  const cap = TRAP_WEAR.bbq[clamp(pad.lv, 1, 2) - 1];
  if (!(pad.wear > 0)) { z.fullT = G.t + 6; return; }
  pad.wear = Math.max(0, pad.wear - 1 / cap);
  z.eatT = rand(SMOKER.eat[0], SMOKER.eat[1]); z.vx = 0; z.chargeT = 0; z.pose = 0;
  if (pad.wear <= 0) addText(pad.x, GROUND - 120, 'OUT OF BBQ!', '#ff9a8a', 13);
  if (!G.ranch.said.eat) { G.ranch.said.eat = true; addText(pad.x, GROUND - 100, 'MMM... BBQ!', '#ffd23f', 15); }
}
function bbqEat(z, dt) {   // zombies.js, before everything else: chewing
  z.eatT -= dt; z.vx = 0; z.kbx *= Math.exp(-6 * dt); z.atkAnim = Math.max(z.atkAnim, Math.sin(G.t * 9 + z.phase) > 0.6 ? 0.2 : 0);
  if (Math.random() < dt * 0.6) addText(z.x, z.y - z.h - 12, 'NOM', '#ffd8a0', 9);
  z.vy = Math.min(z.vy + GRAV * dt, 1400); z.prevY = z.y; z.y += z.vy * dt; z.x += z.kbx * dt; land(z);
  if (z.eatT <= 0) { z.eatT = 0; z.fullT = G.t + SMOKER.full; return false; }
  return true;
}

// ---- Twisters and the siren ----------------------------------------------------------------------------------------------
const twFree = z => !z.dead && !z.twist && !z.flung && !z.heldBy && !z.T.boss && !z.T.vehicle && !z.T.sea && z.mass < 8 && !(z.T.dig && z.digging);
function updateTwisters(dt) {
  const R = G.ranch, L = G.level, F = G.fort, wx = wxNow(), playing = G.state === 'playing';
  if (playing && wx.twister && !R.tw.length && (R.twCd -= dt) <= 0) {
    R.twCd = rand(TWISTER.every[0], TWISTER.every[1]);
    R.tw.push({ id: R.nextId++, x: L.worldW - rand(160, 420), goal: 0, goalT: 0, t: 0, life: TWISTER.life, k: 0, fire: 0, hitT: 0 });
    if (!R.said.twister) { R.said.twister = true; toast('TWISTER! It sucks up the horde and flings them. Press DOWN at the SIREN to call it to your walls!'); }
    banner('TWISTER!', 'Press DOWN at the siren to pull it in close!', 2.2, '#bfe8ff'); Sound.play('jet');
  }
  if (R.siren > 0) R.siren -= dt;
  if (R.sirenCd > 0) R.sirenCd -= dt;
  for (let j = R.tw.length - 1; j >= 0; j--) {
    const w = R.tw[j];
    w.t += dt; w.k = clamp(Math.min(w.t / 2, (w.life - w.t) / 2), 0, 1);
    if (w.fire > 0) w.fire -= dt;
    if (w.t >= w.life || !playing) { for (const z of G.zombies) if (z.twist && z.twist.id === w.id) twistFling(z); R.tw.splice(j, 1); continue; }
    // where to: wander about the field, or (the siren) straight for your outer wall
    const near = F.outer + (R.siren > 0 ? 34 : TWISTER.safe);
    if ((w.goalT -= dt) <= 0 || R.siren > 0) { w.goalT = rand(3, 6); w.goal = R.siren > 0 ? near : rand(near, L.worldW - 160); }
    const sp = (R.siren > 0 ? TWISTER.pull : TWISTER.speed) * (0.7 + 0.3 * Math.sin(w.t * 1.3));
    const dx = w.goal - w.x;
    w.x = clamp(w.x + Math.sign(dx) * Math.min(Math.abs(dx), sp * dt), near, L.worldW - 60);
    if (burningAt(w.x) && w.fire <= 0) { w.fire = TWISTER.fire; addText(w.x, GROUND - 200, 'FIRENADO!', '#ff7a2a', 20); G.shake = Math.max(G.shake, 6); }
    if (w.fire > 0) prairieIgnite(w.x - 20, w.x + 20, true);
    // suck them up
    for (const z of G.zombies) {
      if (Math.abs(z.x - w.x) > TWISTER.r * w.k + z.w / 2 || z.y < GROUND - 260) continue;
      if (twFree(z)) { if (z.climbW) { z.climbW = null; z.pose = 0; } if (z.towerP) releaseJam(z, true); z.twist = { id: w.id, a: rand(0, 6.28), r: rand(14, TWISTER.r * 0.8), top: GROUND - rand(TWISTER.lift[0], TWISTER.lift[1]), t: 0, hold: rand(TWISTER.hold[0], TWISTER.hold[1]) }; z.eatT = 0; }
      else if (!z.dead && !z.twist && !z.flung && !z.T.sea) z.kbx += (Math.sign(z.x - w.x) || 1) * 260 * dt / Math.max(1, z.mass * 0.3);   // too big to lift: it shoves it
    }
    // at your outer wall (the siren): it batters the wall and throws anyone on it back inside
    const wall = F.pads.filter(p => wallStanding(p) && p.side > 0).sort((a, b) => b.x - a.x)[0];
    if (wall && Math.abs(w.x - wall.x) < TWISTER.r + WALLS[wall.kind].w / 2 + 10) {
      hitWall(wall, TWISTER.wallDps * dt * w.k, null);
      if ((w.hitT -= dt) <= 0) { w.hitT = 1.2; G.shake = Math.max(G.shake, 8);
        for (const p of G.players) if (!p.dead && !p.mech && Math.abs(p.x - w.x) < TWISTER.r + 60) { p.onPlat = null; p.onGround = false; p.dropT = 0.3; p.vx = -520; p.vy = -420; hurtPlayer(p, TWISTER.hurt, -1, 1); addText(p.x, p.y - 90, 'WHOOSH!', '#bfe8ff', 14); } }
    }
  }
}
function twistHold(z, dt) {   // zombies.js: spinning up inside a twister
  const R = G.ranch, w = R && R.tw.find(q => q.id === z.twist.id);
  if (!w) { twistFling(z); return true; }
  const T = z.twist; T.t += dt; T.a += dt * 7.5;
  z.y = approach(z.y, T.top, TWISTER.rise * dt); z.prevY = z.y;
  const up = clamp((GROUND - z.y) / (GROUND - T.top), 0, 1);
  z.x = clamp(w.x + Math.cos(T.a) * T.r * (0.55 + 0.45 * up), 20, G.level.worldW - 20);
  z.facing = Math.sin(T.a) > 0 ? 1 : -1; z.vx = 0; z.vy = 0; z.kbx = 0; z.onGround = false; z.onPlat = null; z.walkT += dt * 5;
  if (w.fire > 0 && burnK(z)) { if (Math.random() < dt * 4) hurtZombie(z, TWISTER.fireDps * 0.25 * burnK(z), 0, 0, true, false); }
  if (T.t >= T.hold) twistFling(z);
  return true;
}
function twistFling(z) {   // out it goes: away from the twister, never back into your fort
  const F = G.fort;
  z.twist = null;
  if (z.dead) return;
  let vx = (Math.random() < 0.5 ? -1 : 1) * rand(200, 430);
  const vy = -rand(260, 520), tf = (-vy + Math.sqrt(vy * vy + 2 * GRAV * Math.max(0, GROUND - z.y))) / GRAV;
  if (F && z.x + vx * tf < F.outer + 70) vx = Math.abs(vx);
  z.flung = { vx, top: z.y, by: null }; z.vy = vy;
}

// ---- Flying zombies (flung by a lasso or a twister) ---------------------------------------------------------------------
function flungAI(z, dt) {   // zombies.js: in the air until it lands (then it hurts)
  const f = z.flung;
  z.vy = Math.min(z.vy + GRAV * dt, 1400); z.prevY = z.y;
  z.x = clamp(z.x + f.vx * dt, 20, G.level.worldW - 20); z.y += z.vy * dt;
  f.top = Math.min(f.top, z.y); z.onGround = false; z.onPlat = null; z.kbx = 0; z.walkT += dt * 6;
  const gy = groundAt(z.x);
  if (z.vy > 0 && z.y >= gy) { z.y = z.prevY = gy; z.vy = 0; z.onGround = true; z.flung = null; flungLand(z, gy - f.top, f); }
  return true;
}
function flungLand(z, fall, f) {
  const small = z.mass <= 1.3 && !z.T.big && !z.T.boss;
  dust(z.x, z.y, 12); Sound.play('thud', z.x);
  if (small && fall > LASSO.splat) hurtZombie(z, z.hp + 1, 0, 0, true);
  else hurtZombie(z, z.maxHp * clamp(fall / 340, 0.08, 0.6) * (z.T.big ? 0.4 : 1), 0, 0, true);
  let n = 0;   // ...and it bowls over the ones it lands on
  for (const q of G.zombies) {
    if (q === z || q.dead || q.T.fly || q.T.boss || q.twist || q.flung || !q.onGround || Math.abs(q.x - z.x) > LASSO.bowl + q.w / 2) continue;
    hurtZombie(q, LASSO.bowlDmg * (G.level.hp || 1), (Math.sign(q.x - z.x) || 1) * 240, -220, true); n++;
  }
  if (f && f.by && n >= 3) addText(z.x, z.y - 70, 'STRIKE!', '#ffd23f', 16);
}

// ---- Lassos ---------------------------------------------------------------------------------------------------------------
const canFling = z => !z.T.boss && !z.T.big && !z.T.vehicle && !z.T.sea && z.mass < LASSO.small;
const lassoable = z => !z.dead && !z.heldBy && !z.twist && !z.flung && !z.chute && !(z.T.dig && z.digging);
const handOf = p => { const s = shoulder(p); return { x: s.x + p.facing * 8, y: s.y - 6 }; };
function lassoPick(p) {
  const h = handOf(p), R = LASSO.range;
  const inReach = z => lassoable(z) && Math.hypot(z.x - h.x, (z.y - z.h * 0.5) - h.y) < R;
  if (p.aimMode === 'mouse') {
    const mx = p.remote ? p.remote.mx : mouseWX(), my = p.remote ? p.remote.my : mouseWY();
    let best = null, bd = 110;
    for (const z of G.zombies) if (inReach(z)) { const d = Math.hypot(z.x - mx, (z.y - z.h * 0.5) - my); if (d < bd) { bd = d; best = z; } }
    return best || { miss: true, x: h.x + clamp(mx - h.x, -R, R), y: my };
  }
  let best = null, bd = Infinity;
  for (const z of G.zombies) {
    if (!inReach(z)) continue;
    const dx = z.x - p.x, d = Math.abs(dx) + Math.abs(z.y - p.y) * 0.5 + (dx * p.facing < 0 ? 220 : 0) + (canFling(z) ? 0 : 160) + (playingDead(z) ? 300 : 0);
    if (d < bd) { bd = d; best = z; }
  }
  return best || { miss: true, x: h.x + p.facing * R * 0.6, y: GROUND - 30 };
}
function ranchLasso(p) {   // a player throws their lasso (C / L, the LASSO button; a Wi-Fi guest's 'lasso' press)
  if (!G.level || !G.level.lasso || !G.ranch || Net.isGuest || p.dead || p.mech || (p.lassoCd || 0) > 0 || !['playing', 'cleared'].includes(G.state)) return;
  const tgt = lassoPick(p), h = handOf(p);
  p.lassoCd = LASSO.cd; p.throwT = THROW_TIME;
  G.ranch.ropes.push({ kind: 'p', p, z: tgt.miss ? null : tgt, x0: h.x, y0: h.y, x1: h.x, y1: h.y, tx: tgt.x, ty: tgt.miss ? tgt.y : tgt.y - tgt.h * 0.5, t: 0, fly: LASSO.fly, done: 0 });
  Sound.play('toss', p.x);
}
function lassoCatch(r) {   // the loop got there
  const z = r.z;
  if (!z || !lassoable(z)) return;
  if (!canFling(z)) { z.roped = Math.max(z.roped || 0, LASSO.hold * (z.T.boss ? 0.6 : 1)); z.chargeT = z.windT = 0; addText(z.x, z.y - z.h - 16, 'ROPED!', '#ffd23f', 14); Sound.play('pin', z.x); return; }
  if (z.climbW) { z.climbW = null; z.pose = 0; }
  if (z.towerP) releaseJam(z, true);
  if (z.ceil !== undefined) z.ceil = false;
  z.eatT = 0; z.pinned = 0;
  const F = G.fort, lx = clamp(Math.max(z.x + rand(LASSO.throwX[0], LASSO.throwX[1]), (F ? F.outer : 0) + 170), 60, G.level.worldW - 70), T = LASSO.flight;
  z.flung = { vx: (lx - z.x) / T, top: z.y, by: r.p ? r.p.id + 1 : 0 };
  z.vy = (groundAt(lx) - z.y - 0.5 * GRAV * T * T) / T;
  addText(z.x, z.y - z.h - 16, 'YEE-HAW!', '#ffd23f', 15); Sound.play('swap', z.x);
}
function updateRopes(dt) {
  const R = G.ranch;
  for (let i = R.ropes.length - 1; i >= 0; i--) {
    const r = R.ropes[i];
    if (r.kind === 'p') { if (r.p.dead) { R.ropes.splice(i, 1); continue; } const h = handOf(r.p); r.x0 = h.x; r.y0 = h.y; }
    else if (r.from) { if (r.from.dead) { R.ropes.splice(i, 1); continue; } const h = ropeHand(r.from); r.x0 = h.x; r.y0 = h.y; }
    const tz = r.z || r.who;   // (a zombie the loop follows, or a player)
    if (tz && !tz.dead) { r.tx = tz.x; r.ty = tz.y - (tz.h || 60) * 0.5; }
    if (r.done > 0) { r.done -= dt; r.x1 = r.tx; r.y1 = r.ty; if (r.done <= 0) R.ropes.splice(i, 1); continue; }
    r.t += dt; const k = clamp(r.t / r.fly, 0, 1);
    r.x1 = lerp(r.x0, r.tx, k); r.y1 = lerp(r.y0, r.ty, k) - Math.sin(k * Math.PI) * 40;
    if (k >= 1) { if (r.kind === 'p') lassoCatch(r); else cowboyYank(r); r.done = r.z || r.who ? LASSO.show : 0.05; }
  }
}
// The Zombie Cowboys (and the Rodeo King): twirl, throw, YANK a player off a wall or a tower. (Cowboys: pose 1 twirling, pose 2
// throwing. The Rodeo King: pose 3 twirling while the bull walks; poses 1 and 2 are the bull's wind-up and charge, sheepCharge.)
const ropeHand = z => (z.T.body === 'rodeo' && typeof rodeoRiderHand === 'function' ? rodeoRiderHand(z) : typeof cowboyHand === 'function' ? cowboyHand(z) : { x: z.x + z.facing * z.w * 0.4, y: z.y - z.h * 0.92 });
function cowboyAI(z, dt) {   // zombies.js: true = it's busy (twirling: standing still)
  if (!G.fort || !G.ranch || z.flung || z.twist || z.eatT > 0) return false;
  if (z.lassoCd === undefined) z.lassoCd = rand(COWBOY.first[0], COWBOY.first[1]);
  const boss = z.T.body === 'rodeo';
  if (z.twirlT > 0) {
    z.twirlT -= dt; z.pose = boss ? 3 : 1;
    if (boss) { z.chargeCd = Math.max(z.chargeCd || 0, 0.6); z.windT = 0; }   // (no charging while the King twirls his lasso)
    const p = z.lassoP;
    if (z.twirlT <= 0) {
      z.lassoCd = rand(COWBOY.cd[0], COWBOY.cd[1]) * (boss ? 0.6 : 1); z.pose = boss ? 0 : 2; z.throwT = 0.4;
      if (p && !p.dead) { const h = ropeHand(z); G.ranch.ropes.push({ kind: 'z', from: z, who: p, x0: h.x, y0: h.y, x1: h.x, y1: h.y, tx: p.x, ty: p.y - 30, t: 0, fly: COWBOY.fly, done: 0 }); Sound.play('toss', z.x); }
    }
    return !boss;
  }
  if (z.throwT > 0 && (z.throwT -= dt) <= 0 && !boss) z.pose = 0;
  if ((z.lassoCd -= dt) > 0 || !z.onGround || z.chargeT > 0 || z.sticky > 0 || z.sand > 0) return false;
  const p = G.players.find(q => !q.dead && !q.mech && q.onPlat && Math.abs(q.x - z.x) < COWBOY.range && q.x < z.x);
  if (!p) { z.lassoCd = 0.5; return false; }
  z.lassoP = p; z.twirlT = COWBOY.twirl; z.vx = 0;
  if (!G.ranch.said.cowboy) { G.ranch.said.cowboy = true; addText(z.x, z.y - z.h - 20, 'YEEHAW!', '#ffb060', 14); }
  return !boss;
}
function cowboyYank(r) {   // the loop got the player: off the wall (or tower) they come, inside your fort
  const p = r.who;
  if (!p || p.dead || p.mech || !p.onPlat) return;
  p.onPlat = null; p.onGround = false; p.dropT = 0.35; p.vy = -160; p.vx = 160 * (r.from && r.from.x > p.x ? 1 : -1);
  hurtPlayer(p, COWBOY.hurt, r.from && r.from.x > p.x ? 1 : -1, 0.4);
  addText(p.x, p.y - 90, 'YANKED!', '#ff9a4a', 14); Sound.play('thud', p.x);
}

// ---- Armadillos ------------------------------------------------------------------------------------------------------------
function armadilloRoll(z) { if (!z.rollT) { z.rollT = rand(ROLLUP.t[0], ROLLUP.t[1]); z.pose = 4; addText(z.x, z.y - 40, 'ROLLED UP!', '#d8c8a8', 11); } }   // hurtZombie
function armadilloAI(z, dt) {   // zombies.js: rolled up, it rolls fast at your wall; bullets ping off
  if (!(z.rollT > 0)) return 1;
  z.rollT -= dt; z.pose = 4; z.walkT += dt * 3;
  if (z.rollT <= 0) { z.rollT = 0; z.pose = 0; z.rollCd = G.t + 4; }
  return ROLLUP.fast;
}
const rolledUp = z => z.T.roll && z.pose === 4 && !z.dead;

// ---- Herds of longhorns ------------------------------------------------------------------------------------------------------
function herdSpawn(z) {   // spawnZombie: a longhorn brings its herd (the others are taken from tonight's queue: the count stays right)
  if (!G.fort || !G.queue || G.herding) return;
  G.herding = true;
  let n = randi(z.T.herd[0], z.T.herd[1]);
  for (let i = G.queue.length - 1; i >= 0 && n > 0; i--) {
    if (G.queue[i] !== z.type) continue;
    G.queue.splice(i, 1); n--;
    const q = spawnZombie(z.type);
    if (q) { q.x = clamp(z.x + rand(30, 150), 40, G.level.worldW - 40); q.y = q.prevY = groundAt(q.x); }
  }
  G.herding = false;
  if (z.T.leapAll) { wolfPackSpawn(z); return; }   // a wolf pack: the leader howls (v0.40, js/kings.js)
  if (z.T.body === 'longhorn' && (!G.ranch || !G.ranch.said.herd)) { if (G.ranch) G.ranch.said.herd = true; banner('STAMPEDE!', 'A herd of zombie longhorns!', 1.8, '#ffb060'); }
}

// ---- The Rodeo King's bull falls: the King himself gets up and fights on -------------------------------------------------
function rodeoFall(z) {
  const k = spawnZombie('kingrider');
  k.x = clamp(z.x - z.facing * 20, 30, G.level.worldW - 30); k.y = k.prevY = z.y - z.h * 0.6; k.vy = -520; k.kbx = -z.facing * 160; k.onGround = false;
  G.boss = k; G.shake = Math.max(G.shake, 14);
  banner('THE RODEO KING FIGHTS ON!', "His bull is down... and he's MAD!", 2.2, '#ff5a5a');
}

// ---- Every frame (host), and the siren ---------------------------------------------------------------------------------------
function updateRanch(dt) {
  if (!ranchOn() || Net.isGuest) return;
  const R = G.ranch, L = G.level, wx = wxNow();
  const kind = texasWeather().kind;
  if (R.wx !== kind) { R.wx = kind; R.wxAt = G.t; }
  for (const p of G.players) if (p.lassoCd > 0) p.lassoCd = Math.max(0, p.lassoCd - dt);
  updatePrairie(dt);
  updateTwisters(dt);
  updateRopes(dt);
  if (G.state === 'playing') {
    for (const p of G.players) {   // DOWN pressed (not held) at the siren
      const d = !p.dead && held(p, 'down');
      if (d && !p.sirenDown && p.onGround && !p.onPlat && !p.mech && Math.abs(p.x - L.siren) < SIREN.reach) sirenPull(p);
      p.sirenDown = d;
    }
    if (wx.lightning && (R.boltCd -= dt) <= 0) {   // dry lightning on the boss night: it lights the grass somewhere out there
      R.boltCd = rand(PRAIRIE.lightning[0], PRAIRIE.lightning[1]);
      const x = rand(R.x0 + 200, L.worldW - 120);
      R.bolt = { x, t: 0.5 }; G.shake = Math.max(G.shake, 5); Sound.play('shock', x);
      prairieIgnite(x - 24, x + 24, true);
    }
  }
  if (R.bolt && (R.bolt.t -= dt) <= 0) R.bolt = null;
}
function sirenPull(p) {
  const R = G.ranch, L = G.level;
  if (!wxNow().twister) { addText(L.siren, GROUND - 190, 'NO STORM TONIGHT', '#c8c8d8', 12); Sound.play('nope', p.x); return; }
  if (R.sirenCd > 0) { addText(L.siren, GROUND - 190, `SIREN READY IN ${Math.ceil(R.sirenCd)}`, '#c8c8d8', 12); Sound.play('nope', p.x); return; }
  if (!R.tw.length) { addText(L.siren, GROUND - 190, 'NO TWISTER OUT THERE!', '#c8c8d8', 12); Sound.play('nope', p.x); return; }
  R.siren = SIREN.time; R.sirenCd = SIREN.cool;
  addText(L.siren, GROUND - 200, 'WOOOOOO!', '#ff5a5a', 18); banner('TORNADO SIREN!', 'The twister is coming for your walls!', 1.8, '#ff5a5a');
  Sound.play('whistle', L.siren); G.shake = Math.max(G.shake, 4);
}

// ---- Wi-Fi -------------------------------------------------------------------------------------------------------------------
const rnd1 = v => Math.round(v * 10) / 10;
function ranchSnap() {
  const R = G.ranch;
  if (!R) return 0;
  let pf = '';   // the grass: one letter a cell (a-j = fuel 0..1, A-J = burning with that much fuel)
  for (let i = 0; i < R.n; i++) { const f = Math.round(clamp(R.fuel[i], 0, 1) * 9); pf += String.fromCharCode((R.burn[i] > 0 ? 65 : 97) + f); }
  return { pf, tw: R.tw.map(w => [Math.round(w.x), rnd1(w.k), w.fire > 0 ? 1 : 0, Math.round(w.t * 10)]), si: [rnd1(Math.max(0, R.siren)), rnd1(Math.max(0, R.sirenCd))],
    sm: G.fort ? G.fort.pads.map((p, i) => (p.kind === 'bbq' ? [i, rnd1(p.smoke || 0)] : null)).filter(Boolean) : [],
    ro: R.ropes.slice(0, 8).map(r => [Math.round(r.x0), Math.round(r.y0), Math.round(r.x1), Math.round(r.y1), r.done > 0 ? 1 : rnd1(clamp(r.t / r.fly, 0, 1))]),
    bo: R.bolt ? [Math.round(R.bolt.x), rnd1(R.bolt.t)] : 0 };
}
function applyRanchSnap(s) {   // a guest: every number checked
  if (!G.level || !G.level.prairie) { G.ranch = null; return; }
  if (!G.ranch) ranchSetup();
  const R = G.ranch, kind = texasWeather().kind;
  if (R.wx !== kind) { R.wx = kind; R.wxAt = G.t; }
  if (!s || typeof s !== 'object') return;
  const n = (v, lo, hi) => { const x = +v; return Number.isFinite(x) ? clamp(x, lo, hi) : lo; };
  if (typeof s.pf === 'string') for (let i = 0; i < R.n; i++) {
    const ch = s.pf.charCodeAt(i), burning = ch >= 65 && ch <= 74, f = burning ? ch - 65 : ch >= 97 && ch <= 106 ? ch - 97 : 9;
    R.fuel[i] = f / 9; R.burn[i] = burning ? 1 : 0;
  }
  R.tw = (Array.isArray(s.tw) ? s.tw.slice(0, 3) : []).filter(Array.isArray).map((a, j) => ({ id: j, x: n(a[0], 0, G.level.worldW), k: n(a[1], 0, 1), fire: a[2] ? 1 : 0, t: n(a[3], 0, 999) / 10 }));
  if (Array.isArray(s.si)) { R.siren = n(s.si[0], 0, SIREN.time); R.sirenCd = n(s.si[1], 0, SIREN.cool); }
  if (G.fort && Array.isArray(s.sm)) for (const a of s.sm.slice(0, 16)) { const p = Array.isArray(a) && G.fort.pads[n(a[0], 0, 63) | 0]; if (p && p.kind === 'bbq') p.smoke = n(a[1], 0, 1); }
  R.ropes = (Array.isArray(s.ro) ? s.ro.slice(0, 8) : []).filter(Array.isArray).map(a => ({ x0: n(a[0], -200, 6000), y0: n(a[1], -1200, 1200), x1: n(a[2], -200, 6000), y1: n(a[3], -1200, 1200), k: n(a[4], 0, 1) }));
  R.bolt = Array.isArray(s.bo) ? { x: n(s.bo[0], 0, G.level.worldW), t: n(s.bo[1], 0, 1) } : null;
}

// ---- Drawing (the pictures are in js/fortart.js: drawPrairie, drawBBQSmoker (with the traps), drawTwister, drawTornadoSiren, drawLasso) ----
function drawRanchBack(c) {   // before the zombies: the grass behind them, the siren
  const R = G.ranch, L = G.level;
  if (!R || !L.prairie) return;
  const w = texasWeather(), n = G.night || 0;
  if (typeof drawPrairie === 'function') drawPrairie(c, R.x0, PRAIRIE.cell, R.fuel, R.burn, G.t, n, w.wind, 'back');
  if (typeof drawTornadoSiren === 'function' && L.siren) drawTornadoSiren(c, L.siren, R.siren > 0, G.t, n);
}
function drawRanchFront(c) {   // after the zombies: the grass in front of their feet, the flames, twisters, ropes, lightning
  const R = G.ranch, L = G.level;
  if (!R || !L.prairie) return;
  const w = texasWeather(), n = G.night || 0;
  if (typeof drawPrairie === 'function') drawPrairie(c, R.x0, PRAIRIE.cell, R.fuel, R.burn, G.t, n, w.wind, 'front');
  if (typeof drawTwister === 'function') for (const t of R.tw) drawTwister(c, t.x, 520, t.k, G.t + t.id * 3.1, n, t.fire > 0);
  if (typeof drawLasso === 'function') for (const r of R.ropes) drawLasso(c, r.x0, r.y0, r.x1, r.y1, r.k !== undefined ? r.k : r.done > 0 ? 1 : clamp(r.t / r.fly, 0, 1), G.t);
  if (R.bolt) {   // dry lightning (a jagged line from the sky)
    const x = R.bolt.x, a = clamp(R.bolt.t / 0.5, 0, 1);
    c.save(); c.globalAlpha = a; c.strokeStyle = '#fff6c8'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 40, VY0 - 20);
    for (let k = 1; k <= 8; k++) c.lineTo(x + Math.sin(k * 12.9 + x) * 26 * (1 - k / 9), lerp(VY0 - 20, GROUND, k / 8));
    c.stroke(); c.restore();
  }
}
function drawRanchHints(c) {   // after the dark: the fire's glow, and the siren's DOWN hint when a twister is out
  const R = G.ranch, L = G.level;
  if (!R) return;
  if (typeof drawPrairie === 'function' && (G.night || 0) > 0.05) drawPrairie(c, R.x0, PRAIRIE.cell, R.fuel, R.burn, G.t, G.night || 0, texasWeather().wind, 'light');   // (the flames glow in the dark)
  if (!L.siren || G.state !== 'playing' || !R.tw.length || R.siren > 0 || R.sirenCd > 0) return;
  text(c, 'DOWN: SIREN!', L.siren, GROUND - 205 + Math.sin(G.t * 6) * 3, { size: 10, color: Math.sin(G.t * 8) > 0 ? '#ff7a59' : '#ffd23f', stroke: 'rgba(0,0,0,.75)', lw: 3 });
}
function drawRanchMeter(c, x, y) {   // the HUD at night: the weather, the twister and the siren, your lasso
  const R = G.ranch, w = 128;
  if (!R) return;
  const W = wxNow(), me = G.players.find(p => !Net.isGuest ? p.id === 0 : p.id === Net.id) || G.players[0];
  fillRR(c, x - 3, y - 3, w + 6, 16, 7, 'rgba(10,6,24,.7)');
  const tw = R.tw.length > 0, cd = me ? clamp((me.lassoCd || 0) / LASSO.cd, 0, 1) : 0;
  fillRR(c, x, y, Math.max(10, w * (1 - cd)), 10, 5, tw ? (Math.sin(G.t * 10) > 0 ? '#bfe8ff' : '#5ab8ff') : cd > 0 ? '#6a6a80' : '#c8a060');
  const msg = tw ? (R.siren > 0 ? 'TWISTER COMING IN!' : 'TWISTER! DOWN AT THE SIREN') : burningAt(R.x0 + 200) || R.burn.some(b => b > 0) ? 'PRAIRIE FIRE!' : `${W.name}  ·  LASSO ${cd > 0 ? '...' : 'READY'}`;
  text(c, msg, x + w / 2, y + 5.5, { size: 6.5, stroke: 'rgba(0,0,0,.7)', lw: 2.5 });
}
