'use strict';
// Main game: input, bullets, coins, days and nights at the fort, the shop, the HUD and the game loop.
// The fort itself (walls, towers, traps, the build menu) is in js/fort.js.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W * RES; canvas.height = H * RES;
const $ = id => document.getElementById(id);
const IS_TOUCH = matchMedia('(pointer: coarse)').matches;
const MEDKIT = { price: 25, heal: 50 };
// v0.15 VIEW (the owner: "show even more"): how far the camera is zoomed out (setZoom in js/util.js). Phones start CLOSE
// (everything stays big enough to tap), computers WIDE. V cycles it during a game, the title screen has buttons.
const VIEWS = [{ name: 'CLOSE', zoom: 1 }, { name: 'WIDE', zoom: 0.8 }, { name: 'HUGE', zoom: 0.66 }];
const viewIndex = () => clamp(Number.isInteger(save.view) ? save.view : IS_TOUCH ? 0 : 1, 0, VIEWS.length - 1);
function applyView() { setZoom(VIEWS[viewIndex()].zoom); if (G.level) G.camX = clamp(G.camX, 0, Math.max(0, G.level.worldW - VW)); }
applyView();

// Clean up the save in case it mentions guns or levels that don't exist (any more).
// v0.14: the guns that left the shop (js/weapons.js) are traded in for what they cost (TRADE_IN = how many coins came back).
const OLD_GUNS = Object.assign(Object.create(null), { shotgun: 35, smg: 50, sword: 80, magnum: 90, deagle: 180, bolt: 200, hammer: 250, flame: 300, crossbow: 350, saber: 500, aa12: 550, plasma: 600, incin: 850 });
let TRADE_IN = 0;
for (const prof of save.players) {
  const back = prof.owned.reduce((n, id) => n + (WMAP[id] ? 0 : OLD_GUNS[id] || 0), 0);
  if (back) { prof.coins = clamp((+prof.coins || 0) + back, 0, 999999); TRADE_IN += back; }
  prof.owned = [...new Set(prof.owned.filter(id => WMAP[id]))];
  if (!prof.owned.includes('pistol')) prof.owned.unshift('pistol');   // the starter (the Scout Carbine in v0.14-0.15, the SMG since v0.16; id 'pistol')
  if (!prof.owned.includes(prof.equipped)) prof.equipped = WEAPONS.filter(w => prof.owned.includes(w.id)).pop().id;   // (its gun left the shop: the best one you still have)
  prof.armors = [...new Set((prof.armors || []).filter(id => ARMOR_MAP[id]))];
  if (!prof.armors.includes(prof.armor)) prof.armor = '';
  prof.boost = clamp(prof.boost || 0, 0, HEALTH_BOOSTS.length);
  prof.nades = cleanNades(prof.nades);
  if (!NADE_MAP[prof.nade]) prof.nade = 'frag';
}
if (TRADE_IN) writeSave();   // (the coins are in the save now, and the old guns are gone from it)
// The fort after every fort you've held is open (v0.5: holding the City used to open everything there was, before the Military Base came).
const openAfterBeaten = () => { for (const i of save.beaten) if (Number.isInteger(i)) save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, i + 2)); };
save.unlocked = clamp(save.unlocked, 1, LEVELS.length); openAfterBeaten();
makeIcons(); makeGearIcons(); makeNadeIcons(); makeFortIcons();
// On a public website there is no share server, so the WI-FI button would only fail: take it away.
if (Net.onPublicWebsite()) document.querySelector('#modeRow [data-n="net"]')?.remove();
const ownedList = prof => WEAPONS.filter(w => prof.owned.includes(w.id)).map(w => w.id);

const PLAYING = ['playing', 'cleared', 'dying', 'day'];   // the world keeps going (day = build time at the fort)
const slotOfKey = k => (k === '0' ? 9 : +k - 1);   // keys 1-9 pick the first nine weapons, 0 picks the tenth
const zombiesLeft = () => (Net.isGuest ? G.netLeft || 0 : G.queue.length + laterWaves() + aliveZombies() + G.diggers.length + (G.bossPending ? 1 : 0) + stillInside());
// Zombies still to come out of a vehicle (v0.14) or climb out of the sand for the Mummy King, so the counter on the HUD is right.
const stillInside = () => G.zombies.reduce((n, z) => n + (z.dead ? 0 : Math.max(0, (z.T.carry || 0) - (z.carried || 0)) + Math.max(0, (z.T.raise || 0) - (z.raised || 0))), 0);
const tagHtml = p => (G.players.length > 1 || Net.active ? `<span class="ptag p${(p.id % 4) + 1}">${p.look.tag}</span>` : '');
function clearWorld() {
  for (const arr of [G.zombies, G.bullets, G.coins, G.particles, G.texts, G.beams, G.nades, G.pools, G.barrels, G.shots, G.diggers, G.boulders]) arr.length = 0;
  G.aval = null; G.snow = 0;   // (Mountain Peak, js/fort.js)
  G.erupt = null; G.eruptCd = null;   // (the Volcano, js/fort.js)
  G.flood = null;   // (the Dam, js/fort.js)
  G.oil = null; G.krak = null;   // (the Oil Rig, js/fort.js)
  G.mech = null; G.mechSaid = false;   // (Washington DC's Guardian Mech, js/mech.js)
  G.train = null;   // (New York's subway, js/subway.js)
  G.signs = null;   // (Las Vegas's neon signs, js/neon.js)
  G.silo = null; G.ventX = null;   // (the Mountain Bunker's missile silo and vents, js/silo.js)
  G.crystals = null; G.glows = []; G.caveFlash = []; G.lightsOut = 0;   // (Crystal Caverns, js/caverns.js)
  G.pens = null;   // (Uncle Bo's Roadside Zoo, js/pens.js)
  G.hurri = null;   // (the Florida Swamp's hurricane, js/storm.js)
  G.bridge = null;   // (Appalachian Hollow's rope bridge, js/bridge.js)
  G.ranch = null;   // (Texas: the prairie, twisters, lassos, js/ranch.js)
  G.boss = null; G.banner = null; G.shake = 0; G.hurtFlash = 0; G.hitStop = 0; G.hitStopCd = 0; G.buildFocus = null; G.hoverPad = -1;
  G.waves = []; G.subWave = 0; G.subWaves = 1; G.waveBreak = 0;   // the waves of tonight (startWave)
  G.air = null; G.airCd = null;   // (js/air.js)
  G.talk = null;   // (js/story.js)
}

// ---- Input ----------------------------------------------------------------
// The right Shift key gets its own name, so player 2 can throw grenades with it.
const keyName = e => (e.code === 'ShiftRight' ? 'rshift' : e.key.toLowerCase());
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) { if (e.target.tagName === 'INPUT' && e.key === 'Enter') joinGame(); return; }   // typing a join code or a save code
  const k = keyName(e);
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', '/', "'"].includes(k)) e.preventDefault();   // ' and / open Quick Find in Firefox
  const first = !keys[k];
  keys[k] = true;
  if (first && !e.repeat) onKey(k);
});
addEventListener('keyup', e => { keys[keyName(e)] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.down = false; });
// Wi-Fi games keep going in the background (other people are playing!).
document.addEventListener('visibilitychange', () => { if (document.hidden && !Net.active) pauseGame(); });

function onKey(k) {
  Sound.init();
  if (G.state === 'map') { skipJourney(); return; }   // (js/story.js)
  if (G.state === 'credits') { skipCredits(); return; }
  if (G.talk && k === 't') { talkNext(); return; }   // (T, or a click or tap on the radio box)
  if (k === 'm') { Sound.setMuted(!save.muted); toast(save.muted ? 'Sound off' : 'Sound on'); return; }
  if (k === 'v' && !document.querySelector('.overlay.show')) { save.view = (viewIndex() + 1) % VIEWS.length; writeSave(); applyView(); toast(`VIEW: ${VIEWS[save.view].name}`); return; }
  if (buildPad >= 0 && $('build').classList.contains('show') && buildKey(k)) return;   // the build menu (js/fort.js)
  if (G.state === 'playing' && k === 'b' && !document.querySelector('.overlay.show')) { const i = nearestRepair(); if (i >= 0) openBuild(i); else toast('No walls need repairing right now'); return; }   // night: B = repair a wall (v0.23, js/fort.js)
  if (G.state === 'day' && !document.querySelector('.overlay.show')) {   // build time: B = build menu, N = start the night
    if (k === 'b') { openBuild(nearestPad()); return; }
    if (k === 'n' && !Net.isGuest) { startNight(); return; }
  }
  if (Net.isGuest) {   // a Wi-Fi guest sends key presses to the host
    if (!PLAYING.includes(G.state)) return;
    const c = CONTROLS.solo;
    if (k === 'p' || k === 'escape') { pauseGame(); return; }
    if (c.jump.includes(k)) NetGame.press('jump');
    if (c.fire.includes(k)) NetGame.guestAim = 'keys';
    if (c.prev.includes(k)) NetGame.press('prev');
    if (c.next.includes(k)) NetGame.press('next');
    if (c.nade.includes(k)) NetGame.press('nade');
    if (c.ntype.includes(k)) NetGame.press('ntype');
    if (c.lasso && c.lasso.includes(k)) NetGame.press('lasso');   // Texas (v0.38)
    if (/^[0-9]$/.test(k)) NetGame.press('s' + slotOfKey(k));
    return;
  }
  if (G.state === 'playing' || G.state === 'cleared' || G.state === 'day') {
    if (k === 'p' || k === 'escape') { pauseGame(); return; }
    for (const p of G.players) {
      const c = p.ctrl;
      if (c.jump.includes(k)) p.jumpBuf = 0.13;
      if (c.fire.includes(k)) p.aimMode = 'keys';
      if (c.prev.includes(k)) cycleWeapon(p, -1);
      if (c.next.includes(k)) cycleWeapon(p, 1);
      if (c.nade.includes(k)) throwNade(p);
      if (c.ntype.includes(k)) cycleNade(p);
      if (c.lasso && c.lasso.includes(k)) ranchLasso(p);   // Texas: your lasso (v0.38, js/ranch.js)
      if (c.slots && /^[0-9]$/.test(k)) selectSlot(p, slotOfKey(k));
    }
  } else if (G.state === 'paused' && (k === 'p' || k === 'escape')) resumeGame();
}

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  mouse.sx = (e.clientX - r.left) / r.width * W; mouse.sy = (e.clientY - r.top) / r.height * H;
}
const mousePlayer = () => G.players.find(p => p.ctrl.mouse && !p.remote);
canvas.addEventListener('pointerdown', e => {
  Sound.init();
  if (G.state === 'map') { skipJourney(); return; }   // (js/story.js)
  if (G.state === 'credits') { skipCredits(); return; }
  if (G.talk) { toGame(e); const b = talkBox(); if (mouse.sx > b.x && mouse.sx < b.x + b.w && mouse.sy > b.y && mouse.sy < b.y + b.h) { talkNext(); return; } }   // a tap on the radio box: next line
  if ((G.state === 'day' || G.state === 'playing') && G.fort) {   // tap or click a glowing sign to build there (at night: a REPAIR sign; js/fort.js)
    toGame(e);
    const i = signAt(mouseWX(), mouseWY());
    if (i >= 0) { if (G.state === 'playing') quickRepair(i); else openBuild(i); return; }   // (at night: repair it right away, v0.23)
  }
  if (e.pointerType === 'touch') return;   // phones and tablets use the on-screen buttons (auto-aim)
  toGame(e);
  if (e.button === 2) {   // right-click throws a grenade at the mouse
    if (!PLAYING.includes(G.state)) return;
    if (Net.isGuest) { NetGame.guestAim = 'mouse'; NetGame.press('nade'); return; }
    const p = mousePlayer(); if (p) { p.aimMode = 'mouse'; throwNade(p); }
    return;
  }
  mouse.down = true; mouse.id = e.pointerId;
  if (Net.isGuest) { NetGame.guestAim = 'mouse'; return; }
  const p = mousePlayer(); if (p) p.aimMode = 'mouse';
});
// Only a click switches to mouse aiming, so bumping the mouse never spins a keyboard player around.
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  toGame(e);
  if ((G.state === 'day' || G.state === 'playing') && e.target === canvas) { G.hoverPad = signAt(mouseWX(), mouseWY()); canvas.style.cursor = G.hoverPad >= 0 ? 'pointer' : ''; }
});
// iPhone/iPad: sound may only start on a finished tap, and pinch or double-tap must not zoom the game.
addEventListener('touchend', () => Sound.init(), { passive: true });
addEventListener('click', () => Sound.init());
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
addEventListener('pointerup', e => { if (e.pointerId === mouse.id) mouse.down = false; });
addEventListener('pointercancel', e => { if (e.pointerId === mouse.id) mouse.down = false; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
let wheelT = 0;
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const p = mousePlayer(), now = performance.now(), d = e.deltaY > 0 ? 1 : -1;
  if (!PLAYING.includes(G.state) || now - wheelT < 160) return;
  wheelT = now;
  if (Net.isGuest) NetGame.press(d > 0 ? 'next' : 'prev'); else if (p) cycleWeapon(p, d);
}, { passive: false });

// On-screen buttons for tablets (they control player 1, or you in a Wi-Fi game).
document.querySelectorAll('#touch [data-k]').forEach(b => {
  const k = b.dataset.k;
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); Sound.init(); b.classList.add('on');
    const p = Net.isGuest ? null : G.players[0];
    if (k === 'swap') { if (Net.isGuest) NetGame.press('next'); else if (p) cycleWeapon(p, 1); return; }
    if (k === 'nade') { if (Net.isGuest) { NetGame.guestAim = 'keys'; NetGame.press('nade'); } else if (p) { p.aimMode = 'keys'; throwNade(p); } return; }
    if (k === 'ntype') { if (Net.isGuest) NetGame.press('ntype'); else if (p) cycleNade(p); return; }
    if (k === 'lasso') { if (Net.isGuest) { NetGame.guestAim = 'keys'; NetGame.press('lasso'); } else if (p) { p.aimMode = 'keys'; ranchLasso(p); } return; }
    if (k === 'pause') { pauseGame(); return; }
    touch[k] = true;
    if (k === 'jump') { if (Net.isGuest) NetGame.press('jump'); else if (p) p.jumpBuf = 0.13; }
    if (k === 'fire') { if (Net.isGuest) NetGame.guestAim = 'keys'; else if (p) p.aimMode = 'keys'; }
  });
  const off = () => { b.classList.remove('on'); if (k in touch) touch[k] = false; };
  b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
});

function selectSlot(p, i) { const id = ownedList(p.prof)[i]; if (id && id !== p.weapon) equipPlayer(p, id); }
function cycleWeapon(p, d) {
  const list = ownedList(p.prof); if (list.length < 2) return;
  equipPlayer(p, list[(list.indexOf(p.weapon) + d + list.length) % list.length]);
}
function equipPlayer(p, id) {
  p.weapon = id; p.prof.equipped = id; p.cd = Math.min(p.cd, 0.15);
  Sound.play('swap', p.x);   // the gun bar / player panel already shows the new gun's name
}

