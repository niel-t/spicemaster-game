// Shared vehicle models: the Oofmobiel and the street cars, used by the hub (main.js), the missions (through main.js'
// car() and the van clone) and the drive (js/rit.js). Physically based paint, glass, rubber and chrome, so
// they pick up the scene's environment map.
//
//   makeOofmobiel(THREE, canvasTex)          → Group, nose towards local +z, wheels on y = 0
//   makeKangoo(THREE, canvasTex, opts)       → Group, nose towards local +x (like the street cars); opts { paint, plate, livery }
//   makeCar(THREE, canvasTex, opts)          → Group, nose towards local +x (main.js convention), wheels on y = 0
//     opts: { model: index or -1, paint: 0xrrggbb, rand: () => 0..1, lampas: bool }
//     userData: { half (half length), width, model (name), paint (the paint material) }

// ---------------------------------------------------------------- shared helpers and materials (built once per THREE)
import { liveryTex, cargoTex, BIZ } from './livery.js';
import { trackEngine, engineFor } from './enginesound.js'; // engine noise for every car that drives (2026-12-07)
import { IS_PHONE } from './mobile.js'; // (2026-11-30) phones get coarser van bodies: the Oofmobiel was ~85k triangles on its own
import { mergeStatic } from './richtex.js'; // street cars collapse to one mesh per material (phones drew ~75 meshes per car) // printed van liveries (Eddy & Zn, Eddy's, Shooki Koerier, street businesses)
let K = null;
function kit(THREE, canvasTex) {
  if (K) return K;
  const std = (o) => new THREE.MeshStandardMaterial(o), phys = (o) => new THREE.MeshPhysicalMaterial(o);
  K = {
    grey: std({ color: 0x55595d, roughness: 0.85 }),        // unpainted textured plastic
    black: std({ color: 0x141516, roughness: 0.7 }),
    rubber: std({ color: 0x1b1b1c, roughness: 0.95 }),
    glass: phys({ color: 0x0c1218, metalness: 0.2, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.6 }),
    steel: std({ color: 0xa7abb0, metalness: 0.75, roughness: 0.38 }),
    chrome: std({ color: 0xe8e8f0, metalness: 0.95, roughness: 0.12 }),
    cream: std({ color: 0xf2e8c8, roughness: 0.4 }),
    lens: phys({ color: 0xe8eef4, metalness: 0.1, roughness: 0.05, emissive: 0xfff4d8, emissiveIntensity: 0.35, clearcoat: 1 }),
    tail: phys({ color: 0xb01010, roughness: 0.15, emissive: 0x500000, clearcoat: 1 }),
    amber: phys({ color: 0xff8a10, roughness: 0.15, emissive: 0x552200, clearcoat: 1 }),
    paints: {},
    plates: [],
    tyre: {}, rim: {}, disc: {},
  };
  const blobT = canvasTex(64, 128, (c) => { const gr = c.createRadialGradient(32, 64, 4, 32, 64, 60); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 128); });
  K.blob = new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false });
  K.plate = (text) => { // Kaasland plates: yellow, a blue KL strip; a few cached texts
    let p = K.plates.find((q) => q.text === text);
    if (!p) {
      const t = canvasTex(256, 56, (c) => { c.fillStyle = '#f4c81c'; c.fillRect(0, 0, 256, 56); c.fillStyle = '#1a3a9a'; c.fillRect(0, 0, 26, 56); c.fillStyle = '#ffd84a'; c.font = '700 13px Arial'; c.textAlign = 'center'; c.fillText('KL', 13, 46); c.strokeStyle = '#111'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, 253, 53); c.fillStyle = '#111'; c.font = '900 40px "Arial Black", Arial'; c.fillText(text, 141, 44, 220); });
      p = { text, m: std({ map: t, roughness: 0.4 }) }; K.plates.push(p);
    }
    return p.m;
  };
  return K;
}
const paintM = (THREE, c) => K.paints[c] || (K.paints[c] = new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.4, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08 }));
function boxIn(THREE, g, w, h, d, m, x, y, z, shadow = false) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = shadow; g.add(b); return b; }
function cylIn(THREE, rt, rb, h, m, seg) { return new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); }
function roundShape(THREE, pts, r) {
  const sh = new THREE.Shape(), n = pts.length, P = (i) => pts[(i + n) % n];
  for (let i = 0; i < n; i++) {
    const [px, py] = P(i - 1), [cx, cy] = P(i), [nx, ny] = P(i + 1);
    const d1 = Math.hypot(cx - px, cy - py), d2 = Math.hypot(nx - cx, ny - cy), rr = Math.min(r, d1 / 2, d2 / 2);
    const ax = cx + (px - cx) / d1 * rr, ay = cy + (py - cy) / d1 * rr, bx = cx + (nx - cx) / d2 * rr, by = cy + (ny - cy) / d2 * rr;
    if (i === 0) sh.moveTo(ax, ay); else sh.lineTo(ax, ay);
    sh.quadraticCurveTo(cx, cy, bx, by);
  }
  sh.closePath(); return sh;
}
// a wheel facing ±z (side = +1 or -1): rounded tyre, rim (steel, chrome or cream hubcap), six holes or a cap
// (Almere frame pass) the four tyres were 2.2k of a street car's ~5.8k triangles. Each gets a coarse twin (5 x 14 instead of 10 x 28 segments,
// a quarter), hidden: mergeStatic (js/richtex.js) bakes both into the car's trim mesh as two draw ranges, and js/rootcull.js draws the
// coarse one past 30 m (a 0.6 m tyre is ~18 px there). A dent drops the twin (js/dents.js). Unmerged, the twin just stays hidden.
function farTyre(THREE, w, tyre, key, R, t) { const g = K.tyre[key + 'f'] || (K.tyre[key + 'f'] = new THREE.TorusGeometry(R, t, 5, 14)), f = new THREE.Mesh(g, tyre.material); f.scale.copy(tyre.scale); f.castShadow = tyre.castShadow; f.visible = false; f.userData.lodFar = 1; tyre.userData.lodNear = 1; w.add(f); }
function wheel(THREE, r, side, rimM, holes = true) {
  const w = new THREE.Group(), key = r.toFixed(2);
  const tg = K.tyre[key] || (K.tyre[key] = new THREE.TorusGeometry(r * 0.72, r * 0.28, 10, 28));
  const tyre = new THREE.Mesh(tg, K.rubber); tyre.scale.set(1, 1, 1.15); tyre.castShadow = true; w.add(tyre); farTyre(THREE, w, tyre, key, r * 0.72, r * 0.28);
  const rg = K.rim[key] || (K.rim[key] = new THREE.CylinderGeometry(r * 0.56, r * 0.56, r * 0.5, 22));
  const rim = new THREE.Mesh(rg, rimM); rim.rotation.x = Math.PI / 2; w.add(rim);
  const face = side * r * 0.26;
  const cap = cylIn(THREE, r * 0.18, r * 0.18, 0.03, K.black, 12); cap.rotation.x = Math.PI / 2; cap.position.z = face; w.add(cap);
  if (holes) {
    const hg = K.disc[key] || (K.disc[key] = new THREE.CircleGeometry(r * 0.075, 8));
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2, h = new THREE.Mesh(hg, K.black); h.position.set(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, face + side * 0.002); if (side < 0) h.rotation.y = Math.PI; w.add(h); }
  }
  return w;
}

// (2026-12-06) a modern alloy for the fancy cars (M.fancy): a low-profile tyre on a big dark wheel, five twin spokes with a bright
// edge, a polished lip, a red brake caliper behind the spokes
function alloyWheel(THREE, r, side) {
  const w = new THREE.Group(), key = 'a' + r.toFixed(2), M3 = K.alloy || (K.alloy = { dark: new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: 0.5, metalness: 0.3 }), spoke: new THREE.MeshStandardMaterial({ color: 0x9aa2ac, roughness: 0.2, metalness: 0.9 }), red: new THREE.MeshStandardMaterial({ color: 0xd8141c, roughness: 0.5 }) });
  const tg = K.tyre[key] || (K.tyre[key] = new THREE.TorusGeometry(r * 0.82, r * 0.19, 8, 28));
  const tyre = new THREE.Mesh(tg, K.rubber); tyre.scale.set(1, 1, 1.5); tyre.castShadow = true; w.add(tyre); farTyre(THREE, w, tyre, key, r * 0.82, r * 0.19);
  const rg = K.rim[key] || (K.rim[key] = new THREE.CylinderGeometry(r * 0.7, r * 0.7, r * 0.46, 22));
  const rim = new THREE.Mesh(rg, M3.dark); rim.rotation.x = Math.PI / 2; w.add(rim);
  const face = side * r * 0.24;
  const lip = new THREE.Mesh(K.rim[key + 'l'] || (K.rim[key + 'l'] = new THREE.TorusGeometry(r * 0.68, r * 0.03, 5, 24)), K.chrome); lip.position.z = face; w.add(lip);
  const cal = new THREE.Mesh(new THREE.BoxGeometry(r * 0.42, r * 0.2, 0.02), M3.red); cal.position.set(-r * 0.2, r * 0.38, face - side * 0.004); cal.rotation.z = 0.5; w.add(cal);
  for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + 0.3; for (const o of [-0.09, 0.09]) { const sp = new THREE.Mesh(new THREE.BoxGeometry(r * 0.56, r * 0.07, 0.02), M3.spoke); sp.position.set(Math.cos(a + o) * r * 0.38, Math.sin(a + o) * r * 0.38, face + side * 0.004); sp.rotation.z = a + o * 0.4; w.add(sp); } }
  const cap = cylIn(THREE, r * 0.13, r * 0.13, 0.03, K.chrome, 12); cap.rotation.x = Math.PI / 2; cap.position.z = face + side * 0.008; w.add(cap);
  return w;
}

