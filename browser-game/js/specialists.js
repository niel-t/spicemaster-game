// Gang variety (gameplay audit R10, design 1 "Enemy variety per gang", first slice): per-gang guns and the Lampas Flessengooier.
// mission.js calls reset() at the end of every resetFloor, chase() from a specialist's chase branch, update() once a frame.
// The ramp follows the joint's place in its act (ctx.joint in main.js: the k of the LAMPAS / NOSH / ABD tables), not the rank:
// joints 1-2 of an act stay as they were (the act's opener, and District 1 is in no act table at all).
//
// Flessengooier: a Lampas gunman who, when he cannot see you and your last-known spot is 4-10 m off, lights a bottle of frying fat
// (a flame over his hand and a fsst, 0.6 s) and lobs it there. A red ring marks the landing 0.9 s ahead. The bottle hits for a heart,
// the fat burns 3 s (a heart a second you stand in it, Lampas too). Shoot or floor him while the rag burns: the bottle drops at his feet.
// No lights: the burning patch is an additive disc plus a few fire particles (a PointLight would recompile every material, lightpool.js).
export const SPEC = { fles: { wind: 0.6, fly: 0.9, rate: 3.5, min: 4, max: 10, r: 1.3, burn: 3, score: 200 } };
// specialists per raid by joint k: none in 1-2, one in 3-4, two in 5-7, three from 8; New Game+ adds one (cap 4)
export const rampOf = (k, ngp) => Math.min(4, (k >= 8 ? 3 : k >= 5 ? 2 : k >= 3 ? 1 : 0) + (ngp ? 1 : 0));
const PISTOLS = new Set(['makarov', 'cz']), GUNMEN = new Set(['makarov', 'cz', 'shotgun']);

