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
// facade textures, each one repeat of a wall laid out in metres, light enough to take the building's colour as a tint
const texCache = {};
function canvasTex(THREE, key, w, h, draw) {
  if (texCache[key]) return texCache[key];
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (texCache[key] = t);
}
const rndOf = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const glass = (g, x, y, w, h, r, lit) => { const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, lit ? '#f4d890' : '#4a5a6a'); gr.addColorStop(1, lit ? '#c8a050' : '#1e2630'); g.fillStyle = gr; g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(x, y + h * 0.7); g.lineTo(x + w * 0.5, y); g.lineTo(x + w * 0.75, y); g.lineTo(x, y + h); g.fill(); if (r() < 0.35 && !lit) { g.fillStyle = r() < 0.5 ? '#e8e0d0' : '#c8b8a0'; g.fillRect(x, y, w * 0.28, h); g.fillRect(x + w * 0.72, y, w * 0.28, h); } };
// brick row house: 4 bays x 3 floors in one 256x256 repeat (12.8 m x 8.7 m)
function huisTex(THREE) { return canvasTex(THREE, 'huis', 256, 256, (g, W, H) => { const r = rndOf(11);
  g.fillStyle = '#e4dcd2'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 6) { const off = (y / 6) % 2 ? 7 : 0; for (let x = -off; x < W; x += 14) { const v = 210 + Math.floor(r() * 40); g.fillStyle = `rgb(${v},${v - 8},${v - 16})`; g.fillRect(x + 1, y + 1, 12, 4); } }
  for (let f = 0; f < 3; f++) for (let b = 0; b < 4; b++) { const x = b * 64 + 14, y = f * 85 + 16, w = 36, h = f === 2 ? 40 : 52;
    g.fillStyle = '#f6f4ee'; g.fillRect(x - 4, y - 4, w + 8, h + 8); glass(g, x, y, w, h, r, r() < 0.12); g.fillStyle = '#f6f4ee'; g.fillRect(x + w / 2 - 1.5, y, 3, h); g.fillRect(x, y + h * 0.3, w, 3);
    g.fillStyle = '#8a8076'; g.fillRect(x - 6, y + h + 4, w + 12, 4); }
  for (let b = 0; b < 4; b += 2) { g.fillStyle = ['#2a4a3a', '#5a2a22', '#1e2a44'][b % 3]; g.fillRect(b * 64 + 24, 214, 18, 42); } // doors on the ground floor
}); }
// galerijflat: concrete bands, windows and a balcony rail, 2 bays x 2 floors (7.2 m x 5.8 m)
function flatTex(THREE) { return canvasTex(THREE, 'flat', 256, 256, (g, W, H) => { const r = rndOf(23);
  g.fillStyle = '#ece8e0'; g.fillRect(0, 0, W, H);
  for (let f = 0; f < 2; f++) { const y0 = f * 128; g.fillStyle = '#d4d0c8'; g.fillRect(0, y0 + 100, W, 28);
    for (let b = 0; b < 2; b++) { const x0 = b * 128; glass(g, x0 + 10, y0 + 18, 70, 72, r, r() < 0.15); g.fillStyle = '#f4f2ec'; g.fillRect(x0 + 44, y0 + 18, 3, 72); glass(g, x0 + 90, y0 + 18, 28, 82, r, false); g.fillStyle = ['#c84a2a', '#2a6a9a', '#e8b030', '#4a8a4a'][Math.floor(r() * 4)]; g.fillRect(x0 + 90, y0 + 18, 28, 82); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0 + 92, y0 + 22, 24, 74);
      g.fillStyle = '#8a8e94'; g.fillRect(x0, y0 + 98, 128, 4); for (let k = 0; k < 128; k += 8) g.fillRect(x0 + k, y0 + 98, 2, 26); } }
}); }
// office curtain wall: 4 bays x 4 floors (7.2 m x 14.8 m), some panes lit, some blinds down
function kantoorTex(THREE) { return canvasTex(THREE, 'kantoor', 256, 256, (g, W, H) => { const r = rndOf(37);
  g.fillStyle = '#d8dee4'; g.fillRect(0, 0, W, H);
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) { const x = b * 64 + 3, y = f * 64 + 3, lit = r() < 0.2; const gr = g.createLinearGradient(x, y, x + 58, y + 50); gr.addColorStop(0, lit ? '#f0e4b8' : '#a8c4dc'); gr.addColorStop(1, lit ? '#c8b070' : '#3a5a7a'); g.fillStyle = gr; g.fillRect(x, y, 58, 50);
    if (r() < 0.3) { g.fillStyle = 'rgba(230,230,224,.85)'; g.fillRect(x, y, 58, 12 + r() * 30); } g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 6, y, 8, 50); g.fillStyle = '#9aa4ae'; g.fillRect(x, y + 50, 58, 11); }
}); }
// bedrijfshal: vertical ribbed cladding over the whole height, a strip of windows high up, a plinth (u 4 m a repeat, v the full wall)
function halTex(THREE) { return canvasTex(THREE, 'hal', 128, 256, (g, W, H) => { const r = rndOf(51);
  g.fillStyle = '#e8e8e6'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 8) { g.fillStyle = '#c8c8c6'; g.fillRect(x, 0, 2, H); g.fillStyle = '#f6f6f4'; g.fillRect(x + 3, 0, 2, H); }
  g.fillStyle = '#bcbcba'; g.fillRect(0, 0, W, 10); for (let k = 0; k < 2; k++) glass(g, k * 64 + 4, 30, 56, 26, r, false); g.fillStyle = '#9a9a98'; g.fillRect(0, 28, W, 2); g.fillRect(0, 56, W, 2);
  g.fillStyle = '#5a5e64'; g.fillRect(0, H - 26, W, 26);
}); }
// roof tiles for the pitched roofs (a 2 m repeat), and gravel for flat roofs
function pannenTex(THREE) { return canvasTex(THREE, 'pannen', 128, 128, (g, W, H) => { const r = rndOf(71); g.fillStyle = '#d8d4d0'; g.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 16) for (let x = (y / 16) % 2 ? -8 : 0; x < W; x += 16) { const v = 190 + Math.floor(r() * 50); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16, y); g.lineTo(x + 16, y + 12); g.quadraticCurveTo(x + 8, y + 17, x, y + 12); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + 13, 16, 3); }
}); }
// a box with its walls' UVs in metres (pw x ph a repeat; ph 0: the whole height is one repeat), standing on y = 0
function metricBox(THREE, w, h, d, pw, ph) {
  const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [0, 0], [0, 0], [w, h], [w, h]], u0 = Math.floor(Math.random() * 4) * 0.25;
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k, [fw, fh] = dims[f]; uv.setXY(i, fw ? u0 + uv.getX(i) * fw / pw : 0.5, fh ? (ph ? uv.getY(i) * fh / ph : uv.getY(i)) : 0.5); }
  g.translate(0, h / 2, 0); return g;
}
// buildings: [{ x, z, ry, type: 'huis'|'flat'|'kantoor'|'hal', w, d, h, wall, roof, sign }] (local +z faces the road)
export function buildBuildings(THREE, kit, lam, list) {
  const A = adAtlas(THREE), kH = kit(), kF = kit(), kO = kit(), kHal = kit(), kRoof = kit(), kPlain = kit(), signs = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  const L = (b, lx, lz) => { const c = Math.cos(b.ry), s = Math.sin(b.ry); return [b.x + lx * c + lz * s, b.z - lx * s + lz * c]; }; // local → world
  for (const b of list) {
    const { w, d, h, ry } = b;
    if (b.type === 'huis') { kH.geo(metricBox(THREE, w, h, d, 12.8, 8.7), b.wall, b.x, 0, b.z, 0, ry);
      const rh = 3.2, sh = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.3, 0), new THREE.Vector2(d / 2 + 0.3, 0), new THREE.Vector2(0, rh)]), rg = new THREE.ExtrudeGeometry(sh, { depth: w + 0.4, bevelEnabled: false }); rg.translate(0, 0, -(w + 0.4) / 2); rg.rotateY(Math.PI / 2);
      const uv = rg.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 2, uv.getY(k) / 2); kRoof.geo(rg, b.roof, b.x, h, b.z, 0, ry);
      if (w > 14) { const [cx, cz] = L(b, w * 0.3, -d * 0.15); kPlain.box(0.9, 1.6, 0.9, 0x7a4a3a, cx, h + 2.6, cz, ry); } } // a chimney
    else if (b.type === 'flat') { kF.geo(metricBox(THREE, w, h, d, 7.2, 5.8), b.wall, b.x, 0, b.z, 0, ry); kPlain.box(w + 0.3, 0.5, d + 0.3, 0x6a6a68, b.x, h + 0.25, b.z, ry);
      const [sx, sz] = L(b, w * 0.3, 0); kPlain.box(3, 2.6, 3, 0xb8b4ac, sx, h + 1.3, sz, ry); } // the lift house on the roof
    else if (b.type === 'kantoor') { kO.geo(metricBox(THREE, w, h, d, 7.2, 14.8), b.wall, b.x, 0, b.z, 0, ry); kPlain.box(w + 0.4, 0.6, d + 0.4, 0x8a9098, b.x, h + 0.3, b.z, ry); kPlain.box(w * 0.6, 3, d * 0.6, 0x8a8e94, b.x, h + 1.5, b.z, ry);
      const [ex, ez] = L(b, 0, d / 2 + 1.5); kPlain.box(Math.min(8, w * 0.5), 0.4, 3, 0x5a5e64, ex, 3.6, ez, ry); } // the entrance canopy
    else { kHal.geo(metricBox(THREE, w, h, d, 4, 0), b.wall, b.x, 0, b.z, 0, ry); kPlain.box(w + 0.3, 0.5, d + 0.3, 0x7a7e84, b.x, h + 0.25, b.z, ry); // a hall: cladding with a window strip, the roof edge
      const nd = Math.max(1, Math.floor(w / 14)); for (let k = 0; k < nd; k++) { const [dx, dz] = L(b, -w / 2 + (k + 0.5) * w / nd, d / 2 + 0.06); kPlain.box(4.2, 4.6, 0.12, k % 2 ? 0x3a4a5a : 0x5a626a, dx, 2.3, dz, ry); } } // loading doors
    if (b.sign != null) { const top = b.type === 'kantoor' ? h + 3 : h + 0.4, sw = Math.min(w * 0.85, b.type === 'kantoor' ? 16 : 13), sh = sw / 2, [x, z] = L(b, 0, d / 2 - 1.2);
      kPlain.box(sw + 0.3, sh + 1.2, 0.35, 0x2a2e34, x, top + sh / 2 + 0.45, z, ry); // the frame, down to the roof
      const [fx, fz] = L(b, 0, d / 2 - 1.2 + 0.19); q.setFromAxisAngle(up, ry); m4.compose(new THREE.Vector3(fx, top + sh / 2 + 0.9, fz), q, one); signs.push(adPlane(THREE, A, b.sign, sw, sh, m4)); }
  }
  const out = [], mats = [[kH, { map: huisTex(THREE) }], [kF, { map: flatTex(THREE) }], [kO, { map: kantoorTex(THREE), emissive: 0x0a1018 }], [kHal, { map: halTex(THREE) }], [kRoof, { map: pannenTex(THREE) }], [kPlain, {}]];
  for (const [k, o] of mats) { const m = k.build(lam({ vertexColors: true, ...o })); if (m) { m.castShadow = !IS_PHONE; m.receiveShadow = true; out.push(m); } } // (a phone skips their shadow pass: 2,600 buildings)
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
// one texture for every tree: bark on the left quarter, leaves over the rest, light enough to take the vertex shading and tint
function treeTex(THREE) { return canvasTex(THREE, 'tree', 256, 128, (g, W, H) => { const r = rndOf(113);
  g.fillStyle = '#efe6da'; g.fillRect(0, 0, 64, H); for (let k = 0; k < 40; k++) { g.fillStyle = r() < 0.5 ? 'rgba(80,60,40,.35)' : 'rgba(255,250,240,.3)'; g.fillRect(r() * 64, r() * H, 1 + r() * 3, 10 + r() * 40); }
  g.fillStyle = '#fbfff4'; g.fillRect(64, 0, W - 64, H);
  for (let k = 0; k < 900; k++) { const x = 64 + r() * (W - 64), y = r() * H, s = 2 + r() * 4, v = r(); g.fillStyle = v < 0.35 ? 'rgba(70,100,40,.26)' : v < 0.7 ? 'rgba(170,200,120,.3)' : 'rgba(255,255,230,.5)'; g.beginPath(); g.ellipse(x, y, s, s * 0.6, r() * 3, 0, 7); g.fill(); }
}); }
// a crown that is not a ball: every vertex pushed in or out by a smooth hash of where it is (the seam's twins move together)
function crown(THREE, r, ws, hs, seed, sx = 1, sy = 1, sz = 1) {
  const g = new THREE.SphereGeometry(r, ws, hs), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = 1 + 0.16 * Math.sin(x * 2.3 + seed) * Math.cos(z * 2.1 - seed) + 0.1 * Math.sin(y * 3.1 + seed * 2);
    p.setXYZ(i, x * n * sx, y * n * sy, z * n * sz); uv.setX(i, 0.25 + uv.getX(i) * 0.75); }
  g.computeVertexNormals(); g.userData.canopy = true; return g;
}
function trunk(THREE, rt, rb, h, seg) { const g = new THREE.CylinderGeometry(rt, rb, h, seg), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.25); return g; }
// trees: [{ x, z, k, kind: 0 round | 1 populier | 2 wilg | 3 a far-off group of crowns, ry, tint }]
export function buildTrees(THREE, kit, list) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, map: treeTex(THREE) }), protos = [];
  { const K = kit(); K.geo(trunk(THREE, 0.18, 0.26, 3, 6), 0x7a6450, 0, 1.5, 0); K.geo(crown(THREE, 2.4, 7, 5, 1), 0x74a04a, 0, 5, 0); K.geo(crown(THREE, 1.5, 5, 4, 2), 0x80aa54, 1.2, 6.1, 0.6); K.geo(crown(THREE, 1.3, 5, 4, 3), 0x6c9848, -1.1, 5.6, -0.7); protos.push(K.build(mat)); }
  { const K = kit(); K.geo(trunk(THREE, 0.12, 0.2, 4, 5), 0x7a6a54, 0, 2, 0); K.geo(crown(THREE, 1.5, 6, 7, 4, 1, 3.6, 1), 0x6a9446, 0, 8.6, 0); protos.push(K.build(mat)); } // populier: tall and slim
  { const K = kit(); K.geo(trunk(THREE, 0.3, 0.42, 2.2, 6), 0x6a5a4a, 0, 1.1, 0); K.geo(crown(THREE, 2.6, 8, 5, 5, 1.35, 0.75, 1.35), 0x8aa468, 0, 3.6, 0); K.geo(crown(THREE, 1.6, 6, 4, 6, 1.2, 0.6, 1.2), 0x9ab478, 0.6, 2.4, 1.2); protos.push(K.build(mat)); } // wilg: low, wide and silvery, hanging lower on one side
  { const K = kit(); K.geo(crown(THREE, 4.5, 5, 3, 7), 0x5a8238, 0, 6, 0); K.geo(crown(THREE, 3.6, 5, 3, 8), 0x4e7834, 5, 5, 2); K.geo(crown(THREE, 3.8, 5, 3, 9), 0x648c40, -3, 5.2, 4); K.geo(trunk(THREE, 0.3, 0.4, 3, 4), 0x6a5a4a, 0, 1.5, 2); protos.push(K.build(mat)); } // a group seen from far
  const out = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  for (let kind = 0; kind < 4; kind++) { const L = list.filter((t) => t.kind === kind); if (!L.length) continue; const p = protos[kind], im = new THREE.InstancedMesh(p.geometry, p.material, L.length);
    L.forEach((t, i) => { q.setFromAxisAngle(up, t.ry); m4.compose(new THREE.Vector3(t.x, 0, t.z), q, new THREE.Vector3(t.k, t.k * (0.9 + (t.tint % 3) * 0.08), t.k)); im.setMatrixAt(i, m4); im.setColorAt(i, col.setHex(TINTS[t.tint % TINTS.length])); });
    im.frustumCulled = false; out.push(im); } // (no shadows: 900 trees, as before)
  return out;
}
function mergeGeos(THREE, geos) { let nv = 0, ni = 0; for (const g of geos) { nv += g.attributes.position.count; ni += g.index.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), I = new Uint32Array(ni); let ov = 0, oi = 0;
  for (const g of geos) { P.set(g.attributes.position.array, ov * 3); N.set(g.attributes.normal.array, ov * 3); U.set(g.attributes.uv.array, ov * 2); const ix = g.index.array; for (let k = 0; k < ix.length; k++) I[oi + k] = ix[k] + ov; ov += g.attributes.position.count; oi += ix.length; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U, 2)); out.setIndex(new THREE.BufferAttribute(I, 1)); return out; }
