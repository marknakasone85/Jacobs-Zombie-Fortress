// Jacob's Zombie Fortress - the rodent kings and the wolf packs (v0.40).
// The owner (2026-12-03): "I guess we can go really insane. Like the Rat King is cool, keep him, but maybe they could be like,
// Hamster King or Guinea Pig King, and then maybe some sort of like harder wolves that are fast but also like jump high and can
// get over things." They come on every difficulty, and the wolves jump EVERY wall, steel too (the owner picked both).
//
// ZOMBIE WOLVES (ZTYPES.wolf, T.leapAll): fast, in packs (T.herd: herdSpawn takes the rest of the pack from tonight's queue,
// so the count stays right; T.pack: howMany multiplies them by the square root of the horde only, like big ones). At any wall
// they leap right over it (fortContact -> wallJump), wood, stone or steel; the pack leader HOWLS first (pose 1, wolfHowl).
// Pictures: drawZombieWolf in js/creatures.js.
//
// THE HAMSTER KING (ZTYPES.hamking, T.ball): rolls inside a giant plastic HAMSTER BALL. The ball is his shield all the way
// round (hurtZombie: every hit goes into it, explosions too, until it cracks); it charges at your walls like the Zombie Bull
// (T.lunge + T.ram). When it cracks (shieldHit -> ballCrack) T.spill baby hamsters pour out and he waddles on, slower, on foot.
// If he dies before the ball cracks (a fall), the hamsters come out then (killZombie). brood counts T.spill.
//
// THE GUINEA PIG KING (ZTYPES.gpking): every few seconds he rears up, "WHEEK WHEEK!" (mummyKingAI, pose 1), and T.raiseN
// zombie guinea pigs burst out from under his cape and run on ahead in a STAMPEDE (raiseMummies' T.raiseRun branch: wild
// for a few seconds: z.rage = faster). The rest of his T.raise come out when he falls.

const WOLF = { howl: 1.2 };
const BALL = { slow: 0.6, spillV: [300, 460] };

// A pack's leader howls before it runs in (herdSpawn calls it for the first wolf of a pack).
function wolfPackSpawn(z) { z.howlT = WOLF.howl; z.pose = 1; z.vx = 0; addText(z.x, z.y - z.h - 16, 'AWOOOOO!', '#ffe14a', 13); Sound.zombie(z, 'screech'); }
function wolfHowl(z, dt) {   // zombies.js, before moving: sitting back and howling
  z.howlT -= dt; z.vx = 0; z.pose = 1; z.kbx *= Math.exp(-6 * dt);
  z.vy = Math.min(z.vy + GRAV * dt, 1400); z.prevY = z.y; z.y += z.vy * dt; z.x = clamp(z.x + z.kbx * dt, 10, G.level.worldW - 10); land(z);
  if (z.howlT <= 0) { z.howlT = 0; z.pose = 0; return false; }
  return true;
}

// The Hamster King's ball cracks open (shieldHit): plastic flies, baby hamsters pour out, and he goes on foot.
function ballCrack(z) {
  z.speed *= BALL.slow; z.chargeT = z.windT = 0; z.pose = 0;
  for (let i = 0; i < 18; i++) addPart({ type: 'goo', x: z.x + rand(-z.w * 0.45, z.w * 0.45), y: z.y - z.h * rand(0.1, 0.95), vx: rand(-280, 280), vy: rand(-420, -120), g: 1400, life: rand(0.6, 1.1), size: rand(2, 5), col: pick(['#e8f4ff', '#bcd8f0', '#ffffff', '#9ec4e4']), floor: true });
  ring(z.x, z.y - z.h * 0.5, 120, '#dff0ff', 0.45); G.shake = Math.max(G.shake, 8);
  addText(z.x, z.y - z.h - 18, 'BALL CRACKED!', '#bfe8ff', 15);
  Sound.play('crack', z.x);
  hamSpill(z);
}
function hamSpill(z) {   // the baby hamsters (all of them, once)
  if (z.spilled || !z.T.spill) return;
  z.spilled = true;
  const n = z.T.spill;
  for (let i = 0; i < n; i++) {
    const b = spawnZombie(z.T.spillType || 'hamster');
    if (!b) continue;
    const off = i - (n - 1) / 2;
    b.x = clamp(z.x + off * 12, 30, G.level.worldW - 30); b.y = b.prevY = z.y - z.h * 0.4;
    b.vy = -rand(BALL.spillV[0], BALL.spillV[1]); b.kbx = off * 70 + rand(-40, 40); b.onGround = false;
  }
}
// Does the ball soak up this hit? (all the way round, explosions and beams too; not while frozen, like the other shields)
const inBall = z => !!z.T.ball && z.shield > 0 && !(z.frozen > 0);
// The Hamster King only charges while he's in his ball.
const canCharge = z => !!z.T.lunge && (!z.T.ball || z.shield > 0);