// ---------------------------------------------------------------- panel vans (the Oofmobiel and Shooki's Kangoo)
// Both vans share one recipe: a side profile with real wheel-arch cut-outs, extruded across the width with rounded
// edges, then gently deformed (the glasshouse leans in above the beltline, the nose and tail round off in plan view).
// Glass, panel gaps and vinyl are built flat on the side and pushed through the same deformation, so they sit on the
// skin. Liveries are cut around the rear arch and laid out around it (js/livery.js cargoTex), so no text is ever lost.
function vanKit(THREE) {
  if (K.van) return K.van;
  const std = (o) => new THREE.MeshStandardMaterial(o), phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const V = K.van = {
    trim: std({ color: 0x2a2c2e, roughness: 0.78 }),                    // unpainted textured bumper plastic
    trimDark: std({ color: 0x161718, roughness: 0.82 }),
    gap: std({ color: 0x050506, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4 }),
    seal: std({ color: 0x0c0c0d, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1 }),
    glass: phys({ color: 0x0a1016, metalness: 0.1, roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, polygonOffset: true, polygonOffsetFactor: -2 }),
    lensClear: phys({ color: 0xffffff, roughness: 0.02, transparent: true, opacity: 0.28, clearcoat: 1, envMapIntensity: 2.5, depthWrite: false }),
    reflector: std({ color: 0xf4f6fa, metalness: 1, roughness: 0.12 }),
    bulb: std({ color: 0xffffff, emissive: 0xfff2d0, emissiveIntensity: 0.9, roughness: 0.2 }),
    housing: std({ color: 0x101113, roughness: 0.55 }),
    redLens: phys({ color: 0xc8101a, roughness: 0.08, clearcoat: 1, emissive: 0x5a0006, emissiveIntensity: 0.6 }),
    redDeep: phys({ color: 0x7a0610, roughness: 0.1, clearcoat: 1, emissive: 0x2a0003 }),
    amberLens: phys({ color: 0xff9420, roughness: 0.08, clearcoat: 1, emissive: 0x5a2800, emissiveIntensity: 0.5 }),
    whiteLens: phys({ color: 0xe8e8ec, roughness: 0.05, clearcoat: 1 }),
    mirror: std({ color: 0xdfe6ee, metalness: 1, roughness: 0.04 }),
    tyre: std({ color: 0x1c1c1e, roughness: 0.92 }),
    tread: std({ color: 0x141415, roughness: 1 }),
    wheelSteel: std({ color: 0xb4b8bd, metalness: 0.7, roughness: 0.32 }),
    wheelCover: std({ color: 0x8e9398, metalness: 0.35, roughness: 0.4 }),
    disc: std({ color: 0x6c6f73, metalness: 0.8, roughness: 0.5 }),
    under: std({ color: 0x141414, roughness: 1, side: THREE.DoubleSide }),
    mesh: null, badges: {},
  };
  // honeycomb grille mesh
  const mt = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#050505'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#3a3c40'; x.lineWidth = 3; for (let r = 0; r < 9; r++) for (let q = 0; q < 9; q++) { const cx = q * 16 + (r % 2) * 8, cy = r * 14; x.beginPath(); for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; x.lineTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8); } x.closePath(); x.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  V.meshTex = mt;
  V.mesh = (rx, ry) => share(() => { const t = mt.clone(); t.repeat.set(rx, ry); t.needsUpdate = true; return std({ map: t, roughness: 0.7, metalness: 0.2 }); });
  return V;
}
// a chrome script badge on a transparent plane ('Oofmobiel' on the back door)
function badgeM(THREE, canvasTex, text) {
  const V = K.van; if (V.badges[text]) return V.badges[text];
  const t = canvasTex(512, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle';
    let s = 96; c.font = `italic 700 ${s}px "Brush Script MT", "Segoe Script", Georgia, serif`; while (c.measureText(text).width > w - 30 && s > 20) { s -= 4; c.font = `italic 700 ${s}px "Brush Script MT", "Segoe Script", Georgia, serif`; }
    const gr = c.createLinearGradient(0, h * 0.2, 0, h * 0.8); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#9aa2ac'); gr.addColorStop(0.55, '#e8ecf0'); gr.addColorStop(1, '#6a727c');
    c.lineWidth = 6; c.strokeStyle = '#2a2e34'; c.strokeText(text, w / 2, h / 2); c.fillStyle = gr; c.fillText(text, w / 2, h / 2);
  });
  return (V.badges[text] = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.35, metalness: 0.85, roughness: 0.22, polygonOffset: true, polygonOffsetFactor: -3 }));
}
// rounded polygon with a radius per corner ([x, y, r]; r 0 = sharp)
function roundPoly(THREE, pts, defR = 0) {
  const sh = new THREE.Shape(), n = pts.length, P = (i) => pts[(i + n) % n];
  for (let i = 0; i < n; i++) {
    const [px, py] = P(i - 1), [cx, cy, cr] = P(i), [nx, ny] = P(i + 1), r = cr ?? defR;
    const d1 = Math.hypot(cx - px, cy - py) || 1e-6, d2 = Math.hypot(nx - cx, ny - cy) || 1e-6, rr = Math.min(r, d1 / 2, d2 / 2);
    if (rr <= 1e-4) { if (i === 0) sh.moveTo(cx, cy); else sh.lineTo(cx, cy); continue; }
    const ax = cx + (px - cx) / d1 * rr, ay = cy + (py - cy) / d1 * rr, bx = cx + (nx - cx) / d2 * rr, by = cy + (ny - cy) / d2 * rr;
    if (i === 0) sh.moveTo(ax, ay); else sh.lineTo(ax, ay);
    sh.quadraticCurveTo(cx, cy, bx, by);
  }
  sh.closePath(); return sh;
}
// the closed side outline: `upper` runs from the rear-bottom corner over the roof to the front-bottom corner; the bottom
// edge comes back front → rear with an arc over each wheel ({z, y, R}, front first)
function sideOutline(upper, sill, arches) {
  const pts = upper.slice();
  for (const a of arches) {
    const s = Math.max(-0.99, Math.min(0.99, (sill - a.y) / a.R)), a0 = Math.asin(s), N = 18;
    for (let k = 0; k <= N; k++) { const t = a0 + (Math.PI - 2 * a0) * k / N; pts.push([a.z + Math.cos(t) * a.R, a.y + Math.sin(t) * a.R, k === 0 || k === N ? 0.035 : 0]); }
  }
  return pts;
}
// the van's skin deformation: x shrinks above the beltline (tumblehome) and towards the nose and tail (plan rounding)
function vanDeform(S) {
  const f = (y, z) => {
    const t = Math.min(1, Math.max(0, (y - S.belt) / (S.roofY - S.belt)));
    const n = Math.min(1, Math.max(0, (z - (S.zF - S.noseLen)) / S.noseLen)), r = Math.min(1, Math.max(0, ((S.zR + 0.3) - z) / 0.3));
    return (1 - S.kT * t) * (1 - S.kN * n * n) * (1 - 0.025 * r * r);
  };
  const apply = (geo) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * f(p.getY(i), p.getZ(i))); p.needsUpdate = true; geo.computeBoundingSphere(); return geo; };
  return { f, apply, X: (x, y, z) => x * f(y, z) };
}
// split triangles until no edge spans more than L in the side plane (y, z), so the beltline kink of the deformation
// lands on real vertices and decals follow the body exactly
export function tessellate(THREE, geo, L, ax = [1, 2]) { // (2026-11-30) typed arrays and a depth-first split: the same triangles, ~10x faster (a first dent no longer hitches)
  // (2026-12-07, perf audit) no garbage per triangle: vertices live in 21 scratch slots (the source triangle, then three midpoints per
  // depth, reused by the next sibling) and the output grows in typed arrays. Same arithmetic in the same order: bit-identical output.
  const g0 = geo.index ? geo.toNonIndexed() : geo, names = ['position', 'normal', 'uv'].filter((n) => g0.attributes[n]);
  const S = names.map((n) => g0.attributes[n].itemSize), src = names.map((n) => g0.attributes[n].array), NA = names.length, nrm = names.indexOf('normal');
  const L2 = L * L, a0 = ax[0], a1 = ax[1], W = S.map((s) => new Float32Array(21 * s)), P = W[0], s0 = S[0];
  const T = g0.attributes.position.count / 3; let cap = Math.max(48, T * 6), n = 0, out = S.map((s) => new Float32Array(cap * s));
  const e2 = (p, q) => { const dx = P[p * s0 + a0] - P[q * s0 + a0], dy = P[p * s0 + a1] - P[q * s0 + a1]; return dx * dx + dy * dy; };
  const mid = (d, a, b) => { for (let ai = 0; ai < NA; ai++) { const s = S[ai], w = W[ai], o = d * s, x = a * s, y = b * s; for (let c = 0; c < s; c++) w[o + c] = (w[x + c] + w[y + c]) / 2;
    if (ai === nrm) { const l = Math.hypot(w[o], w[o + 1], w[o + 2]) || 1; w[o] /= l; w[o + 1] /= l; w[o + 2] /= l; } } };
  const emit = (a, b, c) => {
    if (n + 3 > cap) { cap *= 2; out = out.map((o, ai) => { const g = new Float32Array(cap * S[ai]); g.set(o); return g; }); }
    for (let ai = 0; ai < NA; ai++) { const s = S[ai], w = W[ai], o = out[ai]; let k = n * s; for (let j = 0; j < s; j++) o[k++] = w[a * s + j]; for (let j = 0; j < s; j++) o[k++] = w[b * s + j]; for (let j = 0; j < s; j++) o[k++] = w[c * s + j]; }
    n += 3;
  };
  // (2026-12-10, playtest F1) longest-edge bisection instead of splitting all three edges: the same rule (no edge over L, every
  // long edge cut at its midpoints, so neighbours still meet), but a long thin triangle (a bevel strip, a shape's fan) is cut along
  // its length only, not into 4^depth slivers across it too. The Oofmobiel drew ~120k triangles (body 61k); now about a quarter.
  function rec(a, b, c, depth) {
    const ab = e2(a, b), bc = e2(b, c), ca = e2(c, a);
    if (depth >= 18 || Math.max(ab, bc, ca) <= L2) { emit(a, b, c); return; }
    const m = 3 + depth;
    if (ab >= bc && ab >= ca) { mid(m, a, b); rec(a, m, c, depth + 1); rec(m, b, c, depth + 1); }
    else if (bc >= ca) { mid(m, b, c); rec(a, b, m, depth + 1); rec(a, m, c, depth + 1); }
    else { mid(m, c, a); rec(a, b, m, depth + 1); rec(m, b, c, depth + 1); }
  }
  for (let t = 0; t < T; t++) { for (let ai = 0; ai < NA; ai++) { const s = S[ai], w = W[ai], f = src[ai], o = t * 3 * s; for (let c = 0; c < 3 * s; c++) w[c] = f[o + c]; } rec(0, 1, 2, 0); }
  const g = new THREE.BufferGeometry();
  names.forEach((nm, ai) => g.setAttribute(nm, new THREE.Float32BufferAttribute(out[ai].subarray(0, n * S[ai]), S[ai])));
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}
// painted lamp interiors for the projected lenses: u runs inboard → outboard, v bottom → top
function lampTex(THREE, canvasTex, kind) {
  const V = K.van, k = 'lt:' + kind; if (V[k]) return V[k];
  const bowl = (c, x, y, r, warm) => {
    let g = c.createRadialGradient(x - r * 0.25, y - r * 0.3, r * 0.05, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, warm ? '#fff6dc' : '#eef3fa'); g.addColorStop(0.55, '#a9b2bd'); g.addColorStop(0.85, '#59616b'); g.addColorStop(1, '#2a2e34');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = r * 0.08; c.beginPath(); c.arc(x, y, r * 0.92, 0, Math.PI * 2); c.stroke();
    g = c.createRadialGradient(x, y, 0, x, y, r * 0.42); g.addColorStop(0, '#ffffff'); g.addColorStop(0.6, '#dfe8f2'); g.addColorStop(1, '#3a4048'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r * 0.42, 0, Math.PI * 2); c.fill();
  };
  const prism = (c, x0, y0, w, h, step, col) => { c.strokeStyle = col; c.lineWidth = 2; for (let x = x0; x < x0 + w; x += step) { c.beginPath(); c.moveTo(x, y0); c.lineTo(x, y0 + h); c.stroke(); } };
  const sheen = (c, w, h) => { const g = c.createLinearGradient(0, 0, w * 0.4, h); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.35, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
  let t;
  if (kind === 'head' || kind === 'headK') { // chrome housing, two reflector bowls (dipped + main beam), amber indicator outboard
    t = canvasTex(512, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9aa3ad'); g.addColorStop(0.5, '#3c424a'); g.addColorStop(1, '#1a1d21'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      const amb = kind === 'head' ? [w * 0.8, w] : [w * 0.78, w];
      const ag = c.createLinearGradient(amb[0], 0, amb[1], 0); ag.addColorStop(0, '#c86a08'); ag.addColorStop(0.5, '#ffb03a'); ag.addColorStop(1, '#d87a10'); c.fillStyle = ag; c.fillRect(amb[0], kind === 'head' ? 0 : h * 0.55, amb[1] - amb[0], kind === 'head' ? h : h * 0.45);
      prism(c, amb[0] + 6, 0, amb[1] - amb[0], h, 12, 'rgba(255,240,200,.35)');
      c.fillStyle = '#15181c'; c.fillRect(amb[0] - 6, 0, 6, h);
      if (kind === 'head') { bowl(c, w * 0.22, h * 0.5, h * 0.4, true); bowl(c, w * 0.56, h * 0.5, h * 0.34, false); }
      else { bowl(c, w * 0.24, h * 0.42, h * 0.36, true); bowl(c, w * 0.55, h * 0.5, h * 0.3, false); }
      c.strokeStyle = '#c8d0d8'; c.lineWidth = 6; c.strokeRect(3, 3, w - 6, h - 6);
      sheen(c, w, h);
    });
  } else if (kind === 'headT5') { // one clear lens over a silver interior: a big dipped-beam projector, the main beam, an amber wedge outboard
    t = canvasTex(512, 256, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#eef2f6'); g.addColorStop(0.55, '#aab3bd'); g.addColorStop(1, '#5d666f'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#ffab30'; c.beginPath(); c.moveTo(w * 0.8, h); c.lineTo(w, h * 0.3); c.lineTo(w, h); c.fill();
      prism(c, w * 0.8, h * 0.3, w * 0.2, h * 0.7, 12, 'rgba(255,240,200,.3)');
      c.fillStyle = '#23272c'; c.beginPath(); c.arc(w * 0.3, h * 0.52, h * 0.42, 0, 7); c.fill(); bowl(c, w * 0.3, h * 0.52, h * 0.36, true);
      bowl(c, w * 0.63, h * 0.46, h * 0.27, false);
      c.strokeStyle = '#2a2e33'; c.lineWidth = 7; c.strokeRect(3, 3, w - 6, h - 6);
      sheen(c, w, h);
    });
  } else if (kind === 'headK3') { // a slim dark LED unit: a bright C-shaped running light on the inner side, three LED cells, amber tip
    t = canvasTex(512, 160, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a4048'); g.addColorStop(1, '#101317'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) { const x = w * (0.34 + i * 0.17), cg = c.createLinearGradient(x, 0, x + w * 0.13, h); cg.addColorStop(0, '#ffffff'); cg.addColorStop(0.5, '#b9c4cf'); cg.addColorStop(1, '#5a6470'); c.fillStyle = cg; c.fillRect(x, h * 0.3, w * 0.13, h * 0.4); c.strokeStyle = '#0c0e11'; c.lineWidth = 4; c.strokeRect(x, h * 0.3, w * 0.13, h * 0.4); }
      c.fillStyle = '#ffab30'; c.fillRect(w * 0.88, h * 0.3, w * 0.12, h * 0.4);
      c.strokeStyle = '#f4f9ff'; c.lineWidth = h * 0.11; c.lineJoin = 'round'; c.lineCap = 'round'; c.shadowColor = '#cfe4ff'; c.shadowBlur = 10;
      c.beginPath(); c.moveTo(w * 0.86, h * 0.14); c.lineTo(w * 0.12, h * 0.14); c.lineTo(w * 0.06, h * 0.5); c.lineTo(w * 0.24, h * 0.86); c.lineTo(w * 0.86, h * 0.86); c.stroke(); c.shadowBlur = 0;
      sheen(c, w, h);
    });
  } else { // tail cluster, top → bottom: brake/tail red, amber indicator, white reverse, rear fog red
    t = canvasTex(128, 512, (c, w, h) => {
      const seg = [[0, 0.4, '#d0101a', '#ff4a50'], [0.4, 0.6, '#e07010', '#ffb040'], [0.6, 0.76, '#d8dce2', '#ffffff'], [0.76, 1, '#8a0610', '#d02028']];
      for (const [a, b, c0, c1] of seg) { const g = c.createRadialGradient(w * 0.5, h * (a + b) / 2, 4, w * 0.5, h * (a + b) / 2, w * 0.9); g.addColorStop(0, c1); g.addColorStop(1, c0); c.fillStyle = g; c.fillRect(0, h * (1 - b), w, h * (b - a)); }
      c.strokeStyle = 'rgba(255,255,255,.22)'; c.lineWidth = 2; for (let y = 0; y < h; y += 10) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      c.fillStyle = '#1a0a0c'; for (const b of [0.4, 0.6, 0.76]) c.fillRect(0, h * (1 - b) - 3, w, 6);
      c.strokeStyle = '#2a2a2e'; c.lineWidth = 8; c.strokeRect(0, 0, w, h);
      sheen(c, w, h);
    });
  }
  t.anisotropy = 8;
  return (V[k] = new THREE.MeshPhysicalMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: kind === 'tail' ? 0.35 : 0.22, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, polygonOffset: true, polygonOffsetFactor: -3 }));
}
// (2026-12-11, playtest F1) the vans' far LOD. The Oofmobiel is ~48k triangles (Shooki's Kangoo ~51k): 40-65% of a drive's
// frame. Each van is built twice: the full model for close-ups (walking up to it, getting in, a zoomed-in camera) and a coarse
// twin for the chase cam (body split at 0.45 m instead of 0.16, skins and bumpers at 0.3, fewer bevel and wheel segments: ~15k),
// swapped by THREE.LOD on the camera's distance. Side by side at the chase cam's 18-20 m the two read the same.
// The twin shares the full model's materials (share()), so paint, livery swaps and syncVans() reach both; dents.js bends the
// meshes of both levels (it walks hidden levels too), so a dent shows whichever is drawn. Phones only ever build the coarse one.
let LO = false, REC = null, RI = 0;
const lo = () => IS_PHONE || LO;
const share = (f) => { if (!REC) return f(); if (!LO) { const m = f(); REC.push(m); return m; } return REC[RI++] || f(); }; // the twin gets the full build's materials, in creation order
export const VAN_LOD_M = 17; // camera distance (m) past which the coarse twin is drawn: on foot by the van ~15 m, the chase cam 18-20 m
export const VAN_LOD_CHASE_M = 11; // at the wheel the chase cam sits 14.7-15.9 m off, under VAN_LOD_M, so the 48k model was always drawn (63% of a snelweg frame): there the switch comes nearer (playtest 2026-12-12 F1)
let lodM = VAN_LOD_M, lodHook = false;
export function vanLodChase(on) { lodM = on ? VAN_LOD_CHASE_M : VAN_LOD_M; }
function vanLOD(THREE, build, simple) { // simple: only ever the coarse one (street traffic: Kemal's vans)
  if (IS_PHONE) return build();
  if (simple) { LO = true; try { return build(); } finally { LO = false; } }
  let hi, low; REC = []; RI = 0;
  try { hi = build(); LO = true; low = build(); } finally { LO = false; REC = null; }
  const L = new THREE.LOD(); L.addLevel(hi, 0); L.addLevel(low, VAN_LOD_M, 0.06);
  L.userData = hi.userData; hi.userData = {}; low.userData = { vanLow: true }; // paint, livery, size, engine: on the root only (setLivery walks every userData.livery)
  if (!lodHook) { lodHook = true; const up = THREE.LOD.prototype.update; THREE.LOD.prototype.update = function (cam) { const l = this.levels[1]; if (l && l.object.userData.vanLow) l.distance = lodM; return up.call(this, cam); }; } // vanLodChase() moves the switch for every van, the district's oof.clone(true) too (a per-instance update would not survive clone)
  return L;
}
// helpers bound to one van group
function vanTools(THREE, g, S) {
  const D = vanDeform(S);
  const add = (m, shadow) => { m.castShadow = !!shadow; m.receiveShadow = !!shadow; g.add(m); return m; };
  const skin = (m) => { m.updateMatrix(); const g1 = m.geometry.clone(); g1.applyMatrix4(m.matrix); const geo = tessellate(THREE, g1, LO ? 0.3 : lo() ? 0.2 : 0.1); D.apply(geo); m.geometry = geo; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); return m; };
  // a flat polygon on one side of the body (pts in z, y), facing out; off = distance off the side
  const sidePoly = (pts, sx, off, mat, r = 0.04) => {
    const sh = roundPoly(THREE, pts.map(([z, y, rr]) => [sx > 0 ? -z : z, y, rr ?? r]));
    const geo = new THREE.ShapeGeometry(sh, 6); geo.rotateY(sx > 0 ? Math.PI / 2 : -Math.PI / 2); geo.translate(sx * (S.W / 2 + off), 0, 0);
    return skin(add(new THREE.Mesh(geo, mat)));
  };
  // a thin dark line along a path of [z, y] points on one side (panel gaps, door seams)
  const gapPath = (path, sx, w = 0.011, off = 0.006, mat = K.van.gap) => {
    const pos = [], x = sx * (S.W / 2 + off);
    for (let i = 0; i < path.length - 1; i++) {
      const [z0, y0] = path[i], [z1, y1] = path[i + 1], l = Math.hypot(z1 - z0, y1 - y0), nz = -(y1 - y0) / l * w / 2, ny = (z1 - z0) / l * w / 2;
      const A = [x, y0 + ny, z0 + nz], B = [x, y0 - ny, z0 - nz], C = [x, y1 - ny, z1 - nz], E = [x, y1 + ny, z1 + nz];
      if (sx > 0) pos.push(...A, ...C, ...B, ...A, ...E, ...C); else pos.push(...A, ...B, ...C, ...A, ...C, ...E);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    return skin(add(new THREE.Mesh(geo, mat)));
  };
  // a polygon in the plane of a sloping panel (windscreen, rear glass): from point a=[z,y] towards b, u across the van
  const slopePoly = (a, b, pts2, off, mat, r = 0.06) => { // pts2: [u (x), v (0..1 along a→b in metres)]
    const dz = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dz, dy), tz = dz / L, ty = dy / L, nz = ty, ny = -tz; // outward normal (front side)
    const sh = roundPoly(THREE, pts2.map(([u, v, rr]) => [u, v, rr ?? r])), geo = new THREE.ShapeGeometry(sh, 6), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i), v = p.getY(i); p.setXYZ(i, u, a[1] + ty * v + ny * off, a[0] + tz * v + nz * off); }
    geo.computeVertexNormals(); const m = add(new THREE.Mesh(geo, mat)); return skin(m);
  };
  // a decal projected onto the body along z (dir +1 = onto the nose, -1 = onto the tail): pts are [x, y, r] seen
  // from that end; uvs run inboard → outboard (u) and bottom → top (v) so one painted texture serves both sides
  // every decal ray runs straight along z, so the body's triangles near that end are bucketed once on an x/y grid and a
  // ray only tests the few triangles under its own cell (same hits as a Raycaster, without testing thousands per vertex)
  const CELL = 0.05;
  const zGrid = (pos) => {
    let ax = Infinity, ay = Infinity, bx = -Infinity, by = -Infinity;
    for (let i = 0; i < pos.length; i += 3) { const x = pos[i], y = pos[i + 1]; if (x < ax) ax = x; if (x > bx) bx = x; if (y < ay) ay = y; if (y > by) by = y; }
    const nx = Math.max(1, Math.ceil((bx - ax) / CELL) + 1), ny = Math.max(1, Math.ceil((by - ay) / CELL) + 1), cells = new Array(nx * ny);
    for (let t = 0; t < pos.length; t += 9) {
      const x0 = Math.min(pos[t], pos[t + 3], pos[t + 6]), x1 = Math.max(pos[t], pos[t + 3], pos[t + 6]), y0 = Math.min(pos[t + 1], pos[t + 4], pos[t + 7]), y1 = Math.max(pos[t + 1], pos[t + 4], pos[t + 7]);
      const i0 = Math.floor((x0 - ax) / CELL), i1 = Math.floor((x1 - ax) / CELL), j0 = Math.floor((y0 - ay) / CELL), j1 = Math.floor((y1 - ay) / CELL);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; (cells[k] || (cells[k] = [])).push(t); }
    }
    return { pos, ax, ay, nx, ny, cells };
  };
  // the first triangle a ray from (x, y, dir * 6) heading -dir along z meets: its z and its face normal, or null
  const zHit = (G, x, y, dir) => {
    const i = Math.floor((x - G.ax) / CELL), j = Math.floor((y - G.ay) / CELL);
    if (i < 0 || j < 0 || i >= G.nx || j >= G.ny) return null;
    const list = G.cells[j * G.nx + i]; if (!list) return null;
    const P = G.pos, E = 1e-9; let best = null, bz = -Infinity;
    for (const t of list) {
      const ax = P[t], ay = P[t + 1], az = P[t + 2], bx = P[t + 3], by = P[t + 4], bz2 = P[t + 5], cx = P[t + 6], cy = P[t + 7], cz = P[t + 8];
      const d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy); if (Math.abs(d) < E) continue; // edge-on to the ray
      const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / d, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / d, w = 1 - u - v;
      if (u < -1e-7 || v < -1e-7 || w < -1e-7) continue;
      const z = u * az + v * bz2 + w * cz; if (z * dir > 6) continue; // behind the ray's start
      if (z * dir > bz) { bz = z * dir; best = t; }
    }
    if (best === null) return null;
    const t = best, ux = P[t + 6] - P[t + 3], uy = P[t + 7] - P[t + 4], uz = P[t + 8] - P[t + 5], vx = P[t] - P[t + 3], vy = P[t + 1] - P[t + 4], vz = P[t + 2] - P[t + 5];
    const n = new THREE.Vector3(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx).normalize(); // Triangle.getNormal(a, b, c), as the Raycaster's face.normal
    return { z: bz * dir, n };
  };
  const proj = (pts, dir, mat, off = 0.006) => {
    const sh = roundPoly(THREE, pts.map(([x, y, r]) => [x, y, r ?? 0.03])), g0 = new THREE.ShapeGeometry(sh, 6);
    const geo = tessellate(THREE, g0, lo() ? 0.1 : 0.06, [0, 1]), p = geo.attributes.position, uv = [], hits = new Map();
    const xs = pts.map((q) => Math.abs(q[0])), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const key = 'proxy' + dir;
    if (!T[key]) { // only the body's triangles near this end, so the rays stay cheap
      const bp = T.body.geometry.attributes.position.array, out = [], lim = dir > 0 ? S.zF - 0.9 : S.zR + 0.9;
      for (let i = 0; i < bp.length; i += 9) { const cz = (bp[i + 2] + bp[i + 5] + bp[i + 8]) / 3; if (dir > 0 ? cz > lim : cz < lim) for (let k = 0; k < 9; k++) out.push(bp[i + k]); }
      T[key] = zGrid(new Float32Array(out));
    }
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), hk = x.toFixed(4) + ',' + y.toFixed(4);
      let h = hits.get(hk);
      if (h === undefined) { h = zHit(T[key], x, y, dir); if (h && h.n.z * dir < 0) h.n.negate(); hits.set(hk, h); }
      p.setXYZ(i, x + (h ? h.n.x * off : 0), y + (h ? h.n.y * off : 0), h ? h.z + h.n.z * off : (dir > 0 ? S.zF : S.zR));
      uv.push((Math.abs(x) - x0) / (x1 - x0 || 1), (y - y0) / (y1 - y0 || 1));
    }
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    if (dir < 0) { const ix = geo.attributes.position.array; for (let i = 0; i < ix.length; i += 9) for (let k = 0; k < 3; k++) { const a = ix[i + 3 + k]; ix[i + 3 + k] = ix[i + 6 + k]; ix[i + 6 + k] = a; } const u = geo.attributes.uv.array; for (let i = 0; i < u.length; i += 6) for (let k = 0; k < 2; k++) { const a = u[i + 2 + k]; u[i + 2 + k] = u[i + 4 + k]; u[i + 4 + k] = a; } }
    geo.computeVertexNormals();
    return add(new THREE.Mesh(geo, mat));
  };
  const T = { D, add, skin, sidePoly, gapPath, slopePoly, proj, body: null };
  return T;
}
// a van wheel facing +x (turned for the other side): tyre with rounded shoulders and a tread band, steel or covered rim, brake disc
function vanWheel(THREE, r, cover) {
  const V = K.van, key = 'vw' + r.toFixed(3) + (cover ? 'c' : 's') + (lo() ? 'L' : ''), sg = lo() ? 16 : 32; // the far LOD: 16-sided wheels
  if (!V[key]) {
    const tw = r * 0.62, rimR = r * 0.66, h = tw / 2, sh = r * 0.09;
    const tp = [[rimR, -h * 0.92], [rimR + 0.02, -h * 1.02], [r * 0.86, -h * 1.06], [r - sh * 0.4, -h * 0.98], [r, -h + sh], [r, h - sh], [r - sh * 0.4, h * 0.98], [r * 0.86, h * 1.06], [rimR + 0.02, h * 1.02], [rimR, h * 0.92]].map(([a, b]) => new THREE.Vector2(a, b));
    const tyre = new THREE.LatheGeometry(tp, sg); tyre.rotateZ(-Math.PI / 2);
    const tread = new THREE.CylinderGeometry(r + 0.004, r + 0.004, tw * 0.72, sg, 1, true); tread.rotateZ(Math.PI / 2);
    const dp = cover
      ? [[0, h * 0.62], [rimR * 0.25, h * 0.6], [rimR * 0.5, h * 0.5], [rimR * 0.8, h * 0.55], [rimR * 0.97, h * 0.72], [rimR * 1.02, h * 0.62], [rimR, h * 0.3]]
      : [[0, h * 0.42], [rimR * 0.2, h * 0.42], [rimR * 0.32, h * 0.3], [rimR * 0.62, h * 0.24], [rimR * 0.82, h * 0.36], [rimR * 0.98, h * 0.62], [rimR * 1.02, h * 0.55], [rimR, h * 0.2]];
    const disc = new THREE.LatheGeometry(dp.map(([a, b]) => new THREE.Vector2(a, b)), sg - 4); disc.rotateZ(-Math.PI / 2);
    const barrel = new THREE.CylinderGeometry(rimR, rimR, tw * 0.9, sg - 4, 1, true); barrel.rotateZ(Math.PI / 2);
    const brake = new THREE.CylinderGeometry(rimR * 0.78, rimR * 0.78, 0.025, 24); brake.rotateZ(Math.PI / 2);
    const hole = new THREE.CircleGeometry(rimR * 0.1, 10); hole.rotateY(Math.PI / 2);
    const nut = new THREE.CylinderGeometry(rimR * 0.045, rimR * 0.045, 0.025, 6); nut.rotateZ(Math.PI / 2);
    const cap = new THREE.SphereGeometry(rimR * 0.2, lo() ? 8 : 14, lo() ? 3 : 8, 0, Math.PI * 2, 0, Math.PI / 2); cap.rotateZ(-Math.PI / 2); cap.scale(0.35, 1, 1);
    V[key] = { tyre, tread, disc, barrel, brake, hole, nut, cap, h, rimR };
  }
  const G = V[key], w = new THREE.Group();
  const m = (geo, mat, sh) => { const o = new THREE.Mesh(geo, mat); o.castShadow = !!sh; w.add(o); return o; };
  m(G.tyre, V.tyre, true); m(G.tread, V.tread); m(G.barrel, V.housing); m(G.disc, cover ? V.wheelCover : V.wheelSteel, true);
  m(G.brake, V.disc).position.x = -G.h * 0.2;
  const face = cover ? G.h * 0.56 : G.h * 0.3;
  for (let k = 0; k < (cover ? 10 : 8); k++) { const a = k / (cover ? 10 : 8) * Math.PI * 2, hl = m(G.hole, V.housing); hl.position.set(face + 0.003, Math.cos(a) * G.rimR * 0.62, Math.sin(a) * G.rimR * 0.62); if (cover) hl.scale.set(1, 0.7, 1.6); }
  if (!cover) for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2, n = m(G.nut, V.wheelSteel); n.position.set(G.h * 0.44, Math.cos(a) * G.rimR * 0.27, Math.sin(a) * G.rimR * 0.27); }
  m(G.cap, cover ? V.housing : V.wheelSteel).position.x = cover ? G.h * 0.62 : G.h * 0.42;
  return w;
}
// a lamp unit: a dark housing, a chrome reflector bowl, a bulb and a clear (or coloured) lens, facing local +z
function lampUnit(THREE, w, h, d, r, lensM, opts = {}) {
  const V = K.van, u = new THREE.Group();
  const shape = (ww, hh, rr) => roundPoly(THREE, [[-ww / 2, -hh / 2, rr * (opts.rBL ?? 1)], [ww / 2, -hh / 2, rr * (opts.rBR ?? 1)], [ww / 2 - (opts.slant || 0), hh / 2, rr], [-ww / 2 + (opts.slantL || 0), hh / 2, rr]]);
  const ex = (ww, hh, dd, mat, z, rr = r) => { const geo = new THREE.ExtrudeGeometry(shape(ww, hh, rr), { depth: dd, bevelEnabled: false, curveSegments: 6 }); const o = new THREE.Mesh(geo, mat); o.position.z = z; u.add(o); return o; };
  ex(w, h, d, V.housing, -d);
  if (lensM === V.lensClear) {
    for (const [cx, rr] of opts.bowls || [[0, Math.min(w, h) * 0.38]]) {
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(rr, lo() ? 10 : 18, lo() ? 4 : 10, 0, Math.PI * 2, 0, Math.PI / 2), V.reflector); bowl.rotation.x = -Math.PI / 2; bowl.scale.z = 0.5; bowl.position.set(cx, 0, -0.005); u.add(bowl);
      const b = new THREE.Mesh(new THREE.SphereGeometry(rr * 0.28, lo() ? 6 : 10, lo() ? 4 : 8), V.bulb); b.position.set(cx, 0, -rr * 0.15); u.add(b);
    }
    ex(w * 0.98, h * 0.96, 0.012, V.lensClear, 0.0, r * 0.9);
  } else ex(w * 0.98, h * 0.96, 0.02, lensM, -0.004, r * 0.9);
  return u;
}
// a door mirror on an arm: housing, glass facing backwards, an indicator repeater
function vanMirror(THREE, sx, paint) {
  const V = K.van, m = new THREE.Group();
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.07), V.trimDark); arm.position.set(sx * 0.08, -0.06, 0.02); m.add(arm);
  const hs = roundPoly(THREE, [[-0.07, -0.15, 0.04], [0.07, -0.15, 0.04], [0.08, 0.15, 0.05], [-0.06, 0.15, 0.05]]);
  const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.02, bevelSegments: lo() ? 1 : 3, curveSegments: lo() ? 3 : 5 });
  const house = new THREE.Mesh(hg, paint || V.trimDark); house.position.set(sx * 0.22, 0.04, -0.03); house.castShadow = true; m.add(house);
  const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.27), V.mirror); gl.rotation.y = Math.PI; gl.position.set(sx * 0.22, 0.04, -0.062); m.add(gl);
  const rep = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.02), V.amberLens); rep.position.set(sx * 0.27, -0.06, 0.1); m.add(rep);
  return m;
}
function vinylM(THREE, map) { return share(() => new THREE.MeshPhysicalMaterial({ map, transparent: true, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); }
// the printed cargo-side vinyl: a polygon (with an arch notch) whose uvs read left-to-right from either side
function cargoVinyl(THREE, canvasTex, T, S, sx, id) {
  const { z0, z1, y0, y1 } = S.liv, len = z0 - z1, hgt = y1 - y0, cw = 1024, ch = Math.round(cw * hgt / len);
  const pts = [[z0, y1, 0.06], [z1, y1, 0.08], [z1, y0, 0.05]], keep = [];
  for (const a of S.arches) {
    if (a.z - a.R > z0 || a.z + a.R < z1) continue;
    const R = a.R + 0.03, top = a.y + R; if (top <= y0) continue;
    const s = Math.max(-0.99, (y0 - a.y) / R), a0 = Math.asin(s), N = 16;
    for (let k = 0; k <= N; k++) { const t = Math.PI - a0 - (Math.PI - 2 * a0) * k / N; pts.push([a.z + Math.cos(t) * R, a.y + Math.sin(t) * R, 0]); }
    const u0 = sx > 0 ? (z0 - (a.z + R)) / len : ((a.z - R) - z1) / len, u1 = sx > 0 ? (z0 - (a.z - R)) / len : ((a.z + R) - z1) / len;
    keep.push({ x0: u0 * cw - 18, x1: u1 * cw + 18, y0: (1 - (top - y0) / hgt) * ch - 18, y1: ch });
  }
  pts.push([z0, y0, 0.05]);
  for (const [hz, hy] of S.handles || []) { const u = sx > 0 ? (z0 - hz) / len : (hz - z1) / len, v = 1 - (hy - y0) / hgt; keep.push({ x0: u * cw - 0.16 / len * cw, x1: u * cw + 0.16 / len * cw, y0: v * ch - 0.07 / hgt * ch, y1: v * ch + 0.07 / hgt * ch }); }
  const m = vinylM(THREE, cargoTex(canvasTex, id, S.key + (sx > 0 ? 'R' : 'L'), cw, ch, keep));
  const mesh = T.sidePoly(pts, sx, 0.004, m, 0.0), p = mesh.geometry.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), y = p.getY(i); uv.push(sx > 0 ? (z0 - z) / len : (z - z1) / len, (y - y0) / hgt); }
  mesh.geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  mesh.userData.cargo = { key: S.key + (sx > 0 ? 'R' : 'L'), cw, ch, keep };
  return mesh;
}
// the shared body: profile extrusion, arch liners, underbody, wheels, shadow blob
function vanBody(THREE, g, S, T, paint) {
  const V = K.van, bev = S.bev, bs = S.bs;
  const shape = roundPoly(THREE, sideOutline(S.upper, S.sill, S.arches), 0.03);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: S.W - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bs, bevelSegments: LO ? 2 : lo() ? 3 : 5, curveSegments: LO ? 5 : lo() ? 6 : 8 });
  geo.rotateY(-Math.PI / 2); geo.translate(S.W / 2 - bev, 0, 0);
  const bg = tessellate(THREE, geo, LO ? 0.45 : lo() ? 0.3 : 0.16); T.D.apply(bg);
  const body = new THREE.Mesh(bg, paint); body.castShadow = body.receiveShadow = true; g.add(body);
  for (const a of S.arches) { // black wheelhouse liners so the arches read as deep holes
    const lg = new THREE.CylinderGeometry(a.R - bs + 0.01, a.R - bs + 0.01, S.W - 0.06, 22, 1, true, -0.25, Math.PI + 0.5); lg.rotateZ(Math.PI / 2);
    const liner = new THREE.Mesh(lg, V.under); liner.position.set(0, a.y, a.z); g.add(liner);
    for (const sx of [-1, 1]) {
      const w = vanWheel(THREE, S.wr, S.cover); w.position.set(sx * (S.W / 2 - S.wr * 0.31 - S.tyreIn), S.wr, a.z); if (sx < 0) w.rotation.y = Math.PI; g.add(w);
    }
  }
  const ub = new THREE.Mesh(new THREE.PlaneGeometry(S.W - 0.1, S.zF - S.zR - 0.4), V.under); ub.rotation.x = Math.PI / 2; ub.position.set(0, S.sill - bs + 0.02, (S.zF + S.zR) / 2); g.add(ub);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(S.W + 0.8, S.zF - S.zR + 1.0), K.blob); blob.rotation.x = -Math.PI / 2; blob.position.set(0, 0.03, (S.zF + S.zR) / 2); g.add(blob);
  return body;
}

