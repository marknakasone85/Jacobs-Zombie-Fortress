'use strict';
// The story (v0.15): the road east to THE SUPER FORTRESS. Three parts, ported from Part 1's escape map (js/escape.js)
// and credits (js/credits.js) and made for Part 2. Nothing here changes the fights; it only talks and draws.
//
// THE JOURNEY MAP, after a fort is held: a hand-drawn map of the country, the road so far in red ink, the next leg drawn
//   with how you travel on (truck, train, plane, boat, bus, helicopter) and a line of the story.
//   startJourney(from)  state 'map', G.mapT = seconds since it opened, G.mapFrom = the fort just held (a LEVELS index).
//   updateJourney(dt)   every frame in 'map'; it goes on by itself after JOURNEY_TIME (controller buttons go on too).
//   skipJourney()       any key, click or tap (after JOURNEY_SKIP; only the host or a game without Wi-Fi).
//   drawJourney(c)      the whole screen. Both ways on end with afterJourney(from) (js/game.js).
//   JOURNEY_STOPS       where each fort is on the map, by name: a new fort only needs an entry (and the story line of the
//                       fort before it). Only forts that are in LEVELS are drawn; THE SUPER FORTRESS is always the goal.
//   Wi-Fi: the host sends journeySnap() = [G.mapT, G.mapFrom], a guest calls applyJourneySnap(a).
// RADIO TALK, while you play (it never stops the game): a box under the HUD with a picture of who is talking.
//   startTalk(name, part)  name = a fort's name, part = 'start' (arriving), 'held' (after its last night) or, for the
//                          Super Fortress (instead of 'held'), 'final': the very end. Host or no Wi-Fi only; false if there's no such talk.
//   updateTalk(dt)         every frame: types the line out and goes on ~3.5 s after it's done (G.talk = null at the end).
//                          A pause holds it, and it waits (hidden) while a big banner is up (they'd be in the same place).
//                          On a guest it only types: the host decides the lines.
//   talkNext()             a click, tap or key: finish the typing, or the next line. True if a talk was on screen.
//   drawTalk(c)            screen space, under the HUD's top bar. talkBox() = where it is ({x, y, w, h}, for taps).
//   Wi-Fi: talkSnap() = [talk, part, line, letters typed] or null (talk = index in TALKS, part = index in TALK_PARTS),
//   applyTalkSnap(a) on a guest: the lines only ever come from TALKS by number, never text from the network.
// THE CREDITS, after the last fort: startCredits(), updateCredits(dt), skipCredits(), drawCredits(c); they end with
//   afterCredits() (js/game.js). G.credT = seconds since they started. Wi-Fi: creditsSnap() = [G.credT], applyCreditsSnap(a).
// On a guest the update functions only move the clocks on; the host's sounds come over with its effects (Rec).

const STORY_PADS = ['pad0:fire', 'pad0:jump', 'pad1:fire', 'pad1:jump'];   // controller buttons that go on
const STORY_FONT = "'Rubik', Arial, sans-serif";
const storyEase = u => u * u * (3 - 2 * u);
// Words wrapped to fit maxW in the canvas's current font.
function storyWrap(c, str, maxW) {
  const lines = []; let line = '';
  for (const w of str.split(' ')) { const tr = line ? line + ' ' + w : w; if (c.measureText(tr).width > maxW && line) { lines.push(line); line = w; } else line = tr; }
  if (line) lines.push(line);
  return lines;
}
function storyStar(c, x, y, r, col) {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * 0.45 : r; p.push(x + Math.cos(a) * k, y + Math.sin(a) * k); }
  poly(c, p, col);
}

// ---- The journey map ------------------------------------------------------------------------
const JOURNEY_TIME = 11, JOURNEY_SKIP = 0.8;
const JOURNEY_DRAW = [1.0, 3.8];   // when the marker starts and finishes drawing the next leg
const JOURNEY_GOAL = 'The Super Fortress';
const JOURNEY_MILES = 3.3;         // miles per map pixel (the country is about 2,800 miles wide)
// x, y on the 960x540 map (west to east), its little ink picture, how you travel on, and the story when you leave it.
// No prototype, like WMAP.
const JOURNEY_STOPS = Object.assign(Object.create(null), {
  'Farmhouse Fort': { x: 130, y: 246, icon: 'barn', go: 'truck', story: "The farm held! You fix up the farmer's old pickup. The radio crackles: \"Head NORTH, into the forest.\"" },
  'Forest Fort': { x: 112, y: 160, icon: 'pine', go: 'train', story: 'A logging train is stuck in the woods. You give it a push and jump on. Next stop: the desert. Bring sunscreen!' },
  'Desert Fort': { x: 262, y: 290, icon: 'cactus', go: 'plane', story: 'An old cargo plane in the sand! It flies... mostly. BUMP! You land on a desert road, right in front of the brightest lights you have ever seen.' },
  'Arctic Outpost': { x: 222, y: 98, icon: 'snow', go: 'truck', story: 'A big snowplow digs you out of the outpost and heads south. The snow turns to ash... and in front of you, a VOLCANO!' },
  'The Volcano': { x: 292, y: 142, icon: 'volcano', go: 'train', story: 'The volcano rumbles... RUN! A mine train shoots you out of the tunnel just in time, up into the mountains to Mountain Peak.' },
  'Mountain Peak': { x: 338, y: 206, icon: 'peak', go: 'truck', story: 'You slide all the way down the mountain on tin trays. WHEEE! An old army truck gives you a lift to a huge steel door in the side of the next mountain...' },
  'The Mountain Bunker': { x: 394, y: 180, icon: 'bunker', go: 'boat', story: 'The silo is empty and Subject Zero is down! At the river below the bunker, a paddle steamer takes you east to the big city.' },
  'City Stronghold': { x: 600, y: 176, icon: 'city', go: 'bus', story: 'A yellow school bus with the keys still in it! HONK HONK. The road east goes right into a giant cave. Lights on!' },
  'Crystal Caverns': { x: 636, y: 222, icon: 'cave', go: 'bus', story: 'Out of the dark at last! The school bus rattles on east to the old army base.' },
  'Military Base': { x: 668, y: 262, icon: 'tank', go: 'heli', story: "ACE's helicopter heads south for the oil rig... and runs low on fuel. Time to land. Down there: a zoo?!" },
  "Uncle Bo's Roadside Zoo": { x: 612, y: 306, icon: 'roadzoo', go: 'heli', story: "Uncle Bo's old tractor pump gets ACE's helicopter as far as Texas, to his buddy Cookie's ranch on the prairie." },
  'Texas Ranch': { x: 452, y: 318, icon: 'texas', go: 'heli', story: "Cookie fills ACE's helicopter right up with Texas fuel (and a box of brisket). Next stop: the oil rig, far out at sea!" },
  'The Super Fortress': { x: 870, y: 136, icon: 'superfort', go: '', story: '' },
  // Coming in later versions (drawn once they are in LEVELS; their places on the map are kept free):
  'Las Vegas': { x: 210, y: 230, icon: 'neon', go: 'truck', story: 'The neon lights fizzle out. You borrow a monster truck and roar off towards the big dam. It even jumps the river!' },
  'The Dam': { x: 258, y: 208, icon: 'dam', go: 'boat', story: 'One last flood: SWOOSH! The zombies wash away and you ride the wave in a rubber boat, all the way up the river into the snow.' },
  'Oil Rig at Sea': { x: 520, y: 372, icon: 'oilrig', go: 'boat', story: 'The fuel tanker is full! You sail with it round the coast... straight into a HURRICANE. The tanker ducks into a swamp to wait it out.' },
  'Florida Swamp': { x: 724, y: 356, icon: 'swamp', go: 'truck', story: "The hurricane blows over at dawn. The tanker sails on up the coast, and you squeeze into Granny Mae's old pickup truck: north, up into the misty mountains." },
  'Appalachian Hollow': { x: 716, y: 244, icon: 'hollow', go: 'train', story: "Granny Mae's old coal train chugs down the mountain, all the way to the capital. The army left something BIG there for you..." },
  'Washington DC': { x: 762, y: 216, icon: 'capitol', go: 'train', story: 'The capital is safe! A super-fast train zooms you up the coast to the biggest city of all.' },
  'New York City': { x: 808, y: 186, icon: 'skyline', go: 'boat', story: 'A ferry takes you out of the harbor. Look: the lights of THE SUPER FORTRESS, far up the coast!' },
});
const journeyStop = i => (LEVELS[i] ? JOURNEY_STOPS[LEVELS[i].name] : undefined);

function startJourney(from) {
  if (!Number.isInteger(from) || !journeyStop(from) || !journeyStop(from + 1)) { afterJourney(from); return; }   // not on the map
  G.mapFrom = from; G.mapT = 0; G.mapPrev = true; G.mapEnded = false;   // a controller button still held from the fight has to be let go first
  if (typeof hideOverlays === 'function') hideOverlays();
  setState('map');
  Sound.play('paper');
}
function updateJourney(dt) {
  if (G.state !== 'map') return;
  const t0 = G.mapT || 0; G.mapT = Math.min(t0 + dt, 1e4);
  if (Net.isGuest) return;
  if (t0 < JOURNEY_DRAW[0] && G.mapT >= JOURNEY_DRAW[0]) Sound.play('scribble');
  if (t0 < JOURNEY_DRAW[1] && G.mapT >= JOURNEY_DRAW[1]) Sound.play('pin');
  const pad = STORY_PADS.some(k => keys[k]);
  if (pad && !G.mapPrev) skipJourney();
  G.mapPrev = pad;
  if (G.state === 'map' && G.mapT >= JOURNEY_TIME) endJourney();
}
function skipJourney() { if (G.state === 'map' && !Net.isGuest && G.mapT >= JOURNEY_SKIP) endJourney(); }
function endJourney() { if (G.mapEnded) return; G.mapEnded = true; Sound.play('click'); afterJourney(G.mapFrom); }
function journeySnap() { return [Math.round((G.mapT || 0) * 100) / 100, G.mapFrom | 0]; }
function applyJourneySnap(a) {   // a guest: never trust it
  if (!Array.isArray(a) || !Number.isFinite(a[0]) || !Number.isInteger(a[1]) || a[1] < 0 || a[1] + 1 >= LEVELS.length) return false;
  G.mapT = clamp(a[0], 0, 1e4); G.mapFrom = a[1];
  return true;
}