export function createSpecialists(c) {
  const { THREE, rng32, hashStr, player, P, sfx, beep, popup, say, banner, particle, fireM } = c;
  const S = { list: [], bottles: [], patches: [], seen: false, mix: null, n: { lit: 0, thrown: 0, countered: 0, hit: 0, burnt: 0 } }; // n: counts for play tests // mix: the weapon count after the swaps (test hook)
  const F = SPEC.fles;
  // shared meshes, made once: at most two bottles in flight, a ring each, a few patches (pooled; root changes per level)
  const bottleGeo = new THREE.SphereGeometry(0.1, 8, 6), bottleM = new THREE.MeshBasicMaterial({ color: 0x3a5a2a });
  const flameM = new THREE.MeshBasicMaterial({ color: 0xff9a2a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), flameGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const ringGeo = new THREE.RingGeometry(F.r - 0.16, F.r, 32), discGeo = new THREE.CircleGeometry(F.r, 24);
  const ringM = new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.85, depthWrite: false }), fillM = new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.22, depthWrite: false });
  const fatTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); // hot middle, licking edge: reads as fire from the top-down camera, not a flat disc
    gr.addColorStop(0, 'rgba(255,235,140,1)'); gr.addColorStop(0.35, 'rgba(255,150,40,0.95)'); gr.addColorStop(0.75, 'rgba(210,60,10,0.6)'); gr.addColorStop(1, 'rgba(120,20,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, r = 6 + Math.random() * 20; g.fillStyle = `rgba(255,${200 + Math.random() * 55 | 0},90,${0.25 + Math.random() * 0.3})`; g.beginPath(); g.arc(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 2 + Math.random() * 4, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const fatM = new THREE.MeshBasicMaterial({ map: fatTex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const flat = (m) => { m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m; };
  const pool = { b: [], r: [], p: [] };
  const take = (k, make) => pool[k].pop() || make();
  const mkBottle = () => { const g = new THREE.Mesh(bottleGeo, bottleM), fl = new THREE.Mesh(flameGeo, flameM); fl.position.y = 0.14; fl.scale.setScalar(0.7); g.add(fl); g.userData.kit = true; return g; };
  const mkRing = () => { const g = new THREE.Group(), ring = flat(new THREE.Mesh(ringGeo, ringM)), fill = flat(new THREE.Mesh(discGeo, fillM)); g.add(ring, fill); g.userData.fill = fill; g.userData.kit = true; return g; };
  const mkPatch = () => { const m = flat(new THREE.Mesh(discGeo, fatM.clone())); m.userData.kit = true; return m; };
  const drop = (o, k) => { if (o.parent) o.parent.remove(o); pool[k].push(o); };
  const handFlame = (e) => { let fl = e.userData.specFlame; if (!fl) { fl = new THREE.Mesh(flameGeo, flameM); fl.userData.kit = true; fl.position.set(0.28, 2.05, 0.1); e.add(fl); e.userData.specFlame = fl; } return fl; };

  function clear() {
    for (const b of S.bottles) { drop(b.g, 'b'); drop(b.ring, 'r'); } S.bottles.length = 0;
    for (const p of S.patches) drop(p.m, 'p'); S.patches.length = 0;
    for (const e of S.list) { const f = e.userData.foe; f.spec = null; f.specT = 0; if (e.userData.specFlame) e.userData.specFlame.visible = false; } S.list.length = 0;
  }
  // after resetFloor: gun swaps per gang and the specialist pick (seeded on the level id, so a retry meets the same men)
  function reset(J, o) {
    clear(); S.seen = false; S.mix = null;
    for (const e of c.enemies) { const f = e.userData.foe; f.burstN = 0; f.bn = 0; }
    if (!J || o.heist || o.defend || o.visit) return;
    const r = rng32(hashStr(c.LV().id + '#gang')), k = J.k || 0;
    const men = c.enemies.filter((e) => { const f = e.userData.foe; return (f.alive || f.pend) && !f.boss && !f.type && !f.reserve && !f.shield && GUNMEN.has(f.pend ? f.waveW : f.weapon); });
    const arm = (e, w) => { const f = e.userData.foe; if (f.pend) f.waveW = w; else c.setFoeWeapon(e, w); f.burstN = w === 'smg' ? 4 : w === 'm16' ? 3 : 0; };
    const wOf = (e) => (e.userData.foe.pend ? e.userData.foe.waveW : e.userData.foe.weapon);
    const shuffled = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    if (k >= 3) { // the act's opener stays as it was
      if (J.gang === 'noshgey') for (const e of men) { const w = wOf(e); if (w === 'makarov') arm(e, 'cz'); else if (w === 'shotgun') arm(e, 'pump'); } // Hipsterheuvel money: CZs and pump guns
      if (J.gang === 'abdavissies') { for (const e of men) if (wOf(e) === 'makarov') arm(e, 'cz'); // smugglers' 9mm
        if (k >= 4) { const rooms = new Map(); for (const e of men) { const q = e.userData.foe.room ?? -1; rooms.set(q, [...(rooms.get(q) || []), e]); }
          for (const g of rooms.values()) if (g.length >= 2 && r() < 0.5) arm(shuffled(g)[0], 'm16'); } } // at most one M16 a room
    }
    let pick = shuffled(men.filter((e) => !e.userData.foe.pend));
    if (J.gang === 'lampas') {
      if (k >= 6) { const n = Math.max(1, Math.round(men.length / 5)); for (const e of shuffled(men).slice(0, n)) arm(e, 'smg'); pick = pick.filter((e) => wOf(e) !== 'smg'); } // 1 in 5 gunmen gets an Uzi
      const n = Math.min(rampOf(k, c.state.ngp || 0), Math.max(0, pick.length - 1)); // never the whole floor
      for (const e of pick.slice(0, n)) { const f = e.userData.foe; if (!PISTOLS.has(f.weapon)) arm(e, 'makarov'); f.burstN = 0; f.spec = 'fles'; f.specT = 0; f.specCd = 1 + r() * 2; f.specDead = false; S.list.push(e); }
    }
    S.mix = {}; for (const e of c.enemies) { const f = e.userData.foe, w = wOf(e); if ((f.alive || f.pend) && w) S.mix[w] = (S.mix[w] || 0) + 1; } S.mix.fles = S.list.length;
  }
  // a cheap line test for the lob: walls ('#') block it, counters and racks don't (it arcs over them)
  const clearArc = (ax, az, bx, bz) => { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.4); for (let i = 1; i < n; i++) { const t = i / n; if (c.cellAt(ax + (bx - ax) * t, az + (bz - az) * t) === '#') return false; } return true; };
  // from the chase branch: returns the angle to face while he lights and throws (he stands), or null to chase as a gunman
  function chase(e, f, see, dt) {
    if (f.spec !== 'fles') return null;
    f.specCd -= dt;
    if (f.specT > 0) { f.specT -= dt; const fl = handFlame(e); fl.visible = true; fl.scale.setScalar(1.7 + Math.sin(performance.now() * 0.05) * 0.4); // big enough to read on the tablet from the top-down camera
      if (f.specT <= 0) { fl.visible = false; lob(e, f.tx, f.tz); f.specCd = F.rate; }
      return Math.atan2(f.tx - e.position.x, f.tz - e.position.z); }
    if (see || f.specCd > 0 || f.seeT > 8 || f.flinch > 0 || f.dazeT > 0 || S.bottles.length >= 2 || c.P.dead) return null;
    const d = Math.hypot(f.lkx - e.position.x, f.lkz - e.position.z);
    if (d < F.min || d > F.max || !clearArc(e.position.x, e.position.z, f.lkx, f.lkz)) return null;
    f.specT = F.wind; f.tx = f.lkx; f.tz = f.lkz; S.n.lit++; // the wind-up: the rag catches (the tell), he faces the spot
    for (let i = 0; i < 3; i++) setTimeout(() => beep(2600 + i * 500, 0.18, 'sawtooth', 0.012), i * 50); // fsst
    say(e.userData.bubble, ['Frituurvet!', 'Proef dit maar!', 'Heet hè?!'][Math.floor(Math.random() * 3)], '#ff7a1a');
    if (!S.seen) { S.seen = true; banner('FLESSENGOOIER', 'He lobs burning frying fat where he last saw you. Step out of the red ring, or shoot him while he lights it.', 3); }
    return Math.atan2(f.tx - e.position.x, f.tz - e.position.z);
  }
  function lob(e, tx, tz) {
    const g = take('b', mkBottle), ring = take('r', mkRing), root = c.root(), y0 = 1.9;
    g.position.set(e.position.x, y0, e.position.z); ring.position.set(tx, 0.05, tz); ring.userData.fill.scale.setScalar(0.05); root.add(g, ring);
    S.bottles.push({ g, ring, x0: e.position.x, z0: e.position.z, tx, tz, t: 0, y0 }); sfx('throw'); S.n.thrown++;
  }
  function patchAt(x, z) {
    const m = take('p', mkPatch); m.position.set(x, 0.045, z); m.scale.setScalar(1); c.root().add(m); S.patches.push({ m, x, z, t: 0, burnT: {} });
    sfx('glass'); beep(70, 0.35, 'sawtooth', 0.07); beep(140, 0.25, 'square', 0.04); // the smash and the whoomp
    for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 3; particle(fireM[i % 3], x, 0.3, z, Math.cos(a) * v, 1 + Math.random() * 3, Math.sin(a) * v, 0.08 + Math.random() * 0.1, 0.3 + Math.random() * 0.4, 'fire'); }
    c.alertNoise(new THREE.Vector3(x, 0, z), 6);
  }
  const inPatch = (p, o) => Math.hypot(o.position.x - p.x, o.position.z - p.z) < F.r * 0.92;
  function update(dt) {
    const R = c.R();
    for (const e of S.list) { const f = e.userData.foe;
      if (f.specT > 0 && (!f.alive || f.down > 0 || f.flinch > 0 || f.dazeT > 0)) { f.specT = 0; if (e.userData.specFlame) e.userData.specFlame.visible = false; patchAt(e.position.x, e.position.z); popup(e.position, 'EIGEN VET!', '#ff9a2a'); S.n.countered++; } // the counter: hit while the rag burns, the bottle drops at his feet
      if (f.specT > 0 && (f.state !== 'chase' || P.dead)) { f.specT = 0; handFlame(e).visible = false; } // lost the chase mid wind-up: the rag goes out
      if (!f.alive && !f.specDead) { f.specDead = true; R.score += F.score; popup(e.position, 'FLESSENGOOIER +W ' + F.score, '#ff9a2a'); } }
    for (let i = S.bottles.length - 1; i >= 0; i--) { const b = S.bottles[i]; b.t += dt; const k = Math.min(1, b.t / F.fly);
      b.g.position.set(b.x0 + (b.tx - b.x0) * k, b.y0 * (1 - k) + 3.2 * k * (1 - k) + 0.05, b.z0 + (b.tz - b.z0) * k); b.g.rotation.x += dt * 12;
      b.ring.userData.fill.scale.setScalar(0.05 + 0.95 * k); b.ring.children[0].material.opacity = 0.6 + 0.35 * Math.sin(b.t * 30);
      if (k >= 1) { drop(b.g, 'b'); drop(b.ring, 'r'); S.bottles.splice(i, 1); patchAt(b.tx, b.tz);
        const p = S.patches[S.patches.length - 1]; if (inPatch(p, player)) { S.n.hit++; const dx = player.position.x - b.tx, dz = player.position.z - b.tz, l = Math.hypot(dx, dz) || 1; c.hurtPlayer([dx / l * 0.3, dz / l * 0.3], 'fles'); } } }
    for (let i = S.patches.length - 1; i >= 0; i--) { const p = S.patches[i]; p.t += dt; const left = F.burn - p.t;
      p.m.material.opacity = (0.8 + Math.sin(p.t * 23) * 0.1 + Math.sin(p.t * 37) * 0.08) * Math.min(1, left * 2); p.m.scale.setScalar(1 + Math.sin(p.t * 17) * 0.03); p.m.rotation.z += dt * 0.6;
      if (Math.random() < dt * 10) { const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * F.r * 0.85; particle(fireM[i % 2], p.x + Math.cos(a) * rr, 0.1, p.z + Math.sin(a) * rr, 0, 2 + Math.random() * 1.5, 0, 0.09 + Math.random() * 0.08, 0.35, 'fire'); }
      if (!P.dead && inPatch(p, player)) { if (P.invT <= 0) S.n.burnt++; const dx = player.position.x - p.x, dz = player.position.z - p.z, l = Math.hypot(dx, dz) || 1; c.hurtPlayer([dx / l * 0.3, dz / l * 0.3], 'fles'); } // a heart a second: hurtPlayer's own 1.1 s grace sets the pace
      for (const e of c.enemies) { const f = e.userData.foe; if (!f.alive || !e.visible || f.down > 0 || !inPatch(p, e)) continue; // it burns Lampas too
        if ((p.burnT[f.id] || 0) <= p.t) { p.burnT[f.id] = p.t + 1; c.hitEnemy(e, 'fles', [e.position.x - p.x || 0.01, e.position.z - p.z || 0.01].map((v) => v / (Math.hypot(e.position.x - p.x, e.position.z - p.z) || 1)), 1); popup(e.position, 'HEET!', '#ff9a2a'); } }
      if (left <= 0) { drop(p.m, 'p'); S.patches.splice(i, 1); } }
  }
  // an Uzi or M16 man fires in bursts (4 / 3 rounds) with a pause, not one long stream (the Uzi's ecd is the player's fire rate)
  const shotCd = (f, base) => (!f.burstN || !(f.weapon === 'smg' || f.weapon === 'm16') ? base : (f.bn = ((f.bn | 0) + 1) % f.burstN) ? Math.min(base, 0.16) : 1.7); // (a dropped Uzi picked up by a Makarov man stays single shots)
  return { SPEC, reset, chase, update, clear, shotCd, get mix() { return S.mix; }, get list() { return S.list; }, get bottles() { return S.bottles; }, get patches() { return S.patches; }, get n() { return S.n; }, debugLob: (i, x, z) => lob(c.enemies[i], x, z), debugThrow: (i, x, z) => { const e = c.enemies[i], f = e.userData.foe; f.state = 'chase'; f.specT = F.wind; f.tx = x; f.tz = z; S.n.lit++; } };
}