// ---- Bullets, rockets, lasers ---------------------------------------------
function updateBullets(dt) {
  const bs = G.bullets;
  for (let i = bs.length - 1; i >= 0; i--) {
    const b = bs[i]; let dead = false;
    G.hitKind = b.kind; G.hitSteep = b.vy > Math.abs(b.vx) * 1.2;   // what a zombie is hit by, and a steep shot down from up high (the armor rules, v0.43, js/armor.js)
    b.life -= dt;
    if (b.kind === 'flame') { const w = b.wp || TURRETS.flame, k = Math.exp(-(w.drag || 2.2) * dt); b.vx *= k; b.vy = b.vy * k - (w.rise ?? 90) * dt; }   // fire slows down and floats up (the Flame Turret's long jet: drag 1, rise 30, v0.39)
    if (b.kind === 'bolt') b.vy += 650 * dt;   // crossbow bolts arc down
    else if (b.kind === 'harpoon') b.vy += b.wp.lob * dt;   // a heavy harpoon drops a little
    else if (b.kind === 'saw') { if (!b.roll) b.vy += b.wp.lob * dt; b.spin = (b.spin || 0) + dt * (b.roll ? 40 : 24) * (Math.sign(b.vx) || 1); }   // a saw blade arcs down, then rolls
    else if (b.kind === 'gl') { b.vy += b.wp.lob * dt; b.spin = (b.spin || 0) + dt * 14; }   // launcher grenades are lobbed
    else if (b.kind === 'ball') { b.vy += b.wp.lob * dt; b.trail = (b.trail || 0) - dt; if (b.trail <= 0) { b.trail = 0.03; smoke(b.x, b.y, 1, 5, '#8a8494'); } }   // cannonballs (js/fort.js)
    else if (b.kind === 'mortar') { const up = b.vy < 0; b.vy += b.wp.lob * dt; if (up && b.vy >= 0 && Math.random() < 0.5) Sound.play('whistle', b.x); }   // a mortar shell: up high, then whistling down (v0.16)
    else if (b.kind === 'drone') steerDrone(b, dt);   // the Drone Swarm's drones hunt (v0.16)
    else if (b.kind === 'lava') { b.vy += b.wp.lob * dt; if (Math.random() < dt * 30) addPart({ type: 'fire', x: b.x, y: b.y, vx: rand(-30, 30), vy: rand(-30, 30), g: 0, life: 0.3, size: rand(4, 7) }); }   // a lava bomb from the Volcano (js/fort.js)
    const boom = (b.kind === 'rocket' || b.kind === 'bolt' || b.kind === 'gl' || b.kind === 'ball' || b.kind === 'mortar' || b.kind === 'drone' || b.kind === 'lava') && !(b.wp && b.wp.skewer), hrock = b.kind === 'hrocket';   // hrocket = the quad's rockets; skewer = the Heavy Crossbow's bolts go through instead (js/fort.js)
    if (b.kind === 'rocket' || hrock) {
      const sp = Math.hypot(b.vx, b.vy), ns = Math.min(1300, sp + 900 * dt);
      b.vx *= ns / sp; b.vy *= ns / sp;
      b.trail = (b.trail || 0) - dt;
      if (b.trail <= 0 && b.dist > b.hide) { b.trail = 0.015; const a = Math.atan2(b.vy, b.vx); addPart({ type: 'fire', x: b.x - Math.cos(a) * 10, y: b.y - Math.sin(a) * 10, vx: rand(-30, 30), vy: rand(-30, 30), g: 0, life: 0.22, size: 5 }); smoke(b.x - Math.cos(a) * 14, b.y - Math.sin(a) * 14, 1, 5, '#6a6474'); }
    }
    const stepLen = Math.hypot(b.vx, b.vy) * dt, steps = Math.max(1, Math.ceil(stepLen / 10));
    for (let s = 0; s < steps && !dead; s++) {
      b.x += b.vx * dt / steps; b.y += b.vy * dt / steps; b.dist += stepLen / steps;
      if (G.signs) neonChip(b);   // Las Vegas: bullets flying past a neon sign's pole chip it (js/neon.js)
      if (G.crystals && !Net.isGuest && crystalHit(b)) { dead = true; break; }
      if (G.pens && !Net.isGuest && penHit(b)) { dead = true; break; }   // the Roadside Zoo: a shot at a pen's padlock lets the animal out (js/pens.js)   // Crystal Caverns: a shot at a ready crystal makes it blaze (js/caverns.js)
      for (const z of G.zombies) {
        if (z.dead || b.hit.has(z) || (isFlame(b.kind) && !burnK(z)) || playingDead(z)) continue;   // (flames go right through fireproof zombies, v0.17; bullets fly over a Zombie Possum playing dead, v0.35)
        if (b.x > z.x - z.w / 2 && b.x < z.x + z.w / 2 && b.y > z.y - z.h && b.y < z.y) {
          if (boom) { boomAt(b, b.x, b.y); dead = true; break; }
          b.hit.add(z);
          const dir = Math.sign(b.vx) || 1;
          let blocked = false;   // a Riot Zombie's shield stops it (js/specials.js)
          if (isFlame(b.kind)) {   // fire doesn't flash, it sets them burning
            blocked = hurtZombie(z, b.dmg * burnK(z), dir * b.knock, 0, false, false);   // mummies burn like paper, Magma Zombies not at all (burnK)
            if (!blocked && Math.random() < 0.35) addPart({ type: 'fire', x: z.x + rand(-z.w / 2, z.w / 2), y: z.y - rand(0, z.h), vx: rand(-20, 20), vy: rand(-120, -50), g: 0, life: rand(0.25, 0.5), size: rand(4, 8) });
          } else if (b.kind === 'ice') {   // Cryo Cannon: a few hits and it's frozen solid
            blocked = hurtZombie(z, b.dmg * (z.T.cold || 1), dir * b.knock, 0, true);   // (fire zombies: ice hurts them double, v0.17)
            if (!blocked && !z.dead) chillZombie(z, b.wp);
            sparks(b.x, b.y, 3, Math.atan2(b.vy, b.vx) + Math.PI, 0.9, '#dff8ff', 220);
          } else if (b.kind === 'harpoon' || b.kind === 'saw') {   // skewered, or sliced (the saw's blade throws goo)
            blocked = hurtZombie(z, b.dmg, dir * b.knock, b.kind === 'saw' ? -60 : 0, true);
            if (!blocked) { goo(b.x, b.y, b.kind === 'saw' ? 7 : 5, dir, 1, gooPal(z)); if (b.kind === 'harpoon' && !z.dead) pinZombie(z, b.wp.pin, dir); }
            if (b.kind === 'saw') { sparks(b.x, b.y, 4, -Math.PI / 2, 1.2, '#fff2c0', 260); if (Math.random() < 0.3) Sound.play('clink', b.x); }
          } else {
            blocked = hurtZombie(z, b.dmg, dir * b.knock, -40, true);
            if (!blocked) goo(b.x, b.y, b.kind === 'slug' || b.kind === 'bolt' ? 6 : 3, dir, 1, gooPal(z));
            if (hrock) sparks(b.x, b.y, 8, Math.atan2(b.vy, b.vx), 0.6, '#ffcf6a', 380);
          }
          if (blocked || --b.pierce <= 0) { if (hrock) explode(b.x, b.y, b.wp); dead = true; break; }   // a quad rocket blows up in the last one
        }
      }
      const bb = !dead && G.barrels.length ? barrelAt(b.x, b.y) : null;   // js/barrels.js
      if (bb && !b.hit.has(bb)) {
        if (boom) { boomAt(b, b.x, b.y); dead = true; }
        else {
          b.hit.add(bb);
          hitBarrel(bb, isFlame(b.kind) ? b.dmg * 2 : b.dmg, Math.sign(b.vx) || 1);   // fire heats it up fast
          if (!isFlame(b.kind) && --b.pierce <= 0) { if (hrock) explode(b.x, b.y, b.wp); dead = true; }
        }
      }
      const gy = groundAt(b.x);   // (lower down a mountain slope, v0.16)
      if (!dead && G.level.sea && b.x > G.level.sea && b.y >= gy - 4 && (b.kind === 'saw' || isFlame(b.kind))) { if (isFlame(b.kind)) igniteOil(b.x, gy); smoke(b.x, gy - 6, 2, 6, '#e8f0f8'); dead = true; }   // the Oil Rig's sea: a saw blade sinks, fire lights the oil (v0.19)
      else if (!dead && b.kind === 'saw' && b.roll && G.level.moat && b.x > G.level.moat[0] && b.x < G.level.moat[1]) { smoke(b.x, gy - 6, 4, 8, '#5a4a4a'); sparks(b.x, gy - 4, 8, -Math.PI / 2, 1, '#ffb02e', 220); dead = true; }   // a saw blade rolling into lava melts (v0.17)
      else if (!dead && b.kind === 'saw' && b.y >= gy - SAW_R) {   // the blade hits the ground and rolls on along it (down a slope too)
        if (!b.roll) { b.roll = true; b.vx = (Math.sign(b.vx) || 1) * b.wp.roll; b.vy = 0; dust(b.x, gy, 4); Sound.play('clink', b.x); }
        b.y = gy - SAW_R;
        if (Math.random() < 0.5) addPart({ type: 'spark', x: b.x - Math.sign(b.vx) * 6, y: gy - 2, vx: -Math.sign(b.vx) * rand(80, 220), vy: rand(-180, -60), g: 900, life: 0.3, size: 2, col: '#ffd27a' });
      } else if (!dead && b.y >= gy) {
        if (b.kind === 'gl' && !b.bounced) {   // a launcher grenade bounces once, then blows up
          b.bounced = true; b.y = gy - 2; b.vy = -Math.abs(b.vy) * 0.42; b.vx *= 0.65; Sound.play('clink', b.x);
        } else {
          if (boom || hrock) boomAt(b, b.x, gy - 4);
          else if (b.kind === 'ice') smoke(b.x, gy - 4, 1, 5, '#e8f8ff');
          else if (!isFlame(b.kind)) { sparks(b.x, gy - 1, 3, -Math.PI / 2, 1.2, '#ffd27a', 200); if (b.kind === 'harpoon') dust(b.x, gy, 5); }
          else if (G.ranch && G.level.prairie && b.x >= G.level.prairie[0]) prairieIgnite(b.x - 8, b.x + 8);   // Texas: fire on the dry grass lights it (v0.39: the Flame Turret reaches it now)
          dead = true;
        }
      }
    }
    if (!dead && b.life <= 0) { if (boom || hrock) boomAt(b, b.x, b.y); dead = true; }
    if (!dead && (b.x < -60 || b.x > G.level.worldW + 60 || b.y < (b.kind === 'mortar' || b.kind === 'lava' ? -1200 : -200))) dead = true;   // (a mortar shell goes way up high)
    if (dead) bs.splice(i, 1);
  }
  G.hitKind = null; G.hitSteep = false;
}
// Hurts every zombie near (x, y): full damage in the middle, half at the edge. onHit(z) runs for each one still standing.
// A blast goes round a Riot Zombie's shield (G.noShield), and zombies that pop out of one it kills don't get hit by it too.
function blastZombies(x, y, radius, dmg, knock, onHit, only) {   // only = which zombies it can hurt (all if not given)
  const was = G.noShield, wasB = G.blasting; G.noShield = true; G.blasting = true;   // (blasting: Marble Statues crack, js/mech.js)
  for (const z of G.zombies.slice()) {
    if (z.dead || (only && !only(z))) continue;
    const cx = clamp(x, z.x - z.w / 2, z.x + z.w / 2), cy = clamp(y, z.y - z.h, z.y), d = Math.hypot(cx - x, cy - y);
    if (d >= radius) continue;
    const f = 1 - (d / radius) * 0.5;
    hurtZombie(z, dmg * f, (Math.sign(z.x - x) || 1) * knock * f, -320 * f, true);
    if (onHit && !z.dead) onHit(z);
  }
  G.noShield = was; G.blasting = wasB;
  blastDiggers(x, y, radius);
}
// v0.10 (the owner: "when they get hit with like a grenade or a rocket or a cannonball... they should definitely blow up
// right there and be dead"): an explosion on a digger's moving dirt mound blows it out of the ground, dead. (Bullets
// still can't reach them underground.) Diggers are in G.diggers while they dig (js/fort.js).
function blastDiggers(x, y, radius) {
  if (!G.diggers.length || y < GROUND - radius) return;
  for (let i = G.diggers.length - 1; i >= 0; i--) {
    const z = G.diggers[i];
    if (z.T.vent || Math.abs(z.x - x) > radius * 0.9 + 10) continue;   // (a Vent Crawler is safe in the bunker's steel air ducts, v0.31)
    G.diggers.splice(i, 1);
    Object.assign(z, { y: GROUND, prevY: GROUND, onGround: false, kbx: 0, digTo: undefined, popped: true });
    G.zombies.push(z);
    dust(z.x, GROUND, 18); smoke(z.x, GROUND - 8, 5, 10, '#7a6048');
    killZombie(z, Math.sign(z.x - x) || 1);
    z.vy = -520;   // thrown up out of the hole
    addText(z.x, GROUND - 80, 'BLOWN UP!', '#ffb02e', 14);
  }
}
// A blast shakes the world too (explode, hand grenades in js/grenades.js, exploding barrels in js/barrels.js): Mountain Peak's
// snow on the slope (snowLoad), the Oil Rig's oil slick (igniteOil), Las Vegas's neon sign poles (neonBlast). (v0.22: hand
// grenades and barrels used to skip these, so a grenade never lit the oil or loaded the snow, as the README says it does.)
function worldBlast(x, y, dmg) { snowLoad(x, dmg); igniteOil(x, y); neonBlast(x, y, dmg); caveBlast(x, y); penBlast(x, y); if (G.ranch) prairieBlast(x, y, dmg); }   // (and a cave lights up, v0.32)
function explode(x, y, wp) {
  blastZombies(x, y, wp.radius, wp.blast || wp.dmg, wp.knock);
  worldBlast(x, y, wp.blast || wp.dmg || 0);
  blastBarrels(x, y, wp.radius);
  const s = wp.radius / 130;   // crossbow bolts make a smaller boom than rockets
  flashAt(x, y, 150 * s); fireBurst(x, y, Math.round(34 * s), 1.2 * s); smoke(x, y, Math.round(14 * s), 18 * s, '#3e3846'); ring(x, y, wp.radius, '#ffd27a', 0.4);
  sparks(x, y, 16, -Math.PI / 2, Math.PI, '#ffcf6a', 520 * s);
  G.shake = Math.max(G.shake, 14 * s);
  Sound.play(wp.blast ? 'bigboom' : 'boom', x);
}
function rayBox(ox, oy, dx, dy, x0, y0, x1, y1) {
  let tmin = 0, tmax = Infinity;
  for (const [o, d, lo, hi] of [[ox, dx, x0, x1], [oy, dy, y0, y1]]) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return null; continue; }
    let t1 = (lo - o) / d, t2 = (hi - o) / d; if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1); tmax = Math.min(tmax, t2);
    if (tmax < tmin) return null;
  }
  return tmin;
}
// ---- The v0.14 guns (js/weapons.js) -------------------------------------------------------------------------
const SAW_R = 13;   // a Ripsaw blade's size (it rolls along the ground at GROUND - SAW_R)
// v0.16 Drone Swarm: a drone flies out for DRONE.wait seconds, then turns towards the nearest zombie (it looks again every
// DRONE.look seconds) and dives into it: BOOM (the bullet code's explode). It never hunts more than DRONE.reach away.
const DRONE = { wait: 0.25, look: 0.2, turn: 5, speed: 560, reach: 1400 };
function steerDrone(b, dt) {
  b.age = (b.age || 0) + dt;
  b.vy += Math.sin(G.t * 9 + b.x * 0.05) * 30 * dt;   // a little wobble
  if (b.age < DRONE.wait) return;
  if ((b.look = (b.look || 0) - dt) <= 0 || !b.tgt || b.tgt.dead) {
    b.look = DRONE.look; b.tgt = null; let bd = DRONE.reach;
    for (const z of G.zombies) { if (z.dead) continue; const d = Math.hypot(z.x - b.x, z.y - z.h * 0.5 - b.y); if (d < bd) { bd = d; b.tgt = z; } }
  }
  const sp = Math.min(DRONE.speed, Math.hypot(b.vx, b.vy) + 400 * dt);
  let a = Math.atan2(b.vy, b.vx);
  if (b.tgt) { const want = Math.atan2(b.tgt.y - b.tgt.h * 0.5 - b.y, b.tgt.x - b.x); a = angLerp(a, want, Math.min(1, DRONE.turn * dt)); }
  b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
}
// v0.17: how much fire hurts a zombie (mummies extra, fireproof ones not at all: Magma Zombies, the Lava Golem, the dragon).
const burnK = z => (z.T.fireproof ? 0 : z.T.burn || 1);
// What a bullet that blows up does: a Volcano lava bomb (lavaLand in js/fort.js), or a normal explosion.
function boomAt(b, x, y) { if (b.kind === 'lava') lavaLand(x, y); else explode(x, y, b.wp); }
// How far a straight beam (laser, lightning) goes before it hits the ground: the flat ground, or a mountain slope (v0.16).
function rayGround(sx, sy, dx, dy, end) {
  if (!roughGround()) return dy > 0 ? Math.min(end, (GROUND - sy) / dy) : end;
  for (let t = 0; t <= end; t += 12) if (sy + dy * t >= groundAt(sx + dx * t)) return t;
  return end;
}
// v0.29: can a straight shot from (sx, sy) reach zombie z, or is the mountain in the way? On Mountain Peak, auto-aim, the
// tower guns and the soldiers pick a zombie they can really hit, not one hidden below the edge (they used to shoot the snow).
function clearShot(sx, sy, z) {
  if (!roughGround()) return true;
  const dx = z.x - sx, dy = (z.y - z.h * 0.5) - sy, d = Math.hypot(dx, dy);
  return d < 24 || rayGround(sx, sy, dx / d, dy / d, d) >= d - 12;
}
// Tesla Gun: the lightning hits the first zombie in line, then jumps on through the crowd (zapChain in js/barrels.js),
// right round riot shields. Missed? It crackles out at the end of its reach.
function fireTesla(p, sx, sy, mx, my, a, wp) {
  const dx = Math.cos(a), dy = Math.sin(a);
  let end = wp.range, best = null;
  end = rayGround(sx, sy, dx, dy, end);
  for (const z of G.zombies) {
    if (z.dead || playingDead(z)) continue;
    const t = rayBox(sx, sy, dx, dy, z.x - z.w / 2 - 10, z.y - z.h - 10, z.x + z.w / 2 + 10, z.y + 10);
    if (t !== null && t <= end) { end = t; best = z; }
  }
  if (G.crystals && !Net.isGuest) crystalRay(sx, sy, dx, dy, end);   // Crystal Caverns: lightning at a ready crystal makes it blaze (v0.32)
  if (G.pens && !Net.isGuest) penRay(sx, sy, dx, dy, end);   // the Roadside Zoo: lightning at a padlock (v0.33)
  const ex = best ? best.x : sx + dx * end, ey = best ? best.y - best.h * 0.5 : sy + dy * end;
  zapArc(mx, my, ex, ey); zapArc(mx, my, ex, ey);
  if (best) { G.noShield = true; zapChain(ex, ey, { radius: 24, dmg: wp.dmg, knock: wp.knock, arcs: wp.arcs }, 0); G.noShield = false; }
  sparks(ex, ey, 8, a + Math.PI, 1.2, '#bfe8ff', 300);
}
// Cryo Cannon: every hit chills it (chill, going off again after a while), full = frozen solid (big ones only half as long).
function chillZombie(z, wp) {
  if (z.frozen > 0 || (z.T.vehicle && z.T.fly)) return;
  z.chill = Math.max(0, (z.chill || 0) - (G.t - (z.chillAt || 0)) * 0.4) + wp.chill; z.chillAt = G.t;
  if (z.chill >= 1) { z.chill = 0; freezeZombie(z, wp.freeze * (z.T.big ? 0.5 : 1)); Sound.play('freeze', z.x); }
}
// Harpoon Gun: stuck to the ground for t seconds (bosses and big ones not so long; flyers and vehicles just get hurt).
// pinDir = which way the harpoon points (drawPins).
function pinZombie(z, t, dir) {
  if (z.T.fly || z.T.vehicle) return;
  z.pinned = Math.max(z.pinned || 0, t * (z.T.boss ? 0.3 : z.T.big ? 0.5 : 1)); z.pinDir = dir;
  z.chargeT = z.windT = 0; z.kbx *= 0.2;
}
// The harpoons sticking out of pinned zombies (Wi-Fi guests get pinDir from the host).
function drawPins(c) {
  for (const z of G.zombies) if (!z.dead && z.pinned > 0) drawStuckHarpoon(c, z.x, z.y - z.h * 0.55, z.pinDir < 0 ? Math.PI - 0.12 : 0.12, z.w + 30);
}
const RAIL_BEAM = 0.4;   // how long the Railgun's streak stays (v0.16)
function fireLaser(p, sx, sy, mx, my, a, wp) {
  const dx = Math.cos(a), dy = Math.sin(a);
  let end = wp.range;
  end = rayGround(sx, sy, dx, dy, end);
  if (G.crystals && !Net.isGuest) crystalRay(sx, sy, dx, dy, end);   // Crystal Caverns: a laser or railgun beam through a ready crystal (v0.32)
  if (G.pens && !Net.isGuest) penRay(sx, sy, dx, dy, end);   // the Roadside Zoo: a beam through a padlock (v0.33)
  G.noShield = true;   // lasers burn right through a riot shield
  const hk = G.hitKind; G.hitKind = 'beam';   // (the armor rules: beams go through, v0.43)
  const bw = wp.beam || 0;   // a thick beam also catches zombies just off the line
  for (const z of G.zombies.slice()) {
    if (z.dead || playingDead(z)) continue;   // (the beam goes over a Zombie Possum playing dead, v0.35)
    const t = rayBox(sx, sy, dx, dy, z.x - z.w / 2 - bw, z.y - z.h - bw, z.x + z.w / 2 + bw, z.y + bw);
    if (t !== null && t <= end) {
      hurtZombie(z, wp.dmg, (Math.sign(dx) || 1) * wp.knock, -60, true);
      goo(sx + dx * t, sy + dy * t, wp.rail ? 7 : 4, Math.sign(dx), 1, gooPal(z));
      sparks(sx + dx * t, sy + dy * t, 3, a + Math.PI, 0.9, wp.rail ? '#bfeaff' : '#ff6a4a', 240);
    }
  }
  G.noShield = false; G.hitKind = hk;
  for (const b of G.barrels) {
    if (b.gone || b.drop > 0) continue;
    const t = b.fly ? rayBox(sx, sy, dx, dy, b.cx - 20, b.cy - 20, b.cx + 20, b.cy + 20) : rayBox(sx, sy, dx, dy, b.x - b.w / 2, b.y - b.h, b.x + b.w / 2, b.y);
    if (t !== null && t <= end) hitBarrel(b, wp.dmg, Math.sign(dx) || 1);
  }
  const ex = sx + dx * end, ey = sy + dy * end, rail = !!wp.rail, life = rail ? RAIL_BEAM : 0.16;   // the Railgun (v0.16): a blue streak that lingers
  G.beams.push({ x1: mx, y1: my, x2: ex, y2: ey, t: life, max: life, rail });
  sparks(ex, ey, rail ? 14 : 8, a + Math.PI, 0.8, rail ? '#9fe8ff' : '#ff7a5a', rail ? 420 : 280);
  if (rail) { flashAt(mx, my, 70); ring(mx, my, 30, '#9fe8ff', 0.3); }
}
function drawBullets(c) {
  for (const b of G.bullets) {
    if (b.dist < b.hide || isFlame(b.kind)) continue;
    const a = Math.atan2(b.vy, b.vx);
    if (b.kind === 'ball') { circle(c, b.x, b.y, 7.5, '#16161c'); circle(c, b.x - 2.5, b.y - 2.5, 2.4, '#6a6a78'); }   // an iron cannonball
    else if (b.kind === 'mortar') { if (typeof drawMortarShell === 'function') drawMortarShell(c, b.x, b.y, a); }   // (js/weapons.js, v0.16)
    else if (b.kind === 'drone') { if (typeof drawDrone === 'function') drawDrone(c, b.x, b.y, a, G.t); }
    else if (b.kind === 'lava') { if (typeof drawLavaBomb === 'function') drawLavaBomb(c, b.x, b.y, a, G.t); else circle(c, b.x, b.y, 8, '#ff7a1a'); }   // (js/fortart.js, v0.17)
    else if (b.kind === 'harpoon') drawHarpoon(c, b.x, b.y, a);
    else if (b.kind === 'saw') drawSawBlade(c, b.x, b.y, b.spin !== undefined ? b.spin : b.x / SAW_R, SAW_R);   // (guests: it turns as it goes)
    else if (b.kind === 'ice') drawIceShard(c, b.x, b.y, a, clamp(b.life / b.max, 0, 1));
    else if (b.kind === 'gl') {   // a fat 40mm grenade, tumbling
      c.save(); c.translate(b.x, b.y); c.rotate(b.spin || G.t * 14); c.scale(1.5, 1.5);
      fillRR(c, -5, -4, 10, 8, 3.5, '#5a6e30'); c.fillStyle = '#c9a227'; c.fillRect(-1, -4, 2, 8);
      c.restore();
      if (Math.floor(G.t * 16) % 2) { c.globalCompositeOperation = 'lighter'; circle(c, b.x, b.y, 5, 'rgba(255,90,60,.7)'); c.globalCompositeOperation = 'source-over'; }   // a blinking light so you can follow it
    } else if (b.kind === 'hrocket') {   // a big high explosive rocket
      c.save(); c.translate(b.x, b.y); c.rotate(a); c.scale(1.4, 1.4);
      fillRR(c, -9, -2.5, 14, 5, 2, '#e8e8e8'); c.fillStyle = '#ffd23f'; c.fillRect(-3, -2.5, 2.5, 5);
      poly(c, [5, -2.5, 10, 0, 5, 2.5], '#d6452f'); poly(c, [-9, -2.5, -12, -5, -6, -2.5], '#666'); poly(c, [-9, 2.5, -12, 5, -6, 2.5], '#666');
      c.restore();
    } else if (b.kind === 'rocket') {
      c.save(); c.translate(b.x, b.y); c.rotate(a);
      fillRR(c, -9, -2.5, 14, 5, 2, '#d8d8d8'); poly(c, [5, -2.5, 10, 0, 5, 2.5], '#d6452f'); poly(c, [-9, -2.5, -12, -5, -6, -2.5], '#888'); poly(c, [-9, 2.5, -12, 5, -6, 2.5], '#888');
      c.restore();
    } else if (b.kind === 'bolt') {   // crossbow bolt with a blinking explosive tip
      c.save(); c.translate(b.x, b.y); c.rotate(a);
      c.fillStyle = '#d8d0b8'; c.fillRect(-16, -1, 18, 2);
      poly(c, [-16, -1, -21, -4, -18, -1], '#e8e2d0'); poly(c, [-16, 1, -21, 4, -18, 1], '#e8e2d0');
      poly(c, [2, -3, 8, 0, 2, 3], Math.sin(G.t * 40) > 0 ? '#ff5a3a' : '#ffd23f');
      c.restore();
    } else {
      const len = b.kind === 'slug' ? 0.03 : b.kind === 'shrap' ? 0.024 : 0.018;
      c.strokeStyle = b.kind === 'slug' ? '#ffffff' : b.kind === 'shrap' ? '#d8d4c0' : '#ffe9a6'; c.lineWidth = b.kind === 'slug' ? 3 : b.kind === 'pellet' || b.kind === 'shrap' ? 2.2 : 2;
      c.beginPath(); c.moveTo(b.x - b.vx * len, b.y - b.vy * len); c.lineTo(b.x, b.y); c.stroke();
    }
  }
  c.globalCompositeOperation = 'lighter';
  for (const b of G.bullets) {
    if (!isFlame(b.kind) || b.dist < b.hide * 0.7) continue;
    const k = b.life / b.max;
    c.globalAlpha = clamp(k * 1.3, 0, 0.9);
    circle(c, b.x, b.y, 4 + (1 - k) * 15, k > 0.7 ? '#fff0a0' : k > 0.4 ? '#ff9a2e' : '#ff4d1f');
  }
  for (const bm of G.beams) {   // the Laser Cannon's giant red beam: a wide red glow, a hot orange-red middle, a white core
    const k = bm.t / bm.max, line = (col, w, a) => { c.globalAlpha = a; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(bm.x1, bm.y1); c.lineTo(bm.x2, bm.y2); c.stroke(); };
    c.lineCap = 'round';
    if (bm.rail) {   // the Railgun's slug: a thin white-hot core in a blue glow, fading slowly
      line('#2a8aff', 22 * k + 4, k * 0.3);
      line('#7fd0ff', 8 * k + 2, k * 0.8);
      line('#ffffff', 2.5 * k + 1, k);
    } else {
      line('#ff1a1a', 34 * k + 8, k * 0.28);
      line('#ff3a2a', 16 * k + 4, k * 0.7);
      line('#ffb08a', 7 * k + 2, k);
      line('#ffffff', 2.5, k);
    }
    c.lineCap = 'butt';
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
}

// ---- Coins and hearts -----------------------------------------------------
function addFloatCoin(x, y, val) { G.coins.push({ kind: 'coin', val, x, y, baseY: y, vx: 0, vy: 0, t: 0, spin: rand(6), float: true }); }
// Coins fly into you like a black hole sucking in stuff: they spiral around faster and faster
// until they get swallowed. Dropped coins come from anywhere; coins lying around the map once you get close.
const MAP_COIN_PULL = 230;
function updatePickups(dt) {
  const cs = G.coins;
  for (let i = cs.length - 1; i >= 0; i--) {
    const c = cs[i]; c.t += dt; c.spin += dt * 6;
    const p = nearestPlayer(c.x, c.y);
    c.pull = false;
    if (p) {
      const dx = p.x - c.x, dy = (p.y - 34) - c.y, d = Math.hypot(dx, dy) || 1;
      const heart = c.kind === 'heart', wants = !heart || p.hp < p.maxHp;
      if (wants && d < 24 && c.t > 0.15) { collect(c, p); cs.splice(i, 1); continue; }
      const range = heart ? 150 : c.float ? MAP_COIN_PULL : 1e9;
      if (wants && d < range && c.t > (c.float ? 0 : 0.35)) {
        c.pull = true; c.float = false;
        if (c.swirl === undefined) c.swirl = Math.random() < 0.5 ? 1 : -1;
        const near = clamp(1 - d / 500, 0, 1);
        const pull = 1400 + near * 4200, spin = 900 * (0.3 + near);
        c.vx += (dx / d * pull - dy / d * c.swirl * spin) * dt;      // in towards you...
        c.vy += (dy / d * pull + dx / d * c.swirl * spin) * dt;      // ...and around you (the spiral)
        const k = Math.exp(-(2.5 + near * 5) * dt); c.vx *= k; c.vy *= k;
        const sp = Math.hypot(c.vx, c.vy); if (sp > 1100) { c.vx *= 1100 / sp; c.vy *= 1100 / sp; }
        c.x += c.vx * dt; c.y += c.vy * dt;
        continue;
      }
    }
    if (c.float) { c.y = c.baseY + Math.sin(G.t * 3 + c.x * 0.05) * 3; continue; }
    c.vy += GRAV * 0.8 * dt; c.x = clamp(c.x + c.vx * dt, 10, G.level.worldW - 10); c.y += c.vy * dt;
    const floor = groundAt(c.x) - (c.kind === 'heart' ? 10 : 7);
    if (c.y > floor) { c.y = floor; c.vy *= -0.42; c.vx *= 0.75; if (Math.abs(c.vy) < 50) c.vy = 0; }
    if (c.t > 18 && !G.collectAll) cs.splice(i, 1);
  }
}
function collect(c, p) {
  if (c.kind === 'heart') {
    p.hp = Math.min(p.maxHp, p.hp + c.val);
    addText(c.x, c.y - 12, `+${c.val}`, '#5ee06a', 15);
    for (let i = 0; i < 5; i++) addPart({ type: 'plus', x: p.x + rand(-14, 14), y: p.y - rand(20, 60), vx: 0, vy: -50, g: 0, life: 0.7, col: '#5ee06a' });
    Sound.play('heal');
    return;
  }
  p.prof.coins += c.val; G.run.coins[p.id] += c.val; p.coinPulse = 1;
  addText(c.x, c.y - 12, `+${c.val}`, '#FFD23F', c.val >= 10 ? 19 : 13);
  if (c.val >= 10) ring(c.x, c.y, 34, '#FFD23F');
  Sound.play('coin');
}
// A golden whirlpool around anyone who is sucking in coins.
function drawVortex(c) {
  for (const p of G.players) {
    if (p.dead) continue;
    let n = 0;
    for (const k of G.coins) if (k.pull && k.kind === 'coin' && Math.abs(k.x - p.x) < 320 && Math.abs(k.y - p.y) < 320) n++;
    if (!n) continue;
    const a = Math.min(0.55, 0.15 + n * 0.05), cx = p.x, cy = p.y - 34;
    c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, cx, cy, 46, '255,210,80', a * 0.6);
    c.translate(cx, cy); c.lineCap = 'round';
    for (let arm = 0; arm < 3; arm++) {
      c.rotate(Math.PI * 2 / 3);
      c.globalAlpha = a; c.strokeStyle = '#ffd23f'; c.lineWidth = 2.5;
      c.beginPath();
      for (let s = 0; s <= 1.001; s += 0.1) { const ang = -G.t * 7 + s * 3.2, r = 38 - s * 30; s === 0 ? c.moveTo(Math.cos(ang) * r, Math.sin(ang) * r) : c.lineTo(Math.cos(ang) * r, Math.sin(ang) * r); }
      c.stroke();
    }
    c.restore();
  }
}
function drawPickups(c) {
  drawVortex(c);
  for (const k of G.coins) {
    if (!k.float && !k.pull && k.t > 15 && !G.collectAll && Math.floor(k.t * 8) % 2) continue;  // blinking = about to vanish
    if (k.pull && k.kind === 'coin') {   // a little golden streak behind coins being sucked in
      c.globalAlpha = 0.45; c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.lineCap = 'round';
      c.beginPath(); c.moveTo(k.x - k.vx * 0.04, k.y - k.vy * 0.04); c.lineTo(k.x, k.y); c.stroke();
      c.globalAlpha = 1; c.lineCap = 'butt';
    }
    if (k.kind === 'heart') {
      const s = 16 + Math.sin(G.t * 6) * 1.5;
      glow(c, k.x, k.y, 22, '255,90,110', 0.35);
      c.fillStyle = '#ff5a6e'; heartPath(c, k.x, k.y - s / 2, s); c.fill();
      c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(k.x - s * 0.22, k.y - s * 0.22, s * 0.1, 0, Math.PI * 2); c.fill();
    } else {
      const big = k.val >= 5, r = k.val >= 10 ? 11 : big ? 8 : 6;
      if (k.val >= 10) glow(c, k.x, k.y, 30, '255,220,90', 0.35 + Math.sin(G.t * 5) * 0.1);
      drawCoin(c, k.x, k.y, r, Math.cos(k.spin), big);
    }
  }
}

