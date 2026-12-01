'use strict';
// The Sewer update's zombies and their tricks (their stats are in ZTYPES in js/zombies.js):
//   Bomb Carrier  hugs a big cartoon bomb. When it gets close it lights the fuse... BOOM! The blast hurts you
//                 AND the zombies, so shoot it first, while it's in a crowd. Bombs set each other off.
//   Junk Thrower  stops and throws bricks, tin cans and old boots (the throw is bossThrowAI in js/bosses.js).
//   Riot Zombie   its shield stops bullets from the front. Shoot it from behind (jump over!), use explosives,
//                 lasers or a truck, or keep shooting until the shield breaks.
//   Screamer      stops and SCREAMS, and every zombie near it goes wild for a few seconds (faster, with red steam).
//   Sewer Rat, Zombie Bat, Baby Gator, and Slime Blobs that split in two when they pop.
//   The Sludge Monster: the Sewer Escape boss, a giant slime blob that splits into four slime blobs.

const BOMB = { fuse: 0.85, delay: 0.14, r: 130, hurt: 22, reach: 105 };   // r = blast size for zombies, reach = for players
const SCREAM = { every: [5, 7.5], dur: 1.1, r: 340, rage: 5, fast: 1.5 };   // rage = seconds they stay wild, fast = how much faster

// ---- Bomb Carrier -------------------------------------------------------------------------
// Close to you? Light the fuse, hold the bomb up high, and stand still.
function bombieAI(z, target, adx) {
  if (z.fuse > 0) { z.vx = 0; z.pose = 1; return; }
  if (target && adx < z.w / 2 + target.w / 2 + 34 && Math.abs(target.y - z.y) < 80) {
    z.fuse = BOMB.fuse; z.pose = 1; z.vx = 0;
    Sound.play('fuse', z.x);
  }
}
// true = the fuse ran out and it blew up.
function burnFuse(z, dt) {
  z.fuse -= dt;
  if (z.fuse > 0) return false;
  z.fuse = 0; z.boomT = 0.001;
  killZombie(z, z.facing);
  return true;
}
// BOOM. It hurts every zombie nearby (and sets off other bombs and barrels), and you, if you're too close.
function bombieBlast(z) {
  z.boomT = 0;
  const x = z.x, y = z.y - z.h * 0.45;
  flashAt(x, y, 170); fireBurst(x, y, 30, 1.1); smoke(x, y, 12, 18, '#3e3846'); ring(x, y, BOMB.r, '#ffd27a', 0.4);
  sparks(x, y, 16, -Math.PI / 2, Math.PI, '#ffcf6a', 520);
  G.shake = Math.max(G.shake, 12);
  Sound.play('boom', x);
  blastZombies(x, y, BOMB.r, 60 + 45 * G.level.hp, 420);
  blastBarrels(x, y, BOMB.r);
  for (const p of G.players) if (!p.dead && Math.hypot(p.x - x, (p.y - 32) - y) < BOMB.reach) hurtPlayer(p, BOMB.hurt, Math.sign(p.x - x) || 1, 1.6);
  fortBlast(x, y, BOMB.r * 0.6, 260);   // and blows a hole in the fort's walls (js/fort.js)
}

// ---- Riot Zombie ---------------------------------------------------------------------------
// A hit on the front of the shield: CLANG. Explosions, lasers and trucks go round it (G.noShield).
function shieldHit(z, dmg, kx) {
  z.shield -= dmg; z.shieldFlash = 0.08;
  z.kbx += (kx / z.mass) * 0.6;
  const sx = z.x + z.facing * z.w * 0.5, sy = z.y - z.h * rand(0.35, 0.75);
  sparks(sx, sy, 4, z.facing > 0 ? 0 : Math.PI, 0.9, '#e8f0ff', 260);
  Sound.play('clang', sx);
  if (z.shield > 0) return;
  z.shield = 0; z.speed *= 1.35;   // no shield: now it's angry, and faster
  const shell = z.T.body === 'beetle', armor = z.type === 'juggernaut', rock = z.T.body === 'bgiant', helmet = z.type === 'deepdiver';   // a Giant Beetle's shell (v0.8), the Juggernaut's armor (v0.13), the Boulder Giant's boulder (v0.16) and the Deep-Sea Diver's brass helmet (v0.19) break the same way
  for (let i = 0; i < 12; i++) addPart({ type: 'goo', x: sx, y: z.y - z.h * rand(helmet ? 0.7 : 0.15, 0.85), vx: z.facing * rand(60, 260), vy: rand(-320, -80), g: 1400, life: rand(0.5, 0.9), size: rand(2, 4), col: pick(shell ? [z.skin, z.dark, '#7CFC4A'] : armor ? ['#5a6a3a', '#3e4a30', '#e8c838'] : rock ? ['#8e8b88', '#58565c', '#aba8a4'] : helmet ? ['#c8962e', '#f2d27a', '#8a6418', '#bfe8ff'] : ['#a8c4dc', '#d8e8f4', '#6a8aa8']), floor: true });
  if (!rock) addText(z.x, z.y - z.h - 18, shell ? 'SHELL CRACKED!' : armor ? 'ARMOR BROKEN!' : helmet ? 'HELMET CRACKED!' : 'SHIELD BROKEN!', shell ? '#7CFC4A' : armor ? '#ffd23f' : helmet ? '#ffc84a' : '#bfe0ff', 13);   // (the boulder's CRUNCH! is smashBoulder in js/fort.js)
  Sound.play('crack', sx);
}

// ---- Screamer ------------------------------------------------------------------------------
function screamAI(z, target, adx, dir, dt) {
  z.screamCd -= dt;
  if (z.screamT > 0) {
    z.screamT -= dt; z.vx = 0; z.pose = 1;
    z.ringT -= dt;
    if (z.ringT <= 0) { z.ringT = 0.24; ring(z.x + z.facing * 6, z.y - z.h * 0.86, rand(55, 85), '#ff8aa8', 0.45); }
    if (z.screamT <= 0) z.pose = 0;
    return;
  }
  if (!target || !z.onGround || z.screamCd > 0 || adx > 520) return;
  z.screamT = SCREAM.dur; z.ringT = 0; z.screamCd = rand(SCREAM.every[0], SCREAM.every[1]); z.facing = dir; z.pose = 1; z.vx = 0;
  Sound.play('scream', z.x);
  G.shake = Math.max(G.shake, 4);
  let n = 0;
  for (const q of G.zombies) {
    if (q.dead || q === z || q.T.boss || Math.abs(q.x - z.x) > SCREAM.r || Math.abs(q.y - z.y) > 220) continue;
    q.rage = SCREAM.rage; n++;
  }
  if (n >= 3) addText(z.x, z.y - z.h - 20, 'THEY GO WILD!', '#ff7a98', 14);
}
// A red glow and puffs of red steam over a zombie that's gone wild (drawn in world space, before the zombie).
function drawRage(c, z) {
  const x = z.x + z.facing * z.w * 0.1, y = z.y - z.h, k = (G.t * 2.5 + z.phase) % 1;
  c.globalAlpha = 0.25; circle(c, x, y + Math.min(14, z.h * 0.2), Math.max(9, Math.min(22, z.w * 0.5)), '#ff2a2a');
  for (const [dx, u] of [[-5, k], [6, (k + 0.5) % 1]]) { c.globalAlpha = (1 - u) * 0.8; circle(c, x + dx + Math.sin(u * 6 + z.phase) * 2, y - 4 - u * 20, 2.5 + u * 4, '#ff5a3a'); }
  c.globalAlpha = 1;
}

// ---- Slime blobs -----------------------------------------------------------------------------
// Pop! The blob splits into smaller ones that bounce out (the kill counter already counts them: brood in js/zombies.js).
function splitZombie(z) {
  const n = z.T.minis, x = z.x, big = z.T.boss;
  goo(x, z.y - z.h * 0.5, big ? 50 : 12, 0, big ? 2.2 : 1.2, gooPal(z));   // (a Lava Golem breaks up in lava and rock, v0.17)
  if (big) { ring(x, z.y - z.h * 0.5, 190, '#b8f07a', 0.5); flashAt(x, z.y - z.h * 0.5, 150); G.shake = Math.max(G.shake, 16); }
  Sound.play(z.T.body === 'beetle' || z.T.body === 'golem' ? 'crack' : 'slime', x);   // a Giant Beetle cracks open (a Lava Golem breaks apart)
  if (z.T.body === 'golem') { fireBurst(x, z.y - z.h * 0.5, 20, 1); smoke(x, z.y - z.h * 0.5, 8, 14, '#3e2a26'); G.shake = Math.max(G.shake, 8); }
  for (let i = 0; i < n; i++) {
    const b = spawnZombie(z.T.mini), off = i - (n - 1) / 2;
    b.x = clamp(x + off * z.w * 0.3, 30, G.level.worldW - 30); b.y = z.y - 10; b.prevY = b.y;
    b.vy = -rand(380, 520); b.kbx = off * (big ? 260 : 220) + rand(-40, 40); b.onGround = false; b.hopV = 0; b.hopCd = rand(0.3, 0.6);
  }
}
function slimeLand(z) {
  if (z.x < G.camX - 40 || z.x > G.camX + VW + 40) return;
  if (z.T.boss) { goo(z.x, z.y - 4, 10, 0, 1.6, gooPal(z)); Sound.play('slime', z.x); }
  else if (Math.random() < 0.5) goo(z.x, z.y - 3, 2, 0, z.h / 36, gooPal(z));   // (Magma Blobs splash lava)
}

