'use strict';
// Zombie types, how they chase you, what they drop, and how they look.
//   hp = health   speed = [slowest, fastest] walking speed   dmg = damage per bite
//   coins = [fewest, most] coins dropped   jump = how high they can jump to reach you on platforms
//   mass = how hard they are to knock back   atk = seconds between bites

const ZTYPES = {
  walker: { name: 'Walker', w: 30, h: 62, hp: 32, speed: [46, 70], dmg: 10, coins: [1, 2], jump: 500, mass: 1, atk: 0.9, eye: '#ffe14a', heart: 0.04,
    skins: ['#8fb573', '#7fa865', '#9cbf7a', '#86ad6e'], shirts: ['#5d6b8a', '#7a5a5a', '#6b6b4a', '#4a6b6b', '#8a7a5a', '#6a4a6a'] },
  runner: { name: 'Runner', w: 26, h: 58, hp: 20, speed: [145, 180], dmg: 7, coins: [2, 3], jump: 560, mass: 0.8, atk: 0.6, eye: '#ff4b3b', heart: 0.04,
    skins: ['#b5c97a', '#a8c46b'], shirts: ['#8a3a3a', '#3a3a3a', '#5a3a6a', '#2f4f6f'] },
  leaper: { name: 'Leaper', w: 28, h: 56, hp: 38, speed: [78, 95], dmg: 12, coins: [3, 4], jump: 820, mass: 0.9, atk: 0.8, eye: '#6ffcff', heart: 0.05,
    skins: ['#78b0a6', '#6fa39a'], shirts: ['#3a4a5a', '#2f3b2f', '#4a3a2a'] },
  brute: { name: 'Brute', w: 48, h: 84, hp: 190, speed: [32, 40], dmg: 24, coins: [7, 10], jump: 440, mass: 3, atk: 1.2, eye: '#ff9a2e', heart: 0.3,
    skins: ['#5f8f4e', '#6a9a55'], shirts: ['#4a3a2a', '#3a3a4a'] },
  boss: { name: 'Boss', boss: true, w: 80, h: 132, hp: 1100, speed: [40, 44], dmg: 30, coins: [45, 55], jump: 600, mass: 10, atk: 1.25, eye: '#ff2e2e', heart: 1,
    skins: ['#4f7f3e'], shirts: ['#2a1f1f'] },
  tiny: { name: 'Tiny', w: 22, h: 40, hp: 14, speed: [150, 195], dmg: 6, coins: [1, 2], jump: 540, mass: 0.5, atk: 0.5, eye: '#ffef6a', heart: 0.02,
    skins: ['#a8d48a', '#b8dc8f'], shirts: ['#e85a8a', '#5ab0ff', '#ffd23f', '#7CFC4A'] },
  giant: { name: 'Giant', w: 66, h: 112, hp: 480, speed: [26, 32], dmg: 32, coins: [14, 18], jump: 420, mass: 6, atk: 1.4, eye: '#ff6a2e', heart: 0.5,
    skins: ['#557f45', '#4f7a5a'], shirts: ['#3a2a1a', '#2a2a3a'] },
  // Bloaters pop in a goo explosion when they die. It hurts other zombies, and you if you're too close!
  bloater: { name: 'Bloater', w: 46, h: 66, hp: 60, speed: [40, 55], dmg: 12, coins: [4, 6], jump: 380, mass: 2, atk: 1, eye: '#d4ff3a', heart: 0.05,
    skins: ['#a8b84a', '#9aae3f'], shirts: ['#5a4a2a', '#4a3a3a'] },

  // ---- Zombie animals. body = how they move and look. skins = fur/wool/feathers, shirts = a second color.
  // Dogs are fast and pounce at you.
  dog: { name: 'Zombie Dog', body: 'dog', w: 40, h: 30, hp: 24, speed: [175, 215], dmg: 8, coins: [2, 3], jump: 600, mass: 0.7, atk: 0.55, eye: '#ff3b3b', heart: 0.04,
    skins: ['#7a7060', '#5f5a50', '#8a7a5a', '#9a9a8a'], shirts: ['#7fa865', '#8fb573'] },
  // Sheep paw the ground, then CHARGE in a straight line. Jump over them!
  sheep: { name: 'Zombie Sheep', body: 'sheep', w: 46, h: 42, hp: 80, speed: [55, 75], dmg: 14, coins: [3, 5], jump: 420, mass: 1.6, atk: 1, eye: '#ffef3a', heart: 0.06,
    skins: ['#c9c6ae', '#b5b89a', '#d2cbb0'], shirts: ['#2a2a26', '#3a3a30'] },
  // Kangaroos hop everywhere (even up onto platforms) and punch hard with their boxing gloves.
  roo: { name: 'Zombie Kangaroo', body: 'roo', w: 34, h: 78, hp: 95, speed: [120, 150], dmg: 16, coins: [4, 6], jump: 780, mass: 1.4, atk: 0.9, eye: '#ff7a2e', heart: 0.06,
    skins: ['#9a7a5a', '#8a6a4a', '#a88a62'], shirts: ['#d83a3a', '#3a6ad8'] },
  // Crows fly around above you and dive down to peck.
  crow: { name: 'Zombie Crow', body: 'crow', fly: true, w: 30, h: 22, hp: 14, speed: [130, 165], dmg: 6, coins: [1, 2], jump: 0, mass: 0.4, atk: 0.8, eye: '#ff2e2e', heart: 0.02,
    skins: ['#24222c', '#2e2a34'], shirts: ['#e8e0c8'] },
  // Bears are huge and tough. They rear up and swipe.
  bear: { name: 'Zombie Bear', body: 'bear', w: 78, h: 66, hp: 540, speed: [52, 64], dmg: 28, coins: [14, 18], jump: 430, mass: 5, atk: 1.3, eye: '#ffb02e', heart: 0.5,
    skins: ['#5a4232', '#4a3a2e', '#3a2e26'], shirts: ['#7fa865', '#6f985a'] },
  // ---- Animal bosses
  ram: { name: 'The Big Bad Ram', body: 'sheep', boss: true, w: 112, h: 98, hp: 1500, speed: [70, 78], dmg: 30, coins: [50, 60], jump: 560, mass: 10, atk: 1.2, eye: '#ff2e2e', heart: 1,
    skins: ['#9a9a80'], shirts: ['#1a1a16'] },
  kingroo: { name: 'King Roo', body: 'roo', boss: true, w: 66, h: 150, hp: 1700, speed: [150, 160], dmg: 32, coins: [55, 65], jump: 900, mass: 10, atk: 1.0, eye: '#ff2e2e', heart: 1,
    skins: ['#7a5a3a'], shirts: ['#ffd23f'] },
  grizz: { name: 'Big Grizz', body: 'bear', boss: true, w: 150, h: 124, hp: 2400, speed: [48, 54], dmg: 36, coins: [65, 75], jump: 560, mass: 12, atk: 1.25, eye: '#ff2e2e', heart: 1,
    skins: ['#3a2a20'], shirts: ['#6f985a'] },
  // ---- More bosses: their pictures, snowballs and goo are in js/bosses.js. throws = what it throws at you.
  // Mr. Mower revs up his ride-on mower and charges across the street. Jump over him! (shirts = his bathrobe)
  mower: { name: 'Mr. Mower', body: 'mower', boss: true, w: 112, h: 100, hp: 650, speed: [64, 70], dmg: 22, coins: [35, 45], jump: 540, mass: 10, atk: 1.1, eye: '#ff2e2e', heart: 1,
    skins: ['#8fb573'], shirts: ['#e889b0'] },
  // The Rat King: a giant sewer rat with a crown. Huge pounces. (shirts = its pink tail, ears and feet)
  ratking: { name: 'The Rat King', body: 'rat', boss: true, w: 132, h: 70, hp: 850, speed: [100, 112], dmg: 24, coins: [40, 50], jump: 720, mass: 10, atk: 0.9, eye: '#ff2e2e', heart: 1,
    skins: ['#6a5e58'], shirts: ['#e0a0a0'] },
  // The Yeti throws giant snowballs and stomps the ground. (shirts = its blue-grey face, hands and feet)
  yeti: { name: 'The Yeti', body: 'yeti', boss: true, throws: 'snow', w: 96, h: 146, hp: 1000, speed: [50, 56], dmg: 30, coins: [50, 60], jump: 600, mass: 12, atk: 1.2, eye: '#ff3a2e', heart: 1,
    skins: ['#e6eef5'], shirts: ['#6a86a4'] },
  // King Bloat spits goo and belly-flops. When he pops, little bloaters burst out! (minis = how many)
  kingbloat: { name: 'King Bloat', boss: true, throws: 'goo', minis: 4, w: 104, h: 136, hp: 950, speed: [36, 42], dmg: 28, coins: [50, 60], jump: 480, mass: 12, atk: 1.2, eye: '#d4ff3a', heart: 1,
    skins: ['#a8b84a'], shirts: ['#6a4a2a'] },
  // The Sewer Gator (New York City): a giant zombie alligator. It opens its jaws wide, then LUNGES. (shirts = its belly)
  gator: { name: 'The Sewer Gator', body: 'gator', boss: true, w: 200, h: 64, hp: 2800, speed: [70, 78], dmg: 36, coins: [70, 80], jump: 520, mass: 12, atk: 1.0, eye: '#ffcc2e', heart: 1,
    skins: ['#4f6a3a'], shirts: ['#c8c8a0'] },
  // The Road Hulk (Highway Escape): a huge road-warrior zombie with a mohawk, goggles and a spiked shoulder pad.
  roadhulk: { name: 'The Road Hulk', boss: true, w: 84, h: 140, hp: 1400, speed: [44, 50], dmg: 34, coins: [70, 80], jump: 560, mass: 12, atk: 1.2, eye: '#ff3a2e', heart: 1,
    skins: ['#9ad06a'], shirts: ['#3a2c24'] },
  // The Storm Crow (Sky Escape): a GIANT zombie crow that circles and dives at your helicopter.
  stormcrow: { name: 'The Storm Crow', body: 'crow', fly: true, boss: true, w: 150, h: 110, hp: 1600, speed: [190, 210], dmg: 26, coins: [60, 70], jump: 0, mass: 8, atk: 0.9, eye: '#ff2e2e', heart: 1,
    skins: ['#18161e'], shirts: ['#e8e0c8'] },

  // ---- The Sewer update: zombies with tricks. What they do and how they look is in js/specials.js. gear = has extra things to draw.
  // The Bomb Carrier hugs a big cartoon bomb. Close to you it lights the fuse... BOOM! Shoot it while it's in a crowd.
  bombie: { name: 'Bomb Carrier', gear: true, bomb: true, w: 30, h: 60, hp: 36, speed: [92, 112], dmg: 10, coins: [3, 5], jump: 500, mass: 1, atk: 0.9, eye: '#ffb02e', heart: 0.05,
    skins: ['#8fb573', '#9cbf7a'], shirts: ['#5a5a3a', '#6a4a3a', '#3a4a5a'] },
  // The Junk Thrower stops and throws bricks, tin cans and old boots at you. (shirts = its hi-vis vest)
  thrower: { name: 'Junk Thrower', gear: true, throws: 'junk', w: 30, h: 62, hp: 44, speed: [48, 62], dmg: 10, coins: [3, 5], jump: 500, mass: 1.1, atk: 0.9, eye: '#ffe14a', heart: 0.05,
    skins: ['#86ad6e', '#7fa865'], shirts: ['#ff8a1a', '#e8d020'] },
  // The Riot Zombie's shield stops bullets from the front (shield = how much it takes). Shoot it from behind, blow it up, or smash the shield.
  riot: { name: 'Riot Zombie', gear: true, shield: 170, w: 34, h: 64, hp: 60, speed: [44, 56], dmg: 12, coins: [5, 7], jump: 460, mass: 1.6, atk: 1, eye: '#ff4b3b', heart: 0.08,
    skins: ['#7fa865', '#8fb573'], shirts: ['#2a3450', '#232a3e'] },
  // The Screamer SCREAMS, and every zombie near it goes wild (faster) for a few seconds. Get it first!
  screamer: { name: 'Screamer', gear: true, scream: true, w: 26, h: 64, hp: 40, speed: [62, 78], dmg: 8, coins: [4, 6], jump: 560, mass: 0.8, atk: 0.8, eye: '#ffffff', heart: 0.05,
    skins: ['#b8c8a8', '#c4d0b0'], shirts: ['#6a5a7a', '#5a6a7a', '#7a5a5a'] },
  // ---- Sewer creatures. knock = how hard it knocks you back (instead of the KNOCK for its body).
  // Sewer rats come in packs and pounce.
  rat: { name: 'Sewer Rat', body: 'rat', knock: 0.5, w: 44, h: 24, hp: 12, speed: [160, 200], dmg: 5, coins: [1, 1], jump: 520, mass: 0.4, atk: 0.5, eye: '#ff3b3b', heart: 0.02,
    skins: ['#6a5e58', '#5a504a', '#7a6e66'], shirts: ['#e0a0a0', '#d89090'] },
  // Bats flutter about in the dark and swoop down to bite.
  bat: { name: 'Zombie Bat', body: 'bat', fly: true, w: 34, h: 20, hp: 10, speed: [150, 185], dmg: 5, coins: [1, 2], jump: 0, mass: 0.3, atk: 0.7, eye: '#ff3b3b', heart: 0.02,
    skins: ['#8a7898', '#7a6a8a'], shirts: ['#d8c0d0'] },
  // Baby gators open their jaws, then lunge across the floor. Jump over them!
  croc: { name: 'Baby Gator', body: 'gator', swim: true, knock: 1.2, w: 96, h: 30, hp: 110, speed: [60, 74], dmg: 14, coins: [4, 6], jump: 420, mass: 1.6, atk: 0.9, eye: '#ffcc2e', heart: 0.06,
    skins: ['#5a7a40', '#4f6a3a'], shirts: ['#c8c8a0'] },
  // Slime blobs hop at you. Pop one and it SPLITS into two little blobs! minis = how many come out, mini = what kind.
  // hop = how high it hops, hopGap = how long it sits between hops.
  slime: { name: 'Slime Blob', body: 'slime', minis: 2, mini: 'blob', hop: [300, 380], hopGap: [0.25, 0.55], w: 42, h: 36, hp: 54, speed: [100, 125], dmg: 9, coins: [2, 3], jump: 520, mass: 1, atk: 0.8, eye: '#ffffff', heart: 0.03,
    skins: ['#7ad84a', '#5ac85a', '#9ae04a'], shirts: ['#3a8a2a'] },
  blob: { name: 'Little Blob', body: 'slime', hop: [240, 300], hopGap: [0.12, 0.3], w: 22, h: 19, hp: 12, speed: [140, 170], dmg: 5, coins: [1, 1], jump: 440, mass: 0.4, atk: 0.6, eye: '#ffffff', heart: 0.01,
    skins: ['#9ae04a', '#7ad84a'], shirts: ['#3a8a2a'] },
  // The Sludge Monster (Sewer Escape): a giant blob of sewer slime with junk floating inside. It spits goo and
  // belly-flops, and when it pops it splits into four slime blobs (and they split too!).
  sludge: { name: 'The Sludge Monster', body: 'slime', boss: true, throws: 'goo', minis: 4, mini: 'slime', hop: [420, 520], hopGap: [0.7, 1.1], w: 150, h: 124, hp: 2600, speed: [70, 80], dmg: 30, coins: [70, 80], jump: 640, mass: 12, atk: 1.1, eye: '#ffffff', heart: 1,
    skins: ['#6ac83a'], shirts: ['#2a6a1a'] },

  // ---- The Beach & Mall update: their tricks and pictures are in js/creatures.js.
  // lunge = [wind-up seconds, lunge seconds, lunge speed, how close you must be] for the ones that charge.
  // Zombie penguins waddle up, then flop on their bellies and SLIDE at you. Jump over them! (Frozen Forest)
  penguin: { name: 'Zombie Penguin', body: 'penguin', lunge: [0.35, 1.2, 380, 440], knock: 1.3, w: 26, h: 34, hp: 30, speed: [42, 58], dmg: 9, coins: [2, 3], jump: 440, mass: 0.7, atk: 0.8, eye: '#ff3b3b', heart: 0.03,
    skins: ['#24262e', '#2e3038'], shirts: ['#e8ecef'] },
  // Rattlesnakes are low down (aim low!). They coil up, rattle, then STRIKE. (Desert Gas Stop)
  snake: { name: 'Rattlesnake', body: 'snake', lunge: [0.5, 0.35, 540, 240], knock: 0.9, w: 52, h: 14, hp: 26, speed: [70, 90], dmg: 11, coins: [2, 3], jump: 300, mass: 0.5, atk: 0.9, eye: '#ffd23f', heart: 0.03,
    skins: ['#a8884a', '#8a7040'], shirts: ['#5a4428'] },
  // Spiders drop down from above on a thread of silk, then scuttle and pounce. (Graveyard)
  spider: { name: 'Zombie Spider', body: 'spider', drops: true, knock: 0.8, w: 40, h: 26, hp: 30, speed: [120, 150], dmg: 9, coins: [2, 3], jump: 560, mass: 0.6, atk: 0.7, eye: '#ff3b3b', heart: 0.03,
    skins: ['#2a2430', '#34283a'], shirts: ['#7ad84a'] },
  // Crabs scuttle at you in quick bursts and pinch. (Zombie Beach)
  crab: { name: 'Zombie Crab', body: 'crab', scuttle: true, knock: 0.8, w: 40, h: 22, hp: 28, speed: [110, 140], dmg: 8, coins: [2, 3], jump: 420, mass: 0.6, atk: 0.6, eye: '#1a1a1a', heart: 0.03,
    skins: ['#d8503a', '#c8402a', '#e0603a'], shirts: ['#f0d0a0'] },
  // Seagulls fly about and swoop down to peck, like crows. (Zombie Beach)
  gull: { name: 'Zombie Seagull', body: 'gull', fly: true, w: 32, h: 22, hp: 12, speed: [140, 175], dmg: 6, coins: [1, 2], jump: 0, mass: 0.4, atk: 0.8, eye: '#ff2e2e', heart: 0.02,
    skins: ['#f0f0ec', '#e4e4de'], shirts: ['#8a929e'] },
  // Mannequins only move when NOBODY is looking at them. Turn your back and they rush you! (Shopping Mall)
  mannequin: { name: 'Mannequin', gear: true, statue: true, w: 28, h: 64, hp: 50, speed: [150, 175], dmg: 11, coins: [3, 5], jump: 520, mass: 1, atk: 0.8, eye: '#7CFC4A', heart: 0.05,
    skins: ['#e8dccb', '#f0e6d8'], shirts: ['#c83a5a', '#3a6ac8', '#e8c040', '#2a2a2a'] },
  // Captain Crab (Zombie Beach): a giant zombie crab in a pirate hat. Throws coconuts, then scuttles at you. Jump!
  capcrab: { name: 'Captain Crab', body: 'crab', boss: true, throws: 'coconut', lunge: [0.6, 1.4, 420, 500], w: 170, h: 90, hp: 2600, speed: [60, 70], dmg: 30, coins: [65, 75], jump: 520, mass: 12, atk: 1.0, eye: '#1a1a1a', heart: 1,
    skins: ['#c8402a'], shirts: ['#f0d0a0'] },
  // The Mega Mascot (Shopping Mall): a giant zombie in a fluffy pink bunny costume. Hops and belly-flops the floor.
  mascot: { name: 'The Mega Mascot', body: 'mascot', boss: true, hop: [460, 560], hopGap: [0.6, 1.0], w: 90, h: 160, hp: 2800, speed: [80, 90], dmg: 30, coins: [65, 75], jump: 640, mass: 12, atk: 1.1, eye: '#ff2e2e', heart: 1,
    skins: ['#f4a8c8'], shirts: ['#ffffff'] },
  // River Escape (js/river.js): a giant zombie catfish that leaps out of the water, lands with a SPLASH and spits out old junk.
  // ---- The fort zombies (Part 2). dig = tunnels under the walls and traps, then pops up inside the fort (js/fort.js).
  // The Digger: a miner zombie with a helmet lamp and a shovel.
  digger: { name: 'Digger', gear: true, dig: true, w: 30, h: 60, hp: 55, speed: [62, 76], dmg: 12, coins: [4, 6], jump: 480, mass: 1.1, atk: 0.9, eye: '#ffb02e', heart: 0.05,
    skins: ['#8fb573', '#86ad6e'], shirts: ['#6a5a3a', '#5a4e3e', '#4e5a6a'] },
  // ---- More diggers (v0.6, the owner: "i do like the digging creatures... a zombie mole or something, ground hog, etc.").
  // All dig (underground in G.diggers, out of reach, then they pop up inside the fort: js/fort.js). burrow = [shortest,
  // longest] seconds one stays up before it dives back down and pops up somewhere else in the fort (whack-a-mole!).
  // chew = how much harder it bites the generator. quake = it bursts out of the ground with a shockwave. digSpeed = how
  // much faster than walking it digs. pop = what it says when it pops up. Pictures: js/creatures.js.
  mole: { name: 'Zombie Mole', body: 'mole', dig: true, burrow: [3, 5], pop: 'MOLE!', w: 34, h: 26, hp: 40, speed: [95, 115], dmg: 8, coins: [3, 4], jump: 380, mass: 0.6, atk: 0.6, eye: '#ff3b3b', heart: 0.03,
    skins: ['#3a3236', '#45393f'], shirts: ['#f0a0b0'] },
  groundhog: { name: 'Zombie Groundhog', body: 'groundhog', dig: true, chew: 3, pop: 'GROUNDHOG!', w: 40, h: 36, hp: 75, speed: [70, 85], dmg: 10, coins: [3, 5], jump: 420, mass: 0.9, atk: 0.7, eye: '#ffb02e', heart: 0.04,
    skins: ['#8a6a44', '#7a5c3a'], shirts: ['#d8c0a0'] },
  worm: { name: 'Giant Sand Worm', body: 'worm', dig: true, burrow: [5, 7], quake: true, digSpeed: 2.5, pop: 'SAND WORM!', w: 64, h: 120, hp: 520, speed: [24, 32], dmg: 20, coins: [14, 18], jump: 0, mass: 8, atk: 1.1, eye: '#ffd23f', heart: 0.4,
    skins: ['#c88a8a', '#b87a7a'], shirts: ['#f0c8a8'] },
  // The Giant Zombie Beetle (v0.8, the owner: "some sort of giant digging zombie beetle"): digs under the walls and bursts
  // up inside the fort. Its armored shell stops bullets from the FRONT (shield, like the Riot Zombie's: shieldHit in
  // js/specials.js) until it cracks: get round behind it, or blast it. It chews the generator, and when it dies three
  // baby beetles scuttle out (minis/mini, like the slime blobs). rare = the horde doesn't multiply it (the owner: "it can be more rare").
  beetle: { name: 'Giant Zombie Beetle', body: 'beetle', rare: true, dig: true, shield: 220, chew: 2, minis: 3, mini: 'beetlet', pop: 'GIANT BEETLE!', knock: 1.6, w: 96, h: 58, hp: 380, speed: [42, 52], dmg: 18, coins: [12, 16], jump: 0, mass: 6, atk: 1.0, eye: '#7CFC4A', heart: 0.3,
    skins: ['#2f4a3c', '#3c2f4e'], shirts: ['#7CFC4A'] },
  beetlet: { name: 'Baby Beetle', body: 'beetle', scuttle: true, w: 30, h: 18, hp: 18, speed: [120, 150], dmg: 5, coins: [1, 1], jump: 360, mass: 0.4, atk: 0.5, eye: '#7CFC4A', heart: 0,
    skins: ['#2f4a3c', '#3c2f4e'], shirts: ['#7CFC4A'] },
  // The Lumberjack (Forest Fort): chops through WOODEN walls four times as fast (chop = how much harder it hits each kind of wall).
  // The answer: build stone. Its plaid shirt, beanie and axe are drawn in js/specials.js.
  lumberjack: { name: 'Lumberjack', gear: true, chop: { wood: 4, stone: 1.5, steel: 1 }, w: 34, h: 66, hp: 70, speed: [50, 62], dmg: 14, coins: [4, 6], jump: 480, mass: 1.4, atk: 0.8, eye: '#ffb02e', heart: 0.06,
    skins: ['#8fb573', '#86ad6e', '#7fa865'], shirts: ['#b8322a', '#2a5a8a'] },
  // ---- The Desert Fort's zombies (v0.4). Their pictures: bandages in js/specials.js, the scorpion in js/creatures.js.
  // burn = how much more fire hurts it (flame turrets, flamethrowers, burning oil). pants = its own leg colours.
  // The Mummy: slow and tough, wrapped in old bandages... and they burn like paper. Build a Flame Turret!
  mummy: { name: 'Mummy', gear: true, burn: 2.5, w: 32, h: 64, hp: 85, speed: [36, 48], dmg: 14, coins: [4, 6], jump: 460, mass: 1.4, atk: 1, eye: '#7affd8', heart: 0.05,
    skins: ['#d8cca4', '#cdbf94', '#e0d4ae'], shirts: ['#c8b888', '#bcae84'], pants: ['#bfae80', '#c8b888'] },
  // The Zombie Scorpion: small and fast, it skitters in bursts like a crab (aim low!). Quicksand swallows it whole.
  scorpion: { name: 'Zombie Scorpion', body: 'scorpion', scuttle: true, knock: 0.8, w: 44, h: 24, hp: 30, speed: [115, 145], dmg: 9, coins: [2, 3], jump: 420, mass: 0.6, atk: 0.6, eye: '#ff3b3b', heart: 0.03,
    skins: ['#4a3422', '#3a2a1e', '#5a4026'], shirts: ['#d8a040'] },
  // ---- The Military Base's zombies (v0.5).
  // The Paratrooper: drops in from the sky on a parachute (pose 3, drawParachute in js/specials.js) and can land INSIDE
  // the fort, or on top of a wall or a tower. Shoot it while it floats down. chute = paraStart/paraDrop in js/fort.js.
  para: { name: 'Paratrooper', gear: true, chute: true, w: 30, h: 62, hp: 45, speed: [70, 90], dmg: 11, coins: [3, 5], jump: 520, mass: 1, atk: 0.85, eye: '#ffb02e', heart: 0.05,
    skins: ['#8fb573', '#7fa865', '#9cbf7a'], shirts: ['#5a6a3a', '#6a6a4a', '#4e5a38'], pants: ['#4a5236', '#55603e'] },
  // The Wall Breaker (City Stronghold): a huge zombie swinging a spiked wrecking ball. wallDmg = how much harder it hits walls.
  breaker: { name: 'The Wall Breaker', boss: true, gear: true, wallDmg: 6, w: 92, h: 150, hp: 3200, speed: [40, 46], dmg: 34, coins: [80, 90], jump: 520, mass: 14, atk: 1.3, eye: '#ff3a2e', heart: 1,
    skins: ['#7aa060'], shirts: ['#4a3a2a'] },
  // The Mummy King (Desert Fort): a giant mummy with a golden crown and a staff. Now and then he stops, raises his arms
  // and 2 mummies climb out of the sand (raise = how many in all; any left climb out when he falls, so the kill counter
  // stays exact). Fire hurts him extra too.
  mummyking: { name: 'The Mummy King', boss: true, gear: true, burn: 1.5, raise: 8, w: 88, h: 146, hp: 3000, speed: [38, 44], dmg: 32, coins: [75, 85], jump: 520, mass: 13, atk: 1.25, eye: '#7affd8', heart: 1,
    skins: ['#d8cca4'], shirts: ['#c8b888'], pants: ['#bfae80'] },
  // The Zombie Tank (Military Base): a rusty old tank with a zombie general in the hatch. It parks out of reach and SHELLS
  // your nearest wall (then the next, then the generator): tankAI in js/bosses.js. shell = it fires shells. No jumping.
  ztank: { name: 'The Zombie Tank', body: 'ztank', boss: true, shell: true, wallDmg: 4, w: 200, h: 110, hp: 4000, speed: [34, 38], dmg: 36, coins: [90, 100], jump: 0, mass: 20, atk: 1.4, eye: '#ff3a2e', heart: 1,
    skins: ['#5a6a3a'], shirts: ['#7aa060'] },
  catfish: { name: 'Old Whiskers', body: 'catfish', boss: true, throws: 'junk', hop: [520, 620], hopGap: [0.9, 1.4], w: 190, h: 100, hp: 2800, speed: [70, 80], dmg: 32, coins: [70, 80], jump: 640, mass: 12, atk: 1.1, eye: '#ffe14a', heart: 1,
    skins: ['#7a8a5a'], shirts: ['#d8d0a8'] },
  // ---- v0.13 BIG zombies (the owner: "we need more big zombies like in part 1"): one of its own for every fort (the Desert
  // Fort has its Sand Worm), on top of more brutes, giants and bears. big = the horde multiplies them by its square root
  // only (bigHow in js/game.js), so there are lots more of them but they stay big moments; pop = shown when it arrives.
  // The Zombie Bull (Farmhouse Fort): paws the ground, then CHARGES (lunge) and rams a wall for ram damage (fortContact).
  bull: { name: 'Zombie Bull', body: 'bull', big: true, pop: 'ZOMBIE BULL!', lunge: [0.7, 1.5, 380, 420], ram: 160, knock: 1.8, w: 96, h: 74, hp: 420, speed: [46, 56], dmg: 22, coins: [12, 16], jump: 0, mass: 5, atk: 1.1, eye: '#ff3b2e', heart: 0.3,
    skins: ['#4a3a32', '#3a302c', '#5a4434'], shirts: ['#7fa865'] },
  // Bigfoot (Forest Fort): a huge hairy ape-man that throws rocks at you up on the walls and towers.
  bigfoot: { name: 'Bigfoot', body: 'bigfoot', big: true, pop: 'BIGFOOT!', throws: 'rock', knock: 1.6, w: 60, h: 120, hp: 460, speed: [58, 70], dmg: 26, coins: [13, 17], jump: 520, mass: 5, atk: 1.2, eye: '#ffb02e', heart: 0.4,
    skins: ['#6a4a32', '#5a3e2a', '#7a5638'], shirts: ['#8fb573'] },
  // The Woolly Mammoth (Arctic Outpost): slow and HUGE, its tusks smash walls (wallDmg) and it shrugs off a push.
  mammoth: { name: 'Woolly Mammoth', body: 'mammoth', big: true, pop: 'WOOLLY MAMMOTH!', wallDmg: 3, knock: 2, w: 150, h: 110, hp: 900, speed: [26, 32], dmg: 30, coins: [20, 26], jump: 0, mass: 9, atk: 1.4, eye: '#ff3a2e', heart: 0.6,
    skins: ['#6a4e3a', '#5a4232', '#7a5a44'], shirts: ['#e8f0f8'] },
  // The Zombie Gorilla (City Stronghold, out of the zoo): leaps at you, and vaults wooden AND stone walls (vault).
  gorilla: { name: 'Zombie Gorilla', body: 'gorilla', big: true, pop: 'ZOMBIE GORILLA!', vault: { wood: 1, stone: 1 }, knock: 1.7, w: 64, h: 96, hp: 380, speed: [72, 86], dmg: 24, coins: [12, 16], jump: 760, mass: 4, atk: 0.9, eye: '#ff3b2e', heart: 0.3,
    skins: ['#3a3a40', '#2e2e34', '#44403e'], shirts: ['#9aa0a8'] },
  // The Juggernaut (Military Base): a giant in a heavy armored bomb suit. The armor (shield, like the Riot Zombie's)
  // stops bullets from the front until it breaks: blast it, or get round behind it. Its suit is drawn in js/specials.js.
  juggernaut: { name: 'Juggernaut', gear: true, big: true, pop: 'JUGGERNAUT!', shield: 450, w: 56, h: 104, hp: 520, speed: [30, 38], dmg: 30, coins: [16, 20], jump: 420, mass: 6, atk: 1.3, eye: '#ff3a2e', heart: 0.5,
    skins: ['#5f8f4e', '#6a9a55'], shirts: ['#4a5a3a', '#3a4a3e'], pants: ['#3e4a30', '#36402c'] },
  // ---- v0.14 zombie VEHICLES (the owner: "it still needs more big things... the parachuting zombies was great... the military
  // base is the best level"), in every fort from night 3 (night 1 at the base). carry = how many zombies ride inside (troop =
  // which kind): they come out during the night, and the ones still inside jump out when it's wrecked (bailOut in
  // js/bosses.js), so the kill counter stays exact (brood). vehicle = it doesn't tip over when wrecked (drawAnimal).
  // The Zombie Helicopter flies over the field and drops paratroopers (heliAI); shot down, it CRASHES in a big blast.
  // Freezing, shocks and harpoons can't hold it (freezeZombie, shockZombie, pinZombie).
  heli: { name: 'Zombie Helicopter', body: 'heli', fly: true, vehicle: true, big: true, pop: 'ZOMBIE HELICOPTER!', popLine: 'Shoot it down before it drops its troops!', carry: 6, troop: ['para'],
    w: 170, h: 80, hp: 700, speed: [120, 140], dmg: 0, coins: [30, 40], jump: 0, mass: 20, atk: 1, eye: '#ff3a2e', heart: 0.5,
    skins: ['#4e5a34', '#56583a', '#465236'], shirts: ['#7aa060'] },
  // The Zombie Troop Truck drives up fast, RAMS your wall (ram) and unloads its zombies out of the back, then backs up and
  // rams again (truckAI in js/bosses.js).
  truck: { name: 'Zombie Troop Truck', body: 'truck', vehicle: true, big: true, pop: 'ZOMBIE TROOP TRUCK!', popLine: 'It rams your wall and unloads zombies!', carry: 8, troop: ['walker', 'walker', 'runner', 'riot'],
    ram: 150, wallDmg: 2, knock: 2, w: 200, h: 100, hp: 800, speed: [140, 160], dmg: 30, coins: [30, 40], jump: 0, mass: 20, atk: 1.2, eye: '#ff3a2e', heart: 0.5,
    skins: ['#4e5a34', '#5a5638', '#465236'], shirts: ['#8a7a58'] },
  // ---- v0.16 MOUNTAIN PEAK (the owner picked "Mountain Peak: zombies climb a slope; boulders and avalanches"). news = like
  // pop for a big one: a toast the first time one comes each night (spawnZombie). sure = sure-footed: it doesn't slow down
  // climbing the slope (CLIMB_SLOW).
  // The Zombie Climber: a mountaineer with ice axes. At a wooden or stone wall it CLIMBS straight up the face (pose 4,
  // climbWall in js/fort.js) and over the top, instead of smashing it. Steel is too smooth to climb. Shoot it off the wall!
  climber: { name: 'Zombie Climber', gear: true, climb: true, sure: true, news: true, pop: 'ZOMBIE CLIMBERS!', popLine: 'They climb right up wooden and stone walls!', w: 28, h: 60, hp: 44, speed: [64, 78], dmg: 11, coins: [3, 5], jump: 520, mass: 1, atk: 0.85, eye: '#7fe8ff', heart: 0.06,
    skins: ['#7fae6a', '#8cb874', '#6f9e5e'], shirts: ['#d8442e', '#e8862a', '#2e6ab8', '#c8302a'], pants: ['#2a2e3a', '#3a3a46', '#2e3a2e'] },
  // The Zombie Goat: quick and tough-headed. It headbutts (lunge) and JUMPS wooden and stone walls (vault), like a goat
  // on a cliff. Steel stops it.
  goat: { name: 'Zombie Goat', body: 'goat', sure: true, news: true, pop: 'ZOMBIE GOATS!', popLine: 'They jump right over wood and stone!', vault: { wood: 1, stone: 1 }, lunge: [0.45, 0.8, 380, 300], knock: 1.6,
    w: 40, h: 40, hp: 36, speed: [90, 108], dmg: 10, coins: [3, 4], jump: 640, mass: 0.8, atk: 0.8, eye: '#ffe14a', heart: 0.04,
    skins: ['#e8e4d8', '#d8d0c0', '#bfb8aa'], shirts: ['#9ab07a'] },
  // The Boulder Giant (Mountain Peak's boss): he pushes a HUGE boulder up the mountain in front of him. The boulder is his
  // shield (bullets from the front hit the rock; explosions go round it). At your wall he heaves it: CRUNCH (heave damage),
  // and it breaks. Then he smashes with his fists (wallDmg).
  bgiant: { name: 'The Boulder Giant', body: 'bgiant', boss: true, shield: 2000, heave: 900, wallDmg: 4, knock: 2, w: 110, h: 160, hp: 2600, speed: [34, 40], dmg: 32, coins: [80, 90], jump: 0, mass: 14, atk: 1.3, eye: '#ff3a2e', heart: 1,
    skins: ['#7a8e6a', '#6e8460'], shirts: ['#6a4e3a'] },
  // ---- v0.17 THE VOLCANO (the owner: "Yes, Volcano": a lava moat, eruptions and fire zombies). fireproof = fire, burning
  // lava and the Flame Turret don't hurt it (burnK in js/game.js); cold = ice hurts it that much more (the Cryo Cannon).
  // ignite = its hits set a wooden wall on fire (igniteWall in js/fort.js).
  // The Magma Zombie: cracked black skin with lava glowing through. It wades the lava moat without a scratch and sets
  // wooden walls on fire. When it dies it leaves a little puddle of burning lava (pool).
  magma: { name: 'Magma Zombie', gear: true, fireproof: true, cold: 2, ignite: true, pool: 'fire', news: true, pop: 'MAGMA ZOMBIES!', popLine: 'Fire and lava can\'t hurt them, and they set wooden walls on fire. Ice hurts them double!',
    w: 30, h: 62, hp: 60, speed: [52, 66], dmg: 12, coins: [3, 5], jump: 500, mass: 1.2, atk: 0.9, eye: '#ffd23f', heart: 0.05,
    skins: ['#3a2a26', '#2e2422', '#44302a'], shirts: ['#ff7a1a', '#ff9a2a', '#ff5a1a'], pants: ['#2a1a16', '#3a2420'] },
  // The Lava Golem (the Volcano's big one): rock and magma, slow and very tough, fireproof, and when it breaks it falls apart
  // into Magma Blobs (minis).
  golem: { name: 'Lava Golem', body: 'golem', big: true, pop: 'LAVA GOLEM!', popLine: 'Smash it and it breaks into blobs of lava!', fireproof: true, cold: 2, ignite: true, wallDmg: 3, knock: 1.8, minis: 3, mini: 'ember',
    w: 80, h: 120, hp: 700, speed: [26, 32], dmg: 28, coins: [16, 22], jump: 0, mass: 8, atk: 1.4, eye: '#ffd23f', heart: 0.5,
    skins: ['#4a3a34', '#3e322e'], shirts: ['#ff7a1a'] },
  ember: { name: 'Magma Blob', body: 'slime', fireproof: true, cold: 2, ignite: true, hop: [260, 320], hopGap: [0.15, 0.35], w: 26, h: 23, hp: 28, speed: [120, 150], dmg: 7, coins: [1, 2], jump: 460, mass: 0.5, atk: 0.7, eye: '#fff4c0', heart: 0.02,
    skins: ['#ff7a1a', '#ff9a2a'], shirts: ['#7a1a0a'] },
  // The Zombie Dragon (the Volcano's boss): it flies in over the field, hovers in front of your walls and BREATHES FIRE on
  // them and on you (dragonAI in js/bosses.js; SHOT_KINDS.fire sets wooden walls alight). Freeze it and it drops out of the
  // sky for a moment. Shot down, it crashes in a huge blast.
  // ---- v0.18 THE DAM (the owner: "Yes, The Dam"; offered as "open the floodgates once a night"). swim = it swims: a flood
  // doesn't slow it or sweep it far, it gets FASTER in the water (FLOOD in js/fort.js).
  // The Zombie Diver: mask, snorkel, flippers and an air tank. Slow on land (flippers!), fast in a flood.
  diver: { name: 'Zombie Diver', gear: true, swim: true, news: true, pop: 'ZOMBIE DIVERS!', popLine: 'Slow on land in those flippers... but FAST in the water!',
    w: 30, h: 62, hp: 52, speed: [38, 48], dmg: 11, coins: [3, 5], jump: 440, mass: 1, atk: 0.85, eye: '#7fe8ff', heart: 0.05,
    skins: ['#7fae6a', '#8cb874', '#6f9e5e'], shirts: ['#1e2a38', '#26323e', '#1a2630'], pants: ['#1e2a38', '#26323e'] },
  // The Zombie Hippo (the Dam's big one): huge and heavy, smashes walls, and the flood only makes it faster.
  hippo: { name: 'Zombie Hippo', body: 'hippo', big: true, swim: true, pop: 'ZOMBIE HIPPO!', popLine: 'It LOVES the water: a flood only makes it faster!', wallDmg: 3, knock: 1.8,
    w: 130, h: 80, hp: 750, speed: [28, 34], dmg: 28, coins: [16, 20], jump: 0, mass: 8, atk: 1.3, eye: '#ff3a2e', heart: 0.5,
    skins: ['#8a7a8a', '#7a6c7c', '#86768a'], shirts: ['#d8a8b0'] },
  // King Croc (the Dam's boss): the biggest crocodile in the river, with a crown. It charges your walls (lunge, ram) and
  // swims right through a flood.
  kingcroc: { name: 'King Croc', body: 'gator', boss: true, swim: true, lunge: [0.8, 1.3, 420, 380], ram: 380, wallDmg: 3, knock: 2, w: 240, h: 76, hp: 3000, speed: [60, 70], dmg: 34, coins: [80, 90], jump: 0, mass: 14, atk: 1.0, eye: '#ffcc2e', heart: 1,
    skins: ['#3e5a2e', '#46602e'], shirts: ['#c8c8a0'] },
  // ---- v0.19 OIL RIG AT SEA (the owner's list: "zombies climb out of the sea, boats, set the oil on fire, a kraken boss").
  // The field is the sea (L.sea, js/fort.js): everyone swims (slowly, swimmers T.swim fast) and climbs the ladder onto the
  // deck. sea = it can't leave the water (it stops at the ladder: SEA.dock). fish = a Zombie Shark: fast in the sea, leaps
  // onto the deck at the ladder, then flops about slowly up there.
  zboat: { name: 'Zombie Boat', body: 'boat', vehicle: true, big: true, swim: true, sea: true, pop: 'ZOMBIE BOAT!', popLine: 'It brings zombies right to your ladder. Sink it!', carry: 6, troop: ['walker', 'walker', 'runner', 'diver'],
    w: 150, h: 60, hp: 500, speed: [130, 150], dmg: 0, coins: [20, 28], jump: 0, mass: 15, atk: 1, eye: '#ff3a2e', heart: 0.3,
    skins: ['#6a5a4a', '#5a4e44'], shirts: ['#c8b890'] },
  shark: { name: 'Zombie Shark', body: 'shark', swim: true, fish: true, news: true, pop: 'ZOMBIE SHARKS!', popLine: 'They leap out of the sea onto the deck... then flop around!',
    w: 70, h: 34, hp: 60, speed: [110, 130], dmg: 16, coins: [3, 5], jump: 600, mass: 1.4, atk: 0.8, eye: '#ffd23f', heart: 0.05,
    skins: ['#6a7a88', '#5e6e7c'], shirts: ['#d8dce0'] },
  // The Deep-Sea Diver (the Oil Rig's big one): a brass diving helmet and a heavy canvas suit. He WALKS along the sea floor (floor:
  // the water doesn't slow him down or speed him up), and his helmet stops bullets from the front (shield, like the Juggernaut's armor): blast him.
  deepdiver: { name: 'Deep-Sea Diver', gear: true, big: true, swim: true, floor: true, pop: 'DEEP-SEA DIVER!', popLine: 'His brass helmet stops bullets from the front: blast him!', shield: 420, wallDmg: 2, knock: 1.6,
    w: 54, h: 100, hp: 480, speed: [28, 34], dmg: 26, coins: [14, 18], jump: 380, mass: 6, atk: 1.3, eye: '#7fe8ff', heart: 0.4,
    skins: ['#7fae6a', '#6f9e5e'], shirts: ['#c89a4a', '#b88a40'], pants: ['#b88a40', '#a87a38'] },
  // THE KRAKEN (the Oil Rig's boss): a giant zombie squid. It stays in the sea, comes up close to the rig and SLAMS its
  // tentacles down on your walls and on you, wherever the water ripples first (krakenAI in js/bosses.js).
  kraken: { name: 'The Kraken', body: 'kraken', boss: true, sea: true, swim: true, w: 220, h: 160, hp: 3600, speed: [30, 36], dmg: 30, coins: [90, 100], jump: 0, mass: 30, atk: 1, eye: '#ffd23f', heart: 1,
    skins: ['#7a3a5a', '#6a3250'], shirts: ['#e8a0b0'] },
  // ---- v0.20 WASHINGTON DC (the owner's list; built in auto). The zombies came to the big parade in the capital.
  // The Zombie Drummer (marching band uniform, tall plumed hat, a big drum): its beat makes the zombies round it MARCH faster
  // (drumBeat, DRUM in js/mech.js). Get the drummers first!
  drummer: { name: 'Zombie Drummer', gear: true, drum: true, news: true, pop: 'ZOMBIE MARCHING BAND!', popLine: 'The drummers make the zombies round them march faster: get them first!',
    w: 34, h: 66, hp: 70, speed: [34, 40], dmg: 10, coins: [4, 6], jump: 380, mass: 1.3, atk: 1, eye: '#ffd23f', heart: 0.05,
    skins: ['#7fae6a', '#8cb874', '#6f9e5e'], shirts: ['#c8302a', '#2a4a9a'], pants: ['#f0f0f0', '#e8e8e8'] },
  // The Marble Statue (Washington DC's big one): a statue from the parks come alive, cracked marble. Solid stone: bullets only
  // chip it (STONE.hit), explosions crack it (STONE.blast), fire does nothing.
  statue: { name: 'Marble Statue', gear: true, big: true, stone: true, fireproof: true, pop: 'LIVING STATUES!', popLine: 'Solid marble: bullets only chip them. Blow them up!', wallDmg: 2, knock: 1.6,
    w: 48, h: 100, hp: 560, speed: [24, 30], dmg: 28, coins: [14, 18], jump: 0, mass: 8, atk: 1.4, eye: '#7fe8ff', heart: 0.4,
    skins: ['#e8e4dc', '#dedad2'], shirts: ['#e2ded6'], pants: ['#d6d2ca'] },
  // THE ZOMBIE MECH (Washington DC's boss): the OTHER prototype of the Guardian Mech, with a zombie at the controls. It walks
  // up, parks out of reach and fires its cannon arm at your walls, two shells at a time (tankAI with salvo, gunX/gunY = where
  // its cannon is). Robot against robot! Wrecked, it blows up (zombieMechBlast).
  zmech: { name: 'The Zombie Mech', body: 'mech', boss: true, shell: true, salvo: 2, gunX: 0.81, gunY: 1.04, wallDmg: 4, w: 110, h: 170, hp: 4200, speed: [40, 46], dmg: 40, coins: [100, 110], jump: 0, mass: 22, atk: 1.4, eye: '#7CFC4A', heart: 1,
    skins: ['#6a6a5a', '#5e5e50'], shirts: ['#8a7a5a'] },
  // ---- v0.21 NEW YORK CITY (the owner's list; built in auto). The zombies come down the street along the subway tracks.
  // The Zombie Taxi: a beat-up yellow cab (no company on it) full of zombies. It races up the street, rams your wall and its
  // 3 passengers pile out (truckAI in js/bosses.js, like the troop truck, smaller and faster).
  taxi: { name: 'Zombie Taxi', body: 'taxi', vehicle: true, big: true, pop: 'ZOMBIE TAXIS!', popLine: 'They ram your wall and the zombies pile out!', carry: 3, troop: ['walker', 'runner', 'walker'],
    ram: 80, wallDmg: 1.5, w: 110, h: 56, hp: 320, speed: [100, 120], dmg: 0, coins: [8, 12], jump: 0, mass: 6, atk: 1.2, eye: '#ffd23f', heart: 0.3,
    skins: ['#e8b820', '#e0b018'], shirts: ['#2a2a2a'] },
  // The Construction Giant (New York's big one): a huge builder in a hard hat and a hi-vis vest with a JACKHAMMER: it smashes
  // walls four times as fast as a walker.
  cgiant: { name: 'Construction Giant', gear: true, big: true, pop: 'CONSTRUCTION GIANT!', popLine: 'His jackhammer smashes walls four times as fast!', wallDmg: 4, knock: 1.7,
    w: 52, h: 104, hp: 620, speed: [26, 32], dmg: 30, coins: [16, 20], jump: 0, mass: 8, atk: 1.3, eye: '#ff3a2e', heart: 0.5,
    skins: ['#7fae6a', '#6f9e5e'], shirts: ['#ff8a1a', '#e8e020'], pants: ['#3a5a8a', '#2e4a74'] },
  // THE ZOMBIE BLIMP (New York's boss): a huge old airship over the street (made-up ads on its side, no real ones). It flies
  // like the helicopter (heliAI: higher, T.alt), drops paratroopers two at a time, then bombs your walls three bombs at a time
  // (T.bombs). Shot down, it comes down in flames on the horde (heliCrash with T.crash).
  blimp: { name: 'The Zombie Blimp', body: 'blimp', boss: true, fly: true, vehicle: true, alt: [300, 340], carry: 16, troop: ['para'], bombs: 3,
    crash: { radius: 300, dmg: 600, knock: 700, blast: 600 }, w: 280, h: 110, hp: 4600, speed: [44, 52], dmg: 0, coins: [100, 110], jump: 0, mass: 30, atk: 1, eye: '#7CFC4A', heart: 1,
    skins: ['#8a8a7a', '#7a7a6c'], shirts: ['#c83a2a'] },
  // ---- v0.22 LAS VEGAS (the owner's list; built in auto). The big show on the Strip, and the zombies came to watch.
  // The Zombie Magician (top hat, cape, wand): hurt badly, it vanishes in a puff of smoke and pops up further on, ABRACADABRA!
  // (T.blink = { d, at }, magicBlink in js/neon.js: never past the face of your outermost wall.)
  magician: { name: 'Zombie Magician', gear: true, blink: { d: 240, at: [0.6] }, news: true, pop: 'ZOMBIE MAGICIANS!', popLine: 'Hurt them and they vanish... and pop up closer. Finish them fast!',
    w: 30, h: 64, hp: 70, speed: [40, 50], dmg: 11, coins: [4, 6], jump: 420, mass: 1, atk: 0.9, eye: '#e8b8ff', heart: 0.05,
    skins: ['#7fae6a', '#8cb874', '#6f9e5e'], shirts: ['#2a2238', '#3a1a3a'], pants: ['#1e1a28', '#2a2230'] },
  // The Zombie Strongman (Las Vegas's big one): a circus strongman in a leopard leotard with a curly moustache and a giant
  // barbell. Smashes walls three times as hard.
  strongman: { name: 'Zombie Strongman', gear: true, big: true, pop: 'ZOMBIE STRONGMAN!', popLine: 'He bends steel bars... and smashes walls three times as hard!', wallDmg: 3, knock: 1.8,
    w: 54, h: 100, hp: 640, speed: [28, 34], dmg: 30, coins: [16, 20], jump: 0, mass: 8, atk: 1.3, eye: '#ff3a2e', heart: 0.5,
    skins: ['#7fae6a', '#6f9e5e'], shirts: ['#e8b830', '#d8a020'], pants: ['#2a2a2a'] },
  // Zombie Bunnies: The Great Zombini pulls them out of his hat. Small, fast hoppers.
  bunny: { name: 'Zombie Bunny', body: 'bunny', hop: [280, 340], hopGap: [0.12, 0.3], w: 26, h: 30, hp: 30, speed: [120, 150], dmg: 6, coins: [1, 2], jump: 520, mass: 0.5, atk: 0.6, eye: '#ff3a2e', heart: 0.02,
    skins: ['#e8e4dc', '#c8b8a8', '#a89888'], shirts: ['#ffb0c0'] },
  // THE GREAT ZOMBINI (Las Vegas's boss): a giant zombie stage magician in a top hat and a starry cape. Every few seconds he
  // stops, waves his wand and pulls ZOMBIE BUNNIES out of his hat (T.raise, like the Mummy King: raiseMummies with raiseType),
  // and when he's hurt he vanishes and reappears further back (T.blink with d < 0: catch him if you can!).
  zombini: { name: 'The Great Zombini', boss: true, gear: true, raise: 14, raiseType: 'bunny', raiseText: 'ABRACADABRA!', blink: { d: -320, at: [0.75, 0.5, 0.25] },
    w: 84, h: 150, hp: 3200, speed: [40, 46], dmg: 30, coins: [80, 90], jump: 0, mass: 13, atk: 1.2, eye: '#e8b8ff', heart: 1,
    skins: ['#7fae6a'], shirts: ['#2a1a3a'], pants: ['#1a1428'] },
  // ---- v0.25 ZOMBIES THAT CLIMB TOWERS. The Zombie Monkey (escaped from the zoo): quick, climbs any wall (steel too:
  // climbAll), then runs for the nearest tower gun, climbs it and sits on the gun: JAMMED until you shoot it off
  // (towerJam: jamTarget / towerClimb in js/fort.js).
  monkey: { name: 'Zombie Monkey', body: 'monkey', climb: true, climbAll: true, climbSpeed: 150, towerJam: true, news: true, pop: 'ZOMBIE MONKEYS!', popLine: 'They climb your towers and JAM your guns. Shoot them off!',
    w: 28, h: 40, hp: 60, speed: [86, 104], dmg: 8, coins: [3, 5], jump: 560, mass: 0.7, atk: 0.8, eye: '#ffd23f', heart: 0.04,
    skins: ['#6a5a48', '#7a6852', '#5a4c3e'], shirts: ['#c8a080'] },
  dragon: { name: 'The Zombie Dragon', body: 'dragon', boss: true, fly: true, fireproof: true, cold: 2, w: 200, h: 110, hp: 2600, speed: [120, 140], dmg: 20, coins: [90, 100], jump: 0, mass: 20, atk: 1, eye: '#ffd23f', heart: 1,
    skins: ['#4a5a3a', '#52603e'], shirts: ['#c8b890'] },
  // ---- v0.31 THE MOUNTAIN BUNKER (the owner: "something at NORAD", and "the aerial animals make you think a little and the
  // burrowing ones that get in"). The Hazmat Zombie: a yellow hazmat suit and a gas mask. When it falls, its air tank bursts
  // in a TOXIC CLOUD that hurts the zombies walking through it (T.pool 'acid', killZombie): shoot them in the crowd!
  hazmat: { name: 'Hazmat Zombie', gear: true, pool: 'acid', news: true, pop: 'HAZMAT ZOMBIES!', popLine: 'Their air tanks burst into a toxic cloud: shoot them in the crowd!',
    w: 32, h: 64, hp: 80, speed: [38, 48], dmg: 12, coins: [4, 6], jump: 420, mass: 1.1, atk: 1, eye: '#c8ff5a', heart: 0.05,
    skins: ['#7fae6a', '#8cb874'], shirts: ['#e8c820', '#dcbc18'], pants: ['#e0c020'] },
  // The Vent Crawler: a skinny zombie on all fours that crawls into the bunker's AIR DUCTS out on the field and climbs out of a
  // VENT GRATE inside your fort (T.dig + T.vent: updateDiggers in js/fort.js, js/silo.js). Blasts can't reach it in the ducts.
  crawler: { name: 'Vent Crawler', body: 'crawler', dig: true, vent: true, pop: 'VENT CRAWLER!', digSpeed: 1.7,
    w: 44, h: 30, hp: 50, speed: [70, 86], dmg: 10, coins: [3, 5], jump: 460, mass: 0.8, atk: 0.8, eye: '#ff3a2e', heart: 0.04,
    skins: ['#8a9a7a', '#7a8c6c'], shirts: ['#6a6a6a'] },
  // The Rogue Drone: one of the bunker's security quadcopters, gone haywire. It flies straight over your walls to the nearest
  // tower gun, hovers on it and ZAPS it: JAMMED, like a Zombie Monkey sitting on it (pad.jamN), and it zaps anyone up there.
  // Shoot it down! (T.droneJam: droneAI in js/silo.js; rare = exactly as many as the mix says.)
  drone: { name: 'Rogue Drone', body: 'drone', fly: true, droneJam: true, rare: true, news: true, pop: 'ROGUE DRONES!', popLine: 'They fly to your tower guns and JAM them. Shoot them down!',
    w: 46, h: 22, hp: 70, speed: [120, 140], dmg: 8, coins: [5, 7], jump: 0, mass: 0.6, atk: 0.9, eye: '#ff3a2e', heart: 0.02,
    skins: ['#4a5058'], shirts: ['#d8dce0'] },
  // The Lab Mutant (the bunker's big one): a hulking mutant with glowing green veins. Stop hitting it for 2 seconds and it HEALS
  // (T.regen = [share of its health a second, seconds without a hit before it starts]). Keep shooting!
  mutant: { name: 'Lab Mutant', gear: true, big: true, regen: [0.06, 2], pop: 'LAB MUTANT!', popLine: 'It heals if you stop hitting it. Keep shooting!', wallDmg: 2, knock: 1.7,
    w: 56, h: 104, hp: 560, speed: [30, 38], dmg: 28, coins: [16, 20], jump: 0, mass: 8, atk: 1.25, eye: '#9aff4a', heart: 0.5,
    skins: ['#8ab86a', '#7aa85c'], shirts: ['#e8ece8'], pants: ['#5a6a5a'] },
  // SUBJECT ZERO (the Mountain Bunker's boss): a giant lab mutant in a broken containment suit, glowing tubes in its back. It
  // heals FAST if you stop hitting it for 2 seconds, and throws blobs of toxic goo at you.
  subject0: { name: 'Subject Zero', boss: true, gear: true, regen: [0.035, 2], throws: 'goo', wallDmg: 4,
    w: 92, h: 160, hp: 3400, speed: [38, 44], dmg: 36, coins: [90, 100], jump: 0, mass: 14, atk: 1.3, eye: '#9aff4a', heart: 1,
    skins: ['#8ab86a'], shirts: ['#c8ccd0'], pants: ['#4a5258'] },
  // ---- v0.32 CRYSTAL CAVERNS. The cave is DARK: past your walls you only see zombies in the light (js/caverns.js).
  // The Ceiling Crawler: a pale, long-limbed zombie that crawls upside down along the CAVE ROOF (T.ceiling, pose 4) and DROPS
  // into your fort. Shoot it off the ceiling!
  dropper: { name: 'Ceiling Crawler', body: 'dropper', ceiling: true, news: true, pop: 'CEILING CRAWLERS!', popLine: 'They crawl along the cave roof and DROP into your fort. Shoot them off the ceiling!',
    w: 34, h: 40, hp: 60, speed: [70, 84], dmg: 11, coins: [3, 5], jump: 480, mass: 0.9, atk: 0.85, eye: '#ffe14a', heart: 0.05,
    skins: ['#c8d0c0', '#b8c4b0'], shirts: ['#5a5a6a'] },
  // The Glowshroom Zombie: glowing mushrooms grow all over it. It GLOWS (T.glow = how far its light reaches), lighting up the
  // zombies round it in the dark, and when it falls it bursts into glowing spores that light the place up for a while.
  shroom: { name: 'Glowshroom Zombie', gear: true, glow: 95, news: true, pop: 'GLOWSHROOM ZOMBIES!', popLine: 'They glow in the dark... and light up the zombies around them!',
    w: 32, h: 64, hp: 90, speed: [36, 46], dmg: 12, coins: [4, 6], jump: 420, mass: 1.1, atk: 1, eye: '#7affd8', heart: 0.05,
    skins: ['#7fae6a', '#8cb874'], shirts: ['#4a5a3a'], pants: ['#3a3a2a'] },
  // The Cave Troll (the Crystal Caverns' big one): a huge mossy troll with a stalactite for a club. Smashes walls three times as hard.
  troll: { name: 'Cave Troll', gear: true, big: true, pop: 'CAVE TROLL!', popLine: 'A huge troll with a stalactite club. It smashes walls!', wallDmg: 3, knock: 1.9,
    w: 62, h: 112, hp: 760, speed: [26, 32], dmg: 34, coins: [18, 22], jump: 0, mass: 9, atk: 1.4, eye: '#ffb02e', heart: 0.5,
    skins: ['#7a8a6a', '#6a7a5c'], shirts: ['#6a5a40'], pants: ['#4a3a2a'] },
  // THE BAT QUEEN (the Crystal Caverns' boss): a giant zombie bat with a crown of crystals. She hovers under the cave roof in
  // front of your walls and SCREECHES: your lights go out for a moment and bats pour out of her wings (T.raise with raiseType
  // 'bat'; batQueenAI in js/caverns.js). Freeze or zap her and she drops. Her crystal crown lights her up (T.glow), so you can see her in the dark.
  batqueen: { name: 'The Bat Queen', body: 'batqueen', boss: true, fly: true, glow: 130, raise: 24, raiseType: 'bat', w: 190, h: 110, hp: 3000, speed: [110, 130], dmg: 24, coins: [90, 100], jump: 0, mass: 18, atk: 1, eye: '#ff3a2e', heart: 1,
    skins: ['#3a2a3a', '#40303e'], shirts: ['#6a4a7a'] },
  // ---- v0.33 UNCLE BO'S ROADSIDE ZOO (the owner: "funny red neck zoo in the south... including monkeys or gorillas as zombies").
  // Zombie Parrots (from the zoo's bird show) swoop at you squawking BRAINS! (T.squawk: squawk in js/pens.js).
  parrot: { name: 'Zombie Parrot', body: 'parrot', fly: true, squawk: true, news: true, pop: 'ZOMBIE PARROTS!', popLine: 'They swoop at you squawking BRAINS! Shoot them out of the sky!',
    w: 30, h: 26, hp: 36, speed: [150, 175], dmg: 7, coins: [2, 4], jump: 0, mass: 0.4, atk: 0.7, eye: '#ff3a2e', heart: 0.02,
    skins: ['#3aa84a', '#d83a2a', '#2a7ad8'], shirts: ['#ffd23f'] },
  // The Zombie Ostrich: super fast, and it jumps right over wooden walls (vault, like the goat).
  ostrich: { name: 'Zombie Ostrich', body: 'ostrich', vault: { wood: 1 }, sure: true, news: true, pop: 'ZOMBIE OSTRICHES!', popLine: 'Super fast, and they jump right over wooden walls!',
    w: 40, h: 76, hp: 90, speed: [170, 200], dmg: 12, coins: [4, 6], jump: 520, mass: 1.4, atk: 0.8, eye: '#ffd23f', heart: 0.05,
    skins: ['#3a3a3a', '#4a4440'], shirts: ['#e8e0d0'] },
  // The Zombie Raccoon: climbs right over your walls (like a monkey) and STEALS COINS from you (T.thief: it bites your wallet,
  // not you), then leaps back out over the walls and runs for it. Shoot it on the way out and you get your coins back;
  // if it gets away, they're gone. (js/pens.js)
  raccoon: { name: 'Zombie Raccoon', body: 'raccoon', climb: true, climbAll: true, climbSpeed: 140, thief: true, news: true, pop: 'ZOMBIE RACCOONS!', popLine: 'They sneak in and STEAL your coins. Get them before they get away!',
    w: 32, h: 26, hp: 55, speed: [95, 115], dmg: 0, coins: [3, 5], jump: 560, mass: 0.6, atk: 0.8, eye: '#ffd23f', heart: 0.03,
    skins: ['#7a7a80', '#6a6a70'], shirts: ['#2a2a30'] },
  // THE SILVERBACK KING (the zoo's boss): a giant zombie gorilla with a silver back and a crown. He jumps wooden walls, throws
  // rocks at you, and beats his chest (T.scream): the zombies round him go wild and run faster. (Drawn by drawGorilla.)
  silverback: { name: 'The Silverback King', body: 'gorilla', boss: true, vault: { wood: 1 }, scream: true, throws: 'rock',
    w: 120, h: 170, hp: 3600, speed: [44, 52], dmg: 38, coins: [100, 110], jump: 600, mass: 16, atk: 1.3, eye: '#ff3a2e', heart: 1,
    skins: ['#3a3a40', '#34343a'], shirts: ['#9a9aa2'] },
  // ---- v0.34 FLORIDA SWAMP (the owner: "something with florida with crabs gators, etc"). Zombie Flamingos come in pink flocks.
  flamingo: { name: 'Zombie Flamingo', body: 'flamingo', fly: true, news: true, pop: 'ZOMBIE FLAMINGOS!', popLine: 'A whole pink flock of them! Shoot them out of the sky!',
    w: 34, h: 30, hp: 34, speed: [160, 185], dmg: 7, coins: [2, 4], jump: 0, mass: 0.5, atk: 0.7, eye: '#ffd23f', heart: 0.02,
    skins: ['#ff8ab0', '#f878a4', '#ff9ac0'], shirts: ['#2a2a2a'] },
  // Sand Crabs: they burrow into the sand and pop up INSIDE your fort (T.dig, like the Diggers), then scuttle at you.
  sandcrab: { name: 'Sand Crab', body: 'crab', dig: true, scuttle: true, pop: 'SAND CRAB!', digSpeed: 1.6,
    w: 34, h: 22, hp: 50, speed: [80, 96], dmg: 9, coins: [3, 5], jump: 0, mass: 0.7, atk: 0.7, eye: '#1a1a1a', heart: 0.03,
    skins: ['#e8a05a', '#d8904a'], shirts: ['#c87a3a'] },
  // The Zombie Python: a huge snake that WRAPS round your wall and squeezes it (T.wrap: pose 4 while it squeezes a wall).
  python: { name: 'Zombie Python', body: 'python', wrap: true, wallDmg: 2.5, news: true, pop: 'ZOMBIE PYTHONS!', popLine: 'They wrap round your walls and SQUEEZE. Shoot them off!',
    w: 70, h: 24, hp: 160, speed: [44, 54], dmg: 14, coins: [6, 8], jump: 0, mass: 2, atk: 1, eye: '#ffd23f', heart: 0.08,
    skins: ['#8a7a3a', '#7a6a32'], shirts: ['#4a3a1a'] },
  // The Zombie Manatee (the swamp's big one): a huge, slow sea cow that shoves right through your walls. It swims.
  manatee: { name: 'Zombie Manatee', body: 'manatee', big: true, swim: true, pop: 'ZOMBIE MANATEE!', popLine: 'A big, slow, hungry sea cow. It shoves right through walls!', wallDmg: 3, knock: 1.8,
    w: 120, h: 62, hp: 820, speed: [24, 30], dmg: 26, coins: [16, 20], jump: 0, mass: 9, atk: 1.3, eye: '#ff3a2e', heart: 0.5,
    skins: ['#8a9a9a', '#7a8a8c'], shirts: ['#6a7a7a'] },
  // MOMMA GATOR (the swamp's boss): a giant zombie gator with her babies riding on her back. Now and then she shakes and the
  // babies jump off at you (T.raise with raiseType 'croc'); the rest come off when she falls. Drawn by drawGator.
  mommagator: { name: 'Momma Gator', body: 'gator', boss: true, swim: true, raise: 12, raiseType: 'croc', raiseText: 'GET EM, BABIES!', lunge: [0.8, 1.3, 400, 360], ram: 340, wallDmg: 3, knock: 2,
    w: 250, h: 80, hp: 3400, speed: [56, 66], dmg: 34, coins: [100, 110], jump: 0, mass: 15, atk: 1, eye: '#ffcc2e', heart: 1,
    skins: ['#4a6a3a', '#42603a'], shirts: ['#8a9a5a'] },
  // ---- v0.35 APPALACHIAN HOLLOW (the owner: "An appilcha level would be cool"). Zombie Miners (hard hats with headlamps,
  // pickaxes) dig under your walls and pop up inside, like the Diggers, and their pickaxes chew the generator twice as hard.
  miner: { name: 'Zombie Miner', gear: true, dig: true, chew: 2, digSpeed: 1.3, news: true, pop: 'ZOMBIE MINERS!', popLine: 'They dig right under your walls with their pickaxes!',
    w: 32, h: 62, hp: 80, speed: [60, 72], dmg: 12, coins: [4, 6], jump: 480, mass: 1.2, atk: 0.9, eye: '#ffb02e', heart: 0.05,
    skins: ['#8aa070', '#7a9468'], shirts: ['#4a5a7a', '#5a4a3a'], pants: ['#3a4a6a'] },
  // Jug Throwers: they lob flaming clay jugs (SHOT_KINDS.jug in js/bosses.js): a little fire where it lands, and wooden walls catch fire.
  jugger: { name: 'Jug Thrower', gear: true, throws: 'jug', news: true, pop: 'JUG THROWERS!', popLine: 'They throw flaming jugs. Wooden walls catch fire!',
    w: 32, h: 64, hp: 70, speed: [44, 56], dmg: 10, coins: [4, 6], jump: 480, mass: 1.2, atk: 0.9, eye: '#ffe14a', heart: 0.05,
    skins: ['#9ab07a', '#8aa46e'], shirts: ['#c87a3a', '#6a8ac8'], pants: ['#4a6aa0'] },
  // The Zombie Possum PLAYS DEAD: the first time it's badly hurt it flops over on its back (pose 4, z.playDead seconds; bullets
  // and auto-aim leave it alone, explosions don't), then gets right back up (possumAI in js/bridge.js).
  possum: { name: 'Zombie Possum', body: 'possum', possum: true, news: true, pop: 'ZOMBIE POSSUMS!', popLine: 'They PLAY DEAD... then get right back up!',
    w: 38, h: 24, hp: 64, speed: [86, 102], dmg: 8, coins: [3, 5], jump: 380, mass: 0.6, atk: 0.7, eye: '#ff3a2e', heart: 0.03,
    skins: ['#b8b0a8', '#a8a098'], shirts: ['#f0e8e0'] },
  // Zombie Moths fly straight for the light: your generator (mothFlit in js/bridge.js), not you.
  moth: { name: 'Zombie Moth', body: 'moth', fly: true, moth: true, news: true, pop: 'ZOMBIE MOTHS!', popLine: 'They fly straight for the light of your generator!',
    w: 30, h: 24, hp: 26, speed: [120, 150], dmg: 6, coins: [1, 3], jump: 0, mass: 0.3, atk: 0.8, eye: '#ff3a2e', heart: 0.02,
    skins: ['#a89a7a', '#9a8a6a', '#b8a888'], shirts: ['#6a5a4a'] },
  // THE MOTH MONSTER (the hollow's boss): a giant moth with glowing red eyes. Every few seconds it swoops down, grabs a zombie off
  // the field and CARRIES it over your walls into the fort (mothMonsterAI in js/bridge.js). Hit it hard and it drops it;
  // freeze or zap it and it falls.
  mothmon: { name: 'The Moth Monster', body: 'mothmon', boss: true, fly: true, glow: 120, w: 200, h: 130, hp: 3200, speed: [130, 150], dmg: 26, coins: [100, 110], jump: 0, mass: 16, atk: 1, eye: '#ff2a1a', heart: 1,
    skins: ['#5a4a40', '#54463c'], shirts: ['#8a7a60'] },
  // ---- v0.38 TEXAS RANCH (js/ranch.js; the owner: "texas themes, texmex, steers, cowboys"). Zombie Cowboys LASSO you: they twirl
  // a loop and yank you off your wall or tower (cowboyAI). Zombie Longhorns come in HERDS (herdSpawn: the rest of the herd is
  // taken from tonight's queue) and charge your wall horns first. Zombie Armadillos roll up into an armored ball when they're
  // hit (bullets x ROLL.armor, explosions hurt) and roll at your wall fast. Zombie Prairie Dogs dig in and pop up inside,
  // Zombie Vultures circle and dive at you. THE RODEO KING rides a giant zombie bull: it charges your walls, he lassos you,
  // and when the bull falls he jumps off and fights on (minis/mini 'kingrider': rodeoFall).
  cowboy: { name: 'Zombie Cowboy', gear: true, lasso: true, news: true, pop: 'ZOMBIE COWBOYS!', popLine: 'They LASSO you right off your wall or tower! Shoot them first.',
    w: 30, h: 64, hp: 60, speed: [44, 58], dmg: 10, coins: [3, 5], jump: 480, mass: 1.1, atk: 0.9, eye: '#ffd23f', heart: 0.05,
    skins: ['#8aa070', '#9ab07a'], shirts: ['#a83a2a', '#3a5a9a', '#c8a050'], pants: ['#5a4a3a'] },
  longhorn: { name: 'Zombie Longhorn', body: 'longhorn', lunge: [0.6, 1.3, 340, 380], ram: 70, wallDmg: 1.5, herd: [2, 4], news: true, pop: 'ZOMBIE LONGHORNS!', popLine: 'They come in herds. STAMPEDE!',
    w: 84, h: 60, hp: 150, speed: [58, 70], dmg: 14, coins: [5, 7], jump: 0, mass: 3, atk: 1, eye: '#ff3b2e', heart: 0.12,
    skins: ['#8a5a3a', '#a07050', '#6a4a30'], shirts: ['#e8dcc8'] },
  armadillo: { name: 'Zombie Armadillo', body: 'armadillo', roll: true, news: true, pop: 'ZOMBIE ARMADILLOS!', popLine: 'Hit one and it rolls up into an armored ball: bullets bounce off! Blow it up!',
    w: 34, h: 22, hp: 70, speed: [62, 76], dmg: 8, coins: [3, 4], jump: 300, mass: 0.8, atk: 0.8, eye: '#ffb02e', heart: 0.03,
    skins: ['#a89a88', '#988a78'], shirts: ['#c8b8a0'] },
  pdog: { name: 'Zombie Prairie Dog', body: 'pdog', dig: true, chew: 1, digSpeed: 1.4, news: true, pop: 'ZOMBIE PRAIRIE DOGS!', popLine: 'They dig under your walls and pop up INSIDE your fort!',
    w: 22, h: 24, hp: 36, speed: [90, 110], dmg: 6, coins: [2, 3], jump: 380, mass: 0.5, atk: 0.6, eye: '#ffd23f', heart: 0.02,
    skins: ['#b89060', '#a8804e'], shirts: ['#e0c8a0'] },
  vulture: { name: 'Zombie Vulture', body: 'vulture', fly: true, dive: true, news: true, pop: 'ZOMBIE VULTURES!', popLine: 'They circle overhead and dive at you on your walls and towers!',
    w: 40, h: 30, hp: 30, speed: [120, 150], dmg: 8, coins: [2, 3], jump: 0, mass: 0.5, atk: 0.9, eye: '#ff3a2e', heart: 0.03,
    skins: ['#3a3434', '#2e2a2a'], shirts: ['#c86a5a'] },
  rodeo: { name: 'The Rodeo King', body: 'rodeo', boss: true, lasso: true, lunge: [0.8, 1.6, 420, 460], ram: 260, knock: 2, wallDmg: 3, minis: 1, mini: 'kingrider',
    w: 120, h: 150, hp: 2600, speed: [40, 48], dmg: 30, coins: [90, 100], jump: 0, mass: 14, atk: 1.2, eye: '#ff2a1a', heart: 1,
    skins: ['#5a3a2a', '#4e3424'], shirts: ['#e8e0d0'] },
  kingrider: { name: 'The Rodeo King', gear: true, boss: true, lasso: true, w: 44, h: 96, hp: 1200, speed: [58, 66], dmg: 24, coins: [40, 50], jump: 520, mass: 6, atk: 1, eye: '#ff2a1a', heart: 0.6,
    skins: ['#7a9a68'], shirts: ['#2a6ab8'], pants: ['#2e2a36'] },
  // ---- v0.40 (js/kings.js): ZOMBIE WOLVES that leap over every wall, and two new rodent kings with their little ones.
  // leapAll = jumps any wall (fortContact), pack = howMany takes the square root of the horde (like big ones), herd = packs.
  wolf: { name: 'Zombie Wolf', body: 'wolf', leapAll: true, pack: true, herd: [2, 4], news: true, pop: 'ZOMBIE WOLVES!', popLine: 'They run in packs and LEAP OVER ANY WALL. Even steel!',
    w: 60, h: 42, hp: 60, speed: [205, 240], dmg: 10, coins: [3, 4], jump: 820, mass: 1.4, atk: 0.6, eye: '#ffe14a', heart: 0.04,
    skins: ['#7a7f86', '#6a6e74', '#8a8478'], shirts: ['#c8c4bc'] },
  hamster: { name: 'Zombie Hamster', body: 'hamster', knock: 0.5, w: 24, h: 18, hp: 10, speed: [170, 210], dmg: 4, coins: [1, 1], jump: 420, mass: 0.3, atk: 0.5, eye: '#ff3a2e', heart: 0.02,
    skins: ['#d8a060', '#c89050', '#e8c890'], shirts: ['#f4e8d0'] },
  gpig: { name: 'Zombie Guinea Pig', body: 'gpig', knock: 0.6, w: 34, h: 24, hp: 22, speed: [130, 160], dmg: 6, coins: [1, 2], jump: 420, mass: 0.5, atk: 0.6, eye: '#ff3a2e', heart: 0.02,
    skins: ['#c8783a', '#3a3030', '#d8b890'], shirts: ['#f0ece4'] },
  // The Hamster King rolls in a giant hamster ball (ball = his shield all round; it charges at walls like the bull), then on foot.
  hamking: { name: 'The Hamster King', body: 'hamking', boss: true, ball: true, shield: 700, spill: 8, spillType: 'hamster', lunge: [0.6, 1.4, 420, 420], ram: 220, wallDmg: 2,
    w: 116, h: 116, hp: 1400, speed: [118, 132], dmg: 22, coins: [40, 50], jump: 0, mass: 9, atk: 0.9, eye: '#ff2e2e', heart: 1,
    skins: ['#d89a50'], shirts: ['#c8283a'] },
  // The Guinea Pig King: "WHEEK WHEEK!" and a stampede of guinea pigs comes running (raiseRun, raiseN at a time).
  gpking: { name: 'The Guinea Pig King', body: 'gpking', boss: true, raise: 24, raiseType: 'gpig', raiseN: 4, raiseRun: true, raiseText: 'WHEEK WHEEK!',
    w: 116, h: 96, hp: 1700, speed: [64, 76], dmg: 24, coins: [40, 50], jump: 0, mass: 10, atk: 1, eye: '#ff2e2e', heart: 1,
    skins: ['#c8783a'], shirts: ['#6a2a9a'] },
  // ---- v0.43 ARMORED ZOMBIES (js/armor.js): each needs a different way in. shield = the armor's strength (x L.hp). pack = howMany
  // takes the square root of the horde (with the full horde the Military Base's last INSANE night had 138 armored soldiers and 28 bubbles).
  steelshield: { name: 'Steel Shield Zombie', gear: true, steel: true, pack: true, shield: 1, news: true, pop: 'STEEL SHIELD ZOMBIES!', popLine: 'Bullets bounce off their steel shields. Blow them up, burn them, zap them, or shoot them from behind!',
    w: 36, h: 64, hp: 90, speed: [40, 50], dmg: 14, coins: [6, 8], jump: 420, mass: 2, atk: 1, eye: '#ff4b3b', heart: 0.08,
    skins: ['#7fa865', '#8fb573'], shirts: ['#4a4f58', '#3a3f47'] },
  armorvest: { name: 'Body Armor Soldier', gear: true, armor: 'vest', pack: true, shield: 180, news: true, pop: 'BODY ARMOR SOLDIERS!', popLine: 'Bullets barely dent their armor until it cracks. Explosions, the Railgun and the Sniper go right through!',
    w: 32, h: 64, hp: 80, speed: [58, 72], dmg: 13, coins: [6, 8], jump: 520, mass: 1.4, atk: 0.9, eye: '#ffb02e', heart: 0.08,
    skins: ['#7fa865', '#8fb573', '#9cbf7a'], shirts: ['#55603e', '#4a5436'], pants: ['#4a5236', '#3e4630'] },
  fireman: { name: 'Firefighter Zombie', gear: true, fireproof: true, wallDmg: 2, news: true, pop: 'FIREFIGHTER ZOMBIES!', popLine: 'Fire does nothing to them, and their axes chop your walls. Use bullets, ice or explosions!',
    w: 34, h: 64, hp: 110, speed: [52, 64], dmg: 15, coins: [6, 8], jump: 480, mass: 1.6, atk: 1, eye: '#ffd23f', heart: 0.08,
    skins: ['#8fb573', '#7fa865'], shirts: ['#c8a040', '#b89030'] },
  knight: { name: 'Knight Zombie', gear: true, armor: 'plate', pack: true, burn: 1.5, shield: 350, news: true, pop: 'KNIGHT ZOMBIES!', popLine: 'Bullets ping off their plate armor. Burn them, zap them with lightning, or blast the armor off!',
    w: 40, h: 72, hp: 140, speed: [34, 42], dmg: 22, coins: [10, 14], jump: 380, mass: 3, atk: 1.2, eye: '#ff3a2e', heart: 0.12,
    skins: ['#7fa865', '#8fb573'], shirts: ['#7a2a3a', '#2a4a7a'] },
  shieldgen: { name: 'Shield Generator Zombie', gear: true, bubble: { r: 115, regen: 9 }, pack: true, shield: 320, news: true, pop: 'SHIELD GENERATOR!', popLine: 'Its backpack throws a force bubble over the zombies round it. Pop it (lightning pops it fast), then get them!',
    w: 34, h: 64, hp: 90, speed: [44, 54], dmg: 10, coins: [8, 10], jump: 460, mass: 1.4, atk: 0.9, eye: '#7fd0ff', heart: 0.1,
    skins: ['#8fb573', '#9cbf7a'], shirts: ['#e8ecf2', '#d8dee8'] },
  // ---- v0.44 ZOMBIE SIEGE WEAPONS (js/siege.js). vehicle = too big to freeze, pin or lift, x1 / x1.5 / x2 on the difficulties
  // (howMany); burn = wooden (fire x2); siege = which one. skin = the wood, shirt = the crew.
  catapult: { name: 'Zombie Catapult', body: 'catapult', siege: 'catapult', vehicle: true, burn: 2, news: true, pop: 'ZOMBIE CATAPULT!', popLine: 'They are BUILDING a catapult out on the field. Smash it before it is finished!',
    w: 110, h: 80, hp: 420, speed: [34, 40], dmg: 0, coins: [16, 22], jump: 0, mass: 14, atk: 1, eye: '#ff3b2e', heart: 0.3,
    skins: ['#8a6a44', '#7a5a3a'], shirts: ['#8fb573'] },
  trebuchet: { name: 'Zombie Trebuchet', body: 'trebuchet', siege: 'trebuchet', vehicle: true, burn: 2, news: true, pop: 'ZOMBIE TREBUCHET!', popLine: 'Far out on the field: it throws fireballs right over your walls at the generator. Long guns!',
    w: 150, h: 140, hp: 760, speed: [26, 30], dmg: 0, coins: [26, 34], jump: 0, mass: 20, atk: 1, eye: '#ff3b2e', heart: 0.5,
    skins: ['#8a6a44', '#7a5a3a'], shirts: ['#8fb573'] },
  siegetower: { name: 'Zombie Siege Tower', body: 'siegetower', siege: 'tower', vehicle: true, burn: 2, carry: 8, troop: ['walker', 'runner', 'leaper', 'walker'], news: true, pop: 'ZOMBIE SIEGE TOWER!', popLine: 'When it reaches your wall, zombies pour out over the top. Burn it or blow it up first!',
    w: 110, h: 190, hp: 900, speed: [20, 24], dmg: 0, coins: [22, 30], jump: 0, mass: 24, atk: 1, eye: '#ff3b2e', heart: 0.5,
    skins: ['#8a6a44', '#7a5a3a'], shirts: ['#8fb573'] },
};
// How hard each kind of animal knocks you back when it hits you.
const KNOCK = { sheep: 1.4, roo: 1.9, bear: 1.5, mower: 1.8, rat: 1.4, yeti: 1.6, gator: 1.8, ztank: 2, mech: 2, longhorn: 1.6, rodeo: 2, wolf: 1.3, hamking: 1.8, gpking: 1.6 };
const PANTS = ['#3a3f5a', '#4a4038', '#2f3a2f', '#50463a', '#3a2f3f'];
// Part 2: zombies drop more coins than in Part 1 (v0.2, the owner: "not enough coins to spend on the fort and guns": 2x).
// v0.3 sends 2.5x the zombies (HORDE in js/game.js), so 1.5x each still pays more per fort than v0.2 did.
const COIN_MULT = 1.1;   // v0.10: about 2x as many zombies again, so a little less each (a fort still pays more than before)
const ZTYPE_NAMES = Object.keys(ZTYPES);
// v0.16 Mountain Peak: how much the slope slows them down climbing it (speed / (1 + CLIMB_SLOW x steepness); big ones
// (mass 3+) 1.4x as much). At the steep edge a walker goes about 60% as fast. Sure-footed ones (T.sure) don't slow down.
const CLIMB_SLOW = 1.1;
// How many kills one zombie of this kind is worth in the end: itself, plus whatever pops out of it
// (a slime blob = 3: itself and two little blobs). The kill counter uses it (waveSize in js/game.js).
const brood = type => { const T = ZTYPES[type]; return T ? 1 + (T.minis || 0) * (T.mini ? brood(T.mini) : 1) + (T.raise || 0) + (T.carry || 0) + (T.spill || 0) : 1; };   // (spill: the Hamster King's babies, v0.40)   // (troops in a vehicle: v0.14)

