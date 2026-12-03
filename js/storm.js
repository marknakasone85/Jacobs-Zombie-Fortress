'use strict';
// v0.34 FLORIDA SWAMP (the owner: "something with florida with crabs gators, etc"; and "the aerial animals make you think a
// little and the burrowing ones that get in"). A fort on the edge of the swamp, the night a hurricane comes in.
//
// THE SWAMP WATER: past L.swamp the field is shallow water (isWet in js/fort.js counts it): it carries electricity, so the
// Tesla Gun's lightning and zap barrels jump through it (waterZap), and so does the storm's.
//
// THE LIGHTNING (L.hurricane, G.hurri = { cd, warn, bolt }): every STORM.every seconds lightning strikes the TALLEST thing
// round. That's a LIGHTNING ROD (TRAPS.rod, only in the swamp) when you've built one: the rod with the most zombies in the
// water round it. The strike runs down the rod into the water and zaps every zombie wading within the rod's reach (T.zap,
// T.dmg x the fort's toughness x STORM.rodK, a stun). With no rod, it strikes anywhere: out on the field (a small zap), or
// now and then (STORM.fortHit) one of YOUR tower guns: it's knocked out for STORM.jam seconds (pad.stormT: no firing) and
// it hurts anyone standing on that tower. A moment before, the spot crackles (warn) so you see where it's coming.
const STORM = { every: [6, 10], warn: 0.75, show: 0.45, fortHit: 0.3, fieldR: 130, fieldDmg: 60, rodK: 0.6, stun: 0.9, jam: 4, hurt: 16, tip: [150, 175] };

function stormSetup() { G.hurri = G.level && G.level.hurricane ? { cd: rand(3, 5), warn: null, bolt: null, id: 0 } : null; }
const stormRods = () => G.fort ? G.fort.pads.filter(p => p.type === 'trap' && p.kind === 'rod') : [];
const rodTip = p => [p.x, GROUND - STORM.tip[clamp(p.lv, 1, 2) - 1]];
const wetNear = (x, r) => G.zombies.reduce((n, z) => n + (!z.dead && isWet(z) && Math.abs(z.x - x) < r ? 1 : 0), 0);
function stormAim() {   // where the next bolt comes down
  const rods = stormRods();
  if (rods.length) {
    let best = rods[0], bn = -1;
    for (const p of rods) { const n = wetNear(p.x, TRAPS.rod.zap[clamp(p.lv, 1, 2) - 1]); if (n > bn) { bn = n; best = p; } }
    const [x, y] = rodTip(best);
    return { x, y, kind: 'rod', pad: best };
  }
  const guns = G.fort ? G.fort.pads.filter(p => p.type === 'tower' && p.kind && p.plat && !p.fixed) : [];
  if (guns.length && Math.random() < STORM.fortHit) { const p = pick(guns); return { x: p.x, y: p.plat.top - 60, kind: 'tower', pad: p }; }
  const lo = (G.fort ? G.fort.outer : 0) + 120;
  return { x: rand(lo, Math.max(lo + 200, Math.min(G.level.worldW - 60, G.camX + VW))), y: GROUND - 4, kind: 'field' };
}
function updateStorm(dt) {   // host
  const H = G.hurri;
  if (!H) return;
  if (H.bolt && (H.bolt.t -= dt) <= 0) H.bolt = null;
  for (const p of G.fort ? G.fort.pads : []) { if (p.rodGlow > 0) p.rodGlow = Math.max(0, p.rodGlow - dt * 1.2); if (p.stormT > 0) p.stormT = Math.max(0, p.stormT - dt); }
  if (G.state !== 'playing') { H.warn = null; return; }
  if (H.warn) {
    if (H.warn.pad && !(H.warn.pad.kind)) H.warn = null;   // (the rod's gone)
    else if ((H.warn.t -= dt) <= 0) { stormStrike(H.warn); H.warn = null; }
    else if (Math.random() < dt * 30) sparks(H.warn.x + rand(-8, 8), H.warn.y + rand(-6, 6), 1, -Math.PI / 2, 2, '#bfe8ff', 140);
    return;
  }
  if ((H.cd -= dt) > 0) return;
  H.cd = rand(STORM.every[0], STORM.every[1]);
  H.warn = Object.assign(stormAim(), { t: STORM.warn });
}
function stormStrike(w) {
  const H = G.hurri, L = G.level;
  H.id++; H.bolt = { x0: w.x + rand(-120, 120), y0: VY0 - 60, x1: w.x, y1: w.y, t: STORM.show, seed: H.id * 7 + randi(0, 999), max: STORM.show };
  G.shake = Math.max(G.shake, 9); flashAt(w.x, w.y, 200); Sound.play('bigboom', w.x); Sound.play('zap', w.x);
  if (w.kind === 'rod') {   // down the rod and through the water
    const lv = clamp(w.pad.lv, 1, 2), R = TRAPS.rod.zap[lv - 1], dmg = TRAPS.rod.dmg[lv - 1] * (L.hp || 1) * STORM.rodK;
    w.pad.rodGlow = 1;
    let n = 0;
    for (const z of G.zombies.slice()) {
      if (z.dead || !isWet(z) || Math.abs(z.x - w.x) > R) continue;
      if (n++ < 14) zapArc(w.x, GROUND - 8, z.x, z.y - z.h * 0.5);
      hurtZombie(z, dmg, 0, 0, true);
      if (!z.dead) z.shocked = Math.max(z.shocked || 0, STORM.stun * (z.T.boss ? 0.4 : 1));
    }
    ring(w.x, GROUND - 6, R, '#bfe8ff', 0.5);
    if (n >= 6) addText(w.x, GROUND - STORM.tip[lv - 1] - 30, 'ZZZAP!', '#bfe8ff', 18);
  } else if (w.kind === 'tower') {   // it hit one of your guns!
    w.pad.stormT = STORM.jam;
    for (const p of G.players) if (!p.dead && p.onPlat === w.pad.plat) hurtPlayer(p, STORM.hurt, Math.sign(p.x - w.x) || 1, 1.2);
    addText(w.x, w.y - 30, 'LIGHTNING HIT YOUR GUN!', '#ffd23f', 13);
  } else {   // out on the field: whatever's wading close by
    for (const z of G.zombies.slice()) {
      if (z.dead || !isWet(z) || Math.abs(z.x - w.x) > STORM.fieldR) continue;
      hurtZombie(z, STORM.fieldDmg * (L.hp || 1), 0, 0, true);
      if (!z.dead) z.shocked = Math.max(z.shocked || 0, STORM.stun * 0.6);
    }
  }
}

