// Het stadsplan (Tristan 2026-12-07: "harmonize the districts and the overall map ... zoom in on the map to see the districts
// and its streets ... should represent whatever is in there. So also the shapes of the roads"). The real street plan of every
// quarter you can walk in, as plain numbers in its own metres, and where it lies on the Map of Kaasland. The map painter
// (js/kaasaerial.js), the map itself (js/kaasmap.js) and the drivable road network (js/ringweg.js) all read it, so what the map
// shows is what is built.
//   - the district towns (js/wijk.js build): three long streets (z 0, 46, 92) of 8 m, a dwarsstraat every 76 m, the plein in the
//     second block of the first strip, house rows 9 m deep. A town is as long as its joints need (blocksOf). Oude Kaaswijk's streets
//     are 17 m wide, with a tram line down the middle (gridOf).
//   - Eddy's own quarter (js/main.js, js/roam.js): the Kruidenstraat with the warehouse, the Kipkruidengracht and the far quay,
//     the Komijnstraat one block north, five dwarsstraten.
// The measurements of a town's streets (gridOf) are shared with js/wijk.js since 2026-12-25; the rest of these numbers are copied
// from the builders. Dev check: the plattegrond of a built town drawn over townPlan() must line up.
import { HOF } from './haags.js'; // Het Binnenhof, on the north side of Den Kaas's first street
import { IS_PHONE } from './mobile.js';

export const TS = 2; // metres per map unit inside a quarter: a 316 m town is 158 map units long
const HD = 4.5, STEP = 76, GAP = 13;
// the streets of a town, in metres from the middle of the street (z grows southwards). SZ: the long streets, RW: half the road, PV: the
// pavement, HZ: the middle of the house rows, DW: half a dwarsstraat, bay: the lanes start here (the parking bays lie north of it),
// mid: the line between the two lanes, lanes: the middle of the lane west and of the lane east
const GRID = { SZ: [0, 46, 92], RW: 4, PV: 2.5, HZ: 11, DW: 3, bay: -2, mid: 1, lanes: [-0.5, 2.5], tram: null };
// (2026-12-25, Tristan: "in Centrum make the lanes bigger and also make room for the middle line where trams drive") Oude Kaaswijk: lanes
// of 4.2 m instead of 3, and between them a bed of 6.4 m with two tracks (js/tram.js). bed: its edges, tracks: the line west and the line east
const GRIDS = {
  haag: { SZ: [0, 56, 112], RW: 8.5, PV: 3, HZ: 16, DW: 3.8, bay: -6.4, mid: 1, lanes: [-4.3, 6.35], tram: { bed: [-2.2, 4.2], tracks: [-0.6, 2.6] } }, // Den Kaas (js/denkaas.js): lanes with trams, as in Oude Kaaswijk
  lampas: { SZ: [0, 56, 112], RW: 8.5, PV: 3, HZ: 16, DW: 3.8, bay: -6.4, mid: 1, lanes: [-4.3, 6.35], tram: { bed: [-2.2, 4.2], tracks: [-0.6, 2.6] } } };
