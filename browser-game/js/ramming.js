import { crash as crashSound } from './carsound.js';
// Aanrijdingen (Tristan 2026-11-29: "if I ram a bike into someone or a car, they fall and bounce around with physics, like a
// ragdoll ... if a police officer sees me hit someone with a club they chase me and issue a fine ... crash into a car and it gets
// hit and moves to the side. Interaction between ramming and others, kind of like GTA").
//
//  · People: run into somebody on the bike, in a borrowed car or the Oofmobiel and they fly: thrown along the way Eddy was
//    going and up, the body tumbles (js/ragdoll.js does the limbs and the tumble), bounces off the pavement and off walls,
//    slides to a stop, lies there groaning, gets up and complains. The Maboota knocks them over the same way, just shorter.
//    Nobody dies on a Kaasland street: they always get up again.
//  · Cars: hit a car and it gets shoved: it slides the way it was hit and spins a little, honks, the driver shouts; a car in
//    traffic then steers back into its lane and drives on, a parked car stays where it ended up (until Eddy is out of sight of it: then it is back in its bay). Eddy's own vehicle loses speed
//    (js/bikes.js already brakes it on the crash).
//  · De agent te voet: a police officer on foot who sees it (close enough, facing that way) blows his whistle and runs after
//    Eddy. He calls it in too (the patrol car of js/politie.js). If he catches Eddy (on foot, or on a vehicle that has stopped)
//    it is a fine; get far enough away, or indoors, and he gives up.
//
// deps: THREE, player, collide(pos, r), bubble(p, text, col), beep, thump(k), honk(), carShout(obj, text), cops() -> [person],
//       riding() -> vehicle | null, speedOf() (m/s), indoors(), busy(), witness(kind, x, z), fine(n, line) (no patrol car on),
//       arrest() -> bool (the patrol car's arrest, when a chase is on), onUp(p) (a person is back on his feet), paused()
import { createRagdolls } from './ragdoll.js';

const OUCH = ['AU!', 'AAAH!', 'Mijn heup!', 'Kijk uit, gek!', 'Waarom?!', 'Mijn boodschappen!', 'Ik bel de politie!', 'Mijn bril!'];
const SHOUT = ['Mijn auto!', 'Ben je gek geworden?!', 'Dat is een lease-auto!', 'Verzekering! VERZEKERING!', 'Kijk dan uit, kaaskop!', 'Mijn spiegel!'];
const COP_SEE = ['STAAN BLIJVEN! POLITIE!', 'Hé! Dat zag ik!', 'POLITIE! Blijf staan!', 'Ik zag dat! Stop!'];
const COP_LOST = ['Kwijt... mijn knie.', 'Pff. Volgende keer.', 'Ik heb je gezicht gezien!'];
const rnd = (a, b) => a + Math.random() * (b - a);

