'use strict';
// v0.26 HIRED SOLDIERS (the owner: "ok do them all": troops, like in games such as Kingshot). In the day, a standing wall
// offers "Post a soldier for tonight" (SOLDIER.price, up to SOLDIER.per a wall). They stand on top of the wall all night
// and shoot the zombies in reach with their rifles (weak and slow next to a tower gun: they help, they don't win it for
// you). Zombies that get up on the wall bite them, blasts on the wall hurt them, and when the wall breaks they jump down
// and run back inside (gone for the night). At dawn they all go home: hire them again for the next night. The coins aren't
// added to pad.paid; if you take the wall down in the day, whoever paid for its soldiers gets their coins back.
// pad.troops = [{ hp, cd, aim, face, flashT, hurtT, v, owner }]. Host only (guests get them from the snapshot: troopSnap).
// Pictures: drawSoldier (js/specials.js).
const SOLDIER = { price: 30, per: 2, hp: 60, cd: [0.6, 0.85], dmg: 16, range: 520, speed: 1500, spread: 0.05, shX: 2.2, shY: 31.1, kick: 0.15, bite: 26 };   // shX/shY = the shoulder the rifle turns on (drawSoldier)
const SOLDIER_GUN = { id: 'soldier', name: 'Rifle', kind: 'bullet', dmg: SOLDIER.dmg, pierce: 1, knock: 40, speed: SOLDIER.speed, life: SOLDIER.range / SOLDIER.speed, spread: SOLDIER.spread };
const troopX = (p, k) => p.x + (k ? 1 : -1) * (WALLS[p.kind] ? Math.max(7, WALLS[p.kind].w / 2 - 9) : 9);   // two spots on top of a wall (closer together on a narrow wooden one)
const MUZ = [0, 0];
function hireOption(p) {
  if (G.state !== 'day' || p.type !== 'wall' || !wallStanding(p) || p.fixed || (p.troops || []).length >= SOLDIER.per) return null;
  const n = (p.troops || []).length;
  if (!FORT_ICON_URL.soldier) makeSoldierIcon();
  return { act: 'hire', kind: '', name: n ? 'One more soldier' : 'Post a soldier', price: SOLDIER.price, icon: 'soldier',
    desc: `A soldier stands on this wall TONIGHT and shoots the zombies in reach. They can get hurt, and if the wall breaks they run back inside. Up to ${SOLDIER.per} a wall, just for one night.` };
}
function makeSoldierIcon() {   // the build card's picture (240x96, like the others): two soldiers on a wall top
  if (typeof drawSoldier !== 'function') return;
  const cv = document.createElement('canvas'); cv.width = 240; cv.height = 96;
  const c = cv.getContext('2d'); c.translate(120, 92); c.scale(1.35, 1.35);
  c.fillStyle = '#6b6f78'; c.fillRect(-40, 0, 80, 6); c.fillStyle = '#8a8f99'; c.fillRect(-40, 0, 80, 2);
  drawSoldier(c, -14, 0, { facing: 1, aim: -0.12, firing: true, recoil: 1, hurt: 0, hpK: 1, v: 0, t: 0, walkT: 0 });
  drawSoldier(c, 14, 0, { facing: 1, aim: 0.25, firing: false, recoil: 0, hurt: 0, hpK: 1, v: 1, t: 0.4, walkT: 0 });
  FORT_ICON.soldier = cv; FORT_ICON_URL.soldier = cv.toDataURL();
}
function hireSoldier(p, prof, owner) {   // fortAct (host), in the day
  prof.coins -= SOLDIER.price;
  (p.troops || (p.troops = [])).push({ hp: SOLDIER.hp, cd: rand(0.2, 0.6), aim: 0, face: 1, flashT: 0, kick: 0, hurtT: 0, v: randi(0, 3), owner });
  addText(p.x, GROUND - WALLS[p.kind].h - 40, 'SOLDIER POSTED!', '#9fe870', 14);
  Sound.play('buy'); Sound.play('click', p.x);
}
function dismissSoldiers(p, refundThem) {   // the wall was taken down in the day: they go, and whoever paid gets it back
  if (refundThem) for (const s of p.troops || []) if (s.owner) refund(s.owner, SOLDIER.price);
  p.troops = [];
}
function soldiersRetreat(p) {   // the wall broke under them: they jump down and run back inside
  if (!(p.troops && p.troops.length)) return;
  addText(p.x, GROUND - 80, 'RETREAT!', '#ffd23f', 13);
  for (let k = 0; k < p.troops.length; k++) dust(troopX(p, k), GROUND, 4);
  p.troops = [];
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
    for (let k = p.troops.length - 1; k >= 0; k--) {
      const s = p.troops[k], sx = troopX(p, k);
      s.flashT = Math.max(0, s.flashT - dt); s.kick = Math.max(0, (s.kick || 0) - dt / SOLDIER.kick); s.hurtT = Math.max(0, s.hurtT - dt); s.bite = (s.bite || 0) - dt;
      // Zombies up on the wall with them bite.
      if (s.bite <= 0) for (const z of G.zombies) if (!z.dead && Math.abs(z.x - sx) < SOLDIER.bite && Math.abs(z.y - top) < 24 && !z.T.fly) { s.bite = z.atkRate || 1; z.atkAnim = 0.35; hurtSoldier(p, s, z.dmg); break; }
      if (!p.troops.includes(s)) continue;
      // The nearest zombie in reach (either way), not one underground or way up in the sky.
      let best = null, bd = SOLDIER.range;
      for (const z of G.zombies) {
        if (z.dead || z.y < top - 260) continue;
        const d = Math.hypot(z.x - sx, (z.y - z.h * 0.5) - (top - SOLDIER.shY));
        if (d < bd && Math.abs(z.x - sx) > 12 && clearShot(sx, top - SOLDIER.shY, z) && !(G.level.cave && !caveSees(z)) && !playingDead(z)) { bd = d; best = z; }   // (one they can hit: not behind the edge of Mountain Peak, v0.29)
      }
      if (!best) continue;
      s.face = best.x >= sx ? 1 : -1;
      const px = sx + s.face * SOLDIER.shX, py = top - SOLDIER.shY, ty = best.y - best.h * 0.5, a = Math.atan2(ty - py, best.x - px);   // from the shoulder
      s.aim = s.face > 0 ? a : Math.atan2(Math.sin(Math.PI - a), Math.cos(Math.PI - a));   // (in the facing-right frame, for drawSoldier)
      if ((s.cd -= dt) > 0) continue;
      s.cd = rand(SOLDIER.cd[0], SOLDIER.cd[1]); s.flashT = 0.06; s.kick = 1;
      soldierMuzzle(sx, top, { facing: s.face, aim: s.aim, firing: true, recoil: 1 }, MUZ);   // out of the drawn barrel (js/specials.js)
      const mx = MUZ[0], my = MUZ[1], aa = Math.atan2(ty - my, best.x - mx) + rand(-SOLDIER.spread, SOLDIER.spread);
      G.bullets.push({ x: mx, y: my, vx: Math.cos(aa) * SOLDIER.speed, vy: Math.sin(aa) * SOLDIER.speed, life: SOLDIER_GUN.life, max: SOLDIER_GUN.life, dist: 0, hide: 0, dmg: SOLDIER.dmg, pierce: 1, hit: new Set(), kind: 'bullet', knock: 40, wp: SOLDIER_GUN, owner: null });
      if (Math.random() < 0.35) Sound.play('rifle', sx);
    }
  }
}
// Blasts on a wall (fortBlast: shells, bombs, rocks...) hurt the soldiers on it.
function blastSoldiers(x, r, dmg) {
  if (!G.fort) return;
  for (const p of G.fort.pads) if (p.troops && p.troops.length && Math.abs(p.x - x) < r + 20) for (const s of p.troops.slice()) hurtSoldier(p, s, dmg * 0.4);
}
// Wi-Fi: pad item 14 = [[hp share, aim, face, firing, hurt, look], ...].
const troopSnap = p => (p.troops || []).map(s => [Math.round(clamp(s.hp / SOLDIER.hp, 0, 1) * 100) / 100, Math.round(s.aim * 100) / 100, s.face, s.flashT > 0 ? 1 : 0, s.hurtT > 0 ? 1 : 0, s.v]);
function applyTroopSnap(p, a) {
  p.troops = (Array.isArray(a) ? a.slice(0, SOLDIER.per) : []).filter(Array.isArray).map(v => ({
    hp: clamp(+v[0] || 0, 0, 1) * SOLDIER.hp, aim: clamp(+v[1] || 0, -3.2, 3.2), face: v[2] === -1 ? -1 : 1, flashT: v[3] === 1 ? 0.06 : 0, kick: v[3] === 1 ? 1 : 0, hurtT: v[4] === 1 ? 0.2 : 0, v: clamp(Math.floor(+v[5]) || 0, 0, 3) }));
}
function drawSoldiers(c) {   // drawFortFront: on top of their walls
  if (!G.fort || typeof drawSoldier !== 'function') return;
  for (const p of G.fort.pads) {
    if (!(p.troops && p.troops.length) || !wallStanding(p) || p.x < G.camX - 80 || p.x > G.camX + VW + 80) continue;
    const top = GROUND - WALLS[p.kind].h;
    p.troops.forEach((s, k) => {
      drawSoldier(c, troopX(p, k), top, { facing: s.face || 1, aim: s.aim || 0, firing: s.flashT > 0, recoil: s.kick || 0, hurt: s.hurtT, hpK: s.hp / SOLDIER.hp, v: s.v || 0, t: G.t, walkT: 0 });
      if (s.hp < SOLDIER.hp && G.state === 'playing') { fillRR(c, troopX(p, k) - 10, top - 64, 20, 4, 2, 'rgba(0,0,0,.6)'); fillRR(c, troopX(p, k) - 10, top - 64, 20 * clamp(s.hp / SOLDIER.hp, 0, 1), 4, 2, '#7CFC4A'); }
    });
  }
}
