'use strict';
// THE FORT: walls, watchtowers with fixed weapons, traps, barrel spots, and the generator in the middle.
// Every fort level (js/levels.js, L.fort) lists its build spots. DAY = build time (tap a glowing sign, or press B),
// NIGHT = one wave of zombies. The players stay inside, behind the walls. If the generator is wrecked, the fort falls.
// Pictures are in js/fortart.js. Everything here runs on the host; Wi-Fi guests get the pads in the snapshot (ft).

// Walls: zombies have to smash through them. The inner walls start as wooden barricades. Players can stand on top.
const WALLS = Object.assign(Object.create(null), {
  wood: { name: 'Wooden Barricade', price: 40, hp: 450, w: 34, h: 92, desc: 'Sharpened logs. Zombies have to smash through it.' },
  stone: { name: 'Stone Wall', price: 90, hp: 1300, w: 42, h: 118, desc: 'Big stone blocks: three times as tough, and taller.' },
  steel: { name: 'Steel Wall', price: 200, hp: 3000, w: 44, h: 132, desc: 'Riveted steel with spikes. Only bosses and bombs get through fast.' },
  // v0.15: the Super Fortress's final wall (drawTitanWall in js/fortart.js). Not in WALL_ORDER: nobody builds one, it's just there.
  titan: { name: 'Titan Wall', price: 0, hp: 16000, w: 76, h: 170, desc: 'The final wall: reinforced concrete and steel.' },
});
const WALL_ORDER = ['wood', 'stone', 'steel'];
// Fixed weapons on the watchtowers. Since v0.10 (the owner: "I can play the whole game by not even moving... maybe when
// they're installed, they shouldn't have auto mode. That can just be an upgrade that comes later") a new gun only fires
// when a player jumps up onto its tower and shoots (full speed, full range, aimed). up = [Auto-Fire price, Power Up price].
// Auto-Fire (level 2) = it also fires on its own, slower and not as far (AUTO). Power Up (level 3) = 60% more damage, faster,
// and (v0.42) POWER_REACH further.
// v0.42 (the owner: "The weapons that are mounted... they don't have like the range or the damage. I think there can be some
// diversity there, with fire rate, damage, range, just like the ones in the gun store"; picked all four new guns and "rework
// them"): every gun reaches well past the outer wall and has its own strength (the build cards show Damage, Fire rate and
// Range bars: turretBars), POWER UP adds range too (POWER_REACH; the Flame Turret its own `reach`), and four new guns: the
// Sniper Cannon (the longest reach, one huge shot through a line), the Tesla Coil (chain lightning round shields, stuns),
// the Railgun Turret (a beam through EVERY zombie in a line, fireLaser) and the Cryo Turret (freezes the crowd at the wall).
// Lobbed guns need speed^2 / lob >= range or their arc can't reach it (lobAim would give up and they'd fire flat and short).
const TURRETS = Object.assign(Object.create(null), {
  mg: { name: '.50 BMG Heavy Machine Gun', price: 90, up: [100, 130], kind: 'bullet', cd: 0.08, dmg: 40, pierce: 2, speed: 1800, life: 0.64, spread: 0.03, knock: 60, sfx: 'mini', range: 1100,
    desc: 'A huge mounted machine gun: big .50 rounds through 2 zombies, 12 a second. Good at everything.' },
  // v0.5 (the owner: "the mounted guns could be more diverse... minigun, 40 mm grenade, cross-bow, some sort of missile system").
  // lob = gravity (the bullet code uses wp.lob for 'gl'; bolts fall at 650), so lobAim aims the arc. skewer = the bolt goes
  // through zombies instead of blowing up. salvo = how many rockets at once.
  xbow: { name: 'Heavy Crossbow', price: 110, up: [110, 140], kind: 'bolt', skewer: true, lob: 650, cd: 0.85, dmg: 160, pierce: 8, speed: 1750, life: 1.0, spread: 0.01, knock: 280, sfx: 'crossbow', range: 1250,
    desc: 'Giant steel bolts that go right through a whole line of zombies (8 of them).' },
  gl40: { name: '40mm Grenade Launcher', price: 130, up: [140, 160], kind: 'gl', lob: 900, cd: 0.45, dmg: 80, blast: 80, radius: 95, knock: 260, speed: 1050, life: 2.4, spread: 0.03, pierce: 1, sfx: 'glaunch', range: 1150,
    desc: 'Lobs 40mm grenades, two a second: booms right in the middle of the crowd.' },
  minigun: { name: '7.62 Minigun', price: 150, up: [150, 180], kind: 'bullet', cd: 0.04, dmg: 24, pierce: 2, speed: 1800, life: 0.58, spread: 0.06, knock: 30, sfx: 'mini', range: 1000,
    desc: 'Six spinning barrels: a storm of 7.62 bullets, 25 a second. The fastest gun there is.' },
  cannon: { name: 'Cannon', price: 160, up: [170, 190], kind: 'ball', cd: 1.2, dmg: 360, blast: 360, radius: 150, knock: 620, speed: 1080, life: 2.9, lob: 700, spread: 0, pierce: 1, sfx: 'hcannon', range: 1400,
    desc: 'BOOM! Lobs iron cannonballs far out that blow up whole crowds.' },
  missile: { name: 'Missile Launcher', price: 220, up: [220, 240], kind: 'rocket', salvo: 4, cd: 1.6, dmg: 130, blast: 130, radius: 120, knock: 420, speed: 820, life: 2.0, spread: 0.07, pierce: 1, sfx: 'rocket', range: 1500,
    desc: 'A missile system: 4 rockets at once that blow up all over the crowd, far out on the field.' },
  // v0.11 (the owner: "one tower be like one of the player weapons that you can pick"): not a mounted gun but sandbags up on
  // the tower, where you fire YOUR OWN gun harder and further (NEST, by level). up = [SANDBAGS price, SCOPE price].
  nest: { name: "Gunner's Nest", nest: true, price: 60, up: [90, 140], cd: 1, dmg: 0, range: 0, kind: 'bullet', sfx: null,
    desc: 'Sandbags up on the tower: fire YOUR OWN gun from up high, 30% harder and further. It never fires by itself.' },
  // v0.39 (the owner: "the flamethrower has a really short range even when it's fully upgraded"): its fire used to fly
  // about 250 px (speed 560, life 0.5, drag 2.2), so even from Tower 3 it never reached the outer wall. Now a long jet of
  // burning fuel (drag/rise: updateBullets) that reaches past the outer wall; POWER UP makes it reach `reach` times further.
  flame: { name: 'Flame Turret', price: 120, up: [130, 150], kind: 'flame', cd: 0.035, dmg: 9, pierce: 3, speed: 1000, life: 0.85, drag: 1, rise: 30, spread: 0.1, knock: 10, sfx: null, range: 600, reach: 1.25,
    desc: 'A long jet of fire that reaches out over your walls and burns right through the crowd (mummies burn extra!).' },
  // ---- v0.42: the four new ones (NEW_KINDS: they go at the end of FORT_KINDS)
  cryo: { name: 'Cryo Turret', price: 140, up: [150, 170], kind: 'ice', cd: 0.08, dmg: 12, pierce: 3, chill: 0.3, freeze: 3, speed: 1300, life: 0.6, spread: 0.05, knock: 8, sfx: 'cryo', range: 750,
    desc: 'Sprays freezing ice: a few hits and they are FROZEN SOLID at your wall, and frozen zombies take extra damage.' },
  sniper: { name: 'Sniper Cannon', price: 180, up: [200, 240], kind: 'slug', cd: 1.5, dmg: 450, pierce: 10, speed: 3600, life: 0.55, spread: 0, knock: 420, sfx: 'sniper', range: 1900,
    desc: 'The longest reach of all: one HUGE slow shot right across the field, through 10 zombies. Picks off big ones far out.' },
  tesla: { name: 'Tesla Coil', price: 200, up: [220, 260], kind: 'tesla', cd: 0.6, dmg: 80, range: 800, knock: 60, arcs: { jumps: 8, branch: 2, hop: 170, stun: 0.7 }, spread: 0, sfx: 'shock',
    desc: 'Lightning that jumps from zombie to zombie (8 of them), right round riot shields, and stuns them for a moment.' },
  railgun: { name: 'Railgun Turret', price: 320, up: [300, 360], kind: 'laser', rail: true, beam: 7, cd: 2.6, dmg: 700, range: 2400, knock: 420, spread: 0, sfx: 'rail',
    desc: 'The top tower gun: a magnetic slug through EVERY zombie in a line, all the way across the field. Slow to reload.' },
});
const POWER_REACH = 1.15;   // POWER UP: this much further (v0.42)
// The build cards' bars (like the Gun Shop's): damage of one shot (a salvo's rockets added up), shots a second, reach.
function turretBars(T) {
  if (typeof statBar !== 'function' || T.nest) return '';
  return statBar('Damage', Math.sqrt(T.dmg * (T.salvo || 1) / 700), '#ff7a59') + statBar('Fire rate', Math.sqrt(1 / T.cd / 25), '#5ab0ff') + statBar('Range', T.range / 2400, '#7CFC4A');
}
// Traps outside the walls. up = the price of level 2. w = how wide (level 1, level 2).
const TRAPS = Object.assign(Object.create(null), {
  spike: { name: 'Spike Strip', price: 30, up: 60, w: [110, 130], dps: [40, 80], desc: 'Steel spikes: hurt and slow every zombie that walks over them, until they fill up with bodies.' },
  slime: { name: 'Slime Pit', price: 45, up: 75, w: [120, 150], desc: 'Sticky pink slime: zombies can only wade through, very slowly. It never wears out.' },
  mines: { name: 'Landmines', price: 35, up: 80, w: [150, 150], dmg: [220, 330], radius: 105, rearm: [0, 12], desc: 'Three mines that BLOW UP when a zombie steps on one. Back every night.' },
  // Only in the Desert Fort (only = the fort's theme). Zombies sink in (sinkOf), get stuck and slowly hurt; small ones
  // (mass 0.7 or less: scorpions, snakes, dogs, tinies...) get swallowed whole, one every gulp seconds.
  // Only at the Military Base: zaps every zombie touching it every `every` seconds and stuns it (z.shocked) for `stun` s.
  fence: { name: 'Electric Fence', price: 60, up: 100, w: [110, 140], dmg: [30, 55], every: 0.7, stun: [0.35, 0.55], only: 'military',
    desc: 'Only at the base! Zaps every zombie that touches it and stuns it for a moment.' },
  quick: { name: 'Quicksand', price: 50, up: 90, w: [120, 150], dps: [8, 16], gulp: [2.5, 1.5], only: 'desert',
    desc: 'Only in the desert! Zombies sink in and get stuck, and small ones get swallowed whole. GULP!' },
  // v0.16 Only on the mountain, and only at the edge (a trap spot past the outer wall): rolls a boulder down the slope every
  // `every` seconds while zombies are climbing it (BOULDER, updateBoulders). It runs out of boulders (TRAP_WEAR).
  rocks: { name: 'Boulder Pile', price: 50, up: 85, w: [80, 100], every: [6.5, 5], dmg: [130, 180], r: [17, 22], only: 'mountain', edge: true,
    desc: 'Only on the mountain! Rolls big boulders down the slope, right through the climbing zombies. CRUNCH!' },
  // v0.34 Only in the Florida Swamp: in the hurricane, lightning strikes the tallest thing round: a Lightning Rod. Then the
  // swamp water carries it to every zombie wading within zap px of it (js/storm.js). It never wears out.
  rod: { name: 'Lightning Rod', price: 60, up: 100, w: [40, 50], zap: [250, 320], dmg: [180, 280], only: 'swamp',
    desc: 'Only in the swamp! Lightning strikes it in the storm and zaps every zombie in the water round it. ZZZAP!' },
  // v0.38 Only in Texas, out on the field (edge): it smokes on and off at night, and the zombies round it stop to EAT, bunched up
  // where your guns, mines and barrels are (js/ranch.js). It runs out of meat (TRAP_WEAR.bbq servings).
  bbq: { name: 'BBQ Smoker', price: 55, up: 90, w: [90, 110], only: 'texas', edge: true,
    desc: "Only in Texas! When it smokes, no zombie can resist: they stop to EAT, right where your guns and barrels are waiting." },
});
// Can this trap be built in this fort? (Quicksand only in the desert.)
const hereOK = (T, L) => !!T && (!T.only || (!!L && L.theme === T.only));   // things with only: '<theme>' are built in that fort only
const trapHere = (k, L, p) => hereOK(TRAPS[k], L) && (!TRAPS[k].edge || !p || edgeSpot(p, L));
// A trap spot past the outermost wall spot (Mountain Peak's boulder piles go only there, at the edge of the mountain top).
const edgeSpot = (p, L) => !!(L && L.fort && p.x > Math.max(...L.fort.walls.map(([x]) => x)));
// v0.12 Traps that HURT wear out; traps that SLOW keep slowing (the owner: "the quick sand can slow them down, the spikes do
// a lot of damage and after a while would be filled with bodies anyways"). The damage they do runs them down: spikes fill
// up with bodies (drawSpikeBodies; they still slow zombies climbing over them, but don't hurt), the fence runs out of
// power, quicksand stops hurting and swallowing (a gulp counts as 40 damage) but still holds them, and mines stop coming
// back. Slime never wears out. So a bigger horde wears them out sooner. Full at the start of every night, topped up at
// every new wave (TRAP_WEAR_WAVE). By level 1, level 2 (mines: booms).
// (In v0.11 traps hurt every zombie queuing on them all night: on INSANE a fort full of traps killed whole hordes.)
const TRAP_WEAR = Object.assign(Object.create(null), { spike: [1000, 1700], fence: [900, 1500], quick: [600, 1000], mines: [3, 7], rocks: [7, 10], bbq: [30, 60] });   // (boulder piles: boulders; BBQ smokers: servings)
const TRAP_WEAR_WAVE = 0.35;
const WORN_WORD = Object.assign(Object.create(null), { spike: 'FULL OF BODIES', fence: 'NO POWER', quick: 'NO MORE GULPS', mines: 'NO MINES LEFT', rocks: 'NO BOULDERS LEFT', bbq: 'OUT OF BBQ' });
const trapWear = p => clamp(p.wear === undefined ? 1 : +p.wear || 0, 0, 1);
const trapWorn = p => p.type === 'trap' && !!TRAP_WEAR[p.kind] && p.kind !== 'mines' && trapWear(p) <= 0;
// How far a zombie has sunk into quicksand, in pixels (worked out from where it is, so Wi-Fi guests see it too).
function sinkOf(z) {
  if (G.level && G.level.moat && inMoat(z)) return MOAT.sink;   // wading through the Volcano's lava moat (v0.17)
  if (G.level && G.level.flood && isWet(z)) return 14 * floodLevel();   // wading through the Dam's flood (v0.18)
  if (G.level && G.level.sea && inSea(z)) return z.T.vehicle || z.T.sea ? 0 : z.T.fish ? SEA.fishSink : z.type === 'deepdiver' ? SEA.deepSink : SEA.sink;   // swimming in the Oil Rig's sea (v0.19)
  if (!G.fort || !G.level || G.level.theme !== 'desert' || z.T.fly || z.y < GROUND - 3) return 0;
  for (const p of G.fort.pads) {
    if (p.type !== 'trap' || p.kind !== 'quick') continue;
    const hw = TRAPS.quick.w[clamp(p.lv, 1, 2) - 1] / 2, d = Math.abs(z.x - p.x);
    if (d < hw) return Math.min(16, z.h * 0.45) * Math.min(1, (1 - d / hw) * 2.2) + (z.gulp ? Math.min(z.h + 10, z.deadT * 70) : 0);
  }
  return 0;
}
const BARREL_PRICE = Object.assign(Object.create(null), { boom: 15, oil: 15, acid: 20, goo: 20, ice: 25, gas: 20, zap: 25 });
const GEN_HP = 1500, TOWER_H = 128, TOWER_W = 72, TURRET_PIVOT = 26;
// v0.24 GENERATOR UPGRADES (the owner: "ok do them all"): the generator has its own spot (type 'gen', the LAST pad, so the
// older spots keep their numbers in old saves), upgraded in the day like a tower: level 2 ARMOR PLATES (GEN.armor x its
// health), level 3 SHIELD BUBBLE (once a night, when it drops below GEN.shieldAt of its health, a bubble blocks every hit
// for GEN.shield s), level 4 ZAPPER (every GEN.zap s, lightning from a coil on top through the zombies right at it).
// Paid for and refunded like everything else (pad.paid). The Super Fortress's power plant has none (fixed).
const GEN_UP = [
  { name: 'Level 2: ARMOR PLATES', price: 150, desc: 'Thick steel plates bolted on: the generator has 50% more health.' },
  { name: 'Level 3: SHIELD BUBBLE', price: 220, desc: 'Once a night, when the generator gets down to half its health, a bubble pops up and blocks EVERY hit for 8 seconds.' },
  { name: 'Level 4: ZAPPER', price: 300, desc: 'A big lightning coil on top: every few seconds it zaps the zombies smashing the generator, and the lightning jumps on to the ones behind.' },
];
const GEN = { armor: 1.5, shield: 8, shieldAt: 0.5, zap: 5, zapR: 120, zapT: { radius: 150, dmg: 140, knock: 90, arcs: { jumps: 8, branch: 3, hop: 150, stun: 1.5 } } };
const genLv = () => (G.fort && G.fort.genPad ? G.fort.genPad.lv : 1);
// In a sandstorm (a night with storm: true, Desert Fort) the guns on their own only see this much as far. Jump up and fire them yourself!
const STORM_SIGHT = 0.6;
// On its own (nobody on the tower), by level: how much of the range it sees, and how much slower it fires than a player.
// null = it doesn't fire on its own. (v0.2-v0.9 every gun fired on its own; with the one-sided forts (v0.8) that played
// the whole game by itself, so v0.10 made it an upgrade again.)
// dmg = how hard its shots hit on its own. (At slow 2.6-3.4 and full damage a fort of auto guns still played itself.)
const AUTO = [null, null, { range: 0.3, slow: 5, dmg: 0.5 }, { range: 0.35, slow: 4, dmg: 0.6 }];
// v0.11 AUTO-FIRE battery: firing on its own runs it down (secs = seconds of firing on a full battery, by level); standing
// on the tower recharges it (recharge a second), every new wave tops it up (wave), and it's full at the start of a night.
// Empty = it stops until you jump up there. (Even weak auto guns, maxed, still held whole forts while you stood still.)
const BATTERY = { secs: [0, 0, 22, 30], recharge: 0.3, wave: 0.35 };
// v0.15: the Super Fortress's bunker guns run on its power plant: full range and power, no battery.
const POWERED = { range: 1, slow: 1, dmg: 1 };
// v0.13 (the owner: "the far one does not engage well even when maxed"): on its own a tower gun always sees out to AUTO_OUT
// past the outermost wall (if its full range reaches that far), so the back tower joins in too. With only its AUTO range
// share (about 300 px) the tower at x 550 never reached the outer walls and sat idle until the zombies broke in.
// (The battery is what keeps AUTO-FIRE from playing the game by itself now.)
const AUTO_OUT = 160;
function autoRange(pad, T, auto) {
  const F = G.fort, far = F && F.outer > pad.x ? Math.hypot(F.outer + AUTO_OUT - pad.x, TOWER_H) : 0;
  return Math.min(T.range, Math.max(T.range * auto.range, far));
}
// The Gunner's Nest by level: your own gun's damage, range and fire rate up there, and how much of a hit reaches you.
const NEST = [{ dmg: 1.3, range: 1.3, rate: 1, guard: 1 }, { dmg: 1.6, range: 1.3, rate: 1, guard: 0.5 }, { dmg: 2, range: 1.6, rate: 1.2, guard: 0.5 }];
function nestBonus(p) {   // the NEST level the player is standing in, or null
  if (!G.fort || !p.onPlat || !p.onPlat.fort || !p.onGround) return null;
  if (p.onPlat.keep) return HIGH_GROUND;   // up on the castle (v0.13)
  const pad = G.fort.pads.find(q => q.plat === p.onPlat && q.kind === 'nest');
  return pad ? NEST[clamp(pad.lv, 1, 3) - 1] : null;
}
const NEST_WP = new Map();
function nestWeapon(wp, nb) {   // a copy of the gun with the nest's bonus (kept, so a shot doesn't make a new one)
  const key = wp.id + NEST.indexOf(nb);
  if (!NEST_WP.has(key)) NEST_WP.set(key, Object.assign({}, wp, { dmg: wp.dmg * nb.dmg, blast: wp.blast && wp.blast * nb.dmg, life: wp.life * nb.range,
    range: wp.range && wp.range * nb.range, cd: wp.cd / nb.rate }));
  return NEST_WP.get(key);
}
// How far the muzzle is from the gun's pivot (the barrels in js/fortart.js; level 3 guns are 15% bigger).
const MUZZLE = { mg: 62, cannon: 38, flame: 45, missile: 40, minigun: 58, gl40: 40, xbow: 50, cryo: 37, sniper: 69, tesla: 37, railgun: 72 };
// Every kind of thing, by number, for Wi-Fi (index 0 = empty).
const NEW_KINDS = ['titan', 'rocks', 'gen', 'rod', 'bbq', 'cryo', 'sniper', 'tesla', 'railgun'];   // (new kinds go at the end, so the older ones keep their numbers)
const FORT_KINDS = ['', ...WALL_ORDER, ...Object.keys(TURRETS).filter(k => !NEW_KINDS.includes(k)), ...Object.keys(TRAPS).filter(k => !NEW_KINDS.includes(k)), ...Object.keys(BARREL_PRICE), ...NEW_KINDS];
const KIND_OK = { wall: k => !!WALLS[k], tower: k => !!TURRETS[k], trap: k => !!TRAPS[k], barrel: k => !!BARREL_PRICE[k], gen: k => k === 'gen' };

