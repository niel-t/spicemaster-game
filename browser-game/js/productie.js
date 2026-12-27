// De productielijn (Tristan 2026-11-23): what the Naknikim do all day, made visible, and Eddy can lend a hand.
//   OPSLAG     pallets along the shed's east wall (and on the floor of De Hal): fibre vaten of raw spice, 4 x 50 kg a pallet.
//              One pallet place = PLACE_KG (economy.js); the stock cap IS the number of places.
//   DE MENGER  a bakery floor mixer (kuipmenger), then a big drum mixer, a ribbon blender and De Reuzenmenger (Loods upgrades): vaten get tipped in.
//   INPAKKEN   a packing table (later the Inpakmachine): the blend goes into blue 25 kg bags with a label naming the spice.
//   Bags go back onto a pallet place as finished stock.
// The economy still does the real mixing overnight (economy.js mix()); this is the same batch, shown through the day:
// state.prod {day, vat, sc, out, mix, belt, eddy, pep} counts today's kilos through each step, up to what tonight's mix will make.
// Eddy tipping a vat himself adds HELP_KG to tonight's batch (at most HELP_MAX a day); stacking bags cheers the crew up.
import { TOWER_AT, LIJN2_AT } from './loods.js';
import { PLACE_KG, GRADES } from './economy.js';

let MX = -2.4, MZ = -15.5; // the mixer (in the shed; it moves into De Hal once that is built)
let PX = 0.3, PZ = -8.3; // the packing table / Inpakmachine, against the east wall by the roller door
const SHED_SPOTS = [-15.0, -13.7, -12.4, -11.1, -9.8].map((z) => ({ x: 0.3, z, ry: Math.PI / 2, levels: 2, sx: -0.95, sz: 0 })); // east wall, stacked two high
const LID_TURN = Math.PI / 2; // turns the lid label to read from the door side
const VAT_KG = 50, BAG_KG = 25, HELP_KG = 50, HELP_MAX = 100, PEP_MAX = 5; // (2026-12-06) bulk: 50 kg vaten, the 25 kg blue bags
const ING_COL = { paprika: 0xc2412d, komijn: 0x8a5a2a, knoflook: 0xe8e0c8, koriander: 0x9aa04a, kurkuma: 0xe2a21a, kaneel: 0xa0562a, kardemom: 0x7a9a4a, saffraan: 0xe86a1a, raselhanout: 0xb0622a, sumak: 0x8a2a3a, zaatar: 0x6a7a3a, harissa: 0xd0301a, peper: 0x3a3430, uienpoeder: 0xe8d8a8, fenegriek: 0xc8a040 };
const BLEND_COL = { kip: '#e8a01a', lams: '#9a6a2a', kebab: '#c2412d', slager: '#7a9a4a', speciaal: '#e86a1a', woestijn: '#b0622a', gouden: '#f2c21a' };
const TIER = [ // footprint half sizes, pour height, name
  { rx: 0.75, rz: 1.05, ty: 1.1, name: 'De kuipmenger' }, { rx: 1.05, rz: 1.0, ty: 1.15, name: 'De Mengmachine' },
  { rx: 1.3, rz: 0.8, ty: 1.2, name: 'De industriële menger' }, { rx: 1.25, rz: 1.25, ty: 1.2, name: 'De Reuzenmenger' },
];