export const gridOf = (key) => GRIDS[key] ? { ...GRID, ...GRIDS[key] } : GRID;
// the joints of each district, in the order js/main.js hands them to the town builder (LAMPAS, NOSH, ABD + the finale, PARA)
export const TOWN_JOINTS = {
  lampas: [['Frietwijk', 'frietwijk'], ['Sauzenbuurt', 'sauzenbuurt'], ['Knoflooksteeg', 'knoflooksteeg'], ['Mayonaisemarkt', 'mayonaisemarkt'], ['Loempialaan', 'loempialaan'], ['Halve Kip Plein', 'halvekipplein'], ['Bitterbalbuurt', 'bitterbalbuurt'], ['Pindasausplein', 'pindasausplein']],
  nosh: [['Joppiehaven', 'joppiehaven'], ['Frikandelhaven', 'frikandelhaven'], ['Havermelkhaven', 'havermelkhaven'], ['Kombucha-kwartier', 'kombuchakwartier'], ['Gembergracht', 'gembergracht'], ['Avocado-akkers', 'avocadoakkers'], ['Glutenvrije Gaarde', 'glutenvrijegaarde'], ['Quinoaplantage', 'quinoaplantage'], ['Oat-oase', 'oatoase'], ['Speltpolder', 'speltpolder']],
  docks: [['Komijnkade', 'komijnkade'], ["Kaneelsilo's", 'kaneelsilos'], ['Paprikapakhuis', 'paprikapakhuis'], ['Kruidnagelkade', 'kruidnagelkade'], ['Peperhaven', 'peperhaven'], ['Kurkumaloods', 'kurkumaloods'], ['Saffraanpier', 'saffraanpier'], ['Nootmuskade', 'nootmuskade'], ['Smokkelsloot', 'smokkelsloot'], ['Containerchaos', 'containerchaos'], ['Kardemomdok', 'kardemomdok'], ['De Gouden Molen', 'goudenmolen']],
  sand: [['Couscouskade', 'couscouskade'], ["Za'atarmarkt", 'zaatarmarkt'], ['Sumaksteeg', 'sumaksteeg'], ['Harissahof', 'harissahof'], ['Dadelplein', 'dadelplein'], ['Kasbah al Gara', 'kasbahalgara']],
  pijp: [],
  haag: [['Het Achterkamertje', 'achterkamertje'], ['De Droge Green', 'drogegreen'], ['De Gouden Graat', 'goudengraat'], ['De Zoute Kakker', 'zoutekakker'], ['Casino De Pier', 'casinodepier'], ['De Witte Boord', 'witteboord']], // Den Kaas, down the A4
};
// (2026-12-27) a town with a seaside (js/kaasveningen.js builds it, in place of the last row of houses). wall: the boulevard wall, gaps: the ways
// through it, sea: where the sand stops, end: how far south Eddy can walk. pier: its planks from the wall on, deck: the head of the pier round the
// casino, doors: joints that don't stand in a street (a door faces south like every other; w: how wide the building is in town),
// street: a joint that belongs in one particular street (0-2), wheel: the hub of the Ferris wheel, cart: the herring cart
export const KUST = { haag: { wall: 124.6, sea: 172, end: 213.5, gaps: [20, 66, 122, 226, 280], pier: { x: 178, w: 10 }, deck: { x0: 150, x1: 206, z0: 172, z1: 214 }, wheel: { x: 215, z: 190 }, cart: { x: 131, z: 128 },
  doors: { zoutekakker: { x: 72, z: 160, w: 22 }, casinodepier: { x: 178, z: 200, w: 28 } }, street: { goudengraat: 2 } } };
// where each quarter lies on the map: the map position of its own (0, 0). For a town that is the west end of its first street
// (where the afrit comes in); for home it is the kerb in front of the warehouse.
export const AT = { home: [300, 600], lampas: [524, 345], nosh: [430, 150], docks: [850, 552], sand: [150, 440], pijp: [500, 606], haag: [150, 1062], bazaar: [-135, 88] }; // (haag: off the painted picture, js/kaasmap.js draws it as vectors like Almere)
export const STYLE = { home: 'start', lampas: 'lampas', nosh: 'nosh', docks: 'abd', sand: 'para', pijp: 'pijp', haag: 'haag', bazaar: 'para' };
export const NAMES = { home: 'Kipkruidenkwartier', lampas: 'Oude Kaaswijk', nosh: 'Hipsterheuvel', docks: 'De Duistere Dokken', sand: 'De Zandwijk', pijp: 'De Peperpijp', haag: 'Den Kaas', bazaar: 'De Bazaar' };
export const toMap = (key, x, z) => [AT[key][0] + x / TS, AT[key][1] + z / TS];
export const blocksOf = (key, low = IS_PHONE) => Math.max(low ? 3 : 4, Math.ceil(((TOWN_JOINTS[key] || []).length + 1) / 3));

const cut = (a, b, half, at) => { let out = [[a, b]]; for (const X of at) out = out.flatMap(([p, q]) => (X + half <= p || X - half >= q ? [[p, q]] : [[p, X - half], [X + half, q]])); return out.filter(([p, q]) => q - p > 2); };
const R = (x0, x1, z0, z1, o = {}) => ({ x0, x1, z0, z1, ...o });