// ---------------------------------------------------------------- the Oofmobiel: Dad's blue T5-style panel van
// a van collapses to one mesh per material. Kept apart: the printed livery (its texture is swapped on a rebrand)
function mergeVan(g, THREE, canvasTex) {
  const live = new Set(); g.traverse((o) => { const L = o.userData && o.userData.livery; if (L) for (const m of L.sides) live.add(m); });
  // the plain plastics, rubber and bright metal share two vertex-coloured materials (the street cars' trim and metal)
  const CK = carKit(THREE, canvasTex), col = new THREE.Color(), paint = g.userData.paint;
  g.traverse((me) => { if (!me.isMesh || live.has(me)) return; const m = me.material;
    if (!m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m === paint || m.map || m.transparent || m.polygonOffset || m.side !== THREE.FrontSide || m.vertexColors || (m.emissive && m.emissive.getHex() !== 0)) return;
    const geo = me.geometry = me.geometry.clone(), n = geo.attributes.position.count, arr = new Float32Array(n * 3); col.copy(m.color); for (let i = 0; i < n; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
    geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); me.material = m.metalness > 0.6 ? CK.metal : CK.trim; });
  mergeStatic(g, (o) => live.has(o) || !!(o.userData && o.userData.cargo));
}
// a moulded bumper (2026-12-07): the lower nose or tail as its own skin, cut from the body's own side profile between the
// wheel arch and the end, pushed `out` proud of the paint and `prot` beyond the nose, bevelled and tapered exactly like the
// body. So it sits flush round the corners and into the arch instead of reading as a box bolted on.
function vanClad(THREE, T, S, end, yb, yT, prot, mat, out = 0.012) {
  const a = end > 0 ? S.arches[0] : S.arches[S.arches.length - 1], R = a.R, N = 8, pts = [];
  const t0 = Math.asin(Math.max(-0.99, (yb - a.y) / R)), t1 = Math.asin(Math.min(0.99, (yT - a.y) / R)), zN = (end > 0 ? S.zF : S.zR) + end * prot;
  if (end > 0) { pts.push([a.z + Math.cos(t1) * R, yT, 0.02], [zN, yT, 0.1], [zN, yb, 0.05]); for (let k = 0; k < N; k++) { const t = t0 + (t1 - t0) * k / N; pts.push([a.z + Math.cos(t) * R, a.y + Math.sin(t) * R, 0]); } }
  else { pts.push([zN, yb, 0.05], [zN, yT, 0.1], [a.z - Math.cos(t1) * R, yT, 0.02]); for (let k = 1; k <= N; k++) { const t = t1 + (t0 - t1) * k / N; pts.push([a.z - Math.cos(t) * R, a.y + Math.sin(t) * R, 0]); } }
  const geo = new THREE.ExtrudeGeometry(roundPoly(THREE, pts), { depth: S.W + 2 * out - 2 * S.bev, bevelEnabled: true, bevelThickness: S.bev, bevelSize: S.bs + out, bevelSegments: lo() ? 3 : 5, curveSegments: 6 });
  geo.rotateY(-Math.PI / 2); geo.translate(S.W / 2 + out - S.bev, 0, 0);
  const bg = tessellate(THREE, geo, LO ? 0.3 : lo() ? 0.2 : 0.1); T.D.apply(bg);
  return T.add(new THREE.Mesh(bg, mat), true);
}
export function makeOofmobiel(THREE, canvasTex) { return vanLOD(THREE, () => oofmobiel(THREE, canvasTex)); }
function oofmobiel(THREE, canvasTex) {
  kit(THREE, canvasTex); const V = vanKit(THREE);
  const g = new THREE.Group();
  const blue = share(() => new THREE.MeshPhysicalMaterial({ color: 0x2c4fa6, metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }));
  const S = {
    // (2026-12-07, Tristan: "more like a Transporter T5, rounder shapes, black plastic bumpers") softer edges all round (bev/bs),
    // a nose that rounds off in plan (kN/noseLen), a roof that curves into the windscreen and the tail, a raked bonnet
    // proportions from Tristan's T5 drawing: 4.89 m over bumpers, 3.0 m wheelbase, 0.90 m front / 1.00 m rear overhang, 1.90 m wide,
    // a tall sloping bonnet that breaks into a long raked windscreen, upright tail
    key: 'oof', W: 1.9, wr: 0.345, sill: 0.38, belt: 1.21, roofY: 1.86, zF: 2.3, zR: -2.26, kT: 0.07, kN: 0.15, noseLen: 0.8, bev: 0.15, bs: 0.08, tyreIn: 0.04, cover: false,
    arches: [{ z: 1.56, y: 0.345, R: 0.47 }, { z: -1.44, y: 0.345, R: 0.47 }],
    // rear-bottom → rear → roof → windscreen → bonnet → nose → front-bottom (profile, the bevel adds ~6 cm all round)
    upper: [[-2.26, 0.38, 0.05], [-2.26, 1.2, 0], [-2.22, 1.81, 0.2], [0.82, 1.78, 0.3], [1.58, 1.24, 0.12], [2.24, 1.0, 0.16], [2.3, 0.78, 0.1], [2.3, 0.38, 0.04]],
    liv: { z0: 0.1, z1: -2.14, y0: 0.47, y1: 1.7 }, handles: [[0.07, 1.12]],
  };
  const T = vanTools(THREE, g, S), { D, add, sidePoly, gapPath, slopePoly, proj } = T, X = D.X, bs = S.bs;
  T.body = vanBody(THREE, g, S, T, blue);
  const ws0 = [1.58 + bs * 0.7, 1.24 + bs * 0.7], ws1 = [1.0 + bs * 0.7, 1.65 + bs * 0.7], wsL = Math.hypot(ws1[0] - ws0[0], ws1[1] - ws0[1]);
  // windscreen: black frit border, then the glass; two wipers parked on the scuttle
  slopePoly(ws0, ws1, [[-0.86, 0.02, 0.08], [0.86, 0.02, 0.08], [0.82, wsL - 0.03, 0.1], [-0.82, wsL - 0.03, 0.1]], 0.004, V.seal);
  slopePoly(ws0, ws1, [[-0.8, 0.07, 0.07], [0.8, 0.07, 0.07], [0.76, wsL - 0.07, 0.09], [-0.76, wsL - 0.07, 0.09]], 0.008, V.glass);
  for (const [x, a] of [[-0.42, 0.1], [0.36, 0.14]]) { const wp = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.022, 0.025), V.trimDark); wp.position.set(x, ws0[1] + 0.06, ws0[0] - 0.04); wp.rotation.set(-0.8, 0, a); add(wp); }
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.12), V.trimDark); cowl.position.set(0, ws0[1] + 0.005, ws0[0] + 0.02); cowl.rotation.x = -0.25; add(cowl);
  for (const sx of [-1, 1]) {
    // cab door glass in a rubber seal, quarter-light split
    const glass = [[0.3, 1.25], [1.44, 1.25], [0.8, 1.71], [0.3, 1.71]];
    sidePoly(glass.map(([z, y]) => [z + (z > 1 ? 0.03 : -0.03), y + (y > 1.5 ? 0.03 : -0.03)]), sx, 0.002, V.seal, 0.06);
    sidePoly(glass, sx, 0.006, V.glass, 0.05);
    // panel gaps: front door, sliding door (with its rail along the rear quarter), fuel flap, side marker
    gapPath([[1.1, 0.42], [1.16, 0.74], [1.34, 0.9], [1.36, 1.2], [1.58, 1.25], [0.86, 1.75]], sx);
    gapPath([[0.86, 1.75], [0.22, 1.75], [0.22, 0.42]], sx);
    gapPath([[0.16, 0.42], [0.16, 1.74], [-1.0, 1.74], [-1.0, 0.42]], sx);
    // handles: cab door and sliding door (front edge, below the lettering)
    for (const [z, y] of [[0.44, 1.12], ...S.handles]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 0.2), V.trimDark); h.position.set(sx * X(S.W / 2 + 0.018, y, z), y, z); add(h); }
    const mk = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 0.09), V.amberLens); mk.position.set(sx * X(S.W / 2 + 0.01, 0.94, 1.96), 0.94, 1.96); add(mk);
    // mirror on the door's front corner
    const mi = vanMirror(THREE, sx, V.trim); // black plastic housings, like a working T5
    mi.position.set(sx * X(S.W / 2, 1.32, 1.36), 1.32, 1.36); add(mi);
  }
  // nose: bonnet shut line, grille, headlights, bumper with intake, fogs, plate
  const frontZ = 2.3 + bs;
  // grille between the lamps: black mesh with three chrome bars, all projected onto the sloping nose face
  proj([[-0.42, 0.83, 0.02], [0.42, 0.83, 0.02], [0.44, 1.0, 0.03], [-0.44, 1.0, 0.03]], 1, V.mesh(6, 1.5), 0.004);
  for (const y of [0.87, 0.915, 0.96]) proj([[-0.41, y - 0.009, 0.004], [0.41, y - 0.009, 0.004], [0.41, y + 0.009, 0.004], [-0.41, y + 0.009, 0.004]], 1, K.chrome, 0.01);
  proj([[-0.08, 0.89, 0.02], [0.08, 0.89, 0.02], [0.08, 0.94, 0.02], [-0.08, 0.94, 0.02]], 1, K.chrome, 0.014); // a plain badge (no maker's roundel)
  for (const sx of [-1, 1]) {
    proj([[sx * 0.44, 0.83, 0.03], [sx * 0.84, 0.83, 0.05], [sx * 0.9, 0.97, 0.07], [sx * 0.86, 1.03, 0.04], [sx * 0.46, 1.0, 0.03]], 1, lampTex(THREE, canvasTex, 'headT5')); // big one-piece clear lamps that wrap round the corner
  }
  const bumperM = share(() => new THREE.MeshStandardMaterial({ color: 0x1c1d1f, roughness: 0.86, metalness: 0 })); // unpainted black plastic
  // the big T5 front bumper: from 0.33 m up to the lamps, a wide lower grille across it, the plate under that, round fogs at the corners
  const bFace = S.zF + 0.06 + bs + 0.012;
  vanClad(THREE, T, S, 1, S.sill - 0.01, 0.74, 0.06, bumperM);
  { const it = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.1), V.mesh(7, 1)); it.position.set(0, 0.62, bFace + 0.004); add(it); }
  for (const sx of [-1, 1]) { const fg = lampUnit(THREE, 0.11, 0.07, 0.04, 0.03, V.lensClear, { bowls: [[0, 0.028]] }); fg.position.set(sx * 0.58, 0.44, bFace + 0.012); add(fg); }
  { const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.11), K.plate('OOF-87-K')); pf.position.set(0, 0.46, bFace + 0.006); add(pf); }
  // rear: barn doors with glass, tall tail-light clusters, third brake light, bumper with a step, plate, Oofmobiel badge
  const rearZ = -2.26 - bs;
  const rear = (w, h, x, y, mat, dz = 0, r = 0.05) => { const s = roundPoly(THREE, [[-w / 2, -h / 2, r], [w / 2, -h / 2, r], [w / 2, h / 2, r], [-w / 2, h / 2, r]]); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 5), mat); m.rotation.y = Math.PI; m.position.set(x, y, rearZ - dz); return add(m); };
  for (const sx of [-1, 1]) { rear(0.68, 0.52, sx * 0.38, 1.44, V.seal, 0.003, 0.07); rear(0.62, 0.46, sx * 0.38, 1.44, V.glass, 0.006, 0.06); }
  rear(0.012, 1.3, 0, 1.07, V.gap, 0.007, 0);
  for (const y of [0.42, 1.72]) rear(1.5, 0.01, 0, y, V.gap, 0.007, 0);
  { const h = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.04), V.trimDark); h.position.set(-0.24, 1.1, rearZ - 0.015); add(h); }
  for (const sx of [-1, 1]) {
    proj([[sx * 0.76, 0.6, 0.03], [sx * 0.92, 0.6, 0.03], [sx * 0.92, 1.2, 0.05], [sx * 0.76, 1.2, 0.04]], -1, lampTex(THREE, canvasTex, 'tail'));
  }
  { const b3 = lampUnit(THREE, 0.32, 0.05, 0.03, 0.015, V.redLens); b3.rotation.y = Math.PI; b3.position.set(0, 1.77, rearZ + 0.01); add(b3); }
  vanClad(THREE, T, S, -1, S.sill - 0.01, 0.47, 0.05, bumperM);
  { const step = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.012, 0.14), V.mesh(8, 1.2)); step.position.set(0, 0.575, rearZ - 0.05); add(step); }
  { const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.11), K.plate('OOF-87-K')); pb.rotation.y = Math.PI; pb.position.set(0, 0.86, rearZ - 0.008); add(pb);
    const pl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.02, 0.03), V.whiteLens); pl.position.set(0, 0.935, rearZ - 0.012); add(pl); }
  { const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.11), badgeM(THREE, canvasTex, 'Oofmobiel')); bd.rotation.y = Math.PI; bd.position.set(-0.46, 1.06, rearZ - 0.009); add(bd); }
  { const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12, 1, true), K.steel); ex.rotation.x = Math.PI / 2; ex.position.set(0.55, 0.24, rearZ + 0.05); add(ex); }
  // roof: transverse stiffening ribs, a small aerial; the lettering lives on vinyl
  for (const z of [-1.95, -1.25, -0.55]) { const rb = new THREE.Mesh(new THREE.BoxGeometry(S.W - 0.36, 0.022, 0.09), blue); rb.position.set(0, 1.8 + bs + 0.006, z); T.skin(add(rb)); }
  { const ae = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.008, 0.38, 6), V.trimDark); ae.position.set(0.3, 2.04, 0.4); ae.rotation.x = -0.35; add(ae); }
  // liveries: both cargo sides and the roof
  const sides = [-1, 1].map((sx) => cargoVinyl(THREE, canvasTex, T, S, sx, 'zn'));
  const roofM = vinylM(THREE, liveryTex(canvasTex, 'zn', 'roof'));
  { const rd = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 1.16), roofM); rd.rotation.x = -Math.PI / 2; rd.rotation.z = -Math.PI / 2; rd.position.set(0, 1.8 + bs + 0.03, -0.72); T.skin(add(rd)); }
  g.userData.paint = blue; g.userData.livery = { sides, roof: roofM, id: 'zn', toJSON: () => null }; // toJSON: clone() copies userData through JSON
  g.userData.half = 2.46; g.userData.width = S.W; g.userData.eng = 't5'; // the five-cylinder TDI (js/enginesound.js): only ever driven by Eddy, so not tracked as traffic
  mergeVan(g, THREE, canvasTex);
  return g;
}