// bedrijventerreinen (2026-12-09): a block of halls behind the berm with its own streets, parking, fences, a chimney, silos and
// tanks, readable from the A10 and from afar. zones: [{ ox, oz, tx, tz, nx, nz, L, D }] a frame (o the near middle, t along the
// snelweg, n away from it, L long and D deep). Returns the halls (for buildBuildings, facing the snelweg) and the yard meshes.
export function buildIndustry(THREE, kit, lam, zones, clear, rnd) {
  const K = kit(), halls = [], trees = [], CARS = [0xe8e8e6, 0x1a1c20, 0x8a9098, 0x2a3a5a, 0xb8bcc2, 0x9a2a22, 0x3a4a3a];
  for (const Z of zones) {
    const P = (a, l) => [Z.ox + Z.tx * a + Z.nx * l, Z.oz + Z.tz * a + Z.nz * l], ry = Math.atan2(-Z.nx, -Z.nz), ra = Math.atan2(Z.tx, Z.tz); // ry: facing the snelweg; ra: along it
    const slab = (a, l, la, ll, y, col) => { const [x, z] = P(a, l); if (!clear(x, z, Math.hypot(la, ll) / 2)) return false; K.box(ll, 0.04, la, col, x, y, z, ra); return true; }; // la along, ll across
    slab(0, Z.D / 2, Z.L, Z.D, 0.02, 0xb8b6b0); // the paved yard
    const spine = Z.D * 0.5; slab(0, spine, Z.L, 9, 0.05, 0x4a4c50); // the main street along, dashed down the middle
    for (let a = -Z.L / 2 + 4; a < Z.L / 2 - 4; a += 9) slab(a, spine, 3, 0.15, 0.08, 0xf2f2ee);
    for (const a of [-Z.L / 2 + 6, Z.L / 2 - 6]) slab(a, Z.D / 2, 9, Z.D, 0.055, 0x4a4c50); // and a street down each end, out to the snelweg side
    for (const [lo, hi] of [[10, spine - 6], [spine + 6, Z.D - 6]]) { // two rows of halls, each with its yard and a car park in front
      let a = -Z.L / 2 + 14; while (a < Z.L / 2 - 20) { const w = 34 + rnd() * 26, d = Math.min(hi - lo - 14, 30 + rnd() * 14), h = 8 + rnd() * 7, ac = a + w / 2; if (ac + w / 2 > Z.L / 2 - 12) break;
        const lc = hi - d / 2 - 1, [x, z] = P(ac, lc); if (clear(x, z, Math.hypot(w, d) / 2 + 2)) {
          halls.push({ x, z, ry, type: 'hal', w, d, h, wall: [0xd8dce0, 0x8a9aa8, 0x3a6a9a, 0xe8e4da, 0x6a7a6a, 0xa84a32, 0xc8c8c0, 0x2a4a3a][Math.floor(rnd() * 8)], sign: rnd() < 0.8 ? Math.floor(rnd() * ADS.length) : null });
          const pl = lc - d / 2 - 6; if (slab(ac, pl, w - 4, 10, 0.06, 0x5a5c60)) for (let k = -w / 2 + 4; k < w / 2 - 4; k += 2.6) { slab(ac + k, pl, 0.12, 9, 0.09, 0xf2f2ee); // parking bays
            if (rnd() < 0.55) { const [cx, cz] = P(ac + k + 1.3, pl + (rnd() < 0.5 ? -2.2 : 2.2)), c = CARS[Math.floor(rnd() * CARS.length)]; K.box(1.8, 0.8, 4.2, c, cx, 0.55, cz, ra + Math.PI / 2); K.box(1.6, 0.6, 2.2, 0x2a3038, cx, 1.2, cz, ra + Math.PI / 2); } }
          if (rnd() < 0.5) { const [tx2, tz2] = P(ac + w / 2 - 8, lc + d / 2 + 6); if (clear(tx2, tz2, 8)) { K.box(2.5, 3.6, 12, [0xe8e8e6, 0x2a5a9a, 0xc84a2a][Math.floor(rnd() * 3)], tx2, 2.3, tz2, ra + Math.PI / 2); K.box(2.5, 2.8, 2.6, 0xd8d8d6, ...P(ac + w / 2 - 15.5, lc + d / 2 + 6).flatMap((v, i) => (i ? [1.9, v] : [v])), ra + Math.PI / 2); } } } // a trailer at the back dock
        a += w + 8 + rnd() * 6; } }
    const fence = (a0, l0, a1, l1) => { const n = Math.ceil(Math.hypot(a1 - a0, l1 - l0) / 12); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, a = a0 + (a1 - a0) * f, l = l0 + (l1 - l0) * f, [x, z] = P(a, l); if (clear(x, z, 1)) { K.box(0.06, 1.8, 12, 0x3e5a44, x, 0.9, z, Math.atan2(Z.tx * (a1 - a0) + Z.nx * (l1 - l0), Z.tz * (a1 - a0) + Z.nz * (l1 - l0))); K.cyl(0.05, 0.05, 1.9, 0x2e4434, x, 0.95, z, 4); } } };
    fence(-Z.L / 2 + 12, 2, Z.L / 2 - 12, 2); fence(-Z.L / 2 + 12, Z.D, Z.L / 2 - 12, Z.D); // along the snelweg side and the back
    const pick = rnd(); // one landmark per terrein, seen from far off
    { const [x, z] = P(Z.L / 2 - 20, Z.D - 14); if (pick < 0.4 && clear(x, z, 6)) { const H = 38 + rnd() * 20; for (let k = 0; k < 6; k++) K.cyl(1.5 - k * 0.12, 1.6 - k * 0.12, H / 6, k % 2 ? 0xc83a2a : 0xf2f0ec, x, H / 12 + k * H / 6, z, 10); } // a red and white chimney
      else if (pick < 0.75) { for (let k = 0; k < 4; k++) { const [sx, sz] = P(Z.L / 2 - 30 + k * 7, Z.D - 12); if (!clear(sx, sz, 4)) continue; K.cyl(3.2, 3.2, 20, 0xd8dade, sx, 10, sz, 12); K.cyl(0.2, 3.2, 2.5, 0xb8bcc2, sx, 21.25, sz, 12); } const [bx, bz] = P(Z.L / 2 - 19.5, Z.D - 12); K.box(1.2, 1.2, 28, 0x8a8e94, bx, 22, bz, ra); } // silos with a conveyor along the tops
      else for (let k = 0; k < 3; k++) { const [sx, sz] = P(Z.L / 2 - 26 + k * 15, Z.D - 14); if (clear(sx, sz, 7)) { K.cyl(6.5, 6.5, 9, 0xeef0f2, sx, 4.5, sz, 16); K.cyl(6.6, 6.6, 0.6, 0x9aa0a6, sx, 9.1, sz, 16); } } } // tanks
    for (let a = -Z.L / 2 + 12; a < Z.L / 2 - 10; a += 15) for (const e of [-1, 1]) { const [x, z] = P(a + (e > 0 ? 7 : 0), spine + e * 6.5); if (rnd() < 0.8 && clear(x, z, 2)) trees.push({ x, z, k: 0.7 + rnd() * 0.25, kind: 0, ry: rnd() * 6.28, tint: Math.floor(rnd() * 6) }); } // a row of street trees each side
    for (let a = -Z.L / 2 + 20; a < Z.L / 2 - 10; a += 30) { const [x, z] = P(a, spine + 4.8); if (clear(x, z, 1)) { K.cyl(0.1, 0.14, 9, 0x8a8e94, x, 4.5, z, 5); K.box(0.4, 0.15, 1.6, 0xf4f0d8, x, 9, z, ra + Math.PI / 2); } } // street lamps
  }
  const m = K.build(lam({ vertexColors: true })); if (m) { m.receiveShadow = true; m.castShadow = !IS_PHONE; }
  return { halls, trees, meshes: m ? [m] : [] };
}
// far-off blocks: a grid of windows over a whole (unit) box face, read from a distance only
export function farTex(THREE) { return canvasTex(THREE, 'far', 64, 64, (g, W, H) => { const r = rndOf(91); g.fillStyle = '#f0ece6'; g.fillRect(0, 0, W, H);
  for (let y = 4; y < H - 4; y += 8) for (let x = 3; x < W - 3; x += 8) { g.fillStyle = r() < 0.12 ? '#e8c878' : r() < 0.5 ? '#4a5866' : '#5e6c7a'; g.fillRect(x, y, 5, 5); } }); }