// ---- Wi-Fi --------------------------------------------------------------------------------------------------------------
const stormSnap = () => {
  const H = G.hurri;
  if (!H) return 0;
  return { w: H.warn ? [Math.round(H.warn.x), Math.round(H.warn.y), Math.round(H.warn.t * 100) / 100] : 0,
    b: H.bolt ? [Math.round(H.bolt.x0), Math.round(H.bolt.y0), Math.round(H.bolt.x1), Math.round(H.bolt.y1), Math.round(H.bolt.t * 100) / 100, H.bolt.seed | 0] : 0,
    g: G.fort ? G.fort.pads.map((p, i) => (p.rodGlow > 0.02 ? [i, Math.round(p.rodGlow * 100) / 100] : null)).filter(Boolean) : [] };
};
function applyStormSnap(s) {
  const L = G.level;
  if (!L || !L.hurricane) { G.hurri = null; return; }
  if (!G.hurri) stormSetup();
  if (!s || typeof s !== 'object') return;
  const n = (v, lo, hi) => clamp(Number.isFinite(+v) ? +v : 0, lo, hi), W2 = L.worldW + 500;
  G.hurri.warn = Array.isArray(s.w) ? { x: n(s.w[0], -500, W2), y: n(s.w[1], -2000, 2000), t: n(s.w[2], 0, 2) } : null;
  G.hurri.bolt = Array.isArray(s.b) ? { x0: n(s.b[0], -500, W2), y0: n(s.b[1], -3000, 2000), x1: n(s.b[2], -500, W2), y1: n(s.b[3], -2000, 2000), t: n(s.b[4], 0, 1), seed: Math.floor(n(s.b[5], 0, 1e6)), max: STORM.show } : null;
  if (G.fort) { for (const p of G.fort.pads) p.rodGlow = 0; if (Array.isArray(s.g)) for (const a of s.g.slice(0, 20)) if (Array.isArray(a) && G.fort.pads[a[0] | 0]) G.fort.pads[a[0] | 0].rodGlow = n(a[1], 0, 1); }
}

// ---- Drawing ------------------------------------------------------------------------------------------------------------
// drawFortFront: the rain and the crackle where it's about to strike. drawStormBolt (after the dark): the bolt and a flash of the sky.
function drawStormFront(c) {
  const S = G.hurri;
  if (!S) return;
  if (typeof drawStormRain === 'function') drawStormRain(c, G.camX, G.t, 0.45 + 0.55 * (G.night || 0));
  if (S.warn) { const k = 0.5 + 0.5 * Math.sin(G.t * 40); c.globalAlpha = 0.35 + 0.4 * k; circle(c, S.warn.x, S.warn.y, 10 + 8 * k, '#bfe8ff'); c.globalAlpha = 1; }
}
function drawStormBolt(c) {   // after the night's darkness, so the bolt is bright (drawFortHints in js/fort.js)
  const S = G.hurri;
  if (!S || !S.bolt) return;
  const a = clamp(S.bolt.t / S.bolt.max, 0, 1);
  if (typeof drawLightningBolt === 'function') drawLightningBolt(c, S.bolt.x0, S.bolt.y0, S.bolt.x1, S.bolt.y1, G.t, S.bolt.seed, a);
  if (a > 0.55) { c.fillStyle = `rgba(220,235,255,${(a - 0.55) * 0.5})`; c.fillRect(G.camX - 20, VY0 - 20, VW + 40, H / ZOOM + 40); }   // the sky flashes
}