// ---- Forts, days and nights -------------------------------------------------------
// A fort = a level. Every night is one wave. Before each night comes a DAY to build (js/fort.js) and shop.
// fresh = start the fort over (otherwise carry on from the saved fort, save.fort).
function startLevel(i, fresh = false) {
  if (Net.isGuest) return;   // only the host starts forts in a Wi-Fi game
  if (save.fort && save.fort.lv !== i) {   // leaving a fort half done for another one: your coins come back
    const back = restartFort();
    if (back > 0) setTimeout(() => toast(`+${back} coins back from ${LEVELS[i] ? 'the fort you left' : 'your old fort'}!`), 600);
  }
  if (TRADE_IN) { const n = TRADE_IN; TRADE_IN = 0; setTimeout(() => toast(`New guns in the shop! Your old guns were traded in: +${n} coins.`), 900); }
  G.levelIndex = i; G.level = LEVELS[i];
  clearWorld();
  const saved = !fresh && fortSaved(i);
  G.talk = null;
  G.fort = loadFort(G.level, saved);
  mechSetup(G.level);   // Washington DC: the Guardian Mech in its bay (js/mech.js)
  neonSetup();   // Las Vegas: the neon signs standing (js/neon.js)
  siloSetup();   // the Mountain Bunker: a missile in the silo (js/silo.js)
  caveSetup();   // Crystal Caverns: the crystals ready (js/caverns.js)
  penSetup();   // Uncle Bo's Roadside Zoo: the animals in their pens (js/pens.js)
  stormSetup();   // the Florida Swamp: the hurricane (js/storm.js)
  bridgeSetup();   // Appalachian Hollow: the rope bridge is up (js/bridge.js)
  ranchSetup();   // Texas: the prairie grass grown, no twisters (js/ranch.js)
  G.numPlayers = Net.isHost ? 1 : save.numPlayers;
  G.run = { kills: 0, coins: [0, 0, 0, 0] };
  const sx = G.fort.gen.x - 40;
  if (Net.isHost) { G.players = NetGame.buildPlayers(sx); for (const s of Object.values(NetGame.slots)) s.ready = false; }
  else { G.players = []; for (let k = 0; k < G.numPlayers; k++) G.players.push(makePlayer(k, sx + k * 60)); }
  refreshFort(true);
  G.night = 0; G.storm = 0; G.stormNight = false; G.camX = camTarget();
  G.diff = save.diff || 0;   // NORMAL / HARD / INSANE (the host's, in a Wi-Fi game)
  G.medalDiff = saved && saved.night ? Math.min(saved.d || 0, G.diff) : G.diff; G.medalNew = 0;   // the medal goes by the easiest difficulty you played this fort on (v0.27)
  hideOverlays();
  startDay(saved ? saved.night : 0);
  if (!saved || !saved.night) startTalk(G.level.name, 'start');   // the radio, at the start of a fort (js/story.js)
  if (!save.gifts.includes(i)) {   // the first time at a fort, everyone finds a crate of supplies
    save.gifts.push(i);
    for (const p of G.players) { p.prof.coins += FORT_GIFT; G.run.coins[p.id] += FORT_GIFT; p.coinPulse = 1; }
    writeSave();
    toast(`You found a supply crate: +${FORT_GIFT} coins${G.players.length > 1 ? ' each' : ''}!`);
  }
}
const FORT_GIFT = 100;
// DAY k comes before night k: walls repaired and rebuilt, mines armed, barrels back, the generator fixed.
function startDay(k) {
  const L = G.level;
  G.waveIndex = k; G.queue = []; G.waves = []; G.subWave = 0; G.subWaves = 1; G.waveBreak = 0; G.bossPending = false; G.collectAll = false; G.levelDone = false;
  closeBuild();
  refreshFort(true);
  healSoldiers();   // the soldiers stay all fort now, rested every morning (v0.41; until v0.40 they went home at dawn, js/soldiers.js)
  for (const p of G.players) if (p.dead) revive(p, G.fort.gen.x + rand(-50, 50), Math.round(p.maxHp * 0.6));
  if (Net.isHost) for (const s of Object.values(NetGame.slots)) s.ready = false;
  G.fp = G.fpNight = firepower(k);
  G.killGoal = G.run.kills; for (let j = k; j < (L.endless ? k + 1 : L.waves.length); j++) G.killGoal += waveSize(j);
  setState('day');
  saveFort();
  if (L.prairie) ranchDay();   // Texas: the grass grown back, the sky clear of twisters (js/ranch.js)
  banner(k === 0 ? L.name.toUpperCase() : `DAY ${k + 1}`, ranchForecast(k) || (k === 0 ? 'Tap a glowing sign to build. Start the night when you are ready!' : 'Fix up the fort, build, shop... then start the night!'), 3.2, '#FFD23F');
  if (k === 0 && !save.help && typeof document !== 'undefined') openHowto();   // the very first day: how it all works
}

// ---- How to hold your fort (v0.5, the owner: "more on screen instructions about how to setup") ----------------------
// A page with six steps and pictures (the first day ever, and the HOW TO button), a tip for each fort (L.tip), and
// a tip line over the day buttons that changes every few seconds (TIPS, plus the fort's own L.tips every other time).
// Only fixed text goes into innerHTML here.
const HOWTO = [
  ['wood', 'Build by day', 'Tap a glowing sign (or press <b>B</b>) and pick what goes there. Everyone builds with their own coins.'],
  ['stone', 'Walls', 'Zombies have to smash through them. Build the outer walls too, and make them stronger: wood, stone, steel. Leapers and dogs <b>jump over wooden walls</b>!'],
  ['mg', 'Guns on the towers', '<b>Jump up onto a tower and shoot</b> to fire its gun: full power, wherever you aim. Buy <b>AUTO-FIRE</b> and it shoots on its own too (slower).'],
  ['spike', 'Traps', 'They go outside the walls: spikes, slime, landmines... and something special in some forts. Traps that hurt <b>wear out</b> in a big horde (spikes fill up with bodies): they are fixed every night and a bit every wave.'],
  ['barrel_boom', 'Barrels', 'Put one near a wall and shoot it when the zombies crowd round it. BOOM!'],
  ['gen', 'The generator', 'If the zombies wreck it, the fort falls. Up high: jump from Tower 1 onto <b>the castle</b>, where your gun shoots further. Ready? Press <b>START NIGHT</b>.'],
];
const TIPS = ['Tap a glowing sign to build, or press B. Arrow keys pick another spot.', 'A new tower gun only fires when you jump up onto its tower and shoot!',
  'Make a tower gun better: AUTO-FIRE (it shoots on its own, slower), then Power Up.', 'Outer walls stop the zombies further out, where your guns and traps can get them.',
  'Shoot a barrel when the zombies crowd round it!', 'Spikes fill up with bodies in a big horde! Slime and quicksand keep slowing them all night.', 'Jump from Tower 1 onto the castle: HIGH GROUND, your gun shoots 40% further up there!', 'Big zombies come in every fort now: bulls, Bigfoot, mammoths, gorillas, Juggernauts... use the big guns!', 'Leapers and zombie dogs jump over WOODEN walls (and badly smashed ones). Stone and steel are too tall for them!', 'Changed your mind? Take it down and you get all your coins back.', 'You can walk out to your OUTER wall and fight from on top of it. If it falls, run back inside!', 'Broken walls are rebuilt for free every morning.', 'Tap the sign over the GENERATOR to upgrade it: armor plates, a shield bubble, a zapper!', 'Zombie Monkeys climb your towers and JAM the guns. Shoot them off!', 'Hire SOLDIERS for your walls in the day: they shoot all night (tap a wall sign).', 'Hold a fort on HARD for a SILVER medal, on INSANE for GOLD!', 'ENDLESS SURVIVAL opens once you hold a fort: how many nights can you last?', 'At night a badly smashed wall shows a REPAIR sign: tap it (or press B) to patch it up for coins. Twice a night per wall!',
  'The GUN SHOP has new guns: a Harpoon Gun that pins them down, a Ripsaw Launcher for the little ones, a Cryo Cannon, a Tesla Gun!', 'Zombie helicopters drop paratroopers: shoot them down and they CRASH on the zombies below!', 'A Zombie Troop Truck rams your wall and unloads zombies: hit it before it gets there!', "A Gunner's Nest on a tower: stand in it and YOUR gun hits harder and further.",
  "AUTO-FIRE runs on a battery: when it's empty, jump up onto the tower to recharge it!", 'Lots of different tower guns: try a Minigun, a Heavy Crossbow or a Missile Launcher!', (IS_TOUCH ? 'Pick a WIDE or HUGE VIEW on the title screen to see more of the horde!' : 'Press V to zoom out (WIDE, HUGE) and see more of the horde coming!'), 'Not sure what to do? Press HOW TO.'];
