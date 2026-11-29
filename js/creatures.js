'use strict';
// The Beach & Mall update's creatures (their stats are in ZTYPES in js/zombies.js):
//   Zombie Penguin   waddles up, then flops on its belly and SLIDES at you (Frozen Forest)
//   Rattlesnake      low down: coils up, rattles, then STRIKES (Desert Gas Stop)
//   Zombie Spider    drops down from above on a thread of silk, then scuttles and pounces (Graveyard)
//   Zombie Crab      scuttles in quick bursts and pinches; Zombie Seagull swoops like a crow (Zombie Beach)
//   Mannequin        only moves when nobody is looking at it (Shopping Mall; drawn by drawZombie + js/specials.js)
//   Captain Crab     the beach boss: a giant crab in a pirate hat that throws coconuts and scuttles at you
//   The Mega Mascot  the mall boss: a giant zombie in a fluffy pink bunny costume that hops and belly-flops
//   Zombie Scorpion  (Part 2, Desert Fort) low down, scuttles in bursts like the crab, and its stinger strikes over its head
//   The Zombie Tank  (Part 2, Military Base boss) a rusty old tank with a zombie general in the hatch; it shells your walls
//   Zombie Mole      (Part 2 digger) low and plump, a pink star nose and huge pink digging claws; pops up, bites, dives again
//   Zombie Groundhog (Part 2 digger) chubby, half up on its back legs, big orange buck teeth that chomp the generator
//   Giant Sand Worm  (Part 2 digger) a ringed body rising out of the ground, swaying, with a round mouth full of teeth
// The charging, hopping and pouncing use the same code as the sheep, kangaroos and dogs (js/zombies.js).

const SPIDER_DROP = 110;   // how fast a spider comes down its thread

// ---- Spiders --------------------------------------------------------------------------------
// A spider starts high up, somewhere near one of you, and lets itself down on its thread (pose 3).
function spiderStart(z) {
  const ps = alivePlayers(), p = ps.length ? pick(ps) : null;
  if (p) z.x = clamp(p.x + pick([-1, 1]) * rand(90, 320), 30, G.level.worldW - 30);
  z.y = z.prevY = 70; z.vy = 0; z.dropping = true; z.pose = 3; z.onGround = false;
}
function spiderDrop(z, dt) {
  z.pose = 3; z.prevY = z.y;
  z.y += SPIDER_DROP * dt;
  z.x = clamp(z.x + (z.kbx + Math.sin(G.t * 2 + z.phase) * 10) * dt, 10, G.level.worldW - 10); z.kbx *= Math.exp(-6 * dt);
  z.walkT += dt * 2;
  for (const p of G.players) {   // it landed right on your head!
    if (p.dead || Math.abs(p.x - z.x) > p.w / 2 + 8 || z.y < p.y - p.h || z.y > p.y - p.h + 24) continue;
    hurtPlayer(p, z.dmg, Math.sign(p.x - z.x) || 1, 0.6);
    z.dropping = false; z.pose = 0; z.vy = -220; z.kbx = (Math.sign(z.x - p.x) || 1) * 160; z.onGround = false;
    Sound.zombie(z, 'attack');
    return;
  }
  const floor = surfaceBelow(z.x, z.prevY);
  if (z.y >= floor) { z.y = floor; z.vy = 0; z.dropping = false; z.pose = 0; z.onGround = true; z.jumpCd = 0.3; dust(z.x, z.y, 3); Sound.zombie(z, 'screech'); }
}

// ---- Mannequins -----------------------------------------------------------------------------
// true = somebody is looking at it, so it stands still (pose 3) and only gravity moves it.
function statueStill(z, dt) {
  const watched = G.players.some(p => !p.dead && Math.abs(z.x - p.x) < 700 && (Math.sign(z.x - p.x) || 1) === p.facing);
  if (!watched) { if (z.pose === 3) z.pose = 0; return false; }
  z.pose = 3; z.vx = 0; z.chargeT = z.windT = 0;
  z.vy = Math.min(z.vy + GRAV * dt, 1400); z.prevY = z.y; z.y += z.vy * dt;
  z.x = clamp(z.x + z.kbx * dt, 10, G.level.worldW - 10); z.kbx *= Math.exp(-7 * dt);
  land(z);
  return true;
}