// The look of a zombie (also used by Wi-Fi guests to rebuild zombies from the host's updates).
// ci = which skin, shirt and pants colors. sz = how big this one is (they come in different sizes).
function makeZombieBody(type, ci, sz = 1) {
  const T = ZTYPES[type], skin = T.skins[ci[0]] || T.skins[0];
  return { type, T, ci, sz, w: T.w * sz, h: T.h * sz, skin, dark: shade(skin, -0.28), shirt: T.shirts[ci[1]] || T.shirts[0], pants: T.pants ? T.pants[ci[2] % T.pants.length] || T.pants[0] : PANTS[ci[2]] || PANTS[0], eye: T.eye };
}

function spawnZombie(type) {
  const T = ZTYPES[type], L = G.level;
  // Zombies come in from both edges of the map and head for the fort.
  const one = oneSided(L), side = one || Math.random() < 0.5 ? 1 : -1;   // a one-sided fort (v0.8): they all come from the right
  // v0.10: in a one-sided fort they appear just past the right edge of the screen (never nearer than G.fort.edge, past the
  // last build spot), so there's no long wait while they cross the whole map.
  const x = one && G.fort ? clamp(G.camX + VW + rand(30, 260), G.fort.edge, L.worldW - 20) : side < 0 ? rand(20, 60) : L.worldW - rand(20, 60);
  const y = T.fly ? GROUND - rand(150, 230) : groundAt(x);   // crows fly in (and on Mountain Peak they start down the slope)
  const crowd = 1 + 0.35 * (Math.max(1, G.players.length) - 1);    // tougher with more players
  const ci = [randi(0, T.skins.length - 1), randi(0, T.shirts.length - 1), randi(0, PANTS.length - 1)];
  const sz = T.boss ? 1 : +rand(0.88, 1.14).toFixed(2);   // a bit bigger or smaller (bigger ones are tougher)
  const z = makeZombieBody(type, ci, sz);
  const D = diffOf(), hp = T.hp * L.hp * crowd * sz * D.hp;   // HARD and INSANE: tougher (js/game.js)
  Object.assign(z, {
    uid: ++G.uid, x, y, prevY: y, vx: 0, vy: 0, kbx: 0, pose: 0,
    chargeCd: rand(1.2, 2.6), chargeT: 0, windT: 0, hopCd: rand(0, 0.4), hopV: 0, wasAir: false, swoopCd: rand(1, 2.5), swoopT: 0, throwCd: rand(1.5, 2.6), throwT: 0,
    hp, maxHp: hp, speed: rand(T.speed[0], T.speed[1]) * L.speed * D.speed,
    dmg: T.dmg, atkRate: T.atk, atkCd: 0.6, atkAnim: 0, jumpV: T.jump, jumpCd: rand(0.4, 1.4), stompCd: 3, stomping: false,
    mass: T.mass, facing: -side, onGround: true, onPlat: null, flash: 0, dead: false, deadT: 0,
    phase: rand(10), walkT: rand(10),
    voice: rand(0.88, 1.12), groanT: rand(0.6, 4),   // every zombie sounds a little different
  });
  if (T.shield) z.shield = z.maxShield = T.shield * L.hp * crowd;   // the Riot Zombie's shield (js/specials.js)
  if (T.scream) z.screamCd = rand(1.5, 3.5);
  if (T.drops) spiderStart(z);   // spiders come down from above (js/creatures.js)
  if (T.chute && G.fort) paraStart(z);   // paratroopers float down over the fort (js/fort.js)
  if (T.boss) G.boss = z;
  if ((T.big || T.news) && T.pop && G.bigSeen && !G.bigSeen[type]) { G.bigSeen[type] = 1; toast(`${T.pop} ${T.popLine || 'Here comes a big one!'}`); }   // v0.13 BIG zombies (v0.16: and new ones)
  if (T.dig && G.fort) { z.y = GROUND; G.diggers.push(z); return z; }   // underground: out of reach until it pops up (js/fort.js)
  G.zombies.push(z);
  if (T.herd && G.fort) herdSpawn(z);   // a Zombie Longhorn brings its herd (v0.38, js/ranch.js)
  if ((type === 'runner' || type === 'leaper') && Math.random() < 0.5) Sound.zombie(z, 'screech');
  else if (T.body && !T.boss && Math.random() < 0.4) Sound.zombie(z, 'groan');   // a bark, a baa, a caw...
  return z;
}

