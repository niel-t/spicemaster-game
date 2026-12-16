// De Kaaskorf (2026-12-06, Tristan: "in the city centre, build De Kaaskorf, a parody of De Bijenkorf"). Kaasland's grand
// warenhuis on the plein in Oude Kaaswijk (= het Centrum, the Dam), across the first street from the bandstand, between
// Kaas Centraal and the Paleis. The building takes the real one on the Dam as its model: a 1914 Renaissance-style store,
// a cream stone plinth with tall shop windows, red-brown brick floors between stone pilasters, a cornice, a slate mansard
// with dormers, and a corner tower with a green copper dome on the Damrak side. Only the name and the logo are ours:
// "de Kaaskorf" in a lowercase script, and a wicker korf with a cheese in it. Banners for the Drie Kaze Dagen.
//
// Inside, four floors, each a room built far behind the store (like the shops and the zaak), joined by roltrappen:
//   Begane grond   Parfumerie & Brillen: sunglasses and spectacles from made-up houses, the perfume counter, Yvette's desk
//   1e etage       Herenmode: suits and sets on mannequins, try them on in front of the mirror
//   2e etage       Horloges & Juwelen: watches and gold behind glass, a guard who watches Eddy's hands
//   3e etage       Restaurant De Korf: lunch with a view on the plein (+1 hit on the next raid) and champagne for the room
// What Eddy buys he keeps: clothes go in the wardrobe (js/woning.js OUTFITS, shop: 'kaaskorf'), glasses, a watch and a
// chain are worn on top of any outfit (3D pieces on the head and wrist, the chain painted on the shirt). Every piece gives
// a small knack (woning perk(), capped), and the street notices: rep for big buys. It is the late-game money sink: prices are
// set by hand next to the houses (Bovenwoning W 200.000, Grachtenpand W 850.000) and the jar-line chain fees.
// The Kaaskorf Card: spend W 250.000 and Yvette gives 5% off, W 1.000.000 and it turns gold, 10% off and champagne on the house.
// state.kaaskorf = { owned: { id: 1 }, wear: { bril, horloge, ketting }, spent, visits, lunch: day, champ: day, spritz: day }
import { transit } from './transit.js';
import { mergeStatic } from './richtex.js';
import { mk } from './buurtfolk.js';
import { OUTFITS } from './woning.js';

const fmt = (n) => `W ${Math.round(n).toLocaleString('nl-NL')}`;
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const RANKS = ['Hulpje', 'Mengmeester', 'Kruidenhandelaar', 'Kruidenbaron', 'Spice Master'];
export const OPEN = [10, 20]; // 10:00 - 20:00, every day
export const FLOORS = [
  { name: 'Begane grond', dept: 'Parfumerie & Brillen' },
  { name: '1e etage', dept: 'Herenmode' },
  { name: '2e etage', dept: 'Horloges & Juwelen' },
  { name: '3e etage', dept: 'Restaurant De Korf' },
];
// the catalogue. slot: bril | horloge | ketting | pak (an outfit). perk: knacks while worn (js/woning.js PERKS). rank: minimum rank index
export const ITEMS = [
  { id: 'rond', slot: 'bril', floor: 0, brand: 'Brillenhuis Van Oog', name: 'Professor rond', price: 2900, perk: { sense: 1 }, look: { kind: 'round', frame: 0x5a3418, lens: null },
    desc: 'Round tortoiseshell, plain glass. Eddy looks like he reads. Guards hesitate a moment longer.' },
  { id: 'wit', slot: 'bril', floor: 0, brand: 'Casa Kurkuma', name: 'Costa del Kaas', price: 3600, perk: { fleet: 1 }, look: { kind: 'square', frame: 0xf4f2ec, lens: 0x2a3a4a },
    desc: 'White acetate, blue-grey lenses. Holiday on the face, light on the feet.' },
  { id: 'aviator', slot: 'bril', floor: 0, brand: 'Maison Saffraan', name: 'Zonnekoning aviator', price: 4800, perk: { steady: 1 }, look: { kind: 'aviator', frame: 0xd8b040, lens: 0x4a2e14 },
    desc: 'Thin gold wire, brown drops. Squint less, aim better.' },
  { id: 'nacht', slot: 'bril', floor: 0, brand: 'Gorgonzola Milano', name: 'Nachtkaas shades', price: 8500, rank: 2, perk: { sense: 1, adren: 1 }, look: { kind: 'wrap', frame: 0x121214, lens: 0x0a0a0e },
    desc: 'Black wraparounds, worn indoors, at night. Nobody can see where Eddy is looking.' },
  { id: 'linnen', slot: 'pak', floor: 1, brand: 'Casa Kurkuma', name: 'Linnen Riviera', price: 6800, perk: { fleet: 1, medic: 1 },
    paint: { shirt: [0xf2, 0xea, 0xd8], pants: [0xe8, 0xdc, 0xc0], sleeves: 'rolled', chain: false }, desc: 'Cream linen, sleeves up, no socks. Faster, heals sooner.' },
  { id: 'trainingspak', slot: 'pak', floor: 1, brand: 'Gorgonzola Milano', name: 'Trainingspak couture', price: 9500, perk: { fleet: 1, sense: 1 },
    paint: { shirt: [0x6a, 0x1e, 0x14], pants: [0x6a, 0x1e, 0x14], tracksuit: true, neck: 'crew', crewChain: false, stripes: false }, desc: 'A tracksuit, but W 9.500. Paprika velour, gold zip. The Lampas would kill for it. Faster, quieter.' },
  { id: 'maatpak', slot: 'pak', floor: 1, brand: 'Atelier Pecorino', name: 'Maatpak nachtblauw', price: 14500, perk: { tough: 1 },
    paint: { suit: { jacket: 0x1c2440, shirt: 0xf4f2ec, tie: 0xd9a21b }, pants: [0x1c, 0x24, 0x40] }, desc: 'Made to measure, midnight blue, a saffron tie. +1 hit: the cloth is thick.' },
  { id: 'smoking', slot: 'pak', floor: 1, brand: 'Maison Edammer', name: 'Fluwelen smoking', price: 28000, rank: 2, perk: { adren: 1, shark: 1 },
    paint: { suit: { jacket: 0x5a1420, shirt: 0xf4f2ec, tie: 0x0a0a0c }, pants: [0x12, 0x10, 0x14] }, desc: 'Burgundy velvet, black bow tie. Longer combos, +10% raid pay.' },
  { id: 'driedelig', slot: 'pak', floor: 1, brand: 'Atelier Pecorino', name: 'Driedelig Kaasbaron', price: 48000, rank: 3, perk: { tough: 1, steady: 1, shark: 1 },
    paint: { suit: { jacket: 0x34363c, shirt: 0xe8e4f0, tie: 0x8a1e14 }, pants: [0x34, 0x36, 0x3c] }, desc: 'Charcoal three-piece, paprika tie. For a Kruidenbaron. +1 hit, steadier, +10% raid pay.' },
  { id: 'diver', slot: 'horloge', floor: 2, brand: 'Horlogerie Van Gruyère', name: 'Gruyère Diver', price: 18500, perk: { adren: 1 }, look: { cs: 0xc8ccd2, dial: 0x1a3a6a, band: 0xc8ccd2 },
    desc: 'Steel, blue dial, waterproof to 300 m. The Amstel is 3 m deep. Longer combos.' },
  { id: 'perpetuel', slot: 'horloge', floor: 2, brand: 'Maison Edammer', name: 'Edammer Perpétuel', price: 64000, rank: 2, perk: { adren: 1, steady: 1 }, look: { cs: 0xd8b040, dial: 0xf2ead8, band: 0x5a3018 },
    desc: 'Gold, cream dial, brown croco. Knows the moon phase and the date until 2100.' },
  { id: 'tourbillon', slot: 'horloge', floor: 2, brand: 'Atelier Pecorino', name: 'Kaasmeester Tourbillon', price: 240000, rank: 3, perk: { adren: 1, steady: 1, shark: 1 }, look: { cs: 0xe8c050, dial: 0x101012, band: 0xe8c050 },
    desc: 'Solid gold, a black dial with the cage turning in it. Fourteen made. Number 7 is on Eddy.' },
  { id: 'schakel', slot: 'ketting', floor: 2, brand: 'Goudsmid Brie & Zn', name: 'Cubaanse schakel', price: 22000, perk: { shark: 1 },
    desc: '18 karat, as thick as a finger. +10% raid pay: they see it and pay up.' },
  { id: 'medaillon', slot: 'ketting', floor: 2, brand: 'Goudsmid Brie & Zn', name: 'Gouden kruidenmedaillon', price: 95000, rank: 3, perk: { shark: 1, medic: 1 },
    desc: 'A gold chain and a medallion with a saffron crocus in enamel. Pa had a brass one.' },
];
const SLOT_NAME = { bril: 'Bril', horloge: 'Horloge', ring: 'Ring', ketting: 'Ketting', pak: 'Kleding' };
const WORN = ['bril', 'horloge', 'ring', 'ketting']; // the pieces worn over any outfit (Kaassan on the Kipkruidenkade adds rings and iced pendants, js/kaassan.js)
const CARD = [[0, 'Klant', 0], [250000, 'Kaaskorf Card', 0.05], [1000000, 'Kaaskorf Card Gold', 0.1]];
// the Kaaskorf outfits live in the wardrobe next to Eddy's own (js/woning.js reads shop: 'kaaskorf')
for (const it of ITEMS) if (it.slot === 'pak') OUTFITS['kk_' + it.id] = { name: it.name, shop: 'kaaskorf', desc: `${it.brand}. ${it.desc}`, perk: it.perk, paint: it.paint };