// ---- Pictures (facing right, feet at (0, 0), at BASE_H size) --------------------------------------
// A penguin. pose 1 = crouching to dive, pose 2 = sliding on its belly.
function drawPenguin(c, z, k, atk) {
  const slide = z.pose === 2 && !z.dead, crouch = z.pose === 1 && !z.dead;
  const black = k.fur, white = k.fl ? '#ffffff' : z.shirt, orange = k.fl ? '#ffffff' : '#f0a020';
  c.save();
  if (slide) { c.translate(-16, -11); c.rotate(1.5); }   // flat on its belly, head first
  else { c.rotate((z.dead ? 0 : Math.sin(z.walkT * 1.5) * 0.12) + (crouch ? 0.35 : 0)); poly(c, [-8, 0, -1, 0, -4, -4], orange); poly(c, [2, 0, 9, 0, 5, -4], orange); }
  c.fillStyle = black; c.beginPath(); c.ellipse(0, -15, 11, 16, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = white; c.beginPath(); c.ellipse(3.5, -13, 7, 12, 0, 0, Math.PI * 2); c.fill();   // white tummy
  if (!k.fl) { circle(c, 5, -9, 2.6, '#7fa865'); ribs(c, 1, -17, 3, 5); }                         // rotten patch
  c.save(); c.translate(-3, -21); c.rotate(slide ? -1.1 : 0.25 + Math.sin(G.t * 8 + z.phase) * 0.15 + atk * 0.8);
  fillRR(c, -2.5, 0, 5, 14, 2.5, black); c.restore();                                           // flipper
  circle(c, 2, -30, 7.5, black);
  circle(c, 5.5, -29.5, 3.2, white);
  poly(c, [8, -31, 16 + atk * 2, -29, 8, -27], orange);                                        // beak
  zEye(c, 6, -31.5, 1.3, z.eye, z.dead);
  c.restore();
}
// A rattlesnake. pose 1 = coiled up and rattling, pose 2 = striking.
function drawSnake(c, z, k, atk) {
  const coil = z.pose === 1 && !z.dead, strike = z.pose === 2 && !z.dead;
  const pts = [];
  if (coil) {
    for (let i = 0; i <= 14; i++) { const a = i * 0.62, r = 10 - i * 0.45; pts.push([-10 + Math.cos(a) * r * 1.5, -4 + Math.sin(a) * r * 0.45]); }
    pts.push([-2, -9], [4, -15], [8, -17]);
  } else {
    for (let i = 0; i <= 18; i++) { const u = i / 18; pts.push([-44 + u * (strike ? 64 : 52), -4 - Math.sin(u * 9 - z.walkT * (z.dead ? 0 : 2)) * (strike ? 1.2 : 3.5) * (1 - u * 0.4)]); }
  }
  c.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) {   // the body: thin at the tail, thick near the head, with a diamond pattern
    const u = i / pts.length;
    c.strokeStyle = i % 3 === 0 && !k.fl ? z.shirt : k.fur; c.lineWidth = 2.5 + u * 4;
    c.beginPath(); c.moveTo(pts[i - 1][0], pts[i - 1][1]); c.lineTo(pts[i][0], pts[i][1]); c.stroke();
  }
  c.lineCap = 'butt';
  const [tx, ty] = pts[0], shake = coil ? Math.sin(G.t * 70) * 1.5 : 0;   // the rattle on its tail
  for (let i = 0; i < 4; i++) fillRR(c, tx - 4 - i * 3 + shake, ty - 2 - (coil ? i * 2 : 0), 3.5, 4, 1.2, k.fl ? '#ffffff' : '#e8d8a8');
  const [hx, hy] = pts[pts.length - 1], [px, py] = pts[pts.length - 2], a = Math.atan2(hy - py, hx - px);
  c.save(); c.translate(hx, hy); c.rotate(a);
  const open = z.dead ? 0 : Math.max(atk, strike ? 1 : 0);
  if (!z.dead && !open && Math.sin(G.t * 6 + z.phase) > 0.6) { c.strokeStyle = '#d82a3a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(5, 0); c.lineTo(10, 0); c.lineTo(12, -1.5); c.moveTo(10, 0); c.lineTo(12, 1.5); c.stroke(); }   // flicking tongue
  c.save(); c.rotate(open * 0.5); fillRR(c, -1, 0, 8, 2.5, 1.2, k.dark); c.restore();   // lower jaw
  c.save(); c.rotate(-open * 0.5);
  c.fillStyle = k.fur; c.beginPath(); c.ellipse(1, -0.5, 6.5, 3.8, 0, 0, Math.PI * 2); c.fill();
  if (open) { c.fillStyle = '#ffffff'; poly(c, [4, 2, 5, 5, 6, 2]); }   // a fang
  zEye(c, 2.5, -2, 1.1, z.eye, z.dead);
  c.restore();
  c.restore();
}
// A big zombie spider. pose 3 = still coming down its thread (curled up legs, and the thread up to the sky).
function drawSpider(c, z, k, atk) {
  const hang = z.pose === 3 && !z.dead, s = z.h / BASE_H.spider;
  if (hang) {   // the silk thread, all the way up
    c.strokeStyle = 'rgba(235,235,245,0.75)'; c.lineWidth = 1 / s;
    c.beginPath(); c.moveTo(-6, -22); c.lineTo(-6, -z.y / s); c.stroke();
  }
  const walk = z.dead ? 0 : z.walkT * (hang ? 0.3 : 2.2), body = k.fur;
  const leg = (bx, i, side, col) => {   // side 1 = near legs, -1 = far legs; i = which pair
    const ph = Math.sin(walk + i * 1.6 + (side > 0 ? 0 : Math.PI)) * (hang ? 2 : 4);
    const dir = i < 2 ? 1 : -1, kx = bx + dir * (8 + i % 2 * 4), ky = hang ? -28 : -22 - (i % 2) * 2, fx = bx + dir * (hang ? 10 : 16 + i % 2 * 5) + ph, fy = hang ? -16 : 0;
    c.strokeStyle = col; c.lineWidth = 2.2; c.beginPath(); c.moveTo(bx, -12); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke();
  };
  c.lineCap = 'round';
  for (let i = 0; i < 4; i++) leg(-2 + i * 2, i, -1, k.dark);
  c.fillStyle = body; c.beginPath(); c.ellipse(-9, -14, 11, 9, -0.2, 0, Math.PI * 2); c.fill();   // the big back part
  if (!k.fl) {   // a glowing green skull on its back
    c.fillStyle = z.shirt; circle(c, -10, -16, 3.6); c.fillRect(-12, -14, 4, 3);
    circle(c, -11.3, -16.5, 1, '#1a1a1a'); circle(c, -8.7, -16.5, 1, '#1a1a1a');
  }
  circle(c, 4, -12, 6.5, body);   // head
  for (const [ex, ey] of [[7, -14], [9, -12.5], [5.5, -15.5], [8.5, -10.5]]) zEye(c, ex, ey, 1, z.eye, z.dead);
  c.strokeStyle = k.fl ? '#ffffff' : '#e8e0c8'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(9, -9); c.lineTo(11 + atk * 2, -6); c.moveTo(7, -8.5); c.lineTo(8.5 + atk * 2, -5.5); c.stroke();   // fangs
  for (let i = 0; i < 4; i++) leg(0 + i * 2, i, 1, body);
  c.lineCap = 'butt';
}
// A zombie crab (and Captain Crab, with his pirate hat and eye patch). pose 1 = claws up (about to throw or charge), pose 2 = charging.
function drawCrab(c, z, k, atk) {
  const boss = z.T.boss, up = z.pose === 1 && !z.dead, run = z.pose === 2 && !z.dead;
  const walk = z.dead ? 0 : z.walkT * (run ? 4 : 2.6), shell = k.fur, dark = k.dark, belly = k.fl ? '#ffffff' : z.shirt;
  c.lineCap = 'round';
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {   // six legs
    const bx = side * (6 + i * 4), ph = Math.sin(walk + i * 2 + side) * 3;
    c.strokeStyle = dark; c.lineWidth = 2.2; c.beginPath(); c.moveTo(bx, -9); c.lineTo(bx + side * 8, -13 + Math.abs(ph)); c.lineTo(bx + side * 12 + ph, 0); c.stroke();
  }
  c.fillStyle = belly; c.beginPath(); c.ellipse(0, -8, 15, 4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = shell; c.beginPath(); c.ellipse(0, -11, 18, 8.5, 0, Math.PI, 0); c.lineTo(18, -9); c.quadraticCurveTo(0, -4, -18, -9); c.closePath(); c.fill();   // the shell
  if (!k.fl) { c.fillStyle = '#7fa865'; circle(c, -7, -14, 2.4); circle(c, 9, -13, 1.6); c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.ellipse(-4, -16, 7, 2, -0.1, 0, Math.PI * 2); c.fill(); }
  const claw = side => {   // a big pincer on an arm; it snaps open and shut
    const open = z.dead ? 0.1 : Math.max(atk, 0.25 + Math.abs(Math.sin(G.t * (run ? 14 : 5) + z.phase + side)) * 0.4);
    const ax = side * 15, ay = -13, cx = side * (up ? 20 : 24), cy = up ? -34 : -22 - Math.abs(Math.sin(walk * 0.5)) * 2;
    c.strokeStyle = shell; c.lineWidth = 3.5; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + side * 10, ay - 2, cx, cy); c.stroke();
    c.save(); c.translate(cx, cy); c.rotate(side > 0 ? -0.5 : Math.PI + 0.5);
    c.fillStyle = shell; c.beginPath(); c.ellipse(4, 0, 6, 4.5, 0, 0, Math.PI * 2); c.fill();
    poly(c, [8, -1, 16, -3 - open * 6, 15, 0], shell); poly(c, [8, 1, 15, 3 + open * 4, 14, 1], dark);
    c.restore();
    if (boss && up && side > 0 && !z.dead) { circle(c, cx + 2, cy - 8, 6, '#6a4a2a'); circle(c, cx, cy - 10, 1.2, '#2a1a0a'); }   // a coconut, ready to throw
  };
  claw(-1); claw(1);
  for (const side of [-1, 1]) {   // eyes on stalks
    c.strokeStyle = dark; c.lineWidth = 1.6; c.beginPath(); c.moveTo(side * 4, -17); c.lineTo(side * 5, -24); c.stroke();
    circle(c, side * 5, -25, 2.6, '#f4f0e8');
    if (boss && side < 0) { c.fillStyle = '#1a1a1a'; circle(c, side * 5, -25, 3); c.strokeStyle = '#1a1a1a'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-9, -28); c.lineTo(2, -23); c.stroke(); }   // eye patch
    else zEye(c, side * 5 + 0.6, -25, 1.3, z.eye, z.dead);
  }
  c.fillStyle = '#3a0a0a'; c.fillRect(-3, -9.5, 6, 1.4 + atk * 2);   // mouth
  if (boss) {   // a pirate hat with a skull on it
    c.save(); c.translate(0, -29);
    poly(c, [-14, 0, -10, -8, 0, -11, 10, -8, 14, 0, 0, -3], k.fl ? '#ffffff' : '#1e1a22');
    circle(c, 0, -6, 2.2, '#f4f0e8'); c.fillStyle = '#1e1a22'; c.fillRect(-1.4, -6.5, 1, 1); c.fillRect(0.4, -6.5, 1, 1);
    c.restore();
  }
  c.lineCap = 'butt';
}
// A zombie seagull (like the crow: circles above you and dives to peck). pose 2 = diving.
function drawGull(c, z, k, atk) {
  const flap = z.dead ? 0.5 : Math.sin(z.walkT), dive = z.pose === 2;
  c.translate(0, -11); c.rotate(dive ? 0.5 : z.dead ? 0 : -0.06);
  const grey = k.fl ? '#ffffff' : z.shirt;
  const wing = (dx, color, amp) => {
    c.save(); c.translate(dx, -2); c.rotate(-0.3 + flap * amp);
    poly(c, [0, 0, -4, -12, -14, -17, -20, -14, -10, -2], color);
    poly(c, [-14, -17, -20, -14, -17, -12], k.fl ? '#ffffff' : '#1a1a1a');   // black wing tip
    c.restore();
  };
  wing(3, grey, 0.8);
  poly(c, [-9, -1, -19, -3, -19, 3, -9, 3], k.fur);   // tail
  c.fillStyle = k.fur; c.beginPath(); c.ellipse(0, 0, 11, 6, 0, 0, Math.PI * 2); c.fill();
  if (!k.fl) { circle(c, -3, 2, 2.4, '#9ab07a'); ribs(c, -1, -2, 2, 4); }   // rotten patch
  circle(c, 10, -3, 5, k.fur);
  poly(c, [14, -4, 22 + atk * 2, -2.5, 14, -1], k.fl ? '#ffffff' : '#f0c020');   // yellow beak with a red spot
  circle(c, 19, -2, 0.9, '#d82a2a');
  zEye(c, 12, -4.5, 1.2, z.eye, z.dead);
  c.strokeStyle = k.fl ? '#ffffff' : '#e0a040'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1, 5); c.lineTo(-3, 9); c.moveTo(2, 5); c.lineTo(1, 9); c.stroke();
  wing(1, grey, 1);
}
// The Mega Mascot: a giant zombie in a fluffy pink bunny costume. A torn sleeve shows the zombie arm,
// and a zombie face looks out of the costume's mouth.
function drawMascot(c, z, k, atk) {
  const air = !z.onGround && !z.dead, fl = k.fl, pink = k.fur, white = fl ? '#ffffff' : z.shirt, dark = k.dark;
  const sq = air ? 0.94 : 1.04 + Math.sin(G.t * 4 + z.phase) * 0.02, walk = z.dead ? 0 : Math.sin(z.walkT * 0.8);
  c.save(); c.scale(1 / sq, sq);
  for (const side of [-1, 1]) { c.fillStyle = side < 0 ? dark : pink; c.beginPath(); c.ellipse(side * 18 + 6, -8, 20, 9, 0, 0, Math.PI * 2); c.fill(); }   // big fluffy feet
  c.fillStyle = pink; c.beginPath(); c.ellipse(0, -55, 34, 42, 0, 0, Math.PI * 2); c.fill();   // body
  c.fillStyle = white; c.beginPath(); c.ellipse(6, -50, 20, 26, 0, 0, Math.PI * 2); c.fill();   // tummy patch
  if (!fl) {   // a stitched-on heart and some rips with stuffing coming out
    c.fillStyle = '#e84a6a'; c.beginPath(); c.moveTo(8, -46); c.bezierCurveTo(0, -56, -4, -46, 8, -38); c.bezierCurveTo(20, -46, 16, -56, 8, -46); c.fill();
    c.strokeStyle = '#8a3a4a'; c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-24 + i * 4, -70); c.lineTo(-22 + i * 4, -66); } c.stroke();
    circle(c, -20, -32, 4, '#f4f0e8'); circle(c, -17, -30, 3, '#f4f0e8');
  }
  const up = air ? 1 : atk;
  c.save(); c.translate(-26, -78); c.rotate(0.9 - up * 1.8 + walk * 0.1); fillRR(c, -7, 0, 14, 36, 7, dark); c.restore();   // the far arm
  c.save(); c.translate(28, -78); c.rotate(-0.4 - up * 1.6 - walk * 0.1);   // the near arm: the sleeve is torn, and a zombie arm sticks out
  fillRR(c, -7, 0, 14, 24, 7, pink); fillRR(c, -4, 22, 9, 18, 4, fl ? '#ffffff' : '#7fa865');
  c.fillStyle = fl ? '#ffffff' : '#7fa865'; for (let i = 0; i < 3; i++) c.fillRect(-3 + i * 3, 39, 2, 5);
  c.restore();
  c.save(); c.translate(4, -112); c.rotate(Math.sin(G.t * 2 + z.phase) * 0.06 - (air ? 0.1 : 0));
  c.fillStyle = pink;   // ears (one flops over)
  c.save(); c.translate(-12, -24); c.rotate(-0.15); fillRR(c, -7, -40, 14, 42, 7, pink); fillRR(c, -3.5, -34, 7, 30, 3.5, fl ? '#ffffff' : '#ffd0e0'); c.restore();
  c.save(); c.translate(12, -24); c.rotate(0.9 + Math.sin(G.t * 3) * 0.1); fillRR(c, -7, -36, 14, 38, 7, pink); fillRR(c, -3.5, -30, 7, 26, 3.5, fl ? '#ffffff' : '#ffd0e0'); c.restore();
  circle(c, 0, 0, 30, pink);
  for (const ex of [-11, 13]) circle(c, ex, -8, 5.5, '#1a1a1a');   // big button eyes
  if (!fl) { circle(c, -12.5, -9.5, 1.6, '#ffffff'); c.strokeStyle = '#1a1a1a'; c.lineWidth = 1; c.beginPath(); c.moveTo(13, -3); c.lineTo(15, 4); c.stroke(); }   // one hangs by a thread
  circle(c, 1, 2, 3, '#e84a6a');   // nose
  c.fillStyle = '#1a0a10'; c.beginPath(); c.ellipse(1, 13, 12, 6 + atk * 4, 0, 0, Math.PI * 2); c.fill();   // the mouth hole...
  c.fillStyle = fl ? '#ffffff' : '#7fa865'; c.beginPath(); c.ellipse(1, 14, 8, 4 + atk * 3, 0, 0, Math.PI * 2); c.fill();   // ...with a zombie face inside
  zEye(c, -2, 13, 1.4, z.eye, z.dead); zEye(c, 4, 13, 1.4, z.eye, z.dead);
  c.strokeStyle = '#8a3a4a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-16, 8); c.quadraticCurveTo(1, 26, 18, 8); c.stroke();   // the costume's big stitched grin
  c.restore();
  c.restore();
}