function updateZombies(dt) {
  const zs = G.zombies;
  for (const z of zs) {
    z.flash = Math.max(0, z.flash - dt);
    if (z.dead) {
      if (z.T.sea) { z.deadT += dt; z.y = groundAt(z.x) + z.deadT * 28; if (G.krak && G.krak.by === z.uid) G.krak = null; continue; }   // a sunk boat or the Kraken goes down into the sea (v0.19; its tentacle too)
      z.deadT += dt; z.vy += GRAV * dt; z.prevY = z.y; z.y += z.vy * dt; z.x += z.kbx * dt; z.kbx *= Math.exp(-5 * dt); land(z);
      if (z.onGround && onSlopeGround(z)) z.kbx = Math.max(z.kbx, 300 * slopeAt(z.x));   // (Mountain Peak: they slide down the slope)
      if (z.boomT > 0 && (z.boomT -= dt) <= 0) bombieBlast(z);   // a Bomb Carrier's bomb goes off (js/specials.js)
      if ((z.T.body === 'heli' || z.T.body === 'dragon' || z.T.body === 'blimp') && !z.crashed && (z.onGround || z.deadT > 1)) heliCrash(z);   // KABOOM (js/bosses.js; the dragon too, v0.17)
      if (z.T.body === 'mech' && !z.crashed && z.deadT > 0.5) zombieMechBlast(z);   // the Zombie Mech blows up (js/mech.js)
      if (z.wreckT && z.wreckT.length) { z.wreckT[0] -= dt; if (z.wreckT[0] <= 0) { z.wreckT.shift(); wreckBoom(z); } }   // ...and again, and again (v0.18)
      continue;
    }
    z.atkCd -= dt; z.jumpCd -= dt; z.atkAnim = Math.max(0, z.atkAnim - dt);
    if (z.sticky > 0) z.sticky = Math.max(0, z.sticky - dt);
    if (z.shocked > 0) z.shocked = Math.max(0, z.shocked - dt);
    if (z.rage > 0) z.rage -= dt;   // a Screamer made it go wild (js/specials.js)
    if (z.march > 0) z.march -= dt;   // marching to a Zombie Drummer's beat (js/mech.js)
    if (z.shieldFlash > 0) z.shieldFlash -= dt;
    if (z.spiked > 0) z.spiked -= dt;   // walking over a spike strip (js/fort.js)
    if (z.sand > 0) z.sand -= dt;       // sinking in quicksand (js/fort.js)
    if (z.fuse > 0 && burnFuse(z, dt)) continue;   // the Bomb Carrier's fuse ran out: BOOM
    if (z.T.drum) drumBeat(z, dt);   // Washington DC's Zombie Drummer (js/mech.js)
    if (z.T.squawk) squawk(z, dt);   // the Roadside Zoo's parrots (js/pens.js)
    if (z.T.wrap && z.pose === 4 && (z.wrapT = (z.wrapT || 0) - dt) <= 0) z.pose = 0;   // a python that let go of the wall (v0.34)
    if (z.T.regen && z.hp < z.maxHp && !(G.t - (z.hitT || -99) <= z.T.regen[1]) && !(z.frozen > 0 || z.shocked > 0 || z.pinned > 0)) {   // (v0.36: not while frozen, zapped or pinned)   // a Lab Mutant (and Subject Zero) heals when nobody hits it for a while (v0.31)
      z.hp = Math.min(z.maxHp, z.hp + z.maxHp * z.T.regen[0] * dt);
      if (Math.random() < dt * 6) addPart({ type: 'spark', x: z.x + rand(-z.w / 2, z.w / 2), y: z.y - rand(10, z.h), vx: rand(-10, 10), vy: -70, g: 0, life: 0.5, size: 2.6, col: '#9aff4a' });
    }
    if (z.T.blink) magicBlink(z);   // Las Vegas's magicians vanish and pop up somewhere else when hurt (js/neon.js)
    if (z.T.body === 'heli' || z.T.body === 'blimp') { heliAI(z, dt); zombieGroan(z, dt); continue; }   // flies over the field and drops paratroopers (js/bosses.js)
    if (z.T.body === 'dragon' && !(z.frozen > 0 || z.shocked > 0)) { dragonAI(z, dt); zombieGroan(z, dt); continue; }   // hovers and breathes fire (v0.17; frozen or zapped, it drops)
    if (z.T.body === 'batqueen' && !(z.frozen > 0 || z.shocked > 0)) { batQueenAI(z, dt); zombieGroan(z, dt); continue; }   // hovers under the cave roof and screeches (v0.32, js/caverns.js; frozen or zapped, she drops)
    if (z.T.body === 'mothmon' && !(z.frozen > 0 || z.shocked > 0)) { mothMonsterAI(z, dt); zombieGroan(z, dt); continue; }   // swoops down and carries zombies over your walls (v0.35, js/bridge.js; frozen or zapped, it drops)
    if (z.heldBy && carriedAI(z, dt)) { zombieGroan(z, dt); continue; }   // hanging from the Moth Monster's claws (v0.35)
    if (z.twist) { twistHold(z, dt); continue; }   // spinning up inside a Texas twister (v0.38, js/ranch.js)
    if (z.flung) { flungAI(z, dt); zombieGroan(z, dt); continue; }   // flung by a lasso or a twister: in the air until it lands (v0.38)
    if (z.T.possum && z.pose === 4 && possumAI(z, dt)) continue;   // a Zombie Possum playing dead (v0.35, js/bridge.js)
    if (z.T.body === 'kraken') {   // the Oil Rig's Kraken: in the sea, slamming its tentacles (v0.19, js/bosses.js; frozen or zapped, it can't)
      if (z.frozen > 0) z.frozen = Math.max(0, z.frozen - dt);
      if (z.pinned > 0) z.pinned = Math.max(0, z.pinned - dt);
      krakenAI(z, dt); zombieGroan(z, dt); continue;
    }
    if (z.T.siege && siegeAI(z, dt)) { zombieGroan(z, dt); continue; }   // a Zombie Catapult, Trebuchet or Siege Tower (v0.44, js/siege.js)
    if (z.T.body === 'boat' && !(z.frozen > 0 || z.shocked > 0)) {   // a Zombie Boat: across the sea to the ladder (v0.19, js/bosses.js)
      boatAI(z, dt); z.x = clamp(z.x + (z.vx + z.kbx) * dt, 30, G.level.worldW - 30); z.kbx *= Math.exp(-3 * dt);
      z.prevY = z.y; z.y = groundAt(z.x); z.vy = 0; z.onGround = true; z.walkT += dt; continue;
    }
    if (z.pinned > 0) z.pinned = Math.max(0, z.pinned - dt);   // a harpoon through it (pinZombie in js/game.js)
    if (z.roped > 0) z.roped = Math.max(0, z.roped - dt);   // held by a player's lasso (v0.38, js/ranch.js)
    if (z.buried > 0) z.buried = Math.max(0, z.buried - dt);   // under the avalanche's snow (buryZombie in js/fort.js)
    if (z.T.heave) boulderGiantAI(z, dt);   // the Boulder Giant's heave (js/fort.js)
    // Frozen solid by a Cryo Grenade or the Cryo Cannon, zapped by an electric barrel or the Tesla Gun, pinned to the
    // ground by a harpoon, or buried by an avalanche: no walking, no biting (crows fall out of the sky, climbers off the wall).
    if (z.frozen > 0 || z.shocked > 0 || z.pinned > 0 || z.buried > 0 || z.roped > 0) {
      if (z.climbW) { z.climbW = null; z.pose = 0; }
      if (z.towerP) releaseJam(z);   // (a Zombie Monkey falls off the tower)
      if (z.ceil) ceilingFall(z);   // (and a Ceiling Crawler off the cave roof: v0.36, it used to jump back up when it thawed)
      if (z.frozen > 0) {
        z.frozen -= dt;
        if (z.frozen <= 0) { z.frozen = 0; sparks(z.x, z.y - z.h * 0.5, 12, -Math.PI / 2, Math.PI, '#dff8ff', 260); Sound.play('crack', z.x); }
      }
      z.vy = Math.min(z.vy + GRAV * dt, 1400); z.prevY = z.y; z.y += z.vy * dt;
      z.x = clamp(z.x + z.kbx * dt, 10, G.level.worldW - 10); z.kbx *= Math.exp(-7 * dt);
      land(z); fortClamp(z);
      continue;
    }
    if (z.howlT > 0 && wolfHowl(z, dt)) continue;   // a wolf pack's leader howling before it runs in (v0.40, js/kings.js)
    if (z.eatT > 0 && bbqEat(z, dt)) continue;   // stopped to eat at a Texas BBQ smoker (v0.38, js/ranch.js)
    if (z.T.lasso && cowboyAI(z, dt)) { zombieGroan(z, dt); continue; }   // a Zombie Cowboy twirling his lasso (v0.38)
    if (z.fleeing && thiefFlee(z, dt)) { zombieGroan(z, dt); continue; }   // a Zombie Raccoon running off with your coins (v0.33, js/pens.js)
    if (z.T.ceiling && ceilingCrawl(z, dt)) { zombieGroan(z, dt); continue; }   // a Ceiling Crawler up on the cave roof (v0.32, js/caverns.js)
    if (z.T.droneJam && droneAI(z, dt)) { zombieGroan(z, dt); continue; }   // a Rogue Drone flying to a tower gun to jam it (v0.31, js/silo.js)
    if (z.climbW) { climbWall(z, dt); zombieGroan(z, dt); continue; }   // a Zombie Climber going up a wall (js/fort.js)
    if (z.towerP) { towerClimb(z, dt); zombieGroan(z, dt); continue; }   // a Zombie Monkey up a tower, jamming its gun (v0.25, js/fort.js)
    if (z.dropping) { spiderDrop(z, dt); continue; }   // still coming down on its thread (js/creatures.js)
    if (z.T.burrow && G.fort && z.onGround && (z.upT = (z.upT === undefined ? 4 : z.upT) - dt) <= 0) { z.dive = true; continue; }   // a mole dives back down (burrowDown in js/fort.js)
    if (z.chute) { paraDrop(z, dt); continue; }        // still floating down on its parachute (js/fort.js)
    if (z.T.statue && statueStill(z, dt)) continue;    // a mannequin someone is looking at doesn't move
    const target = z.T.fly ? nearestPlayer(z.x, z.y) : fortTarget(z), body = z.T.body;   // the generator, or a player close by (js/fort.js)
    if (target && target.bbq && z.onGround && Math.abs(target.x - z.x) < 16) { bbqStart(z, target.bbq); continue; }   // at the BBQ: dinner time (v0.38)
    if (target && target.tower && z.onGround && Math.abs(target.x - z.x) < JAM.reach) { startTowerClimb(z, target.tower); continue; }   // a Zombie Monkey at a tower: up it goes (v0.25)
    // Up on the castle roof or a tower with what it wants below (a paratrooper landed up there over the generator): it drops
    // down, like you pressing DOWN. It used to stand on the roof over the generator all night, and the night never ended. (v0.26)
    if (z.dropT > 0) z.dropT -= dt;
    else if (z.onPlat && z.onGround && z.onPlat.kind !== 'fortwall' && target && target.y > z.y + 40 && Math.abs(target.x - z.x) < 260) { z.dropT = 0.3; z.onGround = false; z.onPlat = null; }
    if (z.T.fly) { if (z.T.moth && G.fort) mothFlit(z, dt); else updateFlyer(z, target, dt); if (z.T.dive) z.pose = target && Math.hypot(target.x - z.x, target.y - 40 - z.y) < 170 ? 1 : 0;   // (a Zombie Vulture dives, v0.38)
      zombieGroan(z, dt); continue; }   // (Zombie Moths fly for the generator's light, v0.35, js/bridge.js)
    let sp = z.speed * (0.8 + 0.25 * Math.sin(G.t * 3 + z.phase)) * (z.rage > 0 ? SCREAM.fast : z.march > 0 ? DRUM.fast : 1);   // (march: a Zombie Drummer's beat, js/mech.js)
    if (z.T.roll) sp *= armadilloAI(z, dt);   // a Zombie Armadillo rolled up into a ball rolls fast (v0.38, js/ranch.js)
    if (z.T.scuttle) sp *= Math.sin(G.t * 5 + z.phase * 3) > -0.2 ? 1.5 : 0.1;   // crabs: quick bursts, then a stop
    if (z.spiked > 0) sp *= z.T.boss ? 0.8 : 0.55;   // spikes slow them down
    if (z.onPlat && z.onPlat.bridge) sp *= BRIDGE.slow;   // the wobbly rope bridge over Appalachian Hollow's ravine (v0.35, js/bridge.js)
    if (!z.T.sure && onSlopeGround(z)) { const sl = slopeAt(z.x); sp /= 1 + (G.level.ravine ? (sl > 0 ? BRIDGE.up : BRIDGE.down) * Math.abs(sl) : CLIMB_SLOW * Math.max(0, sl)) * (z.mass >= 3 ? 1.4 : 1); }   // Mountain Peak: a hard climb up the slope; Appalachian Hollow: a scramble down into the ravine and a long climb up out of it (v0.35)
    if (z.T.fish && !(G.level.sea && inSea(z))) sp *= 0.35;   // a shark out of the water just flops about (v0.19)
    if (target) {
      const dx = target.x - z.x, adx = Math.abs(dx), dir = dx >= 0 ? 1 : -1;
      const charging = z.chargeT > 0;
      if (adx > 4 && !charging) z.facing = dir;
      // Bite (or punch, swipe, headbutt) any player we're touching.
      for (const p of G.players) {
        if (p.dead || wallBetween(z, p)) continue;   // no biting through a wall
        const pdx = p.x - z.x, reach = z.w / 2 + p.w / 2 + 4;
        if (Math.abs(pdx) < reach && p.y - p.h < z.y && p.y > z.y - z.h) {
          if (z.chargeT > 0) {   // a charging sheep slams right into you
            hurtPlayer(p, Math.round(z.dmg * 1.3), z.facing, 1.8);
            z.chargeT = 0; z.pose = 0; z.chargeCd = rand(2, 3.4); z.kbx -= z.facing * 160; z.atkAnim = 0.35; z.atkCd = z.atkRate;
            Sound.zombie(z, 'attack');
            continue;
          }
          sp = 0;
          if (z.atkCd <= 0) { z.atkCd = z.atkRate; z.atkAnim = 0.35; Sound.zombie(z, 'attack'); if (z.T.thief) { thiefSteal(z, p); continue; } hurtPlayer(p, z.dmg, pdx >= 0 ? 1 : -1, z.T.knock || KNOCK[body] || 1); }   // (a Zombie Raccoon bites your wallet: js/pens.js)
        }
      }
      z.vx = adx < 6 ? 0 : dir * sp;
      const touching = fortContact(z, target, dt);
      if (touching) { z.vx = 0; sp = 0; }   // smashing a wall or the generator (js/fort.js)
      if (body === 'truck' || body === 'taxi') truckAI(z, touching, dt);   // rams the wall, unloads, backs up, rams again (js/bosses.js)
      // Stuck in sticky slime (js/barrels.js) or quicksand (js/fort.js): a slow wade, and no charging, hopping or jumping.
      const stuck = z.sticky > 0 || z.sand > 0;
      if (stuck) { z.vx *= z.T.boss ? 0.45 : SLIME_SLOW; z.chargeT = z.windT = 0; if (!(z.raiseT > 0)) z.pose = 0; }
      if (z.sand > 0) z.vx *= z.T.boss ? 0.75 : 0.7;   // quicksand holds them even tighter than slime
      if (z.lava > 0) { z.lava -= dt; z.vx *= MOAT.slow; }   // wading through the Volcano's lava moat (js/fort.js)
      if (z.wet > 0) { z.wet -= dt; z.vx *= z.T.floor ? 1 : z.T.swim ? FLOOD.swim : FLOOD.slow; }   // the Dam's flood or the sea: a slow wade (swimmers go faster; T.floor walks the sea floor at his own pace, js/fort.js)
      if (z.T.raise) mummyKingAI(z, dt);   // stops and raises mummies from the sand (js/bosses.js; The Great Zombini pulls bunnies out of his hat)
      if (z.T.shell) tankAI(z, dt);        // parks out of reach and shells your walls (js/bosses.js)
      if ((body === 'sheep' || body === 'mower' || body === 'gator' || canCharge(z)) && !stuck) sheepCharge(z, target, z.T.ram ? ramRange(z, adx) : adx, dir, dt);   // Mr. Mower, gators, penguins, snakes and Captain Crab charge like a sheep (the Zombie Bull charges at walls: js/fort.js)
      if (body === 'rodeo' && z.twirlT > 0) z.pose = 3;   // the Rodeo King twirling his lasso while his bull walks (v0.38, js/ranch.js)
      if (z.T.throws && !stuck) {   // snowballs, goo, junk and rocks (js/bosses.js); in a fort only at a player in reach, not at the generator
        const tp = G.fort ? nearestPlayer(z.x, z.y) : target;
        if (tp && (!G.fort || Math.abs(tp.x - z.x) < 700)) bossThrowAI(z, tp, Math.abs(tp.x - z.x), tp.x >= z.x ? 1 : -1, dt);
      }
      if (z.T.bomb) bombieAI(z, target, adx);         // lights the fuse when it's close (js/specials.js)
      if (z.T.scream) screamAI(z, target, z.T.boss ? 0 : adx, dir, dt);   // (the Silverback King beats his chest out on the field too, v0.33)   // stops and SCREAMS now and then
      if ((body === 'roo' || body === 'slime' || body === 'mascot' || body === 'catfish' || body === 'bunny') && !stuck) rooHop(z, target, adx, dir, sp, dt);   // slime blobs, the Mega Mascot and Las Vegas's zombie bunnies hop too
      else if (!stuck && z.onGround && !(z.chargeT > 0) && !(z.windT > 0) && !(z.throwT > 0) && !(z.fuse > 0) && !(z.screamT > 0) && !(z.raiseT > 0)) {
        if (target.y < z.y - 24 && adx < 170 && z.jumpCd <= 0) {
          // You're up on something: try to jump up after you.
          z.vy = -z.jumpV * rand(0.9, 1.05); z.onGround = false; z.jumpCd = rand(1.0, 2.2);
        } else if ((z.type === 'leaper' || body === 'gorilla') && adx < 260 && adx > 60 && z.jumpCd <= 0 && Math.abs(target.y - z.y) < 40) {
          z.vy = -480; z.kbx += dir * 360; z.onGround = false; z.jumpCd = rand(2, 3.2);
          Sound.zombie(z, 'screech');
        } else if ((body === 'dog' || body === 'wolf' || body === 'rat' || body === 'spider') && adx < (body === 'rat' && z.T.boss ? 330 : 230) && adx > 70 && z.jumpCd <= 0 && Math.abs(target.y - z.y) < 40) {
          const big = body === 'rat' && z.T.boss ? 1 : 0;   // the Rat King's pounce is HUGE (little sewer rats pounce like dogs)
          z.vy = -360 - big * 160; z.kbx += dir * (430 + big * 520); z.onGround = false; z.jumpCd = rand(1.6, 2.6) + big;   // POUNCE
          Sound.zombie(z, 'screech');
        } else if (z.T.boss && body !== 'sheep' && body !== 'mower' && body !== 'gator' && body !== 'ztank' && body !== 'bgiant' && !z.T.lunge) {
          z.stompCd -= dt;
          if (z.stompCd <= 0 && adx < 600) { z.vy = -520; z.onGround = false; z.stomping = true; z.stompCd = rand(4, 6); }
        }
      }
    } else { z.vx = Math.sin(G.t + z.phase) * z.speed * 0.3; z.chargeT = z.windT = 0; z.pose = 0; }   // nobody left: shamble around
    z.vy = Math.min(z.vy + GRAV * dt, 1400);
    z.x = clamp(z.x + (z.vx + z.kbx) * dt, 10, G.level.worldW - 10);
    z.kbx *= Math.exp(-(z.kbx > 0 && onSlopeGround(z) ? 2.5 : 7) * dt);   // knocked back down a mountain slope, it tumbles a long way
    z.prevY = z.y; z.y += z.vy * dt;
    land(z);
    fortClamp(z);   // walls stop them (js/fort.js)
    if (z.stomping && z.onGround) { z.stomping = false; bossStomp(z); }
    // King Roo (and the Sludge Monster) shake the ground when they land from a big hop.
    if ((body === 'roo' || body === 'slime' || body === 'mascot' || body === 'catfish') && z.T.boss && z.onGround && z.wasAir) { z.stompCd -= 1; if (z.stompCd <= 0) { bossStomp(z); z.stompCd = 3; } }
    if (body === 'slime' && z.onGround && z.wasAir) slimeLand(z);   // splat! (js/specials.js)
    z.wasAir = !z.onGround;
    z.walkT += dt * (Math.abs(z.vx) / 12 + 0.6);
    zombieGroan(z, dt);
    if (z.T.boss) bossExtras(z, dt);   // js/bosses.js
  }
  // Push zombies apart a little so they look like a crowd instead of one blob. (Not the Oil Rig's boats and Kraken, T.sea:
  // the swimmers go round and under them; the Kraken used to hold the whole horde back like a wall, v0.19. Nor the Zombie Wolves,
  // T.leapAll: they slip through the crowd to the wall and leap it; behind a boss at the wall they never reached it, v0.40. Nor
  // the siege weapons, v0.44: the siege tower shoved a finished catapult all the way to the wall as it rolled past.)
  for (let i = 0; i < zs.length; i++) {
    const a = zs[i]; if (a.dead || a.T.fly || a.T.sea || a.T.leapAll || a.T.siege) continue;
    for (let j = i + 1; j < zs.length; j++) {
      const b = zs[j]; if (b.dead || b.T.fly || b.T.sea || b.T.leapAll || b.T.siege || Math.abs(a.y - b.y) > 30) continue;
      const d = b.x - a.x, min = (a.w + b.w) * 0.35;
      if (Math.abs(d) < min) {
        const push = (min - Math.abs(d)) * 0.5 * (d >= 0 ? 1 : -1), tot = a.mass + b.mass;
        a.x -= push * (b.mass / tot); b.x += push * (a.mass / tot);
      }
    }
  }
  for (let i = zs.length - 1; i >= 0; i--) {
    if (zs[i].dead && zs[i].deadT > 1.7) zs.splice(i, 1);
    else if (zs[i].dive && !zs[i].dead) burrowDown(zs.splice(i, 1)[0]);   // back underground for a moment (js/fort.js)
  }
  if (G.boss && G.boss.dead && !zs.includes(G.boss)) G.boss = null;
}
// Moan now and then (only the ones near the screen, so it doesn't turn into mush).
function zombieGroan(z, dt) {
  z.groanT -= dt;
  if (z.groanT > 0) return;
  z.groanT = z.type === 'brute' || z.T.boss ? rand(3.5, 7) : rand(3, 8);
  if (z.x > G.camX - 250 && z.x < G.camX + VW + 250) Sound.zombie(z, 'groan');
}
// Sheep: stop and paw the ground (pose 1), then charge straight ahead (pose 2). It can't turn while charging!
// T.lunge = [wind-up, lunge time, lunge speed, range] for the ones that charge their own way (penguins, snakes...).
function sheepCharge(z, target, adx, dir, dt) {
  const L = z.T.lunge;
  z.chargeCd -= dt;
  if (z.windT > 0) {
    z.windT -= dt; z.vx = 0; z.pose = 1;
    if (z.windT <= 0) { z.chargeT = L ? L[1] : z.T.boss ? 1.7 : 1.25; z.pose = 2; Sound.zombie(z, 'screech'); }
    return;
  }
  if (z.chargeT > 0) {
    z.chargeT -= dt; z.pose = 2;
    z.vx = z.facing * (L ? L[2] : z.T.boss ? 430 : 340) * G.level.speed;
    if (Math.random() < dt * 18) dust(z.x - z.facing * z.w * 0.4, z.y, 1);
    if (z.chargeT <= 0 || z.x <= 14 || z.x >= G.level.worldW - 14) { z.chargeT = 0; z.pose = 0; z.chargeCd = rand(2.2, 3.6); }
    return;
  }
  z.pose = 0;
  if (z.onGround && z.chargeCd <= 0 && adx < (L ? L[3] : 440) && adx > 60 && Math.abs(target.y - z.y) < 50 && !(z.throwT > 0)) { z.windT = L ? L[0] : z.T.boss ? 0.7 : 0.55; z.facing = dir; }
}
// Kangaroos only move by hopping. Up on a platform? One huge jump.
// Slime blobs hop the same way, with their own hop height and a squishy wait between hops (T.hop, T.hopGap).
function rooHop(z, target, adx, dir, sp, dt) {
  if (!z.onGround) { z.vx = z.hopV; return; }
  z.vx = 0; z.hopCd -= dt;
  if (z.hopCd > 0 || adx < 10 || z.throwT > 0) return;
  const T = z.T, up = target.y < z.y - 24 && adx < 240, hop = T.hop || [380 * (T.boss ? 1.15 : 1), 470 * (T.boss ? 1.15 : 1)];
  z.vy = -(up ? z.jumpV : rand(hop[0], hop[1])); z.onGround = false;
  z.hopV = dir * sp * (up ? 1.1 : 1.9) * clamp(adx / 140, 0.25, 1);
  z.hopCd = T.hopGap ? rand(T.hopGap[0], T.hopGap[1]) : T.boss ? rand(0.35, 0.6) : rand(0.08, 0.28);
  if (up || (!T.hop && Math.random() < 0.15)) Sound.zombie(z, 'screech');
}
// Crows: circle around above you, then dive down to peck (pose 2) and fly back up.
function updateFlyer(z, target, dt) {
  let gx, gy, fast = false;
  z.pose = 0;
  if (target) {
    const dx = target.x - z.x;
    z.swoopCd -= dt;
    const bat = z.T.body === 'bat';   // bats flutter about all over the place and swoop more often
    if (z.swoopT > 0) {
      z.swoopT -= dt; z.pose = 2; fast = true;
      gx = target.x; gy = target.y - 34;
      if (z.swoopT <= 0) z.swoopCd = bat ? rand(0.8, 1.7) : rand(1.4, 2.8);
    } else {
      const side = dx >= 0 ? -1 : 1;
      gx = target.x + side * 150 + Math.sin(G.t * 1.3 + z.phase) * 70;
      gy = Math.min(target.y, GROUND) - 150 + Math.sin(G.t * 2.1 + z.phase) * 28;
      if (bat) { gx += Math.sin(G.t * 5.3 + z.phase * 3) * 45; gy += Math.sin(G.t * 7.1 + z.phase) * 30; }
      if (z.swoopCd <= 0 && Math.abs(dx) < 340) { z.swoopT = 1.1; Sound.zombie(z, 'screech'); }
    }
    for (const p of G.players) {   // peck!
      if (p.dead) continue;
      if (Math.abs(p.x - z.x) < z.w / 2 + p.w / 2 && p.y - p.h < z.y && p.y > z.y - z.h && z.atkCd <= 0) {
        z.atkCd = z.atkRate; z.atkAnim = 0.35; Sound.zombie(z, 'attack'); hurtPlayer(p, z.dmg, p.x >= z.x ? 1 : -1);
        z.swoopT = 0; z.swoopCd = rand(1.4, 2.4); z.vy = -260;
      }
    }
  } else { gx = z.x + Math.sin(G.t * 0.7 + z.phase) * 120; gy = GROUND - 170; }
  const sp = z.speed * (fast ? 2 : 1);
  const wantX = clamp((gx - z.x) * 2.2, -sp, sp), wantY = clamp((gy - z.y) * 2.6, -sp, sp);
  const k = Math.min(1, dt * (fast ? 4 : 2.5));
  z.vx += (wantX - z.vx) * k; z.vy += (wantY - z.vy) * k;
  z.x = clamp(z.x + (z.vx + z.kbx) * dt, 10, G.level.worldW - 10);
  z.kbx *= Math.exp(-6 * dt);
  z.prevY = z.y; z.y = clamp(z.y + z.vy * dt, 60, GROUND - 2);
  if (Math.abs(z.vx) > 25) z.facing = z.vx > 0 ? 1 : -1;
  z.onGround = false;
  z.walkT += dt * 15;   // wing flaps
}