// ---- Building the fort from the level --------------------------------------------------------
function buildFort(L) {
  const F = L.fort, side = x => (x < F.gen ? -1 : 1), pads = [];
  for (const [x, start] of F.walls) pads.push({ type: 'wall', x, side: side(x), kind: start || '' });
  for (const t of F.towers) { const [x, start, lv] = Array.isArray(t) ? t : [t]; pads.push({ type: 'tower', x, side: side(x), kind: start || '', startLv: lv || 1 }); }   // [x, 'mg'] = a gun already on it ([x, 'mg', 3]: maxed)
  // v0.15 the Super Fortress's gun bunkers: [x, width, height, guns]. Each gun is a tower pad of its own, fixed (nobody builds
  // or sells it), maxed and powered by the plant (POWERED), mounted on the bunker's roof (mount = the roof's y).
  (F.bunkers || []).forEach(([bx, bw, bh, guns], b) => guns.forEach((kind, i) =>
    pads.push({ type: 'tower', x: Math.round(bx - bw / 2 + bw * (i + 0.5) / guns.length), side: side(bx), kind, startLv: 3, fixed: true, mount: GROUND - bh, bunker: b })));
  for (const x of F.traps) pads.push({ type: 'trap', x, side: side(x), kind: '' });
  for (const x of F.barrels) pads.push({ type: 'barrel', x, side: side(x), kind: '' });
  for (const p of pads) Object.assign(p, { lv: p.kind ? p.startLv || 1 : 0, start: p.kind, paid: {}, hp: 0, maxHp: 0, broken: false, flash: 0, aim: p.side < 0 ? Math.PI : 0, recoil: 0, cd: 0, manned: null, mines: [], mineT: [], tick: 0 });
  for (const p of pads) if (p.type === 'wall' && p.kind && !WALL_ORDER.includes(p.kind)) p.fixed = true;   // the Titan Wall
  // The inner walls (closest to the generator) are the fort's edge: the players can't go past them.
  for (const s of [-1, 1]) {
    const ws = pads.filter(p => p.type === 'wall' && p.side === s).sort((a, b) => Math.abs(a.x - F.gen) - Math.abs(b.x - F.gen));
    ws.forEach((p, i) => { p.inner = i === 0; p.ring = i; });
  }
  const names = { wall: 'Wall', tower: 'Tower', trap: 'Trap Spot', barrel: 'Barrel Spot' }, one = !pads.some(p => p.side < 0);
  for (const p of pads) {
    const same = pads.filter(q => q.type === p.type && q.side === p.side).sort((a, b) => Math.abs(a.x - F.gen) - Math.abs(b.x - F.gen));
    const n = same.indexOf(p), rings = same.length;
    if (one) p.label = p.type === 'wall' ? `${p.inner ? 'Inner' : n === rings - 1 ? 'Outer' : 'Middle'} Wall` : `${names[p.type]}${rings > 1 ? ' ' + (n + 1) : ''}`;   // a one-sided fort (v0.8)
    else p.label = `${p.side < 0 ? 'Left' : 'Right'} ${p.type === 'wall' ? (p.inner ? '' : 'Outer ') : ''}${names[p.type]}${p.type !== 'wall' && same.length > 1 ? ' ' + (n + 1) : ''}`;
  }
  pads.sort((a, b) => a.x - b.x);   // spot numbers go left to right (the build menu's arrows)
  // v0.24: the generator's own spot, last (GEN_UP). The Super Fortress's power plant can't be upgraded (fixed).
  const genPad = { type: 'gen', x: F.gen, side: 0, kind: 'gen', start: 'gen', startLv: 1, label: 'Generator', fixed: !!F.plant, lv: 1, paid: {}, hp: 0, maxHp: 0, broken: false, flash: 0, aim: 0, recoil: 0, cd: 0, manned: null, mines: [], mineT: [], tick: 0 };
  pads.push(genPad);
  // The players' edges: the inner walls; a one-sided fort's back edge is behind the keep.
  const inLeft = pads.find(p => p.inner && p.side < 0), inRight = pads.find(p => p.inner && p.side > 0);
  const wallsAt = s => pads.filter(p => p.type === 'wall' && p.side === s).map(p => p.x), outL = wallsAt(-1), outR = wallsAt(1);   // (the outermost wall spots: how far the players may go, v0.37)
  const genHp = GEN_HP * (F.genHp || 1);   // the Super Fortress's power plant: several generators' worth (v0.15)
  return { pads, genPad, gen: { x: F.gen, hp: genHp, maxHp: genHp, baseHp: genHp, hurt: 0, warnT: 0 }, plant: F.plant || null, bunkers: F.bunkers || [], flags: F.flags || [],
    lo: inLeft ? inLeft.x - 18 : Math.max(40, F.gen - 260), hi: inRight ? inRight.x + 18 : Math.min(L.worldW - 40, F.gen + 260),   // the inside of the fort (diggers, paratroopers, drops)
    reachLo: outL.length ? Math.min(...outL) - 18 : null, reachHi: outR.length ? Math.max(...outR) + 18 : null,   // the players: out to the outermost wall spot, not past it (v0.37)
    edge: Math.max(...pads.map(p => p.x)) + 200,   // past the last build spot: where zombies may appear (spawnZombie)
    outer: Math.max(...pads.filter(p => p.type === 'wall' && p.side > 0).map(p => p.x), F.gen) };   // the outermost wall (autoRange)
}
// v0.8 (the owner: "is it possible to keep just one side with two towers? I hardly see any zombies I am shooting at, it is
// good to see them coming"): every fort is ONE-SIDED. The generator is at the back (left), the zombies all come from
// the right, and the camera looks ahead (LOOK_AHEAD in js/game.js). A fort with walls on both sides still works.
const oneSided = L => !!(L && L.fort && L.fort.walls.every(([x]) => x > L.fort.gen));
const fortPad = i => (G.fort && Number.isInteger(i) ? G.fort.pads[i] : null);
const wallStanding = p => p.type === 'wall' && p.kind && !p.broken;
const padTop = p => (p.type === 'tower' ? turretBase(p) : wallStanding(p) ? GROUND - WALLS[p.kind].h : GROUND);
const turretBase = p => (p.mount !== undefined ? p.mount : GROUND - TOWER_H);   // where a gun sits: a tower top, or a bunker's roof (v0.15)
// Where the players can walk: out as far as the outermost wall spot (they can stand on top of it, but not go past). v0.37, the
// owner: "can we make it possible for the player to get to the last wall only, currently can't get past the 1st". Until then
// it was the inner wall. G.fort.lo/hi stay the INSIDE of the fort (where diggers come up, paratroopers land, drops go).
function playerBounds() { const F = G.fort; return F ? [F.reachLo ?? F.lo, F.reachHi ?? F.hi] : [44, G.level.worldW - 44]; }
// The platforms: standing walls and the watchtowers.
// v0.13 (the owner: "the fort or castle could also have a platform to stay in an elevated position in addition to the 2
// weapons towers"): the castle's battlements are a place to stand: its two towers (214 tall) and the hall's roof (170) in
// between, the shapes drawKeep draws. Too high to jump up from the ground (players jump about 150): jump from Tower 1
// onto the castle's right tower. Up there your gun shoots HIGH_GROUND further (nestBonus). Zombies can't reach you there,
// but flyers, throwers and Bigfoot's rocks can.
const KEEP_PARTS = [[-190, 72, 214], [118, 72, 214], [-118, 236, 170]];   // [x from the generator, width, height]
const HIGH_GROUND = { dmg: 1, range: 1.4, rate: 1, guard: 1 };
function fortPlatforms() {
  if (!G.fort) return [];
  const out = KEEP_PARTS.map(([dx, w, h]) => ({ kind: 'keep', fort: true, keep: true, x: G.fort.gen.x + dx, w, top: GROUND - h }));
  const roofs = G.fort.bunkers.map(([bx, bw, bh]) => ({ kind: 'bunker', fort: true, x: bx - bw / 2, w: bw, top: GROUND - bh }));   // (one roof for a bunker's guns)
  out.push(...roofs);
  for (const p of G.fort.pads) {
    if (p.mount !== undefined) p.plat = roofs[p.bunker];   // stand next to a bunker gun to fire it yourself
    else if (p.type === 'tower') out.push(p.plat = { kind: 'tower', fort: true, x: p.x - TOWER_W / 2, w: TOWER_W, top: GROUND - TOWER_H });
    else if (wallStanding(p)) { const T = WALLS[p.kind]; out.push(p.plat = { kind: 'fortwall', fort: true, x: p.x - T.w / 2, w: T.w, top: GROUND - T.h }); }
    else p.plat = null;
  }
  if (G.bridge && G.bridge.s === BR_UP) out.push(G.bridge.plat);   // Appalachian Hollow's rope bridge, while it's up (v0.35, js/bridge.js)
  return out;
}
// Set up a pad's health, mines and barrel for a new night (walls are repaired and rebuilt every day).
function readyPad(p) {
  p.broken = false; p.flash = 0;
  if (p.type === 'wall') p.hp = p.maxHp = p.kind ? WALLS[p.kind].hp * (1 + 0.25 * (Math.max(1, G.players.length) - 1)) : 0;
  if (p.type === 'trap' && p.kind === 'mines') { p.mines = [true, true, true]; p.mineT = [0, 0, 0]; }
  if (p.type === 'trap') p.wear = 1;   // cleared of bodies, recharged (TRAP_WEAR)
  p.fire = 0;   // (a burning wall is put out and rebuilt in the day)
  p.fixes = 0; p.fixT = 0;   // night repairs used, and one going on now (REPAIR)
  p.jamN = 0;   // Zombie Monkeys sitting on its gun (v0.25)
  p.stormT = 0;   // a gun knocked out by lightning or a catapult boulder works again in the morning (v0.45)
  if (p.type === 'gen' && G.fort && G.fort.gen.baseHp) { const g = G.fort.gen; g.maxHp = g.baseHp * (p.lv >= 2 ? GEN.armor : 1); if (G.state === 'day' || g.hp > g.maxHp) g.hp = g.maxHp; }   // the generator's armor plates (v0.24)
}
function fortBarrels() { return G.fort ? G.fort.pads.filter(p => p.type === 'barrel' && p.kind).map(p => makeBarrel(p.kind, p.x)) : []; }
function refreshFort(full) {
  for (const p of G.fort.pads) readyPad(p);
  if (full) { G.fort.gen.hp = G.fort.gen.maxHp; G.fort.gen.hurt = 0; }
  G.platforms = fortPlatforms();
  G.barrels = fortBarrels();
}

// ---- Saving the fort ----------------------------------------------------------------------------
// save.fort = the fort you were building, so you can carry on later: which level, which night is next, every pad.
function saveFort() {
  if (Net.isGuest || !G.fort) return;
  save.fort = { lv: G.levelIndex, night: G.waveIndex, pads: G.fort.pads.map(p => [p.kind, p.lv, p.paid, troopSave(p)]), d: G.medalDiff || 0 };   // (item 4: the soldiers on a wall, v0.41)   // d: the easiest difficulty played here (the medal, v0.27)
  writeSave();
}
// Put a saved fort back (only if it fits this level: same spots, real kinds).
function loadFort(L, s) {
  const F = buildFort(L);
  if (!s || !Array.isArray(s.pads) || (s.pads.length !== F.pads.length && s.pads.length !== F.pads.length - 1)) return F;   // (one fewer: a save from before the generator's own spot, v0.24)
  F.pads.forEach((p, i) => {
    const [kind, lv, paid] = Array.isArray(s.pads[i]) ? s.pads[i] : [];
    if (p.fixed) return;   // the Super Fortress's own guns and wall stay as they are
    if (kind === '' && !p.start) { p.kind = ''; p.lv = 0; }
    else if (typeof kind === 'string' && KIND_OK[p.type](kind) && (p.type !== 'wall' || WALL_ORDER.includes(kind)) && hereOK((p.type === 'trap' ? TRAPS : p.type === 'tower' ? TURRETS : {})[kind] || {}, L) && (p.type !== 'trap' || trapHere(kind, L, p))) { p.kind = kind; p.lv = clamp(Math.floor(+lv || 1), 1, p.type === 'tower' ? 3 : p.type === 'gen' ? 4 : p.type === 'trap' ? 2 : 1); }
    p.paid = p.kind ? cleanPaid(p, paid) : {};
    p.troops = troopLoad(p, Array.isArray(s.pads[i]) ? s.pads[i][3] : null);   // the soldiers stay all fort (v0.41, js/soldiers.js)
  });
  return F;
}
// (v0.29: every fort went down to 5 nights, from 6 or 7: a fort saved on a night it no longer has carries on from its last
// night, with everything still built on it.)
function fortSaved(i) {
  const f = save.fort;
  if (!f || f.lv !== i || !LEVELS[i] || !Number.isInteger(f.night) || f.night < 0) return null;
  if (f.night >= LEVELS[i].waves.length) f.night = LEVELS[i].waves.length - 1;
  return f;
}

// ---- Who paid for what ------------------------------------------------------------------------------------
// pad.paid = { owner: coins }. Owners: 'l0' / 'l1' = the players on this computer (in a Wi-Fi game the host is 'l0'),
// 'g<id>.<random>' = a Wi-Fi guest, for as long as they stay (NetGame.addSlot). A refund only ever goes back to that
// same owner: when a guest has left, their refund is gone, and nobody else who later gets their seat number can take it.
const OWNER_RE = /^(l[01]|g[1-3]\.[a-z0-9]{1,10})$/;
function ownerOf(id) {
  if (Net.isHost && id !== 0) { const s = NetGame.slots[id]; return s && s.key ? s.key : null; }
  return id === 0 || id === 1 ? 'l' + id : null;
}
function profOfOwner(key) {
  if (key === 'l0' || key === 'l1') return save.players[+key[1]];
  if (!Net.isHost) return null;
  const s = Object.values(NetGame.slots).find(q => q.key === key);
  return s ? s.prof : null;
}
function refund(key, n) {
  const pr = profOfOwner(key);
  if (pr) pr.coins = clamp(pr.coins + Math.floor(n), 0, 999999);
}
// The most a spot can ever cost (everything on it, every upgrade): saved refunds are never bigger than this.
function padMaxCost(p) {
  if (p.type === 'gen') return GEN_UP.reduce((n, u) => n + u.price, 0);
  if (p.type === 'wall') return WALL_ORDER.reduce((n, k) => n + WALLS[k].price, 0);
  if (p.type === 'tower') return Math.max(...Object.values(TURRETS).map(T => T.price + T.up[0] + T.up[1]));
  if (p.type === 'trap') return Math.max(...Object.values(TRAPS).map(T => T.price + T.up));
  return Math.max(...Object.values(BARREL_PRICE));
}
function cleanPaid(p, paid) {
  const out = {};
  if (paid && typeof paid === 'object') for (const k of Object.keys(paid).slice(0, 8)) if (OWNER_RE.test(k) && Number.isFinite(paid[k]) && paid[k] > 0) out[k] = Math.floor(Math.min(paid[k], padMaxCost(p)));
  return Object.values(out).reduce((a, b) => a + b, 0) <= padMaxCost(p) ? out : {};
}
// Can this player take the thing on this spot down? The host and players on one computer can; a Wi-Fi guest
// only if they paid for all of it themselves (so nobody can knock down what their friends built).
function canTakeDown(p, id) {
  if (Net.isGuest) return p.sellMask === 1 << Net.id;
  if (!Net.isHost || id === 0) return true;
  const me = ownerOf(id);
  return !!me && Object.keys(p.paid).every(k => k === me);
}

// ---- What you can build on each spot ---------------------------------------------------------
// One option = { act: 'build' | 'up' | 'sell', kind, name, price, desc, icon }.
// v0.23 REPAIRS AT NIGHT (the owner chose "Repairs at night"): in the day walls are still repaired and rebuilt for free
// (readyPad), but during a night a damaged or broken wall can be patched up for coins. Price = REPAIR.k x the wall's price x
// the share it's missing (a broken one: x REPAIR.rebuild). It heals over REPAIR.time s while the zombies keep hitting it
// (updateRepairs), at most REPAIR.per times a wall a night (pad.fixes), and a broken wall only goes back up (at
// REPAIR.rebuild of its health) with no zombie standing in its spot. It puts out a fire. The coins aren't added to
// pad.paid, so taking a wall down never pays them back. At night buildOptions offers nothing else (building is for the day).
const REPAIR = { k: 0.8, min: 5, time: 3, per: 2, rebuild: 0.6, from: 0.15, need: 0.95, sign: 0.6 };
function repairOption(p) {
  if (p.type !== 'wall' || !p.kind || p.fixed || !WALLS[p.kind] || (p.fixes || 0) >= REPAIR.per || p.fixT > 0) return null;
  const k = p.maxHp ? clamp(p.hp / p.maxHp, 0, 1) : 1;
  if (!p.broken && k >= REPAIR.need) return null;
  const share = p.broken ? REPAIR.rebuild : 1 - k, left = REPAIR.per - (p.fixes || 0);
  return { act: 'repair', kind: '', name: p.broken ? 'REBUILD IT' : 'REPAIR IT', price: Math.max(REPAIR.min, Math.ceil(WALLS[p.kind].price * REPAIR.k * share / 5) * 5), icon: p.kind,   // (in steps of 5, so the menu doesn't flicker with every hit)
    desc: (p.broken ? `Put the ${WALLS[p.kind].name} back up (at ${Math.round(REPAIR.rebuild * 100)}% health) in ${REPAIR.time} seconds. No zombie may be standing in the way!` : `Patch it up: back to full health in ${REPAIR.time} seconds (the zombies keep hitting it meanwhile).`) + ` ${left} repair${left > 1 ? 's' : ''} left for this wall tonight.` };
}
// Host: someone paid for a repair (fortAct). A broken wall only goes back up with no zombie standing in its spot.
function startRepair(p, opt, prof, id) {
  const T = WALLS[p.kind], y = GROUND - T.h;
  if (p.broken && G.zombies.some(z => !z.dead && !z.T.fly && Math.abs(z.x - p.x) < T.w / 2 + z.w / 2 + 4 && z.y > y)) {
    addText(p.x, y - 40, 'ZOMBIES IN THE WAY!', '#ff9a8a', 13); if (!Net.isHost || id === 0) Sound.play('nope'); return;
  }
  prof.coins -= opt.price; p.fixes = (p.fixes || 0) + 1; p.fire = 0;
  if (p.broken) { p.broken = false; p.hp = p.maxHp * REPAIR.from; p.fixTo = p.maxHp * REPAIR.rebuild; G.platforms = fortPlatforms(); }
  else p.fixTo = p.maxHp;
  p.fixRate = Math.max(0, p.fixTo - p.hp) / REPAIR.time; p.fixT = REPAIR.time;
  dust(p.x, GROUND, 10); sparks(p.x, y, 10, -Math.PI / 2, 1.2, '#ffd27a', 300);
  addText(p.x, y - 40, opt.name === 'REBUILD IT' ? 'REBUILDING!' : 'REPAIRING!', '#7fd0ff', 15);
  Sound.play('buy'); Sound.play('hammer', p.x);
}
// Host, every frame of a night: walls being repaired heal (updateFort).
function updateRepairs(dt) {
  for (const p of G.fort.pads) {
    if (!(p.fixT > 0)) continue;
    if (!wallStanding(p)) { p.fixT = 0; continue; }
    p.fixT = Math.max(0, p.fixT - dt);
    p.hp = Math.min(p.maxHp, p.hp + p.fixRate * dt);
    if (Math.random() < dt * 4) { sparks(p.x + rand(-12, 12), GROUND - rand(10, WALLS[p.kind].h), 3, -Math.PI / 2, 1.6, '#ffd27a', 200); if (Math.random() < 0.5) Sound.play('hammer', p.x); }
    if (p.fixT <= 0) { addText(p.x, GROUND - WALLS[p.kind].h - 40, 'REPAIRED!', '#7CFC4A', 14); ring(p.x, GROUND - WALLS[p.kind].h / 2, 50, '#7CFC4A', 0.35); }
  }
}
function buildOptions(p) {
  const out = [];
  if (!p || p.fixed) return out;   // (the Super Fortress's bunker guns and Titan Wall: nothing to build)
  if (G.state === 'playing') { const r = repairOption(p); return r ? [r] : out; }   // at night: repairs only (v0.23)
  if (p.type === 'wall') {
    const next = WALL_ORDER[p.kind ? WALL_ORDER.indexOf(p.kind) + 1 : 0];
    if (next) out.push({ act: 'build', kind: next, name: WALLS[next].name, price: WALLS[next].price, desc: `${WALLS[next].desc} (${WALLS[next].hp} health)`, icon: next });
    out.push(...hireOptions(p));   // soldiers (v0.26; four kinds that stay all fort, v0.41, js/soldiers.js)
  } else if (p.type === 'tower') {
    if (!p.kind) { for (const [k, T] of Object.entries(TURRETS)) if (hereOK(T, G.level)) out.push({ act: 'build', kind: k, name: T.name, price: T.price, desc: T.nest ? T.desc : `${T.desc} Level 1: you fire it yourself (jump up onto the tower). AUTO-FIRE comes later, as an upgrade.`, icon: k, stats: turretBars(T) }); }
    else if (p.lv < 3) {
      const T = TURRETS[p.kind], auto = p.lv === 1;
      if (T.nest) out.push({ act: 'up', kind: '', name: auto ? 'Level 2: SANDBAGS' : 'Level 3: SCOPE', price: T.up[p.lv - 1], icon: p.kind,
        desc: auto ? 'Thicker sandbags: zombies hurt you half as much up there, and your gun hits 60% harder.' : 'A scope and a gun rest: your gun hits twice as hard, further and faster.' });
      else out.push({ act: 'up', kind: '', name: auto ? 'Level 2: AUTO-FIRE' : 'Level 3: POWER UP', price: T.up[p.lv - 1], icon: auto ? 'auto' : 'power',
        desc: auto ? 'A sensor box: it fires all by itself when nobody is up there (slower, weaker, and only as long as its battery lasts: stand on the tower to recharge it).' : `60% more damage, it fires faster, and it reaches ${Math.round(((T.reach || POWER_REACH) - 1) * 100)}% further. The best there is!`, stats: auto ? '' : turretBars(turretStats(p.kind, 3)) });
    }
  } else if (p.type === 'trap') {
    if (!p.kind) { for (const [k, T] of Object.entries(TRAPS)) if (trapHere(k, G.level, p)) out.push({ act: 'build', kind: k, name: T.name, price: T.price, desc: T.desc, icon: k }); }
    else if (p.lv < 2) { const T = TRAPS[p.kind]; out.push({ act: 'up', kind: '', name: `Bigger ${T.name}`, price: T.up, icon: p.kind, desc: p.kind === 'mines' ? 'Bigger booms, and used mines re-arm themselves after 12 seconds (about 4 times a night).' : p.kind === 'slime' ? 'Wider and stickier.' : p.kind === 'rocks' ? `Bigger boulders, more often, and ${TRAP_WEAR.rocks[1]} a night instead of ${TRAP_WEAR.rocks[0]}.` : 'Wider, stronger, and it lasts longer before it wears out.' }); }
  } else if (p.type === 'gen') {   // v0.24
    if (p.lv < 4) { const u = GEN_UP[p.lv - 1]; out.push({ act: 'up', kind: '', name: u.name, price: u.price, desc: u.desc, icon: '' }); }
  } else if (p.type === 'barrel') {
    for (const k of Object.keys(BARREL_PRICE)) if (k !== p.kind) out.push({ act: 'build', kind: k, name: BARRELS[k].name, price: BARREL_PRICE[k], desc: BARREL_DESC[k], icon: 'barrel_' + k });
  }
  const paid = Object.values(p.paid).reduce((a, b) => a + b, 0);
  if (paid > 0 && canTakeDown(p, Net.isGuest ? Net.id : 0)) out.push({ act: 'sell', kind: '', name: 'Take it down', price: 0, refund: paid, desc: `Everyone who paid for it gets their coins back (${paid} in all).`, icon: '' });
  return out;
}
const BARREL_DESC = { boom: 'A huge boom (340 damage), and it sets off the barrels next to it.', oil: 'A fireball, then burning oil on the ground.', acid: 'A wide puddle of acid that melts zombies.',
  goo: 'Pink slime everywhere: zombies get stuck.', ice: 'Freezes every zombie close by.', gas: 'Rockets off and blows up on the first zombie it hits.', zap: 'Lightning jumps from zombie to zombie.' };