function makeGenIcon() {
  const cv = document.createElement('canvas'); cv.width = 240; cv.height = 96;
  const c = cv.getContext('2d'); c.translate(120, 94); c.scale(0.95, 0.95); c.translate(0, -GROUND);
  drawGenerator(c, 0, 1, 0.3, 0, 0);
  FORT_ICON.gen = cv; FORT_ICON_URL.gen = picURL(cv);
}
function openHowto() {
  if (!FORT_ICON_URL.gen) makeGenIcon();
  $('howtoSteps').innerHTML = HOWTO.map(([icon, title, txt]) => `<div class="step"><img src="${FORT_ICON_URL[icon] || ''}" alt=""><div><b class="t">${title}</b><span>${txt}</span></div></div>`).join('');
  $('howtoFort').textContent = G.level && G.level.tip ? `${G.level.name}: ${G.level.tip}` : '';
  closeBuild(); showOverlay('howto');
}
function closeHowto() { if (!save.help) { save.help = true; writeSave(); } hideOverlays(); }
// The tip over the day buttons: the fort's own tips every other time.
function dayTip() {
  const own = (G.level && G.level.tips) || [], n = Math.floor(G.t / 7);
  return own.length && n % 2 === 0 ? own[Math.floor(n / 2) % own.length] : TIPS[n % TIPS.length];
}
function startNight() {
  if (Net.isGuest || G.state !== 'day') return;
  closeBuild(); hideOverlays();
  startWave(G.waveIndex);
}
// Every night comes in WAVES: a short break between them, each one bigger than the last, the boss in the last one.
// The horde: a night sends more zombies than its mix in js/levels.js (v0.3, the owner: "needs more zombies too with
// waves"): 1.6x on the first night of a fort, growing 0.25x a night up to 2.8x (2.5x on every night was too much for
// night 1 with just a pistol). WAVE_BREAK = seconds between waves; a wave whose last stragglers hang about for
// WAVE_STALL seconds after the last one came in doesn't hold up the next.
// v0.10 (the owner: "there's some dead time in this game... we could definitely up the zombie count... instead of a few
// hundred, it could be thousands"): 3x on night 1, +0.5x a night, up to 6x; they come in packs (PACK), more at once,
// shorter breaks, and they appear just past the right edge of the screen (spawnZombie) instead of the far end of the map.
const HORDE = [3, 0.5, 6], WAVE_BREAK = 4, WAVE_STALL = 20, MAX_ALIVE = 48, PACK = [1, 3];
const wavesIn = (k, wv) => Math.min(4, (k === 0 ? 2 : 3) + (wv.boss ? 1 : 0));
// v0.6 (the owner: "starting with the minigun is crazy... not sure if there are enough zombies"): two more things grow the horde.
//  * FIREPOWER: your guns and tower guns, measured against what a player usually has by that fort (FP_GUN = the price
//    of the best gun you own, averaged over the players; FP_TOWER = what's been spent on tower guns, growing every
//    night). A Minigun at the Farmhouse Fort = about 2x the zombies, a rifle there about 1.4x; a normal player at any fort = 1x. Worked out by the
//    host at the start of every night (G.fp; the HUD shows it), the day shows what it would be now.
//  * DIFFICULTY: NORMAL / HARD / INSANE on the title screen (save.diff; the host's counts in a Wi-Fi game, G.diff).
// HORDE_MAX = the most the night's ramp, firepower and difficulty may multiply a night by together.
const FP_GUN = [50, 120, 300, 340, 380, 450, 480, 520, 560, 600, 650, 700, 725, 740, 750, 775, 790, 800, 850], FP_TOWER = [90, 150, 250, 285, 320, 400, 450, 500, 550, 600, 650, 700, 725, 740, 750, 775, 790, 800, 850], FP_MAX = 2.2, HORDE_MAX = 34;   // v0.13: 34 (the forts' own horde, L.horde, and INSANE go further)
const DIFFS = [
  { name: 'NORMAL', horde: 1, hp: 1, speed: 1, alive: 100, every: 1, desc: 'The game as it was made. Hold a fort for a BRONZE medal.' },
  { name: 'HARD', horde: 1.6, hp: 1.2, speed: 1.05, alive: 130, every: 0.9, desc: 'About 1.6x the zombies, tougher and a bit faster. Hold a fort for a SILVER medal.' },
  { name: 'INSANE', horde: 2.4, hp: 1.4, speed: 1.1, alive: 160, every: 0.8, desc: 'About 2.4x the zombies, much tougher and faster. Hold a fort for a GOLD medal. Good luck!' },
];
const diffOf = () => DIFFS[clamp(Math.floor(+G.diff || 0), 0, DIFFS.length - 1)];
// v0.27 MEDALS (the owner: "ok do them all"): hold a fort on NORMAL = BRONZE, on HARD = SILVER, on INSANE = GOLD. The best one
// for each fort stays in save.medals. A fort carried on from an easier night gets the easier medal (G.medalDiff, save.fort.d).
const MEDALS = [null, { name: 'BRONZE', col: '#e0995a', dark: '#7a4a1e', icon: '🥉' }, { name: 'SILVER', col: '#dfe6ee', dark: '#66707c', icon: '🥈' }, { name: 'GOLD', col: '#ffd23f', dark: '#9a6a00', icon: '🥇' }];
const medalOf = i => clamp(Math.floor(+save.medals[i]) || 0, 0, 3);
// After the FORT HELD! banner (updateFX in js/fx.js), on this screen only: G.banner is set straight, not through banner(),
// so a Wi-Fi host doesn't send its medal to friends who may have won a different one.
const medalBanner = (i, m) => { G.medalShow = { t: 3.1, i, m }; };
function awardMedal(i, m) {   // true if it's better than the medal you had there
  m = clamp(Math.floor(+m) || 0, 0, 3);
  if (!(Number.isInteger(i) && i >= 0 && i < LEVELS.length) || m <= medalOf(i)) return false;
  while (save.medals.length < i) save.medals.push(0);
  save.medals[i] = m;
  return true;
}
// v0.28 ENDLESS SURVIVAL (the last entry in LEVELS, endless: true; its nights: endlessWave in js/levels.js). Every night
// the zombies get tougher (hp[0] + hp[1] x night) and the horde bigger (grow x every night after the 5th, in fortHorde);
// the dawn bonus is bonus[0] + bonus[1] x night (up to night 25). When the generator falls, the run is over: the nights
// you held go on your scoreboard (save.best[difficulty] = [nights, kills], the best run), every coin spent on the fort
// comes back (endlessOver, from genDown) and the next try starts from night 1.
const ENDLESS = { hp: [1.6, 0.07], grow: 0.04, bonus: [120, 15] };
const bestOf = d => { const b = save.best[clamp(Math.floor(+d || 0), 0, 2)]; return Array.isArray(b) ? b : [0, 0]; };
function recordBest(d, nights, kills) {   // true if it's a new best
  const b = bestOf(d);
  if (nights < b[0] || (nights === b[0] && kills <= b[1])) return false;
  while (save.best.length < d) save.best.push([0, 0]);
  save.best[d] = [nights, kills]; writeSave();
  return true;
}
const bestLine = () => `<span class="lcheck best">${DIFFS.some((D, d) => bestOf(d)[0] > 0) ? 'Best: ' + DIFFS.map((D, d) => [D.name, bestOf(d)[0]]).filter(([, n]) => n > 0).map(([nm, n]) => `${nm} ${n} night${n === 1 ? '' : 's'}`).join('  ·  ') : 'No runs yet'}</span>`;
function endlessOver() {   // host: the generator just fell in Endless Survival
  G.fortBack = fortRefundAll(G.fort);
  if (G.fortBack > 0) toast(`+${G.fortBack} coins back from the fort`);
  save.fort = null; writeSave();
}
function firepower(k = G.waveIndex) {
  if (!G.fort || !G.players.length || G.level.finale || G.level.endless) return 1;   // (at the Super Fortress the fort does the work, not your gun; Endless grows by itself)
  const best = G.players.map(p => Math.max(0, ...((p.prof && p.prof.owned) || []).map(id => (WMAP[id] && WMAP[id].price) || 0)));
  const gun = best.reduce((a, b) => a + b, 0) / best.length;
  let tower = 0;
  for (const p of G.fort.pads) {
    for (const s of p.troops || []) tower += kindOfTroop(s).price;   // the soldiers on the walls count like tower guns (v0.41)
    if (p.type !== 'tower' || !TURRETS[p.kind]) continue;
    const T = TURRETS[p.kind];
    tower += (p.kind === p.start ? 0 : T.price) + (p.lv >= 2 ? T.up[0] : 0) + (p.lv >= 3 ? T.up[1] : 0);   // (a gun the fort starts with is free)
  }
  const li = clamp(G.levelIndex, 0, FP_GUN.length - 1), gBase = FP_GUN[li], tBase = FP_TOWER[li] * (1 + 0.35 * k);
  const m = 1 + 0.3 * Math.log2(Math.max(1, gun / gBase)) + 0.25 * Math.log2(Math.max(1, tower / tBase));   // +0.3 for every doubling of the gun, +0.25 for the towers
  return Math.round(clamp(m, 1, FP_MAX) * 10) / 10;
}
// How many of a kind come: the night's mix times the horde, except rare ones (T.rare, like the Giant Beetle: exactly as many as the mix says).
// rare ones aren't multiplied by the horde; big ones (v0.13) only by its square root: more of them, still big moments.
// v0.14 vehicles (T.vehicle): exactly the mix's number on NORMAL, 1.5x on HARD, 2x on INSANE (a few big moments, not a horde of them).
// v0.39 (the owner: "I guess that beetle can be more common on insane mode as well"): on INSANE the Giant Zombie Beetle comes
// `times` at once on a night that has one, and from the night `from` (0 = the first) it also comes on every night whose ground
// other diggers dig through (a ground digger in the mix: T.dig, not a Vent Crawler). The Super Fortress and Endless Survival
// keep their own. startWave and waveSize both use mixOf, so the kill counter stays exact.
const INSANE_BEETLES = { times: 3, extra: 1, from: 1 };
function mixOf(k) {
  const L = G.level, wv = L.waves[k];
  if (Math.floor(+G.diff || 0) < 2 || L.finale || L.endless) return wv.mix;
  const digs = Object.keys(wv.mix).some(t => t !== 'beetle' && ZTYPES[t] && ZTYPES[t].dig && !ZTYPES[t].vent);
  const n = wv.mix.beetle ? wv.mix.beetle * INSANE_BEETLES.times : digs && k >= INSANE_BEETLES.from ? INSANE_BEETLES.extra : 0;
  return n ? Object.assign({}, wv.mix, { beetle: n }) : wv.mix;
}
const howMany = (type, n, more) => {
  const T = ZTYPES[type];
  return T && (T.rare || T.boss) ? n : T && T.vehicle ? Math.round(n * (1 + 0.5 * clamp(Math.floor(+G.diff || 0), 0, 2))) : T && (T.big || T.pack) ? Math.round(n * Math.sqrt(more)) : Math.round(n * more);   // (T.pack: wolf packs, v0.40)
};
// L.horde (v0.13, the owner: "even on insane 3-4k zombies is ok... we can try 10k as the levels increase") = how many more
// each fort sends: INSANE goes from about 3,000 zombies at the Farmhouse Fort to about 10,000 at the Military Base.
// It builds up over the first nights (fortHorde: night 1 as before, the full L.horde from night 3), while you get coins.
const fortHorde = k => (1 + (((G.level && G.level.horde) || 1) - 1) * Math.min(1, k / 2)) * (G.level && G.level.endless ? 1 + ENDLESS.grow * Math.max(0, k - 4) : 1);   // (Endless Survival: bigger every night, v0.28)
// v0.30 (the owner: "keep each one to 4 nights... keep the same number of zombies, the first night is the easiest"): a fort's
// nights ramp from HORDE[0] on the first to RAMP_LAST on its last, so the first is as small and the last as big as when the
// forts had 5 nights (4 nights: 3, 3.67, 4.33, 5). The Super Fortress and Endless Survival keep the old ramp.
const RAMP_LAST = 5;
const nightRamp = k => { const L = G.level, n = L && L.waves ? L.waves.length : 0; return !L || L.endless || L.finale || n < 2 ? Math.min(HORDE[2], HORDE[0] + HORDE[1] * k) : HORDE[0] + (RAMP_LAST - HORDE[0]) * Math.min(1, k / (n - 1)); };
const hordeOf = k => (1 + 0.3 * (Math.max(1, G.players.length) - 1)) *   // more players = more zombies too
  Math.min(HORDE_MAX, nightRamp(k) * (G.fpNight || 1) * diffOf().horde * fortHorde(k));
function startWave(k) {
  const L = G.level, wv = L.waves[k], team = Math.max(1, G.players.length);
  G.waveIndex = k;
  if (L.endless) L.hp = ENDLESS.hp[0] + ENDLESS.hp[1] * k;   // Endless Survival: tougher every night (v0.28)
  G.fp = G.fpNight = firepower(k);   // fixed for the whole night, so the kill counter stays exact
  const more = hordeOf(k), D = diffOf(), big = Math.sqrt(G.fpNight * D.horde * fortHorde(k));   // a bigger horde comes in faster, so the night isn't endless
  const all = [];
  for (const [type, n] of Object.entries(mixOf(k))) for (let i = 0; i < howMany(type, n, more); i++) all.push(type);
  shuffle(all);
  // Split the night into waves that grow: 2 parts, then 3, 4, 5 (so the last wave is the biggest).
  const n = wavesIn(k, wv), weights = Array.from({ length: n }, (_, i) => 2 + i), total = weights.reduce((x, y) => x + y, 0);
  G.waves = []; let at = 0;
  weights.forEach((w, i) => { const size = i === n - 1 ? all.length - at : Math.round(all.length * w / total); G.waves.push(all.slice(at, at + size)); at += size; });
  G.subWave = 0; G.subWaves = n; G.queue = G.waves[0]; G.waveBreak = 0; G.idleT = 0;
  G.spawnT = 1.5; G.every = wv.every * 0.3 * D.every / big / (L.spawn || 1);   // a rush, not a trickle (v0.10); the Super Fortress: a flood (L.spawn)
  G.maxAlive = Math.round(Math.min((IS_TOUCH ? Math.min(D.alive, 70) : D.alive) * (L.alive || 1), wv.max * 3.5 * (1 + 0.15 * (team - 1)) * big * (L.alive || 1)));
  G.killGoal = G.run.kills; for (let j = k; j < (L.endless ? k + 1 : L.waves.length); j++) G.killGoal += waveSize(j);   // the kill counter (drawKillCount; Endless: just tonight)
  G.bossPending = !!wv.boss; G.bossAt = Math.floor(G.waves[n - 1].length / 2);
  G.air = null; G.airCd = null;   // the first air strike comes a few seconds in (js/air.js)
  G.boulders.length = 0; G.aval = null; G.snow = AVAL.start; G.snowSaid = false;   // Mountain Peak: the snow starts building up again (js/fort.js)
  G.erupt = null; G.eruptCd = null;   // the Volcano: the first eruption comes a little way into the night (js/fort.js)
  if (L.oil) { G.oil = { thick: 0.8, burnT: 0, burnMax: 0 }; G.krak = null; }   // the Oil Rig: the slick leaked back in the day
  mechNight();   // Washington DC: the Guardian Mech repaired and charged (js/mech.js)
  G.genShield = 0; G.genShieldUsed = false; G.genZapT = 2;   // the generator's shield bubble is ready again (v0.24, js/fort.js)
  if (L.signs) neonSetup();   // Las Vegas: the neon signs back up, good as new (js/neon.js)
  if (L.hurricane) { stormSetup(); if (!G.stormTip) { G.stormTip = true; setTimeout(() => toast('LIGHTNING strikes the tallest thing round: build LIGHTNING RODS out in the swamp!'), 3200); } }   // the Florida Swamp (js/storm.js)
  if (L.prairie) { ranchNight(); if (!G.ranchTip) { G.ranchTip = true; setTimeout(() => toast(`Rope zombies with your LASSO (${IS_TOUCH ? 'the LASSO button' : 'press C'}) and fling them back out!`), 3200); } }   // Texas (v0.38, js/ranch.js)
  if (L.ravine) { bridgeSetup(); if (!G.bridgeTip) { G.bridgeTip = true; setTimeout(() => toast('When the horde is on the ROPE BRIDGE, stand at the WINCH and press DOWN: the bridge DROPS!'), 3200); } }   // Appalachian Hollow: the bridge is wound up again (js/bridge.js)
  if (L.pens) { penSetup(); if (!G.penTip) { G.penTip = true; setTimeout(() => toast('Shoot the PADLOCK on an animal pen: Rosie the rhino and Big Bertha will trample the horde!'), 3200); } }   // Uncle Bo's Roadside Zoo (js/pens.js)
  if (L.cave) { caveSetup(); if (!G.caveTip) { G.caveTip = true; setTimeout(() => toast('It is DARK out there! Shoot the glowing CRYSTALS to light up the field.'), 3200); } }   // Crystal Caverns (js/caverns.js)
  if (L.silo) { siloSetup(); if (!G.siloTip) { G.siloTip = true; setTimeout(() => toast('Stand at the LAUNCH CONSOLE and press DOWN: the BIG RED BUTTON fires a missile at the horde!'), 3200); } }   // the Mountain Bunker: one missile a wave (js/silo.js)
  if (L.subway) { G.train = null; if (!G.trainTip) { G.trainTip = true; setTimeout(() => toast('Stand at the SIGNAL LEVER inside the fort to call the EXPRESS TRAIN!'), 3200); } }   // New York: the first train is ready (js/subway.js)
  if (L.flood) { G.flood = { t: -1, ready: true, hold: 0, id: (G.flood && G.flood.id) || 0 }; if (!G.leverTip) { G.leverTip = true; setTimeout(() => toast('The FLOODGATES are ready! Stand at the red lever inside the fort to open them.'), 3200); } }   // the Dam: one flood a night
  G.bigSeen = Object.create(null);   // which BIG zombies have come tonight (their name pops up the first time: spawnZombie)
  G.stormNight = !!wv.storm;   // a sandstorm night (Desert Fort): the guns on their own can't see far (STORM_SIGHT in js/fort.js)
  G.collectAll = false; G.levelDone = false;
  for (const p of G.players) p.armor = p.maxArmor || 0;   // armor is repaired for every night
  refillBarrels();
  for (const p of G.fort.pads) { p.battery = 1; p.wear = 1; }   // AUTO-FIRE batteries and traps start the night full (js/fort.js)
  saveFort();
  setState('playing');
  if (G.fpNight > 1) toast(`FIREPOWER x${G.fpNight}: your big guns draw more zombies!`);
  else if (G.fort.pads.some(p => p.type === 'tower' && p.kind && p.lv < 2)) toast('Tower guns only fire when you jump up and shoot. AUTO-FIRE makes them shoot on their own.');
  if (wv.storm) banner(`NIGHT ${k + 1}: SANDSTORM!`, `Wave 1 of ${n}  ·  The guns can't see far in the storm: jump up and fire them yourself!`, 3.2, '#ffb02e');
  else banner(`NIGHT ${k + 1}`, `Wave 1 of ${n}  ·  ${wv.boss ? 'Something BIG is coming tonight...' : 'Here they come!'}`, 2.6, '#ff7a59');
  Sound.play('wave');
}
// The break is over: the next wave comes.
function nextWave() {
  G.subWave++; G.queue = G.waves[G.subWave] || []; G.idleT = 0; G.spawnT = 0.4;
  siloWave();   // the Mountain Bunker: a new missile for the new wave (js/silo.js)
  soldiersWave();   // the soldiers' ammo topped up (v0.41, js/soldiers.js)
  for (const p of G.fort.pads) { p.battery = Math.min(1, (p.battery || 0) + BATTERY.wave); p.wear = Math.min(1, trapWear(p) + TRAP_WEAR_WAVE); }   // a top-up between waves
  const last = G.subWave === G.subWaves - 1;
  banner(`WAVE ${G.subWave + 1} OF ${G.subWaves}`, last ? (G.bossPending ? 'The last wave... and something BIG!' : 'The last wave of the night!') : 'Here they come!', 2.2, '#ff7a59');
  Sound.play('wave');
}
// Which boss comes on a night: boss: true = the fort's boss, or boss: 'ratking' = that one.
const bossTypeOf = wv => (typeof wv.boss === 'string' && ZTYPES[wv.boss] ? wv.boss : G.level.bossType || 'boss');
// v0.29: every night has a boss now. The ones before the last night come with less health (BOSS_NIGHT_HP by night: a boss
// is much tougher at the later forts, and Big Grizz on night 2 of the Military Base was too much); the last night's is full.
const BOSS_NIGHT_HP = [0.5, 0.65, 0.8];
// What the banner says when it comes (the fort's own boss says the fort's bossLine).
// "Followed you" ones only come to forts after their own, on the way to the Super Fortress.
const BOSS_LINES = Object.assign(Object.create(null), {
  mower: 'He mows down everything in his way!', ratking: 'The king of the rats. Watch out for his GIANT pounce!',
  kingbloat: 'Pop him and four little bloaters burst out!', roadhulk: 'The biggest biker on the road. Keep him off your walls!',
  ram: 'The Big Bad Ram followed you from the farm!', grizz: 'Big Grizz followed you out of the forest!',
  mummyking: 'He raises mummies from the ground. BURN THEM!', zombini: 'The Great Zombini followed you from Las Vegas!',
  gator: 'The Sewer Gator crawled out of the drains!', kingcroc: 'King Croc swam after you!',
  yeti: 'The Yeti followed you from the snow. Giant snowballs incoming!', dragon: 'The Zombie Dragon flew after you from the volcano!',
  bgiant: 'The Boulder Giant came down the mountain after you!', breaker: 'He smashes walls with a giant wrecking ball!',
  ztank: 'It shells your walls from far away!', zmech: 'The Zombie Mech followed you from Washington!',
  capcrab: 'A giant pirate crab! Look out for flying coconuts!', silverback: 'The Silverback King broke out of the zoo after you!',
  hamking: 'He rolls in a giant HAMSTER BALL! Crack it open!', gpking: 'WHEEK WHEEK! Here comes his guinea pig STAMPEDE!',   // (v0.40, js/kings.js)
});
// How many zombies night k sends with this many players (the same sum as startWave), plus the boss
// and the little zombies that come out of them (King Bloat's bloaters, the slime blobs' little blobs).
// brood (js/zombies.js) = how many kills one zombie is worth with everything that pops out of it.
function waveSize(k) {
  const more = hordeOf(k), wv = G.level.waves[k];
  const boss = wv.boss ? brood(bossTypeOf(wv)) : 0;
  return Object.entries(mixOf(k)).reduce((n, [type, c]) => n + howMany(type, c, more) * brood(type), 0) + boss;
}
const aliveZombies = () => G.zombies.reduce((n, z) => n + (z.dead ? 0 : 1), 0);
const laterWaves = () => (G.waves || []).slice(G.subWave + 1).reduce((n, w) => n + w.length, 0);
function updateSpawning(dt) {
  if (G.waveBreak > 0) { G.waveBreak -= dt; if (G.waveBreak <= 0) nextWave(); return; }
  G.spawnT -= dt;
  const alive = aliveZombies() + G.diggers.length;
  if (G.queue.length && G.spawnT <= 0 && alive < G.maxAlive) {
    const pk = G.level.pack || PACK, pack = Math.min(G.queue.length, G.maxAlive - alive, randi(pk[0], pk[1]));   // they come in packs
    for (let k = 0; k < pack && G.queue.length; k++) spawnZombie(G.queue.pop());   // (a Texas longhorn takes its herd out of the queue, v0.38)
    G.spawnT = G.every * pack * rand(0.55, 1.35) / (1 + 0.2 * (G.players.length - 1));
  }
  const lastWave = G.subWave >= G.subWaves - 1;
  if (G.bossPending && lastWave && G.queue.length <= G.bossAt) {
    const wv = G.level.waves[G.waveIndex], type = bossTypeOf(wv), named = type === G.level.bossType;
    G.bossPending = false; G.shake = 12;
    const boss = spawnZombie(type);
    const f = G.level.finale || G.level.endless || G.waveIndex >= G.level.waves.length - 1 ? 1 : BOSS_NIGHT_HP[Math.min(G.waveIndex, BOSS_NIGHT_HP.length - 1)];
    if (f < 1) { boss.hp *= f; boss.maxHp *= f; if (boss.shield) { boss.shield *= f; boss.maxShield *= f; } }   // the bosses before the last night are a bit weaker (v0.29; their shield too: the Hamster King's ball, the Boulder Giant's boulder, v0.40)
    banner(boss.T.name.toUpperCase(), (named && G.level.bossLine) || BOSS_LINES[type] || 'Hit it with everything you have!', 2.4, '#ff5a5a');
    Sound.zombie(boss, 'roar');
  }
  const cleared = !G.queue.length && aliveZombies() === 0 && !G.diggers.length;
  G.idleT = G.queue.length ? 0 : (G.idleT || 0) + dt;
  if (!lastWave && !G.queue.length && (cleared || G.idleT > WAVE_STALL)) {   // this wave is done: a short break, then the next
    G.waveBreak = cleared ? WAVE_BREAK : 3;
    banner(cleared ? `WAVE ${G.subWave + 1} DONE!` : 'MORE ARE COMING!', `Wave ${G.subWave + 2} of ${G.subWaves} in a few seconds...`, 2.2, '#FFD23F');
    if (cleared) Sound.play('clear');
    return;
  }
  if (lastWave && cleared && !G.bossPending) waveCleared();
}
// Dawn: the night is over.
function waveCleared() {
  const L = G.level, last = !L.endless && G.waveIndex === L.waves.length - 1;
  const bonus = L.endless ? ENDLESS.bonus[0] + ENDLESS.bonus[1] * Math.min(G.waveIndex, 25) : 50 + G.waveIndex * 20 + G.levelIndex * 25 + (last ? 60 : 0);
  for (const p of G.players) {
    p.prof.coins += bonus; G.run.coins[p.id] = (G.run.coins[p.id] || 0) + bonus; p.coinPulse = 1;
    if (p.dead) revive(p, G.fort.gen.x + rand(-50, 50), 50);
    else p.hp = Math.min(p.maxHp, p.hp + 25);
  }
  G.collectAll = true; G.clearT = 3.2; G.levelDone = last;
  if (last) {
    save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, G.levelIndex + 2));
    if (!save.beaten.includes(G.levelIndex)) save.beaten.push(G.levelIndex);
    const medal = clamp(Math.min(G.medalDiff || 0, G.diff || 0), 0, 2) + 1;
    G.medalNew = awardMedal(G.levelIndex, medal) ? medal : 0;   // (v0.27)
    if (G.medalNew) medalBanner(G.levelIndex, medal);
    if (save.fort && save.fort.lv === G.levelIndex) save.fort = null;   // held! next time this fort starts fresh
    if (Net.isHost) NetGame.levelWon(G.levelIndex, medal);
    G.fortBack = fortRefundAll(G.fort);   // all the coins spent on the fort come back
    startTalk(L.name, L.finale ? 'final' : 'held');   // the radio (js/story.js)
  }
  writeSave();
  setState('cleared');
  banner(last ? 'FORT HELD!' : `NIGHT ${G.waveIndex + 1} SURVIVED!`, `+${bonus} coins${G.players.length > 1 ? ' each' : ''}   +25 health${last && G.fortBack > 0 ? `   +${G.fortBack} coins back from the fort` : ''}`, 3, '#FFD23F');
  Sound.play(last ? 'levelup' : 'clear');
}
function afterClear() {
  for (const c of G.coins) {   // dropped coins still flying go to whoever is closest
    if (c.kind !== 'coin' || c.float) continue;
    const p = nearestPlayer(c.x, c.y) || G.players[0];
    if (!p) continue;
    p.prof.coins += c.val; G.run.coins[p.id] = (G.run.coins[p.id] || 0) + c.val;
  }
  G.coins = G.coins.filter(c => c.float);
  G.nades.length = 0; G.pools.length = 0; G.shots.length = 0;
  G.collectAll = false;
  writeSave();
  if (G.levelDone) {   // v0.15 the story: the map of the journey on to the next fort, or the credits after the last one (js/story.js)
    if (G.level.finale) startCredits();
    else if (LEVELS[G.levelIndex + 1] && JOURNEY_STOPS[G.level.name]) startJourney(G.levelIndex);
    else showWin();
  } else startDay(G.waveIndex + 1);
}
const TALK_WAIT = ['howto', 'shop', 'pause', 'netmenu'];   // the radio waits while one of these is open on this screen
function afterJourney(from) { showWin(); }   // (js/story.js calls these when the map or the credits are done)
function afterCredits() { showWin(); }