// ---- the worn pieces, in the old makePerson head space (head bottom at 0, crown ~0.36, face towards +z) and arm space (hand at y -0.68)
let accMat = null, iceMat = null;
export const iceMaterial = () => iceMat;
function glassesKit(K, L, ox = 0, oy = 0, oz = 0, s = 1) {
  const y = oy + 0.156 * s, z = oz + 0.146 * s, ex = 0.057 * s, fr = L.frame, ln = L.lens == null ? 0xcfe0e8 : L.lens;
  if (L.kind === 'wrap') { K.box(0.22 * s, 0.05 * s, 0.03 * s, ln, ox, y - 0.004 * s, z); K.box(0.23 * s, 0.012 * s, 0.035 * s, fr, ox, y + 0.026 * s, z); }
  else for (const sd of [-1, 1]) {
    const x = ox + sd * ex;
    if (L.kind === 'round') { K.geo(new THREE_.TorusGeometry(0.04 * s, 0.009 * s, 6, 16), fr, x, y, z); K.cyl(0.037 * s, 0.037 * s, 0.004 * s, ln, x, y, z - 0.002, 14, Math.PI / 2); }
    else if (L.kind === 'aviator') { K.geo(new THREE_.TorusGeometry(0.043 * s, 0.006 * s, 5, 16), fr, x, y - 0.004 * s, z, 0, 0, 0, 1, 0.85, 1); K.geo(new THREE_.CylinderGeometry(0.042 * s, 0.042 * s, 0.004 * s, 14), ln, x, y - 0.004 * s, z - 0.002, Math.PI / 2, 0, 0, 1, 1, 0.85); }
    else { K.box(0.084 * s, 0.056 * s, 0.012 * s, fr, x, y, z); K.box(0.068 * s, 0.042 * s, 0.014 * s, ln, x, y, z + 0.001); }
  }
  if (L.kind !== 'wrap') K.box(0.03 * s, 0.008 * s, 0.01 * s, fr, ox, y + 0.012 * s, z);
  for (const sd of [-1, 1]) K.box(0.008 * s, 0.01 * s, 0.13 * s, fr, ox + sd * (L.kind === 'wrap' ? 0.11 : 0.1) * s, y + 0.01 * s, z - 0.068 * s);
}
// a watch on the left wrist, the face to the outside (+x). L.shape: round | oct (Koninklijke Eik) | square (Tenk) | tonneau (Rijkaard Mild);
// L.bz: a bezel in its own colour; L.ice: a bezel set with diamonds (into the ice kit I, which shines). s scales it for a vitrine.
export function watchKit(K, L, ox = 0, oy = 0, oz = 0, I = null, s = 1) {
  const sh = L.shape || 'round', r = (L.r || 0.034) * s, x = ox + 0.07 * s, R = Math.PI / 2;
  // the bracelet or strap round the wrist: flat links on a circle (not a ring), a lighter middle row on metal, the clasp underneath
  { const BR = 0.06 * s, n = 18, metal = /^(c8ccd2|d0d4da|e8c050|e0b848|c0c4ca)$/i.test((L.band >>> 0).toString(16).padStart(6, '0')), wd = (r / s > 0.035 ? 0.044 : 0.04) * s, mid = new THREE_.Color(L.band).multiplyScalar(1.18).getHex();
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.45) continue; const ln = 2 * Math.PI * BR / n * 0.9;
      K.box(0.009 * s, wd, ln, L.band, ox + Math.cos(a) * BR, oy, oz + Math.sin(a) * BR, -a); if (metal) K.box(0.0095 * s, wd * 0.34, ln * 0.85, mid, ox + Math.cos(a) * (BR + 0.0006 * s), oy, oz + Math.sin(a) * (BR + 0.0006 * s), -a); }
    K.box(0.012 * s, wd * 0.8, 0.03 * s, metal ? mid : 0xc8ccd2, ox - BR - 0.002 * s, oy, oz); // the clasp / buckle
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) K.box(0.012 * s, 0.01 * s, 0.016 * s, L.cs, ox + 0.064 * s, oy + sy * wd * 0.38, oz + sz * r * 1.02); // the lugs, at 12 and 6
    K.cyl(0.006 * s, 0.006 * s, 0.01 * s, L.cs, ox + 0.07 * s, oy + r * 1.05, oz, 8); // the crown at 3
    if (L.chrono) for (const sz of [-1, 1]) K.cyl(0.0045 * s, 0.0045 * s, 0.01 * s, L.cs, ox + 0.07 * s, oy + r * 0.9, oz + sz * r * 0.55, 6); } // the pushers at 2 and 4
  const face = (kk, rr, hh, c, dx) => {
    if (sh === 'square') kk.box(hh, rr * 2.3, rr * 1.7, c, x + dx, oy, oz);
    else if (sh === 'tonneau') kk.geo(new THREE_.CylinderGeometry(rr, rr, hh, 10), c, x + dx, oy, oz, 0, 0, R, 1, 1, 1.32);
    else kk.cyl(rr, rr, hh, c, x + dx, oy, oz, sh === 'oct' ? 8 : 14, Math.PI / 8 * (sh === 'oct'), 0, R);
  };
  face(K, r, 0.02 * s, L.cs, 0);
  if (L.ice || L.bz != null) face(L.ice && I ? I : K, r * 1.08, 0.016 * s, L.ice ? 0xf4fbff : L.bz, 0.004 * s);
  face(K, r * 0.76, 0.022 * s, L.dial, 0.006 * s);
  if (sh === 'oct' && L.screws !== false) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; K.cyl(0.003 * s, 0.003 * s, 0.024 * s, 0xf2f2f2, x + 0.002 * s, oy + Math.sin(a) * r * 0.9, oz + Math.cos(a) * r * 0.9, 4, 0, 0, R); } // the screws
  if (L.hands !== false) { K.box(0.002, r * 1.1, 0.004 * s, L.hand || 0xf4f2ec, x + 0.019 * s, oy + r * 0.3, oz); K.box(0.002, 0.004 * s, r * 0.8, L.hand || 0xf4f2ec, x + 0.019 * s, oy, oz + r * 0.3); }
}
// a ring on the right hand (the old hand spot, fingers down -y), the stone on the knuckle side (+z). L: { metal, stone, ct (size), wedge, signet }
export function ringKit(K, L, ox = 0, oy = 0, oz = 0, I = null, s = 1) {
  const y = oy - 0.03 * s, r = 0.028 * s, kk = I || K;
  K.geo(new THREE_.TorusGeometry(r, 0.009 * s, 5, 12), L.metal, ox, y, oz, Math.PI / 2);
  const st = (0.011 + 0.006 * Math.cbrt(L.ct || 1)) * s, sz = oz + r + st * 0.45;
  if (L.signet) K.box(0.034 * s, 0.03 * s, 0.014 * s, L.metal, ox, y, oz + r + 0.004 * s);
  if (L.wedge) kk.geo(wedgeGeo(), L.stone, ox, y, sz, 0, 0, 0, st * 2.4, st * 1.6, st * 1.2); // the Kaasslijpsel: a stone cut like a wedge of Gouda
  else if (L.stone != null) kk.geo(new THREE_.OctahedronGeometry(st * (L.signet ? 0.5 : 1), 0), L.stone, ox, y, sz + (L.signet ? 0.006 * s : 0), Math.PI / 2, 0, 0, 1, 0.7, 1);
}
// a pendant on its chain, hung from the neck (kept under it every frame): the gold chain itself is painted on the shirt
export function pendantKit(K, L, ox = 0, oy = -0.3, oz = 0.16, I = null, s = 1) {
  const kk = I || K;
  if (L.pendant === 'wedge') { K.geo(wedgeGeo(), L.stone || 0xf2c040, ox, oy, oz, 0, 0, 0, 0.075 * s, 0.06 * s, 0.03 * s); for (const [dx, dy] of [[0.012, 0.01], [0.026, -0.012], [0.004, -0.014], [0.028, 0.016]]) kk.geo(new THREE_.OctahedronGeometry(0.0055 * s, 0), 0xf4fbff, ox + dx * s, oy + dy * s, oz + 0.017 * s); /* gold, paved with ice */ K.cyl(0.006 * s, 0.006 * s, 0.03 * s, L.metal || 0xe8c050, ox, oy + 0.05 * s, oz - 0.005, 5); }
  else if (L.pendant === 'tennis') { for (let i = -5; i <= 5; i++) { const a = i / 5 * 1.1; kk.geo(new THREE_.OctahedronGeometry(0.011 * s, 0), L.stone || 0xf4fbff, ox + Math.sin(a) * 0.075 * s, oy + 0.075 * s - Math.cos(a) * 0.075 * s, oz - (1 - Math.cos(a)) * 0.06 * s); } }
  else { kk.geo(new THREE_.OctahedronGeometry(0.03 * s, 0), L.stone || 0xf4fbff, ox, oy, oz, 0, 0, 0, 0.8, 1.2, 0.5); K.cyl(0.006 * s, 0.006 * s, 0.03 * s, L.metal || 0xe8c050, ox, oy + 0.045 * s, oz - 0.005, 5); }
}
let wedgeG = null;
function wedgeGeo() { // a unit wedge of cheese: a triangle prism, point to -x
  if (wedgeG) return wedgeG; const sh = new THREE_.Shape(); sh.moveTo(-0.5, -0.3); sh.lineTo(0.5, -0.5); sh.lineTo(0.5, 0.5); sh.closePath();
  wedgeG = new THREE_.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }); wedgeG.translate(0, 0, -0.3); return wedgeG;
}
let THREE_ = null;

