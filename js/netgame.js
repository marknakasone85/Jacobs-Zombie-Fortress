'use strict';
// Wi-Fi co-op (up to 4 players, each on their own computer or tablet).
//
// The host's computer runs the real game. Everyone else sends their buttons to the host
// and draws what the host sends back about 25 times a second (a "snapshot"), plus the
// effects and sounds that happened since the last one, so every screen sees and hears the same fight.
//
// Every player keeps their own coins and guns on their own device: guests send theirs when
// they join, the host keeps the score during the game, and guests save what they earned.
// Between waves everyone shops together: you see your teammates' wallets, buy for yourself and press READY.

const WEAPON_IDS = WEAPONS.map(w => w.id);
const BULLET_KINDS = ['pellet', 'bullet', 'slug', 'flame', 'rocket', 'bolt', 'shrap', 'gl', 'hrocket', 'ball', 'harpoon', 'saw', 'ice', 'mortar', 'drone', 'lava'];   // ball = cannonballs (js/fort.js); harpoon, saw, ice = v0.14 guns
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const ownedMask = prof => WEAPON_IDS.reduce((m, id, i) => m | (prof.owned.includes(id) ? 1 << i : 0), 0);
const maskOwned = m => WEAPON_IDS.filter((id, i) => m & (1 << i));
const armorMask = prof => ARMOR_IDS.reduce((m, id, i) => m | ((prof.armors || []).includes(id) ? 1 << i : 0), 0);
const maskArmors = m => ARMOR_IDS.filter((id, i) => m & (1 << i));
function cleanProfile(p) {   // a guest's coins and guns as they sent them (checked, never trusted blindly)
  const out = newProfile();
  if (p && typeof p === 'object') {
    if (Number.isFinite(p.coins)) out.coins = clamp(Math.floor(p.coins), 0, 999999);
    if (Array.isArray(p.owned)) out.owned = [...new Set(['pistol', ...p.owned.filter(id => WMAP[plainName(id)])])];
    if (WMAP[plainName(p.equipped)] && out.owned.includes(p.equipped)) out.equipped = p.equipped;
    if (Array.isArray(p.armors)) out.armors = [...new Set(p.armors.filter(id => ARMOR_MAP[plainName(id)]))];
    if (out.armors.includes(p.armor)) out.armor = p.armor;
    if (Number.isFinite(p.boost)) out.boost = clamp(Math.floor(p.boost), 0, HEALTH_BOOSTS.length);
    if (p.nades && typeof p.nades === 'object') out.nades = cleanNades(p.nades);
    if (NADE_MAP[plainName(p.nade)]) out.nade = p.nade;
  }
  return out;
}
// Names a guest sends must be plain text: an array like ["minigun"] would still find "minigun" in a lookup table.
function plainName(v) { return typeof v === 'string' ? v : ''; }

// Only one window can host. If you press HOST A GAME in a second window, the first one stops.
const TAKEN_OVER = 'Another window on this computer started hosting, so this window stopped. Use the newest window (only one window can host).';