// In a one-sided fort the camera looks this far ahead of you, out at the field the zombies come across (v0.8).
const LOOK_AHEAD = 300;
function camTarget() {
  if (G.state === 'day' && G.buildFocus != null) return clamp(G.buildFocus - VW / 2, 0, Math.max(0, G.level.worldW - VW));   // looking at a build spot
  const alive = alivePlayers(), ps = alive.length ? alive : G.players;
  if (!ps.length) return G.camX;
  let cx = 0; for (const p of ps) cx += p.x + (G.players.length === 1 ? p.facing * 60 : 0);
  cx /= ps.length;
  if (G.fort && oneSided(G.level)) cx += Math.min(G.level.look || LOOK_AHEAD, VW / 2 - 120);   // (Mountain Peak looks further: L.look, but you stay on screen)
  return clamp(cx - VW / 2, 0, Math.max(0, G.level.worldW - VW));
}
function updateCamera(dt) {
  G.camX = lerp(G.camX, camTarget(), Math.min(1, dt * 5));
  // Everybody shares one screen, so nobody can run too far ahead of the others.
  const alive = alivePlayers(), gap = VW - 90;
  if (alive.length < 2) return;
  for (const p of alive) {
    let lo = -Infinity, hi = Infinity;
    for (const q of alive) if (q !== p) { lo = Math.max(lo, q.x - gap); hi = Math.min(hi, q.x + gap); }
    if (lo <= hi) p.x = clamp(p.x, lo, hi);
  }
}

function update(dt) {
  G.hitStopCd = Math.max(0, G.hitStopCd - dt);
  if (buildPad >= 0 && G.state !== 'day') { if (G.state !== 'playing') closeBuild(); else if ((G.rbT = (G.rbT || 0) - dt) <= 0) { G.rbT = 0.3; renderBuild(true); } }   // the repair menu at night stays up to date, and closes at dawn (v0.23)
  G.night = approach(G.night || 0, G.state === 'playing' || G.state === 'dying' ? 1 : 0, dt * 0.6);   // dusk and dawn
  G.storm = approach(G.storm || 0, G.stormNight && (G.state === 'playing' || G.state === 'dying') ? 1 : 0, dt * 0.35);   // a sandstorm blows in (and out at dawn)
  if (G.state === 'day' && !Net.isGuest && (G.fpT = (G.fpT || 0) - dt) <= 0) { G.fpT = 0.5; G.fp = firepower(); }   // what tonight's FIREPOWER would be
  if (G.hitStop > 0) { G.hitStop -= dt; return; }   // the world holds still for a moment after a huge hit
  for (const p of G.players) updatePlayer(p, dt);
  if (G.state === 'playing') updateSpawning(dt);
  updateZombies(dt);
  updateDiggers(dt);   // js/fort.js
  updateFort(dt);      // fixed weapons and traps (js/fort.js)
  updateAir(dt);       // the Super Fortress's jets, bombers and gunships (js/air.js)
  if (!Net.isGuest) { updateMountain(dt); updateMoat(dt); updateEruption(dt); updateFlood(dt); updateSea(dt); updateMech(dt); updateSubway(dt); updateNeon(dt); updateSilo(dt); updateCave(dt); updatePens(dt); updateStorm(dt); updateBridge(dt); updateRanch(dt); updateSoldiers(dt); updateBubbles(dt); }   // Mountain Peak's boulders and avalanches, the Volcano's lava moat and eruptions, the Dam's floodgates, the Oil Rig's sea (js/fort.js)
  updateBullets(dt);
  updateShots(dt);   // snowballs and goo thrown by bosses (js/bosses.js)
  updateNades(dt);
  updateBarrels(dt);
  updatePools(dt);
  updatePickups(dt);
  updateFX(dt);
  updateCamera(dt);
  if (G.level.theme === 'city') for (const x of bgData(G.level).barrels) if (x > G.camX - 40 && x < G.camX + VW + 40 && Math.random() < dt * 30) addPart({ type: 'fire', x: x + rand(-8, 8), y: GROUND - 32, vx: rand(-15, 15), vy: rand(-140, -60), g: 0, life: rand(0.3, 0.6), size: rand(4, 8) });
  G.shake = Math.max(0, G.shake - dt * 30);
  G.hurtFlash = Math.max(0, G.hurtFlash - dt);
  for (const p of G.players) p.coinPulse = Math.max(0, (p.coinPulse || 0) - dt * 3);
  if (G.state === 'cleared') { G.clearT -= dt; if (G.clearT <= 0 && !(G.levelDone && G.talk)) afterClear(); }   // (a fort held: the radio has its say first)
  if (G.state === 'dying') { G.dyingT += dt; if (G.dyingT > 2.2) showGameOver(); }
}

