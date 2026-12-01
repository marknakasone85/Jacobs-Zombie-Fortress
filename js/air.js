'use strict';
// v0.15 ALLIED AIR SUPPORT at the Super Fortress (a level with air: true; the owner: "helicopters and jets that bomb hordes").
// At night, every AIR.every seconds a strike comes in over the field in front of the Titan Wall, from behind the fortress:
//   'jets'     two fighter jets roar past, dropping a string of bombs along the horde
//   'bomber'   a heavy bomber carpet bombs the field (slow motion is Part 1's; here it just goes BOOM a lot)
//   'gunship'  a gunship helicopter flies in, hovers over the horde and shoots for a while, then flies off
// Only zombies get hurt (and barrels): never your walls, your guns or you. One strike at a time:
//   G.air = { k (index in AIR_KINDS), t (seconds since it started), x0, x1 (the stretch of field it hits), seed }
//   G.airCd = seconds to the next one (host only).
// Everything in the sky comes from those numbers and the clock, so Wi-Fi guests only need them (airSnap / applyAirSnap);
// the explosions and the gunship's bullets reach them like any others. The pictures are in js/fortart.js (drawAlly*).

const AIR_KINDS = ['jets', 'bomber', 'gunship'];
const AIR = {
  first: [5, 8], every: [11, 17],          // seconds before the first strike of the night, and between strikes
  jetY: 118, jetSpeed: 1150, jets: 2, jetBombs: 7, jetGap: 0.45,   // the jets fly a little apart (jetGap seconds)
  bomberY: 140, bomberSpeed: 420, bomberBombs: 16,
  bombG: 900, bomb: { radius: 120, dmg: 420, blast: 420, knock: 480 },
  gunY: 190, gunIn: 2.2, gunHold: 9, gunOut: 2.2, gunRate: 0.07, gunRange: 900,
  gun: { dmg: 46, pierce: 2, knock: 50, speed: 1500, life: 0.75 },
};
const AIR_FROM = 200;   // the planes start this far behind the fortress (world x), off the left of the screen
const bombFall = y => Math.sqrt(2 * (GROUND - 16 - y) / AIR.bombG);
const airLen = A => (A.k === 2 ? AIR.gunIn + AIR.gunHold + AIR.gunOut : A.k === 1 ? (A.x1 + 900 - AIR_FROM) / AIR.bomberSpeed : (A.x1 + 900 - AIR_FROM) / AIR.jetSpeed + AIR.jetGap * AIR.jets);
// Where the bombs fall: spread over the strike's stretch of field (from the seed, so every screen agrees).
function airBombs(A) {
  const n = A.k === 1 ? AIR.bomberBombs : AIR.jetBombs * AIR.jets, out = [];
  for (let i = 0; i < n; i++) {
    const jet = A.k === 1 ? 0 : i % AIR.jets, j = A.k === 1 ? i : Math.floor(i / AIR.jets), per = A.k === 1 ? n : AIR.jetBombs;
    const x = A.x0 + (A.x1 - A.x0) * (j + 0.2 + 0.6 * hash(A.seed + i * 7.1)) / per;
    const y = A.k === 1 ? AIR.bomberY + 18 : AIR.jetY + 12 + jet * 26, speed = A.k === 1 ? AIR.bomberSpeed : AIR.jetSpeed;
    const drop = (x - AIR_FROM) / speed + (A.k === 1 ? 0 : jet * AIR.jetGap);   // the bomb leaves the plane as it flies over x...
    out.push({ x, y, drop, hit: drop + bombFall(y) });                       // ...and drops straight down (cartoon bombs)
  }
  return out;
}
function startAirStrike() {
  const F = G.fort, wall = F ? F.outer : G.camX + VW * 0.5;
  // Aim at the thick of it: the stretch in front of the wall where most zombies are.
  const zs = G.zombies.filter(z => !z.dead && z.x > wall + 40).map(z => z.x).sort((a, b) => a - b);
  const mid = zs.length ? zs[Math.floor(zs.length * 0.35)] : wall + 500;
  const x0 = clamp(mid - 360, wall + 90, G.level.worldW - 900), x1 = Math.min(G.level.worldW - 60, x0 + 820);
  const k = randi(0, AIR_KINDS.length - 1);
  G.air = { k, t: 0, x0, x1, seed: randi(1, 9999) };
  G.air.bombs = k === 2 ? [] : airBombs(G.air); G.air.next = 0;
  toast(['JETS INCOMING! Watch them bomb the horde!', 'HEAVY BOMBER! Carpet bombing the field!', 'GUNSHIP ON STATION! It shoots the horde from the sky!'][k]);
  Sound.play(k === 1 ? 'bomber' : k === 0 ? 'jet' : 'radio');
}
// Host: count down to the next strike, and run the one in the air.
function updateAir(dt) {
  if (!G.level || !G.level.air) { G.air = null; return; }
  if (G.state !== 'playing') { if (G.air && G.state !== 'paused') G.air = null; return; }
  if (!G.air) {
    if (G.airCd === undefined || G.airCd === null) G.airCd = rand(AIR.first[0], AIR.first[1]);
    if ((G.airCd -= dt) <= 0 && G.zombies.some(z => !z.dead && z.x > (G.fort ? G.fort.outer : 0))) { G.airCd = rand(AIR.every[0], AIR.every[1]); startAirStrike(); }
    return;
  }
  const A = G.air;
  A.t += dt;
  if (A.k === 2) gunshipShoot(A, dt);
  else {
    while (A.next < A.bombs.length && A.bombs[A.next].hit <= A.t) {   // bombs go off in the order they land
      const b = A.bombs[A.next++];
      explode(b.x, GROUND - 16, AIR.bomb);
      G.shake = Math.max(G.shake, 6);
    }
    if (A.next === 0 && A.k === 0 && A.t > 0.3 && !A.whoosh) { A.whoosh = true; Sound.play('jet'); }
  }
  if (A.t >= airLen(A) + 1.5) G.air = null;
}
// The gunship: in, hover over the horde shooting, out. Its position comes from the clock (gunshipAt).
function gunshipAt(A, t) {
  const hx = (A.x0 + A.x1) / 2 - 150, y = AIR.gunY + Math.sin(t * 1.7) * 8;
  if (t < AIR.gunIn) { const k = t / AIR.gunIn, e = 1 - (1 - k) * (1 - k); return { x: lerp(AIR_FROM - 300, hx, e), y: y - (1 - e) * 60, tilt: 0.25 * (1 - e) }; }
  const t2 = t - AIR.gunIn - AIR.gunHold;
  if (t2 < 0) return { x: hx + Math.sin(t * 0.6) * 40, y, tilt: Math.sin(t * 0.6 + 1.2) * 0.04 };
  const k = clamp(t2 / AIR.gunOut, 0, 1);
  return { x: hx + k * k * 1600, y: y - k * 120, tilt: 0.2 * k };
}
function gunshipShoot(A, dt) {
  if (A.t < AIR.gunIn || A.t > AIR.gunIn + AIR.gunHold) return;
  A.cd = (A.cd || 0) - dt;
  if (A.cd > 0) return;
  A.cd = AIR.gunRate;
  const g = gunshipAt(A, A.t), gx = g.x + 40, gy = g.y + 22;
  const near = G.zombies.filter(z => !z.dead && Math.abs(z.x - gx) < AIR.gunRange && z.x > (G.fort ? G.fort.outer - 20 : 0));
  if (!near.length) return;
  const z = near[randi(0, near.length - 1)], tx = z.x + rand(-6, 6), ty = z.y - z.h * 0.5, a = Math.atan2(ty - gy, tx - gx), S = AIR.gun;
  G.bullets.push({ x: gx, y: gy, vx: Math.cos(a) * S.speed, vy: Math.sin(a) * S.speed, life: S.life, max: S.life, dist: 0, hide: 0,
    dmg: S.dmg, pierce: S.pierce, hit: new Set(), kind: 'bullet', knock: S.knock, wp: S, owner: null });
  if (Math.random() < 0.3) Sound.play('mini', gx);
}
// Drawn over the night (bright), behind the HUD.
function drawAir(c) {
  const A = G.air;
  if (!A) return;
  if (A.k === 2) { const g = gunshipAt(A, A.t); drawAllyGunship(c, g.x, g.y, 1, g.tilt); return; }
  const speed = A.k === 1 ? AIR.bomberSpeed : AIR.jetSpeed, bombs = A.bombs || airBombs(A);
  if (!A.bombs) A.bombs = bombs;   // (a guest works them out once)
  if (A.k === 1) drawAllyHeavy(c, AIR_FROM + speed * A.t, AIR.bomberY);
  else for (let j = 0; j < AIR.jets; j++) drawAllyJet(c, AIR_FROM + speed * (A.t - j * AIR.jetGap), AIR.jetY + j * 26, 1);
  for (const b of bombs) {   // the bombs on their way down
    if (A.t < b.drop || A.t >= b.hit) continue;
    const ft = A.t - b.drop;
    drawAllyBomb(c, b.x, b.y + 0.5 * AIR.bombG * ft * ft, Math.PI / 2 - 0.5 * (1 - ft / (b.hit - b.drop)));
  }
}
// Wi-Fi: [kind, t, x0, x1, seed] or 0. A guest checks every number and redraws the rest from them.
function airSnap() { const A = G.air; return A ? [A.k, Math.round(A.t * 100) / 100, Math.round(A.x0), Math.round(A.x1), A.seed] : 0; }
function applyAirSnap(a) {
  if (!Array.isArray(a) || a.length < 5 || !G.level) { G.air = null; return; }
  const k = Number.isInteger(a[0]) && a[0] >= 0 && a[0] < AIR_KINDS.length ? a[0] : -1, t = +a[1], x0 = +a[2], x1 = +a[3], seed = +a[4];
  if (k < 0 || ![t, x0, x1, seed].every(Number.isFinite)) { G.air = null; return; }
  const same = G.air && G.air.k === k && G.air.seed === seed;
  G.air = Object.assign(same ? G.air : {}, { k, t: clamp(t, 0, 60), x0: clamp(x0, 0, G.level.worldW), x1: clamp(x1, 0, G.level.worldW), seed: clamp(Math.floor(seed), 0, 99999) });
  if (!same) G.air.bombs = null;
}