// ---------------------------------------------------------------- Shooki's Renault Kangoo ("Kangoofie"): small white panel van
export function makeKangoo(THREE, canvasTex, opts = {}) { return trackEngine(vanLOD(THREE, () => kangoo(THREE, canvasTex, opts), opts.simple), 'diesel4'); } // a 1.5 dCi
function kangoo(THREE, canvasTex, opts) {
  kit(THREE, canvasTex); const V = vanKit(THREE);
  const g = new THREE.Group(); // built nose +z like the Oofmobiel, then turned so its nose is +x like the street cars
  const body = new THREE.Group(); g.add(body);
  const white = share(() => new THREE.MeshPhysicalMaterial({ color: opts.paint ?? 0xbfbdb6, metalness: 0, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.1 }));
  const S = {
    // (2026-12-07) proportions from Tristan's Kangoo drawing: 4.49 m over bumpers, 2.72 m wheelbase, 0.97 m front / 0.83 m rear
    // overhang, 1.86 m wide, 1.85 m tall; a long bonnet that runs into a steeply raked windscreen, a near-upright tail
    key: 'kangoo', W: 1.86, wr: 0.33, sill: 0.33, belt: 1.13, roofY: 1.77, zF: 2.17, zR: -2.14, kT: 0.07, kN: 0.14, noseLen: 0.8, bev: 0.13, bs: 0.06, tyreIn: 0.05, cover: true,
    arches: [{ z: 1.29, y: 0.33, R: 0.45 }, { z: -1.43, y: 0.33, R: 0.45 }],
    upper: [[-2.14, 0.33, 0.05], [-2.13, 1.17, 0], [-2.07, 1.77, 0.2], [0.44, 1.67, 0.3], [1.21, 1.14, 0.12], [2.08, 0.95, 0.22], [2.17, 0.74, 0.12], [2.17, 0.33, 0.04]],
    liv: { z0: -0.28, z1: -1.88, y0: 0.74, y1: 1.62 }, handles: [[-0.43, 0.99]],
  };
  const T = vanTools(THREE, body, S), { D, add, sidePoly, gapPath, slopePoly, proj } = T, X = D.X, bs = S.bs;
  T.body = vanBody(THREE, body, S, T, white);
  const ws0 = [1.21 + bs * 0.7, 1.14 + bs * 0.7], ws1 = [0.62 + bs * 0.7, 1.545 + bs * 0.7], wsL = Math.hypot(ws1[0] - ws0[0], ws1[1] - ws0[1]);
  slopePoly(ws0, ws1, [[-0.8, 0.02, 0.1], [0.8, 0.02, 0.1], [0.74, wsL - 0.03, 0.14], [-0.74, wsL - 0.03, 0.14]], 0.004, V.seal);
  slopePoly(ws0, ws1, [[-0.74, 0.07, 0.09], [0.74, 0.07, 0.09], [0.68, wsL - 0.07, 0.12], [-0.68, wsL - 0.07, 0.12]], 0.008, V.glass);
  for (const [x, a] of [[-0.38, 0.1], [0.34, 0.14]]) { const wp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.022), V.trimDark); wp.position.set(x, ws0[1] + 0.05, ws0[0] - 0.05); wp.rotation.set(-0.95, 0, a); add(wp); }
  const cowl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.03, 0.12), V.trimDark); cowl.position.set(0, ws0[1] + 0.005, ws0[0] + 0.02); cowl.rotation.x = -0.25; add(cowl);
  for (const sx of [-1, 1]) {
    const glass = [[-0.19, 1.14], [0.84, 1.14], [0.44, 1.63], [-0.19, 1.63]];
    sidePoly(glass.map(([z, y]) => [z + (z > 0.3 ? 0.03 : -0.03), y + (y > 1.4 ? 0.03 : -0.03)]), sx, 0.002, V.seal, 0.07);
    sidePoly(glass, sx, 0.006, V.glass, 0.06);
    sidePoly([[0.88, 1.13, 0.01], [1.14, 1.13, 0.02], [0.88, 1.37, 0.02]], sx, 0.004, V.seal); // the black sail ahead of the door glass
    // gaps: front door (shut line up the A-pillar), sliding door that steps round the rear arch
    gapPath([[0.87, 0.54], [0.88, 1.12], [1.22, 1.16], [0.5, 1.65]], sx);
    gapPath([[0.5, 1.65], [-0.25, 1.65], [-0.25, 0.42]], sx);
    gapPath([[-0.31, 0.42], [-0.31, 1.65], [-1.17, 1.65], [-1.17, 0.8], [-1.0, 0.64], [-0.93, 0.42]], sx);
    for (const [z, y] of [[-0.07, 0.99], ...S.handles]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.17), V.trimDark); h.position.set(sx * X(S.W / 2 + 0.016, y, z), y, z); add(h); }
    const mi = vanMirror(THREE, sx, V.trim); mi.scale.setScalar(0.85); mi.position.set(sx * X(S.W / 2, 1.22, 0.96), 1.22, 0.96); add(mi);
    const rep = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, 0.08), V.amberLens); rep.position.set(sx * X(S.W / 2 + 0.008, 0.86, 1.62), 0.86, 1.62); add(rep);
  }
  // nose: long slim headlights that sweep back over the wing corners, a black grille with two chrome bars, a big black bumper
  const frontZ = 2.17 + bs;
  for (const sx of [-1, 1]) {
    proj([[sx * 0.36, 0.84, 0.02], [sx * 0.8, 0.83, 0.03], [sx * 0.9, 0.9, 0.04], [sx * 0.86, 0.99, 0.03], [sx * 0.38, 0.94, 0.02]], 1, lampTex(THREE, canvasTex, 'headK3'));
  }
  proj([[-0.34, 0.81, 0.02], [0.34, 0.81, 0.02], [0.36, 0.95, 0.03], [-0.36, 0.95, 0.03]], 1, V.mesh(4, 1), 0.004);
  for (const y of [0.85, 0.9]) proj([[-0.33, y - 0.008, 0.004], [0.33, y - 0.008, 0.004], [0.33, y + 0.008, 0.004], [-0.33, y + 0.008, 0.004]], 1, K.chrome, 0.01);
  proj([[-0.06, 0.84, 0.03], [0.06, 0.84, 0.03], [0.06, 0.92, 0.03], [-0.06, 0.92, 0.03]], 1, K.chrome, 0.014); // a plain badge, no maker's diamond
  const bFace = S.zF + 0.04 + bs + 0.012;
  vanClad(THREE, T, S, 1, S.sill - 0.01, 0.755, 0.04, V.trim); // the black lower mask, moulded round the corners up to the lamps
  { const it = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.14), V.mesh(7, 1.2)); it.position.set(0, 0.42, bFace + 0.004); add(it); }
  for (const sx of [-1, 1]) {
    const rc = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), V.trimDark); rc.position.set(sx * 0.6, 0.46, bFace + 0.003); add(rc);
    const fg = lampUnit(THREE, 0.1, 0.06, 0.04, 0.04, V.lensClear, { bowls: [[0, 0.025]] }); fg.position.set(sx * 0.6, 0.46, bFace + 0.012); add(fg); }
  { const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.1), K.plate(opts.plate || 'SH-00-KI')); pf.position.set(0, 0.64, bFace + 0.006); add(pf); }
  // rear: asymmetric barn doors (60/40) with glass, tall tail lights wrapping round the corners, a black handle bar, black bumper
  const rearZ = -2.13 - bs;
  const rear = (w, h, x, y, mat, dz = 0, r = 0.05) => { const s = roundPoly(THREE, [[-w / 2, -h / 2, r], [w / 2, -h / 2, r], [w / 2, h / 2, r], [-w / 2, h / 2, r]]); const m = new THREE.Mesh(new THREE.ShapeGeometry(s, 5), mat); m.rotation.y = Math.PI; m.position.set(x, y, rearZ - dz); return add(m); };
  const rbox = (cx, cy, w, h, r) => [[cx - w / 2, cy - h / 2, r], [cx + w / 2, cy - h / 2, r], [cx + w / 2, cy + h / 2, r], [cx - w / 2, cy + h / 2, r]];
  const split = -0.14; // seen from behind the wide door is on the left
  proj(rbox(0.27, 1.4, 0.78, 0.44, 0.07), -1, V.seal, 0.004); proj(rbox(0.27, 1.4, 0.72, 0.38, 0.06), -1, V.glass, 0.008);
  proj(rbox(-0.44, 1.4, 0.5, 0.44, 0.07), -1, V.seal, 0.004); proj(rbox(-0.44, 1.4, 0.44, 0.38, 0.06), -1, V.glass, 0.008);
  rear(0.012, 1.24, split, 1.06, V.gap, 0.007, 0);
  rear(1.42, 0.01, 0, 0.46, V.gap, 0.007, 0);
  rear(1.24, 0.07, 0, 0.98, V.trimDark, 0.01, 0.03); // the wide black handle bar across both doors
  for (const sx of [-1, 1]) proj([[sx * 0.72, 0.82, 0.03], [sx * 0.9, 0.82, 0.03], [sx * 0.9, 1.27, 0.06], [sx * 0.72, 1.27, 0.04]], -1, lampTex(THREE, canvasTex, 'tail'));
  { const b3 = lampUnit(THREE, 0.26, 0.04, 0.03, 0.015, V.redLens); b3.rotation.y = Math.PI; b3.position.set(0, 1.7, rearZ + 0.03); add(b3); }
  vanClad(THREE, T, S, -1, S.sill - 0.01, 0.42, 0.04, V.trim);
  { const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.1), K.plate(opts.plate || 'SH-00-KI')); pb.rotation.y = Math.PI; pb.position.set(0, 0.8, rearZ - 0.008); add(pb); }
  { const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.09), badgeM(THREE, canvasTex, 'Kangoofie')); bd.rotation.y = Math.PI; bd.position.set(-0.42, 1.12, rearZ - 0.009); add(bd); }
  // roof: two shallow pressed channels following the roof's slight fall to the front, and Shooki's roof logo for the camera up top
  const roofAt = (z) => 1.77 - 0.1 * (z + 2.07) / 2.51 + bs, tilt = Math.atan(0.1 / 2.51);
  for (const x of [-0.42, 0.42]) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 1.8), white); ch.position.set(x, roofAt(-0.8) + 0.004, -0.8); ch.rotation.x = tilt; T.skin(add(ch)); }
  const sides = [-1, 1].map((sx) => cargoVinyl(THREE, canvasTex, T, S, sx, opts.livery || 'shooki'));
  const roofM = vinylM(THREE, liveryTex(canvasTex, opts.livery || 'shooki', 'roof'));
  { const rd = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.16), roofM); rd.rotation.order = 'YXZ'; rd.rotation.set(-Math.PI / 2 + tilt, 0, -Math.PI / 2); rd.position.set(0, roofAt(-0.85) + 0.02, -0.85); T.skin(add(rd)); }
  body.rotation.y = Math.PI / 2; // nose +x
  g.userData.paint = white; g.userData.livery = { sides, roof: roofM, id: opts.livery || 'shooki', toJSON: () => null };
  g.userData.half = 2.28; g.userData.width = S.W; g.userData.model = 'Kangoo';
  mergeVan(g, THREE, canvasTex);
  return g;
}
// swap the livery on every van inside a group ('zn' before the rebrand, 'eddys' after); Shooki's Kangoo keeps its own
export function setLivery(group, id, canvasTex) {
  group.traverse((o) => {
    const L = o.userData && o.userData.livery; if (!L || L.id === id || L.id === 'shooki') return;
    for (const s of L.sides) { const c = s.userData.cargo; s.material.map = cargoTex(canvasTex, id, c.key, c.cw, c.ch, c.keep); s.material.needsUpdate = true; }
    L.roof.map = liveryTex(canvasTex, id, 'roof'); L.roof.needsUpdate = true; L.id = id;
  });
}