// ---- Pictures ----------------------------------------------------------------------------------
// The human ones are drawn by drawZombie (js/zombies.js), which calls these for the extra bits.
// In the body's frame: x forwards, y up from the hips, tw = half the body's width.
function gearBody(c, z, tw, fl) {
  if (z.type === 'juggernaut') { juggerSuit(c, z, tw, fl); return; }   // (drawn white while it flashes: the suit is bigger than the body)
  if (z.type === 'diver') { diverBody(c, z, tw, fl); return; }   // an air tank, a hose and a weight belt (the tank flashes white too)
  if (z.type === 'deepdiver') { deepSuit(c, z, tw, fl); return; }   // a brass collar, lead weights and boots, and the air hose (flashes white too)
  if (fl) return;
  if (z.type === 'riot') {   // a police uniform: belt, badge and shoulder patch
    c.fillStyle = '#16192a'; c.fillRect(-tw, -6, tw * 2, 3);
    circle(c, tw * 0.35, -19, 2.2, '#e8c040'); circle(c, tw * 0.35, -19, 1, '#a07a20');
  } else if (z.type === 'thrower') {   // a hi-vis vest with silver stripes, and a sack of junk on the back
    c.fillStyle = '#e8ecef'; c.fillRect(-tw, -19, tw * 2, 2.2); c.fillRect(-tw, -10, tw * 2, 2.2);
    c.fillStyle = '#8a6a3a'; c.beginPath(); c.ellipse(-tw - 4, -16, 7, 10, -0.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6a4e2a'; c.fillRect(-tw - 7, -27, 6, 3);
    c.fillStyle = '#b8705a'; c.fillRect(-tw - 9, -31, 7, 4);   // a brick sticking out
    c.fillStyle = '#a8a4b0'; c.fillRect(-tw - 2, -30, 4, 5);    // and a tin can
  } else if (z.type === 'bombie') {   // burn marks
    c.fillStyle = 'rgba(20,16,16,0.45)'; circle(c, -tw * 0.4, -14, 3); circle(c, tw * 0.5, -6, 2.4); circle(c, -tw * 0.1, -22, 2);
  } else if (z.type === 'screamer') {   // a long, torn dress
    poly(c, [-tw, -2, tw, -2, tw + 3, 14, tw - 2, 11, tw * 0.4, 16, -tw * 0.1, 12, -tw * 0.6, 17, -tw - 2, 12], z.shirt);
  } else if (z.type === 'digger') {   // miner's overalls with straps, and a little lamp battery on the belt
    c.fillStyle = '#3a4a6a'; c.fillRect(-tw, -12, tw * 2, 13);
    c.fillStyle = '#2a3650'; c.fillRect(-tw * 0.7, -26, 2.5, 15); c.fillRect(tw * 0.5, -26, 2.5, 15);
    fillRR(c, -tw - 3, -11, 5, 7, 1.5, '#4a4a4a');
  } else if (z.type === 'breaker') {   // a torn leather apron and a thick chain belt
    c.fillStyle = '#5a3a24'; c.fillRect(-tw * 0.8, -22, tw * 1.6, 24);
    c.fillStyle = '#9aa0aa'; for (let i = -tw; i < tw; i += 5) c.fillRect(i, -7, 3.5, 3);
  } else if (z.type === 'lumberjack') {   // a checked flannel shirt, suspenders and a belt
    c.fillStyle = 'rgba(16,10,12,0.42)';
    for (let x = -tw + 1.5; x < tw - 1; x += 5.5) c.fillRect(x, -25, 2.2, 23);
    for (let y = -24; y < -2; y += 6) c.fillRect(-tw, y, tw * 2, 2.2);
    c.fillStyle = 'rgba(255,255,255,0.12)'; for (let y = -21; y < -2; y += 6) c.fillRect(-tw, y, tw * 2, 1);
    c.fillStyle = '#3a2618'; c.fillRect(-tw * 0.62, -26, 2.6, 22); c.fillRect(tw * 0.42, -26, 2.6, 22);
    c.fillRect(-tw, -6, tw * 2, 3); c.fillStyle = '#c8a050'; c.fillRect(tw * 0.1, -6, 3, 3);
  } else if (z.type === 'para') {   // a camouflage jacket, webbing straps, a belt with pouches and a canteen
    paraCamo(c, tw);
    c.fillStyle = '#2e3422'; c.save(); c.beginPath(); c.rect(-tw, -26, tw * 2, 27); c.clip();
    c.beginPath(); c.moveTo(-tw * 0.75, -26); c.lineTo(tw * 0.55, -6); c.lineTo(tw * 0.85, -6); c.lineTo(-tw * 0.4, -26); c.fill();   // harness straps
    c.beginPath(); c.moveTo(tw * 0.5, -26); c.lineTo(-tw * 0.6, -6); c.lineTo(-tw * 0.3, -6); c.lineTo(tw * 0.85, -26); c.fill();
    c.restore();
    c.fillStyle = '#2a2e20'; c.fillRect(-tw, -7, tw * 2, 3.4);
    fillRR(c, tw * 0.15, -10, 6, 6, 1.2, '#3e4a2a'); fillRR(c, -tw * 0.75, -10, 6, 6, 1.2, '#3e4a2a');   // pouches
    c.fillStyle = '#b8a060'; c.fillRect(tw * 0.3, -6.6, 2, 2.4);   // buckle
    fillRR(c, -tw - 4, -11, 6, 9, 2.5, '#4a5236'); c.fillStyle = '#2a2e20'; c.fillRect(-tw - 2.5, -13, 3, 2.5);   // canteen
  } else if (z.type === 'mummy' || z.type === 'mummyking') {   // old bandages wound round and round (js/specials.js, mummyWraps)
    mummyWraps(c, z, tw);
  } else if (z.type === 'climber') {   // a puffy jacket, a climbing harness and a coil of rope over the shoulder (climberBody)
    climberBody(c, z, tw);
  } else if (z.type === 'magma') {   // charred black skin with lava glowing through the cracks, and scorched rags (magmaBody)
    magmaBody(c, z, tw);
  } else if (z.type === 'mannequin') {   // a joint at the waist, and a price tag on a string
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-tw, -3, tw * 2, 1.5);
    c.strokeStyle = '#ddd'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(tw * 0.6, -4); c.lineTo(tw * 0.9, 4); c.stroke();
    fillRR(c, tw * 0.6, 4, 6, 4, 1, '#ffffff'); c.fillStyle = '#d83a2a'; c.fillRect(tw * 0.6 + 1, 5.5, 4, 1);
  }
}
// In the head's frame (the face looks to the right).
function gearHead(c, z, fl) {
  const W1 = fl ? '#ffffff' : null;
  if (z.type === 'juggernaut') juggerHelmet(c, z, fl);   // a heavy round bomb-suit helmet with a visor slit
  else if (z.type === 'diver') diverHead(c, z, fl);      // a neoprene hood, a diving mask (eyes glowing behind the glass) and a snorkel
  else if (z.type === 'deepdiver') deepHelmet(c, z, fl);   // a big round brass diving helmet with portholes (its glass cracks as the shield goes)
  else if (z.type === 'riot') {   // a riot helmet with a see-through visor
    c.fillStyle = W1 || '#1e2438'; c.beginPath(); c.ellipse(0.5, -6, 10, 7.5, 0, Math.PI, 0); c.fill();
    c.fillRect(-9.5, -6.5, 19.5, 3);
    c.fillStyle = 'rgba(170,210,240,0.4)'; c.fillRect(-1, -4, 11, 9);
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(6, -3, 1.5, 6);
  } else if (z.type === 'thrower') {   // a yellow hard hat
    c.fillStyle = W1 || '#f2c21b'; c.beginPath(); c.ellipse(0.5, -8, 9, 6.5, 0, Math.PI, 0); c.fill();
    c.fillRect(-9, -9, 21, 2.6);
    c.fillStyle = W1 || '#d8a810'; c.fillRect(-1, -14, 3, 5);
  } else if (z.type === 'bombie') {   // a red bandana
    fillRR(c, -8.5, -9.5, 17.5, 4.5, 2, W1 || '#d83a2a');
    poly(c, [-8, -7, -14, -9, -13, -4], W1 || '#b82a1a'); poly(c, [-8, -6, -13, -2, -10, -1], W1 || '#d83a2a');
  } else if (z.type === 'digger') {   // a yellow miner's helmet with a lamp that shines ahead
    c.fillStyle = W1 || '#e8b820'; c.beginPath(); c.ellipse(0.5, -7, 9.5, 7, 0, Math.PI, 0); c.fill();
    c.fillRect(-9.5, -8, 21, 2.4);
    fillRR(c, 6, -13, 5, 5, 1.5, W1 || '#d8d8d8'); circle(c, 10.5, -10.5, 2, W1 || '#fff6b0');
    if (!z.dead && !fl) { c.globalAlpha *= 0.25; poly(c, [11, -12, 34, -20, 34, -1, 11, -9], '#fff6b0'); c.globalAlpha /= 0.25; }
  } else if (z.type === 'breaker') {   // a dented iron helmet with a nose guard
    c.fillStyle = W1 || '#5a6270'; c.beginPath(); c.ellipse(0.5, -6, 10.5, 8, 0, Math.PI, 0); c.fill();
    c.fillRect(-10, -7, 21, 3); c.fillRect(6, -6, 2.5, 7);
    c.fillStyle = W1 || '#3a4048'; circle(c, -4, -10, 1.3); circle(c, 2, -12, 1.3);
  } else if (z.type === 'lumberjack') {   // a knitted beanie with a pom-pom, and a scruffy beard
    if (!fl) { poly(c, [-1, 5, 10, 4, 9, 9, 5, 11, 1, 10, -3, 7], '#5a3e26'); c.fillStyle = '#2a0f12'; c.fillRect(2, 5, 6, 1.6); }
    c.fillStyle = W1 || '#e08a2a'; c.beginPath(); c.ellipse(0.5, -8, 9.5, 8, 0, Math.PI, 0); c.fill();
    c.fillStyle = W1 || '#b8661a'; c.fillRect(-9.2, -10, 19.5, 4);
    if (!fl) { c.fillStyle = 'rgba(0,0,0,0.18)'; for (let x = -7; x < 9; x += 3) c.fillRect(x, -15, 1, 5); }
    circle(c, -1, -17, 3.2, W1 || '#f4e6cc');
  } else if (z.type === 'para') {   // a round olive army helmet with a chin strap, and goggles pushed up on it
    if (!fl) { c.strokeStyle = '#2a2e20'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-6.5, -5); c.quadraticCurveTo(-3, 9, 6, 7.5); c.stroke(); }   // chin strap
    c.fillStyle = W1 || '#4e5a34'; c.beginPath(); c.ellipse(0.5, -6, 11, 9, 0, Math.PI, 0); c.fill();
    fillRR(c, -11, -7.5, 23, 3.4, 1.6, W1 || '#3e482a');   // the rim
    if (!fl) {
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(-3, -9, 5, 3.5, 0.3, 0, Math.PI * 2); c.fill();   // a dent
      c.fillStyle = 'rgba(255,255,255,0.16)'; c.beginPath(); c.ellipse(3, -12, 5, 2, -0.2, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#2a2a2a'; c.fillRect(-10, -12, 22, 2.2);   // goggle strap
      for (const gx of [4, 9]) { circle(c, gx, -12.5, 3, '#2a2a2a'); circle(c, gx, -12.5, 1.9, '#8ac8e8'); circle(c, gx - 0.7, -13.2, 0.7, '#e8f6ff'); }
    }
  } else if (z.type === 'mummy' || z.type === 'mummyking') {   // a wrapped-up head, eyes glowing through a gap (and the King's crown)
    mummyHead(c, z, fl);
  } else if (z.type === 'climber') {   // a climbing helmet with a headlamp, and snow goggles (climberHead)
    climberHead(c, z, fl);
  } else if (z.type === 'magma') {   // lava cracks in a charred skull, a rocky brow, white-hot eyes and a mouth full of lava (magmaHead)
    magmaHead(c, z, fl);
  } else if (z.type === 'mannequin' && z.pose !== 3 && !fl) {   // moving: cracks in its plastic face
    c.strokeStyle = 'rgba(60,40,30,0.7)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-4, -8); c.lineTo(-1, -3); c.lineTo(-3, 1); c.moveTo(7, -7); c.lineTo(5, -4); c.stroke();
  } else if (z.type === 'screamer') {   // long stringy hair, and a HUGE mouth when it screams
    c.strokeStyle = fl ? '#ffffff' : '#1e1a22'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < 6; i++) { const hx = -8 + i * 2.6; c.moveTo(hx, -9); c.quadraticCurveTo(hx - 4, 2, hx - 6 + Math.sin(G.t * 2 + i + z.phase) * 1.5, 16 - i); }
    c.stroke(); c.lineCap = 'butt';
    if (z.pose === 1 && !z.dead) {
      c.fillStyle = '#1a0508'; c.beginPath(); c.ellipse(4.5, 5, 3.6, 6, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#8a1a2a'; c.beginPath(); c.ellipse(4.5, 8, 2, 2.4, 0, 0, Math.PI * 2); c.fill();
    }
  }
}
// The front arm's angle: hugging the bomb (up high when the fuse is lit), or winding up a throw.
function gearArm(z, atk) {
  const walk = -0.06 + Math.sin(z.walkT) * 0.08 - atk * 1.15;
  if (z.dead) return walk;
  if (z.type === 'bombie') return z.pose === 1 ? -1.55 + Math.sin(G.t * 30) * 0.05 : 0.15;
  if (z.type === 'thrower' && z.pose === 1) return -2.5;
  if (z.type === 'riot') return 0.1;   // holding the shield
  if (z.type === 'juggernaut') return 0.3 + Math.sin(z.walkT) * 0.1 - atk * 1.5;   // heavy arms hanging forward, then a big clubbing punch
  if (z.type === 'digger') return 0.5 + Math.sin(z.walkT) * 0.1 - atk * 1.4;   // a shovel over the shoulder, swung at walls
  if (z.type === 'lumberjack') return lumberSwing(z) >= 0 ? lerp(-1.15, -2.6, Math.min(1, lumberSwing(z) / 0.4)) + Math.max(0, lumberSwing(z) - 0.4) / 0.6 * 3.2 : -1.15 + Math.sin(z.walkT) * 0.05;   // axe up, then CHOP
  if (z.type === 'breaker') return 0.35 - atk * 2.2;   // the wrecking ball hangs low, then swings up and over
  if (z.type === 'mannequin' && z.pose === 3) return -1.3;   // posing like a model in a shop window
  if (z.type === 'para' && z.pose === 3) return -2.05 + Math.sin(G.t * 1.6 + z.phase) * 0.06;   // holding on to the parachute lines
  if (z.type === 'mummy') return -0.24 + Math.sin(z.walkT * 0.5) * 0.04 - atk * 1.0;   // stiff and straight out in front, then a clubbing swipe
  if (z.type === 'diver') return -0.3 + Math.sin(z.walkT * 2) * 0.16 - atk * 1.1;   // waddling: arms up a little, flapping for balance
  if (z.type === 'deepdiver') return 0.32 + Math.sin(z.walkT) * 0.1 - atk * 1.6;   // a heavy arm hanging forward with the wrench, then a big clubbing swing
  if (z.type === 'mummyking') return z.pose === 1 ? -2.5 + Math.sin(G.t * 3) * 0.06 : 0.45 + Math.sin(z.walkT) * 0.05 - atk * 1.6;   // the staff held high while he raises mummies
  return walk;
}
function gearHand(c, z, bw, a, fl) {
  if (z.type === 'juggernaut') { juggerArm(c, z, bw, a, fl); return; }   // a padded sleeve and a shoulder plate (dead ones too)
  if (z.type === 'magma') { magmaArm(c, z, bw, a, fl); return; }   // a bare charred arm, dripping lava, and smoke and embers rising off it
  if (z.type === 'deepdiver') { deepArm(c, z, bw, a, fl); return; }   // a canvas sleeve with a rubber cuff, and a big rusty wrench (dead ones too)
  if (z.dead) return;
  const hx = 2 * bw + Math.cos(a) * 24, hy = -21 + Math.sin(a) * 24;
  if (z.type === 'bombie') drawBombieBomb(c, hx + 2, hy + 4, z.pose === 1, fl);
  else if (z.type === 'thrower' && z.pose === 1) { c.save(); c.translate(hx, hy); c.rotate(a); drawJunk(c, 'brick'); c.restore(); }
  else if (z.type === 'digger') {   // a shovel
    c.save(); c.translate(hx, hy); c.rotate(a - 1.2);
    c.fillStyle = fl ? '#ffffff' : '#7a5a34'; c.fillRect(-2, -22, 3, 30);
    poly(c, [-6, 8, 5, 8, 4, 18, -0.5, 21, -5, 18], fl ? '#ffffff' : '#9aa2ac');
    c.restore();
  } else if (z.type === 'breaker') drawWreckingBall(c, hx, hy, Math.sin(G.t * 2.2 + z.phase) * 0.35 - a * 0.5, 7);   // js/fortart.js
  else if (z.type === 'mummy') mummyStrip(c, hx - 1, hy + 2, z, 4, fl);   // a loose end of bandage dangling from the hand
  else if (z.type === 'mummyking') mummyStaff(c, hx, hy, z, fl);
  else if (z.type === 'climber') { iceAxe(c, hx, hy, a - 1.5, fl); circle(c, hx, hy, 3.1 * bw, fl ? '#ffffff' : z.skin); }   // an ice axe in its fist
  else if (z.type === 'lumberjack') {   // a big woodcutter's axe: resting on the shoulder, swung blade-first in a chop
    const k = lumberSwing(z);
    c.save(); c.translate(hx, hy); c.rotate(a - (k >= 0 ? lerp(1.55, 0.35, clamp((k - 0.3) / 0.5, 0, 1)) : 1.55));
    fillRR(c, -7, -1.7, 38, 3.4, 1.5, fl ? '#ffffff' : '#8a5a2e');
    c.fillStyle = fl ? '#ffffff' : '#6a4422'; c.fillRect(-7, -1.7, 6, 3.4);
    poly(c, [26, -4, 33, -4, 33, 3, 26, 3], fl ? '#ffffff' : '#4e535c');
    poly(c, [26, 3, 33, 3, 38, 13, 21, 13], fl ? '#ffffff' : '#b8bec8');
    if (!fl) { c.strokeStyle = '#f4f6fa'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(21.5, 12.4); c.lineTo(37.5, 12.4); c.stroke(); }
    c.restore();
  }
}
// A Lumberjack's chop: how far through it is (0 = axe going up, 0.4 = over the head, 1 = blade down), or -1 when not chopping.
const lumberSwing = z => (z.atkAnim > 0 && !z.dead ? 1 - z.atkAnim / 0.35 : -1);
// A big round cartoon bomb with a fuse. lit = the fuse is burning down fast (and it flashes red).
function drawBombieBomb(c, x, y, lit, fl) {
  const r = 11, blink = lit && Math.floor(G.t * 14) % 2;
  circle(c, x, y, r + 1.4, fl ? '#ffffff' : '#8a8a9a');   // a light edge so it shows up in the dark
  circle(c, x, y, r, fl ? '#ffffff' : blink ? '#c82a1a' : '#24242e');
  circle(c, x - 3, y - 3, 2.6, 'rgba(255,255,255,0.35)');
  fillRR(c, x - 3, y - r - 3, 6, 4, 1, fl ? '#eeeeee' : '#5a5a66');
  c.strokeStyle = '#c8a870'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y - r - 3); c.quadraticCurveTo(x + 3, y - r - 9, x + 7, y - r - 8); c.stroke();
  const sx = x + 7, sy = y - r - 8, n = lit ? 7 : 4, len = lit ? 7 : 4;   // the spark at the end of the fuse
  c.globalCompositeOperation = 'lighter';
  circle(c, sx, sy, lit ? 4 : 2.5, 'rgba(255,200,80,0.6)');
  c.strokeStyle = '#ffe680'; c.lineWidth = 1; c.beginPath();
  for (let i = 0; i < n; i++) { const an = G.t * 9 + i * (Math.PI * 2 / n), l = len * (0.6 + 0.4 * Math.sin(G.t * 40 + i)); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(an) * l, sy + Math.sin(an) * l); }
  c.stroke();
  c.globalCompositeOperation = 'source-over';
}
// Bricks, tin cans and old boots, centred on (0, 0). The Junk Thrower throws them (G.shots, js/bosses.js).
function drawJunk(c, kind) {
  if (kind === 'brick') {
    fillRR(c, -9, -5, 18, 10, 1.5, '#b05a42');
    c.strokeStyle = '#7a3a2a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-9, 0); c.lineTo(9, 0); c.moveTo(-2, -5); c.lineTo(-2, 0); c.moveTo(4, 0); c.lineTo(4, 5); c.stroke();
  } else if (kind === 'can') {
    fillRR(c, -5, -8, 10, 16, 2, '#b8bcc8'); c.fillStyle = '#d8402f'; c.fillRect(-5, -4, 10, 7);
    c.fillStyle = '#ffffff'; c.fillRect(-3, -1.5, 6, 1.5); c.fillStyle = '#8a8e98'; c.fillRect(-5, -8, 10, 1.5);
  } else {   // an old boot
    fillRR(c, -6, -9, 9, 15, 2, '#5a3a24'); fillRR(c, -6, 2, 16, 6, 3, '#5a3a24');
    c.fillStyle = '#2a1a10'; c.fillRect(-6, 6, 16, 2.4);
    c.strokeStyle = '#c8b890'; c.lineWidth = 0.8; c.beginPath(); for (let y = -6; y < 2; y += 3) { c.moveTo(-3, y); c.lineTo(2, y + 1); } c.stroke();
  }
}
// The riot shield, in front of the zombie (in its facing frame, feet at 0). It cracks as it takes hits.
function drawRiotShield(c, z) {
  if (z.type === 'juggernaut' || z.type === 'deepdiver') return;   // a Juggernaut's shield is its armored suit (juggerSuit), a Deep-Sea Diver's is his brass helmet (deepHelmet)
  const k = clamp(z.shield / (z.maxShield || 1), 0, 1), fl = z.shieldFlash > 0;
  const x = 12, top = -60, h = 56, w = 9;
  fillRR(c, x, top, w, h, 3, fl ? 'rgba(255,255,255,0.9)' : 'rgba(150,190,225,0.55)');
  c.strokeStyle = fl ? '#ffffff' : '#2a3450'; c.lineWidth = 1.6; rr(c, x, top, w, h, 3); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(x + 1.5, top + 10, w - 3, 3);   // a white band
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(x + 1.5, top + 3, 1.6, h - 6);  // shine
  c.strokeStyle = 'rgba(30,40,60,0.85)'; c.lineWidth = 0.9; c.beginPath();
  if (k < 0.7) { c.moveTo(x + 2, top + 22); c.lineTo(x + 5, top + 28); c.lineTo(x + 3, top + 34); c.lineTo(x + 7, top + 40); }
  if (k < 0.4) { c.moveTo(x + 7, top + 6); c.lineTo(x + 4, top + 14); c.lineTo(x + 7, top + 20); c.moveTo(x + 5, top + 28); c.lineTo(x + 8, top + 31); c.moveTo(x + 3, top + 34); c.lineTo(x + 1, top + 48); }
  c.stroke();
}
// A zombie bat (facing right, feet at 0). pose 2 = swooping down.
function drawBat(c, z, k, atk) {
  const flap = z.dead ? -0.2 : Math.sin(z.walkT * 1.7), dive = z.pose === 2;
  c.translate(0, -10); c.rotate(dive ? 0.45 : z.dead ? 0 : Math.sin(G.t * 9 + z.phase) * 0.08);
  const wing = (col, amp, off) => {   // a leathery wing: + = up, - = down
    const f = flap * amp + off;
    c.fillStyle = col; c.beginPath();
    c.moveTo(3, -1); c.lineTo(-1, -15 * f - 1); c.lineTo(-14, -12 * f - 3);
    c.quadraticCurveTo(-11, -6 * f, -9, -3 * f);
    c.quadraticCurveTo(-7, -3 * f, -6, -0.5 * f + 1);
    c.quadraticCurveTo(-3, -0.5 * f, -1, 2);
    c.closePath(); c.fill();
  };
  wing(k.dark, 0.9, 0.1);
  c.fillStyle = k.fur; c.beginPath(); c.ellipse(0, 0, 7, 4.5, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = k.fl ? '#ffffff' : z.shirt; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-4, 0.5); c.lineTo(3, 0.5); c.stroke();   // bones showing
  circle(c, 6, -2, 4, k.fur);
  poly(c, [3.5, -4, 4, -10, 6.5, -5], k.fur); poly(c, [6.5, -5, 8.5, -10, 9, -4], k.fur);   // big ears
  c.fillStyle = '#f0ead8'; poly(c, [7, 1, 7.8, 3.6, 8.6, 1]); poly(c, [8.8, 1, 9.4, 3.2, 10, 1]);   // fangs
  c.fillStyle = '#1a0a0a'; c.fillRect(7, 0.4, 3.4, 0.9 + atk * 1.5);
  zEye(c, 7.5, -2.6, 1.1, z.eye, z.dead);
  c.strokeStyle = k.fl ? '#ffffff' : '#5a4a50'; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, 3); c.lineTo(-8, 6); c.moveTo(-3, 3.5); c.lineTo(-5, 7); c.stroke();   // little feet
  wing(k.fur, 1, 0);
}
// A slime blob (facing right, feet at 0): squashed flat on the floor, stretched tall in the air, wobbling.
// The Sludge Monster has junk floating inside it. pose 1 = about to spit goo.
function drawSlimeBlob(c, z, k, atk) {
  const boss = z.T.boss, air = !z.onGround && !z.dead, ph = G.t * 5 + z.phase;
  const sq = air ? 0.84 : 1.1 + Math.sin(ph) * 0.05, rx = 21 * sq, hh = 36 / sq;
  const body = (r, h, col) => {
    c.fillStyle = col; c.beginPath(); c.moveTo(-r, 0);
    c.bezierCurveTo(-r * 1.08, -h * 0.72, -r * 0.55, -h, 0, -h);
    c.bezierCurveTo(r * 0.55, -h, r * 1.08, -h * 0.72, r, 0);
    for (let i = 0; i <= 6; i++) { const x = r - (i / 6) * 2 * r; c.lineTo(x, i % 2 ? 2.2 : 0); }   // a drippy bottom edge
    c.closePath(); c.fill();
  };
  const lava = z.type === 'ember', see = lava ? 1 : 0.92;   // a Magma Blob (v0.17) is molten lava, not see-through goo
  c.globalAlpha *= see;
  body(rx, hh, k.fl ? '#ffffff' : z.dark);
  body(rx - 1.6, hh - 1.6, k.fur);
  c.globalAlpha /= see;
  if (lava && !k.fl) emberCrust(c, z, rx, hh);   // a white-hot heart, a dark crust on top with glowing cracks, little flames
  else if (!k.fl) {
    c.fillStyle = z.shirt; c.globalAlpha *= 0.35; c.beginPath(); c.ellipse(-2, -hh * 0.38, rx * 0.5, hh * 0.28, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha /= 0.35;   // a dark core
    if (boss) {   // junk floating inside: an old boot, a fish skeleton and a tyre
      c.globalAlpha *= 0.6;
      fillRR(c, -14, -16, 5, 7, 1, '#4a3020'); fillRR(c, -14, -11, 8, 3, 1.5, '#4a3020');
      c.strokeStyle = '#e8e0c8'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-6, -27); c.lineTo(4, -27);
      for (let x = -4; x < 3; x += 2) { c.moveTo(x, -29); c.lineTo(x, -25); } c.stroke();
      poly(c, [4, -27, 7, -29.5, 7, -24.5], '#e8e0c8');
      c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.6; c.beginPath(); c.arc(9, -12, 3.2, 0, Math.PI * 2); c.stroke();
      c.globalAlpha /= 0.6;
    }
    c.fillStyle = 'rgba(255,255,255,0.35)';   // bubbles rising inside, and a shine
    for (let i = 0; i < 3; i++) { const u = (G.t * 0.5 + i / 3 + z.phase) % 1; circle(c, -rx * 0.5 + i * rx * 0.45, -hh * (0.1 + u * 0.6), 1 + i * 0.4); }
    c.beginPath(); c.ellipse(-rx * 0.45, -hh * 0.7, rx * 0.18, hh * 0.1, -0.6, 0, Math.PI * 2); c.fill();
  }
  const ey = -hh * 0.62;   // two goggly eyes (one bigger), and a gooey grin
  for (const [ex, er] of [[4, 4.2], [12, 3.2]]) {
    circle(c, ex, ey, er, k.fl ? '#ffffff' : lava ? z.eye : '#f4fff0');
    if (z.dead) zEye(c, ex, ey, er * 0.4, '#1a1a1a', true);
    else circle(c, ex + 1.2, ey + 0.6, er * 0.45, '#1a1a1a');
  }
  const open = z.dead ? 0.5 : Math.max(atk, z.pose === 1 ? 1 : 0.25);
  c.fillStyle = lava ? '#3a0804' : '#1a3a10'; c.beginPath(); c.ellipse(9, -hh * 0.32, 6, 1.5 + open * 4, 0.1, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#f0ead8'; for (const tx of [5, 8, 11]) poly(c, [tx, -hh * 0.32 - 1.5 - open * 3.5, tx + 1.2, -hh * 0.32 + 0.5 - open * 2, tx + 2.4, -hh * 0.32 - 1.5 - open * 3.5]);
  if (z.pose === 1 && boss && !z.dead) { circle(c, 9, -hh * 0.32, 3.4, '#9acd32'); circle(c, 8, -hh * 0.32 - 1, 1.2, '#e0ff9a'); }
}

// ---- The Desert Fort's mummies (v0.4) ------------------------------------------------------------------
// The Mummy and the Mummy King (stats in ZTYPES, js/zombies.js). Their skin, shirt and pants colours are all bandage colours,
// so drawZombie draws a bandage-coloured zombie and these add the wraps, the loose ends, and the King's gold.
// A loose bandage end, from (x, y), fluttering in the wind. n = how many bits long.
function mummyStrip(c, x, y, z, n, fl, dx = -1) {
  const ph = G.t * 5 + z.phase;
  c.strokeStyle = fl ? '#ffffff' : z.skin; c.lineWidth = 2.6; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(x, y);
  for (let i = 1; i <= n; i++) c.lineTo(x + dx * i * 2.2 + Math.sin(ph + i) * 0.8, y + i * 2.4 + Math.sin(ph + i * 0.9) * (0.4 + i * 0.35));
  c.stroke(); c.lineCap = 'butt'; c.lineJoin = 'miter';
}
// In the body's frame (gearBody): bandages wound across the chest, dark rot showing in the gaps, and a strip off the waist.
function mummyWraps(c, z, tw) {
  const dk = shade(z.shirt, -0.32), lt = shade(z.shirt, 0.2), king = z.type === 'mummyking';
  c.lineWidth = 1.4; c.strokeStyle = dk; c.beginPath();
  for (let i = 0; i < 6; i++) { const y = -23 + i * 4.2; c.moveTo(-tw, y + 1.6); c.lineTo(tw, y - 1.6 + (i % 2) * 0.8); }
  c.stroke();
  c.lineWidth = 0.8; c.strokeStyle = lt; c.beginPath();
  for (let i = 0; i < 5; i++) { const y = -21.6 + i * 4.2; c.moveTo(-tw, y + 1.6); c.lineTo(tw * 0.7, y - 0.9); }
  c.stroke();
  c.fillStyle = 'rgba(46,30,18,0.75)';   // gaps where the rot shows through
  for (const [gx, gy, gw] of [[-0.45, -15, 3], [0.5, -7.5, 2.4], [0.05, -20.5, 2]]) { c.beginPath(); c.ellipse(tw * gx, gy, gw, 1.2, -0.25, 0, Math.PI * 2); c.fill(); }
  mummyStrip(c, -tw + 1, -4, z, 5, false);
  if (king) {   // a broad gold collar with turquoise stripes and a green gem
    c.fillStyle = '#e8b830'; c.beginPath(); c.moveTo(-tw - 1, -26.5); c.lineTo(tw + 1, -26.5); c.lineTo(tw * 0.9, -20);
    c.quadraticCurveTo(0, -12, -tw * 0.9, -20); c.closePath(); c.fill();
    c.strokeStyle = '#2a9a8e'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-tw * 0.85, -23.5); c.quadraticCurveTo(0, -17.5, tw * 0.85, -23.5); c.stroke();
    c.strokeStyle = '#a87818'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-tw * 0.9, -20); c.quadraticCurveTo(0, -12, tw * 0.9, -20); c.stroke();
    circle(c, 0, -17.2, 2.3, '#2ad890'); circle(c, -0.6, -17.9, 0.8, '#d8fff0');
  }
}
// In the head's frame (gearHead): bands over the top and the jaw, a dark gap with the eyes glowing in it, a loose end behind.
function mummyHead(c, z, fl) {
  const band = fl ? '#ffffff' : z.skin, dk = fl ? '#e4e4e4' : shade(z.skin, -0.32), king = z.type === 'mummyking';
  mummyStrip(c, -7.5, -5, z, 4, fl);
  c.save(); rr(c, -8, -9, 17, 18, 7); c.clip();
  c.fillStyle = band; c.fillRect(-9, -10, 20, 5.2); c.fillRect(-9, 1.4, 20, 9); c.fillRect(-9, -10, 6.5, 20);
  c.strokeStyle = dk; c.lineWidth = 1.1; c.beginPath();
  for (const y of [-7.2, 3.4, 6.4]) { c.moveTo(-9, y + 1.3); c.lineTo(11, y - 1.3); }
  c.moveTo(-2.6, -10); c.lineTo(-3.6, 10);
  c.stroke();
  c.fillStyle = fl ? '#d8d8d8' : 'rgba(34,22,14,0.92)'; c.fillRect(-2.4, -4.8, 12, 5.8);   // the gap
  c.restore();
  if (!z.dead && !fl) {
    const ga = c.globalAlpha;
    c.globalAlpha = ga * 0.45; circle(c, 5.5, -1.9, 3.2, z.eye); circle(c, 1, -2.1, 2.6, z.eye);
    c.globalAlpha = ga; circle(c, 5.5, -1.9, 1.5, z.eye); circle(c, 1, -2.1, 1.2, z.eye);
  }
  if (king) {   // a gold crown with three points and a glowing green gem
    const gold = fl ? '#ffffff' : '#f0c030', dg = fl ? '#e8e8e8' : '#b8861a';
    poly(c, [-9.5, -8, -9.5, -12, -8, -19, -5.5, -12, -1.5, -22, 2.5, -12, 7.5, -19, 10.5, -12, 10.5, -8], gold);
    c.fillStyle = dg; c.fillRect(-9.5, -9.5, 20, 1.5);
    c.fillStyle = gold; for (const [px, py] of [[-8, -19], [-1.5, -22], [7.5, -19]]) circle(c, px, py, 1.3);
    if (!fl) {
      c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0.5, -12.5, 8, '80,255,170', 0.55); c.restore();
      circle(c, 0.5, -12.5, 2.2, '#2ad890'); circle(c, -0.2, -13.2, 0.8, '#e0fff2');
    }
  }
}
// The Mummy King's staff, held at (x, y): dark wood with gold bands and a green orb on top that blazes while he raises mummies.
function mummyStaff(c, x, y, z, fl) {
  const raising = z.pose === 1 && !z.dead, gold = fl ? '#ffffff' : '#e8b830';
  c.save(); c.translate(x, y); c.rotate(-0.06);
  fillRR(c, -1.5, -36, 3, 52, 1.4, fl ? '#ffffff' : '#5a3a1e');
  c.fillStyle = gold; for (const by of [-30, -14, 8]) c.fillRect(-2, by, 4, 2.2);
  poly(c, [-4.5, -36, -3, -41, 0, -38, 3, -41, 4.5, -36], gold);   // a claw holding the orb
  if (!fl) {
    const pulse = raising ? 0.75 + Math.sin(G.t * 14) * 0.2 : 0.3 + Math.sin(G.t * 3 + z.phase) * 0.08;
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -43, raising ? 30 : 11, '90,255,180', pulse);
    if (raising) for (let i = 0; i < 6; i++) {   // green sparks whirling round the orb
      const a = G.t * 4 + i * 1.047, r = 9 + Math.sin(G.t * 7 + i) * 2.5;
      circle(c, Math.cos(a) * r, -43 + Math.sin(a) * r * 0.8, 1.3, '#9affd0');
    }
    c.restore();
  }
  circle(c, 0, -43, 4.6, fl ? '#ffffff' : raising ? '#8affc8' : '#2ad890');
  if (!fl) circle(c, -1.4, -44.6, 1.4, '#eafff6');
  c.restore();
}