// The paper, the land, the seas and the scenery never change, so they're drawn once into a picture.
let journeyCanvas = null;
function journeyBase() {
  if (journeyCanvas) return journeyCanvas;
  const cv = document.createElement('canvas'); cv.width = W * RES; cv.height = H * RES;
  const c = cv.getContext('2d'); c.scale(RES, RES);
  const r = seeded(2026);
  fillRR(c, 14, 10, W - 28, H - 20, 8, '#d9c495');                 // the paper
  fillRR(c, 26, 22, W - 52, H - 44, 4, '#b7c6b8');                 // the sea, washed in
  c.save(); rr(c, 26, 22, W - 52, H - 44, 4); c.clip();
  c.fillStyle = 'rgba(70,110,100,0.12)'; for (let i = 0; i < 260; i++) c.fillRect(30 + r() * (W - 60), 26 + r() * (H - 52), 2 + r() * 10, 1);
  const land = (pts, fill, ink, wob = 5) => {   // a coastline, a bit wobbly like it was drawn by hand
    const P = [];
    pts.forEach(([x, y], i) => {
      const [nx, ny] = pts[(i + 1) % pts.length];
      for (let k = 0; k < 3; k++) { const u = k / 3; P.push([x + (nx - x) * u + (r() - 0.5) * wob, y + (ny - y) * u + (r() - 0.5) * wob]); }
    });
    c.beginPath();
    P.forEach(([x, y], i) => { const [nx, ny] = P[(i + 1) % P.length], mx = (x + nx) / 2, my = (y + ny) / 2; if (!i) c.moveTo(mx, my); else c.quadraticCurveTo(x, y, mx, my); });
    c.closePath();
    c.fillStyle = fill; c.fill();
    c.strokeStyle = ink; c.lineWidth = 2; c.stroke();
    c.strokeStyle = 'rgba(122,90,54,0.2)'; c.lineWidth = 6; c.stroke();
  };
  // The neighbours (paler, no names), then the country: a stylised USA, west coast to east coast.
  land([[20, 18], [940, 18], [940, 112], [900, 128], [872, 112], [800, 150], [700, 172], [648, 130], [566, 112], [497, 96], [330, 96], [170, 96], [84, 96], [62, 80], [20, 70]], '#e3d6b2', 'rgba(122,90,54,0.45)');
  land([[178, 292], [204, 300], [210, 330], [236, 380], [266, 420], [272, 446], [256, 448], [226, 412], [196, 362], [182, 322]], '#e3d6b2', 'rgba(122,90,54,0.45)');   // Baja
  land([[210, 296], [258, 308], [326, 298], [352, 318], [378, 338], [408, 344], [436, 366], [466, 382], [474, 432], [482, 540], [330, 540], [300, 476], [272, 404], [244, 352], [224, 322]], '#e3d6b2', 'rgba(122,90,54,0.45)');
  land([[64, 78], [170, 72], [330, 70], [497, 70], [522, 84], [566, 90], [604, 96], [648, 104], [664, 128], [676, 152], [706, 152], [734, 146],
    [768, 138], [790, 124], [832, 112], [872, 92], [906, 122], [886, 146], [862, 166], [832, 176], [806, 188], [796, 206], [786, 232], [782, 258],
    [750, 276], [718, 292], [700, 322], [706, 356], [712, 394], [696, 396], [680, 366], [664, 342], [648, 332], [618, 330], [598, 328], [582, 344],
    [562, 336], [530, 338], [498, 340], [478, 358], [464, 386], [436, 372], [408, 348], [378, 344], [352, 326], [326, 304], [292, 310], [258, 312],
    [206, 296], [176, 294], [156, 276], [128, 268], [110, 250], [98, 232], [82, 208], [70, 188], [72, 160], [76, 138], [70, 108]], '#ead9ab', '#7a5a36', 4);
  // The Great Lakes.
  for (const [x, y, rx, ry, a] of [[598, 90, 40, 9, -0.08], [614, 134, 8, 28, 0.05], [654, 126, 11, 20, 0.35], [708, 154, 24, 5.5, -0.35], [758, 140, 16, 5, -0.15]]) {
    c.fillStyle = '#b7c6b8'; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#7a5a36'; c.lineWidth = 1.4; c.stroke();
  }
  // Scenery: snow up north, the desert, farm fields on the plains, the mountains, forests and the big rivers.
  c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(222, 98, 58, 22, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(214,170,90,0.35)'; c.beginPath(); c.ellipse(266, 282, 74, 30, -0.1, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(150,110,50,0.6)'; c.lineWidth = 1.2; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(222 + (i % 3) * 40, 270 + Math.floor(i / 3) * 22, 9, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
  for (let i = 0; i < 12; i++) { c.fillStyle = r() < 0.5 ? 'rgba(200,180,90,0.32)' : 'rgba(150,170,90,0.28)'; c.fillRect(416 + (i % 4) * 26 + r() * 6, 262 + Math.floor(i / 4) * 20 + r() * 4, 20, 14); }   // farm fields
  c.lineCap = 'round';
  for (const river of [[[548, 100], [552, 130], [560, 165], [566, 200], [572, 240], [574, 280], [566, 310], [578, 332], [582, 344]],
    [[300, 106], [350, 122], [410, 142], [460, 170], [500, 200], [540, 222], [570, 232]], [[336, 192], [300, 212], [262, 232], [232, 252], [212, 270], [204, 296]]]) {
    for (const [w, col] of [[5, '#7a9aa4'], [2.5, '#a9c4c8']]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath();
      river.forEach(([x, y], i) => { if (!i) c.moveTo(x, y); else { const [px, py] = river[i - 1]; c.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); } });
      c.stroke();
    }
  }
  c.lineCap = 'butt';
  const peaks = (list, rock, snow) => {
    for (const [x, y, s] of list) {
      poly(c, [x - 20 * s, y + 15 * s, x, y - 18 * s, x + 20 * s, y + 15 * s], rock);
      if (snow) poly(c, [x - 7 * s, y - 6 * s, x, y - 18 * s, x + 7 * s, y - 6 * s, x + 3 * s, y - 8 * s, x - 2 * s, y - 5 * s], '#f6f2e6');
      c.strokeStyle = '#6a5034'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 20 * s, y + 15 * s); c.lineTo(x, y - 18 * s); c.lineTo(x + 20 * s, y + 15 * s); c.stroke();
    }
  };
  peaks([[252, 126, 0.9], [270, 168, 1.1], [304, 178, 0.8], [312, 236, 1], [290, 210, 0.75], [342, 254, 0.75], [100, 116, 0.6], [150, 202, 0.7], [162, 226, 0.6]], '#a89474', true);
  peaks([[702, 236, 0.55], [722, 212, 0.6], [744, 190, 0.55], [770, 166, 0.5]], '#9c8f68', false);   // old, low mountains in the east
  const trees = (x0, y0, n, col) => { for (let i = 0; i < n; i++) { const x = x0 + (r() - 0.5) * 70, y = y0 + (r() - 0.5) * 40; circle(c, x, y, 4.5 + r() * 3, col); c.strokeStyle = 'rgba(60,70,40,0.6)'; c.lineWidth = 1; c.beginPath(); c.arc(x, y, 5.5, 0, Math.PI * 2); c.stroke(); } };
  trees(112, 136, 8, '#8aa46a'); trees(820, 140, 6, '#8aa46a'); trees(680, 300, 6, '#93ad70'); trees(560, 124, 5, '#8aa46a'); trees(470, 290, 4, '#93ad70'); trees(740, 236, 3, '#8aa46a');
  // Names on the seas, the country in big faint letters, a compass.
  const ink = { size: 9, color: 'rgba(60,80,76,0.75)' };
  text(c, 'P A C I F I C', 88, 312, ink); text(c, 'O C E A N', 88, 326, ink);
  text(c, 'A T L A N T I C', 862, 300, ink); text(c, 'O C E A N', 862, 314, ink);
  text(c, 'G U L F  O F  M E X I C O', 628, 404, { size: 7, color: 'rgba(60,80,76,0.7)' });
  text(c, 'U S A', 450, 214, { size: 44, color: 'rgba(122,90,54,0.13)' });
  c.save(); c.translate(80, 384);
  c.strokeStyle = '#6a5034'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, 0, 18, 0, Math.PI * 2); c.stroke();
  poly(c, [0, -24, 5, 0, 0, 4, -5, 0], '#a0392b'); poly(c, [0, 24, 5, 0, 0, -4, -5, 0], '#6a5034');
  poly(c, [24, 0, 0, 4, -3, 0, 0, -4], 'rgba(106,80,52,0.6)');
  text(c, 'N', 0, -31, { size: 10, color: '#6a5034' }); text(c, 'E', 31, 1, { size: 8, color: '#6a5034' });
  c.restore();
  c.restore();
  // The folds in the paper, a coffee stain and older, darker edges.
  c.fillStyle = 'rgba(90,60,30,0.10)'; c.fillRect(W / 2 - 1, 12, 2, H - 24); c.fillRect(14, H / 2 - 1, W - 28, 2);
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(W / 2 + 1, 12, 1, H - 24); c.fillRect(14, H / 2 + 1, W - 28, 1);
  c.strokeStyle = 'rgba(120,80,40,0.18)'; c.lineWidth = 5; c.beginPath(); c.arc(70, 54, 26, 0.3, Math.PI * 1.85); c.stroke();
  const edge = c.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 560);
  edge.addColorStop(0, 'rgba(90,60,20,0)'); edge.addColorStop(1, 'rgba(90,60,20,0.35)');
  c.fillStyle = edge; c.fillRect(14, 10, W - 28, H - 20);
  return (journeyCanvas = cv);
}

