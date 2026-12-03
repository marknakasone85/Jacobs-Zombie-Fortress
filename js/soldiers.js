'use strict';
// v0.26 HIRED SOLDIERS (the owner: "ok do them all": troops, like in games such as Kingshot). In the day, a standing wall
// offers soldiers (up to SOLDIER.per a wall). They stand on top of the wall all night and shoot the zombies in reach (weak
// next to a tower gun: they help, they don't win it for you). Zombies that get up on the wall bite them, blasts on the wall
// hurt them, and when the wall breaks they jump down and run back inside (gone for good).
// v0.41 (the owner: "buy soldiers and then also buy them upgraded guns... obviously it costs money"; picked "pick a soldier
// type" and "stay all fort"): four KINDS (SOLDIER_KINDS: Rifleman, Machine Gunner, Flamethrower Soldier, Rocket Soldier),
// and they STAY for the whole fort: healed every morning, saved with the fort (saveFort: pad item 4 = [[kind, owner]...]),
// paid back to whoever hired them when you take their wall down in the day, hold the fort or leave it for another one.
// A soldier knocked out (SOLDIER DOWN!) or sent running by his wall breaking is gone, coins and all.
// AMMO (v0.41): a fort of soldiers that never ran out held the whole Farmhouse Fort while the player stood behind the keep
// doing nothing (the owner's v0.10 complaint about AUTO-FIRE), so like the tower guns' battery: a full load at the start of
// a night lasts about AMMO.secs of firing (K.shots), every new wave tops it up (AMMO.wave), and a player standing at their
// wall (within AMMO.reach, on top of it or on the ground) hands them more (AMMO.supply a second). Out = 'OUT OF AMMO!'.
// pad.troops = [{ kind, hp, ammo, cd, aim, face, flashT, hurtT, v, owner }]. Host only (guests get them from the snapshot: troopSnap).
// Pictures: drawSoldier (js/specials.js, o.kind).
const SOLDIER = { per: 2, shX: 2.2, shY: 31.1, kick: 0.15, bite: 26 };   // shX/shY = the shoulder the gun turns on (drawSoldier)
const AMMO = { wave: 0.35, supply: 0.4, reach: 70 };
// gun = the bullets they fire (like a weapon: kind, dmg, pierce, knock, speed, spread; life from range). cd = seconds a shot.
const SOLDIER_KINDS = Object.assign(Object.create(null), {
  rifle: { name: 'Rifleman', price: 30, hp: 60, shots: 35, cd: [0.6, 0.85], range: 520, sfx: 'rifle', sfxK: 0.35,
    gun: { id: 'soldier', name: 'Rifle', kind: 'bullet', dmg: 16, pierce: 1, knock: 40, speed: 1500, spread: 0.05 },
    desc: 'A rifle: steady shots at the zombies in reach.' },
  mg: { name: 'Machine Gunner', price: 70, hp: 70, shots: 160, cd: [0.13, 0.17], range: 560, sfx: 'mini', sfxK: 0.15,
    gun: { id: 'soldiermg', name: 'Machine gun', kind: 'bullet', dmg: 7, pierce: 2, knock: 20, speed: 1600, spread: 0.08 },
    desc: 'A belt-fed machine gun: a hail of bullets through the crowd.' },
  flame: { name: 'Flamethrower Soldier', price: 80, hp: 80, shots: 450, cd: [0.05, 0.06], range: 300, burn: true,
    gun: { id: 'soldierflame', name: 'Flamethrower', kind: 'flame', dmg: 5, pierce: 3, knock: 8, speed: 760, life: 0.55, drag: 1.3, rise: 35, spread: 0.12 },
    desc: 'FIRE! Burns the crowd at the foot of the wall (mummies extra, fireproof ones not at all). Short reach.' },
  rocket: { name: 'Rocket Soldier', price: 110, hp: 60, shots: 9, cd: [2.4, 3], range: 760, min: 90, sfx: 'rocket', sfxK: 1,
    gun: { id: 'soldierrocket', name: 'Rocket launcher', kind: 'rocket', dmg: 110, blast: 110, radius: 85, knock: 320, speed: 700, life: 0.95, spread: 0.03, pierce: 1 },
    desc: 'Rockets that BLOW UP in the crowd: the best against big and armored zombies. Slow to reload.' },
});
const SOLDIER_KIND_NAMES = Object.keys(SOLDIER_KINDS);   // (Wi-Fi sends the index)
for (const K of Object.values(SOLDIER_KINDS)) if (!K.gun.life) K.gun.life = K.range / K.gun.speed;
const kindOfTroop = s => SOLDIER_KINDS[s && s.kind] || SOLDIER_KINDS.rifle;
const SOLDIER_ICON = k => k === 'rifle' ? 'soldier' : 'soldier' + k;
const troopX = (p, k) => p.x + (k ? 1 : -1) * (WALLS[p.kind] ? Math.max(7, WALLS[p.kind].w / 2 - 9) : 9);   // two spots on top of a wall (closer together on a narrow wooden one)
const MUZ = [0, 0];
const newTroop = (kind, owner) => ({ kind, hp: SOLDIER_KINDS[kind].hp, ammo: 1, cd: rand(0.2, 0.6), aim: 0, face: 1, flashT: 0, kick: 0, hurtT: 0, v: randi(0, 3), owner });
function hireOptions(p) {   // buildOptions: one card for each kind of soldier
  if (G.state !== 'day' || p.type !== 'wall' || !wallStanding(p) || p.fixed || (p.troops || []).length >= SOLDIER.per) return [];
  const n = (p.troops || []).length;
  return SOLDIER_KIND_NAMES.map(k => {
    const K = SOLDIER_KINDS[k], icon = SOLDIER_ICON(k);
    if (!FORT_ICON_URL[icon]) makeSoldierIcon(k);
    return { act: 'hire', kind: k, name: (n ? 'One more: ' : 'Post a ') + K.name, price: K.price, icon,
      desc: `${K.desc} He stays EVERY night (coins back when you hold the fort). Needs AMMO: stand at his wall. ${SOLDIER.per} a wall.` };
  });
}
function makeSoldierIcon(kind) {   // the build card's picture (240x96, like the others): two soldiers on a wall top
  if (typeof drawSoldier !== 'function') return;
  const cv = document.createElement('canvas'); cv.width = 240; cv.height = 96;
  const c = cv.getContext('2d'); c.translate(120, 92); c.scale(1.35, 1.35);
  c.fillStyle = '#6b6f78'; c.fillRect(-40, 0, 80, 6); c.fillStyle = '#8a8f99'; c.fillRect(-40, 0, 80, 2);
  drawSoldier(c, -14, 0, { kind, facing: 1, aim: -0.12, firing: kind !== 'rocket', recoil: 1, hurt: 0, hpK: 1, v: 0, t: 0, walkT: 0 });
  drawSoldier(c, 14, 0, { kind, facing: 1, aim: 0.25, firing: false, recoil: 0, hurt: 0, hpK: 1, v: 1, t: 0.4, walkT: 0 });
  const icon = SOLDIER_ICON(kind);
  FORT_ICON[icon] = cv; FORT_ICON_URL[icon] = cv.toDataURL();
}
function hireSoldier(p, prof, owner, kind) {   // fortAct (host), in the day
  const K = SOLDIER_KINDS[kind] || SOLDIER_KINDS.rifle;
  prof.coins -= K.price;
  (p.troops || (p.troops = [])).push(newTroop(SOLDIER_KINDS[kind] ? kind : 'rifle', owner));
  addText(p.x, GROUND - WALLS[p.kind].h - 40, K.name.toUpperCase() + ' POSTED!', '#9fe870', 14);
  Sound.play('buy'); Sound.play('click', p.x);
}
// Whoever hired them gets their coins back (the wall taken down in the day, the fort held, or left for another fort).
function dismissSoldiers(p, refundThem) {
  let back = 0;
  if (refundThem) for (const s of p.troops || []) if (s.owner && profOfOwner(s.owner)) { const n = kindOfTroop(s).price; refund(s.owner, n); back += n; }
  p.troops = [];
  return back;
}
function soldiersRetreat(p) {   // the wall broke under them: they jump down and run back inside (gone for good)
  if (!(p.troops && p.troops.length)) return;
  addText(p.x, GROUND - 80, 'RETREAT!', '#ffd23f', 13);
  for (let k = 0; k < p.troops.length; k++) dust(troopX(p, k), GROUND, 4);
  p.troops = [];
}
function healSoldiers() {   // startDay: a night's rest, and a full load of ammo
  if (G.fort) for (const p of G.fort.pads) for (const s of p.troops || []) { s.hp = kindOfTroop(s).hp; s.hurtT = 0; s.ammo = 1; s.out = false; }
}
function soldiersWave() {   // nextWave: a top-up between waves
  if (G.fort) for (const p of G.fort.pads) for (const s of p.troops || []) { s.ammo = Math.min(1, (s.ammo || 0) + AMMO.wave); s.out = false; }
}
function hurtSoldier(p, s, dmg) {
  s.hp -= dmg; s.hurtT = 0.2;
  sparks(troopX(p, p.troops.indexOf(s)), GROUND - WALLS[p.kind].h - 30, 4, -Math.PI / 2, 1.4, '#ff6a5a', 200);
  if (s.hp <= 0) {
    p.troops.splice(p.troops.indexOf(s), 1);
    addText(p.x, GROUND - WALLS[p.kind].h - 60, 'SOLDIER DOWN!', '#ff7a59', 13);
    Sound.play('hurt', p.x);
  }
}
function updateSoldiers(dt) {   // host, every frame of a night
  if (!G.fort || G.state !== 'playing') return;
  for (const p of G.fort.pads) {
    if (!(p.troops && p.troops.length)) continue;
    if (!wallStanding(p)) { soldiersRetreat(p); continue; }
    const top = GROUND - WALLS[p.kind].h;
    const supply = G.players.some(q => !q.dead && Math.abs(q.x - p.x) < AMMO.reach);   // a player at their wall hands them ammo
    for (let k = p.troops.length - 1; k >= 0; k--) {
      const s = p.troops[k], sx = troopX(p, k), K = kindOfTroop(s);
      if (supply && s.ammo < 1) { s.ammo = Math.min(1, s.ammo + AMMO.supply * dt); if (s.out && s.ammo > 0.15) { s.out = false; addText(sx, top - 70, '+AMMO', '#ffe14a', 11); } }
      s.flashT = Math.max(0, s.flashT - dt); s.kick = Math.max(0, (s.kick || 0) - dt / (K.gun.kind === 'rocket' ? SOLDIER.kick * 3 : SOLDIER.kick)); s.hurtT = Math.max(0, s.hurtT - dt); s.bite = (s.bite || 0) - dt;
      // Zombies up on the wall with them bite.
      if (s.bite <= 0) for (const z of G.zombies) if (!z.dead && Math.abs(z.x - sx) < SOLDIER.bite && Math.abs(z.y - top) < 24 && !z.T.fly) { s.bite = z.atkRate || 1; z.atkAnim = 0.35; hurtSoldier(p, s, z.dmg); break; }
      if (!p.troops.includes(s)) continue;
      // The nearest zombie in reach (either way), not one underground or way up in the sky. (The flamethrower doesn't bother
      // with fireproof ones; the rocket soldier doesn't fire at one right under his feet.)
      let best = null, bd = K.range;
      for (const z of G.zombies) {
        if (z.dead || z.y < top - 260 || (K.burn && !burnK(z))) continue;
        const d = Math.hypot(z.x - sx, (z.y - z.h * 0.5) - (top - SOLDIER.shY));
        if (d < bd && Math.abs(z.x - sx) > (K.min || 12) && clearShot(sx, top - SOLDIER.shY, z) && !(G.level.cave && !caveSees(z)) && !playingDead(z)) { bd = d; best = z; }   // (one they can hit: not behind the edge of Mountain Peak, v0.29)
      }
      if (!best) continue;
      if (!(s.ammo > 0)) { if (!s.out) { s.out = true; addText(sx, top - 70, 'OUT OF AMMO!', '#ffd23f', 12); } continue; }
      s.face = best.x >= sx ? 1 : -1;
      const px = sx + s.face * SOLDIER.shX, py = top - SOLDIER.shY, ty = best.y - best.h * 0.5, a = Math.atan2(ty - py, best.x - px);   // from the shoulder
      s.aim = s.face > 0 ? a : Math.atan2(Math.sin(Math.PI - a), Math.cos(Math.PI - a));   // (in the facing-right frame, for drawSoldier)
      if ((s.cd -= dt) > 0) continue;
      s.cd = rand(K.cd[0], K.cd[1]); s.flashT = K.burn ? 0 : 0.06; s.kick = K.burn ? 0.3 : 1; s.ammo = Math.max(0, s.ammo - 1 / K.shots);
      soldierMuzzle(sx, top, { kind: s.kind, facing: s.face, aim: s.aim, firing: true, recoil: 1 }, MUZ);   // out of the drawn barrel (js/specials.js)
      const W = K.gun, mx = MUZ[0], my = MUZ[1], aa = Math.atan2(ty - my, best.x - mx) + rand(-W.spread, W.spread), sp = W.speed * (K.burn ? rand(0.85, 1.1) : 1), life = W.life * (K.burn ? rand(0.8, 1.15) : 1);
      G.bullets.push({ x: mx, y: my, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, life, max: life, dist: 0, hide: 0, dmg: W.dmg, pierce: W.pierce, hit: new Set(), kind: W.kind, knock: W.knock, wp: W, owner: null });
      if (W.kind === 'rocket') smoke(mx - Math.cos(aa) * 30, my - Math.sin(aa) * 30, 4, 9, '#9a96a0');   // the backblast
      if (K.sfx && Math.random() < K.sfxK) Sound.play(K.sfx, sx);
    }
  }
}
// Blasts on a wall (fortBlast: shells, bombs, rocks...) hurt the soldiers on it.
function blastSoldiers(x, r, dmg) {
  if (!G.fort) return;
  for (const p of G.fort.pads) if (p.troops && p.troops.length && Math.abs(p.x - x) < r + 20) for (const s of p.troops.slice()) hurtSoldier(p, s, dmg * 0.4);
}
// ---- Saving (v0.41): pad item 4 = [[kind, owner], ...]; loadFort puts them back on a standing wall at full health.
const troopSave = p => (p.troops || []).map(s => [s.kind, s.owner || '']);
function troopLoad(p, a) {
  if (p.type !== 'wall' || !p.kind || p.fixed || !Array.isArray(a)) return [];
  return a.filter(v => Array.isArray(v) && SOLDIER_KINDS[v[0]] && typeof v[1] === 'string' && OWNER_RE.test(v[1])).slice(0, SOLDIER.per).map(v => newTroop(v[0], v[1]));   // (full health and ammo)
}
// Wi-Fi: pad item 14 = [[hp share, aim, face, firing, hurt, look, kind, ammo share], ...].
const troopSnap = p => (p.troops || []).map(s => [Math.round(clamp(s.hp / kindOfTroop(s).hp, 0, 1) * 100) / 100, Math.round(s.aim * 100) / 100, s.face, s.flashT > 0 || (s.kind === 'flame' && s.kick > 0) ? 1 : 0, s.hurtT > 0 ? 1 : 0, s.v, Math.max(0, SOLDIER_KIND_NAMES.indexOf(s.kind)), Math.round(clamp(s.ammo === undefined ? 1 : s.ammo, 0, 1) * 100) / 100]);
function applyTroopSnap(p, a) {
  p.troops = (Array.isArray(a) ? a.slice(0, SOLDIER.per) : []).filter(Array.isArray).map(v => {
    const kind = SOLDIER_KIND_NAMES[clamp(Math.floor(+v[6]) || 0, 0, SOLDIER_KIND_NAMES.length - 1)];
    return { kind, hp: clamp(+v[0] || 0, 0, 1) * SOLDIER_KINDS[kind].hp, aim: clamp(+v[1] || 0, -3.2, 3.2), face: v[2] === -1 ? -1 : 1, flashT: v[3] === 1 ? 0.06 : 0, kick: v[3] === 1 ? 1 : 0, hurtT: v[4] === 1 ? 0.2 : 0, v: clamp(Math.floor(+v[5]) || 0, 0, 3), ammo: v[7] === undefined ? 1 : clamp(+v[7] || 0, 0, 1) };
  });
}
function drawSoldiers(c) {   // drawFortFront: on top of their walls
  if (!G.fort || typeof drawSoldier !== 'function') return;
  for (const p of G.fort.pads) {
    if (!(p.troops && p.troops.length) || !wallStanding(p) || p.x < G.camX - 80 || p.x > G.camX + VW + 80) continue;
    const top = GROUND - WALLS[p.kind].h;
    p.troops.forEach((s, k) => {
      const hpMax = kindOfTroop(s).hp;
      drawSoldier(c, troopX(p, k), top, { kind: s.kind, facing: s.face || 1, aim: s.aim || 0, firing: s.flashT > 0, recoil: s.kick || 0, hurt: s.hurtT, hpK: s.hp / hpMax, v: s.v || 0, t: G.t, walkT: 0 });
      if (G.state === 'playing') {
        const x = troopX(p, k) - 10, am = clamp(s.ammo === undefined ? 1 : s.ammo, 0, 1);
        if (s.hp < hpMax) { fillRR(c, x, top - 64, 20, 4, 2, 'rgba(0,0,0,.6)'); fillRR(c, x, top - 64, 20 * clamp(s.hp / hpMax, 0, 1), 4, 2, '#7CFC4A'); }
        if (am < 1) { fillRR(c, x, top - 58, 20, 3, 1.5, 'rgba(0,0,0,.6)'); if (am > 0) fillRR(c, x, top - 58, 20 * am, 3, 1.5, am < 0.25 ? '#ff7a3a' : '#ffd23f'); }   // the ammo (v0.41)
        if (am <= 0 && Math.sin(G.t * 6) > 0) text(c, 'NO AMMO', troopX(p, k), top - 68, { size: 8, color: '#ffd23f', stroke: 'rgba(0,0,0,.75)', lw: 3 });
      }
    });
  }
}
