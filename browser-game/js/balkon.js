// The neighbours of the Kardemomflat (js/hoekhuis.js): everybody on a balcony, everybody looking at Eddy's house, and at the
// Oofmobiel once it is near. Five of them are alive: they wave and shout. 77 people in full were 190,000 triangles, and building
// them held the game up for 0.6 s as the A9 came into view, so (2026-12-25):
//   far off everybody is a flat picture that always faces the camera: assets/balkon.webp, each person drawn from eight sides by
//   dev/balkon.html. One draw, two triangles a person;
//   the ones the camera is close to are real, and so are the five who wave;
//   and the real ones are built a piece a frame while the van is still on the A10 (prep), the pictures standing in for them.
import { poseNow, finishing, pictureMaterial } from './characters.js';
import { mk } from './buurtfolk.js';
import { MESHQ } from './ps2c.js';

// the first five are alive and have names, the rest stand still. arms: [right, left] as [x, z]
const LEAN = [[-0.55, 0], [-0.55, 0]], FILM = [[-1.1, 0], [-0.9, 0]], CHAI = [[-0.75, 0], [0, 0]], POINT = [[-1.15, 0], [-0.3, 0]];
export const NEIGH = [
  { name: 'Rajesh', look: { skin: 0xa87048, hair: 0x14100e, hs: 'normal', stache: 1, body: 'stocky', shirt: 0x2a6aa8, pants: 0x2a2a30, glasses: 1 } },
  { name: 'Priya', look: { fem: 1, skin: 0xb88058, hair: 0x120e0c, hs: 'long', shirt: 0xc8325a, pants: 0x2a3a6a } },
  { name: 'Uncle Suresh', look: { skin: 0x8a5a3a, hair: 0xb8b4ac, hs: 'normal', stache: 1, body: 'fat', shirt: 0xf0ead8, pants: 0x6a5a4a } },
  { name: 'Arjun', look: { skin: 0x9a6440, hair: 0x100c0a, hs: 'slick', beard: 0x14100e, shirt: 0x1a5ab8, pants: 0x3a4a6a } },
  { name: 'Sunita', look: { fem: 1, skin: 0xa06a44, hair: 0x1a1412, hs: 'long', body: 'stocky', shirt: 0xe8941a, pants: 0x8a2a5a, robe: 1 } },
  { arms: LEAN, look: { skin: 0xa87048, hair: 0x120e0c, hs: 'normal', shirt: 0xf4f2ec, pants: 0x2a2a30, stache: 1 } },
  { arms: FILM, look: { fem: 1, skin: 0xb07a50, hair: 0x120e0c, hs: 'long', shirt: 0x1a8a7a, pants: 0x1a8a7a, robe: 1 } },
  { arms: CHAI, look: { skin: 0x8e5c3a, hair: 0x9a968e, hs: 'normal', glasses: 1, body: 'stocky', shirt: 0x7a4a3a, pants: 0x3a3a40 } },
  { arms: LEAN, look: { fem: 1, skin: 0x9a6440, hair: 0x14100e, hs: 'long', shirt: 0xd8a01a, pants: 0x7a2a4a, robe: 1 } },
  { arms: POINT, look: { skin: 0xb07a50, hair: 0x100c0a, hs: 'curly', shirt: 0x3a7a4a, pants: 0x3a4a6a } },
  { arms: LEAN, look: { skin: 0x8a5838, hair: 0x100c0a, hs: 'buzz', beard: 0x14100e, body: 'fat', shirt: 0x8a2a3a, pants: 0x2a2a30 } },
  { arms: CHAI, look: { fem: 1, skin: 0xa87048, hair: 0xa8a49c, hs: 'long', glasses: 1, body: 'stocky', shirt: 0x7a3a8a, pants: 0x7a3a8a, robe: 1 } },
  { arms: FILM, look: { skin: 0x9e6844, hair: 0x120e0c, hs: 'normal', glasses: 1, shirt: 0x4a5a6a, pants: 0x2a2a30 } },
  { arms: LEAN, look: { fem: 1, skin: 0xb88058, hair: 0x14100e, hs: 'long', shirt: 0x2a4aa8, pants: 0x2a2a30 } },
  { arms: LEAN, look: { skin: 0xa06a44, hair: 0x14100e, hs: 'slick', shirt: 0xe07a2a, pants: 0x4a4a52 } },
].map((n) => ({ ...n, look: mk({ calm: 0.6, ...n.look }) }));
const HI = ['He is home! Everybody, he is home!', 'Eddy bhai! What is in the van today?', 'That is turmeric. I smell it from the fourth floor.', 'Nice chimney, neighbour! We were just discussing it.', 'You parked crooked. We all saw it.', 'Come up for chai! Second floor, all doors.', 'Your cumin is good. My mother says: not good enough.', 'We are not watching. We live here.', 'Three minutes later than yesterday, Eddy!'];
const BYE = ['Where is he going? Somebody write it down.', 'Drive safe, Eddy bhai! We watch the house!', 'Bring cardamom! The green one!', 'Left at the end, then up! We checked!', 'He forgot to close the gate. No, it is closed.', 'Bye Eddy! Same time tomorrow?'];

