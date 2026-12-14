'use strict';
// Shared constants, helpers, input, save data and world state for JACOB'S ZOMBIE FORTRESS (Part 2 of Jacob's Zombie Survival).

const VERSION = '0.46';            // shown on the title screen; tools/make_release.py names the download after it
const W = 960, H = 540;            // the game is always drawn at 960x540 (16:9), then scaled to fit
// v0.15 VIEW (the owner: "show even more"): the world can be drawn zoomed out (save.view, VIEWS in js/game.js).
// ZOOM = how big the world is drawn (1 = as before), VW = how much of the world fits across the screen, VY0 = the
// highest world y on screen (the ground stays the same height above the bottom edge). The HUD always uses W x H.
// v0.16 Mountain Peak: a level with lift (L.lift) is drawn that much higher on screen, so you can see down the mountain
// below the fort (LIFT = this view's lift in world pixels; VY1 = the lowest world y on screen).
let ZOOM = 1, VW = W, VY0 = 0, VY1 = H, LIFT = 0;
// (On a phone or tablet less: the day bar at the top would cover the towers.)
const wantLift = z => (G.level && G.level.lift ? G.level.lift * (typeof IS_TOUCH !== 'undefined' && IS_TOUCH ? G.level.liftTouch || 0.45 : 1) / z : 0);   // (liftTouch: Appalachian Hollow needs more, or the ravine's bottom is off the screen, v0.35)
function setZoom(z) { ZOOM = z; VW = W / z; LIFT = wantLift(z); VY0 = H - H / z + LIFT; VY1 = VY0 + H / z; }
const mouseWX = () => G.camX + mouse.sx / ZOOM, mouseWY = () => VY0 + mouse.sy / ZOOM;   // where the mouse is in the world
const RES = 2;                     // canvas pixels per game pixel (keeps everything sharp)
const GROUND = 468;                // y of the ground everybody walks on
const GRAV = 1900;                 // gravity, pixels per second per second
// v0.16 THE MOUNTAIN SLOPE (Mountain Peak, L.slope = [x0, x1, drop, bend]): the ground is flat up to x0 (the mountain
// top, where the fort is), then falls away to the right, drop px lower at x1 (and flat past it). bend = how much steeper
// it is at the edge than further down: 1 (left out) = steep at the edge, gentler further down (the Oil Rig's ladder);
// 0 = an even slope all the way down (Mountain Peak since v0.29: the owner found it "a little hard to shoot down", because
// the steep edge hid the climbers from the towers and walls, so their shots hit the snow at the edge).
// Everything that lands, rolls or bounces on the ground asks groundAt(x); in every other fort it's GROUND.
const slopeBend = S => (S[3] === undefined ? 1 : S[3]);
// v0.35 APPALACHIAN HOLLOW's RAVINE (L.ravine = [x0, x1, depth, side]): between the near rim x0 and the far rim x1 the ground
// drops depth px: down a steep side side px wide, along the bottom (a creek), and up the other side. The ROPE BRIDGE over
// it is not ground: it's a platform for the zombies (js/bridge.js), so bullets, grenades and falling things go down into it.
const ravineSide = (R, x) => { const d = Math.min(x - R[0], R[1] - x) / R[3]; return d >= 1 ? 1 : d * d * (3 - 2 * d); };   // 0 at a rim, 1 on the bottom
function groundAt(x) {
  const L = G.level, R = L && L.ravine;
  if (R) return x <= R[0] || x >= R[1] ? GROUND : GROUND + R[2] * ravineSide(R, x);
  const S = L && L.slope;
  if (!S || x <= S[0]) return GROUND;
  const u = Math.min(1, (x - S[0]) / (S[1] - S[0])), b = slopeBend(S);
  return GROUND + S[2] * ((1 - b) * u + b * (1 - (1 - u) * (1 - u)));
}
function slopeAt(x) {   // how steep it is there (how much lower per pixel to the right; 0 on flat ground)
  const L = G.level, R = L && L.ravine;
  if (R) {   // the near side drops away to the right (+), the far side climbs back up (-)
    if (x <= R[0] || x >= R[1]) return 0;
    const a = x - R[0], b = R[1] - x, d = Math.min(a, b) / R[3];
    return d >= 1 ? 0 : (a <= b ? 1 : -1) * R[2] * 6 * d * (1 - d) / R[3];
  }
  const S = L && L.slope;
  if (!S || x <= S[0] || x >= S[1]) return 0;
  const u = (x - S[0]) / (S[1] - S[0]), b = slopeBend(S);
  return S[2] * ((1 - b) + 2 * b * (1 - u)) / (S[1] - S[0]);
}
function slopeX(S, dy) {   // the other way round: where on slope S the ground is dy below the top
  const y = Math.min(1, Math.max(0, dy / S[2])), b = slopeBend(S);
  const u = b > 1e-6 ? ((1 + b) - Math.sqrt(Math.max(0, (1 + b) * (1 + b) - 4 * b * y))) / (2 * b) : y;
  return S[0] + (S[1] - S[0]) * u;
}
const onSlope = x => !!(G.level && (G.level.slope ? x > G.level.slope[0] : G.level.ravine && x > G.level.ravine[0] && x < G.level.ravine[1]));
const onSlopeGround = z => onSlope(z.x) && z.y > groundAt(z.x) - 4;   // standing on the slope itself (not on Appalachian Hollow's rope bridge over it, v0.35)
const roughGround = () => !!(G.level && (G.level.slope || G.level.ravine));   // not flat everywhere (rayGround, clearShot in js/game.js)
const FONT = "'Bungee', 'Arial Black', Impact, sans-serif";
const SPOOKY = "'Creepster', 'Bungee', Impact, sans-serif";