const NetGame = {
  slots: {},            // host: id -> { id, prof, remote, ready }
  seq: 0, lastN: 0, sendT: 0,
  lobbyLevel: 0,
  // guest-side
  snap: null, shopData: null, ready: false, guestAim: 'keys', presses: [],
  inT: 0, mouseT: 0, lastBool: '', lastMouse: '', profKey: '',

  // ---------------------------------------------------------------- hosting
  async host() {
    await Net.host();
    Net.onMessage = (m, from) => this.hostMessage(m, from);
    this.slots = { 0: { id: 0, prof: save.players[0], remote: null, ready: true } };
    Rec.on = true;
    startHostTicker();
    this.toLobby();
  },
  toLobby() {   // host: everyone back to the lobby
    clearWorld();
    G.players = [];
    for (const s of Object.values(this.slots)) s.ready = false;
    const E = LEVELS[this.lobbyLevel];
    G.levelIndex = E && E.endless && save.beaten.length ? this.lobbyLevel : Math.min(this.lobbyLevel, save.unlocked - 1); G.level = LEVELS[G.levelIndex];   // (Endless Survival opens once you've held a fort, v0.28)
    G.fort = loadFort(G.level, fortSaved(G.levelIndex)); mechSetup(G.level); neonSetup(); siloSetup(); caveSetup(); penSetup(); stormSetup(); bridgeSetup(); refreshFort(true); G.night = 0.75;   // the fort behind the lobby (v0.36: with its own things, like the menu's)
    setState('lobby');
    renderLobby(); showOverlay('lobby');
  },
  guestSlots() { return Object.values(this.slots).filter(s => s.id !== 0); },
  addSlot(id) {
    // key = who this guest is for as long as they stay (what they paid for on the fort is kept under it, js/fort.js)
    if (!this.slots[id]) this.slots[id] = { id, key: `g${id}.${Math.random().toString(36).slice(2, 10) || 'x'}`, prof: newProfile(), remote: { left: false, right: false, down: false, jump: false, fire: false, md: false, mx: 0, my: 0 }, ready: false, seen: performance.now(), won: [] };
    return this.slots[id];
  },
  removeGuest(id) {
    const p = G.players.find(q => q.id === id);
    delete this.slots[id];
    if (p) { G.players = G.players.filter(q => q !== p); toast(`${p.look.tag} left the game`); }
    renderLobbyOrShop();
  },
  // Host: make the player list for a new level from everyone in the game.
  buildPlayers(x) {
    return Object.values(this.slots).sort((a, b) => a.id - b.id).map((s, k) =>
      makePlayer(s.id, x + k * 50, s.id === 0 ? { ctrl: CONTROLS.solo } : { ctrl: CONTROLS.remote, prof: s.prof, remote: s.remote }));
  },
  // Host: someone joined in the middle of a level, so drop them in next to the team.
  addMidGame(s) {
    if (!['playing', 'cleared', 'dying', 'day', 'over'].includes(G.state) || G.players.some(p => p.id === s.id) || !G.fort) return;
    const p = makePlayer(s.id, G.fort.gen.x + rand(-60, 60), { ctrl: CONTROLS.remote, prof: s.prof, remote: s.remote });
    p.inv = 2; p.y = GROUND - 300; p.onGround = false;
    G.players.push(p); G.players.sort((a, b) => a.id - b.id);
    G.run.coins[s.id] = 0;
    banner(`${p.look.tag} JOINED!`, '', 1.6, p.look.tagCol);
  },
  hostMessage(m, from) {
    if (!m || typeof m !== 'object') return;
    if (from === 'server') {
      if (m.t === 'joined') { this.addSlot(m.id).seen = performance.now(); renderLobbyOrShop(); }
      else if (m.t === 'left') this.removeGuest(m.id);
      else if (m.t === 'codeLocked') toast('Too many wrong join codes: press HOST A GAME again for a new code');   // share_server.py WRONG_CODE_BUDGET
      else if (m.t === 'replaced') leaveWifi(TAKEN_OVER);
      return;
    }
    if (!Number.isInteger(from) || from < 1 || from > 3) return;
    const s = this.addSlot(from);
    s.seen = performance.now();
    const p = G.players.find(q => q.id === from);
    switch (m.t) {
      case 'hello':
        // A guest's coins and guns are taken once, when they arrive. After that the host keeps the score:
        // a second hello (a reconnect, or someone sending it on purpose) must not refill armor, health or grenades.
        if (!s.helloed) {
          s.helloed = true; s.prof = cleanProfile(m.prof);
          if (p) { p.prof = s.prof; if (!s.prof.owned.includes(p.weapon)) p.weapon = s.prof.equipped; applyGear(p); }
        }
        if (!p) this.addMidGame(s);
        renderLobbyOrShop();
        break;
      case 'in': {
        const r = s.remote;
        Object.assign(r, { left: !!m.l, right: !!m.r, down: !!m.d, jump: !!m.j, fire: !!m.f, md: !!m.md, mx: num(m.mx, -1e5, 1e5), my: num(m.my, -1e5, 1e5) });
        if (!p) break;
        p.aimMode = m.mm ? 'mouse' : 'keys';
        for (const k of Array.isArray(m.p) ? m.p.slice(0, 8) : []) {
          if (k === 'jump') p.jumpBuf = 0.13;
          else if (k === 'prev') cycleWeapon(p, -1);
          else if (k === 'next') cycleWeapon(p, 1);
          else if (k === 'nade') throwNade(p);
          else if (k === 'ntype') cycleNade(p);
          else if (k === 'lasso') ranchLasso(p);   // Texas (v0.38, js/ranch.js)
          else if (/^s\d{1,2}$/.test(k)) selectSlot(p, +k.slice(1));
        }
        break;
      }
      case 'buy': { const wp = WMAP[plainName(m.w)]; if (wp && shopOpen()) shopBuy(from, wp); break; }
      case 'equip': if (WMAP[plainName(m.w)] && shopOpen()) shopEquip(from, m.w); break;
      case 'medkit': if (shopOpen()) shopMedkit(from); break;
      case 'sell': { const wp = WMAP[plainName(m.w)]; if (wp && shopOpen()) shopSell(from, wp); break; }
      case 'armorBuy': case 'armorWear': case 'armorSell':
        if (ARMOR_MAP[plainName(m.w)] && shopOpen()) shopArmor(from, m.t.slice(5).toLowerCase(), m.w);
        break;
      case 'boost': if (shopOpen()) shopBoost(from); break;
      case 'nadeBuy': case 'nadePick': if (NADE_MAP[plainName(m.w)] && shopOpen()) shopNade(from, m.t === 'nadeBuy' ? 'buy' : 'pick', m.w); break;
      case 'fort': if ((G.state === 'day' || G.state === 'playing') && Number.isInteger(m.i)) fortAct(from, m.i, plainName(m.a), plainName(m.k)); break;   // build on the fort (at night: repairs only; fortAct checks, js/fort.js)
      case 'ready': s.ready = !!m.v; if (G.state === 'shop') renderShop(true); break;   // rebuilds only if something changed
    }
  },
  hostTick(dt) {
    Net.maintain(dt, () => {   // the host's connection came back with the same code: everyone rejoins
      for (const s of this.guestSlots()) delete this.slots[s.id];
      G.players = G.players.filter(p => p.id === 0);
      renderLobbyOrShop();
    }, () => leaveWifi(TAKEN_OVER));
    // Friends send a heartbeat every second. One we haven't heard from in 25 seconds has gone.
    const now = performance.now();
    for (const s of this.guestSlots()) if (now - s.seen > 25000) this.removeGuest(s.id);
    if (!this.guestSlots().length) { Rec.take(); return; }
    this.sendT -= dt;
    if (this.sendT > 0) return;
    // If the network is busy, wait for it instead of skipping, so no effects or sounds get lost.
    if (Net.inflight > 2) return;
    this.sendT = G.state === 'lobby' || G.state === 'shop' ? 0.2 : 0.04;
    Net.send(this.snapshot());
  },
  snapshot() {
    const b = Rec.take();
    const s = { t: 's', n: ++this.seq, st: G.state === 'paused' ? G.pausedFrom : G.state, lv: G.levelIndex, wv: G.waveIndex, cam: r1(G.camX + VW / 2), left: zombiesLeft(), sh: r1(G.shake), hf: r2(G.hurtFlash), boss: G.boss && !G.boss.dead ? G.boss.uid : 0, fx: b.fx, au: b.au };
    s.pl = G.players.map(p => [p.id, r1(p.x), r1(p.y), Math.round(p.vx), p.facing, r2(p.aim), p.onGround ? 1 : 0, Math.ceil(p.hp), p.dead ? 1 : 0, r2(p.deadT), r2(p.inv),
      WEAPON_IDS.indexOf(p.weapon), r2(p.recoil), r2(p.flashT), r2(p.walkT), p.cd <= 0.08 ? 1 : 0, p.prof.coins, r2(p.coinPulse || 0),
      p.target && !p.target.dead ? p.target.uid : 0, p.aimMode === 'mouse' ? 1 : 0, p.firing ? 1 : 0, ownedMask(p.prof), p.maxHp, 0, 0,   // (23, 24 were melee swings: no swords any more, v0.14)
      ARMOR_IDS.indexOf(p.armorId) + 1, Math.ceil(p.armor || 0), p.maxArmor || 0, armorMask(p.prof), p.prof.boost || 0,
      NADE_IDS.map(id => nadeCount(p.prof, id)), Math.max(0, NADE_IDS.indexOf(p.prof.nade)), r2(p.throwT || 0), p.manning ? 1 : 0, p.mech ? 1 : 0, r2(p.lassoCd || 0)]);   // (34: in the Guardian Mech, v0.20; 35: the lasso's cooldown, v0.38)
    s.zs = G.zombies.map(z => [z.uid, ZTYPE_NAMES.indexOf(z.type), r1(z.x), r1(z.y), z.facing, z.flash > 0 ? 1 : 0, z.dead ? 1 : 0, r2(z.deadT), r2(z.walkT), r2(z.atkAnim), r2(clamp(z.hp / z.maxHp, 0, 1)), z.ci[0], z.ci[1], z.ci[2], r1(z.phase), z.sz || 1, z.pose || 0, z.onGround ? 1 : 0, z.frozen > 0 ? 1 : 0, z.sticky > 0 ? 1 : 0, z.shocked > 0 ? 1 : 0,
      z.shield > 0 ? Math.max(0.01, r2(z.shield / z.maxShield)) : 0, z.rage > 0 ? 1 : 0, z.pinned > 0 ? (z.pinDir < 0 ? -1 : 1) : 0, z.buried > 0 ? r2(z.buried) : 0,   // (24: buried in snow, v0.16)
      z.T.body === 'boat' ? [z.carried || 0, Math.abs(z.vx) > 3 ? 1 : 0] : z.T.siege ? r2(z.build === undefined ? 1 : z.build) : 0,   // (25: a Zombie Boat's riders gone and whether it's moving, v0.19; a siege weapon's building, v0.44)
      (z.loot > 0 ? 1 : 0) | (z.screamT > 0 ? 2 : 0) | (z.throwT > 0 ? 4 : 0)]);   // (26: a raccoon's sack of coins, a roar, a rock held up: v0.33)
    s.bu = G.bullets.filter(q => q.dist >= q.hide * 0.7).map(q => [BULLET_KINDS.indexOf(q.kind), Math.round(q.x), Math.round(q.y), Math.round(q.vx), Math.round(q.vy), r2(q.life / q.max)]);
    s.gr = G.nades.map(g => [NADE_IDS.indexOf(g.type), Math.round(g.x), Math.round(g.y), r1(g.rot), g.stuck ? 1 : 0, r2(g.fuse)]);
    s.po = G.pools.map(q => [Math.round(q.x), Math.round(q.y), q.w, r2(q.t / q.max), Math.max(0, POOL_KINDS.indexOf(q.kind))]);
    s.es = G.shots.map(q => [SHOT_IDS.indexOf(q.kind), Math.round(q.x), Math.round(q.y), r1(q.rot)]);
    s.kc = [G.run.kills, G.killGoal];
    s.ft = fortSnap();   // the walls, towers, traps, generator and diggers (js/fort.js)
    s.air = airSnap();   // allied planes at the Super Fortress (js/air.js)
    s.tk = G.talk ? talkSnap() : 0;   // the radio talk, the journey map and the credits (js/story.js)
    if (G.state === 'map') s.mp = journeySnap();
    if (G.state === 'credits') s.cr = creditsSnap();
    s.sw = [G.subWave || 0, G.subWaves || 1, r1(Math.max(0, G.waveBreak || 0)), G.fp || 1, G.diff || 0];   // which wave of the night, the break before the next, FIREPOWER and difficulty
    s.ba = G.barrels.map(b => [BARREL_IDS.indexOf(b.kind), r1(b.fly ? b.cx : b.x), r1(b.fly ? b.cy : b.y), r2(b.rot), (b.gone ? 1 : 0) | (b.fly ? 2 : 0) | (b.armed ? 4 : 0),
      r2(clamp(b.hp / b.T.hp, 0, 1)), r2(b.drop), r2(b.wob), r2(b.flash)]);
    s.bm = G.beams.map(m => [Math.round(m.x1), Math.round(m.y1), Math.round(m.x2), Math.round(m.y2), r2(m.t), m.rail ? 1 : 0]);   // (5: the Railgun's, v0.16)
    s.co = G.coins.map(c => [c.kind === 'heart' ? 1 : 0, c.val, Math.round(c.x), Math.round(c.float ? c.baseY : c.y), c.float ? 1 : 0, r1(c.t), c.pull ? 1 : 0, Math.round(c.vx || 0), Math.round(c.vy || 0)]);
    if (G.state === 'shop' || G.state === 'day') s.shop = { next: G.state === 'day' ? { level: G.levelIndex, wave: G.waveIndex, day: true } : G.next, ready: this.readyIds() };
    if (G.state === 'over' || G.state === 'win') s.run = G.run;
    if (G.state === 'lobby') s.lobby = Object.values(this.slots).map(sl => [sl.id, sl.prof.coins]);
    s.won = Object.fromEntries(this.guestSlots().filter(sl => sl.won.length).map(sl => [sl.id, sl.won]));
    return s;
  },
  readyIds() { return this.guestSlots().filter(s => s.ready).map(s => s.id); },
  // Host: everyone playing when a level is beaten gets it unlocked on their own device.
  levelWon(i, m = 1) {   // [fort, medal] (v0.27)
    for (const p of G.players) { const s = this.slots[p.id]; if (!s || s.id === 0) continue; const w = s.won.find(w => w[0] === i); if (w) w[1] = Math.max(w[1], m); else s.won.push([i, m]); }
  },

  // ---------------------------------------------------------------- joining
  async join(code) {
    await Net.join(code);
    Net.onMessage = (m, from) => this.guestMessage(m, from);
    Object.assign(this, { lastN: 0, shopData: null, ready: false, presses: [], profKey: '' });
    clearWorld(); G.players = [];
    this.sayHello();
    setState('lobby'); renderLobby(); showOverlay('lobby');
  },
  sayHello() { Net.send({ t: 'hello', prof: save.players[0] }, 'host', true); },
  guestMessage(m, from) {
    if (!m || typeof m !== 'object') return;
    if (from === 'server') {
      if (m.t === 'hostLeft' && !m.rehost) leaveWifi(m.reason || 'The host ended the game.');
      return;
    }
    if (m.t === 's') this.apply(m);
  },
  // Guest: turn the host's snapshot into things we can draw.
  apply(s) {
    // A strange snapshot must never freeze this screen or put HTML into it: every number is made a real, limited
    // number, every name must be a known one, every list has a cap (the helpers are at the end of this file).
    const n = +s.n;
    if (!Number.isInteger(n)) return;
    if (n <= this.lastN && n > 5 && this.lastN - n < 5000) return;   // an old one that arrived late (a big jump back = the host started again)
    this.lastN = n;
    const lv = Number.isInteger(s.lv) && LEVELS[s.lv] ? s.lv : 0;
    if (!G.level || G.levelIndex !== lv || G.level !== LEVELS[lv]) { G.levelIndex = lv; G.level = LEVELS[lv]; }
    const before = G.state, L = G.level;
    if (NET_STATES.has(s.st)) G.state = s.st;
    G.waveIndex = int(s.wv, 0, L.waves.length - 1); G.netLeft = int(s.left, 0, 1e5); G.shake = num(s.sh, 0, 40); G.hurtFlash = Math.max(G.hurtFlash, num(s.hf, 0, 1));
    if (Array.isArray(s.sw)) { G.subWaves = int(s.sw[1], 1, 9, 1); G.subWave = int(s.sw[0], 0, G.subWaves - 1); G.waveBreak = num(s.sw[2], 0, 60); G.fp = Math.round(num(s.sw[3], 1, FP_MAX, 1) * 10) / 10; G.diff = int(s.sw[4], 0, DIFFS.length - 1); }
    G.netCam = clamp(num(s.cam, -XY, XY) - VW / 2, 0, Math.max(0, L.worldW - VW)); if (G.buildFocus == null || G.state !== 'day') G.camX = G.netCam;   // looking at a build spot of your own (guestTick)
    applyFortSnap(s.ft);
    try { applyAirSnap(s.air); } catch (e) { G.air = null; }   // (js/air.js)
    try { if (s.tk) applyTalkSnap(s.tk); else G.talk = null; } catch (e) { G.talk = null; }   // (js/story.js)
    try { if (G.state === 'map') applyJourneySnap(s.mp); if (G.state === 'credits') applyCreditsSnap(s.cr); } catch (e) { /* draw what we have */ }
    const oldP = new Map(G.players.map(p => [p.id, p])), seen = new Set();
    G.players = list(s.pl, 4).filter(a => Number.isInteger(a[0]) && a[0] >= 0 && a[0] < 4 && !seen.has(a[0]) && seen.add(a[0])).map(a => {
      const p = oldP.get(a[0]) || makePlayer(a[0], 0, { ctrl: CONTROLS.remote, prof: newProfile(), remote: {} });
      p.x = num(a[1], -XY, XY); p.y = num(a[2], -XY, XY); p.vx = num(a[3], -1e4, 1e4); p.facing = a[4] === -1 ? -1 : 1; p.aim = num(a[5], -7, 7);
      p.onGround = !!a[6]; p.hp = num(a[7], 0, 1e4); p.dead = !!a[8]; p.deadT = num(a[9], 0, 1e4); p.inv = num(a[10], -1e4, 1e4);
      p.weapon = pickOf(WEAPON_IDS, a[11], 'pistol'); p.recoil = num(a[12], 0, 2); p.flashT = num(a[13], -1e4, 1); p.walkT = num(a[14], -1e6, 1e6); p.cd = a[15] ? 0 : 1;
      p.prof.coins = int(a[16], 0, 1e7); p.coinPulse = num(a[17], 0, 2); p.targetUid = num(a[18], 0, 1e9); p.aimMode = a[19] ? 'mouse' : 'keys'; p.firing = !!a[20];
      p.prof.owned = maskOwned(int(a[21], 0, 2 ** 31)); p.prof.equipped = p.weapon; p.maxHp = num(a[22], 1, 1e4, 100);
      p.armorId = pickOf(ARMOR_IDS, int(a[25], 0, 99) - 1, ''); p.armor = num(a[26], 0, 1e4); p.maxArmor = num(a[27], 0, 1e4);   // armor and health boosts
      p.prof.armors = maskArmors(int(a[28], 0, 2 ** 31)); p.prof.armor = p.armorId; p.prof.boost = int(a[29], 0, HEALTH_BOOSTS.length);
      p.prof.nades = Object.fromEntries(NADE_IDS.map((id, i) => [id, Array.isArray(a[30]) ? int(a[30][i], 0, 99) : 0])); p.prof.nade = pickOf(NADE_IDS, a[31], 'frag');
      const thr = num(a[32], 0, 5);
      if (thr > (p.throwT || 0) + 0.02) p.throwT = thr;   // a new grenade throw started (we animate it here)
      p.manning = a[33] ? true : null;   // standing at a fixed weapon (js/fort.js)
      p.mech = a[34] === 1;   // in Washington DC's Guardian Mech (js/mech.js)
      p.lassoCd = num(a[35], 0, 9);   // Texas: the lasso's cooldown (v0.38)
      return p;
    });
    const oldZ = new Map(G.zombies.map(z => [z.uid, z]));
    G.zombies = list(s.zs, 700).map(a => {   // (the Super Fortress has hundreds at once)
      const uid = num(a[0], 0, 1e12);
      let z = oldZ.get(uid);
      if (!z) { z = makeZombieBody(pickOf(ZTYPE_NAMES, a[1], 'walker'), [int(a[11], 0, 9), int(a[12], 0, 9), int(a[13], 0, 9)], num(a[15], 0.5, 2, 1)); z.uid = uid; }
      z.x = num(a[2], -XY, XY); z.y = num(a[3], -XY, XY); z.facing = a[4] === -1 ? -1 : 1;
      z.flash = a[5] ? 0.05 : 0; z.dead = !!a[6]; z.deadT = num(a[7], 0, 1e4); z.walkT = num(a[8], -1e6, 1e6); z.atkAnim = num(a[9], 0, 2); z.hp = num(a[10], 0, 1); z.maxHp = 1; z.phase = num(a[14], -1e4, 1e4);
      z.pose = int(a[16], 0, 5); z.onGround = a[17] !== 0;   // (5: a Zombie Monkey sitting on a tower gun, v0.25)   // a charging sheep, a hopping kangaroo...
      z.frozen = a[18] ? 1 : 0;                          // stuck in a block of ice
      z.sticky = a[19] ? 1 : 0; z.shocked = a[20] ? 1 : 0;   // stuck in slime, zapped by lightning (js/barrels.js)
      z.shield = num(a[21], 0, 1); z.maxShield = 1; z.rage = a[22] ? 1 : 0;   // a riot shield (how much is left), gone wild after a scream (js/specials.js)
      z.pinned = a[23] ? 1 : 0; z.pinDir = a[23] === -1 ? -1 : 1;   // a harpoon through it, and which way it points (v0.14)
      z.buried = num(a[24], 0, 5);   // under the avalanche's snow (Mountain Peak, v0.16)
      { const f = int(a[26], 0, 7); z.loot = f & 1 ? 1 : 0; z.screamT = f & 2 ? 0.5 : 0; z.throwT = f & 4 ? 0.3 : 0; }   // (v0.33: a raccoon with stolen coins, a roar, a rock about to be thrown)
      if (z.T.siege) z.build = num(a[25], 0, 1);   // how far its building has got (v0.44, js/siege.js)
      if (z.T.body === 'boat') { const b = Array.isArray(a[25]) ? a[25] : [0, 0]; z.carried = int(b[0], 0, 20); z.vx = b[1] === 1 ? z.facing * 100 : 0; }   // a Zombie Boat: riders gone, moving (v0.19)
      return z;
    });
    const bossUid = num(s.boss, 0, 1e12);
    G.boss = bossUid ? G.zombies.find(z => z.uid === bossUid) || null : null;
    for (const p of G.players) p.target = p.targetUid ? G.zombies.find(z => z.uid === p.targetUid) || null : null;
    G.bullets = list(s.bu, 1500).map(a => ({ kind: pickOf(BULLET_KINDS, a[0], 'bullet'), x: num(a[1], -XY, XY), y: num(a[2], -XY, XY), vx: num(a[3], -1e4, 1e4), vy: num(a[4], -1e4, 1e4), life: num(a[5], 0, 1), max: 1, dist: 1, hide: 0 }));
    G.nades = list(s.gr, 100).map(a => ({ type: pickOf(NADE_IDS, a[0], 'frag'), x: num(a[1], -XY, XY), y: num(a[2], -XY, XY), rot: num(a[3], -1e4, 1e4), stuck: !!a[4], fuse: num(a[5], 0, 10) }));
    G.pools = list(s.po, 40).map(a => ({ x: num(a[0], -XY, XY), y: num(a[1], -XY, XY), w: num(a[2], 0, 600), k: num(a[3], 0, 1), kind: pickOf(POOL_KINDS, a[4], 'acid') }));
    G.shots = list(s.es, 100).map(a => ({ kind: pickOf(SHOT_IDS, a[0], 'snow'), x: num(a[1], -XY, XY), y: num(a[2], -XY, XY), rot: num(a[3], -1e4, 1e4) }));
    if (Array.isArray(s.kc)) G.netKills = [int(s.kc[0], 0, 1e7), int(s.kc[1], 0, 1e7)];
    G.barrels = list(s.ba, 80).map(a => {
      const kind = pickOf(BARREL_IDS, a[0], 'boom'), T = BARRELS[kind], f = int(a[4], 0, 7), x = num(a[1], -XY, XY), y = num(a[2], -XY, XY);
      return { kind, T, w: T.w, h: T.h, x, y, cx: x, cy: y, rot: num(a[3], -1e4, 1e4), gone: !!(f & 1), fly: !!(f & 2), armed: !!(f & 4),
        hpK: num(a[5], 0, 1), drop: num(a[6], 0, 1), wob: num(a[7], 0, 1), flash: num(a[8], 0, 1) };
    });
    G.beams = list(s.bm, 50).map(a => { const rail = a[5] === 1, max = rail ? RAIL_BEAM : 0.16; return { x1: num(a[0], -XY, XY), y1: num(a[1], -XY, XY), x2: num(a[2], -XY, XY), y2: num(a[3], -XY, XY), t: num(a[4], 0, max), max, rail }; });
    G.coins = list(s.co, 600).map(a => { const y = num(a[3], -XY, XY); return { kind: a[0] ? 'heart' : 'coin', val: int(a[1], 0, 100), x: num(a[2], -XY, XY), y, baseY: y, float: !!a[4], t: num(a[5], 0, 1e4), spin: 0, pull: !!a[6], vx: num(a[7], -1e4, 1e4), vy: num(a[8], -1e4, 1e4) }; });
    for (const item of list(s.fx, 500)) {   // the effects and sounds the host made since the last snapshot
      const args = FX_NAMES.has(item[0]) && Array.isArray(item[1]) ? cleanFx(item[0], item[1]) : null;
      if (args) try { window[item[0]](...args); } catch (e) { /* one odd effect must not stop the rest */ }
    }
    for (const [k, a] of list(s.au, 300)) {
      if (!Array.isArray(a) || typeof a[0] !== 'string') continue;
      try {
        if (k === 'p') Sound.play(a[0], a[1] === null ? undefined : num(a[1], -XY, XY), typeof a[2] === 'number' ? a[2] : undefined);
        else if (k === 'z' && ZTYPES[a[0]] && own(ZTYPES, a[0])) Sound.zombie({ type: a[0], voice: num(a[1], 0.5, 2, 1), x: num(a[2], -XY, XY) }, str(a[3], 12));
      } catch (e) { /* a sound that can't play is skipped */ }
    }
    if (s.shop && typeof s.shop === 'object') {
      const nx = s.shop.next && typeof s.shop.next === 'object' ? s.shop.next : {};
      this.shopData = { next: { level: int(nx.level, 0, LEVELS.length - 1), wave: int(nx.wave, 0, 99), day: !!nx.day }, ready: list(s.shop.ready, 4, false).filter(Number.isInteger) };
    }
    if (s.run && typeof s.run === 'object') G.run = { kills: int(s.run.kills, 0, 1e7), coins: [0, 1, 2, 3].map(i => (Array.isArray(s.run.coins) ? int(s.run.coins[i], 0, 1e7) : 0)) };
    if (s.lobby) this.lobbyData = list(s.lobby, 4).map(q => [int(q[0], 0, 3), int(q[1], 0, 1e7)]);
    const won = s.won && typeof s.won === 'object' && own(s.won, String(Net.id)) ? s.won[Net.id] : null;
    if (G.state === 'day' || G.state === 'playing') G.medalNew = 0;   // (a new medal shows on the win screen of the fort it was won at)
    for (const w of list(won, LEVELS.length)) {   // [fort, medal] (v0.27)
      const i = Array.isArray(w) ? w[0] : NaN, m = Array.isArray(w) ? int(w[1], 1, 3, 1) : 1;
      if (Number.isInteger(i) && i >= 0 && i < LEVELS.length && (!save.beaten.includes(i) || medalOf(i) < m)) markBeaten(i, m);
    }
    this.saveMine();
    if (G.state !== before && buildPad >= 0 && G.state !== 'day' && G.state !== 'playing') closeBuild();   // (the night's repair menu closes at dawn, v0.23)
    if (G.state !== before) this.guestStateChanged(before);
    else if (G.state === 'shop') renderShop(true);
    else if (G.state === 'lobby') renderLobby(true);
    else if (G.state === 'day') { if ($('shop').classList.contains('show')) renderShop(true); if (buildPad >= 0) renderBuild(true); }
    else if (G.state === 'playing' && buildPad >= 0) renderBuild(true);   // the repair menu at night (v0.23)
  },
  // Guest: keep the coins and guns we earned in this game on our own device.
  saveMine() {
    const me = G.players.find(p => p.id === Net.id); if (!me) return;
    const key = [me.prof.coins, me.prof.owned.join(','), me.weapon, me.prof.armors.join(','), me.prof.armor, me.prof.boost, NADE_IDS.map(id => nadeCount(me.prof, id)).join(','), me.prof.nade].join('|');
    if (key === this.profKey) return;
    this.profKey = key;
    Object.assign(save.players[0], { coins: me.prof.coins, owned: me.prof.owned.slice(), equipped: me.weapon, armors: me.prof.armors.slice(), armor: me.prof.armor, boost: me.prof.boost,
      nades: cleanNades(me.prof.nades), nade: me.prof.nade });
    writeSave();
  },
  guestStateChanged(before) {
    if (before === 'shop' || before === 'day') this.ready = false;
    if (before === 'day') { buildPad = -1; G.buildFocus = null; }   // night falls: the build menu closes
    if (G.state === 'shop') { renderShop(); showOverlay('shop'); }
    else if (G.state === 'over') showGameOver();
    else if (G.state === 'win') showWin();
    else if (G.state === 'lobby') { renderLobby(); showOverlay('lobby'); }
    else if (!document.getElementById('netmenu').classList.contains('show')) hideOverlays();
  },
  guestTick(dt) {
    Net.maintain(dt, () => this.sayHello(), () => leaveWifi('The Wi-Fi game ended or has a new code. Ask the host for the code and join again.'));
    for (const c of G.coins) { c.spin = G.t * 6 + c.x * 0.1; if (c.float) c.y = c.baseY + Math.sin(G.t * 3 + c.x * 0.05) * 3; }
    for (const p of G.players) { p.coinPulse = Math.max(0, (p.coinPulse || 0) - dt * 3); p.flashT -= dt; p.throwT = Math.max(0, (p.throwT || 0) - dt); }
    G.hurtFlash = Math.max(0, G.hurtFlash - dt);
    if (G.air) G.air.t += dt;   // (the host's snapshots set it again)
    updateFX(dt);
    if (G.state === 'day' && G.buildFocus != null) G.camX = lerp(G.camX, clamp(G.buildFocus - VW / 2, 0, Math.max(0, G.level.worldW - VW)), Math.min(1, dt * 5));   // your own look at a build spot
    else if (G.level) {   // v0.15: every screen has its own VIEW, so keep your own player on yours (the host's view may be wider)
      const me = G.players.find(p => p.id === Net.id), cam = G.netCam !== undefined ? G.netCam : G.camX;
      G.camX = me ? clamp(clamp(cam, me.x - VW + 80, me.x - 80), 0, Math.max(0, G.level.worldW - VW)) : cam;
    }
    for (const p of G.players) Sound.hold('motor' + p.id, 'motor', p.firing && !p.dead && p.weapon === 'minigun', p.x);
    this.sendInput(dt);
    // Heartbeat, and keep saying hello until the host has us on its list.
    this.hbT = (this.hbT || 0) - dt;
    if (this.hbT <= 0) {
      this.hbT = 1;
      const listed = G.state === 'lobby' ? (this.lobbyData || []).some(q => q[0] === Net.id) : G.players.some(p => p.id === Net.id);
      if (!listed) this.sayHello(); else if (performance.now() - (this.lastSent || 0) > 900) Net.send({ t: 'hb' }, 'host');
    }
  },
  // Guest: send our buttons when they change, every key press, and a heartbeat twice a second.
  sendInput(dt) {
    if (!['playing', 'cleared', 'dying', 'day'].includes(G.state) || document.querySelector('.overlay.show')) { this.presses = []; return; }
    const c = CONTROLS.solo, k = list => list.some(n => keys[n]);
    const mm = this.guestAim === 'mouse';
    const m = { t: 'in', l: k(c.left) || touch.left, r: k(c.right) || touch.right, d: k(c.down) || touch.down, j: k(c.jump) || touch.jump, f: k(c.fire) || touch.fire,
      md: mm && mouse.down, mm, mx: Math.round(mouseWX()), my: Math.round(mouseWY()), p: this.presses };
    const bools = [m.l, m.r, m.d, m.j, m.f, m.md, m.mm].map(Number).join('');
    const mouseKey = mm ? `${Math.round(m.mx / 4)},${Math.round(m.my / 4)}` : '';
    this.inT -= dt; this.mouseT -= dt;
    const urgent = this.presses.length > 0 || bools !== this.lastBool;
    if (urgent || this.inT <= 0 || (mouseKey !== this.lastMouse && this.mouseT <= 0)) {
      if (Net.send(m, 'host', urgent)) {
        this.inT = 0.5; this.mouseT = 0.05; this.lastBool = bools; this.lastMouse = mouseKey; this.presses = []; this.lastSent = performance.now();
      }
    }
  },
  press(name) { if (this.presses.length < 8) this.presses.push(name); },
};