function padSummary(p) {
  if (p.type === 'gen') return `Generator · level ${p.lv} of 4${p.lv >= 2 ? ': armor plates' : ': keep it running or the fort falls!'}${p.lv >= 3 ? ', shield bubble' : ''}${p.lv >= 4 ? ', zapper' : ''}`;   // (v0.24)
  if (!p.kind) return p.type === 'wall' ? 'Empty: build a wall here to stop them further out.' : 'Empty';
  if (p.type === 'wall') return `${WALLS[p.kind].name}${p.broken ? (G.state === 'playing' ? ' (broken: rebuild it now, or wait for dawn)' : ' (broken: rebuilt at dawn)') : ''}`;
  if (p.type === 'tower' && TURRETS[p.kind].nest) return `${TURRETS[p.kind].name} · level ${p.lv} of 3: stand up there and your own gun hits ${Math.round((NEST[p.lv - 1].dmg - 1) * 100)}% harder${p.lv >= 2 ? ', and zombies hurt you half as much' : ''}`;
  if (p.type === 'tower') return `${TURRETS[p.kind].name} · level ${p.lv} of 3: ${p.lv < 2 ? 'it only fires when you jump up onto the tower and shoot' : p.lv < 3 ? 'AUTO-FIRE: it shoots on its own too (jump up to fire it faster)' : 'AUTO-FIRE and POWER UP'}`;
  if (p.type === 'trap') return `${TRAPS[p.kind].name}${p.lv >= 2 ? ' (level 2)' : ''}`;
  return BARRELS[p.kind].name;
}

// Host: a player builds, upgrades or takes something down. Wi-Fi guests ask with {t: 'fort'} (js/netgame.js).
function fortAct(id, i, act, kind) {
  const p = fortPad(i), prof = profOf(id), owner = ownerOf(id), nope = () => { if (!Net.isHost || id === 0) Sound.play('nope'); };
  if ((act === 'repair' ? G.state !== 'playing' : G.state !== 'day') || !p || !prof || !owner) return nope();   // (repairs at night, building in the day)
  const opt = buildOptions(p).find(o => o.act === act && o.kind === (typeof kind === 'string' ? kind : ''));
  if (!opt || (act === 'sell' && !canTakeDown(p, id))) return nope();
  if (act === 'repair') { if (prof.coins < opt.price) return nope(); startRepair(p, opt, prof, id); renderBuild(); return; }   // (v0.36: a repair used to go ahead with too few coins)
  if (act === 'hire') { if (prof.coins < opt.price) return nope(); hireSoldier(p, prof, owner, opt.kind); renderBuild(); if (Net.isHost) renderShop(true); return; }   // (v0.26, js/soldiers.js)
  const giveBack = () => { for (const [k, n] of Object.entries(p.paid)) refund(k, n); p.paid = {}; };
  if (act === 'sell') {
    giveBack();
    if (p.troops && p.troops.length) dismissSoldiers(p, true);   // (its soldiers go home, paid back: v0.26)
    p.kind = p.start; p.lv = p.kind ? 1 : 0;
    Sound.play('coin'); dust(p.x, GROUND, 10);
  } else {
    if (prof.coins < opt.price) return nope();
    if (p.type === 'barrel' && p.kind) giveBack();   // swapping a barrel: the old one is paid back first
    prof.coins -= opt.price; p.paid[owner] = (p.paid[owner] || 0) + opt.price;
    if (act === 'up') p.lv++;
    else { p.kind = opt.kind; p.lv = 1; }
    const y = padTop(p);
    dust(p.x - 20, GROUND, 8); dust(p.x + 20, GROUND, 8); sparks(p.x, y - 10, 10, -Math.PI / 2, 1.2, '#ffd27a', 300); ring(p.x, y - 20, 60, '#FFD23F', 0.4);
    addText(p.x, y - 40, act === 'up' ? 'UPGRADED!' : 'BUILT!', '#FFD23F', 16);
    Sound.play('buy'); Sound.play('hammer', p.x);
  }
  readyPad(p);
  G.platforms = fortPlatforms(); G.barrels = fortBarrels();
  saveFort(); writeSave();
  renderBuild(); if (Net.isHost) renderShop(true);
}

// ---- The build menu (HTML, docked at the bottom so you can still see the fort) ------------------------
let buildPad = -1;
function openBuild(i) {
  if (!G.fort || (G.state !== 'day' && G.state !== 'playing')) return;   // (at night: repairs, v0.23)
  buildPad = clamp(i, 0, G.fort.pads.length - 1);
  G.buildFocus = G.fort.pads[buildPad].x;
  Sound.play('click'); renderBuild(); showOverlay('build');
}
function closeBuild() { buildPad = -1; G.buildFocus = null; if ($('build').classList.contains('show')) hideOverlays(); }
function stepBuild(d) {   // the next spot you can build on (the Super Fortress's own guns and wall are skipped)
  if (buildPad < 0 || !G.fort) return;
  const n = G.fort.pads.length;
  for (let k = 1, i = buildPad; k <= n; k++) { i = (i + d + n) % n; if (!G.fort.pads[i].fixed && (G.state !== 'playing' || repairOption(G.fort.pads[i]))) { openBuild(i); return; } }   // (at night only the walls you can repair)
}
// The spot nearest to you (or the middle of the screen): where the B key and the BUILD button open the menu.
function nearestPad() {
  const me = Net.isGuest ? G.players.find(q => q.id === Net.id) : G.players[0], x = me ? me.x + me.facing * 200 : G.camX + VW / 2;
  let best = 0, bd = Infinity;
  G.fort.pads.forEach((p, i) => { const d = Math.abs(p.x - x); if (!p.fixed && d < bd) { bd = d; best = i; } });
  return best;
}
// Night: the wall that most needs a repair you can still do (nearest to you first), or -1 (the B key, v0.23).
function nearestRepair() {
  const me = Net.isGuest ? G.players.find(q => q.id === Net.id) : G.players[0], x = me ? me.x : G.camX + VW / 2;
  let best = -1, bd = Infinity;
  G.fort.pads.forEach((p, i) => { if (!repairOption(p)) return; const d = Math.abs(p.x - x) - (p.broken ? 400 : 0) - (1 - p.hp / p.maxHp) * 300; if (d < bd) { bd = d; best = i; } });
  return best;
}
// Night: a tap or click on a REPAIR sign repairs that wall at once (no menu to scroll through mid-fight; B still opens it).
function quickRepair(i) {
  const p = fortPad(i), o = p && repairOption(p), m = myBuilders()[0];
  if (!o || !m) return;
  if (m.coins < o.price) { addText(p.x, padTop(p) - 60, `NEED ${o.price - m.coins} MORE COINS`, '#ff9a8a', 12); Sound.play('nope'); return; }
  if (Net.isGuest) { Net.send({ t: 'fort', i, a: 'repair', k: '' }, 'host', true); Sound.play('click'); }
  else fortAct(m.id, i, 'repair', '');
}
function myBuilders() {   // who this screen builds for: the local players, or you in a Wi-Fi game
  if (Net.isGuest) { const me = G.players.find(q => q.id === Net.id); return me ? [{ id: me.id, tag: me.look.tag, coins: Math.floor(+me.prof.coins) || 0 }] : []; }
  if (Net.isHost) { const me = playerOf(0); return [{ id: 0, tag: 'P1', coins: me ? me.prof.coins : save.players[0].coins }]; }
  return profs().map((prof, i) => ({ id: i, tag: LOOKS[i].tag, coins: prof.coins }));
}
function renderBuild(quiet = false) {
  if (buildPad < 0 || !G.fort) return;
  const p = G.fort.pads[buildPad], opts = buildOptions(p), me = myBuilders(), many = me.length > 1;
  const key = JSON.stringify([buildPad, p.kind, p.lv, p.broken, opts.map(o => o.act + o.kind + o.price), me]);
  if (quiet && key === renderBuild.key) return;
  renderBuild.key = key;
  $('bTitle').textContent = `${p.label}  (${buildPad + 1} of ${G.fort.pads.length})`;
  $('bNow').innerHTML = (p.kind && FORT_ICON_URL[p.type === 'barrel' ? 'barrel_' + p.kind : p.kind] ? `<img src="${FORT_ICON_URL[p.type === 'barrel' ? 'barrel_' + p.kind : p.kind]}" alt="">` : '') + `<span>${padSummary(p)}</span>`;
  $('bWallets').innerHTML = me.map(m => `<div class="wallet">${many ? `<span class="ptag p${m.id + 1}">${m.tag}</span>` : ''}<i class="coin"></i>${m.coins}</div>`).join('');
  const grid = $('bGrid'); grid.innerHTML = '';
  if (!opts.length) grid.innerHTML = G.state === 'playing' ? `<p class="sub">${p.type !== 'wall' || !p.kind ? 'At night you can only repair walls. Build in the day!' : p.fixT > 0 ? 'Being repaired right now!' : (p.fixes || 0) >= REPAIR.per ? 'No repairs left for this wall tonight.' : 'This wall is fine!'}</p>` : '<p class="sub">This spot is as strong as it gets!</p>';
  opts.forEach((o, n) => {
    const el = document.createElement('div'); el.className = 'card' + (o.act === 'sell' ? ' sellcard' : '');
    const img = o.icon && FORT_ICON_URL[o.icon] ? `<img src="${FORT_ICON_URL[o.icon]}" alt="">` : '';
    el.innerHTML = `${img}<div class="cname">${!IS_TOUCH && n < 9 ? `<span class="kc">${n + 1}</span> ` : ''}${o.name}${o.price ? `<span class="price"><i class="coin"></i>${o.price}</span>` : ''}</div>${o.stats ? `<div class="stats">${o.stats}</div>` : ''}<div class="cdesc">${o.desc}</div>`;   // (tower guns' bars, v0.42: above the text, so a phone shows them without scrolling)
    const row = document.createElement('div'); row.className = 'buyrow';
    for (const m of me) {
      const tag = many ? m.tag + ' ' : '', short = m.coins < o.price;
      const label = o.act === 'sell' ? `${tag}TAKE DOWN` : short ? `${tag}NEED ${o.price - m.coins} MORE` : `${tag}${o.act === 'up' ? 'UPGRADE' : o.act === 'repair' ? (p.broken ? 'REBUILD' : 'REPAIR') : o.act === 'hire' ? 'HIRE' : 'BUILD'}`;
      const b = button(label, o.act === 'sell' ? 'small sell' : 'small gold', () => buildAct(m.id, o), o.act !== 'sell' && short);
      if (many) b.classList.add('p' + (m.id + 1));
      row.appendChild(b);
      if (o.act === 'sell') break;   // one button is enough: the coins go back to whoever paid
    }
    el.appendChild(row); grid.appendChild(el);
  });
  $('bNote').textContent = Net.isGuest ? 'You build with your own coins. Everyone shares the fort!' : many ? 'Each player builds with their own coins.' : '';
}
function buildAct(id, o) {
  if (Net.isGuest) { Net.send({ t: 'fort', i: buildPad, a: o.act, k: o.kind }, 'host', true); Sound.play('click'); return; }
  fortAct(id, buildPad, o.act, o.kind);
}
// Keys while the build menu is open: arrows = other spots, 1-9 = build that option (player 1), B or Esc = close.
function buildKey(k) {
  if (k === 'b' || k === 'escape') { closeBuild(); return true; }
  if (k === 'arrowleft' || k === 'a') { stepBuild(-1); return true; }
  if (k === 'arrowright' || k === 'd') { stepBuild(1); return true; }
  if (/^[1-9]$/.test(k)) { const o = buildOptions(G.fort.pads[buildPad])[+k - 1], m = myBuilders()[0]; if (o && m) buildAct(m.id, o); return true; }
  return false;
}
// Where each spot's build sign floats during the day, and which sign (if any) is at a point in the world.
function signPos(p) {
  if (p.type === 'tower') return [p.x, GROUND - TOWER_H - (p.kind ? 78 : 30)];
  if (p.type === 'wall') return [p.x, padTop(p) - 22];
  if (p.type === 'barrel') return [p.x, GROUND - (p.kind ? 70 : 26)];
  if (p.type === 'gen') return [p.x - 10, GROUND - 100];   // over the generator (v0.24)
  return [p.x, GROUND - 34];
}
function signAt(wx, wy) {
  if (!G.fort || (G.state !== 'day' && G.state !== 'playing')) return -1;
  let best = -1, bd = Infinity;
  G.fort.pads.forEach((p, i) => {
    if (p.fixed || (G.state === 'playing' && !repairSign(p))) return;   // (at night: only the REPAIR signs)
    const [sx, sy] = signPos(p), d = Math.hypot(wx - sx, wy - (sy - 30));
    if (Math.abs(wx - sx) < 44 && wy > sy - 76 && wy < sy + 14 && d < bd) { bd = d; best = i; }
  });
  return best;
}

