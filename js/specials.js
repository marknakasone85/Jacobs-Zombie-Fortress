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
  if (!z.T.ball || Math.random() < 0.3) Sound.play(z.T.ball ? 'clink' : 'clang', sx);   // (a plastic hamster ball goes clink, v0.40)
  if (z.shield > 0) return;
  z.shield = 0;
  if (z.T.ball) { ballCrack(z); return; }   // the Hamster King's ball cracks open (v0.40, js/kings.js)
  z.speed *= 1.35;   // no shield: now it's angry, and faster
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
  if (z.type === 'drummer') { drummerBody(c, z, tw, fl); return; }   // spats and shoes, gold braid, the collar and the big bass drum (flashes white too)
  if (z.type === 'statue') { marbleBody(c, z, tw, fl); return; }    // a stone cape and long coat, moss, a chip and glowing cracks
  if (z.type === 'cgiant') { cgiantBody(c, z, tw, fl); return; }   // work boots, a hi-vis vest over a torn T-shirt, a tool belt (flashes white too)
  if (z.type === 'magician' || z.type === 'zombini') { lvzMagicBody(c, z, tw, fl); return; }   // a cape, a tailcoat's front, a bow tie, a white glove (flashes white too)
  if (z.type === 'strongman') { lvzStrongBody(c, z, tw, fl); return; }   // a leopard leotard over one shoulder, a belt, lace-up boots (flashes white too)
  if (z.type === 'hazmat') { hazmatBody(c, z, tw, fl); return; }   // a baggy hazmat suit, rubber boots, gloves and the air tank on its back (flashes white too)
  if (z.type === 'mutant') { mutantBody(c, z, tw, fl); return; }   // a bare hulking chest with glowing veins, torn scrubs and a lab coat off one shoulder
  if (z.type === 'subject0') { s0Body(c, z, tw, fl); return; }    // a broken containment suit, straps, a stencilled 0 and glowing canisters on its back
  if (z.type === 'shroom') { shrmBody(c, z, tw, fl); return; }    // glowing mushrooms on its back and shoulders, glowing spots on its mossy rags
  if (z.type === 'troll') { cvtBody(c, z, tw, fl); return; }      // thick bare legs, the far arm, a hunched mossy body with crystals, a rag and a loincloth
  if (z.type === 'miner') { hmnMinerBody(c, z, tw, fl); return; }   // boots, blue overalls over a work shirt, coal dust, the lamp's battery and cord (v0.35)
  if (z.type === 'jugger') { hjgBody(c, z, tw, fl); return; }      // old boots, a checked shirt, patched overalls (a strap undone), a spare jug at his back (v0.35)
  if (z.type === 'cowboy') { tcbBody(c, z, tw, fl); return; }      // chaps, boots with spurs, a torn vest over a checked shirt, a bandana, a coiled rope (v0.38)
  if (z.type === 'kingrider') { trkBody(c, z, tw, fl); return; }   // the Rodeo King: black chaps, red boots, a ragged red cape, a sparkly shirt, the GIANT star buckle (v0.38)
  if (z.type === 'steelshield') { armSteelBody(c, z, tw, fl); return; }   // work boots and a heavy work jacket (the steel shield is in gearHand) (v0.43)
  if (z.type === 'armorvest') { armVestBody(c, z, tw, fl); return; }      // a bulky plate carrier with pouches and a radio (cracking as it wears), knee pads, boots (v0.43)
  if (z.type === 'fireman') { armFireBody(c, z, tw, fl); return; }        // a long turnout coat and trousers with reflective bands, rubber boots, a mask at the chest, soot (v0.43)
  if (z.type === 'knight') { armKnightBody(c, z, tw, fl); return; }       // plate on the legs and chest (pieces missing as it wears), a tattered tabard, a sword belt (v0.43)
  if (z.type === 'shieldgen') { armGenBody(c, z, tw, fl); return; }       // a lab coat and the humming SHIELD GENERATOR backpack (glowing while the bubble is up) (v0.43)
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
  else if (z.type === 'drummer') drummerHat(c, z, fl);   // a tall marching-band shako with a plume
  else if (z.type === 'statue') marbleHead(c, z, fl);    // curly stone hair and beard, a laurel wreath, a crack across its face
  else if (z.type === 'cgiant') cgiantHat(c, z, fl);     // a yellow hard hat with a headlamp, a pencil behind the ear
  else if (z.type === 'magician' || z.type === 'zombini') lvzTopHat(c, z, fl);   // a top hat (a bunny inside), a curled moustache
  else if (z.type === 'strongman') lvzStrongHead(c, z, fl);   // bald and shiny, with a HUGE curly moustache
  else if (z.type === 'hazmat') hazmatHead(c, z, fl);   // a hood, a gas mask with two big round lenses and a filter, and the air hose
  else if (z.type === 'mutant') mutantHead(c, z, fl);   // a lumpy bulging skull with glowing veins, staples and tusks
  else if (z.type === 'subject0') s0Head(c, z, fl);     // a cracked containment helmet, its visor broken off over the jaw
  else if (z.type === 'shroom') shrmHead(c, z, fl);     // a BIG glowing mushroom cap growing out of the top of its head
  else if (z.type === 'troll') cvtHead(c, z, fl);       // a small lumpy troll head: a big nose, tusks, little glowing eyes, a mossy tuft
  else if (z.type === 'miner') hmnMinerHead(c, z, fl);  // an orange hard hat with a lit headlamp (a faint beam ahead), coal dust on his face
  else if (z.type === 'jugger') hjgHead(c, z, fl);       // a long scraggly beard, a floppy old felt hat with a hole in it
  else if (z.type === 'cowboy') tcbHat(c, z, fl);        // a battered cowboy hat with a bullet hole, and stubble (v0.38)
  else if (z.type === 'kingrider') trkHead(c, z, fl);    // the huge white hat with a gold crown band, a gold tooth (v0.38)
  else if (z.type === 'steelshield') armBeanie(c, z, fl);      // a knitted work beanie and stubble (v0.43)
  else if (z.type === 'armorvest') armVestHelmet(c, z, fl);    // a tan combat helmet with rails, a night-vision mount and a chinstrap (v0.43)
  else if (z.type === 'fireman') armFireHelmet(c, z, fl);      // a red firefighter's helmet with a long tail and a plain shield badge, soot on his face (v0.43)
  else if (z.type === 'knight') armKnightHelm(c, z, fl);       // a great helm with a glowing eye slit and a plume (the visor goes, then the helm) (v0.43)
  else if (z.type === 'shieldgen') armGenHead(c, z, fl);       // wild grey hair and lab goggles over glowing blue eyes (v0.43)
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
  if (z.type === 'cgiant') return cgGrip(z, atk)[3];   // the near hand on the jackhammer (dead ones too: they fall with it)
  if (z.type === 'strongman') return lvzLift(z)[0];     // the barbell up over his head (dead ones too), or SMASHED down in front of him
  if (z.type === 'troll') return cvtSwing(z);           // the stalactite club held up, then wound back and SMASHED down (dead ones too)
  if (z.type === 'mutant' || (z.type === 'subject0' && (z.dead || z.pose !== 1))) return 0.3 + Math.sin(z.walkT) * 0.08 - atk * 1.5;   // a huge heavy arm hanging forward, then a clubbing swing
  if (z.type === 'steelshield') return 0.28 + Math.sin(z.walkT) * 0.03 - atk * 0.12;   // holding the steel shield up in front (dead ones too), shoved at you (v0.43)
  if (z.type === 'fireman') return armFireArm(z);   // the fire axe held up in front, swung back over his head and CHOPPED down (v0.43)
  if (z.type === 'knight') return armKnightArm(z);   // the big sword held up in front, then a heavy overhead chop (v0.43)
  if (z.dead) return walk;
  if (z.type === 'miner') return hmnSwing(z);    // the pickaxe over his shoulder, swung right back and DOWN (v0.35)
  if (z.type === 'jugger') return hjgArm(z, atk);   // the jug at his side, or wound right back to throw it (pose 1, v0.35)
  if (z.type === 'cowboy' || z.type === 'kingrider') return tcbArm(z, atk);   // a lasso twirled over his head (pose 1), thrown (pose 2) (v0.38)
  if (z.type === 'bombie') return z.pose === 1 ? -1.55 + Math.sin(G.t * 30) * 0.05 : 0.15;
  if (z.type === 'thrower' && z.pose === 1) return -2.5;
  if (z.type === 'subject0') return -2.45 + Math.sin(G.t * 25) * 0.04;   // winding up to throw a blob of goo (pose 1: bossThrowAI in js/bosses.js)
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
  if (z.type === 'drummer') return lerp(-0.35, 0.35, drumrHit(z)) + Math.sin(z.walkT) * 0.05;   // the mallet up, then DOWN on the drum at every beat
  if (z.type === 'statue') return 0.15 + Math.sin(z.walkT * 0.5) * 0.04 - atk * 1.6;   // stiff: the sword held up in front, then a heavy chop
  if (z.type === 'mummyking') return z.pose === 1 ? -2.5 + Math.sin(G.t * 3) * 0.06 : 0.45 + Math.sin(z.walkT) * 0.05 - atk * 1.6;   // the staff held high while he raises mummies
  if (z.type === 'magician') return -0.14 + Math.sin(z.walkT) * 0.07 - atk * 0.55;   // the wand held out in front, flicked at you
  if (z.type === 'zombini') return z.pose === 1 ? -2.35 + Math.sin(G.t * 9) * 0.14 : -0.25 + Math.sin(z.walkT) * 0.06 - atk * 0.6;   // the wand up high while he pulls bunnies out of his hat
  return walk;
}
function gearHand(c, z, bw, a, fl) {
  if (z.type === 'juggernaut') { juggerArm(c, z, bw, a, fl); return; }   // a padded sleeve and a shoulder plate (dead ones too)
  if (z.type === 'magma') { magmaArm(c, z, bw, a, fl); return; }   // a bare charred arm, dripping lava, and smoke and embers rising off it
  if (z.type === 'deepdiver') { deepArm(c, z, bw, a, fl); return; }   // a canvas sleeve with a rubber cuff, and a big rusty wrench (dead ones too)
  if (z.type === 'drummer') { drummerArm(c, z, bw, a, fl); return; }  // a jacket sleeve with a gold cuff, an epaulette, a white glove and the mallet
  if (z.type === 'statue') { marbleArm(c, z, bw, a, fl); return; }    // a stone coat sleeve, and a chipped stone sword
  if (z.type === 'cgiant') { cgiantArm(c, z, bw, a, fl); return; }    // a torn T-shirt sleeve and the JACKHAMMER (dead ones too)
  if (z.type === 'magician' || z.type === 'zombini') { lvzMagicArm(c, z, bw, a, fl); return; }   // a tailcoat sleeve, a white glove and the magic wand
  if (z.type === 'strongman') { lvzStrongArm(c, z, bw, a, fl); return; }   // a bulging bare arm, a wrist cuff and the GIANT barbell (dead ones too)
  if (z.type === 'hazmat') { hazmatArm(c, z, bw, a, fl); return; }   // a baggy sleeve with a rip, taped at the wrist, and a black rubber glove
  if (z.type === 'mutant') { mutantArm(c, z, bw, a, fl); return; }   // the HUGE mutated arm: glowing veins, a giant fist and a hospital wristband
  if (z.type === 'subject0') { s0Arm(c, z, bw, a, fl); return; }     // a shoulder plate, a torn sleeve, a giant green arm with a broken cuff (and the goo it throws)
  if (z.type === 'shroom') { shrmArm(c, z, bw, a, fl); return; }     // little mushrooms on its arm, and glowing spores drifting up off it
  if (z.type === 'troll') { cvtArm(c, z, bw, a, fl); return; }       // a huge bare arm, moss on the shoulder, and the STALACTITE club in its fist
  if (z.type === 'steelshield') { armSteelShield(c, z, bw, a, fl); return; }   // the big riveted STEEL SHIELD (it never breaks) (v0.43)
  if (z.type === 'armorvest') { armVestArm(c, z, bw, a, fl); return; }        // an elbow pad and a black glove (v0.43)
  if (z.type === 'fireman') { armFireHand(c, z, bw, a, fl); return; }         // a coat sleeve with a reflective band, a leather glove and the FIRE AXE (v0.43)
  if (z.type === 'knight') { armKnightHand(c, z, bw, a, fl); return; }        // arm plates, a gauntlet, the pauldron (first to go) and the sword (v0.43)
  if (z.type === 'shieldgen') { armGenHand(c, z, bw, a, fl); return; }        // a lab-coat sleeve, a blue glove and the generator's remote (v0.43)
  if (z.dead) return;
  const hx = 2 * bw + Math.cos(a) * 24, hy = -21 + Math.sin(a) * 24;
  if (z.type === 'cowboy' || z.type === 'kingrider') { tcbHand(c, z, hx, hy, bw, a, fl); return; }   // a glove, and the spinning lasso (pose 1) (v0.38)
  if (z.type === 'miner') hmnPick(c, hx, hy, a, lumberSwing(z), fl);   // the pickaxe (v0.35)
  else if (z.type === 'jugger') hjgHeld(c, z, hx, hy, a, fl);   // the flaming clay jug (v0.35)
  else if (z.type === 'bombie') drawBombieBomb(c, hx + 2, hy + 4, z.pose === 1, fl);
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
  if (z.type === 'juggernaut' || z.type === 'deepdiver' || ARM_TYPES[z.type]) return;   // (v0.43: the armored zombies' z.shield is their armor or bubble, drawn by their own gear) a Juggernaut's shield is its armored suit (juggerSuit), a Deep-Sea Diver's is his brass helmet (deepHelmet)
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

// ---- v0.20 WASHINGTON DC: the Guardian Mech, the Zombie Drummer and the Marble Statue (pictures) ------------------------
// THE GUARDIAN MECH: drawMech(c, x, y, o). js/mech.js has the contract and calls it (drawParkedMech, drawPilotMech, and
// drawZombieMech for THE ZOMBIE MECH: the same robot, rusty and patched with junk, a zombie at the controls). (x, y) = the
// ground between its feet. It's drawn facing right and mirrored by o.facing (o.aim is in that facing-right frame).
// Everything above the legs is drawn in the "hull frame": origin at the waist (0, MC.hip), leaning a little as it walks
// (slumped when wrecked). The cannon arm turns about (MC.gx, MC.gy) in it = (MECH.gunX, -MECH.gunY) from (x, y), and its
// barrel ends MC.tip px along the aim (the bullets come out there: 14 + MECH_GUN.len in tryShoot). The missile pod's top
// tube is at about (-18, -182) (updateMech fires from there). About 190 px from the ground to the top of the pod.
// o.moving (optional: true/false or 0..1) = walking. Without it a pilot's mech works it out from o.walkT changing (MC_WALK)
// and a zombie one always shuffles. Fixed shapes (MC_*), glows made once (mcGlow): about 0.05-0.1 ms a call.
const MC = { hip: -84, gx: 30, gy: -64, tip: 66, thigh: 35, shin: 34, ankle: 16, foot: [12, -12], stride: [28, 18], lift: 12 };
const MC_PAL = {   // plate = armor, lt/dk = lit and shaded armor, far = the far side, joint = dark metal, accent = hazard yellow
  guard: { plate: '#6f8aa6', lt: '#a8c2da', dk: '#526880', far: '#46596e', farLt: '#5d7289', joint: '#333a44', jointLt: '#6c7682', accent: '#f2b632',
    stripe: '#26262a', frame: '#232930', cab: '#121a24', glass: 'rgba(150,215,255,0.24)', shine: 'rgba(235,248,255,0.6)', barrel: '#2a2f36', barrelLt: '#7c8590',
    light: '#5ab8ff', eye: '#9fe4ff', glow: 'blue', rust: null },
  zombie: { plate: '#6e6a44', lt: '#8c885a', dk: '#504c30', far: '#433f2a', farLt: '#555036', joint: '#3a3430', jointLt: '#6a5e4c', accent: '#a8892e',
    stripe: '#2a2418', frame: '#26221c', cab: '#14180e', glass: 'rgba(170,215,120,0.2)', shine: 'rgba(230,255,210,0.32)', barrel: '#322f2a', barrelLt: '#6e6656',
    light: '#7CFC4A', eye: '#7CFC4A', glow: 'green', rust: 'rgba(128,66,26,0.62)' },
};
function mcMix(hex, k) {   // a colour mixed k of the way to white
  const n = parseInt(hex.slice(1), 16), f = v => Math.round(v + (255 - v) * k);
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
function mcTint(P, k) { const o = {}; for (const key in P) o[key] = typeof P[key] === 'string' && P[key][0] === '#' ? mcMix(P[key], k) : P[key]; return o; }
MC_PAL.hit = mcTint(MC_PAL.guard, 0.5);      // the pilot's mech taking a hit: lighter (hits come often: all white would blink)
MC_PAL.white = mcTint(MC_PAL.zombie, 0.9);   // the Zombie Mech flashes white on a hit, like every zombie
MC_PAL.white.rust = 'rgba(235,235,235,0.6)';
const MC_GLOW = {}, MC_GLOW_RGB = { blue: '90,184,255', green: '124,252,74', fire: '255,196,90', red: '255,80,60' };
function mcGlow(c, x, y, r, key, a) {   // a soft round glow: one gradient per colour, made once and scaled
  let g = MC_GLOW[key];
  if (!g) {
    const rgb = MC_GLOW_RGB[key];
    g = MC_GLOW[key] = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(0.35, `rgba(${rgb},0.4)`); g.addColorStop(1, `rgba(${rgb},0)`);
  }
  c.save(); c.globalAlpha *= a; c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
}
// The shapes (hull frame unless it says otherwise).
const MC_HULL = [-40, -4, -47, -22, -47, -68, -38, -82, 22, -84, 40, -76, 50, -52, 49, -28, 40, -8, 12, -1];
const MC_HULL_LO = [-40, -4, -47, -22, -47, -27, 49, -27, 49, -28, 40, -8, 12, -1];
const MC_HULL_HI = [-47, -66, -38, -82, 22, -84, 40, -76, 42, -71, 21, -79, -36, -77, -44, -63];
const MC_POD = [-48, -80, -48, -100, -42, -106, -20, -106, -6, -86, -6, -80];
const MC_POD_FACE = [-20, -106, -6, -86, -11, -83, -25, -103];
const MC_BADGE = [-36, -45, -24, -45, -24, -37, -30, -32, -36, -37];   // a shield with a lightning bolt (made up)
const MC_BOLT = [-29, -44, -33, -38.5, -30.2, -38.5, -31.5, -34, -27, -40, -29.8, -40];
const MC_SHINE = [10, -47, 17, -53.5, 22, -53.5, 12.5, -44];
const MC_FOOT = [-20, 0, 30, 0, 31, -5, 24, -11, 10, -17, -8, -17, -18, -12, -21, -5];   // (foot frame: the sole at 0, the ankle at (0, -16))
const MC_KNEE = [1, -11, 8, -10, 13, -3, 12, 5, 6, 10, 1, 8];   // (a knee pad: +y down the shin, +x forwards)
const MC_TOE = [17, -1, 30, -1, 31, -5, 24, -11, 19, -8];
const MC_TOE_S = [21, -1, 24.5, -1, 26.6, -9.5, 24.3, -10.6, 27, -1, 30, -1, 30.6, -4, 28.8, -6.6];
const MC_FLASH = [0, -7, 12, -2.5, 27, 0, 12, 2.5, 0, 7, 5, 0];   // (arm frame, at the barrel's tip)
const MC_TUBES = [-19.6, -100.5, -15.6, -94.8, -11.6, -89];   // the missile tubes (the top one is where they come out)
const MC_DRIP = [-31, -5, -9, -1.5, 22, -3.5, 44, -19];   // where slime drips off the Zombie Mech
const MC_K = [0, 0];
// A pilot's mech: look -> { w: last walkT, mt: when it last changed, t: time, k: how much it's walking (eased) }. Walking =
// walkT changed in the last 0.25 s (a Wi-Fi guest gets a new walkT only every few frames).
const MC_WALK = new Map();
function mcMoving(o) {
  if (o.moving !== undefined) return clamp(+o.moving, 0, 1);
  if (o.wreck) return 0;
  if (!o.look) return o.zombie ? 1 : 0;
  let m = MC_WALK.get(o.look);
  if (!m) { m = { w: o.walkT, mt: -9, t: o.t, k: 0 }; MC_WALK.set(o.look, m); }
  if (o.t < m.t) { m.mt = -9; m.t = o.t; }   // (a new game: the clock started again)
  if (o.walkT !== m.w) { m.w = o.walkT; m.mt = o.t; }
  const dt = clamp(o.t - m.t, 0, 0.1); m.t = o.t;
  m.k = clamp(m.k + (o.t - m.mt < 0.25 ? 1 : -1) * dt * 7, 0, 1);
  return m.k;
}
function mcPoly(c, pts, n0, n1) {   // part of a fixed shape list (points n0..n1-1) as its own polygon, in the current path
  c.moveTo(pts[n0 * 2], pts[n0 * 2 + 1]);
  for (let i = n0 + 1; i < n1; i++) c.lineTo(pts[i * 2], pts[i * 2 + 1]);
  c.closePath();
}
function mcKnee(hx, hy, ax, ay, l1, l2) {   // two-bone IK, the knee bending forwards: into MC_K
  const dx = ax - hx, dy = ay - hy, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.5);
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  MC_K[0] = hx + Math.cos(a - b) * l1; MC_K[1] = hy + Math.sin(a - b) * l1;
}
function mcBone(c, x0, y0, x1, y1, w, col, lt) {   // a thick armored limb piece from (x0, y0) to (x1, y1); lt = its lit edge
  const L = Math.hypot(x1 - x0, y1 - y0);
  c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0));
  fillRR(c, -w * 0.3, -w / 2, L + w * 0.6, w, w * 0.4, col);
  if (lt) { c.fillStyle = lt; c.fillRect(w * 0.05, w / 2 - 5, L - w * 0.1, 3); }
  c.restore();
}
// A leg: the hip (hx, hy), the foot's middle on the ground at fx, lifted lift px.
function mcLeg(c, P, hx, hy, fx, lift, near) {
  const ay = -lift - MC.ankle, col = near ? P.plate : P.far, lt = near ? P.lt : P.farLt;
  mcKnee(hx, hy, fx, ay, MC.thigh, MC.shin);
  const kx = MC_K[0], ky = MC_K[1];
  c.save(); c.translate(fx, -lift); c.rotate(-lift * 0.012);   // the big foot (toes up a little as it swings)
  poly(c, MC_FOOT, col);
  c.fillStyle = P.joint; c.fillRect(-21, -3.5, 52, 3.5);
  if (near) {
    poly(c, MC_TOE, P.accent); c.fillStyle = P.stripe; c.beginPath(); mcPoly(c, MC_TOE_S, 0, 4); mcPoly(c, MC_TOE_S, 4, 8); c.fill();
    c.fillStyle = lt; c.fillRect(-9, -16.5, 18, 2.5);
  }
  c.restore();
  circle(c, fx, ay, 6.5, P.joint);   // the ankle, then the shin with a piston at the back
  mcBone(c, kx, ky, fx, ay, 22, col, lt);
  c.strokeStyle = P.jointLt; c.lineWidth = 3; c.beginPath(); c.moveTo(kx - 8, ky + 4); c.lineTo(fx - 9, ay - 6); c.stroke();
  mcBone(c, hx, hy, kx, ky, 27, col, lt);   // the thigh
  if (near && P.rust) { c.fillStyle = P.rust; c.beginPath(); c.ellipse((hx + kx) / 2 + 3, (hy + ky) / 2, 6, 4, 0.6, 0, Math.PI * 2); c.fill(); }
  circle(c, kx, ky, 10, P.joint);   // the knee and its pad
  c.save(); c.translate(kx, ky); c.rotate(Math.atan2(ay - ky, fx - kx) - Math.PI / 2);
  poly(c, MC_KNEE, near ? P.lt : P.farLt);
  c.fillStyle = near ? P.dk : P.far; c.fillRect(5, -2, 7, 2);
  c.restore();
}
// The far arm (hull frame, drawn behind the hull): a grabber claw reaching out in front of it, below the cannon.
function mcClaw(c, P, sw, wk, t) {
  const ex = 58 + sw * 3 - wk * 8, ey = -38 + wk * 22, wx = 64 + sw * 5 - wk * 16, wy = -10 + wk * 26;
  mcBone(c, 30, -58, ex, ey, 18, P.far, P.farLt);
  mcBone(c, ex, ey, wx, wy, 16, P.far, P.farLt);
  circle(c, ex, ey, 6, P.joint);
  const open = wk ? 0.15 : 0.3 + Math.sin(t * 1.3) * 0.15;
  c.save(); c.translate(wx, wy); c.rotate(Math.atan2(wy - ey, wx - ex) - 0.5);
  fillRR(c, -3, -8, 11, 16, 4, P.joint);   // the wrist, and two big fingers (the third is behind them)
  c.fillStyle = P.far; c.beginPath();
  for (let i = -1; i <= 1; i += 2) {
    const a = i * open, ca = Math.cos(a), sa = Math.sin(a), bx = 7, by = i * 4.5;   // (each finger turned by a about its root)
    c.moveTo(bx - sa * -3, by + ca * -3);
    c.lineTo(bx + ca * 12 - sa * (-3 * i - 1), by + sa * 12 + ca * (-3 * i - 1));
    c.lineTo(bx + ca * 18 - sa * (i * 3), by + sa * 18 + ca * (i * 3));
    c.lineTo(bx + ca * 11 - sa * (i * 1.5), by + sa * 11 + ca * (i * 1.5));
    c.lineTo(bx - sa * 3, by + ca * 3); c.closePath();
  }
  c.fill();
  c.restore();
}
// The pilot in the cockpit (hull frame): a player (o.look, the same face as drawCivilian, a bit smaller) with a headset,
// or a zombie with red eyes.
function mcPilot(c, o, zom, ga) {
  const k = o.look, skin = zom ? '#7fae6a' : k.skin;
  fillRR(c, 13, -31, 25, 15, 6, zom ? '#4a5446' : k.shirt);   // shoulders
  c.fillStyle = '#1c222a'; c.fillRect(37, -27, 3, 9);           // the control stick, and a hand on it
  circle(c, 38.5, -27, 3, skin);
  c.save(); c.translate(26, -31); c.scale(0.82, 0.82);
  circle(c, 0, -7, 10, skin);
  if (zom) {
    c.fillStyle = '#5a7e4a'; c.fillRect(-7, -14, 8, 4); c.fillRect(-9, -6, 3, 6);
    c.strokeStyle = '#2a2a22'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-8, -13); c.lineTo(-4, -19); c.moveTo(-3, -15); c.lineTo(1, -20); c.moveTo(2, -16); c.lineTo(7, -19); c.stroke();
    c.globalAlpha = ga * 0.45; circle(c, 6, -7, 3.6, '#ff3a2a'); c.globalAlpha = ga; circle(c, 6, -7, 1.7, '#ff4a3a');
    c.fillStyle = '#2a0f12'; c.fillRect(3, -1.5, 7, 3.4); c.fillStyle = '#e8e0c8'; c.fillRect(4, -1.5, 1.5, 1.5); c.fillRect(7, -1.5, 1.5, 1.5);
  } else {
    circle(c, -3.5, -6, 2.6, k.skinD);
    c.fillStyle = k.hair; c.beginPath(); c.arc(0, -8, 10.6, Math.PI * 0.92, Math.PI * 2.08); c.closePath(); c.fill();
    c.fillRect(-10, -9, 5, 7);
    if (k.cap) { fillRR(c, -10, -19, 20, 8, 4, k.cap); fillRR(c, 4, -13.5, 12, 3.5, 1.5, k.cap); }
    circle(c, 6, -7, 1.5, '#1d1d24');
    c.fillStyle = k.hair; c.fillRect(3.5, -11.5, 5, 1.6);
    c.fillStyle = '#9a4a3a'; c.fillRect(5, -2.5, 3.5, 1.4);
    c.strokeStyle = '#1e232a'; c.lineWidth = 2; c.beginPath(); c.arc(0, -7, 11.2, Math.PI * 1.1, Math.PI * 1.75); c.stroke();   // the headset
    fillRR(c, -4.5, -10, 5, 7, 2, '#1e232a');
    c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1, -4); c.quadraticCurveTo(2, 1, 6, 0.5); c.stroke();   // its microphone
  }
  c.restore();
}
function mcSmoke(c, x, y, n, big, t, ga) {   // smoke puffs rising from (x, y), worked out from the time (no particles)
  for (let i = 0; i < n; i++) {
    const u = (t * (0.5 + big * 0.15) + i / n) % 1;
    c.globalAlpha = ga * (1 - u) * (0.45 + big * 0.15);
    circle(c, x - u * 16 + Math.sin(t * 2 + i * 2.1) * 4, y - u * (38 + big * 34), 4 + u * (8 + big * 9), big ? '#2c2a2a' : '#5a5a60');
  }
  c.globalAlpha = ga;
}
function drawMech(c, x, y, o) {
  const zom = !!o.zombie, parked = !o.look && !zom, t = o.t || 0;
  const P = o.hurt > 0 ? (zom ? MC_PAL.white : MC_PAL.hit) : zom ? MC_PAL.zombie : MC_PAL.guard;
  const wk = o.wreck ? (zom ? clamp((o.deadT || 0) * 2.5, 0, 1) : 1) : 0;   // how far it has slumped
  const mv = mcMoving(o) * (1 - wk), w = o.walkT || 0, sw = Math.sin(w), cw = Math.cos(w);
  const A = MC.stride[zom ? 1 : 0] * mv, lift = MC.lift * mv;
  const bob = -Math.abs(sw) * 3 * mv + (parked ? 5 : 0) + wk * 16;   // (+ = lower)
  const tilt = mv * (0.03 + Math.sin(w * 2) * 0.012) + (parked ? 0.03 : 0) + wk * 0.2;
  const hipY = MC.hip + bob, hp = clamp(o.hp === undefined ? 1 : o.hp, 0, 1), power = clamp(o.power === undefined ? 1 : o.power, 0, 1);
  const aim = lerp(o.aim || 0, 1.25, wk), kick = (o.recoil || 0) * 5, on = !parked && !o.wreck, ga = c.globalAlpha;
  c.save(); c.translate(x, y); if (o.facing < 0) c.scale(-1, 1);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // Behind: the far missile pod and the far arm's claw.
  c.save(); c.translate(0, hipY); c.rotate(tilt);
  c.save(); c.translate(-7, -5); poly(c, MC_POD, P.far); c.restore();
  mcClaw(c, P, sw * mv, wk, t);
  c.restore();
  // The legs: one step per PI of walkT (a foot lands at every multiple of PI, when mechWalk thuds).
  mcLeg(c, P, -10, hipY + 2, MC.foot[1] + A * cw, Math.max(0, -sw) * lift, false);
  fillRR(c, -25, hipY - 8, 46, 18, 7, P.joint);   // the pelvis
  mcLeg(c, P, 6, hipY + 2, MC.foot[0] - A * cw, Math.max(0, sw) * lift, true);
  // The hull.
  c.save(); c.translate(0, hipY); c.rotate(tilt);
  poly(c, MC_POD, P.plate);   // the missile pod on its back, its tubes facing up and forwards
  c.fillStyle = P.lt; c.fillRect(-42, -106, 22, 2.5);
  poly(c, MC_POD_FACE, P.lt);
  c.fillStyle = P.accent; c.fillRect(-48, -92, 37, 4.5);
  c.fillStyle = P.stripe; c.beginPath(); for (let i = 0; i < 5; i++) { const sx = -46 + i * 7; c.moveTo(sx, -87.5); c.lineTo(sx + 3, -87.5); c.lineTo(sx + 5, -92); c.lineTo(sx + 2, -92); c.closePath(); } c.fill();
  c.fillStyle = P.joint; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(MC_TUBES[i * 2] + 3, MC_TUBES[i * 2 + 1]); c.arc(MC_TUBES[i * 2], MC_TUBES[i * 2 + 1], 3, 0, Math.PI * 2); } c.fill();
  if (on || zom) { c.fillStyle = zom ? '#9a4a24' : '#e04a32'; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(MC_TUBES[i * 2] + 1.6, MC_TUBES[i * 2 + 1]); c.arc(MC_TUBES[i * 2], MC_TUBES[i * 2 + 1], 1.6, 0, Math.PI * 2); } c.fill(); }   // the missiles' noses
  poly(c, MC_HULL, P.plate); poly(c, MC_HULL_LO, P.dk); poly(c, MC_HULL_HI, P.lt);
  c.strokeStyle = P.dk; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-20, -79); c.lineTo(-20, -28); c.moveTo(-46, -50); c.lineTo(-20, -50); c.stroke();   // panel seams
  c.fillStyle = P.joint; c.beginPath(); for (let i = 0; i < 3; i++) c.rect(-44, -73 + i * 6, 12, 3); c.fill();   // vents
  poly(c, MC_BADGE, P.accent); poly(c, MC_BOLT, P.stripe);
  if (zom) {   // rust, junk patched on with rivets, a plank, a hazard plate, green slime over the badge
    c.fillStyle = P.rust; c.beginPath(); c.ellipse(-34, -18, 9, 5, 0.2, 0, Math.PI * 2); c.moveTo(38, -12); c.ellipse(30, -12, 8, 4, -0.3, 0, Math.PI * 2); c.moveTo(-6, -71); c.ellipse(-12, -71, 6, 3.5, 0, 0, Math.PI * 2); c.fill();
    fillRR(c, -16, -66, 18, 15, 2, P === MC_PAL.white ? '#f4f4f4' : '#8c8c80'); fillRR(c, -8, -34, 24, 6, 1, P === MC_PAL.white ? '#f4f4f4' : '#7a5a34');
    c.fillStyle = P.stripe; c.beginPath(); c.arc(-14, -64, 1, 0, Math.PI * 2); c.moveTo(1, -64); c.arc(0, -64, 1, 0, Math.PI * 2); c.moveTo(-13, -53); c.arc(-14, -53, 1, 0, Math.PI * 2); c.moveTo(1, -53); c.arc(0, -53, 1, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#6fbf3a'; c.beginPath(); c.ellipse(-29, -38, 6, 4, 0.5, 0, Math.PI * 2); c.fill();
  }
  // The light bar: how much power is left (blue; red and flickering when it's nearly out; dim when it's parked).
  fillRR(c, -40, -21.5, 38, 8.5, 2, P.frame);
  const n = o.wreck ? (Math.sin(t * 7) > 0.3 ? 1 : 0) : Math.ceil(power * 5 - 0.001), low = o.wreck || power < 0.2, blink = Math.sin(t * 19) > -0.3;
  for (let i = 0; i < 5; i++) {
    c.globalAlpha = ga * (i < n && parked && !o.wreck ? 0.45 : 1);
    c.fillStyle = i < n ? (low ? (blink ? '#ff4a3a' : '#6a1a14') : P.light) : '#11161c';
    c.fillRect(-38 + i * 7, -19.5, 5.5, 4.5);
  }
  c.globalAlpha = ga;
  if (on && n) mcGlow(c, -21, -17, 24, low ? 'red' : P.glow, low && !blink ? 0.12 : 0.3);
  // The head: a sensor visor (the eyes) and an antenna with a light.
  c.strokeStyle = P.jointLt; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-1, -96); if (zom) { c.lineTo(-4, -104); c.lineTo(2, -110); } else c.lineTo(-5, -111); c.stroke();
  circle(c, zom ? 2 : -5, zom ? -110 : -111, 2.1, on && Math.sin(t * 4) > 0 ? P.light : P.jointLt);
  fillRR(c, -6, -97, 28, 17, 6, P.plate); c.fillStyle = P.lt; c.fillRect(-2, -97, 18, 2.5);
  if (zom) {
    fillRR(c, 5, -93, 17, 7, 2.5, '#141410');
    if (!o.wreck) { circle(c, 11, -89.5, 2.2, P.eye); circle(c, 18, -89.5, 2, P.eye); mcGlow(c, 14.5, -89.5, 12, 'green', 0.6); }
  } else {
    c.globalAlpha = ga * (on ? 1 : 0.4); fillRR(c, 5, -92.5, 17, 6, 2.5, o.wreck ? '#2a3a44' : P.eye); c.globalAlpha = ga;
    if (on) mcGlow(c, 14, -89.5, 14, 'blue', 0.45);
  }
  // The cockpit: dark inside, the seat, the pilot, then the glass (parked: the glass is tipped open and the seat is empty).
  c.beginPath(); c.moveTo(6, -20); c.lineTo(6, -48); c.quadraticCurveTo(8, -56, 24, -56); c.quadraticCurveTo(44, -55, 48, -40); c.quadraticCurveTo(50, -24, 42, -20); c.closePath();
  c.fillStyle = parked ? '#2a3442' : P.cab; c.fill(); c.strokeStyle = P.frame; c.lineWidth = 4; c.stroke();
  fillRR(c, 8, -50, 8, 31, 3, parked ? '#46505e' : '#2a323e');
  if (parked) { fillRR(c, 9, -27, 24, 6, 3, '#46505e'); c.fillStyle = '#1c222a'; c.fillRect(37, -29, 3, 10); circle(c, 38.5, -30, 2.6, '#c83a2a'); }   // the empty seat, the stick
  if (o.look || zom) mcPilot(c, o, zom, ga);
  if (parked && !o.wreck) {   // tipped open on a hinge at the top of the window
    c.save(); c.translate(7, -52); c.rotate(-0.5); c.translate(-7, 52);
    c.beginPath(); c.moveTo(6, -24); c.lineTo(6, -48); c.quadraticCurveTo(8, -56, 24, -56); c.quadraticCurveTo(44, -55, 48, -40); c.quadraticCurveTo(50, -28, 43, -24); c.closePath();
    c.fillStyle = 'rgba(170,225,255,0.45)'; c.fill(); c.strokeStyle = P.frame; c.lineWidth = 3; c.stroke();
    poly(c, MC_SHINE, P.shine);
    c.restore();
  } else {
    c.beginPath(); c.moveTo(6, -20); c.lineTo(6, -48); c.quadraticCurveTo(8, -56, 24, -56); c.quadraticCurveTo(44, -55, 48, -40); c.quadraticCurveTo(50, -24, 42, -20); c.closePath();
    c.fillStyle = P.glass; c.fill();
    poly(c, MC_SHINE, P.shine);
    if (zom || o.wreck) {   // cracked glass (and slime on the Zombie Mech's)
      if (zom) { c.fillStyle = 'rgba(111,191,58,0.5)'; c.beginPath(); c.ellipse(36, -24, 9, 3.5, -0.2, 0, Math.PI * 2); c.fill(); }
      c.strokeStyle = 'rgba(230,245,255,0.85)'; c.lineWidth = 1; c.beginPath();
      c.moveTo(40, -45); c.lineTo(44, -50); c.moveTo(40, -45); c.lineTo(47, -42); c.moveTo(40, -45); c.lineTo(37, -36); c.lineTo(39, -29);
      c.moveTo(40, -45); c.lineTo(33, -49); c.lineTo(28, -47); c.moveTo(37, -36); c.lineTo(31, -33);
      if (o.wreck) { c.moveTo(18, -52); c.lineTo(22, -44); c.lineTo(17, -37); c.moveTo(22, -44); c.lineTo(29, -41); }
      c.stroke();
    }
  }
  fillRR(c, -6, -10, 28, 19, 6, P.plate); c.fillStyle = P.lt; c.fillRect(-3, -10, 22, 2.5);   // the hip plate over the near thigh
  // Damage: dents, and sparks and smoke worked out from the time.
  if (hp < 0.5 || o.wreck) {
    c.fillStyle = 'rgba(20,24,30,0.4)'; c.beginPath(); c.ellipse(-30, -60, 5, 3.5, 0.4, 0, Math.PI * 2); c.moveTo(14, -14); c.ellipse(10, -14, 4, 3, 0, 0, Math.PI * 2);
    if (hp < 0.25 || o.wreck) { c.moveTo(-6, -40); c.ellipse(-10, -40, 4, 5, 0, 0, Math.PI * 2); c.moveTo(-36, -30); c.ellipse(-40, -30, 3, 4, 0, 0, Math.PI * 2); }
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1; c.beginPath(); c.arc(-30, -60, 5, 3.6, 5.2); c.moveTo(6, -16); c.arc(10, -14, 4, 3.6, 5.2); c.stroke();
  }
  // The cannon arm: a rotary 30mm on the shoulder, turned to the aim; it kicks back as it fires.
  c.save(); c.translate(MC.gx - Math.cos(aim) * kick, MC.gy - Math.sin(aim) * kick); c.rotate(aim);
  circle(c, 0, 0, 13, P.joint); circle(c, 0, 0, 5, P.jointLt);
  fillRR(c, -3, -12, 35, 24, 8, P.plate); c.fillStyle = P.lt; c.fillRect(3, -12, 25, 3);
  c.fillStyle = P.dk; c.fillRect(3, 6, 25, 3);
  fillRR(c, 4, -20, 21, 9, 3, P.dk); c.fillStyle = P.accent; c.fillRect(8, -18.5, 3, 6); c.fillRect(14, -18.5, 3, 6);   // the ammo box on top
  if (zom) { c.fillStyle = P === MC_PAL.white ? '#ffffff' : '#8a8a84'; c.fillRect(16, -12.5, 5, 25); c.fillStyle = P.rust; c.beginPath(); c.ellipse(6, 2, 5, 3, 0, 0, Math.PI * 2); c.fill(); }   // duct tape and rust
  fillRR(c, 28, -10, 16, 20, 4, P.joint);   // the rotary housing
  const bk = kick * 0.6, spin = o.firing ? Math.floor(t * 50) % 3 : 0;
  c.fillStyle = P.barrel; c.fillRect(42 - bk, -7, 22, 13);
  c.fillStyle = P.barrelLt; c.beginPath(); for (let i = 0; i < 3; i++) c.rect(42 - bk, -6.2 + ((i + spin) % 3) * 4.3, 22, 1.3); c.fill();
  fillRR(c, 51 - bk, -8.5, 4, 16, 1.5, P.joint);
  fillRR(c, 60 - bk, -8.5, 6, 16, 2, P.joint);   // the muzzle (its end is MC.tip from the shoulder)
  if (o.firing && (!zom || Math.floor(t * 24) % 2 === 0)) {
    c.save(); c.translate(MC.tip + 1, -1); c.globalCompositeOperation = 'lighter';
    poly(c, MC_FLASH, '#ffd36b'); circle(c, 4, 0, 6, '#fff4c0');
    c.restore();
    mcGlow(c, MC.tip + 6, -1, 34, 'fire', 0.8);
  }
  c.restore();
  // The shoulder plate over the arm's joint.
  fillRR(c, 11, -89, 40, 27, 11, P.plate); c.fillStyle = P.lt; c.fillRect(18, -89, 26, 3);
  c.fillStyle = P.accent; c.fillRect(13, -78, 36, 4);
  c.fillStyle = P.stripe; c.beginPath(); for (let i = 0; i < 5; i++) { const sx = 15 + i * 7; c.moveTo(sx, -74); c.lineTo(sx + 3, -74); c.lineTo(sx + 5, -78); c.lineTo(sx + 2, -78); c.closePath(); } c.fill();
  circle(c, 17, -68, 1.6, P.dk); circle(c, 45, -68, 1.6, P.dk);
  if (zom) {
    c.fillStyle = P.rust; c.beginPath(); c.ellipse(38, -84, 7, 3.5, 0, 0, Math.PI * 2); c.fill();
    if (P !== MC_PAL.white && !o.wreck) {   // slime dripping off it
      c.fillStyle = '#86c84a';
      for (let i = 0; i < 4; i++) { const dx = MC_DRIP[i * 2], dy = MC_DRIP[i * 2 + 1], L = 3 + 6 * (0.5 + 0.5 * Math.sin(t * 1.7 + i * 1.9)); c.fillRect(dx - 1.2, dy, 2.4, L); circle(c, dx, dy + L, 1.9); }
    }
  }
  if (hp < 0.5 || o.wreck) {   // sparks from torn wires, smoke from the back
    for (let i = 0; i < 2; i++) {
      if ((t * 3.1 + i * 0.47) % 1 > 0.3) continue;
      const sx = i ? 44 : -40, sy = i ? -30 : -44, s = Math.floor(t * 20 + i * 7) % 3;
      c.strokeStyle = '#fff2a8'; c.lineWidth = 1.4; c.beginPath();
      c.moveTo(sx, sy); c.lineTo(sx + (i ? 8 : -8), sy - 5 - s * 2); c.moveTo(sx, sy); c.lineTo(sx + (i ? 5 : -5), sy + 6 - s); c.moveTo(sx, sy); c.lineTo(sx + (i ? 9 : -9), sy + 1 + s);
      c.stroke();
      mcGlow(c, sx, sy, 9, 'fire', 0.7);
    }
    mcSmoke(c, -36, -82, o.wreck ? 5 : hp < 0.25 ? 4 : 3, o.wreck ? 1 : 0, t, ga);
    if (o.wreck) mcSmoke(c, 30, -58, 3, 1, t + 0.37, ga);
  }
  c.restore();
  c.restore();
}

// ---- The Zombie Drummer (ZTYPES.drummer) ---------------------------------------------------------------------------
// A marching-band zombie: a tall shako with a plume, a jacket (z.shirt: red or blue) with gold braid, a high collar and an
// epaulette, white trousers with a stripe, spats, white gloves, and a big bass drum on its chest beaten with two mallets.
// Its beat (drumBeat in js/mech.js) sets z.atkAnim: the near mallet comes DOWN on the drum (drumrHit), then goes back up.
const DRUMR = { gold: '#e8c048', goldDk: '#a8842a', head: '#f2ede0', felt: '#e4e0d4', hat: '#1c1c26', white: '#f4f4ee' };
const DRUMR_COLS = {};
const drumrCols = shirt => DRUMR_COLS[shirt] || (DRUMR_COLS[shirt] = { dk: shade(shirt, -0.38), lt: shade(shirt, 0.3) });
const DRUMR_LUGS = []; for (let i = 0; i < 8; i++) DRUMR_LUGS.push(Math.cos(i * Math.PI / 4 + 0.39), Math.sin(i * Math.PI / 4 + 0.39));
const DRUMR_HAT = [-8.5, -8, 9.5, -8, 10.8, -28, -9.6, -28];
const DRUMR_BADGE = [-2.6, -23.5, 4, -23.5, 4, -17.5, 0.7, -14.5, -2.6, -17.5];
const DRUMR_VISOR = [8, -9.2, 17, -7, 16, -5.2, 8, -6.4];
const drumrHit = z => (z.atkAnim > 0 && !z.dead ? clamp(z.atkAnim / 0.25, 0, 1) : 0);   // 1 = the mallet just hit the drum, 0 = up and ready
function drumrMallet(c, x, y, a, fl) {   // held at (x, y), the felt head 12 px along a
  const ex = x + Math.cos(a) * 12, ey = y + Math.sin(a) * 12;
  c.strokeStyle = fl ? '#ffffff' : '#c8a878'; c.lineWidth = 1.8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x - Math.cos(a) * 3, y - Math.sin(a) * 3); c.lineTo(ex, ey); c.stroke(); c.lineCap = 'butt';
  circle(c, ex, ey, 3.7, fl ? '#ffffff' : DRUMR.felt); if (!fl) circle(c, ex - 0.9, ey - 1, 1.5, '#ffffff');
}
// In the body's frame (gearBody): shoes and spats, the far mallet, the cross-belt and braid, the collar, the drum.
function drummerBody(c, z, tw, fl) {
  const W = col => (fl ? '#ffffff' : col), K = drumrCols(z.shirt), bw = tw / 9, dead = z.dead;
  const walk = dead ? 0 : Math.sin(z.walkT), bodyA = 0.08 + Math.sin(G.t * 2 + z.phase) * 0.03;
  for (let i = 0; i < 2; i++) {   // a stripe down each trouser leg, white spats and shiny black shoes (they swing with the legs)
    c.save(); c.translate((i ? 3 : -3) * bw, -1); c.rotate((i ? -walk : walk) * 0.45 - bodyA);
    if (!fl) { c.fillStyle = i ? z.shirt : K.dk; c.fillRect(-1.1, 3, 2.2, 12); }
    fillRR(c, -3.5 * bw - 0.5, 18.5, 7 * bw + 5, 6, 2, W('#16161c'));
    fillRR(c, -3.5 * bw, 14.5, 7 * bw, 5.5, 1.5, W(i ? DRUMR.white : '#d8d8d0'));
    if (!fl && i) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(3 * bw, 20, 4, 1.2); }
    c.restore();
  }
  const atk = z.atkAnim > 0 ? Math.sin((1 - z.atkAnim / 0.35) * Math.PI) : 0;   // (drawZombie's far arm goes up with this)
  const fa = -0.04 + Math.sin(z.walkT + 1) * 0.08 - atk * 0.9;
  if (!dead) drumrMallet(c, -bw + Math.cos(fa) * 24, -21 + Math.sin(fa) * 24, 0.64 - atk * 2.2, fl);   // the far mallet: on the far drum head (it pops up on the beat)
  if (!fl) {
    c.fillStyle = DRUMR.white; c.beginPath(); c.moveTo(-tw * 0.8, -26); c.lineTo(-tw * 0.35, -26); c.lineTo(tw * 0.75, -3); c.lineTo(tw * 0.3, -3); c.closePath(); c.fill();   // the white cross-belt
    c.fillStyle = DRUMR.gold; c.fillRect(-tw, -4.2, tw * 2, 1.8);   // gold braid on the hem and across the back
    c.beginPath(); for (let i = 0; i < 3; i++) { c.rect(-tw, -21.5 + i * 5, tw * 0.55, 1.4); c.moveTo(-tw * 0.45 + 1.3, -20.8 + i * 5); c.arc(-tw * 0.45, -20.8 + i * 5, 1.3, 0, Math.PI * 2); } c.fill();
  }
  // The bass drum on its chest, the head facing us; it jumps a little on the beat.
  const hit = drumrHit(z), R = 8.6 * bw, dx = tw + 3, dy = -12 + (hit > 0.8 ? 0.8 : 0);
  c.strokeStyle = W(DRUMR.white); c.lineWidth = 2; c.beginPath(); c.moveTo(-tw * 0.15, -26); c.lineTo(dx - R * 0.7, dy - R * 0.7); c.moveTo(tw * 0.55, -26); c.lineTo(dx - R * 0.1, dy - R); c.stroke();   // the straps
  circle(c, dx - 2.8, dy + 0.4, R, W(K.dk));   // the shell (a little of its side shows)
  circle(c, dx, dy, R, W(z.shirt));            // the hoop
  circle(c, dx, dy, R - 2.3, W(DRUMR.head));   // the drum head
  if (!fl) {
    c.fillStyle = DRUMR.gold; c.beginPath();
    for (let i = 0; i < 8; i++) { const lx = dx + DRUMR_LUGS[i * 2] * (R - 1.1), ly = dy + DRUMR_LUGS[i * 2 + 1] * (R - 1.1); c.moveTo(lx + 0.95, ly); c.arc(lx, ly, 0.95, 0, Math.PI * 2); }
    c.fill();
    c.strokeStyle = z.shirt; c.lineWidth = 1.2; c.beginPath(); c.arc(dx, dy, R * 0.62, 0, Math.PI * 2); c.stroke();   // a ring painted on it, and a big music note
    c.fillStyle = z.shirt; c.beginPath(); c.ellipse(dx - 1.6, dy + 3, 2.4, 1.8, -0.4, 0, Math.PI * 2); c.fill();
    c.fillRect(dx + 0.3, dy - 5.5, 1.3, 8.6); c.beginPath(); c.moveTo(dx + 1.6, dy - 5.5); c.quadraticCurveTo(dx + 5, dy - 4, dx + 3.6, dy - 0.8); c.quadraticCurveTo(dx + 3.4, dy - 3, dx + 1.6, dy - 3.2); c.fill();
    c.strokeStyle = 'rgba(70,30,30,0.6)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(dx + R * 0.15, dy - R * 0.75); c.lineTo(dx + R * 0.32, dy - R * 0.45); c.lineTo(dx + R * 0.18, dy - R * 0.3); c.stroke();   // a rip
    if (hit > 0.45) {   // BOOM: it shakes
      c.strokeStyle = 'rgba(255,236,170,0.9)'; c.lineWidth = 1.2; c.beginPath();
      c.arc(dx, dy, R + 2.5, -1.2, -0.2); c.moveTo(dx + (R + 5.5) * Math.cos(0.3), dy + (R + 5.5) * Math.sin(0.3)); c.arc(dx, dy, R + 5.5, 0.3, 0.9); c.stroke();
    }
  }
}
// In the head's frame (gearHead): the tall shako with its plume, gold bands, a badge, a shiny visor and a chin strap.
function drummerHat(c, z, fl) {
  const W = col => (fl ? '#ffffff' : col), sway = z.dead ? 0 : Math.sin(G.t * 3 + z.phase) * 1.6 + Math.sin(z.walkT) * 1.3;
  if (!fl) { c.strokeStyle = DRUMR.gold; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6.5, -8); c.quadraticCurveTo(-2.5, 9, 7, 7.5); c.stroke(); }   // chin strap
  c.fillStyle = W('#f8f6f0'); c.beginPath(); c.moveTo(0, -27); c.quadraticCurveTo(-7 + sway * 0.3, -37, -2 + sway, -48); c.quadraticCurveTo(7 + sway * 0.5, -37, 5, -27); c.closePath(); c.fill();   // the plume
  if (!fl) { c.fillStyle = z.shirt; c.beginPath(); c.moveTo(0.3, -27); c.quadraticCurveTo(-2.5, -32, -0.5, -35); c.quadraticCurveTo(4, -32, 4.7, -27); c.closePath(); c.fill(); }
  poly(c, DRUMR_HAT, W(DRUMR.hat));
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.1)'; c.fillRect(-7, -26, 3, 16); }
  c.fillStyle = W(DRUMR.gold); c.fillRect(-9.8, -29.6, 20.8, 2.6); c.fillRect(-8.8, -11, 18.6, 2.4);   // gold bands
  poly(c, DRUMR_BADGE, W(DRUMR.gold)); if (!fl) circle(c, 0.7, -19.5, 1.7, z.shirt);
  poly(c, DRUMR_VISOR, W('#0c0c10'));
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(9.5, -8.6, 5, 0.9); }
}
// After the near arm (gearHand): a long jacket sleeve with a gold cuff, an epaulette, a white glove and the mallet.
function drummerArm(c, z, bw, a, fl) {
  const W = col => (fl ? '#ffffff' : col);
  c.save(); c.translate(2 * bw, -21); c.rotate(a);
  fillRR(c, -3, -3.8 * bw, 21, 7.6 * bw, 3, W(z.shirt));
  c.fillStyle = W(DRUMR.gold); c.fillRect(15, -3.8 * bw, 3, 7.6 * bw);
  fillRR(c, -4, -3.8 * bw - 2, 11, 4, 2, W(DRUMR.gold));   // a gold epaulette on the shoulder, with a fringe
  if (!fl) { c.fillStyle = DRUMR.goldDk; c.beginPath(); for (let i = 0; i < 4; i++) c.rect(-3 + i * 2.6, -3.8 * bw + 1.5, 1, 2.6); c.fill(); }
  c.restore();
  if (z.dead) return;
  const hx = 2 * bw + Math.cos(a) * 24, hy = -21 + Math.sin(a) * 24;
  drumrMallet(c, hx, hy, lerp(-1.0, -3.1, drumrHit(z)), fl);   // up and forwards, then flat on the drum head
  circle(c, hx, hy, 2.6 * bw, W(DRUMR.white));   // a white glove
}

// ---- The Marble Statue (ZTYPES.statue) -----------------------------------------------------------------------------
// A park statue come alive: an old-time hero (nobody real) in a long stone coat with a short cape, curly stone hair and
// beard, a laurel wreath and a stone sword. Cyan light glows through its cracks (and its eyes: z.eye), moss grows on it
// and chips are missing. Its skin, shirt and pants colours are marble already. Stiff, heavy arm swings (gearArm).
const MARBLE = { glow: '#36d8ff', halo: 'rgba(70,220,255,0.38)', moss: '#7c9a52', mossDk: '#5a7a3c', leaf: '#a9b89a', leafDk: '#86977a' };
const MARBLE_COLS = {};
const marbleCols = col => MARBLE_COLS[col] || (MARBLE_COLS[col] = { dk: shade(col, -0.13), dk2: shade(col, -0.3), lt: shade(col, 0.05) });
// (The statue is always big: bw 1.4, so tw = 12.6 in drawZombie. Shapes in the body's frame:)
const MARBLE_COAT = [-12.6, -6, 12.6, -6, 15.6, 13, 6, 15.5, 2.5, 12.5, -1, 15, -15.6, 15];
const MARBLE_CRACK = [-4, -25, 1, -19, -2, -14, 3, -8, 1, -3, 5, 4, 3, 10];
const MARBLE_CRACK2 = [-12.6, -14, -8, -12, -9, -8];
const MARBLE_CHIP = [8.6, -26, 12.6, -26, 12.6, -20.5, 10.4, -22.4];   // a chip off its shoulder
const MARBLE_FACE = [3.5, -9, 1.5, -5, 3, -3.5, 1, 1];   // (head frame)
const MARBLE_CURLS = [-7, -8.5, 3.2, -3.5, -10, 3.4, 1.5, -10.3, 3, -9.5, -4, 3, -8.8, 0.5, 2.6, 5.5, -9.6, 2.6];   // x, y, r (head frame)
const MARBLE_BEARD = [0.5, 7.5, 3, 4.5, 8.8, 2.8, 8.5, 6.5, 2.5, -2.5, 6, 2.6];
const MARBLE_LEAVES = [-8.8, -4, -1.9, -7, -7, -1.2, -5, -9.8, -0.9, -3, -8.2, -2.2, -1, -11, -0.6, 1.5, -9, -2.6, 4, -11, -0.3, 6.5, -9, 2.4];   // x, y, angle
const MARBLE_BLADE = [3, -2.2, 25, -2.6, 30, 0, 25, 2.6, 3, 2.2];   // (sword frame: along the blade from the hilt)
const MARBLE_NOTCH = [15, -2.5, 18.5, -2.55, 16.8, -0.6];
const MARBLE_SCRACK = [8, 0.5, 11, -1, 13, 1, 16, 0];
function marbleCrack(c, pts, fl) {   // a crack with cyan light glowing out of it
  if (fl) return;
  c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.lineJoin = 'round'; c.strokeStyle = MARBLE.halo; c.lineWidth = 3.4; c.stroke();
  c.strokeStyle = MARBLE.glow; c.lineWidth = 1.1; c.stroke(); c.lineJoin = 'miter';
}
// In the body's frame (gearBody): the cape, the long coat with its folds and buttons, a chip, moss and the glowing crack.
function marbleBody(c, z, tw, fl) {
  const W = col => (fl ? '#ffffff' : col), K = marbleCols(z.shirt), sw = z.dead ? 0 : Math.sin(z.walkT * 0.5) * 1.5;
  c.fillStyle = W(K.dk); c.beginPath(); c.moveTo(-tw + 3, -26); c.quadraticCurveTo(-tw - 9, -15, -tw - 7 - sw, 7); c.lineTo(-tw - 1, 4); c.lineTo(-tw, -10); c.closePath(); c.fill();   // the cape
  poly(c, MARBLE_COAT, W(z.shirt));   // the coat's tails, down over the legs
  if (fl) return;
  c.fillStyle = 'rgba(70,70,80,0.13)'; c.fillRect(-tw, -26, tw * 0.55, 41);   // shade on the back
  c.strokeStyle = K.dk2; c.lineWidth = 1; c.beginPath();   // carved folds, the lapel and the coat's edge
  c.moveTo(-tw * 0.45, -4); c.lineTo(-tw * 0.65, 14); c.moveTo(tw * 0.15, -4); c.lineTo(tw * 0.1, 12); c.moveTo(tw * 0.65, -5); c.lineTo(tw * 0.95, 12.5);
  c.moveTo(tw * 0.15, -26); c.lineTo(tw * 0.62, -13); c.lineTo(tw * 0.85, -6); c.stroke();
  c.fillStyle = K.dk2; c.beginPath(); c.arc(tw * 0.8, -18, 1.2, 0, Math.PI * 2); c.moveTo(tw * 0.85 + 1.2, -11); c.arc(tw * 0.85, -11, 1.2, 0, Math.PI * 2); c.fill();   // buttons
  c.fillStyle = K.dk; c.fillRect(-tw, -7.5, tw * 2, 2.6);   // a belt
  poly(c, MARBLE_CHIP, K.dk2);
  c.fillStyle = MARBLE.moss; c.beginPath(); c.ellipse(-tw * 0.45, -25.5, 5.5, 2.4, 0, 0, Math.PI * 2); c.moveTo(-tw * 0.3 + 4, 14); c.ellipse(-tw * 0.3, 14, 4, 1.8, 0, 0, Math.PI * 2); c.fill();   // moss
  c.fillStyle = MARBLE.mossDk; c.beginPath(); c.arc(-tw * 0.6, -25, 1.1, 0, Math.PI * 2); c.moveTo(-tw * 0.3 + 1, -24.6); c.arc(-tw * 0.3, -24.6, 1, 0, Math.PI * 2); c.fill();
  marbleCrack(c, MARBLE_CRACK, fl); marbleCrack(c, MARBLE_CRACK2, fl);
}
// In the head's frame (gearHead): curly hair and beard, the laurel wreath, a chip off the top, the crack across its face.
function marbleHead(c, z, fl) {
  const W = col => (fl ? '#ffffff' : col), K = marbleCols(z.skin);
  c.fillStyle = W(K.dk); c.beginPath();
  for (let i = 0; i < MARBLE_CURLS.length; i += 3) { c.moveTo(MARBLE_CURLS[i] + MARBLE_CURLS[i + 2], MARBLE_CURLS[i + 1]); c.arc(MARBLE_CURLS[i], MARBLE_CURLS[i + 1], MARBLE_CURLS[i + 2], 0, Math.PI * 2); }
  for (let i = 0; i < MARBLE_BEARD.length; i += 3) { c.moveTo(MARBLE_BEARD[i] + MARBLE_BEARD[i + 2], MARBLE_BEARD[i + 1]); c.arc(MARBLE_BEARD[i], MARBLE_BEARD[i + 1], MARBLE_BEARD[i + 2], 0, Math.PI * 2); }
  c.fill();
  if (!fl) { c.fillStyle = '#2a0f12'; c.fillRect(1.5, 3, 7, 2.6); }   // (its mouth shows through the beard)
  c.strokeStyle = W(MARBLE.leafDk); c.lineWidth = 1.2; c.beginPath(); c.moveTo(-9, -3); c.quadraticCurveTo(-3, -11, 7, -9); c.stroke();   // the wreath
  c.fillStyle = W(MARBLE.leaf); c.beginPath();
  for (let i = 0; i < MARBLE_LEAVES.length; i += 3) { const x = MARBLE_LEAVES[i], y = MARBLE_LEAVES[i + 1], a = MARBLE_LEAVES[i + 2]; c.moveTo(x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4); c.ellipse(x, y, 3.4, 1.5, a, 0, Math.PI * 2); }
  c.fill();
  if (fl) return;
  c.fillStyle = MARBLE.moss; c.beginPath(); c.ellipse(-4, -10, 3, 1.4, 0.2, 0, Math.PI * 2); c.fill();
  poly(c, MARBLE_CHIP_HEAD, K.dk2);
  marbleCrack(c, MARBLE_FACE, fl);
}
const MARBLE_CHIP_HEAD = [5, -9.4, 8.8, -8.4, 7, -6.5];
// After the near arm (gearHand): the coat sleeve with a cuff, and a stone sword in its fist (chipped, cracked).
function marbleArm(c, z, bw, a, fl) {
  const W = col => (fl ? '#ffffff' : col), K = marbleCols(z.shirt);
  c.save(); c.translate(2 * bw, -21); c.rotate(a);
  fillRR(c, -3, -3.9 * bw, 20, 7.8 * bw, 3, W(z.shirt));
  if (!fl) { c.fillStyle = K.dk; c.fillRect(14, -3.9 * bw, 2.6, 7.8 * bw); marbleCrack(c, MARBLE_ACRACK, fl); }
  c.restore();
  if (z.dead) return;
  const hx = 2 * bw + Math.cos(a) * 24, hy = -21 + Math.sin(a) * 24;
  c.save(); c.translate(hx, hy); c.rotate(a - 1.25);
  poly(c, MARBLE_BLADE, W(K.lt));
  if (!fl) {
    c.strokeStyle = K.dk; c.lineWidth = 0.9; c.beginPath(); c.moveTo(4, 0); c.lineTo(27, 0); c.stroke();
    poly(c, MARBLE_NOTCH, K.dk2);
    marbleCrack(c, MARBLE_SCRACK, fl);
  }
  fillRR(c, 1, -6.5, 3.2, 13, 1.2, W(K.dk));   // the crossguard, the grip and the pommel
  c.fillStyle = W(K.dk2); c.fillRect(-6, -1.5, 7, 3);
  circle(c, -7, 0, 2.2, W(K.dk));
  c.restore();
  circle(c, hx, hy, 3.3 * bw, W(z.skin));   // the fist round the grip
}
const MARBLE_ACRACK = [2, -3, 6, 0, 9, -2, 12, 2];

// ---- v0.21 NEW YORK CITY: The Construction Giant (ZTYPES.cgiant) ---------------------------------------------------------
// A huge zombie builder: a yellow hard hat with a headlamp shining ahead (a pencil tucked under it), a hi-vis vest (z.shirt:
// orange or yellow) with silver reflective stripes, open over a torn grey T-shirt, jeans with a ripped knee and rolled-up
// cuffs, a tool belt (a pouch of tools, a tape measure, a hammer), big work boots, and a JACKHAMMER held in both hands: the
// far hand on its T-handle, the near hand on its body, its cord dangling with the plug on the end. It swings stiffly as he
// walks, bit down in front of him; every time he hits a wall (z.atkAnim) it comes up and pounds forwards into it, rattling,
// with chips and dust flying off the bit. It's always big (bw 1.4, tw 12.6). cgGrip works out where the tool is, once for
// both arms: drawZombie's own far arm holds the T-handle, and the near arm's angle (gearArm) puts its hand on the tool.
const CGIANT = { hat: '#f2c21b', hatDk: '#c8960e', hatLt: '#fff3a8', tee: '#d8d3c4', teeDk: '#a29c8a', silver: '#e6eaee', silverDk: '#9aa2aa',
  belt: '#5a3a1e', pouch: '#7a5230', boot: '#a8743a', bootDk: '#7c5428', sole: '#2a2420', steel: '#9aa0a8', steelDk: '#5a6068', red: '#d0402e', redDk: '#8a2a1e', grip: '#1e1e20' };
const CG_COLS = {};
const cgCols = (shirt, pants) => CG_COLS[shirt + pants] || (CG_COLS[shirt + pants] = { vestDk: shade(shirt, -0.3), cuff: shade(pants, -0.28), seam: shade(pants, 0.35) });
const CG_LEN = 40;   // the jackhammer, from the T-handle to the tip of the bit
const CG_GRIP = [0, 0, 0, 0, 0];   // cgGrip's answer: [T-handle x, y, the tool's angle, the near arm's angle, how far down the tool the near hand is]
const CG_KNEE = [-3, 8, 0, 6.6, 3.2, 8.2, 2.4, 11, -1, 11.6, -3.4, 10.4];   // (leg frame) the rip in the jeans
const CG_TEE = [4.2, -26, 12.6, -26, 12.6, -19.5, 9.6, -14.5];   // (body frame) the T-shirt in the vest's open front (a V at the neck)
const CG_RIP = [8.4, -23.6, 10.6, -24.8, 11.8, -21.6, 10, -19.2];
const cgAtk = z => (z.atkAnim > 0 ? Math.sin((1 - z.atkAnim / 0.35) * Math.PI) : 0);   // (the same as drawZombie's atk)
function cgGrip(z, atk) {
  const bw = 1.4, go = !z.dead && atk > 0, rattle = go ? Math.sin(G.t * 90) * 1.3 * atk : 0;
  const fa = -0.04 + Math.sin(z.walkT + 1) * 0.08 - atk * 0.9;   // drawZombie's far arm (its hand is about 23 along it)
  const th = lerp(1.2 + (z.dead ? 0 : Math.sin(z.walkT) * 0.07), 0.42, atk) + (go ? Math.sin(G.t * 71) * 0.035 * atk : 0);
  const ux = Math.cos(th), uy = Math.sin(th), fx = -bw + Math.cos(fa) * 23 + ux * rattle, fy = -21 + Math.sin(fa) * 23 + uy * rattle;
  const dx = fx - 2 * bw, dy = fy + 21, b = dx * ux + dy * uy, disc = b * b - (dx * dx + dy * dy - 23 * 23);   // where the near arm (23 long) meets the tool
  const t = disc > 0 ? clamp(-b + Math.sqrt(disc), 4, 20) : 9;
  CG_GRIP[0] = fx; CG_GRIP[1] = fy; CG_GRIP[2] = th; CG_GRIP[4] = t;
  CG_GRIP[3] = Math.atan2(fy + uy * t + 21, fx + ux * t - 2 * bw);
  return CG_GRIP;
}
// In the body's frame (gearBody): work boots and the jeans' cuffs and ripped knee, the T-shirt in the vest's open front,
// the reflective stripes, grime, and the tool belt with its pouch, tape measure and hammer.
function cgiantBody(c, z, tw, fl) {
  const W = col => (fl ? '#ffffff' : col), K = cgCols(z.shirt, z.pants), bw = tw / 9;
  const walk = z.dead ? 0 : Math.sin(z.walkT), bodyA = 0.08 + Math.sin(G.t * 2 + z.phase) * 0.03;
  [[-3 * bw, walk * 0.45, 0], [3 * bw, -walk * 0.45, 1]].forEach(([hx, la, near]) => {   // (they swing with the legs)
    c.save(); c.translate(hx, -1); c.rotate(la - bodyA);
    const bx = -3.5 * bw - 1.2, w = 7 * bw + 7.5;
    if (!fl) {
      c.strokeStyle = K.seam; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-3.5 * bw + 1.2, 1); c.lineTo(-3.5 * bw + 1.2, 11); c.stroke();   // the seam
      if (near) {   // a ripped knee, white threads across it
        poly(c, CG_KNEE, z.skin);
        c.strokeStyle = '#dfe3ea'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-3, 9); c.lineTo(3, 9.3); c.moveTo(-2.6, 10.5); c.lineTo(2.4, 10.3); c.stroke();
      }
    }
    fillRR(c, -3.5 * bw - 0.5, 10.6, 7 * bw + 1, 3.2, 1, W(K.cuff));   // the rolled-up cuff
    fillRR(c, bx, 13.2, w, 10.6, 3, W(near ? CGIANT.boot : CGIANT.bootDk));   // the big work boot
    fillRR(c, bx + w - 7, 16.6, 7, 7, 3, W(near ? '#8a5c2c' : '#62401e'));   // its scuffed toe
    fillRR(c, bx - 0.4, 22.4, w + 0.8, 3, 1.2, W(CGIANT.sole));   // the thick sole
    if (!fl) {
      c.fillStyle = '#e8d8a0'; for (let i = 0; i < 3; i++) c.fillRect(bx + w - 10.5, 14.4 + i * 2.3, 3.6, 0.9);   // laces
      fillRR(c, bx - 1, 12.6, 2.6, 4, 1, near ? CGIANT.bootDk : '#5a3a1a');   // the pull tab
      c.fillStyle = 'rgba(0,0,0,0.4)'; for (let x = bx + 1; x < bx + w - 1; x += 3) c.fillRect(x, 24.4, 1.6, 1);   // tread
      if (near) { c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(bx + 1, 14, w - 9, 1.1); }
    }
    c.restore();
  });
  // the reflective stripes: two across, two up over the shoulders (silver, with a shine)
  c.fillStyle = W(CGIANT.silver); c.beginPath(); c.rect(-tw, -17, tw * 2, 2.8); c.rect(-tw, -9.8, tw * 2, 2.8); c.rect(-tw * 0.42, -26, 2.8, 9); c.rect(0.6, -26, 2.8, 9); c.fill();
  if (!fl) {
    c.fillStyle = CGIANT.silverDk; c.beginPath(); c.rect(-tw, -14.6, tw * 2, 0.6); c.rect(-tw, -7.4, tw * 2, 0.6); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(-tw + 2, -16.6, 5, 0.7);
    c.fillStyle = 'rgba(60,40,20,0.28)'; c.beginPath(); c.ellipse(-tw * 0.5, -5.5, 3.2, 1.8, 0, 0, Math.PI * 2); c.moveTo(tw * 0.55 + 2, -12); c.ellipse(tw * 0.55, -12, 2, 1.3, 0, 0, Math.PI * 2); c.fill();   // grime
    poly(c, [-tw + 1, -4.6, -tw + 3.5, -2, -tw + 5.5, -4.6], z.shirt);   // a torn flap at the hem
  }
  poly(c, CG_TEE, W(CGIANT.tee));   // the torn T-shirt in the vest's open front
  if (!fl) {
    poly(c, CG_RIP, z.skin);   // a rip in it, the rotten chest showing
    c.strokeStyle = K.vestDk; c.lineWidth = 1.3; c.beginPath(); c.moveTo(4.2, -26); c.lineTo(9.6, -14.5); c.lineTo(12.6, -19.5); c.stroke();   // the vest's edges
  }
  // the tool belt: a pouch of tools at the front, a tape measure on the side, a hammer hanging at the back
  fillRR(c, -tw - 0.8, -5.2, tw * 2 + 1.6, 3.6, 1, W(CGIANT.belt));
  fillRR(c, tw * 0.5, -5.6, 3.6, 4.4, 0.8, W('#c8c0a0'));   // the buckle
  if (!fl) { c.fillStyle = '#3a2410'; c.fillRect(tw * 0.5 + 1, -4.4, 1.6, 2); }
  c.save(); c.translate(-tw - 0.5, -2.4); c.rotate(0.12 + (z.dead ? 0 : Math.sin(z.walkT) * 0.12));   // the hammer, swinging a little
  fillRR(c, -1, -1, 2.2, 11.5, 0.8, W('#8a5a2e'));
  fillRR(c, -4.6, 9.2, 8.6, 3.2, 0.8, W(CGIANT.steelDk));
  poly(c, [4, 9.2, 6.6, 8.2, 4, 11.4], W(CGIANT.steelDk));   // its claw
  c.restore();
  fillRR(c, -tw * 0.38 - 3, -3.6, 6, 5.6, 1.6, W('#f2c21b'));   // the tape measure
  if (!fl) { circle(c, -tw * 0.38, -0.8, 1.3, '#2a2a2a'); c.fillStyle = '#d8d4c8'; c.fillRect(-tw * 0.38 + 2.6, 0.6, 1.8, 1); }
  if (!fl) {   // tools sticking out of the pouch: a screwdriver and a pencil
    fillRR(c, tw * 0.15 + 1.2, -7.4, 1.8, 4, 0.6, '#d83a2a'); c.fillStyle = '#9aa0a8'; c.fillRect(tw * 0.15 + 1.7, -9.6, 0.8, 2.4);
    fillRR(c, tw * 0.15 + 4, -7, 1.2, 3.6, 0.4, '#f2c21b');
  }
  fillRR(c, tw * 0.15, -3, 7.4, 8, 2, W(CGIANT.pouch));
  if (!fl) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(tw * 0.15, -1.2, 7.4, 1); c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(tw * 0.15 + 1, -2.4, 5, 0.8); }
}
// In the head's frame (gearHead): stubble and a pencil behind the ear, the hard hat (a ridge, a brim with a peak, a
// warning sticker) and the headlamp on its strap, shining ahead.
function cgiantHat(c, z, fl) {
  const W = col => (fl ? '#ffffff' : col);
  if (!fl) {
    c.fillStyle = 'rgba(30,44,20,0.5)'; for (const [x, y] of [[1.5, 7.2], [3.8, 7.8], [6, 7.4], [8, 6.6], [2.8, 8.8], [5, 9], [7.2, 8.4], [-0.6, 6.4], [0.6, 8.3]]) c.fillRect(x, y, 0.9, 0.9);
    c.save(); c.translate(-7.4, -4.6); c.rotate(-0.4);   // a pencil
    fillRR(c, 0, -0.9, 8, 1.8, 0.4, '#f2c21b'); c.fillStyle = '#e89a9a'; c.fillRect(-1.5, -0.9, 1.6, 1.8); poly(c, [8, -0.9, 10.2, 0, 8, 0.9], '#e8d0a0');
    c.restore();
  }
  c.fillStyle = W(CGIANT.hat); c.beginPath(); c.ellipse(0.6, -7.6, 10.4, 9.4, 0, Math.PI, 0); c.fill();   // the dome
  if (!fl) {
    c.fillStyle = 'rgba(0,0,0,0.13)'; c.beginPath(); c.ellipse(-4, -9, 6, 5, 0, Math.PI, 0); c.fill();
    c.strokeStyle = CGIANT.hatDk; c.lineWidth = 2.4; c.beginPath(); c.arc(0.6, -7.6, 8.2, Math.PI * 1.1, Math.PI * 1.9); c.stroke();   // the ridge
    c.strokeStyle = CGIANT.hatLt; c.lineWidth = 0.9; c.beginPath(); c.arc(0.6, -7.6, 9.2, Math.PI * 1.2, Math.PI * 1.55); c.stroke();
    poly(c, [-4.5, -14.6, -1.5, -14.6, -3, -12], '#ff8a1a');   // a warning sticker
    c.fillStyle = '#2a2a2a'; c.fillRect(-3.2, -14.1, 0.5, 1.2);
  }
  fillRR(c, -11.4, -9, 26.4, 2.8, 1.4, W(CGIANT.hatDk));   // the brim, with a peak at the front
  poly(c, [12, -9, 17, -7.6, 16, -6, 11, -6.2], W(CGIANT.hatDk));
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(-10, -8.8, 22, 0.7); }
  c.fillStyle = W('#2a2a2a'); c.fillRect(-9.8, -11.6, 18.6, 2);   // the lamp's strap
  fillRR(c, 7.4, -15.8, 5.6, 6, 1.6, W('#3a3a3c'));   // the headlamp
  circle(c, 12.4, -12.8, 2.2, W(z.dead ? '#5a5a54' : '#fff6c8'));
  if (!z.dead && !fl) { c.globalAlpha *= 0.17; poly(c, [13, -15.2, 46, -25, 46, -1, 13, -10.4], '#fff6b0'); c.globalAlpha /= 0.17; }
}
// After the near arm (gearHand): the T-shirt's torn sleeve, the JACKHAMMER (T-handle, motor housing, collar, shank and
// bit, the cord with its plug), both fists on it, and chips and dust flying off the bit when it pounds a wall.
function cgiantArm(c, z, bw, a, fl) {
  const W = col => (fl ? '#ffffff' : col), atk = cgAtk(z), g = cgGrip(z, atk), fx = g[0], fy = g[1], th = g[2], t = g[4];
  const ux = Math.cos(th), uy = Math.sin(th);
  c.save(); c.translate(2 * bw, -21); c.rotate(a);   // a reflective band round the hi-vis sleeve, and its torn end
  c.fillStyle = W(CGIANT.silver); c.fillRect(1.6, -3.5 * bw, 2.6, 7 * bw);
  if (!fl) { c.fillStyle = z.skin; poly(c, [7.2, -3.5 * bw, 5.6, -2, 7.2, -0.4]); poly(c, [7.2, 1.4, 5.9, 2.8, 7.2, 3.5 * bw]); }
  c.restore();
  // the jackhammer: tool frame = x along it from the T-handle (at the far hand) to the bit
  c.save(); c.translate(fx, fy); c.rotate(th);
  if (!fl) {   // its cord, looping off the back with the plug dangling
    const sw = z.dead ? 0 : Math.sin(G.t * 2.4 + z.phase) * 2;
    c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(9, 5); c.bezierCurveTo(10, 14, 18 + sw, 18, 22 + sw, 13.5); c.stroke();
    c.save(); c.translate(22 + sw, 13.5); c.rotate(-0.6); fillRR(c, -1, -1.8, 4, 3.6, 0.8, '#2a2a2a'); c.fillStyle = '#c8b060'; c.fillRect(3, -1.3, 1.8, 0.7); c.fillRect(3, 0.6, 1.8, 0.7); c.restore();
  }
  fillRR(c, -1.6, -1.6, 7, 3.2, 1, W(CGIANT.steelDk));   // the stem under the T-handle
  fillRR(c, -2.4, -7.6, 4.6, 15.2, 2, W(CGIANT.grip));   // the T-handle (its rubber grips)
  fillRR(c, 4, -5.4, 15, 10.8, 3.2, W(CGIANT.red));   // the motor housing
  if (!fl) {
    c.fillStyle = CGIANT.redDk; c.fillRect(4.5, 1.8, 14, 3);
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(6, -4.6, 11, 1.2);
    c.fillStyle = 'rgba(0,0,0,0.55)'; for (let i = 0; i < 3; i++) c.fillRect(7 + i * 3.2, -2.6, 1.4, 3.6);   // vents
    c.fillStyle = '#f2c21b'; c.fillRect(15, -4, 3, 5); c.fillStyle = '#1a1a1a'; poly(c, [15, -1, 16.4, -4, 17.4, -4, 16, -1]);   // a hazard label (no name on it)
  }
  fillRR(c, 18.6, -3.8, 4, 7.6, 1.2, W(CGIANT.steelDk));   // the collar
  fillRR(c, 22, -2.2, 7, 4.4, 1, W(CGIANT.steel));          // the shank
  poly(c, [28.5, -1.5, 37.5, -1.1, CG_LEN, 0, 37.5, 1.1, 28.5, 1.5], W('#c4c8cc'));   // the point
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(23, -1.6, 13, 0.6); }
  c.restore();
  circle(c, fx, fy, 2.5 * bw, W(z.dark));   // the far fist, round the T-handle
  circle(c, fx + ux * t, fy + uy * t, 3.3 * bw, W(z.skin));   // the near fist, on the housing
  if (!fl) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(fx + ux * t - 2, fy + uy * t + 1.2, 4.5, 0.8); }
  // POUNDING: chips and dust flying off the bit, a burst of rattle lines
  if (atk > 0.12 && !z.dead && !fl) {
    const bx = fx + ux * CG_LEN, by = fy + uy * CG_LEN, ga = c.globalAlpha, k = Math.min(1, atk * 1.6);
    c.globalAlpha = ga * k;
    vehPuffs(c, bx - 2, by, 5, 2.6, -16, -14, 1.6, 7, '196,186,166', 0.6);
    c.fillStyle = '#b8ae98'; c.beginPath();
    for (let i = 0; i < 7; i++) {
      const tt = G.t * 3.2 + i / 7, u = tt % 1, m = Math.floor(tt) * 7.3 + i * 3.1 + z.phase;
      const vx = -12 - hash(m) * 34, vy = -16 - hash(m + 1) * 26, px = bx + vx * u, py = by + vy * u + 40 * u * u, r = 0.8 + hash(m + 2) * 1.1;
      c.rect(px - r, py - r, r * 2, r * 1.6);
    }
    c.fill();
    c.strokeStyle = 'rgba(255,250,220,0.9)'; c.lineWidth = 0.8; c.beginPath();
    for (let i = 0; i < 5; i++) { const an = th + Math.PI + (i - 2) * 0.5 + Math.sin(G.t * 40 + i) * 0.15; c.moveTo(bx + Math.cos(an) * 3, by + Math.sin(an) * 3); c.lineTo(bx + Math.cos(an) * 7, by + Math.sin(an) * 7); }
    c.stroke();
    c.globalAlpha = ga;
  }
}

// ---- v0.22 LAS VEGAS: the Zombie Magician, THE GREAT ZOMBINI and the Zombie Strongman (pictures) --------------------------
// The Zombie Magician (ZTYPES.magician): a tall black top hat with a red band (a bunny's ear twitching out of the top), a
// tailcoat (z.shirt) over a white shirt front with satin lapels and a red bow tie, a cape with a red lining and a stand-up
// collar that flaps as it walks, white gloves, shiny shoes, a thin curled moustache and a pointy little beard, and a magic
// wand with a white tip that sparkles when it strikes (z.atkAnim). THE GREAT ZOMBINI (ZTYPES.zombini) is the same act, only
// grander: an extra-tall hat with a gold star on its band, a purple cape full of gold stars with gold trim, a sequinned pink
// waistcoat with a watch chain, a gold bow tie, a rose, white spats, a monocle, a big curly moustache and a BIG wand.
// Casting (z.pose 1: mummyKingAI/raiseMummies in js/bosses.js, while he pulls bunnies out of his hat) he holds the wand up
// high in a cloud of sparkles and tips his hat back... and a zombie bunny peeks out of it, in a beam of light.
// The Zombie Strongman (ZTYPES.strongman, always big: bw 1.4): bald and shiny, a huge curly moustache, a leopard-print
// leotard (z.shirt) over one shoulder, black tights (z.pants), a wide belt with a gold buckle, studded wrist cuffs, lace-up
// boots, and a GIANT black barbell with round weights held up over his head in one hand. When he hits (z.atkAnim) he brings
// it CRASHING down in front of him, then heaves it back up (lvzLift: drawZombie's near arm, and the bar, follow it).
// gearBody/gearHead/gearArm/gearHand call these (bw = tw / 9). Nothing here is a real show, brand or person.
const LVZ = { hat: '#17151d', hatRim: '#5e5674', band: '#c8203a', zBand: '#7a2aa8', white: '#f2efe6', glove: '#f7f5ef', gloveFar: '#d2cfc6', shoe: '#0e0c12',
  cape: '#14111b', capeRim: '#5a4e76', lining: '#c8203a', gold: '#ffd23f', goldDk: '#b8860b', wand: '#121216', spark: '#fff6c8', magic: '#e8b8ff',
  zCape: '#5a2488', vest: '#d0307a', vestDk: '#8a1a50', tache: '#1a120e', boot: '#241e1e', bootFar: '#161212', belt: '#3a2416',
  cuff: '#2a1a12', stud: '#d8d8d0', ball: '#1c1c22', ballRim: '#6a6a84', bar: '#8a8e98', barDk: '#4a4e58', pink: '#ffb0c0', bun: '#ece8e0' };
const LVZ_COLS = {};
const lvzCols = (shirt, skin) => LVZ_COLS[shirt + skin] || (LVZ_COLS[shirt + skin] = { lapel: shade(shirt, 0.6), dk: shade(shirt, -0.3), spot: shade(shirt, -0.66), mid: shade(shirt, -0.3), skinDk: shade(skin, -0.3) });
const lvzAtk = z => (z.atkAnim > 0 && !z.dead ? Math.sin((1 - z.atkAnim / 0.35) * Math.PI) : 0);   // (drawZombie's atk; 0 for the dead)
// A 5-pointed star and a 4-pointed twinkle (r = how far its points reach), added to the current path.
const LVZ_STAR = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.45 : 1; LVZ_STAR.push(Math.cos(a) * r, Math.sin(a) * r); }
function lvzStar(c, x, y, r) { c.moveTo(x + LVZ_STAR[0] * r, y + LVZ_STAR[1] * r); for (let i = 2; i < 20; i += 2) c.lineTo(x + LVZ_STAR[i] * r, y + LVZ_STAR[i + 1] * r); c.closePath(); }
function lvzTwinkle(c, x, y, r) { const q = r * 0.26; c.moveTo(x, y - r); c.lineTo(x + q, y - q); c.lineTo(x + r, y); c.lineTo(x + q, y + q); c.lineTo(x, y + r); c.lineTo(x - q, y + q); c.lineTo(x - r, y); c.lineTo(x - q, y - q); c.closePath(); }
// Magic sparkles round (x, y): a soft glow (when k > 0.3) and n twinkles turning about it. k = how strong (0..1), R = how far out.
function lvzSparkles(c, x, y, n, R, size, k, t, col) {
  if (k <= 0.02) return;
  const ga = c.globalAlpha;
  c.globalCompositeOperation = 'lighter';
  if (k > 0.3) { c.globalAlpha = ga * 0.1 * k; c.fillStyle = col; c.beginPath(); c.arc(x, y, R * 1.1, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(x, y, R * 0.7, 0, Math.PI * 2); c.fill(); c.beginPath(); c.arc(x, y, R * 0.38, 0, Math.PI * 2); c.fill(); }
  c.globalAlpha = ga * Math.min(1, k * 1.5); c.fillStyle = LVZ.spark; c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = t * 2.3 + i * 2.4, rr = R * (0.4 + 0.6 * ((i * 0.37 + t * 0.9) % 1));
    lvzTwinkle(c, x + Math.cos(a) * rr, y + Math.sin(a) * rr, size * (0.55 + 0.45 * Math.sin(t * 9 + i * 1.7)) * k);
  }
  lvzTwinkle(c, x, y, size * 1.25 * k);
  c.fill();
  c.globalAlpha = ga; c.globalCompositeOperation = 'source-over';
}
// In the body's frame: shiny black shoes (and the Great Zombini's white spats) that swing with the legs.
function lvzShoes(c, z, bw, fl, spats) {
  const W = col => (fl ? '#ffffff' : col), walk = z.dead ? 0 : Math.sin(z.walkT), bodyA = 0.08 + Math.sin(G.t * 2 + z.phase) * 0.03;
  for (let i = 0; i < 2; i++) {
    const lx = (i ? 3 : -3) * bw, la = (i ? -walk : walk) * 0.45 - bodyA;
    c.translate(lx, -1); c.rotate(la);   // (undone at the end: cheaper than save and restore)
    fillRR(c, -3.5 * bw - 0.4, 18.8, 7 * bw + 4.8, 5.4, 2.2, W(LVZ.shoe));
    if (spats) {
      fillRR(c, -3.5 * bw - 0.3, 13.8, 7 * bw + 0.8, 6.4, 1.4, W(i ? LVZ.white : '#c4c0b4'));
      if (!fl) { c.fillStyle = '#8a8478'; c.fillRect(3.5 * bw - 1.8, 15.2, 1.1, 1.1); c.fillRect(3.5 * bw - 1.8, 17.6, 1.1, 1.1); }
    }
    if (!fl && i) { c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(2 * bw, 20, 3.6 * bw, 0.9); }
    c.rotate(-la); c.translate(-lx, 1);
  }
}
// Where the Great Zombini's cape stars sit: [how far back across the cape (0 = its front edge, 1 = its back edge), y, size].
const LVZ_CAPE_STARS = [[0.55, -19, 2.4], [0.3, -10, 1.6], [0.8, -5, 2.9], [0.45, 3, 2], [0.85, 9, 2.3], [0.35, 13.5, 1.5], [0.65, 17, 2.6]];
// In the body's frame (gearBody): shoes, the cape and its stand-up collar, the shirt front, lapels and bow tie (and the
// Great Zombini's waistcoat), and the far arm's sleeve, cuff and white glove (drawZombie draws a bare zombie arm there).
function lvzMagicBody(c, z, tw, fl) {
  const W = col => (fl ? '#ffffff' : col), boss = z.type === 'zombini', bw = tw / 9, dead = z.dead, K = lvzCols(z.shirt, z.skin);
  lvzShoes(c, z, bw, fl, boss);
  // the cape: the red lining shows along its front edge and under the hem; it flares out behind as it walks
  const f = dead ? 0.6 : 2.6 + Math.sin(z.walkT * 2 + 0.7) * 1.5 + Math.sin(G.t * 3.3 + z.phase) * 0.7;
  const hem = boss ? 20 : 12.5, b = -tw, cape = W(boss ? LVZ.zCape : LVZ.cape), lin = W(LVZ.lining), top = boss ? -45 : -38;
  c.fillStyle = lin; c.beginPath();
  c.moveTo(tw * 0.3, -27.5); c.quadraticCurveTo(-tw * 0.15, -12, -tw * 0.3, hem - 2.6);
  c.lineTo(b - 2.4 - f, hem + 1.6); c.lineTo(b - 1.5 - f * 0.5, -10); c.lineTo(-tw * 0.85, -27.5); c.closePath(); c.fill();
  c.fillStyle = cape; c.beginPath();
  c.moveTo(tw * 0.2, -28); c.quadraticCurveTo(-tw * 0.4, -29.6, b + 0.4, -26.2);
  c.quadraticCurveTo(b - 2.4 - f * 0.5, -8, b - 3 - f, hem);
  c.quadraticCurveTo(-tw * 0.95 - f * 0.4, hem - 2, -tw * 0.48, hem - 3.6);
  c.quadraticCurveTo(-tw * 0.42, -13, tw * 0.02, -25.4); c.closePath(); c.fill();
  // the stand-up collar behind the head (drawZombie draws the head after this)
  poly(c, [-tw * 0.62, -25.5, -tw - 2.5 * bw, top, -tw * 0.3, top + 2.4, tw * 0.15, -27.5], cape);
  poly(c, [-tw * 0.42, -26.2, -tw * 0.85 - 1.8 * bw, top + 2.8, -tw * 0.28, top + 4.4, tw * 0.1, -27.5], lin);
  if (!fl) {
    c.strokeStyle = boss ? LVZ.gold : LVZ.capeRim; c.lineWidth = boss ? 1.3 : 1; c.beginPath();   // a light edge (gold trim on his), so it shows at night
    c.moveTo(b + 0.4, -26.2); c.quadraticCurveTo(b - 2.4 - f * 0.5, -8, b - 3 - f, hem);
    if (boss) c.quadraticCurveTo(-tw * 0.95 - f * 0.4, hem - 2, -tw * 0.48, hem - 3.6);
    c.moveTo(-tw * 0.62, -25.5); c.lineTo(-tw - 2.5 * bw, top); c.lineTo(-tw * 0.3, top + 2.4);
    c.stroke();
    if (boss) {   // gold stars all over it (they ride along as it flares)
      c.fillStyle = LVZ.gold; c.beginPath();
      for (const [u, y, r] of LVZ_CAPE_STARS) {
        const v = (y + 26) / (hem + 26), xb = b + 0.4 - (3.4 + f) * v, xf = lerp(tw * 0.02, -tw * 0.48, v);
        lvzStar(c, lerp(xf, xb, u), y, r);
      }
      c.fill();
    }
  }
  // the front: a white shirt front with satin lapels (his: a sequinned waistcoat), and a bow tie
  const sh = boss ? -18.5 : -12;
  poly(c, [tw * 0.4, -26, tw, -26, tw, sh, tw * 0.62, sh + 2.5], W(LVZ.white));
  if (boss) {
    poly(c, [tw * 0.36, -19.5, tw + 0.2, -19.5, tw + 0.2, -3.5, tw * 0.8, 0.6, tw * 0.56, -3.5], W(LVZ.vest));
    if (!fl) {
      c.fillStyle = LVZ.vestDk; c.fillRect(tw * 0.36, -19.5, 1.6, 16);
      const tk = Math.floor(G.t * 7);   // sequins glinting
      c.fillStyle = 'rgba(255,236,248,0.85)'; c.beginPath();
      for (let i = 0; i < 6; i++) c.rect(tw * (0.45 + 0.5 * hash(tk * 6.1 + i * 3.7)), -18.5 + 15 * hash(tk * 2.3 + i * 5.3), 0.9, 0.9);
      c.fill();
      c.fillStyle = LVZ.gold; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(tw * 0.88 + 1, -15.5 + i * 4.4); c.arc(tw * 0.88, -15.5 + i * 4.4, 1, 0, Math.PI * 2); } c.fill();
      c.strokeStyle = LVZ.gold; c.lineWidth = 0.7; c.beginPath(); c.moveTo(tw * 0.88, -11.1); c.quadraticCurveTo(tw * 0.62, -5.5, tw * 0.48, -8.4); c.stroke();   // a watch chain
      circle(c, tw * 0.47, -8.2, 1.5, LVZ.gold);
    }
  } else if (!fl) { c.fillStyle = '#6a6280'; c.beginPath(); for (let i = 0; i < 2; i++) { c.moveTo(tw * 0.84 + 0.9, -8 + i * 4); c.arc(tw * 0.84, -8 + i * 4, 0.9, 0, Math.PI * 2); } c.fill(); }   // buttons
  if (!fl) poly(c, [tw * 0.22, -26, tw * 0.42, -26, tw * 0.66, sh + 2.5, tw * 0.5, sh + 3.5], K.lapel);
  if (boss && !fl) { circle(c, tw * 0.36, -22.5, 1.9, '#d8203a'); circle(c, tw * 0.33, -23, 0.9, '#8a0c1e'); poly(c, [tw * 0.36, -21, tw * 0.5, -19.4, tw * 0.3, -19.8], '#3a8a3a'); }   // a red rose
  // the far arm: its sleeve, a white cuff and a white glove (in the shade)
  const fa = -0.04 + Math.sin(z.walkT + 1) * 0.08 - lvzAtk(z) * 0.9;
  c.translate(-bw, -21); c.rotate(fa);
  fillRR(c, 6, -3.5 * bw, 13, 7 * bw, 2.5, W(K.dk));
  fillRR(c, 17.6, -3.7 * bw, 2.8, 7.4 * bw, 1, W('#cfcac0'));
  circle(c, 23.4, 0.2, 3.1 * bw, W(LVZ.gloveFar));
  fillRR(c, 22, -3.1 * bw, 5.6, 2.2 * bw, 1 * bw, W(LVZ.gloveFar));
  c.rotate(-fa); c.translate(bw, 21);
}
// In the head's frame (gearHead): the face (moustache, beard, eyebrows; his monocle and gold tooth) and the top hat.
function lvzTopHat(c, z, fl) {
  const W = col => (fl ? '#ffffff' : col), boss = z.type === 'zombini', dead = z.dead, cast = boss && z.pose === 1 && !dead;
  c.strokeStyle = W(LVZ.tache); c.lineCap = 'round';
  if (boss) {   // a big curly moustache, bushy eyebrows (up high when he casts), a pointy beard, a monocle and a gold tooth
    const lift = cast ? 1.8 : 0;
    c.lineWidth = 2.1; c.beginPath(); c.moveTo(0.6, 2.4); c.quadraticCurveTo(5.2, 0.4, 10, 2.1); c.stroke();
    c.lineWidth = 1.3; c.beginPath(); c.arc(10.7, 0.3, 1.8, 1.9, -2.8, true); c.moveTo(-0.1 + 1.6 * Math.cos(1.2), 0.9 + 1.6 * Math.sin(1.2)); c.arc(-0.1, 0.9, 1.6, 1.2, 6.2); c.stroke();
    c.lineWidth = 1.7; c.beginPath(); c.moveTo(2.6, -5.4 - lift); c.quadraticCurveTo(5.8, -8.6 - lift, 9, -5.8 - lift * 0.6); c.moveTo(-2.2, -5.4 - lift * 0.6); c.quadraticCurveTo(-0.5, -7.2 - lift, 1.2, -5.8 - lift); c.stroke();
    poly(c, [3, 8.2, 7, 8.4, 4.4, 14.5], W(LVZ.tache));
    if (!fl) {
      c.fillStyle = LVZ.gold; c.fillRect(5, 3, 1.5, 1.5);
      c.strokeStyle = LVZ.gold; c.lineWidth = 0.9; c.beginPath(); c.arc(5, -2, 3.3, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 0.6; c.beginPath(); c.moveTo(5, 1.3); c.quadraticCurveTo(4, 9, -3, 9.5); c.stroke();   // its chain
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 0.7; c.beginPath(); c.arc(5, -2, 2.3, -2.4, -1.5); c.stroke();
    }
  } else {   // a thin moustache curled up at the end, a sly eyebrow and a pointy little beard
    c.lineWidth = 1; c.beginPath(); c.moveTo(1.8, 2); c.quadraticCurveTo(5.5, 3.2, 9, 1.7); c.quadraticCurveTo(10.8, 1, 10.2, -0.5);
    c.moveTo(2.6, -5.3); c.quadraticCurveTo(5.4, -7.6, 8.4, -5.2); c.stroke();
    poly(c, [3.4, 8.2, 6.6, 8.4, 5, 12.6], W(LVZ.tache));
  }
  c.lineCap = 'butt';
  // the top hat: its back edge sits on the back of the head and it tips back from there
  const H = boss ? 27 : 18, wt = boss ? 9.6 : 9.2;
  c.save(); c.translate(-10, -8.4);
  c.rotate(cast ? -0.5 + Math.sin(G.t * 10) * 0.05 : dead ? -0.3 : -0.04); c.translate(10, cast ? -1 : 0);
  if (cast) {   // ABRACADABRA: a beam of light out of the hat, and a zombie bunny bobbing up out of it
    const bob = Math.sin(G.t * 7) * 1.4, ga = c.globalAlpha;
    if (!fl) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = ga * 0.22; poly(c, [-wt + 1, -H, wt, -H, 17, -H - 24, -16, -H - 24], '#fff0a0'); c.globalAlpha = ga; c.globalCompositeOperation = 'source-over'; }
    const hy = -H - 1.5 + bob;
    c.fillStyle = W(LVZ.bun); c.beginPath(); c.ellipse(-2.2, hy - 6, 1.6, 4.4, -0.25, 0, Math.PI * 2); c.ellipse(1.8, hy - 6.2, 1.6, 4.4, 0.3, 0, Math.PI * 2); c.ellipse(0, hy, 4.6, 4, 0, 0, Math.PI * 2); c.fill();
    if (!fl) { c.fillStyle = LVZ.pink; c.beginPath(); c.ellipse(-2, hy - 6, 0.6, 3, -0.25, 0, Math.PI * 2); c.ellipse(1.7, hy - 6.2, 0.6, 3, 0.3, 0, Math.PI * 2); c.fill(); circle(c, -1.6, hy - 0.5, 0.9, '#ff3a2e'); circle(c, 1.8, hy - 0.5, 0.9, '#ff3a2e'); c.fillStyle = '#f4e8b0'; c.fillRect(-0.9, hy + 1.8, 0.8, 1.6); c.fillRect(0.2, hy + 1.8, 0.8, 1.6); }
  } else if (!boss && !dead) {   // the magician's bunny: an ear twitching out of the top of the hat
    c.save(); c.translate(-2.4, -H + 1.6); c.rotate(-0.3 + Math.sin(G.t * 4 + z.phase) * 0.18 + (Math.sin(G.t * 1.3 + z.phase * 2) > 0.8 ? 0.4 : 0));
    c.fillStyle = W(LVZ.bun); c.beginPath(); c.ellipse(0, -4.2, 1.9, 4.6, 0, 0, Math.PI * 2); c.fill();
    if (!fl) { c.fillStyle = LVZ.pink; c.beginPath(); c.ellipse(0.4, -4, 0.8, 3.2, 0, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  fillRR(c, -12, -1.6, 25, 3.2, 1.6, W(LVZ.hat));   // the brim
  poly(c, [-8, -0.5, 8.6, -0.5, wt, -H, -wt + 0.6, -H], W(LVZ.hat));   // the crown
  c.fillStyle = W(boss ? LVZ.zBand : LVZ.band); c.fillRect(-8.1, -6, 16.8, 4.6);   // the band
  if (!fl) {
    if (boss) { c.fillStyle = LVZ.gold; c.beginPath(); lvzStar(c, 3, -3.8, 4); c.fill(); c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); lvzStar(c, 2.6, -4.3, 1.4); c.fill(); }
    c.strokeStyle = LVZ.hatRim; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-8, -1.6); c.lineTo(-wt + 0.6, -H); c.lineTo(wt, -H); c.stroke();   // a light edge, so it shows at night
    c.fillStyle = 'rgba(255,255,255,0.13)'; c.fillRect(4, -H + 1.5, 1.8, H - 8.5);
    c.fillStyle = LVZ.hatRim; c.fillRect(-11, -1.6, 22, 0.7);
  }
  c.restore();
  if (cast) lvzSparkles(c, -1, -H - 14, 5, 9, 3, 0.9, G.t, LVZ.magic);
}
// The near arm (gearHand): the tailcoat's sleeve and white cuff, the bow tie (drawn after the sleeve, so it always shows),
// the wand (white at both ends) and a white glove round it.
// Its tip sparkles when it strikes; the Great Zombini's sparkles all the time he's casting.
function lvzMagicArm(c, z, bw, a, fl) {
  const W = col => (fl ? '#ffffff' : col), boss = z.type === 'zombini', cast = boss && z.pose === 1 && !z.dead, atk = lvzAtk(z);
  c.save(); c.translate(2 * bw, -21); c.rotate(a);
  fillRR(c, -3, -3.7 * bw, 21.5, 7.4 * bw, 3, W(z.shirt));
  fillRR(c, 17.5, -3.9 * bw, 3, 7.8 * bw, 1.2, W(LVZ.white));
  if (boss && !fl) { c.fillStyle = LVZ.gold; c.fillRect(14.6, -3.7 * bw, 1.4, 7.4 * bw); }   // gold braid
  c.restore();
  const bx = 9 * bw - 0.3, by = -25.3, bs = 2.4 * bw, tie = W(boss ? LVZ.gold : LVZ.band);
  c.fillStyle = tie; c.beginPath();
  c.moveTo(bx, by); c.lineTo(bx - bs, by - bs * 0.7); c.lineTo(bx - bs, by + bs * 0.7); c.closePath();
  c.moveTo(bx, by); c.lineTo(bx + bs, by - bs * 0.7); c.lineTo(bx + bs, by + bs * 0.7); c.closePath(); c.fill();
  circle(c, bx, by, bs * 0.36, W(boss ? LVZ.goldDk : '#8a1426'));
  const hx = 2 * bw + Math.cos(a) * 24, hy = -21 + Math.sin(a) * 24, L = boss ? 23 : 15, ws = boss ? 1.5 : 1;
  const wa = cast ? -1.75 + Math.sin(G.t * 9) * 0.25 : z.dead ? a - 0.9 : -1.15 + atk * 1.05 + (boss ? 0.15 : 0);
  c.save(); c.translate(hx, hy); c.rotate(wa);
  fillRR(c, -4.5 * ws, -0.9 * ws, L + 4.5 * ws, 1.8 * ws, 0.9 * ws, W(LVZ.wand));
  c.fillStyle = W(LVZ.white); c.fillRect(L - 3.4 * ws, -0.9 * ws, 3.4 * ws, 1.8 * ws); c.fillRect(-4.5 * ws, -0.9 * ws, 2.2 * ws, 1.8 * ws);
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(0, -0.9 * ws, L - 4 * ws, 0.5 * ws); }
  c.restore();
  circle(c, hx, hy, 3.3 * bw, W(LVZ.glove));   // the gloved fist
  circle(c, hx + Math.cos(a - 1.2) * 2.4 * bw, hy + Math.sin(a - 1.2) * 2.4 * bw, 1.5 * bw, W('#e4e1da'));   // its thumb
  if (z.dead || fl) return;
  const tx = hx + Math.cos(wa) * L, ty = hy + Math.sin(wa) * L;
  if (cast) lvzSparkles(c, tx, ty, 7, 15, 4.5, 1, G.t, LVZ.magic);
  else {
    const glint = boss ? 0.35 + Math.max(0, Math.sin(G.t * 3 + z.phase)) * 0.3 : Math.max(0, Math.sin(G.t * 2.2 + z.phase) - 0.7) * 2;   // a twinkle now and then
    lvzSparkles(c, tx, ty, boss ? 5 : 4, boss ? 10 : 6, boss ? 3.4 : 2.4, Math.max(atk, glint * 0.5), G.t + z.phase, LVZ.magic);
  }
}
// ---- the Zombie Strongman ------------------------------------------------------------------------------------------------
const LVZ_SPOTS = [[-0.8, -22.5, 1], [-0.3, -24.2, 0.8], [0.15, -21, 0.9], [-0.6, -15.5, 1.1], [-0.05, -12, 0.8], [0.5, -9.8, 1], [-0.78, -9.5, 0.9],
  [0.05, -5.5, 1.1], [0.72, -4.6, 0.8], [-0.45, -3.6, 0.8], [0.7, -17.2, 0.8], [-0.92, -16.5, 0.7], [-0.3, -19.5, 0.7]];   // [x (x tw), y, size]: leopard rosettes
const LVZ_LIFT = [0, 0];   // lvzLift's answer: [the near arm's angle, how far down the barbell is (0 = up over his head, 1 = SMASHED down)]
function lvzLift(z) {
  const u = z.atkAnim > 0 && !z.dead ? 1 - z.atkAnim / 0.35 : -1, rest = -1.95 + (z.dead ? 0 : Math.sin(z.walkT * 2) * 0.05);
  let k = 0;
  if (u >= 0) { if (u < 0.28) k = (u / 0.28) ** 2; else if (u < 0.42) k = 1; else { const t = (u - 0.42) / 0.58; k = 1 - t * t * (3 - 2 * t); } }   // down fast, a moment on the wall, heaved back up
  LVZ_LIFT[0] = lerp(rest, 0.45, k); LVZ_LIFT[1] = k;
  return LVZ_LIFT;
}
// In the body's frame (gearBody): the leotard's legs, black tights and lace-up boots, leopard spots, the bare shoulder and
// chest, the wide belt, and a studded cuff on the far wrist.
function lvzStrongBody(c, z, tw, fl) {
  const W = col => (fl ? '#ffffff' : col), K = lvzCols(z.shirt, z.skin), bw = tw / 9, walk = z.dead ? 0 : Math.sin(z.walkT), bodyA = 0.08 + Math.sin(G.t * 2 + z.phase) * 0.03;
  for (let i = 0; i < 2; i++) {   // (they swing with the legs)
    const lx = (i ? 3 : -3) * bw, la = (i ? -walk : walk) * 0.45 - bodyA;
    c.translate(lx, -1); c.rotate(la);
    fillRR(c, -3.5 * bw - 0.4, -1, 7 * bw + 0.8, 5.6, 1.6, W(i ? z.shirt : K.mid));   // the leotard over the top of the leg
    if (!fl) { c.fillStyle = K.spot; c.beginPath(); c.ellipse(-1.2, 1.6, 1.5, 1.1, 0, 0, Math.PI * 2); c.moveTo(3.8, 2.8); c.ellipse(2.7, 2.8, 1.1, 0.9, 0, 0, Math.PI * 2); c.fill(); }
    const boot = W(i ? LVZ.boot : LVZ.bootFar);
    fillRR(c, -3.5 * bw - 0.6, 12.4, 7 * bw + 1.2, 8, 2, boot);
    fillRR(c, -3.5 * bw - 0.6, 18.4, 7 * bw + 5.6, 6, 2.4, boot);
    fillRR(c, -3.5 * bw - 1, 23.2, 7 * bw + 6.6, 1.8, 0.8, W('#0a0808'));   // the sole
    if (!fl && i) {
      c.strokeStyle = '#e8e0cc'; c.lineWidth = 0.7; c.beginPath();   // laces
      for (let j = 0; j < 3; j++) { const y = 13.6 + j * 2.2, x = 3.5 * bw; c.moveTo(x - 2.8, y); c.lineTo(x - 0.4, y + 1.4); c.moveTo(x - 0.4, y); c.lineTo(x - 2.8, y + 1.4); }
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(-3.5 * bw + 0.6, 13, 1.2, 9); c.fillRect(2 * bw, 19.2, 4 * bw, 0.9);
    }
    c.rotate(-la); c.translate(-lx, 1);
  }
  if (!fl) {   // leopard rosettes: a dark ring with a darker gold middle
    c.fillStyle = K.spot; c.beginPath();
    for (const [x, y, s] of LVZ_SPOTS) { c.moveTo(x * tw + 2.2 * s, y); c.ellipse(x * tw, y, 2.2 * s, 1.7 * s, 0, 0, Math.PI * 2); }
    c.fill();
    c.fillStyle = K.mid; c.beginPath();
    for (const [x, y, s] of LVZ_SPOTS) { c.moveTo(x * tw + 1.15 * s, y); c.ellipse(x * tw, y, 1.15 * s, 0.85 * s, 0, 0, Math.PI * 2); }
    c.fill();
  }
  // one shoulder bare (the leotard only goes over the far one): the chest, with a little chest hair
  poly(c, [-tw * 0.1, -26.3, tw + 0.2, -26.3, tw + 0.2, -15, tw * 0.6, -13.6], W(z.skin));
  if (!fl) {
    c.strokeStyle = K.spot; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-tw * 0.1, -26.3); c.lineTo(tw * 0.6, -13.6); c.lineTo(tw + 0.2, -15); c.stroke();
    c.strokeStyle = K.skinDk; c.lineWidth = 0.9; c.beginPath(); c.moveTo(tw * 0.42, -19.5); c.quadraticCurveTo(tw * 0.78, -16, tw + 0.2, -18.6); c.stroke();
    c.strokeStyle = 'rgba(30,26,18,0.75)'; c.lineWidth = 0.6; c.beginPath();
    for (const [x, y] of [[0.62, -22.5], [0.78, -21], [0.7, -24], [0.86, -23.2]]) { c.moveTo(x * tw, y); c.quadraticCurveTo(x * tw + 0.8, y - 1, x * tw + 0.2, y - 1.8); }
    c.stroke();
  }
  // a wide strongman's belt with a big gold buckle
  fillRR(c, -tw - 0.6, -8.6, tw * 2 + 1.2, 5.2, 1.2, W(LVZ.belt));
  fillRR(c, tw * 0.28, -9.8, 7.6, 7.6, 1.8, W(LVZ.gold));
  if (!fl) {
    fillRR(c, tw * 0.28 + 1.8, -8, 4, 4, 0.8, LVZ.belt);
    c.fillStyle = LVZ.goldDk; c.fillRect(tw * 0.28, -3, 7.6, 0.8);
    c.fillStyle = LVZ.stud; c.beginPath(); for (let x = -tw + 2; x < tw * 0.2; x += 4) { c.moveTo(x + 0.75, -6); c.arc(x, -6, 0.75, 0, Math.PI * 2); } c.fill();
  }
  const fa = -0.04 + Math.sin(z.walkT + 1) * 0.08 - lvzAtk(z) * 0.9;   // a studded leather cuff on the far wrist
  c.translate(-bw, -21); c.rotate(fa);
  fillRR(c, 14, -3.4 * bw, 5, 6.8 * bw, 1.2, W(LVZ.cuff));
  c.rotate(-fa); c.translate(bw, 21);
}
// In the head's frame (gearHead): bald and shiny, a stitched scar, a scowl and a HUGE curly moustache.
function lvzStrongHead(c, z, fl) {
  const W = col => (fl ? '#ffffff' : col);
  c.fillStyle = W(z.skin); c.fillRect(-7, -9, 9, 4);   // (drawZombie gave it hair)
  if (!fl) {
    c.fillStyle = 'rgba(255,255,255,0.32)'; c.beginPath(); c.ellipse(-1.8, -6.6, 3.4, 1.3, -0.25, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(40,24,24,0.8)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-6, -4.5); c.lineTo(-1.5, -8);
    for (let i = 0; i < 3; i++) { const x = -5 + i * 1.5, y = -5.3 - i * 1.15; c.moveTo(x - 0.8, y - 0.9); c.lineTo(x + 0.8, y + 0.9); }
    c.stroke();
  }
  c.strokeStyle = W(LVZ.tache); c.lineCap = 'round';
  c.lineWidth = 1.6; c.beginPath(); c.moveTo(0.5, -5.2); c.lineTo(8.6, -4.4); c.stroke();   // a scowl
  c.lineWidth = 2.8; c.beginPath(); c.moveTo(0, 2.3); c.quadraticCurveTo(5.2, 0.2, 10.6, 2.3); c.stroke();
  c.lineWidth = 1.6; c.beginPath(); c.arc(11.6, 0.2, 2.2, 1.95, -2.7, true);   // the ends curl right up and over
  c.moveTo(-0.6 + 2.2 * Math.cos(1.15), 0.2 + 2.2 * Math.sin(1.15)); c.arc(-0.6, 0.2, 2.2, 1.15, 6.4); c.stroke();
  c.lineCap = 'butt';
}
// The near arm (gearHand): a bare, bulging arm, a studded cuff, the GIANT barbell and his fist round it.
function lvzStrongArm(c, z, bw, a, fl) {
  const W = col => (fl ? '#ffffff' : col), k = lvzLift(z)[1], K = lvzCols(z.shirt, z.skin);
  c.save(); c.translate(2 * bw, -21); c.rotate(a);
  fillRR(c, -2.4, -3.6 * bw, 10, 7.2 * bw, 3, W(z.skin));   // (no sleeve: the leotard is off this shoulder)
  c.fillStyle = W(z.skin); c.beginPath(); c.ellipse(8, -1.4 * bw, 6.6, 3.9 * bw, 0, 0, Math.PI * 2); c.fill();   // what a bicep
  if (!fl) {   // an outline, so the arm stands out against his head
    c.strokeStyle = K.skinDk; c.lineWidth = 0.8; c.beginPath(); c.moveTo(3.5, 1.8 * bw); c.quadraticCurveTo(9, 2.6 * bw, 13.6, 0.8 * bw);
    c.moveTo(2, -3.4 * bw); c.ellipse(8, -1.4 * bw, 6.6, 3.9 * bw, 0, -2.6, -0.45); c.lineTo(23, -3 * bw); c.moveTo(14, 3 * bw); c.lineTo(23, 3 * bw); c.stroke();
  }
  fillRR(c, 15, -3.5 * bw, 5, 7 * bw, 1.2, W(LVZ.cuff));
  if (!fl) { c.fillStyle = LVZ.stud; c.beginPath(); for (const [x, y] of [[16.4, -1.7], [18.6, -1.7], [16.4, 1.7], [18.6, 1.7]]) { c.moveTo(x + 0.75, y * bw); c.arc(x, y * bw, 0.75, 0, Math.PI * 2); } c.fill(); }
  c.restore();
  const hx = 2 * bw + Math.cos(a) * 24, hy = -21 + Math.sin(a) * 24, r = a + lerp(1.95, 1.15, k);
  c.save(); c.translate(hx, hy); c.rotate(r);
  lvzBarbell(c, fl);
  c.restore();
  circle(c, hx, hy, 3.5 * bw, W(z.skin));   // the fist round the bar
  if (!fl) { c.strokeStyle = K.skinDk; c.lineWidth = 0.6; c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(hx + Math.cos(r) * i * 1.7 * bw, hy + Math.sin(r) * i * 1.7 * bw); c.lineTo(hx + Math.cos(r) * i * 1.7 * bw + Math.cos(a) * 2.6, hy + Math.sin(r) * i * 1.7 * bw + Math.sin(a) * 2.6); } c.stroke(); }
  if (k > 0.65 && !z.dead && !fl) {   // WHAM: impact lines off the weight that hit
    const s = Math.sin(r) > 0 ? 1 : -1, wx = hx + Math.cos(r) * 25 * s, wy = hy + Math.sin(r) * 25 * s, ga = c.globalAlpha;
    c.globalAlpha = ga * (k - 0.65) / 0.35; c.strokeStyle = '#fff4c8'; c.lineWidth = 1.2; c.beginPath();
    for (let i = 0; i < 5; i++) { const an = -0.3 + i * 0.55 + Math.sin(G.t * 30 + i) * 0.1; c.moveTo(wx + Math.cos(an) * 11, wy + Math.sin(an) * 11); c.lineTo(wx + Math.cos(an) * 17, wy + Math.sin(an) * 17); }
    c.stroke(); c.globalAlpha = ga;
  }
}
// The barbell, along x and centred on his fist: a thick bar, collars, and a big round black weight at each end.
function lvzBarbell(c, fl) {
  const W = col => (fl ? '#ffffff' : col), L = 25, R = 8.6;
  fillRR(c, -L, -1.3, L * 2, 2.6, 1.2, W(LVZ.bar));
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-L + 5, -1.1, L * 2 - 10, 0.7); }
  c.fillStyle = W(LVZ.barDk); c.beginPath(); c.rect(-L + 9, -3, 3, 6); c.rect(L - 12, -3, 3, 6); c.fill();   // the collars
  c.fillStyle = W(LVZ.ball); c.beginPath(); c.moveTo(-L + R, 0); c.arc(-L, 0, R, 0, Math.PI * 2); c.moveTo(L + R, 0); c.arc(L, 0, R, 0, Math.PI * 2); c.fill();
  if (fl) return;
  c.strokeStyle = LVZ.ballRim; c.lineWidth = 1.3; c.beginPath(); c.arc(-L, 0, R - 0.8, -2.7, -0.9); c.moveTo(L + (R - 0.8) * Math.cos(-2.7), (R - 0.8) * Math.sin(-2.7)); c.arc(L, 0, R - 0.8, -2.7, -0.9); c.stroke();   // a light edge, so they show at night
  c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 1; c.beginPath(); c.arc(-L, 0, R * 0.58, 0, Math.PI * 2); c.moveTo(L + R * 0.58, 0); c.arc(L, 0, R * 0.58, 0, Math.PI * 2); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.42)'; c.beginPath(); c.moveTo(-L - 1.2, -3.6); c.arc(-L - 3, -3.6, 1.8, 0, Math.PI * 2); c.moveTo(L - 1.2, -3.6); c.arc(L - 3, -3.6, 1.8, 0, Math.PI * 2); c.fill();
}

// ---- v0.26 HIRED SOLDIERS: drawSoldier (an ally on top of a wall; the rules are in js/soldiers.js) -----------------------
// drawSoldier(c, x, y, o): (x, y) = the point between its feet (the top of its wall). It's drawn facing right and mirrored
// by o.facing (1 = right, towards the zombies; -1 = left); o.aim is in that facing-right frame (0 = straight ahead, + = down).
// o.firing = a muzzle flash at the rifle's tip; o.recoil 0..1 = the kick (best as a quick 1 -> 0 decay: the rifle slides
// back, the shoulders rock back and the barrel lifts a little, the knees sink, he squints and grits his teeth);
// o.hurt > 0 = flashing white/red; o.hpK < 0.4 = a bandage round his head and a dented helmet pushed back;
// o.v 0..3 = which soldier (skin, a moustache or not, the helmet cover: olive, desert tan, woodland, grey); o.t = time
// (breathing, the bandage flapping); o.walkT = the walk cycle (the legs swing with sin(walkT)): leave it at 0, or pass
// o.moving = 0, to stand still.
// Drawn in the players' units (drawCivilian in js/player.js) at SLD.s = 0.74: about 54 px from the soles to the top of
// the helmet. The rifle turns about the shoulder (SLD.shX, SLD.hip + SLD.shY) and its muzzle is SLD.mx along the aim and
// SLD.my across it, all times SLD.s: at rest that's 31.1 px up and 2.2 px forward of (x, y), the muzzle 29.9 px along the
// aim. soldierMuzzle(x, y, o, out) gives the exact spot (with the kick), so bullets come out of it.
// The blue scarf and armband say "on your side" (the Paratrooper zombies wear olive too). No badges, flags or brands.
// o.kind = which soldier (SLD_KINDS; anything else = 'rifle'), each with its own weapon, kick, muzzle and a coloured band
// round his helmet (so you can tell them apart at game size):
//   'rifle'  = the rifleman above (no band).
//   'mg'     = the MACHINE GUNNER: a long belt-fed machine gun (an ammo can under it, a loop of brass belt, a folded bipod
//              under the barrel, a carry handle) and a bandolier across his chest. Yellow band.
//   'flame'  = the FLAMETHROWER SOLDIER: two red fuel tanks on his back, a hose to the wand, a blue/orange pilot light
//              flickering under the nozzle (with o.t), a gold heat visor. Orange-red band. No muzzle flash: the fire jet
//              is the caller's (fire particles from soldierMuzzle).
//   'rocket' = the ROCKET SOLDIER: a launcher tube on his shoulder (its axis SLD_KINDS.rocket.my above the shoulder pivot,
//              which is the same for every kind), a warhead in its front, a backblast puff out of its back while o.firing
//              (and fading as o.recoil runs out), a bigger kick. Green band. The warhead is gone while he fires and kicks
//              (o.firing, or o.recoil > 0.2); o.loaded = false/true overrides that.
// Speed: the colours are made once per look (SLD_PALS: normal, white flash, red flash) and the fixed shapes once as
// Path2D (sldPaths, on the first draw): about 20 us a call (drawing a player is about 18). In headless Chrome (software
// canvas, where the rifleman takes 38 us) the others took: rocket 41, flame 47, machine gunner 51 (each small piece in
// one path costs here, so his dark parts are plain rects).
const SLD = { s: 0.74, hip: -24, sink: 1.2, lean: 0.07, slide: 2.6, shX: 3, shY: -18, back: 1.2, mx: 40.4, my: -1.9 };
// Per kind (the weapon's frame: the shoulder at (0, 0), x along the aim): the muzzle (mx, my), the kick (slide, lean,
// back, sink: as SLD's), the far hand (fx, fy), the trigger hand (hx, hy) and the palette colour of the helmet band.
const SLD_KINDS = {
  rifle: { mx: SLD.mx, my: SLD.my, slide: SLD.slide, lean: SLD.lean, back: SLD.back, sink: SLD.sink, fx: 22, fy: 2.4, hx: 8.2, hy: 4, tag: '' },
  mg: { mx: 48.8, my: -1.9, slide: 1.8, lean: 0.05, back: 1, sink: 1, fx: 28.4, fy: 2.4, hx: 8.2, hy: 4, tag: 'tagMg' },
  flame: { mx: 36.6, my: -1.9, slide: 0.6, lean: 0.02, back: 0.4, sink: 0.6, fx: 18.5, fy: 3.4, hx: 8.2, hy: 4, tag: 'tagFl' },
  rocket: { mx: 33.2, my: -4.6, slide: 4.2, lean: 0.13, back: 2.2, sink: 2, fx: 15.1, fy: 2.8, hx: 6.6, hy: 3, tag: 'tagRk' },
};
const sldKindOf = o => (o.kind === 'mg' ? SLD_KINDS.mg : o.kind === 'flame' ? SLD_KINDS.flame : o.kind === 'rocket' ? SLD_KINDS.rocket : SLD_KINDS.rifle);
const SLD_BASE = {
  uni: '#7d8c52', uniD: '#5f6c3c', pants: '#6f7d48', pantsD: '#56623a', vest: '#b3a272', vestD: '#8c7d52', vestL: '#d2c290',
  belt: '#3a3122', buckle: '#e0c878', boot: '#45331f', bootD: '#33261a', bootL: '#6e5438', sole: '#1c1612',
  scarf: '#3fb4ff', scarfD: '#2384c8', strap: '#33291c', metal: '#2c2e35', metalD: '#1b1c21', metalL: '#535866',
  wood: '#9a6a3c', woodD: '#6a4526', woodL: '#c08a54', band: '#f6f2e6', blood: '#d8402e', eye: '#1d1d24', mouth: '#9a4a3a', grit: '#5a2422',
  // the other kinds: helmet bands, the machine gunner's belt and ammo can, the flamer's tanks/hose/visor, the launcher
  tagMg: '#ffd23a', tagFl: '#ff5a2a', tagRk: '#74e04a', brass: '#e6b844', brassD: '#7a5a1c', tip: '#c9773e', bando: '#5a4224',
  can: '#5e6d36', canD: '#424e25', canL: '#8e9e5c', tank: '#cc3a2c', tankD: '#8e2419', tankL: '#f27c60', hose: '#24262c',
  visor: '#f6bd3e', visorRim: '#7a5a22', tube: '#4b5a2f', tubeD: '#313d1d', tubeL: '#73864b', war: '#727d58', warNose: '#e4603a',
};
const SLD_LOOKS = [   // tache = a moustache; blot/blot2 = patches on the helmet cover ('' = a plain cover)
  { skin: '#f1c27d', skinD: '#d9a766', hair: '#5a3a1e', tache: 0, cover: '#74844a', coverD: '#56633a', coverL: '#a2b272', blot: '', blot2: '' },
  { skin: '#c68d5a', skinD: '#a8743f', hair: '#1f1a17', tache: 1, cover: '#bca46a', coverD: '#94804e', coverL: '#e2cf9a', blot: '#8e7a4c', blot2: '#d6c28c' },
  { skin: '#8d5a3a', skinD: '#70442a', hair: '#1a1412', tache: 0, cover: '#5e7842', coverD: '#42572e', coverL: '#8eaa66', blot: '#3b4226', blot2: '#8e8e56' },
  { skin: '#f6d2a8', skinD: '#ddb084', hair: '#c9772f', tache: 1, cover: '#737c88', coverD: '#555d68', coverL: '#a4aebb', blot: '', blot2: '' },
];
function sldMix(hex, to, k) {   // '#rrggbb' k of the way to another colour
  const a = parseInt(hex.slice(1), 16), b = parseInt(to.slice(1), 16);
  let s = '#';
  for (let sh = 16; sh >= 0; sh -= 8) { const v = Math.round(((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k); s += (v < 16 ? '0' : '') + v.toString(16); }
  return s;
}
const SLD_PALS = SLD_LOOKS.map(look => {
  const P = Object.assign({}, SLD_BASE, look);
  const tint = (to, k) => { const Q = {}; for (const key in P) Q[key] = typeof P[key] === 'string' && P[key][0] === '#' ? sldMix(P[key], to, k) : P[key]; return Q; };
  return [P, tint('#ffffff', 0.8), tint('#ff3a2e', 0.55)];
});
const SLD_STOCK = [-6.5, -4.6, 5, -3.4, 5, 1.6, 0, 1.6, -6.5, 4.8];   // (rifle frame: the shoulder at (0, 0), the bore along y = SLD.my)
const SLD_MAG = [11.5, 1, 15.8, 1, 17.2, 9.2, 13, 9.8];
const SLD_GRIP = [6, 1, 9.6, 1, 8.6, 7, 5.2, 6.6];
const SLD_KNOT = [5, -24.6, 9.6, -20.4, 7.2, -18.6, 3.6, -22.6];   // (body frame: the hips at (0, 0)) the scarf's knot
const sldKick = o => Math.max(clamp(o.recoil || 0, 0, 1), o.firing ? 0.8 : 0);
const sldMove = o => (o.moving !== undefined ? clamp(+o.moving || 0, 0, 1) : o.walkT ? 1 : 0);
const sldHipY = (o, k, mv, K) => SLD.hip + k * K.sink - Math.abs(Math.cos(o.walkT || 0)) * 1.6 * mv;
// Where the weapon's muzzle (the rifle's or MG's barrel tip, the flamer's nozzle, the launcher tube's mouth) is (world),
// for o as drawSoldier gets it (o.kind too): into out = [x, y].
function soldierMuzzle(x, y, o, out) {
  const K = sldKindOf(o), S = SLD.s, f = o.facing < 0 ? -1 : 1, k = sldKick(o), hy = sldHipY(o, k, sldMove(o), K), lean = -k * K.lean;
  const cl = Math.cos(lean), sl = Math.sin(lean), sx = SLD.shX - k * K.back, sy = SLD.shY;
  const ca = Math.cos((o.aim || 0) + lean), sa = Math.sin((o.aim || 0) + lean), mx = K.mx - k * K.slide, my = K.my;
  out[0] = x + f * S * (sx * cl - sy * sl + mx * ca - my * sa);
  out[1] = y + S * (hy + sx * sl + sy * cl + mx * sa + my * ca);
  return out;
}
// ---- the fixed shapes (Path2D), made on the first draw. Every piece of one colour goes clockwise (rect, sldRRp, the lists),
// so overlapping pieces in one path still fill solid.
let SLD_P = null;
function sldRRp(p, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); p.moveTo(x + r, y); p.arcTo(x + w, y, x + w, y + h, r); p.arcTo(x + w, y + h, x, y + h, r); p.arcTo(x, y + h, x, y, r); p.arcTo(x, y, x + w, y, r); p.closePath(); }
function sldPolyP(p, pts) { p.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) p.lineTo(pts[i], pts[i + 1]); p.closePath(); }
function sldDot(p, x, y, r) { p.moveTo(x + r, y); p.arc(x, y, r, 0, Math.PI * 2); }
// A little box centred on (cx, cy): a along the unit (ux, uy), b across it (clockwise, like rect).
function sldRoundP(p, cx, cy, ux, uy, a, b) {
  const vx = -uy, vy = ux;
  p.moveTo(cx - ux * a - vx * b, cy - uy * a - vy * b); p.lineTo(cx + ux * a - vx * b, cy + uy * a - vy * b);
  p.lineTo(cx + ux * a + vx * b, cy + uy * a + vy * b); p.lineTo(cx - ux * a + vx * b, cy - uy * a + vy * b); p.closePath();
}
// Cartridges across a belt that runs along the curve (x0, y0) -> (qx, qy) -> (x1, y1), one at each share ts of the way.
function sldBeltP(p, x0, y0, qx, qy, x1, y1, ts, a, b) {
  for (const t of ts) {
    const u = 1 - t, x = u * u * x0 + 2 * u * t * qx + t * t * x1, y = u * u * y0 + 2 * u * t * qy + t * t * y1;
    const dx = 2 * u * (qx - x0) + 2 * t * (x1 - qx), dy = 2 * u * (qy - y0) + 2 * t * (y1 - qy), d = Math.hypot(dx, dy) || 1;
    sldRoundP(p, x, y, dx / d, dy / d, a, b);
  }
}
const SLD_BELT = [[23, 2.7], [23.3, 4.5], [23.6, 6.3], [23.9, 8.1], [24.2, 9.9]];   // (MG frame) the hanging belt's cartridges (middles)
const SLD_BANDO = [-5.6, -23.2, 1.8, -14.4, 9.2, -5.6];   // (body frame) the bandolier, shoulder to hip
function sldPaths() {
  if (SLD_P) return SLD_P;
  const mk = f => { const p = new Path2D(); f(p); return p; }, PI = Math.PI, a0 = PI * 1.55, a1 = PI * 1.75, am = PI * 1.65;
  SLD_P = {
    // the legs (boot frame: the sole's middle-back at the ankle's x)
    boot: mk(p => sldRRp(p, -4.6, -7.4, 12.8, 7.4, 2.6)), sole: mk(p => p.rect(-4.6, -1.7, 12.8, 1.7)), bootL: mk(p => p.rect(1.5, -6.4, 5, 1)),
    // the body (the hips at (0, 0))
    neck: mk(p => p.rect(-2, -29, 6, 5)),
    uni: mk(p => sldRRp(p, -9, -25, 19, 28, 6)),
    uniD: mk(p => p.rect(-9, -16, 4, 17)),
    vest: mk(p => sldRRp(p, -8.4, -23.4, 17.8, 19.6, 4)),
    vestD: mk(p => { p.rect(-8.4, -17, 3, 12); p.rect(-5.4, -19.6, 14.8, 1.3); sldRRp(p, -4.2, -12.4, 4.6, 6.4, 1.2); sldRRp(p, 1.6, -12.4, 4.6, 6.4, 1.2); }),   // the back in shade, a strap, pouches
    vestL: mk(p => { p.rect(-4.2, -12.4, 4.6, 1.3); p.rect(1.6, -12.4, 4.6, 1.3); p.rect(7.4, -21, 1.4, 14); }),   // the pouches' flaps, the lit edge
    belt: mk(p => sldRRp(p, -9.3, -1.6, 19.6, 3.6, 1)), buckle: mk(p => p.rect(4.4, -1.1, 3, 2.6)),
    scarf: mk(p => sldRRp(p, -5, -27.6, 13, 4.8, 2.3)), knot: mk(p => sldPolyP(p, SLD_KNOT)),
    // the head (its frame: the neck at (0, 0))
    face: mk(p => p.arc(0, -7, 10, 0, PI * 2)), ear: mk(p => p.arc(-3.5, -6, 2.6, 0, PI * 2)), hair: mk(p => sldRRp(p, -10.4, -9.4, 5.6, 6, 2)),
    eye: mk(p => p.arc(6, -7, 1.5, 0, PI * 2)), squint: mk(p => p.rect(4.6, -7.7, 3.6, 1.3)),
    mouth: mk(p => p.rect(5, -2.6, 3.6, 1.4)), grit: mk(p => sldRRp(p, 4.4, -3.2, 4.4, 2.3, 0.8)), tache: mk(p => sldRRp(p, 3.6, -5.2, 6.8, 2.5, 1.2)),
    strap: mk(p => { p.moveTo(-2.6, -10.5); p.quadraticCurveTo(-2.2, 1.8, 5, 2.7); }),   // the chin strap
    band: mk(p => sldRRp(p, -10.8, -11.6, 21.2, 3.5, 1.7)), blood: mk(p => p.arc(5.4, -9.9, 1.1, 0, PI * 2)),
    dome: mk(p => { p.arc(0, -9.5, 12, PI * 0.97, PI * 2.03); p.closePath(); }),
    dent: mk(p => {   // the dome with a dent in it
      p.arc(0, -9.5, 12, PI * 0.97, a0); p.quadraticCurveTo(Math.cos(am) * 6.8, -9.5 + Math.sin(am) * 6.8, Math.cos(a1) * 12, -9.5 + Math.sin(a1) * 12);
      p.arc(0, -9.5, 12, a1, PI * 2.03); p.closePath();
    }),
    blot: mk(p => { sldDot(p, -5.2, -15, 2.6); sldDot(p, 7, -13.6, 2); }), blot2: mk(p => { sldDot(p, -1, -17.6, 2.1); sldDot(p, 1.2, -13.8, 1.2); }),
    brim: mk(p => { p.rect(-11.6, -13.4, 23.2, 1.9); sldRRp(p, -13, -11.8, 27.6, 3.4, 1.6); }),   // the band round the dome, the brim
    shine: mk(p => p.arc(0, -9.5, 9.2, PI * 1.13, PI * 1.42)),
    crease: mk(p => { p.moveTo(2.4, -19.8); p.quadraticCurveTo(4.6, -16.6, 7.6, -16.4); }),
    scratch: mk(p => { p.moveTo(-7.4, -16.4); p.lineTo(-4.6, -14.2); p.moveTo(-6.4, -18.2); p.lineTo(-4.8, -17); }),
    // the rifle (a plain one, no real model: wooden stock and handguard, a dark receiver, a straight magazine, a sling)
    sling: mk(p => { p.moveTo(-3, 3.4); p.quadraticCurveTo(9, 13.5, 21, 1.2); }),
    metal: mk(p => { sldPolyP(p, SLD_MAG); sldRRp(p, 4, -5.2, 15.5, 6.6, 1.8); p.rect(29, -3.1, 8.5, 2.4); p.rect(31.6, -6.5, 1.5, 3.6); p.rect(6.8, -7.6, 3.6, 2.6); }),   // magazine, receiver, barrel, sights
    wood: mk(p => { sldPolyP(p, SLD_STOCK); sldRRp(p, 18.5, -4.7, 11, 5.8, 2); }),
    woodL: mk(p => { p.rect(-5.2, -4.1, 9.5, 1.1); p.rect(19.5, -4.2, 9, 0.9); }),
    woodD: mk(p => { p.rect(20.6, -2.8, 1.3, 2.4); p.rect(23.4, -2.8, 1.3, 2.4); p.rect(26.2, -2.8, 1.3, 2.4); }),   // the handguard's slots
    metalL: mk(p => p.rect(5, -4.6, 13, 1.1)),
    metalD: mk(p => { p.rect(-7.2, -4.8, 1.6, 9.6); p.rect(37, -3.7, 3.4, 3.6); sldPolyP(p, SLD_GRIP); }),   // the butt plate, the muzzle (its tip at SLD.mx), the grip
    // the helmet band (head frame, just above the brim's band, following the dome)
    tag: mk(p => sldPolyP(p, [-9.6, -16.6, 9.6, -16.6, 11.35, -13.4, -11.35, -13.4])),
    // THE MACHINE GUN (the same frame as the rifle; the bore along y = -1.9, the flash hider's tip at x 48.8)
    mgMetal: mk(p => {
      sldPolyP(p, [-7.4, -5, 4.5, -4, 4.5, 2, 0, 2.2, -7.4, 4.8]);   // the stock
      sldRRp(p, 3.5, -6.8, 21, 8.4, 1.6); p.rect(5.5, -8.2, 15, 1.6);   // the receiver, its feed cover
      sldRRp(p, 24, -5.2, 14.4, 6.6, 1.6); p.rect(38, -3.2, 8, 2.6);   // the barrel's shroud, the barrel
    }),
    mgDark: mk(p => {
      p.rect(-8.2, -5.1, 1.6, 10); sldPolyP(p, SLD_GRIP); p.rect(45.4, -3.8, 3.4, 3.8);   // the butt plate, the grip, the flash hider
      for (let i = 0; i < 4; i++) p.rect(25.7 + i * 3, -2.9, 1.8, 1.8);   // the shroud's cooling holes (square: arcs cost more)
      p.rect(19.5, -11.4, 9.5, 1.9); p.rect(20.4, -9.8, 1.4, 3.2); p.rect(27.2, -9.8, 1.4, 4.8);   // the carry handle
      p.rect(6, -9.4, 2.8, 1.6); p.rect(43.6, -6, 1.3, 2.9);   // the sights
      p.rect(37.2, -3.8, 2.8, 5.4); p.rect(39, -0.6, 7.6, 1.1); p.rect(39.4, 0.7, 7, 1); p.rect(46, -0.9, 2.2, 2.8);   // the bipod, folded
    }),
    mgLit: mk(p => { p.rect(-6.4, -4.5, 10, 1); p.rect(6, -7.8, 14, 0.9); p.rect(24.8, -4.6, 12.8, 0.9); }),
    mgCan: mk(p => sldRRp(p, 11, 1.4, 9.6, 9.2, 1.2)),
    mgCanD: mk(p => { p.rect(11, 2.8, 9.6, 1.1); p.rect(19.2, 4, 1.4, 6.4); }),   // the lid's edge, the shaded side
    mgCanL: mk(p => { p.rect(14.4, 4.6, 2.6, 2.2); p.rect(11.8, 4.2, 1, 5.4); }),   // the latch, a lit edge
    // the belt hangs from the receiver's side: seen side on, a ladder of cartridges lying along the barrel, on its links
    mgLink: mk(p => sldPolyP(p, [21.8, 1, 23.4, 1, 24.6, 10.9, 23, 11.1])),
    mgBelt: mk(p => { for (const [x, y] of SLD_BELT) p.rect(x - 2.3, y - 0.65, 3.7, 1.3); }),
    mgTips: mk(p => { for (const [x, y] of SLD_BELT) sldRRp(p, x + 1.2, y - 0.5, 1.5, 1, 0.5); }),
    // the bandolier (body frame)
    bando: mk(p => sldPolyP(p, [-6.9, -22.2, -4.3, -24.2, 10.5, -6.7, 7.9, -4.5])),
    bandoR: mk(p => sldBeltP(p, ...SLD_BANDO, [0.1, 0.24, 0.38, 0.52, 0.66, 0.8], 0.66, 1.9)),
    // THE FLAMETHROWER: the tanks (body frame), the wand (the bore along y = -1.9, the nozzle's mouth at x 36.6)
    flTankFar: mk(p => sldRRp(p, -21.6, -29.6, 8.4, 24.4, 4.2)),
    flTank: mk(p => sldRRp(p, -17.4, -27.6, 9.4, 25, 4.4)),
    flTankL: mk(p => p.rect(-11.8, -24, 1.5, 18)),
    flStraps: mk(p => { p.rect(-21.6, -21, 13.8, 1.6); p.rect(-21.6, -9.8, 13.8, 1.6); }),
    flCaps: mk(p => {
      p.rect(-14.2, -30.4, 3.2, 3.2); sldRRp(p, -15.8, -31.8, 6.4, 1.8, 0.8);   // the near tank's valve and its wheel
      p.rect(-18.6, -32.2, 3, 3); sldRRp(p, -19.8, -33.4, 5.4, 1.6, 0.7);   // the far one's
      p.rect(-14.4, -3.2, 3.2, 2.8);   // the hose's fitting
    }),
    flWand: mk(p => {
      p.rect(-3.4, -3.3, 31.4, 2.8); sldRRp(p, 15, -4.8, 13, 5.8, 1.8); p.rect(28, -3.6, 6.2, 3.4);   // the tube, the heat shield, the nozzle
      sldPolyP(p, [34, -3.7, 36.6, -4.5, 36.6, 0.7, 34, -0.1]); p.rect(26.6, 0, 8.6, 1.3);   // the flared mouth, the igniter under it
    }),
    flDark: mk(p => {
      sldRRp(p, -5.4, -4.2, 2.6, 4.6, 1); sldPolyP(p, SLD_GRIP); sldRRp(p, 17, 0.6, 3, 5.4, 1);   // the end cap, the grips
      for (let i = 0; i < 3; i++) sldDot(p, 18 + i * 3, -1.9, 0.95);   // the heat shield's vents
      p.rect(31.4, -3.9, 1.4, 4); p.rect(34.4, -0.3, 1.1, 1.9);   // a ring round the nozzle, the igniter's tip
    }),
    flRed: mk(p => sldRRp(p, 2.6, -5.8, 10.4, 6.6, 1.6)),   // the valve's housing
    flKnob: mk(p => sldRRp(p, 6.2, -8.4, 3.4, 2.8, 0.8)),
    flLit: mk(p => { p.rect(-2, -3.1, 4.4, 0.8); p.rect(16, -4.4, 11, 0.9); p.rect(28.4, -3.3, 5.4, 0.8); }),
    // the heat visor (head frame), hanging from the brim
    visor: mk(p => sldRRp(p, 2, -8.6, 10.6, 9.6, 3.2)), visorShine: mk(p => { p.moveTo(9.8, -7); p.lineTo(11, -3.6); }),
    // THE ROCKET LAUNCHER: the tube's axis along y = -4.6 (on the shoulder), its mouth at x 33.2
    rkTube: mk(p => p.rect(-15, -8, 44, 6.8)),
    rkLit: mk(p => p.rect(-14, -7.4, 42, 1.2)),
    rkBands: mk(p => { p.rect(-11, -8, 1.8, 6.8); p.rect(21.6, -8, 1.8, 6.8); }),
    rkDark: mk(p => {
      sldPolyP(p, [-19.6, -10, -15, -8.6, -15, -0.6, -19.6, 0.8]);   // the exhaust bell at the back
      sldPolyP(p, [4.6, -1.2, 8.4, -1.2, 7.6, 4.8, 4, 4.4]); sldRRp(p, 13.6, -1.4, 3, 6.2, 1);   // the grips
      sldRRp(p, -4.6, -1.6, 9.2, 2.4, 1.1);   // the shoulder pad under it
    }),
    rkMetal: mk(p => { p.rect(29, -8.8, 4.2, 8.4); sldRRp(p, 9.6, -12.4, 6, 4.6, 1); p.rect(26, -10.6, 1.4, 2.8); }),   // the front bell, the sight, its post
    rkLens: mk(p => { p.rect(9.1, -11.6, 0.9, 2.8); p.rect(29.6, -8.2, 3, 0.9); }),
    rkWar: mk(p => sldPolyP(p, [33.2, -7.8, 37.2, -7.8, 41.8, -4.6, 37.2, -1.4, 33.2, -1.4])),
    rkNose: mk(p => sldPolyP(p, [39.4, -6.27, 41.8, -4.6, 39.4, -2.93])),
  };
  return SLD_P;
}
// A leg from the hip (hx, hy) at angle a (+ = the foot goes back), long enough to reach the ground; the boot stays flat.
function sldLeg(c, P, Q, hx, hy, a, near) {
  const L = (-6 - hy) / Math.cos(a), sn = Math.sin(a), ax = hx - L * sn;
  c.strokeStyle = near ? P.pants : P.pantsD; c.lineWidth = 8; c.beginPath(); c.moveTo(hx, hy); c.lineTo(ax, -6); c.stroke();
  if (near) { c.strokeStyle = P.pantsD; c.lineWidth = 4.4; c.lineCap = 'butt'; c.beginPath(); c.moveTo(hx - L * 0.3 * sn, hy + L * 0.3); c.lineTo(hx - L * 0.55 * sn, hy + L * 0.55); c.stroke(); c.lineCap = 'round'; }   // a cargo pocket
  c.translate(ax, 0);
  c.fillStyle = near ? P.boot : P.bootD; c.fill(Q.boot);
  c.fillStyle = P.sole; c.fill(Q.sole);
  if (near) { c.fillStyle = P.bootL; c.fill(Q.bootL); }
  c.translate(-ax, 0);
}
function sldBody(c, P, Q) {   // the shirt, the vest with its pouches, the belt and the blue scarf (body frame)
  c.fillStyle = P.skin; c.fill(Q.neck);
  c.fillStyle = P.uni; c.fill(Q.uni);
  c.fillStyle = P.uniD; c.fill(Q.uniD);
  c.fillStyle = P.vest; c.fill(Q.vest);
  c.fillStyle = P.vestD; c.fill(Q.vestD);
  c.fillStyle = P.vestL; c.fill(Q.vestL);
  c.fillStyle = P.belt; c.fill(Q.belt);
  c.fillStyle = P.buckle; c.fill(Q.buckle);
  c.fillStyle = P.scarf; c.fill(Q.scarf);
  c.fillStyle = P.scarfD; c.fill(Q.knot);
}
// The head, in the body frame: a face like the players', the chin strap, the bandage when he's badly hurt, the helmet
// (a round dome with a band and a brim, a shine on top so it shows at night; dented and pushed back when he's hurt).
function sldHead(c, P, Q, k, low, aim, t, v, K) {
  c.save(); c.translate(1 - k * 0.8, -28 + Math.sin(t * 2.3 + v * 1.7) * 0.35); c.rotate(clamp(aim * 0.3, -0.22, 0.3));
  c.fillStyle = P.skin; c.fill(Q.face);
  c.fillStyle = P.skinD; c.fill(Q.ear);
  c.fillStyle = P.hair; c.fill(Q.hair);
  if (P.tache) c.fill(Q.tache);
  c.fillStyle = P.eye; c.fill(k > 0.25 ? Q.squint : Q.eye);   // squinting down the sights as he fires, gritting his teeth
  c.fillStyle = k > 0.25 ? P.grit : P.mouth; c.fill(k > 0.25 ? Q.grit : Q.mouth);
  c.strokeStyle = P.strap; c.lineWidth = 1.3; c.stroke(Q.strap);
  if (low) {   // a bandage round his forehead with a spot of red, its ends flapping behind
    const fl = Math.sin(t * 7 + v) * 1.1;
    c.fillStyle = P.band; c.fill(Q.band);
    c.beginPath();
    c.moveTo(-10, -11.2); c.lineTo(-16.4, -10.2 + fl); c.lineTo(-15.8, -7.8 + fl); c.lineTo(-10, -8.6);
    c.moveTo(-10, -9.4); c.lineTo(-14.6, -6 - fl * 0.6); c.lineTo(-13.2, -4.6 - fl * 0.6); c.lineTo(-9.6, -7.6); c.fill();
    c.fillStyle = P.blood; c.fill(Q.blood);
    c.translate(-0.8, -0.6); c.rotate(-0.17);
  }
  c.fillStyle = P.cover; c.fill(low ? Q.dent : Q.dome);
  if (P.blot) { c.fillStyle = P.blot; c.fill(Q.blot); c.fillStyle = P.blot2; c.fill(Q.blot2); }
  if (K.tag) { c.fillStyle = P[K.tag]; c.fill(Q.tag); }   // the kind's coloured band
  if (K === SLD_KINDS.flame) {   // the gold heat visor, hanging from the brim
    const ga = c.globalAlpha;
    c.globalAlpha = ga * 0.62; c.fillStyle = P.visor; c.fill(Q.visor); c.globalAlpha = ga;
    c.strokeStyle = P.visorRim; c.lineWidth = 1.1; c.stroke(Q.visor);
    c.strokeStyle = P.band; c.lineWidth = 0.9; c.stroke(Q.visorShine);
  }
  c.fillStyle = P.coverD; c.fill(Q.brim);
  c.strokeStyle = P.coverL; c.lineWidth = 1.8; c.stroke(Q.shine);
  if (low) {   // the dent's crease and a couple of scratches
    c.strokeStyle = P.coverD; c.lineWidth = 1; c.stroke(Q.crease);
    c.strokeStyle = P.coverL; c.lineWidth = 0.8; c.stroke(Q.scratch);
  }
  c.restore();
}
function sldRifle(c, P, Q) {
  c.strokeStyle = P.strap; c.lineWidth = 1; c.stroke(Q.sling);
  c.fillStyle = P.metal; c.fill(Q.metal);
  c.fillStyle = P.wood; c.fill(Q.wood);
  c.fillStyle = P.woodL; c.fill(Q.woodL);
  c.fillStyle = P.woodD; c.fill(Q.woodD);
  c.fillStyle = P.metalL; c.fill(Q.metalL);
  c.fillStyle = P.metalD; c.fill(Q.metalD);
}
// The machine gun (the rifle's frame). The belt first, so the receiver covers its top: it hangs from (22.6, 1) and swings
// back towards straight down (tilt = the gun's angle on screen), jiggling as he fires (k).
function sldMG(c, P, Q, tilt, k, t) {
  const r = -tilt * 0.75 + Math.sin(t * 37) * 0.07 * k;
  c.translate(22.6, 1); c.rotate(r); c.translate(-22.6, -1);
  c.fillStyle = P.brassD; c.fill(Q.mgLink);
  c.fillStyle = P.brass; c.fill(Q.mgBelt);
  c.fillStyle = P.tip; c.fill(Q.mgTips);
  c.translate(22.6, 1); c.rotate(-r); c.translate(-22.6, -1);
  c.fillStyle = P.metal; c.fill(Q.mgMetal);
  c.fillStyle = P.can; c.fill(Q.mgCan);
  c.fillStyle = P.canD; c.fill(Q.mgCanD);
  c.fillStyle = P.canL; c.fill(Q.mgCanL);
  c.fillStyle = P.metalL; c.fill(Q.mgLit);
  c.fillStyle = P.metalD; c.fill(Q.mgDark);
}
function sldTanks(c, P, Q) {   // the flamer's two fuel tanks on his back (body frame, drawn behind him)
  c.fillStyle = P.tankD; c.fill(Q.flTankFar);
  c.fillStyle = P.tank; c.fill(Q.flTank);
  c.fillStyle = P.tankL; c.fill(Q.flTankL);
  c.fillStyle = P.strap; c.fill(Q.flStraps);
  c.fillStyle = P.metal; c.fill(Q.flCaps);
}
// The hose (body frame), from under the tanks, sagging past his hip, up into the wand under its valve (wand frame (3, 0.8)).
function sldHose(c, P, sx, aim, g) {
  const ca = Math.cos(aim), sa = Math.sin(aim), wx = 3 - g, wy = 0.8;
  c.strokeStyle = P.hose; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-12.8, -0.8); c.quadraticCurveTo(-1, 9, sx + wx * ca - wy * sa, SLD.shY + wx * sa + wy * ca); c.stroke();
}
function sldFlamer(c, P, Q, t, firing) {   // the wand (the rifle's frame) and its pilot light, flickering under the nozzle
  c.fillStyle = P.metal; c.fill(Q.flWand);
  c.fillStyle = P.tank; c.fill(Q.flRed);
  c.fillStyle = P.metalL; c.fill(Q.flLit);
  c.fillStyle = P.metalD; c.fill(Q.flDark);
  c.fillStyle = P.buckle; c.fill(Q.flKnob);
  const f = Math.sin(t * 29) * 0.5 + Math.sin(t * 17.3 + 1) * 0.35, L = 3.4 + f + (firing ? 1.2 : 0);
  c.fillStyle = '#ffa63a'; c.beginPath(); c.moveTo(35.3, 1.9);
  c.quadraticCurveTo(36.2 + L * 0.6, 2.2, 36 + L, 0.4 - f * 0.6); c.quadraticCurveTo(36.2 + L * 0.3, -0.5, 35.3, 0); c.closePath(); c.fill();
  c.fillStyle = '#4fb4ff'; c.beginPath(); c.arc(35.9, 0.95, 1.3 + f * 0.15, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#eaf7ff'; c.beginPath(); c.arc(35.8, 0.95, 0.55, 0, Math.PI * 2); c.fill();
}
// The backblast out of the launcher's back (the launcher's frame): a flash while it fires, a puff of smoke that spreads
// and fades as the kick (k) runs out. pf = how strong.
function sldBackblast(c, k, pf, firing, t) {
  const e = 1 - k, ga = c.globalAlpha, w = Math.sin(t * 13) * 0.5;
  c.globalAlpha = ga * pf * 0.6; c.fillStyle = '#d6cfc2'; c.beginPath();
  c.moveTo(-23.6 - 4 * e + 5 + 2 * e, -4.6); c.arc(-23.6 - 4 * e, -4.6, 5 + 2 * e, 0, Math.PI * 2);
  c.moveTo(-30.5 - 7 * e + 4.4 + 3 * e, -6.4 + w); c.arc(-30.5 - 7 * e, -6.4 + w, 4.4 + 3 * e, 0, Math.PI * 2);
  c.moveTo(-29 - 6 * e + 3.8 + 2.5 * e, -1.6 - w); c.arc(-29 - 6 * e, -1.6 - w, 3.8 + 2.5 * e, 0, Math.PI * 2);
  c.fill();
  if (firing) {
    c.globalAlpha = ga * pf; c.fillStyle = '#ff9a38'; c.beginPath(); c.moveTo(-26.5 + 4.6, -4.6); c.arc(-26.5, -4.6, 4.6, 0, Math.PI * 2); c.moveTo(-19.6, -8.6); c.lineTo(-19.6, -0.6); c.lineTo(-32 + w, -4.6); c.fill();
    c.fillStyle = '#fff0b2'; c.beginPath(); c.arc(-22.4, -4.6, 2.8, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = ga;
}
function sldLauncher(c, P, Q, loaded) {   // the rocket launcher on his shoulder (the rifle's frame), a warhead in its front
  c.fillStyle = P.metalD; c.fill(Q.rkDark);
  c.fillStyle = P.tube; c.fill(Q.rkTube);
  c.fillStyle = P.tubeL; c.fill(Q.rkLit);
  c.fillStyle = P.tubeD; c.fill(Q.rkBands);
  c.fillStyle = P.metal; c.fill(Q.rkMetal);
  c.fillStyle = P.metalL; c.fill(Q.rkLens);
  if (loaded) { c.fillStyle = P.war; c.fill(Q.rkWar); c.fillStyle = P.warNose; c.fill(Q.rkNose); }
}
function drawSoldier(c, x, y, o) {
  const S = SLD.s, v = (o.v | 0) & 3, t = o.t || 0, aim = o.aim || 0, Q = sldPaths(), K = sldKindOf(o);
  const P = SLD_PALS[v][o.hurt > 0 ? (((o.hurt * 22) | 0) % 2 ? 1 : 2) : 0];
  const k = sldKick(o), mv = sldMove(o), sw = Math.sin(o.walkT || 0) * 0.5 * mv, hy = sldHipY(o, k, mv, K), g = k * K.slide;
  const low = (o.hpK === undefined ? 1 : o.hpK) < 0.4;
  c.save(); c.translate(x, y); c.scale(o.facing < 0 ? -S : S, S);
  c.lineCap = 'round'; c.lineJoin = 'round';
  // A steady stance, feet apart (wider as he braces for the shot).
  sldLeg(c, P, Q, -2, hy, 0.2 + k * 0.06 + sw, false);
  sldLeg(c, P, Q, 3, hy, -0.15 - k * 0.05 - sw, true);
  c.translate(0, hy); c.rotate(-k * K.lean);
  const sx = SLD.shX - k * K.back;
  if (K === SLD_KINDS.flame) sldTanks(c, P, Q);
  // The far arm, behind the body, reaching for the handguard.
  c.save(); c.translate(sx, SLD.shY); c.rotate(aim);
  c.strokeStyle = P.uniD; c.lineWidth = 5.4; c.beginPath(); c.moveTo(-3.5, -1.5); c.lineTo(K.fx - g, K.fy - 0.4); c.stroke();
  c.restore();
  sldBody(c, P, Q);
  if (K === SLD_KINDS.mg) { c.fillStyle = P.bando; c.fill(Q.bando); c.fillStyle = P.brass; c.fill(Q.bandoR); }
  else if (K === SLD_KINDS.flame) sldHose(c, P, sx, aim, g);
  const front = K !== SLD_KINDS.rocket;   // (the launcher rests on his shoulder beside his head: drawn behind it)
  if (front) sldHead(c, P, Q, k, low, aim, t, v, K);
  // The weapon at his shoulder, the hands on it, the near arm (with the blue armband) over its stock.
  c.translate(sx, SLD.shY); c.rotate(aim);
  c.fillStyle = P.skin; c.beginPath(); c.arc(K.fx - g, K.fy, 3, 0, Math.PI * 2); c.fill();   // the far hand, under the handguard
  c.translate(-g, 0);
  if (K === SLD_KINDS.rifle) {
    sldRifle(c, P, Q);
    if (o.firing && typeof muzzleFlash === 'function') muzzleFlash(c, SLD.mx, SLD.my, 'bullet');
  } else if (K === SLD_KINDS.mg) {
    sldMG(c, P, Q, aim - k * K.lean, k, t);
    if (o.firing && typeof muzzleFlash === 'function') muzzleFlash(c, K.mx, K.my, 'bullet');
  } else if (K === SLD_KINDS.flame) sldFlamer(c, P, Q, t, o.firing);
  else {
    const pf = o.firing ? 1 : clamp((k - 0.2) * 1.1, 0, 0.8);
    if (pf > 0) sldBackblast(c, k, pf, o.firing, t);
    sldLauncher(c, P, Q, o.loaded !== undefined ? !!o.loaded : !o.firing && k <= 0.2);
    if (o.firing && typeof muzzleFlash === 'function') muzzleFlash(c, K.mx, K.my, 'rocket');
  }
  c.translate(g, 0);
  if (!front) { c.rotate(-aim); c.translate(-sx, -SLD.shY); sldHead(c, P, Q, k, low, aim, t, v, K); c.translate(sx, SLD.shY); c.rotate(aim); }
  c.strokeStyle = P.uni; c.lineWidth = 6.2; c.beginPath(); c.moveTo(-0.5, 0); c.lineTo(3.4 - g * 0.5, 8.2); c.lineTo(K.hx - g, K.hy); c.stroke();
  c.strokeStyle = P.scarf; c.lineWidth = 6.6; c.lineCap = 'butt'; c.beginPath(); c.moveTo(0.7, 2.4); c.lineTo(1.5, 4.2); c.stroke();
  c.fillStyle = P.skin; c.beginPath(); c.arc(K.hx - g, K.hy, 3.1, 0, Math.PI * 2); c.fill();   // the trigger hand
  c.restore();
}

// ---- v0.31 THE MOUNTAIN BUNKER: the Hazmat Zombie, the Lab Mutant and SUBJECT ZERO (stats in ZTYPES in js/zombies.js) ----------
// Drawn on top of drawZombie's plain zombie through gearBody / gearHead / gearArm / gearHand (frames as described there).
// Speed: the colours are made once per look (BNK_COLS), no gradients, and the glowing bits are a wide see-through stroke under
// a thin bright one (no shadowBlur).
const BNK_COLS = {};
const bnkCols = (shirt, skin, pants) => BNK_COLS[shirt + skin + pants] || (BNK_COLS[shirt + skin + pants] = {
  suitDk: shade(shirt, -0.2), suitDk2: shade(shirt, -0.4), suitLt: shade(shirt, 0.22), skinDk: shade(skin, -0.3), skinDk2: shade(skin, -0.5), skinLt: shade(skin, 0.18), pantsDk: shade(pants, -0.32) });
const bnkAtk = z => (z.atkAnim > 0 && !z.dead ? Math.sin((1 - z.atkAnim / 0.35) * Math.PI) : 0);   // (drawZombie's atk; 0 for the dead)
const bnkLean = z => 0.08 + Math.sin(G.t * 2 + z.phase) * 0.03;   // (drawZombie's body lean for a plain walker)
const bnkGlow = (z, sp) => (z.dead ? Math.max(0, 0.5 - z.deadT) : 0.72 + 0.28 * Math.sin(G.t * (sp || 3) + z.phase));   // the green glow pulsing (fading out when dead)
// Glowing veins: a path (already built) stroked twice, a soft wide green glow under a thin bright line.
function bnkVeins(c, k, fl) {
  const ga = c.globalAlpha;
  if (fl) { c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.stroke(); return; }
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.globalAlpha = ga * 0.38 * k; c.strokeStyle = '#8cff4a'; c.lineWidth = 2.6; c.stroke();
  c.globalAlpha = ga * (0.35 + 0.65 * k); c.strokeStyle = '#d8ffa0'; c.lineWidth = 0.9; c.stroke();
  c.globalAlpha = ga; c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// A rounded rectangle as a new subpath (corners as quadratic curves: cheaper than arcTo, and these are drawn a lot), and one filled.
function bnkRR(c, x, y, w, h, r) {
  const x2 = x + w, y2 = y + h;
  c.moveTo(x + r, y); c.lineTo(x2 - r, y); c.quadraticCurveTo(x2, y, x2, y + r); c.lineTo(x2, y2 - r); c.quadraticCurveTo(x2, y2, x2 - r, y2);
  c.lineTo(x + r, y2); c.quadraticCurveTo(x, y2, x, y2 - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
}
function bnkFillRR(c, x, y, w, h, r, col) { c.fillStyle = col; c.beginPath(); bnkRR(c, x, y, w, h, r); c.fill(); }

// ---- the Hazmat Zombie: a baggy yellow suit and hood, a gas mask, black gloves and boots, an air tank and hose -------------
const HAZ = { tank: '#dfe4e6', tankDk: '#9ea8ae', valve: '#3a3c42', knob: '#d8402f', rubber: '#1e1f24', rubberLt: '#4a4d55', rim: '#70767e', glass: '#173230',
  boot: '#202126', bootFar: '#141518', tape: '#34363c', hose: '#33353b', hoseLt: '#61656e', sym: '#1c1c1c', gas: '#a8ff5a' };
// In the body's frame (gearBody): the air tank and its straps, rubber boots with the suit's baggy legs over them, the baggy
// suit itself (a zip, creases, a warning symbol, rips with green skin showing), and the far arm's sleeve and glove.
function hazmatBody(c, z, tw, fl) {
  const K = bnkCols(z.shirt, z.skin, z.pants), W = fl ? '#ffffff' : '', bw = tw / 9, walk = z.dead ? 0 : Math.sin(z.walkT), bodyA = bnkLean(z), suit = W || z.shirt;
  const bx = -3.5 * bw - 0.7, bx2 = 3.5 * bw + 0.7;
  for (let i = 0; i < 2; i++) {   // the boots (they swing with the legs): the suit leg bunched over a black rubber boot
    const lx = (i ? 3 : -3) * bw, la = (i ? -walk : walk) * 0.45 - bodyA;
    c.translate(lx, -1); c.rotate(la);
    c.fillStyle = W || (i ? HAZ.boot : HAZ.bootFar); c.beginPath(); c.moveTo(bx, 14); c.lineTo(bx2, 14); c.lineTo(bx2, 18.8); c.lineTo(bx2 + 2.2, 18.8);
    c.quadraticCurveTo(bx2 + 5, 19.2, bx2 + 4.9, 24.4); c.lineTo(bx, 24.4); c.closePath(); c.fill();
    c.fillStyle = i ? suit : W || K.suitDk; c.fillRect(bx - 0.8, 11.2, bx2 - bx + 1.6, 4);   // the baggy cuff
    if (!fl) { c.fillStyle = HAZ.tape; c.fillRect(bx - 0.8, 13.6, bx2 - bx + 1.6, 1.2); if (i) { c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(bx + 1.1, 16, 1.1, 6); } }
    c.rotate(-la); c.translate(-lx, 1);
  }
  // the air tank on its back, a valve with a red knob on top
  bnkFillRR(c, -tw - 8, -27.5, 8.4, 21, 4, W || HAZ.tank);
  c.fillStyle = W || HAZ.valve; c.beginPath(); c.rect(-tw - 5.4, -30.6, 3.4, 3.6);
  if (!fl) { c.rect(-tw - 8, -20.5, 8.4, 1.6); c.rect(-tw - 8, -11.5, 8.4, 1.6); }   // (and the tank's straps)
  c.fill();
  circle(c, -tw - 3.7, -31.6, 1.5, W || HAZ.knob);
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(-tw - 3.2, -24.5, 1.2, 14); }
  // the baggy suit over the body (a bit wider than it), shaded at the back
  poly(c, [-tw - 1.2, -26.8, tw + 0.6, -26.8, tw + 1.9, -14, tw + 1.4, -3, tw * 0.55, 2.6, -tw * 0.35, 1.8, -tw - 1.6, 1.4, -tw - 1.9, -12], suit);
  if (fl) { hazmatFarArm(c, z, bw, W, K); return; }
  poly(c, [-tw - 1.2, -26.8, -tw * 0.35, -26.8, -tw * 0.45, -12, -tw * 0.3, 1.8, -tw - 1.6, 1.4, -tw - 1.9, -12], K.suitDk);
  c.strokeStyle = K.suitDk2; c.lineWidth = 0.8; c.beginPath();
  c.moveTo(tw * 0.22, -26.5); c.lineTo(tw * 0.28, -3); c.stroke();   // the zip
  // a black warning symbol on the chest (three blades round a dot)
  const sx = tw * 0.55, sy = -12.2;   // (below the near arm)
  c.fillStyle = HAZ.sym; c.beginPath(); c.rect(tw * 0.22 - 0.8, -26.5, 1.8, 2.4);   // (and the zip's pull)
  for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; c.moveTo(sx + Math.cos(a - 0.5) * 0.9, sy + Math.sin(a - 0.5) * 0.9); c.lineTo(sx + Math.cos(a - 0.62) * 2.8, sy + Math.sin(a - 0.62) * 2.8); c.lineTo(sx + Math.cos(a + 0.62) * 2.8, sy + Math.sin(a + 0.62) * 2.8); c.lineTo(sx + Math.cos(a + 0.5) * 0.9, sy + Math.sin(a + 0.5) * 0.9); c.closePath(); }
  c.moveTo(sx + 0.55, sy); c.arc(sx, sy, 0.55, 0, Math.PI * 2);
  c.fill();
  // rips: a torn, darker edge round green skin showing through
  c.fillStyle = K.suitDk2; c.beginPath();
  c.moveTo(-tw * 0.62, -17.2); c.lineTo(-tw * 0.3, -19.4); c.lineTo(-tw * 0.18, -16.6); c.lineTo(tw * 0.1, -15.8); c.lineTo(-tw * 0.06, -12.4); c.lineTo(-tw * 0.4, -10.6); c.lineTo(-tw * 0.66, -13); c.closePath();
  c.moveTo(tw * 0.58, -6.4); c.lineTo(tw * 0.78, -7.6); c.lineTo(tw * 1.08, -5.4); c.lineTo(tw * 0.86, -2.2); c.lineTo(tw * 0.54, -3.4); c.closePath();
  c.fill();
  c.fillStyle = z.skin; c.beginPath();
  c.moveTo(-tw * 0.52, -16.4); c.lineTo(-tw * 0.3, -18); c.lineTo(-tw * 0.2, -15.6); c.lineTo(-tw * 0.04, -15); c.lineTo(-tw * 0.16, -12.8); c.lineTo(-tw * 0.4, -11.6); c.lineTo(-tw * 0.54, -13.4); c.closePath();
  c.moveTo(tw * 0.66, -5.9); c.lineTo(tw * 0.79, -6.6); c.lineTo(tw * 0.96, -5.2); c.lineTo(tw * 0.82, -3.2); c.lineTo(tw * 0.62, -4); c.closePath();
  c.fill();
  c.fillStyle = K.skinDk; c.fillRect(-tw * 0.42, -14.6, tw * 0.26, 0.9);   // a scratch on the skin
  c.strokeStyle = HAZ.valve; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-tw + 0.5, -24.5); c.quadraticCurveTo(tw * 0.05, -28.4, tw * 0.45, -24.5); c.stroke();   // the tank's shoulder strap
  if (z.dead && z.deadT < 1.2) {   // the tank bursts: a puff of toxic gas out of the valve (the game makes the cloud: T.pool 'acid')
    const ga = c.globalAlpha, u = z.deadT / 1.2;
    c.globalAlpha = ga * (1 - u) * 0.6; c.fillStyle = HAZ.gas; c.beginPath();
    for (let i = 0; i < 3; i++) { const d = 3 + i * 4 + u * 10, x = -tw - 4 - d * 0.6, y = -33 - d * 0.7; c.moveTo(x + 2 + i * 1.2 + u * 3, y); c.arc(x, y, 2 + i * 1.2 + u * 3, 0, Math.PI * 2); }
    c.fill(); c.globalAlpha = ga;
  }
  hazmatFarArm(c, z, bw, W, K);
}
// The far arm (behind the body): a darker baggy sleeve and a black glove over the bare hand drawZombie drew.
function hazmatFarArm(c, z, bw, W, K) {
  const fa = -0.04 + Math.sin(z.walkT + 1) * 0.08 - bnkAtk(z) * 0.9;
  c.translate(-bw, -21); c.rotate(fa);
  bnkFillRR(c, 9.6, -3.9 * bw, 10.4, 7.8 * bw, 2.5, W || K.suitDk);
  c.fillStyle = W || HAZ.bootFar; c.beginPath(); bnkRR(c, 19, -3.3 * bw, 6.4, 6.6 * bw, 2.6); c.rect(24, -2.6 * bw, 2.6, 1.5 * bw); c.rect(24, -0.6 * bw, 2.8, 1.5 * bw); c.fill();
  c.rotate(-fa); c.translate(bw, 21);
}
// In the head's frame (gearHead): the hood, the air hose looping from the tank to the mask, the gas mask with two big round
// lenses (green eyes glowing behind them; cracked when dead) and the filter on the front.
function hazmatHead(c, z, fl) {
  const K = bnkCols(z.shirt, z.skin, z.pants), W = fl ? '#ffffff' : '';
  // the hose (from the tank's valve, behind the shoulder, round under the chin to the filter)
  c.lineCap = 'round';
  c.strokeStyle = W || HAZ.hose; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-14.6, 6.2); c.bezierCurveTo(-14, 17.5, 3, 18, 9.6, 9); c.stroke();
  c.lineCap = 'butt';
  bnkFillRR(c, -10.6, -12.6, 21.2, 22.4, 9, W || z.shirt);   // the hood
  if (!fl) {
    poly(c, [-10.5, -4, -8.5, -10, -5.5, -12.4, -6.6, -5, -6.4, 9.6, -9, 8], K.suitDk);
    c.strokeStyle = HAZ.rubber; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1.4, -6.2); c.lineTo(-9.6, -6.6); c.moveTo(-1, 5.4); c.lineTo(-9.2, 3.6); c.stroke();   // the mask's straps
  }
  // the mask: black rubber over the face
  c.fillStyle = W || HAZ.rubber; c.beginPath(); c.ellipse(4.6, 0.4, 7, 8.2, 0.05, 0, Math.PI * 2); c.fill();
  // the lenses: a grey rim, dark glass, the eyes glowing through, a glint
  c.fillStyle = W || HAZ.rim; c.beginPath(); c.moveTo(3.3, -2.6); c.arc(0.6, -2.6, 2.7, 0, Math.PI * 2); c.moveTo(9.9, -2.2); c.arc(6.5, -2.2, 3.4, 0, Math.PI * 2); c.fill();
  if (fl) { hazmatFilter(c, W); return; }
  c.fillStyle = HAZ.glass; c.beginPath(); c.moveTo(2.6, -2.6); c.arc(0.6, -2.6, 2, 0, Math.PI * 2); c.moveTo(9.1, -2.2); c.arc(6.5, -2.2, 2.6, 0, Math.PI * 2); c.fill();
  const ga = c.globalAlpha;
  if (!z.dead) {
    c.fillStyle = z.eye; c.globalAlpha = ga * 0.4; c.beginPath(); c.moveTo(2.3, -2.4); c.arc(0.8, -2.4, 1.5, 0, Math.PI * 2); c.moveTo(8.8, -2); c.arc(6.8, -2, 2, 0, Math.PI * 2); c.fill();
    c.globalAlpha = ga; c.beginPath(); c.moveTo(1.5, -2.4); c.arc(0.8, -2.4, 0.7, 0, Math.PI * 2); c.moveTo(7.8, -2); c.arc(6.8, -2, 1, 0, Math.PI * 2); c.fill();
  } else {   // cracked lenses
    c.strokeStyle = '#d8e8e4'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(4.8, -4.4); c.lineTo(6.4, -2.4); c.lineTo(5.8, -1); c.lineTo(7.6, 0.2); c.moveTo(6.4, -2.4); c.lineTo(8.4, -3.2); c.stroke();
  }
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(7, -4, 1.4, 0.8);   // a glint
  hazmatFilter(c, W);
}
// The round filter canister on the front of the mask (a ribbed can, its end facing forward).
function hazmatFilter(c, W) {
  c.fillStyle = W || HAZ.rim; c.fillRect(7.4, 2.4, 5.2, 6.6);
  c.fillStyle = W || HAZ.rubberLt; c.beginPath(); c.ellipse(12.6, 5.7, 1.3, 3.3, 0, 0, Math.PI * 2); c.fill();
  if (W) return;
  c.fillStyle = HAZ.rubber; c.beginPath(); c.rect(9, 2.4, 0.8, 6.6); c.rect(10.6, 2.4, 0.8, 6.6); c.fill();
}
// The near arm (gearHand): a baggy sleeve over drawZombie's arm (a rip at the elbow, green skin showing), taped at the wrist,
// and a black rubber glove.
function hazmatArm(c, z, bw, a, fl) {
  const K = bnkCols(z.shirt, z.skin, z.pants), W = fl ? '#ffffff' : '';
  c.translate(2 * bw, -21); c.rotate(a);
  bnkFillRR(c, -2.6, -4.3 * bw, 22.2, 8.6 * bw, 3.6, W || z.shirt);
  if (!fl) {
    poly(c, [8.4, -4.3 * bw, 12.6, -4.3 * bw, 11.4, -2, 9.6, -1.2], z.skin);   // a rip at the elbow
    c.strokeStyle = K.suitDk2; c.lineWidth = 0.7; c.beginPath(); c.moveTo(4, 2.5); c.quadraticCurveTo(6.5, 1, 8, 3.4); c.moveTo(13.5, 2.6); c.quadraticCurveTo(15.5, 1.2, 17, 3.2); c.stroke();
    c.fillStyle = K.suitDk; c.fillRect(-2.6, 2.4 * bw, 22, 1.8 * bw);   // the shaded underside
    c.fillStyle = HAZ.tape; c.fillRect(17.2, -4.3 * bw, 2.4, 8.6 * bw);   // tape round the wrist
  }
  c.fillStyle = W || HAZ.boot; c.beginPath(); bnkRR(c, 19, -3.6 * bw, 7, 7.2 * bw, 2.8);
  c.rect(25, -3 * bw, 2.8, 1.6 * bw); c.rect(25, -0.6 * bw, 3.2, 1.6 * bw); c.rect(25, 1.6 * bw, 2.6, 1.4 * bw);   // fat rubber fingers
  c.moveTo(22.6, -3.6 * bw); c.ellipse(21.4, -3.8 * bw, 1.6, 2.2, 0.6, 0, Math.PI * 2);   // the thumb
  c.fill();
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(20, -2.8 * bw, 5, 0.9); }
  c.rotate(-a); c.translate(-2 * bw, 21);
}

// ---- the Lab Mutant: a hulking bare-chested mutant with glowing green veins, torn hospital scrubs, a lab coat hanging off
// its far shoulder, and ONE HUGE ARM (the near one) with a blank hospital wristband ---------------------------------------
const MUT = { band: '#f4f4ee', label: '#cfd4dc', stain: '#8aa848', claw: '#e8e0c4', tooth: '#efe6cc', mouth: '#2a0f12', staple: '#9aa0a8' };
const MUT_COAT = [-0.2, -29.5, -0.95, -28.6, -1.16, -18, -1.26, -4, -1.38, 9, -1.16, 7.2, -0.96, 10.2, -0.74, 7.4, -0.52, 9.8, -0.3, 7.6, -0.1, 9, -0.05, -4, 0.04, -16, -0.04, -26];   // x (x tw), y
const MUT_COAT_DK = [-1.16, -18, -1.26, -4, -1.38, 9, -1.16, 7.2, -1.02, -4, -0.96, -18, -0.95, -28.6];   // its back edge, in shadow
const MUT_VEINS = [[0.75, -26, 0.95, -21, 0.7, -16.5], [0.95, -21, 1.15, -18], [-0.2, -24, 0.05, -19, -0.05, -13], [0.05, -19, 0.38, -15.5], [0.6, -11, 0.85, -6.5, 0.55, -3.5]];
// In the body's frame (gearBody): torn scrub trousers over bare shins, a bare hulking chest, glowing veins, the lab coat.
function mutantBody(c, z, tw, fl) {
  const K = bnkCols(z.shirt, z.skin, z.pants), W = fl ? '#ffffff' : '', bw = tw / 9, walk = z.dead ? 0 : Math.sin(z.walkT), bodyA = bnkLean(z), skin = W || z.skin;
  for (let i = 0; i < 2; i++) {   // the trouser legs ripped off over bare green shins
    const lx = (i ? 3 : -3) * bw, la = (i ? -walk : walk) * 0.45 - bodyA;
    c.translate(lx, -1); c.rotate(la);
    c.fillStyle = W || (i ? z.skin : K.skinDk); c.fillRect(-3.5 * bw + 0.4, 12.5, 7 * bw - 0.8, 8);
    poly(c, [-3.5 * bw - 0.6, 8, 3.5 * bw + 0.6, 8, 3.5 * bw + 0.4, 15.5, 2 * bw, 13, 0.5 * bw, 16.4, -1 * bw, 13.2, -2.4 * bw, 15.8, -3.5 * bw - 0.6, 13.4], W || (i ? z.pants : K.pantsDk));
    c.rotate(-la); c.translate(-lx, 1);
  }
  // the bare chest: hunched, the shoulders bulging forward
  poly(c, [-tw - 0.6, -23, -tw + 2, -28.6, tw * 0.3, -29.8, tw + 2.4, -27.6, tw + 3.2, -20, tw + 1.4, -11, tw + 0.6, -3, -tw, -3], skin);
  bnkFillRR(c, -tw - 0.5, -4.4, tw * 2 + 1.4, 5.6, 1.4, W || z.pants);   // the scrub trousers' waist
  if (!fl) {
    c.strokeStyle = K.skinDk; c.lineWidth = 1; c.beginPath();   // muscles: the chest and the belly
    c.moveTo(tw * 0.05, -21.5); c.quadraticCurveTo(tw * 0.6, -16.5, tw + 2.6, -19.5);
    c.moveTo(tw * 0.45, -14.5); c.lineTo(tw * 0.5, -5.5); c.moveTo(tw * 0.15, -11.5); c.lineTo(tw * 0.9, -11.8); c.moveTo(tw * 0.15, -8); c.lineTo(tw * 0.85, -8.2);
    c.stroke();
    c.fillStyle = K.skinDk; c.fillRect(-tw * 0.1, -3.4, tw * 1.2, 0.9);   // the drawstring
    c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(-tw - 0.6, -22, tw * 0.8, 18);
  }
  c.beginPath();   // glowing green veins
  for (const v of MUT_VEINS) { c.moveTo(v[0] * tw, v[1]); if (v.length > 4) c.quadraticCurveTo(v[2] * tw, v[3], v[4] * tw, v[5]); else c.lineTo(v[2] * tw, v[3]); }
  bnkVeins(c, bnkGlow(z), fl);
  // the torn lab coat hanging off the far shoulder, down the back, with a ragged hem and a goo stain
  c.fillStyle = W || z.shirt; c.beginPath(); c.moveTo(MUT_COAT[0] * tw, MUT_COAT[1]);
  for (let i = 2; i < MUT_COAT.length; i += 2) c.lineTo(MUT_COAT[i] * tw, MUT_COAT[i + 1]);
  c.closePath(); c.fill();
  if (fl) return;
  c.fillStyle = K.suitDk; c.beginPath(); c.moveTo(MUT_COAT_DK[0] * tw, MUT_COAT_DK[1]); for (let i = 2; i < MUT_COAT_DK.length; i += 2) c.lineTo(MUT_COAT_DK[i] * tw, MUT_COAT_DK[i + 1]); c.closePath();
  c.moveTo(-tw * 0.2, -29.5); c.lineTo(tw * 0.04, -25.5); c.lineTo(-tw * 0.06, -17); c.lineTo(-tw * 0.3, -22.5); c.closePath();   // the lapel, folded back
  c.moveTo(-tw * 0.95, -28.6); c.lineTo(-tw * 0.62, -31.4); c.lineTo(-tw * 0.42, -27.6); c.closePath(); c.fill();   // the collar, turned up
  c.strokeStyle = K.suitDk; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-tw * 0.62, -24); c.quadraticCurveTo(-tw * 0.8, -6, -tw * 0.66, 8); c.moveTo(-tw * 0.3, -10); c.lineTo(-tw * 0.36, 7); c.stroke();   // folds
  c.strokeRect(-tw * 1.0, -1, tw * 0.44, 4.4);   // a pocket
  c.fillStyle = '#3a5a9a'; c.fillRect(-tw * 0.92, -3.2, 0.9, 2.6);   // a pen in it
  c.globalAlpha *= 0.6; c.fillStyle = MUT.stain; c.beginPath(); c.ellipse(-tw * 0.75, -14, 2.4, 1.8, 0.4, 0, Math.PI * 2); c.ellipse(-tw * 0.45, 5, 1.6, 1.2, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha /= 0.6;
}
// In the head's frame (gearHead): bald, a big lumpy skull bulging out the back, staples, a heavy brow, glowing veins and tusks.
function mutantHead(c, z, fl) {
  const K = bnkCols(z.shirt, z.skin, z.pants), W = fl ? '#ffffff' : '', skin = W || z.skin;
  c.fillStyle = skin; c.beginPath(); c.rect(-7, -9, 9, 4); c.moveTo(3, -10.5); c.ellipse(-2.5, -9.5, 7, 5.6, -0.2, 0, Math.PI * 2); c.moveTo(-4.5, -3); c.ellipse(-8, -3.4, 4.2, 4.8, 0, 0, Math.PI * 2); c.fill();   // (covers drawZombie's hair)
  if (fl) return;
  c.fillStyle = K.skinDk; c.beginPath(); c.ellipse(3.6, -5.4, 6.2, 1.9, -0.06, 0, Math.PI * 2); c.fill();   // the heavy brow over the eyes
  c.strokeStyle = MUT.staple; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-8.5, -9); c.quadraticCurveTo(-4, -15.6, 1.5, -12.8);   // a scar with staples
  for (let i = 0; i < 4; i++) { const x = -7 + i * 2.4, y = -12 - Math.sin((i + 0.5) / 4 * Math.PI) * 1.6; c.moveTo(x - 0.4, y - 1.1); c.lineTo(x + 0.4, y + 1.1); }
  c.stroke();
  c.beginPath(); c.moveTo(-9, -2); c.quadraticCurveTo(-6.5, -6, -5.5, -10); c.moveTo(-7.2, -4.6); c.lineTo(-4.4, -4); bnkVeins(c, bnkGlow(z), fl);
  if (!z.dead) { const ga = c.globalAlpha; c.globalAlpha = ga * 0.22; circle(c, 5, -2, 4.6, z.eye); c.globalAlpha = ga; }   // the near eye glows brighter
  c.fillStyle = MUT.mouth; c.fillRect(0.5, 2.6, 9, 3.4);   // an underbite with two tusks
  c.fillStyle = MUT.tooth; c.beginPath(); c.moveTo(1.6, 6); c.lineTo(2.6, 1.6); c.lineTo(3.6, 6); c.moveTo(6.6, 6); c.lineTo(7.6, 2); c.lineTo(8.6, 6); c.fill();
}
// The near arm (gearHand): HUGE: a bulging shoulder, a big upper arm, a giant forearm with glowing veins, a fist with claws
// and a blank white hospital wristband (it only just fits).
function mutantArm(c, z, bw, a, fl) {
  const K = bnkCols(z.shirt, z.skin, z.pants), W = fl ? '#ffffff' : '', skin = W || z.skin;
  c.translate(2 * bw, -21); c.rotate(a);
  c.beginPath();
  c.ellipse(1.5, -0.4, 6.8, 6.4, 0, 0, Math.PI * 2);            // the shoulder
  c.moveTo(15, 0.4); c.ellipse(7.5, 0.4, 7.6, 5.2, 0.05, 0, Math.PI * 2);   // the upper arm
  c.moveTo(29, 1.2); c.ellipse(19.5, 1.2, 9.6, 6.9, 0.04, 0, Math.PI * 2);   // the giant forearm
  c.moveTo(33.6, 1.6); c.arc(28.4, 1.6, 5.2, 0, Math.PI * 2);   // the fist
  if (!fl) { c.strokeStyle = K.skinDk2; c.lineWidth = 1.8; c.stroke(); }   // a dark outline round it all, so the arm stands out against the body
  c.fillStyle = skin; c.fill();
  if (!fl) {
    c.fillStyle = K.skinDk; c.beginPath(); c.ellipse(19.5, 5, 8.6, 3, 0.04, 0, Math.PI); c.ellipse(7.5, 3.4, 6.6, 2, 0.05, 0, Math.PI); c.fill();   // the shaded underside
    c.lineWidth = 0.8; c.beginPath();
    c.moveTo(31.5, -2.6); c.lineTo(31.8, 0.4); c.moveTo(32.6, 1.4); c.lineTo(32.8, 4.4); c.stroke();   // the fingers' creases
    c.fillStyle = MUT.claw; c.beginPath();   // claws
    for (let i = 0; i < 3; i++) { const y = -1.8 + i * 3; c.moveTo(33.2, y - 0.8); c.lineTo(36, y + 0.2); c.lineTo(33.2, y + 0.9); }
    c.fill();
  }
  c.fillStyle = W || MUT.band; c.fillRect(24.4, -4.6, 2.6, 11.6);   // the wristband
  if (!fl) { c.fillStyle = MUT.label; c.fillRect(24.8, -1.2, 1.8, 3.6); }
  c.beginPath();   // glowing veins along the arm
  c.moveTo(3, -3.5); c.quadraticCurveTo(8, -2.5, 12, -4.4); c.moveTo(12, 1.5); c.quadraticCurveTo(17, -2, 22.5, -1.5); c.moveTo(17, -1); c.quadraticCurveTo(19, -4.5, 22.6, -4.8);
  c.moveTo(14, 3.6); c.quadraticCurveTo(18, 5.4, 23, 3.4);
  bnkVeins(c, bnkGlow(z, 3.4), fl);
  c.rotate(-a); c.translate(-2 * bw, 21);
}

// ---- SUBJECT ZERO: a giant mutant in a broken white-and-grey containment suit: a cracked helmet, straps and buckles, a
// stencilled 0, glowing green canisters on its back (they pulse), and a giant green arm with a broken restraint cuff -----------
const S0 = { plate: '#eef0f2', pad: '#dde2e7', plateDk: '#b6bcc2', plateDk2: '#868e96', strap: '#30343a', buckle: '#c8ccd2', stencil: '#3a4048', glass: '#16292e', glassLt: '#2c4a52',
  can: '#1b3324', liquid: '#7dff4a', cap: '#6a7076', capDk: '#4a5056', tube: '#4a6a42', boot: '#5a6168', bootDk: '#3c4248', goo: '#7aa82a', gooLt: '#9acd32', gooHi: '#e0ff9a', mouth: '#2a0f12', tooth: '#efe6cc', chain: '#9aa0a8' };
// In the body's frame (gearBody): knee plates and strapped boots, the canister pack on its back with tubes into its neck,
// the chest plate (cracked, a hole with green skin and a vein), the accordion waist, the 0, the harness straps and buckles.
function s0Body(c, z, tw, fl) {
  const K = bnkCols(z.shirt, z.skin, z.pants), W = fl ? '#ffffff' : '', bw = tw / 9, walk = z.dead ? 0 : Math.sin(z.walkT), bodyA = bnkLean(z), glow = bnkGlow(z, 4), ga = c.globalAlpha;
  for (let i = 0; i < 2; i++) {   // knee plates and heavy boots with a buckled strap
    const lx = (i ? 3 : -3) * bw, la = (i ? -walk : walk) * 0.45 - bodyA;
    c.translate(lx, -1); c.rotate(la);
    bnkFillRR(c, -3.5 * bw - 0.8, 5.6, 7 * bw + 1.6, 6.4, 2.2, W || (i ? S0.plate : S0.plateDk));
    bnkFillRR(c, -3.5 * bw - 0.9, 14, 7 * bw + 1.8, 7.5, 1.6, W || (i ? S0.boot : S0.bootDk));
    bnkFillRR(c, -3.5 * bw - 0.9, 18.6, 7 * bw + 6.4, 6, 2.4, W || (i ? S0.boot : S0.bootDk));
    if (!fl) {
      c.fillStyle = S0.strap; c.fillRect(-3.5 * bw - 0.9, 15.6, 7 * bw + 1.8, 1.8); c.fillRect(-3.5 * bw - 0.9, 23.4, 7 * bw + 6.4, 1.2);
      if (i) { c.fillStyle = S0.buckle; c.fillRect(1.4 * bw, 15.2, 2.2, 2.6); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(-3.5 * bw, 7, 7 * bw, 1); }
    }
    c.rotate(-la); c.translate(-lx, 1);
  }
  // the canister pack on its back: a dark frame, two glass tubes of glowing green stuff, tubes running into its neck
  bnkFillRR(c, -tw - 11.5, -31, 10.5, 25, 2.4, W || S0.strap);
  for (let i = 0; i < 2; i++) {
    const x = -tw - 10.4 + i * 4.6, y = -29 + i * 1.5, h = 17;
    bnkFillRR(c, x, y, 4.2, h, 1.8, W || S0.can);
    if (!fl) {
      c.fillStyle = S0.liquid; c.globalAlpha = ga * (0.45 + 0.55 * glow * (0.85 + 0.15 * Math.sin(G.t * 6 + i * 2))); bnkFillRR(c, x + 0.7, y + 3.5 - i, 2.8, h - 4.5 + i, 1.2, S0.liquid);
      c.globalAlpha = ga * 0.25 * glow; bnkFillRR(c, x - 1.4, y - 1, 7, h + 2, 3, S0.liquid);
      c.globalAlpha = ga * 0.8; c.fillStyle = '#e8ffd0'; c.beginPath();   // bubbles rising
      for (let b = 0; b < 2; b++) { const u = (G.t * 0.7 + b * 0.5 + i * 0.3) % 1, by = y + h - 2 - u * (h - 6); c.moveTo(x + 2.1 + 0.5, by); c.arc(x + 2.1 + Math.sin(u * 9 + b) * 0.6, by, 0.5, 0, Math.PI * 2); }
      c.fill(); c.globalAlpha = ga;
    }
    c.fillStyle = W || S0.cap; c.fillRect(x - 0.5, y - 1.2, 5.2, 2.4); c.fillRect(x - 0.5, y + h - 1.2, 5.2, 2.4);
  }
  c.lineCap = 'round';
  c.strokeStyle = W || S0.tube; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-tw - 8.3, -30); c.quadraticCurveTo(-tw - 6, -37, -2, -30.5); c.moveTo(-tw - 3.7, -28.5); c.quadraticCurveTo(-tw, -34, 1, -28.5); c.stroke();
  if (!fl) { c.strokeStyle = '#c8ff8a'; c.lineWidth = 0.7; c.globalAlpha = ga * glow; c.stroke(); c.globalAlpha = ga; }
  c.lineCap = 'butt';
  // the chest plate (white) over the grey suit, its side in shadow
  poly(c, [-tw + 0.4, -27.4, tw + 1.6, -27.4, tw + 2.3, -16, tw + 0.9, -8.6, -tw + 0.4, -8.6], W || S0.plate);
  if (!fl) {
    poly(c, [-tw + 0.4, -27.4, -tw * 0.45, -27.4, -tw * 0.5, -8.6, -tw + 0.4, -8.6], S0.plateDk);
    c.strokeStyle = S0.plateDk2; c.lineWidth = 0.8; c.beginPath();
    for (let y = -6.4; y < 0; y += 2.2) { c.moveTo(-tw, y); c.lineTo(tw, y); }   // the accordion waist
    c.moveTo(tw * 0.62, -27.2); c.lineTo(tw * 0.5, -23.5); c.lineTo(tw * 0.75, -21); c.lineTo(tw * 0.6, -17.5);   // cracks
    c.moveTo(-tw * 0.35, -12); c.lineTo(-tw * 0.15, -14.5); c.lineTo(tw * 0.05, -13.2);
    c.stroke();
    // a hole broken in the plate: green skin and a glowing vein
    poly(c, [tw * 0.3, -14.6, tw * 0.62, -16.2, tw * 0.95, -14, tw + 0.8, -11, tw * 0.7, -9.4, tw * 0.4, -10.6], z.skin);
    c.strokeStyle = S0.plateDk2; c.lineWidth = 0.7; c.beginPath(); c.moveTo(tw * 0.3, -14.6); c.lineTo(tw * 0.62, -16.2); c.lineTo(tw * 0.95, -14); c.lineTo(tw + 0.8, -11); c.stroke();
    c.beginPath(); c.moveTo(tw * 0.42, -11.6); c.quadraticCurveTo(tw * 0.62, -14.6, tw * 0.9, -12.8); bnkVeins(c, glow, false);
    // the stencilled 0 (a stencil's gaps at the top and bottom)
    c.strokeStyle = S0.stencil; c.lineWidth = 1.5; c.beginPath();
    const ox = -tw * 0.4, oy = -21.4;   // (on the left of the chest: the near arm hangs in front of the right)
    c.lineWidth = 2; c.ellipse(ox, oy, 2.5, 3.8, 0, -Math.PI / 2 + 0.24, Math.PI / 2 - 0.24); c.moveTo(ox + 2.5 * Math.cos(Math.PI / 2 + 0.24), oy + 3.8 * Math.sin(Math.PI / 2 + 0.24));
    c.ellipse(ox, oy, 2.5, 3.8, 0, Math.PI / 2 + 0.24, Math.PI * 1.5 - 0.24); c.stroke();
  }
  // the harness: a strap over the far shoulder down to the hip, one round the chest, buckles; the helmet's neck ring
  c.strokeStyle = W || S0.strap; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-tw * 0.95, -25.5); c.lineTo(-tw * 0.12, -8.6); c.moveTo(-tw - 1, -15.4); c.lineTo(tw + 2.2, -15.4); c.stroke();
  const kx = -tw * 0.95 + (9.9 / 16.9) * tw * 0.83;   // a buckle where the straps cross, and one on the chest strap
  c.fillStyle = W || S0.buckle; c.fillRect(kx - 1.9, -17.3, 3.8, 3.8); c.fillRect(tw * 0.15 - 1.5, -17, 3, 3.2);
  if (!fl) { c.fillStyle = S0.strap; c.fillRect(kx - 0.8, -16.3, 1.6, 1.8); c.fillRect(tw * 0.15 - 0.6, -16.2, 1.2, 1.6); }
  bnkFillRR(c, -5.6, -30.4, 13.6, 4.2, 1.8, W || S0.plateDk2);
}
// In the head's frame (gearHead): a round containment helmet, cracked, its visor broken off over the jaw (the snarl shows),
// green eyes glowing through the dark glass, a vent and a little light on the side.
function s0Head(c, z, fl) {
  const W = fl ? '#ffffff' : '', ga = c.globalAlpha;
  bnkFillRR(c, -11.6, -15, 23.6, 23.4, 9.6, W || S0.plate);   // the helmet
  if (!fl) {
    poly(c, [-11.4, -4, -9, -12, -5.5, -14.8, -7, -4, -6.6, 8.2, -9.5, 6.5], S0.plateDk);
    c.fillStyle = S0.plateDk2; c.fillRect(-11, 5.6, 12, 2.2);   // the rim
    c.strokeStyle = S0.strap; c.lineWidth = 0.9; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(-4.4 + i * 1.6, -3); c.lineTo(-4.4 + i * 1.6, 2.6); } c.stroke();   // a vent
    c.strokeStyle = S0.plateDk2; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-6, -14); c.lineTo(-3.4, -10.6); c.lineTo(-4.6, -8); c.stroke();   // a crack in the shell
    circle(c, -1.5, -12.4, 1.2, z.dead ? '#3a4a3a' : '#9aff4a');   // a light on top
  }
  poly(c, [0.6, -9.6, 9.6, -10, 12.4, -6.4, 12.3, 1.6, 0.4, 2.2], W || S0.glass);   // the visor
  if (!fl) {
    if (!z.dead) {   // the eyes glowing through the glass
      c.fillStyle = z.eye; c.globalAlpha = ga * 0.45; c.beginPath(); c.moveTo(10.4, -3.6); c.arc(7.2, -3.6, 3.2, 0, Math.PI * 2); c.moveTo(5.2, -4); c.arc(2.6, -4, 2.6, 0, Math.PI * 2); c.fill();
      c.globalAlpha = ga; c.beginPath(); c.moveTo(8.8, -3.6); c.arc(7.2, -3.6, 1.6, 0, Math.PI * 2); c.moveTo(3.9, -4); c.arc(2.6, -4, 1.3, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = S0.glassLt; c.beginPath(); c.moveTo(2, -9); c.lineTo(5, -9.2); c.lineTo(1.6, -5); c.lineTo(1, -6.8); c.closePath(); c.fill();
    c.strokeStyle = '#e4f0f0'; c.lineWidth = 0.55; c.beginPath();   // cracks from a hit
    c.moveTo(9.6, -7.6); c.lineTo(11.8, -9); c.moveTo(9.6, -7.6); c.lineTo(7.4, -9.6); c.moveTo(9.6, -7.6); c.lineTo(12.2, -5.4); c.moveTo(9.6, -7.6); c.lineTo(8, -5.4); c.lineTo(5.6, -5.8);
    c.moveTo(9.6, -7.6); c.lineTo(10.6, -2); c.stroke();
  }
  // the visor broken off over the jaw: a jagged edge, and the snarl underneath
  poly(c, [0.6, 2.2, 3, 0.6, 4.6, 2, 7, -0.2, 8.6, 1.4, 12.3, 1, 11.6, 6.6, 7, 8.6, 1, 8.2], W || z.skin);
  if (fl) return;
  c.fillStyle = S0.mouth; c.beginPath(); c.moveTo(2.4, 3.6); c.lineTo(11, 3.2); c.lineTo(10.2, 6.6); c.lineTo(3, 6.4); c.closePath(); c.fill();
  c.fillStyle = S0.tooth; c.beginPath();
  for (let i = 0; i < 4; i++) { const x = 3.2 + i * 1.9; c.moveTo(x, 3.5); c.lineTo(x + 0.8, 5.2); c.lineTo(x + 1.6, 3.4); c.moveTo(x + 0.4, 6.5); c.lineTo(x + 1.2, 5.1); c.lineTo(x + 2, 6.5); }
  c.fill();
}
// The near arm (gearHand): a white shoulder plate, the suit's sleeve torn off at the elbow, a giant green forearm with glowing
// veins, a fist, a broken restraint cuff with two chain links hanging down; in the throw (pose 1) a blob of goo in its fist.
function s0Arm(c, z, bw, a, fl) {
  const K = bnkCols(z.shirt, z.skin, z.pants), W = fl ? '#ffffff' : '', skin = W || z.skin;
  c.translate(2 * bw, -21); c.rotate(a);
  c.fillStyle = skin; c.beginPath(); c.moveTo(27.5, 0.8); c.ellipse(19, 0.8, 8.5, 5.8, 0.03, 0, Math.PI * 2); c.moveTo(31.6, 1.2); c.arc(27, 1.2, 4.6, 0, Math.PI * 2); c.fill();   // forearm and fist
  if (!fl) { c.fillStyle = K.skinDk; c.beginPath(); c.ellipse(19, 3.8, 7.6, 2.6, 0.03, 0, Math.PI); c.fill(); }
  bnkFillRR(c, -2.4, -4.8 * bw, 14.6, 9.6 * bw, 3.6, W || z.shirt);   // the sleeve
  poly(c, [11.8, -4.8 * bw, 14.4, -3.6, 12.6, -1.4, 14.8, 1, 12.8, 3.4, 12.2, 4.8 * bw], W || z.shirt);   // torn off at the elbow
  if (!fl) { c.fillStyle = K.suitDk; c.fillRect(-2.4, 2.6 * bw, 14, 2.2 * bw); }
  c.fillStyle = W || S0.strap; c.fillRect(21.4, -4.8, 3.6, 11.4);   // the restraint cuff
  if (!fl) {
    c.fillStyle = S0.buckle; c.fillRect(22.2, -4.6, 2, 1.4);
    // two chain links of the broken chain hanging straight down (turned back by the arm's angle)
    const ca = Math.cos(-a), sa = Math.sin(-a), cx = 23.2, cy = 6.4, sw = Math.sin(G.t * 3 + z.phase) * 0.2;
    c.strokeStyle = S0.chain; c.lineWidth = 0.9; c.beginPath();
    for (let i = 0; i < 2; i++) { const d = 1.6 + i * 3, ox = cx + (-sa * d) + sw * d * ca, oy = cy + ca * d + sw * d * sa; c.moveTo(ox + 1, oy); c.ellipse(ox, oy, 1, 1.7, -a + sw, 0, Math.PI * 2); }
    c.stroke();
    c.beginPath(); c.moveTo(4, -3.6 * bw); c.lineTo(4, 3.6 * bw); c.stroke();   // a seam
    c.beginPath(); c.moveTo(14.5, -1.5); c.quadraticCurveTo(17.5, -4.5, 21, -2.6); c.moveTo(15.5, 2.2); c.quadraticCurveTo(18, 0.4, 21, 1.6); bnkVeins(c, bnkGlow(z, 4), false);
  }
  c.beginPath(); c.ellipse(1.2, -2.4, 6, 5.4, -0.2, Math.PI * 0.85, Math.PI * 2.15); c.closePath();   // the shoulder plate
  if (!fl) { c.strokeStyle = S0.plateDk2; c.lineWidth = 1.4; c.stroke(); }
  c.fillStyle = W || S0.pad; c.fill();
  if (!fl) { c.lineWidth = 0.8; c.beginPath(); c.ellipse(1.2, -2.4, 4.3, 3.7, -0.2, Math.PI * 1.05, Math.PI * 1.9); c.stroke(); c.fillStyle = S0.stencil; c.fillRect(-1.4, -6.6, 3.8, 1.1); }
  if (z.pose === 1 && !z.dead) {   // the goo it's about to throw, oozing out of its fist
    const wob = 1 + Math.sin(G.t * 12 + z.phase) * 0.06;
    circle(c, 30, 0.6, 5.2 * wob, W || S0.goo);
    if (!fl) {
      circle(c, 29.4, 0, 4 * wob, S0.gooLt); circle(c, 28.4, -1.6, 1.3, S0.gooHi);
      c.fillStyle = S0.goo; c.beginPath(); c.ellipse(26.2, 4.6, 1.2, 2.2, 0.3, 0, Math.PI * 2); c.ellipse(32.6, 4.2, 1, 1.8, -0.3, 0, Math.PI * 2); c.fill();
    }
  }
  c.rotate(-a); c.translate(-2 * bw, 21);
}

// ---- v0.32 CRYSTAL CAVERNS: the Glowshroom Zombie and the Cave Troll (stats in ZTYPES in js/zombies.js) -------------------------
// Drawn on top of drawZombie's plain zombie through gearBody / gearHead / gearArm / gearHand (frames as described there).

// ---- the Glowshroom Zombie: glowing mushrooms growing all over it: a big cap out of the top of its head, little ones on its back,
// shoulder, belly, head and arm, glowing spots on its mossy rags, and glowing spores drifting up off it. The glow is light colours
// (and a see-through halo round the big cap: no blur, no gradients), so it reads in the dark of the cave; it fades when it dies.
// Speed: all the little mushrooms are drawn last (shrmArm), each layer one path built across the body's, head's and arm's frames.
const SHRM = { cap: '#8af5dc', capLt: '#dcfff4', capDk: '#3aa88e', gill: '#2a7a68', stem: '#e2eedc', halo: '#5affd0', spot: '#f4fffa', moss: '#56702f', mossLt: '#7e9a4a', spore: '#c4fff0' };
// The little mushrooms as [x, y, size, angle (0 = growing straight up)]: in the body's frame, in the head's frame, along the near arm.
const SHRM_BODY = [-6.8, -24.6, 3, -0.7, -9.4, -16.5, 3.4, -1.3, -9.2, -6.5, 2.4, -1.65, 8.6, -11, 2.2, 1.25];
const SHRM_HEAD = [-7.6, -1.5, 2.2, -1.35];
const SHRM_ARM = [12, -2.6, 2.3, -0.1];
const SHRM_SPOTS = [3, -21, 1, -3, -12, 0.8, 6, -5, 0.9, -7.5, -21.5, 0.8, 1, -16, 0.7];   // glowing spots on its body: x (x tw / 9), y, size
const SHRM_HEAD_SPOTS = [-7, -3, 1.5, -1.5, -6, 1.9, 4.5, -4.2, 1.3, 8.6, -1.6, 1, 1.5, -2, 0.9];   // the big cap's spots: along its rim, up, size
const shrmGlow = z => (z.dead ? Math.max(0, 1 - z.deadT * 1.4) : 0.78 + 0.22 * Math.sin(G.t * 2.6 + z.phase));
// One layer of a list of little mushrooms as subpaths in the current frame: 0 = stems, 1 = caps (domes), 2 = spots (tiny: squares).
function shrmAdd(c, M, layer) {
  for (let i = 0; i < M.length; i += 4) {
    const x = M[i], y = M[i + 1], r = M[i + 2], a = M[i + 3], dx = Math.sin(a), dy = -Math.cos(a), l = r * 1.05, cx = x + dx * l, cy = y + dy * l;
    if (layer === 0) { const w = r * 0.3; c.moveTo(x + dy * w, y - dx * w); c.lineTo(cx + dy * w * 0.8, cy - dx * w * 0.8); c.lineTo(cx - dy * w * 0.8, cy + dx * w * 0.8); c.lineTo(x - dy * w, y + dx * w); c.closePath(); }
    else if (layer === 1) { c.moveTo(cx + dy * r, cy - dx * r); c.ellipse(cx, cy, r, r * 0.78, a, Math.PI, Math.PI * 2); c.closePath(); }
    else for (let j = 0; j < 2; j++) { const ox = j ? 0.34 * r : -0.38 * r, oy = j ? -0.48 * r : -0.36 * r, q = r * (j ? 0.15 : 0.19); c.rect(cx - ox * dy - oy * dx - q, cy + ox * dx - oy * dy - q, q * 2, q * 2); }
  }
}
// In the body's frame (gearBody): moss on its rags and glowing spots (its mushrooms come later: shrmArm).
function shrmBody(c, z, tw, fl) {
  if (fl) return;
  const glow = shrmGlow(z), ga = c.globalAlpha, k = tw / 9;
  c.fillStyle = SHRM.moss; c.beginPath();   // moss growing over its rags
  c.ellipse(-tw * 0.55, -19, 4, 5.5, 0.3, 0, Math.PI * 2); c.moveTo(tw * 0.7 + 3.5, -4); c.ellipse(tw * 0.7, -4, 3.5, 3, 0, 0, Math.PI * 2); c.moveTo(-tw * 0.2 + 2.6, -8); c.ellipse(-tw * 0.2, -8, 2.6, 2, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = SHRM.mossLt; c.beginPath(); c.ellipse(-tw * 0.5, -20.5, 2.2, 2.8, 0.3, 0, Math.PI * 2); c.moveTo(tw * 0.75 + 1.6, -5); c.ellipse(tw * 0.75, -5, 1.6, 1.3, 0, 0, Math.PI * 2); c.fill();
  c.globalAlpha = ga * (0.45 + 0.55 * glow); c.fillStyle = SHRM.capLt; c.beginPath();   // glowing freckles
  for (let i = 0; i < SHRM_SPOTS.length; i += 3) { const x = SHRM_SPOTS[i] * k, y = SHRM_SPOTS[i + 1], r = SHRM_SPOTS[i + 2] * 1.3; c.moveTo(x - r, y); c.lineTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.closePath(); }   // (little diamonds)
  c.fill(); c.globalAlpha = ga;
}
// In the head's frame (gearHead): a BIG mushroom cap growing out of the top of its head, tilted back, with a soft glow round it,
// gills under it and big spots on it.
function shrmHead(c, z, fl) {
  const glow = shrmGlow(z), ga = c.globalAlpha, sw = z.dead ? 0 : Math.sin(G.t * 2.2 + z.phase) * 0.05, a = -0.22 + sw, ca = Math.cos(a), sa = Math.sin(a);
  const cx = -1.5 + sa * 4, cy = -9 - ca * 4;   // the middle of the big cap's rim
  if (!fl && glow > 0) { c.globalAlpha = ga * 0.17 * glow; c.fillStyle = SHRM.halo; c.beginPath(); c.ellipse(cx + sa * 3, cy - ca * 3, 15, 10.5, a, 0, Math.PI * 2); c.fill(); c.globalAlpha = ga; }
  c.fillStyle = fl ? '#ffffff' : SHRM.stem; c.beginPath(); c.moveTo(-5, -6.5); c.lineTo(cx - ca * 2.8, cy - sa * 2.8); c.lineTo(cx + ca * 2.8, cy + sa * 2.8); c.lineTo(3, -7); c.closePath(); c.fill();   // its thick stem, flaring into its head
  c.fillStyle = fl ? '#ffffff' : SHRM.cap; c.beginPath(); c.moveTo(cx - 11.5 * ca, cy - 11.5 * sa); c.ellipse(cx, cy, 11.5, 8, a, Math.PI, Math.PI * 2);
  c.quadraticCurveTo(cx + 12.5 * ca - 1.5 * sa, cy + 12.5 * sa + 1.5 * ca, cx + 9 * ca, cy + 9 * sa); c.closePath(); c.fill();   // (the rim curls under at the front)
  if (fl) return;
  c.fillStyle = SHRM.gill; c.beginPath(); c.moveTo(cx + 11 * ca, cy + 11 * sa); c.ellipse(cx, cy, 11, 2.4, a, 0, Math.PI); c.fill();   // the gills underneath...
  c.strokeStyle = SHRM.capDk; c.lineWidth = 0.6; c.beginPath();
  for (let i = -3; i <= 3; i++) { const u = i * 3; c.moveTo(cx + u * 0.4 * ca, cy + u * 0.4 * sa); c.lineTo(cx + u * ca - 1.9 * sa, cy + u * sa + 1.9 * ca); }
  c.stroke();
  c.fillStyle = SHRM.spot; c.beginPath();   // a shine on top, and big glowing spots
  c.ellipse(cx - 2.5 * ca + 5.6 * sa, cy - 2.5 * sa - 5.6 * ca, 5, 1.6, a - 0.1, 0, Math.PI * 2);
  for (let i = 0; i < SHRM_HEAD_SPOTS.length; i += 3) { const u = SHRM_HEAD_SPOTS[i], v = SHRM_HEAD_SPOTS[i + 1], r = SHRM_HEAD_SPOTS[i + 2], px = cx + u * ca - v * sa, py = cy + u * sa + v * ca; c.moveTo(px + r, py); c.arc(px, py, r, 0, Math.PI * 2); }
  c.fill();
}
// The near arm (gearHand), drawn last: ALL the little mushrooms (on its back, shoulder and belly, on its head, along this arm),
// each layer one path through the three frames, and a few glowing spores drifting up off the zombie.
function shrmArm(c, z, bw, a, fl) {
  const hr = 0.14 + Math.sin(G.t * 3 + z.phase) * 0.08;   // (drawZombie's head turn)
  for (let layer = 0; layer < (fl ? 2 : 3); layer++) {
    c.fillStyle = fl ? '#ffffff' : layer === 0 ? SHRM.stem : layer === 1 ? SHRM.cap : SHRM.spot;
    c.beginPath();
    shrmAdd(c, SHRM_BODY, layer);
    c.translate(3, -34); c.rotate(hr); shrmAdd(c, SHRM_HEAD, layer); c.rotate(-hr); c.translate(-3, 34);
    c.translate(2 * bw, -21); c.rotate(a); shrmAdd(c, SHRM_ARM, layer); c.rotate(-a); c.translate(-2 * bw, 21);
    c.fill();
  }
  if (z.dead || fl) return;
  const ga = c.globalAlpha; c.globalAlpha = ga * 0.8; c.fillStyle = SHRM.spore; c.beginPath();
  for (let i = 0; i < 4; i++) {
    const u = (G.t * 0.45 + i * 0.25 + z.phase * 0.13) % 1, r = 1.7 * (u < 0.15 ? u / 0.15 : 1 - u * 0.7);
    c.rect(-9 + i * 5.5 + Math.sin(u * 7 + i * 2 + z.phase) * 3.5, -26 - u * 34 - (i & 1) * 4, r, r);
  }
  c.fill(); c.globalAlpha = ga;
}

// ---- the Cave Troll: a huge hunched grey-green troll: thick bare arms and legs with big flat feet, a pot belly, a hump on its back
// covered in moss with little crystals growing out of it, a rag over one shoulder and a loincloth on a rope belt, a small lumpy
// head (a big drooping nose, tusks, little glowing eyes under a heavy brow) and a STALACTITE for a club: held up in its fist,
// wound back over its head and SMASHED down when it attacks (cvtSwing). Speed: colours made once per look, no gradients.
const CVT = { moss: '#56862f', mossLt: '#78a840', rope: '#8a7a50', ropeDk: '#5a4e30', tusk: '#efe6cc', nail: '#d8d0b0', mouth: '#2a0f12', nose: '#a09676', noseDk: '#5e5440',
  rock: '#a89c8a', rockLt: '#d2c9b6', rockDk: '#6e6456', gem: ['#7af0ff', '#d49aff', '#9affd0'], gemHalo: '#9af6ff' };
const CVT_COLS = {};
const cvtCols = (skin, rag, cloth) => CVT_COLS[skin + rag + cloth] || (CVT_COLS[skin + rag + cloth] = {
  skinDk: shade(skin, -0.25), skinDk2: shade(skin, -0.45), skinLt: shade(skin, 0.16), ragDk: shade(rag, -0.32), clothDk: shade(cloth, -0.35) });
const CVT_GEMS = [-10.5, -35.5, 3.6, -0.5, -15.2, -29, 2.8, -1.05, -5.5, -37.5, 2.4, 0.05];   // crystals on its hump: x, y, size, angle (0 = up)
const cvtLean = z => 0.08 + Math.sin(G.t * 2 + z.phase) * 0.03;   // (drawZombie's body lean)
const cvtAtk = z => (z.atkAnim > 0 && !z.dead ? Math.sin((1 - z.atkAnim / 0.35) * Math.PI) : 0);   // (drawZombie's atk)
// The near arm's angle (gearArm): the club held up; when it attacks, wound right back over its head, then SMASHED down.
function cvtSwing(z) {
  if (z.dead) return 0.55;
  const rest = 0.4 + Math.sin(z.walkT) * 0.07;
  if (!(z.atkAnim > 0)) return rest;
  const u = 1 - z.atkAnim / 0.35;
  if (u < 0.4) return lerp(rest, -2.1, Math.sin(u / 0.4 * Math.PI / 2));   // wind up
  if (u < 0.58) return lerp(-2.1, 1.05, (u - 0.4) / 0.18);                  // SMASH
  return lerp(1.05, rest, (u - 0.58) / 0.42);
}
// A crystal shard (x, y = its root, s = size, a = angle), as a subpath (gem colour) and its shine (white) in a second list.
function cvtShard(c, x, y, s, a) {
  const dx = Math.sin(a), dy = -Math.cos(a), px = -dy, py = dx;
  c.moveTo(x + px * s * 0.42, y + py * s * 0.42); c.lineTo(x + px * s * 0.36 + dx * s * 1.2, y + py * s * 0.36 + dy * s * 1.2); c.lineTo(x + dx * s * 1.8, y + dy * s * 1.8);
  c.lineTo(x - px * s * 0.36 + dx * s * 1.2, y - py * s * 0.36 + dy * s * 1.2); c.lineTo(x - px * s * 0.42, y - py * s * 0.42); c.closePath();
}
// In the body's frame (gearBody): the legs, the far arm, the hunched body, moss and crystals, the rag and the loincloth.
// (A path's points are fixed as they're added, so one colour's shapes in different frames, like both legs, are one fill.)
function cvtLeg(c, i, z, bw, f) {   // into leg i's frame (f = 1) or back out of it (f = -1)
  const la = (i ? -1 : 1) * (z.dead ? 0 : Math.sin(z.walkT)) * 0.45 - cvtLean(z), lx = (i ? 3 : -3) * bw;
  if (f > 0) { c.translate(lx, -1); c.rotate(la); } else { c.rotate(-la); c.translate(-lx, 1); }
}
const CVT_LEG = [-6.4, 1, -4.6, -2.2, 4.6, -2.2, 6.4, 1, 6.2, 11, 5.6, 19, 4, 21.6, -3.8, 21.6, -5.6, 19, -6.2, 11];   // a thick leg, hip to ankle (one polygon)
const CVT_FOOT = [-6.4, 22, -4.8, 19.4, 7, 19.4, 10.4, 20.6, 13.4, 22.6, 13.4, 25.4, -5.2, 25.4];   // a big flat foot
function cvtPoly(c, P) { c.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]); c.closePath(); }
function cvtLegPath(c) { cvtPoly(c, CVT_LEG); }
function cvtFootPath(c) { cvtPoly(c, CVT_FOOT); c.moveTo(11.2, 23.2); c.arc(9.4, 23.2, 1.8, Math.PI, 0); c.moveTo(13.8, 23.8); c.arc(12.2, 23.8, 1.6, Math.PI, 0); }   // (and its big toes)
function cvtBody(c, z, tw, fl) {
  const K = cvtCols(z.skin, z.shirt, z.pants), W = fl ? '#ffffff' : '', bw = tw / 9, skin = W || z.skin, skinDk = W || K.skinDk;
  // thick bare legs and big flat feet with big toes: the far foot, then the far leg with the near foot, then the near leg
  c.fillStyle = W || K.skinDk2; c.beginPath(); cvtLeg(c, 0, z, bw, 1); cvtFootPath(c); cvtLeg(c, 0, z, bw, -1); c.fill();
  c.fillStyle = skinDk; c.beginPath(); cvtLeg(c, 0, z, bw, 1); cvtLegPath(c); cvtLeg(c, 0, z, bw, -1); cvtLeg(c, 1, z, bw, 1); cvtFootPath(c); cvtLeg(c, 1, z, bw, -1); c.fill();
  c.fillStyle = skin; c.beginPath(); cvtLeg(c, 1, z, bw, 1); cvtLegPath(c); cvtLeg(c, 1, z, bw, -1); c.fill();
  // the far arm: a huge bare arm reaching forward (over drawZombie's thin one)
  const fa = -0.04 + Math.sin(z.walkT + 1) * 0.08 - cvtAtk(z) * 0.9;
  c.translate(-bw, -21); c.rotate(fa);
  c.fillStyle = skinDk; c.beginPath(); c.ellipse(1.5, 0, 6.6, 6.2, 0, 0, Math.PI * 2); c.moveTo(16, 0.4); c.ellipse(8.5, 0.4, 7.6, 5.4, 0.04, 0, Math.PI * 2);
  c.moveTo(28.5, 1); c.ellipse(19.5, 1, 9, 6, 0.04, 0, Math.PI * 2); c.moveTo(32.2, 1.4); c.arc(27.4, 1.4, 4.8, 0, Math.PI * 2); c.fill();
  c.rotate(-fa); c.translate(bw, 21);
  // the body: hunched, a big hump on its back, a barrel chest and a pot belly
  c.fillStyle = skin; c.beginPath(); c.moveTo(-tw - 1.2, 2); c.lineTo(-tw - 2.4, -13); c.quadraticCurveTo(-tw - 4.5, -29, -tw + 3.5, -33.5);
  c.quadraticCurveTo(-1.5, -37, tw * 0.5, -31); c.quadraticCurveTo(tw + 3.5, -29, tw + 3.4, -20); c.quadraticCurveTo(tw + 9.5, -9, tw + 1.5, 2); c.closePath(); c.fill();
  if (!fl) {
    c.fillStyle = K.skinDk; c.beginPath(); c.moveTo(-tw - 1.2, 2); c.lineTo(-tw - 2.4, -13); c.quadraticCurveTo(-tw - 4.5, -29, -tw + 3.5, -33.5); c.quadraticCurveTo(-tw - 0.5, -22, -tw + 3.5, 2); c.closePath(); c.fill();   // shadow down its back
    c.fillStyle = K.skinLt; c.beginPath(); c.ellipse(tw - 0.5, -9.5, 7.2, 8.6, -0.15, 0, Math.PI * 2); c.fill();   // the pot belly
    c.fillStyle = K.skinDk2; c.beginPath();   // the chest's crease, the belly button and warts
    c.moveTo(tw * 0.1, -22.4); c.quadraticCurveTo(tw * 0.6, -17.9, tw + 3, -19.9); c.lineTo(tw + 3, -19.1); c.quadraticCurveTo(tw * 0.6, -17.1, tw * 0.1, -21.6); c.closePath();
    c.rect(tw + 1.5, -8.2, 1.2, 0.8); c.moveTo(-tw * 0.3 + 1.1, -14); c.arc(-tw * 0.3, -14, 1.1, 0, Math.PI * 2); c.moveTo(tw * 0.35 + 0.8, -25); c.arc(tw * 0.35, -25, 0.8, 0, Math.PI * 2); c.fill();
    // moss over its hump and shoulders, a couple of clumps hanging off it
    const sw = Math.sin(G.t * 2 + z.phase) * 0.6;
    c.fillStyle = CVT.moss; c.beginPath();
    for (let i = 0; i < CVT_MOSS.length; i += 4) { const x = CVT_MOSS[i], y = CVT_MOSS[i + 1], r = CVT_MOSS[i + 2]; c.moveTo(x + r * 1.4, y); c.ellipse(x, y, r * 1.4, r * 0.75, CVT_MOSS[i + 3], 0, Math.PI * 2); }
    c.moveTo(-tw - 2.4, -22); c.ellipse(-tw - 3 + sw, -19.5, 0.9, 3.4, sw * 0.2, 0, Math.PI * 2); c.moveTo(-tw - 0.2, -18); c.ellipse(-tw - 0.8 + sw, -15.6, 0.8, 2.8, sw * 0.2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = CVT.mossLt; c.beginPath();
    for (let i = 0; i < CVT_MOSS.length; i += 8) { const x = CVT_MOSS[i], y = CVT_MOSS[i + 1], r = CVT_MOSS[i + 2]; c.moveTo(x + r * 0.5, y - r * 0.3); c.ellipse(x - r * 0.1, y - r * 0.3, r * 0.6, r * 0.3, CVT_MOSS[i + 3], 0, Math.PI * 2); }
    c.fill();
    // little crystals growing out of its hump (a soft glow round them, then the shards and their shine)
    const ga = c.globalAlpha;
    c.globalAlpha = ga * (0.22 + 0.08 * Math.sin(G.t * 3 + z.phase)); c.fillStyle = CVT.gemHalo; c.beginPath();
    for (let i = 0; i < CVT_GEMS.length; i += 4) cvtShard(c, CVT_GEMS[i], CVT_GEMS[i + 1], CVT_GEMS[i + 2] * 1.7, CVT_GEMS[i + 3]);
    c.fill(); c.globalAlpha = ga;
    c.fillStyle = CVT.gem[0]; c.beginPath(); cvtShard(c, CVT_GEMS[0], CVT_GEMS[1], CVT_GEMS[2], CVT_GEMS[3]); cvtShard(c, CVT_GEMS[8], CVT_GEMS[9], CVT_GEMS[10], CVT_GEMS[11]); c.fill();
    c.fillStyle = CVT.gem[1]; c.beginPath(); cvtShard(c, CVT_GEMS[4], CVT_GEMS[5], CVT_GEMS[6], CVT_GEMS[7]); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.65)'; c.beginPath();
    for (let i = 0; i < CVT_GEMS.length; i += 4) cvtShard(c, CVT_GEMS[i] - Math.cos(CVT_GEMS[i + 3]) * CVT_GEMS[i + 2] * 0.15, CVT_GEMS[i + 1] - Math.sin(CVT_GEMS[i + 3]) * CVT_GEMS[i + 2] * 0.15, CVT_GEMS[i + 2] * 0.45, CVT_GEMS[i + 3]);
    c.fill();
  }
  // a torn rag over the far shoulder, across its chest
  poly(c, [-tw + 2, -34, -tw + 7.5, -34.5, tw + 3.8, -6, tw + 2.4, -1.5, tw - 1.5, -2.5, tw - 2, 0.5, tw - 5.5, -3, -tw + 1.5, -27], W || z.shirt);
  if (!fl) { c.strokeStyle = K.ragDk; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-tw + 4.5, -32); c.lineTo(tw + 1.5, -5.5); c.moveTo(-1, -19); c.lineTo(2.5, -19.5); c.stroke(); }
  // the loincloth on a rope belt: a ragged flap in front and one behind
  c.fillStyle = W || z.pants; c.beginPath();
  c.moveTo(1, -1); c.lineTo(tw + 2.4, -1); c.lineTo(tw + 1.8, 11); c.lineTo(tw - 1, 8.5); c.lineTo(tw - 3.5, 12.5); c.lineTo(tw - 6.5, 9); c.lineTo(1.5, 11.5); c.closePath();
  c.moveTo(-tw - 1.6, -1); c.lineTo(-2.5, -1); c.lineTo(-3.5, 10); c.lineTo(-6.5, 7.5); c.lineTo(-9, 11.5); c.lineTo(-tw - 1, 9); c.closePath(); c.fill();
  if (!fl) { c.fillStyle = K.clothDk; c.beginPath(); c.rect(1.5, 1.5, tw, 1.4); c.rect(-tw - 1, 1.5, tw - 2, 1.4); c.fill(); }
  c.fillStyle = W || CVT.rope; c.beginPath(); bnkRR(c, -tw - 2, -3.2, tw * 2 + 4.6, 3.6, 1.6); c.moveTo(tw + 3.7, -1.4); c.arc(tw + 1.5, -1.4, 2.2, 0, Math.PI * 2); c.fill();   // the rope belt, knotted at the front
  if (!fl) { c.fillStyle = CVT.ropeDk; c.beginPath(); for (let x = -tw - 1; x < tw - 1; x += 3.2) { c.moveTo(x, -3); c.lineTo(x + 1.6, 0.2); c.lineTo(x + 2.3, 0.2); c.lineTo(x + 0.7, -3); } c.fill(); }
}
const CVT_MOSS = [-14.5, -26.5, 3, -1.1, -10.5, -32.6, 3.4, -0.6, -5.5, -35.2, 3, -0.15, -0.5, -35.2, 2.4, 0.05, -16, -19, 2.4, -1.4, 3, -32.8, 1.8, 0.3];   // x, y, size, angle
// In the head's frame (gearHead): a small lumpy troll head over drawZombie's: a low skull, a heavy jaw with an underbite and
// two tusks, a big drooping nose, little glowing eyes under a heavy brow, a droopy ear and a mossy tuft on top.
function cvtHead(c, z, fl) {
  const K = cvtCols(z.skin, z.shirt, z.pants), W = fl ? '#ffffff' : '', skin = W || z.skin, dead = z.dead;
  if (!fl) {   // a dark edge round its head, so it stands out against its body (a bigger dark shape under it)
    c.fillStyle = K.skinDk2; c.beginPath(); c.ellipse(0.5, -2.5, 10.5, 10.5, 0, 0, Math.PI * 2);
    c.moveTo(-9.4, -0.6); c.lineTo(11.4, -1.4); c.lineTo(12.6, 8.1); c.lineTo(4.1, 10.9); c.lineTo(-7.2, 10.9); c.closePath(); c.fill();
  }
  c.fillStyle = skin; c.beginPath(); c.ellipse(0.5, -2.5, 9.6, 9.6, 0, 0, Math.PI * 2);
  c.moveTo(-8.5, 0); c.lineTo(10.5, -0.5); c.lineTo(11.6, 7.4); c.lineTo(4, 10); c.lineTo(-6.5, 10); c.closePath(); c.fill();   // the skull and the heavy jaw
  c.fillStyle = W || K.skinDk; c.beginPath();   // a droopy ear and a heavy brow
  c.moveTo(-5.5, -4.6); c.lineTo(-11.5, 0.6); c.lineTo(-10, 2.4); c.lineTo(-5, 1);
  c.moveTo(-2.2, -7.4); c.lineTo(2.6, -9.8); c.lineTo(8.8, -9.6); c.lineTo(11.4, -6.4); c.lineTo(9.4, -5.4); c.lineTo(3.6, -6.8); c.lineTo(-1.4, -5.4); c.fill();
  if (!fl) {   // deep-set eye sockets and warts
    c.fillStyle = K.skinDk2; c.beginPath(); c.ellipse(6, -3.9, 2.1, 1.6, 0, 0, Math.PI * 2); c.moveTo(3, -4.2); c.ellipse(1.2, -4.2, 1.8, 1.4, 0, 0, Math.PI * 2);
    c.moveTo(-2.6, -6.5); c.arc(-3.5, -6.5, 0.9, 0, Math.PI * 2); c.moveTo(-0.2, 6.5); c.arc(-1, 6.5, 0.8, 0, Math.PI * 2); c.fill();
  }
  // the mouth: an underbite, the bottom teeth showing, two tusks pointing up
  c.fillStyle = CVT.mouth; c.beginPath(); c.moveTo(1.5, 2); c.quadraticCurveTo(6.5, 1.2, 11.4, 1); c.lineTo(11.4, 2.8); c.quadraticCurveTo(6.5, 3.4, 1.5, 3.4); c.closePath(); c.fill();
  c.fillStyle = W || CVT.tusk; c.beginPath();
  c.moveTo(2.4, 3.6); c.lineTo(3.2, -2.4); c.lineTo(4.8, 3.4); c.moveTo(8.4, 3.2); c.lineTo(9.4, -3); c.lineTo(10.8, 3);   // tusks
  c.rect(5.6, 2.2, 1.1, 1.2); c.rect(7, 2.1, 1.1, 1.2); c.fill();
  // little glowing amber eyes, and the big nose drooping over the mouth
  if (dead) { zEye(c, 6, -3.9, 1.3, z.eye, true); zEye(c, 1.2, -4.2, 1.1, z.eye, true); }
  else if (!fl) {
    const ga = c.globalAlpha;
    c.fillStyle = z.eye; c.globalAlpha = ga * 0.4; c.beginPath(); c.moveTo(8.2, -3.9); c.arc(6, -3.9, 2.2, 0, Math.PI * 2); c.moveTo(3, -4.2); c.arc(1.2, -4.2, 1.8, 0, Math.PI * 2); c.fill();
    c.globalAlpha = ga; c.beginPath(); c.moveTo(7.1, -3.9); c.arc(6, -3.9, 1.1, 0, Math.PI * 2); c.moveTo(2.1, -4.2); c.arc(1.2, -4.2, 0.9, 0, Math.PI * 2); c.fill();
  }
  if (!fl) {   // (its dark edge first)
    c.fillStyle = CVT.noseDk; c.beginPath(); c.moveTo(7.8, -6.2); c.quadraticCurveTo(13.2, -6, 14.9, -1.6); c.quadraticCurveTo(17.6, 2.6, 13.3, 3.8); c.quadraticCurveTo(9.8, 4, 8.6, 1.2); c.closePath(); c.fill();
  }
  c.fillStyle = W || CVT.nose; c.beginPath(); c.moveTo(8.2, -5.5); c.quadraticCurveTo(12.6, -5.2, 14.2, -1.4); c.quadraticCurveTo(16.6, 2.2, 13.2, 3); c.quadraticCurveTo(10.4, 3.2, 9.4, 1); c.lineTo(8.2, -1); c.closePath(); c.fill();
  if (fl) return;
  c.fillStyle = CVT.noseDk; c.beginPath(); c.ellipse(12, 1.9, 1.3, 0.7, 0.15, 0, Math.PI * 2); c.moveTo(11.6, -2.4); c.arc(11.1, -2.4, 0.55, 0, Math.PI * 2); c.fill();   // a nostril and a wart
  c.fillStyle = CVT.moss; c.beginPath(); c.ellipse(-2.5, -11, 5.5, 2.4, -0.1, 0, Math.PI * 2); c.moveTo(4.6, -11); c.ellipse(2.5, -11.2, 2.2, 1.5, 0.2, 0, Math.PI * 2); c.fill();   // a mossy tuft on top
}
// The near arm (gearHand): a huge bare arm over drawZombie's thin one, moss on the shoulder, and the STALACTITE club in its fist.
function cvtArm(c, z, bw, a, fl) {
  const K = cvtCols(z.skin, z.shirt, z.pants), W = fl ? '#ffffff' : '', skin = W || z.skin;
  c.translate(2 * bw, -21); c.rotate(a);
  if (!fl) {   // a dark edge (a bigger dark shape under it), so the arm stands out against the body
    c.fillStyle = K.skinDk2; c.beginPath(); c.ellipse(2, 0.6, 7.4, 6.8, 0, 0, Math.PI * 2); c.moveTo(17.8, 0.6); c.ellipse(8.8, 0.6, 9, 6.4, 0.04, 0, Math.PI * 2);
    c.moveTo(29.8, 1); c.ellipse(19.5, 1, 10.3, 7.4, 0.04, 0, Math.PI * 2); c.moveTo(33.2, 1.2); c.arc(27, 1.2, 6.2, 0, Math.PI * 2); c.fill();
  }
  c.fillStyle = skin; c.beginPath(); c.ellipse(2, 0.6, 6.6, 6, 0, 0, Math.PI * 2); c.moveTo(17, 0.6); c.ellipse(8.8, 0.6, 8.2, 5.6, 0.04, 0, Math.PI * 2);
  c.moveTo(29, 1); c.ellipse(19.5, 1, 9.5, 6.6, 0.04, 0, Math.PI * 2); c.fill();
  if (!fl) {
    c.fillStyle = K.skinDk; c.beginPath(); c.ellipse(19.5, 4.4, 8.6, 2.6, 0.04, 0, Math.PI); c.ellipse(8.8, 3.2, 7, 2.2, 0.04, 0, Math.PI); c.fill();   // the shaded underside
    c.fillStyle = CVT.moss; c.beginPath(); c.ellipse(-0.5, -1.6, 3.6, 2.6, -0.5, 0, Math.PI * 2); c.moveTo(12.2, -3.6); c.ellipse(10.4, -3.6, 1.8, 1.1, 0, 0, Math.PI * 2); c.fill();   // moss on its shoulder
  }
  // the club: a stalactite gripped near its point, the thick broken end out (rings in the rock, little crystals stuck on it)
  const ca = -1.45 + (z.dead ? 1 : 0);
  c.translate(27, 1.2); c.rotate(ca);
  poly(c, [0, -2.4, 9, -3.2, 17, -4.4, 22.5, -5.2, 23.4, -3, 25, -1.6, 23.6, 0.4, 25.2, 2.4, 23, 5.2, 17, 4.6, 9, 3.4, 0, 2.4], W || CVT.rock);
  c.fillStyle = W || CVT.rockDk; c.beginPath();
  c.moveTo(0, -2.4); c.lineTo(-8.5, -0.4); c.lineTo(0, 2.4); c.closePath();   // the point, sticking out of its fist
  if (!fl) {
    c.moveTo(1, 0.8); c.lineTo(9, 1.4); c.lineTo(17, 2.4); c.lineTo(22.6, 3.4); c.lineTo(23, 5.2); c.lineTo(17, 4.6); c.lineTo(9, 3.4); c.lineTo(0, 2.4); c.closePath();   // the shaded side
    for (let i = 0; i < 3; i++) { const x = 6.5 + i * 5.5, h = 2.9 + x * 0.09; c.moveTo(x, -h); c.quadraticCurveTo(x + 1.2, 0, x, h); c.lineTo(x + 0.8, h); c.quadraticCurveTo(x + 2, 0, x + 0.8, -h); c.closePath(); }   // rings
  }
  c.fill();
  if (!fl) {
    poly(c, [1, -1.6, 9, -2.4, 17, -3.5, 22, -4.2, 22, -3, 17, -2.4, 9, -1.4, 1, -0.9], CVT.rockLt);   // a shine along the top
    c.fillStyle = CVT.gem[0]; c.beginPath(); cvtShard(c, 19, -4.6, 1.8, -0.35); cvtShard(c, 15.5, 4.2, 1.5, 2.9); c.fill();
  }
  c.rotate(-ca); c.translate(-27, -1.2);
  c.fillStyle = skin; c.beginPath(); c.arc(27, 1.2, 5.4, 0, Math.PI * 2); c.fill();   // the fist round it
  if (!fl) { c.strokeStyle = K.skinDk2; c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(28.6 + i * 0.4, -3.4 + i * 2.6); c.quadraticCurveTo(31.6, -2.4 + i * 2.6, 31.8 + i * 0.2, -0.4 + i * 2.4); } c.stroke(); }
  c.rotate(-a); c.translate(-2 * bw, 21);
}

// ---- v0.35 APPALACHIAN HOLLOW: the Zombie Miner, the Jug Thrower and the flaming jug (stats in ZTYPES in js/zombies.js) -----
// Shared: an ellipse added to the current path, and boots drawn over drawZombie's feet (in each leg's frame from the body's
// frame, as hazmatBody does, so they swing with the legs). toe = a big toe poking out of a hole in the near boot.
function hmnEll(c, x, y, rx, ry, a) { c.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a)); c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); }
function hmnBoots(c, z, bw, near, far, lt, toe, fl) {
  const walk = z.dead ? 0 : Math.sin(z.walkT), bodyA = bnkLean(z), bx = -3.5 * bw - 0.6, bx2 = 3.5 * bw + 0.6;
  for (let i = 0; i < 2; i++) {
    const lx = (i ? 3 : -3) * bw, la = (i ? -walk : walk) * 0.45 - bodyA;
    c.translate(lx, -1); c.rotate(la);
    c.fillStyle = fl ? '#ffffff' : i ? near : far; c.beginPath(); c.moveTo(bx, 13.4); c.lineTo(bx2, 13.4); c.lineTo(bx2, 18.6); c.lineTo(bx2 + 2.4, 19);
    c.quadraticCurveTo(bx2 + 5.4, 19.6, bx2 + 5.2, 24.6); c.lineTo(bx - 0.4, 24.6); c.closePath(); c.fill();
    if (i && !fl) {
      c.fillStyle = lt; c.fillRect(bx, 13.4, bx2 - bx, 1.5); c.fillRect(bx - 0.4, 23.4, bx2 - bx + 5.6, 1.2);   // the top and the sole
      if (toe) { circle(c, bx2 + 4.6, 22.2, 1.7, '#140e0c'); circle(c, bx2 + 4.8, 22.1, 1.25, z.skin); }   // a hole, a big toe poking out
    }
    c.rotate(-la); c.translate(-lx, 1);
  }
}
// The Zombie Miner: an old coal miner gone zombie: an orange hard hat with a big lit HEADLAMP (its cord running down his back
// to the battery on his belt, a faint beam ahead of him), coal dust smudged over his face and clothes, blue overalls (z.pants)
// with a bib and straps over his work shirt (z.shirt), black rubber boots, and a PICKAXE: over his shoulder as he walks,
// swung up and DOWN when he attacks (walls, the generator: T.chew). Dead: the lamp goes out and he drops the pickaxe.
const HMN = { hat: '#f2a51b', hatDk: '#b8740c', hatLt: '#ffd76a', lamp: '#2e2e32', lampRim: '#9a9aa2', glass: '#fff3b0', glassOff: '#5a5a54', beam: '#fff3b0',
  boot: '#211d1d', bootFar: '#141212', bootLt: '#4a4444', coal: 'rgba(16,14,18,0.5)', button: '#d8c890', battery: '#2e3034', cord: '#1a1a1c',
  haft: '#8e6036', haftDk: '#5e3e20', iron: '#5a6068', ironLt: '#b0b8c0', ironDk: '#34383e', chip: '#1a1818' };
const HMN_COLS = {};
const hmnCols = (shirt, pants) => HMN_COLS[shirt + pants] || (HMN_COLS[shirt + pants] = { pantsDk: shade(pants, -0.32), pantsLt: shade(pants, 0.28), shirtDk: shade(shirt, -0.3) });
const HMN_SMUDGE = [2.6, -15, 2.6, 1.5, 0.3, -5.5, -19.5, 1.8, 2.6, 0.2, 6.6, -5.2, 2.2, 1.2, -0.2, -3, -3.6, 1.6, 1, 0.1, 8.2, -23.6, 1.4, 1, 0];   // coal dust on him: x (x tw / 9), y, rx, ry, angle
const HMN_FACE = [5.6, 3.6, 2.8, 1.3, 0.25, -3.6, 4.4, 2.2, 1.7, 0.3, 8.6, 6.8, 1.4, 0.9, 0, -6.6, -0.4, 1.4, 2.4, 0.2];   // ... and on his face (head frame)
// The pickaxe in the near hand's frame (x along the handle): a curved iron head across its end, a point on its leading side.
const HMN_HEAD = [33.2, 0, 32.4, 5.6, 30.4, 10.4, 26.6, 14.8, 25, 15.4, 27.6, 10.2, 29, 5.2, 29.4, 0, 29, -4.6, 27.8, -8.6, 26, -12, 27.4, -13.2, 30.6, -10, 32.4, -5.4];
function hmnMinerBody(c, z, tw, fl) {
  const K = hmnCols(z.shirt, z.pants), W = fl ? '#ffffff' : '', bw = tw / 9;
  hmnBoots(c, z, bw, HMN.boot, HMN.bootFar, HMN.bootLt, false, fl);
  bnkFillRR(c, -tw - 4.4, -12.6, 5.4, 8.4, 1.6, W || HMN.battery);   // the lamp's battery on the back of his belt
  // the overalls: the trousers up to the waist, the bib on his chest, a strap over his shoulder to the bib and one down his back
  c.fillStyle = W || z.pants; c.beginPath();
  c.moveTo(-tw - 0.6, -9); c.lineTo(tw + 0.6, -9); c.lineTo(tw + 0.9, 1.5); c.lineTo(-tw - 0.9, 1.5); c.closePath();
  c.moveTo(-tw * 0.15, -21); c.lineTo(tw + 0.4, -21); c.lineTo(tw + 0.5, -8.5); c.lineTo(-tw * 0.25, -8.5); c.closePath();
  c.rect(tw * 0.5, -26.6, 2.8, 6); c.rect(-tw * 0.78, -26.6, 2.6, 18); c.fill();
  if (fl) return;
  c.fillStyle = K.pantsDk; c.beginPath(); c.rect(-tw - 0.8, -9, tw * 0.7, 10.5); c.rect(-tw * 0.15, -11.2, tw * 1.15, 1); c.fill();   // shade at the back, the bib's seam
  c.strokeStyle = K.pantsLt; c.lineWidth = 0.6; c.beginPath(); c.rect(tw * 0.15, -18.6, tw * 0.6, 4.6); c.stroke();   // the bib pocket's stitching
  c.fillStyle = HMN.button; c.beginPath(); hmnEll(c, tw * 0.5 + 1.4, -20, 1.1, 1.1, 0); hmnEll(c, -tw * 0.78 + 1.3, -9.8, 1, 1, 0); c.fill();
  c.fillStyle = HMN.coal; c.beginPath();   // coal dust smudged all over him
  for (let i = 0; i < HMN_SMUDGE.length; i += 5) hmnEll(c, HMN_SMUDGE[i] * bw, HMN_SMUDGE[i + 1], HMN_SMUDGE[i + 2], HMN_SMUDGE[i + 3], HMN_SMUDGE[i + 4]);
  c.fill();
  c.strokeStyle = HMN.cord; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-tw - 1.8, -12.6); c.quadraticCurveTo(-tw - 2.6, -20, -tw * 0.7, -27.4); c.stroke();   // the lamp's cord up his back
}
function hmnMinerHead(c, z, fl) {
  const W = fl ? '#ffffff' : '', lit = !z.dead && !fl;
  if (!fl) {
    c.fillStyle = HMN.coal; c.beginPath(); for (let i = 0; i < HMN_FACE.length; i += 5) hmnEll(c, HMN_FACE[i], HMN_FACE[i + 1], HMN_FACE[i + 2], HMN_FACE[i + 3], HMN_FACE[i + 4]); c.fill();
    c.strokeStyle = HMN.cord; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-9, -8.4); c.quadraticCurveTo(-12.2, -1, -10.6, 8); c.stroke();   // the cord from the back of the hat
  }
  c.fillStyle = W || HMN.hat; c.beginPath(); c.ellipse(0.6, -8, 10.2, 8.8, 0, Math.PI, 0); c.fill();   // the dome
  if (!fl) {
    c.fillStyle = 'rgba(0,0,0,0.16)'; c.beginPath(); c.ellipse(-4.2, -9.4, 5.6, 5, 0, Math.PI, 0); c.fill();
    c.strokeStyle = HMN.hatDk; c.lineWidth = 2.2; c.beginPath(); c.arc(0.6, -8, 7.8, Math.PI * 1.12, Math.PI * 1.88); c.stroke();   // the ridge
    c.strokeStyle = HMN.hatLt; c.lineWidth = 0.9; c.beginPath(); c.arc(0.6, -8, 9, Math.PI * 1.22, Math.PI * 1.5); c.stroke();
    c.fillStyle = HMN.coal; c.beginPath(); hmnEll(c, -2.6, -12.4, 2.2, 1.2, -0.3); hmnEll(c, 4.6, -14.2, 1.4, 0.8, 0.2); c.fill();   // sooty hat
  }
  fillRR(c, -11.2, -9.2, 24, 2.8, 1.4, W || HMN.hatDk);   // the brim, a peak at the front
  poly(c, [12, -9.2, 16.6, -7.8, 15.6, -6.2, 11, -6.4], W || HMN.hatDk);
  // the headlamp: a bracket, a round lamp, lit (a soft halo and a faint beam ahead of him) or out
  fillRR(c, 6.6, -15.4, 4.2, 6, 1.2, W || HMN.lamp);
  circle(c, 11.4, -13, 3.7, W || HMN.lampRim);
  circle(c, 12, -13, 2.7, W || (z.dead ? HMN.glassOff : HMN.glass));
  if (!lit) return;
  const ga = c.globalAlpha;
  c.fillStyle = HMN.beam; c.globalAlpha = ga * 0.15; c.beginPath(); c.moveTo(13.4, -15.6); c.lineTo(42, -25); c.lineTo(42, 0); c.lineTo(13.4, -10.4); c.closePath(); c.fill();
  c.globalAlpha = ga * 0.3; c.beginPath(); c.arc(12.4, -13, 5.4, 0, Math.PI * 2); c.fill();
  c.globalAlpha = ga; c.fillStyle = '#ffffff'; c.fillRect(11.6, -14.4, 1.2, 1.2);
}
// The near arm's angle (gearArm): the pickaxe over his shoulder; attacking, swung right back over his head, then DOWN.
function hmnSwing(z) {
  const k = lumberSwing(z);
  if (k < 0) return -1.1 + Math.sin(z.walkT) * 0.05;
  return k < 0.4 ? lerp(-1.1, -2.4, Math.sin(k / 0.4 * Math.PI / 2)) : -2.4 + Math.min(1, (k - 0.4) / 0.25) * 3.2;
}
// The pickaxe in his fist (gearHand): it rests back over his shoulder, is lifted high over his head, comes DOWN, and
// knocks bits of coal and rock off whatever it hits.
function hmnPick(c, hx, hy, a, k, fl) {
  const W = fl ? '#ffffff' : '';
  c.save(); c.translate(hx, hy); c.rotate(a - (k < 0 ? 1.5 : k < 0.4 ? lerp(1.5, 0.35, Math.sin(k / 0.4 * Math.PI / 2)) : 0.3));
  fillRR(c, -6, -1.6, 38, 3.2, 1.4, W || HMN.haft);   // the handle
  if (!fl) { c.fillStyle = HMN.haftDk; c.beginPath(); c.rect(-6, 0.5, 38, 1.1); c.rect(-6, -1.6, 5, 3.2); c.fill(); }
  poly(c, HMN_HEAD, W || HMN.iron);   // the iron head: a point (its leading side, +y) and a chisel end
  if (!fl) {
    c.fillStyle = HMN.ironDk; c.beginPath(); c.rect(28.4, -2.7, 3.6, 5.4); c.fill();   // where the handle goes through it
    c.strokeStyle = HMN.ironLt; c.lineWidth = 0.8; c.beginPath(); c.moveTo(32.6, -4.6); c.quadraticCurveTo(33.4, 0, 32.2, 5); c.lineTo(30.2, 9.6); c.stroke();
    if (k > 0.62 && k < 0.95) {   // bits flying off what it hit
      c.fillStyle = HMN.chip; c.beginPath(); const u = (k - 0.62) * 30;
      for (let i = 0; i < 3; i++) c.rect(27 + i * 3 + u * (0.4 + i * 0.3), 16 + u * (0.6 - i * 0.25) - i * 2, 1.6, 1.6);
      c.fill();
    }
  }
  c.restore();
}

// The Jug Thrower: a scraggly mountain man gone zombie: a floppy old felt hat with a hole in its crown, a long scraggly beard
// and moustache, a checked shirt (z.shirt) under patched overalls (z.pants) with one strap undone, old boots with a toe poking
// out, a spare jug on a rope at his back, and a brown CLAY JUG with a cork and a BURNING RAG tied round its neck (it's lamp
// oil) in his hand: carried at his side as he walks; pose 1 = winding up to throw it (his arm right back, the flame big).
// Dead: the jug's dropped.
const HJG = { hat: '#6e5e48', hatDk: '#4a3e2e', hatLt: '#8e7c62', band: '#30261c', hole: '#120c08', patch: '#a8743a', patch2: '#7a8a4a', stitch: '#efe2c4',
  beard: '#9a8c76', beardDk: '#5e5444', beardLt: '#c8bca4', boot: '#4a3626', bootFar: '#33251a', bootLt: '#6a5038', rope: '#b89a60',
  jug: '#9a6232', jugDk: '#6a3e1c', glaze: '#4e2e16', jugLt: '#c89258', cork: '#d8b07a', corkDk: '#9a7444', rag: '#ddd0b2', ragDk: '#9a8c6e', soot: 'rgba(40,20,10,0.6)',
  fire: '#ff6a1a', fire2: '#ffb02e', fire3: '#fff2a8' };
let HJG_GLOW = null;   // the flame's soft orange glow: a radial gradient drawn once into a little canvas
function hjgGlow() {
  if (HJG_GLOW) return HJG_GLOW;
  const cv = document.createElement('canvas'); cv.width = cv.height = 32;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,170,60,0.55)'); gr.addColorStop(0.45, 'rgba(255,120,30,0.22)'); gr.addColorStop(1, 'rgba(255,90,20,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  return (HJG_GLOW = cv);
}
// A flickering flame rising from (x, y), h tall, turned a (0 = straight up). t moves the flicker.
function hjgFlame(c, x, y, h, a, t) {
  const f1 = Math.sin(t * 23), f2 = Math.sin(t * 31 + 1.3), f3 = Math.sin(t * 17 + 2.1), w = h * 0.34;
  c.save(); c.translate(x, y); c.rotate(a);
  c.drawImage(hjgGlow(), -h * 0.85, -h * 1.2, h * 1.7, h * 1.7);
  for (let i = 0; i < 3; i++) {
    const s = i ? (i > 1 ? 0.36 : 0.66) : 1, ww = w * s, hh = h * s * (1 + 0.13 * (i ? f3 : f2)), tip = f1 * w * 0.55 * (1 - i * 0.3);
    c.fillStyle = i ? (i > 1 ? HJG.fire3 : HJG.fire2) : HJG.fire; c.beginPath(); c.moveTo(-ww, 0);
    c.quadraticCurveTo(-ww * 1.15, -hh * 0.55, tip, -hh); c.quadraticCurveTo(ww * 1.15, -hh * 0.5, ww, 0); c.quadraticCurveTo(0, ww * 0.7, -ww, 0); c.fill();
  }
  c.restore();
}
// A brown clay jug, about 20 tall at s = 1 (cork to base), centred on the origin, the handle on its back (-x). flame > 0 = a
// rag tied round its neck, burning (that big; fa = which way the flame points, so it still goes up when the jug is turned).
// flame 0 = a spare one: plain, no rag.
function hjgJug(c, s, fl, flame, fa, t) {
  const W = fl ? '#ffffff' : '';
  c.save(); c.scale(s, s);
  c.strokeStyle = W || HJG.jugDk; c.lineWidth = 1.9; c.lineCap = 'round'; c.beginPath(); c.moveTo(-1.6, -7.2); c.quadraticCurveTo(-8.4, -7.6, -5.6, -1.6); c.stroke(); c.lineCap = 'butt';   // the handle
  c.fillStyle = W || HJG.jug; c.beginPath(); c.moveTo(-2.2, -6); c.quadraticCurveTo(-6.8, -4.6, -6.8, 1.4); c.quadraticCurveTo(-6.6, 7.8, 0, 7.8); c.quadraticCurveTo(6.6, 7.8, 6.8, 1.4);
  c.quadraticCurveTo(6.8, -4.6, 2.2, -6); c.lineTo(2.2, -8.6); c.lineTo(2.9, -8.6); c.lineTo(2.9, -10); c.lineTo(-2.9, -10); c.lineTo(-2.9, -8.6); c.lineTo(-2.2, -8.6); c.closePath(); c.fill();   // the belly, the neck and its lip
  if (!fl && flame > 0) {   // (a spare one, small at his back, is plain)
    c.fillStyle = HJG.glaze; c.beginPath(); c.moveTo(-2.2, -6); c.quadraticCurveTo(-6.8, -4.6, -6.8, -0.4); c.lineTo(6.8, -0.4); c.quadraticCurveTo(6.8, -4.6, 2.2, -6); c.closePath(); c.fill();   // dark glaze over its shoulders
    c.fillStyle = HJG.jugDk; c.beginPath(); c.moveTo(6.8, 1.4); c.quadraticCurveTo(6.6, 7.8, 0, 7.8); c.quadraticCurveTo(4.6, 6.2, 5.2, 1.4); c.closePath(); c.fill();   // shade
    c.fillStyle = 'rgba(255,240,220,0.32)'; c.beginPath(); c.ellipse(-3.6, 2.6, 1.2, 2.8, 0.15, 0, Math.PI * 2); c.moveTo(-2.4, -3.8); c.ellipse(-3, -3.4, 1, 0.6, -0.5, 0, Math.PI * 2); c.fill();   // shine
    c.strokeStyle = HJG.jugDk; c.lineWidth = 0.5; c.beginPath(); c.moveTo(3.4, 3); c.lineTo(4.6, 4.6); c.lineTo(4.2, 6.2); c.stroke();   // a crack
  }
  fillRR(c, -1.8, -12.6, 3.6, 3.4, 0.9, W || HJG.cork);   // the cork
  if (flame > 0) {
    if (!fl) { c.fillStyle = HJG.corkDk; c.fillRect(-1.8, -12.6, 3.6, 0.9); }
    c.fillStyle = W || HJG.rag; c.beginPath(); c.rect(-3.1, -8.4, 6.2, 2.4); c.moveTo(2.6, -7.4); c.lineTo(5.8, -5.4); c.lineTo(4.9, -1.8); c.lineTo(4, -3.8); c.lineTo(3.1, -2.6); c.lineTo(2, -6.2); c.closePath(); c.fill();   // the rag, its end hanging down
    if (!fl) { c.fillStyle = HJG.soot; c.beginPath(); c.rect(-3.1, -8.4, 6.2, 0.9); c.moveTo(4.9, -1.8); c.lineTo(4, -3.8); c.lineTo(3.1, -2.6); c.lineTo(3.5, -4.6); c.lineTo(5.3, -4); c.closePath(); c.fill(); }
    hjgFlame(c, 1.4, -8.4, 9 * flame, fa, t);
  }
  c.restore();
}
// The thrown jug in flight (drawShots in js/bosses.js moves and turns the canvas as it tumbles): the flame still goes up.
function drawFlamingJug(c, t) {
  const m = c.getTransform();   // (how far it's turned; where it is on the screen gives each jug its own flicker)
  hjgJug(c, 0.82, false, 1.35, -Math.atan2(m.b, m.a), t + m.e * 0.013);
}
function hjgStitches(c, x, y, w, h) {   // little stitches round a patch (added to the current path)
  for (let u = 0.4; u < w; u += 1.4) { c.moveTo(x + u, y); c.lineTo(x + u + 0.7, y); c.moveTo(x + u, y + h); c.lineTo(x + u + 0.7, y + h); }
  for (let v = 0.4; v < h; v += 1.4) { c.moveTo(x, y + v); c.lineTo(x, y + v + 0.7); c.moveTo(x + w, y + v); c.lineTo(x + w, y + v + 0.7); }
}
function hjgBody(c, z, tw, fl) {
  const K = hmnCols(z.shirt, z.pants), W = fl ? '#ffffff' : '', bw = tw / 9, sw = z.dead ? 0 : Math.sin(z.walkT);
  hmnBoots(c, z, bw, HJG.boot, HJG.bootFar, HJG.bootLt, true, fl);
  // a spare jug hanging off a rope at his back
  c.save(); c.translate(-tw - 3.2, 3 + sw * 0.4); c.rotate(0.15 + sw * 0.12); hjgJug(c, 0.5, fl, 0, 0, 0); c.restore();
  if (!fl) {   // a checked shirt (it shows above the overalls' bib)
    c.fillStyle = 'rgba(16,10,12,0.36)'; c.beginPath();
    for (let x = -tw + 1; x < tw - 1; x += 5) c.rect(x, -26, 2.2, 16);
    for (let y = -24.5; y < -10; y += 5.5) c.rect(-tw, y, tw * 2, 2);
    c.fill();
  }
  // the overalls: trousers, the bib, the near strap buttoned to the bib; the far strap undone, flopping down his back
  c.fillStyle = W || z.pants; c.beginPath();
  c.moveTo(-tw - 0.6, -9); c.lineTo(tw + 0.6, -9); c.lineTo(tw + 0.9, 1.5); c.lineTo(-tw - 0.9, 1.5); c.closePath();
  c.moveTo(-tw * 0.15, -20.5); c.lineTo(tw + 0.4, -20.5); c.lineTo(tw + 0.5, -8.5); c.lineTo(-tw * 0.25, -8.5); c.closePath();
  c.rect(tw * 0.5, -26.6, 2.8, 6.4);
  const fa = sw * 0.12;   // (the undone strap swings)
  c.moveTo(-tw * 0.75, -9); c.lineTo(-tw * 0.75 + 2.6, -9); c.lineTo(-tw - 3 + fa * 10, -1.5); c.lineTo(-tw - 5 + fa * 10, -2.6); c.closePath();
  c.fill();
  if (fl) return;
  c.fillStyle = K.pantsDk; c.beginPath(); c.rect(-tw - 0.8, -9, tw * 0.7, 10.5); c.rect(-tw * 0.15, -11, tw * 1.15, 1); c.fill();
  c.fillStyle = HMN.button; c.beginPath(); hmnEll(c, tw * 0.5 + 1.4, -19.6, 1.1, 1.1, 0); c.fill();
  // patches, stitched on
  c.fillStyle = HJG.patch; c.fillRect(tw * 0.1, -18.6, 5.4, 4.6);
  c.fillStyle = HJG.patch2; c.fillRect(-tw * 0.6, -6.6, 4.6, 4.2);
  c.strokeStyle = HJG.stitch; c.lineWidth = 0.55; c.beginPath(); hjgStitches(c, tw * 0.1 + 0.6, -18, 4.2, 3.4); hjgStitches(c, -tw * 0.6 + 0.6, -6, 3.4, 3); c.stroke();
  c.strokeStyle = HJG.rope; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-tw - 0.6, -8.2); c.quadraticCurveTo(-tw - 3, -5, -tw - 3.2 - sw * 0.5, -2.4); c.stroke();   // the spare jug's rope
}
const HJG_BEARD = [-5.6, -1, -3.6, 4.6, -0.6, 6.8, 3, 6.8, 9.4, 5.4, 10.8, 7.2, 9.4, 9, 10.2, 11.4, 7.8, 12.2, 8.2, 15.6, 5.8, 14.4, 4.8, 18.8, 3, 15.4,
  1.2, 17.8, 0.2, 13.8, -2.2, 15.2, -2.4, 11.4, -4.8, 12, -4.4, 8.4, -7, 7.4, -5.6, 4.2, -7.6, 2.6];
const HJG_STRANDS = [-4.6, 2.6, -3.8, 9, -2, 6.6, -1.2, 13.4, 1.4, 7.4, 2, 15, 3.6, 7.4, 4, 16.4, 6.4, 7, 6.8, 13, 8.6, 6.8, 9, 10.6];   // (x0, y0, x1, y1)
function hjgBeardPath(c, g) {   // the beard's outline (g = how much bigger: its dark edge)
  const P = HJG_BEARD;
  c.moveTo(P[0] - g, P[1] - g);
  for (let i = 2; i < P.length; i += 2) c.lineTo(P[i] + (P[i] < 2 ? -g : g), P[i + 1] + (P[i + 1] > 8 ? g : 0));
  c.closePath();
}
function hjgHead(c, z, fl) {
  const W = fl ? '#ffffff' : '', flop = z.dead ? 0.8 : Math.sin(z.walkT) * 0.7;
  // a long scraggly beard (from under his ears, along his jaw, down to a ragged point on his chest) and a droopy moustache
  c.fillStyle = W || HJG.beardDk; c.beginPath(); hjgBeardPath(c, 0.7); c.fill();
  c.fillStyle = W || HJG.beard; c.beginPath(); hjgBeardPath(c, 0);
  c.moveTo(0.8, 2.6); c.quadraticCurveTo(5, 0.6, 9.8, 2.1); c.lineTo(10.6, 5.8); c.lineTo(9, 4.3); c.quadraticCurveTo(5.4, 2.9, 2.4, 4.5); c.lineTo(0.4, 5.4); c.closePath(); c.fill();
  if (!fl) {
    c.strokeStyle = HJG.beardDk; c.lineWidth = 0.6; c.beginPath();
    for (let i = 0; i < HJG_STRANDS.length; i += 4) { c.moveTo(HJG_STRANDS[i], HJG_STRANDS[i + 1]); c.lineTo(HJG_STRANDS[i + 2], HJG_STRANDS[i + 3]); }
    c.stroke();
    c.strokeStyle = HJG.beardLt; c.beginPath(); c.moveTo(-1.6, 7.8); c.lineTo(-0.8, 12); c.moveTo(4.4, 8.2); c.lineTo(4.8, 13.6); c.moveTo(7.6, 2.6); c.lineTo(9.4, 3.6); c.stroke();
  }
  // the floppy felt hat: a dented crown with a hole in it (his hair sticking out), a band, a wide brim drooping at the front and back
  c.fillStyle = W || HJG.hat; c.beginPath();
  c.moveTo(-8.6, -8.4); c.quadraticCurveTo(-9.4, -16, -4.6, -16.6); c.quadraticCurveTo(-1, -14.6, 1.6, -16.2); c.quadraticCurveTo(7.6, -17.6, 8.6, -8.6); c.closePath();
  c.moveTo(-14.6, -4.6 + flop * 0.6); c.quadraticCurveTo(-12, -10.6, 0, -10); c.quadraticCurveTo(12.6, -10.2, 17, -4.4 - flop * 0.7);
  c.quadraticCurveTo(10.6, -7.4, 0, -7.6); c.quadraticCurveTo(-10.4, -7.4, -14.6, -4.6 + flop * 0.6); c.fill();
  if (fl) return;
  c.fillStyle = HJG.hatDk; c.beginPath(); c.moveTo(-8.6, -8.4); c.quadraticCurveTo(-9.4, -16, -4.6, -16.6); c.quadraticCurveTo(-6.6, -13, -5.6, -8.5); c.closePath();   // shade on the crown
  c.moveTo(-14.6, -4.6 + flop * 0.6); c.quadraticCurveTo(-10.4, -7.4, 0, -7.6); c.quadraticCurveTo(10.6, -7.4, 17, -4.4 - flop * 0.7); c.quadraticCurveTo(10, -6.4, 0, -6.6); c.quadraticCurveTo(-10, -6.4, -14.6, -4.6 + flop * 0.6); c.fill();   // under the brim
  c.fillStyle = HJG.band; c.fillRect(-8.8, -10.6, 17.4, 2);
  c.fillStyle = HJG.hole; c.beginPath(); hmnEll(c, 3.4, -14.4, 1.7, 1.1, -0.2); c.fill();   // a hole in the crown...
  c.strokeStyle = '#2a2420'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(3, -14.6); c.lineTo(2.2, -17.6); c.moveTo(3.8, -14.6); c.lineTo(4.6, -17.4); c.stroke();   // ...his hair sticking out of it
  c.strokeStyle = HJG.hatLt; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-11, -8.2); c.quadraticCurveTo(0, -10.4, 13, -8); c.stroke();
}
// The near arm's angle (gearArm): carrying the jug at his side, swiping with it, or winding up a throw (pose 1: his arm goes
// right back over his head while he winds up, THROW_WIND s in js/bosses.js).
function hjgArm(z, atk) {
  if (z.pose === 1) return (z.throwT > 0 ? lerp(-1.9, -2.75, clamp(1 - z.throwT / THROW_WIND, 0, 1)) : -2.55) + Math.sin(G.t * 24) * 0.03;
  return 0.45 + Math.sin(z.walkT) * 0.1 - atk * 1.2;
}
// The jug in his fist, held by its handle (gearHand): at his side as he walks (the flame leaning back), or held up high
// behind his head to throw it (tipped back, the flame BIG).
function hjgHeld(c, z, hx, hy, a, fl) {
  const lean = bnkLean(z), t = G.t + (z.phase || 0), wind = z.pose === 1;
  c.save(); c.translate(hx, hy);
  if (wind) { const r = a + 1.9; c.rotate(r); c.translate(4.2, 3); hjgJug(c, 0.66, fl, 1.7, -r - lean - 0.35, t); }
  else { const r = Math.sin(z.walkT) * 0.12; c.rotate(r); c.translate(4.2, 3); hjgJug(c, 0.66, fl, 1, -r - lean - 0.3, t); }
  c.restore();
  circle(c, hx, hy, 3.1, fl ? '#ffffff' : z.skin);   // his fist round its neck
}

// ---- Texas Ranch (v0.38): the Zombie Cowboy, THE RODEO KING on foot, and Cookie's radio picture --------------------------
// The Zombie Cowboy ('cowboy', gear): a generic Wild West cowboy gone zombie: a battered brown hat (a pinched, dented crown
// with a bullet hole, a floppy brim with a bite out of it), a red bandana with white dots knotted round his neck, a torn
// leather vest over a checked shirt (z.shirt), a belt and buckle, leather chaps with a fringe over his jeans (z.pants), pointy
// boots with spurs (the rowels spin as he walks), and a coiled rope on his belt.
//   pose 1 = twirling a LASSO loop up over his head (the loop spins with G.t, his wrist circles with it).
//   pose 2 = the throw: his arm out in front, the loop gone (the flying rope is drawn by the game from cowboyHand(z)).
// THE RODEO KING on foot ('kingrider', gear; after his bull falls): the same rider as on the bull (drawRodeoKing in
// js/creatures.js): a huge white hat with a gold crown band, a sparkly blue rodeo shirt (z.shirt = TRK.shirt) with white
// piping and fringe, a GIANT gold belt buckle with a star, black chaps with silver conchos, red boots with big silver spurs,
// a gold tooth, and a ragged red cape. pose 1 = twirling a lasso, like the cowboy. (Drawn best with bw 1.4: put 'kingrider'
// in drawZombie's big list.)
const TCB = { hat: '#7a5a3a', hatDk: '#563c22', hatLt: '#9c7a52', band: '#2e2016', hole: '#140c08', bandana: '#c8382e', dot: '#f4e6d4',
  vest: '#5c4028', vestDk: '#3c2818', vestLt: '#80603e', belt: '#2a1c12', buckle: '#c8ccd4', buckleDk: '#7a7e88',
  chaps: '#8a5a32', chapsDk: '#5e3a1e', chapsLt: '#b07a48', fringe: '#c89a62', concho: '',
  boot: '#6a3e22', bootFar: '#462816', bootLt: '#9a6238', spur: '#c8ccd2', spurDk: '#7a7e86', rope: '#d4b87e', ropeDk: '#9a7c48', glove: '#8a6a44' };
const TRK = { hat: '#f2eee4', hatDk: '#c4bba6', hatLt: '#ffffff', grime: 'rgba(90,100,60,0.35)', gold: '#f2c23a', goldDk: '#a87818', goldLt: '#fff2a8', gem: '#e8364a', gemLt: '#ff9aa8',
  shirt: '#2a6ab8', skin: '#8a9a6a', pants: '#2e2a36', piping: '#f2eee4', sparkle: '#fff6c8', tooth: '#f2c23a', sideburn: '#8a8a80',
  cape: '#b82a30', capeDk: '#761a20', capeLt: '#d84a4a',
  chaps: '#2c2830', chapsDk: '#18161c', chapsLt: '#4e4a56', fringe: '#ece6d8', concho: '#dfe3ea',
  boot: '#8a1e26', bootFar: '#5a1218', bootLt: '#c04048', spur: '#eef0f4', spurDk: '#8a8e96', glove: '#ece6d8' };
const TCB_L = new Float64Array(3);   // a leg's place and turn for tcbTo: x, cos, sin
function tcbTo(c, x, y, move) {   // a point in that leg's frame, added to the path in the body's frame
  const X = TCB_L[0] + x * TCB_L[1] - y * TCB_L[2], Y = -1 + x * TCB_L[2] + y * TCB_L[1];
  if (move) c.moveTo(X, Y); else c.lineTo(X, Y);
}
// The chaps, boots and spurs over both legs (gearBody's frame: they follow drawZombie's legs, like hmnBoots). P = TCB or TRK.
// (The fringes and the spurs of both legs go in one stroke each: worked out in this frame from each leg's angle.)
function tcbLegs(c, z, bw, P, fl) {
  const walk = z.dead ? 0 : Math.sin(z.walkT), bodyA = bnkLean(z), x0 = -3.5 * bw, x1 = 3.5 * bw, W = fl ? '#ffffff' : '';
  for (let i = 0; i < 2; i++) {
    const lx = (i ? 3 : -3) * bw, la = (i ? -walk : walk) * 0.45 - bodyA;
    c.translate(lx, -1); c.rotate(la);
    c.fillStyle = W || (i ? P.chaps : P.chapsDk); c.beginPath();   // the chaps: over the leg, flaring out over the boot
    c.moveTo(x0 - 1, -0.6); c.lineTo(x1 + 1.3, -0.6); c.lineTo(x1 + 2, 15.6); c.lineTo(x0 - 1.8, 16.6); c.closePath(); c.fill();
    if (i && !fl) {
      c.fillStyle = P.chapsLt; c.fillRect(x1 + 0.1, 0, 1.2, 15);   // the seam
      if (P.concho) { c.fillStyle = P.concho; c.beginPath(); hmnEll(c, x1 - 0.8, 3.4, 1.3, 1.3, 0); hmnEll(c, x1 - 0.8, 8.4, 1.3, 1.3, 0); hmnEll(c, x1 - 0.6, 13.2, 1.3, 1.3, 0); c.fill(); }
    }
    tcbBoot(c, x0, x1, 12, P, i, fl, 0, false);
    c.rotate(-la); c.translate(-lx, 1);
  }
  // the fringes down the chaps' back edges (swinging) and the spurs (the rowels turn as he walks), both legs at once
  const sp = z.walkT * 1.7, r = 2.1;
  for (let pass = 0; pass < 2; pass++) {
    if (pass === 0 && fl) continue;
    c.beginPath();
    for (let i = 0; i < 2; i++) {
      const la = (i ? -walk : walk) * 0.45 - bodyA;
      TCB_L[0] = (i ? 3 : -3) * bw; TCB_L[1] = Math.cos(la); TCB_L[2] = Math.sin(la);
      if (pass === 0) for (let y = 1.2; y < 16; y += 2.1) { tcbTo(c, x0 - 1.3, y, true); tcbTo(c, x0 - 3.8 + walk * (i ? -0.6 : 0.6), y + 1.9, false); }
      else {
        const sx = x0 - 4.4, sy = 21.6;
        tcbTo(c, x0 - 0.8, 22, true); tcbTo(c, sx + 1.1, sy, false);
        for (let j = 0; j < 3; j++) { const a = sp + j * 1.047, dx = Math.cos(a) * r, dy = Math.sin(a) * r; tcbTo(c, sx + dx, sy + dy, true); tcbTo(c, sx - dx, sy - dy, false); }
      }
    }
    c.strokeStyle = pass ? W || P.spur : P.fringe; c.lineWidth = 0.9; c.stroke();
  }
}
// A pointy cowboy boot, its shaft's top at y top (x0..x1 = the leg's sides), a raised heel, and (spur) a spur with a star
// rowel (turned spin). near = the near one (lighter, with a welt).
function tcbBoot(c, x0, x1, top, P, near, fl, spin, spur = true) {
  const W = fl ? '#ffffff' : '', b = top + 12;
  c.fillStyle = W || (near ? P.boot : P.bootFar); c.beginPath();
  c.moveTo(x0 - 0.7, top); c.lineTo(x0 + 1.6, top + 0.9); c.lineTo(x1 - 1.4, top - 0.4); c.lineTo(x1 + 0.7, top + 0.4);
  c.lineTo(x1 + 0.9, b - 5.6); c.quadraticCurveTo(x1 + 5.6, b - 5.6, x1 + 8.4, b - 1.6); c.lineTo(x1 + 7.8, b + 0.3);   // (it covers drawZombie's foot)
  c.lineTo(x0 + 3.4, b + 0.3); c.lineTo(x0 + 3, b + 1.5); c.lineTo(x0 - 0.6, b + 1.5); c.lineTo(x0 - 0.9, b - 4); c.closePath(); c.fill();
  if (!fl && near) { c.fillStyle = P.bootLt; c.fillRect(x0 - 0.5, b - 1, x1 - x0 + 7, 0.9); }   // the welt
  if (!spur) return;
  const sx = x0 - 4.4, sy = b - 2.4, r = 2.1;
  c.strokeStyle = W || (near ? P.spur : P.spurDk); c.lineWidth = 0.9; c.beginPath(); c.moveTo(x0 - 0.8, b - 2); c.lineTo(sx + 1.1, sy);
  for (let j = 0; j < 3; j++) { const a = spin + j * 1.047; c.moveTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r); c.lineTo(sx - Math.cos(a) * r, sy - Math.sin(a) * r); }
  c.stroke();
}
// The Zombie Cowboy's clothes (gearBody: torso frame, tw = half the body's width).
function tcbBody(c, z, tw, fl) {
  const W = fl ? '#ffffff' : '', bw = tw / 9;
  tcbLegs(c, z, bw, TCB, fl);
  if (!fl) {   // a checked shirt
    c.fillStyle = 'rgba(16,10,12,0.34)'; c.beginPath();
    for (let x = -tw + 1; x < tw - 1; x += 5) c.rect(x, -26, 2.2, 24);
    for (let y = -24.5; y < -3; y += 5.5) c.rect(-tw, y, tw * 2, 2);
    c.fill();
  }
  if (z.pose === 0 || z.dead) {   // the coiled rope hanging off his belt at the back (it's in his hand when he lassos)
    c.strokeStyle = W || TCB.rope; c.lineWidth = 1.3; c.beginPath();
    for (let i = 0; i < 2; i++) hmnEll(c, -tw - 1.2 + i * 1.1, -8.4 + i * 0.4, 4 - i * 0.4, 5.6 - i * 0.4, 0.2);
    c.stroke();
  }
  // the torn leather vest: a front and a back panel, ragged at the bottom, the shirt showing between them
  c.fillStyle = W || TCB.vest; c.beginPath();
  c.moveTo(tw * 0.3, -26.6); c.lineTo(tw + 0.6, -26.6); c.lineTo(tw + 0.8, -7); c.lineTo(tw * 0.78, -4.6); c.lineTo(tw * 0.6, -6.8); c.lineTo(tw * 0.42, -4.4);
  c.lineTo(tw * 0.24, -9.6); c.lineTo(tw * 0.12, -17.4); c.closePath();
  c.moveTo(-tw - 0.6, -26.6); c.lineTo(-tw * 0.28, -26.6); c.lineTo(-tw * 0.4, -15); c.lineTo(-tw * 0.22, -5.4); c.lineTo(-tw * 0.48, -7.6);
  c.lineTo(-tw * 0.7, -4.8); c.lineTo(-tw * 0.86, -7.2); c.lineTo(-tw - 0.8, -5.2); c.closePath(); c.fill();
  if (!fl) {
    c.fillStyle = TCB.vestDk; c.beginPath(); c.moveTo(tw * 0.3, -26.6); c.lineTo(tw * 0.12, -17.4); c.lineTo(tw * 0.24, -9.6); c.lineTo(tw * 0.36, -10); c.lineTo(tw * 0.26, -17.6); c.lineTo(tw * 0.46, -26.6); c.closePath(); c.fill();   // the lapel
    c.fillStyle = '#1a120c'; c.beginPath(); hmnEll(c, -tw * 0.62, -17, 1.6, 2.2, 0.3); c.fillRect(tw * 0.5, -14.4, tw * 0.42, 0.7); c.fill();   // a hole torn in the back, a pocket's edge
  }
  fillRR(c, -tw - 0.6, -5.2, tw * 2 + 1.2, 3, 0.8, W || TCB.belt);   // the belt and its buckle
  fillRR(c, tw * 0.36, -5.9, 4.8, 4.4, 1.2, W || TCB.buckle);
  if (!fl) { c.fillStyle = TCB.buckleDk; c.fillRect(tw * 0.36 + 1.4, -4.6, 2, 1.8); }
  // the bandana knotted round his neck, a point hanging down his chest, two ends flapping behind
  const fla = z.dead ? 0 : Math.sin(G.t * 5 + (z.phase || 0)) * 1.2;
  c.fillStyle = W || TCB.bandana; c.beginPath(); c.moveTo(-tw * 0.3, -26.4); c.lineTo(-tw * 0.62 - 3, -24.6 + fla); c.lineTo(-tw * 0.58 - 2.6, -22.2 + fla); c.lineTo(-tw * 0.3, -24.4); c.closePath();
  c.moveTo(-tw * 0.36, -27.8); c.lineTo(tw * 0.86, -27.8); c.lineTo(tw * 0.82, -24.8); c.lineTo(tw * 0.44, -17.2); c.lineTo(tw * 0.04, -24.4); c.lineTo(-tw * 0.36, -24.6); c.closePath(); c.fill();
  if (!fl) { c.fillStyle = TCB.dot; c.beginPath(); hmnEll(c, tw * 0.2, -25.6, 0.7, 0.7, 0); hmnEll(c, tw * 0.58, -26, 0.7, 0.7, 0); hmnEll(c, tw * 0.42, -21.6, 0.7, 0.7, 0); hmnEll(c, tw * 0.62, -23.4, 0.6, 0.6, 0); c.fill(); }
}
// His battered hat (gearHead: the head's frame, the face looking right).
function tcbHat(c, z, fl) {
  const W = fl ? '#ffffff' : '';
  if (!fl) { c.fillStyle = 'rgba(30,24,20,0.45)'; c.beginPath(); for (let i = 0; i < 6; i++) hmnEll(c, 1 + i * 1.4, 7.4 + (i % 2) * 0.8, 0.45, 0.45, 0); c.fill(); }   // stubble
  c.fillStyle = W || TCB.hat; c.beginPath();
  c.moveTo(-7.6, -8.4); c.quadraticCurveTo(-8.8, -16.8, -4.4, -18); c.quadraticCurveTo(-1.2, -16, 1.4, -17.4); c.quadraticCurveTo(7.6, -19.2, 8.2, -8.4); c.closePath();   // the crown, pinched and dented
  c.moveTo(-15.4, -11.6); c.quadraticCurveTo(-14.6, -7.6, -6, -7.8); c.lineTo(5, -7.8); c.quadraticCurveTo(13.6, -7.6, 17.4, -6.2);   // the brim: curled up at the back,
  c.lineTo(16.6, -4.8); c.lineTo(13.4, -5.4); c.lineTo(12.2, -4.2); c.lineTo(10.6, -5.6); c.lineTo(5, -5.8);   // floppy at the front with a bite out of it
  c.lineTo(-6, -5.8); c.quadraticCurveTo(-14.2, -6.2, -15.4, -11.6); c.fill();
  if (fl) return;
  c.fillStyle = TCB.hatDk; c.beginPath(); c.moveTo(-7.6, -8.4); c.quadraticCurveTo(-8.8, -16.8, -4.4, -18); c.quadraticCurveTo(-6.6, -13.4, -5.4, -8.6); c.closePath();   // shade on the crown
  c.moveTo(-15.4, -11.6); c.quadraticCurveTo(-14.2, -6.2, -6, -5.8); c.lineTo(5, -5.8); c.lineTo(5, -6.8); c.lineTo(-6, -6.8); c.quadraticCurveTo(-13.6, -7, -15.4, -11.6); c.fill();   // under the brim
  c.fillStyle = TCB.band; c.fillRect(-8, -10.6, 16.4, 2);
  c.fillStyle = TCB.hole; c.beginPath(); hmnEll(c, 3.6, -14.4, 1.3, 1.1, 0); c.fill();   // a bullet hole
  c.strokeStyle = TCB.hatLt; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-12.6, -9); c.quadraticCurveTo(0, -8.4, 14, -7.2); c.moveTo(-2.4, -16.4); c.quadraticCurveTo(1, -12, 0.2, -9.6); c.stroke();
}
// The near arm's angle (gearArm) for the cowboy and the Rodeo King: up over his head twirling a lasso (pose 1: the wrist
// circles with the loop), out in front after the throw (pose 2), or a swinging walk and a punch.
function tcbArm(z, atk) {
  if (z.pose === 1) return -1.75 + Math.sin(G.t * 12.5 + (z.phase || 0)) * 0.1;   // (up past the back of his head, so his face shows)
  if (z.pose === 2) return -0.42 + Math.sin(G.t * 3 + (z.phase || 0)) * 0.03;
  return -0.06 + Math.sin(z.walkT) * 0.08 - atk * 1.15;
}
// The hand (gearHand, the torso's frame): a leather glove, a fringe along the King's sleeve, and the spinning lasso.
function tcbHand(c, z, hx, hy, bw, a, fl) {
  const king = z.type === 'kingrider', P = king ? TRK : TCB;
  if (king && !fl) {
    c.save(); c.translate(2 * bw, -21); c.rotate(a);
    c.strokeStyle = TRK.fringe; c.lineWidth = 0.8; c.beginPath();
    for (let x = 0.5; x < 9; x += 1.6) { c.moveTo(x, 3.4 * bw); c.lineTo(x - 1.2, 3.4 * bw + 3); }
    c.stroke(); c.restore();
  }
  circle(c, hx, hy, 3.2 * bw, fl ? '#ffffff' : P.glove);
  if (z.pose !== 1) return;
  c.save(); c.translate(hx, hy); c.rotate(-bnkLean(z)); tcbLasso(c, king ? 1.2 : 1, G.t + (z.phase || 0), fl); c.restore();
}
// A lasso twirled over the head: from the hand (0, 0, in a level frame) a short rope up to a loop spinning above it (the
// knot going round, a faint swoosh behind it). sc = its size, t = the time (it spins with it).
function tcbLasso(c, sc, t, fl) {
  const th = t * 12.5, rx = 15 * sc * (1 + Math.sin(th * 2) * 0.05), ry = 4.3 * sc, cx = -2.5 * sc + Math.cos(th) * 2 * sc, cy = -14.5 * sc + Math.sin(th) * 0.8 * sc;
  const kx = cx + Math.cos(th) * rx, ky = cy + Math.sin(th) * ry;   // the knot (the honda)
  c.lineCap = 'round';
  c.strokeStyle = fl ? '#eeeeee' : TCB.ropeDk; c.lineWidth = 1.1 * sc; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2); c.stroke();   // the back half
  c.strokeStyle = fl ? '#ffffff' : TCB.rope; c.lineWidth = 1.4 * sc; c.beginPath();
  c.moveTo(0, 0); c.quadraticCurveTo(kx * 0.35, ky * 0.55, kx, ky);   // the rope up from the hand
  c.moveTo(cx + rx, cy); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.stroke();   // the front half
  if (!fl) {
    const ga = c.globalAlpha; c.globalAlpha = ga * 0.4; c.strokeStyle = '#fff4d8'; c.lineWidth = 0.8 * sc;
    c.beginPath(); c.ellipse(cx, cy, rx + 2.4 * sc, ry + 1.4 * sc, 0, th - 1.3, th - 0.15); c.stroke(); c.globalAlpha = ga;
  }
  circle(c, kx, ky, 1.4 * sc, fl ? '#ffffff' : TCB.ropeDk);
  c.lineCap = 'butt';
}
// Where the lasso hand is, in world coordinates (for the thrown rope): the cowboy and the Rodeo King on foot. (bw 1.4 for
// the King: drawZombie's big list.)
function cowboyHand(z) {
  const bw = z.type === 'kingrider' ? 1.4 : 1, s = z.h / 62, atk = z.atkAnim > 0 ? Math.sin((1 - z.atkAnim / 0.35) * Math.PI) : 0;
  const a = tcbArm(z, atk), lean = bnkLean(z), hx = 2 * bw + Math.cos(a) * 24, hy = -21 + Math.sin(a) * 24, cl = Math.cos(lean), sl = Math.sin(lean);
  return { x: z.x + z.facing * s * (hx * cl - hy * sl), y: z.y + s * (hx * sl + hy * cl - 25) };
}
// The Rodeo King's clothes (gearBody, and on the bull: trkRider in js/creatures.js). legs = draw the chaps and boots too.
function trkBody(c, z, tw, fl, legs = true) {
  const W = fl ? '#ffffff' : '', bw = tw / 9;
  if (legs) { tcbLegs(c, z, bw, TRK, fl); trkCape(c, z, tw, fl, 0); }
  if (!fl) {
    c.strokeStyle = TRK.piping; c.lineWidth = 1.1; c.beginPath();   // white piping: the yoke and the cuffs of the pocket flaps
    c.moveTo(-tw, -21.4); c.quadraticCurveTo(-tw * 0.2, -15.6, tw * 0.3, -17.4); c.lineTo(tw, -22.6);
    c.moveTo(tw * 0.42, -12.6); c.lineTo(tw * 0.9, -13.2); c.stroke();
    c.lineWidth = 0.7; c.beginPath(); for (let x = -tw + 1; x < tw * 0.9; x += 1.8) { const y = x < tw * 0.3 ? -21.4 + (x + tw) / (tw * 1.3) * 4.4 : -17.4 - (x - tw * 0.3) / (tw * 0.7) * 5; c.moveTo(x, y + 0.6); c.lineTo(x - 0.5, y + 3.4); } c.stroke();   // its fringe
    c.fillStyle = TRK.piping; c.beginPath(); hmnEll(c, tw * 0.7, -10, 0.8, 0.8, 0); hmnEll(c, tw * 0.74, -6.6, 0.8, 0.8, 0); c.fill();   // pearl snaps
    const ga = c.globalAlpha, t = G.t * 5 + (z.phase || 0);   // rhinestones twinkling all over the shirt
    c.fillStyle = TRK.sparkle; c.beginPath();
    for (let i = 0; i < 8; i++) hmnEll(c, -tw * 0.8 + ((i * 7) % 9) * tw * 0.2, -24 + ((i * 5) % 8) * 2.6, 0.55, 0.55, 0);
    c.fill();
    const j = Math.floor(t) % 8, u = t % 1, sx = -tw * 0.8 + ((j * 7) % 9) * tw * 0.2, sy = -24 + ((j * 5) % 8) * 2.6, r = 2.6 * Math.sin(u * Math.PI);
    c.globalAlpha = ga * 0.9; c.strokeStyle = '#ffffff'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(sx - r, sy); c.lineTo(sx + r, sy); c.moveTo(sx, sy - r); c.lineTo(sx, sy + r); c.stroke(); c.globalAlpha = ga;
  }
  fillRR(c, -tw - 0.6, -5.4, tw * 2 + 1.2, 3.4, 0.8, W || '#1a1418');   // the belt (silver conchos), and the GIANT buckle
  if (!fl) { c.fillStyle = TRK.concho; c.beginPath(); hmnEll(c, -tw * 0.7, -3.7, 0.9, 0.9, 0); hmnEll(c, -tw * 0.15, -3.7, 0.9, 0.9, 0); c.fill(); }
  trkBuckle(c, tw * 0.5, -3.8, bw * 0.8, fl);
}
// A giant oval gold rodeo buckle with a star and a red gem, centred on (x, y), s = its size.
function trkBuckle(c, x, y, s, fl) {
  const W = fl ? '#ffffff' : '';
  c.fillStyle = W || TRK.goldDk; c.beginPath(); hmnEll(c, x, y, 6 * s, 4.6 * s, 0); c.fill();
  c.fillStyle = W || TRK.gold; c.beginPath(); hmnEll(c, x, y, 5 * s, 3.7 * s, 0); c.fill();
  if (fl) return;
  c.fillStyle = TRK.goldLt; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? 1.25 : 3.1) * s; if (i) c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9); else c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9); }
  c.closePath(); c.fill();
  circle(c, x, y + 0.1 * s, 0.95 * s, TRK.gem);
  c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(x - 3.6 * s, y - 2.6 * s, 1.2 * s, 0.8 * s);
}
// His ragged red cape, from his shoulders down his back (torso frame). flow 0..1 = streaming out behind him (riding).
function trkCape(c, z, tw, fl, flow) {
  const W = fl ? '#ffffff' : '', t = G.t * 4 + (z.phase || 0), f = z.dead ? 0 : Math.sin(t) * 1.2, f2 = z.dead ? 0 : Math.sin(t * 1.3 + 1) * 1.4;
  const bx = -tw - 2 - flow * 10, by = 6 - flow * 14;   // where its hem is
  c.fillStyle = W || TRK.cape; c.beginPath();
  c.moveTo(-tw * 0.1, -27.6); c.lineTo(-tw - 1.6, -26.4); c.quadraticCurveTo(-tw - 4 - flow * 6, -14 - flow * 4, bx - 5 + f, by - 2);
  c.lineTo(bx - 3 + f, by + 3); c.lineTo(bx - 0.6 + f2, by - 0.4); c.lineTo(bx + 1.4 + f2, by + 4.6); c.lineTo(bx + 3.6, by + 0.6); c.lineTo(bx + 5.6 + f, by + 3.4);
  c.lineTo(-tw + 2.6, by - 6 + flow * 8); c.lineTo(-tw + 2.2, -20); c.closePath(); c.fill();
  if (fl) return;
  c.fillStyle = TRK.capeDk; c.beginPath(); c.moveTo(-tw + 2.6, by - 6 + flow * 8); c.lineTo(bx + 5.6 + f, by + 3.4); c.lineTo(bx + 3.6, by + 0.6); c.lineTo(-tw + 0.6, by - 7 + flow * 7); c.lineTo(-tw + 1, -20); c.lineTo(-tw + 2.2, -20); c.closePath(); c.fill();   // its lining
  c.strokeStyle = TRK.capeLt; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-tw - 1.6, -25.6); c.quadraticCurveTo(-tw - 3.4 - flow * 5, -15 - flow * 4, bx - 3.4 + f, by - 2.6); c.stroke();
  c.fillStyle = TRK.gold; c.beginPath(); hmnEll(c, tw * 0.15, -26.6, 1.5, 1.5, 0); c.fill();   // a gold clasp
}
// The Rodeo King's head (gearHead and trkRider): grey sideburns, a gold tooth, and the huge white hat with a gold crown band.
function trkHead(c, z, fl) {
  const W = fl ? '#ffffff' : '';
  if (!fl) {
    c.fillStyle = TRK.sideburn; c.beginPath(); c.moveTo(-3.6, -6.4); c.lineTo(-0.6, -6.4); c.lineTo(0.4, 3.6); c.lineTo(-2.2, 6.2); c.lineTo(-3.8, 2); c.closePath(); c.fill();
    c.fillStyle = TRK.tooth; c.fillRect(5, 3, 1.5, 1.6);   // a gold tooth
    c.strokeStyle = 'rgba(40,20,20,0.6)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(6.4, -6.4); c.lineTo(8.6, 0.4); c.stroke();   // a scar
  }
  c.fillStyle = W || TRK.hat; c.beginPath();
  c.moveTo(-8.6, -8.6); c.quadraticCurveTo(-9.8, -20.4, -5.2, -22.2); c.quadraticCurveTo(-1.6, -20, 1.4, -21.6); c.quadraticCurveTo(8.8, -23.6, 9.2, -8.6); c.closePath();   // a tall creased crown
  c.moveTo(-17.6, -14.6); c.quadraticCurveTo(-17, -8, -7, -8.2); c.lineTo(7, -8.2); c.quadraticCurveTo(17.4, -8, 19.6, -14.4);   // a wide brim, curled right up at both ends
  c.quadraticCurveTo(19.8, -5.6, 7.4, -5.4); c.lineTo(-7.4, -5.4); c.quadraticCurveTo(-18.4, -5.6, -17.6, -14.6); c.fill();
  if (!fl) {
    c.fillStyle = TRK.hatDk; c.beginPath(); c.moveTo(-8.6, -8.6); c.quadraticCurveTo(-9.8, -20.4, -5.2, -22.2); c.quadraticCurveTo(-7.2, -15, -6, -8.8); c.closePath();
    c.moveTo(-17.6, -14.6); c.quadraticCurveTo(-18.4, -5.6, -7.4, -5.4); c.lineTo(7.4, -5.4); c.quadraticCurveTo(19.8, -5.6, 19.6, -14.4); c.quadraticCurveTo(18, -6.8, 7, -6.8); c.lineTo(-7, -6.8); c.quadraticCurveTo(-16.4, -7, -17.6, -14.6); c.fill();
    c.fillStyle = TRK.grime; c.beginPath(); hmnEll(c, -3, -17, 2.2, 1.4, 0.4); hmnEll(c, 5.6, -13.6, 1.6, 1.1, 0); hmnEll(c, 13, -7.2, 2, 0.8, 0); c.fill();   // zombie grime
  }
  // the gold crown band: a band with three crown points, a red gem under each
  c.fillStyle = W || TRK.gold; c.beginPath(); c.moveTo(-8.9, -11.6); c.lineTo(-6.6, -11.6); c.lineTo(-5.2, -15.6); c.lineTo(-3.8, -11.6); c.lineTo(-0.6, -11.6); c.lineTo(0.8, -16.2);
  c.lineTo(2.2, -11.6); c.lineTo(4.6, -11.6); c.lineTo(6, -15.4); c.lineTo(7.4, -11.6); c.lineTo(9.2, -11.6); c.lineTo(9.2, -8.8); c.lineTo(-8.9, -8.8); c.closePath(); c.fill();
  if (fl) return;
  c.fillStyle = TRK.goldDk; c.fillRect(-8.9, -9.8, 18.1, 1);
  c.fillStyle = TRK.gem; c.beginPath(); hmnEll(c, -5.2, -10.6, 0.9, 0.9, 0); hmnEll(c, 0.8, -10.8, 1.1, 1.1, 0); hmnEll(c, 6, -10.6, 0.9, 0.9, 0); c.fill();
  c.fillStyle = TRK.goldLt; c.beginPath(); hmnEll(c, -5.2, -15.4, 0.6, 0.6, 0); hmnEll(c, 0.8, -16, 0.7, 0.7, 0); hmnEll(c, 6, -15.2, 0.6, 0.6, 0); c.fill();
}

// COOKIE, the old ranch cook on the radio (story.js talkFace calls this): a battered hat, kind eyes under bushy white
// eyebrows, a big red nose, a HUGE white handlebar moustache, a red bandana, and a cook's apron with barbecue-sauce stains
// over a blue work shirt. talkFace's frame: the face a circle of 10 round (0, 0), the shoulders below y 10 (the picture's
// frame shows about y -14 to 15.6). open = talking.
function drawCookieFace(c, open) {
  fillRR(c, -15, 10, 30, 22, 8, '#4e6e9a');   // the work shirt
  c.fillStyle = '#ece4d2'; c.beginPath(); c.moveTo(-8.6, 32); c.lineTo(-7.6, 11.2); c.lineTo(7.6, 11.2); c.lineTo(8.6, 32); c.closePath();   // the apron's bib and straps
  c.rect(-7.6, 7, 1.8, 5); c.rect(5.8, 7, 1.8, 5); c.fill();
  c.fillStyle = '#d4c8b0'; c.fillRect(-7.6, 11.2, 15.2, 1.1);
  c.fillStyle = 'rgba(160,48,30,0.75)'; c.beginPath(); hmnEll(c, -4.4, 14, 1.9, 1.3, 0.4); hmnEll(c, 4.6, 14.6, 1.4, 1, 0); hmnEll(c, 1, 13.2, 0.7, 0.7, 0); hmnEll(c, -1.4, 15.4, 0.9, 0.6, 0); c.fill();   // sauce stains
  c.fillStyle = '#d0906c'; c.fillRect(-3.5, 6, 7, 4);   // his neck
  c.fillStyle = '#c8382e'; c.beginPath(); c.moveTo(-6, 7.2); c.lineTo(6.2, 7.2); c.lineTo(6, 9.6); c.lineTo(3.2, 9.8); c.lineTo(0.8, 13.6); c.lineTo(-1.4, 9.8); c.lineTo(-6, 9.8); c.closePath(); c.fill();   // the bandana
  c.fillStyle = '#f4e6d4'; c.beginPath(); hmnEll(c, -3.6, 8.5, 0.55, 0.55, 0); hmnEll(c, 3.4, 8.5, 0.55, 0.55, 0); hmnEll(c, 0.9, 11.2, 0.55, 0.55, 0); c.fill();
  circle(c, -9.6, 1.4, 2.3, '#dc9c7c');   // his ear
  circle(c, 0, 0, 10, '#e8aa88');
  c.fillStyle = '#ecebe6'; c.beginPath();   // white sideburns
  c.moveTo(-9.9, -3.6); c.lineTo(-7.8, -3.6); c.quadraticCurveTo(-7.4, 0, -8, 2.6); c.quadraticCurveTo(-9.6, 1.6, -9.9, -3.6);
  c.moveTo(9.9, -3.6); c.lineTo(7.8, -3.6); c.quadraticCurveTo(7.4, 0, 8, 2.6); c.quadraticCurveTo(9.6, 1.6, 9.9, -3.6); c.fill();
  c.fillStyle = 'rgba(240,110,100,.35)'; c.beginPath(); hmnEll(c, -5.8, 3.4, 2, 1.5, 0); hmnEll(c, 5.8, 3.4, 2, 1.5, 0); c.fill();   // rosy cheeks
  for (const ex of [-3.4, 3.4]) { circle(c, ex, -0.8, 1.6, '#1d1d24'); circle(c, ex + 0.5, -1.4, 0.55, '#ffffff'); }   // kind eyes, crinkled at the corners
  c.strokeStyle = '#b8765c'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-5.6, -1.4); c.lineTo(-6.8, -2.2); c.moveTo(-5.6, -0.2); c.lineTo(-6.8, 0.2); c.moveTo(5.6, -1.4); c.lineTo(6.8, -2.2); c.moveTo(5.6, -0.2); c.lineTo(6.8, 0.2); c.stroke();
  c.fillStyle = '#f4f2ee'; c.beginPath(); c.moveTo(-6, -4); c.quadraticCurveTo(-3.4, -5.8, -1, -3.8); c.lineTo(-1.4, -2.9); c.quadraticCurveTo(-3.6, -4, -6.2, -2.9); c.closePath();   // bushy white eyebrows
  c.moveTo(6, -4); c.quadraticCurveTo(3.4, -5.8, 1, -3.8); c.lineTo(1.4, -2.9); c.quadraticCurveTo(3.6, -4, 6.2, -2.9); c.closePath(); c.fill();
  if (open) { c.fillStyle = '#6a1e22'; c.beginPath(); c.ellipse(0, 6.4, 2.4, 1.9, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = '#e88a8a'; c.beginPath(); c.ellipse(0, 7.3, 1.3, 0.7, 0, 0, Math.PI * 2); c.fill(); }   // his mouth, under the moustache
  else { c.strokeStyle = '#7a3a2a'; c.lineWidth = 1; c.lineCap = 'round'; c.beginPath(); c.arc(0, 4.4, 2.6, 0.25 * Math.PI, 0.75 * Math.PI); c.stroke(); c.lineCap = 'butt'; }
  circle(c, 0.3, 1.9, 2.4, '#d8786a'); circle(c, -0.4, 1.1, 0.8, 'rgba(255,255,255,0.55)');   // a big red nose
  c.fillStyle = '#f4f2ee'; c.beginPath();   // the HUGE white handlebar moustache, its ends curled up
  c.moveTo(0, 3.4); c.quadraticCurveTo(-3, 2.4, -6.2, 3.8); c.quadraticCurveTo(-8.8, 4.8, -9.8, 2.6); c.quadraticCurveTo(-10.2, 0.6, -8.6, 0.4); c.quadraticCurveTo(-7.8, 0.8, -8.2, 1.8);
  c.quadraticCurveTo(-8.4, 2.6, -6.8, 2.4); c.quadraticCurveTo(-3.4, 1.4, 0, 2.4);
  c.quadraticCurveTo(3.4, 1.4, 6.8, 2.4); c.quadraticCurveTo(8.4, 2.6, 8.2, 1.8); c.quadraticCurveTo(7.8, 0.8, 8.6, 0.4); c.quadraticCurveTo(10.2, 0.6, 9.8, 2.6);
  c.quadraticCurveTo(8.8, 4.8, 6.2, 3.8); c.quadraticCurveTo(3, 2.4, 0, 3.4); c.closePath(); c.fill();
  c.strokeStyle = '#c8c4bc'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-1.6, 3); c.lineTo(-5, 3.4); c.moveTo(1.6, 3); c.lineTo(5, 3.4); c.moveTo(-3.2, 2.3); c.lineTo(-6.4, 3); c.moveTo(3.2, 2.3); c.lineTo(6.4, 3); c.stroke();
  // his battered old hat: a dented crown with a patch, a band, a brim with a bent edge
  c.fillStyle = '#8a6a44'; c.beginPath(); c.moveTo(-8, -5.6); c.quadraticCurveTo(-8.6, -12.4, -4.4, -12.8); c.quadraticCurveTo(-1, -11.2, 1.6, -12.4); c.quadraticCurveTo(7.6, -13.2, 8.2, -5.6); c.closePath(); c.fill();
  c.fillStyle = '#6a4e30'; c.beginPath(); c.moveTo(-8, -5.6); c.quadraticCurveTo(-8.6, -12.4, -4.4, -12.8); c.quadraticCurveTo(-6.2, -9.4, -5.6, -5.6); c.closePath(); c.fill();
  c.fillStyle = '#3a2818'; c.fillRect(-8.3, -7.8, 16.8, 2);
  c.fillStyle = '#a8865a'; c.fillRect(2.6, -11.6, 3.2, 2.6); c.strokeStyle = '#efe2c4'; c.lineWidth = 0.4; c.strokeRect(2.8, -11.4, 2.8, 2.2);   // a patch
  c.fillStyle = '#7a5a38'; c.beginPath(); c.moveTo(-15.4, -8.6); c.quadraticCurveTo(-14.2, -5.2, -6, -5.6); c.lineTo(6, -5.6); c.quadraticCurveTo(14.6, -5.2, 15.6, -8.2);
  c.quadraticCurveTo(15.2, -3.4, 6, -3.6); c.lineTo(-6, -3.6); c.quadraticCurveTo(-15.2, -3.6, -15.4, -8.6); c.fill();
  c.strokeStyle = '#a8865a'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-13, -5.8); c.quadraticCurveTo(0, -5, 13.4, -5.8); c.stroke();
}

// ---- v0.43 ARMORED ZOMBIES: the Steel Shield Zombie, the Body Armor Soldier, the Firefighter Zombie, the Knight Zombie and
// the Shield Generator Zombie (stats in ZTYPES in js/zombies.js, what stops them in js/armor.js). All humanoid (gear): drawn
// on top of drawZombie's plain zombie through gearBody / gearHead / gearArm / gearHand (frames as described there). The
// armor's strength is z.shield: armK = the share left (a Wi-Fi guest gets the share with maxShield 1), and the armor wears
// as it goes down (cracks, dents, then pieces missing). Everything is drawn white while the zombie flashes on a hit (fl), and
// a hit on the armor (z.shieldFlash) makes it shine. drawRiotShield skips them (ARM_TYPES). No gradients made per frame (the
// generator's glow is mcGlow: made once), colours made once per look.
const ARM_TYPES = Object.assign(Object.create(null), { steelshield: 1, armorvest: 1, fireman: 1, knight: 1, shieldgen: 1 });
const armK = z => (z.maxShield > 0 ? clamp((z.shield || 0) / z.maxShield, 0, 1) : 1);   // the armor left: 1 = whole, 0 = gone
// Into leg i's frame (0 = the far leg, 1 = the near one) from the body's frame, like hmnBoots: x across the leg (+ = forwards),
// y down it (the knee about 10, drawZombie's foot 19-24). armLegOut undoes it.
function armLegIn(c, z, bw, i) {
  const walk = z.dead ? 0 : Math.sin(z.walkT), la = (i ? -walk : walk) * 0.45 - bnkLean(z);
  c.translate((i ? 3 : -3) * bw, -1); c.rotate(la); return la;
}
function armLegOut(c, bw, i, la) { c.rotate(-la); c.translate((i ? -3 : 3) * bw, 1); }
// The far arm's frame (drawZombie draws it behind the body: only x > the body's front shows), for gloves and plates on it.
const armFarA = z => -0.04 + Math.sin(z.walkT + 1) * 0.08 - bnkAtk(z) * 0.9;
// A thin crack (a list of x, y points), dark.
function armCrack(c, pts, col) {
  c.strokeStyle = col; c.lineWidth = 0.8; c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.stroke();
}
// A wisp of smoke rising off it now and then (worked out from the time, no particles): from (x, y), in the current frame.
function armWisp(c, z, x, y, col, k) {
  const t = G.t * 0.5 + z.phase, u = t % 1;
  if (z.dead || Math.floor(t) % 3 === 1) return;
  const ga = c.globalAlpha; c.fillStyle = col; c.beginPath();
  for (let i = 0; i < 3; i++) { const v = (u + i * 0.3) % 1, r = (1.2 + v * 3) * k; hmnEll(c, x - v * 6 + Math.sin(v * 7 + z.phase + i) * 2, y - v * 24 * k, r, r * 0.8, 0); }
  c.globalAlpha = ga * 0.22 * (1 - u * 0.5); c.fill(); c.globalAlpha = ga;
}

// ---- the STEEL SHIELD ZOMBIE: a big zombie worker in a knitted beanie and a heavy work jacket, holding a huge riveted steel
// plate in front of him (knees to over his head): hazard stripes along the bottom, a reinforcing band, a narrow viewing slot,
// dents, scratches and bullet pocks. It never breaks (always drawn, whatever z.shield says).
const ARM_SS = { steel: '#59606a', dk: '#3c4149', lt: '#8f97a2', rim: '#25292f', rivet: '#1f2328', rivetLt: '#b9c1ca', slot: '#08090b', band: '#4a5059',
  hazard: '#f0c020', hazardDk: '#1c1c20', scratch: 'rgba(220,228,238,0.5)', dent: 'rgba(12,14,18,0.42)', pock: '#c4ccd6',
  beanie: '#2f3546', beanieDk: '#222733', beanieLt: '#4a5570', boot: '#57402c', bootFar: '#3a2a1e', bootLt: '#80603f', glove: '#7a5a3a', patch: '#6a5a44' };
function armSteelBody(c, z, tw, fl) {
  const bw = tw / 9, K = bnkCols(z.shirt, z.skin, z.pants), P = ARM_SS;
  hmnBoots(c, z, bw, P.boot, P.bootFar, P.bootLt, false, fl);
  if (fl) return;
  // a heavy work jacket (closed over drawZombie's torn shirt), a grubby T-shirt at the neck, a dark collar, a waistband, a pocket
  // flap, a patch with stitches on the back
  c.fillStyle = z.shirt; c.fillRect(-tw * 0.05, -18, tw * 0.75, 10);
  c.fillStyle = '#b8b2a2'; c.beginPath(); c.moveTo(-tw * 0.1, -26.4); c.lineTo(tw * 0.5, -26.4); c.lineTo(tw * 0.2, -21.6); c.closePath(); c.fill();
  c.fillStyle = K.suitDk2; c.beginPath();
  c.moveTo(-tw * 0.7, -26.6); c.lineTo(tw * 0.6, -26.6); c.lineTo(tw * 0.3, -23.4); c.lineTo(-tw * 0.45, -23.8); c.closePath();
  c.rect(-tw, -4.4, tw * 2, 3.2); c.rect(tw * 0.22, -19.6, tw * 0.62, 1.8);
  c.fill();
  c.fillStyle = K.suitLt; c.beginPath(); c.rect(tw * 0.22, -17.8, tw * 0.62, 0.8); c.rect(tw * 0.82, -26, 0.9, 21.6); c.fill();   // the pocket's edge, the zip
  c.fillStyle = P.patch; c.fillRect(-tw * 0.85, -20, tw * 0.5, 5.2);
  c.strokeStyle = K.suitLt; c.lineWidth = 0.5; c.beginPath(); for (let x = -tw * 0.85 + 1; x < -tw * 0.35; x += 1.4) { c.moveTo(x, -19.6); c.lineTo(x + 0.6, -19.6); c.moveTo(x, -14.6); c.lineTo(x + 0.6, -14.6); } c.stroke();   // its stitches
}
// In the head's frame (gearHead): a knitted beanie with a turned-up cuff, and stubble.
function armBeanie(c, z, fl) {
  const W = fl ? '#ffffff' : '', P = ARM_SS;
  if (!fl) { c.fillStyle = 'rgba(30,26,24,0.4)'; c.beginPath(); for (let i = 0; i < 6; i++) hmnEll(c, 0.6 + i * 1.5, 7.6 + (i % 2) * 0.8, 0.45, 0.45, 0); c.fill(); }   // stubble
  c.fillStyle = W || P.beanie; c.beginPath(); c.moveTo(-9.8, -5.6); c.quadraticCurveTo(-10.6, -16.4, -0.6, -16.8); c.quadraticCurveTo(10, -16.6, 10.6, -6.4); c.closePath(); c.fill();
  bnkFillRR(c, -10.4, -8.6, 21.4, 4.6, 1.8, W || P.beanieDk);   // the cuff
  if (fl) return;
  c.strokeStyle = P.beanieDk; c.lineWidth = 0.7; c.beginPath();
  for (let x = -7.5; x < 9; x += 2.4) { c.moveTo(x, -8.6); c.lineTo(x * 0.85, -15); }   // the knitted ribs
  c.stroke();
  c.strokeStyle = P.beanieLt; c.lineWidth = 0.6; c.beginPath();
  for (let x = -9; x < 10.5; x += 1.6) { c.moveTo(x, -8); c.lineTo(x, -4.6); }
  c.moveTo(-6.6, -13.4); c.quadraticCurveTo(-2, -15.8, 3, -15.2); c.stroke();
}
// The steel shield (gearHand: the torso's frame), held by the near hand at its back, upright, shoved forwards when it attacks.
function armSteelShield(c, z, bw, a, fl) {
  const P = ARM_SS, atk = bnkAtk(z), hx = 2 * bw + Math.cos(a) * 24, hy = -21 + Math.sin(a) * 24;
  c.save(); c.translate(hx + atk * 7, hy + atk * 1.5); c.rotate(-bnkLean(z) + atk * 0.1);
  const x0 = -9, y0 = -41, w = 17, h = 66, x1 = x0 + w, y1 = y0 + h;
  if (fl) { fillRR(c, x0, y0, w, h, 3, '#ffffff'); c.restore(); return; }
  fillRR(c, x0, y0, w, h, 3, P.rim);   // the thick rim
  c.fillStyle = P.steel; c.fillRect(x0 + 1.4, y0 + 1.4, w - 2.8, h - 2.8);
  c.fillStyle = P.lt; c.beginPath(); c.rect(x0 + 1.4, y0 + 1.4, 1.3, h - 2.8); c.rect(x0 + 1.4, y0 + 1.4, w - 2.8, 1.1); c.rect(x0 + 1.4, 1.6, w - 2.8, 0.8); c.fill();   // lit edges
  c.fillStyle = P.dk; c.beginPath(); c.rect(x1 - 2.7, y0 + 1.4, 1.3, h - 2.8); c.rect(x0 + 1.4, -3, w - 2.8, 4.6); c.fill();   // the shaded edge, the band across it
  // hazard stripes along the bottom
  c.save(); c.beginPath(); c.rect(x0 + 1.4, y1 - 8.6, w - 2.8, 6.2); c.clip();
  c.fillStyle = P.hazard; c.fillRect(x0, y1 - 9, w, 7);
  c.fillStyle = P.hazardDk; c.beginPath();
  for (let x = x0 - 6; x < x1; x += 4.6) { c.moveTo(x, y1 - 2.4); c.lineTo(x + 2.3, y1 - 2.4); c.lineTo(x + 8.5, y1 - 8.6); c.lineTo(x + 6.2, y1 - 8.6); c.closePath(); }
  c.fill(); c.restore();
  // the viewing slot (a glint of light on its lower lip)
  fillRR(c, x0 + 2, -27.4, w - 4, 4.8, 1.4, P.rim);
  c.fillStyle = P.slot; c.fillRect(x0 + 3, -26.4, w - 6, 2.8);
  c.fillStyle = P.lt; c.fillRect(x0 + 3, -23.8, w - 6, 0.7);
  // dents (dark, lit underneath), bullet pocks and scratches
  c.fillStyle = P.dent; c.beginPath(); hmnEll(c, x0 + 9.4, -13, 2.6, 1.9, 0.3); hmnEll(c, x0 + 5, 8.6, 2.2, 1.6, -0.2); hmnEll(c, x0 + 7.4, -34.4, 1.5, 1.1, 0); c.fill();
  c.strokeStyle = P.scratch; c.lineWidth = 0.6; c.beginPath();
  c.moveTo(x0 + 7.2, -11.2); c.quadraticCurveTo(x0 + 9.6, -10.2, x0 + 11.8, -11.8);   // the dents' lit lower edges
  c.moveTo(x0 + 3.2, 10); c.quadraticCurveTo(x0 + 5, 10.8, x0 + 7, 9.8);
  c.moveTo(x0 + 3.6, -19.4); c.lineTo(x0 + 8.4, -16.6); c.moveTo(x0 + 6, 14.6); c.lineTo(x0 + 11.4, 12.8); c.moveTo(x0 + 9, 4.6); c.lineTo(x0 + 12, 7);   // scratches
  c.stroke();
  c.fillStyle = P.pock; c.beginPath(); hmnEll(c, x0 + 4.4, -15.6, 1.1, 1.1, 0); hmnEll(c, x0 + 10.6, 3.4, 1, 1, 0); hmnEll(c, x0 + 4.8, -36.2, 0.9, 0.9, 0); hmnEll(c, x0 + 10.2, 17.2, 1, 1, 0); c.fill();
  c.fillStyle = P.rivet; c.beginPath(); hmnEll(c, x0 + 4.4, -15.6, 0.45, 0.45, 0); hmnEll(c, x0 + 10.6, 3.4, 0.4, 0.4, 0); hmnEll(c, x0 + 4.8, -36.2, 0.4, 0.4, 0); hmnEll(c, x0 + 10.2, 17.2, 0.4, 0.4, 0);
  for (let y = y0 + 4; y < y1 - 9; y += 6.6) { hmnEll(c, x0 + 2.9, y, 0.85, 0.85, 0); hmnEll(c, x1 - 2.9, y, 0.85, 0.85, 0); }   // rivets down both edges
  hmnEll(c, x0 + w / 2, -0.8, 0.85, 0.85, 0); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.13)'; c.beginPath(); c.moveTo(x0 + 3, y0 + 18); c.lineTo(x0 + 7, y0 + 8); c.lineTo(x0 + 9.4, y0 + 8); c.lineTo(x0 + 5.4, y0 + 18); c.closePath(); c.fill();   // a shine
  if (z.shieldFlash > 0) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(x0, y0, w, h); }   // CLANG
  c.restore();
}

// ---- the BODY ARMOR SOLDIER: an army zombie in a bulky olive plate carrier (pouches, webbing, a padded collar and a radio on
// its back with a whippy antenna), a tan combat helmet with rails, a night-vision mount and a chinstrap, black knee and elbow
// pads, fingerless gloves and tan boots. Its armor (z.shield) wears: under 2/3 the vest is dented and cracked and a pouch flap
// hangs open; under 1/3 the fabric is torn off the front plate (the white ceramic shows, cracked), a pouch is gone and a
// strap hangs loose; at 0 the front is torn open and hangs off the belt, the camo shirt and the rotten chest under it.
const ARM_AV = { vest: '#59633b', vestDk: '#414a2a', vestLt: '#7a865a', web: '#363e22', pouch: '#68734a', pouchDk: '#4a5332', pad: '#26282a', padFar: '#18191b', padLt: '#4c5054',
  boot: '#a08a5e', bootFar: '#76664a', bootLt: '#c6b080', glove: '#232426', ceramic: '#e4dfd2', ceramicDk: '#b8b2a2', crack: 'rgba(18,22,10,0.9)', radio: '#2c302c', ant: '#1c1e1e',
  helm: '#9a8a5c', helmDk: '#74663f', helmLt: '#c2b282', mount: '#1e1f21', strap: '#202220', camo: 'rgba(40,46,24,0.45)', camo2: 'rgba(150,140,90,0.35)' };
function armVestBody(c, z, tw, fl) {
  const bw = tw / 9, W = fl ? '#ffffff' : '', k = armK(z), P = ARM_AV, hit = !fl && z.shieldFlash > 0 && k > 0;
  hmnBoots(c, z, bw, P.boot, P.bootFar, P.bootLt, false, fl);
  for (let i = 0; i < 2; i++) {   // knee pads
    const la = armLegIn(c, z, bw, i);
    bnkFillRR(c, 0.4 * bw - 0.6, 7.2, 3.1 * bw + 2.6, 7.2, 2.4, W || (i ? P.pad : P.padFar));
    if (i && !fl) { c.fillStyle = P.padLt; c.fillRect(3.5 * bw + 0.5, 8.6, 0.9, 4.4); }
    armLegOut(c, bw, i, la);
  }
  // the radio on its back, and its antenna whipping about as it walks
  bnkFillRR(c, -tw - 6.2, -25.4, 5, 10, 1.4, W || P.radio);
  if (!fl) {
    const sw = z.dead ? 0.6 : Math.sin(z.walkT * 2 + z.phase) * 0.12;
    c.strokeStyle = P.ant; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-tw - 5, -25.4); c.quadraticCurveTo(-tw - 6 - sw * 20, -36, -tw - 10 - sw * 40, -45); c.stroke();
    c.fillStyle = '#d8402f'; c.fillRect(-tw - 3.4, -23.6, 1.4, 1.4);
  }
  if (k > 0) {
    // the plate carrier: bulky (wider than the body), a padded collar and shoulder pad
    bnkFillRR(c, -tw - 2.8, -28, tw * 2 + 6.4, 25.4, 3.6, W || P.vest);
    if (fl) { armVestFarGlove(c, z, bw, W); return; }
    c.fillStyle = P.vestDk; c.beginPath(); c.rect(-tw - 2.2, -27, tw * 0.62, 23.4); c.rect(-tw - 2.8, -6.4, tw * 2 + 6.4, 2.6); c.fill();   // the back panel in shade, the bottom edge
    c.fillStyle = P.web; c.beginPath(); for (const y of [-22.6, -19.6, -16.6]) c.rect(-tw * 0.25, y, tw * 1.25 + 3.2, 1);   // webbing rows
    for (let x = -tw * 0.25 + 2; x < tw + 3; x += 3.2) c.rect(x, -22.6, 0.7, 7);
    c.fill();
    const flap = k < 0.66 && !z.dead ? 0.5 + Math.sin(G.t * 4 + z.phase) * 0.15 : 0;   // a pouch flap hanging open
    for (let j = 0; j < 2; j++) {   // two magazine pouches on the front
      if (j === 1 && k < 0.33) { c.fillStyle = P.web; c.fillRect(tw * 0.62, -12.6, 4.2, 1.6); continue; }   // torn off: a stub of webbing left
      const px = j ? tw * 0.62 : tw * 0.02;
      bnkFillRR(c, px, -12.6, 4.4, 8, 1.2, P.pouch);
      c.fillStyle = P.pouchDk; c.fillRect(px, -6, 4.4, 1.2);
      if (j === 0 && flap) { c.save(); c.translate(px + 4.4, -12.6); c.rotate(flap); c.fillRect(-4.4, -0.2, 4.6, 2.4); c.restore(); }
      else c.fillRect(px, -12.6, 4.4, 2.4);
    }
    c.fillStyle = P.vestLt; c.beginPath(); c.rect(tw * 0.18, -26, 4.8, 2.4); c.rect(-tw - 2.2, -27.4, tw * 2 + 4, 0.9); c.fill();   // a blank patch, the lit top edge
    bnkFillRR(c, -tw - 1.8, -30.6, tw * 2 + 2.4, 4.4, 2, P.vestDk);   // the padded collar
    if (k < 0.66) {   // dented and cracked
      c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); hmnEll(c, -tw * 0.45, -20.4, 2.4, 1.8, 0.3); hmnEll(c, tw + 1.2, -14.6, 1.8, 1.4, 0); c.fill();
      armCrack(c, [-tw * 0.45, -20.4, -tw * 0.15, -17.6, -tw * 0.4, -15.4, -tw * 0.05, -13.4], P.crack);
      armCrack(c, [-tw * 0.45, -20.4, -tw - 1.6, -23.4], P.crack); armCrack(c, [tw + 1.2, -14.6, tw + 3.2, -16.6], P.crack);
    }
    if (k < 0.33) {   // the fabric torn off the side plate: white ceramic, cracked
      c.fillStyle = P.ceramic; c.beginPath(); c.moveTo(-tw - 1.4, -25.6); c.lineTo(-tw * 0.4, -26.4); c.lineTo(-tw * 0.05, -23); c.lineTo(0.4, -17); c.lineTo(-tw * 0.3, -13.8); c.lineTo(-tw * 0.75, -15.6); c.lineTo(-tw - 1.6, -19); c.closePath(); c.fill();
      armCrack(c, [-tw - 0.6, -24.4, -tw * 0.6, -21, -tw * 0.7, -18, -tw * 0.25, -15.4], P.ceramicDk);
      armCrack(c, [-tw * 0.6, -21, -tw * 0.1, -22.4], P.ceramicDk);
      c.strokeStyle = P.vestDk; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-tw - 2.4, -8); c.quadraticCurveTo(-tw - 4.4, -1, -tw - 3 + (z.dead ? 1 : Math.sin(G.t * 3 + z.phase) * 1.4), 5); c.stroke();   // a loose strap
    }
    if (hit) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); bnkRR(c, -tw - 2.8, -28, tw * 2 + 6.4, 25.4, 3.6); c.fill(); }   // a hit on the plate
  } else {
    // torn open: the camo shirt with a rip and the rotten chest, the back panel's ragged remains, the front hanging off the belt
    if (!fl) {
      c.fillStyle = P.camo; c.beginPath(); hmnEll(c, -tw * 0.4, -20, 3.4, 2, 0.4); hmnEll(c, tw * 0.5, -10, 3, 1.8, -0.3); hmnEll(c, -tw * 0.1, -6, 2.4, 1.6, 0); c.fill();
      c.fillStyle = P.camo2; c.beginPath(); hmnEll(c, tw * 0.3, -21, 2.4, 1.6, 0.2); hmnEll(c, -tw * 0.6, -11, 2.2, 1.4, 0); c.fill();
      c.fillStyle = z.skin; c.beginPath(); c.moveTo(-tw * 0.05, -16.4); c.lineTo(tw * 0.7, -17.6); c.lineTo(tw + 0.6, -12.4); c.lineTo(tw * 0.6, -7.4); c.lineTo(tw * 0.1, -9.4); c.closePath(); c.fill();
      c.strokeStyle = '#e8e0c8'; c.lineWidth = 1; c.beginPath(); c.moveTo(tw * 0.15, -14.4); c.lineTo(tw * 0.85, -14.8); c.moveTo(tw * 0.2, -11.4); c.lineTo(tw * 0.85, -11.6); c.stroke();   // ribs
    }
    c.fillStyle = W || P.vestDk; c.beginPath();   // the back panel, ragged
    c.moveTo(-tw - 2.6, -28); c.lineTo(-tw * 0.2, -28); c.lineTo(-tw * 0.4, -23); c.lineTo(-tw * 0.15, -19); c.lineTo(-tw * 0.55, -14.5); c.lineTo(-tw * 0.3, -9); c.lineTo(-tw * 0.7, -4); c.lineTo(-tw - 2.6, -4.4); c.closePath();
    c.rect(-tw * 0.3, -29.4, tw * 0.9, 2.6);   // a shoulder strap
    c.fill();
    c.save(); c.translate(tw * 0.9, -6); c.rotate(-0.25 + (z.dead ? 0.5 : Math.sin(G.t * 2.6 + z.phase) * 0.16));   // the front panel hanging off the belt
    if (!fl) { c.strokeStyle = P.web; c.lineWidth = 1.8; c.beginPath(); c.moveTo(0, -0.5); c.lineTo(0.5, 2.5); c.stroke(); }
    c.fillStyle = W || P.vest; c.beginPath(); c.moveTo(-2, 2); c.lineTo(6, 2); c.lineTo(7, 14); c.lineTo(5, 12.6); c.lineTo(3, 15); c.lineTo(0.6, 12.8); c.lineTo(-2.4, 14.4); c.closePath(); c.fill();
    if (!fl) { c.fillStyle = P.ceramic; c.beginPath(); c.moveTo(-0.6, 4); c.lineTo(4.6, 4); c.lineTo(5, 9); c.lineTo(2, 7.6); c.lineTo(-0.8, 9.6); c.closePath(); c.fill(); armCrack(c, [1, 4.4, 2.4, 7], P.ceramicDk); }
    c.restore();
  }
  armVestFarGlove(c, z, bw, W);
}
function armVestFarGlove(c, z, bw, W) {   // a fingerless glove on the far hand
  const fa = armFarA(z);
  c.translate(-bw, -21); c.rotate(fa);
  bnkFillRR(c, 18.6, -3.1 * bw, 5.4, 6.2 * bw, 2, W || ARM_AV.padFar);
  c.rotate(-fa); c.translate(bw, 21);
}
// In the head's frame (gearHead): the helmet down over the back of the head, cut away over the ear, a chinstrap, rails, a
// night-vision mount on the front, a couple of darker blotches; scratched and dented once the vest is gone.
function armVestHelmet(c, z, fl) {
  const W = fl ? '#ffffff' : '', P = ARM_AV, k = armK(z);
  if (!fl) { c.strokeStyle = P.strap; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-3.4, -4.6); c.quadraticCurveTo(-1.6, 9.4, 7, 7.8); c.stroke(); }   // the chinstrap
  c.fillStyle = W || P.helm; c.beginPath();
  c.moveTo(-11.2, 2); c.quadraticCurveTo(-12.6, -12.4, -1.4, -15.6); c.quadraticCurveTo(10.8, -15.8, 12.6, -6.6); c.lineTo(11.8, -5.2);
  c.lineTo(3, -5.8); c.quadraticCurveTo(-1.6, -5.4, -3.2, -1.8); c.lineTo(-6.4, 2.6); c.closePath(); c.fill();
  if (fl) return;
  c.fillStyle = P.helmDk; c.beginPath(); c.moveTo(-11.2, 2); c.quadraticCurveTo(-12.6, -12.4, -1.4, -15.6); c.quadraticCurveTo(-8.6, -10, -7, 1.8); c.closePath();   // shade at the back
  c.rect(-3.2, -6.4, 15, 1.1);   // the rim
  c.fill();
  c.fillStyle = 'rgba(70,60,34,0.4)'; c.beginPath(); hmnEll(c, 2.6, -11.4, 2.8, 1.6, 0.2); hmnEll(c, -6.4, -7, 2, 1.4, 0.6); c.fill();   // blotches
  c.fillStyle = P.mount; c.beginPath(); c.rect(-8.6, -9.6, 12.4, 1.5);   // the side rail
  bnkRR(c, 6.8, -15.8, 4.6, 4.6, 1); c.rect(10.6, -13.4, 2.4, 1.6); c.fill();   // the night-vision mount
  c.fillStyle = P.helmLt; c.beginPath(); hmnEll(c, -1.4, -13.2, 4.4, 1.3, -0.15); c.fill();   // shine
  if (k <= 0.33) armCrack(c, [-4, -14.6, -2.6, -11.6, -4, -9.8], 'rgba(30,26,14,0.9)');
}
// The near arm (gearHand): an elbow pad and a fingerless glove.
function armVestArm(c, z, bw, a, fl) {
  const P = ARM_AV, W = fl ? '#ffffff' : '';
  c.translate(2 * bw, -21); c.rotate(a);
  bnkFillRR(c, 6.8, -3.9 * bw, 5.6, 7.8 * bw, 2.2, W || P.pad);
  bnkFillRR(c, 18.2, -3.3 * bw, 6, 6.6 * bw, 2.2, W || P.glove);
  if (!fl) { c.fillStyle = P.padLt; c.fillRect(7.6, -3.2 * bw, 4, 0.9); }
  c.rotate(-a); c.translate(-2 * bw, 21);
}

// ---- the FIREFIGHTER ZOMBIE: a long tan turnout coat and baggy trousers with lime-and-silver reflective bands, black
// rubber boots, black clasps, a breathing mask hanging at his chest, a red helmet with a long tail and a plain white shield
// badge on its front, leather gloves and a FIRE AXE: held up in front of him, swung back over his head and CHOPPED down at
// your walls. Fireproof: sooty all over, and now and then a wisp of smoke curls off his shoulders.
const ARM_FF = { band: '#d4ee3a', silver: '#eef2f4', clasp: '#1c1c20', claspLt: '#9aa0a8', boot: '#1d1d21', bootFar: '#121215', bootLt: '#3e3e46',
  helm: '#c4262a', helmDk: '#86171a', helmLt: '#f2665c', badge: '#f2e8d2', badgeDk: '#c4262a', soot: 'rgba(22,18,16,0.4)', smoke: '#6e6a66',
  mask: '#1c1d20', maskLt: '#44464c', lens: '#9cc4d2', glove: '#6e5434', gloveDk: '#4a3820', haft: '#e2b63c', haftDk: '#a67c1c', head: '#c8282a', headDk: '#7e1416', edge: '#e6eaf0' };
const ARM_FF_SOOT = [-0.55, -21, 2.6, 1.6, 0.3, 0.5, -8, 3, 1.8, -0.2, -0.2, -13, 1.8, 1.2, 0, 0.7, 2.5, 2.2, 1.4, 0.4, -0.8, 5, 2.4, 1.4, 0];   // x (x tw), y, rx, ry, angle
function armFireBody(c, z, tw, fl) {
  const bw = tw / 9, W = fl ? '#ffffff' : '', P = ARM_FF, K = bnkCols(z.shirt, z.skin, z.pants);
  hmnBoots(c, z, bw, P.boot, P.bootFar, P.bootLt, false, fl);
  for (let i = 0; i < 2; i++) {   // baggy turnout trousers over the boot tops, a reflective band below the knee
    const la = armLegIn(c, z, bw, i), x0 = -3.5 * bw - 1, x1 = 3.5 * bw + 1;
    c.fillStyle = W || (i ? z.shirt : K.suitDk); c.beginPath(); c.moveTo(x0, 0); c.lineTo(x1, 0); c.lineTo(x1 + 0.7, 15.8); c.lineTo(x0 - 0.7, 15.8); c.closePath(); c.fill();
    if (!fl) { c.fillStyle = i ? P.band : K.suitDk2; c.fillRect(x0 - 0.5, 11, x1 - x0 + 1, 2.8); if (i) { c.fillStyle = P.silver; c.fillRect(x0 - 0.5, 11.9, x1 - x0 + 1, 1); } }
    armLegOut(c, bw, i, la);
  }
  // the long coat, flaring out to its hem over the thighs
  c.fillStyle = W || z.shirt; c.beginPath(); c.moveTo(-tw - 1.4, -27); c.lineTo(tw + 1.4, -27); c.lineTo(tw + 2.8, 8.4); c.lineTo(-tw - 2.8, 8.8); c.closePath(); c.fill();
  if (!fl) {
    c.fillStyle = K.suitDk; c.beginPath(); c.moveTo(-tw - 1.4, -27); c.lineTo(-tw * 0.45, -27); c.lineTo(-tw * 0.5, 8.6); c.lineTo(-tw - 2.8, 8.8); c.closePath(); c.fill();   // shade at the back
    c.fillStyle = P.band; c.beginPath(); c.rect(-tw - 1.6, -15.4, tw * 2 + 3.2, 3.2); c.rect(-tw - 2.6, 3, tw * 2 + 5.4, 3.2); c.fill();   // reflective bands round the chest and the hem
    c.fillStyle = P.silver; c.beginPath(); c.rect(-tw - 1.6, -14.3, tw * 2 + 3.2, 1); c.rect(-tw - 2.6, 4.1, tw * 2 + 5.4, 1); c.fill();
    c.fillStyle = P.clasp; c.beginPath(); for (const y of [-22, -9.4, -1.4]) c.rect(tw - 1.6, y, 3.6, 1.6); c.fill();   // the clasps
    c.fillStyle = P.claspLt; c.beginPath(); for (const y of [-22, -9.4, -1.4]) c.rect(tw + 0.8, y + 0.4, 1, 0.8); c.fill();
    c.fillStyle = K.suitDk2; c.beginPath(); c.moveTo(-tw * 0.8, -26.6); c.lineTo(-tw * 0.7, -31); c.lineTo(tw * 0.4, -30); c.lineTo(tw * 0.55, -26.4); c.closePath(); c.fill();   // the collar, turned up
    c.fillStyle = P.soot; c.beginPath(); for (let i = 0; i < ARM_FF_SOOT.length; i += 5) hmnEll(c, ARM_FF_SOOT[i] * tw, ARM_FF_SOOT[i + 1], ARM_FF_SOOT[i + 2], ARM_FF_SOOT[i + 3], ARM_FF_SOOT[i + 4]); c.fill();
    // the breathing mask hanging at his chest on its strap
    c.strokeStyle = P.mask; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-tw * 0.3, -27); c.quadraticCurveTo(tw * 0.1, -12, tw + 1, -13.6); c.stroke();
    c.fillStyle = P.mask; c.beginPath(); hmnEll(c, tw + 2.2, -10.4, 3.2, 4.4, 0.15); c.fill();
    c.fillStyle = P.lens; c.beginPath(); hmnEll(c, tw + 2.7, -11.8, 2.1, 2, 0); c.fill();
    circle(c, tw + 3, -7, 1.5, P.maskLt);
  }
  const fa = armFarA(z);   // the far hand's leather glove
  c.translate(-bw, -21); c.rotate(fa);
  bnkFillRR(c, 13, -3.8 * bw, 6, 7.6 * bw, 2.4, W || K.suitDk); bnkFillRR(c, 18.4, -3.4 * bw, 6.8, 6.8 * bw, 2.6, W || P.gloveDk);
  c.rotate(-fa); c.translate(bw, 21);
  armWisp(c, z, -tw * 0.4, -30, P.smoke, 1);
}
// In the head's frame (gearHead): soot on his face, the helmet: a long tail at the back, a high dome with a comb, and the
// shield badge standing up on its front.
function armFireHelmet(c, z, fl) {
  const W = fl ? '#ffffff' : '', P = ARM_FF;
  if (!fl) { c.fillStyle = P.soot; c.beginPath(); hmnEll(c, 6.4, 2.4, 2.6, 1.6, 0.2); hmnEll(c, -1, 4.6, 2, 1.4, 0); hmnEll(c, 2.6, -5.4, 1.8, 1, 0); c.fill(); }
  c.fillStyle = W || P.helmDk; c.beginPath();   // the brim: short at the front, a long tail at the back
  c.moveTo(-19.8, -0.6); c.lineTo(-15.4, -4.4); c.lineTo(-8, -7.2); c.lineTo(6, -7.8); c.lineTo(13.8, -7.4); c.lineTo(14.4, -5.6); c.lineTo(6, -5.6); c.lineTo(-8, -4.8); c.lineTo(-15.2, -2.2); c.lineTo(-19.4, 1.2); c.closePath(); c.fill();
  c.fillStyle = W || P.helm; c.beginPath(); c.moveTo(-10, -6.8); c.bezierCurveTo(-10.6, -20, 9.6, -20.6, 10.6, -7.4); c.closePath();   // the dome
  c.moveTo(-19.8, -0.6); c.lineTo(-15.4, -4.4); c.lineTo(-8, -7.2); c.lineTo(6, -7.8); c.lineTo(13.8, -7.4); c.lineTo(6, -6.8); c.lineTo(-8, -6.2); c.lineTo(-15.6, -3.4); c.closePath();   // the brim's top
  c.fill();
  if (!fl) {
    c.strokeStyle = P.helmDk; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-8.6, -9.6); c.bezierCurveTo(-8, -18, 6.4, -18.6, 8.8, -10); c.stroke();   // the combs over the top
    c.strokeStyle = P.helmLt; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-6, -14.2); c.quadraticCurveTo(-1.6, -17.6, 3.4, -16.6); c.stroke();
    c.fillStyle = P.soot; c.beginPath(); hmnEll(c, -5.4, -9.6, 2.6, 1.6, 0.3); hmnEll(c, -14, -2.6, 2.2, 0.9, -0.4); c.fill();
  }
  c.fillStyle = W || P.helmDk; c.beginPath(); c.moveTo(1.6, -17.6); c.lineTo(5.4, -19.6); c.lineTo(6.6, -15.4); c.lineTo(3.4, -14.6); c.closePath(); c.fill();   // the badge's holder on the dome
  c.fillStyle = W || P.badge; c.beginPath(); c.moveTo(3.8, -21); c.lineTo(10.6, -21.8); c.lineTo(11.2, -15.2); c.lineTo(8.6, -11); c.lineTo(5.2, -14); c.closePath(); c.fill();   // the badge (a plain shield)
  if (!fl) {
    c.fillStyle = P.badgeDk; c.beginPath(); c.moveTo(5.4, -19.6); c.lineTo(9.5, -20.2); c.lineTo(9.8, -15.6); c.lineTo(8.3, -13.2); c.lineTo(6.3, -15); c.closePath(); c.fill();
    c.fillStyle = P.badge; c.beginPath(); hmnEll(c, 7.8, -16.9, 1.3, 1.3, 0); c.fill();
  }
}
// The near arm's angle (gearArm): the axe held up in front; attacking, swung back over his head, then DOWN.
function armFireArm(z) {
  const k = lumberSwing(z);
  if (k < 0) return 0.4 + Math.sin(z.walkT) * 0.05;
  return k < 0.4 ? lerp(0.4, -2.45, Math.sin(k / 0.4 * Math.PI / 2)) : -2.45 + Math.min(1, (k - 0.4) / 0.32) * 3.05;
}
// The near arm (gearHand): the coat's sleeve with a reflective band, the fire axe (a yellow handle, a red head with a steel
// edge and a spike) and the leather glove round it.
function armFireHand(c, z, bw, a, fl) {
  const P = ARM_FF, W = fl ? '#ffffff' : '', K = bnkCols(z.shirt, z.skin, z.pants), k = lumberSwing(z);
  const off = k < 0 ? -1.62 : k < 0.4 ? lerp(-1.62, -0.55, k / 0.4) : lerp(-0.55, 0.05, Math.min(1, (k - 0.4) / 0.32));
  c.translate(2 * bw, -21); c.rotate(a);
  bnkFillRR(c, -2.6, -4.3 * bw, 21.4, 8.6 * bw, 3.4, W || z.shirt);
  if (!fl) {
    c.fillStyle = K.suitDk; c.fillRect(-2, 2.4 * bw, 20, 1.8 * bw);
    c.fillStyle = P.band; c.fillRect(11.6, -4.3 * bw, 3, 8.6 * bw); c.fillStyle = P.silver; c.fillRect(12.6, -4.3 * bw, 1, 8.6 * bw);
  }
  c.translate(24, 0); c.rotate(off);
  fillRR(c, -7, -1.6, 35, 3.2, 1.4, W || P.haft);   // the handle
  if (!fl) { c.fillStyle = P.haftDk; c.fillRect(-7, 0.6, 35, 1); c.fillStyle = '#2a2a2a'; c.fillRect(-7, -1.6, 4, 3.2); }
  c.fillStyle = W || P.head; c.beginPath();   // the head: the blade (it leads the chop) and the spike behind it
  c.moveTo(22.4, -1.8); c.lineTo(28.6, -1.8); c.lineTo(30.4, 6); c.quadraticCurveTo(32, 9, 32.4, 12.6); c.lineTo(19.8, 12.6); c.quadraticCurveTo(21.4, 8.6, 22.4, 5.4); c.closePath();
  c.moveTo(23.4, -1.8); c.lineTo(28, -1.8); c.lineTo(26.6, -6.4); c.lineTo(24.8, -12); c.closePath(); c.fill();
  if (!fl) {
    c.fillStyle = P.edge; c.beginPath(); c.moveTo(19.8, 12.6); c.lineTo(32.4, 12.6); c.lineTo(32, 10.8); c.lineTo(20.4, 10.8); c.closePath(); c.fill();   // the steel edge
    c.fillStyle = P.headDk; c.fillRect(23.6, -1.8, 4.6, 3.6);
    if (k > 0.62 && k < 0.95) { c.fillStyle = '#5a4a3a'; c.beginPath(); const u = (k - 0.62) * 30; for (let i = 0; i < 3; i++) c.rect(28 + i * 3 + u * (0.4 + i * 0.3), 16 + u * (0.6 - i * 0.25) - i * 2, 1.6, 1.6); c.fill(); }   // chips off the wall
  }
  c.rotate(-off); c.translate(-24, 0);
  bnkFillRR(c, 18.4, -3.8 * bw, 7.4, 7.6 * bw, 2.8, W || P.glove);   // the leather glove round the handle
  if (!fl) { c.fillStyle = P.gloveDk; c.fillRect(18.4, -3.8 * bw, 2, 7.6 * bw); }
  c.rotate(-a); c.translate(-2 * bw, 21);
}

// ---- the KNIGHT ZOMBIE: a zombie knight in full plate: a great helm with a narrow eye slit (red eyes glowing in it) and a
// ragged plume, a gorget, a breastplate, pauldrons, arm plates and gauntlets, thigh plates, knee cops, greaves and pointed
// sabatons, a tattered tabard (z.shirt) with a gold chevron hanging from its sword belt, and a big sword. Its armor
// (z.shield) comes off piece by piece: under 3/4 the shoulder plate is gone, under 1/2 the helm's visor (its face shows),
// under 1/4 the breastplate is cracked and holed and the arm's plate is gone, and at 0 only a dented skullcap, the gauntlet,
// the far greave and the sabatons are left over its padded jacket.
const ARM_KN = { plate: '#b9bfc9', dk: '#878e99', dk2: '#666d78', lt: '#eef1f5', edge: '#454b55', gold: '#d6aa42', goldDk: '#8e6a1e', rust: 'rgba(150,84,40,0.55)',
  gam: '#a08c68', gamDk: '#76664a', belt: '#3a2618', grip: '#5a3a22', blade: '#d4dae2', bladeDk: '#9aa2ac', slit: '#0a0b0d', crack: 'rgba(20,22,28,0.9)', rot: '#5f7c46' };
const ARM_KN_COLS = {};
const armKnCols = shirt => ARM_KN_COLS[shirt] || (ARM_KN_COLS[shirt] = { dk: shade(shirt, -0.35), lt: shade(shirt, 0.3) });
function armKnightBody(c, z, tw, fl) {
  const bw = tw / 9, W = fl ? '#ffffff' : '', P = ARM_KN, k = armK(z), hit = !fl && z.shieldFlash > 0 && k > 0, T = armKnCols(z.shirt);
  for (let i = 0; i < 2; i++) {   // the leg plates (both legs while it has armor; at 0 only the far greave and the sabatons)
    const la = armLegIn(c, z, bw, i), x0 = -3.5 * bw - 0.9, x1 = 3.5 * bw + 0.9, col = W || (i ? P.plate : P.dk2);
    if (k > 0) bnkFillRR(c, x0, -0.6, x1 - x0, 10.2, 2.6, col);   // the thigh plate
    if (k > 0 || !i) bnkFillRR(c, x0 + 0.3, 12, x1 - x0 - 0.6, 8.4, 2, col);   // the greave
    c.fillStyle = col; c.beginPath(); c.moveTo(x0, 18.4); c.lineTo(x1 + 2.6, 18.4); c.quadraticCurveTo(x1 + 4.8, 19, x1 + 5.8, 20.8); c.lineTo(x1 + 8.6, 23.8); c.lineTo(x1 + 7.8, 24.6); c.lineTo(x0 - 0.4, 24.6); c.closePath(); c.fill();   // the pointed sabaton
    if (k > 0) { circle(c, 0.6, 11, 3.6 * bw, W || (i ? P.lt : P.dk)); if (!fl && i) { c.fillStyle = P.dk; c.beginPath(); hmnEll(c, 1.2, 11.6, 2, 2, 0); c.fill(); } }   // the knee cop
    if (i && !fl) {
      c.strokeStyle = P.edge; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x0, 21.4); c.lineTo(x1 + 3.4, 21.6); c.moveTo(x0, 23); c.lineTo(x1 + 6, 23.2);   // the sabaton's lames
      if (k > 0) { c.moveTo(x0, 4.6); c.lineTo(x1, 4.6); } c.stroke();
      c.fillStyle = P.lt; c.beginPath(); if (k > 0) { c.rect(x1 - 1.8, 0.4, 1, 7.6); c.rect(x1 - 1.6, 13, 1, 6); } c.fill();
    }
    armLegOut(c, bw, i, la);
  }
  // the far arm: a plate on the forearm and the gauntlet (the part in front of the body)
  const fa = armFarA(z);
  c.translate(-bw, -21); c.rotate(fa);
  if (k > 0.25) bnkFillRR(c, 11, -3.9 * bw, 8.6, 7.8 * bw, 2.4, W || P.dk);
  bnkFillRR(c, 18.2, -3.6 * bw, 8, 7.2 * bw, 2.6, W || P.dk2);
  c.rotate(-fa); c.translate(bw, 21);
  if (k > 0) {   // the breastplate, bulging out at the front
    c.fillStyle = W || P.plate; c.beginPath();
    c.moveTo(-tw - 1.8, -28.2); c.lineTo(tw * 0.2, -28.6); c.quadraticCurveTo(tw + 4.8, -26.4, tw + 4.2, -15.4); c.quadraticCurveTo(tw + 3.6, -8.4, tw + 1.2, -6); c.lineTo(-tw - 1.8, -6); c.closePath(); c.fill();
    if (!fl) {
      c.fillStyle = P.dk; c.beginPath(); c.moveTo(-tw - 1.8, -28.2); c.lineTo(-tw * 0.3, -28.4); c.quadraticCurveTo(-tw * 0.55, -17, -tw * 0.3, -6); c.lineTo(-tw - 1.8, -6); c.closePath(); c.fill();   // the back in shade
      c.strokeStyle = P.lt; c.lineWidth = 1.4; c.beginPath(); c.moveTo(tw * 0.5, -26.4); c.quadraticCurveTo(tw + 2.8, -23.6, tw + 2.4, -15.4); c.stroke();   // the shine on its curve
      c.strokeStyle = P.edge; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-tw - 1.8, -28.2); c.lineTo(tw * 0.2, -28.6); c.quadraticCurveTo(tw + 4.8, -26.4, tw + 4.2, -15.4); c.quadraticCurveTo(tw + 3.6, -8.4, tw + 1.2, -6); c.stroke();
      c.fillStyle = P.edge; c.beginPath(); for (let x = -tw + 1; x < tw * 0.4; x += 4) hmnEll(c, x, -26.4, 0.7, 0.7, 0); c.fill();   // rivets
      c.fillStyle = P.rust; c.beginPath(); hmnEll(c, -tw * 0.5, -12, 2, 1.4, 0.3); hmnEll(c, tw * 0.6, -9, 1.4, 1, 0); hmnEll(c, -tw * 0.1, -22, 1.1, 0.8, 0); c.fill();
      if (k <= 0.25) {   // cracked, a dent, and a piece knocked out (the padded jacket under it)
        c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); hmnEll(c, tw * 0.75, -20, 2.6, 2, 0.3); c.fill();
        c.fillStyle = P.gam; c.beginPath(); c.moveTo(tw * 0.1, -14); c.lineTo(tw * 0.55, -15.6); c.lineTo(tw * 0.8, -12.4); c.lineTo(tw * 0.65, -8.8); c.lineTo(tw * 0.25, -9.4); c.lineTo(tw * 0.35, -11.4); c.closePath(); c.fill();
        c.fillStyle = z.skin; c.beginPath(); hmnEll(c, tw * 0.45, -11.8, 1.4, 1.1, 0); c.fill();
        armCrack(c, [tw * 0.75, -20, tw * 0.45, -17.4, tw * 0.55, -15.6], P.crack); armCrack(c, [tw * 0.75, -20, tw + 2.6, -24.4], P.crack); armCrack(c, [tw * 0.8, -12.4, tw + 2.4, -10], P.crack);
      }
    }
    if (hit) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.moveTo(-tw - 1.8, -28.2); c.lineTo(tw * 0.2, -28.6); c.quadraticCurveTo(tw + 4.8, -26.4, tw + 4.2, -15.4); c.quadraticCurveTo(tw + 3.6, -8.4, tw + 1.2, -6); c.lineTo(-tw - 1.8, -6); c.closePath(); c.fill(); }
  } else {   // no breastplate: the padded jacket, quilted, torn open over its rotten chest
    c.fillStyle = W || P.gam; c.beginPath(); c.moveTo(-tw - 1, -27.4); c.lineTo(tw + 1.2, -27.4); c.lineTo(tw + 1.6, -5); c.lineTo(-tw - 1, -5); c.closePath(); c.fill();
    if (!fl) {
      c.strokeStyle = P.gamDk; c.lineWidth = 0.7; c.beginPath(); for (let y = -23; y < -6; y += 4) { c.moveTo(-tw - 1, y); c.lineTo(tw + 1.4, y); } for (let x = -tw + 2; x < tw; x += 4.4) { c.moveTo(x, -27); c.lineTo(x, -5); } c.stroke();
      c.fillStyle = P.rot; c.beginPath(); c.moveTo(tw * 0.1, -22); c.lineTo(tw * 0.7, -23.6); c.lineTo(tw + 1.4, -18); c.lineTo(tw * 0.8, -12); c.lineTo(tw * 0.35, -14); c.closePath(); c.fill();
      c.strokeStyle = '#e8e0c8'; c.lineWidth = 1; c.beginPath(); c.moveTo(tw * 0.3, -20.6); c.lineTo(tw * 0.95, -21); c.moveTo(tw * 0.4, -17.4); c.lineTo(tw * 1.05, -17.8); c.stroke();
    }
  }
  // the tabard hanging from the belt: front and back flaps, tattered, a gold chevron on the front
  c.fillStyle = W || z.shirt; c.beginPath();
  c.moveTo(tw * 0.1, -6.4); c.lineTo(tw + 2.4, -6.4); c.lineTo(tw + 3.4, 11.6); c.lineTo(tw + 1.6, 9.8); c.lineTo(tw + 0.6, 13.4); c.lineTo(tw * 0.65, 10.4); c.lineTo(tw * 0.4, 12.8); c.lineTo(tw * 0.05, 10.2); c.closePath();
  c.moveTo(-tw - 2, -6.4); c.lineTo(-tw * 0.3, -6.4); c.lineTo(-tw * 0.25, 9.4); c.lineTo(-tw * 0.55, 11.8); c.lineTo(-tw * 0.8, 9); c.lineTo(-tw - 1.4, 12.2); c.lineTo(-tw - 2.8, 9.6); c.closePath(); c.fill();
  if (!fl) {
    c.fillStyle = T.dk; c.beginPath(); c.moveTo(-tw - 2, -6.4); c.lineTo(-tw * 0.3, -6.4); c.lineTo(-tw * 0.25, 9.4); c.lineTo(-tw * 0.55, 11.8); c.lineTo(-tw * 0.8, 9); c.lineTo(-tw - 1.4, 12.2); c.lineTo(-tw - 2.8, 9.6); c.closePath();
    hmnEll(c, tw * 0.9, 6, 1.2, 1.6, 0); c.fill();   // (and a hole in the front)
    c.fillStyle = P.gold; c.beginPath(); c.moveTo(tw * 0.25, -3); c.lineTo(tw * 0.85, 1.6); c.lineTo(tw * 1.35, -3); c.lineTo(tw * 1.35, -0.4); c.lineTo(tw * 0.85, 4.2); c.lineTo(tw * 0.25, -0.4); c.closePath(); c.fill();   // the chevron
  }
  bnkFillRR(c, -tw - 2, -7.6, tw * 2 + 4.6, 2.8, 1, W || P.belt);   // the sword belt and its buckle
  bnkFillRR(c, tw * 0.4, -8.2, 3.8, 4, 1, W || P.gold);
}
// In the head's frame (gearHead): the great helm (visor and all), or once the visor is gone an open helm with the face
// showing, or at 0 a dented skullcap; the gorget under the chin while it has armor; a ragged plume.
function armKnightHelm(c, z, fl) {
  const W = fl ? '#ffffff' : '', P = ARM_KN, k = armK(z), T = armKnCols(z.shirt), ga = c.globalAlpha;
  if (k > 0) {
    if (!fl) {   // a ragged plume (the tabard's colour), swaying
      const sw = z.dead ? 0 : Math.sin(G.t * 3 + z.phase) * 1.2;
      c.fillStyle = z.shirt; c.beginPath(); c.moveTo(-1, -13.6); c.quadraticCurveTo(-6, -24 + sw, -15, -21 + sw); c.lineTo(-12.4, -19.4 + sw); c.lineTo(-15.6, -17.6 + sw); c.lineTo(-11.6, -16.2 + sw * 0.6); c.lineTo(-14, -13.6 + sw * 0.5); c.quadraticCurveTo(-7, -14, -4.4, -12.6); c.closePath(); c.fill();
      c.strokeStyle = T.lt; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-2, -13.6); c.quadraticCurveTo(-6.6, -20.6 + sw, -13, -19.6 + sw); c.stroke();
    }
    c.fillStyle = W || P.plate; c.beginPath();
    if (k > 0.5) {   // the great helm: a flat-topped bucket over the whole head, its front coming to a ridge at the eye slit
      c.moveTo(-10.6, 10.4); c.lineTo(-10.8, -8); c.quadraticCurveTo(-10.4, -14.6, -2, -14.8); c.lineTo(7, -14.6); c.quadraticCurveTo(11.6, -14, 12, -8.4);
      c.lineTo(12.8, -2.4); c.lineTo(12.2, 6); c.lineTo(10.4, 10.6); c.closePath();
    } else {   // the visor's gone: an open helm, the face showing
      c.moveTo(-10.6, 10.4); c.lineTo(-10.8, -8); c.quadraticCurveTo(-10.4, -14.6, -2, -14.8); c.lineTo(7, -14.6); c.quadraticCurveTo(11.6, -14, 11.6, -8.6);
      c.lineTo(3.4, -7.2); c.quadraticCurveTo(-1.6, -6.8, -2.2, -2); c.lineTo(-1.4, 6); c.lineTo(-3.6, 10.6); c.closePath();
    }
    c.fill();
    if (!fl) {
      c.fillStyle = P.dk; c.beginPath(); c.moveTo(-10.6, 10.4); c.lineTo(-10.8, -8); c.quadraticCurveTo(-10.4, -14.6, -2, -14.8); c.quadraticCurveTo(-6.4, -10, -6, 10.6); c.closePath(); c.fill();   // shade at the back
      c.fillStyle = P.dk2; c.fillRect(-10.6, -10.6, k > 0.5 ? 22.6 : 22, 2);   // a band round it, riveted
      c.fillStyle = P.lt; c.beginPath(); for (const x of [-6.6, -1.8, 3, 7.8]) hmnEll(c, x, -9.6, 0.6, 0.6, 0); hmnEll(c, -1.6, -13.4, 4.4, 0.9, -0.05); c.fill();
      if (k > 0.5) {
        c.strokeStyle = P.lt; c.lineWidth = 1; c.beginPath(); c.moveTo(12, -8.4); c.lineTo(12.8, -2.4); c.lineTo(12.2, 6); c.stroke();   // the ridge down its front
        c.fillStyle = P.slit; c.fillRect(1.6, -3.8, 11.2, 2.4);   // the eye slit, the eyes glowing in it
        if (!z.dead) { c.fillStyle = z.eye; c.globalAlpha = ga * 0.5; c.beginPath(); hmnEll(c, 6, -2.6, 2.6, 1.6, 0); hmnEll(c, 10.4, -2.7, 2.2, 1.4, 0); c.fill(); c.globalAlpha = ga; c.beginPath(); hmnEll(c, 6, -2.6, 1.3, 0.9, 0); hmnEll(c, 10.4, -2.7, 1.1, 0.8, 0); c.fill(); }
        c.fillStyle = P.edge; c.beginPath(); for (let j = 0; j < 6; j++) hmnEll(c, 6.6 + (j % 3) * 2, 2.6 + Math.floor(j / 3) * 2.2, 0.55, 0.55, 0); c.fill();   // breathing holes
        if (k <= 0.75) { c.strokeStyle = P.edge; c.lineWidth = 0.6; c.beginPath(); c.moveTo(3, -13.6); c.lineTo(5.6, -11.8); c.lineTo(4.4, -10.8); c.stroke(); }   // a scratch
      } else {
        c.fillStyle = P.edge; c.beginPath(); hmnEll(c, 9.6, -7.2, 1, 1, 0); c.fill();   // where the visor's hinge was
        c.strokeStyle = P.dk2; c.lineWidth = 0.8; c.beginPath(); c.moveTo(9.6, -7.2); c.lineTo(10.6, -4.4); c.stroke();
        if (k <= 0.25) armCrack(c, [-4, -14.4, -2.4, -11.6, -3.6, -10.6], P.crack);
      }
    }
    if (z.shieldFlash > 0 && !fl) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); hmnEll(c, 1, -2, 11.5, 12.5, 0); c.fill(); }
    bnkFillRR(c, -6.4, 8.4, 18.4, 4.6, 2, W || P.dk);   // the gorget under the chin
    if (!fl) { c.fillStyle = P.lt; c.fillRect(-5.4, 9.2, 16, 0.8); }
  } else {   // a dented skullcap, knocked crooked
    c.fillStyle = W || P.dk; c.beginPath(); c.ellipse(-0.8, -6.4, 10.4, 8.4, -0.2, Math.PI, 0); c.closePath(); c.fill();
    if (!fl) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); hmnEll(c, 2.4, -11.4, 2.4, 1.4, -0.2); c.fill(); c.fillStyle = P.lt; c.beginPath(); hmnEll(c, -4.4, -11.6, 3, 0.8, -0.3); c.fill(); }
  }
}
// The near arm's angle (gearArm): the sword held up in front (heavy, slow), then a big overhead chop.
function armKnightArm(z) {
  const k = lumberSwing(z);
  if (k < 0) return 0.3 + Math.sin(z.walkT * 0.5) * 0.05;
  return k < 0.4 ? lerp(0.3, -2.3, Math.sin(k / 0.4 * Math.PI / 2)) : -2.3 + Math.min(1, (k - 0.4) / 0.3) * 2.9;
}
// The near arm (gearHand): the arm plates (the forearm's go under 1/4, the upper arm's at 0), the elbow cop, the sword
// (a steel blade with a groove, nicks and rust, a gold cross guard and pommel), the gauntlet round its grip, and the
// pauldron over the shoulder (the first piece to go: a torn strap and the padding under it).
function armKnightHand(c, z, bw, a, fl) {
  const P = ARM_KN, W = fl ? '#ffffff' : '', k = armK(z), s = lumberSwing(z), hit = !fl && z.shieldFlash > 0 && k > 0;
  const off = s < 0 ? -1.25 : s < 0.4 ? lerp(-1.25, -0.3, s / 0.4) : lerp(-0.3, -0.15, Math.min(1, (s - 0.4) / 0.3));
  c.translate(2 * bw, -21); c.rotate(a);
  bnkFillRR(c, -3, -4.4 * bw, 11.4, 8.8 * bw, 3, W || (k > 0 ? P.plate : P.gamDk));   // the upper arm's plate (at 0, the padded sleeve)
  if (k > 0.25) bnkFillRR(c, 10.6, -3.9 * bw, 8.6, 7.8 * bw, 2.4, W || P.plate);   // the forearm's
  if (k > 0) { circle(c, 9.4, 0.2, 3.8 * bw, W || P.lt); if (!fl) { c.fillStyle = P.dk; c.beginPath(); hmnEll(c, 9.8, 0.8, 2, 2, 0); c.fill(); } }   // the elbow cop
  if (!fl && k > 0) { c.fillStyle = P.dk; c.beginPath(); c.rect(-2, 2.6 * bw, 9, 1.4 * bw); if (k > 0.25) c.rect(11, 2.4 * bw, 7.6, 1.2 * bw); c.fill(); }
  c.translate(24, 0); c.rotate(off);   // the sword
  c.fillStyle = W || P.blade; c.beginPath(); c.moveTo(5.6, -2.4); c.lineTo(36, -2); c.lineTo(41, 0); c.lineTo(36, 2); c.lineTo(5.6, 2.4); c.closePath(); c.fill();
  if (!fl) {
    c.fillStyle = P.bladeDk; c.beginPath(); c.rect(6, -0.4, 28, 0.9); c.moveTo(21, -2.2); c.lineTo(23.4, -2.2); c.lineTo(22.2, -0.8); c.closePath(); c.moveTo(29, 2.1); c.lineTo(31, 2.1); c.lineTo(30, 0.9); c.closePath(); c.fill();   // the groove, nicks
    c.fillStyle = P.rust; c.beginPath(); hmnEll(c, 12, 1.2, 1.6, 0.8, 0); hmnEll(c, 26, -1.2, 1.2, 0.7, 0); c.fill();
  }
  c.fillStyle = W || P.grip; c.fillRect(-4.6, -1.5, 9, 3);   // the grip
  c.fillStyle = W || P.gold; c.beginPath(); c.rect(4.2, -6.4, 1.8, 12.8); hmnEll(c, -5.6, 0, 2.4, 2.4, 0); c.fill();   // the cross guard and the pommel
  c.rotate(-off); c.translate(-24, 0);
  bnkFillRR(c, 18.2, -3.9 * bw, 8.4, 7.8 * bw, 2.6, W || P.plate);   // the gauntlet round the grip, its finger plates
  if (!fl) { c.strokeStyle = P.edge; c.lineWidth = 0.6; c.beginPath(); for (const x of [21.4, 23.6]) { c.moveTo(x, -3.9 * bw); c.lineTo(x, 3.9 * bw); } c.stroke(); c.fillStyle = P.lt; c.fillRect(18.8, -3.2 * bw, 6.6, 0.9); }
  if (hit) { c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); bnkRR(c, -3, -4.4 * bw, 29.6, 8.8 * bw, 3); c.fill(); }
  c.rotate(-a); c.translate(-2 * bw, 21);
  c.translate(2 * bw - 1.2, -24); c.rotate(a * 0.25);   // the pauldron: layered plates over the shoulder
  if (k > 0.75) {
    const r = bw * 7;   // a domed cop over the shoulder and two lames hanging below it
    bnkFillRR(c, -r * 0.7, r * 0.6, r * 1.45, 3.2, 1.4, W || P.dk2);
    bnkFillRR(c, -r * 0.82, r * 0.3, r * 1.65, 3.4, 1.5, W || P.dk);
    c.fillStyle = W || P.plate; c.beginPath(); c.moveTo(-r, r * 0.4); c.quadraticCurveTo(-r * 1.02, -r * 0.82, 0.4, -r * 0.84); c.quadraticCurveTo(r * 1.04, -r * 0.8, r, r * 0.36); c.quadraticCurveTo(0, r * 0.66, -r, r * 0.4); c.fill();
    if (!fl) {
      c.strokeStyle = P.edge; c.lineWidth = 0.9; c.stroke();
      c.strokeStyle = P.lt; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-r * 0.7, -r * 0.3); c.quadraticCurveTo(-r * 0.4, -r * 0.7, r * 0.2, -r * 0.7); c.stroke();
      c.fillStyle = P.edge; c.beginPath(); hmnEll(c, -r * 0.7, r * 0.2, 0.75, 0.75, 0); hmnEll(c, r * 0.72, r * 0.16, 0.75, 0.75, 0); hmnEll(c, 0, r * 0.32, 0.75, 0.75, 0); c.fill();
    }
    if (hit) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(0.2, -r * 0.1, r * 1.02, r * 0.78, 0, 0, Math.PI * 2); c.fill(); }
  } else if (!fl) {   // torn off: the quilted padding under it, and a strap dangling
    bnkFillRR(c, -4.6, -3.6, 10, 6.4, 2.6, P.gamDk);
    c.strokeStyle = P.gam; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-4, -0.4); c.lineTo(4.8, -0.4); c.moveTo(0.4, -3.4); c.lineTo(0.4, 2.6); c.stroke();
    c.strokeStyle = P.belt; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-1.6, 2.4); c.quadraticCurveTo(-3.6, 6, -2.6, 10 + (z.dead ? 0 : Math.sin(G.t * 3 + z.phase))); c.stroke();
  }
  c.rotate(-a * 0.25); c.translate(-2 * bw + 1.2, 24);
}

// ---- the SHIELD GENERATOR ZOMBIE: a zombie lab tech in a long white lab coat (a pen in the pocket, a blank ID badge, a
// goo stain), wild grey hair, round lab goggles over glowing blue eyes, blue gloves, a remote in its hand, and on its back the
// humming SHIELD GENERATOR: a boxy machine with a copper coil, lights and an antenna with an emitter on top. While its bubble
// is up (z.shield > 0) the emitter and the coil glow blue and sparks of energy jump between them (the bubble itself is drawn
// by the game, js/armor.js); popped (z.shield 0) it's dim, the light blinks red, it sparks and smokes.
const ARM_SG = { box: '#4c5462', boxDk: '#343a46', boxLt: '#7a8494', copper: '#c27a34', copperDk: '#7e4a1a', copperLt: '#f2b474', rod: '#a2aab6', rodDk: '#5e6672',
  orb: '#e4f8ff', orbOff: '#3c4856', energy: '#8fdcff', green: '#5aff8a', red: '#ff4a3a', strap: '#2a2e36', spark: '#fff6b8', smoke: '#5a5e66',
  glove: '#5c9cdc', gloveDk: '#3a76b4', pen: '#2a5ad8', badge: '#f4f6f8', badgeBand: '#3a8ad8', stain: 'rgba(110,170,60,0.6)', hair: '#cfd2c8', hairDk: '#90948a',
  goggle: '#2a2e34', lens: 'rgba(150,220,255,0.55)', remote: '#30343c', shoe: '#26262c', shoeFar: '#18181c', shoeLt: '#4a4a54' };
function armGenBody(c, z, tw, fl) {
  const bw = tw / 9, W = fl ? '#ffffff' : '', P = ARM_SG, K = bnkCols(z.shirt, z.skin, z.pants), on = z.shield > 0 && !z.dead, ga = c.globalAlpha;
  hmnBoots(c, z, bw, P.shoe, P.shoeFar, P.shoeLt, false, fl);
  // the lab coat's long tails over the thighs (open at the front, torn at the hem)
  c.fillStyle = W || z.shirt; c.beginPath();
  c.moveTo(-tw - 1.2, -8); c.lineTo(tw * 0.15, -8); c.lineTo(tw * 0.1, 11.4); c.lineTo(-tw * 0.3, 13.2); c.lineTo(-tw * 0.55, 11); c.lineTo(-tw - 0.6, 13.6); c.lineTo(-tw - 2.8, 12); c.closePath();
  c.moveTo(tw * 0.5, -8); c.lineTo(tw + 1.2, -8); c.lineTo(tw + 2.8, 11); c.lineTo(tw + 1.4, 12.6); c.lineTo(tw * 0.8, 10.6); c.lineTo(tw * 0.5, 12); c.closePath(); c.fill();
  if (!fl) {
    c.fillStyle = K.suitDk; c.beginPath(); c.moveTo(-tw - 1.2, -8); c.lineTo(-tw * 0.4, -8); c.lineTo(-tw * 0.45, 11.6); c.lineTo(-tw - 0.6, 13.6); c.lineTo(-tw - 2.8, 12); c.closePath();   // shade at the back
    c.rect(-tw, -26, tw * 0.45, 18); c.fill();
    c.strokeStyle = K.suitDk2; c.lineWidth = 0.7; c.beginPath();
    c.moveTo(-tw * 0.15, -26.6); c.lineTo(tw * 0.55, -17); c.lineTo(tw * 0.65, -8);   // the lapel and the coat's front edge
    c.moveTo(tw * 0.25, -11); c.lineTo(tw * 0.95, -11); c.stroke();   // a pocket
    c.fillStyle = P.pen; c.fillRect(tw * 0.62, -21.4, 1.2, 4); c.fillStyle = K.suitDk2; c.fillRect(tw * 0.45, -18, tw * 0.5, 0.8);   // a pen in the breast pocket
    bnkFillRR(c, tw * 0.05, -16.6, 3.8, 5, 0.8, P.badge); c.fillStyle = P.badgeBand; c.fillRect(tw * 0.05, -16.6, 3.8, 1.3); c.fillStyle = '#9aa0a8'; c.fillRect(tw * 0.05 + 0.6, -14.6, 1.4, 1.6);   // a blank ID badge
    c.fillStyle = P.stain; c.beginPath(); hmnEll(c, tw * 0.7, -5, 2, 1.4, 0.3); hmnEll(c, -tw * 0.2, 5, 1.6, 2.4, 0); hmnEll(c, tw * 0.85, -2.6, 0.8, 0.8, 0); c.fill();   // goo stains
    c.strokeStyle = P.strap; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-tw + 0.4, -27.2); c.lineTo(tw * 0.15, -28); c.lineTo(tw * 0.3, -9); c.stroke();   // the pack's shoulder strap
  }
  // the generator on its back: the copper coil, the box, the antenna and the emitter
  const cx = -tw - 15, cy = -29.5;
  bnkFillRR(c, cx, cy, 4.4, 20, 1.6, W || (on ? P.copper : P.copperDk));
  bnkFillRR(c, -tw - 12, -31.5, 12.4, 25, 2.4, W || P.box);
  c.strokeStyle = W || P.rod; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-tw - 5, -31.5); c.lineTo(-tw - 6.4, -47); c.stroke();
  if (fl) { circle(c, -tw - 6.5, -48.6, 2.8, W); armGenFarArm(c, z, bw, W, K); return; }
  c.strokeStyle = on ? P.copperLt : P.copperDk; c.lineWidth = 0.6; c.beginPath(); for (let y = cy + 1.6; y < cy + 19; y += 1.8) { c.moveTo(cx, y); c.lineTo(cx + 4.4, y); } c.stroke();   // the coil's windings
  c.fillStyle = P.boxDk; c.beginPath(); c.rect(-tw - 12, -11, 12.4, 4.5); c.rect(-tw - 4, -31.5, 4.4, 20.5); c.fill();   // the box's shaded side and base
  c.fillStyle = P.boxLt; c.beginPath(); c.rect(-tw - 10.8, -30.4, 6, 1); for (const y of [-26, -23.8, -21.6]) c.rect(-tw - 10.4, y, 5.4, 0.9); c.fill();   // a lit edge, the vent
  c.fillStyle = '#f0c020'; c.fillRect(-tw - 10.4, -18, 5.4, 2.4); c.fillStyle = '#1c1c20'; c.beginPath(); for (let x = -tw - 10.4; x < -tw - 5.4; x += 2.2) { c.moveTo(x, -15.6); c.lineTo(x + 1.1, -15.6); c.lineTo(x + 2.2, -18); c.lineTo(x + 1.1, -18); c.closePath(); } c.fill();   // hazard stripes
  const blink = Math.floor(G.t * 3 + z.phase) % 2;
  c.fillStyle = on ? P.green : '#1e3a26'; c.beginPath(); hmnEll(c, -tw - 9.4, -13.2, 0.9, 0.9, 0); c.fill();   // its lights
  c.fillStyle = on ? P.energy : !z.dead && blink ? P.red : '#4a1c1a'; c.beginPath(); hmnEll(c, -tw - 6.8, -13.2, 0.9, 0.9, 0); c.fill();
  c.fillStyle = P.rodDk; c.beginPath(); hmnEll(c, -tw - 6.2, -44, 2.2, 0.9, 0); hmnEll(c, -tw - 6, -40, 2.6, 1, 0); c.fill();   // rings on the antenna
  const ox = -tw - 6.5, oy = -48.6, pulse = 0.75 + 0.25 * Math.sin(G.t * 6 + z.phase), flash = z.shieldFlash > 0;
  if (on) {
    mcGlow(c, ox, oy, (flash ? 18 : 12) + pulse * 3, 'blue', flash ? 1 : 0.85 * pulse);
    mcGlow(c, cx + 2.2, cy + 10, 9, 'blue', 0.45 * pulse);
    c.globalCompositeOperation = 'lighter';   // energy crackling from the coil to the antenna, and round the coil
    c.strokeStyle = P.energy; c.lineWidth = 0.8; c.beginPath();
    const f = Math.floor(G.t * 14 + z.phase * 3), j = hash(f) * 2 - 1, j2 = hash(f + 7) * 2 - 1;
    c.moveTo(cx + 2.2, cy); c.lineTo(cx + 2 + j * 2, cy - 4); c.lineTo(cx + 4 + j2 * 2, cy - 8); c.lineTo(ox - 1, oy + 6 + j);
    c.moveTo(cx - 0.6, cy + 4 + j2 * 3); c.lineTo(cx - 2 + j, cy + 8); c.lineTo(cx - 0.6, cy + 12 + j2 * 2);
    c.stroke(); c.globalCompositeOperation = 'source-over';
  }
  circle(c, ox, oy, 2.8, on ? P.orb : P.orbOff);
  if (on) { c.fillStyle = P.energy; c.globalAlpha = ga * 0.6; c.beginPath(); c.ellipse(ox, oy, 5 + pulse, 1.6, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = ga; }   // a ring of light round the emitter
  else if (!z.dead) {   // popped: it sparks now and then, and smokes
    const f = Math.floor(G.t * 9 + z.phase * 5);
    if (hash(f) < 0.4) {
      const sx = hash(f + 3) < 0.5 ? ox : cx + 2.2, sy = sx === ox ? oy : cy;
      c.strokeStyle = P.spark; c.lineWidth = 0.9; c.beginPath();
      for (let i = 0; i < 3; i++) { const an = hash(f + i * 11) * Math.PI * 2, l = 3 + hash(f + i * 5) * 3; c.moveTo(sx, sy); c.lineTo(sx + Math.cos(an) * l * 0.5 + 1, sy + Math.sin(an) * l * 0.5); c.lineTo(sx + Math.cos(an) * l, sy + Math.sin(an) * l); }
      c.stroke();
    }
    armWisp(c, z, -tw - 6, -32, P.smoke, 0.8);
  }
  armGenFarArm(c, z, bw, W, K);
}
function armGenFarArm(c, z, bw, W, K) {   // the far arm's lab-coat sleeve and blue glove (the part in front of the body)
  const fa = armFarA(z);
  c.translate(-bw, -21); c.rotate(fa);
  bnkFillRR(c, 9.6, -3.8 * bw, 9.6, 7.6 * bw, 2.4, W || K.suitDk);
  bnkFillRR(c, 18.6, -3.2 * bw, 6.6, 6.4 * bw, 2.4, W || ARM_SG.gloveDk);
  c.rotate(-fa); c.translate(bw, 21);
}
// In the head's frame (gearHead): wild grey hair sticking out, and round lab goggles over its glowing blue eyes.
function armGenHead(c, z, fl) {
  const W = fl ? '#ffffff' : '', P = ARM_SG, ga = c.globalAlpha;
  c.fillStyle = W || P.hair; c.beginPath();
  c.moveTo(-7.4, 2); c.lineTo(-12.6, 0.6); c.lineTo(-9.4, -2.6); c.lineTo(-14, -6); c.lineTo(-9.6, -7.4); c.lineTo(-12.4, -12.6); c.lineTo(-6.6, -10.4); c.lineTo(-6.4, -16);
  c.lineTo(-2.4, -11.4); c.lineTo(0.6, -16.6); c.lineTo(2, -11); c.lineTo(6, -14.6); c.lineTo(5.4, -9.4); c.lineTo(9.6, -11.4); c.lineTo(8.4, -7.6); c.lineTo(-4, -7.6); c.lineTo(-6.4, -2); c.closePath(); c.fill();
  if (!fl) { c.strokeStyle = P.hairDk; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-9, -4.6); c.lineTo(-12, -6); c.moveTo(-6.4, -9.4); c.lineTo(-10.4, -11.6); c.moveTo(-2.6, -9); c.lineTo(-5.6, -14.4); c.moveTo(1.6, -9); c.lineTo(0.8, -14.4); c.stroke(); }
  c.fillStyle = W || P.goggle; c.beginPath(); c.rect(-9.6, -4.6, 8, 2); hmnEll(c, 0.9, -2.6, 3.1, 3.1, 0); hmnEll(c, 6.6, -2.4, 3.5, 3.5, 0); c.fill();   // the strap and the rims
  if (fl) return;
  c.fillStyle = P.lens; c.beginPath(); hmnEll(c, 0.9, -2.6, 2.2, 2.2, 0); hmnEll(c, 6.6, -2.4, 2.6, 2.6, 0); c.fill();
  if (!z.dead) { c.fillStyle = z.eye; c.globalAlpha = ga * 0.45; c.beginPath(); hmnEll(c, 1, -2.5, 2, 2, 0); hmnEll(c, 6.7, -2.3, 2.4, 2.4, 0); c.fill(); c.globalAlpha = ga; c.beginPath(); hmnEll(c, 1, -2.5, 0.9, 0.9, 0); hmnEll(c, 6.7, -2.3, 1.1, 1.1, 0); c.fill(); }
  c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(7.2, -4, 1.2, 0.8);
}
// The near arm (gearHand): a long lab-coat sleeve, a blue glove, and the generator's remote in it (its light blue while the
// bubble is up, red when it's popped).
function armGenHand(c, z, bw, a, fl) {
  const P = ARM_SG, W = fl ? '#ffffff' : '', K = bnkCols(z.shirt, z.skin, z.pants);
  c.translate(2 * bw, -21); c.rotate(a);
  bnkFillRR(c, -2.6, -4.2 * bw, 21.2, 8.4 * bw, 3.2, W || z.shirt);
  if (!fl) { c.fillStyle = K.suitDk; c.beginPath(); c.rect(-2, 2.4 * bw, 20, 1.6 * bw); c.rect(16.2, -4.2 * bw, 1, 8.4 * bw); c.fill(); }
  bnkFillRR(c, 21, -6.6, 4.6, 7, 1, W || P.remote);   // the remote, its stubby antenna and light
  if (!fl) { c.fillStyle = P.remote; c.fillRect(22.4, -9.4, 0.9, 3); c.fillStyle = z.shield > 0 && !z.dead ? P.energy : P.red; c.beginPath(); hmnEll(c, 23.3, -4.6, 0.9, 0.9, 0); c.fill(); }
  bnkFillRR(c, 18.4, -3.4 * bw, 7, 6.8 * bw, 2.6, W || P.glove);
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(19.6, -2.6 * bw, 4.4, 0.8); }
  c.rotate(-a); c.translate(-2 * bw, 21);
}