// The little ink pictures on the map, about 22 pixels across (the Super Fortress is bigger), centred on (0, 0).
// The ways to travel face right.
const STORY_INK = '#4a3420';
function journeyIcon(c, kind) {
  const line = (w = 1.4) => { c.strokeStyle = STORY_INK; c.lineWidth = w; };
  switch (kind) {
    case 'barn': poly(c, [-10, 9, -10, -2, 0, -10, 10, -2, 10, 9], '#b0402e'); line(); c.beginPath(); c.moveTo(-10, 9); c.lineTo(-10, -2); c.lineTo(0, -10); c.lineTo(10, -2); c.lineTo(10, 9); c.closePath(); c.stroke(); c.strokeStyle = '#f2e6cc'; c.lineWidth = 1.4; c.strokeRect(-4, 1, 8, 8); c.beginPath(); c.moveTo(-4, 1); c.lineTo(4, 9); c.moveTo(4, 1); c.lineTo(-4, 9); c.stroke(); break;
    case 'pine': for (const x of [-5, 5]) { poly(c, [x - 7, 8, x, -10, x + 7, 8], '#4a7a4a'); line(1); c.beginPath(); c.moveTo(x - 7, 8); c.lineTo(x, -10); c.lineTo(x + 7, 8); c.stroke(); } c.fillStyle = '#6a4a2a'; c.fillRect(-6, 8, 2, 3); c.fillRect(4, 8, 2, 3); break;
    case 'cactus': fillRR(c, -2.5, -10, 5, 19, 2.5, '#5a8a4a'); fillRR(c, -8, -4, 4, 8, 2, '#5a8a4a'); fillRR(c, 4, -7, 4, 7, 2, '#5a8a4a'); c.fillStyle = '#5a8a4a'; c.fillRect(-6, 2, 6, 2); c.fillRect(1, -2, 5, 2); c.fillStyle = '#c8a060'; c.fillRect(-11, 9, 22, 2); break;
    case 'snow': c.fillStyle = '#f4f6f8'; c.beginPath(); c.arc(-2, 8, 10, Math.PI, 0); c.fill(); line(1.2); c.beginPath(); c.arc(-2, 8, 10, Math.PI, 0); c.stroke();
      c.beginPath(); c.moveTo(-11, 4); c.lineTo(7, 4); c.moveTo(-8, 0); c.lineTo(4, 0); c.moveTo(-4, -2); c.lineTo(-4, 4); c.moveTo(2, 0); c.lineTo(2, 4); c.stroke();
      fillRR(c, -5, 2, 6, 6, 3, '#3a4a5a'); c.strokeStyle = '#5a8ac8'; c.lineWidth = 1.2; c.beginPath();
      for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; c.moveTo(9 + Math.cos(a) * 5, -7 + Math.sin(a) * 5); c.lineTo(9 - Math.cos(a) * 5, -7 - Math.sin(a) * 5); } c.stroke(); break;
    case 'city': for (const [x, h] of [[-11, 14], [-5, 24], [2, 18], [8, 12]]) { c.fillStyle = '#8a8a96'; c.fillRect(x, 9 - h, 6, h); c.fillStyle = '#ffe9a0'; for (let y = 12 - h; y < 6; y += 4) c.fillRect(x + 2, y, 1.6, 1.6); line(1); c.strokeRect(x, 9 - h, 6, h); } c.fillStyle = STORY_INK; c.fillRect(-2.5, -19, 1, 5); break;
    case 'tank': fillRR(c, -11, 0, 22, 7, 3, '#6a7a4a'); fillRR(c, -6, -5, 11, 6, 2, '#7a8a5a'); c.fillStyle = '#5a6a3a'; c.fillRect(4, -4, 10, 2); line(1); rr(c, -11, 0, 22, 7, 3); c.stroke(); poly(c, [-1, -14, 6, -12, -1, -10], '#c0392b'); c.fillStyle = STORY_INK; c.fillRect(-2, -14, 1, 9); break;
    case 'superfort': {   // THE SUPER FORTRESS: walls, towers with big guns, a domed keep, a radar dish and a power plant
      c.fillStyle = 'rgba(230,230,240,0.85)'; c.beginPath(); c.arc(-25, -26, 4, 0, Math.PI * 2); c.arc(-21, -31, 3, 0, Math.PI * 2); c.fill();   // steam
      poly(c, [-31, 12, -28, -6, -30, -22, -20, -22, -22, -6, -19, 12], '#c8c4b8');   // the power plant's cooling tower
      c.fillStyle = '#9c9a94'; c.fillRect(-22, -2, 46, 14);
      for (let x = -22; x < 24; x += 6) c.fillRect(x, -6, 4, 4);   // battlements
      for (const x of [-18, 14]) { c.fillStyle = '#8a8882'; c.fillRect(x, -16, 9, 28); c.fillRect(x - 1, -19, 11, 3); c.fillStyle = '#3a3a40'; c.fillRect(x + 7, -14, 9, 2); }   // towers and their guns
      c.fillStyle = '#b0aea6'; c.fillRect(-7, -14, 14, 26);
      c.fillStyle = '#6a7a8a'; c.beginPath(); c.arc(0, -14, 7, Math.PI, 0); c.fill();   // the dome
      c.fillStyle = '#ffd86a'; for (const [x, y] of [[-4, -8], [2, -8], [-4, -2], [2, -2], [-15, -10], [17, -10]]) c.fillRect(x, y, 2, 2.5);
      c.strokeStyle = '#5a5a60'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -21); c.lineTo(0, -26); c.stroke();
      c.fillStyle = '#d8d8e0'; c.beginPath(); c.ellipse(0, -27, 5, 2.2, -0.3, 0, Math.PI * 2); c.fill();   // radar dish
      poly(c, [-13, -27, -6, -25, -13, -23], '#FFD23F'); poly(c, [20, -27, 27, -25, 20, -23], '#FFD23F');   // flags
      c.fillStyle = STORY_INK; c.fillRect(-13.5, -27, 1, 8); c.fillRect(19.5, -27, 1, 8);
      fillRR(c, -3, 4, 6, 8, 3, '#4a3a2a');   // the gate
      line(1.3); c.strokeRect(-22, -2, 46, 14); c.strokeRect(-18, -16, 9, 28); c.strokeRect(14, -16, 9, 28); c.strokeRect(-7, -14, 14, 26);
      c.beginPath(); c.arc(0, -14, 7, Math.PI, 0); c.stroke();
      c.beginPath(); c.moveTo(-31, 12); c.lineTo(-28, -6); c.lineTo(-30, -22); c.moveTo(-20, -22); c.lineTo(-22, -6); c.lineTo(-19, 12); c.stroke();
      break;
    }
    // Forts that are coming later.
    case 'neon': c.fillStyle = STORY_INK; c.fillRect(-1, -2, 2, 12); fillRR(c, -10, -12, 20, 11, 3, '#e05a9a'); c.fillStyle = '#ffe9a0'; for (let x = -8; x <= 8; x += 4) { c.fillRect(x - 0.7, -11, 1.4, 1.4); c.fillRect(x - 0.7, -3.4, 1.4, 1.4); } storyStar(c, 0, -6.5, 3.5, '#ffe36b'); line(1); rr(c, -10, -12, 20, 11, 3); c.stroke(); break;
    case 'dam': poly(c, [-12, -8, -12, 9, 12, 9, 6, -8], '#b0aca0'); c.fillStyle = '#7a9aa4'; c.fillRect(-14, -6, 2, 15); c.fillStyle = '#a9c4c8'; for (const x of [-2, 3]) c.fillRect(x, 0, 2, 9); line(1.2); c.beginPath(); c.moveTo(-12, -8); c.lineTo(6, -8); c.lineTo(12, 9); c.lineTo(-12, 9); c.closePath(); c.stroke(); break;
    case 'bunker': if (typeof drawBunkerMapIcon === 'function') drawBunkerMapIcon(c); break;
    case 'cave': if (typeof drawCaveMapIcon === 'function') drawCaveMapIcon(c); break;
    case 'roadzoo': if (typeof drawZooMapIcon === 'function') drawZooMapIcon(c); break;
    case 'swamp': if (typeof drawSwampMapIcon === 'function') drawSwampMapIcon(c); break;
    case 'hollow': if (typeof drawHollowMapIcon === 'function') drawHollowMapIcon(c); break;
    case 'texas': if (typeof drawTexasMapIcon === 'function') drawTexasMapIcon(c); break;
    case 'peak': poly(c, [-13, 9, 0, -12, 13, 9], '#a89474'); poly(c, [-5, -4, 0, -12, 5, -4, 2, -6, -2, -3], '#f6f2e6'); line(1.2); c.beginPath(); c.moveTo(-13, 9); c.lineTo(0, -12); c.lineTo(13, 9); c.stroke(); c.fillStyle = STORY_INK; c.fillRect(-0.5, -19, 1, 8); poly(c, [0.5, -19, 6, -17, 0.5, -15], '#c0392b'); break;
    case 'volcano': poly(c, [-13, 9, -4, -6, 4, -6, 13, 9], '#8a6a50'); poly(c, [-4, -6, -2, -2, 0, -5, 2, -1, 4, -6], '#e8502a'); line(1.2); c.beginPath(); c.moveTo(-13, 9); c.lineTo(-4, -6); c.lineTo(4, -6); c.lineTo(13, 9); c.stroke(); c.fillStyle = 'rgba(90,80,80,0.6)'; c.beginPath(); c.arc(0, -11, 3.5, 0, Math.PI * 2); c.arc(3, -16, 2.5, 0, Math.PI * 2); c.fill(); break;
    case 'oilrig': c.fillStyle = '#7a9aa4'; c.fillRect(-13, 7, 26, 3); line(1.2); c.beginPath(); for (const x of [-8, 8]) { c.moveTo(x, 9); c.lineTo(x, 0); } c.stroke(); c.fillStyle = '#9a8a7a'; c.fillRect(-11, -1, 22, 3); c.beginPath(); c.moveTo(-3, -1); c.lineTo(0, -14); c.lineTo(3, -1); c.moveTo(-2, -6); c.lineTo(2, -6); c.stroke(); poly(c, [5, -4, 12, -4, 12, -1, 5, -1], '#c8372b'); break;
    case 'capitol': fillRR(c, -12, 1, 24, 8, 1, '#ece6d8'); c.fillStyle = '#ece6d8'; c.beginPath(); c.arc(0, 1, 6, Math.PI, 0); c.fill(); c.fillRect(-1, -9, 2, 4); line(1); c.strokeRect(-12, 1, 24, 8); c.beginPath(); c.arc(0, 1, 6, Math.PI, 0); for (let x = -9; x <= 9; x += 3) { c.moveTo(x, 3); c.lineTo(x, 9); } c.stroke(); break;
    case 'skyline': for (const [x, h] of [[-12, 12], [-6, 22], [1, 26], [7, 15]]) { c.fillStyle = '#8a8a96'; c.fillRect(x, 9 - h, 5, h); line(1); c.strokeRect(x, 9 - h, 5, h); } c.fillStyle = STORY_INK; c.fillRect(3, -21, 1, 4); c.fillStyle = '#7ab0a0'; c.fillRect(12, -2, 3, 11); circle(c, 13.5, -4, 1.8, '#7ab0a0'); circle(c, 15.5, -8, 1.4, '#ffd86a'); break;
    // Ways to travel.
    case 'truck': fillRR(c, -12, -3, 24, 7, 2, '#c8372b'); fillRR(c, 1, -10, 9, 8, 2, '#c8372b'); c.fillStyle = '#16202c'; c.fillRect(3, -8, 5, 4); circle(c, -7, 5, 3, '#222'); circle(c, 7, 5, 3, '#222'); break;
    case 'train': fillRR(c, -3, -6, 15, 9, 3, '#3a3a44'); c.fillStyle = '#c8372b'; c.fillRect(-12, -11, 9, 14); c.fillStyle = '#16202c'; c.fillRect(-10, -9, 5, 4); c.fillStyle = '#3a3a44'; c.fillRect(6, -12, 4, 6); poly(c, [12, 0, 16, 4, 12, 4], '#3a3a44');
      for (const [x, r0] of [[-8, 3], [0, 3], [8, 3.4]]) circle(c, x, 5, r0, '#222'); c.fillStyle = 'rgba(240,240,240,0.9)'; c.beginPath(); c.arc(8, -16, 3, 0, Math.PI * 2); c.arc(3, -19, 2.2, 0, Math.PI * 2); c.fill(); break;
    case 'boat': poly(c, [-12, -1, 12, -1, 8, 6, -9, 6], '#e8e0d0'); c.fillStyle = '#c8372b'; c.fillRect(-11, 1, 21, 2); c.fillStyle = '#3a3a44'; c.fillRect(-2, -10, 3, 9); c.fillStyle = 'rgba(240,240,240,0.9)'; c.beginPath(); c.arc(0, -13, 2.5, 0, Math.PI * 2); c.fill();
      line(1.2); c.beginPath(); c.moveTo(-12, -1); c.lineTo(12, -1); c.lineTo(8, 6); c.lineTo(-9, 6); c.closePath(); c.stroke(); circle(c, -8, 1, 4, '#8a5a3a'); break;   // a paddle steamer
    case 'bus': fillRR(c, -12, -6, 24, 11, 2, '#e8b020'); c.fillStyle = '#16202c'; for (let x = -9; x < 9; x += 5) c.fillRect(x, -4, 3.5, 3.5); circle(c, -7, 5, 2.6, '#222'); circle(c, 7, 5, 2.6, '#222'); break;
    case 'heli': c.fillStyle = '#3a6a3a'; c.beginPath(); c.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2); c.fill(); c.fillRect(-17, -1.5, 10, 3); c.fillStyle = '#a9d4f0'; c.beginPath(); c.ellipse(5, -1, 3.5, 3, 0, 0, Math.PI * 2); c.fill(); c.fillStyle = STORY_INK; c.fillRect(-12, -7, 24, 1.4); c.fillRect(-1, -7, 2, 3); break;
    case 'plane': poly(c, [-12, 0, 10, -2, 14, 0, 10, 2], '#d8d8d0'); poly(c, [-2, -1, -6, -11, 0, -11, 4, -1], '#c0c0b8'); poly(c, [-2, 1, -6, 11, 0, 11, 4, 1], '#c0c0b8'); poly(c, [-12, 0, -14, -5, -10, -1], '#c0c0b8'); line(1); c.beginPath(); c.moveTo(-12, 0); c.lineTo(10, -2); c.lineTo(14, 0); c.lineTo(10, 2); c.closePath(); c.stroke(); break;
    default: circle(c, 0, -9, 3, '#c0392b'); c.strokeStyle = '#c0392b'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -6); c.lineTo(0, 2); c.moveTo(0, 2); c.lineTo(-4, 9); c.moveTo(0, 2); c.lineTo(4, 9); c.moveTo(-5, -3); c.lineTo(5, -2); c.stroke(); c.lineCap = 'butt';   // walking
  }
}
// One leg of the road: a gentle curve (planes and helicopters fly a big arc).
function journeyCurve(a, b, k, go) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, bend = (go === 'plane' || go === 'heli' ? -0.3 : (k % 2 ? 0.16 : -0.16)) * len;
  const cx = (a.x + b.x) / 2 - dy / len * bend, cy = (a.y + b.y) / 2 + dx / len * bend;
  return u => ({ x: (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * cx + u * u * b.x, y: (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * cy + u * u * b.y });
}
function journeyPath(c, f, u0, u1) { c.beginPath(); for (let i = 0; i <= 40; i++) { const p = f(u0 + (u1 - u0) * i / 40); if (!i) c.moveTo(p.x, p.y); else c.lineTo(p.x, p.y); } c.stroke(); }

// A little medal on a ribbon (v0.27): m = 1 bronze, 2 silver, 3 gold (MEDALS in js/game.js), k = its size.
function drawMedalDisc(c, x, y, m, k = 1) {
  const md = MEDALS[m];
  if (!md || !(k > 0)) return;
  c.save(); c.translate(x, y); c.scale(k, k);
  c.lineCap = 'butt'; c.lineWidth = 3.4;
  c.strokeStyle = '#b03a2e'; c.beginPath(); c.moveTo(-5, -9); c.lineTo(-0.5, 0); c.stroke();
  c.strokeStyle = '#2f5fa8'; c.beginPath(); c.moveTo(5, -9); c.lineTo(0.5, 0); c.stroke();
  c.fillStyle = md.dark; c.beginPath(); c.arc(0, 4, 7, 0, Math.PI * 2); c.fill();
  c.fillStyle = md.col; c.beginPath(); c.arc(0, 4, 5.6, 0, Math.PI * 2); c.fill();
  storyStar(c, 0, 4, 3, md.dark);
  c.restore();
}
function drawJourney(c) {
  const t = G.mapT || 0, from = G.mapFrom | 0, open = storyEase(clamp(t / 0.5, 0, 1));
  const A = journeyStop(from), B = journeyStop(from + 1), goal = JOURNEY_STOPS[JOURNEY_GOAL];
  c.save();
  c.fillStyle = '#21170e'; c.fillRect(0, 0, W, H);   // the table under the map
  if (!A || !B) { c.restore(); return; }             // (a friend's screen with older game files)
  c.save();
  c.translate(W / 2, H / 2); c.scale(0.94 + 0.06 * open, 0.7 + 0.3 * open); c.rotate((1 - open) * -0.04); c.translate(-W / 2, -H / 2);
  c.globalAlpha = open;
  c.drawImage(journeyBase(), 0, 0, W, H);
  text(c, 'THE ROAD TO THE SUPER FORTRESS', W / 2, 44, { size: 26, font: SPOOKY, color: '#a0392b', stroke: 'rgba(234,217,171,0.85)', lw: 4 });
  // The road: done (red), the leg being drawn now, the rest still to come (faint), and on to the goal if it isn't a fort yet.
  const n = LEVELS.length, cur = journeyCurve(A, B, from, A.go);
  const u = storyEase(clamp((t - JOURNEY_DRAW[0]) / (JOURNEY_DRAW[1] - JOURNEY_DRAW[0]), 0, 1));
  c.lineCap = 'round';
  for (let i = 0; i + 1 < n; i++) {
    const a = journeyStop(i), b = journeyStop(i + 1); if (!a || !b || i === from) continue;
    if (i < from) { c.strokeStyle = '#b03a2e'; c.lineWidth = 3; c.setLineDash([9, 6]); } else { c.strokeStyle = 'rgba(90,70,50,0.35)'; c.lineWidth = 2; c.setLineDash([3, 7]); }
    journeyPath(c, journeyCurve(a, b, i, a.go), 0, 1);
  }
  const last = journeyStop(n - 1), goalIn = LEVELS.some(L => L.name === JOURNEY_GOAL);
  if (last && !goalIn) { c.strokeStyle = 'rgba(90,70,50,0.35)'; c.lineWidth = 2; c.setLineDash([3, 7]); journeyPath(c, journeyCurve(last, goal, n - 1, 'walk'), 0, 1); }
  if (u > 0) { c.strokeStyle = '#d0302a'; c.lineWidth = 3.6; c.setLineDash([9, 6]); journeyPath(c, cur, 0, u); }
  c.setLineDash([]); c.lineCap = 'butt';
  // The goal glows, far to the east.
  const pulse = 0.5 + 0.5 * Math.sin(t * 3);
  const g = c.createRadialGradient(goal.x, goal.y - 6, 4, goal.x, goal.y - 6, 48 + pulse * 6);
  g.addColorStop(0, 'rgba(255,214,90,0.55)'); g.addColorStop(1, 'rgba(255,214,90,0)');
  c.fillStyle = g; c.fillRect(goal.x - 60, goal.y - 66, 120, 120);
  // The places: held ones get a red cross, the next one is circled, the ones after are question marks.
  const stops = [];
  for (let i = 0; i < n; i++) { const s = journeyStop(i); if (s) stops.push({ i, s }); }
  if (!goalIn) stops.push({ i: -1, s: goal });
  for (const { i, s } of stops) {
    const isGoal = s === goal, done = i >= 0 && i <= from, next = i === from + 1;
    c.save(); c.translate(s.x, s.y);
    c.globalAlpha = open * (done || next || isGoal ? 1 : 0.45);
    journeyIcon(c, s.icon);
    if (done) { c.strokeStyle = 'rgba(190,40,30,0.85)'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-9, -9); c.lineTo(9, 9); c.moveTo(9, -9); c.lineTo(-9, 9); c.stroke(); }
    if (done && medalOf(i)) { const u = i === from ? clamp((t - JOURNEY_DRAW[0]) / 0.4, 0, 1) : 1; drawMedalDisc(c, 14, -13, medalOf(i), u < 1 ? u * (1 + 0.7 * Math.sin(u * Math.PI)) : 1); }   // your medal there (v0.27; the one you just won pops in)
    if (next && t >= JOURNEY_DRAW[1]) {
      const k = (t - JOURNEY_DRAW[1]) * 3, big = isGoal ? 2 : 1;
      c.strokeStyle = '#d0302a'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(0, isGoal ? -6 : 0, 17 * big + Math.sin(k) * 1.5, 15 * big + Math.sin(k) * 1.5, 0, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
    c.globalAlpha = open;
    if (isGoal) {
      c.font = `10px ${FONT}`;
      const lw = c.measureText('THE SUPER FORTRESS').width, lx = Math.min(s.x, W - 44 - lw / 2), ly = s.y - 46;
      text(c, 'THE SUPER FORTRESS', lx, ly, { size: 10, color: '#a0302a', stroke: 'rgba(234,217,171,0.95)', lw: 3 });
      storyStar(c, lx - lw / 2 - 9, ly, 5, '#d0302a'); storyStar(c, lx + lw / 2 + 9, ly, 5, '#d0302a');
      text(c, i >= 0 ? `${i + 1}. THE GOAL` : 'THE GOAL', s.x, s.y + 24, { size: 8, color: '#a0302a', stroke: 'rgba(234,217,171,0.9)', lw: 3 });
    } else if (done || next) text(c, `${i + 1}. ${LEVELS[i].name}`, s.x, s.y + 20, { size: 9, color: next ? '#a0302a' : STORY_INK, stroke: 'rgba(234,217,171,0.9)', lw: 3 });
    else text(c, '?', s.x + 13, s.y - 10, { size: 11, color: 'rgba(74,52,32,0.55)' });
  }
  // You, travelling along the new leg (it ends up parked just above the next place, so it doesn't hide its picture).
  if (t >= JOURNEY_DRAW[0] - 0.3) {
    const p = cur(u), q = cur(Math.min(1, u + 0.02)), face = q.x >= p.x || u >= 1 ? 1 : -1, [px, py] = B === goal ? [-52, -8] : [-20, -20];
    c.save(); c.translate(p.x + px * u, p.y - 4 + py * u + Math.sin(t * 9) * (u < 1 ? 1.2 : 0)); c.scale(face * 1.25, 1.25);
    journeyIcon(c, A.go);
    c.restore();
  }
  c.restore();
  // The story, along the bottom.
  c.globalAlpha = clamp((t - 0.5) / 0.5, 0, 1);
  fillRR(c, 28, 424, W - 56, 98, 12, 'rgba(18,10,26,0.86)');
  c.strokeStyle = 'rgba(255,210,63,0.35)'; c.lineWidth = 1.5; rr(c, 28, 424, W - 56, 98, 12); c.stroke();
  const toGoal = B === goal;
  text(c, toGoal ? 'LAST STOP!' : `FORT ${from + 2}`, 48, 446, { size: 22, font: SPOOKY, color: '#ff6a5a', align: 'left' });
  text(c, `${LEVELS[from].name.toUpperCase()} HELD!   NEXT: ${LEVELS[from + 1].name.toUpperCase()}`, toGoal ? 182 : 140, 446, { size: 13, color: '#FFD23F', align: 'left' });
  if (!toGoal) {   // how far it is to the Super Fortress, counting down as you travel
    const at = cur(u), miles = Math.round(Math.hypot(goal.x - at.x, goal.y - at.y) * JOURNEY_MILES / 10) * 10;
    text(c, `${miles.toLocaleString('en-US')} MILES TO THE SUPER FORTRESS`, W - 48, 446, { size: 9, color: '#e4dcff', align: 'right' });
  }
  c.font = `15px ${STORY_FONT}`;
  storyWrap(c, A.story, W - 110).slice(0, 2).forEach((ln, k) => text(c, ln, 48, 474 + k * 21, { size: 15, font: STORY_FONT, color: '#f2ecff', align: 'left' }));
  const left = clamp(1 - t / JOURNEY_TIME, 0, 1);
  fillRR(c, W - 178, 506, 136, 5, 2.5, 'rgba(255,255,255,0.12)'); fillRR(c, W - 178, 506, 136 * left, 5, 2.5, 'rgba(255,210,63,0.7)');
  text(c, Net.isGuest ? 'The host goes on...' : IS_TOUCH ? 'Tap to go on' : 'Any key to go on', W - 186, 508, { size: 9, color: '#a99fcc', align: 'right' });
  c.restore();
}

// ---- Radio talk ------------------------------------------------------------------------------
const TALK_CPS = 42, TALK_HOLD = 3.5;   // letters a second; seconds a finished line stays up
const TALK_PARTS = ['start', 'held', 'final'];
// Who talks: name, a few words under it, their colour, the background of their picture, and whether it's over the radio.
const TALKERS = Object.assign(Object.create(null), {
  cmd: { name: 'COMMANDER', sub: 'THE SUPER FORTRESS, ON THE RADIO', col: '#7CFC4A', bg: '#17321f', radio: true },
  you: { name: 'YOU', sub: '', col: '#ff7a59', bg: '#3a2236', radio: false },
  scout: { name: 'SCOUT', sub: 'RIDES AHEAD ON HER DIRT BIKE', col: '#FFD23F', bg: '#33301a', radio: true },
  pilot: { name: 'ACE', sub: 'GUNSHIP PILOT', col: '#5ab8ff', bg: '#16284a', radio: true },
  bo: { name: 'UNCLE BO', sub: 'RUNS THE ROADSIDE ZOO', col: '#ff9a4a', bg: '#3a2a18', radio: false },
  granny: { name: 'GRANNY MAE', sub: 'UP IN THE HOLLOW, ON THE CB RADIO', col: '#f0a0d0', bg: '#3a2236', radio: true },
  cookie: { name: 'COOKIE', sub: 'THE RANCH COOK, ON THE RANCH RADIO', col: '#ffb060', bg: '#3a2414', radio: true },
});
// Every fort's talk, by its name: [who, line]. 'start' = arriving, 'held' = after the last night ('final' for the last fort).
const TALKS = Object.assign(Object.create(null), {
  'Farmhouse Fort': {
    start: [['cmd', '*KSSHT* ...anyone out there? This is COMMANDER, at THE SUPER FORTRESS. Do you read me? Over.'],
      ['you', 'We read you! Our helicopter ran out of fuel... and the zombies followed us. ALL of them.'],
      ['cmd', 'Then build a fort round that farmhouse and hold it! Whatever happens, keep the generator running.']],
    held: [['cmd', 'Great work! Now head east, to THE SUPER FORTRESS. Big walls, big guns... and hot cocoa.'],
      ['you', 'Hot cocoa?! We are ON OUR WAY!']],
  },
  'Forest Fort': {
    start: [['scout', "Hi! I'm SCOUT. I ride ahead on my dirt bike and tell you what's coming. Today: wolves. LOTS of wolves."],
      ['cmd', 'Careful: zombie lumberjacks chop through wooden walls in no time. Build them out of stone!'],
      ['you', 'Zombie lumberjacks. Of course there are zombie lumberjacks.']],
    held: [['scout', 'I found train tracks going south. And a train! It is old, but it still goes CHOO CHOO.'],
      ['cmd', 'Ride it to the desert. And watch your step down there... the sand bites.']],
  },
  'Desert Fort': {
    start: [['scout', 'It is SO hot here, even the zombies are sweating. Wait... are those MUMMIES?'],
      ['cmd', 'Mummies burn fast: use fire! And only here, quicksand swallows small zombies whole.'],
      ['you', 'Quicksand that eats zombies? Best. Sand. EVER.']],
    held: [['cmd', 'The Mummy King is dust! There is an old cargo plane at the airfield. Fly it north.'],
      ['you', 'Um... does anybody here know how to fly a plane?'],
      ['scout', 'How hard can it be? It has a steering wheel!']],
  },
  'Las Vegas': {
    start: [['you', 'Whoa... look at all those LIGHTS! Is this place made of neon?'],
      ['cmd', 'Welcome to Las Vegas! The big show was on tonight... and the zombies came to watch.'],
      ['scout', 'See those giant neon signs out there? Blow up a pole and the whole sign comes CRASHING down on them!'],
      ['cmd', 'Wait for a big crowd under one. They are back up every night.'],
      ['you', 'Why is that zombie wearing a top hat? And where did it just GO?']],
    held: [['cmd', 'The Great Zombini has done his last trick! Nice work.'],
      ['scout', 'I found a MONSTER TRUCK behind the stage! The big dam is that way.'],
      ['you', 'Can monster trucks jump rivers?'],
      ['scout', 'Only one way to find out!']],
  },
  'The Dam': {
    start: [['you', 'That monster truck jumped right over the river! Best. Ride. EVER.'],
      ['cmd', 'You are at the big dam. Its power station still works: guard the generator!'],
      ['cmd', 'Once a night you can open the FLOODGATES: stand at the red lever inside the fort. The water sweeps them away!'],
      ['scout', 'And lightning jumps through water. Zap one wet zombie and you zap them ALL!'],
      ['you', 'Something is splashing in the river. Something with a lot of teeth...']],
    held: [['cmd', 'King Croc is down! Find a boat and follow the river north.'],
      ['scout', 'I found a rubber boat! Hold on tight, we open the floodgates one last time...'],
      ['you', 'Wait, WHAT? Aaaaaah!']],
  },
  'Arctic Outpost': {
    start: [['you', 'Brrr! The river froze solid around our boat. My nose is a popsicle.'],
      ['cmd', 'Welcome to the Arctic Outpost. Look out for zombie penguins: they slide FAST.'],
      ['scout', 'And something BIG is stomping around out there. Something big and hairy...']],
    held: [['cmd', 'The Yeti is down! The road east is buried in snow, so head south. There is an old fort down there...'],
      ['scout', '...right next to a VOLCANO. At least it will be warm!'],
      ['you', 'From popsicle to toast. Great.']],
  },
  'The Volcano': {
    start: [['scout', 'It is SO hot here! The ground is glowing... and there is a river of LAVA in front of the fort!'],
      ['cmd', 'Zombies that wade through the lava burn. But when the volcano ERUPTS, lava bombs fly everywhere...'],
      ['cmd', '...and wooden walls catch FIRE. Build them out of stone!'],
      ['you', 'Note to self: no wooden walls next to the volcano.'],
      ['scout', 'Uh oh. Something with WINGS is circling the crater. Something BIG.']],
    held: [['cmd', 'The Zombie Dragon is down! The volcano is about to blow. Get out of there, NOW!'],
      ['scout', 'There is an old mine train in the tunnel. Everybody in!'],
      ['you', 'Go go GO! Next stop: anywhere that is NOT a volcano!']],
  },
  'Mountain Peak': {
    start: [['you', 'Phew! That mine train went all the way up the mountain. Where are we?'],
      ['scout', 'Welcome to the top of Mountain Peak! The zombies have to climb ALL the way up here. Ha!'],
      ['cmd', 'Use the mountain! Build BOULDER PILES at the edge and roll boulders down on them. Only here!'],
      ['scout', 'And look at all that snow on the slope. Blow it up and... AVALANCHE!'],
      ['you', 'An avalanche of snow on an avalanche of zombies. I LOVE this mountain.'],
      ['cmd', 'Careful: zombie CLIMBERS go right up wooden and stone walls, and the goats JUMP them. Steel stops both.']],
    held: [['cmd', 'The Boulder Giant is down! There is an old army bunker inside the next mountain. Go and see what is left.'],
      ['you', 'Great! Um... how do we get down there?'],
      ['scout', 'I found some tin trays in the kitchen. Last one to the bottom is a rotten zombie!']],
  },
  'The Mountain Bunker': {
    start: [['you', 'A giant steel door IN a mountain? What is this place?'],
      ['cmd', 'An old command bunker. The lab down below had an... accident. Hold the entrance!'],
      ['scout', 'Look at the LAUNCH CONSOLE by the castle! Stand at it and press DOWN: the BIG RED BUTTON!'],
      ['cmd', 'A missile flies up out of the silo and comes down on the horde. Point with the mouse to pick the spot. One missile every wave.'],
      ['you', 'Best. Button. EVER.'],
      ['scout', 'Watch the air vents in the floor: things crawl through the ducts. And shoot those drones before they jam your guns!']],
    held: [['cmd', 'Subject Zero is down for good. Nice work.'],
      ['scout', 'There is a paddle steamer on the river down there. It goes all the way to the big city!'],
      ['you', 'Is it full of zombies?'],
      ['scout', 'Only zombie rats. Probably.']],
  },
  'City Stronghold': {
    start: [['cmd', 'The city is overrun! Hold the stronghold downtown. Three rings of walls, and diggers come from below.'],
      ['you', 'Zombies in the sewers, zombies on the roofs... does ANYONE here not want to eat us?'],
      ['scout', 'The pizza guy. He is a zombie too, but he still delivers.']],
    held: [['scout', 'I found a yellow school bus with the keys still in it! Everybody in!'],
      ['cmd', 'Drive east. The road goes right through a giant cave, then on to the old army base. Over.']],
  },
  'Crystal Caverns': {
    start: [['you', 'It is SO dark in here. Is that... a pair of glowing eyes out there?'],
      ['cmd', 'You are deep inside Crystal Caverns. The road goes right through it. Hold the fort until morning!'],
      ['scout', 'Your guns can only hit what they can SEE. Point your flashlight at them!'],
      ['scout', 'See the giant glowing crystals out there? Shoot one and it BLAZES: it lights up the whole field and zaps the zombies round it!'],
      ['cmd', 'Watch the ceiling too. Things crawl along the roof of this cave...']],
    held: [['cmd', 'The Bat Queen is down! The tunnel out of the cave is clear.'],
      ['you', 'Daylight! I never thought I would miss the sun this much.'],
      ['scout', 'Back on the bus, everyone! Next stop: the old army base.']],
  },
  'Military Base': {
    start: [['cmd', 'Welcome to the army base! The machine guns are ready, and only here can you build ELECTRIC FENCES.'],
      ['scout', 'Zombies with parachutes are falling from the sky! And I can hear a TANK.'],
      ['you', "A zombie... driving a TANK? Who gave a zombie a DRIVER'S LICENSE?!"]],
    held: [['cmd', 'You did it! Bad news, though: the Super Fortress jets are out of fuel. The last working oil rig is out at sea.'],
      ['cmd', 'Hold that rig until the tanker is full. My best pilot will fly you out there.'],
      ['pilot', "This is ACE, your ride! Hop in, buckle up and keep your arms inside the helicopter. Let's GO!"]],
  },
  "Uncle Bo's Roadside Zoo": {
    start: [['pilot', "Low on fuel, folks! I'm putting her down... right next to a zoo?!"],
      ['bo', "Well howdy! Welcome to Uncle Bo's Roadside Zoo, home of the world's biggest gator! Mind the monkeys, they bite."],
      ['bo', "Them zombies got into my parrots, my ostriches AND my raccoons. Them raccoons'll steal your coins right outta your pocket!"],
      ['scout', 'What about the big ones in the pens out there?'],
      ['bo', "Rosie the rhino and Big Bertha? They're on OUR side! Shoot the padlock on their gate and they'll stomp them zombies flat."],
      ['you', 'This is the BEST zoo ever.']],
    held: [['bo', "Whoo-ee! The Silverback King's gone, and my zoo's still standing! Rosie, Bertha, y'all did good."],
      ['bo', "Here, ACE: all the fuel my old tractor pump's got. On the house!"],
      ['pilot', "That gets us as far as Texas. Then we need more for the long hop out to sea."],
      ['bo', "Then you go see my buddy Cookie! He's got a ranch on the prairie, and the best BBQ in the whole South."],
      ['you', 'Did somebody say BBQ?']],
  },
  'Texas Ranch': {
    start: [['pilot', "Texas! That's the ranch, down by the big water tower. Hold on, it's windy out here!"],
      ['cookie', "Howdy, y'all! I'm Cookie. Them zombies done ate my cattle... and now my longhorns are zombies too! Stampedes every night."],
      ['cookie', "Here's a trick: build my BBQ SMOKER out on the field. When she's smokin', no zombie can resist my brisket. They'll stop to EAT, right where you want 'em!"],
      ['scout', 'The grass out there is dry as a bone.'],
      ['cookie', "One spark and the whole prairie BURNS. Blow somethin' up out there and watch it go! Rain puts it out, mind."],
      ['cookie', "And this here's tornado country. When a twister's out there, pull the SIREN by the gate and it'll come a-runnin'. Just not TOO close!"],
      ['cookie', "Oh, and every hand on my ranch gets a LASSO. Rope one of them critters and fling it right back out!"],
      ['you', 'Yee-haw?']],
    held: [['cookie', "Well I'll be! The Rodeo King's been bucked for good. That's some fine ropin', partner."],
      ['cookie', "ACE, your bird's filled right up with Texas fuel. And here's a box of brisket for the road."],
      ['pilot', 'Thanks, Cookie! Everybody in. Next stop: the oil rig!']],
  },
  'Oil Rig at Sea': {
    start: [['pilot', 'Welcome to the oil rig! Nothing but sea for miles. The zombies cannot get here... right?'],
      ['scout', 'Um... they are SWIMMING. Hundreds of them. And they are climbing the ladder!'],
      ['cmd', 'See that oil on the water? Wait until they swim through it, then hit it with a blast or fire. The sea will BURN!'],
      ['scout', 'And lightning jumps through the water, like at the dam. Zap one swimmer, zap them all!'],
      ['you', 'Zombie sharks. Zombie boats. Please tell me there is no giant zombie squid.'],
      ['pilot', '...I am not going to tell you that.']],
    held: [['cmd', 'The tanker is full and the Kraken is CALAMARI! The jets can fly again.'],
      ['pilot', 'Hop on the tanker. We sail up the coast to the capital: the army left something there for you. Something BIG.'],
      ['you', 'I am never eating squid again.']],
  },
  'Florida Swamp': {
    start: [['pilot', 'HURRICANE! We have to wait it out here in the swamp. Hold on to your hats!'],
      ['scout', 'Zombie gators, zombie flamingos... and the swamp water is full of them!'],
      ['cmd', 'Listen: lightning strikes the tallest thing round. Build LIGHTNING RODS out in the swamp.'],
      ['cmd', 'When it hits a rod, the water carries it to every zombie wading round it. ZZZAP!'],
      ['you', 'And if we have no rods?'],
      ['scout', 'Then it hits whatever is tallest... like your tower guns. Build the rods!']],
    held: [['cmd', 'Momma Gator is down and the hurricane is over. The tanker can sail on up the coast.'],
      ['scout', 'I am never complaining about rain again.'],
      ['granny', 'Howdy, y\'all! Granny Mae, up in the hollow, on the CB radio. I hear you need a ride to the capital!'],
      ['granny', 'My old coal train goes right there. Come on up the mountain, I will put the kettle on!'],
      ['pilot', 'You heard her. Everybody in the pickup: next stop, the mountains!']],
  },
  'Appalachian Hollow': {
    start: [['granny', 'Welcome to the hollow, sugar! Now mind that ravine: it is a LONG way down.'],
      ['scout', 'There is only one way across it: that old rope bridge. And here they come!'],
      ['granny', 'See the WINCH by your fort? Wait till that bridge is full of zombies, then press DOWN. Down she goes!'],
      ['granny', 'Then hold DOWN at the winch to wind her back up, and do it all again.'],
      ['you', 'Why are those possums lying on their backs?'],
      ['scout', 'They are PLAYING DEAD. Do not fall for it!']],
    held: [['granny', 'Well, I will be! You ran off the Moth Monster!'],
      ['you', 'It had glowing red eyes. GLOWING. RED. EYES. I am sleeping with the lights on.'],
      ['granny', 'The coal train is all fired up and ready to go. Y\'all come back now, you hear?'],
      ['cmd', 'Get on that train. The army left something BIG for you in the capital!']],
  },
  'Washington DC': {
    start: [['cmd', 'Welcome to the capital! The big parade was going on when the zombies showed up... and they ALL came to watch.'],
      ['scout', 'There is a marching band. Of ZOMBIES. And the drummers make the others march faster!'],
      ['cmd', 'Good news: the army left its secret weapon here. The GUARDIAN MECH! A giant robot suit, parked by the keep.'],
      ['you', 'A GIANT ROBOT?! Can I drive it? Please say I can drive it!'],
      ['cmd', 'At night, stand next to it and press DOWN. It runs on batteries, so save it for when it counts.'],
      ['scout', 'Um... why are the statues in the park walking?']],
    held: [['cmd', 'You beat the Zombie Mech! Robot against robot... and YOU won!'],
      ['you', 'Can we keep the giant robot? Pleeease?'],
      ['cmd', 'Ha! Nice try. The army wants it back.'],
      ['pilot', 'The fast train up the coast is ready. Next stop: the biggest city of all!']],
  },
  'New York City': {
    start: [['cmd', 'Welcome to the biggest city of all! The zombies are coming down the street... right along the old subway tracks.'],
      ['scout', 'There is a train down in that tunnel! And a big signal lever right inside our fort.'],
      ['cmd', 'Pull the lever and the EXPRESS TRAIN comes roaring out of the tunnel. Anything on the tracks goes SPLAT. It comes again every 45 seconds.'],
      ['you', 'A zombie-smashing train. Best. City. EVER.'],
      ['scout', 'Zombie TAXIS too. And is that... a giant BLIMP?']],
    held: [['cmd', 'The blimp is down and the city is ours! You did it!'],
      ['pilot', 'A ferry is waiting in the harbor. Look up the coast: those lights are THE SUPER FORTRESS! For real this time!'],
      ['you', 'Finally! Does it have hot cocoa?'],
      ['cmd', 'It has EVERYTHING. Over and out!']],
  },
  'The Super Fortress': {
    start: [['pilot', 'Welcome to THE SUPER FORTRESS! A TITAN WALL, a power plant, 20 maxed-out guns, jets... and my gunship.'],
      ['cmd', 'At last we meet! Bad news: every zombie in the country followed you here. Tens of THOUSANDS.'],
      ['you', 'Oops. Sorry about that.'],
      ['cmd', "Don't be sorry. Be READY! The biggest horde ever is coming. We stop it here, or nowhere!"]],
    final: [['cmd', 'THE HORDE IS BROKEN! You crossed the whole country, fort by fort. Bravest survivors EVER!'],
      ['pilot', 'Best. Mission. EVER. Who wants a victory ride in the gunship?'],
      ['you', 'Us! But first... where is that hot cocoa you promised?'],
      ['cmd', 'Ha! Hot cocoa for EVERYONE! COMMANDER, over and out.']],
  },
});
const TALK_KEYS = Object.keys(TALKS);
const talkLines = tk => (tk ? TALKS[TALK_KEYS[tk.n]][TALK_PARTS[tk.p]] : null);
const talkLine = tk => { const lines = talkLines(tk); return lines ? lines[tk.i] : null; };

function startTalk(name, part) {
  if (Net.isGuest) return false;   // a guest's talk comes from the host
  const n = TALK_KEYS.indexOf(name), p = TALK_PARTS.indexOf(part);
  if (n < 0 || p < 0 || !Array.isArray(TALKS[name][part]) || !TALKS[name][part].length) return false;
  G.talk = { n, p, i: 0, k: 0, wait: 0, age: 0, said: -1 };   // said = the line whose sound has played
  return true;
}
const talkHidden = () => !!(G.banner && G.banner.t < G.banner.dur);   // a big banner is in the box's place: wait

function talkGo() {   // the next line, or the end of the talk
  const tk = G.talk, lines = talkLines(tk);
  if (!lines || tk.i + 1 >= lines.length) { G.talk = null; return; }
  tk.i++; tk.k = 0; tk.wait = 0;
}
function updateTalk(dt) {
  const tk = G.talk, ln = talkLine(tk);
  if (!ln) { G.talk = null; return; }
  if (G.state === 'paused' || talkHidden()) return;
  if (tk.said !== tk.i && !Net.isGuest) { tk.said = tk.i; Sound.play(TALKERS[ln[0]].radio ? 'radio' : 'click'); }   // (a guest hears the host's)
  tk.age += dt;
  if (tk.k < ln[1].length) { tk.k = Math.min(ln[1].length, tk.k + dt * TALK_CPS); return; }
  if (Net.isGuest) return;
  tk.wait += dt;
  if (tk.wait >= TALK_HOLD) talkGo();
}
function talkNext() {
  const tk = G.talk, ln = talkLine(tk);
  if (!ln || talkHidden()) return false;
  if (tk.k < ln[1].length) tk.k = ln[1].length;
  else if (!Net.isGuest) talkGo();
  return true;
}
function talkSnap() { const tk = G.talk; return tk && talkLine(tk) ? [tk.n, tk.p, tk.i, Math.floor(tk.k)] : null; }
function applyTalkSnap(a) {   // a guest: only numbers, checked against TALKS; anything else clears the talk
  const ok = Array.isArray(a) && a.length >= 4 && a.slice(0, 4).every(Number.isInteger) && a[0] >= 0 && a[0] < TALK_KEYS.length && a[1] >= 0 && a[1] < TALK_PARTS.length;
  const lines = ok ? TALKS[TALK_KEYS[a[0]]][TALK_PARTS[a[1]]] : null;
  if (!Array.isArray(lines) || !(a[2] >= 0 && a[2] < lines.length)) { G.talk = null; return false; }
  const k = clamp(a[3], 0, lines[a[2]][1].length), tk = G.talk;
  if (tk && tk.n === a[0] && tk.p === a[1] && tk.i === a[2]) tk.k = Math.max(tk.k, k);   // (it types on between snapshots)
  else G.talk = { n: a[0], p: a[1], i: a[2], k, wait: 0, age: tk ? tk.age : 0, said: a[2] };
  return true;
}

// The pictures of who is talking, in the game's cartoon style: a head of 10 around (0, 0), looking a little to the right.
function talkFace(c, who, talking) {
  const open = talking && Math.floor(G.t * 9) % 2 === 0;
  const eye = (x, y) => { circle(c, x, y, 1.6, '#1d1d24'); circle(c, x + 0.5, y - 0.6, 0.55, '#ffffff'); };
  const mouth = (x, y, w) => {
    if (open) { c.fillStyle = '#6a1e22'; c.beginPath(); c.ellipse(x, y + 0.3, w * 0.34, 1.5, 0, 0, Math.PI * 2); c.fill(); }
    else { c.strokeStyle = '#7a3a2a'; c.lineWidth = 1.1; c.lineCap = 'round'; c.beginPath(); c.arc(x, y - 2.2, w * 0.5, 0.3 * Math.PI, 0.7 * Math.PI); c.stroke(); c.lineCap = 'butt'; }
  };
  const nose = (col) => { c.strokeStyle = col; c.lineWidth = 1; c.lineCap = 'round'; c.beginPath(); c.arc(3.5, 3, 1.3, -0.45 * Math.PI, 0.55 * Math.PI); c.stroke(); c.lineCap = 'butt'; };
  const cap = (col, dark) => {   // a cap with its peak to the front
    c.fillStyle = col; c.beginPath(); c.arc(0, -2.6, 10.5, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fill();
    c.fillStyle = dark; c.beginPath(); c.ellipse(8, -3.4, 8, 2, -0.08, 0, Math.PI * 2); c.fill();
    c.fillRect(-10.3, -4.6, 18, 1.6);
  };
  switch (who) {
    case 'you': {   // a kid with a red cap
      fillRR(c, -15, 10, 30, 22, 9, '#e0533d'); c.fillStyle = 'rgba(255,255,255,.85)'; c.fillRect(-15, 18, 30, 3);
      c.fillStyle = '#d9a766'; c.fillRect(-3.5, 6, 7, 6);
      circle(c, 0, 0, 10, '#f1c27d');
      c.fillStyle = '#5a3a1e'; c.fillRect(-10.2, -4, 5, 7);
      circle(c, -8.9, 1.6, 2.2, '#d9a766');
      cap('#e0533d', '#b83e2c');
      c.fillStyle = '#5a3a1e'; c.fillRect(-0.8, -2.6, 3.4, 1.1); c.fillRect(4.4, -2.6, 3.4, 1.1);
      eye(0.9, 0.2); eye(6, 0.2); nose('#d9a766');
      c.fillStyle = 'rgba(240,110,90,.35)'; circle(c, -2.4, 4, 1.8); circle(c, 8.6, 4, 1.4);
      mouth(4, 6.6, 5);
      break;
    }
    case 'bo': {   // Uncle Bo: a straw hat, a big grey beard, red-checked shirt and denim overalls (v0.33)
      fillRR(c, -15, 10, 30, 22, 8, '#c8372b'); c.fillStyle = '#e8d8c8'; for (let x = -13; x < 14; x += 5) c.fillRect(x, 10, 2, 22);   // the checked shirt
      fillRR(c, -9, 14, 18, 18, 3, '#3a5a8a'); c.fillStyle = '#2a4a7a'; c.fillRect(-9, 14, 3, 18); c.fillRect(6, 14, 3, 18); circle(c, -5, 16, 1.2, '#e8c040'); circle(c, 5, 16, 1.2, '#e8c040');   // overalls
      circle(c, 0, 0, 10, '#e8b088');
      c.fillStyle = '#d8d4cc'; c.beginPath(); c.moveTo(-9, 1); c.quadraticCurveTo(0, 18, 9, 1); c.quadraticCurveTo(0, 7, -9, 1); c.fill();   // the beard
      eye(-3.2, -0.6); eye(3.2, -0.6); nose('#c88a68');
      c.fillStyle = '#d8d4cc'; c.fillRect(-5.5, -3.6, 3.6, 1.1); c.fillRect(2, -3.6, 3.6, 1.1);   // bushy eyebrows
      mouth(0, 5.2, 4);
      c.fillStyle = '#e8c870'; c.beginPath(); c.ellipse(0, -6.5, 15, 3.2, 0, 0, Math.PI * 2); c.fill();   // the straw hat
      c.fillStyle = '#d8b860'; c.beginPath(); c.ellipse(0, -9, 8.5, 6, 0, Math.PI, Math.PI * 2); c.fill(); c.fillRect(-8.5, -9.5, 17, 3);
      c.fillStyle = '#b83a2a'; c.fillRect(-8.5, -8.4, 17, 1.6);
      c.strokeStyle = 'rgba(120,90,40,.5)'; c.lineWidth = 0.6; for (let x = -12; x <= 12; x += 3) { c.beginPath(); c.moveTo(x, -7.5); c.lineTo(x * 1.15, -5.5); c.stroke(); }
      break;
    }
    case 'granny': {   // Granny Mae: grey hair in a bun, round glasses, rosy cheeks and a flowery shawl (v0.35)
      fillRR(c, -15, 10, 30, 22, 9, '#8a4a7a'); c.fillStyle = '#f4c8e4'; for (const [x, y] of [[-10, 15], [-3, 21], [5, 14], [10, 22], [-8, 27], [3, 28]]) circle(c, x, y, 1.7);   // the shawl, with little flowers
      c.fillStyle = '#e8b896'; c.fillRect(-3.5, 6, 7, 5);
      circle(c, 0, 0, 10, '#f0c4a0');
      c.fillStyle = '#e2e2e8'; c.beginPath(); c.ellipse(0, -5, 10.6, 6, 0, Math.PI, Math.PI * 2); c.fill(); circle(c, -9.6, -1, 2.4); circle(c, 0, -12.5, 5);   // her hair and the bun
      c.strokeStyle = '#c8c8d0'; c.lineWidth = 0.7; c.beginPath(); c.arc(0, -12.5, 3, 0.3, 2.6); c.stroke();
      eye(-3.2, -0.4); eye(3.6, -0.4); nose('#d0907a');
      c.strokeStyle = '#6a4a3a'; c.lineWidth = 0.9; c.beginPath(); c.arc(-3.2, -0.4, 2.9, 0, Math.PI * 2); c.moveTo(6.5, -0.4); c.arc(3.6, -0.4, 2.9, 0, Math.PI * 2); c.moveTo(-0.3, -0.6); c.lineTo(0.7, -0.6); c.stroke();   // round glasses
      c.fillStyle = 'rgba(240,110,120,.35)'; circle(c, -6.4, 4, 2); circle(c, 7.4, 4, 1.8);
      mouth(0.6, 5.6, 4.4);
      break;
    }
    case 'cookie': if (typeof drawCookieFace === 'function') drawCookieFace(c, open); break;   // Cookie, the ranch cook (v0.38, js/specials.js)
    case 'cmd': {   // an old soldier in a plain cap, with a radio headset and a big grey moustache
      fillRR(c, -15, 10, 30, 22, 8, '#56663a'); poly(c, [-3.5, 10, 3.5, 10, 0, 15], '#d8d0b0'); poly(c, [-7, 9.5, 0, 15, -9, 16], '#45542d'); poly(c, [7, 9.5, 0, 15, 9, 16], '#45542d');
      c.fillStyle = '#c99470'; c.fillRect(-3.5, 6, 7, 5);
      circle(c, 0, 0, 10, '#e2a97e');
      c.fillStyle = '#c4c4c4'; c.fillRect(-10, -4, 4.5, 7);
      cap('#5a6b3c', '#3e4a29');
      c.strokeStyle = '#26262c'; c.lineWidth = 2; c.beginPath(); c.arc(-1, -1, 11.6, Math.PI * 0.9, Math.PI * 1.62); c.stroke();   // the headset
      circle(c, -8.4, 1.8, 3.8, '#2a2a30'); circle(c, -8.4, 1.8, 1.9, '#4a4a55');
      fillRR(c, -1.6, -2.8, 4.6, 1.6, 0.8, '#e0e0e0'); fillRR(c, 3.8, -2.8, 4.4, 1.6, 0.8, '#e0e0e0');
      eye(0.9, 0.3); eye(6, 0.3); nose('#c08060');
      c.fillStyle = '#d4d4d4'; c.beginPath(); c.ellipse(2.6, 4.8, 3.6, 1.7, 0.1, 0, Math.PI * 2); c.ellipse(6.6, 4.8, 3, 1.6, -0.1, 0, Math.PI * 2); c.fill();
      if (open) { c.fillStyle = '#6a1e22'; c.beginPath(); c.ellipse(4.6, 7.4, 2, 1.2, 0, 0, Math.PI * 2); c.fill(); }
      c.strokeStyle = '#2a2a30'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-6.6, 4.4); c.quadraticCurveTo(-4, 9.6, 1.6, 8.2); c.stroke();   // the microphone
      circle(c, 2, 8, 1.7, '#3a3a44');
      break;
    }
    case 'pilot': {   // Ace: a flying helmet with the visor down
      fillRR(c, -15, 10, 30, 22, 8, '#5d6d7e'); c.fillStyle = '#3e4a56'; c.fillRect(-0.6, 12, 1.2, 20); poly(c, [-7, 9.5, 0, 14, -9, 15], '#4a5866'); poly(c, [7, 9.5, 0, 14, 9, 15], '#4a5866');
      c.fillStyle = '#e8b896'; c.fillRect(-3.5, 6, 7, 5);
      circle(c, 0, 0, 10, '#f0c8a0');
      c.save(); c.beginPath(); c.arc(0, -0.6, 11.4, Math.PI * 0.9, Math.PI * 2.1); c.closePath();
      c.fillStyle = '#e6ebef'; c.fill(); c.clip(); c.fillStyle = '#5ab8ff'; c.fillRect(-2, -14, 4, 12); c.restore();
      circle(c, -8.6, 1, 3.6, '#cfd6dc'); c.strokeStyle = '#9aa4ae'; c.lineWidth = 0.8; c.beginPath(); c.arc(-8.6, 1, 3.6, 0, Math.PI * 2); c.stroke();
      const vg = c.createLinearGradient(0, -5, 0, 3); vg.addColorStop(0, '#2a5a9a'); vg.addColorStop(1, '#14284a');
      fillRR(c, -3, -4.6, 15.5, 7.4, 3.6, vg);
      c.strokeStyle = 'rgba(210,240,255,.85)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, -2.8); c.lineTo(7, -3.2); c.stroke();
      circle(c, -3.4, -1, 1.3, '#9aa4ae');
      c.strokeStyle = '#4a4a52'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-7, 4.4); c.quadraticCurveTo(-4, 9.4, 1, 9.8); c.stroke();
      mouth(4.6, 6.4, 4.6);
      break;
    }
    case 'scout': {   // Scout: goggles up on her forehead, a red bandana and a ponytail
      fillRR(c, -15, 10, 30, 22, 8, '#3f7a4a'); poly(c, [-8, 9, 8, 9, 0, 17], '#d8443a'); c.fillStyle = '#f2e6cc'; circle(c, -3, 11.5, 0.7); circle(c, 3, 11.5, 0.7); circle(c, 0, 14, 0.7);
      c.fillStyle = '#2a1a12'; c.beginPath(); c.ellipse(-11.5, 3, 3.4, 7.5, 0.35, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#a8743f'; c.fillRect(-3.5, 6, 7, 4);
      circle(c, 0, 0, 10, '#c68d5a');
      c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(0, -0.6, 10.5, Math.PI * 0.94, Math.PI * 2.02); c.closePath(); c.fill();
      poly(c, [-2, -6, 9, -6, 10, -2.4, 4, -4.2, 1, -2.6], '#2a1a12');
      circle(c, -8.9, 1.6, 2.2, '#a8743f');
      c.fillStyle = '#3a3a3a'; c.fillRect(-7.4, -7.4, 18, 2.2);
      for (const x of [1.6, 7.4]) { circle(c, x, -6.6, 3, '#5a5a62'); circle(c, x, -6.6, 2.1, '#8ad8ff'); circle(c, x + 0.7, -7.3, 0.6, '#ffffff'); }
      eye(0.9, 0.8); eye(6, 0.8); nose('#a8743f');
      c.fillStyle = '#8a5a30'; for (const [x, y] of [[-2.4, 3.6], [-1, 4.4], [8, 3.6], [9, 4.4]]) c.fillRect(x, y, 0.8, 0.8);
      mouth(4, 6.8, 5.4);
      break;
    }
  }
}

// Under the HUD's top bar (lower with 3-4 players' panels, and on tablets, where the gun buttons are up there).
// On phones and tablets in the day the HTML day bar is at the top, so the box goes down to the middle (y 252-340).
const talkBox = () => ({ x: (W - 640) / 2, y: IS_TOUCH && G.state === 'day' ? 252 : G.players.length > 2 ? 198 : IS_TOUCH ? 144 : 118, w: 640, h: 88 });
function drawTalk(c) {
  const tk = G.talk, ln = talkLine(tk);
  if (!ln || talkHidden()) return;
  const who = TALKERS[ln[0]] || TALKERS.cmd, str = ln[1], lines = talkLines(tk);
  const { x: bx, y: by, w: bw, h: bh } = talkBox();
  const typing = tk.k < str.length;
  c.save();
  c.globalAlpha = clamp(tk.age * 5, 0, 1);
  fillRR(c, bx, by, bw, bh, 14, 'rgba(12,8,26,0.88)');
  c.strokeStyle = who.col; c.lineWidth = 1.5; c.globalAlpha *= 0.7; rr(c, bx + 0.75, by + 0.75, bw - 1.5, bh - 1.5, 13.5); c.stroke(); c.globalAlpha /= 0.7;
  // the picture, in a little frame (crackly when it's over the radio)
  const fx = bx + 9, fy = by + 8, fs = 72;
  c.save();
  rr(c, fx, fy, fs, fs, 10); c.clip();
  const bg = c.createRadialGradient(fx + fs / 2, fy + fs * 0.4, 4, fx + fs / 2, fy + fs / 2, fs * 0.75);
  bg.addColorStop(0, shade(who.bg, 0.6)); bg.addColorStop(1, who.bg);
  c.fillStyle = bg; c.fillRect(fx, fy, fs, fs);
  const jit = who.radio && typing && hash(Math.floor(G.t * 20)) > 0.8 ? 1 : 0;
  c.save(); c.translate(fx + fs / 2 - 2 + jit, fy + fs * 0.47); c.scale(2.45, 2.45); talkFace(c, ln[0], typing); c.restore();
  if (who.radio) {
    c.fillStyle = 'rgba(0,0,0,0.14)'; for (let y = fy; y < fy + fs; y += 3) c.fillRect(fx, y, fs, 1);
    for (let i = 0; i < 3; i++) { const h = hash(Math.floor(G.t * 16) * 7 + i); c.fillStyle = `rgba(220,255,230,${(0.08 + 0.14 * h).toFixed(2)})`; c.fillRect(fx, fy + h * fs, fs, 1 + h * 2); }
  }
  c.restore();
  c.strokeStyle = who.col; c.lineWidth = 2; rr(c, fx, fy, fs, fs, 10); c.stroke();
  // the name, the words, and ▶ when the line is done
  const tx = fx + fs + 14, tw = bx + bw - 22 - tx;
  text(c, who.name, tx, by + 19, { size: 14, color: who.col, align: 'left' });
  const nw = c.measureText(who.name).width;
  if (who.radio) {   // radio waves
    c.strokeStyle = who.col; c.lineWidth = 1.4;
    for (let k = 1; k <= 3; k++) { c.globalAlpha = typing ? 0.35 + 0.65 * ((Math.floor(G.t * 8) + k) % 3 === 0 ? 1 : 0.3) : 0.4; c.beginPath(); c.arc(tx + nw + 6, by + 19, k * 3.4, -0.7, 0.7); c.stroke(); }
    c.globalAlpha = clamp(tk.age * 5, 0, 1);
  }
  if (who.sub) text(c, who.sub, tx + nw + (who.radio ? 22 : 10), by + 20, { size: 8, color: '#a99fcc', align: 'left' });
  if (lines.length > 1) text(c, `${tk.i + 1}/${lines.length}`, bx + bw - 16, by + 18, { size: 9, color: '#a99fcc', align: 'right' });
  c.font = `15px ${STORY_FONT}`;
  let left = Math.floor(tk.k);
  storyWrap(c, str, tw).slice(0, 3).forEach((row, k) => {
    if (left > 0) text(c, row.slice(0, left), tx, by + 42 + k * 20, { size: 15, font: STORY_FONT, color: '#f2ecff', align: 'left' });
    left -= row.length + 1;
  });
  if (!typing && Math.floor(G.t * 2.5) % 2 === 0) poly(c, [bx + bw - 22, by + bh - 20, bx + bw - 12, by + bh - 14, bx + bw - 22, by + bh - 8], who.col);
  c.restore();
}

// ---- The credits ----------------------------------------------------------------------------
const CRED_SKIP = 1.5, CRED_SPEED = 52, CRED_HOLD = 4;   // pixels a second; seconds the last line stays up
const CRED_STYLE = {   // size, font, colour, height of the line
  title: [34, SPOOKY, '#7CFC4A', 52], sub: [13, FONT, '#b3a9d6', 30], head: [12, FONT, '#FFD23F', 26],
  name: [20, FONT, '#ffffff', 34], small: [13, STORY_FONT, '#e4dcff', 21], gap: [0, FONT, '', 26],
  big: [30, FONT, '#ffffff', 56], end: [40, SPOOKY, '#ff5a5a', 60],
};
// The lines, worked out once: [style, text]. Long ones are wrapped when they're laid out.
function credLines() {
  if (credLines.cache) return credLines.cache;
  const L = [['title', "JACOB'S ZOMBIE FORTRESS"], ['sub', `PART 2 OF JACOB'S ZOMBIE SURVIVAL  ·  VERSION ${VERSION}`], ['gap'],
    ['head', 'GAME BY'], ['name', 'Jacob (age 9)'], ['small', 'with his Dad'], ['gap'],
    ['head', 'MADE WITH'], ['name', 'Claude Code'], ['gap'],
    ['head', 'TESTED BY'], ['name', 'Family and friends, on home Wi-Fi'], ['gap'],
    ['head', 'THE ROAD TO THE SUPER FORTRESS']];
  LEVELS.forEach((lv, i) => lv.endless || L.push(['small', `${i + 1}.  ${lv.name}  ·  ${lv.finale || !lv.boss ? 'the biggest horde ever' : lv.boss}`]));
  L.push(['gap'], ['head', 'ON THE RADIO'], ['small', 'COMMANDER  ·  at THE SUPER FORTRESS, the whole way'], ['small', 'SCOUT  ·  on her dirt bike, always one fort ahead'],
    ['small', 'ACE  ·  gunship pilot, best ride in the country'], ['gap'],
    ['head', 'STARRING'], ['small', 'Thousands of Walkers  ·  as "Zombie in the back"'], ['small', 'The Big Bad Ram  ·  as himself'],
    ['small', 'Bigfoot  ·  (we have photos, they are a bit blurry)'], ['small', 'Zombie Lumberjacks  ·  they really, really hate walls'],
    ['small', 'Zombie Groundhogs  ·  the generator snack team'], ['small', 'The Woolly Mammoth  ·  needs a haircut'],
    ['small', 'Paratroopers  ·  dropping in uninvited'], ['small', 'The Zombie Tank  ·  honk honk'], ['gap'],
    ['head', 'AND THE REST OF THE HORDE'],
    ['small', 'Runners, leapers, brutes, giants and bloaters. Bomb Carriers, Junk Throwers, Riot Zombies, Screamers, Diggers, Mummies and Juggernauts. Zombie dogs, sheep, crows, bears, penguins, rattlesnakes, spiders, scorpions, moles, beetles, bulls, gorillas and Giant Sand Worms. Zombie helicopters and troop trucks, too.'],
    ['gap'], ['head', 'SPECIAL THANKS'], ['small', 'The generator, for never giving up'], ['small', 'Every wall that got smashed... and built again'],
    ['small', 'The quicksand (it was VERY hungry)'], ['small', 'Hot cocoa'], ['gap'],
    ['head', 'MUSIC AND SOUNDS'], ['small', 'Every sound is made in code, right there while you play'], ['gap'],
    ['head', 'FONTS'], ['small', 'Bungee by The Bungee Project Authors'], ['small', 'Creepster by Font Diner'],
    ['small', 'Rubik by The Rubik Project Authors'], ['small', '(SIL Open Font License)'], ['gap'],
    ['small', 'Every picture in this game is drawn in code, too.'], ['gap'], ['gap'],
    ['big', 'THANKS FOR PLAYING!'], ['gap'], ['end', 'THE END... FOR NOW'], ['sub', 'MORE FORTS ARE COMING']);
  return (credLines.cache = L);
}
// Where every line goes (wrapped to fit) and how far the roll goes. Measured once, on a canvas of its own.
function credLayout() {
  if (credLayout.cache) return credLayout.cache;
  const c = document.createElement('canvas').getContext('2d'), rows = [];
  let y = 0, stop = 0;
  for (const [style, str] of credLines()) {
    const [size, font, col, h] = CRED_STYLE[style];
    if (style === 'gap') { y += h; continue; }
    c.font = `${size}px ${font}`;
    for (const p of style === 'small' ? storyWrap(c, str, 640) : [str]) { if (style === 'end') stop = y; rows.push({ y, text: p, size, font, col, style }); y += h; }
  }
  return (credLayout.cache = { rows, stopAt: stop - H / 2 + 20 });   // "THE END... FOR NOW" stops in the middle of the screen
}
const CRED_START = 70;   // the roll starts this far up, so the title shows at once
const credEnd = () => (credLayout().stopAt + H - CRED_START) / CRED_SPEED + CRED_HOLD;

function startCredits() {
  G.credT = 0; G.credPrev = true; G.credEnded = false;   // a controller button still held has to be let go first
  if (typeof hideOverlays === 'function') hideOverlays();
  setState('credits');
  Sound.play('levelup');
}
function updateCredits(dt) {
  if (G.state !== 'credits') return;
  G.credT = Math.min((G.credT || 0) + dt, 1e4);
  if (Net.isGuest) return;
  const pad = STORY_PADS.some(k => keys[k]);
  if (pad && !G.credPrev) skipCredits();
  G.credPrev = pad;
  if (G.state === 'credits' && G.credT >= credEnd()) endCredits();
}
function skipCredits() { if (G.state === 'credits' && !Net.isGuest && G.credT >= CRED_SKIP) endCredits(); }
function endCredits() { if (G.credEnded) return; G.credEnded = true; afterCredits(); }
function creditsSnap() { return [Math.round((G.credT || 0) * 100) / 100]; }
function applyCreditsSnap(a) { if (!Array.isArray(a) || !Number.isFinite(a[0])) return false; G.credT = clamp(a[0], 0, 1e4); return true; }

// The cast, walking home along the bottom (made once).
function credWalkers() {
  if (credWalkers.list) return credWalkers.list;
  const kinds = ['walker', 'runner', 'mummy', 'brute', 'lumberjack', 'walker', 'tiny', 'juggernaut', 'bloater', 'para'].filter(k => ZTYPES[k]);
  return (credWalkers.list = kinds.map((type, i) => Object.assign(makeZombieBody(type, [i % 3, i % 4, i % 5], 1), {
    x: 0, y: 0, facing: -1, walkT: i, phase: i * 1.7, flash: 0, dead: false, deadT: 0, atkAnim: 0, pose: 0, rage: 0, onGround: true, gap: i * 104,
  })));
}
// THE SUPER FORTRESS at night on the right, its searchlights, its guns, the gunship, a jet going over, and fireworks.
function credScene(c, t) {
  const base = H - 52;
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 5; k++) {   // fireworks, on both sides
    const j = Math.floor(t / 0.85) - k; if (j < 0) continue;
    const age = t - j * 0.85; if (age > 1.9) continue;
    const x = j % 2 ? 690 + hash(j * 3.7) * 220 : 50 + hash(j * 5.3) * 170, y = 70 + hash(j * 7.1) * 150, rad = 64 * storyEase(Math.min(1, age / 0.8));
    const col = ['#ff5a5a', '#FFD23F', '#7CFC4A', '#5ab8ff', '#ff9af2'][j % 5], drop = age * age * 16;
    c.globalAlpha = clamp(1.25 - age / 1.5, 0, 1); c.strokeStyle = col; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath();
    for (let s = 0; s < 22; s++) { const a = s / 22 * Math.PI * 2, r0 = rad * 0.72; c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 + drop); c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad + drop); }
    c.stroke(); c.lineCap = 'butt';
    if (age < 0.2) circle(c, x, y, 16 * (1 - age / 0.2), '#ffffff');
  }
  c.globalAlpha = 1;
  for (const [x, y, k] of [[658, base - 118, 0], [878, base - 108, 2]]) {   // searchlights
    const a = -Math.PI / 2 + Math.sin(t * 0.55 + k) * 0.7, len = 420, beam = c.createLinearGradient(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len);
    beam.addColorStop(0, 'rgba(255,244,192,0.16)'); beam.addColorStop(1, 'rgba(255,244,192,0)');
    c.fillStyle = beam; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a - 0.08) * len, y + Math.sin(a - 0.08) * len); c.lineTo(x + Math.cos(a + 0.08) * len, y + Math.sin(a + 0.08) * len); c.fill();
  }
  c.restore();
  const jx = W + 200 - ((t * 330) % 2600);   // a jet going over now and then
  if (jx > -120 && jx < W + 120) {
    c.fillStyle = 'rgba(200,200,230,0.18)'; c.fillRect(jx + 18, 141, 260, 2);
    poly(c, [jx - 20, 140, jx + 16, 137, jx + 22, 142, jx + 16, 146], '#0c0a18'); poly(c, [jx - 2, 141, jx + 10, 128, jx + 14, 128, jx + 8, 141], '#0c0a18'); poly(c, [jx + 12, 141, jx + 20, 132, jx + 23, 132, jx + 20, 141], '#0c0a18');
  }
  const hx = 760 + Math.cos(t * 0.4) * 110, hy = 206 + Math.sin(t * 1.1) * 10;   // Ace's gunship, keeping watch
  c.fillStyle = '#0c0a18'; c.beginPath(); c.ellipse(hx, hy, 18, 8, 0, 0, Math.PI * 2); c.fill();
  c.fillRect(hx - 36, hy - 2, 20, 4); c.fillRect(hx - 30 + Math.sin(t * 40) * 3, hy - 14, 60, 1.6); c.fillRect(hx - 1, hy - 13, 2, 6);
  circle(c, hx + 17, hy + 1, 1.6, Math.floor(t * 2) % 2 ? '#ff4a4a' : '#7CFC4A');
  // the fortress
  const dark = '#140f26', lit = '#ffd86a';
  c.fillStyle = 'rgba(200,200,230,0.10)'; for (let k = 0; k < 4; k++) { const a = (t * 0.25 + k / 4) % 1; circle(c, 916 + a * 14, base - 104 - a * 70, 9 + a * 14); }   // steam from the power plant
  c.fillStyle = dark;
  c.beginPath(); c.moveTo(886, base); c.quadraticCurveTo(902, base - 50, 894, base - 100); c.lineTo(936, base - 100); c.quadraticCurveTo(928, base - 50, 946, base); c.fill();
  c.fillRect(620, base - 56, W - 620, 56);
  for (let x = 620; x < W; x += 14) c.fillRect(x, base - 64, 8, 8);
  for (const [x, h] of [[642, 118], [862, 108]]) { c.fillRect(x, base - h, 32, h); for (let k = 0; k < 4; k++) c.fillRect(x - 2 + k * 9, base - h - 7, 6, 7); c.fillRect(x + 26, base - h + 10, 26, 5); }   // towers and big guns
  c.fillRect(726, base - 140, 96, 140); c.beginPath(); c.arc(774, base - 140, 44, Math.PI, 0); c.fill();   // the keep and its dome
  c.fillRect(772, base - 214, 4, 32);
  c.save(); c.translate(774, base - 216); c.scale(Math.cos(t * 1.3), 1); c.fillStyle = '#2a2244'; c.beginPath(); c.ellipse(0, 0, 16, 5, 0, 0, Math.PI * 2); c.fill(); c.restore();   // the radar dish
  c.fillStyle = lit;
  for (let k = 0; k < 12; k++) if (hash(k * 13 + Math.floor(t / 3)) > 0.3) c.fillRect(738 + (k % 4) * 20, base - 124 + Math.floor(k / 4) * 30, 7, 10);
  for (const [x, y] of [[652, base - 100], [652, base - 70], [872, base - 90], [872, base - 60]]) c.fillRect(x, y, 6, 8);
  circle(c, 774, base - 214, 2, Math.floor(t * 1.5) % 2 ? '#ff4a4a' : '#ffaa4a');
}