// the sheet of pictures: the colours on the left half, their outlines (white on black) on the right. YAW views a person, YAW * 2 cells
// across, a person's cell CW x CH metres; person i sits in row i % ROWS, and the second ROWS people right of the first
export const SHEET = { YAW: 8, ROWS: 8, CW: 1.2375, CH: 2.2, PX: 72 };

// one person, posed, as plain geometry (a generator: a piece of the work at a time). Returns [[geometry, material], ...]
export function* posed(THREE, make, n, grp) {
  const light = (f) => { const q = MESHQ.k; MESHQ.k = 1; try { return f(); } finally { MESHQ.k = q; } }; // the light mesh: 61 of the fine ones were 600k triangles
  const p = light(() => make({ ...n.look, tex: 256 }, 'own')), u = p.userData, w = finishing(u.ps2.md); while (!light(() => w.next()).done) yield;
  grp.add(p); (n.arms || []).forEach(([x, z], i) => { u.arms[i].rotation.x = x; u.arms[i].rotation.z = z; }); p.updateMatrixWorld(true); poseNow(p); p.updateMatrixWorld(true); u.body.updateMatrix(); grp.remove(p);
  const v = new THREE.Vector3(), q = new THREE.Vector3(), out = [];
  for (const m of u.ps2.md.meshes) { yield; const src = m.geometry, geo = new THREE.BufferGeometry(), P = src.attributes.position, N = src.attributes.normal, pos = new Float32Array(P.count * 3), nor = new Float32Array(P.count * 3);
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); q.fromBufferAttribute(N, i).multiplyScalar(0.01).add(v); m.applyBoneTransform(i, v); m.applyBoneTransform(i, q); v.applyMatrix4(u.body.matrix); q.applyMatrix4(u.body.matrix).sub(v).normalize(); v.toArray(pos, i * 3); q.toArray(nor, i * 3); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', src.attributes.uv); if (src.index) geo.setIndex(src.index); out.push([geo, m.material]); }
  return out;
}