// ---- Drawing --------------------------------------------------------------
function render() {
  const c = ctx, L = G.level;
  if (G.state === 'map' || G.state === 'credits') {   // the story's own screens (js/story.js)
    c.setTransform(RES, 0, 0, RES, 0, 0);
    if (G.state === 'map') drawJourney(c); else drawCredits(c);
    if (G.talk) drawTalk(c);
    return;
  }
  if (LIFT !== wantLift(ZOOM)) setZoom(ZOOM);   // a level with lift (Mountain Peak) is drawn higher up (js/util.js)
  // The sky and far scenery (screen space), a touch bigger when zoomed out, so its horizon sits on the ground line.
  // (Lifted, it isn't drawn smaller but moved up: the theme paints far enough down to fill the screen.)
  const hy = (GROUND - VY0) * ZOOM, kb = LIFT ? Math.max(1, hy / GROUND) : hy / GROUND;
  c.setTransform(RES * kb, 0, 0, RES * kb, 0, RES * (hy - GROUND * kb));
  drawBackdrop(c, L, G.camX);
  c.setTransform(RES, 0, 0, RES, 0, 0);
  c.save();
  if (G.shake > 0) c.translate(rand(-G.shake, G.shake), rand(-G.shake, G.shake));
  c.scale(ZOOM, ZOOM); c.translate(-G.camX, -VY0);   // the world (VIEW: zoomed out, VW wide)
  drawWorldBack(c, L, G.camX);
  drawPlatforms(c);
  drawFortBack(c);   // the keep, the generator, towers, traps and walls (js/fort.js)
  drawPickups(c);
  const inGame = G.state !== 'title' && G.state !== 'lobby';
  if (inGame) {
    drawPools(c);
    drawBarrels(c, false);
    for (const z of G.zombies) if (!z.dead && !(L.moat && inMoat(z)) && !(L.sea && inSea(z))) drawShadow(c, z.x, z.y, z.w);   // (no shadow on the Volcano's lava or the sea)
    for (const p of G.players) if (!p.dead) drawShadow(c, p.x, p.y, 26);
    for (const z of G.zombies) if (z.dead) drawSunk(c, z);
    for (const z of G.zombies) if (!z.dead) drawSunk(c, z);
    drawMountain(c);   // Mountain Peak: boulders rolling, the avalanche and the zombies it buried (js/fort.js)
    drawSlimeFeet(c);
    drawShocked(c);
    drawIce(c);
    drawPins(c);   // harpoons (v0.14)
    drawBubbles(c);   // the Shield Generators' force bubbles (v0.43, js/armor.js)
    for (const p of G.players) drawPlayer(c, p);
  }
  drawFortFront(c);   // the fixed weapons, wall health and the build signs
  drawNight(c);       // the dark of night, then everything that glows on top of it
  drawFortLights(c);
  if (L.cave) drawCaveDark(c);   // Crystal Caverns: the dark of the cave, with holes for every light, and eyes in the dark (js/caverns.js)
  if (inGame && typeof drawLavaGlows === 'function') drawLavaGlows(c);   // the Volcano's glowing lava zombies, bright at night (js/creatures.js)
  drawFortHints(c);   // "jump up to fire it" under the towers
  if (inGame) {
    drawZombieBars(c);
    drawAimMarkers(c);
    drawBullets(c);
    drawShots(c);
    drawAir(c);   // allied planes (js/air.js)
    drawNades(c);
    drawBarrels(c, true);   // gas tanks flying around
  }
  drawParticles(c);
  drawTexts(c);
  drawWorldFront(c, L, G.camX);
  c.restore();
  if (G.storm > 0.01 && typeof drawSandstorm === 'function') drawSandstorm(c, G.storm, G.camX, G.t);   // js/fortart.js
  drawVignette(c);
  if (inGame && G.players.length) drawHUD(c);
  drawBanner(c); drawToast(c);
  if (G.talk && inGame) drawTalk(c);   // the radio talk (js/story.js)
}
// A zombie, lower down when it's sinking into quicksand (sinkOf in js/fort.js; drawFortFront covers its legs).
function drawSunk(c, z) {
  const s = sinkOf(z);
  if (!s) { drawZombie(c, z); return; }
  c.save(); c.translate(0, s); drawZombie(c, z); c.restore();
}
function drawAimMarkers(c) {
  for (const p of G.players) {
    const z = p.target; if (!z || z.dead || p.dead || p.aimMode === 'mouse') continue;
    const x0 = z.x - z.w / 2 - 5, x1 = z.x + z.w / 2 + 5, y0 = z.y - z.h - 5, y1 = z.y + 3, s = 7;
    c.strokeStyle = G.players.length > 1 ? p.look.tagCol : 'rgba(255,90,90,.85)'; c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x0, y0 + s); c.lineTo(x0, y0); c.lineTo(x0 + s, y0);
    c.moveTo(x1 - s, y0); c.lineTo(x1, y0); c.lineTo(x1, y0 + s);
    c.moveTo(x0, y1 - s); c.lineTo(x0, y1); c.lineTo(x0 + s, y1);
    c.moveTo(x1 - s, y1); c.lineTo(x1, y1); c.lineTo(x1, y1 - s);
    c.stroke();
  }
}
function drawVignette(c) {
  const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 1.05);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const genLow = G.state === 'playing' && G.fort && G.fort.gen.hp < G.fort.gen.maxHp * 0.3;   // the generator is nearly wrecked
  const low = G.state === 'playing' && (genLow || G.players.some(p => !p.dead && p.hp < 30)) ? 0.18 + Math.sin(G.t * 6) * 0.08 : 0;
  const a = Math.max(G.hurtFlash, low);
  if (a > 0) {
    const r = c.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.95);
    r.addColorStop(0, 'rgba(255,0,0,0)'); r.addColorStop(1, `rgba(220,20,20,${a})`);
    c.fillStyle = r; c.fillRect(0, 0, W, H);
  }
}
// One panel per player: health, coins and (with friends) their gun. 3-4 players get smaller panels in a row.
function drawPlayerPanel(c, p, x, w, compact, isMe) {
  const y = 12, h = compact ? 76 : 90, multi = G.players.length > 1;
  fillRR(c, x, y, w, h, 12, 'rgba(10,6,24,0.62)');
  if (isMe) { c.strokeStyle = p.look.tagCol; c.lineWidth = 2; rr(c, x + 1, y + 1, w - 2, h - 2, 11); c.stroke(); }
  if (multi) text(c, p.look.tag, x + 20, y + 19, { size: 14, color: p.look.tagCol });
  else { c.fillStyle = '#ff5a6e'; heartPath(c, x + 20, y + 10, 18); c.fill(); }
  const bx = x + 38, bw = w - 52, f = clamp(p.hp / p.maxHp, 0, 1);
  fillRR(c, bx, y + 11, bw, 16, 8, '#2a2040');
  if (f > 0) fillRR(c, bx, y + 11, Math.max(16, bw * f), 16, 8, f > 0.5 ? '#5ee06a' : f > 0.25 ? '#f2c94c' : '#ff5a5a');
  c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(bx + 6, y + 13, Math.max(0, bw * f - 12), 3);
  text(c, p.dead ? 'DOWN' : String(Math.ceil(p.hp)), bx + bw / 2, y + 19.5, { size: 11, stroke: 'rgba(0,0,0,.6)', lw: 3 });
  if (p.maxArmor > 0) {   // the blue armor bar (it takes the hits first)
    const af = clamp(p.armor / p.maxArmor, 0, 1), ah = compact ? 6 : 9, ay = y + 30;
    fillRR(c, bx, ay, bw, ah, ah / 2, '#1a2440');
    if (af > 0) fillRR(c, bx, ay, Math.max(ah, bw * af), ah, ah / 2, '#5ab8ff');
    if (!compact) {
      text(c, af > 0 ? `ARMOR ${Math.ceil(p.armor)}` : 'ARMOR BROKEN', bx + bw / 2, ay + ah / 2 + 0.5, { size: 7.5, stroke: 'rgba(0,0,0,.6)', lw: 2.5, color: af > 0 ? '#ffffff' : '#9ab0d0' });
      poly(c, [x + 14, ay - 1, x + 26, ay - 1, x + 26, ay + 4, x + 20, ay + ah + 1, x + 14, ay + 4], '#5ab8ff');   // little shield
    }
  }
  const pulse = 1 + (p.coinPulse || 0) * 0.3, cy = compact ? y + 42 : y + 49;
  drawCoin(c, x + 21, cy, (compact ? 8 : 9) * pulse, 1);
  text(c, String(p.prof.coins), x + 36, cy + 1, { size: compact ? 15 : 18, align: 'left', color: '#FFD23F', stroke: 'rgba(0,0,0,.5)', lw: 3 });
  if (isMe && multi) text(c, 'YOU', x + w - (compact ? 84 : 104), cy + 1, { size: 9, color: p.look.tagCol });
  if (multi) { if (compact) c.drawImage(ICON[p.weapon], x + w - 72, y + 30, 60, 24); else c.drawImage(ICON[p.weapon], x + w - 92, y + 34, 80, 32); }
  drawNadeRow(c, p, x, compact ? y + 63 : y + 75, w);   // grenades (js/grenades.js)
}
function drawPlayerPanels(c) {
  const ps = G.players, n = ps.length, me = Net.isGuest ? Net.id : Net.isHost ? 0 : -1;
  if (n <= 2) ps.forEach((p, i) => drawPlayerPanel(c, p, i === 0 ? 14 : W - 14 - 250, 250, false, p.id === me && Net.active));
  else {
    const w = 214, gap = 8, x0 = (W - (n * w + (n - 1) * gap)) / 2;
    ps.forEach((p, i) => drawPlayerPanel(c, p, x0 + i * (w + gap), w, true, p.id === me));
  }
}
function drawWeaponBar(c, p) {
  const list = ownedList(p.prof), gap = 6, sh = 40, sw = Math.min(66, Math.floor((W - 60) / list.length) - gap);
  const total = list.length * sw + (list.length - 1) * gap;
  const x0 = IS_TOUCH ? W - total - 16 : (W - total) / 2, y0 = IS_TOUCH ? 96 : H - sh - 14;
  list.forEach((id, i) => {
    const x = x0 + i * (sw + gap), sel = id === p.weapon;
    fillRR(c, x, y0, sw, sh, 8, sel ? 'rgba(255,210,63,.2)' : 'rgba(10,6,24,.6)');
    c.lineWidth = sel ? 2 : 1; c.strokeStyle = sel ? '#FFD23F' : 'rgba(255,255,255,.15)'; rr(c, x, y0, sw, sh, 8); c.stroke();
    c.drawImage(ICON[id], x + 4, y0 + 9, sw - 8, (sw - 8) * 0.4);
    if (!IS_TOUCH && i < 10) text(c, String((i + 1) % 10), x + 8, y0 + 9, { size: 9, color: sel ? '#FFD23F' : '#a99fcc' });
  });
  const name = WMAP[p.weapon].name.toUpperCase();
  if (!IS_TOUCH) text(c, name, W / 2, y0 - 10, { size: 11, color: '#FFD23F', stroke: 'rgba(0,0,0,.6)', lw: 3 });
}
// Mountain Peak (v0.16): how heavy the snow is on the slope. Full = AVALANCHE (js/fort.js).
function drawSnowMeter(c, x, y) {
  const k = G.aval ? 0 : clamp(G.snow || 0, 0, 1), w = 110, full = k >= 1 && Math.sin(G.t * 10) > 0;
  fillRR(c, x - 3, y - 3, w + 6, 16, 7, 'rgba(10,6,24,.7)');
  if (k > 0) fillRR(c, x, y, Math.max(10, w * k), 10, 5, full ? '#ffffff' : k > 0.75 ? '#bfe8ff' : '#7fb8e8');
  text(c, G.aval ? 'AVALANCHE!' : k >= 1 ? 'READY TO GO!' : 'AVALANCHE', x + w / 2, y + 5.5, { size: 8, stroke: 'rgba(0,0,0,.7)', lw: 2.5, color: G.aval ? '#bfe8ff' : '#ffffff' });
}
// The Dam (v0.18): are the floodgates ready tonight? (js/fort.js)
function drawFloodMeter(c, x, y) {
  const F = G.flood, w = 110, on = floodOn(), ready = !!(F && F.ready), k = on ? floodLevel() : ready ? (F.hold > 0 ? F.hold / FLOOD.hold : 1) : 0;
  fillRR(c, x - 3, y - 3, w + 6, 16, 7, 'rgba(10,6,24,.7)');
  if (k > 0) fillRR(c, x, y, Math.max(10, w * k), 10, 5, on ? '#5ab8ff' : ready && Math.sin(G.t * 6) > 0 ? '#7CFC4A' : '#4fb83a');
  text(c, on ? 'FLOOD!' : ready ? (F.hold > 0 ? 'HOLD ON...' : 'FLOODGATES READY') : 'FLOODGATES USED', x + w / 2, y + 5.5, { size: 7, stroke: 'rgba(0,0,0,.7)', lw: 2.5 });
}
// The Oil Rig (v0.19): how thick the oil slick is (ready to burn?), or how long the sea burns. (js/fort.js)
function drawOilMeter(c, x, y) {
  const O = G.oil, w = 110, burning = !!(O && O.burnT > 0), k = O ? (burning ? O.burnT / Math.max(1, O.burnMax) : O.thick) : 0, ready = !burning && k >= OIL.min;
  fillRR(c, x - 3, y - 3, w + 6, 16, 7, 'rgba(10,6,24,.7)');
  if (k > 0) fillRR(c, x, y, Math.max(10, w * k), 10, 5, burning ? (Math.sin(G.t * 12) > 0 ? '#ffb02e' : '#ff6a2a') : ready ? '#8a7aa8' : '#4a4660');
  text(c, burning ? 'THE SEA IS ON FIRE!' : ready ? 'OIL SLICK: BLOW IT UP!' : 'OIL SLICK', x + w / 2, y + 5.5, { size: 6.5, stroke: 'rgba(0,0,0,.7)', lw: 2.5 });
}
function drawHUD(c) {
  const L = G.level, crowded = G.players.length > 2, ty = crowded ? 110 : 30;
  drawPlayerPanels(c);
  const left = zombiesLeft(), day = G.state === 'day' || (G.state === 'paused' && G.pausedFrom === 'day');
  text(c, day ? `DAY ${G.waveIndex + 1}` : L.endless ? `NIGHT ${G.waveIndex + 1}` : `NIGHT ${G.waveIndex + 1}/${L.waves.length}`, W / 2, ty, { size: 30, font: SPOOKY, color: day ? '#FFD23F' : '#7CFC4A', stroke: 'rgba(8,4,16,.85)', lw: 6 });
  if (!day) drawKillCount(c, ty);
  const waveTxt = G.subWaves > 1 ? `WAVE ${G.subWave + 1}/${G.subWaves}  ·  ` : '', brk = G.waveBreak > 0 ? `NEXT WAVE IN ${Math.ceil(G.waveBreak)}  ·  ` : '';
  const extra = `${G.fp > 1 ? `  ·  FIREPOWER x${G.fp}` : ''}${G.diff ? `  ·  ${diffOf().name}` : ''}`;   // more zombies (see hordeOf)
  text(c, day ? `${L.name.toUpperCase()}  ·  BUILD YOUR FORT  ·  NIGHT ${G.waveIndex + 1}${L.endless ? '' : ` OF ${L.waves.length}`} IS NEXT${L.endless && bestOf(G.diff)[0] > 0 ? `  ·  YOUR BEST: ${bestOf(G.diff)[0]} NIGHTS` : ''}${extra}` : `${L.name.toUpperCase()}  ·  ${waveTxt}${brk}${left} ZOMBIE${left === 1 ? '' : 'S'} LEFT${extra}`, W / 2, ty + 27, { size: 10, color: G.waveBreak > 0 ? '#FFD23F' : '#e4dcff', stroke: 'rgba(8,4,16,.85)', lw: 3 });
  if (G.fort) {   // the generator: if it's wrecked, the fort falls
    const g = G.fort.gen, k = clamp(g.hp / g.maxHp, 0, 1), gw = 200, gx = (W - gw) / 2, gy = ty + 38;
    fillRR(c, gx - 3, gy - 3, gw + 6, 16, 7, 'rgba(10,6,24,.7)');
    if (k > 0) fillRR(c, gx, gy, Math.max(10, gw * k), 10, 5, g.hurt > 0.5 ? '#ffffff' : k > 0.5 ? '#5ab8ff' : k > 0.25 ? '#f2c94c' : '#ff5a5a');
    text(c, 'GENERATOR', W / 2, gy + 5.5, { size: 8, stroke: 'rgba(0,0,0,.7)', lw: 2.5 });
    if (L.avalanche && !day) drawSnowMeter(c, gx + gw + 18, gy);   // Mountain Peak
    if (L.flood && !day) drawFloodMeter(c, gx + gw + 18, gy);     // the Dam
    if (L.oil && !day) drawOilMeter(c, gx + gw + 18, gy);         // the Oil Rig
    if (L.mech && !day) drawMechMeter(c, gx + gw + 18, gy);       // Washington DC's Guardian Mech (js/mech.js)
    if (L.subway && !day) drawTrainMeter(c, gx + gw + 18, gy);    // New York's subway (js/subway.js)
    if (L.silo && !day) drawSiloMeter(c, gx + gw + 18, gy);       // the Mountain Bunker's missile (js/silo.js)
    if (L.ravine && !day) drawBridgeMeter(c, gx + gw + 18, gy);   // Appalachian Hollow's rope bridge (js/bridge.js)
    if (L.prairie) drawRanchMeter(c, gx + gw + 18, gy);   // Texas: the weather (in the day too), twisters, your lasso (js/ranch.js)
  }
  if (Net.active) {   // the join code is always on screen so late friends can join
    const where = Net.isHost && Net.address ? `  ·  ${Net.address.replace(/^https?:\/\//, '')}` : '';
    text(c, Net.lost || Net.busy ? 'WI-FI: RECONNECTING...' : `WI-FI  ·  CODE ${Net.code}${where}`, 14, H - 14, { size: 10, align: 'left', color: Net.lost ? '#ff7a7a' : 'rgba(230,220,255,.75)', stroke: 'rgba(0,0,0,.6)', lw: 3 });
  }
  if (G.boss && !G.boss.dead) {
    const bw = 360, bx = (W - bw) / 2, by = ty + 62;
    fillRR(c, bx - 4, by - 4, bw + 8, 24, 9, 'rgba(10,6,24,.75)');
    fillRR(c, bx, by, bw * clamp(G.boss.hp / G.boss.maxHp, 0, 1), 16, 7, '#e8413a');
    text(c, G.boss.T.name.toUpperCase(), W / 2, by + 8.5, { size: 11, stroke: 'rgba(0,0,0,.7)', lw: 3 });
  }
  if (G.players.length === 1) {
    if (!day) { if (G.players[0].mech) drawMechBar(c); else drawWeaponBar(c, G.players[0]); }   // in the day the build bar is down there (in the Guardian Mech: its guns, js/mech.js)
    if (!IS_TOUCH) text(c, day ? `B build   N start the night   V view   P ${Net.active ? 'menu' : 'pause'}   M sound${save.muted ? ' (off)' : ''}` : `G grenade   R switch grenade   V view   P ${Net.active ? 'menu' : 'pause'}   M sound${save.muted ? ' (off)' : ''}`, W - 16, 24, { size: 9, align: 'right', color: 'rgba(230,220,255,.6)' });
  }
  // Arrows for zombies coming from off the screen.
  let offL = 0, offR = 0;
  for (const z of [...G.zombies, ...G.diggers]) { if (z.dead) continue; if (z.x < G.camX - 8) offL++; else if (z.x > G.camX + VW + 8) offR++; }
  const pulse = 0.6 + Math.sin(G.t * 8) * 0.4, ay = (GROUND - 40 - VY0) * ZOOM;   // (just above the ground, however far the VIEW is zoomed out)
  c.globalAlpha = pulse;
  if (offL) { poly(c, [8, ay, 24, ay - 12, 24, ay + 12], '#ff5a5a'); text(c, String(offL), 36, ay, { size: 13, align: 'left', color: '#ff5a5a', stroke: 'rgba(0,0,0,.6)', lw: 3 }); }
  if (offR) { poly(c, [W - 8, ay, W - 24, ay - 12, W - 24, ay + 12], '#ff5a5a'); text(c, String(offR), W - 36, ay, { size: 13, align: 'right', color: '#ff5a5a', stroke: 'rgba(0,0,0,.6)', lw: 3 }); }
  c.globalAlpha = 1;
}

// Kills this level out of every zombie the level sends (bosses too): a little skull and "37/120" next to the wave.
function drawKillCount(c, ty) {
  const [k, goal] = Net.isGuest ? G.netKills || [0, 0] : [G.run.kills, G.killGoal];
  if (!goal) return;
  const str = `${Math.min(k, goal)}/${goal}`, done = k >= goal;
  c.font = `12px ${FONT}`;
  const w = c.measureText(str).width + 34, x = W / 2 + 92, y = ty - 11;
  fillRR(c, x, y, w, 22, 11, 'rgba(10,6,24,.6)');
  const sx = x + 13, sy = y + 10.5, bone = done ? '#7CFC4A' : '#e8e0c8';
  circle(c, sx, sy - 1, 6, bone); fillRR(c, sx - 3.5, sy + 2, 7, 4.5, 1.5, bone);
  circle(c, sx - 2.2, sy - 1, 1.7, '#1a1020'); circle(c, sx + 2.2, sy - 1, 1.7, '#1a1020');
  c.fillStyle = '#1a1020'; c.fillRect(sx - 1.6, sy + 3.5, 0.9, 2.5); c.fillRect(sx + 0.7, sy + 3.5, 0.9, 2.5);
  text(c, str, x + 23, y + 11.5, { size: 12, align: 'left', color: done ? '#7CFC4A' : '#ffffff' });
}

