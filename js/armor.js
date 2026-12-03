'use strict';
// v0.43 ARMORED ZOMBIES (the owner: "more zombies with like different shields. The riot shield's pretty good, but maybe like a
// metal shield and something else. The army ones with body armor is pretty cool, and then you can use like different methods
// to maybe go after them. So like explosives and fire versus like just straight bullets"; picked all four, "keep the others
// too just be creative"). Each one needs a different way in:
// - Steel Shield Zombie (T.steel): a steel shield in front that NEVER breaks (steelHit: no wear). Explosions, beams and
//   lightning go round it (G.noShield), fire curls round it (G.hitKind 'flame'), sniper slugs punch through it ('slug'), a steep
//   shot from up high goes over it (G.hitSteep: a bullet going down more than about 50 degrees), and a shot from behind gets it.
// - Body Armor Soldier (T.armor 'vest'): small arms do a quarter until the vest cracks; explosions, railgun/laser beams,
//   sniper slugs and lightning hit it in full (and crack it faster). ARMOR.vest.
// - Firefighter Zombie (T.fireproof, js/zombies.js): fire, lava and burning grass do nothing; everything else works.
// - Knight Zombie (T.armor 'plate', T.burn 1.5): bullets ping off (x0.1) and slugs do half; fire and lightning COOK it inside
//   its armor (x1.5), and explosions knock the plates off. ARMOR.plate.
// - Shield Generator Zombie (T.bubble): its backpack throws a FORCE BUBBLE over every zombie within T.bubble.r: attacks on
//   them (bullets, beams, blasts, lightning; not traps or fire on the ground) hit the bubble instead (z.shield = the bubble's
//   strength). Lightning overloads it (x BUBBLE.zap). Popped, it comes back after T.bubble.regen s while the generator lives.
// The armor's strength is z.shield (so Wi-Fi guests get it as the shield share and draw the cracks: js/specials.js gear).
// G.hitKind = what's hitting: the bullet kind (updateBullets), 'zap' (zapChain), 'beam' (fireLaser); G.blasting = explosions.
const ARMOR = {
  vest: { small: 0.25, slug: 1, beam: 1, blast: 1, zap: 1, other: 1, wearSmall: 0.75, wear: 0.6, text: 'ARMOR CRACKED!', col: ['#5a6a3a', '#3e4a30', '#8a8f7a'] },
  plate: { small: 0.1, slug: 0.5, beam: 1, blast: 0.6, zap: 1.5, other: 1, wearSmall: 0.04, wear: 1, text: 'ARMOR SMASHED!', col: ['#b8bec8', '#8a909a', '#e8ecf2'] },
};
const SMALL_ARMS = { bullet: 1, pellet: 1, shrap: 1, drone: 1, saw: 1, harpoon: 1, bolt: 1, ice: 1 };
const BUBBLE = { zap: 3, blast: 1.5 };
const hitClass = () => G.blasting ? 'blast' : G.hitKind === 'zap' ? 'zap' : G.hitKind === 'beam' ? 'beam' : G.hitKind === 'slug' ? 'slug' : SMALL_ARMS[G.hitKind] ? 'small' : 'other';

