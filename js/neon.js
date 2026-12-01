'use strict';
// v0.22 LAS VEGAS: GIANT NEON SIGNS. Out on the field stand huge neon signs on tall poles (L.signs = [[x, kind], ...]: a
// waving cowboy, a guitar, a star). Blow up a sign's base (explosions near it hurt it most: neonBlast from explode(); bullets
// flying past the pole chip it a little: neonChip) and it topples over TOWARDS the fort: TIMBER! Where it lands (SIGN.len
// in front of the pole) every zombie on the ground gets crushed, and the neon shorts out: lightning through the zombies
// close by (zapChain). Then it lies there, fizzing, until the next night, when it's back up. Pick your moment: wait for the
// biggest crowd under it! (A sign never reaches the walls: the first pole stands more than SIGN.len past the outer wall.)
// G.signs = [{ x, kind, hp, fall }] (fall: -1 standing, 0..1 falling, 1 down). Wi-Fi: fortSnap sg = signSnap().
// Steel poles: bullets only ping off them (SIGN.chip). It takes BLASTS. When a crowd (SIGN.crowd) stands under a sign it's
// RIPE: a marker shows, and grenades (G) and lobbed guns (the Grenade Launcher, the Mortar) aim at its pole for you
// (ripeSign: throwNade in js/grenades.js, updateAim in js/player.js), so a kid with auto-aim can drop it right on them.
// Pictures (js/fortart.js): drawNeonSign(c, x, kind, fall, hpK, night, t).
const SIGN = { hp: 300, h: 300, len: 290, fallT: 0.7, chip: 0.03, reach: 120, crowd: 6, crush: 520, boss: 0.4, zapR: 170, zap: { radius: 170, dmg: 130, knock: 60, arcs: { jumps: 16, branch: 3, hop: 180, stun: 1.4 } } };
function neonSetup() {   // every night (startWave) and at the start of a fort: all back up, as good as new
  const L = G.level;
  G.signs = L && L.signs ? L.signs.map(([x, kind]) => ({ x, kind, hp: SIGN.hp, fall: -1 })) : null;
}
function updateNeon(dt) {   // host
  if (!G.signs) return;
  for (const s of G.signs) {
    if (s.fall < 0 || s.fall >= 1) continue;
    s.fall = Math.min(1, s.fall + dt / SIGN.fallT);
    if (s.fall >= 1) signLands(s);
  }
}
function signHurt(s, dmg) {
  if (s.fall >= 0 || G.state !== 'playing') return;
  s.hp -= dmg;
  if (s.hp > 0) return;
  s.hp = 0; s.fall = 0;
  addText(s.x - 60, GROUND - SIGN.h - 30, 'TIMBER!', '#ffd23f', 20);
  Sound.play('crack', s.x); Sound.play('clang', s.x);
}
function signLands(s) {   // CRASH: everything under it, then the neon shorts out
  const x0 = s.x - SIGN.len, x1 = s.x - 10;
  G.noShield = true;
  for (const z of G.zombies) {
    if (z.dead || z.T.fly || z.x < x0 - z.w * 0.3 || z.x > x1 + z.w * 0.3 || z.y < GROUND - 60) continue;
    hurtZombie(z, SIGN.crush * (z.T.boss ? SIGN.boss : 1), -60, -120, true);
  }
  G.noShield = false;
  zapChain((x0 + x1) / 2, GROUND - 30, SIGN.zap, 0);   // (js/barrels.js)
  G.shake = Math.max(G.shake, 14); dust((x0 + x1) / 2, GROUND, 30); sparks((x0 + x1) / 2, GROUND - 20, 30, -Math.PI / 2, Math.PI, '#ff7ae0', 420);
  addText((x0 + x1) / 2, GROUND - 120, 'ZZZAP!', '#7ae8ff', 18);
  Sound.play('bigboom', s.x); Sound.play('zap', s.x);
}
// Bullets that fly past a standing pole chip it a little (each bullet once): updateBullets in js/game.js.
function neonChip(b) {
  for (const s of G.signs) {
    if (s.fall >= 0 || b.hit.has(s) || Math.abs(b.x - s.x) > 10 || b.y < GROUND - SIGN.h || b.y > GROUND) continue;
    b.hit.add(s); signHurt(s, (b.dmg || 10) * SIGN.chip);
    if (Math.random() < 0.3) sparks(s.x, b.y, 3, Math.PI, 1, '#ffe08a', 200);
  }
}
// An explosion near a pole's base (or anywhere along the pole) hurts it: explode() in js/game.js.
function neonBlast(x, y, dmg) {
  if (!G.signs) return;
  for (const s of G.signs) {
    if (s.fall >= 0 || y < GROUND - SIGN.h - 40) continue;
    const d = Math.abs(x - s.x);
    if (d < SIGN.reach) signHurt(s, dmg * (1 - d / SIGN.reach * 0.5));
  }
}
const signSnap = () => (G.signs ? G.signs.map(s => [Math.round(s.hp / SIGN.hp * 100) / 100, Math.round(s.fall * 100) / 100]) : 0);
function applySignSnap(a) {
  const L = G.level;
  if (!L || !L.signs || !Array.isArray(a)) { G.signs = null; return; }
  G.signs = L.signs.map(([x, kind], i) => { const v = Array.isArray(a[i]) ? a[i] : [1, -1]; return { x, kind, hp: clamp(+v[0] || 0, 0, 1) * SIGN.hp, fall: clamp(Number.isFinite(+v[1]) ? +v[1] : -1, -1, 1) }; });
}
// A standing sign in front of x (facing), within range, with a crowd under it (the one with the most), or null.
function ripeSign(x, facing, range) {
  if (!G.signs || G.state !== 'playing') return null;
  let best = null, bn = 0;
  for (const s of G.signs) {
    if (s.fall >= 0 || (s.x - x) * facing <= 0 || Math.abs(s.x - x) > range) continue;
    const n = signCrowd(s);
    if (n >= SIGN.crowd && n > bn) { bn = n; best = s; }
  }
  return best;
}
function signCrowd(s) { let n = 0; for (const z of G.zombies) if (!z.dead && !z.T.fly && z.x > s.x - SIGN.len && z.x < s.x - 10 && z.y > GROUND - 60) n++; return n; }
// The pole's base, as something to aim at (a stand-in for a zombie: x, y, h, w, vx, dead).
function signTarget(s) { const t = s.tgt || (s.tgt = { x: s.x, y: GROUND, h: 40, w: 20, vx: 0, uid: 0, T: {}, sign: s }); t.dead = s.fall >= 0; return t; }
function drawNeonSigns(c, front) {   // standing ones behind the zombies (drawFortBack), falling and fallen ones in front (drawFortFront)
  if (!G.signs || typeof drawNeonSign !== 'function') return;
  for (const s of G.signs) {
    if ((s.fall >= 0) !== front) continue;
    if (s.x + 40 < G.camX - 20 || s.x - SIGN.len - 40 > G.camX + VW + 20) continue;
    drawNeonSign(c, s.x, s.kind, s.fall, s.hp / SIGN.hp, G.night || 0, G.t);
    if (!front && G.state === 'playing' && signCrowd(s) >= SIGN.crowd) {   // RIPE: blow it up now!
      const y = GROUND - 70 + Math.sin(G.t * 6) * 4;
      c.strokeStyle = Math.sin(G.t * 10) > 0 ? '#ffd23f' : '#ff5a3a'; c.lineWidth = 3; c.beginPath(); c.arc(s.x, GROUND - 30, 22 + Math.sin(G.t * 8) * 3, 0, Math.PI * 2); c.stroke();
      text(c, 'BLOW IT UP!', s.x, y - 30, { size: 11, color: '#ffd23f', stroke: 'rgba(0,0,0,.75)', lw: 3 });
    }
  }
}

