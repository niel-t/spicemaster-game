// The cheese trailer (2026-12-27, design/7 part 2): twelve kazen behind the Oofmobiel, for Boer & Bord (js/kaaskamer.js).
//  It follows whatever vehicle Eddy drives (the street van, the A10 van, the van in town): the hitch pulls the axle along, so it cuts the
//  inside of a bend and swings when he reverses, as a real one does. It has no collision of its own: the van's knocks are its knocks.
//  A hard knock costs two cheeses, a bend taken too fast one (TR). A lost cheese rolls off and stays on the road for a moment.
//  Two draw calls: the trailer is one mesh, the cheeses are one instanced mesh.
export const TR = { n: 12, hitch: 3.05, bar: 2.5, snap: 7, crash: 2, gLose: 7.2, gWarn: 5.8, hold: 0.45, cool: 5 }; // g: sideways pull in m/s2 (speed x turning), held for `hold` seconds

// deps: THREE, scene, kit, mat (its material), vehicle() -> { obj, B } the one Eddy sits in, or null, toast, beep
export function createAanhanger(deps) {
  const { THREE, scene } = deps, T = { on: false, n: 0, lost: 0 };
  let g = null, cheese = null, ax = 0, az = 0, h = 0, y = 0, first = true, hold = 0, cool = 0, warned = -99, clk = 0, h0 = 0, rate = 0, gone = 0, lat = 0;
  const trail = [], loose = [], o3 = new THREE.Object3D(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), F = { x: 0, z: 1 };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  function build() { // nose to +x, like the van; the origin is the ground under the axle
    g = new THREE.Group(); const K = deps.kit();
    K.box(3.0, 0.14, 1.8, 0x7a5a34, 0, 0.72, 0); for (const s of [1, -1]) { K.box(3.0, 0.34, 0.07, 0x9a7444, 0, 0.94, s * 0.88); K.box(0.07, 0.34, 1.76, 0x9a7444, s * 1.48, 0.94, 0); }
    for (const s of [1, -1]) { K.cyl(0.36, 0.36, 0.24, 0x1c1c20, 0, 0.36, s * 1.0, 14, Math.PI / 2); K.cyl(0.17, 0.17, 0.26, 0xc8ccd2, 0, 0.36, s * 1.0, 10, Math.PI / 2); K.box(0.95, 0.06, 0.3, 0x2a5a34, 0, 0.77, s * 1.02); K.box(0.06, 0.14, 0.24, 0xd81c1c, -1.53, 0.66, s * 0.72); }
    K.box(0.14, 0.14, 1.9, 0x3a3c42, 0, 0.44, 0); for (const s of [1, -1]) K.box(1.2, 0.09, 0.09, 0x3a3c42, 1.95, 0.56, s * 0.24, 0, s * 0.38); K.box(0.4, 0.12, 0.14, 0x3a3c42, 2.5, 0.56, 0); K.box(0.05, 0.12, 0.52, 0xffd34a, -1.53, 0.5, 0); // the plate
    const m = K.build(); m.castShadow = true; g.add(m);
    cheese = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14), new THREE.MeshStandardMaterial({ color: 0xf0b428, roughness: 0.55 }), TR.n); cheese.castShadow = true; cheese.frustumCulled = false;
    g.userData.mobile = true; cheese.userData.mobile = true; scene.add(g); scene.add(cheese);
  }
  const slot = (i) => [-1.0 + (i % 4) * 0.68, 0.92 + (i > 7 ? 0.25 : 0), i > 7 ? 0 : i > 3 ? 0.42 : -0.42]; // eight flat on the floor, four on top
  const world = (i) => { const [lx, ly, lz] = slot(i), s = Math.sin(h), c = Math.cos(h); return [ax + s * lx - c * lz, y + ly, az + c * lx + s * lz]; }; // forward is (sin h, cos h), the right-hand side (-cos h, sin h)
  function place() {
    g.position.set(ax, y, az); g.rotation.y = h - Math.PI / 2;
    for (let i = 0; i < TR.n; i++) { const L = loose.find((q) => q.i === i); if (L) { o3.position.set(L.x, L.y, L.z); o3.rotation.set(Math.PI / 2, 0, L.a, 'YXZ'); o3.rotation.y = L.h; } else if (i < T.n) { o3.position.set(...world(i)); o3.rotation.set(0, h, 0); } else { cheese.setMatrixAt(i, ZERO); continue; } o3.updateMatrix(); cheese.setMatrixAt(i, o3.matrix); }
    cheese.instanceMatrix.needsUpdate = true;
  }
  function lose(k, why) {
    if (!T.on || T.n <= 0) return; k = Math.min(k, T.n); const v = veh ? veh.B.v : 0;
    for (let j = 0; j < k; j++) { const i = --T.n, [x, yy, z] = world(i), side = (lat < 0 ? -1 : 1) * (0.7 + Math.random() * 0.6) * 2.4; loose.push({ i, x, y: yy, z, vx: Math.sin(h) * v * 0.55 - Math.cos(h) * side, vz: Math.cos(h) * v * 0.55 + Math.sin(h) * side, vy: 1.6 + Math.random(), g: y, a: 0, h, t: 0 }); }
    T.lost += k; cool = TR.cool; if (deps.beep) deps.beep(150, 0.14, 'triangle', 0.06);
    deps.toast(k > 1 ? `${k} KAZEN KWIJT` : 'KAAS KWIJT', `${why} <b>${T.n} of ${TR.n}</b> left.${T.n < 8 ? ' Teun Hek wanted eight.' : ''}`, 2.6);
  }
  let veh = null;
  function start() { if (!g) build(); Object.assign(T, { on: true, n: TR.n, lost: 0 }); loose.length = 0; first = true; hold = 0; cool = 3; gone = 0; clk = 0; warned = -99; g.visible = cheese.visible = false; } // it shows once he sits in the van
  function end() { T.on = false; if (g) g.visible = cheese.visible = false; loose.length = 0; trail.length = 0; veh = null; }
  function update(dt) {
    if (!T.on || !(dt > 0)) return; clk += dt; veh = deps.vehicle();
    if (!veh || !veh.obj) { if ((gone += dt) > 0.8 && !T.keep) end(); return; } gone = 0; g.visible = cheese.visible = true; // Eddy got out: it is delivered, or left at the side
    const B = veh.B, p = veh.obj.position; F.x = Math.sin(B.h); F.z = Math.cos(B.h); const hx = p.x - F.x * TR.hitch, hz = p.z - F.z * TR.hitch;
    let dx = hx - ax, dz = hz - az, d = Math.hypot(dx, dz);
    if (first || d > TR.snap) { first = false; h = B.h; h0 = B.h; rate = 0; ax = hx - F.x * TR.bar; az = hz - F.z * TR.bar; y = p.y; trail.length = 0; hold = 0; } // onto the A10, into a town: right behind the van again
    else {
      if (d > 0.001) h = Math.atan2(dx, dz); const bend = wrap(h - B.h); if (Math.abs(bend) > 1.25) h = B.h + Math.sign(bend) * 1.25; // no further than the bumper lets it
      ax = hx - Math.sin(h) * TR.bar; az = hz - Math.cos(h) * TR.bar;
    }
    // its height is the van's of five and a half metres ago (a ramp, a viaduct)
    const L = trail[trail.length - 1]; if (!L || Math.hypot(p.x - L[0], p.z - L[1]) > 0.5) { trail.push([p.x, p.z, p.y]); if (trail.length > 13) trail.shift(); }
    y += ((trail.length > 11 && B.v > 0 ? trail[1][2] : p.y) - y) * Math.min(1, dt * 12);
    // too fast through a bend: the pull has to last, a flick of the wheel is no bend
    rate += (wrap(B.h - h0) / dt - rate) * Math.min(1, dt * 6); h0 = B.h; const ms = B.ms ?? Math.abs(B.v); lat = -rate * ms; const pull = Math.abs(lat); T.g = pull; T.max = Math.max(T.max || 0, pull); cool -= dt;
    if (pull > TR.gWarn && cool <= 0 && clk - warned > 14) { warned = clk; deps.toast('DE KAZEN SCHUIVEN', 'They slide in this bend. A bit slower.', 1.8); }
    hold = pull > TR.gLose ? hold + dt : 0; if (hold > TR.hold && cool <= 0) { hold = 0; lose(1, 'Too fast through the bend.'); }
    for (let k = loose.length - 1; k >= 0; k--) { const q = loose[k]; q.t += dt; q.vy -= 9.8 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y += q.vy * dt; if (q.y < q.g + 0.36) { q.y = q.g + 0.36; q.vy = Math.abs(q.vy) > 1 ? -q.vy * 0.4 : 0; q.vx *= 1 - dt * 0.8; q.vz *= 1 - dt * 0.8; } q.h = Math.atan2(q.vx, q.vz) + Math.PI / 2; q.a += Math.hypot(q.vx, q.vz) / 0.36 * dt; if (q.t > 4) loose.splice(k, 1); }
    place();
  }
  const crash = () => lose(TR.crash, 'That was a knock.');
  return { start, end, update, crash, lose, T, get on() { return T.on; }, get n() { return T.n; }, get g() { return g; } };
}
