// Whole-object culling (frame-rate pass 2026-11-29). three.js frustum-tests every mesh on its own, so the ~650 things in the
// hub (bikes, boats, parked cars, people, house blocks) are walked mesh by mesh twice a frame (camera + sun shadow) even when
// they are far off screen: ~7,000 nodes for ~200 draws. Here each compact scene root gets one bounding sphere; a root that is
// outside the camera's view, and whose shadow cannot fall into view (or is outside the sun's shadow box), is hidden for the duration of the render call only, then shown
// again. Nothing that could be seen or could throw a shadow into view is touched, so the picture is the same.
// Their subtrees also skip the scene-graph matrix walk that frame (js/fastmatrix.js picks up anything that moved meanwhile).
// Roots holding lights, unculled meshes (sky, water, instanced decals) or spanning more than 70 m are never hidden.
import * as THREE from '../vendor/three.module.min.js';
import { SHADOW_GEO } from './richtex.js';

export function createRootCull(scene, camera, sun, renderer) {
  const info = new WeakMap(), hidden = [], box = new THREE.Box3(), inv = new THREE.Matrix4(), pv = new THREE.Matrix4();
  const camF = new THREE.Frustum(), ball = new THREE.Sphere(), v = new THREE.Vector3();
  let frame = 0, on = true;
  const stats = { roots: 0, hidden: 0 };
  function measure(root, I) {
    I.t = frame; I.n = root.children.length; I.ok = false;
    let meshes = 0, bad = false;
    root.traverse((o) => { if (o.isLight || ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.frustumCulled === false)) bad = true; if (o.isMesh) meshes++; });
    if (bad || meshes < 2) return;
    root.updateWorldMatrix(false, true); box.makeEmpty();
    root.traverse((o) => { if (o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; if (b && !b.isEmpty() && Number.isFinite(b.min.x)) box.union(b.clone().applyMatrix4(o.matrixWorld)); } });
    if (box.isEmpty()) return;
    const s = root.matrixWorld.getMaxScaleOnAxis() || 1;
    box.getCenter(v); I.r = box.getSize(new THREE.Vector3()).length() / 2 / s; if (!(I.r < 35)) return;
    I.c = v.clone().applyMatrix4(inv.copy(root.matrixWorld).invert()); I.ok = true;
  }
  // can this root's shadow land anywhere in view? Its sphere swept along the light down to the ground, tested in 5 steps
  // (the steps overlap: each is at most a radius apart, or they are widened to cover the gap)
  const ld = new THREE.Vector3(), probe = new THREE.Sphere();
  function shadowSeen() {
    const drop = ball.center.y + ball.radius; if (drop <= 0) return false;
    const len = ld.length() * drop, step = len / 4; probe.radius = ball.radius + Math.max(0, step / 2 - ball.radius) * 1.5;
    for (let k = 1; k <= 4; k++) { probe.center.copy(ball.center).addScaledVector(ld, drop * k / 4); if (camF.intersectsSphere(probe)) return true; }
    return false;
  }
  // (Almere frame pass) a kit with tree crowns (js/richtex.js) holds them twice, detail-2 blobs and detail-1 (a quarter of the
  // triangles), as two draw ranges of one geometry. Past FAR_M from the camera (the nearest point of the tile's box) it draws the
  // coarse crowns: a 0.5-1 m blob at 30 m is ~30 px, and with the soft sphere normals and painted shading the two read the same.
  // Almere's 200 m straight road kept every roadside tree in view at full detail (a sixth of its main pass, playtest 2026-12-14 F2).
  // Street cars' tyres use the same two ranges (js/vehicles.js farTyre).
  const FAR_M = 30, lods = [], lodBox = new WeakMap(); let lodN = -1, lodT = 0, lodOn = true;
  function lodPick() {
    if (++lodT > 120 || lodN !== scene.children.length) { lodT = 0; lodN = scene.children.length; lods.length = 0; scene.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.userData.lod) lods.push(o); }); }
    v.setFromMatrixPosition(camera.matrixWorld);
    for (let i = 0; i < lods.length; i++) {
      const o = lods[i], g = o.geometry, L = g.userData.lod; if (!L) continue;
      let b = lodBox.get(o); if (!b || b.g !== g) { if (!g.boundingBox) g.computeBoundingBox(); o.updateWorldMatrix(true, false); b = g.boundingBox.clone().applyMatrix4(o.matrixWorld); b.g = g; lodBox.set(o, b); } // kits are static
      let d = 0; if (lodOn) { if (L[4]) { if (!g.boundingSphere) g.computeBoundingSphere(); ball.copy(g.boundingSphere).applyMatrix4(o.matrixWorld); d = ball.center.distanceTo(v) - ball.radius; } else d = b.distanceToPoint(v); } // L[4]: a car's trim (js/vehicles.js farTyre), it moves
      const far = L[5] || FAR_M; // L[5]: a kit's own distance (js/richtex.js detail)
      if (!b.far && d > far) { b.far = true; g.setDrawRange(L[2], L[3]); } else if (b.far && d < far - 3) { b.far = false; g.setDrawRange(L[0], L[1]); } // 3 m of hysteresis: no flicker at the line
    }
  }
  // call right before renderer.render(scene, camera); `end` right after
  function begin() {
    frame++; hidden.length = 0; lodPick(); if (!on) return;
    camera.updateMatrixWorld(); pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); camF.setFromProjectionMatrix(pv);
    const shadow = sun && sun.castShadow && sun.visible && (sun.shadow.autoUpdate || sun.shadow.needsUpdate);
    let shF = null; if (shadow) { sun.updateMatrixWorld(); sun.target.updateMatrixWorld(); sun.shadow.updateMatrices(sun); shF = sun.shadow.getFrustum();
      ld.setFromMatrixPosition(sun.target.matrixWorld).sub(v.setFromMatrixPosition(sun.matrixWorld)); const dy = Math.min(-0.2, ld.y); ld.multiplyScalar(-1 / dy); } // ld: where a point's shadow goes per metre it drops
    const ch = scene.children; stats.roots = 0;
    for (let i = 0; i < ch.length; i++) {
      const r = ch[i]; if (!r.visible || r.isLight || r.isCamera) continue;
      let I = info.get(r); if (!I) { I = { t: -1e9, n: -1, ok: false }; info.set(r, I); }
      if (I.n !== r.children.length || frame - I.t > 120 + (i % 30)) measure(r, I); // re-measured every ~2 s: parts that move inside a root stay covered
      if (!I.ok) continue; stats.roots++;
      if (r.matrixAutoUpdate) r.updateMatrix(); r.matrixWorld.multiplyMatrices(scene.matrixWorld, r.matrix); // fresh, even while its subtree skips updates (below)
      const s = r.matrixWorld.getMaxScaleOnAxis() || 1;
      ball.center.copy(I.c).applyMatrix4(r.matrixWorld); ball.radius = I.r * s * 1.15 + 0.75;
      if (camF.intersectsSphere(ball) || (shF && shF.intersectsSphere(ball) && shadowSeen())) continue;
      r.visible = false; r.matrixWorldAutoUpdate = false; hidden.push(r); // js/fastmatrix.js: an unseen root's subtree skips its matrix walk this frame (caught up when it is back in view)
    }
    stats.hidden = hidden.length;
  }
  function end() { for (let i = 0; i < hidden.length; i++) { hidden[i].visible = true; hidden[i].matrixWorldAutoUpdate = true; } hidden.length = 0; }
  // (playtest 2026-12-12 F2) the same idea per caster, inside the sun's shadow pass only: a mesh whose shadow cannot land in view
  // is not drawn into the shadow map. A shadow falls from a caster along the light, so every point it shades lies in the caster's
  // box swept along the light down to below the ground (the hull of the box and its moved copy); if that hull is outside one plane
  // of the camera's view, nothing it shades can be seen. fitShadowBox (js/main.js) is a light-space rectangle and three tests
  // loose bounding spheres, so at home about half the shadow pass was such casters: merged blocks behind the camera, cars, people.
  // castShadow is off for that pass only (the main pass ignores it) and put back straight after. The map is reused for 2-4 frames,
  // so the margin is the camera's own travel (and turn, at 25 m) since the last redraw, x1.5, on top of 0.5 m for the soft edge.
  const plF = new THREE.Frustum(), lc = new THREE.Vector3(), le = new THREE.Vector3(), sv = new THREE.Vector3(), off = [], casters = [], prox = [], swap = [];
  const cp0 = new THREE.Vector3(), cf0 = new THREE.Vector3(), cf = new THREE.Vector3(); let castN = -1, castT = 0, shOn = true;
  const SH_Y0 = -1.5; // below the lowest ground that takes a shadow (the canal water is at -1.1)
  function shadowCull(cam) {
    if (!on || !shOn || cam !== camera || !sun.castShadow) return;
    if (++castT > 90 || castN !== scene.children.length) { castT = 0; castN = scene.children.length; casters.length = 0; prox.length = 0; scene.traverse((o) => { if (!o.isMesh) return; if (o.castShadow && o.frustumCulled !== false) casters.push(o); if (SHADOW_GEO.has(o)) prox.push(o); }); }
    cf.set(0, 0, -1).transformDirection(cam.matrixWorld); v.setFromMatrixPosition(cam.matrixWorld);
    const mg = 0.5 + Math.min(6, 1.5 * (v.distanceTo(cp0) + 25 * cf.distanceTo(cf0))); cp0.copy(v); cf0.copy(cf); stats.shMargin = +mg.toFixed(2);
    pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); plF.setFromProjectionMatrix(pv); const P = plF.planes;
    sv.copy(sun.target.position).sub(sun.position).normalize(); if (sv.y > -0.2) return; // (world positions: both are scene children)
    for (let i = 0; i < casters.length; i++) {
      const o = casters[i]; if (!o.castShadow || !o.visible) continue;
      let ex, ey, ez; if (o.boundingSphere !== undefined) { if (o.boundingSphere === null) o.computeBoundingSphere(); lc.copy(o.boundingSphere.center); ex = ey = ez = o.boundingSphere.radius; } // skinned and instanced: three's own culling sphere
      else { const g = o.geometry; if (!g) continue; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; if (b.isEmpty()) continue; b.getCenter(lc); ex = (b.max.x - b.min.x) / 2; ey = (b.max.y - b.min.y) / 2; ez = (b.max.z - b.min.z) / 2; }
      const m = o.matrixWorld.elements; lc.applyMatrix4(o.matrixWorld);
      le.set(Math.abs(m[0]) * ex + Math.abs(m[4]) * ey + Math.abs(m[8]) * ez, Math.abs(m[1]) * ex + Math.abs(m[5]) * ey + Math.abs(m[9]) * ez, Math.abs(m[2]) * ex + Math.abs(m[6]) * ey + Math.abs(m[10]) * ez); // the world box around it
      if (!(le.x < 1e4 && le.y < 1e4 && le.z < 1e4)) continue; const t = Math.max(0, lc.y + le.y - SH_Y0) / -sv.y; let out = false;
      for (let k = 0; k < 6 && !out; k++) { const n = P[k].normal, r = Math.abs(n.x) * le.x + Math.abs(n.y) * le.y + Math.abs(n.z) * le.z + mg, s0 = n.dot(lc) + P[k].constant; if (Math.max(s0, s0 + t * n.dot(sv)) + r < 0) out = true; }
      if (out) { o.castShadow = false; off.push(o); }
    }
    stats.shCulled = off.length;
    for (let i = 0; i < prox.length; i++) { const o = prox[i]; if (!o.castShadow) continue; swap.push(o, o.geometry); o.geometry = SHADOW_GEO.get(o); } // kits with tree crowns cast from their coarse copy (js/richtex.js SHADOW_GEO, gameplay audit F2/F3)
  }
  if (renderer) { const SM = renderer.shadowMap, draw = SM.render.bind(SM); SM.render = (lights, sc, cam) => { if (SM.enabled && (SM.autoUpdate || SM.needsUpdate) && lights.length === 1 && lights[0] === sun) shadowCull(cam); /* the sun's map only: a lamp's shadow would fall another way */ try { draw(lights, sc, cam); } finally { for (let i = 0; i < off.length; i++) off[i].castShadow = true; off.length = 0; for (let i = 0; i < swap.length; i += 2) swap[i].geometry = swap[i + 1]; swap.length = 0; } }; }
  return { begin, end, stats, get on() { return on; }, set on(b) { on = !!b; }, get shadowCull() { return shOn; }, set shadowCull(b) { shOn = !!b; }, get lod() { return lodOn; }, set lod(b) { lodOn = !!b; }, get lodN() { return lods.length; } }; // shadowCull, lod: test hooks (S.rootCull.shadowCull = false)
}