// ---------------------------------------------------------------- street cars
// Kaasland's 80s/90s street cars, as side profiles (x forward, y up): body outline, side glass outline.
export const CAR_MODELS = [
  { n: 'Volvo 240', W: 1.75, r: 0.12, wr: 0.31, body: [[-2.3, 0.3], [2.3, 0.3], [2.35, 0.85], [1.1, 0.95], [0.6, 1.45], [-0.9, 1.45], [-1.5, 0.98], [-2.3, 0.95]], glass: [[1.05, 0.97], [0.58, 1.39], [-0.86, 1.39], [-1.42, 0.99]], lights: 'rect', rack: true, d: { ws: [3, 4], rw: [6, 5], hood: [2, 3], boot: [7, 6], grille: 'volvo' } },
  { n: 'Opel Kadett', W: 1.66, r: 0.16, wr: 0.3, body: [[-1.9, 0.3], [1.9, 0.3], [1.95, 0.8], [0.9, 0.92], [0.3, 1.42], [-1.6, 1.42], [-1.95, 0.95]], glass: [[0.85, 0.94], [0.3, 1.37], [-1.55, 1.37], [-1.86, 0.98]], lights: 'rect', d: { ws: [3, 4], rw: [6, 5], hood: [2, 3], grille: 'slats' } },
  { n: 'Kever', W: 1.55, r: 0.38, wr: 0.3, body: [[-1.95, 0.32], [1.95, 0.32], [2.0, 0.62], [1.4, 0.9], [0.5, 1.05], [0.1, 1.5], [-0.7, 1.55], [-1.6, 1.1], [-2.0, 0.7]], glass: [[0.45, 1.06], [0.13, 1.44], [-0.68, 1.49], [-1.15, 1.2]], lights: 'round', chromeHub: true, tum: 0.13, d: { ws: [4, 5], rw: [7, 6, 0.45, 0.85, 0.55], hood: [3, 4], lid: [8, 7, 0.3, 0.8], by: 0.58 } },
  { n: 'Lelijke Eend', W: 1.5, r: 0.3, wr: 0.3, body: [[-1.9, 0.4], [1.9, 0.4], [1.95, 0.75], [1.2, 0.95], [0.6, 1.0], [0.35, 1.55], [-0.9, 1.6], [-1.7, 1.1], [-1.95, 0.8]], glass: [[0.55, 1.04], [0.37, 1.5], [-0.85, 1.55], [-1.05, 1.08]], lights: 'round', fenders: true, tum: 0.12, d: { ws: [4, 5], rw: [7, 6, 0.45, 0.88, 0.65], hood: [2, 3], grille: 'eend', gw: 0.56, gh: 0.24, gy: 0.6 } },
  { n: 'Volvo 245', W: 1.75, r: 0.1, wr: 0.31, body: [[-2.4, 0.3], [2.35, 0.3], [2.4, 0.85], [1.2, 0.95], [0.7, 1.48], [-2.3, 1.5], [-2.4, 0.95]], glass: [[1.15, 0.98], [0.7, 1.43], [-2.2, 1.45], [-2.3, 1.0]], lights: 'rect', rack: true, d: { ws: [3, 4], rw: [6, 5, 0.1, 0.92], hood: [2, 3], grille: 'volvo' } },
  { n: 'Countach', W: 1.9, r: 0.06, wr: 0.32, body: [[-2.1, 0.25], [2.1, 0.25], [2.2, 0.5], [0.6, 0.82], [-0.2, 1.12], [-1.2, 1.08], [-2.1, 0.82]], glass: [[0.5, 0.86], [-0.18, 1.08], [-1.0, 1.05], [-1.3, 0.88]], lights: 'none', wing: true, tum: 0.17, d: { ws: [3, 4], rw: [6, 5, 0.4, 0.92, 0.75], louvre: true, hood: [2, 3], grille: 'intake', gw: 1.2, gh: 0.1, gy: 0.37 } },
  { n: 'VW T3', W: 1.85, r: 0.22, wr: 0.33, body: [[-2.25, 0.35], [2.25, 0.35], [2.3, 1.0], [2.15, 1.9], [-2.25, 1.92]], glass: [[2.24, 1.15], [2.12, 1.78], [1.3, 1.8], [1.3, 1.15]], glass2: [[1.1, 1.25], [1.1, 1.78], [-2.05, 1.8], [-2.05, 1.25]], lights: 'round', twoTone: true, tum: 0.05, d: { ws: [2, 3, 0.22, 0.86], rw: [0, 4, 0.57, 0.92, 0.8], grille: 'slats', gw: 0.9, gh: 0.13, gy: 0.58, by: 1.0, bz: -0.5 } },
  { n: 'Daf 33', W: 1.45, r: 0.2, wr: 0.28, body: [[-1.55, 0.3], [1.55, 0.3], [1.6, 0.75], [0.8, 0.85], [0.45, 1.35], [-1.25, 1.35], [-1.55, 0.85]], glass: [[0.75, 0.88], [0.45, 1.3], [-1.2, 1.3], [-1.46, 0.88]], lights: 'round', d: { ws: [3, 4], rw: [6, 5], hood: [2, 3], grille: 'slats', gw: 0.6, gh: 0.15 } },
];
// Shooki's Renault Kangoo: a small panel van, short sloping bonnet, tall boxy load space, windows only up front (not in the street-car pool)
export const KANGOO = { n: 'Kangoo', W: 1.8, r: 0.2, wr: 0.3, body: [[-2.0, 0.3], [2.0, 0.3], [2.06, 0.78], [1.45, 0.98], [0.78, 1.74], [-1.94, 1.8], [-2.02, 0.95]], glass: [[1.34, 1.0], [0.8, 1.66], [0.12, 1.68], [0.12, 1.0]], lights: 'rect' };
// (2026-12-09, Tristan: "the traffic is mostly the same vehicles, in the same colors") today's cars beside the 80s ones, in the same
// side-profile recipe (cheap: five draw calls each): a hatchback, a city car, an electric fastback, a hybrid taxi, a crossover and a
// bestelbus. Parody names. Picked for traffic by js/carmix.js, never by the random street-car pick above.
const roofSign = ({ box, K, top }) => { box(0.62, 0.17, 0.3, K.cream, -0.25, top + 0.1, 0); box(0.64, 0.05, 0.32, K.black, -0.25, top + 0.02, 0); }; // the taxi's light on the roof
export const MODERN_CARS = [
  { n: 'Kaaspolo', W: 1.76, r: 0.14, wr: 0.31, body: [[-2.0, 0.32], [2.0, 0.32], [2.05, 0.74], [1.05, 0.92], [0.2, 1.44], [-1.55, 1.46], [-2.02, 1.02]], glass: [[1.0, 0.95], [0.2, 1.38], [-1.5, 1.4], [-1.88, 1.0]], lights: 'rect', tum: 0.12, d: { ws: [3, 4], rw: [6, 5], hood: [2, 3], grille: 'slats', gw: 0.9, gh: 0.13 } },
  { n: 'Kaasje', W: 1.64, r: 0.2, wr: 0.28, body: [[-1.7, 0.3], [1.7, 0.3], [1.75, 0.72], [1.0, 0.9], [0.25, 1.46], [-1.45, 1.48], [-1.72, 1.0]], glass: [[0.95, 0.93], [0.26, 1.4], [-1.4, 1.42], [-1.6, 1.0]], lights: 'rect', tum: 0.12, d: { ws: [3, 4], rw: [6, 5], hood: [2, 3], grille: 'slats', gw: 0.7, gh: 0.12 } },
  { n: 'Kaasla Model K', W: 1.86, r: 0.12, wr: 0.34, body: [[-2.35, 0.3], [2.35, 0.3], [2.4, 0.62], [1.35, 0.84], [0.35, 1.42], [-0.7, 1.45], [-2.05, 1.02], [-2.38, 0.92]], glass: [[1.3, 0.87], [0.35, 1.37], [-0.7, 1.4], [-1.9, 1.02]], lights: 'none', tum: 0.15, d: { ws: [3, 4], rw: [6, 5], hood: [2, 3], boot: [7, 6] } },
  { n: 'Kaasius Taxi', W: 1.76, r: 0.14, wr: 0.31, body: [[-2.25, 0.32], [2.25, 0.32], [2.3, 0.68], [1.2, 0.9], [0.15, 1.5], [-1.0, 1.5], [-2.2, 1.12], [-2.3, 0.95]], glass: [[1.15, 0.93], [0.17, 1.44], [-1.0, 1.44], [-2.05, 1.08]], lights: 'rect', tum: 0.13, extra: roofSign, d: { ws: [3, 4], rw: [6, 5], hood: [2, 3], grille: 'intake', gw: 1.0, gh: 0.1, gy: 0.5 } },
  { n: 'Kaasguan', W: 1.86, r: 0.16, wr: 0.36, body: [[-2.25, 0.38], [2.25, 0.38], [2.3, 0.9], [1.25, 1.08], [0.45, 1.66], [-1.85, 1.7], [-2.25, 1.18]], glass: [[1.2, 1.1], [0.45, 1.6], [-1.8, 1.63], [-2.12, 1.18]], lights: 'rect', tum: 0.1, rack: true, d: { ws: [3, 4], rw: [6, 5, 0.1, 0.9], hood: [2, 3], grille: 'slats', gw: 1.0, gh: 0.2, gy: 0.8 } },
  { n: 'Kaasprinter', W: 2.0, r: 0.15, wr: 0.36, body: [[-2.9, 0.4], [2.7, 0.4], [2.8, 0.95], [2.2, 1.22], [1.55, 2.3], [1.3, 2.5], [-2.88, 2.55], [-2.95, 1.0]], glass: [[2.1, 1.25], [1.5, 2.2], [0.85, 2.2], [0.85, 1.25]], lights: 'rect', tum: 0.05, d: { ws: [3, 4], rw: [7, 6, 0.5, 0.85, 0.7], hood: [2, 3], grille: 'slats', gw: 1.0, gh: 0.2, gy: 0.8, by: 1.2 } },
];
const PLATE_TEXTS = ['KL-04-FR', 'NW-12-KS', '37-GVT-9', 'ZT-88-PJ', 'SPK-21-B', 'FR-1T-ES', 'KAA-5-LD', '06-BRD-2'];
const ACCENTS = [0xffffff, 0xffd23a, 0xff3fa4, 0x1a1a1a];