// ---- The Paratrooper (Military Base) ------------------------------------------------------------
// Camouflage blotches on the jacket (body frame: x forwards, y up from the hips, tw = half the body's width).
function paraCamo(c, tw) {
  c.save(); c.beginPath(); c.rect(-tw, -26, tw * 2, 27); c.clip();
  for (const [bx, by, rx, ry, col] of [[-0.6, -21, 4, 2.6, '#3a4626'], [0.3, -16, 4.5, 2.4, '#7a7a52'], [-0.2, -9, 3.6, 2.2, '#2e3622'], [0.75, -23, 3, 2, '#2e3622'],
    [-0.8, -12, 3, 2.4, '#7a7a52'], [0.55, -3, 4, 2, '#3a4626'], [-0.45, -2, 3, 1.8, '#7a7a52']]) {
    c.fillStyle = col; c.beginPath(); c.ellipse(bx * tw, by, rx, ry, bx * 1.3, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}
// The parachute, drawn before the zombie in its own frame (feet at (0, 0), facing right): a torn old canopy with
// olive and khaki panels, swaying gently, and lines down to the raised hand and the harness.
function drawParachute(c, z, fl) {
  const sway = Math.sin(G.t * 1.6 + z.phase) * 0.07, hand = [-8, -66], back = [-2, -49];
  c.save(); c.translate(hand[0], hand[1]); c.rotate(sway); c.translate(-hand[0], -hand[1]);
  const cx = -4, top = -152, rim = -116, hw = 62, n = 6;
  const rimPt = i => { const u = i / n, a = Math.PI + u * Math.PI; return [cx + Math.cos(a) * hw, rim + Math.sin(a) * 6]; };
  c.strokeStyle = fl ? '#ffffff' : 'rgba(40,40,30,0.75)'; c.lineWidth = 0.9; c.beginPath();   // the lines
  for (let i = 0; i <= n; i++) { const [px, py] = rimPt(i), to = i < n / 2 ? back : hand; c.moveTo(px, py); c.lineTo(to[0], to[1]); }
  c.stroke();
  for (let i = 0; i < n; i++) {   // the panels: a dome cut into slices, each with a scalloped bottom edge
    const a0 = Math.PI + (i / n) * Math.PI, a1 = Math.PI + ((i + 1) / n) * Math.PI;
    const [x0, y0] = rimPt(i), [x1, y1] = rimPt(i + 1);
    c.fillStyle = fl ? '#ffffff' : i % 2 ? '#a89a6a' : '#66764a';
    c.beginPath(); c.moveTo(cx, top + 4);
    c.quadraticCurveTo(cx + Math.cos(a0) * hw * 1.02, top + 2 + (rim - top) * 0.12 - Math.sin(a0) * 2, x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 7, x1, y1);
    c.quadraticCurveTo(cx + Math.cos(a1) * hw * 1.02, top + 2 + (rim - top) * 0.12 - Math.sin(a1) * 2, cx, top + 4);
    c.fill();
  }
  if (!fl) {
    c.strokeStyle = 'rgba(30,34,20,0.45)'; c.lineWidth = 1; c.beginPath();   // seams
    for (let i = 1; i < n; i++) { const a = Math.PI + (i / n) * Math.PI, [px, py] = rimPt(i); c.moveTo(cx, top + 4); c.quadraticCurveTo(cx + Math.cos(a) * hw * 1.02, top + 2 + (rim - top) * 0.12, px, py); }
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.ellipse(cx - 18, top + 14, 20, 5, -0.25, 0, Math.PI * 2); c.fill();   // shine
    c.fillStyle = '#1a1c14';   // holes and a tear (it's a zombie's parachute)
    c.beginPath(); c.ellipse(cx + 22, top + 20, 4, 2.6, 0.3, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(cx - 34, top + 26, 2.6, 1.8, 0, 0, Math.PI * 2); c.fill();
    poly(c, [cx + 40, rim - 2, cx + 44, rim - 14, cx + 47, rim - 6, cx + 51, rim - 12, cx + 50, rim + 1], '#1a1c14');
    fillRR(c, cx - 8, top + 15, 10, 8, 1, '#8a7a4a'); c.strokeStyle = '#3a3420'; c.lineWidth = 0.7; c.strokeRect(cx - 8, top + 15, 10, 8);   // a patch
  }
  c.restore();
}

// ---- The Juggernaut (v0.13, Military Base) ------------------------------------------------------------------------
// A giant zombie in a heavy armored bomb-disposal suit: thick olive plates on its chest, belly, shoulder and thighs, a
// big padded collar, a cooling pack on its back, and a round heavy helmet with a narrow dark visor slit, the eyes
// glowing behind it. The front plates are its shield (z.shield, shieldHit above): whole, they shine (and flash white on
// a hit); under half, they're cracked and dented; broken (shield 0), the chest plate hangs off by one strap with the
// rotten chest showing, the shoulder plate is torn off and the visor is smashed. Only a type WITH a shield looks broken
// (a Wi-Fi guest gets shield 0 for every zombie, with maxShield 1).
// How much armor is left: 2 = whole, 1 = cracked (under half), 0 = broken off.
function juggerArmor(z) { return !z.T.shield ? 2 : !(z.shield > 0) ? 0 : z.shield < (z.maxShield || 1) * 0.5 ? 1 : 2; }
function juggerCols(z, fl) {   // the suit's colours (all white while it flashes on a hit)
  const W = col => (fl ? '#ffffff' : col);
  return { suit: W(z.shirt), dk: W(shade(z.shirt, -0.38)), plate: W(shade(z.shirt, 0.32)), edge: W(shade(z.shirt, -0.6)), pad: W('#e2d6a4'), skin: W(z.skin) };
}
function juggerCrack(c, pts, fl) {
  if (fl) return;
  c.strokeStyle = 'rgba(16,20,12,0.9)'; c.lineWidth = 1; c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.stroke();
}
// In the body's frame (gearBody): the far sleeve, the back pack, thigh plates, the collar and the front plates.
function juggerSuit(c, z, tw, fl) {
  const st = juggerArmor(z), K = juggerCols(z, fl), bw = tw / 9, hit = !fl && z.shieldFlash > 0 && st > 0;
  const atk = z.atkAnim > 0 ? Math.sin((1 - z.atkAnim / 0.35) * Math.PI) : 0;
  const walk = z.dead ? 0 : Math.sin(z.walkT), bodyA = 0.08 + Math.sin(G.t * 2 + z.phase) * 0.03;
  const x0 = -tw * 0.3, x1 = tw + 4.5;   // the front plates stick out past the body
  if (tw < 17) {   // the far arm's padded sleeve (only the part in front of the body shows)
    c.save(); c.translate(-bw, -21); c.rotate(-0.04 + Math.sin(z.walkT + 1) * 0.08 - atk * 0.9);
    fillRR(c, tw + 1, -5.5 * bw, 18 - tw, 11 * bw, 4, K.dk); fillRR(c, 15.5, -5.2 * bw, 3.5, 10.4 * bw, 1.5, K.edge);
    c.restore();
  }
  if (!fl) { c.strokeStyle = '#1e2218'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-tw - 3, -24); c.quadraticCurveTo(-tw - 6, -34, -3, -36); c.stroke(); }   // the air hose to the helmet
  fillRR(c, -tw - 6.5, -25, 8, 18, 3, K.dk);   // the cooling pack on its back, with vents
  if (!fl) { c.fillStyle = 'rgba(0,0,0,0.35)'; for (const y of [-21, -17.5, -14]) c.fillRect(-tw - 5, y, 5, 1.2); }
  [[-3 * bw, walk * 0.45, K.dk, 0], [3 * bw, -walk * 0.45, K.plate, 1]].forEach(([hx, la, col, near]) => {   // padded thigh plates (they swing with the legs)
    c.save(); c.translate(hx, -1); c.rotate(la - bodyA);
    const w = 9.2 * bw + 1.5;
    fillRR(c, -w / 2, 1.5, w, 12.5, 3.5, col);
    if (!fl) {
      c.strokeStyle = K.edge; c.lineWidth = 0.9; rr(c, -w / 2, 1.5, w, 12.5, 3.5); c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-w / 2 + 1, 7.5, w - 2, 1.1);
      if (near) { c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(-w / 2 + 1.5, 3, 1.5, 8); }
    }
    if (near && st < 2) juggerCrack(c, [[-2, 2], [0, 5], [-1.5, 8], [1, 11]], fl);
    if (near && hit) fillRR(c, -w / 2, 1.5, w, 12.5, 3.5, 'rgba(255,255,255,0.6)');
    c.restore();
  });
  fillRR(c, -tw - 2.5, -31, tw * 2 + 5, 9, 4.5, K.dk);   // the big padded collar (the helmet sits down in it)
  if (!fl) { c.strokeStyle = K.edge; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-tw - 1, -26.5); c.lineTo(tw + 2, -26.5); c.stroke(); }
  if (st > 0) {   // the chest plate and the belly plate
    fillRR(c, x0, -27, x1 - x0, 18.5, 5.5, K.plate);
    fillRR(c, x0 + 0.5, -8, x1 - x0 - 1, 8.5, 3.5, K.plate);
    if (!fl) {
      c.strokeStyle = K.edge; c.lineWidth = 1.1; rr(c, x0, -27, x1 - x0, 18.5, 5.5); c.stroke(); rr(c, x0 + 0.5, -8, x1 - x0 - 1, 8.5, 3.5); c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x0 + 1.5, -19.5, x1 - x0 - 3, 1.1);   // a quilted seam
      c.fillStyle = K.dk; c.fillRect(x0, -14.2, x1 - x0, 2.8);   // a strap with a buckle
      fillRR(c, x1 - 6, -15, 3.8, 4.3, 0.8, '#c8b070');
      for (const [x, y] of [[x0 + 2.4, -24.6], [x1 - 2.4, -24.6], [x0 + 2.4, -4], [x1 - 2.6, -4]]) circle(c, x, y, 0.85, K.edge);   // rivets
      fillRR(c, x0 + 2.5, -25.6, (x1 - x0) * 0.5, 2, 1, 'rgba(255,255,255,0.35)');   // shiny
      circle(c, x1 - 4, -22, 1.1, 'rgba(255,255,255,0.5)');
      c.fillStyle = '#d8b030'; for (let i = 0; i < 3; i++) poly(c, [x0 + 3 + i * 4, -1, x0 + 5 + i * 4, -1, x0 + 7 + i * 4, -6.5, x0 + 5 + i * 4, -6.5]);   // warning stripes
    }
    if (st === 1) {   // cracked and dented
      if (!fl) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(x1 - 6, -21, 3, 2.2, 0.3, 0, Math.PI * 2); c.fill(); }
      juggerCrack(c, [[x1 - 6, -21], [x1 - 9, -17], [x1 - 7.5, -13], [x1 - 11, -9]], fl);
      juggerCrack(c, [[x1 - 6, -21], [x1 - 2, -18.5]], fl);
      juggerCrack(c, [[x0 + 3, -26], [x0 + 5.5, -22], [x0 + 3.5, -19]], fl);
      juggerCrack(c, [[x0 + 6, -8], [x0 + 8, -4], [x0 + 6.5, -1]], fl);
    }
    if (hit) { c.fillStyle = 'rgba(255,255,255,0.6)'; rr(c, x0, -27, x1 - x0, 18.5, 5.5); c.fill(); rr(c, x0 + 0.5, -8, x1 - x0 - 1, 8.5, 3.5); c.fill(); }   // CLANG
  } else {   // broken: a ragged hole in the suit with the rotten chest showing, torn padding round it
    const hole = [x0 + 1, -24, x0 + 5, -26.5, x0 + 9, -24.5, x1 - 4, -26.5, x1 - 1, -21, x1, -14, x1 - 2, -6, x1 - 6, -2.5, x0 + 6, -4, x0 + 1.5, -1.5, x0, -9, x0 + 1.5, -16];
    poly(c, hole, K.skin);
    if (!fl) {
      c.save(); poly(c, hole); c.clip();
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(x0, -27, 4, 27);
      c.strokeStyle = '#ece2c8'; c.lineWidth = 1.5; c.beginPath();   // ribs
      for (let i = 0; i < 4; i++) { const y = -22 + i * 4.2; c.moveTo(x0 + 2, y); c.quadraticCurveTo(tw * 0.4, y + 2.4, x1 - 1, y - 0.5); }
      c.stroke();
      c.fillStyle = 'rgba(120,170,70,0.85)'; c.beginPath(); c.ellipse(tw * 0.55, -7, 3.6, 2.4, 0.3, 0, Math.PI * 2); c.fill();   // a rotten patch with stitches
      c.strokeStyle = 'rgba(20,12,16,0.8)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(tw * 0.55 - 3.4, -7); c.lineTo(tw * 0.55 + 3.4, -7);
      for (const dx of [-1.8, 0, 1.8]) { c.moveTo(tw * 0.55 + dx - 0.8, -9); c.lineTo(tw * 0.55 + dx + 0.8, -5); }
      c.stroke();
      c.restore();
      for (let i = 0; i < hole.length; i += 4) circle(c, hole[i], hole[i + 1], 1.1 + (i % 8 ? 0.4 : 0), K.pad);   // torn padding
    }
    // the chest plate, hanging off the belt by one strap and swinging
    c.save(); c.translate(x1 - 2, -7); c.rotate(-0.35 + (z.dead ? 0.5 : Math.sin(G.t * 2.6 + z.phase) * 0.16));
    if (!fl) { c.strokeStyle = K.dk; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -1); c.lineTo(1, 2.5); c.stroke(); }
    fillRR(c, -1.5, 2, 9, 14, 3, K.plate);
    if (!fl) { c.strokeStyle = K.edge; c.lineWidth = 1; rr(c, -1.5, 2, 9, 14, 3); c.stroke(); }
    juggerCrack(c, [[1, 3], [3.5, 7], [2, 10], [5, 14]], fl);
    c.restore();
  }
}
// In the head's frame (gearHead): a round heavy helmet with a face plate and a narrow dark visor slit, eyes glowing in it.
function juggerHelmet(c, z, fl) {
  const st = juggerArmor(z), K = juggerCols(z, fl), ga = c.globalAlpha, hit = !fl && z.shieldFlash > 0 && st > 0;
  circle(c, 0.5, -1.5, 12.8, fl ? '#ffffff' : shade(z.shirt, 0.12));   // the helmet, right over the head
  if (!fl) {
    c.save(); c.beginPath(); c.arc(0.5, -1.5, 12.8, 0, Math.PI * 2); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(1, 9, 14, 6, 0, 0, Math.PI * 2); c.fill();   // shady underneath
    c.restore();
    c.strokeStyle = K.edge; c.lineWidth = 1.1; c.beginPath(); c.arc(0.5, -1.5, 12.8, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = K.dk; c.lineWidth = 2.6; c.beginPath(); c.arc(0.5, -1.5, 9.8, Math.PI * 1.08, Math.PI * 1.62); c.stroke();   // a ridge over the top
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-4.5, -10, 4.6, 1.8, -0.55, 0, Math.PI * 2); c.fill();   // shine
    fillRR(c, -9, -1.5, 6, 6.5, 1.8, K.dk); c.fillStyle = K.edge; for (const y of [0, 2, 4]) c.fillRect(-8, y - 0.2, 4, 0.9);   // a vent where the air hose plugs in
  }
  fillRR(c, 2.5, -10, 11.5, 18.5, 5, K.plate);   // the face plate...
  if (!fl) {
    c.strokeStyle = K.edge; c.lineWidth = 1; rr(c, 2.5, -10, 11.5, 18.5, 5); c.stroke();
    for (const [x, y] of [[4.5, -8], [12, -8], [4.5, 6.5]]) circle(c, x, y, 0.7, K.edge);   // bolts
    c.fillStyle = 'rgba(0,0,0,0.45)'; for (const x of [8, 10, 12]) c.fillRect(x, 4, 1, 3);   // breathing holes
  }
  fillRR(c, 3, -5.4, 11, 4.8, 2, fl ? '#ffffff' : '#0b0e0b');   // ...and the narrow visor slit
  if (!fl) {
    if (z.dead) { zEye(c, 7.5, -3, 1.3, z.eye, true); zEye(c, 11.5, -3.1, 1.1, z.eye, true); }
    else {   // the eyes glowing in the dark behind it
      c.globalAlpha = ga * 0.5; circle(c, 7.5, -3, 3, z.eye); circle(c, 11.5, -3.1, 2.5, z.eye);
      c.globalAlpha = ga; circle(c, 7.5, -3, 1.4, z.eye); circle(c, 11.5, -3.1, 1.15, z.eye);
    }
    c.fillStyle = 'rgba(170,220,255,0.3)'; c.fillRect(4, -5, 9, 0.9);   // a glint on the glass
  }
  if (st === 1) juggerCrack(c, [[9, -10], [7.5, -7.5], [9.5, -5.4]], fl);
  if (st === 0) {   // smashed: the bottom of the face plate is gone and the rotten jaw shows
    poly(c, [2.6, 1, 5, -0.6, 7, 1.4, 9.5, -0.4, 12, 1.6, 14, 0.2, 14, 7, 11, 9.5, 4, 9.5, 2.6, 6], K.skin);
    if (!fl) {
      fillRR(c, 6, 3, 7.5, 3.4, 1.2, '#2a0f12');
      c.fillStyle = '#e8e0c8'; c.fillRect(7, 3, 1.4, 1.4); c.fillRect(10.5, 3, 1.4, 1.4); c.fillRect(8.8, 5, 1.3, 1.4);
      juggerCrack(c, [[5, -0.6], [4, -5.4]], fl); juggerCrack(c, [[12, 1.6], [13, -2], [12.5, -5.4]], fl);
    }
  }
  if (hit) fillRR(c, 2.5, -10, 11.5, 18.5, 5, 'rgba(255,255,255,0.55)');
  fillRR(c, -5, 8.5, 19, 5, 2.5, K.dk);   // the front of the collar, under the chin
}
// After the near arm (gearHand): a thick padded sleeve with a cuff, and a big plate on the shoulder.
function juggerArm(c, z, bw, a, fl) {
  const st = juggerArmor(z), K = juggerCols(z, fl), hit = !fl && z.shieldFlash > 0 && st > 0;
  c.save(); c.translate(2 * bw, -21); c.rotate(a);
  fillRR(c, -4, -5.8 * bw, 23, 11.6 * bw, 5, K.suit);
  if (!fl) { c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.beginPath(); for (const x of [5, 11]) { c.moveTo(x, -5 * bw); c.lineTo(x, 5 * bw); } c.stroke(); }
  fillRR(c, 15.5, -5.4 * bw, 4, 10.8 * bw, 1.6, K.edge);   // the cuff (the zombie hand sticks out of it)
  c.restore();
  c.save(); c.translate(2 * bw - 1.5, -24); c.rotate(a * 0.3);
  if (st > 0) {
    const rx = 6.8 * bw + 0.8, ry = 5.4 * bw + 0.4;
    c.fillStyle = K.plate; c.beginPath(); c.ellipse(0.5, 0, rx, ry, -0.15, 0, Math.PI * 2); c.fill();
    if (!fl) {
      c.strokeStyle = K.edge; c.lineWidth = 1.1; c.stroke();
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1; c.beginPath(); c.ellipse(0.5, 1.5, rx * 0.7, ry * 0.6, -0.15, Math.PI * 0.1, Math.PI * 0.9); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.ellipse(-2.5, -3.5, 3.4, 1.3, -0.35, 0, Math.PI * 2); c.fill();
      for (const [x, y] of [[-4.6, 1.5], [5.6, 0.5]]) circle(c, x, y, 0.8, K.edge);
    }
    if (st === 1) juggerCrack(c, [[2, -6], [0.5, -2.5], [3, 0.5], [1.5, 4]], fl);
    if (hit) { c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.ellipse(0.5, 0, rx, ry, -0.15, 0, Math.PI * 2); c.fill(); }
  } else if (!fl) {   // torn off: padding sticking out, and a strap dangling
    for (const [x, y, r] of [[-3, -2, 2.4], [1, -4, 2.8], [4.5, -1.5, 2.2]]) circle(c, x, y, r, K.pad);
    c.strokeStyle = K.dk; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-2, 2); c.quadraticCurveTo(-4, 6, -3, 10 + Math.sin(G.t * 3 + z.phase)); c.stroke();
  }
  c.restore();
}