// deps: THREE, scene, box, cyl, lam, canvasTex, solid, addInteract, player, state, econ, loods, toast, beep, save, away(), frozen(), glyph, pep(n)
export function createProductie(deps) {
  const { THREE, scene, box, cyl, lam, canvasTex, solid, player, state, econ, loods } = deps;
  const M = {}; const mt = (c, o) => { const k = c + (o ? JSON.stringify(o) : ''); return M[k] || (M[k] = lam({ color: c, ...(o || {}) })); };
  const G = {}; const geo = (k, f) => G[k] || (G[k] = f());
  const steel = new THREE.MeshPhongMaterial({ color: 0xc8ced4, shininess: 90, specular: 0x888888 });
  const dark = mt(0x3a3e44);
  const day = () => econ.ensure().day;
  const ingName = (id) => (econ.INGREDIENTS.find((g) => g.id === id) || { name: id }).name;
  const blend = (id) => econ.BLENDS.find((b) => b.id === id) || econ.BLENDS[0];
  const [HX, HZ] = loods.hallAt;
  const HALL_SPOTS = [0, 1, 2, 3, 4].map((k) => ({ x: HX + 0.9 + k * 1.3, z: HZ + 6.3, ry: 0, levels: 1, sx: 0, sz: -1.0 }));
  // De Hal's line (Tristan 2026-11-23: scale up in the warehouse): the mixer and the packing stand on the hall floor, the heftruck sets
  // pallets of vaten on the two AANVOER places by the mixer, full pallets of bags go from the UIT place to the three by the dock
  const SITE = { shed: { mx: -2.4, mz: -15.5, px: 0.3, pz: -8.3 }, hall: { mx: HX - 1.0, mz: HZ + 0.3, px: HX + 3.0, pz: HZ + 1.2 } };
  const SITE_DEF = JSON.parse(JSON.stringify(SITE)); // where Gerrit's crew put them; Eddy can move them (js/inrichten.js)
  const AISLE = HZ - 3.05; // the heftruck's lane in front of the racking
  const FEED_SPOTS = [-3.3, -4.6].map((x) => ({ x: HX + x, z: HZ - 0.5, ry: 0, levels: 1, sx: 0, sz: 1.0, stop: { x: HX + x, z: HZ - 2.4, h: 0, back: { x: HX + x, z: AISLE } } }));
  const OUT_SPOT = { x: HX + 3.0, z: HZ - 1.0, ry: Math.PI / 2, levels: 1, sx: -0.95, sz: 0, stop: { x: HX + 3.0, z: HZ - 2.9, h: 0, back: { x: HX + 3.0, z: AISLE } } };
  const UIT_SPOTS = [-1.6, -2.9, -4.2].map((z) => ({ x: HX + 10.2, z: HZ + z, ry: Math.PI / 2, levels: 1, sx: -0.95, sz: 0, stop: { x: HX + 8.3, z: HZ + z, h: Math.PI / 2, back: { x: HX + 7.0, z: HZ + z } } }));
  const TENT_SPOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => ({ x: HX - 30 + k * 1.3, z: HZ + 6.3, ry: 0, levels: 1, sx: 0, sz: -1.0 }));
  const inHall = () => loods.has('hal');

  function P() {
    const p = state.prod && typeof state.prod === 'object' ? state.prod : (state.prod = {});
    if (p.day !== day()) Object.assign(p, { day: day(), vat: 0, sc: 0, out: 0, ship: 0, mix: Math.min(+p.mix || 0, 5), belt: 0, eddy: 0, pep: 0 });
    return p;
  }
  const helpMax = () => HELP_MAX * (1 + (deps.skill ? deps.skill('mxHelp') : 0)); // Mengen perk Sterke rug: twice the vaten (js/vaardigheden.js)
  const skXp = (n, why) => { if (deps.xp) deps.xp('mengen', n, why); };
  const helpKg = () => { const p = state.prod; return p && p.day === day() ? Math.min(helpMax(), (+p.eddy || 0) * HELP_KG) : 0; };
  const have = (id) => GRADES.reduce((a, g) => a + econ.stockOf(id, g.id), 0);
  let tgt = 0, tgtAt = -1e9, tgtDay = 0;
  function target() { // tonight's batch in kg: what the crew (and Eddy) can make from what's on the pallets, all of tonight's blends together
    if (!state.table) return 0; const t = performance.now(); if (t - tgtAt < 400 && tgtDay === day()) return tgt; // asked every frame, and by the orders it adds up all the clients
    tgtAt = t; tgtDay = day(); return (tgt = Math.max(0, econ.mixPlan(econ.dayKg()).reduce((a, [, kg]) => a + kg, 0)));
  }
  const tonightNeeds = () => [...new Set(econ.chosen().flatMap((b) => Object.keys(b.mix || {})))]; // the spices of tonight's blends
  const tier = () => (loods.has('menger3') ? 3 : loods.has('menger2') ? 2 : loods.has('menger1') ? 1 : 0);
  const machine = () => loods.has('inpak');

  // ================================================================== props: vat, bucket, blue bag, pallet
  const vatMat = {}, lidMat = {};
  function vatSkin(id) { // kraft fibre drum: a band in the spice's colour and a label with its name
    if (vatMat[id]) return vatMat[id];
    const P = vatPaint(id);
    lidMat[id] = [mt(P.col), lam({ map: canvasTex(128, 128, P.top) }), mt(P.col)];
    return (vatMat[id] = lam({ map: canvasTex(256, 128, P.side) }));
  }
  function vatPaint(id) {
    const col = ING_COL[id] ?? 0xb08a4a, css = '#' + col.toString(16).padStart(6, '0'), name = ingName(id).toUpperCase();
    return { col, side: (g, w, h) => {
      g.fillStyle = '#c9a56c'; g.fillRect(0, 0, w, h);
      g.globalAlpha = 0.18; g.fillStyle = '#7a5a30'; for (let x = 0; x < w; x += 5) g.fillRect(x, 0, 2, h); g.globalAlpha = 1;
      g.fillStyle = '#8a8f96'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9); g.fillStyle = css; g.fillRect(0, 14, w, 18);
      for (const x0 of [14, 142]) { g.fillStyle = '#f6f0e0'; g.fillRect(x0, 44, 100, 62); g.strokeStyle = '#2a1a0e'; g.lineWidth = 2; g.strokeRect(x0, 44, 100, 62); g.fillStyle = css; g.fillRect(x0, 44, 100, 12); g.fillStyle = '#2a1a0e'; g.textAlign = 'center'; g.font = `900 ${name.length > 8 ? 15 : 19}px Arial`; g.fillText(name, x0 + 50, 80); g.font = '700 11px Arial'; g.fillText("50 KG · EDDY'S", x0 + 50, 98); }
    }, top: (g) => { g.fillStyle = css; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f6f0e0'; g.beginPath(); g.roundRect(14, 44, 100, 40, 8); g.fill(); g.strokeStyle = '#2a1a0e'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#2a1a0e'; g.textAlign = 'center'; g.font = `900 ${name.length > 8 ? 15 : name.length > 6 ? 19 : 24}px Arial`; g.fillText(name, 64, 72); } };
  }
  const vatGeo = () => geo('vat', () => new THREE.CylinderGeometry(0.275, 0.265, 0.82, 16)), lidGeo = () => geo('lid', () => new THREE.CylinderGeometry(0.287, 0.287, 0.05, 16)); // big fibre drums: four fill a pallet
  function makeVat(id = 'paprika') {
    const g = new THREE.Group(), b = new THREE.Mesh(vatGeo(), vatSkin(id)); b.position.y = 0.41; b.castShadow = true; g.add(b);
    const l = new THREE.Mesh(lidGeo(), lidMat[id]); l.position.y = 0.845; g.add(l);
    g.userData.set = (i) => { b.material = vatSkin(i); l.material = lidMat[i]; };
    return g;
  }
  const bagMat = {};
  function bagSkin(id) { // the blue bag: a cream label with Eddy's name and the spice that is in it
    if (bagMat[id]) return bagMat[id];
    const P = bagPaint(id), s = lam({ map: canvasTex(64, 32, P.side) }), t = lam({ map: canvasTex(256, 192, P.top) });
    return (bagMat[id] = [s, s, t, s, s, s]);
  }
  function bagPaint(id) {
    const b = blend(id), acc = BLEND_COL[id] || '#e8a01a';
    return { side: (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#4a86d8'); gr.addColorStop(1, '#2450a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 2, w, 3); }, top: (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3f7fd6'); gr.addColorStop(1, '#2450a0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, w, 14); g.fillStyle = 'rgba(0,0,40,.25)'; g.fillRect(0, h - 12, w, 12);
      g.fillStyle = '#fbf4e2'; g.beginPath(); g.roundRect(26, 30, w - 52, h - 62, 12); g.fill(); g.strokeStyle = '#1a2f6a'; g.lineWidth = 4; g.stroke();
      g.fillStyle = acc; g.fillRect(26, 30 + 26, w - 52, 8);
      g.fillStyle = '#1a2f6a'; g.textAlign = 'center'; g.font = '900 22px Arial'; g.fillText("EDDY'S KRUIDEN", w / 2, 52);
      const nm = b.name.toUpperCase(); g.fillStyle = '#2a1a0e'; g.font = `900 ${nm.length > 13 ? 24 : nm.length > 10 ? 29 : 34}px Arial`; g.fillText(nm, w / 2, 108);
      g.font = '700 16px Arial'; g.fillStyle = '#5a3a1a'; g.fillText('25 KG · KIPKRUIDENKWARTIER', w / 2, 132);
    } };
  }
  const bagGeo = () => geo('bag', () => new THREE.BoxGeometry(0.55, 0.18, 0.43));
  function makeBag(id = 'kip') { const m = new THREE.Mesh(bagGeo(), bagSkin(id)); m.castShadow = true; m.userData.set = (i) => { m.material = bagSkin(i); }; return m; }
  function makeBucket() {
    const g = new THREE.Group(); const b = new THREE.Mesh(geo('emm', () => new THREE.CylinderGeometry(0.15, 0.12, 0.24, 12)), mt(0xf2ead8)); g.add(b);
    const t = new THREE.Mesh(geo('emt', () => new THREE.CylinderGeometry(0.14, 0.14, 0.02, 12)), mt(0xd0742a)); t.position.y = 0.11; g.add(t); return g;
  }
  // what the Naknikim carry (js/naknikwork.js): sized for a Naknik, repainted when he picks it up
  const carry = {
    vat: () => { const v = makeVat('paprika'); v.scale.setScalar(0.6); v.children.forEach((c) => { c.position.y -= 0.41; }); v.userData.paint = () => v.userData.set(carryVat); return v; },
    emmer: () => makeBucket(),
    zak: () => { const b = makeBag('kip'); b.scale.setScalar(0.72); b.userData.paint = () => b.userData.set(econ.ensure().order); return b; },
    // hauling in De Hal: a steekwagen with a vat on its toe plate, and a hand pallet truck with a wrapped pallet (they roll on the floor)
    kar: () => {
      const g = new THREE.Group(), or = mt(0xe8742a), tilt = new THREE.Group(); tilt.rotation.x = -0.38; tilt.position.set(0, 0.11, 0.1); g.add(tilt);
      for (const x of [-0.17, 0.17]) { box(0.035, 1.05, 0.035, or, x, 0.5, 0, tilt, false); const w = cyl(0.11, 0.11, 0.05, mt(0x1a1a1a), x * 1.35, 0.11, 0.1, g, 10); w.rotation.z = Math.PI / 2; }
      for (const y of [0.25, 0.6, 0.95]) box(0.34, 0.03, 0.03, or, 0, y, 0, tilt, false); box(0.42, 0.03, 0.03, mt(0x1a1a1a), 0, 1.03, -0.02, tilt, false);
      box(0.4, 0.02, 0.26, or, 0, 0.01, 0.13, tilt, false);
      const v = makeVat('paprika'); v.scale.setScalar(0.6); v.position.set(0, 0.03, 0.2); tilt.add(v);
      g.userData.floor = 0.34; g.userData.paint = () => v.userData.set(carryVat); return g;
    },
    jack: () => {
      const g = new THREE.Group(), or = mt(0xe8742a);
      for (const x of [-0.19, 0.19]) { box(0.15, 0.06, 1.05, or, x, 0.07, 0.62, g, false); const w = cyl(0.045, 0.045, 0.1, mt(0x1a1a1a), x, 0.045, 1.05, g, 8); w.rotation.z = Math.PI / 2; }
      box(0.46, 0.3, 0.2, or, 0, 0.2, 0.06, g, false); const w = cyl(0.09, 0.09, 0.16, mt(0x1a1a1a), 0, 0.09, 0.02, g, 10); w.rotation.z = Math.PI / 2;
      const t = box(0.04, 0.8, 0.04, mt(0x1a1a1a), 0, 0.62, -0.1, g, false); t.rotation.x = -0.45; box(0.3, 0.04, 0.04, mt(0x1a1a1a), 0, 0.98, -0.27, g, false);
      const pal = new THREE.Group(); pal.position.set(0, 0.1, 0.62); pal.rotation.y = Math.PI / 2; pal.scale.setScalar(0.74); g.add(pal);
      const m = loadMesh({ vats: ['paprika', 'paprika', 'paprika', 'paprika'] }, 0); m.castShadow = false; pal.add(m);
      const wr = new THREE.Mesh(geo('wrapV', () => new THREE.BoxGeometry(1.17, 0.62, 1.07)), wrapMat); wr.position.y = 0.5; pal.add(wr);
      g.userData.floor = 0.3; g.userData.pal = pal; g.userData.m = m; g.userData.wrap = wr;
      g.userData.paint = () => { const ids = haulIds.length ? haulIds : ['paprika']; m.geometry = loadGeo({ vats: [0, 1, 2, 3].map((k) => ids[k % ids.length]) }, 0); }; return g;
    },
  };
  carry.karB = () => { // a steekwagen with a stack of blue bags, from the belt to the UIT pallet
    const g = carry.kar(), tilt = g.children[0], v = tilt.children[tilt.children.length - 1]; v.visible = false;
    const bs = [0, 1, 2, 3].map((k) => { const b = makeBag('kip'); b.scale.setScalar(0.72); b.position.set(0, 0.09 + k * 0.132, 0.2); tilt.add(b); return b; });
    g.userData.paint = () => { const o = cartId || econ.ensure().order; bs.forEach((b, k) => { b.visible = k < karBags; b.userData.set(o); }); }; return g;
  };
  carry.jackB = () => { // the same pallet truck with a wrapped pallet of blue bags (outbound, to the koerier's tail lift)
    const g = carry.jack(), { pal, m, wrap } = g.userData; wrap.visible = false;
    const wr = new THREE.Mesh(geo('wrapB', () => new THREE.BoxGeometry(1.16, 0.4, 0.98)), wrapMat); wr.position.y = 0.35; pal.add(wr);
    g.userData.paint = () => { const ids = haulBags.length ? haulBags : [econ.ensure().order]; m.geometry = loadGeo({ bags: haulBags.length ? haulBags : Array(8).fill(ids[0]) }, 0); }; return g;
  };
  let cartId = null, karBags = 1, haulIds = [], haulBags = []; // what the next pallet on a hand pallet truck holds
  let carryVat = 'paprika';

  // ================================================================== pallet places
  const deckPaint = (g, w, h) => { // pallet deck: seven boards with gaps, grain and a few nail heads
    g.fillStyle = '#3a2a16'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 7; i++) { const y = i * (h / 7) + 1.5, bh = h / 7 - 3, v = 150 + ((i * 37) % 40); g.fillStyle = `rgb(${v + 46},${v + 6},${v - 52})`; g.fillRect(0, y, w, bh);
      g.globalAlpha = 0.18; g.strokeStyle = '#6a4420'; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(0, y + 2 + k * 3); g.bezierCurveTo(40, y + k * 3 + ((i + k) % 3), 90, y + 4 + k * 3 - ((i * k) % 3), w, y + 2 + k * 3); g.stroke(); } g.globalAlpha = 1;
      g.fillStyle = '#4a3a2a'; for (const x of [8, 64, 120]) g.fillRect(x - 1, y + bh / 2 - 1, 2, 2); }
  };
  const deckMat = lam({ map: canvasTex(128, 128, deckPaint) });
  // ---- a loaded pallet is ONE mesh (late-game playtest 2026-12-26). Every drum was four draw calls and every bag six, so a row of full
  // racking came to 1.200 a frame, four times the street. All skins sit on one sheet, and a pallet's geometry (wood, drums or bags) is
  // built once per load and shared by every pallet with the same load.
  const ATW = 1024, ATH = 2048, INGS = Object.keys(ING_COL), BLS = econ.BLENDS.map((b) => b.id); // sheet: drum sides (256 x 128), lids (128 x 128), bag tops (256 x 192), bag sides (64 x 32), plain colours, the deck
  const cell = { side: (k) => [(k % 4) * 256, (k >> 2) * 128, 256, 128], lid: (k) => [(k % 8) * 128, 512 + (k >> 3) * 128, 128, 128], bag: (k) => [(k % 4) * 256, 768 + (k >> 2) * 192, 256, 192], bagS: (k) => [(k % 16) * 64, 1536, 64, 32], col: (k) => [k * 32, 1568, 32, 32], deck: () => [0, 1600, 128, 128] };
  let palMat = null;
  function sheet() {
    if (palMat) return palMat;
    const put = (g, [x, y, w, h], f) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(g, w, h); g.restore(); }, flat = (c) => (g, w, h) => { g.fillStyle = '#' + c.toString(16).padStart(6, '0'); g.fillRect(0, 0, w, h); };
    const t = canvasTex(ATW, ATH, (g) => {
      INGS.forEach((id, k) => { const P = vatPaint(id); put(g, cell.side(k), P.side); put(g, cell.lid(k), P.top); put(g, cell.col(k), flat(P.col)); });
      BLS.forEach((id, k) => { const P = bagPaint(id); put(g, cell.bag(k), P.top); put(g, cell.bagS(k), P.side); });
      put(g, cell.col(30), flat(0x9a7444)); put(g, cell.col(31), flat(0x8a6438)); put(g, cell.deck(), deckPaint);
    });
    return (palMat = lam({ map: t }));
  }
  const loadGeos = new Map(), pm4 = new THREE.Matrix4(), pq = new THREE.Quaternion(), pe = new THREE.Euler(), pv = new THREE.Vector3(), pone = new THREE.Vector3(1, 1, 1), pp = new THREE.Vector3(), pn = new THREE.Vector3();
  const drumGeo = () => geo('drumO', () => new THREE.CylinderGeometry(0.275, 0.265, 0.82, 16, 1, true)), plidGeo = () => geo('lidO', () => { const g = new THREE.CylinderGeometry(0.287, 0.287, 0.05, 16); g.groups = g.groups.slice(0, 2); return g; });
  function loadGeo(load, ry = 0) { // the pallet with this load, in its own space; ry: how the pallet itself is turned, so the labels still read from the door side
    const V = load && load.vats, B = load && load.bags, k = `${ry ? 1 : 0}${V ? 'v' + V.join() : B ? 'b' + B.join() : ''}`; if (loadGeos.has(k)) return loadGeos.get(k);
    const pos = [], nor = [], uv = [];
    const add = (g, x, y, z, turn, cells) => { // cells: one sheet cell per material group (or one for all of it)
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, ix = g.index, gr = Array.isArray(cells[0]) ? g.groups : [{ start: 0, count: ix.count }], cs = Array.isArray(cells[0]) ? cells : [cells];
      pm4.compose(pv.set(x, y, z), pq.setFromEuler(pe.set(0, turn, 0)), pone);
      gr.forEach((q, gi) => { const [cx, cy, cw, ch] = cs[gi]; for (let i = q.start; i < q.start + q.count; i++) { const v = ix.getX(i);
        pp.fromBufferAttribute(P, v).applyMatrix4(pm4); pn.fromBufferAttribute(N, v).applyQuaternion(pq); pos.push(pp.x, pp.y, pp.z); nor.push(pn.x, pn.y, pn.z);
        uv.push((cx + 1 + U.getX(v) * (cw - 2)) / ATW, 1 - (cy + 1 + (1 - U.getY(v)) * (ch - 2)) / ATH); } });
    };
    add(geo('deck', () => new THREE.BoxGeometry(1.2, 0.045, 1.0)), 0, 0.125, 0, 0, cell.deck());
    for (const z of [-0.44, 0, 0.44]) add(geo('stringer', () => new THREE.BoxGeometry(1.2, 0.085, 0.1)), 0, 0.06, z, 0, cell.col(30));
    add(geo('pbase', () => new THREE.BoxGeometry(1.2, 0.02, 1.0)), 0, 0.012, 0, 0, cell.col(31));
    if (V) V.forEach((id, i) => { const n = Math.max(0, INGS.indexOf(id)), x = i % 2 ? 0.29 : -0.29, z = i < 2 ? -0.25 : 0.25, t = -ry + (i - 1.5) * 0.12 + LID_TURN; add(drumGeo(), x, 0.56, z, t, cell.side(n)); add(plidGeo(), x, 0.995, z, t, [cell.col(n), cell.lid(n)]); });
    if (B) B.forEach((id, i) => { const n = Math.max(0, BLS.indexOf(id)), u = i % 2 ? 0.285 : -0.285, w = (i >> 1) % 2 ? 0.225 : -0.225, y = 0.24 + (i >> 2) * 0.182, s = cell.bagS(n); add(bagGeo(), ry ? w * 1.02 : u, y, ry ? u * 0.96 : w, -ry + ((i * 7) % 5 - 2) * 0.03, [s, s, cell.bag(n), s, s, s]); });
    const g = new THREE.BufferGeometry(); for (const [n, a, d] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), d));
    g.computeBoundingSphere(); loadGeos.set(k, g); return g;
  }
  const loadMesh = (load, ry) => { const m = new THREE.Mesh(loadGeo(load, ry), sheet()); m.castShadow = true; return m; };
  const wrapMat = new THREE.MeshPhongMaterial({ color: 0xe8f2f6, transparent: true, opacity: 0.3, shininess: 140, specular: 0xffffff, depthWrite: false });
  const places = []; // {g, m (the pallet with its load), wrapV, wrapB, spot, level, shed}
  const outline = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#f2b21a'; g.lineWidth = 5; g.strokeRect(3, 3, 58, 58); });
  const marks = new THREE.Group(); scene.add(marks); const hallMarks = new THREE.Group(); scene.add(hallMarks); const tentMarks = new THREE.Group(); scene.add(tentMarks);
  function addSpot(sp, zone) {
    const shed = zone === 'shed'; sp.zone = zone;
    const m = new THREE.Mesh(geo('mark', () => new THREE.PlaneGeometry(1.34, 1.14)), geo('markM', () => new THREE.MeshBasicMaterial({ map: outline, transparent: true, depthWrite: false })));
    m.rotation.x = -Math.PI / 2; m.rotation.z = sp.ry; m.position.set(sp.x, shed ? 0.045 : 0.03, sp.z); (shed ? marks : zone === 'tent' ? tentMarks : hallMarks).add(m);
    sp.sol = solid(sp.x - (sp.ry ? 0.5 : 0.6), sp.x + (sp.ry ? 0.5 : 0.6), sp.z - (sp.ry ? 0.6 : 0.5), sp.z + (sp.ry ? 0.6 : 0.5)); sp.sol.off = true;
    for (let lv = 0; lv < sp.levels; lv++) {
      const g = new THREE.Group(); g.position.set(sp.x, 0, sp.z); g.rotation.y = sp.ry; g.visible = false; scene.add(g);
      const m = loadMesh(null, sp.ry); g.add(m);
      const wrapV = new THREE.Mesh(geo('wrapV', () => new THREE.BoxGeometry(1.17, 0.62, 1.07)), wrapMat); wrapV.position.y = 0.5; wrapV.visible = false; g.add(wrapV); // stretch film round a full pallet
      const wrapB = new THREE.Mesh(geo('wrapB', () => new THREE.BoxGeometry(1.16, 0.4, 0.98)), wrapMat); wrapB.position.y = 0.35; wrapB.visible = false; wrapB.rotation.y = -sp.ry; g.add(wrapB);
      places.push({ g, m, wrapV, wrapB, spot: sp, level: lv, shed, zone, load: null });
    }
  }
  SHED_SPOTS.forEach((s) => addSpot(s, 'shed')); HALL_SPOTS.forEach((s) => addSpot(s, 'hall')); FEED_SPOTS.forEach((s) => addSpot(s, 'feed')); addSpot(OUT_SPOT, 'out'); UIT_SPOTS.forEach((s) => addSpot(s, 'uit')); TENT_SPOTS.forEach((s) => addSpot(s, 'tent'));
  const ALL_SPOTS = [...SHED_SPOTS, ...HALL_SPOTS, ...FEED_SPOTS, OUT_SPOT, ...UIT_SPOTS, ...TENT_SPOTS];
  const zone = (z) => places.filter((p) => p.zone === z);
  const shedPlaces = zone('shed');
  const heldSpots = () => (deps.orders && deps.orders() ? deps.orders().shedHeld() : []); // shed places an order stands on (js/orders.js)
  // floor stencils in De Hal
  for (const [t, x, z, w] of [['AANVOER', HX - 3.95, HZ + 0.25, 2.4], ['UIT', HX + 3.0, HZ - 1.85, 1.0], ['UITGAAND', HX + 9.25, HZ - 2.9, 2.6], ['ORDERS INPAKKEN', HX + 9.55, HZ + 3.5, 2.4], ['ORDERS KLAAR', HX + 7.4, HZ + 5.45, 2.6]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.34), new THREE.MeshBasicMaterial({ map: canvasTex(64 * Math.round(w * 4), 96, (g, cw, ch) => { g.clearRect(0, 0, cw, ch); g.fillStyle = '#f2b21a'; g.font = '900 64px Arial'; g.textAlign = 'center'; g.fillText(t, cw / 2, 72, cw - 12); }), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; if (t === 'UITGAAND') m.rotation.z = Math.PI / 2; m.position.set(x, 0.032, z); hallMarks.add(m);
  }
  // a little OPSLAG sign on a post at the north end of the row
  { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.42), lam({ map: deps.signTex([{ t: 'OPSLAG · 10 PALLETS', size: 34 }], '#f2b21a', '#1a1a1a', 512, 144) })); s.position.set(0.82, 2.9, -12.4); s.rotation.y = -Math.PI / 2; marks.add(s); }

  // today's bags, first the one blend of tonight's plan, then the other
  const madeIds = (n) => { const out = []; for (const [bl, kg] of econ.mixSeq(econ.dayKg())) for (let k = 0; k < Math.round(kg / BAG_KG) && out.length < n; k++) out.push(bl.id); return out; };
  let sig = '';
  function layout() { // which pallet place holds what: vaten from the north end, blue bags from the door end, overflow in De Hal
    const e = econ.ensure(), p = P(), b = blend(e.order), need = tonightNeeds();
    const raw = {}; for (const [k, kg] of Object.entries(e.stock)) { const id = k.split(':')[0]; raw[id] = (raw[id] || 0) + kg; }
    const ids = Object.keys(raw).sort((a, c) => (need.includes(a) ? 1 : 0) - (need.includes(c) ? 1 : 0) || a.localeCompare(c)); // tonight's spices last: they are taken first
    let vats = []; for (const id of ids) for (let k = 0; k < Math.ceil(raw[id] / VAT_KG - 0.01); k++) vats.push(id);
    const rawKg = Object.values(raw).reduce((a, c) => a + c, 0); vats = vats.slice(0, Math.max(Math.ceil(rawKg / VAT_KG), 0));
    // taken today: one vat of each spice in the blend in turn
    let take = Math.min(vats.length, Math.floor((p.vat + 0.01) / VAT_KG)), turn = 0;
    while (take > 0) { const id = need.length ? need[turn++ % need.length] : null; let i = id ? vats.lastIndexOf(id) : -1; if (i < 0) i = vats.length - 1; vats.splice(i, 1); take--; if (turn > 400) break; }
    const hall = inHall(), tent = loods.has('tent');
    // De Hal: the vaten standing ready at the mixer (p.feed) come off the stock, tonight's spices first
    let feed = []; if (hall) { if (p.feed === undefined) p.feed = 8; p.feed = Math.max(0, Math.min(p.feed, vats.length, 8)); feed = vats.splice(vats.length - p.feed, p.feed); }
    spare = vats.length;
    const bags = []; for (const bl of econ.BLENDS) { const kg = econ.blendOf(bl.id).kg; for (let k = 0; k < Math.ceil(kg / BAG_KG - 0.01); k++) bags.push(bl.id); }
    const made = Math.floor((p.out + 0.01) / BAG_KG), shipped = hall ? Math.max(0, (p.ship || 0) - transit) * 8 : made;
    const mk = madeIds(made); for (let k = 0; k < Math.min(made, shipped); k++) bags.push(mk[k] || b.id);
    for (let [id, n] of Object.entries(deps.orders && deps.orders() ? deps.orders().taken() : {})) for (let i = bags.length - 1; i >= 0 && n > 0; i--) if (bags[i] === id) { bags.splice(i, 1); n--; } // on an order's pallet by now (js/orders.js)
    const outBags = hall ? Array.from({ length: Math.max(0, Math.min(8, made - (p.ship || 0) * 8)) }, (_, k) => mk[(p.ship || 0) * 8 + k] || b.id) : [];
    const s = `${vats.join()}|${bags.join()}|${hall}|${tent}|${feed.join()}|${outBags.join()}|${heldSpots().join()}`;
    if (s === sig) return; sig = s;
    const rawLoads = [], bagLoads = [];
    for (let i = 0; i < vats.length; i += 4) rawLoads.push({ vats: vats.slice(i, i + 4) });
    for (let i = 0; i < bags.length; i += 8) bagLoads.push({ bags: bags.slice(i, i + 8) });
    for (const pl of places) pl.load = null;
    { const seen = new Set(), front = [], rest = []; for (const l of bagLoads) { if (hall && front.length < 3 && !seen.has(l.bags[0])) { seen.add(l.bags[0]); front.push(l); } else rest.push(l); } bagLoads.splice(0, bagLoads.length, ...front, ...rest); } // by the dock: one pallet of each blend, for whoever collects the orders
    const held = heldSpots(), room = shedPlaces.filter((x) => !held.includes(SHED_SPOTS.indexOf(x.spot))), rawOrder = room.slice(), bagOrder = [8, 9, 6, 7, 4, 5, 2, 3, 0, 1].map((i) => shedPlaces[i]).filter((x) => room.includes(x)), hallPlaces = zone('hall').filter((x) => x.spot !== HALL_SPOTS[4]); // the fifth place is where the orders are packed
    const put = (order, loads, max) => { let n = 0; while (loads.length && n < max) { const pl = order.find((x) => !x.load); if (!pl) break; pl.load = loads.shift(); n++; } };
    if (hall) {
      const fp = zone('feed'); for (let i = 0; i < feed.length; i += 4) fp[i >> 2].load = { vats: feed.slice(i, i + 4) };
      if (outBags.length) zone('out')[0].load = { bags: outBags };
      put(zone('uit'), bagLoads, 3); put(rawOrder, rawLoads, 99); put(hallPlaces.slice().reverse(), bagLoads, 2); put(hallPlaces, rawLoads, 99);
      if (tent) { put(zone('tent'), rawLoads, 99); put(zone('tent').slice().reverse(), bagLoads, 99); }
      put(hallPlaces.slice().reverse(), bagLoads, 99); put(bagOrder, bagLoads, 99);
    } else { put(bagOrder, bagLoads, 4); put(rawOrder, rawLoads, 99); put(bagOrder, bagLoads, 99); } // the door end keeps room for finished bags
    rackQ = [...rawLoads, ...bagLoads]; // what no floor place holds stands in the racking (js/loods.js refreshSlots)
    // a level-1 load with nothing under it drops to the floor
    for (const sp of SHED_SPOTS) { const ps = places.filter((x) => x.spot === sp); if (ps[1] && ps[1].load && !ps[0].load) { ps[0].load = ps[1].load; ps[1].load = null; } }
    for (const pl of places) {
      const l = pl.load; pl.g.visible = !!l && (pl.shed || (pl.zone === 'tent' ? tent : hall)); if (!l) continue;
      const under = pl.level ? places.find((x) => x.spot === pl.spot && x.level === 0).load : null;
      pl.g.position.y = under ? (under.vats ? 1.06 : 0.16 + Math.ceil(under.bags.length / 4) * 0.182) : 0;
      pl.wrapV.visible = !!(l.vats && l.vats.length === 4) && pl.zone !== 'feed'; pl.wrapB.visible = !!(l.bags && l.bags.length === 8) && pl.zone !== 'out';
      pl.m.geometry = loadGeo(l, pl.spot.ry);
    }
    for (const sp of ALL_SPOTS) sp.sol.off = !places.some((x) => x.spot === sp && x.g.visible) && !held.includes(SHED_SPOTS.indexOf(sp));
    hallMarks.visible = hall; tentMarks.visible = tent;
  }
  let spare = 0, transit = 0, rackQ = []; // vaten in stock beyond the ones at the mixer; a bag pallet riding the heftruck
  const floorKg = () => places.filter((x) => x.g.visible && x.zone !== 'feed' && x.zone !== 'out').length * PLACE_KG; // what stands on floor places (the racking shows the rest)
  const topOf = (sp) => { const ps = places.filter((x) => x.spot === sp && x.load); return ps[ps.length - 1] || null; };
  const vatSpots = () => (inHall() ? FEED_SPOTS : SHED_SPOTS).filter((sp) => { const t = topOf(sp); return t && t.load.vats && t.load.vats.length; });
  function outSpot() { // where the next blue bag goes: a bag pallet with room, else the first empty spot from the door end (De Hal: the UIT place by the packing)
    if (inHall()) return OUT_SPOT;
    const held = heldSpots(), FREE = SHED_SPOTS.filter((_, i) => !held.includes(i)), withRoom = FREE.slice().reverse().find((sp) => { const t = topOf(sp); return t && t.load.bags && t.load.bags.length < 8; });
    return withRoom || FREE.slice().reverse().find((sp) => !topOf(sp)) || FREE[FREE.length - 1];
  }
  const standAt = (sp) => ({ x: sp.x + sp.sx, z: sp.z + sp.sz });
  // a pallet in the racking (js/loods.js) shows its real load: four labelled vaten, or blue bags of a blend. Built the first time
  // the slot is filled, so empty racking costs nothing.
  function dressPallet(g, load) {
    let d = g.userData.dress;
    const k = load ? (load.vats ? 'v' + load.vats.join() : 'b' + load.bags.join()) : '';
    if (d && d.k === k) return; if (!d && !load) return;
    if (!d) {
      for (const c of g.children) c.visible = false; // the plain pallet and its coloured block
      d = g.userData.dress = { k: '', m: loadMesh(null, 0) }; g.add(d.m);
      d.wrapV = new THREE.Mesh(geo('wrapV', () => new THREE.BoxGeometry(1.17, 0.62, 1.07)), wrapMat); d.wrapV.position.y = 0.5; g.add(d.wrapV);
      d.wrapB = new THREE.Mesh(geo('wrapB', () => new THREE.BoxGeometry(1.16, 0.4, 0.98)), wrapMat); d.wrapB.position.y = 0.35; g.add(d.wrapB);
    }
    d.k = k; const v = load && load.vats, b = load && load.bags;
    d.m.geometry = loadGeo(load, 0);
    d.wrapV.visible = !!(v && v.length === 4); d.wrapB.visible = !!(b && b.length === 8);
  }

  // ================================================================== the mixers
  const mixers = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); g.position.set(MX, 0, MZ); g.visible = false; scene.add(g); return g; });
  const mixSol = TIER.map((t) => { const s = solid(MX - t.rx, MX + t.rx, MZ - t.rz, MZ + t.rz); s.off = true; return s; });
  const setSol = (o, x0, x1, z0, z1) => Object.assign(o, { minx: x0, maxx: x1, minz: z0, maxz: z1 });
  const spiceTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#e8862a'); gr.addColorStop(1, '#b0481a'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,214,140,.5)'; g.lineWidth = 5; for (let a = 0; a < 3; a++) { g.beginPath(); for (let k = 0; k < 60; k++) { const r = k * 1.05, t = k * 0.12 + a * 2.1; g.lineTo(64 + Math.cos(t) * r, 64 + Math.sin(t) * r); } g.stroke(); } });
  const spiceMat = new THREE.MeshLambertMaterial({ map: spiceTex });
  const spin = [], gauges = [];
  { // tier 0, de kuipmenger: a second-hand bakery floor mixer. Enamel base and column, a head that hangs over a stainless bowl, a turning mixing arm
    const g = mixers[0]; g.scale.setScalar(1.25); const en = new THREE.MeshPhongMaterial({ color: 0xf2e6c4, shininess: 60 }), saf = mt(0xf2b21a);
    box(1.0, 0.24, 1.5, en, 0, 0.12, 0, g); box(1.04, 0.05, 1.54, dark, 0, 0.025, 0, g, false);
    box(0.62, 1.45, 0.46, en, 0, 0.96, -0.5, g); box(0.66, 0.06, 0.5, saf, 0, 0.5, -0.5, g, false); // the column
    box(0.56, 0.36, 1.05, en, 0, 1.66, -0.12, g); box(0.6, 0.06, 1.09, saf, 0, 1.86, -0.12, g, false); cyl(0.2, 0.2, 0.5, dark, 0, 1.66, -0.78, g, 12).rotation.x = Math.PI / 2; // the head and its motor
    const bw = new THREE.Group(); bw.position.set(0, 0.05, 0.22); g.add(bw);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.46, 0.66, 24, 1, true), new THREE.MeshPhongMaterial({ color: 0xc8ced4, shininess: 90, specular: 0x888888, side: THREE.DoubleSide })); bowl.position.y = 0.56; bowl.castShadow = true; bw.add(bowl);
    cyl(0.46, 0.46, 0.04, steel, 0, 0.23, 0, bw, 24); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.585, 0.022, 6, 30), steel); rim.rotation.x = Math.PI / 2; rim.position.y = 0.89; bw.add(rim);
    const s = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), spiceMat); s.rotation.x = -Math.PI / 2; s.position.y = 0.3; bw.add(s); spin.push({ o: s, ax: 'z', v: 0.8 }); g.userData.surf = s;
    // the mixing arm: a shaft down from the head with a paddle frame, turning in the bowl
    const arm = new THREE.Group(); arm.position.set(0, 0, 0.22); g.add(arm); spin.push({ o: arm, ax: 'y', v: 3.2 });
    cyl(0.035, 0.035, 0.75, steel, 0, 1.12, 0, arm, 8); box(0.7, 0.04, 0.04, steel, 0, 0.78, 0, arm, false); for (const x of [-0.33, 0.33]) box(0.04, 0.42, 0.06, steel, x, 0.58, 0, arm, false); box(0.5, 0.04, 0.04, steel, 0, 0.4, 0, arm, false);
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; box(0.014, 0.3, 0.014, dark, Math.cos(a) * 0.6, 1.1, 0.22 + Math.sin(a) * 0.6, g, false); } // the safety cage
    const cage = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.014, 5, 30), dark); cage.rotation.x = Math.PI / 2; cage.position.set(0, 1.25, 0.22); g.add(cage);
    box(0.3, 0.4, 0.04, mt(0x2a2a2e), 0.5, 1.2, -0.3, g, false).rotation.y = Math.PI / 2; box(0.03, 0.08, 0.08, mt(0x40ff60, { emissive: 0x20a030 }), 0.53, 1.3, -0.36, g, false); box(0.03, 0.08, 0.08, mt(0xc2412d), 0.53, 1.3, -0.24, g, false); cyl(0.05, 0.05, 0.04, mt(0xc2412d), 0.54, 1.12, -0.3, g, 10).rotation.z = Math.PI / 2;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.16), lam({ map: deps.signTex([{ t: 'KUIPMENGER 80', size: 40 }], '#1a2f6a', '#f6f0e0', 320, 100) })); sg.position.set(0, 1.66, 0.42); g.add(sg);
  }
  { // tier 1, de Mengmachine: a big tilted saffron drum on a steel frame, open to the south
    const g = mixers[1];
    for (const x of [-0.92, 0.92]) { for (const z of [-0.5, 0.5]) { const l = box(0.09, 1.5, 0.09, dark, x, 0.72, z * 0.9, g); l.rotation.x = z > 0 ? -0.22 : 0.22; } box(0.1, 0.1, 1.1, dark, x, 0.06, 0, g); box(0.16, 0.2, 0.2, dark, x, 1.42, 0, g); }
    box(1.9, 0.08, 0.1, dark, 0, 0.06, -0.5, g);
    const tilt = new THREE.Group(); tilt.position.set(0, 1.42, 0); tilt.rotation.x = 0.72; g.add(tilt);
    const drum = new THREE.Group(); tilt.add(drum); spin.push({ o: drum, ax: 'y', v: 1.6 });
    cyl(0.6, 0.78, 0.5, mt(0xf2b21a), 0, -0.5, 0, drum, 18); cyl(0.78, 0.78, 0.5, mt(0xf2b21a), 0, 0, 0, drum, 18); cyl(0.5, 0.78, 0.5, mt(0xe8a01a), 0, 0.5, 0, drum, 18);
    cyl(0.5, 0.5, 0.03, mt(0x2a1a10), 0, 0.745, 0, drum, 18); cyl(0.42, 0.42, 0.02, spiceMat, 0, 0.75, 0, drum, 18);
    for (let k = 0; k < 3; k++) { const a = k * 2.094; const f = box(0.05, 1.3, 0.12, mt(0xc8900e), Math.cos(a) * 0.79, 0, Math.sin(a) * 0.79, drum, false); f.rotation.y = -a; }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.035, 6, 26), dark); ring.rotation.x = Math.PI / 2; ring.position.y = -0.1; drum.add(ring);
    box(0.42, 0.42, 0.5, mt(0x2a6a3a), 1.2, 0.5, -0.3, g); box(0.2, 0.3, 0.06, mt(0xf2ead8), 1.2, 0.9, 0.0, g); box(0.06, 0.06, 0.03, mt(0x40ff60, { emissive: 0x20a030 }), 1.2, 0.96, 0.04, g, false);
  }
  { // tier 2, de industriële menger: a stainless ribbon blender with a low feed hopper on the south side
    const g = mixers[2];
    for (const [x, z] of [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]]) box(0.1, 0.95, 0.1, steel, x, 0.47, z, g);
    box(2.5, 0.7, 1.1, steel, 0, 1.55, 0, g); const tr = cyl(0.55, 0.55, 2.5, steel, 0, 1.2, 0, g, 18); tr.rotation.z = Math.PI / 2;
    box(2.56, 0.05, 1.16, mt(0xa8aeb4), 0, 1.92, 0, g); for (const x of [-0.7, 0.7]) box(0.5, 0.04, 0.3, dark, x, 1.96, 0, g, false);
    const hop = cyl(0.42, 0.16, 0.5, steel, -0.5, 1.12, 0.74, g, 4); hop.rotation.y = Math.PI / 4; box(0.3, 0.3, 0.3, steel, -0.5, 1.2, 0.56, g, false);
    box(0.5, 0.5, 0.6, mt(0x2a6a3a), 1.5, 1.25, 0, g); const sh = cyl(0.09, 0.09, 0.3, dark, 1.2, 1.25, 0, g, 8); sh.rotation.z = Math.PI / 2; const pul = cyl(0.2, 0.2, 0.06, mt(0xf2b21a), 1.3, 1.25, 0.36, g, 12); pul.rotation.x = Math.PI / 2; spin.push({ o: pul, ax: 'y', v: 4 });
    box(0.4, 0.6, 0.14, mt(0xf2ead8), 0.55, 1.5, 0.62, g); gauges.push(box(0.07, 0.4, 0.02, mt(0xe8862a, { emissive: 0x803000 }), 0.45, 1.5, 0.7, g, false));
    box(0.08, 0.08, 0.03, mt(0x40ff60, { emissive: 0x20a030 }), 0.66, 1.66, 0.7, g, false); box(0.08, 0.08, 0.03, mt(0xc2412d), 0.66, 1.52, 0.7, g, false);
    cyl(0.12, 0.09, 0.3, steel, -1.0, 0.55, 0, g, 8); // the discharge spout on the west end: the scoop place
  }
  // one mesh per kind of material instead of forty boxes and tubes (the tablet draws the hall): colours go into the corners, signs, turning parts and gauges stay loose
  function bake(g, keep = []) {
    g.updateMatrixWorld(true); const inv = g.matrixWorld.clone().invert(), by = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), mm = new THREE.Matrix4();
    g.traverse((o) => { if (!o.isMesh || keep.includes(o) || Array.isArray(o.material) || o.material.map || o.material.transparent) return; const m = o.material, e = m.emissive ? m.emissive.getHex() : 0, k = `${m.type}${m.shininess || 0}/${e}/${m.side}`; if (!by.has(k)) by.set(k, []); by.get(k).push(o); });
    for (const L of by.values()) {
      if (L.length < 2) continue; const pos = [], nor = [], col = [];
      for (const o of L) { const q = o.geometry, ix = q.index, P = q.attributes.position, N = q.attributes.normal, c = o.material.color; mm.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mm);
        for (let i = 0, n = ix ? ix.count : P.count; i < n; i++) { const j = ix ? ix.getX(i) : i; v.fromBufferAttribute(P, j).applyMatrix4(mm); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(N, j).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
        o.parent.remove(o); }
      const q = new THREE.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', col]]) q.setAttribute(n, new THREE.BufferAttribute(new Float32Array(a), 3));
      const mat = L[0].material.clone(); mat.color.setHex(0xffffff); mat.vertexColors = true; const me = new THREE.Mesh(q, mat); me.castShadow = me.receiveShadow = true; g.add(me);
    }
    return g;
  }
  const reuzenmenger = (g, name) => { // tier 3, De Reuzenmenger: a tall stainless vessel on legs, a screw conveyor from a low hopper up to the lid, a ladder, a porthole
    for (let k = 0; k < 4; k++) { const a = Math.PI / 4 + k * Math.PI / 2; box(0.14, 1.0, 0.14, steel, Math.cos(a) * 1.0, 0.5, Math.sin(a) * 1.0, g); }
    cyl(1.15, 0.3, 0.6, steel, 0, 0.75, 0, g, 22); const v = cyl(1.15, 1.15, 1.9, steel, 0, 2.0, 0, g, 22); v.castShadow = true; cyl(0.5, 1.15, 0.3, steel, 0, 3.1, 0, g, 22);
    for (const y of [1.25, 2.0, 2.75]) { const h = new THREE.Mesh(new THREE.TorusGeometry(1.16, 0.03, 6, 30), mt(0x8a9098)); h.rotation.x = Math.PI / 2; h.position.y = y; g.add(h); }
    box(0.5, 0.45, 0.5, mt(0x2a6a3a), 0, 3.48, 0, g); const fan = cyl(0.3, 0.3, 0.06, mt(0xf2b21a), 0, 3.74, 0, g, 12); spin.push({ o: fan, ax: 'y', v: 5 });
    const port = new THREE.Mesh(new THREE.CircleGeometry(0.26, 18), new THREE.MeshLambertMaterial({ map: spiceTex, emissive: 0x602000 })); port.position.set(0.55, 2.0, 1.03); port.rotation.y = 0.5; g.add(port); spin.push({ o: port, ax: 'z', v: 2 });
    const pr = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.035, 6, 20), dark); pr.position.copy(port.position); pr.rotation.y = 0.5; g.add(pr);
    // feed hopper at Naknik height and the screw conveyor up to the lid
    const hop = cyl(0.42, 0.16, 0.5, steel, -0.35, 1.0, 1.6, g, 4); hop.rotation.y = Math.PI / 4; for (const x of [-0.6, -0.1]) box(0.05, 0.8, 0.05, steel, x, 0.4, 1.6, g, false);
    const tube = cyl(0.11, 0.11, 2.5, mt(0xa8aeb4), -0.35, 2.0, 1.12, g, 10); tube.rotation.x = -0.4; box(0.3, 0.26, 0.36, mt(0x2a6a3a), -0.35, 3.2, 0.62, g, false);
    // ladder on the west side
    for (const z of [-0.2, 0.2]) box(0.04, 3.0, 0.04, mt(0xf2b21a), -1.21, 1.5, z, g, false); for (let y = 0.3; y < 3.0; y += 0.3) box(0.03, 0.03, 0.4, mt(0xf2b21a), -1.21, y, 0, g, false);
    box(0.44, 0.7, 0.14, mt(0xf2ead8), 0.95, 1.3, 0.85, g).rotation.y = 0.85; gauges.push(box(0.07, 0.5, 0.02, mt(0xe8862a, { emissive: 0x803000 }), 0.92, 1.3, 0.95, g, false)); gauges[gauges.length - 1].rotation.y = 0.85;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.34), lam({ map: deps.signTex([{ t: name, size: 40 }], '#1a2f6a', '#f6f0e0', 512, 116) })); sg.position.set(0, 2.55, 1.17); g.add(sg);
    return bake(g, [fan, port, gauges[gauges.length - 1]]);
  };
  reuzenmenger(mixers[3], 'DE REUZENMENGER');
  // ---- the late game (js/loods.js 'doseer' and 'lijn2'): De Doseertoren and the second Reuzenmenger, in De Overkapping next to the line
  const TW = { x: HX + TOWER_AT[0], z: HZ + TOWER_AT[1] }, M2 = { x: HX + LIJN2_AT[0], z: HZ + LIJN2_AT[1] };
  const mix2 = new THREE.Group(); mix2.position.set(M2.x, 0, M2.z); mix2.visible = false; scene.add(mix2); reuzenmenger(mix2, 'REUZENMENGER 2');
  const mix2Sol = solid(M2.x - 1.25, M2.x + 1.25, M2.z - 1.25, M2.z + 1.25); mix2Sol.off = true;
  const tower = new THREE.Group(); tower.position.set(TW.x, 0, TW.z); tower.visible = false; scene.add(tower);
  const towerSol = solid(TW.x - 0.95, TW.x + 0.95, TW.z - 0.95, TW.z + 1.55); towerSol.off = true;
  const scrCv = document.createElement('canvas'); scrCv.width = 320; scrCv.height = 200; const scrTex = new THREE.CanvasTexture(scrCv); scrTex.colorSpace = THREE.SRGBColorSpace;
  { const g = tower, blue = mt(0x2a5aa8), yel = mt(0xf2b21a), pale = mt(0xa8aeb4);
    for (const x of [-0.85, 0.85]) for (const z of [-0.85, 0.85]) box(0.12, 4.0, 0.12, blue, x, 2.0, z, g);
    for (const y of [2.0, 3.95]) { for (const z of [-0.85, 0.85]) box(1.7, 0.12, 0.1, blue, 0, y, z, g, false); for (const x of [-0.85, 0.85]) box(0.1, 0.12, 1.7, blue, x, y, 0, g, false); }
    for (const [x, z, c] of [[-0.42, -0.42, ING_COL.paprika], [0.42, -0.42, ING_COL.komijn], [-0.42, 0.42, ING_COL.kurkuma], [0.42, 0.42, ING_COL.knoflook]]) { // the silos, a band in the colour of their spice
      cyl(0.38, 0.38, 1.35, steel, x, 3.2, z, g, 16); cyl(0.38, 0.1, 0.5, steel, x, 2.28, z, g, 16); cyl(0.392, 0.392, 0.34, mt(c), x, 3.3, z, g, 16); cyl(0.12, 0.38, 0.16, pale, x, 3.95, z, g, 16); }
    cyl(0.72, 0.2, 0.75, steel, 0, 1.55, 0, g, 4).rotation.y = Math.PI / 4; box(1.2, 0.08, 1.2, pale, 0, 1.96, 0, g, false); // the weighing hopper under them, hung on its load cells
    for (const x of [-0.62, 0.62]) box(0.1, 0.3, 0.1, yel, x, 1.86, 0, g, false);
    cyl(0.16, 0.16, 0.3, pale, 0, 1.05, 0, g, 10); box(0.7, 0.55, 0.7, mt(0x2a6a3a), 0, 0.6, 0, g); box(1.9, 0.1, 1.9, dark, 0, 0.05, 0, g, false); // the valve, the blower that sends it to the mixers
    box(1.84, 1.18, 0.1, mt(0x1a1c20), 0, 1.2, 1.2, g).rotation.x = -0.85; for (const x of [-0.7, 0.7]) box(0.1, 1.1, 0.1, blue, x, 0.55, 1.2, g); // the console, leaning back so it reads from above
    for (const z of [-0.2, 0.2]) box(0.04, 3.9, 0.04, yel, 0.99, 1.95, z, g, false); for (let y = 0.3; y < 3.9; y += 0.32) box(0.03, 0.03, 0.4, yel, 0.99, y, 0, g, false); // a ladder
    bake(g);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.075), new THREE.MeshBasicMaterial({ map: scrTex })); sc.position.set(0, 1.2 + 0.06 * Math.sin(0.85), 1.2 + 0.06 * Math.cos(0.85)); sc.rotation.x = -0.85; g.add(sc);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.34), lam({ map: deps.signTex([{ t: 'DE DOSEERTOREN', size: 40 }], '#1a2f6a', '#f6f0e0', 512, 104) })); sg.position.set(0, 2.24, 0.92); g.add(sg); }
  // the blow pipe from the tower's top to each mixer's lid: one tube, stretched to wherever the mixer stands
  const pipes = [0, 1].map(() => { const g = new THREE.Group(), m = mt(0xa8aeb4); g.visible = false; scene.add(g); g.userData.run = box(1, 0.14, 0.14, m, 0, 4.25, 0, g, false); g.userData.end = box(0.14, 0.7, 0.14, m, 0, 3.95, 0, g, false); return g; });
  function layPipe(g, x, z) { const dx = x - TW.x, dz = z - TW.z, l = Math.hypot(dx, dz); g.position.set((x + TW.x) / 2, 0, (z + TW.z) / 2); g.rotation.y = -Math.atan2(dz, dx); g.userData.run.scale.x = l; g.userData.end.position.x = l / 2; }
  let scrSig = '';
  function drawScreen() { // what the tower weighs off tonight
    const pl = econ.mixPlan(econ.dayKg()), max = Math.max(1, ...pl.map(([, kg]) => kg)), s = pl.map(([b, kg]) => b.id + kg).join(); if (s === scrSig) return; scrSig = s;
    const g = scrCv.getContext('2d'), W = 320; g.fillStyle = '#08140c'; g.fillRect(0, 0, W, 200); g.fillStyle = '#123a1e'; g.fillRect(0, 0, W, 30); g.fillStyle = '#8af0a0'; g.font = '900 23px Arial'; g.textAlign = 'left'; g.fillText('VANNACHT', 10, 22); g.textAlign = 'right'; g.fillText(`${pl.reduce((a, [, kg]) => a + kg, 0)} KG`, W - 10, 22);
    pl.forEach(([b, kg], i) => { const y = 38 + i * 40; g.fillStyle = BLEND_COL[b.id] || '#c8882a'; g.fillRect(10, y + 24, Math.max(3, (W - 20) * kg / max), 9); g.fillStyle = '#e8ffe8'; g.font = '800 23px Arial'; g.textAlign = 'left'; g.fillText(b.name, 10, y + 19, 205); g.textAlign = 'right'; g.fillText(`${kg} kg`, W - 10, y + 18); });
    scrTex.needsUpdate = true;
  }
  const pourAt = () => { const t = TIER[tier()]; return t === TIER[2] ? { x: MX - 0.5, z: MZ + 1.55 } : t === TIER[3] ? { x: MX - 0.35, z: MZ + 2.35 } : { x: MX, z: MZ + t.rz + 0.5 }; };
  const scoopAt = () => { const t = TIER[tier()], sd = inHall() ? 1 : -1; return { x: MX + sd * (t.rx + (sd > 0 && tier() === 2 ? 1.0 : 0.5)), z: MZ + (tier() === 3 && sd < 0 ? 0.7 : 0.15) }; };

  // ================================================================== packing: the table, then the Inpakmachine
  const table = new THREE.Group(); table.position.set(PX, 0, PZ); table.visible = false; scene.add(table);
  const tableBags = [];
  { const top = new THREE.MeshPhongMaterial({ color: 0xb8bec4, shininess: 70 });
    box(0.9, 0.07, 1.6, top, 0, 0.84, 0, table); for (const [x, z] of [[-0.38, -0.72], [0.38, -0.72], [-0.38, 0.72], [0.38, 0.72]]) box(0.06, 0.84, 0.06, top, x, 0.42, z, table); box(0.8, 0.04, 1.5, mt(0x8a9098), 0, 0.25, 0, table, false);
    cyl(0.24, 0.2, 0.26, mt(0xf2ead8), 0.12, 1.0, -0.5, table, 14); cyl(0.22, 0.22, 0.02, spiceMat, 0.12, 1.12, -0.5, table, 14); // the tub of blend with a scoop
    const sc = box(0.07, 0.05, 0.22, steel, 0.0, 1.16, -0.42, table, false); sc.rotation.set(0.5, 0.6, 0);
    box(0.34, 0.06, 0.3, mt(0xf2ead8), 0.1, 0.9, 0.05, table); box(0.26, 0.012, 0.24, steel, 0.1, 0.94, 0.05, table, false); box(0.14, 0.12, 0.04, mt(0x2a2a2e), 0.1, 0.98, 0.21, table, false); box(0.1, 0.06, 0.01, mt(0x40ff60, { emissive: 0x20a030 }), 0.1, 0.99, 0.235, table, false); // the weegschaal
    for (let k = 0; k < 5; k++) box(0.42, 0.012, 0.3, mt(0x2f62b8), 0.14, 0.885 + k * 0.012, 0.52, table, false); // flat empty bags
    const roll = cyl(0.07, 0.07, 0.1, mt(0xfbf4e2), -0.25, 0.95, 0.6, table, 12); roll.rotation.z = Math.PI / 2; // the roll of labels
    for (let k = 0; k < 2; k++) { const b = makeBag('kip'); b.position.set(-0.2, 0.94 + k * 0.13, -0.1 + k * 0.03); b.rotation.y = k * 0.2; table.add(b); tableBags.push(b); }
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.36), lam({ map: deps.signTex([{ t: 'INPAKTAFEL', size: 44 }], '#1a2f6a', '#f6f0e0', 512, 140) })); sg.position.set(0.52, 2.6, 0); sg.rotation.y = -Math.PI / 2; table.add(sg);
  }
  const mach = new THREE.Group(); mach.position.set(PX, 0, PZ); mach.visible = false; scene.add(mach);
  const beltBags = [];
  { // the Inpakmachine: filler tower at the door end, a belt running north to the pallets
    const blue = mt(0x2a5aa8);
    box(0.85, 1.5, 0.8, steel, 0.02, 0.75, 0.55, mach); box(0.9, 0.08, 0.86, blue, 0.02, 1.54, 0.55, mach, false);
    const hop = cyl(0.46, 0.2, 0.5, steel, -0.05, 1.83, 0.55, mach, 4); hop.rotation.y = Math.PI / 4;
    const lowHop = cyl(0.3, 0.12, 0.36, steel, -0.6, 1.1, 0.55, mach, 4); lowHop.rotation.y = Math.PI / 4; const up = cyl(0.07, 0.07, 1.0, mt(0xa8aeb4), -0.38, 1.5, 0.55, mach, 8); up.rotation.z = -0.62; // feed hopper at Naknik height
    box(0.3, 0.42, 0.05, mt(0xf2ead8), -0.42, 1.2, 0.2, mach, false).rotation.y = Math.PI / 2; box(0.02, 0.08, 0.08, mt(0x40ff60, { emissive: 0x20a030 }), -0.45, 1.32, 0.12, mach, false);
    box(0.6, 0.06, 1.25, mt(0x2a2a2e), 0.05, 0.86, -0.45, mach); box(0.7, 0.1, 1.3, blue, 0.05, 0.78, -0.45, mach, false);
    for (const z of [-1.0, 0.0]) for (const x of [-0.24, 0.34]) box(0.06, 0.78, 0.06, steel, x, 0.39, z, mach);
    for (const z of [-1.05, 0.12]) { const r = cyl(0.06, 0.06, 0.62, steel, 0.05, 0.86, z, mach, 8); r.rotation.z = Math.PI / 2; spin.push({ o: r, ax: 'x', v: -5 }); }
    box(0.5, 0.36, 0.3, blue, 0.05, 1.25, 0.05, mach); cyl(0.08, 0.08, 0.12, mt(0xfbf4e2), 0.36, 1.3, 0.05, mach, 10).rotation.z = Math.PI / 2; // the sealer and its label roll
    for (let k = 0; k < 3; k++) { const b = makeBag('kip'); b.scale.setScalar(0.9); b.position.set(0.05, 0.96, 0); b.visible = false; mach.add(b); beltBags.push({ b, t: -1 }); }
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), lam({ map: deps.signTex([{ t: 'INPAKMACHINE', size: 42 }], '#1a2f6a', '#f6f0e0', 512, 124) })); sg.position.set(0.52, 2.6, -0.2); sg.rotation.y = -Math.PI / 2; mach.add(sg);
  }
  const packSol = solid(PX - 0.5, PX + 0.5, PZ - 0.85, PZ + 0.85); packSol.off = true;
  const machSol = solid(PX - 0.55, PX + 0.5, PZ - 1.15, PZ + 1.0); machSol.off = true;

  // ================================================================== dressing: spice dust on the floor, hazard lines, big bags, empty pallets
  const dustTex = canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
    for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, d = Math.pow(rnd(), 0.7) * 118, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, rad = 6 + rnd() * 22, k = 1 - d / 125; const gr = g.createRadialGradient(x, y, 0, x, y, rad); const c = [[226, 110, 30], [194, 65, 45], [226, 162, 26], [138, 90, 42]][i % 4]; gr.addColorStop(0, `rgba(${c},${0.2 * k})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
    g.fillStyle = 'rgba(120,70,30,.28)'; for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, d = 30 + rnd() * 80; g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(rnd() * 6.3); g.beginPath(); g.ellipse(0, 0, 3.2, 6.5, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, -9, 2.6, 2.6, 0, 0, 7); g.fill(); g.restore(); } // bootprints
  });
  const dustMat = new THREE.MeshBasicMaterial({ map: dustTex, transparent: true, depthWrite: false });
  const hazTex = canvasTex(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.save(); g.beginPath(); g.rect(0, 0, 256, 256); g.rect(14, 14, 228, 228); g.clip('evenodd'); for (let i = -256; i < 512; i += 28) { g.fillStyle = '#f2b21a'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 14, 0); g.lineTo(i + 270, 256); g.lineTo(i + 256, 256); g.fill(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(i + 14, 0); g.lineTo(i + 28, 0); g.lineTo(i + 284, 256); g.lineTo(i + 270, 256); g.fill(); } g.restore(); });
  const flat = (w, d, m, y) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); q.rotation.x = -Math.PI / 2; q.position.y = y; q.visible = false; scene.add(q); return q; };
  const dustMix = flat(5.6, 5.6, dustMat, 0.05), dustPack = flat(3.6, 3.6, dustMat, 0.051), hazard = flat(1, 1, new THREE.MeshBasicMaterial({ map: hazTex, transparent: true, depthWrite: false }), 0.048);
  // (2026-12-06) dust extraction over the feed point: a yellow hood on a grey hose down from the roof duct, so tipping a 50 kg vat
  // of paprika doesn't put the whole loods in a red cloud. It hangs over wherever the vaten go in (pourAt), for every mixer tier.
  const hood = new THREE.Group(); hood.visible = false; scene.add(hood);
  const HOOD_AT = [[0, 1.2], [0, 1.45], [-0.5, 0.95], [-0.35, 1.85]]; // per mixer tier, from the mixer's centre: the bowl's front, the drum's mouth, the feed hopper, the low hopper
  { const hm = new THREE.MeshPhongMaterial({ color: 0xb8bcc0, shininess: 30 }), hose = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.2, 10, 1, true), hm); hose.position.y = 3.35; hood.add(hose);
    for (let k = 0; k < 7; k++) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 4, 12), dark); r.rotation.x = Math.PI / 2; r.position.y = 2.4 + k * 0.3; hood.add(r); } // the ribs
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.34, 0.3, 14, 1, true), new THREE.MeshPhongMaterial({ color: 0xf2c31a, shininess: 40, side: THREE.DoubleSide })); cone.position.y = 2.12; hood.add(cone);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.02, 4, 18), dark); lip.rotation.x = Math.PI / 2; lip.position.y = 1.97; hood.add(lip);
    const duct = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 1.6), mt(0x9aa0a8)); duct.position.set(0, 4.55, -0.7); hood.add(duct); }
  const bigTex = (id) => canvasTex(256, 256, (g) => { const col = '#' + (ING_COL[id] ?? 0xb08a4a).toString(16).padStart(6, '0');
    g.fillStyle = '#ece8dc'; g.fillRect(0, 0, 256, 256); g.globalAlpha = 0.16; g.strokeStyle = '#8a8474'; for (let i = 0; i < 256; i += 5) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } g.globalAlpha = 1;
    g.fillStyle = col; g.fillRect(0, 196, 256, 22); g.fillStyle = '#1a2f6a'; g.textAlign = 'center'; g.font = '900 34px Arial'; g.fillText("EDDY'S", 128, 70); g.fillStyle = '#2a1a0e'; g.font = '900 30px Arial'; g.fillText(ingName(id).toUpperCase(), 128, 120); g.font = '700 22px Arial'; g.fillText('BIG BAG · 500 KG', 128, 160); });
  function bigBag(id, x, z, parent) { // a woven big bag on a pallet: the bulk the Groothandel delivers
    const g = new THREE.Group(); g.position.set(x, 0, z); parent.add(g);
    const d = new THREE.Mesh(geo('deck', () => new THREE.BoxGeometry(1.2, 0.045, 1.0)), deckMat); d.position.y = 0.125; g.add(d); box(1.12, 0.1, 0.92, mt(0x8a6438), 0, 0.05, 0, g, false);
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.05, 0.92), lam({ map: bigTex(id) })); b.position.y = 0.68; b.castShadow = true; g.add(b);
    cyl(0.4, 0.46, 0.06, mt(ING_COL[id] ?? 0xb08a4a), 0, 1.22, 0, g, 14);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = box(0.06, 0.28, 0.02, mt(0x2a5aa8), sx * 0.44, 1.3, sz * 0.4, g, false); l.rotation.z = sx * 0.35; }
    return g;
  }
  function palletStack(n, x, z, parent, ry = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); for (let k = 0; k < n; k++) { const d = new THREE.Mesh(geo('deck', () => new THREE.BoxGeometry(1.2, 0.045, 1.0)), deckMat); d.position.set(((k * 7) % 3 - 1) * 0.015, 0.125 + k * 0.145, ((k * 5) % 3 - 1) * 0.015); d.castShadow = true; g.add(d); box(1.14, 0.1, 0.94, mt(0x8a6438), d.position.x, 0.05 + k * 0.145, d.position.z, g, false); } return g; }
  const hallDress = new THREE.Group(); hallDress.visible = false; scene.add(hallDress);
  [['paprika', -10.1, 6.2], ['komijn', -8.8, 6.2], ['knoflook', -10.1, 5.0]].forEach(([id, x, z]) => bigBag(id, HX + x, HZ + z, hallDress));
  palletStack(9, HX + 9.9, HZ + 6.1, hallDress); 
  const hallDressSol = [solid(HX - 10.75, HX - 8.15, HZ + 4.45, HZ + 6.75), solid(HX + 9.25, HX + 10.55, HZ + 5.55, HZ + 6.75)]; hallDressSol.forEach((x) => { x.off = true; });
  const shedDress = palletStack(6, -9.9, -8.05, scene); shedDress.visible = false; const shedDressSol = solid(-10.55, -9.25, -8.6, -7.5); shedDressSol.off = true; // (2026-12-06) out of the front corner: the weeg- en zeefhoek stands there now (js/weegzeef.js); later that day out from in front of the kantoor door, into the new west front corner

  // ================================================================== the production board on the back wall
  const boardCv = document.createElement('canvas'); boardCv.width = 640; boardCv.height = 256;
  const boardTex = new THREE.CanvasTexture(boardCv); boardTex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.32), new THREE.MeshBasicMaterial({ map: boardTex })); board.position.set(-0.75, 3.55, -20.8); board.visible = false; scene.add(board);
  // in De Hal it hangs from the roof on two chains over the line, between the mixer and the racking aisle (Tristan 2026-11-27)
  const chains = new THREE.Group(); chains.visible = false; scene.add(chains); for (const x of [-1.1, 1.1]) box(0.03, 0.34, 0.03, dark, x, 4.63, 0, chains, false); box(2.75, 0.06, 0.06, dark, 0, 4.48, 0, chains, false);
  const BOARD = { shed: [-0.75, 3.55, -20.8], hall: [HX + 1.0, 3.95, HZ - 2.3] };
  // Tristan 2026-11-27: at first the day's orders are chalked on a blackboard in a wooden frame; once the business takes off
  // (De Hal built, or rank Kruidenhandelaar) Eddy hangs a big flat-screen TV instead. It stays a TV after that.
  const frame = new THREE.Group(); board.add(frame);
  const wood = mt(0x7a5232), woodD = mt(0x5a3a22);
  for (const [w, h, x, y] of [[3.5, 0.1, 0, 0.71], [3.5, 0.1, 0, -0.71], [0.1, 1.52, -1.7, 0], [0.1, 1.52, 1.7, 0]]) box(w, h, 0.07, wood, x, y, 0.01, frame, false);
  box(3.3, 0.06, 0.12, woodD, 0, -0.79, 0.06, frame, false); for (const [x, c] of [[-0.9, 0xf4f2ec], [-0.75, 0xf2c31a], [0.4, 0xf4f2ec]]) { const ch = box(0.1, 0.025, 0.025, mt(c), x, -0.75, 0.08, frame, false); ch.rotation.y = 0.3; } // the chalk tray, a few sticks
  box(0.32, 0.1, 0.06, mt(0xd8d0c0), 1.1, -0.76, 0.08, frame, false); // a sponge
  const tv = new THREE.Group(); board.add(tv);
  box(3.44, 1.46, 0.09, mt(0x141518), 0, 0, -0.05, tv, false); box(3.44, 0.05, 0.1, mt(0x2a2c30), 0, -0.71, -0.04, tv, false); box(0.05, 0.02, 0.02, new THREE.MeshBasicMaterial({ color: 0x40ff60 }), 1.6, -0.71, 0.01, tv, false); // the bezel, a power light
  const tvOn = () => { const p = P(); if (!p.tv && (loods.has('hal') || (deps.rank && deps.rank() >= 2))) { p.tv = 1; boardSig = ''; if (deps.toast) deps.toast('DE GROTE TV', "The chalkboard comes down: Eddy hangs a big flat-screen TV with today's orders on it. It's a real business now.", 4.5); } return !!p.tv; };
  let boardSig = '';
  function goodsRows() { const G = deps.goods && deps.goods(); if (!G) return []; const st = G.state(), out = [], hh = (h) => `${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}`;
    for (const k of ['in', 'out']) { const j = st[k]; if (!j) continue; out.push({ k, t: `${k === 'in' ? 'In' : 'Uit'} ${hh(G.SLOTS[k][0])}: ${Math.round(j.kg)} kg`, done: j.st === 'done', here: j.st === 'here' ? Math.round(j.prog * 100) : -1 }); }
    const O = deps.orders && deps.orders(), c = O && O.count(); if (c && c.all) { const u = out.find((r) => r.k === 'out'), t = `Uit 16:00: ${c.done}/${c.all} klaar`; if (u) u.t = t; else out.push({ k: 'out', t, done: false, here: -1 }); } return out; }
  function drawBoard() {
    const e = econ.ensure(), p = P(), T = target(), b = blend(e.order), n = econ.mixers(), isTv = tvOn(), rows = goodsRows(), more = econ.chosen().length > 2 ? econ.chosen().map((x) => x.name).join(' · ') : '';
    const s = [isTv, more, e.order, T, Math.round(p.out * 2), econ.placesUsed(), econ.places(), n, helpKg(), JSON.stringify(rows), e.day].join();
    if (s === boardSig) return; boardSig = s; frame.visible = !isTv; tv.visible = isTv;
    const g = boardCv.getContext('2d'), W = 640, H = 256, done = Math.min(T, p.out), k = T ? done / T : 0, c = (v) => String(v).replace('.', ',');
    const status = T ? `${c(done)} / ${T} kg in blauwe zakken` : n || helpKg() ? 'Geen voorraad voor deze mix' : 'Nog geen Naknikim aan het werk';
    const foot = [`Opslag ${econ.placesUsed()} / ${econ.places()} plaatsen`, helpKg() ? `Eddy hielp: +${c(helpKg())} kg` : `${n} Naknik${n === 1 ? '' : 'im'}`];
    if (!isTv) { // ---- the chalkboard
      g.fillStyle = '#25352d'; g.fillRect(0, 0, W, H);
      let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
      g.globalAlpha = 0.07; g.fillStyle = '#f4f2ec'; for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 30 + rnd() * 70, 8 + rnd() * 18, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; // old wiped-out chalk
      const chalk = (t, x, y, size, col = '#f2f0e6', al = 'left') => { g.font = `700 ${size}px "Segoe Print", "Comic Sans MS", "Chalkboard SE", cursive`; g.textAlign = al; g.fillStyle = col; g.globalAlpha = 0.92; g.fillText(t, x, y); g.globalAlpha = 0.35; g.fillText(t, x + 1, y + 1); g.globalAlpha = 1; };
      chalk('BESTELLINGEN', 22, 42, 30, '#f2e08a'); chalk(`dag ${e.day}`, W - 22, 40, 22, '#f2f0e6', 'right');
      g.strokeStyle = 'rgba(242,240,230,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(22, 52); g.lineTo(250, 50); g.stroke();
      chalk(b.name, 22, 94, 30);
      g.strokeStyle = 'rgba(242,240,230,.85)'; g.lineWidth = 3; g.strokeRect(22, 106, W - 44, 30); // the bar: a chalk outline, hatched as it fills
      if (k > 0) { g.save(); g.beginPath(); g.rect(22, 106, (W - 44) * k, 30); g.clip(); g.lineWidth = 3; g.strokeStyle = 'rgba(242,224,138,.85)'; for (let x = 10; x < W; x += 11) { g.beginPath(); g.moveTo(x, 138); g.lineTo(x + 16, 104); g.stroke(); } g.restore(); }
      chalk(status, W / 2, 162, 20, '#f2f0e6', 'center');
      rows.forEach((r, i) => { const x = 22 + i * 310; chalk(r.t, x, 200, 21, r.done ? '#9ad08a' : r.here >= 0 ? '#f2e08a' : '#f2f0e6'); if (r.done) { g.strokeStyle = '#9ad08a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 230, 190); g.lineTo(x + 238, 199); g.lineTo(x + 254, 180); g.stroke(); } else if (r.here >= 0) chalk(`${r.here}%`, x + 236, 200, 19, '#f2e08a'); });
      if (!rows.length) chalk('Geen vrachtwagens vandaag', 22, 200, 19, 'rgba(242,240,230,.7)');
      chalk(foot[0], 22, 240, 18, 'rgba(242,240,230,.8)'); chalk(foot[1], W - 22, 240, 18, 'rgba(242,240,230,.8)', 'right');
    } else { // ---- the big TV: a glossy dashboard
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0e2a52'); bg.addColorStop(1, '#06162e'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      const hd = g.createLinearGradient(0, 0, 0, 52); hd.addColorStop(0, '#5b9ae8'); hd.addColorStop(0.5, '#2a5aa8'); hd.addColorStop(1, '#1a3f86'); g.fillStyle = hd; g.fillRect(0, 0, W, 52); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, 0, W, 22);
      g.fillStyle = '#fff'; g.font = '900 30px Arial'; g.textAlign = 'left'; g.fillText("EDDY'S · BESTELLINGEN", 18, 37); g.textAlign = 'right'; g.font = '700 22px Arial'; g.fillText(`dag ${e.day}`, W - 18, 36);
      g.textAlign = 'left'; g.fillStyle = '#ffd97a'; g.font = `900 ${more ? 26 : 32}px Arial`; g.fillText(more || b.name, 18, 92, W - 36);
      g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(18, 104, W - 36, 36, 18); g.fill();
      if (k > 0) { const gr = g.createLinearGradient(0, 104, 0, 140); gr.addColorStop(0, '#9ef08a'); gr.addColorStop(0.5, '#3ac04a'); gr.addColorStop(1, '#22882e'); g.fillStyle = gr; g.beginPath(); g.roundRect(18, 104, Math.max(36, (W - 36) * k), 36, 18); g.fill(); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.roundRect(24, 107, Math.max(24, (W - 36) * k - 12), 12, 6); g.fill(); }
      g.fillStyle = '#fff'; g.font = '800 21px Arial'; g.textAlign = 'center'; g.fillText(status, W / 2, 129);
      rows.forEach((r, i) => { const x = 18 + i * 308; g.fillStyle = r.done ? 'rgba(58,192,74,.25)' : r.here >= 0 ? 'rgba(242,195,26,.22)' : 'rgba(255,255,255,.08)'; g.beginPath(); g.roundRect(x, 156, 296, 40, 10); g.fill();
        g.fillStyle = r.k === 'in' ? '#e8862c' : '#5b9ae8'; g.fillRect(x + 10, 166, 8, 20); g.fillStyle = '#fff'; g.font = '700 20px Arial'; g.textAlign = 'left'; g.fillText(r.t, x + 28, 183); g.textAlign = 'right'; g.fillText(r.done ? '✓' : r.here >= 0 ? `${r.here}%` : '', x + 284, 183); });
      if (!rows.length) { g.fillStyle = 'rgba(255,255,255,.6)'; g.font = '700 19px Arial'; g.textAlign = 'left'; g.fillText('Geen vrachtwagens vandaag', 18, 183); }
      g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 18px Arial'; g.textAlign = 'left'; g.fillText(foot[0], 18, 236); g.textAlign = 'right'; g.fillText(foot[1], W - 18, 236);
    }
    boardTex.needsUpdate = true;
  }

  // ================================================================== Eddy helps
  const held = new THREE.Group(); held.position.set(0, 1.0, 0.44); held.visible = false; player.add(held);
  const heldVat = makeVat('paprika'); heldVat.scale.setScalar(0.85); heldVat.children.forEach((c) => { c.position.y -= 0.41; }); held.add(heldVat);
  const heldBag = makeBag('kip'); held.add(heldBag);
  let hold = null; // {kind: 'vat'|'zak', id}
  const setHold = (h) => { hold = h; held.visible = !!h; heldVat.visible = !!h && h.kind === 'vat'; heldBag.visible = !!h && h.kind === 'zak'; if (h && h.kind === 'vat') heldVat.userData.set(h.id); if (h && h.kind === 'zak') heldBag.userData.set(h.id); };
  const V = (x, z) => new THREE.Vector3(x, 0, z), far = new THREE.Vector3(0, -99, 0);
  const active = () => state.table && !deps.away();
  const nearSpot = (list, r = 1.7) => { let best = null, bd = r; for (const sp of list) { const s = standAt(sp), d = Math.hypot(s.x - player.position.x, s.z - player.position.z); if (d < bd) { bd = d; best = sp; } } return best; };
  const streams = [];
  function stream(x, y, z, toY, col) { const m = new THREE.Mesh(geo('str', () => { const s = new THREE.CylinderGeometry(0.04, 0.07, 1, 6); s.translate(0, -0.5, 0); return s; }), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, depthWrite: false })); m.position.set(x, y, z); m.scale.y = Math.max(0.1, y - toY); scene.add(m); streams.push({ m, t: 1.1 }); }
  const comma = (n) => String(n).replace('.', ',');
  function liftVat(sp) {
    const p = P(), t = topOf(sp); if (!t || !t.load.vats) return;
    if (p.eddy * HELP_KG >= helpMax()) return deps.toast('GENOEG GESJOUWD', `You tipped ${p.eddy} vaten today (+${comma(helpMax())} kg). The Naknikim do the rest; your back says thanks.`, 3);
    const need = tonightNeeds();
    const id = t.load.vats.slice().reverse().find((v) => need.includes(v)) || t.load.vats[t.load.vats.length - 1];
    p.vat += VAT_KG; if (inHall()) p.feed = Math.max(0, (p.feed || 0) - 1); setHold({ kind: 'vat', id }); deps.beep(300, 0.08, 'triangle', 0.04); sig = ''; layout();
  }
  function tipVat() {
    const p = P(), f = pourAt(), id = hold.id; setHold(null);
    stream(f.x, 1.5, f.z - 0.45, TIER[tier()].ty, ING_COL[id] ?? 0xc8641e);
    p.mix += VAT_KG; p.eddy++; skXp(10, 'Another vat in the mixer.'); deps.beep(180, 0.35, 'sawtooth', 0.03); deps.beep(520, 0.12, 'triangle', 0.04);
    const T = target();
    deps.toast('MEEHELPEN', T ? `A vat of ${ingName(id)} into ${TIER[tier()].name.toLowerCase()}: <b>+${comma(HELP_KG)} kg</b> in tonight's batch (${comma(helpKg())} / ${helpMax()} kg from your own hands today).` : `In it goes. But there is no stock for a full ${blend(econ.ensure().order).name}: order what's missing at the Kruidenbeurs.`, 3.2);
    deps.save();
  }
  function fillBag() {
    const p = P();
    if (machine()) { if (p.belt < 1) return deps.toast('INPAKMACHINE', p.mix >= BAG_KG ? 'The belt is empty: a Naknik has to feed the hopper first (or wait a moment).' : 'Nothing to pack: the mixer is empty. Tip a vat in first.', 2.6); p.belt--; }
    else { if (p.mix < BAG_KG) return deps.toast('INPAKTAFEL', 'The tub is empty: tip a vat into the mixer first.', 2.4); p.mix -= BAG_KG; p.sc += BAG_KG; }
    setHold({ kind: 'zak', id: econ.ensure().order }); deps.beep(700, 0.07, 'triangle', 0.04);
  }
  function stackBag() {
    const p = P(); setHold(null); p.out += BAG_KG; skXp(4, 'Another blue bag on the pallet.'); deps.beep(240, 0.1, 'square', 0.03); sig = ''; layout();
    if (p.pep < PEP_MAX && deps.pep) { p.pep++; deps.pep(1); deps.toast('ZAK OP DE PALLET', `${blend(econ.ensure().order).name}, 25 kg, label straight. The Naknikim see the boss work: mood up.`, 2.2); }
    deps.save();
  }
  deps.addInteract({ pos: () => { if (!active() || hold) return far; const sp = nearSpot(vatSpots()); return sp ? V(standAt(sp).x, standAt(sp).z) : far; }, r: 1.7, enabled: () => active() && !hold && !!nearSpot(vatSpots()),
    label: () => { const t = topOf(nearSpot(vatSpots())); return `Lift a vat · ${[...new Set(t.load.vats)].map(ingName).join(', ')}`; }, act: () => liftVat(nearSpot(vatSpots())) });
  deps.addInteract({ pos: () => (active() ? V(pourAt().x, pourAt().z) : far), r: 1.9, enabled: () => active(),
    label: () => (hold && hold.kind === 'vat' ? `Tip the vat of ${ingName(hold.id)} into ${TIER[tier()].name.toLowerCase()}` : `${TIER[tier()].name} · ${comma(Math.round(P().mix * 10) / 10)} kg of ${blend(econ.ensure().order).name} in it`),
    act: () => (hold && hold.kind === 'vat' ? tipVat() : deps.toast(TIER[tier()].name.toUpperCase(), 'The Naknikim tip vaten of raw spice in here; the blend goes to the packing table and into blue bags. Lift a vat from the pallets and help: every vat you tip adds to tonight\'s batch.', 4.5)) });
  deps.addInteract({ pos: () => (active() && !hold ? V(PX - 0.95, PZ + (machine() ? -0.7 : 0)) : far), r: 1.5, enabled: () => active() && !hold, label: () => (machine() ? `Take a blue bag off the belt (${P().belt})` : 'Fill a blue bag · scoop, weigh, label'), act: fillBag });
  deps.addInteract({ pos: () => { if (!active() || !hold) return far; const s = standAt(hold.kind === 'zak' ? outSpot() : (nearSpot(inHall() ? FEED_SPOTS : SHED_SPOTS, 99) || SHED_SPOTS[0])); return V(s.x, s.z); }, r: 1.7, enabled: () => active() && !!hold && (hold.kind === 'zak' || Math.hypot(pourAt().x - player.position.x, pourAt().z - player.position.z) > 1.9),
    label: () => (hold.kind === 'zak' ? 'Stack the bag on the pallet' : 'Put the vat back'), act: () => { if (hold.kind === 'zak') stackBag(); else { P().vat = Math.max(0, P().vat - VAT_KG); if (inHall()) P().feed = (P().feed || 0) + 1; setHold(null); sig = ''; layout(); } } });

  if (deps.openMeng) deps.addInteract({ pos: () => (tower.visible && active() && !hold ? V(TW.x, TW.z + 2.1) : far), r: 1.5, enabled: () => tower.visible && active() && !hold, label: () => `De Doseertoren · tonight's blends (${econ.chosen().length} of ${econ.mixMax()})`, act: () => deps.openMeng() });

  // ================================================================== what the Naknikim can do here (js/naknikwork.js)
  function stations() {
    if (!state.table) return [];
    const p = P(), T = target(), out = [], pa = pourAt(), sa = scoopAt(), t = TIER[tier()], hall = inHall(), area = hall ? 'hall' : 'shed', spots = hall ? FEED_SPOTS : SHED_SPOTS;
    if (p.vat < T - 0.01) for (const sp of vatSpots()) { const s = standAt(sp), top = topOf(sp);
      out.push({ key: `vat${spots.indexOf(sp)}`, prod: 'vat', carry: hall ? 'kar' : 'vat', kind: 'vat', area, far: true, x: s.x, z: s.z, fx: sp.x, fz: sp.z, h: top.level ? 'mid' : 'floor', grab: true,
        onGrab: () => { const need = tonightNeeds(); const vs = (top.load && top.load.vats) || []; /* another Naknik may have emptied this spot since the list was built */ carryVat = vs.slice().reverse().find((v) => need.includes(v)) || vs[vs.length - 1] || 'paprika'; P().vat += VAT_KG; if (hall) P().feed = Math.max(0, (P().feed || 0) - 1); sig = ''; return ING_COL[carryVat]; } }); }
    out.push({ key: 'menger', prod: 'mixer', kind: 'machine', area, far: true, x: pa.x, z: pa.z, fx: pa.x, fz: pa.z - 1, h: 'pour', pour: true, ty: t.ty, onPour: () => { P().mix += VAT_KG; } });
    if (mix2.visible) out.push({ key: 'menger2', prod: 'mixer', kind: 'machine', area, far: true, x: M2.x - 0.35, z: M2.z + 2.35, fx: M2.x - 0.35, fz: M2.z + 1.35, h: 'pour', pour: true, ty: TIER[3].ty, onPour: () => { P().mix += VAT_KG; } });
    if (p.mix >= BAG_KG && p.sc < T - 0.01) out.push({ key: 'schep', prod: 'scoop', carry: 'emmer', kind: 'machine', area, far: true, x: sa.x, z: sa.z, fx: MX, fz: sa.z, h: 'mid', grab: true, onGrab: (W) => { const q = P(), n = Math.max(1, Math.min(lot(), Math.floor(q.mix / BAG_KG))); W.lot = n; q.mix = Math.max(0, q.mix - BAG_KG * n); q.sc += BAG_KG * n; return 0xd0742a; } });
    if (machine()) {
      out.push({ key: 'trechter', prod: 'hopper', kind: 'machine', area, far: true, x: PX - 1.05, z: PZ + 0.55, fx: PX, fz: PZ + 0.55, h: 'pour', pour: true, ty: 1.1, onPour: (m) => { const W = m && m.userData.work, n = (W && W.lot) || 1; P().belt += n; let k = 0; for (const f of beltBags) if (f.t < 0 && !f.w && k < n) f.w = 0.01 + k++ * 0.9; } }); // they drop onto the belt one after the other
      if (p.belt >= 1) out.push({ key: 'band', prod: 'belt', carry: lot() > 1 ? 'karB' : 'zak', kind: 'machine', area, far: true, x: PX - 0.95, z: PZ - 0.9, fx: PX, fz: PZ - 0.9, h: 'mid', grab: true, onGrab: (W) => { const q = P(), n = Math.max(1, Math.min(lot(), Math.floor(q.belt))); W.lot = n; karBags = n; cartId = null; q.belt = Math.max(0, q.belt - n); return 0x2a5aa8; } });
    } else out.push({ key: 'inpak', prod: 'pack', kind: 'machine', area, far: true, x: PX - 0.95, z: PZ, fx: PX, fz: PZ, h: 'mid' });
    const os = outSpot(), s = standAt(os), top = topOf(os);
    out.push({ key: 'uit', prod: 'out', kind: 'pile', area, far: true, x: s.x, z: s.z, fx: os.x, fz: os.z, h: top && top.level ? 'mid' : 'floor', onDrop: (m) => { const W = m && m.userData.work, n = (machine() && W && W.lot) || 1; if (W) W.lot = 0; P().out += BAG_KG * n; sig = ''; } });
    if (hall) { // hauling: a wrapped pallet on the hand pallet truck, from the shed or the tent to the hall floor or the racking
      const srcs = [...SHED_SPOTS, ...TENT_SPOTS].filter((sp) => { const tp = topOf(sp); return tp && tp.g.visible && tp.load.vats && tp.load.vats.length === 4 && tp.level === 0 && places.filter((x) => x.spot === sp && x.load).length === 1; });
      srcs.slice(0, 6).forEach((sp) => { const st = standAt(sp), sd = sp.zone === 'tent' ? 0.5 : 0; out.push({ key: `haulA${ALL_SPOTS.indexOf(sp)}`, prod: 'haulA', carry: 'jack', kind: 'pallet', area, far: true, x: st.x - (sp.zone === 'tent' ? 0 : 0.5), z: st.z - sd, fx: sp.x, fz: sp.z, h: 'mid', grab: true, onGrab: () => { const t = topOf(sp); haulIds = (t && t.load.vats) || []; /* bags may stand here by now, or nothing */ return ING_COL[haulIds[0]] ?? null; } }); });
      const bays = loods.bays || [], n = loods.ensure().racks;
      for (let i = 1; i < Math.min(n, 7); i++) { const f = bays[i].front; out.push({ key: `haulB${i}`, prod: 'haulB', kind: 'rack', area, far: true, x: f.x, z: f.z + 1.75, fx: f.x, fz: f.z, h: 'mid' }); }
      HALL_SPOTS.slice(0, 4).forEach((sp, i) => { const st = standAt(sp); out.push({ key: `haulH${i}`, prod: 'haulB', kind: 'pallet', area, far: true, x: st.x, z: st.z - 0.6, fx: sp.x, fz: sp.z, h: 'mid' }); });
    }
    return out;
  }
  // where the line's own three stand in De Hal (js/naknikwork.js dealPosts): between the vaten and the feed point, at the hopper, by the UIT pallet
  function linePosts() {
    if (!state.table || !inHall() || !lineBusy() || deps.away()) return [];
    const p = pourAt(), f = standAt(FEED_SPOTS[0]), o = standAt(OUT_SPOT), m = machine();
    return [{ role: 'tip', x: (p.x + f.x) / 2, z: (p.z + f.z) / 2 + 0.3, fx: MX, fz: MZ }, { role: 'feed', x: PX - 1.7, z: PZ + (m ? 1.0 : 0.6), fx: PX, fz: PZ }, { role: 'stack', x: o.x - 0.6, z: (o.z + PZ - 0.9) / 2, fx: PX, fz: PZ - 0.9 }, ...(mix2.visible ? [{ role: 'tip2', x: M2.x + 1.3, z: M2.z + 2.5, fx: M2.x, fz: M2.z }] : [])]; // the second mixer has its own man
  }
  const bagSpots = () => ALL_SPOTS.filter((sp) => sp !== OUT_SPOT && (inHall() ? sp.zone === 'uit' || sp.zone === 'hall' : sp.zone === 'shed')).filter((sp) => { const t = topOf(sp); return t && t.load.bags; });
  // where a Naknik gets the bags of a blend for an order: the pallets by the dock, any other floor pallet of it, the racking, the UIT place
  function bagSource(id) {
    const has = bagSpots().filter((sp) => topOf(sp).load.bags.includes(id)), sp = has.find((x) => x.zone === 'uit') || has[0];
    if (sp) { const s = standAt(sp); return { x: s.x, z: s.z, fx: sp.x, fz: sp.z }; }
    const o = topOf(OUT_SPOT); if (inHall() && o && o.load.bags.includes(id)) { const s = standAt(OUT_SPOT); return { x: s.x, z: s.z, fx: OUT_SPOT.x, fz: OUT_SPOT.z }; }
    const n = loods.ensure().racks; if (inHall() && n > 1) { const f = loods.bays[1 + Math.floor(Math.random() * Math.min(n - 1, 5))].front; return { x: f.x, z: f.z + 1.3, fx: f.x, fz: f.z }; }
    const s = standAt(outSpot()), q = outSpot(); return { x: s.x, z: s.z, fx: q.x, fz: q.z };
  }
  // bags a man moves in one go: one at the kuipmenger, up to five on a steekwagen when the batch runs into tonnes, or the line would never
  // get through it in a day (late-game playtest 2026-12-26: 2.256 kg to do, 75 kg packed)
  const lot = () => (machine() ? Math.max(1, Math.min(5, Math.ceil(target() / 800))) : 1);
  const lineBusy = () => state.table && P().out < target() - 0.01;

  // ================================================================== per frame
  // ---- De Hal: the heftruck keeps the line going (a Naknik drives it, js/loods.js forkJob). No heftruck, or Eddy on it: after a
  // moment the pallets get there anyway (a Naknik with the hand pallet truck)
  const jobs = { feed: 0, out: 0, feedWait: 0, outWait: 0, t: 0 };
  function logistics(dt) {
    jobs.t -= dt; if (jobs.t > 0) return; jobs.t = 1;
    const p = P(), T = target(), made = Math.floor((p.out + 0.01) / BAG_KG);
    if (!jobs.feed && (p.feed || 0) <= 4 && spare > 0 && p.vat < T - 0.01) {
      const from = loods.rackPick ? loods.rackPick() : null, sp = FEED_SPOTS[(p.feed || 0) > 0 ? 1 : 0], add = () => { const q = P(); q.feed = (q.feed || 0) + Math.min(4, spare); sig = ''; jobs.feed = 0; jobs.feedWait = 0; };
      const need = tonightNeeds();
      if (from && loods.forkJob({ from, to: sp.stop, col: ING_COL[need[0]] ?? 0xc2412d, onDrop: add, onAbort: () => { jobs.feed = 0; } })) jobs.feed = 1;
      else if ((jobs.feedWait += 1) > 7) add();
    }
    if (!jobs.out && made - (p.ship || 0) * 8 >= 8) {
      const to = UIT_SPOTS.find((u) => !topOf(u)) || UIT_SPOTS[0], go = () => { const q = P(); q.ship = (q.ship || 0) + 1; sig = ''; };
      if (loods.forkJob && loods.forkJob({ from: OUT_SPOT.stop, to: to.stop, col: 0x2a5aa8, onLift: () => { go(); transit = 1; }, onDrop: () => { transit = 0; sig = ''; jobs.out = 0; jobs.outWait = 0; }, onAbort: () => { transit = 0; sig = ''; jobs.out = 0; } })) jobs.out = 1;
      else if ((jobs.outWait += 1) > 7) { go(); jobs.outWait = 0; }
    }
  }
  let slow = 0, shown = -1, wasTable = null, wasMach = null, wasHall = null, wasLate = '', run = 0;
  // ---- Inrichten (js/inrichten.js): the mixer and the packing stand where Eddy puts them
  // these move (into De Hal, or wherever Eddy puts them): js/main.js whCull must not file them under the shed's interior
  for (const o of [...mixers, table, mach, dustMix, dustPack, hazard, hood, board, chains, mix2, tower, ...pipes]) o.userData.mobile = true;
  function setSite(room, o) { Object.assign(SITE[room], o); wasTable = null; update(0); }
  const footprint = () => { const t = TIER[tier()]; return { mixer: [-t.rx, t.rx, -t.rz, t.rz], pack: machine() ? [-0.55, 0.5, -1.15, 1.0] : [-0.5, 0.5, -0.85, 0.85] }; };
  const standPts = () => ({ mixer: [pourAt(), scoopAt()], pack: machine() ? [{ x: PX - 1.05, z: PZ + 0.55 }, { x: PX - 0.95, z: PZ - 0.9 }] : [{ x: PX - 0.95, z: PZ }] });
  function update(dt) {
    const on = !!state.table, tr = tier(), mc = machine(), hl = inHall(), tw = on && hl && loods.has('doseer'), l2 = tw && loods.has('lijn2'), late = `${tw}${l2}`;
    if (late !== wasLate || on !== wasTable || tr !== shown || mc !== wasMach || hl !== wasHall) {
      wasLate = late; wasTable = on; shown = tr; wasMach = mc; wasHall = hl;
      const S = SITE[hl ? 'hall' : 'shed']; MX = S.mx; MZ = S.mz; PX = S.px; PZ = S.pz; // the line stands in the shed, or on the hall floor
      mixers.forEach((g, i) => { g.position.set(MX, 0, MZ); setSol(mixSol[i], MX - TIER[i].rx, MX + TIER[i].rx, MZ - TIER[i].rz, MZ + TIER[i].rz); });
      table.position.set(PX, 0, PZ); mach.position.set(PX, 0, PZ); setSol(packSol, PX - 0.5, PX + 0.5, PZ - 0.85, PZ + 0.85); setSol(machSol, PX - 0.55, PX + 0.5, PZ - 1.15, PZ + 1.0); sig = '';
      mixers.forEach((g, i) => { g.visible = on && i === tr; mixSol[i].off = !(on && i === tr); });
      dustMix.visible = dustPack.visible = hazard.visible = hood.visible = on; { const o = HOOD_AT[tr]; hood.position.set(MX + o[0], 0, MZ + o[1]); hood.scale.y = hl ? 0.94 : 1; } // the hood hangs over the feed point of this tier
      dustMix.position.set(MX, 0.05, MZ + 0.5); dustPack.position.set(PX - 0.4, 0.051, PZ); hazard.position.set(MX, 0.048, MZ); hazard.scale.set(TIER[tr].rx * 2 + 0.7, TIER[tr].rz * 2 + 0.7, 1);
      hallDress.visible = hl; hallDressSol.forEach((x) => { x.off = !hl; }); shedDress.visible = on; shedDressSol.off = !on;
      tower.visible = tw; towerSol.off = !tw; mix2.visible = l2; mix2Sol.off = !l2; pipes[0].visible = tw; pipes[1].visible = l2; if (tw) layPipe(pipes[0], MX, MZ); if (l2) layPipe(pipes[1], M2.x, M2.z);
      table.visible = on && !mc; packSol.off = !(on && !mc); mach.visible = on && mc; machSol.off = !(on && mc); board.visible = on;
      board.position.set(...BOARD[hl ? 'hall' : 'shed']); board.scale.setScalar(hl ? 0.8 : 1); chains.position.set(board.position.x, 0, board.position.z - 0.02); chains.visible = on && hl;
    }
    if (deps.away()) { if (hold) setHold(null); return; }
    slow -= dt; if (slow <= 0) { slow = 0.4; layout(); if (on) drawBoard(); if (tw) drawScreen(); const o = econ.ensure().order; tableBags.forEach((b) => b.userData.set(o)); beltBags.forEach((x) => x.b.userData.set(o)); }
    if (!on) return;
    if (hl) logistics(dt);
    const p = P(), busy = (econ.mixers() > 0 && lineBusy()) || p.mix > 0.1;
    run += ((busy ? 1 : 0) - run) * Math.min(1, dt * 2);
    for (const s of spin) s.o.rotation[s.ax] += dt * s.v * run;
    const k = Math.min(1, p.mix / [30, 60, 100, 160][tr]);
    const surf = mixers[0].userData.surf; surf.position.y += (0.22 + Math.min(1, p.mix / 30) * 0.6 - surf.position.y) * Math.min(1, dt * 3);
    for (const g of gauges) { g.scale.y = 0.08 + 0.92 * k; }
    // bags riding the belt north, waiting at the end until someone takes them
    if (mc) { let wait = 0; for (const x of beltBags) { if (x.w && (x.w -= dt) <= 0) { x.w = 0; x.t = 0; } if (x.t < 0) { x.b.visible = false; continue; } x.t += dt * 0.5; const z = Math.max(-1.0 + wait * 0.42, 0.0 - x.t); if (z <= -1.0 + wait * 0.42 + 0.001) wait++; x.b.visible = true; x.b.position.z = z; }
      const shownBags = beltBags.filter((x) => x.t >= 0).length; if (shownBags > Math.max(0, Math.ceil(p.belt))) { const done = beltBags.filter((x) => x.t >= 0).sort((a, b) => b.t - a.t)[0]; if (done) done.t = -1; } }
    for (let i = streams.length - 1; i >= 0; i--) { const s = streams[i]; s.t -= dt; s.m.material.opacity = 0.85 * Math.min(1, s.t / 0.3); if (s.t <= 0) { scene.remove(s.m); s.m.material.dispose(); streams.splice(i, 1); } }
    if (hold) held.position.y = 1.0 + Math.sin(performance.now() * 0.008) * 0.012;
  }
  return { SITE, SITE_DEF, setSite, footprint, standPts, lineSols: () => ({ mixer: mixSol, pack: [packSol, machSol] }), inHall, scoopAt, rackLoads: () => rackQ, dressPallet, setHaul: (ids, bags) => { if (bags) haulBags = bags.slice(); else haulIds = ids && ids.length ? ids.slice() : []; }, linePosts, bagSource, setCart: (n, id) => { karBags = n; cartId = id; }, loadGeo, palletMesh: () => loadMesh(null, 0), wrapMesh: () => new THREE.Mesh(geo('wrapB', () => new THREE.BoxGeometry(1.16, 0.4, 0.98)), wrapMat), makeBag, floorKg, jobs, FEED_SPOTS, OUT_SPOT, UIT_SPOTS, update, stations, carry, helpKg, target, lineBusy, layout, state: P, tier, places, holding: () => hold, liftVat, tipVat, fillBag, stackBag, vatSpots, outSpot, standAt, TIER, pourAt, SHED_SPOTS };
}