// ---- Zombies and the fort -------------------------------------------------------------------------
// Zombies go for the generator, unless a player is close by.
function fortTarget(z) {
  if (!G.fort) return nearestPlayer(z.x, z.y);
  if (z.T.towerJam) { const t = jamTarget(z); if (t) return t; }   // a Zombie Monkey: the nearest tower gun (v0.25)
  if (G.ranch) { const b = smokerFor(z); if (b) return b; }   // Texas: a smoking BBQ close by beats everything (v0.38, js/ranch.js)
  const p = nearestPlayer(z.x, z.y);
  // v0.11: a player up on a tower or a wall higher than this zombie can jump isn't worth waiting under (it used to hop
  // there forever, and the night never ended): it goes for the generator instead.
  const reach = z.jumpV > 0 ? (z.jumpV * z.jumpV) / (2 * GRAV) + z.h * 0.6 : z.h * 0.6;
  if (p && Math.abs(p.x - z.x) < 260 && z.y - p.y < reach) return p;
  if (G.fort.gen.hp <= 0) return p;
  return G.fort.genT || (G.fort.genT = { x: G.fort.gen.x, y: GROUND, w: 120, h: 84, gen: true });
}
// The standing wall that is stopping this zombie (it's outside the wall and below its top), or null.
function wallFacing(z) {
  if (!G.fort || z.T.fly) return null;
  let best = null, bd = Infinity;
  for (const p of G.fort.pads) {
    if (!wallStanding(p) || Math.sign(z.x - p.x) !== p.side || z.y < GROUND - WALLS[p.kind].h + 4) continue;
    const d = Math.abs(z.x - p.x);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
// How far a zombie's middle stays from a wall's outside face.
const wallGap = (z, p) => (p.x + p.side * WALLS[p.kind].w / 2) + p.side * z.w * 0.38;
// v0.9 (the owner: "some jumping zombies and dogs can also jump over weak walls"): Leapers, zombie dogs and kangaroos
// JUMP OVER a weak wall: a wooden one, or any wall smashed below WEAK_WALL of its health. Stone and steel are too tall.
const WEAK_WALL = 0.35;
// v0.13 the Zombie Bull (T.ram): it charges when a wall is close ahead (not only when the generator is), and a charge
// into a wall hits it for T.ram (fortContact), BOOM, and it bounces back.
function ramRange(z, adx) {
  const w = wallFacing(z);
  return w ? Math.min(adx, Math.abs(z.x - wallGap(z, w))) : adx;
}
const wallJumper = z => !z.T.boss && (z.type === 'leaper' || z.T.body === 'dog' || z.T.body === 'roo' || !!z.T.leapAll);   // (v0.40 Zombie Wolves: T.leapAll = any wall, steel too)
const weakWall = w => w.kind === 'wood' || w.hp < w.maxHp * WEAK_WALL;
function wallJump(z, w) {
  z.vy = -Math.sqrt(2 * GRAV * (WALLS[w.kind].h + 40)); z.onGround = false; z.jumpCd = rand(1.6, 2.6);
  z.kbx += -w.side * 260; z.facing = -w.side;   // up and over, towards the fort
  Sound.zombie(z, 'screech');
}
// Before it moves: is it right up against a wall or the generator? Then it stops and smashes it (or jumps it). true = stopped.
function fortContact(z, target, dt) {
  if (!G.fort) return false;
  const w = wallFacing(z);
  if (w && (z.x - wallGap(z, w)) * w.side < 4) {
    if (z.T.climb && z.onGround && !(z.sticky > 0) && !(z.sand > 0) && (CLIMBABLE[w.kind] || z.T.climbAll)) { startClimb(z, w); return true; }   // (a Zombie Monkey climbs steel too, v0.25)   // a Zombie Climber goes up it (v0.16)
    if (z.T.heave && z.shield > 0) { heave(z, w, dt); return true; }   // the Boulder Giant heaves his boulder at it (v0.16)
    if (z.onGround && z.jumpCd <= 0 && !(z.sticky > 0) && !(z.sand > 0) && ((wallJumper(z) && (weakWall(w) || z.T.leapAll)) || (z.T.vault && (z.T.vault[w.kind] || weakWall(w))))) { wallJump(z, w); return false; }   // the gorilla vaults stone too (T.vault)
    if (z.T.ram && z.chargeT > 0) {   // the Zombie Bull (and the Troop Truck, js/bosses.js) rams it at full speed
      hitWall(w, z.T.ram, z); G.shake = Math.max(G.shake, 7); z.kbx += w.side * 240; z.rams = (z.rams || 0) + 1; z.ramT = 0.5;
      if (z.T.vehicle) { z.pose = 2; G.shake = Math.max(G.shake, 11); smoke(z.x - w.side * z.w * 0.45, z.y - z.h * 0.6, 6, 12, '#e8e8f0'); }
      dust(z.x - w.side * z.w * 0.4, GROUND, 10); addText(z.x, z.y - z.h - 14, 'RAM!', '#ff9a4a', 15); Sound.play('thud', z.x);
    }
    if (z.T.bomb && !(z.fuse > 0)) { z.fuse = BOMB.fuse; z.pose = 1; Sound.play('fuse', z.x); }   // Bomb Carriers blow a hole in it
    if (z.T.wrap) { z.pose = 4; z.wrapT = 0.35; }   // a Zombie Python coils round the wall and squeezes (v0.34)
    if (z.atkCd <= 0 && !(z.fuse > 0)) {
      z.atkCd = z.atkRate; z.atkAnim = 0.35; Sound.zombie(z, 'attack');
      hitWall(w, z.dmg * (z.T.chop ? z.T.chop[w.kind] || 1 : z.T.wallDmg || (z.T.boss ? 3 : z.mass >= 3 ? 2 : 1)), z);   // Lumberjacks chop wood fast (T.chop)
      if (z.T.ignite) igniteWall(w);   // Magma Zombies and Lava Golems set wooden walls on fire (v0.17)
    }
    z.facing = -w.side; z.chargeT = 0; z.windT = 0;
    return true;
  }
  if (target && target.gen && Math.abs(z.x - target.x) < z.w / 2 + 52 && z.y > GROUND - 40) {
    if (z.T.heave && z.shield > 0) { heave(z, null, dt); return true; }
    if (z.T.bomb && !(z.fuse > 0)) { z.fuse = BOMB.fuse; z.pose = 1; Sound.play('fuse', z.x); }
    if (z.T.ram && z.chargeT > 0) { hitGen(z.T.ram * 0.5); G.shake = Math.max(G.shake, 7); z.kbx -= z.facing * 240; z.chargeT = 0; z.pose = 0; z.rams = (z.rams || 0) + 1; addText(z.x, z.y - z.h - 14, 'RAM!', '#ff9a4a', 15); Sound.play('thud', z.x); }   // a bull charging the generator
    if (z.T.thief) { if (z.atkCd <= 0) { z.atkCd = z.atkRate; thiefSteal(z, null); } return true; }   // a Zombie Raccoon at the generator raids the richest player's coins instead (v0.33)
    if (z.atkCd <= 0 && !(z.fuse > 0)) { z.atkCd = z.atkRate; z.atkAnim = 0.35; Sound.zombie(z, 'attack'); hitGen(z.dmg * (z.T.boss ? 2 : 1) * (z.T.chew || 1)); }   // groundhogs chew the cables (T.chew)
    z.facing = target.x >= z.x ? 1 : -1;
    return true;
  }
  return false;
}
// After it moves: it can't walk (or get pushed) through a standing wall.
function fortClamp(z) {
  const w = wallFacing(z);
  if (w && (z.x - wallGap(z, w)) * w.side < 0) z.x = wallGap(z, w);
}
// A wall between a zombie and a player stops bites (unless the player is up on top of it).
function wallBetween(z, p) {
  if (!G.fort || z.T.fly) return false;
  for (const w of G.fort.pads) {
    if (!wallStanding(w)) continue;
    const top = GROUND - WALLS[w.kind].h;
    if (Math.sign(z.x - w.x) === w.side && Math.sign(p.x - w.x) !== w.side && z.y > top + 4 && p.y > top + 4) return true;
  }
  return false;
}
function hitWall(w, dmg, z) {
  if (!wallStanding(w)) return;
  w.hp -= dmg; w.flash = 0.12;
  const fx = w.x + w.side * WALLS[w.kind].w / 2, fy = GROUND - rand(20, WALLS[w.kind].h - 10);
  sparks(fx, fy, 4, w.side < 0 ? Math.PI : 0, 1, w.kind === 'wood' ? '#c8a060' : '#d8d8d8', 220);
  if (w.kind === 'wood') for (let i = 0; i < 2; i++) addPart({ type: 'shell', x: fx, y: fy, vx: w.side * rand(40, 140), vy: rand(-260, -120), g: 1500, life: 1, size: 3, col: '#8a6236', rot: rand(6), vr: rand(-12, 12), bounce: 0.3 });
  if (Math.random() < 0.5) Sound.play(w.kind === 'wood' ? 'thud' : 'clang', fx);
  if (z && z.T.boss) G.shake = Math.max(G.shake, 6);
  if (w.hp <= 0) breakWall(w);
}
function breakWall(w) {
  const T = WALLS[w.kind];
  w.hp = 0; w.broken = true; w.fixT = 0;   // (a repair going on fails)
  soldiersRetreat(w);   // its soldiers jump down and run back inside (v0.26)
  for (let i = 0; i < 18; i++) addPart({ type: 'shell', x: w.x + rand(-T.w / 2, T.w / 2), y: GROUND - rand(10, T.h), vx: rand(-260, 260), vy: rand(-520, -160), g: 1500, life: 1.4, size: rand(3, 6), col: w.kind === 'wood' ? '#8a6236' : w.kind === 'stone' ? '#8a8a92' : '#6a7280', rot: rand(6), vr: rand(-14, 14), bounce: 0.3 });
  dust(w.x, GROUND, 16); smoke(w.x, GROUND - T.h / 2, 10, 16, '#7a7068');
  G.shake = Math.max(G.shake, 12);
  Sound.play('crack', w.x); Sound.play('boom', w.x);
  banner(`${w.label.toUpperCase()} IS DOWN!`, w.inner ? 'They are getting in: protect the generator!' : 'Fall back to the next wall!', 2.2, '#ff7a59');
  G.platforms = fortPlatforms();
}
function hitGen(dmg) {
  const g = G.fort.gen;
  if (g.hp <= 0) return;
  if (G.genShield > 0) { if (Math.random() < 0.3) sparks(g.x + rand(-60, 60), GROUND - rand(40, 110), 4, -Math.PI / 2, Math.PI, '#9fe8ff', 220); return; }   // the SHIELD BUBBLE takes it (v0.24)
  g.hp -= dmg; g.hurt = 1;
  if (genLv() >= 3 && !G.genShieldUsed && g.hp > 0 && g.hp < g.maxHp * GEN.shieldAt) { G.genShieldUsed = true; G.genShield = GEN.shield; addText(g.x, GROUND - 170, 'SHIELD UP!', '#7fd0ff', 18); ring(g.x, GROUND - 60, 120, '#7fd0ff', 0.5); Sound.play('levelup', g.x); }
  sparks(g.x + rand(-40, 40), GROUND - rand(20, 70), 5, -Math.PI / 2, 1.4, '#9fe8ff', 260);
  if (Math.random() < 0.4) Sound.play('clang', g.x);
  if (g.warnT <= 0) { toast('The generator is under attack!'); g.warnT = 6; }
  if (g.hp <= 0) genDown();
}
// The generator is wrecked: the lights go out and the fort falls.
function genDown() {
  const g = G.fort.gen;
  g.hp = 0;
  flashAt(g.x, GROUND - 50, 260); fireBurst(g.x, GROUND - 50, 40, 1.6); smoke(g.x, GROUND - 60, 20, 22, '#3e3846');
  G.shake = 24; Sound.play('bigboom', g.x); hitStop(0.15);
  banner('THE GENERATOR IS DOWN!', 'The fort has fallen...', 2.6, '#ff5a5a');
  setState('dying'); G.dyingT = 0;
  if (G.level.endless && !Net.isGuest) endlessOver();   // Endless Survival: the run is over (v0.28, js/game.js)
}
// A Bomb Carrier's blast (or a boss) also smashes walls close by.
function fortBlast(x, y, r, dmg) {
  if (!G.fort) return;
  for (const w of G.fort.pads) if (wallStanding(w) && Math.abs(w.x - x) < r + WALLS[w.kind].w / 2) hitWall(w, dmg, null);
  blastSoldiers(x, r, dmg);   // (soldiers on the walls: v0.26)
  if (Math.abs(G.fort.gen.x - x) < r + 50 && y > GROUND - 140) hitGen(dmg * 0.5);
}

// ---- v0.16 MOUNTAIN PEAK: climbers, the Boulder Giant, boulders and avalanches ------------------------------------
// Zombie Climbers (T.climb) go straight up the outside face of a wooden or stone wall (pose 4, drawClimber in js/specials.js)
// and hop over the top, onto the wall and down inside. Steel is too smooth. A big hit (hurtZombie), a stun, a freeze, a
// harpoon or the wall breaking knocks them off.
const CLIMBABLE = Object.assign(Object.create(null), { wood: true, stone: true });
const CLIMB = { speed: 46, hop: 300, over: 150 };
function startClimb(z, w) {
  Object.assign(z, { climbW: w, pose: 4, vx: 0, vy: 0, kbx: 0, onGround: false, chargeT: 0, windT: 0, facing: -w.side });
  Sound.play('clink', z.x);
}
function climbWall(z, dt) {
  const w = z.climbW;
  if (!wallStanding(w)) { z.climbW = null; z.pose = 0; return; }   // the wall broke under it: down it falls
  const top = GROUND - WALLS[w.kind].h;
  Object.assign(z, { x: wallGap(z, w), facing: -w.side, vx: 0, vy: 0, kbx: 0, onGround: false, pose: 4 });
  const cs = z.T.climbSpeed || CLIMB.speed;   // (a Zombie Monkey is much quicker up a wall, v0.25)
  z.prevY = z.y; z.y -= cs * G.level.speed * dt; z.walkT += dt * cs * G.level.speed * Math.PI * 2 / (CLIMB_CYCLE * z.h / 62);   // (so the axes and boots grip the wall: js/specials.js)
  if (Math.random() < dt * 4) sparks(w.x + w.side * WALLS[w.kind].w / 2, z.y - z.h * 0.8, 2, w.side > 0 ? 0 : Math.PI, 1, w.kind === 'wood' ? '#c8a060' : '#d8d8d8', 160);   // the ice axes biting in
  if (z.y > top + 2) return;
  z.climbW = null; z.pose = 0; z.y = z.prevY = top - 2; z.vy = -CLIMB.hop; z.kbx = -w.side * CLIMB.over;   // over the top!
  if (!G.climbSaid || G.t - G.climbSaid > 12) { G.climbSaid = G.t; addText(z.x, top - 40, 'OVER THE WALL!', '#ff9a4a', 13); }
}
// The Boulder Giant (T.heave): at a wall (or the generator) with his boulder still whole, he lifts it over his head
// (pose 1, HEAVE.wind seconds) and slams it down: T.heave damage, CRUNCH, and the boulder is gone (pose 2 for a moment).
const HEAVE = { wind: 1.1, slam: 0.6 };
function heave(z, w, dt) {
  z.facing = w ? -w.side : G.fort.gen.x >= z.x ? 1 : -1; z.chargeT = z.windT = 0; z.heaveAt = G.t; z.pose = 1;
  if (!(z.heaveT > 0)) { z.heaveT = HEAVE.wind; Sound.zombie(z, 'roar'); addText(z.x, z.y - z.h - 20, 'HEAVE!', '#ffb02e', 18); return; }
  if ((z.heaveT -= dt) > 0) return;
  const x = w ? w.x + w.side * WALLS[w.kind].w / 2 : z.x + z.facing * z.w * 0.6;
  if (w) hitWall(w, z.T.heave, z); else hitGen(z.T.heave * 0.5);
  smashBoulder(z, x, true);
}
function smashBoulder(z, x, slam) {   // slam = he heaved it; else it was shot to bits (shieldHit in js/specials.js made him faster already)
  z.shield = 0; z.heaveT = 0;
  if (slam) { z.pose = 2; z.slamT = HEAVE.slam; }
  if (!z.angry) { z.angry = true; z.speed *= 1.35; }   // no boulder: now he's angry, and faster
  for (let i = 0; i < 24; i++) addPart({ type: 'shell', x: x + rand(-46, 46), y: z.y - rand(10, 130), vx: rand(-340, 340), vy: rand(-640, -180), g: 1500, life: 1.4, size: rand(4, 10), col: pick(['#85858c', '#a8a8b0', '#5c5c64', '#6a8a3a']), rot: rand(6), vr: rand(-14, 14), bounce: 0.3, floor: true });
  dust(x, groundAt(x), 22); smoke(x, z.y - 70, 10, 20, '#9a9aa2'); G.shake = Math.max(G.shake, 18); hitStop(0.08);
  addText(z.x, z.y - z.h - 28, 'CRUNCH!', '#ffb02e', 22); Sound.play('bigboom', x); Sound.play('crack', x);
}
function boulderGiantAI(z, dt) {
  if (z.slamT > 0 && (z.slamT -= dt) <= 0 && z.pose === 2) z.pose = 0;
  if (z.heaveT > 0 && G.t - (z.heaveAt || 0) > 0.25) { z.heaveT = 0; if (z.pose === 1) z.pose = 0; }   // pushed away mid-heave
  if (!(z.shield > 0) && z.maxShield && !z.angry) { z.angry = true; smashBoulder(z, z.x + z.facing * z.w * 0.6, false); }   // shot to bits
}

// BOULDER PILES (TRAPS.rocks): each one rolls a boulder down the slope (rollBoulder) that speeds up going down, CRUNCHES
// every zombie it rolls through (hurtZombie, knocked on down the slope) and breaks on a big one or a boss.
// G.boulders = [{ x, y, vx, r, rot, dmg, hit, t, n }]; Wi-Fi guests get [x, y, r, rot] (fortSnap: bo).
const ROLL = { push: 170, g: 1300, flat: 70, max: 950, life: 9, cap: 16, big: 5, knock: 520 };
function rollBoulder(x, r, dmg) {
  if (G.boulders.length >= ROLL.cap) return;
  G.boulders.push({ x, y: groundAt(x) - r, vx: ROLL.push, r, rot: 0, dmg, hit: new Set(), t: 0, n: 0 });
  Sound.play('thud', x); dust(x, groundAt(x), 6);
}
function updateBoulders(dt) {
  const bs = G.boulders;
  for (let i = bs.length - 1; i >= 0; i--) {
    const b = bs[i], sl = slopeAt(b.x);
    b.t += dt;
    b.vx = Math.min(ROLL.max, b.vx + (ROLL.g * sl / Math.sqrt(1 + sl * sl) - (sl ? 0 : ROLL.flat)) * dt);   // downhill it speeds up
    b.x += b.vx * dt; b.rot += b.vx / b.r * dt; b.y = groundAt(b.x) - b.r;
    if (Math.random() < dt * 10 * clamp(b.vx / 400, 0.3, 2)) addPart({ type: 'smoke', x: b.x - b.r * 0.6, y: b.y + b.r - 4, vx: rand(-40, 10), vy: rand(-60, -20), g: 0, life: 0.6, size: rand(5, 9), col: '#e8eef6' });
    let stop = b.vx < 25 || b.t > ROLL.life || b.x > G.level.worldW + 40;
    for (const z of G.zombies) {
      if (stop) break;
      if (z.dead || z.T.fly || b.hit.has(z) || Math.abs(z.x - b.x) > b.r + z.w * 0.4 || z.y < b.y - b.r * 0.6 || z.y - z.h > b.y + b.r) continue;
      b.hit.add(z);
      const k = clamp(b.vx / 450, 0.6, 1.8);
      G.noShield = true; hurtZombie(z, b.dmg * k, ROLL.knock * k, -280 * k, true); G.noShield = false;   // (a riot shield doesn't stop a boulder)
      goo(z.x, z.y - z.h * 0.5, 5, 1);
      b.vx *= 1 - 0.2 * Math.min(z.mass, 3);   // every zombie it rolls through slows it down a bit (downhill it speeds up again)
      if (Math.random() < 0.5) Sound.play('thud', z.x);
      if (++b.n === 5) addText(b.x, b.y - b.r - 30, 'STRIKE!', '#FFD23F', 18);   // like bowling
      if (z.T.boss || z.mass >= ROLL.big) stop = true;   // a big one stops it: it breaks
    }
    if (stop) { breakRock(b); bs.splice(i, 1); }
  }
}
function breakRock(b) {
  for (let i = 0; i < 10; i++) addPart({ type: 'shell', x: b.x + rand(-b.r, b.r), y: b.y + rand(-b.r, b.r * 0.5), vx: rand(-220, 260), vy: rand(-420, -140), g: 1500, life: 1.1, size: rand(3, 7), col: pick(['#85858c', '#a8a8b0', '#5c5c64']), rot: rand(6), vr: rand(-14, 14), bounce: 0.3, floor: true });
  dust(b.x, b.y + b.r, 8); Sound.play('crack', b.x);
}
function drawBoulders(c) {
  for (const b of G.boulders) {
    if (b.x < G.camX - 60 || b.x > G.camX + VW + 60) continue;
    c.save(); c.translate(b.x, b.y); drawBoulder(c, b.r, false, b.rot); c.restore();   // (js/creatures.js)
  }
}

// THE AVALANCHE (a level with avalanche: true). G.snow = 0..1, how heavy the snow on the slope is: it builds up by itself
// (full in AVAL.fill seconds) and much faster from explosions on the slope (explode in js/game.js: blast damage x
// AVAL.blast). After an avalanche the slope is bare for AVAL.rest seconds (G.snow below 0: explosions don't count yet).
// Full, with at least AVAL.min zombies on the slope: it breaks loose and sweeps down from the edge of the
// mountain top (avalFront), burying every zombie it reaches (buryZombie: hurt, swept down the slope, stuck for a moment).
// G.aval = { id, t }; everything else comes from t, so Wi-Fi guests only get [snow, t] (fortSnap: av).
const AVAL = { fill: 120, blast: 1 / 20000, rest: 20, start: 0.3, min: 6, v0: 200, acc: 650, vmax: 1150, dmg: 240, knock: 900, push: 300, bury: 1.6, fade: 1.4 };
function avalFront(t) {
  const S = G.level.slope, tv = (AVAL.vmax - AVAL.v0) / AVAL.acc;
  return S[0] + (t < tv ? AVAL.v0 * t + AVAL.acc * t * t / 2 : AVAL.v0 * tv + AVAL.acc * tv * tv / 2 + AVAL.vmax * (t - tv));
}
function avalEnd() {   // when the front has gone off the end of the map
  const S = G.level.slope, tv = (AVAL.vmax - AVAL.v0) / AVAL.acc, dv = AVAL.v0 * tv + AVAL.acc * tv * tv / 2, d = G.level.worldW + 150 - S[0];
  return d <= dv ? (-AVAL.v0 + Math.sqrt(AVAL.v0 * AVAL.v0 + 2 * AVAL.acc * d)) / AVAL.acc : tv + (d - dv) / AVAL.vmax;
}
const avalFade = A => clamp(1 - (A.t - avalEnd()) / AVAL.fade, 0, 1);
function updateMountain(dt) {   // host
  const L = G.level;
  if (!L || !L.slope) return;
  updateBoulders(dt);
  if (!L.avalanche) return;
  const A = G.aval;
  if (A) {
    A.t += dt;
    const front = Math.min(avalFront(A.t), L.worldW + 150);
    for (const z of G.zombies) if (!z.dead && !z.T.fly && z.aval !== A.id && z.x >= L.slope[0] - 20 && z.x <= front) buryZombie(z, A.id);
    if (Math.random() < dt * 8) G.shake = Math.max(G.shake, 5 * avalFade(A));
    if (A.t > avalEnd() + AVAL.fade) G.aval = null;
    return;
  }
  if (G.state !== 'playing') return;
  G.snow = Math.min(1, (G.snow || 0) + dt / AVAL.fill);
  if (G.snow >= 0.5 && !G.snowSaid) { G.snowSaid = true; toast('The snow is getting heavy! Blow things up on the slope to set off an AVALANCHE!'); }
  if (G.snow >= 1 && G.zombies.reduce((n, z) => n + (!z.dead && !z.T.fly && onSlope(z.x) ? 1 : 0), 0) >= AVAL.min) startAvalanche();
}
function snowLoad(x, dmg) {   // an explosion on the slope shakes the snow loose (explode in js/game.js)
  if (G.level && G.level.avalanche && !G.aval && G.state === 'playing' && G.snow >= 0 && onSlope(x + 60)) G.snow = Math.min(1, (G.snow || 0) + dmg * AVAL.blast);
}
function startAvalanche() {
  const x0 = G.level.slope[0];
  G.aval = { id: (G.avalN = (G.avalN || 0) + 1), t: 0 };
  G.snow = -AVAL.rest / AVAL.fill;   // the slope is bare for a while
  banner('AVALANCHE!', 'WHOOSH! The snow sweeps them all down the mountain!', 2.2, '#bfe8ff');
  G.shake = Math.max(G.shake, 18); Sound.play('bigboom', x0 + 300); Sound.play('stomp', x0 + 100);
  for (let i = 0; i < 26; i++) addPart({ type: 'smoke', x: x0 + rand(-20, 120), y: GROUND - rand(0, 40), vx: rand(40, 260), vy: rand(-160, -30), g: 0, life: rand(0.8, 1.6), size: rand(10, 22), col: '#f2f6fb' });
}
function buryZombie(z, id) {
  z.aval = id;
  const hs = G.hitStop;   // (no hit-freeze: it hits dozens at once)
  G.noShield = true; hurtZombie(z, AVAL.dmg * (z.T.boss ? 0.4 : 1), AVAL.knock, -220, true); G.noShield = false;
  G.hitStop = hs;
  if (z.dead) return;
  z.kbx = Math.max(z.kbx, AVAL.push * (z.T.boss ? 0.5 : 1));   // swept down the slope (even the big ones, a bit)
  z.chargeT = z.windT = 0; z.climbW = null;
  if (!z.T.vehicle) z.buried = AVAL.bury * (z.T.boss ? 0.35 : z.T.big ? 0.6 : 1);
}
// Drawn in front of the zombies (they're under the snow): the buried ones' snow, the avalanche, and the boulders rolling.
function drawMountain(c) {
  const L = G.level;
  if (!L || !L.slope) return;
  drawBoulders(c);
  if (typeof drawBuried === 'function') for (const z of G.zombies) if (!z.dead && z.buried > 0 && z.x > G.camX - 60 && z.x < G.camX + VW + 60) drawBuried(c, z);   // (js/fortart.js)
  if (G.aval && typeof drawAvalanche === 'function') drawAvalanche(c, L.slope, Math.min(avalFront(G.aval.t), L.worldW + 150), G.aval.t, avalFade(G.aval));
}

// ---- v0.17 THE VOLCANO: the lava moat, eruptions and burning walls ------------------------------------------------
// THE LAVA MOAT (L.moat = [x0, x1]): zombies wading through it are slowed (z.lava, js/zombies.js) and burn (MOAT.dps a
// second, times burnK: fireproof ones walk right through, mummies burn extra), and keep burning a little after they get out
// (z.burnT). When the volcano erupts, the lava SURGES (eruptSurge: MOAT.surge times as hot). Drawn a bit sunk (sinkOf) with
// the lava in front of their legs (drawLavaMoat in js/fortart.js, 'back' and 'front'). Guests work it out from positions.
const MOAT = { dps: 6, surge: 6, slow: 0.6, sink: 22, after: 2, afterDps: 4 };   // sink: waist-deep   // (crossing it, a walker loses most of its health, but doesn't die of it)
const inMoat = z => { const M = G.level && G.level.moat; return !!M && !z.T.fly && z.x > M[0] + 4 && z.x < M[1] - 4 && z.y >= GROUND - 3; };
function updateMoat(dt) {   // host
  if (!G.level || !G.level.moat || !G.fort) return;
  G.moatT = (G.moatT || 0) - dt;
  const tick = G.moatT <= 0, hot = 1 + (MOAT.surge - 1) * eruptSurge();
  if (tick) G.moatT = 0.25;
  for (const z of G.zombies) {
    if (z.dead) continue;
    const k = burnK(z);
    if (inMoat(z)) {
      if (k > 0) { z.lava = 0.3; z.burnT = MOAT.after; }
      if (tick && k > 0) hurtZombie(z, MOAT.dps * 0.25 * k * hot, 0, 0, true, false);
      if (Math.random() < dt * (k > 0 ? 7 : 2) * hot) addPart({ type: 'fire', x: z.x + rand(-z.w / 2, z.w / 2), y: z.y - rand(4, z.h * 0.5), vx: rand(-20, 20), vy: rand(-140, -60), g: 0, life: rand(0.25, 0.5), size: rand(4, 8) });
    } else if (z.burnT > 0) {   // still burning a little after getting out
      z.burnT -= dt;
      if (tick && k > 0) hurtZombie(z, MOAT.afterDps * 0.25 * k, 0, 0, false, false);
      if (Math.random() < dt * 8) addPart({ type: 'fire', x: z.x + rand(-z.w / 3, z.w / 3), y: z.y - rand(z.h * 0.3, z.h * 0.9), vx: rand(-15, 15), vy: rand(-120, -50), g: 0, life: rand(0.2, 0.4), size: rand(3, 6) });
    }
  }
}
// ERUPTIONS (L.volcano): now and then the volcano rumbles (ERUPT.warn seconds), then lava bombs rain down: most on the horde
// out on the field, a few (ERUPT.inside) around your walls. A lava bomb is a bullet ('lava', no owner) that blows up like a
// grenade on zombies (lavaLand), leaves burning lava, smashes and sets fire to a wooden wall close by and hurts a player close
// by. The moat surges while it erupts. G.erupt = { t, next, bombs: [{ at, x }] } (host); guests get only t (fortSnap: er).
const ERUPT = { first: [20, 30], every: [40, 58], warn: 2.5, launch: 1.8, bombs: [12, 18], surge: 7, fade: 3, inside: 0.12, flight: [1.1, 1.6], from: [180, 420], top: 640,
  bomb: { radius: 80, dmg: 110, blast: 110, knock: 380, lob: 700 }, wall: 70, near: 70, hurt: 18, pool: { w: 70, t: 3.5, dps: 30 }, aim: 0.35 };
const eruptLen = ERUPT.warn + ERUPT.surge + ERUPT.fade;
function eruptSurge() {   // 0..1: how much the lava moat surges right now
  const E = G.erupt; if (!E) return 0;
  const u = E.t - ERUPT.warn;
  return u < 0 ? 0 : u < 0.5 ? u / 0.5 : u < ERUPT.surge ? 1 : clamp(1 - (u - ERUPT.surge) / ERUPT.fade, 0, 1);
}
function eruptGlow() {   // 0..1: how hard the volcano in the background is erupting (the theme draws it, js/volcano.js)
  const E = G.erupt; if (!E) return 0;
  const t = E.t, peak = ERUPT.warn + ERUPT.launch + 1;
  return t < ERUPT.warn ? 0.25 + 0.35 * t / ERUPT.warn : t < peak ? 1 : clamp(1 - (t - peak) / (eruptLen - peak), 0, 1);
}
function updateEruption(dt) {   // host
  const L = G.level;
  if (!L || !L.volcano || !G.fort) { G.erupt = null; return; }
  const E = G.erupt;
  if (E) {
    E.t += dt;
    if (E.t < ERUPT.warn && Math.random() < dt * 10) G.shake = Math.max(G.shake, 4 + 6 * E.t / ERUPT.warn);   // the ground shakes
    while (E.next < E.bombs.length && E.bombs[E.next].at <= E.t - ERUPT.warn) { const b = E.bombs[E.next++]; if (G.state === 'playing') launchLava(b.x); }   // (no more once the night is over)
    if (E.t > eruptLen) G.erupt = null;
    return;
  }
  if (G.state !== 'playing') return;
  if (G.eruptCd === undefined || G.eruptCd === null) G.eruptCd = rand(ERUPT.first[0], ERUPT.first[1]);
  if ((G.eruptCd -= dt) <= 0 && G.zombies.some(z => !z.dead && z.x > G.fort.outer)) { G.eruptCd = rand(ERUPT.every[0], ERUPT.every[1]); startEruption(); }
}
function startEruption() {
  const F = G.fort, field = G.zombies.filter(z => !z.dead && !z.T.fly && z.x > F.outer + 40), bombs = [];
  for (let i = 0, n = randi(ERUPT.bombs[0], ERUPT.bombs[1]); i < n; i++) {
    const x = Math.random() < ERUPT.inside ? rand(F.hi - 40, F.outer + 30)   // a few come down on the fort
      : field.length && Math.random() < ERUPT.aim ? pick(field).x + rand(-40, 40) : rand(F.outer + 150, Math.min(G.level.worldW - 100, F.outer + 1300));
    bombs.push({ at: rand(0, ERUPT.launch), x: clamp(x, 60, G.level.worldW - 60) });
  }
  bombs.sort((a, b) => a.at - b.at);
  G.erupt = { t: 0, next: 0, bombs };
  banner('ERUPTION!', 'The volcano is blowing its top: LAVA BOMBS!', 2.4, '#ff7a2a');
  Sound.play('stomp', F.outer + 600); Sound.play('bigboom', F.outer + 900);
}
function launchLava(tx) {   // from up and to the right (the crater), so it lands on tx
  const W = ERUPT.bomb, T = rand(ERUPT.flight[0], ERUPT.flight[1]), x0 = tx + rand(ERUPT.from[0], ERUPT.from[1]), y0 = GROUND - ERUPT.top;
  G.bullets.push({ x: x0, y: y0, vx: (tx - x0) / T, vy: (GROUND - y0 - 0.5 * W.lob * T * T) / T, life: T + 1, max: T + 1, dist: 999, hide: 0,
    dmg: W.dmg, pierce: 1, hit: new Set(), kind: 'lava', knock: W.knock, wp: W, owner: null });
  if (Math.random() < 0.3) Sound.play('whistle', tx);
}
function lavaLand(x, y) {   // a lava bomb comes down (on a zombie or on the ground)
  const W = ERUPT.bomb, s = W.radius / 130;   // like explode (js/game.js), but fireproof zombies don't mind lava
  blastZombies(x, y, W.radius, W.blast, W.knock, null, z => burnK(z) > 0);
  blastBarrels(x, y, W.radius);
  flashAt(x, y, 150 * s); fireBurst(x, y, Math.round(40 * s), 1.3 * s); smoke(x, y, Math.round(12 * s), 18 * s, '#3e2a26'); ring(x, y, W.radius, '#ff9a2a', 0.4);
  sparks(x, y, 16, -Math.PI / 2, Math.PI, '#ffb02e', 520 * s); G.shake = Math.max(G.shake, 12 * s); Sound.play('boom', x);
  const gy = groundAt(x), P = ERUPT.pool;
  G.pools.push({ kind: 'fire', x, y: gy, w: P.w, t: P.t, max: P.t, dps: P.dps, tick: 0 });   // burning lava on the ground
  if (!G.fort) return;
  fortBlast(x, y, ERUPT.near, ERUPT.wall);   // a wall close by takes a hit...
  for (const w of G.fort.pads) if (w.type === 'wall' && Math.abs(w.x - x) < ERUPT.near + 20) igniteWall(w);   // ...and a wooden one catches fire
  for (const p of G.players) if (!p.dead && Math.hypot(p.x - x, (p.y - 30) - y) < ERUPT.near + 10) hurtPlayer(p, ERUPT.hurt, Math.sign(p.x - x) || 1, 1.3);
}
// BURNING WALLS: a wooden wall set on fire (lava bombs, Magma Zombies' hits: T.ignite, the dragon's fire) burns for
// WALL_FIRE.secs, losing WALL_FIRE.dps health a second. Hit again, it keeps burning. Stone and steel don't burn.
// pad.fire = seconds left (Wi-Fi: pad flags & 4); flames: drawWallFire in js/fortart.js (drawn in drawFortFront).
const WALL_FIRE = { secs: 8, dps: 22 };
function igniteWall(w) {
  if (!w || !wallStanding(w) || w.kind !== 'wood') return;
  if (!(w.fire > 0)) {
    addText(w.x, GROUND - WALLS.wood.h - 30, 'ON FIRE!', '#ff7a2a', 14);
    if (!G.fireSaid || G.t - G.fireSaid > 25) { G.fireSaid = G.t; toast("A wooden wall is ON FIRE! Stone walls don't burn."); }
  }
  w.fire = WALL_FIRE.secs;
}
function burnWalls(dt) {   // host, in updateFort
  for (const w of G.fort.pads) {
    if (!(w.fire > 0)) continue;
    if (!wallStanding(w)) { w.fire = 0; continue; }
    w.fire -= dt; w.hp -= WALL_FIRE.dps * dt;
    if (Math.random() < dt * 14) addPart({ type: 'fire', x: w.x + rand(-14, 14), y: GROUND - rand(10, WALLS.wood.h), vx: rand(-20, 20), vy: rand(-160, -70), g: 0, life: rand(0.3, 0.6), size: rand(5, 10) });
    if (w.hp <= 0) breakWall(w);
  }
}

// ---- v0.18 THE DAM: the floodgates, the flood and electric water ------------------------------------------------
// Once a night (G.flood.ready at every night's start) a player who stands at the FLOODGATE LEVER (L.flood.lever, on the
// ground, within FLOOD.reach) for FLOOD.hold seconds opens the floodgates. Water bursts out of the spillway (L.flood.at) and
// a WAVE rushes down the riverbed (floodFront): every zombie it reaches is hit and swept back (floodHit), small ones drown,
// swimmers (T.swim) just get pushed. Then the riverbed stays flooded (floodLevel) for FLOOD.wet seconds and drains: zombies
// in it wade slowly (z.wet, js/zombies.js; swimmers go FASTER) and are drawn lower (sinkOf), and lightning that hits a wet
// zombie jumps through the water to every wet zombie close by (waterZap, from zapChain in js/barrels.js). The flood also
// washes the bodies off the spike strips and puts out fires on the riverbed.
// G.flood = { t (-1 = not opened yet tonight), ready, hold, id }; guests get [t, ready, hold] (fortSnap: fl).
const FLOOD = { hold: 1.0, reach: 34, v0: 500, acc: 1100, vmax: 1300, wet: 15, drain: 3, rise: 0.6, dmg: 80, knock: 600, carry: 700, carryT: 0.65, drown: 0.6, depth: 16, slow: 0.5, swim: 1.5, back: 110, zapR: 280, zapN: 14 };
const floodOn = () => !!(G.level && G.level.flood && G.flood && G.flood.t >= 0);
function floodFront(t) {   // where the wave's front is, t seconds after the gates open
  const tv = (FLOOD.vmax - FLOOD.v0) / FLOOD.acc;
  return G.level.flood.at + (t < tv ? FLOOD.v0 * t + FLOOD.acc * t * t / 2 : FLOOD.v0 * tv + FLOOD.acc * tv * tv / 2 + FLOOD.vmax * (t - tv));
}
function floodFlow() {   // 0..1: how hard the water is gushing out of the spillway (and down the dam's chutes in js/dam.js)
  return floodOn() ? clamp(Math.min(G.flood.t / 0.3, (FLOOD.wet - G.flood.t) / 2), 0, 1) : 0;
}
function floodLevel() {   // 0..1: how deep the water stands on the riverbed now
  if (!floodOn()) return 0;
  const t = G.flood.t;
  return t < FLOOD.rise ? t / FLOOD.rise : t < FLOOD.wet ? 1 : clamp(1 - (t - FLOOD.wet) / FLOOD.drain, 0, 1);
}
// In the water: on the riverbed (from a little behind the spillway), behind the wave's front, on the ground, not flying.
const isWet = z => (G.level.swamp ? !z.T.fly && !z.ceil && z.x > G.level.swamp && z.y >= GROUND - 3 : G.level.sea ? inSea(z) : !!G.level.flood && floodLevel() > 0.15 && !z.T.fly && z.x > G.level.flood.at - FLOOD.back && z.x < floodFront(G.flood.t) && z.y >= GROUND - 3);   // (or in the Oil Rig's sea, v0.19)
function updateFlood(dt) {   // host
  const L = G.level;
  if (!L || !L.flood || !G.fort) { G.flood = null; return; }
  if (!G.flood) G.flood = { t: -1, ready: true, hold: 0, id: 0 };
  const F = G.flood;
  if (F.t >= 0) {   // the gates are open
    const was = floodFront(F.t); F.t += dt;
    const front = Math.min(floodFront(F.t), L.worldW + 150);
    for (const z of G.zombies) if (!z.dead && !z.T.fly && z.flood !== F.id && z.x > L.flood.at - 10 && z.x >= was - 80 && z.x <= front && z.y >= GROUND - 40) floodHit(z, F.id);
    for (const z of G.zombies) if (!z.dead && z.sweptT > 0) { z.sweptT -= dt; z.x = Math.min(L.worldW - 10, z.x + FLOOD.carry * dt); }   // washed away down the riverbed
    if (F.t < FLOOD.wet) for (const z of G.zombies) if (!z.dead && isWet(z)) {
      z.wet = 0.25;
      if (z.fuse > 0) { z.fuse = 0; z.pose = 0; smoke(z.x, z.y - z.h * 0.6, 3, 6, '#c8d0d8'); addText(z.x, z.y - z.h - 12, 'FIZZLE!', '#bfe8ff', 12); }   // a soaked fuse goes out
    }
    if (F.t > FLOOD.wet + FLOOD.drain) F.t = -1;   // drained (it stays used tonight)
    return;
  }
  // The lever: someone standing right there (on the ground, alive) for long enough.
  const at = L.flood.lever, near = G.players.some(p => !p.dead && p.onGround && !p.onPlat && Math.abs(p.x - at) < FLOOD.reach);
  if (F.ready && near && G.state === 'playing') { F.hold += dt; if (F.hold >= FLOOD.hold) openFloodgates(); }
  else F.hold = Math.max(0, F.hold - dt * 2);
  if (F.ready && near && G.state === 'playing' && !G.leverSaid) { G.leverSaid = true; addText(at, GROUND - 110, 'HOLD ON...', '#7fd0ff', 13); }
}
function openFloodgates() {
  const F = G.flood, L = G.level;
  Object.assign(F, { t: 0, ready: false, hold: 0, id: (F.id || 0) + 1 });
  banner('FLOODGATES OPEN!', 'Here comes the water: it sweeps them all away!', 2.4, '#7fd0ff');
  G.shake = Math.max(G.shake, 14); Sound.play('splash', L.flood.at); Sound.play('bigboom', L.flood.at); Sound.play('stomp', L.flood.at + 300);
  for (const p of G.fort.pads) if (p.type === 'trap' && p.kind === 'spike') p.wear = 1;   // the water washes the bodies off the spikes
  G.pools = G.pools.filter(q => !(q.kind === 'fire' && q.x > L.flood.at - FLOOD.back));   // and puts out the fires on the riverbed
}
function floodHit(z, id) {   // the wave reaches a zombie
  z.flood = id;
  const hs = G.hitStop, swim = !!z.T.swim;   // (no hit-freeze: it hits dozens at once)
  G.noShield = true; hurtZombie(z, FLOOD.dmg * (swim ? 0.2 : z.T.boss ? 0.4 : 1), FLOOD.knock * (swim ? 0.3 : 1), -260, true); G.noShield = false;
  G.hitStop = hs;
  if (!z.T.vehicle) z.sweptT = FLOOD.carryT * (swim ? 0.3 : 1) / Math.sqrt(Math.max(1, z.mass));   // carried away with the wave (heavy ones less)
  if (!z.dead && !swim && !z.T.boss && !z.T.vehicle && z.mass <= FLOOD.drown) { z.hp = 0; killZombie(z, 1); addText(z.x, z.y - z.h - 10, 'GLUG!', '#7fd0ff', 13); }   // small ones drown
  if (Math.random() < 0.3) Sound.play('splash', z.x);
  z.climbW = null; z.chargeT = z.windT = 0;
}
// Lightning in the water (zapChain, js/barrels.js): a wet zombie zapped passes it on to every wet zombie within FLOOD.zapR.
function waterZap(from, T, done) {
  if (!isWet(from)) return;
  let n = 0;
  for (const z of G.zombies) {
    if (n >= FLOOD.zapN || z.dead || done.has(z) || !isWet(z) || Math.abs(z.x - from.x) > FLOOD.zapR) continue;
    done.add(z); n++;
    zapArc(from.x, GROUND - 6, z.x, z.y - z.h * 0.4);
    hurtZombie(z, T.dmg * 0.6, (Math.sign(z.x - from.x) || 1) * 60, -40, true);
    if (!z.dead) shockZombie(z, T.arcs.stun);
  }
  if (n && !G.waterSaid) { G.waterSaid = true; addText(from.x, from.y - from.h - 30, 'THE WATER CONDUCTS IT!', '#bfe8ff', 13); }
}
function floodSnap() { const F = G.flood; return F ? [Math.round(F.t * 100) / 100, F.ready ? 1 : 0, Math.round(F.hold * 100) / 100] : 0; }
function applyFloodSnap(a) {
  if (!G.level || !G.level.flood || !Array.isArray(a)) { G.flood = null; return; }
  const t = +a[0];
  G.flood = { t: Number.isFinite(t) && t >= 0 ? clamp(t, 0, FLOOD.wet + FLOOD.drain) : -1, ready: a[1] === 1, hold: clamp(+a[2] || 0, 0, FLOOD.hold), id: 0 };
}

// ---- v0.19 OIL RIG AT SEA: the sea, the oil slick and the burning sea ------------------------------------------------
// The field is the SEA (L.sea = where the water starts; groundAt gives the sea surface there). Everyone in it swims: slowly
// (z.wet, like the Dam's flood; swimmers T.swim fast), drawn low in the water (sinkOf), and lightning jumps through it
// (isWet / waterZap). Zombies climb the ladder (L.slope) onto the deck. Sharks (T.fish) LEAP from near the ladder onto the
// deck, and flop about slowly up there. Boats and the Kraken (T.sea) never leave the water (boatAI, krakenAI in js/bosses.js).
// THE OIL SLICK (L.oil = [x0, x1]): G.oil.thick 0..1 leaks back over OIL.regrow seconds. An explosion (or fire) on it while
// it's thick enough sets the SEA ON FIRE (igniteOil): it burns for a while (longer the thicker it was), hurting every
// swimmer in it (burnK: fireproof ones don't mind), then the slick is gone and starts leaking back.
// Wi-Fi: fortSnap oi = [thick, burnT, burnMax], kr = the Kraken's tentacle [x, t].
const SEA = { sink: 26, fishSink: 20, deepSink: 40, dock: 40, leap: 70 };
const inSea = z => !!(G.level && G.level.sea) && !z.T.fly && z.x > G.level.sea && z.y >= groundAt(z.x) - 3;
const OIL = { regrow: 45, start: 0.6, burn: [5, 12], dps: 45, min: 0.25 };
function updateSea(dt) {   // host
  const L = G.level;
  if (!L || !L.sea || !G.fort) return;
  if (!G.oil) G.oil = { thick: OIL.start, burnT: 0, burnMax: 0 };
  const O = G.oil, tick = (G.oilT = (G.oilT || 0) - dt) <= 0;
  if (tick) G.oilT = 0.25;
  if (O.burnT > 0) {   // THE SEA IS ON FIRE
    O.burnT -= dt;
    for (const z of G.zombies) {
      if (z.dead || !inSea(z) || z.x < L.oil[0] - 10 || z.x > L.oil[1] + 10) continue;
      const k = burnK(z);
      if (tick && k > 0) { hurtZombie(z, OIL.dps * 0.25 * k, 0, 0, true, false); z.burnT = 1.5; }
      if (k > 0 && Math.random() < dt * 6) addPart({ type: 'fire', x: z.x + rand(-z.w / 2, z.w / 2), y: z.y - rand(SEA.sink, z.h), vx: rand(-20, 20), vy: rand(-140, -60), g: 0, life: rand(0.25, 0.5), size: rand(4, 8) });
    }
    if (O.burnT <= 0) { O.burnT = 0; O.thick = 0; }   // burned away: it starts leaking back
  } else O.thick = Math.min(1, O.thick + dt / OIL.regrow);
  for (const z of G.zombies) {
    if (z.dead || !inSea(z)) continue;
    z.wet = 0.25;   // swimming (the slow is in js/zombies.js)
    if (z.T.fish && z.onGround && z.jumpCd <= 0 && z.x < L.sea + SEA.leap) {   // a shark LEAPS onto the deck
      z.vy = -Math.sqrt(2 * GRAV * (groundAt(z.x) - GROUND + 70)); z.kbx -= 1000; z.onGround = false; z.jumpCd = 2; z.facing = -1;   // (about 140 px across: onto the deck)
      Sound.zombie(z, 'screech'); Sound.play('splash', z.x);
    }
  }
}
function igniteOil(x, y) {   // an explosion (or fire) at x, y: does it set the slick on fire?
  const L = G.level, O = G.oil;
  if (!L || !L.oil || !O || O.burnT > 0 || O.thick < OIL.min || G.state !== 'playing' || x < L.oil[0] - 20 || x > L.oil[1] + 20 || y < GROUND - 60) return;
  O.burnMax = O.burnT = lerp(OIL.burn[0], OIL.burn[1], O.thick);
  banner('THE SEA IS ON FIRE!', 'The oil slick burns everything swimming in it!', 2.2, '#ff9a2a');
  G.shake = Math.max(G.shake, 12); Sound.play('fireball', x); Sound.play('bigboom', (L.oil[0] + L.oil[1]) / 2);
}
const oilSnap = () => (G.oil ? [Math.round(G.oil.thick * 100) / 100, Math.round(G.oil.burnT * 100) / 100, Math.round(G.oil.burnMax * 100) / 100] : 0);
function applyOilSnap(a) {
  if (!G.level || !G.level.oil || !Array.isArray(a)) { G.oil = null; return; }
  G.oil = { thick: clamp(+a[0] || 0, 0, 1), burnT: clamp(+a[1] || 0, 0, 20), burnMax: clamp(+a[2] || 0, 0, 20) };
}

// ---- v0.25 ZOMBIES THAT CLIMB TOWERS (the owner: "ok do them all"): the Zombie Monkey (T.towerJam, T.climb + T.climbAll: it
// scales any wall, steel too) runs for the nearest tower with a gun (jamTarget; one nobody else is jamming first), climbs
// its leg (pose 4, JAM.climb px/s) and sits on the gun (pose 5): while one sits there the gun is JAMMED (pad.jamN: no
// firing, not even when you stand up there: you fire your own gun instead, at the monkey). It bites anyone up on the tower.
// A big hit knocks it off (like a climber off a wall); dead, frozen, zapped or pinned, it falls off too (releaseJam).
const JAM = { climb: 130, reach: 14, bite: 40, leg: 41, sit: -24 };   // leg: where it climbs (the tower's right leg, its body just outside it); sit: where it sits, the gun at its hands (drawMonkey)
function jamTarget(z) {
  const F = G.fort, towers = F.pads.filter(p => p.type === 'tower' && p.kind && !p.fixed && !TURRETS[p.kind].nest && p.plat);
  if (!towers.length) return null;
  towers.sort((a, b) => ((a.jamN > 0) - (b.jamN > 0)) || Math.abs(a.x - z.x) - Math.abs(b.x - z.x));
  const t = towers[0];
  return t.jamT || (t.jamT = { x: t.x + JAM.leg, y: GROUND, w: 20, h: 40, tower: t });
}
function startTowerClimb(z, pad) {
  Object.assign(z, { towerP: pad, jamming: false, pose: 4, vx: 0, vy: 0, kbx: 0, onGround: false, x: pad.x + JAM.leg, facing: -1 });
  Sound.play('clink', z.x);
}
function towerClimb(z, dt) {   // zombies.js hands a Zombie Monkey on a tower over to this
  const pad = z.towerP;
  if (!pad || !pad.kind || !pad.plat || pad.type !== 'tower') { releaseJam(z); return; }
  const top = pad.plat.top;
  if (!z.jamming) {
    Object.assign(z, { x: pad.x + JAM.leg, vx: 0, vy: 0, kbx: 0, onGround: false, pose: 4, facing: -1 });
    z.prevY = z.y; z.y -= JAM.climb * dt; z.walkT += dt * 6;
    if (z.y > top) return;
    z.y = z.prevY = top; z.jamming = true; pad.jamN = (pad.jamN || 0) + 1;
    if (!(G.t < G.jamSaidT)) { G.jamSaidT = G.t + 8; addText(pad.x, top - 50, 'GUN JAMMED! SHOOT IT OFF!', '#ff9a4a', 13); }
    Sound.zombie(z, 'screech');
  }
  Object.assign(z, { x: pad.x + JAM.sit, y: top, prevY: top, vx: 0, vy: 0, kbx: 0, onGround: true, pose: 5, facing: 1 });
  z.walkT += dt * 2;
  if (Math.random() < dt * 3) sparks(pad.x + 12, top - 16, 2, -Math.PI / 2, 1.4, '#ffd27a', 160);
  if (z.atkCd <= 0) {   // bites anyone up there with it
    const p = G.players.find(q => !q.dead && q.onPlat === pad.plat && Math.abs(q.x - z.x) < JAM.bite + 20);
    if (p) { z.atkCd = z.atkRate; z.atkAnim = 0.35; hurtPlayer(p, z.dmg, Math.sign(p.x - z.x) || 1, 0.6); Sound.zombie(z, 'attack'); }
  }
}
function releaseJam(z, knocked) {   // off the tower (dead, knocked off, frozen...): the gun works again if nobody else is on it
  const pad = z.towerP;
  if (pad && z.jamming) pad.jamN = Math.max(0, (pad.jamN || 0) - 1);
  z.towerP = null; z.jamming = false; if (!z.dead) { z.pose = 0; z.onGround = false; if (knocked) { z.vy = -200; } }
}

// ---- v0.24 The generator's upgrades (GEN_UP): the shield bubble and the zapper (host), and their pictures ---------------
function updateGenUpgrades(dt) {
  const g = G.fort.gen, lv = genLv();
  G.genShield = Math.max(0, (G.genShield || 0) - dt);
  if (lv < 4 || G.state !== 'playing' || g.hp <= 0) return;
  if ((G.genZapT = (G.genZapT === undefined ? 2 : G.genZapT) - dt) > 0) return;
  const near = G.zombies.some(z => !z.dead && Math.abs(z.x - g.x) < GEN.zapR && z.y > GROUND - 200);
  if (!near) { G.genZapT = 0.3; return; }
  G.genZapT = GEN.zap;
  zapChain(g.x + 26, GROUND - 120, GEN.zapT, 0);   // (js/barrels.js: from the coil on top)
  addText(g.x, GROUND - 160, 'ZAP!', '#9fe8ff', 15); Sound.play('zap', g.x);
}
// Drawn over the generator (drawFortBack): steel plates, the shield dish, the coil (and its crackle when it's ready).
function drawGenUpgrades(c, x, lv, t, night) {
  if (lv < 2) return;
  const g = GROUND;
  for (const d of [-1, 1]) {   // ARMOR PLATES on both ends
    const px = x + d * 52 - (d < 0 ? 14 : 0);
    fillRR(c, px, g - 62, 14, 52, 2, '#5a6270'); fillRR(c, px + 2, g - 60, 10, 48, 2, '#6e7886');
    c.fillStyle = '#3a404a'; for (const ry of [g - 54, g - 36, g - 18]) { c.beginPath(); c.arc(px + 7, ry, 1.6, 0, Math.PI * 2); c.fill(); }
  }
  fillRR(c, x - 40, g - 66, 80, 6, 2, '#5a6270');
  if (lv >= 3) {   // the SHIELD emitter: a little dish
    c.fillStyle = '#4a5260'; c.fillRect(x - 22, g - 80, 4, 14);
    c.save(); c.translate(x - 20, g - 82); c.rotate(-0.5); c.fillStyle = '#9aa6b8'; c.beginPath(); c.ellipse(0, 0, 10, 4, 0, 0, Math.PI * 2); c.fill(); c.restore();
    circle(c, x - 20, g - 86, 2.5, G.genShield > 0 || (G.genShieldUsed ? false : Math.sin(t * 4) > 0) ? '#7fd0ff' : '#3a5a7a');
  }
  if (lv >= 4) {   // the ZAPPER coil
    const cx = x + 26;
    fillRR(c, cx - 6, g - 110, 12, 44, 3, '#4a4e58');
    c.strokeStyle = '#c88a3a'; c.lineWidth = 2; c.beginPath(); for (let y = g - 106; y < g - 70; y += 5) { c.moveTo(cx - 7, y); c.lineTo(cx + 7, y + 2); } c.stroke();
    circle(c, cx, g - 116, 8, '#8a96a8'); circle(c, cx, g - 116, 5, '#c8d4e8');
    if (G.state === 'playing' && Math.sin(t * 23) > 0.6) { c.strokeStyle = 'rgba(160,230,255,.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, g - 116); c.lineTo(cx + rand(-14, 14), g - 130 + rand(-6, 6)); c.lineTo(cx + rand(-20, 20), g - 140 + rand(-8, 8)); c.stroke(); }
  }
}
function drawGenShield(c, x, k, t) {   // the SHIELD BUBBLE (drawFortFront), fading out at the end
  const a = Math.min(1, k / 1.2), r = 118 + Math.sin(t * 5) * 3;
  c.save(); c.globalAlpha = 0.18 * a; c.fillStyle = '#7fd0ff'; c.beginPath(); c.arc(x, GROUND, r, Math.PI, 0); c.fill();
  c.globalAlpha = 0.75 * a; c.strokeStyle = '#bfe8ff'; c.lineWidth = 3; c.beginPath(); c.arc(x, GROUND, r, Math.PI, 0); c.stroke();
  c.globalAlpha = 0.35 * a; c.lineWidth = 1.5; for (let i = 1; i < 5; i++) { const aa = Math.PI + i * Math.PI / 5 + Math.sin(t * 2 + i) * 0.05; c.beginPath(); c.moveTo(x, GROUND); c.lineTo(x + Math.cos(aa) * r, GROUND + Math.sin(aa) * r); c.stroke(); }
  c.restore();
}

// ---- Paratroopers (Military Base) ----------------------------------------------------------------------
// They float down from the sky over the fort on a parachute (pose 3, drawParachute in js/specials.js). Some land
// INSIDE the fort, or up on a wall or a tower. Shoot them on the way down! inside = how many land inside the walls.
const PARA = { fall: 85, inside: 0.3, top: GROUND - 600 };
function paraStart(z) {
  const F = G.fort, inside = Math.random() < PARA.inside;
  const outRight = oneSided(G.level) || Math.random() < 0.5;   // (a one-sided fort: only out in front)
  const x = clamp(inside ? rand(F.lo + 40, F.hi - 40) : outRight ? rand(F.hi + 60, F.hi + 650) : rand(F.lo - 650, F.lo - 60), 40, G.level.worldW - 40);
  const y = PARA.top + rand(-80, 0);
  Object.assign(z, { x, y, prevY: y, vy: PARA.fall, onGround: false, chute: true, pose: 3, facing: Math.sign(F.gen.x - x) || 1 });
  if (!(G.t < G.paraWarnAt)) { G.paraWarnAt = G.t + 20; toast('PARATROOPERS! Shoot them before they land!'); }
}
function paraDrop(z, dt) {
  z.pose = 3;   // (the parachute again after a shock or a freeze knocked it out of shape)
  z.prevY = z.y; z.vy = PARA.fall; z.y += PARA.fall * dt; z.walkT += dt * 0.5;
  z.x = clamp(z.x + Math.sin(G.t * 1.3 + z.phase) * 22 * dt, 20, G.level.worldW - 20);
  land(z);   // on the ground, or a wall top, or a tower
  if (z.onGround) { z.chute = false; z.pose = 0; dust(z.x, z.y, 8); Sound.play('land', z.x); }
}

// Diggers tunnel under the walls and traps (G.diggers, out of reach), then pop up inside the fort.
// v0.6: moles and the Sand Worm (T.burrow) dive back down after a few seconds up (burrowDown) and pop up somewhere
// else inside the fort (z.digTo); the worm bursts out with a shockwave (T.quake). Groundhogs chew the generator (T.chew).
function updateDiggers(dt) {
  if (!G.fort) return;
  for (let i = G.diggers.length - 1; i >= 0; i--) {
    const z = G.diggers[i];
    if (z.T.vent && z.digTo === undefined) z.digTo = G.level.vents && G.level.vents.length ? pick(G.level.vents) : G.fort.gen.x + 200;   // a Vent Crawler: out of one of the bunker's vents (v0.31, js/silo.js)
    const to = z.digTo !== undefined ? z.digTo : G.fort.gen.x, dir = Math.sign(to - z.x) || 1;
    z.x += dir * z.speed * 0.9 * (z.T.digSpeed || 1.5) * dt; z.walkT += dt * 6;   // (1.5: the one-sided maps are long, v0.8)
    if (!z.T.vent && Math.random() < dt * 10) addPart({ type: 'shell', x: z.x + rand(-14, 14), y: GROUND - 2, vx: rand(-60, 60), vy: rand(-200, -80), g: 1400, life: 0.6, size: rand(2, 4), col: '#6a5034', rot: 0, vr: 3, bounce: 0.2 });
    const inside = z.x > G.fort.lo + 70 && z.x < G.fort.hi - 70;
    if (z.digTo !== undefined ? Math.abs(z.x - z.digTo) < 14 : inside || Math.abs(z.x - G.fort.gen.x) < 160) {
      G.diggers.splice(i, 1);
      Object.assign(z, { y: GROUND, prevY: GROUND, vy: z.T.quake ? -200 : -460, onGround: false, kbx: 0, digTo: undefined, dive: false });
      if (z.T.burrow) z.upT = rand(z.T.burrow[0], z.T.burrow[1]);
      G.zombies.push(z);
      if (z.T.vent) { smoke(z.x, GROUND - 6, 6, 10, '#9aa0a8'); sparks(z.x, GROUND - 4, 6, -Math.PI / 2, 1, '#d8dce0', 200); Sound.play('clang', z.x); }   // out of the vent grate
      else { dust(z.x, GROUND, 14); smoke(z.x, GROUND - 10, 6, 10, '#7a6048'); ring(z.x, GROUND - 10, 50, '#c8a070', 0.35); }
      if (!z.popped) addText(z.x, GROUND - 90, z.T.pop || 'DIGGER!', '#ffb02e', 14);   // only the first time it pops up
      z.popped = true;
      if (z.T.quake) {   // the Sand Worm bursts out: everyone close is thrown back
        ring(z.x, GROUND - 10, 160, '#e8c080', 0.5); dust(z.x, GROUND, 30); G.shake = Math.max(G.shake, 12);
        for (const p of G.players) if (!p.dead && Math.abs(p.x - z.x) < 150 && p.y > GROUND - 140) hurtPlayer(p, 16, Math.sign(p.x - z.x) || 1, 1.8);
        Sound.play('boom', z.x);
      }
      Sound.play('thud', z.x); Sound.zombie(z, 'screech');
    }
  }
}
// A mole (or the Sand Worm) dives back underground and heads for another spot inside the fort.
function burrowDown(z) {
  const F = G.fort;
  if (!F) { z.dive = false; return; }
  const p = G.players.filter(q => !q.dead), near = p.length && Math.random() < 0.5 ? pick(p).x + rand(-120, 120) : rand(F.lo + 60, F.hi - 60);
  z.digTo = clamp(near, F.lo + 40, F.hi - 40);
  if (Math.abs(z.digTo - z.x) < 80) z.digTo = clamp(z.x + (Math.random() < 0.5 ? -1 : 1) * rand(160, 320), F.lo + 40, F.hi - 40);
  Object.assign(z, { dive: false, y: GROUND, vy: 0, kbx: 0, sticky: 0, sand: 0, pose: 0, atkAnim: 0 });
  dust(z.x, GROUND, 10); smoke(z.x, GROUND - 6, 4, 8, '#7a6048');
  G.diggers.push(z);
}

// ---- Fixed weapons and traps (every frame of a night, on the host) -----------------------------------
function turretStats(kind, lv) {
  const T = TURRETS[kind];
  const r = T.reach || POWER_REACH;   // (POWER UP reaches further too: the Flame Turret's jet since v0.39, every gun since v0.42)
  return lv >= 3 ? Object.assign({}, T, { dmg: T.dmg * 1.6, blast: T.blast && T.blast * 1.6, cd: T.cd / 1.3, range: T.range * r, speed: T.speed && T.speed * r }) : T;
}
function updateFort(dt) {
  const F = G.fort;
  if (!F) return;
  F.gen.hurt = Math.max(0, F.gen.hurt - dt * 3); F.gen.warnT -= dt;
  for (const p of G.players) {
    p.manning = null;
    const up = !p.dead && !!p.onPlat && !!p.onPlat.keep;   // just got up onto the castle (v0.13): say what it does
    if (up && !p.onKeep) addText(p.x, p.y - 86, 'HIGH GROUND! +40% RANGE', '#9fe8ff', 12);
    p.onKeep = up;
  }
  burnWalls(dt);   // the Volcano's burning wooden walls (v0.17)
  if (!Net.isGuest) updateRepairs(dt);   // walls being repaired at night (v0.23)
  if (!Net.isGuest) updateGenUpgrades(dt);   // the generator's shield bubble and zapper (v0.24)
  F.pads.forEach((pad, i) => {
    pad.flash = Math.max(0, pad.flash - dt); pad.recoil = Math.max(0, pad.recoil - dt * 6); pad.cd -= dt;
    if (pad.stormT > 0 && !Net.isGuest) pad.stormT = Math.max(0, pad.stormT - dt);   // KNOCKED OUT! runs down at every fort (v0.45: it only ran down in the Florida Swamp's storm code, so a catapult's hit lasted for good)
    if (pad.type === 'tower' && pad.kind && !TURRETS[pad.kind].nest) updateTurret(pad, i, dt);
    else if (pad.type === 'trap' && pad.kind) updateTrap(pad, dt);
  });
}
function updateTurret(pad, i, dt) {
  const T = turretStats(pad.kind, pad.lv), px = pad.x, py = turretBase(pad) - TURRET_PIVOT;
  // Someone standing on the tower fires it (their own gun rests).
  if (pad.jamN > 0 || pad.stormT > 0) { pad.manned = null; if (pad.kind === 'flame') Sound.hold('tflame' + i, 'flame', false, px); return; }   // a Zombie Monkey is sitting on it: JAMMED (you fire your own gun up there, v0.25)
  const man = G.players.find(p => !p.dead && p.onPlat === pad.plat && Math.abs(p.x - pad.x) < 34 && !p.manning) || null;
  pad.manned = man;
  if (man) man.manning = pad;
  let want = null, target = null;
  const auto = pad.fixed ? POWERED : AUTO[pad.lv];   // null: it only fires with someone up there
  if (man) pad.battery = Math.min(1, (pad.battery || 0) + BATTERY.recharge * dt);   // standing on it recharges the battery
  if (!man && (!auto || !(pad.fixed || pad.battery > 0))) { if (pad.kind === 'flame') Sound.hold('tflame' + i, 'flame', false, px); return; }
  if (man && man.aimMode === 'mouse') {
    const mx = man.remote ? man.remote.mx : mouseWX(), my = man.remote ? man.remote.my : mouseWY();
    want = Math.atan2(my - py, mx - px);
  } else {
    let bd = Infinity;
    for (const z of G.zombies) {
      if (z.dead || (pad.kind === 'flame' && !burnK(z))) continue;   // (the Flame Turret doesn't bother with fireproof zombies, v0.17)
      const dx = z.x - px, dy = (z.y - z.h * 0.5) - py, d = Math.hypot(dx, dy);
      if (d > (man ? T.range : autoRange(pad, T, auto) * (G.storm > 0.5 ? STORM_SIGHT : 1)) || d < 30) continue;   // on its own: out past the outer wall (less in a sandstorm)
      if (man && dx * man.facing < -20 && G.zombies.length > 1) continue;   // a player at the gun aims the way they face
      if (d < bd && !T.lob && !clearShot(px, py, z)) continue;
      if (d < bd && G.level.cave && !caveSees(z)) continue;   // (Crystal Caverns: not one in the dark, v0.32)   // (not one hidden below the edge of Mountain Peak: it would only hit the snow, v0.29)
      if (playingDead(z)) continue;   // (a Zombie Possum playing dead, v0.35)
      if (d < bd) { bd = d; target = z; }
    }
    if (target) {
      const lob = T.lob ? lobAim({ x: px, y: py }, target, T) : null;
      want = lob !== null ? lob : Math.atan2((target.y - target.h * 0.5) - py, target.x - px);
    } else if (man) want = man.facing > 0 ? 0 : Math.PI;
  }
  if (want !== null) pad.aim = angLerp(pad.aim, want, Math.min(1, dt * (man ? 18 : 9)));
  if (man) { man.facing = Math.cos(pad.aim) >= 0 ? 1 : -1; man.aim = pad.aim; }
  const firing = man ? man.firing : !!target && G.state === 'playing';
  if (pad.kind === 'flame') Sound.hold('tflame' + i, 'flame', firing, px);
  if (!firing || pad.cd > 0) return;
  pad.cd = T.cd * (man ? 1 : auto.slow);
  if (!man && !pad.fixed) pad.battery = Math.max(0, pad.battery - pad.cd / BATTERY.secs[pad.lv]);   // firing on its own runs the battery down
  fireTurret(pad, man ? T : Object.assign({}, T, { dmg: T.dmg * auto.dmg, blast: T.blast && T.blast * auto.dmg }), px, py, !!man);   // weaker on its own
}
function fireTurret(pad, T, px, py, hand) {   // hand: a player is firing it (their shots open padlocks and set off crystals, v0.36)
  const a = pad.aim, L = MUZZLE[pad.kind] * (pad.lv >= 3 ? 1.15 : 1), mx = px + Math.cos(a) * L, my = py + Math.sin(a) * L;
  if (T.kind === 'laser' || T.kind === 'tesla') {   // the Railgun Turret and the Tesla Coil hit at once (v0.42: js/game.js fireLaser / fireTesla)
    const pens = G.pens, crys = G.crystals;
    if (!hand) { G.pens = null; G.crystals = null; }   // (on its own it doesn't open padlocks or light crystals, like the bullets: v0.36)
    try { (T.kind === 'laser' ? fireLaser : fireTesla)(null, mx, my, mx, my, a, T); } finally { G.pens = pens; G.crystals = crys; }
    pad.recoil = 1; flashAt(mx, my, T.rail ? 70 : 40); if (T.rail) G.shake = Math.max(G.shake, 6);
    Sound.play(T.sfx, px); return;
  }
  for (let k = 0; k < (T.salvo || 1); k++) {   // the Missile Launcher fires a salvo of rockets, fanned out a little
    const fan = T.salvo ? (k - (T.salvo - 1) / 2) * 0.05 : 0;
    const aa = a + fan + rand(-T.spread, T.spread), sp = T.speed * (T.kind === 'flame' ? rand(0.85, 1.1) : T.salvo ? rand(0.85, 1.1) : 1), life = T.life * (T.kind === 'flame' ? rand(0.8, 1.15) : 1);
    G.bullets.push({ x: mx, y: my, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, life, max: life, dist: 0, hide: 0, dmg: T.dmg, pierce: T.pierce, hit: new Set(), kind: T.kind, knock: T.knock, wp: T, owner: null, hand: !!hand });
  }
  pad.recoil = 1;
  if (T.kind === 'flame') return;
  sparks(mx, my, T.kind === 'ball' ? 10 : 3, a, 0.4, '#ffd27a', 300);
  if (T.kind === 'ball' || T.salvo) { smoke(mx, my, T.salvo ? 10 : 6, 12, '#8a8090'); flashAt(mx, my, 60); G.shake = Math.max(G.shake, 6); }
  else flashAt(mx, my, 30);   // a big muzzle flash, so you can see it firing (even at night)
  if (T.kind === 'bullet') addPart({ type: 'shell', x: px, y: py, vx: -Math.cos(a) * rand(60, 140), vy: rand(-260, -140), g: 1500, life: 1, size: 3, col: '#d9a83a', rot: rand(6), vr: rand(-20, 20), bounce: 0.35 });
  Sound.play(T.sfx, px);
}
function updateTrap(pad, dt) {
  const T = TRAPS[pad.kind], lv = clamp(pad.lv, 1, 2), w = T.w[lv - 1], x0 = pad.x - w / 2, x1 = pad.x + w / 2;
  const on = z => !z.dead && z.onGround && z.y > GROUND - 4 && z.x > x0 - z.w / 2 && z.x < x1 + z.w / 2;
  const cap = TRAP_WEAR[pad.kind] ? TRAP_WEAR[pad.kind][lv - 1] : 0;
  if (pad.wear === undefined) pad.wear = 1;
  const wear = work => { if (cap && work > 0) pad.wear = Math.max(0, pad.wear - work / cap); };   // TRAP_WEAR
  const hurt = (z, dmg, num, flash) => { const h0 = z.hp; hurtZombie(z, dmg, 0, 0, num, flash); wear(Math.max(0, h0 - Math.max(0, z.hp))); };
  const live = pad.wear > 0;   // worn out = full of bodies, no power, no more gulps (until the next wave or night)
  if (pad.kind === 'spike') {   // full of bodies: they still slow down climbing over them, but don't get hurt
    pad.tick -= dt;
    const hit = live && pad.tick <= 0;
    if (hit) pad.tick = 0.25;
    for (const z of G.zombies) if (on(z)) { z.spiked = 0.15; if (hit) { hurt(z, T.dps[lv - 1] * 0.25, true, true); if (Math.random() < 0.3) goo(z.x, GROUND - 6, 2, 0); } }
  } else if (pad.kind === 'slime') {   // slime only slows them: it never wears out
    for (const z of G.zombies) if (on(z)) z.sticky = Math.max(z.sticky || 0, 0.3);
  } else if (pad.kind === 'fence') {   // ZAP! every zombie touching it, now and then, and they freeze for a moment
    if (!live) return;
    pad.tick -= dt;
    if (pad.tick > 0) return;
    pad.tick = T.every;
    for (const z of G.zombies) {
      if (!on(z)) continue;
      hurt(z, T.dmg[lv - 1], true, true);
      z.shocked = Math.max(z.shocked || 0, T.stun[lv - 1] * (z.T.boss ? 0.4 : 1));
      zapArc(clamp(z.x, x0, x1), GROUND - 40 - lv * 6, z.x + rand(-6, 6), z.y - z.h * rand(0.3, 0.7));
      if (Math.random() < 0.4) Sound.play('zap', z.x);
    }
  } else if (pad.kind === 'quick') {   // sinking (drawn with sinkOf), stuck, and now and then... GULP! (pad.cd = time to the next gulp)
    pad.tick -= dt; pad.cd = Math.max(pad.cd, -1);   // worn out: it still holds them (slows), but no more hurting or gulping
    const hit = live && pad.tick <= 0;
    if (hit) pad.tick = 0.25;
    for (const z of G.zombies) {
      if (!on(z)) continue;
      z.sand = Math.max(z.sand || 0, 0.3);   // (not z.sticky: that's slime, with pink goo on their feet)
      if (hit) hurt(z, T.dps[lv - 1] * 0.25, true, false);
      if (!live || z.dead || z.T.boss || z.mass > 0.7 || pad.cd > 0 || sinkOf(z) < 6) continue;
      pad.cd = T.gulp[lv - 1];
      z.hp = 0; killZombie(z, 0); z.gulp = true; z.vy = 0; z.kbx = 0;
      wear(40);   // a gulp wears it like 40 damage
      dust(z.x, GROUND, 16); ring(z.x, GROUND - 6, 46, '#e8c080', 0.4);
      for (let k = 0; k < 10; k++) addPart({ type: 'shell', x: z.x + rand(-16, 16), y: GROUND - 4, vx: rand(-90, 90), vy: rand(-320, -140), g: 1400, life: 0.7, size: rand(2, 4), col: '#d9a35f', rot: 0, vr: 3, bounce: 0.2 });
      addText(z.x, GROUND - 70, 'GULP!', '#ffd23f', 16);
      Sound.play('thud', z.x);
    }
  } else if (pad.kind === 'bbq') {   // v0.38 Texas: smoking on and off (the eating is in js/ranch.js: smokerFor, bbqStart)
    bbqTrap(pad, dt, live);
  } else if (pad.kind === 'rocks') {   // v0.16: a boulder down the slope now and then, while zombies are coming up it
    pad.tick -= dt;
    if (!live || pad.tick > 0 || !G.zombies.some(z => !z.dead && !z.T.fly && z.x > pad.x + 40 && z.x < pad.x + 1300)) return;
    pad.tick = T.every[lv - 1]; wear(1);
    rollBoulder(pad.x + 24, T.r[lv - 1], T.dmg[lv - 1]);
  } else if (pad.kind === 'mines') {
    for (let k = 0; k < 3; k++) {   // three mines, 50 apart (the picture in js/fortart.js)
      const mx = pad.x + (k - 1) * 50;
      // a used mine re-arms (level 2) only while there's wear left: about 4 times a night, plus the wave top-ups
      if (!pad.mines[k]) { if (T.rearm[lv - 1] && pad.wear > 0.01 && (pad.mineT[k] += dt) > T.rearm[lv - 1]) { pad.mines[k] = true; pad.mineT[k] = 0; } continue; }
      if (pad.mineT[k] > 0) { if ((pad.mineT[k] -= dt) <= 0) { pad.mines[k] = false; pad.mineT[k] = 0; wear(1); explode(mx, GROUND - 6, { radius: T.radius, blast: T.dmg[lv - 1], knock: 520 }); } continue; }
      if (G.zombies.some(z => on(z) && Math.abs(z.x - mx) < z.w / 2 + 6)) { pad.mineT[k] = 0.12; Sound.play('beep', mx); }
    }
  }
}

// ---- Drawing the fort ----------------------------------------------------------------------------
// Behind the zombies and players: the keep, the generator, the towers, the traps and the walls.
function drawFortBack(c) {
  const F = G.fort;
  if (!F) return;
  const n = G.night || 0;
  drawKeep(c, F.gen.x, n);
  if (G.level.mech && typeof drawMechBay === 'function') drawMechBay(c, G.level.mech.bay, n, G.t);   // Washington DC: the mech's bay (js/fortart.js)
  if (G.mech) drawParkedMech(c);   // ...and the Guardian Mech waiting in it (js/mech.js)
  if (G.level.moat && typeof drawLavaMoat === 'function') drawLavaMoat(c, G.level.moat[0], G.level.moat[1], G.t, eruptSurge(), 'back');   // the Volcano (js/fortart.js)
  if (G.level.oil && G.oil && typeof drawOilSlick === 'function') drawOilSlick(c, G.level.oil[0], G.level.oil[1], G.oil.burnT > 0 ? 0 : G.oil.thick, G.t);   // the Oil Rig's slick (v0.19)
  if (G.level.subway) drawSubwayBack(c);   // New York: the subway tracks, the tunnel and the signal lever (js/subway.js)
  if (G.signs) drawNeonSigns(c, false);   // Las Vegas: the neon signs still standing (js/neon.js)
  if (G.level.silo) drawSiloBack(c);   // the Mountain Bunker: the silo hatch, the vents and the launch console (v0.31, js/silo.js)
  if (G.crystals) drawCaveCrystals(c);   // Crystal Caverns: the giant crystals out on the field (v0.32, js/caverns.js)
  if (G.pens) drawPensBack(c);   // the Roadside Zoo's animal pens (v0.33, js/pens.js)
  if (G.bridge) drawBridgeBack(c);   // Appalachian Hollow: the winch and the rope bridge over the ravine (v0.35, js/bridge.js)
  if (G.ranch) drawRanchBack(c);   // Texas: the prairie grass behind the zombies, the tornado siren (v0.38, js/ranch.js)
  if (G.level.flood) {   // the Dam: the floodgate lever, the water and the spillway (js/fortart.js)
    const FL = G.level.flood, fd = G.flood, on = floodOn();
    if (typeof drawFloodLever === 'function') drawFloodLever(c, FL.lever, !!(fd && fd.ready), fd ? fd.hold / FLOOD.hold : 0, on, G.t);
    if (on && typeof drawFlood === 'function') drawFlood(c, FL.at, G.level.worldW, floodFront(fd.t), floodLevel(), G.t, 'back');
    if (typeof drawSpillway === 'function') drawSpillway(c, FL.at, floodFlow(), G.t);
  }
  if (G.level.avalanche && typeof drawCornice === 'function') drawCornice(c, G.level.slope[0], G.aval ? 0 : clamp(G.snow || 0, 0, 1), G.t);   // the snow at the edge (js/fortart.js)
  if (F.plant) { drawSearchlights(c, F.plant[0], searchEnd(F), G.t, n, 'lamps'); drawPowerPlant(c, F.plant[0], F.plant[1], clamp(F.gen.hp / F.gen.maxHp, 0, 1), G.t, n, F.gen.hurt); }   // the Super Fortress (js/fortart.js)
  else { drawGenerator(c, F.gen.x, clamp(F.gen.hp / F.gen.maxHp, 0, 1), G.t, n, F.gen.hurt); drawGenUpgrades(c, F.gen.x, genLv(), G.t, n); }   // (v0.24: its upgrades)
  for (const [x, h, kind] of F.flags) if (x > G.camX - 120 && x < G.camX + VW + 120) drawFortFlag(c, x, GROUND, h, G.t, kind);
  for (const [bx, bw, bh] of F.bunkers) if (bx + bw > G.camX - 100 && bx - bw < G.camX + VW + 100) drawBunker(c, bx, bw, bh, G.t);
  for (const p of F.pads) {
    if (p.x < G.camX - 200 || p.x > G.camX + VW + 200) continue;
    if (p.type === 'tower' && p.mount === undefined) drawTower(c, p.x, GROUND - TOWER_H, TOWER_W);
    else if (p.type === 'trap' && p.kind === 'rocks') { if (typeof drawBoulderPile === 'function') drawBoulderPile(c, p.x, p.lv, trapWear(p), G.t); }   // (js/fortart.js)
    else if (p.type === 'trap' && p.kind === 'rod') { if (typeof drawLightningRod === 'function') drawLightningRod(c, p.x, p.lv, p.rodGlow || 0, G.t); }   // the Florida Swamp (v0.34)
    else if (p.type === 'trap' && p.kind === 'bbq') { if (typeof drawBBQSmoker === 'function') drawBBQSmoker(c, p.x, p.smoke || 0, G.state === 'playing' ? trapWear(p) : 1, p.lv, G.t, G.night || 0); }   // Texas (v0.38)
    else if (p.type === 'trap' && p.kind) {
      const worn = p.kind === 'fence' && trapWorn(p);   // a fence with no power: faded, until the next wave
      if (worn) { c.save(); c.globalAlpha = 0.35; }
      drawTrap(c, p.x, p.kind, p.lv, p.mines, G.t);
      if (worn) c.restore();
      if (p.kind === 'spike' && typeof drawSpikeBodies === 'function') drawSpikeBodies(c, p.x, p.lv, 1 - trapWear(p));   // js/fortart.js
    }
    else if (p.type === 'barrel') { if (!p.kind || G.state === 'day') drawBarrelPad(c, p.x); }
  }
  for (const p of F.pads) {
    if (p.type !== 'wall' || p.x < G.camX - 200 || p.x > G.camX + VW + 200) continue;
    if (!p.kind) drawWallPad(c, p.x, 40);
    else if (p.kind === 'titan') drawTitanWall(c, p.x, p.broken ? 0 : clamp(p.hp / p.maxHp, 0, 1), G.t, p.flash > 0);   // (js/fortart.js)
    else if (p.broken) drawRubble(c, p.x, p.kind, WALLS[p.kind].w);
    else { const T = WALLS[p.kind]; drawWall(c, p.x, p.kind, T.w, T.h, clamp(p.hp / p.maxHp, 0, 1), p.side, G.t, p.flash / 0.12); }
  }
}
// In front of the players: the fixed weapons, the walls' health bars, the diggers' dirt, and the build signs.
function drawFortFront(c) {
  const F = G.fort;
  if (!F) return;
  for (const z of G.diggers) if (!(z.T && z.T.vent)) drawDirtMound(c, z.x, G.t + z.phase);   // (Vent Crawlers are in the air ducts: their vent rattles instead, js/silo.js)
  if (G.level.moat && typeof drawLavaMoat === 'function') drawLavaMoat(c, G.level.moat[0], G.level.moat[1], G.t, eruptSurge(), 'front');   // over the legs of zombies wading through it (v0.17)
  if (G.level.sea) {   // the Oil Rig (v0.19): the water over the swimmers, the sea on fire, the Kraken's tentacle (js/fortart.js, js/creatures.js)
    if (typeof drawSeaFront === 'function') drawSeaFront(c, G.level.sea, G.level.worldW, G.t);
    if (G.oil && G.oil.burnT > 0 && typeof drawSeaFire === 'function') drawSeaFire(c, G.level.oil[0], G.level.oil[1], clamp(G.oil.burnT / Math.max(1, Math.min(3, G.oil.burnMax)), 0, 1), G.t);
    const kz = G.krak && G.zombies.find(z => z.T.body === 'kraken' && !z.dead);
    if (kz && typeof drawKrakenTentacle === 'function') drawKrakenTentacle(c, kz.x + kz.facing * KRAKEN_ARM_X * kz.h / 160, groundAt(kz.x), G.krak.x, GROUND, clamp(G.krak.t / KRAKEN.total, 0, 1), G.t);
  }
  if (floodOn() && typeof drawFlood === 'function') drawFlood(c, G.level.flood.at, G.level.worldW, floodFront(G.flood.t), floodLevel(), G.t, 'front');   // the Dam's wave and water (v0.18)
  if (G.genShield > 0 && !F.plant) drawGenShield(c, F.gen.x, G.genShield, G.t);   // the generator's SHIELD BUBBLE (v0.24)
  drawSoldiers(c);   // hired soldiers on the walls (v0.26, js/soldiers.js)
  for (const p of F.pads) if (p.type === 'tower' && p.stormT > 0 && !(p.jamN > 0) && p.x > G.camX - 80 && p.x < G.camX + VW + 80) text(c, 'KNOCKED OUT!', p.x, turretBase(p) - 62 + Math.sin(G.t * 8) * 2, { size: 10, color: Math.sin(G.t * 12) > 0 ? '#bfe8ff' : '#ffd23f', stroke: 'rgba(0,0,0,.75)', lw: 3 });   // struck by lightning (v0.36: guests saw JAMMED!, the host nothing)
  for (const p of F.pads) if (p.type === 'tower' && p.jamN > 0 && p.x > G.camX - 80 && p.x < G.camX + VW + 80) text(c, 'JAMMED!', p.x, turretBase(p) - 62 + Math.sin(G.t * 8) * 2, { size: 10, color: Math.sin(G.t * 10) > 0 ? '#ff7a59' : '#ffd23f', stroke: 'rgba(0,0,0,.75)', lw: 3 });   // a Zombie Monkey on the gun (v0.25)
  if (G.level.subway) drawSubwayFront(c);   // New York's express train, in front of the zombies it hits (v0.21, js/subway.js)
  if (G.signs) drawNeonSigns(c, true);   // Las Vegas: a sign falling onto the horde, or lying there (v0.22, js/neon.js)
  if (G.level.silo) drawSiloFront(c);   // the Mountain Bunker's missile and its target (v0.31, js/silo.js)
  if (G.pens) drawPensFront(c);   // the Roadside Zoo: Rosie and Bertha trampling the horde (v0.33, js/pens.js)
  if (G.bridge) drawBridgeFront(c);   // Appalachian Hollow: the bridge's near handrail, in front of the zombies on it (v0.35)
  if (G.ranch) drawRanchFront(c);   // Texas: the grass and flames in front of their feet, twisters, lassos (v0.38, js/ranch.js)
  if (G.hurri) drawStormFront(c);   // the Florida Swamp: rain, lightning (v0.34, js/storm.js)
  if (typeof drawWallFire === 'function') for (const p of F.pads) if (p.fire > 0 && wallStanding(p) && p.x > G.camX - 100 && p.x < G.camX + VW + 100) drawWallFire(c, p.x, WALLS[p.kind].w, WALLS[p.kind].h, G.t);   // burning wooden walls
  F.pads.forEach((p, i) => {
    if (p.x < G.camX - 200 || p.x > G.camX + VW + 200) return;
    if (p.type === 'trap' && p.kind === 'quick' && typeof drawQuicksandFront === 'function') drawQuicksandFront(c, p.x, TRAPS.quick.w[clamp(p.lv, 1, 2) - 1], G.t);   // over the sunk zombies' legs (js/fortart.js)
    if (wallStanding(p) && p.hp < p.maxHp && G.state !== 'day') {
      const T = WALLS[p.kind], k = clamp(p.hp / p.maxHp, 0, 1), bw = 54, bx = p.x - bw / 2, by = GROUND - T.h - 16;
      fillRR(c, bx - 1, by - 1, bw + 2, 7, 3, 'rgba(0,0,0,.6)');
      fillRR(c, bx, by, bw * k, 5, 2.5, k > 0.5 ? '#7CFC4A' : k > 0.25 ? '#f2c94c' : '#ff5a5a');
    }
  });
  if (G.state === 'day') {
    const me = myBuilders(), coins = me.length ? Math.max(...me.map(m => m.coins)) : 0;
    F.pads.forEach((p, i) => {
      if (p.fixed) return;   // (nothing to build there)
      const [sx, sy] = signPos(p), all = buildOptions(p).filter(o => o.act !== 'sell'), opts = all.filter(o => o.act !== 'hire'), hire = all.find(o => o.act === 'hire');   // (a soldier isn't an upgrade: v0.26)
      if (sx < G.camX - 60 || sx > G.camX + VW + 60) return;
      const price = opts.length ? Math.min(...opts.map(o => o.price)) : hire ? hire.price : 0;
      drawBuildSign(c, sx, sy, !opts.length ? (hire ? 'SOLDIER' : 'MAX') : p.kind ? (p.type === 'barrel' ? 'SWAP' : 'UPGRADE') : SIGN_WORD[p.type], price, (opts.length > 0 || !!hire) && coins >= price, i === buildPad || i === G.hoverPad, G.t + i);
    });
  } else if (G.state === 'playing') {   // repairs at night (v0.23)
    const me = myBuilders(), coins = me.length ? Math.max(...me.map(m => m.coins)) : 0;
    F.pads.forEach((p, i) => {
      const o = repairSign(p);
      if (!o || p.x < G.camX - 60 || p.x > G.camX + VW + 60) return;
      const [sx, sy] = signPos(p);
      drawBuildSign(c, sx, sy - (p.broken ? 0 : 14), p.broken ? 'REBUILD' : 'REPAIR', o.price, coins >= o.price, i === buildPad || i === G.hoverPad, G.t + i);
    });
    for (const p of F.pads) if (p.fixT > 0 && p.x > G.camX - 60 && p.x < G.camX + VW + 60) {   // being repaired: a bar and a hammer
      const T = WALLS[p.kind], k = 1 - p.fixT / REPAIR.time, bw = 54, bx = p.x - bw / 2, by = GROUND - T.h - 30;
      fillRR(c, bx - 1, by - 1, bw + 2, 7, 3, 'rgba(0,0,0,.6)'); fillRR(c, bx, by, bw * k, 5, 2.5, '#5ab8ff');
      text(c, 'REPAIRING', p.x, by - 9, { size: 8, color: '#bfe8ff', stroke: 'rgba(0,0,0,.7)', lw: 2.5 });
    }
  }
}
// What an empty spot's sign says (v0.5: "GUN" tells you what goes there better than "BUILD").
const SIGN_WORD = { wall: 'WALL', tower: 'GUN', trap: 'TRAP', barrel: 'BARREL' };
// At night: a REPAIR sign over a wall that's hurt badly enough (or broken) and can still be repaired tonight (v0.23).
const repairSign = p => { const o = repairOption(p); return o && (p.broken || p.hp / p.maxHp < REPAIR.sign) ? o : null; };
// After the dark of night: the fixed weapons (lit, so you can always see them firing), and the hint under the towers.
// What each tower gun does, on the tower itself (v0.10): level 1 only fires with you up there.
const TOWER_TAG = [null, ['YOU FIRE IT', '#FFD23F'], ['AUTO-FIRE', '#7CFC4A'], ['AUTO + POWER', '#ff9a4a']];
const NEST_TAG = [null, ['YOUR GUN', '#9fe8ff'], ['YOUR GUN +', '#9fe8ff'], ['YOUR GUN ++', '#9fe8ff']];
function drawFortHints(c) {
  const F = G.fort;
  if (!F) return;
  for (const p of F.pads) if (p.type === 'tower' && p.kind && p.x > G.camX - 200 && p.x < G.camX + VW + 200) drawTurret(c, p.x, turretBase(p), p.kind, p.lv, p.aim, p.recoil, !!p.manned, G.t);
  if (F.pads.some(p => p.jamN > 0)) for (const z of G.zombies) if (!z.dead && z.pose === 5 && (z.T.towerJam || z.T.droneJam)) drawZombie(c, z);   // a Zombie Monkey sitting on a gun goes over it, so you see it yank the wires (v0.26)
  if (G.pens) drawPensLight(c);   // the Roadside Zoo: the padlocks shine in the dark (v0.33, js/pens.js)
  if (G.hurri) drawStormBolt(c);   // the Florida Swamp: lightning, bright in the dark (v0.34, js/storm.js)
  if (G.bridge) drawBridgeHint(c);   // Appalachian Hollow: DROP IT! when there's a crowd on the bridge (v0.35, js/bridge.js)
  if (G.ranch) drawRanchHints(c);   // Texas: DOWN: SIREN! when a twister is out (v0.38)
  for (const p of F.pads) {
    if (p.type !== 'tower' || !p.kind || p.fixed || p.x < G.camX - 100 || p.x > G.camX + VW + 100) continue;
    const nest = TURRETS[p.kind].nest, [tag, col] = (nest ? NEST_TAG : TOWER_TAG)[clamp(p.lv, 1, 3)], night = G.state === 'playing';
    if (night && !nest && p.lv >= 2) {   // at night: the AUTO-FIRE battery
      const b = clamp(p.battery === undefined ? 1 : p.battery, 0, 1);
      fillRR(c, p.x - 31, GROUND - TOWER_H + 12, 62, 9, 4, 'rgba(10,6,24,.8)');
      if (b > 0) fillRR(c, p.x - 29, GROUND - TOWER_H + 14, 58 * b, 5, 2.5, b > 0.4 ? '#7CFC4A' : b > 0.15 ? '#f2c94c' : '#ff5a5a');
      if (b <= 0 && !p.manned) text(c, 'OUT OF POWER: JUMP UP!', p.x, GROUND - TOWER_H + 32 + Math.sin(G.t * 6) * 2, { size: 9, color: '#ff7a5a', stroke: 'rgba(0,0,0,.8)', lw: 3 });
      continue;
    }
    if (night && nest) continue;
    fillRR(c, p.x - 40, GROUND - TOWER_H + 10, 80, 15, 6, 'rgba(10,6,24,.75)');
    text(c, tag, p.x, GROUND - TOWER_H + 18, { size: 9, color: col });
  }
  // The castle (v0.13): standing on Tower 1 (the one next to it) in the day, show the way up.
  const t1 = F.pads.find(p => p.type === 'tower');   // pads are sorted by x: the first tower is the one next to the castle
  if (t1 && G.state !== 'playing' && (Net.isGuest ? G.players.filter(q => q.id === Net.id) : G.players.filter(q => !q.remote)).some(q => !q.dead && q.onPlat === t1.plat))
    text(c, '◀ JUMP ONTO THE CASTLE: HIGH GROUND!', F.gen.x + 120, GROUND - 214 - 34 + Math.sin(G.t * 5) * 3, { size: 11, color: '#FFD23F', stroke: 'rgba(0,0,0,.75)', lw: 3 });
  if (G.state !== 'playing') return;
  // At night: how much each trap has left before it wears out (TRAP_WEAR), in the dirt under it.
  for (const p of F.pads) {
    if (p.type !== 'trap' || !TRAP_WEAR[p.kind] || (p.kind === 'mines' && p.lv < 2) || p.x < G.camX - 100 || p.x > G.camX + VW + 100) continue;
    const b = trapWear(p), y = GROUND + 12;
    fillRR(c, p.x - 31, y, 62, 9, 4, 'rgba(10,6,24,.8)');
    if (b > 0) fillRR(c, p.x - 29, y + 2, 58 * b, 5, 2.5, b > 0.4 ? '#7CFC4A' : b > 0.15 ? '#f2c94c' : '#ff5a5a');
    else text(c, WORN_WORD[p.kind], p.x, y + 22, { size: 9, color: '#ff7a5a', stroke: 'rgba(0,0,0,.8)', lw: 3 });
  }
  // Standing under a tower with a gun on it at night: tell them how to fire it.
  const meP = Net.isGuest ? G.players.find(q => q.id === Net.id) : null;
  for (const p of F.pads) {
    if (p.type !== 'tower' || !p.kind || p.manned || p.fixed) continue;
    const near = (meP ? [meP] : G.players.filter(q => !q.remote)).some(q => !q.dead && q.onGround && q.y > GROUND - 8 && Math.abs(q.x - p.x) < 70);
    if (near) text(c, TURRETS[p.kind].nest ? '▲ JUMP UP: YOUR GUN HITS HARDER!' : '▲ JUMP UP TO FIRE IT!', p.x, GROUND - TOWER_H - 92 + Math.sin(G.t * 5) * 3, { size: 11, color: '#FFD23F', stroke: 'rgba(0,0,0,.75)', lw: 3 });
  }
}
const searchEnd = F => { const w = F.pads.find(p => p.kind === 'titan'); return w ? w.x - 60 : F.plant[1] + 600; };   // the searchlights stand from the plant to the Titan Wall
// Lights that shine through the night: the generator's lamps.
function drawFortLights(c) {
  const F = G.fort, n = G.night || 0;
  if (!F || n < 0.05 || F.gen.hp <= 0) return;
  const flick = F.gen.hp < F.gen.maxHp * 0.25 && Math.sin(G.t * 37) > 0.6 ? 0.3 : 1;
  c.save(); c.globalCompositeOperation = 'lighter';
  glow(c, F.gen.x, GROUND - 40, 220, '255,230,170', 0.16 * n * flick);
  for (const s of [-1, 1]) glow(c, F.gen.x + s * 26, GROUND - 160, 60, '255,245,210', 0.35 * n * flick);
  c.restore();
  if (F.plant && n > 0.05) drawSearchlights(c, F.plant[0], searchEnd(F), G.t, n, 'beams');   // the Super Fortress's searchlights (their lamps: drawFortBack)
}
// The dark of night (screen space), drawn over the world but under the explosions, bullets and lights.
function drawNight(c) {
  const n = G.night || 0, k = (G.level && G.level.dark) || 0.5;
  if (n <= 0.01) return;
  c.save(); c.setTransform(RES, 0, 0, RES, 0, 0);
  c.fillStyle = `rgba(6,10,34,${n * k})`; c.fillRect(0, 0, W, H);
  c.restore();
}

// ---- Wi-Fi: the fort in the snapshot ----------------------------------------------------------------
// Which seats paid for a spot (bit = player id, 16 = someone who isn't here now): a guest may take it down only if it's just them.
function paidMask(p) {
  let m = 0;
  for (const k of Object.keys(p.paid)) {
    const id = k === 'l0' ? 0 : [1, 2, 3].find(i => NetGame.slots[i] && NetGame.slots[i].key === k);
    m |= id === undefined ? 16 : 1 << id;
  }
  return m;
}
function fortSnap() {
  const F = G.fort;
  if (!F) return null;
  const r2 = v => Math.round(v * 100) / 100;
  return {
    p: F.pads.map(p => [FORT_KINDS.indexOf(p.kind), p.lv, r2(p.maxHp ? clamp(p.hp / p.maxHp, 0, 1) : 1), (p.broken ? 1 : 0) | (p.manned ? 2 : 0) | (p.fire > 0 ? 4 : 0) | (p.jamN > 0 ? 8 : 0) | (p.stormT > 0 ? 16 : 0), r2(p.aim), r2(p.recoil), r2(p.flash),
      p.mines.reduce((m, on, k) => m | (on ? 1 << k : 0), 0), Object.values(p.paid).reduce((a, b) => a + b, 0), paidMask(p), r2(p.battery === undefined ? 1 : p.battery), r2(trapWear(p)), p.fixes || 0, r2(Math.max(0, p.fixT || 0)), troopSnap(p)]),   // (14: soldiers, v0.26)   // (12, 13: night repairs used, and how long the one going on still takes, v0.23)
    g: [r2(clamp(F.gen.hp / F.gen.maxHp, 0, 1)), r2(F.gen.hurt)], d: G.diggers.filter(z => !z.T.vent).map(z => Math.round(z.x)), n: r2(G.night || 0), st: r2(G.storm || 0),
    er: G.erupt ? r2(G.erupt.t) : -1,   // the Volcano erupting (v0.17)
    fl: floodSnap(),   // the Dam's floodgates (v0.18)
    me: mechSnap(),    // Washington DC's Guardian Mech (v0.20, js/mech.js)
    gs: r2(G.genShield || 0),   // the generator's shield bubble (v0.24)
    tr: trainSnap(),   // New York's subway train (v0.21, js/subway.js)
    sg: signSnap(),    // Las Vegas's neon signs (v0.22, js/neon.js)
    hu: stormSnap(),   // the Florida Swamp's lightning (v0.34, js/storm.js)
    bz: bridgeSnap(),   // Appalachian Hollow's rope bridge (v0.35, js/bridge.js)
    tx: ranchSnap(),   // Texas: the grass and its fire, twisters, the siren, the smokers, lassos, lightning (v0.38, js/ranch.js)
    pn: penSnap(),    // the Roadside Zoo's pens (v0.33, js/pens.js)
    ca: caveSnap(),   // Crystal Caverns' crystals, spores and lights (v0.32, js/caverns.js)
    si: siloSnap(), vc: G.level && G.level.vents ? G.diggers.filter(z => z.T.vent).map(z => Math.round(z.x)) : 0,   // the Mountain Bunker's missile and the Vent Crawlers in the ducts (v0.31, js/silo.js)
    oi: oilSnap(), kr: G.krak ? [Math.round(G.krak.x), Math.round(G.krak.t * 100) / 100] : 0,   // the Oil Rig's slick and the Kraken's tentacle (v0.19)
    bo: G.boulders.map(b => [Math.round(b.x), Math.round(b.y), b.r, r2(b.rot)]), av: G.level && G.level.avalanche ? [r2(clamp(G.snow || 0, 0, 1)), G.aval ? r2(G.aval.t) : -1] : 0,   // Mountain Peak (v0.16)
  };
}
function applyFortSnap(s) {
  if (!G.level || !G.level.fort || !s || typeof s !== 'object' || !Array.isArray(s.p)) { G.fort = null; return; }
  if (!G.fort || G.fort.level !== G.level) { G.fort = buildFort(G.level); G.fort.level = G.level; }
  const F = G.fort;
  F.pads.forEach((p, i) => {
    const a = Array.isArray(s.p[i]) ? s.p[i] : [];
    const kind = FORT_KINDS[a[0]];
    p.kind = typeof kind === 'string' && (kind === '' || KIND_OK[p.type](kind)) ? kind : '';
    p.lv = p.kind ? clamp(Math.floor(+a[1]) || 1, 1, p.type === 'gen' ? 4 : p.type === 'tower' ? 3 : p.type === 'trap' ? 2 : 1) : 0; p.maxHp = 1; p.hp = clamp(+a[2] || 0, 0, 1);   // (4: the generator's levels, v0.24)
    p.broken = !!(a[3] & 1); p.manned = a[3] & 2 ? true : null; p.fire = a[3] & 4 ? 1 : 0; p.jamN = a[3] & 8 ? 1 : 0; p.stormT = a[3] & 16 ? 1 : 0;   // (4: a wall on fire, v0.17; 8: jammed by a Zombie Monkey, v0.25)
    p.aim = clamp(+a[4] || 0, -3.2, 3.2); p.recoil = clamp(+a[5] || 0, 0, 1); p.flash = clamp(+a[6] || 0, 0, 0.2);   // the guns' aim, kick and muzzle flash (a comment swallowed this line from v0.17 to v0.25)
    p.mines = [0, 1, 2].map(k => !!(a[7] & (1 << k)));
    const total = Math.floor(+a[8]) || 0;
    p.paid = total > 0 ? { x: Math.min(total, 1e6) } : {};   // a guest only needs the total (for "take it down")...
    p.sellMask = Math.floor(+a[9]) || 0;                     // ...and who paid (canTakeDown)
    p.battery = clamp(Number.isFinite(+a[10]) ? +a[10] : 1, 0, 1);   // the AUTO-FIRE battery
    p.wear = clamp(Number.isFinite(+a[11]) ? +a[11] : 1, 0, 1);         // how worn the trap is (TRAP_WEAR)
    p.fixes = clamp(Math.floor(+a[12]) || 0, 0, REPAIR.per); p.fixT = clamp(+a[13] || 0, 0, REPAIR.time);   // night repairs (v0.23)
    applyTroopSnap(p, a[14]);   // soldiers (v0.26)
  });
  if (Array.isArray(s.g)) { F.gen.maxHp = 1; F.gen.hp = clamp(+s.g[0] || 0, 0, 1); F.gen.hurt = clamp(+s.g[1] || 0, 0, 1); }
  // Mountain Peak (v0.16): the boulders rolling down, and the snow and the avalanche (numbers only, every one checked)
  G.boulders = (Array.isArray(s.bo) ? s.bo.slice(0, ROLL.cap) : []).filter(b => Array.isArray(b) && b.length >= 4 && b.slice(0, 4).every(v => Number.isFinite(+v)))
    .map(b => ({ x: clamp(+b[0], -100, G.level.worldW + 100), y: clamp(+b[1], 0, GROUND + 600), r: clamp(+b[2], 4, 40), rot: +b[3] % 1000 }));
  applyFloodSnap(s.fl);   // the Dam (v0.18)
  applyOilSnap(s.oi);     // the Oil Rig (v0.19)
  applyMechSnap(s.me);    // Washington DC (v0.20)
  G.genShield = clamp(+s.gs || 0, 0, GEN.shield);   // the generator's shield bubble (v0.24)
  applyTrainSnap(s.tr);   // New York (v0.21)
  applySignSnap(s.sg);    // Las Vegas (v0.22)
  applySiloSnap(s.si);    // the Mountain Bunker (v0.31)
  applyCaveSnap(s.ca);    // Crystal Caverns (v0.32)
  applyPenSnap(s.pn);     // the Roadside Zoo (v0.33)
  applyStormSnap(s.hu);   // the Florida Swamp (v0.34)
  applyBridgeSnap(s.bz);   // Appalachian Hollow (v0.35)
  applyRanchSnap(s.tx);   // Texas (v0.38)
  G.ventX = Array.isArray(s.vc) ? s.vc.slice(0, 60).filter(Number.isFinite).map(x => clamp(x, -500, 9000)) : null;
  G.krak = Array.isArray(s.kr) && Number.isFinite(+s.kr[0]) && Number.isFinite(+s.kr[1]) ? { x: clamp(+s.kr[0], 0, G.level.worldW), t: clamp(+s.kr[1], 0, 5) } : null;
  G.erupt = G.level.volcano && Number.isFinite(+s.er) && +s.er >= 0 ? { t: clamp(+s.er, 0, eruptLen), next: 0, bombs: [] } : null;   // the Volcano (v0.17)
  const av = Array.isArray(s.av) && G.level.avalanche && G.level.slope ? s.av : null;
  G.snow = av ? clamp(+av[0] || 0, 0, 1) : 0;
  G.aval = av && Number.isFinite(+av[1]) && +av[1] >= 0 ? { id: 0, t: clamp(+av[1], 0, 30) } : null;
  G.diggers = (Array.isArray(s.d) ? s.d.slice(0, 60) : []).filter(Number.isFinite).map((x, i) => ({ x, phase: i * 1.7 }));
  G.night = clamp(+s.n || 0, 0, 1);
  G.storm = clamp(+s.st || 0, 0, 1);   // a sandstorm
  G.platforms = fortPlatforms();
}