// deps: THREE, scene, player, state, econ, kit(), lam, signTex, canvasTex, solid, addInteract, dialogue, choice, toast, beep, addMoney, save,
//       makePerson(look), animate(p, v, dt), busy(), riding(), here() -> the district town Eddy is in, setBounds(b), bounds(), snapCam(),
//       hour(), day(), rank() -> index, addRep(n), woning() -> js/woning.js, low
export function createKaaskorf(deps) {
  const { THREE, scene, player, state } = deps; THREE_ = THREE;
  accMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.55 });
  iceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0.2, emissive: 0x5a6a78 }); // diamonds catch the light even in the shade
  const S = () => { const s = state.kaaskorf && typeof state.kaaskorf === 'object' ? state.kaaskorf : (state.kaaskorf = {}); s.owned = s.owned && typeof s.owned === 'object' ? s.owned : {};
    s.wear = s.wear && typeof s.wear === 'object' ? s.wear : {}; s.spent = +s.spent || 0; s.visits = s.visits | 0; return s; };
  const byId = Object.fromEntries(ITEMS.map((it) => [it.id, it]));
  const owns = (id) => !!S().owned[id];
  const card = () => { const sp = S().spent; let c = CARD[0]; for (const q of CARD) if (sp >= q[0]) c = q; return c; };
  const sale = () => { const d = deps.day() | 0; return d % 28 >= 20 && d % 28 <= 22; }; // the Drie Kaze Dagen: three days every four weeks
  const priceOf = (it) => Math.round(it.price * (1 - card()[2]) * (sale() ? 0.75 : 1) / 10) * 10;
  const openNow = () => { const h = deps.hour() % 24; return h >= OPEN[0] && h < OPEN[1]; };

  // ================================================================== worn: glasses on the head, the watch on the left wrist, the chain on the shirt
  let worn = { bril: null, horloge: null, ring: null, ketting: null };
  function applyAcc(over = {}) { // over: { slot: id } shows a piece without owning it (trying it on)
    const w = S().wear, u = player.userData; if (!u || !u.head) return;
    for (const [slot, parent] of [['bril', u.head], ['horloge', u.arms && u.arms[1]], ['ring', u.arms && u.arms[0]], ['ketting', player]]) {
      if (worn[slot]) { worn[slot].parent && worn[slot].parent.remove(worn[slot]); worn[slot].traverse((o) => { if (o.geometry) o.geometry.dispose(); }); worn[slot] = null; }
      const it = over[slot] ? byId[over[slot]] : w[slot] && owns(w[slot]) ? byId[w[slot]] : null; if (!it || !parent) continue;
      if (slot === 'ketting' && !(it.look && it.look.pendant)) continue; // a plain gold chain is painted on the shirt
      const K = deps.kit(), I = deps.kit();
      if (slot === 'bril') glassesKit(K, it.look); else if (slot === 'horloge') watchKit(K, it.look, 0, -0.6, 0.0, I); else if (slot === 'ring') ringKit(K, it.look, 0, -0.715, 0.05, I, 0.9); else pendantKit(K, it.look, 0, PEND[0], PEND[1], I, PEND[2]);
      const m = K.build(accMat), mi = I.build(iceMat); if (!m && !mi) continue;
      const g = new THREE.Group(); for (const q of [m, mi]) if (q) { q.castShadow = false; q.receiveShadow = false; g.add(q); }
      parent.add(g); worn[slot] = g;
    }
    ownSpecs(!worn.bril);
  }
  const PEND = (() => { try { const q = new URLSearchParams(location.search).get('pend'); if (q) return q.split(',').map(Number); } catch (e) { /* plain */ } return [-0.12, 0.27, 0.95]; })(); // below and in front of the neck, size (Eddy's own space; update() keeps it under the neck)
  const neckV = new THREE.Vector3();
  function followNeck() { const g = worn.ketting, u = player.userData; if (!g || !u.head) return; neckV.setFromMatrixPosition(u.head.matrixWorld); player.worldToLocal(neckV); g.position.set(neckV.x, neckV.y, neckV.z); }
  // Eddy wears his own black specs (built into the head mesh, js/ps2c.js B.specs, painted from the swatch at u 172/512). Under a
  // Kaaskorf pair they would show twice, so their vertices fold into the head while the new pair is on, and come back after.
  let specs = null;
  function ownSpecs(show) {
    const q = player.userData && player.userData.ps2, m = q && q.md && q.md.meshes[1]; if (!m) return;
    const pos = m.geometry.attributes.position, uv = m.geometry.attributes.uv;
    if (!specs) { const idx = []; for (let i = 0; i < uv.count; i++) if (Math.abs(uv.getX(i) - 172 / 512) < 1e-3 && Math.abs(uv.getY(i) - 3 / 512) < 3e-3) idx.push(i); specs = { idx, orig: idx.map((i) => [pos.getX(i), pos.getY(i), pos.getZ(i)]), shown: true }; }
    if (!specs.idx.length || specs.shown === show) return; specs.shown = show;
    specs.idx.forEach((i, k) => { const [x, y, z] = specs.orig[k]; if (show) pos.setXYZ(i, x, y, z); else pos.setXYZ(i, x * 0.6, 1.711 + (y - 1.711) * 0.6, z * 0.6); });
    pos.needsUpdate = true;
  }
  const chain = () => { const id = S().wear.ketting; return !!(id && owns(id)); };
  function extraPerk(k) { const w = S().wear; let n = 0; for (const slot of WORN) { const it = w[slot] && owns(w[slot]) && byId[w[slot]]; if (it && it.perk[k]) n += it.perk[k]; } return Math.min(2, n); }
  function wearAcc(id, on) { const it = byId[id]; if (!it || !owns(id)) return; S().wear[it.slot] = on ? id : null; applyAcc(); if (it.slot === 'ketting') { const wo = deps.woning(); if (wo) wo.applyOutfit(); } deps.save(); }
  function accMenu() {
    const own = ITEMS.filter((it) => it.slot !== 'pak' && owns(it.id)); if (!own.length) return deps.toast('ACCESSOIRES', 'Nothing yet. De Kaaskorf on the plein in Oude Kaaswijk sells glasses, watches and gold; Kaassan Diamonds on the Kipkruidenkade sells the big watches and the ice.', 4);
    const w = S().wear, opts = own.map((it) => `${w[it.slot] === it.id ? 'Take off' : 'Wear'}: ${it.name}`);
    deps.choice('Eddy Jr.', 'Glasses, a watch, a ring, a chain. One of each at a time.', [...opts, 'Done'], (i) => { const it = own[i]; if (!it) return; wearAcc(it.id, w[it.slot] !== it.id); setTimeout(accMenu, 30); });
  }

  // ================================================================== the building on the plein
  let front = null;
  const ATLAS_W = 2048, ATLAS_H = 1024;
  function atlas() { // the logo, the emblem and the banners on one canvas: one material, one draw call
    const tex = deps.canvasTex(ATLAS_W, ATLAS_H, (g) => {
      g.clearRect(0, 0, ATLAS_W, ATLAS_H);
      // [0] the logo plaque 0..1400 x 0..300: lowercase script on cream, a thin gold rule
      g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, 1400, 300); g.strokeStyle = '#b8862a'; g.lineWidth = 8; g.strokeRect(10, 10, 1380, 280);
      korf(g, 150, 150, 1.0);
      g.fillStyle = '#2a140a'; g.textAlign = 'left'; g.textBaseline = 'middle'; { let fs = 196; do { g.font = `italic 700 ${fs}px Georgia, "Times New Roman", serif`; fs -= 6; } while (g.measureText('de Kaaskorf').width > 1040 && fs > 60); } g.fillText('de Kaaskorf', 300, 150);
      g.strokeStyle = '#2a140a'; g.lineWidth = 7; g.beginPath(); g.moveTo(330, 236); g.bezierCurveTo(700, 270, 1000, 205, 1340, 230); g.stroke(); // the swash under the name
      // [1] the emblem 1400..1700 x 0..300: the korf with its cheese, on a saffron disc
      g.fillStyle = '#e8a33d'; g.beginPath(); g.arc(1550, 150, 140, 0, 7); g.fill(); g.strokeStyle = '#2a140a'; g.lineWidth = 10; g.stroke(); korf(g, 1550, 160, 1.5);
      // [2..6] banners 0..2048 x 320..1024: five vertical strips, 260 wide
      const B = [['DRIE', 'KAZE', 'DAGEN', '#e8a33d', '#2a140a'], ['NIEUWE', 'COLLECTIE', 'herfst', '#2a140a', '#f4ecd8'], ['HEREN', 'MODE', '1e etage', '#6a1e14', '#f4ecd8'], ['HORLOGES', '& GOUD', '2e etage', '#1c2440', '#e8c050'], ['RESTAURANT', 'DE KORF', 'dakterras', '#3e5a3a', '#f4ecd8']];
      B.forEach(([a, b, c, bg, fg], i) => { const x = 20 + i * 400, y = 330, w = 260, h = 680;
        g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(x + 12, y + 12, w - 24, h - 24);
        g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
        const fit = (t, size, yy) => { let s = size; g.font = `900 ${s}px "Bungee", "Arial Black", Impact, sans-serif`; while (g.measureText(t).width > w - 40 && s > 20) { s -= 4; g.font = `900 ${s}px "Bungee", "Arial Black", Impact, sans-serif`; } g.fillText(t, x + w / 2, yy); };
        fit(a, 64, y + 150); fit(b, 64, y + 240); g.font = 'italic 600 40px Georgia, serif'; g.fillText(c, x + w / 2, y + 340);
        g.save(); g.translate(x + w / 2, y + 520); korfMini(g, fg); g.restore(); });
    });
    tex.anisotropy = 4; return tex;
  }
  function korf(g, cx, cy, s) { // a wicker basket with a wedge of cheese poking out: the Kaaskorf's own korf
    g.save(); g.translate(cx, cy); g.scale(s, s);
    g.fillStyle = '#f2c14e'; g.beginPath(); g.moveTo(-58, -18); g.lineTo(40, -78); g.lineTo(62, -18); g.closePath(); g.fill(); g.strokeStyle = '#2a140a'; g.lineWidth = 5; g.stroke();
    for (const [hx, hy, r] of [[18, -40, 8], [38, -30, 6], [0, -28, 5]]) { g.fillStyle = '#d8a020'; g.beginPath(); g.arc(hx, hy, r, 0, 7); g.fill(); }
    g.fillStyle = '#b8742a'; g.beginPath(); g.moveTo(-74, -18); g.lineTo(74, -18); g.lineTo(56, 70); g.lineTo(-56, 70); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = '#7a4a1a'; g.lineWidth = 4; for (let y = 0; y < 70; y += 16) { g.beginPath(); g.moveTo(-72 + y * 0.25, y - 6); g.lineTo(72 - y * 0.25, y - 6); g.stroke(); }
    for (let x = -60; x <= 60; x += 20) { g.beginPath(); g.moveTo(x, -18); g.lineTo(x * 0.76, 70); g.stroke(); }
    g.strokeStyle = '#2a140a'; g.lineWidth = 6; g.beginPath(); g.arc(0, -18, 62, Math.PI, 0); g.stroke();
    g.restore();
  }
  function korfMini(g, fg) { g.strokeStyle = fg; g.fillStyle = fg; g.lineWidth = 6; g.beginPath(); g.moveTo(-60, -10); g.lineTo(60, -10); g.lineTo(44, 60); g.lineTo(-44, 60); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, -10, 50, Math.PI, 0); g.stroke(); g.beginPath(); g.moveTo(-40, -10); g.lineTo(30, -60); g.lineTo(48, -10); g.fill(); }
  // a quad from the atlas, pushed into a kit (px rect in the atlas, w x h metres, centred at x, y, z, turned ry)
  function decal(K, [u0, v0, u1, v1], w, h, x, y, z, ry = 0) {
    const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) ? u1 : u0) / ATLAS_W, 1 - (uv.getY(i) ? v0 : v1) / ATLAS_H);
    K.geo(geo, 0xffffff, x, y, z, 0, ry, 0);
  }
  // build the store on its row: a.x0..a.x1 along the street, the facade at a.zf facing south (+z), in world coordinates
  function buildFront(t, a) {
    const K = deps.kit(), G = deps.kit(), D = deps.kit(), low = deps.low, g = new THREE.Group();
    const x0 = a.x0 + 0.6, x1 = a.x1 - 0.6, zf = a.zf - 0.3, W = x1 - x0, cx = (x0 + x1) / 2, DEP = 24, zb = zf - DEP, zc = (zf + zb) / 2;
    const STONE = 0xe6d8b8, STONE2 = 0xd4c4a0, BRICK = 0x8e3e2c, SLATE = 0x3e4248, COPPER = 0x5f9c86, GOLD = 0xd8b040, GLASS = 0x26323e;
    const PL = 5.4, TOP = 18.6, TW = 7.6, tx = x0 + TW / 2; // plinth height, cornice height, the corner tower on the west (Damrak) end
    // body: stone plinth, brick above, a stone band at every floor
    K.box(W, PL, DEP, STONE, cx, PL / 2, zc); K.box(W, TOP - PL, DEP - 0.4, BRICK, cx, (PL + TOP) / 2, zc - 0.2);
    for (const y of [PL, 9.2, 13.0]) K.box(W + 0.2, 0.42, 0.5, STONE, cx, y + 0.21, zf + 0.05);
    K.box(W + 1.2, 0.7, 1.4, STONE, cx, TOP + 0.35, zf - 0.2); K.box(W + 0.6, 0.3, 0.9, STONE2, cx, TOP - 0.15, zf + 0.02); // the cornice
    for (let x = x0 + TW + 1; x < x1 - 0.5; x += 1.1) K.box(0.22, 0.75, 0.22, STONE, x, TOP + 1.1, zf + 0.1); K.box(W - TW, 0.18, 0.4, STONE, cx + TW / 2, TOP + 1.55, zf + 0.1); // balustrade
    // the mansard: three stepped slate tiers with dormers
    for (let i = 0; i < 3; i++) K.box(W - TW - i * 0.4, 1.3, DEP - 1.6 - i * 2.4, SLATE, cx + TW / 2, TOP + 0.7 + 0.65 + i * 1.3, zc - 0.6 - i * 0.2);
    // pilasters and window bays on the three brick floors; the middle bays carry the banners
    const bays = []; for (let x = x0 + TW + 1.4; x <= x1 - 1.0; x += 4.4) bays.push(x);
    const banners = new Set(); { const m = Math.floor(bays.length / 2); [m - 5, m - 3, m + 2, m + 4, m + 6].map((i) => Math.min(bays.length - 2, Math.max(0, i))).forEach((i, k) => { if (bays[i] != null) banners.add(i); }); }
    bays.forEach((x, i) => { K.box(0.75, TOP - PL, 0.4, STONE, x, (PL + TOP) / 2, zf + 0.12); K.box(1.0, 0.5, 0.55, STONE, x, TOP - 0.45, zf + 0.15); // pilaster + capital
      if (i === bays.length - 1) return; const wx = x + 2.2;
      for (const wy of [7.25, 11.1, 15.4]) { K.box(2.5, 2.7, 0.2, STONE, wx, wy, zf + 0.06); K.box(2.1, 2.3, 0.22, GLASS, wx, wy, zf + 0.08); K.box(0.12, 2.3, 0.26, STONE, wx, wy, zf + 0.1); K.box(2.1, 0.12, 0.26, STONE, wx, wy + 0.35, zf + 0.1); if (wy > 15) K.box(2.8, 0.35, 0.4, STONE, wx, wy + 1.55, zf + 0.12); } });
    for (let i = 0; i < 3; i++) { const dx = cx + TW / 2 - (W - TW) / 2 + 4.4 + i * ((W - TW - 8.8) / 2); K.box(2.0, 1.8, 1.2, SLATE, dx, TOP + 2.6, zf - 0.9); K.box(1.2, 1.1, 0.2, GLASS, dx, TOP + 2.5, zf - 0.28); K.box(2.3, 0.3, 1.4, STONE, dx, TOP + 3.55, zf - 0.9); } // dormers
    // the ground floor: stone piers, tall lit shop windows, the entrance in the middle with a bronze canopy and a revolving door
    const EX = cx + 1.5, EW = 6.4, lit = deps.lam({ color: 0xf6dfaa, emissive: 0x8a6a30 });
    { const LK = deps.kit(); for (let x = x0 + TW + 0.2; x < x1 - 1; x += 4.4) { K.box(0.9, PL - 0.4, 0.5, STONE2, x, (PL - 0.4) / 2, zf + 0.15); const wx = x + 2.2; if (Math.abs(wx - EX) < EW / 2 + 1.2 || wx > x1 - 1.6) continue;
        LK.box(3.3, 3.5, 0.12, 0xffffff, wx, 2.35, zf + 0.06); K.box(3.5, 0.3, 0.4, 0x6a4a22, wx, 0.15, zf + 0.15); K.box(3.5, 0.12, 0.3, GOLD, wx, 4.2, zf + 0.12);
        // a mannequin and a stand in every window, dark against the light
        K.box(0.42, 0.62, 0.22, [0x1c2440, 0x5a1420, 0x34363c, 0xf2ead8][(x | 0) % 4], wx - 0.6, 1.6, zf + 0.16); K.cyl(0.12, 0.12, 0.26, 0xf0e8dc, wx - 0.6, 2.1, zf + 0.16, 8); K.box(0.32, 0.9, 0.18, 0x1a1a1e, wx - 0.6, 0.85, zf + 0.16); K.box(0.6, 0.14, 0.3, GOLD, wx + 0.7, 0.9, zf + 0.16); K.box(0.36, 0.3, 0.26, [0xe8a33d, 0x6a1e14, 0x2a140a][(x | 0) % 3], wx + 0.7, 1.12, zf + 0.17); }
      const lm = LK.build(lit); if (lm) { lm.castShadow = false; g.add(lm); } }
    K.box(EW + 1.6, PL - 0.2, 0.6, STONE2, EX, (PL - 0.2) / 2, zf - 0.3); K.box(EW, 3.6, 0.3, 0x3a2414, EX, 1.8, zf - 0.55); // the portal
    K.box(EW + 1.4, 0.32, 2.6, 0x7a5426, EX, 3.95, zf + 1.1); K.box(EW + 1.5, 0.12, 2.7, GOLD, EX, 4.12, zf + 1.1); for (const s of [-1, 1]) K.cyl(0.06, 0.06, 1.2, 0x7a5426, EX + s * (EW / 2 + 0.4), 4.6, zf + 0.3, 6, 0.9); // canopy on two rods
    G.cyl(1.2, 1.2, 2.8, 0xbfd8e4, EX, 1.45, zf + 0.25, 14); K.cyl(1.25, 1.25, 0.14, 0x7a5426, EX, 2.9, zf + 0.25, 14); K.cyl(1.25, 1.25, 0.08, 0x7a5426, EX, 0.04, zf + 0.25, 14); // the revolving door
    for (let i = 0; i < 4; i++) K.box(2.3, 2.6, 0.05, 0x7a5426, EX, 1.45, zf + 0.25, i * Math.PI / 4 + 0.3);
    for (const s of [-1, 1]) G.box(1.6, 3.0, 0.08, 0xbfd8e4, EX + s * 2.3, 1.55, zf - 0.38);
    // the corner tower: stone and brick, a clock, an octagonal drum, the green copper dome, a lantern, a gilded ball and a flag
    const TH = 24.5;
    K.box(TW, PL + 0.6, TW, STONE, tx, (PL + 0.6) / 2, zf - TW / 2 + 0.6); K.box(TW - 0.3, TH - PL, TW - 0.3, BRICK, tx, (PL + TH) / 2, zf - TW / 2 + 0.6);
    for (const s of [-1, 1]) K.box(0.9, TH - PL, 0.5, STONE, tx + s * (TW / 2 - 0.4), (PL + TH) / 2, zf + 0.62);
    for (const wy of [7.25, 11.1, 15.4]) { K.box(2.4, 2.7, 0.2, STONE, tx, wy, zf + 0.68); K.box(2.0, 2.3, 0.22, GLASS, tx, wy, zf + 0.7); K.box(0.12, 2.3, 0.26, STONE, tx, wy, zf + 0.72); }
    K.box(TW + 0.5, 0.7, TW + 0.5, STONE, tx, TH, zf - TW / 2 + 0.6);
    K.cyl(1.55, 1.55, 0.18, STONE, tx, 20.3, zf + 0.8, 20, Math.PI / 2); K.cyl(1.35, 1.35, 0.22, 0xf4f0e2, tx, 20.3, zf + 0.82, 20, Math.PI / 2); // the clock
    K.box(0.09, 1.0, 0.06, 0x1a1a1a, tx, 20.65, zf + 0.96); K.box(0.7, 0.09, 0.06, 0x1a1a1a, tx + 0.3, 20.3, zf + 0.97);
    K.cyl(TW / 2 - 0.5, TW / 2 - 0.3, 3.0, STONE, tx, TH + 1.85, zf - TW / 2 + 0.6, 8); for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2 + Math.PI / 8; K.box(0.7, 1.7, 0.12, GLASS, tx + Math.sin(an) * (TW / 2 - 0.45), TH + 1.9, zf - TW / 2 + 0.6 + Math.cos(an) * (TW / 2 - 0.45), an); }
    K.geo(new THREE.SphereGeometry(TW / 2 - 0.3, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), COPPER, tx, TH + 3.35, zf - TW / 2 + 0.6, 0, 0, 0, 1, 1.15, 1);
    K.cyl(0.55, 0.65, 1.6, COPPER, tx, TH + 7.9, zf - TW / 2 + 0.6, 8); K.cyl(0.05, 0.05, 3.4, 0x3a3a3a, tx, TH + 10.2, zf - TW / 2 + 0.6, 5); K.geo(new THREE.SphereGeometry(0.36, 10, 8), GOLD, tx, TH + 8.95, zf - TW / 2 + 0.6);
    K.box(1.6, 1.0, 0.04, 0xe8a33d, tx + 0.82, TH + 11.3, zf - TW / 2 + 0.6);
    // the east end: a short pavilion with a stepped stone gable over the mansard
    K.box(5.2, 3.6, 1.0, STONE, x1 - 2.6, TOP + 1.8, zf - 0.2); K.box(3.6, 1.6, 1.0, STONE, x1 - 2.6, TOP + 4.4, zf - 0.2); K.cyl(0.4, 0.4, 0.9, GOLD, x1 - 2.6, TOP + 5.6, zf - 0.2, 8);
    // flags along the cornice
    for (let i = 0; i < (low ? 4 : 7); i++) { const fx = x0 + TW + 3 + i * (W - TW - 6) / ((low ? 4 : 7) - 1); K.cyl(0.04, 0.05, 3.8, 0xe8e4dc, fx, TOP + 2.6, zf + 0.5, 5); K.box(1.3, 0.85, 0.03, [0xe8a33d, 0x6a1e14, 0xf4ecd8][i % 3], fx + 0.66, TOP + 4.0, zf + 0.5); }
    // the decals: the big logo over the entrance, the emblem on the tower, the banners between the pilasters
    decal(D, [0, 0, 1400, 300], 14, 3.0, EX, 7.4, zf + 0.42); K.box(14.6, 3.5, 0.18, STONE2, EX, 7.4, zf + 0.3);
    decal(D, [1400, 0, 1700, 300], 3.0, 3.0, tx, 17.9, zf + 0.84);
    decal(D, [0, 0, 1400, 300], 6.6, 1.42, EX, 4.45, zf + 2.47);
    let bi = 0; for (const i of banners) { if (bays[i] == null || bi > 4) continue; const bx = bays[i] + 2.2, b = bi++; decal(D, [20 + b * 400, 330, 280 + b * 400, 1010], 1.8, 4.7, bx, 11.4, zf + 0.36); }
    const deca = new THREE.MeshLambertMaterial({ map: atlas(), transparent: false });
    for (const [kk, mat] of [[K, null], [G, new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, roughness: 0.08, metalness: 0.4, transparent: true, opacity: 0.55, depthWrite: false })], [D, deca]]) { const m = kk.build(mat || undefined); if (!m) continue; m.castShadow = kk === K && !low; if (kk !== K) m.castShadow = false; g.add(m); }
    scene.add(g);
    deps.solid(x0, x1, zb, zf + 0.2); deps.solid(EX - EW / 2 - 0.8, EX + EW / 2 + 0.8, zf + 0.2, zf + 0.6);
    const door = { x: EX, z: zf + 1.6 };
    // the portier, in Kaaskorf brown with a saffron cap band
    let portier = null;
    if (!low) { portier = deps.makePerson(mk({ skin: 0xe8c0a0, hair: 0x6a6a66, hs: 'slick', stache: 1, body: 'stocky', hat: 'peaked', hatC: 0x3a2414, shirt: 0x3a2414, pants: 0x3a2414, under: 0xf4f2ec, buttons: 1, shoes: 0x0a0a0a, calm: 1 })); portier.position.set(EX + EW / 2 + 0.2, 0, zf + 1.3); portier.rotation.y = 0; scene.add(portier); }
    front = { t, door, g, portier, tower: { x: tx, z: zf } };
    deps.addInteract({ pos: () => new THREE.Vector3(door.x, 0, door.z), r: 2.0, enabled: () => !!front && deps.here() === front.t && !inside && !deps.busy() && !deps.riding(),
      label: () => `De Kaaskorf · ${openNow() ? `naar binnen${sale() ? ' (Drie Kaze Dagen: 25% korting)' : ''}` : `gesloten (open ${OPEN[0]}:00 - ${OPEN[1]}:00)`}`, act: () => enter() });
    if (portier) deps.addInteract({ pos: () => portier.position, r: 1.5, enabled: () => !!front && deps.here() === front.t && !inside && !deps.busy() && !deps.riding(), label: () => 'Portier Ferdinand · praten',
      act: () => deps.dialogue([['Portier Ferdinand', pick(['Welcome to De Kaaskorf, meneer. Since 1914. The revolving door turns clockwise. Always clockwise.', 'Mind the door, meneer. A tourist went round eleven times last week. We counted.', 'Herenmode on the first floor, horloges on the second, lunch on the roof. The roltrappen are new. 1962.', openNow() ? 'The Drie Kaze Dagen? Three days, every four weeks. People sleep on the plein for them.' : `We open at ${OPEN[0]}:00, meneer. Not a minute before. Not even for the King.`])]]) });
    return front;
  }

  // ================================================================== inside: four floors far behind the store
  const RW = 26, RD = 15, RH = 4.4, BACK = 230, GAP = 36;
  let floors = null, inside = false, cur = -1, prev = null, tryOn = null;
  const MC = {}; const mat = (c) => MC[c] || (MC[c] = deps.lam({ color: c }));
  const floorTex = (kind) => deps.canvasTex(256, 256, (g, w, h) => {
    if (kind === 'parket') { g.fillStyle = '#8a5a30'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,20,8,.45)'; g.lineWidth = 3; for (let y = -w; y < h + w; y += 32) for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 32, y + 32); g.lineTo(x + 64, y); g.stroke(); } }
    else if (kind === 'donker') { g.fillStyle = '#2e1c12'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(232,192,80,.35)'; g.lineWidth = 2; g.strokeRect(1, 1, w - 2, h - 2); g.strokeRect(w / 4, h / 4, w / 2, h / 2); }
    else if (kind === 'terras') { g.fillStyle = '#b8a48a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,60,40,.35)'; g.lineWidth = 3; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
    else { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? '#f2ecdc' : '#e4d8c0'; g.fillRect(x * 128, y * 128, 128, 128); } g.strokeStyle = 'rgba(184,134,42,.6)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, h); g.moveTo(0, 128); g.lineTo(w, 128); g.stroke(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 10, 1); }
  });
  const LOOK = [ { floor: 'marmer', wall: 0xf2ead8, trim: 0xd8b040, rep: 2.6 }, { floor: 'parket', wall: 0xece2cc, trim: 0x6a4a22, rep: 2.2 }, { floor: 'donker', wall: 0x3a2418, trim: 0xd8b040, rep: 3.0 }, { floor: 'terras', wall: 0xf4f0e6, trim: 0x3e5a3a, rep: 2.4 } ];
  // where the things stand, per floor, in room coordinates (x -13..13, z -7.5..7.5; the front, +z, is open to the camera)
  const SPOT = {
    rond: [-9.2, -2.4], wit: [-6.4, -2.4], aviator: [-3.6, -2.4], nacht: [-0.8, -2.4],
    linnen: [-9.5, -3.2], trainingspak: [-6.5, -3.2], maatpak: [-3.5, -3.2], smoking: [-0.5, -3.2], driedelig: [2.5, -3.2],
    diver: [-9, -1.6], perpetuel: [-5.8, -1.6], tourbillon: [-2.6, -1.6], schakel: [-9, 2.2], medaillon: [-5.8, 2.2],
  };
  const ESC = { x: 8.6, up: { z0: 2.2, z1: -5.2 }, down: { x: 11.4 } }; // the roltrappen on the east side: up rises to the back, down sinks into a well
  function buildFloors() {
    const base = { x: front.door.x, z: front.door.z - BACK };
    floors = FLOORS.map((F, fi) => {
      const L = LOOK[fi], ox = base.x + (fi - 1.5) * GAP, oz = base.z, g = new THREE.Group(); g.position.set(ox, 0, oz); g.visible = false; scene.add(g);
      const K = deps.kit(), GL = deps.kit(), hw = RW / 2, hd = RD / 2, B = (w, h, d, c, x, y, z, ry = 0) => K.box(w, h, d, c, x, y, z, ry);
      const sol = (cx, cz, w, d) => deps.solid(ox + cx - w / 2, ox + cx + w / 2, oz + cz - d / 2, oz + cz + d / 2); // counters, plinths and roltrappen are in the way
      { const dark = new THREE.Mesh(new THREE.PlaneGeometry(RW + 40, RD + 40), mat(0x140c06)); dark.rotation.x = -Math.PI / 2; dark.position.y = 0.002; g.add(dark); }
      const ft = floorTex(L.floor); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(RW / L.rep, RD / L.rep);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), deps.lam({ map: ft })); fl.rotation.x = -Math.PI / 2; fl.position.y = 0.01; fl.receiveShadow = true; g.add(fl);
      // walls, plinth and cornice, columns with gilded capitals
      B(RW + 0.4, RH, 0.3, L.wall, 0, RH / 2, -hd - 0.15); B(0.3, RH, RD, L.wall, -hw - 0.15, RH / 2, 0); B(0.3, RH, RD, L.wall, hw + 0.15, RH / 2, 0);
      B(RW, 0.2, 0.06, L.trim, 0, 0.1, -hd + 0.02); B(RW, 0.25, 0.1, L.trim, 0, RH - 0.15, -hd + 0.04);
      for (const sx of [-1, 1]) for (const z of [-4, 0, 4]) { B(0.5, RH, 0.4, fi === 2 ? 0x4a2e1e : 0xf2ead8, sx * (hw - 0.2), RH / 2, z); B(0.7, 0.3, 0.55, L.trim, sx * (hw - 0.25), RH - 0.15, z); } // pilasters on the side walls (free-standing columns hid the floor from the camera)
      const post = (txt, x, z, bg = '#2a140a', fg = '#f4ecd8') => { K.cyl(0.05, 0.07, 2.3, L.trim, x, 1.15, z, 6); const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.5), deps.lam({ map: deps.signTex([{ t: txt, size: 40 }], bg, fg, 512, 128) })); sg.position.set(x, 2.45, z + 0.06); sg.rotation.x = -0.5; g.add(sg); };
      const plant = (x, z, big) => { K.cyl(0.32, 0.26, 0.6, 0xf4f0e6, x, 0.3, z, 10); K.geo(new THREE.IcosahedronGeometry(big ? 0.75 : 0.5, 0), 0x3e6a3a, x, big ? 1.3 : 1.05, z, 0.3, 0.5, 0, 1, 1.25, 1); };
      // the low cut-away front (the entrance in the middle on the ground floor), tall arched windows in the back wall
      if (fi === 0) { B(hw - 2, 0.6, 0.3, L.wall, -hw / 2 - 1, 0.3, hd + 0.15); B(hw - 2, 0.6, 0.3, L.wall, hw / 2 + 1, 0.3, hd + 0.15); B(4, 0.04, 1.4, 0x6a1e14, 0, 0.03, hd - 0.6); }
      else B(RW, 0.6, 0.3, L.wall, 0, 0.3, hd + 0.15);
      for (const x of [-10, -5, 0, 5]) { B(2.6, 3.0, 0.08, L.trim, x, 2.0, -hd + 0.02); B(2.3, 2.7, 0.1, fi === 3 ? 0x9ac0d8 : 0xbcd4e0, x, 2.0, -hd + 0.03); }
      // the roltrappen: up rises from the front to the back wall, down disappears into a dark well
      if (fi < 3) sol(ESC.x, (ESC.up.z0 + ESC.up.z1) / 2 - 0.3, 1.6, ESC.up.z0 - ESC.up.z1 - 0.6); if (fi > 0) sol(ESC.down.x, -1.8, 1.7, 6.2);
      if (fi < 3) { const { z0, z1 } = ESC.up, len = Math.hypot(z0 - z1, RH), an = Math.atan2(RH, z0 - z1);
        K.box(1.3, 0.2, len, 0x2a2a2e, ESC.x, RH / 2, (z0 + z1) / 2, 0, an); for (const s of [-1, 1]) K.box(0.12, 0.9, len, 0xc8ccd2, ESC.x + s * 0.68, RH / 2 + 0.45, (z0 + z1) / 2, 0, an);
        B(1.6, 0.04, 1.6, 0x8a8e94, ESC.x, 0.03, z0 + 0.8); }
      if (fi > 0) { B(1.6, 0.03, 6.2, 0x0a0806, ESC.down.x, 0.025, -1.8); for (const s of [-1, 1]) B(0.12, 0.9, 6.2, 0xc8ccd2, ESC.down.x + s * 0.72, 0.45, -1.8); B(1.6, 0.04, 1.6, 0x8a8e94, ESC.down.x, 0.03, 2.2); for (let i = 0; i < 6; i++) B(1.2, 0.02, 0.4, 0x3a3a3e, ESC.down.x, 0.03, -4.4 + i * 1.0); }
      // the floor's own things
      const items = ITEMS.filter((it) => it.floor === fi);
      if (fi === 0) { // vitrines with a bust per pair of glasses, the perfume counter, Yvette's desk
        sol(-5, 3.0, 5.7, 1.0); sol(3.6, 2.8, 3.5, 1.1); sol(1.2, -0.6, 2.8, 2.8); sol(-hw + 0.5, 1.5, 0.8, 6.0); sol(-hw + 0.6, -4.6, 1.1, 4.6);
        for (const it of items) { const [x, z] = SPOT[it.id]; sol(x, z, 2.0, 0.9); B(2.0, 1.0, 0.9, 0xf4f0e6, x, 0.5, z); B(2.06, 0.06, 0.96, L.trim, x, 1.02, z); GL.box(1.9, 0.4, 0.86, 0xffffff, x, 1.25, z); K.cyl(0.04, 0.06, 0.25, 0x2a2a2e, x, 1.17, z, 6); K.geo(new THREE.SphereGeometry(0.17, 12, 10), 0xf0e8dc, x, 1.45, z, 0, 0, 0, 0.9, 1.1, 1);
          glassesKit(K, it.look, x, 1.27, z + 0.02, 1.0); }
        B(5.6, 1.0, 0.9, 0xf4f0e6, -5, 0.5, 3.0); B(5.7, 0.06, 1.0, L.trim, -5, 1.02, 3.0); for (let i = 0; i < 18; i++) K.cyl(0.07, 0.08, 0.16 + (i % 3) * 0.05, [0xe8a33d, 0x6a1e14, 0xf4f2ec, 0x9a5ad0, 0x3e5a3a, 0xd8b040][i % 6], -7.4 + i * 0.28, 1.15, 3.0 + (i % 2 ? 0.2 : -0.2), 8);
        B(0.45, 2.4, 6.0, 0xf4f0e6, -hw + 0.35, 1.2, 1.5); for (let r = 0; r < 3; r++) for (let i = 0; i < 14; i++) K.cyl(0.06, 0.07, 0.2, [0xe8a33d, 0xd8b040, 0x6a1e14, 0xf4f2ec, 0x2a140a][(i + r) % 5], -hw + 0.68, 0.75 + r * 0.6, -1.1 + i * 0.38, 6); // the perfume wall
        B(0.5, 2.4, 4.6, 0x3a2414, -hw + 0.35, 1.2, -4.6); for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) { const c = [0x6a1e14, 0xe8a33d, 0x2a140a, 0xf4ecd8, 0x1c2440, 0x5a3418][(i + r * 2) % 6]; B(0.34, 0.3, 0.5, c, -hw + 0.8, 0.82 + r * 0.66, -6.5 + i * 0.75); K.geo(new THREE.TorusGeometry(0.1, 0.018, 4, 10, Math.PI), c, -hw + 0.8, 0.98 + r * 0.66, -6.5 + i * 0.75, 0, Math.PI / 2, 0); } // handbags
        K.cyl(1.3, 1.4, 0.8, 0xf4f0e6, 1.2, 0.4, -0.6, 18); K.cyl(1.32, 1.32, 0.06, L.trim, 1.2, 0.82, -0.6, 18); K.cyl(0.3, 0.22, 0.7, 0xd8b040, 1.2, 1.2, -0.6, 10); // the big flower display in the middle
        for (let i = 0; i < 14; i++) { const an = i * 2.4, r = 0.25 + (i % 3) * 0.2; K.geo(new THREE.IcosahedronGeometry(0.2, 0), [0xe8203a, 0xf2c14e, 0xff8fb8, 0xf4f2ec, 0xe8862c][i % 5], 1.2 + Math.cos(an) * r, 1.75 + (i % 4) * 0.12, -0.6 + Math.sin(an) * r); }
        K.geo(new THREE.IcosahedronGeometry(0.7, 0), 0x3e6a3a, 1.2, 1.55, -0.6, 0, 0, 0, 1, 0.6, 1);
        post('BRILLEN', -4.8, -3.6); post('PARFUMERIE', -8.4, 2.0, '#e8a33d', '#2a140a'); post('INFORMATIE', 5.6, 2.2); plant(-11.5, 6.2, 1); plant(11.5, 6.2, 1);
        B(3.4, 1.05, 1.0, 0x3a2414, 3.6, 0.52, 2.8); B(3.5, 0.06, 1.1, L.trim, 3.6, 1.07, 2.8); // Yvette's desk
        for (let i = 0; i < 4; i++) { const ang = i * 1.57; K.cyl(0.22, 0.28, 0.5, 0xf4f0e6, -1 + Math.cos(ang) * 0.7, 0.25, 2.6 + Math.sin(ang) * 0.4, 10); } // poufs
      } else if (fi === 1) { // mannequins on plinths, a mirror, the fitting rooms
        for (let i = 0; i < 3; i++) sol(-4 + i * 3, 4.4, 2.4, 0.9); sol(-11.6, 0.2, 0.6, 5.0); sol(3.55, -6.4, 4.2, 2.1);
        for (const it of items) { const [x, z] = SPOT[it.id], p = it.paint, su = p.suit; sol(x, z, 1.2, 1.2); const jc = su ? su.jacket : (p.shirt[0] << 16) | (p.shirt[1] << 8) | p.shirt[2], pc = (p.pants[0] << 16) | (p.pants[1] << 8) | p.pants[2];
          K.cyl(0.6, 0.65, 0.22, 0xf2ead8, x, 0.11, z, 14); K.cyl(0.6, 0.6, 0.04, L.trim, x, 0.23, z, 14);
          for (const s of [-1, 1]) K.box(0.17, 0.85, 0.2, pc, x + s * 0.11, 0.68, z); K.box(0.52, 0.62, 0.28, jc, x, 1.42, z); for (const s of [-1, 1]) K.box(0.14, 0.58, 0.16, jc, x + s * 0.34, 1.38, z, 0, 0, s * 0.08);
          if (su) { K.box(0.14, 0.42, 0.02, su.shirt, x, 1.52, z + 0.142); K.box(0.06, 0.36, 0.02, su.tie, x, 1.48, z + 0.155); }
          K.cyl(0.07, 0.08, 0.12, 0xf0e8dc, x, 1.79, z, 8); K.geo(new THREE.SphereGeometry(0.15, 12, 10), 0xf0e8dc, x, 2.0, z, 0, 0, 0, 0.9, 1.15, 1); }
        B(0.12, 2.6, 3.0, L.trim, -hw + 0.12, 1.5, 4.2); B(0.14, 2.3, 2.7, 0xd8e8f0, -hw + 0.16, 1.5, 4.2); // the mirror on the west wall
        for (const zr of [-1.0, 1.4]) { B(0.06, 1.7, 0.06, 0x8a8e94, -11.6, 0.85, zr - 1.1); B(0.06, 1.7, 0.06, 0x8a8e94, -11.6, 0.85, zr + 1.1); B(0.05, 0.05, 2.3, 0x8a8e94, -11.6, 1.7, zr); for (let k = 0; k < 9; k++) B(0.5, 0.85, 0.07, [0x1c2440, 0x34363c, 0x5a1420, 0xe8dcc0, 0x2a140a][(k + (zr > 0 ? 2 : 0)) % 5], -11.6, 1.22, zr - 1.0 + k * 0.25); } // suit rails
        post('HERENMODE', -3.5, -1.4, '#6a1e14', '#f4ecd8'); post('PASKAMERS', 3.6, -4.4); plant(-11.5, 6.4, 1); plant(5.5, 5.8, 0);
        for (const x of [2.5, 4.6]) { B(0.1, 2.6, 2.0, L.trim, x - 1.0, 1.3, -6.4); B(2.0, 0.08, 2.0, 0x6a4a22, x, 2.6, -6.4); B(1.9, 2.3, 0.05, 0x6a1e14, x, 1.25, -5.4); }
        for (let i = 0; i < 3; i++) { B(2.4, 0.85, 0.9, 0x6a4a22, -4 + i * 3, 0.42, 4.4); for (let k = 0; k < 6; k++) B(0.32, 0.08 + (k % 3) * 0.06, 0.42, [0xf4f2ec, 0x8a2e1e, 0x1c2440, 0xd9a21b][(i + k) % 4], -4.9 + i * 3 + k * 0.36, 0.9 + (k % 3) * 0.03, 4.4); } // folded shirts
      } else if (fi === 2) { // glass vitrines on dark wood, chains on velvet busts, a safe-door clock in the back
        sol(3, 3.2, 4.0, 1.2); for (const z of [-4.8, -1.4, 2.0]) sol(-hw + 0.4, z, 0.8, 2.6);
        for (const it of items) { const [x, z] = SPOT[it.id]; sol(x, z, 2.2, 1.0); B(2.2, 1.0, 1.0, 0x2a1a10, x, 0.5, z); B(2.26, 0.05, 1.06, L.trim, x, 1.02, z); GL.box(2.1, 0.45, 0.96, 0xffffff, x, 1.27, z); B(1.4, 0.06, 0.5, 0x5a1420, x, 1.07, z);
          if (it.slot === 'horloge') { watchKit(K, it.look, x - 0.07, 1.14, z); }
          else { K.box(0.36, 0.42, 0.18, 0x3a0e14, x, 1.3, z); K.geo(new THREE.TorusGeometry(0.12, 0.02, 5, 16, Math.PI), 0xe8c050, x, 1.5, z + 0.1, Math.PI, 0, 0); if (it.id === 'medaillon') K.cyl(0.06, 0.06, 0.015, 0xe8c050, x, 1.36, z + 0.1, 12, Math.PI / 2); } }
        K.cyl(1.1, 1.1, 0.25, 0x8a8e94, 3.0, 2.2, -hd + 0.2, 20, Math.PI / 2); K.cyl(0.9, 0.9, 0.3, 0xa8acb2, 3.0, 2.2, -hd + 0.22, 20, Math.PI / 2); for (let i = 0; i < 3; i++) K.box(1.2, 0.08, 0.08, 0xd8b040, 3.0, 2.2, -hd + 0.4, 0, 0, i * 1.05);
        for (const [x, z] of [[1.5, 3.2], [4.5, 3.2]]) { K.cyl(0.35, 0.4, 0.45, 0x5a1420, x, 0.22, z, 12); } B(2.4, 0.04, 1.2, 0x5a1420, 3, 0.75, 3.2); // a little lounge for the paperwork
        for (const z of [-4.8, -1.4, 2.0]) { B(0.6, 2.2, 2.6, 0x2a1a10, -hw + 0.4, 1.1, z); GL.box(0.5, 1.2, 2.4, 0xffffff, -hw + 0.45, 1.5, z); for (let r = 0; r < 3; r++) for (let k = 0; k < 5; k++) K.cyl(0.05, 0.05, 0.03, [0xe8c050, 0xc8ccd2, 0xd8b040][(r + k) % 3], -hw + 0.5, 1.05 + r * 0.38, z - 0.9 + k * 0.45, 10, 0, 0, Math.PI / 2); } // wall cabinets
        B(5.0, 0.03, 3.2, 0x5a1420, -6.0, 0.02, 0.3); post('HORLOGES', -5.8, -0.4, '#1c2440', '#e8c050'); post('JUWELEN', -9.0, 3.4, '#5a1420', '#e8c050');
        K.cyl(0.25, 0.25, 1.9, 0x1a1a1e, 0.6, 0.95, 6.2, 8); // Gerrit, the guard, has his stool by the stairs
      } else { // the restaurant: tables, a bar, and the view through the back windows (the plein, the bandstand, the Paleis)
        sol(4.0, -4.8, 5.0, 0.9); sol(-10.6, -4.8, 2.2, 1.8);
        for (const [x, z] of [[-9, -2.4], [-5.6, -2.4], [-2.2, -2.4], [-9, 1.6], [-5.6, 1.6], [-2.2, 1.6], [1.4, 1.6]]) { sol(x, z, 2.2, 1.0); K.cyl(0.55, 0.55, 0.05, 0xf8f6f0, x, 0.76, z, 14); K.cyl(0.06, 0.08, 0.74, 0x3a3a3a, x, 0.37, z, 6); K.cyl(0.04, 0.04, 0.18, 0xf2c14e, x, 0.88, z, 6);
          for (const s of [-1, 1]) { K.box(0.42, 0.06, 0.42, 0x3e5a3a, x + s * 0.8, 0.46, z); K.box(0.42, 0.5, 0.06, 0x3e5a3a, x + s * 0.8, 0.72, z - 0.2); } }
        B(5.0, 1.1, 0.8, 0x3e5a3a, 4.0, 0.55, -4.8); B(5.1, 0.06, 0.9, 0xd8b040, 4.0, 1.12, -4.8); for (let i = 0; i < 14; i++) K.cyl(0.05, 0.06, 0.3, [0x3e6a3a, 0x8a2e1e, 0xd8b040, 0xf4f2ec][i % 4], 2.0 + i * 0.3, 1.3, -5.25, 6);
        plant(-11.6, -6.4, 1); plant(-11.6, 6.4, 1); plant(6.0, 6.4, 0); post('DAKTERRAS', -5.6, 4.6, '#3e5a3a', '#f4ecd8');
        K.box(2.2, 1.0, 1.4, 0x1a1a1e, -10.6, 0.5, -5.0); K.box(2.0, 0.08, 1.2, 0x0a0a0c, -10.6, 1.04, -5.0); K.box(0.6, 0.06, 0.4, 0x1a1a1e, -10.6, 0.48, -3.8); // a grand piano in the corner
        const view = new THREE.Mesh(new THREE.PlaneGeometry(RW - 2, 3.0), deps.lam({ map: viewTex(), emissive: 0x302820 })); view.position.set(-0.5, 2.0, -hd + 0.09); g.add(view);
      }
      // the floor sign by the roltrappen: where you are, what is where
      { const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.3), deps.lam({ map: deps.signTex([{ t: `${F.name.toUpperCase()} · ${F.dept}`, size: 30 }, ...FLOORS.map((q, i) => ({ t: `${i === 0 ? 'BG' : i}  ${q.dept}${i === fi ? '  ◄' : ''}`, size: 22, color: i === fi ? '#e8a33d' : '#f4ecd8' }))], '#2a140a', '#f4ecd8', 512, 256) })); sg.position.set(ESC.x - 2.3, 2.6, -hd + 0.1); g.add(sg); }
      { const lg = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.9), new THREE.MeshLambertMaterial({ map: logoTex() })); lg.position.set(-1.5, RH - 0.65, -hd + 0.1); g.add(lg); }
      const km = K.build(); if (km) { km.castShadow = !deps.low; g.add(km); }
      const gm = GL.build(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false })); if (gm) { gm.castShadow = false; g.add(gm); }
      const light = new THREE.PointLight(fi === 2 ? 0xffd8a0 : 0xfff0d8, 0, RW * 1.2, 1.2); light.position.set(0, RH - 0.3, 0.5); g.add(light);
      mergeStatic(g, (o) => o === fl);
      return { g, ox, oz, light, items, staff: null, shoppers: [] };
    });
    interacts();
  }
  let logoT = null;
  function logoTex() { if (logoT) return logoT; logoT = deps.canvasTex(1024, 220, (g, w, h) => { g.fillStyle = '#f4ecd8'; g.fillRect(0, 0, w, h); korf(g, 110, 115, 0.8); g.fillStyle = '#2a140a'; { let fs = 140; do { g.font = `italic 700 ${fs}px Georgia, serif`; fs -= 6; } while (g.measureText('de Kaaskorf').width > 780 && fs > 50); } g.textBaseline = 'middle'; g.fillText('de Kaaskorf', 210, 110); }); return logoT; }
  function viewTex() { // the plein from the roof: sky, the Paleis across, roofs, the bandstand, people
    return deps.canvasTex(1024, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9ac4e0'); gr.addColorStop(1, '#e8dcc0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 14; i++) { const x = i * 76, hh = 30 + (i * 37) % 26; g.fillStyle = ['#8a4a3a', '#6a3a30', '#9a5a44', '#7a4a38'][i % 4]; g.fillRect(x, h - 26 - hh, 74, hh); g.beginPath(); g.moveTo(x, h - 26 - hh); g.lineTo(x + 37, h - 46 - hh); g.lineTo(x + 74, h - 26 - hh); g.fill(); }
      g.fillStyle = '#d8ccb0'; g.fillRect(560, 30, 300, 72); g.fillStyle = '#5f9c86'; g.beginPath(); g.arc(710, 30, 24, Math.PI, 0); g.fill(); g.fillStyle = '#2a3a4a'; for (let i = 0; i < 12; i++) g.fillRect(572 + i * 24, 48, 10, 16);
      g.fillStyle = '#b8a48a'; g.fillRect(0, h - 26, w, 26); g.fillStyle = '#2a5a3a'; g.beginPath(); g.moveTo(330, h - 26); g.lineTo(380, h - 52); g.lineTo(430, h - 26); g.fill();
      for (let i = 0; i < 40; i++) { g.fillStyle = ['#2a2a2a', '#8a2e1e', '#1c2440', '#e8a33d'][i % 4]; g.fillRect((i * 97) % w, h - 22 + (i % 3) * 4, 4, 9); }
    });
  }
  // staff and a few shoppers per floor, made when the floor is first shown
  const STAFF = [
    { name: 'Yvette van Dam', at: [3.6, 2.2], look: mk({ fem: 1, skin: 0xf0c8a8, hair: 0xd8b860, hs: 'big', body: 'slim', shirt: 0x1a1a1e, pants: 0x1a1a1e, skirt: 0x1a1a1e, heels: 1, chain: 1 }) },
    { name: 'Meneer Sebastiaan', at: [-6.5, -1.6], look: mk({ skin: 0xe8c0a0, hair: 0x2a1a10, hs: 'slick', body: 'slim', shirt: 0xf4f2ec, jacket: 0x1a1a1e, pants: 0x1a1a1e, buttons: 1 }) },
    { name: 'Mevrouw Goudsmit', at: [-7.4, 0.4], look: mk({ fem: 1, skin: 0xe0b090, hair: 0x6a6a6a, hs: 'big', glasses: 1, body: 'stocky', shirt: 0x5a1420, jacket: 0x1a1a1e, pants: 0x1a1a1e, skirt: 0x1a1a1e }) },
    { name: 'Ober Maarten', at: [4.0, -4.0], look: mk({ skin: 0xd8a880, hair: 0x1a1210, hs: 'buzz', body: 'slim', shirt: 0xf4f2ec, pants: 0x1a1a1e, buttons: 1 }) },
  ];
  const SHOP = [
    mk({ fem: 1, skin: 0xf2d0b8, hair: 0x2a1a10, hs: 'long', body: 'slim', shirt: 0xe8dcc8, jacket: 0x8a6a4a, pants: 0x2a2a30, heels: 1 }),
    mk({ skin: 0xc8946a, hair: 0x1a1210, hs: 'slick', beard: 0x1a1210, body: 'stocky', shirt: 0x1a1a1e, jacket: 0x34363c, pants: 0x1a1a1e, chain: 1 }),
    mk({ fem: 1, skin: 0xe0b090, hair: 0xb0aaa0, hs: 'big', body: 'stocky', shirt: 0x6a1e14, pants: 0x2a2a30, skirt: 0x2a2a30 }),
    mk({ skin: 0xf0c8a8, hair: 0xe8c860, hs: 'normal', body: 'slim', shirt: 0xf4f2ec, jacket: 0x1c2440, pants: 0xe8dcc0, glasses: 1 }),
  ];
  const SHOP_AT = [[[-2.4, 0.4, 0.4], [1.6, 4.2, 3.0]], [[-8.0, -1.4, Math.PI], [0.8, 1.8, -0.6]], [[-4.2, 0.6, 2.8], [-7.4, 3.8, 0]], [[-6.4, 1.6, Math.PI / 2], [-1.4, -2.4, -Math.PI / 2]]];
  function people(fi) {
    const F = floors[fi]; if (F.staff) return; const st = STAFF[fi];
    F.staff = deps.makePerson(st.look); F.staff.position.set(st.at[0], 0, st.at[1]); F.staff.rotation.y = 0; F.g.add(F.staff);
    SHOP_AT[fi].slice(0, deps.low ? 1 : 2).forEach(([x, z, ry], i) => { const p = deps.makePerson(SHOP[(fi + i) % SHOP.length]); p.position.set(x, 0, z); p.rotation.y = ry; if (fi === 3 && deps.sit) deps.sit(p, 0.47); F.g.add(p); F.shoppers.push(p); });
  }

  // ---- in and out, up and down
  const boundsOf = (F) => ({ x0: F.ox - RW / 2 + 0.4, x1: F.ox + RW / 2 - 0.4, z0: F.oz - RD / 2 + 0.4, z1: F.oz + RD / 2 - 0.25 });
  function show(fi, at) {
    if (cur >= 0) { floors[cur].g.visible = false; floors[cur].light.intensity = 0; }
    cur = fi; const F = floors[fi]; F.g.visible = true; F.light.intensity = 2.6; people(fi);
    player.position.set(F.ox + at[0], 0, F.oz + at[1]); player.rotation.y = at[2] ?? Math.PI;
    deps.setBounds(boundsOf(F)); deps.snapCam();
  }
  function enter() {
    if (!openNow()) { deps.toast('DE KAASKORF', `Gesloten. Open every day from ${OPEN[0]}:00 to ${OPEN[1]}:00. Portier Ferdinand does not negotiate.`, 3); return; }
    if (!floors) buildFloors();
    deps.beep(784, 0.08, 'sine', 0.04); setTimeout(() => deps.beep(1046, 0.12, 'sine', 0.035), 110);
    transit.go(() => {
      prev = { bounds: deps.bounds(), door: { ...front.door } }; inside = true; S().visits++;
      show(0, [0, RD / 2 - 1.0, Math.PI]);
      const c = card(); deps.toast('DE KAASKORF', `Begane grond · Parfumerie & Brillen. Roltrappen to Herenmode, Horloges & Juwelen and Restaurant De Korf on the right.${sale() ? ' <b>Drie Kaze Dagen: 25% off everything.</b>' : ''}${c[2] ? ` Your ${c[1]}: ${Math.round(c[2] * 100)}% off.` : ''}`, 5);
    }, { label: 'De Kaaskorf', theme: 'room' });
  }
  function leave() {
    if (!inside) return; const p = prev; endTry();
    deps.beep(1046, 0.06, 'sine', 0.03);
    transit.go(() => { inside = false; if (cur >= 0) { floors[cur].g.visible = false; floors[cur].light.intensity = 0; } cur = -1; deps.setBounds(p ? p.bounds : null); if (p) player.position.set(p.door.x, 0, p.door.z + 0.4); player.rotation.y = 0; prev = null; deps.snapCam(); deps.save(); });
  }
  function ride(to) {
    endTry(); deps.beep(523, 0.06, 'triangle', 0.03);
    transit.go(() => { show(to, to > cur ? [ESC.down.x, 2.9, Math.PI] : [ESC.x, ESC.up.z0 + 1.4, Math.PI]); deps.toast(FLOORS[to].name.toUpperCase(), FLOORS[to].dept, 2); }, { label: FLOORS[to].dept, theme: 'room' });
  }

  // ---- buying, trying on, wearing
  const rankOK = (it) => (deps.rank() | 0) >= (it.rank || 0);
  function endTry() { if (!tryOn) return; tryOn = null; const wo = deps.woning(); if (wo) wo.applyOutfit(); }
  function wearing(it) { const s = S(); if (it.slot === 'pak') { const wo = deps.woning(); return !!(wo && wo.ensure().outfit === 'kk_' + it.id); } return s.wear[it.slot] === it.id; }
  function item(it) {
    const F = floors[cur], who = STAFF[cur].name, p = priceOf(it), own = owns(it.id);
    if (F.staff) F.staff.rotation.y = Math.atan2(player.position.x - F.staff.position.x - F.ox, player.position.z - F.staff.position.z - F.oz);
    const perks = Object.keys(it.perk).map((k) => ({ tough: '+1 hit', steady: 'steadier aim', fleet: 'faster', sense: 'guards slower', grip: 'longer reach', shark: '+10% raid pay', adren: 'longer combos', medic: 'heals sooner' }[k] || k)).join(', ');
    const head = `<b>${it.name}</b> · ${it.brand}<br><small>${it.desc}<br>While worn: ${perks}.</small><br>`;
    if (own) {
      const on = wearing(it);
      return deps.choice(who, head + `<small>Yours. ${on ? 'You are wearing it.' : 'In your wardrobe.'}</small>`, [on ? (it.slot === 'pak' ? 'Keep it on' : 'Take it off') : 'Wear it now', 'Leave it'], (i) => {
        if (i !== 0) return; if (it.slot === 'pak') { const wo = deps.woning(); if (wo && !on) wo.wear('kk_' + it.id); } else wearAcc(it.id, !on); });
    }
    if (!rankOK(it)) return deps.choice(who, head + `<small>${pick(['I am afraid this piece is reserved, meneer.', 'For our most established clients only, meneer.'])} (rank <b>${RANKS[it.rank]}</b>)</small>`, ['I understand'], () => {});
    const can = state.money >= p, was = it.price !== p ? ` <s>${fmt(it.price)}</s>` : '';
    const opts = [can ? `Buy it: ${fmt(p)}` : `${fmt(p)} (you have ${fmt(state.money)})`, it.slot === 'pak' || it.slot === 'bril' || it.slot === 'horloge' ? 'Try it on' : 'Hold it up', 'No, thank you'];
    deps.choice(who, head + `<b>${fmt(p)}</b>${was}`, opts, (i) => {
      if (i === 0 && can) buy(it, p);
      else if (i === 1) { tryIt(it); deps.toast('PASSPIEGEL', `${it.name}, on Eddy. ${pick(['It suits him. It really does.', 'Shooki would laugh. Then borrow it.', 'Pa would ask what it cost. Then not speak for a day.'])}`, 3); }
    });
  }
  function tryIt(it) {
    if (it.slot === 'pak') { tryOn = it.id; const wo = deps.woning(); const keep = wo && wo.ensure().outfit; if (wo) { wo.ensure().outfit = 'kk_' + it.id; wo.applyOutfit(true); wo.ensure().outfit = keep; } return; }
    if (it.slot === 'ketting') return; // shown in the vitrine; the chain needs a shirt to sit on
    applyAcc({ [it.slot]: it.id }); tryOn = it.id; setTimeout(() => { if (tryOn === it.id) { tryOn = null; applyAcc(); } }, 8000); // taken back off after a look in the mirror
  }
  function buy(it, p) {
    const s = S(); if (state.money < p || owns(it.id)) return;
    deps.addMoney(-p); s.owned[it.id] = 1; s.spent += p; tryOn = null;
    const before = card(); // (the card is checked again after the spend below)
    if (it.slot === 'pak') { const wo = deps.woning(); if (wo) wo.wear('kk_' + it.id); } else { s.wear[it.slot] = it.id; applyAcc(); if (it.slot === 'ketting') { const wo = deps.woning(); if (wo) wo.applyOutfit(); } }
    const rep = Math.max(10, Math.round(p / 2000)); if (deps.addRep) deps.addRep(rep);
    deps.beep(1320, 0.08, 'triangle', 0.05); setTimeout(() => deps.beep(1760, 0.12, 'triangle', 0.04), 100);
    const c = card(); deps.save();
    deps.toast('GEKOCHT', `${it.name} (${it.brand}), ${fmt(p)}. Eddy wears it out of the store. The street notices: +${rep} rep.${c[1] !== before[1] && c[2] ? ` <b>${c[1]}!</b> ${Math.round(c[2] * 100)}% off from now on.` : ''}`, 5);
    if (deps.onBuy) deps.onBuy(it, p);
  }
  function yvette() {
    const s = S(), c = card(), nxt = CARD.find((q) => q[0] > s.spent);
    deps.choice('Yvette van Dam', `Welcome to De Kaaskorf, meneer ${s.visits > 3 ? 'Eddy' : ''}. I am your personal shopper. ${sale() ? 'And it is the <b>Drie Kaze Dagen</b>: 25% off everything.' : 'The next Drie Kaze Dagen start in ' + ((20 - (deps.day() | 0) % 28 + 28) % 28) + ' days.'}<br><small>Spent here: <b>${fmt(s.spent)}</b> · ${c[1]}${c[2] ? ` (${Math.round(c[2] * 100)}% off)` : ''}${nxt ? ` · ${fmt(nxt[0] - s.spent)} more for the ${nxt[1]}` : ''}</small>`,
      ['What do you sell?', 'My accessories', 'A spritz of perfume', 'Thank you'], (i) => {
        if (i === 0) deps.dialogue([['Yvette van Dam', 'Glasses here on the ground floor, from Brillenhuis Van Oog to Gorgonzola Milano. Herenmode on the first: Atelier Pecorino does the suits. Watches and gold on the second, behind the glass. And lunch on the roof, with the whole plein at your feet.'], ['Yvette van Dam', 'Spend a quarter of a million with us and you get the Kaaskorf Card: 5% off. A million, and it turns gold: 10%, and the champagne upstairs is on the house.'], ['Eddy Jr.', '(A million. On clothes. Pa wore the same jacket from 1987 to 2019.)']]);
        else if (i === 1) accMenu();
        else if (i === 2) { const d = deps.day() | 0; if (s.spritz === d) return deps.dialogue([['Yvette van Dam', 'You already smell of Eau de Komijn, meneer. Any more and the dogs follow you home.']]); s.spritz = d; deps.save();
          deps.dialogue([['Yvette van Dam', pick(['Eau de Komijn, by Maison Saffraan. Top notes of cumin, a heart of leather, and underneath... the warehouse, somehow.', 'Kardemom Noir. Very exclusive. We sell four bottles a year, three to the same man.', 'Our bestseller: Oude Kaaswijk pour Homme. Frituur and old money.'])], ['Eddy Jr.', pick(['(I smell like Pa\'s spice rack. In a good way.)', '(Shooki is going to sniff me and say nothing. That means it is good.)'])]]); }
      });
  }
  function waiter() {
    const s = S(), d = deps.day() | 0, c = card(), champFree = c[2] >= 0.1, lunch = 450, champ = champFree ? 0 : 2500;
    deps.choice('Ober Maarten', `Restaurant De Korf, meneer. The table by the window? The whole plein, the Paleis, the tourists on the bandstand.`, [s.lunch === d ? 'Lunch (you had it today)' : `Lunch van de chef: ${fmt(lunch)} (+1 hit on the next raid)`, s.champ === d ? 'Champagne (done today)' : `Champagne for the whole room: ${champ ? fmt(champ) : 'on the house'} (+rep)`, 'Just looking'], (i) => {
      if (i === 0 && s.lunch !== d) { if (state.money < lunch) return deps.toast('DE KORF', 'Not enough Wilders for lunch. The view is free.', 2.5); deps.addMoney(-lunch); s.lunch = d; const wo = deps.woning(); if (wo) wo.ensure().fedDay = d;
        deps.save(); deps.dialogue([['Ober Maarten', pick(['Gebakken zeetong, beurre noisette, a little salad. The chef uses your kerrie in the sauce. He says.', 'Steak tartaar, Eddy & Zn peper on the side. Pa would have sent it back to be cooked.', 'Kalfsoester with a saffron risotto. The saffron is yours. Probably.'])], ['Eddy Jr.', '(Full. Strong. Ready for anything. Even the Lampas.)']]); deps.toast('DE KORF', '+1 hit on your next raid.', 3); }
      else if (i === 1 && s.champ !== d) { if (state.money < champ) return deps.toast('DE KORF', 'Not enough Wilders for a round.', 2.5); if (champ) deps.addMoney(-champ); s.champ = d; if (deps.addRep) deps.addRep(25); deps.save();
        deps.dialogue([['Ober Maarten', 'Champagne for the room, compliments of meneer Eddy of Eddy & Zn!'], ['A lady by the window', 'Eddy & Zn? The spice people? Darling, we have their kip shoarma kruiden at home.'], ['Eddy Jr.', '(Rich people saying my name. Pa would pretend not to hear. Then tell everyone for a month.)']]); deps.toast('DE KORF', '+25 rep. The room knows your name.', 3); }
    });
  }
  let inOn = false;
  function interacts() {
    if (inOn) return; inOn = true;
    const at = (fi, x, z) => () => (floors && cur === fi ? new THREE.Vector3(floors[fi].ox + x, 0, floors[fi].oz + z) : new THREE.Vector3(0, -99, 0));
    const ok = (fi) => () => inside && cur === fi && !deps.busy();
    deps.addInteract({ pos: at(0, 0, RD / 2 - 0.4), r: 1.6, enabled: ok(0), label: () => 'Naar buiten · het plein', act: leave });
    for (let fi = 0; fi < FLOORS.length; fi++) {
      if (fi < 3) deps.addInteract({ pos: at(fi, ESC.x, ESC.up.z0 + 0.8), r: 1.4, enabled: ok(fi), label: () => `Roltrap omhoog · ${FLOORS[fi + 1].dept}`, act: () => ride(fi + 1) });
      if (fi > 0) deps.addInteract({ pos: at(fi, ESC.down.x, 2.2), r: 1.4, enabled: ok(fi), label: () => `Roltrap omlaag · ${FLOORS[fi - 1].dept}`, act: () => ride(fi - 1) });
      for (const it of ITEMS.filter((q) => q.floor === fi)) { const [x, z] = SPOT[it.id];
        deps.addInteract({ pos: at(fi, x, z + 0.95), r: 1.0, enabled: ok(fi), label: () => `${it.name} · ${owns(it.id) ? (wearing(it) ? 'wearing it' : 'yours') : fmt(priceOf(it))}`, act: () => item(it) }); }
    }
    deps.addInteract({ pos: at(0, 3.6, 3.6), r: 1.5, enabled: ok(0), label: () => 'Yvette van Dam · personal shopper', act: yvette });
    deps.addInteract({ pos: at(1, -9, 5.0), r: 1.4, enabled: ok(1), label: () => 'De spiegel', act: () => deps.toast('DE SPIEGEL', pick(['Eddy Jr., in a Kaaskorf mirror. Taller than in the warehouse mirror. Kaaskorf mirrors are like that.', 'Not bad. Not bad at all. Shooki would say "who died". Ignore Shooki.']), 3) });
    deps.addInteract({ pos: at(2, -7.4, 1.0), r: 1.5, enabled: ok(2), label: () => 'Mevrouw Goudsmit · praten', act: () => deps.dialogue([['Mevrouw Goudsmit', pick(['Look, don\'t touch. Touch, and Gerrit by the door will have a word.', 'The Tourbillon? Fourteen were made. Six are in Dubai, one is in a drawer in Wassenaar. Number 7 is right here.', 'Gold is the only thing in Kaasland that never goes off, meneer. Unlike your spice. No offence.'])]]) });
    deps.addInteract({ pos: at(3, 4.0, -3.4), r: 1.6, enabled: ok(3), label: () => 'Ober Maarten · een tafel', act: waiter });
  }
  function update(dt) {
    followNeck();
    if (front && front.portier && deps.here() === front.t && !inside) deps.animate(front.portier, 0, dt);
    if (!inside || cur < 0) return;
    const F = floors[cur]; if (F.staff) deps.animate(F.staff, 0, dt); for (const p of F.shoppers) deps.animate(p, 0, dt);
  }
  const camFocus = (p) => { const F = floors[cur]; return new THREE.Vector3(F.ox * 0.4 + p.x * 0.6, 0, (F.oz - 1.6) * 0.4 + p.z * 0.6); };
  const camHeight = () => (deps.low ? 12.5 : 11.5);
  // for Kaassan Diamonds (js/kaassan.js): its pieces live in the same ITEMS and the same wardrobe, bought and sold over its own counter
  function grant(id, on = true) { const it = byId[id] || ITEMS.find((q) => q.id === id); if (!it) return; byId[id] = it; S().owned[id] = 1; if (on) wearAcc(id, true); else deps.save(); }
  function revoke(id) { const s = S(), it = byId[id]; if (!it) return; delete s.owned[id]; if (s.wear[it.slot] === id) { s.wear[it.slot] = null; applyAcc(); if (it.slot === 'ketting') { const wo = deps.woning(); if (wo) wo.applyOutfit(); } } deps.save(); }
  const wornId = (slot) => { const id = S().wear[slot]; return id && owns(id) ? id : null; };
  return { forget: (t) => { if (front && front.t === t) front = null; }, /* its district town was dropped (js/wijk.js drop); built again, buildFront sets it anew */ buildFront, enter, leave, update, inside: () => inside, floor: () => cur, camFocus, camHeight, applyAcc, extraPerk, chain, accMenu, owns, ITEMS, grant, revoke, wearAcc, wornId, FLOORS, ride, buy, card, sale, get front() { return front; }, debugGo: (fi) => { if (!floors) buildFloors(); inside = true; prev = prev || { bounds: deps.bounds(), door: { ...front.door } }; show(fi, [0, 3, Math.PI]); } };
}