// ---- Menus and the shop (HTML on top of the canvas) ------------------------
function showOverlay(id) { document.querySelectorAll('.overlay').forEach(o => o.classList.toggle('show', o.id === id)); }
function hideOverlays() { showOverlay(null); }
function blurAll() { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
function button(label, cls, onClick, disabled = false) {
  const b = document.createElement('button');
  b.className = 'btn ' + cls; b.innerHTML = label; b.disabled = disabled;
  b.addEventListener('click', () => { blurAll(); Sound.init(); onClick(); });
  return b;
}
const profs = () => save.players.slice(0, save.numPlayers);
const pTag = i => (save.numPlayers > 1 ? `<span class="ptag p${i + 1}">P${i + 1}</span>` : '');

const CONTROL_HELP = {
  1: [['<span class="kc">←</span><span class="kc">→</span> or <span class="kc">A</span><span class="kc">D</span>', 'Move'],
    ['<span class="kc">↑</span> or <span class="kc">W</span>', 'Jump'],
    ['<span class="kc">↓</span> or <span class="kc">S</span>', 'Drop off a platform (and: get in the mech, press the big red button, drop the rope bridge)'],
    ['<span class="kc wide">SPACE</span> or <span class="kc wide">CLICK</span>', 'Shoot (click aims with the mouse)'],
    ['<span class="kc">1</span>–<span class="kc">0</span> <span class="kc">Q</span><span class="kc">E</span>', 'Switch gun'],
    ['<span class="kc">G</span> or <span class="kc wide">RIGHT-CLICK</span>', 'Throw a grenade'],
    ['<span class="kc">R</span>', 'Switch grenade type'],
    ['<span class="kc">C</span>', 'Throw your lasso (in Texas)'],
    ['<span class="kc">P</span> <span class="kc">M</span> <span class="kc">V</span>', 'Pause, sound, zoom the view']],
  2: [['<span class="ptag p1">P1</span> <span class="kc">A</span><span class="kc">D</span> <span class="kc">W</span> <span class="kc">S</span>', 'Move, jump, drop'],
    ['<span class="ptag p1">P1</span> <span class="kc">F</span> or <span class="kc wide">CLICK</span>', 'Shoot'],
    ['<span class="ptag p1">P1</span> <span class="kc">Q</span><span class="kc">E</span> <span class="kc">1</span>–<span class="kc">0</span>', 'Switch gun'],
    ['<span class="ptag p1">P1</span> <span class="kc">G</span> <span class="kc">R</span> <span class="kc">C</span>', 'Grenade, switch type, lasso (Texas)'],
    ['<span class="ptag p2">P2</span> <span class="kc">←</span><span class="kc">→</span> <span class="kc">↑</span> <span class="kc">↓</span>', 'Move, jump, drop'],
    ['<span class="ptag p2">P2</span> <span class="kc wide">ENTER</span> or <span class="kc">/</span>', 'Shoot'],
    ['<span class="ptag p2">P2</span> <span class="kc">,</span><span class="kc">.</span>', 'Switch gun'],
    ['<span class="ptag p2">P2</span> <span class="kc wide">RIGHT SHIFT</span> <span class="kc">\'</span> <span class="kc">L</span>', 'Grenade, switch type, lasso (Texas)']],
};
// Shown under the keys once a game controller is plugged in (js/gamepad.js).
const PAD_HELP = 'stick move · <span class="kc">A</span> jump · <span class="kc">RT</span> shoot · <span class="kc">LT</span> grenade · <span class="kc">Y</span> grenade type · <span class="kc">LB</span><span class="kc">RB</span> gun · stick click: lasso (Texas) · <span class="kc wide">START</span> pause';
let titleMode = String(save.numPlayers);   // '1', '2' or 'net'
function renderTitle() {
  $('verLine').textContent = `PART 2  ·  VERSION ${VERSION}`;
  const d = clamp(save.diff || 0, 0, DIFFS.length - 1);
  document.querySelectorAll('#diffRow button').forEach(b => b.classList.toggle('active', +b.dataset.d === d));
  document.querySelectorAll('#viewRow button').forEach(b => b.classList.toggle('active', +b.dataset.v === viewIndex()));
  $('diffDesc').textContent = DIFFS[d].desc + (titleMode === 'net' ? ' (In a Wi-Fi game, the host\'s choice counts.)' : '') + ' Strong guns and tower guns bring more zombies too.';
  document.querySelectorAll('#modeRow button').forEach(b => b.classList.toggle('active', b.dataset.n === titleMode));
  const net = titleMode === 'net';
  $('localBox').style.display = net ? 'none' : '';
  $('netBox').style.display = net ? '' : 'none';
  if (net) {
    const ok = Net.available();
    // Only the computer that shares the game can host, so other devices just see JOIN.
    const here = ['localhost', '127.0.0.1', '[::1]', '::1'].includes(location.hostname) || !ok;
    $('hostCol').style.display = here ? '' : 'none';
    $('hostNote').style.display = here ? 'none' : 'block';
    $('hostBtn').disabled = !ok; $('joinBtn').disabled = !ok; $('joinCode').disabled = !ok;
    $('netHelp').style.display = ok ? 'none' : '';
    $('netWallet').innerHTML = `Your coins: <i class="coin"></i><b>${save.players[0].coins}</b>`;
    return;
  }
  $('controls').innerHTML = CONTROL_HELP[save.numPlayers].map(([k, what]) => `<div>${k}<em>${what}</em></div>`).join('')
    + (padCount ? `<div class="padrow">🎮 ${save.numPlayers === 2 ? (padCount === 1 ? 'Controller = <span class="ptag p2">P2</span>' : 'Controller 1 = <span class="ptag p1">P1</span>, 2 = <span class="ptag p2">P2</span>') : 'Controller'}: ${PAD_HELP}</div>` : '');
  $('wallets').innerHTML = profs().map((p, i) => `<span>${pTag(i)}<i class="coin"></i><b>${p.coins}</b> coins</span>`).join('');
  fortList($('levelList'));
}
// The forts to pick from (the title screen and the Wi-Fi lobby). A fort you were building carries on where you left it.
const medalCheck = i => { const m = Math.max(1, medalOf(i)); return `<span class="lcheck m${m}">${MEDALS[m].icon} Held on ${DIFFS[m - 1].name}</span>`; };   // (v0.27)
function fortList(box) {
  box.innerHTML = '';
  const got = [3, 2, 1].map(m => LEVELS.filter((L, i) => medalOf(i) === m).length);
  if (got.some(n => n)) {   // your medals (v0.27)
    const d = document.createElement('div'); d.className = 'medalrow';
    d.innerHTML = 'Your medals: ' + [3, 2, 1].map((m, k) => `<span class="m${m}">${MEDALS[m].icon} ${got[k]} ${MEDALS[m].name}</span>`).join('') + '<em>Hold a fort on NORMAL for bronze, HARD for silver, INSANE for gold.</em>';
    box.appendChild(d);
  }
  LEVELS.forEach((L, i) => {
    const locked = L.endless ? !save.beaten.length : i >= save.unlocked, beaten = save.beaten.includes(i), sv = !locked && fortSaved(i);   // (Endless Survival opens once you've held any fort, v0.28)
    const b = document.createElement('button');
    b.className = 'lvl' + (locked ? ' locked' : '') + (beaten ? ' beaten' : '') + (L.endless ? ' endless' : '');
    b.disabled = locked;
    b.innerHTML = `<span class="lnum">${locked ? '🔒' : L.endless ? 'NEVER ENDS' : 'FORT ' + (i + 1)}</span><span class="lname">${L.name}</span><span class="lblurb">${locked ? (L.endless ? 'Hold any fort to unlock' : `Hold ${LEVELS[i - 1].name} to unlock`) : L.blurb}</span>`
      + (sv ? `<span class="lcheck go">▶ Carry on: night ${sv.night + 1}${L.endless ? '' : ` of ${L.waves.length}`}</span>` : beaten ? medalCheck(i) : '')
      + (L.endless && !locked ? bestLine() : '');
    b.addEventListener('click', () => { blurAll(); Sound.init(); if (Net.isHost) NetGame.lobbyLevel = i; startLevel(i); });
    box.appendChild(b);
  });
  const sv = save.fort && save.fort.lv < LEVELS.length && fortSaved(save.fort.lv);
  if (sv) {   // start that fort over: everything you built comes down and you get your coins back
    const L = LEVELS[save.fort.lv], r = document.createElement('button');
    r.className = 'link restart'; r.textContent = `Start ${L.name} over (you get back the coins you spent building it)`;
    r.addEventListener('click', () => {
      if (performance.now() > (r.armed || 0)) { r.armed = performance.now() + 4000; r.textContent = `Press again to knock down ${L.name} and start it over`; r.classList.add('armed'); return; }
      restartFort(); Sound.play('coin');
      if (G.state === 'lobby') renderLobby(); else renderTitle();
    });
    box.appendChild(r);
  }
}
// Knock the saved fort down: every local player gets back what they paid for it.
function restartFort() {
  const sv = save.fort;
  let back = 0;
  if (sv && LEVELS[sv.lv]) {   // loadFort checks every pad and caps every refund (js/fort.js)
    for (const pad of loadFort(LEVELS[sv.lv], sv).pads) {
      for (const [k, n] of Object.entries(pad.paid)) if (k === 'l0' || k === 'l1') { refund(k, n); back += n; }
      for (const s of pad.troops || []) if (s.owner === 'l0' || s.owner === 'l1') { const n = kindOfTroop(s).price; refund(s.owner, n); back += n; }   // (its soldiers, v0.41)
    }
  }
  save.fort = null; writeSave();
  return back;
}
// v0.7 (the owner: "automatically get money back... from each stage"): holding a fort gives everyone back every coin
// they spent building it (and leaving a fort for another one does too, restartFort), so they can rebuild at the next.
function fortRefundAll(F) {
  let back = 0;
  for (const p of F.pads) {
    for (const [k, n] of Object.entries(p.paid)) if (profOfOwner(k)) { refund(k, n); back += n; }
    p.paid = {};
    back += dismissSoldiers(p, true);   // the soldiers go home, and whoever hired them gets the coins back (v0.41)
  }
  return back;
}
function toTitle(mode) {
  if (mode) titleMode = mode;
  G.talk = null;
  setState('title');
  const show = save.fort && save.fort.lv < LEVELS.length ? save.fort.lv : save.unlocked - 1;   // your own fort behind the menu
  G.levelIndex = show; G.level = LEVELS[show];
  clearWorld();
  G.players = [];
  G.fort = loadFort(G.level, fortSaved(show)); mechSetup(G.level); neonSetup(); siloSetup(); caveSetup(); penSetup(); stormSetup(); bridgeSetup(); ranchSetup(); refreshFort(true); G.night = 0.75;
  writeSave();
  $('netErr').textContent = '';
  renderTitle(); showOverlay('title');
}
async function hostGame() {
  $('netErr').textContent = ''; $('hostBtn').disabled = true;
  try { await NetGame.host(); } catch (e) { $('netErr').textContent = e.message; Net.leave(); }
  finally { $('hostBtn').disabled = false; }
}
async function joinGame() {
  const code = $('joinCode').value.trim();
  if (!/^\d{4}$/.test(code)) { $('netErr').textContent = "Type the 4-number code from the host's screen."; return; }
  $('netErr').textContent = ''; $('joinBtn').disabled = true;
  try { blurAll(); await NetGame.join(code); } catch (e) { $('netErr').textContent = e.message; Net.leave(); }
  finally { $('joinBtn').disabled = false; }
}
// The "back" button on the shop, game over and win screens.
function menuAction() {
  if (Net.isGuest) leaveWifi();
  else if (Net.isHost) NetGame.toLobby();
  else toTitle();
}
const menuLabel = () => (Net.isGuest ? 'LEAVE GAME' : Net.isHost ? 'BACK TO LOBBY' : 'MAIN MENU');

// ---- The shop -------------------------------------------------------------
// In 2 players and Wi-Fi games everyone shops together: you see everyone's wallet,
// and each player buys with their own coins.
function openShop(next) {
  G.next = next; setState('shop');
  renderShop(); showOverlay('shop');
}
// In the day the shop opens on top of the fort (and the fort keeps going behind it); from the title it opens on its own.
function openDayShop() { G.next = { level: G.levelIndex, wave: G.waveIndex, day: true }; renderShop(); showOverlay('shop'); }
const dayShop = () => G.state === 'day';
// v0.7 (the owner: "always be able to buy and sell if needed"): the Gun Shop at night too, from the pause menu (the
// game waits) or the Wi-Fi menu (it doesn't).
function openNightShop() { G.shopNight = true; renderShop(); showOverlay('shop'); }
function startFromShop() {
  if (G.shopNight) { G.shopNight = false; if (G.state === 'paused') resumeGame(); else hideOverlays(); return; }   // back to the night
  if (dayShop()) { hideOverlays(); return; }   // back to the fort
  if (Net.isGuest) return;
  startLevel(G.next.level);
}
const shopOpen = () => ['shop', 'day', 'playing', 'cleared', 'paused'].includes(G.state);   // when the host takes guests' shop clicks (any time in a fort since v0.7)
const playerOf = id => G.players.find(p => p.id === id);
function profOf(id) {
  if (!Net.isHost) return save.players[id];
  const p = playerOf(id);
  return p ? p.prof : NetGame.slots[id] && NetGame.slots[id].prof;
}
function shopEquip(id, wid) {
  const prof = profOf(id); if (!prof || !prof.owned.includes(wid)) return;
  prof.equipped = wid;
  const p = playerOf(id); if (p) p.weapon = wid;
  if (id === 0 || !Net.isHost) Sound.play('swap');
  writeSave(); renderShop();
}
function shopBuy(id, wp) {
  const prof = profOf(id);
  if (!prof || prof.coins < wp.price || prof.owned.includes(wp.id)) { if (!Net.isHost || id === 0) Sound.play('nope'); return; }
  prof.coins -= wp.price; prof.owned.push(wp.id);
  Sound.play('buy');
  shopEquip(id, wp.id);
}
// Sell a gun back for coins. You can't sell the starter pistol.
function shopSell(id, wp) {
  const prof = profOf(id);
  if (!prof || !wp.price || !prof.owned.includes(wp.id)) { if (!Net.isHost || id === 0) Sound.play('nope'); return; }
  prof.coins += Math.round(wp.price * SELL_BACK);
  prof.owned = prof.owned.filter(w => w !== wp.id);
  Sound.play('coin');
  if (prof.equipped === wp.id) shopEquip(id, 'pistol');
  else { writeSave(); renderShop(); }
}
// Armor: buy (and put it on), wear one you own, or sell it back.
function gearChanged(id) { const p = playerOf(id); if (p) applyGear(p); writeSave(); renderShop(); }
function shopArmor(id, kind, aid) {
  const prof = profOf(id), a = ARMOR_MAP[aid];
  const nope = () => { if (!Net.isHost || id === 0) Sound.play('nope'); };
  if (!prof || !a) return nope();
  prof.armors = prof.armors || [];
  if (kind === 'buy') {
    if (prof.coins < a.price || prof.armors.includes(aid)) return nope();
    prof.coins -= a.price; prof.armors.push(aid); prof.armor = aid; Sound.play('buy');
  } else if (kind === 'wear') {
    if (!prof.armors.includes(aid)) return nope();
    prof.armor = aid; Sound.play('swap');
  } else if (kind === 'sell') {
    if (!prof.armors.includes(aid)) return nope();
    prof.coins += Math.round(a.price * SELL_BACK); prof.armors = prof.armors.filter(x => x !== aid);
    if (prof.armor === aid) {   // put on the best set you still have
      const left = ARMORS.filter(x => prof.armors.includes(x.id));
      prof.armor = left.length ? left[left.length - 1].id : '';
    }
    Sound.play('coin');
  }
  gearChanged(id);
}
// A bigger health bar, for good.
function shopBoost(id) {
  const prof = profOf(id), next = prof && HEALTH_BOOSTS[prof.boost || 0];
  if (!next || prof.coins < next.price) { if (!Net.isHost || id === 0) Sound.play('nope'); return; }
  prof.coins -= next.price; prof.boost = (prof.boost || 0) + 1;
  Sound.play('levelup');
  gearChanged(id);
}
function shopMedkit(id) {
  const prof = profOf(id), p = playerOf(id);
  if (!prof || !p || prof.coins < MEDKIT.price || p.hp >= p.maxHp || G.state !== 'day') { if (!Net.isHost || id === 0) Sound.play('nope'); return; }
  prof.coins -= MEDKIT.price; p.hp = Math.min(p.maxHp, p.hp + MEDKIT.heal);
  Sound.play('heal'); writeSave(); renderShop();
}
// Grenades: buy one more (and throw that kind next), or pick which kind to throw.
function shopNade(id, kind, nid) {
  const prof = profOf(id), T = NADE_MAP[nid];
  const nope = () => { if (!Net.isHost || id === 0) Sound.play('nope'); };
  if (!prof || !T) return nope();
  prof.nades = cleanNades(prof.nades);
  const have = prof.nades[nid];
  if (kind === 'buy') {
    if (prof.coins < T.price || have >= T.max) return nope();
    prof.coins -= T.price; prof.nades[nid] = have + 1; prof.nade = nid; Sound.play('buy');
  } else {
    if (!have) return nope();
    prof.nade = nid; Sound.play('swap');
  }
  writeSave(); renderShop();
}
// A click in the shop: Wi-Fi guests ask the host, everyone else does it right here.
// kind: buy equip sell medkit (guns) · armorBuy armorWear armorSell (thing = an armor set) · boost · nadeBuy nadePick (thing = a grenade)
function shopAct(kind, id, thing) {
  if (Net.isGuest) { Net.send({ t: kind, w: thing && thing.id }, 'host', true); Sound.play('click'); return; }
  if (kind === 'buy') shopBuy(id, thing); else if (kind === 'equip') shopEquip(id, thing.id); else if (kind === 'sell') shopSell(id, thing);
  else if (kind === 'armorBuy') shopArmor(id, 'buy', thing.id); else if (kind === 'armorWear') shopArmor(id, 'wear', thing.id); else if (kind === 'armorSell') shopArmor(id, 'sell', thing.id);
  else if (kind === 'nadeBuy') shopNade(id, 'buy', thing.id); else if (kind === 'nadePick') shopNade(id, 'pick', thing.id);
  else if (kind === 'boost') shopBoost(id); else shopMedkit(id);
}
function shopView() {
  const data = Net.isGuest ? NetGame.shopData || {} : { next: G.next, ready: Net.isHost ? NetGame.readyIds() : [] };
  if (dayShop()) data.next = { level: G.levelIndex, wave: G.waveIndex, day: true };
  else if (G.shopNight) data.next = { level: G.levelIndex, wave: G.waveIndex, night: true };
  let people;
  if (Net.active) {
    const me = Net.isHost ? 0 : Net.id;
    people = G.players.map(p => ({ id: p.id, tag: p.look.tag, coins: p.prof.coins, owned: p.prof.owned.slice(), weapon: p.weapon, hp: Math.ceil(p.hp), maxHp: p.maxHp, inRun: true, mine: p.id === me,
      armors: (p.prof.armors || []).slice(), armor: p.armorId || '', boost: p.prof.boost || 0, nades: cleanNades(p.prof.nades), nade: p.prof.nade }));
  } else {
    people = profs().map((prof, i) => {
      const p = G.players[i];
      return { id: i, tag: LOOKS[i].tag, coins: prof.coins, owned: prof.owned.slice(), weapon: p ? p.weapon : prof.equipped, hp: p ? Math.ceil(p.hp) : maxHpOf(prof), maxHp: p ? p.maxHp : maxHpOf(prof), inRun: !!p, mine: true,
        armors: (prof.armors || []).slice(), armor: armorOf(prof) ? prof.armor : '', boost: prof.boost || 0, nades: cleanNades(prof.nades), nade: prof.nade };
    });
  }
  return { next: data.next || { level: G.levelIndex, wave: 0 }, ready: data.ready || [], people, guests: Net.isHost ? NetGame.guestSlots().length : 0, myReady: NetGame.ready, role: Net.role };
}
const statBar = (label, v, col) => `<div class="stat"><span>${label}</span><i style="--v:${Math.round(clamp(v, 0.04, 1) * 100)}%;--c:${col}"></i></div>`;
function renderShop(quiet = false) {
  const v = shopView(), key = JSON.stringify(v);
  if (quiet && key === renderShop.key) return;   // nothing changed: don't rebuild (keeps clicks working)
  renderShop.key = key;
  const n = v.next, L = LEVELS[n.level] || LEVELS[0], many = v.people.length > 1;
  const tagOf = pe => `<span class="ptag p${(pe.id % 4) + 1}">${pe.tag}</span>`;
  $('shopSub').textContent = n.day ? `Day ${n.wave + 1} at ${L.name}. Night ${n.wave + 1}${L.endless ? '' : ` of ${L.waves.length}`} is next.` : n.night ? `Night ${n.wave + 1} at ${L.name}. ${Net.active ? 'The zombies are still coming while you shop!' : 'The night waits while you shop.'}` : `Next up: Fort ${n.level + 1}, ${L.name}`;
  $('shopWallets').innerHTML = v.people.map(pe => `<div class="wallet${pe.mine && Net.active ? ' me' : ''}">${many ? tagOf(pe) : ''}<i class="coin"></i>${pe.coins}</div>`).join('');
  const mine = v.people.filter(pe => pe.mine);
  const grid = $('shopGrid'); grid.innerHTML = '';
  const section = (title, sub) => { const h = document.createElement('div'); h.className = 'shopsec'; h.innerHTML = `${title}<span>${sub}</span>`; grid.appendChild(h); };
  const price = n => `<span class="price"><i class="coin"></i>${n}</span>`;
  const card = (cls, img, name, priceHtml, desc, extra = '') => {
    const el = document.createElement('div'); el.className = 'card' + cls;
    el.innerHTML = `<img src="${img}" alt=""><div class="cname">${name}${priceHtml}</div><div class="cdesc">${desc}</div>${extra}`;
    grid.appendChild(el); return el;
  };
  const owners = (el, list, has, uses, word) => {   // which teammates already have this
    const others = v.people.filter(pe => !pe.mine && has(pe));
    if (!others.length) return;
    const o = document.createElement('div'); o.className = 'owners';
    o.innerHTML = others.map(pe => tagOf(pe) + (uses(pe) ? '✓ ' : ' ')).join('') + (others.length === 1 ? word[0] : word[1]);
    el.appendChild(o);
  };
  // one row of buttons: each of "my" players gets their own (2 players on one computer = 2 sets)
  const buttons = (el, make) => {
    const row = document.createElement('div'); row.className = 'buyrow';
    for (const pe of mine) {
      const tag = many && mine.length > 1 ? pe.tag + ' ' : '';
      for (const b of make(pe, tag)) { if (many) b.classList.add('p' + ((pe.id % 4) + 1)); row.appendChild(b); }
    }
    el.appendChild(row);
  };
  const need = (pe, cost, tag, label, act) => {
    const short = pe.coins < cost;
    return button(short ? `${tag}NEED ${cost - pe.coins} MORE` : `${tag}${label}`, 'small gold', act, short);
  };
  const sell = (tag, n, act) => button(`${tag}SELL +${Math.round(n * SELL_BACK)}`, 'small sell', act);

  section('Guns', 'Changed your mind? Sell a gun back and get all your coins back.');
  for (const wp of WEAPONS) {
    const el = card(mine.some(pe => pe.weapon === wp.id) ? ' equipped' : '', ICON_URL[wp.id], wp.name, wp.price ? price(wp.price) : '<span class="price free">STARTER</span>', wp.desc,
      `<div class="stats">${statBar('Damage', Math.sqrt(wp.dmg * wp.pellets / 300), '#ff7a59')}${statBar('Speed', Math.sqrt(1 / wp.cd / 33), '#5ab0ff')}${statBar('Range', wRange(wp) / 1500, '#7CFC4A')}</div>`);
    owners(el, v.people, pe => pe.owned.includes(wp.id), pe => pe.weapon === wp.id, ['has it', 'have it']);
    buttons(el, (pe, tag) => {
      if (!pe.owned.includes(wp.id)) return [need(pe, wp.price, tag, 'BUY', () => shopAct('buy', pe.id, wp))];
      const first = pe.weapon === wp.id ? button(`${tag}✓ EQUIPPED`, 'small eq', () => {}, true) : button(`${tag}EQUIP`, 'small alt', () => shopAct('equip', pe.id, wp));
      return wp.price ? [first, sell(tag, wp.price, () => shopAct('sell', pe.id, wp))] : [first];
    });
  }

  section('Grenades', `Throw with ${IS_TOUCH ? 'the grenade button' : 'G or right-click'}. A direct hit blows up right away. One that lands bounces, sticks to a zombie and blows up!`);
  for (const T of NADES) {
    const counts = mine.map(pe => `${many && mine.length > 1 ? tagOf(pe) : ''}${pe.nades[T.id]} of ${T.max}`).join(' ');
    const el = card(mine.some(pe => pe.nade === T.id && pe.nades[T.id] > 0) ? ' equipped' : '', NADE_URL[T.id], T.name, price(T.price), T.desc,
      `<div class="stats">${statBar('Damage', Math.sqrt(T.power / 500), '#ff7a59')}${statBar('Blast', T.radius / 180, '#ffd23f')}</div><div class="owners">You have ${counts}</div>`);
    buttons(el, (pe, tag) => {
      const have = pe.nades[T.id];
      const buy = have >= T.max ? button(`${tag}FULL`, 'small eq', () => {}, true) : need(pe, T.price, tag, 'BUY 1', () => shopAct('nadeBuy', pe.id, T));
      if (!have) return [buy];
      return [buy, pe.nade === T.id ? button(`${tag}✓ THROWING`, 'small eq', () => {}, true) : button(`${tag}THROW THIS`, 'small alt', () => shopAct('nadePick', pe.id, T))];
    });
  }

  section('Armor', 'Your blue ARMOR bar takes the hits before your health does. It is repaired every wave.');
  for (const a of ARMORS) {
    const el = card(mine.some(pe => pe.armor === a.id) ? ' equipped' : '', ARMOR_URL[a.id], a.name, price(a.price), a.desc,
      `<div class="stats">${statBar('Armor', a.armor / 250, '#8fd4ff')}</div>`);
    owners(el, v.people, pe => (pe.armors || []).includes(a.id), pe => pe.armor === a.id, ['has it', 'have it']);
    buttons(el, (pe, tag) => {
      if (!(pe.armors || []).includes(a.id)) return [need(pe, a.price, tag, 'BUY', () => shopAct('armorBuy', pe.id, a))];
      const first = pe.armor === a.id ? button(`${tag}✓ WEARING`, 'small eq', () => {}, true) : button(`${tag}WEAR`, 'small alt', () => shopAct('armorWear', pe.id, a));
      return [first, sell(tag, a.price, () => shopAct('armorSell', pe.id, a))];
    });
  }

  section('Health', 'Make your health bar bigger for good, or patch yourself up between waves.');
  {   // health boost: 100 -> 200 -> 300 health
    const me1 = mine[0], next = HEALTH_BOOSTS[me1 ? me1.boost : 0], from = me1 ? maxHpOf({ boost: me1.boost }) : 100;
    const el = card('', BOOST_URL, next ? next.name : 'Health Boost', next ? price(next.price) : '<span class="price free">MAXED</span>',
      next ? `Your health bar grows from ${from} to ${next.maxHp}, for good. ${me1 && me1.boost === 0 ? `Then ${HEALTH_BOOSTS[1].name} (${HEALTH_BOOSTS[1].maxHp}) for ${HEALTH_BOOSTS[1].price}.` : ''}` : `You have the biggest health bar there is: ${from}!`,
      `<div class="stats">${statBar('Health', from / 300, '#5ee06a')}</div>`);
    buttons(el, (pe, tag) => {
      const nb = HEALTH_BOOSTS[pe.boost];
      if (!nb) return [button(`${tag}✓ ${maxHpOf({ boost: pe.boost })} HEALTH`, 'small eq', () => {}, true)];
      return [need(pe, nb.price, tag, `BUY (${nb.maxHp} HEALTH)`, () => shopAct('boost', pe.id))];
    });
  }
  {   // med kit: heal up between waves
    const el = card('', MEDKIT_URL, 'Med Kit', price(MEDKIT.price), `Heals ${MEDKIT.heal} health right now. You get full health at the start of every level anyway.`);
    buttons(el, (pe, tag) => {
      const usable = !!(n.day || n.night) && pe.inRun && pe.hp < pe.maxHp;
      const label = !usable ? `${tag}FULL HEALTH` : pe.coins < MEDKIT.price ? `${tag}NEED ${MEDKIT.price - pe.coins} MORE` : `${tag}HEAL (${pe.hp} HP)`;
      return [button(label, 'small gold', () => shopAct('medkit', pe.id), !usable || pe.coins < MEDKIT.price)];
    });
  }
  // Back to the fort (in the day), or play (from the title)
  const inFort = n.day || n.night, go = n.night ? '◀ BACK TO THE NIGHT' : n.day ? '◀ BACK TO THE FORT' : `PLAY FORT ${n.level + 1}: ${L.name.toUpperCase()} ▶`;
  $('startBtn').style.display = Net.isGuest && !inFort ? 'none' : '';
  $('readyBtn').style.display = Net.isGuest && !inFort ? '' : 'none';
  $('startBtn').textContent = go;
  $('readyBtn').textContent = v.myReady ? '✓ READY!' : "I'M READY";
  $('readyBtn').classList.toggle('gold', !v.myReady);
  $('shopNote').textContent = n.day ? 'The fort keeps going behind the shop. Go back to build, then start the night.' : '';
  $('shopMenuBtn').style.display = inFort ? 'none' : '';
  $('shopMenuBtn').textContent = menuLabel();
}

// The bar at the bottom in the day: BUILD, GUN SHOP and START NIGHT (or I'M READY for Wi-Fi friends).
function renderDaybar() {
  const show = G.state === 'day' && !G.uiLock && G.players.length > 0;
  $('daybar').classList.toggle('show', show);
  if (!show) return;
  const tip = dayTip();
  if (tip !== renderDaybar.tip) { renderDaybar.tip = tip; $('dbTip').textContent = 'TIP: ' + tip; }
  const guests = Net.isHost ? NetGame.guestSlots().length : 0, ready = Net.isHost ? NetGame.readyIds().length : 0;
  const key = [G.waveIndex, Net.role, NetGame.ready, guests, ready].join('|');
  if (key === renderDaybar.key) return;
  renderDaybar.key = key;
  $('dbStart').style.display = Net.isGuest ? 'none' : '';
  $('dbReady').style.display = Net.isGuest ? '' : 'none';
  $('dbStart').textContent = `START NIGHT ${G.waveIndex + 1} ▶`;
  $('dbReady').textContent = NetGame.ready ? '✓ READY!' : "I'M READY";
  $('dbReady').classList.toggle('gold', !NetGame.ready);
  $('dbInfo').textContent = Net.isHost && guests ? `${ready} of ${guests} friend${guests === 1 ? '' : 's'} ready` : Net.isGuest ? 'The host starts the night.' : '';
}

// ---- Pause, game over, winning --------------------------------------------
function pauseGame() {
  if (Net.active) { if (PLAYING.includes(G.state)) openNetMenu(); return; }   // Wi-Fi games never pause
  if (G.state !== 'playing' && G.state !== 'cleared' && G.state !== 'day') return;
  G.pausedFrom = G.state; setState('paused'); writeSave(); showOverlay('pause');
}
function resumeGame() { if (G.state !== 'paused') return; setState(G.pausedFrom); hideOverlays(); }
function openNetMenu() {
  $('nmEnd').style.display = Net.isHost ? '' : 'none';
  $('nmLobby').textContent = menuLabel();
  showOverlay('netmenu');
}
function showGameOver() {
  G.talk = null;   // (the radio stops: js/story.js)
  if (!Net.isGuest) { setState('over'); writeSave(); }
  const L = G.level || LEVELS[0];
  $('oWave').textContent = L.endless ? `${G.waveIndex + 1}` : `${G.waveIndex + 1}/${L.waves.length}`;
  $('oKills').textContent = (G.run && G.run.kills) || 0;
  $('oCoins').innerHTML = G.players.map(p => `${tagHtml(p)}${(G.run && G.run.coins[p.id]) || 0}`).join(' ');
  if (L.endless) {   // the end of an Endless Survival run (v0.28): onto your scoreboard (a Wi-Fi guest's own, on its device)
    const d = clamp(Math.floor(+G.diff || 0), 0, 2), n = G.waveIndex, isNew = G.state === 'over' && recordBest(d, n, (G.run && G.run.kills) || 0), b = bestOf(d);
    $('oLevel').textContent = `Endless Survival on ${DIFFS[d].name}: you held ${n} night${n === 1 ? '' : 's'}! ${isNew ? 'A NEW BEST!' : `Your best: ${b[0]} night${b[0] === 1 ? '' : 's'}.`} Every coin spent on the fort came back: ${Net.isGuest ? 'the host can' : 'you can'} start again from night 1.`;
  } else $('oLevel').textContent = `${L.name}, night ${G.waveIndex + 1}. ${Net.active ? 'Everyone keeps' : 'You keep'} every coin you grabbed, and your fort is still standing: fix it up and try again!`;
  $('againBtn').textContent = L.endless ? 'START AGAIN FROM NIGHT 1' : 'TRY THAT NIGHT AGAIN';
  $('againBtn').style.display = Net.isGuest ? 'none' : '';
  $('oWait').style.display = Net.isGuest ? '' : 'none';
  $('oMenuBtn').textContent = menuLabel();
  showOverlay('over');
}
function showWin() {
  if (!Net.isGuest) { setState('win'); writeSave(); }
  const people = Net.active ? G.players.map(p => [tagHtml(p), p.prof.coins]) : profs().map((p, i) => [pTag(i), p.coins]);
  $('wCoins').innerHTML = people.map(([t, c]) => `<span>${t}<i class="coin"></i><b>${c}</b></span>`).join('');
  const L = G.level || LEVELS[0], next = LEVELS[G.levelIndex + 1];
  $('wText').textContent = L.finale ? `You held THE SUPER FORTRESS! Tens of thousands of zombies came, and you won. The journey is done: you beat Jacob's Zombie Fortress!`
    : next ? `You held ${L.name} for all ${L.waves.length} nights! ${next.name} is open now.` : `You held ${L.name} for all ${L.waves.length} nights, and every fort so far! More forts are coming...`;
  const m = medalOf(G.levelIndex), md = MEDALS[m];   // your medal here (v0.27; a guest's own, from its save)
  $('wMedal').innerHTML = m ? `<span class="medal m${m}">${md.icon}</span> ${G.medalNew ? `<b>${md.name} MEDAL!</b>` : `Your medal here: <b>${md.name}</b>.`} ${m < 3 ? `Hold it on ${DIFFS[m].name} for ${MEDALS[m + 1].name}!` : 'The best there is!'}${!Net.isGuest && G.medalDiff < G.diff ? ` (Part of this fort was played on ${DIFFS[G.medalDiff].name}: start it fresh on ${DIFFS[G.diff].name} for its medal.)` : ''}` : '';
  $('wNext').style.display = next && !Net.isGuest ? '' : 'none';
  if (next) $('wNext').textContent = next.endless ? 'PLAY ENDLESS SURVIVAL ▶' : `NEXT FORT: ${next.name.toUpperCase()} ▶`;
  $('wMenuBtn').textContent = menuLabel();
  $('wWait').style.display = Net.isGuest ? '' : 'none';
  showOverlay('win');
}
// Wi-Fi guests unlock the levels they beat with their friends too.
function markBeaten(i, m = 1) {
  save.unlocked = Math.max(save.unlocked, Math.min(LEVELS.length, i + 2));
  if (!save.beaten.includes(i)) save.beaten.push(i);
  if (awardMedal(i, m) && i === G.levelIndex) { G.medalNew = m; medalBanner(i, m); }   // (and its medal, v0.27)
  writeSave();
}

// Buttons that are always on the page.
document.querySelectorAll('#modeRow button').forEach(b => b.addEventListener('click', () => {
  blurAll(); Sound.init(); Sound.play('click');
  titleMode = b.dataset.n;
  if (titleMode !== 'net') { save.numPlayers = +titleMode; writeSave(); }
  $('netErr').textContent = '';
  renderTitle();
}));
document.querySelectorAll('#diffRow button').forEach(b => b.addEventListener('click', () => {
  blurAll(); Sound.init(); Sound.play('click');
  save.diff = clamp(+b.dataset.d || 0, 0, DIFFS.length - 1); writeSave();
  renderTitle();
}));
document.querySelectorAll('#viewRow button').forEach(b => b.addEventListener('click', () => {
  blurAll(); Sound.init(); Sound.play('click');
  save.view = clamp(+b.dataset.v || 0, 0, VIEWS.length - 1); writeSave(); applyView();
  renderTitle();
}));
const wire = (id, fn) => $(id).addEventListener('click', () => { blurAll(); Sound.init(); fn(); });
wire('tShopBtn', () => openShop({ level: save.unlocked - 1, wave: 0 }));
wire('dbBuild', () => { if (G.state === 'day') openBuild(nearestPad()); });
wire('dbHelp', () => { if (G.state === 'day') openHowto(); });
wire('howtoOk', closeHowto);
wire('dbShop', () => { if (G.state === 'day') openDayShop(); });
wire('dbStart', startNight);
wire('dbReady', () => { NetGame.ready = !NetGame.ready; Net.send({ t: 'ready', v: NetGame.ready }, 'host', true); renderDaybar(); });
wire('bClose', closeBuild);
wire('bPrev', () => stepBuild(-1));
wire('bNext', () => stepBuild(1));
wire('wNext', () => { if (LEVELS[G.levelIndex + 1]) startLevel(G.levelIndex + 1); });
// ---- Save codes: move your coins, guns and levels to another browser or device ----------------------
// The code is ZS1- and the save as JSON in base64 (letters, numbers, - and _). A pasted code is someone else's
// text, so it goes through loadSave (js/util.js), which checks every field exactly like a save from this browser.
const SAVE_CODE_MAX = 20000;
function makeSaveCode() {
  const keep = { players: save.players, unlocked: save.unlocked, beaten: save.beaten, medals: save.medals, best: save.best, numPlayers: save.numPlayers, fort: save.fort, gifts: save.gifts, v: save.v };
  const bytes = new TextEncoder().encode(JSON.stringify(keep));   // as UTF-8, so any letter in a save can't break the code
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  return 'ZF1-' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function readSaveCode(text) {   // the save inside a code, or null if it isn't one
  const code = String(text || '').replace(/\s+/g, '');
  const m = code.length <= SAVE_CODE_MAX && /^ZF1-([A-Za-z0-9_\-+/]+=*)$/.exec(code);   // (plain base64 with + / = works too)
  if (!m) return null;
  try {
    const bin = atob(m[1].replace(/=+$/, '').replace(/-/g, '+').replace(/_/g, '/'));
    const s = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, ch => ch.charCodeAt(0))));
    return s && typeof s === 'object' && !Array.isArray(s) && Array.isArray(s.players) ? s : null;
  } catch (e) { return null; }
}
function useSaveCode(s) {
  const muted = save.muted;
  Object.assign(save, { players: [newProfile(), newProfile()], unlocked: 1, beaten: [], medals: [], best: [], numPlayers: 1, fort: null, gifts: [], v: SAVE_V });
  loadSave(s);
  save.players = save.players.map(cleanProfile);   // the same checks as a Wi-Fi friend's save (js/netgame.js): real guns and armor only, coins up to 999,999...
  save.unlocked = clamp(save.unlocked, 1, LEVELS.length); save.beaten = [...new Set(save.beaten.filter(i => i >= 0 && i < LEVELS.length))]; openAfterBeaten();
  save.muted = muted;
  writeSave();
}
let scArmedUntil = 0;
function openSaveCode() {
  $('scMine').value = makeSaveCode(); $('scPaste').value = ''; scMsg('');
  scArmedUntil = 0; $('scLoad').textContent = 'LOAD THIS SAVE';
  showOverlay('savecode');
}
function scMsg(text, bad = false) { $('scMsg').textContent = text; $('scMsg').classList.toggle('bad', bad); }
wire('saveCodeBtn', openSaveCode);
wire('scBack', () => { scArmedUntil = 0; toTitle(); });
wire('scCopy', () => {
  const box = $('scMine'), done = () => scMsg('Copied! Now paste it on the other device: Move my progress, then LOAD THIS SAVE.');
  const select = () => { box.focus(); box.select(); box.setSelectionRange(0, box.value.length); scMsg('Your code is selected: copy it (Cmd+C, Ctrl+C, or press and hold on a phone).'); };
  try { navigator.clipboard.writeText(box.value).then(done, select); } catch (e) { select(); }
});
wire('scLoad', () => {
  const s = readSaveCode($('scPaste').value);
  if (!s) { scArmedUntil = 0; $('scLoad').textContent = 'LOAD THIS SAVE'; scMsg("That isn't a save code. It starts with ZF1- : copy the whole code and paste it here.", true); return; }
  if (performance.now() > scArmedUntil) {   // are you sure? (pop-up boxes don't work in the Claude Artifact)
    scArmedUntil = performance.now() + 4000; $('scLoad').textContent = 'PRESS AGAIN: REPLACE MY PROGRESS HERE';
    scMsg('This replaces the coins, guns and levels in this browser.');
    setTimeout(() => { if (performance.now() >= scArmedUntil) $('scLoad').textContent = 'LOAD THIS SAVE'; }, 4100);
    return;
  }
  scArmedUntil = 0; $('scLoad').textContent = 'LOAD THIS SAVE';
  useSaveCode(s);
  $('scMine').value = makeSaveCode(); $('scPaste').value = '';
  scMsg(`Loaded! ${save.players[0].coins} coins, ${save.players[0].owned.length} guns, ${save.unlocked} of ${LEVELS.length} forts open.`);
  Sound.play('levelup');
});

