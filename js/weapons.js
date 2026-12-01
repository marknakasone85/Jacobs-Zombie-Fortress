'use strict';
// All the weapons: how they shoot (or swing), what they cost in the shop, and how they look.
// Ammo is unlimited. Weapons only differ in power, speed and range.
//   cd = seconds between shots   pellets = bullets per shot   spread = how wide they fly (radians)
//   dmg = damage per bullet      life = how long a bullet flies (sets the range)   pierce = zombies a bullet goes through
//   len = barrel length (where bullets come out)   grip = where the other hand holds it (0 = one hand)
//   radius = explosion size   blast = explosion damage (if it's not dmg)   lob = gravity on a lobbed grenade (auto-aim arcs it)
//   range = how far an instant shot reaches (laser, tesla)   pin/chill/roll: see the Harpoon Gun, Cryo Cannon and Ripsaw Launcher

const WEAPONS = [
  // v0.14 (the owner: "the 9mm is useless, we need to be more creative with guns. The minigun, quad rocket, antimaterial rifle
  // etc are what works, the others either don't have the range or are too weak", "the hammer is useless"): only guns that
  // reach the horde from the wall. Gone: the 9mm, shotguns, SMG, swords, the hammer, magnum, hand cannon, bolt-action,
  // flamethrowers, crossbow and plasma (saves get their coins back, js/game.js). New: the Scout Carbine (the starter),
  // Harpoon Gun, Ripsaw Launcher, Tesla Gun and Cryo Cannon. (id 'pistol' = the starter, so older saves keep it.)
  { id: 'pistol', name: 'Scout Carbine', price: 0, desc: 'Your starter rifle. It shoots far and every bullet goes through 2 zombies. Buy something bigger soon!',
    cd: 0.24, pellets: 1, spread: 0.02, speed: 1700, dmg: 16, life: 0.62, knock: 60, pierce: 2, kind: 'bullet', shake: 1.6, sfx: 'rifle', len: 40, grip: 18, bounds: [-20, 42, -11, 12] },
  { id: 'rifle', name: 'Assault Rifle', price: 90, desc: 'Strong, accurate and fully automatic. Every bullet goes through 2 zombies, right across the field.',
    cd: 0.1, pellets: 1, spread: 0.03, speed: 1700, dmg: 17, life: 0.66, knock: 55, pierce: 2, kind: 'bullet', shake: 2.2, sfx: 'rifle', len: 37, grip: 18, bounds: [-19, 38, -9, 14] },
  // pin = seconds every zombie it goes through is stuck to the ground (bosses less, see pinZombie in js/game.js)
  { id: 'harpoon', name: 'Harpoon Gun', price: 180, desc: 'A steel harpoon that goes through 6 zombies like a kebab and PINS them to the ground. Great for holding them off your wall!',
    cd: 0.75, pellets: 1, spread: 0, speed: 1500, dmg: 80, life: 0.85, knock: 0, pierce: 6, pin: 2.4, lob: 220, kind: 'harpoon', shake: 4, sfx: 'crossbow', len: 44, grip: 20, kick: 30, bounds: [-20, 58, -12, 12] },
  // A saw blade flies in an arc, lands and ROLLS along the ground (roll = speed), cutting every zombie it passes, small ones too.
  { id: 'saw', name: 'Ripsaw Launcher', price: 300, desc: 'Fires spinning saw blades. They land and roll along the ground, slicing through 12 zombies each. Even the little ones!',
    cd: 0.62, pellets: 1, spread: 0.02, speed: 950, dmg: 45, life: 2.2, knock: 40, pierce: 12, lob: 900, roll: 640, kind: 'saw', shake: 3, sfx: 'glaunch', len: 38, grip: 16, bounds: [-18, 46, -16, 14] },
  // id 'sniper': it was the 200-coin Sniper until the Bolt-Action Rifle came in (saves keep the id).
  { id: 'sniper', name: 'Anti-Materiel Rifle', price: 400, desc: 'The biggest sniper rifle there is. One MASSIVE shot that zips through 8 zombies and takes out a brute in one hit.',
    cd: 0.9, pellets: 1, spread: 0, speed: 3200, dmg: 250, life: 0.7, knock: 360, pierce: 8, kind: 'slug', shake: 7, sfx: 'sniper', len: 54, grip: 24, kick: 40, bounds: [-22, 55, -13, 11] },
  { id: 'rocket', name: 'Rocket Launcher', price: 450, desc: 'KA-BOOM! A huge blast that wrecks every zombie nearby.',
    cd: 1.0, pellets: 1, spread: 0.01, speed: 620, dmg: 320, life: 1.6, knock: 520, pierce: 1, kind: 'rocket', radius: 160, shake: 4, sfx: 'rocket', len: 31, grip: 12, kick: 120, bounds: [-24, 39, -12, 12] },
  // chill = how much of a freeze one hit adds: 1 = frozen solid for freeze seconds (frozen zombies take extra damage, js/grenades.js).
  { id: 'cryo', name: 'Cryo Cannon', price: 500, desc: 'Sprays freezing ice. A few hits and a zombie is FROZEN SOLID: it stops dead and takes extra damage. Freeze the horde at your wall!',
    cd: 0.07, pellets: 1, spread: 0.05, speed: 1250, dmg: 18, life: 0.7, knock: 10, pierce: 3, chill: 0.34, freeze: 3, kind: 'ice', shake: 0.6, sfx: 'cryo', len: 42, grip: 18, bounds: [-20, 48, -14, 13] },
  // Lightning: it hits the first zombie in line (range), then jumps from zombie to zombie (zapChain in js/barrels.js) and stuns them.
  { id: 'tesla', name: 'Tesla Gun', price: 600, desc: 'Shoots lightning! It jumps from zombie to zombie, up to 8 of them, right round riot shields, and shocks them so they stop for a moment.',
    cd: 0.55, pellets: 1, spread: 0, speed: 0, dmg: 75, life: 0, range: 950, knock: 60, pierce: 1, arcs: { jumps: 8, branch: 2, hop: 170, stun: 0.7 }, kind: 'tesla', shake: 3, sfx: 'shock', len: 36, grip: 16, bounds: [-18, 42, -16, 13] },
  // 2026-11-28 (the owner: "very weak, is it a 7.62x51?"): real rifle rounds now, 40 damage through 3 zombies (it was 11 through 1).
  { id: 'minigun', name: 'Minigun', price: 700, desc: 'Six spinning barrels firing 7.62 rifle rounds: every bullet hits hard and goes through 3 zombies. Nothing gets close.',
    cd: 0.05, pellets: 1, spread: 0.09, speed: 1700, dmg: 40, life: 0.5, knock: 70, pierce: 3, kind: 'bullet', shake: 2.2, sfx: 'mini', len: 43, grip: 6, bounds: [-10, 44, -13, 15] },
  { id: 'glauncher', name: 'Grenade Launcher', price: 750, desc: 'Lobs grenades in an arc. They bounce once, then BOOM! It aims the arc for you at the zombie you shoot at.',
    cd: 0.55, pellets: 1, spread: 0.01, speed: 820, dmg: 230, life: 1.6, knock: 420, pierce: 1, kind: 'gl', radius: 135, lob: 1100, shake: 3, sfx: 'glaunch', len: 30, grip: 15, kick: 30, bounds: [-21, 31, -12, 14] },
  // 2026-11-28 (the owner: "expensive and weak... a giant red laser"): 150 a zap (it was 55), right across the screen, a thick beam (beam = half its width).
  { id: 'laser', name: 'Laser Cannon', price: 1000, desc: 'A GIANT red laser beam that burns through EVERY zombie in a line, right across the screen.',
    cd: 0.3, pellets: 1, spread: 0, speed: 0, dmg: 150, life: 0, range: 1500, beam: 12, knock: 160, pierce: 999, kind: 'laser', shake: 5, sfx: 'laser', len: 35, grip: 14, bounds: [-12, 38, -11, 10] },
  { id: 'quad', name: 'Quad Rocket System', price: 1200, desc: 'The ultimate weapon! Four high explosive rockets at once. They fly far, smash through 5 zombies each and end in HUGE explosions.',
    cd: 1.5, pellets: 4, spread: 0.05, speed: 700, dmg: 120, blast: 450, life: 1.0, knock: 330, pierce: 5, kind: 'hrocket', radius: 200, shake: 9, sfx: 'quad', len: 36, grip: 14, kick: 170, bounds: [-16, 38, -21, 16] },
];
const WMAP = Object.assign(Object.create(null), Object.fromEntries(WEAPONS.map(w => [w.id, w])));   // only real guns: names like "constructor" from a friend's device find nothing
const isFlame = kind => kind === 'flame';   // the Flame Turret's fire (js/fort.js)
const wRange = w => (w.range || w.speed * w.life);   // (the laser and the Tesla Gun say how far they reach)

