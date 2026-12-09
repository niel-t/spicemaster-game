// What you see from the snelweg (2026-12-09, Tristan: "refine the trees, buildings next to the highway with commercials and brand
// names and billboards"). js/ringweg.js decides where things stand; this file makes them, cheaply:
//   - buildings: row houses with a pitched roof, galerijflats, glass offices and bedrijfshallen, facing the road. Walls carry a
//     window texture laid out in metres (a window stays a window whatever the size), tinted per building by vertex colour.
//     Four meshes for every building on the ring: windows, office glass, plain (halls, roofs), and the signs.
//   - brand signs on hall and office roofs, and reclamemasten (the two-sided LED masts of the A10) along the verge, all printed
//     from one ad atlas of Kaasland's own brands (the parody chains, cars and shops the game already has): one texture, one mesh.
//   - trees: round ones, rows of populieren and silvery wilgen, three instanced meshes, each tree its own tint, size and turn.
import { IS_PHONE } from './mobile.js';
export const ADS = [ // [brand, slogan, background, brand colour, slogan colour, mark]
  ['Albert Kaas', 'Gewoon goed gesneden', '#1e78c8', '#ffffff', '#cfe6ff', 'circle'],
  ['Dumbo', 'Hallo Dumbo!', '#f6c400', '#1a1a1a', '#1a1a1a', 'dot'],
  ['Oldi', 'Op = op.', '#1c3f94', '#ffffff', '#ffb020', 'stripes'],
  ['Dirk van de Brug', 'Scherp aan de gracht', '#d81e1e', '#ffffff', '#ffe0e0', 'bar'],
  ['EkoPlasma', 'Puur. Eerlijk. Peperduur.', '#3f8a2a', '#ffffff', '#e0f4c8', 'leaf'],
  ['Kaasla', 'Stil. Snel. Geleast.', '#111316', '#ffffff', '#c8ccd2', 'bar'],
  ['Kaapra Formaggio', 'Voel wat de klant voelt', '#3a3e44', '#d8935a', '#e8e4dc', 'stripes'],
  ['Kaassan Diamonds', 'Gratis rondleiding · sinds 1879', '#0e1a2a', '#e8d8a0', '#ffffff', 'diamond'],
  ["Eddy's Kruiden", 'Pittig sinds Pa', '#14499a', '#ffd23a', '#ffffff', 'chili'],
  ['Blokaas Specerijen', 'De trots van Almere', '#e8e4da', '#7a2a1a', '#3a3a3a', 'bar'],
  ['Tryshtahn Auto', 'Occasions met karakter', '#1a1a1a', '#f2c31a', '#ffffff', 'stripes'],
  ['Kaasdows XL', 'Nu met draaiende molen', '#2a6ad8', '#ffffff', '#d8e8ff', 'window'],
  ['Shmokia', 'Onverwoestbaar. Echt.', '#2a8ad8', '#ffffff', '#e0f0ff', 'dot'],
  ['De Kaaskorf', 'Het warenhuis van Kaasland', '#1a1a1a', '#ffffff', '#c8b890', 'bar'],
  ['Cijfer & Co', 'Wij tellen, u betaalt', '#f4f2ec', '#1f3c78', '#3a3a3a', 'circle'],
  ['Hotel Kaasland', 'Kamers vanaf W 99', '#7a1a3a', '#ffffff', '#f4d8e0', 'diamond'],
];
const COLS = 4, ROWS = 4, CW = 512, CH = 256;
let atlas = null;
export function adAtlas(THREE) {
  if (atlas) return atlas;
  const cv = document.createElement('canvas'); cv.width = COLS * CW; cv.height = ROWS * CH; const g = cv.getContext('2d');
  ADS.forEach(([brand, slogan, bg, fg, sc, mark], i) => {
    const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH; g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip();
    g.fillStyle = bg; g.fillRect(x, y, CW, CH);
    g.fillStyle = fg; g.globalAlpha = 0.18; // a mark of its own behind the words
    if (mark === 'circle') { g.beginPath(); g.arc(x + CW - 70, y + 70, 120, 0, 7); g.fill(); }
    else if (mark === 'dot') { g.beginPath(); g.arc(x + 60, y + CH - 40, 90, 0, 7); g.fill(); }
    else if (mark === 'stripes') for (let k = 0; k < 6; k++) g.fillRect(x + CW - 150 + k * 26, y, 12, CH);
    else if (mark === 'bar') g.fillRect(x, y + CH - 54, CW, 30);
    else if (mark === 'leaf') { g.beginPath(); g.ellipse(x + CW - 80, y + 80, 70, 120, 0.7, 0, 7); g.fill(); }
    else if (mark === 'diamond') { g.beginPath(); g.moveTo(x + CW - 90, y + 20); g.lineTo(x + CW - 20, y + 110); g.lineTo(x + CW - 90, y + 220); g.lineTo(x + CW - 160, y + 110); g.fill(); }
    else if (mark === 'chili') { g.beginPath(); g.ellipse(x + CW - 90, y + 120, 34, 110, 0.5, 0, 7); g.fill(); }
    else if (mark === 'window') for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) g.fillRect(x + CW - 170 + a * 74, y + 40 + b * 74, 66, 66);
    g.globalAlpha = 1;
    const fit = (txt, size, maxW, weight) => { let s = size; g.font = `${weight} ${s}px "Arial Black", Arial, sans-serif`; while (g.measureText(txt).width > maxW && s > 20) { s -= 4; g.font = `${weight} ${s}px "Arial Black", Arial, sans-serif`; } return s; };
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const bs = fit(brand, 104, CW - 60, 900); g.fillStyle = fg; g.fillText(brand, x + 30, y + 40 + bs);
    fit(slogan, 40, CW - 60, 700); g.fillStyle = sc; g.fillText(slogan, x + 32, y + CH - 34);
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 8; g.strokeRect(x + 4, y + 4, CW - 8, CH - 8); g.restore();
  });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const cell = (i) => { i %= ADS.length; const c = i % COLS, r = Math.floor(i / COLS); return [c / COLS, 1 - (r + 1) / ROWS, (c + 1) / COLS, 1 - r / ROWS]; };
  return (atlas = { tex, cell, n: ADS.length });
}
// a plane w x h printing ad i, moved by matrix m
function adPlane(THREE, A, i, w, h, m) { const g = new THREE.PlaneGeometry(w, h), [u0, v0, u1, v1] = A.cell(i), uv = g.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) ? u1 : u0, uv.getY(k) ? v1 : v0); g.applyMatrix4(m); return g; }
// window textures, one window (or one bay of curtain wall) per repeat
function facadeTex(THREE, office) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d');
  if (office) { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#9ab8d0'); gr.addColorStop(0.7, '#4a6a88'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.fillStyle = '#e8eef2'; g.fillRect(0, 46, 64, 18); g.fillStyle = '#c8d0d8'; g.fillRect(0, 0, 3, 64); }
  else { g.fillStyle = '#f4f2ec'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#26303a'; g.fillRect(12, 12, 40, 36); g.fillStyle = '#5a6a7a'; g.fillRect(12, 12, 40, 7); g.fillStyle = '#e8e4da'; g.fillRect(31, 12, 2, 36); g.fillStyle = '#c8c4ba'; g.fillRect(9, 48, 46, 4); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// a box with its walls' UVs in metres (pw x ph a repeat), standing on y = 0
function metricBox(THREE, w, h, d, pw, ph) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [0, 0], [0, 0], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k, [fw, fh] = dims[f]; uv.setXY(i, fw ? uv.getX(i) * fw / pw : 0.02, fh ? uv.getY(i) * fh / ph : 0.02); }
  g.translate(0, h / 2, 0); return g;
}
// buildings: [{ x, z, ry, type: 'huis'|'flat'|'kantoor'|'hal', w, d, h, wall, roof, sign }] (local +z faces the road)
export function buildBuildings(THREE, kit, lam, list) {
  const A = adAtlas(THREE), kRes = kit(), kOff = kit(), kPlain = kit(), signs = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const L = (b, lx, lz) => { const c = Math.cos(b.ry), s = Math.sin(b.ry); return [b.x + lx * c + lz * s, b.z - lx * s + lz * c]; }; // local → world
  for (const b of list) {
    const { w, d, h, ry } = b;
    if (b.type === 'huis') { kRes.geo(metricBox(THREE, w, h, d, 3.2, 2.9), b.wall, b.x, 0, b.z, 0, ry);
      const rh = 3.2, sh = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.3, 0), new THREE.Vector2(d / 2 + 0.3, 0), new THREE.Vector2(0, rh)]), rg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.4, bevelEnabled: false }); rg.translate(0, 0, -(w + 0.4) / 2); rg.rotateY(Math.PI / 2);
      kPlain.geo(rg, b.roof, b.x, h, b.z, 0, ry); }
    else if (b.type === 'flat') { kRes.geo(metricBox(THREE, w, h, d, 3.6, 2.9), b.wall, b.x, 0, b.z, 0, ry); kPlain.box(w + 0.3, 0.5, d + 0.3, b.roof, b.x, h + 0.25, b.z, ry); }
    else if (b.type === 'kantoor') { kOff.geo(metricBox(THREE, w, h, d, 1.8, 3.7), b.wall, b.x, 0, b.z, 0, ry); kPlain.box(w * 0.6, 3, d * 0.6, 0x8a8e94, b.x, h + 1.5, b.z, ry); }
    else { kPlain.box(w, h, d, b.wall, b.x, h / 2, b.z, ry); // a hall: cladding
      const [dx, dz] = L(b, w * 0.25, d / 2 + 0.05); kPlain.box(4.2, 4.2, 0.12, 0x2a2e34, dx, 2.1, dz, ry); } // and a loading door
    if (b.sign != null) { const top = b.type === 'kantoor' ? h + 3 : h + 0.4, sw = Math.min(w * 0.85, b.type === 'kantoor' ? 16 : 13), sh = sw / 2, [x, z] = L(b, 0, d / 2 - 1.2);
      kPlain.box(sw + 0.3, sh + 1.2, 0.35, 0x2a2e34, x, top + sh / 2 + 0.45, z, ry); // the frame, down to the roof
      const [fx, fz] = L(b, 0, d / 2 - 1.2 + 0.19); q.setFromAxisAngle(up, ry); m4.compose(new THREE.Vector3(fx, top + sh / 2 + 0.9, fz), q, one); signs.push(adPlane(THREE, A, b.sign, sw, sh, m4)); }
  }
  const out = [], res = facadeTex(THREE, false), off = facadeTex(THREE, true);
  const a = kRes.build(lam({ vertexColors: true, map: res })), b = kOff.build(lam({ vertexColors: true, map: off, emissive: 0x0a1018 })), c = kPlain.build(lam({ vertexColors: true }));
  for (const m of [a, b, c]) if (m) { m.castShadow = !IS_PHONE; m.receiveShadow = true; out.push(m); } // (a phone skips their shadow pass: 2,600 buildings)
  if (signs.length) out.push(new THREE.Mesh(mergeGeos(THREE, signs), lam({ map: A.tex, emissive: 0xffffff, emissiveMap: A.tex, emissiveIntensity: 0.22 })));
  return out;
}
// reclamemasten: [{ x, z, ry, a, b }] a pole and a two-sided screen turned to the traffic, ad a on the front, b on the back
export function buildBillboards(THREE, kit, lam, list) {
  const A = adAtlas(THREE), K = kit(), boards = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), W = 12, H = 6, Y = 19;
  for (const m of list) { K.cyl(0.55, 0.7, Y - H / 2, 0x8a8e94, m.x, (Y - H / 2) / 2, m.z, 10); K.box(W + 0.6, H + 0.6, 0.7, 0x2a2e34, m.x, Y, m.z, m.ry); K.box(2.2, 0.5, 2.2, 0x6a6e74, m.x, 0.25, m.z, m.ry);
    for (const [face, ad] of [[0, m.a], [Math.PI, m.b]]) { const r = m.ry + face; q.setFromAxisAngle(up, r); m4.compose(new THREE.Vector3(m.x + Math.sin(r) * 0.37, Y, m.z + Math.cos(r) * 0.37), q, one); boards.push(adPlane(THREE, A, ad, W, H, m4)); } }
  const out = []; const k = K.build(); if (k) { k.castShadow = true; out.push(k); }
  if (boards.length) out.push(new THREE.Mesh(mergeGeos(THREE, boards), lam({ map: A.tex, emissive: 0xffffff, emissiveMap: A.tex, emissiveIntensity: 0.35 })));
  return out;
}
// trees: [{ x, z, k, kind: 0 round | 1 populier | 2 wilg, ry, tint }]
const TINTS = [0xffffff, 0xeef4e0, 0xdce8cc, 0xf4f0d4, 0xd0e0c4, 0xe4ecd8];
export function buildTrees(THREE, kit, list) {
  const canopy = (g) => { g.userData.canopy = true; return g; }, protos = [];
  { const K = kit(); K.cyl(0.18, 0.26, 3, 0x5e4a36, 0, 1.5, 0, 6); K.geo(canopy(new THREE.SphereGeometry(2.4, 7, 5)), 0x5f8a3c, 0, 5, 0); K.geo(canopy(new THREE.SphereGeometry(1.5, 5, 4)), 0x6a9444, 1.2, 6.1, 0.6); protos.push(K.build()); }
  { const K = kit(); K.cyl(0.12, 0.2, 4, 0x6a5a44, 0, 2, 0, 6); K.geo(canopy(new THREE.SphereGeometry(1.5, 6, 6)), 0x56803a, 0, 8.6, 0, 0, 0, 0, 1, 3.6, 1); protos.push(K.build()); } // populier: tall and slim
  { const K = kit(); K.cyl(0.3, 0.42, 2.2, 0x5a4a3a, 0, 1.1, 0, 7); K.geo(canopy(new THREE.SphereGeometry(2.6, 7, 5)), 0x8aa468, 0, 3.6, 0, 0, 0, 0, 1.35, 0.75, 1.35); protos.push(K.build()); } // wilg: low, wide and silvery
  const out = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  for (let kind = 0; kind < 3; kind++) { const L = list.filter((t) => t.kind === kind); if (!L.length) continue; const p = protos[kind], im = new THREE.InstancedMesh(p.geometry, p.material, L.length);
    L.forEach((t, i) => { q.setFromAxisAngle(up, t.ry); m4.compose(new THREE.Vector3(t.x, 0, t.z), q, new THREE.Vector3(t.k, t.k * (0.9 + (t.tint % 3) * 0.08), t.k)); im.setMatrixAt(i, m4); im.setColorAt(i, col.setHex(TINTS[t.tint % TINTS.length])); });
    im.frustumCulled = false; out.push(im); } // (no shadows: 900 trees, as before)
  return out;
}
function mergeGeos(THREE, geos) { let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of geos) { P.set(g.attributes.position.array, ov * 3); N.set(g.attributes.normal.array, ov * 3); U.set(g.attributes.uv.array, ov * 2); const ix = g.index.array; for (let k = 0; k < ix.length; k++) I[oi + k] = ix[k] + ov; ov += g.attributes.position.count; oi += ix.length; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2)); out.setIndex(new THREE.BufferAttribute(I, 1)); return out; }