function bossStomp(z) {
  G.shake = Math.max(G.shake, 12);
  dust(z.x - 30, z.y, 8); dust(z.x + 30, z.y, 8);
  ring(z.x, z.y - 4, 230, '#c8f0a0', 0.45);
  Sound.play('stomp', z.x);
  if (Math.random() < 0.5) Sound.zombie(z, 'groan');
  for (const p of G.players) {
    if (!p.dead && p.onGround && Math.abs(p.x - z.x) < 240 && Math.abs(p.y - z.y) < 10) {
      hurtPlayer(p, 14, p.x >= z.x ? 1 : -1);
      p.vy = -520;
    }
  }
}

// Returns true when a Riot Zombie's shield stopped the hit (then a bullet stops there too).
function hurtZombie(z, dmg, kx, ky, showNum = true, flash = true) {
  if (z.dead) return false;
  if (G.bubbles && G.bubbles.length && bubbleBlock(z, dmg)) return true;   // inside a Shield Generator's force bubble (v0.43, js/armor.js)
  if (z.T.steel && !G.noShield && G.hitKind !== 'flame' && G.hitKind !== 'slug' && !G.hitSteep && kx && Math.sign(kx) === -z.facing && !(z.frozen > 0)) { steelHit(z, kx); return true; }   // a steel shield never breaks; fire curls round it, sniper slugs punch through, a steep shot from up high goes over it (v0.43)
  if (z.shield > 0 && (inBall(z) || (!z.T.ball && !z.T.steel && !z.T.armor && !z.T.bubble && !G.noShield && kx && Math.sign(kx) === -z.facing && !(z.frozen > 0)))) { shieldHit(z, dmg, kx); return true; }   // js/specials.js (the Hamster King's ball: every hit, all the way round: inBall, v0.40)
  if (z.frozen > 0) dmg *= FROZEN_HURT;   // frozen zombies take extra damage (js/grenades.js)
  if (z.T.stone) dmg *= G.blasting ? STONE.blast : STONE.hit;   // a Marble Statue: bullets chip it, explosions crack it (js/mech.js)
  if (z.T.roll && z.pose === 4 && !G.blasting) dmg *= ROLLUP.armor;
  if (z.T.armor && z.shield > 0) dmg = armorHit(z, dmg);   // body armor and plate (v0.43, js/armor.js)   // a rolled-up Zombie Armadillo: bullets ping off (v0.38)
  z.hp -= dmg; z.hitT = G.t;   // (hitT: a Lab Mutant only heals when it hasn't been hit for a while, v0.31)
  if (flash) z.flash = 0.07;
  z.kbx += kx / z.mass;
  if (z.climbW && Math.abs(kx) / z.mass > 140) { z.climbW = null; z.pose = 0; }   // a big hit knocks a climber off the wall
  if (z.towerP && Math.abs(kx) / z.mass > 140) releaseJam(z, true);   // ...and a Zombie Monkey off a tower (v0.25)
  if (ky && !z.T.boss) z.vy += ky / z.mass;
  if (showNum) hitNum(z.uid, z.x, z.y - z.h - 8, dmg);   // js/fx.js: hits close together add up
  if (dmg >= 200) hitStop(0.06);
  if (z.hp <= 0) killZombie(z, kx);
  else { Sound.zombie(z, 'hit'); if (z.T.possum && !z.played && z.hp < z.maxHp * POSSUM.at && !z.heldBy) possumFlop(z); if (z.T.roll && !(z.rollT > 0) && !(G.t < z.rollCd) && !z.flung && !z.twist) armadilloRoll(z); }   // a Zombie Possum plays dead (v0.35, js/bridge.js)
  return false;
}
function killZombie(z, kx) {
  if (z.towerP) releaseJam(z);   // (a Zombie Monkey on a tower: the gun works again, v0.25)
  z.dead = true; z.deadT = 0;
  z.kbx += Math.sign(kx || 1) * 120; z.vy = -180;
  G.run.kills++;
  z.chargeT = z.windT = 0; z.pose = 0;
  goo(z.x, z.y - z.h * 0.5, z.T.boss ? 60 : 14, Math.sign(kx || 1), z.T.boss ? 2 : 1, gooPal(z));
  Sound.zombie(z, z.T.boss ? 'roar' : 'die');
  if (z.loot > 0) { dropCoins(z.x, z.y - z.h * 0.5, z.loot); addText(z.x, z.y - z.h - 20, 'GOT YOUR COINS BACK!', '#ffd23f', 12); z.loot = 0; }   // a Zombie Raccoon drops what it stole (v0.33)
  if (!z.noCoins) dropCoins(z.x, z.y - z.h * 0.5, Math.round(randi(z.T.coins[0], z.T.coins[1]) * COIN_MULT * ((G.level && G.level.coinK) || 1)));   // (coinK: Endless Survival pays less a zombie, so it isn't a coin farm for the forts, v0.28)   // more than Part 1: there's a fort to build too
  if (Math.random() < z.T.heart) G.coins.push({ kind: 'heart', val: 25, x: z.x, y: z.y - z.h * 0.6, vx: rand(-80, 80), vy: -380, t: 0, spin: 0 });
  if (z.type === 'bloater') bloaterPop(z);
  if (z.type === 'kingbloat') kingBloatPop(z);   // js/bosses.js
  if (z.T.raise) raiseMummies(z, z.T.raise - (z.raised || 0));   // the Mummy King's last mummies climb out (js/bosses.js)
  if (z.T.carry) bailOut(z);                     // the troops still in a wrecked vehicle jump out (js/bosses.js)
  if (z.T.spill) hamSpill(z);                    // the Hamster King's babies, if his ball never cracked (v0.40, js/kings.js)
  if (z.T.fly && (z.T.body === 'heli' || z.T.body === 'dragon')) z.kbx += z.facing * 170;   // it keeps going forward as it falls
  if (z.type === 'rodeo') rodeoFall(z);          // the Rodeo King's bull falls: he jumps off and fights on (v0.38, js/ranch.js)
  else if (z.T.mini) splitZombie(z);             // slime blobs split in two (js/specials.js)
  if (z.T.pool === 'fire' && !z.T.fly) G.pools.push({ kind: 'fire', x: z.x, y: groundAt(z.x), w: 46, t: 3, max: 3, dps: 30, tick: 0 });   // a Magma Zombie leaves burning lava (v0.17)
  else if (z.T.glow && G.level.cave) caveSpores(z);   // a Glowshroom Zombie bursts into glowing spores (v0.32, js/caverns.js)
  else if (z.T.pool === 'acid') {   // a Hazmat Zombie's air tank bursts: a toxic cloud that hurts the zombies walking through it (v0.31)
    G.pools.push({ kind: 'acid', x: z.x, y: groundAt(z.x), w: 90, t: 4, max: 4, dps: 40, tick: 0 });
    smoke(z.x, z.y - z.h * 0.5, 8, 16, '#9be36a'); Sound.play('hiss', z.x);
  }
  if (z.T.bomb && !(z.boomT > 0)) z.boomT = BOMB.delay;   // the bomb goes off a moment later (so bombs set each other off one by one)
  z.fuse = z.screamT = z.rage = 0;
  if (z.T.boss) {
    G.shake = 20; flashAt(z.x, z.y - 60, 200); fireBurst(z.x, z.y - 60, 30, 1.4); hitStop(0.14);
    banner(`${z.T.name.toUpperCase()} IS DOWN!`, 'Grab all those coins!', 2.4, '#FFD23F');
    Sound.play('boom', z.x);
  }
}
// SPLAT! A bloater bursts and the goo hurts everything nearby (it can set off other bloaters too).
function bloaterPop(z) {
  const x = z.x, y = z.y - z.h * 0.5;
  goo(x, y, 30, 0, 1.6); ring(x, y, 110, '#c8f05a', 0.45); flashAt(x, y, 90);
  G.shake = Math.max(G.shake, 9);
  Sound.play('splat', x);
  for (const q of G.zombies) if (!q.dead && q !== z && Math.hypot(q.x - x, (q.y - q.h / 2) - y) < 110) hurtZombie(q, 55, (Math.sign(q.x - x) || 1) * 300, -200, true);
  for (const p of G.players) if (!p.dead && Math.hypot(p.x - x, (p.y - 32) - y) < 85) hurtPlayer(p, 12, Math.sign(p.x - x) || 1);
  blastBarrels(x, y, 110);   // and barrels (js/barrels.js)
}
// Spills coins out of a zombie. Bigger piles come out as some 5-coins.
// v0.15: with hundreds of zombies dying a second (the Super Fortress), past COIN_CAP flying coins the rest go straight
// into the wallet of whoever is closest, so the screen doesn't fill up with coins.
const COIN_CAP = 260;
function dropCoins(x, y, total) {
  if (G.coins.length > (G.level && G.level.finale ? COIN_CAP / 4 : COIN_CAP)) {   // (the Super Fortress: a quarter, it's a flood)
    const p = nearestPlayer(x, y) || G.players[0];
    if (p && total > 0) { p.prof.coins += total; G.run.coins[p.id] = (G.run.coins[p.id] || 0) + total; p.coinPulse = 1; }
    return;
  }
  while (total > 0) {
    const val = total >= 5 && Math.random() < 0.7 ? 5 : 1;
    total -= val;
    G.coins.push({ kind: 'coin', val, x, y, vx: rand(-160, 160), vy: rand(-420, -220), t: 0, spin: rand(6) });
  }
}

