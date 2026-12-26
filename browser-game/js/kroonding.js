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
// great-great-grandfather above the mixing table (js/kraak.js k.doek), on two chains from the roof. Two draw calls
export function opaDoek(THREE, canvasTex, up = 1.6) {
  const g = museumArt(THREE, canvasTex).one('opa', 1.15), P = []; for (const s of [-0.42, 0.42]) { const x = s, w = 0.018; P.push(x - w, 0.7, 0, x + w, 0.7, 0, x + w, 0.7 + up, 0, x - w, 0.7, 0, x + w, 0.7 + up, 0, x - w, 0.7 + up, 0); }
  const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const c = new THREE.Mesh(b, new THREE.MeshBasicMaterial({ color: 0x6a6458, side: THREE.DoubleSide })); g.add(c); g.castShadow = true; return g;
}
// the auction clock from De Kruidenveiling (js/kraak.js): the trophy on the back wall of the warehouse. One draw call.
export function auctionClock(THREE, canvasTex) {
  const t = canvasTex(256, 256, (g) => { g.fillStyle = '#7a5a2a'; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill(); g.fillStyle = '#f4efdc'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.strokeStyle = '#1f4a34'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#1a1a1a'; g.font = 'bold 24px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; g.fillText(String(i * 10 || 100), 128 + Math.sin(a) * 86, 128 - Math.cos(a) * 86); }
    g.fillStyle = '#c8241a'; g.font = 'bold 17px Arial'; g.fillText('AALSMEER', 128, 168); g.fillText('W / KILO', 128, 188); g.strokeStyle = '#c8241a'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(182, 78); g.stroke(); });
  const m = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), new THREE.MeshLambertMaterial({ map: t, transparent: true })); m.name = 'veilingklok'; return m;
}
// the paintings of the Rijkskruidmuseum (js/levels/kruidmuseum.js) on one picture sheet: a whole wall of them is one draw call. 'opa' is
// Eddy's great-great-grandfather selling cumin: he hangs in the museum, travels under Eddy's arm, and ends up above the mixing table
const ART = { nacht: [0, 0, 640, 360], opa: [640, 0, 256, 320], still: [0, 360, 256, 220], molen: [256, 360, 256, 220], dame: [640, 320, 200, 260], schip: [0, 580, 320, 220] }, AW = 1024, AH = 800; // px on the sheet
let artTex = null, artMat = null;
function drawArt(g) {
  const frame = (k, bg) => { const [x, y, w, h] = ART[k]; g.fillStyle = '#6a4a14'; g.fillRect(x, y, w, h); g.fillStyle = '#d8a838'; g.fillRect(x + 4, y + 4, w - 8, h - 8); g.fillStyle = '#8a6420'; g.fillRect(x + 14, y + 14, w - 28, h - 28); const q = g.createRadialGradient(x + w * 0.45, y + h * 0.4, 10, x + w / 2, y + h / 2, w * 0.62); q.addColorStop(0, bg[0]); q.addColorStop(1, bg[1]); g.fillStyle = q; g.fillRect(x + 18, y + 18, w - 36, h - 36); g.save(); g.beginPath(); g.rect(x + 18, y + 18, w - 36, h - 36); g.clip(); g.translate(x, y); };
  const el = (x, y, rx, ry, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, r, 0, 7); g.fill(); }, bx = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const man = (x, y, s, coat, hat, skin = '#d8a27a') => { el(x, y + 74 * s, 34 * s, 62 * s, coat); el(x, y + 24 * s, 26 * s, 9 * s, '#efe6d0'); el(x, y, 15 * s, 19 * s, skin); el(x, y + 14 * s, 9 * s, 9 * s, '#5a3a20'); el(x, y - 14 * s, 30 * s, 7 * s, hat); bx(x - 14 * s, y - 34 * s, 28 * s, 20 * s, hat); bx(x - 6 * s, y - 3 * s, 3 * s, 3 * s, '#1a1008'); bx(x + 4 * s, y - 3 * s, 3 * s, 3 * s, '#1a1008'); };
  frame('nacht', ['#6a5226', '#140e08']); // De Nachtwacht: a company of spice men, one of them with a doner spit for a pike
  for (const [x, y, s, c] of [[90, 130, 0.8, '#2a2018'], [170, 118, 0.8, '#3a2418'], [250, 124, 0.85, '#241c16'], [400, 118, 0.85, '#2e2418'], [480, 126, 0.8, '#3a2a1a'], [560, 134, 0.8, '#241a14']]) man(x, y, s, c, '#17110c', '#b8865e');
  g.strokeStyle = '#8a6a3a'; g.lineWidth = 4; for (const [a, b, c, d] of [[120, 260, 70, 40], [210, 250, 250, 36], [440, 250, 520, 40], [520, 270, 590, 60]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
  g.fillStyle = '#a85a28'; g.beginPath(); g.moveTo(498, 60); g.lineTo(538, 60); g.lineTo(524, 128); g.lineTo(512, 128); g.closePath(); g.fill(); man(290, 150, 1.15, '#1a1412', '#120c08'); bx(262, 210, 56, 12, '#a02a20'); man(365, 158, 1.05, '#d8b858', '#e8d8a0'); el(215, 232, 16, 20, '#e8c878'); el(215, 208, 9, 10, '#e8b890'); g.restore();
  frame('opa', ['#8a6a3a', '#1e140c']); // great-great-grandfather: the same nose, a big moustache, one hand on his cumin
  bx(18, 212, 220, 100, '#4a2c16'); bx(18, 208, 220, 10, '#7a4e28'); el(128, 210, 62, 92, '#2c3440'); el(128, 132, 34, 12, '#f4ecd8'); el(128, 98, 28, 35, '#dca47c'); el(128, 104, 6, 10, '#c88a62'); el(118, 118, 15, 6, '#4a2e18', 0.2); el(138, 118, 15, 6, '#4a2e18', -0.2); bx(114, 90, 7, 4, '#1a1008'); bx(135, 90, 7, 4, '#1a1008'); bx(111, 82, 12, 3, '#4a2e18'); bx(133, 82, 12, 3, '#4a2e18');
  el(128, 70, 46, 9, '#16110d'); bx(104, 32, 48, 38, '#16110d'); bx(104, 58, 48, 7, '#c8a040'); el(74, 232, 40, 30, '#c8a878'); el(74, 210, 32, 13, '#8a6428'); for (let i = 0; i < 60; i++) bx(48 + (i * 37) % 52, 201 + (i * 13) % 17, 4, 1.6, ['#c89a50', '#6a4818', '#a87a34'][i % 3]); el(108, 212, 13, 9, '#dca47c', -0.3); bx(160, 176, 5, 40, '#c8a040'); bx(140, 176, 45, 4, '#c8a040'); el(146, 196, 11, 5, '#d8b050'); el(180, 192, 11, 5, '#d8b050');
  bx(156, 236, 66, 26, '#efe2c0'); g.fillStyle = '#4a2e18'; g.font = 'bold 17px Georgia'; g.textAlign = 'center'; g.fillText('KOMIJN', 189, 255); g.restore();
  frame('still', ['#5a4a32', '#16110c']); bx(18, 150, 220, 60, '#5e3c22'); el(80, 138, 34, 30, '#c8641e'); el(80, 116, 24, 8, '#e8883a'); el(140, 146, 22, 20, '#e8c84a'); el(176, 144, 26, 24, '#a02a20'); el(176, 124, 3, 8, '#4a6a2a'); bx(196, 92, 18, 62, '#3a5a4a'); el(118, 168, 18, 9, '#f4e4c0'); g.restore();
  frame('molen', ['#b8c4c0', '#5a6a6a']); bx(18, 150, 220, 60, '#6a7a3a'); bx(18, 172, 220, 10, '#8ab0b8'); g.fillStyle = '#6a4a30'; g.beginPath(); g.moveTo(104, 160); g.lineTo(152, 160); g.lineTo(142, 88); g.lineTo(114, 88); g.closePath(); g.fill(); g.strokeStyle = '#3a2412'; g.lineWidth = 7; for (const [a, b] of [[74, 40], [182, 40]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(256 - a, 136); g.stroke(); } el(128, 88, 8, 8, '#2a1a0c'); g.restore();
  frame('dame', ['#4a5a4a', '#121812']); el(100, 220, 58, 74, '#3a5a9a'); el(100, 148, 30, 10, '#f4ecd8'); el(100, 112, 24, 30, '#ecc09a'); g.fillStyle = '#f0c840'; g.beginPath(); g.ellipse(100, 92, 30, 20, 0, Math.PI, 0); g.fill(); bx(70, 90, 60, 8, '#3a6ab8'); el(124, 130, 4, 5, '#f4f4f4'); bx(91, 108, 6, 4, '#1a1008'); bx(105, 108, 6, 4, '#1a1008'); el(100, 126, 6, 2.5, '#b84a3a'); el(60, 210, 22, 15, '#c8641e'); g.restore();
  frame('schip', ['#a8b4b8', '#4a565e']); bx(18, 150, 284, 60, '#3a5058'); g.fillStyle = '#4a2c16'; g.beginPath(); g.moveTo(86, 140); g.lineTo(240, 140); g.lineTo(222, 172); g.lineTo(104, 172); g.closePath(); g.fill(); for (const [x, h] of [[116, 70], [160, 90], [204, 64]]) { bx(x - 2, 142 - h, 4, h, '#2a1a0c'); bx(x - 20, 146 - h, 40, h * 0.6, '#f0e6cc'); } bx(160, 44, 22, 9, '#c8641e'); g.restore();
}
export function museumArt(THREE, canvasTex) {
  if (!artTex) { artTex = canvasTex(AW, AH, drawArt); artMat = new THREE.MeshLambertMaterial({ map: artTex, emissive: 0x8a8070, emissiveMap: artTex }); }
  const push = (P, U, k, x, y, z, w) => { const [px, py, pw, ph] = ART[k], h = w * ph / pw, u0 = px / AW, u1 = (px + pw) / AW, v1 = 1 - py / AH, v0 = 1 - (py + ph) / AH, d = 0.07, f = [u0 + 0.004, u0 + 0.006, v0 + 0.004, v0 + 0.006];
    const Q = (a, b, c, e, u) => { for (const [q, n] of [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [e, 3]]) { P.push(...q); U.push(...u[n]); } }, x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2, fr = [[f[0], f[2]], [f[1], f[2]], [f[1], f[3]], [f[0], f[3]]];
    Q([x0, y0, z + d], [x1, y0, z + d], [x1, y1, z + d], [x0, y1, z + d], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]); Q([x0, y1, z + d], [x1, y1, z + d], [x1, y1, z], [x0, y1, z], fr); Q([x0, y0, z], [x0, y0, z + d], [x0, y1, z + d], [x0, y1, z], fr); Q([x1, y0, z + d], [x1, y0, z], [x1, y1, z], [x1, y1, z + d], fr); Q([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], fr); };
  const mesh = (P, U) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); return new THREE.Mesh(g, artMat); };
  return { mat: artMat, wall(list, OX, Z0) { const P = [], U = []; for (const [k, x, z, w, y] of list) push(P, U, k, OX + x, y, Z0 + z + 0.02, w); return mesh(P, U); }, one(k, w) { const P = [], U = []; push(P, U, k, 0, 0, 0, w); const m = mesh(P, U); m.name = 'doek-' + k; return m; } };
}