// A zombie scorpion (Desert Fort). Low down, with two snapping pincers, and a tail that arches over its back:
// on a bite (atk 0..1) the amber stinger STRIKES forward over its head.
function drawScorpion(c, z, k, atk) {
  const dead = z.dead, walk = dead ? 0 : z.walkT * 2.4, shell = k.fur, dark = k.dark, sting = k.fl ? '#ffffff' : z.shirt, lite = k.fl ? '#ffffff' : shade(z.skin, 0.22);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const leg = (i, near) => {   // 4 a side; near = the side facing you
    const bx = 7 - i * 5, dir = i < 2 ? 1 : -1, ph = Math.sin(walk + i * 1.7 + (near ? 0 : Math.PI)) * 3;
    c.strokeStyle = near ? lite : dark; c.lineWidth = near ? 2.2 : 1.9; c.beginPath(); c.moveTo(bx, -6);
    if (dead) { c.lineTo(bx + dir * 3, -11); c.lineTo(bx + dir * 1, -14); }   // curled up
    else { c.lineTo(bx + dir * 4, -11 - Math.max(0, ph) * 0.6); c.lineTo(bx + dir * 8 + ph, 0); }
    c.stroke();
  };
  const claw = near => {   // an arm and a big pincer; it snaps open and shut
    const open = dead ? 0.1 : Math.max(atk, 0.2 + Math.abs(Math.sin(G.t * 6 + z.phase + (near ? 0 : 1.3))) * 0.45);
    const y0 = near ? -4.5 : -7.5, cx = near ? 24 : 22, cy = near ? -6 : -9.5, col = near ? lite : dark;
    c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(12, y0); c.quadraticCurveTo(18, y0 + 1.5, cx - 3, cy); c.stroke();
    c.save(); c.translate(cx, cy); c.rotate(-0.2);
    c.fillStyle = col; c.beginPath(); c.ellipse(0, 0, 5.5, 4, 0, 0, Math.PI * 2); c.fill();
    poly(c, [3, -2, 12, -4.5 - open * 5, 10.5, -0.5], col); poly(c, [3, 1.5, 11, 2.5 + open * 3.5, 9.5, 1], col);
    c.restore();
  };
  // the tail: a curve from the back end up over the body; on a strike the tip swings forward over the head
  const sw = dead ? 0 : Math.sin(G.t * 3 + z.phase) * 1.2;
  const P = [[-13, -8], [-25, -12 - atk * 6], [lerp(-25, -8, atk), -29 - atk * 4], [lerp(-8, 14, atk) + sw, lerp(-27, -20, atk)]];
  const bez = t => { const u = 1 - t; return [0, 1].map(j => u * u * u * P[0][j] + 3 * u * u * t * P[1][j] + 3 * u * t * t * P[2][j] + t * t * t * P[3][j]); };
  for (let i = 0; i < 4; i++) leg(i, false);
  claw(false);
  c.strokeStyle = shell; c.lineWidth = 5; c.beginPath();   // the tail: one curve, then segments along it, getting smaller
  c.moveTo(P[0][0], P[0][1]); c.bezierCurveTo(P[1][0], P[1][1], P[2][0], P[2][1], P[3][0], P[3][1]); c.stroke();
  for (let i = 0; i < 7; i++) {
    const [tx, ty] = bez(0.1 + i * 0.13), r = 4.4 - i * 0.3;
    circle(c, tx, ty, r, shell);
    if (!k.fl) { c.strokeStyle = dark; c.lineWidth = 0.9; c.beginPath(); c.arc(tx, ty, r, 0.3, 2.2); c.stroke(); circle(c, tx - r * 0.3, ty - r * 0.4, r * 0.3, 'rgba(255,255,255,0.14)'); }
  }
  const [sx, sy] = P[3], ang = Math.atan2(P[3][1] - P[2][1], P[3][0] - P[2][0]);
  c.save(); c.translate(sx, sy); c.rotate(ang);
  c.fillStyle = sting; c.beginPath(); c.ellipse(0, 0, 4, 3, 0, 0, Math.PI * 2); c.fill();   // the venom bulb and the hooked stinger
  poly(c, [2.5, -1.8, 9, 1, 8, 4.5, 3, 2], sting);
  if (!k.fl) { c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-1, -1, 1.6, 0.9, 0, 0, Math.PI * 2); c.fill(); }
  c.restore();
  for (let i = 0; i < 4; i++) leg(i, true);
  // the body: a long segmented back and a head
  c.fillStyle = shell; c.beginPath(); c.ellipse(-2, -7.5, 13, 5.5, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(9.5, -7.5, 6.5, 4.8, 0, 0, Math.PI * 2); c.fill();
  if (!k.fl) {
    c.strokeStyle = dark; c.lineWidth = 1.1; c.beginPath();
    for (const bx of [-10, -5, 0, 5]) { c.moveTo(bx, -12.6); c.quadraticCurveTo(bx + 1.6, -7.5, bx, -2.4); }
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.16)'; c.beginPath(); c.ellipse(-2, -11, 10, 1.6, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#7fa865'; circle(c, -6, -9, 1.6); circle(c, 3, -6, 1.2);   // rotten green spots
  }
  zEye(c, 12.5, -10.6, 1.4, z.eye, dead); zEye(c, 9.8, -11.4, 1, z.eye, dead);
  claw(true);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Zombie Tank (Military Base boss): a rusty old tank, a zombie general in the hatch. Facing right, feet at (0, 0),
