// The other districts as open streets (Tristan 2026-11-26: "complete open world, but only per district it should be
// opened"). The snelweg used to end at a car park and drop Eddy straight into the raid. Now the afrit ends in the
// district itself: a grid of streets (two long ones, four dwarsstraten) where every joint of that clan has its own
// door. Eddy parks, walks or borrows a car, and kicks in the door he came for (or another one that is open to him).
// A district exists only once the story lets him drive there (the joints' own unlock rules), so the map opens
// district by district: Oude Kaaswijk, Hipsterheuvel, De Duistere Dokken, De Zandwijk.
//
// Each district is built the first time Eddy arrives, far from the home streets, and hidden again when he leaves.
// While he is there main.js treats him as "away" (the same gate as a trip), so nothing at home interrupts.

import { buildRotondes, buildGiveWays, DIMS } from './rotonde.js';
import { buildLights, phase as lightPhase } from './stoplicht.js';
import { build as buildLandmark, LANDMARKS, WIJK_LANDMARKS, WIJK_ART, stall, letters } from './landmarks.js';
import { tileMesh } from './tilesplit.js';
import { SHADOW_GEO } from './richtex.js';
import { makeBackdrop } from './wegzicht.js'; // (2026-12-09) the hazy skyline past the district's last houses
import { SAND_SIGNS, buurtMoskee, buurthuis, FANCY_CARS, FANCY_PAINT } from './shoarma.js';
import { createSurface, KR, zebra, zebraS } from './kruising.js'; import { gridOf, KUST } from './stadsplan.js'; import { buildCoast } from './kaasveningen.js'; import { createTrams } from './tram.js'; // (2026-12-25) real intersections, each town's own street measurements, and the trams of Oude Kaaswijk
import { laneNet, gridLanes, RING_R } from './rijstrook.js'; import { dressTown, dressPlein, CART_SIGN } from './cultuur.js'; // (2026-12-24) each quarter's own culture over the streets, on the facades and on the plein // De Zandwijk: the shoarmastraat and its buurtmoskee

export const WIJKEN = {
  lampas: { name: 'Oude Kaaswijk', real: 'het Centrum', gang: 'Lampas', seed: 11, at: 0, store: true, // (2026-12-06) De Kaaskorf faces the plein across the first street (js/kaaskorf.js)
    signs: ['FRITUUR DE VETTE HAP', 'CAFE HET VETTE VARKEN', 'GOKHAL JACKPOT', 'SLAGERIJ VAN KAAS', 'TABAK & LOTTO', 'SNACKBAR OUD-VET', 'KROEG DE LAMP', 'PATAT SPECIAAL'] },
  nosh: { name: 'Hipsterheuvel', real: 'Kaasterdam-Noord', gang: 'Noshgey Kariot', seed: 23, at: 1, colors: [0xf2c8d0, 0xcfe8d8, 0xf6e7b0, 0xc8dcf2, 0xe8d0f0, 0xf4d4b8], tree: 2,
    signs: ['HAVERMELKBAR', 'YOGA & KOMBUCHA', 'FIETSCAFE DE KETTING', 'VINTAGE', 'BARBIER BAARD', 'PLANTENWINKEL', 'BROODJE AVOCADO', 'COWORKING'] },
  docks: { name: 'De Duistere Dokken', real: 'het Oosterdok', gang: 'Abdavissies', seed: 37, at: 2, colors: [0x3a4450, 0x4a4038, 0x2e3a44, 0x5a5048, 0x38424a], brick: true, old: 'pakhuis', tree: 0, pastel: true,
    // (2026-12-24, Tristan: "Abdavissies focus on Suriname and Curaçao stuff") the harbour trades sit between tokos, roti shops and an Antillean snack bar
    signs: ['TOKO PARAMARIBO', 'HAVENCAFE HET ANKER', 'ROTI SHOP MOKSI', 'SCHEEPSHANDEL', 'SNACK DUSHI', 'KAPPER FRESH FADE', 'CAFE BON BINI', 'VISHAL', 'BAKKERIJ WARUNG', 'TOKO WILLEMSTAD', 'ZEEMANSHUIS', 'ROTI & BARA TANTE LYDIA'] },
  sand: { name: 'De Zandwijk', real: 'Kaasterdam-West', gang: 'Paravim', seed: 53, at: 3, colors: [0xe8d2a0, 0xf2ead8, 0xd8a868, 0xc87848, 0xf0dcb0], ground: 0xd8b878, tree: 0,
    signs: SAND_SIGNS, cycle: true, flats: true, messy: true }, // (2026-12-06) 90s galerijflats, not well kept, rubbish on the street // (2026-12-06) a shoarma zaak on every corner, each with its own logo (js/shoarma.js), in turn up the street
  // De Peperpijp (2026-11-27): no gang, no joints. The old quarter round the Albert Kuipmarkt, off the A10 at S109, where the
  // spoed customers have their kitchens (js/spoed.js). Always open: Eddy drives the bags here and unloads at the kerb.
  pijp: { name: 'De Peperpijp', real: 'De Pijp', market: true, gang: 'customers', seed: 89, at: 5, colors: [0x8a4a3a, 0x9a5a44, 0x6a3a30, 0x7a4a38, 0xa0644a], brick: true, old: 'pijp', tree: 1,
    shops: ['Grillroom Zuid', 'Restaurant De Lepel', 'Kapsalon King', 'Snackbar Bij Henk', 'Eetcafé Het Kuipje', 'Toko Sranang', 'Shoarma Ferdinand Bol', 'Nachtwinkel Abdel'],
    signs: ['ALBERT KUIPMARKT', 'BRUIN CAFE DE ZWAAN', 'FIETSENMAKER', 'STROOPWAFELS', 'HARING & ZO', 'BLOEMEN', 'KAPPER', 'SIGARENMAGAZIJN'],
    intro: 'Albert Kuipmarkt, terrasjes, bakfietsen. Your spoed customers have their kitchens here. The road back to the A10 is at the west end, where you came in.' },
  air: { name: 'Schiptagat', gang: 'airport', seed: 71, at: 4, custom: true },
  // De Bazaar in Beverkaas (2027-01-01, js/bazaar.js builds it): the market hall up the A5 past the Hoogovens. First seen with Pa in the Voorspel, open to everybody after it
  bazaar: { name: 'De Bazaar', real: 'Beverkaas', gang: 'customers', road: 'A5', bazaar: true, seed: 53, at: 8, colors: [0xe8d4a8, 0xd8c8a0, 0xc8b898], tree: 1, ground: 0x8aa860, signs: [],
    intro: 'The food hall is through the purple tent and straight on. Two grills a day are broken, and every register is empty. The A5 home is the way you came in, west.' },
  // Almere (2026-11-28): the polder town over the IJmeer, off the A6. No joints: Blokaas Specijeren has its hall here (js/blokaas.js).
  // New, flat and tidy: yellow brick, wide streets, free parking, a woonboulevard and a kringloop.
  // Den Kaas (part 1, js/denkaas.js): the seat of government, down the A4 past Schiptagat. A town like the others: the A4
  // runs up to its west end and is stitched to the first street (js/naad.js), Het Binnenhof stands on the north side (js/haags.js)
  haag: { name: 'Den Kaas', real: 'Den Haag', gang: 'De Nette Heeren', road: 'A4', seed: 131, at: 7, colors: [0xf0ebdf, 0xe4dccb, 0xa5583f, 0xf6f2e8, 0x8f4a38], brick: true, old: 'haags', tree: 1,
    signs: ['BRASSERIE DE MOTIE', 'HARINGKAR DE FRACTIE', 'KAPPER DE NETTE KOP', 'LOBBYKANTOOR V.D. BERG', 'TOKO SCHEVENINGSEWEG', 'KLEERMAKER VAN STAND', 'CAFE DE FORMATIE', 'ANTIEK & ZILVER', 'SIGAREN HOFLEVERANCIER', 'BAKKER HAAGSE HOPJES'] },
  almere: { name: 'Almere', real: 'Almere', gang: 'Blokaas', road: 'A6', polder: true, seed: 97, at: 6, colors: [0xe8d8a8, 0xd8c8a0, 0xc8b898, 0xe0d0b8, 0xb8a888, 0xd0c4b0], tree: 1, ground: 0x8aa860,
    shops: ['Blokaas Specijeren'],
    signs: ['KRINGLOOP DE ZUINIGE', 'WOONBOULEVARD XXL', 'GRATIS PARKEREN', 'PANNENKOEKENHUIS DE POLDER', 'BOUWMARKT', 'SNACKBAR FLEVO', 'TUINCENTRUM', 'ALLES VOOR 1 WILDER'],
    intro: 'Almere. A bedrijventerrein, two drive-throughs, the A6 humming behind it, and nothing else. Blokaas Specijeren is the blue hall down the road. The A6 oprit is at the east end.' }, // the airport off the A4: a forecourt, not a grid (buildAir)
};
// the plan of every district, in its own coordinates: three long streets (z 0, 46, 92) and five dwarsstraten (four on a phone),
// so twelve blocks; the one in the middle of the first strip is the plein. The afrit is at the west end of the first street,
// the oprit at its east end.
// (2026-12-25) The measurements of the streets are the town's own: gridOf() in js/stadsplan.js, which the map reads too.
// (2026-12-09, js/naad.js) where the stadsroute's gate meets the first street (XG, west of the first dwarsstraat) and the half width
// of that 2x2 road (NECK, js/ringweg.js KHW): the town and the snelweg network are stitched together there, without a loading card
export const XG = -40, NECK = 7.6;
import { HOF, buildHof } from './haags.js'; // (2026-12-31) Het Binnenhof as a place in Den Kaas
const SA = 0, PLEIN = [0, 1]; // the first street; strip, block