// the street cars' printed detail (Tristan 2026-11-26: real windows, doors, lights): one atlas, one material per THREE, so
// a car costs no extra draw call for its windscreen, rear window, lamp lenses, grille and badge
const CELL = {
  headR: [0, 0, 192, 84], headO: [192, 0, 96, 96], tail: [288, 0, 160, 80], tailO: [448, 0, 64, 96],
  volvo: [0, 96, 256, 80], slats: [256, 96, 256, 80], eend: [0, 176, 256, 96], intake: [256, 176, 256, 64], black: [264, 248, 24, 24],
  ws: [512, 0, 512, 256], rw: [512, 256, 512, 256],
};
const AH = 1024; // atlas height (the strip at y 640-768 is the side glass, below it the windscreen with prayer beads)
PLATE_TEXTS.forEach((_, i) => { CELL['plate' + i] = [(i % 4) * 256, 512 + (i >> 2) * 56, 256, 56]; }); CELL.glass = [4, 626, 24, 12]; CELL.side = [0, 640, 1024, 128]; CELL.wsB = [0, 768, 512, 256];
const BADGES = ['240 GL', 'Kadett', 'Kever', '2CV', '245 DL', 'Countach', 'T3', 'Daf 33'];
BADGES.forEach((_, i) => { CELL['badge' + i] = [(i % 2) * 256, 288 + (i >> 1) * 56, 256, 56]; });
function cellUV(geo, cell, flip) {
  const [x, y, w, h] = CELL[cell], uv = geo.attributes.uv, m = 2;
  for (let i = 0; i < uv.count; i++) { const u = flip ? 1 - uv.getX(i) : uv.getX(i), v = uv.getY(i); uv.setXY(i, (x + m + u * (w - 2 * m)) / 1024, 1 - (y + m + (1 - v) * (h - 2 * m)) / AH); }
  return geo;
}
function carKit(THREE, canvasTex) {
  if (K.car) return K.car;
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
  const chrome = (c, x0, y0, x1, y1) => { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#9aa2ac'); g.addColorStop(0.55, '#e4e8ee'); g.addColorStop(1, '#6a727c'); return g; };
  const map = canvasTex(1024, AH, (c) => {
    c.clearRect(0, 0, 1024, AH);
    c.fillStyle = '#0c1218'; c.fillRect(0, 624, 32, 16); // side glass
    PLATE_TEXTS.forEach((text, i) => { const [x, y] = CELL['plate' + i]; c.save(); c.translate(x, y); c.fillStyle = '#f4c81c'; c.fillRect(0, 0, 256, 56); c.fillStyle = '#1a3a9a'; c.fillRect(0, 0, 26, 56); c.fillStyle = '#ffd84a'; c.font = '700 13px Arial'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText('KL', 13, 46); c.strokeStyle = '#111'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, 253, 53); c.fillStyle = '#111'; c.font = '900 40px "Arial Black", Arial'; c.fillText(text, 141, 44, 220); c.restore(); });
    const cell = (k, fn) => { const [x, y, w, h] = CELL[k]; c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, w, h); c.clip(); fn(w, h); c.restore(); };
    // rectangular headlight: chrome bezel, fluted lens, a bright bulb behind it
    cell('headR', (w, h) => { c.fillStyle = chrome(c, 0, 0, 0, h); rr(c, 0, 0, w, h, 10); c.fill(); const g = c.createRadialGradient(w * 0.5, h * 0.5, 4, w * 0.5, h * 0.5, w * 0.55); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#f2f6fa'); g.addColorStop(1, '#a8b6c4'); c.fillStyle = g; rr(c, 8, 8, w - 16, h - 16, 6); c.fill();
      c.strokeStyle = 'rgba(40,60,80,.22)'; c.lineWidth = 1.5; for (let x = 14; x < w - 10; x += 7) { c.beginPath(); c.moveTo(x, 9); c.lineTo(x, h - 9); c.stroke(); } c.strokeStyle = 'rgba(40,60,80,.3)'; c.beginPath(); c.moveTo(9, h / 2); c.lineTo(w - 9, h / 2); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(w / 2, h / 2, 16, 12, 0, 0, 7); c.fill(); c.strokeStyle = '#3a4048'; c.lineWidth = 2; rr(c, 8, 8, w - 16, h - 16, 6); c.stroke(); });
    // round headlight: chrome ring, lens with flutes, the bulb shield in the middle
    cell('headO', (w, h) => { c.fillStyle = chrome(c, 0, 0, w, h); c.beginPath(); c.arc(48, 48, 46, 0, 7); c.fill(); const g = c.createRadialGradient(48, 48, 3, 48, 48, 40); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, '#f0f4f8'); g.addColorStop(1, '#9fb0c0'); c.fillStyle = g; c.beginPath(); c.arc(48, 48, 38, 0, 7); c.fill();
      c.save(); c.beginPath(); c.arc(48, 48, 37, 0, 7); c.clip(); c.strokeStyle = 'rgba(40,60,80,.24)'; c.lineWidth = 1.5; for (let x = 12; x < 90; x += 6) { c.beginPath(); c.moveTo(x, 8); c.lineTo(x, 88); c.stroke(); } c.restore();
      c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(48, 48, 11, 0, 7); c.fill(); c.strokeStyle = '#3a4048'; c.lineWidth = 2; c.beginPath(); c.arc(48, 48, 38, 0, 7); c.stroke(); });
    // tail lamp cluster: amber indicator, red tail and brake, white reversing light, a ribbed lens over all of it
    cell('tail', (w, h) => { c.fillStyle = '#0c0c0d'; rr(c, 0, 0, w, h, 8); c.fill(); const seg = (x0, x1, a, b) => { const g = c.createLinearGradient(0, 4, 0, h - 4); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x0, 5, x1 - x0, h - 10); };
      seg(5, 54, '#ffae2a', '#e07008'); seg(57, 122, '#f01a22', '#a00810'); seg(125, w - 5, '#f4f4f6', '#c4c8cc'); c.fillStyle = '#7a060c'; c.fillRect(57, h / 2 - 1, 65, 3);
      c.strokeStyle = 'rgba(0,0,0,.2)'; c.lineWidth = 1; for (let y = 9; y < h - 5; y += 5) { c.beginPath(); c.moveTo(5, y); c.lineTo(w - 5, y); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(8, 8, w - 16, 5); });
    cell('tailO', (w, h) => { c.fillStyle = chrome(c, 0, 0, w, h); c.beginPath(); c.ellipse(32, 48, 31, 47, 0, 0, 7); c.fill(); c.save(); c.beginPath(); c.ellipse(32, 48, 26, 42, 0, 0, 7); c.clip(); c.fillStyle = '#d8141c'; c.fillRect(0, 0, w, 60); c.fillStyle = '#f59a1a'; c.fillRect(0, 60, w, 40); c.fillStyle = '#5a0408'; c.fillRect(0, 58, w, 3);
      c.strokeStyle = 'rgba(0,0,0,.2)'; for (let y = 8; y < h; y += 5) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.ellipse(24, 24, 8, 12, 0, 0, 7); c.fill(); c.restore(); });
    // grilles: the Volvo's upright slats with the diagonal bar, plain black slats, the 2CV's chevrons, a louvred intake
    cell('volvo', (w, h) => { c.fillStyle = chrome(c, 0, 0, 0, h); c.fillRect(0, 0, w, h); c.fillStyle = '#08090a'; c.fillRect(7, 7, w - 14, h - 14); c.fillStyle = '#8a929c'; for (let x = 14; x < w - 8; x += 9) c.fillRect(x, 8, 3, h - 16);
      c.strokeStyle = chrome(c, 0, 0, w, 0); c.lineWidth = 7; c.beginPath(); c.moveTo(8, h - 9); c.lineTo(w - 8, 9); c.stroke(); c.fillStyle = '#1a3a8a'; c.beginPath(); c.arc(w / 2, h / 2, 15, 0, 7); c.fill(); c.strokeStyle = '#e8ecf0'; c.lineWidth = 3; c.stroke(); });
    cell('slats', (w, h) => { c.fillStyle = '#0a0b0c'; rr(c, 0, 0, w, h, 8); c.fill(); c.fillStyle = '#34373c'; for (let y = 9; y < h - 6; y += 10) c.fillRect(8, y, w - 16, 4); c.strokeStyle = chrome(c, 0, 0, 0, h); c.lineWidth = 3; rr(c, 2, 2, w - 4, h - 4, 7); c.stroke();
      c.fillStyle = chrome(c, 0, h * 0.3, 0, h * 0.7); c.beginPath(); c.ellipse(w / 2, h / 2, 20, 14, 0, 0, 7); c.fill(); c.fillStyle = '#c8102e'; c.beginPath(); c.ellipse(w / 2, h / 2, 13, 8, 0, 0, 7); c.fill(); });
    cell('eend', (w, h) => { c.fillStyle = chrome(c, 0, 0, 0, h); rr(c, 0, 0, w, h, 26); c.fill(); c.fillStyle = '#0a0b0c'; rr(c, 8, 8, w - 16, h - 16, 20); c.fill(); c.strokeStyle = '#b8c0c8'; c.lineWidth = 4; for (let y = 22; y < h - 4; y += 13) { c.beginPath(); c.moveTo(14, y); c.lineTo(w / 2, y - 9); c.lineTo(w - 14, y); c.stroke(); } });
    cell('intake', (w, h) => { c.fillStyle = '#08090a'; c.fillRect(0, 0, w, h); c.fillStyle = '#2c2f33'; for (let y = 5; y < h; y += 9) c.fillRect(4, y, w - 8, 3); });
    c.fillStyle = '#060607'; c.fillRect(260, 244, 32, 32);
    // chrome script badges for the boot lid
    BADGES.forEach((t, i) => cell('badge' + i, (w, h) => { c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 700 40px "Brush Script MT", "Segoe Script", Georgia, serif'; c.lineWidth = 5; c.strokeStyle = '#22262c'; c.strokeText(t, w / 2, h / 2 + 2, w - 16); c.fillStyle = chrome(c, 0, 10, 0, h - 10); c.fillText(t, w / 2, h / 2 + 2, w - 16); }));
    // the windscreen, as you see it from the front: black edge, the sky in the glass, the cabin behind it (driver on the left
    // of the car, so on the right here), mirror and the wipers at rest
    const pane = (k, fn) => cell(k, (w, h) => { c.fillStyle = '#050607'; rr(c, 0, 0, w, h, 26); c.fill(); c.save(); rr(c, 12, 12, w - 24, h - 24, 18); c.clip();
      const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5f7f9c'); g.addColorStop(0.3, '#22364a'); g.addColorStop(0.7, '#0c141c'); g.addColorStop(1, '#10161c'); c.fillStyle = g; c.fillRect(0, 0, w, h); fn(w, h);
      c.fillStyle = 'rgba(255,255,255,.1)'; for (const [x, ww] of [[w * 0.12, 60], [w * 0.3, 22], [w * 0.7, 40]]) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + ww, h); c.lineTo(x + ww + 110, 0); c.lineTo(x + 110, 0); c.closePath(); c.fill(); } c.restore(); });
    const seat = (x, y, s) => { c.fillStyle = '#4a4e58'; rr(c, x - 44 * s, y, 88 * s, 150 * s, 16 * s); c.fill(); c.fillStyle = '#5c616c'; rr(c, x - 26 * s, y - 40 * s, 52 * s, 34 * s, 9 * s); c.fill(); c.fillStyle = '#1c1e21'; c.fillRect(x - 5 * s, y - 8 * s, 10 * s, 10 * s); };
    const wsIn = (w, h) => { seat(w * 0.3, 118, 1); seat(w * 0.7, 118, 1); c.fillStyle = '#1c1f23'; c.fillRect(0, h - 62, w, 62); c.fillStyle = '#3a3e46'; c.fillRect(0, h - 62, w, 5);
      c.strokeStyle = '#0c0d0f'; c.lineWidth = 11; c.beginPath(); c.ellipse(w * 0.7, h - 70, 52, 40, 0, 0, 7); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(w * 0.7 - 50, h - 66); c.lineTo(w * 0.7 + 50, h - 66); c.stroke();
      c.fillStyle = '#0a0b0c'; rr(c, w / 2 - 34, 14, 68, 22, 5); c.fill(); c.fillStyle = '#4a6880'; c.fillRect(w / 2 - 29, 18, 58, 13);
      c.strokeStyle = '#030303'; c.lineWidth = 6; c.lineCap = 'round'; for (const x of [w * 0.08, w * 0.5]) { c.beginPath(); c.moveTo(x, h - 16); c.lineTo(x + 170, h - 30); c.stroke(); } };
    pane('ws', wsIn);
    // (2026-12-06) the same windscreen with prayer beads hanging from the mirror (De Zandwijk's cars, makeLoftCar)
    pane('wsB', (w, h) => { wsIn(w, h); const bx = w / 2 + 6, by = 36; c.strokeStyle = 'rgba(20,16,12,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by + 10); c.stroke();
      for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2, x = bx + Math.sin(a) * 15, y = by + 52 - Math.cos(a) * 42; c.fillStyle = k % 11 === 0 ? '#e8c46a' : '#8a4a22'; c.beginPath(); c.arc(x, y, k % 11 === 0 ? 4.6 : 3.6, 0, 7); c.fill(); c.fillStyle = 'rgba(255,230,190,.55)'; c.beginPath(); c.arc(x - 1, y - 1, 1.2, 0, 7); c.fill(); }
      c.fillStyle = '#e8c46a'; c.beginPath(); c.arc(bx, by + 99, 4.6, 0, 7); c.fill(); c.strokeStyle = '#2f6a4a'; c.lineWidth = 2; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(bx, by + 103); c.lineTo(bx + k * 2.4, by + 124); c.stroke(); } }); // a gold bead and a green tassel at the bottom
    // side glass (Tristan's "dark side windows", 2026-12-05): tinted glass with the sky and the street in it, a light
    // diagonal sheen, and the cabin showing through: seat backs and headrests, the steering wheel rim. u runs tail → nose.
    cell('side', (w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#9fb8cc'); g.addColorStop(0.18, '#6f8ca4'); g.addColorStop(0.5, '#34495c'); g.addColorStop(0.8, '#1f2c38'); g.addColorStop(1, '#26333e'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(14,20,26,.55)'; c.fillRect(0, h * 0.84, w, h * 0.16); // the door card and dash line under the glass
      const rest = (x, s) => { c.fillStyle = 'rgba(22,28,34,.72)'; rr(c, x - 46 * s, h * 0.6, 92 * s, h * 0.5, 14 * s); c.fill(); rr(c, x - 26 * s, h * 0.3, 52 * s, h * 0.26, 10 * s); c.fill(); c.fillRect(x - 4 * s, h * 0.5, 8 * s, h * 0.12); };
      rest(w * 0.22, 1.05); rest(w * 0.58, 1); rest(w * 0.58 - 36, 0.55); // back seat, front seat, the passenger's headrest beyond it
      c.strokeStyle = 'rgba(16,20,24,.7)'; c.lineWidth = 7; c.beginPath(); c.ellipse(w * 0.8, h * 0.8, 16, 30, 0, 0, 7); c.stroke(); // steering wheel rim, edge on
      c.fillStyle = 'rgba(255,255,255,.16)'; for (const [x, ww] of [[w * 0.08, 70], [w * 0.36, 26], [w * 0.47, 90], [w * 0.83, 40]]) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + ww, h); c.lineTo(x + ww + 60, 0); c.lineTo(x + 60, 0); c.closePath(); c.fill(); }
      c.fillStyle = 'rgba(230,240,250,.22)'; c.fillRect(0, 0, w, 6); });
    pane('rw', (w, h) => { seat(w * 0.3, 150, 0.8); seat(w * 0.7, 150, 0.8); c.fillStyle = '#1a1c20'; c.fillRect(0, h - 44, w, 44); c.strokeStyle = 'rgba(190,110,60,.5)'; c.lineWidth = 1.6; for (let y = 34; y < h - 46; y += 15) { c.beginPath(); c.moveTo(22, y); c.lineTo(w - 22, y); c.stroke(); } });
  });
  // what glows: the lamp lenses, a little
  const src = map.image, glow = canvasTex(1024, AH, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 1024, AH); for (const [k, a] of [['headR', 0.75], ['headO', 0.75], ['tail', 0.42], ['tailO', 0.42]]) { const [x, y, w, h] = CELL[k]; c.globalAlpha = a; c.drawImage(src, x, y, w, h, x, y, w, h); } c.globalAlpha = 1; });
  K.car = { trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.1 }), metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.95 }),
    m: new THREE.MeshPhysicalMaterial({ map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.16, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) };
  return K.car;
}

// a street car is five draw calls (shared by makeCar and makeLoftCar)
function fiveCalls(THREE, canvasTex, g, pm, blob, pt) { // a street car is five draw calls: paint, trim, bright metal, the printed atlas and its shadow blob. Every plain part is
    // recoloured per vertex into the shared trim or metal material; side glass and the plates move onto the atlas.
    const CK = carKit(THREE, canvasTex), col = new THREE.Color(), pi = PLATE_TEXTS.indexOf(pt), plateM = K.plate(pt);
    const tint = (me, mat) => { const geo = me.geometry = me.geometry.clone(), n = geo.attributes.position.count, a = new Float32Array(n * 3); col.copy(me.material.color); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b; } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); me.material = mat; };
    g.traverse((me) => { if (!me.isMesh || me === blob) return; const m = me.material;
      if (m === pm || m === CK.m || m.transparent || (m.map && m !== plateM)) return;
      if (m === plateM) { if (pi >= 0) { me.geometry = cellUV(me.geometry.clone(), 'plate' + pi); me.material = CK.m; } return; }
      if (m === K.glass && me.userData.side) { // side glass: projected flat onto the printed side-window strip of the atlas
        const geo = me.geometry = me.geometry.clone(), p = geo.attributes.position; geo.computeBoundingBox(); const bb = geo.boundingBox, [cx, cy, cw, ch] = CELL.side, sx = bb.max.x - bb.min.x || 1, sy = bb.max.y - bb.min.y || 1, uv = new Float32Array(p.count * 2);
        for (let i = 0; i < p.count; i++) { uv[i * 2] = (cx + 3 + (p.getX(i) - bb.min.x) / sx * (cw - 6)) / 1024; uv[i * 2 + 1] = 1 - (cy + 3 + (1 - (p.getY(i) - bb.min.y) / sy) * (ch - 6)) / AH; }
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); me.material = CK.m; return; }
      if (m === K.glass) { const geo = me.geometry = me.geometry.clone(), uv = geo.attributes.uv, [cx, cy, cw, ch] = CELL.glass; if (uv) { for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + cw / 2) / 1024, 1 - (cy + ch / 2) / AH); me.material = CK.m; } return; }
      if (!m.color) return;
      tint(me, m.metalness > 0.6 ? CK.metal : CK.trim); });
  }