// ---- Las Vegas's zombies (ZTYPES in js/zombies.js) ----------------------------------------------------------------
// T.blink = { d, at }: when its health drops below each share in `at`, it vanishes in a puff of smoke and reappears d px
// further on (d > 0: towards your fort, never past the face of the outermost wall standing; d < 0: back, away from you).
function magicBlink(z) {
  const B = z.T.blink, k = z.hp / z.maxHp, n = z.blinks || 0;
  if (n >= B.at.length || k > B.at[n]) return;
  z.blinks = n + 1;
  const F = G.fort, w = F && F.pads.filter(p => wallStanding(p) && p.side > 0).sort((a, b) => b.x - a.x)[0];
  const face = w ? w.x + WALLS[w.kind].w / 2 + z.w / 2 + 6 : F ? F.gen.x + 80 : 0;
  const nx = B.d > 0 ? Math.max(face, Math.min(z.x, z.x - B.d)) : Math.min(G.level.worldW - 60, z.x - B.d);   // (the zombies come from the right: forward = smaller x)
  smoke(z.x, z.y - z.h * 0.5, 8, 14, '#c8b8e8'); sparks(z.x, z.y - z.h * 0.6, 10, -Math.PI / 2, Math.PI, '#e8d8ff', 260);
  z.x = nx; z.prevY = z.y; z.kbx = 0; z.chargeT = 0;
  smoke(z.x, z.y - z.h * 0.5, 8, 14, '#c8b8e8'); ring(z.x, z.y - z.h * 0.5, 40, '#e8d8ff', 0.3);
  addText(z.x, z.y - z.h - 20, z.T.boss ? 'NOW YOU SEE ME!' : 'ABRACADABRA!', '#e8b8ff', z.T.boss ? 16 : 12);
  Sound.play('swap', z.x);
}