// Body armor and plate: how much of the hit gets through (and the armor wears).
function armorHit(z, dmg) {
  const A = ARMOR[z.T.armor], k = hitClass();
  if (!A) return dmg;
  const through = dmg * (A[k] === undefined ? 1 : A[k]);
  z.shield = Math.max(0, z.shield - dmg * (k === 'small' ? A.wearSmall : A.wear)); z.shieldFlash = 0.06;
  if (k === 'small' && Math.random() < 0.3) { sparks(z.x, z.y - z.h * rand(0.4, 0.8), 3, -Math.PI / 2, 1.6, '#fff2c0', 220); if (Math.random() < 0.4) Sound.play('clink', z.x); }
  if (z.shield <= 0) armorBreak(z);
  return through;
}
function armorBreak(z) {
  const A = ARMOR[z.T.armor];
  for (let i = 0; i < 10; i++) addPart({ type: 'goo', x: z.x + rand(-z.w / 2, z.w / 2), y: z.y - z.h * rand(0.3, 0.9), vx: rand(-220, 220), vy: rand(-340, -100), g: 1400, life: rand(0.5, 0.9), size: rand(2, 4.5), col: pick(A.col), floor: true });
  addText(z.x, z.y - z.h - 18, A.text, '#ffd23f', 13);
  Sound.play('crack', z.x);
}
// The steel shield: a clang and a shove, and it never wears.
function steelHit(z, kx) {
  z.shieldFlash = 0.08; z.kbx += (kx / z.mass) * 0.4;
  const sx = z.x + z.facing * z.w * 0.5, sy = z.y - z.h * rand(0.3, 0.8);
  sparks(sx, sy, 4, z.facing > 0 ? 0 : Math.PI, 0.9, '#e8f0ff', 260);
  if (!(G.t < z.clangT)) { z.clangT = G.t + 0.12; Sound.play('clang', sx); }
}
// ---- The Shield Generator's force bubble ------------------------------------------------------------------------------
// G.bubbles = the generators with their bubble up (updateBubbles, host). bubbleBlock: is z inside one? It takes the hit.
function updateBubbles(dt) {
  G.bubbles = [];
  for (const z of G.zombies) {
    if (z.dead || !z.T.bubble) continue;
    if (z.shield <= 0) { if ((z.popT = (z.popT || z.T.bubble.regen) - dt) <= 0) { z.popT = 0; z.shield = z.maxShield; ring(z.x, z.y - z.h * 0.6, z.T.bubble.r, '#7fd0ff', 0.4); addText(z.x, z.y - z.h - 20, 'SHIELD UP!', '#7fd0ff', 12); } }
    if (z.shield > 0) G.bubbles.push(z);
  }
}
function bubbleBlock(z, dmg) {
  if (!G.hitKind && !G.blasting) return false;   // (traps and fire on the ground aren't stopped by it)
  for (const b of G.bubbles) {
    if (b.dead || b.shield <= 0 || Math.hypot(z.x - b.x, (z.y - z.h * 0.5) - (b.y - b.h * 0.6)) > b.T.bubble.r) continue;
    const k = hitClass();
    b.shield -= dmg * (k === 'zap' ? BUBBLE.zap : k === 'blast' ? BUBBLE.blast : 1); b.shieldFlash = 0.1;
    if (Math.random() < 0.25) sparks(z.x, z.y - z.h * 0.6, 3, -Math.PI / 2, Math.PI, '#9fe0ff', 200);
    if (b.shield <= 0) {
      b.shield = 0; b.popT = b.T.bubble.regen;
      ring(b.x, b.y - b.h * 0.6, b.T.bubble.r, '#9fe0ff', 0.5); flashAt(b.x, b.y - b.h * 0.6, 90);
      addText(b.x, b.y - b.h - 20, 'BUBBLE POPPED!', '#9fe0ff', 14); Sound.play('shock', b.x);
    }
    return true;
  }
  return false;
}
// Drawn in world space after the zombies (guests: from the shield share in the snapshot).
function drawBubbles(c) {
  for (const z of G.zombies) {
    if (z.dead || !z.T.bubble || !(z.shield > 0) || z.x < G.camX - 160 || z.x > G.camX + VW + 160) continue;
    const r = z.T.bubble.r, x = z.x, y = z.y - z.h * 0.6, k = clamp(z.shield / (z.maxShield || 1), 0, 1), hit = z.shieldFlash > 0;
    c.save(); c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, r * 0.55, x, y, r);
    g.addColorStop(0, 'rgba(90,180,255,0)'); g.addColorStop(1, `rgba(120,200,255,${hit ? 0.45 : 0.14 + 0.12 * k})`);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = `rgba(170,225,255,${hit ? 0.9 : 0.35 + 0.35 * k})`; c.lineWidth = 2 + Math.sin(G.t * 6 + z.phase) * 0.6;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
}