// every street car is tracked for its engine noise (js/enginesound.js): the type comes from the model's name
export function makeCar(THREE, canvasTex, opts = {}) { const g = makeCar0(THREE, canvasTex, opts); return trackEngine(g, g.userData.eng || engineFor(g.userData.model)); }
function makeCar0(THREE, canvasTex, opts = {}) {
  if (opts.profile === KANGOO) return makeKangoo(THREE, canvasTex, opts); // Shooki's Kangoo has its own detailed van model
  kit(THREE, canvasTex);
  const rand = opts.rand || Math.random;
  const M = opts.profile || CAR_MODELS[opts.model >= 0 ? opts.model : Math.floor(rand() * CAR_MODELS.length)];
  if (M.loft) return makeLoftCar(THREE, canvasTex, M, opts); // the remodelled fancy cars: a lofted body, not an extruded profile
  const g = new THREE.Group(), pm = opts.lampas ? paintM(THREE, 0xff7a1a).clone() : paintM(THREE, opts.paint ?? 0xb8b2a2); // Lampas get their own paint (it turns black when wrecked)
  const box = (w, h, d, m, x, y, z, shadow) => boxIn(THREE, g, w, h, d, m, x, y, z, shadow);
  const ext = (pts, r, depth, m, bevel, y = 0) => {
    const geo = new THREE.ExtrudeGeometry(roundShape(THREE, pts, r), { depth, bevelEnabled: !!bevel, bevelThickness: 0.07, bevelSize: 0.06, bevelSegments: 4, curveSegments: M.fancy ? 12 : 8 });
    geo.translate(0, y, -depth / 2); const me = new THREE.Mesh(geo, m); me.castShadow = true; me.receiveShadow = true; g.add(me); return me;
  };
  const xs = M.body.map((p) => p[0]), L = Math.max(...xs), Lb = -Math.min(...xs), top = Math.max(...M.body.map((p) => p[1]));
  ext(M.body, M.r, M.W - 0.14, pm, true);
  // side glass sits in a black rubber band (a slightly bigger, darker copy behind it)
  ext(M.glass, 0.05, M.W + 0.025, K.rubber);
  const glassOf = (pts) => { const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length, cy = pts.reduce((a, p) => a + p[1], 0) / pts.length; return pts.map(([x, y]) => [cx + (x - cx) * 0.94, cy + (y - cy) * 0.9]); };
  if (M.fancy) ext(glassOf(M.glass), 0.04, M.W + 0.04, K.glass); // privacy glass: plain dark, nothing showing through
  else ext(glassOf(M.glass), 0.04, M.W + 0.04, K.glass).userData.side = true;
  if (M.glass2) { ext(M.glass2, 0.05, M.W + 0.025, K.rubber); ext(glassOf(M.glass2), 0.04, M.W + 0.04, K.glass).userData.side = true; }
  // B-pillar in body colour through the middle of the side glass
  const gx = M.glass.map((p) => p[0]), gy = M.glass.map((p) => p[1]), gMid = (Math.max(...gx) + Math.min(...gx)) / 2, gLow = Math.min(...gy), gTop = Math.max(...gy);
  if (!M.twoTone) box(0.1, gTop - gLow, M.W + 0.05, pm, gMid, (gTop + gLow) / 2, 0);
  // two-tone lower half or a black sill, an accent stripe on some
  /* (M.fancy, js/shoarma.js: a clean new car, no stripes, body-colour bumpers, its own extras) */ if (M.twoTone || (!M.fancy && rand() < 0.2)) { const lo = M.body.map(([px, py]) => [px, Math.min(py, 0.75)]); ext(lo, M.r * 0.6, M.W - 0.1, M.twoTone ? K.cream : K.black, false).position.y = 0.001; }
  else box(L + Lb - 1.0, 0.12, M.W + 0.04, K.black, (L - Lb) / 2, 0.38, 0);
  if (!M.fancy && rand() < 0.35) box(L + Lb - 0.7, 0.06, M.W + 0.13, new THREE.MeshStandardMaterial({ color: ACCENTS[Math.floor(rand() * 4)], roughness: 0.4 }), (L - Lb) / 2, 0.72, 0);
  // panel gaps for the doors and handles
  for (const s of [1, -1]) {
    const zs = s * (M.W / 2 + 0.01);
    for (const x of [Math.max(...gx) + 0.05, gMid, Math.min(...gx) + (M.glass2 ? 0 : 0.05)]) { const gap = new THREE.Mesh(new THREE.PlaneGeometry(0.014, gLow - 0.38), K.black); gap.position.set(x, (gLow + 0.38) / 2, zs); if (s < 0) gap.rotation.y = Math.PI; g.add(gap); }
    for (const x of [gMid - 0.15, Math.min(...gx) + 0.25]) box(0.16, 0.035, 0.03, K.chrome, x, gLow - 0.08, s * (M.W / 2 + 0.005));
    box(0.12, 0.1, 0.16, K.black, Math.max(...gx) - 0.08, gLow + 0.05, s * (M.W / 2 + 0.08)); box(0.012, 0.075, 0.125, K.chrome, Math.max(...gx) - 0.145, gLow + 0.05, s * (M.W / 2 + 0.08)); // mirror, and its glass
    box(0.07, 0.03, 0.02, K.amber, Math.min(L - 0.3, Math.max(...gx) + 0.42), gLow - 0.2, s * (M.W / 2 + 0.004)); // the repeater on the front wing
    if (s > 0 && M.d) { const f = new THREE.Mesh(cellUV(new THREE.RingGeometry(0.07, 0.082, 18), 'black'), carKit(THREE, canvasTex).m); f.position.set(-Lb + 0.5, gLow - 0.2, zs); g.add(f); } // the filler flap
  }
  // ---- real windows, lamps, grille and shut lines, printed from the car atlas (carKit) and laid on the body's own faces
  const C = carKit(THREE, canvasTex), cen = [(L - Lb) / 2, 0.8], nB = M.body.length;
  // a quad lying on the body edge i → j (i the lower or front end), between t0 and t1 of its length, lifted off the skin
  const bz = 0.06; // how far the body's rounded edge stands off its profile
  const slab = (i, j, t0, t1, wB, wT, cell, zc = 0, flip = false, lift = bz + 0.004) => {
    const a = M.body[i], b = M.body[j], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
    let nx = uy, ny = -ux; if (nx * ((a[0] + b[0]) / 2 - cen[0]) + ny * ((a[1] + b[1]) / 2 - cen[1]) < 0) { nx = -nx; ny = -ny; }
    const h = len * (t1 - t0), tm = (t0 + t1) / 2, geo = new THREE.PlaneGeometry(1, 1), p = geo.attributes.position;
    for (let k = 0; k < 4; k++) p.setXYZ(k, p.getX(k) * (p.getY(k) > 0 ? wT : wB), p.getY(k) * h, 0);
    cellUV(geo, cell, flip);
    const me = new THREE.Mesh(geo, C.m);
    me.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, ux * ny - uy * nx), new THREE.Vector3(ux, uy, 0), new THREE.Vector3(nx, ny, 0)));
    me.position.set(a[0] + dx * tm + nx * lift, a[1] + dy * tm + ny * lift, zc); g.add(me); return me;
  };
  const face = (cell, w, h, x, y, z, dir, flip) => { const me = new THREE.Mesh(cellUV(new THREE.PlaneGeometry(w, h), cell, flip), C.m); me.rotation.y = dir * Math.PI / 2; me.position.set(x, y, z); g.add(me); return me; };
  const edgeX = (a, b, y) => a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, (y - a[1]) / ((b[1] - a[1]) || 1)));
  const noseX = (y) => edgeX(M.body[1], M.body[2], y) + bz + 0.002, tailX = (y) => edgeX(M.body[0], M.body[nB - 1], y) - bz - 0.002;
  const D = M.d;
  if (D) {
    const soft = M.r > 0.25, gw = M.W - 0.3;
    { const [i, j, t0 = soft ? 0.2 : 0.1, t1 = soft ? 0.84 : 0.93] = D.ws; slab(i, j, t0, t1, gw, gw, 'ws'); }
    { const [i, j, t0 = soft ? 0.3 : 0.12, t1 = 0.9, k = 1] = D.rw; slab(i, j, t0, t1, gw * k, gw * k, D.louvre ? 'intake' : 'rw'); }
    // bonnet and boot: the shut lines down both sides and across the front
    for (const e of [D.hood, D.boot]) if (e) { const [i, j] = e, len = Math.hypot(M.body[j][0] - M.body[i][0], M.body[j][1] - M.body[i][1]);
      for (const s of [1, -1]) slab(i, j, 0.1, 0.96, 0.016, 0.016, 'black', s * (M.W / 2 - 0.2));
      slab(i, j, 0.1, 0.1 + 0.016 / len, M.W - 0.4, M.W - 0.4, 'black'); }
    if (D.lid) { const [i, j, t0, t1] = D.lid; slab(i, j, t0, t1, 0.7, 0.6, 'intake'); } // the Kever's engine lid louvres
    // the nose
    const gy = D.gy || 0.7;
    if (D.grille) face(D.grille, D.gw || M.W - 1.1, D.gh || 0.2, noseX(gy) + 0.004, gy, 0, 1);
    if (M.n === 'VW T3') { const em = cylIn(THREE, 0.15, 0.15, 0.03, K.chrome, 20); em.rotation.z = Math.PI / 2; em.position.set(noseX(0.9) - 0.04, 0.9, 0); g.add(em); }
    if (M.n === 'Kever') box(0.05, 0.03, 0.2, K.chrome, 1.72, 0.79, 0);
    // the tail: the model's name in chrome script, an exhaust under the bumper
    const bi = CAR_MODELS.indexOf(M); if (bi >= 0) face('badge' + bi, 0.36, 0.08, tailX(D.by || 0.72) - 0.006, D.by || 0.72, D.bz ?? 0, -1);
    { const ex = cylIn(THREE, 0.035, 0.035, 0.26, K.steel, 10); ex.rotation.z = Math.PI / 2; ex.position.set(-Lb + 0.02, 0.27, -M.W / 2 + 0.42); g.add(ex); }
  }
  if (M.lights === 'rect') box(Math.max(...gx) - Math.min(...gx) + 0.14, 0.024, M.W + 0.03, K.chrome, gMid, gLow - 0.014, 0); // chrome along the beltline
  // bumpers (chrome or black, rounded), lights with lenses, indicators, plates
  const bumpM = M.n === 'Countach' || M.fancy ? pm : M.n === 'Kangoo' ? K.black : rand() < 0.55 ? K.chrome : K.black;
  if (!M.fancy) for (const [x, d] of [[L + 0.04, 1], [-Lb - 0.04, -1]]) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, M.W - 0.12, 3, 8), bumpM); b.rotation.x = Math.PI / 2; b.position.set(x, 0.42, 0); b.castShadow = true; g.add(b); }
  for (const sd of [1, -1]) {
    if (M.fancy && M.lights !== 'round') continue; // (slim LED lamps come with the model's extras)
    if (M.lights === 'round') { const l = cylIn(THREE, 0.11, 0.11, 0.06, K.chrome, 14); l.rotation.z = Math.PI / 2; l.position.set(L - 0.01, 0.72, sd * (M.W / 2 - 0.28)); g.add(l); face('headO', 0.21, 0.21, L + 0.024, 0.72, sd * (M.W / 2 - 0.28), 1); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.018, 6, 16), K.chrome); rim.rotation.y = Math.PI / 2; rim.position.set(L + 0.02, 0.72, sd * (M.W / 2 - 0.28)); g.add(rim); }
    else if (M.lights === 'rect') { box(0.06, 0.2, 0.44, K.chrome, noseX(0.7) - 0.022, 0.7, sd * (M.W / 2 - 0.32)); face('headR', 0.42, 0.18, noseX(0.7) + 0.012, 0.7, sd * (M.W / 2 - 0.32), 1); }
    else box(0.04, 0.05, 0.4, K.lens, L - 0.1, 0.52, sd * (M.W / 2 - 0.3));
    box(0.05, 0.08, 0.12, K.amber, L + 0.02, 0.56, sd * (M.W / 2 - 0.12));
    if (M.lights === 'round') { box(0.06, 0.22, 0.15, K.black, tailX(0.72) + 0.022, 0.72, sd * (M.W / 2 - 0.26)); face('tailO', 0.14, 0.21, tailX(0.72) - 0.012, 0.72, sd * (M.W / 2 - 0.26), -1); }
    else { box(0.06, 0.18, 0.36, K.black, tailX(0.72) + 0.022, 0.72, sd * (M.W / 2 - 0.3)); face('tail', 0.34, 0.16, tailX(0.72) - 0.012, 0.72, sd * (M.W / 2 - 0.3), -1, sd > 0); }
  }
  const pt = opts.plate || PLATE_TEXTS[Math.floor(rand() * PLATE_TEXTS.length)];
  { const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.1), K.plate(pt)); pf.rotation.y = Math.PI / 2; pf.position.set(L + 0.13, 0.42, 0); g.add(pf); }
  { const pb = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.1), K.plate(pt)); pb.rotation.y = -Math.PI / 2; pb.position.set(-Lb - 0.13, 0.42, 0); g.add(pb); }
  if (M.rack && rand() < 0.6) { for (const zz of [-0.55, 0.55]) box(1.6, 0.05, 0.05, K.black, -0.3, top + 0.12, zz); if (rand() < 0.5) box(1.2, 0.35, 0.9, new THREE.MeshStandardMaterial({ color: [0x2a5aa0, 0xd84a2a, 0xf2e8c8][Math.floor(rand() * 3)], roughness: 0.6 }), -0.3, top + 0.32, 0, true); }
  if (M.n === 'Kangoo') { // a black grille band between swept-back headlights, a grey lower intake, a black rubbing strip down the sides
    box(0.06, 0.15, 0.78, K.black, L + 0.0, 0.7, 0); box(0.04, 0.1, 0.16, K.chrome, L + 0.035, 0.7, 0);
    for (const sd of [1, -1]) box(0.3, 0.2, 0.36, K.lens, L - 0.12, 0.74, sd * (M.W / 2 - 0.3));
    box(0.05, 0.14, 0.9, K.black, L + 0.08, 0.5, 0); box(L + Lb - 0.9, 0.1, M.W + 0.05, K.black, (L - Lb) / 2 - 0.1, 0.62, 0);
  }
  const liv = opts.livery || (!opts.lampas && !opts.profile && (M.n === 'VW T3' || M.n === 'Volvo 245') && rand() < 0.45 ? 'biz' + Math.floor(rand() * BIZ.length) : null);
  if (liv) {
    const glassAll = [...M.glass, ...(M.glass2 || [])], panelVan = !M.glass2 && Math.min(...M.glass.map((p) => p[0])) > -0.5;
    const x0 = -Lb + (panelVan ? 0.14 : 0.35), x1 = panelVan ? Math.min(...M.glass.map((p) => p[0])) - 0.08 : L - 0.65;
    const y0 = panelVan ? 0.66 : 0.5, y1 = panelVan ? top - 0.12 : Math.min(...glassAll.map((p) => p[1])) - 0.04;
    const pw = x1 - x0, ph = Math.min(y1 - y0, pw / 3.4), vm = vinylM(THREE, liveryTex(canvasTex, liv));
    for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), vm); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, s * (M.W / 2 + 0.012)); if (s < 0) q.rotation.y = Math.PI; g.add(q); }
  }
  { // roof detail, the side the street camera sees most: rain gutters, a sunroof on some, an aerial on others
    const roofX = M.body.filter((p) => p[1] > top - 0.06).map((p) => p[0]), rx0 = Math.min(...roofX), rx1 = Math.max(...roofX), rl = rx1 - rx0;
    if (rl > 0.5 && M.n !== 'Countach' && !opts.lampas && !M.fancy) {
      for (const s of [1, -1]) box(rl, 0.03, 0.035, K.black, (rx0 + rx1) / 2, top + 0.012, s * (M.W / 2 - 0.1), false);
      const r2 = rand();
      if (r2 < 0.3 && rl > 1.1) { box(Math.min(0.7, rl * 0.45), 0.02, Math.min(0.62, M.W * 0.42), K.glass, rx0 + rl * 0.62, top + 0.012, 0, false); box(Math.min(0.76, rl * 0.48), 0.012, Math.min(0.68, M.W * 0.46), K.black, rx0 + rl * 0.62, top + 0.006, 0, false); }
      else if (r2 < 0.6) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.01, 0.55, 4), K.black); a.position.set(rx0 + 0.15, top + 0.27, M.W / 2 - 0.25); a.rotation.z = 0.35; g.add(a); }
    }
  }
  if (M.extra) M.extra({ THREE, g, box, K, pm, L: L + bz - 0.06, Lb: Lb + bz - 0.06, top: top + bz - 0.06, W: M.W, gLow, gTop, gMid, noseX, tailX, face, cyl: (rt, rb, h, m, seg, x, y, z, axis) => { const c = cylIn(THREE, rt, rb, h, m, seg); if (axis === 'x') c.rotation.z = Math.PI / 2; else if (axis === 'z') c.rotation.x = Math.PI / 2; c.position.set(x, y, z); g.add(c); return c; } }); // model extras, merged with the rest below
  if (M.wing) { box(0.5, 0.06, M.W, pm, -Lb + 0.25, 1.1, 0); for (const zz of [-0.7, 0.7]) box(0.08, 0.25, 0.06, pm, -Lb + 0.25, 0.97, zz); }
  if (opts.lampas) { // Lampas chase car: black racing stripes and a big L on the roof
    for (const s of [-1, 1]) box(L + Lb - 0.4, 0.02, 0.14, K.black, (L - Lb) / 2, top + 0.075, s * 0.22);
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (c) => { c.fillStyle = '#1a0a10'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#ff7a1a'; c.lineWidth = 8; c.strokeRect(6, 6, 116, 116); c.fillStyle = '#ff7a1a'; c.font = '900 96px "Arial Black", Arial'; c.textAlign = 'center'; c.fillText('L', 64, 100); }), roughness: 0.5 }));
    t.rotation.x = -Math.PI / 2; t.rotation.z = -Math.PI / 2; t.position.set(-0.2, top + 0.09, 0); g.add(t);
  }
  // wheels in dark wells, with hubcaps (and 2CV-style fenders)
  const rimM = M.chromeHub || rand() < 0.35 ? K.chrome : rand() < 0.3 ? K.cream : K.steel;
  for (const wx of [L - 0.72, -Lb + 0.72]) for (const sd of [1, -1]) {
    const well = new THREE.Mesh(new THREE.CircleGeometry(M.wr + 0.07, 20, 0, Math.PI), K.rubber); well.position.set(wx, M.wr, sd * (M.W / 2 + 0.002)); if (sd < 0) well.rotation.y = Math.PI; g.add(well);
    const w = M.fancy ? alloyWheel(THREE, M.wr, sd) : wheel(THREE, M.wr, sd, rimM, rimM === K.steel); w.position.set(wx, M.wr, sd * (M.W / 2 - 0.01)); g.add(w); // tyre face just proud of the body, in front of the dark well
    if (M.fenders) { const f = new THREE.Mesh(new THREE.CylinderGeometry(M.wr + 0.08, M.wr + 0.08, 0.3, 14, 1, false, -Math.PI / 2, Math.PI), pm); f.rotation.x = Math.PI / 2; f.position.set(wx, M.wr, sd * (M.W / 2 - 0.1)); g.add(f); }
  }
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(L + Lb + 0.6, M.W + 0.5), K.blob); blob.rotation.x = -Math.PI / 2; blob.position.set((L - Lb) / 2, 0.025, 0); g.add(blob);
  g.userData.half = Math.max(L, Lb) + 0.08; g.userData.width = M.W; g.userData.model = M.n; g.userData.paint = pm;
  fiveCalls(THREE, canvasTex, g, pm, blob, pt);
  if (M.fancy) { // (2026-12-06, "make them look more like cars") seen from above a real car is not a rectangle: the nose and the tail
    // draw in from the wheels on. Everything but the wheels follows the same curve, so lamps, bumpers and glass stay on the skin.
    const xf = L - 0.72, xr = -Lb + 0.72, kf = M.taper ? M.taper[0] : 0.17, kr = M.taper ? M.taper[1] : 0.13;
    for (const o of g.children) { if (!o.isMesh || o === blob) continue;
      o.updateMatrix(); const geo = o.geometry = o.geometry.clone().applyMatrix4(o.matrix); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix();
      const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), t = x > xf ? Math.min(1, (x - xf) / 0.85) : x < xr ? -Math.min(1, (xr - x) / 0.85) : 0; if (t) p.setZ(i, p.getZ(i) * (1 - (t > 0 ? kf : kr) * t * t)); }
      p.needsUpdate = true; geo.computeVertexNormals(); } }
  pm.userData.mergeKey = pm.uuid; mergeStatic(g); // the paint stays its own material: wrecks blacken it and the drive repaints it
  { const tk = M.tum ?? 0.1, span = Math.max(0.1, top - gLow); // tumblehome: real cars are narrower at the roof than at the doors
    for (const o of g.children) { if (!o.isMesh || o === blob) continue;
      if (!o.userData.merged) { o.updateMatrix(); o.geometry = o.geometry.clone().applyMatrix4(o.matrix); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); }
      const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > gLow) p.setZ(i, p.getZ(i) * (1 - tk * Math.min(1, (y - gLow) / span))); } p.needsUpdate = true; } }
  return g;
}