// a district town, as js/wijk.js builds it. All rectangles are { x0, x1, z0, z1 } in metres, x east, z south.
const planCache = {};
export function townPlan(key, low = IS_PHONE) {
  const ck = key + (low ? 'L' : ''); if (planCache[ck]) return planCache[ck];
  const { SZ, RW, PV, HZ, DW, tram } = gridOf(key), nB = blocksOf(key, low), XS = Array.from({ length: nB + 1 }, (q, i) => i * STEP), XE = XS[nB], X0 = -6, X1 = XE + 6, ZN = SZ[SZ.length - 1];
  const BLK = XS.slice(1).map((x, i) => [XS[i] + 6, x - 6]), ROT = XS.slice(1, -1), RING = tram ? [] : ROT.filter((X, i) => i % 2 === 0), isPlein = (si, bi) => si === 0 && bi === 1;
  const roads = [...SZ.map((zs, i) => R(X0, X1, zs - RW, zs + RW, { main: i === 0, name: ['Lange straat', 'Middenstraat', 'Achterstraat'][i] }))];
  for (let si = 0; si < SZ.length - 1; si++) for (const X of XS) roads.push(R(X - DW, X + DW, SZ[si] + RW, SZ[si + 1] - RW, { cross: true }));
  const rows = [], gardens = [], jrows = [];
  const north = cut(X0, X1, GAP, ROT), pm = (BLK[1][0] + BLK[1][1]) / 2, storeSeg = key === 'lampas' ? north.find(([a, b]) => a < pm && b > pm) : null; // De Kaaskorf faces the plein (js/kaaskorf.js)
  for (const [a, b] of north) { rows.push(R(a, b, -HZ - HD, -HZ + HD, { store: storeSeg && a === storeSeg[0] ? 'De Kaaskorf' : null, ...(key === 'haag' && a > 80 && b < 145 ? { hof: true } : {}) })); if (!(storeSeg && a === storeSeg[0])) jrows.push([a, b, -HZ]); }
  for (let si = 0; si < SZ.length - 1; si++) BLK.forEach(([a, b], bi) => { if (isPlein(si, bi)) return;
    const ta = si === 0 && ROT.includes(XS[bi]) ? 3 : 0, tb = si === 0 && ROT.includes(XS[bi + 1]) ? 3 : 0;
    rows.push(R(a + ta, b - tb, SZ[si] + HZ - HD, SZ[si] + HZ + HD), R(a, b, SZ[si + 1] - HZ - HD, SZ[si + 1] - HZ + HD)); jrows.push([a, b, SZ[si + 1] - HZ]);
    gardens.push(R(a, b, SZ[si] + HZ + HD, SZ[si + 1] - HZ - HD)); });
  const KU = KUST[key]; if (!KU) rows.push(R(X0, X1, ZN + HZ - HD, ZN + HZ + HD));
  jrows.sort((p, q) => (p[0] + Math.max(0, p[2]) * 0.9) - (q[0] + Math.max(0, q[2]) * 0.9));
  return (planCache[ck] = { key, nB, XS, XE, SZ, HZ, roads, rows, gardens, jrows, tram: tram && SZ.map((zs) => ({ x0: 12, x1: XE - 12, z: tram.tracks.map((q) => zs + q) })), DW, RW, plein: R(BLK[1][0], BLK[1][1], SZ[0] + RW + PV, SZ[1] - RW - PV), rings: RING.map((X) => ({ x: X, z: 0 })),
    lights: (tram ? SZ : [SZ[1]]).flatMap((z) => ROT.map((X) => ({ x: X, z }))), rot: ROT, gate: { x: X0, z: 0 }, oprit: { x: -2.6, z: -1.6 }, east: { x: X1, z: 0 }, hof: key === 'haag' ? HOF : null, box: R(X0, X1, key === 'haag' ? HOF.back - 1 : -HZ - HD, KU ? KU.deck.z1 : ZN + HZ + HD), coast: KU || null, style: STYLE[key], name: NAMES[key] });
}
// where each joint's door is: one row of shops per joint, spread over the rows from the afrit on, its door where the level's
// front door is (js/wijk.js). size(id) -> { W, sx } is the joint's own width and door offset; without it the door is mid-row.
export function townDoors(key, size = () => null, low = IS_PHONE) {
  const P = townPlan(key, low), KU = KUST[key] || { doors: {}, street: {} }, jl = (TOWN_JOINTS[key] || []).filter(([, id]) => !KU.doors[id]).sort((a, b) => (KU.street[b[1]] != null) - (KU.street[a[1]] != null)), free = P.jrows.slice(P.jrows.length > jl.length ? 1 : 0).map((r) => ({ r, used: false })), out = [];
  for (const [name, id] of TOWN_JOINTS[key] || []) if (KU.doors[id]) out.push({ name, id, x: KU.doors[id].x, z: KU.doors[id].z, row: null });
  jl.forEach(([name, id], n) => { const S = size(id) || { W: 30, sx: 15 }, want = Math.floor(n * free.length / Math.max(1, jl.length)), st = KU.street[id], ok = (f) => f && !f.used && f.r[1] - f.r[0] >= S.W && (st == null || f.r[2] === P.SZ[st] - P.HZ);
    let f = null; for (let d = 0; d < free.length && !f; d++) f = ok(free[want + d]) ? free[want + d] : ok(free[want - d]) ? free[want - d] : null;
    if (!f) f = free.find((q) => !q.used) || free[n % free.length]; f.used = true;
    const [a, b, zc] = f.r, slack = b - a - S.W; let r0 = a + slack / 2; if (r0 - a < 5) r0 = a;
    out.push({ name, id, x: Math.max(a + 1, Math.min(b - 1, r0 + S.sx)), z: zc + HD + 0.6, row: f.r }); });
  return out;
}

