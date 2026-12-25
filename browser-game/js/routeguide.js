// The route guide while driving (Tristan 2026-12-08: "have a clear path where you need to drive by either indicating this via
// an arrow on the ground or a heads up display style 3d arrow"). Two parts, both only while Eddy drives and a route is set
// (js/buurt.js setPoint/setRoute, which the sat-nav of js/rit.js moves from turn to turn):
//   - (removed from view 2026-12-08 on Tristan's word: the road chevrons do the job) a floating 3D arrow over the van's roof;
//     its heading still steers the short chevron run in town
//   - chevrons painted on the road ahead, in the lane to drive in (js/ringweg.js path() on the A10 and its 80 roads, js/rijstrook.js everywhere else), drifting
//     forward like a runway light chase, fading in near the van and out at the far end
// Nothing here is solid or casts a shadow; it draws on top of the road (polygonOffset) and never hides the van.
export function createRouteGuide({ THREE, scene }) {
  const YEL = 0xffd23a, RIM = 0x2a1a08;
  // ---- the floating arrow: an extruded arrow shape, nose along +z
  const shape = (s = 1) => { const p = new THREE.Shape(); p.moveTo(0, 1.25 * s); p.lineTo(0.95 * s, 0.1 * s); p.lineTo(0.36 * s, 0.1 * s); p.lineTo(0.36 * s, -1.0 * s); p.lineTo(-0.36 * s, -1.0 * s); p.lineTo(-0.36 * s, 0.1 * s); p.lineTo(-0.95 * s, 0.1 * s); p.closePath(); return p; };
  const ext = (s, depth) => { const g = new THREE.ExtrudeGeometry(shape(s), { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); g.rotateX(-Math.PI / 2); return g; }; // shape y -> world -z... flipped below
  const arrow = new THREE.Group(); arrow.visible = false; scene.add(arrow);
  const tilt = new THREE.Group(); arrow.add(tilt);
  const face = new THREE.Mesh(ext(1, 0.22), new THREE.MeshBasicMaterial({ color: YEL, fog: false, depthTest: false, transparent: true, opacity: 0.96 }));
  const rim = new THREE.Mesh(ext(1.16, 0.12), new THREE.MeshBasicMaterial({ color: RIM, fog: false, depthTest: false, transparent: true, opacity: 0.85 }));
  rim.position.y = -0.08; rim.scale.set(1, 1, 1); face.renderOrder = 41; rim.renderOrder = 40;
  for (const m of [face, rim]) { m.rotation.y = Math.PI; m.frustumCulled = false; tilt.add(m); } // rotateX(-90) put the nose at -z; turn it round to +z
  // ---- the ground chevrons: one flat chevron, instanced
  const N = 22, cg = (() => { const p = new THREE.Shape(); p.moveTo(-1.3, -0.55); p.lineTo(0, 0.75); p.lineTo(1.3, -0.55); p.lineTo(1.3, -1.25); p.lineTo(0, 0.05); p.lineTo(-1.3, -1.25); p.closePath(); const g = new THREE.ShapeGeometry(p); g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); return g; })();
  const cmat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const chev = new THREE.InstancedMesh(cg, cmat, N); chev.frustumCulled = false; chev.renderOrder = 5; chev.count = 0; scene.add(chev);
  const col = new THREE.Color(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  let yaw = null, t = 0;
  const lerpAng = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; };
  // o: { van: {x, y, z}, target: {x, z}, path: [[x, z, y]...] | null, cam: THREE.Camera, phone }
  function update(dt, o) {
    t += dt;
    if (!o || !o.van || !o.target) { hide(); return; }
    const { van, target } = o, dx = target.x - van.x, dz = target.z - van.z, dist = Math.hypot(dx, dz);
    // aim along the path's first stretch when there is one (the road bends before the turn), else straight at the target
    let ax = dx, az = dz; if (o.path && o.path.length > 2) { const p = o.path[Math.min(3, o.path.length - 1)]; ax = p[0] - van.x; az = p[1] - van.z; }
    const want = Math.atan2(ax, az); yaw = yaw == null ? want : lerpAng(yaw, want, Math.min(1, dt * 6));
    const s = o.phone ? 1.25 : 1;
    // (2026-12-08 round 2, Tristan: "I like the line on the pavement, the other arrow can be removed") the floating arrow stays hidden;
    // where no lane path is known (town, the districts) a short run of the same road chevrons leads from the van towards the next point
    arrow.visible = false; arrow.position.set(van.x, (van.y || 0) + 4.1 + Math.sin(t * 3) * 0.12, van.z); arrow.rotation.y = yaw; arrow.scale.setScalar(s);
    if (o.cam) { // tilt the arrow's tail down towards the camera so it never shows edge-on
      v.set(o.cam.position.x - van.x, 0, o.cam.position.z - van.z); const back = -(v.x * Math.sin(yaw) + v.z * Math.cos(yaw)) / (v.length() || 1), el = Math.atan2(o.cam.position.y - arrow.position.y, Math.hypot(v.x, v.z) || 1);
      tilt.rotation.x = Math.max(-0.2, Math.min(0.9, el * 0.55)) * (back >= 0 ? -1 : 1) * 0.9; } // camera behind the tail: nose up
    const pulse = 0.85 + Math.sin(t * 5) * 0.15; face.material.opacity = 0.9 * pulse + 0.1;
    // the chevrons
    let P = o.path; const town = o.town || !P;
    if (P && P.length < 2) { chev.count = 0; return; }
    if (!P) { // no road here: a short straight run
      if (dist < 6) { chev.count = 0; return; }
      const L = Math.min(dist, 34), y0 = (van.y || 0), ux = Math.sin(yaw), uz = Math.cos(yaw); P = [];
      for (let d = 0; d <= L + 0.01; d += 4) P.push([van.x + ux * d, van.z + uz * d, y0]);
    }
    const shift = (t * 9) % 6 / 6; let k = 0; // (additive: a dimmer colour is a fainter chevron) drift forward: each chevron slides towards the next point
    for (let i = 0; i < P.length - 1 && k < N; i++) {
      const a = P[i], b = P[i + 1], x = a[0] + (b[0] - a[0]) * shift, z = a[1] + (b[1] - a[1]) * shift, y = a[2] + (b[2] - a[2]) * shift;
      const near = Math.hypot(x - van.x, z - van.z); if (near < 5) continue;
      q.setFromAxisAngle(up, Math.atan2(b[0] - a[0], b[1] - a[1])); m4.compose(v.set(x, y + 0.07, z), q, one); chev.setMatrixAt(k, m4);
      const fadeIn = Math.min(1, (near - 5) / 8), fadeOut = Math.min(1, (P.length - 1 - i - shift) / 4), a1 = Math.max(0, Math.min(fadeIn, fadeOut));
      col.setRGB(1, 0.7, 0.08).multiplyScalar(town ? 0.45 + 0.75 * a1 : 0.2 + 0.8 * a1); chev.setColorAt(k, col); k++; // (town: brighter, on lighter tarmac in daylight)
    }
    chev.count = k; chev.instanceMatrix.needsUpdate = true; if (chev.instanceColor) chev.instanceColor.needsUpdate = true;
    cmat.opacity = 0.85;
  }
  function hide() { arrow.visible = false; chev.count = 0; yaw = null; }
  return { update, hide, arrow, chev };
}
