'use strict';
// v0.21 NEW YORK CITY: THE SUBWAY. The street in front of the fort has subway tracks: they come up out of a tunnel far out on
// the field (L.subway.tunnel) and end at a buffer stop (L.subway.buffer) just in front of your outer wall, where the old
// station is. At night a player standing on the ground at the SIGNAL LEVER inside the fort (L.subway.lever) for
// SUBWAY.hold s calls the EXPRESS TRAIN: bells and red lights for SUBWAY.warn s, then it roars out of the tunnel along the
// tracks to the buffer (SUBWAY.speed), and every zombie on the tracks in front of it gets it (trainHit): small ones are
// flattened, big ones thrown over it and hurt, vehicles wrecked; a boss stops it dead (both hurt). Then it backs out
// again, and the next train comes SUBWAY.cool s after the call. (Unlike the Dam's flood, once a night: it comes again and
// again, so time it for the crowds.)
// G.train = { s: 0 ready, 1 warning, 2 running in, 3 stopped, 4 backing out, x = the train's front, t, cd, hold }.
// Wi-Fi: fortSnap tr = trainSnap(). Pictures (js/fortart.js): drawSubwayTracks, drawSignalLever, drawSubwayTrain.
const SUBWAY = { hold: 0.8, reach: 34, warn: 1.6, speed: 1050, len: 560, stop: 0.6, back: 420, cool: 45, small: 2.5, dmg: 260, big: 700, boss: 900, throwUp: 620 };
const TRAIN_READY = 0, TRAIN_WARN = 1, TRAIN_RUN = 2, TRAIN_STOP = 3, TRAIN_BACK = 4;
function updateSubway(dt) {   // host
  const L = G.level;
  if (!L || !L.subway || !G.fort) { G.train = null; return; }
  const S = L.subway, T = G.train || (G.train = { s: TRAIN_READY, x: S.tunnel + 200, t: 0, cd: 0, hold: 0 });
  T.cd = Math.max(0, T.cd - dt);
  if (T.s === TRAIN_READY) {   // the signal lever: someone standing right there (on the ground, alive) for long enough
    const near = G.players.some(p => !p.dead && !p.mech && p.onGround && !p.onPlat && Math.abs(p.x - S.lever) < SUBWAY.reach);
    if (T.cd <= 0 && near && G.state === 'playing') { T.hold += dt; if (T.hold >= SUBWAY.hold) callTrain(); }
    else T.hold = Math.max(0, T.hold - dt * 2);
    if (near && T.cd > 0 && G.state === 'playing' && !(G.t < G.trainSaidT)) { G.trainSaidT = G.t + 2; addText(S.lever, GROUND - 110, `NEXT TRAIN IN ${Math.ceil(T.cd)}s`, '#ffd23f', 12); }
    return;
  }
  T.t += dt;
  if (T.s === TRAIN_WARN) { if (T.t >= SUBWAY.warn) { T.s = TRAIN_RUN; T.t = 0; T.x = S.tunnel + 40; Sound.play('jet', S.tunnel); G.shake = Math.max(G.shake, 6); } return; }
  if (T.s === TRAIN_RUN) {
    const was = T.x;
    T.x = Math.max(S.buffer, T.x - SUBWAY.speed * dt);
    trainSweep(T, was, T.x);
    if (T.x <= S.buffer) { T.s = TRAIN_STOP; T.t = 0; G.shake = Math.max(G.shake, 10); dust(S.buffer, GROUND, 16); Sound.play('clang', S.buffer); Sound.play('thud', S.buffer); }
    return;
  }
  if (T.s === TRAIN_STOP) { if (T.t >= SUBWAY.stop) { T.s = TRAIN_BACK; T.t = 0; } return; }
  if (T.s === TRAIN_BACK) {   // backing out, slowly (nobody gets hurt: it's going away)
    T.x += SUBWAY.back * dt;
    if (T.x > S.tunnel + SUBWAY.len + 40) { T.s = TRAIN_READY; T.t = 0; T.hold = 0; }
  }
}
function callTrain() {
  const T = G.train, S = G.level.subway;
  Object.assign(T, { s: TRAIN_WARN, t: 0, hold: 0, cd: SUBWAY.cool, x: S.tunnel + 200, id: (T.id || 0) + 1 });
  banner('EXPRESS TRAIN!', 'Here it comes down the tracks: get the zombies on them!', 2, '#ffd23f');
  Sound.play('whistle', S.tunnel); Sound.play('beep', S.lever);
}
// The train's front went from x0 to x1 (left): everything on the tracks in between gets hit, once per train.
function trainSweep(T, x0, x1) {
  const S = G.level.subway;
  for (const z of G.zombies) {
    if (z.dead || z.T.fly || z.train === T.id || z.x - z.w * 0.4 > x0 || z.x + z.w * 0.4 < x1 - 4 || z.x > S.tunnel + 20 || z.y < GROUND - 50) continue;
    z.train = T.id;
    G.noShield = true;
    if (z.T.boss) {   // a boss stops the train: CRASH
      hurtZombie(z, SUBWAY.boss, -400, -200, true);
      T.s = TRAIN_STOP; T.t = 0; T.x = Math.max(T.x, z.x + z.w * 0.45);
      G.shake = Math.max(G.shake, 14); fireBurst(T.x, GROUND - 40, 20, 1); Sound.play('bigboom', T.x);
      addText(T.x, GROUND - 160, 'CRASH!', '#ff9a2a', 18);
      G.noShield = false;
      return;
    }
    if (z.T.vehicle || z.mass > SUBWAY.small) {   // big ones and vehicles: thrown up over the train, badly hurt
      hurtZombie(z, z.T.vehicle ? SUBWAY.big * 1.5 : SUBWAY.big, 0, 0, true);
      if (!z.dead) { z.kbx = 500; z.vy = -SUBWAY.throwUp; z.onGround = false; }
    } else {   // SPLAT
      hurtZombie(z, Math.max(SUBWAY.dmg, z.hp + 1), 0, 0, false);
      z.kbx = rand(200, 500); z.vy = -rand(300, 600); z.onGround = false;
    }
    G.noShield = false;
    if (Math.random() < 0.25) addText(z.x, z.y - z.h - 10, pick(['SPLAT!', 'BONK!', 'WHAM!']), '#ffd23f', 13);
  }
}
const trainSnap = () => { const T = G.train; return T ? [T.s, Math.round(T.x), Math.round(T.t * 100) / 100, Math.round(T.cd * 10) / 10, Math.round(T.hold * 100) / 100] : 0; };
function applyTrainSnap(a) {
  if (!G.level || !G.level.subway || !Array.isArray(a)) { G.train = null; return; }
  const s = Number.isInteger(a[0]) && a[0] >= 0 && a[0] <= TRAIN_BACK ? a[0] : TRAIN_READY;
  G.train = { s, x: clamp(+a[1] || 0, -1000, G.level.worldW + 2000), t: clamp(+a[2] || 0, 0, 30), cd: clamp(+a[3] || 0, 0, SUBWAY.cool), hold: clamp(+a[4] || 0, 0, SUBWAY.hold) };
}