// Eddy's quarter (js/main.js: RC 1.6, the canal at CZ 16.6, the far fronts at 25.6; js/roam.js: CHUNKS, BZ, CROSS, KRING)
const CROSS = [-330, -224, -104, 104, 210], HX0 = -345, HX1 = 226;
export const HOME_PLAN = (() => {
  const roads = [R(HX0, HX1, -3.4, 6.6, { main: true, name: 'Kruidenstraat' }), R(HX0, HX1, -60.5, -50, { name: 'Komijnstraat' }), ...CROSS.map((x) => R(x - 4, x + 4, -50, -3.4, { cross: true }))];
  const rows = [], gardens = [];
  for (const [a, b] of cut(HX0, HX1, 8, CROSS)) { // between the dwarsstraten: the kade row, its gardens, the Komijnstraat's own row behind the wall
    for (const [p, q] of cut(a, b, 0, []).flatMap(([p, q]) => (p < -14 && q > 9.5 ? [[p, -14], [9.5, q]] : [[p, q]]))) rows.push(R(p, q, -15.5, -6.5));
    gardens.push(R(a, b, -47.5, -15.5)); }
  for (const [a, b] of cut(HX0, HX1, 13.5, [-224, 104])) rows.push(R(a, b, -69.5, -60.5)); // north of the Komijnstraat, open at its two rotondes
  rows.push(R(HX0, HX1, 25.6, 33.6, { far: true })); // across the canal: the Kipkruidenkade
  return { key: 'home', roads, rows, gardens, water: [R(HX0, HX1, 12.85, 20.35, { name: 'Kipkruidengracht' })], bridges: [R(11.5, 16.5, 12.4, 20.8), R(56.2, 59.8, 12.4, 20.8)],
    quay: [R(HX0, HX1, 6.6, 12.85), R(HX0, HX1, 20.35, 25.6)], warehouse: R(-14, 1, -21, -7), parking: R(1.15, 9.5, -7, -3.4), rings: [{ x: -224, z: -54 }, { x: 104, z: -54 }],
    buurten: [{ name: 'Uitjesbuurt', id: 'uitjesbuurt', x: -280, z: -5.6 }, { name: 'Spekbuurt', id: 'spekbuurt', x: -160, z: -5.6 }, { name: 'Kroketkade', id: 'kroketkade', x: 160, z: -5.6 }],
    gate: { x: HX1, z: 1.6 }, pin: { x: -6.5, z: -14 }, box: R(HX0, HX1, -69.5, 33.6), style: 'start', name: NAMES.home };
})();
// De Bazaar in Beverkaas (js/bazaar.js): one street with the car parks and the market hall on its north side
export const BAZAAR_PLAN = { key: 'bazaar', roads: [R(-6, 152, -4, 4, { main: true, name: 'Montageweg' })], rows: [], gardens: [], gate: { x: -6, z: 0 }, hall: R(34, 130, -66, -13), box: R(-6, 152, -68, 26), style: STYLE.bazaar, name: NAMES.bazaar };
export const planOf = (key, low) => (key === 'home' ? HOME_PLAN : key === 'bazaar' ? BAZAAR_PLAN : townPlan(key, low));
export const QUARTERS = ['home', 'lampas', 'nosh', 'docks', 'sand', 'pijp'];
// the quarter's bounding box on the map: [x0, y0, x1, y1] in map units
export const mapBox = (key, low) => { const b = planOf(key, low).box, [x0, y0] = toMap(key, b.x0, b.z0), [x1, y1] = toMap(key, b.x1, b.z1); return [x0, y0, x1, y1]; };