// about 200 wide and 110 tall (the barrel sticks out to x 124). pose 1 = it just fired: the barrel kicks back, smoke and a
// flash at the muzzle. Dead: a burnt, smoking wreck with the hatch open (drawAnimal fades it out; it doesn't tip over).
function drawZombieTank(c, z, k, atk) {
  const fl = k.fl, dead = z.dead, F = col => (fl ? '#ffffff' : col);
  const hull = dead ? F('#34322b') : k.fur, dark = dead ? F('#24221d') : k.dark, steel = F(dead ? '#2a2a28' : '#3a3d36');
  const rust = dead ? 'rgba(40,26,18,0.7)' : 'rgba(150,88,40,0.7)', fire = z.pose === 1 && !dead, roll = dead ? 0 : z.walkT * 2.2;
  const moving = !dead && Math.abs(z.vx || 0) > 3;
  c.save(); c.translate(atk * 4 - (fire ? 3 : 0), dead ? 1.5 : Math.sin(G.t * 9 + z.phase) * (moving ? 0.7 : 0.2));
  // Tracks: a rubber belt with moving tread blocks, road wheels, a sprocket and an idler.
  fillRR(c, -98, -34, 196, 34, 16, F('#25261f'));
  const off = ((roll * 6) % 12 + 12) % 12;
  c.fillStyle = F('#3c3d34');
  for (let tx = -90 + off; tx < 86; tx += 12) c.fillRect(tx, -34, 6, 3.5);
  for (let tx = -90 + (12 - off); tx < 86; tx += 12) c.fillRect(tx, -3.5, 6, 3.5);
  const wheel = (wx, wy, r) => {
    circle(c, wx, wy, r, F('#4a4d40')); circle(c, wx, wy, r * 0.55, F('#6a6e5a'));
    c.strokeStyle = F('#2e3028'); c.lineWidth = 1.6; c.beginPath();
    for (let j = 0; j < 3; j++) { const a = roll + j * 2.094; c.moveTo(wx, wy); c.lineTo(wx + Math.cos(a) * r * 0.85, wy + Math.sin(a) * r * 0.85); }
    c.stroke(); circle(c, wx, wy, 2, F('#2e3028'));
  };
  wheel(-84, -19, 11); wheel(84, -19, 11);
  for (let wx = -60; wx <= 60; wx += 24) wheel(wx, -14, 10);
  // The hull, with a side skirt over the tracks.
  poly(c, [-96, -34, -92, -62, 64, -62, 98, -44, 98, -34], hull);
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(-92, -62, 156, 3); }
  poly(c, [-100, -34, -96, -46, 96, -46, 101, -34], dark);
  if (!fl) {
    c.fillStyle = 'rgba(0,0,0,0.25)'; for (let sx = -80; sx < 96; sx += 34) c.fillRect(sx, -46, 1.5, 12);   // skirt plates
    c.fillStyle = rust;   // rust patches and dents
    for (const [rx, ry, rw, rh] of [[-62, -52, 10, 5], [26, -56, 8, 4], [74, -46, 9, 4], [-20, -40, 12, 3], [50, -38, 7, 3]]) { c.beginPath(); c.ellipse(rx, ry, rw, rh, 0.2, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(-4, -54, 7, 3.5, -0.2, 0, Math.PI * 2); c.fill();
    c.fillStyle = dead ? '#1a1a16' : '#2e3424'; for (let rx = -86; rx < 62; rx += 12) circle(c, rx, -58.5, 1.3);   // rivets
    if (!dead) {   // a skull painted on the side, and a stencilled number
      circle(c, -42, -54, 5.5, '#e8e0c8'); fillRR(c, -45.5, -50.5, 7, 4, 1, '#e8e0c8');
      circle(c, -44.2, -54.5, 1.6, '#2a2a22'); circle(c, -39.8, -54.5, 1.6, '#2a2a22'); c.fillStyle = '#2a2a22'; c.fillRect(-43, -49.5, 1, 2.5); c.fillRect(-41, -49.5, 1, 2.5);
      c.fillStyle = 'rgba(232,228,200,0.7)'; c.font = '900 9px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.save(); c.translate(16, -53); c.scale(z.facing < 0 ? -1 : 1, 1); c.fillText('13', 0, 0); c.restore();   // (never mirrored)
    }
  }
  fillRR(c, -106, -56, 12, 5, 2, steel);   // the exhaust pipe at the back
  if (!fl) for (let i = 0; i < 3; i++) {   // exhaust smoke (black smoke from the wreck)
    const ph = (G.t * (moving ? 1.4 : 0.8) + i / 3 + z.phase) % 1;
    c.fillStyle = dead ? `rgba(24,22,20,${(1 - ph) * 0.5})` : `rgba(90,90,84,${(1 - ph) * (moving ? 0.45 : 0.25)})`;
    circle(c, -108 - ph * 22, -56 - ph * 26, 3 + ph * 8);
  }
  // The turret, the mantlet and the long gun barrel.
  c.save(); if (dead) { c.translate(0, -60); c.rotate(-0.06); c.translate(0, 60); }
  c.strokeStyle = F('#2a2a26'); c.lineWidth = 1.4; c.beginPath();   // radio antenna with a torn rag on it
  const sway = Math.sin(G.t * 2.4 + z.phase) * 3;
  c.moveTo(-40, -82); c.quadraticCurveTo(-42, -100, -46 + sway, -120); c.stroke();
  if (!dead) poly(c, [-46 + sway, -120, -60 + sway * 1.4, -117 + Math.sin(G.t * 7) * 2, -55 + sway * 1.3, -113, -62 + sway * 1.5, -109 + Math.sin(G.t * 6 + 1) * 2, -46 + sway, -111], F('#7a7a62'));
  if (!dead || fl) {   // the hatch lid stands open behind the general
    poly(c, [-26, -86, -30, -100, -10, -103, -6, -88], dark);
  } else poly(c, [-26, -86, -36, -96, -18, -101, -6, -88], dark);
  poly(c, [-52, -60, -46, -82, 24, -86, 44, -74, 46, -60], hull);
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.12)'; poly(c, [-46, -82, 24, -86, 28, -82, -45, -78], 'rgba(255,255,255,0.12)'); c.fillStyle = rust; c.beginPath(); c.ellipse(-28, -70, 9, 4, 0, 0, Math.PI * 2); c.fill(); }
  c.save(); c.translate(48, -72); c.rotate(dead ? 0.2 : -0.1); c.translate(fire ? -10 : 0, 0);
  fillRR(c, 0, -3.6, 70, 7.2, 2.5, steel); fillRR(c, 22, -4.6, 6, 9.2, 1.5, dark);
  fillRR(c, 66, -5.6, 11, 11.2, 2, F(dead ? '#1e1e1c' : '#2c2e28')); c.fillStyle = F('#0c0c0a'); c.fillRect(74, -2.6, 3, 5.2);
  if (fire && !fl) {   // BOOM: a flash and a puff of smoke at the muzzle
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 84, 0, 30, '255,200,110', 0.8); circle(c, 82, 0, 7, '#fff2c0'); c.restore();
    c.fillStyle = 'rgba(120,118,110,0.6)'; for (const [px, py, pr] of [[88, -6, 8], [96, 2, 10], [86, 6, 7], [104, -4, 9]]) circle(c, px, py, pr);
  }
  c.restore();
  fillRR(c, 38, -81, 13, 18, 3, dark);   // the mantlet
  fillRR(c, -26, -90, 30, 5, 2, dark);   // the hatch ring
  if (!dead) {   // the zombie general: jacket, medals, a peaked cap with a skull badge, glowing eyes and a cigar
    const fist = atk > 0.05;
    fillRR(c, -22, -102, 24, 15, 5, F('#46502e'));
    c.fillStyle = F('#c8a040'); c.fillRect(-22, -102, 6, 2.5); c.fillRect(-4, -102, 6, 2.5);   // epaulettes
    c.fillStyle = F('#a83a2a'); c.fillRect(-14, -97, 7, 2); c.fillStyle = F('#d8c040'); c.fillRect(-14, -95, 4, 2);   // a torn ribbon
    circle(c, -10, -91, 2.2, F('#d8b040'));   // and a medal
    fillRR(c, -19, -121, 19, 19, 7, k.two);   // head
    if (!fl) { c.fillStyle = k.dark; c.fillRect(-18, -112, 3, 5); c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(-19, -121, 6, 19); }
    zEye(c, -4.5, -112, 1.8, z.eye, false); zEye(c, -10.5, -112.5, 1.5, z.eye, false);
    c.fillStyle = F('#2a0f12'); c.fillRect(-10, -106, 9, 3); c.fillStyle = F('#e8e0c8'); c.fillRect(-9, -106, 1.6, 1.4); c.fillRect(-5.5, -106, 1.6, 1.4);
    fillRR(c, -2, -105.5, 10, 2.6, 1, F('#6a4a2a')); circle(c, 8.5, -104.2, 1.6, F('#ff7a2e'));   // the cigar
    if (!fl) { c.strokeStyle = 'rgba(200,200,200,0.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(9, -106); c.quadraticCurveTo(12 + Math.sin(G.t * 3) * 2, -112, 9, -118); c.stroke(); }
    c.fillStyle = F('#3a4428'); c.beginPath(); c.ellipse(-10, -124, 13, 5, 0, 0, Math.PI * 2); c.fill();   // the cap
    fillRR(c, -20, -124, 20, 5, 2, F('#2e3620')); poly(c, [-1, -121, 10, -120, 10, -118, -1, -119], F('#141612'));   // band and visor
    circle(c, -9, -125, 2.6, F('#e8e0c8')); if (!fl) { c.fillStyle = '#2a2a22'; c.fillRect(-10.2, -125.8, 1, 1); c.fillRect(-8.4, -125.8, 1, 1); }   // skull badge
    // an arm on the hatch rim, or shaking a fist when the tank rams you
    c.strokeStyle = F('#46502e'); c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-2, -97);
    if (fist) c.lineTo(10, -104 - atk * 10); else c.lineTo(8, -90);
    c.stroke(); c.lineCap = 'butt';
    circle(c, fist ? 11 : 9, fist ? -106 - atk * 10 : -89, 3.4, k.two);
  } else if (!fl) {   // the burnt-out wreck: a dark hole, small flames and black smoke
    c.fillStyle = '#0c0c0a'; c.beginPath(); c.ellipse(-11, -88, 12, 3, 0, 0, Math.PI * 2); c.fill();
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) { const f = 0.6 + 0.4 * Math.sin(G.t * 17 + i * 2); circle(c, -18 + i * 7, -90 - f * 4, 3 * f, 'rgba(255,140,50,0.8)'); circle(c, -18 + i * 7, -89 - f * 2, 1.6 * f, '#ffe08a'); }
    c.restore();
    for (let i = 0; i < 5; i++) {
      const ph = (G.t * 0.6 + i / 5) % 1;
      c.fillStyle = `rgba(22,20,18,${(1 - ph) * 0.6})`;
      circle(c, -11 + Math.sin(ph * 6 + i) * 6 - ph * 12, -92 - ph * 70, 5 + ph * 15);
    }
  }
  c.restore();
  c.restore();
}