// ---------------------------------------------------------------- lofted cars (2026-12-06, Tristan: "remodel, these don't look like cars")
// The street cars above are a side profile pushed through the width of the car: fine for a Kadett at street-camera distance, but
// a slab from any other angle. A lofted car is built the way a clay model is: cross-sections every 8 cm from tail to nose, each
// one a real car section (a crowned roof, glass leaning in to it, a shoulder, a side that bulges and tucks under to the sill),
// with the plan drawing in at both ends and the sill cut away in a real arch over each wheel. The model gives the outline:
//   top   [[x, y], ...] the silhouette from tail to nose (boot, rear window, roof, windscreen, bonnet), x forward
//   belt  [[x, y], ...] the bottom of the side glass, from the base of the rear window to the base of the windscreen
//   axles [front x, rear x], wr wheel radius, W width, sill, tum (how much the cabin leans in), taper [nose, tail], smooth
//   ws / rw [x0, x1] where the windscreen and the rear window lie on the outline, pillars [x, ...], pano [x0, x1]
//   face  'merc' | 'amg' | 'audi' | 'rover' | 'g' | 'wedge' the grille and lamps, plus the flags used below
// Same five draw calls as any street car (fiveCalls), same userData.
function loftShape(THREE, M) {
  const tp = M.top, Lb = -tp[0][0], L = tp[tp.length - 1][0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lin = (pts, x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 0; i < pts.length - 1; i++) if (x <= pts[i + 1][0]) { const a = pts[i], b = pts[i + 1]; return a[1] + (b[1] - a[1]) * ((x - a[0]) / ((b[0] - a[0]) || 1)); } return pts[pts.length - 1][1]; };
  const sm = M.smooth ?? 0.09, topY = (x) => { let s = 0; for (let k = -2; k <= 2; k++) s += lin(tp, clamp(x + k * sm / 2, -Lb, L)); return s / 5; };
  const beltY = (x) => lin(M.belt, x), cab0 = M.belt[0][0], cab1 = M.belt[M.belt.length - 1][0];
  const [xf, xr] = M.axles, Ra = M.wr + 0.08, sill = M.sill ?? 0.32, [kf, kr] = M.taper || [0.15, 0.11], tum = M.tum ?? 0.14;
  const botY = (x) => { let y = sill; for (const xa of [xf, xr]) { const d = Math.abs(x - xa); if (d < Ra) y = Math.max(y, M.wr + Math.sqrt(Ra * Ra - d * d)); }
    if (x > xf + Ra) y = sill - 0.04 + 0.16 * ((x - xf - Ra) / Math.max(0.1, L - xf - Ra)) ** 2; else if (x < xr - Ra) y = sill - 0.02 + 0.18 * ((xr - Ra - x) / Math.max(0.1, xr - Ra + Lb)) ** 2; return y; };
  const hw = (x) => { const u = x > xf ? clamp((x - xf) / (L - xf), 0, 1) : x < xr ? -clamp((xr - x) / (xr + Lb), 0, 1) : 0; return M.W / 2 * (1 - (u > 0 ? kf : kr) * u * u); };
  // one half section at x, from the middle of the roof round the side to the middle of the floor: 11 points [z, y]
  const section = (x) => {
    const yT = topY(x), w = hw(x), inCab = x > cab0 && x < cab1, yB = inCab ? Math.min(beltY(x), yT) : yT, h = yT - yB, cab = h > 0.02, f = clamp(h / 0.35, 0, 1);
    const wT = cab ? w * (1 - tum * f) : w * 0.985, cr = M.crown ?? 0.03, P = [[0, yT + cr], [wT * 0.55, yT + cr * 0.7], [wT - 0.14, yT + cr * 0.12], [wT - 0.03, yT - 0.07]];
    if (cab) P.push([w * 0.975 - 0.01, yB + 0.015], [w * 0.985, yB - 0.04]); else P.push([w * 0.985 - 0.005, yT - 0.12], [w * 0.99, yT - 0.18]);
    const ys = P[5][1], yb = Math.min(botY(x), ys - 0.06), sp = ys - yb;
    P.push([w, ys - sp * 0.3], [w * 0.995, ys - sp * 0.65], [w * 0.97, yb + Math.min(0.05, sp * 0.15)], [w * 0.9, yb], [0, yb]);
    const d = Math.min(x + Lb, L - x); if (d < 0.16) { const e = (1 - d / 0.16) ** 2, my = (yT + yb) / 2; for (const q of P) { q[0] *= 1 - 0.1 * e; q[1] = my + (q[1] - my) * (1 - 0.08 * e); } } // the corners of the nose and the tail are rounded off
    return { P, cab, h, yT, yB, yb, w, wT };
  };
  const xs = []; for (let x = -Lb; x < L - 0.001; x += 0.08) xs.push(x); xs.push(L, xf - Ra, xf + Ra, xr - Ra, xr + Ra, xf, xr); xs.sort((a, b) => a - b);
  const X = xs.filter((x, i) => i === 0 || x - xs[i - 1] > 0.012), S = X.map(section), N = 20;
  // the skin: a ring of 20 points per station (the half section and its mirror), a fan closing each end
  const pos = [], idx = [];
  for (let i = 0; i < X.length; i++) { const P = S[i].P; for (let j = 0; j <= 10; j++) pos.push(X[i], P[j][1], P[j][0]); for (let j = 9; j >= 1; j--) pos.push(X[i], P[j][1], -P[j][0]); }
  for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N, c = a + N, d = b + N; idx.push(a, b, c, b, d, c); }
  for (const [i, flip] of [[0, false], [X.length - 1, true]]) { const P = S[i].P, ci = pos.length / 3; pos.push(X[i] + (flip ? 0.03 : -0.03), (P[0][1] + P[10][1]) / 2, 0); for (let j = 0; j < N; j++) { const a = i * N + j, b = i * N + (j + 1) % N; if (flip) idx.push(ci, b, a); else idx.push(ci, a, b); } }
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); body.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); body.setIndex(idx); body.computeVertexNormals();
  // the glass, a skin's width off the body: side windows between the pillars, the screens and a glass roof across the top
  let gp = [], gi = [], gu = []; const quad = (a, b, c, d, uv) => { const n = gp.length / 3; gp.push(...a, ...b, ...c, ...d); gi.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); if (uv) gu.push(...uv); else gu.push(0, 0, 0, 0, 0, 0, 0, 0); };
  const take = () => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(gu, 2)); q.setIndex(gi); q.computeVertexNormals(); gp = []; gi = []; gu = []; return q; };
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], pil = M.pillars || [], sideAt = (i) => { const s = S[i]; if (!s.cab || s.h < 0.12 || X[i] < cab0 + 0.1 || X[i] > cab1 - 0.06 || pil.some((q) => Math.abs(X[i] - q) < 0.05)) return null; const a = mix(s.P[4], s.P[3], 0.06), b = mix(s.P[4], s.P[3], 0.86); return [a, b]; };
  for (let i = 0; i < X.length - 1; i++) { const a = sideAt(i), b = sideAt(i + 1); if (!a || !b) continue; for (const sd of [1, -1]) { const o = 0.011 * sd, A0 = [X[i], a[0][1], a[0][0] * sd + o], A1 = [X[i], a[1][1], a[1][0] * sd + o], B0 = [X[i + 1], b[0][1], b[0][0] * sd + o], B1 = [X[i + 1], b[1][1], b[1][0] * sd + o]; if (sd > 0) quad(A0, B0, A1, B1); else quad(B0, A0, B1, A1); } }
  const side = take();
  // a screen is printed from the car atlas (cell: the windscreen with its seats, wheel and mirror; the heated rear window), top at the roof
  const across = (range, pts, lift, cell, roofFwd) => { if (!range) return; const cu = (k, j, n) => { if (!cell) return [0, 0]; const [cx, cy, cw, ch] = CELL[cell], m = 3, u = j / n, t = (X[k] - range[0]) / (range[1] - range[0]), v = roofFwd ? 1 - t : t; return [(cx + m + u * (cw - 2 * m)) / 1024, 1 - (cy + m + v * (ch - 2 * m)) / AH]; };
    for (let i = 0; i < X.length - 1; i++) { if (X[i] < range[0] + 0.03 || X[i + 1] > range[1] - 0.03) continue;
    const row = (k) => { const P = S[k].P, r = []; for (let j = pts; j >= 1; j--) r.push([X[k], P[j][1] + lift, -(j === 2 ? P[2][0] - 0.04 : P[j][0])]); r.push([X[k], P[0][1] + lift, 0]); for (let j = 1; j <= pts; j++) r.push([X[k], P[j][1] + lift, j === 2 ? P[2][0] - 0.04 : P[j][0]]); return r; };
    const r0 = row(i), r1 = row(i + 1), n = r0.length - 1; for (let j = 0; j < n; j++) quad(r0[j], r0[j + 1], r1[j], r1[j + 1], [...cu(i, j, n), ...cu(i, j + 1, n), ...cu(i + 1, j, n), ...cu(i + 1, j + 1, n)]); } };
  across(M.ws, 2, 0.012, M.beads === false ? 'ws' : 'wsB', false); across(M.rw, 2, 0.012, 'rw', true); const screens = take();
  across(M.pano, 1, 0.014); const glass = take();
  return { body, glass, side, screens, topY, beltY, botY, hw, L, Lb, xf, xr, Ra, sill, cab0, cab1 };
}
function makeLoftCar(THREE, canvasTex, M, opts = {}) {
  const rand = opts.rand || Math.random, g = new THREE.Group(), pm = paintM(THREE, opts.paint ?? 0x1a1c20), F = loftShape(THREE, M), { topY, beltY, botY, hw, L, Lb, xf, xr, Ra, sill } = F, W = M.W;
  const mat = (color, metal = 0.1, rough = 0.5) => new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough }), RED = mat(0xd8141c), WHITE = mat(0xf4f8ff), DARK = mat(0x24272b, 0.2, 0.6);
  const box = (w, h, d, m, x, y, z, ry = 0, rz = 0) => { const b = boxIn(THREE, g, w, h, d, m, x, y, z); b.rotation.set(0, ry, rz); return b; };
  const cyl = (rt, rb, h, m, seg, x, y, z, axis) => { const c = cylIn(THREE, rt, rb, h, m, seg); if (axis === 'x') c.rotation.z = Math.PI / 2; else if (axis === 'z') c.rotation.x = Math.PI / 2; c.position.set(x, y, z); g.add(c); return c; };
  { const b = new THREE.Mesh(F.body, pm); b.castShadow = true; b.receiveShadow = true; g.add(b); if (F.glass.attributes.position.count) g.add(new THREE.Mesh(F.glass, K.glass));
    const sg = new THREE.Mesh(F.side, K.glass); sg.userData.side = true; g.add(sg); if (F.screens.attributes.position.count) g.add(new THREE.Mesh(F.screens, carKit(THREE, canvasTex).m)); } // side glass and screens show the cabin (the car atlas), the glass roof is plain
  // under the skin: the wheel houses, so nobody looks through the arches; black sills; a lip round every arch
  for (const xa of [xf, xr]) { box(Ra * 2 - 0.02, M.wr + Ra - 0.08 - sill, hw(xa) * 2 - 0.34, K.black, xa, (M.wr + Ra - 0.08 + sill) / 2, 0);
    for (const sd of [1, -1]) { const lip = new THREE.Mesh(new THREE.TorusGeometry(Ra + 0.005, 0.034, 6, 16, Math.PI), M.archPaint ? pm : K.black); lip.position.set(xa, M.wr, sd * (hw(xa) * 0.985)); g.add(lip);
      const w = alloyWheel(THREE, M.wr, sd); w.position.set(xa, M.wr, sd * (hw(xa) - 0.13)); g.add(w); } }
  for (const sd of [1, -1]) box(xf - xr - Ra * 2 - 0.04, 0.08, 0.05, K.black, (xf + xr) / 2, sill + 0.03, sd * (W / 2 * 0.955));
  box(xf - xr - Ra * 2, 0.1, W - 0.5, K.black, (xf + xr) / 2, sill + 0.02, 0); // the floor
  // doors: shut lines, handles, mirrors on the cabin's front corners
  const yBm = beltY((F.cab0 + F.cab1) / 2), doorX = [F.cab1 - 0.3, ...(M.pillars || []).slice(0, M.doors === 2 ? 1 : 2)];
  for (const sd of [1, -1]) { for (const x of doorX) box(0.014, beltY(x) - sill - 0.16, 0.014, K.black, x, (beltY(x) + sill) / 2, sd * (hw(x) + 0.002));
    for (const x of doorX.slice(1)) box(0.17, 0.032, 0.03, M.handles === 'body' ? pm : K.chrome, x + 0.22, beltY(x) - 0.13, sd * (hw(x) * 0.992 + 0.012));
    const mx = F.cab1 - 0.22; box(0.2, 0.11, 0.2, M.mirrors === 'black' ? K.black : pm, mx, beltY(mx) + 0.07, sd * (hw(mx) + 0.07)); box(0.012, 0.085, 0.16, K.chrome, mx - 0.105, beltY(mx) + 0.07, sd * (hw(mx) + 0.07)); box(0.05, 0.04, 0.1, K.black, mx + 0.02, beltY(mx) + 0.02, sd * (hw(mx) - 0.01));
    if (M.chromeLine) box(F.cab1 - F.cab0 - 0.3, 0.022, 0.02, K.chrome, (F.cab0 + F.cab1) / 2, yBm - 0.005, sd * (W / 2 * 0.985 + 0.004)); }
  // the nose
  const nT = topY(L), nB = botY(L), nW = hw(L) * 0.9, face = M.face || 'merc', gy = M.gy ?? (nT + nB) / 2 + 0.06, gh = M.gh ?? Math.min(0.3, (nT - nB) * 0.42), gw = M.gw ?? 0.95, nx = L + 0.012, hy = M.hy ?? nT - 0.12;
  if (face !== 'wedge') { box(0.06, gh, gw, K.black, nx - 0.02, gy, 0); // the grille, in its frame
    for (const [yy, hh] of [[gy + gh / 2, 0.022], [gy - gh / 2, 0.022]]) box(0.065, hh, gw + 0.03, K.chrome, nx - 0.018, yy, 0); for (const sd of [1, -1]) box(0.065, gh, 0.022, K.chrome, nx - 0.018, gy, sd * (gw / 2 + 0.005)); }
  if (face === 'merc') { for (const dy of [-0.07, 0.07]) box(0.066, 0.02, gw - 0.04, K.chrome, nx - 0.015, gy + dy, 0); cyl(0.085, 0.085, 0.03, K.chrome, 18, nx + 0.004, gy, 0, 'x'); cyl(0.062, 0.062, 0.034, K.black, 14, nx + 0.006, gy, 0, 'x'); cyl(0.02, 0.02, 0.04, K.chrome, 8, nx + 0.008, gy, 0, 'x'); }
  else if (face === 'amg' || face === 'g') { for (let z = -gw / 2 + 0.07; z < gw / 2 - 0.03; z += 0.085) box(0.066, gh - 0.04, 0.018, K.chrome, nx - 0.015, gy, z); cyl(0.08, 0.08, 0.03, K.chrome, 18, nx + 0.006, gy, 0, 'x'); cyl(0.058, 0.058, 0.034, K.black, 14, nx + 0.008, gy, 0, 'x'); }
  else if (face === 'audi') { for (let k = 0; k < 4; k++) box(0.064, 0.012, gw - 0.06, DARK, nx - 0.016, gy - gh / 2 + (k + 1) * gh / 5, 0); for (let k = -1; k <= 1; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.009, 5, 14), K.chrome); r.rotation.y = Math.PI / 2; r.position.set(nx + 0.014, gy + gh * 0.22, k * 0.075); g.add(r); } }
  else if (face === 'rover') { box(0.066, 0.02, gw - 0.04, K.chrome, nx - 0.015, gy, 0); box(0.03, 0.05, 0.9, K.chrome, nx - 0.06, nT - 0.03, 0); }
  box(0.06, Math.max(0.1, (gy - gh / 2 - nB) * 0.7), W * 0.62, K.black, nx - 0.03, nB + Math.max(0.1, (gy - gh / 2 - nB) * 0.7) / 2 + 0.03, 0); // the lower intake
  for (const sd of [1, -1]) { const z = sd * (nW - 0.2);
    if (face === 'g') { cyl(0.115, 0.115, 0.06, K.chrome, 16, nx - 0.01, hy, z, 'x'); cyl(0.092, 0.092, 0.07, K.lens, 14, nx - 0.004, hy, z, 'x'); box(0.16, 0.06, 0.09, K.amber, L - 0.32, nT + 0.06, sd * (hw(L - 0.3) - 0.2)); }
    else { box(0.1, M.lampH ?? 0.085, 0.4, K.lens, nx - 0.05, hy, z, -sd * 0.12); box(0.04, 0.018, 0.4, WHITE, nx - 0.012, hy - (M.lampH ?? 0.085) / 2 - 0.012, z, -sd * 0.12); box(0.11, (M.lampH ?? 0.085) + 0.03, 0.42, K.black, nx - 0.07, hy, z, -sd * 0.12); }
    if (face === 'wedge' || M.intakes) box(0.07, 0.16, 0.46, K.black, nx - 0.03, nB + 0.14, sd * (nW - 0.3)); }
  box(0.18, 0.03, W * 0.8, K.black, L + 0.02, nB + 0.015, 0); // a splitter
  { const pt = opts.plate || PLATE_TEXTS[Math.floor(rand() * PLATE_TEXTS.length)]; g.userData.pt = pt;
    const pf = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.1), K.plate(pt)); pf.rotation.y = Math.PI / 2; pf.position.set(L + 0.05, nB + 0.2, 0); g.add(pf);
    const tT0 = topY(-Lb), pb = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.1), K.plate(pt)); pb.rotation.y = -Math.PI / 2; pb.position.set(-Lb - 0.05, M.plateY ?? (tT0 + botY(-Lb)) / 2 - 0.02, 0); g.add(pb); }
  // the tail
  const tT = topY(-Lb), tB = botY(-Lb), tW = hw(-Lb) * 0.9, ty = M.ty ?? tT - 0.13, tx = -Lb - 0.012;
  for (const sd of [1, -1]) { if (face === 'g') { box(0.06, 0.2, 0.1, RED, tx + 0.02, 0.86, sd * (tW - 0.05)); } else { box(0.1, 0.085, 0.44, RED, tx + 0.04, ty, sd * (tW - 0.22), sd * 0.1); box(0.11, 0.11, 0.46, K.black, tx + 0.06, ty, sd * (tW - 0.22), sd * 0.1); } }
  if (M.bar) box(0.05, 0.03, tW * 2 - 0.8, RED, tx + 0.016, ty, 0);
  box(0.06, 0.16, W * 0.7, K.black, tx + 0.03, tB + 0.1, 0); for (let i = -2; i <= 2; i++) box(0.1, 0.12, 0.018, K.steel, tx + 0.02, tB + 0.1, i * 0.16); // the diffuser
  for (const z of M.ex || [0.55, -0.55]) { cyl(0.05, 0.056, 0.16, K.chrome, 10, tx + 0.0, tB + 0.11, z, 'x'); cyl(0.036, 0.036, 0.165, K.black, 8, tx - 0.002, tB + 0.11, z, 'x'); }
  cyl(0.05, 0.05, 0.02, K.chrome, 14, tx - 0.004, ty + (face === 'g' ? 0.5 : 0.14), 0, 'x'); // a badge
  // what makes it that car
  const top = (x) => topY(x) + (M.crown ?? 0.03);
  if (M.rails) for (const sd of [1, -1]) { const [x0, x1] = M.rails, xm = (x0 + x1) / 2, z = sd * (hw(xm) * (1 - (M.tum ?? 0.14)) - 0.16); box(x1 - x0, 0.03, 0.04, K.chrome, xm, top(xm) + 0.05, z); for (const x of [x0 + 0.1, x1 - 0.1]) box(0.08, 0.06, 0.04, K.chrome, x, top(x) + 0.025, z); }
  if (M.lip) box(0.16, 0.035, hw(M.lip[0]) * 2 * (M.lip[2] ?? 0.8), M.lipBlack ? K.black : pm, M.lip[0], M.lip[1], 0);
  if (M.wingY) { box(0.34, 0.04, W * 0.86, K.black, -Lb + 0.2, M.wingY, 0); for (const z of [-0.5, 0.5]) box(0.06, M.wingY - tT + 0.02, 0.05, K.black, -Lb + 0.24, (M.wingY + tT) / 2, z); }
  if (M.steps) for (const sd of [1, -1]) box(xf - xr - Ra * 2 + 0.2, 0.05, 0.16, K.chrome, (xf + xr) / 2, sill - 0.02, sd * (W / 2 + 0.03));
  if (M.spare) { cyl(0.37, 0.37, 0.2, K.black, 18, -Lb - 0.12, 1.1, 0, 'x'); cyl(0.31, 0.31, 0.03, K.chrome, 18, -Lb - 0.225, 1.1, 0, 'x'); cyl(0.12, 0.12, 0.035, K.black, 12, -Lb - 0.23, 1.1, 0, 'x'); box(0.02, 0.5, W * 0.6, K.glass, -Lb - 0.012, 1.62, 0); }
  if (M.strip) for (const sd of [1, -1]) box(xf - xr - Ra * 2 + 0.1, 0.07, 0.03, K.black, (xf + xr) / 2, M.strip, sd * (W / 2 + 0.006));
  if (M.blade) for (const sd of [1, -1]) box(0.34, beltY(M.blade) - sill - 0.1, 0.02, DARK, M.blade, (beltY(M.blade) + sill) / 2 + 0.03, sd * (hw(M.blade) + 0.006), 0, -0.2); // the R8's side blade
  if (M.vents) for (const sd of [1, -1]) box(0.5, 0.02, 0.14, K.black, M.vents, top(M.vents) + 0.004, sd * 0.36);
  if (M.sideVent) for (const sd of [1, -1]) { box(0.3, 0.1, 0.02, K.black, M.sideVent, (beltY(M.sideVent) + sill) / 2 + 0.16, sd * (hw(M.sideVent) + 0.004)); box(0.3, 0.02, 0.024, K.chrome, M.sideVent, (beltY(M.sideVent) + sill) / 2 + 0.16, sd * (hw(M.sideVent) + 0.005)); }
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(L + Lb + 0.6, W + 0.5), K.blob); blob.rotation.x = -Math.PI / 2; blob.position.set((L - Lb) / 2, 0.025, 0); g.add(blob);
  g.userData.half = Math.max(L, Lb) + 0.08; g.userData.width = W; g.userData.model = M.n; g.userData.paint = pm;
  fiveCalls(THREE, canvasTex, g, pm, blob, g.userData.pt);
  pm.userData.mergeKey = pm.uuid; mergeStatic(g);
  return g;
}
