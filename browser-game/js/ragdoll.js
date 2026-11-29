// Ragdolls for the Neon Vice skinned cast (Tristan 2026-11-29: "the ragdoll physics should apply in game with tougher weapons").
// Each limb joint is a damped spring (two angles, X and Z) that gets kicked by the hit, flails while the body is in the air,
// bounces when it lands and settles into a sprawled pose; the whole body tumbles (pitch and roll) instead of tipping over
// stiffly. It rides the character's pose hook (userData.ps2.extra), so the skin follows the joints exactly.
// The body's flight itself (launch, slide, walls, windows) stays in mission.js; this only does the joints and the tumble.
//   start(e, power, dir)   power: the weapon's FORCE (3 pistol … 9.5 shotgun, 10 grenade); 7+ is a full ragdoll fling
//   poke(e, power, dir)    a bullet or a shove into a body that is already down: the limbs jerk
//   update(e, f, dt)       every frame for a body with a ragdoll (f = its foe state: y, vy for the landing)
//   clear(e)               a restart: back to a normal standing pose
const X = [1, 0, 0], Z = [0, 0, 1];
const rnd = (a, b) => a + Math.random() * (b - a);
// joints: [bone, side (-1 right, 1 left, 0 middle), rest-sprawl range X, range Z]
const J = [
  ['spine', 0, [-0.15, 0.2], [-0.2, 0.2]], ['chest', 0, [-0.15, 0.15], [-0.15, 0.15]], ['neck', 0, [-0.3, 0.3], [-0.35, 0.35]], ['head', 0, [-0.2, 0.25], [-0.5, 0.5]],
  ['uarmL', 1, [-0.25, 0.15], [0.35, 1.5]], ['farmL', 1, [-0.4, 0], [-0.15, 0.15]], ['uarmR', -1, [-0.25, 0.15], [-1.5, -0.35]], ['farmR', -1, [-0.4, 0], [-0.15, 0.15]],
  ['thighL', 1, [-0.3, 0.05], [0.05, 0.45]], ['shinL', 1, [0, 0.7], [0, 0]], ['thighR', -1, [-0.3, 0.05], [-0.45, -0.05]], ['shinR', -1, [0, 0.7], [0, 0]],
];
const LIMB = new Set(['uarmL', 'farmL', 'uarmR', 'farmR', 'thighL', 'shinL', 'thighR', 'shinR']);
export function createRagdolls() {
  function state(e) { return e.userData.rag; }
  // one pose hook per character: the ragdoll joints (dead or floored) and the hit jolt (alive) both add their angles
  function install(e) {
    const u = e.userData, q = u.ps2; if (!q || q.extra === u.ragExtra && u.ragExtra) return;
    if (u.ragPrev === undefined) u.ragPrev = q.extra || null;
    u.ragExtra = q.extra = (R, rot, ...a) => {
      if (u.ragPrev) u.ragPrev(R, rot, ...a);
      if (u.rag) for (const j of u.rag.j) { if (j.x) rot(j.b, X, j.x); if (j.z) rot(j.b, Z, j.z); }
      if (u.jolt) for (const j of u.jolt.j) { if (j.x) rot(j.b, X, j.x); if (j.z) rot(j.b, Z, j.z); }
    };
  }
  // a living Lampas hit by a shot or a smack: head, spine and limbs whip away from the hit and spring back (a fraction of a second)
  const JOLT = [['spine', 0.5], ['chest', 0.6], ['neck', 0.8], ['head', 1], ['uarmL', 1.2], ['farmL', 0.9], ['uarmR', 1.2], ['farmR', 0.9], ['thighL', 0.35], ['thighR', 0.35]];
  function jolt(e, power = 4, dir = [0, 1]) {
    const u = e.userData; if (!u.ps2 || u.rag) return;
    const fy = e.rotation.y, lx = dir[0] * Math.cos(fy) - dir[1] * Math.sin(fy), lz = dir[0] * Math.sin(fy) + dir[1] * Math.cos(fy), p = Math.min(1.5, power / 5);
    const J2 = u.jolt || (u.jolt = { j: JOLT.map(([b, k]) => ({ b, k, x: 0, z: 0, vx: 0, vz: 0 })), t: 0 });
    for (const j of J2.j) { j.vx += (-lz * 9 + rnd(-3, 3)) * j.k * p; j.vz += (lx * 7 + rnd(-3, 3)) * j.k * p; }
    J2.t = 0.9; install(e);
  }
  function joltTick(e, dt) {
    const J2 = e.userData.jolt; if (!J2) return;
    dt = Math.min(dt, 1 / 30); J2.t -= dt;
    for (const j of J2.j) { j.vx += (-160 * j.x - 13 * j.vx) * dt; j.vz += (-160 * j.z - 13 * j.vz) * dt; j.x += j.vx * dt; j.z += j.vz * dt; j.x = Math.max(-1.2, Math.min(1.2, j.x)); j.z = Math.max(-1, Math.min(1, j.z)); }
    if (J2.t <= 0) e.userData.jolt = null;
  }
  function start(e, power = 5, dir = [0, 1], opts = {}) {
    const u = e.userData, heavy = power >= 7, p = Math.min(1.6, power / 6);
    u.jolt = null;
    if (u.rag && !u.rag.dead) { // already on the floor (knocked down): no new fall, the limbs take the blow where he lies
      const r = u.rag; r.dead = !opts.down; r.settled = false; r.rest = 0;
      for (const j of r.j) { const k = LIMB.has(j.b) ? 1 : 0.5; j.vx += rnd(-11, 11) * p * k; j.vz += rnd(-9, 9) * p * k; }
      r.pv -= 2 * p; r.prv += rnd(-1, 1) * p; return;
    }
    const fy = e.rotation.y, lx = dir[0] * Math.cos(fy) - dir[1] * Math.sin(fy), lz = dir[0] * Math.sin(fy) + dir[1] * Math.cos(fy); // the hit in the body's own frame
    const r = u.rag = {
      t: 0, power, heavy, rest: 0, settled: false, dead: !opts.down,
      j: J.map(([b, s, rx, rz]) => ({ b, s, x: 0, z: 0, tx: rnd(rx[0], rx[1]), tz: rnd(rz[0], rz[1]),
        vx: (LIMB.has(b) ? rnd(-9, 9) - lz * 7 : rnd(-3, 3) - lz * 4) * p, vz: (LIMB.has(b) ? rnd(-7, 7) + s * 5 + lx * 4 : rnd(-3, 3) + lx * 3) * p })),
      // the tumble: pitch goes to lying on the back (-1.5), a heavy hit starts it upright so the body flips over in the air
      px: heavy ? -0.15 : -0.7, pv: -(heavy ? 5 + power * 0.7 : 4), pr: 0, prv: rnd(-1, 1) * (heavy ? power * 0.8 : 2), rollT: rnd(-0.3, 0.3),
    };
    u.body.rotation.x = r.px; u.body.rotation.z = 0;
    install(e);
  }
  function poke(e, power = 4, dir = [0, 1]) {
    const r = state(e); if (!r) return;
    const p = Math.min(1.4, power / 6); r.settled = false; r.rest = 0;
    for (const j of r.j) { const k = LIMB.has(j.b) ? 1 : 0.4; j.vx += rnd(-6, 6) * p * k; j.vz += rnd(-5, 5) * p * k; }
    r.prv += rnd(-1, 1) * p * 0.6;
  }
  function update(e, f, dt) {
    const r = state(e); if (!r) return;
    if (!r.dead && r.settled && (r.groan = (r.groan || 0) - dt) <= 0) { r.groan = rnd(0.6, 1.3); r.settled = false; for (const j of r.j) if (LIMB.has(j.b) || j.b === 'head') { j.vx += rnd(-2.5, 2.5); j.vz += rnd(-2, 2); } } // floored, not dead: he writhes
    if (r.settled) return;
    dt = Math.min(dt, 1 / 30); r.t += dt;
    const air = (f.y || 0) > 0.02, u = e.userData;
    // landing: every joint bounces once more
    if (r.wasAir && !air) { const k = Math.min(1.5, Math.abs(r.lastVy || 3) / 5); for (const j of r.j) { j.vx += rnd(-5, 5) * k; j.vz += rnd(-4, 4) * k; } r.pv += 2.5 * k; }
    r.wasAir = air; r.lastVy = f.vy || 0;
    // joints: floppy in the air, a soft spring towards the sprawl once down
    const K = air ? 6 : 26, C = air ? 1.6 : 7.5;
    let e2 = 0;
    for (const j of r.j) {
      j.vx += (K * (j.tx - j.x) - C * j.vx) * dt; j.vz += (K * (j.tz - j.z) - C * j.vz) * dt;
      j.x += j.vx * dt; j.z += j.vz * dt;
      j.x = Math.max(-2.4, Math.min(2.4, j.x)); j.z = Math.max(-1.8, Math.min(1.8, j.z)); // no joint snaps round backwards
      e2 += j.vx * j.vx + j.vz * j.vz;
    }
    // the tumble: pitch springs to flat on the back with a bounce, roll wobbles out
    const tp = -1.5, kp = air ? 3 : 60, cp = air ? 0.4 : 9;
    r.pv += (kp * (tp - r.px) - cp * r.pv) * dt; r.px += r.pv * dt;
    if (!air && r.px < -1.62) { r.px = -1.62; r.pv = Math.abs(r.pv) * 0.35; } // the floor stops it going through
    r.prv += (30 * (r.rollT - r.pr) - 6 * r.prv) * dt; r.pr += r.prv * dt; r.pr = Math.max(-0.6, Math.min(0.6, r.pr));
    u.body.rotation.x = r.px; u.body.rotation.z = r.pr;
    if (!air && e2 < 0.02 && Math.abs(r.pv) < 0.05 && r.t > 0.6) { if ((r.rest += dt) > 0.5) r.settled = true; } else r.rest = 0;
  }
  function clear(e) { // a restart, or a floored Lampas getting up
    const u = e.userData; if (!u.rag && !u.jolt) return;
    u.rag = null; u.jolt = null; u.body.rotation.z = 0;
    if (u.ps2 && u.ps2.extra === u.ragExtra) u.ps2.extra = u.ragPrev || null;
    u.ragExtra = null; u.ragPrev = undefined;
  }
  return { start, poke, jolt, joltTick, update, clear, active: (e) => !!state(e) };
}