// spots: where they can stand, [x, y, z, outward yaw], filled by the flat (js/hoekhuis.js); vpark: Eddy's parking spot; house: his house
export function createBalkon({ THREE, deps, spots, vpark, house }) {
  const low = !!deps.low, ALIVE = 62, SEEN = 190; let NEAR = 16; // metres from the camera: real below NEAR (the five who wave: below ALIVE), nothing past SEEN
  const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), PV = new THREE.Vector3(), SV = new THREE.Vector3(), PM = new THREE.Matrix4(), FR = new THREE.Frustum(), BALL = new THREE.Sphere(new THREE.Vector3(), 2.4);
  let F = null, job = null;
  function people() { // who stands where, and the pictures: quick
    const grp = new THREE.Group(), all = spots.map((q, i) => ({ q, d: Math.hypot(q[0] - vpark.x, (q[1] - 2) * 2, q[2] - vpark.z), i })).sort((a, b) => a.d - b.d), live = [], used = new Set();
    for (const s of all) { if (live.length >= (low ? 2 : 5)) break; if (live.some((o) => Math.hypot(o.q[0] - s.q[0], o.q[2] - s.q[2]) < 1.9 && Math.abs(o.q[1] - s.q[1]) < 1)) continue; live.push(s); used.add(s.i); }
    const rest = all.filter((s) => !used.has(s.i)).filter((s, i) => !low || i % 2 === 0).sort((a, b) => a.i - b.i), N = low ? 6 : NEIGH.length - 5, P = [];
    live.forEach((s, i) => P.push({ q: s.q, h: s.q[3], ph: 0, k: 1, who: i, name: NEIGH[i].name, wave: 0 }));
    rest.forEach((s, i) => P.push({ q: s.q, h: s.q[3], ph: s.i * 1.7, k: 0.94 + (s.i % 5) * 0.03, who: 5 + (i + Math.floor(i / N) * 3) % N }));
    // the pictures: one instanced quad, turned to the camera and cut from the sheet in the vertex shader (js/characters.js pictureMaterial)
    const { YAW, ROWS, CW, CH } = SHEET, geo = new THREE.InstancedBufferGeometry(), n = P.length; geo.setAttribute('position', new THREE.Float32BufferAttribute([-CW / 2, -0.06, 0, CW / 2, -0.06, 0, CW / 2, CH - 0.06, 0, -CW / 2, CH - 0.06, 0], 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), who = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2), turn = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); turn.setUsage(THREE.DynamicDrawUsage); // turn: which way, and how big (0: not drawn, the real one is there)
    P.forEach((p, i) => { p.i = i; at.setXYZ(i, ...p.q); who.setXY(i, Math.floor(p.who / ROWS) * YAW, p.who % ROWS); turn.setXY(i, p.h, p.k); }); geo.setAttribute('aAt', at); geo.setAttribute('aWho', who); geo.setAttribute('aTurn', turn); geo.instanceCount = n;
    const box = new THREE.Box3(); for (const p of P) box.expandByPoint(PV.set(...p.q)); geo.boundingBox = box.clone().expandByScalar(2.4); geo.boundingSphere = geo.boundingBox.getBoundingSphere(new THREE.Sphere());
    const pics = new THREE.Mesh(geo, pictureMaterial(SHEET)); pics.visible = false; pics.castShadow = pics.receiveShadow = false; grp.add(pics);
    new THREE.TextureLoader().load('assets/balkon.webp', (t) => { t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 2; pics.material.map = t; pics.material.needsUpdate = true; pics.visible = true; });
    return { grp, P, L: P.slice(0, live.length), sets: [], pics, turn, on: false, t: 0, say: 1.2, n: 0 };
  }
  function* build() { // the real ones, a piece at a time
    const make = (look, lazy) => deps.makePerson(look, lazy);
    for (const o of F.L) { const p = make(NEIGH[o.who].look, 'own'), w = finishing(p.userData.ps2.md); while (!w.next().done) yield; p.visible = false; p.position.set(...o.q); F.grp.add(p); o.p = p; yield; }
    for (let k = 5; k < NEIGH.length; k++) { const list = F.P.filter((p) => p.who === k); if (!list.length) continue; const parts = yield* posed(THREE, make, NEIGH[k], F.grp);
      const meshes = parts.map(([geo, mat]) => { const m = new THREE.InstancedMesh(geo, mat, list.length); m.count = 0; m.visible = false; m.frustumCulled = false; m.castShadow = false; F.grp.add(m); return m; }); F.sets.push({ list, meshes }); yield; } // (never culled: only those in view are put in)
  }
  const ready = () => { if (!F && spots.length) { F = people(); job = build(); } return !!F; };
  function prep() { const had = !!F; if (!ready() || !job) return false; if (!had) return true; if (job.next().done) job = null; return !!job; } // a piece of the work; false: all of them are there
  function show(on, parent) { if (on) ready(); if (!F) return; if (on && F.grp.parent !== parent) parent.add(F.grp); F.grp.visible = F.on = on; if (on) { F.n = 0; F.say = 1.2; } }
  // B: the van; leaving: Eddy drives off from home. Heads follow the van near the house, else the house itself
  let beat = 0;
  function tick(dt, B, leaving) {
    if (!F || !F.on) return; const dv = Math.hypot(B.x - 1974, B.z - 640), cam = deps.camera; F.t += dt; if (job && ++beat % 2) prep(); F.grp.visible = dv < SEEN; if (dv > SEEN) return; // too small to see further off: not drawn
    const near = dv < 60, tx = near ? B.x : house[0], tz = near ? B.z : house[1], C = cam.position; FR.setFromProjectionMatrix(PM.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const turn = (o, w) => { let a = Math.atan2(tx - o.q[0], tz - o.q[2]) - o.q[3]; a = Math.atan2(Math.sin(a), Math.cos(a)); a = o.q[3] + Math.max(-1.35, Math.min(1.35, a)) + w; let d = a - o.h; d = Math.atan2(Math.sin(d), Math.cos(d)); o.h += d * Math.min(1, dt * 2.5); };
    const real = (o, r) => { const d = Math.hypot(C.x - o.q[0], C.y - o.q[1] - 1, C.z - o.q[2]); o.real = d < (o.real ? r + 2 : r) && FR.intersectsSphere((BALL.center.set(o.q[0], o.q[1] + 0.9, o.q[2]), BALL)); return o.real; };
    for (const o of F.P) { turn(o, o.name ? 0 : Math.sin(F.t * 0.5 + o.ph) * 0.1); F.turn.array[o.i * 2] = o.h; F.turn.array[o.i * 2 + 1] = o.k; }
    for (const S of F.sets) { let n = 0; for (const o of S.list) { if (!real(o, NEAR)) continue; QT.setFromAxisAngle(UP, o.h); M4.compose(PV.set(...o.q), QT, SV.set(o.k, o.k * (1 + Math.sin(F.t * 1.9 + o.ph) * 0.006), o.k)); for (const m of S.meshes) m.setMatrixAt(n, M4); n++; F.turn.array[o.i * 2 + 1] = 0; } for (const m of S.meshes) { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; } }
    for (const o of F.L) { if (!o.p) continue; o.p.visible = real(o, ALIVE); if (!o.real) { o.wave = Math.max(0, o.wave - dt); continue; } F.turn.array[o.i * 2 + 1] = 0; o.p.rotation.y = o.h; const a = o.p.userData.arms[0]; if (o.wave > 0) { o.wave -= dt; a.rotation.x = 0.03; a.rotation.z = -2.35 + Math.sin(F.t * 11) * 0.3; } else a.rotation.x = a.rotation.z = 0; }
    F.turn.needsUpdate = true;
    if (dv < 48 && (F.say -= dt) <= 0 && F.L.length) { const T = leaving ? BYE : HI, o = F.L[F.n % F.L.length], i = (F.start = F.start ?? Math.floor(Math.random() * T.length)) + F.n; F.n++; F.say = 2.6; if (!o.p) return; o.wave = 1.8; if (F.n <= 6 && deps.personSay) deps.personSay(o.p, T[i % T.length], '#e8a33d', o.name); else F.say = 9; }
  }
  return { prep, show, tick, set near(v) { NEAR = v; }, /* (debug) */ get debug() { return F && { people: F.P.length, real: F.P.filter((o) => o.real && (o.p || !o.name)).length, sets: F.sets.length, job: !!job, pics: F.pics.visible, F }; } };
}