// ---- The Zombie Climber (v0.16, Mountain Peak) --------------------------------------------------------------------------
// A zombie mountaineer: a puffy quilted jacket (z.shirt) with a tear and stuffing poking out, a climbing harness with
// carabiners, a coil of rope over the shoulder, a climbing helmet with a headlamp that shines ahead, snow goggles with the
// eyes glowing through them, and an ice axe in its fist. At a wooden or stone wall it climbs straight up the face (pose 4):
// drawClimber below draws that instead of the normal body.
const CLIMB_HELM = ['#f2f2ee', '#5ab0e8', '#f2c21b', '#f2f2ee'], CLIMB_RIM = ['#c4c4bc', '#3a84b8', '#c89810', '#c4c4bc'];   // by shirt colour
const CLIMB_ROPE = '#b8d034';
const CLIMB_COLS = {};   // a darker and a lighter jacket colour, made once per jacket colour
const climbCols = shirt => CLIMB_COLS[shirt] || (CLIMB_COLS[shirt] = { dk: shade(shirt, -0.32), lt: shade(shirt, 0.28) });
// In the body's frame (gearBody; not while it flashes): the puffy jacket, the harness, a coil of rope over the shoulder.
function climberBody(c, z, tw) {
  const K = climbCols(z.shirt);
  fillRR(c, -tw - 1.6, -28, tw * 2 + 3.2, 26.5, 6, z.shirt);   // the puffy jacket (bigger than the body)
  c.fillStyle = K.lt; c.beginPath(); c.rect(-tw, -25.5, tw * 2, 2.2); c.rect(-tw - 1, -18.5, tw * 2 + 2, 2.2); c.rect(-tw - 1, -11.5, tw * 2 + 2, 2.2); c.fill();   // shiny puffs
  c.fillStyle = K.dk; c.beginPath(); c.rect(-tw - 1.5, -21, tw * 2 + 3, 1.4); c.rect(-tw - 1.5, -14, tw * 2 + 3, 1.4); c.rect(-tw - 1.5, -7, tw * 2 + 3, 1.4);   // quilted seams,
  c.rect(tw - 0.6, -27, 1.2, 23); c.rect(-tw + 1, -31, tw * 2 - 1, 5); c.fill();   // the zip and the collar
  c.fillStyle = '#f2eee4'; c.beginPath(); c.arc(-tw * 0.45, -16, 2.2, 0, Math.PI * 2); c.moveTo(-tw * 0.2 + 1.6, -14.4); c.arc(-tw * 0.2, -14.4, 1.6, 0, Math.PI * 2); c.fill();   // stuffing out of a tear
  c.fillStyle = '#26282e'; c.beginPath(); c.rect(-tw - 1.6, -5, tw * 2 + 3.2, 3.6); c.rect(-tw * 0.85, 0, tw * 0.75, 2.6); c.rect(tw * 0.1, 0, tw * 0.8, 2.6); c.fill();   // the harness and its leg loops
  c.fillStyle = '#c8ccd4'; c.fillRect(tw * 0.15, -5.8, 4.4, 5);   // its buckle
  c.lineWidth = 1.1; c.strokeStyle = '#e0b83a'; c.beginPath(); c.ellipse(-tw * 0.5, 0.4, 1.3, 2.3, 0.2, 0, Math.PI * 2); c.stroke();   // a carabiner
  c.lineWidth = 2.6; c.strokeStyle = CLIMB_ROPE; c.beginPath(); c.ellipse(-1.5, -15, 5, 14.5, 0.42, 0, Math.PI * 2); c.stroke();   // the rope
}
// In the head's frame (gearHead): a climbing helmet with a headlamp (it shines ahead), and snow goggles over the eyes.
function climberHead(c, z, fl) {
  const W = fl ? '#ffffff' : null, hi = ((z.ci && z.ci[1]) || 0) % CLIMB_HELM.length, ga = c.globalAlpha;
  c.fillStyle = W || CLIMB_HELM[hi]; c.beginPath(); c.ellipse(0.5, -6.5, 10.5, 8.8, 0, Math.PI, 0); c.fill();   // the helmet
  fillRR(c, -10, -8, 21.5, 2.8, 1.4, W || CLIMB_RIM[hi]);
  if (!fl) { c.fillStyle = '#26282e'; c.fillRect(-10.2, -10.6, 17, 2); }   // the headlamp's strap
  fillRR(c, 6, -13.6, 5.6, 5.6, 1.6, W || '#2e3038'); circle(c, 10.8, -10.8, 2, W || '#fff6b0');   // the headlamp
  if (!z.dead && !fl) {   // its beam
    c.globalAlpha = ga * 0.22; c.fillStyle = '#fff6b0';
    c.beginPath(); c.moveTo(11.5, -13); c.lineTo(34, -21); c.lineTo(34, -1); c.lineTo(11.5, -8.6); c.fill();
    c.globalAlpha = ga;
  }
  if (!fl) { c.fillStyle = '#26282e'; c.fillRect(-8.6, -5.2, 9, 2.2); }   // the goggles' strap
  fillRR(c, -0.8, -6.6, 12.6, 6.4, 3, W || '#1e2026');   // the goggles
  if (fl) return;
  c.fillStyle = '#b8601e'; c.beginPath(); c.arc(2.4, -3.4, 2.5, 0, Math.PI * 2); c.moveTo(10.9, -3.4); c.arc(8.4, -3.4, 2.5, 0, Math.PI * 2); c.fill();   // dark orange lenses
  if (z.dead) { zEye(c, 2.4, -3.4, 1.1, z.eye, true); zEye(c, 8.4, -3.4, 1.1, z.eye, true); }
  else {   // the eyes glowing through them
    c.fillStyle = z.eye; c.globalAlpha = ga * 0.55; c.beginPath(); c.arc(2.4, -3.4, 2.4, 0, Math.PI * 2); c.moveTo(10.8, -3.4); c.arc(8.4, -3.4, 2.4, 0, Math.PI * 2); c.fill();
    c.globalAlpha = ga; c.beginPath(); c.arc(2.4, -3.4, 1.2, 0, Math.PI * 2); c.moveTo(9.6, -3.4); c.arc(8.4, -3.4, 1.2, 0, Math.PI * 2); c.fill();
  }
}
// An ice axe held at (x, y) (the grip), its shaft pointing at angle a from the hand to its head: a pick that curves down
// in front, a flat adze behind, and a spike at the bottom.
function iceAxe(c, x, y, a, fl) {
  c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2);   // now -y runs up the shaft to the head, +x is the pick's side
  c.fillStyle = fl ? '#ffffff' : '#2e3240'; c.fillRect(-1.25, -17, 2.5, 23);   // the shaft
  c.fillStyle = fl ? '#ffffff' : '#c8ccd4'; c.beginPath();
  c.moveTo(-1.3, 6); c.lineTo(1.3, 6); c.lineTo(0, 9.5); c.closePath();   // the spike
  c.moveTo(1, -19.4); c.quadraticCurveTo(8, -18.4, 12.5, -12); c.quadraticCurveTo(7, -15.2, 1, -15.4); c.closePath();   // the pick
  c.rect(-8.5, -19.8, 9.5, 4.4);   // the adze and the head
  c.fill();
  c.restore();
}
// The Zombie Climber climbing a wall (pose 4): drawn INSTEAD of the normal body by drawZombie (js/zombies.js), in its frame
// (feet at (0, 0), facing right, s = z.h / 62). The wall's face is the line x = 0.38 * z.w / s (about +11). It hugs the
// face, swinging its two ice axes into the wall in turn and kicking its crampons in, its rope trailing down below it.
// A planted axe or boot slides down the picture as the zombie goes up, so it stays put on the wall: one climbing cycle
// (2 pi of z.walkT) = CLIMB_CYCLE px up the wall in this frame. Dead (shot off the wall): it lets go, arms flung up.
const CLIMB_CYCLE = 26, CLIMB_PLANT = 0.62, CLIMB_IK = [0, 0, 0, 0];
// A two-part limb from (sx, sy) reaching for (tx, ty), like limbIK (js/creatures.js) but into CLIMB_IK (no new array).
function climbIK(sx, sy, tx, ty, l1, l2, bend) {
  const dx = tx - sx, dy = ty - sy, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.5);
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * bend;
  const ex = sx + Math.cos(a + b) * l1, ey = sy + Math.sin(a + b) * l1, ha = Math.atan2(ty - ey, tx - ex);
  CLIMB_IK[0] = ex; CLIMB_IK[1] = ey; CLIMB_IK[2] = ex + Math.cos(ha) * l2; CLIMB_IK[3] = ey + Math.sin(ha) * l2;
}
function drawClimber(c, z, fl) {
  const s = z.h / 62, wx = 0.38 * z.w / s, dead = z.dead, D = CLIMB_CYCLE * CLIMB_PLANT;
  const skin = fl ? '#ffffff' : z.skin, dark = fl ? '#eeeeee' : z.dark, shirt = fl ? '#ffffff' : z.shirt, pants = fl ? '#eeeeee' : z.pants;
  const K = climbCols(z.shirt), sleeveF = fl ? '#eeeeee' : K.dk, boot = fl ? '#ffffff' : '#2e2a2e', metal = fl ? '#ffffff' : '#c8ccd4';
  const u = ((z.walkT / (Math.PI * 2)) % 1 + 1) % 1, bob = dead ? 0 : Math.sin(z.walkT * 2) * 0.7;
  const bx = -5, by = -26 + bob, tl = dead ? -0.2 : 0.1, ct = Math.cos(tl), st = Math.sin(tl);
  const BX = (x, y) => bx + x * ct - y * st, BY = (x, y) => by + x * st + y * ct;   // the body's frame (y up from the hips)
  // the rope, from the harness down the wall (lying on the ground at the bottom)
  if (!fl) {
    const hang = clamp((groundAt(z.x) - z.y) / s, 0, 60), end = Math.min(hang, 40), sw = dead ? 0 : Math.sin(G.t * 1.7 + z.phase) * 3;
    c.strokeStyle = CLIMB_ROPE; c.lineWidth = 2; c.beginPath(); c.moveTo(BX(-4, -3), BY(-4, -3));
    c.quadraticCurveTo(-15 + sw, (by + end) / 2, -10 + sw * 1.5, end);
    if (hang < 40) c.lineTo(-26, hang);
    c.stroke();
  }
  // An arm with its ice axe. v = how far through its cycle: planted in the wall (sliding down the picture as it climbs),
  // then pulled out, swung back over the shoulder and hacked in again, higher up.
  const arm = (shx, shy, v, near) => {
    let gx, gy, a;
    if (dead) { gx = shx - 6 - (near ? 0 : 5); gy = shy - 20; a = -2.5 - (near ? 0 : 0.3); }
    else if (v < CLIMB_PLANT) { gx = wx - 13.75; gy = -70 + (v / CLIMB_PLANT) * D; a = -1.42; }
    else {
      const w = (v - CLIMB_PLANT) / (1 - CLIMB_PLANT), sm = w * w * (3 - 2 * w);
      gx = wx - 13.75 - Math.sin(Math.PI * w) * 6; gy = -70 + D * (1 - sm); a = -1.42 - 1.5 * (w < 0.7 ? Math.sin(w / 0.7 * Math.PI / 2) : Math.cos((w - 0.7) / 0.3 * Math.PI / 2));
    }
    climbIK(shx, shy, gx, gy, 11.5, 13, -1);
    const ex = CLIMB_IK[0], ey = CLIMB_IK[1], hx = CLIMB_IK[2], hy = CLIMB_IK[3];
    c.beginPath(); capsule(c, shx, shy, ex, ey, 4.2); c.fillStyle = near ? shirt : sleeveF; c.fill();   // the puffy sleeve
    c.beginPath(); capsule(c, ex, ey, hx, hy, 2.9); c.fillStyle = near ? skin : dark; c.fill();          // the forearm
    iceAxe(c, hx, hy, a, fl);
    circle(c, hx, hy, 3.2, near ? skin : dark);   // the fist round the grip
  };
  // A leg with a boot and crampons, its toe spikes kicked into the wall (planted, then lifted and kicked in higher up).
  const leg = (hpx, hpy, v, near) => {
    let ax, ay, ba;
    if (dead) { ax = hpx + 3 + (near ? 0 : -5); ay = hpy + 22; ba = 0.6; }
    else if (v < CLIMB_PLANT) { ax = wx - 10.5; ay = -19 + (v / CLIMB_PLANT) * D; ba = 0.12; }
    else { const w = (v - CLIMB_PLANT) / (1 - CLIMB_PLANT), sm = w * w * (3 - 2 * w); ax = wx - 10.5 - Math.sin(Math.PI * w) * 5; ay = -19 + D * (1 - sm); ba = 0.12 + Math.sin(Math.PI * w) * 0.6; }
    climbIK(hpx, hpy, ax, ay, 12.5, 12.5, -1);
    c.beginPath(); capsule(c, hpx, hpy, CLIMB_IK[0], CLIMB_IK[1], 3.7); capsule(c, CLIMB_IK[0], CLIMB_IK[1], CLIMB_IK[2], CLIMB_IK[3], 3.4); c.fillStyle = pants; c.fill();
    c.save(); c.translate(CLIMB_IK[2], CLIMB_IK[3]); c.rotate(ba);
    fillRR(c, -4, -3, 12.5, 6.5, 2.6, near ? boot : '#1e1a1e');   // the boot
    if (!fl) { c.fillStyle = '#5a4e4a'; c.fillRect(-3.5, 2.2, 11.5, 1.2); }   // its sole
    c.fillStyle = metal; c.beginPath();   // crampons: spikes under the sole and two front points
    for (let i = 0; i < 3; i++) { c.moveTo(-2.5 + i * 4, 3.4); c.lineTo(-0.5 + i * 4, 3.4); c.lineTo(-1.5 + i * 4, 6); }
    c.moveTo(8, -0.5); c.lineTo(11, 0.6); c.lineTo(8, 1.6); c.moveTo(8, 1.8); c.lineTo(10.6, 3); c.lineTo(8, 3.4);
    c.fill();
    c.restore();
  };
  arm(BX(-1, -21), BY(-1, -21), (u + 0.5) % 1, false);
  leg(BX(-3, -1), BY(-3, -1), (u + 0.15) % 1, false);
  // the body (the jacket, harness and rope coil), the near leg and arm, and the head looking up the wall (drawn last, so the
  // arm reaching up doesn't hide its face)
  c.save(); c.translate(bx, by); c.rotate(tl);
  if (fl) fillRR(c, -10.6, -28, 21.2, 26.5, 6, shirt); else climberBody(c, z, 9);
  c.restore();
  leg(BX(3, -1), BY(3, -1), (u + 0.65) % 1, true);
  arm(BX(2, -21), BY(2, -21), u, true);
  c.save(); c.translate(BX(3, -34), BY(3, -34)); c.rotate(tl + (dead ? 0.3 : -0.32 + Math.sin(G.t * 3 + z.phase) * 0.05));
  fillRR(c, -8, -9, 17, 18, 7, skin);
  c.fillStyle = dark; c.fillRect(-7, -9, 9, 4); c.fillRect(-8, -3, 3, 5);
  c.fillStyle = '#2a0f12'; c.fillRect(1, 3, 7, 3 + (dead ? 0 : Math.max(0, Math.sin(z.walkT * 2)) * 1.5));   // grunting with the effort
  c.fillStyle = '#e8e0c8'; c.fillRect(2, 3, 1.5, 1.5); c.fillRect(5, 3, 1.5, 1.5);
  climberHead(c, z, fl);
  c.restore();
}