function drawCredits(c) {
  const t = G.credT || 0, lay = credLayout();
  c.save();
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0a0718'); g.addColorStop(0.7, '#1c1238'); g.addColorStop(1, '#2a1a3a');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  drawStars(c, 0.6);
  circle(c, 150, 86, 30, '#f4e7b2'); circle(c, 140, 78, 5, '#e2d39a'); circle(c, 160, 96, 3.5, '#e2d39a');
  credScene(c, t);
  // the words, rolling up (and stopping on THE END... FOR NOW)
  const scroll = Math.min(CRED_START + t * CRED_SPEED, lay.stopAt + H);
  for (const r of lay.rows) {
    const y = H - scroll + r.y;
    if (y < -60 || y > H - 112) continue;   // (they fade in above the zombies' heads)
    c.globalAlpha = clamp((y + 40) / 120, 0, 1) * clamp((H - 112 - y) / 70, 0, 1);
    text(c, r.text, W / 2, y, { size: r.size, font: r.font, color: r.col, stroke: r.style === 'small' ? 'rgba(10,6,24,0.7)' : 'rgba(0,0,0,0.6)', lw: r.style === 'title' || r.style === 'end' ? 5 : 3 });
  }
  c.globalAlpha = 1;
  // the zombies walking home along the bottom, on a little hill of grass
  c.fillStyle = '#120d1e'; c.fillRect(0, H - 52, W, 52);
  c.fillStyle = '#1e1630'; for (let x = 0; x < W; x += 6) c.fillRect(x, H - 54 - hash(x) * 5, 2, 6);
  for (const z of credWalkers()) {
    z.x = W + 80 - ((t * 34 + z.gap) % (W + 160)); z.y = H - 50; z.walkT = t * 4 + z.phase;
    c.save(); c.translate(z.x, z.y); c.scale(0.8, 0.8); c.translate(-z.x, -z.y); drawZombie(c, z); c.restore();   // a bit smaller: they're further back
  }
  if (t > CRED_SKIP && !Net.isGuest) text(c, IS_TOUCH ? 'Tap to skip' : 'Any key to skip', W - 14, H - 14, { size: 9, color: 'rgba(200,190,230,0.55)', align: 'right' });
  c.restore();
}