// (2026-12-09, Tristan: "everything you can see from driving should be filled, distant buildings as a background") the skyline
// all round the horizon: a ring of city silhouettes just inside the camera's far plane, out of the fog's reach but tinted with
// the fog's colour every frame (follow()), so past the last real building the town carries on in the haze instead of ending
// in a pink void. Two layers in one texture: a pale far one (towers, cranes, a spire, chimneys) and a darker nearer roofline.
export function makeBackdrop(THREE, R = 272, H = 72) {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 256; const g = cv.getContext('2d'), r = rndOf(131), W = cv.width, BOT = 256;
  const block = (x, w, h, c) => { g.fillStyle = c; g.fillRect(x, BOT - h, w, h); };
  for (let x = 0; x < W;) { const w = 10 + r() * 34, h = 40 + r() * 70 + (r() < 0.12 ? 60 + r() * 50 : 0); block(x, w, h, '#d4d4d4'); x += w + (r() < 0.2 ? r() * 12 : 0); } // the far layer
  for (let k = 0; k < 7; k++) { const x = r() * W; g.fillStyle = '#c8c8c8'; if (k % 3 === 0) { g.fillRect(x, BOT - 210, 3, 210); g.fillRect(x - 40, BOT - 210, 90, 3); g.fillRect(x + 45, BOT - 210, 2, 40); } // a crane
    else if (k % 3 === 1) { g.beginPath(); g.moveTo(x, BOT - 200); g.lineTo(x + 8, BOT - 120); g.lineTo(x - 8, BOT - 120); g.fill(); g.fillRect(x - 10, BOT - 120, 20, 120); } // a spire
    else { g.fillRect(x, BOT - 190, 7, 190); } } // a chimney
  for (let x = 0; x < W;) { const w = 14 + r() * 40, h = 18 + r() * 42, c = r() < 0.5 ? '#b4b4b4' : '#a8a8a8'; block(x, w, h, c);
    if (r() < 0.55) { g.beginPath(); g.moveTo(x, BOT - h); g.lineTo(x + w / 2, BOT - h - w * 0.45); g.lineTo(x + w, BOT - h); g.fill(); } // gables
    g.fillStyle = 'rgba(255,240,200,.35)'; for (let y = BOT - h + 6; y < BOT - 6; y += 8) for (let wx = x + 3; wx < x + w - 4; wx += 6) if (r() < 0.18) g.fillRect(wx, y, 2, 3);
    x += w; }
  for (let x = 0; x < W; x += 6) { const h = 6 + r() * 10; g.fillStyle = '#9a9a9a'; g.beginPath(); g.arc(x, BOT - h * 0.4, h, Math.PI, 0); g.fill(); } // the tree line in front
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(3, 1); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  // (2026-12-31) Den Kaas has a skyline of its own: the ministries, a cluster of towers over a low town, dunes and sea to the south and the west.
  // Same mesh, another picture (skin): drawn once, the first time he sees it
  let haag = null; const haagTex = () => { if (haag) return haag; const c2 = document.createElement('canvas'), N = c2.width = 4096; c2.height = 256; const q = c2.getContext('2d'), r2 = rndOf(77), U = (u) => u * N, bar = (x, w, h, c) => { q.fillStyle = c; q.fillRect(x, BOT - h, w, h); };
    for (let x = 0; x < N;) { const w = 14 + r2() * 30, h = 16 + r2() * 16; if (x / N > 0.02 && x / N < 0.60) { bar(x, w, h, r2() < 0.5 ? '#c4c4c4' : '#bababa'); if (r2() < 0.7) { q.beginPath(); q.moveTo(x, BOT - h); q.lineTo(x + 5, BOT - h - 9); q.lineTo(x + w - 5, BOT - h - 9); q.lineTo(x + w, BOT - h); q.fill(); } } x += w; }
    const lit = (x, w, h, st = 9) => { q.fillStyle = 'rgba(255,240,200,.4)'; for (let y = BOT - h + 8; y < BOT - 30; y += st) for (let k = x + 4; k < x + w - 4; k += 6) if (r2() < 0.3) q.fillRect(k, y, 3, 4); }, slab = (x, w, h, c) => { bar(x, w, h, c); lit(x, w, h); };
    const A = '#aeaeb0', B2 = '#c2c2c4', C = '#9c9ca0', D = '#d2d2d2';
    const cluster = (u, s) => { const X = U(u); for (const [dx, w, h] of [[-190, 40, 88], [-120, 30, 110], [250, 46, 96], [330, 34, 78], [170, 30, 120]]) slab(X + dx * s, w * s, h * s, D);
      for (const dx of [-70, -22]) { slab(X + dx * s, 40 * s, 150 * s, A); q.fillStyle = A; q.beginPath(); q.moveTo(X + (dx - 2) * s, BOT - 150 * s); q.lineTo(X + (dx + 20) * s, BOT - 192 * s); q.lineTo(X + (dx + 42) * s, BOT - 150 * s); q.fill(); } // Castalia: two brick towers with high pointed roofs
      slab(X + 38 * s, 50 * s, 138 * s, B2); q.fillStyle = B2; q.beginPath(); q.moveTo(X + 38 * s, BOT - 138 * s); q.quadraticCurveTo(X + 63 * s, BOT - 178 * s, X + 88 * s, BOT - 138 * s); q.fill(); q.fillRect(X + 61 * s, BOT - 196 * s, 4 * s, 60 * s); // de citruspers
      slab(X + 104 * s, 34 * s, 176 * s, C); q.fillStyle = C; q.beginPath(); q.moveTo(X + 104 * s, BOT - 176 * s); q.lineTo(X + 138 * s, BOT - 212 * s); q.lineTo(X + 138 * s, BOT - 176 * s); q.fill(); // the tower like a fountain pen
      for (const dx of [204, 236]) slab(X + dx * s, 26 * s, 182 * s, dx < 220 ? A : B2); }; // the twins of Justitie
    cluster(0.29, 0.95); cluster(0.47, 1.05); for (const u of [0.12, 0.38, 0.55]) { const x = U(u); q.fillStyle = '#c0c0c0'; q.fillRect(x - 9, BOT - 74, 18, 74); q.beginPath(); q.moveTo(x - 11, BOT - 74); q.lineTo(x, BOT - 128); q.lineTo(x + 11, BOT - 74); q.fill(); } // church towers
    for (let x = 0; x < N; x += 7) { const u = x / N, dune = u < 0.02 || u > 0.60, h = dune ? 10 + 7 * Math.sin(u * 160) + r2() * 3 : 8 + r2() * 9; q.fillStyle = dune ? '#d8d4c8' : '#9a9a9a'; q.beginPath(); q.arc(x, BOT - h * 0.4, h, Math.PI, 0); q.fill(); }
    haag = new THREE.CanvasTexture(c2); haag.wrapS = THREE.RepeatWrapping; haag.colorSpace = THREE.SRGBColorSpace; haag.anisotropy = 4; return haag; };
  const geo = new THREE.CylinderGeometry(R, R, H, 72, 1, true); geo.translate(0, H / 2 - 3, 0);
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: THREE.BackSide, fog: false, depthWrite: true });
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.renderOrder = -1; m.castShadow = false; m.receiveShadow = false;
  const c = new THREE.Color(); m.userData.skin = (key) => { const t = key === 'haag' ? haagTex() : tex; if (mat.map !== t) mat.map = t; };
  m.userData.follow = (x, y, z, scene) => { m.position.set(x, y, z); const f = scene && scene.fog; if (f) { m.scale.setScalar(Math.max(40, Math.min(R, f.far + 10)) / R); // just past the fog's end: whatever is nearer is still (faintly) seen, whatever is further is behind it
      c.copy(f.color).lerp(scene.background && scene.background.isColor ? scene.background : f.color, 0.25); mat.color.copy(c); } };
  return m;
}
// geluidsschermen (2026-12-09, Tristan: "sound walls next to the highway like around the ring roads, inspired by real life").
// The A10 kinds: houtvezelbeton panels with a metre of glass on top and klimop up the lower part (the new A10 Noord screens),
// all-glass screens on a concrete plinth (where the ring crosses water or a road), the older aluminium cassette screens with
// coloured posts, and earth walls with grass. runs: [{ pts: [[x, z, nx, nz]...] (n towards the road), type: 'beton' | 'glas' |
// 'cassette' | 'wal', h, col, ivy }]. A post every 5 m; everything merged per material (six meshes for the whole ring).
function wallTex(THREE, kind) { return canvasTex(THREE, 'wall' + kind, 128, 128, (g, W, H) => { const r = rndOf(kind === 'beton' ? 201 : kind === 'cassette' ? 203 : 205);
  if (kind === 'beton') { g.fillStyle = '#e4ddd2'; g.fillRect(0, 0, W, H); for (let x = 0; x < W; x += 6) { const v = 200 + Math.floor(r() * 40); g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x, 0, 4, H); } // the wood-fibre relief, in vertical ribs
    for (let k = 0; k < 300; k++) { g.fillStyle = r() < 0.5 ? 'rgba(90,80,60,.18)' : 'rgba(255,250,240,.2)'; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); } g.fillStyle = '#7a7268'; g.fillRect(0, 0, 2, H); g.fillRect(0, 0, W, 2); } // a seam at each panel
  else if (kind === 'cassette') { g.fillStyle = '#eef0f2'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 32) { g.fillStyle = '#c4c8cc'; g.fillRect(0, y, W, 3); g.fillStyle = '#fafbfc'; g.fillRect(0, y + 3, W, 2); g.fillStyle = 'rgba(80,90,100,.25)'; for (let x = 4; x < W; x += 6) for (let yy = y + 9; yy < y + 28; yy += 6) g.fillRect(x, yy, 2, 2); } } // horizontal cassettes, perforated
  else { g.clearRect(0, 0, W, H); for (let k = 0; k < 520; k++) { const x = r() * W, y = H * Math.pow(r(), 0.7), s = 3 + r() * 6, v = r(); g.fillStyle = v < 0.4 ? '#2e5a26' : v < 0.8 ? '#4a7a34' : '#6a9a44'; g.beginPath(); g.ellipse(x, H - y, s, s * 0.7, r() * 3, 0, 7); g.fill(); } } // klimop: thick at the foot, thinning upwards
}); }
// a vertical ribbon along pts from y0 to y1 (lifted by off towards the road), u in metres / uPer, v 0..1
function ribbon(THREE, pts, y0, y1, uPer, off = 0, lean = 0) { const P = [], U = [], I = []; let acc = 0;
  pts.forEach((p, k) => { if (k) acc += Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]); const ox = p[2] * off, oz = p[3] * off, lx = p[2] * lean, lz = p[3] * lean; P.push(p[0] + ox, y0, p[1] + oz, p[0] + ox + lx, y1, p[1] + oz + lz); U.push(acc / uPer, 0, acc / uPer, 1);
    if (k) { const a = (k - 1) * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
export function buildSoundWalls(THREE, kit, lam, runs) {
  const kB = kit(), kC = kit(), kI = kit(), kP = kit(), kW = kit(), glass = [];
  for (const R of runs) { const { pts, h } = R; if (pts.length < 2) continue;
    if (R.type === 'wal') { const w = h * 1.5; kW.geo(ribbonSlope(THREE, pts, h, w), R.col || 0x6f8f52, 0, 0, 0); if (R.top) { kB.geo(ribbon(THREE, pts, h - 0.2, h + 2, 5, -w), 0xd8d0c4, 0, 0, 0); } continue; } // an earth wall, sometimes with a low screen on its crown
    const lean = R.type === 'cassette' ? 0.5 : 0; // the old screens bend over the road at the top
    if (R.type === 'beton') { kB.geo(ribbon(THREE, pts, 0, h - 1, 5), R.col || 0xe8e0d4, 0, 0, 0); glass.push(ribbon(THREE, pts, h - 1, h, 5)); kP.geo(ribbon(THREE, pts, h - 1.08, h - 0.95, 5, 0.06), 0x6a6e74, 0, 0, 0); }
    else if (R.type === 'glas') { kB.geo(ribbon(THREE, pts, 0, 0.7, 5), 0xc8c4bc, 0, 0, 0); glass.push(ribbon(THREE, pts, 0.7, h, 5)); }
    else { kC.geo(ribbon(THREE, pts, 0, h, 5, 0, lean), R.col || 0xd8dce0, 0, 0, 0); }
    if (R.type !== 'cassette') kP.geo(ribbon(THREE, pts, h - 0.02, h + 0.1, 5, 0.04), 0x6a6e74, 0, 0, 0); // the aluminium cap along the top
    if (R.ivy) kI.geo(ribbon(THREE, pts, 0, Math.min(3, h - 1), 2.5, 0.07), 0xffffff, 0, 0, 0);
    let acc = 0, next = 0; for (let k = 0; k < pts.length; k++) { if (k) acc += Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]); if (acc < next) continue; next = acc + 5; const p = pts[k], ry = Math.atan2(p[2], p[3]);
      kP.box(0.22, h + 0.15, 0.3, R.type === 'cassette' ? R.post || 0x3a7a5a : 0x5a5e64, p[0] + p[2] * 0.12 + p[2] * lean * 0.5, (h + 0.15) / 2, p[1] + p[3] * 0.12 + p[3] * lean * 0.5, ry, R.type === 'cassette' ? -Math.atan2(lean, h) : 0); } } // the steel H-posts on the road side
  const out = [], add = (k, o) => { const m = k.build(lam({ vertexColors: true, side: THREE.DoubleSide, ...o })); if (m) { m.receiveShadow = true; m.castShadow = !IS_PHONE; out.push(m); } return m; };
  add(kB, { map: wallTex(THREE, 'beton') }); add(kC, { map: wallTex(THREE, 'cassette') }); add(kP, {}); add(kW, {});
  const iv = add(kI, { map: wallTex(THREE, 'ivy'), alphaTest: 0.5 }); if (iv) iv.castShadow = false;
  if (glass.length) { const gm = new THREE.Mesh(mergeGeos(THREE, glass.map((g) => { g.setAttribute('normal', g.getAttribute('normal')); return g; })), new THREE.MeshLambertMaterial({ color: 0x8ab8b4, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })); gm.renderOrder = 2; out.push(gm); }
  return out;
}
// an earth wall's cross-section swept along pts: up from the road side, a flat crown, down the far side (w the base half-width)
function ribbonSlope(THREE, pts, h, w) { const P = [], I = [], prof = [[0, 0], [w * 0.8, h], [w * 1.2, h], [w * 2, 0]];
  pts.forEach((p, k) => { for (const [d, y] of prof) P.push(p[0] - p[2] * d, y, p[1] - p[3] * d); if (k) { const a = (k - 1) * 4, b = k * 4; for (let j = 0; j < 3; j++) I.push(a + j, b + j, a + j + 1, a + j + 1, b + j, b + j + 1); } });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
