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
//   Giant Zombie Beetle (Part 2 digger) a glossy armored shell that cracks open, a digging horn, snapping mandibles; Baby Beetles = small ones
//   Zombie Helicopter / Zombie Troop Truck (Part 2, Military Base) the vehicles that bring zombie troops
//   Zombie Goat / The Boulder Giant (Part 2, Mountain Peak, v0.16): at the end of this file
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

// The Giant Zombie Beetle (v0.8, a digger) and the Baby Beetles that scuttle out of it when it dies: the same picture, smaller
// (thicker lines, bigger eyes, a stubby horn and fewer small bits, so it still reads at 18 tall). About 100 wide, 58 tall.
// A domed, glossy armored shell with rivets and glowing green rot spots, a big digging horn, two toothed mandibles that
// snap open wide on a bite, six jointed legs that scuttle (the front pair are toothed digging rakes that paddle), dirt
// clods and green rot at the joints. The shell (z.shield, shieldHit in js/specials.js) stops bullets from the front:
// whole, it shines (and flashes on a hit); under half it gets a hairline crack; broken (shield 0), glowing cracks and
// missing chunks with green flesh showing. Only a type WITH a shell looks broken (a Wi-Fi guest gets shield 0 for every
// zombie that has none, like the babies). Dead: legs curled up under it (and twitching for a moment).
function drawBeetle(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, F = col => (fl ? '#ffffff' : col), ga = c.globalAlpha;
  const baby = z.T.h < BASE_H.beetle / 2, lw = baby ? 1.6 : 1, eyeS = baby ? 1.8 : 1;
  const cracked = !!z.T.shield && !(z.shield > 0), worn = !!z.T.shield && !cracked && z.shield < (z.maxShield || 0) * 0.5;
  const walk = dead ? 0 : z.walkT * 2.4, bob = dead ? 0 : -Math.abs(Math.sin(walk)) * 1.2;
  const shell = k.fur, dark = k.dark, glowG = k.two, lite = F(shade(z.skin, 0.7)), legC = F(shade(z.skin, 0.35)), deep = F(shade(z.skin, -0.6));
  const flesh = F('#4e9a32'), dirt = F('#6b4a2c'), dirtLite = F('#937048'), bone = F('#ece4cc'), hornC = F(shade(z.skin, 0.2));
  const glowDot = (x, y, r) => { if (fl) return; c.globalAlpha = ga * 0.35; circle(c, x, y, r * 2.2, glowG); c.globalAlpha = ga; circle(c, x, y, r, glowG); };
  const clod = (x, y, r) => { circle(c, x, y, r, dirt); circle(c, x + r * 0.8, y + r * 0.35, r * 0.65, dirt); if (!fl) circle(c, x - r * 0.3, y - r * 0.35, r * 0.45, dirtLite); };
  const line = (pts, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); };
  const trace = h => { c.moveTo(h[0], h[1]); for (let i = 2; i < h.length; i += 2) c.lineTo(h[i], h[i + 1]); c.closePath(); };
  c.lineCap = 'round'; c.lineJoin = 'round';
  // ---- Legs: 3 a side (near = the side facing you). Near front, near back and far middle step together, then the others.
  const HIP = [17, 3, -13], KNEE = [10, -4, -11], FOOT = [19, -6, -21];
  const leg = (i, near) => {
    const hx = HIP[i] + (near ? 0 : 3), hy = -11 + bob - (near ? 0 : 1.5), col = near ? legC : dark;
    let kx, ky, fx, fy;
    if (dead) {   // curled up under the belly
      kx = hx + KNEE[i] * 0.45; ky = hy + 7;
      fx = hx + KNEE[i] * 0.1 - 1; fy = hy + 3 + (z.deadT < 0.9 ? Math.sin(G.t * 34 + i * 2 + (near ? 0 : 1)) * 1.5 : 0);
    } else {
      const a = walk + ((i === 1) === near ? Math.PI : 0), sw = Math.sin(a), up = Math.max(0, Math.cos(a)), reach = i === 0 ? 7 : 4.5;   // the front pair paddles like it's digging
      kx = hx + KNEE[i] + sw * reach * 0.4; ky = hy - 7 - up * 2.5;
      fx = hx + FOOT[i] + sw * reach; fy = -up * (i === 0 ? 5 : 3.5);
    }
    if (near && !fl) circle(c, hx, hy, 2.2 * lw, flesh);   // rotten flesh at the hip
    line([hx, hy, kx, ky], col, 5 * lw);                    // the thick upper leg
    if (i === 0) {   // the front legs: wide digging rakes with teeth along the front edge
      const len = Math.hypot(fx - kx, fy - ky);
      c.save(); c.translate(kx, ky); c.rotate(Math.atan2(fy - ky, fx - kx));
      poly(c, [0, -2 * lw, len, -3.2 * lw, len + 1, 0.8, 0, 2 * lw], col);
      for (let j = 0; j < 3; j++) { const tx = len * (0.42 + j * 0.22), ey = -lw * (2 + 1.2 * tx / len); poly(c, [tx - 1.6, ey + 0.4, tx + 0.6, ey - 2.4 * lw, tx + 1, ey + 0.4], col); }
      c.restore();
    } else line([kx, ky, fx, fy], col, 3.6 * lw);
    line([fx + (i === 2 ? 1 : -1.5), fy, fx + (i === 2 ? -3 : 3), fy - 0.5], near ? dark : deep, 1.5 * lw);   // a little hooked foot
    if (!fl) circle(c, kx, ky, 1.3 * lw, near ? '#5aa83a' : '#35662a');   // and a rotten knee
  };
  for (let i = 0; i < 3; i++) leg(i, false);
  c.save(); c.translate(0, bob);
  // ---- The belly underneath, in segments.
  c.fillStyle = dark; c.beginPath(); c.ellipse(-4, -10, 31, 5.5, -0.04, 0, Math.PI * 2); c.fill();
  if (!fl && !baby) { c.strokeStyle = deep; c.lineWidth = 1; c.beginPath(); for (const bx of [-22, -13, -4, 5]) { c.moveTo(bx, -14.5); c.quadraticCurveTo(bx + 1.5, -10, bx, -5.5); } c.stroke(); }
  // ---- The shell (the wing cases): a glossy dome.
  const shellPath = () => { c.beginPath(); c.ellipse(-15, -15, 33, 35, -0.06, Math.PI * 0.97, Math.PI * 2.03); c.quadraticCurveTo(-14, -5, -47.6, -9.7); c.closePath(); };
  const CUTS = [[-35, -57, -31, -45, -26, -47, -23, -39, -18, -44, -13, -41, -9, -57],   // broken: a chunk gone from the top,
    [-14, -32, -9, -36, -4, -33, -2, -27, -6, -22, -11, -24, -15, -27],                     // a hole in the side
    [-43, -24, -38, -27, -35, -21, -40, -18]];                                               // and a small one at the back
  if (cracked) {   // under the broken shell: glowing green flesh (it only shows through the holes)
    c.save(); shellPath(); c.clip();
    c.fillStyle = F('#24461a'); c.beginPath(); c.ellipse(-15, -14, 30, 31, -0.06, 0, Math.PI * 2); c.fill();
    if (!fl) {
      for (const [gx, gy, gr] of [[-22, -42, 7], [-9, -29, 5], [-39, -22, 3.2]]) {
        c.globalAlpha = ga * 0.8; circle(c, gx, gy, gr, '#4e9a32'); c.globalAlpha = ga * 0.6; circle(c, gx, gy, gr * 0.65, glowG);
      }
      c.globalAlpha = ga; for (const [gx, gy, gr] of [[-24, -42, 1.6], [-18, -41.5, 1.3], [-9, -30, 1.6], [-39, -22, 1]]) circle(c, gx, gy, gr, '#d8ffb0');
      c.fillStyle = '#16290e'; for (const [px, py] of [[-28, -42.5], [-21, -40], [-6, -26], [-12, -32]]) circle(c, px, py, 0.9);
    }
    c.restore();
  }
  c.save();
  if (cracked) { c.beginPath(); c.rect(-90, -100, 180, 110); for (const h of CUTS) trace(h); c.clip('evenodd'); }   // the missing chunks
  shellPath(); c.fillStyle = shell; c.fill();
  if (!fl) {
    c.save(); shellPath(); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(-15, -5, 42, 11, -0.06, 0, Math.PI * 2); c.fill();   // darker along the bottom edge
    c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(-52, -22, 14, 30, 0, 0, Math.PI * 2); c.fill();    // and round the back
    if (!baby) {
      c.strokeStyle = 'rgba(0,0,0,0.32)'; c.lineWidth = 1;   // grooves along the dome, with rivet-like bumps between them
      for (const f of [0.8, 0.58]) { c.beginPath(); c.ellipse(-15, -15, 33 * (f + 0.1), 35 * f, -0.06, Math.PI * 1.03, Math.PI * 1.97); c.stroke(); }
      for (const [rx, ry] of [[-41, -26], [-31, -34], [-19, -38.5], [-6, -37.5]]) {
        circle(c, rx + 0.4, ry + 0.6, 1.7, 'rgba(0,0,0,0.4)'); circle(c, rx, ry, 1.45, lite); circle(c, rx - 0.45, ry - 0.45, 0.55, 'rgba(255,255,255,0.7)');
      }
    }
    c.fillStyle = 'rgba(255,255,255,0.17)'; c.beginPath(); c.ellipse(-20, -40, 20, 5.5, -0.12, 0, Math.PI * 2); c.fill();   // the glossy shine
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(-26, -43, 7, 2, -0.18, 0, Math.PI * 2); c.fill();
    circle(c, -14, -45, 1.3, 'rgba(255,255,255,0.65)');
    glowDot(-33, -19, 1.8); glowDot(-9, -22, 1.3); if (!baby) glowDot(-25, -29, 1);   // glowing green rot spots
    if (!cracked) { const h = [-45, -31, -41, -27, -43, -23, -39, -20]; line(h, deep, 1.8); line(h, glowG, 0.8); }   // and a small glowing crack
    if (worn) { const h = [-12, -51, -14, -45, -9, -40, -12, -34, -7, -29]; line(h, deep, 1.8); line(h, glowG, 0.7); }   // nearly broken: a long one
    if (z.shieldFlash > 0) { c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(-60, -60, 90, 60); }   // CLANG: a bullet bounced off
    c.restore();
    c.strokeStyle = 'rgba(210,255,180,0.3)'; c.lineWidth = 1.5 * lw;   // a light rim, so it shows on dark ground at night
    c.beginPath(); c.ellipse(-15, -15, 31.8, 33.8, -0.06, Math.PI * 1.08, Math.PI * 1.9); c.stroke();
  }
  c.restore();
  if (cracked && !fl) {   // the broken edges of the shell, and glowing cracks running out from the holes
    c.save(); shellPath(); c.clip();
    for (const [col, w] of [[deep, 2.4], [lite, 0.8]]) { c.strokeStyle = col; c.lineWidth = w; for (const h of CUTS) { c.beginPath(); trace(h); c.stroke(); } }
    for (const h of [[-23, -39, -21, -36, -24, -33, -19, -31, -15, -29], [-6, -22, -9, -18, -5, -15, -8, -9], [-2, -28, 2, -31, 5, -27, 9, -30],
      [-31, -45, -35, -40, -32, -36, -38, -32, -38, -27], [-34, -38, -40, -41, -44, -37], [-40, -19, -45, -14], [-13, -41, -9, -45, -4, -43]]) {
      c.globalAlpha = ga * 0.28; line(h, glowG, 3.6); c.globalAlpha = ga; line(h, deep, 1.9); line(h, glowG, 0.8);
    }
    c.restore();
  }
  clod(-36, -12, 3); clod(-25, -9.5, 2.2); if (!baby) clod(-45, -15, 1.7);   // mud caked on from digging
  // ---- The head shield (lower than the shell, with a hump), and green rot showing in the joint between them.
  c.fillStyle = flesh; c.beginPath(); c.ellipse(3, -30, 2.8, 11.5, 0.15, 0, Math.PI * 2); c.fill();
  glowDot(3, -36, 1.1);
  const proPath = () => { c.beginPath(); c.moveTo(2, -38); c.bezierCurveTo(12, -47, 28, -42, 32, -28); c.quadraticCurveTo(34, -15, 26, -11); c.lineTo(2, -11); c.closePath(); };
  proPath(); c.fillStyle = shell; c.fill();
  if (!fl) {
    c.save(); proPath(); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(18, -9, 20, 9, 0.1, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.2)'; c.beginPath(); c.ellipse(15, -39, 9, 2.6, -0.2, 0, Math.PI * 2); c.fill();
    circle(c, 11, -40, 1.1, 'rgba(255,255,255,0.65)');
    c.restore();
    c.strokeStyle = 'rgba(210,255,180,0.3)'; c.lineWidth = 1.5 * lw; c.beginPath(); c.moveTo(4, -37.5); c.bezierCurveTo(13, -45.5, 27, -41, 30.5, -29); c.stroke();
    if (!baby) for (const [rx, ry] of [[20, -35], [26, -29]]) { circle(c, rx + 0.4, ry + 0.6, 1.5, 'rgba(0,0,0,0.4)'); circle(c, rx, ry, 1.25, lite); }
  }
  clod(25, -16, 2.2);
  // ---- The head: a big digging horn, glowing eyes, feelers, and two mandibles that snap (wide open on a bite).
  const open = dead ? 0.1 : Math.max(atk, 0.12 + Math.abs(Math.sin(G.t * 3.4 + z.phase)) * 0.2);
  const jawFar = F(shade(z.skin, 0.08));
  const mand = near => {   // a curved pincer with teeth on the inside
    const sd = near ? 1 : -1;
    c.save(); c.translate(near ? 9 : 7, near ? 5 : 3); c.rotate(sd * (0.08 + open * 0.75)); c.scale(1.35, 1.35 * sd);
    c.fillStyle = near ? legC : jawFar; c.beginPath(); c.moveTo(0, -2.2); c.quadraticCurveTo(7, -0.6, 12.5, -3.4); c.quadraticCurveTo(10.5, 3.8, 0, 3.2); c.closePath(); c.fill();
    c.fillStyle = bone; poly(c, [3, -1.5, 4.3, -3.8, 5.6, -1.3]); poly(c, [7, -1.1, 8.3, -3.4, 9.6, -1.5]);
    c.restore();
  };
  c.save(); c.translate(30, -21); c.rotate(dead ? 0.35 : atk * 0.22 + Math.sin(G.t * 2.3 + z.phase) * 0.04 + Math.sin(walk * 2) * 0.025);
  mand(false);
  c.fillStyle = shell; c.beginPath(); c.ellipse(5, 1, 11, 9, 0.2, 0, Math.PI * 2); c.fill();
  if (!fl) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(6, 5.5, 8, 3.5, 0.2, 0, Math.PI * 2); c.fill(); }
  zEye(c, 3.5, -3.5, 1.5 * eyeS, z.eye, dead);   // the far eye
  c.save(); c.translate(5, -4); if (baby) c.scale(0.62, 0.62);   // the horn (a stubby one on a baby)
  const B0 = [-6, -1], BC = [4, -18], TIP = [-2, -34], FC = [14, -20], F0 = [7, 1];
  const q = (a, b, d, t) => [0, 1].map(j => (1 - t) * (1 - t) * a[j] + 2 * (1 - t) * t * b[j] + t * t * d[j]);
  c.fillStyle = hornC; c.beginPath(); c.moveTo(B0[0], B0[1]); c.quadraticCurveTo(BC[0], BC[1], TIP[0], TIP[1]); c.quadraticCurveTo(FC[0], FC[1], F0[0], F0[1]); c.closePath(); c.fill();
  poly(c, [5.5, -21.5, 11.5, -27, 6.8, -25.6], hornC);   // a spike on the front of it
  if (!fl) {
    c.strokeStyle = deep; c.lineWidth = 1.1; c.beginPath();   // ridges across it
    for (const t of [0.28, 0.5, 0.7]) { const [ax, ay] = q(B0, BC, TIP, t), [bx, by] = q(TIP, FC, F0, 1 - t); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 1.5, bx, by); }
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.4; c.beginPath();   // a shine down the front edge
    for (let t = 0.08; t <= 0.62; t += 0.06) { const [x, y] = q(TIP, FC, F0, t); if (t < 0.1) c.moveTo(x - 1.2, y); else c.lineTo(x - 1.2, y); }
    c.stroke();
    clod(-1.5, -31, 1.4);   // dirt on the tip, from digging
  }
  clod(7, -1, 2);
  c.restore();
  zEye(c, 9, -1, 2.3 * eyeS, z.eye, dead);   // the near eye
  c.fillStyle = F('#2a0f12'); c.beginPath(); c.ellipse(10.5, 4.2, 3, 1.2 + open * 2.4, 0, 0, Math.PI * 2); c.fill();   // the mouth
  if (!fl && atk > 0.25) { c.globalAlpha = ga * 0.85; circle(c, 13.5, 6 + atk * 5, 1.2, glowG); c.globalAlpha = ga; }   // green drool
  mand(true);
  c.restore();
  c.restore();
  for (let i = 0; i < 3; i++) leg(i, true);
  if (!dead && !fl && !baby) {   // crumbs of dirt falling off it
    c.fillStyle = dirt;
    for (let i = 0; i < 3; i++) { const ph = (G.t * 1.1 + i / 3 + z.phase) % 1; c.globalAlpha = ga * (1 - ph); circle(c, -38 + i * 10, -12 + bob + ph * 12, 1.2); }
    c.globalAlpha = ga;
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// ---- The v0.13 BIG zombies: one of its own for each fort (stats in ZTYPES, js/zombies.js) ----------------------------
//   Zombie Bull (Farmhouse Fort)   paws the ground, then CHARGES with its horns down
//   Bigfoot (Forest Fort)          a huge hairy ape-man that throws rocks (drawBoulder; the shot is drawn in js/bosses.js)
//   Woolly Mammoth (Arctic)        slow and HUGE, tusks that smash walls, frost in its fur
//   Zombie Gorilla (City)          a silverback out of the zoo, knuckle-walking, leaps over walls
//   (the Juggernaut, Military Base, is a humanoid in a bomb suit: js/specials.js)
// Shared bits. A rot patch in a colour (like digRot, which is always green), with stitches across it.
function rotPatch(c, x, y, rx, ry, a, col, fl) {
  if (fl) return;
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(30,50,20,0.35)'; c.beginPath(); c.ellipse(x + rx * 0.2, y + ry * 0.25, rx * 0.5, ry * 0.45, a, 0, Math.PI * 2); c.fill();
  c.strokeStyle = 'rgba(20,12,16,0.8)'; c.lineWidth = 1; c.beginPath();
  const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + u * ca - v * sa, y + u * sa + v * ca];
  let [px, py] = P(-rx * 0.95, 0); c.moveTo(px, py); [px, py] = P(rx * 0.95, 0); c.lineTo(px, py);
  for (let i = -1; i <= 1; i++) { [px, py] = P(i * rx * 0.5 - 1.2, -ry * 0.75); c.moveTo(px, py); [px, py] = P(i * rx * 0.5 + 1.2, ry * 0.75); c.lineTo(px, py); }
  c.stroke();
}
// A ragged hole torn in the hide, with the ribs showing (and green rot round its edge).
function ribHole(c, x, y, rx, ry, a, fl) {
  if (fl) return;
  c.save(); c.translate(x, y); c.rotate(a);
  const edge = grow => {
    c.beginPath();
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2, r = (0.78 + 0.34 * hash(i * 7.3 + rx * 1.1)) * (i % 2 ? 1 : 0.9);
      const px = Math.cos(t) * (rx * r + grow), py = Math.sin(t) * (ry * r + grow);
      if (i) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.closePath();
  };
  edge(1.8); c.fillStyle = 'rgba(120,170,70,0.9)'; c.fill();
  edge(0); c.fillStyle = '#3a1418'; c.fill();
  c.clip();
  c.fillStyle = '#6a2a2a'; c.beginPath(); c.ellipse(-rx * 0.2, -ry * 0.3, rx * 0.7, ry * 0.45, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#e4d8bc'; c.lineWidth = Math.max(1.2, rx * 0.17); c.beginPath();
  const n = Math.max(2, Math.round(rx / 3.4));
  for (let i = 0; i < n; i++) { const bx = -rx * 0.55 + (i / (n - 1)) * rx * 1.1; c.moveTo(bx - 1, -ry * 1.1); c.quadraticCurveTo(bx + rx * 0.28, 0, bx - 0.5, ry * 1.1); }
  c.stroke();
  c.restore();
}
// A shaggy oval of fur (little points all round it) as a path, added to the current path. a = how it is turned.
function shagPath(c, cx, cy, rx, ry, n, a = 0, jag = 0.12) {
  const ca = Math.cos(a), sa = Math.sin(a);
  for (let i = 0; i < n * 2; i++) {
    const t = (i / (n * 2)) * Math.PI * 2, r = i % 2 ? 1 + jag : 1 - jag * 0.25, px = Math.cos(t) * rx * r, py = Math.sin(t) * ry * r;
    if (i === 0) c.moveTo(cx + px * ca - py * sa, cy + px * sa + py * ca); else c.lineTo(cx + px * ca - py * sa, cy + px * sa + py * ca);
  }
  c.closePath();
}
// A tapering shape along a line of points (a horn, a tusk, a trunk): w0 wide at the start, w1 at the end, with a
// pointed tip. Makes the path; fill it, stroke it, or clip to it.
function taperPath(c, pts, w0, w1, tip = 0) {
  const n = pts.length, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i], [ax, ay] = pts[Math.max(0, i - 1)], [bx, by] = pts[Math.min(n - 1, i + 1)];
    const an = Math.atan2(by - ay, bx - ax) + Math.PI / 2, hw = lerp(w0, w1, i / (n - 1)) / 2;
    L.push(x + Math.cos(an) * hw, y + Math.sin(an) * hw); R.push(x - Math.cos(an) * hw, y - Math.sin(an) * hw);
  }
  const [ex, ey] = pts[n - 1], [px, py] = pts[n - 2], ea = Math.atan2(ey - py, ex - px);
  c.beginPath(); c.moveTo(L[0], L[1]);
  for (let i = 2; i < L.length; i += 2) c.lineTo(L[i], L[i + 1]);
  c.lineTo(ex + Math.cos(ea) * (w1 / 2 + tip), ey + Math.sin(ea) * (w1 / 2 + tip));
  for (let i = R.length - 2; i >= 0; i -= 2) c.lineTo(R[i], R[i + 1]);
  c.closePath();
}
// A two-part arm or leg from (sx, sy) that reaches for (tx, ty): returns [elbow x, y, hand x, y]. bend 1 = the elbow
// sticks out backwards (arms), -1 = forwards (knees).
function limbIK(sx, sy, tx, ty, l1, l2, bend) {
  const dx = tx - sx, dy = ty - sy, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.5);
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * bend;
  const ex = sx + Math.cos(a + b) * l1, ey = sy + Math.sin(a + b) * l1, ha = Math.atan2(ty - ey, tx - ex);
  return [ex, ey, ex + Math.cos(ha) * l2, ey + Math.sin(ha) * l2];
}
// A big lumpy grey rock centred on (0, 0), r = its size. spin turns its shape; the light always comes from the top left.
// Bigfoot holds one up to throw it, and the thrown one is drawn with this too (drawShots in js/bosses.js).
const BOULDER = [1, 0.84, 1.05, 0.9, 1.1, 0.82, 1, 0.95, 0.86, 1.04];
function drawBoulder(c, r, fl, spin = 0) {
  const F = col => (fl ? '#ffffff' : col), n = BOULDER.length, pt = (i, s) => { const a = i / n * Math.PI * 2 + spin; return [Math.cos(a) * r * BOULDER[i] * s, Math.sin(a) * r * BOULDER[i] * s]; };
  c.lineJoin = 'round';
  c.beginPath(); for (let i = 0; i < n; i++) { const [x, y] = pt(i, 1); if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath();
  c.fillStyle = F('#85858c'); c.fill(); c.strokeStyle = F('#3c3c44'); c.lineWidth = Math.max(1.2, r * 0.13); c.stroke();
  if (!fl) {
    c.save(); c.clip();
    c.fillStyle = 'rgba(30,30,40,0.35)'; c.beginPath(); c.ellipse(r * 0.35, r * 0.45, r * 0.95, r * 0.7, 0.4, 0, Math.PI * 2); c.fill();   // the shady side
    c.fillStyle = '#a8a8b0'; c.beginPath(); c.ellipse(-r * 0.3, -r * 0.35, r * 0.55, r * 0.42, -0.5, 0, Math.PI * 2); c.fill();          // the lit side
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(-r * 0.42, -r * 0.48, r * 0.2, r * 0.11, -0.6, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#3c3c44'; c.lineWidth = Math.max(0.9, r * 0.09); c.beginPath();   // cracks (they turn with it)
    const cr = (u, v) => [Math.cos(spin) * u - Math.sin(spin) * v, Math.sin(spin) * u + Math.cos(spin) * v];
    for (const line of [[[0.05, -0.55], [0.2, -0.2], [0.05, 0.1], [0.3, 0.5]], [[-0.6, 0.15], [-0.3, 0.3], [-0.25, 0.6]]]) {
      line.forEach(([u, v], i) => { const [x, y] = cr(u * r, v * r); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
    }
    c.stroke();
    const [mx, my] = cr(-0.35 * r, 0.55 * r);   // a bit of moss
    c.fillStyle = '#6a8a3a'; c.beginPath(); c.ellipse(mx, my, r * 0.28, r * 0.15, spin, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  c.lineJoin = 'miter';
}

// The Zombie Bull (Farmhouse Fort): about 96 wide and 74 tall. A heavy dark bull with a big shoulder hump, long curved
// horns, a brass nose ring, green rot patches with stitches (k.two), a hole in its side with the ribs showing, glowing red
// eyes and steam puffing out of its nostrils. pose 1 = winding up a charge: head down, snorting hard, tail lashing,
// pawing the ground with its front hoof (the dust comes from the logic). pose 2 = CHARGING: head low and the horns
// pointing forward, galloping. atk = a horn toss upward (it rears a little). Dead: legs stiff (the caller tips it over).
function drawBull(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, F = col => (fl ? '#ffffff' : col);
  const wind = z.pose === 1 && !dead, charge = z.pose === 2 && !dead;
  const fur = k.fur, dark = k.dark, rot = k.two, deep = F(shade(z.skin, -0.5)), muzzle = F(shade(z.skin, 0.55));
  const hoof = F('#1c1612'), bone = F('#efe5cc'), boneDark = F('#c2b392'), tip = F('#2e241c'), brass = F('#e0b040');
  const w = dead ? 0 : z.walkT * (charge ? 2.3 : 1.15);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const bob = dead ? 0 : -Math.abs(Math.sin(w)) * (charge ? 3 : 0.8), shake = wind ? Math.sin(G.t * 38) * 0.7 : 0;
  c.save(); c.translate(-30 + shake, bob); c.rotate((charge ? 0.05 : wind ? 0.06 : 0) - atk * 0.1); c.translate(30, 0);   // tips forward, or rears back on a toss
  // Legs: [hip angle, knee angle]. A walk moves the diagonal pairs together; a gallop moves the front pair, then the back pair.
  const gait = (ph, front, near) => {
    if (dead) return [front ? -0.08 : 0.1, 0.12];
    if (wind) {
      if (front && near) { const s = G.t * 11 + z.phase; return [-0.05 + Math.sin(s) * 0.5, Math.max(0, Math.sin(s + 1.3)) * 1.2]; }   // pawing the ground
      return [front ? -0.22 : 0.2, 0.04];   // the others braced
    }
    const s = w + ph;
    return [Math.sin(s) * (charge ? 0.8 : 0.34), Math.max(0, -Math.cos(s)) * (charge ? 1.25 : 0.6)];
  };
  const leg = (hx, g, col, th) => {   // a thick muscly top, a shorter lower leg, a split hoof
    c.save(); c.translate(hx, -35); c.rotate(g[0]);
    c.fillStyle = col; c.beginPath(); c.ellipse(0, 2, th / 2, 12, 0, 0, Math.PI * 2); c.fill();
    fillRR(c, -5, 0, 10, 18, 5, col);
    c.translate(0, 15); c.rotate(g[1]);
    fillRR(c, -4.3, -3, 8.6, 17, 4, col);
    fillRR(c, -5.4, 13, 12, 7, 2.6, hoof);
    if (!fl) { c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(-4.6, 13.7, 10, 1.2); c.fillStyle = '#0a0806'; c.fillRect(1.8, 14.5, 1.2, 5.5); }
    c.restore();
  };
  const P = charge ? [0, 0.45, Math.PI, Math.PI + 0.45] : [0, Math.PI, Math.PI, 0];   // near front, far front, near back, far back
  leg(-23, gait(P[3], false, false), dark, 15);
  leg(15, gait(P[1], true, false), dark, 14);
  // the tail, with a tuft on the end (it lashes when it's angry)
  const tw = dead ? 0 : Math.sin(G.t * (wind ? 10 : charge ? 7 : 3) + z.phase) * (wind ? 7 : 4);
  c.strokeStyle = dark; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-43, -55); c.quadraticCurveTo(-54, -50, -52 + tw * 0.6, -33 - (charge ? 8 : 0)); c.stroke();
  c.fillStyle = deep; c.beginPath(); c.ellipse(-52 + tw * 0.6, -30 - (charge ? 8 : 0), 2.8, 5, 0.15 + tw * 0.03, 0, Math.PI * 2); c.fill();
  // the body: rump, barrel, a big shoulder hump and a deep chest
  const ell = (x, y, rx, ry, r = 0) => { c.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); c.ellipse(x, y, rx, ry, r, 0, Math.PI * 2); };
  const body = () => { c.beginPath(); ell(-29, -45, 18, 16.5); ell(-6, -43, 33, 16.5); ell(13, -46, 23, 20); ell(5, -57, 16, 10, -0.15); ell(27, -36, 12, 12.5); };
  body(); c.fillStyle = fur; c.fill();
  if (!fl) {
    c.save(); body(); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(-4, -24, 48, 8, 0, 0, Math.PI * 2); c.fill();   // darker underneath
    c.strokeStyle = 'rgba(255,232,210,0.2)'; c.lineWidth = 2.5;   // a light rim along the top, so it shows at night
    c.beginPath(); c.ellipse(-29, -45, 17, 15.5, 0, Math.PI * 1.12, Math.PI * 1.7); c.stroke();
    c.beginPath(); c.ellipse(5, -57, 15, 9, -0.15, Math.PI * 1.05, Math.PI * 1.85); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.18)'; for (const [x, y] of [[-10, -54], [-2, -50], [-24, -42], [4, -40]]) { c.beginPath(); c.ellipse(x, y, 5, 1.4, 0.4, 0, Math.PI * 2); c.fill(); }   // hair
    c.restore();
    ribHole(c, -12, -43, 6.5, 5, 0.1, fl);
    rotPatch(c, -33, -50, 5, 3.6, -0.2, rot, fl);
    c.strokeStyle = 'rgba(20,12,16,0.8)'; c.lineWidth = 1.1; c.beginPath();   // a long stitched gash on the shoulder
    c.moveTo(4, -45); c.quadraticCurveTo(12, -42, 18, -34);
    for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4, x = lerp(4, 18, u) + Math.sin(u * 3) * 2, y = lerp(-45, -34, u * u); c.moveTo(x - 2, y + 1.5); c.lineTo(x + 2, y - 1.5); }
    c.stroke();
  }
  leg(-31, gait(P[2], false, true), fur, 19);
  leg(22, gait(P[0], true, true), fur, 16);
  // The head: horns, a curly forehead, a pale muzzle with a nose ring, and glowing red eyes under an angry brow.
  const ha = dead ? 0.35 : (charge ? 0.98 : wind ? 0.8 + Math.sin(G.t * 21) * 0.04 : 0.3 + Math.sin(w * 2) * 0.04) - atk * 1.15;
  c.save(); c.translate(31, -50); c.rotate(ha); c.scale(1.14, 1.14);
  const horn = (dx, dy, col, s) => {   // a curve from the top of the head, out and up, then forward to a dark point
    const A = [0 + dx, -8 + dy], B = [-8 + dx, -25 + dy], C = [13 + dx, -29 + dy], N = 10, pts = [];
    for (let i = 0; i <= N; i++) { const u = i / N; pts.push([0, 1].map(j => (1 - u) * (1 - u) * A[j] + 2 * (1 - u) * u * B[j] + u * u * C[j])); }
    taperPath(c, pts, 7.4 * s, 1.6 * s, 1); c.fillStyle = col; c.fill();
    if (!fl) { c.strokeStyle = deep; c.lineWidth = 1.2; c.stroke(); }
    taperPath(c, pts.slice(7), 3.2 * s, 1.6 * s, 1); c.fillStyle = tip; c.fill();
    if (!fl) { const [x, y] = pts[1]; c.strokeStyle = 'rgba(80,60,40,0.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 3 * s, y + 0.5); c.lineTo(x + 3 * s, y - 0.5); c.stroke(); }   // a growth ring
  };
  horn(-4, 1, boneDark, 0.9);   // the far horn
  c.save(); c.translate(-1, -5); c.rotate(-0.55 + (dead ? 0 : Math.sin(G.t * 2.3 + z.phase) * 0.12));   // the ear (with a bite out of it)
  c.fillStyle = dark; c.beginPath(); c.ellipse(-6, 0, 7, 2.9, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = F('#9a6262'); c.beginPath(); c.ellipse(-6, 0, 4.5, 1.4, 0, 0, Math.PI * 2); c.fill();
  circle(c, -12.5, -1.6, 1.9, fur);
  c.restore();
  fillRR(c, -5, -10, 24, 19, 8.5, fur);   // the skull
  fillRR(c, 12, -6.5, 16, 16, 7, muzzle);  // the muzzle
  if (!fl) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(12, 4, 16, 2); }
  horn(0, 0, bone, 1);   // the near horn
  for (const [x, y, r] of [[2, -10, 2.8], [6, -10.6, 2.9], [10, -9.6, 2.4]]) circle(c, x, y, r, deep);   // curls on its forehead
  rotPatch(c, 3, 3, 3.6, 2.6, 0.25, rot, fl);
  c.fillStyle = F('#1a0e0c'); c.beginPath(); c.ellipse(24, -0.8, 2.2, 1.6, 0.3, 0, Math.PI * 2); c.fill();   // nostril
  c.fillStyle = F('#2a0f12'); c.fillRect(15, 7.4, 11, 1.5 + atk * 2.5);   // mouth
  if (!fl) { c.fillStyle = '#e8e0c8'; c.fillRect(17, 7.4, 1.6, 1.5); c.fillRect(21, 7.4, 1.6, 1.5); }
  if (dead) fillRR(c, 20, 8.5, 3, 5.5, 1.5, F('#c8606e'));   // tongue out
  c.strokeStyle = brass; c.lineWidth = 1.7; c.beginPath(); c.arc(27.2, 4.3, 3.4, 0, Math.PI * 2); c.stroke();   // the nose ring
  poly(c, [1.5, -8, 13.5, -5.2, 13, -2.6, 2, -4.8], deep);   // an angry brow
  zEye(c, 8.5, -2.4, 2.3, z.eye, dead);
  if (!dead && !fl) {   // steam puffing out of its nostrils (lots when it's about to charge)
    const hard = wind || charge;
    for (let i = 0; i < 4; i++) {
      const ph = (G.t * (hard ? 2.6 : 0.9) + i / 4 + z.phase) % 1;
      c.fillStyle = `rgba(236,236,242,${(1 - ph) * (hard ? 0.6 : 0.32)})`;
      circle(c, 27 + ph * (charge ? -12 : 9), 1 + ph * 5 - ph * ph * (charge ? 16 : 9), 1.3 + ph * (hard ? 5 : 3.5));
    }
  }
  c.restore();
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Woolly Mammoth (Arctic Outpost): about 150 wide and 110 tall. A huge shaggy zombie mammoth: a high domed head and a
// sloping back, long hanging fur (k.fur) with snow, frost and icicles in it (k.two, a pale ice colour), pillar legs with
// round toenailed feet, a swinging trunk, two long curved ivory tusks, a small ear, glowing eyes, and a rotten hole in its
// side with the ribs showing. A slow, heavy stomp. atk = the head tosses and the tusks swing up (it smashes walls with
// them) and the trunk curls up high.
function drawMammoth(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, F = col => (fl ? '#ffffff' : col), ga = c.globalAlpha;
  const fur = k.fur, dark = k.dark, ice = k.two, deep = F(shade(z.skin, -0.45)), lite = F(shade(z.skin, 0.3));
  const ivory = F('#f2e8d0'), ivoryDark = F('#cbbb96'), ivoryLine = F('#5a4a36'), nail = F('#e8dcc0');
  const w = dead ? 0 : z.walkT * 0.8, bob = dead ? 0 : -Math.abs(Math.sin(w * 2)) * 1.6;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); c.translate(-60, bob); c.rotate(-atk * 0.05); c.translate(60, 0);   // the front lifts a little on a tusk swing
  const leg = (x, ph, col) => {   // a thick pillar with a round foot and toenails; it swings a little and lifts its foot
    const s = dead ? 0 : Math.sin(w + ph), lift = dead ? 0 : Math.max(0, Math.cos(w + ph)) * 6;
    c.save(); c.translate(x, -54); c.rotate(-s * 0.15);
    fillRR(c, -11, -4, 22, 54 - lift, 9, col);
    const fy = 50 - lift;
    c.fillStyle = col; c.beginPath(); c.ellipse(1.5, fy - 5, 14.5, 6, 0, 0, Math.PI * 2); c.fill();
    for (let i = 0; i < 3; i++) { c.fillStyle = nail; c.beginPath(); c.ellipse(5 + i * 4, fy - 3.6, 2.1, 2.7, 0, Math.PI, 0); c.fill(); }
    c.restore();
  };
  // Long hair hanging down under the body (hash keeps the strands still from frame to frame).
  const fringe = (col, x0, x1, top, len, n, seed, strands) => {
    const tips = [];
    c.fillStyle = col; c.beginPath(); c.moveTo(x0, top);
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = lerp(x0, x1, u), sw = dead ? 0 : Math.sin(G.t * 1.8 + z.phase + i * 0.8 + w) * 2.2;
      const yb = top + len * (0.5 + 0.5 * Math.sin(u * Math.PI)) + (hash(i * 3.1 + seed) - 0.5) * 7;
      c.lineTo(x + sw, yb); tips.push([x + sw, yb]);
      if (i < n) c.lineTo(x + (x1 - x0) / n * 0.5, yb - 6 - hash(i * 5.3 + seed) * 5);
    }
    c.lineTo(x1, top); c.closePath(); c.fill();
    if (strands && !fl) {
      c.strokeStyle = deep; c.lineWidth = 1.2; c.beginPath();
      for (const [x, y] of tips) { c.moveTo(x - 1, top + 8); c.lineTo(x, y - 3); }
      c.stroke();
    }
    return tips;
  };
  leg(-42, Math.PI, dark); leg(32, Math.PI * 1.5, dark);   // the far legs
  fringe(deep, -74, 52, -40, 26, 13, 7, false);              // dark hair behind the near legs
  c.strokeStyle = dark; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-74, -70); c.quadraticCurveTo(-80, -62, -78, -50); c.stroke();   // the tail
  c.beginPath(); shagPath(c, -78, -46, 3.5, 6, 5); c.fillStyle = deep; c.fill();
  // the body: a shaggy rump, a big round middle and a high shoulder hump
  const body = () => { c.beginPath(); shagPath(c, -58, -56, 17, 23, 10); shagPath(c, -20, -57, 52, 30, 22, -0.14, 0.08); shagPath(c, 6, -75, 28, 21, 14, 0, 0.1); };
  body(); c.fillStyle = fur; c.fill();
  if (!fl) {
    c.save(); body(); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(-18, -28, 62, 11, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.1)'; c.beginPath(); c.ellipse(-8, -90, 44, 9, -0.2, 0, Math.PI * 2); c.fill();
    const sway = dead ? 0 : Math.sin(G.t * 1.5 + z.phase);
    c.lineWidth = 1.4; c.strokeStyle = deep; c.beginPath();   // long strands of fur all over
    for (let i = 0; i < 30; i++) { const x = -74 + hash(i * 1.7 + 3) * 112, y = -98 + hash(i * 2.9 + 1) * 64; c.moveTo(x, y); c.quadraticCurveTo(x - 2, y + 6, x - 1 + sway, y + 12); }
    c.stroke();
    c.strokeStyle = lite; c.globalAlpha = ga * 0.5; c.beginPath();
    for (let i = 0; i < 16; i++) { const x = -70 + hash(i * 4.1 + 9) * 104, y = -96 + hash(i * 3.3 + 5) * 40; c.moveTo(x, y); c.quadraticCurveTo(x - 1.5, y + 5, x + sway, y + 9); }
    c.stroke(); c.globalAlpha = ga;
    c.restore();
    ribHole(c, -30, -56, 11, 8, -0.05, fl);
    rotPatch(c, -6, -78, 6, 4, 0.3, 'rgba(120,170,70,0.85)', fl);
    rotPatch(c, -58, -66, 4.5, 3.5, -0.4, 'rgba(120,170,70,0.85)', fl);
    for (const [x, y, rx, ry, a] of [[-42, -80, 9, 2.6, 0.22], [-12, -90, 11, 3, 0.12], [8, -96, 7, 2.6, -0.05]]) {   // snow on its back
      c.fillStyle = ice; c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); c.fill();
      circle(c, x - rx * 0.45, y + ry * 0.7, ry * 0.75); circle(c, x + rx * 0.35, y + ry * 0.8, ry * 0.5);
    }
  }
  leg(-50, 0, fur); leg(24, Math.PI * 0.5, fur);   // the near legs
  const tips = fringe(fur, -72, 46, -44, 24, 14, 2, true);   // the hair over the top of them
  if (!fl) {   // icicles and frost on the ends of the hair
    c.fillStyle = ice;
    tips.forEach(([x, y], i) => { if (i % 4 === 1) poly(c, [x - 1.8, y - 2, x + 1.8, y - 2, x + 0.3, y + 5 + (i % 2) * 2]); });
    for (let i = 0; i < 2; i++) {   // a twinkle of frost now and then
      const a = Math.max(0, Math.sin(G.t * 3 + i * 2.6 + z.phase));
      if (a < 0.3) continue;
      const x = -44 + i * 50, y = -80 - i * 13;
      c.globalAlpha = ga * a; c.strokeStyle = '#ffffff'; c.lineWidth = 1; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 3, y); c.moveTo(x, y - 3); c.lineTo(x, y + 3); c.stroke(); c.globalAlpha = ga;
    }
  }
  // The head (the tusks and trunk swing up with it on a smash).
  const ha = dead ? 0.15 : Math.sin(w * 2 + 0.5) * 0.025 - atk * 0.38;
  c.save(); c.translate(26, -74); c.rotate(ha); c.translate(-26, 74);
  const tusk = (dx, dy, col, s) => {   // a long ivory tusk: forward and down out of the face, then curving up
    const A = [48 + dx, -62 + dy], B = [68 + dx, -30 + dy], C = [94 + dx, -38 + dy], D = [86 + dx, -66 + dy], N = 12, pts = [];
    for (let i = 0; i <= N; i++) { const u = i / N, v = 1 - u; pts.push([0, 1].map(j => v * v * v * A[j] + 3 * v * v * u * B[j] + 3 * v * u * u * C[j] + u * u * u * D[j])); }
    taperPath(c, pts, 9.5 * s, 2 * s, 1.5); c.fillStyle = col; c.fill();
    c.strokeStyle = ivoryLine; c.lineWidth = 1.4; c.stroke();
    if (!fl) {   // a shine along it, and a crack
      c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.4 * s; c.beginPath();
      for (let i = 2; i <= 8; i++) { const [x, y] = pts[i]; if (i === 2) c.moveTo(x - 1, y - 2.2 * s); else c.lineTo(x - 1, y - 2.2 * s); }
      c.stroke();
      const [qx, qy] = pts[7]; c.strokeStyle = 'rgba(90,70,50,0.7)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(qx - 2, qy - 3); c.lineTo(qx + 1, qy); c.lineTo(qx - 1, qy + 3); c.stroke();
    }
  };
  tusk(-7, -4, ivoryDark, 0.9);   // the far tusk
  c.beginPath(); shagPath(c, 40, -83, 21, 24, 12); c.fillStyle = fur; c.fill();   // the high domed head
  c.beginPath(); shagPath(c, 35, -103, 11, 7, 8, 0, 0.22); c.fill();             // a tuft of hair on top
  if (!fl) {
    c.save(); c.beginPath(); shagPath(c, 40, -83, 21, 24, 12); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(40, -60, 24, 10, 0, 0, Math.PI * 2); c.fill();   // shade under the face
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.ellipse(44, -98, 12, 5, 0.3, 0, Math.PI * 2); c.fill();   // and light on the forehead
    c.strokeStyle = deep; c.lineWidth = 1.3; c.beginPath();
    for (const [x, y] of [[30, -96], [36, -92], [42, -96], [28, -86], [46, -90]]) { c.moveTo(x, y); c.quadraticCurveTo(x - 1.5, y + 5, x - 0.5, y + 10); }
    c.stroke();
    c.restore();
    c.fillStyle = ice; c.beginPath(); c.ellipse(36, -107, 8, 2.6, -0.1, 0, Math.PI * 2); c.fill(); circle(c, 32, -105.5, 2); circle(c, 40.5, -105.8, 1.6);   // snow on its head
  }
  c.fillStyle = dark; c.beginPath(); c.ellipse(27, -82, 6, 8.5, 0.2, 0, Math.PI * 2); c.fill();   // a small ear...
  c.fillStyle = F('#8a5a5a'); c.beginPath(); c.ellipse(27.5, -82, 3.4, 5.5, 0.2, 0, Math.PI * 2); c.fill();
  c.beginPath(); shagPath(c, 25, -77, 7, 6, 6); c.fillStyle = fur; c.fill();   // ...half hidden in its hair
  rotPatch(c, 37, -72, 4, 3, 0.4, 'rgba(120,170,70,0.85)', fl);
  poly(c, [43, -92, 56, -89, 56, -85.5, 44, -88], deep);   // a heavy brow, and a glowing eye under it
  zEye(c, 51, -84.5, 2.6, z.eye, dead);
  c.fillStyle = F('#2a0f12'); c.beginPath(); c.ellipse(52, -61, 4, 1.6 + atk * 2.4, 0.2, 0, Math.PI * 2); c.fill();   // mouth
  // the trunk: a chain of short pieces that sways, curls forward at the tip, and curls up high on a smash
  const N = 13, seg = 4.4, pts = [[56, -73]];
  let tx = 56, ty = -73, a = 1.25 - atk * 2 + (dead ? 0.25 : Math.sin(G.t * 1.5 + z.phase) * 0.12);
  for (let i = 1; i <= N; i++) {
    const u = i / N;
    a += (dead ? 0.03 : Math.sin(G.t * 1.5 + z.phase - u * 2.2) * 0.05) - (u > 0.6 ? 0.22 : 0.015);
    tx += Math.cos(a) * seg; ty += Math.sin(a) * seg; pts.push([tx, ty]);
  }
  taperPath(c, pts, 14, 5); c.fillStyle = fur; c.fill(); c.strokeStyle = deep; c.lineWidth = 1.6; c.stroke();
  circle(c, pts[N][0], pts[N][1], 2.5, fur);   // a round end
  if (!fl) {
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.beginPath();   // wrinkles across it
    for (let i = 2; i < N; i += 1.5) {
      const j = Math.floor(i), [x0, y0] = pts[j], [x1, y1] = pts[j + 1], an = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, r = (14 - (j / N) * 9) * 0.38;
      c.moveTo(x0 - Math.cos(an) * r, y0 - Math.sin(an) * r); c.lineTo(x0 + Math.cos(an) * r, y0 + Math.sin(an) * r);
    }
    c.stroke();
    const [ex, ey] = pts[N]; circle(c, ex, ey, 1.4, '#2a1410');
  }
  tusk(0, 0, ivory, 1);   // the near tusk
  c.beginPath(); shagPath(c, 49, -64, 5.5, 4.5, 6); c.fillStyle = fur; c.fill();   // fur round the root of the tusk
  c.restore();
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// Bigfoot (Forest Fort): about 60 wide and 120 tall. A huge upright hairy ape-man zombie: shaggy fur (k.fur), long arms
// that hang to its knees, ENORMOUS feet, a pointy head with a heavy brow, a leathery zombie face with glowing eyes and
// fangs, green rot patches with stitches (k.two) and a hole with the ribs showing. pose 1 = winding up a THROW: the near
// arm raised far back with a big grey rock above its shoulder (bossThrowAI in js/bosses.js lets go of it). atk = a swipe.
function drawBigfoot(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, F = col => (fl ? '#ffffff' : col), throwing = z.pose === 1 && !dead;
  const fur = k.fur, dark = k.dark, rot = k.two, deep = F(shade(z.skin, -0.5)), lite = F(shade(z.skin, 0.3));
  const face = F(shade(z.skin, -0.22)), faceDark = F(shade(z.skin, -0.6)), claw = F('#e8dcc0');
  const t = dead ? 0 : z.walkT * 0.9, walk = Math.sin(t), lean = dead ? 0.05 : 0.12 + (throwing ? -0.12 : 0) + atk * 0.08;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const shag = (x, y, rx, ry, n, a, col, jag) => { c.beginPath(); shagPath(c, x, y, rx, ry, n, a, jag); c.fillStyle = col; c.fill(); };
  const leg = (hx, ph, col) => {   // a thick hairy leg, and a HUGE flat foot that tips up as it lifts
    const s = dead ? 0 : Math.sin(t + ph), lift = dead ? 0 : Math.max(0, Math.cos(t + ph)), a = s * 0.36;
    const ax = hx - Math.sin(a) * 42, ay = -48 + Math.cos(a) * 42 - lift * 6;
    if (col === fur && !fl) { c.strokeStyle = deep; c.lineWidth = 20; c.beginPath(); c.moveTo(hx, -46); c.lineTo(ax, ay - 2); c.stroke(); }   // a dark edge on the near leg
    c.strokeStyle = col; c.lineWidth = 17; c.beginPath(); c.moveTo(hx, -50); c.lineTo(ax, ay - 2); c.stroke();
    c.save(); c.translate(ax, ay); c.rotate(-lift * 0.18);
    fillRR(c, -12, -7, 41, 12, 6, col);
    fillRR(c, -11, 2.5, 38, 3, 1.5, faceDark);   // the leathery sole
    for (const [tx, ty, tr] of [[28, 0.5, 3.9], [24.5, -3.8, 3.2], [20.5, -6, 2.6]]) circle(c, tx, ty, tr, face);   // big toes
    if (!fl) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-9, -7, 22, 1.6); }
    c.restore();
  };
  const arm = (a, col, rock) => {   // a long shaggy arm from the shoulder, with a big leathery hand and claws
    c.save(); c.translate(6, -88); c.rotate(a);
    c.strokeStyle = deep; c.lineWidth = 3.2;   // a dark edge first, so the arm stands out from the furry body
    c.beginPath(); shagPath(c, 16, 0, 22, 11.5, 9, 0, 0.14); c.stroke(); rr(c, 30, -9, 28, 18, 9); c.stroke();
    shag(16, 0, 22, 11.5, 9, 0, col, 0.14);
    fillRR(c, 30, -9, 28, 18, 9, col);
    if (!fl) { c.strokeStyle = deep; c.lineWidth = 1.2; c.beginPath(); for (const [x, y] of [[8, -3], [18, 2], [28, -4], [40, 1]]) { c.moveTo(x, y); c.lineTo(x + 7, y + 1.5); } c.stroke(); }
    fillRR(c, 54, -8, 15, 16, 6.5, face);
    c.strokeStyle = claw; c.lineWidth = 1.6; c.beginPath();
    for (const fy of [-4.5, 0, 4.5]) { c.moveTo(68, fy); c.lineTo(73 + (rock ? -1.5 : 0), fy + 1.2); }
    c.stroke();
    if (rock) { c.save(); c.translate(63, -2); c.rotate(-a - lean); drawBoulder(c, 12.5, fl, 0.4); c.restore(); }
    c.restore();
  };
  const tilt = () => { c.translate(0, -48); c.rotate(lean + (dead ? 0 : Math.sin(t * 2) * 0.02)); c.translate(0, 48); };
  leg(-6, Math.PI, dark);
  c.save(); tilt();
  arm(throwing ? 0.35 : 1.5 + walk * 0.28 + atk * 0.2, dark, false);   // the far arm (it reaches forward to aim a throw)
  shag(4, -90, 17, 10, 8, 0, fur);   // the shoulders
  shag(2, -70, 23, 29, 14, 0.08, fur);   // the body
  if (!fl) {
    c.save(); c.beginPath(); shagPath(c, 2, -70, 23, 29, 14, 0.08); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(-14, -70, 10, 34, 0.08, 0, Math.PI * 2); c.fill();
    c.restore();
    c.strokeStyle = deep; c.lineWidth = 1.3; c.beginPath();   // strands of fur
    for (let i = 0; i < 14; i++) { const x = -14 + hash(i * 2.3 + 1) * 30, y = -94 + hash(i * 1.9 + 4) * 46; c.moveTo(x, y); c.quadraticCurveTo(x - 1.5, y + 5, x - 0.5, y + 9); }
    c.stroke();
    rotPatch(c, 11, -74, 5.5, 7.5, 0.25, rot, fl);
    ribHole(c, -7, -62, 6, 8.5, 0.1, fl);
    rotPatch(c, -2, -50, 4, 3, -0.3, rot, fl);
  }
  c.restore();
  leg(5, 0, fur);
  c.save(); tilt();
  if (throwing) arm(-2.3 + Math.sin(G.t * 7) * 0.04, fur, true);   // the rock goes up behind its head
  // the head: a pointy top, a heavy brow, a leathery face with glowing eyes, and fangs
  c.save(); c.translate(15, -96); c.rotate(dead ? 0.3 : Math.sin(G.t * 2 + z.phase) * 0.05 - (throwing ? 0.12 : 0) + atk * 0.12); c.scale(1.15, 1.15);
  poly(c, [-12, -10, -5, -27, 5, -14], fur);   // the pointy crest
  shag(-1, -6, 14, 14, 10, 0, fur, 0.15);
  c.fillStyle = face; c.beginPath(); c.ellipse(6.5, 0, 9.5, 10.5, 0.05, 0, Math.PI * 2); c.fill();
  circle(c, -6, -1, 3, face);   // ear
  rotPatch(c, 2.5, 5, 3, 2.3, 0.3, rot, fl);
  c.fillStyle = faceDark; c.beginPath(); c.ellipse(8, -3.6, 8, 3, 0, 0, Math.PI * 2); c.fill();   // deep-set eyes...
  zEye(c, 5, -3.4, 1.8, z.eye, dead); zEye(c, 11.5, -3.7, 1.5, z.eye, dead);
  c.beginPath(); shagPath(c, 6.5, -8.5, 11, 3.6, 7, -0.05, 0.25); c.fillStyle = fur; c.fill();   // ...under a heavy hairy brow
  c.fillStyle = faceDark; c.beginPath(); c.ellipse(14.5, 1.5, 3.4, 2.4, 0, 0, Math.PI * 2); c.fill();   // a wide flat nose
  const open = 2.5 + atk * 4 + (throwing ? 2.5 : 0);
  fillRR(c, 3, 5, 12, open, 1.5, '#2a0f12');   // the mouth, with fangs
  poly(c, [4, 5, 6.2, 5, 5.1, 8.5], F('#f4ecd8')); poly(c, [11.5, 5, 13.7, 5, 12.6, 8.5], F('#f4ecd8'));
  if (open > 4) { poly(c, [6, 5 + open, 7.8, 5 + open, 6.9, 2.5 + open], F('#f4ecd8')); poly(c, [10, 5 + open, 11.8, 5 + open, 10.9, 2.5 + open], F('#f4ecd8')); }
  c.restore();
  if (!throwing) arm(1.32 - walk * 0.28 - atk * 1.85, fur, false);   // the near arm: a big swipe
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Zombie Gorilla (City Stronghold): about 64 wide and 96 tall. A zombie silverback out of the zoo: knuckle-walking on
// its fists, massive shoulders and arms, a silver saddle on its back (k.two), dark fur (k.fur), a leathery face with a
// heavy brow, glowing eyes and bared fangs, a rotten arm, and a broken zoo collar with a tag and a snapped chain.
// In the air (!z.onGround) it is LEAPING over a wall: arms up and spread, legs tucked. atk = it rears up with both fists
// raised high, then SMASHES them down.
// THE SILVERBACK KING (v0.33, the Roadside Zoo's boss: z.type 'silverback') is drawn by this too, with more (only for him):
// silver over his back and broad shoulders, old battle scars, a bigger, meaner face and a little golden crown (sbk* helpers
// at the end of this file). While he roars (z.screamT > 0: screamAI in js/specials.js) he stands up and BEATS HIS CHEST, both
// fists pounding in turn, mouth wide open, shock rings rolling out in front of him; winding up a throw (z.throwT > 0:
// bossThrowAI in js/bosses.js) he holds the rock up over his head in both hands.
function drawGorilla(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, F = col => (fl ? '#ffffff' : col), air = !z.onGround && !dead;
  const fur = k.fur, dark = k.dark, silver = k.two, deep = F(shade(z.skin, -0.55)), face = F(shade(z.skin, -0.48)), lite = F(shade(z.skin, 0.55));
  const king = z.type === 'silverback', beat = king && z.screamT > 0 && !dead && !air, heave = king && !beat && z.throwT > 0 && !dead && !air;
  const collarC = F('#d8502a'), metal = F('#c8ccd4'), tagC = F('#f0c030');
  const t = dead ? 0 : z.walkT * 1.15;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const bob = dead || air ? 0 : -Math.abs(Math.sin(t)) * 1.5;
  c.save(); c.translate(0, bob);
  // The upper body turns about the hips: it rears up for a smash, and stretches out in a leap.
  const HX = -14, HY = -40, tilt = air ? -0.3 : beat ? -0.46 : heave ? -0.42 : -atk * 0.5, cs = Math.cos(tilt), sn = Math.sin(tilt);
  const R = (x, y) => [HX + (x - HX) * cs - (y - HY) * sn, HY + (x - HX) * sn + (y - HY) * cs];
  // where the fists and feet go: [x, y] on the ground (they step), or up in the air
  const step = (x, ph, lift, a) => [x + (dead ? 0 : Math.sin(t + ph) * a), -lift * (dead ? 0 : Math.max(0, Math.cos(t + ph)))];
  let fistN = step(29, 0, 7, 12), fistF = step(24, Math.PI, 7, 12), footN = step(-6, Math.PI, 5, 9), footF = step(-15, 0, 5, 9);
  fistN[1] -= 7; fistF[1] -= 7; footN[1] -= 3; footF[1] -= 3;
  if (air) { fistN = [44, -114]; fistF = [-4, -122]; footN = [4, -22]; footF = [-6, -20]; }
  else if (atk > 0) { fistN = [lerp(fistN[0], 22, atk), lerp(fistN[1], -128, atk)]; fistF = [lerp(fistF[0], 12, atk), lerp(fistF[1], -126, atk)]; }
  let armL = 35;
  if (beat) {   // the King beats his chest: feet planted, fists pounding his chest in turn (the arms come at us: shorter)
    const b = Math.sin(G.t * 22 + z.phase), hn = Math.max(0, b), hf = Math.max(0, -b);
    fistN = [lerp(19, 10, hn), lerp(-50, -57, hn)]; fistF = [lerp(17, 9, hf), lerp(-55, -63, hf)];
    footN = [4, -3]; footF = [-13, -3]; armL = 21;
  } else if (heave) { fistN = [21, -129]; fistF = [2, -132]; footN = [6, -3]; footF = [-12, -3]; }   // the rock held up over his head in both hands
  const limb = (s, e, h, w1, w2, col, outline) => {   // a chunky two-part limb (an outline first, so it stands out from the body)
    for (const pass of outline ? [0, 1] : [1]) {
      c.strokeStyle = pass ? col : deep;
      c.lineWidth = w1 + (pass ? 0 : 2.4); c.beginPath(); c.moveTo(s[0], s[1]); c.lineTo(e[0], e[1]); c.stroke();
      c.lineWidth = w2 + (pass ? 0 : 2.4); c.beginPath(); c.moveTo(e[0], e[1]); c.lineTo(h[0], h[1]); c.stroke();
    }
  };
  const fist = (x, y, near) => {   // a big leathery fist, knuckles down (or up in the air)
    fillRR(c, x - 7.5, y - 6.5, 15, 13, 5.5, near ? face : deep);
    if (!fl) { c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 0.9; c.beginPath(); for (const dx of [-2.5, 1, 4.5]) { c.moveTo(x + dx, y - 5); c.lineTo(x + dx, y + 1); } c.stroke(); }
  };
  const foot = (x, y, col) => { fillRR(c, x - 6, y - 3.5, 16, 7, 3.5, col); circle(c, x + 9.5, y + 0.5, 3, col); };
  const arm = (sh, tgt, col, near) => {
    const [ex, ey, hx, hy] = limbIK(sh[0], sh[1], tgt[0], tgt[1], armL, armL, 1);
    limb(sh, [ex, ey], [hx, hy], 17, 16, col, near);
    if (near) rotPatch(c, (ex + hx) / 2, (ey + hy) / 2, 4, 5.5, Math.atan2(hy - ey, hx - ex), 'rgba(120,170,70,0.9)', fl);
    fist(hx, hy, near);
  };
  const legL = (hip, tgt, col, near) => {
    const [kx, ky, fx, fy] = limbIK(hip[0], hip[1], tgt[0], tgt[1], 21, 19, -1);
    limb(hip, [kx, ky], [fx, fy], 15, 11, col, near);
    foot(fx, fy, near ? face : deep);
  };
  legL([-18, -40], footF, dark, false);
  arm(R(2, -73), fistF, dark, false);
  // The body: a rump, a big sloping back and HUGE shoulders, with the silver saddle along the back.
  const ell = (x, y, rx, ry, r = 0) => { c.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); c.ellipse(x, y, rx, ry, r, 0, Math.PI * 2); };
  c.save(); c.translate(HX, HY); c.rotate(tilt); c.translate(-HX, -HY);
  const body = () => { c.beginPath(); ell(-18, -46, 14, 13); ell(-6, -60, 26, 17, -0.95); ell(6, -72, 21, 16, -0.2); ell(-4, -82, 12, 8, -0.4); };
  body(); c.fillStyle = fur; c.fill();
  if (!fl) {
    c.save(); body(); c.clip();
    c.fillStyle = silver; c.beginPath(); c.ellipse(-25, -60, 21, 9, -0.95, 0, Math.PI * 2); c.fill();   // the silver saddle
    c.beginPath(); c.ellipse(-28, -46, 8, 10, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = shade(z.shirt, 0.3); c.lineWidth = 1.1; c.beginPath();   // and silver hairs
    for (let i = 0; i < 7; i++) { const x = -32 + i * 3.2, y = -46 - i * 4.4; c.moveTo(x, y); c.lineTo(x + 3, y + 3); }
    c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(4, -48, 18, 10, 0.3, 0, Math.PI * 2); c.fill();   // shade under the chest
    c.strokeStyle = 'rgba(230,236,255,0.22)'; c.lineWidth = 2.4;   // a light rim over the shoulders, so it shows at night
    c.beginPath(); c.ellipse(6, -72, 20, 15, -0.2, Math.PI * 1.1, Math.PI * 1.75); c.stroke();
    if (king) sbkBack(c, silver);
    c.restore();
    ribHole(c, -6, -58, 6, 4.5, -0.6, fl);
    c.fillStyle = face; c.beginPath(); c.ellipse(16, -58, 6, 9, 0.2, 0, Math.PI * 2); c.fill();   // the bare chest
  }
  c.restore();
  if (heave) { c.save(); c.translate(11.5, -137); drawBoulder(c, 8, fl, 0.5); c.restore(); c.lineJoin = 'round'; }   // (x his size = about the thrown rock's size)
  legL([-10, -38], footN, fur, true);
  arm(R(10, -70), fistN, fur, true);
  // The head, with the zoo collar round its neck.
  c.save(); c.translate(...R(22, -73)); if (beat) c.translate(-3, -5);   // (beating his chest, he throws his head back and ROARS)
  c.rotate(tilt * 0.6 + (dead ? 0.3 : Math.sin(G.t * 2.2 + z.phase) * 0.04) + (air ? -0.15 : 0) + atk * 0.2 + (beat ? -0.3 + Math.sin(G.t * 9) * 0.04 : 0));
  if (king) c.scale(1.16, 1.16);
  // the zoo collar: a red strap round its neck with studs, a swinging tag at the throat, and a snapped chain at the back
  if (!fl) { c.strokeStyle = metal; c.lineWidth = 1; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(-7 + (i % 2) * 0.8, 11 + i * 3.6, 1.3, 2.1, (i % 2) * 0.6, i === 2 ? 0.8 : 0, Math.PI * 2 - (i === 2 ? 0.2 : 0)); c.stroke(); } }
  c.strokeStyle = collarC; c.lineWidth = 5; c.beginPath(); c.moveTo(-9, -1); c.quadraticCurveTo(-5, 11, 11, 11.5); c.stroke();
  if (!fl) { c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-10.5, 0); c.quadraticCurveTo(-7, 13, 11, 13.6); c.stroke(); }
  c.fillStyle = metal; for (const [x, y] of [[-7.2, 4], [-4.5, 9], [0.5, 11.2], [5.5, 11.6]]) circle(c, x, y, 1.1);
  const tg = dead ? 0 : Math.sin(G.t * 4 + z.phase) * 0.3;
  c.save(); c.translate(10, 13); c.rotate(tg);
  if (!fl) { c.strokeStyle = metal; c.lineWidth = 1; c.beginPath(); c.arc(0, 1.6, 1.6, 0, Math.PI * 2); c.stroke(); }
  circle(c, 0, 6.2, 3.6, tagC); circle(c, 0, 4, 0.7, deep); if (!fl) circle(c, -1.1, 5.8, 1, 'rgba(255,255,255,0.5)');
  c.restore();
  c.beginPath(); shagPath(c, 3, -4, 13, 12, 9); shagPath(c, 0, -12, 8, 10, 6, -0.35, 0.1); c.fillStyle = fur; c.fill();   // the head, with a tall crest
  c.fillStyle = face; c.beginPath(); c.ellipse(10.5, 1.5, 10, 9.5, 0.1, 0, Math.PI * 2); c.fill();   // the face
  circle(c, -4, 1, 2.8, face);   // ear
  fillRR(c, 3, -7.5, 17, 5.5, 2.75, deep);   // the heavy brow
  if (!fl) { c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 1; c.beginPath(); c.moveTo(4, -7.4); c.lineTo(19, -7.4); c.stroke(); }
  if (king) sbkFace(c, deep, fl);   // the King's angry brow and a scar across his eye
  zEye(c, 10, -1.6, 1.9, z.eye, dead); zEye(c, 15.8, -1.9, 1.5, z.eye, dead);
  c.fillStyle = deep; c.beginPath(); c.ellipse(18, 3, 3.6, 2.6, 0, 0, Math.PI * 2); c.fill();   // a broad nose
  if (!fl) { circle(c, 17, 3.4, 0.9, '#0a0808'); circle(c, 19.6, 3.4, 0.9, '#0a0808'); }
  const open = 3 + atk * 3 + (air ? 2 : 0) + (beat ? 7 + Math.abs(Math.sin(G.t * 9)) * 1.5 : heave ? 2 : 0);
  if (king && open > 5) { c.fillStyle = face; c.beginPath(); c.ellipse(13.4, 7.6 + open, 7.6, 3, 0, 0, Math.PI * 2); c.fill(); }   // his jaw drops: ROAR
  fillRR(c, 7, 6.2, 13, open, 1.8, '#2a0f12');   // bared teeth and fangs
  c.fillStyle = F('#f4ecd8'); c.fillRect(9, 6.2, 9, 1.4); if (open > 4) c.fillRect(9, 4.8 + open, 9, 1.4);
  if (king) { poly(c, [7.8, 6.2, 10.4, 6.2, 9.1, 11.2]); poly(c, [16.2, 6.2, 18.8, 6.2, 17.5, 11.2]); if (open > 6) { poly(c, [9.6, 6.2 + open, 11.6, 6.2 + open, 10.6, 2.6 + open]); poly(c, [14.6, 6.2 + open, 16.6, 6.2 + open, 15.6, 2.6 + open]); } }
  else { poly(c, [8, 6.2, 10, 6.2, 9, 9.5]); poly(c, [16.5, 6.2, 18.5, 6.2, 17.5, 9.5]); }
  if (king) sbkCrown(c, fl, dead);
  c.restore();
  if (beat && !fl) sbkRings(c, 22, -58);
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// ---- The zombie vehicles (Part 2, Military Base; stats in ZTYPES in js/zombies.js, how they move in js/bosses.js) -------
//   Zombie Helicopter    flies in over the field and drops zombie paratroopers; shot down, it goes down in smoke and flames
//   Zombie Troop Truck   drives up fast, RAMS your wall with a steel ram welded on the front, then unloads zombies out the back
// Shared bits. Puffs of smoke or steam from (x, y): n puffs drifting (dx, dy) as they grow from r0 to r1 and fade
// (rgb = 'r,g,b', a = how thick at the start). speed = how many times a second each puff starts again.
function vehPuffs(c, x, y, n, speed, dx, dy, r0, r1, rgb, a, seed = 0) {
  for (let i = 0; i < n; i++) {
    const u = (((G.t * speed + i / n + seed) % 1) + 1) % 1, wob = Math.sin(u * 5 + i * 2.1 + seed * 3) * r0;
    c.fillStyle = `rgba(${rgb},${(1 - u) * a})`;
    circle(c, x + u * dx + wob * u, y + u * dy, r0 + u * (r1 - r0));
  }
}
// A flickering fire standing on (x, y): n tongues of flame across w, about h tall, drawn bright.
function vehFlames(c, x, y, w, h, n, seed = 0) {
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const u = n > 1 ? i / (n - 1) - 0.5 : 0, f = 0.6 + 0.4 * Math.sin(G.t * (13 + i * 2.7) + i * 2.3 + seed);
    const fx = x + u * w, hw = (w / n) * 0.7 + 1.5, fh = h * f * (1 - Math.abs(u) * 0.7), sway = Math.sin(G.t * 8 + i * 1.7 + seed) * hw * 0.6;
    for (const [s, col] of [[1, 'rgba(255,110,30,0.75)'], [0.55, 'rgba(255,214,110,0.9)']]) {
      c.fillStyle = col; c.beginPath(); c.moveTo(fx - hw * s, y);
      c.quadraticCurveTo(fx - hw * s, y - fh * s * 0.55, fx + sway * s, y - fh * s);
      c.quadraticCurveTo(fx + hw * s, y - fh * s * 0.55, fx + hw * s, y); c.closePath(); c.fill();
    }
  }
  c.restore();
}
// Sparks flying out of (x, y) (spread over w), drawn bright: n little streaks that fly up and fall.
function vehSparks(c, x, y, w, n, seed = 0) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,224,130,0.95)'; c.lineWidth = 1.3; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < n; i++) {
    const t = G.t * 2.4 + i / n + seed, u = t % 1, m = Math.floor(t) * 7.3 + i * 3.1;
    const vx = (hash(m) - 0.5) * 90, vy = -40 - hash(m + 1) * 50, px = x + (hash(m + 2) - 0.5) * w + vx * u, py = y + vy * u + 70 * u * u;
    c.moveTo(px, py); c.lineTo(px - vx * 0.07, py - (vy + 140 * u) * 0.07);
  }
  c.stroke(); c.restore();
}
// Bullet holes punched in the metal (a dark hole with a bright torn rim); pts = [[x, y, r], ...]. And a rust patch with drips.
function vehHoles(c, pts, fl) {
  if (fl) return;
  for (const [x, y, r] of pts) { circle(c, x, y, r + 0.9, 'rgba(225,215,185,0.4)'); circle(c, x, y, r, '#0c0d0a'); }
}
function vehRust(c, x, y, rx, ry, col, fl) {
  if (fl) return;
  c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0.15, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < 2; i++) c.fillRect(x + (hash(x * 1.3 + i * 4.7) - 0.5) * rx * 1.2 - 0.45, y, 0.9, ry + 1 + hash(y * 0.7 + i * 2.3) * ry * 1.5);
}
// A riveted patch plate.
function vehPatch(c, x, y, w, h, col, fl) {
  fillRR(c, x, y, w, h, 1, col);
  if (fl) return;
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.8; rr(c, x, y, w, h, 1); c.stroke();
  c.fillStyle = 'rgba(20,22,16,0.7)'; for (const [px, py] of [[x + 1.6, y + 1.6], [x + w - 1.6, y + 1.6], [x + 1.6, y + h - 1.6], [x + w - 1.6, y + h - 1.6]]) circle(c, px, py, 0.8);
}
// A zombie's head facing right, centred on (x, y), r = half its size: glowing eyes and a dark mouth with teeth (open 0..1).
// hat: 0 = none, 1 = a round army helmet, 2 = a soft cap with a peak, 3 = a pilot's helmet with the visor pushed up.
function vehHead(c, x, y, r, skin, eye, hat, fl, open = 0) {
  const F = col => (fl ? '#ffffff' : col);
  fillRR(c, x - r, y - r, r * 2, r * 2.1, r * 0.8, skin);
  if (!fl) { c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(x - r * 0.55, y + r * 0.1, r * 0.42, r * 0.85, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = F('#2a0f12'); c.fillRect(x - r * 0.05, y + r * 0.42, r * 0.9, r * (0.28 + open * 0.42));
  if (!fl) { c.fillStyle = '#e8e0c8'; c.fillRect(x + r * 0.1, y + r * 0.42, r * 0.2, r * 0.2); c.fillRect(x + r * 0.5, y + r * 0.42, r * 0.2, r * 0.2); }
  zEye(c, x + r * 0.55, y - r * 0.08, r * 0.24, eye, false); zEye(c, x + r * 0.02, y - r * 0.14, r * 0.2, eye, false);
  if (hat === 1) {
    c.fillStyle = F('#4e5a34'); c.beginPath(); c.ellipse(x, y - r * 0.5, r * 1.2, r * 0.95, 0, Math.PI, 0); c.fill();
    fillRR(c, x - r * 1.3, y - r * 0.62, r * 2.6, r * 0.32, r * 0.15, F('#3e482a'));
    if (!fl) { c.fillStyle = 'rgba(255,255,255,0.16)'; c.beginPath(); c.ellipse(x + r * 0.3, y - r * 1.05, r * 0.5, r * 0.2, -0.2, 0, Math.PI * 2); c.fill(); }
  } else if (hat === 2) {
    c.fillStyle = F('#55603e'); c.beginPath(); c.ellipse(x - r * 0.1, y - r * 0.72, r * 1.05, r * 0.62, 0, Math.PI, 0); c.fill();
    fillRR(c, x - r * 1.12, y - r * 0.84, r * 2.1, r * 0.32, r * 0.1, F('#46502e'));
    poly(c, [x + r * 0.8, y - r * 0.82, x + r * 1.65, y - r * 0.66, x + r * 1.55, y - r * 0.52, x + r * 0.8, y - r * 0.54], F('#2e3620'));
  } else if (hat === 3) {
    c.fillStyle = F('#5a6440'); c.beginPath(); c.ellipse(x - r * 0.1, y - r * 0.45, r * 1.2, r * 1.0, 0, Math.PI, 0); c.fill();
    fillRR(c, x - r * 1.28, y - r * 0.6, r * 0.95, r * 1.4, r * 0.35, F('#4a5434'));   // over the ear
    fillRR(c, x - r * 0.5, y - r * 1.45, r * 1.55, r * 0.5, r * 0.25, F('#1c262c'));   // the visor, pushed up
    if (!fl) { c.fillStyle = 'rgba(160,220,255,0.5)'; c.fillRect(x - r * 0.2, y - r * 1.36, r * 0.8, r * 0.13); }
    c.strokeStyle = F('#1a1a16'); c.lineWidth = Math.max(0.8, r * 0.16); c.beginPath();   // the microphone
    c.moveTo(x - r * 0.5, y + r * 0.4); c.quadraticCurveTo(x, y + r * 1.0, x + r * 0.7, y + r * 0.75); c.stroke();
    circle(c, x + r * 0.75, y + r * 0.72, r * 0.2, F('#1a1a16'));
  }
}

// The Zombie Helicopter: about 190 wide and 80 tall from the bottom of its skids (y 0) to the top of the rotor mast (y -80);
// the tail fin reaches x -105, the nose x 75 and the spinning rotor x 88. An old transport helicopter in rusty, battered army
// green (k.fur, k.dark), patched and shot full of holes, no markings: the cockpit at the front with a zombie pilot (skin k.two)
// behind the glass, an open side door with more troopers' eyes glowing in the dark, a long tail boom with a fin and a spinning
// tail rotor, skids, and a big main rotor (a see-through blurred disc with the blades flicking round). It bobs, and tips its
// nose down as it speeds up (z.vx). pose 1 = dropping: a zombie paratrooper with a parachute pack sits in the door, legs
// dangling, about to jump; pose 2 = shot down: black smoke and fire pour out of the engine, sparks fly and the rotor wobbles
// (drawAnimal turns it as it falls). Dead: a burnt black wreck on crushed skids, with a bent rotor, flames and smoke.
function drawZombieHeli(c, z, k, atk) {
  const fl = k.fl, dead = z.dead, F = col => (fl ? '#ffffff' : col), ph = z.phase || 0;
  const crash = z.pose === 2 && !dead, drop = z.pose === 1 && !dead;
  const paint = dead ? F('#34322b') : k.fur, dark = dead ? F('#24221d') : k.dark, skin = k.two;
  const lite = F(dead ? '#3a3830' : shade(z.skin || '#4e5a34', 0.22)), khaki = F(dead ? '#2c2a25' : '#77714e');
  const steel = F(dead ? '#262624' : '#45483f'), inside = F(dead ? '#0c0c0a' : '#15160f');
  const rust = dead ? 'rgba(30,22,16,0.6)' : 'rgba(150,88,40,0.55)', sink = dead ? 7 : 0;   // the wreck sits low on crushed skids
  const beacon = (x, y, off) => {   // a red light that blinks
    const on = !fl && !dead && (((G.t * 1.3 + ph + off) % 1) + 1) % 1 < 0.18;
    circle(c, x, y, 1.9, F(dead ? '#1a1a18' : on ? '#ff6a50' : '#8a2018'));
    if (on) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, x, y, 11, '255,70,40', 0.85); c.restore(); }
  };
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (!dead) {   // it bobs as it hovers, tips its nose down as it flies, and shakes when it's going down
    const tilt = crash ? Math.sin(G.t * 13 + ph) * 0.05 : Math.min(0.08, Math.abs(z.vx || 0) / 1600) + atk * 0.06;
    c.translate(crash ? Math.sin(G.t * 47 + ph) * 1.3 : 0, Math.sin(G.t * 2.6 + ph) * 1.6 + (crash ? Math.cos(G.t * 41 + ph) * 1.3 : 0));
    c.translate(0, -40); c.rotate(tilt); c.translate(0, 40);
  }
  // The skids: a long tube each side, turned up at the front, on two curved legs.
  const skids = (dx, dy, col, w) => {
    c.strokeStyle = col; c.lineWidth = w; c.beginPath();
    c.moveTo(-42 + dx, dy - w / 2); c.lineTo(44 + dx, dy - w / 2); c.quadraticCurveTo(56 + dx, dy - w / 2, 59 + dx, dy - 9); c.stroke();
    c.lineWidth = w * 0.75; c.beginPath();
    for (const sx of [-26, 26]) { c.moveTo(sx + dx, dy - w / 2); c.quadraticCurveTo(sx + 1 + dx, dy - 11, sx - 3 + dx, dy - 18); }
    c.stroke();
  };
  if (!dead) skids(7, -3, F('#24261f'), 4);   // the far skid
  // The tail: a long boom, a swept fin with the tail rotor on it, a little wing and a fin underneath.
  c.save(); c.translate(0, sink);
  if (dead) { c.translate(-48, -44); c.rotate(-0.12); c.translate(48, 44); }   // the wreck's tail droops
  poly(c, [-48, -53, -94, -57, -97, -51, -48, -35], paint);
  if (!fl) {
    poly(c, [-48, -42, -97, -52, -97, -51, -48, -35], 'rgba(0,0,0,0.25)');
    poly(c, [-48, -53, -94, -57, -94, -55.4, -48, -51], 'rgba(255,255,255,0.12)');
  }
  poly(c, [-84, -56, -97, -79, -105, -79, -101, -51], paint);
  if (!fl) poly(c, [-97, -79, -105, -79, -104.4, -76.5, -96, -76.5], 'rgba(255,255,255,0.14)');
  poly(c, [-90, -51, -98, -42, -101, -42, -99, -51], dark);
  fillRR(c, -80, -56, 17, 4, 2, dark);
  if (!fl) {
    c.fillStyle = dead ? '#151410' : 'rgba(30,36,22,0.7)'; for (let x = -52; x > -92; x -= 7) circle(c, x, -51 + (x + 48) * 0.087, 0.85);   // rivets
    vehRust(c, -72, -51, 6, 2, rust, fl); vehPatch(c, -92, -71, 6, 9, khaki, fl);
    vehHoles(c, [[-60, -47, 1.4], [-64, -45, 1.2], [-87, -62, 1.2]], fl);
  }
  const tx = -98, ty = -64;
  if (!dead) {   // the tail rotor: a see-through blurred disc with its blades whizzing round
    c.fillStyle = fl ? 'rgba(255,255,255,0.4)' : 'rgba(34,36,30,0.2)'; c.beginPath(); c.arc(tx, ty, 13, 0, Math.PI * 2); c.fill();
    c.strokeStyle = fl ? 'rgba(255,255,255,0.6)' : 'rgba(230,230,215,0.35)'; c.lineWidth = 1; c.stroke();
    const a = G.t * (crash ? 17 : 29) + ph * 3;
    c.lineWidth = 2.4;
    for (const [lag, al] of [[0.55, 0.22], [0.27, 0.45], [0, 1]]) {
      const ca = Math.cos(a - lag) * 12.5, sa = Math.sin(a - lag) * 12.5;
      c.strokeStyle = fl ? `rgba(255,255,255,${al})` : `rgba(26,27,23,${al})`; c.beginPath(); c.moveTo(tx - ca, ty - sa); c.lineTo(tx + ca, ty + sa); c.stroke();
    }
    circle(c, tx, ty, 2.6, steel);
  } else {   // bent and stopped
    c.strokeStyle = F('#1a1a18'); c.lineWidth = 2.4; c.beginPath(); c.moveTo(tx - 3, ty + 10); c.lineTo(tx, ty); c.lineTo(tx + 4, ty - 8); c.lineTo(tx + 9, ty - 9); c.stroke();
    circle(c, tx, ty, 2.4, F('#1a1a18'));
  }
  beacon(-101, -80, 0);
  c.restore();
  // The body: a rounded cabin with the cockpit in the nose.
  c.save(); c.translate(0, sink);
  const hull = () => {
    c.beginPath(); c.moveTo(-54, -50); c.lineTo(-40, -59); c.lineTo(34, -59);
    c.quadraticCurveTo(58, -59, 67, -46); c.quadraticCurveTo(75, -32, 65, -22);
    c.quadraticCurveTo(57, -16, 40, -16); c.lineTo(-28, -16); c.quadraticCurveTo(-46, -16, -54, -32); c.closePath();
  };
  hull(); c.fillStyle = paint; c.fill();
  if (!fl) {
    c.save(); hull(); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(8, -12, 86, 10, 0, 0, Math.PI * 2); c.fill();   // darker underneath
    c.fillStyle = 'rgba(255,255,255,0.13)'; c.fillRect(-56, -59, 124, 2.6);   // a light rim along the top (so it shows at night)
    c.strokeStyle = 'rgba(0,0,0,0.32)'; c.lineWidth = 1; c.beginPath();   // panel seams
    c.moveTo(-47, -59); c.lineTo(-47, -16); c.moveTo(22, -59); c.lineTo(22, -16); c.moveTo(-56, -25); c.lineTo(70, -25); c.stroke();
    c.fillStyle = dead ? '#151410' : 'rgba(30,36,22,0.75)';   // rivets
    for (let x = -44; x < 62; x += 6.5) circle(c, x, -56.5, 0.9);
    for (let y = -54; y < -18; y += 6) { circle(c, -49.5, y, 0.9); circle(c, 19.5, y, 0.9); }
    if (dead) { c.fillStyle = 'rgba(0,0,0,0.45)'; for (const [x, y, rx, ry] of [[-22, -50, 18, 8], [32, -40, 14, 10], [-40, -28, 10, 9], [8, -22, 12, 5]]) { c.beginPath(); c.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2); c.fill(); } }   // soot
    c.restore();
    vehPatch(c, -53, -47, 9, 11, lite, fl); vehPatch(c, 24, -28, 12, 8, khaki, fl);
    vehRust(c, -2, -57, 8, 1.8, rust, fl); vehRust(c, 44, -21, 7, 1.8, rust, fl);
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(31, -49, 4.5, 3, 0.4, 0, Math.PI * 2); c.fill();   // a dent
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.ellipse(32.5, -47.5, 3, 1.4, 0.4, 0, Math.PI * 2); c.fill();
    vehHoles(c, [[26, -53, 1.3], [29.5, -54.5, 1.1], [57, -20, 1.3], [-51, -27, 1.2]], fl);
  }
  // The open side door: the dark cabin (red seat webbing, a cable along the roof), and the door slid back on its rails.
  rr(c, -17, -55, 33, 37, 3); c.fillStyle = inside; c.fill();
  if (!fl) {
    c.save(); rr(c, -17, -55, 33, 37, 3); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(-17, -55, 33, 7);
    c.fillStyle = dead ? '#1a1916' : '#33382a'; c.fillRect(-17, -36, 33, 2.5);   // the bench
    c.strokeStyle = dead ? 'rgba(40,30,24,0.8)' : 'rgba(150,56,44,0.65)'; c.lineWidth = 1.2; c.beginPath();
    for (let x = -14; x < 15; x += 4) { c.moveTo(x, -47); c.lineTo(x + 1.5, -36.5); }
    c.stroke();
    c.strokeStyle = dead ? '#2a2824' : '#8a8a76'; c.lineWidth = 1; c.beginPath(); c.moveTo(-17, -50.5); c.lineTo(16, -50.5); c.stroke();
    if (dead) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 0, -24, 20, '255,110,40', 0.45); c.restore(); }   // fire inside
    else if (!drop) {   // more zombie troopers waiting in the dark: helmets and glowing eyes
      for (const [x, y] of [[-9, -42], [5, -44]]) {
        circle(c, x, y + 1, 5.2, '#232a1c'); c.fillStyle = '#2e3624'; c.beginPath(); c.ellipse(x, y - 2, 6, 4.6, 0, Math.PI, 0); c.fill();
        zEye(c, x - 2, y + 0.8, 1.2, z.eye, false); zEye(c, x + 2, y + 0.8, 1.2, z.eye, false);
      }
    }
    c.restore();
  }
  c.strokeStyle = dark; c.lineWidth = 2; rr(c, -17, -55, 33, 37, 3); c.stroke();
  fillRR(c, -18, -20, 35, 3, 1.2, steel);   // the sill
  fillRR(c, -46, -58.5, 64, 1.8, 0.9, F('#1e201a')); fillRR(c, -46, -19.2, 30, 1.8, 0.9, F('#1e201a'));   // the rails
  fillRR(c, -44, -55, 28, 35, 3, paint);
  c.strokeStyle = dark; c.lineWidth = 1.4; rr(c, -44, -55, 28, 35, 3); c.stroke();
  fillRR(c, -40, -52, 19, 11, 2, F(dead ? '#0c0c0a' : '#28343a'));   // its window
  if (!fl && !dead) poly(c, [-36, -52, -32, -52, -37, -41, -40, -41], 'rgba(255,255,255,0.18)');
  fillRR(c, -21, -38, 2.4, 6, 1, steel);   // the handle
  if (!fl) { vehPatch(c, -41, -35, 10, 9, khaki, fl); vehRust(c, -25, -24, 5, 1.6, rust, fl); vehHoles(c, [[-28, -32, 1.5], [-24, -29, 1.3], [-29, -26, 1.4]], fl); }
  // The cockpit: the zombie pilot behind the glass (glare streaks and a bullet crack), a chin window under it.
  const glass = () => { c.beginPath(); c.moveTo(27, -56); c.lineTo(36, -56); c.quadraticCurveTo(56, -56, 63, -46); c.quadraticCurveTo(69, -37, 67, -30); c.lineTo(27, -30); c.closePath(); };
  c.save(); glass(); c.clip();
  c.fillStyle = inside; c.fillRect(26, -57, 46, 29);
  if (!dead) {
    const sy = Math.sin(G.t * 3 + ph) * 0.7;
    fillRR(c, 28, -53, 6, 24, 2, F('#2a2c24'));   // the seat
    fillRR(c, 33, -38, 16, 10, 4, F('#4e5a34'));  // the pilot's shoulders
    vehHead(c, 42.5, -44.5, 6.2, skin, z.eye, 3, fl, crash ? 0.9 : 0.15);
    c.strokeStyle = F('#1a1a16'); c.lineWidth = 1.6; c.beginPath(); c.moveTo(55, -29); c.lineTo(53, -35 + sy); c.stroke();   // the stick
    c.strokeStyle = F('#4e5a34'); c.lineWidth = 3.4; c.beginPath(); c.moveTo(42, -34); c.lineTo(51, -34 + sy); c.stroke();   // an arm on it
    circle(c, 52.5, -34.5 + sy, 2.1, skin);
    if (!fl) for (const [x, y, col] of [[61, -33, '#ff5a3a'], [63.5, -35.5, '#7CFC4A'], [59, -35.5, '#ffd23f']]) circle(c, x, y, 0.8, col);   // dashboard lights
  } else fillRR(c, 28, -53, 6, 24, 2, F('#1a1a18'));   // a burnt seat
  c.fillStyle = fl ? '#ffffff' : dead ? 'rgba(20,20,18,0.5)' : 'rgba(150,200,210,0.3)'; c.fillRect(26, -57, 46, 29);
  if (!fl && !dead) { poly(c, [39, -56, 45, -56, 35, -30, 30, -30], 'rgba(255,255,255,0.2)'); poly(c, [50, -55.5, 53, -55, 45, -30, 42.5, -30], 'rgba(255,255,255,0.13)'); }
  if (!fl && dead) { poly(c, [27, -56, 37, -56, 30, -49], 'rgba(150,160,160,0.45)'); poly(c, [63, -46, 67, -30, 60, -37], 'rgba(150,160,160,0.4)'); }   // shards
  c.restore();
  c.strokeStyle = dark; c.lineWidth = 2.2; glass(); c.stroke();
  c.beginPath(); c.moveTo(45, -56); c.lineTo(48, -30); c.stroke();   // the door post
  if (!fl && !dead) {   // a bullet crack in the windscreen
    c.strokeStyle = 'rgba(235,245,245,0.75)'; c.lineWidth = 0.7; c.beginPath();
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, l = 3 + hash(i * 2.7) * 4; c.moveTo(58, -46); c.lineTo(58 + Math.cos(a) * l, -46 + Math.sin(a) * l); }
    c.stroke(); circle(c, 58, -46, 0.9, 'rgba(20,20,20,0.8)');
  }
  c.beginPath(); c.ellipse(57, -22.5, 6, 3.2, -0.15, 0, Math.PI * 2); c.fillStyle = fl ? '#ffffff' : dead ? '#0c0c0a' : '#3a5058'; c.fill();
  c.strokeStyle = dark; c.lineWidth = 1.4; c.stroke();
  // The engine on the roof: a humped cowling with vents, an air intake at the front and an exhaust pipe out the back.
  const cowl = () => { c.beginPath(); c.moveTo(-37, -58); c.quadraticCurveTo(-35, -71, -22, -71); c.lineTo(18, -71); c.quadraticCurveTo(30, -71, 33, -58); c.closePath(); };
  cowl(); c.fillStyle = paint; c.fill();
  if (!fl) {
    c.save(); cowl(); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-40, -62, 76, 5);
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(-36, -71, 66, 2.4);
    c.restore();
    for (let x = -24; x < 0; x += 5) fillRR(c, x, -68, 3, 6, 1.2, 'rgba(0,0,0,0.5)');   // vents
    vehRust(c, 10, -66, 5, 1.8, rust, fl); vehHoles(c, [[4, -66, 1.3], [7, -63.5, 1.1]], fl);
  }
  c.fillStyle = inside; c.beginPath(); c.ellipse(29.5, -63.5, 2.2, 4, 0.3, 0, Math.PI * 2); c.fill();
  if (!dead && !crash) vehPuffs(c, -49, -65, 3, 1.1, -24, -8, 2, 7, '110,110,104', 0.28, ph);   // a little exhaust
  fillRR(c, -46, -68, 13, 6, 2.6, steel);
  c.fillStyle = F('#0a0a08'); c.beginPath(); c.ellipse(-46, -65, 1.6, 2.8, 0, 0, Math.PI * 2); c.fill();
  fillRR(c, -9, -77, 6, 8, 1.5, steel);   // the rotor mast
  beacon(14, -72.5, 0.5);
  c.restore();
  // The near skid, in front of the body (crushed flat under the wreck, a leg snapped).
  if (dead) {
    c.strokeStyle = F('#1c1c1a'); c.lineWidth = 4; c.beginPath(); c.moveTo(-46, -2); c.lineTo(40, -2); c.quadraticCurveTo(50, -2, 54, -6); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(-28, -2); c.lineTo(-21, -10); c.moveTo(24, -2); c.lineTo(34, -6); c.stroke();
  } else skids(0, 0, steel, 4.4);
  if (drop) {   // a zombie paratrooper sits in the door with his parachute pack on, leaning out, legs dangling, about to jump
    const sw = Math.sin(G.t * 4 + ph), jacket = F('#7a8050'), boot = F('#1e1e1a'), lean = 0.5, cl = Math.cos(lean), sl = Math.sin(lean);
    const sh = [cl + 17 * sl, sl - 17 * cl - 3], hd = [cl + 23 * sl + 1, sl - 23 * cl - 3];   // his shoulder and head (the body leans)
    c.save(); c.translate(1, -20); c.scale(1.15, 1.15);
    const leg = (s, col) => {   // a thigh out over the sill, the shin hanging down outside
      fillRR(c, -2, -5, 12, 5.5, 2.6, col);
      c.save(); c.translate(9, -2.5); c.rotate(0.1 + s * 0.28);
      fillRR(c, -2.6, -1, 5.2, 14, 2.5, col); fillRR(c, -2.6, 11, 7.5, 4, 1.6, boot);
      c.restore();
    };
    const arm = (hx, hy, col) => {
      const [ex, ey, ax, ay] = limbIK(sh[0], sh[1], hx, hy, 9, 9.5, 1);
      c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(sh[0], sh[1]); c.lineTo(ex, ey); c.stroke();
      c.strokeStyle = skin; c.lineWidth = 3.2; c.beginPath(); c.moveTo(ex, ey); c.lineTo(ax, ay); c.stroke();
      circle(c, ax, ay, 2.4, skin);
    };
    arm(19 + sw * 1.5, -4, F('#5e643e'));   // the far arm hangs down outside
    leg(-sw, F('#3e4230'));
    c.strokeStyle = F('#d8d0b0'); c.lineWidth = 0.9; c.beginPath(); c.moveTo(-5, -19); c.lineTo(-8, -26.5); c.stroke();   // his static line
    c.save(); c.translate(0, -3); c.rotate(lean);
    fillRR(c, -12, -18, 8.5, 16, 2.5, F('#9a9064'));   // the parachute pack on his back
    if (!fl) { c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 0.9; rr(c, -12, -18, 8.5, 16, 2.5); c.stroke(); c.fillStyle = '#4a4834'; c.fillRect(-12, -11, 8.5, 1.6); c.fillStyle = '#d8c070'; c.fillRect(-8.5, -17, 2, 1.6); }
    fillRR(c, -5, -19, 11, 19, 4, jacket);
    if (!fl) {
      c.save(); rr(c, -5, -19, 11, 19, 4); c.clip();
      for (const [bx, by, rx, ry, col] of [[-2, -15, 3, 2, '#4a5430'], [3, -9, 3.4, 2.2, '#9a9468'], [-1, -5, 2.6, 1.8, '#3a4226'], [4, -16, 2, 1.6, '#3a4226']]) { c.fillStyle = col; c.beginPath(); c.ellipse(bx, by, rx, ry, 0.5, 0, Math.PI * 2); c.fill(); }
      c.restore();
      c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 0.9; rr(c, -5, -19, 11, 19, 4); c.stroke();
      c.strokeStyle = '#2e3422'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-4, -18); c.lineTo(5, -4); c.stroke();   // a harness strap
      fillRR(c, 3.5, -13, 2.6, 4, 0.8, '#c8402a');   // the ripcord handle
    }
    fillRR(c, -5, -1.5, 11, 3, 1.2, F('#2a2e20'));
    c.restore();
    c.save(); c.translate(hd[0], hd[1]); c.rotate(0.25); vehHead(c, 0, 0, 5.8, skin, z.eye, 1, fl, 0.55 + 0.35 * Math.sin(G.t * 6 + ph)); c.restore();
    leg(sw, F('#5a5e3e'));
    arm(12.2, -30.4, jacket);   // the near arm holds on to the top of the door frame
    c.restore();
  }
  // The main rotor: a see-through blurred disc, seen almost edge on, with the two blades flicking round (it wobbles when
  // it's going down); the wreck's is bent: one blade drooping down at the end, the other snapped short and bent up.
  c.save(); c.translate(0, sink);
  const hx = -6, hy = -78, R = 94;
  if (!dead) {
    c.save(); c.translate(hx, hy);
    if (crash) c.rotate(Math.sin(G.t * 9 + ph) * 0.13);
    const th = crash ? 3.5 + Math.sin(G.t * 7 + ph) * 2.5 : 4.5;   // how thick the disc looks
    c.fillStyle = fl ? 'rgba(255,255,255,0.35)' : 'rgba(34,36,30,0.18)'; c.beginPath(); c.ellipse(0, 0, R, th, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = fl ? 'rgba(255,255,255,0.55)' : 'rgba(230,230,215,0.32)'; c.lineWidth = 1; c.stroke();
    c.strokeStyle = fl ? 'rgba(255,255,255,0.3)' : 'rgba(30,32,26,0.22)'; c.beginPath(); c.ellipse(0, 0, R * 0.62, th * 0.62, 0, 0, Math.PI * 2); c.stroke();
    const spin = G.t * (crash ? 15 : 23) + ph * 5;
    c.lineWidth = 3;
    for (let b = 0; b < 2; b++) for (const [lag, al] of [[0.5, 0.2], [0.25, 0.42], [0, 1]]) {
      const a = spin + b * Math.PI - lag;
      c.strokeStyle = fl ? `rgba(255,255,255,${al})` : `rgba(24,25,21,${al})`;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * R, Math.sin(a) * th); c.stroke();
    }
    c.restore();
  } else {
    c.strokeStyle = F('#1c1b18'); c.lineWidth = 3.4; c.beginPath();
    c.moveTo(hx, hy); c.lineTo(-56, -75); c.quadraticCurveTo(-66, -73, -70, -62);
    c.moveTo(hx, hy); c.lineTo(16, -81); c.lineTo(23, -91);
    c.stroke();
    poly(c, [20.5, -89, 26.5, -93, 24, -88, 26.5, -86.5, 22, -86], F('#1c1b18'));   // the torn end
  }
  fillRR(c, hx - 9, hy - 2, 18, 4.5, 2, steel); circle(c, hx, hy, 2, dark);   // the hub (its top is y -80)
  if (crash) {   // going down: black smoke pouring out behind, fire in the engine, sparks
    vehPuffs(c, -40, -68, 8, 1.5, -64, -30, 5, 19, '18,16,14', 0.8, ph);
    vehPuffs(c, -10, -72, 5, 1.1, -46, -40, 4, 15, '34,30,28', 0.6, ph + 0.4);
    vehFlames(c, -14, -70, 30, 17, 4, ph); vehFlames(c, -48, -63, 8, 10, 2, ph + 1);
    vehSparks(c, -14, -71, 34, 7, ph);
  } else if (dead) {   // the wreck: a column of black smoke and small flames
    vehPuffs(c, -14, -72, 6, 0.55, -16, -82, 5, 20, '22,20,18', 0.6, ph);
    vehFlames(c, -14, -70, 24, 11, 3, ph); vehFlames(c, 0, -18, 16, 8, 2, ph + 2);
  }
  c.restore();
  c.restore();
}

// The Zombie Troop Truck: about 214 wide (the back of the cargo bed is at x -100, the ram's spikes reach x 114; the dropped
// tailgate sticks out to x -116 while it unloads) and 100 tall (the exhaust stack). An old army cargo truck in rusty, muddy,
// dented army green (k.fur, k.dark), no markings: the cab at the front with a zombie driver (his arm out of the window; a
// fist when it rams), a big steel ram welded on the front, a canvas cover (k.two) over the cargo bed with zombie heads and
// hands poking out through holes and over the top, three big chunky wheels (two at the back) that turn with z.walkT, and an
// exhaust stack that puffs black smoke as it drives (z.vx). atk = it lunges forward and the nose dips. pose 1 = unloading:
// the back of the canvas is rolled up, the tailgate is down and zombies are climbing out; pose 2 = it just rammed: the front
// shakes, steam bursts out of the radiator and sparks fly off the ram. Dead: a burnt, smoking wreck (the canvas burnt off its
// hoops, the tyres burnt flat; it doesn't tip over).
function drawZombieTruck(c, z, k, atk) {
  const fl = k.fl, dead = z.dead, F = col => (fl ? '#ffffff' : col), ph = z.phase || 0;
  const unload = z.pose === 1 && !dead, rammed = z.pose === 2 && !dead, moving = !dead && Math.abs(z.vx || 0) > 3;
  const paint = dead ? F('#34322b') : k.fur, dark = dead ? F('#24221d') : k.dark, cloth = k.two, clothD = F(shade(z.shirt || '#8a7a58', -0.3));
  const steel = F(dead ? '#2a2a27' : '#5a5d54'), steelD = F(dead ? '#1c1c1a' : '#34362f'), inside = F(dead ? '#0c0c0a' : '#16170f');
  const tyre = F(dead ? '#121210' : '#23241f'), rust = dead ? 'rgba(30,22,16,0.6)' : 'rgba(150,88,40,0.55)', mud = dead ? 'rgba(20,18,14,0.6)' : 'rgba(98,74,44,0.85)';
  const skins = ['#8fb573', '#7fa865', '#9cbf7a', '#86ad6e'], sk = i => F(skins[i]), jacket = F('#5a6a3a'), top = -96, hoops = [-66, -32];
  const bob = i => Math.sin(G.t * 3.2 + ph + i * 1.9);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.translate(atk * 7, 0);   // lunges forward when it rams
  const body = () => {   // the body's own frame: the engine rumbles, the nose dips on a ram, it all shakes just after one,
    if (dead) { c.translate(0, 4); return; }   // and the wreck sags on its burnt tyres
    c.translate(rammed ? Math.sin(G.t * 61 + ph) * 1.8 : 0, Math.sin(G.t * (moving ? 23 : 14) + ph) * (moving ? 0.6 : 0.3) + (rammed ? Math.cos(G.t * 47 + ph) * 1.1 : 0));
    c.translate(-50, -18); c.rotate(atk * 0.035 + (rammed ? Math.sin(G.t * 33 + ph) * 0.02 : 0)); c.translate(50, 18);
  };
  const arm = (x, y, a, len, skin, i) => {   // a zombie arm sticking out at (x, y), pointing at angle a, clawing at the air
    c.save(); c.translate(x, y); c.rotate(a);
    fillRR(c, -3, -2.8, len * 0.55, 5.6, 2.5, jacket);
    fillRR(c, len * 0.4, -2.2, len * 0.6, 4.4, 2, skin);
    circle(c, len + 1, 0, 3, skin);
    const cl = Math.sin(G.t * 8 + i * 2.3 + ph) * 0.35;
    c.strokeStyle = skin; c.lineWidth = 1.5; c.beginPath();
    for (let f = -1; f <= 1; f++) { c.moveTo(len + 2, f * 1.7); c.lineTo(len + 6, f * 2.6 + cl * 3); }
    c.moveTo(len, -2.2); c.lineTo(len + 2.5, -4.8);
    c.stroke(); c.restore();
  };
  const hole = (x, y, rx, ry, s) => {   // a ragged hole torn in the canvas
    c.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r = i % 2 ? 1 : 0.7 + hash(i * 3.7 + s) * 0.25, px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r;
      if (i) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.closePath(); c.fillStyle = inside; c.fill();
    if (!fl) { c.strokeStyle = clothD; c.lineWidth = 1; c.stroke(); }
  };
  // ---- The body (behind the wheels) ----
  c.save(); body();
  fillRR(c, -97, -41, 192, 7, 2, steelD);   // the chassis
  c.save(); c.beginPath(); c.rect(-100, -60, 200, 42); c.clip();   // dark wheel wells
  if (!dead) for (const [x, r] of [[-70, 22], [-32, 22], [68, 23]]) circle(c, x, -19, r, F('#121310'));
  c.restore();
  fillRR(c, 14, -38, 24, 12, 5, dark);   // the fuel tank
  if (!fl) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(20, -38, 1.5, 12); c.fillRect(31, -38, 1.5, 12); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(16, -37, 20, 1.4); }
  // the cargo bed: plank sides with steel stakes, mud and rust, a tail light
  fillRR(c, -100, -57, 104, 18, 2, dark);
  if (!fl) {
    c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(-100, -51, 104, 1.2); c.fillRect(-100, -45, 104, 1.2);
    c.fillStyle = 'rgba(255,255,255,0.1)'; c.fillRect(-100, -57, 104, 1.5);
    for (const x of [-97, ...hoops, 1]) fillRR(c, x - 1.6, -57, 3.2, 18, 1, steelD);
    vehRust(c, -82, -49, 6, 1.8, rust, fl); vehRust(c, -18, -53, 5, 1.6, rust, fl);
    vehHoles(c, [[-50, -48, 1.3], [-46, -46, 1.1]], fl);
    for (let i = 0; i < 14; i++) circle(c, -98 + i * 7.5 + hash(i * 3.3) * 4, -40.5 - hash(i * 5.1) * 3, 1.5 + hash(i * 1.9) * 2.5, mud);
  }
  fillRR(c, -102, -45, 3, 5, 1, F(dead ? '#1a1612' : '#a82a1e'));
  if (dead) {   // the canvas burnt away: charred hoops and a ridge rail with black rags hanging off, burnt junk in the bed
    for (const [x, r] of [[-82, 7], [-62, 5], [-40, 8], [-14, 6]]) { c.fillStyle = F('#1a1917'); c.beginPath(); c.ellipse(x, -57, r * 1.3, r, 0, Math.PI, 0); c.fill(); }
    c.strokeStyle = F('#161614'); c.lineWidth = 2.6; c.beginPath();
    for (const x of [-98, ...hoops, 1]) { c.moveTo(x, -56); c.lineTo(x, top + 3); }
    c.moveTo(-98, top + 3); c.lineTo(1, top + 3); c.stroke();
    for (const [x, w, l] of [[-92, 9, 14], [-56, 12, 21], [-22, 8, 10], [-80, 6, 26], [-12, 7, 17]]) poly(c, [x, top + 3, x + w, top + 3, x + w * 0.75, top + 3 + l, x + w * 0.45, top + 3 + l * 0.6, x + w * 0.2, top + 3 + l * 0.85], F('#26241f'));
  } else {
    if (unload) {   // the back rolled up: the dark inside, packed with zombies, one leaning out to climb down
      fillRR(c, -100, top + 4, 36, 42, 2, inside);
      for (const [x, y, s, i] of [[-77, -80, 5, 1], [-70, -67, 5.8, 2], [-88, -77, 5.4, 0]]) {
        fillRR(c, x - 6, y + 5, 12, 12, 4, F(shade('#5a6a3a', -0.4)));
        vehHead(c, x, y + bob(i), s, F(shade(skins[i], -0.3)), z.eye, i === 1 ? 1 : 0, fl, 0.6);
      }
      fillRR(c, -100, top + 4, 3, 42, 1, steelD);   // the back hoop
      c.save(); c.translate(-92, -64); c.scale(-1, 1);   // leaning out of the back (facing backwards), reaching out
      fillRR(c, -4, -18, 11, 18, 4, F('#5d6b8a'));
      arm(6, -15, 0.25 + bob(3) * 0.15, 11, sk(3), 3); vehHead(c, 9, -23, 5.6, sk(3), z.eye, 0, fl, 0.8); arm(4, -13, 0.5 + bob(4) * 0.15, 12, sk(3), 4);
      c.restore();
    }
    // zombies inside stick their heads and hands up over the top (drawn first: the canvas hides their lower half)
    vehHead(c, -47, top - 1 + bob(0) * 1.5, 5.5, sk(1), z.eye, 1, fl, 0.5);
    arm(-22, top + 6, -1.75 + bob(1) * 0.3, 13, sk(2), 1);
    if (!unload) arm(-86, top + 6, -1.35 + bob(2) * 0.3, 12, sk(0), 2);
    const x0 = unload ? -66 : -100;
    const cover = () => {   // the canvas from x0 to the front of the bed, sagging a little between the hoops
      const xs = [x0 + 7, ...hoops.filter(h => h > x0 + 10), -4];
      c.beginPath(); c.moveTo(x0, -56); c.lineTo(x0, top + 7); c.quadraticCurveTo(x0, top, xs[0], top);
      for (let i = 1; i < xs.length; i++) c.quadraticCurveTo((xs[i - 1] + xs[i]) / 2, top + 4.5, xs[i], top);
      c.quadraticCurveTo(3, top, 3, top + 7); c.lineTo(3, -56); c.closePath();
    };
    cover(); c.fillStyle = cloth; c.fill();
    if (!fl) {
      c.save(); cover(); c.clip();
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x0, -64, 110, 8);
      c.fillStyle = 'rgba(255,255,255,0.16)'; c.fillRect(x0, top, 110, 2.5);
      for (const h of hoops) if (h > x0) { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(h - 2.5, top, 2, 40); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(h - 0.5, top, 1.6, 40); }
      c.strokeStyle = 'rgba(60,48,28,0.35)'; c.lineWidth = 1.2; c.beginPath();   // sagging folds
      for (const h of [x0, ...hoops.filter(v => v > x0)]) { c.moveTo(h + 5, top + 3); c.quadraticCurveTo(h + 12, top + 14, h + 8, top + 30); c.moveTo(h + 18, top + 4); c.quadraticCurveTo(h + 22, top + 12, h + 20, top + 22); }
      c.stroke();
      fillRR(c, -27, -70, 12, 9, 1, shade(z.shirt || '#8a7a58', 0.15));   // a patch, stitched on
      c.strokeStyle = 'rgba(50,40,24,0.7)'; c.lineWidth = 0.8; c.setLineDash([1.6, 1.6]); rr(c, -26, -69, 10, 7, 1); c.stroke(); c.setLineDash([]);
      c.restore();
      c.strokeStyle = '#3a3222'; c.lineWidth = 1.1; c.beginPath(); for (let x = x0 + 5; x < 0; x += 9) { c.moveTo(x, -60); c.lineTo(x + 0.6, -55); } c.stroke();   // tie-downs
    }
    cover(); c.strokeStyle = clothD; c.lineWidth = 1.3; c.stroke();
    if (unload) {   // the canvas rolled up along the top, tied with straps
      fillRR(c, -103, top - 1, 40, 8, 4, cloth);
      if (!fl) { c.strokeStyle = clothD; c.lineWidth = 1; rr(c, -103, top - 1, 40, 8, 4); c.stroke(); c.fillStyle = '#3a3222'; c.fillRect(-93, top - 1, 1.8, 8); c.fillRect(-76, top - 1, 1.8, 8); }
    }
    // a zombie's head poking out of a hole torn in the side, and an arm out of a slit
    hole(-48, -73, 9, 8.5, 1);
    vehHead(c, -47, -73 + bob(5) * 1.2, 6, sk(0), z.eye, 0, fl, 0.6 + bob(6) * 0.3);
    poly(c, [-57, -67, -52, -69.5, -54, -63], cloth); poly(c, [-38, -66, -43, -69, -41, -63], cloth);   // torn flaps
    c.fillStyle = inside; c.beginPath(); c.ellipse(-14, -79, 2.6, 6, 0.1, 0, Math.PI * 2); c.fill();
    arm(-14, -78, 0.15 + bob(7) * 0.3, 12, sk(2), 7);
  }
  // the exhaust stack behind the cab, with a rattling flap on top; it puffs black smoke as it drives
  if (!dead) vehPuffs(c, 6.5, -99, moving ? 6 : 3, moving ? 2.4 : 0.8, moving ? -44 : -8, moving ? -24 : -30, moving ? 3 : 2, moving ? 13 : 7, moving ? '44,44,40' : '120,120,112', moving ? 0.6 : 0.25, ph);
  fillRR(c, 4, -98, 5, 60, 2, steelD);
  fillRR(c, 2.8, -86, 7.4, 22, 2.5, steel);
  if (!fl) { c.fillStyle = 'rgba(0,0,0,0.5)'; for (let y = -83; y < -66; y += 4) circle(c, 6.5, y, 1); }
  c.save(); c.translate(4.5, -98); c.rotate(moving ? -0.5 - Math.abs(Math.sin(G.t * 19 + ph)) * 0.5 : -0.15); fillRR(c, 0, -2.6, 7.5, 2.6, 1, steelD); c.restore();
  // the cab: a slanted windscreen, a door with the window wound down, a step and a mirror; the hood sloping down to the grille
  const cab = () => { c.beginPath(); c.moveTo(9, -39); c.lineTo(9, -86); c.quadraticCurveTo(9, -90, 14, -90); c.lineTo(48, -90); c.quadraticCurveTo(52, -90, 53, -86); c.lineTo(58, -66); c.lineTo(58, -39); c.closePath(); };
  cab(); c.fillStyle = paint; c.fill();
  poly(c, [56, -67, 92, -64.5, 97, -61, 97, -39, 56, -39], paint);
  poly(c, [50, -88, 52.8, -86.5, 57.5, -67.5, 54.5, -67.5], F(dead ? '#0c0c0a' : '#3a5058'));   // the windscreen
  if (!fl) {
    c.fillStyle = 'rgba(0,0,0,0.26)'; c.fillRect(9, -47, 88, 8);   // darker low down
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(13, -90, 36, 2.2); poly(c, [57, -67, 92, -64.5, 94, -62.6, 57, -65], 'rgba(255,255,255,0.14)');
    if (!dead) poly(c, [51, -87, 52.4, -86.5, 54.5, -78, 53.2, -78], 'rgba(255,255,255,0.4)');
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.2; rr(c, 15, -87, 35, 46, 3); c.stroke();   // the door
    c.beginPath(); c.moveTo(57, -60); c.lineTo(96, -58); c.stroke();   // the hood seam
    for (let i = 0; i < 5; i++) fillRR(c, 66 + i * 5, -56, 2.4, 11, 1.2, 'rgba(0,0,0,0.45)');   // vents in the side of the hood
    c.fillStyle = dead ? '#151410' : 'rgba(30,36,22,0.75)'; for (let x = 60; x < 94; x += 6) circle(c, x, -62.5 + (x - 56) * 0.06, 0.85);
    if (dead) { c.fillStyle = 'rgba(0,0,0,0.45)'; for (const [x, y, rx, ry] of [[30, -80, 16, 8], [76, -52, 14, 8], [20, -50, 9, 6]]) { c.beginPath(); c.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2); c.fill(); } }
    vehPatch(c, 18, -61, 10, 9, F(shade(z.skin || '#4e5a34', 0.2)), fl);
    vehRust(c, 82, -63, 5, 1.6, rust, fl); vehRust(c, 36, -50, 6, 1.8, rust, fl); vehRust(c, 12, -66, 2.4, 3, rust, fl);
    c.fillStyle = 'rgba(0,0,0,0.24)'; c.beginPath(); c.ellipse(38, -57, 5, 3.4, -0.3, 0, Math.PI * 2); c.fill();   // a dent
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.ellipse(39.5, -55.5, 3.2, 1.5, -0.3, 0, Math.PI * 2); c.fill();
    vehHoles(c, [[26, -48, 1.4], [29.5, -45.5, 1.2], [86, -48, 1.3], [12, -78, 1.2]], fl);
    for (let i = 0; i < 12; i++) circle(c, 12 + i * 7.5 + hash(i * 2.9 + 1) * 4, -40.5 - hash(i * 4.3) * 4, 1.4 + hash(i * 1.7 + 2) * 2.4, mud);
  }
  fillRR(c, 42, -63, 6, 2, 1, steelD);   // the door handle
  fillRR(c, 12, -41, 42, 3.5, 1.5, steelD);   // the step
  c.strokeStyle = steelD; c.lineWidth = 1.6; c.beginPath(); c.moveTo(52, -74); c.lineTo(59, -79); c.stroke(); fillRR(c, 57.5, -89, 4, 11, 1.5, steelD);   // the mirror
  // the driver in the window: a cap, glowing eyes, hands on the wheel
  c.save(); rr(c, 19, -84, 27, 17, 2); c.clip();
  c.fillStyle = inside; c.fillRect(19, -84, 27, 17);
  if (!dead) {
    fillRR(c, 20, -82, 5, 16, 2, F('#2a2c24'));
    fillRR(c, 24, -72, 17, 10, 4, jacket);
    vehHead(c, 33, -76, 6, sk(0), z.eye, 2, fl, atk > 0.05 || rammed ? 1 : 0.3);
    c.strokeStyle = F('#1a1a16'); c.lineWidth = 2; c.beginPath(); c.ellipse(45, -71, 2, 6, 0.35, 0, Math.PI * 2); c.stroke();   // the steering wheel
  }
  c.restore();
  c.strokeStyle = dark; c.lineWidth = 1.6; rr(c, 19, -84, 27, 17, 2); c.stroke();
  if (!dead) {   // his arm out of the window: resting on the door, or shaking a fist when it rams
    const fist = atk > 0.05 || rammed;
    c.strokeStyle = jacket; c.lineWidth = 5; c.beginPath(); c.moveTo(39, -70); c.lineTo(47, -67); c.stroke();
    const hx = fist ? 53 : 48.5, hy = fist ? -80 - atk * 6 + (rammed ? Math.sin(G.t * 20) * 2 : 0) : -55 + Math.sin(G.t * 6 + ph) * 0.6;
    c.strokeStyle = sk(0); c.lineWidth = 3.8; c.beginPath(); c.moveTo(47, -67); c.lineTo(hx, hy); c.stroke();
    circle(c, hx, hy, 3.1, sk(0));
    if (!fist) { c.lineWidth = 1.4; c.beginPath(); for (let f = 0; f < 3; f++) { const fx = hx - 1.6 + f * 1.6; c.moveTo(fx, hy + 2); c.lineTo(fx + 0.4, hy + 5.5 + Math.sin(G.t * 9 + f * 1.3 + ph) * 0.8); } c.stroke(); }
  }
  // the grille, and the ram: a heavy steel plate welded on the front, braced back to the chassis, with three big spikes
  fillRR(c, 94.5, -63, 4, 24, 1.2, steelD);
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.16)'; for (let y = -60; y < -40; y += 4) c.fillRect(95, y, 3, 1.2); }
  c.strokeStyle = steelD; c.lineWidth = 4; c.beginPath(); c.moveTo(93, -36); c.lineTo(101, -26); c.moveTo(93, -55); c.lineTo(101, -62); c.stroke();
  poly(c, [99, -69, 104, -69, 107, -62, 107, -22, 103.5, -15, 99, -15], steel);
  for (const y of [-58, -41, -24]) { poly(c, [106, y - 4.5, 114, y, 106, y + 4.5], steelD); if (!fl) poly(c, [106, y - 4.5, 114, y, 106, y - 1], 'rgba(255,255,255,0.2)'); }
  if (!fl) {
    c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(104.3, -63, 1.4, 42);
    c.fillStyle = 'rgba(30,26,20,0.6)'; for (let y = -67; y < -16; y += 3.4) circle(c, 99.3, y, 1);   // the weld
    c.strokeStyle = 'rgba(230,230,220,0.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(100.5, -50); c.lineTo(106, -46); c.moveTo(100.5, -33); c.lineTo(105, -36); c.stroke();   // scratches
    circle(c, 102, -64, 1.3, '#2a2a26'); circle(c, 102, -19, 1.3, '#2a2a26');
    vehRust(c, 101.5, -30, 1.8, 2.5, rust, fl);
  }
  c.restore();
  // ---- The wheels: big, chunky and muddy, turning as it drives (burnt flat on the wreck) ----
  const roll = dead ? 0 : z.walkT * 0.9;
  for (const x of [-70, -32, 68]) {
    const r = dead ? 13 : 18, y = dead ? -13 : -19.2;
    if (dead) { c.fillStyle = F('#0e0e0c'); c.beginPath(); c.ellipse(x, -5, 18, 5.5, 0, 0, Math.PI * 2); c.fill(); }   // the melted tyre
    else {   // tread lugs round the edge
      c.fillStyle = F('#30312a');
      for (let i = 0; i < 14; i++) { const a = roll + (i / 14) * Math.PI * 2; c.save(); c.translate(x + Math.cos(a) * r, y + Math.sin(a) * r); c.rotate(a); c.fillRect(-2.2, -2.6, 3.4, 5.2); c.restore(); }
    }
    circle(c, x, y, r, tyre);
    if (!fl && !dead) {
      c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r - 3, Math.PI * 1.05, Math.PI * 1.55); c.stroke();
      for (let i = 0; i < 3; i++) { const a = roll + i * 2.2 + 0.5; c.fillStyle = mud; c.beginPath(); c.arc(x, y, r - 1, a, a + 0.7); c.arc(x, y, r - 6, a + 0.7, a, true); c.fill(); }   // mud on the tyre
    }
    circle(c, x, y, r * 0.55, dead ? F('#262624') : dark);
    if (!fl) { c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r * 0.55, 0, Math.PI * 2); c.stroke(); }
    c.fillStyle = steelD; for (let i = 0; i < 6; i++) { const a = roll + (i * Math.PI) / 3; circle(c, x + Math.cos(a) * r * 0.34, y + Math.sin(a) * r * 0.34, 1.3); }   // wheel nuts
    circle(c, x, y, r * 0.17, steel);
    if (dead && !fl) for (let i = 0; i < 3; i++) circle(c, x - 9 + i * 9, -3 - hash(x + i) * 3, 1 + 0.6 * Math.sin(G.t * 11 + i * 2 + x), 'rgba(255,120,40,0.85)');   // embers
  }
  // ---- In front of the wheels: mudguards, the front fender with its headlight, and what's going on ----
  c.save(); body();
  fillRR(c, -91, -42, 82, 4, 2, steelD);   // the mudguard over the back wheels
  fillRR(c, -94, -40, 3, 21, 1, F('#18181a'));   // and a mud flap behind them
  const fender = () => { c.beginPath(); c.moveTo(41, -31); c.bezierCurveTo(43, -52, 95, -52, 98, -33); c.lineTo(93, -32); c.bezierCurveTo(89, -45, 50, -45, 46, -30); c.closePath(); };
  fender(); c.fillStyle = paint; c.fill();
  if (!fl) {
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1; fender(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.15)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(50, -45); c.bezierCurveTo(60, -49.5, 80, -49.5, 90, -45); c.stroke();
    for (const [x, y, r] of [[45, -33, 2.2], [48, -36, 1.4], [92, -35, 2], [95, -33, 1.6], [-88, -39, 1.6], [-60, -39.5, 2], [-20, -39, 1.7]]) circle(c, x, y, r, mud);
  }
  fillRR(c, 84, -56, 9, 8, 3.5, steelD);   // the headlight (cracked, still on)
  c.fillStyle = F(dead ? '#1a1a18' : '#ffe9a0'); c.beginPath(); c.ellipse(93, -52, 1.7, 3.4, 0, 0, Math.PI * 2); c.fill();
  if (!dead && !fl) {
    c.strokeStyle = 'rgba(60,50,20,0.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(92.5, -55); c.lineTo(93.5, -52); c.lineTo(92.6, -49.5); c.stroke();
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 96, -52, 15, '255,225,140', 0.5); c.restore();
  }
  if (unload) {   // the tailgate let down on its chains, and a zombie crouched on it, about to hop down
    fillRR(c, -116, -41, 17, 4, 1, dark);
    if (!fl) { c.strokeStyle = 'rgba(30,30,26,0.9)'; c.lineWidth = 1; c.setLineDash([1.5, 1.2]); c.beginPath(); c.moveTo(-100, -56); c.lineTo(-115, -41); c.stroke(); c.setLineDash([]); }
    const hop = Math.max(0, Math.sin(G.t * 4 + ph)) * 2.5, pants = F('#3a3a4a'), boot = F('#1e1e1a');
    c.save(); c.translate(-110, -41); c.scale(-1, 1);   // facing backwards, away from the truck
    for (const [dx, col] of [[-2, F('#2a2a36')], [2, pants]]) {
      c.strokeStyle = col; c.lineWidth = 4.5; c.beginPath(); c.moveTo(dx - 3, -12 - hop); c.lineTo(dx + 4, -7 - hop * 0.5); c.lineTo(dx, -1); c.stroke();
      fillRR(c, dx - 2, -2.5, 7, 3.5, 1.4, boot);
    }
    c.save(); c.translate(-3, -12 - hop); c.rotate(0.8); fillRR(c, -5, -17, 10, 17, 4, F('#6b6b4a')); c.restore();
    vehHead(c, 12, -25 - hop, 5.5, sk(1), z.eye, 0, fl, 0.7);
    arm(7, -19 - hop, 0.7 + bob(8) * 0.2, 10, sk(1), 8);
    c.restore();
  }
  if (rammed) {   // steam bursting out of the radiator, and sparks off the ram
    vehPuffs(c, 95, -64, 8, 2.6, -18, -46, 3, 15, '238,238,242', 0.85, ph);
    vehPuffs(c, 98, -50, 4, 3, 12, -24, 2, 9, '238,238,242', 0.6, ph + 0.5);
    vehSparks(c, 112, -40, 8, 6, ph);
  } else if (dead) {   // the wreck: flames and black smoke
    vehPuffs(c, -50, -62, 6, 0.5, -14, -86, 6, 22, '22,20,18', 0.6, ph);
    vehPuffs(c, 32, -84, 5, 0.6, -10, -74, 5, 18, '26,24,22', 0.55, ph + 0.37);
    vehFlames(c, -56, -57, 34, 16, 4, ph); vehFlames(c, 32, -67, 18, 13, 3, ph + 1.3); vehFlames(c, 78, -64, 12, 9, 2, ph + 2.1);
  }
  c.restore();
  c.restore();
}

// ---- v0.16 MOUNTAIN PEAK (stats in ZTYPES, js/zombies.js) -------------------------------------------------------------
//   Zombie Goat         a shaggy zombie mountain goat: winds up and HEADBUTTS (like a sheep's charge) and leaps over walls
//   The Boulder Giant   the mountain's boss: a huge brute in torn furs pushing a HUGE boulder (his shield) up the mountain
//   (the Zombie Climber is a humanoid with gear: js/specials.js)
// How far to turn a picture so it stands on the mountain slope under it (in its own frame, drawn facing right).
const slopeTilt = z => (onSlopeGround(z) ? clamp(Math.atan(z.facing * slopeAt(z.x)), -0.5, 0.5) : 0);   // (capped: Appalachian Hollow's ravine sides are much steeper than the mountain)
// Colours made from a goat's coat colour, once per colour (there can be dozens of goats on screen).
const GOAT_COLS = {};
const goatCols = skin => GOAT_COLS[skin] || (GOAT_COLS[skin] = { deep: shade(skin, -0.6), mid: shade(skin, -0.16) });
// The legs, far ones first: [hip x, front?, walking phase, galloping phase]. A walk moves the diagonal pairs together, a
// gallop the front pair and then the back pair.
const GOAT_LEGS = [[-12, 0, 0, Math.PI + 0.5], [7, 1, Math.PI, 0.5], [-9.5, 0, Math.PI, Math.PI], [9.5, 1, 0, 0]];
// The goat's body outline: a shaggy rump, back and shoulder hump, the chest, and long hair hanging under the belly.
const GOAT_BODY = [-19, -27.5, -16, -30.5, -12.5, -31.6, -10, -30.6, -7, -32, -4, -30.8, -1, -31.8, 2, -31.2, 4.5, -33.4, 7, -34, 8.5, -36.2,
  10.5, -34.4, 13, -33.6, 15.5, -30.5, 17.2, -27, 17, -22.5, 15.8, -18.5, 16.4, -15.5, 13, -15.6, 11.5, -11, 9, -14, 6.5, -10, 3.5, -13.6,
  0.5, -9.8, -2.5, -13.6, -5.5, -10.2, -8.5, -14, -11.5, -11.2, -13.5, -15, -17, -15.6, -20.4, -19.5, -21.2, -24];
// A copy of a closed outline [x, y, ...] (going clockwise on screen) moved out by d all round: filling it dark under the
// shape gives it a dark edge, cheaper than stroking it.
function growPoly(P, d) {
  const n = P.length / 2, out = [];
  for (let i = 0; i < n; i++) {
    const x = P[i * 2], y = P[i * 2 + 1], j = (i + n - 1) % n, k = (i + 1) % n;
    let ax = x - P[j * 2], ay = y - P[j * 2 + 1], bx = P[k * 2] - x, by = P[k * 2 + 1] - y;
    const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
    ax /= la; ay /= la; bx /= lb; by /= lb;
    let nx = ay + by, ny = -ax - bx;
    const ln = Math.hypot(nx, ny) || 1; nx /= ln; ny /= ln;
    const m = d / Math.max(0.5, nx * ay - ny * ax);   // (a sharp corner sticks out a bit further, up to 2x)
    out.push(x + nx * m, y + ny * m);
  }
  return out;
}
const GOAT_EDGE = growPoly(GOAT_BODY, 1.2);
// One goat leg from its hip (L[0], -18): a shaggy top, a thin lower leg and a black hoof.
// mode: 0 walking, 1 winding up (the near front hoof paws the ground), 2 charging, 3 leaping (tucked up), 4 dead (stiff).
function goatLeg(c, z, L, near, t, mode, hair, leg, hoof) {
  const front = L[1];
  let a, b;
  if (mode === 4) { a = front ? -0.12 : 0.15; b = 0; }
  else if (mode === 3) { a = front ? -1.15 : -0.55; b = front ? 2.25 : 1.9; }
  else if (mode === 1) {
    if (front && near) { const s = G.t * 13 + z.phase; a = -0.2 + Math.sin(s) * 0.5; b = Math.max(0, Math.sin(s + 1.2)) * 1.4; }
    else { a = front ? -0.28 : 0.3; b = 0.05; }   // braced
  } else {
    const s = t + L[mode === 2 ? 3 : 2], g = mode === 2;
    a = Math.sin(s) * (g ? 0.85 : 0.45); b = Math.max(0, -Math.cos(s)) * (g ? 1.3 : 0.85);
  }
  c.save(); c.translate(L[0], -18); c.rotate(a);
  fillRR(c, -3.7, -4, 7.4, 13, 3.7, hair);   // long hair on the top of the leg
  c.translate(0, 8); c.rotate(b);
  c.fillStyle = leg; c.fillRect(-1.8, -0.5, 3.6, 8.5);
  c.fillStyle = hoof; c.fillRect(-2.4, 7.4, 5.4, 2.8);
  c.restore();
}
// A curved horn from the top of a goat's head, sweeping up and back (head frame), with a light edge.
function goatHorn(c, col, lite) {
  c.fillStyle = col; c.beginPath();
  c.moveTo(-2.2, -3.4);
  c.quadraticCurveTo(-1.5, -14.5, -11.5, -12.5);
  c.quadraticCurveTo(-4.5, -10.2, 2.6, -4.4);
  c.closePath(); c.fill();
  if (lite) { c.strokeStyle = lite; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-1.6, -5); c.quadraticCurveTo(-1.6, -12.6, -9, -12.4); c.stroke(); }
}
// The Zombie Goat (Mountain Peak): about 46 wide and 40 tall (the horns are the top). A shaggy zombie mountain goat: a thick
// white-grey coat (k.fur) with a dark edge so it shows on the snow, long hair on its legs and under its belly, a shoulder
// hump, black hooves, a long face with a beard, curved horns swept back, rotten bare patches (k.two) with the ribs showing,
// and glowing eyes. On the slope it stands along the ground. pose 1 = winding up a headbutt: crouched, head down, pawing
// the ground, puffing steam; pose 2 = CHARGING: head low with the horns forward, galloping; in the air (!onGround) =
// leaping a wall: legs tucked up, nose up going up and down coming down (z.vy). atk = a headbutt (the head dips and thrusts
// forward). Dead: legs stiff (drawAnimal tips it over).
function drawGoat(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, air = !z.onGround && !dead;
  const mode = dead ? 4 : air ? 3 : z.pose === 1 ? 1 : z.pose === 2 ? 2 : 0;
  const C = goatCols(z.skin), fur = k.fur, dark = k.dark, deep = fl ? '#ffffff' : C.deep, mid = fl ? '#ffffff' : C.mid;
  const hoof = fl ? '#ffffff' : '#1e1a18', ga = c.globalAlpha;
  const t = dead ? 0 : z.walkT * (mode === 2 ? 2 : 1.3);
  const bob = mode === 0 ? -Math.abs(Math.sin(t)) : mode === 2 ? -Math.abs(Math.sin(t)) * 2.4 : mode === 1 ? 1.5 : 0;
  const tilt = mode === 3 ? clamp((z.vy || 0) / 1300, -0.3, 0.3) - 0.08 : mode === 2 ? 0.06 : mode === 1 ? 0.1 : 0;
  c.save();
  if (mode < 3) c.rotate(slopeTilt(z));
  c.translate(-2 + (mode === 1 ? Math.sin(G.t * 40 + z.phase) * 0.6 : 0), -20 + bob); c.rotate(tilt); c.translate(2, 20);
  goatLeg(c, z, GOAT_LEGS[0], 0, t, mode, dark, dark, hoof);
  goatLeg(c, z, GOAT_LEGS[1], 0, t, mode, dark, dark, hoof);
  // the neck (its dark edge goes under the body, so the body hides where they join), and a short tail that flicks
  const low = mode === 2 ? 1 : mode === 1 ? 0.8 : 0;
  const hx = 14 + low * 3 + atk * 3.5, hy = -31 + low * 7.5 + atk * 3 + (mode === 0 ? Math.sin(t * 2) * 0.7 : mode === 3 ? -2 : 0);
  const ncx = (hx + 6) / 2, ncy = (hy - 25) / 2, na = Math.atan2(hy + 27, hx - 10), nl = Math.hypot(hx - 10, hy + 27) / 2 + 4.5;
  c.fillStyle = deep; c.beginPath(); c.ellipse(ncx, ncy, nl + 1.2, 5.7, na, 0, Math.PI * 2); c.fill();
  c.fillStyle = mid; c.beginPath(); c.ellipse(-20, -27, 2.6, 4.6, -0.6 + (dead ? 0 : Math.sin(G.t * (mode ? 9 : 5) + z.phase) * 0.3), 0, Math.PI * 2); c.fill();
  // the body: a shaggy rump, back and shoulder hump, long hair hanging under the belly, a dark edge so it shows on snow
  for (let pass = 0; pass < 2; pass++) {
    const P = pass ? GOAT_BODY : GOAT_EDGE;
    c.beginPath(); c.moveTo(P[0], P[1]);
    for (let i = 2; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]);
    c.fillStyle = pass ? fur : deep; c.fill();
  }
  c.beginPath(); c.ellipse(ncx, ncy, nl, 4.5, na, 0, Math.PI * 2); c.fill();   // the neck
  if (!fl) {
    c.strokeStyle = mid; c.lineWidth = 1; c.beginPath();   // strands of shaggy hair
    c.moveTo(-15, -28); c.lineTo(-16, -23); c.moveTo(1, -29); c.lineTo(0, -25); c.moveTo(8.5, -32.5); c.lineTo(7.5, -28.5);
    c.moveTo(-4, -14); c.lineTo(-4.5, -11.5); c.moveTo(5, -14); c.lineTo(4.5, -11.5); c.stroke();
    c.fillStyle = k.two; c.beginPath(); c.ellipse(-7, -22, 4.8, 3.3, 0.15, 0, Math.PI * 2); c.fill();   // a rotten bare patch,
    c.strokeStyle = 'rgba(30,14,18,0.7)'; c.beginPath(); c.moveTo(-11, -22.5); c.lineTo(-3, -21.3);   // stitched across,
    c.moveTo(-8.6, -24.6); c.lineTo(-8, -19.6); c.moveTo(-5.8, -24.2); c.lineTo(-5.2, -19.4);
    for (let i = 0; i < 3; i++) { c.moveTo(-1 + i * 3, -25); c.lineTo(i * 3, -20.5); }   // and the ribs showing
    c.stroke();
  }
  goatLeg(c, z, GOAT_LEGS[2], 1, t, mode, fur, mid, hoof);
  goatLeg(c, z, GOAT_LEGS[3], 1, t, mode, fur, mid, hoof);
  // the head (lower when it winds up or charges, thrust forward on a headbutt)
  const ha = (mode === 4 ? 0.5 : mode === 2 ? 1.15 : mode === 1 ? 0.95 + Math.sin(G.t * 21) * 0.04 : mode === 3 ? 0.15 : 0.4 + Math.sin(t * 2) * 0.05) + atk * 0.65;
  c.save(); c.translate(hx, hy); c.rotate(ha);
  c.fillStyle = dark; c.beginPath(); c.ellipse(-4.6, 1.6, 4.2, 1.7, 0.55, 0, Math.PI * 2); c.fill();   // an ear sticking out
  for (let pass = 0; pass < 2; pass++) {   // the skull and the long face (a dark edge, then the fur)
    const g = pass ? 0 : 0.9;
    c.beginPath(); c.moveTo(5.9 + g, 0); c.ellipse(0.5, 0, 5.4 + g, 5 + g, 0, 0, Math.PI * 2);
    c.moveTo(13.19 + g, 2.82); c.ellipse(6.5, 1.6, 6.8 + g, 3.5 + g, 0.18, 0, Math.PI * 2);
    c.fillStyle = pass ? fur : deep; c.fill();
  }
  c.beginPath(); c.moveTo(4.5, 3.6); c.lineTo(10, 4.4); c.lineTo(8.4, 9); c.lineTo(7, 13.5 + (mode ? 0 : Math.sin(G.t * 3 + z.phase) * 0.6)); c.lineTo(5.2, 9);   // the beard
  c.fillStyle = mid; c.fill();
  c.fillStyle = deep; c.beginPath(); c.ellipse(12.6, 1.7, 1.5, 1.2, 0, 0, Math.PI * 2); c.fill();   // the nose
  c.fillStyle = fl ? '#ffffff' : '#2a0f12'; c.fillRect(8.6, 3.4, 4.6, 1 + atk * 1.8);   // the mouth
  goatHorn(c, fl ? '#ffffff' : '#3e362e', fl ? null : '#8a7a68');
  if (!fl) { c.fillStyle = deep; c.beginPath(); c.moveTo(1.8, -4.3); c.lineTo(6.8, -3); c.lineTo(6.5, -1.9); c.lineTo(2.1, -3); c.fill(); }   // an angry brow
  zEye(c, 4.4, -1, 1.35, z.eye, dead);
  if (mode === 1 && !fl) {   // puffing steam in the cold, about to charge
    c.fillStyle = '#eef0f4';
    for (let i = 0; i < 2; i++) { const ph = (G.t * 2.4 + i * 0.5 + z.phase) % 1; c.globalAlpha = ga * (1 - ph) * 0.55; circle(c, 14 + ph * 6, 3 + ph * 3, 1.2 + ph * 3); }
    c.globalAlpha = ga;
  }
  c.restore();
  c.restore();
}

// A HUGE lumpy boulder centred on (0, 0) (the Boulder Giant's shield), r = its size. spin = how far it has rolled: its
// lumps, specks, moss, frost and cracks turn with it, the light stays top left. broke 0..1 = how broken it is: hairline
// cracks, then deep ones, then whole chunks knocked off it, until it's about to fall apart. flash = CLANG, a bullet just hit
// it (white). Everything is drawn inside its outline (no clipping), so it stays cheap to draw.
const BIG_ROCK = [1, 0.93, 1.02, 0.97, 0.9, 1.03, 0.98, 0.92, 1.05, 0.96, 0.91, 1.02, 0.97, 1.04, 0.94, 0.99];
const BIG_ROCK_CRACKS = [   // [shows from broke, u, v, u, v, ...] in r units (sorted by when they show)
  [0.08, 0.06, -0.97, 0.14, -0.62, 0.02, -0.4, 0.12, -0.12],
  [0.2, -0.96, 0.12, -0.62, 0.08, -0.46, 0.3, -0.2, 0.36],
  [0.32, 0.94, 0.28, 0.62, 0.2, 0.46, 0.42, 0.2, 0.4],
  [0.44, 0.12, -0.12, 0.02, 0.14, 0.2, 0.4],
  [0.56, -0.58, -0.78, -0.4, -0.48, -0.5, -0.22, -0.2, -0.02, 0.02, 0.14],
  [0.66, 0.32, 0.95, 0.22, 0.7, 0.2, 0.4],
  [0.76, 0.78, -0.62, 0.52, -0.42, 0.32, -0.36, 0.12, -0.12],
  [0.86, -0.2, 0.36, -0.3, 0.68, -0.12, 0.98],
  [0.93, -0.94, -0.3, -0.62, -0.22, -0.5, -0.22]];
const BIG_ROCK_CHIPS = [[0.5, 14], [0.68, 6], [0.84, 10], [0.94, 2]];   // [shows from broke, the lump a chunk is knocked off]
const BIG_ROCK_SPECKS = [[-0.5, -0.1, 0.05], [0.3, -0.3, 0.04], [0.5, 0.42, 0.05], [-0.15, 0.6, 0.04], [0.1, 0.15, 0.03], [-0.62, 0.38, 0.035], [0.65, -0.1, 0.03]];
// Its outline, sc times as big and moved by (ox, oy) (the lit faces are smaller copies of it, moved towards the light).
function bigRockPath(c, r, spin, sc = 1, ox = 0, oy = 0) {
  const n = BIG_ROCK.length;
  c.beginPath();
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + spin, q = r * BIG_ROCK[i] * sc; if (i) c.lineTo(Math.cos(a) * q + ox, Math.sin(a) * q + oy); else c.moveTo(Math.cos(a) * q + ox, Math.sin(a) * q + oy); }
  c.closePath();
}
function drawBigBoulder(c, r, spin, broke, flash) {
  const n = BIG_ROCK.length;
  c.lineJoin = 'round';
  bigRockPath(c, r, spin); c.fillStyle = '#58565c'; c.fill();                                // the shady side (and its edge)...
  bigRockPath(c, r, spin, 0.84, -r * 0.085, -r * 0.085); c.fillStyle = '#8e8b88'; c.fill();  // ...the rock...
  bigRockPath(c, r, spin, 0.46, -r * 0.27, -r * 0.3); c.fillStyle = '#aba8a4'; c.fill();     // ...and the lit side
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(-r * 0.42, -r * 0.48, r * 0.18, r * 0.09, -0.6, 0, Math.PI * 2); c.fill();
  c.save(); c.rotate(spin);
  c.fillStyle = 'rgba(40,36,40,0.45)'; c.beginPath(); for (const [u, v, q] of BIG_ROCK_SPECKS) { c.moveTo(u * r + q * r, v * r); c.arc(u * r, v * r, q * r, 0, Math.PI * 2); } c.fill();   // granite specks
  c.fillStyle = '#6a8a3a'; c.beginPath(); c.ellipse(-0.36 * r, 0.46 * r, 0.24 * r, 0.11 * r, 0.5, 0, Math.PI * 2); c.fill();   // moss
  c.fillStyle = 'rgba(236,246,255,0.85)'; c.beginPath(); c.ellipse(0.34 * r, -0.48 * r, 0.18 * r, 0.075 * r, -0.7, 0, Math.PI * 2);   // frost in the dips
  c.moveTo(-0.52 * r, -0.16 * r); c.ellipse(-0.62 * r, -0.16 * r, 0.1 * r, 0.05 * r, 0, 0, Math.PI * 2); c.fill();
  // chunks knocked off: a dark broken face in the corner of a lump, with a light fresh edge
  for (const [at, i] of BIG_ROCK_CHIPS) {
    if (broke < at) break;
    const a = (i / n) * Math.PI * 2, q = BIG_ROCK[i] * r * 0.97, a0 = ((i - 1) / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
    const q0 = BIG_ROCK[(i + n - 1) % n] * r * 0.97, q1 = BIG_ROCK[(i + 1) % n] * r * 0.97, x = Math.cos(a) * q, y = Math.sin(a) * q;
    const x0 = lerp(x, Math.cos(a0) * q0, 0.6), y0 = lerp(y, Math.sin(a0) * q0, 0.6), x1 = lerp(x, Math.cos(a1) * q1, 0.5), y1 = lerp(y, Math.sin(a1) * q1, 0.5);
    const xm = Math.cos(a + 0.05) * q * 0.66, ym = Math.sin(a + 0.05) * q * 0.66;
    c.fillStyle = '#4c4950'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.lineTo(x1, y1); c.lineTo(xm, ym); c.closePath(); c.fill();
    c.strokeStyle = '#c4c0b8'; c.lineWidth = r * 0.03; c.beginPath(); c.moveTo(x0, y0); c.lineTo(xm, ym); c.lineTo(x1, y1); c.stroke();
  }
  // the cracks: a light edge, then the dark crack (they get deeper as it breaks)
  if (broke >= BIG_ROCK_CRACKS[0][0]) {
    const w = r * (0.025 + 0.05 * broke), k = r * 0.9;
    for (let pass = 0; pass < 2; pass++) {
      const o = pass ? 0 : -w * 0.45;
      c.beginPath();
      for (const C of BIG_ROCK_CRACKS) {
        if (broke < C[0]) break;
        c.moveTo(C[1] * k + o, C[2] * k + o);
        for (let i = 3; i < C.length; i += 2) c.lineTo(C[i] * k + o, C[i + 1] * k + o);
      }
      c.strokeStyle = pass ? '#26262c' : '#c4c0b8'; c.lineWidth = w; c.stroke();
    }
  }
  c.restore();
  if (flash) { bigRockPath(c, r, spin); c.fillStyle = 'rgba(255,255,255,0.72)'; c.fill(); }
  c.lineJoin = 'miter';
}

// The Boulder Giant (Mountain Peak's boss): about 160 tall standing up. A hulking zombie mountain giant: grey-green skin
// (k.fur), a big hunched back, torn furs (k.two) over his shoulders and round his waist with a rope belt, rags wound round
// his forearms, fur-wrapped legs and HUGE bare feet, a lumpy head with a heavy brow, small glowing eyes, an underbite with
// tusks, a matted beard with icicles, snow on his shoulders and hair, rot patches with stitches and a hole with the ribs
// showing. He pushes a HUGE boulder (BGIANT.r) up the mountain ahead of him: it's his shield (z.shield), drawn while
// z.shield > 0, cracking more and more as it goes down (drawBigBoulder) and white while z.shieldFlash > 0. While he pushes,
// the boulder is in front, from x -80 to +44 (+44 = the face of a wall he has stopped at), and he is behind it, to about
// x -185. Poses:
//   0 with the boulder = pushing it: bent forward, both hands on the rock, legs straining (it rolls as he walks);
//   1 = HEAVE: he steps in under it and lifts it up over his head (0.7 s), then holds it there, shaking;
//   2 = the slam: lunging, arms forward and down at the wall (the boulder has smashed into it and is gone: shield 0);
//   0 without the boulder = walking upright with big fists; atk = a two-fisted smash (fists up high, then down at x +45).
// While he pushes on the slope he leans into it (the picture turns with the slope); walking upright, his feet stand on it.
// Changing pose is eased over a moment, so the picture keeps a little state on the zombie (z.bgS). Dead: he falls over
// backwards about his own heel (not about z.x, which is under the boulder), and a boulder he still had stays where it was.
// A capsule (a thick line with round ends) from (x0, y0) to (x1, y1), r = half its thickness, added to the current path.
// Filling it is much cheaper than stroking a thick round-capped line.
function capsule(c, x0, y0, x1, y1, r) {
  const a = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(a) * r, ny = Math.cos(a) * r;
  c.moveTo(x0 + nx, y0 + ny); c.lineTo(x1 + nx, y1 + ny); c.arc(x1, y1, r, a + Math.PI / 2, a - Math.PI / 2, true);
  c.lineTo(x0 - nx, y0 - ny); c.arc(x0, y0, r, a - Math.PI / 2, a + Math.PI / 2, true); c.closePath();
}
const BGIANT = { r: 62, rockX: -18, push: -136, heave: -62, slam: -42, stand: -14 };
function drawBoulderGiant(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, B = BGIANT, R = B.r, F = col => (fl ? '#ffffff' : col);
  const has = z.shield > 0, broke = 1 - clamp(z.shield / (z.maxShield || 1), 0, 1);
  const mode = has ? (z.pose === 1 ? 1 : 0) : z.pose === 0 ? 3 : 2;   // 0 pushing, 1 heaving it up, 2 the slam, 3 no boulder
  const S = z.bgS || (z.bgS = { mode, t0: -1e9, x: B.push, l: 0.75, th: 0, sp: 0, nx: 0, ny: -90, fx: 0, fy: -90, rx: B.rockX, ry: -R, x0: 0, l0: 0, th0: 0, nx0: 0, ny0: 0, fx0: 0, fy0: 0, rx0: 0, ry0: 0 });
  if (S.mode !== mode && !dead) { S.mode = mode; S.t0 = G.t; S.x0 = S.x; S.l0 = S.l; S.th0 = S.th; S.nx0 = S.nx; S.ny0 = S.ny; S.fx0 = S.fx; S.fy0 = S.fy; S.rx0 = S.rx; S.ry0 = S.ry; }
  const p = clamp((G.t - S.t0) / (mode === 1 ? 0.7 : mode === 2 ? 0.2 : 0.5), 0, 1), e = p * p * (3 - 2 * p);
  const s = z.h / 160, gy = lx => (dead ? 0 : (groundAt(z.x + z.facing * lx * s) - z.y) / s);   // the ground under a point (on the slope)
  const t = dead ? 0 : z.walkT * (mode === 0 ? 0.55 : 0.8);
  // ---- Where everything goes: the hips (hx, hy), the body's lean, the feet (fn = near, ff = far; ln = how high it's
  // lifted), the hands (n = near, f = far), the boulder (rx, ry), the head's tilt and how wide his mouth is open.
  let hx, hy, lean, th = 0, fnx, fny, ffx, ffy, lnN = 0, lnF = 0, nx, ny, fx, fy, rx = 0, ry = 0, headA, open = 0, bend = 1;
  if (mode === 0) {
    th = dead ? S.th : slopeTilt(z);
    hx = lerp(S.x0, B.push + Math.sin(t * 2) * 1.5, e); hy = -72 - Math.abs(Math.sin(t)) * 2; lean = lerp(S.l0, 0.75 + Math.sin(t * 2) * 0.025, e);   // (eased in when he was pushed away mid-heave)
    fnx = hx + 24 + Math.sin(t) * 10; lnN = Math.max(0, Math.cos(t)); fny = -lnN * 7;
    ffx = hx - 28 - Math.sin(t) * 9; lnF = Math.max(0, -Math.cos(t)); ffy = -lnF * 7;
    rx = lerp(S.rx0, B.rockX, e); ry = lerp(S.ry0, -R, e); if (!dead) S.sp = z.walkT * 12 / R;   // it rolls as he pushes
    const an = 3.62 + Math.sin(t) * 0.05, af = 3.38 - Math.sin(t) * 0.05;   // where his hands press on it (round the rock)
    nx = rx + Math.cos(an) * R * 0.95; ny = ry + Math.sin(an) * R * 0.95; fx = rx + Math.cos(af) * R * 1.07; fy = ry + Math.sin(af) * R * 1.07;
    headA = -0.55;
  } else if (mode === 1) {
    th = S.th0 * (1 - e); bend = -1;
    hx = lerp(B.push, B.heave, e); hy = lerp(-72, -66, e) + Math.sin(Math.PI * p) * 8; lean = lerp(0.75, -0.14, e);
    const e1 = clamp(e * 2, 0, 1), e2 = clamp(e * 2 - 1, 0, 1);   // he steps in under it: the near foot, then the far one
    fnx = lerp(B.push + 24, B.heave + 30, e1); lnN = Math.sin(Math.PI * e1); fny = gy(fnx) - lnN * 12;
    ffx = lerp(B.push - 28, B.heave - 30, e2); lnF = Math.sin(Math.PI * e2); ffy = gy(ffx) - lnF * 12;
    rx = lerp(B.rockX, B.heave + 26, e); ry = lerp(-R, -222, e) - Math.sin(Math.PI * e) * 14;
    if (p >= 1 && !dead) { rx += Math.sin(G.t * 23) * 1.2; ry += Math.sin(G.t * 31) * 0.8; }   // holding it up there, shaking
    const an = lerp(3.62, 2.45, e), af = lerp(3.38, 1.45, e), qn = lerp(0.95, 0.97, e), qf = lerp(1.07, 0.97, e);   // (the near arm goes up behind his face)
    nx = rx + Math.cos(an) * R * qn; ny = ry + Math.sin(an) * R * qn; fx = rx + Math.cos(af) * R * qf; fy = ry + Math.sin(af) * R * qf;
    headA = lerp(-0.55, -0.45, e); open = e * 3;
  } else if (mode === 2) {
    th = S.th0 * (1 - e);
    hx = lerp(S.x0, B.slam, e); hy = -64; lean = lerp(S.l0, 0.95, e);
    fnx = hx + 36; fny = gy(fnx); ffx = hx - 40; ffy = gy(ffx);
    nx = lerp(S.nx0, 42, e); ny = lerp(S.ny0, -38 + gy(42), e); fx = lerp(S.fx0, 34, e); fy = lerp(S.fy0, -26 + gy(34), e);
    headA = -0.75; open = 5;
  } else {
    th = S.th0 * (1 - e);
    const u = z.atkAnim > 0 && !dead ? 1 - z.atkAnim / 0.35 : -1;   // the smash: fists up high (to 0.45), DOWN (to 0.7), back
    const up = u < 0 ? 0 : u < 0.45 ? u / 0.45 : u < 0.7 ? 1 - (u - 0.45) / 0.25 : 0, sm = u < 0.45 ? 0 : u < 0.7 ? (u - 0.45) / 0.25 : 1 - (u - 0.7) / 0.3;
    hx = lerp(S.x0, B.stand, e) + sm * 8; lean = lerp(S.l0, 0.2, e) - up * 0.18 + sm * 0.4;
    fnx = hx + 13 + Math.sin(t) * 16; lnN = Math.max(0, Math.cos(t)); ffx = hx - 15 - Math.sin(t) * 16; lnF = Math.max(0, -Math.cos(t));
    fny = gy(fnx) - lnN * 9; ffy = gy(ffx) - lnF * 9;
    hy = -76 - Math.abs(Math.sin(t)) * 2.5 + (gy(fnx) + gy(ffx)) / 2;
    headA = -0.12 - up * 0.25 + sm * 0.1; open = 2 + up * 3 + sm * 4;
    // the fists: hanging and swinging, up over his head, or smashed down in front (eased in from where they were)
    const cl = Math.cos(lean), sl = Math.sin(lean), shx = hx + 6 * cl + 50 * sl, shy = hy + 6 * sl - 50 * cl;
    let tnx = shx + 30 + Math.sin(t) * 9, tny = shy + 52, tfx = shx + 8 - Math.sin(t) * 9, tfy = shy + 60;
    if (up > 0) { tnx = lerp(tnx, shx - 24, up); tny = lerp(tny, shy - 58, up); tfx = lerp(tfx, shx - 32, up); tfy = lerp(tfy, shy - 54, up); }
    if (sm > 0) { tnx = lerp(tnx, 46, sm); tny = lerp(tny, -42 + gy(46), sm); tfx = lerp(tfx, 38, sm); tfy = lerp(tfy, -30 + gy(38), sm); }
    nx = lerp(S.nx0, tnx, e); ny = lerp(S.ny0, tny, e); fx = lerp(S.fx0, tfx, e); fy = lerp(S.fy0, tfy, e);
  }
  if (!dead) { S.x = hx; S.l = lean; S.th = th; S.nx = nx; S.ny = ny; S.fx = fx; S.fy = fy; S.rx = rx; S.ry = ry; }
  // ---- Colours, and little helpers
  const skin = k.fur, dark = k.dark, furC = k.two, deep = F(shade(z.skin, -0.55)), furDk = F(shade(z.shirt, -0.38)), furLt = F(shade(z.shirt, 0.3));
  const rope = F('#a8844e'), bone = F('#efe5cc'), hair = F('#3e3a3e'), snow = F('#f4f8fc'), rot = 'rgba(120,170,70,0.9)';
  const cl = Math.cos(lean), sl = Math.sin(lean), TX = (x, y) => hx + x * cl - y * sl, TY = (x, y) => hy + x * sl + y * cl;   // the body's frame
  const ell = (x, y, rx2, ry2, a = 0) => { c.moveTo(x + rx2 * Math.cos(a), y + rx2 * Math.sin(a)); c.ellipse(x, y, rx2, ry2, a, 0, Math.PI * 2); };
  const fillAs = col => { c.fillStyle = col; c.fill(); };
  // A leg: a thick thigh, a shin wrapped in fur and tied with rope, and a HUGE bare foot that tips up as it lifts.
  const leg = (px, py, ftx, fty, lift, near) => {
    const [kx, ky, ax, ay] = limbIK(px, py, ftx, fty - 10, 41, 41, -1), col = near ? skin : dark;
    if (near) { c.beginPath(); capsule(c, px, py, kx, ky, 14.5); capsule(c, kx, ky, ax, ay, 13); fillAs(deep); }   // a dark edge, then the leg
    c.beginPath(); capsule(c, px, py, kx, ky, 13); fillAs(col); c.beginPath(); capsule(c, kx, ky, ax, ay, 11.5); fillAs(near ? furC : furDk);
    if (!fl) {
      const dx = (ax - kx) / 41, dy = (ay - ky) / 41;
      c.strokeStyle = rope; c.lineWidth = 2.6; c.beginPath();
      for (let u = 12; u < 40; u += 15) { const mx = kx + dx * u, my = ky + dy * u; c.moveTo(mx - dy * 11, my + dx * 11); c.lineTo(mx + dy * 11, my - dx * 11); }
      c.stroke();
    }
    c.save(); c.translate(ax, ay); c.rotate(-lift * 0.3);
    fillRR(c, -15, -6, 41, 17, 8, deep); fillRR(c, -13.5, -4.5, 38, 14, 7, col);
    c.beginPath(); c.arc(24, 4.5, 4.6, 0, Math.PI * 2); c.moveTo(22.8, 0.5); c.arc(19, 0.5, 3.8, 0, Math.PI * 2); c.moveTo(17, -2.5); c.arc(14, -2.5, 3, 0, Math.PI * 2); c.fill();   // big toes
    if (!fl && near) { c.fillStyle = '#d8ceb0'; c.fillRect(25.5, 2.5, 2.6, 3); c.fillRect(20.5, -1.2, 2.2, 2.6); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-12, 7, 36, 2); }
    c.restore();
  };
  // An arm: a huge shoulder, rags round the forearm and a big fist (or a flat hand pushing the boulder).
  const arm = (sx, sy, tx, ty, near) => {
    const [ex, ey, wx, wy] = limbIK(sx, sy, tx, ty, 37, 36, bend), col = near ? skin : dark;
    if (near) { c.beginPath(); capsule(c, sx, sy, ex, ey, 14); capsule(c, ex, ey, wx, wy, 12.5); fillAs(deep); }
    c.beginPath(); capsule(c, sx, sy, ex, ey, 12.5); capsule(c, ex, ey, wx, wy, 11); fillAs(col);
    if (!fl) {   // the rags
      const dx = (wx - ex) / 36, dy = (wy - ey) / 36;
      c.strokeStyle = near ? '#cfc4a2' : '#a89e80'; c.lineWidth = 4.5; c.beginPath();
      for (let u = 9; u < 25; u += 7) { const mx = ex + dx * u, my = ey + dy * u; c.moveTo(mx - dy * 10.5 + dx * 2, my + dx * 10.5 + dy * 2); c.lineTo(mx + dy * 10.5, my - dx * 10.5); }
      c.stroke();
    }
    c.save(); c.translate(wx, wy); c.rotate(Math.atan2(wy - ey, wx - ex));
    fillRR(c, -5, -13, 25, 26, 10, deep); fillRR(c, -3.5, -11.5, 22, 23, 9, col);
    if (!fl) { c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.4; c.beginPath(); for (let y = -6; y <= 6; y += 6) { c.moveTo(10, y); c.lineTo(17, y); } c.stroke(); }
    c.restore();
  };
  c.save();
  if (dead) c.rotate(Math.min(1, z.deadT * 3) * 1.45);   // undo drawAnimal's tip...
  if (th) c.rotate(th);
  if (has && dead) { c.save(); c.translate(B.rockX, -R); drawBigBoulder(c, R, S.sp, broke, false); c.restore(); }   // (he let go of it)
  if (dead) { const a = Math.min(1, z.deadT * 3) * 1.45, px = ffx - 14; c.translate(px, 0); c.rotate(-a); c.translate(-px, 0); }   // ...and fall over backwards about his heel
  // ---- Far leg and far arm (behind the body)
  leg(TX(-6, -2), TY(-6, -2), ffx, ffy, lnF, false);
  arm(TX(-4, -52), TY(-4, -52), fx, fy, false);
  // ---- The body (in its own frame): a big barrel chest and a hunched back
  c.save(); c.translate(hx, hy); c.rotate(lean);
  c.beginPath(); ell(6, -27, 26.8, 30.8); ell(-6, -42, 25.8, 20.8); ell(10, -46, 19.8, 14.8); fillAs(deep);
  c.beginPath(); ell(6, -27, 25, 29); ell(-6, -42, 24, 19); ell(10, -46, 18, 13); fillAs(skin);
  if (!fl) {
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(-8, -34, 10, 20, 0, 0, Math.PI * 2); c.fill();   // shady back
    c.strokeStyle = 'rgba(255,250,235,0.22)'; c.lineWidth = 3; c.beginPath(); c.ellipse(-6, -42, 21, 16, 0, Math.PI * 1.05, Math.PI * 1.75); c.stroke();   // a light rim, so he shows at night
    c.fillStyle = rot; c.beginPath(); c.ellipse(1, -30, 8.5, 11, 0.1, 0, Math.PI * 2); c.fill();   // a hole with the ribs showing
    c.fillStyle = '#3a1418'; c.beginPath(); c.ellipse(1, -30, 7, 9.5, 0.1, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#e4d8bc'; c.lineWidth = 2; c.beginPath(); for (let i = -1; i <= 1; i++) { c.moveTo(i * 3.4 - 0.5, -36); c.quadraticCurveTo(i * 3.4 + 2.5, -30, i * 3.4, -24); } c.stroke();
    rotPatch(c, 20, -12, 5.5, 4, 0.4, rot, fl);
    c.strokeStyle = 'rgba(20,12,16,0.7)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(18, -50); c.lineTo(26, -32);   // a long stitched gash, his chest and belly
    c.moveTo(14, -40); c.quadraticCurveTo(24, -36, 28, -42); c.moveTo(6, -20); c.quadraticCurveTo(18, -14, 28, -20);
    for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4, x = lerp(18, 26, u), y = lerp(-50, -32, u); c.moveTo(x - 3, y + 1); c.lineTo(x + 3, y - 1.4); }
    c.stroke();
  }
  c.restore();
  // ---- Near leg, then the furs round his waist with a rope belt, and the torn fur cloak over his back and shoulders
  leg(TX(5, -2), TY(5, -2), fnx, fny, lnN, true);
  c.save(); c.translate(hx, hy); c.rotate(lean);
  c.beginPath(); shagPath(c, 2, -2, 28.4, 13.9, 9, 0, 0.2); fillAs(deep); c.beginPath(); shagPath(c, 2, -2, 27, 12.5, 9, 0, 0.2); fillAs(furC);
  c.strokeStyle = rope; c.lineWidth = 5.5; c.beginPath(); c.moveTo(-26, -11); c.quadraticCurveTo(2, -6, 30, -12); c.stroke();
  if (!fl) {
    c.strokeStyle = furDk; c.lineWidth = 1.5; c.beginPath(); for (let x = -20; x < 26; x += 7) { c.moveTo(x, -4); c.lineTo(x - 1, 6); } c.stroke();   // fur strands
    c.strokeStyle = rope; c.lineWidth = 3; c.beginPath(); c.moveTo(24, -11); c.quadraticCurveTo(27, -2, 24, 6); c.moveTo(25, -11); c.quadraticCurveTo(31, -4, 31, 3); c.stroke();   // the knot's ends
  }
  c.beginPath(); shagPath(c, -10, -47, 25.4, 17.4, 8, -0.3, 0.2); shagPath(c, -22, -30, 10.4, 18.4, 5, 0.1, 0.18); fillAs(deep);
  c.beginPath(); shagPath(c, -10, -47, 24, 16, 8, -0.3, 0.2); shagPath(c, -22, -30, 9, 17, 5, 0.1, 0.18); fillAs(furC);
  if (!fl) {
    c.strokeStyle = furLt; c.lineWidth = 1.5; c.beginPath(); for (let i = 0; i < 6; i++) { const x = -28 + i * 7; c.moveTo(x, -56 + i * 1.5); c.quadraticCurveTo(x - 2, -48, x - 1, -40 + i); } c.stroke();
    c.fillStyle = furDk; c.beginPath(); c.ellipse(-8, -38, 14, 4, -0.3, 0, Math.PI * 2); c.fill();   // a fold
    c.fillStyle = snow; c.beginPath(); c.arc(-16, -61, 5, 0, Math.PI * 2); c.moveTo(-3.6, -62); c.arc(-8, -62, 4.4, 0, Math.PI * 2); c.moveTo(1.6, -59); c.arc(-2, -59, 3.6, 0, Math.PI * 2); c.fill();   // snow on his shoulders
  }
  c.restore();
  // ---- The head: matted hair with snow, a lumpy skull, a heavy brow, an underbite with tusks, a beard with icicles
  c.save(); c.translate(TX(12, -60), TY(12, -60)); c.rotate(lean + headA + (dead ? 0.3 : Math.sin(G.t * 1.8 + z.phase) * 0.04)); c.translate(4, -10);
  c.beginPath(); shagPath(c, -7, -3, 18.2, 18.2, 8, 0.3, 0.2); ell(3, -2, 16.7, 15.7); fillAs(deep);
  c.beginPath(); shagPath(c, -7, -3, 17, 17, 8, 0.3, 0.2); fillAs(hair);
  c.beginPath(); ell(3, -2, 15.5, 14.5); fillAs(skin);
  circle(c, -8, 1, 4.5, dark);   // a ragged ear
  c.beginPath(); shagPath(c, 9, 15, 13, 7, 6, 0, 0.35); c.fillStyle = hair; c.fill();   // the beard
  if (!fl) { c.fillStyle = '#c2e8f8'; c.beginPath(); for (let x = 2; x < 20; x += 5.5) { c.moveTo(x - 1.6, 19); c.lineTo(x + 1.6, 19); c.lineTo(x, 25 + (x % 3)); } c.fill(); }   // icicles in it
  fillRR(c, 0, 2, 26, 13, 6, deep); fillRR(c, 1.2, 3, 23.6, 11, 5.4, dark);   // the big jutting jaw
  fillRR(c, 5, 5, 18, 2.5 + open, 1.4, F('#2a0f12'));   // the mouth
  c.fillStyle = bone; c.beginPath(); c.moveTo(6.5, 8 + open); c.lineTo(10, 8 + open); c.lineTo(8.2, 0.5 + open * 0.3); c.moveTo(17, 8 + open); c.lineTo(20.5, 8 + open); c.lineTo(18.8, open * 0.3); c.fill();   // tusks
  c.fillRect(11, 7.4 + open, 5, 1.6);
  fillRR(c, 2, -12, 23, 7.5, 3.6, deep);   // the heavy brow
  zEye(c, 11, -4, 2.6, z.eye, dead); zEye(c, 19.5, -4.3, 2.1, z.eye, dead);
  c.fillStyle = F(shade(z.skin, -0.35)); c.beginPath(); c.ellipse(24, -0.5, 4, 3, 0.2, 0, Math.PI * 2); c.fill();   // a broad flat nose
  if (!fl) {
    rotPatch(c, -1, -6, 4.5, 3.5, 0.5, rot, fl);
    c.strokeStyle = 'rgba(20,12,16,0.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-6, -12); c.quadraticCurveTo(2, -17, 10, -15);   // a stitched scar
    for (let i = 0; i < 4; i++) { const x = -4 + i * 4; c.moveTo(x, -16.5 + Math.abs(i - 1.5) * 0.6); c.lineTo(x + 1, -12.5 + Math.abs(i - 1.5) * 0.6); }
    c.stroke();
    c.fillStyle = snow; c.beginPath(); c.arc(-12, -15, 4, 0, Math.PI * 2); c.moveTo(-1.6, -18); c.arc(-5, -18, 3.4, 0, Math.PI * 2); c.moveTo(-14.2, -8); c.arc(-17, -8, 2.8, 0, Math.PI * 2); c.fill();   // snow in his hair
  }
  c.restore();
  // ---- The boulder (in front of him), then the near arm on top of it
  if (has && !dead) { c.save(); c.translate(rx, ry); drawBigBoulder(c, R, S.sp + (mode === 1 ? e * 0.5 : 0), broke, z.shieldFlash > 0); c.restore(); }
  arm(TX(6, -50), TY(6, -50), nx, ny, true);
  c.restore();
}

// ---- v0.17 THE VOLCANO (stats in ZTYPES, js/zombies.js) -----------------------------------------------------------------
//   Lava Golem          the Volcano's big one: a hulking golem of black basalt chunks held together by glowing magma
//   The Zombie Dragon   the Volcano's boss: a huge rotten dragon with torn bony wings that hovers and breathes fire
//   (the Magma Zombie is a humanoid with gear, and the Magma Blob a slime blob: js/specials.js, MAGMA_HOT and friends)
// Colours made from a golem's rock and lava colours, once per pair (a big horde can bring a few golems at once).
const GOLEM_COLS = {};
const golemCols = (skin, lava) => GOLEM_COLS[skin + lava] || (GOLEM_COLS[skin + lava] = { lite: shade(skin, 0.45), deep: shade(skin, -0.6), cool: shade(lava, -0.5) });
// A chunk of rock: a polygon (x, y, x, y, ...) filled, with a dark edge, and its first `hi` edges catching the light.
function golemRock(c, pts, col, lite, deep, hi) {
  c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath();
  c.fillStyle = col; c.fill(); c.strokeStyle = deep; c.lineWidth = 1.8; c.stroke();
  if (!hi || !lite) return;
  c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 1; i <= hi; i++) c.lineTo(pts[i * 2], pts[i * 2 + 1]);
  c.strokeStyle = lite; c.lineWidth = 1.8; c.stroke();
}
// A blob of glowing magma where two rocks meet (a joint): lava, with a white-hot middle.
function golemJoint(c, x, y, r, lava, hot) { circle(c, x, y, r, lava); if (hot) circle(c, x, y, r * 0.5, hot); }
// Glowing seams between the rocks (lists of x, y, ...): a soft wide glow, the lava and a white-hot thread.
function golemSeams(c, lines, w, lava, hot, heat) {
  const ga = c.globalAlpha;
  c.beginPath();
  for (const L of lines) { c.moveTo(L[0], L[1]); for (let i = 2; i < L.length; i += 2) c.lineTo(L[i], L[i + 1]); }
  c.strokeStyle = lava;
  if (heat > 0) { c.globalAlpha = ga * 0.3 * heat; c.lineWidth = w * 2.6; c.stroke(); c.globalAlpha = ga; }
  c.lineWidth = w; c.stroke();
  if (hot) { c.strokeStyle = hot; c.lineWidth = w * 0.38; c.stroke(); }
}
// The rocks of the golem's body, in the body's frame (the hips at (0, 0), up is -y, facing +x): [points, fill (0 = rock,
// 1 = the darker far colour), how many edges catch the light]. The seams between them glow (GOLEM_SEAMS).
const GOLEM_TORSO = [
  [[-30, -28, -10, -24, -6, 4, -22, 4], 1, 1],                                  // lower back
  [[-10, -24, 4, -30, 28, -24, 22, 4, -6, 4], 0, 2],                            // belly
  [[-34, -52, -14, -45, 2, -46, 4, -30, -10, -24, -30, -28], 1, 2],             // middle of the back
  [[-34, -52, -16, -64, 8, -64, 2, -46, -14, -45], 0, 2],                       // the hunched top of its back
  [[8, -64, 32, -56, 37, -40, 28, -24, 4, -30, 2, -46], 0, 1],                  // the chest
];
const GOLEM_SEAMS = [[-30, -28, -10, -24, 4, -30, 28, -24], [-10, -24, -6, 4], [4, -30, 2, -46, 8, -64], [2, -46, -14, -45, -34, -52], [11, -40, 22, -46, 30, -45], [-5, -36, -20, -38]];
const GOLEM_SHARDS = [[-30, -50, -0.75, 15], [-20, -60, -0.45, 19], [-6, -63, -0.2, 12]];   // [x, y, tilt, height] in the body's frame
const GOLEM_CORE = [1, 0.78, 1.08, 0.86, 1.12, 0.8, 1.02, 0.9, 1.1], GOLEM_CX = 3, GOLEM_CY = -37;   // the molten core: its ragged edge, and its middle
// The Lava Golem: about 80 wide and 120 tall (facing right, feet at (0, 0)). A hulking golem of dark basalt chunks (k.fur,
// k.dark) held together by glowing magma (k.two): glowing seams between the rocks of its body, blobs of lava at every joint,
// a molten core blazing in its chest, a small craggy head hunched low between its shoulders with glowing eyes and a glowing
// crack of a mouth, long heavy arms with boulder fists, short thick legs. Embers float up off it, smoke curls off its
// shoulders and lava drips from its elbow. A slow, heavy, stomping walk (z.walkT). Attacking (z.atkAnim, like the Boulder
// Giant), it raises both fists high over its head, then SMASHES them down in front of it. Dead: the lava cools to a dull
// red (drawAnimal tips it over). Light comes from the top left.
function drawGolem(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, F = col => (fl ? '#ffffff' : col), K = golemCols(z.skin, z.shirt);
  const rock = k.fur, far = k.dark, lite = fl ? null : K.lite, deep = F(K.deep);
  const heat = fl ? 0 : dead ? Math.max(0, 1 - z.deadT * 1.5) : 0.8 + 0.2 * Math.sin(G.t * 3 + z.phase);
  const lava = fl ? '#ffffff' : dead ? K.cool : k.two, hot = fl || dead ? null : MAGMA_HOT;
  const t = dead ? 0 : z.walkT * 0.75, ph = z.phase || 0;
  const u = z.atkAnim > 0 && !dead ? 1 - z.atkAnim / 0.35 : -1;   // the smash: both fists up high (to 0.45), DOWN (to 0.7), back
  const up = u < 0 ? 0 : u < 0.45 ? u / 0.45 : u < 0.7 ? 1 - (u - 0.45) / 0.25 : 0, sm = u < 0.45 ? 0 : u < 0.7 ? (u - 0.45) / 0.25 : 1 - (u - 0.7) / 0.3;
  const hx = -2 + sm * 4, hy = -44 - (dead ? 0 : Math.abs(Math.sin(t)) * 2.2), lean = (dead ? 0.05 : 0.14 + Math.sin(t * 2) * 0.02) - up * 0.2 + sm * 0.3;
  const cl = Math.cos(lean), sl = Math.sin(lean), TX = (x, y) => hx + x * cl - y * sl, TY = (x, y) => hy + x * sl + y * cl;   // the body's frame
  c.lineCap = 'round'; c.lineJoin = 'round';
  // A short thick leg from the hip: a lava hip joint, a thigh rock, a glowing knee, a shin rock and a flat slab of a foot.
  const leg = (x, p, col) => {
    const s = dead ? 0 : Math.sin(t + p), lift = dead ? 0 : Math.max(0, Math.cos(t + p)) * 5, a = s * 0.3;
    c.save(); c.translate(x, hy - lift); c.rotate(-a);
    golemJoint(c, 0, 1, 10, lava, hot); golemJoint(c, 0, 22, 8.5, lava, hot);
    golemRock(c, [-11, 3, 11, 4, 10, 19, -10, 20], col, lite, deep, 1);
    golemRock(c, [-10, 24, 10, 24, 12, 36, -11, 37], col, lite, deep, 1);
    c.translate(0, 38); c.rotate(a);
    golemSeams(c, [[-10, 0, 10, 0]], 2.4, lava, hot, heat);
    golemRock(c, [-13, 0, 13, 0, 20, 2, 22, 6.5 + lift * 0.4, -14, 6.5 + lift * 0.4], col, lite, deep, 2);
    c.restore();
  };
  // A long heavy arm from the shoulder (sx, sy) reaching its fist to (tx, ty): lava joints, two rocks, a boulder fist.
  const arm = (sx, sy, tx, ty, col, near) => {
    const [ex, ey, wx, wy] = limbIK(sx, sy, tx, ty, 30, 30, 1);
    golemJoint(c, ex, ey, 8.5, lava, hot); golemJoint(c, wx, wy, 8, lava, hot);
    const seg = (x0, y0, x1, y1, w0, w1) => {   // a rock along a bone, a little shorter, so the lava shows at both ends
      const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
      c.save(); c.translate(x0, y0); c.rotate(a);
      golemRock(c, [4, w0 * 0.55, L * 0.45, w1 * 0.62, L - 4, w1 * 0.5, L - 3, -w1 * 0.5, L * 0.5, -w1 * 0.6, 3, -w0 * 0.6], col, lite, deep, 0);
      if (lite) { c.strokeStyle = lite; c.lineWidth = 1.8; c.beginPath(); c.moveTo(4, w0 * 0.55); c.lineTo(L * 0.45, w1 * 0.62); c.stroke(); }
      c.restore();
    };
    seg(sx, sy, ex, ey, 22, 20); seg(ex, ey, wx, wy, 20, 25);
    c.save(); c.translate(wx, wy); c.rotate(Math.atan2(wy - ey, wx - ex));   // the fist: a big knuckly boulder
    golemRock(c, [-4, 11, 4, 15, 16, 12, 22, 3, 20, -9, 10, -14, -3, -12, -8, -2], col, lite, deep, 0);
    if (!fl) { c.strokeStyle = deep; c.lineWidth = 1.6; c.beginPath(); c.moveTo(14, -10); c.lineTo(17, -2); c.lineTo(15, 7); c.stroke(); }
    if (lite) { c.strokeStyle = lite; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-4, 11); c.lineTo(4, 15); c.lineTo(16, 12); c.stroke(); }
    c.restore();
    if (near) {   // a big rock on its shoulder
      golemJoint(c, sx, sy, 10, lava, hot);
      golemRock(c, [sx - 13, sy + 2, sx - 9, sy - 12, sx + 3, sy - 16, sx + 15, sy - 9, sx + 15, sy + 5, sx + 3, sy + 11], col, lite, deep, 3);
    }
    return [ex, ey];
  };
  // Where the fists go: hanging low and swinging as it walks, both up over its head, or smashed down in front of it.
  const fist = (sx, sy, side) => {
    let x = sx + (side ? 20 : 8) + Math.sin(t) * (side ? 8 : -8), y = sy + 57;
    if (up > 0) { x = lerp(x, TX(side ? 6 : -2, -118), up); y = lerp(y, TY(side ? 6 : -2, -118), up); }
    if (sm > 0) { x = lerp(x, side ? 52 : 44, sm); y = lerp(y, side ? -16 : -12, sm); }
    return [x, y];
  };
  leg(hx - 9, Math.PI, far);
  const fs = [TX(-14, -56), TY(-14, -56)], ff = fist(fs[0], fs[1], 0);
  arm(fs[0], fs[1], ff[0], ff[1], far, false);
  leg(hx + 7, 0, rock);   // (the body hides the tops of its legs)
  // The body: rocks with glowing seams, and the molten core in its chest.
  c.save(); c.translate(hx, hy); c.rotate(lean);
  golemJoint(c, 0, -3, 11, lava, null);   // lava showing at the waist, between the body and the legs
  for (const [x, y, a, h] of GOLEM_SHARDS) {   // shards of black volcanic glass sticking out of its back
    c.save(); c.translate(x, y); c.rotate(a);
    golemRock(c, [-5, 4, -3, -h * 0.6, 1, -h, 5, -h * 0.5, 6, 4], F('#1c1820'), fl ? null : '#6a6478', deep, 0);
    if (!fl) { c.strokeStyle = 'rgba(200,190,230,0.45)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-2.5, 0); c.lineTo(0.5, -h * 0.85); c.stroke(); }
    c.restore();
  }
  for (const [P, d, hi] of GOLEM_TORSO) golemRock(c, P, d ? far : rock, lite, deep, hi);
  golemSeams(c, GOLEM_SEAMS, 3, lava, hot, heat);
  const cr = 11.5 + (dead ? 0 : Math.sin(G.t * 3.4 + ph) * 0.9);   // the core: a ragged hole full of molten rock
  c.beginPath();
  for (let i = 0; i < GOLEM_CORE.length; i++) { const a = (i / GOLEM_CORE.length) * Math.PI * 2, r = cr * GOLEM_CORE[i]; if (i) c.lineTo(GOLEM_CX + Math.cos(a) * r * 1.1, GOLEM_CY + Math.sin(a) * r); else c.moveTo(GOLEM_CX + Math.cos(a) * r * 1.1, GOLEM_CY + Math.sin(a) * r); }
  c.closePath(); c.fillStyle = lava; c.fill(); c.strokeStyle = deep; c.lineWidth = 2.2; c.stroke();
  if (hot) {
    c.fillStyle = hot; c.beginPath(); c.ellipse(GOLEM_CX, GOLEM_CY, cr * 0.6, cr * 0.5, 0, 0, Math.PI * 2); c.fill();
    circle(c, GOLEM_CX - 1, GOLEM_CY - 1, cr * 0.26, '#fffbe8');
    c.save(); c.globalCompositeOperation = 'lighter'; glow(c, GOLEM_CX, GOLEM_CY, 30, '255,120,30', 0.42 * heat); c.restore();
  }
  c.restore();
  // The head: a small craggy rock hunched low between its shoulders, a ledge of a brow, glowing eyes and a glowing mouth.
  c.save(); c.translate(TX(20, -56), TY(20, -56)); c.rotate(lean * 0.4 - 0.1 + up * 0.25 - sm * 0.1 + (dead ? 0.2 : Math.sin(G.t * 1.6 + ph) * 0.03));
  c.scale(1.15, 1.15);
  golemJoint(c, -1, 2, 8, lava, hot);   // the neck
  golemRock(c, [-6, -14, 4, -22, 16, -20, 22, -11, 20, -1, 6, 3, -6, -2], rock, lite, deep, 3);
  poly(c, [1, -15, 23, -13.5, 22, -9.5, 2, -11], deep);   // the brow
  zEye(c, 9.5, -7.5, 2.1, z.eye, dead); zEye(c, 17.5, -7, 1.8, z.eye, dead);
  const mo = 1 + up * 1.5 + sm * 2.5;   // a jagged crack of a mouth (it roars as it smashes)
  golemSeams(c, [[6, -1.5, 9, -3 - mo * 0.4, 12, -1, 15, -3 - mo * 0.4, 19, -1.5]], 1.6 + mo * 0.7, lava, hot, heat);
  c.restore();
  // The near arm last, in front of everything.
  const ns = [TX(20, -52), TY(20, -52)], nf = fist(ns[0], ns[1], 1), el = arm(ns[0], ns[1], nf[0], nf[1], rock, true);
  if (dead || fl) { c.lineCap = 'butt'; c.lineJoin = 'miter'; return; }
  const ga = c.globalAlpha, d = (G.t * 0.8 + ph) % 1;   // a drop of lava falling from its elbow
  c.fillStyle = lava; circle(c, el[0], el[1] + 6 + d * d * 34, 2.2 - d);
  c.fillStyle = '#3e3634';   // smoke curling up off its shoulders
  for (let i = 0; i < 3; i++) { const v = (G.t * 0.35 + i / 3 + ph * 0.3) % 1; c.globalAlpha = ga * (1 - v) * 0.3; circle(c, TX(-20 + i * 14, -64) - v * 16 + Math.sin(v * 6 + i * 2) * 4, TY(-20 + i * 14, -64) - v * 44, 4 + v * 9); }
  c.fillStyle = MAGMA_SPARK;   // embers floating up
  for (let i = 0; i < 5; i++) { const v = (G.t * 0.6 + i / 5 + ph * 0.7) % 1; c.globalAlpha = ga * (1 - v); c.fillRect(-24 + i * 12 + Math.sin(v * 8 + i * 1.7) * 5 - v * 10, -100 - v * 50 + (i % 2) * 18, 2.2, 2.2); }
  c.globalAlpha = ga; c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Zombie Dragon (the Volcano's boss): about 220 wide, from the tip of its tail (x -112) to its nose (x +108), and 110
// tall from its dangling claws (y 0) to the top of its head; as they flap, its wings sweep up to about y -165 and down to
// y +20. A huge rotten dragon (scales k.fur and k.dark, a pale belly k.two) facing right: a long neck with bone spikes, a
// horned head with a heavy brow, a glowing yellow eye (z.eye) and jaws full of teeth, a hole torn in its side where the
// ribs show with fire burning inside, green rot patches with stitches, a spiked tail with a bony tip, claws dangling, and
// huge bony wings with the leather (DRAGON_MEMB) torn and full of holes. The wings flap with z.walkT (one beat about every
// 1.2 s; the body bobs with them), seen from the side: raised, then squashed flat as they point at you, then flipped down
// under it. A fiery glow throbs in its throat and smoke curls out of its nostrils. pose 1 = BREATHING FIRE: the neck
// stretches forward and down, the jaws open wide and the throat and mouth blaze (the fire itself is a stream of shots:
// dragonFire in js/bosses.js); the change is eased over a moment, so it keeps a little state on the zombie (z.drB, z.drT).
// Where its mouth is goes in z.drM ([x, y] in this frame, unscaled), for drawLavaGlows. Dead: its wings hang limp and
// half folded and flutter, its neck droops and its jaw hangs open (drawAnimal turns it as it falls).
const DRAGON_COLS = {};
const dragonCols = skin => DRAGON_COLS[skin] || (DRAGON_COLS[skin] = { deep: shade(skin, -0.55), lite: shade(skin, 0.45) });
const DRAGON_MEMB = ['#6e4a40', '#4e3430'];   // the wings' leather: near, far
// The wing, drawn raised (up is -y) from the shoulder: the elbow, the wrist, the four finger tips, where the leather joins
// its back, and the holes torn in it ([x, y, r]).
const DWING = { E: [14, -38], W: [-4, -72], T: [[-16, -112], [-54, -104], [-88, -78], [-104, -40]], A: [-58, 10], holes: [[-42, -70, 7], [-76, -56, 5.5], [-58, -30, 4.5]] };
// The neck's curve: [x, y] for its 4 control points, flying and breathing fire (pose 1) and dead.
const DNECK = { fly: [[28, -62], [46, -70], [48, -92], [60, -94]], fire: [[28, -58], [54, -64], [72, -54], [84, -46]], dead: [[28, -60], [42, -58], [48, -60], [56, -64]] };
const DHEAD = 1.3;   // the head is drawn this much bigger
function drawDragon(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, F = col => (fl ? '#ffffff' : col), ph = z.phase || 0, ga = c.globalAlpha, K = dragonCols(z.skin);
  const fur = k.fur, dark = k.dark, belly = k.two, deep = F(K.deep), lite = F(K.lite);
  const bone = F('#ece2c6'), boneD = F('#bfb092'), rot = 'rgba(120,170,70,0.85)';
  // The fire breath, eased in and out (z.drB, 0..1).
  const want = z.pose === 1 && !dead ? 1 : 0, last = z.drT === undefined ? G.t : z.drT;
  z.drB = z.drB === undefined ? want : z.drB + (want - z.drB) * Math.min(1, clamp(G.t - last, 0, 0.1) * 14); z.drT = G.t;
  const e = z.drB * z.drB * (3 - 2 * z.drB);
  const fp = z.walkT * 5.2 + ph, f = Math.sin(fp), bob = dead ? 0 : Math.cos(fp) * 3, tilt = dead ? 0.08 : -0.03 - e * 0.07;
  const heat = fl || dead ? 0 : 0.4 + 0.15 * Math.sin(G.t * 5 + ph) + e * 0.45;   // the fire inside
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.translate(0, bob); c.translate(-5, -50); c.rotate(tilt); c.translate(5, 50);
  // A wing from the shoulder (sx, sy). lift 1 = raised, -1 = down; sc = how big (the far one is a little smaller).
  const wing = (sx, sy, lift, sc, near) => {
    const q = dead ? -0.55 + Math.sin(G.t * 17 + ph) * 0.06 : lift >= 0 ? Math.max(0.12, lift) : Math.min(-0.12, lift * 0.85);
    const fold = dead ? 0.6 : 0, X = x => sx + x * sc, Y = y => sy + y * q * sc;
    const ex = X(DWING.E[0]), ey = Y(DWING.E[1]), wx = X(DWING.W[0]), wy = Y(DWING.W[1]), ax = sx + DWING.A[0] * sc, ay = sy + DWING.A[1] * sc;
    const tip = i => [X(lerp(DWING.T[i][0], DWING.W[0], fold)), Y(lerp(DWING.T[i][1], DWING.W[1], fold))];
    // the leather: scalloped between the fingers, one big tear, and holes (cut out with the even-odd rule)
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(wx, wy);
    let [px, py] = tip(0); c.lineTo(px, py);
    for (let i = 1; i <= 4; i++) {
      const [nx, ny] = i < 4 ? tip(i) : [ax, ay], mx = (px + nx) / 2, my = (py + ny) / 2, cx = mx + (wx - mx) * 0.3, cy = my + (wy - my) * 0.3;
      if (i === 2) { c.lineTo(lerp(px, cx, 0.55), lerp(py, cy, 0.55)); c.lineTo(lerp(mx, wx, 0.5), lerp(my, wy, 0.5)); c.lineTo(lerp(nx, cx, 0.5), lerp(ny, cy, 0.5)); c.lineTo(nx, ny); }
      else c.quadraticCurveTo(cx, cy, nx, ny);
      px = nx; py = ny;
    }
    c.closePath();
    if (!dead) for (const [hx, hy, r] of DWING.holes) {
      const x = X(hx), y = Y(hy), rx = r * sc, ry = r * sc * Math.abs(q);
      c.moveTo(x + rx, y); c.lineTo(x + rx * 0.3, y + ry * 0.9); c.lineTo(x - rx * 0.8, y + ry * 0.5); c.lineTo(x - rx, y - ry * 0.4); c.lineTo(x + rx * 0.1, y - ry); c.closePath();
    }
    c.fillStyle = F(DRAGON_MEMB[near ? 0 : 1]); c.fill('evenodd'); c.strokeStyle = deep; c.lineWidth = 1.6; c.stroke();
    if (!fl) {   // veins in the leather
      c.strokeStyle = 'rgba(30,14,12,0.35)'; c.lineWidth = 1; c.beginPath();
      for (let i = 0; i < 3; i++) { const [tx, ty] = tip(i), [ux, uy] = tip(i + 1); c.moveTo(lerp(wx, tx, 0.3), lerp(wy, ty, 0.3)); c.quadraticCurveTo(lerp(tx, ux, 0.5), lerp(ty, uy, 0.5), lerp(ux, ax, 0.25) * 0.5 + lerp(tx, ux, 0.5) * 0.5, lerp(uy, ay, 0.25) * 0.5 + lerp(ty, uy, 0.5) * 0.5); }
      c.stroke();
    }
    // the bones: a thick arm in its scaly skin, then long bare finger bones and a hooked claw at the wrist
    for (let i = 0; i < 4; i++) { const [tx, ty] = tip(i); taperPath(c, [[wx, wy], [tx, ty]], 5 * sc, 1.6 * sc, 1.5); c.fillStyle = near ? bone : boneD; c.fill(); }
    c.beginPath(); capsule(c, sx, sy, ex, ey, 5.5 * sc); capsule(c, ex, ey, wx, wy, 4 * sc); c.fillStyle = near ? fur : dark; c.fill();
    if (!fl) { c.strokeStyle = deep; c.lineWidth = 1.2; c.stroke(); }
    circle(c, ex, ey, 5 * sc, near ? fur : dark);
    poly(c, [X(-7), Y(-71), X(-1), Y(-88), X(2), Y(-70)], near ? bone : boneD);
    circle(c, wx, wy, 3.6 * sc, near ? bone : boneD);
  };
  const lf = dead ? 0 : Math.sin(fp - 0.35);
  wing(12, -70, lf, 0.9, false);   // the far wing, behind everything
  // The tail: thick at the root, swaying, with bone spikes along the top and a bony three-pointed tip.
  const tail = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, sw = dead ? u * u * 10 : Math.sin(G.t * 1.8 + ph - u * 2.6) * 8 * u;
    tail.push([-44 - u * 54, -48 + Math.sin(u * Math.PI) * 10 - u * u * 12 + sw]);
  }
  for (let i = 2; i < 12; i += 2) {   // spikes along the top
    const [x, y] = tail[i], dx = tail[i + 1][0] - tail[i - 1][0], dy = tail[i + 1][1] - tail[i - 1][1], l = Math.hypot(dx, dy), nx = dy / l, ny = -dx / l, hw = lerp(30, 6, i / 12) / 2, sz = 9 - i * 0.4;
    poly(c, [x + nx * hw - dx / l * 3.5, y + ny * hw - dy / l * 3.5, x + nx * (hw + sz) + dx / l * 3, y + ny * (hw + sz) + dy / l * 3, x + nx * hw + dx / l * 3.5, y + ny * hw + dy / l * 3.5], boneD);
  }
  taperPath(c, tail, 30, 6, 3); c.fillStyle = fur; c.fill(); c.strokeStyle = deep; c.lineWidth = 2; c.stroke();
  c.save(); c.translate(tail[12][0], tail[12][1]); c.rotate(Math.atan2(tail[12][1] - tail[11][1], tail[12][0] - tail[11][0]));
  poly(c, [-2, -4, 15, -11, 9, -1.5, 19, 0, 9, 1.5, 15, 11, -2, 4], bone); if (!fl) { c.strokeStyle = deep; c.lineWidth = 1.2; c.stroke(); }
  c.restore();
  // Legs: big hind legs dangling with curled claws, and small front arms tucked up under its chest.
  const hind = (x, y, col, sw) => {
    c.save(); c.translate(x, y); c.rotate(sw + (dead ? 0.5 : 0));
    c.fillStyle = col; c.beginPath(); c.ellipse(0, 2, 14, 19, -0.35, 0, Math.PI * 2); c.fill();
    c.beginPath(); capsule(c, 3, 14, -5, 32, 6); c.fill();
    c.translate(-5, 32); c.rotate(-0.3); fillRR(c, -6, -4, 19, 8, 4, col);
    c.strokeStyle = bone; c.lineWidth = 2.6; c.beginPath();
    for (const cx of [11, 5.5, 0]) { c.moveTo(cx + 1, 3); c.quadraticCurveTo(cx + 6, 6, cx + 2.5, 11); }
    c.stroke(); c.restore();
  };
  const front = (x, y, col, sw) => {
    c.save(); c.translate(x, y); c.rotate(sw);
    c.fillStyle = col; c.beginPath(); capsule(c, 0, 0, 3, 13, 5.5); capsule(c, 3, 13, 13, 15, 4); c.fill();
    c.strokeStyle = bone; c.lineWidth = 2.2; c.beginPath();
    for (const dy of [-2.5, 1, 4.5]) { c.moveTo(14, 15 + dy * 0.6); c.quadraticCurveTo(20, 15 + dy, 19, 20 + dy); }
    c.stroke(); c.restore();
  };
  const legSw = dead ? 0 : Math.sin(G.t * 1.4 + ph) * 0.08;
  hind(-24, -44, dark, legSw - 0.1); front(36, -44, dark, -legSw + 0.1);
  // The body: a big rump, a barrel middle and a deep chest, a pale scaly belly, bone spikes down its back.
  const ell = (x, y, rx, ry, r) => { c.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); c.ellipse(x, y, rx, ry, r, 0, Math.PI * 2); };
  const body = g => { c.beginPath(); ell(-6, -50, 44 + g, 23 + g, -0.05); ell(24, -56, 24 + g, 20 + g, -0.4); ell(-32, -47, 20 + g, 18 + g, 0.1); };
  for (const x of [-42, -29, -16, -3, 10]) { const v = (x + 6) / 45, y = -51 - 23 * Math.sqrt(Math.max(0, 1 - v * v)); poly(c, [x - 5.5, y + 4, x - 3.5, y - 12 - (x === -16 ? 3 : 0), x + 4.5, y + 4], boneD); }
  body(2); c.fillStyle = deep; c.fill(); body(0); c.fillStyle = fur; c.fill();
  if (!fl) {
    c.save(); body(0); c.clip();
    c.fillStyle = belly; c.beginPath(); c.ellipse(-2, -26, 52, 12, -0.08, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(70,50,30,0.5)'; c.lineWidth = 1.4; c.beginPath(); for (let x = -42; x < 44; x += 7.5) { c.moveTo(x, -40); c.quadraticCurveTo(x + 2.5, -33, x + 1, -25); } c.stroke();   // its belly plates
    c.fillStyle = 'rgba(0,0,0,0.16)'; for (let i = 0; i < 10; i++) { c.beginPath(); c.arc(-40 + i * 8.5 + (i % 2) * 3, -60 + (i % 3) * 6, 3.8, 0, Math.PI); c.fill(); }   // scales
    c.strokeStyle = 'rgba(255,240,220,0.22)'; c.lineWidth = 3; c.beginPath(); c.ellipse(-6, -50, 42, 21, -0.05, Math.PI * 1.1, Math.PI * 1.85); c.stroke();   // a light rim, so it shows at night
    c.restore();
    dragonRibs(c, -12, -49, 15, 10.5, heat, bone);
    rotPatch(c, -36, -55, 6.5, 4.5, 0.3, rot, fl); rotPatch(c, 20, -44, 5, 3.6, -0.4, rot, fl);
    c.strokeStyle = 'rgba(20,12,16,0.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(6, -66); c.quadraticCurveTo(14, -57, 12, -46);   // a stitched gash
    for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4, x = lerp(7, 12, u) + Math.sin(u * 3) * 2.5, y = lerp(-65, -47, u); c.moveTo(x - 2.5, y - 0.5); c.lineTo(x + 2.5, y + 0.5); }
    c.stroke();
  }
  hind(-32, -41, fur, legSw);
  // The neck: a curve from its chest to its head, bone spikes down the back, pale scales down the throat glowing with fire.
  const N = dead ? DNECK.dead : null, NQ = [0, 1, 2, 3].map(i => N ? N[i] : [lerp(DNECK.fly[i][0], DNECK.fire[i][0], e), lerp(DNECK.fly[i][1], DNECK.fire[i][1], e) + (i === 3 && !dead ? Math.sin(fp + 1.2) * 2.5 : 0)]);
  const NP = [];
  for (let i = 0; i <= 8; i++) { const u = i / 8, v = 1 - u; NP.push([0, 1].map(j => v * v * v * NQ[0][j] + 3 * v * v * u * NQ[1][j] + 3 * v * u * u * NQ[2][j] + u * u * u * NQ[3][j])); }
  const nrm = i => { const a = NP[Math.max(0, i - 1)], b = NP[Math.min(8, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };   // towards the throat
  for (let i = 1; i < 8; i += 2) {   // spikes down the back of the neck
    const [x, y] = NP[i], [nx, ny] = nrm(i), hw = lerp(32, 20, i / 8) / 2;
    poly(c, [x - nx * hw - ny * 3, y - ny * hw + nx * 3, x - nx * (hw + 8) + ny * 2, y - ny * (hw + 8) - nx * 2, x - nx * hw + ny * 3, y - ny * hw - nx * 3], boneD);
  }
  taperPath(c, NP, 32, 20); c.fillStyle = fur; c.fill(); c.strokeStyle = deep; c.lineWidth = 2; c.stroke();
  if (!fl) {
    const throat = w => { c.beginPath(); for (let i = 1; i <= 8; i++) { const [x, y] = NP[i], [nx, ny] = nrm(i), hw = lerp(32, 20, i / 8) / 2 * w; if (i === 1) c.moveTo(x + nx * hw, y + ny * hw); else c.lineTo(x + nx * hw, y + ny * hw); } };
    throat(0.55); c.strokeStyle = belly; c.lineWidth = 8.5; c.stroke();
    if (heat > 0) {
      throat(0.5); c.strokeStyle = '#ff7a1a'; c.globalAlpha = ga * heat; c.lineWidth = 5; c.stroke();
      c.strokeStyle = MAGMA_HOT; c.globalAlpha = ga * heat * (0.3 + e * 0.7); c.lineWidth = 2.2; c.stroke(); c.globalAlpha = ga;
    }
  }
  // The head.
  const H = NP[8], ah = dead ? 0.95 : lerp(0.14, 0.45, e) + Math.sin(fp + 1.2) * 0.03 - atk * 0.15;
  const ja = dead ? 0.42 : lerp(0.07 + 0.08 * Math.max(0, Math.sin(G.t * 1.7 + ph)), 0.68 + Math.sin(G.t * 31) * 0.03, e) + atk * 0.35;
  c.save(); c.translate(H[0], H[1]); c.rotate(ah); c.scale(DHEAD, DHEAD);
  const horn = (pts, w, col) => { taperPath(c, pts, w, 1.5, 1.5); c.fillStyle = col; c.fill(); if (!fl) { c.strokeStyle = deep; c.lineWidth = 1.1; c.stroke(); } };
  horn([[2, -9], [-8, -21], [-22, -28], [-33, -27]], 7, boneD);   // the far horn
  poly(c, [-2, -3, -16, -10, -11, -2, -18, 4, -6, 7], F(DRAGON_MEMB[1]));   // a ragged frill behind its jaw
  const jc = Math.cos(ja), js = Math.sin(ja), JX = (x, y) => 2 + (x - 2) * jc - (y - 3) * js, JY = (x, y) => 3 + (x - 2) * js + (y - 3) * jc;   // the jaw turns about its hinge (2, 3)
  const jtx = JX(35, 1), jty = JY(35, 1);
  poly(c, [2, 2, 39, 2, jtx, jty], F('#2a0606'));   // inside its mouth
  if (heat > 0) {
    c.globalAlpha = ga * heat; poly(c, [8, 3, 37, 2.5, lerp(8, jtx, 0.9), lerp(3, jty, 0.9)], '#ff7a1a');
    c.globalAlpha = ga * heat * (0.25 + e * 0.75); poly(c, [12, 3.5, 36, 3, lerp(12, jtx, 0.85), lerp(3.5, jty, 0.75)], MAGMA_HOT); c.globalAlpha = ga;
  }
  c.save(); c.translate(2, 3); c.rotate(ja);   // the lower jaw, with teeth (and the bone showing through at the back)
  for (const x of [11, 17, 23, 29]) poly(c, [x, -1.5, x + 1.7, -6, x + 3.4, -1.5], bone);
  poly(c, [-3, -2, 33, -2, 35, 1, 29, 5, 6, 7, -3, 4], dark); if (!fl) { c.strokeStyle = deep; c.lineWidth = 1.3; c.stroke(); }
  rotPatch(c, 9, 2.5, 4.2, 2.2, 0.05, rot, fl);
  c.restore();
  const skull = [-6, -8, 0, -13, 14, -14, 24, -10, 34, -8, 41, -5, 42, -1, 38, 2, 10, 3, -4, 6];
  for (const x of [13, 19, 25, 31]) poly(c, [x, 1.5, x + 1.7, 6.5, x + 3.4, 1.5], bone);   // its teeth, and a big fang
  poly(c, [35, 1.5, 37.2, 9.5, 39.4, 1], bone);
  poly(c, skull, fur); if (!fl) { c.strokeStyle = deep; c.lineWidth = 1.6; c.stroke(); c.strokeStyle = lite; c.lineWidth = 1.4; c.beginPath(); c.moveTo(1, -12.4); c.lineTo(14, -13.4); c.lineTo(24, -9.4); c.lineTo(33.5, -7.4); c.stroke(); }
  rotPatch(c, 4, -4, 3.6, 2.6, -0.3, rot, fl);
  poly(c, [7, -12.5, 25.5, -10.5, 25, -6.5, 9, -8.6], deep);   // a heavy brow
  zEye(c, 17.5, -5.5, 2.7 + e * 0.6, z.eye, dead);
  if (!dead && !fl) circle(c, 18, -5.8, 1, '#fffbe8');
  c.fillStyle = F('#1a0808'); c.beginPath(); c.ellipse(37.5, -4.5, 1.9, 1.2, 0.3, 0, Math.PI * 2); c.fill();   // a nostril
  poly(c, [29, -8, 32.5, -16, 35.5, -7.6], bone);   // a horn on its nose
  horn([[1, -10], [-10, -24], [-25, -32], [-39, -31]], 8.5, bone);   // the near horn, with rings round it
  if (!fl) { c.strokeStyle = 'rgba(90,70,50,0.6)'; c.lineWidth = 1; c.beginPath(); for (const [x, y] of [[-4, -17], [-11, -24], [-19, -28]]) { c.moveTo(x - 2.5, y - 2.5); c.lineTo(x + 2, y + 2.5); } c.stroke(); }
  const mx = 41, my = (2 + jty) / 2;   // the mouth (the fire comes out here)
  if (!fl && !dead) {
    if (e > 0.05) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, mx - 4, my, 22 + e * 20, '255,140,40', 0.6 * e); c.restore(); }
    if (e < 0.95) vehPuffs(c, 38, -6, 3, 0.8, 12, -20, 1.6, 6.5, '70,64,60', 0.4 * (1 - e), ph);   // smoke curling out of its nostrils
  }
  c.restore();
  // where the mouth is, in the frame it was called in (for drawLavaGlows)
  const bx = H[0] + (Math.cos(ah) * mx - Math.sin(ah) * my) * DHEAD + 5, by = H[1] + (Math.sin(ah) * mx + Math.cos(ah) * my) * DHEAD + 50;
  z.drM = [-5 + Math.cos(tilt) * bx - Math.sin(tilt) * by, -50 + Math.sin(tilt) * bx + Math.cos(tilt) * by + bob];
  front(31, -42, fur, -legSw);
  wing(2, -68, dead ? 0 : f, 1, true);   // the near wing, in front
  c.restore();
}
// The hole in the dragon's side: a torn edge with green rot round it, the ribs across it, and fire burning inside.
function dragonRibs(c, x, y, rx, ry, heat, bone) {
  c.save(); c.translate(x, y);
  const edge = g => {
    c.beginPath();
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2, r = (0.8 + 0.3 * hash(i * 7.3 + 2.1)) * (i % 2 ? 1 : 0.9); if (i) c.lineTo(Math.cos(t) * (rx * r + g), Math.sin(t) * (ry * r + g)); else c.moveTo(Math.cos(t) * (rx * r + g), Math.sin(t) * (ry * r + g)); }
    c.closePath();
  };
  edge(2); c.fillStyle = 'rgba(120,170,70,0.9)'; c.fill();
  edge(0); c.fillStyle = '#2a0a08'; c.fill();
  if (heat > 0) {
    c.save(); c.clip();
    c.globalAlpha *= Math.min(1, 0.4 + heat * 0.6); c.fillStyle = '#ff7a1a'; c.beginPath(); c.ellipse(0, ry * 0.25, rx * 0.85, ry * 0.75, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = MAGMA_HOT; c.beginPath(); c.ellipse(0, ry * 0.35, rx * 0.45, ry * 0.42, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  c.strokeStyle = bone; c.lineWidth = 2.3; c.beginPath();
  for (let i = 0; i < 4; i++) { const bx = -rx * 0.62 + i * rx * 0.41; c.moveTo(bx - 1, -ry * 1.05); c.quadraticCurveTo(bx + rx * 0.3, 0, bx - 0.5, ry * 1.05); }
  c.stroke();
  c.restore();
}
// ---- Lava glowing in the dark (optional: v0.17) ------------------------------------------------------------------------
// The night darkens everything drawn before it (drawNight in js/fort.js), the lava zombies too. Called right after
// drawNight (in world space, like drawFortLights), this adds a soft orange glow round every living Magma Zombie, Magma Blob
// and Lava Golem on screen, and round the Zombie Dragon's mouth (z.drM; bigger while it breathes fire), so they glow in the
// dark. One small glow picture, made once, drawn with 'lighter': cheap even with dozens of them. Nothing in the day.
let LAVA_GLOW = null;
function lavaGlowPic() {
  if (LAVA_GLOW) return LAVA_GLOW;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,170,70,1)'); gr.addColorStop(0.35, 'rgba(255,110,30,0.45)'); gr.addColorStop(1, 'rgba(255,80,20,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (LAVA_GLOW = cv);
}
const LAVA_GLOWS = { magma: [0.06, 0.58, 0.7, 0.45], ember: [0, 0.4, 1.6, 0.55], golem: [0.05, 0.67, 0.6, 0.6] };   // [forward, up, size (all x z.h), how bright]
function drawLavaGlows(c) {
  const n = (G.night || 0) * clamp(((G.level && G.level.dark) || 0.5) * 1.6 + 0.2, 0.4, 1);   // (less where the night isn't so dark)
  if (n < 0.03) return;
  const img = lavaGlowPic(), x0 = G.camX - 150, x1 = G.camX + VW + 150;
  c.save(); c.globalCompositeOperation = 'lighter';
  for (const z of G.zombies) {
    if (z.dead || z.x < x0 || z.x > x1) continue;
    const L = LAVA_GLOWS[z.type], th = 0.85 + 0.15 * Math.sin(G.t * 4 + z.phase);
    let x, y, r, a;
    if (L) { x = z.x + z.facing * L[0] * z.h; y = z.y - L[1] * z.h; r = L[2] * z.h; a = L[3]; }
    else if (z.T.body === 'dragon' && z.drM) { const s = z.h / 110, b = z.drB || 0; x = z.x + z.facing * z.drM[0] * s; y = z.y + z.drM[1] * s; r = (45 + b * 55) * s; a = 0.35 + b * 0.55; }
    else continue;
    c.globalAlpha = Math.min(1, a * n * th);
    c.drawImage(img, x - r, y - r, r * 2, r * 2);
  }
  c.restore();
}

// ---- v0.18 THE DAM (stats in ZTYPES, js/zombies.js) -----------------------------------------------------------------------
//   Zombie Hippo   the Dam's big one: a huge rotten river hippo with a mouth that opens WIDE
//   King Croc      the Dam's boss: the gator body (drawGator in js/bosses.js) with a crown, battle scars and river weed
//   (the Zombie Diver is a humanoid with gear: js/specials.js)
// Colours made from a hippo's hide and pink colours, once per pair.
const HIPPO_COLS = {};
const hippoCols = (skin, pink) => HIPPO_COLS[skin + pink] || (HIPPO_COLS[skin + pink] = { deep: shade(skin, -0.45), lite: shade(skin, 0.35), pinkDk: shade(pink, -0.3) });
const HIPPO_WEED = [[-46, -68, 16], [-30, -71, 22], [-14, -71, 13], [4, -70, 19]];   // strands of river weed over its back: [x, top, length]
// The Zombie Hippo: about 140 wide (its tail at x -72, its snout at x +74) and 80 tall (facing right, feet at (0, 0)).
// A barrel of a body (grey-purple hide, k.fur and k.dark) on four short stumpy legs, a massive head with a huge boxy snout,
// little ears, its eyes (z.eye, glowing) and nostrils up on bumps, pinkish patches on its belly and round its mouth (k.two),
// green rot with stitches, a hole in its side with the ribs showing, a stitched gash, river weed hanging off its back with a
// lily pad on top, and water dripping off its chin. A slow heavy walk (z.walkT): the body rolls and the head nods.
// atk 0..1 = the mouth gapes WIDE (the upper head tips back, the lower jaw drops): big tusks, teeth and a tongue.
// Dead: legs stiff, mouth hanging open, tongue out (drawAnimal tips it over). Light comes from the top left.
function drawHippo(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, F = col => (fl ? '#ffffff' : col), K = hippoCols(z.skin, z.shirt), ga = c.globalAlpha;
  const hide = k.fur, far = k.dark, pink = k.two, deep = F(K.deep), pinkDk = F(K.pinkDk), rot = 'rgba(120,170,70,0.85)';
  const ivory = F('#f2e8d0'), ivoryDk = F('#b8a888'), gum = F('#5a1a26'), tongue = F('#d06a7a'), nail = F('#d8ccb4');
  const w = dead ? 0 : z.walkT * 0.9, ph = z.phase || 0;
  const bob = dead ? 0 : -Math.abs(Math.sin(w)) * 1.6;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); c.translate(0, bob); c.rotate((dead ? 0 : Math.sin(w) * 0.02) - atk * 0.05);   // (it rears a little as it gapes)
  // A short stumpy leg from the hip (x, -28) to the ground, with a round foot and toenails; it swings and lifts a little.
  const leg = (x, p, col) => {
    const s = dead ? 0 : Math.sin(w + p), lift = dead ? 0 : Math.max(0, Math.cos(w + p)) * 4, L = 28 - bob - lift;
    c.save(); c.translate(x, -28); c.rotate(-s * 0.18);
    fillRR(c, -9.5, -6, 19, L + 2, 8, col);
    c.fillStyle = col; c.beginPath(); c.ellipse(1.5, L - 3.5, 11.5, 4.5, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = nail; c.beginPath();
    for (let i = 0; i < 3; i++) { const nx = 4 + i * 3.6; c.moveTo(nx + 1.6, L - 2.2); c.ellipse(nx, L - 2.2, 1.6, 2, 0, Math.PI, 0, true); }
    c.fill();
    c.restore();
  };
  leg(-38, Math.PI, far); leg(16, 0, far);   // the far legs
  // the little tail, with a tuft (it flicks)
  const tf = dead ? 0 : Math.sin(G.t * 4 + ph) * 3;
  c.strokeStyle = far; c.lineWidth = 3.2; c.beginPath(); c.moveTo(-64, -54); c.quadraticCurveTo(-71, -52, -72 + tf * 0.4, -44); c.stroke();
  c.fillStyle = deep; c.beginPath(); c.ellipse(-72 + tf * 0.4, -41.5, 2.4, 4, 0.2, 0, Math.PI * 2); c.fill();
  // the body: a rump, a big barrel and a heavy shoulder
  const ell = (x, y, rx, ry, r = 0) => { c.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); c.ellipse(x, y, rx, ry, r, 0, Math.PI * 2); };
  const body = () => { c.beginPath(); ell(-44, -46, 22, 24); ell(-14, -44, 50, 27); ell(14, -46, 26, 26); };
  body(); c.fillStyle = hide; c.fill();
  if (!fl) {
    c.save(); body(); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.26)'; c.beginPath(); c.ellipse(-14, -18, 64, 11, 0, 0, Math.PI * 2); c.fill();   // darker underneath
    c.fillStyle = pink; c.beginPath(); c.ellipse(-22, -23, 20, 5, 0.05, 0, Math.PI * 2); c.moveTo(13, -25); c.ellipse(4, -25, 9, 4, -0.1, 0, Math.PI * 2); c.moveTo(-41, -27); c.ellipse(-44, -27, 3, 2.4, 0, 0, Math.PI * 2); c.fill();   // pink belly patches
    c.strokeStyle = K.lite; c.globalAlpha = ga * 0.45; c.lineWidth = 2.5;   // a light rim along the top, so it shows at night
    c.beginPath(); c.ellipse(-14, -44, 49, 26, 0, Math.PI * 1.15, Math.PI * 1.75); c.stroke(); c.globalAlpha = ga;
    c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 1.4; c.beginPath();   // folds of fat behind its shoulder
    c.moveTo(-6, -58); c.quadraticCurveTo(-10, -44, -5, -30); c.moveTo(-1, -60); c.quadraticCurveTo(-4, -48, 0, -36); c.stroke();
    c.restore();
    ribHole(c, -24, -45, 11, 8, 0.05, fl);
    rotPatch(c, -48, -57, 6, 4.5, -0.3, rot, fl);
    rotPatch(c, 18, -58, 5, 3.6, 0.25, rot, fl);
    c.strokeStyle = 'rgba(30,14,20,0.85)'; c.lineWidth = 1.1; c.beginPath();   // a long stitched gash across its rump
    c.moveTo(-56, -40); c.quadraticCurveTo(-46, -34, -38, -38);
    for (let i = 0; i < 4; i++) { const x = -54 + i * 5, y = -38.5 + Math.sin(i * 0.9) * 1.6; c.moveTo(x - 1.5, y - 2); c.lineTo(x + 1.5, y + 2); }
    c.stroke();
    // river weed draped over its back (swaying), and a lily pad stuck on top
    const sw = dead ? 0 : Math.sin(G.t * 1.6 + ph);
    c.lineWidth = 2.2;
    for (let j = 0; j < 2; j++) {
      c.strokeStyle = j ? '#6a9a3a' : '#3e6e2a'; c.beginPath();
      for (let i = j; i < HIPPO_WEED.length; i += 2) {
        const [x, y, len] = HIPPO_WEED[i];
        c.moveTo(x + 4, y - 1); c.quadraticCurveTo(x - 2 + sw, y + len * 0.5, x - 1 + sw * 2, y + len);
        c.moveTo(x + 4, y - 1); c.quadraticCurveTo(x + 6 + sw, y + len * 0.4, x + 3 + sw * 1.6, y + len * 0.7);
      }
      c.stroke();
    }
    c.fillStyle = '#4e8a34'; c.beginPath(); c.ellipse(-22, -71.5, 9, 3, -0.05, 0.25, Math.PI * 2 - 0.05); c.lineTo(-22, -71.5); c.fill();   // the lily pad
    c.fillStyle = '#f2a0c0'; circle(c, -24, -74, 2.2); circle(c, -24, -74, 1, '#ffe88a');   // with a little flower
  }
  leg(-46, 0, hide); leg(24, Math.PI, hide);   // the near legs
  // The head: pivots at the back of its jaw (x 32, y -42). The lower jaw drops and the upper head tips back as it gapes.
  const nod = dead ? 0.12 : Math.sin(w * 2 + 0.6) * 0.03, gape = dead ? 0.22 : atk, ua = gape * 0.72, la = gape * 0.42 + (dead ? 0.1 : 0);
  c.save(); c.translate(32, -42); c.rotate(nod); c.scale(1.08, 1.08);
  const cu = Math.cos(-ua), su = Math.sin(-ua), cl = Math.cos(la), sl = Math.sin(la);
  if (gape > 0.03) {   // inside the mouth, between the jaws, and the tongue
    c.fillStyle = gum; c.beginPath(); c.moveTo(-2, 2);
    c.lineTo(40 * cu - 1 * su, 40 * su + 1 * cu); c.lineTo(44 * cu - 4 * su, 44 * su + 4 * cu);
    c.lineTo(44 * cl - 4 * sl, 44 * sl + 4 * cl); c.lineTo(38 * cl - 2 * sl, 38 * sl + 2 * cl); c.closePath(); c.fill();
  }
  // the lower jaw: a heavy chin with a pink lip, teeth along it and (drawn last, over the upper lip) two big tusks
  c.save(); c.rotate(la);
  if (gape > 0.03) { c.fillStyle = tongue; c.beginPath(); c.ellipse(18, 1, 14, 3.4 + gape * 1.5, -0.04, 0, Math.PI * 2); c.fill(); }
  fillRR(c, -2, -1, 46, 17, 8, hide);
  c.fillStyle = pink; c.beginPath(); c.ellipse(28, 0.5, 16, 3.2, 0, 0, Math.PI * 2); c.fill();
  if (!fl) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(20, 14, 22, 3.2, 0, 0, Math.PI * 2); c.fill(); }
  if (dead) fillRR(c, 30, 1, 7, 10, 3, tongue);   // tongue lolling out
  c.restore();
  // the upper head: a big round skull, a huge boxy snout, an ear, the eye and the nostrils on bumps, a pink upper lip
  c.save(); c.rotate(-ua);
  c.fillStyle = far; c.beginPath(); c.ellipse(-5, -25, 4.4, 2.6, -0.5, 0, Math.PI * 2); c.fill();   // the far ear
  fillRR(c, -14, -25, 34, 31, 13, hide);   // the skull
  fillRR(c, 6, -20, 37, 23, 10, hide);     // the snout
  circle(c, 34, -18.5, 6, hide);           // the nostril bump
  circle(c, 11, -24, 6.8, hide);           // the eye bump
  if (!fl) {
    c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, -23); c.quadraticCurveTo(2, -29, 6, -26); c.moveTo(16, -21); c.lineTo(28, -21); c.stroke();   // light on top
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(20, -16); c.quadraticCurveTo(22, -10, 20, -4); c.moveTo(24, -17); c.quadraticCurveTo(26, -11, 24, -5); c.stroke();   // wrinkles
    rotPatch(c, -4, -8, 5, 3.8, 0.3, rot, fl);
  }
  c.fillStyle = pink; c.beginPath(); c.ellipse(27, 1, 16, 4, 0, 0, Math.PI * 2); c.fill();   // the pink upper lip
  if (!fl) { c.fillStyle = pinkDk; c.beginPath(); c.ellipse(36, -3, 3, 2, 0, 0, Math.PI * 2); c.fill(); }   // a whisker spot
  c.fillStyle = ivory; c.beginPath();   // upper teeth hanging down (they show when it gapes)
  for (const [x, l] of [[37, 7], [30, 5], [22, 4.5]]) { c.moveTo(x - 2.2, 3); c.lineTo(x + 2.2, 3); c.lineTo(x + 0.5, 3 + l); c.closePath(); }
  c.fill();
  c.fillStyle = deep; c.beginPath(); c.ellipse(36.5, -21.5, 2.2, 1.2, -0.3, 0, Math.PI * 2); c.fill();   // the nostril
  c.fillStyle = far; c.beginPath(); c.ellipse(-1, -27, 4.6, 2.8, -0.6, 0, Math.PI * 2); c.fill();   // the near ear
  c.fillStyle = pinkDk; c.beginPath(); c.ellipse(-1, -27, 2.4, 1.3, -0.6, 0, Math.PI * 2); c.fill();
  poly(c, [4, -29, 17, -28, 18, -25, 5, -25.5], deep);   // a grumpy brow
  zEye(c, 12, -23.6, 2.4, z.eye, dead);
  c.restore();
  // the lower tusks, curving up in front of the upper lip, and little front teeth
  c.save(); c.rotate(la);
  const tusk = (x, s, col) => { taperPath(c, [[x, 4], [x + 1.5 * s, -4 * s], [x + 4.5 * s, -10 * s], [x + 8.5 * s, -13.5 * s]], 5.2 * s, 1.4 * s, 1); c.fillStyle = col; c.fill(); c.strokeStyle = ivoryDk; c.lineWidth = 0.9; c.stroke(); };
  tusk(27, 0.8, ivoryDk); tusk(34, 1, ivory);
  c.fillStyle = ivory; c.beginPath(); c.moveTo(40, 0); c.lineTo(45, -0.6); c.lineTo(45.5, 2.2); c.lineTo(40, 2.6); c.fill();   // a front tooth sticking forward
  c.restore();
  if (!dead && !fl) {   // water dripping off its chin
    const d = (G.t * 0.9 + ph) % 1, dy = 16 + d * d * 30;
    c.globalAlpha = ga * (1 - d) * 0.8; circle(c, 22, dy, 1.7, '#9ad6f0'); c.globalAlpha = ga;
  }
  c.restore();
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
// King Croc (ZTYPES.kingcroc, the Dam's boss) is drawn by drawGator (js/bosses.js), which calls these two for his extra bits.
// In the gator's body frame (facing right, feet at (0, 0), BASE_H 64 tall), after the body: old battle scars (three pale
// claw marks on his flank, a stitched gash on his rump) and river weed hanging off his back and tail, swaying with the tail.
const CROC_WEED = [[-54, -48, 14], [-36, -52, 21], [-12, -54, 12], [14, -53, 18], [34, -50, 11]];   // [x, top, length]
function kingCrocBody(c, z, fl, sway) {
  if (fl) return;
  c.lineCap = 'round';
  c.strokeStyle = '#d4a08e'; c.lineWidth = 2.4; c.beginPath();   // claw marks (something big once got him)
  for (let i = 0; i < 3; i++) { c.moveTo(4 + i * 7, -46 + i * 1.5); c.lineTo(20 + i * 7, -31 + i * 1.5); }
  c.moveTo(-60, -38); c.quadraticCurveTo(-54, -28, -44, -24);   // the gash on his rump...
  c.stroke();
  c.strokeStyle = 'rgba(20,12,16,0.85)'; c.lineWidth = 1; c.beginPath();   // ...stitched up
  for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4, x = lerp(-60, -44, u) - Math.sin(u * Math.PI) * 2, y = lerp(-38, -24, Math.sqrt(u)); c.moveTo(x - 2.2, y + 1.4); c.lineTo(x + 2.2, y - 1.4); }
  c.stroke();
  const s = Math.sin(G.t * 1.7 + z.phase) * 2;   // river weed
  c.lineWidth = 2.4;
  for (let j = 0; j < 2; j++) {
    c.strokeStyle = j ? '#7aaa44' : '#3e6e2a'; c.beginPath();
    for (let i = j; i < CROC_WEED.length; i += 2) {
      const [x, y, len] = CROC_WEED[i];
      c.moveTo(x, y); c.quadraticCurveTo(x - 4 + s, y + len * 0.55, x - 2 + s * 1.5, y + len);
      c.moveTo(x + 1, y); c.quadraticCurveTo(x + 4 + s, y + len * 0.4, x + 2 + s, y + len * 0.65);
    }
    if (j) { const ty = -34.5 + sway * 4; c.moveTo(-100, ty); c.quadraticCurveTo(-104 + s, ty + 10, -102 + s * 1.5, ty + 19); c.moveTo(-128, ty + 8 + sway * 1.5); c.quadraticCurveTo(-131 + s, ty + 15, -129 + s * 1.2, ty + 22); }   // and some on his tail
    c.stroke();
  }
  c.lineCap = 'butt';
}
// In the upper jaw's frame (drawGator; the snout points along +x, the top of his head is at y -14): a gold tooth, a scar
// across his snout, and a big gold crown with gems on top of his head (behind his eye; it tips back as his jaws open).
function kingCrocHead(c, z, fl) {
  const W = fl ? '#ffffff' : null;
  if (!fl) {
    poly(c, [32, 1, 35, 7, 38, 1], '#ffd23a');   // a gold tooth
    c.strokeStyle = '#d4a08e'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(39, -11.5); c.lineTo(46, -0.5); c.stroke(); c.lineCap = 'butt';
    c.strokeStyle = 'rgba(20,12,16,0.85)'; c.lineWidth = 1; c.beginPath(); for (const u of [0.25, 0.55, 0.85]) { const x = 39 + u * 7, y = -11.5 + u * 11; c.moveTo(x - 2.2, y - 0.6); c.lineTo(x + 2, y + 1.2); } c.stroke();
  }
  c.save(); c.translate(1, -13); c.rotate(-0.16 + (z.dead ? 0.5 : Math.sin(z.walkT * 1.2) * 0.04)); c.scale(1.15, 1.15);   // (a dead king's crown slips)
  c.beginPath(); c.moveTo(-10, 0); c.lineTo(-11, -14); c.lineTo(-5.5, -7); c.lineTo(0, -17); c.lineTo(5.5, -7); c.lineTo(11, -14); c.lineTo(10, 0); c.closePath();
  c.fillStyle = W || '#f2c21b'; c.fill();
  if (!fl) { c.strokeStyle = '#8a5a0a'; c.lineWidth = 1.1; c.lineJoin = 'round'; c.stroke(); c.lineJoin = 'miter'; }
  fillRR(c, -11, -5, 22, 6, 1.5, W || '#ffd84a');   // the band
  c.fillStyle = W || '#ffe88a'; c.beginPath(); c.arc(-11, -14.5, 1.8, 0, Math.PI * 2); c.moveTo(1.8, -17.5); c.arc(0, -17.5, 1.8, 0, Math.PI * 2); c.moveTo(12.8, -14.5); c.arc(11, -14.5, 1.8, 0, Math.PI * 2); c.fill();   // balls on the points
  if (!fl) {
    c.strokeStyle = '#8a5a0a'; c.lineWidth = 0.9; c.strokeRect(-11, -5, 22, 6);
    circle(c, 0, -2, 2.2, '#e8283a'); circle(c, -6.5, -2, 1.5, '#2a7ae8'); circle(c, 6.5, -2, 1.5, '#2ac85a');   // gems
    circle(c, 0, -9.5, 1.8, '#e8283a');
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(-9.5, -4.2, 6, 1); circle(c, -0.6, -2.7, 0.7); circle(c, -0.5, -10.1, 0.6);   // shine
  }
  c.restore();
}

// ---- v0.19 OIL RIG AT SEA (stats in ZTYPES, js/zombies.js) ---------------------------------------------------------------
//   Zombie Boat    a rusty old fishing motorboat crammed with zombies; it stops at the ladder and drops its bow ramp
//   Zombie Shark   its fin cuts through the water, it LEAPS out of the sea onto the deck, then flops about up there
//   The Kraken     the Oil Rig's boss: a giant rotten zombie squid rising out of the sea; drawKrakenTentacle = its slam
//   (the Deep-Sea Diver is a humanoid with gear: js/specials.js)
// A smooth closed outline through n points (flat [x, y, x, y, ...]): curves through the midpoints, the points pull it.
function seaLoop(c, P, n) {
  c.beginPath(); c.moveTo((P[2 * n - 2] + P[0]) / 2, (P[2 * n - 1] + P[1]) / 2);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; c.quadraticCurveTo(P[2 * i], P[2 * i + 1], (P[2 * i] + P[2 * j]) / 2, (P[2 * i + 1] + P[2 * j + 1]) / 2); }
  c.closePath();
}
const SEA_FOAM = 'rgba(236,246,252,0.9)', SEA_DROP = '#a8dcf4';

// ---- Zombie Shark ----
// Facing right, belly at (0, 0), about 34 tall (to the top of its dorsal fin) and 78 long (tail fin x -42, snout x +37).
// Its body is built along a bendy spine of 10 points (tail to snout), so one outline does the swimming wave, the leap's
// arch and the funny flop. Grey hide (k.fur) with a pale belly (k.two), a torn dorsal fin, a notched tail, a hole in its
// side with the ribs showing, glowing eyes (z.eye) and LOTS of teeth.
//   swimming (in the sea): a wave runs down its body and the tail sweeps. In the sea it's drawn 20 px lower (SHARK_SINK)
//     so only the fin and its back show: a little bow wave of foam where the fin cuts the water.
//   in the air (!z.onGround): LEAPING, arched, nose up as it rises and down as it falls (z.vy), jaws open, water dripping off.
//   on the deck (not inSea(z), js/fort.js; elsewhere: not onSlope): FLOPPING about: it bends into a U, then an arch, again and again,
//     slapping its tail, gasping, googly eyes rolling, a puddle under it and drops flying off.
//   atk = a bite (the jaws snap open). Dead: belly up, eyes X'd (drawAnimal should NOT tip it over).
const SHARK_SINK = 20;   // how much lower it's drawn while it swims (only for the foam at the fin; the caller moves it down)
const SHARK_TOP = [2.4, 4, 6, 8, 9.6, 10.6, 11, 10.4, 8.4, 4.6], SHARK_BOT = [2, 3.2, 4.8, 6.6, 8.2, 9.2, 9.4, 8.6, 6.8, 3.6];
const SHK_X = new Float64Array(10), SHK_Y = new Float64Array(10), SHK_A = new Float64Array(10), SHK_O = new Float64Array(42), SHK_B = new Float64Array(30);
const SHARK_COLS = {};
const sharkCols = (skin, belly) => SHARK_COLS[skin + belly] || (SHARK_COLS[skin + belly] = { deep: shade(skin, -0.42), lite: shade(skin, 0.4), bellyDk: shade(belly, -0.22) });
function drawShark(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, F = col => (fl ? '#ffffff' : col), ph = z.phase || 0, ga = c.globalAlpha, K = sharkCols(z.skin, z.shirt);
  const wet = G.level && G.level.sea && typeof inSea === 'function' ? inSea(z) : onSlope(z.x);   // (in the sea: the same test as its sink, js/fort.js)
  const air = !z.onGround && !dead, deck = !air && !dead && !wet, swim = !air && !dead && !deck;
  const hide = k.fur, belly = k.two, deep = F(K.deep), T = G.t * 7.5 + ph, flop = deck ? Math.sin(T) : 0;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.save();
  if (dead) { c.translate(0, -11); c.scale(1, -1); c.translate(0, 11); }   // belly up
  else if (air) {   // nose up as it leaps, down as it falls
    c.translate(0, -11); c.rotate(clamp(Math.atan2(z.vy || 0, Math.max(160, Math.abs(z.vx || 0))), -1, 1)); c.translate(0, 11);
  } else if (deck) {   // flop: a little hop and a wobble each time it slaps down
    c.translate(0, -Math.abs(Math.sin(T)) * 4); c.translate(0, -8); c.rotate(Math.sin(T * 0.5 + 1) * 0.16); c.translate(0, 8);
  }
  // the spine, tail (0) to snout (9)
  for (let i = 0; i < 10; i++) {
    const u = i / 9; let y = -11;
    if (deck) y -= flop > 0 ? flop * 17 * (2 * u - 1) * (2 * u - 1) : -flop * 13 * (1 - (2 * u - 1) * (2 * u - 1));   // a U, then an arch
    else if (air) y -= 5 * Math.sin(Math.PI * u) - 3;   // arched (the middle up)
    else if (swim) y += Math.sin(z.walkT * 1.1 - u * 2.6) * 2.8 * (1 - u) * (1 - u);   // a wave down to the tail
    SHK_X[i] = -27 + i * 6.6; SHK_Y[i] = y;
  }
  for (let i = 0; i < 10; i++) { const a = Math.max(0, i - 1), b = Math.min(9, i + 1); SHK_A[i] = Math.atan2(SHK_Y[b] - SHK_Y[a], SHK_X[b] - SHK_X[a]); }
  // a place on the spine (f = 0..9, between the points) and its angle: the frame the fins and the face are drawn in
  const at = f => {
    const i = Math.min(8, Math.floor(f)), u = f - i;
    c.translate(lerp(SHK_X[i], SHK_X[i + 1], u), lerp(SHK_Y[i], SHK_Y[i + 1], u)); c.rotate(lerp(SHK_A[i], SHK_A[i + 1], u));
  };
  const tailA = dead ? 0.1 : deck ? Math.sin(T + 0.6) * 0.75 : air ? Math.sin(G.t * 15 + ph) * 0.3 : Math.sin(z.walkT * 1.1 - 2.6) * 0.38;
  if (deck && !fl) { c.fillStyle = 'rgba(130,200,240,0.35)'; c.beginPath(); c.ellipse(0, 0.5, 38, 3.2, 0, 0, Math.PI * 2); c.fill(); }   // a puddle round it
  // the tail fin (a long top lobe with a torn notch, a short bottom one), swishing
  c.save(); at(0); c.rotate(tailA);
  c.beginPath(); c.moveTo(3, -2.6); c.quadraticCurveTo(-5, -6, -15.5, -18); c.lineTo(-13, -11.5); c.lineTo(-15, -10); c.lineTo(-9.5, -4.5);
  c.lineTo(-7.5, -0.5); c.lineTo(-13, 9); c.quadraticCurveTo(-6, 6, 3, 2.4); c.closePath(); c.fillStyle = hide; c.fill();
  if (!fl) { c.strokeStyle = K.lite; c.globalAlpha = ga * 0.5; c.lineWidth = 1.2; c.beginPath(); c.moveTo(1, -3); c.quadraticCurveTo(-6, -7, -14.5, -16.5); c.stroke(); c.globalAlpha = ga; }
  c.restore();
  // the little second dorsal fin and the big torn one (drawn before the body, so their roots tuck under it)
  c.save(); at(1.6); poly(c, [3, -SHARK_TOP[2] + 1, -4.5, -SHARK_TOP[2] - 4.5, -3.5, -SHARK_TOP[2] + 1], hide); c.restore();
  c.save(); at(5.1);
  const ft = -10.6;
  c.beginPath(); c.moveTo(8, ft + 2); c.quadraticCurveTo(2.5, ft - 9, -7.5, ft - 15.5); c.lineTo(-5, ft - 10); c.lineTo(-2.4, ft - 10.2); c.lineTo(-3.8, ft - 6.6);
  c.lineTo(-6.6, ft - 5); c.lineTo(-8.5, ft + 2); c.closePath(); c.fillStyle = hide; c.fill();
  if (!fl) {
    c.strokeStyle = K.lite; c.globalAlpha = ga * 0.6; c.lineWidth = 1.4; c.beginPath(); c.moveTo(7, ft + 0.5); c.quadraticCurveTo(2, ft - 8.5, -6.8, ft - 14.6); c.stroke(); c.globalAlpha = ga;   // a light leading edge (it shows at night)
    if (swim) {   // foam where the fin cuts the water (in the sea it's drawn SHARK_SINK lower: the water is at y -SHARK_SINK)
      c.restore(); c.save();
      const wy = -SHARK_SINK, fx = SHK_X[5] + 7, sp = 0.6 + 0.4 * Math.sin(G.t * 9 + ph);
      c.fillStyle = SEA_FOAM; c.beginPath(); c.moveTo(fx - 4, wy); c.quadraticCurveTo(fx + 4, wy - 4 * sp, fx + 10, wy - 0.5); c.quadraticCurveTo(fx + 3, wy + 1.5, fx - 4, wy); c.fill();
      c.beginPath(); c.ellipse(fx - 14, wy + 0.3, 12, 1.3, 0, 0, Math.PI * 2); c.fill();
    }
  }
  c.restore();
  // the body: one smooth outline round the spine (top side, round the snout, belly side)
  for (let i = 0; i < 10; i++) {
    const s = Math.sin(SHK_A[i]), co = Math.cos(SHK_A[i]);
    SHK_O[2 * i] = SHK_X[i] + s * SHARK_TOP[i]; SHK_O[2 * i + 1] = SHK_Y[i] - co * SHARK_TOP[i];
    SHK_O[40 - 2 * i] = SHK_X[i] - s * SHARK_BOT[i]; SHK_O[41 - 2 * i] = SHK_Y[i] + co * SHARK_BOT[i];
  }
  SHK_O[20] = SHK_X[9] + Math.cos(SHK_A[9]) * 8 - Math.sin(SHK_A[9]) * 0.5; SHK_O[21] = SHK_Y[9] + Math.sin(SHK_A[9]) * 8 + 0.5;   // the nose
  seaLoop(c, SHK_O, 21); c.fillStyle = hide; c.fill();
  // the pale belly (below a line a bit under the spine)
  let n = 0;
  for (let i = 1; i < 10; i++) { const m = i === 9 ? 1.2 : SHARK_BOT[i] * 0.2; SHK_B[n++] = SHK_X[i] - Math.sin(SHK_A[i]) * m; SHK_B[n++] = SHK_Y[i] + Math.cos(SHK_A[i]) * m; }
  for (let i = 9; i >= 1; i--) { SHK_B[n++] = SHK_O[40 - 2 * i]; SHK_B[n++] = SHK_O[41 - 2 * i]; }
  seaLoop(c, SHK_B, 18); c.fillStyle = belly; c.fill();
  if (!fl) {
    c.strokeStyle = K.lite; c.globalAlpha = ga * 0.45; c.lineWidth = 1.6; c.beginPath(); c.moveTo(SHK_O[6], SHK_O[7]);   // a light line along its back
    for (let i = 4; i < 9; i++) c.lineTo(SHK_O[2 * i], SHK_O[2 * i + 1]);
    c.stroke(); c.globalAlpha = ga;
    // a hole in its side with the ribs showing (no clip: cheap, there can be a lot of sharks)
    c.save(); at(3.6); c.translate(0, 2);
    c.fillStyle = 'rgba(96,140,64,0.9)'; poly(c, [-7.4, -1, -5, -4.6, -1, -3.6, 2.4, -5, 6.8, -2.4, 7.2, 1.6, 3.6, 4.6, -1.4, 3.6, -5.4, 4.4]);   // a ragged hole...
    c.fillStyle = '#2a0c10'; poly(c, [-6, -0.8, -4.2, -3.4, -0.8, -2.6, 2.2, -3.8, 5.6, -1.8, 5.8, 1.2, 3, 3.4, -1.2, 2.6, -4.6, 3.2]);
    c.fillStyle = '#6a2228'; c.beginPath(); c.ellipse(0.5, -1.2, 4, 1.4, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#ece2c8'; c.lineWidth = 1.1; c.beginPath();   // ...with the ribs across it
    for (let i = 0; i < 4; i++) { const x = -4.2 + i * 2.8; c.moveTo(x, -2.8 + (i === 3 ? 0.6 : 0)); c.quadraticCurveTo(x + 1.6, 0, x + 0.2, 3); }
    c.stroke(); c.restore();
    c.save(); at(6.2);   // the gills
    c.strokeStyle = deep; c.lineWidth = 1.1; c.beginPath();
    for (let i = 0; i < 3; i++) { c.moveTo(-3 + i * 2.6, -5); c.quadraticCurveTo(-1.6 + i * 2.6, -1, -3 + i * 2.6, 3); }
    c.stroke(); c.restore();
    c.strokeStyle = 'rgba(230,220,200,0.75)'; c.lineWidth = 1.2; c.save(); at(2.4); c.beginPath(); c.moveTo(-3, -7.5); c.lineTo(4, -5); c.stroke();   // an old bite scar, stitched
    c.strokeStyle = 'rgba(20,12,16,0.8)'; c.lineWidth = 0.8; c.beginPath(); for (let i = 0; i < 3; i++) { const x = -2 + i * 2.6, y = -7.2 + i * 0.85; c.moveTo(x - 0.6, y - 1.6); c.lineTo(x + 0.6, y + 1.6); } c.stroke(); c.restore();
  }
  // the near pectoral fin, flapping
  c.save(); at(6.4); c.translate(-1, 6); c.rotate(dead ? 0.2 : deck ? Math.sin(T * 2) * 0.5 : Math.sin(G.t * 3 + ph) * 0.12);
  poly(c, [4, -1, -5, -0.5, -12, 8, -9, 8.5, -2, 4], deep); c.restore();
  // the face, in the head's frame: the mouth under the snout (the lower jaw drops), teeth, the eye and a brow
  const gape = dead ? 0.3 : deck ? 0.25 + 0.35 * Math.max(0, Math.sin(T * 1.6)) : Math.max(atk, air ? 0.5 : 0);
  c.save(); at(8.1);
  const ja = gape * 0.75, cj = Math.cos(ja), sj = Math.sin(ja), hx = -6, hy = 3.2;   // the jaw's hinge
  const jaw = (x, y) => [hx + (x - hx) * cj - (y - hy) * sj, hy + (x - hx) * sj + (y - hy) * cj];
  if (gape > 0.04) {   // inside the mouth
    const [ax, ay] = jaw(10, 3.4);
    c.fillStyle = F('#4a0f1c'); c.beginPath(); c.moveTo(hx, hy); c.lineTo(11, 2.6); c.lineTo(ax, ay); c.closePath(); c.fill();
  }
  c.save(); c.translate(hx, hy); c.rotate(ja); c.translate(-hx, -hy);   // the lower jaw
  c.fillStyle = belly; c.beginPath(); c.moveTo(hx - 1, 3); c.lineTo(10, 3.2); c.quadraticCurveTo(8, 6.6, 0, 7.4); c.quadraticCurveTo(-5, 7.2, hx - 1, 5); c.closePath(); c.fill();
  if (!fl) { c.fillStyle = '#f6f2e4'; c.beginPath(); for (let i = 0; i < 5; i++) { const x = -3 + i * 2.5; c.moveTo(x - 1, 3.3); c.lineTo(x + 1, 3.3); c.lineTo(x, 0.6 - (i % 2) * 0.6); } c.fill(); }   // bottom teeth
  c.restore();
  if (!fl) {
    c.strokeStyle = '#2a0f14'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx, hy); c.lineTo(11, 2.6); c.stroke();   // the upper lip line
    c.fillStyle = '#f6f2e4'; c.beginPath();   // top teeth: lots of them
    for (let i = 0; i < 7; i++) { const x = -4.5 + i * 2.25, l = 2.4 + (i % 2) * 0.9 + gape * 1.2; c.moveTo(x - 1.1, 2.9 - i * 0.05); c.lineTo(x + 1.1, 2.8 - i * 0.05); c.lineTo(x, 2.9 + l); }
    c.fill();
    c.fillStyle = deep; c.beginPath(); c.ellipse(9.5, -1.2, 1, 0.6, 0.3, 0, Math.PI * 2); c.fill();   // a nostril
  }
  const ex = 1.5, ey = -4.2;
  if (deck && !fl) {   // googly: a big pale eye with its glowing pupil rolling round, and a worried brow
    circle(c, ex, ey, 3.3, '#f4f0e0');
    c.globalAlpha = ga * 0.45; circle(c, ex + Math.cos(G.t * 13 + ph) * 1.3, ey + Math.sin(G.t * 13 + ph) * 1.3, 2.6, z.eye); c.globalAlpha = ga;
    circle(c, ex + Math.cos(G.t * 13 + ph) * 1.3, ey + Math.sin(G.t * 13 + ph) * 1.3, 1.4, z.eye);
    c.strokeStyle = '#1a1a20'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(ex - 3.5, ey - 4.6); c.lineTo(ex + 3, ey - 6); c.stroke();
  } else {
    zEye(c, ex, ey, 1.9, z.eye, dead);
    if (!dead) poly(c, [ex - 3.5, ey - 4.2, ex + 4.5, ey - 2.2, ex + 4, ey - 1, ex - 3, ey - 2.6], deep);   // an angry brow
  }
  c.restore();
  // water: drops trailing off it as it leaps, or flying off it as it flops
  if ((air || deck) && !fl) {
    c.fillStyle = SEA_DROP;
    for (let i = 0; i < 3; i++) {
      const u = (G.t * (air ? 2.6 : 1.8) + i / 3 + ph) % 1;
      if (air) circle(c, SHK_X[0] - 6 - u * 10 + i * 3, SHK_Y[0] + 4 + u * u * 22, 1.6 * (1 - u * 0.5));
      else circle(c, (i - 1) * 22 + u * (i - 1) * 8, -14 - u * 16 + u * u * 20, 1.3 * (1 - u * 0.4));
    }
  }
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// ---- Zombie Boat ----
// About 170 wide (the outboard motor at x -92, the bow at x +82; the ramp reaches x +114 when it's down) and 60 tall, with
// (0, 0) on the WATERLINE: the hull goes about 10 below it (cut off at the water, with a dark shape under it) and the
// wheelhouse roof is at y -60, the flag on its mast up to y -84. A rusty old fishing motorboat in faded teal with a
// wooden rail (k.fur, k.dark), old tyres hung on its side as bumpers, a little wheelhouse (k.two) with a zombie captain at
// the wheel, a tattered black rag of a flag with a crude skull painted on it (no real flag), and an outboard motor at the
// back. Zombies crammed in front of the wheelhouse (and one at the back) wave their arms: one fewer for every zombie it
// has let out (z.carried of z.T.carry). Moving (z.vx): bow up, a bow wave, the motor churning foam and puffing smoke.
// pose 1 = stopped at the ladder, unloading: the bow ramp is down in the water and a zombie walks down it.
// Dead = SINKING (drawAnimal should NOT tip it over): it goes down stern first with its bow up, burning and smoking,
// with bubbles round it.
const BOAT_RIDERS = [[62, -41, 0], [45, -40, 1], [28, -41, 2], [10, -39, 3], [-63, -37, 0]];   // [x, head y, hat]: the first ones get off first
const BOAT_SKINS = ['#8fb573', '#7fa865', '#9cbf7a', '#86ad6e', '#94b878'], BOAT_SHIRTS = ['#4a6a8a', '#8a4a3a', '#5a5a4a', '#3e5a4a', '#6a4a6a'];
const BOAT_HULL = [-72, -24, -40, -25, 0, -26.5, 40, -28.5, 66, -32.5, 82, -38, 79, -21, 67, -5, 48, 6, 0, 10, -50, 10, -68, 6, -71.5, -2];
const BOAT_RED = [-71.8, -5, 66.2, -5, 67, -5, 48, 6, 0, 10, -50, 10, -68, 6, -71.5, -2];   // the red bottom paint just above the water
function drawZombieBoat(c, z, k, atk) {
  const fl = k.fl, dead = z.dead, F = col => (fl ? '#ffffff' : col), ph = z.phase || 0, ga = c.globalAlpha;
  const moving = !dead && Math.abs(z.vx || 0) > 3, unload = z.pose === 1 && !dead, carry = z.T.carry || 6;
  const left = dead ? 0 : clamp(carry - (z.carried || 0), 0, carry), riders = Math.ceil(left * BOAT_RIDERS.length / carry);
  const hull = F(dead ? '#28302e' : '#3e6a72'), hullDk = F(dead ? '#1c2220' : '#2c4e56'), wood = dead ? F('#2a2420') : k.fur, woodDk = dead ? F('#1c1816') : k.dark;
  const house = dead ? F('#3a3630') : k.two, houseDk = F(dead ? '#2a2622' : shade(z.shirt || '#c8b890', -0.3)), glass = F(dead ? '#0c0c0c' : '#1e3440');
  const rust = dead ? 'rgba(20,16,12,0.6)' : 'rgba(150,88,40,0.6)', sink = dead ? Math.min(1, z.deadT / 1.5) : 0;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (!fl) {   // the hull's dark shape under the water
    c.fillStyle = 'rgba(10,24,34,0.3)'; c.beginPath(); c.moveTo(-70, 2); c.lineTo(70, 2); c.quadraticCurveTo(50, 16, 0, 17); c.quadraticCurveTo(-55, 16, -70, 2); c.fill();
  }
  c.beginPath(); c.rect(-200, -220, 400, 223); c.clip();   // nothing below the water (the sinking wreck goes under)
  // bobbing on the waves (bow up while it speeds along); sinking: stern first, bow up
  if (dead) { c.translate(0, sink * 30); c.translate(-62, 4); c.rotate(-sink * 0.5); c.translate(62, -4); }
  else {
    c.translate(0, Math.sin(G.t * 2.3 + ph) * (moving ? 1 : 1.6) + (moving ? Math.sin(G.t * 13 + ph) * 0.7 : 0));
    c.translate(-60, 0); c.rotate(Math.sin(G.t * 1.7 + ph) * 0.025 - (moving ? 0.05 : 0)); c.translate(60, 0);
  }
  // the mast and its tattered flag (blowing back), on the wheelhouse roof
  c.strokeStyle = F('#4a4a4e'); c.lineWidth = 2; c.beginPath(); c.moveTo(-36, -60); c.lineTo(-36, -85); c.stroke();
  if (!dead) {
    const fw = (i, a) => Math.sin(G.t * (moving ? 11 : 5) + ph - i * 1.1) * a;
    c.beginPath(); c.moveTo(-36, -84);
    for (let i = 1; i <= 4; i++) c.lineTo(-36 - i * 6, -84 + fw(i, 1.6 + i * 0.4) + i * 0.6);
    for (const [i, d] of [[4, 10], [3.4, 7.5], [3, 11], [2.2, 8], [1.5, 12], [0.8, 9.5], [0, 12]]) c.lineTo(-36 - i * 6, -84 + d + fw(i, 1.6 + i * 0.4) + i * 0.6);   // the torn bottom edge
    c.closePath(); c.fillStyle = F('#22222a'); c.fill();
    if (!fl) {   // a crude skull painted on it
      const sx = -48, sy = -79 + fw(2, 2.4) + 1.2;
      circle(c, sx, sy, 2.6, '#e8e4d8'); c.fillRect(sx - 1.5, sy + 1.6, 3, 2);
      c.fillStyle = '#22222a'; c.fillRect(sx - 1.6, sy - 0.8, 1.2, 1.2); c.fillRect(sx + 0.4, sy - 0.8, 1.2, 1.2);
    }
  }
  // the wheelhouse: a slanted front, two windows, a roof with a lamp
  poly(c, [-50, -25, -50, -57, -18, -57, -12, -25], house);
  if (!fl) { c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(-50, -57, 5, 32); vehRust(c, -40, -33, 3, 2, rust, fl); vehRust(c, -22, -30, 2.5, 1.8, rust, fl); }
  fillRR(c, -54, -61, 46, 5, 2, houseDk);
  fillRR(c, -47, -52, 12, 11, 2, glass);   // the back window
  fillRR(c, -32, -52, 15, 11, 2, glass);   // the front window, with the captain behind it
  if (!dead) {
    vehHead(c, -23, -45, 5.5, F('#86ad6e'), z.eye, 0, fl, 0.3);
    fillRR(c, -29, -52.5, 12, 3, 1.2, F('#f0ece0')); fillRR(c, -20, -50.5, 6, 1.6, 0.8, F('#1a1a1e'));   // his captain's cap
  }
  if (!fl) {
    c.strokeStyle = 'rgba(200,230,255,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-45, -43); c.lineTo(-39, -50); c.moveTo(-31, -43); c.lineTo(-26, -50); c.stroke();   // shine
    c.strokeStyle = 'rgba(220,240,255,0.7)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-42, -52); c.lineTo(-40, -48); c.lineTo(-43, -45); c.moveTo(-40, -48); c.lineTo(-37, -47); c.stroke();   // a cracked pane
    const on = !dead && (G.t * 1.5 + ph) % 1 < 0.5;
    circle(c, -14, -63, 2.2, on ? '#ffb43a' : '#6a4a20');   // a lamp on the roof
    if (on) { c.globalAlpha = ga * 0.3; circle(c, -14, -63, 6, '#ffb43a'); c.globalAlpha = ga; }
  }
  // the zombies crammed on board: bodies, waving arms and heads (the hull covers their legs)
  for (let i = BOAT_RIDERS.length - riders; i < BOAT_RIDERS.length; i++) {
    const [x, y, hat] = BOAT_RIDERS[i], sk = F(BOAT_SKINS[i]), bob = Math.sin(G.t * 4 + i * 2.1 + ph) * 1.2, hy = y + bob;
    fillRR(c, x - 6, hy + 4, 12, 16, 4, F(BOAT_SHIRTS[i]));
    c.strokeStyle = sk; c.lineWidth = 3;
    for (const s of [-1, 1]) {   // both arms up, waving
      const a = -Math.PI / 2 + s * 0.55 + Math.sin(G.t * 6 + i * 1.7 + s + ph) * 0.45, ax = x + s * 4.5, ay = hy + 7;
      c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + Math.cos(a) * 12, ay + Math.sin(a) * 12); c.stroke();
      circle(c, ax + Math.cos(a) * 13, ay + Math.sin(a) * 13, 2.3, sk);
    }
    vehHead(c, x, hy, 7, sk, z.eye, 0, fl, 0.4 + 0.4 * Math.max(0, Math.sin(G.t * 5 + i)));
    if (hat === 1) { c.fillStyle = F('#c84a3a'); c.beginPath(); c.ellipse(x, hy - 3.5, 7.7, 6, 0, Math.PI, 0); c.fill(); circle(c, x - 1, hy - 10, 2.1, F('#e8e0d0')); }   // a woolly hat
    else if (hat === 2) { c.fillStyle = F('#f2c21b'); c.beginPath(); c.ellipse(x, hy - 4, 7.5, 5.8, 0, Math.PI, 0); c.fill(); poly(c, [x - 7.5, hy - 4.6, x - 11.5, hy + 1.2, x + 8, hy - 4.2], F('#d8a810')); }   // a sou'wester
    else if (hat === 3) fillRR(c, x - 7, hy - 7.5, 14, 3.4, 1.7, F('#3a4a5a'));   // a headband
  }
  // the hull
  poly(c, BOAT_HULL, hull);
  poly(c, BOAT_RED, F(dead ? '#2a1a16' : '#7a3026'));
  if (!fl) {
    c.fillStyle = 'rgba(240,236,220,0.75)'; c.beginPath(); c.moveTo(-71.8, -6.2); c.lineTo(66.2, -6.2); c.lineTo(66.8, -4.6); c.lineTo(-71.8, -4.6); c.fill();   // the boot stripe
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.moveTo(-71, -12); c.lineTo(76, -12); c.lineTo(67, -5); c.lineTo(-71.5, -5); c.fill();   // shade low on the hull
    vehRust(c, -28, -18, 4, 2.4, rust, fl); vehRust(c, 22, -20, 5, 2.6, rust, fl); vehRust(c, 58, -24, 3, 2, rust, fl);
    vehPatch(c, -8, -20, 11, 8, hullDk, fl);
    vehHoles(c, [[38, -15, 1.8], [-52, -14, 1.5], [6, -9, 1.3]], fl);
  }
  c.strokeStyle = woodDk; c.lineWidth = 2; c.beginPath(); c.moveTo(-72, -18.5); c.lineTo(0, -20.5); c.lineTo(40, -22.5); c.lineTo(66, -26.5); c.lineTo(79.5, -31); c.stroke();   // the rub rail
  c.strokeStyle = wood; c.lineWidth = 4; c.beginPath(); c.moveTo(-72.5, -25.5); c.lineTo(-40, -26.5); c.lineTo(0, -28); c.lineTo(40, -30); c.lineTo(66, -34); c.lineTo(83, -39.5); c.stroke();   // the wooden rail
  // old tyres hung over the side on ropes, as bumpers
  for (const [x, y] of [[-22, -13], [30, -16]]) {
    if (!fl) { c.strokeStyle = '#8a7a5a'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y - 6); c.lineTo(x + 1, y - 13); c.stroke(); }
    circle(c, x, y, 5.5, F('#1c1c1e')); circle(c, x, y, 2.4, hullDk);
  }
  // the outboard motor at the back (it shakes while it runs)
  c.save(); c.translate(-71, -20);
  if (dead) c.rotate(0.5); else if (moving) c.translate(Math.sin(G.t * 47) * 0.5, Math.cos(G.t * 41) * 0.4);
  fillRR(c, -5, -3, 6, 9, 1.5, F('#3a3a3e'));   // the bracket
  fillRR(c, -10, 2, 4.5, 26, 2, F('#2e3034'));  // the leg, down into the water
  fillRR(c, -15, 18, 14, 3, 1.5, F('#2e3034'));
  fillRR(c, -19, -16, 16, 15, 5, F(dead ? '#1e1e20' : '#d8d4c8'));   // the cowling
  if (!fl) {
    c.fillStyle = dead ? '#141414' : '#c83a2a'; c.fillRect(-19, -8, 16, 2.4);
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-19, -4, 16, 3);
    c.strokeStyle = '#5a5a60'; c.lineWidth = 2; c.beginPath(); c.moveTo(-4, -6); c.lineTo(7, -10); c.stroke();   // the tiller
  }
  c.restore();
  // unloading: the bow ramp down into the water, and a zombie walking down it
  if (unload) {
    c.save(); c.translate(78, -33); c.rotate(0.76 + Math.sin(G.t * 2.3 + ph) * 0.03);
    fillRR(c, 0, -3, 46, 6, 1.5, wood);
    if (!fl) { c.fillStyle = woodDk; for (let x = 6; x < 44; x += 7) c.fillRect(x, -3, 1.6, 6); c.strokeStyle = '#7a7a70'; c.lineWidth = 1; c.beginPath(); c.moveTo(-6, -12); c.lineTo(20, -3); c.stroke(); }
    if (left > 0) {   // (pose 1 ends when they're all out)
      const u = (G.t * 0.9 + ph) % 1, px = 6 + u * 30, sk = F(BOAT_SKINS[0]), sw = Math.sin(u * Math.PI * 6);
      c.save(); c.translate(px, -3); c.rotate(-0.76);
      c.strokeStyle = F('#3a3f5a'); c.lineWidth = 3.4; c.beginPath(); c.moveTo(0, -12); c.lineTo(sw * 3, 0); c.moveTo(0, -12); c.lineTo(-sw * 3, 0); c.stroke();
      fillRR(c, -5, -26, 10, 15, 3.5, F(BOAT_SHIRTS[0]));
      c.strokeStyle = sk; c.lineWidth = 3; c.beginPath(); c.moveTo(2, -22); c.lineTo(13, -21 + sw); c.stroke(); circle(c, 14, -21 + sw, 2.2, sk);   // arms out in front
      vehHead(c, 1.5, -31, 5.5, sk, z.eye, 0, fl, 0.5);
      c.restore();
    }
    c.restore();
  }
  if (!fl) {
    if (moving) {   // the bow wave, and foam churned up behind the motor, with smoke from it
      const s = 0.7 + 0.3 * Math.sin(G.t * 9 + ph);
      c.fillStyle = SEA_FOAM; c.beginPath(); c.moveTo(58, 2); c.quadraticCurveTo(76, -6 - 6 * s, 92, -10 * s); c.quadraticCurveTo(84, -1, 96, 3); c.lineTo(58, 3); c.fill();
      vehPuffs(c, 86, -6, 4, 3, 16, -10, 1.4, 2.6, '236,246,252', 0.9, ph);
      vehPuffs(c, -88, 0, 7, 2.6, -46, -6, 3, 7, '236,246,252', 0.9, ph);   // the propeller's churn
      vehPuffs(c, -90, -4, 4, 3.2, -30, -20, 1.2, 2.4, '236,246,252', 0.8, ph + 0.5);   // spray
      vehPuffs(c, -84, -38, 3, 1.2, -26, -20, 2, 6, '110,110,116', 0.5, ph);   // exhaust
      c.fillStyle = 'rgba(236,246,252,0.6)'; c.fillRect(-150, 1, 64, 2);
    } else if (!dead) {   // ripples round it while it bobs there
      c.strokeStyle = 'rgba(236,246,252,0.6)'; c.lineWidth = 1.2;
      for (let i = 0; i < 2; i++) { const u = (G.t * 0.5 + i * 0.5 + ph) % 1; c.globalAlpha = ga * (1 - u); c.beginPath(); c.ellipse(0, 2, 82 + u * 30, 3 + u * 2, 0, Math.PI * 0.05, Math.PI * 0.95); c.stroke(); }
      c.globalAlpha = ga;
    }
  }
  if (dead) {   // burning and smoking as it goes down
    vehFlames(c, -30, -27, 34, 22, 4, ph);
    vehFlames(c, 30, -28, 22, 16, 3, ph + 2);
    vehPuffs(c, -26, -50, 5, 0.9, 24, -70, 6, 16, '40,38,40', 0.6, ph);
  }
  c.restore();
  if (dead && !fl) {   // bubbles where it sinks
    c.fillStyle = SEA_FOAM;
    for (let i = 0; i < 5; i++) { const u = (G.t * 1.7 + i / 5 + ph) % 1; circle(c, -60 + i * 26 + Math.sin(i * 3 + G.t * 3) * 4, 1 - u * 6, 1.2 + u * 2.4); }
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// ---- The Kraken ----
// Tentacles (the Kraken's own, and its slam): a thick arm along n points (flat P), w0 wide at the root tapering to w1
// at the rounded tip. tentPath makes the path; tentSuckers adds the pale suckers down one side (side 1 = the right-hand
// side going from root to tip, -1 = the left).
const TENT_S = new Float64Array(160);
function tentPath(c, P, n, w0, w1) {
  const S = TENT_S, m = 2 * n;
  let a = 0;
  for (let i = 0; i < n; i++) {
    const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
    a = Math.atan2(P[2 * i1 + 1] - P[2 * i0 + 1], P[2 * i1] - P[2 * i0]);
    const hw = lerp(w0, w1, i / (n - 1)) / 2, sx = Math.sin(a) * hw, sy = Math.cos(a) * hw;
    S[2 * i] = P[2 * i] + sx; S[2 * i + 1] = P[2 * i + 1] - sy; S[m + 2 * i] = P[2 * i] - sx; S[m + 2 * i + 1] = P[2 * i + 1] + sy;
  }
  c.beginPath(); c.moveTo(S[0], S[1]);
  for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(S[2 * i], S[2 * i + 1], (S[2 * i] + S[2 * i + 2]) / 2, (S[2 * i + 1] + S[2 * i + 3]) / 2);
  c.lineTo(S[m - 2], S[m - 1]);
  c.arc(P[m - 2], P[m - 1], w1 / 2, a - Math.PI / 2, a + Math.PI / 2);   // round the tip
  for (let i = n - 2; i > 0; i--) c.quadraticCurveTo(S[m + 2 * i], S[m + 2 * i + 1], (S[m + 2 * i] + S[m + 2 * i - 2]) / 2, (S[m + 2 * i + 1] + S[m + 2 * i - 1]) / 2);
  c.lineTo(S[m], S[m + 1]); c.closePath();
}
function tentSuckers(c, P, n, w0, w1, side, col, dk, from = 1) {
  for (let pass = 0; pass < 2; pass++) {
    c.fillStyle = pass ? dk : col; c.beginPath();
    for (let i = from; i < n - 1; i++) {
      const a = Math.atan2(P[2 * i + 3] - P[2 * i - 1], P[2 * i + 2] - P[2 * i - 2]), hw = lerp(w0, w1, i / (n - 1)) / 2;
      const x = P[2 * i] - Math.sin(a) * hw * 0.5 * side, y = P[2 * i + 1] + Math.cos(a) * hw * 0.5 * side, r = hw * (pass ? 0.14 : 0.36);
      c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2);
    }
    c.fill();
  }
}
// The Kraken: about 270 wide with its arms out (its mantle about 130) and 160 tall, with (0, 0) on the SEA'S SURFACE:
// everything is cut off at the water, and a dark shape of its bulk shows under it. Facing right (the way it looks at the
// rig once drawAnimal turns it round). A giant rotten zombie squid (k.fur, k.dark; suckers k.two): a huge bulbous mantle
// leaning back, with dark spots, barnacles, green rot, an old stitched scar and a broken harpoon still stuck in it; two
// big glowing eyes (z.eye) with sideways slit pupils under heavy lids; a jagged mouth full of teeth with feelers hanging
// from it into the water; and five thick tentacles rising out of the sea round it, curling and swaying (two behind it).
// atk / pose 1 = roaring. pose 1 = SLAMMING: one tentacle is busy (drawKrakenTentacle draws it, out of the water at its
// front: KRAKEN_ARM_X), so only four show, it leans in and its eyes go angry. Dead: it sinks under the water (cut off at
// the surface), eyes X'd, tentacles limp, bubbles (drawAnimal should NOT tip it over).
const KRAKEN_ARMS = [   // [root x, lean (radians from straight up, + = forwards), length, curl (+ = clockwise), width, behind it?, phase]
  [-96, -0.55, 124, -1, 26, 1, 0], [66, 0.18, 146, 1, 26, 1, 1.7],
  [-62, -0.22, 100, -1, 32, 0, 3.1], [122, 1.05, 82, 1, 26, 0, 4.4], [88, 0.3, 124, 1, 32, 0, 2.2]];   // (the last one slams)
const KRAKEN_ARM_X = 88;   // where the slamming tentacle comes out of the water, in front of it (x 88 in its own frame)
const KRAKEN_COLS = {};
const krakenCols = (skin, pink) => KRAKEN_COLS[skin + pink] || (KRAKEN_COLS[skin + pink] = { deep: shade(skin, -0.45), lite: shade(skin, 0.45), pinkDk: shade(pink, -0.45) });
const KRAKEN_SPOTS = [[-40, -128, 6], [-20, -138, 4], [-58, -100, 5], [-30, -100, 3.6], [-6, -114, 4.4], [12, -124, 3.4], [-48, -76, 4], [8, -96, 3]];
const KRAK_P = new Float64Array(24);
function krakenArm(P, bx, lean, len, curl, ph, limp) {
  let x = bx, y = 6, a = -Math.PI / 2 + lean * (1 + limp * 1.4) + (limp ? 0 : Math.sin(G.t * 1.1 + ph) * 0.14);
  const step = len / 11, cv = curl * (1 - limp * 0.75) * (1 + 0.25 * Math.sin(G.t * 1.5 + ph));
  P[0] = x; P[1] = y;
  for (let j = 1; j < 12; j++) {
    const u = j / 11;
    a += cv * (0.05 + 0.55 * u * u) + (limp ? 0 : Math.sin(G.t * 2.2 + ph + u * 3) * 0.05 * u);
    x += Math.cos(a) * step; y += Math.sin(a) * step;
    P[2 * j] = x; P[2 * j + 1] = y;
  }
}
function drawKraken(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, F = col => (fl ? '#ffffff' : col), ph = z.phase || 0, ga = c.globalAlpha, K = krakenCols(z.skin, z.shirt);
  const slam = z.pose === 1 && !dead, hide = k.fur, far = k.dark, pink = k.two, deep = F(K.deep), lite = K.lite, pinkDk = F(K.pinkDk);
  const limp = dead ? Math.min(1, z.deadT * 1.5) : 0, sink = dead ? Math.min(1, z.deadT / 1.5) * 110 : 0;
  const roar = dead ? 0.35 : Math.max(atk, slam ? 0.75 + 0.2 * Math.sin(G.t * 9) : 0.2 + 0.1 * Math.sin(G.t * 2 + ph));
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (!fl) {   // its bulk, dark under the water
    c.fillStyle = 'rgba(30,8,28,0.32)'; c.beginPath(); c.ellipse(10, 12, 128, 16, 0, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.ellipse(4, 22, 84, 11, 0, 0, Math.PI * 2); c.fill();
  }
  c.save(); c.beginPath(); c.rect(-400, -400, 800, 402); c.clip();   // nothing below the surface
  c.translate(0, sink + (dead ? 0 : Math.sin(G.t * 1.3 + ph) * 3));
  c.rotate((dead ? 0 : Math.sin(G.t * 0.9 + ph) * 0.02) + (slam ? 0.06 : 0));
  const arm = (i, col) => {
    const [bx, lean, len, curl, w] = KRAKEN_ARMS[i];
    krakenArm(KRAK_P, bx, lean, len, curl, KRAKEN_ARMS[i][6] + ph, limp);
    tentPath(c, KRAK_P, 12, w, w * 0.2); c.fillStyle = col; c.fill();
    if (fl) return;
    c.strokeStyle = deep; c.lineWidth = 1.6; c.stroke();
    tentSuckers(c, KRAK_P, 12, w, w * 0.2, curl, pink, pinkDk, 2);
  };
  arm(0, far); arm(1, far);   // the two behind it
  // the mantle: a huge head leaning back, the face under it, and the skirt where its arms join, at the water
  const body = () => { c.beginPath(); c.ellipse(-14, -100, 56, 62, -0.28, 0, Math.PI * 2); c.moveTo(68, -60); c.ellipse(22, -60, 46, 38, 0.1, 0, Math.PI * 2); c.moveTo(78, -12); c.ellipse(4, -12, 74, 22, 0, 0, Math.PI * 2); };
  body(); c.fillStyle = hide; c.fill();
  if (!fl) {
    c.save(); body(); c.clip();
    c.fillStyle = 'rgba(20,0,20,0.3)'; c.beginPath(); c.ellipse(14, -8, 96, 30, 0, 0, Math.PI * 2); c.fill();   // darker low down
    c.fillStyle = 'rgba(30,6,26,0.28)'; c.beginPath();
    for (const [x, y, r] of KRAKEN_SPOTS) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); }
    c.fill();
    c.restore();
    c.strokeStyle = lite; c.globalAlpha = ga * 0.55; c.lineWidth = 4; c.beginPath(); c.ellipse(-14, -100, 52, 58, -0.28, Math.PI * 1.02, Math.PI * 1.6); c.stroke(); c.globalAlpha = ga;   // a light rim (it shows at night)
    rotPatch(c, -6, -132, 10, 6, 0.3, 'rgba(120,170,70,0.85)', fl);
    rotPatch(c, -62, -46, 8, 5.5, -0.4, 'rgba(120,170,70,0.85)', fl);
    c.strokeStyle = '#d8a8b8'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-52, -122); c.quadraticCurveTo(-30, -112, -20, -84); c.stroke();   // an old scar...
    c.strokeStyle = 'rgba(20,8,16,0.85)'; c.lineWidth = 1.2; c.beginPath();   // ...stitched up
    for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5, x = lerp(lerp(-52, -30, u), lerp(-30, -20, u), u), y = lerp(lerp(-122, -112, u), lerp(-112, -84, u), u); c.moveTo(x - 3, y + 1.5); c.lineTo(x + 3, y - 1.5); }
    c.stroke();
    c.fillStyle = '#d8d0c0'; c.beginPath();   // barnacles
    for (const [x, y, r] of [[-40, -64, 4], [-33, -58, 3], [-46, -56, 3.4], [-36, -50, 2.4], [-28, -66, 2.2]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); }
    c.fill();
    c.fillStyle = '#5a5248'; c.beginPath();
    for (const [x, y, r] of [[-40, -64, 1.6], [-33, -58, 1.2], [-46, -56, 1.3], [-36, -50, 1], [-28, -66, 0.9]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); }
    c.fill();
    // an old broken harpoon still stuck in its head, with a bit of rope
    c.strokeStyle = '#6a5038'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-34, -146); c.lineTo(-58, -176); c.stroke();
    c.fillStyle = '#8a8e94'; poly(c, [-31, -142, -39, -146, -36, -150]);
    c.strokeStyle = '#c8b890'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-50, -166); c.quadraticCurveTo(-66, -160 + Math.sin(G.t * 2 + ph) * 3, -64, -142); c.stroke();
  }
  // the eyes: big and glowing, with sideways slit pupils and heavy lids (slanting down when it's angry)
  const eye = (x, y, rx, ry, near) => {
    c.fillStyle = deep; c.beginPath(); c.ellipse(x, y, rx + 4, ry + 4, 0, 0, Math.PI * 2); c.fill();   // the socket
    if (fl) return;
    if (dead) {
      c.strokeStyle = '#1a0a10'; c.lineWidth = rx * 0.3; c.beginPath(); c.moveTo(x - rx * 0.6, y - ry * 0.6); c.lineTo(x + rx * 0.6, y + ry * 0.6); c.moveTo(x + rx * 0.6, y - ry * 0.6); c.lineTo(x - rx * 0.6, y + ry * 0.6); c.stroke();
      return;
    }
    c.globalAlpha = ga * 0.3; c.fillStyle = z.eye; c.beginPath(); c.ellipse(x, y, rx * 1.7, ry * 1.7, 0, 0, Math.PI * 2); c.fill(); c.globalAlpha = ga;
    c.fillStyle = z.eye; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = slam ? 'rgba(255,60,30,0.45)' : 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(x, y + ry * 0.35, rx * 0.8, ry * 0.5, 0, 0, Math.PI * 2); c.fill();
    fillRR(c, x - rx * 0.6 + (near ? 2 : 1), y - ry * 0.2, rx * 1.2, ry * 0.42, ry * 0.2, '#1a0a10');   // the slit pupil
    circle(c, x + rx * 0.35, y - ry * 0.45, rx * 0.16, 'rgba(255,255,255,0.8)');
    const d = slam || atk > 0.3 ? 1 : 0, lx = x - rx - 4, rx2 = x + rx + 4;   // a heavy brow (angry: down at the inside corner)
    const yl = y - ry * (0.78 - (near ? d * 0.62 : -d * 0.1)), yr = y - ry * (0.78 - (near ? -d * 0.1 : d * 0.62));
    poly(c, [lx - 1, yl, rx2 + 1, yr, rx2 + 1, y - ry - 8, lx - 1, y - ry - 8], hide);
    c.strokeStyle = deep; c.lineWidth = 3.2; c.beginPath(); c.moveTo(lx, yl); c.lineTo(rx2, yr); c.stroke();
  };
  eye(4, -72, 10, 9, false); eye(40, -68, 14, 12, true);
  // the mouth: a jagged maw full of teeth, with feelers hanging from it down into the water
  const mx = 48, my = -38, mh = 2.5 + roar * 10;
  c.fillStyle = F('#3a0a18'); c.beginPath(); c.ellipse(mx, my, 18, mh, 0, 0, Math.PI * 2); c.fill();
  if (!fl) {
    c.fillStyle = '#f4ecd8'; c.beginPath();
    for (let i = 0; i < 7; i++) { const x = mx - 15 + i * 5, h = 3 + (i % 2) * 2 + roar * 2, e = Math.sqrt(Math.max(0, 1 - ((x - mx) / 18) ** 2)); c.moveTo(x - 2.2, my - mh * e); c.lineTo(x + 2.2, my - mh * e); c.lineTo(x, my - mh * e + h); }
    for (let i = 0; i < 6; i++) { const x = mx - 12.5 + i * 5, h = 3 + ((i + 1) % 2) * 1.6 + roar * 2, e = Math.sqrt(Math.max(0, 1 - ((x - mx) / 18) ** 2)); c.moveTo(x - 2, my + mh * e); c.lineTo(x + 2, my + mh * e); c.lineTo(x, my + mh * e - h); }
    c.fill();
    c.strokeStyle = deep; c.lineWidth = 2; c.beginPath(); c.ellipse(mx, my, 18, mh, 0, 0, Math.PI * 2); c.stroke();
  }
  c.strokeStyle = far; c.lineWidth = 3.6; c.beginPath();
  for (let i = 0; i < 5; i++) {
    const x = mx - 14 + i * 7, w = dead ? 0 : Math.sin(G.t * 2.6 + i * 1.3 + ph) * 5, y0 = my + mh * 0.6;
    c.moveTo(x, y0); c.quadraticCurveTo(x + w, y0 + 14, x - w * 0.6 + 2, y0 + 30 + (i % 2) * 6);
  }
  c.stroke();
  for (let i = 2; i < 5; i++) if (i !== 4 || !slam) arm(i, hide);   // the arms in front (the slamming one is out at the rig)
  c.restore();
  // foam and ripples at the water round it (and bubbles as it goes down)
  if (!fl) {
    c.fillStyle = SEA_FOAM; c.beginPath();   // lumps of foam where it comes out of the water
    for (let i = 0; i < 9; i++) { const x = -72 + i * 18 + Math.sin(G.t * 2 + i * 1.9) * 3, r = 4 + 3 * hash(i * 3.1) + Math.sin(G.t * 3 + i) * 1.2; c.moveTo(x + r * 1.6, 0); c.ellipse(x, 0, r * 1.6, r * 0.55, 0, 0, Math.PI * 2); }
    for (let i = 0; i < KRAKEN_ARMS.length; i++) { if (i === 4 && slam) continue; const x = KRAKEN_ARMS[i][0], r = KRAKEN_ARMS[i][4] * 0.6; c.moveTo(x + r, 0); c.ellipse(x, 0, r, 2.6, 0, 0, Math.PI * 2); }
    c.fill();
    c.strokeStyle = 'rgba(236,246,252,0.7)'; c.lineWidth = 1.6;   // ripples spreading out in front of it
    for (let i = 0; i < 3; i++) { const u = (G.t * 0.6 + i / 3 + ph) % 1; c.globalAlpha = ga * (1 - u); c.beginPath(); c.ellipse(6, 1, 96 + u * 70, 4 + u * 5, 0, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); }
    c.globalAlpha = ga;
    if (dead) { c.fillStyle = SEA_FOAM; for (let i = 0; i < 7; i++) { const u = (G.t * 1.4 + i / 7 + ph) % 1; circle(c, -70 + i * 24 + Math.sin(i * 2.3 + G.t * 3) * 6, 1 - u * 8, 1.6 + u * 3.4); } }
  }
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// THE KRAKEN'S SLAM (G.krak; krakenAI in js/bosses.js), drawn in the WORLD (not in the Kraken's frame), over the fort.
// (kx, ky) = where the tentacle comes out of the sea, near the Kraken (on the surface: the Kraken's x + facing x
// KRAKEN_ARM_X); (tx, ty) = the spot on the deck it slams (ty = GROUND, the deck floor). t = the time (G.t, for the
// wiggles). phase 0..1 (= G.krak.t / KRAKEN.total), with P1 = KRAKEN.warn / total and P2 = (warn + slam) / total (0.6 and
// 0.75 if there's no KRAKEN):
//   0 .. P1     WARNING: a tentacle tip rises out of the churning water, swaying, and a marker grows on the deck at tx: a
//               dark shadow, ripples, a red/yellow ring blinking faster and faster, and a big "!" bouncing over it.
//   P1 .. P2    SLAM: the tentacle shoots up out of the sea, rears back and comes down over the walls; it LANDS on (tx, ty)
//               at P2 (the hit should happen then: K.t >= warn + slam).
//   P2 .. 1     it lies across the deck (with a burst where it hit), then lifts away and slides back into the sea.
// The marker's ring is KRAKEN.radius wide each side (80 if there's no KRAKEN), the same as the slam's reach.
const KT_A = new Float64Array(36), KT_B = new Float64Array(36), KT_P = new Float64Array(36), KT_G = new Float64Array(36);
const KT_COL = { skin: '#7a3a5a', deep: '#42182e', lite: '#b06a8c', pink: '#e8a0b0', pinkDk: '#80586a' };
function ktCubic(P, off, n, x0, y0, x1, y1, x2, y2, x3, y3) {
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), v = 1 - u, a = v * v * v, b = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u;
    P[2 * (off + i)] = a * x0 + b * x1 + d * x2 + e * x3; P[2 * (off + i) + 1] = a * y0 + b * y1 + d * y2 + e * y3;
  }
}
function ktCut(P, n, frac) {   // keeps only the first frac of the arm's length; returns how many points are left
  let L = 0;
  for (let i = 1; i < n; i++) L += Math.hypot(P[2 * i] - P[2 * i - 2], P[2 * i + 1] - P[2 * i - 1]);
  let want = L * frac;
  for (let i = 1; i < n; i++) {
    const s = Math.hypot(P[2 * i] - P[2 * i - 2], P[2 * i + 1] - P[2 * i - 1]);
    if (s >= want) { const u = s > 0 ? want / s : 0; P[2 * i] = lerp(P[2 * i - 2], P[2 * i], u); P[2 * i + 1] = lerp(P[2 * i - 1], P[2 * i + 1], u); return Math.max(2, i + 1); }
    want -= s;
  }
  return n;
}
function krakenMark(c, x, y, R, u, up, t) {   // u = 0..1 through the warning, up = the tentacle is up (the slam)
  const rx = R * (0.4 + 0.6 * u), ga = c.globalAlpha;
  c.fillStyle = up ? 'rgba(40,0,30,0.55)' : `rgba(40,0,30,${(0.16 + 0.26 * u).toFixed(2)})`;   // the shadow, darkest once it's up
  c.beginPath(); c.ellipse(x, y - 1, rx, rx * 0.17, 0, 0, Math.PI * 2); c.fill();
  c.lineWidth = 2;   // ripples spreading out
  for (let i = 0; i < 2; i++) { const v = (t * 1.8 + i * 0.5) % 1; c.strokeStyle = `rgba(255,220,235,${(0.8 * (1 - v)).toFixed(2)})`; c.beginPath(); c.ellipse(x, y - 1, R * v, R * v * 0.17, 0, 0, Math.PI * 2); c.stroke(); }
  c.strokeStyle = Math.sin(t * (9 + 18 * u)) > 0 ? '#ff3a3a' : '#ffd23f'; c.lineWidth = 3.4;   // the edge, blinking faster as it comes
  c.beginPath(); c.ellipse(x, y - 1, R, R * 0.17, 0, 0, Math.PI * 2); c.stroke();
  if (!up) {   // a big "!" bouncing over it
    const s = 0.85 + 0.25 * u, by = y - 62 - Math.abs(Math.sin(t * 7)) * 10;
    c.globalAlpha = ga * Math.min(1, u * 4);
    circle(c, x, by, 15 * s, '#ffd23f'); c.strokeStyle = '#5a1010'; c.lineWidth = 2.4; c.beginPath(); c.arc(x, by, 15 * s, 0, Math.PI * 2); c.stroke();
    fillRR(c, x - 2.8 * s, by - 10 * s, 5.6 * s, 12.5 * s, 2.4 * s, '#c81e1e'); circle(c, x, by + 7 * s, 3 * s, '#c81e1e');
    c.globalAlpha = ga;
  }
}
function drawKrakenTentacle(c, kx, ky, tx, ty, phase, t) {
  const KK = typeof KRAKEN !== 'undefined' && KRAKEN.total > 0 ? KRAKEN : null, R = (KK && KK.radius) || 80;
  const P1 = KK ? clamp(KK.warn / KK.total, 0.05, 0.9) : 0.6, P2 = KK ? clamp((KK.warn + KK.slam) / KK.total, P1 + 0.02, 0.95) : 0.75;
  const P3 = P2 + (1 - P2) * 0.52, dir = tx < kx ? -1 : 1, d = tx - kx, H = clamp(Math.abs(d) * 0.32, 110, 220);   // (P3: it lifts off)
  const ga = c.globalAlpha, C = KT_COL, w0 = 38, w1 = 10;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (phase < P2 + 0.01) krakenMark(c, tx, ty, R, clamp(phase / P1, 0, 1), phase >= P1, t);
  // the water churning where it comes up
  c.strokeStyle = 'rgba(236,246,252,0.85)'; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) { const v = (t * 1.5 + i / 3) % 1; c.globalAlpha = ga * (1 - v); c.beginPath(); c.ellipse(kx, ky + 1, 14 + v * 50, 2 + v * 6, 0, 0, Math.PI * 2); c.stroke(); }
  c.globalAlpha = ga;
  // the arm itself (nothing below the sea's surface)
  c.save(); c.beginPath(); c.rect(kx - 4000, ky - 4000, 8000, 4002); c.clip();
  let n = 18, P = KT_P, ww0 = w0, ww1 = w1;
  // the raised pose (reared back, high over the sea) and the slammed one (over the walls and flat along the deck)
  ktCubic(KT_A, 0, 18, kx, ky + 10, kx + d * 0.03, ky - H * 1.15, kx - dir * 50, ky - H * 1.85, kx + d * 0.18, ky - H * 1.6);
  ktCubic(KT_B, 0, 14, kx, ky + 10, kx + d * 0.06, ky - H * 1.2, tx - dir * R * 1.3, ty - H * 0.8, tx - dir * R * 0.7, ty - 11);
  KT_B[28] = tx - dir * R * 0.2; KT_B[29] = ty - 9.5; KT_B[30] = tx + dir * R * 0.25; KT_B[31] = ty - 8.5;
  KT_B[32] = tx + dir * R * 0.62; KT_B[33] = ty - 8; KT_B[34] = tx + dir * (R * 0.62 + 12); KT_B[35] = ty - 16;
  if (phase < P1) {   // warning: just a tip, rising out of the water and swaying (shaking at the end)
    const u = phase / P1, rise = 1 - (1 - u) * (1 - u), len = 24 + 90 * rise, shake = u > 0.75 ? Math.sin(t * 60) * 0.07 : 0;
    n = 9; ww0 = 32; ww1 = 9;
    let x = kx, y = ky + 8, a = -Math.PI / 2 + dir * 0.25 + Math.sin(t * 5) * 0.2 + shake;
    P[0] = x; P[1] = y;
    for (let j = 1; j < n; j++) { const v = j / (n - 1); a -= dir * (0.05 + 0.45 * v * v); x += Math.cos(a) * len / (n - 1); y += Math.sin(a) * len / (n - 1); P[2 * j] = x; P[2 * j + 1] = y; }
  } else if (phase < P2) {   // the slam: up out of the sea, then over and DOWN
    const v = (phase - P1) / (P2 - P1);
    if (v < 0.3) {
      const g = lerp(0.35, 1, 1 - (1 - v / 0.3) ** 2);
      for (let i = 0; i < 36; i += 2) { P[i] = kx + (KT_A[i] - kx) * g; P[i + 1] = ky + 10 + (KT_A[i + 1] - ky - 10) * g; }
    } else {
      const w = ((v - 0.3) / 0.7) ** 2;
      for (const [lag, al] of [[0.36, 0.14], [0.18, 0.26]]) {   // a blur of where it just was
        const q = w - lag; if (q < 0) continue;
        for (let i = 0; i < 36; i++) KT_G[i] = lerp(KT_A[i], KT_B[i], q);
        c.globalAlpha = ga * al; tentPath(c, KT_G, 18, w0, w1); c.fillStyle = C.lite; c.fill();
      }
      c.globalAlpha = ga;
      for (let i = 0; i < 36; i++) P[i] = lerp(KT_A[i], KT_B[i], w);
    }
  } else {   // lying there (squirming a little), then lifting off and sliding back into the sea
    for (let i = 0; i < 36; i++) P[i] = KT_B[i];
    for (let i = 14; i < 18; i++) P[2 * i + 1] += Math.sin(t * 14 + i) * 0.8;
    if (phase > P3) {
      const r = Math.min(1, (phase - P3) / (1 - P3));
      for (let i = 0; i < 18; i++) P[2 * i + 1] -= r * 70 * Math.sin(Math.PI * i / 17);
      n = ktCut(P, 18, 1 - r * 0.9);
    }
  }
  tentPath(c, P, n, ww0, ww1); c.fillStyle = C.skin; c.fill();
  c.strokeStyle = phase < P1 ? '#f0c8dc' : C.deep; c.lineWidth = phase < P1 ? 3 : 2.4; c.stroke();   // (a pale edge while it rises, so it stands out from the Kraken)
  c.save(); c.translate(-dir * 2, -3); tentPath(c, P, n, ww0 * 0.45, ww1 * 0.4); c.restore();   // a light stripe along its top (it shows at night)
  c.fillStyle = 'rgba(200,120,160,0.35)'; c.fill();
  tentSuckers(c, P, n, ww0, ww1, dir, C.pink, C.pinkDk, 2);
  c.restore();
  if (!(phase < P1)) { c.fillStyle = 'rgba(236,246,252,0.85)'; c.beginPath(); c.ellipse(kx, ky, w0 * 0.75, 4, 0, 0, Math.PI * 2); c.fill(); }   // foam round it at the water
  if (phase >= P2 && phase < P2 + (1 - P2) * 0.44) {   // the hit: a burst of lines round the spot
    const v = (phase - P2) / ((1 - P2) * 0.44);
    c.strokeStyle = `rgba(255,244,192,${(1 - v).toFixed(2)})`; c.lineWidth = 3.4; c.beginPath();
    for (let i = 0; i <= 8; i++) { const a = -Math.PI + i * Math.PI / 8, r0 = R * (0.55 + v * 0.45), r1 = r0 + 26 * (1 - v); c.moveTo(tx + Math.cos(a) * r0, ty - 8 + Math.sin(a) * r0 * 0.6); c.lineTo(tx + Math.cos(a) * r1, ty - 8 + Math.sin(a) * r1 * 0.6); }
    c.stroke();
  }
  c.restore();
}

// ---- v0.21 NEW YORK CITY (stats in ZTYPES, js/zombies.js; how they move: truckAI and heliAI in js/bosses.js) -----------
//   Zombie Taxi        a beat-up yellow cab full of zombies: it races up the street, rams your wall, the doors fly open and
//                      they pile out
//   The Zombie Blimp   New York's boss: a huge old patched airship with a gondola full of zombies, paratroopers and bombs
//   (the Construction Giant is a humanoid with gear: js/specials.js)
// A zombie arm sticking out of a window at (x, y), pointing at angle a, clawing at the air (the sleeve, then the hand).
function nyzArm(c, x, y, a, len, sleeve, skin, i, ph) {
  c.save(); c.translate(x, y); c.rotate(a);
  fillRR(c, -2, -2.3, len * 0.5, 4.6, 2, sleeve);
  fillRR(c, len * 0.38, -1.8, len * 0.62, 3.6, 1.6, skin);
  circle(c, len + 0.6, 0, 2.4, skin);
  const cl = Math.sin(G.t * 8 + i * 2.3 + ph) * 0.35;
  c.strokeStyle = skin; c.lineWidth = 1.2; c.beginPath();
  for (let f = -1; f <= 1; f++) { c.moveTo(len + 1.5, f * 1.3); c.lineTo(len + 4.6, f * 2 + cl * 2.4); }
  c.stroke(); c.restore();
}

// The Zombie Taxi: about 116 wide (the back bumper at x -58.5, the front one at x 58.5) and 56 tall (the top of the roof
// sign), drawn at its wheels' ground point (0, 0). A beat-up yellow city cab (k.fur, k.dark) with a black-and-yellow checker
// band (k.two) and NO company on it: a plain lit TAXI sign on the roof, dents, rust, a grey replacement fender, a missing
// hubcap, a cracked windscreen and one headlight still glowing. A zombie driver in a flat cap (his elbow out of the window,
// a fist when it rams) and up to 3 zombie passengers, one with an arm out of the window: one fewer for each one that got out
// (z.carried of z.T.carry; a Wi-Fi guest has neither and sees it full). The wheels turn with z.walkT; moving (z.vx) it
// bounces along puffing exhaust. atk = it lunges and the nose dips. pose 1 = stopped, doors open: the back door swung open
// towards you, the trunk lid popped up and the next zombie climbing out of the back; pose 2 = it just rammed: the front
// shakes, the hood is buckled up, steam bursts out of the radiator and sparks fly. Dead: a flattened, burnt-out wreck
// (crushed roof, flat tyres, flames and smoke; drawAnimal doesn't tip it over).
const NYZ_TAXI_RIDERS = [[-14, -37.6, 4.5], [-24, -36.8, 4.1], [0.5, -38.6, 4.2]];   // [x, head y, size]: the first ones get out first
const NYZ_SKINS = ['#8fb573', '#7fa865', '#9cbf7a', '#86ad6e'];
const NYZ_REAR_WIN = [-29.3, -32.6, -20.2, -44.1, -8, -44.5, -8, -32.6];
const NYZ_FRONT_WIN = [-4.5, -32.6, -4.5, -44.5, 5, -44.5, 19.6, -32.6];
const NYZ_DOORWAY = [-31.3, -31.2, -29.6, -32.9, -20.4, -44.5, -7.6, -44.8, -7.6, -11.4, -31.3, -11.4];
function nyzTaxiBody(c) {   // the lower body, bumper to bumper, round the wheel arches
  c.beginPath(); c.moveTo(-57, -12); c.lineTo(-56.6, -24); c.quadraticCurveTo(-56, -29.6, -50, -30); c.lineTo(-33, -31);
  c.lineTo(24, -31.5); c.lineTo(46, -28.6); c.quadraticCurveTo(55.6, -27.6, 56.6, -22); c.lineTo(57, -12);
  c.quadraticCurveTo(57, -9.5, 53, -9.5); c.lineTo(47, -10); c.arc(34, -10, 13, 0, Math.PI, true);
  c.lineTo(-20, -10); c.arc(-33, -10, 13, 0, Math.PI, true); c.lineTo(-53, -9.5); c.quadraticCurveTo(-57, -9.5, -57, -12); c.closePath();
}
function nyzTaxiCab(c, dead) {   // the cabin on top (the wreck's roof is crushed flat)
  c.beginPath(); c.moveTo(-33, -31);
  if (dead) { c.lineTo(-26, -37.5); c.lineTo(-12, -39.5); c.lineTo(-4, -37.8); c.lineTo(5, -39.4); c.lineTo(13, -37.5); }
  else { c.lineTo(-21.6, -45.6); c.quadraticCurveTo(-19.6, -47.6, -15, -47.6); c.lineTo(3, -47.6); c.quadraticCurveTo(6.6, -47.6, 8.6, -45.6); }
  c.lineTo(24, -31.5); c.closePath();
}
function drawZombieTaxi(c, z, k, atk) {
  const fl = k.fl, dead = z.dead, F = col => (fl ? '#ffffff' : col), ph = z.phase || 0;
  const open = z.pose === 1 && !dead, rammed = z.pose === 2 && !dead, moving = !dead && Math.abs(z.vx || 0) > 3;
  const carry = z.T.carry || 3, left = dead ? 0 : clamp(carry - (z.carried || 0), 0, carry), riders = Math.ceil(left * NYZ_TAXI_RIDERS.length / carry);
  const paint = dead ? F('#3a3226') : k.fur, dark = dead ? F('#221c16') : k.dark, band = dead ? F('#161412') : k.two;
  const chrome = F(dead ? '#2a2824' : '#b4b8bc'), inside = F(dead ? '#0c0b0a' : '#191816'), glass = F(dead ? '#0e0e0e' : '#2e4450');
  const tyre = F(dead ? '#121110' : '#1e1e1c'), rust = dead ? 'rgba(20,16,12,0.6)' : 'rgba(150,88,40,0.6)', primer = F(dead ? '#2c2a26' : '#9c9c90');
  const jacket = F('#4a4a54'), sk = i => F(NYZ_SKINS[i % 4]), bob = i => Math.sin(G.t * 3.4 + ph + i * 2.1);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.translate(atk * 6, 0);   // lunges forward when it rams
  if (moving) vehPuffs(c, -58, -10, 5, 2.4, -34, -12, 2, 8, '70,70,66', 0.45, ph);   // exhaust
  // ---- The body (its own frame: it bounces on its springs, the nose dips on a ram, it shakes just after one) ----
  c.save();
  if (dead) c.translate(0, 3);   // the wreck sits on its flat tyres
  else {
    c.translate(rammed ? Math.sin(G.t * 61 + ph) * 1.5 : 0, (moving ? Math.sin(G.t * 26 + ph) * 0.7 - Math.abs(Math.sin(G.t * 9 + ph)) * 0.8 : Math.sin(G.t * 15 + ph) * 0.25) + (rammed ? Math.cos(G.t * 47 + ph) : 0));
    c.translate(-33, -10); c.rotate(atk * 0.045 + (rammed ? Math.sin(G.t * 33 + ph) * 0.02 : 0) - (moving ? 0.012 : 0)); c.translate(33, 10);
  }
  c.fillStyle = F('#100f0e'); c.beginPath(); c.arc(34, -10, 12.6, Math.PI, 0); c.moveTo(-20.4, -10); c.arc(-33, -10, 12.6, Math.PI, 0); c.fill();   // dark wheel wells
  // the cabin, and what's behind its windows: the driver, the passengers, the back seat
  nyzTaxiCab(c, dead); c.fillStyle = paint; c.fill();
  if (dead) {   // the windows smashed flat: black slits with a few shards
    poly(c, [-29, -32.5, -24, -36.5, -9, -37.8, -9, -32.5], inside); poly(c, [-4, -32.5, -4, -37, 9, -37.5, 19, -32.5], inside);
    if (!fl) { c.fillStyle = 'rgba(150,160,160,0.45)'; poly(c, [-24, -36.4, -21, -36.6, -23.5, -33.5]); poly(c, [9, -37.4, 12.5, -36, 10, -34.4]); }
  } else {
    poly(c, NYZ_REAR_WIN, inside); poly(c, NYZ_FRONT_WIN, inside);
    c.save(); poly(c, NYZ_REAR_WIN); c.moveTo(NYZ_FRONT_WIN[0], NYZ_FRONT_WIN[1]); for (let i = 2; i < 8; i += 2) c.lineTo(NYZ_FRONT_WIN[i], NYZ_FRONT_WIN[i + 1]); c.closePath(); c.clip();
    fillRR(c, -30, -39.5, 22, 8, 2.5, F('#3a1e1a')); fillRR(c, -4, -38.5, 6, 7, 2, F('#3a1e1a'));   // seat backs
    for (let i = riders - 1; i >= 0; i--) {   // the passengers (the one at the back door gets out first)
      if (open && i === 0) continue;   // (he's climbing out)
      const [x, y, r] = NYZ_TAXI_RIDERS[i], far = i === 2;
      fillRR(c, x - r * 1.3, y + r * 0.8, r * 2.6, r * 2, r * 0.8, F(far ? '#2e3038' : ['#5a4a6a', '#4a5a3a'][i]));
      vehHead(c, x, y + bob(i) * 0.8, r, far ? F(shade(NYZ_SKINS[i], -0.35)) : sk(i), z.eye, 0, fl, 0.4 + 0.3 * bob(i + 3));
    }
    // the driver: hands on the wheel, a flat cap (mouth wide open when it rams)
    const dy = bob(5) * 0.4;
    fillRR(c, 2, -34.5 + dy, 13, 5, 2.2, jacket);
    vehHead(c, 8.2, -38.6 + dy, 4.7, sk(3), z.eye, 0, fl, atk > 0.05 || rammed ? 1 : 0.3);
    c.fillStyle = F('#34343c'); c.beginPath(); c.ellipse(7.6, -41.4 + dy, 5.2, 2.9, 0, Math.PI, 0); c.fill();
    poly(c, [9.5, -41.8 + dy, 15.4, -40.6 + dy, 15, -39.6 + dy, 9.5, -40.2 + dy], F('#24242a'));
    c.strokeStyle = F('#141414'); c.lineWidth = 1.5; c.beginPath(); c.ellipse(16.5, -35.6, 1.4, 4, 0.3, 0, Math.PI * 2); c.stroke();   // the steering wheel
    // the glass (the back window wound down for the arm out of it)
    c.fillStyle = fl ? '#ffffff' : 'rgba(150,200,215,0.22)';
    c.fillRect(-30, -45, 22.5, riders > 0 && !open ? 4 : 13); c.fillRect(-5, -45, 25, 13);
    if (!fl) {
      poly(c, [-2, -44.5, 1.5, -44.5, -2.5, -32.6, -4.5, -32.6], 'rgba(255,255,255,0.22)');
      c.strokeStyle = 'rgba(235,245,250,0.8)'; c.lineWidth = 0.6; c.beginPath();   // a big crack star in the front window
      for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.4, l = 3 + hash(i * 3.1) * 4.5; c.moveTo(15, -37.5); c.lineTo(15 + Math.cos(a) * l, -37.5 + Math.sin(a) * l); }
      c.stroke(); circle(c, 15, -37.5, 0.8, 'rgba(20,20,20,0.8)');
    }
    c.restore();
    // the windscreen, seen from the side as a sliver of glass along the front pillar, cracked right across
    poly(c, [8.8, -46, 11.4, -46, 26.6, -32, 24, -31.6], glass);
    if (!fl) { c.strokeStyle = 'rgba(235,245,250,0.85)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(10, -44); c.lineTo(15, -41.5); c.lineTo(17.5, -38); c.lineTo(22, -36.5); c.moveTo(15, -41.5); c.lineTo(19, -42); c.stroke(); }
  }
  if (!fl) {   // the cabin's pillars and roof: a light edge along the top, a dent
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.9; nyzTaxiCab(c, dead); c.stroke();
    if (!dead) {
      c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(-17, -47.6, 21, 1.2);
      c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(-6, -46.6, 3.5, 1.2, 0, 0, Math.PI * 2); c.fill();
    }
  }
  // the lower body: shading, a grey replacement fender, the checker band, door seams, dents, rust and bullet holes
  nyzTaxiBody(c); c.fillStyle = paint; c.fill();
  if (!fl) {
    c.save(); nyzTaxiBody(c); c.clip();
    c.fillStyle = primer; c.fillRect(26, -31, 15, 22);   // a grey replacement fender (never painted)
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(-60, -17, 120, 9);   // darker low down
    c.fillStyle = 'rgba(255,255,255,0.2)'; c.fillRect(-56, -31.5, 112, 1.6);   // a light edge along the top
    c.fillStyle = band; c.fillRect(-58, -27, 116, 3);   // the checker band
    if (!dead) { c.fillStyle = paint; c.beginPath(); for (let x = -57; x < 57; x += 3) { c.rect(x, -27, 1.5, 1.5); c.rect(x + 1.5, -25.5, 1.5, 1.5); } c.fill(); }
    if (dead) { c.fillStyle = 'rgba(0,0,0,0.5)'; for (const [x, y, rx, ry] of [[-38, -22, 14, 7], [10, -18, 16, 8], [44, -24, 10, 6]]) { c.beginPath(); c.ellipse(x, y, rx, ry, 0.2, 0, Math.PI * 2); c.fill(); } }   // soot
    c.restore();
    c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 0.9; c.beginPath();   // door seams, and the edge of the grey fender
    c.moveTo(-31.3, -31); c.lineTo(-31.3, -14); c.quadraticCurveTo(-31, -11.5, -28, -11.4);
    c.moveTo(-7.6, -31.5); c.lineTo(-7.6, -11.4); c.moveTo(21, -31.5); c.lineTo(21, -13); c.moveTo(26, -31.2); c.lineTo(26, -22);
    c.moveTo(-28, -11.4); c.lineTo(19, -11.4); c.stroke();
    c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(-13, -29.6, 4, 1.3); c.fillRect(13.5, -29.6, 4, 1.3);   // door handles
    vehRust(c, 40.5, -27, 2, 2.2, rust, fl);   // rust round the grey fender
    c.fillStyle = 'rgba(0,0,0,0.24)'; c.beginPath(); c.ellipse(-41, -20, 5, 3.4, -0.3, 0, Math.PI * 2); c.moveTo(5, -18); c.ellipse(3, -18, 4, 2.6, 0.2, 0, Math.PI * 2); c.fill();   // dents
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.beginPath(); c.ellipse(-39.6, -18.6, 3, 1.4, -0.3, 0, Math.PI * 2); c.moveTo(6.5, -17); c.ellipse(4.2, -17, 2.4, 1, 0.2, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-26, -21); c.lineTo(-15, -19); c.moveTo(-24, -19.5); c.lineTo(-17, -18); c.stroke();   // scratches
    vehRust(c, -50, -14, 4, 1.6, rust, fl); vehRust(c, 47, -13.5, 3.5, 1.4, rust, fl); vehRust(c, -20, -12, 3, 1.2, rust, fl);
    vehHoles(c, [[-3, -21, 1.1], [0, -19.5, 0.9], [-46, -27.8, 1]], fl);
    circle(c, -44, -22.5, 1.5, 'rgba(0,0,0,0.35)');   // the fuel cap
  }
  // lights, bumpers and the grille
  fillRR(c, -58.6, -15.6, 6.5, 5, 2, chrome); fillRR(c, -57.8, -26.5, 3, 5.6, 1, F(dead ? '#1a1412' : '#c8281e'));
  poly(c, [52, -15.8, 58.2, -15.2, 58.6, -10.6, 52, -11.2], chrome);   // the front bumper, hanging off at one end
  fillRR(c, 55.4, -21.5, 1.6, 6, 0.6, F('#141414'));
  fillRR(c, 52.6, -26.2, 4.4, 6, 1.8, F(dead ? '#1a1916' : '#d8d4c4'));   // the headlight
  c.fillStyle = F(dead ? '#121110' : '#fff4c0'); c.beginPath(); c.ellipse(55.6, -23.2, 1.4, 2.4, 0, 0, Math.PI * 2); c.fill();
  if (!dead) fillRR(c, 53.4, -19.2, 3, 2, 0.8, F('#e88a1a'));   // the turn signal
  c.strokeStyle = F(dead ? '#1a1916' : '#3a3a3a'); c.lineWidth = 1.3; c.beginPath(); c.moveTo(20, -34); c.lineTo(23, -34.5); c.stroke(); fillRR(c, 21.5, -37.5, 4, 3.2, 1, F(dead ? '#1a1916' : '#2a2a2a'));   // the mirror
  if (!dead && !fl) {
    c.save(); c.globalCompositeOperation = 'lighter';
    glow(c, 57, -23, 13, '255,230,150', 0.55); glow(c, -58, -23.5, 7, '255,60,40', 0.35);
    c.fillStyle = 'rgba(255,240,190,0.1)'; c.beginPath(); c.moveTo(56.5, -25); c.lineTo(118, -33); c.lineTo(118, -9); c.lineTo(56.5, -21.5); c.fill();   // its beam
    c.restore();
  }
  // the roof sign (lit) - just the word, no company - or, on the wreck, knocked over and crushed
  if (dead) poly(c, [-15, -39.6, 0, -42.5, 1, -39.6, -14, -38.6], F('#1c1a16'));
  else {
    fillRR(c, -9.8, -48.6, 12, 1.6, 0.6, F('#2a2a2a'));
    fillRR(c, -13.2, -55.8, 18.4, 7.6, 2, F('#f6efc8'));
    if (!fl) {
      c.strokeStyle = '#8a7a3a'; c.lineWidth = 0.8; rr(c, -13.2, -55.8, 18.4, 7.6, 2); c.stroke();
      c.save(); c.translate(-4, -51.7); c.scale(z.facing < 0 ? -1 : 1, 1);   // (so the word reads the right way round both ways)
      c.font = `5.4px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#2a2418'; c.fillText('TAXI', 0, 0.4);
      c.restore();
      c.save(); c.globalCompositeOperation = 'lighter'; glow(c, -4, -52, 15, '255,236,160', 0.3); c.restore();
    }
  }
  // pose 1: the back door open (the doorway, the back seat, the next zombie climbing out), the trunk lid popped up
  if (open) {
    poly(c, NYZ_DOORWAY, inside);
    fillRR(c, -30.6, -26, 19, 12, 3, F('#5a2a24')); fillRR(c, -30.2, -41, 5, 16, 2, F('#4a221e'));   // the back seat
    if (left > 0) {   // climbing out backwards: a leg out on the street, an arm on the door frame, groaning
      const sw = bob(7), sh = F('#5a4a6a');
      c.save(); c.translate(-20, -18); c.rotate(-0.55 + sw * 0.08); fillRR(c, -5.5, -17, 11, 18, 4, sh); c.restore();
      vehHead(c, -27.5, -36 + sw, 4.6, sk(0), z.eye, 0, fl, 0.7);
      nyzArm(c, -22, -30, -2.35 + sw * 0.1, 10, sh, sk(0), 1, ph);   // up to the door frame
      nyzArm(c, -24, -27, Math.PI - 0.35 + sw * 0.2, 12, sh, sk(0), 2, ph);   // reaching out
    }
    // the open door, swung out towards you (its outside shows, narrow and a little bigger: it's nearer)
    poly(c, [-7.6, -44.8, -7.6, -11.4, -18.4, -9.6, -18.4, -46.8], paint);
    poly(c, [-8.4, -44, -8.4, -32.8, -17.6, -32.3, -17.6, -45.6], fl ? '#ffffff' : 'rgba(150,200,215,0.35)');
    if (!fl) {
      c.fillStyle = band; poly(c, [-7.6, -27, -7.6, -24, -18.4, -24, -18.4, -27.2]);
      c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-7.6, -44.8); c.lineTo(-18.4, -46.8); c.lineTo(-18.4, -9.6); c.lineTo(-7.6, -11.4); c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.2)'; poly(c, [-15, -31, -18.4, -31, -18.4, -9.6, -15, -10.2]);
      c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(-16.5, -30, 1.4, 1.4);
    }
    poly(c, [-50.4, -30, -33.5, -31, -34.5, -27.4, -50.6, -26.4], inside);   // the open trunk, and its lid up
    c.save(); c.translate(-33.5, -31); c.rotate(0.85 + Math.sin(G.t * 5 + ph) * 0.03); fillRR(c, -17.5, -1.6, 18, 3.2, 1.2, paint); if (!fl) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(-17.5, 0.6, 18, 1); } c.restore();
  } else if (riders > 0 && !dead) {   // a passenger's arm out of the back window, clawing
    nyzArm(c, -15, -33.5, 0.95 + bob(8) * 0.25, 11, F('#5a4a6a'), sk(0), 3, ph);
  }
  if (!dead) {   // the driver's elbow out of the window: resting on the door, or a fist shaking when it rams
    const fist = atk > 0.05 || rammed;
    c.strokeStyle = jacket; c.lineWidth = 3.4; c.beginPath(); c.moveTo(10, -33.5); c.lineTo(15.5, -31.8); c.stroke();
    const hx = fist ? 20 : 17, hy = fist ? -44 - atk * 4 + (rammed ? Math.sin(G.t * 20) * 1.5 : 0) : -27.5 + Math.sin(G.t * 6 + ph) * 0.4;
    c.strokeStyle = sk(3); c.lineWidth = 2.6; c.beginPath(); c.moveTo(15.5, -31.8); c.lineTo(hx, hy); c.stroke();
    circle(c, hx, hy, 2.2, sk(3));
  }
  if (rammed) {   // the hood buckled up
    poly(c, [33, -29.8, 40.5, -36, 47.5, -28.8], paint);
    if (!fl) { c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(33, -29.8); c.lineTo(40.5, -36); c.lineTo(47.5, -28.8); c.moveTo(40.5, -36); c.lineTo(41, -30); c.stroke(); }
  }
  c.restore();
  // ---- The wheels: a hubcap on the front one, a bare rusty one at the back (burnt flat on the wreck) ----
  const roll = dead ? 0 : z.walkT * 1.15;
  for (const [x, cap] of [[-33, 0], [34, 1]]) {
    if (dead) {
      c.fillStyle = F('#0e0e0c'); c.beginPath(); c.ellipse(x, -4, 12, 4.2, 0, 0, Math.PI * 2); c.fill();
      circle(c, x, -7.5, 5, F('#262422')); circle(c, x, -7.5, 1.6, F('#121110'));
      if (!fl) for (let i = 0; i < 3; i++) circle(c, x - 7 + i * 7, -2.5 - hash(x + i) * 2, 0.8 + 0.5 * Math.sin(G.t * 11 + i * 2 + x), 'rgba(255,120,40,0.85)');   // embers
      continue;
    }
    circle(c, x, -10.5, 10.5, tyre);
    if (!fl) { c.strokeStyle = 'rgba(255,255,255,0.1)'; c.lineWidth = 1.4; c.beginPath(); c.arc(x, -10.5, 8.6, Math.PI * 1.05, Math.PI * 1.6); c.stroke(); }
    circle(c, x, -10.5, 6.3, cap ? chrome : F('#55585a'));
    c.strokeStyle = F(cap ? '#7a7e84' : '#2e2e2e'); c.lineWidth = cap ? 1.1 : 1.6; c.beginPath();
    for (let i = 0; i < 5; i++) { const a = roll + i * 1.2566; c.moveTo(x + Math.cos(a) * 1.8, -10.5 + Math.sin(a) * 1.8); c.lineTo(x + Math.cos(a) * 5.4, -10.5 + Math.sin(a) * 5.4); }
    c.stroke();
    circle(c, x, -10.5, 1.7, F(cap ? '#5a5e64' : '#2a2a2a'));
    if (!fl) { if (cap) { c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(x - 2, -13, 2, 1, -0.5, 0, Math.PI * 2); c.fill(); } else vehRust(c, x + 2.5, -12.5, 1.8, 1.2, rust, fl); }
  }
  // ---- What's going on ----
  if (open && left > 0) {   // the climbing zombie's leg, out of the door and down on the street (in front of the wheel: it steps out towards you)
    const sw = bob(7);
    c.strokeStyle = F('#3a3a4a'); c.lineWidth = 4.6; c.beginPath(); c.moveTo(-21, -17); c.lineTo(-30, -13 + sw); c.lineTo(-35, -1.5); c.stroke();
    fillRR(c, -40, -3.2, 7, 3.2, 1.2, F('#1e1e1a'));
  }
  if (rammed) {   // steam bursting out of the radiator, and sparks off the bumper
    vehPuffs(c, 54, -28, 7, 2.6, -16, -40, 2.5, 12, '238,238,242', 0.85, ph);
    vehPuffs(c, 57, -22, 4, 3, 10, -20, 2, 8, '238,238,242', 0.6, ph + 0.5);
    vehSparks(c, 58, -14, 6, 6, ph);
  } else if (dead) {   // the wreck: flames out of the engine and the cabin, black smoke
    vehPuffs(c, 38, -30, 6, 0.55, -14, -78, 4, 16, '22,20,18', 0.6, ph);
    vehPuffs(c, -12, -40, 5, 0.6, -10, -66, 4, 14, '26,24,22', 0.55, ph + 0.37);
    vehFlames(c, 40, -28, 20, 13, 3, ph); vehFlames(c, -10, -38, 24, 10, 3, ph + 1.3);
  }
  c.restore();
}

// The Zombie Blimp: about 284 wide (the nose at x 139, the tail fins back to x -144) and 110 tall: the envelope from about
// y -112 to -26 (its fins stick out to -122 and -16), the gondola hanging under it down to y -1, so (0, 0) is the middle
// of its underside, like the helicopter's skids (its hitbox is z.y - z.h .. z.y). A huge old airship: a patched, stitched
// grey envelope (k.fur, k.dark) with fins, a big cartoon zombie face painted on its nose and a made-up red banner (k.two)
// on its side ("BRAAAINS!": no real ads), ropes hanging off it; a gondola underneath with zombies at its windows (one fewer
// for every few it has let out: z.carried of z.T.carry; a Wi-Fi guest sees it full), a zombie captain in the cockpit, two
// engine pods with their propellers spinning, and a searchlight sweeping the street below. Badly hurt (under 40%): an
// engine smokes and burns and a patch has torn open. pose 1 = dropping: the side door is open with a zombie paratrooper
// in it, and the bomb bay under the gondola is open with bombs in it. Dead: it deflates (wrinkled and sagging), burns and
// smokes as it nose-dives (drawAnimal turns it).
const NYZ_BLIMP_COLS = {};
const nyzBlimpCols = skin => NYZ_BLIMP_COLS[skin] || (NYZ_BLIMP_COLS[skin] = { lt: shade(skin, 0.16), dk: shade(skin, -0.14), dk2: shade(skin, -0.3) });
const NYZ_PATCHES = [[-62, -102, 17, 11, 0], [8, -50, 15, 10, 1], [-114, -76, 12, 9, 1], [48, -107, 13, 8, 0], [-20, -96, 10, 7, 1]];   // [x, y, w, h, lighter?]
const NYZ_GON_WIN = [-40, -27, -14];   // the gondola's windows (x of each; 10.4 wide)
function nyzEnvelope(c, d) {   // the envelope's outline; d = how far it has deflated (0..1)
  c.beginPath(); c.moveTo(139, -69);
  c.bezierCurveTo(139, -98 + d * 10, 104, -111 + d * 16, 50, -111 + d * 20);
  c.bezierCurveTo(-10, -111 + d * 34, -96, -100 + d * 24, -132, -75 + d * 6);
  c.quadraticCurveTo(-140, -69 + d * 6, -132, -63 + d * 4);
  c.bezierCurveTo(-96, -38 - d * 3, -10, -27 - d * 2, 50, -27 - d * 3);
  c.bezierCurveTo(104, -27 - d * 5, 139, -40 - d * 6, 139, -69);
  c.closePath();
}
function nyzGondola(c) {
  c.beginPath(); c.moveTo(-44, -25); c.lineTo(34, -25); c.quadraticCurveTo(48, -25, 50.5, -13); c.quadraticCurveTo(50.5, -1, 38, -1);
  c.lineTo(-33, -1); c.quadraticCurveTo(-46, -1, -46, -13); c.closePath();
}
function nyzProp(c, x, y, R, t, fl, stopped) {   // a pusher propeller seen edge on: a see-through blurred disc, the blades flicking past
  if (stopped) { c.strokeStyle = fl ? '#ffffff' : '#1c1a16'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x, y - R * 0.9); c.lineTo(x - 1.5, y + R * 0.4); c.lineTo(x + 1, y + R * 0.7); c.stroke(); return; }
  c.fillStyle = fl ? 'rgba(255,255,255,0.4)' : 'rgba(40,40,36,0.2)'; c.beginPath(); c.ellipse(x, y, 2.6, R, 0, 0, Math.PI * 2); c.fill();
  c.lineWidth = 2.3;
  for (const [lag, al] of [[0.5, 0.2], [0.25, 0.45], [0, 1]]) {
    const a = t - lag, h = Math.cos(a) * R, dx = Math.sin(a) * 1.4;
    c.strokeStyle = fl ? `rgba(255,255,255,${al})` : `rgba(26,26,22,${al})`; c.beginPath(); c.moveTo(x - dx, y - h); c.lineTo(x + dx, y + h); c.stroke();
  }
}
function nyzPod(c, x, y, s, col, dk, fl, t, stopped) {   // an engine pod on its strut (s = size), propeller at the back
  c.strokeStyle = dk; c.lineWidth = 2.6 * s; c.beginPath(); c.moveTo(x + 4 * s, y); c.lineTo(x + 16 * s, y + 1); c.stroke();
  fillRR(c, x - 11 * s, y - 5 * s, 22 * s, 10 * s, 5 * s, col);
  if (!fl) {
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(x - 11 * s, y + 1.5 * s, 22 * s, 3 * s);
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x - 8 * s, y - 4.5 * s, 16 * s, 1.2 * s);
    c.fillStyle = 'rgba(0,0,0,0.5)'; for (let i = 0; i < 3; i++) c.fillRect(x - 2 * s + i * 3 * s, y - 3 * s, 1.4 * s, 4 * s);   // vents
  }
  fillRR(c, x + 7 * s, y - 3.6 * s, 6 * s, 7.2 * s, 3 * s, dk);   // the nose cone
  nyzProp(c, x - 12.5 * s, y, 12 * s, t, fl, stopped);
  circle(c, x - 12 * s, y, 1.8 * s, dk);
}
function drawZombieBlimp(c, z, k, atk) {
  const fl = k.fl, dead = z.dead, F = col => (fl ? '#ffffff' : col), ph = z.phase || 0, C = nyzBlimpCols(z.skin || '#8a8a7a');
  const drop = z.pose === 1 && !dead, d = dead ? Math.min(1, (z.deadT || 0) / 1.1) : 0, moving = !dead && Math.abs(z.vx || 0) > 3;
  const hurt = !dead && z.hp < (z.maxHp || 1) * 0.4;
  const carry = z.T.carry || 16, left = dead ? 0 : clamp(carry - (z.carried || 0), 0, carry), riders = Math.ceil(left * NYZ_GON_WIN.length / carry);
  const skin = k.fur, dark = k.dark, red = dead ? F('#3a2420') : k.two;
  const gon = F(dead ? '#2a2622' : '#5a5246'), gonDk = F(dead ? '#1a1816' : '#3c362e'), gonLt = F(dead ? '#34302a' : '#7a7062'), steel = F(dead ? '#24221e' : '#4a4c4e');
  const inside = F(dead ? '#0c0b0a' : '#16140f'), glass = F(dead ? '#0e0e0e' : '#2c3e46'), face = F(dead ? '#3a4232' : '#7fae6a'), faceDk = F(dead ? '#262c20' : '#5a8a4a');
  const spin = G.t * (moving ? 34 : 26) + ph * 5;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (!dead) {   // it bobs and rolls gently, nose down a touch as it flies
    c.translate(0, Math.sin(G.t * 1.2 + ph) * 2.5);
    c.translate(0, -60); c.rotate(Math.sin(G.t * 0.9 + ph) * 0.015 + Math.min(0.035, Math.abs(z.vx || 0) / 1400)); c.translate(0, 60);
  }
  // the searchlight's beam, sweeping the street below (it reaches the ground)
  if (!dead && !fl) {
    const b = 1.28 + Math.sin(G.t * 0.6 + ph) * 0.24, s = z.h / 110 || 1, gy = (groundAt(z.x) - z.y) / s;
    const L = clamp(gy / Math.max(0.3, Math.sin(b)), 60, 520), ex = 42 + Math.cos(b) * L, ey = Math.sin(b) * L, nx = -Math.sin(b), ny = Math.cos(b), hw = 18 + L * 0.1;
    c.save(); c.globalCompositeOperation = 'lighter';
    const a = 0.07 + 0.07 * (G.night || 0);
    c.fillStyle = `rgba(255,246,206,${a})`; c.beginPath(); c.moveTo(42 + nx * 2.5, ny * 2.5); c.lineTo(ex + nx * hw, ey + ny * hw); c.lineTo(ex - nx * hw, ey - ny * hw); c.lineTo(42 - nx * 2.5, -ny * 2.5); c.fill();
    c.fillStyle = `rgba(255,246,206,${a})`; c.beginPath(); c.moveTo(42 + nx, ny); c.lineTo(ex + nx * hw * 0.45, ey + ny * hw * 0.45); c.lineTo(ex - nx * hw * 0.45, ey - ny * hw * 0.45); c.lineTo(42 - nx, -ny); c.fill();
    c.fillStyle = `rgba(255,246,206,${a * 1.6})`; c.beginPath(); c.ellipse(ex, ey - 3, hw * 1.05, 6, 0, 0, Math.PI * 2); c.fill();   // the spot on the ground
    c.restore();
  }
  // the far engine pod (behind the gondola) and the rigging
  nyzPod(c, -52, -20, 0.85, F(dead ? '#24221e' : '#4a463e'), F(dead ? '#141210' : '#2a2824'), fl, spin + 1.3, dead);
  c.strokeStyle = F(dead ? '#1a1816' : '#2e2c28'); c.lineWidth = 1; c.beginPath();
  for (const [x0, x1] of [[-48, -38], [-22, -24], [6, 4], [30, 30], [52, 42]]) { c.moveTo(x0, -29 - d * 2); c.lineTo(x1, -24); }
  c.stroke();
  // ---- The envelope (squashed and sagging as it deflates) ----
  c.save();
  if (d > 0) { c.translate(0, -36); c.scale(1, 1 - d * 0.3); c.translate(0, 36); }   // (down onto the gondola)
  // the fins: top, bottom and the side one, patched, with the rudder's hinge
  c.save(); if (d > 0) { c.translate(-100, -69); c.rotate(d * 0.18); c.translate(100, 69); }
  for (const P of [[-84, -101, -116, -122, -138, -122, -131, -77], [-84, -37, -116, -16, -138, -16, -131, -61]]) {
    poly(c, P, dark);
    if (!fl) {
      c.strokeStyle = C.dk2; c.lineWidth = 0.9; c.beginPath(); c.moveTo(P[0] - 14, (P[1] + P[3]) / 2 + (P[1] < -69 ? 4 : -4)); c.lineTo(P[4] + 4, P[5]); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); c.moveTo(P[2], P[3]); c.lineTo(P[4], P[5]); c.stroke();
    }
  }
  if (!fl) vehPatch(c, -126, -116, 7, 6, C.lt, fl);
  poly(c, [-94, -71, -144, -73, -144, -65, -94, -67], F(C.dk2));
  c.restore();
  nyzEnvelope(c, d); c.fillStyle = skin; c.fill();
  if (!fl) {
    c.save(); nyzEnvelope(c, d); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.26)'; c.beginPath(); c.ellipse(10, -27, 160, 22, 0, 0, Math.PI * 2); c.fill();   // darker underneath
    c.fillStyle = 'rgba(255,255,255,0.16)'; c.beginPath(); c.ellipse(30, -106 + d * 26, 112, 11, 0, 0, Math.PI * 2); c.fill();   // light on top (it shows at night)
    for (const [x, y, w, h, lt] of NYZ_PATCHES) {   // patches stitched on
      fillRR(c, x, y, w, h, 1.5, lt ? C.lt : C.dk);
      c.strokeStyle = 'rgba(30,30,24,0.55)'; c.lineWidth = 0.7; c.setLineDash([1.4, 1.4]); rr(c, x + 1, y + 1, w - 2, h - 2, 1); c.stroke(); c.setLineDash([]);
    }
    c.strokeStyle = 'rgba(30,30,24,0.28)'; c.lineWidth = 1;   // the seams: along it, and the frame's rings across it
    for (const f of [0.68, 0.34]) { c.save(); c.translate(0, -69); c.scale(1, f); c.translate(0, 69); nyzEnvelope(c, d); c.restore(); c.stroke(); }
    c.beginPath(); for (const x of [-96, -52, -8, 36, 80]) { c.moveTo(x, -116); c.quadraticCurveTo(x + 7, -69, x, -22); } c.stroke();
    // the painted zombie face on the nose: green skin, big glowing eyes, angry brows, a huge toothy grin, stitches, drips
    c.fillStyle = face; c.beginPath(); c.ellipse(112, -70, 40, 46, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = faceDk; c.lineWidth = 2; c.stroke();
    c.fillStyle = face; for (const [x, l] of [[86, 9], [96, 15], [108, 7], [76, 6]]) { const y = -70 + Math.sqrt(Math.max(0, 1 - ((x - 112) / 40) ** 2)) * 46 - 3; fillRR(c, x - 1.3, y, 2.6, l, 1.3, face); circle(c, x, y + l, 1.9); }   // paint drips
    c.fillStyle = F(dead ? '#7a7466' : '#efe9d4'); c.beginPath(); c.ellipse(99, -85, 8, 9.5, -0.1, 0, Math.PI * 2); c.moveTo(127.5, -83); c.ellipse(121, -83, 6, 8, 0.1, 0, Math.PI * 2); c.fill();
    zEye(c, 102, -84, 3.3, z.eye, dead); zEye(c, 123, -82.5, 2.6, z.eye, dead);
    c.strokeStyle = '#2a2a22'; c.lineWidth = 3; c.beginPath(); c.moveTo(89, -99); c.lineTo(106, -95); c.moveTo(116, -94.5); c.lineTo(128, -97.5); c.stroke();
    c.fillStyle = '#2a0f12'; c.beginPath(); c.moveTo(84, -64); c.quadraticCurveTo(110, -58, 134, -64); c.quadraticCurveTo(128, -46, 110, -44); c.quadraticCurveTo(90, -46, 84, -64); c.fill();
    c.fillStyle = '#efe9d4'; c.beginPath();
    for (let x = 88; x < 131; x += 6.5) { const y = -63.6 + ((x - 109) / 25) ** 2 * 1.5 + 2.4; c.moveTo(x, y - 2.6); c.lineTo(x + 5, y - 2.4); c.lineTo(x + 2.5, y + 2.6); }   // the top teeth
    for (const x of [96, 108, 119]) { c.moveTo(x, -45.8); c.lineTo(x + 5, -46); c.lineTo(x + 2.5, -50.5); }
    c.fill();
    c.strokeStyle = faceDk; c.lineWidth = 1.2; c.beginPath(); c.moveTo(78, -80); c.lineTo(90, -70); for (let i = 1; i < 4; i++) { const x = 78 + i * 3, y = -80 + i * 2.5; c.moveTo(x - 2, y + 2); c.lineTo(x + 2, y - 2); } c.stroke();   // stitches on a cheek
    // the banner (made up): red cloth hung on the side, waving a little
    const wv = i => (dead ? 0 : Math.sin(G.t * 2.6 + ph + i * 0.9) * 1.2);
    c.fillStyle = red; c.beginPath(); c.moveTo(-86, -85 + wv(0)); c.lineTo(36, -85 + wv(4));
    for (let i = 4; i >= 0; i--) c.lineTo(-86 + i * 30.5, -61 + wv(i) + (i % 2 ? 1.2 : 0));
    c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 1; c.stroke();
    c.save(); c.translate(-25, -72.5 + wv(2)); c.scale(z.facing < 0 ? -1 : 1, 1);   // (the word reads the right way round both ways)
    c.font = `13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = dead ? '#8a7a6a' : '#f6ecd0'; c.fillText('BRAAAINS!', 0, 1);
    c.restore();
    // a tear (bigger when it's badly hurt), and soot and wrinkles as it burns and collapses
    c.fillStyle = '#16140f'; c.beginPath(); c.moveTo(-30, -48); c.lineTo(-24, -51); c.lineTo(-19, -47); c.lineTo(-23, -43); c.lineTo(-29, -44); c.fill();
    if (hurt || dead) { c.beginPath(); c.moveTo(60, -100); c.lineTo(72, -104); c.lineTo(80, -97); c.lineTo(74, -90); c.lineTo(63, -92); c.fill(); }
    if (dead) {
      c.fillStyle = `rgba(16,12,10,${0.25 + d * 0.4})`; c.fillRect(-150, -130, 300, 120);
      c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.6; c.beginPath();
      for (let i = 0; i < 9; i++) { const x = -110 + i * 26; c.moveTo(x, -104 + d * 30); c.quadraticCurveTo(x + 10 - (i % 2) * 18, -70, x + 4, -32); }
      c.stroke();
    }
    c.restore();
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.2; nyzEnvelope(c, d); c.stroke();
    if (!dead) {   // a flap of fabric off the tear, flapping
      const fw = Math.sin(G.t * 7 + ph) * 3;
      poly(c, [-24, -51, -19, -47, -16 + fw * 0.3, -40 + fw, -21, -42], C.lt);
    }
  }
  c.restore();
  // ropes hanging off the nose and the tail (mooring lines), swaying
  if (!fl) {
    const sw = dead ? 0 : Math.sin(G.t * 1.4 + ph) * 4;
    c.strokeStyle = dead ? '#1a1816' : '#6a5a40'; c.lineWidth = 1.1; c.beginPath();
    c.moveTo(134, -56); c.quadraticCurveTo(136 + sw * 0.5, -36, 128 + sw, -14);
    c.moveTo(-120, -60); c.quadraticCurveTo(-122 + sw * 0.4, -44, -126 + sw * 0.8, -30); c.stroke();
    c.strokeStyle = steel; c.lineWidth = 1.4; c.beginPath(); c.moveTo(128 + sw, -14); c.lineTo(125 + sw, -10); c.moveTo(128 + sw, -14); c.lineTo(131 + sw, -10); c.moveTo(128 + sw, -14); c.lineTo(128 + sw, -9.5); c.stroke();   // a grapple
  }
  // ---- The gondola: windows with zombies, the cockpit and its captain, the side door, the bomb bay ----
  nyzGondola(c); c.fillStyle = gon; c.fill();
  if (!fl) {
    c.save(); nyzGondola(c); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(-48, -7, 100, 7);
    c.fillStyle = 'rgba(255,255,255,0.14)'; c.fillRect(-46, -25, 94, 1.6);
    c.fillStyle = red; c.fillRect(-48, -8, 100, 2.4);   // a red stripe
    c.fillStyle = dead ? '#141210' : 'rgba(30,26,20,0.7)'; for (let x = -42; x < 46; x += 6) circle(c, x, -22.8, 0.7);   // rivets
    vehRust(c, -30, -5, 4, 1.2, dead ? 'rgba(20,16,12,0.6)' : 'rgba(150,88,40,0.55)', fl); vehRust(c, 24, -6, 3, 1, dead ? 'rgba(20,16,12,0.6)' : 'rgba(150,88,40,0.55)', fl);
    c.restore();
    c.strokeStyle = gonDk; c.lineWidth = 1.2; nyzGondola(c); c.stroke();
  }
  NYZ_GON_WIN.forEach((x, i) => {   // zombies pressed against the windows (one fewer as they jump)
    fillRR(c, x, -21, 10.4, 10, 1.8, inside);
    if (!dead && i >= NYZ_GON_WIN.length - riders) {
      c.save(); rr(c, x, -21, 10.4, 10, 1.8); c.clip();
      vehHead(c, x + 5.2, -15 + Math.sin(G.t * 3 + ph + i * 2) * 0.6, 4.2, F(NYZ_SKINS[i]), z.eye, i === 1 ? 1 : 0, fl, 0.5 + 0.3 * Math.sin(G.t * 5 + i));
      c.restore();
      circle(c, x + 1.8, -12.6, 1.5, F(NYZ_SKINS[i])); circle(c, x + 8.6, -12.3 + Math.sin(G.t * 6 + i) * 0.5, 1.5, F(NYZ_SKINS[i]));   // hands on the glass
    }
    if (!fl) { c.fillStyle = dead ? 'rgba(20,20,20,0.4)' : 'rgba(150,200,215,0.22)'; c.fillRect(x, -21, 10.4, 10); poly(c, [x + 2.4, -21, x + 4.6, -21, x + 1.8, -11, x, -11], 'rgba(255,255,255,0.2)'); }
    c.strokeStyle = gonDk; c.lineWidth = 1; rr(c, x, -21, 10.4, 10, 1.8); c.stroke();
  });
  // the cockpit: the captain (white cap) behind a slanted windscreen
  const cock = () => { c.beginPath(); c.moveTo(16, -22); c.lineTo(37, -22); c.quadraticCurveTo(46, -21.5, 49, -13); c.lineTo(49, -10.5); c.lineTo(16, -10.5); c.closePath(); };
  cock(); c.fillStyle = inside; c.fill();
  if (!dead) {
    c.save(); cock(); c.clip();
    const cy = Math.sin(G.t * 2.4 + ph) * 0.4;
    fillRR(c, 26, -13.5, 12, 4, 2, F('#2a3448'));
    vehHead(c, 32, -17 + cy, 4.4, F('#86ad6e'), z.eye, 0, fl, 0.3);
    fillRR(c, 27, -22.6 + cy, 10, 2.8, 1, F('#f0ece0')); fillRR(c, 34.5, -20.8 + cy, 5, 1.4, 0.6, F('#1a1a1e'));   // his captain's cap
    if (!fl) for (const [x, col] of [[44, '#ff5a3a'], [46, '#7CFC4A']]) circle(c, x, -12, 0.8, col);
    c.restore();
  }
  if (!fl) { c.fillStyle = dead ? 'rgba(20,20,20,0.4)' : 'rgba(150,200,215,0.25)'; cock(); c.fill(); poly(c, [38, -21.8, 41, -21.4, 35, -10.5, 32.5, -10.5], 'rgba(255,255,255,0.2)'); }
  c.strokeStyle = gonDk; c.lineWidth = 1.2; cock(); c.stroke();
  // the side door: shut (a porthole), or slid back with a zombie paratrooper sitting in it, about to jump
  if (drop) {
    fillRR(c, -1, -22, 14, 19, 1.5, inside);
    fillRR(c, -14.5, -22.3, 13, 19.6, 1.5, gonLt);   // slid back over the window
    if (!fl) { c.strokeStyle = gonDk; c.lineWidth = 1; rr(c, -14.5, -22.3, 13, 19.6, 1.5); c.stroke(); }
    const sw = Math.sin(G.t * 4 + ph);
    c.save(); c.translate(6, -4); c.scale(1.15, 1.15);
    for (const [s, col] of [[-1, F('#3e4230')], [1, F('#5a5e3e')]]) { c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-1 + s, -1); c.lineTo(2 + s, 3); c.lineTo(1.5 + s + sw * s * 0.8, 9); c.stroke(); fillRR(c, 0.5 + s + sw * s * 0.8, 8, 4, 2.2, 0.8, F('#1e1e1a')); }   // legs dangling
    fillRR(c, -6, -11, 4.5, 9, 1.5, F('#9a9064'));   // the parachute pack
    fillRR(c, -3, -11, 7, 10, 2.5, F('#6b7046'));
    vehHead(c, 1.5, -14.5, 3.6, F('#8fb573'), z.eye, 1, fl, 0.6 + 0.3 * sw);
    c.strokeStyle = F('#8fb573'); c.lineWidth = 1.8; c.beginPath(); c.moveTo(2, -8); c.lineTo(6.5, -14.5); c.stroke();   // a hand on the door frame
    c.restore();
  } else {
    fillRR(c, -1, -22, 14, 19, 1.5, gonLt);
    if (!fl) { c.strokeStyle = gonDk; c.lineWidth = 1; rr(c, -1, -22, 14, 19, 1.5); c.stroke(); }
    circle(c, 6, -15.5, 3.4, gonDk); circle(c, 6, -15.5, 2.4, dead ? inside : glass); fillRR(c, 10, -11, 1.6, 3.4, 0.6, steel);
  }
  // the bomb bay under the gondola: shut, or open with the doors hanging down and bombs in it
  if (drop) {
    fillRR(c, -33, -2.5, 20, 3, 1, inside);
    c.save(); c.translate(-33, -1); c.rotate(1.25); fillRR(c, 0, -1, 10, 2, 0.8, gonDk); c.restore();
    c.save(); c.translate(-13, -1); c.rotate(Math.PI - 1.25); fillRR(c, 0, -1, 10, 2, 0.8, gonDk); c.restore();
    for (const [x, y] of [[-27, 2.5], [-19, 4]]) { c.fillStyle = F('#2a2a2a'); c.beginPath(); c.ellipse(x, y, 2.4, 4.2, 0, 0, Math.PI * 2); c.fill(); poly(c, [x - 2.4, y - 4, x + 2.4, y - 4, x + 1.2, y - 6.5, x - 1.2, y - 6.5], F('#3a3a3a')); if (!fl) circle(c, x - 0.8, y + 0.5, 0.8, '#5a5a5a'); }
  } else if (!fl) { c.strokeStyle = gonDk; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-33, -1.6); c.lineTo(-13, -1.6); c.moveTo(-23, -1.6); c.lineTo(-23, -3.6); c.stroke(); }
  // the searchlight under the cockpit
  fillRR(c, 37, -2.6, 7, 4.4, 2, steel);
  if (!dead) { circle(c, 42.5, 0, 2, F('#fff6c8')); if (!fl) { c.save(); c.globalCompositeOperation = 'lighter'; glow(c, 42.5, 0.6, 10, '255,246,200', 0.55); c.restore(); } }
  // the near engine pod (smoking and burning when it's badly hurt)
  nyzPod(c, -59, -12, 1, F(dead ? '#2a2824' : '#5e5a50'), F(dead ? '#161412' : '#34322c'), fl, spin, dead);
  if (hurt) { vehPuffs(c, -62, -16, 6, 1.4, -40, -36, 3, 13, '30,28,26', 0.6, ph); vehFlames(c, -58, -15, 10, 8, 2, ph); }
  // shot down: burning all along its top, black smoke pouring off it
  if (dead) {
    const top = x => -36 + (-33 - (42 - d * 20) * Math.sqrt(Math.max(0, 1 - (x / 140) ** 2))) * (1 - d * 0.3);   // (the envelope's top, squashed down)
    vehPuffs(c, -20, top(-20) - 4, 7, 0.9, -50, -70, 6, 24, '22,20,18', 0.65, ph);
    vehPuffs(c, 60, top(60) - 4, 5, 1.1, -40, -60, 5, 20, '30,26,24', 0.55, ph + 0.4);
    for (const [x, w, h, n] of [[-70, 30, 16, 3], [-10, 40, 22, 4], [60, 28, 15, 3]]) vehFlames(c, x, top(x) + 4, w, h, n, ph + x);
    vehFlames(c, -59, -15, 12, 9, 2, ph + 2);
    vehSparks(c, 0, top(0), 60, 6, ph);
  }
  c.restore();
}

// ---- v0.22 LAS VEGAS: the Zombie Bunny (ZTYPES.bunny) -------------------------------------------------------------------
// The Great Zombini pulls them out of his hat by the dozen. A scruffy zombie rabbit (z.skin = its fur: white, sandy or grey;
// z.shirt = the pink of its nose and the insides of its ears): one tall ear with a bite out of the tip, one floppy one, a
// glowing red eye, big yellow buck teeth, a cotton tail, a rotten patch and stitches. It only moves in hops (rooHop in
// js/zombies.js), so it squashes and stretches: squashed flat just after it lands (z.hopCd counts down to the next hop),
// stretched out springing up (back legs kicked out, ears streaming back), feet forward coming down (ears flying up). A
// bite: the head lunges and the teeth snap. Dead (drawAnimal tips it over): stiff legs, tongue out. A Wi-Fi guest doesn't
// get z.vy or z.hopCd: there it's drawn tucked in through the whole hop, and standing on the ground.
const LVZ_BUN_COLS = {};
const lvzBunCols = (skin, pink) => LVZ_BUN_COLS[skin + pink] || (LVZ_BUN_COLS[skin + pink] = { lite: shade(skin, 0.1), mid: shade(skin, -0.14), pinkDk: shade(pink, -0.25) });
const LVZ_BUN_EAR = [-2.6, 0.5, -3.6, -8, -1, -13.5, 0.2, -11.2, 1.4, -12.8, 3.6, -7, 2.6, 0.5];   // the tall ear (a bite out of its tip): from its root, up
function drawZombieBunny(c, z, k, atk) {
  const dead = z.dead, air = !z.onGround && !dead, fl = k.fl, W = col => (fl ? '#ffffff' : col), C = lvzBunCols(z.skin, z.shirt);
  const vy = air && Number.isFinite(z.vy) ? z.vy : 0, up = clamp(-vy / 300, -1, 1), U = Math.max(0, up), D = Math.max(0, -up);
  const squash = air || dead ? 0 : clamp((z.hopCd || 0) / 0.3, 0, 1);
  const sy = air ? 1 + U * 0.2 - D * 0.05 : 1 - squash * 0.13 + (dead ? 0 : Math.sin(G.t * 10 + z.phase) * 0.015), sx = 1 - (sy - 1) * 0.7;
  const fur = k.fur, dk = k.dark, pink = W(z.shirt), lite = W(C.lite), mid = W(C.mid);
  c.save(); c.scale(sx, sy);
  if (air) { c.translate(-2, -12); c.rotate(-0.38 * up); c.translate(2, 12); }   // nose up springing, nose down landing
  c.lineCap = 'round';
  circle(c, -11.2, -14.6, 3.6, lite); circle(c, -13, -16.4, 1.9, lite);   // the cotton tail
  const leg = (ox, col) => {   // a big haunch and a long back foot: flat on the ground, kicked out behind going up
    c.fillStyle = col; c.beginPath(); c.ellipse(-6 + ox, -8, 6.6, 6.2, 0, 0, Math.PI * 2); c.fill();
    c.save(); c.translate(-9 + ox - U + D * 2.2, -2.2 - U * 1.6); c.rotate(dead ? -0.7 : U * 2.05 - D * 0.3);
    c.beginPath(); c.ellipse(5, 0, 6.8, 2.1, 0, 0, Math.PI * 2); c.fill();
    c.restore();
  };
  leg(2.6, dk);
  c.fillStyle = fur; c.beginPath(); c.ellipse(-2, -12.5, 10.2, 8.6, -0.32, 0, Math.PI * 2); c.fill();   // the body
  c.fillStyle = lite; c.beginPath(); c.ellipse(3.6, -10.6, 4.6, 6, -0.3, 0, Math.PI * 2); c.fill();   // the tummy
  rotPatch(c, -6, -14.5, 3.4, 2.4, -0.35, '#94b07a', fl);
  if (!fl) {   // stitches down its tummy
    c.strokeStyle = '#3a2228'; c.lineWidth = 0.75; c.beginPath(); c.moveTo(1, -16.5); c.lineTo(5.2, -7.5);
    for (let i = 0; i < 4; i++) { const x = 1.6 + i * 1.05, y = -15 + i * 2.2; c.moveTo(x - 1.2, y + 0.4); c.lineTo(x + 1.2, y - 0.4); }
    c.stroke();
  }
  leg(0, fur);
  c.fillStyle = mid; c.beginPath(); c.ellipse(-6.5, -9.5, 3.4, 2.4, -0.5, 0, Math.PI * 2); c.fill();   // a bald, sore patch on the haunch
  const px = 6.5 + D * 2.6 - U * 0.6 + atk * 2.5, py = -2.2 - U * 6.4 - D * 1.2;   // the front paws: tucked in going up, reaching down to land
  c.fillStyle = dk; c.beginPath(); c.ellipse(px - 2.6, py - 0.4, 2.5, 1.7, 0.2, 0, Math.PI * 2); c.fill();
  c.fillStyle = fur; c.beginPath(); c.ellipse(px, py, 2.8, 1.8, 0.2, 0, Math.PI * 2); c.fill();
  // the head (it lunges on a bite)
  c.save(); c.translate(7.5 + atk * 2.6, -20.5 + atk * 0.8 + squash * 0.9); c.rotate((dead ? 0.35 : 0.08 + Math.sin(G.t * 2.5 + z.phase) * 0.05) + atk * 0.18);
  // the floppy ear, behind: up, then flopping over backwards (it streams out going up, flies up coming down)
  const flop = dead ? 3 : -U * 2.5 + D * 3.5 + Math.sin(G.t * 5 + z.phase) * 0.8 + atk * 1.5;
  c.strokeStyle = dk; c.lineWidth = 3.6; c.beginPath(); c.moveTo(-1.5, -4.5); c.quadraticCurveTo(-1, -12.5 + D * 1.5, -7.5 - U * 2, -9 + flop); c.stroke();
  if (!fl) { c.strokeStyle = C.pinkDk; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-1.6, -8.5); c.quadraticCurveTo(-1.6, -11.2 + D * 1.5, -6.2 - U * 2, -8.8 + flop); c.stroke(); }
  c.fillStyle = fur; c.beginPath(); c.ellipse(0, 0, 7.2, 6.4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = lite; c.beginPath(); c.ellipse(4.6, 1.8, 3.9, 3.3, 0, 0, Math.PI * 2); c.fill();   // the muzzle
  c.fillStyle = pink; c.beginPath(); c.ellipse(8.3, 0, 1.5, 1.15, 0, 0, Math.PI * 2); c.fill();   // the nose
  if (!fl) {
    c.fillStyle = 'rgba(40,16,24,0.55)'; c.beginPath(); c.ellipse(2.8, -1.9, 2.7, 2.4, 0, 0, Math.PI * 2); c.fill();   // a sunken eye
    c.strokeStyle = 'rgba(60,40,40,0.55)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(7.6, 1.6); c.lineTo(12.5, 0.6); c.moveTo(7.6, 2.4); c.lineTo(12.2, 2.8); c.stroke();   // whiskers
    c.strokeStyle = '#3a2228'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-4.6, -3.6); c.lineTo(-2.4, -0.6); c.moveTo(-4.4, -1.4); c.lineTo(-2.8, -2.6); c.stroke();   // a stitched cut
  }
  zEye(c, 3, -1.9, 1.5, z.eye, dead);
  const open = dead ? 0.6 : atk;   // big yellow buck teeth; the jaw drops on a bite
  c.fillStyle = '#2a0f12'; c.fillRect(4.3, 3.9, 4, 0.8 + open * 2.8);
  fillRR(c, 4.9, 3.4, 1.5, 3.4, 0.5, W('#f2e2a0')); fillRR(c, 6.6, 3.4, 1.5, 3.4, 0.5, W('#e8d48a'));
  if (dead && !fl) { c.fillStyle = '#e8708a'; c.beginPath(); c.ellipse(6.2, 7.2, 1.3, 2, 0.3, 0, Math.PI * 2); c.fill(); }   // tongue out
  // the tall ear, in front (one bite out of it): back when it springs up, flicking now and then
  c.save(); c.translate(-0.8, -5); c.rotate(dead ? -1.15 : -0.22 - 0.5 * U + 0.25 * D - atk * 0.4 + Math.sin(G.t * 3 + z.phase) * 0.06 + (Math.sin(G.t * 1.7 + z.phase * 3) > 0.9 ? 0.3 : 0));
  poly(c, LVZ_BUN_EAR, fur);
  c.fillStyle = pink; c.beginPath(); c.ellipse(0.3, -5.6, 1.1, 4.2, 0.05, 0, Math.PI * 2); c.fill();
  if (!fl) { c.strokeStyle = '#3a2228'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-2.8, -8.6); c.lineTo(2.6, -7.6); c.moveTo(-1.4, -9.4); c.lineTo(-1, -7.2); c.moveTo(1, -9); c.lineTo(1.4, -6.8); c.stroke(); }
  c.restore();
  c.restore();
  c.lineCap = 'butt';
  c.restore();
}

// ---- The Zombie Monkey (v0.25; stats in ZTYPES in js/zombies.js, how it climbs a tower and jams the gun: towerClimb in js/fort.js) ----
// About 28 wide and 40 tall (the curl of its tail is the top). A scruffy zombie monkey escaped from the zoo: patchy brown fur
// (k.fur, k.dark) with a dark edge so it shows at night, a bald patch of bare skin (k.two) with the ribs showing and a green
// rotten one stitched up, a long curly tail, big round ears, a bare face (k.two) with two glowing eyes under a heavy brow, a
// grin stitched wide across its cheek full of sharp teeth, and long arms.
//   pose 0 (and any pose but 4 and 5) = knuckle-running on all fours, tail up in a curl; in the air (!z.onGround) = pouncing,
//     arms out in front to grab, legs trailing (nose up going up, down coming down: z.vy). atk = a bite (the head lunges).
//   pose 4 = CLIMBING a tower's leg (the game draws the leg upright at x +8, just in front of it): body upright, hand over hand
//     (z.walkT), feet gripping. Hands on the leg at x 8 (fists x 5.5..10.5), y -44..-30; feet at x 8 (6..10), y -10..+1.
//   pose 5 = SITTING ON THE GUN on top of the tower (the game draws the gun at x +14..+40, y -10..-20): crouched on its haunches
//     (feet at x 4.5..9.5 on y 0), the far hand grips the gun at about (17, -15) and shakes it, the near hand yanks a bunch of
//     red and yellow wires out of it (they come out at (17, -13)), a bolt pops off now and then, angry and chewing;
//     atk = it bites down on the gun (its teeth at about x 13..17.5, y -19..-16).
//   Dead (any pose): limp on all fours, X eyes, jaw hanging (drawAnimal tips it over).
// It's drawn in batches to stay cheap (about 2x a Zombie Dog): all four limbs are worked out first (mkyIK into MKY_L), then
// the far ones are one stroke, the near ones two (a dark edge, then the fur), and the paws one fill each side.
const MKY_COLS = {};
const mkyCols = (skin, two) => MKY_COLS[skin + two] || (MKY_COLS[skin + two] = { deep: shade(skin, -0.55), lite: shade(skin, 0.24),
  bareDk: shade(two, -0.28), palm: shade(two, -0.4), palmDk: shade(two, -0.55) });
const MKY_P = { fur: '', dark: '', deep: '', lite: '', bare: '', bareDk: '', palm: '', palmDk: '', fl: false };   // this call's colours (white in a hit flash)
const MKY_L = new Float64Array(24);   // the four limbs (0 far leg, 1 far arm, 2 near leg, 3 near arm): shoulder/hip x, y, elbow/knee x, y, hand/foot x, y
const MKY_STITCH = '#2a1418', MKY_MOUTH = '#2a0f12', MKY_TOOTH = '#f4ecd8', MKY_ROT = 'rgba(120,170,70,0.9)';
// Limb i from (sx, sy) reaching for (tx, ty) (like limbIK, without making an array). bend 1 = the elbow sticks out backwards
// (arms), -1 = forwards (knees).
function mkyIK(i, sx, sy, tx, ty, l1, l2, bend) {
  const dx = tx - sx, dy = ty - sy, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.5);
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * bend;
  const ex = sx + Math.cos(a + b) * l1, ey = sy + Math.sin(a + b) * l1, ha = Math.atan2(ty - ey, tx - ex), L = MKY_L, o = i * 6;
  L[o] = sx; L[o + 1] = sy; L[o + 2] = ex; L[o + 3] = ey; L[o + 4] = ex + Math.cos(ha) * l2; L[o + 5] = ey + Math.sin(ha) * l2;
}
// Strokes limbs i and j (long thin arms and legs) in one go: with a dark edge first if edge is a colour.
function mkyLimbs(c, i, j, col, edge) {
  const L = MKY_L;
  c.beginPath();
  for (let o = i * 6, n = 0; n < 2; n++, o = j * 6) { c.moveTo(L[o], L[o + 1]); c.lineTo(L[o + 2], L[o + 3]); c.lineTo(L[o + 4], L[o + 5]); }
  if (edge) { c.strokeStyle = edge; c.lineWidth = 5.4; c.stroke(); }
  c.strokeStyle = col; c.lineWidth = 3.9; c.stroke();
}
// Adds a hand or foot (a bare leathery oval: rx long, ry wide, turned a) at the end of limb i to the current path.
function mkyPaw(c, i, dx, dy, rx, ry, a) {
  const x = MKY_L[i * 6 + 4] + dx, y = MKY_L[i * 6 + 5] + dy;
  c.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a)); c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
}
// The long tail from (x0, y0) along a curve (through (x1, y1) and (x2, y2) to (x3, y3)), ending in a curl of size r
// (dir 1 = it curls clockwise, -1 = anticlockwise): two half turns, each smaller. A dark edge, then the fur.
function mkyTail(c, x0, y0, x1, y1, x2, y2, x3, y3, r, dir, P) {
  const ang = Math.atan2(y3 - y2, x3 - x2), ccw = dir < 0;
  let cx = x3 - Math.sin(ang) * dir * r, cy = y3 + Math.cos(ang) * dir * r;
  const a0 = ang - dir * Math.PI / 2, e = a0 + dir * Math.PI, r2 = r * 0.5;
  c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x1, y1, x2, y2, x3, y3);
  c.arc(cx, cy, r, a0, e, ccw);
  cx += Math.cos(e) * (r - r2); cy += Math.sin(e) * (r - r2);
  c.arc(cx, cy, r2, e, e + dir * Math.PI * 0.85, ccw);
  c.strokeStyle = P.deep; c.lineWidth = 3.7; c.stroke();
  c.strokeStyle = P.dark; c.lineWidth = 2.3; c.stroke();
}
// The scruffy body centred on (x, y), turned a (its own +x = towards its head, -y = its back): a dark edge, shaggy fur, a paler
// belly, a bald patch of bare skin with the ribs showing, and a green rotten patch stitched up. rx = half its length.
function mkyTorso(c, x, y, rx, ry, a, P) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.beginPath(); shagPath(c, 0, 0, rx + 1, ry + 1, 13, 0, 0.13); c.fillStyle = P.deep; c.fill();
  c.beginPath(); shagPath(c, 0, 0, rx, ry, 13, 0, 0.13); c.fillStyle = P.fur; c.fill();
  c.fillStyle = P.lite; c.beginPath(); c.ellipse(rx * 0.12, ry * 0.5, rx * 0.62, ry * 0.34, 0, 0, Math.PI * 2); c.fill();   // the paler belly
  if (!P.fl) {
    c.fillStyle = P.bare; c.beginPath(); c.ellipse(-rx * 0.42, -ry * 0.2, rx * 0.34, ry * 0.44, 0.25, 0, Math.PI * 2); c.fill();   // a bald patch, ribs showing
    c.fillStyle = MKY_ROT; c.beginPath(); c.ellipse(rx * 0.38, -ry * 0.1, rx * 0.22, ry * 0.38, -0.2, 0, Math.PI * 2); c.fill();   // a rotten one, stitched
    c.strokeStyle = MKY_STITCH; c.lineWidth = 0.75; c.beginPath();
    for (let i = 0; i < 3; i++) { const px = -rx * (0.6 - i * 0.15); c.moveTo(px, -ry * 0.48); c.lineTo(px + 0.7, ry * 0.12); }
    const sx = rx * 0.38, sy = -ry * 0.5, ey = ry * 0.3;   // the stitches go along the body's length, across the rot
    c.moveTo(sx - 0.3, sy); c.lineTo(sx + 0.3, ey);
    for (let i = 1; i <= 3; i++) { const py = sy + (ey - sy) * i / 4; c.moveTo(sx - 1.6, py - 0.5); c.lineTo(sx + 1.6, py + 0.5); }
    c.stroke();
  }
  c.restore();
}
// The head centred on (x, y), turned rot (facing right): open 0..1 = the jaw drops, angry 0..1 = the brow comes down.
function mkyHead(c, z, P, x, y, rot, open, angry, dead) {
  const fl = P.fl;
  c.save(); c.translate(x, y); c.rotate(rot);
  circle(c, -4.6, -1.4, 4.3, P.bare); circle(c, -4, -1.1, 2.4, P.bareDk);   // the big round ear
  for (let pass = 0; pass < 2; pass++) {   // a scruffy round head with a messy tuft on top (a dark edge, then the fur)
    const g = pass ? 0 : 0.85;
    c.beginPath(); shagPath(c, 0, 0, 6.3 + g, 5.8 + g, 8, 0.3, 0.2);
    c.moveTo(-3.6 - g, -4.4); c.lineTo(-2.6, -9.2 - g); c.lineTo(-0.9, -5.7); c.lineTo(0.9, -8.7 - g); c.lineTo(2.2, -5.5); c.lineTo(3.9 + g, -7.1 - g); c.lineTo(4 + g, -3.8); c.closePath();
    c.fillStyle = pass ? P.fur : P.deep; c.fill();
  }
  c.fillStyle = P.bare; c.beginPath();   // the bare face: round the eyes, and the muzzle (and the jaw, dropped on a bite)
  c.ellipse(4.3, -0.5, 4.9, 4.4, 0.05, 0, Math.PI * 2);
  c.moveTo(6.3 + 4.7 * Math.cos(0.15), 3.2 + 4.7 * Math.sin(0.15)); c.ellipse(6.3, 3.2, 4.7, 3.3, 0.15, 0, Math.PI * 2);
  if (open > 0.05) { const jy = 5.4 + open * 2.4; c.moveTo(6.2 + 3.6 * Math.cos(0.1), jy + 3.6 * Math.sin(0.1)); c.ellipse(6.2, jy, 3.6, 1.9, 0.1, 0, Math.PI * 2); }
  c.fill();
  if (!fl) {   // sunken eyes (both show: a monkey's face is flat)
    c.fillStyle = 'rgba(40,12,18,0.55)'; c.beginPath(); c.ellipse(3.3, -1, 2.3, 2, 0, 0, Math.PI * 2);
    c.moveTo(9, -1.3); c.ellipse(7.3, -1.3, 1.7, 1.7, 0, 0, Math.PI * 2); c.fill();
  }
  zEye(c, 3.5, -1, 1.4, z.eye, dead);
  if (dead) zEye(c, 7.3, -1.3, 1, z.eye, true); else circle(c, 7.3, -1.3, 1.05, z.eye);
  const b = angry * 1.3;   // the heavy brow (angry: it comes down over the eyes in the middle) and the flat nose
  c.fillStyle = P.deep; c.beginPath(); c.moveTo(0.2, -4.5); c.lineTo(5.4, -3.9 + b); c.lineTo(8.9, -4.1); c.lineTo(9, -3.1); c.lineTo(5.4, -2.6 + b); c.lineTo(0.4, -3.2); c.closePath();
  c.moveTo(11.1, 1.6); c.ellipse(9.8, 1.6, 1.3, 0.85, 0, 0, Math.PI * 2); c.fill();
  // the grin: a dark crescent with sharp teeth all along it (top row down, bottom row up), the jaw drops on a bite
  const o = 1.1 + open * 3.4;
  c.fillStyle = MKY_MOUTH; c.beginPath(); c.moveTo(2.6, 4.5); c.quadraticCurveTo(7, 5.8, 10.8, 3.7);
  c.quadraticCurveTo(7.3, 5.8 + o * 1.5, 2.6, 4.5); c.fill();
  c.fillStyle = fl ? '#ffffff' : MKY_TOOTH; c.beginPath();
  for (let i = 0; i < 5; i++) {   // along the top lip (a quadratic: (2.6, 4.5) (7, 5.8) (10.8, 3.7)), the front one a fang
    const u = 0.2 + i * 0.16, v = 1 - u, tx = v * v * 2.6 + 2 * u * v * 7 + u * u * 10.8, ty = v * v * 4.5 + 2 * u * v * 5.8 + u * u * 3.7 - 0.15, h = i === 4 ? 2 : 1.3;
    c.moveTo(tx - 0.62, ty); c.lineTo(tx + 0.62, ty); c.lineTo(tx, ty + h);
  }
  for (let i = 0; i < 4; i++) {   // along the bottom lip
    const u = 0.28 + i * 0.16, v = 1 - u, tx = v * v * 2.6 + 2 * u * v * 7.3 + u * u * 10.8, ty = v * v * 4.5 + 2 * u * v * (5.8 + o * 1.5) + u * u * 3.7 + 0.15;
    c.moveTo(tx - 0.6, ty); c.lineTo(tx + 0.6, ty); c.lineTo(tx, ty - 1.2);
  }
  c.fill();
  if (!fl) {   // the grin's corner is a cut stitched back across its cheek
    c.strokeStyle = MKY_STITCH; c.lineWidth = 0.7; c.beginPath();
    c.moveTo(2.8, 4.5); c.quadraticCurveTo(0.6, 4.2, -1.4, 2.4);
    c.moveTo(1.4, 3.4); c.lineTo(1.9, 5.4); c.moveTo(-0.2, 2.6); c.lineTo(0.6, 4.4);
    c.moveTo(-2.4, -2.6); c.lineTo(-0.6, -5.4); c.moveTo(-2.4, -4.6); c.lineTo(-0.9, -3.4);   // and a stitched X on its scalp
    c.stroke();
  }
  c.restore();
}
function drawMonkey(c, z, k, atk) {
  const C = mkyCols(z.skin, z.shirt), P = MKY_P, fl = k.fl, W = fl ? '#ffffff' : '';
  P.fl = fl; P.fur = k.fur; P.dark = k.dark; P.bare = k.two;
  P.deep = fl ? '#f0f0f0' : C.deep; P.lite = W || C.lite; P.bareDk = W || C.bareDk; P.palm = W || C.palm; P.palmDk = W || C.palmDk;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (z.dead || (z.pose !== 4 && z.pose !== 5)) mkyRun(c, z, P, atk);
  else if (z.pose === 4) mkyClimb(c, z, P, atk);
  else mkySit(c, z, P, atk);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
// On all fours (a bounding knuckle-run), pouncing (in the air), or dead.
function mkyRun(c, z, P, atk) {
  const dead = z.dead, air = !z.onGround && !dead, t = dead ? 0.6 : z.walkT * 1.25;
  const up = air ? clamp(-(Number.isFinite(z.vy) ? z.vy : 0) / 420, -1, 1) : 0;
  const bob = !air && !dead ? -Math.abs(Math.sin(t)) * 1.8 : 0;
  const tilt = air ? 0.05 - 0.24 * up : dead ? 0 : Math.sin(t) * 0.05;
  c.save(); c.translate(0, -16 + bob); c.rotate(tilt); c.translate(0, 16);
  const shx = 6, shy = -21, hpx = -8, hpy = -15.5;   // the shoulder and the hip
  if (air) {   // pouncing: arms out to grab, legs trailing
    mkyIK(0, hpx + 1, hpy, -16.5, -6.5 + up * 2, 9, 8.5, -1); mkyIK(1, shx - 1, shy, 21, -13 - up * 3, 11, 11, 1);
    mkyIK(2, hpx, hpy, -20, -9 + up * 2, 9, 8.5, -1); mkyIK(3, shx, shy, 24, -16 - up * 3, 11, 11, 1);
  } else if (dead) {   // stiff
    mkyIK(0, hpx + 1, hpy, -13.5, -1.5, 9, 8.5, -1); mkyIK(1, shx - 1, shy, 13, -1.5, 11, 11, 1);
    mkyIK(2, hpx, hpy, -17, -3, 9, 8.5, -1); mkyIK(3, shx, shy, 17, -2, 11, 11, 1);
  } else {   // knuckles down, two by two
    const s1 = Math.sin(t), c1 = Math.cos(t), s2 = Math.sin(t + 0.7), c2 = Math.cos(t + 0.7);
    mkyIK(0, hpx + 1, hpy, -5 - s2 * 6, -1.4 - bob - Math.max(0, -c2) * 4, 9, 8.5, -1); mkyIK(1, shx - 1, shy, 11 + s2 * 7, -2.2 - bob - Math.max(0, c2) * 5, 11, 11, 1);
    mkyIK(2, hpx, hpy, -5 - s1 * 6, -1.4 - bob - Math.max(0, -c1) * 4, 9, 8.5, -1); mkyIK(3, shx, shy, 11 + s1 * 7, -2.2 - bob - Math.max(0, c1) * 5, 11, 11, 1);
  }
  const sw = dead ? 0 : Math.sin(t * 0.5 + z.phase) * 1.6;   // the tail: up in a curl (streaming out behind in a leap, limp dead)
  if (air) mkyTail(c, -12, -18, -20, -17, -26, -22 + up * 3, -28, -29 + up * 3, 3.4, 1, P);
  else if (dead) mkyTail(c, -12, -17, -18, -15, -24, -10, -26, -4, 2.8, -1, P);
  else mkyTail(c, -12, -18, -19, -18, -22 + sw, -29, -17.5 + sw, -34, 3.6, 1, P);
  const fa = air ? 0.6 : 0;
  mkyLimbs(c, 0, 1, P.dark, null);
  c.beginPath(); mkyPaw(c, 0, 1.4, 0.2, 3.1, 1.4, fa); mkyPaw(c, 1, 0, 0, 2.2, 2, 0); c.fillStyle = P.palmDk; c.fill();
  mkyTorso(c, -1.5, -19.5, 12, 7.4, -0.24, P);
  mkyLimbs(c, 2, 3, P.fur, P.deep);
  c.beginPath(); mkyPaw(c, 2, 1.4, 0.2, 3.2, 1.5, fa); mkyPaw(c, 3, 0, 0, 2.3, 2.1, 0); c.fillStyle = P.palm; c.fill();
  const nod = dead ? 0.35 : air ? -0.25 * up : Math.sin(t * 2) * 0.06 + Math.sin(G.t * 3 + z.phase) * 0.05;
  mkyHead(c, z, P, 14.5 + atk * 3, -27 + atk * 1.5 - (air ? 1 : 0), nod + atk * 0.3, dead ? 0.55 : Math.max(atk, air ? 0.35 : 0), 0.4, dead);
  c.restore();
}
// Climbing the tower's leg (at x +8): upright, hand over hand, feet gripping, tail hooked behind.
function mkyClimb(c, z, P, atk) {
  const t = z.walkT * 1.6, s = Math.sin(t), bob = Math.sin(t * 2) * 0.8;
  const shx = 1.5, shy = -29 + bob, hpx = -1.5, hpy = -10 + bob;
  mkyIK(0, hpx + 1, hpy, 7.5, -4 - s * 3.5, 7.5, 7.5, -1); mkyIK(1, shx + 1, shy, 8, -37 + s * 7, 10, 10, 1);
  mkyIK(2, hpx, hpy, 7.5, -4 + s * 3.5, 7.5, 7.5, -1); mkyIK(3, shx, shy, 8, -37 - s * 7, 10, 10, 1);
  mkyTail(c, -5, -10 + bob, -9.5, -7, -13.5, -4 + s, -14.5, -10 + s * 1.5, 3, 1, P);
  mkyLimbs(c, 0, 1, P.dark, null);
  c.beginPath(); mkyPaw(c, 0, 0.4, -1, 3, 1.8, Math.PI / 2); mkyPaw(c, 1, 0, 0, 2.5, 2.1, Math.PI / 2); c.fillStyle = P.palmDk; c.fill();
  mkyTorso(c, -1.5, -19.5 + bob, 11.5, 7.2, -Math.PI / 2 + 0.1, P);
  mkyLimbs(c, 2, 3, P.fur, P.deep);
  c.beginPath(); mkyPaw(c, 2, 0.4, -1, 3.1, 1.9, Math.PI / 2); c.fillStyle = P.palm; c.fill();
  mkyHead(c, z, P, -3.5, -36 + bob, -0.55 + s * 0.06, 0.15 + atk * 0.85, 0.3, false);
  c.beginPath(); mkyPaw(c, 3, 0, 0, 2.5, 2.2, Math.PI / 2); c.fillStyle = P.palm; c.fill();   // the near hand grips the leg in front of everything
}
// Sitting on the gun, yanking its wires out, chewing, biting it. The upper body leans back about the hips (pvx, pvy) as it yanks.
function mkySit(c, z, P, atk) {
  const fl = P.fl, ph = z.phase || 0, yank = 0.5 - 0.5 * Math.cos(G.t * 7 + ph * 3), chew = Math.abs(Math.sin(G.t * 13 + ph));
  const pvx = -3, pvy = -6, rot = -0.15 - yank * 0.13 + atk * 0.4, cr = Math.cos(rot), sr = Math.sin(rot);
  const shx = pvx + 4 * cr + 16 * sr, shy = pvy + 4 * sr - 16 * cr;   // the shoulder: (1, -22) turned with the body
  const gx = 17 - yank * 1.2, gy = -15 + yank * 0.6, nx = 10.5 - yank * 4, ny = -12.5 + yank * 1.6;   // the far hand grips the gun and shakes it, the near one yanks
  mkyIK(0, pvx + 1, pvy, 4.5 + yank * 0.6, -1.2, 7, 7.5, -1); mkyIK(1, shx + 0.5, shy, gx, gy, 11, 11, 1);
  mkyIK(2, pvx, pvy, 7 + yank * 0.8, -1.2, 7, 7.5, -1); mkyIK(3, shx, shy, nx, ny, 11, 11, 1);
  mkyTail(c, -8, -8, -15, -9, -19, -20 + yank * 2, -14, -27 + yank * 2, 3.4, 1, P);   // flicking angrily
  mkyLimbs(c, 0, 1, P.dark, null);
  c.beginPath(); mkyPaw(c, 0, 1.4, 0.2, 3, 1.4, 0); mkyPaw(c, 1, 0, 0, 2.4, 2.2, 0); c.fillStyle = P.palmDk; c.fill();
  c.save(); c.translate(pvx, pvy); c.rotate(rot);
  mkyTorso(c, 0.5, -9.5, 10, 7, -Math.PI / 2 - 0.1, P);
  c.restore();
  for (let i = 0; i < 2; i++) {   // the wires it's tearing out (frayed ends sticking out of its fist)
    c.strokeStyle = fl ? '#ffffff' : i ? '#f0c030' : '#e04a3a'; c.lineWidth = 1.4; c.beginPath();
    c.moveTo(17, -13.5 + i * 1.3); c.quadraticCurveTo(14 - i, -8 + i * 0.6 + yank * 2, nx + 0.5, ny + 0.5);
    c.moveTo(nx - 0.5, ny - 0.2); c.lineTo(nx - 2.6 - i, ny - 1.6 + i * 2.4);
    c.stroke();
  }
  mkyLimbs(c, 2, 3, P.fur, P.deep);
  // the head ((2, -30) turned with the body): snarling and chewing, then it lunges down and bites the gun
  const hx = pvx + 5 * cr + 24 * sr, hy = pvy + 5 * sr - 24 * cr;
  mkyHead(c, z, P, hx + (13 - hx) * atk, hy + (-27 - hy) * atk, -0.12 + yank * 0.1 + atk * 0.8, 0.25 + chew * 0.35 * (1 - atk) + atk * 0.75, 1, false);
  c.beginPath(); mkyPaw(c, 2, 1.4, 0.2, 3.2, 1.5, 0); mkyPaw(c, 3, 0, 0, 2.4, 2.2, 0); c.fillStyle = P.palm; c.fill();
  if (!fl) {   // a bolt pops off the gun now and then (the game makes the sparks: towerClimb in js/fort.js)
    const u = (((G.t * 1.3 + ph) % 1) + 1) % 1;
    if (u < 0.6) { const bx = 19 + u * 16, by = -17 - u * 26 + u * u * 34; c.fillStyle = '#a8aeb6'; c.fillRect(bx - 1, by - 1, 2, 2); c.fillStyle = '#5a6068'; c.fillRect(bx - 0.4, by + 1, 0.8, 1.4); }
  }
}

// ---- v0.31 The Mountain Bunker: the Vent Crawler and the Rogue Drone (stats in ZTYPES in js/zombies.js; how they get in
// and jam your guns: js/silo.js) ----------------------------------------------------------------------------------------------
// The Vent Crawler: a skinny, pale zombie in a torn grey jumpsuit scuttling on all fours like a spider: its body slung low,
// elbows and knees up high, hands and feet on the ground (y = 0), glowing red eyes; about 44 x 30 facing right. Diagonal pairs
// step together (the near arm with the far leg) from z.walkT. atk = it lunges forward and bites; in the air (a leap) it
// reaches out in front, legs trailing; dead = flat on its belly, arms and legs splayed (drawAnimal mustn't tip it over: see
// the no-tip list there). Speed: the colours are made once per skin/suit and each set of limbs is one stroke.
const CRW_COLS = {};
const crwCols = (skin, suit) => CRW_COLS[skin + suit] || (CRW_COLS[skin + suit] = {
  skinDk: shade(skin, -0.3), skinLt: shade(skin, 0.2), suitDk: shade(suit, -0.38), suitLt: shade(suit, 0.28), deep: shade(skin, -0.55) });
const CRW_L = new Float64Array(24);   // the four limbs (0 far leg, 1 far arm, 2 near leg, 3 near arm): hip/shoulder x, y, knee/elbow x, y, foot/hand x, y
const CRW_MOUTH = '#2a0f12', CRW_TOOTH = '#efe6cc', CRW_STITCH = '#2a1418';
// A spider's joint: part way along from the root to the tip, lifted up (not real IK: the long thin limbs stretch a little).
function crwLimb(i, rx, ry, tx, ty, along, up) {
  const o = i * 6;
  CRW_L[o] = rx; CRW_L[o + 1] = ry; CRW_L[o + 2] = rx + (tx - rx) * along; CRW_L[o + 3] = Math.min(ry, ty) - up; CRW_L[o + 4] = tx; CRW_L[o + 5] = ty;
}
// Two limbs' top halves (sleeves) or bottom halves (bare skin) in one stroke.
function crwSegs(c, i, j, lower, col, w) {
  c.strokeStyle = col; c.lineWidth = w; c.beginPath();
  for (let q = 0; q < 2; q++) { const n = q ? j : i; const o = n * 6 + (lower ? 2 : 0); c.moveTo(CRW_L[o], CRW_L[o + 1]); c.lineTo(CRW_L[o + 2], CRW_L[o + 3]); }
  c.stroke();
}
// Torn sleeve ends at the elbows/knees, and the bony hands and feet (claws on the ground).
function crwEnds(c, i, j, suit, skin, fl) {
  c.fillStyle = suit; c.beginPath();
  for (let q = 0; q < 2; q++) { const n = q ? j : i;   // a ragged cuff: a little zigzag round the joint, pointing down the bare forearm/shin
    const o = n * 6, jx = CRW_L[o + 2], jy = CRW_L[o + 3], dx = CRW_L[o + 4] - jx, dy = CRW_L[o + 5] - jy, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    c.moveTo(jx - uy * 2.1 - ux, jy + ux * 2.1 - uy); c.lineTo(jx + ux * 2.8 - uy * 1, jy + uy * 2.8 + ux * 1);
    c.lineTo(jx + ux * 1.4, jy + uy * 1.4); c.lineTo(jx + ux * 2.4 + uy * 1.3, jy + uy * 2.4 - ux * 1.3); c.lineTo(jx + uy * 2.1 - ux, jy - ux * 2.1 - uy); c.closePath();
  }
  c.fill();
  c.fillStyle = skin; c.beginPath();
  for (let q = 0; q < 2; q++) { const n = q ? j : i; const o = n * 6, x = CRW_L[o + 4], y = CRW_L[o + 5], f = n & 1 ? 1 : -1; c.moveTo(x + 3 * f, y); c.ellipse(x + 0.6 * f, y - 0.9, 2.6, 1.3, 0, 0, Math.PI * 2); }
  c.fill();
  if (fl) return;
  c.strokeStyle = skin; c.lineWidth = 0.9; c.beginPath();   // long fingers and toes
  for (let q = 0; q < 2; q++) { const n = q ? j : i;
    const o = n * 6, x = CRW_L[o + 4], y = CRW_L[o + 5], f = n & 1 ? 1 : -1;
    c.moveTo(x + 2 * f, y - 1.2); c.lineTo(x + 5 * f, y - 0.2); c.moveTo(x + 2.2 * f, y - 0.4); c.lineTo(x + 5.4 * f, y + 0.3);
  }
  c.stroke();
}
function drawCrawler(c, z, k, atk) {
  const fl = k.fl, dead = z.dead, air = !z.onGround && !dead, C = crwCols(z.skin, z.shirt), W = fl ? '#ffffff' : '';
  const skin = k.fur, skinDk = k.dark, suit = k.two, suitDk = W || C.suitDk, suitLt = W || C.suitLt, skinLt = W || C.skinLt;
  const t = z.walkT * 1.8, bob = dead || air ? 0 : -Math.abs(Math.sin(t)) * 1.1, lunge = atk * 3.5;
  const up = air ? clamp(-(Number.isFinite(z.vy) ? z.vy : 0) / 400, -1, 1) : 0;
  c.lineCap = 'round'; c.lineJoin = 'round';
  // the hip (back) and the shoulder (front), and where the hands and feet go
  let hx = -9, hy = -11.5 + bob, sx = 5 + lunge, sy = -13 + bob - atk, headX = 19 + lunge * 1.6, headY = -12 + bob - atk * 2.5, nod = Math.sin(G.t * 2.6 + z.phase) * 0.06 - atk * 0.3;
  if (dead) {
    hx = -9; hy = -3.6; sx = 5; sy = -4; headX = 16.5; headY = -5.2; nod = 0.25;
    crwLimb(0, hx, hy, -24, 0, 0.55, 1.6); crwLimb(2, hx + 1, hy, -21, 0, 0.55, 2);
    crwLimb(1, sx, sy, 20, 0, 0.5, 1.4); crwLimb(3, sx + 1, sy, 23.5, 0, 0.5, 2);
  } else if (air) {   // a leap: arms out in front to grab, legs kicked out behind
    hy -= 1; sy -= 2 + up * 2; headY -= 2 + up * 2.5; nod = -0.15 * up;
    crwLimb(0, hx, hy, -23, hy + 3 - up * 2, 0.5, 4); crwLimb(2, hx + 1, hy, -21, hy + 5 - up * 2, 0.5, 5);
    crwLimb(1, sx, sy, sx + 15, sy - 1 - up * 3, 0.5, 4); crwLimb(3, sx + 1, sy, sx + 17, sy + 1 - up * 3, 0.5, 4.5);
  } else {   // scuttling: each limb swings forward lifted, then pushes back on the ground
    for (let i = 0; i < 4; i++) {
      const a = t + (i === 1 || i === 2 ? Math.PI : 0), s = Math.sin(a), lift = Math.max(0, Math.cos(a)) * 3.2, arm = i & 1;
      const rx = (arm ? sx : hx) + (i < 2 ? 0 : 1), ry = arm ? sy : hy;
      crwLimb(i, rx, ry, arm ? sx + 8 + s * 4.5 + lunge * 0.6 : hx - 10 - s * 4.5, -lift, arm ? 0.4 : 0.5, (arm ? 7.5 : 8.5) + lift * 0.6);
    }
  }
  // the far side: a darker leg and arm
  crwSegs(c, 0, 1, true, skinDk, 2.2);
  crwSegs(c, 0, 1, false, suitDk, 3.4);
  crwEnds(c, 0, 1, suitDk, skinDk, fl);
  // the body: a skinny torso in a grey jumpsuit, slung low between the shoulders and hips
  const bx = (hx + sx) / 2, by = (hy + sy) / 2 - 1, ba = Math.atan2(sy - hy, sx - hx), bl = Math.hypot(sx - hx, sy - hy) / 2 + 4.5;
  c.save(); c.translate(bx, by); c.rotate(ba);
  c.fillStyle = suit; c.beginPath(); c.ellipse(0, 0, bl, 4.6, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = suitDk; c.beginPath(); c.ellipse(0.5, 2.2, bl - 1.5, 2.2, 0, 0, Math.PI); c.fill();   // the shaded belly
  poly(c, [-bl + 2, 1, -bl - 1.5, 4.5, -bl + 3.2, 3, -bl + 4.5, 6, -bl + 6.5, 3.5], suit);   // rags hanging off the hem
  // a big rip down its back: bare skin and knobbly backbone
  poly(c, [-6, -4.4, -3, -2.2, -1, -4.2, 1.5, -1.6, 4, -3.6, 6.5, -4.4], skinLt);
  if (!fl) {
    c.fillStyle = C.deep; c.beginPath(); for (let i = 0; i < 4; i++) { const x = -4.5 + i * 3; c.moveTo(x + 0.8, -3.6); c.arc(x, -3.6, 0.8, 0, Math.PI * 2); } c.fill();
    c.fillStyle = suitLt; c.fillRect(-bl + 6, -3.6, 2.2, 0.9);   // a light seam along the shoulder
    fillRR(c, -1.5, -0.4, 3.4, 2.2, 0.5, '#e4e4dc');   // a blank name tag
    c.fillStyle = '#9a9a92'; c.fillRect(-1, 0.5, 2.4, 0.5);
  }
  c.restore();
  // the near leg and arm
  crwSegs(c, 2, 3, true, skin, 2.4);
  crwSegs(c, 2, 3, false, suit, 3.6);
  crwEnds(c, 2, 3, suit, skin, fl);
  // the neck and the head: bald, a few stringy hairs, glowing red eyes, a wide toothy grin
  c.strokeStyle = skin; c.lineWidth = 3.6; c.beginPath(); c.moveTo(sx - 0.5, sy - 0.2); c.lineTo(headX - 4.5, headY + 1); c.stroke();
  c.save(); c.translate(headX, headY); c.rotate(nod);
  if (!fl) { c.strokeStyle = '#2a2a26'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-3, -5.2); c.quadraticCurveTo(-7, -7, -9.5, -4 + Math.sin(G.t * 3 + z.phase)); c.moveTo(-0.5, -5.8); c.quadraticCurveTo(-4, -8.8, -7.5, -7.6 + Math.sin(G.t * 3.4 + z.phase)); c.stroke(); }
  c.fillStyle = skin; c.beginPath(); c.ellipse(0, -0.3, 6.8, 5.6, 0.12, 0, Math.PI * 2); c.fill();
  c.fillStyle = skinDk; c.beginPath(); c.ellipse(-4.4, 0.6, 2, 2.6, 0.2, 0, Math.PI * 2); c.fill();   // the ear
  if (!fl) {
    c.fillStyle = C.deep; c.beginPath(); c.ellipse(2.6, -1.4, 3.6, 1.9, 0.12, 0, Math.PI * 2); c.fill();   // sunken eye sockets
    c.strokeStyle = CRW_STITCH; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-2.4, -4.2); c.lineTo(0.6, -2.8);   // a stitched cut on its head
    for (let i = 0; i < 3; i++) { const x = -1.9 + i * 1.1, y = -4 + i * 0.5; c.moveTo(x + 0.3, y - 0.9); c.lineTo(x - 0.3, y + 0.9); }
    c.stroke();
  }
  // the grin: a dark mouth with little teeth (the jaw drops on a bite)
  const open = dead ? 0.5 : atk;
  c.fillStyle = CRW_MOUTH; c.beginPath(); c.moveTo(0.6, 2); c.lineTo(6.4, 1.2); c.lineTo(6, 2.4 + open * 2.6); c.lineTo(1.2, 3 + open * 1.4); c.closePath(); c.fill();
  c.fillStyle = W || CRW_TOOTH; c.beginPath();
  for (let i = 0; i < 4; i++) { const x = 1.3 + i * 1.3; c.rect(x, 1.85 - i * 0.12, 0.8, 0.9); c.rect(x + 0.4, 2.2 - i * 0.1 + open * 2.2, 0.8, 0.8); }
  c.fill();
  if (dead) zEye(c, 3.4, -1.4, 1.2, z.eye, true);
  else if (!fl) {   // two glowing red eyes (one batch for the glow, one for the middles)
    const ga = c.globalAlpha;
    c.globalAlpha = ga * 0.35; c.fillStyle = z.eye; c.beginPath(); c.moveTo(6.3, -1.4); c.arc(4, -1.4, 2.3, 0, Math.PI * 2); c.moveTo(2.6, -1.6); c.arc(0.8, -1.6, 1.8, 0, Math.PI * 2); c.fill();
    c.globalAlpha = ga; c.beginPath(); c.moveTo(5.2, -1.4); c.arc(4, -1.4, 1.2, 0, Math.PI * 2); c.moveTo(1.7, -1.6); c.arc(0.8, -1.6, 0.9, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Rogue Drone (drawRogueDrone; drawDrone is the Drone Swarm gun's little drone in js/weapons.js): one of the bunker's
// grey security quadcopters, gone haywire. About 46 x 22 facing right: four rotors (blurs spinning with G.t; the far pair
// smaller and darker), a grey shell with a light stripe, a gimbal camera with a red eye under its nose, an antenna bent
// back, two loose wires sparking under its tail, and a little zapper prong underneath.
// pose 0 = flying (nose tilted down, wobbling); pose 5 = hovering on a tower gun ZAPPING it: a flickering blue-white arc from
// the prong's tip (0, RDR_ZAP[0]) down to (0, RDR_ZAP[1]) under its feet (both times its scale). dead = rotors stopped,
// smoke rising (straight up on screen, however it's turned), the eye gone dark.
const RDR_ZAP = [-1, 18];
const RDR_COLS = {};
const rdrCols = (body, two) => RDR_COLS[body + two] || (RDR_COLS[body + two] = { dk: shade(body, -0.38), lt: shade(body, 0.3), two: two, twoDk: shade(two, -0.3) });
const RDR_SHELL = [-11.5, 0.5, -9.5, -4.2, 8.5, -4.6, 12, -1.6, 11, 2.2, 7, 3.6, -8.5, 3.6];
const RDR_LID = [-8, -4.3, -5.5, -6.6, 5, -6.6, 7.8, -4.5];
const RDR_ROTORS = [-16, -5.6, 7.2, 1, 16, -5.6, 7.2, 1, -11, -7.4, 5.6, 0.55, 11, -7.4, 5.6, 0.55];   // hub x, y, blur half-width, near (1) or far
// A tiny random number from a frame number and an index (the arc's zigzag changes 24 times a second).
const rdrRnd = (n, i) => { const v = Math.sin(n * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
function drawRogueDrone(c, z, k, atk) {
  const fl = k.fl, dead = z.dead, zap = z.pose === 5 && !dead, ph = z.phase || 0, t = G.t, C = rdrCols(z.skin, z.shirt), W = fl ? '#ffffff' : '';
  const body = k.fur, dk = W || C.dk, lt = W || C.lt, stripe = k.two, ga = c.globalAlpha;
  const tilt = dead ? 0.1 : zap ? Math.sin(t * 9 + ph) * 0.03 : 0.17 + Math.sin(t * 5.3 + ph) * 0.05 + Math.sin(t * 13.1 + ph * 2) * 0.03;   // haywire: it never flies quite straight
  const bob = dead ? 0 : Math.sin(t * 4 + ph) * 0.8 + (zap ? Math.sin(t * 31 + ph) * 0.35 : 0);
  c.save(); c.translate(0, -11 + bob); c.rotate(tilt);
  c.lineCap = 'round';
  // the far arms and motors, then the near ones
  for (let near = 0; near < 2; near++) {
    c.strokeStyle = near ? dk : W || '#24282e'; c.lineWidth = near ? 2.4 : 1.8; c.beginPath();
    for (let i = 0; i < 16; i += 4) if (RDR_ROTORS[i + 3] === near) { const x = RDR_ROTORS[i], y = RDR_ROTORS[i + 1]; c.moveTo(x * 0.35, y * 0.2); c.lineTo(x, y + 1.2); }
    c.stroke();
    c.fillStyle = near ? body : dk; c.beginPath();
    for (let i = 0; i < 16; i += 4) if (RDR_ROTORS[i + 3] === near) { const x = RDR_ROTORS[i], y = RDR_ROTORS[i + 1]; c.rect(x - 1.7, y - 1.6, 3.4, 4); }
    c.fill();
  }
  // the rotors: a see-through blur with a blade flicking across it (dead: two still blades)
  if (dead) {
    c.strokeStyle = W || '#1c1e22'; c.lineWidth = 1.1; c.beginPath();
    for (let i = 0; i < 16; i += 4) { const x = RDR_ROTORS[i], y = RDR_ROTORS[i + 1] - 2, r = RDR_ROTORS[i + 2] * 0.9, a = 0.15 + i * 0.4; c.moveTo(x - r * Math.cos(a), y - r * Math.sin(a) * 0.25); c.lineTo(x + r * Math.cos(a), y + r * Math.sin(a) * 0.25); }
    c.stroke();
  } else {
    c.fillStyle = fl ? 'rgba(255,255,255,0.7)' : 'rgba(205,215,225,0.3)'; c.beginPath();
    for (let i = 0; i < 16; i += 4) { const x = RDR_ROTORS[i], y = RDR_ROTORS[i + 1] - 2, r = RDR_ROTORS[i + 2]; c.moveTo(x + r, y); c.ellipse(x, y, r, r * 0.2 + 0.4, 0, 0, Math.PI * 2); }
    c.fill();
    c.strokeStyle = fl ? '#ffffff' : 'rgba(235,240,245,0.75)'; c.lineWidth = 0.8; c.beginPath();
    for (let i = 0; i < 16; i += 4) { const x = RDR_ROTORS[i], y = RDR_ROTORS[i + 1] - 2, e = RDR_ROTORS[i + 2] * Math.cos(t * 47 + i * 1.7 + ph); c.moveTo(x - e, y); c.lineTo(x + e, y); }
    c.stroke();
  }
  // the antenna (bent back in a crash, a red tip)
  c.strokeStyle = dk; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-6.5, -6); c.lineTo(-8.5, -10); c.lineTo(-12, -11.2); c.stroke();
  // loose wires hanging out of its tail, swinging (they spark now and then)
  const sw = dead ? 0.5 : Math.sin(t * 6 + ph) * 1.6, sw2 = dead ? -0.5 : Math.sin(t * 5.2 + ph + 1) * 1.4;
  c.lineWidth = 0.9;
  c.strokeStyle = W || '#e04a3a'; c.beginPath(); c.moveTo(-9.5, 2.4); c.bezierCurveTo(-12.5, 4, -10, 7, -13.5 + sw, 8.5); c.stroke();
  c.strokeStyle = W || '#f0c030'; c.beginPath(); c.moveTo(-8, 3.2); c.bezierCurveTo(-9.5, 6.5, -7, 7.5, -10 + sw2, 10); c.stroke();
  if (!fl) { c.strokeStyle = '#d8a040'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-13.5 + sw, 8.5); c.lineTo(-14.6 + sw, 9.6); c.moveTo(-13.5 + sw, 8.5); c.lineTo(-13.2 + sw, 10); c.moveTo(-10 + sw2, 10); c.lineTo(-10.9 + sw2, 11.2); c.moveTo(-10 + sw2, 10); c.lineTo(-9.4 + sw2, 11.3); c.stroke(); }
  // the shell: grey, a lighter lid, a pale stripe along its side, a dark belly
  poly(c, RDR_SHELL, body);
  poly(c, RDR_LID, lt);
  c.fillStyle = stripe; c.beginPath(); c.moveTo(-10.2, -1.3); c.lineTo(11.4, -1.6); c.lineTo(11.6, 0); c.lineTo(-10.6, 0.2); c.closePath(); c.fill();
  c.fillStyle = dk; c.fillRect(-8.5, 1.8, 15.5, 1.8);
  if (!fl) {
    c.fillStyle = '#1c1e22'; c.fillRect(-4, -1.1, 1, 0.9); c.fillRect(-1.8, -1.1, 1, 0.9); c.fillRect(0.4, -1.1, 1, 0.9);   // vents in the stripe
    c.strokeStyle = 'rgba(20,22,26,0.7)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(3, -4); c.lineTo(4.6, -2.4); c.lineTo(4, -1.6); c.stroke();   // a crack in the lid
    c.fillStyle = 'rgba(255,255,255,0.28)'; c.fillRect(-7, -4, 12, 0.8);   // shine
    const led = Math.sin(t * 17 + ph) * Math.sin(t * 5 + ph * 3) > 0.05;   // a status light blinking all wrong
    circle(c, -2, -7.2, 0.95, dead ? '#3a2a2a' : led ? '#ff4a3a' : '#5aff6a');
    circle(c, -12, -11.2, 0.9, dead ? '#5a2a2a' : '#ff5a4a');
  }
  // the zapper prong underneath, and the gimbal camera with its red eye under the nose
  c.fillStyle = dk; c.beginPath(); c.moveTo(-2.4, 3.4); c.lineTo(2.4, 3.4); c.lineTo(1.4, 6); c.lineTo(-1.4, 6); c.closePath(); c.fill();
  c.fillStyle = W || '#1c1e22'; c.fillRect(-0.55, 5.6, 1.1, 3.2);
  circle(c, 0, 9.2, 1.05, W || '#d8a040');
  c.fillStyle = W || '#1e2126'; c.beginPath(); c.moveTo(6.6, 3.4); c.lineTo(9.6, 3.4); c.lineTo(9.2, 4.8); c.lineTo(7, 4.8); c.closePath(); c.fill();
  circle(c, 8.6, 6.4, 2.6, W || '#2a2e34');
  if (!fl) {
    const hot = zap ? 0.55 + 0.35 * Math.sin(t * 22) : 0.3 + 0.12 * Math.sin(t * 6 + ph);
    if (!dead) { c.globalAlpha = ga * hot; circle(c, 10, 6.6, 3.4, '#ff3a2e'); c.globalAlpha = ga; }
    circle(c, 9.8, 6.6, 1.35, dead ? '#4a1a18' : '#ff3a2e');
    circle(c, 10.2, 6.1, 0.45, dead ? '#6a5a5a' : '#ffe0d8');
    if (zap) {   // the prong glows blue while it zaps
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = ga * (0.5 + 0.5 * rdrRnd(Math.floor(t * 24), 7));
      circle(c, 0, 9.4, 2.6, '#7ac8ff'); c.globalAlpha = ga; c.globalCompositeOperation = 'source-over';
    } else if (!dead && rdrRnd(Math.floor(t * 12 + ph * 7), 3) < 0.3) {   // a wire end sparks
      const one = rdrRnd(Math.floor(t * 12 + ph * 7), 4) < 0.5, wx = one ? -14 + sw : -10.4 + sw2, wy = one ? 9.2 : 10.8;
      c.strokeStyle = '#fff2a0'; c.lineWidth = 0.6; c.beginPath();
      for (let i = 0; i < 4; i++) { const an = i * 1.57 + t * 9; c.moveTo(wx, wy); c.lineTo(wx + Math.cos(an) * 2.2, wy + Math.sin(an) * 2.2); }
      c.stroke();
    }
  }
  c.restore();
  c.lineCap = 'butt';
  if (zap) rdrArc(c, bob, t, ga);
  if (dead) rdrSmoke(c, z, ga);
}
// pose 5: the crackling arc from the prong down into the gun (it flickers, zigzags 24 times a second and splashes at the bottom).
function rdrArc(c, bob, t, ga) {
  const n = Math.floor(t * 24), y0 = RDR_ZAP[0] + bob, y1 = RDR_ZAP[1], steps = 6;
  if (rdrRnd(n, 99) < 0.12) return;   // a crackle: off for a moment
  c.beginPath(); c.moveTo(0, y0);
  for (let i = 1; i < steps; i++) c.lineTo((rdrRnd(n, i) - 0.5) * 6.5, y0 + (y1 - y0) * i / steps);
  c.lineTo(0, y1);
  const fy = y0 + (y1 - y0) * 2 / steps, fx = (rdrRnd(n, 2) - 0.5) * 6.5, side = rdrRnd(n, 11) < 0.5 ? -1 : 1;   // a fork off the side
  c.moveTo(fx, fy); c.lineTo(fx + side * 4, fy + 4); c.lineTo(fx + side * 5.5 + (rdrRnd(n, 12) - 0.5) * 3, fy + 9);
  c.lineCap = 'round'; c.lineJoin = 'round'; c.globalCompositeOperation = 'lighter';
  c.strokeStyle = 'rgba(110,180,255,0.5)'; c.lineWidth = 3.4; c.stroke();
  c.strokeStyle = '#f2f9ff'; c.lineWidth = 1.1; c.stroke();
  c.globalAlpha = ga * (0.4 + 0.3 * rdrRnd(n, 21)); circle(c, 0, y1, 4.5, '#8ac8ff'); c.globalAlpha = ga;   // the splash where it hits
  c.strokeStyle = '#e8f4ff'; c.lineWidth = 0.8; c.beginPath();
  for (let i = 0; i < 4; i++) { const an = -Math.PI * (0.15 + 0.7 * rdrRnd(n, 30 + i)); c.moveTo(0, y1); c.lineTo(Math.cos(an) * 5, y1 + Math.sin(an) * 5); }
  c.stroke();
  c.globalCompositeOperation = 'source-over'; c.lineCap = 'butt'; c.lineJoin = 'miter';
}
// Smoke out of a shot-down drone: puffs rising straight up on the screen, however drawAnimal has turned it (from the canvas transform).
function rdrSmoke(c, z, ga) {
  const m = c.getTransform(), det = m.a * m.d - m.b * m.c, l = Math.hypot(m.a, m.c) || 1, sg = det < 0 ? -1 : 1;
  const ux = m.c * sg / l, uy = -m.a * sg / l, k = clamp(1 - (z.deadT || 0) / 1.6, 0, 1);
  for (let i = 0; i < 3; i++) {
    const u = ((G.t * 1.1 + i / 3) % 1 + 1) % 1, d = 3 + u * 16, wob = Math.sin(G.t * 3 + i * 2) * 1.5;
    c.globalAlpha = ga * (1 - u) * 0.55 * (0.4 + 0.6 * k);
    circle(c, -2 + ux * d - uy * wob, -11 + uy * d + ux * wob, 2.2 + u * 4, i === 1 ? '#6a6a6e' : '#4a4a4e');
  }
  c.globalAlpha = ga;
}

// ---- v0.32 Crystal Caverns: the Ceiling Crawler and The Bat Queen ------------------------------------------------------------
// The Ceiling Crawler (drawDropper): a pale, bony cave zombie with very long thin arms and legs, big glowing yellow eyes (z.eye)
// with slit pupils, pointy ears, needle teeth, long claws and a torn grey rag (k.two) round its hips. About 34 wide.
// pose 0 = on the ground: a hunched, spidery scuttle on all fours, its knees and elbows sticking up above its back (feet at
// y 0, the knees up to about y -36), the head hung low and forward (eyes about (15, -23)). pose 4 = crawling UPSIDE DOWN along
// the cave roof: (0, 0) is where its hands and feet grip the roof and it hangs below it, down to about y +38; its head is
// twisted round the right way up and looks down at you (eyes about (15, +24): drawCaveEyes). pose 3 = falling: arms and legs
// flung out and flailing, eyes and mouth wide open ("WHOA"). In the air otherwise (a leap): reaching out in front, legs
// trailing. atk = a claw swipe with the near arm and a snap of the jaws. dead = flat on its belly, limbs splayed (drawAnimal
// mustn't tip it over); a dead one still falling has its limbs trailing up. Speed: colours made once per look, the far pair
// and the near pair of limbs are one stroke each, no gradients.
const DRP_COLS = {};
const drpCols = (skin, rag) => DRP_COLS[skin + rag] || (DRP_COLS[skin + rag] = { deep: shade(skin, -0.55), lite: shade(skin, 0.1), mid: shade(skin, -0.15), ragDk: shade(rag, -0.3) });
const DRP_L = new Float64Array(24);   // the four limbs (0 far leg, 1 far arm, 2 near leg, 3 near arm): root x, y, joint x, y, tip x, y
const DRP_CLAW = '#f2ead2', DRP_MOUTH = '#1e0a0e', DRP_TOOTH = '#f4eedc', DRP_PUPIL = '#2a1a06', DRP_ROT = 'rgba(120,150,80,0.7)';
function drpLimb(i, rx, ry, jx, jy, tx, ty) { const o = i * 6; DRP_L[o] = rx; DRP_L[o + 1] = ry; DRP_L[o + 2] = jx; DRP_L[o + 3] = jy; DRP_L[o + 4] = tx; DRP_L[o + 5] = ty; }
// Two limbs (i, j) as one stroke each part: the thigh/upper arm thicker, the long shin/forearm thinner, a knobbly joint, claws.
function drpPair(c, i, j, col, knob, fl) {
  c.strokeStyle = col; c.lineWidth = 2.7; c.beginPath();
  for (let q = 0; q < 2; q++) { const o = (q ? j : i) * 6; c.moveTo(DRP_L[o], DRP_L[o + 1]); c.lineTo(DRP_L[o + 2], DRP_L[o + 3]); }
  c.stroke();
  c.lineWidth = 1.9; c.beginPath();
  for (let q = 0; q < 2; q++) { const o = (q ? j : i) * 6; c.moveTo(DRP_L[o + 2], DRP_L[o + 3]); c.lineTo(DRP_L[o + 4], DRP_L[o + 5]); }
  c.stroke();
  c.fillStyle = knob; c.beginPath();   // knobbly knees and elbows, and the bony hands and feet
  for (let q = 0; q < 2; q++) { const o = (q ? j : i) * 6; c.moveTo(DRP_L[o + 2] + 1.7, DRP_L[o + 3]); c.arc(DRP_L[o + 2], DRP_L[o + 3], 1.7, 0, Math.PI * 2);
    c.moveTo(DRP_L[o + 4] + 2.3, DRP_L[o + 5] - 0.6); c.ellipse(DRP_L[o + 4] + 0.6, DRP_L[o + 5] - 0.6, 2.3, 1.4, 0, 0, Math.PI * 2); }
  c.fill();
  c.strokeStyle = fl ? '#ffffff' : DRP_CLAW; c.lineWidth = 0.75; c.beginPath();   // three long claws on each, pointing along the forearm/shin
  for (let q = 0; q < 2; q++) {
    const o = (q ? j : i) * 6, x = DRP_L[o + 4], y = DRP_L[o + 5], dx = x - DRP_L[o + 2], dy = y - DRP_L[o + 3], l = Math.hypot(dx, dy) || 1;
    let ux = dx / l, uy = dy / l;
    if (uy > 0.55) { ux = 0.94; uy = 0.34; }   // a hand or foot on the ground: the claws lie forward along it
    for (let n = -1; n <= 1; n++) { const sx = x + ux * 1.6 - uy * n * 0.9, sy = y - 0.6 + uy * 1.6 + ux * n * 0.9; c.moveTo(sx, sy); c.quadraticCurveTo(sx + ux * 3 - uy * n * 0.7, sy + uy * 3 + ux * n * 0.7, sx + ux * 4.6 + uy * 1.2, sy + uy * 4.6 - ux * 0.2 + 1); }
  }
  c.stroke();
}
// The head (in its own frame, facing right, upright; (0, 0) = the middle of the skull): a pointy ear, a bald knobbly skull, big glowing
// yellow eyes with slit pupils, and a wide mouth of needle teeth (open = 0..1).
function drpHead(c, z, skin, skinDk, deep, lite, open, wide, dead, fl) {
  c.fillStyle = skin; c.beginPath(); c.ellipse(0, -0.4, 6.4, 5.4, 0.08, 0, Math.PI * 2); c.fill();   // the skull
  poly(c, [0.5, 1.6, 7.8, 0.2, 7.6, 3.6 + open * 2.6, 1.6, 5.2 + open * 1.4], skin);   // a long jutting jaw
  poly(c, [-1, -2.8, -8.8, -8.8, -6, -3.2, -7.2, -1, -2.2, 1.4], skinDk);   // a long pointy ear, swept back
  if (!fl) {
    poly(c, [-2.2, -1.8, -6.8, -5.8, -4.9, -2.3, -2.6, 0.2], deep);   // (inside it)
    c.fillStyle = 'rgba(0,0,0,0.14)'; c.beginPath(); c.ellipse(-0.6, 2.4, 2.6, 2.2, 0, 0, Math.PI * 2); c.fill();   // a hollow cheek
    c.fillStyle = lite; c.beginPath(); c.ellipse(-1.4, -3.8, 2.4, 1, -0.25, 0, Math.PI * 2); c.fill();   // shine on its bald head
    c.fillStyle = deep; c.beginPath(); c.ellipse(3, -1.4, 3.9, 3.3, 0, 0, Math.PI * 2); c.fill();   // deep eye sockets
    c.fillRect(7.1, 0.2, 0.9, 1.1);   // a slit of a nose
  }
  // the mouth: a dark slot of needle teeth (the jaw drops when it bites or falls)
  c.fillStyle = DRP_MOUTH; c.beginPath(); c.moveTo(1.4, 2.4); c.lineTo(7.4, 1.7); c.lineTo(7.2, 2.6 + open * 2.6); c.lineTo(1.8, 3.4 + open * 1.4); c.closePath(); c.fill();
  c.fillStyle = fl ? '#ffffff' : DRP_TOOTH; c.beginPath();
  for (let i = 0; i < 4; i++) { const x = 2.2 + i * 1.35; c.moveTo(x, 2.3 - i * 0.1); c.lineTo(x + 0.4, 3.5 - i * 0.1); c.lineTo(x + 0.8, 2.2 - i * 0.1); c.moveTo(x + 0.3, 3.4 + open * 2 - i * 0.12); c.lineTo(x + 0.7, 2.6 + open * 2 - i * 0.12); c.lineTo(x + 1.1, 3.3 + open * 2 - i * 0.12); }
  c.fill();
  if (dead) { zEye(c, 3.4, -1.4, 1.5, z.eye, true); return; }
  if (fl) return;
  const ga = c.globalAlpha, r1 = 2.5 * wide, r0 = 1.9 * wide;   // two BIG glowing yellow eyes (the far one peeks over the near one)
  c.fillStyle = z.eye; c.globalAlpha = ga * 0.3; c.beginPath(); c.moveTo(4.2 + r1 * 1.7, -1.3); c.arc(4.2, -1.3, r1 * 1.7, 0, Math.PI * 2); c.fill();
  c.globalAlpha = ga; c.beginPath(); c.moveTo(1 + r0, -1.9); c.arc(1, -1.9, r0, 0, Math.PI * 2); c.moveTo(4.2 + r1, -1.3); c.arc(4.2, -1.3, r1, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fffbe0'; c.fillRect(4.6, -2.9, 1, 1);   // a glint
  c.fillStyle = DRP_PUPIL; c.beginPath(); c.ellipse(4.7, -1.2, 0.5, 1.6 * wide, 0, 0, Math.PI * 2); c.ellipse(1.4, -1.8, 0.4, 1.2 * wide, 0, 0, Math.PI * 2); c.fill();   // slit pupils
}
function drawDropper(c, z, k, atk) {
  const fl = k.fl, dead = z.dead, C = drpCols(z.skin, z.shirt), W = fl ? '#ffffff' : '';
  const skin = k.fur, skinDk = k.dark, deep = W || C.deep, lite = W || C.lite, mid = W || C.mid, rag = k.two, ragDk = W || C.ragDk;
  const up = !dead && z.pose === 4, fall = !dead && z.pose === 3, air = !dead && !up && !fall && !z.onGround, dAir = dead && !z.onGround;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (up) { c.translate(0, -40); c.scale(1, -1); }   // on the cave roof: drawn upside down, hanging from its grip at y -40 (v0.36: z.y is the bottom of its box, 40 = BASE_H)
  const t = z.walkT * 1.7, fv = G.t * 17 + z.phase;
  let hx, hy, sx, sy, headX, headY, rot, open = atk, wide = 1;
  if (dead) {
    hx = -9; hy = -4; sx = 6; sy = -4.5; headX = 17; headY = -4.6; rot = 0.2; open = 0.6;
    const r = dAir ? -7 : 0, j = dAir ? -9 : -2.2;
    drpLimb(0, hx, hy, -17, hy + j, -25, r); drpLimb(2, hx + 1, hy, -14, hy + j - 0.5, -21, r * 0.7);
    drpLimb(1, sx, sy, 12, sy + j, 20, r); drpLimb(3, sx + 1, sy, 15, sy + j - 0.5, 24, r * 0.7);
  } else if (fall) {   // WHOA: flung out like a starfish, flailing
    hx = -8; hy = -21; sx = 7; sy = -23; headX = 18; headY = -27; rot = -0.35; open = 1; wide = 1.25;
    const f0 = Math.sin(fv), f1 = Math.sin(fv + 2), f2 = Math.sin(fv + 4), f3 = Math.sin(fv + 1);
    drpLimb(1, sx, sy, sx + 2, sy - 11 + f1, sx + 11 + f1 * 2, sy - 18 + f1 * 2);
    drpLimb(3, sx + 1, sy, sx + 10, sy - 5 + f3, sx + 17 + f3, sy - 11 + f3 * 3);
    drpLimb(0, hx, hy, hx - 6, hy - 10 + f0, hx - 15 + f0, hy - 15 + f0 * 2);
    drpLimb(2, hx + 1, hy, hx - 10, hy - 3 + f2, hx - 19 + f2, hy - 7 + f2 * 3);
  } else if (air) {   // a leap: arms out in front to grab, legs kicked out behind
    hx = -9; hy = -19; sx = 6; sy = -22; headX = 17; headY = -24; rot = -0.15; open = 0.5;
    drpLimb(0, hx, hy, hx - 8, hy - 7, hx - 17, hy + 2); drpLimb(2, hx + 1, hy, hx - 6, hy - 9, hx - 16, hy - 3);
    drpLimb(1, sx, sy, sx + 7, sy - 7, sx + 16, sy - 4); drpLimb(3, sx + 1, sy, sx + 9, sy - 5, sx + 18, sy);
  } else {   // scuttling on all fours (on the ground, or upside down on the roof): each limb lifts and swings forward, then pushes back
    const bob = -Math.abs(Math.sin(t)) * 1.2;
    hx = -9; hy = -17 + bob; sx = 6 + atk * 1.5; sy = -20 + bob - atk * 2.5; headX = 16 + atk * 3; headY = -22 + bob - atk * 2; rot = 0.3 + Math.sin(G.t * 2.4 + z.phase) * 0.06 - atk * 0.35;
    for (let i = 0; i < 4; i++) {
      const a = t + (i === 1 || i === 2 ? Math.PI : 0), s = Math.sin(a), lift = Math.max(0, Math.cos(a)) * 3.4, arm = i & 1, near = i > 1;
      const rx = (arm ? sx : hx) + (near ? 1.5 : 0), ry = arm ? sy : hy;
      if (arm && near && atk > 0) { drpLimb(i, rx, ry, rx + 3 + atk * 3, ry - 10 - atk * 3, rx + 9 + atk * 8, lerp(-lift, ry - 4, atk)); continue; }   // the claw swipe
      const tx = arm ? sx + 10 + s * 5 + (near ? 2 : 0) : hx - 8 - s * 5 + (near ? 2 : -1), ty = -lift;
      drpLimb(i, rx, ry, arm ? lerp(rx, tx, 0.35) - 2.5 : lerp(rx, tx, 0.4) + 1, Math.min(ry, ty) - (arm ? 11 : 14) - lift * 0.4, tx, ty);
    }
  }
  // the far arm and leg (darker), behind the body
  drpPair(c, 0, 1, skinDk, skinDk, fl);
  // the body: a skinny hunched back with the spine and ribs showing, a torn rag round its hips
  const bx = (hx + sx) / 2, by = (hy + sy) / 2, ba = Math.atan2(sy - hy, sx - hx), bl = Math.hypot(sx - hx, sy - hy) / 2 + 4;
  c.save(); c.translate(bx, by); c.rotate(ba);
  c.fillStyle = skin; c.beginPath(); c.moveTo(-bl, 1.5); c.quadraticCurveTo(-bl + 1, -6, -2, -6.8); c.quadraticCurveTo(bl - 2, -6.6, bl + 0.5, -1.5);
  c.quadraticCurveTo(bl, 3.4, bl - 4, 3.6); c.quadraticCurveTo(0, 2.4, -bl + 3, 4.4); c.closePath(); c.fill();   // (the back humps up in the middle)
  if (!fl) {
    c.fillStyle = mid; c.beginPath(); c.moveTo(-bl + 3, 4.4); c.quadraticCurveTo(0, 2.4, bl - 4, 3.6); c.quadraticCurveTo(0, 0.2, -bl + 2, 2.2); c.closePath(); c.fill();   // the shaded belly
    c.fillStyle = DRP_ROT; c.beginPath(); c.ellipse(-bl + 9.5, -3.2, 2.6, 1.7, 0.2, 0, Math.PI * 2); c.fill();   // a rotten patch
    c.strokeStyle = mid; c.lineWidth = 0.8; c.beginPath();   // ribs
    for (let i = 0; i < 3; i++) { const x = -1.6 + i * 2.8; c.moveTo(x, -4.2); c.quadraticCurveTo(x + 1.4, -1.2, x + 0.4, 1.8); }
    c.stroke();
    c.fillStyle = lite; c.beginPath();   // knobbly spine bumps along the top of its back
    for (let i = 0; i < 5; i++) { const x = -bl + 4 + i * (bl * 2 - 8) / 4, y = -5.6 - Math.sin((i + 0.5) / 5 * Math.PI) * 1.4; c.moveTo(x + 1.1, y); c.arc(x, y, 1.1, 0, Math.PI * 2); }
    c.fill();
  }
  poly(c, [-bl - 1, -3.5, -bl + 7, -4.8, -bl + 8.5, 3, -bl + 7, 6.6, -bl + 5.6, 4.2, -bl + 4, 7.4, -bl + 2.6, 4.4, -bl + 0.6, 6.8, -bl - 0.6, 3.6], rag);   // the rag (a ragged hem)
  if (!fl) { c.fillStyle = ragDk; c.fillRect(-bl - 0.6, -2.2, 9, 1.3); }   // a knotted rope belt
  c.restore();
  // the near arm and leg
  drpPair(c, 2, 3, skin, mid, fl);
  // the neck and the head (on the roof the head is twisted round the right way up, looking down at you)
  c.strokeStyle = skin; c.lineWidth = 3; c.beginPath(); c.moveTo(sx, sy - 0.5); c.lineTo(headX - 4, headY + 1.5); c.stroke();
  c.save(); c.translate(headX, up ? headY - 2 : headY);
  if (up) { c.scale(1, -1); c.rotate(0.45 + Math.sin(G.t * 2 + z.phase) * 0.08); } else c.rotate(rot);
  drpHead(c, z, skin, skinDk, deep, lite, open, wide, dead, fl);
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// THE BAT QUEEN (drawBatQueen, the Crystal Caverns' boss): a giant zombie bat seen from the front, her head turned a little
// towards where she's going (right). About 190 wide with her wings spread and 110 tall from her dangling claws (y 0) to her
// ears; as they flap her wing tips sweep from about y -150 to y -10. Ragged dark fur (k.fur, k.dark) with a pale belly and a
// rotten patch where her ribs show, big pointed ears (one torn), glowing red eyes (z.eye), a bat's leaf nose, two long fangs,
// a CROWN of glowing crystals, a white fur collar with a gold clasp and a torn royal cape (k.two) hanging off her shoulders,
// and huge tattered leathery wings full of holes. They flap with z.walkT (one beat about every second at walkT += dt x 1.2;
// her body bobs with them). pose 1 = SCREECH: her wings thrown up and back, her head back, her mouth WIDE open, and sound rings
// rolling out in front of her mouth. atk = a bite (the head dips, the jaws open). dead = her wings folded shut and hanging,
// her eyes out, the crystals gone dark (drawAnimal turns her as she falls: put her in the nose-dive list). Where her eyes are:
// about (6, -90) (for drawCaveEyes). Speed: colours made once per look, no gradients; each wing is one fill and two strokes.
const BQN_COLS = {};
const bqnCols = (skin, cape) => BQN_COLS[skin + cape] || (BQN_COLS[skin + cape] = { memb: shade(skin, 0.8), membDk: shade(skin, 0.45), bone: shade(skin, 1.35),
  belly: shade(skin, 0.6), deep: shade(skin, -0.5), lite: shade(skin, 0.3), capeDk: shade(cape, -0.38), capeLt: shade(cape, 0.3) });
const BQN_GEM = ['#7af0ff', '#d49aff', '#ff8ad8', '#9affd0', '#86b8ff'], BQN_GEM_DEAD = '#4a5260', BQN_GOLD = '#d8b03e', BQN_GOLD_DK = '#8a6a1e';
const BQN_CROWN = [-7.5, 7, -3, 10, 1.5, 14, 6, 10, 10.5, 7];   // the crystals: x, height (colours BQN_GEM in order)
const BQN_INK = '#1a0a12', BQN_TOOTH = '#f4ecd8', BQN_PINK = '#c46a86', BQN_RING = '#ffb8c8', BQN_FUR = '#d8d4cc', BQN_ROT = '#5a7a4a';
// A wing, in its own frame: the shoulder at (0, 0), spread out to the right. The elbow, the wrist, the four finger tips, where
// the leather joins her side, and the holes torn in it ([x, y, r]).
const BQN_WING = { E: [22, -13], W: [44, -21], T: [78, -12, 73, 16, 54, 34, 27, 38], A: [1, 30], holes: [56, 1, 3.6, 39, 15, 2.8, 22, 16, 2.2] };
const BQN_P = new Float64Array(8);   // this wing's finger tips (folded towards the wrist)
// lift: 1 = up, -1 = down (it turns about the shoulder); fold 0 = spread, 1 = shut; side 1 = her right, -1 = her left.
function bqnWing(c, x, y, side, lift, fold, memb, bone, edge, fl, dead) {
  const B = BQN_WING, T = BQN_P, wx = B.W[0], wy = B.W[1];
  c.save(); c.translate(x, y); c.scale(side, 1); c.rotate(-lift * 0.62);
  for (let i = 0; i < 8; i += 2) { T[i] = lerp(B.T[i], wx, fold); T[i + 1] = lerp(B.T[i + 1], wy + 14, fold); }
  // the leather: scalloped between the fingers, ragged at the edge (one big tear), with holes (cut out by the even-odd rule)
  c.beginPath(); c.moveTo(0, 0); c.lineTo(B.E[0], B.E[1]); c.lineTo(wx, wy); c.lineTo(T[0], T[1]);
  let px = T[0], py = T[1];
  for (let i = 2; i <= 8; i += 2) {
    const nx = i < 8 ? T[i] : B.A[0], ny = i < 8 ? T[i + 1] : B.A[1], mx = (px + nx) / 2, my = (py + ny) / 2, cx = mx + (wx - mx) * 0.32, cy = my + (wy - my) * 0.32;
    if (i === 4) {   // a ragged tear
      c.lineTo(lerp(px, cx, 0.45), lerp(py, cy, 0.45)); c.lineTo(lerp(mx, wx, 0.42), lerp(my, wy, 0.42)); c.lineTo(lerp(px, nx, 0.62), lerp(py, ny, 0.62) - 2);
      c.lineTo(lerp(nx, cx, 0.4), lerp(ny, cy, 0.4) + 3); c.lineTo(nx, ny);
    } else if (i === 8) { c.quadraticCurveTo(cx, cy, lerp(px, nx, 0.5) + 2, lerp(py, ny, 0.5) + 4); c.lineTo(lerp(px, nx, 0.62), lerp(py, ny, 0.62) - 1); c.quadraticCurveTo(cx, cy, nx, ny); }
    else c.quadraticCurveTo(cx, cy, nx, ny);
    px = nx; py = ny;
  }
  c.closePath();
  if (!dead && fold < 0.5) for (let i = 0; i < 9; i += 3) {
    const hx = B.holes[i], hy = B.holes[i + 1], r = B.holes[i + 2];
    c.moveTo(hx + r, hy); c.lineTo(hx + r * 0.2, hy + r); c.lineTo(hx - r, hy + r * 0.3); c.lineTo(hx - r * 0.6, hy - r); c.closePath();
  }
  c.fillStyle = memb; c.fill('evenodd');
  if (!fl) { c.strokeStyle = edge; c.lineWidth = 1.2; c.stroke(); }
  // the bones: four long fingers from the wrist, and the thick arm (shoulder, elbow, wrist), knuckles and a hooked thumb claw
  c.strokeStyle = bone; c.lineWidth = 1.8; c.beginPath();
  for (let i = 0; i < 8; i += 2) { c.moveTo(wx, wy); c.quadraticCurveTo(lerp(wx, T[i], 0.5) - 1, lerp(wy, T[i + 1], 0.5) - 2, T[i], T[i + 1]); }
  c.stroke();
  c.lineWidth = 4.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(B.E[0], B.E[1]); c.lineTo(wx, wy); c.stroke();
  c.fillStyle = bone; c.beginPath(); c.moveTo(B.E[0] + 3, B.E[1]); c.arc(B.E[0], B.E[1], 3, 0, Math.PI * 2); c.moveTo(wx + 3.4, wy); c.arc(wx, wy, 3.4, 0, Math.PI * 2);
  c.moveTo(wx + 1, wy - 2); c.quadraticCurveTo(wx + 2, wy - 9, wx + 7, wy - 9.5); c.lineTo(wx + 3.5, wy - 6.5); c.lineTo(wx + 2.6, wy - 1.5); c.fill();   // the thumb claw
  c.restore();
}
function drawBatQueen(c, z, k, atk) {
  const fl = k.fl, dead = z.dead, C = bqnCols(z.skin, z.shirt), F = col => (fl ? '#ffffff' : col), ph = z.phase || 0, ga = c.globalAlpha;
  const fur = k.fur, dark = k.dark, cape = k.two, deep = F(C.deep), lite = F(C.lite), belly = F(C.belly), bone = F(C.bone);
  const scr = !dead && z.pose === 1, fp = z.walkT * 5.2 + ph, f = Math.sin(fp);
  const lift = dead ? 1.95 : scr ? 1.25 + Math.sin(G.t * 30) * 0.04 : f, fold = dead ? 0.9 : scr ? 0 : Math.max(0, f) * 0.18;
  const bob = dead ? 0 : scr ? -3 : Math.cos(fp) * 3.5, open = dead ? 0.35 : scr ? 1 : atk * 0.75;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.translate(0, bob); c.rotate(dead ? 0 : Math.sin(G.t * 1.3 + ph) * 0.04);
  // the wings, behind everything (the far one, her left, a little darker and smaller)
  bqnWing(c, -14, -70, -1, lift, fold, F(C.membDk), F(C.lite), deep, fl, dead);
  bqnWing(c, 15, -70, 1, lift, fold, F(C.memb), bone, deep, fl, dead);
  // the torn royal cape hanging behind her from the shoulders, a gold edge along its ragged hem
  const sw = dead ? 0 : Math.sin(G.t * 2.2 + ph) * 2;
  c.fillStyle = cape; c.beginPath(); c.moveTo(-17, -76); c.lineTo(18, -76); c.quadraticCurveTo(30, -50, 29 + sw, -16);
  c.lineTo(24 + sw, -22); c.lineTo(19 + sw, -9); c.lineTo(12 + sw, -19); c.lineTo(5 + sw, -6); c.lineTo(-2 + sw, -17); c.lineTo(-9 + sw, -8); c.lineTo(-15 + sw, -20); c.lineTo(-21 + sw, -10); c.lineTo(-26 + sw, -19);
  c.quadraticCurveTo(-30, -50, -17, -76); c.closePath(); c.fill();
  if (!fl) { c.strokeStyle = BQN_GOLD; c.lineWidth = 1.4; c.stroke(); c.fillStyle = C.capeDk; c.beginPath(); c.moveTo(-24, -44); c.quadraticCurveTo(-26, -30, -24 + sw, -19); c.lineTo(-19, -24); c.quadraticCurveTo(-20, -36, -18, -48); c.fill(); }
  // the body: a fat furry egg with ragged tufts, a pale belly and a rotten patch where the ribs show
  c.fillStyle = fur; c.beginPath(); c.ellipse(0, -50, 20, 27, 0, 0, Math.PI * 2);
  c.moveTo(-19, -60); c.lineTo(-25, -55); c.lineTo(-20, -50); c.lineTo(-25, -44); c.lineTo(-19, -39); c.lineTo(-22, -32); c.lineTo(-15, -30);
  c.moveTo(19, -60); c.lineTo(25, -54); c.lineTo(20, -49); c.lineTo(24, -42); c.lineTo(18, -38); c.lineTo(21, -31); c.lineTo(14, -30);
  c.moveTo(-10, -26); c.lineTo(-6, -19); c.lineTo(-2, -25); c.lineTo(3, -19); c.lineTo(7, -25); c.lineTo(11, -20); c.lineTo(13, -27); c.fill();
  c.fillStyle = belly; c.beginPath(); c.ellipse(2, -45, 11.5, 18, 0, 0, Math.PI * 2); c.fill();
  if (!fl) {
    c.strokeStyle = C.lite; c.lineWidth = 0.9; c.beginPath();   // fur strokes down the belly
    for (let i = 0; i < 4; i++) { const x = -5 + i * 4.4; c.moveTo(x, -58 + Math.abs(i - 1.5) * 2); c.lineTo(x + 0.8, -50 + Math.abs(i - 1.5) * 2); }
    c.stroke();
    c.fillStyle = C.deep; c.strokeStyle = BQN_ROT; c.lineWidth = 1.6; c.beginPath(); c.ellipse(-6.5, -37, 5.6, 4.8, 0.3, 0, Math.PI * 2); c.fill(); c.stroke();   // a rotten hole...
    c.strokeStyle = '#e8e0c8'; c.lineWidth = 1.1; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(-11 + i * 0.6, -40.5 + i * 3); c.quadraticCurveTo(-6.5, -42.5 + i * 3, -2.4 + i * 0.4, -39.5 + i * 3); } c.stroke();   // ...with her ribs showing
  }
  // two little hind feet dangling under her, with hooked claws (curled up tight when she's dead)
  c.strokeStyle = dark; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-8, -27); c.lineTo(-9, -8); c.moveTo(8, -27); c.lineTo(9.5, -8); c.stroke();
  c.strokeStyle = bone; c.lineWidth = 1.3; c.beginPath();
  for (const fx of [-9, 9.5]) for (let i = -1; i <= 1; i++) { const x = fx + i * 2.4; c.moveTo(x, -8); c.quadraticCurveTo(x + i * 1.5, -2, x + 1.6 + i, dead ? -4 : 0); }
  c.stroke();
  // the fur collar (grubby white, with black spots) and its gold clasp with a crystal
  c.fillStyle = F(BQN_FUR); c.beginPath(); c.ellipse(1, -73, 21, 7, 0, 0, Math.PI * 2); c.fill();
  if (!fl) {
    c.fillStyle = 'rgba(70,60,60,0.45)'; c.beginPath(); c.ellipse(1, -70, 19, 3.6, 0, 0, Math.PI); c.fill();   // grubby underneath
    c.fillStyle = BQN_INK; c.beginPath(); for (const [x, y] of [[-15, -74], [-7, -71], [9, -71], [16, -74], [-1, -76.5]]) { c.moveTo(x + 1.1, y); c.ellipse(x, y, 1.1, 1.6, 0, 0, Math.PI * 2); } c.fill();
    circle(c, 4, -68, 3.6, BQN_GOLD); circle(c, 4, -68, 2.2, BQN_GEM[1]);
  }
  // the head: turned a little to the right, tilted back for a screech, dipped for a bite
  c.save(); c.translate(3, -86); c.rotate(dead ? 0.35 : scr ? -0.32 : atk * 0.3 + Math.sin(G.t * 2 + ph) * 0.04);
  const ew = dead ? 0 : Math.sin(G.t * 3.1 + ph) * 0.05;   // ears twitch
  // big pointed ears: the far (left) one torn at the tip, pink inside
  c.fillStyle = fur; c.beginPath(); c.moveTo(-13, -3); c.lineTo(-27, -30 + ew * 20); c.lineTo(-21.5, -26.5); c.lineTo(-21, -33 + ew * 20); c.lineTo(-3, -10); c.closePath();
  c.moveTo(4, -11); c.lineTo(22, -35 - ew * 20); c.lineTo(18, -4); c.closePath(); c.fill();
  c.fillStyle = F(BQN_PINK); c.beginPath(); c.moveTo(-11, -6); c.lineTo(-22.5, -26); c.lineTo(-5.5, -10); c.closePath(); c.moveTo(6.5, -10); c.lineTo(19.5, -28.5 - ew * 20); c.lineTo(15.5, -6.5); c.closePath(); c.fill();
  c.fillStyle = fur; c.beginPath(); c.ellipse(0, 0, 15, 13, 0, 0, Math.PI * 2); c.fill();   // the head
  c.fillStyle = lite; c.beginPath(); c.ellipse(7.5, 4, 8.5, 7, 0.1, 0, Math.PI * 2); c.fill();   // the muzzle
  if (!fl) {
    c.strokeStyle = BQN_INK; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-11, -5); c.lineTo(-4, -9);   // a stitched scar
    for (let i = 0; i < 3; i++) { const x = -9.5 + i * 2.5, y = -6 - i * 1.3; c.moveTo(x - 0.6, y - 1.2); c.lineTo(x + 0.6, y + 1.2); }
    c.stroke();
  }
  // the leaf nose, and the mouth: fangs, and wide open for a screech
  poly(c, [9, -1.5, 11, -6.5, 13, -1.5, 11, 0.5], deep);
  c.fillStyle = BQN_INK; c.beginPath(); c.ellipse(9, 6 + open * 3, 6.4 - open * 0.6, 1.4 + open * 5.2, 0, 0, Math.PI * 2); c.fill();
  if (open > 0.3 && !fl) { c.fillStyle = BQN_PINK; c.beginPath(); c.ellipse(9, 8 + open * 5, 3.4, 1.2 + open * 1.6, 0, 0, Math.PI * 2); c.fill(); }   // her tongue
  c.fillStyle = F(BQN_TOOTH); c.beginPath();
  c.moveTo(4.6, 5); c.lineTo(6, 11 + open * 1.5); c.lineTo(7.4, 5); c.moveTo(10.6, 5); c.lineTo(12, 11 + open * 1.5); c.lineTo(13.4, 5);   // two long fangs
  c.moveTo(8, 5.2); c.lineTo(9, 7.4); c.lineTo(10, 5.2); c.moveTo(6.6, 7 + open * 6); c.lineTo(7.6, 5 + open * 5.6); c.lineTo(8.6, 7 + open * 6); c.moveTo(9.8, 7 + open * 6); c.lineTo(10.8, 5 + open * 5.6); c.lineTo(11.8, 7 + open * 6); c.fill();
  // glowing red eyes, angry (the near one bigger), with a dark brow over them
  if (dead) { zEye(c, 1, -4, 2, z.eye, true); zEye(c, 11, -3.5, 2.3, z.eye, true); }
  else if (!fl) {
    c.fillStyle = z.eye; c.globalAlpha = ga * 0.32; c.beginPath(); c.moveTo(6.4, -3.8); c.arc(1, -3.8, 5.4, 0, Math.PI * 2); c.moveTo(17.2, -3.4); c.arc(11, -3.4, 6.2, 0, Math.PI * 2); c.fill();
    c.globalAlpha = ga; c.beginPath(); c.ellipse(1, -3.8, 3, 2.2, 0.25, 0, Math.PI * 2); c.moveTo(14.4, -3.4); c.ellipse(11, -3.4, 3.4, 2.5, -0.25, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ffe0d0'; c.fillRect(1.2, -4.8, 1.1, 1.1); c.fillRect(11.4, -4.4, 1.2, 1.2);
    poly(c, [-3, -8.2, 5, -6, 4.6, -5, -2.6, -6.4], deep); poly(c, [7, -6, 15.6, -8.2, 15.8, -6.4, 7.4, -5], deep);
  }
  // the crown: a battered gold band, and glowing crystals growing out of it
  c.fillStyle = F(BQN_GOLD); c.beginPath(); c.moveTo(-11, -9); c.quadraticCurveTo(1.5, -14, 14, -9); c.lineTo(14, -12.5); c.quadraticCurveTo(1.5, -17.5, -11, -12.5); c.closePath(); c.fill();
  const glow = dead ? 0 : 0.75 + 0.25 * Math.sin(G.t * 3 + ph);
  if (glow && !fl) {   // a soft halo round each crystal (no blur: a bigger see-through shard)
    c.globalAlpha = ga * 0.28 * glow;
    for (let i = 0; i < 10; i += 2) { const x = BQN_CROWN[i], h = BQN_CROWN[i + 1] + 5, b = -12 - Math.abs(x - 1.5) * 0.09; poly(c, [x - 4.5, b + 2, x - 3.6, b - h * 0.62, x, b - h, x + 3.6, b - h * 0.62, x + 4.5, b + 2], BQN_GEM[i / 2]); }
    c.globalAlpha = ga;
  }
  for (let i = 0; i < 10; i += 2) {
    const x = BQN_CROWN[i], h = BQN_CROWN[i + 1], b = -12.5 - Math.abs(x - 1.5) * 0.09, col = fl ? '#ffffff' : dead ? BQN_GEM_DEAD : BQN_GEM[i / 2];
    poly(c, [x - 2.4, b, x - 2, b - h * 0.65, x, b - h, x + 2, b - h * 0.65, x + 2.4, b], col);
    if (!fl) { c.fillStyle = dead ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.6)'; c.beginPath(); c.moveTo(x - 1.6, b - 0.5); c.lineTo(x - 1.3, b - h * 0.62); c.lineTo(x - 0.1, b - h * 0.92); c.lineTo(x - 0.3, b - 0.5); c.fill(); }   // a shiny facet
  }
  if (!fl) { c.fillStyle = BQN_GOLD_DK; c.fillRect(-11, -10.4, 25, 1.2); }
  c.restore();
  // SCREECH: sound rings rolling out in front of her mouth
  if (scr && !fl) {
    c.strokeStyle = BQN_RING; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) { const u = (G.t * 2.6 + i / 3) % 1, r = 12 + u * 60; c.globalAlpha = ga * Math.min(1, (1 - u) * 1.6); c.beginPath(); c.arc(12, -77, r, -0.7, 0.7); c.stroke(); }
    c.globalAlpha = ga;
  }
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// ---- v0.33 UNCLE BO'S ROADSIDE ZOO: the Zombie Parrot, the Zombie Ostrich and the Zombie Raccoon (stats in ZTYPES in
// js/zombies.js; the raccoons' stealing and the parrots' squawks: js/pens.js). The Silverback King is a Zombie Gorilla: his
// crown, silver back, scars, chest-beating and rock are added to drawGorilla above (the sbk* helpers below).
// Shared: a two-part limb from (sx, sy) reaching for (tx, ty), like limbIK, written into UBO_L as limb i (no new array):
// shoulder/hip x, y, elbow/knee x, y, hand/foot x, y. bend 1 = the joint sticks out backwards, -1 = forwards.
const UBO_L = new Float64Array(24);
function uboIK(i, sx, sy, tx, ty, l1, l2, bend) {
  const dx = tx - sx, dy = ty - sy, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.5);
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * bend;
  const ex = sx + Math.cos(a + b) * l1, ey = sy + Math.sin(a + b) * l1, ha = Math.atan2(ty - ey, tx - ex), o = i * 6;
  UBO_L[o] = sx; UBO_L[o + 1] = sy; UBO_L[o + 2] = ex; UBO_L[o + 3] = ey; UBO_L[o + 4] = ex + Math.cos(ha) * l2; UBO_L[o + 5] = ey + Math.sin(ha) * l2;
}
// Adds limb i to the current path (seg 0 = both parts, 1 = only the upper part, 2 = only the lower part).
function uboLimb(c, i, seg = 0) {
  const L = UBO_L, o = i * 6;
  if (seg === 2) { c.moveTo(L[o + 2], L[o + 3]); c.lineTo(L[o + 4], L[o + 5]); return; }
  c.moveTo(L[o], L[o + 1]); c.lineTo(L[o + 2], L[o + 3]);
  if (!seg) c.lineTo(L[o + 4], L[o + 5]);
}
// Adds an ellipse to the current path without a line joining it to what came before.
function uboEll(c, x, y, rx, ry, a) { c.moveTo(x + rx * Math.cos(a), y + rx * Math.sin(a)); c.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); }

// The Zombie Parrot: about 30 wide and 26 tall, flying (its feet dangle at about y -3). A macaw from the zoo's bird show gone
// zombie: feathers in k.fur (red, green or blue) with a yellow band (k.two) and blue flight feathers on its wings, ragged
// wings with a feather missing, a long tail, a bald patch with the ribs showing, a pale bare face with ONE glowing red eye in a
// sunken socket, a scruffy crest, and a big hooked beak that clacks open now and then (squawking BRAINS!). Its wings flap
// fast (z.walkT: up, edge on, down). pose 2 = diving at you: nose down, wings swept back. atk = a peck: the head lunges, beak
// wide open. Dead: falling, wings hanging limp, X eye, tongue out (drawAnimal tips it over).
const ZPR_COLS = {};
const zprCols = (skin, two) => ZPR_COLS[skin + two] || (ZPR_COLS[skin + two] = {
  flight: skin === '#2a7ad8' ? '#1d3f96' : '#2a5cc8', flightDk: skin === '#2a7ad8' ? '#132a66' : '#1c3e88',
  deep: shade(skin, -0.42), belly: skin === '#2a7ad8' ? two : shade(skin, 0.22), bandDk: shade(two, -0.35) });
const ZPR_BONE = '#ece2c6', ZPR_BEAK_DK = '#2a2624', ZPR_FACE = '#dcd8c6', ZPR_FOOT = '#8a827a', ZPR_BARE = '#c4aaa4',
  ZPR_ROT = 'rgba(120,170,70,0.95)', ZPR_STITCH = '#2a1418';
// A wing at its shoulder, drawn raised (pointing up and back) and squashed by sy (1 = up, 0 = edge on, below 0 = down under
// the body): the flight feathers (spread finger tips, one missing, a ragged trailing edge), then the band, then the coverts.
function zprWing(c, x, y, rot, sy, flight, band, cov, edge) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, sy);
  c.fillStyle = flight; c.beginPath();
  c.moveTo(2, 1); c.lineTo(1.6, -6); c.lineTo(-1.4, -12.6); c.lineTo(-5.4, -20.4);
  c.lineTo(-7.4, -15.6); c.lineTo(-9.8, -18.8); c.lineTo(-11, -13.6); c.lineTo(-11.8, -12.4); c.lineTo(-14.6, -14.6); c.lineTo(-14.4, -10.6); c.lineTo(-17, -10.6); c.lineTo(-15.2, -6.8);
  c.lineTo(-12.4, -5.6); c.lineTo(-13, -2.8); c.lineTo(-9.6, -2.6); c.lineTo(-9.4, 0); c.lineTo(-5.8, -0.6); c.lineTo(-3.6, 2.4); c.closePath();
  c.fill();
  if (band) { c.fillStyle = band; c.beginPath(); c.moveTo(2, 1); c.lineTo(1.6, -6); c.lineTo(-1.4, -12.6); c.lineTo(-6.6, -14.2); c.lineTo(-9.4, -8.8); c.lineTo(-10, -3.8); c.lineTo(-6.8, -1.6); c.lineTo(-3.6, 2); c.closePath(); c.fill(); }
  c.fillStyle = cov; c.beginPath(); c.moveTo(2, 1); c.lineTo(1.6, -6); c.lineTo(-1.4, -12.6); c.lineTo(-4.6, -12.4); c.lineTo(-5, -10.2); c.lineTo(-7, -9.4); c.lineTo(-6.8, -6.6);
  c.lineTo(-8.2, -5.4); c.lineTo(-7.2, -3); c.lineTo(-4.8, -2.2); c.lineTo(-3.4, 1.6); c.closePath(); c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = 0.8; c.stroke(); }
  c.restore();
}
function drawParrot(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, dive = z.pose === 2 && !dead, P = zprCols(z.skin, z.shirt), W = fl ? '#ffffff' : '', ph = z.phase || 0;
  const fur = k.fur, f = dead ? 0 : Math.sin(z.walkT);
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); c.translate(0, -12 - f * 0.9); c.rotate(dive ? 0.55 : dead ? 0.15 : -0.12 + f * 0.05);
  const sy = dead ? -0.62 : dive ? 0.42 + f * 0.1 : 0.22 + f * 0.86, wr = dead ? 0.55 : dive ? -0.8 : -0.12 + f * 0.14;
  // the long tail: a blue feather under a longer coloured one, ragged at the tip, swaying with the flaps
  const tw = dead ? 2.4 : dive ? -1.5 : f * 1.3;
  c.fillStyle = W || P.flight; c.beginPath(); c.moveTo(-6, -1.2); c.lineTo(-18, 0 + tw * 0.5); c.lineTo(-25.5, 3 + tw); c.lineTo(-23.8, 4.3 + tw);
  c.lineTo(-25.4, 5.8 + tw); c.lineTo(-17, 4.4 + tw * 0.5); c.lineTo(-6, 3.2); c.closePath(); c.fill();
  c.fillStyle = fur; c.beginPath(); c.moveTo(-6, -2); c.lineTo(-16.5, -1 + tw * 0.5); c.lineTo(-22.5, 1.6 + tw * 0.8); c.lineTo(-20.4, 2.6 + tw * 0.7); c.lineTo(-21.6, 3.6 + tw * 0.8);
  c.lineTo(-16, 3 + tw * 0.5); c.lineTo(-6, 2.4); c.closePath(); c.fill();
  zprWing(c, 2.6, -3.4, wr - 0.1, sy * 0.92, W || P.flightDk, null, W || P.deep);   // the far wing
  // the feet: two toes forward, two back (curled up when it's dead)
  c.strokeStyle = W || ZPR_FOOT; c.lineWidth = 1.1; c.beginPath();
  if (dead) { c.moveTo(-1.4, 4); c.lineTo(-2, 6.4); c.lineTo(-0.6, 7.2); c.moveTo(1.4, 4); c.lineTo(1.2, 6.2); c.lineTo(2.6, 6.6); }
  else { for (const [x, d] of [[-1.6, -0.6], [1.2, 0.4]]) { c.moveTo(x, 4); c.lineTo(x + d, 7.4); c.lineTo(x + d + 1.8, 8.4); c.moveTo(x + d, 7.4); c.lineTo(x + d - 1.6, 8.6); } }
  c.stroke();
  // the body: ragged feathers, a paler belly, a bald patch with the ribs showing and a green rotten spot stitched up
  c.beginPath(); shagPath(c, -0.8, 0.3, 10, 5.9, 9, -0.06, 0.13); uboEll(c, 4.4, 0.6, 5.4, 5, 0); c.fillStyle = fur; c.fill();
  c.fillStyle = W || P.belly; c.beginPath(); c.ellipse(2.6, 3, 6.2, 2.4, -0.12, 0, Math.PI * 2); c.fill();
  if (!fl) {
    c.fillStyle = ZPR_BARE; c.beginPath(); c.ellipse(-3.2, -0.2, 3, 2.3, 0.1, 0, Math.PI * 2); c.fill();
    ribs(c, -4.6, -1.8, 2, 3.2);
    c.fillStyle = ZPR_ROT; c.beginPath(); c.ellipse(4.6, -2.4, 1.6, 1.2, 0.3, 0, Math.PI * 2); c.fill();
    c.strokeStyle = ZPR_STITCH; c.lineWidth = 0.5; c.beginPath(); c.moveTo(3.2, -2.6); c.lineTo(6, -2.2); c.moveTo(4, -3.5); c.lineTo(3.9, -1.6); c.moveTo(5.2, -3.4); c.lineTo(5.1, -1.4); c.stroke();
  }
  // the head: a scruffy crest, the pale bare face round the eye, the big hooked beak (it clacks open: SQUAWK!)
  const open = dead ? 0.7 : Math.max(atk, Math.sin(G.t * 2.3 + ph * 3) > 0.72 ? Math.abs(Math.sin(G.t * 20 + ph)) * 0.7 : 0);
  c.save(); c.translate(8.8 + atk * 2.4, -4.6 + atk * 0.8); c.rotate(dead ? 0.55 : dive ? 0.15 : atk * 0.3 + Math.sin(G.t * 5 + ph) * 0.06);
  c.fillStyle = fur; c.beginPath(); c.moveTo(-4.4, -0.6); c.lineTo(-7, -4.4); c.lineTo(-3.8, -3.6); c.lineTo(-4.8, -7.2); c.lineTo(-1.4, -4.6); c.lineTo(-0.2, -7.8); c.lineTo(1.2, -4.4); c.closePath();
  uboEll(c, 0, 0, 5.2, 5.1, 0); c.fill();
  c.fillStyle = W || ZPR_FACE; c.beginPath(); c.ellipse(2.1, 0.3, 3.1, 3.5, 0.15, 0, Math.PI * 2); c.fill();
  if (!fl) {
    c.strokeStyle = 'rgba(70,40,40,0.45)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(0.4, 1.8); c.lineTo(2.6, 2.4); c.moveTo(0.8, 2.9); c.lineTo(2.8, 3.3); c.stroke();   // a macaw's face lines
    c.fillStyle = 'rgba(40,10,16,0.6)'; c.beginPath(); c.arc(2.3, -0.9, 1.95, 0, Math.PI * 2); c.fill();   // the sunken socket
  }
  zEye(c, 2.3, -0.9, 1.25, z.eye, dead);
  c.fillStyle = W || ZPR_BEAK_DK; c.beginPath(); c.moveTo(3.6, 1); c.lineTo(5, 1.1); c.lineTo(3.8, 1.6 + open * 3); c.closePath(); c.fill();   // inside the open beak
  c.save(); c.translate(4, 1.1); c.rotate(open * 0.75);   // the lower beak
  poly(c, [-0.4, 0, 3.6, 0.3, 2.4, 2.3, -0.2, 1.9], W || ZPR_BEAK_DK);
  if (open > 0.3 && !fl) circle(c, 1.6, 0.6, 0.95, dead ? '#c86a7a' : '#4a3236');   // a fat dark tongue (pink and hanging out when dead)
  c.restore();
  c.fillStyle = W || ZPR_BONE; c.beginPath(); c.moveTo(3.4, -3.2); c.bezierCurveTo(7.6, -4.6, 10, -1, 8.2, 3.3); c.quadraticCurveTo(7.4, 0.9, 4.8, 1.2); c.lineTo(3.6, 1); c.closePath(); c.fill();   // the hooked upper beak
  if (!fl) { poly(c, [7.5, 0.9, 8.2, 3.3, 8.9, 0.6], ZPR_BEAK_DK); c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(4.6, -3.1, 2.2, 0.7); }
  c.restore();
  zprWing(c, 1, -3, wr, sy, W || P.flight, W || k.two, fur, fl ? null : P.deep);   // the near wing
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Zombie Ostrich: about 40 wide and 76 tall (its head is the top). A big black-and-white ostrich gone zombie: shaggy black
// body feathers (k.fur, with a pale rim on top so it shows at night) and ragged white plumes (k.two) on its wing and tail, a
// bald patch with the ribs showing and a stitched green rot patch, a long bare neck with a stitched cut, a small fuzzy head
// with a big flat beak and two huge bulging eyes with eyelashes, and long powerful legs with big two-toed feet.
// It runs VERY fast (z.walkT: long strides, the neck pumping). In the air (!z.onGround) = jumping a wooden wall: legs tucked
// up, wings out, neck stretched forward. atk = a peck: the neck shoots forward and down, beak open.
// Dead: it falls flat BY ITSELF (z.deadT: its legs fold and it flops down on its side, legs sticking up, neck along the
// ground), so drawAnimal must not tip it over as well.
const ZOS_COLS = {};
const zosCols = skin => ZOS_COLS[skin] || (ZOS_COLS[skin] = { wing: shade(skin, 0.28), edge: shade(skin, -0.5) });
const ZOS_SKIN = '#b49c92', ZOS_SKIN_DK = '#866e68', ZOS_EDGE = '#4e3e3a', ZOS_BEAK = '#d8b28a', ZOS_BEAK_DK = '#7a5c44', ZOS_EYE = '#f4ecd2',
  ZOS_LASH = '#1e1a1a', ZOS_ROT = 'rgba(120,170,70,0.9)', ZOS_RIM = 'rgba(230,236,255,0.24)', ZOS_STITCH = '#2a1418', ZOS_MOUTH = '#3a1418';
function drawOstrich(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, air = !z.onGround && !dead, W = fl ? '#ffffff' : '', C = zosCols(z.skin);
  const skin = W || ZOS_SKIN, skinDk = fl ? '#eeeeee' : ZOS_SKIN_DK, edge = fl ? '#eeeeee' : ZOS_EDGE, black = k.fur, plume = k.two;
  const dk = dead ? Math.min(1, z.deadT * 3.2) : 0, ph = z.phase || 0;
  const t = z.walkT, s1 = Math.sin(t), c1 = Math.cos(t), bob = dead || air ? 0 : -Math.abs(c1) * 2.4;
  const bx = -4, by = lerp(-44 + bob, -13, dk), tilt = dead ? -0.16 * dk : air ? -0.08 : atk * 0.12;
  c.lineCap = 'round'; c.lineJoin = 'round';
  // the legs: from the hip, the "knee" sticking out backwards, big two-toed feet
  const hx = bx + 3, hy = by + 8;
  let nf, ff;
  if (air) { nf = [hx - 9, hy + 12]; ff = [hx - 13, hy + 10]; }
  else { nf = [3 + s1 * 15, -2 - Math.max(0, c1) * 11]; ff = [3 - s1 * 15, -2 - Math.max(0, -c1) * 11]; }
  if (dk > 0) { nf = [lerp(nf[0], 14, dk), lerp(nf[1], -40, dk)]; ff = [lerp(ff[0], 7, dk), lerp(ff[1], -43, dk)]; }
  uboIK(0, hx - 1.5, hy, ff[0], ff[1], 19, 20, 1); uboIK(1, hx, hy + 1, nf[0], nf[1], 19, 20, 1);
  const toes = (i, lift, col) => {   // a big toe with a claw and a little one behind it
    const L = UBO_L, o = i * 6, x = L[o + 4], y = L[o + 5], a = dk > 0.5 ? -1.6 : lift * 0.9 + (air ? 0.9 : 0);
    const ca = Math.cos(a), sa = Math.sin(a);
    c.strokeStyle = col; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 7.6 * ca, y + 7.6 * sa + 1.2); c.stroke();
    c.lineWidth = 2.2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4.4 * ca - 0.6, y + 4.4 * sa + 0.2); c.stroke();
    poly(c, [x + 8 * ca - 1.2 * sa, y + 8 * sa + 0.2, x + 10.6 * ca, y + 10.6 * sa + 1.6, x + 7.6 * ca + 1.2 * sa, y + 7.6 * sa + 2.6], W || '#2a2422');   // the claw
  };
  const thigh = i => { const L = UBO_L, o = i * 6; c.moveTo(L[o], L[o + 1]); c.lineTo(lerp(L[o], L[o + 2], 0.45), lerp(L[o + 1], L[o + 3], 0.45)); };
  c.strokeStyle = skinDk; c.lineWidth = 5.6; c.beginPath(); uboLimb(c, 0, 1); c.stroke();   // the far leg (a big meaty thigh, a long thin shin)
  c.lineWidth = 9; c.beginPath(); thigh(0); c.stroke();
  c.lineWidth = 3; c.beginPath(); uboLimb(c, 0, 2); c.stroke();
  toes(0, Math.max(0, -c1), skinDk);
  // the tail plumes (white, ragged, drooping), then the shaggy black body
  c.save(); c.translate(bx, by); c.rotate(tilt);
  c.beginPath(); shagPath(c, -17, 1, 7.5, 7, 7, 0.6, 0.3); c.fillStyle = plume; c.fill();
  c.beginPath(); shagPath(c, 0, 0, 18.5, 12.2, 12, -0.1, 0.13); c.fillStyle = C.edge; c.fill();
  c.beginPath(); shagPath(c, 0, 0, 17.5, 11.4, 12, -0.1, 0.13); c.fillStyle = black; c.fill();
  if (!fl) {
    c.strokeStyle = ZOS_RIM; c.lineWidth = 2.2; c.beginPath(); c.ellipse(0, 0, 16, 10, -0.1, Math.PI * 1.15, Math.PI * 1.85); c.stroke();   // a pale rim, so it shows at night
  }
  // the wing: folded on its side with white plumes at the back (raised and spread out in a jump)
  const wa = air ? -0.85 : dk > 0 ? 0.25 : -0.12 + (dead ? 0 : Math.sin(t * 2) * 0.05);
  c.save(); c.translate(3, -3); c.rotate(wa);
  c.beginPath(); shagPath(c, -14, 4, 7.5, 4.8, 7, 0.15, 0.3); c.fillStyle = plume; c.fill();
  c.beginPath(); shagPath(c, -5, 1, 11.5, 6, 8, -0.05, 0.16); c.fillStyle = W || C.wing; c.fill();
  c.restore();
  if (!fl) {
    c.fillStyle = ZOS_ROT; c.beginPath(); c.ellipse(-6, -6, 3, 2.2, 0.2, 0, Math.PI * 2); c.fill();   // a green rot patch, stitched up
    c.strokeStyle = ZOS_STITCH; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-8.8, -6.6); c.lineTo(-3.2, -5.4);
    for (let i = -1; i <= 1; i++) { c.moveTo(-6.4 + i * 1.6, -7.8); c.lineTo(-5.6 + i * 1.6, -4.2); }
    c.stroke();
    c.fillStyle = ZPR_BARE; c.beginPath(); c.ellipse(10.5, 3, 4, 3.2, -0.3, 0, Math.PI * 2); c.fill(); ribs(c, 8, 0.8, 2, 4.2);   // a bald patch on its chest, the ribs showing
  }
  c.restore();
  // the near leg, over the body
  c.strokeStyle = edge; c.lineWidth = 7; c.beginPath(); uboLimb(c, 1, 1); c.stroke();
  c.lineWidth = 10.4; c.beginPath(); thigh(1); c.stroke();
  c.lineWidth = 4.4; c.beginPath(); uboLimb(c, 1, 2); c.stroke();
  c.strokeStyle = skin; c.lineWidth = 5.6; c.beginPath(); uboLimb(c, 1, 1); c.stroke();
  c.lineWidth = 9; c.beginPath(); thigh(1); c.stroke();
  c.lineWidth = 3; c.beginPath(); uboLimb(c, 1, 2); c.stroke();
  if (!fl) circle(c, UBO_L[8], UBO_L[9], 1.9, skinDk);   // the big knobbly joint
  toes(1, Math.max(0, c1), skin);
  // the long bare neck (a stitched cut half way up), then the head
  const nx = bx + 13, ny = by - 6;
  let qx, qy;
  if (air) { qx = 25; qy = by - 18; }
  else { qx = 15 + (dead ? 0 : Math.sin(t * 2) * 1.6); qy = by - 27; }
  qx = lerp(qx, 31, atk); qy = lerp(qy, by - 5, atk);
  if (dk > 0) { qx = lerp(qx, 38, dk); qy = lerp(qy, -5.5, dk); }
  const mx = lerp(nx, qx, 0.5) + lerp(air ? -1 : 5, 2, Math.max(atk, dk)), my = lerp(ny, qy, 0.5) + 2;
  c.beginPath(); c.moveTo(nx, ny); c.quadraticCurveTo(mx, my, qx - 1.5, qy + 1.6);
  c.strokeStyle = edge; c.lineWidth = 6.2; c.stroke(); c.strokeStyle = skin; c.lineWidth = 4.6; c.stroke();
  if (!fl) {
    const cx = (nx + 2 * mx + qx) / 4, cy = (ny + 2 * my + qy) / 4;   // half way up the neck
    c.strokeStyle = ZOS_STITCH; c.lineWidth = 0.7; c.beginPath(); c.moveTo(cx - 2.6, cy - 0.4); c.lineTo(cx + 2.6, cy + 0.6);
    c.moveTo(cx - 1.4, cy - 1.6); c.lineTo(cx - 1.6, cy + 1.2); c.moveTo(cx + 0.4, cy - 1.2); c.lineTo(cx + 0.2, cy + 1.6); c.moveTo(cx + 2, cy - 0.8); c.lineTo(cx + 1.8, cy + 1.8); c.stroke();
  }
  c.beginPath(); shagPath(c, nx - 1.5, ny + 1, 5.2, 4.4, 7, 0.3, 0.25); c.fillStyle = black; c.fill();   // the black feathers round the bottom of the neck
  const open = dead ? 0.5 : Math.max(atk, air ? 0.4 : 0);
  c.save(); c.translate(qx, qy); c.rotate(dead ? 0.15 + 0.1 * dk : air ? 0.2 : atk * 0.55 + Math.sin(G.t * 3 + ph) * 0.06);
  // the far eye bulges up over the top of the head (googly, looking another way)
  if (!fl) { circle(c, 2.8, -4.2, 2.9, ZOS_EDGE); circle(c, 2.8, -4.2, 2.35, ZOS_EYE); }
  if (dead) zEye(c, 2.8, -4.4, 1.1, z.eye, true); else circle(c, 3.6 + Math.sin(G.t * 1.7 + ph) * 0.5, -4.8, 1, z.eye);
  c.fillStyle = skin; c.beginPath(); c.ellipse(0, 0, 5.6, 4.5, 0.05, 0, Math.PI * 2); c.fill();
  c.strokeStyle = skinDk; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-2.6, -3.7); c.lineTo(-4, -7); c.moveTo(-0.8, -4.3); c.lineTo(-1, -7.8); c.moveTo(0.8, -4.3); c.lineTo(1.8, -7); c.stroke();   // messy fuzz on top
  // the big beak (it opens on a peck; the tongue lolls out dead)
  c.fillStyle = W || ZOS_MOUTH; c.beginPath(); c.moveTo(3.6, 1.6); c.lineTo(11.4, 1.8); c.lineTo(3.8, 2 + open * 5.4); c.closePath(); c.fill();
  c.save(); c.translate(3.6, 2.3); c.rotate(open * 0.5);
  poly(c, [0, -0.3, 8.4, -0.1, 7.6, 1.5, 0.2, 2.2], W || ZOS_BEAK);
  if (dead && !fl) { c.fillStyle = '#d8707a'; c.beginPath(); c.ellipse(7.6, 2.6, 2.4, 1.1, 0.3, 0, Math.PI * 2); c.fill(); }
  c.restore();
  c.fillStyle = W || ZOS_BEAK; c.beginPath(); c.moveTo(3, -1.6); c.lineTo(11, -0.2); c.quadraticCurveTo(13.6, 0.8, 12, 2.3); c.lineTo(3.6, 2.4); c.closePath(); c.fill();
  if (!fl) { c.strokeStyle = ZOS_BEAK_DK; c.lineWidth = 0.7; c.beginPath(); c.moveTo(3.8, 2.3); c.lineTo(11.8, 2.2); c.stroke(); circle(c, 7, -0.4, 0.5, ZOS_BEAK_DK); }
  // the near eye: HUGE and bulging, with eyelashes
  if (!fl) { circle(c, 1, -1.2, 3.5, ZOS_EDGE); circle(c, 1, -1.2, 2.95, ZOS_EYE); }
  zEye(c, 2, -1.1, 1.35, z.eye, dead);
  if (!fl) { c.strokeStyle = ZOS_LASH; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-1.4, -3.4); c.lineTo(-2.4, -5.2); c.moveTo(0.4, -4.3); c.lineTo(0.2, -6.3); c.moveTo(2.2, -4.1); c.lineTo(3, -5.9); c.stroke(); }
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Zombie Raccoon: about 32 wide and 26 tall. A scruffy grey raccoon gone zombie (k.fur, with a dark edge so it shows at
// night), sneaking low with its back arched, on dark little legs with hands for paws (k.two); a black bandit mask with glowing
// eyes, a white brow and muzzle, round ears (one torn), a big bushy ringed tail, a bald patch with the ribs showing, a stitched
// cut along its back and a sly grin with a snaggle fang.
//   z.loot > 0 = it has STOLEN your coins: a sack with a big gold coin on it slung over its back, the sack's rope in its teeth,
//     coins spilling out behind it as it runs for it.
//   pose 4 = climbing up a wall's face (it faces the wall; the face is at x = 0.38 * z.w / scale, about +12, like the Zombie
//     Climber's): its paws grip the wall and stay put as it goes up (one climbing cycle of z.walkT = CLIMB_CYCLE x z.h / 62
//     px up the wall, as climbWall in js/fort.js moves it), the tail hanging down. With loot, the sack's on its back.
//   In the air (!z.onGround) = leaping (out over your walls with the loot): stretched out, tail streaming (nose up going up).
//   atk = a grab: both little hands reach out for your wallet, mouth open.
//   Dead: flat on its back, legs in the air, X eyes, tongue out (it lies down by itself: drawAnimal must not tip it over).
const ZRC_COLS = {};
const zrcCols = skin => ZRC_COLS[skin] || (ZRC_COLS[skin] = { deep: shade(skin, -0.5), lite: shade(skin, 0.72), mid: shade(skin, 0.3), leg: shade(skin, -0.42) });
const ZRC_P = { fur: '', deep: '', lite: '', mid: '', leg: '', two: '', fl: false };   // this call's colours (white in a hit flash)
const ZRC_BARE = '#bca6a2', ZRC_SACK = '#b48c5a', ZRC_SACK_DK = '#6e5030', ZRC_ROPE = '#d8c08a', ZRC_GOLD = '#ffd23f', ZRC_GOLD_DK = '#a87a10',
  ZRC_NOSE = '#141216', ZRC_MOUTH = '#2a0f12', ZRC_TOOTH = '#f4ecd8', ZRC_STITCH = '#2a1418', ZRC_PLANT = 0.6;
// The bushy ringed tail along a curve from (x0, y0) through (x1, y1) to (x2, y2): a dark edge, pale fur, four dark rings, a dark tip.
function zrcTail(c, P, x0, y0, x1, y1, x2, y2) {
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x1, y1, x2, y2);
  c.strokeStyle = P.deep; c.lineWidth = 7.6; c.stroke(); c.strokeStyle = P.mid; c.lineWidth = 6.2; c.stroke();
  c.strokeStyle = P.two; c.lineWidth = 1.8; c.lineCap = 'butt'; c.beginPath();
  for (let i = 0; i < 4; i++) {
    const u = 0.26 + i * 0.19, v = 1 - u, px = v * v * x0 + 2 * u * v * x1 + u * u * x2, py = v * v * y0 + 2 * u * v * y1 + u * u * y2;
    let dx = v * (x1 - x0) + u * (x2 - x1), dy = v * (y1 - y0) + u * (y2 - y1); const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
    c.moveTo(px - dy * 3.3, py + dx * 3.3); c.lineTo(px + dy * 3.3, py - dx * 3.3);
  }
  c.stroke(); c.lineCap = 'round';
  circle(c, x2, y2, 3.1, P.two);
}
// The body (centred on the origin, head end to +x, back up): the dark edge, shaggy fur (arched up over the hips), a paler
// belly, a bald patch with the ribs showing and a stitched cut along the back.
function zrcTorso(c, P) {
  c.beginPath(); shagPath(c, -5, -1, 8.2, 7.8, 9, 0, 0.14); shagPath(c, 5.6, 1.4, 7, 6.4, 8, 0, 0.14); c.fillStyle = P.deep; c.fill();
  c.beginPath(); shagPath(c, -5, -1, 7.4, 7, 9, 0, 0.14); shagPath(c, 5.6, 1.4, 6.2, 5.6, 8, 0, 0.14); c.fillStyle = P.fur; c.fill();
  c.fillStyle = P.mid; c.beginPath(); c.ellipse(1, 4.2, 8.4, 2.4, 0.04, 0, Math.PI * 2); c.fill();
  if (P.fl) return;
  c.fillStyle = ZRC_BARE; c.beginPath(); c.ellipse(-5.6, -0.6, 3, 2.7, 0.1, 0, Math.PI * 2); c.fill();
  ribs(c, -7.2, -2.6, 2, 3.8);
  c.strokeStyle = ZRC_STITCH; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-1.5, -6.6); c.quadraticCurveTo(2.6, -6.4, 5.6, -4.2);
  for (const [x, y] of [[-0.6, -6.6], [1.8, -6.2], [4, -5.2]]) { c.moveTo(x - 0.4, y - 1.3); c.lineTo(x + 0.4, y + 1.3); }
  c.stroke();
}
// The head (centred on the origin, facing right): ears (the near one torn), the bandit mask with a glowing eye, the white brow
// and muzzle, the nose and the sly grin (open 0..1 = the jaw drops).
function zrcHead(c, z, P, open, dead) {
  const fl = P.fl;
  c.fillStyle = P.deep; c.beginPath(); c.ellipse(-3.9, -4.4, 2, 2.7, -0.35, 0, Math.PI * 2); c.fill();   // the far ear
  c.fillStyle = P.lite; c.beginPath();   // the near ear (white rim; a bite out of its top)
  c.moveTo(-3.4, -3.2); c.quadraticCurveTo(-4, -8.2, -1.6, -8.3); c.lineTo(-1, -6.9); c.lineTo(-0.2, -7.8); c.quadraticCurveTo(1.6, -6.2, 1.2, -3.2); c.closePath(); c.fill();
  c.fillStyle = P.fur; c.beginPath(); uboEll(c, -1.2, -5.2, 1.3, 1.8, 0.05); uboEll(c, 0, 0, 5.4, 4.9, 0); c.fill();
  c.fillStyle = P.lite; c.beginPath(); uboEll(c, 4.1, 1.9, 3.7, 2.5, 0.2); uboEll(c, 1.4, -3.4, 3.4, 1.15, 0.06); uboEll(c, -0.4, 2.8, 3.2, 1.7, 0.2); c.fill();   // the muzzle, the white brow and the cheek
  c.fillStyle = P.two; c.beginPath(); c.moveTo(-4.6, -0.8); c.quadraticCurveTo(-1.4, -3.4, 3.2, -2.4); c.quadraticCurveTo(5, -1.4, 4.2, 0.3);
  c.quadraticCurveTo(2, 1.2, -0.6, 0.7); c.quadraticCurveTo(-2.8, 0.3, -4.6, -0.8); c.fill();   // the bandit mask
  zEye(c, 2, -0.9, 1.25, z.eye, dead);
  circle(c, 7.6, 1.4, 1.2, fl ? '#ffffff' : ZRC_NOSE);
  if (open > 0.05) { c.fillStyle = ZRC_MOUTH; c.beginPath(); c.ellipse(5, 3.6, 2.3, 0.6 + open * 1.6, 0.15, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = fl ? '#ffffff' : ZRC_MOUTH; c.lineWidth = 0.7; c.beginPath(); c.moveTo(2.4, 2.8); c.quadraticCurveTo(4.8, 3.9, 7, 2.6); c.stroke();   // the sly grin
  poly(c, [4.4, 3.4, 5.4, 3.5, 5, 4.9], fl ? '#ffffff' : ZRC_TOOTH);   // a snaggle fang
  if (dead && !fl) { c.fillStyle = '#d8707a'; c.beginPath(); c.ellipse(5.6, 5, 1.1, 1.8, 0.3, 0, Math.PI * 2); c.fill(); }   // tongue out
}
// The stolen coins: a sack with a big gold coin on it, centred on (x, y) and turned a; its tied neck points along +x.
function zrcSack(c, x, y, a, fl) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = fl ? '#ffffff' : ZRC_SACK_DK; c.beginPath(); uboEll(c, 0, 0, 6.6, 5.6, 0); c.moveTo(4.6, -2.6); c.lineTo(8.6, -4.4); c.lineTo(9, -1.2); c.lineTo(5.4, 1.4); c.fill();
  c.fillStyle = fl ? '#ffffff' : ZRC_SACK; c.beginPath(); uboEll(c, -0.3, 0.2, 5.8, 4.8, 0); c.moveTo(5, -1.8); c.lineTo(8.1, -3.6); c.lineTo(8.3, -1.6); c.lineTo(5.2, 0.6); c.fill();
  if (!fl) {
    c.strokeStyle = ZRC_ROPE; c.lineWidth = 1.2; c.beginPath(); c.moveTo(5.4, -2.4); c.lineTo(5.9, 1); c.stroke();   // the rope tied round its neck
    c.strokeStyle = 'rgba(70,45,20,0.6)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-4, -2); c.lineTo(-1.6, -0.6); c.moveTo(-3.6, 2.6); c.lineTo(-1.2, 3.4); c.stroke();   // patches and folds
  }
  circle(c, -0.6, 0.4, 2.9, fl ? '#ffffff' : ZRC_GOLD_DK); circle(c, -0.6, 0.4, 2.2, fl ? '#ffffff' : ZRC_GOLD);   // the gold coin
  if (!fl) { c.fillStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.ellipse(-1.3, -0.4, 0.8, 0.45, -0.6, 0, Math.PI * 2); c.fill(); }
  c.restore();
}
// A few coins spilling out of the sack's open end behind (x, y), flying back and falling as it runs.
function zrcSpill(c, x, y, ph, fl) {
  const ga = c.globalAlpha;
  for (let i = 0; i < 3; i++) {
    const u = (((G.t * 1.9 + i / 3 + ph) % 1) + 1) % 1, px = x - u * 13, py = y - u * 7 + u * u * 22, w = Math.abs(Math.cos(G.t * 9 + i * 2)) * 1.7 + 0.35;
    c.globalAlpha = ga * Math.min(1, (1 - u) * 2.5);
    c.fillStyle = fl ? '#ffffff' : ZRC_GOLD_DK; c.beginPath(); c.ellipse(px, py, w + 0.4, 2.1, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = fl ? '#ffffff' : ZRC_GOLD; c.beginPath(); c.ellipse(px, py, w, 1.6, 0, 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = ga;
}
// The four legs (UBO_L 0 far hind, 1 far front, 2 near hind, 3 near front): the far pair dark, the near pair with an edge;
// each ends in a little dark hand.
function zrcLegs(c, P, i, j, near) {
  c.beginPath(); uboLimb(c, i); uboLimb(c, j);
  if (near) { c.strokeStyle = P.deep; c.lineWidth = 3.8; c.stroke(); }
  c.strokeStyle = near ? P.leg : P.deep; c.lineWidth = 2.6; c.stroke();
  c.fillStyle = P.two; c.beginPath();
  for (const n of [i, j]) uboEll(c, UBO_L[n * 6 + 4] + 0.6, UBO_L[n * 6 + 5], 1.9, 1.3, 0);
  c.fill();
}
function drawRaccoon(c, z, k, atk) {
  const C = zrcCols(z.skin), P = ZRC_P, fl = k.fl, W = fl ? '#ffffff' : '', dead = z.dead, loot = z.loot > 0, ph = z.phase || 0;
  P.fl = fl; P.fur = k.fur; P.two = W || z.shirt; P.deep = fl ? '#f0f0f0' : C.deep; P.lite = W || C.lite; P.mid = W || C.mid; P.leg = fl ? '#eeeeee' : C.leg;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (dead) zrcDead(c, z, P, loot);
  else if (z.pose === 4) zrcClimb(c, z, P, loot, atk);
  else zrcRun(c, z, P, loot, atk);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
// Sneaking along on all fours (a quick scamper running off with the loot), grabbing (atk), or leaping (in the air).
function zrcRun(c, z, P, loot, atk) {
  const air = !z.onGround, t = z.walkT * (loot ? 1.1 : 1.3), ph = z.phase || 0;
  const up = air ? clamp(-(Number.isFinite(z.vy) ? z.vy : 0) / 600, -1, 1) : 0;
  const bob = air ? 0 : -Math.abs(Math.sin(t)) * (loot ? 1.6 : 0.9);
  const tilt = air ? -0.1 - 0.3 * up : loot ? 0.06 : -0.04 + atk * -0.25;
  const px = -2, py = -13 + bob, ct = Math.cos(tilt), st = Math.sin(tilt);
  const X = (x, y) => px + x * ct - y * st, Y = (x, y) => py + x * st + y * ct;   // the body's frame
  // where the paws go: trotting (diagonal pairs), stretched out in a leap, reaching out on a grab
  const s1 = Math.sin(t), c1 = Math.cos(t), a = loot ? 6.5 : 4.6, lift = loot ? 4.2 : 2.6;
  const step = (x, s, cc) => [x + s * a, -0.8 - Math.max(0, cc) * lift];
  let fh, ff, nh, nf;
  if (air) { fh = [X(-18, 4), Y(-18, 4)]; nh = [X(-16, 6), Y(-16, 6)]; ff = [X(17, 3), Y(17, 3)]; nf = [X(19, 5.5), Y(19, 5.5)]; }
  else { fh = step(-6, -s1, -c1); nh = step(-8, s1, c1); ff = step(6, s1, c1); nf = step(8, -s1, -c1); }
  if (atk > 0 && !air) { ff = [lerp(ff[0], 15, atk), lerp(ff[1], -16, atk)]; nf = [lerp(nf[0], 17, atk), lerp(nf[1], -14, atk)]; }
  uboIK(0, X(-6, 2), Y(-6, 2), fh[0], fh[1], 5.5, 6, -1); uboIK(1, X(5, 3), Y(5, 3), ff[0], ff[1], 5, 5, 1);
  uboIK(2, X(-7, 3), Y(-7, 3), nh[0], nh[1], 5.5, 6, -1); uboIK(3, X(6.5, 3.5), Y(6.5, 3.5), nf[0], nf[1], 5, 5, 1);
  // the tail: held out low behind it (sneaky), streaming straight back when it's running off or leaping
  const sw = Math.sin(t * 0.5 + ph) * 1.4;
  if (air || loot) zrcTail(c, P, X(-11, -1), Y(-11, -1), X(-19, -3 + sw * 0.5), Y(-19, -3 + sw * 0.5), X(-26, -5 + sw), Y(-26, -5 + sw));
  else zrcTail(c, P, X(-11, -1), Y(-11, -1), X(-19, -7 + sw), Y(-19, -7 + sw), X(-25, -1 + sw), Y(-25, -1 + sw));
  zrcLegs(c, P, 0, 1, false);
  c.save(); c.translate(px, py); c.rotate(tilt);
  zrcTorso(c, P);
  if (loot) zrcSack(c, -3.6, -10.4, -0.25, P.fl);
  c.restore();
  if (loot && !P.fl) zrcSpill(c, X(-9, -10), Y(-9, -10), ph, false);
  zrcLegs(c, P, 2, 3, true);
  const hx = X(12.5 + atk * 2, -1.5 - atk * 2), hy = Y(12.5 + atk * 2, -1.5 - atk * 2) + (air ? 0 : Math.sin(t * 2) * 0.5);
  c.save(); c.translate(hx, hy); c.rotate(tilt * 0.6 - atk * 0.2 + (air ? -0.15 * up : Math.sin(G.t * 3 + ph) * 0.05));
  zrcHead(c, z, P, loot ? 0.5 : air ? 0.4 : atk, false);
  c.restore();
  if (loot && !P.fl) {   // the sack's rope, held in its teeth
    c.strokeStyle = ZRC_ROPE; c.lineWidth = 0.9; c.beginPath(); c.moveTo(X(5, -13.2), Y(5, -13.2));
    c.quadraticCurveTo(X(12, -9), Y(12, -9), hx + 4.4, hy + 3.6); c.stroke();
  }
}
// Climbing up a wall's face (on its right): body upright, belly to the wall, paws planted on it.
function zrcClimb(c, z, P, loot, atk) {
  const s = z.h / BASE_H.raccoon, wx = 0.38 * z.w / s - 0.6, ph = z.phase || 0;
  const D = CLIMB_CYCLE * BASE_H.raccoon / 62 * ZRC_PLANT, u0 = z.walkT / (Math.PI * 2);
  const paw = o => {   // a paw's height offset (planted: it slides down the picture as the raccoon goes up, so it stays put on
    const u = (((u0 + o) % 1) + 1) % 1;   // the wall), and how far it's lifted off the wall as it reaches up again
    return u < ZRC_PLANT ? [D * (u / ZRC_PLANT - 0.5), 0] : [D * (0.5 - (u - ZRC_PLANT) / (1 - ZRC_PLANT)), Math.sin(Math.PI * (u - ZRC_PLANT) / (1 - ZRC_PLANT)) * 1.6];
  };
  const bob = Math.sin(z.walkT * 2) * 0.4, px = wx - 8.5, py = -13 + bob;
  const X = (x, y) => px + y, Y = (x, y) => py - x;   // the body's frame turned upright: its head end up, its belly to the wall
  const [o0, l0] = paw(0), [o1, l1] = paw(0.5), [o2, l2] = paw(0.5), [o3, l3] = paw(0);
  uboIK(0, X(-6, 2), Y(-6, 2), wx - 0.4 - l0, -4.4 + o0, 5.5, 6, 1); uboIK(1, X(5, 3), Y(5, 3), wx - 0.4 - l1, -22.4 + o1 - atk * 3, 5, 5, -1);
  uboIK(2, X(-7, 3), Y(-7, 3), wx - l2, -3.2 + o2, 5.5, 6, 1); uboIK(3, X(6.5, 3.5), Y(6.5, 3.5), wx - l3, -24 + o3 - atk * 3, 5, 5, -1);
  const sw = Math.sin(z.walkT * 0.5 + ph) * 1.6;
  zrcTail(c, P, X(-10, -1), Y(-10, -1), px - 5 + sw * 0.4, py + 15, px - 3 + sw, py + 21);   // hanging down
  zrcLegs(c, P, 0, 1, false);
  c.save(); c.translate(px, py); c.rotate(-Math.PI / 2);
  zrcTorso(c, P);
  if (loot) zrcSack(c, -1.6, -10, -0.15, P.fl);
  c.restore();
  zrcLegs(c, P, 2, 3, true);
  c.save(); c.translate(X(12, -1.6), Y(12, -1.6)); c.rotate(-1.25 + Math.sin(z.walkT * 2 + ph) * 0.05);   // looking up the wall
  zrcHead(c, z, P, atk, false);
  c.restore();
}
// Dead: flat on its back, legs in the air (the body is drawn upside down), the tail lying flat. A dropped sack spills its coins.
function zrcDead(c, z, P, loot) {
  zrcTail(c, P, -11, -4, -18, -2, -25, -2.6);
  if (loot) { zrcSack(c, -16, -4.6, -0.5, P.fl); if (!P.fl) { circle(c, -24, -1.2, 1.7, ZRC_GOLD_DK); circle(c, -24, -1.2, 1.3, ZRC_GOLD); circle(c, -21, -0.9, 1.5, ZRC_GOLD); } }
  c.save(); c.translate(0, -21); c.scale(1, -1);   // flipped over y -10.5: its back on the ground, legs up
  uboIK(0, -8, -11, -11.5, 0.4, 5.5, 6, -1); uboIK(1, 3, -10, 2, 0.6, 5, 5, 1);
  uboIK(2, -9, -10, -6, 0.8, 5.5, 6, -1); uboIK(3, 4.5, -9.5, 8, 0.2, 5, 5, 1);
  zrcLegs(c, P, 0, 1, false);
  c.save(); c.translate(-2, -13); zrcTorso(c, P); c.restore();
  zrcLegs(c, P, 2, 3, true);
  c.save(); c.translate(10.5, -11.5); c.rotate(0.35); zrcHead(c, z, P, 0.4, true); c.restore();
  c.restore();
}

// ---- The Silverback King's extra parts (drawGorilla calls these only for z.type 'silverback') -------------------------
const SBK_HAIR = '#cfd0d8', SBK_SCAR = '#c49690', SBK_STITCH = '#2a1418', SBK_GOLD = '#f2c434', SBK_GOLD_DK = '#9a6a10', SBK_GOLD_LT = '#fff0a0',
  SBK_RUBY = '#d8243a', SBK_SAPPHIRE = '#3a6ae0', SBK_RING = '#fff0b8';
// Silver over his back AND his broad shoulders (in the body's frame, clipped to it), silver hairs, and three old claw scars
// across his shoulder, stitched.
function sbkBack(c, silver) {
  c.fillStyle = silver; c.beginPath(); uboEll(c, -12, -72, 22, 10, -0.6); uboEll(c, 0, -84, 17, 6.5, -0.18); uboEll(c, -22, -54, 12, 9, -1.1); c.fill();
  c.strokeStyle = SBK_HAIR; c.lineWidth = 1.1; c.beginPath();
  for (let i = 0; i < 8; i++) { const x = -24 + i * 4, y = -62 - i * 3.2 + (i > 4 ? (i - 4) * 2.6 : 0); c.moveTo(x, y); c.lineTo(x + 3.2, y + 2.4); }
  c.stroke();
  c.strokeStyle = SBK_SCAR; c.lineWidth = 1.6; c.beginPath();
  for (let i = 0; i < 3; i++) { c.moveTo(4 + i * 4, -88 + i * 1.2); c.lineTo(10 + i * 4.4, -74 + i * 1.4); }
  c.stroke();
  c.strokeStyle = SBK_STITCH; c.lineWidth = 0.8; c.beginPath();
  for (let i = 0; i < 3; i++) for (let j = 1; j < 3; j++) { const x = 4 + i * 4 + j * (6 + i * 0.4) / 3, y = -88 + i * 1.2 + j * 14 / 3; c.moveTo(x - 1.4, y + 0.4); c.lineTo(x + 1.4, y - 0.6); }
  c.stroke();
}
// His face (in the head's frame): a brow pulled down in an angry V, and a stitched scar across his eye.
function sbkFace(c, deep, fl) {
  poly(c, [2.5, -9.4, 20.6, -6.4, 20.6, -2.6, 13, -3.2, 2.5, -5.8], deep);
  if (fl) return;
  c.strokeStyle = SBK_SCAR; c.lineWidth = 1.3; c.beginPath(); c.moveTo(7.6, -11); c.lineTo(12.6, 4.2); c.stroke();
  c.strokeStyle = SBK_STITCH; c.lineWidth = 0.7; c.beginPath();
  for (const u of [0.2, 0.5, 0.8]) { const x = 7.6 + 5 * u, y = -11 + 15.2 * u; c.moveTo(x - 1.5, y + 0.3); c.lineTo(x + 1.5, y - 0.5); }
  c.stroke();
}
// A little golden crown (a bit small for him), tipped to one side on top of his head: three points with pearls, gems in the band.
function sbkCrown(c, fl, dead) {
  c.save(); c.translate(-1.4, -19.6); c.rotate(dead ? -0.6 : -0.34);
  const pts = s => { c.beginPath(); c.moveTo(-6.4 * s, 1.6); c.lineTo(-7 * s, -5.8 * s); c.lineTo(-3.4 * s, -2.2 * s); c.lineTo(0, -8 * s); c.lineTo(3.4 * s, -2.2 * s); c.lineTo(7 * s, -5.8 * s); c.lineTo(6.4 * s, 1.6); c.closePath(); c.fill(); };
  c.fillStyle = fl ? '#ffffff' : SBK_GOLD_DK; pts(1.16);
  c.fillStyle = fl ? '#ffffff' : SBK_GOLD; pts(1);
  if (!fl) {
    c.fillStyle = SBK_GOLD_DK; c.fillRect(-6.6, -1.2, 13.2, 1);   // the band
    c.fillStyle = SBK_GOLD_LT; c.beginPath(); c.moveTo(-5.6, 0.8); c.lineTo(-6, -4.2); c.lineTo(-4.8, -2.6); c.closePath(); c.fill();   // a shine
    circle(c, 0, -0.2, 1.3, SBK_RUBY); circle(c, -3.8, 0.2, 0.9, SBK_SAPPHIRE); circle(c, 3.8, 0.2, 0.9, SBK_SAPPHIRE);
    c.fillStyle = '#ffffff'; for (const [x, y] of [[-7, -6.8], [0, -9.2], [7, -6.8]]) circle(c, x, y, 1.1);   // pearls on the points
  }
  c.restore();
}
// The shock rings rolling out in front of his chest as he pounds it (x, y = in front of the chest).
function sbkRings(c, x, y) {
  const ga = c.globalAlpha;
  c.strokeStyle = SBK_RING; c.lineWidth = 2.6;
  for (let i = 0; i < 3; i++) {
    const u = (((G.t * 3.4 + i / 3) % 1) + 1) % 1;
    c.globalAlpha = ga * (1 - u) * 0.85; c.beginPath(); c.arc(x - 8, y, 10 + u * 34, -0.8, 0.8); c.stroke();
  }
  c.globalAlpha = ga;
}

// ---- v0.34 FLORIDA SWAMP (stats in ZTYPES, js/zombies.js) ----------------------------------------------------------------
//   Zombie Flamingo  a pink flamingo gone zombie, flapping in from the swamp in flocks
//   Zombie Python    a huge patterned python: pose 4 = WRAPPED round your wall, squeezing it
//   Zombie Manatee   the swamp's big one: a huge, slow, rotten sea cow, half swimming along the ground
//   Momma Gator      the swamp's boss: the gator body (drawGator in js/bosses.js) + mommaGatorBack / mommaGatorHead below
//   (the Sand Crab is drawn by drawCrab)

// The Zombie Flamingo: about 34 wide and 30 tall, flying (BASE_H 30: its body at about y -15, its long legs trailing out
// behind it to x -26). A pink flamingo gone zombie: ragged pink feathers (k.fur), big wings with black flight feathers (one
// of them gone, the bone showing at the near wing's bend), a long neck in an S, torn open in the middle down to its neck
// bones, a bent pale beak with a black tip, a grey bare face with ONE glowing yellow eye under a stitched scar, a bald
// patch with the ribs showing and a green rot spot. Big slow flaps (z.walkT x 0.62; its legs swing a little behind the beat).
// pose 2 = swooping at you: nose down, neck stretched out, wings swept back. atk = a peck: the head jabs forward and down,
// beak open (it honks now and then too). Dead: falling, it hangs limp (wings up, neck and legs dangling); on the ground
// (z.onGround) it lies on its back, legs in the air, X eye, tongue out (drawAnimal must not tip it over as well).
const ZFM_COLS = {};
const zfmCols = skin => ZFM_COLS[skin] || (ZFM_COLS[skin] = { deep: shade(skin, -0.3), lite: shade(skin, 0.2), leg: shade(skin, -0.08), knee: shade(skin, -0.42) });
const ZFM_BLACK = '#1c181e', ZFM_BLACK_FAR = '#100c12', ZFM_BEAK = '#e6d8c6', ZFM_FACE = '#c4b8b2', ZFM_BONE = '#ece2c6', ZFM_BARE = '#c6a6a4',
  ZFM_ROT = 'rgba(120,170,70,0.95)', ZFM_STITCH = '#2a1418', ZFM_MOUTH = '#3a1418', ZFM_GORE = '#5a1a24';
const ZFM_FOOT = [0, -0.6, 3.6, -2.2, 3.1, 0, 3.8, 2, 0, 0.8];   // a webbed foot, along the leg
const ZFM_UP = [1.5, -2.2, 4.6, -2.3, 6.4, -1.5, 7.5, 0.6, 7.3, 3.4, 6.7, 2.3, 6.1, 0.8, 5, 0.3, 1.6, 0.3], ZFM_UP_TIP = [5.5, -2.15, 6.4, -1.5, 7.5, 0.6, 7.3, 3.4, 6.7, 2.3, 6.1, 0.8, 5.4, 0.35];   // the beak's upper half (and its black tip)
const ZFM_LOW = [0, 0, 3.3, 0.1, 4.5, 0.6, 5.2, 2.3, 4.8, 3.3, 4.3, 1.5, 3.1, 1.1, 0.1, 1.7], ZFM_LOW_TIP = [3.9, 0.35, 4.5, 0.6, 5.2, 2.3, 4.8, 3.3, 4.3, 1.5, 3.6, 1.15];   // its lower half, from the hinge
// A wing at its shoulder, drawn raised (pointing up and back) and squashed by sy (1 = up, 0 = edge on, below 0 = hanging
// down): the black flight feathers (long ragged tips, one missing), the pink coverts over them, and (the near wing) a bone
// showing at its bend.
function zfmWing(c, x, y, rot, sy, cov, flight, edge, bone) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, sy);
  c.fillStyle = flight; c.beginPath();
  c.moveTo(2.4, 1); c.lineTo(1.6, -7); c.lineTo(-2.6, -15); c.lineTo(-8.6, -22.4); c.lineTo(-10, -18.2); c.lineTo(-13.2, -20.4);
  c.lineTo(-13.4, -15.6); c.lineTo(-17.8, -15.8); c.lineTo(-15.4, -11.6); c.lineTo(-19, -10.4); c.lineTo(-16.2, -7.4); c.lineTo(-18.6, -5);
  c.lineTo(-14.4, -3.6); c.lineTo(-15.4, -0.6); c.lineTo(-11, -0.4); c.lineTo(-9.6, 1.8); c.lineTo(-5.4, 0.9); c.lineTo(-3.4, 3); c.closePath(); c.fill();
  c.fillStyle = cov; c.beginPath();
  c.moveTo(2.4, 1); c.lineTo(1.6, -7); c.lineTo(-2.6, -15); c.lineTo(-5.4, -15.4); c.lineTo(-5.4, -12); c.lineTo(-8.4, -11.2); c.lineTo(-7.6, -7.8);
  c.lineTo(-10.8, -6.6); c.lineTo(-9.4, -3.6); c.lineTo(-12, -1.8); c.lineTo(-7.4, -0.4); c.lineTo(-4.8, 1.8); c.lineTo(-2.4, 2.6); c.closePath(); c.fill();
  if (edge) { c.strokeStyle = edge; c.lineWidth = 0.7; c.stroke(); }
  if (bone) { c.strokeStyle = bone; c.lineWidth = 1.1; c.beginPath(); c.moveTo(1.2, -6.4); c.lineTo(-2.2, -13.8); c.stroke(); circle(c, -2.3, -14.2, 1, bone); }
  c.restore();
}
function drawFlamingo(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, dive = z.pose === 2 && !dead, P = zfmCols(z.skin), W = fl ? '#ffffff' : '', ph = z.phase || 0;
  const fur = k.fur, beat = z.walkT * 0.62 + ph, f = dead ? 0 : Math.sin(beat), lag = dead ? 0 : Math.sin(beat - 1.3);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const lie = dead && z.onGround;   // dead on the ground: on its back, legs in the air (falling, it hangs limp)
  c.save();
  if (lie) { c.translate(0, -6); c.scale(1, -1); } else { c.translate(0, -15 - f * 1.3); c.rotate(dive ? 0.42 : dead ? 0.15 : -0.05 + f * 0.04); }
  const sy = lie ? -0.32 : dead ? -0.72 : dive ? 0.34 + f * 0.1 : 0.14 + f * 0.92, wr = lie ? -0.3 : dead ? 0.75 : dive ? -0.9 : -0.1 + f * 0.12;
  // the long legs trailing out behind (dangling down when it's dead): knobbly backward knees, webbed feet
  for (let j = 0; j < 2; j++) {
    const d = j ? 0 : 1.6;   // (the far leg a little lower)
    let kx, ky, fx, fy;
    if (dead) { kx = -5 - d; ky = 10; fx = -8 - d * 1.6; fy = 18.5; }
    else if (dive) { kx = -15; ky = 2.4 + d; fx = -26; fy = 1.6 + d * 1.4; }
    else { kx = -14.5; ky = 4.4 + d + lag * 1.4; fx = -24.6; fy = 6 + d * 1.6 + lag * 2.6; }
    c.strokeStyle = W || (j ? P.leg : P.deep); c.lineWidth = 1.5; c.beginPath(); c.moveTo(-4, 2.4); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke();
    c.save(); c.translate(fx, fy); c.rotate(Math.atan2(fy - ky, fx - kx));
    poly(c, ZFM_FOOT, W || P.knee);
    c.restore();
    circle(c, kx, ky, 1.25, W || P.knee);
  }
  c.fillStyle = W || P.deep; c.beginPath();   // the tail feathers
  c.moveTo(-6.5, -2); c.lineTo(-13.6, -1.8 + lag * 0.5); c.lineTo(-11.8, -0.2); c.lineTo(-14.2, 1.2 + lag * 0.5); c.lineTo(-11, 1.4); c.lineTo(-12.6, 3 + lag * 0.4); c.lineTo(-6.5, 2.8); c.closePath(); c.fill();
  zfmWing(c, 2.4, -2.8, wr - 0.14, sy * 0.9, W || P.deep, W || ZFM_BLACK_FAR, null, null);   // the far wing
  // the body: ragged pink feathers, light along its back, a bald patch with the ribs showing, a green rot spot stitched up
  c.beginPath(); shagPath(c, 0, 0, 9.4, 5.6, 9, -0.06, 0.14); c.fillStyle = fur; c.fill();
  c.fillStyle = W || P.lite; c.beginPath(); c.ellipse(0.4, -2.8, 6.8, 1.8, -0.06, 0, Math.PI * 2); c.fill();
  if (!fl) {
    c.fillStyle = ZFM_BARE; c.beginPath(); c.ellipse(-3.4, 1, 3, 2.2, 0.1, 0, Math.PI * 2); c.fill();
    ribs(c, -4.8, -0.4, 2, 3.2);
    c.fillStyle = ZFM_ROT; c.beginPath(); c.ellipse(4.4, 2, 1.7, 1.2, 0.3, 0, Math.PI * 2); c.fill();
    c.strokeStyle = ZFM_STITCH; c.lineWidth = 0.5; c.beginPath(); c.moveTo(3, 1.8); c.lineTo(5.8, 2.2); c.moveTo(3.8, 1); c.lineTo(3.7, 2.9); c.moveTo(5, 1.1); c.lineTo(4.9, 3); c.stroke();
  }
  // the long neck in an S (stretched out in a swoop, flopped down when it's dead), torn open in the middle to the bones
  let x1, y1, x2, y2, hx, hy, ha;
  if (lie) { x1 = 11; y1 = -3.6; x2 = 15; y2 = -5.6; hx = 19.4; hy = -4.6; ha = 0.1; }
  else if (dead) { x1 = 10.5; y1 = 2; x2 = 11; y2 = 8.4; hx = 8.8; hy = 11.6; ha = 1.3; }
  else if (dive) { x1 = 11; y1 = 0.6; x2 = 14; y2 = 1; hx = 18.6; hy = 3.4; ha = 0.5; }
  else { x1 = 11.6 + atk; y1 = 2.4; x2 = 9.6 + atk * 2.6; y2 = -7.4 + atk * 2.2; hx = 15.2 + atk * 4.4; hy = -7.6 + atk * 3; ha = -0.06 + atk * 0.45 + Math.sin(G.t * 3 + ph) * 0.05; }
  c.strokeStyle = fur; c.lineWidth = 2.8; c.beginPath(); c.moveTo(6.2, -1.6); c.bezierCurveTo(x1, y1, x2, y2, hx, hy); c.stroke();
  if (!fl) {   // a gash down its neck, stitched up
    const mx = (6.2 + 3 * x1 + 3 * x2 + hx) / 8, my = (-1.6 + 3 * y1 + 3 * y2 + hy) / 8;
    let tx = hx + x2 - x1 - 6.2, ty = hy + y2 - y1 + 1.6; const tl = Math.hypot(tx, ty) || 1; tx /= tl; ty /= tl;
    c.strokeStyle = ZFM_GORE; c.lineWidth = 0.9; c.beginPath(); c.moveTo(mx - tx * 1.8, my - ty * 1.8); c.lineTo(mx + tx * 1.8, my + ty * 1.8); c.stroke();
    c.strokeStyle = ZFM_STITCH; c.lineWidth = 0.45; c.beginPath();
    for (let u = -0.9; u < 1; u += 1.8) { const sx = mx + tx * u, sy2 = my + ty * u; c.moveTo(sx + ty * 1.3, sy2 - tx * 1.3); c.lineTo(sx - ty * 1.3, sy2 + tx * 1.3); }
    c.stroke();
  }
  // the head: a scruffy tuft at the back, a grey bare face, one glowing eye under a stitched scar
  const open = dead ? 0.55 : Math.max(atk, Math.sin(G.t * 1.9 + ph * 3) > 0.8 ? Math.abs(Math.sin(G.t * 18 + ph)) * 0.6 : 0);
  c.save(); c.translate(hx + 0.8, hy - 0.2); c.rotate(ha);
  c.fillStyle = fur; c.beginPath();
  c.moveTo(-2.4, -0.8); c.lineTo(-5.2, -2.2); c.lineTo(-2.8, -2.1); c.lineTo(-4.2, -3.8); c.lineTo(-1.2, -2.7); c.closePath();
  uboEll(c, 0, 0, 3.1, 2.9, 0); c.fill();
  c.fillStyle = W || ZFM_FACE; c.beginPath(); c.ellipse(1.3, 0.2, 2, 2.1, 0.1, 0, Math.PI * 2); c.fill();
  if (!fl) circle(c, 1.2, -0.5, 1.45, 'rgba(40,10,16,0.6)');
  zEye(c, 1.2, -0.5, 0.95, z.eye, dead);
  if (!fl) { c.strokeStyle = ZFM_STITCH; c.lineWidth = 0.45; c.beginPath(); c.moveTo(-1.4, -2.4); c.lineTo(2.6, -1.9); c.moveTo(-0.3, -2.9); c.lineTo(-0.5, -1.7); c.moveTo(1.3, -2.7); c.lineTo(1.1, -1.5); c.stroke(); }
  // the bent beak: thick and pale, then bent down and black past the bend; the lower half drops open (a honk, a peck, dead)
  if (open > 0.05) poly(c, [1.7, 0.3, 5.4, 0.4, 4.4 + open, 0.6 + open * 3.4], W || ZFM_MOUTH);
  c.save(); c.translate(1.7, 0.3); c.rotate(open * 0.6);
  poly(c, ZFM_LOW, W || ZFM_BEAK); poly(c, ZFM_LOW_TIP, W || ZFM_BLACK);
  if (dead && !fl) { c.fillStyle = '#c86a7a'; c.beginPath(); c.ellipse(2.4, 1.8, 1.2, 0.7, 0.4, 0, Math.PI * 2); c.fill(); }   // its tongue hanging out
  c.restore();
  poly(c, ZFM_UP, W || ZFM_BEAK); poly(c, ZFM_UP_TIP, W || ZFM_BLACK);
  c.restore();
  zfmWing(c, 0.6, -2.6, wr, sy, fur, W || ZFM_BLACK, fl ? null : P.deep, fl ? null : ZFM_BONE);   // the near wing
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Zombie Python: about 70 long (the tip of its tail at x -35, its snout at x +36) and 24 tall (BASE_H 24), on the
// ground facing right. A huge python gone zombie: a tan body (k.fur) with dark brown blotches (k.two) edged darker, a pale
// belly, a torn gash in its side with the ribs showing, a stitched green rot spot, the tip of its tail rotted down to the
// bones, a broad head with a dark arrow on top, an angry brow over ONE glowing yellow eye, fangs hanging out over its lip,
// and a forked tongue that flicks. It slithers (z.walkT: humps roll back along its body) with its head raised.
// atk = it strikes: the head jabs forward, jaws wide, fangs out.
// pose 4 = WRAPPED round the wall in front of it (fortContact stops it with the wall's face 0.38 x z.w in front of its
// middle: wallGap in js/fort.js; zpyWall finds the wall to fit the coils to it): its body comes along the ground and coils
// three times round the wall's front, the coils squeezing (G.t, and tighter on each hit: atk), the wall cracking between
// them, its head up on top hissing at your fort.
// Dead: it rolls over belly up (z.deadT), flat on the ground, jaws open, tongue out (drawAnimal must not tip it over).
const ZPY_COLS = {};
const zpyCols = (skin, two) => ZPY_COLS[skin + two] || (ZPY_COLS[skin + two] = { deep: shade(skin, -0.4), blot: two, edge: shade(two, -0.55) });
const ZPY_BELLY = '#d8cc98', ZPY_BONE = '#e8dcc0', ZPY_BONE_DK = '#9a8c70', ZPY_GORE = '#3a1418', ZPY_MEAT = '#7a2a2e', ZPY_ROT = 'rgba(120,170,70,0.9)',
  ZPY_MOUTH = '#3a0a10', ZPY_TONGUE = '#e2344a', ZPY_FANG = '#f4eedc', ZPY_STITCH = '#2a1418';
const ZPY_S = new Float64Array(3 * 24), ZPY_N = new Float64Array(2 * 24);   // spine points (x, y, half width) and their normals
const ZPY_NECK = [-0.6, 0, 1.6, -5, 6.2, -9, 11.4, -11, 15.8, -11.4];   // its neck coming up over the coils (from the wall's face, the top coil)
let ZPY_FACE = 27.6, ZPY_WW = 36;   // zpyWall: the wall it's wrapped round (its face, and how thick it is) in its picture's units
function zpyNormals(i0, i1) {   // the normals of spine points i0..i1 (pointing to its belly side: down, when it goes right)
  const S = ZPY_S, N = ZPY_N;
  for (let i = i0; i <= i1; i++) {
    const a = Math.max(i0, i - 1), b = Math.min(i1, i + 1), dx = S[b * 3] - S[a * 3], dy = S[b * 3 + 1] - S[a * 3 + 1], l = Math.hypot(dx, dy) || 1;
    N[i * 2] = -dy / l; N[i * 2 + 1] = dx / l;
  }
}
function zpyTube(c, i0, i1) {   // the outline of its body along spine points i0..i1, as a path
  const S = ZPY_S, N = ZPY_N;
  c.beginPath();
  for (let i = i0; i <= i1; i++) { const h = S[i * 3 + 2]; c.lineTo(S[i * 3] - N[i * 2] * h, S[i * 3 + 1] - N[i * 2 + 1] * h); }
  for (let i = i1; i >= i0; i--) { const h = S[i * 3 + 2]; c.lineTo(S[i * 3] + N[i * 2] * h, S[i * 3 + 1] + N[i * 2 + 1] * h); }
  c.closePath();
}
// Along spine points i0..i1: the blotches, the pale belly (bel = how far down it is: below 0 = on top, it's belly up; wide =
// how wide), and light along its back.
function zpyPattern(c, i0, i1, P, fl, bel, wide) {
  const S = ZPY_S, N = ZPY_N;
  if (!fl) {
    const b = bel < 0 ? -0.2 : 0.16;
    c.beginPath();
    for (let i = i0 + 1; i < i1; i += 2) {
      const h = S[i * 3 + 2], a = Math.atan2(N[i * 2 + 1], N[i * 2]) - Math.PI / 2;
      uboEll(c, S[i * 3] - N[i * 2] * h * b, S[i * 3 + 1] - N[i * 2 + 1] * h * b, 1.6 + h * 0.3, h * 0.62, a + (i % 4 ? 0.25 : -0.2));
    }
    c.fillStyle = P.blot; c.fill(); c.strokeStyle = P.edge; c.lineWidth = 0.7; c.stroke();
  }
  c.strokeStyle = fl ? '#ffffff' : ZPY_BELLY; c.lineWidth = wide; c.beginPath();
  for (let i = i0 + 1; i <= i1; i++) { const h = S[i * 3 + 2] * bel; c.lineTo(S[i * 3] + N[i * 2] * h, S[i * 3 + 1] + N[i * 2 + 1] * h); }
  c.stroke();
  if (fl) return;
  c.strokeStyle = 'rgba(255,255,255,0.2)'; c.lineWidth = 1; c.beginPath();
  for (let i = i0 + 1; i <= i1; i++) { const h = S[i * 3 + 2] * 0.72; c.lineTo(S[i * 3] - N[i * 2] * h, S[i * 3 + 1] - N[i * 2 + 1] * h); }
  c.stroke();
}
function zpyBones(c, fl) {   // the tip of its tail rotted down to the bones (spine points 0..2), and the rot where they come out
  const S = ZPY_S, N = ZPY_N;
  c.strokeStyle = fl ? '#ffffff' : ZPY_BONE_DK; c.lineWidth = 0.8; c.beginPath();
  for (let i = 0; i <= 2; i++) { const x = S[i * 3], y = S[i * 3 + 1], r = 1.6 + i * 0.5; c.moveTo(x - N[i * 2] * r - 0.6, y - N[i * 2 + 1] * r); c.lineTo(x + N[i * 2] * r - 0.6, y + N[i * 2 + 1] * r); }
  c.moveTo(S[0], S[1]); c.lineTo(S[6], S[7]); c.stroke();
  c.fillStyle = fl ? '#ffffff' : ZPY_BONE; c.beginPath();
  for (let i = 0; i <= 2; i++) uboEll(c, S[i * 3], S[i * 3 + 1], 0.95 + i * 0.2, 0.95 + i * 0.2, 0);
  c.fill();
  if (!fl) { c.fillStyle = ZPY_ROT; c.beginPath(); c.ellipse(S[6] + 0.3, S[7], 1.3, S[8] + 0.9, 0, 0, Math.PI * 2); c.fill(); }
}
function zpyGash(c, x, y, a, h) {   // a torn gash in its side, the ribs showing
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = ZPY_ROT; c.beginPath(); c.ellipse(0, 0, 5.4, h * 0.64 + 0.5, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = ZPY_GORE; c.beginPath(); c.ellipse(0, 0, 4.5, h * 0.56, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = ZPY_MEAT; c.beginPath(); c.ellipse(-0.6, -h * 0.14, 3, h * 0.28, 0, 0, Math.PI * 2); c.fill();
  c.strokeStyle = ZPY_BONE; c.lineWidth = 0.9; c.beginPath();
  for (let i = -1.5; i <= 1.5; i++) { c.moveTo(i * 2.2 - 0.4, -h * 0.46); c.quadraticCurveTo(i * 2.2 + 0.8, 0, i * 2.2 - 0.3, h * 0.46); }
  c.stroke();
  c.restore();
}
// Its head, in the head's frame: the back of its head at (0, 0), the snout along +x to x 13.4, the top at y -4.6, the chin at
// y 3.4. open 0..1 = jaws apart; hiss = the tongue out and quivering.
function zpyHead(c, z, k, P, open, dead, hiss) {
  const fl = k.fl, W = fl ? '#ffffff' : '', ua = -open * 0.32, la = open * 0.55, ph = z.phase || 0;
  const cu = Math.cos(ua), su = Math.sin(ua), cl = Math.cos(la), sl = Math.sin(la);
  if (open > 0.05) { c.fillStyle = W || ZPY_MOUTH; c.beginPath(); c.moveTo(-0.5, 0.8); c.lineTo(12 * cu - 0.6 * su, 12 * su + 0.6 * cu); c.lineTo(11 * cl - 1.4 * sl, 11 * sl + 1.4 * cl); c.closePath(); c.fill(); }
  // the forked tongue: it flicks out now and then, quivers out of its open mouth when it hisses, hangs out when it's dead
  let tx = 12.2, ty = 0.7, L = 0;
  if (dead) { tx = 8; ty = 1.6; }
  else if (hiss || open > 0.3) { tx = 6; ty = 1; L = 9 + Math.sin(G.t * 34) * 1.2; }
  else { const tt = (G.t * 1.3 + ph * 0.37) % 1; if (tt < 0.3) L = Math.sin(tt / 0.3 * Math.PI) * 6.5; }
  if ((L > 0.5 || dead) && !fl) {
    c.strokeStyle = ZPY_TONGUE; c.lineWidth = 0.8; c.beginPath();
    if (dead) { c.moveTo(tx, ty); c.quadraticCurveTo(12, 2.4, 13, 6); c.lineTo(12.2, 7.6); c.moveTo(13, 6); c.lineTo(14.4, 7); }
    else { const ex = tx + L, e = Math.min(1, L / 4); c.moveTo(tx, ty); c.lineTo(ex, ty + 0.2); c.lineTo(ex + 2 * e, ty - 1.3 * e); c.moveTo(ex, ty + 0.2); c.lineTo(ex + 2 * e, ty + 1.7 * e); }
    c.stroke();
  }
  c.save(); c.rotate(la);   // the lower jaw, pale underneath
  c.fillStyle = W || ZPY_BELLY; c.beginPath(); c.moveTo(-1.5, 0.4); c.lineTo(11.6, 0.6); c.quadraticCurveTo(11.4, 2.6, 8, 3.1); c.lineTo(-1.5, 3.6); c.closePath(); c.fill();
  c.restore();
  c.save(); c.rotate(ua);   // the upper head
  c.fillStyle = k.fur; c.beginPath();
  c.moveTo(-2, -3.4); c.quadraticCurveTo(4, -5.4, 9, -4.2); c.quadraticCurveTo(13.2, -3, 13.4, -0.6); c.lineTo(12.4, 0.8); c.lineTo(-1.6, 1.2); c.closePath(); c.fill();
  c.fillStyle = W || ZPY_FANG; c.beginPath();   // fangs hanging out over its lip (longer when it opens up)
  for (let fx = 7.4; fx < 11; fx += 3) { const l = 1.5 + open * 2.6; c.moveTo(fx - 0.75, 0.5); c.lineTo(fx + 0.55, 0.5); c.quadraticCurveTo(fx + 0.4, 0.5 + l * 0.6, fx - 0.4, 0.5 + l); c.closePath(); }
  c.fill();
  if (!fl) {
    poly(c, [-2, -3.4, 5, -4.9, 9.4, -4.1, 4, -2.4, -1.6, -1.2], P.blot);   // the dark arrow on top of its head
    c.strokeStyle = ZPY_BELLY; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-1, 0.5); c.lineTo(12.2, 0.4); c.stroke();   // a pale lip
    c.fillStyle = '#2a1e14'; c.beginPath(); uboEll(c, 9.6, -0.3, 0.4, 0.4, 0); uboEll(c, 10.8, -0.4, 0.4, 0.4, 0); uboEll(c, 12.2, -1.6, 0.55, 0.45, 0); c.fill();   // heat pits, nostril
    c.strokeStyle = ZPY_STITCH; c.lineWidth = 0.55; c.beginPath(); c.moveTo(0.6, -3.6); c.lineTo(3.4, -1.6);   // a stitched scar
    c.moveTo(1, -2.4); c.lineTo(2, -3.4); c.moveTo(2.2, -1.6); c.lineTo(3.1, -2.6); c.stroke();
  }
  poly(c, [4.4, -4.7, 10.6, -3.7, 9.8, -2.6, 5, -3.1], W || P.deep);   // the angry brow
  if (!fl) circle(c, 7.6, -2.3, 1.9, 'rgba(40,10,16,0.6)');
  zEye(c, 7.6, -2.3, 1.25, z.eye, dead);
  c.restore();
}
function drawPython(c, z, k, atk) {
  const P = zpyCols(z.skin, z.shirt);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (z.pose === 4 && !z.dead) zpyWrap(c, z, k, P, atk); else zpyCrawl(c, z, k, P, atk);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
function zpyCrawl(c, z, k, P, atk) {
  const S = ZPY_S, n = 20, dead = z.dead, fl = k.fl, ph = z.phase || 0, w = z.walkT * 1.6 + ph;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), hw = u < 0.55 ? 0.9 + u / 0.55 * 4.4 : 5.3 - (u - 0.55) / 0.45 * 1.5;
    const t = u > 0.66 && !dead ? (u - 0.66) / 0.34 : 0, lift = t * t * (3 - 2 * t) * (13 - atk * 5);
    const hump = dead ? 0 : Math.max(0, Math.sin(u * 10.5 + w)) * 2.3 * (1 - t);
    S[i * 3] = -35 + u * 56 - Math.sin(t * Math.PI) * 2.2 + atk * t * 7; S[i * 3 + 1] = -hw - hump - lift; S[i * 3 + 2] = hw;
  }
  const roll = dead ? Math.cos(Math.PI * Math.min(1, z.deadT * 3.4)) : 1;   // dead: it rolls over, belly up (1 .. -1)
  zpyNormals(0, n - 1);
  zpyTube(c, 2, n - 1); c.fillStyle = k.fur; c.fill();
  zpyPattern(c, 2, n - 1, P, fl, 0.6 * roll, 2 + (1 - roll) * 0.9);
  zpyBones(c, fl);
  if (!fl) {
    const g = 8 * 3; zpyGash(c, S[g], S[g + 1], Math.atan2(ZPY_N[17], ZPY_N[16]) - Math.PI / 2, S[g + 2]);
    const r = 14 * 3; rotPatch(c, S[r] + 0.5, S[r + 1] - S[r + 2] * 0.2, 2.6, 1.8, Math.atan2(ZPY_N[29], ZPY_N[28]) - Math.PI / 2, ZPY_ROT, fl);
  }
  const e = (n - 1) * 3, open = dead ? 0.5 : atk;
  c.save(); c.translate(S[e] - 1, S[e + 1]); c.rotate(dead ? 0.04 : -0.12 + Math.sin(G.t * 2.4 + ph) * 0.05 + atk * 0.08);
  if (dead) c.scale(1, roll);   // (its head rolls over with it)
  zpyHead(c, z, k, P, open, dead, false);
  c.restore();
}
function zpyWall(z) {   // where the wall it's squeezing is (ZPY_FACE, ZPY_WW), so the coils fit round it
  const s = z.h / BASE_H.python;
  let face = 0.38 * z.w + 1, ww = 36;
  const w = G.fort && typeof wallFacing === 'function' ? wallFacing(z) : null;
  if (w && WALLS[w.kind]) { ww = WALLS[w.kind].w; const d = (w.x + w.side * ww / 2 - z.x) * -w.side; if (d > 0 && d < z.w) face = d; }
  ZPY_FACE = face / s; ZPY_WW = ww / s;
}
function zpyWrap(c, z, k, P, atk) {
  zpyWall(z);
  const S = ZPY_S, fl = k.fl, ph = z.phase || 0, sq = 0.5 + 0.5 * Math.sin(G.t * 5 + ph);
  const T = 9.8 - sq * 1.1 - atk * 0.9, pitch = 16.4 - sq * 1.2 - atk * 0.6, xl = ZPY_FACE - 1.2, xr = ZPY_FACE + ZPY_WW + 1.2, xm = (xl + xr) / 2, y0 = -T / 2 - 0.4;
  // where each coil goes round the back of the wall: in shadow
  c.fillStyle = fl ? '#eeeeee' : P.deep; c.beginPath();
  for (let i = 0; i < 3; i++) { const yl = y0 - i * pitch; uboEll(c, xr + 0.6, yl - pitch / 2, T * 0.52, T * 0.5, 0); uboEll(c, xl - 0.6, yl - pitch, T * 0.52, T * 0.5, 0); }
  c.fill();
  // its body along the ground from the tip of its tail to the wall
  const n = 12;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), hw = 0.9 + Math.min(1, u / 0.6) * (T / 2 - 0.9);
    S[i * 3] = -34 + u * (xl + 34); S[i * 3 + 1] = -hw - Math.max(0, Math.sin(u * 8 + G.t * 1.5 + ph)) * 1.4 * (1 - u); S[i * 3 + 2] = hw;
  }
  zpyNormals(0, n - 1); zpyTube(c, 2, n - 1); c.fillStyle = k.fur; c.fill();
  zpyPattern(c, 2, n - 1, P, fl, 0.6, 2);
  zpyBones(c, fl);
  // three coils across the front of the wall, squeezing
  const coils = dy => { c.beginPath(); for (let i = 0; i < 3; i++) { const yl = y0 - i * pitch + dy, yr = yl - pitch / 2; c.moveTo(xl, yl); c.quadraticCurveTo(xm, (yl + yr) / 2 + 2.6, xr, yr); } };
  c.lineCap = 'butt'; c.strokeStyle = k.fur; c.lineWidth = T; coils(0); c.stroke();
  if (!fl) {
    c.strokeStyle = 'rgba(0,0,0,0.2)'; c.lineWidth = T * 0.34; coils(T * 0.32); c.stroke();   // shadow under each coil
    c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1.2; coils(-T * 0.3); c.stroke();   // light along the top
    const ba = Math.atan2(-pitch / 2, xr - xl);
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const yl = y0 - i * pitch, yr = yl - pitch / 2, ym = (yl + yr) / 2 + 2.6;
      for (let u = 0.16; u < 0.9; u += 0.34) { const v = 1 - u, bx = v * v * xl + 2 * u * v * xm + u * u * xr, by = v * v * yl + 2 * u * v * ym + u * u * yr; uboEll(c, bx, by - 0.6, 3.6, T * 0.3, ba + (u - 0.5) * 0.5 + (i === 1 ? 0.3 : -0.1)); }
    }
    c.fillStyle = P.blot; c.fill(); c.strokeStyle = P.edge; c.lineWidth = 0.7; c.stroke();
    c.strokeStyle = 'rgba(20,10,10,0.5)'; c.lineWidth = 0.8; c.beginPath();   // the wall cracking between the coils
    for (let i = 0; i < 2; i++) { const gy = y0 - i * pitch - pitch * 0.75 + 1.3 + sq * 0.4; c.moveTo(xm - 7, gy + 0.6); c.lineTo(xm - 4, gy - 1.2); c.lineTo(xm - 1.6, gy + 1); c.lineTo(xm + 1.2, gy - 0.8); c.moveTo(xm + 5, gy - 1); c.lineTo(xm + 7.4, gy + 0.8); }
    c.stroke();
    if (sq > 0.55) {   // squeeze lines
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 0.9; c.beginPath();
      for (let i = 0; i < 3; i++) { const yr = y0 - i * pitch - pitch / 2, x = xr + T * 0.62 + 1.6; c.moveTo(x, yr - 2.6); c.quadraticCurveTo(x + 1.6, yr, x, yr + 2.6); }
      c.stroke();
    }
    zpyGash(c, xm - 2, y0 - pitch - pitch / 4 + 2.2, ba, T / 2);
    rotPatch(c, xl + (xr - xl) * 0.72, y0 - 2 * pitch - pitch * 0.36 + 1.6, 2.6, 1.8, ba, ZPY_ROT, fl);
  }
  // the neck comes round the top of the wall and up, its head hissing at your fort over the top of the coils
  const yt = y0 - 3 * pitch, hw0 = T / 2;
  for (let i = 0; i < 5; i++) { S[i * 3] = xl + ZPY_NECK[i * 2]; S[i * 3 + 1] = yt + ZPY_NECK[i * 2 + 1]; S[i * 3 + 2] = hw0 - i * 0.3; }
  zpyNormals(0, 4); zpyTube(c, 0, 4); c.fillStyle = k.fur; c.fill();
  zpyPattern(c, 0, 4, P, fl, 0.6, 1.8);
  c.save(); c.translate(S[12] - 0.6, S[13]); c.rotate(0.2 + Math.sin(G.t * 9 + ph) * 0.03 + atk * 0.12);
  zpyHead(c, z, k, P, 0.5 + Math.sin(G.t * 11 + ph) * 0.12 + atk * 0.35, false, true);
  c.restore();
}

// The Zombie Manatee: about 130 long (its tail paddle at x -75, its snout at x +58) and 62 tall (BASE_H 62), facing right,
// its belly on the ground. A huge, chunky sea cow gone zombie: a wrinkly grey-blue hide (k.fur, k.dark) with green algae on
// its back, a cluster of barnacles, old boat-propeller scars stitched up, rotten patches, a hole in its flank with the ribs
// showing, seaweed draped over it, a big round paddle tail with a bite out of it, little flippers with fingernails (the near
// one rotted down to its finger bones), and a sad-angry zombie face: a heavy droopy lid and an angry brow over ONE small
// glowing red eye, a big frowning whiskery snout, drool. It drags itself along half swimming (z.walkT: the flippers row,
// the body rocks, the tail paddles up and down). atk = a headbutt bite: the head lunges up and forward, the mouth gapes.
// Dead: it rolls over belly up (z.deadT), flippers in the air, X eye, tongue out (drawAnimal must not tip it over).
const ZMT_COLS = {};
const zmtCols = skin => ZMT_COLS[skin] || (ZMT_COLS[skin] = { deep: shade(skin, -0.42), lite: shade(skin, 0.34), muz: shade(skin, 0.1), chin: shade(skin, -0.2) });
const ZMT_BARN = '#e4dac2', ZMT_BARN_DK = '#5a5046', ZMT_SCAR = '#d6b2aa', ZMT_STITCH = 'rgba(30,14,20,0.85)', ZMT_NAIL = '#e8dcc4', ZMT_BONE = '#ece2c6',
  ZMT_MOUTH = '#3a1420', ZMT_TOOTH = '#e8e0c8', ZMT_TONGUE = '#d06a7a', ZMT_ALGAE = 'rgba(96,136,58,0.42)', ZMT_ROT = 'rgba(120,170,70,0.85)', ZMT_INK = '#1e1418';
const ZMT_PADDLE = (() => {   // the round paddle tail's outline (a unit circle), with a bite taken out of its back edge
  const a = [];
  for (let i = 0; i < 18; i++) { const t = (i / 18) * Math.PI * 2, r = i === 9 ? 0.58 : i === 8 || i === 10 ? 0.84 : 1; a.push(Math.cos(t) * r, Math.sin(t) * r); }
  return a;
})();
const ZMT_BARNS = [[-3, -51.6, 2.6], [2.4, -52.6, 1.9], [7, -51.6, 2.3], [-7.4, -50.4, 1.7], [4.4, -48.6, 1.5], [-0.4, -48.4, 1.3], [-40, -36.4, 1.9], [-36.2, -38.2, 1.4]];   // [x, y, size]
const ZMT_WEED = [[-30, -48, 15], [-19, -51, 22], [14, -48, 12]];   // seaweed draped over its back: [x, top, length]
const ZMT_WHISK = [[24.6, 4.2], [27.4, 6.4], [29.6, 9.2], [26.4, 9.6], [23.6, 11.4], [27.8, 12.4], [30.6, 5.8], [25.4, 14.2], [21.4, 7.6]];   // whisker spots on its snout
function zmtFlipper(c, sx, sy, a, col, bones, fl) {   // a flipper from its shoulder, rowing (a: + = swung back); bones = rotted to its finger bones
  c.save(); c.translate(sx, sy); c.rotate(a); c.scale(0.84, 0.84);
  c.fillStyle = col; c.beginPath(); c.moveTo(-4.4, -1); c.quadraticCurveTo(-6.4, 9, -3.6, bones ? 13 : 17.4);
  c.quadraticCurveTo(0.6, bones ? 15.6 : 21, 4.8, bones ? 13.4 : 17); c.quadraticCurveTo(6.2, 8, 4.4, -1); c.closePath(); c.fill();
  if (!fl) {
    c.strokeStyle = 'rgba(0,0,0,0.22)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-3, 5); c.quadraticCurveTo(0, 6.4, 3.4, 5); c.moveTo(-3.4, 9); c.quadraticCurveTo(0, 10.4, 3.8, 9); c.stroke();
    if (bones) {
      c.fillStyle = ZMT_ROT; c.beginPath(); c.ellipse(0.6, 13.4, 4.8, 1.8, 0.08, 0, Math.PI * 2); c.fill();
      c.strokeStyle = ZMT_BONE; c.lineWidth = 1.3; c.beginPath(); c.moveTo(-2.4, 13); c.lineTo(-3, 19); c.moveTo(0.6, 14); c.lineTo(0.9, 20.6); c.moveTo(3.4, 13.4); c.lineTo(4.6, 18.8); c.stroke();
      c.fillStyle = ZMT_BONE; c.beginPath(); uboEll(c, -3, 19.2, 1, 1, 0); uboEll(c, 0.9, 20.8, 1, 1, 0); uboEll(c, 4.6, 19, 1, 1, 0); c.fill();
    } else {
      c.fillStyle = ZMT_NAIL; c.beginPath(); uboEll(c, 3.8, 14.8, 1.3, 1, 0.4); uboEll(c, 4.8, 11.6, 1.2, 0.95, 0.2); uboEll(c, 5.2, 8.4, 1.1, 0.9, 0); c.fill();
    }
  }
  c.restore();
}
function drawManatee(c, z, k, atk) {
  const dead = z.dead, fl = k.fl, F = col => (fl ? '#ffffff' : col), P = zmtCols(z.skin), ga = c.globalAlpha, ph = z.phase || 0;
  const hide = k.fur, far = k.dark, deep = F(P.deep);
  const w = dead ? 0 : z.walkT * 1.1 + ph, und = Math.sin(w);
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.save();
  if (dead) { const r = Math.cos(Math.PI * Math.min(1, z.deadT * 3.2)); c.translate(0, -27); c.scale(1, r); c.translate(0, 27); }   // it rolls over, belly up
  c.translate(0, -Math.max(0, und) * 1.6); c.rotate(-und * 0.03 - atk * 0.05);
  zmtFlipper(c, 18, -15, dead ? 1.4 : 0.2 + Math.sin(w + 0.3) * 0.6, far, false, fl);   // the far flipper
  // the tail: a thick stock and a big round paddle with a bite out of it, waving up and down as it swims
  const ta = dead ? -0.1 : Math.sin(w - 1.2) * 0.2 - 0.04, pa = dead ? 0.2 : Math.sin(w - 2.1) * 0.3;
  c.save(); c.translate(-44, -24); c.rotate(ta);
  c.fillStyle = hide; c.beginPath(); c.moveTo(8, -13); c.quadraticCurveTo(-5, -8.4, -13, -5); c.lineTo(-13, 5); c.quadraticCurveTo(-5, 9, 8, 12); c.closePath(); c.fill();
  c.save(); c.translate(-11, 0); c.rotate(pa);
  c.fillStyle = hide; c.beginPath(); for (let i = 0; i < ZMT_PADDLE.length; i += 2) c.lineTo(-10 + ZMT_PADDLE[i] * 11.5, ZMT_PADDLE[i + 1] * 13); c.closePath(); c.fill();
  if (!fl) {
    c.strokeStyle = deep; c.lineWidth = 1.2; c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.2)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-1, -6); c.quadraticCurveTo(-9, -4, -15, -9); c.moveTo(-1, 1); c.lineTo(-17, 1); c.moveTo(-1, 7); c.quadraticCurveTo(-9, 5, -15, 10); c.stroke();
  }
  c.restore(); c.restore();
  // the body: a huge round barrel, a rump tapering to the tail, a fat neck
  const body = () => { c.beginPath(); uboEll(c, -4, -27, 40, 26.5, 0); uboEll(c, -32, -24, 16, 14.5, 0); uboEll(c, 20, -26, 18, 18, 0); };
  body(); c.fillStyle = hide; c.fill();
  if (!fl) {
    c.save(); body(); c.clip();
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.beginPath(); c.ellipse(-6, -3, 56, 10, 0, 0, Math.PI * 2); c.fill();   // darker underneath
    c.fillStyle = ZMT_ALGAE; c.beginPath(); uboEll(c, -16, -51, 26, 8, -0.06); uboEll(c, 12, -48, 12, 6, 0.15); uboEll(c, -38, -36, 9, 5, -0.5); c.fill();   // green algae on its back
    c.strokeStyle = P.lite; c.globalAlpha = ga * 0.45; c.lineWidth = 2.6;   // a light rim along the top, so it shows at night
    c.beginPath(); c.ellipse(-4, -27, 39, 25.5, 0, Math.PI * 1.12, Math.PI * 1.75); c.stroke(); c.globalAlpha = ga;
    c.strokeStyle = 'rgba(0,0,0,0.2)'; c.lineWidth = 1.4; c.beginPath();   // wrinkly folds behind its head and along its side
    c.moveTo(16, -48); c.quadraticCurveTo(10, -32, 15, -12); c.moveTo(21, -46); c.quadraticCurveTo(16, -32, 20, -16); c.moveTo(-40, -14); c.quadraticCurveTo(-20, -8, 4, -10);
    c.stroke();
    c.strokeStyle = ZMT_SCAR; c.lineWidth = 2.2; c.beginPath();   // three old boat-propeller scars across its back...
    for (let i = 0; i < 3; i++) { c.moveTo(-28 + i * 6.5, -50.5 + i * 0.6); c.lineTo(-17 + i * 6.5, -35 + i * 0.6); }
    c.stroke();
    c.strokeStyle = ZMT_STITCH; c.lineWidth = 0.8; c.beginPath();   // ...stitched up
    for (let i = 0; i < 3; i++) for (let j = 1; j < 4; j++) { const x = -28 + i * 6.5 + j * 2.75, y = -50.5 + i * 0.6 + j * 3.9; c.moveTo(x - 1.6, y + 0.9); c.lineTo(x + 1.6, y - 0.9); }
    c.stroke();
    c.restore();
    ribHole(c, -12, -22, 9.5, 7, 0.05, fl);
    rotPatch(c, -32, -31, 5.6, 4.2, -0.3, ZMT_ROT, fl);
    c.fillStyle = ZMT_BARN; c.beginPath();   // barnacles
    for (const [x, y, r] of ZMT_BARNS) { c.moveTo(x - r, y + r * 0.6); c.lineTo(x - r * 0.55, y - r * 0.8); c.lineTo(x + r * 0.55, y - r * 0.8); c.lineTo(x + r, y + r * 0.6); c.closePath(); }
    c.fill();
    c.fillStyle = ZMT_BARN_DK; c.beginPath(); for (const [x, y, r] of ZMT_BARNS) uboEll(c, x, y - r * 0.72, r * 0.4, r * 0.2, 0); c.fill();
    const sw = dead ? 0 : Math.sin(G.t * 1.6 + ph);   // seaweed draped over its back, swaying
    c.lineWidth = 1.9;
    for (let j = 0; j < 2; j++) {
      c.strokeStyle = j ? '#6a9a3a' : '#3e6e2a'; c.beginPath();
      for (let i = j; i < ZMT_WEED.length; i += 2) {
        const [x, y, len] = ZMT_WEED[i];
        c.moveTo(x + 4, y - 1); c.quadraticCurveTo(x - 2 + sw, y + len * 0.5, x - 1 + sw * 2, y + len);
        c.moveTo(x + 4, y - 1); c.quadraticCurveTo(x + 6 + sw, y + len * 0.4, x + 3 + sw * 1.6, y + len * 0.7);
      }
      c.stroke();
    }
  }
  // The head: pivots at its neck (x 26, y -27): it nods as it rows, and lunges up and forward to bite (atk).
  const gape = dead ? 0.6 : atk;
  c.save(); c.translate(26 + atk * 4, -27 - atk * 2); c.rotate((dead ? 0.1 : Math.sin(w + 0.8) * 0.04) - atk * 0.2);
  c.fillStyle = F(P.chin); c.beginPath(); c.ellipse(16.5, 16 + gape * 3, 8.5, 4.2, 0.05, 0, Math.PI * 2); c.fill();   // the chin
  if (gape > 0.05) {   // inside the mouth: stubby teeth and a tongue
    c.fillStyle = F(ZMT_MOUTH); c.beginPath(); c.ellipse(17.5, 14.2 + gape * 1.6, 7.4, 0.8 + gape * 3.6, 0.05, 0, Math.PI * 2); c.fill();
    if (!fl) {
      c.fillStyle = ZMT_TOOTH; c.beginPath(); for (let i = 0; i < 4; i++) { const x = 13 + i * 2.8; c.rect(x, 12.4, 1.9, 1.6 + (i % 2) * 0.6); } c.fill();
      c.fillStyle = ZMT_TONGUE; c.beginPath(); c.ellipse(dead ? 20 : 17, dead ? 18.6 : 15.4 + gape * 2.6, dead ? 4.4 : 4, dead ? 2.4 : 1.6, 0.2, 0, Math.PI * 2); c.fill();
    }
  }
  c.fillStyle = hide; c.beginPath(); uboEll(c, 9, -1, 16, 15, 0); uboEll(c, 22, 7, 10.5, 11, 0.1); c.fill();   // the skull and the big droopy snout
  c.fillStyle = F(P.muz); c.beginPath(); c.ellipse(22.6, 7.4, 9.2, 9.6, 0.1, 0, Math.PI * 2); c.fill();
  if (!fl) {
    c.strokeStyle = 'rgba(0,0,0,0.24)'; c.lineWidth = 1.2; c.beginPath();
    c.moveTo(23, 1.6); c.quadraticCurveTo(25.6, 8.4, 22.6, 15.6);   // its split lip
    c.moveTo(-1, -12); c.quadraticCurveTo(-4.6, 0, -1, 12); c.moveTo(3.4, -14); c.quadraticCurveTo(-0.6, 0, 3.6, 13);   // neck folds
    c.moveTo(6.6, -0.4); c.quadraticCurveTo(10.6, 1.8, 15, -0.4);   // a baggy fold under its eye
    c.moveTo(14, -10.4); c.quadraticCurveTo(18.6, -9.6, 21, -5.6); c.stroke();   // wrinkles on its snout
    c.fillStyle = deep; c.beginPath(); for (const [x, y] of ZMT_WHISK) uboEll(c, x, y, 0.7, 0.7, 0); c.fill();
    c.strokeStyle = deep; c.lineWidth = 0.8; c.beginPath(); c.moveTo(31.2, 7.6); c.lineTo(34.6, 6.6); c.moveTo(31, 10.8); c.lineTo(34.4, 11.8); c.moveTo(30, 13.6); c.lineTo(32.6, 15.8); c.moveTo(31, 4.6); c.lineTo(33.8, 3); c.stroke();   // bristles
    rotPatch(c, 3, -9, 3.6, 2.6, 0.3, ZMT_ROT, fl);
  }
  c.fillStyle = F(ZMT_INK); c.beginPath(); c.ellipse(26.6, -1.8, 1.8, 0.8, -0.5, 0, Math.PI * 2); c.moveTo(31, 0.2); c.ellipse(29.6, 0.2, 1.4, 0.7, -0.7, 0, Math.PI * 2); c.fill();   // nostrils on top of its snout
  if (!fl) { c.strokeStyle = ZMT_INK; c.lineWidth = 1.3; c.beginPath(); c.moveTo(25, 15.2); c.quadraticCurveTo(16, 13.2, 10, 15.6); c.quadraticCurveTo(8.4, 16.4, 8.6, 18.2); c.stroke(); }   // the frowning mouth
  // its eye: small, glowing red, a heavy droopy lid (sad) and a brow pulled down (angry)
  if (!fl) circle(c, 11, -5, 2.6, 'rgba(40,10,16,0.6)');
  zEye(c, 11, -5, 1.6, z.eye, dead);
  if (!dead) { c.fillStyle = hide; c.beginPath(); c.ellipse(10.6, -6.9, 3.6, 2.1, -0.28, Math.PI, Math.PI * 2); c.fill(); }
  poly(c, [5, -10.6, 16.6, -7.4, 16, -5.8, 5.6, -8.6], deep);
  if (!dead && !fl) {   // drool from the corner of its mouth
    const d = (G.t * 0.7 + ph) % 1, dy = 18.6 + d * d * 22;
    c.strokeStyle = 'rgba(210,230,200,0.7)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(9, 17.4); c.lineTo(9, Math.min(dy, 24)); c.stroke();
    c.globalAlpha = ga * (1 - d) * 0.8; circle(c, 9, dy, 1.3, '#c8e0b8'); c.globalAlpha = ga;
  }
  c.restore();
  zmtFlipper(c, 24, -12, dead ? 1.1 : 0.25 + Math.sin(w) * 0.6, hide, true, fl);   // the near flipper (down to the bones)
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// Momma Gator (ZTYPES.mommagator, the Florida Swamp's boss) is drawn by drawGator (js/bosses.js), which calls these two for
// her extra bits. In the gator's body frame (facing right, feet at (0, 0), BASE_H 64: the top of her back is at about y -55),
// after the body: a dark mossy back with Spanish moss hanging off it, and up to 5 BABY GATORS riding on it, wiggling and
// snapping. They jump off at you when she shakes (T.raise: raiseMummies in js/bosses.js), so one goes for every
// T.raise / 5 raised and none are left once she's down; they go wild while she shakes (z.raiseT).
const MGT_COLS = {}, MGT_BAND = '#e2cf4a', MGT_DOTS = [-9, -2.6, -5.6, -5.6, -6.6, 0.6, 9, -2.6, 5.6, -5.6, 6.6, 0.6];   // (polka dots on her bow)
const mgtCols = skin => MGT_COLS[skin] || (MGT_COLS[skin] = { baby: shade(skin, 0.32), babyDk: shade(skin, -0.1), moss: shade(skin, -0.45) });
const mgtTop = x => -30 - 25 * Math.sqrt(Math.max(0, 1 - ((x + 6) / 72) ** 2));   // the top of her back (drawGator's body)
const MGT_BABIES = [[-50, 0.4, 1], [-29, 2.1, -1], [-7, 4.2, 1], [15, 1.3, 1], [36, 3.3, 1]];   // [x, phase, facing]: the last ones jump off first
const MGT_MOSS = (() => {   // the moss on her back: along the top (bumpy), then back along its ragged lower edge
  const a = [];
  for (let x = -68; x <= 54; x += 4) a.push(x, mgtTop(x) - 1.6 - ((x / 4) & 1) * 1.6);
  const drip = [0, 2.6, 0.8, 4.2, 1.2, 0.2, 3];
  for (let x = 54, i = 0; x >= -68; x -= 4, i++) a.push(x, mgtTop(x) + 7 + drip[i % 7]);
  return a;
})();
const MGT_TUFTS = (() => { const a = []; for (let x = -60; x <= 48; x += 9) a.push(x, mgtTop(x) - 2.6); return a; })();   // light green tufts on the moss
const MGT_SPANISH = [[-44, 15, 0.3], [-20, 20, 1.7], [4, 13, 2.9], [26, 17, 0.9]];   // Spanish moss hanging off her side: [x, length, phase]
function mommaGatorBack(c, z, fl, sway) {
  const K = mgtCols(z.skin);
  c.fillStyle = fl ? '#ffffff' : K.moss; c.beginPath(); for (let i = 0; i < MGT_MOSS.length; i += 2) c.lineTo(MGT_MOSS[i], MGT_MOSS[i + 1]); c.closePath(); c.fill();
  if (!fl) {
    c.fillStyle = '#5e7e34'; c.beginPath(); for (let i = 0; i < MGT_TUFTS.length; i += 2) uboEll(c, MGT_TUFTS[i], MGT_TUFTS[i + 1], 3.4, 1.7, 0); c.fill();
    c.lineCap = 'round'; c.strokeStyle = '#a4b092'; c.lineWidth = 1.3; c.beginPath();   // Spanish moss in wisps, swaying
    for (const [x, len, p] of MGT_SPANISH) {
      const y = mgtTop(x) + 6, s = Math.sin(G.t * 1.4 + p) * 2 + sway * 0.6;
      for (let j = 0; j < 3; j++) { const ox = x - 2.4 + j * 2.4, l = len * (1 - j * 0.24); c.moveTo(ox, y); c.quadraticCurveTo(ox - 1.5 + s * 0.6, y + l * 0.5, ox + s * (1.2 + j * 0.3), y + l); }
    }
    c.stroke();
    c.lineCap = 'butt';
  }
  const n = z.T.raise ? clamp(Math.ceil(5 * (1 - (z.raised || 0) / z.T.raise) - 1e-9), 0, 5) : 5, mad = z.raiseT > 0 && !z.dead;
  for (let i = 0; i < n; i++) { const b = MGT_BABIES[i]; mgtBaby(c, b[0], mgtTop(b[0]) - 0.6, b[2], b[1], K, fl, mad, z); }
}
// A baby gator riding on her back (feet at (x, y)): a curly tail, little feet holding on, yellow bands, a big bulging glowing
// eye, tiny teeth, jaws that snap now and then (and like mad while Momma shakes). Its jaws are turned by mgtPoly (no
// save/restore: there are five of them).
const MGT_UPPER = [-0.6, -3.2, 5, -2.6, 8.2, -1.3, 8.2, 0.4, 0, 0.5], MGT_LOWER = [0, 0, 7.4, 0.4, 6.8, 2, 0, 2];
function mgtPoly(c, pts, ox, oy, a) {   // adds a polygon (x, y, x, y, ...) turned by a about (ox, oy) to the current path
  const ca = Math.cos(a), sa = Math.sin(a);
  for (let i = 0; i < pts.length; i += 2) { const x = ox + pts[i] * ca - pts[i + 1] * sa, y = oy + pts[i] * sa + pts[i + 1] * ca; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.closePath();
}
function mgtBaby(c, x, y, face, p, K, fl, mad, z) {
  const t = G.t * (mad ? 15 : 5.5) + p, bob = -Math.abs(Math.sin(t)) * (mad ? 3 : 1.2), sw = Math.sin(t * 1.3) * (mad ? 3 : 1.8);
  const snap = mad ? Math.abs(Math.sin(G.t * 20 + p)) : Math.sin(G.t * 1.6 + p * 2.3) > 0.8 ? Math.abs(Math.sin(G.t * 16 + p)) : 0;
  const skin = fl ? '#ffffff' : K.baby, dk = fl ? '#eeeeee' : K.babyDk, ua = -snap * 0.25, cu = Math.cos(ua), su = Math.sin(ua);
  c.save(); c.translate(x, y + bob); c.scale(face * 1.45, 1.45); c.rotate(Math.sin(t * 0.6) * 0.07 - 0.04);
  c.fillStyle = dk; c.beginPath(); c.moveTo(-5, -4.6); c.quadraticCurveTo(-10, -4 + sw * 0.4, -14.5, -6.4 + sw); c.quadraticCurveTo(-10, -1, -5, -0.8); c.closePath();   // tail
  uboEll(c, -4.2, -0.4, 2.2, 1.3, 0); uboEll(c, 3.4, -0.4, 2.2, 1.3, 0); mgtPoly(c, MGT_LOWER, 8, -3.4, snap * 0.5); c.fill();   // feet, lower jaw
  c.fillStyle = skin; c.beginPath(); uboEll(c, -0.6, -3.4, 7, 3.4, -0.04); uboEll(c, 6.4, -4.4, 3.4, 2.9, 0); uboEll(c, 6, -6.6, 2.3, 2.3, 0); mgtPoly(c, MGT_UPPER, 8, -3.4, ua); c.fill();   // body, head, eye bulge, upper jaw
  if (!fl) {
    c.strokeStyle = K.moss; c.lineWidth = 0.7; c.stroke();
    c.fillStyle = MGT_BAND; c.beginPath(); for (let bx = -4.4; bx < 3; bx += 3.4) uboEll(c, bx, -3.4, 0.85, 2.5, 0.12); uboEll(c, -8.2, -2.8, 0.7, 1.4, 0.3); c.fill();   // a baby gator's yellow bands
    c.fillStyle = dk; c.beginPath(); for (let i = 0; i < 4; i++) uboEll(c, -4.6 + i * 2.8, -6.4 + Math.abs(i - 1.5) * 0.3, 1, 0.8, 0); c.fill();   // bumps on its back
    c.fillStyle = '#f4eedc'; c.beginPath();   // teeth
    for (let tx = 1.6; tx < 6.5; tx += 2.2) { c.moveTo(8 + tx * cu - 0.4 * su, -3.4 + tx * su + 0.4 * cu); c.lineTo(8 + (tx + 0.7) * cu - 2.1 * su, -3.4 + (tx + 0.7) * su + 2.1 * cu); c.lineTo(8 + (tx + 1.4) * cu - 0.4 * su, -3.4 + (tx + 1.4) * su + 0.4 * cu); }
    c.fill();
    zEye(c, 6.2, -6.8, 1.45, z.eye, false);
    c.fillStyle = '#1a1a1a'; c.beginPath(); c.rect(5.95, -8, 0.5, 2.4); uboEll(c, 8 + 7.5 * cu + 1.5 * su, -3.4 + 7.5 * su - 1.5 * cu, 0.45, 0.45, 0); c.fill();   // its slit pupil, a nostril
  }
  c.restore();
}
// In the upper jaw's frame (drawGator; the snout along +x, the top of her head at y -14, her eye at (15, -15)), after her eye:
// a big toothy grin (her mouth curls up at the back, big teeth over her lip), long eyelashes, and a big pink bow on her head.
function mommaGatorHead(c, z, fl) {
  const W = fl ? '#ffffff' : '';
  c.lineCap = 'round';
  if (!fl) { c.strokeStyle = '#2a0a10'; c.lineWidth = 2.8; c.beginPath(); c.moveTo(9, 1.8); c.quadraticCurveTo(-1, 2.6, -5.6, -5.4); c.moveTo(-7.6, -3.2); c.lineTo(-3.6, -7.6); c.stroke(); }
  c.fillStyle = W || '#f6f0de'; c.beginPath(); for (let x = 17; x < 60; x += 12.6) { c.moveTo(x, 1); c.lineTo(x + 5, 1); c.lineTo(x + 2.2, 9.4); c.closePath(); } c.fill();
  c.strokeStyle = W || '#1a1012'; c.lineWidth = 1.6; c.beginPath();
  c.lineWidth = 1.9;
  for (let a = -2.75; a < -1.5; a += 0.565) { const ca = Math.cos(a), sa = Math.sin(a); c.moveTo(14 + ca * 7, -14 + sa * 7); c.quadraticCurveTo(14 + Math.cos(a + 0.12) * 10.5, -14 + Math.sin(a + 0.12) * 10.5, 14 + Math.cos(a - 0.22) * 12.6, -14 + Math.sin(a - 0.22) * 12.6); }
  c.stroke();
  c.lineCap = 'butt';
  c.save(); c.translate(-10, -15); c.rotate(-0.3 + (z.dead ? 0.4 : Math.sin(z.walkT * 1.2) * 0.05)); c.scale(1.1, 1.1);
  c.fillStyle = W || '#ff4f9e'; c.beginPath();
  c.moveTo(0, 0); c.quadraticCurveTo(-6, -11, -13, -6); c.quadraticCurveTo(-14, 2, -6, 3); c.closePath();
  c.moveTo(0, 0); c.quadraticCurveTo(6, -11, 13, -6); c.quadraticCurveTo(14, 2, 6, 3); c.closePath();
  c.moveTo(-1.6, 1); c.lineTo(-6.4, 9.4); c.lineTo(-3.2, 8.2); c.lineTo(-1.6, 10.8); c.lineTo(0.6, 2); c.closePath();
  c.fill();
  if (!fl) {
    c.strokeStyle = '#b8286a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-2, -0.6); c.quadraticCurveTo(-6, -5, -10, -4.6); c.moveTo(2, -0.6); c.quadraticCurveTo(6, -5, 10, -4.6); c.stroke();
    c.fillStyle = '#ffd2e6'; c.beginPath(); for (let i = 0; i < 12; i += 2) uboEll(c, MGT_DOTS[i], MGT_DOTS[i + 1], 1.1, 1.1, 0); c.fill();
  }
  circle(c, 0, 0, 3.4, W || '#e8357e');
  if (!fl) circle(c, -0.9, -1, 1, 'rgba(255,255,255,0.6)');
  c.restore();
}

// ---- v0.35 APPALACHIAN HOLLOW: the Zombie Possum, the Zombie Moth and THE MOTH MONSTER (stats in ZTYPES in js/zombies.js;
// playing dead, flying at the light and carrying zombies over your walls: js/bridge.js). The possum and the moth lie down and
// fold up by themselves when they die (drawAnimal must not tip them over); drawAnimal nose-dives the Moth Monster.
//
// The Zombie Possum: about 38 wide and 24 tall, trotting on four short black legs. A scruffy grey opossum gone zombie:
// grizzled fur (k.fur) with a mangy bald patch and a stitched cut, a white face (k.two) with a long pointy snout and a pink
// nose, a dark ring round a glowing red eye, round black ears (a bite out of one), LOTS of little teeth, a stitched cheek and
// a long bare pink rat's tail (dark and furry at its root).
//   atk = a hiss and a snap: the head lunges, the mouth wide open, every tooth showing.
//   In the air (!z.onGround) = a leap (it jumps right back up after playing dead): stretched out, the tail straight back.
//   pose 4 = PLAYING DEAD: flopped over on its back, stiff legs in the air, its head flopped over on the ground with the
//     tongue lolling out and X eyes, stink lines rising. Now and then a leg twitches, or it PEEKS with one glowing eye
//     (always just before it jumps back up: z.playDead < 0.5 on the host).
//   Dead: on its back too, but limp: legs flopped, no twitching, no peeking, no stink lines.
const ZPO_COLS = {};
const zpoCols = (skin, face) => ZPO_COLS[skin + face] || (ZPO_COLS[skin + face] = { deep: shade(skin, -0.5), mid: shade(skin, -0.2), lite: shade(skin, 0.5), faceDk: shade(face, -0.2), crown: shade(skin, -0.1) });
const ZPO_P = { fur: '', deep: '', mid: '', lite: '', face: '', faceDk: '', crown: '', leg: '', legFar: '', foot: '', tail: '', tailDk: '', fl: false };   // this call's colours (white in a hit flash)
const ZPO_LEG = '#2a2428', ZPO_LEG_FAR = '#19151a', ZPO_FOOT = '#e6c8c2', ZPO_EAR = '#1c1719', ZPO_EAR_FAR = '#110e10', ZPO_NOSE = '#f29aa8', ZPO_NOSE_DK = '#a8505e',
  ZPO_TAIL = '#e4bcb4', ZPO_TAIL_DK = '#2e272b', ZPO_RING = 'rgba(130,80,80,0.55)', ZPO_BARE = '#c9a29c', ZPO_STITCH = '#2a1418', ZPO_MOUTH = '#2a0f12',
  ZPO_TOOTH = '#f4ecd8', ZPO_TONGUE = '#e0707e', ZPO_STINK = '#b4d06a', ZPO_EYERING = '#4a3c42', ZPO_WHISKER = 'rgba(40,28,30,0.55)';
const ZPO_HAIRS = [-11, -3.8, -8.4, -5.6, -5.6, -6.6, -2.6, -6.8, 0.4, -6, 3.4, -4.8, 6.4, -3.6, 9, -2.4, -9.6, -1.4, -1, -2.2, 4.4, -0.8];   // white guard hairs (x, y)
const ZPO_T = new Float64Array(14);   // the tail's points along its curve
// The bare tail along a cubic from its root (x0, y0) to its tip (x3, y3): dark and furry at the root, then bare and pink,
// thinner and thinner, with faint scaly rings.
function zpoTail(c, P, x0, y0, x1, y1, x2, y2, x3, y3) {
  const T = ZPO_T;
  for (let i = 0; i < 7; i++) {
    const u = i / 6, v = 1 - u, a = v * v * v, b = 3 * v * v * u, d = 3 * v * u * u, e = u * u * u;
    T[i * 2] = a * x0 + b * x1 + d * x2 + e * x3; T[i * 2 + 1] = a * y0 + b * y1 + d * y2 + e * y3;
  }
  c.strokeStyle = P.tail;
  c.lineWidth = 3; c.beginPath(); c.moveTo(T[2], T[3]); c.lineTo(T[4], T[5]); c.lineTo(T[6], T[7]); c.stroke();
  c.lineWidth = 2.1; c.beginPath(); c.moveTo(T[6], T[7]); c.lineTo(T[8], T[9]); c.lineTo(T[10], T[11]); c.stroke();
  c.lineWidth = 1.2; c.beginPath(); c.moveTo(T[10], T[11]); c.lineTo(T[12], T[13]); c.stroke();
  c.strokeStyle = P.tailDk; c.lineWidth = 3.8; c.beginPath(); c.moveTo(T[0], T[1]); c.lineTo(T[2] * 0.6 + T[4] * 0.4, T[3] * 0.6 + T[5] * 0.4); c.stroke();   // the furry dark root
  if (P.fl) return;
  c.strokeStyle = ZPO_RING; c.lineWidth = 0.5; c.beginPath();
  for (let i = 2; i < 6; i++) {
    const x = T[i * 2], y = T[i * 2 + 1], dx = T[i * 2 + 2] - T[i * 2 - 2], dy = T[i * 2 + 3] - T[i * 2 - 1], d = Math.hypot(dx, dy) || 1, w = 1.5 - i * 0.18;
    c.moveTo(x - dy / d * w, y + dx / d * w); c.lineTo(x + dy / d * w, y - dx / d * w);
  }
  c.stroke();
}
// The body (centred on the origin, head end to +x, back up): a dark shaggy edge, grizzled fur, a darker belly, white guard
// hairs, and a mangy bald patch with a stitched cut across it.
function zpoTorso(c, P) {
  c.fillStyle = P.deep; c.beginPath(); shagPath(c, -3.5, -0.6, 9.8, 7.4, 10, 0.05, 0.16); shagPath(c, 5.4, 1.2, 7.2, 5.8, 8, 0, 0.16); c.fill();
  c.fillStyle = P.fur; c.beginPath(); shagPath(c, -3.5, -0.6, 9, 6.7, 10, 0.05, 0.16); shagPath(c, 5.4, 1.2, 6.4, 5.1, 8, 0, 0.16); c.fill();
  c.fillStyle = P.mid; c.beginPath(); c.ellipse(0.5, 3.9, 9.4, 2.5, 0.03, 0, Math.PI * 2); c.fill();
  if (P.fl) return;
  c.strokeStyle = P.lite; c.lineWidth = 0.45; c.beginPath();
  for (let i = 0; i < ZPO_HAIRS.length; i += 2) { const x = ZPO_HAIRS[i], y = ZPO_HAIRS[i + 1]; c.moveTo(x, y); c.lineTo(x - 1.2, y - 1.6); }
  c.stroke();
  c.fillStyle = ZPO_BARE; c.beginPath(); c.moveTo(-9, -2.6); c.lineTo(-6.6, -4.4); c.lineTo(-3.6, -3.8); c.lineTo(-2.2, -1.4); c.lineTo(-3.8, 0.8); c.lineTo(-7, 0.6); c.lineTo(-9.2, -0.6); c.closePath(); c.fill();
  c.strokeStyle = ZPO_STITCH; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-8.4, -1); c.lineTo(-3.2, -2.8);
  for (let i = 0; i < 3; i++) { const x = -7.4 + i * 1.8, y = -1.4 - i * 0.6; c.moveTo(x - 0.4, y - 1.2); c.lineTo(x + 0.4, y + 1.2); }
  c.stroke();
}
// The head (centred on the origin, the snout to +x). open = the jaw drops (0..1); eye 0 = glowing, 1 = an X, 2 = one eye
// peeking (a glowing slit); tongue = lolling out.
function zpoHead(c, z, P, open, eye, tongue) {
  const fl = P.fl;
  c.fillStyle = fl ? '#ffffff' : ZPO_EAR_FAR; c.beginPath(); uboEll(c, -4.2, -4.2, 2, 2.5, -0.45); c.fill();   // the far ear
  c.fillStyle = fl ? '#ffffff' : ZPO_EAR; c.beginPath();   // the near ear (round and black, a bite out of its rim)
  c.moveTo(-3.4, -3); c.quadraticCurveTo(-4.8, -8.2, -1.2, -8.4); c.lineTo(-0.7, -7); c.lineTo(0.4, -7.5); c.quadraticCurveTo(1.6, -5.6, 0.6, -3.2); c.closePath(); c.fill();
  // the head: a round white skull and a long pointy snout
  c.fillStyle = P.face; c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(-5.2, -4.8, -0.6, -4.9); c.quadraticCurveTo(4.6, -4, 10.8, 0.4);
  c.quadraticCurveTo(11.4, 1.8, 9.8, 2.5); c.quadraticCurveTo(4, 4.6, -0.8, 4.4); c.quadraticCurveTo(-5, 4, -5, 0); c.fill();
  if (!fl) {
    c.fillStyle = P.crown; c.beginPath(); c.moveTo(-5, -0.4); c.quadraticCurveTo(-5.2, -4.8, -0.6, -4.9); c.quadraticCurveTo(2.6, -4.6, 4.4, -3.4);
    c.quadraticCurveTo(1, -3.4, -1.8, -1.4); c.quadraticCurveTo(-3.4, 0.2, -5, -0.4); c.fill();   // grey over its crown and the back of its head
    c.fillStyle = P.faceDk; c.beginPath(); c.moveTo(-3.6, 3.2); c.quadraticCurveTo(3, 4.9, 9.8, 2.5); c.quadraticCurveTo(4, 3.5, -3.6, 2.4); c.fill();   // the shaded jaw
    c.fillStyle = ZPO_EYERING; c.beginPath(); c.ellipse(2.5, -1.4, 2.3, 1.65, -0.15, 0, Math.PI * 2); c.fill();   // dark round its eye
    c.strokeStyle = ZPO_STITCH; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-3.4, -0.2); c.lineTo(-0.4, 2.4);   // a stitched cheek
    for (let i = 0; i < 3; i++) { const x = -2.8 + i * 1.1, y = 0.3 + i * 0.95; c.moveTo(x - 0.9, y + 0.6); c.lineTo(x + 0.9, y - 0.6); }
    c.stroke();
  }
  if (eye === 2) {   // peeking: one narrow glowing slit
    const ga = c.globalAlpha;
    c.fillStyle = z.eye; c.globalAlpha = ga * 0.4; c.beginPath(); c.ellipse(2.6, -1.4, 2.4, 1.3, -0.1, 0, Math.PI * 2); c.fill();
    c.globalAlpha = ga; c.beginPath(); c.ellipse(2.6, -1.4, 1.3, 0.45, -0.1, 0, Math.PI * 2); c.fill();
  } else zEye(c, 2.6, -1.5, eye ? 1.05 : 1.2, z.eye, eye === 1);
  c.fillStyle = fl ? '#ffffff' : ZPO_NOSE; c.beginPath(); c.ellipse(10.5, 1.1, 1.55, 1.2, 0.3, 0, Math.PI * 2); c.fill();   // the pink nose
  if (fl) return;
  c.fillStyle = ZPO_NOSE_DK; c.beginPath(); uboEll(c, 11.2, 1.5, 0.45, 0.35, 0); c.fill();
  // the mouth: a long toothy grin; open, the jaw drops and all its little teeth show
  if (open > 0.05) {
    const j = open * 4.4, j2 = open * 2.4;
    c.fillStyle = ZPO_MOUTH; c.beginPath(); c.moveTo(9.8, 2.2); c.lineTo(2, 2.5); c.quadraticCurveTo(3.4, 2.5 + j, 8.8, 2.4 + j2); c.closePath(); c.fill();
    c.fillStyle = P.faceDk; c.beginPath(); c.moveTo(2.2, 2.7 + j * 0.9); c.quadraticCurveTo(5, 3.2 + j, 8.9, 2.4 + j2); c.lineTo(8.6, 3.7 + j2); c.quadraticCurveTo(5, 4.6 + j, 2.6, 4 + j * 0.9); c.closePath(); c.fill();   // the lower jaw
    c.fillStyle = ZPO_TOOTH; c.beginPath();
    for (let x = 3.4; x < 9.4; x += 1.25) { const y = 2.42 - (x - 2) * 0.03; c.moveTo(x, y); c.lineTo(x + 0.45, y + 1.1); c.lineTo(x + 0.9, y); }
    if (open > 0.3) for (let x = 3.8; x < 8.4; x += 1.3) { const u = (x - 2) / 7, y = 2.5 + j * (1 - u * 0.55) - 0.1; c.moveTo(x, y); c.lineTo(x + 0.45, y - 1); c.lineTo(x + 0.9, y); }
    c.fill();
    if (tongue) { c.fillStyle = ZPO_TONGUE; c.beginPath(); c.ellipse(7.4, 3.6 + j2, 1.35, 2.5, 0.35, 0, Math.PI * 2); c.fill(); }
  } else {
    c.strokeStyle = ZPO_MOUTH; c.lineWidth = 0.6; c.beginPath(); c.moveTo(9.6, 2.3); c.quadraticCurveTo(5.4, 3.1, 2, 2.2); c.stroke();
    poly(c, [5.6, 2.75, 6.6, 2.7, 6.1, 3.9], ZPO_TOOTH); poly(c, [8, 2.5, 8.9, 2.42, 8.4, 3.4], ZPO_TOOTH);
  }
  c.strokeStyle = ZPO_WHISKER; c.lineWidth = 0.35; c.beginPath(); c.moveTo(8.8, 1.2); c.lineTo(13.6, -0.4); c.moveTo(9, 1.7); c.lineTo(14, 1.8); c.moveTo(8.6, 2); c.lineTo(12.8, 3.6); c.stroke();
}
// The four legs (UBO_L 0 far hind, 1 far front, 2 near hind, 3 near front): short and black, little pink-white hands.
function zpoLegs(c, P, i, j, near) {
  c.beginPath(); uboLimb(c, i); uboLimb(c, j);
  c.strokeStyle = near ? P.leg : P.legFar; c.lineWidth = near ? 2.9 : 2.5; c.stroke();
  const L = UBO_L, a = i * 6, b = j * 6;
  c.fillStyle = P.foot; c.beginPath(); uboEll(c, L[a + 4] + 0.8, L[a + 5] - 0.2, 1.9, 1.05, 0); uboEll(c, L[b + 4] + 0.8, L[b + 5] - 0.2, 1.9, 1.05, 0); c.fill();
}
function drawPossum(c, z, k, atk) {
  const C = zpoCols(z.skin, z.shirt), P = ZPO_P, fl = k.fl, W = fl ? '#ffffff' : '';
  P.fl = fl; P.fur = k.fur; P.face = k.two; P.deep = fl ? '#f0f0f0' : C.deep; P.mid = W || C.mid; P.lite = W || C.lite; P.faceDk = fl ? '#eeeeee' : C.faceDk; P.crown = W || C.crown;
  P.leg = fl ? '#eeeeee' : ZPO_LEG; P.legFar = fl ? '#e4e4e4' : ZPO_LEG_FAR; P.foot = W || ZPO_FOOT; P.tail = W || ZPO_TAIL; P.tailDk = fl ? '#eeeeee' : ZPO_TAIL_DK;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (z.dead || z.pose === 4) zpoBack(c, z, P, z.dead);
  else zpoRun(c, z, P, atk);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
// Trotting along on all fours (a bit of a waddle), snapping (atk), or leaping (in the air).
function zpoRun(c, z, P, atk) {
  const air = !z.onGround, t = z.walkT * 1.2, ph = z.phase || 0;
  const up = air ? clamp(-(Number.isFinite(z.vy) ? z.vy : 0) / 600, -1, 1) : 0;
  const bob = air ? 0 : -Math.abs(Math.sin(t)) * 1.1;
  const tilt = air ? -0.06 - 0.28 * up : -0.03 - atk * 0.1 + Math.sin(t * 2) * 0.025;
  const px = -3, py = -12 + bob, ct = Math.cos(tilt), st = Math.sin(tilt);
  const X = (x, y) => px + x * ct - y * st, Y = (x, y) => py + x * st + y * ct;   // the body's frame
  if (air) {   // stretched out: hind legs back, front legs reaching forward
    uboIK(0, X(-8, 3), Y(-8, 3), X(-16, 6), Y(-16, 6), 4.6, 4.4, -1); uboIK(1, X(6, 3.2), Y(6, 3.2), X(14, 6), Y(14, 6), 4.4, 4.2, 1);
    uboIK(2, X(-9.5, 3.6), Y(-9.5, 3.6), X(-18, 6.5), Y(-18, 6.5), 4.6, 4.4, -1); uboIK(3, X(7.6, 3.8), Y(7.6, 3.8), X(16, 7), Y(16, 7), 4.4, 4.2, 1);
  } else {   // trotting: diagonal pairs
    const s1 = Math.sin(t), c1 = Math.cos(t), a = 4.2, lift = 2.4;
    uboIK(0, X(-8, 3), Y(-8, 3), -11 - s1 * a, -0.6 - Math.max(0, -c1) * lift, 4.6, 4.4, -1);
    uboIK(1, X(6, 3.2), Y(6, 3.2), 3 + s1 * a, -0.6 - Math.max(0, c1) * lift, 4.4, 4.2, 1);
    uboIK(2, X(-9.5, 3.6), Y(-9.5, 3.6), -12.5 + s1 * a, -0.6 - Math.max(0, c1) * lift, 4.6, 4.4, -1);
    uboIK(3, X(7.6, 3.8), Y(7.6, 3.8), 4.6 - s1 * a, -0.6 - Math.max(0, -c1) * lift, 4.4, 4.2, 1);
  }
  const sw = Math.sin(t * 0.5 + ph) * 1.8;
  if (air) zpoTail(c, P, X(-12, 0), Y(-12, 0), X(-18, 1), Y(-18, 1), X(-24, -0.5), Y(-24, -0.5), X(-31, -2), Y(-31, -2));
  else zpoTail(c, P, X(-12, 0.5), Y(-12, 0.5), X(-19, 4.5), Y(-19, 4.5), X(-24, -4 + sw), Y(-24, -4 + sw), X(-31, -1.5 + sw), Y(-31, -1.5 + sw));
  zpoLegs(c, P, 0, 1, false);
  c.save(); c.translate(px, py); c.rotate(tilt); zpoTorso(c, P); c.restore();
  zpoLegs(c, P, 2, 3, true);
  c.save(); c.translate(X(14.5 + atk * 2.5, -1.8 - atk * 0.6), Y(14.5 + atk * 2.5, -1.8 - atk * 0.6));
  c.rotate(tilt * 0.6 - atk * 0.12 + (air ? -0.15 * up : Math.sin(G.t * 3 + ph) * 0.05));
  zpoHead(c, z, P, Math.max(atk, air ? 0.3 : 0), 0, false);
  c.restore();
}
// On its back (playing dead, or dead): the body drawn upside down, legs in the air (stiff, or limp when it's really dead),
// the head flopped over on its side with the snout on the ground, the tongue out.
function zpoBack(c, z, P, dead) {
  const ph = z.phase || 0, fl = P.fl;
  const tw = dead ? 0 : Math.sin(G.t * 2.3 + ph * 2) > 0.88 ? Math.sin(G.t * 47) : 0;   // now and then a leg twitches
  const peek = !dead && ((z.playDead > 0 && z.playDead < 0.5) || Math.sin(G.t * 1.15 + ph * 3) > 0.975);   // (and it peeks)
  zpoTail(c, P, -12, -3.2, -18, -0.2, -23.5, 0, -29.5, dead ? -0.8 : -2.6 - tw * 0.6);
  c.save(); c.translate(0, -19); c.scale(1, -1);   // flipped over y -9.5: its back on the ground
  if (dead) {
    uboIK(0, -11, -9, -16, -3.6, 4.6, 4.4, -1); uboIK(1, 3, -8.8, 0.4, -2.4, 4.4, 4.2, 1);
    uboIK(2, -12.5, -8.4, -9, -1.6, 4.6, 4.4, 1); uboIK(3, 4.6, -8.2, 9.8, -3.6, 4.4, 4.2, -1);
  } else {   // stiff as a board
    uboIK(0, -11, -9, -13, 4, 4.6, 4.4, -1); uboIK(1, 3, -8.8, 2, 4, 4.4, 4.2, 1);
    uboIK(2, -12.5, -8.4, -10.5 + tw * 1.4, 4, 4.6, 4.4, -1); uboIK(3, 4.6, -8.2, 6.4, 4, 4.4, 4.2, 1);
  }
  zpoLegs(c, P, 0, 1, false);
  c.save(); c.translate(-3, -12); zpoTorso(c, P); c.restore();
  zpoLegs(c, P, 2, 3, true);
  c.restore();
  c.save(); c.translate(12.2, -5.8); c.rotate(dead ? 0.62 : 0.52 + tw * 0.04); zpoHead(c, z, P, 0.55, peek ? 2 : 1, true); c.restore();
  if (dead || fl) return;
  // stink lines rising off it (it smells REALLY dead...)
  const ga = c.globalAlpha;
  c.strokeStyle = ZPO_STINK; c.lineWidth = 0.9;
  for (let i = 0; i < 2; i++) {
    const u = (G.t * 0.55 + i * 0.5 + ph) % 1, x = -7 + i * 8, y = -15 - u * 11, s = Math.sin(G.t * 3 + i * 2);
    c.globalAlpha = ga * Math.sin(u * Math.PI) * 0.7;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2.2 + s, y - 2, x, y - 4); c.quadraticCurveTo(x - 2.2 - s, y - 6, x, y - 8); c.stroke();
  }
  c.globalAlpha = ga;
}

// The Zombie Moth: about 30 wide and 24 tall, flying (its legs dangle at about y -5). A fuzzy brown moth gone zombie: a furry
// body (k.fur) with a stripy abdomen, a pale fuzzy collar, ragged wings with big eye-spots (k.two) and a hole torn in the near
// one, feathery antennae, and big glowing red eyes. Its wings beat FAST (from z.walkT: up, edge on, down), shedding dust.
//   atk = it bashes into the light: it rears back, wings flared up.
//   Dead: wings folded back over it like a little tent, legs curled, X eyes, falling nose first (lying flat once it lands).
const ZMH_COLS = {};
const zmhCols = skin => ZMH_COLS[skin] || (ZMH_COLS[skin] = {
  wing: shade(skin, 0.12), wingFar: shade(skin, -0.28), hind: shade(skin, -0.05), hindFar: shade(skin, -0.36), band: shade(skin, -0.32), edge: shade(skin, -0.55), lite: shade(skin, 0.45), deep: shade(skin, -0.45) });
const ZMH_FORE = [0, 0, 1.4, -5.6, -0.6, -11, -4.4, -15.4, -6.8, -17, -8.4, -14.6, -10.6, -14.8, -12, -11.8, -11.4, -9.6, -13.6, -7.8, -11.6, -5.4, -12.4, -3.4, -7.4, -2.2, -3.4, -0.6];   // (wing frame: the root at 0, 0)
const ZMH_HIND = [-2, 0.4, -5.2, -6.4, -9.2, -8.8, -12.8, -7.8, -14.6, -5, -12.8, -3.2, -13.4, -0.8, -9.6, 1.2, -5, 1.4];
const ZMH_RING = '#efe2b6', ZMH_INK = '#1c1412', ZMH_LEG = '#2a2220';
function zmhPoly(c, P) { c.moveTo(P[0], P[1]); for (let i = 2; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]); c.closePath(); }
// A pair of wings (hind under fore) from the root (x, y): turned rot (+ = swept back), flap f (1 = up, 0 = edge on, -1 = down).
// near = the near pair (eye-spots, a band, a hole); otherwise the far pair (plain and darker).
function zmhWings(c, x, y, rot, f, C, P, near, fl, dead) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(1, Math.abs(f) < 0.1 ? (f < 0 ? -0.1 : 0.1) : f);
  c.fillStyle = fl ? '#ffffff' : near ? C.hind : C.hindFar; c.beginPath(); zmhPoly(c, ZMH_HIND); c.fill();
  c.beginPath(); zmhPoly(c, ZMH_FORE);
  if (near && !dead) { c.moveTo(-9.4, -12.4); c.lineTo(-8.4, -10.8); c.lineTo(-10, -10.2); c.closePath(); }   // a hole torn in it
  c.fillStyle = fl ? '#ffffff' : near ? C.wing : C.wingFar; c.fill('evenodd');
  if (near && !fl) {
    c.strokeStyle = C.edge; c.lineWidth = 0.6; c.stroke();
    c.strokeStyle = C.band; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-0.6, -7.6); c.quadraticCurveTo(-4.4, -9.4, -4.6, -14.4); c.moveTo(-11.2, -4.2); c.quadraticCurveTo(-12.4, -8, -11.4, -12.6);
    c.moveTo(-6, 0); c.quadraticCurveTo(-10, -3, -13, -4.4); c.stroke();
    c.fillStyle = ZMH_RING; c.beginPath(); uboEll(c, -7.4, -8.4, 2.6, 2.6, 0); uboEll(c, -10.6, -4.2, 1.5, 1.5, 0); c.fill();   // the eye-spots
    c.fillStyle = P.two; c.beginPath(); uboEll(c, -7.4, -8.4, 1.85, 1.85, 0); uboEll(c, -10.6, -4.2, 0.95, 0.95, 0); c.fill();
    c.fillStyle = ZMH_INK; c.beginPath(); uboEll(c, -7.4, -8.4, 0.9, 0.9, 0); c.fill();
    c.fillStyle = ZMH_RING; c.fillRect(-7.2, -9.3, 0.6, 0.6);
  }
  c.restore();
}
function drawZombieMoth(c, z, k, atk) {
  const C = zmhCols(z.skin), fl = k.fl, dead = z.dead, ph = z.phase || 0, F = col => (fl ? '#ffffff' : col), ga = c.globalAlpha;
  const fp = z.walkT * 2.3 + ph, f = dead ? 0.7 : atk > 0 ? lerp(0.25 + 0.85 * Math.sin(fp), 1.1, atk) : 0.25 + 0.85 * Math.sin(fp);
  const wr = dead ? -0.85 : -0.08 + Math.cos(fp) * 0.12 - atk * 0.2;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (dead) { if (z.onGround) c.translate(0, 6.5); else { c.translate(0, -12); c.rotate(Math.min(1, z.deadT * 2.5) * 0.75); c.translate(0, 12); } }
  else { c.translate(0, -Math.sin(fp) * 0.9); c.translate(1, -12); c.rotate(-atk * 0.35 + Math.sin(G.t * 2 + ph) * 0.05); c.translate(-1, 12); }
  if (!dead && !fl) {   // dust shaken off its wings
    c.fillStyle = ZMH_RING; c.globalAlpha = ga * 0.35; c.beginPath();
    for (let i = 0; i < 3; i++) { const u = (G.t * 1.6 + i / 3 + ph) % 1, s = (1 - u) * 1.1; c.rect(-6 - u * 15, -14 + Math.sin(i * 2.3 + ph) * 4 + u * 6, s, s); }
    c.fill(); c.globalAlpha = ga;
  }
  zmhWings(c, -0.2, -14.6, wr + 0.06, f * 0.92, C, k, false, fl, dead);   // the far wings, behind it
  // legs dangling under it (curled up when it's dead)
  c.strokeStyle = F(ZMH_LEG); c.lineWidth = 0.75; c.beginPath();
  if (dead) { c.moveTo(0, -10.4); c.quadraticCurveTo(0.6, -7.6, 2.4, -8.4); c.moveTo(2, -10.2); c.quadraticCurveTo(3.4, -7.8, 4.6, -9); }
  else {
    const s = Math.sin(G.t * 5 + ph) * 0.6;
    c.moveTo(-0.6, -10.4); c.lineTo(-1.6, -7.2); c.lineTo(-2.6 + s, -4.6); c.moveTo(1, -10.2); c.lineTo(1.4, -6.8); c.lineTo(0.8 + s, -4.2); c.moveTo(2.6, -10.4); c.lineTo(4, -7.4); c.lineTo(4.4 + s, -5);
  }
  c.stroke();
  // the stripy furry abdomen, the fuzzy thorax and collar, the head
  c.fillStyle = k.fur; c.beginPath(); c.ellipse(-5.8, -11.4, 6.8, 3.3, 0.14, 0, Math.PI * 2); c.moveTo(-11.8, -11); c.lineTo(-14, -9.6); c.lineTo(-12.4, -8.8); c.fill();
  if (!fl) {
    c.strokeStyle = C.band; c.lineWidth = 0.9; c.beginPath();
    for (let i = 0; i < 3; i++) { const x = -3.6 - i * 2.6; c.moveTo(x + 0.4, -14.2 + i * 0.3); c.quadraticCurveTo(x - 0.8, -11.4, x + 0.2, -8.3 + i * 0.4); }
    c.stroke();
    c.fillStyle = 'rgba(70,40,40,0.55)'; c.beginPath(); uboEll(c, -8.2, -10.4, 1.4, 1.1, 0.2); c.fill();   // a rotten spot
  }
  c.fillStyle = F(C.lite); c.beginPath(); shagPath(c, 0.2, -12.8, 3.8, 3.7, 9, 0, 0.1); c.fill();   // the pale fuzzy thorax
  c.fillStyle = F(C.deep); c.beginPath(); uboEll(c, 4.6, -12.2, 3, 2.8, 0); c.fill();   // the head
  if (!fl) { c.fillStyle = k.fur; c.beginPath(); shagPath(c, 2.2, -12.8, 1.5, 3, 6, 0, 0.18); c.fill(); }   // a fuzzy collar behind its head
  zEye(c, 5.6, -13, 1.1, z.eye, dead);
  // feathery antennae (a stalk with little combs on both sides)
  const aw = dead ? 0.5 : Math.sin(G.t * 4 + ph) * 0.5;
  c.strokeStyle = F(C.deep); c.lineWidth = 0.65; c.beginPath();
  c.moveTo(5.6, -14.6); c.quadraticCurveTo(8.2, -19.4, 12 + aw, -21.2 + (dead ? 3 : 0)); c.moveTo(4.6, -14.8); c.quadraticCurveTo(5.8, -20, 8.4 + aw, -22.4 + (dead ? 3 : 0)); c.stroke();
  if (!fl) {
    c.lineWidth = 0.4; c.beginPath();
    for (let n = 0; n < 2; n++) {
      const x0 = n ? 4.6 : 5.6, y0 = n ? -14.8 : -14.6, x1 = n ? 5.8 : 8.2, y1 = n ? -20 : -19.4, x2 = (n ? 8.4 : 12) + aw, y2 = (n ? -22.4 : -21.2) + (dead ? 3 : 0);
      for (let i = 1; i < 6; i++) {
        const u = 0.2 + i * 0.14, v = 1 - u, px = v * v * x0 + 2 * u * v * x1 + u * u * x2, py = v * v * y0 + 2 * u * v * y1 + u * u * y2, l = 1.7 - i * 0.22;
        let dx = v * (x1 - x0) + u * (x2 - x1), dy = v * (y1 - y0) + u * (y2 - y1); const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        c.moveTo(px - dy * l + dx * 0.5, py + dx * l + dy * 0.5); c.lineTo(px, py); c.lineTo(px + dy * l + dx * 0.5, py - dx * l + dy * 0.5);
      }
    }
    c.stroke();
  }
  zmhWings(c, 0.8, -14.2, wr, f, C, k, true, fl, dead);   // the near wings, in front
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// THE MOTH MONSTER (the hollow's boss): about 200 wide and 130 tall, flying. A huge moth creature seen from the front, its head
// turned your way: two HUGE GLOWING RED EYES (a soft red glow round them: mmnGlow, a picture made once), big feathery
// antennae, a shaggy pale mane, a furry body (k.fur) with a stripy abdomen, big ragged dusty wings (k.two) with owl-eye spots
// and holes torn in them, and thin jointed legs with hooked claws hanging under it.
//   pose 0 = hovering: slow, big wing beats (from z.walkT), the body bobbing, the legs dangling and swaying.
//   pose 1 = SWOOPING / CARRYING: wings swept up and back, the front legs reaching down. Carrying (z.cargo, or pose 2, which a
//     Wi-Fi guest gets too), their claws grip the zombie's shoulders (js/bridge.js hangs it with its head at about (6, -16)
//     here, the shoulders at about y -12); swooping, the claws are open.
//   atk = a slash: the front claws rake forward, the eyes flare.
//   Dead: wings folded up, the eyes gone dark, the legs curled up (drawAnimal nose-dives it).
const MMN_COLS = {};
const mmnCols = (skin, wing) => MMN_COLS[skin + wing] || (MMN_COLS[skin + wing] = {
  deep: shade(skin, -0.45), lite: shade(skin, 0.3), leg: shade(skin, -0.38), wing,
  wingFar: shade(wing, -0.16), hind: shade(wing, -0.08), hindFar: shade(wing, -0.24), band: shade(wing, -0.38), edge: shade(wing, -0.6), dust: shade(wing, 0.42), vein: shade(wing, -0.28) });
const MMN_FORE = [0, 0, 16, -13, 36, -25, 58, -33, 80, -37, 92, -36, 97, -31, 93, -26, 96, -19, 91, -12, 92, -5, 86, 1, 85, 7, 78, 11, 66, 15, 52, 16, 38, 13, 24, 9, 10, 5];   // (wing frame: the root at 0, 0)
const MMN_HIND = [2, 5, 18, 9, 36, 15, 52, 23, 61, 33, 59, 42, 52, 49, 44, 51, 37, 47, 30, 51, 22, 44, 12, 33, 4, 20];
const MMN_BAND = [22, -19, 30, -24, 34, -13, 40, -2, 45, 12, 37, 12, 31, 0, 26, -10];   // a dark wavy band across the fore wing
const MMN_SCAL = [93, -30, 4, 91, -20, 3.6, 88, -10, 3.6, 85, -1, 3.2, 80, 7, 3];   // pale dusty scallops along its outer edge: x, y, size
const MMN_VEINS = [90, -33, 88, -14, 80, 6, 54, 14, 56, 40, 42, 48];   // where the veins go (from the root): 4 fore, 2 hind
const MMN_MANE = '#a89a82', MMN_MANE_DK = '#74665a', MMN_RING = '#e8d6a8', MMN_INK = '#1e1410', MMN_IRIS = '#c8642a', MMN_CLAW = '#e8dcc0', MMN_FANG = '#efe6cc';
const MMN_HIPS = [-13, -64, -4, -60, 10, -60, 19, -64];   // the legs' hips: outer left, inner left, inner right, outer right
const MMN_TIP = new Float64Array(8);   // where each leg's claws are (worked out each call)
let MMN_GLOW = null;   // the soft red glow round its eyes: a radial gradient drawn once into a little canvas
function mmnGlow() {
  if (MMN_GLOW) return MMN_GLOW;
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,90,50,0.95)'); gr.addColorStop(0.3, 'rgba(255,50,24,0.5)'); gr.addColorStop(0.65, 'rgba(255,30,14,0.16)'); gr.addColorStop(1, 'rgba(255,20,10,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return (MMN_GLOW = cv);
}
// An owl-eye spot: a pale ring, a dark ring, a tawny iris, a dark pupil and a glint (s = its size).
function mmnSpot(c, x, y, s, two) {
  c.fillStyle = MMN_RING; c.beginPath(); c.arc(x, y, s, 0, Math.PI * 2); c.fill();
  c.fillStyle = MMN_INK; c.beginPath(); c.arc(x, y, s * 0.8, 0, Math.PI * 2); c.fill();
  c.fillStyle = two ? MMN_IRIS : '#a8502a'; c.beginPath(); c.arc(x + s * 0.05, y, s * 0.58, 0, Math.PI * 2); c.fill();
  c.fillStyle = MMN_INK; c.beginPath(); c.arc(x + s * 0.1, y, s * 0.3, 0, Math.PI * 2); c.fill();
  c.fillStyle = 'rgba(255,248,230,0.85)'; c.beginPath(); c.arc(x - s * 0.22, y - s * 0.25, s * 0.16, 0, Math.PI * 2); c.fill();
}
// A wing pair from the shoulder (x, y): side 1 = its right (spread to +x), -1 = its left. lift = how far it's turned up
// (radians), narrow = how far it's swept back (1 = spread, less = narrower). The fore wing leads the beat a little.
function mmnWing(c, x, y, side, lift, narrow, C, fl, dead) {
  const near = side > 0;
  c.save(); c.translate(x, y); c.scale(side * narrow * (near ? 1.1 : 1.02), near ? 1.08 : 1.04); c.rotate(-lift);
  c.beginPath(); zmhPoly(c, MMN_HIND); if (!dead) { c.moveTo(32.4, 34); c.lineTo(30.6, 36.4); c.lineTo(28, 34.6); c.lineTo(29.6, 31.8); c.closePath(); }
  c.fillStyle = fl ? '#ffffff' : near ? C.hind : C.hindFar; c.fill('evenodd');
  if (!fl) {
    c.strokeStyle = C.edge; c.lineWidth = 1.5; c.stroke();
    c.strokeStyle = C.vein; c.lineWidth = 0.9; c.beginPath(); c.moveTo(4, 8); c.quadraticCurveTo(34, 18, MMN_VEINS[8], MMN_VEINS[9]); c.moveTo(4, 10); c.quadraticCurveTo(24, 30, MMN_VEINS[10], MMN_VEINS[11]); c.stroke();
    mmnSpot(c, 44, 34, 6.5, near);
  }
  c.rotate(-lift * 0.22);
  c.beginPath(); zmhPoly(c, MMN_FORE);
  if (!dead) { c.moveTo(75.6, -21); c.lineTo(73, -17.4); c.lineTo(69, -19.6); c.lineTo(70.4, -24); c.lineTo(73.6, -24.6); c.closePath(); c.moveTo(49.8, 3); c.lineTo(47.6, 5.6); c.lineTo(45, 3.4); c.lineTo(47.2, 0.6); c.closePath(); }   // holes torn in it
  c.fillStyle = fl ? '#ffffff' : near ? C.wing : C.wingFar; c.fill('evenodd');
  if (!fl) {
    c.strokeStyle = C.edge; c.lineWidth = 1.6; c.stroke();
    c.fillStyle = C.band; c.beginPath(); zmhPoly(c, MMN_BAND); c.fill();
    c.fillStyle = C.dust; c.beginPath(); for (let i = 0; i < MMN_SCAL.length; i += 3) uboEll(c, MMN_SCAL[i] - MMN_SCAL[i + 2] * 0.8, MMN_SCAL[i + 1], MMN_SCAL[i + 2] * 0.55, MMN_SCAL[i + 2], 0); c.fill();
    c.strokeStyle = C.vein; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 8; i += 2) { const ex = MMN_VEINS[i], ey = MMN_VEINS[i + 1]; c.moveTo(6, 3); c.quadraticCurveTo(ex * 0.45, ey * 0.2 + 2, ex - 6, ey + (ey < 0 ? 3 : -2)); }
    c.stroke();
    mmnSpot(c, 60, -13, 11, near);
  }
  c.restore();
}
// Three hooked claws at (x, y), pointing along d: spread = how far apart, curl = which way they hook (+ = clockwise), splay =
// the outer ones hooking outwards. Added to the current path.
function mmnClaws(c, x, y, d, spread, curl, splay) {
  for (let j = -1; j <= 1; j++) {
    const a = d + j * spread, ex = x + Math.cos(a) * 5, ey = y + Math.sin(a) * 5, b = a + curl + j * splay;
    c.moveTo(x, y); c.quadraticCurveTo(ex, ey, ex + Math.cos(b) * 3, ey + Math.sin(b) * 3);
  }
}
function drawMothMonster(c, z, k, atk) {
  const C = mmnCols(z.skin, z.shirt), fl = k.fl, dead = z.dead, ph = z.phase || 0, F = col => (fl ? '#ffffff' : col), ga = c.globalAlpha;
  const swoop = !dead && (z.pose === 1 || z.pose === 2), carry = swoop && (z.pose === 2 || !!z.cargo);
  const fp = z.walkT * 3 + ph, beat = Math.sin(fp);
  const lift = dead ? 1.4 : swoop ? 0.95 + Math.sin(G.t * 11 + ph) * 0.05 : 0.1 + beat * 0.42;
  const narrow = dead ? 0.5 : swoop ? 0.64 : 1 - Math.max(0, -beat) * 0.08;
  const bob = swoop || dead ? 0 : Math.cos(fp) * 3.5;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  c.translate(0, bob);
  mmnWing(c, -9, -85, -1, lift, narrow, C, fl, dead);   // the wings, behind it all (its left one a little smaller and darker)
  mmnWing(c, 13, -85, 1, lift, narrow, C, fl, dead);
  // the abdomen: furry, with dark stripes, hanging under the thorax down to a point
  c.fillStyle = k.fur; c.beginPath(); c.moveTo(-12.5, -64); c.quadraticCurveTo(-16, -45, -6.5, -34); c.lineTo(1, -27); c.lineTo(7.5, -34); c.quadraticCurveTo(16.5, -45, 13.5, -64); c.closePath(); c.fill();
  if (!fl) {
    c.strokeStyle = C.deep; c.lineWidth = 2.4; c.beginPath();
    for (let i = 0; i < 4; i++) { const y = -58 + i * 7.4, w = 13.6 - i * 2.5; c.moveTo(0.5 - w, y - 1.4); c.quadraticCurveTo(0.5, y + 3.6, 0.5 + w, y - 1.4); }
    c.stroke();
    c.strokeStyle = C.lite; c.lineWidth = 1; c.beginPath();   // fur tufts down its sides
    for (let i = 0; i < 3; i++) { const y = -56 + i * 8; c.moveTo(-13 + i * 2, y); c.lineTo(-16.5 + i * 2, y + 3); c.moveTo(14 - i * 2, y); c.lineTo(17.5 - i * 2, y + 3); }
    c.stroke();
  }
  // the legs: thin and jointed, hooked claws on the ends
  const T = MMN_TIP;
  for (let i = 0; i < 4; i++) {
    const hx = MMN_HIPS[i * 2], hy = MMN_HIPS[i * 2 + 1], right = i >= 2, inner = i === 1 || i === 2, s = right ? 1 : -1;
    const sw = dead ? 0 : Math.sin(G.t * 1.7 + i * 1.3 + ph) * 2.4;
    let ax, ay, tx, ty;   // the ankle, and the claws
    if (dead) { ax = hx + s * 10; ay = hy + 12; tx = ax - s * 5; ty = ay - 3; }   // curled up
    else if (swoop && inner) {
      if (carry) { ax = 6 + s * 13.5; ay = -22; tx = 6 + s * 10.5; ty = -12.5; }   // gripping the shoulders of the one it carries
      else { ax = 10 + s * 11; ay = -22; tx = ax + 4; ty = -12; }   // reaching down for one
    } else if (swoop) { ax = hx + s * 10; ay = -46; tx = ax - s * 3; ty = -39; }   // the outer legs tucked up
    else {
      ax = inner ? hx * 1.2 + s * 2 : hx * 1.45 + s * 1; ay = (inner ? -27 : -32) + sw; tx = ax + s * -1.5; ty = ay + 8;
      if (inner && atk > 0) { ax += atk * (right ? 18 : 9); ay -= atk * 10; tx += atk * (right ? 26 : 13); ty -= atk * 16; }   // a slash
    }
    uboIK(i, hx, hy, ax, ay, 19, 18, right ? -1 : 1);
    T[i * 2] = tx + (UBO_L[i * 6 + 4] - ax); T[i * 2 + 1] = ty + (UBO_L[i * 6 + 5] - ay);
  }
  const L = UBO_L, leg = F(C.leg);
  c.strokeStyle = leg; c.lineWidth = 3.8; c.beginPath(); for (let i = 0; i < 4; i++) uboLimb(c, i, 1); c.stroke();
  c.lineWidth = 2.7; c.beginPath(); for (let i = 0; i < 4; i++) uboLimb(c, i, 2); c.stroke();
  c.lineWidth = 1.9; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(L[i * 6 + 4], L[i * 6 + 5]); c.lineTo(T[i * 2], T[i * 2 + 1]); } c.stroke();
  c.fillStyle = leg; c.beginPath(); for (let i = 0; i < 4; i++) { uboEll(c, L[i * 6 + 2], L[i * 6 + 3], 2.4, 2.4, 0); uboEll(c, L[i * 6 + 4], L[i * 6 + 5], 1.7, 1.7, 0); } c.fill();
  c.strokeStyle = F(MMN_CLAW); c.lineWidth = 1.5; c.beginPath();
  for (let i = 0; i < 4; i++) {
    const right = i >= 2, inner = i === 1 || i === 2, x = T[i * 2], y = T[i * 2 + 1], d = Math.atan2(y - L[i * 6 + 5], x - L[i * 6 + 4]);
    if (dead) mmnClaws(c, x, y, d, 0.5, right ? -1.6 : 1.6, 0);
    else if (swoop && inner && !carry) mmnClaws(c, x, y, d, 0.85, 0, 0.9);   // open, spread wide
    else if (swoop && inner) mmnClaws(c, x, y, d, 0.45, right ? 1.7 : -1.7, 0);   // hooked in round the shoulders
    else mmnClaws(c, x, y, d, 0.45, right ? 1.1 : -1.1, 0.2);
  }
  c.stroke();
  // the thorax: big and shaggy, paler fuzz on its chest
  c.fillStyle = k.fur; c.beginPath(); shagPath(c, 2, -76, 21, 16, 14, 0, 0.12); c.fill();
  if (!fl) { c.fillStyle = C.lite; c.beginPath(); shagPath(c, 3, -71, 11, 7.5, 9, 0, 0.2); c.fill(); }
  // the mane: a shaggy pale ruff round its neck, long tufts hanging over its chest
  c.fillStyle = F(MMN_MANE); c.beginPath(); shagPath(c, 4, -89, 25, 9.5, 18, 0.03, 0.26);
  c.moveTo(-18, -91); c.lineTo(-15, -80); c.lineTo(-10.5, -86); c.lineTo(-6.5, -75.5); c.lineTo(-1.5, -84); c.lineTo(4, -73); c.lineTo(9, -83.5); c.lineTo(14, -76); c.lineTo(18.5, -85); c.lineTo(23.5, -79.5); c.lineTo(27, -91); c.closePath(); c.fill();
  if (!fl) {
    c.strokeStyle = MMN_MANE_DK; c.lineWidth = 1; c.beginPath();
    for (let i = 0; i < 9; i++) { const x = -15 + i * 4.6, y = -92 + Math.abs(i - 4) * 0.6; c.moveTo(x, y); c.lineTo(x + 0.8, y + 6 + (i % 2) * 4); }
    c.stroke();
  }
  // the antennae: big feathery fronds (a stalk with combs on both sides); they droop when it's dead
  const hx = 8 + atk * 1.5, hy = -101, aw = dead ? 0 : Math.sin(G.t * 1.4 + ph) * 2, dr = dead ? 16 : 0;
  c.strokeStyle = F(C.deep); c.lineWidth = 1.8; c.beginPath();
  c.moveTo(hx + 4, hy - 9); c.quadraticCurveTo(hx + 10, hy - 25 + dr * 0.5, hx + 31 + aw, hy - 27 + dr);
  c.moveTo(hx - 5, hy - 8); c.quadraticCurveTo(hx - 9, hy - 26 + dr * 0.5, hx - 27 - aw, hy - 27 + dr); c.stroke();
  if (!fl) {
    c.lineWidth = 0.9; c.beginPath();
    for (let n = 0; n < 2; n++) {
      const x0 = n ? hx - 5 : hx + 4, y0 = n ? hy - 8 : hy - 9, x1 = n ? hx - 9 : hx + 10, y1 = hy - (n ? 26 : 25) + dr * 0.5, x2 = n ? hx - 27 - aw : hx + 31 + aw, y2 = hy - 27 + dr;
      for (let i = 1; i < 10; i++) {
        const u = 0.12 + i * 0.09, v = 1 - u, px = v * v * x0 + 2 * u * v * x1 + u * u * x2, py = v * v * y0 + 2 * u * v * y1 + u * u * y2, l = 5.4 - i * 0.45;
        let dx = v * (x1 - x0) + u * (x2 - x1), dy = v * (y1 - y0) + u * (y2 - y1); const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
        c.moveTo(px - dy * l + dx * 1.8, py + dx * l + dy * 1.8); c.lineTo(px, py); c.lineTo(px + dy * l + dx * 1.8, py - dx * l + dy * 1.8);
      }
    }
    c.stroke();
  }
  // the head: dark and furry, two little hooked fangs under it
  c.fillStyle = F(C.deep); c.beginPath(); shagPath(c, hx, hy, 14.6, 12.6, 12, 0, 0.1); c.fill();
  c.fillStyle = k.fur; c.beginPath(); shagPath(c, hx + 0.5, hy - 0.8, 13.2, 11.2, 12, 0.13, 0.1); c.fill();
  const op = dead ? 0.3 : swoop ? 0.5 : atk;
  c.fillStyle = F(MMN_FANG); c.beginPath();
  c.moveTo(hx - 3, hy + 9); c.quadraticCurveTo(hx - 4.5 - op * 2, hy + 15, hx - 1 - op * 3, hy + 17 + op * 2); c.quadraticCurveTo(hx - 1.6, hy + 13, hx + 0.5, hy + 9.6); c.closePath();
  c.moveTo(hx + 10.5, hy + 9); c.quadraticCurveTo(hx + 12 + op * 2, hy + 15, hx + 8.5 + op * 3, hy + 17 + op * 2); c.quadraticCurveTo(hx + 9.1, hy + 13, hx + 7, hy + 9.6); c.closePath(); c.fill();
  // the eyes: HUGE, glowing red (a soft red glow round them first), a bright core and a glint; dark and dull when it's dead
  const e1x = hx + 7.5, e1y = hy - 0.5, e2x = hx - 6.5, e2y = hy - 1.5;
  if (!dead && !fl) {
    const gl = mmnGlow();
    c.globalAlpha = ga * clamp(0.62 + 0.22 * Math.sin(G.t * 3.2 + ph) + atk * 0.3 + (swoop ? 0.15 : 0), 0, 1); c.globalCompositeOperation = 'lighter';
    c.drawImage(gl, e1x - 26, e1y - 26, 52, 52); c.drawImage(gl, e2x - 21, e2y - 21, 42, 42);
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = ga;
  }
  c.fillStyle = F(dead ? '#1e0c0a' : '#5a0a08'); c.beginPath(); uboEll(c, e1x, e1y, 8.4, 9.8, 0.2); uboEll(c, e2x, e2y, 6.8, 8.8, -0.2); c.fill();
  if (!fl) {
    c.fillStyle = dead ? '#4a1612' : z.eye; c.beginPath(); uboEll(c, e1x + 0.3, e1y, 7.2, 8.6, 0.2); uboEll(c, e2x + 0.2, e2y, 5.7, 7.6, -0.2); c.fill();
    if (!dead) {
      c.fillStyle = '#ff9a70'; c.beginPath(); uboEll(c, e1x + 1.6, e1y - 1.6, 3.8, 4.8, 0.2); uboEll(c, e2x + 1.2, e2y - 1.6, 2.9, 4, -0.2); c.fill();
      c.fillStyle = '#fff0e0'; c.beginPath(); uboEll(c, e1x + 2.6, e1y - 4.2, 1.5, 1.1, 0.4); uboEll(c, e2x + 1.8, e2y - 3.8, 1.1, 0.8, 0.4); c.fill();
    }
  }
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// ==== Texas Ranch (v0.38): the Zombie Longhorn, the armadillo, the prairie dog, the vulture and THE RODEO KING ===========
// The Zombie Longhorn (body 'longhorn', BASE_H 60, about 84 wide): a lean, rangy Texas longhorn steer gone zombie: a patchy
// hide (k.fur with cream patches: k.two) with green rot, bony hips, its ribs showing and a gash in its side, long thin legs,
// a long face with a cream blaze and a pale muzzle, droopy ears, glowing eyes (z.eye), a swishing tail, and HUGE wide horns:
// the near one sweeps forward, the far one back over its neck, the tips curling up about 45 out each side of its head.
//   pose 0 = trotting (diagonal pairs, from z.walkT). atk = a horn toss (the head swings up).
//   pose 1 = the WIND-UP (sheepCharge): standing, head down, pawing the ground with a front hoof, snorting steam.
//   pose 2 = CHARGING: head down, the horns pointing forward, legs stretched out in a gallop, dust kicked up behind.
//   Dead: keeled over: down on the ground, legs stiff in the air, its chin in the dirt, tongue out, X eyes. (It falls over by
//   itself: leave 'longhorn' out of drawAnimal's tipping over.)
// THE RODEO KING's bull (drawRodeoKing) is the same picture TRK_BS times the size, darker and meaner (boss = true).
const TLH = { rotC: '#7fa865', horn: '#ece2c6', hornDk: '#bcae8a', hornEdge: '#8a7a5a', tip: '#3a2c20', ring: 'rgba(120,96,62,0.55)',
  hoof: '#1e1814', hoofFar: '#120e0c', bone: '#ece2c8', gash: '#3a1418', meat: '#7a2a2e', rot: 'rgba(120,170,70,0.9)', nose: '#2a1a18', tongue: '#c8606e',
  ear: '#b87a72', brass: '#e0b040', steam: '#ececf2', dust: '#c8a46e', rib: 'rgba(40,20,20,0.45)' };
const TLH_COLS = {};
const tlhCols = skin => TLH_COLS[skin] || (TLH_COLS[skin] = { deep: shade(skin, -0.45), mid: shade(skin, -0.12), muz: shade(skin, 0.5) });
// The outline of a horn tapering along the points P (x, y, x, y...) from w0 wide to w1, as a flat list (made once, at load).
function tlhHornPoly(P, w0, w1, sx = 1, sy = 1) {
  const n = P.length / 2, L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), x = P[i * 2] * sx, y = P[i * 2 + 1] * sy;
    const an = Math.atan2((P[b * 2 + 1] - P[a * 2 + 1]) * sy, (P[b * 2] - P[a * 2]) * sx) + Math.PI / 2, hw = lerp(w0, w1, i / (n - 1)) / 2;
    L.push(x + Math.cos(an) * hw, y + Math.sin(an) * hw); R.push(x - Math.cos(an) * hw, y - Math.sin(an) * hw);
  }
  const ex = P[n * 2 - 2] * sx, ey = P[n * 2 - 1] * sy, ea = Math.atan2(ey - P[n * 2 - 3] * sy, ex - P[n * 2 - 4] * sx);
  L.push(ex + Math.cos(ea) * (w1 / 2 + 1), ey + Math.sin(ea) * (w1 / 2 + 1));
  for (let i = R.length - 2; i >= 0; i -= 2) L.push(R[i], R[i + 1]);
  return L;
}
const TLH_HC = [0, 0, 9, -1.6, 18, -2.2, 27, -3.2, 35, -6.4, 41, -11.8, 44.5, -19];   // a horn's middle line, out from its root on the poll
const TLH_HN = tlhHornPoly(TLH_HC, 7, 1.3), TLH_HF = tlhHornPoly(TLH_HC, 6.4, 1.2, -0.88, 0.95);   // the near horn, and the far one (back, a bit shorter)
const TLH_TN = tlhHornPoly(TLH_HC.slice(8), 3.7, 1.3), TLH_TF = tlhHornPoly(TLH_HC.slice(8), 3.4, 1.2, -0.88, 0.95);   // their dark tips
const TLH_HIP = [20, -33, 15, -34, -26, -33, -21, -34];   // the legs' hips: near front, far front, near back, far back
const TLH_TROT = [0, Math.PI, Math.PI, 0], TLH_GALLOP = [0, 0.5, Math.PI, Math.PI + 0.5];
const TLH_LG = new Float64Array(24);   // this call's legs: [hip x, y, knee x, y, foot x, y] for each
const TLH_P = { bob: 0, tilt: 0, shake: 0 };
function tlhLeg(i, hx, hy, a1, a2, l1, l2) {   // a leg from its hip: thigh turned a1, shin a2 (0 = straight down, + = swung back)
  const o = i * 6, kx = hx - Math.sin(a1) * l1, ky = hy + Math.cos(a1) * l1;
  TLH_LG[o] = hx; TLH_LG[o + 1] = hy; TLH_LG[o + 2] = kx; TLH_LG[o + 3] = ky; TLH_LG[o + 4] = kx - Math.sin(a2) * l2; TLH_LG[o + 5] = ky + Math.cos(a2) * l2;
}
function tlhHoof(c, o, s) {   // a cloven hoof on the end of leg o's shin, turned along it (added to the path)
  const L = TLH_LG, fx = L[o + 4], fy = L[o + 5];
  let dx = fx - L[o + 2], dy = fy - L[o + 3]; const n = Math.hypot(dx, dy) || 1; dx = dx / n * s; dy = dy / n * s;
  const ax = dy, ay = -dx;   // (towards its toe when the leg points down)
  c.moveTo(fx - ax * 2.2 - dx * 2.4, fy - ay * 2.2 - dy * 2.4); c.lineTo(fx + ax * 2.4 - dx * 2.4, fy + ay * 2.4 - dy * 2.4);
  c.lineTo(fx + ax * 3.3 + dx * 1.4, fy + ay * 3.3 + dy * 1.4); c.lineTo(fx - ax * 2.5 + dx * 1.4, fy - ay * 2.5 + dy * 1.4); c.closePath();
}
function tlhLimb(c, o, w1, w2) {   // leg o as one tapering shape, a knobbly knee (added to the path)
  const L = TLH_LG, hx = L[o], hy = L[o + 1], kx = L[o + 2], ky = L[o + 3], fx = L[o + 4], fy = L[o + 5];
  let ax = ky - hy, ay = hx - kx, n = Math.hypot(ax, ay) || 1; ax /= n; ay /= n;   // across the thigh
  let bx = fy - ky, by = kx - fx; n = Math.hypot(bx, by) || 1; bx /= n; by /= n;    // across the shin
  let mx = ax + bx, my = ay + by; n = Math.hypot(mx, my) || 1; const kw = w2 * 0.66; mx = mx / n * kw; my = my / n * kw;   // across the knee
  const t = w1 / 2, u = w2 / 2;
  c.moveTo(hx + ax * t, hy + ay * t); c.lineTo(kx + mx, ky + my); c.lineTo(fx + bx * u, fy + by * u);
  c.lineTo(fx - bx * u, fy - by * u); c.lineTo(kx - mx, ky - my); c.lineTo(hx - ax * t, hy - ay * t); c.closePath();
}
function tlhLegPair(c, i, j, col, hoof, w1, w2) {   // two legs (one fill), then their hooves
  c.fillStyle = col; c.beginPath(); tlhLimb(c, i * 6, w1, w2); tlhLimb(c, j * 6, w1, w2); c.fill();
  c.fillStyle = hoof; c.beginPath(); tlhHoof(c, i * 6, w2 / 4); tlhHoof(c, j * 6, w2 / 4); c.fill();
}
// How its body bobs and tips (TLH_P), for tlhDraw and the Rodeo King's rider (trkRig).
function tlhPose(z, run, paw, atk) {
  const P = TLH_P, w = z.walkT * (run ? 1.9 : 1.1);
  if (z.dead) { P.bob = 0; P.tilt = 0.03; P.shake = 0; }
  else if (run) { P.bob = -Math.abs(Math.sin(w)) * 2.6; P.tilt = 0.06 + Math.sin(w) * 0.03; P.shake = 0; }
  else if (paw) { P.bob = 0; P.tilt = 0.05; P.shake = Math.sin(G.t * 38) * 0.6; }
  else { P.bob = -Math.abs(Math.sin(w)) * 0.9; P.tilt = Math.sin(w * 2) * 0.012; P.shake = 0; }
  if (!z.dead) P.tilt -= atk * 0.08;
  return P;
}
function tlhBodyPath(c, dy, px, py, boss) {   // one outline: rump, a bony hip, a dipped back, the withers (the bull's big hump), the neck up to its head, the chest and a lean belly
  const h = boss ? 7 : 0, b = boss ? 1.6 : 0;
  c.beginPath(); c.moveTo(-38, -41 + dy);
  c.quadraticCurveTo(-38.6, -51.4 + dy, -27.4, -52.2 + dy); c.quadraticCurveTo(-24.2, -55.4 + dy, -19.8, -52.2 + dy);
  c.quadraticCurveTo(-8, -50 - h * 0.3 + dy, 2, -52.4 - h * 0.6 + dy); c.quadraticCurveTo(10, -56.6 - h * 1.5 + dy, 18, -53.2 - h * 0.5 + dy);
  c.lineTo(px - 2, py - 4); c.lineTo(px + 5, py + 6); c.lineTo(27.4, -34 + dy);
  c.quadraticCurveTo(28.4, -27.6 + b + dy, 16, -27.6 + b + dy); c.quadraticCurveTo(-4, -26.6 + b + dy, -20, -28.8 + dy); c.quadraticCurveTo(-36.4, -29 + dy, -38, -41 + dy);
  c.closePath();
}
function tlhHorn(c, near, fl) {   // in the horn frame (the root on the poll, + x = forward)
  c.fillStyle = fl ? '#ffffff' : near ? TLH.horn : TLH.hornDk; c.beginPath(); zmhPoly(c, near ? TLH_HN : TLH_HF); c.fill();
  if (fl) return;
  if (near) { c.strokeStyle = TLH.hornEdge; c.lineWidth = 0.8; c.stroke(); }
  c.fillStyle = TLH.tip; c.beginPath(); zmhPoly(c, near ? TLH_TN : TLH_TF); c.fill();
  if (near) { c.strokeStyle = TLH.ring; c.lineWidth = 0.9; c.beginPath(); c.moveTo(4, -4.2); c.lineTo(4.6, 2.6); c.moveTo(7.6, -4.4); c.lineTo(8.2, 2); c.stroke(); }   // growth rings
}
function tlhHead(c, z, k, C, boss, dead, atk, hard, fl) {   // the head's frame: the poll at (0, 0), + x down its long face
  const W = fl ? '#ffffff' : '';
  c.fillStyle = k.dark; c.beginPath(); hmnEll(c, -4.2, 3.6, 6.4, 2.5, -0.53); c.fill();   // a droopy ear
  if (!fl) { c.fillStyle = TLH.ear; c.beginPath(); hmnEll(c, -4.6, 3.9, 4.2, 1.1, -0.53); c.fill(); }
  fillRR(c, -5, -5, 22, 10.6, 5.2, k.fur);               // the long face
  fillRR(c, 13, -4.6, 12.8, 9.8, 4.6, W || C.muz);       // the pale muzzle
  if (!fl) {
    c.fillStyle = k.two; c.beginPath(); c.moveTo(-3, -4.7); c.lineTo(10, -4.9); c.quadraticCurveTo(14.4, -3.6, 13.8, -1.4); c.lineTo(2.6, -2.4); c.closePath(); c.fill();   // a cream blaze
    c.fillStyle = TLH.rotC; c.beginPath(); hmnEll(c, 4.6, 2.6, 2.6, 1.8, 0.2); c.fill();   // a rotten cheek
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(13.6, 3.4, 12, 1.6);
  }
  c.fillStyle = W || TLH.nose; c.beginPath(); hmnEll(c, 23.4, -1.4, 1.6, 1.1, 0.3); c.fill();   // a nostril
  c.fillStyle = W || '#2a0f12'; c.fillRect(16, 3.8, 9, 1.2 + atk * 2.2);   // the mouth (bellowing on a toss)
  if (dead) fillRR(c, 19.4, 4.4, 3, 5.8, 1.5, W || TLH.tongue);   // tongue out
  if (boss) {
    poly(c, [0.6, -6.6, 12.4, -4, 12, -1.7, 1.4, -3.8], W || C.deep);   // a mean brow
    c.strokeStyle = W || TLH.brass; c.lineWidth = 1.6; c.beginPath(); c.arc(25.4, 2.6, 2.9, 0, Math.PI * 2); c.stroke();   // a brass nose ring
  }
  zEye(c, 6.6, -1.3, boss ? 2.1 : 1.6, z.eye, dead);
  if (dead || fl || (!hard && !boss)) return;
  const ga = c.globalAlpha; c.fillStyle = TLH.steam;   // steam snorting out of its nostrils
  for (let i = 0; i < 3; i++) {
    const u = (G.t * (hard ? 2.6 : 0.9) + i / 3 + (z.phase || 0)) % 1;
    c.globalAlpha = ga * (1 - u) * (hard ? 0.55 : 0.3); c.beginPath(); c.arc(24.5 + u * 9, -1 + u * 6 - u * u * 9, 1.3 + u * (hard ? 4.4 : 3), 0, Math.PI * 2); c.fill();
  }
  c.globalAlpha = ga;
}
// The whole steer (or the Rodeo King's bull: boss), in its own units (feet at y 0, BASE_H 60). charge = head down, galloping.
function tlhDraw(c, z, k, atk, boss, charge) {
  const dead = z.dead, fl = k.fl, W = fl ? '#ffffff' : '', C = tlhCols(z.skin), ph = z.phase || 0;
  const paw = charge && z.pose === 1, run = charge && !paw;
  const w = dead ? 0 : z.walkT * (run ? 1.9 : 1.1), P = tlhPose(z, run, paw, atk), dy = dead ? 21 : 0;
  const fur = k.fur, dark = k.dark, deep = W || C.deep, w1 = boss ? 8.4 : 6, w2 = boss ? 5.6 : 4, l1 = 15.2, l2 = 34 - l1 - 1.4 * w2 / 4;
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.save(); c.translate(-30 + P.shake, P.bob); c.rotate(P.tilt); c.translate(30, 0);
  let px, py, ha, hornA;   // the head (its poll, between the horns), its turn, and the horns' turn
  if (dead) { px = 41; py = -15; ha = 0.32; hornA = 0.15; }
  else if (charge) { px = 37; py = -40 + (run ? Math.sin(w * 2) * 1.2 : Math.sin(G.t * 9 + ph) * 0.8); ha = 1.05 - atk * 0.6; hornA = 0.3 - atk * 0.4; }
  else { const nod = Math.sin(w * 2) * 1.2; px = 31; py = -50 + nod; ha = 0.58 + nod * 0.03 - atk * 0.95; hornA = -0.06 + nod * 0.01 - atk * 0.55; }
  const ca = Math.cos(ha), sa = Math.sin(ha), hbx = px + ca + sa * 4.8, hby = py + sa - ca * 4.8, hs = boss ? 1.15 : 1;   // the horns' root
  c.save(); c.translate(hbx, hby); c.rotate(hornA); c.scale(hs, hs); tlhHorn(c, false, fl); c.restore();   // the far horn, behind it all
  // the legs: trotting in diagonal pairs, galloping, pawing the ground, or stiff in the air
  for (let i = 0; i < 4; i++) {
    const front = i < 2, near = !(i & 1);
    let a1, kn;
    if (dead) { a1 = (front ? -1 : 1) * (near ? 2.45 : 2.15); kn = 0; }
    else if (paw && i === 0) { const s = G.t * 11 + ph; a1 = -0.1 + Math.sin(s) * 0.45; kn = Math.max(0, Math.sin(s + 1.3)) * 1.1; }
    else if (paw) { a1 = front ? -0.2 : 0.18; kn = 0.05; }
    else { const s = w + (run ? TLH_GALLOP : TLH_TROT)[i]; a1 = Math.sin(s) * (run ? 0.8 : 0.36); kn = Math.max(0, -Math.cos(s)) * (run ? 1.2 : 0.65); }
    tlhLeg(i, TLH_HIP[i * 2], TLH_HIP[i * 2 + 1] + dy, a1, a1 + kn, l1, l2);
  }
  tlhLegPair(c, 1, 3, dark, W || TLH.hoofFar, w1, w2);
  // the tail, a tuft on its end (swishing, streaming out behind in a gallop, limp when it's dead)
  const sw = dead ? 0 : Math.sin(G.t * (run ? 8 : 3) + ph) * (run ? 3 : 4), tx = dead ? -50 : run ? -56 : -40 + sw * 0.6, ty = dead ? -4 : run ? -45 + sw : -25;
  c.strokeStyle = dark; c.lineWidth = boss ? 3 : 2.2; c.beginPath(); c.moveTo(-36, -46 + dy);
  if (dead) c.quadraticCurveTo(-46, -22, tx, ty); else if (run) c.quadraticCurveTo(-48, -53, tx, ty); else c.quadraticCurveTo(-42, -44, tx, ty);
  c.stroke(); c.fillStyle = deep; c.beginPath(); hmnEll(c, tx, ty + (run ? 0 : 2), run ? 4 : 2.4, run ? 2.2 : 4.2, run ? 0.3 : 0.1); c.fill();
  // the body: a lean, patchy hide, ribs showing, a gash, rot, a bony hip
  tlhBodyPath(c, dy, px, py, boss); c.fillStyle = fur; c.fill();
  if (!fl) {   // (no clipping: the patches sit inside its outline)
    c.fillStyle = k.two; c.beginPath();   // cream patches
    if (boss) { hmnEll(c, -8, -32 + dy, 8.6, 3.2, 0); hmnEll(c, 17, -37 + dy, 4.6, 3.4, 0.4); }
    else { hmnEll(c, 15, -44 + dy, 8.5, 6.5, 0.4); hmnEll(c, -27, -37 + dy, 6.2, 8, -0.2); hmnEll(c, -8, -32.2 + dy, 9, 3.4, 0); }
    c.fill();
    const h = boss ? 7 : 0, b = boss ? 1.6 : 0;   // (tlhBodyPath's)
    c.strokeStyle = 'rgba(0,0,0,0.26)'; c.lineWidth = 4; c.beginPath();   // darker underneath (just inside its outline)
    c.moveTo(26.2, -33.6 + dy); c.quadraticCurveTo(26.6, -29.6 + b + dy, 16, -29.6 + b + dy); c.quadraticCurveTo(-4, -28.6 + b + dy, -20, -30.8 + dy); c.quadraticCurveTo(-34.4, -31 + dy, -36, -39 + dy); c.stroke();
    c.strokeStyle = 'rgba(255,236,210,0.2)'; c.lineWidth = 2.2; c.beginPath();   // a light rim along its back (it shows at night)
    c.moveTo(-36.6, -43 + dy); c.quadraticCurveTo(-37, -49.8 + dy, -27.6, -50.8 + dy);
    c.moveTo(-17.6, -50.6 + dy); c.quadraticCurveTo(-8, -48.8 - h * 0.3 + dy, 2, -51 - h * 0.6 + dy); c.quadraticCurveTo(10, -55.2 - h * 1.5 + dy, 16.6, -52.2 - h * 0.5 + dy); c.stroke();
    c.fillStyle = TLH.rotC; c.beginPath(); hmnEll(c, 5, -46.5 + dy, 4.4, 3, -0.3); hmnEll(c, -2, -36 + dy, 5.6, 3.9, 0.15); c.fill();   // rot, and round a gash
    c.fillStyle = TLH.gash; c.beginPath(); hmnEll(c, -2, -36 + dy, 4.4, 2.8, 0.15); c.fill();
    c.fillStyle = TLH.meat; c.beginPath(); hmnEll(c, -2.8, -36.8 + dy, 3, 1.4, 0.15); c.fill();
    c.strokeStyle = TLH.bone; c.lineWidth = 1; c.beginPath(); c.moveTo(-4.2, -38.2 + dy); c.quadraticCurveTo(-3, -36 + dy, -3.8, -33.6 + dy); c.moveTo(-0.8, -38.4 + dy); c.quadraticCurveTo(0.4, -36 + dy, -0.4, -33.8 + dy); c.stroke();   // its ribs in the gash
    c.strokeStyle = TLH.rib; c.lineWidth = 1.1; c.beginPath();   // ribs showing through its hide, stitches on the rot
    for (let i = 0; i < 4; i++) { const x = -15 + i * 4.4; c.moveTo(x, -47 + dy); c.quadraticCurveTo(x + 2.8, -40 + dy, x + 0.8, -32.5 + dy); }
    c.moveTo(1.2, -45.2 + dy); c.lineTo(8.8, -47.8 + dy); for (let i = 0; i < 3; i++) { const x = 2.6 + i * 2.6; c.moveTo(x - 0.6, -48.6 + dy + i * -0.9); c.lineTo(x + 0.8, -44.6 + dy + i * -0.9); }
    if (boss) { c.moveTo(18, -48 + dy); c.lineTo(25, -40 + dy); c.moveTo(21, -50 + dy); c.lineTo(27, -43 + dy); c.moveTo(-30, -44 + dy); c.lineTo(-24, -40 + dy); }   // (and old scars)
    c.stroke();
    circle(c, -23, -51.6 + dy, 2.1, TLH.bone);   // a hip bone poking through
  }
  if (boss) trkSaddle(c, fl, dy);
  tlhLegPair(c, 0, 2, fur, W || TLH.hoof, w1, w2);
  c.save(); c.translate(px, py); c.rotate(ha); tlhHead(c, z, k, C, boss, dead, atk, charge, fl); c.restore();
  c.save(); c.translate(hbx, hby); c.rotate(hornA); c.scale(hs, hs); tlhHorn(c, true, fl); c.restore();   // the near horn
  c.restore();
  if (run && !fl) {   // dust kicked up behind its hooves
    const ga = c.globalAlpha; c.fillStyle = TLH.dust;
    for (let i = 0; i < 4; i++) {
      const u = (G.t * 2.6 + i / 4 + ph) % 1, x = (i & 1 ? 10 : -30) - u * 20, y = -2 - u * 9;
      c.globalAlpha = ga * (1 - u) * 0.5; c.beginPath(); c.arc(x, y, 2 + u * 5.5, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = ga;
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
function drawLonghorn(c, z, k, atk) { tlhDraw(c, z, k, atk, false, !z.dead && (z.pose === 1 || z.pose === 2)); }

// THE RODEO KING (body 'rodeo', BASE_H 150, about 120 wide; the boss): a giant zombie longhorn BULL (tlhDraw at TRK_BS x the
// size: dark and scarred, a mean brow, a brass nose ring, glowing red eyes, steam snorting out of its nose) with a saddle on
// a red blanket, a bucking strap with a fleece pad round its flank, and a bull rope with a cowbell round its chest; and on
// its back THE RODEO KING himself: a big zombie cowboy (the same rider as the 'kingrider' gear in js/specials.js) with a
// huge white hat with a gold crown band, a sparkly blue rodeo shirt with white fringe, a GIANT gold star buckle, black chaps,
// red boots with spurs, and a ragged red cape.
//   pose 0 = walking, the King waving his free hand high in the air (rodeo style).
//   pose 1 = the WIND-UP (sheepCharge): the bull's head down, pawing the ground, snorting; the King leans forward, hanging on.
//   pose 2 = CHARGING: the bull's head down, galloping; the King leans forward hanging on, spurring it, his cape streaming.
//   pose 3 = the King twirling a LASSO loop over his head (it spins with G.t) while the bull walks.
//   Dead: the bull keeled over on its side WITHOUT the rider (he jumps off and fights on as the 'kingrider').
// rodeoRiderHand(z) = where his lasso hand is, in world coordinates (for the thrown rope). Leave 'rodeo' out of drawAnimal's
// tipping over (it falls by itself).
const TRK_BS = 1.6, TRK_RS = 1.2, TRK_SEAT_X = -4.4, TRK_SEAT_Y = -55.4;   // the bull's size (x the longhorn's), the rider's (x a walker's), the saddle seat
const TRK_COLS = {};
function trkCols() {   // the rider's colours: the 'kingrider' zombie's (so he looks the same on foot), else TRK's
  const T = typeof ZTYPES !== 'undefined' && ZTYPES.kingrider, skin = (T && T.skins[0]) || TRK.skin, shirt = (T && T.shirts[0]) || TRK.shirt;
  return TRK_COLS[skin + shirt] || (TRK_COLS[skin + shirt] = { skin, shirt, dark: shade(skin, -0.28) });
}
const TRK_R = { sx: 0, sy: 0, lean: 0, front: 0, back: 0, kick: 0, flow: 0, charge: false };   // this call's rider (trkRig)
function trkRig(z, atk) {   // where the King sits and how he moves (drawRodeoKing and rodeoRiderHand)
  const R = TRK_R, ph = z.phase || 0, charge = !z.dead && (z.pose === 1 || z.pose === 2), paw = charge && z.pose === 1, run = charge && !paw;
  const P = tlhPose(z, run, paw, atk), w = z.walkT * (run ? 1.9 : 1.1), dx = TRK_SEAT_X + 30, ct = Math.cos(P.tilt), st = Math.sin(P.tilt);
  R.sx = TRK_BS * (-30 + P.shake + dx * ct - TRK_SEAT_Y * st);
  R.sy = TRK_BS * (P.bob + dx * st + TRK_SEAT_Y * ct) - Math.abs(Math.cos(w)) * (run ? 2.4 : 0.7);   // (he bounces in the saddle)
  R.charge = charge; R.flow = charge ? 0.9 : 0.4;
  R.lean = charge ? 0.36 + Math.sin(w * 2) * 0.04 : z.pose === 3 ? -0.06 : -0.1 + Math.sin(w * 2) * 0.04;
  R.front = z.pose === 3 ? -1.75 + Math.sin(G.t * 12.5 + ph) * 0.1 : charge ? 0.3 + Math.sin(G.t * 9 + ph) * 0.12 : -2.45 + Math.sin(G.t * 6 + ph) * 0.25;
  R.back = charge ? 0.6 : 0.95; R.kick = charge ? Math.sin(G.t * 12 + ph) * 0.18 : 0;
  return R;
}
function rodeoRiderHand(z) {
  const R = trkRig(z, z.atkAnim > 0 ? Math.sin((1 - z.atkAnim / 0.35) * Math.PI) : 0), s = z.h / (BASE_H.rodeo || 150);
  const hx = 2.8 + Math.cos(R.front) * 24, hy = -21 + Math.sin(R.front) * 24, cl = Math.cos(R.lean), sl = Math.sin(R.lean);
  const x = R.sx + TRK_RS * (hx * cl - hy * sl), y = R.sy + TRK_RS * (hx * sl + hy * cl);
  return { x: z.x + z.facing * s * x, y: z.y + s * y };
}
// The saddle and straps (in the longhorn's units, on the bull's back, dy = how far it's down: dead).
function trkSaddle(c, fl, dy) {
  const W = fl ? '#ffffff' : '';
  c.lineCap = 'butt';
  c.strokeStyle = W || '#5a3a22'; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-16, -52 + dy); c.quadraticCurveTo(-23, -40 + dy, -20.5, -28 + dy); c.stroke();   // the bucking strap
  c.strokeStyle = W || '#c8a464'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(5, -57 + dy); c.quadraticCurveTo(11, -42 + dy, 9, -26.6 + dy); c.stroke();   // the bull rope
  c.fillStyle = W || '#e8dcc4'; c.beginPath(); shagPath(c, -20.5, -28 + dy, 4.6, 3, 6, 0.2, 0.25); c.fill();   // its fleece pad
  poly(c, [6.8, -27 + dy, 11.2, -27 + dy, 12.4, -21 + dy, 5.6, -21 + dy], W || '#c8a040');   // the cowbell
  if (!fl) { circle(c, 9, -20.4 + dy, 1.1, '#3a3020'); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(7.4, -26 + dy, 1, 4); }
  poly(c, [-16.4, -56 + dy, 8.6, -57.4 + dy, 9.6, -42.4 + dy, -15.6, -41.2 + dy], W || '#a8282c');   // the red blanket
  if (!fl) { c.fillStyle = '#ece2c8'; c.beginPath(); c.rect(-15.8, -44.6 + dy, 25.2, 1.2); c.rect(-15.9, -47.6 + dy, 25.2, 0.8); c.fill(); }
  c.fillStyle = W || '#6a3e20'; c.beginPath();   // the saddle: the skirt, the seat with its high back, the horn at the front
  c.moveTo(-13.4, -55 + dy); c.lineTo(6.6, -56.6 + dy); c.lineTo(7.4, -46 + dy); c.quadraticCurveTo(-3, -44 + dy, -12.6, -45.6 + dy); c.closePath();
  c.moveTo(-13.6, -54.6 + dy); c.quadraticCurveTo(-15.2, -61 + dy, -11.6, -62 + dy); c.quadraticCurveTo(-8.6, -56.4 + dy, -2, -56.6 + dy);
  c.lineTo(3.6, -57.2 + dy); c.quadraticCurveTo(6.4, -58 + dy, 6.8, -61.6 + dy); c.lineTo(5.8, -62.6 + dy); c.lineTo(9.8, -63.4 + dy); c.lineTo(9.6, -61.8 + dy); c.lineTo(8.6, -61.6 + dy); c.quadraticCurveTo(8.6, -57 + dy, 6.8, -55 + dy); c.closePath();
  c.moveTo(-6.6, -52 + dy); c.lineTo(-1.6, -52 + dy); c.lineTo(-0.4, -38.6 + dy); c.lineTo(-5.6, -38.2 + dy); c.closePath(); c.fill();   // the fender
  if (!fl) {
    c.strokeStyle = '#a8703e'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-12, -50 + dy); c.quadraticCurveTo(-3, -48.6 + dy, 5.6, -50.6 + dy); c.moveTo(-12.4, -59.4 + dy); c.quadraticCurveTo(-9.6, -56 + dy, -3, -56 + dy); c.stroke();   // tooling
    c.fillStyle = '#c8ccd4'; c.beginPath(); hmnEll(c, -10, -47.6 + dy, 0.9, 0.9, 0); hmnEll(c, 4.6, -48.6 + dy, 0.9, 0.9, 0); c.fill();   // conchos
  }
  c.lineCap = 'round';
}
// His near leg over the bull's side, a boot in the stirrup (the rider's hip frame, not leaned): the thigh forward along the
// bull's side, the shin down, black chaps with a white fringe and silver conchos, a red boot with a spur.
function trkSeatLeg(c, fl, R) {
  const W = fl ? '#ffffff' : '';
  c.save(); c.translate(2.4, -1.4); c.rotate(-1.2 + R.kick);   // (down the leg = + y)
  c.fillStyle = W || TRK.chaps; c.beginPath(); c.moveTo(-4.4, -2.4); c.lineTo(4.4, -2.4); c.lineTo(4, 14.4); c.lineTo(-3.8, 14.4); c.closePath(); c.fill();   // the thigh
  if (!fl) {
    c.strokeStyle = TRK.fringe; c.lineWidth = 0.9; c.beginPath(); for (let y = 0; y < 14; y += 2) { c.moveTo(4.1, y); c.lineTo(6.6, y + 1.2); } c.stroke();   // its fringe (underneath)
    c.fillStyle = TRK.concho; c.beginPath(); hmnEll(c, -2.6, 3, 1.3, 1.3, 0); hmnEll(c, -2.6, 9, 1.3, 1.3, 0); c.fill();
  }
  c.translate(0, 13.4); c.rotate(1.38 - R.kick * 0.6);   // the knee: the shin goes down
  c.fillStyle = W || TRK.chaps; c.beginPath(); c.moveTo(-4, -2.6); c.lineTo(4, -2.6); c.lineTo(4.4, 7.4); c.lineTo(-4.4, 8.2); c.closePath(); c.fill();
  if (!fl) { c.strokeStyle = TRK.fringe; c.lineWidth = 0.9; c.beginPath(); for (let y = -1.6; y < 7.6; y += 2) { c.moveTo(-4.2, y); c.lineTo(-6.6, y + 1.6); } c.stroke(); }
  c.fillStyle = W || '#4a2a16'; c.fillRect(-1.6, 6, 2.2, 11.4);   // the stirrup leather
  tcbBoot(c, -3.4, 3.4, 4.4, TRK, true, fl, G.t * 4);
  fillRR(c, -4.6, 16, 15, 2.6, 1.1, W || '#8a5a30');   // the wooden stirrup under his boot
  c.restore();
}
function trkRider(c, z, k, atk) {
  const R = TRK_R, RC = trkCols(), fl = k.fl, W = fl ? '#ffffff' : '', bw = 1.4, tw = 9 * bw, skin = W || RC.skin, dark = fl ? '#eeeeee' : RC.dark, shirt = W || RC.shirt, ph = z.phase || 0;
  c.save(); c.translate(R.sx, R.sy); c.scale(TRK_RS, TRK_RS);
  c.save(); c.rotate(R.lean);
  trkCape(c, z, tw, fl, R.flow);   // streaming out behind him
  zArm(c, -1 * bw, -21, R.back, dark, shirt, bw);   // the back arm, a hand on the bull rope
  poly(c, [-tw, -26, tw, -26, tw, -3, tw * 0.55, 1, tw * 0.15, -3, -tw * 0.25, 2, -tw * 0.6, -2, -tw, 1], shirt);   // his body (like drawZombie's)
  if (!fl) { poly(c, [tw * 0.05, -17, tw * 0.6, -13, tw * 0.15, -9], RC.skin); c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(-tw, -26, tw * 0.5, 27); }
  trkBody(c, z, tw, fl, false);   // the sparkly shirt, the belt and the giant buckle
  c.restore();
  trkSeatLeg(c, fl, R);
  c.save(); c.rotate(R.lean);
  c.save(); c.translate(3, -34); c.rotate(0.14 + Math.sin(G.t * 3 + ph) * 0.08 - (R.charge ? 0.3 : 0));   // his head
  fillRR(c, -8, -9, 17, 18, 7, skin);
  c.fillStyle = dark; c.fillRect(-7, -9, 9, 4); c.fillRect(-8, -3, 3, 5);
  const ga = c.globalAlpha;
  c.globalAlpha = ga * 0.35; circle(c, 5, -2, 3.6, z.eye); circle(c, 0.5, -2.5, 3, z.eye);
  c.globalAlpha = ga; circle(c, 5, -2, 1.7, z.eye); circle(c, 0.5, -2.5, 1.3, z.eye);
  c.fillStyle = '#2a0f12'; c.fillRect(1, 3, 7, 3); c.fillStyle = '#e8e0c8'; c.fillRect(2, 3, 1.5, 1.5);
  trkHead(c, z, fl);
  c.restore();
  zArm(c, 2 * bw, -21, R.front, skin, shirt, bw);   // the front arm: waving high, hanging on, or twirling the lasso
  const hx = 2 * bw + Math.cos(R.front) * 24, hy = -21 + Math.sin(R.front) * 24;
  if (!fl) {
    c.save(); c.translate(2 * bw, -21); c.rotate(R.front);
    c.strokeStyle = TRK.fringe; c.lineWidth = 0.8; c.beginPath(); for (let x = 0.5; x < 9; x += 1.6) { c.moveTo(x, 3.4 * bw); c.lineTo(x - 1.2, 3.4 * bw + 3); } c.stroke();   // the sleeve's fringe
    c.restore();
  }
  circle(c, hx, hy, 3.2 * bw, W || TRK.glove);
  if (z.pose === 3) { c.save(); c.translate(hx, hy); c.rotate(-R.lean); tcbLasso(c, 1.2, G.t + ph, fl); c.restore(); }
  c.restore();
  c.restore();
}
function drawRodeoKing(c, z, k, atk) {
  c.save(); c.scale(TRK_BS, TRK_BS); tlhDraw(c, z, k, atk, true, !z.dead && (z.pose === 1 || z.pose === 2)); c.restore();
  if (z.dead) return;   // (he's jumped off: the 'kingrider' fights on)
  trkRig(z, atk); c.lineCap = 'butt'; trkRider(c, z, k, atk);
}

// The Zombie Armadillo (body 'armadillo', BASE_H 22, about 34 wide): a little armadillo gone zombie: a domed, banded shell
// (k.fur, the bands' lines k.dark) with a cracked hole showing green rot, a pointy snout under an armour cap, two upright
// ears, glowing eyes, a long banded tail, wrinkly grey-pink skin (k.two) and digging claws.
//   pose 0 = scurrying (quick little steps, from z.walkT). atk = a snap (the head lunges, the jaw opens).
//   pose 4 = ROLLED UP into a ball about 22 across, turning as it rolls (with z.walkT): the head plate and tail tip on its
//   edge, an eye peeping out of the seam.
//   Dead: belly up, little legs in the air, its head flopped over, X eyes, tongue out. (Leave 'armadillo' out of drawAnimal's
//   tipping over.)
const TAD = { claw: '#e8dcc4', nose: '#3a2a2a', rot: '#7fa865', hole: '#2a1418', ear: '#d89a98', tongue: '#c8606e' };
const TAD_COLS = {};
const tadCols = (skin, two) => TAD_COLS[skin + two] || (TAD_COLS[skin + two] = { lite: shade(skin, 0.3), deep: shade(skin, -0.45), skinDk: shade(two, -0.3) });
const TAD_TAIL = tlhHornPoly([-12, -8.6, -16.4, -7.6, -20.6, -6, -24.6, -3.8, -27.8, -2.2], 5.2, 1);
const TAD_TOP = x => -6.6 - 12.4 * Math.sqrt(Math.max(0, 1 - ((x + 1) / 13.6) ** 2));   // the top of its shell
const TAD_DOTS = [8, -14.6, 10.6, -11.6, 7.4, -10.4, 10, -8.4, 7, -7.6, -8.6, -15, -11.4, -11.6, -8.2, -9.2, -12.6, -8.2, -10.4, -14.2];   // scales on its front and back shields
function tadClaws(c, x, y, a) {   // three little claws at (x, y), pointing along a (added to the path)
  for (let i = -1; i <= 1; i++) { const b = a + i * 0.35; c.moveTo(x, y); c.lineTo(x + Math.cos(b) * 2.4, y + Math.sin(b) * 2.4); }
}
function drawArmadillo(c, z, k, atk) {
  const fl = k.fl, W = fl ? '#ffffff' : '', C = tadCols(z.skin, z.shirt), skin = k.two, ph = z.phase || 0;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (z.dead) tadBack(c, z, k, C, fl);
  else if (z.pose === 4) tadBall(c, z, k, C, fl);
  else {
    const t = z.walkT * 2.4 + ph, bob = -Math.abs(Math.sin(t)) * 0.6;
    c.save(); c.translate(0, bob);
    c.save(); c.translate(-12, -8.6); c.rotate(Math.sin(t * 0.5) * 0.08); c.translate(12, 8.6);   // the tail, swishing
    c.fillStyle = k.fur; c.beginPath(); zmhPoly(c, TAD_TAIL); c.fill();
    if (!fl) { c.strokeStyle = k.dark; c.lineWidth = 0.8; c.beginPath(); for (let x = -15; x > -27; x -= 3) { const y = -7.6 - (x + 15) * 0.47; c.moveTo(x, y - 2.2 + (x + 15) * 0.06); c.lineTo(x - 0.6, y + 1.8 - (x + 15) * 0.05); } c.stroke(); }
    c.restore();
    // the legs: short, quick, with big digging claws (far ones first)
    for (let n = 0; n < 2; n++) {
      c.strokeStyle = n ? skin : C.skinDk; c.lineWidth = 2.8; c.beginPath();
      for (const [hx, p] of n ? [[7.4, 0], [-8.6, Math.PI]] : [[5.4, Math.PI], [-10.6, 0]]) { const a = Math.sin(t + p) * 0.7; c.moveTo(hx, -6.6); c.lineTo(hx - Math.sin(a) * 5.4, -6.6 + Math.cos(a) * 5.4 - 0.6); }
      c.stroke();
      if (!fl) { c.strokeStyle = TAD.claw; c.lineWidth = 0.7; c.beginPath(); for (const [hx, p] of n ? [[7.4, 0], [-8.6, Math.PI]] : [[5.4, Math.PI], [-10.6, 0]]) { const a = Math.sin(t + p) * 0.7; tadClaws(c, hx - Math.sin(a) * 5.4 + 0.8, -1.2 + Math.cos(a) * 0.4 - 0.4, 0.3); } c.stroke(); }
    }
    c.fillStyle = skin; c.beginPath(); hmnEll(c, -1, -5.8, 12.6, 2.6, 0); c.fill();   // its wrinkly underside
    tadShell(c, k, C, fl);
    // the head: an armour cap over a pointy snout, upright ears, the jaw snapping
    c.save(); c.translate(10.6, -8.6); c.rotate(-atk * 0.25 + Math.sin(t * 0.5) * 0.04); c.translate(atk * 2.4 - 10.6, 8.6);
    c.fillStyle = W || C.skinDk; c.beginPath(); hmnEll(c, 12.2, -14.4, 1.4, 3.2, -0.35); c.fill();   // the far ear
    c.fillStyle = skin; c.beginPath(); c.moveTo(10.4, -11.4); c.lineTo(15, -12.4); c.quadraticCurveTo(19.4, -9.8, 22.8, -6.8); c.lineTo(22.4, -5.4);
    c.lineTo(18.6, -5 + atk * 1.6); c.lineTo(12, -5.2); c.lineTo(10, -7); c.closePath(); c.fill();
    if (atk > 0.05) { c.fillStyle = '#2a0f12'; c.beginPath(); c.moveTo(14, -5.4); c.lineTo(22, -5.6); c.lineTo(18.6, -5 + atk * 2.2); c.closePath(); c.fill(); }
    c.fillStyle = k.fur; c.beginPath(); c.moveTo(10, -12.2); c.lineTo(14.6, -13.6); c.lineTo(18, -11.2); c.lineTo(14.2, -9.6); c.lineTo(10.2, -9.8); c.closePath(); c.fill();   // the cap
    c.fillStyle = skin; c.beginPath(); hmnEll(c, 13.6, -15, 1.5, 3.4, -0.2); c.fill();   // the near ear
    if (!fl) { c.fillStyle = TAD.ear; c.beginPath(); hmnEll(c, 13.8, -15, 0.7, 2.2, -0.2); c.fill(); c.strokeStyle = C.skinDk; c.lineWidth = 0.5; c.beginPath(); c.moveTo(17, -7); c.lineTo(18, -9); c.moveTo(19, -6.6); c.lineTo(19.6, -8.2); c.stroke(); }
    circle(c, 22.6, -6.1, 0.9, W || TAD.nose);
    zEye(c, 15.4, -9, 0.95, z.eye, false);
    c.restore();
    c.restore();
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
function tadShell(c, k, C, fl) {   // the shell, walking (the dome over (-1, -6.6))
  c.fillStyle = k.fur; c.beginPath(); c.moveTo(-14.6, -6.6); c.ellipse(-1, -6.6, 13.6, 12.4, 0, Math.PI, Math.PI * 2);
  for (let x = 12.6, i = 0; x > -14.6; x -= 3.4, i++) c.lineTo(x, i & 1 ? -6.2 : -4.8);   // its scalloped edge
  c.closePath(); c.fill();
  if (fl) return;
  c.fillStyle = C.lite; c.beginPath(); for (let x = -5.4; x < 5; x += 2.2) { const y = TAD_TOP(x); c.moveTo(x, y + 0.6); c.lineTo(x + 0.9, y + 0.5); c.lineTo(x + 0.4, -5.6); c.lineTo(x - 0.5, -5.6); c.closePath(); } c.fill();   // the bands' lit edges
  c.strokeStyle = k.dark; c.lineWidth = 0.95; c.beginPath();
  for (let x = -6.4; x < 6; x += 2.2) { const y = TAD_TOP(x); c.moveTo(x, y + 0.3); c.quadraticCurveTo(x - 1.1, (y - 5.6) / 2, x - 0.4, -5.4); }   // the bands
  c.moveTo(-14, -7.4); c.lineTo(12.2, -7.4); c.stroke();
  c.fillStyle = C.deep; c.beginPath(); for (let i = 0; i < TAD_DOTS.length; i += 2) hmnEll(c, TAD_DOTS[i], TAD_DOTS[i + 1], 0.9, 0.7, 0); c.fill();   // scales
  c.strokeStyle = 'rgba(255,240,220,0.3)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(-1, -6.6, 12.4, 11.2, 0, Math.PI * 1.15, Math.PI * 1.6); c.stroke();   // a light rim on top
  c.fillStyle = TAD.rot; c.beginPath(); hmnEll(c, -9.2, -11.6, 2.9, 2.2, 0.3); c.fill();   // a cracked hole, rot showing
  c.fillStyle = TAD.hole; c.beginPath(); hmnEll(c, -9.2, -11.6, 1.9, 1.3, 0.3); c.fill();
  c.strokeStyle = 'rgba(30,20,20,0.7)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-7, -12.6); c.lineTo(-5.6, -14.6); c.lineTo(-4.8, -13.4); c.stroke();
}
function tadBall(c, z, k, C, fl) {   // rolled up tight, turning as it rolls
  const r = 11, a = z.walkT * 1.25 + (z.phase || 0);
  c.save(); c.translate(0, -r); c.rotate(a);
  circle(c, 0, 0, r, k.fur);
  if (!fl) {
    c.strokeStyle = k.dark; c.lineWidth = 1.1; c.beginPath();
    for (let d = -6.6; d < 7; d += 3.3) { const h = Math.sqrt(r * r - d * d) - 0.4; c.moveTo(d, -h); c.quadraticCurveTo(d * 1.35, 0, d, h); }   // its bands
    c.stroke();
    c.fillStyle = C.lite; c.beginPath(); c.moveTo(7, -3.4); c.lineTo(10.8, -1.2); c.lineTo(10.8, 2); c.lineTo(7, 3.4); c.closePath(); c.fill();   // the head plate
    c.strokeStyle = C.deep; c.lineWidth = 2.2; c.beginPath(); c.arc(0, 0, r - 1.6, 0.5, 1.45); c.stroke();   // the tail tip, tucked round its edge
    c.fillStyle = TAD.rot; c.beginPath(); hmnEll(c, -5, -5.4, 2.2, 1.6, 0.6); c.fill();
    zEye(c, 8.6, -4.4, 0.9, z.eye, false);   // peeping out of the seam
  }
  c.restore();
  if (fl) return;
  c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 3; c.beginPath(); c.arc(0, -r, r - 1.6, -0.2, 1.9); c.stroke();   // shade (it doesn't turn)
  c.strokeStyle = 'rgba(255,245,230,0.3)'; c.lineWidth = 2; c.beginPath(); c.arc(0, -r, r - 2.8, 3.5, 4.6); c.stroke();
  c.strokeStyle = C.deep; c.lineWidth = 0.9; c.beginPath(); c.arc(0, -r, r, 0, Math.PI * 2); c.stroke();
}
function tadBack(c, z, k, C, fl) {   // dead: belly up
  const skin = k.two, W = fl ? '#ffffff' : '';
  c.fillStyle = k.fur; c.beginPath(); zmhPoly(c, TAD_TAIL); c.fill();   // the tail, limp
  c.fillStyle = k.fur; c.beginPath(); c.moveTo(12.6, -12.4); c.ellipse(-1, -12.4, 13.6, 11.6, 0, 0, Math.PI); c.closePath(); c.fill();   // the shell, upside down
  if (!fl) { c.strokeStyle = k.dark; c.lineWidth = 0.95; c.beginPath(); for (let x = -6.4; x < 6; x += 2.2) { const y = -12.4 + 11.6 * Math.sqrt(1 - ((x + 1) / 13.6) ** 2); c.moveTo(x, y - 0.4); c.quadraticCurveTo(x - 1, (y - 12.4) / 2, x - 0.4, -12); } c.stroke(); }
  c.strokeStyle = skin; c.lineWidth = 2.6; c.beginPath();   // little legs in the air
  c.moveTo(7, -13.6); c.lineTo(8.6, -19.6); c.moveTo(3.4, -14.2); c.lineTo(3.8, -20); c.moveTo(-6, -14.2); c.lineTo(-7, -20); c.moveTo(-9.6, -13.6); c.lineTo(-11.6, -19.4); c.stroke();
  if (!fl) { c.strokeStyle = TAD.claw; c.lineWidth = 0.7; c.beginPath(); tadClaws(c, 8.8, -20.4, -1.3); tadClaws(c, 3.8, -20.8, -1.57); tadClaws(c, -7.2, -20.8, -1.75); tadClaws(c, -11.8, -20.2, -1.9); c.stroke(); }
  c.fillStyle = skin; c.beginPath(); hmnEll(c, -1, -12.8, 12.6, 3.4, 0); c.fill();   // its belly
  if (!fl) { c.strokeStyle = C.skinDk; c.lineWidth = 0.5; c.beginPath(); for (let x = -9; x < 9; x += 3) { c.moveTo(x, -14.6); c.quadraticCurveTo(x + 1, -12.8, x, -11); } c.stroke(); }
  c.save(); c.translate(12, -10.6); c.rotate(0.9);   // its head, flopped over
  c.fillStyle = skin; c.beginPath(); c.moveTo(-1.6, -2.6); c.lineTo(3, -3.4); c.quadraticCurveTo(7.4, -1, 10.8, 1.6); c.lineTo(10.4, 2.8); c.lineTo(0, 3); c.closePath(); c.fill();
  c.fillStyle = k.fur; c.beginPath(); c.moveTo(-1.8, -3.2); c.lineTo(2.6, -4.4); c.lineTo(6, -2.2); c.lineTo(2.2, -0.6); c.lineTo(-1.6, -0.8); c.closePath(); c.fill();
  c.fillStyle = skin; c.beginPath(); hmnEll(c, 1.4, -5.6, 1.4, 3, -0.6); c.fill();
  fillRR(c, 7.4, 2.4, 1.8, 3.6, 0.9, W || TAD.tongue);
  zEye(c, 3.4, -0.4, 1, z.eye, true);
  c.restore();
}

// The Zombie Prairie Dog (body 'pdog', BASE_H 24, about 22 wide): a chubby little prairie dog gone zombie: sandy fur (k.fur),
// a darker back (k.dark), a pale belly and muzzle (k.two), a bald rotten patch with stitches, a torn ear, big yellow buck
// teeth, a black-tipped tail and glowing eyes. It digs under the walls and pops up inside.
//   pose 0 = running on all fours (low, about 14 tall, bounding along, from z.walkT).
//   atk = it stands up on its hind legs and BITES (head forward, mouth open, the buck teeth showing).
//   pose 3 = standing up tall on its hind legs, paws at its chest, looking round (back, at you, then ahead).
//   Dead: flat on its tummy, legs splayed, X eyes, tongue out. (Leave 'pdog' out of drawAnimal's tipping over.)
const TPD = { tooth: '#f0d860', toothDk: '#b89a30', nose: '#2a1a1a', tip: '#241a14', bald: '#9aa878', stitch: 'rgba(30,14,20,0.85)', tongue: '#c8606e', mouth: '#2a0f12' };
function tpdHead(c, z, k, look, open, dead) {   // the head at (0, 0): look 1 = in profile to the right, 0 = at you; open = biting
  const fl = k.fl, W = fl ? '#ffffff' : '';
  if (look) {
    c.fillStyle = k.dark; c.beginPath(); hmnEll(c, -2.4, -3.6, 1.6, 1.4, 0); c.fill();   // the ear (a bite out of it)
    circle(c, 0, 0, 4.6, k.fur);
    c.fillStyle = k.two; c.beginPath(); hmnEll(c, 3.4, 1.4, 3, 2.4, 0.1); c.fill();   // the muzzle
    if (open > 0.05) { c.fillStyle = W || TPD.mouth; c.beginPath(); c.moveTo(1.4, 3); c.lineTo(6.4, 2.4); c.lineTo(5, 3.4 + open * 2.6); c.closePath(); c.fill(); }
    c.fillStyle = W || TPD.tooth; c.fillRect(4.4, 3.2, 1.1, 2 + open * 0.6); c.fillRect(5.6, 3, 1, 2 + open * 0.6);   // buck teeth
    circle(c, 6.2, 0.4, 0.85, W || TPD.nose);
    if (dead) fillRR(c, 3, 3.4, 1.6, 3.4, 0.8, W || TPD.tongue);
    zEye(c, 1.4, -1.2, 1.05, z.eye, dead);
  } else {
    c.fillStyle = k.dark; c.beginPath(); hmnEll(c, -3.6, -3.2, 1.4, 1.3, 0); hmnEll(c, 3.6, -3.2, 1.4, 1.3, 0); c.fill();
    circle(c, 0, 0, 4.6, k.fur);
    c.fillStyle = k.two; c.beginPath(); hmnEll(c, 0, 2, 2.8, 2.1, 0); c.fill();
    c.fillStyle = W || TPD.tooth; c.fillRect(-1.1, 3.2, 1, 2); c.fillRect(0.1, 3.2, 1, 2);
    circle(c, 0, 1, 0.85, W || TPD.nose);
    zEye(c, -1.8, -0.8, 0.95, z.eye, false); zEye(c, 1.8, -0.8, 0.95, z.eye, false);
  }
}
function drawPrairieDog(c, z, k, atk) {
  const fl = k.fl, W = fl ? '#ffffff' : '', ph = z.phase || 0;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (z.dead) {   // flat on its tummy
    c.strokeStyle = k.dark; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-10, -2.4); c.lineTo(-15.6, -1.2); c.moveTo(4.6, -2); c.lineTo(9.6, -0.6); c.moveTo(-5.6, -2); c.lineTo(-10.4, -0.4); c.stroke();
    circle(c, -16.4, -1.2, 1.4, W || TPD.tip);
    c.fillStyle = k.fur; c.beginPath(); hmnEll(c, -1.5, -3.4, 10.6, 3.6, 0); c.fill();
    if (!fl) { c.fillStyle = k.dark; c.beginPath(); hmnEll(c, -2, -5.6, 8, 1.4, 0); c.fill(); c.fillStyle = TPD.bald; c.beginPath(); hmnEll(c, -4, -4, 2.2, 1.4, 0); c.fill(); }
    c.strokeStyle = k.fur; c.lineWidth = 2.2; c.beginPath(); c.moveTo(3, -1.6); c.lineTo(6.6, 0.2); c.moveTo(-7, -1.6); c.lineTo(-12, 0); c.stroke();
    c.save(); c.translate(10.4, -3.6); c.rotate(0.2); tpdHead(c, z, k, 1, 0.2, true); c.restore();
  } else if (z.pose === 3 || atk > 0.12) {   // up on its hind legs
    const bite = atk > 0.12 ? atk : 0, look = bite ? 1 : Math.sin(G.t * 1.7 + ph * 3), sway = Math.sin(G.t * 2.2 + ph) * 0.03;
    c.strokeStyle = k.dark; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-4, -2); c.quadraticCurveTo(-7, -1.2, -9.6, -2.4); c.stroke();   // the tail on the ground
    circle(c, -10.2, -2.6, 1.4, W || TPD.tip);
    c.save(); c.translate(0, -1); c.rotate(sway + bite * 0.28); c.translate(0, 1);
    c.fillStyle = k.fur; c.beginPath(); hmnEll(c, -0.6, -4.6, 5.6, 4.6, 0); hmnEll(c, 0.2, -11.2, 5.4, 8, 0); c.fill();   // haunch and body
    c.fillStyle = k.two; c.beginPath(); hmnEll(c, 2.4, -10.4, 3, 6.2, 0); c.fill();   // pale belly
    if (!fl) {
      c.fillStyle = 'rgba(40,24,10,0.25)'; c.beginPath(); hmnEll(c, -2.8, -12, 2.4, 6, 0); c.fill();
      c.fillStyle = TPD.bald; c.beginPath(); hmnEll(c, -2.4, -7.6, 1.9, 1.5, 0.3); c.fill();
      c.strokeStyle = TPD.stitch; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-4, -7.6); c.lineTo(-0.8, -7.6); c.moveTo(-3.2, -8.6); c.lineTo(-3, -6.6); c.moveTo(-1.8, -8.6); c.lineTo(-1.6, -6.6); c.stroke();
    }
    c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 2.4, -0.9, 3.2, 1.3, 0); c.fill();   // its foot
    c.fillStyle = k.dark; c.beginPath(); hmnEll(c, 4.2 + bite * 2.2, -13.6 - bite * 0.8, 1.3, 1.6, 0.4); hmnEll(c, 4.8 + bite * 2.4, -12, 1.2, 1.4, 0.4); c.fill();   // little paws
    c.save(); c.translate(1.2 + bite * 2.6, -19.8 + bite * 1.4); c.rotate(bite * 0.2);
    if (look < -0.4) { c.scale(-1, 1); tpdHead(c, z, k, 1, 0, false); }   // looking back
    else tpdHead(c, z, k, look > 0.35 || bite ? 1 : 0, bite, false);
    c.restore(); c.restore();
  } else {   // bounding along on all fours
    const t = z.walkT * 1.5 + ph, f = Math.sin(t), bob = -Math.abs(Math.cos(t)) * 1.4;
    c.save(); c.translate(0, bob); c.rotate(f * 0.07);
    c.strokeStyle = k.dark; c.lineWidth = 2.2; c.beginPath(); c.moveTo(-8.4, -8.6); c.quadraticCurveTo(-11, -10, -12.4, -11.6 - f * 1.2); c.stroke();
    circle(c, -12.8, -12.2 - f * 1.2, 1.4, W || TPD.tip);
    c.strokeStyle = k.dark; c.lineWidth = 2.3; c.beginPath(); c.moveTo(4.4, -5.4); c.lineTo(4.4 + f * 3, -1 - bob); c.moveTo(-5.4, -5); c.lineTo(-5.4 - f * 3, -1 - bob); c.stroke();   // far legs
    c.fillStyle = k.fur; c.beginPath(); hmnEll(c, -1, -7.8, 9, 5.4, 0); c.fill();
    c.fillStyle = k.two; c.beginPath(); hmnEll(c, 0.4, -4.4, 6.6, 2, 0); c.fill();
    if (!fl) {
      c.fillStyle = 'rgba(40,24,10,0.3)'; c.beginPath(); hmnEll(c, -1.6, -11.6, 7.2, 1.8, 0); c.fill();
      c.fillStyle = TPD.bald; c.beginPath(); hmnEll(c, -3.4, -8.6, 2.4, 1.7, 0); c.fill();
      c.strokeStyle = TPD.stitch; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-5.4, -8.6); c.lineTo(-1.4, -8.6); c.moveTo(-4.4, -9.8); c.lineTo(-4.2, -7.4); c.moveTo(-2.6, -9.8); c.lineTo(-2.4, -7.4); c.stroke();
    }
    c.strokeStyle = k.fur; c.lineWidth = 2.5; c.beginPath(); c.moveTo(6.2, -5); c.lineTo(6.2 - f * 3, -1 - bob); c.moveTo(-3.6, -4.6); c.lineTo(-3.6 + f * 3, -1 - bob); c.stroke();   // near legs
    c.save(); c.translate(7.4, -10.2); c.rotate(-f * 0.1); tpdHead(c, z, k, 1, 0, false); c.restore();
    c.restore();
  }
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Zombie Vulture (body 'vulture', BASE_H 30, about 40 wide, a flyer): a scruffy black vulture gone zombie: big ragged
// wings (k.fur, the flight feathers a dusty grey) with feathers missing and a bare wing bone showing on the near one, a
// ragged ruff, a bald wrinkly red-grey head and neck (k.two), a hooked ivory beak, glowing eyes (z.eye) and dangling talons.
// It soars with its wings held up in a V, with a slow heavy flap (from z.walkT).
//   pose 1 = DIVING: nose down, wings swept right back, talons thrown forward. atk = it strikes (talons forward, beak open).
//   Dead: tumbling over and over as it falls (z.deadT), feathers coming loose; on the ground (z.onGround) it lies on its back,
//   wings spread, feet in the air. (Leave 'vulture' out of drawAnimal's tipping over and nose-dive.)
const TVU = { quill: '#6a5e5a', quillDk: '#3e3638', bone: '#e8dcc0', rot: '#7fa865', beak: '#e2d6ba', beakTip: '#3a3030', leg: '#8a8a86', talon: '#1e1a1a', ruff: '#4a4044' };
const TVU_WING = [0, 0, 4, -7, 5.4, -15, 3.6, -22, 1.6, -27, 0.4, -33.6, -1.2, -28.4, -3.6, -34.4, -5, -28.8, -7.6, -33.8, -8.6, -28.4, -11.6, -32, -12, -27,
  -15, -28.6, -14.8, -24.4, -17.6, -22.6, -18, -19.4, -16, -18.6, -19.6, -15.4, -19.8, -11, -18.4, -7, -14.4, -3.4, -8.6, -0.8];   // a broad wing pointing up, fingered tip, a feather missing (root at 0, 0, + x = forward)
const TVU_COVERT = [0, 0, 4, -7, 5.4, -15, 3.4, -21, -2, -23, -8, -21.6, -13, -16.4, -14, -10, -12, -5, -7, -1.4];   // its darker inner part
const TVU_QUILLS = [-1.6, -22.6, -0.2, -32, -4.4, -22.6, -3.8, -32.6, -7.6, -21.8, -7.6, -32, -10.4, -19.6, -11.2, -30.4, -12.8, -16.4, -16.6, -21.6, -13.6, -12, -18.6, -13.4, -12.4, -6.6, -17.2, -6.4];   // the quills' lines
function tvuWing(c, x, y, rot, f, near, k, fl) {   // a wing from the shoulder (x, y): rot = turned back, f = up (1) .. edge on (0) .. down (-1)
  const W = fl ? '#ffffff' : '', sf = Math.abs(f) < 0.12 ? (f < 0 ? -0.12 : 0.12) : f;
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(near ? 0.84 : 0.76, sf * (near ? 1.14 : 1.02));
  c.fillStyle = W || (near ? TVU.quill : TVU.quillDk); c.beginPath(); zmhPoly(c, TVU_WING); c.fill();
  c.fillStyle = near ? k.fur : k.dark; c.beginPath(); zmhPoly(c, TVU_COVERT); c.fill();
  if (!fl) {
    c.strokeStyle = near ? 'rgba(20,14,16,0.65)' : 'rgba(10,8,8,0.6)'; c.lineWidth = 0.7; c.beginPath();
    for (let i = 0; i < TVU_QUILLS.length; i += 4) { c.moveTo(TVU_QUILLS[i], TVU_QUILLS[i + 1]); c.lineTo(TVU_QUILLS[i + 2], TVU_QUILLS[i + 3]); }
    c.stroke();
    if (near) {   // feathers torn off: the bare wing bone showing, rot round it
      c.fillStyle = TVU.rot; c.beginPath(); hmnEll(c, 3, -11.4, 2, 4.4, 0.1); c.fill();
      c.strokeStyle = TVU.bone; c.lineWidth = 1.3; c.beginPath(); c.moveTo(2.4, -7); c.lineTo(3.8, -13); c.lineTo(3.2, -15.8); c.stroke();
      circle(c, 3.8, -13, 0.9, TVU.bone);
    }
  }
  c.restore();
}
function tvuHead(c, z, k, open, dead, fl) {   // the neck, ruff, bald head and hooked beak (body frame)
  const W = fl ? '#ffffff' : '';
  c.strokeStyle = k.two; c.lineWidth = 3.4; c.beginPath(); c.moveTo(6, -17); c.quadraticCurveTo(10, -21, 13.4, -21.8); c.stroke();   // the bare neck
  c.fillStyle = W || TVU.ruff; c.beginPath(); shagPath(c, 6.6, -17.4, 4.6, 3.8, 7, 0.4, 0.3); c.fill();   // a ragged ruff
  c.fillStyle = k.two; c.beginPath(); hmnEll(c, 15, -22.4, 4.6, 3.6, -0.1); c.fill();   // the bald head
  c.save(); c.translate(18.6, -21.6); c.rotate(open * 0.5);   // the lower beak
  c.fillStyle = W || TVU.beak; c.beginPath(); c.moveTo(0, 0.2); c.lineTo(4.4, 0.4); c.lineTo(3.8, 1.6); c.lineTo(0, 1.4); c.closePath(); c.fill();
  c.restore();
  c.fillStyle = W || TVU.beak; c.beginPath(); c.moveTo(18.2, -24.2); c.lineTo(22.4, -23.8); c.quadraticCurveTo(24.8, -23, 24.4, -20.2); c.lineTo(23.2, -19.6); c.lineTo(22.8, -21.2); c.lineTo(18.4, -21); c.closePath(); c.fill();
  if (fl) return;
  c.fillStyle = TVU.beakTip; c.beginPath(); c.moveTo(22.4, -23.8); c.quadraticCurveTo(24.8, -23, 24.4, -20.2); c.lineTo(23.2, -19.6); c.lineTo(22.8, -21.2); c.lineTo(22, -22.6); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(60,20,20,0.55)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(11.6, -24); c.quadraticCurveTo(12.6, -22.4, 11.8, -20.6); c.moveTo(13.4, -25.4); c.quadraticCurveTo(14.2, -24.4, 14, -23.4); c.stroke();   // wrinkles
  c.fillStyle = 'rgba(90,30,30,0.5)'; c.beginPath(); hmnEll(c, 13, -19.8, 0.9, 0.9, 0); hmnEll(c, 17.4, -25.2, 0.8, 0.8, 0); c.fill();   // warts
  zEye(c, 16.2, -23.4, 1.2, z.eye, dead);
}
function tvuLegs(c, fwd, fl) {   // dangling legs with talons (fwd = thrown forward to grab)
  c.strokeStyle = fl ? '#ffffff' : TVU.leg; c.lineWidth = 1.5; c.beginPath();
  const tx = lerp(0.6, 10, fwd), ty = lerp(-3.6, -7.4, fwd);
  c.moveTo(-1.6, -10); c.lineTo(tx - 2.4, ty + 0.6); c.moveTo(0.8, -10); c.lineTo(tx, ty); c.stroke();
  if (fl) return;
  c.strokeStyle = TVU.talon; c.lineWidth = 0.9; c.beginPath();
  for (const [x, y] of [[tx - 2.4, ty + 0.6], [tx, ty]]) { const s = 1 + fwd; c.moveTo(x, y); c.quadraticCurveTo(x + 2 * s, y, x + 2.4 * s, y + 1.4); c.moveTo(x, y); c.quadraticCurveTo(x - 1.4 * s, y + 0.4, x - 1.8 * s, y + 1.6); }
  c.stroke();
  c.fillStyle = TVU.ruff; c.beginPath(); hmnEll(c, -0.6, -10.6, 3, 1.8, 0); c.fill();   // feathery "trousers"
}
function drawVulture(c, z, k, atk) {
  const fl = k.fl, W = fl ? '#ffffff' : '', ph = z.phase || 0, dead = z.dead, dive = !dead && z.pose === 1;
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (dead && z.onGround) {   // lying on its back, wings spread
    c.save(); c.translate(0, 9);
    tvuWing(c, -2, -14, -1.25, 0.8, false, k, fl);
    c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 0, -14, 10, 5.2, 0.05); c.fill();
    tvuWing(c, 2, -14.6, 1.15, 0.7, true, k, fl);
    c.strokeStyle = fl ? '#ffffff' : TVU.leg; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-1, -18); c.lineTo(-2.4, -24); c.moveTo(1.4, -18); c.lineTo(1.8, -24.4); c.stroke();   // feet in the air
    c.save(); c.translate(9, -14); c.rotate(0.9); c.translate(-12, 18); tvuHead(c, z, k, 0.4, true, fl); c.restore();
    c.restore();
    c.lineCap = 'butt'; c.lineJoin = 'miter';
    return;
  }
  const ga = c.globalAlpha;
  if (dead && !fl) {   // feathers coming loose
    c.fillStyle = TVU.quillDk;
    for (let i = 0; i < 3; i++) { const u = z.deadT * (0.8 + i * 0.3), x = -6 + i * 7 + Math.sin(u * 5 + i) * 4, y = -24 - u * 16 + i * 4; c.globalAlpha = ga * clamp(1 - u * 0.6, 0, 1); c.beginPath(); hmnEll(c, x, y, 2.6, 0.8, u * 4 + i); c.fill(); }
    c.globalAlpha = ga;
  }
  const flap = 0.45 + 0.55 * Math.sin(z.walkT * 0.42 + ph), lunge = dead ? 0 : Math.max(atk, dive ? 1 : 0);
  c.save(); c.translate(0, -15 - (dead ? 0 : flap * 1.2));
  c.rotate(dead ? z.deadT * 9 : dive ? 0.62 : -0.04 - flap * 0.04 + atk * 0.15); c.translate(0, 15);
  const fNear = dead ? -0.5 : dive ? 0.42 : flap, fFar = dead ? 0.75 : dive ? 0.38 : flap * 0.9 + 0.05, sweep = dive ? 1.3 : dead ? 0.4 : 0.5 - flap * 0.12;
  tvuWing(c, -3, -18.8, sweep + (dive ? 0.08 : 0.45), fFar, false, k, fl);
  // the tail and the body
  c.fillStyle = k.dark; c.beginPath(); c.moveTo(-8.6, -16.6); c.lineTo(-19.4, -19.6); c.lineTo(-20.4, -17.4); c.lineTo(-18.8, -16.4); c.lineTo(-21, -14.6); c.lineTo(-19, -13.2); c.lineTo(-9, -12); c.closePath(); c.fill();
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, -1, -15, 10.6, 6.2, -0.12); c.fill();
  if (!fl) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); hmnEll(c, -0.4, -11.8, 8, 2.6, -0.1); c.fill(); c.strokeStyle = 'rgba(255,240,230,0.16)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(-1, -15, 9.6, 5.2, -0.12, Math.PI * 1.1, Math.PI * 1.8); c.stroke(); }
  tvuLegs(c, lunge, fl);
  tvuHead(c, z, k, dead ? 0.3 : atk, dead, fl);
  tvuWing(c, 2, -18, sweep, fNear, true, k, fl);
  c.restore();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// ======== New critters: the Zombie Wolf, the Zombie Hamster, the Zombie Guinea Pig, the Hamster King and the Guinea Pig King ========
// All drawn facing +x with their feet on y 0, BASE_H tall (drawAnimal scales them). None of them is tipped over by drawAnimal:
// each draws its own dead pose.

// The Zombie Wolf (body 'wolf', BASE_H 44, about 66 wide): a lean, mean grey zombie wolf, bigger and wilder than the Zombie
// Dog: long legs, a shaggy ruff with a dark edge round its neck, a darker ragged saddle down its back, a bushy ragged tail
// with a dark tip, a pale belly and muzzle (k.two), a torn ear, a stitched scar on its forehead, a bare patch with the ribs
// showing, a green rotten patch stitched up on its haunch, fangs over its lip and glowing eyes (z.eye) under a mean brow.
//   pose 0 = running: a fast gallop (from z.walkT), legs reaching out and folding up, the tail streaming out behind.
//   In the air (!z.onGround) = LEAPING: front legs reaching forward, back legs kicked out behind, body stretched out,
//     nose up while going up (z.vy < 0), nose down coming down (z.vy > 0). (No z.vy, like a Wi-Fi guest: level.)
//   pose 1 = HOWLING: sitting back on its haunches, head thrown up, mouth open, rings of sound coming out.
//   atk = a snapping lunge: the body leans in, the head shoots forward and down, the jaw opens wide.
//   Dead: sprawled flat on its side on the ground, legs stiff, tongue out, X eyes. (Leave 'wolf' out of drawAnimal's tipping over.)
const WLF = { ear: '#a88486', nose: '#141414', fang: '#f2ead8', mouth: '#3a0f14', tongue: '#c8506a', rot: '#7fa865', hole: '#3a1418', bone: '#e4d8bc',
  brow: '#141012', stitch: 'rgba(24,12,16,0.85)', howl: 'rgba(255,240,190,0.7)' };
const WLF_COLS = {};
const wlfCols = skin => WLF_COLS[skin] || (WLF_COLS[skin] = { deep: shade(skin, -0.5), lite: shade(skin, 0.2) });
const WLF_TAIL = [0, -2.6, -4, -4.4, -6.4, -7.4, -9, -6.2, -11.6, -8.6, -14, -6.8, -16.8, -8.4, -18.6, -6, -21.4, -6.4, -22.4, -3.6,
  -25.4, -1.8, -22, -0.4, -23.6, 2.2, -19.6, 1.8, -19.4, 4.6, -15.6, 3, -14.4, 5.6, -11.2, 3.6, -8.6, 5, -6.4, 2.8, -2.6, 3, 0, 2.4];   // a bushy ragged tail pointing back (-x) from its root at (0, 0)
const WLF_CHEEK = [-5.4, -1.4, -9.4, 1.2, -6, 2.4, -8.4, 5.8, -3.8, 4.6, -3.6, 7.6, 0.4, 4.6], WLF_SNOUT = [2, -3.8, 9.4, -2.2, 12.8, -1.2, 13.8, 0.6, 12.8, 1.8, 3, 2.8];   // shaggy cheek fur, the long snout
const WLF_RAG = [-7, -21.2, -5.4, -23.6, -3.2, -20.6, -1.4, -23.4, 1, -20.4, 2.4, -23.6, 4.4, -20.2, 6, -24];   // ragged fur hanging under its belly (from (-9, -24.6))
const WLF_SADDLE = (() => { const P = []; for (let i = 0; i < 18; i++) { const t = i / 18 * Math.PI * 2, r = i % 2 ? 1.45 : 0.89, x = Math.cos(t) * 13.6 * r, y = Math.sin(t) * 2.8 * r; P.push(-3 + x * Math.cos(-0.04) - y * Math.sin(-0.04), -33.6 + x * Math.sin(-0.04) + y * Math.cos(-0.04)); } return P; })();   // the ragged dark saddle down its back (shagPath's shape, worked out once)
const WLF_FAR_EAR = [-4.6, -2.4, -5.8, -11.2, -0.8, -4.6], WLF_JAW = [0, -1.2, 9.8, -0.8, 9.2, 1.2, 0.4, 2.4], WLF_FANG1 = [7, -0.9, 7.7, -3, 8.4, -0.9], WLF_FANG2 = [3.4, -1.1, 4, -2.6, 4.6, -1.1],
  WLF_TONGUE = [4.6, 0.6, 7, 0.6, 7, 5, 5.8, 6.2, 4.6, 5];   // (the jaw's parts in its own frame: wlfJaw turns them)
function wlfJaw(c, P, ca, sa) {   // a shape on the lower jaw, which turns about (3, 2.4) (added to the path)
  for (let i = 0; i < P.length; i += 2) { const x = 3 + P[i] * ca - P[i + 1] * sa, y = 2.4 + P[i] * sa + P[i + 1] * ca; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.closePath();
}
const WLF_LX = [-14, 9, -12, 12], WLF_LP = [0, 2.5, 0.75, 3.2];   // the legs' tops (x) and their gallop phases: far hind, far front, near hind, near front
const WLF_L = new Float32Array(24);   // the four legs worked out by wlfLeg: [top x, y, joint x, y, paw x, y] each
function wlfLeg(o, sx, sy, tx, ty, l1, l2, bend) {   // a two-part leg from (sx, sy) reaching for (tx, ty) (bend 1: the joint sticks out backwards)
  const dx = tx - sx, dy = ty - sy, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.3);
  const a = Math.atan2(dy, dx) + Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * bend;
  const kx = sx + Math.cos(a) * l1, ky = sy + Math.sin(a) * l1, b = Math.atan2(ty - ky, tx - kx);
  WLF_L[o] = sx; WLF_L[o + 1] = sy; WLF_L[o + 2] = kx; WLF_L[o + 3] = ky; WLF_L[o + 4] = kx + Math.cos(b) * l2; WLF_L[o + 5] = ky + Math.sin(b) * l2;
}
function wlfLegs(c, a, b, w1, w2, col) {   // legs a and b (offsets into WLF_L): thick upper parts, thinner lower parts, the paws
  const L = WLF_L;
  c.strokeStyle = col; c.lineWidth = w1; c.beginPath();
  c.moveTo(L[a], L[a + 1]); c.lineTo(L[a + 2], L[a + 3]); c.moveTo(L[b], L[b + 1]); c.lineTo(L[b + 2], L[b + 3]); c.stroke();
  c.lineWidth = w2; c.beginPath();
  c.moveTo(L[a + 2], L[a + 3]); c.lineTo(L[a + 4], L[a + 5]); c.moveTo(L[b + 2], L[b + 3]); c.lineTo(L[b + 4], L[b + 5]); c.stroke();
  c.fillStyle = col; c.beginPath(); hmnEll(c, L[a + 4] + 1.3, L[a + 5] - 1.3, 2.7, 1.5, 0); hmnEll(c, L[b + 4] + 1.3, L[b + 5] - 1.3, 2.7, 1.5, 0); c.fill();
}
function wlfFar(c, col) {   // the far legs (0 and 6 in WLF_L): one stroke each, and the paws
  const L = WLF_L;
  c.strokeStyle = col; c.lineWidth = 3.8; c.beginPath();
  for (let o = 0; o < 12; o += 6) { c.moveTo(L[o], L[o + 1]); c.lineTo(L[o + 2], L[o + 3]); c.lineTo(L[o + 4] + 2.2, L[o + 5] - 1.2); }
  c.stroke();
}
function wlfTail(c, x, y, a, k, C, fl) {   // the bushy tail from (x, y), turned a (0 = straight back, + = drooping)
  c.save(); c.translate(x, y); c.rotate(-a);
  poly(c, WLF_TAIL, k.fur);
  c.fillStyle = k.dark; c.beginPath(); hmnEll(c, -12, -3.6, 9.4, 1.9, 0.04); hmnEll(c, -22.4, -0.6, 2.8, 2.6, 0); c.fill();   // a dark streak and its dark tip
  c.restore();
}
function wlfHead(c, z, k, C, fl, open, dead) {   // the head: the skull's middle at (0, 0), the snout pointing +x (to about x 15)
  const W = fl ? '#ffffff' : '';
  const ja = 0.08 + open * 0.72, ca = Math.cos(ja), sa = Math.sin(ja);
  if (open > 0.06) poly(c, [3.6, 1.6, 12.8, 1.2, 3 + ca * 9.4 - sa * 0.4, 2.4 + sa * 9.4 + ca * 0.4], W || WLF.mouth);   // inside the open mouth
  c.fillStyle = k.dark; c.beginPath(); zmhPoly(c, WLF_FAR_EAR); wlfJaw(c, WLF_JAW, ca, sa); c.fill();   // the far ear and the lower jaw (it drops open)
  if (!fl) { c.fillStyle = WLF.fang; c.beginPath(); wlfJaw(c, WLF_FANG1, ca, sa); wlfJaw(c, WLF_FANG2, ca, sa); c.fill(); }   // fangs sticking up from it
  if (dead) { c.fillStyle = W || WLF.tongue; c.beginPath(); wlfJaw(c, WLF_TONGUE, ca, sa); c.fill(); }   // tongue lolling out
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 0, 0, 6.6, 5.6, 0); zmhPoly(c, WLF_CHEEK); zmhPoly(c, WLF_SNOUT); c.fill();   // the skull, shaggy cheek fur, the long snout
  poly(c, [5, 0.4, 13.2, 0.8, 12.8, 1.8, 4.4, 2.8], k.two);   // pale muzzle
  if (!fl) { c.fillStyle = WLF.fang; c.beginPath(); c.moveTo(5.8, 2.2); c.lineTo(6.5, 4.9); c.lineTo(7.2, 2.2); c.moveTo(10, 2); c.lineTo(10.6, 4); c.lineTo(11.2, 1.9); c.fill(); }   // fangs over the lip
  circle(c, 13.6, -0.3, 1.5, W || WLF.nose);
  poly(c, [-3.6, -3.6, -3.2, -8.4, -2, -7.8, -2.2, -12.4, 2.4, -4.6], k.fur);   // the near ear (a bite out of it)
  if (!fl) {
    poly(c, [-2.6, -4.4, -2.4, -7.2, -1.4, -6.8, -1.4, -9.8, 0.8, -4.8], WLF.ear);
    c.strokeStyle = WLF.brow; c.lineWidth = 0.8; c.beginPath();   // a stitched scar and a mean brow
    c.moveTo(-2.2, -4.6); c.lineTo(1.2, -0.6); c.moveTo(-1.8, -2.6); c.lineTo(-0.4, -3.8); c.moveTo(-0.6, -1.2); c.lineTo(0.8, -2.4);
    c.moveTo(2.4, -4.1); c.lineTo(7.2, -2.6); c.moveTo(2.6, -3.5); c.lineTo(7, -2.1); c.stroke();
  }
  zEye(c, 4.8, -1.5, 1.5, z.eye, dead);
}
function wlfBody(c, k, C, fl, y) {   // the lean body and its haunch, belly, ragged fur under it, the dark saddle, a hole with ribs and a stitched rotten patch (y = how far it's moved down)
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 8, -28 + y, 10.5, 8.6, 0.1); hmnEll(c, -3, -28.6 + y, 12.5, 5.6, 0); hmnEll(c, -13, -28.8 + y, 8.2, 6.6, -0.1); hmnEll(c, -12.4, -25.4 + y, 6.2, 7.4, 0.3);
  c.moveTo(-9, -24.6 + y); for (let i = 0; i < WLF_RAG.length; i += 2) c.lineTo(WLF_RAG[i], WLF_RAG[i + 1] + y); c.fill();   // (and ragged fur under its belly)
  c.fillStyle = k.two; c.beginPath(); hmnEll(c, 9.6, -22.4 + y, 6.4, 2.6, 0.2); c.fill();
  c.fillStyle = k.dark; c.beginPath(); c.moveTo(WLF_SADDLE[0], WLF_SADDLE[1] + y); for (let i = 2; i < WLF_SADDLE.length; i += 2) c.lineTo(WLF_SADDLE[i], WLF_SADDLE[i + 1] + y); c.fill();   // the dark saddle
  if (fl) return;
  c.fillStyle = WLF.rot; c.beginPath(); hmnEll(c, 0.4, -27.6 + y, 4.4, 2.9, 0.05); hmnEll(c, -14.6, -29.4 + y, 2.6, 1.9, 0.3); c.fill();   // a hole torn in its side (rot round it) and a rotten patch on the haunch
  c.fillStyle = WLF.hole; c.beginPath(); hmnEll(c, 0.5, -27.5 + y, 3.4, 2.1, 0.05); c.fill();
  c.strokeStyle = WLF.bone; c.lineWidth = 0.9; c.beginPath();   // the ribs showing
  for (let i = 0; i < 3; i++) { c.moveTo(-1.6 + i * 2.1, -29.4 + y); c.lineTo(-0.7 + i * 2.1, -27.6 + y); c.lineTo(-1.3 + i * 2.1, -25.8 + y); }
  c.stroke();
  c.strokeStyle = WLF.stitch; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-17.2, -29.6 + y); c.lineTo(-12, -29.2 + y);   // stitches across the patch
  c.moveTo(-15.8, -30.8 + y); c.lineTo(-15.6, -28.2 + y); c.moveTo(-13.6, -30.6 + y); c.lineTo(-13.4, -28 + y); c.stroke();
}
function wlfHaunch(c, x, y, k, fl) {   // the near haunch with a green rotten patch stitched up
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, x, y, 6.2, 7.4, 0.3); c.fill();
  if (fl) return;
  c.fillStyle = WLF.rot; c.beginPath(); hmnEll(c, x - 0.6, y - 1.8, 2.6, 2, 0.4); c.fill();
  c.strokeStyle = WLF.stitch; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x - 3.2, y - 1.8); c.lineTo(x + 2, y - 1.8);
  c.moveTo(x - 1.8, y - 3); c.lineTo(x - 1.6, y - 0.6); c.moveTo(x + 0.4, y - 3); c.lineTo(x + 0.6, y - 0.6); c.stroke();
}
function wlfRuff(c, x, y, a, k, C, fl) {   // the shaggy ruff round its neck (a dark edge, then the fur)
  c.fillStyle = fl ? '#ffffff' : C.deep; c.beginPath(); shagPath(c, x, y, 7.2, 9.4, 9, a, 0.22); c.fill();
  c.fillStyle = k.fur; c.beginPath(); shagPath(c, x + 0.5, y - 0.5, 6.1, 8.3, 9, a, 0.19); c.fill();
}
function wlfStand(c, z, k, C, fl, air, atk) {   // running (or leaping: air): legs, tail, body, ruff and head
  const t = z.walkT * 0.95 + (z.phase || 0), bob = air ? 0 : 0.9 - Math.abs(Math.sin(t)) * 1.8, sy = -24.5 + bob, hy = -25.5 + bob;
  c.save(); c.translate(atk * 2.6, 0);
  if (air) {
    wlfLeg(0, -14, hy, -31, hy + 12, 15, 14, 1); wlfLeg(6, 9, sy, 26, sy + 12, 16, 9, -1);
    wlfLeg(12, -12, hy, -29, hy + 15, 15, 14, 1); wlfLeg(18, 12, sy, 30, sy + 8, 16, 9, -1);
  } else {
    for (let i = 0; i < 4; i++) {
      const front = i & 1, x = WLF_LX[i], p = t + WLF_LP[i], lift = Math.max(0, Math.cos(p));
      wlfLeg(i * 6, x, front ? sy : hy, x + (front ? 3 : 1) + Math.sin(p) * 10 + atk * 2, -lift * (front ? 8 : 6.5), front ? 16 : 15, front ? 9 : 14, front ? -1 : 1);
    }
  }
  wlfFar(c, k.dark);   // the far legs
  wlfTail(c, -19, -30.4 + bob, air ? 0.02 : 0.3 + Math.sin(t) * 0.12, k, C, fl);
  wlfBody(c, k, C, fl, bob);
  wlfLegs(c, 12, 18, 4.8, 3.2, k.fur);   // the near legs
  wlfRuff(c, 15, -31 + bob, 0.35, k, C, fl);
  c.save(); c.translate(21.5 + atk * 3.4, -35 + bob + atk * 2.6); c.rotate(-0.08 + atk * 0.32 + (air ? 0.08 : Math.sin(t * 2) * 0.03));
  wlfHead(c, z, k, C, fl, atk, false);
  c.restore();
  c.restore();
}
function wlfHowl(c, z, k, C, fl) {   // sitting back on its haunches, head thrown up, howling
  const ph = z.phase || 0, open = 0.75 + Math.sin(G.t * 9 + ph) * 0.08;
  wlfTail(c, -15, -6, -0.06, k, C, fl);
  c.strokeStyle = k.dark; c.lineWidth = 4; c.beginPath(); c.moveTo(6, -21); c.lineTo(7.4, -10); c.lineTo(8.2, -1.6); c.stroke();   // the far front leg
  c.fillStyle = k.dark; c.beginPath(); hmnEll(c, 9.6, -1.4, 2.7, 1.5, 0); hmnEll(c, -0.6, -1.5, 3.4, 1.6, 0); c.fill();   // its paw and the far back foot
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, -9, -10, 10, 8.6, 0); hmnEll(c, -1, -17.5, 12.4, 7.4, -0.85); hmnEll(c, 7, -24, 8, 8.6, 0); c.fill();
  c.fillStyle = k.two; c.beginPath(); hmnEll(c, 10.4, -19, 4, 6.4, 0.25); c.fill();
  c.fillStyle = k.dark; c.beginPath(); shagPath(c, -6.6, -20.6, 12.4, 2.6, 9, -0.88, 0.45); c.fill();
  c.strokeStyle = k.fur; c.lineWidth = 3.4; c.beginPath(); c.moveTo(-4, -3); c.lineTo(3, -1.8); c.stroke();   // the near back foot along the ground
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 4.4, -1.5, 2.7, 1.5, 0); c.fill();
  wlfHaunch(c, -7.6, -9.6, k, fl);
  for (const [col, w] of [[fl ? '#ffffff' : C.deep, 6], [k.fur, 4.4]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(10, -21); c.lineTo(11.4, -10); c.lineTo(12.2, -1.8); c.stroke(); }   // the near front leg
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 13.6, -1.4, 2.7, 1.5, 0); c.fill();
  wlfRuff(c, 11, -30, -0.3, k, C, fl);
  c.save(); c.translate(14, -37.5); c.rotate(-1.12); wlfHead(c, z, k, C, fl, open, false); c.restore();
  if (fl) return;
  const ga = c.globalAlpha; c.strokeStyle = WLF.howl; c.lineWidth = 1.4;   // rings of sound
  for (let i = 0; i < 3; i++) {
    const u = (G.t * 1.4 + i / 3 + ph) % 1, r = 3 + u * 11;
    c.globalAlpha = ga * (1 - u); c.beginPath(); c.arc(20.6, -48.8, r, -1.12 - 0.55, -1.12 + 0.55); c.stroke();
  }
  c.globalAlpha = ga;
}
function wlfDead(c, z, k, C, fl) {   // sprawled flat on its side, legs stiff
  wlfTail(c, -18.6, -8.4, -0.05, k, C, fl);
  c.strokeStyle = k.dark; c.lineWidth = 3.6; c.beginPath(); c.moveTo(6, -6.4); c.lineTo(20, -10.4); c.moveTo(-13, -6.4); c.lineTo(-27, -9.6); c.stroke();   // the far legs
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 6, -9, 10.6, 7.4, 0.04); hmnEll(c, -4, -8.8, 12.4, 5.8, 0); hmnEll(c, -14, -9, 8.4, 6.8, 0); c.fill();
  c.fillStyle = k.two; c.beginPath(); hmnEll(c, 3, -3.4, 11, 1.8, 0); c.fill();
  c.fillStyle = k.dark; c.beginPath(); shagPath(c, -3, -14.4, 13.6, 2.6, 9, 0, 0.45); c.fill();
  if (!fl) {
    c.fillStyle = WLF.rot; c.beginPath(); hmnEll(c, 0, -9.4, 4.4, 2.9, 0); c.fill();
    c.fillStyle = WLF.hole; c.beginPath(); hmnEll(c, 0.1, -9.3, 3.4, 2.1, 0); c.fill();
    c.strokeStyle = WLF.bone; c.lineWidth = 0.9; c.beginPath(); for (let i = 0; i < 3; i++) { c.moveTo(-2 + i * 2.1, -11.2); c.quadraticCurveTo(-1 + i * 2.1, -9.4, -1.7 + i * 2.1, -7.6); } c.stroke();
  }
  for (const [col, w] of [[fl ? '#ffffff' : C.deep, 5.6], [k.fur, 4]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(9, -5); c.lineTo(23, -2.6); c.moveTo(-11, -5); c.lineTo(-27, -2.4); c.stroke(); }   // the near legs, stiff
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 24.4, -2.4, 2.7, 1.5, 0); hmnEll(c, -28.4, -2.2, 2.7, 1.5, 0); c.fill();
  wlfHaunch(c, -13, -8, k, fl);
  wlfRuff(c, 15, -9.4, 0.15, k, C, fl);
  c.save(); c.translate(22.4, -7.6); c.rotate(0.22); wlfHead(c, z, k, C, fl, 0.4, true); c.restore();
}
function drawZombieWolf(c, z, k, atk) {
  const fl = k.fl, C = wlfCols(z.skin);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (z.dead) wlfDead(c, z, k, C, fl);
  else if (!z.onGround) {   // leaping: stretched out, nose up going up and down coming down
    const vy = Number.isFinite(z.vy) ? z.vy : 0;
    c.save(); c.translate(0, -26); c.rotate(clamp(vy / 650, -0.5, 0.5)); c.scale(1.05, 0.96); c.translate(0, 26);
    wlfStand(c, z, k, C, fl, true, atk);
    c.restore();
  } else if (z.pose === 1) wlfHowl(c, z, k, C, fl);
  else wlfStand(c, z, k, C, fl, false, atk);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Zombie Hamster (body 'hamster', BASE_H 18, about 26 wide): a tiny round zombie hamster: golden fur (k.fur) with a
// darker back, a white tummy and big puffy cheeks (k.two), little round ears, a pink nose and whiskers, two yellow buck
// teeth, a green rotten patch stitched up on its back, and a glowing eye (z.eye).
//   pose 0 = scurrying: the round body bouncing along on a blur of four stubby legs (from z.walkT).
//   atk = a nip: the head darts forward, the mouth opens.
//   Dead: belly up, little pink feet in the air, X eye, tongue out. (Leave 'hamster' out of drawAnimal's tipping over.)
const HMS = { ear: '#e89a98', nose: '#e8788a', tooth: '#f4e2a0', mouth: '#2a0f12', foot: '#eaaaa4', rot: '#94b07a', stitch: '#3a2228', tongue: '#d8607a', whisk: 'rgba(60,40,30,0.55)' };
const HMS_COLS = {};
const hmsCols = skin => HMS_COLS[skin] || (HMS_COLS[skin] = { back: shade(skin, -0.16), deep: shade(skin, -0.42) });
const HMS_LEGS = [-6.4, 0, 6, 2.4, -3.8, 1.2, 8.6, 3.6];   // [x, phase] for the far back, far front, near back and near front legs
function hmsLegs(c, i, t, dead, col, fl) {   // two little legs (i: 0 = the far ones, 4 = the near ones) and their pink feet
  c.strokeStyle = col; c.lineWidth = 2.6; c.beginPath();
  for (let j = i; j < i + 4; j += 2) {
    const x = HMS_LEGS[j], p = t + HMS_LEGS[j + 1], s = dead ? (j & 2 ? 0.5 : -0.5) : Math.sin(p), up = dead ? -1.4 : Math.max(0, Math.cos(p)) * 1.5;
    c.moveTo(x, -3.6); c.lineTo(x + s * 2, -1.3 - up);
  }
  c.stroke();
  c.fillStyle = fl ? '#ffffff' : HMS.foot; c.beginPath();
  for (let j = i; j < i + 4; j += 2) { const p = t + HMS_LEGS[j + 1], s = dead ? (j & 2 ? 0.5 : -0.5) : Math.sin(p), up = dead ? -1.4 : Math.max(0, Math.cos(p)) * 1.5; hmnEll(c, HMS_LEGS[j] + s * 2 + 0.7, -0.9 - up, 1.7, 1, 0); }
  c.fill();
}
function drawZombieHamster(c, z, k, atk) {
  const fl = k.fl, W = fl ? '#ffffff' : '', C = hmsCols(z.skin), dead = z.dead, t = dead ? 0 : z.walkT * 2.3 + (z.phase || 0);
  c.save(); c.lineCap = 'round';
  if (dead) { c.translate(0, -17.8); c.scale(1, -1); }   // belly up: the whole hamster upside down, feet in the air
  else c.translate(0, -Math.abs(Math.sin(t)) * 0.9);   // bouncing along
  hmsLegs(c, 0, t, dead, k.dark, fl);
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, -1.2, -9.6, 11, 7.8, 0); c.fill();   // the round body
  c.fillStyle = W || C.back; c.beginPath(); hmnEll(c, -2.8, -14.2, 8, 2.8, -0.08); c.fill();   // a darker back
  c.fillStyle = k.two; c.beginPath(); hmnEll(c, 1, -4.8, 9, 3.2, 0); c.fill();   // the white tummy
  if (!fl) {   // a rotten patch on its back, stitched up
    c.fillStyle = HMS.rot; c.beginPath(); hmnEll(c, -5.6, -12.2, 2.8, 1.9, 0.2); c.fill();
    c.strokeStyle = HMS.stitch; c.lineWidth = 0.55; c.beginPath(); c.moveTo(-8.4, -12.6); c.lineTo(-2.8, -11.6);
    c.moveTo(-7, -13.8); c.lineTo(-6.6, -11); c.moveTo(-5.2, -13.4); c.lineTo(-4.8, -10.8); c.stroke();
  }
  hmsLegs(c, 4, t, dead, k.fur, fl);
  c.save(); c.translate(atk * 1.7, atk * 0.4);   // the head (it darts forward on a nip)
  circle(c, 3.6, -16.4, 2.1, W || C.deep);   // the far ear
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 7.4, -10.8, 6, 5.6, 0); c.fill();
  circle(c, 5.8, -16.4, 2.4, k.fur); if (!fl) circle(c, 5.9, -16.3, 1.3, HMS.ear);   // the near ear
  c.fillStyle = k.two; c.beginPath(); hmnEll(c, 9.4, -8, 4.4, 3.8, 0); c.fill();   // a puffy cheek
  if (atk > 0.08) { c.fillStyle = W || HMS.mouth; c.beginPath(); hmnEll(c, 11.6, -7.4, 1.6, 0.6 + atk * 1.3, 0); c.fill(); }
  c.fillStyle = W || HMS.tooth; c.fillRect(11.3, -8.2, 0.8, 2 + atk * 0.5); c.fillRect(12.3, -8.2, 0.8, 1.8 + atk * 0.5);   // buck teeth
  circle(c, 13, -9.8, 1.05, W || HMS.nose);
  if (!fl) { c.strokeStyle = HMS.whisk; c.lineWidth = 0.4; c.beginPath(); c.moveTo(12, -9.4); c.lineTo(15.8, -10.6); c.moveTo(12, -8.8); c.lineTo(15.8, -8.2); c.stroke(); }
  if (dead) fillRR(c, 11.8, -7.8, 3.2, 1.5, 0.7, W || HMS.tongue);   // tongue out
  zEye(c, 9.2, -12, 1.3, z.eye, dead);
  c.restore();
  c.restore(); c.lineCap = 'butt';
}

// The Zombie Guinea Pig (body 'gpig', BASE_H 24, about 36 wide): a chubby potato of a zombie guinea pig, tricolour like a
// real one: its fur (k.fur: ginger, black or cream), a white band round its middle and a white blaze down its nose (k.two),
// and patches of a third colour (black on a ginger or cream one, ginger on a black one: GPG_THIRD); a messy rosette tuft
// sticking up on its back, little round petal ears (one bitten), tiny legs, no tail, yellow buck teeth, a stitched rotten
// patch and a glowing eye (z.eye).
//   pose 0 = a fast bouncy waddle (they come in a STAMPEDE): the body bobs and rocks, the tiny legs a blur (z.walkT).
//   atk = a nip: the head darts forward, the mouth opens.
//   Dead: flopped over on its side, flattened, stiff little legs sticking out, X eye, tongue out. (Leave 'gpig' out of
//   drawAnimal's tipping over.)
const GPG = { ear: '#c88078', earIn: '#e8a8a0', nose: '#4a3434', tooth: '#f2e2a8', mouth: '#2a0f12', foot: '#dcaaa2', rot: '#94b07a', stitch: '#2a1a1e',
  tongue: '#d8607a', whisk: 'rgba(40,30,30,0.5)' };
const GPG_THIRD = { '#c8783a': '#2e2626', '#3a3030': '#c8783a', '#d8b890': '#2e2626' };
const GPG_COLS = {};
const gpgCols = skin => GPG_COLS[skin] || (GPG_COLS[skin] = { third: GPG_THIRD[skin] || shade(skin, -0.6), deep: shade(skin, -0.4) });
const GPG_TUFT = [-8.2, -18.4, -8.6, -22.6, -6.2, -20.2, -5.4, -24.6, -3.4, -20.6, -1.2, -24, 0, -20, 2.6, -22.2, 2.2, -18];   // the rosette's spikes
const GPG_LEGS = [-9.4, 0, 8.4, 2.6, -6.6, 1.3, 11.2, 4];   // [x, phase] far back, far front, near back, near front
function gpgLegs(c, i, t, dead, col, fl) {   // two tiny legs (i: 0 far, 4 near) with pinkish feet
  c.strokeStyle = col; c.lineWidth = 2.8; c.beginPath();
  for (let j = i; j < i + 4; j += 2) {
    const x = GPG_LEGS[j], p = t + GPG_LEGS[j + 1];
    if (dead) { c.moveTo(x, -4); c.lineTo(x + (j & 2 ? 4.4 : -4.4), -2.4); }
    else { c.moveTo(x, -3.6); c.lineTo(x + Math.sin(p) * 2.2, -1.3 - Math.max(0, Math.cos(p)) * 1.8); }
  }
  c.stroke();
  c.fillStyle = fl ? '#ffffff' : GPG.foot; c.beginPath();
  for (let j = i; j < i + 4; j += 2) {
    const x = GPG_LEGS[j], p = t + GPG_LEGS[j + 1];
    if (dead) hmnEll(c, x + (j & 2 ? 5.4 : -5.4), -2.2, 1.4, 1.2, 0);
    else hmnEll(c, x + Math.sin(p) * 2.2 + 0.7, -0.9 - Math.max(0, Math.cos(p)) * 1.8, 1.8, 1, 0);
  }
  c.fill();
}
function drawZombieGuineaPig(c, z, k, atk) {
  const fl = k.fl, W = fl ? '#ffffff' : '', C = gpgCols(z.skin), dead = z.dead, t = dead ? 0 : z.walkT * 1.9 + (z.phase || 0);
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (dead) { c.translate(0, -1); c.scale(1.04, 0.74); }   // flopped over, squashed flat
  else { c.translate(0, -Math.abs(Math.sin(t)) * 2.1 - 10); c.rotate(Math.sin(t) * 0.05); c.translate(0, 10); }   // a bouncy waddle, rocking
  gpgLegs(c, 0, t, dead, k.dark, fl);
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, -1.6, -11.6, 15.6, 9.8, -0.03); c.fill();   // the potato
  c.fillStyle = W || C.third; c.beginPath(); hmnEll(c, -10.2, -13, 5.4, 6.6, 0.3); c.fill();   // a patch on its rump
  c.fillStyle = k.two; c.beginPath(); hmnEll(c, 3.2, -11.6, 3.8, 9.3, 0.12); c.fill();   // a white band round its middle
  poly(c, GPG_TUFT, k.fur);   // the messy rosette
  if (!fl) {
    c.strokeStyle = C.deep; c.lineWidth = 0.7; c.beginPath(); c.arc(-3.2, -19, 2.2, 0.3, 3.6); c.moveTo(-12.6, -16.4); c.lineTo(-14.6, -18.4); c.moveTo(-11, -17.6); c.lineTo(-12.2, -20); c.stroke();   // a swirl, scruffy hairs
    c.fillStyle = 'rgba(0,0,0,0.13)'; c.beginPath(); hmnEll(c, -1.6, -3.4, 12.6, 2.2, 0); c.fill();   // shade under its tummy
    c.fillStyle = GPG.rot; c.beginPath(); hmnEll(c, -4.8, -7.6, 2.8, 2, -0.2); c.fill();   // a rotten patch, stitched
    c.strokeStyle = GPG.stitch; c.lineWidth = 0.55; c.beginPath(); c.moveTo(-7.8, -7.2); c.lineTo(-1.8, -8);
    c.moveTo(-6.2, -8.8); c.lineTo(-6, -6.2); c.moveTo(-4.2, -9); c.lineTo(-3.9, -6.4); c.stroke();
  }
  gpgLegs(c, 4, t, dead, k.fur, fl);
  c.save(); c.translate(atk * 2.2, atk * 0.5);   // the head (it darts forward on a nip)
  c.fillStyle = W || C.deep; c.beginPath(); hmnEll(c, 7.6, -18.2, 2.4, 1.6, -0.6); c.fill();   // the far ear
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 10.8, -12.8, 7.2, 6.8, 0.1); c.fill();
  c.fillStyle = W || C.third; c.beginPath(); hmnEll(c, 11.8, -15, 4.2, 3.6, 0.2); c.fill();   // a patch round its eye
  c.fillStyle = k.two; c.beginPath(); hmnEll(c, 15.4, -12.6, 1.9, 4.4, -0.75); hmnEll(c, 16, -9.4, 2.8, 2.4, 0); c.fill();   // the white blaze and muzzle
  c.fillStyle = W || GPG.ear; c.beginPath(); c.moveTo(7.4, -17.4); c.quadraticCurveTo(8.6, -21.4, 11.4, -19.4); c.lineTo(10.6, -18.6); c.lineTo(11.6, -17.8); c.quadraticCurveTo(10, -16.6, 7.4, -17.4); c.fill();   // the near ear (bitten)
  if (!fl) { c.fillStyle = GPG.earIn; c.beginPath(); hmnEll(c, 9, -18.4, 1.2, 0.8, -0.5); c.fill(); }
  if (atk > 0.08) { c.fillStyle = W || GPG.mouth; c.beginPath(); hmnEll(c, 16.4, -7.6, 1.7, 0.6 + atk * 1.4, 0); c.fill(); }
  c.fillStyle = W || GPG.tooth; c.fillRect(16, -8.6, 0.9, 2.1 + atk * 0.5); c.fillRect(17, -8.6, 0.9, 1.9 + atk * 0.5);   // buck teeth
  c.fillStyle = W || GPG.nose; c.beginPath(); hmnEll(c, 17.9, -11, 0.95, 0.8, 0); c.fill();
  if (!fl) { c.strokeStyle = GPG.whisk; c.lineWidth = 0.4; c.beginPath(); c.moveTo(16.8, -10.2); c.lineTo(21, -11.4); c.moveTo(16.8, -9.6); c.lineTo(21, -9); c.stroke(); }
  if (dead) fillRR(c, 16.2, -6.8, 1.7, 3.2, 0.8, W || GPG.tongue);
  zEye(c, 13, -14.4, 1.45, z.eye, dead);
  c.restore();
  c.restore(); c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Hamster King (body 'hamking', BASE_H 120, about 120 wide; a BOSS): a big fat golden zombie hamster (k.fur) with a gold
// crown, a little red royal cape (k.two) with an ermine collar, puffy cheeks, big yellow buck teeth, red eyes (z.eye) under
// angry brows and a stitched rotten patch, rolling at you inside a giant clear plastic HAMSTER BALL.
//   While z.shield > 0 he's IN THE BALL (radius 58 x the size, its middle at (0, -58), sitting on y 0): the clear ball with
//     its round lid, a ring of vent slots and three seams, turning as it rolls (z.x), with him inside on all fours running
//     like in a wheel (legs a blur, crown bobbing, cape flying). The ball's tint is drawn first, then him, then its front
//     (vents, seams, rim, shine), so he's inside it. CRACKS as it's damaged (q = z.shield / z.maxShield): below 0.66 a
//     crack in from the rim, below 0.33 a big spidery one too (they turn with the ball).
//     pose 1 = the WIND-UP before a charge: the ball rocks back and shakes, he digs in, legs scrabbling, dust kicked up.
//     pose 2 = CHARGING: rolling fast, speed lines behind the ball, him flat out.
//   z.shield <= 0 = the ball has CRACKED OPEN: the Hamster King on foot (about 100 tall with his crown), up on his hind legs,
//     cheeks stuffed, angry, his crown crooked, cape flapping, waddling (pose 0, z.walkT); atk = he lunges and bites.
//   Dead: on his back, feet in the air, X eyes, tongue out, his crown fallen off beside him. (Leave 'hamking' out of
//   drawAnimal's tipping over.)
const HMK = { gold: '#f4c430', goldDk: '#a8780e', goldLt: '#fff2a8', gem: '#e8283a', gem2: '#2a8ae8', belly: '#f6e6c8', ear: '#e89a98', nose: '#e8788a',
  tooth: '#f4e2a0', mouth: '#2a0f12', foot: '#eaaaa4', footDk: '#c88a86', rot: '#94b07a', stitch: '#3a2228', tongue: '#d8607a', ermine: '#f6f2ea', spot: '#1a1418',
  brow: '#3a2210', whisk: 'rgba(60,40,30,0.55)', glass: 'rgba(200,232,255,0.16)', glassDk: 'rgba(110,160,200,0.2)', rim: 'rgba(230,248,255,0.9)',
  rimDk: 'rgba(60,110,150,0.6)', vent: 'rgba(60,110,150,0.45)', shine: 'rgba(255,255,255,0.75)', crack: 'rgba(255,255,255,0.95)', crackDk: 'rgba(20,50,80,0.75)',
  speed: 'rgba(255,255,255,0.55)', dust: 'rgba(190,170,130,0.5)' };
const HMK_COLS = {};
const hmkCols = (skin, two) => HMK_COLS[skin + two] || (HMK_COLS[skin + two] = { deep: shade(skin, -0.45), back: shade(skin, -0.16), capeDk: shade(two, -0.4), capeLt: shade(two, 0.3) });
const HMK_R = 58;
const HMK_CRACK1 = [53, -20, 42, -15, 37, -21, 27, -12, 20, -14, 12, -4];   // a crack in from the rim (in the ball, before it turns)
const HMK_CRACK2 = [[-14, 18, -28, 9, -38, 15, -54, 6], [-14, 18, -22, 33, -18, 43, -25, 53], [-14, 18, -2, 29, 7, 27, 16, 41], [-14, 18, -7, 6, 3, 3, 7, -10],
  [-28, 9, -31, -5, -43, -13], [-22, 33, -37, 36, -45, 30], [-2, 29, -2, 40]];   // a big spidery one
function hmkLine(c, P, i = 0) { c.moveTo(P[i], P[i + 1]); for (let j = i + 2; j < P.length; j += 2) c.lineTo(P[j], P[j + 1]); }
function hmkCrown(c, x, y, a, s, fl) {   // a gold crown, its band's bottom middle at (x, y), turned a, s big (shared with the Guinea Pig King)
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  poly(c, [-9, 0, 9, 0, 10, -8.4, 6, -4.6, 4.6, -11, 1.6, -5.2, 0, -12.8, -1.6, -5.2, -4.6, -11, -6, -4.6, -10, -8.4], fl ? '#ffffff' : HMK.gold);
  if (!fl) {
    c.fillStyle = HMK.goldDk; c.fillRect(-9, -2.4, 18, 2.4);   // the band's shade
    c.fillStyle = HMK.goldLt; c.beginPath(); for (const [px, py] of [[-10, -8.4], [-4.6, -11], [0, -12.8], [4.6, -11], [10, -8.4]]) hmnEll(c, px, py, 1.3, 1.3, 0); c.fill();   // balls on its points
    circle(c, 0, -4.6, 1.8, HMK.gem); circle(c, -5.2, -3.6, 1.3, HMK.gem2); circle(c, 5.2, -3.6, 1.3, HMK.gem2);
    c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(-0.9, -5.6, 0.8, 0.8);
  }
  c.restore();
}
function hmkEar(c, x, y, r, k, C, fl, near) {   // a round ear (the near one pink inside)
  circle(c, x, y, r, near ? k.fur : (fl ? '#ffffff' : C.deep));
  if (near && !fl) circle(c, x + r * 0.08, y + r * 0.08, r * 0.58, HMK.ear);
}
function hmkRunner(c, z, k, C, fl, wind, charge, atk) {   // the king inside the ball on all fours, running like in a wheel (feet on y 0)
  const W = fl ? '#ffffff' : '', ph = z.phase || 0, t = wind ? G.t * 22 + ph : z.walkT * (charge ? 1.6 : 1.15) + ph;
  const bob = -Math.abs(Math.sin(t)) * 2.4, f1 = Math.sin(G.t * 10 + ph) * (charge ? 3.6 : 2.2), f2 = Math.sin(G.t * 10 + ph + 1.4) * (charge ? 4.6 : 2.8);
  c.save(); c.rotate(charge ? 0.12 : wind ? 0.2 : 0.04); c.translate(-3, bob);
  const legs = (xs, col) => {   // two stubby legs, a blur when running
    c.strokeStyle = col; c.lineWidth = 7; c.beginPath();
    for (let i = 0; i < 2; i++) { const p = t + i * Math.PI + (xs[0] > 0 ? 1.4 : 0), x = xs[i]; c.moveTo(x, -16); c.lineTo(x + Math.sin(p) * 7, -3.4 - Math.max(0, Math.cos(p)) * 4.4); }
    c.stroke();
    c.fillStyle = col === k.fur ? (W || HMK.foot) : (W || HMK.footDk); c.beginPath();
    for (let i = 0; i < 2; i++) { const p = t + i * Math.PI + (xs[0] > 0 ? 1.4 : 0); hmnEll(c, xs[i] + Math.sin(p) * 7 + 2, -2.4 - Math.max(0, Math.cos(p)) * 4.4, 4, 2.2, 0); }
    c.fill();
  };
  legs([-19, 12], k.dark);
  // the cape flying out behind
  c.fillStyle = W || C.capeDk; c.beginPath(); c.moveTo(6, -44); c.quadraticCurveTo(-22, -50, -36, -40); c.lineTo(-52 - (charge ? 8 : 0), -36 + f2); c.lineTo(-40, -26 + f1); c.closePath(); c.fill();
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, -4, -26, 28, 19.5, -0.08); c.fill();   // the fat body
  c.fillStyle = W || HMK.belly; c.beginPath(); hmnEll(c, 4, -13, 21, 7.4, -0.05); c.fill();
  if (!fl) {   // a rotten patch on his hip, stitched up
    c.fillStyle = HMK.rot; c.beginPath(); hmnEll(c, -20, -22, 5.6, 4, 0.3); c.fill();
    c.strokeStyle = HMK.stitch; c.lineWidth = 1; c.beginPath(); c.moveTo(-26, -24.4); c.lineTo(-14.6, -19.6);
    for (let i = 0; i < 3; i++) { c.moveTo(-23.4 + i * 3.4, -25.6 + i * 1.3); c.lineTo(-21.6 + i * 3.4, -19.6 + i * 1.3); } c.stroke();
  }
  c.fillStyle = k.two; c.beginPath(); c.moveTo(14, -42); c.quadraticCurveTo(4, -50, -14, -46.6); c.quadraticCurveTo(-30, -43, -40, -34 + f1 * 0.4);
  c.lineTo(-50 - (charge ? 10 : 0), -27 + f2); c.lineTo(-40, -22 + f1); c.quadraticCurveTo(-30, -30, -18, -32); c.quadraticCurveTo(0, -33, 12, -34); c.closePath(); c.fill();   // the cape over his back
  legs([-14, 17], k.fur);
  // the head: ears, a round head, a stuffed cheek, the crown
  hmkEar(c, 10, -46.5, 5.2, k, C, fl, false);
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 22, -33, 15, 13.6, 0.1); c.fill();
  hmkEar(c, 15.6, -47.4, 6, k, C, fl, true);
  c.fillStyle = W || HMK.belly; c.beginPath(); hmnEll(c, 28.6, -26, 9.4, 7.6, 0); c.fill();
  hmkFace(c, z, fl, 26.6, -36.4, 36.6, -31.4, 33, -26, atk, false, 1);
  c.strokeStyle = W || HMK.ermine; c.lineWidth = 4.6; c.beginPath(); c.moveTo(7.6, -46); c.quadraticCurveTo(12.6, -37, 9.6, -26.6); c.stroke();   // the ermine collar
  if (!fl) { c.fillStyle = HMK.spot; c.beginPath(); hmnEll(c, 9.8, -41, 0.8, 1.3, 0.3); hmnEll(c, 10.8, -32.4, 0.8, 1.3, -0.2); c.fill(); }
  hmkCrown(c, 19, -45.6 - Math.abs(Math.cos(t)) * 1.6, 0.12, 1.15, fl);
  c.restore();
}
function hmkFace(c, z, fl, ex, ey, nx, ny, tx, ty, open, dead, s) {   // eye at (ex, ey), nose at (nx, ny), teeth below (tx, ty); s = size
  const W = fl ? '#ffffff' : '';
  if (open > 0.06) { c.fillStyle = W || HMK.mouth; c.beginPath(); hmnEll(c, tx + 1.6 * s, ty + 2.6 * s, 3.4 * s, (1 + open * 3.6) * s, 0); c.fill(); }
  c.fillStyle = W || HMK.tooth; c.fillRect(tx, ty, 2.2 * s, (4.4 + open * 1.4) * s); c.fillRect(tx + 2.5 * s, ty - 0.2 * s, 2.1 * s, (4.1 + open * 1.4) * s);   // big buck teeth
  if (dead) fillRR(c, tx + 3.6 * s, ty + 2.6 * s, 3 * s, 5 * s, 1.5 * s, W || HMK.tongue);
  circle(c, nx, ny, 2.2 * s, W || HMK.nose);
  if (!fl) {
    c.strokeStyle = HMK.whisk; c.lineWidth = 0.7 * s; c.beginPath(); c.moveTo(nx - 2 * s, ny + 2 * s); c.lineTo(nx + 8 * s, ny - 0.6 * s); c.moveTo(nx - 2 * s, ny + 3 * s); c.lineTo(nx + 8 * s, ny + 4.4 * s); c.stroke();
    if (!dead) { c.strokeStyle = HMK.brow; c.lineWidth = 2.4 * s; c.beginPath(); c.moveTo(ex - 4.6 * s, ey - 5.2 * s); c.lineTo(ex + 3.6 * s, ey - 2.2 * s); c.stroke(); }   // an angry brow
  }
  zEye(c, ex, ey, 2.4 * s, z.eye, dead);
}
function hmkBall(c, z, k, C, fl, atk) {
  const R = HMK_R, sz = (z.h || 120) / 120, wind = z.pose === 1, charge = z.pose === 2, ph = z.phase || 0;
  const q = z.maxShield ? clamp(z.shield / z.maxShield, 0, 1) : 1;
  const shake = wind ? Math.sin(G.t * 26 + ph) : 0, rock = wind ? -0.14 + shake * 0.04 : 0;
  const roll = (z.x || 0) * (z.facing || 1) / (R * sz) + rock, bx = wind ? -3 + shake * 1.2 : 0;
  if (!fl && (charge || wind)) {
    const ga = c.globalAlpha;
    if (charge) {   // speed lines streaming off behind it
      c.strokeStyle = HMK.speed; c.lineWidth = 2.6; c.beginPath();
      for (let i = 0; i < 5; i++) { const dy = (i - 2) * 21, u = (G.t * 3.2 + i * 0.37 + ph) % 1, x0 = -Math.sqrt(R * R - dy * dy) - 8 - u * 22; c.moveTo(x0, -R + dy); c.lineTo(x0 - 16 - (i & 1) * 12, -R + dy); }
      c.stroke();
    } else {   // dust kicked up behind as it digs in
      c.fillStyle = HMK.dust;
      for (let i = 0; i < 3; i++) { const u = (G.t * 2.4 + i / 3 + ph) % 1; c.globalAlpha = ga * (1 - u); c.beginPath(); c.arc(-30 - u * 26 - i * 4, -5 - u * 16, 4 + u * 7, 0, Math.PI * 2); c.fill(); }
      c.globalAlpha = ga;
    }
  }
  c.save(); c.translate(bx, -R);
  c.fillStyle = fl ? 'rgba(255,255,255,0.55)' : HMK.glass; c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.fill();   // the clear plastic
  if (!fl) { c.fillStyle = HMK.glassDk; c.beginPath(); c.arc(0, 0, R, -0.5, 2.4); c.arc(7, -7, R - 3, 2.4, -0.5, true); c.closePath(); c.fill(); }   // its shady side
  c.save(); c.beginPath(); c.arc(0, 0, R - 2.5, 0, Math.PI * 2); c.clip();   // the king inside (bigger than life), on the ball's floor
  c.translate(0, R - 3); c.scale(1.3, 1.3); hmkRunner(c, z, k, C, fl, wind, charge, atk); c.restore();
  c.save(); c.rotate(roll);   // the front of the ball, turning as it rolls: vent slots, the lid, seams, holes, cracks
  c.strokeStyle = fl ? '#ffffff' : HMK.vent; c.lineWidth = 3.4; c.beginPath();
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + 0.26, ca = Math.cos(a), sa = Math.sin(a); c.moveTo(ca * 33, sa * 33); c.lineTo(ca * 44, sa * 44); }
  c.stroke();
  c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 24, 0, Math.PI * 2);
  for (let i = 0; i < 3; i++) { const a = i * 2.094, ca = Math.cos(a), sa = Math.sin(a); c.moveTo(ca * 48, sa * 48); c.lineTo(ca * (R - 1.5), sa * (R - 1.5)); }
  c.stroke();
  c.fillStyle = fl ? '#ffffff' : HMK.vent; c.beginPath();
  for (let i = 0; i < 6; i++) { const a = i * 1.047; hmnEll(c, Math.cos(a) * 13, Math.sin(a) * 13, 2.2, 2.2, 0); }
  hmnEll(c, 0, 0, 3, 3, 0); hmnEll(c, 24, 0, 3.4, 4.4, 0); hmnEll(c, -24, 0, 3.4, 4.4, 0);   // the lid's middle and its two grips
  c.fill();
  if (q < 0.66 && !fl) {
    for (const [col, w] of [[HMK.crackDk, 2.8], [HMK.crack, 1.3]]) {
      c.strokeStyle = col; c.lineWidth = w; c.beginPath(); hmkLine(c, HMK_CRACK1);
      if (q < 0.33) for (const P of HMK_CRACK2) hmkLine(c, P);
      c.stroke();
    }
  }
  c.restore();
  c.strokeStyle = fl ? '#ffffff' : HMK.rimDk; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, R - 1.5, 0, Math.PI * 2); c.stroke();   // the rim and the shine (they don't turn)
  c.strokeStyle = fl ? '#ffffff' : HMK.rim; c.lineWidth = 1.8; c.beginPath(); c.arc(0, 0, R - 2.4, 0, Math.PI * 2); c.stroke();
  if (!fl) {
    c.strokeStyle = HMK.shine; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, R - 9, 3.6, 4.45); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.arc(0, 0, R - 9, 4.62, 4.8); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.arc(0, 0, R - 7, 0.25, 1.05); c.stroke();
    c.fillStyle = HMK.shine; c.beginPath(); hmnEll(c, -19, -37, 5.4, 3, -0.6); c.fill();
  }
  c.restore();
}
function hmkFoot(c, z, k, C, fl, atk) {   // out of the ball: up on his hind legs, waddling, cheeks stuffed, crown crooked
  const W = fl ? '#ffffff' : '', ph = z.phase || 0, t = z.walkT * 1.1 + ph, s = Math.sin(t), f1 = Math.sin(G.t * 6 + ph) * 3, f2 = Math.sin(G.t * 6 + ph + 1.3) * 4.4;
  c.fillStyle = W || HMK.footDk; c.beginPath(); hmnEll(c, -9 + s * 4, -3.6 - Math.max(0, s) * 2.6, 9, 4, 0); c.fill();   // the far foot
  c.save(); c.translate(0, -Math.abs(s) * 2 - 8); c.rotate(s * 0.06 + atk * 0.1); c.translate(0, 8);   // waddling
  c.fillStyle = W || C.capeDk; c.beginPath(); c.moveTo(6, -72); c.quadraticCurveTo(-26, -74, -36, -50); c.quadraticCurveTo(-44 + f1, -30, -50 + f2, -8);
  c.lineTo(-38 + f1, -12); c.lineTo(-30, -6); c.quadraticCurveTo(-24, -40, 6, -60); c.closePath(); c.fill();   // the cape's lining, behind him
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 0, -38, 29, 35, 0); c.fill();   // the fat body
  c.fillStyle = W || HMK.belly; c.beginPath(); hmnEll(c, 7, -31, 19.5, 25, 0); c.fill();
  c.fillStyle = W || k.two; c.beginPath(); c.moveTo(8, -72); c.quadraticCurveTo(-20, -76, -30, -54); c.quadraticCurveTo(-38 + f1 * 0.6, -36, -42 + f2 * 0.8, -14);
  c.lineTo(-32 + f1 * 0.5, -18); c.lineTo(-24, -12); c.quadraticCurveTo(-24, -40, -8, -56); c.closePath(); c.fill();   // the cape
  if (!fl) {
    c.fillStyle = HMK.rot; c.beginPath(); hmnEll(c, 4, -22, 7, 5, -0.2); c.fill();   // a rotten patch on his tummy, stitched up
    c.strokeStyle = HMK.stitch; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-4, -21); c.lineTo(12, -23.6);
    for (let i = 0; i < 4; i++) { c.moveTo(-1.4 + i * 3.8, -25.6 - i * 0.6); c.lineTo(-0.6 + i * 3.8, -18.6 - i * 0.6); } c.stroke();
  }
  c.fillStyle = W || HMK.foot; c.beginPath(); hmnEll(c, 10 - s * 4, -3.6 - Math.max(0, -s) * 2.6 - 0, 9.6, 4.2, 0); c.fill();   // the near foot
  // his little arms, paws clenched (thrown forward on a bite)
  c.strokeStyle = k.dark; c.lineWidth = 7; c.beginPath(); c.moveTo(10, -56); c.lineTo(22 + atk * 5, -48 - atk * 3); c.stroke();
  c.strokeStyle = k.fur; c.beginPath(); c.moveTo(16, -54); c.lineTo(27 + atk * 6, -44 - atk * 4); c.stroke();
  c.fillStyle = W || HMK.foot; c.beginPath(); hmnEll(c, 23.4 + atk * 5, -47.6 - atk * 3, 3.4, 3, 0); hmnEll(c, 28.6 + atk * 6, -43.4 - atk * 4, 3.8, 3.4, 0); c.fill();
  c.fillStyle = W || HMK.ermine; c.beginPath(); c.moveTo(-14, -66); c.quadraticCurveTo(2, -58, 18, -66); c.lineTo(17, -60); c.quadraticCurveTo(2, -52, -13, -60); c.closePath(); c.fill();   // the ermine collar
  if (!fl) { c.fillStyle = HMK.spot; c.beginPath(); for (const x of [-8, 0, 9]) hmnEll(c, x, -60 + Math.abs(x) * 0.14, 1, 1.8, 0); c.fill(); }
  c.save(); c.translate(8 + atk * 5, -70 + atk * 2.5); c.rotate(-0.04 + atk * 0.2 + s * 0.03);   // the head
  hmkEar(c, -12, -14.4, 6, k, C, fl, false);
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 0, 0, 21, 17.5, 0.05); c.fill();
  hmkEar(c, -3, -17, 6.8, k, C, fl, true);
  c.fillStyle = W || HMK.belly; c.beginPath(); hmnEll(c, -9, 7.6, 8, 7.4, 0); hmnEll(c, 12.4, 6.4, 12.4, 10.4, 0); c.fill();   // stuffed cheeks
  hmkFace(c, z, fl, 9.4, -4, 22.6, 1.2, 17.4, 8.4, atk, false, 1.2);
  if (!fl) { c.strokeStyle = HMK.stitch; c.lineWidth = 1; c.beginPath(); c.moveTo(-10, -10); c.lineTo(-4, -2); c.moveTo(-9.4, -6); c.lineTo(-7, -7.6); c.moveTo(-7, -3.4); c.lineTo(-4.8, -5); c.stroke(); }   // a stitched scar
  hmkCrown(c, -3, -15.6, 0.34, 1.3, fl);   // crooked
  c.restore();
  c.restore();
}
function hmkDead(c, z, k, C, fl) {   // on his back, feet in the air, crown fallen off
  const W = fl ? '#ffffff' : '';
  c.fillStyle = W || k.two; c.beginPath(); hmnEll(c, -6, -6, 40, 6, 0); c.fill();   // his cape spread out under him
  c.strokeStyle = k.fur; c.lineWidth = 9; c.beginPath(); c.moveTo(-18, -34); c.lineTo(-23, -50); c.moveTo(10, -36); c.lineTo(13, -52); c.stroke();   // legs in the air
  c.fillStyle = W || HMK.foot; c.beginPath(); hmnEll(c, -23.4, -53, 5, 8, 0.25); hmnEll(c, 13.6, -55, 5, 8, -0.15); c.fill();
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, -2, -22, 38, 20, 0); c.fill();
  c.fillStyle = W || HMK.belly; c.beginPath(); hmnEll(c, -2, -30, 30, 11, 0); c.fill();   // belly up
  if (!fl) { c.fillStyle = HMK.rot; c.beginPath(); hmnEll(c, -8, -32, 6, 4, 0); c.fill(); c.strokeStyle = HMK.stitch; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-15, -32); c.lineTo(-1, -32); for (let i = 0; i < 3; i++) { c.moveTo(-12 + i * 4, -35.4); c.lineTo(-11.4 + i * 4, -28.6); } c.stroke(); }
  c.strokeStyle = k.fur; c.lineWidth = 6.4; c.beginPath(); c.moveTo(24, -30); c.lineTo(28, -42); c.stroke();   // a paw up
  c.save(); c.translate(40, -19); c.rotate(0.45);   // his head, lolling
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 0, 0, 18, 15, 0); c.fill();
  hmkEar(c, -10, 10, 5.4, k, C, fl, true);
  c.fillStyle = W || HMK.belly; c.beginPath(); hmnEll(c, 9, 5, 10, 8.4, 0); c.fill();
  hmkFace(c, z, fl, 6, -4, 18, 0, 13, 6, 0.4, true, 1.1);
  c.restore();
  hmkCrown(c, 74, -1.2, 0.42, 1.3, fl);   // his crown, fallen off beside him
}
function drawHamsterKing(c, z, k, atk) {
  const fl = k.fl, C = hmkCols(z.skin, z.shirt);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (z.dead) hmkDead(c, z, k, C, fl);
  else if ((z.shield || 0) > 0) hmkBall(c, z, k, C, fl, atk);
  else hmkFoot(c, z, k, C, fl, atk);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// The Guinea Pig King (body 'gpking', BASE_H 100, about 130 wide with his scepter; a BOSS): an enormous fat tricolour zombie
// guinea pig (k.fur ginger, with white and black patches like a real one), a big gold crown with gems (hmkCrown), a royal
// purple cape (k.two) draped over his back with folds, a white ermine trim and collar (black spots), a bitten ear, big yellow
// buck teeth, red eyes (z.eye) under an angry brow, stitched rotten patches, and a scepter that is a giant CARROT on a gold
// handle held up in his front paw.
//   pose 0 = waddling along, slow and heavy, his whole body jiggling (z.walkT); the scepter sways like a walking staff.
//   pose 1 = "WHEEK WHEEK!": he rears back, head up, mouth wide open, the carrot scepter raised high, sound lines coming out
//     of his mouth (he's calling his guinea pig stampede).
//   atk = a heavy bite and a scepter BONK: the carrot swings forward and down in front of him, the head lunges.
//   Dead: flopped on his side, flattened, stiff legs sticking out, X eyes, tongue out, the scepter dropped in front of him
//   and his crown rolled off. (Leave 'gpking' out of drawAnimal's tipping over.)
const GPK = { white: '#f0ece4', black: '#2e2626', carrot: '#f07a1a', carrotDk: '#c0560e', carrotLt: '#ffa050', leaf: '#4aa83a', leafDk: '#2e7a26',
  ermine: '#f6f2ea', spot: '#1a1418', ear: '#c88078', earIn: '#e8a8a0', nose: '#4a3434', tooth: '#f2e2a8', mouth: '#2a0f12', foot: '#dcaaa2', footDk: '#b88a84',
  rot: '#94b07a', stitch: '#2a1a1e', tongue: '#d8607a', brow: '#1a1010', whisk: 'rgba(40,30,30,0.5)', wheek: 'rgba(255,245,200,0.8)' };
const GPK_COLS = {};
const gpkCols = (skin, two) => GPK_COLS[skin + two] || (GPK_COLS[skin + two] = { deep: shade(skin, -0.4), capeDk: shade(two, -0.4), capeLt: shade(two, 0.3) });
function gpkScepter(c, x, y, a, fl) {   // the carrot scepter, gripped at (x, y), turned a from straight up
  const W = fl ? '#ffffff' : '';
  c.save(); c.translate(x, y); c.rotate(a);
  fillRR(c, -2.4, -32, 4.8, 48, 2.4, W || HMK.goldDk); if (!fl) fillRR(c, -1.4, -31, 1.8, 46, 0.9, HMK.gold);   // the gold handle
  circle(c, 0, 16.6, 3.6, W || HMK.gold);   // a knob at its foot
  poly(c, [-6.4, -31, 6.4, -31, 4.4, -37, -4.4, -37], W || HMK.gold);   // the cup the carrot sits in
  poly(c, [-2, -66, -10, -79, -3.4, -72, -1, -85, 2, -72, 9, -80, 3, -66], W || GPK.leaf);   // its leaves
  if (!fl) poly(c, [-1, -67, -1, -82, 1, -70, 6, -77, 2, -66], GPK.leafDk);
  poly(c, [-2.2, -37, 2.2, -37, 8, -62, 4.4, -68, -4.4, -68, -8, -62], W || GPK.carrot);   // the carrot, its tip in the cup
  if (!fl) {
    c.strokeStyle = GPK.carrotDk; c.lineWidth = 1; c.beginPath();
    for (const [yy, w] of [[-44, 3], [-51, 4.6], [-58, 5.6], [-63, 6.2]]) { c.moveTo(-w, yy); c.lineTo(-w + 3.4, yy + 1); c.moveTo(w, yy - 2); c.lineTo(w - 2.6, yy - 1.2); }
    c.stroke();
    c.fillStyle = GPK.carrotLt; c.beginPath(); hmnEll(c, -3.4, -58, 1.4, 6, 0.2); c.fill();
    c.fillStyle = HMK.goldLt; c.fillRect(-4, -36, 2.4, 2.4);
  }
  c.restore();
}
function gpkHead(c, z, k, C, fl, open, dead, wheek) {   // the head: its middle at (0, 0), the nose pointing +x (to about x 24)
  const W = fl ? '#ffffff' : '';
  c.fillStyle = W || C.deep; c.beginPath(); hmnEll(c, -12, -15, 6, 4, -0.6); c.fill();   // the far ear
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, 0, 0, 22, 19.5, 0.1); c.fill();
  c.fillStyle = W || GPK.black; c.beginPath(); hmnEll(c, 3, -6, 11, 9.4, 0.2); c.fill();   // a black patch round his eye
  c.fillStyle = W || GPK.white; c.beginPath(); hmnEll(c, 13.6, -4, 4.2, 10.6, -0.85); hmnEll(c, 16, 6, 8.6, 7.2, 0); c.fill();   // the white blaze and muzzle
  if (open > 0.05) { c.fillStyle = W || GPK.mouth; c.beginPath(); hmnEll(c, 18.4, 12.4, 4.6 + open * 1.4, 1 + open * 6, 0); c.fill(); }
  c.fillStyle = W || GPK.tooth; c.fillRect(16.4, 10.2, 2.4, 4.8 + open); c.fillRect(19.2, 10, 2.2, 4.4 + open);   // buck teeth
  if (dead) fillRR(c, 19.6, 12, 3.4, 6.4, 1.7, W || GPK.tongue);
  c.fillStyle = W || GPK.nose; c.beginPath(); hmnEll(c, 21.6, 2, 2.4, 1.9, 0); c.fill();
  c.fillStyle = W || GPK.ear; c.beginPath(); c.moveTo(-12, -12); c.quadraticCurveTo(-10, -24, 0, -19); c.lineTo(-2, -16.6); c.lineTo(0.6, -15); c.quadraticCurveTo(-4, -10, -12, -12); c.fill();   // the near ear (bitten)
  if (!fl) {
    c.fillStyle = GPK.earIn; c.beginPath(); hmnEll(c, -7, -16, 3.4, 1.8, -0.4); c.fill();
    c.strokeStyle = GPK.whisk; c.lineWidth = 0.8; c.beginPath(); c.moveTo(20, 4); c.lineTo(32, 0); c.moveTo(20, 5.6); c.lineTo(32, 7); c.stroke();
    if (!dead) { c.strokeStyle = GPK.brow; c.lineWidth = 2.6; c.beginPath(); c.moveTo(0.6, -13); c.lineTo(10.6, -8.4); c.stroke(); }   // an angry brow
    c.strokeStyle = GPK.stitch; c.lineWidth = 1; c.beginPath(); c.moveTo(-15, -2); c.lineTo(-8, 8); c.moveTo(-14, 3); c.lineTo(-11.4, 1.4); c.moveTo(-11.6, 6.4); c.lineTo(-9, 4.6); c.stroke();   // a stitched cheek
  }
  zEye(c, 6, -6, 3, z.eye, dead);
  if (wheek && !fl) {   // WHEEK WHEEK! lines coming out of his mouth
    const ga = c.globalAlpha; c.strokeStyle = GPK.wheek; c.lineWidth = 2.4;
    for (let i = 0; i < 3; i++) { const u = (G.t * 2.2 + i / 3) % 1, r = 8 + u * 22; c.globalAlpha = ga * (1 - u); c.beginPath(); c.arc(21, 12, r, -0.45, 0.75); c.stroke(); }
    c.globalAlpha = ga;
  }
}
function gpkLegs(c, xs, t, col, foot) {   // two stubby legs stepping in turn, with pinkish feet
  c.strokeStyle = col; c.lineWidth = 10; c.beginPath();
  for (let i = 0; i < 2; i++) { const p = t + i * Math.PI, x = xs[i]; c.moveTo(x, -16); c.lineTo(x + Math.sin(p) * 4, -3.6 - Math.max(0, Math.cos(p)) * 3.4); }
  c.stroke();
  c.fillStyle = foot; c.beginPath();
  for (let i = 0; i < 2; i++) { const p = t + i * Math.PI; hmnEll(c, xs[i] + Math.sin(p) * 4 + 3, -2.6 - Math.max(0, Math.cos(p)) * 3.4, 6.4, 2.8, 0); }
  c.fill();
}
function gpkCape(c, k, C, fl, f, flat) {   // the purple cape draped over his back, folds in it, an ermine trim and collar (f = flapping; flat = lying down)
  const W = fl ? '#ffffff' : '', y0 = flat ? 12 : 0, sq = flat ? 0.6 : 1, Y = v => v * sq + y0;
  const ax = -60 + f * 0.5, ay = Y(-14) + f, cx = -22, cy = Y(-36), bx = 22, by = Y(-50);   // its bottom edge (the trim): from the back down low, up to his neck
  c.fillStyle = k.two; c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(16, Y(-74), -16, Y(-73)); c.quadraticCurveTo(-52, Y(-71), -60, Y(-44));
  c.quadraticCurveTo(-64 + f * 0.4, Y(-28), ax - 4, ay - 1); c.lineTo(ax, ay); c.quadraticCurveTo(cx, cy, bx, by); c.fill();
  if (!fl) {
    c.strokeStyle = C.capeDk; c.lineWidth = 3.4; c.beginPath();   // folds hanging down
    c.moveTo(-8, Y(-70)); c.quadraticCurveTo(-10, Y(-54), -14, Y(-36)); c.moveTo(-28, Y(-70)); c.quadraticCurveTo(-32, Y(-50), -36 + f * 0.3, Y(-30));
    c.moveTo(-46, Y(-64)); c.quadraticCurveTo(-50, Y(-44), -54 + f * 0.5, Y(-22)); c.stroke();
    c.strokeStyle = C.capeLt; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-18, Y(-70)); c.quadraticCurveTo(-21, Y(-56), -24, Y(-40)); c.moveTo(-38, Y(-68)); c.quadraticCurveTo(-41, Y(-52), -45 + f * 0.4, Y(-30)); c.stroke();
  }
  c.strokeStyle = W || GPK.ermine; c.lineWidth = 7; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(cx, cy, bx, by); c.stroke();   // the ermine trim
  c.fillStyle = W || GPK.ermine; c.beginPath(); hmnEll(c, bx + 2, by - 4 * sq, 7, 10 * sq, 0.3); c.fill();   // and collar
  if (fl) return;
  c.fillStyle = GPK.spot; c.beginPath();
  for (let u = 0.1; u < 0.95; u += 0.2) { const v = 1 - u, x = v * v * ax + 2 * u * v * cx + u * u * bx, y = v * v * ay + 2 * u * v * cy + u * u * by; hmnEll(c, x, y, 1.1, 2, 0); }
  hmnEll(c, bx + 3, by - 8 * sq, 1.1, 2 * sq, 0); hmnEll(c, bx + 1, by, 1.1, 2 * sq, 0);
  c.fill();
}
function gpkAlive(c, z, k, C, fl, atk) {
  const W = fl ? '#ffffff' : '', ph = z.phase || 0, wheek = z.pose === 1, t = z.walkT * 0.85 + ph;
  const jig = wheek ? Math.sin(G.t * 24 + ph) * 0.012 : Math.sin(t * 2) * 0.025, f = Math.sin(G.t * 4 + ph) * 3;
  gpkLegs(c, [-38, 22], wheek ? 0 : t + 0.8, k.dark, W || GPK.footDk);   // the far legs
  c.save();
  if (wheek) { c.translate(-34, -4); c.rotate(-0.22); c.translate(34, 4); }   // rearing back on his back legs
  c.translate(0, -4); c.scale(1 + jig, 1 - jig); c.translate(0, 4);   // jiggling
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, -8, -36, 48, 31.5, -0.03); c.fill();   // the huge potato of a body
  c.fillStyle = W || GPK.black; c.beginPath(); hmnEll(c, -40, -34, 15, 20, 0.2); c.fill();   // a black patch on his rump
  c.fillStyle = W || GPK.white; c.beginPath(); hmnEll(c, 8, -32, 10.6, 27, 0.12); c.fill();   // a white band
  if (!fl) {
    c.fillStyle = 'rgba(0,0,0,0.14)'; c.beginPath(); hmnEll(c, -8, -9, 40, 5, 0); c.fill();   // shade under his tummy
    c.fillStyle = GPK.rot; c.beginPath(); hmnEll(c, -20, -17, 8, 5.4, -0.15); c.fill();   // a rotten patch, stitched up
    c.strokeStyle = GPK.stitch; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-30, -16); c.lineTo(-10, -18.6);
    for (let i = 0; i < 4; i++) { c.moveTo(-26.4 + i * 4.8, -21.4 - i * 0.6); c.lineTo(-25.6 + i * 4.8, -13 - i * 0.6); } c.stroke();
  }
  gpkCape(c, k, C, fl, f, false);
  gpkLegs(c, [-30, 30], wheek ? 0 : t, k.fur, W || GPK.foot);   // the near legs
  const hx = 40 + atk * 3, hy = -44 + atk * 3;
  const gx = wheek ? 56 : 62 + atk * 5, gy = wheek ? -48 : -18 - atk * 6, sa = wheek ? -0.08 + Math.sin(G.t * 12 + ph) * 0.06 : 0.12 + Math.sin(t) * 0.05 + atk * 1.3;
  c.save(); c.translate(hx, hy); c.rotate(wheek ? -0.45 : 0.05 + atk * 0.2 + Math.sin(t * 2) * 0.02);
  gpkHead(c, z, k, C, fl, wheek ? 0.95 + Math.sin(G.t * 18 + ph) * 0.05 : atk, false, wheek);
  hmkCrown(c, -2, -17.4, -0.08, 1.7, fl);
  c.restore();
  c.strokeStyle = k.fur; c.lineWidth = 11; c.beginPath(); c.moveTo(34, wheek ? -30 : -20); c.quadraticCurveTo(gx - 8, gy + 4, gx - 2, gy + 1); c.stroke();   // the front leg holding the scepter
  gpkScepter(c, gx, gy, sa, fl);
  c.fillStyle = W || GPK.foot; c.beginPath(); hmnEll(c, gx, gy, 6, 5, 0.3); c.fill();   // his paw round the handle
  if (!fl) { c.strokeStyle = GPK.footDk; c.lineWidth = 1; c.beginPath(); c.moveTo(gx + 1, gy - 3.6); c.lineTo(gx + 2, gy + 3.6); c.moveTo(gx + 3.6, gy - 2.6); c.lineTo(gx + 4.4, gy + 3); c.stroke(); }
  c.restore();
}
function gpkDead(c, z, k, C, fl) {   // flopped on his side, the scepter and crown on the ground
  const W = fl ? '#ffffff' : '';
  c.strokeStyle = k.dark; c.lineWidth = 9; c.beginPath(); c.moveTo(-36, -12); c.lineTo(-52, -16); c.moveTo(22, -12); c.lineTo(38, -16); c.stroke();   // stiff legs sticking out
  c.fillStyle = k.fur; c.beginPath(); hmnEll(c, -6, -22, 50, 21, 0.02); c.fill();
  c.fillStyle = W || GPK.black; c.beginPath(); hmnEll(c, -38, -22, 14, 13, 0.2); c.fill();
  c.fillStyle = W || GPK.white; c.beginPath(); hmnEll(c, 8, -21, 10, 18, 0.12); c.fill();
  if (!fl) { c.fillStyle = GPK.rot; c.beginPath(); hmnEll(c, -18, -10, 8, 4, 0); c.fill(); c.strokeStyle = GPK.stitch; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-28, -10); c.lineTo(-8, -10.6); for (let i = 0; i < 4; i++) { c.moveTo(-24.4 + i * 4.8, -13.6); c.lineTo(-24 + i * 4.8, -7); } c.stroke(); }
  gpkCape(c, k, C, fl, 0, true);
  c.strokeStyle = k.fur; c.lineWidth = 9; c.beginPath(); c.moveTo(-28, -8); c.lineTo(-46, -6); c.moveTo(30, -8); c.lineTo(46, -6); c.stroke();
  c.fillStyle = W || GPK.foot; c.beginPath(); hmnEll(c, -52, -16.4, 3.6, 5, 0); hmnEll(c, 38.6, -16.4, 3.6, 5, 0); hmnEll(c, -47, -6, 3.6, 5, 0); hmnEll(c, 47, -6, 3.6, 5, 0); c.fill();
  gpkScepter(c, -16, -4.6, Math.PI / 2 + 0.03, fl);   // his scepter, dropped (his head lolls on its end)
  c.save(); c.translate(48, -18); c.rotate(0.3); gpkHead(c, z, k, C, fl, 0.5, true, false); c.restore();
  hmkCrown(c, 92, -2, 0.5, 1.6, fl);   // his crown, rolled off
}
function drawGuineaPigKing(c, z, k, atk) {
  const fl = k.fl, C = gpkCols(z.skin, z.shirt);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (z.dead) gpkDead(c, z, k, C, fl);
  else gpkAlive(c, z, k, C, fl, atk);
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}

// ---- ZOMBIE SIEGE ENGINES: the catapult, the trebuchet and the siege tower (the logic: js/siege.js) -------------------
// Each is drawn facing +x (the fort it attacks) with the ground (the bottom of its wheels) at y 0, at its BASE_H size:
//   drawZombieCatapult    body 'catapult'    BASE_H 80:  the frame x -54..52 (about 125 wide with the winch man)
//   drawZombieTrebuchet   body 'trebuchet'   BASE_H 140: the base x -76..78 (about 170 wide with the winch man)
//   drawZombieSiegeTower  body 'siegetower'  BASE_H 190: the tower x -46..46 (the ramp reaches x 94, the pushers -96)
// Wood in k.fur / k.dark (the far side darker), the crew's skin k.two; k.fl = all white. Their crews (2-3 little zombies)
// are part of the picture, not zombies of their own: they hammer while it's built, wind the winch, pull the release rope
// and push. Fields: z.build (0..1, the catapult and the trebuchet: below 1 it's a building site that grows with it: a
// plank pile, the frame on blocks, scaffolding, then the arm, the wheels, the flag), z.pose (1 = THROWING: the arm swings
// forward in about 0.1 s and stays there while pose is 1, then winds back over about 1.2 s and is loaded again once it's
// back; for the siege tower 1 = its ramp is DOWN), z.walkT (the wheels), z.vx (rolling: the crew push), z.dead, z.deadT
// (the wreck falls apart by itself: leave these out of drawAnimal's tip-over list), G.t, z.phase. The pictures keep a
// little state on the zombie: z.sgA (the arm's swing / the ramp: 0..1, eased over time), z.sgT, z.sgHit.
// Where a shot leaves (the middle of the boulder / fireball at the moment of the throw) and the siege tower's ramp, in the
// picture's own units (sgShotFrom / sgRampAt turn them into world positions):
const SG_SHOT = { catapult: [17, -71], trebuchet: [61, -188] };
const SG_RAMP = { y: -150, x0: 30, x1: 94 };   // the walking surface: the doorway's floor at x 30..42, the ramp to x 94
function sgScale(z) { return z.h / ((typeof BASE_H !== 'undefined' && BASE_H[z.T.body]) || (z.T.body === 'catapult' ? 80 : z.T.body === 'trebuchet' ? 140 : 190)); }
function sgShotFrom(z) {   // the world position a thrown boulder / fireball starts from
  const P = SG_SHOT[z.T.body] || SG_SHOT.catapult, s = sgScale(z);
  return { x: z.x + z.facing * s * P[0], y: z.y + s * P[1] };
}
function sgRampAt(z) {   // the siege tower's ramp in the world: from x0 (the doorway) to x1 (the tip), at height y
  const s = sgScale(z);
  return { x0: z.x + z.facing * s * SG_RAMP.x0, x1: z.x + z.facing * s * SG_RAMP.x1, y: z.y + s * SG_RAMP.y };
}
const SG = { iron: '#3b3a3f', ironL: '#8a898f', rope: '#c8a464', ropeD: '#7e5e32', hide: '#b48c60', hideD: '#7e5a38', hideL: '#d2b285',
  bone: '#ece4ca', boneD: '#a89c7c', goo: '#86d94e', gooD: '#4c9426', pants: '#3e3c4e', pantsD: '#2a2838', boot: '#1f1d1a',
  mouth: '#2a0f12', tooth: '#e8e0c8', hat: '#e8b820', hatD: '#a67c0c', rag: '#b4342a', flag: '#262220', sack: '#c8b48a', sackD: '#8a7650',
  inside: '#140e0a', handle: '#8a5a2a' };
const SG_CLOTH = ['#6b5b8c', '#8c4a3a', '#56707e', '#7a6a3a'];
const SG_COLS = {};
const sgHex = (v, d) => (typeof v === 'string' && v.length === 7 && v[0] === '#' ? v : d);
function sgCols(z) {   // colours made from its wood and its crew's skin, once per colour
  const w = sgHex(z.skin, '#7a5a3a'), s = sgHex(z.shirt, '#8fb573'), key = w + s;
  return SG_COLS[key] || (SG_COLS[key] = { wood: w, woodL: shade(w, 0.22), woodD: shade(w, -0.28), woodDD: shade(w, -0.55), woodF: shade(w, -0.4),
    skin: s, skinD: shade(s, -0.32), cloth: SG_CLOTH.map(v => [v, shade(v, -0.35)]) });
}
// z.sgA moves towards want (0 or 1): up = how much a second going up, down = coming back. z.sgHit = when it got to 1.
function sgEase(z, want, up, down) {
  const t = G.t, dt = z.sgT === undefined ? 0 : clamp(t - z.sgT, 0, 0.25), a = z.sgA === undefined ? want : z.sgA;
  z.sgT = t;
  z.sgA = want > a ? Math.min(want, a + dt * up) : Math.max(want, a - dt * down);
  if (z.sgA >= 1 && a < 1) z.sgHit = t;
  return z.sgA;
}
// A bar from (x0, y0) to (x1, y1), w thick, added to the current path.
function sgBar(c, x0, y0, x1, y1, w) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = (-dy / l) * w * 0.5, ny = (dx / l) * w * 0.5;
  c.moveTo(x0 + nx, y0 + ny); c.lineTo(x1 + nx, y1 + ny); c.lineTo(x1 - nx, y1 - ny); c.lineTo(x0 - nx, y0 - ny); c.closePath();
}
// Wooden beams, B = [x0, y0, x1, y1, w, ...]: a dark edge, the wood, and (detail, not flashing) a light top edge, the
// grain and a nail at each end. All in a few fills, so a machine's frame costs about as much as one beam.
function sgBeams(c, B, col, edge, W, detail) {
  const n = B.length;
  c.beginPath();
  for (let i = 0; i < n; i += 5) {
    const x0 = B[i], y0 = B[i + 1], x1 = B[i + 2], y1 = B[i + 3], l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l;
    sgBar(c, x0 - ux, y0 - uy, x1 + ux, y1 + uy, B[i + 4] + 2);
  }
  c.fillStyle = W || edge; c.fill();
  c.beginPath(); for (let i = 0; i < n; i += 5) sgBar(c, B[i], B[i + 1], B[i + 2], B[i + 3], B[i + 4]);
  c.fillStyle = W || col; c.fill();
  if (W || !detail) return;
  c.lineWidth = 0.9; c.strokeStyle = 'rgba(255,236,200,0.22)'; c.beginPath();
  for (let i = 0; i < n; i += 5) {
    const x0 = B[i], y0 = B[i + 1], x1 = B[i + 2], y1 = B[i + 3], l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l;
    let px = -uy, py = ux; if (py > 0 || (py === 0 && px > 0)) { px = -px; py = -py; }   // the side facing up (or back)
    const o = B[i + 4] * 0.5 - 0.8;
    c.moveTo(x0 + px * o + ux, y0 + py * o + uy); c.lineTo(x1 + px * o - ux, y1 + py * o - uy);
  }
  c.stroke();
  c.strokeStyle = 'rgba(40,22,8,0.32)'; c.lineWidth = 0.7; c.beginPath();
  for (let i = 0; i < n; i += 5) {
    const x0 = B[i], y0 = B[i + 1], x1 = B[i + 2], y1 = B[i + 3], l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l;
    if (l < 12) continue;
    const o = B[i + 4] * 0.16;
    c.moveTo(x0 - uy * o + ux * 3, y0 + ux * o + uy * 3); c.lineTo(x0 - uy * o + ux * l * 0.55, y0 + ux * o + uy * l * 0.55);
    c.moveTo(x1 + uy * o * 1.6 - ux * 3, y1 - ux * o * 1.6 - uy * 3); c.lineTo(x1 + uy * o * 1.6 - ux * l * 0.4, y1 - ux * o * 1.6 - uy * l * 0.4);
  }
  c.stroke();
  c.fillStyle = '#2a2420'; c.beginPath();
  for (let i = 0; i < n; i += 5) {
    const x0 = B[i], y0 = B[i + 1], x1 = B[i + 2], y1 = B[i + 3], l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l;
    if (l < 10) continue;
    c.moveTo(x0 + ux * 2.6 + 0.8, y0 + uy * 2.6); c.arc(x0 + ux * 2.6, y0 + uy * 2.6, 0.8, 0, 6.2832);
    c.moveTo(x1 - ux * 2.6 + 0.8, y1 - uy * 2.6); c.arc(x1 - ux * 2.6, y1 - uy * 2.6, 0.8, 0, 6.2832);
  }
  c.fill();
}
// A circle added to the current path the other way round (anticlockwise, like capsule and sgBar), so filling it together
// with bars and capsules in one go leaves no holes where they overlap.
function sgDot(c, x, y, r) { c.moveTo(x + r, y); c.arc(x, y, r, 6.2832, 0, true); }
// A rounded rectangle added to the current path (anticlockwise; rr in js/util.js starts a new path).
function sgRR(c, x, y, w, h, r) {
  c.moveTo(x + r, y); c.arcTo(x, y, x, y + h, r); c.arcTo(x, y + h, x + w, y + h, r); c.arcTo(x + w, y + h, x + w, y, r); c.arcTo(x + w, y, x, y, r); c.closePath();
}
// A wooden cart wheel with an iron tyre and six spokes (far = the far side: darker and plainer).
function sgWheel(c, x, y, r, roll, C, W, far) {
  circle(c, x, y, r, W || (far ? '#232227' : SG.iron));
  if (!far) circle(c, x, y, r * 0.84, W || C.woodD);
  circle(c, x, y, r * (far ? 0.78 : 0.64), W || (far ? '#120c08' : C.woodDD));
  c.beginPath();
  for (let i = 0; i < 6; i++) { const a = roll + i * 1.0472; sgBar(c, x, y, x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, Math.max(1.5, r * 0.16)); }
  sgDot(c, x, y, r * 0.26);
  c.fillStyle = W || (far ? C.woodF : C.wood); c.fill();
  if (W || far) return;
  c.fillStyle = SG.ironL; c.beginPath();
  for (let i = 0; i < 6; i++) { const a = roll + 0.52 + i * 1.0472, px = x + Math.cos(a) * r * 0.92, py = y + Math.sin(a) * r * 0.92; c.moveTo(px + r * 0.075, py); c.arc(px, py, r * 0.075, 0, 6.2832); }
  c.moveTo(x + r * 0.11, y); c.arc(x, y, r * 0.11, 0, 6.2832); c.fill();
}
// A wheel lying flat on the ground (a wreck's): an ellipse w wide.
function sgFlatWheel(c, x, y, w, C, W) {
  c.fillStyle = W || SG.iron; c.beginPath(); c.ellipse(x, y, w, w * 0.26, 0, 0, 6.2832); c.fill();
  c.fillStyle = W || C.woodDD; c.beginPath(); c.ellipse(x, y - 0.6, w * 0.8, w * 0.18, 0, 0, 6.2832); c.fill();
}
// Two-part limb (like limbIK, but into SG_IK: no new array each time).
const SG_IK = [0, 0, 0, 0];
function sgIK(sx, sy, tx, ty, l1, l2, bend) {
  const dx = tx - sx, dy = ty - sy, d = clamp(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.5, l1 + l2 - 0.3);
  const a = Math.atan2(dy, dx), b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * bend;
  const ex = sx + Math.cos(a + b) * l1, ey = sy + Math.sin(a + b) * l1, ha = Math.atan2(ty - ey, tx - ex);
  SG_IK[0] = ex; SG_IK[1] = ey; SG_IK[2] = ex + Math.cos(ha) * l2; SG_IK[3] = ey + Math.sin(ha) * l2;
}
// One of the little zombie crew, about 42 tall at s 1 (a walker is 62): its feet at (x, y), facing dir (1 = +x). In its
// own frame (facing +x, feet at 0, 0, before s): lean = how far its body tips forward; f = [near foot x, y, far foot x, y]
// and h = [near hand x, y, far hand x, y]: its legs and bare arms reach there. tool 1 = a hammer in the near hand, its
// handle along angle ta (the head's face on the +90 degree side, the way it swings down); 2 = a burning torch along ta.
// hat 0 none, 1 a dented hard hat, 2 a red rag; ci = its shirt (0..3); open = its mouth (0..1). About 15 fills.
function sgCrew(c, x, y, s, dir, lean, f, h, tool, ta, hat, ci, open, eye, C, W) {
  c.save(); c.translate(x, y); c.scale(dir * s, s);
  const sl = Math.sin(lean), cl = Math.cos(lean), hy = -15.5, sx = sl * 11.5, sy = hy - cl * 11.5, nx = sl * 13.6, ny = hy - cl * 13.6;
  const cloth = W || C.cloth[ci & 3][0], skin = W || C.skin;
  // the far leg and the far arm (darker, behind)
  sgIK(-1, hy, f[2], f[3], 8, 8, -1);
  const fx2 = SG_IK[2], fy2 = SG_IK[3];
  c.beginPath(); capsule(c, -1, hy, SG_IK[0], SG_IK[1], 2.7); capsule(c, SG_IK[0], SG_IK[1], fx2, fy2, 2.4); c.fillStyle = W || SG.pantsD; c.fill();
  sgIK(sx - 1.2, sy + 0.6, h[2], h[3], 6.5, 7, 1);
  c.beginPath(); capsule(c, sx - 1.2, sy + 0.6, SG_IK[0], SG_IK[1], 2.2); capsule(c, SG_IK[0], SG_IK[1], SG_IK[2], SG_IK[3], 1.9); sgDot(c, SG_IK[2], SG_IK[3], 2.4);
  c.fillStyle = W || C.skinD; c.fill();
  // the near leg, then both boots
  sgIK(1, hy, f[0], f[1], 8, 8, -1);
  const fx1 = SG_IK[2], fy1 = SG_IK[3];
  c.beginPath(); capsule(c, 1, hy, SG_IK[0], SG_IK[1], 2.8); capsule(c, SG_IK[0], SG_IK[1], fx1, fy1, 2.5); c.fillStyle = W || SG.pants; c.fill();
  c.beginPath(); capsule(c, fx2 - 1, fy2 - 1.6, fx2 + 3.4, fy2 - 1.6, 1.8); capsule(c, fx1 - 1, fy1 - 1.6, fx1 + 3.6, fy1 - 1.6, 1.9); c.fillStyle = W || SG.boot; c.fill();
  // the body: a ragged shirt with a rotten hole in it
  c.beginPath(); capsule(c, 0, hy - 1, sx, sy + 2.2, 5.6); c.fillStyle = cloth; c.fill();
  if (!W) { c.fillStyle = C.skinD; c.beginPath(); c.ellipse(sl * 6 + 1.6, hy - cl * 6, 2.3, 2.8, lean, 0, 6.2832); c.fill(); }
  // what it holds (under its hand)
  sgIK(sx + 1, sy + 0.4, h[0], h[1], 6.5, 7, 1);
  const ex = SG_IK[0], ey = SG_IK[1], px = SG_IK[2], py = SG_IK[3];
  if (tool) {
    const ca = Math.cos(ta), sa = Math.sin(ta), L = tool === 1 ? 10.5 : 9;
    c.beginPath(); sgBar(c, px - ca * 2.5, py - sa * 2.5, px + ca * L, py + sa * L, tool === 1 ? 1.8 : 2.2); c.fillStyle = W || SG.handle; c.fill();
    const hx = px + ca * L, hy2 = py + sa * L;
    if (tool === 1) { c.beginPath(); sgBar(c, hx + sa * 2.6, hy2 - ca * 2.6, hx - sa * 3.8, hy2 + ca * 3.8, 3.4); c.fillStyle = W || SG.iron; c.fill(); }   // the hammer's head
    else { circle(c, hx, hy2, 2.4, W || '#3a2a1a'); if (!W) vehFlames(c, hx, hy2 + 1, 6, 11, 2, x * 0.37); }   // a torch: a rag wound round it, its flame
  }
  // its skin, all in one: the head (a rounded square), the near arm and its hand
  c.beginPath(); sgRR(c, nx - 6.2, ny - 12.4, 12.8, 12.8, 5); capsule(c, sx + 1, sy + 0.4, ex, ey, 2.3); capsule(c, ex, ey, px, py, 2.1); sgDot(c, px, py, 2.6);
  c.fillStyle = skin; c.fill();
  // the face: glowing eyes, a dark mouth with two teeth; a hat
  const ga = c.globalAlpha;
  c.fillStyle = eye; c.globalAlpha = ga * 0.35; c.beginPath(); c.moveTo(nx + 6.9, ny - 7.4); c.arc(nx + 3.6, ny - 7.4, 3.3, 0, 6.2832); c.moveTo(nx + 2.4, ny - 7.8); c.arc(nx - 0.3, ny - 7.8, 2.7, 0, 6.2832); c.fill();
  c.globalAlpha = ga; c.beginPath(); c.moveTo(nx + 5.2, ny - 7.4); c.arc(nx + 3.6, ny - 7.4, 1.6, 0, 6.2832); c.moveTo(nx + 1, ny - 7.8); c.arc(nx - 0.3, ny - 7.8, 1.3, 0, 6.2832); c.fill();
  c.fillStyle = W || SG.mouth; c.fillRect(nx + 1.2, ny - 3.8, 4.6, 1.3 + open * 2.3);
  if (!W) { c.fillStyle = SG.tooth; c.beginPath(); c.rect(nx + 1.9, ny - 3.8, 1.1, 1.1); c.rect(nx + 4.2, ny - 3.8, 1.1, 1.1); c.fill(); }
  if (hat === 1) {   // a dented hard hat
    c.fillStyle = W || SG.hat; c.beginPath(); c.ellipse(nx + 0.4, ny - 11, 7, 5.2, 0, Math.PI, 0); c.rect(nx - 7, ny - 11.8, 16.6, 2.2); c.fill();
    if (!W) { c.fillStyle = SG.hatD; c.beginPath(); c.rect(nx - 7, ny - 10.4, 16.6, 0.9); c.rect(nx - 0.4, ny - 15.8, 1.6, 4.6); c.fill(); }
  } else if (hat === 2) {   // a red rag tied round its head
    c.fillStyle = W || SG.rag; c.beginPath(); c.rect(nx - 6.4, ny - 11.6, 13, 3.2); c.moveTo(nx - 5.8, ny - 10.6); c.lineTo(nx - 10.4, ny - 8.6); c.lineTo(nx - 9.6, ny - 6.4); c.lineTo(nx - 5.2, ny - 9.2); c.fill();
  } else if (!W) { c.fillStyle = C.skinD; c.fillRect(nx - 3, ny - 12.2, 4.4, 1.6); }   // a bald patch
  c.restore();
}
// A hammering rhythm: n = turns (time x speed) -> how far the hammer has come down (0 = raised .. 1 = landed);
// SG_SW.bonk = 0 the moment it lands .. 1 (the bonk is over).
const SG_SW = { v: 0, bonk: 1 };
function sgSwing(n) {
  const u = n - Math.floor(n);
  if (u < 0.12) { SG_SW.v = (u / 0.12) * (u / 0.12); SG_SW.bonk = 1; }
  else if (u < 0.4) { SG_SW.v = 1; SG_SW.bonk = (u - 0.12) / 0.28; }
  else if (u < 0.85) { const q = (u - 0.4) / 0.45; SG_SW.v = 1 - q * (2 - q); SG_SW.bonk = 1; }
  else { SG_SW.v = 0; SG_SW.bonk = 1; }
  return SG_SW.v;
}
// The bonk where a hammer lands on (x, y): little impact lines and a puff of sawdust (u = 0 .. 1 gone).
function sgBonk(c, x, y, u, W) {
  if (W || u >= 1) return;
  const a = 1 - u;
  c.strokeStyle = `rgba(255,246,196,${a})`; c.lineWidth = 1.3; c.beginPath();
  for (let i = 0; i < 4; i++) { const ang = -2.7 + i * 0.8, r0 = 3 + u * 3, r1 = 6.5 + u * 6; c.moveTo(x + Math.cos(ang) * r0, y + Math.sin(ang) * r0); c.lineTo(x + Math.cos(ang) * r1, y + Math.sin(ang) * r1); }
  c.stroke();
  c.fillStyle = `rgba(214,190,140,${a * 0.7})`; c.beginPath();
  for (let i = 0; i < 3; i++) { const px = x + (i - 1) * (3 + u * 7), py = y - u * 6 - (i === 1 ? 2 : 0), r = 1.2 + u * 2.4; c.moveTo(px + r, py); c.arc(px, py, r, 0, 6.2832); }
  c.fill();
}
// A crew zombie hammering at (tx, ty) (the machine's frame): it stands at (x, y) facing dir, swinging every 1/rate s.
function sgHammerer(c, x, y, s, dir, tx, ty, rate, ph, hat, ci, eye, C, W) {
  const v = sgSwing(G.t * rate + ph), bonk = SG_SW.bonk;
  const lx = ((tx - x) * dir) / s, ly = (ty - y) / s;   // where it's hammering, in its own frame
  const ta = lerp(-2.3, 0.5, v), cx = lx - Math.cos(0.5) * 10.5 + Math.sin(0.5) * 3.8, cy = ly - Math.sin(0.5) * 10.5 - Math.cos(0.5) * 3.8;
  const hx = lerp(-3, cx, v), hy = lerp(-38, cy, v);
  const lean = clamp(0.12 + v * 0.3 + (ly > -20 ? 0.25 : 0), 0, 0.75);
  sgCrew(c, x, y, s, dir, lean, [4, 0, -4, 0], [hx, hy, lx - 3, ly + 4], 1, ta, hat, ci, v > 0.9 ? 0.8 : 0.3, eye, C, W);
  sgBonk(c, tx, ty, bonk, W);
}
// A pole standing on (x, y), h tall, with a tattered black flag: a skull and crossbones, waving out behind it.
function sgFlag(c, x, y, h, ph, W) {
  if (h < 2) return;
  c.beginPath(); sgBar(c, x, y, x, y - h, 2.2); c.fillStyle = W || '#4a3420'; c.fill();
  circle(c, x, y - h - 1.4, 1.9, W || SG.bone);
  if (h < 16) return;
  const t = G.t * 6 + ph, fy = y - h + 1, L = 21, H = 13, wv = u => Math.sin(t - u * 3.4) * 2.3 * u;
  c.beginPath(); c.moveTo(x, fy);
  for (let i = 1; i <= 5; i++) { const u = i / 5; c.lineTo(x - L * u, fy + wv(u)); }
  const e = wv(1);
  c.lineTo(x - L + 4, fy + H * 0.3 + e); c.lineTo(x - L - 1, fy + H * 0.52 + e); c.lineTo(x - L + 5, fy + H * 0.74 + e); c.lineTo(x - L + 1, fy + H + e);
  for (let i = 4; i >= 1; i--) { const u = i / 5; c.lineTo(x - L * u, fy + H + wv(u) + (i === 3 ? 2.5 : 0)); }
  c.lineTo(x, fy + H); c.closePath(); c.fillStyle = W || SG.flag; c.fill();
  if (W) return;
  const sx = x - L * 0.5, sy = fy + H * 0.46 + wv(0.5);   // the skull and crossbones
  c.strokeStyle = SG.bone; c.lineWidth = 1.5; c.beginPath(); c.moveTo(sx - 5, sy - 3); c.lineTo(sx + 5, sy + 4); c.moveTo(sx + 5, sy - 3); c.lineTo(sx - 5, sy + 4); c.stroke();
  c.fillStyle = SG.bone; c.beginPath();
  for (const [bx, by] of [[-5, -3], [5, -3], [-5, 4], [5, 4]]) { c.moveTo(sx + bx + 1.3, sy + by); c.arc(sx + bx, sy + by, 1.3, 0, 6.2832); }
  c.moveTo(sx + 3.4, sy - 0.6); c.arc(sx, sy - 0.6, 3.4, 0, 6.2832); c.rect(sx - 2, sy + 1.6, 4, 2.2); c.fill();
  c.fillStyle = SG.flag; c.beginPath(); c.moveTo(sx - 0.2, sy - 0.8); c.arc(sx - 1.3, sy - 0.8, 1.1, 0, 6.2832); c.moveTo(sx + 2.4, sy - 0.8); c.arc(sx + 1.3, sy - 0.8, 1.1, 0, 6.2832); c.fill();
}
// Green zombie goo dribbling down from y at each x (lengths L).
function sgGoo(c, xs, y, L) {
  c.fillStyle = SG.goo; c.beginPath();
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i], l = L[i];
    c.moveTo(x - 1.6, y); c.lineTo(x + 1.6, y); c.lineTo(x + 0.8, y + l); c.arc(x, y + l, 1.4, 0, Math.PI); c.lineTo(x - 0.8, y + l); c.closePath();
  }
  c.fill();
  c.fillStyle = 'rgba(255,255,255,0.45)'; for (let i = 0; i < xs.length; i++) c.fillRect(xs[i] - 0.9, y + 0.5, 0.7, L[i] * 0.6);
}
// A little skull nailed on, centred on (x, y), r big.
function sgSkull(c, x, y, r, W) {
  c.fillStyle = W || SG.bone; c.beginPath(); c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832); c.rect(x - r * 0.55, y + r * 0.6, r * 1.1, r * 0.6); c.fill();
  if (W) return;
  c.fillStyle = '#2a2016'; c.beginPath();
  c.moveTo(x - 0.2, y); c.arc(x - r * 0.38, y, r * 0.3, 0, 6.2832); c.moveTo(x + r * 0.68, y); c.arc(x + r * 0.38, y, r * 0.3, 0, 6.2832); c.fill();
  c.fillRect(x - r * 0.06, y + r * 0.3, r * 0.12, r * 0.25);
  c.strokeStyle = '#2a2016'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x - r * 0.15, y + r * 0.62); c.lineTo(x - r * 0.15, y + r * 1.15); c.moveTo(x + r * 0.15, y + r * 0.62); c.lineTo(x + r * 0.15, y + r * 1.15); c.stroke();
}
// A stack of wooden blocks under a frame (where its wheel will go), top at y, standing on the ground.
function sgBlocks(c, x, y, C, W) {
  fillRR(c, x - 7, y, 14, -y * 0.5, 1.5, W || C.woodD);
  fillRR(c, x - 5.5, y * 0.5, 11, -y * 0.5, 1.5, W || C.wood);
  if (W) return;
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x - 7, y * 0.5 - 1, 14, 1.2);
  c.strokeStyle = 'rgba(40,22,8,0.35)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x - 5, y + 2); c.lineTo(x + 4, y + 2.4); c.moveTo(x - 3.5, y * 0.5 + 3); c.lineTo(x + 3, y * 0.5 + 3.4); c.stroke();
}
// A pile of planks lying on the ground from x (n of them: the pile gets smaller as the machine is built), a log beside it.
function sgPile(c, x, n, C, W) {
  if (n <= 0) return;
  for (let i = 0; i < n; i++) {
    const px = x + (i & 1 ? 3 : 0) + hash(i * 3.1) * 3, py = -3.6 * i;
    fillRR(c, px, py - 4, 30, 4, 1, W || (i & 1 ? C.wood : C.woodL));
    if (!W) { c.fillStyle = 'rgba(40,22,8,0.3)'; c.fillRect(px + 2, py - 2.4, 22, 0.7); c.fillStyle = C.woodDD; c.fillRect(px + 29, py - 4, 1.2, 4); }
  }
  circle(c, x + 36, -4.6, 4.6, W || C.woodD); circle(c, x + 36, -4.6, 3.2, W || C.woodL);
  if (!W) { c.strokeStyle = C.woodD; c.lineWidth = 0.6; c.beginPath(); c.arc(x + 36, -4.6, 1.8, 0, 6.2832); c.stroke(); }
}
// The streak behind a throwing arm as it swings: a swoosh along a circle round its pivot (x, y), from angle a0 to a1.
function sgSwoosh(c, x, y, r, a0, a1, w, W) {
  if (W || a1 - a0 < 0.05) return;
  c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = w * 0.5; c.beginPath(); c.arc(x, y, r - w * 1.4, a0 + (a1 - a0) * 0.3, a1); c.stroke();
}
// The dashed chalk outline of the parts still to build (a building site's plan): segs = [x0, y0, x1, y1, ...], rings =
// [x, y, r, ...].
function sgPlan(c, segs, rings, W) {
  if (W || (!segs.length && !rings.length)) return;
  c.save(); c.setLineDash([3, 3]); c.lineDashOffset = -G.t * 8; c.strokeStyle = 'rgba(255,255,240,0.42)'; c.lineWidth = 1.1; c.beginPath();
  for (let i = 0; i < segs.length; i += 4) { c.moveTo(segs[i], segs[i + 1]); c.lineTo(segs[i + 2], segs[i + 3]); }
  for (let i = 0; i < rings.length; i += 3) { c.moveTo(rings[i] + rings[i + 2], rings[i + 1]); c.arc(rings[i], rings[i + 1], rings[i + 2], 0, 6.2832); }
  c.stroke(); c.restore();
}

// Before it's built (z.build 0) a catapult or trebuchet is rolled out to its spot as a cart of planks (and logs, big):
// one zombie pushes it, one pulls it along on a rope.
function sgCart(c, z, C, W, ph, eye, big) {
  const L = big ? 44 : 32, roll = (z.walkT || 0) * 1.25, w = (z.walkT || 0) * 1.5;
  sgWheel(c, -L + 12, -10, 8, roll, C, W, true); sgWheel(c, L - 6, -10, 8, roll, C, W, true);
  sgBeams(c, [-L, -15, L, -15, 5, L, -14, L + 16, -20, 2.4], C.woodD, C.woodDD, W, true);
  c.save(); c.translate(-L + 4, -17.5); sgPile(c, 0, big ? 4 : 3, C, W); if (big) { sgPile(c, 34, 2, C, W); } c.restore();
  if (big) { c.beginPath(); sgBar(c, -L + 2, -34, L - 4, -30, 7); c.fillStyle = W || C.woodD; c.fill(); circle(c, L - 4, -30, 3.6, W || C.woodL); }   // a long log for the beam
  c.strokeStyle = W || SG.rope; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-L + 8, -32 - (big ? 6 : 0)); c.lineTo(L - 10, -30 - (big ? 6 : 0)); c.stroke();   // tied on
  sgWheel(c, -L + 6, -8, 8, roll, C, W, false); sgWheel(c, L - 12, -8, 8, roll, C, W, false);
  const fw = i => [-6 + Math.sin(w + i) * 5, -Math.max(0, Math.cos(w + i)) * 2.6, -6 - Math.sin(w + i) * 5, -Math.max(0, -Math.cos(w + i)) * 2.6];
  sgCrew(c, -L - 14, 0, 0.95, 1, 0.62, fw(0), [14 / 0.95, -18 / 0.95, 12 / 0.95, -17 / 0.95], 0, 0, 1, 0, 0.4, eye, C, W);   // pushing
  const px = L + 30;   // pulling: the rope over its shoulder, back to the cart
  c.strokeStyle = W || SG.rope; c.lineWidth = 1.2; c.beginPath(); c.moveTo(L + 16, -20); c.quadraticCurveTo(px - 10, -20, px - 3, -26); c.stroke();
  sgCrew(c, px, 0, 0.95, 1, 0.42, fw(2.2), [-3, -27, -5, -25], 0, 0, 2, 1, 0.6, eye, C, W);
}
// ---- The catapult ---------------------------------------------------------------------------------------------------
// A rickety wooden zombie catapult on four wheels: the frame, two uprights with a padded crossbar, the throwing arm on a
// rope-wound pivot with a bucket at its end (a boulder in it when it's loaded), a winch at the back with a crank, a skull
// flag. Crew: the winch man at the back (winds the arm down, cheers when it throws) and the trigger man by its side
// (pulls the release rope). The arm turns about SGC.p: cranked back it points back (SGC.cock), thrown it leans forward
// against the crossbar (SGC.fire); the bucket's middle is 9 off the arm's tip (SG_SHOT.catapult when thrown).
const SGC = { px: -6, py: -30, arm: 46, cock: -2.94, fire: -1.25, dx: -50, dy: -34, crank: 5.5 };
function drawZombieCatapult(c, z, k, atk) {
  const C = sgCols(z), W = k.fl ? '#ffffff' : '', ph = z.phase || 0, eye = z.eye || (z.T && z.T.eye) || '#ff3b2e';
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (z.dead) { if (z.build !== undefined && z.build < 1) sgSiteWreck(c, z, C, W, ph, false); else sgCatapultWreck(c, z, C, W, ph); }
  else sgCatapult(c, z, C, W, ph, eye, z.build === undefined ? 1 : clamp(z.build, 0, 1));
  c.restore();
}
function sgCatapult(c, z, C, W, ph, eye, b) {
  if (b <= 0 && Math.abs(z.vx || 0) > 3) { sgCart(c, z, C, W, ph, eye, false); return; }   // still rolling its parts out to the spot
  const done = b >= 1, P = (a, e) => clamp((b - a) / (e - a), 0, 1), roll = (z.walkT || 0) * 0.91;
  const moving = done && Math.abs(z.vx || 0) > 3, throwing = done && z.pose === 1;
  const A = done ? sgEase(z, throwing ? 1 : 0, 14, 0.85) : 0, hitT = z.sgHit !== undefined ? G.t - z.sgHit : 9;
  const wind = done && !throwing && A === 0 && z.throwT > 0;   // winding up to throw (siege.js z.throwT): the trigger man pulls, the arm strains
  const wob = A >= 1 && hitT < 0.7 ? Math.sin(hitT * 40) * 0.09 * Math.exp(-hitT * 7) : wind ? Math.sin(G.t * 47) * 0.012 : 0;
  const th = lerp(SGC.cock, SGC.fire, throwing ? A * A : A) + wob, cs = Math.cos(th), sn = Math.sin(th);
  const cranking = done && !throwing && A > 0, loaded = done && !throwing && A === 0;
  const wood = W || C.wood, woodD = W || C.woodD, woodDD = W || C.woodDD;
  const pF = P(0.02, 0.3), pU = P(0.3, 0.45), pB = P(0.38, 0.5), pA = P(0.5, 0.68);
  const wOn = [b >= 0.74, b >= 0.82, b >= 0.7, b >= 0.78];   // the wheels: near back, near front, far back, far front
  const bx0 = -54 + 52 * pF, bx1 = 52 - 52 * pF;   // how far each end of the side beams has got
  // ---- the far side (darker): its wheels (or blocks), side beam, upright and brace
  if (!done) sgPile(c, 58, Math.ceil(5 * (1 - b)), C, W);
  if (wOn[2]) sgWheel(c, -28, -15, 10, roll, C, W, true); else if (pF > 0.2) sgBlocks(c, -28, -26, C, W);
  if (wOn[3]) sgWheel(c, 36, -15, 10, roll, C, W, true); else if (pF > 0.2) sgBlocks(c, 36, -26, C, W);
  const FB = [];
  if (pF >= 1) FB.push(-50, -28, 56, -28, 6); else if (pF > 0) FB.push(-50, -28, bx0 + 4, -28, 6, bx1 + 4, -28, 56, -28, 6);
  if (pU > 0) FB.push(21, -28, 21, -28 - 34 * pU, 5);
  if (pB > 0) FB.push(39, -28, 39 - 16 * pB, -28 - 24 * pB, 4);
  if (FB.length) sgBeams(c, FB, W || C.woodF, W || C.woodDD, W, false);
  // ---- scaffolding round the uprights while it's built
  if (!done && b > 0.12 && b < 0.97) {
    c.beginPath(); sgBar(c, 28, 0, 28, -70, 2.4); sgBar(c, 47, 0, 47, -70, 2.4); sgBar(c, 26, -36, 49, -36, 3.2); sgBar(c, 28, -12, 47, -36, 1.6); sgBar(c, 26, -62, 49, -62, 2);
    c.fillStyle = W || C.woodL; c.fill();
    if (!W) { c.fillStyle = SG.rope; for (const [x, y] of [[28, -36], [47, -36], [28, -62], [47, -62]]) c.fillRect(x - 1.8, y - 2.4, 3.6, 4.8); }
  }
  // ---- the flag on its nose, the winch at the back
  if (b >= 0.9) sgFlag(c, 47, -27, 6 + 40 * P(0.9, 1), ph, W);
  if (b >= 0.6) {
    circle(c, SGC.dx, SGC.dy, 5.6, woodD); circle(c, SGC.dx, SGC.dy, 4.2, W || SG.rope);
    if (!W) { c.strokeStyle = SG.ropeD; c.lineWidth = 0.7; c.beginPath(); for (let i = -3; i <= 3; i += 1.5) { c.moveTo(SGC.dx + i, SGC.dy - 3.8); c.lineTo(SGC.dx + i + 0.8, SGC.dy + 3.8); } c.stroke(); }
  }
  // the winch rope: hooked onto the arm while it's wound down, hanging loose once it's thrown
  if (done) {
    c.strokeStyle = W || SG.rope; c.lineWidth = 1.3; c.beginPath(); c.moveTo(SGC.dx, SGC.dy - 4);
    if (A < 1) c.lineTo(SGC.px + cs * 34, SGC.py + sn * 34);
    else c.quadraticCurveTo(SGC.dx + 4, SGC.dy + 4, SGC.dx + 3, SGC.dy + 10);
    c.stroke();
  }
  // ---- the pivot (a fat bundle of twisted rope), the arm, the bucket
  if (b >= 0.45) {
    circle(c, SGC.px, SGC.py, 6.4, W || SG.ropeD); circle(c, SGC.px, SGC.py, 5.2, W || SG.rope);
    if (!W) { c.strokeStyle = SG.ropeD; c.lineWidth = 0.8; c.beginPath(); for (let i = -4; i <= 4; i += 2) { c.moveTo(SGC.px + i - 1, SGC.py - 4.6); c.lineTo(SGC.px + i + 1, SGC.py + 4.6); } c.stroke(); }
  }
  if (throwing && A < 1) sgSwoosh(c, SGC.px, SGC.py, SGC.arm + 8, SGC.cock + 0.2, th, 4, W);
  if (pA > 0) {
    const L = SGC.arm * pA, tx = SGC.px + cs * L, ty = SGC.py + sn * L;
    sgBeams(c, [SGC.px - cs * 6, SGC.py - sn * 6, tx, ty, 6], wood, woodDD, W, true);
    if (!W && pA >= 1) {   // iron bands, and a bone lashed on for luck
      c.beginPath(); for (const d of [12, 30]) sgBar(c, SGC.px + cs * d, SGC.py + sn * d, SGC.px + cs * (d + 2.2), SGC.py + sn * (d + 2.2), 7.4); c.fillStyle = SG.iron; c.fill();
      const bx = SGC.px + cs * 21 - sn * 4.4, by = SGC.py + sn * 21 + cs * 4.4;
      c.strokeStyle = SG.bone; c.lineWidth = 1.8; c.beginPath(); c.moveTo(bx - cs * 5, by - sn * 5); c.lineTo(bx + cs * 5, by + sn * 5); c.stroke();
      c.fillStyle = SG.bone; c.beginPath(); for (const e of [-5, 5]) { const ex = bx + cs * e, ey = by + sn * e; c.moveTo(ex - sn * 1.3 + 1.2, ey + cs * 1.3); c.arc(ex - sn * 1.3, ey + cs * 1.3, 1.2, 0, 6.2832); c.moveTo(ex + sn * 1.3 + 1.2, ey - cs * 1.3); c.arc(ex + sn * 1.3, ey - cs * 1.3, 1.2, 0, 6.2832); } c.fill();
    }
    if (pA >= 1) {   // the bucket at the tip: a wooden bowl opening to the arm's +90 degree side
      c.save(); c.translate(tx, ty); c.rotate(th);
      if (loaded) { c.save(); c.translate(0, 9); c.rotate(-th); sgDrawBoulderShot(c, 7.5, ph * 3, W); c.restore(); }
      c.fillStyle = W || woodDD; c.beginPath(); c.arc(0, 8.4, 8.6, Math.PI, 0); c.closePath(); c.fill();
      c.fillStyle = W || wood; c.beginPath(); c.arc(0, 8.4, 7, Math.PI + 0.15, -0.15); c.closePath(); c.fill();
      if (!W) { c.fillStyle = SG.iron; c.fillRect(-8.6, 7.4, 17.2, 1.6); c.fillStyle = 'rgba(40,22,8,0.35)'; c.fillRect(-3, 2.2, 6, 0.8); }
      c.restore();
    }
  }
  // the crossbar the arm slams into (end on), with a stuffed sack for padding
  if (b >= 0.47) {
    c.fillStyle = W || SG.sackD; c.beginPath(); c.ellipse(11.4, -60, 3.8, 6.4, 0, 0, 6.2832); c.fill();
    c.fillStyle = W || SG.sack; c.beginPath(); c.ellipse(11, -60.4, 2.9, 5.4, 0, 0, 6.2832); c.fill();
    fillRR(c, 13.5, -66, 11, 11, 2, woodD); circle(c, 19, -60.5, 3.6, wood);
    if (!W) { c.strokeStyle = C.woodD; c.lineWidth = 0.6; c.beginPath(); c.arc(19, -60.5, 1.9, 0, 6.2832); c.stroke(); }
  }
  // ---- the near side: side beam, upright, brace, the winch's post
  const NB = [];
  if (pF >= 1) NB.push(-54, -24, 52, -24, 7); else if (pF > 0) NB.push(-54, -24, bx0, -24, 7, bx1, -24, 52, -24, 7);
  if (pU > 0) NB.push(18, -24, 18, -24 - 33 * pU, 6);
  if (pB > 0) NB.push(37, -24, 37 - 17 * pB, -24 - 25 * pB, 4.5);
  if (b >= 0.6) NB.push(SGC.dx, -24, SGC.dx, SGC.dy, 3.6);
  if (NB.length) sgBeams(c, NB, wood, woodDD, W, true);
  if (b >= 0.3) {   // the cross beams' ends, a patch nailed over a crack, goo, and a skull on the front for show
    for (const x of [-40, 34]) { fillRR(c, x - 3.6, -27.6, 7.2, 7.2, 1, woodDD); circle(c, x, -24, 2, wood); }
    if (!W) {
      fillRR(c, -26, -27, 11, 6, 0.8, C.woodL);
      c.strokeStyle = '#2a2420'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-25, -26); c.lineTo(-23, -24); c.moveTo(-23, -26); c.lineTo(-25, -24); c.moveTo(-18, -26); c.lineTo(-16, -24); c.moveTo(-16, -26); c.lineTo(-18, -24); c.stroke();
    }
  }
  if (b >= 0.6) { if (!W) sgGoo(c, [-6, 9, 26], -20.6, [3.4, 5.6, 2.6]); sgSkull(c, 53.5, -24.5, 4.2, W); }
  // ---- the crew, the near wheels (or blocks)
  if (done) {
    // the trigger man between the wheels: holding the release rope, yanking it when it throws
    const yank = throwing ? 1 : wind ? 0.55 + Math.sin(G.t * 16) * 0.15 : clamp(A * 1.4 - 0.2, 0, 1), rx = -38, ry = -28.5, bxp = -11;
    const lean = moving ? 0.5 : lerp(0.12 + Math.sin(G.t * 2.2 + ph) * 0.04, -0.35, yank);
    const hx = moving ? 11 : lerp(9, 4, yank), hy = moving ? -24 : -21 + yank;
    c.strokeStyle = W || SG.rope; c.lineWidth = 1.2; c.beginPath(); c.moveTo(rx, ry);
    const hwx = bxp - hx * 0.95, hwy = hy * 0.95;   // (its hand in the world: it faces back towards the latch)
    if (!moving) { c.quadraticCurveTo((rx + hwx) / 2, Math.max(ry, hwy) + 6 * (1 - yank), hwx, hwy); c.stroke(); }
    else { c.quadraticCurveTo(rx + 4, ry + 8, rx + 2, ry + 12); c.stroke(); }
    if (moving) sgCrew(c, -18, 0, 0.95, 1, 0.55, [-5 + Math.sin(z.walkT * 1.5 + 2) * 5, -Math.max(0, Math.cos(z.walkT * 1.5 + 2)) * 2.5, -5 - Math.sin(z.walkT * 1.5 + 2) * 5, -Math.max(0, -Math.cos(z.walkT * 1.5 + 2)) * 2.5], [16, -24, 14, -23], 0, 0, 2, 1, 0.4, eye, C, W);
    else sgCrew(c, bxp, 0, 0.95, -1, lean, [3 - yank * 2, 0, -4 - yank * 3, 0], [hx, hy, hx - 2, hy + 1.5], 0, 0, 2, 1, throwing ? 1 : 0.3, eye, C, W);
  } else {
    sgHammerer(c, b < 0.3 ? 40 : 37, b < 0.3 ? 0 : -36, 0.95, -1, b < 0.3 ? Math.max(bx1, 26) : b < 0.5 ? 20 : 15, b < 0.3 ? -27.5 : b < 0.5 ? -28 - 33 * pU + 3 : -58, 1.7, ph + 0.5, 1, 1, eye, C, W);
  }
  if (wOn[0]) sgWheel(c, -34, -11, 11, roll, C, W, false); else if (pF > 0.2) sgBlocks(c, -34, -20.5, C, W);
  if (wOn[1]) sgWheel(c, 30, -11, 11, roll, C, W, false); else if (pF > 0.2) sgBlocks(c, 30, -20.5, C, W);
  // the winch man at the back: winds the crank, or pushes when it rolls, cheers when it throws
  if (done) {
    const ca = cranking ? -G.t * 7 + ph : 2.6, kx = SGC.dx + Math.cos(ca) * SGC.crank, ky = SGC.dy + Math.sin(ca) * SGC.crank;
    c.beginPath(); sgBar(c, SGC.dx, SGC.dy, kx, ky, 2); c.fillStyle = W || SG.iron; c.fill();
    circle(c, SGC.dx, SGC.dy, 1.6, W || SG.ironL);
    const wx = -63, s = 0.95, w = (z.walkT || 0) * 1.5;
    if (moving) sgCrew(c, wx, 0, s, 1, 0.7, [-6 + Math.sin(w) * 5, -Math.max(0, Math.cos(w)) * 2.6, -6 - Math.sin(w) * 5, -Math.max(0, -Math.cos(w)) * 2.6], [(-54 - wx) / s, -26 / s, (-55 - wx) / s, -25 / s], 0, 0, 1, 0, 0.4, eye, C, W);
    else if (throwing || (A > 0.6 && !cranking)) sgCrew(c, wx, 0, s, 1, -0.1, [3, 0, -3, 0], [5, -42 + Math.sin(G.t * 14) * 2, -4, -41 - Math.sin(G.t * 14) * 2], 0, 0, 1, 0, 1, eye, C, W);
    else sgCrew(c, wx, 0, s, 1, cranking ? 0.35 + Math.sin(ca) * 0.08 : 0.25, [4, 0, -4, 0], [(kx - wx) / s, ky / s, (kx - 1.5 - wx) / s, ky / s + 1.5], 0, 0, 1, 0, cranking ? 0.6 : 0.2, eye, C, W);
    circle(c, kx, ky, 1.8, W || SG.handle);
  } else {
    sgHammerer(c, -64, 0, 0.95, 1, b < 0.3 ? Math.min(bx0, -44) : -48, b < 0.3 ? -27.5 : b < 0.6 ? -27.5 : -36, 1.45, ph, 1, 0, eye, C, W);
    // the plan of what's still to build
    const segs = [], rings = [];
    if (pU < 1) segs.push(18, -24 - 33 * pU, 18, -57);
    if (pA < 1) { const L0 = SGC.arm * pA, ccs = Math.cos(SGC.cock), csn = Math.sin(SGC.cock); segs.push(SGC.px + ccs * L0, SGC.py + csn * L0, SGC.px + ccs * SGC.arm, SGC.py + csn * SGC.arm); }
    if (!wOn[0]) rings.push(-34, -11, 11);
    if (!wOn[1]) rings.push(30, -11, 11);
    sgPlan(c, segs, rings, W);
  }
}
// The smashed catapult: its front wheels gone so the frame has dropped onto its nose, the side beam snapped, the arm broken
// with its bucket on the ground, an upright down, a wheel lying flat, planks flying in the first moment, smoke and flames.
function sgCatapultWreck(c, z, C, W, ph) {
  const t = z.deadT || 0, k = Math.min(1, t / 0.3), wood = W || C.wood, woodDD = W || C.woodDD;
  sgWheel(c, -28, -15, 10, 0, C, W, true);
  sgFlatWheel(c, 48 + Math.min(t, 0.5) * 30, -3, 11, C, W);
  // the far beam and the frame on its nose: rear half still on its wheel, the front half tipped down onto the ground
  const fa = 0.36 * k, fx = -4, fy = -24;
  sgBeams(c, [-50, -28, -2, -26, 6, fx + 2, fy - 3, fx + 2 + Math.cos(fa) * 52, fy - 3 + Math.sin(fa) * 52, 6], W || C.woodF, woodDD, W, false);
  // the arm snapped: a stump on the pivot, the rest on the ground at the back with its bucket
  circle(c, SGC.px, SGC.py, 6.2, W || SG.ropeD); circle(c, SGC.px, SGC.py, 4.8, W || SG.rope);
  sgBeams(c, [SGC.px, SGC.py, SGC.px - 12, SGC.py - 14, 6, -60, -4, -20, -12 + 4 * (1 - k), 5.5, 20, -26 + 18 * k, 18 + 34 * Math.cos(1.2 * k + 0.1), -26 + 18 * k - 34 * Math.cos(1.25 * k), 5], wood, woodDD, W, true);
  c.fillStyle = W || woodDD; c.beginPath(); c.arc(-64, -6, 7.6, 0, Math.PI); c.closePath(); c.fill();   // the bucket, upside down
  poly(c, [SGC.px - 12, SGC.py - 14, SGC.px - 15, SGC.py - 20, SGC.px - 10, SGC.py - 17, SGC.px - 8, SGC.py - 22, SGC.px - 7, SGC.py - 15], W || C.woodL);   // splinters
  sgBeams(c, [-54, -24, -4, -22, 7, fx, fy, fx + Math.cos(fa) * 54, fy + Math.sin(fa) * 54, 7], wood, woodDD, W, true);
  sgWheel(c, -34, -11, 11, 0, C, W, false);
  sgSkull(c, fx + Math.cos(fa) * 56, fy + Math.sin(fa) * 56 - 1, 4, W);
  // planks flying off, then lying about
  for (let i = 0; i < 3; i++) {
    const q = Math.min(t, 0.6), vx = [-70, 40, 95][i], vy = [-190, -230, -150][i], x0 = [-20, 6, 20][i], y0 = [-40, -50, -36][i];
    const x = x0 + vx * q, y = Math.min(-2, y0 + vy * q + 520 * q * q), a = (i - 1) * 0.4 + q * [9, -7, 11][i] * (y < -2 ? 1 : 0.5);
    c.save(); c.translate(x, y); c.rotate(a); fillRR(c, -11, -2, 22, 4, 1, W || (i === 1 ? C.woodL : C.wood)); c.restore();
  }
  if (!W) {
    vehPuffs(c, -14, -30, 5, 0.6, -10, -70, 5, 18, '40,36,32', 0.55, ph);
    vehPuffs(c, 24, -16, 4, 0.7, -6, -56, 4, 14, '60,56,50', 0.45, ph + 0.4);
    vehFlames(c, -16, -26, 20, 12, 3, ph); vehFlames(c, 22, -18, 12, 9, 2, ph + 1.7);
  }
}

// A building site (or a cart of parts) smashed before the machine was finished: its planks thrown about, then lying on
// the ground, what's left of the pile, smoke and a little fire. The crew are gone.
function sgSiteWreck(c, z, C, W, ph, big) {
  const t = z.deadT || 0, q = Math.min(t, 0.6), S = big ? 1.35 : 1, b = clamp(z.build || 0, 0, 1);
  sgPile(c, big ? 50 : 34, Math.ceil(3 * (1 - b)), C, W);
  for (let i = 0; i < 6; i++) {
    const x0 = (i - 2.5) * 17 * S, y0 = -18 - (i % 3) * 16 * S * b, vx = (hash(i * 3.3 + 1) - 0.5) * 240, vy = -110 - hash(i * 1.7 + 2) * 150;
    const x = x0 + vx * q, y = Math.min(-2.5, y0 + vy * q + 540 * q * q), down = y >= -2.5;
    const a = down ? (i & 1 ? Math.PI : 0) + (hash(i * 2.2) - 0.5) * 0.25 : hash(i * 5.1) * 3 + q * (hash(i + 4) - 0.5) * 24;
    c.save(); c.translate(x, y); c.rotate(a); fillRR(c, -13 * S, -2, 26 * S, 4, 1, W || (i & 1 ? C.wood : C.woodL)); c.restore();
  }
  if (!W) {
    vehPuffs(c, 0, -12, 5, 0.6, -10, -60, 4, 15, '50,46,40', 0.5, ph);
    vehFlames(c, -6, -4, 18 * S, 10, 3, ph);
  }
}
// ---- The trebuchet ----------------------------------------------------------------------------------------------------
// A big tall trebuchet on a wheeled base: an A-frame (a near one and a darker far one), a long throwing beam on an iron
// axle with a heavy box of rocks and junk hanging from its short end and a sling on its long end holding a burning ball
// of junk; a winch with a hand wheel at the back. The beam turns about SGT.p: wound down (SGT.cock) its long end is down
// at the back, the sling lying forward along the base; thrown (SGT.fire) it has swung up and over, the box down, the sling
// flung out in front (the fireball leaves from SG_SHOT.trebuchet). Crew: the winch man and the trigger man.
const SGT = { px: 0, py: -106, long: 78, short: 24, cock: 2.52, fire: 5.13, sling: 31.4, pouch: [-38, -42], dx: -62, dy: -40, wheel: 8 };
function drawZombieTrebuchet(c, z, k, atk) {
  const C = sgCols(z), W = k.fl ? '#ffffff' : '', ph = z.phase || 0, eye = z.eye || (z.T && z.T.eye) || '#ff3b2e';
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (z.dead && z.build !== undefined && z.build < 1) sgSiteWreck(c, z, C, W, ph, true);
  else sgTrebuchet(c, z, C, W, ph, eye, z.dead ? 1 : z.build === undefined ? 1 : clamp(z.build, 0, 1));
  c.restore();
}
// The A-frame's beams (near: dx = dy = 0; far: moved back up a little), as far as it has been built.
function sgTrebFrame(c, dx, dy, pBase, pLeg, pTie, col, edge, W, detail) {
  const B = [];
  if (pBase >= 1) B.push(-76 + dx, -30 + dy, 74 + dx, -30 + dy, detail ? 9 : 8);
  else if (pBase > 0) B.push(-76 + dx, -30 + dy, -76 + dx + 75 * pBase, -30 + dy, detail ? 9 : 8, 74 + dx - 75 * pBase, -30 + dy, 74 + dx, -30 + dy, detail ? 9 : 8);
  if (pLeg > 0) B.push(-36 + dx, -30 + dy, -36 + dx + 33 * pLeg, -30 + dy - 74 * pLeg, 7, 34 + dx, -30 + dy, 34 + dx - 31 * pLeg, -30 + dy - 74 * pLeg, 7);
  if (pTie > 0) B.push(-23 + dx, -66 + dy, -23 + dx + 45 * pTie, -66 + dy, 5, -70 + dx, -32 + dy, -70 + dx + 43 * pTie, -32 + dy - 28 * pTie, 5, 68 + dx, -32 + dy, 68 + dx - 43 * pTie, -32 + dy - 28 * pTie, 5);
  if (B.length) sgBeams(c, B, col, edge, W, detail);
}
function sgTrebuchet(c, z, C, W, ph, eye, b) {
  if (!z.dead && b <= 0 && Math.abs(z.vx || 0) > 3) { sgCart(c, z, C, W, ph, eye, true); return; }   // still rolling its parts out to the spot
  const dead = z.dead, done = b >= 1, P = (a, e) => clamp((b - a) / (e - a), 0, 1), roll = dead ? 0 : (z.walkT || 0) * 0.71;
  const moving = done && !dead && Math.abs(z.vx || 0) > 3, throwing = done && !dead && z.pose === 1;
  const A = done && !dead ? sgEase(z, throwing ? 1 : 0, 10, 0.8) : 0, hitT = z.sgHit !== undefined ? G.t - z.sgHit : 9;
  const wind = done && !dead && !throwing && A === 0 && z.throwT > 0;   // winding up (siege.js z.throwT): the trigger man pulls
  const cranking = done && !dead && !throwing && A > 0, loaded = done && !dead && !throwing && A === 0;
  const dt = dead ? z.deadT || 0 : 0, kd = Math.min(1, dt / 0.45), kk = kd * kd * (3 - 2 * kd);
  const wood = W || C.wood, woodD = W || C.woodD, woodDD = W || C.woodDD;
  const pBase = P(0.02, 0.25), pLeg = P(0.25, 0.48), pTie = P(0.4, 0.55), pBeam = P(0.55, 0.7);
  const wOn = [b >= 0.8, b >= 0.86, b >= 0.76, b >= 0.84];   // near back, near front, far back, far front
  const th = dead ? SGT.cock : lerp(SGT.cock, SGT.fire, throwing ? A * A : A) + (wind ? Math.sin(G.t * 41) * 0.008 : 0), cs = Math.cos(th), sn = Math.sin(th);
  if (!done) sgPile(c, 84, Math.ceil(5 * (1 - b)), C, W);
  // ---- far wheels and far frame
  if (wOn[2] && !dead) sgWheel(c, -44, -18, 13, roll, C, W, true); else if (pBase > 0.3 && !dead) sgBlocks(c, -44, -31, C, W);
  if (wOn[3]) sgWheel(c, 54, -18, 13, roll, C, W, true); else if (pBase > 0.3) sgBlocks(c, 54, -31, C, W);
  c.save();
  if (dead) { c.translate(70, -16); c.rotate(-0.14 * kk); c.translate(-70, 16 + 4 * kk); }   // its back end drops (a wheel's broken off) and it leans back
  sgTrebFrame(c, 5, -4, pBase, pLeg, pTie, W || C.woodF, W || C.woodDD, W, false);
  // scaffolding and a ladder up to the top while it's built
  if (!done && b > 0.12 && b < 0.97) {
    c.beginPath(); sgBar(c, -18, 0, -18, -118, 2.4); sgBar(c, 18, 0, 18, -118, 2.4); sgBar(c, -21, -62, 21, -62, 3); sgBar(c, -21, -98, 21, -98, 3); sgBar(c, -18, -62, 18, -98, 1.6);
    c.fillStyle = W || C.woodL; c.fill();
    if (!W) { c.fillStyle = SG.rope; for (const [x, y] of [[-18, -62], [18, -62], [-18, -98], [18, -98]]) c.fillRect(x - 1.8, y - 2.4, 3.6, 4.8); }
  }
  // the winch: a drum with rope on it
  if (b >= 0.6) {
    sgBeams(c, [SGT.dx, -30, SGT.dx, SGT.dy, 4], woodD, woodDD, W, false);
    circle(c, SGT.dx, SGT.dy, 6.5, woodD); circle(c, SGT.dx, SGT.dy, 5, W || SG.rope);
    if (!W) { c.strokeStyle = SG.ropeD; c.lineWidth = 0.7; c.beginPath(); for (let i = -4; i <= 4; i += 1.6) { c.moveTo(SGT.dx + i, SGT.dy - 4.6); c.lineTo(SGT.dx + i + 0.9, SGT.dy + 4.6); } c.stroke(); }
  }
  if (b >= 0.92 && !dead) sgFlag(c, -73, -34, 6 + 50 * P(0.92, 1), ph, W);
  // ---- the beam, its counterweight and the sling
  const tx = SGT.px + cs * SGT.long, ty = SGT.py + sn * SGT.long, hx = SGT.px - cs * SGT.short, hy = SGT.py - sn * SGT.short;
  if (done && !dead) {   // the winch rope, hooked to the long end while it's wound down
    c.strokeStyle = W || SG.rope; c.lineWidth = 1.4; c.beginPath(); c.moveTo(SGT.dx, SGT.dy - 5);
    if (A < 1) c.lineTo(tx, ty); else c.quadraticCurveTo(SGT.dx - 4, SGT.dy + 2, SGT.dx - 3, SGT.dy + 12);
    c.stroke();
  }
  if (throwing && A < 1) sgSwoosh(c, SGT.px, SGT.py, SGT.long + 6, SGT.cock + 0.2, th, 5, W);
  // the counterweight: a box of rocks and junk hanging from the short end (it swings after a throw)
  if (b >= 0.66 && !dead) {
    const sw = A >= 1 && hitT < 2 ? Math.sin(hitT * 9) * 0.3 * Math.exp(-hitT * 2.2) : cranking ? Math.sin(G.t * 3 + ph) * 0.04 : 0;
    c.save(); c.translate(hx, hy); c.rotate(sw);
    c.strokeStyle = W || SG.iron; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-12, 9); c.lineTo(0, 0); c.lineTo(12, 9); c.stroke();
    const nR = Math.floor(7 * P(0.7, 0.86));   // the rocks and junk heaped in it
    if (nR > 0) {
      c.fillStyle = W || '#7c7a80'; c.beginPath();
      for (const [rx, ry, r] of [[-10, 8, 4.6], [9, 7.4, 5], [-2, 7, 5.4], [4, 4.6, 4], [-7, 4.8, 3.6], [11, 4, 3], [-12, 4.5, 2.8]].slice(0, nR)) { c.moveTo(rx + r, ry); c.arc(rx, ry, r, 0, 6.2832); }
      c.fill();
      if (!W && nR > 3) {
        c.fillStyle = 'rgba(255,255,255,0.3)'; c.beginPath(); c.arc(-3.4, 5.2, 2, 0, 6.2832); c.arc(7.6, 5.4, 1.6, 0, 6.2832); c.fill();
        c.strokeStyle = '#26262a'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(1, 6, 6.2, 3.4, -0.25, Math.PI * 0.9, Math.PI * 2.05); c.stroke();   // an old tyre
        sgSkull(c, 12.4, 4, 2.6, W);
      }
    }
    fillRR(c, -15.5, 8, 31, 26, 2, woodDD); fillRR(c, -14, 9.5, 28, 23, 1.5, wood);
    if (!W) {
      c.fillStyle = 'rgba(40,22,8,0.35)'; c.fillRect(-14, 17, 28, 1); c.fillRect(-14, 25, 28, 1);
      c.fillStyle = SG.iron; c.fillRect(-15.5, 8, 3, 26); c.fillRect(12.5, 8, 3, 26); c.fillRect(-15.5, 31, 31, 3);
      c.fillStyle = SG.ironL; for (const [x, y] of [[-14, 11], [14, 11], [-14, 28], [14, 28]]) c.fillRect(x - 0.7, y - 0.7, 1.4, 1.4);
      sgGoo(c, [-6, 5], 34, [4, 2.6]);
    }
    c.restore();
  }
  if (pBeam > 0 && !dead) {
    const l1 = SGT.long * pBeam, l2 = SGT.short * pBeam;
    sgBeams(c, [SGT.px - cs * l2, SGT.py - sn * l2, SGT.px + cs * l1, SGT.py + sn * l1, 7.5], wood, woodDD, W, true);
    if (!W && pBeam >= 1) { c.beginPath(); for (const d of [-18, 22, 50]) sgBar(c, SGT.px + cs * d, SGT.py + sn * d, SGT.px + cs * (d + 2.4), SGT.py + sn * (d + 2.4), 9); c.fillStyle = SG.iron; c.fill(); }
  }
  if (dead) {   // the beam snapped: the short end still on the axle, the long half on the ground, the box crashed down
    sgBeams(c, [SGT.px + 18, SGT.py - 12, SGT.px - 26, SGT.py + 16, 7.5], wood, woodDD, W, true);
    poly(c, [SGT.px - 26, SGT.py + 12, SGT.px - 31, SGT.py + 22, SGT.px - 25, SGT.py + 18, SGT.px - 22, SGT.py + 24, SGT.px - 21, SGT.py + 17], W || C.woodL);
  }
  // ---- the near frame over it all, and the axle
  sgTrebFrame(c, 0, 0, pBase, pLeg, pTie, wood, woodDD, W, true);
  if (b >= 0.48) {
    circle(c, SGT.px, SGT.py, 5.4, W || SG.iron); circle(c, SGT.px, SGT.py, 2.2, W || SG.ironL);
    if (!W) { c.fillStyle = SG.iron; c.fillRect(-9, -103, 18, 3); }
  }
  // the sling: two cords from the long end to a leather pouch; the burning ball in it while it's loaded
  // (drawn in front of the near frame, so you can see what's coming)
  if (b >= 0.9 && !dead) {
    let ux, uy, open = 0;
    if (A <= 0) { ux = SGT.pouch[0]; uy = SGT.pouch[1]; }
    else { const sa = lerp(0.55, -0.35, throwing ? A * A * A : A); ux = tx + Math.cos(sa) * SGT.sling; uy = ty + Math.sin(sa) * SGT.sling; open = throwing ? A : 0; }
    c.strokeStyle = W || '#4a3420'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(tx, ty); c.lineTo(ux - 5, uy - 1 - open * 3); c.moveTo(tx, ty); c.lineTo(ux + 5, uy - 1 + open * 6); c.stroke();
    if (loaded) { c.save(); c.translate(ux, uy - 4); sgDrawFireballShot(c, 8.5, G.t + ph, undefined, W); c.restore(); }
    c.fillStyle = W || '#5a3a22'; c.beginPath(); c.ellipse(ux, uy, 6.5, 3 + open * 0.5, open * 0.6, 0, Math.PI); c.fill();
  }
  if (b >= 0.3 && !W) {   // the base's beam ends, a patch, goo, a skull on its nose
    fillRR(c, -10, -33.5, 12, 7, 0.8, C.woodL);
    c.strokeStyle = '#2a2420'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-9, -32.5); c.lineTo(-7, -30.5); c.moveTo(-7, -32.5); c.lineTo(-9, -30.5); c.moveTo(-1, -32.5); c.lineTo(1, -30.5); c.moveTo(1, -32.5); c.lineTo(-1, -30.5); c.stroke();
    sgGoo(c, [-48, 20, 42], -25.6, [3, 5.4, 2.4]);
  }
  if (b >= 0.6) sgSkull(c, 77, -30.5, 4.6, W);
  if (dead) {   // the box of rocks smashed on the ground in front of it, rocks spilled
    c.fillStyle = W || '#7c7a80'; c.beginPath(); for (const [rx, r] of [[2, 4.6], [12, 3.6], [-9, 4], [20, 3]]) { c.moveTo(rx + r, -r); c.arc(rx, -r, r, 0, 6.2832); } c.fill();
    c.save(); c.translate(-2, -6); c.rotate(-0.25); fillRR(c, -14, -6, 28, 12, 1.5, woodDD); fillRR(c, -12, -4.5, 24, 9, 1, wood); c.restore();
  }
  c.restore();
  // ---- the crew and the near wheels
  if (done && !dead) {
    const yank = throwing ? 1 : wind ? 0.55 + Math.sin(G.t * 16) * 0.15 : clamp(A * 1.4 - 0.2, 0, 1), bxp = -12, rx = A < 1 ? tx + 2 : -60, ry = A < 1 ? ty + 3 : -36;
    const lean = moving ? 0.5 : lerp(0.12 + Math.sin(G.t * 2.2 + ph) * 0.04, -0.35, yank), hx2 = lerp(9, 4, yank), hy2 = -21 + yank;
    if (!moving) {
      const hwx = bxp - hx2, hwy = hy2;
      c.strokeStyle = W || SG.rope; c.lineWidth = 1.2; c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo((rx + hwx) / 2, Math.max(ry, hwy) + 8 * (1 - yank), hwx, hwy); c.stroke();
      sgCrew(c, bxp, 0, 1, -1, lean, [3 - yank * 2, 0, -4 - yank * 3, 0], [hx2, hy2, hx2 - 2, hy2 + 1.5], 0, 0, 2, 1, throwing ? 1 : 0.3, eye, C, W);
    } else {
      const w = (z.walkT || 0) * 1.5 + 2;
      sgCrew(c, -20, 0, 1, 1, 0.55, [-5 + Math.sin(w) * 5, -Math.max(0, Math.cos(w)) * 2.5, -5 - Math.sin(w) * 5, -Math.max(0, -Math.cos(w)) * 2.5], [16, -30, 14, -29], 0, 0, 2, 1, 0.4, eye, C, W);
    }
  } else if (!done) {
    // building: one on the ladder up the front leg, one at the front of the base
    const top = -30 - 74 * pLeg, lyF = clamp(-(top + 30) * 0.55, 0, 52);
    if (b > 0.12) {
      c.beginPath(); sgBar(c, 26, 0, 30, -108, 2); sgBar(c, 36, 0, 40, -108, 2);
      for (let y = -8; y > -104; y -= 9) sgBar(c, 26 - y * 0.037, y, 36 - y * 0.037, y, 1.4);
      c.fillStyle = W || C.woodL; c.fill();
    }
    const legX = y => 34 - ((-30 - y) / 74) * 31;   // the front leg's x at height y
    const ty2 = clamp(top + 6, -100, -40);
    if (b < 0.25) { const tip = 74 - 75 * pBase; sgHammerer(c, tip - 17, 0, 1, 1, tip + 1, -33, 1.6, ph + 0.3, 1, 1, eye, C, W); }   // along the base as it goes down
    else sgHammerer(c, 32 + lyF * 0.037, -lyF, 1, -1, b < 0.55 ? legX(ty2) : 6, b < 0.55 ? ty2 : -100, 1.6, ph + 0.3, 1, 1, eye, C, W);   // then up the ladder
  }
  if (wOn[0] && !dead) sgWheel(c, -50, -14, 14, roll, C, W, false); else if (pBase > 0.3 && !dead) sgBlocks(c, -50, -25.5, C, W);
  if (wOn[1] || dead) sgWheel(c, 48, -14, 14, roll, C, W, false); else if (pBase > 0.3) sgBlocks(c, 48, -25.5, C, W);
  if (done && !dead) {   // the winch man: turns the hand wheel, pushes when it rolls, cheers when it throws
    const wa = cranking ? -G.t * 4.5 + ph : 0.4, R = SGT.wheel, s = 1, wx = -82, w = (z.walkT || 0) * 1.5;
    circle(c, SGT.dx, SGT.dy, R + 1.2, W || C.woodDD);
    c.fillStyle = W || C.wood; c.beginPath(); c.moveTo(SGT.dx + R - 1, SGT.dy); c.arc(SGT.dx, SGT.dy, R - 1, 0, 6.2832); c.moveTo(SGT.dx + R - 3.4, SGT.dy); c.arc(SGT.dx, SGT.dy, R - 3.4, 0, 6.2832, true); c.fill();
    c.beginPath(); for (let i = 0; i < 4; i++) { const a = wa + i * 1.5708; sgBar(c, SGT.dx, SGT.dy, SGT.dx + Math.cos(a) * (R + 3), SGT.dy + Math.sin(a) * (R + 3), 1.8); } c.fillStyle = W || C.woodD; c.fill();
    circle(c, SGT.dx, SGT.dy, 2, W || SG.iron);
    const g1 = wa + Math.PI, g2 = wa + Math.PI * 1.5, k1x = SGT.dx + Math.cos(g1) * (R + 2.4), k1y = SGT.dy + Math.sin(g1) * (R + 2.4), k2x = SGT.dx + Math.cos(g2) * (R + 2.4), k2y = SGT.dy + Math.sin(g2) * (R + 2.4);
    if (moving) sgCrew(c, wx + 6, 0, s, 1, 0.7, [-6 + Math.sin(w) * 5, -Math.max(0, Math.cos(w)) * 2.6, -6 - Math.sin(w) * 5, -Math.max(0, -Math.cos(w)) * 2.6], [-76 - wx - 6, -30, -77 - wx - 6, -29], 0, 0, 1, 0, 0.4, eye, C, W);
    else if (throwing || (A > 0.6 && !cranking)) sgCrew(c, wx, 0, s, 1, -0.1, [3, 0, -3, 0], [5, -42 + Math.sin(G.t * 14) * 2, -4, -41 - Math.sin(G.t * 14) * 2], 0, 0, 1, 2, 1, eye, C, W);
    else sgCrew(c, wx + 4, 0, s, 1, 0.3, [4, 0, -4, 0], [k1x - wx - 4, k1y, k2x - wx - 4, k2y], 0, 0, 1, 2, cranking ? 0.6 : 0.2, eye, C, W);
  } else if (!done) {
    sgHammerer(c, -86, 0, 1, 1, b < 0.25 ? Math.min(-75 + 75 * pBase, -67) : b < 0.6 ? -70 : SGT.dx - 4, b < 0.6 ? -34 : SGT.dy + 2, 1.4, ph, 1, 0, eye, C, W);
    sgHammerer(c, 96, 0, 1, -1, 74, -33, 1.55, ph + 0.6, 2, 2, eye, C, W);
    const segs = [], rings = [];
    if (pLeg < 1) segs.push(-36 + 33 * pLeg, -30 - 74 * pLeg, -3, -104, 34 - 31 * pLeg, -30 - 74 * pLeg, 3, -104);
    if (pBeam < 1) { const c0 = Math.cos(SGT.cock), s0 = Math.sin(SGT.cock); segs.push(SGT.px + c0 * SGT.long * pBeam, SGT.py + s0 * SGT.long * pBeam, SGT.px + c0 * SGT.long, SGT.py + s0 * SGT.long, SGT.px - c0 * SGT.short * pBeam, SGT.py - s0 * SGT.short * pBeam, SGT.px - c0 * SGT.short, SGT.py - s0 * SGT.short); }
    if (!wOn[0]) rings.push(-50, -14, 14);
    if (!wOn[1]) rings.push(48, -14, 14);
    sgPlan(c, segs, rings, W);
  }
  if (dead) {
    sgFlatWheel(c, -64 - Math.min(dt, 0.5) * 30, -3, 14, C, W);
    // the long half of the beam on the ground, the sling's ball spilled and burning
    const q = Math.min(dt, 0.5);
    sgBeams(c, [-80, -4, -24 + 10 * (1 - kk), -16 - 40 * (1 - kk), 7], wood, woodDD, W, true);
    for (let i = 0; i < 3; i++) {
      const x = [-30, 10, 40][i] + [-80, 30, 90][i] * q, y = Math.min(-2, [-90, -110, -70][i] + [-160, -200, -120][i] * q + 520 * q * q);
      c.save(); c.translate(x, y); c.rotate((i - 1) * 0.5 + q * [8, -9, 10][i]); fillRR(c, -12, -2, 24, 4, 1, W || (i === 1 ? C.woodL : C.wood)); c.restore();
    }
    if (!W) {
      vehPuffs(c, -10, -80, 6, 0.5, -14, -100, 6, 22, '38,34,30', 0.55, ph);
      vehPuffs(c, -50, -20, 4, 0.7, -8, -60, 4, 15, '60,56,50', 0.45, ph + 0.4);
      vehFlames(c, -46, -10, 22, 14, 3, ph); vehFlames(c, 4, -64, 16, 12, 3, ph + 1.3); vehFlames(c, 30, -30, 12, 9, 2, ph + 2.2);
    }
  }
}

// ---- The siege tower ---------------------------------------------------------------------------------------------------
// A tall wooden siege tower on big wheels, taller than any wall: patched planks and stitched animal hides, arrow slits with
// zombie eyes peering out, a window with a zombie waving out of it, a top floor full of zombies behind a plank parapet
// with battlements, a skull flag, and a drawbridge ramp on its front: up while it rolls, z.pose 1 = DOWN, laid forward
// onto the wall (its walking surface at y SG_RAMP.y = -150, from the doorway at x 30-42 to its tip at x 94), held by
// chains. Three zombies push it from behind on a push bar. Dead: its back wheels break, it lurches over backwards, the top
// floor comes apart, planks fall, smoke and flames.
const SGS = { hx: 42, hy: -150, ramp: 52, pull: [40, -206] };
function drawZombieSiegeTower(c, z, k, atk) {
  const C = sgCols(z), W = k.fl ? '#ffffff' : '', ph = z.phase || 0, eye = z.eye || (z.T && z.T.eye) || '#ff3b2e';
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  sgTower(c, z, C, W, ph, eye);
  c.restore();
}
// Little zombie heads and bare arms, in a handful of fills (the siege tower's crowd): H = [x, y, r, open, ...] heads facing
// +x, centred on (x, y), r = half their size, open = the mouth; A = [x0, y0, x1, y1, ...] arms with a hand at (x1, y1).
function sgHeads(c, H, A, skin, eye, W) {
  c.beginPath();
  for (let i = 0; i < H.length; i += 4) { const r = H[i + 2]; sgRR(c, H[i] - r, H[i + 1] - r, r * 2, r * 2, r * 0.8); }
  for (let i = 0; i < A.length; i += 4) { capsule(c, A[i], A[i + 1], A[i + 2], A[i + 3], 1.9); sgDot(c, A[i + 2], A[i + 3], 2.4); }
  c.fillStyle = W || skin; c.fill();
  const ga = c.globalAlpha;
  for (let pass = 0; pass < 2; pass++) {
    c.fillStyle = eye; c.globalAlpha = pass ? ga : ga * 0.35; c.beginPath();
    for (let i = 0; i < H.length; i += 4) {
      const x = H[i], y = H[i + 1] - H[i + 2] * 0.18, r = H[i + 2], r1 = r * (pass ? 0.25 : 0.55), r2 = r * (pass ? 0.21 : 0.45);
      c.moveTo(x + r * 0.55 + r1, y); c.arc(x + r * 0.55, y, r1, 0, 6.2832); c.moveTo(x + r2, y - r * 0.05); c.arc(x, y - r * 0.05, r2, 0, 6.2832);
    }
    c.fill();
  }
  c.globalAlpha = ga;
  c.fillStyle = W || SG.mouth; c.beginPath();
  for (let i = 0; i < H.length; i += 4) { const r = H[i + 2]; c.rect(H[i], H[i + 1] + r * 0.4, r * 0.85, r * (0.22 + H[i + 3] * 0.4)); }
  c.fill();
}
function sgTower(c, z, C, W, ph, eye) {
  const dead = z.dead, dt = dead ? z.deadT || 0 : 0, kd = Math.min(1, dt / 0.8), fall = kd * kd * (3 - 2 * kd);
  const moving = !dead && Math.abs(z.vx || 0) > 3, roll = (z.walkT || 0) * 0.56, w = (z.walkT || 0) * 1.4;
  const a = dead ? 0 : sgEase(z, z.pose === 1 ? 1 : 0, 2.2, 1.3), hitT = z.sgHit !== undefined ? G.t - z.sgHit : 9;
  const wood = W || C.wood, woodD = W || C.woodD, woodDD = W || C.woodDD, skin = W || C.skin;
  c.save();
  if (dead) { c.translate(28, 0); c.rotate(-0.34 * fall); c.translate(-28, 3 * fall); }   // it lurches back about its front wheel
  if (!dead) sgWheel(c, -20, -21, 17, roll, C, W, true);
  sgWheel(c, 34, -21, 17, dead ? 0 : roll, C, W, true);
  // ---- the body: a wall of planks (patched), the frame over it, the chassis and the push bar
  if (!dead) fillRR(c, -38, -192, 76, 44, 1, W || SG.inside);   // the top floor's dark inside, behind its posts
  poly(c, [-45, -42, 45, -42, 39, -150, -39, -150], woodDD);
  poly(c, [-43.6, -43, 43.6, -43, 37.8, -149, -37.8, -149], wood);
  if (!W) {
    c.strokeStyle = 'rgba(30,16,6,0.45)'; c.lineWidth = 1; c.beginPath();
    for (let y = -51, i = 0; y > -150; y -= 9, i++) { const e = 43.6 - (5.8 * (-43 - y)) / 106; c.moveTo(-e, y); c.lineTo(e, y); const sx = -30 + ((i * 23) % 60); c.moveTo(sx, y); c.lineTo(sx, y + 9); }
    c.stroke();
    c.fillStyle = C.woodL; c.beginPath(); for (const [x, y, w2] of [[-30, -132, 16], [10, -78, 14], [-22, -60, 12]]) c.rect(x, y, w2, 8); c.fill();   // newer planks nailed over holes
    c.fillStyle = '#2a2420'; c.beginPath(); for (const [x, y] of [[-29, -131], [-15.5, -131], [11, -77], [23, -77], [-21, -59], [-11, -59]]) { c.moveTo(x + 0.8, y); c.arc(x, y, 0.8, 0, 6.2832); c.moveTo(x + 0.8, y + 6); c.arc(x, y + 6, 0.8, 0, 6.2832); } c.fill();
    poly(c, [-43.6, -43, -31, -43, -26, -149, -37.8, -149], 'rgba(0,0,0,0.16)');   // shade along the back
  }
  const FR = [-50, -38, 50, -38, 10, -46, -32, dead ? -66 : -94, dead ? -26 : -32, 5,   // the chassis, the push bar
    -45, -38, -39, -150, 6, 45, -38, 39, -208, 6, -1, -42, -1, -150, 4, -44, -96, 42, -96, 5, -43, -46, -2, -92, 3.5, -2, -46, -43, -92, 3.5, -40, -150, 40, -150, 6];
  if (!dead) FR.push(-39, -148, -39, -206, 6, -1, -150, -1, -194, 4, -39, -194, 39, -194, 6);   // the top floor's posts and roof beam
  sgBeams(c, FR, woodD, woodDD, W, true);
  // ---- hides stitched over the front half, a skull and crossbones nailed on them
  poly(c, [2, -147, 37, -147, 39, -132, 42, -108, 41, -92, 44, -70, 41, -54, 30, -58, 22, -51, 14, -60, 6, -54, 3, -80, 5, -100, 1, -122], W || SG.hideD);
  poly(c, [4.5, -145, 35.5, -145, 38, -120, 39.5, -98, 41.5, -72, 38.5, -57, 30, -61, 22, -54, 14, -63, 7.5, -57, 5.5, -80, 7.5, -100, 3.6, -122], W || SG.hide);
  if (!W) {
    c.fillStyle = SG.hideL; c.beginPath(); c.ellipse(20, -126, 8, 5, 0.3, 0, 6.2832); c.moveTo(34, -84); c.ellipse(28, -84, 6, 4, -0.2, 0, 6.2832); c.fill();
    c.fillStyle = 'rgba(70,40,20,0.45)'; c.beginPath(); for (const [x, y, r] of [[13, -136, 2.4], [30, -112, 2], [16, -96, 2.8], [33, -70, 1.8], [12, -76, 1.6]]) { c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832); } c.fill();
    c.strokeStyle = '#3a2412'; c.lineWidth = 0.8; c.setLineDash([1.6, 1.6]); c.beginPath(); c.moveTo(6, -104); c.lineTo(38, -102); c.moveTo(22, -145); c.lineTo(24, -104); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#2a2420'; c.beginPath(); for (const x of [6, 16, 26, 34]) c.rect(x - 1, -147, 2, 2.5); c.fill();   // the pegs it hangs from
    c.strokeStyle = SG.bone; c.lineWidth = 2; c.beginPath(); c.moveTo(14, -103); c.lineTo(30, -97); c.moveTo(30, -103); c.lineTo(14, -97); c.stroke();
  }
  sgSkull(c, 22, -116, 5.2, W);
  // ---- arrow slits with eyes peering out (they blink), a window
  c.fillStyle = W || SG.inside; c.beginPath(); sgRR(c, -26.4, -136, 4.8, 16, 2); sgRR(c, -26.4, -82, 4.8, 16, 2); c.fill();
  if (!dead) {
    const ga = c.globalAlpha, bl = Math.sin(G.t * 1.3 + ph) > 0.93 ? 0.2 : 1;
    for (let pass = 0; pass < 2; pass++) {
      const r = pass ? 1.1 : 2.4; c.fillStyle = eye; c.globalAlpha = ga * bl * (pass ? 1 : 0.4); c.beginPath();
      for (const y of [-131.4, -127.4, -77.4, -73.4]) { c.moveTo(-24 + r, y); c.arc(-24, y, r, 0, 6.2832); }
      c.fill();
    }
    c.globalAlpha = ga;
  }
  if (!W) sgGoo(c, [-24.6, -23], -66, [5, 2.8]);
  fillRR(c, -20, -118, 15, 14, 1.5, woodDD); fillRR(c, -18.5, -116.5, 12, 11, 1, W || SG.inside);
  // ---- the top floor: the zombies in it (and the one in the window), a plank parapet, battlements (it comes apart when wrecked)
  c.save();
  if (dead) {
    c.translate(-40, -150); c.rotate(-0.3 * fall); c.translate(40 - 8 * fall, 150 + 6 * fall);
    fillRR(c, -38, -192, 76, 44, 1, W || SG.inside);
    sgBeams(c, [-39, -148, -39, -206, 6, -1, -150, -1, -194, 4, -39, -194, 39, -194, 6], woodD, woodDD, W, true);
  } else {
    const out = a, lean = a * 0.35, H = [], A = [];
    c.fillStyle = W || C.cloth[1][1]; c.beginPath();
    for (let i = 0; i < 3; i++) {
      const x = -25 + i * 18 + out * (6 + i * 3), y = -171 + Math.sin(G.t * 4 + ph + i * 2) * 1.2 - (i === 1 ? 2 : 0);
      capsule(c, x - 1, y + 4, x + lean * 6, y + 16, 5.4);
      const ra = out > 0.3 ? -0.2 + Math.sin(G.t * 9 + i * 2) * 0.25 : -1.9 + Math.sin(G.t * 6 + ph + i * 1.7) * 0.4;
      A.push(x + 2, y + 5, x + 2 + Math.cos(ra) * 10.5, y + 5 + Math.sin(ra) * 10.5);
      H.push(x + lean * 4, y - 3, 6.2, 0.4 + Math.sin(G.t * 5 + i) * 0.3);
    }
    c.fill();
    const wa = -1.2 + Math.sin(G.t * 7 + ph) * 0.5;   // the one in the window waves an arm out of it
    H.push(-12.4, -110 + Math.sin(G.t * 3 + ph) * 0.8, 4.6, 0.6); A.push(-6, -106, -6 + Math.cos(wa) * 9.5, -106 + Math.sin(wa) * 9.5);
    sgHeads(c, H, A, skin, eye, W);
  }
  c.beginPath(); sgBar(c, -20, -104, -5, -104, 2); sgBar(c, -12.5, -118, -12.5, -104, 1.6); c.fillStyle = woodD; c.fill();   // the window's bars
  fillRR(c, -40, -168, 80, 18, 1, woodDD); fillRR(c, -39, -166.5, 78, 15.5, 1, wood);
  if (!W) { c.strokeStyle = 'rgba(30,16,6,0.45)'; c.lineWidth = 0.9; c.beginPath(); for (let x = -30; x < 40; x += 10) { c.moveTo(x, -166); c.lineTo(x + 0.6, -151.5); } c.stroke(); }
  c.beginPath(); for (let x = -40; x < 34; x += 14) c.rect(x, -204, 9, 11); c.fillStyle = woodDD; c.fill();
  c.beginPath(); for (let x = -39; x < 34; x += 14) c.rect(x, -203, 7, 9); c.fillStyle = wood; c.fill();
  if (!dead) sgFlag(c, -30, -204, 36, ph, W);
  c.restore();
  // ---- the drawbridge ramp on its hinge, with its chain up to the pulley on the front post
  const bounce = a >= 1 && hitT < 0.6 ? -Math.abs(Math.sin(hitT * 18)) * 0.12 * Math.exp(-hitT * 7) : 0;
  const phi = dead ? lerp(-1.5, 1.2, fall) : lerp(-Math.PI / 2 + 0.02, 0.055, a * a) + bounce, ux = Math.cos(phi), uy = Math.sin(phi), vx = -uy, vy = ux;
  const H0 = SGS.hx, Hy = SGS.hy, L = SGS.ramp, tipX = H0 + ux * L, tipY = Hy + uy * L;
  if (a > 0.05 && !dead) fillRR(c, 31, -192, 11, 42, 1, W || SG.inside);   // the doorway behind it
  c.beginPath(); sgBar(c, H0 + vx * 3, Hy + vy * 3, tipX + vx * 3, tipY + vy * 3, 7.5); c.fillStyle = woodDD; c.fill();
  c.beginPath(); sgBar(c, H0 + vx * 3 + ux, Hy + vy * 3 + uy, tipX + vx * 3 - ux, tipY + vy * 3 - uy, 5.6); c.fillStyle = wood; c.fill();
  if (!W) {
    c.fillStyle = C.woodDD; c.beginPath(); for (let d = 6; d < L - 2; d += 7) sgBar(c, H0 + ux * d - vx * 0.6, Hy + uy * d - vy * 0.6, H0 + ux * d + vx * 1.2, Hy + uy * d + vy * 1.2, 2.2); c.fill();   // cleats to climb on
    c.fillStyle = SG.iron; c.beginPath(); for (const d of [10, L - 8]) sgBar(c, H0 + ux * d + vx * 0.4, Hy + uy * d + vy * 0.4, H0 + ux * d + vx * 6.4, Hy + uy * d + vy * 6.4, 3); c.fill();
  }
  circle(c, H0, Hy + 1, 2.6, W || SG.iron);
  if (!dead) {   // the chain
    c.save(); c.setLineDash([2.2, 1.4]); c.strokeStyle = W || '#2a292e'; c.lineWidth = 1.6; c.beginPath();
    c.moveTo(SGS.pull[0], SGS.pull[1]); c.lineTo(tipX + vx * 1.5, tipY + vy * 1.5); c.stroke(); c.restore();
    circle(c, SGS.pull[0], SGS.pull[1], 3, W || SG.iron);
  }
  if (a > 0.95 && !dead && !W && hitT < 0.6) {   // dust where it slammed down
    const u = hitT / 0.6;
    c.fillStyle = `rgba(200,180,140,${0.6 * (1 - u)})`; c.beginPath(); for (let i = 0; i < 3; i++) { const px = tipX - 6 + i * 6 + (i - 1) * u * 8, py = tipY + 4 - u * 6, r = 2 + u * 4; c.moveTo(px + r, py); c.arc(px, py, r, 0, 6.2832); } c.fill();
  }
  // ---- the near wheels
  if (!dead) sgWheel(c, -26, -18, 18, roll, C, W, false);
  sgWheel(c, 28, -18, 18, dead ? 0 : roll, C, W, false);
  c.restore();
  // ---- two zombies pushing on the push bar (they walk when it rolls, lean on it when it's stopped)
  if (!dead) {
    for (let i = 0; i < 2; i++) {
      const x = i ? -82 : -62, wp = w + i * 2.4, lean = moving ? 0.74 : 0.42 + Math.sin(G.t * 1.8 + ph + i) * 0.04, s = 1.04;
      const f = moving ? [-6 + Math.sin(wp) * 5.5, -Math.max(0, Math.cos(wp)) * 2.8, -6 - Math.sin(wp) * 5.5, -Math.max(0, -Math.cos(wp)) * 2.8] : [-3, 0, -9, 0];
      sgCrew(c, x, 0, s, 1, lean, f, [13 / s, -32 / s, 11 / s, -31 / s], 0, 0, i ? 0 : 2, i ? 2 : 0, moving ? 0.5 : 0.2, eye, C, W);
    }
  } else {
    sgFlatWheel(c, -64 - Math.min(dt, 0.5) * 24, -3, 18, C, W);
    for (let i = 0; i < 5; i++) {   // planks falling off it
      const q = Math.min(dt, 0.9), x0 = [-30, 10, -10, 30, -40][i], y0 = [-170, -190, -120, -150, -90][i], vx2 = [-60, 40, -20, 70, -90][i], vy2 = [-120, -80, -60, -140, -40][i];
      const x = x0 + vx2 * q, y = Math.min(-2, y0 + vy2 * q + 420 * q * q);
      c.save(); c.translate(x, y); c.rotate((i - 2) * 0.4 + q * [6, -8, 9, -5, 7][i] * (y < -2 ? 1 : 0.4)); fillRR(c, -11, -2, 22, 4, 1, W || (i & 1 ? C.woodL : C.wood)); c.restore();
    }
    if (!W) {
      vehPuffs(c, -10, -140, 6, 0.5, -16, -100, 7, 26, '38,34,30', 0.55, ph);
      vehPuffs(c, -40, -40, 5, 0.6, -10, -70, 5, 18, '60,56,50', 0.45, ph + 0.4);
      const ca = Math.cos(-0.34 * fall), sa = Math.sin(-0.34 * fall), fx = (x, y) => 28 + ca * (x - 28) - sa * (y + 3 * fall), fy = (x, y) => sa * (x - 28) + ca * (y + 3 * fall);   // (on the tilted tower)
      vehFlames(c, fx(-20, -150), fy(-20, -150), 26, 16, 4, ph); vehFlames(c, fx(-22, -44), fy(-22, -44), 20, 12, 3, ph + 1.3); vehFlames(c, fx(10, -96), fy(10, -96), 14, 10, 2, ph + 2.2);
    }
  }
}

// ---- The shots ---------------------------------------------------------------------------------------------------------
// The catapult's boulder: a big rough grey rock centred on (0, 0), r big (about 16), its shape and cracks turning with rot,
// the light always from the top left (so draw it unrotated: undo drawShots' c.rotate first, like the 'rock' kind does).
const SG_ROCK = [1, 0.84, 1.04, 0.9, 1.08, 0.8, 0.98, 1.06, 0.86, 1.02, 0.92];
function sgRockPath(c, r, rot, sc, ox, oy) {
  const n = SG_ROCK.length; c.beginPath();
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832 + rot, q = r * SG_ROCK[i] * sc, x = Math.cos(a) * q + ox, y = Math.sin(a) * q + oy; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
  c.closePath();
}
function sgDrawBoulderShot(c, r, rot, W) {
  r = r || 16; rot = rot || 0;
  c.lineJoin = 'round';
  sgRockPath(c, r, rot, 1, 0, 0); c.fillStyle = W || '#48464c'; c.fill();
  if (W) { c.lineJoin = 'miter'; return; }
  sgRockPath(c, r, rot, 0.86, -r * 0.07, -r * 0.08); c.fillStyle = '#85838a'; c.fill();
  sgRockPath(c, r, rot, 0.48, -r * 0.26, -r * 0.3); c.fillStyle = '#a6a4a9'; c.fill();
  c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(-r * 0.4, -r * 0.46, r * 0.18, r * 0.09, -0.6, 0, 6.2832); c.fill();
  const cr = Math.cos(rot), sr = Math.sin(rot), X = (u, v) => (cr * u - sr * v) * r, Y = (u, v) => (sr * u + cr * v) * r;
  c.strokeStyle = '#3a383e'; c.lineWidth = Math.max(0.9, r * 0.08); c.beginPath();
  c.moveTo(X(0.1, -0.6), Y(0.1, -0.6)); c.lineTo(X(0.22, -0.22), Y(0.22, -0.22)); c.lineTo(X(0.05, 0.12), Y(0.05, 0.12)); c.lineTo(X(0.32, 0.52), Y(0.32, 0.52));
  c.moveTo(X(0.22, -0.22), Y(0.22, -0.22)); c.lineTo(X(0.55, -0.3), Y(0.55, -0.3));
  c.moveTo(X(-0.62, 0.18), Y(-0.62, 0.18)); c.lineTo(X(-0.3, 0.32), Y(-0.3, 0.32)); c.lineTo(X(-0.26, 0.62), Y(-0.26, 0.62));
  c.stroke();
  c.fillStyle = 'rgba(30,28,34,0.45)'; c.beginPath();   // chips knocked out of it
  for (const [u, v, q] of [[0.5, 0.2, 0.11], [-0.2, -0.55, 0.09], [-0.5, -0.1, 0.07]]) { c.moveTo(X(u, v) + q * r, Y(u, v)); c.arc(X(u, v), Y(u, v), q * r, 0, 6.2832); }
  c.fill();
  c.fillStyle = SG.goo; c.beginPath(); c.ellipse(X(-0.3, 0.55), Y(-0.3, 0.55), r * 0.24, r * 0.12, rot, 0, 6.2832); c.fill();   // a splat of zombie goo
  c.lineJoin = 'miter';
}
// The trebuchet's fireball: a ball of burning junk (tar, rags and broken planks) centred on (0, 0), r big (about 18), its
// flames flickering with t (seconds). ang = the way it's flying (radians, optional): its flames stream out behind it;
// without it they lick upwards. Draw it unrotated (undo drawShots' c.rotate).
function sgDrawFireballShot(c, r, t, ang, W) {
  r = r || 18; t = t || 0;
  const back = ang === undefined ? -Math.PI / 2 : ang + Math.PI, bx = Math.cos(back), by = Math.sin(back);
  if (W) { circle(c, 0, 0, r, W); return; }
  c.save(); c.globalCompositeOperation = 'lighter';
  c.fillStyle = 'rgba(255,110,30,0.2)'; c.beginPath(); c.arc(bx * r * 0.3, by * r * 0.3, r * 1.55, 0, 6.2832); c.fill();
  c.restore();
  // the flames: tongues streaming out behind it like a comet's tail, a red-orange layer then a yellow one
  for (let layer = 0; layer < 2; layer++) {
    const s = layer ? 0.62 : 1;
    c.fillStyle = layer ? '#ffd24a' : '#ff5a14'; c.beginPath();
    for (let i = 0; i < 5; i++) {
      const j = i - 2, f = 0.72 + 0.28 * Math.sin(t * (15 + i * 3.1) + i * 2.1), a0 = back + j * 0.55, a1 = back + j * 0.16 + Math.sin(t * 8 + i * 1.7) * 0.14;
      const L = r * (2.3 - Math.abs(j) * 0.5) * f * s, w = r * 0.52 * s, b0x = Math.cos(a0) * r * 0.55, b0y = Math.sin(a0) * r * 0.55;
      const ex = b0x + Math.cos(a1) * L, ey = b0y + Math.sin(a1) * L, px = -Math.sin(a0) * w, py = Math.cos(a0) * w, mx = b0x + Math.cos(a1) * L * 0.45, my = b0y + Math.sin(a1) * L * 0.45;
      c.moveTo(b0x - px, b0y - py);
      c.quadraticCurveTo(mx - px * 0.9, my - py * 0.9, ex, ey);
      c.quadraticCurveTo(mx + px * 0.9, my + py * 0.9, b0x + px, b0y + py);
      c.closePath();
    }
    c.fill();
  }
  // the junk ball: dark tar with planks sticking out, glowing cracks, tumbling
  const sp = t * 5;
  c.fillStyle = '#ff7a24'; c.beginPath(); c.arc(0, 0, r * 0.86, 0, 6.2832); c.fill();
  c.fillStyle = '#3a2414'; c.beginPath(); c.arc(-bx * r * 0.08, -by * r * 0.08, r * 0.74, 0, 6.2832); c.fill();
  c.fillStyle = '#6a4424'; c.beginPath();
  for (let i = 0; i < 3; i++) { const a = sp + i * 2.1; sgBar(c, Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02, r * 0.2); }
  c.fill();
  c.strokeStyle = '#ffb43a'; c.lineWidth = Math.max(0.8, r * 0.07); c.beginPath();
  for (let i = 0; i < 3; i++) { const a = sp * 0.7 + i * 2.3 + 1; c.moveTo(Math.cos(a) * r * 0.1, Math.sin(a) * r * 0.1); c.lineTo(Math.cos(a + 0.3) * r * 0.45, Math.sin(a + 0.3) * r * 0.45); c.lineTo(Math.cos(a - 0.1) * r * 0.66, Math.sin(a - 0.1) * r * 0.66); }
  c.stroke();
  c.fillStyle = '#ffe680'; c.beginPath();   // sparks and embers flying off behind it
  for (let i = 0; i < 4; i++) { const u = (t * 2.2 + i / 4) % 1, d = r * (1 + u * 1.8), a = back + (hash(i * 7.3 + Math.floor(t * 2.2 + i / 4)) - 0.5) * 1.2, q = r * 0.09 * (1 - u) + 0.4; c.moveTo(Math.cos(a) * d + q, Math.sin(a) * d); c.arc(Math.cos(a) * d, Math.sin(a) * d, q, 0, 6.2832); }
  c.fill();
}