// Reset asks "are you sure?" on the page itself (press twice), because pop-up boxes don't work in the Claude Artifact.
let resetArmedUntil = 0;
function disarmReset() { resetArmedUntil = 0; $('resetBtn').textContent = 'Reset progress'; $('resetBtn').classList.remove('armed'); }
wire('resetBtn', () => {
  if (performance.now() < resetArmedUntil) { disarmReset(); resetSave(); toTitle(); return; }
  resetArmedUntil = performance.now() + 4000;
  $('resetBtn').textContent = 'Press again to erase all coins, guns and levels';
  $('resetBtn').classList.add('armed');
  setTimeout(() => { if (resetArmedUntil && performance.now() >= resetArmedUntil) disarmReset(); }, 4100);
});
wire('hostBtn', hostGame);
wire('joinBtn', joinGame);
wire('lLeave', () => leaveWifi());
wire('startBtn', startFromShop);
wire('readyBtn', () => { NetGame.ready = !NetGame.ready; Net.send({ t: 'ready', v: NetGame.ready }, 'host', true); renderShop(); });
wire('shopMenuBtn', menuAction);
wire('resumeBtn', resumeGame);
wire('pauseShopBtn', openNightShop);
wire('nmShop', () => { if (PLAYING.includes(G.state) && G.state !== 'day') openNightShop(); else if (G.state === 'day') openDayShop(); else hideOverlays(); });
wire('restartBtn', () => startLevel(G.levelIndex));   // back to the day before this night, with your fort
wire('quitBtn', toTitle);
wire('againBtn', () => startLevel(G.levelIndex));
wire('oMenuBtn', menuAction);
wire('wMenuBtn', menuAction);
wire('nmBack', hideOverlays);
wire('nmLobby', menuAction);
wire('nmEnd', () => leaveWifi());
$('joinCode').addEventListener('input', e => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });

// ---- Game loop ------------------------------------------------------------
// A Wi-Fi host must keep running even when its window is hidden or covered (browsers stop
// animating hidden tabs), so a tiny background timer keeps the game ticking.
let lastTick = performance.now(), rafPending = false, ticker = null;
function step(dt) {
  G.t += dt;
  if (Net.isGuest) NetGame.guestTick(dt);
  else if (PLAYING.includes(G.state)) update(dt);
  else if (G.state === 'map') updateJourney(dt);       // the journey map between forts (js/story.js)
  else if (G.state === 'credits') updateCredits(dt);   // the end of the story (js/story.js)
  else if (G.state === 'title' || G.state === 'lobby') {
    const mid = G.fort ? G.fort.gen.x : G.level.worldW / 2;   // the camera drifts slowly along the fort
    G.camX = clamp(mid - VW / 2 + Math.sin(G.t * 0.08) * 520, 0, Math.max(0, G.level.worldW - VW));
    for (const c of G.coins) { c.spin += dt * 6; if (c.float) c.y = c.baseY + Math.sin(G.t * 3 + c.x * 0.05) * 3; }
    updateFX(dt);
  }
  if (G.talk && !TALK_WAIT.some(id => $(id).classList.contains('show'))) updateTalk(dt);   // the radio talk (js/story.js; a guest's comes from the host, this just types it out)
  if (Net.isHost) NetGame.hostTick(dt);
}
function tick(now) {
  // Slow frames (or the background timer) are caught up in small steps so the game never runs in slow motion.
  const elapsed = Math.min(0.1, Math.max(0, (now - lastTick) / 1000)); lastTick = now;
  const steps = Math.max(1, Math.ceil(elapsed / 0.034));
  pollPads();   // game controllers (js/gamepad.js)
  for (let i = 0; i < steps; i++) step(elapsed / steps);
  render();
  Sound.endFrame();
  $('touch').classList.toggle('show', IS_TOUCH && (G.numPlayers === 1 || Net.active) && (G.state === 'playing' || G.state === 'cleared' || G.state === 'day'));
  G.uiLock = !!document.querySelector('.overlay.show');   // a menu is open: your keys don't walk you around behind it
  renderDaybar();
  if (IS_TOUCH) updateTouchNade();
  document.body.classList.toggle('ingame', PLAYING.includes(G.state));
  document.body.classList.toggle('lasso', !!(G.level && G.level.lasso && PLAYING.includes(G.state)));   // Texas: the LASSO button (v0.38)
}
function updateTouchNade() {
  const p = Net.isGuest ? G.players.find(q => q.id === Net.id) : G.players[0];
  if (!p) return;
  const id = NADE_MAP[p.prof.nade] ? p.prof.nade : 'frag', n = nadeCount(p.prof, id), key = id + n;
  if (key === updateTouchNade.key) return;
  updateTouchNade.key = key;
  picBackground($('tNadeImg'), NADE_SQ[id]);   // (a canvas copy in Safari from a file, v0.46)
  $('tNadeN').textContent = n;
  $('tNadeType').textContent = NADE_MAP[id].short;
  $('tNade').classList.toggle('empty', !n);
}
function loop(now) { rafPending = false; try { tick(now); } finally { schedule(); } }   // one bad frame must never stop the game for good
function schedule() { if (!rafPending) { rafPending = true; requestAnimationFrame(loop); } }
function startHostTicker() {
  if (ticker) return;
  try {
    ticker = new Worker(URL.createObjectURL(new Blob(['setInterval(function () { postMessage(0); }, 16);'], { type: 'text/javascript' })));
    ticker.onmessage = () => { const now = performance.now(); if (now - lastTick > 40) tick(now); };
  } catch (e) { ticker = null; }
}
function stopHostTicker() { if (ticker) { ticker.terminate(); ticker = null; } }
// The public web page can be put on a phone's home screen and played with no internet: manifest.webmanifest
// (the name and icons/ for the home screen) and sw.js (keeps a copy of the game's files). Only on a public
// website (https), opened directly: not inside a frame (the Claude Artifact, itch.io), not on the home Wi-Fi share
// (which only serves index.html, css/ and js/) and not in a double-clicked copy. The links are added here,
// not in index.html, so those other places never ask for files they don't have.
function setupApp() {
  if (location.protocol !== 'https:' || !Net.onPublicWebsite() || window.top !== window || !('serviceWorker' in navigator)) return;
  const add = (tag, attrs) => document.head.appendChild(Object.assign(document.createElement(tag), attrs));
  add('link', { rel: 'manifest', href: 'manifest.webmanifest' });
  add('link', { rel: 'icon', href: 'icons/icon-32.png', type: 'image/png' });
  add('link', { rel: 'apple-touch-icon', href: 'icons/apple-touch-icon.png' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'Zombie Fortress' });
  add('meta', { name: 'theme-color', content: '#0b0716' });
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
try { setupApp(); } catch (e) { /* the game works without it */ }
toTitle();
schedule();