const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const randi = (a, b) => Math.floor(rand(a, b + 1));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const approach = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));
// Stable pseudo-random 0..1 for a number (so scenery doesn't flicker).
const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function angLerp(a, b, t) { const d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * t; }
function shuffle(arr) { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
// Seeded random numbers, so each level's background is the same every time.
function seeded(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16), f = v => clamp(Math.round(v * (1 + amt)), 0, 255);
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// ---- Drawing helpers -----------------------------------------------------
function rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function fillRR(c, x, y, w, h, r, col) { c.fillStyle = col; rr(c, x, y, w, h, r); c.fill(); }
function circle(c, x, y, r, col) { if (col) c.fillStyle = col; c.beginPath(); c.arc(x, y, Math.max(0, r), 0, Math.PI * 2); c.fill(); }
function poly(c, pts, col) {
  if (col) c.fillStyle = col;
  c.beginPath(); c.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath(); c.fill();
}
function heartPath(c, x, y, s) { // x,y = top middle, s = size
  c.beginPath(); c.moveTo(x, y + s * 0.3);
  c.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  c.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.75, x, y + s);
  c.bezierCurveTo(x, y + s * 0.75, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  c.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  c.closePath();
}
function text(c, str, x, y, o = {}) {
  c.font = `${o.size || 16}px ${o.font || FONT}`;
  c.textAlign = o.align || 'center'; c.textBaseline = o.base || 'middle';
  if (o.stroke) { c.lineJoin = 'round'; c.lineWidth = o.lw || 4; c.strokeStyle = o.stroke; c.strokeText(str, x, y); }
  c.fillStyle = o.color || '#fff'; c.fillText(str, x, y);
}
function drawCoin(c, x, y, r, squash = 1, big = false) {
  c.save(); c.translate(x, y); c.scale(Math.max(0.15, squash), 1);
  circle(c, 0, 0, r, '#b07c12');
  circle(c, 0, 0, r - 1.5, big ? '#ffe36b' : '#ffcf3a');
  c.fillStyle = '#d59f1c'; c.fillRect(-r * 0.16, -r * 0.5, r * 0.32, r);
  circle(c, -r * 0.35, -r * 0.35, r * 0.24, '#fff6c8');
  c.restore();
}

// ---- Input (filled in by game.js) ----------------------------------------
const keys = {};
const mouse = { sx: W / 2, sy: H / 2, down: false, id: null };
const touch = { left: false, right: false, down: false, jump: false, fire: false };
// Which keys each player uses. Solo can use either set; in 2 players P1 is WASD and P2 is the arrows.
// nade = throw a grenade, ntype = switch grenade kind. 'rshift' is the right Shift key (see keyName in game.js).
const CONTROLS = {
  solo: { left: ['a', 'arrowleft'], right: ['d', 'arrowright'], jump: ['w', 'arrowup'], down: ['s', 'arrowdown'], fire: [' ', 'j', 'f'], prev: ['q'], next: ['e'], nade: ['g'], ntype: ['r'], lasso: ['c', 'l'], mouse: true, touch: true, slots: true },
  p1: { left: ['a'], right: ['d'], jump: ['w'], down: ['s'], fire: ['f', ' '], prev: ['q'], next: ['e'], nade: ['g'], ntype: ['r'], lasso: ['c'], mouse: true, slots: true },
  p2: { left: ['arrowleft'], right: ['arrowright'], jump: ['arrowup'], down: ['arrowdown'], fire: ['enter', '/'], prev: [','], next: ['.'], nade: ['rshift'], ntype: ["'"], lasso: ['l'] },
  remote: { left: [], right: [], jump: [], down: [], fire: [], prev: [], next: [], nade: [], ntype: [], lasso: [] },   // Wi-Fi players
};
// Game controllers (js/gamepad.js) press pretend keys like 'pad0:jump'. One player can use any controller;
// with two players, controller 1 is player 1 and controller 2 is player 2.
for (const a of ['left', 'right', 'jump', 'down', 'fire', 'prev', 'next', 'nade', 'ntype', 'lasso']) {   // (lasso: Texas, v0.38)
  CONTROLS.solo[a].push(`pad0:${a}`, `pad1:${a}`);
  CONTROLS.p1[a].push(`pad0:${a}`);
  CONTROLS.p2[a].push(`pad1:${a}`);
}
// Wi-Fi players (p.remote) send their buttons over the network instead.
// While a menu is open over the game (the build menu, the shop), your own keys don't walk you around behind it.
const held = (p, action) => (p.remote ? !!p.remote[action] : !G.uiLock && (p.ctrl[action].some(k => keys[k]) || (p.ctrl.touch && touch[action])));

// In a Wi-Fi game the host records every effect and sound so the other screens can replay them.
const Rec = {
  on: false, depth: 0, fx: [], au: [],
  push(kind, name, args) { const list = this[kind]; list.push([name, args]); if (list.length > 400) list.shift(); },
  take() { const out = { fx: this.fx, au: this.au }; this.fx = []; this.au = []; return out; },
};

// ---- World state ---------------------------------------------------------
const G = {
  state: 'title', t: 0, pausedFrom: 'playing', uid: 0,
  numPlayers: 1, players: [],
  levelIndex: 0, level: null, waveIndex: 0, next: null,
  camX: 0, shake: 0, hurtFlash: 0, coinPulse: 0,
  platforms: [], zombies: [], bullets: [], coins: [], particles: [], texts: [], beams: [], nades: [], pools: [], barrels: [], shots: [],
  diggers: [],                // zombies tunnelling under the walls (js/fort.js)
  boulders: [], aval: null, snow: 0,   // Mountain Peak (v0.16): boulders rolling down the slope, the avalanche and the snow building up (js/fort.js)
  fort: null, night: 0, storm: 0, stormNight: false, fp: 1, fpNight: 1, diff: 0, buildFocus: null, hoverPad: -1, uiLock: false,   // the fort, how dark it is (0 day .. 1 night), the build spot being looked at
  queue: [], spawnT: 0, maxAlive: 8, every: 1.4, bossPending: false, bossAt: 0, boss: null,
  collectAll: false, clearT: 0, levelDone: false,
  banner: null, toast: null,
  hitStop: 0, hitStopCd: 0,   // a tiny freeze on big hits (hitStop in js/fx.js)
  run: { kills: 0, coins: 0 }, killGoal: 0,   // killGoal = every zombie this level sends (the kill counter)
};
function setState(s) { G.state = s; }

// Lands a falling thing (player, zombie) on a platform or the ground.
// Platforms are one-way: you jump up through them and land on top.
function land(e) {
  e.onGround = false;
  if (e.vy < 0) return;
  if (!(e.dropT > 0)) {
    for (const p of G.platforms) {
      if (e.prevY <= p.top + 0.5 && e.y >= p.top && e.x > p.x - 6 && e.x < p.x + p.w + 6) {
        e.y = p.top; e.vy = 0; e.onGround = true; e.onPlat = p; return;
      }
    }
  }
  const gy = groundAt(e.x);   // (on a mountain slope it sticks to the ground going downhill too, instead of hopping)
  if (e.y >= gy || (gy > GROUND && e.vy < 300 && e.y > gy - 5)) { e.y = gy; e.vy = 0; e.onGround = true; e.onPlat = null; }
}
function surfaceBelow(x, y) {
  let s = groundAt(x);
  for (const p of G.platforms) if (p.top >= y - 1 && p.top < s && x > p.x - 6 && x < p.x + p.w + 6) s = p.top;
  return s;
}
function drawShadow(c, x, y, w) {
  const s = surfaceBelow(x, y), k = clamp(1 - (s - y) / 220, 0.3, 1);
  c.fillStyle = `rgba(0,0,0,${0.32 * k})`;
  c.beginPath(); c.ellipse(x, s, w * 0.6 * k, 4 * k, 0, 0, Math.PI * 2); c.fill();
}

// ---- Save data (coins, guns and unlocked levels stay between games) ------
// Every player has their own wallet and their own guns.
const SAVE_KEY = 'jacob-zombie-fortress.v1';
const MAX_PLAYERS = 2;
// armors = armor sets you own, armor = the one you wear, boost = how many health boosts you bought (js/gear.js)
// nades = how many grenades of each kind you have, nade = the kind you throw (js/grenades.js). Everyone starts with 3 frags.
const newProfile = () => ({ coins: 0, owned: ['pistol'], equipped: 'pistol', armors: [], armor: '', boost: 0, nades: { frag: 3, he: 0, acid: 0, cryo: 0 }, nade: 'frag' });
// fort = the fort you are building and the next night (js/fort.js, saveFort). gifts = forts where you already found the supply crate.
// v = which order the forts are in (SAVE_V; see loadSave).
const SAVE_V = 17;
const save = { players: [newProfile(), newProfile()], unlocked: 1, beaten: [], medals: [], best: [], muted: false, numPlayers: 1, fort: null, gifts: [], v: SAVE_V };   // medals[fort] = 0 none, 1 bronze, 2 silver, 3 gold (v0.27)
// from = a save someone pasted as a save code (js/game.js, useSaveCode): it gets exactly the same checks as a saved one.
function loadSave(from) {
  try {
    const s = from !== undefined ? from : JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    if (s && typeof s === 'object') {
      if (Array.isArray(s.players)) {
        s.players.slice(0, MAX_PLAYERS).forEach((sp, i) => {
          if (!sp || typeof sp !== 'object') return;
          const p = save.players[i];
          if (Number.isFinite(sp.coins)) p.coins = Math.max(0, Math.floor(sp.coins));
          if (Array.isArray(sp.owned)) p.owned = sp.owned.filter(id => typeof id === 'string');
          if (typeof sp.equipped === 'string') p.equipped = sp.equipped;
          if (Array.isArray(sp.armors)) p.armors = sp.armors.filter(id => typeof id === 'string');
          if (typeof sp.armor === 'string') p.armor = sp.armor;
          if (Number.isFinite(sp.boost)) p.boost = Math.max(0, Math.floor(sp.boost));
          if (sp.nades && typeof sp.nades === 'object') p.nades = sp.nades;   // checked in game.js (cleanNades)
          if (typeof sp.nade === 'string') p.nade = sp.nade;
        });
      }
      if (Number.isFinite(s.unlocked)) save.unlocked = Math.max(1, Math.floor(s.unlocked));
      if (Array.isArray(s.beaten)) save.beaten = s.beaten.filter(Number.isInteger);
      if (Array.isArray(s.gifts)) save.gifts = s.gifts.filter(Number.isInteger).slice(0, 64);
      if (Array.isArray(s.medals)) save.medals = s.medals.slice(0, 64).map(m => Math.min(3, Math.max(0, Math.floor(+m) || 0)));   // (v0.27)
      if (Array.isArray(s.best)) save.best = s.best.slice(0, 3).map(b => (Array.isArray(b) ? [Math.min(9999, Math.max(0, Math.floor(+b[0]) || 0)), Math.min(1e8, Math.max(0, Math.floor(+b[1]) || 0))] : [0, 0]));   // Endless Survival's best runs: [nights, kills] for NORMAL, HARD, INSANE (v0.28)
      // The fort in progress: only the shape is checked here; loadFort (js/fort.js) checks every pad against the level.
      const f = s.fort;
      save.fort = f && typeof f === 'object' && Number.isInteger(f.lv) && f.lv >= 0 && f.lv < 64 && Number.isInteger(f.night) && f.night >= 0 && Array.isArray(f.pads) && f.pads.length <= 64
        ? { lv: f.lv, night: f.night, pads: f.pads.map(cleanPadSave), d: [0, 1, 2].includes(f.d) ? f.d : 0 } : null;   // d: the easiest difficulty played at it so far (its medal, v0.27)
      // A fort put in between moves the later ones along one: v2 = the Forest Fort came in as fort 2 (v0.2),
      // v3 = the Desert Fort as fort 3 (v0.4), v5 = Mountain Peak as fort 5 (v0.16), v6 = the Volcano as fort 5 (v0.17),
      // v7 = the Dam as fort 4 (v0.18), v8 = the Oil Rig as fort 10 (v0.19), v9 = Washington DC as fort 11 (v0.20), v10 = New York
      // as fort 12 (v0.21), v11 = Las Vegas as fort 4 (v0.22), v12 = the Mountain Bunker as fort 9 (v0.31), v13 = Crystal Caverns as fort 11 (v0.32), v14 = Uncle Bo's Roadside Zoo as fort 13 (v0.33), v15 = the Florida Swamp as fort 15 (v0.34), v16 = Appalachian Hollow as fort 16 (v0.35), v17 = Texas Ranch as fort 14 (v0.38). A fort you could already play stays open (and so does the new
      // one before it).
      for (const [v, at] of [[2, 1], [3, 2], [5, 4], [6, 4], [7, 3], [8, 9], [9, 10], [10, 11], [11, 3], [12, 8], [13, 10], [14, 12], [15, 14], [16, 15], [17, 13]]) {
        if (s.v >= v) continue;
        const move = i => (i >= at ? i + 1 : i);
        save.beaten = save.beaten.map(move); save.gifts = save.gifts.map(move);
        if (save.medals.length > at) save.medals.splice(at, 0, 0);   // (medals came in v0.27: a fort put in later has to move them along too)
        if (save.unlocked >= at + 1) save.unlocked += 1;
        if (save.fort) save.fort.lv = move(save.fort.lv);
      }
      // v4 (v0.8): every fort got a new one-sided layout, so a fort in progress can't keep its old buildings. Everyone
      // on this computer gets back what they paid for them; the night you were on is kept.
      if (!(s.v >= 4) && save.fort) {
        for (const pd of save.fort.pads) {
          const paid = pd[2] || {};
          for (const k of ['l0', 'l1']) {
            const n = Math.floor(Math.min(+paid[k] || 0, 1000));
            if (n > 0 && save.players[+k[1]]) save.players[+k[1]].coins = Math.min(999999, save.players[+k[1]].coins + n);
          }
        }
        save.fort.pads = [];
      }
      // v5 (v0.16): the starter is an SMG now and the Scout Carbine (your old starter) costs 50: you keep yours.
      if (!(s.v >= 5)) for (const p of save.players) { if (!p.owned.includes('carbine')) p.owned.push('carbine'); if (p.equipped === 'pistol') p.equipped = 'carbine'; }
      for (const i of save.beaten) if (i >= 0 && i < 64 && !(save.medals[i] > 0)) save.medals[i] = 1;   // forts held before medals came in (v0.27): bronze
      save.medals = Array.from(save.medals, (m, i) => (save.beaten.includes(i) ? m || 1 : 0));   // (only forts you held have one)
      save.v = SAVE_V;
      if (s.numPlayers === 2) save.numPlayers = 2;
      save.muted = !!s.muted;
      save.help = s.help === true;   // they've seen How to hold your fort
      save.diff = [0, 1, 2].includes(s.diff) ? s.diff : 0;   // NORMAL / HARD / INSANE (js/game.js, DIFFS)
      if ([0, 1, 2].includes(s.view)) save.view = s.view;   // CLOSE / WIDE / HUGE (js/game.js, VIEWS; none = the default for this device)
    }
  } catch (e) { /* private mode or broken save: start fresh */ }
  for (const p of save.players) if (!p.owned.includes('pistol')) p.owned.unshift('pistol');   // everyone always has the starter pistol
}
// One saved spot of the fort: [kind, level, {owner: coins}], with short plain names and whole numbers only.
function cleanPadSave(pd) {
  if (!Array.isArray(pd)) return ['', 0, {}];
  const kind = typeof pd[0] === 'string' && /^[a-z]{0,8}$/.test(pd[0]) ? pd[0] : '';
  const paid = {};
  if (pd[2] && typeof pd[2] === 'object') for (const k of Object.keys(pd[2]).slice(0, 8)) if (/^[lg][0-9a-z.]{1,13}$/.test(k) && Number.isFinite(pd[2][k])) paid[k] = clamp(Math.floor(pd[2][k]), 0, 999999);
  const troops = Array.isArray(pd[3]) ? pd[3].slice(0, 8).filter(t => Array.isArray(t) && typeof t[0] === 'string' && /^[a-z]{1,8}$/.test(t[0]) && typeof t[1] === 'string' && /^[lg][0-9a-z.]{1,13}$/.test(t[1])).slice(0, 2).map(t => [t[0], t[1]]) : [];   // the soldiers on a wall (v0.41)
  return [kind, Number.isFinite(pd[1]) ? clamp(Math.floor(pd[1]), 0, 4) : 0, paid, troops];   // (4: the generator's levels, v0.24)
}
// ---- Pictures for the menus (v0.46) -------------------------------------------------------------------------------------
// The shop, the build menu and the how-to page show pictures drawn on little canvases, as <img src="data:..."> made by
// canvas.toDataURL(). Safari won't give a canvas's picture away on a page opened from a file (the downloaded ZIP):
// toDataURL answers an empty 'data:,' (and getImageData throws), so all 48 pictures were blank there. Then picURL keeps the
// canvas and hands out a see-through stand-in ending in '#pic<n>', and a watcher swaps every such <img> for a copy of the
// canvas (class 'pic', styled like the img in css/style.css) as soon as it's put in the page: the menus' code stays the same.
const PIC_STANDIN = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const PICS = [];
let picWatch = null;
function picURL(cv) {
  let u = '';
  try { u = cv.toDataURL(); } catch (e) { /* the same as Safari's empty answer */ }
  if (u.length > 64) return u;   // a real PNG
  PICS.push(cv);
  if (!picWatch) picStart();
  return PIC_STANDIN + '#pic' + (PICS.length - 1);
}
function picCopy(url) {   // a copy of the canvas behind a stand-in (null for a real picture)
  const m = /#pic(\d+)$/.exec(url || ''), cv = m && PICS[+m[1]];
  if (!cv) return null;
  const c = document.createElement('canvas');
  c.width = cv.width; c.height = cv.height;
  c.getContext('2d').drawImage(cv, 0, 0);
  c.className = 'pic';
  return c;
}
function picSwap(img) {
  const c = picCopy(img.getAttribute('src'));
  if (!c) return;
  if (img.className) c.className += ' ' + img.className;
  if (img.getAttribute('style')) c.setAttribute('style', img.getAttribute('style'));
  img.replaceWith(c);
}
function picStart() {
  const scan = n => { if (n.nodeType !== 1) return; if (n.tagName === 'IMG') picSwap(n); else n.querySelectorAll('img[src*="#pic"]').forEach(picSwap); };
  picWatch = new MutationObserver(list => { for (const m of list) m.addedNodes.forEach(scan); });
  const go = () => { picWatch.observe(document.body, { childList: true, subtree: true }); scan(document.body); };
  if (document.body) go(); else addEventListener('DOMContentLoaded', go);
}
function picBackground(el, url) {   // a picture as an element's background (the touch grenade button)
  const c = picCopy(url);
  el.style.backgroundImage = c ? '' : `url(${url})`;
  el.replaceChildren(...(c ? [c] : []));
}
function writeSave() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* can't save: keep playing */ } }
function resetSave() {
  save.players = [newProfile(), newProfile()]; save.unlocked = 1; save.beaten = []; save.fort = null; save.gifts = []; save.v = SAVE_V;
  writeSave();
}
loadSave();