// ---- Drawing --------------------------------------------------------------
function zLeg(c, x, y, ang, pants, foot, bw) {
  c.save(); c.translate(x, y); c.rotate(ang);
  fillRR(c, -3.5 * bw, 0, 7 * bw, 21, 2.5, pants);
  fillRR(c, -3.5 * bw, 19, 7 * bw + 4, 5, 2, foot);
  c.restore();
}
function zArm(c, x, y, ang, skin, sleeve, bw) {
  c.save(); c.translate(x, y); c.rotate(ang);
  fillRR(c, -2, -3.5 * bw, 9, 7 * bw, 3, sleeve);
  fillRR(c, 5, -3 * bw, 18, 6 * bw, 3 * bw, skin);
  c.fillStyle = skin;
  c.fillRect(21, -3 * bw, 4.5, 1.6 * bw); c.fillRect(21, -0.7 * bw, 5, 1.6 * bw); c.fillRect(21, 1.5 * bw, 4, 1.4 * bw);
  c.restore();
}
function drawZombie(c, z) {
  if (z.rage > 0 && !z.dead) drawRage(c, z);   // a Screamer made it go wild (js/specials.js)
  if (z.T.body) { drawAnimal(c, z); return; }
  const s = z.h / 62, king = z.type === 'kingbloat', road = z.type === 'roadhulk', big = z.type === 'brute' || z.type === 'boss' || z.type === 'giant' || z.type === 'breaker' || z.type === 'mummyking' || z.type === 'juggernaut' || z.type === 'deepdiver' || z.type === 'statue' || z.type === 'drummer' || z.type === 'cgiant' || z.type === 'strongman' || z.type === 'zombini' || z.type === 'mutant' || z.type === 'subject0' || z.type === 'troll' || z.type === 'kingrider' || road;
  const gear = z.T.gear;   // the Sewer update's zombies have extra things to draw (js/specials.js)
  const bw = king ? 1.6 : road ? 1.5 : big ? 1.4 : z.type === 'bloater' ? 1.5 : z.type === 'runner' ? 0.85 : z.type === 'tiny' ? 0.95 : 1;
  const fl = z.flash > 0;
  const skin = fl ? '#ffffff' : z.skin, dark = fl ? '#eeeeee' : z.dark, shirt = fl ? '#ffffff' : z.shirt, pants = fl ? '#eeeeee' : z.pants;
  c.save(); c.translate(z.x, z.y);
  if (z.onGround && onSlopeGround(z)) c.rotate(clamp(Math.atan(slopeAt(z.x)), -0.9, 0.9) * (z.dead ? 1 : -0.3));   // Mountain Peak: leaning into the climb (lying on the slope)
  if (z.dead) { c.rotate(-z.facing * Math.min(1, z.deadT * 3) * 1.45); c.globalAlpha = clamp((1.7 - z.deadT) / 0.6, 0, 1); }
  c.scale(z.facing * s, s);
  if (z.pose === 4 && z.type === 'climber') { drawClimber(c, z, fl); c.restore(); return; }   // clinging to a wall (js/specials.js)
  if (z.T.chute && z.pose === 3 && !z.dead) drawParachute(c, z, fl);   // a Paratrooper floating down (js/specials.js)
  const walk = z.dead ? 0 : Math.sin(z.walkT);
  if (z.type === 'diver') diverLegs(c, z, pants, bw, fl);   // js/specials.js: waddling in big flippers (it bobs and rocks the body above too)
  else { zLeg(c, -3 * bw, -26, walk * 0.45, pants, dark, bw); zLeg(c, 3 * bw, -26, -walk * 0.45, pants, dark, bw); }
  c.save(); c.translate(0, -25);
  c.rotate((z.type === 'runner' ? 0.3 : z.type === 'leaper' ? 0.22 : 0.08) + Math.sin(G.t * 2 + z.phase) * 0.03);
  const atk = z.atkAnim > 0 ? Math.sin((1 - z.atkAnim / 0.35) * Math.PI) : 0;
  zArm(c, -1 * bw, -21, -0.04 + Math.sin(z.walkT + 1) * 0.08 - atk * 0.9, dark, shirt, bw);
  const tw = 9 * bw;
  poly(c, [-tw, -26, tw, -26, tw, -3, tw * 0.55, 1, tw * 0.15, -3, -tw * 0.25, 2, -tw * 0.6, -2, -tw, 1], shirt);
  poly(c, [tw * 0.05, -17, tw * 0.6, -13, tw * 0.15, -9], skin);
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(-tw, -26, tw * 0.5, 27);
  if (z.type === 'boss' || z.type === 'giant') for (let i = 0; i < 3; i++) poly(c, [-tw + 2, -24 + i * 8, -tw - 9, -30 + i * 8, -tw + 1, -18 + i * 8], z.type === 'boss' ? '#d8d0b8' : '#8a8a7a');
  if (road) roadHulkBody(c, tw, fl);   // js/bosses.js: a studded leather vest and chains
  if (gear) gearBody(c, z, tw, fl);    // js/specials.js: a police vest, a hi-vis vest and a sack of junk...
  if (z.type === 'bloater' || king) {   // a big wobbly belly that glows when it's about to pop
    const wob = 1 + Math.sin(G.t * 6 + z.phase) * 0.05, belly = fl ? '#ffffff' : '#c8d86a';
    circle(c, 4, -11, (king ? 18 : 14) * wob, belly);
    c.fillStyle = fl ? '#eeeeee' : '#8a9a3a';
    for (const [bx, by, br] of [[-2, -16, 2.4], [8, -6, 2], [3, -19, 1.6], [10, -14, 1.8]]) circle(c, bx, by, br);
    if (!z.dead && z.hp < z.maxHp * 0.5) { c.globalAlpha = 0.3 + Math.sin(G.t * 14) * 0.2; circle(c, 4, -11, 17 * wob, '#e8ff7a'); c.globalAlpha = 1; }
  }
  // head
  c.save(); c.translate(3, -34); c.rotate(0.14 + Math.sin(G.t * 3 + z.phase) * 0.08 - (z.T.scream && z.pose === 1 && !z.dead ? 0.45 : 0));   // a Screamer throws its head back
  fillRR(c, -8, -9, 17, 18, 7, skin);
  c.fillStyle = dark; c.fillRect(-7, -9, 9, 4); c.fillRect(-8, -3, 3, 5);
  if (z.type === 'runner') poly(c, [-8, -7, -5, -14, -2, -8, 1, -15, 3, -8, 6, -13, 8, -6], '#2a2a2a');
  if (z.type === 'brute') { c.strokeStyle = '#2a1a1a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, -6); c.lineTo(4, -8); for (let i = -4; i <= 3; i += 2.5) { c.moveTo(i, -9); c.lineTo(i + 0.5, -5); } c.stroke(); }
  const still = z.T.statue && z.pose === 3;   // a mannequin standing still has a blank face
  if (!z.dead && !still) {
    const ga = c.globalAlpha;
    c.globalAlpha = ga * 0.35; circle(c, 5, -2, 3.6, z.eye); circle(c, 0.5, -2.5, 3, z.eye);
    c.globalAlpha = ga; circle(c, 5, -2, 1.7, z.eye); circle(c, 0.5, -2.5, 1.3, z.eye);
  } else {
    c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(3.5, -3.5); c.lineTo(6.5, -0.5); c.moveTo(6.5, -3.5); c.lineTo(3.5, -0.5); c.stroke();
  }
  if (!still) {
    c.fillStyle = '#2a0f12'; c.fillRect(1, 3, 7, 3);
    c.fillStyle = '#e8e0c8'; c.fillRect(2, 3, 1.5, 1.5); c.fillRect(5, 3, 1.5, 1.5);
  }
  if (king) kingBloatHead(c, z, fl);   // js/bosses.js: his little crown, and goo in his mouth
  if (road) roadHulkHead(c, fl);      // js/bosses.js: a mohawk and goggles
  if (gear) gearHead(c, z, fl);       // js/specials.js: a riot helmet, a hard hat, a bandana, long hair
  c.restore();
  const armA = gear ? gearArm(z, atk) : -0.06 + Math.sin(z.walkT) * 0.08 - atk * 1.15;
  zArm(c, 2 * bw, -21, armA, skin, shirt, bw);
  if (road) roadHulkPad(c, bw, fl);   // js/bosses.js: a spiked metal shoulder pad
  if (gear) gearHand(c, z, bw, armA, fl);   // js/specials.js: the bomb, or the brick about to be thrown
  c.restore();
  if (z.shield > 0 && !z.dead) drawRiotShield(c, z);   // js/specials.js
  c.restore();
}
function drawZombieBars(c) {
  for (const z of G.zombies) {
    if (z.dead || z.T.boss || z.hp >= z.maxHp || (G.level.cave && !caveSees(z))) continue;   // (not in the dark of a cave)
    const w = z.w + 10, x = z.x - w / 2, y = z.T.wrap && z.pose === 4 ? z.y - 104 : z.y - z.h - 16;   // (a python coiled round a wall is drawn taller, v0.34)
    fillRR(c, x - 1, y - 1, w + 2, 6, 3, 'rgba(0,0,0,.55)');
    fillRR(c, x, y, w * clamp(z.hp / z.maxHp, 0, 1), 4, 2, '#ff5a5a');
  }
}

// ---- Zombie animals -------------------------------------------------------
// Each one is drawn facing right with its feet at (0, 0), at its normal size (BASE_H tall), then scaled.
const BASE_H = { dog: 30, sheep: 42, roo: 78, crow: 22, bear: 66, mower: 100, rat: 70, yeti: 146, gator: 64, bat: 20, slime: 36,
  penguin: 34, snake: 14, spider: 26, crab: 22, gull: 22, mascot: 160, catfish: 66, scorpion: 24, ztank: 110, mole: 26, groundhog: 36, worm: 120, beetle: 58,
  bull: 74, bigfoot: 120, mammoth: 110, gorilla: 96, heli: 80, truck: 100, goat: 40, bgiant: 160, golem: 120, dragon: 110, hippo: 80, boat: 60, shark: 34, kraken: 160, mech: 170, taxi: 56, blimp: 110, bunny: 30, crawler: 30, drone: 22, dropper: 40, batqueen: 110, parrot: 26, ostrich: 76, raccoon: 26, flamingo: 30, python: 24, manatee: 62, monkey: 40, possum: 24, moth: 24, mothmon: 130, longhorn: 60, armadillo: 22, pdog: 24, vulture: 30, rodeo: 150, wolf: 44, hamster: 18, gpig: 24, hamking: 120, gpking: 100, catapult: 80, trebuchet: 140, siegetower: 190 };
function zEye(c, x, y, r, col, dead) {
  if (dead) {
    c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.1;
    c.beginPath(); c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); c.stroke();
    return;
  }
  const ga = c.globalAlpha;
  c.globalAlpha = ga * 0.35; circle(c, x, y, r * 2.1, col);
  c.globalAlpha = ga; circle(c, x, y, r, col);
}
function ribs(c, x, y, n, h, col = 'rgba(40,20,20,0.55)') {
  c.strokeStyle = col; c.lineWidth = 1; c.beginPath();
  for (let i = 0; i < n; i++) { c.moveTo(x + i * 3, y); c.lineTo(x + i * 3 + 1, y + h); }
  c.stroke();
}
function drawAnimal(c, z) {
  const b = z.T.body, s = z.h / BASE_H[b], fl = z.flash > 0;
  const col = { fur: fl ? '#ffffff' : z.skin, dark: fl ? '#eeeeee' : z.dark, two: fl ? '#ffffff' : z.shirt, fl };
  c.save(); c.translate(z.x, z.y);
  if (z.onGround && onSlopeGround(z) && !z.T.fly && b !== 'goat' && b !== 'bgiant') c.rotate(clamp(Math.atan(slopeAt(z.x)), -0.5, 0.5));   // Mountain Peak: standing along the slope (the goat and the Boulder Giant do it themselves: slopeTilt in js/creatures.js)
  if (z.dead) {   // (a tank, the worm and the truck don't fall over; a helicopter nose-dives)
    if (b === 'heli' || b === 'dragon' || b === 'blimp' || b === 'drone' || b === 'batqueen' || b === 'mothmon') c.rotate(z.facing * Math.min(0.7, z.deadT * 1.6));   // a nose-dive (v0.17: it used to tip nose-up)
    else if (b !== 'ztank' && b !== 'worm' && b !== 'truck' && b !== 'boat' && b !== 'shark' && b !== 'kraken' && b !== 'mech' && b !== 'taxi' && b !== 'crawler' && b !== 'dropper' && b !== 'ostrich' && b !== 'raccoon' && b !== 'flamingo' && b !== 'python' && b !== 'manatee' && b !== 'possum' && b !== 'moth' && b !== 'longhorn' && b !== 'armadillo' && b !== 'pdog' && b !== 'vulture' && b !== 'rodeo' && b !== 'wolf' && b !== 'hamster' && b !== 'gpig' && b !== 'hamking' && b !== 'gpking' && b !== 'catapult' && b !== 'trebuchet' && b !== 'siegetower') c.rotate(-z.facing * Math.min(1, z.deadT * 3) * 1.45);
    c.globalAlpha = clamp((1.7 - z.deadT) / 0.6, 0, 1);
  }
  c.scale(z.facing * s, s);
  const atk = z.atkAnim > 0 ? Math.sin((1 - z.atkAnim / 0.35) * Math.PI) : 0;
  ({ dog: drawDog, sheep: drawSheep, roo: drawRoo, crow: drawCrow, bear: drawBear, mower: drawMower, rat: drawRat, yeti: drawYeti, gator: drawGator, bat: drawBat, slime: drawSlimeBlob,
    penguin: drawPenguin, snake: drawSnake, spider: drawSpider, crab: drawCrab, gull: drawGull, mascot: drawMascot, catfish: drawCatfish, scorpion: drawScorpion, ztank: drawZombieTank, mole: drawMole, groundhog: drawGroundhog, worm: drawWorm, beetle: drawBeetle,
    bull: drawBull, bigfoot: drawBigfoot, mammoth: drawMammoth, gorilla: drawGorilla, heli: drawZombieHeli, truck: drawZombieTruck, goat: drawGoat, bgiant: drawBoulderGiant, golem: drawGolem, dragon: drawDragon, hippo: drawHippo, boat: drawZombieBoat, shark: drawShark, kraken: drawKraken, mech: drawZombieMech, taxi: drawZombieTaxi, blimp: drawZombieBlimp, bunny: drawZombieBunny, crawler: drawCrawler, drone: drawRogueDrone, dropper: drawDropper, batqueen: drawBatQueen, parrot: drawParrot, ostrich: drawOstrich, raccoon: drawRaccoon, flamingo: drawFlamingo, python: drawPython, manatee: drawManatee, monkey: drawMonkey, possum: drawPossum, moth: drawZombieMoth, mothmon: drawMothMonster, longhorn: drawLonghorn, armadillo: drawArmadillo, pdog: drawPrairieDog, vulture: drawVulture, rodeo: drawRodeoKing, wolf: drawZombieWolf, hamster: drawZombieHamster, gpig: drawZombieGuineaPig, hamking: drawHamsterKing, gpking: drawGuineaPigKing, catapult: drawZombieCatapult, trebuchet: drawZombieTrebuchet, siegetower: drawZombieSiegeTower })[b](c, z, col, atk);
  c.restore();
}
function dogLeg(c, x, y, ang, color, len = 14) {
  c.save(); c.translate(x, y); c.rotate(ang);
  fillRR(c, -2.1, 0, 4.2, len, 2, color); fillRR(c, -2.2, len - 2, 6, 3, 1.5, color);
  c.restore();
}
function drawDog(c, z, k, atk) {
  const run = z.dead ? 0 : Math.sin(z.walkT * 1.4), air = !z.onGround && !z.dead;
  const wag = Math.sin(G.t * 10 + z.phase);
  c.strokeStyle = k.dark; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-14, -19); c.quadraticCurveTo(-20, -23 + wag * 2, -25, -26 + wag * 3); c.stroke();   // tail
  dogLeg(c, -11, -15, air ? -0.95 : run * 0.65, k.dark);
  dogLeg(c, 10, -16, air ? 0.95 : -run * 0.65, k.dark);
  c.fillStyle = k.fur; c.beginPath(); c.ellipse(0, -19, 16, 7.5, -0.05, 0, Math.PI * 2); c.fill();
  c.fillStyle = k.dark; c.beginPath(); c.ellipse(-2, -24, 11, 2.5, -0.05, 0, Math.PI * 2); c.fill();   // fur along the back
  c.fillStyle = k.two; c.beginPath(); c.ellipse(-1, -17, 6.5, 4, 0, 0, Math.PI * 2); c.fill();          // rotten bare patch
  ribs(c, -5, -20, 3, 5);
  dogLeg(c, -8, -15, air ? -1.05 : -run * 0.65, k.fur);
  dogLeg(c, 12, -16, air ? 1.05 : run * 0.65, k.fur);
  c.save(); c.translate(15, -23); c.rotate(-0.12 + atk * 0.3 + (air ? 0.25 : 0) + Math.sin(G.t * 4 + z.phase) * 0.05);
  poly(c, [0, -4, 2, -12, 6, -5], k.dark);                       // ear
  fillRR(c, -3, -6, 12, 10, 4, k.fur);                           // head
  fillRR(c, 7, -3, 10, 5.5, 2.5, k.fur);                         // snout
  circle(c, 17, -1.6, 1.7, '#141414');                           // nose
  c.save(); c.translate(8, 2.5); c.rotate(0.12 + atk * 0.65);    // jaw opens to bite
  fillRR(c, 0, -1, 9, 3, 1.5, k.dark);
  c.fillStyle = '#e8e0c8'; c.fillRect(2, -2, 1.3, 1.8); c.fillRect(5, -2, 1.3, 1.8); c.fillRect(7.5, -2, 1.3, 1.8);
  c.restore();
  c.fillStyle = '#e8e0c8'; c.fillRect(10, 1.5, 1.3, 1.8); c.fillRect(13, 1.5, 1.3, 1.8);   // top teeth
  zEye(c, 6, -2.5, 1.5, z.eye, z.dead);
  c.restore();
}
function drawSheep(c, z, k, atk) {
  const walk = z.dead ? 0 : Math.sin(z.walkT * 1.2), wind = z.pose === 1, charge = z.pose === 2;
  const shake = wind ? Math.sin(G.t * 40) * 1.2 : 0, lean = charge ? 0.12 : wind ? -0.08 : 0;
  c.save(); c.rotate(lean); c.translate(shake, 0);
  const legC = k.fl ? '#eeeeee' : '#262420';
  for (const [x, ph, near] of [[-13, 0, 0], [8, 1, 0], [-9, 1, 1], [12, 0, 1]]) {
    const a = (ph ? walk : -walk) * (charge ? 0.8 : 0.45) + (wind && x > 0 ? Math.sin(G.t * 18) * 0.4 : 0);   // pawing the ground
    dogLeg(c, x, -15, a, near ? legC : '#18160f', 15);
  }
  const W1 = k.fur, W2 = k.fl ? '#ffffff' : shade(z.skin, -0.12);
  for (const [x, y, r] of [[-17, -19, 7], [-12, -26, 9], [-3, -30, 10], [7, -29, 10], [14, -23, 8], [-9, -17, 9], [1, -18, 10], [11, -17, 8]]) circle(c, x, y, r, W2);
  for (const [x, y, r] of [[-15, -21, 6], [-11, -27, 7.5], [-3, -31, 8.5], [7, -30, 8.5], [13, -25, 6.5], [-6, -21, 8], [4, -22, 8]]) circle(c, x, y, r, W1);
  if (!k.fl) { circle(c, -6, -20, 4, '#7fa865'); circle(c, 6, -33, 2.4, '#8a2a2a'); circle(c, -14, -27, 2, '#6a7a4a'); }   // rotten patches
  ribs(c, -9, -23, 3, 5);
  const hy = charge ? -16 : wind ? -21 : -26;
  c.save(); c.translate(19, hy); c.rotate(charge ? 0.85 : wind ? 0.4 : 0.22);
  const face = k.fl ? '#ffffff' : z.shirt;
  c.fillStyle = face; c.beginPath(); c.ellipse(2, 1, 5.8, 8.5, -0.5, 0, Math.PI * 2); c.fill();   // long face
  c.fillStyle = W1; circle(c, -2, -6, 4.2); circle(c, 2, -8, 3.6);                               // wool on top
  c.fillStyle = face; c.beginPath(); c.ellipse(-4, -2, 4.5, 1.8, 0.4, 0, Math.PI * 2); c.fill();   // ear
  c.lineCap = 'round';   // a curly horn (with a dark edge so it stands out)
  for (const [col, lw] of [['#6a5030', z.T.boss ? 3.4 : 3.4], [k.fl ? '#ffffff' : '#d8c08a', z.T.boss ? 2 : 2]]) {
    c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(-1, -3, z.T.boss ? 6 : 5, -2.8, 1.5); c.stroke();
  }
  zEye(c, 3, -2, 1.4, z.eye, z.dead);
  c.fillStyle = '#1a0a0a'; c.fillRect(4, 6 - atk, 4, 1.5 + atk * 2);   // mouth
  c.restore();
  c.restore();
}
function drawRoo(c, z, k, atk) {
  const air = !z.onGround && !z.dead, sq = air ? 0 : 1;
  c.fillStyle = k.dark;   // big thick tail, resting on the ground
  c.beginPath(); c.moveTo(-5, -28); c.quadraticCurveTo(-24, -18 + (air ? -6 : 0), -42, air ? -10 : -2); c.lineTo(-38, air ? -6 : 2); c.quadraticCurveTo(-18, -8, -3, -16); c.closePath(); c.fill();
  const leg = (x, color) => {   // thigh, then a long foot (pointing down and back in a hop)
    c.fillStyle = color; c.beginPath(); c.ellipse(x - 2, -20 + sq * 2, 9, 13, -0.5, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(x - 4, -8); c.rotate(air ? 0.9 : 0);
    fillRR(c, -3, -2, 6, 10, 3, color); fillRR(c, -2, 6, 22, 5, 2.5, color);
    c.restore();
  };
  leg(-1, k.dark);
  c.save(); c.translate(2, -42); c.rotate(air ? 0.45 : 0.25);   // body leaning forward
  c.fillStyle = k.fur; c.beginPath(); c.ellipse(0, 0, 11, 19, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = k.fl ? '#ffffff' : shade(z.skin, 0.18); c.beginPath(); c.ellipse(4, 3, 6, 13, 0, 0, Math.PI * 2); c.fill();   // belly
  if (!k.fl) { c.fillStyle = '#7fa865'; c.beginPath(); c.ellipse(-4, -4, 4, 6, 0.3, 0, Math.PI * 2); c.fill(); }
  ribs(c, -6, -7, 3, 6);
  c.restore();
  leg(3, k.fur);
  const glove = k.fl ? '#ffffff' : z.shirt;   // punch!
  for (const [ox, oy, ext] of [[0, 0, atk * 12], [4, 4, Math.max(0, atk - 0.3) * 10]]) {
    const sx = 10 + ox, sy = -54 + oy, gx = sx + 7 + ext, gy = sy + 7 - ext * 0.2;
    c.strokeStyle = k.fur; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx, sy); c.lineTo(gx, gy); c.stroke();
    circle(c, gx + 2, gy, 5, glove); c.fillStyle = k.fl ? '#ffffff' : '#f2f2f2'; c.fillRect(gx - 3, gy - 3, 2.2, 6);
  }
  c.save(); c.translate(9, -66); c.rotate(0.2 + Math.sin(G.t * 3 + z.phase) * 0.06);
  for (const ex of [-5, -1.5]) { c.fillStyle = ex < -2 ? k.dark : k.fur; c.beginPath(); c.ellipse(ex, -9, 2.6, 7.5, -0.35, 0, Math.PI * 2); c.fill(); }   // tall ears
  c.fillStyle = k.fur; c.beginPath(); c.ellipse(0, 0, 6.5, 6, 0, 0, Math.PI * 2); c.fill();
  fillRR(c, 3, -1, 10, 6, 3, k.fur);
  circle(c, 13, 0.5, 1.6, '#141414');
  c.fillStyle = '#1a0a0a'; c.fillRect(7, 4, 5, 1.4 + atk);
  zEye(c, 3, -1.5, 1.4, z.eye, z.dead);
  if (z.type === 'kingroo') poly(c, [-5, -6, -5, -13, -2, -9, 1, -14, 4, -9, 6, -13, 6, -6], '#ffd23f');   // a crown!
  c.restore();
}
function drawCrow(c, z, k, atk) {
  const flap = z.dead ? 0.5 : Math.sin(z.walkT), dive = z.pose === 2;
  c.translate(0, -11); c.rotate(dive ? 0.5 : z.dead ? 0 : -0.06);
  const wing = (dx, color, amp) => {
    c.save(); c.translate(dx, -2); c.rotate(-0.3 + flap * amp);
    poly(c, [0, 0, -4, -13, -12, -17, -17, -13, -14, -9, -19, -6, -9, 0], color);
    c.restore();
  };
  wing(3, k.dark, 0.8);
  poly(c, [-9, -1, -20, -5, -22, 0, -20, 4, -9, 3], k.fur);   // tail feathers
  c.fillStyle = k.fur; c.beginPath(); c.ellipse(0, 0, 11, 6.5, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = k.fl ? '#ffffff' : z.shirt; c.lineWidth = 1; c.beginPath();   // bare bones showing through
  c.moveTo(-6, 1); c.lineTo(5, 1); for (let x = -4; x <= 4; x += 3) { c.moveTo(x, 1); c.lineTo(x - 1, 4); }
  c.stroke();
  circle(c, 10, -3, 5.5, k.fur);
  poly(c, [14, -5, 22 + atk * 2, -2, 14, 0], k.fl ? '#ffffff' : '#7a7464');   // beak
  zEye(c, 12, -4.5, 1.3, z.eye, z.dead);
  c.strokeStyle = k.fl ? '#ffffff' : '#5a5448'; c.lineWidth = 1.2;
  c.beginPath(); c.moveTo(-1, 5); c.lineTo(-3, 9); c.moveTo(2, 5); c.lineTo(1, 9); c.stroke();   // dangling feet
  wing(1, k.fur, 1);
}
function drawBear(c, z, k, atk) {
  const walk = z.dead ? 0 : Math.sin(z.walkT * 0.9), rear = z.dead ? 0 : Math.max(atk, !z.onGround ? 0.6 : 0);
  c.save(); c.translate(-24, 0); c.rotate(-rear * 0.5); c.translate(24, 0);   // rears up on its back legs
  const leg = (x, a, color) => { c.save(); c.translate(x, -24); c.rotate(a); fillRR(c, -6, 0, 12, 25, 5, color); fillRR(c, -6, 20, 15, 6, 3, color); c.restore(); };
  leg(-24, walk * 0.4, k.dark); leg(18, -walk * 0.4 - rear * 0.8, k.dark);
  c.fillStyle = k.fur; c.beginPath(); c.ellipse(-2, -34, 32, 20, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(14, -44, 16, 12, -0.3, 0, Math.PI * 2); c.fill();   // shoulder hump
  if (!k.fl) {
    c.fillStyle = z.shirt; c.beginPath(); c.ellipse(-10, -30, 10, 7, 0.1, 0, Math.PI * 2); c.fill();   // rotten patch
    ribs(c, -16, -34, 4, 7);
    if (z.type === 'grizz') { c.strokeStyle = '#2a1a14'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -46); c.lineTo(10, -30); c.moveTo(5, -48); c.lineTo(15, -32); c.stroke(); }   // claw scars
  }
  leg(-18, -walk * 0.4, k.fur); leg(24, walk * 0.4 - rear * 1.2, k.fur);
  if (rear > 0.2) {   // a swiping paw full of claws
    c.save(); c.translate(32, -20 - rear * 6); c.rotate(-0.6 + atk * 1.4);
    fillRR(c, -5, -5, 12, 11, 5, k.fur);
    c.strokeStyle = k.fl ? '#ffffff' : '#efe6d0'; c.lineWidth = 1.6; c.beginPath();
    for (let i = -3; i <= 3; i += 3) { c.moveTo(7, i); c.lineTo(12, i + 1.5); }
    c.stroke(); c.restore();
  }
  c.save(); c.translate(32, -42); c.rotate(-0.08 + rear * 0.25 + Math.sin(G.t * 2.4 + z.phase) * 0.04);
  circle(c, -7, -11, 4.6, k.dark); circle(c, 3, -12, 4.6, k.fur);   // round ears
  circle(c, 0, 0, 13, k.fur);
  fillRR(c, 7, -3, 13, 10, 5, k.fl ? '#ffffff' : shade(z.skin, 0.2));
  circle(c, 19, -1, 2.4, '#141414');
  c.fillStyle = '#1a0a0a'; c.fillRect(8, 5, 11, 2 + atk * 4);   // roaring mouth
  c.fillStyle = '#efe6d0'; c.fillRect(9, 5, 1.6, 2.2); c.fillRect(16, 5, 1.6, 2.2);
  zEye(c, 6, -4, 1.8, z.eye, z.dead);
  c.restore();
  c.restore();
}