// Draws a gun pointing right, with the shooting hand at (0, 0).
function drawGun(c, id, t = 0, loaded = true) {
  switch (id) {
    case 'pistol': {   // the Scout Carbine: short stock, a little red-dot sight, a short magazine
      poly(c, [-18, -3, -4, -3.5, -4, 2.5, -9, 2.5, -18, 6.5], '#4f6340');         // short olive stock
      c.fillStyle = '#3c4c30'; c.fillRect(-15, -1.2, 8, 2);                           // its cut-out
      c.fillStyle = '#1c1d22'; c.fillRect(-19.5, -3.5, 2.5, 10.5);                    // butt pad
      fillRR(c, -5, -5, 21, 8, 2, '#2a2c33');                                         // receiver
      c.fillStyle = '#3c3f4a'; c.fillRect(-4, -4.3, 19, 1.4);                         // shine
      fillRR(c, 14, -4.5, 13, 7, 2, '#4f6340');                                       // olive handguard
      c.fillStyle = '#3c4c30'; for (const x of [17, 20.5, 24]) c.fillRect(x, -3, 1.5, 3.5);
      c.fillStyle = '#33363e'; c.fillRect(26, -3.7, 11, 2.4);                         // barrel
      c.fillStyle = '#1c1d22'; c.fillRect(36.5, -4.4, 3.5, 3.8); c.fillRect(31, -6.5, 1.6, 3);   // flash hider, front sight
      c.fillStyle = '#17181d'; c.fillRect(1, -6.5, 12, 1.6);                          // rail
      fillRR(c, 3, -11, 9, 5, 2, '#17181d');                                          // the red-dot sight
      c.fillStyle = '#34363f'; c.fillRect(4, -10.2, 6, 1.1);
      fillRR(c, 10.4, -10.4, 2, 3.8, 0.9, '#ff4136');                                 // its red lens
      c.fillStyle = '#ffb3ad'; c.fillRect(10.9, -9.9, 0.8, 1.2);
      poly(c, [6, 3, 10.5, 3, 11.5, 10, 7, 10.5], '#1f2026');                        // short magazine
      poly(c, [-2.5, 2, 1.5, 2, 0.5, 9, -3.5, 9], '#17181d');                         // pistol grip
      break;
    }
    case 'rifle': {
      poly(c, [-19, -3, -3, -4, -3, 3, -19, 6], '#1f2026');
      fillRR(c, -4, -5, 22, 8, 2, '#2c2e36');
      c.fillStyle = '#3b3e48'; c.fillRect(18, -3.5, 20, 3);
      c.fillStyle = '#22242a'; c.fillRect(32, -6, 2, 3);
      fillRR(c, 14, -4.5, 9, 7, 1.5, '#4f6340');
      poly(c, [6, 3, 11, 3, 13.5, 14, 8.5, 14], '#17181d');
      c.fillStyle = '#111'; c.fillRect(1, -9, 10, 4);
      c.fillStyle = '#17181d'; c.fillRect(-2, 2, 4, 6);
      break;
    }
    case 'harpoon': {   // a speargun crossed with a little whaling cannon: a barbed harpoon on top, a rope reel underneath
      circle(c, 9, 8, 4.4, '#2b3138'); circle(c, 9, 8, 3.3, '#c8a56a');               // the rope reel (behind the body)
      c.save(); c.strokeStyle = '#9c7d48'; c.lineWidth = 0.6;
      c.beginPath(); c.arc(9, 8, 2.3, 0, Math.PI * 2); c.moveTo(10.4, 8); c.arc(9, 8, 1.4, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#c8a56a'; c.lineWidth = 1.1;                                   // the rope runs forward to the muzzle
      c.beginPath(); c.moveTo(12.5, 9.5); c.quadraticCurveTo(26, 9.5, 38, 6); c.stroke();
      c.restore();
      circle(c, 9, 8, 1.1, '#2b3138');
      poly(c, [-20, -1, -5, -2, -5, 5, -12, 5, -20, 9], '#6b4529');                   // wooden stock
      c.fillStyle = '#8a5d38'; c.fillRect(-18, 0, 12, 1.4);
      c.fillStyle = '#2a2420'; c.fillRect(-21, -1.4, 2.5, 10.8);                      // butt pad
      fillRR(c, -6, -1.5, 45, 7.5, 3, '#4a5662');                                     // the body
      c.fillStyle = '#62707e'; c.fillRect(-4, -0.6, 41, 1.5);                         // shine
      c.fillStyle = '#b08a3a'; c.fillRect(8, -1.5, 2.2, 7.5); c.fillRect(27, -1.5, 2.2, 7.5);   // brass bands
      c.fillStyle = '#2b3138'; c.fillRect(-3, -1.9, 41, 1.2);                         // the track the harpoon sits in
      fillRR(c, -6, -6.5, 4.5, 5, 1, '#2b3138');                                      // rear sight
      if (loaded) { c.save(); c.translate(0, -2.5); wpnHarpoon(c, -3, 58); c.restore(); }
      fillRR(c, 36.5, -7.5, 7.5, 13.5, 2.5, '#38424c');                               // the cannon mouth
      c.fillStyle = '#56636f'; c.fillRect(37.5, -6.5, 1.6, 11.5);
      c.fillStyle = '#b08a3a'; c.fillRect(41, -7.5, 1.6, 13.5);
      if (!loaded) {   // fired: the rope hangs out of the empty mouth
        circle(c, 44, -2.5, 2.2, '#1a1e23');
        c.save(); c.strokeStyle = '#c8a56a'; c.lineWidth = 1.2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(44, -2); c.quadraticCurveTo(50, 0, 47, 7); c.stroke(); c.restore();
      }
      poly(c, [17.5, 5.5, 22.5, 5.5, 23.5, 12, 18.5, 12], '#2a2420');                // front grip
      poly(c, [-3, 5, 1.5, 5, 0.5, 11, -4, 11], '#2a2420');                           // pistol grip
      break;
    }
    case 'saw': {   // a boxy launcher with hazard stripes; the next saw blade spins at the front in a half guard
      poly(c, [-18, -3, -8, -4, -8, 3, -12, 3, -18, 7], '#2c2e36');                   // stub stock
      fillRR(c, 3, -15, 12, 7, 1.5, '#2c2e36');                                       // the blade magazine on top
      c.fillStyle = '#c7ced6'; for (const y of [-13.6, -11.9, -10.2]) c.fillRect(4, y, 10, 0.9);
      fillRR(c, -9, -9, 34, 14, 2.5, '#3a3d45');                                      // the box
      c.fillStyle = '#4c505b'; c.fillRect(-8, -8.3, 32, 1.6);                         // shine
      wpnHazard(c, 1, -5.5, 19, 5);                                                   // hazard panel
      c.fillStyle = '#26282e'; c.fillRect(-6, 1.8, 28, 1.2);
      fillRR(c, 23, -5.5, 11, 6, 1.5, '#2c2e36');                                     // the arm that holds the blade
      drawSawBlade(c, 33, -2.5, t * 30, 8.5);
      c.save(); c.lineCap = 'butt';                                                   // the half guard over the top
      c.strokeStyle = '#26282e'; c.lineWidth = 4.2; c.beginPath(); c.arc(33, -2.5, 10.6, Math.PI * 0.95, Math.PI * 2.05); c.stroke();
      c.strokeStyle = '#ffd23f'; c.lineWidth = 2.6; c.beginPath(); c.arc(33, -2.5, 10.6, Math.PI, Math.PI * 2); c.stroke();
      c.restore();
      circle(c, 33, -2.5, 1.6, '#26282e');                                            // axle
      poly(c, [14, 5, 18.5, 5, 19.5, 12, 15, 12], '#1c1c22');                         // front grip
      poly(c, [-3, 5, 1.5, 5, 0.5, 11.5, -4, 11.5], '#1c1c22');                       // pistol grip
      break;
    }
    case 'sniper': {   // the Anti-Materiel Rifle: muzzle brake, bipod and a big scope
      poly(c, [-22, -3, -2, -4, -2, 3, -12, 3, -22, 7], '#4b5a32');
      fillRR(c, -3, -4.5, 20, 7, 2, '#26282e');
      c.fillStyle = '#33363e'; c.fillRect(16, -3, 35, 2.5);
      c.fillStyle = '#1c1d22'; c.fillRect(50, -4.2, 5, 5);               // muzzle brake
      fillRR(c, 1, -12.5, 18, 5.5, 2.5, '#121317');                       // scope
      circle(c, 19, -9.7, 2.2, '#4ad0ff');
      c.fillStyle = '#121317'; c.fillRect(5, -7.5, 2, 3.5); c.fillRect(13, -7.5, 2, 3.5);
      c.strokeStyle = '#222'; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(37, -1); c.lineTo(33, 10); c.moveTo(37, -1); c.lineTo(41, 10); c.stroke();
      c.fillStyle = '#17181d'; c.fillRect(-1, 2, 4, 6);
      break;
    }
    case 'rocket': {
      fillRR(c, -24, -6, 55, 11, 3.5, '#5b6b34');
      c.fillStyle = '#44512a'; c.fillRect(-12, -6, 3, 11); c.fillRect(20, -6, 3, 11);
      c.fillStyle = '#2b2f22'; c.fillRect(-24, -6.5, 3, 12); c.fillRect(28, -6.5, 3, 12);
      c.fillStyle = '#1c1d22'; c.fillRect(-2, 4, 4, 7); c.fillRect(10, 4, 4, 6);
      fillRR(c, 3, -11.5, 8, 5.5, 1.5, '#1c1d22');
      if (loaded) poly(c, [31, -4.5, 39, -0.5, 31, 3.5], '#d6452f');
      break;
    }
    case 'tesla': {   // copper coils, a glass bulb with a little lightning inside, a fork at the front
      poly(c, [-17, -2, -4, -4, -4, 3, -10, 3, -17, 7], '#2d3140');                   // stock
      c.fillStyle = '#20232e'; c.fillRect(-18, -2.5, 2.5, 10);
      fillRR(c, -6, -6, 15, 10, 3, '#3a4152');                                        // body
      c.fillStyle = '#4c5569'; c.fillRect(-5, -5.2, 13, 1.5);
      c.fillStyle = '#5a3a20'; c.fillRect(8, -5, 21, 5);                              // the core under the coils
      for (let i = 0; i < 9; i++) fillRR(c, 8.5 + i * 2.3, -6.5, 1.9, 8, 0.9, i % 2 ? '#b8662e' : '#e08a4a');   // copper coils
      c.fillStyle = 'rgba(255,225,190,.55)'; c.fillRect(8.5, -6, 20.5, 1);
      fillRR(c, 28, -7, 3.5, 9, 1, '#3a4152');                                        // the fork's base
      c.fillStyle = '#aab3c4'; c.fillRect(30, -6.6, 5, 1.6); c.fillRect(30, 0.6, 5, 1.6);   // the two prongs
      circle(c, 35.3, -5.8, 1.5, '#dfe6f2'); circle(c, 35.3, 1.4, 1.5, '#dfe6f2');
      fillRR(c, -0.5, -8, 6, 2.5, 1, '#8a8f9c');                                      // the bulb's socket
      circle(c, 2.5, -11.5, 4.5, 'rgba(40,70,120,.55)');                              // the glass bulb
      const fr = Math.floor(t * 18), base = hash(fr) * Math.PI * 2;
      c.save(); c.globalCompositeOperation = 'lighter';
      wpnGlow(c, 2.5, -11.5, 4.4, '80,160,255', 0.7 + 0.3 * hash(fr));
      c.strokeStyle = '#eef9ff'; c.lineWidth = 0.45; c.lineJoin = 'round'; c.beginPath();
      for (let k = 0; k < 4; k++) {   // little bolts from the middle out to the glass, new ones every frame
        const a = base + k * Math.PI / 2 + (hash(fr * 5 + k) - 0.5) * 0.6;
        c.moveTo(2.5 + Math.cos(a), -11.5 + Math.sin(a));
        for (let j = 1; j <= 3; j++) {
          const d = 1 + j * 1.05, w = j < 3 ? (hash(fr * 9 + k * 3 + j) - 0.5) * 1.4 : 0;
          c.lineTo(2.5 + Math.cos(a) * d - Math.sin(a) * w, -11.5 + Math.sin(a) * d + Math.cos(a) * w);
        }
      }
      c.stroke();
      circle(c, 2.5, -11.5, 1, '#ffffff');
      c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 23);                                   // the fork glows blue
      wpnGlow(c, 36, -2.2, 6.5, '70,150,255', 0.9); circle(c, 36, -2.2, 1.3, '#dff4ff');
      c.restore();
      c.save(); c.strokeStyle = 'rgba(225,240,255,.85)'; c.lineWidth = 0.7;
      c.beginPath(); c.arc(2.5, -11.5, 4.5, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = '#ffffff'; c.lineWidth = 0.9; c.beginPath(); c.arc(2.5, -11.5, 3.2, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
      c.restore();
      poly(c, [14, 1.5, 18.5, 1.5, 19.5, 9, 15, 9], '#1f2230');                       // front grip
      poly(c, [-3, 3.5, 1.5, 3.5, 0.5, 10, -4, 10], '#1f2230');                       // pistol grip
      break;
    }
    case 'cryo': {   // white and ice blue, a frosty tank underneath, a wide nozzle breathing cold
      c.save(); c.strokeStyle = '#5f9fc0'; c.lineWidth = 1.6;                          // the pipe from the tank
      c.beginPath(); c.moveTo(14, 5); c.quadraticCurveTo(22, 5, 25, -1); c.stroke(); c.restore();
      fillRR(c, 3, 1.5, 13, 9.5, 4.5, '#9fd8f2');                                     // the tank of freezing stuff
      c.fillStyle = '#e6f7ff'; c.fillRect(5, 3, 9, 1.4);
      c.fillStyle = '#5f9fc0'; c.fillRect(6, 1.5, 1.4, 9.5); c.fillRect(11.6, 1.5, 1.4, 9.5);
      c.save(); rr(c, 3, 1.5, 13, 9.5, 4.5); c.clip();                               // frost on it
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(3, 12); c.lineTo(3, 8.4);
      for (let x = 3; x < 15.9; x += 4.33) c.quadraticCurveTo(x + 2.2, 7.3 + hash(x) * 0.8, x + 4.33, 8.6);
      c.lineTo(16, 12); c.fill(); c.restore();
      poly(c, [7, 10.6, 8, 10.6, 7.5, 12.6], '#f2fbff'); poly(c, [11.8, 10.6, 12.7, 10.6, 12.25, 12.1], '#f2fbff');   // icicles
      poly(c, [-18, -2, -6, -4, -6, 3, -11, 3, -18, 7], '#cfdbe6');                   // stock
      c.fillStyle = '#7f93a6'; c.fillRect(-19, -2.5, 2.5, 10);                        // butt pad
      fillRR(c, -7, -6, 31, 9.5, 4, '#eef4f9');                                       // body
      c.fillStyle = '#ffffff'; c.fillRect(-5, -5.2, 27, 1.6);
      c.fillStyle = '#7fc9ee'; c.fillRect(-4, -1.2, 26, 1.8);                         // ice-blue stripe
      c.fillStyle = '#b9c7d4'; c.fillRect(23, -4.8, 11, 4.6);                         // barrel
      c.fillStyle = '#8fa3b6'; for (const x of [25.5, 29]) c.fillRect(x, -5.6, 1.5, 6.2);   // cooling fins
      poly(c, [33, -5.5, 42, -8.5, 42, 3.5, 33, 0.5], '#dfe9f2');                      // the wide nozzle
      poly(c, [33, -5.5, 42, -8.5, 42, -6.8, 33, -4.3], '#ffffff');
      c.fillStyle = '#a9bccd'; c.fillRect(40.6, -8.4, 1.8, 11.8);
      c.save(); c.globalCompositeOperation = 'lighter';                               // cold light in its mouth
      c.save(); c.translate(42.5, -2.5); c.scale(0.6, 1); wpnGlow(c, 0, 0, 9, '120,210,255', 0.75); c.restore();
      c.fillStyle = 'rgba(190,240,255,.85)'; c.beginPath(); c.ellipse(42.4, -2.5, 1.3, 4.8, 0, 0, Math.PI * 2); c.fill();
      c.restore();
      c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(33, 0.5); c.lineTo(42, 3.5); c.lineTo(42, 2.3); c.lineTo(33, -0.4); c.fill();   // frost on its rim
      for (const [x, l] of [[35.5, 2.2], [38.2, 3.2], [40.6, 2.4]]) { const y = 0.5 + (x - 33) / 3; poly(c, [x - 0.7, y - 0.3, x + 0.7, y + 0.2, x, y + l], '#f2fbff'); }   // icicles
      wpnFrostStar(c, 45, -9.5, 2.1); wpnFrostStar(c, 38, 6.8, 1.5); wpnFrostStar(c, 10, -8.8, 1.4);
      poly(c, [17.5, 3.5, 21.5, 3.5, 22, 10, 18, 10], '#5b6878');                      // front grip
      poly(c, [-3, 3, 1.5, 3, 0.5, 10, -4, 10], '#5b6878');                           // pistol grip
      break;
    }
    case 'glauncher': {   // a revolver grenade launcher with a big drum
      poly(c, [-21, -3, -6, -4, -6, 4, -21, 7], '#3a3d34');                  // stock
      c.fillStyle = '#2a2c26'; c.fillRect(-21, -3, 2.5, 10);
      fillRR(c, -7, -6, 10, 10, 2, '#2c2e36');                               // frame
      fillRR(c, 1, -10, 15, 19, 5, '#4a4e3e');                               // the drum full of grenades
      c.fillStyle = '#383b2f'; for (const y of [-6, -0.5, 5]) c.fillRect(1.5, y - 1, 14, 2);
      fillRR(c, 15, -6, 16, 9, 3, '#3a3d34');                                // fat barrel
      c.fillStyle = '#23251f'; c.fillRect(29, -5, 2, 7);
      c.fillStyle = '#c9a227'; c.fillRect(17, -6, 2, 9);                     // brass band
      fillRR(c, 18, 3, 6, 9, 2, '#23251f');                                  // front grip
      c.fillStyle = '#1c1c22'; c.fillRect(-4, 3, 4, 9);                      // pistol grip
      c.fillStyle = '#111'; c.fillRect(8, -12, 4, 2.5);                      // sight
      break;
    }
    case 'quad': {   // four rocket tubes in one big box
      fillRR(c, -16, -20, 50, 26, 3, '#4e5a36');                             // the pod
      c.fillStyle = '#3e4a2a'; c.fillRect(-16, -8, 50, 2);
      c.fillStyle = '#ffd23f'; c.fillRect(20, -20, 3, 26); c.fillRect(-10, -20, 3, 26);   // warning bands
      fillRR(c, 32, -20, 6, 26, 2, '#3a4428');                               // the front, with the tube ends
      for (const ty of [-14, -1]) { circle(c, 35, ty, 4, '#1a1a1a'); if (loaded) circle(c, 35, ty, 2.2, '#d6452f'); }
      c.fillStyle = '#1c1c22'; c.fillRect(2, 6, 4, 10); c.fillRect(14, 6, 4, 7);   // grips
      fillRR(c, 4, -25, 10, 5, 1.5, '#2a2c26');                              // sight
      break;
    }
    case 'minigun': {
      fillRR(c, -10, -7, 23, 13, 3, '#34363e');
      const off = Math.floor(t * 30) % 2 ? 0.7 : 0;
      c.fillStyle = '#5a5d66';
      for (let i = 0; i < 3; i++) c.fillRect(13, -4.5 + i * 3 + off, 31, 2);
      c.fillStyle = '#222'; c.fillRect(24, -6, 3, 10); c.fillRect(41, -6, 3, 10);
      fillRR(c, -3, 6, 11, 8, 2, '#4f6340');
      c.strokeStyle = '#222'; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(-2, -7); c.quadraticCurveTo(4, -13, 9, -7); c.stroke();
      break;
    }
    case 'laser': {   // a big white cannon glowing red inside
      fillRR(c, -12, -6, 34, 11, 5, '#e6ebf2');
      fillRR(c, -2, -3, 20, 4, 2, `rgba(255,60,50,${0.75 + Math.sin(t * 8) * 0.25})`);
      c.fillStyle = '#9aa3b5'; c.fillRect(21, -5, 12, 8);
      poly(c, [2, -6, 10, -6, 6, -11], '#b8c0cf'); poly(c, [2, 5, 10, 5, 6, 10], '#b8c0cf');
      circle(c, 35, -1, 2.8, '#ff4a3a');
      c.fillStyle = '#17181d'; c.fillRect(-1, 4, 4, 5);
      break;
    }
  }
}

// Pictures of each gun for the shop and the HUD.
const ICON = {}, ICON_URL = {};
let MEDKIT_URL = '';
function makeIcons() {
  for (const w of WEAPONS) {
    const cv = document.createElement('canvas'); cv.width = 240; cv.height = 96;
    const c = cv.getContext('2d'), [x0, x1, y0, y1] = w.bounds;
    const s = Math.min(216 / (x1 - x0), 80 / (y1 - y0), 5.2);
    c.translate(120 - ((x0 + x1) / 2) * s, 48 - ((y0 + y1) / 2) * s); c.scale(s, s);
    drawGun(c, w.id, 0.3, true);
    ICON[w.id] = cv; ICON_URL[w.id] = cv.toDataURL();
  }
  const cv = document.createElement('canvas'); cv.width = 240; cv.height = 96;
  const c = cv.getContext('2d');
  fillRR(c, 86, 18, 68, 60, 10, '#f2f2f2'); fillRR(c, 86, 18, 68, 12, 6, '#d8d8d8');
  fillRR(c, 106, 10, 28, 12, 4, '#9a9aa6');
  c.fillStyle = '#e8413a'; c.fillRect(113, 36, 14, 34); c.fillRect(103, 46, 34, 14);
  MEDKIT_URL = cv.toDataURL();
}

// ---- The new guns' shots (v0.14), drawn from js/game.js -------------------
// A harpoon along y = 0, from its tail at x0 to its tip at x1: a steel shaft, a barbed head, an eye for the rope.
function wpnHarpoon(c, x0, x1) {
  const h = x1 - 9;
  c.fillStyle = '#8e99a6'; c.fillRect(x0, -1.2, h - x0 + 1, 2.4);                  // shaft
  c.fillStyle = '#e2e8ef'; c.fillRect(x0, -1.2, h - x0 + 1, 0.9);
  c.fillStyle = '#5b6470'; c.fillRect(x0 - 1, -1.9, 2.6, 3.8);                      // the eye the rope is tied to
  c.fillStyle = '#5b6470'; c.fillRect(h - 3, -1.6, 1.6, 3.2);                       // a collar behind the head
  poly(c, [x1, 0, x1 - 8, -3.6, x1 - 12.5, -4.8, x1 - 9, -1.2, x1 - 9, 1.2, x1 - 12.5, 4.8, x1 - 8, 3.6], '#b4bec9');   // the barbed head
  poly(c, [x1, 0, x1 - 8, -3.6, x1 - 12.5, -4.8, x1 - 9, -1.2, x1 - 9, 0], '#eef2f6');
}
// A flying harpoon: (x, y) is its TIP, pointing along a, with a bit of rope flapping behind it.
function drawHarpoon(c, x, y, a) {
  c.save(); c.translate(x, y); c.rotate(a);
  if (Math.cos(a) < 0) c.scale(1, -1);   // keep the shine on top when it flies left
  c.strokeStyle = '#c8a56a'; c.lineWidth = 1.3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-46, 0); c.quadraticCurveTo(-52, 3.2, -58, 0.6); c.quadraticCurveTo(-63, -1.4, -68, 1); c.stroke();
  wpnHarpoon(c, -46, 0);
  c.restore();
}
// A harpoon stuck right through a zombie: centred at (x, y) along a, len long; the head out the end a points to,
// the tail with a stub of rope (hanging down) out of the other.
function drawStuckHarpoon(c, x, y, a, len) {
  const h = len / 2, ca = Math.cos(a), sa = Math.sin(a);
  c.save(); c.translate(x, y); c.rotate(a);
  if (ca < 0) c.scale(1, -1);
  wpnHarpoon(c, -h, h);
  c.restore();
  const tx = x - ca * h, ty = y - sa * h;
  c.save(); c.strokeStyle = '#c8a56a'; c.lineWidth = 1.3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx - ca * 6, ty - sa * 6 + 1, tx - ca * 8, ty - sa * 8 + 7); c.stroke();
  c.restore();
}
// A steel circular saw blade of radius r, turned by rot, with a faint blur ring because it spins so fast.
function drawSawBlade(c, x, y, rot, r = 11) {
  const n = Math.max(8, Math.round(r * 1.15)), st = Math.PI * 2 / n;
  c.save(); c.translate(x, y);
  c.globalAlpha = 0.25; circle(c, 0, 0, r + 1.8, '#e4ebf3'); c.globalAlpha = 1;   // the blur of the teeth
  c.save(); c.rotate(rot);
  c.beginPath();
  for (let i = 0; i < n; i++) {   // saw teeth: up a slope to the point, then a sharp drop
    const a = i * st;
    c.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    c.lineTo(Math.cos(a + st * 0.8) * r, Math.sin(a + st * 0.8) * r);
  }
  c.closePath(); c.fillStyle = '#a9b4c0'; c.fill();
  c.strokeStyle = '#5d6774'; c.lineWidth = Math.max(0.5, r * 0.06); c.stroke();
  c.restore();
  circle(c, 0, 0, r * 0.7, '#cdd5de');                                             // the plate
  c.fillStyle = '#eef3f8'; c.beginPath(); c.arc(0, 0, r * 0.62, Math.PI * 1.05, Math.PI * 1.55); c.arc(0, 0, r * 0.4, Math.PI * 1.55, Math.PI * 1.05, true); c.fill();   // shine
  c.rotate(rot);
  c.strokeStyle = '#8f9aa7'; c.lineWidth = Math.max(0.5, r * 0.08); c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; c.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); c.arc(0, 0, r * 0.5, a, a + 0.9); }
  c.stroke();
  circle(c, 0, 0, r * 0.3, '#6e7885');                                             // the hub
  circle(c, 0, 0, r * 0.15, '#1c1f25');                                            // the hole
  c.restore();
}
// A flying ice shard: (x, y) is its TIP, pointing along a, about 14 long. k = 1 when it's fired, down to 0 as it melts away.
function drawIceShard(c, x, y, a, k = 1) {
  k = clamp(k, 0, 1);
  if (k <= 0) return;
  const s = 0.45 + 0.55 * k;
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  c.globalAlpha = Math.min(1, k * 1.6);
  c.globalCompositeOperation = 'lighter';                                          // a soft cold glow
  c.save(); c.translate(-7, 0); c.scale(1, 0.55); wpnGlow(c, 0, 0, 11, '110,190,255', 0.55); c.restore();
  c.globalCompositeOperation = 'source-over';
  poly(c, [0, 0, -5, -3, -14, -1.2, -12, 0, -14, 1.4, -5, 3], '#8fd2f2');
  poly(c, [0, 0, -5, -3, -14, -1.2, -7, -0.3], '#d4f1ff');
  poly(c, [-1.5, 0, -6, -1, -11, 0, -6, 0.9], '#ffffff');                          // the white core
  c.restore();
}
// Yellow and black hazard stripes in a box (the Ripsaw Launcher).
function wpnHazard(c, x, y, w, h) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = '#ffd23f'; c.fillRect(x, y, w, h);
  c.fillStyle = '#1c1c22';
  for (let i = -h; i < w; i += 5) poly(c, [x + i, y + h, x + i + 2.5, y + h, x + i + 2.5 + h, y, x + i + h, y]);
  c.restore();
}
// A soft round glow fading out to nothing (rgb = 'r,g,b'; a = its alpha in the middle).
function wpnGlow(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
}
// A little six-pointed frost crystal (the Cryo Cannon).
function wpnFrostStar(c, x, y, r) {
  c.save(); c.strokeStyle = '#ffffff'; c.lineWidth = Math.max(0.6, r * 0.35); c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + Math.PI / 2, dx = Math.cos(a) * r, dy = Math.sin(a) * r; c.moveTo(x - dx, y - dy); c.lineTo(x + dx, y + dy); }
  c.stroke(); c.restore();
}