// ---- The diggers (Part 2, v0.6): they tunnel under the walls and pop up inside the fort (js/fort.js) ----
// Rotten bits shared by the three: a green rot patch with a few dark stitches across it.
function digRot(c, x, y, rx, ry, a, fl) {
  if (fl) return;
  c.fillStyle = 'rgba(120,170,70,0.75)'; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(20,12,16,0.75)'; c.lineWidth = 0.9; c.beginPath();
  for (let i = -1; i <= 1; i++) { const sx = x + i * rx * 0.55; c.moveTo(sx - 1.4, y - ry * 0.9); c.lineTo(sx + 1.4, y + ry * 0.9); }
  c.moveTo(x - rx * 0.9, y); c.lineTo(x + rx * 0.9, y); c.stroke();
}
// A zombie mole: plump and low, a big pink star nose, huge pink digging claws that paddle as it runs and slash when it bites.
function drawMole(c, z, k, atk) {
  const dead = z.dead, run = dead ? 0 : Math.sin(z.walkT * 2.2), bob = dead ? 0 : -Math.abs(run) * 1.2;
  const fur = k.fur, dark = k.dark, pink = k.fl ? '#ffffff' : k.two, pinkDark = k.fl ? '#eeeeee' : shade(z.shirt, -0.25), lite = k.fl ? '#ffffff' : shade(z.skin, 0.2);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const claw = near => {   // a big pink spade of a hand with four long nails
    const ph = dead ? 0.6 : Math.sin(z.walkT * 2.2 + (near ? 0 : Math.PI)) * 0.55, a = 0.35 + ph - atk * 1.3;
    c.save(); c.translate(near ? 11 : 8, -6 + bob); c.rotate(a);
    c.fillStyle = near ? pink : pinkDark; c.beginPath(); c.ellipse(4, 2, 5.5, 4, 0.2, 0, Math.PI * 2); c.fill();
    c.strokeStyle = k.fl ? '#ffffff' : '#f4ece0'; c.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(7, -1 + i * 2); c.lineTo(12.5, -2.5 + i * 2.6); c.stroke(); }
    c.restore();
  };
  claw(false);
  c.fillStyle = dark;   // little back feet and a pink tail
  c.beginPath(); c.ellipse(-10 + run * 2, -1.5, 3.5, 2, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = pink; c.lineWidth = 2; c.beginPath(); c.moveTo(-16, -9 + bob); c.quadraticCurveTo(-21, -9 + bob, -22, -6 + bob + run); c.stroke();
  c.fillStyle = fur; c.beginPath(); c.ellipse(-1, -10.5 + bob, 16, 10, -0.05, 0, Math.PI * 2); c.fill();   // the body
  c.fillStyle = lite; c.beginPath(); c.ellipse(-4, -16.5 + bob, 9, 2.4, -0.08, 0, Math.PI * 2); c.fill();   // velvety shine
  c.strokeStyle = k.fl ? '#ffffff' : 'rgba(255,240,250,0.35)'; c.lineWidth = 1.2;   // a light rim, so it shows on dark ground at night
  c.beginPath(); c.ellipse(-1, -10.5 + bob, 16, 10, -0.05, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
  digRot(c, -6, -9 + bob, 4.5, 3, 0.2, k.fl);
  if (!k.fl) {   // dirt on its back
    c.fillStyle = '#7a5a36'; circle(c, -9, -19 + bob, 2.2); circle(c, -4, -20.5 + bob, 1.6); circle(c, 1, -19.5 + bob, 1.3);
  }
  c.fillStyle = fur; c.beginPath(); c.ellipse(10, -10 + bob, 7, 6.5, 0.15, 0, Math.PI * 2); c.fill();   // the head
  c.fillStyle = pink; c.beginPath(); c.moveTo(14, -13 + bob); c.quadraticCurveTo(20, -12 + bob, 22, -10 + bob);   // the long pink snout
  c.quadraticCurveTo(20, -7 + bob, 14, -7 + bob); c.closePath(); c.fill();
  const wig = dead ? 0 : Math.sin(G.t * 9 + z.phase) * 0.25;   // the star nose: little pink feelers that wiggle
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + wig;
    c.fillStyle = i % 2 ? pinkDark : pink; c.beginPath(); c.ellipse(23 + Math.cos(a) * 2.6, -10 + bob + Math.sin(a) * 2.6, 2.1, 1.1, a, 0, Math.PI * 2); c.fill();
  }
  circle(c, 23, -10 + bob, 1.6, k.fl ? '#ffffff' : '#c85a74');
  zEye(c, 12.5, -13.5 + bob, 1.1, z.eye, dead);
  c.fillStyle = '#2a0f12'; c.fillRect(13, -6.5 + bob, 5, 1.3 + atk * 2);   // mouth, and two little fangs
  if (!k.fl) { c.fillStyle = '#f4ece0'; c.fillRect(14, -6.5 + bob, 1, 1.6); c.fillRect(16.5, -6.5 + bob, 1, 1.6); }
  claw(true);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
// A zombie groundhog: chubby, standing half up on its back legs, with big orange buck teeth that chomp when it bites.
function drawGroundhog(c, z, k, atk) {
  const dead = z.dead, run = dead ? 0 : Math.sin(z.walkT * 1.8), hop = dead ? 0 : -Math.abs(run) * 2;
  const fur = k.fur, dark = k.dark, belly = k.fl ? '#ffffff' : z.shirt, lite = k.fl ? '#ffffff' : shade(z.skin, 0.18);
  const tooth = k.fl ? '#ffffff' : '#f0a020', toothDark = k.fl ? '#eeeeee' : '#b86a10';
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.fillStyle = dark;   // the far back leg, and the stubby flat tail
  c.beginPath(); c.ellipse(-4 - run * 3, -3, 6, 3.5, 0, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.ellipse(-15, -6 + hop, 4.5, 2.6, -0.5, 0, Math.PI * 2); c.fill();
  c.save(); c.translate(-1, -15 + hop); c.rotate(0.18);   // the chubby body, leaning forward a little
  c.fillStyle = fur; c.beginPath(); c.ellipse(0, 0, 12.5, 15.5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = belly; c.beginPath(); c.ellipse(5.5, 2, 6.5, 11, 0.05, 0, Math.PI * 2); c.fill();
  c.fillStyle = lite; c.beginPath(); c.ellipse(-5, -8, 3, 6, 0.3, 0, Math.PI * 2); c.fill();
  digRot(c, -6, 4, 3.5, 4, 0.4, k.fl);
  c.restore();
  c.fillStyle = fur;   // the near back leg (a big haunch and a foot)
  c.beginPath(); c.ellipse(1 + run * 3, -5 + hop * 0.5, 6.5, 5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = dark; c.beginPath(); c.ellipse(4 + run * 3, -1, 5, 1.8, 0, 0, Math.PI * 2); c.fill();
  c.save(); c.translate(7, -31 + hop); c.rotate(dead ? 0.5 : 0.1 + atk * 0.15);   // the head
  c.fillStyle = fur; c.beginPath(); c.ellipse(0, 0, 9, 8, 0, 0, Math.PI * 2); c.fill();
  circle(c, -4, -7, 3, fur); circle(c, -4, -7, 1.6, dark);           // a round ear...
  poly(c, [2, -8.5, 3.5, -10, 5, -7.5, 3.5, -6.5], fur); c.fillStyle = dark; c.fillRect(3, -9, 1, 2);   // ...and a torn one
  c.fillStyle = belly; c.beginPath(); c.ellipse(6.5, 2, 5, 3.6, 0, 0, Math.PI * 2); c.fill();   // the muzzle
  circle(c, 10.5, 0.4, 1.8, k.fl ? '#ffffff' : '#2a1a14');   // nose
  zEye(c, 4, -2.5, 1.5, z.eye, dead);
  c.strokeStyle = k.fl ? '#ffffff' : 'rgba(30,20,16,0.6)'; c.lineWidth = 0.6; c.beginPath();   // whiskers
  for (const dy of [-0.5, 1.5]) { c.moveTo(9, 1 + dy); c.lineTo(14, dy); }
  c.stroke();
  const open = dead ? 0 : atk * 3.5;   // BIG orange buck teeth; the jaw drops open on a bite
  c.fillStyle = '#2a0f12'; c.fillRect(6.2, 4.6, 5, 1 + open);
  fillRR(c, 6.2, 3.8, 2.3, 4.6, 0.6, tooth); fillRR(c, 8.8, 3.8, 2.3, 4.6, 0.6, tooth);
  c.fillStyle = toothDark; c.fillRect(8.4, 4, 0.5, 4.2);
  c.fillStyle = fur; c.beginPath(); c.ellipse(7.5, 9.2 + open, 3.6, 1.6, 0, 0, Math.PI * 2); c.fill();   // chin
  c.restore();
  const paw = (dx, ph) => {   // little front paws held up at the chest, scrabbling (and reaching on a bite)
    const r = dead ? 0 : Math.sin(G.t * 7 + z.phase + ph) * 1.2;
    c.fillStyle = dark; c.beginPath(); c.ellipse(11 + dx + atk * 3, -19 + hop + r, 2.6, 2, 0.4, 0, Math.PI * 2); c.fill();
    c.strokeStyle = k.fl ? '#ffffff' : '#f4ece0'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(13 + dx + atk * 3, -19 + hop + r); c.lineTo(14.5 + dx + atk * 3, -18 + hop + r); c.stroke();
  };
  paw(-2.5, 1.5); paw(0, 0);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
// The Giant Sand Worm: a thick ringed body rising straight up out of the ground, swaying, with a big round mouth full of
// teeth on top that gapes wide on a bite. Dead: it sags back down into its hole (it doesn't fall over).
function drawWorm(c, z, k, atk) {
  const dead = z.dead, sag = dead ? Math.min(1, z.deadT * 1.6) : 0, n = 11, segH = 10.5 * (1 - sag * 0.4);
  const fur = k.fur, dark = k.dark, belly = k.fl ? '#ffffff' : z.shirt, lite = k.fl ? '#ffffff' : shade(z.skin, 0.15);
  const sway = i => (dead ? sag * i * i * 0.14 : Math.sin(G.t * 1.7 + z.phase - i * 0.38) * 7 * (i / n) + Math.sin(G.t * 3.1 + z.phase * 2 - i * 0.5) * 1.2);
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push([sway(i), -i * segH, 28 - i * 0.6]);   // x, y, half-width of each ring (getting a bit thinner)
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < n; i++) {   // the rings, from the ground up: body, a lighter belly stripe at the front, a dark seam
    const [x0, y0, r0] = pts[i], [x1, y1, r1] = pts[i + 1];
    c.fillStyle = i % 2 ? fur : lite; c.beginPath(); c.moveTo(x0 - r0, y0); c.lineTo(x1 - r1, y1 - 1); c.lineTo(x1 + r1, y1 - 1); c.lineTo(x0 + r0, y0); c.closePath(); c.fill();
    c.fillStyle = belly; c.beginPath(); c.moveTo(x0 + r0 * 0.35, y0); c.lineTo(x1 + r1 * 0.35, y1 - 1); c.lineTo(x1 + r1 * 0.92, y1 - 1); c.lineTo(x0 + r0 * 0.92, y0); c.closePath(); c.fill();
    c.strokeStyle = dark; c.lineWidth = 2; c.beginPath(); c.ellipse(x1, y1, r1, 3.2, 0, 0, Math.PI); c.stroke();
    if (i === 3) digRot(c, x0 - r0 * 0.4, y0 - segH * 0.5, 6, 4, 0.2, k.fl);
    if (i === 7) digRot(c, x0 - r0 * 0.1, y0 - segH * 0.4, 4, 3, -0.3, k.fl);
  }
  const [hx, hy, hr] = pts[n], open = dead ? 0.15 : 0.35 + atk * 0.65 + Math.sin(G.t * 2.4 + z.phase) * 0.05;
  c.save(); c.translate(hx, hy); c.rotate(dead ? 0.9 * sag : 0.45 + atk * 0.2);   // the head, tipped towards you
  c.fillStyle = fur; c.beginPath(); c.ellipse(0, -4, hr + 3, 11, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = lite; c.beginPath(); c.ellipse(-6, -11, 9, 3, 0, 0, Math.PI * 2); c.fill();
  const mw = (hr - 2) * (0.6 + open * 0.4), mh = 3 + open * 9;   // the round mouth on top, with rows of teeth all round the rim
  c.fillStyle = k.fl ? '#ffffff' : '#3a0a12'; c.beginPath(); c.ellipse(4, -12, mw, mh, 0, 0, Math.PI * 2); c.fill();
  if (!k.fl) { c.fillStyle = '#8a1a2a'; c.beginPath(); c.ellipse(4, -12 + mh * 0.25, mw * 0.55, mh * 0.45, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = k.fl ? '#ffffff' : '#f4ecd0';
  for (const ring of [1, 0.62]) {
    const T = 14;
    for (let j = 0; j < T; j++) {
      const a = j / T * Math.PI * 2, ex = 4 + Math.cos(a) * mw * ring, ey = -12 + Math.sin(a) * mh * ring;
      const ix = 4 + Math.cos(a) * mw * ring * 0.72, iy = -12 + Math.sin(a) * mh * ring * 0.72, tx = -Math.sin(a), ty = Math.cos(a);
      poly(c, [ex + tx * 1.6, ey + ty * 1.6 * (mh / mw), ix, iy, ex - tx * 1.6, ey - ty * 1.6 * (mh / mw)]);
    }
  }
  c.restore();
  zEye(c, hx + hr * 0.55, hy - 1, 2.6, z.eye, dead);   // glowing yellow eyes, one each side of the head
  zEye(c, hx + hr * 0.05, hy + 1, 2.1, z.eye, dead);
  // where it comes out of the ground: a mound of sand, and grains spilling off it
  const sand = k.fl ? '#ffffff' : '#c8a070', sandDark = k.fl ? '#eeeeee' : '#9a7448';
  c.fillStyle = sandDark; c.beginPath(); c.ellipse(0, 0, 40, 8, 0, Math.PI, 0); c.fill();
  c.fillStyle = sand; c.beginPath(); c.ellipse(-2, 0.5, 34, 6, 0, Math.PI, 0); c.fill();
  for (const [dx, dy, r] of [[-26, -3, 3], [22, -4, 2.6], [-12, -6, 2], [14, -6.5, 2.2], [31, -1.5, 2]]) circle(c, dx, dy, r, sand);
  if (!dead) {
    c.fillStyle = sand;
    for (let i = 0; i < 6; i++) {
      const ph = (G.t * 0.9 + i / 6 + z.phase) % 1, side = i % 2 ? 1 : -1, sx = sway(2) + side * (26 + ph * 6), sy = -24 + ph * 22;
      c.globalAlpha *= 1 - ph * 0.6; circle(c, sx, sy, 1.6); c.globalAlpha /= 1 - ph * 0.6;
    }
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