// ---- Lobby screen -------------------------------------------------------------
function renderLobby(quiet = false) {
  const host = Net.isHost;
  const people = host ? Object.values(NetGame.slots).map(s => [s.id, s.prof.coins]) : (NetGame.lobbyData || []);
  const key = JSON.stringify([host, people, save.unlocked, Net.code]);
  if (quiet && key === renderLobby.key) return;
  renderLobby.key = key;
  $('lobbyHost').style.display = host ? '' : 'none';
  $('lobbyGuest').style.display = host ? 'none' : '';
  $('lCode').textContent = Net.code || '----';
  $('lAddr').textContent = (Net.address || location.origin).replace(/^https?:\/\//, '');
  $('lGuestCode').textContent = Net.code || '';
  $('lPlayers').innerHTML = [0, 1, 2, 3].map(id => {
    const p = people.find(q => q[0] === id), look = LOOKS[id];
    if (!p) return `<div class="lp empty"><span class="ptag p${id + 1}">P${id + 1}</span>waiting...</div>`;
    const me = id === (Net.id ?? 0);
    return `<div class="lp"><span class="ptag p${id + 1}">${look.tag}</span>${id === 0 ? 'Host' : 'Player ' + (id + 1)}${me ? ' (you)' : ''}<span class="lpc"><i class="coin"></i>${p[1]}</span></div>`;
  }).join('');
  const box = $('lLevels'); box.innerHTML = '';
  if (host) fortList(box);   // the host picks the fort (js/game.js)
}
function renderLobbyOrShop() {
  if (G.state === 'lobby') renderLobby();
  else if (G.state === 'shop') renderShop();
}
// Leave a Wi-Fi game (or end it, for the host) and go back to the title screen.
function leaveWifi(message) {
  if (Net.isHost) stopHostTicker();
  Net.leave();
  Rec.on = false; Rec.take();
  NetGame.slots = {};
  clearWorld(); G.players = [];
  toTitle('net');
  if (message) $('netErr').textContent = message;
}

// ---- Checking what the host sends (a guest's screen must never freeze, crash or show HTML from a strange snapshot) ----
const XY = 1e5;   // no place in any fort is further away than this
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const NET_STATES = new Set(['title', 'lobby', 'day', 'playing', 'cleared', 'dying', 'shop', 'over', 'win', 'paused', 'map', 'credits']);   // (map, credits: js/story.js)
const num = (v, lo, hi, d = 0) => { const x = +v; return Number.isFinite(x) ? clamp(x, lo, hi) : clamp(d, lo, hi); };
const int = (v, lo, hi, d = 0) => Math.floor(num(v, lo, hi, d));
const str = (v, max = 80) => (typeof v === 'string' ? v.slice(0, max) : '');
const pickOf = (arr, i, d) => (Number.isInteger(i) && i >= 0 && i < arr.length ? arr[i] : d);
// The first `max` items of a list (only lists inside it, unless rows = false).
const list = (v, max, rows = true) => (Array.isArray(v) ? v.slice(0, max).filter(a => !rows || Array.isArray(a)) : []);
const colOf = v => (typeof v === 'string' && v.length <= 32 && /^(#[0-9a-f]{3,8}|rgba?\([0-9., ]+\))$/i.test(v) ? v : undefined);
const PART_TYPES = new Set(['dust', 'fire', 'flash', 'goo', 'plus', 'ring', 'shell', 'smoke', 'spark', 'zap']);
// How to check each effect's arguments: 'x' = a place, 's' = short text, 'c' = a colour, [lo, hi] = a number in that range.
const FX_ARGS = {
  goo: ['x', 'x', [0, 60], [-1, 1], [0, 3], 's'], sparks: ['x', 'x', [0, 60], [-10, 10], [0, 7], 'c', [0, 3000]],
  smoke: ['x', 'x', [0, 40], [0, 80], 'c'], fireBurst: ['x', 'x', [0, 60], [0, 4]], dust: ['x', 'x', [0, 40], 'c'],
  ring: ['x', 'x', [0, 800], 'c', [0.01, 3]], flashAt: ['x', 'x', [0, 600]], addText: ['x', 'x', 's', 'c', [6, 48]],
  hitNum: [[0, 1e12], 'x', 'x', [0, 1e7]], banner: ['s', 's', [0, 8], 'c'], toast: ['s'],
};
function cleanFx(name, args) {
  if (name === 'addPart') { const p = cleanPart(args[0]); return p ? [p] : null; }
  const spec = own(FX_ARGS, name) ? FX_ARGS[name] : null;
  if (!spec) return null;
  return spec.map((t, i) => {
    const v = args[i];
    if (v === undefined || v === null) return undefined;   // undefined = the effect's own default
    return t === 'x' ? num(v, -XY, XY) : t === 's' ? str(v) : t === 'c' ? colOf(v) : num(v, t[0], t[1]);
  });
}
function cleanPart(p) {
  if (!p || typeof p !== 'object' || !PART_TYPES.has(p.type)) return null;
  const o = { type: p.type, life: num(p.life, 0.01, 5, 0.3), size: num(p.size, 0, 400, 4) };
  for (const k of ['x', 'y', 'x2', 'y2']) if (p[k] !== undefined || k === 'x' || k === 'y') o[k] = num(p[k], -XY, XY);   // every particle has a place
  for (const k of ['vx', 'vy', 'g', 'drag', 'rot', 'vr', 'bounce', 'seed', 'dir']) if (p[k] !== undefined) o[k] = num(p[k], -1e4, 1e4);
  for (const k of ['vx', 'vy', 'g']) if (o[k] === undefined) o[k] = 0;
  if (o.type === 'zap') { if (o.x2 === undefined) o.x2 = o.x; if (o.y2 === undefined) o.y2 = o.y; }
  const col = colOf(p.col); if (col) o.col = col;
  if (p.floor) o.floor = true;
  return o;
}
