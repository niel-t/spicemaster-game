// The crown of De Kroon van Kaasland as a thing (part 2, js/kroonstraat.js and js/kroondam.js): one gold mesh with a purple velvet
// inside, on the roof of a van, over the door of the warehouse, on a cushion on the Dam and on whoever won. One geometry, one
// material: a crown is one draw call wherever it sits. Its size: about 1 wide and 0.62 high, standing on y = 0.
let geo = null, mat = null;
export function crownMesh(THREE, size = 1) {
  if (!geo) {
    const P = [], N = [], C = [], GOLD = [1, 0.72, 0.16], GEM = [[0.75, 0.05, 0.08], [0.1, 0.45, 0.2], [0.12, 0.25, 0.7]], VEL = [0.3, 0.07, 0.36];
    const add = (g, col, x = 0, y = 0, z = 0) => { const q = g.index ? g.toNonIndexed() : g; q.computeVertexNormals(); const p = q.attributes.position, n = q.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(...col); } };
    const PT = 8, S = PT * 2, r0 = 0.44, r1 = 0.52, band = 0.2, at = (i, r, y) => { const a = (i / S) * Math.PI * 2; return [Math.sin(a) * r, y, Math.cos(a) * r]; }; // the zigzag band: points out a little
    const tri = [], T = (a, b, c) => { tri.push(...a, ...b, ...c); };
    for (let i = 0; i < S; i++) { const t = (k) => (k % 2 ? [r0 + 0.03, 0.27] : [r1, 0.56]), [ra, ya] = t(i), [rb, yb] = t(i + 1), a = at(i, r0, 0), b = at(i + 1, r0, 0), c = at(i + 1, rb, yb), d = at(i, ra, ya); T(a, b, c); T(a, c, d); T(a, c, b); T(a, d, c); }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3)); add(g, GOLD); }
    add(new THREE.TorusGeometry(r0 + 0.01, 0.035, 6, 24).rotateX(Math.PI / 2), GOLD, 0, 0.035, 0); add(new THREE.TorusGeometry(r0 + 0.025, 0.022, 6, 24).rotateX(Math.PI / 2), GOLD, 0, band, 0);
    add(new THREE.SphereGeometry(r0 - 0.03, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1), VEL, 0, 0.02, 0);
    for (let i = 0; i < PT; i++) { const [x, , z] = at(i * 2, r1, 0), [gx, , gz] = at(i * 2 + 1, r0 + 0.03, 0); add(new THREE.SphereGeometry(0.05, 8, 6), GOLD, x, 0.58, z); add(new THREE.SphereGeometry(0.04, 6, 5), GEM[i % 3], gx, 0.12, gz); }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.computeBoundingSphere();
    mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.45, emissive: 0x4a2c00, emissiveIntensity: 0.55 }); // (a little glow of its own: it must read as gold at dusk too)
  }
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.name = 'kroon'; m.userData.crown = true; m.scale.setScalar(size); return m;
}
// put the crown on a thing, or take it off: at = { x, y, z, size }. A clone (oof.clone(true)) brings its own along; it is found by name.
export function setCrown(THREE, obj, on, at) {
  if (!obj) return; let m = obj.children.find((c) => c.name === 'kroon');
  if (!m && !on) return; if (!m) { m = crownMesh(THREE, at.size); m.position.set(at.x || 0, at.y, at.z || 0); obj.add(m); }
  m.visible = !!on;
}
// on a head (js/characters.js userData.head: its origin is the neck)
export function crownHead(THREE, p) { const m = crownMesh(THREE, 0.3); m.position.set(0, 0.265, -0.01); m.rotation.x = -0.06; p.userData.head.add(m); return m; }
// the gold bar from De Kaaslandsche Bank (js/kraak.js): the doorstop of the warehouse. One draw call.
export function goldStop(THREE) {
  const g = new THREE.BoxGeometry(0.62, 0.22, 0.3), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.86); p.setZ(i, p.getZ(i) * 0.66); } g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xf0c038, emissive: 0x5a4000 })); m.name = 'goudstaaf'; return m;
}
// the auction clock from De Kruidenveiling (js/kraak.js): the trophy on the back wall of the warehouse. One draw call.
export function auctionClock(THREE, canvasTex) {
  const t = canvasTex(256, 256, (g) => { g.fillStyle = '#7a5a2a'; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill(); g.fillStyle = '#f4efdc'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.strokeStyle = '#1f4a34'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#1a1a1a'; g.font = 'bold 24px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.fillText(String(i * 10 || 100), 128 + Math.sin(a) * 86, 128 - Math.cos(a) * 86); }
    g.fillStyle = '#c8241a'; g.font = 'bold 17px Arial'; g.fillText('AALSMEER', 128, 168); g.fillText('W / KILO', 128, 188); g.strokeStyle = '#c8241a'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(182, 78); g.stroke(); });
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), new THREE.MeshLambertMaterial({ map: t, transparent: true })); m.name = 'veilingklok'; return m;
}