// ---- Drawing --------------------------------------------------------------------------------------------------------
// drawFortBack: the tracks, the tunnel and the buffer, and the signal lever. drawFortFront: the train (in front of the zombies).
function drawSubwayBack(c) {
  const L = G.level, S = L.subway, T = G.train, night = G.night || 0;
  const warn = !!T && (T.s === TRAIN_WARN || T.s === TRAIN_RUN);
  if (typeof drawSubwayTracks === 'function') drawSubwayTracks(c, S.buffer, S.tunnel, warn, night, G.t);
  if (typeof drawSignalLever === 'function') drawSignalLever(c, S.lever, !!T && T.s === TRAIN_READY && T.cd <= 0 && G.state === 'playing', T ? T.hold / SUBWAY.hold : 0, !!T && T.s !== TRAIN_READY, G.t);
}
function drawSubwayFront(c) {
  const T = G.train, S = G.level.subway;
  if (!T || T.s === TRAIN_READY || T.s === TRAIN_WARN || typeof drawSubwayTrain !== 'function') return;
  if (T.x > G.camX + VW + 40) return;
  drawSubwayTrain(c, T.x, GROUND, SUBWAY.len, S.tunnel, T.s === TRAIN_RUN ? 1 : T.s === TRAIN_BACK ? -0.4 : 0, G.night || 0, G.t);
}
function drawTrainMeter(c, x, y) {   // the HUD at night
  const T = G.train, w = 110;
  if (!T) return;
  const on = T.s !== TRAIN_READY, ready = !on && T.cd <= 0, k = on ? 1 : ready ? 1 : 1 - T.cd / SUBWAY.cool;
  fillRR(c, x - 3, y - 3, w + 6, 16, 7, 'rgba(10,6,24,.7)');
  if (k > 0) fillRR(c, x, y, Math.max(10, w * k), 10, 5, on ? (Math.sin(G.t * 12) > 0 ? '#ffd23f' : '#ff6a2a') : ready ? (Math.sin(G.t * 6) > 0 ? '#7CFC4A' : '#4fb83a') : '#6a6a80');
  text(c, on ? 'TRAIN COMING!' : ready ? (T.hold > 0 ? 'HOLD ON...' : 'EXPRESS TRAIN READY') : `NEXT TRAIN ${Math.ceil(T.cd)}s`, x + w / 2, y + 5.5, { size: 6.5, stroke: 'rgba(0,0,0,.7)', lw: 2.5 });
}