// ---- The Magma Zombie and the Magma Blob (v0.17, The Volcano) ------------------------------------------------------------
// The Magma Zombie (ZTYPES.magma) is a humanoid drawn by drawZombie (js/zombies.js) with gear. Its skin colours are charred
// black and its "shirt" colour (z.shirt) is the colour of the lava glowing through it. drawZombie draws the body and the
// near sleeve in the shirt colour, so these paint the charred skin back over them: cracks with lava glowing in them, crusty
// lumps on its shoulders, scorched rags round its waist, a rocky brow, white-hot eyes, lava in its mouth, a drop of lava
// dripping off its fingers, and smoke and embers rising off it. Dead, the lava cools and goes out. Cheap to draw (no
// gradients, no 'lighter'): dozens can be on screen.
const MAGMA_HOT = '#ffe27a', MAGMA_SPARK = '#ffb347';
// The cracks, as lines (x, y, x, y, ...) in the body's frame (tw = 9: a Magma Zombie is never a big one), along the arm
// (x from the shoulder to the hand) and in the head's frame.
const MAGMA_VEINS = {
  body: [[-6.3, -26, -3.2, -20, -5, -14, -1.4, -8, -2.7, -3], [-3.2, -20, 2.2, -18, 6.8, -22, 9, -21], [2.2, -18, 4, -11, 8.6, -8], [4, -11, 1.4, -6], [-5, -14, -9, -11]],
  arm: [[-1, 0.5, 5, -0.8, 10, 0.8, 15, -0.6, 21, 0.5]],
  head: [[-6, -8.5, -3.8, -5.5, -5.8, -1.5, -3.4, 2.5], [-3.8, -5.5, -0.6, -6.4]],
};
// How hot it glows (0..1): a slow throb while it walks; dead, it cools and goes out in under a second.
const magmaHeat = z => (z.dead ? Math.max(0, 1 - z.deadT * 1.4) : 0.8 + 0.2 * Math.sin(G.t * 4 + z.phase));
// Glowing cracks along the lines: the lava, a white-hot thread down the middle and (soft) a wide soft glow round them.
// w = how wide. (Each stroke costs about as much as a whole walker, so only the body's cracks get the soft glow.)
function magmaVeins(c, lines, z, w, heat, soft) {
  if (heat <= 0) return;
  const ga = c.globalAlpha;
  c.beginPath();
  for (const L of lines) { c.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) c.lineTo(L[i], L[i + 1]); }
  c.lineJoin = 'round'; c.strokeStyle = z.shirt;
  if (soft) { c.globalAlpha = ga * heat * 0.35; c.lineWidth = w * 2.8; c.stroke(); }
  c.globalAlpha = ga * heat; c.lineWidth = w; c.stroke();
  c.strokeStyle = MAGMA_HOT; c.lineWidth = w * 0.4; c.stroke();
  c.globalAlpha = ga; c.lineJoin = 'miter';
}
// In the body's frame (gearBody; not while it flashes): the charred body, the cracks, a molten spot and the rags.
function magmaBody(c, z, tw) {
  const heat = magmaHeat(z), ga = c.globalAlpha;
  poly(c, [-tw, -26, tw, -26, tw, -3, tw * 0.55, 1, tw * 0.15, -3, -tw * 0.25, 2, -tw * 0.6, -2, -tw, 1], z.skin);   // charred skin over the lava colour
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-tw, -26, tw * 0.5, 27);   // the shady back
  c.fillStyle = z.dark; c.beginPath(); c.arc(-5, -25.5, 3.6, 0, Math.PI * 2); c.moveTo(3.4, -27); c.arc(1, -27, 2.4, 0, Math.PI * 2); c.fill();   // crusty lumps on its shoulders
  magmaVeins(c, MAGMA_VEINS.body, z, 1.5, heat, true);
  if (heat > 0) { c.globalAlpha = ga * heat; circle(c, 4, -11, 2.6, z.shirt); circle(c, 4, -11, 1.3, MAGMA_HOT); c.globalAlpha = ga; }   // a molten spot
  // scorched rags round its waist, burnt to tatters, the ends still smouldering
  poly(c, [-tw - 0.5, -6, tw + 0.5, -6, tw + 0.5, 1.5, tw * 0.72, 6, tw * 0.48, 2, tw * 0.2, 8, -tw * 0.12, 3, -tw * 0.42, 7.5, -tw * 0.72, 2.5, -tw - 0.5, 5.5], '#3a2c24');
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(-tw - 0.5, -6, tw * 2 + 1, 1.6);
  if (heat > 0) {   // (one path: they flicker together)
    c.fillStyle = z.shirt; c.globalAlpha = ga * heat * (0.55 + 0.45 * Math.sin(G.t * 9 + z.phase));
    c.beginPath(); c.arc(tw * 0.72, 5.6, 1.1, 0, Math.PI * 2); c.moveTo(tw * 0.2 + 1.1, 7.6); c.arc(tw * 0.2, 7.6, 1.1, 0, Math.PI * 2); c.moveTo(-tw * 0.42 + 1.1, 7.1); c.arc(-tw * 0.42, 7.1, 1.1, 0, Math.PI * 2); c.fill();
    c.globalAlpha = ga;
  }
}
// In the head's frame (gearHead): a craggy skull with lava cracks, a heavy rocky brow, white-hot eyes and lava in its mouth.
function magmaHead(c, z, fl) {
  if (fl) return;
  const heat = magmaHeat(z), ga = c.globalAlpha;
  poly(c, [-7.5, -8, -4.5, -11.5, -1, -9.5, 2.5, -12, 6, -9.8, 8.6, -10.4, 9, -6, -7.5, -6], z.skin);   // the craggy top of its head
  c.fillStyle = z.dark; c.fillRect(-6.5, -9, 5, 2.5);
  poly(c, [-0.5, -6.8, 9.6, -7.4, 9.6, -4.8, 6.5, -4.6, 3.5, -5.6, -0.5, -5], z.dark);   // the brow
  magmaVeins(c, MAGMA_VEINS.head, z, 1.2, heat);
  if (heat > 0) {
    c.globalAlpha = ga * heat;
    c.fillStyle = z.shirt; c.fillRect(1.6, 4.4, 5.8, 1.7);   // lava in its mouth (behind its teeth)
    c.fillStyle = MAGMA_HOT; c.fillRect(2.4, 5, 4.2, 0.6);
    c.globalAlpha = ga;
  }
  if (!z.dead) { circle(c, 5, -2, 0.8, '#fffbe8'); circle(c, 0.5, -2.5, 0.65, '#fffbe8'); }   // white-hot eyes
}
// After the near arm (gearHand): a bare charred shoulder instead of the sleeve, a crack down the arm, a drop of lava
// dripping off its fingers, and smoke and embers rising off it (in the body's frame).
function magmaArm(c, z, bw, a, fl) {
  if (fl) return;
  const heat = magmaHeat(z), ga = c.globalAlpha, ph = z.phase;
  c.save(); c.translate(2 * bw, -21); c.rotate(a);
  fillRR(c, -2, -3.5 * bw, 9, 7 * bw, 3, z.skin);
  magmaVeins(c, MAGMA_VEINS.arm, z, 1.1, heat);
  c.restore();
  if (z.dead || heat <= 0) return;
  const hx = 2 * bw + Math.cos(a) * 24, hy = -21 + Math.sin(a) * 24, u = (G.t * 0.7 + ph) % 1;
  c.fillStyle = z.shirt;   // the drop swells on its fingertips, then falls
  if (u < 0.5) circle(c, hx - 1.5, hy + 3, 0.6 + u * 2.2); else circle(c, hx - 1.5, hy + 3 + (u - 0.5) * (u - 0.5) * 80, 1.6);
  c.fillStyle = '#403836';   // smoke curling up off its shoulders and head
  for (let i = 0; i < 2; i++) {
    const v = (G.t * 0.42 + i * 0.5 + ph * 0.37) % 1;
    c.globalAlpha = ga * (1 - v) * 0.34; circle(c, -3 + i * 7 - v * 9 + Math.sin(v * 7 + i * 2 + ph) * 2.5, -40 - v * 32, 2.6 + v * 5.5);
  }
  c.fillStyle = MAGMA_SPARK;   // embers floating up
  for (let i = 0; i < 3; i++) {
    const v = (G.t * 0.8 + i / 3 + ph * 0.61) % 1;
    c.globalAlpha = ga * (1 - v); c.fillRect(-6 + i * 6 + Math.sin(v * 9 + i * 3 + ph) * 3 - v * 6, -24 - v * 42, 1.8, 1.8);
  }
  c.globalAlpha = ga;
}
// A Magma Blob (ZTYPES.ember, body 'slime', drawn by drawSlimeBlob above; not while it flashes): a blob of molten lava in
// z.skin (orange) with a white-hot heart glowing inside, a black crust floating on top with glowing cracks and a red-hot
// edge, little flames licking up off it and sparks popping. r and h = the blob's half width and its height (it squashes
// and stretches as it hops).
function emberCrust(c, z, r, h) {
  const ga = c.globalAlpha, dead = z.dead, ph = G.t * 3 + z.phase;
  c.globalAlpha = ga * (dead ? 0.3 : 0.7 + 0.3 * Math.sin(ph * 1.3));
  c.fillStyle = MAGMA_HOT; c.beginPath(); c.ellipse(-1, -h * 0.3, r * 0.58, h * 0.22, 0, 0, Math.PI * 2); c.fill();   // the white-hot heart
  c.globalAlpha = ga;
  c.beginPath(); c.moveTo(-r * 0.9, -h * 0.5);   // the crust: over the top of the dome, with a ragged lower edge
  c.bezierCurveTo(-r * 0.98, -h * 0.78, -r * 0.52, -h * 0.96, 0, -h * 0.96);
  c.bezierCurveTo(r * 0.52, -h * 0.96, r * 0.98, -h * 0.78, r * 0.9, -h * 0.5);
  c.lineTo(r * 0.62, -h * 0.6); c.lineTo(r * 0.36, -h * 0.52); c.lineTo(r * 0.08, -h * 0.65); c.lineTo(-r * 0.22, -h * 0.55); c.lineTo(-r * 0.56, -h * 0.66); c.closePath();
  c.fillStyle = '#2e1c16'; c.fill();
  c.strokeStyle = z.shirt; c.lineWidth = 1.3; c.stroke();
  c.beginPath();   // glowing cracks across it
  c.moveTo(-r * 0.05, -h * 0.95); c.lineTo(r * 0.12, -h * 0.78); c.lineTo(r * 0.05, -h * 0.65);
  c.moveTo(r * 0.12, -h * 0.78); c.lineTo(r * 0.5, -h * 0.74);
  c.moveTo(-r * 0.62, -h * 0.84); c.lineTo(-r * 0.38, -h * 0.72); c.lineTo(-r * 0.3, -h * 0.57);
  c.lineCap = 'round'; c.strokeStyle = z.skin; c.lineWidth = 1.8; c.stroke(); c.strokeStyle = MAGMA_HOT; c.lineWidth = 0.7; c.stroke(); c.lineCap = 'butt';
  c.fillStyle = 'rgba(255,250,220,0.5)'; c.beginPath(); c.ellipse(-r * 0.55, -h * 0.28, r * 0.13, h * 0.07, -0.5, 0, Math.PI * 2); c.fill();   // a shine
  if (dead) return;
  for (let i = 0; i < 3; i++) {   // little flames licking up off the top
    const fx = (i - 1) * r * 0.45, f = 0.65 + 0.35 * Math.sin(G.t * (11 + i * 3.7) + i * 2.1 + z.phase), fh = (i === 1 ? 13 : 8.5) * f, hw = i === 1 ? 3.6 : 2.7;
    const fy = -h * (0.96 - 0.3 * (fx / r) * (fx / r)) + 2, sw = Math.sin(G.t * 7 + i * 1.9 + z.phase) * 1.8;
    for (let j = 0; j < 2; j++) {
      const s = j ? 0.55 : 1;
      c.fillStyle = j ? MAGMA_HOT : z.skin; c.beginPath(); c.moveTo(fx - hw * s, fy);
      c.quadraticCurveTo(fx - hw * s, fy - fh * s * 0.55, fx + sw * s, fy - fh * s);
      c.quadraticCurveTo(fx + hw * s, fy - fh * s * 0.55, fx + hw * s, fy); c.closePath(); c.fill();
    }
  }
  c.fillStyle = MAGMA_HOT;   // sparks popping up
  for (let i = 0; i < 2; i++) { const v = (G.t * 1.1 + i * 0.5 + z.phase) % 1; c.globalAlpha = ga * (1 - v); c.fillRect((i ? 5 : -6) + Math.sin(v * 8 + i * 2) * 3, -h - 5 - v * 22, 1.7, 1.7); }
  c.globalAlpha = ga;
}