export function createRamming(deps) {
  const { THREE, player } = deps;
  const rag0 = createRagdolls(), hasRag = (p) => !!(p.userData.ps2 && p.userData.body);
  // a dog or a pram has no skeleton: only people get the ragdoll, the rest just tumbles
  const rag = { start: (p, ...a) => hasRag(p) && rag0.start(p, ...a), poke: (p, ...a) => hasRag(p) && rag0.poke(p, ...a), update: (p, ...a) => hasRag(p) && rag0.update(p, ...a), clear: (p) => hasRag(p) && rag0.clear(p) };
  const flying = new Set(); // people who were hit: in the air, sliding, or lying there
  const shoved = new Map(); // cars that were hit: { vx, vz, spin, t, z0, ry0, back }
  const towed = new Map(); // parked cars left where a shove put them: { x0, z0, ry0, s } (their bay), put back once nobody sees it
  let cop = null; // the officer on foot who is after Eddy: { p, t, lost, said }

  // ---------------------------------------------------------------- people
  // power: like the guns' FORCE (3 a shove, 5 the Maboota, 7+ a car at speed: a full fling)
  function fling(p, dx, dz, speed, opt = {}) {
    if (!p || !p.visible) return false;
    const u = p.userData; if (u.ram && u.ram.air) return false;
    const L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L;
    const hard = opt.power || Math.min(10, 2 + speed * 0.6), throwV = opt.club ? 2.2 : speed * (opt.mass || 0.8);
    const side = rnd(-0.35, 0.35); // nobody flies in a perfectly straight line
    u.ram = { vx: (fx - fz * side) * throwV, vz: (fz + fx * side) * throwV, vy: opt.club ? 2.2 : Math.min(9, 2.5 + speed * 0.45), y: p.position.y || 0, air: true, spin: rnd(-1, 1) * Math.min(8, speed * 0.6), lie: 0, up: 0, rise: 0 };
    u.down = 99; // the street code leaves a downed person alone until we hand him back
    rag.start(p, hard, [fx, fz]);
    deps.bubble(p, opt.line || OUCH[Math.floor(Math.random() * OUCH.length)], '#ff7a1a');
    deps.beep(90, 0.18, 'square', 0.06); setTimeout(() => deps.beep(60, 0.2, 'sawtooth', 0.05), 50);
    if (speed > 6) deps.thump(Math.min(0.5, speed * 0.04));
    flying.add(p); return true;
  }
  function personTick(p, dt) {
    const u = p.userData, r = u.ram;
    if (!r || !p.visible) { stand(p, true); return; }
    if (r.air) {
      r.vy -= 22 * dt; r.y += r.vy * dt;
      p.position.x += r.vx * dt; p.position.z += r.vz * dt;
      const want = p.position.clone(); deps.collide(p.position, 0.3);
      const hx = p.position.x - want.x, hz = p.position.z - want.z;
      if (Math.abs(hx) > 0.001) { r.vx = -r.vx * 0.45; rag.poke(p, 5, [Math.sign(hx), 0]); deps.beep(70, 0.08, 'square', 0.05); } // off a wall or a car
      if (Math.abs(hz) > 0.001) { r.vz = -r.vz * 0.45; rag.poke(p, 5, [0, Math.sign(hz)]); deps.beep(70, 0.08, 'square', 0.05); }
      if (r.y <= 0) { r.y = 0; if (r.vy < -3) { r.vy = -r.vy * 0.32; r.vx *= 0.6; r.vz *= 0.6; rag.poke(p, 4); deps.beep(55, 0.1, 'sine', 0.05); } else { r.vy = 0; r.air = false; } }
      p.rotation.y += r.spin * dt; r.spin *= 1 - dt * 1.5;
      if (!u.ps2) p.rotation.z += r.spin * 1.6 * dt; // a dog or a pram has no ragdoll: it just tumbles
    } else if (r.rise <= 0) { // sliding to a stop, then lying there
      const k = Math.max(0, 1 - dt * 5); r.vx *= k; r.vz *= k; p.position.x += r.vx * dt; p.position.z += r.vz * dt; deps.collide(p.position, 0.3);
      if (Math.hypot(r.vx, r.vz) < 0.2) r.lie += dt;
      if (r.lie > (u.ps2 ? 2.6 : 1.2)) { r.rise = 0.7; rag.clear(p); r.bodyX = u.body ? u.body.rotation.x : 0; r.rotZ = p.rotation.z; }
    } else { // getting up
      r.rise -= dt; const k = Math.max(0, r.rise / 0.7); if (u.body) { u.body.rotation.x = r.bodyX * k; u.body.position.y = 0; } if (!u.ps2) p.rotation.z = Math.atan2(Math.sin(r.rotZ), Math.cos(r.rotZ)) * k;
      if (r.rise <= 0) { stand(p); return; }
    }
    p.position.y = r.y;
    if (u.ram) rag.update(p, { y: r.y, vy: r.vy }, dt);
  }
  function stand(p, quiet) {
    const u = p.userData; flying.delete(p); rag.clear(p);
    if (u.body) { u.body.rotation.x = 0; u.body.rotation.z = 0; u.body.position.y = 0; }
    p.position.y = 0; u.ram = null; u.down = 0; if (!u.ps2) { p.rotation.x = 0; p.rotation.z = 0; }
    if (!quiet && deps.onUp) deps.onUp(p);
  }
  const isDown = (p) => !!(p.userData.ram);

  // ---------------------------------------------------------------- cars
  // e: { obj, half, kind: 'traffic' | 'leven' | 'parked', ctl? (the traffic record: v gets zeroed) }
  function shove(e, dx, dz, speed, mass = 0.6) {
    const o = e.obj, L = Math.hypot(dx, dz) || 1, fx = dx / L, fz = dz / L;
    const rel = new THREE.Vector3(o.position.x - player.position.x, 0, o.position.z - player.position.z);
    const cross = fx * rel.z - fz * rel.x; // which side of Eddy's line the car's middle is: that way it spins
    const k = speed * mass, t0 = towed.get(o), s = shoved.get(o) || { x0: t0 ? t0.x0 : o.position.x, z0: t0 ? t0.z0 : o.position.z, ry0: t0 ? t0.ry0 : o.rotation.y, vx: 0, vz: 0, spin: 0, t: 0, kind: e.kind, e, ctl: e.ctl, sol: e.solid || (e.ctl && (e.ctl.solid || e.ctl.sol)) };
    s.vx += fx * k * 1.1 + (rel.x / (rel.length() || 1)) * k * 0.25; s.vz += fz * k * 1.1 + (rel.z / (rel.length() || 1)) * k * 0.35; s.spin += Math.sign(cross || 1) * Math.min(2.4, speed * 0.16); s.t = 0; s.back = 0;
    shoved.set(o, s); towed.delete(o);
    if (e.ctl) { if ('v' in e.ctl) e.ctl.v = 0; e.ctl.shoved = true; } // its driver (main.js traffic / js/straatleven.js) stops steering until it has come to rest
    crashSound(speed); // metal on metal (js/carsound.js)
    if (speed > 4) { deps.thump(Math.min(0.45, speed * 0.035)); setTimeout(() => { if (deps.honk) deps.honk(); if (deps.carShout) deps.carShout(o, SHOUT[Math.floor(Math.random() * SHOUT.length)]); }, 350); }
  }
  // (2026-12-25, js/botsing.js) Eddy's van against a car: it takes on the speed the touch gives it, spins as far as it was hit off-centre,
  // and rolls out from there. speed: how hard, on the first touch only (the noise and the shouting)
  function push(e, dvx, dvz, spin, speed) {
    const o = e.obj, t0 = towed.get(o); let s = shoved.get(o);
    if (!s) { s = { x0: t0 ? t0.x0 : o.position.x, z0: t0 ? t0.z0 : (e.ctl && e.ctl.z0 !== undefined && e.kind === 'traffic' ? e.ctl.z0 : o.position.z), ry0: t0 ? t0.ry0 : o.rotation.y, vx: e.ctl ? (e.ctl.v || 0) * (e.ctl.dir || 1) : 0, vz: 0, spin: 0, t: 0, kind: e.kind, e, ctl: e.ctl, sol: e.solid || (e.ctl && (e.ctl.solid || e.ctl.sol)), soft: true }; shoved.set(o, s); towed.delete(o); }
    s.vx += dvx; s.vz += dvz; s.spin += spin; s.t = 0; s.back = 0; if (e.ctl) { if ('v' in e.ctl) e.ctl.v = 0; e.ctl.shoved = true; }
    if (speed > 4) { deps.thump(Math.min(0.3, speed * 0.025)); setTimeout(() => { if (deps.honk) deps.honk(); if (deps.carShout) deps.carShout(o, SHOUT[Math.floor(Math.random() * SHOUT.length)]); }, 350); }
  }
  const speedOf = (o) => shoved.get(o) || null; // { vx, vz } of a car that was hit, or null
  function done(o, s) { shoved.delete(o); if (s.ctl) s.ctl.shoved = false; }
  function fitSol(o, s) { if (!s.sol) return; const sd = s.sol, hx = s.e.half || 2, hz = (s.e.width || 1.8) / 2, c = Math.abs(Math.cos(o.rotation.y)), sn = Math.abs(Math.sin(o.rotation.y)), ex = hx * c + hz * sn, ez = hx * sn + hz * c; Object.assign(sd, { minx: o.position.x - ex, maxx: o.position.x + ex, minz: o.position.z - ez, maxz: o.position.z + ez }); }
  // (playtest 2026-12-11 D5) a shoved parked car stood across the lane for good: once Eddy is well away (out of the camera's
  // ~35 m), the owner has straightened it back into its bay. Not if Eddy drove off in it, or something stands in the bay now.
  function towTick() {
    const r = deps.riding(), P = player.position;
    for (const [o, t] of [...towed]) {
      if (!o.visible || (r && r.obj === o)) { towed.delete(o); continue; }
      const far = (x, z) => Math.hypot(x - P.x, z - P.z) > 55; if (!far(o.position.x, o.position.z) || !far(t.x0, t.z0)) continue;
      const at = new THREE.Vector3(t.x0, 0, t.z0), w = at.clone(), own = t.s.sol, was = own && own.off; if (own) own.off = true; deps.collide(at, 0.9); if (own) own.off = was;
      towed.delete(o); if (at.distanceToSquared(w) > 1e-4) continue; // the bay is taken: leave it
      o.position.x = t.x0; o.position.z = t.z0; o.rotation.y = t.ry0; fitSol(o, t.s);
    }
  }
  // (2027-01-01) hit in the back by Eddy and he is still behind it: after the fright its driver drives on, straightening out as it goes. It
  // used to wait until he had backed off, with the two of them standing nose to tail in the lane. True when it has moved the car.
  function driveOn(o, s, dt) {
    const c = s.ctl, D = c && c.dir, r = deps.riding(), P = player.position, half = s.e.half || 2; if (!D || c.hold || !r || (o.position.x - P.x) * D < half + 1 || Math.abs(o.position.z - P.z) > 2.6) return false;
    const dz = s.z0 - o.position.z, dr = Math.atan2(Math.sin(s.ry0 - o.rotation.y), Math.cos(s.ry0 - o.rotation.y)); if (Math.abs(dz) > 1.2 || Math.abs(dr) > 0.6) return false; // thrown right out of its lane: not like this
    const own = s.sol, was = own && own.off, nose = new THREE.Vector3(o.position.x + D * (half + 1.2), 0, o.position.z), n0 = nose.clone(); if (own) own.off = true; deps.collide(nose, 0.9); if (own) own.off = was;
    if (nose.distanceToSquared(n0) > 1e-4) return false; // something stands in front of it
    const v = Math.min(7, Math.max(0, s.vx * D) + 4 * dt), e = Math.min(1, dt * Math.min(2, v)); s.vx = v * D; s.vz = s.spin = 0;
    o.position.x += s.vx * dt; o.position.z += dz * e; o.rotation.y += dr * e; if (s.kind !== 'traffic') fitSol(o, s); s.lx = o.position.x;
    if (Math.abs(dz) < 0.05 && Math.abs(dr) < 0.02) { o.position.z = s.z0; o.rotation.y = s.ry0; done(o, s); if ('v' in c) c.v = v; }
    return true;
  }
  function carTick(o, s, dt) {
    if (s.lx !== undefined && Math.abs(o.position.x - s.lx) > 8) { done(o, s); return; } // traffic put it back at the far end of the street: forget it
    s.t += dt; s.age = (s.age || 0) + dt;
    if (s.age > 1.2 && driveOn(o, s, dt)) return;
    const k = Math.max(0, 1 - dt * 3.2); s.vx *= k; s.vz *= k; s.spin *= Math.max(0, 1 - dt * 3.5);
    const step = new THREE.Vector3(o.position.x + s.vx * dt, 0, o.position.z + s.vz * dt), w = step.clone();
    const own = s.sol, was = own && own.off; if (own) own.off = true; // (not against its own box)
    deps.collide(step, 0.9); if (own) own.off = was; if (step.distanceToSquared(w) > 1e-6) { s.vx *= -0.3; s.vz *= -0.3; } // into a wall or another car: it stops there
    o.position.x = step.x; o.position.z = step.z; o.rotation.y += s.spin * dt;
    if (s.kind !== 'traffic') fitSol(o, s);
    s.lx = o.position.x;
    const still = Math.hypot(s.vx, s.vz) < 0.15 && Math.abs(s.spin) < 0.05;
    if (!still) return;
    if (s.kind === 'parked') { done(o, s); towed.set(o, { x0: s.x0, z0: s.z0, ry0: s.ry0, s }); return; } // parked: it stays where it ended up, until it is out of sight (towTick)
    // in traffic: the driver straightens out and steers back into the lane
    s.back = Math.min(1, s.back + dt * 0.6);
    if (deps.inVan && deps.inVan(o, o.position.x, o.position.z + (s.z0 - o.position.z) * Math.min(1, dt * 1.4), o.rotation.y, s.e.half || 2, s.e.width || 1.8)) return; // not through Eddy: it waits till he is out of the way
    o.position.z += (s.z0 - o.position.z) * Math.min(1, dt * 1.4); o.rotation.y += Math.atan2(Math.sin(s.ry0 - o.rotation.y), Math.cos(s.ry0 - o.rotation.y)) * Math.min(1, dt * 2);
    if (Math.abs(o.position.z - s.z0) < 0.03 && Math.abs(Math.atan2(Math.sin(s.ry0 - o.rotation.y), Math.cos(s.ry0 - o.rotation.y))) < 0.01) { o.position.z = s.z0; o.rotation.y = s.ry0; done(o, s); }
  }

  // ---------------------------------------------------------------- the agent te voet
  // something happened at (x, z): an officer who can see it runs after Eddy
  function seen(kind, x, z) {
    let best = null, bd = 18;
    for (const p of deps.cops()) {
      if (!p.visible || isDown(p)) continue;
      const dx = x - p.position.x, dz = z - p.position.z, d = Math.hypot(dx, dz); if (d > bd) continue;
      const fx = Math.sin(p.rotation.y), fz = Math.cos(p.rotation.y);
      if (d > 4 && (dx * fx + dz * fz) / d < -0.3) continue; // looking the other way
      best = p; bd = d;
    }
    if (!best) return false;
    if (!cop || cop.p !== best) { cop = { p: best, t: 0, lost: 0, whistle: 0 }; best.userData.chasing = true; }
    deps.bubble(best, COP_SEE[Math.floor(Math.random() * COP_SEE.length)], '#3a6aff');
    deps.beep(2400, 0.25, 'square', 0.04); setTimeout(() => deps.beep(2600, 0.35, 'square', 0.04), 280); // the whistle
    deps.witness(kind, x, z);
    return true;
  }
  function copTick(dt) {
    if (!cop) return;
    const p = cop.p, u = p.userData;
    if (!p.visible || isDown(p) || deps.busy()) { giveUp(true); return; }
    cop.t += dt; cop.whistle -= dt;
    const dx = player.position.x - p.position.x, dz = player.position.z - p.position.z, d = Math.hypot(dx, dz);
    const far = d > 34 || deps.indoors();
    if (far) { if ((cop.lost += dt) > 3) { giveUp(); return; } } else cop.lost = 0;
    if (cop.t > 45) { giveUp(); return; }
    // run at Eddy: quicker than a walk, slower than a bike
    const v = 5.2;
    if (d > 0.9) { p.position.x += dx / d * v * dt; p.position.z += dz / d * v * dt; deps.collide(p.position, 0.3); p.rotation.y = Math.atan2(dx, dz); }
    if (deps.animate) deps.animate(p, v, dt);
    if (cop.whistle <= 0 && d < 25) { cop.whistle = 2.2; deps.beep(2500, 0.18, 'square', 0.03); }
    const veh = deps.riding(), slow = !veh || deps.speedOf() < 2;
    if (d < 1.1 && slow) { catchEddy(); }
  }
  function catchEddy() {
    const p = cop.p; giveUp(true);
    if (deps.arrest && deps.arrest()) return; // the patrol car's arrest (a fine per star)
    deps.fine(150, ['Agent Bakker', 'Meneer. Ik zag dat. Mishandeling op de openbare weg. Dat wordt een boete.']);
    if (p.visible) deps.bubble(p, 'Zo. Dat was dat.', '#3a6aff');
  }
  const callOff = () => giveUp(true); // the patrol car already has Eddy: one arrest is enough
  function giveUp(quiet) {
    if (!cop) return; const p = cop.p; p.userData.chasing = false;
    if (!quiet) deps.bubble(p, COP_LOST[Math.floor(Math.random() * COP_LOST.length)], '#3a6aff');
    cop = null;
  }

  function update(dt) {
    if (deps.paused && deps.paused()) return;
    for (const p of [...flying]) personTick(p, dt);
    for (const [o, s] of [...shoved]) { if (!o.visible) { done(o, s); continue; } carTick(o, s, dt); }
    copTick(dt); if (towed.size) towTick();
  }
  return { fling, shove, push, speedOf, still: () => !!(deps.paused && deps.paused()), seen, update, isDown, callOff, chasing: () => !!cop, copOf: () => (cop ? cop.p : null), stand };
}
