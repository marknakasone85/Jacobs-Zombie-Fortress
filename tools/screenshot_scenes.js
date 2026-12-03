// Sets up the scenes for the README pictures (screenshots/). Used only by tools/take_screenshots.py, which
// opens the game with #scene (or #scene,seconds to try a different moment) and takes a picture.
// The world is frozen once the scene is ready (step does nothing) while the page keeps drawing it.
(function () {
  const [sc, extra] = decodeURIComponent(location.hash.slice(1)).split(',');
  window.onerror = (m, src, l) => { document.title = 'ERR ' + m + ' @' + l; };
  setTimeout(() => {
    try {
      save.unlocked = LEVELS.length; save.numPlayers = 1; save.help = true; save.fort = null; save.gifts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19];
      save.view = sc === 'super' || sc === 'mountain' || sc === 'dam' || sc === 'rig' || sc === 'nyc' ? 2 : sc === 'dc' || sc === 'vegas' || sc === 'bunker' || sc === 'cave' || sc === 'zoo' || sc === 'swamp' || sc === 'hollow' || sc === 'texas' || sc === 'kings' || sc === 'towers' || sc === 'armored' || sc === 'siege' ? 1 : 0; applyView();   // (the pictures were set up for the CLOSE view; the Super Fortress, Mountain Peak, the Dam and the Oil Rig are HUGE, Washington DC WIDE)
      const suits = ['military', 'space'];
      save.players.forEach((pr, i) => { pr.owned = ['pistol', 'rifle', 'harpoon', 'saw', 'cryo', 'tesla', 'minigun', 'rocket', 'quad']; pr.coins = 9000; pr.armors = ARMORS.map(a => a.id); pr.armor = suits[i % 2]; });
      const lvl = { night: 0, build: 0, wifi: 0, soldiers: 0, towers: 5, armored: 11, siege: 0, kings: 1, forest: 1, desert: 2, vegas: 3, dam: 4, arctic: 5, volcano: 6, mountain: 7, bunker: 8, city: 9, cave: 10, base: 11, zoo: 12, texas: 13, rig: 14, swamp: 15, hollow: 16, dc: 17, nyc: 18, big: 5, vehicles: 11, guns: 2, super: 19, journey: 4 }[sc];
      startLevel(lvl, true);
      const p = G.players[0];
      const pad = (type, x) => G.fort.pads.findIndex(q => q.type === type && q.x === x);
      const build = (type, x, kind, ups = 0) => { const i = pad(type, x); fortAct(0, i, 'build', kind); for (let k = 0; k < ups; k++) fortAct(0, i, 'up', ''); return G.fort.pads[i]; };
      const run = (sec, f) => { for (let i = 0; i < Math.round(sec * 60); i++) { G.uiLock = false; for (const q of G.players) { q.hp = q.maxHp; q.inv = 1e9; } if (f) f(i); step(1 / 60); } };   // (uiLock: the title menu was open a moment ago)
      const place = (type, x, o = {}) => {   // tougher than usual, so they're still standing when the picture is taken
        const z = spawnZombie(type); z.x = x; z.hp = z.maxHp = z.maxHp * 4;
        if (!z.T.fly && !z.T.drops && !z.T.dig) { z.y = z.prevY = groundAt(x); }   // (down a mountain slope too)
        Object.assign(z, o); return z;
      };
      const onTower = (q, x) => { Object.assign(q, { x, y: GROUND - TOWER_H - 2, prevY: GROUND - TOWER_H - 4, vy: 0, onGround: false }); };
      const night = k => { if (k) startDay(k); startNight(); G.queue = []; G.bossPending = false; G.spawnT = 1e9; G.night = 1; G.texts.length = 0; G.particles.length = 0; };
      const calm = () => { G.texts.length = 0; };   // only the newest damage numbers in the picture
      const sturdy = () => { for (const b of G.barrels) b.hp = 1e9; };   // stray bullets don't set the barrels off
      let cam = null;
      // (v0.8: every fort is one-sided: the generator at x 300 on the left, the zombies come from the right.)
      if (sc === 'build') {   // daytime: the build menu open on the second tower
        build('trap', 940, 'spike'); build('barrel', 815, 'boom'); build('tower', 550, 'mg', 1); build('wall', 1080, 'wood');
        p.x = 620; p.facing = 1;
        run(0.6);
        openBuild(pad('tower', 670));
        G.camX = cam = 260;
      } else if (sc === 'night') {   // the Farmhouse Fort at night: MG on the tower, traps, zombies at the walls
        build('tower', 670, 'mg', 1); build('tower', 550, 'cannon', 1);
        build('trap', 940, 'spike'); build('trap', 1200, 'mines'); build('trap', 1350, 'slime');
        build('barrel', 815, 'boom'); build('wall', 1080, 'wood');   // (no barrel near the mines: a mine would set it off)
        night();
        onTower(p, 670); p.weapon = 'minigun';
        const kinds = ['walker', 'walker', 'runner', 'dog', 'walker', 'bloater', 'runner'];
        for (let i = 0; i < 9; i++) place(pick(kinds), 790 + i * 30 + Math.random() * 10, { atkCd: rand(0, 0.9) });
        for (let i = 0; i < 7; i++) place(pick(kinds), 1115 + i * 34 + Math.random() * 10);
        place('sheep', 1000, { facing: -1 }); place('brute', 880);
        place('crow', 1300, { y: GROUND - 250 });
        sturdy(); keys[' '] = true;
        run(+extra || 0.3, () => { p.facing = 1; });
        explode(1200, GROUND - 40, TURRETS.cannon);   // a cannonball lands in the crowd outside the outer wall
        run(0.12);
        keys[' '] = false;
        G.bullets.push({ x: 820, y: GROUND - 300, vx: 520, vy: 40, life: 2, max: 2, dist: 99, hide: 0, dmg: 0, pierce: 1, hit: new Set(), kind: 'ball', knock: 0, wp: TURRETS.cannon, owner: null });
        cam = 440;
      } else if (sc === 'forest') {   // the Forest Fort at night: Lumberjacks chopping the outer palisade, wolves, spiders
        build('tower', 660, 'mg', 1); build('trap', 915, 'spike'); build('trap', 1180, 'mines'); build('barrel', 1030, 'goo');
        night(3);
        onTower(p, 660); p.weapon = 'minigun';
        const outer = G.fort.pads[pad('wall', 1080)]; outer.hp = outer.maxHp * 0.45;   // the Lumberjacks have been at it
        for (let i = 0; i < 4; i++) place('lumberjack', 1115 + i * 34, { atkCd: i * 0.2 });
        place('dog', 1250, { facing: -1 }); place('dog', 1300, { facing: -1 }); place('spider', 1230); place('spider', 1390);
        place('walker', 1440); place('runner', 1480, { facing: -1 }); place('walker', 1515);
        for (let i = 0; i < 3; i++) place(pick(['walker', 'dog', 'lumberjack']), 790 + i * 28);   // a few got past the outer wall
        place('crow', 1180, { y: GROUND - 250 });
        sturdy(); keys[' '] = true;
        run(+extra || 0.5, () => { p.facing = 1; });
        calm(); run(0.25, () => { p.facing = 1; });
        keys[' '] = false;
        cam = 560;
      } else if (sc === 'desert') {   // the Desert Fort: quicksand swallowing scorpions, mummies in the flames, The Mummy King raising more
        build('tower', 650, 'flame', 1); build('tower', 550, 'mg', 1);
        build('trap', 895, 'quick', 1); build('trap', 1240, 'quick'); build('barrel', 795, 'oil'); build('wall', 1060, 'wood');
        night(3);   // the last night: The Mummy King's night, in a sandstorm
        onTower(p, 650);
        const K = place('mummyking', 1380, { raiseCd: 99, raised: 0, facing: -1 });
        for (let i = 0; i < 3; i++) place('mummy', 770 + i * 30, { atkCd: rand(0, 0.9) });   // at the inner wall, in the flames
        const spots = [1215, 1245, 1270, 880, 920];
        const sinking = [place('scorpion', 1215, { facing: -1 }), place('walker', 1245), place('scorpion', 1270), place('scorpion', 880, { facing: -1 }), place('scorpion', 920)];
        place('walker', 990); place('runner', 960, { facing: -1 });
        place('crow', 1000, { y: GROUND - 260 });
        const pit = G.fort.pads[pad('trap', 895)], pit2 = G.fort.pads[pad('trap', 1240)];
        const hold = () => { p.facing = 1; p.aimMode = 'keys'; K.raiseCd = 99; pit.cd = pit2.cd = 9; sinking.forEach((z, i) => { z.x = spots[i]; }); };
        sturdy(); keys[' '] = true;
        run(+extra || 0.5, hold);
        calm(); pit.cd = 0;   // GULP! the quicksand swallows a scorpion
        Object.assign(K, { raiseT: 0.6, pose: 1 }); raiseMummies(K, 2);   // two mummies climb out of the sand
        run(0.25, () => { p.facing = 1; pit2.cd = 9; sinking.forEach((z, i) => { if (!z.dead) z.x = spots[i]; }); });
        keys[' '] = false;
        G.storm = 0.3; G.night = 0.5;   // dusk, so the quicksand and the scorpions show
        cam = 520;
      } else if (sc === 'base') {   // the Military Base: The Zombie Tank shelling the wall, paratroopers dropping in, a missile salvo, the electric fence
        build('tower', 660, 'missile', 1); fortAct(0, pad('tower', 770), 'up', '');
        build('trap', 1015, 'fence'); build('barrel', 915, 'boom');
        night(3);   // the last night: The Zombie Tank's night
        onTower(p, 660);
        const T = place('ztank', 1470, { tankCd: 99, facing: -1 });
        const zapped = [place('riot', 1000, { facing: -1 }), place('walker', 1030), place('runner', 1055)];
        place('walker', 1240); place('dog', 1180, { facing: -1 }); place('bombie', 1270);
        const sky = [[1100, 150], [880, 95], [700, 185]], paras = sky.map(([x]) => place('para', x));
        const hold = () => { p.facing = 1; p.aimMode = 'keys'; T.tankCd = 99; paras.forEach((z, i) => Object.assign(z, { x: sky[i][0], y: GROUND - 300 + sky[i][1], prevY: GROUND - 301 + sky[i][1], chute: true, pose: 3, vy: 85 })); };
        sturdy(); keys[' '] = true;
        run(+extra || 0.6, hold);
        calm(); T.tankCd = 0;   // FIRE!
        run(0.3, hold);
        keys[' '] = false;
        zapped.forEach(z => { z.shocked = 0.5; });
        cam = 610;
      } else if (sc === 'arctic') {   // the Arctic Outpost: stone walls, three towers, penguins, a bear and the Yeti
        build('tower', 770, 'flame', 1); build('tower', 660, 'mg', 1); build('tower', 550, 'cannon', 1);
        build('trap', 1015, 'spike'); build('barrel', 1112, 'ice');
        night(3);   // the last night: the Yeti's night
        onTower(p, 660); p.weapon = 'minigun';
        place('yeti', 940, { throwCd: 99, facing: -1 });
        place('bear', 1060); place('dog', 1190, { facing: -1 }); place('dog', 1300, { facing: -1 });
        place('penguin', 1000, { chargeT: 1, pose: 2, facing: -1 }); place('penguin', 1230, { chargeT: 1, pose: 2, facing: -1 }); place('penguin', 1340);
        place('walker', 900); place('tiny', 885); place('tiny', 1100); place('walker', 1390);
        place('crow', 1250, { y: GROUND - 260 });
        sturdy(); keys[' '] = true;
        run(+extra || 0.5, () => { p.facing = 1; });
        calm(); run(0.2, () => { p.facing = 1; });
        keys[' '] = false;
        cam = 460;
      } else if (sc === 'big') {   // v0.13: the big zombies (each fort has its own; all five here) and a player up on the castle
        build('tower', 770, 'minigun', 1); build('tower', 660, 'nest'); build('tower', 550, 'mg', 1);
        night(3);
        const keepTop = G.platforms.find(q => q.keep && q.top === GROUND - 214 && q.x > G.fort.gen.x);   // the castle's right tower
        Object.assign(p, { x: keepTop.x + 40, y: keepTop.top, prevY: keepTop.top, vy: 0, onGround: true, onPlat: keepTop }); p.weapon = 'rifle';
        place('juggernaut', 875, { facing: -1 });
        const gor = place('gorilla', 955, { facing: -1 });
        place('bull', 1090, { facing: -1, chargeT: 9, pose: 2 });
        place('mammoth', 1185, { facing: -1 });
        place('bigfoot', 1320, { facing: -1, throwT: 9, pose: 1 });
        place('walker', 1270); place('penguin', 1130, { facing: -1 }); place('walker', 1360);
        sturdy(); keys[' '] = true;
        run(+extra || 0.25, i => { p.facing = 1; Object.assign(p, { x: keepTop.x + 40, y: keepTop.top, vy: 0, onGround: true, onPlat: keepTop }); if (i === 0) Object.assign(gor, { y: GROUND - 70, vy: -420, onGround: false }); });
        calm(); keys[' '] = false;
        cam = 365;
      } else if (sc === 'city') {   // the City Stronghold: three rings of walls and The Wall Breaker
        const outer = build('wall', 1420, 'wood'); fortAct(0, pad('wall', 1140), 'build', 'wood'); fortAct(0, pad('wall', 1140), 'build', 'stone');
        fortAct(0, pad('wall', 860), 'build', 'stone'); fortAct(0, pad('wall', 860), 'build', 'steel');
        build('tower', 770, 'mg', 1); build('tower', 550, 'cannon');   // (at the back: its blasts would hide the boss)
        build('trap', 1295, 'slime'); build('trap', 1015, 'spike'); build('barrel', 1195, 'goo');
        night(3);   // the last night: The Wall Breaker's night
        outer.hp = 0; outer.broken = true; G.platforms = fortPlatforms();   // the outer wall is already down
        onTower(p, 770); p.weapon = 'minigun';
        const wb = place('breaker', 1220, { atkCd: 99, facing: -1 });
        place('riot', 1320, { facing: -1 }); place('riot', 1380, { facing: -1 });
        const bomb = place('bombie', 1270, { facing: -1, atkCd: 99 });
        for (let i = 0; i < 5; i++) place('rat', 1360 + i * 40, { facing: -1 });
        place('walker', 1400); place('runner', 1450); place('leaper', 1340);
        place('bat', 1050, { y: GROUND - 200 }); place('bat', 1340, { y: GROUND - 250 });
        const dig = spawnZombie('digger'); dig.x = 700;
        sturdy(); keys[' '] = true;
        const hold = () => { p.facing = 1; wb.atkCd = 99; bomb.fuse = 0; G.diggers.forEach(d => { d.x = 700; }); };
        run(+extra || 0.4, hold); calm(); run(0.2, hold);
        keys[' '] = false;
        bomb.fuse = 0.5; bomb.pose = 1;
        Object.assign(wb, { atkAnim: 0.17, facing: -1 });
        cam = 560;
      } else if (sc === 'journey') {   // v0.15: the journey map (v0.18: after holding the Dam, on up the river to the Arctic) (js/story.js)
        startJourney(LEVELS.findIndex(L => L.name === 'The Dam'));
        for (let i = 0; i < Math.round((+extra || 6) * 60); i++) step(1 / 60);
      } else if (sc === 'super') {   // v0.15: THE SUPER FORTRESS (HUGE view): the Titan Wall, bunker guns, jets bombing the horde
        night();
        const roof = G.platforms.find(q => q.kind === 'bunker' && q.x > 1950);
        Object.assign(p, { x: roof.x + roof.w - 34, y: roof.top - 2, prevY: roof.top - 4, vy: 0, onGround: false }); p.weapon = 'minigun';
        const kinds = ['walker', 'walker', 'runner', 'riot', 'dog', 'walker', 'brute'];
        for (let i = 0; i < 80; i++) place(pick(kinds), 2250 + i * 12 + Math.random() * 10, { atkCd: rand(0, 0.9) });
        place('juggernaut', 2520); place('truck', 2980, { facing: -1 }); place('heli', 3100, { y: GROUND - 260, alt: 260, spot: 3100, dropCd: 99, carried: 6 });
        G.air = { k: 0, t: 0.9, x0: 2380, x1: 3150, seed: 11 }; G.air.bombs = airBombs(G.air); G.air.next = 0; G.airCd = 99;
        keys[' '] = true;
        run(+extra || 0.55, () => { p.facing = 1; G.airCd = 99; }); calm(); run(0.1, () => { p.facing = 1; });
        keys[' '] = false;
        cam = 1520;
      } else if (sc === 'guns') {   // v0.14: new guns at the Desert Fort: the Ripsaw Launcher's blades, the Cryo Cannon's ice, harpoons
        build('tower', 650, 'nest', 1); build('wall', 1060, 'wood'); build('wall', 1060, 'stone'); build('wall', 740, 'stone');
        const p2 = makePlayer(1, 860, { ctrl: CONTROLS.remote, prof: save.players[1], remote: { fire: true } });
        G.players.push(p2); applyGear(p2);
        night(); G.stormNight = false; G.storm = 0;
        onTower(p, 650); p.weapon = 'saw'; p2.weapon = 'cryo';
        Object.assign(p2, { x: 740, y: GROUND - WALLS.stone.h - 2, prevY: GROUND - WALLS.stone.h - 4, vy: 0, onGround: false });
        const kinds = ['scorpion', 'walker', 'scorpion', 'mummy', 'runner', 'tiny'];
        for (let i = 0; i < 14; i++) place(pick(kinds), 1090 + i * 22 + Math.random() * 10, { atkCd: rand(0, 0.9) });
        place('brute', 1300);
        keys[' '] = true;
        const hold = () => { p.facing = 1; p2.facing = 1; };
        run(+extra || 0.9, hold); calm(); run(0.15, hold);
        for (const z of G.zombies.filter(z => !z.dead && z.x < 1260).slice(0, 4)) freezeZombie(z, 3);
        keys[' '] = false;
        cam = 560;
      } else if (sc === 'vehicles') {   // v0.14: a Zombie Helicopter drops paratroopers, a Troop Truck rams the wall and unloads; new guns
        build('tower', 660, 'nest', 1); build('wall', 1140, 'stone');
        const p2 = makePlayer(1, 860, { ctrl: CONTROLS.remote, prof: save.players[1], remote: { fire: true } });
        G.players.push(p2); applyGear(p2);
        night();
        onTower(p, 660); p.weapon = 'tesla'; p2.weapon = 'harpoon';
        Object.assign(p2, { y: GROUND - WALLS.stone.h - 2, prevY: GROUND - WALLS.stone.h - 4, vy: 0, onGround: false });
        const heli = place('heli', 1480, { y: GROUND - 270, alt: 270, carried: 2, spot: 1480, dropCd: 99, pose: 1, doorT: 9 });
        for (const [x, y] of [[1470, GROUND - 200], [1545, GROUND - 150]]) { const m = place('para', x); Object.assign(m, { y, prevY: y, chute: true, pose: 3, vy: 0 }); }
        const truck = place('truck', 1262, { carried: 3, rams: 1, facing: -1, pose: 1, unloadCd: 99 });
        for (const x of [1385, 1415, 1445]) place(pick(['walker', 'runner', 'riot']), x, { facing: -1 });
        for (let i = 0; i < 6; i++) place(pick(['walker', 'walker', 'runner', 'riot']), 1440 + i * 22 + Math.random() * 10, { atkCd: rand(0, 0.9) });
        keys[' '] = true;
        const hold = () => { p.facing = 1; p2.facing = 1; heli.dropCd = 99; heli.y = GROUND - 270; truck.unloadCd = 99; truck.vx = 0; truck.x = 1262; truck.pose = 1; };
        run(+extra || 0.45, hold); calm(); run(0.15, hold);
        keys[' '] = false;
        cam = 600;
      } else if (sc === 'dam') {   // v0.18: the Dam's floodgates open: the wave sweeping the riverbed, zombies washed away, divers and a hippo in the water, lightning through the water
        build('tower', 660, 'nest', 1); build('tower', 550, 'mg', 1); build('wall', 1140, 'wood'); build('wall', 1140, 'stone'); build('trap', 1240, 'spike');
        night();
        onTower(p, 660); p.weapon = 'tesla';
        const tough = { hp: 1e5, maxHp: 1e5 };
        for (let i = 0; i < 9; i++) place(pick(['walker', 'runner', 'diver', 'croc', 'walker']), 1400 + i * 42, Object.assign({ facing: -1 }, tough));
        place('hippo', 1700, Object.assign({ facing: -1 }, tough));
        for (let i = 0; i < 5; i++) place(pick(['walker', 'runner', 'brute']), 1880 + i * 40, Object.assign({ facing: -1 }, tough));
        keys[' '] = true;
        const hold = () => { p.facing = 1; };
        run(+extra || 0.3, hold);
        keys[' '] = false;
        openFloodgates(); run(0.42, hold);   // the wave is rolling down the riverbed
        fireTesla(p, p.x + 10, p.y - 44, p.x + 30, p.y - 44, Math.atan2(GROUND - 40 - (p.y - 44), 1480 - p.x), WMAP.tesla);   // lightning through the water
        calm(); run(0.03, hold);
        cam = 470;
      } else if (sc === 'vegas') {   // v0.22: Las Vegas (WIDE view): a giant neon sign crashing down on the horde, a magician vanishing, a Strongman, The Great Zombini pulling bunnies out of his hat
        build('tower', 660, 'nest', 1); build('tower', 770, 'cannon'); build('wall', 1120, 'wood'); build('wall', 1120, 'stone'); build('trap', 1210, 'spike');
        night();
        onTower(p, 660); p.weapon = 'glauncher';
        const tough = { hp: 1e5, maxHp: 1e5 };
        for (let i = 0; i < 4; i++) place(pick(['walker', 'runner', 'walker']), 1146 + i * 20, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));   // at the outer wall
        for (let i = 0; i < 8; i++) place(pick(['walker', 'runner', 'magician', 'walker']), 1260 + i * 24 + Math.random() * 8, Object.assign({ facing: -1 }, tough));   // under the cowboy sign
        place('strongman', 1520, Object.assign({ facing: -1 }, tough));
        const zb = place('zombini', 1760, Object.assign({ facing: -1, raiseCd: 99 }, tough));
        for (let i = 0; i < 3; i++) place('bunny', 1660 + i * 26, Object.assign({ facing: -1 }, tough));
        const hold = () => { p.facing = 1; zb.x = 1760; zb.raiseCd = 99; zb.raiseT = 0.6; zb.pose = 1; };
        keys[' '] = true;
        run(+extra || 0.35, hold);
        keys[' '] = false;
        G.signs[0].hp = 0; G.signs[0].fall = 0.62;   // TIMBER!
        calm(); run(0.02, hold);
        G.signs[0].fall = 0.62;
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 700;
      } else if (sc === 'nyc') {   // v0.21: New York (HUGE view): the express train roaring out of the tunnel, zombies on the tracks flying, a Zombie Taxi racing at the wall, The Zombie Blimp over the skyscrapers
        build('tower', 660, 'nest', 1); build('wall', 1100, 'wood'); build('wall', 1100, 'stone'); build('trap', 1180, 'spike');
        night();
        onTower(p, 660); p.weapon = 'minigun';
        const tough = { hp: 1e5, maxHp: 1e5 };
        for (let i = 0; i < 4; i++) place(pick(['walker', 'runner', 'rat']), 1124 + i * 22, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));   // at the outer wall (past the buffer: safe from the train)
        for (let i = 0; i < 9; i++) place(pick(['walker', 'runner', 'rat', 'walker']), 1290 + i * 38 + Math.random() * 10, Object.assign({ facing: -1 }, tough));   // on the tracks
        const taxi = place('taxi', 1500, Object.assign({ facing: -1, chargeT: 30, carried: 0 }, tough));
        const giant = place('cgiant', 1712, Object.assign({ facing: -1 }, tough));
        for (let i = 0; i < 3; i++) place(pick(['walker', 'rat']), 1730 + i * 30, { facing: -1 });   // about to be flattened
        const bl = place('blimp', 1560, { facing: -1, y: GROUND - 320, alt: 320, spot: 1560, carried: 4, dropCd: 99, bombCd: 99 });
        const hold = () => { p.facing = 1; bl.spot = 1560; bl.dropCd = 99; bl.bombCd = 99; taxi.x = Math.min(taxi.x, 1500); };
        keys[' '] = true;
        run(+extra || 0.35, hold);
        keys[' '] = false;
        G.train = { s: 2, x: 1790, t: 0.3, cd: 40, hold: 0, id: 99 };
        calm(); run(0.1, hold);   // the train hits the first ones
        cam = 880;
      } else if (sc === 'dc') {   // v0.20: Washington DC (WIDE view): the player in the Guardian Mech firing over the wall with missiles in the air, the marching band and Marble Statues at the outer wall, The Zombie Mech shelling from the field
        build('tower', 660, 'nest', 1); build('wall', 1100, 'wood'); build('wall', 1100, 'stone'); build('trap', 1180, 'spike');
        night();
        const M = G.mech, tough = { hp: 1e5, maxHp: 1e5 };
        const inMech = () => { Object.assign(p, { x: 790, y: GROUND, prevY: GROUND, vy: 0, onGround: true, onPlat: null, mech: true, facing: 1 }); M.pilot = 0; M.x = 790; M.power = MECH.power * 0.7; };
        inMech();
        for (let i = 0; i < 5; i++) place(pick(['walker', 'runner', 'walker']), 1126 + i * 20, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));   // at the outer wall
        for (let i = 0; i < 4; i++) place(i % 2 ? 'walker' : 'drummer', 1240 + i * 34, Object.assign({ facing: -1 }, tough));   // the marching band
        place('statue', 1390, Object.assign({ facing: -1 }, tough)); place('statue', 1560, Object.assign({ facing: -1 }, tough));
        for (let i = 0; i < 6; i++) place(pick(['walker', 'runner', 'riot', 'walker']), 1440 + i * 40 + Math.random() * 10, Object.assign({ facing: -1 }, tough));
        const zm = place('zmech', 1690, Object.assign({ facing: -1, tankCd: 99 }, tough));
        const hold = () => { inMech(); zm.x = 1690; zm.tankCd = 99; };
        keys[' '] = true; M.misT = 99;
        run(+extra || 0.45, hold);
        zm.tankCd = 0; run(0.2, hold);   // its cannon fires two shells
        M.misT = 0; calm(); run(0.15, hold);   // ...and the mech's missiles are on their way
        keys[' '] = false;
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 620;
      } else if (sc === 'bunker') {   // v0.31: the Mountain Bunker (WIDE view): the player at the launch console, a missile coming down on the horde, a Rogue Drone jamming a tower gun, a Vent Crawler climbing out of a vent, Hazmat Zombies and a Lab Mutant
        build('tower', 660, 'nest', 1); build('tower', 770, 'mg', 1); build('wall', 1100, 'wood'); build('wall', 1100, 'stone'); build('trap', 1180, 'spike');
        night();
        const tough = { hp: 1e5, maxHp: 1e5 };
        for (let i = 0; i < 4; i++) place(pick(['walker', 'hazmat', 'walker']), 1128 + i * 20, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));   // at the outer wall
        for (let i = 0; i < 10; i++) place(pick(['walker', 'runner', 'hazmat', 'walker']), 1400 + i * 28 + Math.random() * 10, Object.assign({ facing: -1 }, tough));   // where the missile comes down
        place('mutant', 1720, Object.assign({ facing: -1 }, tough));
        const tw = G.fort.pads[pad('tower', 770)], dr = place('drone', 780, tough);
        const cr = place('crawler', 705, Object.assign({ facing: 1 }, tough)); G.diggers.splice(G.diggers.indexOf(cr), 1); G.zombies.push(cr);
        G.pools.push({ kind: 'acid', x: 1300, y: GROUND, w: 90, t: 3, max: 4, dps: 0, tick: 0 });
        const hold = () => {
          Object.assign(p, { x: 450, y: GROUND, prevY: GROUND, vy: 0, onGround: true, onPlat: null, facing: 1 });   // at the launch console
          Object.assign(G.silo, { s: SILO_DOWN, t: 0.62, x: 1520, stock: 0 });
          Object.assign(dr, { towerP: tw, jamming: true, x: tw.x + 4, y: tw.plat.top - RDRONE.hover, prevY: tw.plat.top - RDRONE.hover, pose: 5, facing: -1 }); tw.jamN = 1;
          Object.assign(cr, { x: 705, y: GROUND - 18, prevY: GROUND - 18, vy: -120, onGround: false });   // climbing out of the vent
        };
        run(+extra || 0.3, hold); hold(); calm();
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 520;
      } else if (sc === 'cave') {   // v0.32: Crystal Caverns (WIDE view): the player's flashlight cutting into the dark, a crystal blazing out on the field, glowing eyes in the dark, a Ceiling Crawler on the roof and one dropping, a Glowshroom Zombie and a Cave Troll, the Bat Queen screeching
        build('tower', 660, 'nest', 1); build('tower', 770, 'mg', 1); build('wall', 1140, 'wood'); build('wall', 1140, 'stone'); build('trap', 1220, 'spike');
        night();
        const tough = { hp: 1e5, maxHp: 1e5 };
        for (let i = 0; i < 4; i++) place(pick(['walker', 'runner', 'walker']), 1168 + i * 20, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));   // at the outer wall
        for (let i = 0; i < 7; i++) place(pick(['walker', 'runner', 'shroom', 'walker']), 1600 + i * 34 + Math.random() * 10, Object.assign({ facing: -1 }, tough));   // round the blazing crystal
        for (let i = 0; i < 6; i++) place(pick(['walker', 'runner', 'rat']), 1320 + i * 30, Object.assign({ facing: -1 }, tough));   // in the dark: only their eyes
        place('troll', 1830, Object.assign({ facing: -1 }, tough));
        const d1 = place('dropper', 1250, tough), d2 = place('dropper', 720, tough);
        const q = place('batqueen', 1480, Object.assign({ facing: -1 }, tough)); q.y = q.prevY = CAVE_CEIL + QUEEN.below; q.spot = 1480; q.screechCd = 99;
        G.crystals[1].glow = 0.85; G.crystals[1].cd = 40;
        const hold = () => {
          Object.assign(p, { x: 660, y: G.fort.pads[pad('tower', 660)].plat.top, vy: 0, onGround: true, facing: 1, aim: -0.12 });
          Object.assign(d1, { ceil: true, x: 1250, y: CAVE_CEIL, pose: 4, dropX: 600 }); Object.assign(d2, { ceil: false, falling: true, x: 720, y: GROUND - 150, vy: 60, pose: 3 });
          Object.assign(q, { x: 1480, spot: 1480, pose: 1, screechT: 1 });
        };
        run(+extra || 0.3, hold); hold(); calm();
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 560;
      } else if (sc === 'zoo') {   // v0.33: Uncle Bo's Roadside Zoo (WIDE view): Rosie the rhino charging out of her pen through the horde, a raccoon running off with stolen coins, parrots, ostriches, a monkey on a tower gun and the Silverback King beating his chest
        build('tower', 660, 'nest', 1); build('tower', 770, 'mg', 1); build('wall', 1140, 'wood'); build('wall', 1140, 'stone'); build('trap', 1220, 'spike');
        night();
        onTower(p, 660); p.weapon = 'minigun';
        const tough = { hp: 1e5, maxHp: 1e5 };
        for (let i = 0; i < 4; i++) place(pick(['walker', 'runner', 'walker']), 1168 + i * 20, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));   // at the outer wall
        for (let i = 0; i < 8; i++) place(pick(['walker', 'runner', 'ostrich', 'walker']), 1500 + i * 32 + Math.random() * 10, Object.assign({ facing: -1 }, tough));
        const sb = place('silverback', 1880, Object.assign({ facing: -1 }, tough));
        const rc = place('raccoon', 1330, Object.assign({}, tough));
        for (let i = 0; i < 3; i++) place('parrot', 1000 + i * 140, Object.assign({ y: GROUND - 210 - i * 30 }, tough));
        const pen = G.pens[0];
        const hold = () => {
          Object.assign(pen, { s: PEN_OUT, ax: 1560, dir: 1, t: 2 });
          Object.assign(rc, { fleeing: true, loot: 20, x: 1330, y: GROUND, prevY: GROUND, vy: 0, kbx: 0, facing: 1 });
          Object.assign(sb, { x: 1880, screamT: 0.8, pose: 1, screamCd: 99 });
        };
        run(+extra || 0.3, hold); hold(); calm();
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 740;
      } else if (sc === 'swamp') {   // v0.34: the Florida Swamp (WIDE view): lightning striking a Lightning Rod and zapping the zombies wading round it, a python coiled round the outer wall, flamingos, a manatee and Momma Gator with her babies, in the rain
        build('tower', 660, 'nest', 1); build('tower', 770, 'mg', 1); build('wall', 1140, 'wood'); build('wall', 1140, 'stone'); build('trap', 1520, 'rod', 1);
        night();
        onTower(p, 660); p.weapon = 'tesla';
        const tough = { hp: 1e5, maxHp: 1e5 };
        const py = place('python', 1185, Object.assign({ facing: -1 }, tough));
        for (let i = 0; i < 3; i++) place(pick(['walker', 'runner']), 1220 + i * 22, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));
        for (let i = 0; i < 9; i++) place(pick(['walker', 'runner', 'croc', 'walker']), 1400 + i * 28 + Math.random() * 10, Object.assign({ facing: -1 }, tough));   // wading round the rod
        place('manatee', 1760, Object.assign({ facing: -1 }, tough));
        place('mommagator', 1960, Object.assign({ facing: -1, raiseCd: 99, raised: 0 }, tough));
        for (let i = 0; i < 4; i++) place('flamingo', 900 + i * 120, Object.assign({ y: GROUND - 230 - (i % 2) * 40 }, tough));
        const rod = G.fort.pads[pad('trap', 1520)];
        const hold = () => { Object.assign(py, { x: 1185, pose: 4, wrapT: 1 }); };
        run(+extra || 0.3, hold); hold();
        stormStrike(Object.assign({ kind: 'rod', pad: rod }, (() => { const [x, y] = rodTip(rod); return { x, y }; })()));
        for (const z of G.zombies) if (!z.dead) { z.hp = z.maxHp; }
        run(0.05, hold); calm();
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 760;
      } else if (sc === 'siege') {   // v0.44: the zombies' siege weapons at the Farmhouse Fort (HUGE view): a siege tower at the outer wall with its ramp
        // down and zombies coming over, a catapult throwing a boulder, another one being built, the trebuchet far out with a fireball in the air
        build('tower', 670, 'nest', 1); build('tower', 550, 'mg', 1); build('wall', 760, 'wood'); build('wall', 760, 'stone'); build('wall', 1080, 'wood'); build('wall', 1080, 'stone');
        night();
        onTower(p, 670); p.weapon = 'sniper';
        const tough = { hp: 1e5, maxHp: 1e5 };
        const tw = place('siegetower', 1165, Object.assign({ facing: -1, build: 1, carried: 3, unT: 99, pose: 1 }, tough)); tw.speed = 0;
        const c1 = place('catapult', 1420, Object.assign({ facing: -1, build: 1, spotX: 1420, cd: 99 }, tough));
        const c2 = place('catapult', 1610, Object.assign({ facing: -1, build: 0.55, spotX: 1610 }, tough));
        const tr = place('trebuchet', 1820, Object.assign({ facing: -1, build: 1, spotX: 1820, cd: 99 }, tough));
        for (let i = 0; i < 3; i++) place(pick(['walker', 'runner']), 960 + i * 30, Object.assign({ facing: -1 }, tough));   // the ones over the wall
        place('leaper', 1080, Object.assign({ facing: -1, y: GROUND - WALLS.stone.h - 4, prevY: GROUND - WALLS.stone.h - 4, vy: 0 }, tough));
        for (let i = 0; i < 3; i++) place(pick(['walker', 'runner', 'brute']), 1260 + i * 40, Object.assign({ facing: -1 }, tough));
        const hold = () => { tw.pose = 1; tw.unT = 99; tw.x = 1165; c2.build = 0.55; };
        run(+extra || 0.4, hold);
        siegeLaunch(c1); siegeLaunch(tr);
        run(0.35, hold);
        calm();
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 760;
      } else if (sc === 'armored') {   // v0.43: the armored zombies at the Military Base (WIDE view): a Steel Shield Zombie's bullets bouncing off,
        // Body Armor Soldiers (one's vest cracked), a Knight losing his plates, a Firefighter walking through fire, a Shield Generator's bubble
        build('tower', 660, 'nest', 1); build('tower', 550, 'mg', 1); build('wall', 1140, 'stone');
        night();
        onTower(p, 660); p.weapon = 'minigun';
        const tough = { hp: 1e5, maxHp: 1e5 };
        const st = place('steelshield', 1200, Object.assign({ facing: -1, atkCd: 99 }, tough));
        const v1 = place('armorvest', 1270, Object.assign({ facing: -1 }, tough)), v2 = place('armorvest', 1320, Object.assign({ facing: -1 }, tough)); v2.shield = v2.maxShield * 0.15;
        const kn = place('knight', 1410, Object.assign({ facing: -1 }, tough)); kn.shield = kn.maxShield * 0.4;
        const fm = place('fireman', 1500, Object.assign({ facing: -1 }, tough));
        G.pools.push({ kind: 'fire', x: 1500, y: GROUND, w: 90, t: 99, max: 99, dps: 0, tick: 0 });
        const sg = place('shieldgen', 1660, Object.assign({ facing: -1 }, tough));
        for (let i = 0; i < 4; i++) place(pick(['walker', 'runner', 'brute']), 1600 + i * 40, Object.assign({ facing: -1 }, tough));
        const hold = () => { st.x = Math.max(st.x, 1190); v2.shield = v2.maxShield * 0.15; kn.shield = kn.maxShield * 0.4; };
        run(+extra || 0.6, hold);
        sg.shieldFlash = 0.1;
        calm();
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 760;
      } else if (sc === 'towers') {   // v0.42: the new tower guns at the Arctic Outpost (WIDE view): the Railgun Turret's blue beam through a line
        // of zombies, the Tesla Coil's lightning jumping through the crowd at the wall, the Cryo Turret freezing them
        build('tower', 550, 'cryo', 1); build('tower', 660, 'tesla', 1); build('tower', 770, 'railgun', 2);
        night();
        onTower(p, 900); p.x = 900;
        const tough = { hp: 1e5, maxHp: 1e5 };
        for (let i = 0; i < 8; i++) place(pick(['walker', 'runner', 'walker', 'tiny']), 1185 + i * 26, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));   // at the outer wall
        for (let i = 0; i < 6; i++) place(pick(['brute', 'walker', 'giant']), 1520 + i * 70, Object.assign({ facing: -1 }, tough));   // the line for the beam
        run(+extra || 0.4);
        for (const z of G.zombies) if (!z.dead && z.x < 1300 && Math.random() < 0.6) freezeZombie(z, 9);
        const F = G.fort, at = (x, tx, ty) => { const q = F.pads[pad('tower', x)], px = q.x, py = turretBase(q) - TURRET_PIVOT; q.aim = Math.atan2(ty - py, tx - px); return [q, px, py]; };
        let [q, px, py] = at(550, 1230, GROUND - 30); for (let i = 0; i < 6; i++) { fireTurret(q, turretStats('cryo', 1), px, py, true); run(1 / 30); }
        [q, px, py] = at(660, 1240, GROUND - 40); fireTurret(q, turretStats('tesla', 1), px, py, true);
        [q, px, py] = at(770, 1800, GROUND - 50); fireTurret(q, turretStats('railgun', 2), px, py, true);
        run(7 / 60);
        calm();
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 470;
      } else if (sc === 'soldiers') {   // v0.41: the four kinds of soldiers on the Farmhouse Fort's walls (CLOSE view): a Flamethrower Soldier and a
        // Machine Gunner on the inner wall burning and shooting the zombies that got in, a Rifleman and a Rocket Soldier on the outer wall
        build('wall', 760, 'wood'); build('wall', 760, 'stone'); build('wall', 1080, 'wood'); build('wall', 1080, 'stone'); build('tower', 670, 'mg', 1);
        const iw = pad('wall', 760), ow = pad('wall', 1080);
        fortAct(0, iw, 'hire', 'flame'); fortAct(0, iw, 'hire', 'mg'); fortAct(0, ow, 'hire', 'rifle'); fortAct(0, ow, 'hire', 'rocket');
        night();
        p.x = 560; p.facing = 1;
        const tough = { hp: 1e5, maxHp: 1e5 };
        for (let i = 0; i < 3; i++) place('walker', 830 + i * 34, Object.assign({ facing: -1 }, tough));   // in between the walls
        for (let i = 0; i < 9; i++) place(pick(['walker', 'runner', 'walker', 'brute']), 1150 + i * 38, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));
        const hold = () => { for (const q of G.fort.pads) for (const s of q.troops || []) s.ammo = 1; };
        run(+extra || 1.25, hold);
        calm();
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 520;
      } else if (sc === 'kings') {   // v0.40: the Forest Fort (WIDE view): a Zombie Wolf leaping over the outer steel wall while its pack runs in and the
        // leader howls, The Hamster King charging in his cracked hamster ball, The Guinea Pig King's WHEEK WHEEK! with his stampede
        build('tower', 660, 'nest', 1); build('tower', 550, 'mg', 1); build('wall', 750, 'stone'); build('wall', 750, 'steel'); build('wall', 1080, 'stone'); build('wall', 1080, 'steel');
        night();
        onTower(p, 660); p.weapon = 'minigun';
        const tough = { hp: 1e5, maxHp: 1e5 }, top = GROUND - WALLS.steel.h;
        const leap = place('wolf', 1084, Object.assign({ facing: -1, y: top - 26, prevY: top - 26, vy: 160, onGround: false }, tough));
        const w2 = place('wolf', 1160, Object.assign({ facing: -1, y: GROUND - 70, prevY: GROUND - 70, vy: -200, onGround: false }, tough)), w3 = place('wolf', 1225, Object.assign({ facing: -1 }, tough));
        const howl = place('wolf', 1290, Object.assign({ facing: -1, howlT: 99, pose: 1 }, tough));
        const hk = place('hamking', 1430, Object.assign({ facing: -1, pose: 2, chargeT: 99 }, tough)); hk.shield = hk.maxShield * 0.45;
        const gk = place('gpking', 1720, Object.assign({ facing: -1, raiseT: 99, pose: 1, raised: 99 }, tough));
        for (let i = 0; i < 4; i++) place('gpig', 1545 + i * 32, Object.assign({ facing: -1, rage: 99 }, tough));
        for (let i = 0; i < 3; i++) place(pick(['walker', 'runner']), 1120 + i * 26, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));   // at the outer wall
        const hold = () => { Object.assign(leap, { x: 1084, y: top - 26, vy: 160, onGround: false, kbx: 0, howlT: 0, pose: 0 }); Object.assign(w2, { x: 1160, y: GROUND - 70, vy: -200, onGround: false, kbx: 0, howlT: 0, pose: 0 }); w3.howlT = 0;   // (each placed wolf leads its own pack, so it would howl)
          howl.howlT = 99; howl.pose = 1; hk.pose = 2; hk.chargeT = 99; hk.x = Math.max(hk.x, 1380); gk.x = Math.max(gk.x, 1700); gk.raiseT = 99; gk.pose = 1; };
        run(+extra || 0.5, hold);
        calm();
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 640;
      } else if (sc === 'texas') {   // v0.38: Texas Ranch (WIDE view, the boss night's dry storm): the BBQ smoker with zombies eating round it, the prairie on fire, a twister out on the field, a Zombie Cowboy twirling his lasso, your lasso flinging a zombie, longhorns charging, an armadillo rolled up, vultures
        build('tower', 770, 'nest', 1); build('tower', 660, 'mg', 1); build('tower', 550, 'mg'); build('wall', 1120, 'wood'); build('wall', 1120, 'stone'); build('trap', 1270, 'bbq');
        night(3);
        onTower(p, 770); p.weapon = 'minigun';
        const tough = { hp: 1e5, maxHp: 1e5 }, R = G.ranch, sm = G.fort.pads[pad('trap', 1270)];
        sm.smoking = true; sm.tick = 99; sm.smoke = 1;
        for (let i = 0; i < 5; i++) place(pick(['walker', 'runner', 'walker']), 1225 + i * 22, Object.assign({ facing: i % 2 ? 1 : -1, eatT: 99, eatOff: 0 }, tough));   // eating at the smoker
        for (let i = 0; i < 3; i++) place(pick(['walker', 'runner']), 1150 + i * 22, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));   // at the outer wall
        const cb = place('cowboy', 1390, Object.assign({ facing: -1, twirlT: 99, lassoCd: 99, pose: 1 }, tough));
        place('armadillo', 1450, Object.assign({ facing: -1, rollT: 99, pose: 4 }, tough));
        for (let i = 0; i < 3; i++) place('longhorn', 1480 + i * 60, Object.assign({ facing: -1, pose: i === 0 ? 2 : 0, chargeT: i === 0 ? 99 : 0 }, tough));
        for (let i = 0; i < 2; i++) place('vulture', 1000 + i * 160, Object.assign({ y: GROUND - 230 - i * 40, facing: -1 }, tough));
        for (let i = 0; i < 5; i++) place(pick(['walker', 'runner', 'snake']), 1640 + i * 36, Object.assign({ facing: -1 }, tough));   // in the fire
        prairieIgnite(1660, 1700);
        R.tw.push({ id: 9, x: 1840, goal: 1840, goalT: 99, t: 6, life: 99, k: 1, fire: 99, hitT: 0 }); R.twCd = 99;
        const hold = () => { cb.twirlT = 99; cb.pose = 1; sm.smoking = true; sm.tick = 99; };
        run(+extra || 2.2, hold);
        const fz = place('walker', 1000, Object.assign({ facing: -1 }, tough)); p.lassoCd = 0; p.facing = 1; p.aimMode = 'keys'; p.target = fz;
        ranchLasso(p); run(0.42, hold);
        calm();
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 700;
      } else if (sc === 'hollow') {   // v0.35: Appalachian Hollow (WIDE view): the rope bridge swinging down and the zombies on it falling into the ravine, the Moth Monster carrying a zombie over the walls, moths flying at the generator, a Jug Thrower's flaming jug, a possum playing dead
        build('tower', 770, 'nest', 1); build('tower', 660, 'mg', 1); build('tower', 550, 'mg'); build('wall', 1120, 'wood'); build('wall', 1120, 'stone');
        night();
        onTower(p, 770); p.weapon = 'minigun';
        const tough = { hp: 1e5, maxHp: 1e5 };
        for (let i = 0; i < 11; i++) place(pick(['walker', 'runner', 'walker', 'possum', 'jugger']), 1445 + i * 30 + Math.random() * 8, Object.assign({ facing: -1, y: GROUND, prevY: GROUND }, tough));   // on the bridge
        place('bear', 1860, Object.assign({ facing: -1 }, tough)); for (let i = 0; i < 3; i++) place(pick(['walker', 'runner']), 1920 + i * 40, Object.assign({ facing: -1 }, tough));
        for (let i = 0; i < 3; i++) place(pick(['walker', 'runner']), 1150 + i * 24, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));   // at the outer wall
        const ps = place('possum', 1250, Object.assign({ pose: 4, playDead: 99, played: true, facing: -1 }, tough));
        const jg = place('jugger', 1330, Object.assign({ facing: -1, throwT: 9, throwCd: 99 }, tough));
        const m = place('mothmon', 1080, Object.assign({ y: GROUND - 190, alt: 170, facing: -1, mode: 'carry', dropX: 600, cd: 99, spot: 1300 }, tough));
        const cargo = place('walker', 1080, Object.assign({ heldBy: m }, tough)); m.cargo = cargo; m.hpAt = m.hp;
        for (let i = 0; i < 5; i++) place('moth', 760 + i * 70, Object.assign({ y: GROUND - 150 - (i % 2) * 50, facing: -1 }, tough));
        const hold = () => { ps.pose = 4; ps.playDead = 99; jg.throwT = 9; m.hpAt = m.hp; };
        run(+extra || 0.3, hold);
        G.shots.push({ kind: 'jug', x: 1210, y: GROUND - 200, vx: -320, vy: -60, rot: 0.6, life: 3 });
        bridgeDrop(p);
        run(0.26, hold); calm();
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars)
        cam = 700;
      } else if (sc === 'rig') {   // v0.19: the Oil Rig (HUGE view): the sea on fire, zombies swimming and climbing the ladder, a shark leaping onto the deck, a Zombie Boat, the Deep-Sea Diver, The Kraken slamming the outer wall
        build('tower', 660, 'nest', 1); build('tower', 770, 'flame'); build('wall', 1100, 'wood'); build('wall', 1100, 'stone'); build('trap', 1180, 'spike');
        night();
        onTower(p, 660); p.weapon = 'rocket';
        const tough = { hp: 1e5, maxHp: 1e5 };
        for (let i = 0; i < 4; i++) place(pick(['walker', 'runner', 'walker']), 1128 + i * 20, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));   // at the outer wall
        for (let i = 0; i < 3; i++) place(pick(['walker', 'diver']), 1268 + i * 14, Object.assign({ facing: -1 }, tough));   // up the ladder
        place('deepdiver', 1345, Object.assign({ facing: -1 }, tough));
        for (let i = 0; i < 12; i++) place(pick(['walker', 'runner', 'diver', 'walker', 'shark']), 1400 + i * 40 + Math.random() * 10, Object.assign({ facing: -1 }, tough));   // swimming through the slick
        const kr = place('kraken', 1640, Object.assign({ facing: -1, krakCd: 99 }, tough));
        const boat = place('zboat', 1790, Object.assign({ facing: -1, carried: 0 }, tough));
        const hold = () => { p.facing = 1; kr.krakCd = 99; kr.x = 1640; kr.burnT = 0; boat.x = 1790; };
        keys[' '] = true;
        run(+extra || 0.3, hold);
        keys[' '] = false;
        G.oil.thick = 1; igniteOil(1600, groundAt(1600));   // THE SEA IS ON FIRE
        run(0.45, hold);
        const slam = KRAKEN.warn + KRAKEN.slam + 0.12;
        G.krak = { x: 1100, t: slam, by: kr.uid, hit: true };   // SLAM on the outer wall
        place('shark', 1215, { facing: -1, y: GROUND - 84, prevY: GROUND - 86, vy: -40, onGround: false });   // leaping out of the sea onto the deck
        calm(); run(0.03, () => { hold(); G.krak.t = slam; });
        for (const z of G.zombies) if (!z.dead) z.hp = z.maxHp;   // (no health bars over the swimmers)
        cam = 500;
      } else if (sc === 'volcano') {   // v0.17: the Volcano erupting: lava bombs, zombies wading through the lava moat, Magma Zombies at a burning wooden wall, a Lava Golem, The Zombie Dragon breathing fire
        build('tower', 660, 'nest', 1); build('tower', 550, 'mg', 1); build('trap', 985, 'spike'); build('barrel', 920, 'oil');
        night();
        onTower(p, 660); p.weapon = 'cryo';
        const tough = { hp: 1e5, maxHp: 1e5 }, wall = G.fort.pads.find(q => q.x === 860);
        for (const x of [895, 915, 940]) place(pick(['magma', 'magma', 'walker']), x, Object.assign({ facing: -1, atkCd: rand(0, 0.9) }, tough));
        for (let i = 0; i < 5; i++) place(pick(['walker', 'runner', 'magma']), 1305 + i * 24, Object.assign({ facing: -1 }, tough));   // wading through the lava
        for (let i = 0; i < 7; i++) place(pick(['walker', 'runner', 'magma', 'bat']), 1440 + i * 36, Object.assign({ facing: -1 }, tough));
        place('golem', 1530, Object.assign({ facing: -1 }, tough));
        for (const x of [1180, 1215]) place('ember', x, Object.assign({ facing: -1 }, tough));
        const dragon = place('dragon', 1230, { y: GROUND - 235, alt: 235, spot: 1230, breathCd: 99 });
        keys[' '] = true;
        const hold = () => { p.facing = 1; dragon.spot = 1230; dragon.breathCd = 99; wall.fire = 6; };
        run(+extra || 0.4, hold);
        dragon.breathT = 0.9; dragon.fireCd = 0; run(0.35, hold);   // FIRE!
        G.erupt = { t: ERUPT.warn + 0.9, next: 0, bombs: [] }; G.eruptCd = 99;
        for (const x of [1500, 1660, 1820, 980]) launchLava(x);
        run(0.25, hold); calm(); run(0.05, hold);
        keys[' '] = false;
        cam = 560;
      } else if (sc === 'mountain') {   // v0.16: Mountain Peak (HUGE view): the horde climbs the mountain, an avalanche breaks loose, a boulder rolls, climbers scale the wall, a goat leaps it, The Boulder Giant; the Mortar and the Drone Swarm
        build('wall', 860, 'wood'); build('wall', 860, 'stone'); build('wall', 1080, 'wood');
        build('tower', 660, 'nest', 1); build('tower', 550, 'mg', 1); build('trap', 1170, 'rocks', 1); build('trap', 1260, 'rocks');
        const p2 = makePlayer(1, 860, { ctrl: CONTROLS.remote, prof: save.players[1], remote: { fire: true } });
        G.players.push(p2); applyGear(p2);
        night();
        onTower(p, 660); p.weapon = 'mortar'; p2.weapon = 'drones';
        Object.assign(p2, { y: GROUND - WALLS.stone.h - 2, prevY: GROUND - WALLS.stone.h - 4, vy: 0, onGround: false });
        const wall = G.fort.pads.find(q => q.x === 1080), tough = { hp: 1e5, maxHp: 1e5 };
        const c1 = place('climber', 1110, tough); startClimb(c1, wall); c1.y = c1.prevY = GROUND - 48;
        place('climber', 1112, tough); place('walker', 1150, tough);
        const goat = place('goat', 1150, Object.assign({ facing: -1 }, tough));
        const kinds = ['walker', 'climber', 'runner', 'goat', 'walker', 'runner'];
        for (let i = 0; i < 16; i++) place(pick(kinds), 1300 + i * 34 + Math.random() * 10, Object.assign({ facing: -1 }, tough));
        for (let i = 0; i < 6; i++) place(pick(kinds), 1640 + i * 30 + Math.random() * 10, Object.assign({ facing: -1 }, tough));
        const giant = place('bgiant', 1770, { facing: -1 });
        keys[' '] = true;
        const hold = () => { p.facing = 1; p2.facing = 1; giant.x = 1770; c1.climbW = wall; c1.pose = 4; c1.y = Math.max(c1.y, GROUND - 60); };
        run(+extra || 0.35, hold);
        Object.assign(goat, { x: 1095, y: GROUND - 118, prevY: GROUND - 118, vy: -60, onGround: false });   // up and over the wooden wall
        rollBoulder(1560, 22, 180); G.boulders[0].vx = 560; G.boulders[0].rot = 2;
        calm(); run(0.05, hold);
        keys[' '] = false;
        G.aval = { id: 99, t: 0.45 }; G.snow = 0;   // the avalanche, just breaking loose at the edge of the mountain top
        for (const z of G.zombies) if (!z.dead && z.x > 1310 && z.x < avalFront(0.45) - 20) { z.buried = 1.2; z.aval = 99; }
        cam = 560;
      } else if (sc === 'wifi') {   // three friends: one at the machine gun, one on the wall, one in the Gunner's Nest
        build('tower', 670, 'mg', 1); build('trap', 940, 'spike'); build('wall', 760, 'stone'); build('tower', 550, 'nest', 1);
        const p2 = makePlayer(1, 760, { ctrl: CONTROLS.remote, prof: save.players[1], remote: { fire: true } });
        const p3 = makePlayer(2, 380, { ctrl: CONTROLS.remote, prof: Object.assign(newProfile(), { owned: ['pistol', 'tesla'], equipped: 'tesla', armors: ['riot'], armor: 'riot' }), remote: { fire: true } });
        G.players.push(p2, p3); applyGear(p2); applyGear(p3);
        night();
        onTower(p, 670); onTower(p3, 550); p.weapon = 'minigun'; p2.weapon = 'cryo'; p3.weapon = 'tesla';
        Object.assign(p2, { y: GROUND - WALLS.stone.h - 2, prevY: GROUND - WALLS.stone.h - 4, vy: 0, onGround: false });
        const kinds = ['walker', 'walker', 'runner', 'dog', 'riot', 'walker'];
        for (let i = 0; i < 10; i++) place(pick(kinds), 810 + i * 28 + Math.random() * 10, { atkCd: rand(0, 0.9) });
        place('brute', 1120); place('crow', 600, { y: GROUND - 230 }); place('bat', 900, { y: GROUND - 200 });
        const dig = place('digger', 450, { facing: -1 });   // a digger popped up inside, right by the generator!
        keys[' '] = true;
        run(+extra || 0.5, () => { p.facing = 1; p2.facing = 1; p3.facing = 1; });
        calm(); run(0.2, () => { p.facing = 1; p2.facing = 1; p3.facing = 1; });
        keys[' '] = false;
        cam = 250;
      }
      G.texts.splice(0, Math.max(0, G.texts.length - 5));   // just a few damage numbers
      if (G.killGoal) G.run.kills = Math.max(G.run.kills, Math.round(G.killGoal * 0.4));
      G.banner = null; G.toast = null; if (sc !== 'journey') G.talk = null; if (cam !== null) G.camX = cam;
      for (const z of G.zombies) z.flash = 0;   // no white hit flashes frozen in the picture
      if (G.fort) for (const q of G.fort.pads) q.flash = 0;
      window.step = () => {};   // freeze the world; the page keeps drawing it
      if (!document.title.startsWith('ERR')) document.title = 'READY';
    } catch (e) { document.title = 'ERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]; }
  }, 50);
})();