// ---- The Zombie Diver (v0.18, The Dam) ------------------------------------------------------------------------------------
// A zombie scuba diver (ZTYPES.diver), a humanoid drawn by drawZombie (js/zombies.js) with gear. Its shirt and pants colours
// are the dark wetsuit; this adds a bright stripe across its shoulders, an air tank on its back with a hose over the shoulder to
// a regulator dangling on its chest, a weight belt with lead blocks, a neoprene hood, a diving mask with its glowing eyes
// behind the glass, a snorkel and BIG flippers. In flippers it can't walk properly on land: it WADDLES
// (diverLegs, drawn instead of the normal legs), lifting its knees high so the flippers hang toe-down, then slapping them
// down flat, its body bobbing and rocking and its arms flapping for balance. Each diver has one of three kits (fins,
// stripe and snorkel in one bright colour, and a tank), picked by its shirt colour (z.ci[1]). Cheap to draw: no gradients,
// and the bits of one colour share one fill.
const DIVE_KIT = [
  { fin: '#f4c21e', finDk: '#b88a10', tank: '#f4c21e', tankDk: '#a87c10' },   // yellow
  { fin: '#2ec4e6', finDk: '#1a86a0', tank: '#d4d8de', tankDk: '#7e8590' },   // aqua, a steel tank
  { fin: '#ff7a2a', finDk: '#b8501a', tank: '#e84a3a', tankDk: '#9a2a22' },   // orange, a red tank
];
const DIVE_RUBBER = '#16181e', DIVE_GLASS = '#123444';
const diveKit = z => DIVE_KIT[((z.ci && z.ci[1]) || 0) % DIVE_KIT.length];
// The legs: drawZombie (js/zombies.js) calls this INSTEAD of its two zLeg calls, in the zombie's frame (feet at (0, 0),
// facing right, the hips at y -26). Each leg is a thigh and a shin (knees forward) ending in a flipper. A short waddling
// step: the planted flipper flat on the ground, sliding back, the other lifted high and hanging toe-down, then slapped
// down flat. It leaves the canvas moved and rocked for the body above it (the hips bob up over the planted leg, and the
// body rocks from side to side); drawZombie's own save/restore puts that back.
function diverLegs(c, z, pants, bw, fl) {
  const K = diveKit(z), dead = z.dead, t = dead ? 0 : z.walkT;
  const hipY = dead ? -26 : -25 - Math.abs(Math.sin(t)) * 1.8;
  const leg = (hx, p, near) => {
    const s = Math.sin(p), up = !dead && s > 0;   // swinging forward (lifted), or planted
    climbIK(hx, hipY, hx - (dead ? -1 : Math.cos(p) * 5.5), up ? -3.5 - s * 11 : -3.5, 12, 11.5, -1);   // (climbIK: the Climber's, above)
    const kx = CLIMB_IK[0], ky = CLIMB_IK[1], ax = CLIMB_IK[2], ay = CLIMB_IK[3];
    c.beginPath(); capsule(c, hx, hipY, kx, ky, 3.6 * bw); capsule(c, kx, ky, ax, ay, 3.2 * bw); c.fillStyle = pants; c.fill();   // (capsule: js/creatures.js)
    diverFlipper(c, ax, ay, up ? s * 0.42 : 0, up ? Math.cos(p) * 2.6 : 0, fl ? '#ffffff' : near ? K.fin : K.finDk, near ? K.finDk : DIVE_RUBBER, fl);
  };
  leg(-3 * bw, t + Math.PI, false);
  leg(3 * bw, t, true);
  if (!dead) { c.translate(0, hipY); c.rotate(Math.sin(t) * 0.05); c.translate(0, 26); }   // (the body above: its hips (0, -26) moved to the bob, rocked about them)
}
// A big flipper on the ankle at (x, y), turned by a (+ = toe down), its long blade bending by flex at the tip: a black
// rubber foot pocket over the foot, and the blade (fanning out wider to a notched tip) with two ribs along it.
function diverFlipper(c, x, y, a, flex, col, rib, fl) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); c.moveTo(-3.5, -1.6); c.lineTo(6, -2.6); c.quadraticCurveTo(17, -3 + flex * 0.4, 26, -6.2 + flex);
  c.lineTo(28.6, -3.4 + flex); c.lineTo(26.4, -0.8 + flex); c.lineTo(28.8, 2.2 + flex); c.lineTo(26.6, 4.2 + flex * 0.7); c.quadraticCurveTo(13, 4.7, -3.5, 3.8); c.closePath();
  c.fillStyle = col; c.fill();
  if (!fl) {
    c.strokeStyle = rib; c.lineWidth = 1; c.beginPath();
    c.moveTo(7, -1.2); c.quadraticCurveTo(16, -1.6 + flex * 0.4, 24.5, -3.6 + flex);
    c.moveTo(7, 1.8); c.quadraticCurveTo(16, 2.2 + flex * 0.4, 24.5, 2.6 + flex * 0.9); c.stroke();
  }
  fillRR(c, -4.8, -3.6, 11.5, 7, 3, fl ? '#eeeeee' : DIVE_RUBBER);   // the foot pocket
  c.restore();
}
// In the body's frame (gearBody, also while it flashes): the air tank on its back, the hose and the regulator, the
// wetsuit's stripe and the weight belt.
function diverBody(c, z, tw, fl) {
  const K = diveKit(z), W = fl ? '#ffffff' : null, sw = z.dead ? 0 : Math.sin(z.walkT * 2 + 0.6) * 1.4, rx = tw * 0.55 + sw;
  fillRR(c, -tw - 9, -32, 10, 28, 4.6, W || K.tank);   // the tank
  c.strokeStyle = W || DIVE_RUBBER; c.lineWidth = 2.2;   // the hose: from the valve over the shoulder, down its chest
  c.beginPath(); c.moveTo(-tw - 4.2, -35.5); c.bezierCurveTo(-tw + 4, -45, tw + 4, -36, rx, -14); c.stroke();
  c.fillStyle = W || '#9aa0aa'; c.fillRect(-tw - 6.4, -36.5, 4.6, 6);   // the valve
  fillRR(c, rx - 3, -15, 6, 5.4, 2.2, W || K.fin);   // the regulator dangling on its chest
  if (fl) return;
  c.fillStyle = K.tankDk; c.beginPath(); c.rect(-tw - 9, -25, 10, 2.4); c.rect(-tw - 9, -12, 10, 2.4); c.fill();   // straps round the tank
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(-tw - 6.8, -29, 1.8, 20);   // a shine down it
  poly(c, [-tw, -21.5, tw, -26, tw, -22.6, -tw, -18.1], K.fin);   // the wetsuit's bright stripe across its shoulders
  c.fillStyle = DIVE_RUBBER; c.beginPath(); c.rect(-tw - 0.5, -6.8, tw * 2 + 1, 3.6); c.rect(rx - 1.6, -10.4, 3.2, 1.6); c.fill();   // the weight belt (and the regulator's mouthpiece)
  c.fillStyle = '#6e737e'; c.beginPath(); c.rect(-tw * 0.75, -7.6, 4.2, 5.2); c.rect(tw * 0.02, -7.6, 4.2, 5.2); c.fill();   // lead blocks on it
  c.fillStyle = '#d8dce4'; c.fillRect(tw * 0.6, -7.2, 3, 4.4);   // and its buckle
}
// In the head's frame (gearHead): a neoprene hood, a mask strap, the mask (a bright frame round dark glass with the eyes
// glowing behind it and a shine across it) and a snorkel from its mouth, up past its ear to above its head.
function diverHead(c, z, fl) {
  const K = diveKit(z), W = fl ? '#ffffff' : null, ga = c.globalAlpha;
  rr(c, -9.3, -10.3, 12.5, 20.6, 7); c.moveTo(-9.5, -5.6); c.ellipse(0.4, -5.6, 9.9, 4.9, 0, Math.PI, 0);   // the hood: the back of the head, the neck and over the top
  c.fillStyle = W || z.shirt; c.fill();
  c.strokeStyle = W || K.fin; c.lineWidth = 2.4;   // the snorkel
  c.beginPath(); c.moveTo(5.5, 4.6); c.quadraticCurveTo(-3, 5.5, -4.6, -1); c.lineTo(-6, -17); c.stroke();
  c.fillStyle = W || DIVE_RUBBER; c.beginPath(); c.rect(-8, -21.5, 4.2, 5.5); c.rect(3.6, 3, 5, 3.4); if (!fl) c.rect(-9.6, -5.2, 8, 2.4); c.fill();   // its top, its mouthpiece and the mask's strap
  fillRR(c, -1.8, -8.8, 13.8, 10, 3.4, W || K.fin);   // the mask's frame
  if (fl) return;
  fillRR(c, -0.3, -7.4, 10.8, 7.2, 2.4, DIVE_GLASS);   // the glass
  if (z.dead) { zEye(c, 2.8, -3.8, 1.1, z.eye, true); zEye(c, 7.8, -3.8, 1.1, z.eye, true); }
  else {   // the eyes glowing behind it
    c.fillStyle = z.eye; c.globalAlpha = ga * 0.5; c.beginPath(); c.arc(2.8, -3.8, 2.4, 0, Math.PI * 2); c.moveTo(10.2, -3.8); c.arc(7.8, -3.8, 2.4, 0, Math.PI * 2); c.fill();
    c.globalAlpha = ga; c.beginPath(); c.arc(2.8, -3.8, 1.2, 0, Math.PI * 2); c.moveTo(9, -3.8); c.arc(7.8, -3.8, 1.2, 0, Math.PI * 2); c.fill();
  }
  poly(c, [4.6, -7.4, 7.4, -7.4, 4.4, -0.2, 1.6, -0.2], 'rgba(200,240,255,0.45)');   // a shine across the glass
}

