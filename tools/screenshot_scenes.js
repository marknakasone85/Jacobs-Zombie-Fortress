// Sets up the scenes for the README pictures (screenshots/). Used only by tools/take_screenshots.py, which
// opens the game with #scene (or #scene,seconds to try a different moment) and takes a picture.
// The world is frozen once the scene is ready (step does nothing) while the page keeps drawing it.
(function () {
  const [sc, extra] = decodeURIComponent(location.hash.slice(1)).split(',');
  window.onerror = (m, src, l) => { document.title = 'ERR ' + m + ' @' + l; };
  setTimeout(() => {
    try {
      save.unlocked = LEVELS.length; save.numPlayers = 1; save.help = true; save.fort = null; save.gifts = [0, 1, 2, 3, 4, 5];
      const suits = ['military', 'space'];
      save.players.forEach((pr, i) => { pr.owned = ['pistol', 'shotgun', 'rifle', 'plasma', 'minigun', 'rocket', 'quad']; pr.coins = 9000; pr.armors = ARMORS.map(a => a.id); pr.armor = suits[i % 2]; });
      const lvl = { night: 0, build: 0, wifi: 0, forest: 1, desert: 2, arctic: 3, city: 4, base: 5 }[sc];
      startLevel(lvl, true);
      const p = G.players[0];
      const pad = (type, x) => G.fort.pads.findIndex(q => q.type === type && q.x === x);
      const build = (type, x, kind, ups = 0) => { const i = pad(type, x); fortAct(0, i, 'build', kind); for (let k = 0; k < ups; k++) fortAct(0, i, 'up', ''); return G.fort.pads[i]; };
      const run = (sec, f) => { for (let i = 0; i < Math.round(sec * 60); i++) { G.uiLock = false; for (const q of G.players) { q.hp = q.maxHp; q.inv = 1e9; } if (f) f(i); step(1 / 60); } };   // (uiLock: the title menu was open a moment ago)
      const place = (type, x, o = {}) => {   // tougher than usual, so they're still standing when the picture is taken
        const z = spawnZombie(type); z.x = x; z.hp = z.maxHp = z.maxHp * 4;
        if (!z.T.fly && !z.T.drops && !z.T.dig) { z.y = GROUND; z.prevY = GROUND; }
        Object.assign(z, o); return z;
      };
      const onTower = (q, x) => { Object.assign(q, { x, y: GROUND - TOWER_H - 2, prevY: GROUND - TOWER_H - 4, vy: 0, onGround: false }); };
      const night = k => { if (k) startDay(k); startNight(); G.queue = []; G.bossPending = false; G.spawnT = 1e9; G.night = 1; G.texts.length = 0; G.particles.length = 0; };
      const calm = () => { G.texts.length = 0; };   // only the newest damage numbers in the picture
      const sturdy = () => { for (const b of G.barrels) b.hp = 1e9; };   // stray bullets don't set the barrels off
      let cam = null;
      if (sc === 'build') {   // daytime: the build menu open on the left tower
        build('trap', 860, 'spike'); build('barrel', 985, 'boom'); build('tower', 1870, 'mg', 1); build('wall', 1960, 'stone');
        p.x = 1200; p.facing = -1;
        run(0.6);
        openBuild(pad('tower', 1130));
        G.camX = cam = 640;
      } else if (sc === 'night') {   // the Farmhouse Fort at night: MG on the tower, traps, zombies at the walls
        build('tower', 1130, 'mg', 1); build('tower', 1870, 'cannon', 1);
        build('trap', 860, 'spike'); build('trap', 600, 'mines'); build('trap', 2140, 'slime');
        build('barrel', 985, 'boom'); build('wall', 720, 'wood');   // (no barrel near the mines: a mine would set it off)
        night();
        onTower(p, 1130); p.weapon = 'minigun';
        const kinds = ['walker', 'walker', 'runner', 'dog', 'walker', 'bloater', 'runner'];
        for (let i = 0; i < 9; i++) place(pick(kinds), 1005 - i * 30 - Math.random() * 10, { atkCd: rand(0, 0.9) });
        for (let i = 0; i < 6; i++) place(pick(kinds), 690 - i * 34 - Math.random() * 10);
        place('sheep', 820, { facing: 1 }); place('brute', 940);
        place('crow', 330, { y: GROUND - 250 });
        sturdy(); keys[' '] = true;
        run(+extra || 0.3, () => { p.facing = -1; });
        explode(605, GROUND - 40, TURRETS.cannon);   // a cannonball lands in the crowd outside the outer wall
        run(0.12);
        keys[' '] = false;
        G.bullets.push({ x: 930, y: GROUND - 300, vx: -520, vy: 40, life: 2, max: 2, dist: 99, hide: 0, dmg: 0, pierce: 1, hit: new Set(), kind: 'ball', knock: 0, wp: TURRETS.cannon, owner: null });
        cam = 520;
      } else if (sc === 'forest') {   // the Forest Fort at night: Lumberjacks chopping the outer palisade, wolves, spiders
        build('tower', 1140, 'mg', 1); build('trap', 905, 'spike'); build('trap', 650, 'mines'); build('barrel', 995, 'goo');
        night(3);
        onTower(p, 1140); p.weapon = 'minigun';
        const outer = G.fort.pads[pad('wall', 780)]; outer.hp = outer.maxHp * 0.45;   // the Lumberjacks have been at it
        for (let i = 0; i < 4; i++) place('lumberjack', 745 - i * 34, { atkCd: i * 0.2 });
        place('dog', 610, { facing: 1 }); place('dog', 560, { facing: 1 }); place('spider', 680); place('spider', 520);
        place('walker', 470); place('runner', 430, { facing: 1 }); place('walker', 395);
        for (let i = 0; i < 3; i++) place(pick(['walker', 'dog', 'lumberjack']), 1015 - i * 28);   // a few got past the outer wall
        place('crow', 720, { y: GROUND - 250 });
        sturdy(); keys[' '] = true;
        run(+extra || 0.5, () => { p.facing = -1; });
        calm(); run(0.25, () => { p.facing = -1; });
        keys[' '] = false;
        cam = 360;
      } else if (sc === 'desert') {   // the Desert Fort: quicksand swallowing scorpions, mummies in the flames, The Mummy King raising more
        build('tower', 1150, 'flame', 1); build('tower', 1850, 'mg', 1);
        build('trap', 915, 'quick', 1); build('trap', 600, 'quick'); build('barrel', 1005, 'oil'); build('wall', 740, 'wood');
        night(5);   // the last night: The Mummy King's night, in a sandstorm
        onTower(p, 1150);
        const K = place('mummyking', 500, { raiseCd: 99, raised: 0 });
        for (let i = 0; i < 3; i++) place('mummy', 1030 - i * 30, { atkCd: rand(0, 0.9) });   // at the inner wall, in the flames
        const sinking = [place('scorpion', 585), place('walker', 615), place('scorpion', 640, { facing: 1 }), place('scorpion', 895), place('scorpion', 935, { facing: 1 })];
        place('walker', 790); place('runner', 820, { facing: 1 });
        place('crow', 880, { y: GROUND - 260 });
        const pit = G.fort.pads[pad('trap', 915)], pit2 = G.fort.pads[pad('trap', 600)];
        const hold = () => { p.facing = -1; p.aimMode = 'keys'; K.raiseCd = 99; pit.cd = pit2.cd = 9; sinking.forEach((z, i) => { z.x = [585, 615, 640, 895, 935][i]; }); };
        sturdy(); keys[' '] = true;
        run(+extra || 0.5, hold);
        calm(); pit.cd = 0;   // GULP! the quicksand swallows a scorpion
        Object.assign(K, { raiseT: 0.6, pose: 1 }); raiseMummies(K, 2);   // two mummies climb out of the sand
        run(0.25, () => { p.facing = -1; pit2.cd = 9; sinking.forEach((z, i) => { if (!z.dead) z.x = [585, 615, 640, 895, 935][i]; }); });
        keys[' '] = false;
        G.storm = 0.3; G.night = 0.5;   // dusk, so the quicksand and the scorpions show
        cam = 400;
      } else if (sc === 'base') {   // the Military Base: The Zombie Tank shelling the wall, paratroopers dropping in, a missile salvo, the electric fence
        build('tower', 1440, 'missile', 1); fortAct(0, pad('tower', 1310), 'up', '');
        build('trap', 1090, 'fence'); build('barrel', 1190, 'boom');
        night(6);   // the last night: The Zombie Tank's night
        onTower(p, 1440);
        const T = place('ztank', 735, { tankCd: 99 });
        const zapped = [place('riot', 1075, { facing: 1 }), place('walker', 1105), place('runner', 1130)];
        place('walker', 905); place('dog', 990, { facing: 1 }); place('bombie', 870);
        const sky = [[1000, 150], [1215, 95], [1530, 185]], paras = sky.map(([x]) => place('para', x));
        const hold = () => { p.facing = -1; p.aimMode = 'keys'; T.tankCd = 99; paras.forEach((z, i) => Object.assign(z, { x: sky[i][0], y: GROUND - 300 + sky[i][1], prevY: GROUND - 301 + sky[i][1], chute: true, pose: 3, vy: 85 })); };
        sturdy(); keys[' '] = true;
        run(+extra || 0.6, hold);
        calm(); T.tankCd = 0;   // FIRE!
        run(0.3, hold);
        keys[' '] = false;
        zapped.forEach(z => { z.shocked = 0.5; });
        cam = 620;
      } else if (sc === 'arctic') {   // the Arctic Outpost: stone walls, four towers, penguins, a bear and the Yeti
        build('tower', 1150, 'flame', 1); build('tower', 1300, 'mg', 1); build('tower', 1700, 'cannon', 1); build('tower', 1850, 'mg', 1);
        build('trap', 880, 'spike'); build('barrel', 700, 'ice');
        night(5);   // the last night: the Yeti's night
        onTower(p, 1300); p.weapon = 'minigun';
        place('yeti', 990, { throwCd: 99 });
        place('bear', 860); place('dog', 760, { facing: 1 }); place('dog', 640, { facing: 1 });
        place('penguin', 930, { chargeT: 1, pose: 2, facing: 1 }); place('penguin', 700, { chargeT: 1, pose: 2, facing: 1 }); place('penguin', 600);
        place('walker', 1010); place('tiny', 1030); place('tiny', 820); place('walker', 560);
        place('crow', 640, { y: GROUND - 260 });
        sturdy(); keys[' '] = true;
        run(+extra || 0.5, () => { p.facing = -1; });
        calm(); run(0.2, () => { p.facing = -1; });
        keys[' '] = false;
        cam = 520;
      } else if (sc === 'city') {   // the City Stronghold: three rings of walls and The Wall Breaker
        const outer = build('wall', 680, 'wood'); build('wall', 960, 'wood'); fortAct(0, pad('wall', 960), 'build', 'stone');
        fortAct(0, pad('wall', 1240), 'build', 'stone'); fortAct(0, pad('wall', 1240), 'build', 'steel');
        build('tower', 1330, 'mg', 1); build('tower', 1900, 'cannon');   // (on the far side: its blasts would hide the boss)
        build('trap', 800, 'slime'); build('trap', 1090, 'spike'); build('barrel', 1190, 'goo');
        night(6);   // the last night: The Wall Breaker's night
        outer.hp = 0; outer.broken = true; G.platforms = fortPlatforms();   // the outer wall is already down
        onTower(p, 1330); p.weapon = 'minigun';
        const wb = place('breaker', 880, { atkCd: 99 });
        place('riot', 780, { facing: 1 }); place('riot', 720, { facing: 1 });
        const bomb = place('bombie', 840, { facing: 1, atkCd: 99 });
        for (let i = 0; i < 5; i++) place('rat', 620 + i * 40, { facing: 1 });
        place('walker', 700); place('runner', 650); place('leaper', 760);
        place('bat', 1050, { y: GROUND - 200 }); place('bat', 760, { y: GROUND - 250 });
        const dig = spawnZombie('digger'); dig.x = 1140;
        sturdy(); keys[' '] = true;
        const hold = () => { p.facing = -1; wb.atkCd = 99; bomb.fuse = 0; G.diggers.forEach(d => { d.x = 1140; }); };
        run(+extra || 0.4, hold); calm(); run(0.2, hold);
        keys[' '] = false;
        bomb.fuse = 0.5; bomb.pose = 1;
        Object.assign(wb, { atkAnim: 0.17, facing: 1 });
        cam = 600;
      } else if (sc === 'wifi') {   // three friends: one at the machine gun, one on the wall, one at the generator
        build('tower', 1870, 'mg', 1); build('trap', 2140, 'spike'); build('wall', 1960, 'stone');
        const p2 = makePlayer(1, 1960, { ctrl: CONTROLS.remote, prof: save.players[1], remote: { fire: true } });
        const p3 = makePlayer(2, 1560, { ctrl: CONTROLS.remote, prof: Object.assign(newProfile(), { owned: ['pistol', 'aa12'], equipped: 'aa12', armors: ['riot'], armor: 'riot' }), remote: { fire: true } });
        G.players.push(p2, p3); applyGear(p2); applyGear(p3);
        night();
        onTower(p, 1870); p.weapon = 'minigun'; p2.weapon = 'plasma'; p3.weapon = 'aa12';
        Object.assign(p2, { y: GROUND - WALLS.stone.h - 2, prevY: GROUND - WALLS.stone.h - 4, vy: 0, onGround: false });
        const kinds = ['walker', 'walker', 'runner', 'dog', 'riot', 'walker'];
        for (let i = 0; i < 10; i++) place(pick(kinds), 2010 + i * 28 + Math.random() * 10, { atkCd: rand(0, 0.9) });
        place('brute', 2150); place('crow', 1780, { y: GROUND - 230 }); place('bat', 2050, { y: GROUND - 200 });
        const dig = place('digger', 1640, { facing: -1 });   // a digger popped up inside, right by the generator!
        keys[' '] = true;
        run(+extra || 0.5, () => { p.facing = 1; p2.facing = 1; p3.facing = 1; });
        calm(); run(0.2, () => { p.facing = 1; p2.facing = 1; p3.facing = 1; });
        keys[' '] = false;
        cam = 1350;
      }
      G.texts.splice(0, Math.max(0, G.texts.length - 5));   // just a few damage numbers
      if (G.killGoal) G.run.kills = Math.max(G.run.kills, Math.round(G.killGoal * 0.4));
      G.banner = null; G.toast = null; if (cam !== null) G.camX = cam;
      for (const z of G.zombies) z.flash = 0;   // no white hit flashes frozen in the picture
      if (G.fort) for (const q of G.fort.pads) q.flash = 0;
      window.step = () => {};   // freeze the world; the page keeps drawing it
      if (!document.title.startsWith('ERR')) document.title = 'READY';
    } catch (e) { document.title = 'ERR ' + e.message + ' ' + (e.stack || '').split('\n')[1]; }
  }, 50);
})();