// deps: THREE, scene, player, state, house, spanWidths, solid, solids, fadeables, car, kit, lam, lamp, tree, bollard, ST, kerbMat, groundMat,
//       signTex, addInteract, toast, dialogue, choice, setBounds, snapCam, setArea, makeVan, fadeTo(fn, hold, card), route(x, z, label) / route(null),
//       joints(key) -> [{ name, id, open(), owned(), retaken() }], raid(id), raidBlock() -> why not today | null, clientLine(id), goHome(), dismount(), busy(), low,
//       adoptVan(van, solid) -> the ride system's vehicle, mount(v), riding() -> vehicle | null, isOpen(key), trip({ from, to, theme, jump, onDone }), snelreis(fromKey, dests, go(dest)) (the oprit's Snelreis option)
const RAIL = {}; // the steel of the tram rails
const RING_WIJK = { car: (DIMS.wijk.ra + DIMS.wijk.ro) / 2 + 0.2, walk: (DIMS.wijk.rf + DIMS.wijk.rw) / 2, L: 10, Lw: 13, D: DIMS.wijk }; // (D: the rotonde's own measures, for who gives way where: js/straatleven.js)
export function createWijk(deps) {
  const { THREE, scene, player } = deps;
  const towns = {};
  const XS = deps.low ? [0, 76, 152, 228] : [0, 76, 152, 228, 304], BLK = XS.slice(1).map((x, i) => [XS[i] + 6, x - 6]), XE = XS[XS.length - 1];
  let T = null, back = null, wasMission = false, van = null, vanSol = null, veh = null, target = null, atOprit = false;
  const origin = (W) => ({ x: 3000 + W.at * 700, z: -1500 });
  // ---- Schiptagat (Tristan 2026-11-26): off the A4 the afrit ends on the airport forecourt. One road runs past the terminal:
  // AANKOMST first (the pickup bay, where Pa waits with his suitcases), then VERTREK (the drop-off bay, for whoever has to
  // catch a plane later), taxis in between, the car park across the road, the tower and a plane behind the glass.
  const AIR = { rect: { x0: -5.6, x1: 215.6, z0: -9.1, z1: 6.1 }, van: { x: 2, z: 1.6 }, oprit: { x: 210, z: 1 }, pick: { x: 58, z: -5.2 }, drop: { x: 142, z: -5.2 }, lanes: [-1.6, 1.8], walks: [-8.2, 5.2] };
  function buildAir(t) {
    const O = t.O, ST = deps.ST, low = deps.low, g = new THREE.Group(), K = deps.kit(), WH = 0xf4f2ec, YEL = '#f2c31a', X0 = -6, X1 = 216;
    const flat = (x0, x1, z0, z1, m, y) => { const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = geo.attributes.uv, k = (x1 - x0) / 200; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * k);
      const p = new THREE.Mesh(geo, m); p.rotation.x = -Math.PI / 2; p.position.set(O.x + (x0 + x1) / 2, y, O.z + (z0 + z1) / 2); p.receiveShadow = true; g.add(p); return p; };
    const board = (lines, w, h, x, y, z, bg = YEL, fg = '#111111', ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), deps.lam({ map: deps.signTex(lines.map(([tx, size]) => ({ t: tx, size })), bg, fg, 512, Math.round(512 * h / w)) })); m.position.set(O.x + x, y, O.z + z); m.rotation.y = ry; g.add(m); return m; };
    flat(X0 - 80, X1 + 80, -110, 90, deps.lam({ color: 0x7a9a5a }), 0); // grass, as far as the polder goes
    flat(X0, X1, -4, 4, ST.road, 0.02); flat(14, 196, -6.6, -4, ST.bay, 0.022); flat(X0, X1, -9.6, -6.6, ST.paveN, 0.012); flat(X0, X1, 4, 6.6, ST.paveN, 0.012); flat(8, 204, 6.6, 26, ST.road, 0.018);
    flat(2, 210, -70, -24.5, deps.lam({ color: 0x8a8e92 }), 0.01); // the platform behind the terminal
    for (const z of [-6.7, 4.1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, 0.16, 0.18), deps.kerbMat); q.position.set(O.x + (X0 + X1) / 2, 0.08, O.z + z); g.add(q); }
    for (let x = X0 + 2; x < X1; x += 4) K.box(2, 0.01, 0.12, WH, O.x + x, 0.035, O.z);
    for (let x = 16; x < 196; x += 6) K.box(0.1, 0.01, 2.4, WH, O.x + x, 0.032, O.z - 5.3); // kiss & ride bays
    for (let x = 14; x < 200; x += 2.9) for (const z of [9.5, 20]) K.box(0.08, 0.01, 4.6, WH, O.x + x, 0.03, O.z + z); // the car park
    // the two bays that matter, painted on the tarmac
    for (const [p, col] of [[AIR.pick, 0xffd23a], [AIR.drop, 0x3aa0ff]]) { const ar = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.6), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.4, depthWrite: false })); ar.rotation.x = -Math.PI / 2; ar.position.set(O.x + p.x, 0.05, O.z + p.z); g.add(ar); }
    deps.halte().place(g, { x: O.x + AIR.oprit.x, z: O.z + AIR.oprit.z + 0.9, dir: 1, len: 10, kerb: 3.2 });
    // the terminal: a long glass hall under a white roof, yellow boards the Dutch way
    const glass = new THREE.MeshStandardMaterial({ color: 0x2a4a66, roughness: 0.12, metalness: 0.5, emissive: 0x1a3048, emissiveIntensity: 0.5 });
    { const hall = new THREE.Mesh(new THREE.BoxGeometry(188, 8.6, 14.6), glass); hall.position.set(O.x + 104, 4.3, O.z - 17); hall.castShadow = true; g.add(hall); }
    K.box(192, 0.7, 17.4, 0xf4f4f0, O.x + 104, 8.95, O.z - 16.2); K.box(192, 0.5, 0.5, 0xf4f4f0, O.x + 104, 4.4, O.z - 9.55); K.box(188, 0.9, 0.3, 0x3a3e44, O.x + 104, 0.45, O.z - 9.62);
    for (let x = 12; x <= 196; x += 4) K.box(0.16, 8.6, 0.22, 0xf4f4f0, O.x + x, 4.3, O.z - 9.62); // mullions
    for (const [x, nl, en] of [[AIR.pick.x, 'AANKOMST', 'Arrivals · ophalen'], [AIR.drop.x, 'VERTREK', 'Departures · afzetten']]) {
      K.box(11, 3.3, 0.5, 0x1a2a3a, O.x + x, 1.65, O.z - 9.5); for (const dx of [-2.6, 0, 2.6]) K.box(2.3, 2.8, 0.1, 0x6a94b4, O.x + x + dx, 1.5, O.z - 9.22); // the sliding doors
      K.box(12.5, 0.3, 3.2, 0xf4f4f0, O.x + x, 3.55, O.z - 8.1); for (const dx of [-6, 6]) K.cyl(0.11, 0.11, 3.5, 0xc8ccd2, O.x + x + dx, 1.75, O.z - 6.9, 8); // the awning
      board([[nl, 64], [en, 28]], 9.5, 2.3, x, 6.0, -9.36);
      board([[nl === 'AANKOMST' ? 'Kiss & Ride · ophalen' : 'Kiss & Ride · afzetten', 50]], 3.6, 0.8, x - 9, 2.6, -6.9); K.cyl(0.05, 0.05, 2.6, 0x8a8e94, O.x + x - 9, 1.3, O.z - 6.95, 6);
    }
    board([['SCHIPTAGAT', 60]], 30, 4.2, 100, 11.6, -9.4, '#f4f4f0', '#14499a'); K.box(30.6, 0.3, 0.3, 0x8a8e94, O.x + 100, 9.45, O.z - 9.5);
    const bord = (lines, x, z) => { board(lines, 2.8, 1.1, x, 2.8, z, '#14499a', '#ffffff', -Math.PI / 2 - 0.17); K.box(0.04, 1.1, 2.8, 0x8a8e94, O.x + x + 0.05, 2.8, O.z + z, -0.17); K.cyl(0.06, 0.06, 3.3, 0x8a8e94, O.x + x + 0.12, 1.65, O.z + z, 6); }; // at the kerb on the right, facing who drives up
    bord([['P  Parkeren →', 60], ['← Aankomst · Vertrek', 46]], 16, 5.9);
    bord([['A4  oprit ↑', 74], ['Kipkruidenkwartier', 42]], AIR.oprit.x - 12, 5.9);
    // the tower, and a Kaasland Air 737 nose-in behind the glass
    K.cyl(2.2, 3.0, 30, 0xe8e8e4, O.x + 176, 15, O.z - 34, 12); K.cyl(4.6, 3.4, 3.2, 0x2a4a66, O.x + 176, 31.6, O.z - 34, 12); K.cyl(5.0, 5.0, 0.5, 0xf4f4f0, O.x + 176, 33.4, O.z - 34, 12); K.cyl(0.06, 0.06, 4, 0xd8202a, O.x + 176, 35.6, O.z - 34, 5);
    for (const [px, livery] of [[70, 0x14499a], [128, 0xe8862c]]) { const pz = O.z - 44;
      K.cyl(2.0, 2.0, 34, 0xf4f4f0, O.x + px, 4.4, pz, 14, Math.PI / 2); K.cyl(0.3, 2.0, 4, 0xf4f4f0, O.x + px, 4.4, pz + 19, 14, Math.PI / 2); K.cyl(2.0, 0.7, 6, 0xf4f4f0, O.x + px, 4.9, pz - 20, 14, Math.PI / 2);
      K.box(32, 0.4, 5.5, 0xe4e6ea, O.x + px, 3.6, pz - 2); K.box(1.0, 6.4, 5.2, livery, O.x + px, 9.2, pz - 19.5); K.box(11, 0.3, 2.6, 0xe4e6ea, O.x + px, 6.2, pz - 20.5);
      for (const dx of [-7, 7]) K.cyl(1.0, 1.0, 3.6, 0x8a8e94, O.x + px + dx, 2.6, pz, 12, Math.PI / 2); K.box(0.5, 0.5, 30, livery, O.x + px, 5.2, pz - 1); }
    // forecourt furniture: lamps, bollards, luggage trolleys, flags, a bus shelter, the pay machine
    for (let x = 4; x < X1; x += 16) { deps.lamp(O.x + x, O.z - 6.9, K); }
    for (let x = 12; x < 200; x += 3.2) deps.bollard(O.x + x, O.z + 4.35, K);
    for (const [x, n] of [[44, 5], [70, 4], [128, 5], [154, 3]]) for (let i = 0; i < n; i++) { K.box(0.5, 0.06, 0.8, 0xc8ccd2, O.x + x + i * 0.3, 0.3, O.z - 8.6); K.box(0.5, 0.7, 0.04, 0xc8ccd2, O.x + x + i * 0.3, 0.65, O.z - 9.0); K.box(0.46, 0.05, 0.05, 0xf2c31a, O.x + x + i * 0.3, 1.0, O.z - 9.0); }
    for (let i = 0; i < 6; i++) { const fx = O.x + 92 + i * 3.2; K.cyl(0.05, 0.06, 7, 0xc8ccd2, fx, 3.5, O.z + 5.4, 6); K.box(1.5, 0.9, 0.03, [0xd8202a, 0xf4f4f0, 0x14499a, 0xe8862c, 0xf2c31a, 0x2f6a3a][i], fx + 0.8, 6.4, O.z + 5.4); }
    K.box(5, 0.12, 1.8, 0x3a3e44, O.x + 30, 2.5, O.z + 5.3); for (const dx of [-2.4, 2.4]) K.box(0.08, 2.5, 0.08, 0x3a3e44, O.x + 30 + dx, 1.25, O.z + 5.9); K.box(4.8, 2.0, 0.06, 0x6a94b4, O.x + 30, 1.3, O.z + 6.1); K.box(3.4, 0.08, 0.4, 0x7a5a3a, O.x + 30, 0.5, O.z + 5.7);
    K.box(0.6, 1.5, 0.45, 0xf2c31a, O.x + 12, 0.75, O.z + 5.3); K.box(0.4, 0.3, 0.04, 0x1a1a1a, O.x + 12, 1.15, O.z + 5.06);
    { const x1 = letters(K, O.x + 36, O.z + 6.2, 0.26, 0.6); deps.solid(O.x + 36, x1, O.z + 5.9, O.z + 6.5); const L = LANDMARKS.letters; // the letters, for the photo
      deps.addInteract({ pos: () => new THREE.Vector3((O.x + 36 + x1) / 2, 0, O.z + 5.3), r: 2.2, enabled: () => T === t && !deps.busy() && !deps.riding(), label: () => `${L.name} · read the plaque`, act: () => deps.toast(L.name, `${L.blurb} <small>Kaasland's version of ${L.real}.</small>`, 6) }); }
    { const km = K.build(); if (km) { km.castShadow = !low; g.add(km); tileMesh(THREE, km, 32); } } // in tiles, as Almere's (the terminal kit cast 25.7k, gameplay audit F3)
    { const pts = []; for (let x = 4; x < X1; x += 16) pts.push([O.x + x, O.z - 5.4]); deps.lampPool(pts, g); }
    scene.add(g);
    // Pa's luggage on the pavement at Aankomst (there while somebody waits to be fetched)
    { const P = deps.kit(), px = O.x + AIR.pick.x, pz = O.z - 7.6; P.box(0.5, 0.75, 0.3, 0x8a4a2a, px + 0.8, 0.38, pz); P.box(0.06, 0.2, 0.2, 0x3a2a1a, px + 0.8, 0.85, pz); P.box(0.62, 0.9, 0.34, 0x2a5a8a, px + 1.5, 0.45, pz + 0.1); P.box(0.4, 0.3, 0.5, 0xd8202a, px + 1.15, 0.15, pz + 0.55); P.cyl(0.42, 0.5, 0.05, 0xd8b040, px + 1.5, 0.93, pz + 0.1, 14); P.cyl(0.16, 0.2, 0.2, 0xd8b040, px + 1.5, 1.05, pz + 0.1, 12);
      t.luggage = P.build(); if (t.luggage) { t.luggage.visible = false; scene.add(t.luggage); } }
    // taxis on the rank between the halls, cars in the car park (the taxis can be borrowed, the car park is behind the kerb)
    for (let i = 0; i < 3; i++) deps.car(O.x + 88 + i * 6, O.z - 5.3, 0xe8b020, 0, true, 0);
    { let k = 3; for (let x = 16; x < 198; x += 2.9) for (const z of [9.5, 20]) { k++; if ((k * 7) % (low ? 9 : 4) !== 0) continue; deps.car(O.x + x, O.z + z, null, k % 2 ? Math.PI / 2 : -Math.PI / 2, false); } }
    t.rect = AIR.rect; t.vanAt = AIR.van; t.oprit = AIR.oprit; t.lines = [{ x0: -4, x1: 214, lanes: AIR.lanes, walks: AIR.walks }];
  }
  // ---- Almere (Tristan 2026-11-28): "Blokaas's warehouse is in an industrial area with no houses around. Almere is famous for
  // having nothing around, only the fastfood restaurants and highways". So no canal houses: one wide road through a bedrijventerrein,
  // red fietspaden, grass lots with KAVEL TE KOOP boards, flat XXL halls, drive-throughs on tall poles, a sloot, the A6 on a viaduct
  // behind it all. The Blokaas hall stands on its own paved lot (js/blokaas.js draws it through deps.shopBuild).
  const POL = { rect: { x0: -5.6, x1: 215.6, z0: -44, z1: 24 }, van: { x: 2, z: 1.6 }, oprit: { x: 210, z: 1 }, lanes: [-1.6, 1.8], walks: [-6.4, 6.4], hal: { x: 133, w: 26, zf: -13, zb: -31 } };
  function buildPolder(t) {
    const O = t.O, ST = deps.ST, low = deps.low, g = new THREE.Group(), K = deps.kit(), WH = 0xf4f2ec, X0 = -6, X1 = 216, RX = 292;
    const flat = (x0, x1, z0, z1, m, y) => { const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = geo.attributes.uv, k = (x1 - x0) / 200; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * k);
      const pl = new THREE.Mesh(geo, m); pl.rotation.x = -Math.PI / 2; pl.position.set(O.x + (x0 + x1) / 2, y, O.z + (z0 + z1) / 2); pl.receiveShadow = true; g.add(pl); return pl; };
    const board = (lines, w, h, x, y, z, bg, fg, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), deps.lam({ map: deps.signTex(lines.map(([tx, size]) => ({ t: tx, size })), bg, fg, 512, Math.round(512 * h / w)) })); m.position.set(O.x + x, y, O.z + z); m.rotation.y = ry; g.add(m); return m; };
    const solid = (x0, x1, z0, z1) => deps.solid(O.x + x0, O.x + x1, O.z + z0, O.z + z1);
    flat(X0 - 120, X1 + 120, -160, 120, deps.lam({ color: 0x86a25a }), 0); // grass, as far as you can see
    flat(X0, X1, -4, 4, ST.road, 0.02); flat(X0, X1, -6.2, -4.4, deps.lam({ color: 0xb04a3a }), 0.014); // red fietspaden both sides (the south one: below, it runs on)
    for (const z of [-4.2, 4.2]) { const q = new THREE.Mesh(new THREE.BoxGeometry(X1 - X0, 0.16, 0.18), deps.kerbMat); q.position.set(O.x + (X0 + X1) / 2, 0.08, O.z + z); g.add(q); }
    for (let x = X0 + 2; x < X1; x += 4) K.box(2, 0.01, 0.12, WH, O.x + x, 0.035, O.z);
    flat(X0 - 120, X1 + 120, 10, 12.5, deps.lam({ color: 0x3a6a7a }), 0.012); // the sloot along the south side
    // the road goes on where Eddy turns back: west the way he came, east as the oprit that bends north and climbs to the A6 (playtest 2027-01-01: it stopped in the grass)
    flat(X0 - 120, X0, -4, 4, ST.road, 0.02); flat(X0 - 120, X0, -6.2, -4.4, deps.lam({ color: 0xb04a3a }), 0.014); flat(X0 - 120, X1 + 120, 4.4, 6.2, deps.lam({ color: 0xb04a3a }), 0.014);
    for (let x = X0 - 118; x < X0; x += 4) K.box(2, 0.01, 0.12, WH, O.x + x, 0.035, O.z);
    { const P = [[X1, 0]]; for (let x = X1 + 8; x < RX - 36; x += 8) P.push([x, 0]); for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI / 2; P.push([RX - 36 + Math.sin(a) * 36, -36 + Math.cos(a) * 36]); } for (let z = -42; z > -67; z -= 6) P.push([RX, z]); P.push([RX, -67]);
      const C = [0]; for (let i = 1; i < P.length; i++) C.push(C[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const L = C[C.length - 1], up = (s) => { const t = Math.max(0, (s - 40) / (L - 40)); return 9.7 * t * t * (3 - 2 * t); };
      // a strip along it between two edges, each [metres to the right, height above the road; 'g': down at the grass]
      const strip = (e0, e1, mat, uvL) => { const v = [], uv = [], ix = []; P.forEach((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, y = up(C[i]); [e0, e1].forEach(([o, h], k) => { const off = h === 'g' ? o + Math.sign(o) * y * 1.5 : o; v.push(p[0] + nx * off, h === 'g' ? 0.005 : y + h, p[1] + nz * off); uv.push(C[i] / (uvL || 200), k); }); if (i) { const q = i * 2; ix.push(q - 2, q - 1, q, q, q - 1, q + 1); } });
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(ix); geo.computeVertexNormals(); mat.side = THREE.DoubleSide; const m = new THREE.Mesh(geo, mat); m.position.set(O.x, 0, O.z); m.receiveShadow = true; g.add(m); };
      const grass = deps.lam({ color: 0x7a9852 }), line = deps.lam({ color: WH }), steel = deps.lam({ color: 0xb4b8bc });
      strip([-4, 0.02], [4, 0.02], ST.road.clone()); for (const d of [-1, 1]) { strip([d * 3.55, 0.035], [d * 3.7, 0.035], line); strip([d * 4, 0.02], [d * 4.35, 0.01], grass); strip([d * 4.35, 0.01], [d * 4.35, 'g'], grass); strip([d * 4.2, 0.5], [d * 4.2, 0.8], steel); } }
    // the Blokaas lot: klinkers from the road to the hall, a fence round the back
    flat(POL.hal.x - POL.hal.w / 2 - 4, POL.hal.x + POL.hal.w / 2 + 4, POL.hal.zf, -6.2, ST.paveN, 0.013);
    for (let x = POL.hal.x - POL.hal.w / 2 - 4; x <= POL.hal.x + POL.hal.w / 2 + 4; x += 2.5) K.box(0.06, 1.8, 0.06, 0x5a6a5a, O.x + x, 0.9, O.z + POL.hal.zb - 2);
    K.box(POL.hal.w + 8, 1.6, 0.03, 0x6a7a6a, O.x + POL.hal.x, 1.0, O.z + POL.hal.zb - 2);
    for (let x = POL.hal.x - 8; x < POL.hal.x + 4; x += 2.6) K.box(0.08, 0.01, 4.4, WH, O.x + x, 0.03, O.z - 9); // three parking bays, all empty: they come by bike
    deps.shopBuild && deps.shopBuild(t.key, 'Blokaas Specijeren', { x: O.x + POL.hal.x, w: POL.hal.w, zf: O.z + POL.hal.zf, zb: O.z + POL.hal.zb });
    if (deps.venue) deps.venue(t, 'FRITUUR DE A6', { x: O.x + 80, z: O.z + 6.3 }); // the one snackbar on the bedrijventerrein
    if (deps.locals) deps.locals(t, [{ x: O.x + 40, z: O.z + 5.6, face: Math.PI }, { x: O.x + 112, z: O.z - 5.6, face: 0 }, { x: O.x + 92, z: O.z + 5.8, face: Math.PI }]);
    t.shops = { 'Blokaas Specijeren': { door: { x: O.x + POL.hal.x + (POL.hal.w * 0.9 / 2 - 0.72), z: O.z + POL.hal.zf + 0.6 }, kerb: { x: O.x + POL.hal.x, z: O.z - 5 }, w: POL.hal.w } };
    // a flat XXL hall with loading docks
    const hall = (x, w, d, h, col, name, bg, fg) => { K.box(w, h, d, col, O.x + x, h / 2, O.z - 14 - d / 2); K.box(w + 0.4, 0.4, d + 0.4, 0x6a6e74, O.x + x, h + 0.2, O.z - 14 - d / 2);
      for (let dx = -w / 2 + 3; dx < w / 2 - 2; dx += 4.5) { K.box(3, 3.4, 0.1, 0xb8bcc0, O.x + x + dx, 1.7, O.z - 13.95); K.box(3.4, 1.2, 1.8, 0x3a3c40, O.x + x + dx, 0.6, O.z - 13.1); }
      board([[name, 60]], Math.min(14, w * 0.6), 1.8, x, h - 1.4, -13.9, bg, fg); solid(x - w / 2, x + w / 2, -14 - d, -13.2); flat(x - w / 2, x + w / 2, -13.2, -6.2, ST.road, 0.015); };
    hall(66, 34, 24, 9, 0xd8d8d0, 'XXL DISTRIBUTIE', '#ffffff', '#c8102e');
    hall(194, 28, 22, 8, 0xc8c0b0, 'WOONBOULEVARD', '#2a4a8a', '#ffffff');
    // the drive-throughs: a low box, a red roof, the lane round it, and a sign on a pole you can see from the A6
    const drive = (x, name, col, sub) => { K.box(10, 3.4, 8, 0xf2ece0, O.x + x, 1.7, O.z - 18); K.box(10.6, 0.8, 8.6, col, O.x + x, 3.8, O.z - 18); K.box(6, 1.6, 0.08, 0x4a6a8a, O.x + x - 1, 1.6, O.z - 13.95);
      flat(x - 9, x + 9, -26, -6.2, ST.road, 0.015); solid(x - 5, x + 5, -22, -14);
      K.cyl(0.3, 0.3, 14, 0x9a9ea2, O.x + x + 7, 7, O.z - 11, 8); board([[name, 70], [sub, 30]], 5, 3, x + 7, 14.5, -10.85, col === 0xd8202a ? '#d8202a' : '#f2c31a', col === 0xd8202a ? '#ffffff' : '#1a1a1a');
      board([['DRIVE', 40]], 2.2, 0.8, x - 6, 1.5, -6.6, '#ffffff', '#1a1a1a'); };
    drive(26, 'POLDERBURGER', 0xd8202a, '24 uur · drive-in');
    drive(166, 'KIP & GO', 0xf2c31a, 'emmer kip W 9,99');
    // empty lots: the most Almere thing of all
    for (const [x, z] of [[100, -16], [40, 18], [118, 18], [178, 18]]) { K.box(0.12, 2.4, 0.12, 0x8a8e94, O.x + x - 1.6, 1.2, O.z + z); K.box(0.12, 2.4, 0.12, 0x8a8e94, O.x + x + 1.6, 1.2, O.z + z);
      board([['KAVEL TE KOOP', 54], ['bedrijventerrein De Zuinige Vaart · 2.400 m²', 22]], 3.8, 1.6, x, 2.3, z + (z > 0 ? -0.08 : 0.08), '#ffffff', '#1a4a2a', z > 0 ? Math.PI : 0); }
    // a frituur kiosk and a big billboard on the south side, backs to the sloot
    K.box(5, 3, 4, 0xf4e8c8, O.x + 80, 1.5, O.z + 9); K.box(5.6, 0.5, 4.6, 0xe8862c, O.x + 80, 3.25, O.z + 9); board([['FRITUUR DE A6', 40]], 4, 0.9, 80, 2.4, 6.92, '#e8862c', '#ffffff', Math.PI); solid(77.5, 82.5, 7, 11);
    K.box(0.4, 7, 0.4, 0x8a8e94, O.x + 146, 3.5, O.z + 16); board([['ALMERE', 60], ['hier is ruimte', 34]], 9, 3.6, 146, 8, 15.8, '#2a8ac8', '#ffffff', Math.PI);
    // the A6 on a viaduct behind the estate, and wind turbines on the horizon
    { const vz = -78; K.box(X1 - X0 + 240, 1.4, 22, 0xb8b4aa, O.x + (X0 + X1) / 2, 9, O.z + vz); for (const [a, b] of [[X0 - 120, RX - 4.6], [RX + 4.6, X1 + 120]]) K.box(b - a, 1.0, 0.4, 0x9a968e, O.x + (a + b) / 2, 10.2, O.z + vz + 11); /* (open where the oprit comes up) */ K.box(X1 - X0 + 240, 1.0, 0.4, 0x9a968e, O.x + (X0 + X1) / 2, 10.2, O.z + vz - 11);
      for (let x = X0 - 100; x < X1 + 120; x += 24) K.cyl(0.9, 0.9, 8.4, 0xaaa69c, O.x + x, 4.2, O.z + vz, 10);
      for (let x = X0 - 90, i = 0; x < X1 + 110; x += 13 + (i * 7) % 11, i++) K.box(4.2, 1.5, 1.8, [0xc8102e, 0xf4f2ec, 0x2a5a9a, 0x3a3c40, 0xd8b020][i % 5], O.x + x, 10.5, O.z + vz + (i % 2 ? 4 : -4)); // traffic, stuck as always
      board([['A6', 60], ['Lelystad · Kaasterdam', 30]], 6, 2.2, 60, 14, vz + 11.3, '#14499a', '#ffffff'); }
    for (const tx of [-60, 40, 150, 260]) { K.cyl(0.6, 1.0, 34, 0xf4f4f0, O.x + tx, 17, O.z - 130, 10); K.box(1.2, 1.2, 2.6, 0xf4f4f0, O.x + tx, 34, O.z - 130); for (let a = 0; a < 3; a++) K.box(0.6, 15, 0.2, 0xf4f4f0, O.x + tx + Math.sin(a * 2.09) * 7.5, 34 + Math.cos(a * 2.09) * 7.5, O.z - 128.6, 0, 0, -a * 2.09); }
    // lamps, a row of young trees that never grew, the oprit
    for (let x = 4; x < X1; x += 22) deps.lamp(O.x + x, O.z - 6.8, K);
    for (let x = 8; x < X1; x += 9) if (Math.abs(x - POL.hal.x) > POL.hal.w / 2 + 4 && Math.abs(x - 26) > 10 && Math.abs(x - 166) > 10) deps.tree(O.x + x, O.z + 7.4, 0.55, K);
    { const x = POL.oprit.x - 12, z = 6.6; board([['A6  oprit ↑', 74], ['Kaasterdam · Kipkruidenkwartier', 30]], 2.8, 1.1, x, 2.8, z, '#14499a', '#ffffff', -Math.PI / 2 - 0.17); K.box(0.04, 1.1, 2.8, 0x8a8e94, O.x + x + 0.05, 2.8, O.z + z, -0.17); K.cyl(0.06, 0.06, 3.3, 0x8a8e94, O.x + x + 0.12, 1.65, O.z + z, 6); } // (at the kerb, facing who drives up)
    deps.halte().place(g, { x: O.x + POL.oprit.x, z: O.z + POL.oprit.z + 0.9, dir: 1, len: 10, kerb: 4.4 });
    for (const [x, z, r] of [[60, -9, 0], [70, -9, 0], [194, -9, Math.PI], [30, -22, 0.4]]) deps.car(O.x + x, O.z + z, null, r, true);
    { const km = K.build(); if (km) { km.castShadow = !low; g.add(km); tileMesh(THREE, km, 32); } } // in 32 m tiles, as the towns: one 470 m kit was drawn whole into every shadow redraw (35k triangles, gameplay audit F2)
    scene.add(g);
    t.rect = POL.rect; t.vanAt = POL.van; t.oprit = POL.oprit; t.lines = [{ x0: -4, x1: 214, lanes: POL.lanes, walks: POL.walks }]; t.spins = [];
  }
  // somebody to fetch or to see off. job: { kind: 'pickup' | 'drop', who, lines: [[speaker, text]...], onAboard(), onHome(res), onDone() }
  function airJob(dt) {
    const J = T.job; if (!J || J.done || deps.busy()) return;
    const P = J.kind === 'pickup' ? AIR.pick : AIR.drop, riding = deps.riding() === veh;
    if (J.kind === 'pickup' && !J.aboard && T.fig) deps.animate(T.fig, 0, dt);
    if (!riding || (J.kind === 'pickup' && J.aboard)) return;
    if (Math.abs(veh.B.x - (T.O.x + P.x)) < 4.2 && Math.abs(veh.B.z - (T.O.z + P.z)) < 2.2 && Math.abs(veh.B.v) < 1.6) {
      veh.B.v = 0;
      if (J.kind === 'pickup') { J.aboard = true; if (T.fig) T.fig.visible = false; if (T.luggage) T.luggage.visible = false; deps.beep(660, 0.1, 'triangle', 0.05); if (J.onAboard) J.onAboard();
        deps.dialogue(J.lines || [[J.who, 'There you are.']], () => { deps.route(T.O.x + AIR.oprit.x, T.O.z + AIR.oprit.z, 'A4 oprit'); deps.toast(`${J.who.toUpperCase()} IS IN`, 'Suitcases in the back. The A4 oprit is at the end of the forecourt: drive on to Mo\'s halte, the blue sign.', 5); }); }
      else { J.done = true; deps.beep(523, 0.12, 'triangle', 0.05); deps.dialogue(J.lines || [[J.who, 'This is me. Vertrek. Do not wait, I hate goodbyes.']], () => { deps.route(null); deps.toast(`${J.who.toUpperCase()} IS OFF`, 'Through the sliding doors and gone. The A4 oprit is at the end of the forecourt.', 4.5); if (J.onDone) J.onDone(); }); }
    }
  }

  // a one-off building on the plein (a landmark, De Kaaskorf) fades like a house: the low chase cam backed under their roofs on the first street (playtest 2026-12-14 C1).
  // Their parts are built in world coordinates on a group at the origin: the group moves to the building, so the cutaway finds it near Eddy; glass keeps its own opacity as baseOp
  function fadeLike(g, x, z) { for (const c of g.children) { c.position.x -= x; c.position.z -= z; } g.position.x += x; g.position.z += z;
    g.traverse((c) => { if (c.isMesh) { const m = c.material = c.material.clone(); if (m.transparent && m.opacity < 1 && m.userData.baseOp === undefined) m.userData.baseOp = m.opacity; m.transparent = true; } }); g.userData.fade = 1; deps.fadeables.push(g); }
  function build(key) {
    const W = WIJKEN[key], O = origin(W), low = deps.low, ST = deps.ST, t = { key, W, O, objs: [], sols: [], houses: [], doors: [], fronts: [], vis: true };
    const n0 = scene.children.length, s0 = deps.solids.length, f0 = deps.fadeables.length, reg = deps.track ? deps.track() : null; // reg: what the town signs up for elsewhere (interacts, rides, lamp pools), undone by drop
    const track = () => { if (reg) t.undo = reg(); if (!W.custom && !W.polder) for (const o of scene.children.slice(n0)) for (const m of o.isMesh ? [o] : o.isGroup ? o.children.slice() : []) if (m.isMesh) tileMesh(THREE, m, 32); // the town's street-long kits in 32 m tiles: only what is in view draws (playtest F1)
      for (let i = n0; i < scene.children.length; i++) t.objs.push(scene.children[i]); for (let i = s0; i < deps.solids.length; i++) t.sols.push(deps.solids[i]); for (let i = f0; i < deps.fadeables.length; i++) t.houses.push(deps.fadeables[i]); return (towns[key] = t); };
    if (W.polder) { buildPolder(t); return track(); }
    if (W.bazaar) { deps.bazaar().build(t, { ...deps, hereTown: () => T }, { XG, NECK }); return track(); }
    if (W.custom) { buildAir(t); return track(); }
    // a district is as long as its joints need: every joint gets a row of shops to itself (three rows a block, less the plein)
    const nB = Math.max(deps.low ? 3 : 4, Math.ceil((deps.joints(key).length + 1) / 3)), XS = Array.from({ length: nB + 1 }, (q, i) => i * 76), BLK = XS.slice(1).map((x, i) => [XS[i] + 6, x - 6]), XE = XS[XS.length - 1];
    const M = gridOf(key), { SZ, RW, PV, HZ, DW, tram: TR } = M, eN = (zs) => zs + M.bay; t.M = M; // eN: the north edge of the lanes, where the parking bays end
    const HF = key === 'haag' ? HOF : null, taller = W.old === 'haags' ? 1.4 : 0; /* the parliament stands on the north side of the first street; Den Haag builds a storey higher */
    const RECT = { x0: -5.6, x1: XE + 5.6, z0: SZ[0] - RW - PV + 0.4, z1: SZ[SZ.length - 1] + RW + PV - 0.4 }; t.XS = XS; const COAST = KUST[key] || null; if (COAST) RECT.z1 = COAST.end; // (the seaside of Den Kaas: js/kaasveningen.js)
    t.rect = { ...RECT, x0: XG - 8, ...(XS.length > 2 ? { z0: HF ? HF.court[2] : SA - RW - PV - 9.3 } : {}) }; t.vanAt = { x: XS[0] + KR.be + KR.bay / 2, z: SA + (M.bay - RW) / 2, w: true }; t.driveAt = { x: XS[0] - 9, z: SA + M.lanes[1] }; t.oprit = { x: XG + 18, z: SA - 3.5 }; t.seam = { x: O.x + XG, z: O.z + SA, h: Math.PI / 2 }; /* (2026-12-09) the halte (js/halte.js) is in the neck: stop at it to pick where to go, or just drive on out */ /* (2026-12-07) the way out is the way in: the stadsroute to the A10 leaves from the west end (js/stadsplan.js, js/ringweg.js) */ t.lines = SZ.map((zs, i) => ({ x0: -4, x1: XE + 4, cx0: i ? 0 : -4, cx1: XE, lanes: M.lanes.map((q) => zs + q), walks: [zs - RW - 1.3, zs + RW + 1.5] }));
    const g = new THREE.Group(), K = deps.kit(), WH = 0xf4f2ec, X0 = XS[0] - 6, X1 = XE + 6, L = X1 - X0, ZN = SZ[SZ.length - 1];
    const cdeps = { THREE, scene, kit: deps.kit, low, solid: deps.solid, lam: deps.lam, signTex: deps.signTex }; // (js/cultuur.js)
    // the dwarsstraten that run north into the first street end at a rotonde, with a plein and a landmark behind it
    // (2026-12-06 tidy: a rotonde at every other one only, 152 m apart; the ones between are plain T-junctions with haaientanden)
    const RD = DIMS.wijk, ROT = XS.slice(1, -1), RING = TR ? [] : ROT.filter((X, i) => i % 2 === 0) /* (no rotondes in a tram street: verkeerslichten) */, GAP = 13, nearRot = (x, m) => ROT.some((X) => Math.abs(x - X) < m), nearRing = (x, m) => RING.some((X) => Math.abs(x - X) < m);
    const segs = (a, b, half, at = ROT) => { let out = [[a, b]]; for (const X of at) out = out.flatMap(([p, q]) => (X + half <= p || X - half >= q ? [[p, q]] : [[p, X - half], [X + half, q]])); return out.filter(([p, q]) => q - p > 2); };
    t.lines[0].rings = RING.map((X) => ({ x: X, z: SA })); t.spins = [];
    // (2026-12-07) verkeerslichten where a dwarsstraat crosses the middle street (js/stoplicht.js); the street traffic stops on red
    // (2026-12-25) and at every inner junction of a street with trams
    const LZ = TR ? SZ : SZ.slice(1, -1), LX = XS.slice(1, -1), LIGHTS = LZ.flatMap((zs) => LX.map((X) => ({ x: X, z: zs, n: zs !== SZ[0], s: zs !== SZ[SZ.length - 1] }))), STOP_M = KR.stopM;
    LZ.forEach((zs) => { t.lines[SZ.indexOf(zs)].lights = { list: LX.map((X) => ({ x: X, z: zs })), stop: STOP_M, phase: () => lightPhase('main') }; });
    const flat = (x0, x1, z0, z1, m, y, alongZ) => { const len = alongZ ? z1 - z0 : x1 - x0, wid = alongZ ? x1 - x0 : z1 - z0, geo = new THREE.PlaneGeometry(len, wid), uv = geo.attributes.uv, k = len / 200;
      for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * k);
      const p = new THREE.Mesh(geo, m); p.rotation.x = -Math.PI / 2; if (alongZ) p.rotation.z = Math.PI / 2; p.position.set(O.x + (x0 + x1) / 2, y, O.z + (z0 + z1) / 2); p.receiveShadow = true; g.add(p); return p; };
    const ground = W.ground ? deps.lam({ color: W.ground }) : deps.groundMat;
    g.userData.ground = true; flat(XG, X1 + 60, HF ? HF.back - 12 : SA - 42, COAST ? COAST.sea : ZN + 40, ground, 0); // (2026-12-09) not past the gate: west of it the snelweg network's own land lies (js/naad.js)
    // (2026-12-09, js/naad.js) de hals: the stadsroute's 2x2 road narrows into the first street over the 34 m from its gate (XG), with
    // pavements, kerbs and its double line; the snelweg network is laid down so its gate meets this end. Two walls keep the van on it.
    { const quad = (x0, a0, b0, x1, a1, b1, y, m) => { const geo = new THREE.BufferGeometry(), P = [x0, y, a0, x0, y, b0, x1, y, b1, x1, y, a1].map((v, i) => v + (i % 3 === 0 ? O.x : i % 3 === 2 ? O.z + SA : 0));
        geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, (x1 - x0) / 200, 1, (x1 - x0) / 200, 0], 2)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
        const q = new THREE.Mesh(geo, m); q.receiveShadow = true; g.add(q); return q; };
      quad(XG, -NECK, NECK, X0, -RW, RW, 0.02, ST.road);
      for (const s of [-1, 1]) { const a = s * NECK, b = s * (NECK + 4.6), c = s * RW, d = s * (RW + PV); quad(XG, Math.min(a, b), Math.max(a, b), X0, Math.min(c, d), Math.max(c, d), 0.012, ST.paveN); // the pavement
        const len = Math.hypot(X0 - XG, NECK - RW), q = new THREE.Mesh(new THREE.BoxGeometry(len, 0.16, 0.18), deps.kerbMat); q.position.set(O.x + (XG + X0) / 2, 0.08, O.z + SA + s * (NECK + RW) / 2 + s * 0.1); q.rotation.y = s * Math.atan2(NECK - RW, X0 - XG); q.receiveShadow = true; g.add(q); }
      const XL = X0 - 3; // the lines stop at the zebra
      if (TR) { const xs = XG + 12, L = XL - xs, at = (x, s) => s * 0.22 + (TR.bed[s < 0 ? 0 : 1] - s * 0.22) * (x - xs) / L; // (2026-12-25) the double line opens up to the tram bed, hatched in between
        for (const s of [-1, 1]) { K.box(xs - XG, 0.01, 0.12, WH, O.x + (XG + xs) / 2, 0.032, O.z + SA + s * 0.22); const dz = at(XL, s) - s * 0.22; K.box(Math.hypot(L, dz), 0.01, 0.12, WH, O.x + (xs + XL) / 2, 0.032, O.z + SA + (at(XL, s) + s * 0.22) / 2, -Math.atan2(dz, L)); }
        for (let x = xs + 5; x < XL - 1.2; x += 2.2) { const a = at(x, -1) + 0.2, b = at(x, 1) - 0.2, w = b - a; K.box(Math.hypot(w, w * 0.35), 0.01, 0.3, WH, O.x + x + 0.4, 0.032, O.z + SA + (a + b) / 2, Math.atan2(w, w * 0.35)); } }
      else for (const s of [-1, 1]) K.box(XL - XG, 0.01, 0.12, WH, O.x + (XG + XL) / 2, 0.032, O.z + SA + s * 0.22); // the double line down the middle
      for (const s of [-1, 1]) deps.solid(O.x + XG - 3, O.x + X0 - 4, O.z + SA + s * (NECK + 0.9), O.z + SA + s * 15); }
    // the long streets: tarmac with parking along the north kerb, klinker pavements. (2026-12-25, js/kruising.js) laid out round the
    // junctions: the bays stop short of them, the pavement comes forward to the lanes, the kerbs bend into the dwarsstraten. A street
    // without a way out at its end closes with pavement along the last dwarsstraat
    const F = createSurface(THREE, O, low), Ye = 0.02, last = SZ.length - 1, { r: CR, be: BE, bay: BAY } = KR, BR = RD.rf + 6.6; t.bays = [];
    SZ.forEach((zs, i) => {
      const kN = zs - RW, kS = zs + RW, e = eN(zs), west = i ? XS[0] - DW : X0, east = XE + DW, ringAt = (X) => i === 0 && RING.includes(X);
      if (TR) { F.rect('road', west, east, e, zs + TR.bed[0], Ye, { v0: 0.5 }); F.rect('road', west, east, zs + TR.bed[1], kS, Ye, { v1: 0.5 }); } else F.rect('road', west, east, e, kS, Ye);
      const u = 0.09; /* (the pavement ends under the middle of the kerbstone) */ F.rect('pave', X0, X1, kN - PV, kN - u, 0.012); F.rect('pave', X0, X1, kS + u, kS + PV, 0.012); F.rect('pave', east + u, X1, kN - u, kS + u, 0.012); if (i) F.rect('pave', X0, west - u, kN - u, kS + u, 0.012);
      const bays = [];
      XS.forEach((X, j) => {
        const N = i > 0, S = i < last, w = i === 0 || j > 0, o = j < XS.length - 1, ring = ringAt(X); // which arms this junction has: north, south, west, east
        if (ring) { F.rect('road', X - BR, X + BR, kN, e, Ye, { v0: 0.42, v1: 0.58 }); }
        else { // the bulb of pavement on the north side, open where a dwarsstraat comes in
          const x0 = !w ? X - DW : i === 0 && j === 0 ? X + 5 : X - BE, x1 = o ? X + BE : X + DW, sw = w && x0 > west + 0.1, se = o;
          if (x0 > X) F.rect('road', X0, x0, kN, e, Ye, { v0: 0.42, v1: 0.58 }); // (the first junction lies in the mouth of the neck)
          const xa = sw ? x0 + u : x0, xb = se ? x1 - u : x1; if (N) { F.rect('pave', xa, X - DW - u, kN - u, e - u, 0.021); F.rect('pave', X + DW + u, xb, kN - u, e - u, 0.021); } else F.rect('pave', xa, xb, kN - u, e - u, 0.021);
          const q = 0.8, L = sw ? F.bend(x0 > X ? 'road' : 'bay', x0, e, 1, -1, 0.024, q).reverse() : [], R = se ? F.bend('bay', x1, e, -1, -1, 0.024, q) : []; // where it steps out of the parking strip
          const wl = sw ? [[x0 + 0.09, kN - 0.09], ...L] : [], wr = se ? [...R, [x1 - 0.09, kN - 0.09]] : [];
          if (N) { if (w) F.kerb([...wl, ...F.bend('road', X - DW, e, -1, -1, 0.027)]); if (o) F.kerb([...F.bend('road', X + DW, e, 1, -1, 0.027).reverse(), ...wr]); }
          else F.kerb([...(wl.length ? wl : [[x0, e - 0.09]]), ...(wr.length ? wr : [[x1, e - 0.09]])]);
        }
        if (S && !ring) { if (w) F.fillet('road', X - DW, kS, -1, 1, 0.027); if (o) F.fillet('road', X + DW, kS, 1, 1, 0.027); }
        if (!w) F.kerb([[X - DW - 0.09, N ? kN : e], [X - DW - 0.09, kS + (S ? 0 : 0.18)]]); // the closed ends: the kerb of the dwarsstraat runs on
        if (!o) F.kerb([[X + DW + 0.09, N ? kN : e - 0.18], [X + DW + 0.09, kS + (S ? 0 : 0.18)]]);
        if (o) { const a = X + (ring ? BE + BAY : BE), b = XS[j + 1] - (ringAt(XS[j + 1]) ? BE + BAY : BE); bays.push([a, b]); // the bays of this block, a whole number of them
          F.rect('bay', ring ? X + BR : a, ringAt(XS[j + 1]) ? XS[j + 1] - BR : b, kN, e, Ye); F.kerb([[ring ? X + RD.rf : a - 0.18, kN - 0.09], [ringAt(XS[j + 1]) ? XS[j + 1] - RD.rf : b + 0.18, kN - 0.09]]);
          K.box(b - a, 0.01, 0.1, WH, O.x + (a + b) / 2, 0.032, O.z + e); for (let x = a; x < b + 0.1; x += BAY) K.box(0.1, 0.01, e - kN - 0.1, WH, O.x + x, 0.032, O.z + (kN + e) / 2);
          // the south kerb of this block, round the corners into the dwarsstraten
          const L = S && !ring ? F.corner(X + DW, kS, 1, 1).reverse() : [[ring ? X + RD.rf : X + DW, kS + 0.09]], X2 = XS[j + 1], R = S && !ringAt(X2) ? F.corner(X2 - DW, kS, -1, 1) : [[ringAt(X2) ? X2 - RD.rf : S ? X2 - DW : X2 + DW, kS + 0.09]];
          if (S) F.kerb([...L, ...R]);
          if (!TR) for (let x = X + BE + 2; x < X2 - BE; x += 4) if (!(ring && x < X + BR) && !(ringAt(X2) && x > X2 - BR)) K.box(2, 0.01, 0.12, WH, O.x + x, 0.035, O.z + zs + M.mid); }
      });
      if (i === 0) { const c = F.corner(XS[0] - DW, kS, -1, 1); F.kerb([[X0, kS + 0.09], ...c]); F.kerb([[X0, kN - 0.09], [XS[0] + 5.18, kN - 0.09]]); }
      if (i === last) F.kerb([[west - 0.18, kS + 0.09], [east + 0.18, kS + 0.09]]);
      t.bays.push({ zs, z0: kN, z1: e, segs: bays });
    });
    // the dwarsstraten from the Lange straat to the Achterstraat. (2026-12-07, Tristan: "the stone roads should be more in line
    // with the rest of the city and clearly show a path with stuff on the walkway") Tarmac like the long streets, a dashed middle
    // line, kerbs, and a klinker pavement on each side with Amsterdammertjes along the kerb, lamps, lindens, bikes against the
    // garden wall, a kliko or a planter now and then
    const DS = deps.kit(), DT = deps.kit(), dLamps = [];
    const bike = (x, z, col) => { for (const dz of [-0.52, 0.52]) DS.geo(new THREE.TorusGeometry(0.32, 0.035, 4, low ? 8 : 12), 0x1e2024, x, 0.34, z + dz, 0, Math.PI / 2, 0);
      DS.box(0.05, 0.05, 0.95, col, x, 0.62, z); DS.box(0.05, 0.42, 0.05, col, x, 0.48, z - 0.1, 0, -0.35); DS.box(0.05, 0.4, 0.05, col, x, 0.5, z + 0.42, 0, 0.3); DS.box(0.08, 0.05, 0.22, 0x1e2024, x, 0.84, z - 0.18); DS.box(0.5, 0.04, 0.04, 0x2a2c30, x, 0.9, z + 0.5); };
    for (let si = 0; si < SZ.length - 1; si++) for (const X of XS) {
      const za = SZ[si] + RW, zb = SZ[si + 1] - RW, pa = za + PV, pb = zb - PV, seed = W.seed + X + si * 7, ring = si === 0 && RING.includes(X), e = eN(SZ[si + 1]), litA = LZ.includes(SZ[si]) && LX.includes(X), litB = LZ.includes(SZ[si + 1]) && LX.includes(X);
      F.rect('road', X - DW, X + DW, za - (ring ? 0 : 0.5), e + 0.5, 0.024, { alongZ: true }); // from the lanes of the one street to the lanes of the next (2026-12-25)
      for (const s of [-1, 1]) { const open = s < 0 ? X > 0 || si + 1 === 0 : X < XE, openA = open || (s < 0 && si === 0); // a corner where the long street runs on to this side
        F.rect('pave', s < 0 ? X - 6 : X + DW + 0.09, s < 0 ? X - DW - 0.09 : X + 6, pa, pb, 0.014, { alongZ: true }); F.kerb([[X + s * (DW + 0.09), ring ? za + 4.6 : za + (openA ? CR : 0)], [X + s * (DW + 0.09), open ? e - CR : zb]]); }
      for (let z = za + (ring ? 8 : litA ? KR.stopS + 1 : 4); z < e - (litB ? KR.stopS + 3 : 5); z += 4) K.box(0.12, 0.01, 2, WH, O.x + X, 0.036, O.z + z + 1); // the dashed middle line
      for (const s of [-1, 1]) { const xk = X + s * (DW + 0.35), xw = X + s * 5.55; let k = 0;
        for (let z = pa + 1.6; z < pb - 1.4; z += low ? 5.2 : 2.6) { k++; const tree = k % 5 === 3, lmp = k % 10 === (s > 0 ? 7 : 2);
          if (tree) deps.tree(O.x + xk + s * 0.25, O.z + z, 0.7, DT); else if (lmp) { deps.lamp(O.x + xk + s * 0.15, O.z + z, DS); dLamps.push([O.x + xk, O.z + z]); } else deps.bollard(O.x + xk, O.z + z, DS); }
        // against the garden wall: a few bikes, a kliko, a planter with flowers
        if (!low) for (let z = pa + 3, i = 0; z < pb - 3; z += 3.7, i++) { const r = (seed * 31 + i * 17 + (s > 0 ? 5 : 0)) % 7;
          if (r < 3) for (let b = 0; b < 1 + (r % 2); b++) bike(O.x + xw - s * b * 0.05, O.z + z + b * 0.55, [0x1a3a6a, 0x2a2a2a, 0x8a1a1a, 0x2f5a34, 0xe8e4da][(i + b + seed) % 5]);
          else if (r === 3) { DS.box(0.6, 1.0, 0.7, (i % 2 ? 0x2a4a2a : 0x2a2c30), O.x + xw, 0.5, O.z + z); DS.box(0.64, 0.06, 0.74, 0x1a1c20, O.x + xw, 1.03, O.z + z); }
          else if (r === 4) { DS.box(0.5, 0.45, 1.4, 0x7a5a3a, O.x + xw, 0.23, O.z + z); for (let f = 0; f < 6; f++) DS.geo(new THREE.IcosahedronGeometry(0.16, 0), [0xd8202a, 0xf2c31a, 0x4a7a30][f % 3], O.x + xw, 0.55, O.z + z - 0.55 + f * 0.22); } } }
    }
    { const dm = DS.build(), dt = DT.build(); if (dm) { dm.castShadow = !low; g.add(dm); } if (dt) { dt.castShadow = !low; g.add(dt); } if (dLamps.length) deps.lampPool(dLamps, g); }
    { const km = K.build(); if (km) g.add(km); }
    const LAMPX = XS.slice(0, -1).flatMap((X) => [12.5, 30.5, 48.5, 63.5].map((q) => X + q)); // (2026-12-25) four to a block, never in the mouth of a dwarsstraat
    { const pts = []; for (const zs of SZ) for (const x of LAMPX) pts.push([O.x + x, O.z + zs - RW + 0.6]); deps.lampPool(pts, g); } // light under the lamps at night
    // zebras where a dwarsstraat meets a long street: across the lanes from kerb to kerb, and at the verkeerslichten across the dwarsstraat too
    { const KZ = deps.kit(); SZ.forEach((zs, i) => XS.forEach((X, j) => { if (i === 0 && RING.includes(X)) return; const lit = LZ.includes(zs) && LX.includes(X);
        for (const s of [-1, 1]) { if (s < 0 ? j === 0 && i > 0 : j === XS.length - 1) continue; const x = X + s * KR.zebra, zn = i === 0 && j === 0 && s < 0 ? zs - RW : eN(zs);
          if (TR) { zebra(KZ, O, x, zn, zs + TR.bed[0]); zebra(KZ, O, x, zs + TR.bed[1], zs + RW); } else zebra(KZ, O, x, zn, zs + RW); }
        if (lit) { if (i > 0) zebraS(KZ, O, eN(zs) - KR.zebraS, X - DW, X + DW); if (i < last) zebraS(KZ, O, zs + RW + KR.zebraS, X - DW, X + DW); } }));
      const km = KZ.build(); if (km) g.add(km); }
    if (TR) t.trams = createTrams({ THREE, scene, kit: deps.kit, lam: deps.lam, signTex: deps.signTex, solid: deps.solid, low, ...(deps.tram || {}), ...(key === 'haag' ? { gold: () => false, liv: 'htk' } : {}) }, { O, SZ, XS, M, X0, F, g, phase: () => lightPhase('main'), lit: LX, stop: STOP_M }); // (js/tram.js)
    F.build(g, { road: ST.road, bay: ST.bay, pave: ST.paveN, kerb: deps.kerbMat, tram: ST.bay, rail: RAIL.m || (RAIL.m = new THREE.MeshStandardMaterial({ color: 0xb4b8be, roughness: 0.4, metalness: 0.45 })), goot: RAIL.g || (RAIL.g = new THREE.MeshStandardMaterial({ color: 0x3c3c40, roughness: 0.95 })) });
    scene.add(g);
    // (2026-12-06) De Zandwijk is not well kept: bin bags by the kerb, an overflowing ondergrondse container with bags round it, paper,
    // cans and fast-food boxes on the pavement and in the gutter, and now and then a dumped mattress, a shopping trolley or a bike
    // without wheels. All in the stretch's kit mesh (no extra draw calls); only the container and the big junk are solid.
    const rubbish = (K, sa, zs, ok) => { let s = (sa * 31 + zs * 7 + W.seed) | 0; const r = () => { s = (s * 16807) % 2147483647; if (s <= 0) s += 2147483646; return s / 2147483647; };
      const BAG = [0x1a1c1e, 0x22262a, 0x2a2a2a, 0x3a4a5a, 0xd8d0b0], LIT = [0xf2f0ea, 0xe8dcc0, 0xd84a3a, 0xc8c8c8, 0x3a6aa8, 0xe8b020, 0xc87a3a];
      for (const side of [-1, 1]) {
        const zk = zs + side * (RW + 0.45), zw = zs + side * (RW + PV * 0.5);
        for (let i = 0; i < (low ? 12 : 26); i++) { const x = sa + r() * 40; if (!ok(x)) continue; const z = zs + side * (RW + 0.2 + r() * (PV - 0.4)), c = LIT[(r() * LIT.length) | 0]; // litter on the pavement
          if (r() < 0.7) K.box(0.24 + r() * 0.26, 0.014, 0.18 + r() * 0.2, c, O.x + x, 0.03, O.z + z, r() * 3); else K.cyl(0.035, 0.035, 0.12, c, O.x + x, 0.04, O.z + z, 6, 0, 0, Math.PI / 2); }
        for (let i = 0; i < (low ? 4 : 8); i++) { const x = sa + r() * 40; if (!ok(x)) continue; K.box(0.2, 0.012, 0.15, LIT[(r() * LIT.length) | 0], O.x + x, 0.03, O.z + zs + side * (RW - 0.3), r() * 3); } // in the gutter
        for (let cl = 0; cl < 2; cl++) if (r() < 0.75) { const x = sa + 4 + r() * 32; if (ok(x)) for (let i = 0, n = 2 + ((r() * 4) | 0); i < n; i++) K.geo(deps.blobGeo ? deps.blobGeo(i % 4 + 1, 0) : new THREE.IcosahedronGeometry(1, 0), BAG[(r() * BAG.length) | 0], O.x + x + (i - n / 2) * 0.42 + r() * 0.1, 0.24, O.z + zk + (r() - 0.5) * 0.3, r(), r() * 3, 0, 0.3, 0.3 + r() * 0.08, 0.28); } // bin bags by the kerb
      }
      if (r() < 0.6) { const x = sa + 8 + r() * 24, z = zs + RW + PV * 0.55; if (ok(x)) { // an ondergrondse container, full, bags piled round it
        K.cyl(0.42, 0.42, 1.05, 0x5a6a5a, O.x + x, 0.52, O.z + z, 10); K.box(0.36, 0.16, 0.36, 0x3a4a3a, O.x + x, 1.1, O.z + z); K.cyl(0.46, 0.46, 0.04, 0x8a8e94, O.x + x, 0.02, O.z + z, 10);
        for (let i = 0; i < 5; i++) { const a = r() * Math.PI * 2; K.geo(deps.blobGeo ? deps.blobGeo(i % 4 + 1, 0) : new THREE.IcosahedronGeometry(1, 0), BAG[i % BAG.length], O.x + x + Math.cos(a) * 0.75, 0.22, O.z + z + Math.sin(a) * 0.55, r(), a, 0, 0.3, 0.28, 0.28); }
        deps.solid(O.x + x - 0.5, O.x + x + 0.5, O.z + z - 0.5, O.z + z + 0.5); } }
      const junk = r(); if (junk < 0.45) { const x = sa + 6 + r() * 28, z = zs - RW - PV + 0.7; if (ok(x)) { // the big stuff, against the house fronts
        if (junk < 0.18) { K.box(1.9, 0.9, 0.22, 0xe8dcc8, O.x + x, 0.45, O.z + z - 0.3, 0, -0.18); K.box(1.7, 0.6, 0.02, 0xc8b898, O.x + x, 0.5, O.z + z - 0.18, 0, -0.18); deps.solid(O.x + x - 1, O.x + x + 1, O.z + z - 0.5, O.z + z); } // a mattress
        else if (junk < 0.32) { K.box(0.9, 0.5, 0.55, 0xa8aeb4, O.x + x, 0.62, O.z + z); K.box(0.9, 0.04, 0.55, 0x8a8e94, O.x + x, 0.36, O.z + z); for (const dx of [-0.38, 0.38]) for (const dz of [-0.22, 0.22]) K.cyl(0.07, 0.07, 0.04, 0x1a1a1a, O.x + x + dx, 0.07, O.z + z + dz, 8, Math.PI / 2); K.box(0.04, 0.04, 0.6, 0xd84a3a, O.x + x - 0.48, 0.95, O.z + z); deps.solid(O.x + x - 0.5, O.x + x + 0.5, O.z + z - 0.3, O.z + z + 0.3); } // a shopping trolley
        else { K.box(1.1, 0.05, 0.05, 0x3a5a8a, O.x + x, 0.55, O.z + z, 0, 0, 0.3); K.box(0.6, 0.05, 0.05, 0x3a5a8a, O.x + x - 0.1, 0.4, O.z + z, 0, 0, -0.9); K.cyl(0.33, 0.33, 0.03, 0x1a1a1a, O.x + x + 0.5, 0.34, O.z + z, 12, Math.PI / 2); K.box(0.25, 0.05, 0.1, 0x1a1a1a, O.x + x - 0.4, 0.72, O.z + z); } // half a bike, chained to nothing
      } }
    };
    // lamps, trees and Amsterdammertjes, a stretch at a time so what is off screen is not drawn
    for (let sa = X0; sa < X1; sa += 40) {
      const K2 = deps.kit(), T2 = deps.kit(), inS = (x) => x >= sa && x < sa + 40;
      for (const zs of SZ) {
        for (const x of LAMPX) if (inS(x) && !(zs === SA && nearRot(x, 11))) { deps.lamp(O.x + x, O.z + zs - RW - 0.5, K2); }
        if (W.tree !== 0) for (let x = X0 + 5; x < X1; x += W.tree === 2 ? 9 : 14) if (inS(x) && XS.every((X) => Math.abs(x - X) > (LZ.includes(zs) && LX.includes(X) ? 14 : 9.4)) /* (keep the verkeerslichten in view) */ && !(zs === SA && nearRot(x, 10))) deps.tree(O.x + x, O.z + zs + RW + 0.9, 0.8, T2);
        for (let x = X0 + 1.4; x < X1; x += 2.8) if (inS(x) && XS.every((X) => Math.abs(x - X) > 8.4) && !(zs === SA && nearRing(x, 9.4))) deps.bollard(O.x + x, O.z + zs + RW + 0.25, K2);
        if (W.messy) rubbish(K2, sa, zs, (x) => inS(x) && XS.every((X) => Math.abs(x - X) > 7) && !(zs === SA && nearRot(x, 12)));
      }
      const km = K2.build(), tm = T2.build(); if (km) scene.add(km); if (tm) { tm.castShadow = !low; scene.add(tm); }
    }
    // houses. Rows facing south (their fronts to the camera) carry the joints and the shops.
    const jl = deps.joints(key), spots = [];
    const opt = (k) => (W.colors ? { color: W.colors[(k * 7 + W.seed) % W.colors.length], brick: !!W.brick, ...(W.flats ? { flat: true } : {}), ...(W.old ? { old: W.old } : {}), ...(W.pastel && (k * 5 + W.seed) % 3 === 0 ? { pastel: k } : {}) } : {}); // (De Zandwijk: worn galerijflats, main.js flatFacade)
    const row = (x0, x1, zc, facing, seed, shops) => {
      const j = shops && jrow.get(x0 + '|' + zc);
      if (!j) { run(x0, x1, zc, facing, seed, shops); return; }
      const JW = j.size.W, slack = x1 - x0 - JW; let r0 = x0 + slack / 2; if (r0 - x0 < 5) r0 = x0; // (a strip too narrow for a house stays an alley)
      if (r0 - x0 >= 5) run(x0, r0, zc, facing, seed, shops); jointBlock(j, r0, zc, seed); if (x1 - r0 - JW >= 3) run(r0 + JW, x1, zc, facing, seed + 5, shops); };
    const run = (x0, x1, zc, facing, seed, shops) => { let x = x0, k = 0; for (const w of deps.spanWidths(x1 - x0, seed)) { const h = { x: x + w / 2, w, k, zc, facing }; x += w; k++;
      if (shops && h.k % 4 === 1 && w >= 5) spots.push(h); else place(h, shops && h.k % 4 === 3 ? signAt(h.k + seed) : null); } };
    let signN = W.seed; const signAt = (k) => (W.cycle ? W.signs[signN++ % W.signs.length] : W.signs[k % W.signs.length]); // (a cycling list never puts the same shop twice in a row)
    const shopNames = new Set((W.shops || []).map((n) => n.toUpperCase()));
    const place = (h, sign, joint, o2) => { if (sign && !joint && !h.facing && deps.venue && !shopNames.has(sign)) deps.venue(t, sign, { x: O.x + h.x, z: O.z + h.zc + 4.5 + 0.7 }); /* a signed shop front is a venue you can walk into (js/wijkleven.js) */ if (!h.facing) t.fronts.push({ x: h.x, w: h.w, zs: h.zc + HZ, shop: !!(sign || joint), h: (joint ? 10.5 : 9 + ((h.k + W.seed) % 4) * 1.1) + taller }); /* the fronts that face the camera get the quarter's own decorations (js/cultuur.js) */ const f0 = deps.fadeables.length; deps.house(O.x + h.x, O.z + h.zc, h.w, 9, (joint ? 10.5 : 9 + ((h.k + W.seed) % 4) * 1.1) + taller, h.facing, o2 ? o2.mi : h.k + W.seed, sign, o2 || opt(h.k)); if (h.facing) for (let i = f0; i < deps.fadeables.length; i++) deps.fadeables[i].userData.cut = true; }; // a row with its back to the camera is cut away where Eddy is
    const isPlein = (si, bi) => si === PLEIN[0] && bi === PLEIN[1];
    const community = (h) => { const KB = deps.kit(), zf = O.z + h.zc + 4.5, bx = O.x + h.x; buurthuis(KB, THREE, bx, zf, h.w, low); const m = KB.build(); if (m) { m.castShadow = !low; scene.add(m); }
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(4.2, h.w - 0.8), 0.6), deps.lam({ map: deps.signTex([{ t: 'BUURTHUIS DE OASE', size: 52 }], '#f6f4ee', '#2a7a6a', 512, 76) })); sg.position.set(bx, 3.55, zf + 0.12); scene.add(sg);
      const bd = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), deps.lam({ map: deps.signTex([{ t: 'GEMEENTE KAASLAND', size: 40 }, { t: 'Stadsdeel West investeert', size: 30 }, { t: 'in uw buurt', size: 30 }, { t: 'W 2.400.000', size: 44 }], '#c8102e', '#ffffff', 384, 256) }));
      bd.position.set(bx - h.w / 2 - 0.2, 2.1, zf + 1.96); scene.add(bd);
      deps.addInteract({ pos: () => new THREE.Vector3(bx, 0, zf + 1.4), r: 1.8, enabled: () => T === t && !deps.busy() && !deps.riding(), label: () => 'Buurthuis De Oase · read the board',
        act: () => deps.toast('BUURTHUIS DE OASE', 'Opened last year: a sports hall, homework class, a big kitchen, Dutch lessons and a youth worker who knows everybody. W 2.400.000 from the gemeente, the board says. <small>The galleries next door have been waiting for paint since 1994.</small>', 7) }); };
    const mosque = (h) => { const KM = deps.kit(), zf = O.z + h.zc + 4.5, mx = O.x + h.x; buurtMoskee(KM, THREE, mx, zf, h.w, low); const m = KM.build(); if (m) { m.castShadow = !low; scene.add(m); }
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.62), deps.lam({ map: deps.signTex([{ t: 'MOSKEE EL FATH', size: 46 }, { t: 'مسجد الفتح', size: 40 }], '#1f4a5a', '#f2e8c8', 512, 144) })); pl.position.set(mx, 3.95, zf + 0.2); scene.add(pl);
      deps.addInteract({ pos: () => new THREE.Vector3(mx, 0, zf + 1.2), r: 1.8, enabled: () => T === t && !deps.busy() && !deps.riding(), label: () => 'Moskee El Fath · read the board',
        act: () => deps.toast('MOSKEE EL FATH', 'The buurtmoskee: a shop once, a mosque since 1989, a new dome since 2011. The board by the door lists the prayer times, the Quran class on Saturday, Dutch lessons on Tuesday and the iftar for the whole street in Ramadan. <small>Visitors welcome between prayers.</small>', 7) }); };
    // ---- the joints' own buildings (2026-11-28): a raid is fought where the joint stands (lineUp below), so a joint is not one
    // narrow shop front any more. It gets a building as wide as its interior (the level's W), one colour from end to end, with
    // its door exactly where the level's front door is. One joint to a row of shops; a joint no row can hold keeps a shop front.
    const addJoint = (h, j) => { const door = { x: O.x + h.x + (h.w * 0.9 / 2 - 0.72), z: O.z + h.zc + 4.5 + 0.6, j, w: h.w }; t.doors.push(door);
      deps.addInteract({ pos: () => new THREE.Vector3(door.x, 0, door.z), r: 1.6, enabled: () => T === t && !deps.busy(), label: () => `${j.name} · ${j.owned() && !j.retaken() ? 'your client' : j.open() ? (deps.raidBlock && deps.raidBlock() ? 'raid kan pas morgen' : 'raid this joint') : W.gang + ' turf'}`, act: () => knock(t, door) }); };
    const JCOL = W.jointColors || [0x6a3428, 0x54404e, 0x3e5050, 0x6a5430, 0x4a3a30], jrow = new Map(), loose = [];
    // (2026-12-06) Oude Kaaswijk: the north row across the street from the plein is De Kaaskorf, the warenhuis on the Dam
    const pm = (BLK[PLEIN[1]][0] + BLK[PLEIN[1]][1]) / 2, storeSeg = W.store && deps.storeBuild ? segs(X0, X1, GAP).find(([a, b]) => a < pm && b > pm) : null, isStore = (a) => !!storeSeg && a === storeSeg[0];
    { const rows = []; segs(X0, X1, GAP).forEach(([a, b]) => { if (!isStore(a)) rows.push([a, b, SA - HZ]); });
      for (let si = 0; si < SZ.length - 1; si++) BLK.forEach(([a, b], bi) => { if (!isPlein(si, bi)) rows.push([a, b, SZ[si + 1] - HZ]); });
      rows.sort((p, q) => (p[0] + Math.max(0, p[2]) * 0.9) - (q[0] + Math.max(0, q[2]) * 0.9));
      const js = COAST ? jl.filter((j) => !COAST.doors[j.id]).sort((a, b) => (COAST.street[b.id] != null) - (COAST.street[a.id] != null)) : jl, free = rows.slice(rows.length > js.length ? 1 : 0); // (the first row is right at the afrit: too easy)
      js.forEach((j, n) => { j.size = deps.jointSize ? deps.jointSize(j.id) : null; j.n = n; /* (the same choice as js/stadsplan.js townDoors) */
        const st = COAST ? COAST.street[j.id] : null, want = Math.floor(n * free.length / Math.max(1, js.length)), ok = (r) => r && !r.used && j.size && r[1] - r[0] >= j.size.W && (st == null || r[2] === SZ[st] - HZ);
        let r = null; for (let d = 0; d < free.length && !r; d++) r = ok(free[want + d]) ? free[want + d] : ok(free[want - d]) ? free[want - d] : null;
        if (r) { r.used = true; jrow.set(r[0] + '|' + r[2], j); t.fit = (t.fit || 0) + 1; } else loose.push(j); }); }
    const jointBlock = (j, r0, zc, seed) => { const S = j.size, o2 = { color: JCOL[j.n % JCOL.length], brick: true, mi: j.n + W.seed, ...(W.flats ? { flat: true } : {}), ...(W.old === 'haags' ? { old: 'haags' } : {}) };
      let wm = (S.sx + 0.72) / 0.95, left = 0; if (wm > 10 || wm < 5) { wm = 7; left = Math.max(0, S.sx + 0.72 - 0.95 * wm); } // the door house: its door lands on r0 + sx, the level's front door
      let x = r0, k = 0; const put = (w, sign) => { const h = { x: x + w / 2, w, k: k++, zc, facing: 0 }; place(h, sign, true, o2); x += w; return h; };
      if (left > 0) for (const w of left < 9 ? [left] : deps.spanWidths(left, seed)) put(w, null);
      addJoint(put(wm, j.name.toUpperCase()), j);
      for (const w of deps.spanWidths(r0 + S.W - x, seed + 1)) put(w, null); };
    segs(X0, X1, GAP).forEach(([a, b], i) => { if (HF && a >= HF.x0 && b <= HF.x1) return; if (isStore(a)) { const f = deps.storeBuild(t, { x0: O.x + a, x1: O.x + b, zf: O.z + SA - RW - PV }); if (f && f.g) fadeLike(f.g, O.x + (a + b) / 2, O.z + SA - RW - PV); return; } /* (De Kaaskorf by the plein: the chase cam went under it too, C1) */ row(a, b, SA - HZ, 0, W.seed + i * 13, true); deps.solid(O.x + a, O.x + b, O.z + SA - HZ - 4.5, O.z + SA - RW - PV); }); // north of the first street, open where a rotonde is
    const trimA = (bi) => (ROT.includes(XS[bi]) ? 3 : 0), trimB = (bi) => (ROT.includes(XS[bi + 1]) ? 3 : 0);
    for (let si = 0; si < SZ.length - 1; si++) BLK.forEach(([a, b], bi) => { if (isPlein(si, bi)) return; row(a + (si === 0 ? trimA(bi) : 0), b - (si === 0 ? trimB(bi) : 0), SZ[si] + HZ, Math.PI, W.seed + a + si * 5, false); row(a, b, SZ[si + 1] - HZ, 0, W.seed + a + 3 + si * 5, true); });
    if (!COAST) row(X0, X1, ZN + HZ, Math.PI, W.seed + 9, false); // south of the last street
    else buildCoast({ THREE, scene, camera: deps.camera, t, O, kit: deps.kit, low, lam: deps.lam, solid: deps.solid, signTex: deps.signTex, addInteract: deps.addInteract, toast: deps.toast, beep: deps.beep, addMoney: deps.addMoney, money: deps.money, here: (q) => T === q && !deps.riding(), busy: () => deps.busy(), player, fade: fadeLike, X0, X1, XG, jl,
      addDoor: (x, z, w, j) => addJoint({ w, x: x - (w * 0.9 / 2 - 0.72), zc: z - 5.1 }, j) }, key);
    // the joints take the shop fronts nearest the afrit first, the rest become ordinary shops
    spots.sort((p, q) => (p.x + Math.max(0, p.zc) * 0.9) - (q.x + Math.max(0, q.zc) * 0.9));
    const bayAt = (x, zs) => { let best = x, bd = 1e9; for (const [a, b] of t.bays.find((q) => q.zs === zs).segs) for (let c = a + BAY / 2; c < b; c += BAY) { const d = Math.abs(c - x); if (d < bd) { bd = d; best = c; } } return best; }; // the parking bay in front of a shop
    const step = Math.max(1, Math.floor((spots.length - 1) / Math.max(1, loose.length)));
    t.shops = {}; const shopQ = (W.shops || []).slice(); // De Peperpijp: the customers' shop fronts, every other one from the third on
    spots.forEach((h, i) => { const j = i >= 1 && (i - 1) % step === 0 ? loose[(i - 1) / step] : null; // (the first shop front is right at the afrit: too easy)
      if (!j && shopQ.length && i >= 2 && i % 2 === 0) { const nm = shopQ.shift(); if (!(deps.shopBuild && deps.shopBuild(key, nm, { x: O.x + h.x, w: h.w, zf: O.z + h.zc + 4.5, zb: O.z + h.zc - 4.5 }))) place(h, nm.toUpperCase()); /* (js/blokaas.js builds its own hall) */ const zs = h.zc + HZ; t.shops[nm] = { door: { x: O.x + h.x + (h.w * 0.9 / 2 - 0.72), z: O.z + h.zc + 4.5 + 0.6 }, kerb: { x: O.x + bayAt(h.x, zs), z: O.z + zs - RW + 1.1 }, w: h.w }; return; }
      if (j) { place(h, j.name.toUpperCase(), true); addJoint(h, j); }
      else if (W.cycle && !t.moskee && i >= 3 && h.w >= 5.5) { t.moskee = h; mosque(h); } // De Zandwijk: one shop front is the buurtmoskee
      else if (W.cycle && t.moskee && !t.buurthuis && i >= 6 && h.w >= 5.5) { t.buurthuis = h; community(h); } // and one is the brand-new buurthuis
      else place(h, signAt(h.k + i)); });
    // the block interiors: gardens behind a wall along the dwarsstraten; the plein is open
    { const K3 = deps.kit(), T3 = deps.kit();
      for (let si = 0; si < SZ.length - 1; si++) BLK.forEach(([a, b], bi) => { const za = SZ[si], zb = SZ[si + 1], zm = (za + zb) / 2;
        if (isPlein(si, bi)) { // klinkers, lindens round the edge, benches, a bandstand in the middle and a herring cart
          flat(a, b, za + RW + PV, zb - RW - PV, ST.paveN, 0.013);
          for (let x = a + 5; x < b - 3; x += 9) for (const z of [za + RW + PV + 3, zb - RW - PV - 3]) deps.tree(O.x + x, O.z + z, 0.95, T3);
          const cx = O.x + (a + b) / 2, cz = O.z + zm;
          if (W.market) { for (let i = 0; i < (low ? 4 : 8); i++) stall(K3, cx - 13.5 + (i % 4) * 9, cz + (i < 4 ? -4.2 : 4.2), i, low, i < 4 ? 0 : Math.PI); deps.solid(cx - 15.5, cx + 15.5, cz - 5.2, cz - 3.2); deps.solid(cx - 15.5, cx + 15.5, cz + 3.2, cz + 5.2); } else if (!dressPlein(cdeps, key, { K: K3, cx, cz })) { // (2026-12-24) a fountain, birdcages or a food truck instead, by quarter (js/cultuur.js); Oude Kaaswijk keeps its bandstand
          K3.cyl(4.2, 4.4, 0.6, 0xcfc8b8, cx, 0.3, cz, 8); for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2 + Math.PI / 8; K3.cyl(0.09, 0.09, 3.0, 0x2a5a3a, cx + Math.cos(an) * 3.8, 2.1, cz + Math.sin(an) * 3.8, 8); } K3.cyl(0.4, 4.6, 1.3, 0x2a5a3a, cx, 4.25, cz, 8); K3.cyl(0.12, 0.12, 0.7, 0xd8b040, cx, 5.2, cz, 6);
          deps.solid(cx - 3.2, cx + 3.2, cz - 3.2, cz + 3.2); }
          for (const [dx, dz] of [[-14, -7], [14, -7], [-14, 7], [14, 7], [0, -10], [0, 10]]) { K3.box(1.9, 0.08, 0.5, 0x7a5a3a, cx + dx, 0.48, cz + dz); K3.box(1.9, 0.5, 0.08, 0x7a5a3a, cx + dx, 0.75, cz + dz - 0.24); for (const e of [-0.8, 0.8]) K3.box(0.08, 0.48, 0.5, 0x2a2c30, cx + dx + e, 0.24, cz + dz); }
          K3.box(2.6, 1.0, 1.4, 0xf4f2ec, cx - 22, 0.9, cz + 2); K3.box(3.0, 0.1, 1.9, 0xd8202a, cx - 22, 2.4, cz + 2); for (const e of [-1.2, 1.2]) K3.box(0.07, 1.1, 0.07, 0x8a8e94, cx - 22 + e, 1.85, cz + 2.6); K3.cyl(0.32, 0.32, 0.12, 0x1a1a1a, cx - 22.9, 0.32, cz + 2.75, 10, Math.PI / 2); K3.cyl(0.32, 0.32, 0.12, 0x1a1a1a, cx - 21.1, 0.32, cz + 2.75, 10, Math.PI / 2);
          deps.solid(cx - 23.4, cx - 20.6, cz + 1.2, cz + 2.8);
          const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5), deps.lam({ map: deps.signTex([{ t: CART_SIGN[key] || 'HOLLANDSE NIEUWE', size: 40 }], '#14499a', '#ffffff', 512, 100) })); sg.position.set(cx - 22, 2.05, cz + 2.72); scene.add(sg);
          return; }
        for (const x of [a, b]) K3.box(0.3, 2.3, zb - za - 2 * (HZ + 4.5) + 0.2, 0x8a4a3a, O.x + x + (x === a ? 0.15 : -0.15), 1.15, O.z + zm);
        if (si === 0 && (trimA(bi) || trimB(bi))) { deps.solid(O.x + a + trimA(bi), O.x + b - trimB(bi), O.z + za + RW + PV, O.z + za + HZ + 4.5); deps.solid(O.x + a, O.x + b, O.z + za + HZ + 4.5, O.z + zb - RW - PV);
          for (const [x0, x1] of [trimA(bi) ? [a, a + 3] : null, trimB(bi) ? [b - 3, b] : null].filter(Boolean)) { flat(x0, x1, za + RW + PV, za + HZ + 4.5, ST.paveN, 0.013, true); deps.tree(O.x + (x0 + x1) / 2, O.z + za + HZ + 2.6, 0.75, T3); } }
        else deps.solid(O.x + a, O.x + b, O.z + za + RW + PV, O.z + zb - RW - PV); });
      const km = K3.build(), tm = T3.build(); if (km) { km.castShadow = !low; scene.add(km); } if (tm) { tm.castShadow = !low; scene.add(tm); } }
    // the ends of the district: a wall of houses, the afrit in the west and the oprit in the east
    for (const [x, f] of [[X0 - 4.5, Math.PI / 2], [X1 + 4.5, -Math.PI / 2]]) { let z = SA - HZ - 4.5, k = 0; for (const w of deps.spanWidths(COAST ? ZN - SA + HZ + 4.5 + RW + PV : ZN - SA + 2 * HZ + 9, W.seed + 2)) { if (!(x < 0 && z < SA + RW + PV + 2 && z + w > SA - RW - PV - 2)) deps.house(O.x + x, O.z + z + w / 2, w, 9, 9.5 + (k % 3) + taller, f, k + W.seed, null, { ...opt(k), simple: true, fade: true }); /* fade: the chase cam goes into these at the ends of the streets (playtest 2026-12-14 C2) */ z += w; k++; } } // (the west end stays open where the first street runs out to the stadsroute)
    // the way out: at the kerb on the right, facing whoever drives to it (2027-01-01, Tristan: "signs should always be pointed towards the road and not against the building"; it hung along the facade)
    { const wx = -12, hw = NECK + (RW - NECK) * (wx - XG) / (X0 - XG), sz = O.z + SA - hw - 1.7, grey = deps.lam({ color: 0x8a8e94 }), s2 = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1), deps.lam({ map: deps.signTex([{ t: `${W.road || 'A10'}  oprit ↑`, size: 54 }, { t: 'alle richtingen', size: 34 }], '#14499a', '#ffffff', 512, 196) })); s2.position.set(O.x + wx + 0.1, 2.9, sz); s2.rotation.y = Math.PI / 2 - 0.17; scene.add(s2);
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1, 2.6), grey); bk.position.set(O.x + wx + 0.06, 2.9, sz); bk.rotation.y = -0.17; scene.add(bk); const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 3.3, 0.1), grey); p2.position.set(O.x + wx - 0.02, 1.65, sz); scene.add(p2);
      deps.halte().place(scene, { x: O.x + t.oprit.x - 1.5, z: O.z + t.oprit.z - 1.0, dir: -1, len: 10, w: 2.4, kerb: 3.4 }); }
    // parked cars to borrow, along the north kerbs
    { let k = W.seed; for (const B of t.bays) for (const [a, b] of B.segs) for (let x = a + BAY / 2; x < b; x += BAY) { k++; if ((k * 7) % (low ? 6 : 3) !== 0 || (B.zs === SA && Math.abs(x - t.vanAt.x) < 6) /* (the Oofmobiel's own bay) */ || Object.values(t.shops || {}).some((q) => Math.abs(O.x + x - q.kerb.x) < 6.5 && Math.abs(O.z + B.zs - RW + 1 - q.kerb.z) < 2)) continue; /* (the customers' loading bays stay free) */ deps.car(O.x + x, O.z + (B.z0 + B.z1) / 2, W.cycle ? FANCY_PAINT[(k * 3 + (k >> 3)) % FANCY_PAINT.length] : null, (k % 2) * Math.PI, true, W.cycle ? FANCY_CARS[(k + (k >> 2)) % FANCY_CARS.length] : -1); } } // (De Zandwijk: every parked car is a fancy SUV or a sports car)
    if (LIGHTS.length) { const LG = new THREE.Group(); scene.add(LG); t.lights = buildLights(deps, LIGHTS.map((q) => ({ ...q, x: O.x + q.x, z: O.z + q.z })), { n: M.bay, s: RW, west: [M.bay, TR ? TR.bed[0] : M.mid], east: [TR ? TR.bed[1] : M.mid, RW], hwS: DW, stopM: STOP_M, stopS: KR.stopS }, LG); }
    // haaientanden on every other dwarsstraat, at either end (2026-12-25: also at the third street and at the ends of the streets)
    { const gw = []; SZ.forEach((zs, i) => XS.forEach((X) => { if ((i === 0 && RING.includes(X)) || (LZ.includes(zs) && LX.includes(X))) return; if (i > 0) gw.push({ x: O.x + X, z: O.z + zs, a: 'n', u: 0.4 - M.bay, hw: DW, r: CR }); if (i < last) gw.push({ x: O.x + X, z: O.z + zs, a: 's', u: RW + 0.4, hw: DW, r: CR }); }));
      const GG = new THREE.Group(); scene.add(GG); buildGiveWays(deps, gw, GG); }
    // the rotondes, their pleinen and the landmarks
    if (ROT.length) {
      const RG = new THREE.Group(); scene.add(RG);
      buildRotondes(deps, ROT.map((X, i) => ({ x: O.x + X, z: O.z + SA, arms: ['e', 'w', 's'], art: (WIJK_ART[key] || [])[i] })).filter((r, i) => RING.includes(ROT[i])), RD, RG);
      if (HF) { buildHof({ THREE, O, kit: deps.kit, low, lam: deps.lam, signTex: deps.signTex, water: waterPlane, pave: ST.paveN, tree: deps.tree, solid: deps.solid, scene, fade: fadeLike, spins: t.spins, addInteract: deps.addInteract, toast: deps.toast, here: () => T === t && !deps.busy() && !deps.riding(), vote: () => deps.vote && deps.vote(), tile: (m) => tileMesh(THREE, m, 32) });
        for (const [a, b] of [[XG - 10, HF.x0 - 1], [HF.x1 + 1, X1 + 12]]) deps.solid(O.x + a, O.x + b, O.z + HF.back - 8, O.z + SA - RW - PV - 9.3).open = true; // behind the rows there is nothing to walk to
        t.lm = { name: 'Het Binnenhof', x: O.x + HF.gate.x, z: O.z - 12.6 }; }
      ROT.forEach((X, i) => { if (HF && X > HF.x0 && X < HF.x1) return;
        const kind = (WIJK_LANDMARKS[key] || [])[i], LM = LANDMARKS[kind], zf = (LM && LM.wide ? -16 : -10.5) - (HZ - 11);
        flat(X - GAP, X + GAP, SA - RW - PV - 9.5, SA - RW - PV, ST.paveN, 0.011); // the plein: klinkers from the pavement to the landmark
        const KP = deps.kit(), TP = deps.kit(); for (const s of [-1, 1]) { deps.tree(O.x + X + s * 11.2, O.z + SA - HZ, 0.8, TP); KP.box(1.8, 0.08, 0.5, 0x7a5a3a, O.x + X + s * 7.8, 0.48, O.z + SA - HZ - 0.3); KP.box(1.8, 0.5, 0.08, 0x7a5a3a, O.x + X + s * 7.8, 0.78, O.z + SA - HZ - 0.55); }
        const pm = KP.build(), tm = TP.build(); if (pm) RG.add(pm); if (tm) { tm.castShadow = !low; RG.add(tm); }
        if (!LM) return;
        if (!t.lm) t.lm = { name: LM.name, x: O.x + X, z: O.z + SA - RW - 1.9 }; // the tourist asks the way here (js/wijkleven.js)
        const LG = new THREE.Group(); RG.add(LG); // (its own group, to fade: fadeLike)
        buildLandmark(kind, { THREE, kit: deps.kit, x: O.x + X, z: O.z + SA + zf, low, add: (m) => LG.add(m), spin: (m, v) => t.spins.push([m, v]), water: (x0, x1, z0, z1, y) => LG.add(waterPlane(x0, x1, z0, z1, y)),
          sign: (lines, w, hh, x, y, z, bg, fg, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), deps.lam({ map: deps.signTex(lines.map(([tx, size]) => ({ t: tx, size })), bg, fg, 512, Math.max(64, Math.round(512 * hh / w))) })); m.position.set(x, y, z); m.rotation.y = ry || 0; LG.add(m); return m; } });
        { if (!W.custom) for (const m of LG.children.slice()) if (m.isMesh && !t.spins.some((q) => q[0] === m)) tileMesh(THREE, m, 32); /* (in tiles as before: track() only tiles the town's top groups) */ fadeLike(LG, O.x + X, O.z + SA + zf); }
        deps.solid(O.x + X - GAP + 0.5, O.x + X + GAP - 0.5, O.z + SA + zf - 30, O.z + SA + zf);
        deps.addInteract({ pos: () => new THREE.Vector3(O.x + X, 0, O.z + SA - RW - 1.9), r: 2.4, enabled: () => T === t && !deps.busy() && !deps.riding(), label: () => `${LM.name} · read the plaque`,
          act: () => deps.toast(LM.name.toUpperCase(), `${LM.blurb} <small>Kaasland's ${LM.real}, in ${W.name} (= ${W.real}).</small>`, 7) });
      });
    }
    // the locals (js/wijkleven.js): on the south pavements, on the plein and by the rotondes
    if (deps.locals) { const sp = [];
      for (let pass = 0; pass < 2; pass++) for (let bi = 0; bi < BLK.length; bi++) for (let si = 0; si < SZ.length; si++) { const [a, b] = BLK[bi], f = pass ? 0.72 + ((bi + si) % 3) * 0.06 : 0.26 + ((bi * 3 + si) % 4) * 0.08; // two spots on every stretch of every street
        sp.push({ x: O.x + a + (b - a) * f, z: O.z + SZ[si] + RW + 1.75, face: (bi + si + pass) % 2 ? 0.6 : -0.6 }); }
      { const [a, b] = BLK[PLEIN[1]]; const cx = O.x + (a + b) / 2, cz = O.z + (SZ[PLEIN[0]] + SZ[PLEIN[0] + 1]) / 2; sp.splice(1, 0, { x: cx + 6, z: cz - 8.4, face: 0 }); sp.splice(5, 0, { x: cx - 9, z: cz + 8.6, face: Math.PI }); }
      ROT.forEach((X, i) => sp.splice(3 + i * 4, 0, { x: O.x + X + 5.5, z: O.z + SA - HZ + 0.4, face: 0 }));
      deps.locals(t, sp); }
    // (2026-12-24, js/cultuur.js) the quarter's own culture: strings over the streets, flags, lanterns, dishes, neon on the fronts, things on the pavement
    { const [pa, pb] = BLK[PLEIN[1]]; dressTown(cdeps, key, { O, SZ, RW, PV, X0, X1, XS, rot: RING, wire: !!TR, fronts: t.fronts, plein: (x, zs) => (x > pa - 1 && x < pb + 1 ? (zs === SZ[PLEIN[0]] ? 's' : zs === SZ[PLEIN[0] + 1] ? 'n' : '') : '') }); }
    // (2026-12-06) bus shelters with the Kaassan campaigns on the north pavement of the second street (js/kaassan.js townAbris)
    if (deps.extras && SZ.length > 1) deps.extras(t, [0, BLK.length - 1].map((bi, i) => ({ x: O.x + BLK[bi][0] + 14, z: O.z + SZ[1] - RW - PV + 0.6, face: 0, line: String(3 + i * 14) })));
    return track();
  }
  let waterMat = null;
  function waterPlane(x0, x1, z0, z1, y) { waterMat = waterMat || new THREE.MeshStandardMaterial({ color: 0x2c4a52, roughness: 0.12, metalness: 0.35, emissive: 0x0a1a20, emissiveIntensity: 0.4 });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), waterMat); m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); return m; }
  function setVis(t, on) {
    if (t.vis === on) return; t.vis = on;
    for (const o of t.objs) o.visible = on;
    for (const s of t.sols) s.off = !on;
    const F = deps.fadeables;
    if (on) { for (const h of t.houses) if (!F.includes(h)) F.push(h); } else for (const h of t.houses) { const i = F.indexOf(h); if (i >= 0) F.splice(i, 1); }
    if (!on) { t.left = performance.now(); setTimeout(() => { freeGPU(t); trim(); }, 20000); } // (out of sight a while: the stadsroute's ghost goes on and off near its gate)
  }
  // JS memory (playtest 2026-12-14 M1, gameplay audit M1): a hidden town kept its JS side, ~13 MB of heap each (117 -> 160 MB over a
  // tour). Only the last town left stays built (home and back, or the next district and back, build nothing); older ones are dropped
  // and built again on the next visit, where the first visit builds them: under the PC menu of a planned trip, at the halte, on the stadsroute
  const KEEP = 1;
  function trim() { const hid = Object.values(towns).filter((t) => !t.vis && t !== T).sort((a, b) => (b.left || 0) - (a.left || 0)); for (const t of hid.slice(KEEP)) drop(t); }
  function drop(t) {
    if (t.vis || T === t || towns[t.key] !== t || (lined && lined.t === t)) return false;
    freeGPU(t); for (const o of t.objs) if (o.parent) o.parent.remove(o); if (t.fig && t.fig.parent) t.fig.parent.remove(t.fig);
    const S = deps.solids; for (const s of t.sols) { const i = S.indexOf(s); if (i >= 0) S.splice(i, 1); }
    if (t.undo) t.undo(); if (deps.forget) deps.forget(t);
    delete towns[t.key]; if (lineKey === t) lineKey = lineOut = null;
    return true;
  }
  // GPU memory (playtest 2026-12-11 F3): a town out of sight keeps its objects (going back builds nothing, as before) but not their
  // GPU copies: its geometries, instance buffers and textures are freed, and three uploads them again the first frame they are drawn.
  // One trip to De Peperpijp left ~2.6k geometries on the GPU for the rest of the session. Kept: anything the rest of the scene
  // draws with (shared kits, the vans, materials' textures used at home). Materials stay: their shader programs are shared and costly to compile.
  const texOf = (m, f) => { for (const k in m) { const v = m[k]; if (v && v.isTexture) f(v); } if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k] && m.uniforms[k].value; if (v && v.isTexture) f(v); } };
  const matsOf = (o) => (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []);
  function freeGPU(t) {
    if (t.vis || T === t || towns[t.key] !== t) return 0;
    const own = new Set(t.objs), keep = new Set([scene.environment, scene.background]), free = new Set();
    for (const o of scene.children) if (!own.has(o)) o.traverse((c) => { if (c.geometry) keep.add(c.geometry); for (const m of matsOf(c)) texOf(m, (x) => keep.add(x)); });
    for (const o of t.objs) o.traverse((c) => { if (c.geometry && !keep.has(c.geometry)) free.add(c.geometry); if (SHADOW_GEO.has(c)) free.add(SHADOW_GEO.get(c)); /* (the coarse shadow copy: js/richtex.js) */ if (c.isInstancedMesh) free.add(c); for (const m of matsOf(c)) texOf(m, (x) => { if (!keep.has(x) && !x.isRenderTargetTexture) free.add(x); }); });
    for (const x of free) x.dispose();
    return free.size;
  }
  function knock(t, door) {
    const j = door.j, W = t.W;
    if (j.owned() && !j.retaken()) { deps.choice(j.name, `Yours, and a client of Eddy & Zn. ${(deps.kroon && deps.kroon(j.id)) || `The ${W.gang} sneak back in every night`}: a <b>remix raid</b> takes the whole day.`, [deps.enterJoint ? 'Naar binnen' : 'Say hello', 'Remix raid', 'Leave'], (i) => { if (i === 0 && deps.enterJoint) { back = { x: door.x, z: door.z + 1.0 }; deps.dismount(); deps.enterJoint({ id: j.id, name: j.name, x: door.x, z: door.z, apply: (R) => lineUp(t, door, R) }); } /* (2026-12-07) into the same building the raid is fought in, on the spot */ else if (i === 0) deps.dialogue([deps.clientLine(j.id) || [j.name, 'Open for business. Your spice, our kitchen.']]); else if (i === 1) { back = { x: door.x, z: door.z + 1.0 }; deps.dismount(); deps.raid(j.id, { apply: (R) => lineUp(t, door, R) }); } }); return; }
    if (!j.open()) { deps.toast(j.name.toUpperCase(), `${W.gang} turf, and not a door you can kick in yet. Take the joints before it first.`, 3.5); return; }
    if (deps.prebuild) setTimeout(() => deps.prebuild(j.id), 60);
    if (deps.raidBlock && deps.raidBlock()) { deps.raid(j.id); return; } // (2026-12-06) not today: the refusal box says why and how to get to tomorrow
    deps.choice('Eddy Jr.', `${j.name}. ${j.retaken() ? `The ${W.gang} took it back.` : `${W.gang} inside.`} Walk in and take it? <small>A raid takes the whole day.</small>`, ['Kick the door in', 'Not now'], (i) => { if (i === 0) { back = { x: door.x, z: door.z + 1.0 }; deps.dismount(); deps.raid(j.id, { apply: (R) => lineUp(t, door, R) }); } });
  }
  // ---- the raid in the street (2026-11-28): the joint's interior is a level that lives somewhere else (js/mission.js). When Eddy
  // kicks the door in, the district is drawn where the level is: every object shifts by one offset so this door sits on the
  // level's front door, the houses the building replaces are hidden, and Eddy steps in without a cut. Looks only: the district's
  // own solids, vans and people stay where they were, and everything goes back when the raid is over (update, wasMission).
  let lined = null;
  function lineUp(t, door, R) {
    if (lined) unline();
    const dx = R.door.x - door.x, dz = R.door.z - (door.z - 0.6), dy = -0.07, bb = new THREE.Box3(), hid = [], sols = [];
    const cx0 = R.x0 - dx + 0.6, cx1 = R.x1 - dx - 0.6, cz0 = R.z0 - dz - 0.5, cz1 = R.z1 - dz, far = deps.low ? 26 : 55, noSh = []; // the level's footprint, in district coordinates
    const hide = (o) => { o.visible = false; hid.push(o); };
    const check = (o, depth) => { if (!o.visible || o.userData.ground) return; bb.setFromObject(o); if (bb.isEmpty()) return;
      if (bb.max.x < cx0 - far || bb.min.x > cx1 + far || bb.max.z < cz0 - far || bb.min.z > cz1 + far) { hide(o); return; } // out of sight from inside: not drawn at all
      if (bb.max.x < cx0 || bb.min.x > cx1 || bb.max.z < cz0 || bb.min.z > cz1) return;
      const big = bb.max.x - bb.min.x > 70 || bb.max.z - bb.min.z > 70;
      if (big && o.children.length && depth < 2) { for (const c of o.children.slice()) check(c, depth + 1); return; }
      if (big && bb.max.y < 0.6) return; // paint and tarmac that run the length of the district: the level's floor lies over them
      hide(o); };
    for (const o of t.objs) check(o, 0);
    if (deps.low) for (const o of t.objs) if (o.visible) o.traverse((c) => { if (c.castShadow) { c.castShadow = false; noSh.push(c); } }); // phones: the district around a raid casts no shadows (they doubled the frame time)
    for (const o of t.objs) { o.position.x += dx; o.position.y += dy; o.position.z += dz; o.updateMatrix(); o.updateMatrixWorld(true); }
    // lamp posts and Amsterdammertjes on the stretch in front of the door keep their collision
    for (const s of t.sols) { if (s.off || s.maxx - s.minx > 1.3 || s.maxz - s.minz > 1.3) continue; const x0 = s.minx + dx, x1 = s.maxx + dx, z0 = s.minz + dz, z1 = s.maxz + dz;
      if (x1 < R.x0 || x0 > R.x1 || z0 < 0.4 || z1 > R.z1 + 4) continue; sols.push(deps.solid(x0, x1, z0, z1)); }
    if (van) { lined = { vanVis: van.visible }; van.visible = false; } else lined = {};
    Object.assign(lined, { t, dx, dy, dz, hid, sols, noSh }); if (deps.shiftCam) deps.shiftCam(dx, dz);
    return { dx, dz };
  }
  function unline() {
    const L = lined; if (!L) return; lined = null;
    for (const o of L.t.objs) { o.position.x -= L.dx; o.position.y -= L.dy; o.position.z -= L.dz; o.updateMatrix(); o.updateMatrixWorld(true); }
    for (const o of L.hid) o.visible = true; for (const c of L.noSh) c.castShadow = true;
    for (const s of L.sols) { const i = deps.solids.indexOf(s); if (i >= 0) deps.solids.splice(i, 1); }
    if (van && L.vanVis !== undefined) van.visible = L.vanVis;
  }
  function placeVan(t) {
    if (!van) { van = deps.makeVan(); scene.add(van); vanSol = deps.solid(0, 0, 0, 0); veh = deps.adoptVan(van, vanSol);
      deps.addInteract({ pos: () => van.position, r: 3.2, enabled: () => !!T && !deps.busy() && !deps.riding(), label: () => `Oofmobiel · get in (the ${T.W.road || 'A10'} ${T.W.polder || T.W.custom ? 'oprit is at the east end' : 'is the way you came in, west: drive out to go home, or stop at Mo\'s halte for elsewhere'})`, act: () => deps.mount(veh) }); } // (2026-11-30) no menu: drive to the oprit to leave
    const x = t.O.x + t.vanAt.x, z = t.O.z + t.vanAt.z; van.position.set(x, 0, z); van.rotation.y = t.vanAt.w ? Math.PI : 0; van.visible = true; // nose east, down the street; in a district town in the first bay, the nose to the way out
    Object.assign(veh.B, { x, z, h: t.vanAt.w ? -Math.PI / 2 : Math.PI / 2, v: 0 });
    Object.assign(vanSol, { minx: x - 2.6, maxx: x + 2.6, minz: z - 1.05, maxz: z + 1.05, off: false });
  }
  // where the snelweg goes from here: home, or any other district the story has opened
  function snelweg() {
    if (!T || deps.busy()) return;
    const aboard = T.job && T.job.aboard && !T.job.done; // with a passenger from the airport there is one way: home
    const dests = [null, ...(aboard ? [] : Object.keys(WIJKEN).filter((k) => k !== T.key && deps.isOpen(k)))];
    const snel = !!deps.snelreis; // (2026-12-07) or let Mo's chauffeur drive (js/snelreis.js, main.js snelreisFrom)
    deps.choice(deps.halte().NAME, `"Had enough of ${T.W.name.replace(' (airport)', '')}? Where to, boss?"`, [...dests.map((k) => (k ? `${WIJKEN[k].name} (${WIJKEN[k].gang})`.replace(' (airport)', ' (airport, A4)') : 'Kipkruidenkwartier (home)')), ...(snel ? ['Snelreis · Nico drives'] : []), 'Stay here'], (i) => { if (i < dests.length) travel(dests[i]); else if (snel && i === dests.length) deps.snelreis(T.key, dests, (d) => travel(d, { jump: true })); });
  }
  function travel(dest, x = {}) { // onto the snelweg in the Oofmobiel: to another district, or home (x.jump: snelreis, no driving)
    if (!T) return;
    if (!x.jump && T.seam && deps.seamless && deps.seamless()) { // (2026-12-09, js/naad.js) no loading card: the destination is set and Eddy drives on out to the stadsroute
      T.dest = dest || 'home'; if (dest && !towns[dest]) setTimeout(() => { if (!towns[dest]) { ghost(dest, true); ghost(dest, false); } }, 60); /* built now, at the halte, not on the afrit */ deps.route(T.seam.x - 30, T.seam.z - 3.5, `${T.W.road || 'A10'} · ${dest ? WIJKEN[dest].name : 'Kipkruidenkwartier'}`);
      deps.toast(dest ? WIJKEN[dest].name.toUpperCase() : 'NAAR HUIS', `Drive on out of ${T.W.name} the way you came in: the stadsroute takes you to the <b>${T.W.road || 'A10'}</b>, and the sat-nav takes it from there.`, 4); return; } const from = T.W.name, J = T.job && T.job.aboard && !T.job.done ? T.job : null;
    deps.fadeTo(() => { quit(); deps.trip({ from, to: dest ? WIJKEN[dest].name : 'Kipkruidenkwartier', theme: dest || (from === 'Schiptagat' ? 'air' : 'lampas'), ...(x.jump ? { jump: true, driver: x.driver } : {}), onDone: (res) => { if (J) { J.done = true; if (J.onHome) J.onHome(res); } else if (dest && res && res.arrived && !res.air) enter(dest, { drive: true, speed: res.speed }); } }); }, 0, x.jump ? null : { kicker: `${T.W.road || 'A10'} · oprit`, title: dest ? WIJKEN[dest].name : 'Kipkruidenkwartier', sub: `from ${from}`, theme: 'snelweg', art: `${T.W.road || 'A10'}|${dest ? WIJKEN[dest].name : 'Kipkruiden'}`, tips: 'drive' });
  }
  let skyline = null;
  function quit() { const t = T; if (!t) return; if (skyline) skyline.visible = false; deps.dismount(); T = null; target = null; back = null; atOprit = false; setVis(t, false); if (t.fig) t.fig.visible = false; if (van) { van.visible = false; vanSol.off = true; } deps.setBounds(null); deps.route(null); deps.goHome(); deps.setArea('KAASLAND · KIPKRUIDENKWARTIER'); deps.snapCam(); }
  const bounds = (t) => ({ x0: t.O.x + t.rect.x0, x1: t.O.x + t.rect.x1, z0: t.O.z + t.rect.z0, z1: t.O.z + t.rect.z1 });
  // arrive in a district (after the afrit). o.target: the joint Eddy came for (its door gets the route arrow)
  function enter(key, o = {}) {
    if (!WIJKEN[key] || T) return false;
    const t = towns[key] || build(key); setVis(t, true); T = t; target = o.target || null; back = null;
    placeVan(t); deps.setBounds(bounds(t)); if (!skyline) { skyline = makeBackdrop(THREE); scene.add(skyline); } skyline.userData.skin(key); skyline.visible = true;
    player.visible = true; player.position.set(van.position.x + 0.4, 0, van.position.z + (t.vanAt.w ? -2.1 : 2.4)); player.rotation.set(0, 0, 0); if (t.footAt) { player.position.set(t.O.x + t.footAt.x, 0, t.O.z + t.footAt.z); player.rotation.y = t.footAt.ry || 0; } // (out on the pavement side)
    const sm = o.seam; // (2026-12-09, js/naad.js) rolled in over the seam: the van carries on exactly where and how it was, the camera is not touched
    if (sm) { van.position.set(sm.x, 0, sm.z); van.rotation.set(0, sm.h - Math.PI / 2, 0); vanSol.off = true; deps.mount(veh); if (deps.riding() === veh) Object.assign(veh.B, { x: sm.x, z: sm.z, h: sm.h, hp: sm.h, v: sm.v || 0, vh: sm.vh ?? sm.h, yr: sm.yr || 0, sa: sm.sa || 0 }); }
    else if (o.drive) { if (t.driveAt) { van.position.set(t.O.x + t.driveAt.x, 0, t.O.z + t.driveAt.z); van.rotation.y = 0; vanSol.off = true; Object.assign(veh.B, { x: van.position.x, z: van.position.z, h: Math.PI / 2 }); } deps.mount(veh); if (deps.riding() === veh) veh.B.v = Math.max(5, Math.min(11, (o.speed || 0) * 0.6)); } // off the afrit, still at the wheel, still rolling (2026-12-09: with some of the speed it came in at)
    if (!sm) deps.snapCam();
    deps.setArea(`KAASLAND · ${t.W.name.toUpperCase()}`);
    const d = target && t.doors.find((q) => q.j.id === target);
    if (d) deps.route(d.x, d.z, d.j.name);
    if (t.W.custom) { // the airport: who is there to fetch, or who has a plane to catch
      const J = t.job = o.job || (deps.airJob && deps.airJob()) || null;
      if (t.luggage) t.luggage.visible = !!(J && J.kind === 'pickup');
      if (J && J.kind === 'pickup') { t.fig = t.fig || deps.makePa(); t.fig.visible = true; t.fig.position.set(t.O.x + AIR.pick.x, 0, t.O.z - 7.6); t.fig.rotation.y = 0; deps.route(t.O.x + AIR.pick.x, t.O.z + AIR.pick.z, 'Aankomst'); }
      else if (J) deps.route(t.O.x + AIR.drop.x, t.O.z + AIR.drop.z, 'Vertrek');
      deps.toast('SCHIPTAGAT', J && J.kind === 'pickup' ? `${J.who} is at <b>Aankomst</b>. Step into the Oofmobiel, drive up the forecourt and stop on the yellow bay.` : J ? `${J.who} has a plane to catch: stop on the blue bay at <b>Vertrek</b>.` : 'Aankomst to pick people up, Vertrek to drop them off. The A4 oprit is at the far end.', 6);
      return true; }
    if (t.W.intro && !d) { deps.toast(t.W.name.toUpperCase(), t.W.intro, 5); if (deps.onEnter) deps.onEnter(t); return true; }
    const wayOut = t.W.road ? `The way back is the way you came in: drive out west onto the <b>${t.W.road}</b> and the sat-nav takes you home (stop at <b>Mo's halte</b> to go somewhere else).` : 'The way back to the A10 is the way you came in: drive out west and the sat-nav takes you home (stop at <b>Mo\'s halte</b> to go somewhere else).';
    deps.toast(t.W.name.toUpperCase(), d ? `${d.j.name} is down the street. Walk or drive there. ${wayOut}` : `${t.W.gang} turf. Every joint has its own door. ${wayOut}`, 5);
    return true;
  }
  // ---- the seam (2026-12-09, js/naad.js): a town is stitched onto the end of its stadsroute. ghost: drawn (and built, the first time)
  // while the van is still on the stadsroute or has just left; seamOf: where the gate meets the first street; leaveSeam: the van rolls
  // out onto the stadsroute, the town stays drawn behind it until it is out of sight (ghost(key, false))
  function ghost(key, on) { if (T && T.key === key) return towns[key]; const W = WIJKEN[key]; if (!W || W.custom || W.polder) return null; const t = towns[key] || (on ? build(key) : null); if (t) setVis(t, on); return t; }
  const seamOf = (key) => { const W = WIJKEN[key]; if (!W || W.custom || W.polder) return null; const O = origin(W); return { x: O.x + XG, z: O.z + SA, h: Math.PI / 2 }; };
  function leaveSeam() { const t = T; if (!t) return null; if (deps.riding() === veh) { const L = veh.locked; veh.locked = null; deps.dismount(); veh.locked = L; } T = null; target = null; back = null; atOprit = false; if (t.fig) t.fig.visible = false; if (van) { van.visible = false; vanSol.off = true; } if (skyline) skyline.visible = false; deps.route(null); const dest = t.dest || null; t.dest = null; return { key: t.key, dest }; }
  function leave(quiet) { if (!T) return; if (quiet) quit(); else deps.fadeTo(quit, 0, { kicker: 'Terug naar huis', title: 'Kipkruidenkwartier', sub: 'Eddy & Zn · the warehouse on the kade', theme: 'home', tips: 'home' }); } // straight home, without the drive
  function update(dt, inMission) {
    if (!T) return;
    if (inMission) { wasMission = true; return; }
    if (wasMission) { // back from a raid: Eddy stands at the door he kicked in, the district around him again
      wasMission = false; unline(); deps.setBounds(bounds(T)); const p = back || { x: van.position.x + 0.4, z: van.position.z + 2.4 }; back = null;
      player.position.set(p.x, 0, p.z); deps.setArea(`KAASLAND · ${T.W.name.toUpperCase()}`); deps.route(null); deps.snapCam();
    }
    // the oprit: stop the Oofmobiel at Mo's halte (js/halte.js; west end of the first street in a district town; east end at Schiptagat and Almere)
    if (T.W.custom) airJob(dt);
    if (skyline) { const r = deps.riding && deps.riding(), p = r && van ? van.position : player.position; skyline.userData.follow(p.x, 0, p.z, scene); }
    if (T.spins) for (const [m, v] of T.spins) m.rotation.z += v * dt;
    if (T.tick) T.tick(dt); if (T.lights) T.lights.tick(); if (T.trams) T.trams.update(dt);
    const near = deps.riding() === veh && (T.seam ? deps.halte().ready() : Math.abs(veh.B.x - (T.O.x + T.oprit.x)) < 3.2 && Math.abs(veh.B.z - (T.O.z + T.oprit.z)) < 3.2); // (2026-12-09) stitched towns: only when the van stops on it (driving on out takes the stadsroute, js/naad.js)
    if (near && !atOprit && !deps.busy()) { atOprit = true; veh.B.v = 0; deps.halte().asked(); snelweg(); } else if (!near) atOprit = false;
  }
  let lineKey = null, lineOut = null; const townNow = () => T;
  const streets = (key) => { const T = key ? towns[key] : townNow(); /* key: a town drawn ahead, not entered yet (js/naad.js ghost) */ if (!T) return null; if (lineKey !== T) { lineKey = T; lineOut = T.lines.map((l, i) => ({ x0: T.O.x + l.x0, x1: T.O.x + l.x1, cx0: T.O.x + (l.cx0 ?? l.x0), cx1: T.O.x + (l.cx1 ?? l.x1), ...(T.trams ? { pass: T.M.tram.tracks.map((q, k) => q - T.M.lanes[k]), free: (a, b) => T.trams.free(i, a, b) } : {}), lanes: l.lanes.map((z) => T.O.z + z), walks: l.walks.map((z) => T.O.z + z), rings: l.rings && l.rings.map((r) => ({ x: T.O.x + r.x, z: T.O.z + r.z })), ring: RING_WIJK, lights: l.lights && { ...l.lights, list: l.lights.list.map((q) => ({ x: T.O.x + q.x, z: T.O.z + q.z })) } })); lineOut.quarter = T.key; if (T.W.polder) lineOut.cap = { cars: 3, folk: 5 }; } return lineOut; }; // (quarter: js/straatleven.js dresses the walkers for it; cap: Almere's one straight road shows the whole pool at once, 6 cars and 12 walkers, ~30k triangles: half of it, and nobody around is the point of Almere)
  // the lanes of the quarter the van drives in, for the arrows on the road (js/rijstrook.js): the long streets, the dwarsstraten between them, the
  // rotondes, and the neck to the stadsroute; the airport and Almere are one road
  const laneNets = {}; function laneNetOf() { if (!T) return null; if (laneNets[T.key]) return laneNets[T.key]; const O = T.O, W = (z) => O.z + z, turn = true;
    if (!T.XS) return (laneNets[T.key] = laneNet(gridLanes(T.lines.map((l) => ({ x0: O.x + l.x0, x1: O.x + l.x1, z: l.lanes.map(W) })), [], 1, 1)));
    const XS = T.XS, M = T.M, { SZ, RW, DW } = M, rings = (T.lines[0].rings || []).map((r) => r.x), L = gridLanes(T.lines.map((l) => ({ x0: O.x + XS[0] - (l === T.lines[0] ? 5 : 1), x1: O.x + XS[XS.length - 1] + 1, z: l.lanes.map(W), rings: l.rings && l.rings.map((r) => ({ x: O.x + r.x, z: W(r.z) })) })),
      SZ.slice(0, -1).flatMap((zs, i) => XS.map((X) => ({ x: O.x + X, z0: W(zs + (i === 0 && rings.includes(X) ? 8.5 : RW + 1)), z1: W(SZ[i + 1] + M.bay - 1.5), o: DW / 2 }))), RING_R.wijk, 9.5);
    if (M.tram) for (const l of L) l.reach = 17; // (a turn to the left goes over the tram bed)
    const [lw, le] = M.lanes; L.push({ p: [[O.x + XG, W(SA + 1.9)], [O.x - 26, W(SA + 1.9)], [O.x - 9, W(SA + le)], [O.x - 5, W(SA + le)]], turn }, { p: [[O.x - 5, W(SA + lw)], [O.x - 9, W(SA + lw)], [O.x - 26, W(SA - 1.9)], [O.x + XG, W(SA - 1.9)]], turn });
    return (laneNets[T.key] = laneNet(L)); }
  const lanePath = (van, rt) => { const n = laneNetOf(); return n ? n.path(van, [[rt.x, rt.z]], 5, 80) : null; };
  const debugRaid = (i = 0) => { const door = T && T.doors[i]; if (!door) return false; back = { x: door.x, z: door.z + 1.0 }; deps.dismount(); deps.raid(door.j.id, { apply: (R) => lineUp(T, door, R) }); return door.j.id; }; // tests: kick door i in without the choice box
  return { lanePath, laneNetOf, ghost, seamOf, leaveSeam, XG, debugRaid, freeGPU, drop, trim, enter, leave, travel, snelweg, streets, update, AIR, WIJKEN, get XS() { return T && T.XS ? T.XS : XS; }, get SZ() { return gridOf(T && T.key).SZ; }, vehicle: () => veh, get active() { return !!T; }, get town() { return T; }, towns, origin: (key) => origin(WIJKEN[key]) };
}