// ---- The Deep-Sea Diver (v0.19, Oil Rig at Sea) -------------------------------------------------------------------------
// A big zombie in an old-fashioned diving suit, drawn by drawZombie (js/zombies.js) with gear: a heavy canvas suit (z.shirt,
// z.pants) with stitched seams and a patch, a brass collar (corselet) on its shoulders with wing nuts, lead weights on its
// chest and back, a belt, heavy lead boots with brass toe caps, an air hose from the back of its helmet trailing up and back
// (torn off at the end: bubbles come out of it in the sea), and a BIG round brass helmet bolted to the collar: a small side
// porthole and a big front one with its eyes glowing behind the glass. In its fist, a big rusty wrench. The helmet is its
// shield (z.shield, shieldHit above, like the Juggernaut's armor): the front glass cracks as the shield goes down (a crack
// under 2/3, a star of cracks under 1/3), and once it's broken the glass is smashed out (its rotten face shows, with shards
// round the rim) and the brass is dented. It flashes white on a hit like the Juggernaut (the whole suit).
const DEEP = { brass: '#c8962e', brassDk: '#8a6418', brassLt: '#f2d27a', lead: '#62666c', leadDk: '#44484e', rubber: '#2a2620', glass: '#123444', steel: '#7a7e84' };
const DEEP_COLS = {};
const deepCols = shirt => DEEP_COLS[shirt] || (DEEP_COLS[shirt] = { dk: shade(shirt, -0.3), lt: shade(shirt, 0.25) });
// How much of the helmet's glass is left: 1 = whole, 0 = smashed (a Wi-Fi guest gets the fraction with maxShield 1).
const deepGlass = z => (!z.T.shield ? 1 : !(z.shield > 0) ? 0 : clamp(z.shield / (z.maxShield || 1), 0, 1));
// In the body's frame (gearBody): the air hose, the far sleeve, the lead boots, the suit's seams, weights and belt, the collar.
function deepSuit(c, z, tw, fl) {
  const W = col => (fl ? '#ffffff' : col), K = deepCols(z.shirt), bw = tw / 9, dead = z.dead;
  const atk = z.atkAnim > 0 ? Math.sin((1 - z.atkAnim / 0.35) * Math.PI) : 0;
  const walk = dead ? 0 : Math.sin(z.walkT), bodyA = 0.08 + Math.sin(G.t * 2 + z.phase) * 0.03;
  if (!fl) {   // the air hose, from the back of the helmet up and back, torn off at the end
    const sw = dead ? 0 : Math.sin(G.t * 1.6 + z.phase) * 5, ex = -40 + sw, ey = -80 + Math.abs(sw) * 0.4;
    c.lineCap = 'round'; c.strokeStyle = DEEP.rubber; c.lineWidth = 3.6;
    c.beginPath(); c.moveTo(-12.5, -41); c.bezierCurveTo(-24, -45, -22 + sw * 0.3, -66, ex, ey); c.stroke();
    c.strokeStyle = '#6a5a44'; c.lineWidth = 1.2; c.beginPath();   // the canvas wrapping round it
    for (const u of [0.2, 0.45, 0.7, 0.92]) {
      const v = 1 - u, x = v * v * v * -12.5 + 3 * v * v * u * -24 + 3 * v * u * u * (-22 + sw * 0.3) + u * u * u * ex, y = v * v * v * -41 + 3 * v * v * u * -45 + 3 * v * u * u * -66 + u * u * u * ey;
      c.moveTo(x - 2, y - 1); c.lineTo(x + 2, y + 1);
    }
    c.stroke();
    c.strokeStyle = '#8a7a5a'; c.lineWidth = 1; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex - 3, ey - 3); c.moveTo(ex, ey); c.lineTo(ex + 1, ey - 4); c.moveTo(ex, ey); c.lineTo(ex - 4, ey); c.stroke();   // frayed
    circle(c, ex, ey, 1.9, '#141210');
    if (!dead && G.level && G.level.sea && z.x > G.level.sea) {   // bubbles out of it in the sea
      c.fillStyle = 'rgba(220,240,255,0.75)';
      for (let i = 0; i < 3; i++) { const u = (G.t * 1.2 + i / 3 + z.phase) % 1; circle(c, ex + Math.sin(u * 9 + i) * 2.5, ey - 4 - u * 26, 1.2 + u * 1.6); }
    }
    c.lineCap = 'butt';
  }
  if (tw < 17) {   // the far arm's canvas sleeve and cuff (only the part in front of the body shows)
    c.save(); c.translate(-bw, -21); c.rotate(-0.04 + Math.sin(z.walkT + 1) * 0.08 - atk * 0.9);
    fillRR(c, tw + 1, -5.2 * bw, 17 - tw, 10.4 * bw, 4, W(K.dk)); fillRR(c, 15, -4.9 * bw, 4.2, 9.8 * bw, 1.6, W(DEEP.rubber));
    c.restore();
  }
  [[-3 * bw, walk * 0.45, 0], [3 * bw, -walk * 0.45, 1]].forEach(([hx, la, near]) => {   // heavy lead boots (they swing with the legs)
    c.save(); c.translate(hx, -1); c.rotate(la - bodyA);
    const bx = -3.5 * bw - 1.5, w = 7 * bw + 8;
    fillRR(c, bx, 13.5, w, 11.5, 3, W(near ? DEEP.lead : DEEP.leadDk));
    if (!fl) {
      c.fillStyle = '#1e2024'; c.fillRect(bx + 0.5, 22.4, w - 1, 2.6);   // the thick sole
      fillRR(c, bx + w - 6.5, 14.5, 6.5, 8.2, 2.6, near ? DEEP.brass : DEEP.brassDk);   // a brass toe cap
      c.fillStyle = '#5a3e24'; c.fillRect(bx + 2.5, 14.5, 2.4, 8); c.fillRect(bx + 2.5, 15.5, w - 9, 1.8);   // straps
      if (near) { c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(bx + 1, 14.5, w - 8, 1.2); }
    }
    c.restore();
  });
  if (!fl) {   // the canvas suit: seams and a patch, a dark wet patch
    c.strokeStyle = 'rgba(40,24,8,0.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(tw * 0.15, -24); c.lineTo(tw * 0.05, -2); c.stroke();
    c.fillStyle = 'rgba(40,24,8,0.35)'; for (let y = -21; y < -4; y += 3.5) c.fillRect(tw * 0.1 - 1.2, y, 2.4, 0.9);
    fillRR(c, -tw * 0.85, -16, 6.5, 6, 1.2, K.dk); c.strokeStyle = 'rgba(40,24,8,0.5)'; c.lineWidth = 0.7; rr(c, -tw * 0.85, -16, 6.5, 6, 1.2); c.stroke();
    c.fillStyle = 'rgba(30,20,10,0.18)'; c.beginPath(); c.ellipse(-tw * 0.3, -4, tw * 0.5, 3, 0, 0, Math.PI * 2); c.fill();
  }
  fillRR(c, -tw - 4, -22, 5, 13, 2, W(DEEP.leadDk));   // the back weight
  c.fillStyle = W('#4a3420'); c.fillRect(-tw, -7.2, tw * 2, 3.4); fillRR(c, tw * 0.45, -7.8, 4.4, 4.6, 1, W(DEEP.brass));   // the belt and its buckle
  fillRR(c, tw * 0.05, -20.5, tw * 0.95 + 2, 11, 2.6, W(DEEP.lead));   // the chest weight, hanging from the collar
  if (!fl) {
    c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(tw * 0.05 + 1.5, -19.5, tw * 0.95 - 1, 1.3);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(tw * 0.05 + 1, -13, tw * 0.95, 1);
    circle(c, tw * 0.5 + 1, -17, 1.2, DEEP.leadDk);
  }
  // the brass collar on its shoulders (the helmet bolts onto it), on a strip of rubber
  fillRR(c, -tw - 6, -25.5, tw * 2 + 14, 3.2, 1.4, W(DEEP.rubber));
  c.fillStyle = W(DEEP.brassDk); c.beginPath(); c.ellipse(1, -24, tw + 7, 10, 0, Math.PI, 0); c.fill();
  c.fillStyle = W(DEEP.brass); c.beginPath(); c.ellipse(0.4, -24.8, tw + 5.4, 8.4, 0, Math.PI, 0); c.fill();
  if (!fl) {
    c.fillStyle = 'rgba(255,240,190,0.5)'; c.beginPath(); c.ellipse(-tw * 0.55, -30, 4.5, 1.6, -0.3, 0, Math.PI * 2); c.fill();
    for (const x of [-tw - 3, -tw * 0.4, tw * 0.55, tw + 4.5]) { circle(c, x, -25.6, 1.7, DEEP.brassDk); c.fillStyle = DEEP.brassLt; c.fillRect(x - 2.4, -26.2, 4.8, 1.1); }   // wing nuts
  }
}
// In the head's frame (gearHead): the big round brass helmet (it covers the whole head).
function deepHelmet(c, z, fl) {
  const W = col => (fl ? '#ffffff' : col), ga = c.globalAlpha, st = deepGlass(z), hit = !fl && z.shieldFlash > 0 && st > 0;
  fillRR(c, -20, -9, 8, 7, 2, W(DEEP.brassDk));   // the fitting the air hose plugs into
  circle(c, 1, -3, 15.6, W(DEEP.brassDk));         // the dome (a dark rim low down on the right: the light comes from the top left)...
  circle(c, 0, -4, 14.3, W(DEEP.brass));
  if (!fl) {
    c.fillStyle = 'rgba(255,240,190,0.6)'; c.beginPath(); c.ellipse(-5.5, -12, 5.6, 2.4, -0.65, 0, Math.PI * 2); c.fill();   // shine
    c.fillStyle = 'rgba(70,150,130,0.45)'; c.beginPath(); c.ellipse(-9, 3, 2.6, 1.8, 0.4, 0, Math.PI * 2); c.moveTo(4, -14); c.ellipse(2.5, -14, 1.6, 1.1, 0, 0, Math.PI * 2); c.fill();   // green patina
    if (st === 0) { c.fillStyle = 'rgba(60,36,6,0.45)'; c.beginPath(); c.ellipse(-1, -11, 4.5, 3, -0.4, 0, Math.PI * 2); c.fill(); }   // a big dent
  }
  fillRR(c, -3.5, -21.5, 6.5, 4, 1.4, W(DEEP.brassDk));   // the valve on top
  circle(c, -5.5, -3.5, 5.6, W(DEEP.brassDk)); circle(c, -5.5, -3.5, 4, W(DEEP.glass));   // the side porthole, with a grille
  if (!fl) { c.strokeStyle = DEEP.brassDk; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-8.5, -3.5); c.lineTo(-2.5, -3.5); c.moveTo(-5.5, -6.5); c.lineTo(-5.5, -0.5); c.stroke(); }
  fillRR(c, -13.5, 8.5, 28.5, 5, 2.2, W(DEEP.brassDk));   // the ring that bolts it to the collar
  if (!fl) { c.fillStyle = DEEP.brassLt; for (const x of [-10, -3, 4, 11]) circle(c, x, 11, 1.1); }
  // the big front porthole: a thick ring sticking out of the front, the eyes glowing behind the glass
  const px = 10.5, py = -2;
  circle(c, px, py, 9.2, W(DEEP.brassDk)); circle(c, px - 0.4, py - 0.4, 7.9, W(DEEP.brass));
  circle(c, px, py, 6.2, W(st === 0 ? z.skin : DEEP.glass));
  if (!fl) {
    if (z.dead) { zEye(c, px - 2.2, py - 1, 1.3, z.eye, true); zEye(c, px + 2.4, py - 1.2, 1.1, z.eye, true); }
    else {
      const b = st === 0 ? 1.25 : 1;   // (no glass: they glow even brighter)
      c.fillStyle = z.eye; c.globalAlpha = ga * 0.5; c.beginPath(); c.arc(px - 2.2, py - 1, 3.4 * b, 0, Math.PI * 2); c.moveTo(px + 5.4, py - 1.2); c.arc(px + 2.4, py - 1.2, 3 * b, 0, Math.PI * 2); c.fill();
      c.globalAlpha = ga; c.beginPath(); c.arc(px - 2.2, py - 1, 1.6 * b, 0, Math.PI * 2); c.moveTo(px + 3.8, py - 1.2); c.arc(px + 2.4, py - 1.2, 1.4 * b, 0, Math.PI * 2); c.fill();
    }
    if (st === 0) {   // smashed out: its rotten mouth, and shards of glass round the rim
      c.fillStyle = '#2a0f12'; c.fillRect(px - 2.5, py + 2.2, 5.5, 1.8);
      c.fillStyle = '#bfe8ff'; poly(c, [px - 6, py - 2, px - 3.5, py - 3, px - 6.1, py + 1]); poly(c, [px + 1, py - 6.1, px + 3.5, py - 3.5, px + 4.2, py - 5.6]); poly(c, [px + 6.1, py + 1, px + 3.6, py + 3, px + 5.2, py + 3.6]);
    } else {
      poly(c, [px - 3.5, py - 5, px - 1.6, py - 5.6, px - 4.6, py + 1.5, px - 5.6, py - 0.5], 'rgba(200,240,255,0.4)');   // a shine across the glass
      c.strokeStyle = 'rgba(225,245,255,0.95)'; c.lineWidth = 1.1; c.beginPath();
      if (st < 0.67) { c.moveTo(px + 1.5, py - 5.8); c.lineTo(px + 2.6, py - 3); c.lineTo(px + 1.6, py - 1); c.lineTo(px + 3, py + 1.4); }   // a crack
      if (st < 0.34) {   // a star of cracks from where it was hit
        const cx = px + 2.2, cy = py + 1.6;
        for (const [dx, dy] of [[3.6, -2.4], [3.8, 1.8], [0.6, 4.2], [-3.4, 2.6], [-4.4, -1.2], [-1, -3.6]]) { c.moveTo(cx, cy); c.lineTo(cx + dx, cy + dy); }
        c.moveTo(cx + 1.8, cy - 1.2); c.lineTo(cx + 1.9, cy + 0.9); c.lineTo(cx + 0.3, cy + 2.1); c.lineTo(cx - 1.7, cy + 1.3); c.lineTo(cx - 2.2, cy - 0.6);
      }
      c.stroke();
    }
    c.fillStyle = DEEP.brassDk; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + 0.3; circle(c, px + Math.cos(a) * 7.6, py + Math.sin(a) * 7.6, 0.9); }   // bolts round the ring
  }
  if (hit) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.arc(0, -4, 14.3, 0, Math.PI * 2); c.moveTo(px + 9.2, py); c.arc(px, py, 9.2, 0, Math.PI * 2); c.fill(); }   // CLANG
}
// After the near arm (gearHand): a canvas sleeve with a rubber cuff over it, and a big rusty wrench in its fist.
function deepArm(c, z, bw, a, fl) {
  const W = col => (fl ? '#ffffff' : col);
  c.save(); c.translate(2 * bw, -21); c.rotate(a);
  fillRR(c, -4, -5.4 * bw, 21, 10.8 * bw, 4.5, W(z.shirt));
  if (!fl) { c.strokeStyle = 'rgba(40,24,8,0.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(5, -5 * bw); c.lineTo(5, 5 * bw); c.moveTo(11, -5 * bw); c.lineTo(11, 5 * bw); c.stroke(); }
  fillRR(c, 15, -5 * bw, 4.6, 10 * bw, 1.8, W(DEEP.rubber));   // the cuff (the zombie hand sticks out of it)
  c.restore();
  const hx = 2 * bw + Math.cos(a) * 24, hy = -21 + Math.sin(a) * 24;
  c.save(); c.translate(hx, hy); c.rotate(a - Math.PI / 2 - 0.25);
  fillRR(c, -7, -2.6, 29, 5.2, 2.2, W(DEEP.steel));   // the handle
  c.strokeStyle = W('#8a8e94'); c.lineWidth = 5.4; c.beginPath(); c.arc(26.5, 0, 5.2, 0.9, Math.PI * 2 - 0.9); c.stroke();   // the open jaw
  if (!fl) {
    c.fillStyle = 'rgba(150,88,40,0.7)'; circle(c, 4, 0.6, 1.5); circle(c, 14, -0.8, 1.2); circle(c, 24, 4.2, 1.3);   // rust
    c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(-5, -2, 24, 1.1);
  }
  c.restore();
  circle(c, hx, hy, 3.4 * bw, fl ? '#ffffff' : z.skin);   // the fist round it
}
