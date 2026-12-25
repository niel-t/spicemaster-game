// The geography of Kaasland, for the Map of Kaasland (kaasmap.js), its painter (kaasaerial.js) and the roads you drive (ringweg.js).
// A Dutch river city laid out from scratch, in a 1200x800 map space (north is up):
//   - De Kaas, a river across the top third, widening east into the Kaasbaai with the windmill island
//   - Oude Kaaswijk (Act 1, Lampas): a half-ring of canals around the old centre on the south bank
//   - Kipkruidenkwartier (home): the 19th-century grid south-west of the canal ring
//   - Hipsterheuvel (Act 2, Noshgey Kariot): villas and gardens on the north bank, farmland further east
//   - De Duistere Dokken (Act 3, Abdavissies): harbour basins, sheds and container yards in the south-east
//   - De Zandwijk (Paravim): a walled desert quarter west of the old centre, Ras al Gara's turf
// (2026-12-07) Harmonised with the game: every quarter you can walk in lies on the map with its real streets (js/stadsplan.js),
// the A10 has one exit per quarter with room for its ramps, and from each exit a stadsroute (an 80 km/u road) runs to the
// quarter's gate. The painter draws exactly these; js/ringweg.js builds them in 3D.
import { AT, TS, QUARTERS, HOME_PLAN, planOf, townPlan, townDoors, toMap, mapBox, TOWN_JOINTS, NAMES } from './stadsplan.js';

export const W = 1200, H = 800, M_PER_UNIT = 3; // the scale of the roads you drive (js/ringweg.js); inside a quarter it is TS (js/stadsplan.js)
export const C0 = [600, 318]; // the old centre, on the south bank
const rad = (a) => a * Math.PI / 180;
export const polar = (a, r) => [C0[0] + r * Math.cos(rad(a)), C0[1] + r * Math.sin(rad(a))];
export function arc(a0, a1, r, step = 4) { const pts = [], s = a0 < a1 ? step : -step; for (let a = a0; s > 0 ? a <= a1 + 1e-6 : a >= a1 - 1e-6; a += s) pts.push(polar(a, r)); return pts; }

export const NORTH_BANK = [[-20, 232], [150, 240], [300, 228], [450, 238], [600, 250], [750, 240], [850, 222], [920, 186], [1000, 166], [1100, 158], [1220, 150]];
export const SOUTH_BANK = [[-20, 300], [150, 308], [300, 300], [450, 310], [600, 318], [750, 312], [850, 306], [920, 312], [1000, 300], [1100, 296], [1220, 300]];
export const RIVER = [...NORTH_BANK, ...SOUTH_BANK.slice().reverse()];
export const ISLAND = { cx: 1010, cy: 232, rx: 38, ry: 20 };
export const CANALS = [128, 166, 204, 242]; // canal rings of the old town (radius from C0), named in kaasmap; the real Oude Kaaswijk lies inside the first
export const CANAL_NAMES = ['Zoutgracht', 'Pepergracht', 'Saffraangracht', 'Kaneelsingel'];
export const BASINS = [[915, 290, 30, 120], [1012, 290, 28, 230], [1108, 290, 26, 130]]; // harbour basins [x, y, w, h]
export const MARINA = [35, 200, 60, 45];
export const SLOOT = [[705, 722], [760, 692], [805, 668], [850, 652], [905, 646], [960, 652]]; // the smugglers' canal
export const YARDS = [[900, 662, 90, 50], [1050, 560, 120, 60], [1060, 740, 110, 50], [940, 450, 60, 70]]; // container yards
export const SILOS = [1160, 340];
export const RING_R = 274; // the Ringweg around the canal ring

const blob = (cx, cy, rx, ry, seed) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, k = 1 + 0.1 * Math.sin(3 * a + seed) + 0.06 * Math.sin(7 * a + seed * 2); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
export const PARKS = [
  ['Granolabos', blob(290, 95, 90, 46, 1), true], ['Kaaspark', blob(530, 748, 46, 26, 2), true], ['Kipkruidenpark', blob(336, 754, 40, 22, 3), true], ['Dadeloase', blob(104, 404, 22, 14, 6), true],
  ['Hofje van Freddy Sr.', blob(238, 652, 15, 10, 4), false], ['Oosterpark', blob(760, 105, 40, 26, 5), true],
];
export const FIELDS = [[890, -10], [1220, -10], [1220, 150], [1100, 158], [1000, 166], [920, 186], [890, 190]]; // Speltpolder farmland

const ring = (a) => polar(a, RING_R);
export const REGIONS = {
  nosh: [[-20, -20], [1220, -20], ...NORTH_BANK.slice().reverse()],
  lampas: arc(0, 180, 262, 6),
  para: [[-20, 300], ...SOUTH_BANK.filter(([x]) => x > 0 && x < 338), [338, 305], [332, 420], [305, 535], [-20, 550]],
  start: [[-20, 550], [305, 535], [332, 420], [338, 305], ...arc(180, 80, 262, 6), [700, 610], [700, 820], [-20, 820]],
  abd: [[862, 318], ...SOUTH_BANK.filter(([x]) => x > 862), [1220, 820], [700, 820], [700, 610], ...arc(80, 0, 262, 6)],
};

// ---- the quarters (js/stadsplan.js): where each one lies, and the places in it at their real doors
export { QUARTERS, AT as QUARTER_AT, TS, planOf, mapBox, toMap as quarterToMap };
export const inQuarter = (x, y, m = 2) => QUARTERS.find((k) => { const [x0, y0, x1, y1] = mapBox(k); return x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m; }) || null;
export const HOME = toMap('home', HOME_PLAN.pin.x, HOME_PLAN.pin.z); // the Eddy & Zn warehouse
export const GRACHT = { name: 'Kipkruidengracht', pts: [toMap('home', -330, 16.6), toMap('home', -40, 16.6)] };
export const PIJP = { poly: (([x0, y0, x1, y1]) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]])(mapBox('pijp')), label: [576, 674] };
// every territory's pin: its own door in its quarter. De Gouden Molen keeps its island (its door is in the docks all the same).
export const PLACES = {}, PARA_PLACES = {};
export function setPlaces(size) { // size(id) -> { W, sx }: js/main.js hands in the joints' real widths, so the pins sit on the real doors
  for (const b of HOME_PLAN.buurten) PLACES[b.name] = toMap('home', b.x, b.z);
  for (const key of Object.keys(TOWN_JOINTS)) for (const d of townDoors(key, size)) (key === 'sand' ? PARA_PLACES : PLACES)[d.name] = toMap(key, d.x, d.z);
  PLACES['De Gouden Molen'] = [ISLAND.cx, ISLAND.cy];
}
setPlaces();
// Schiptagat, the airport outside the ring in the south-west, on the A4 (Freddy Sr. flies back from Costa del Kaas here, js/freddy.js)
// Eddy's villa off the A9 (2026-12-24): afrit 3 Badkaasdorp, the house beside the slip road (pin: on the map once bought)
export const VILLA = { pin: [118, 721], afrit: 3, name: 'Hoekhuis Badkaasdorp' };
export const AIRPORT = { x: 96, y: 740, w: 112, h: 58, pin: [150, 754] };
export const ACT_AT = { start: [270, 636], lampas: [600, 432], nosh: [508, 226], abd: [945, 636], para: [226, 520] }; // each district's name sits under its own quarter
// De Zandwijk: the Paravim came from the desert and took the west quay. Six missions (main.js PARA), open after Act 2.
export const KASBAH = { cx: 78, cy: 340, s: 34 }; // Ras al Gara's fortress
export const SOUK = [[150, 380], [178, 392], [205, 402], [232, 410], [262, 414]];

// ---- the snelwegen, after Amsterdam's: the A10 ring round the whole city and the motorways that leave it.
// shield: where the number sits. The A4 leaves in the south-west for Schiptagat, the A1 in the east for Almere (the A6).
export const HIGHWAYS = [
  { id: 'A10', ring: true, pts: [[120, 118], [330, 48], [620, 30], [900, 40], [1120, 96], [1190, 220], [1192, 470], [1130, 640], [990, 722], [820, 742], [700, 706], [600, 692], [470, 692], [380, 702], [300, 716], [190, 720], [70, 676], [30, 560], [24, 400], [40, 240]], shields: [[500, 37], [1192, 345], [880, 734], [27, 400]] },
  { id: 'A8', pts: [[620, 30], [632, 8], [640, -30]], shields: [[658, 14]] },
  { id: 'A1', pts: [[1192, 470], [1206, 500], [1240, 520]], shields: [[1178, 512]] },
  { id: 'A2', pts: [[955, 726], [962, 775], [968, 830]], shields: [[984, 772]] },
  { id: 'A4', pts: [[222, 719], [230, 756], [240, 830]], shields: [[250, 770]] },
  { id: 'A5', pts: [[32, 320], [8, 312], [-30, 300]], shields: [[24, 292]] },
  // the A9 (2026-12-24, Tristan: "when Eddy buys his house it's right next to the highway A9, like you take the exit and the house
  // is there"): off the A4 at Knooppunt Badkaasdorp just south of the ring, west between the ring and Schiptagat towards Haarkaas.
  // Afrit 3 Badkaasdorp drops you at the door of Eddy's villa (VILLA below, js/woning.js 'villa', the drive in js/rit.js ROUTES.villa).
  { id: 'A9', pts: [[227, 742], [180, 734], [130, 728], [80, 716], [20, 694]], shields: [[168, 748]] },
  // the A6 (2026-11-28): off the A1 just past the city, over De Lange Polderbrug across the IJmeer to Almere (js/blokaas.js)
  { id: 'A6', pts: [[1214, 506], [1250, 470], [1286, 430], [1318, 392], [1352, 360]], shields: [[1262, 432]], bridge: [[1222, 498], [1300, 414]] },
];

// ---- The A10 ring controls the drive (2026-12-06, Tristan: "make the ring control the locations where you need to drive off").
// Every exit sits at a point on the A10 polyline: numbered afritten and the knooppunten where a motorway leaves. Exits are
// at least ~140 map units apart and away from the sharp corners, so each has room for its ramps and its viaduct.
const A10 = HIGHWAYS[0].pts, A10_CUM = [0]; for (let i = 1; i <= A10.length; i++) { const p = A10[i - 1], q = A10[i % A10.length]; A10_CUM.push(A10_CUM[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
export const RING_LEN = A10_CUM[A10.length]; // map units round the ring
export function ringAt(sv) { sv = ((sv % RING_LEN) + RING_LEN) % RING_LEN; let i = 1; while (A10_CUM[i] < sv) i++; const p = A10[i - 1], q = A10[i % A10.length], f = (sv - A10_CUM[i - 1]) / (A10_CUM[i] - A10_CUM[i - 1]); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; }
export function ringS(x, y) { let best = 1e9, bs = 0; for (let i = 1; i <= A10.length; i++) { const p = A10[i - 1], q = A10[i % A10.length], dx = q[0] - p[0], dy = q[1] - p[1], ll = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / ll)), d = (p[0] + dx * t - x) ** 2 + (p[1] + dy * t - y) ** 2; if (d < best) { best = d; bs = A10_CUM[i - 1] + t * Math.sqrt(ll); } } return bs; }
const gate = (key) => { const P = planOf(key), g = toMap(key, P.gate.x, P.gate.z); return g; };
// buiten: the S-road also runs on outside the ring, to there (js/ringweg.js, js/rit.js leaveBy).
// kind 'S': an afrit with its stadsroute (road: the 80 km/u road from the ring to the quarter's gate, in map units; the gate is
// where the quarter's first street begins); 'K': a knooppunt (hw: the motorway that leaves). dest: the trips that leave here.
export const RING_EXITS = [
  { id: 'S101', kind: 'S', name: 'Hipsterheuvel', to: NAMES.nosh, dest: ['nosh'], at: [420, 42], street: 'Granolalaan', road: [[420, 92], [414, 128], gate('nosh')] },
  { id: 'Kp. Kaasplein', kind: 'K', hw: 'A8', name: 'Knooppunt Kaasplein', at: [620, 30] },
  { id: 'S102', kind: 'S', name: 'Speltpolder', at: [900, 40] },
  { id: 'Kp. Watergraafskaas', kind: 'K', hw: 'A1', name: 'Knooppunt Watergraafskaas', at: [1192, 470], dest: ['almere'] },
  { id: 'Kp. Amstelkaas', kind: 'K', hw: 'A2', name: 'Knooppunt Amstelkaas', at: [955, 726] },
  { id: 'S106', kind: 'S', name: 'Dokken', to: NAMES.docks, dest: ['docks'], at: [800, 736], street: 'Dokweg', road: [[800, 690], [806, 630], [820, 582], gate('docks')] },
  { id: 'S108', kind: 'S', name: 'Centrum', to: NAMES.lampas, dest: ['lampas'], at: [655, 700], street: 'Mayolaan', buiten: 'Badkaasdorp', road: [[648, 650], [612, 602], [600, 560], [600, 474], [562, 442], [508, 406], [499, 366], gate('lampas')] },
  { id: 'S109', kind: 'S', name: 'Kaas-Zuid', to: NAMES.pijp, dest: ['pijp'], at: [505, 692], street: 'Kuiplaan', buiten: 'Badkaasdorp', road: [[492, 668], [474, 645], [474, 620], gate('pijp')] },
  { id: 'S110', kind: 'S', name: 'Kipkruidenkwartier', to: NAMES.home, dest: ['home'], home: true, at: [365, 704], street: 'Eddylaan', road: [[378, 668], [410, 642], [426, 616], gate('home')] },
  { id: 'Kp. De Nieuwe Kaas', kind: 'K', hw: 'A4', name: 'Knooppunt De Nieuwe Kaas', at: [222, 719], dest: ['air', 'villa'] },
  { id: 'S113', kind: 'S', name: 'Zandwijk', to: NAMES.sand, dest: ['sand'], at: [27, 470], street: 'Duinlaan', road: [[72, 468], [116, 452], gate('sand')] },
  { id: 'Kp. Westpoort', kind: 'K', hw: 'A5', name: 'Knooppunt Westpoort', at: [32, 320] },
].map((e) => ({ ...e, s: ringS(e.at[0], e.at[1]) })).map((e) => ({ ...e, at: ringAt(e.s) })).sort((a, b) => a.s - b.s);
export const HOME_EXIT = RING_EXITS.find((e) => e.home);
export const exitFor = (key) => RING_EXITS.find((e) => e.dest && e.dest.includes(key)) || RING_EXITS.find((e) => e.id === 'S108');
const plen = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
// the way round the ring from one quarter's exit to another's: the shorter direction, the distance, and the exits passed on the way
export function ringTrip(key, from = 'home') {
  const to = exitFor(key), fe = exitFor(from), a = fe.s, cw = ((to.s - a) % RING_LEN + RING_LEN) % RING_LEN, ccw = RING_LEN - cw, dir = cw <= ccw ? 1 : -1, d = Math.min(cw, ccw);
  const off = (e) => (dir > 0 ? (e.s - a + RING_LEN) % RING_LEN : (a - e.s + RING_LEN) % RING_LEN);
  const passed = RING_EXITS.filter((e) => e !== to && e !== fe && off(e) < d).sort((p, q) => off(p) - off(q));
  const pts = []; for (let k = 0; k <= d; k += 6) pts.push(ringAt(a + dir * k)); pts.push(ringAt(a + dir * d));
  return { exit: to, from: fe, dir, km: d * M_PER_UNIT / 1000, units: d, roadUnits: (fe.road ? plen([fe.at, ...fe.road]) : 0) + (to.road ? plen([to.at, ...to.road]) : 0), passed, pts, toward: (passed[0] || to) };
}

// ---- what stands beside the ring and the stadsroutes (2026-12-07, Tristan: "get inspiration from the amsterdam ring buildings
// and put some of them next to the highway like it is in real life ... do the same with the S roads and mark them on the map").
// Kaasland's own versions of what you see from the A10 and the S-routes. at: map position; kind: how js/ringweg.js builds it.
export const SIGHTS = [
  { id: 'arena', name: 'Kaas ArenA', real: 'Johan Cruijff ArenA', kind: 'stadium', at: [905, 776], near: 'A10 / A2' },
  { id: 'dome', name: 'Kaasdome', real: 'Ziggo Dome', kind: 'dome', at: [1010, 760], near: 'A10 / A2' },
  { id: 'kai', name: 'De KAI', real: 'RAI', kind: 'hall', at: [615, 722], near: 'A10 · S109' },
  { id: 'zuidkaas', name: 'De Zuidkaas', real: 'Zuidas', kind: 'towers', at: [438, 722], near: 'A10 · S110' },
  { id: 'schoen', name: 'Het Strijkijzer', real: 'ING House', kind: 'shoe', at: [285, 744], near: 'A10 · A4' },
  { id: 'rembrandt', name: 'Rembrandkaastoren', real: 'Rembrandttoren', kind: 'tower', at: [742, 676], near: 'A10 · S108' },
  { id: 'hemweg', name: 'Centrale Kaasweg', real: 'Hemwegcentrale', kind: 'chimneys', at: [58, 236], near: 'A10 · A5' },
  { id: 'molens', name: 'Windpark Westpoort', real: 'the Westpoort turbines', kind: 'turbines', at: [-2, 520], near: 'A10 west' },
  { id: 'adam', name: "K'DAM Toren", real: "A'DAM Toren", kind: 'adam', at: [448, 104], near: 'S101 Granolalaan' },
  { id: 'olympisch', name: 'Olympisch Kaasstadion', real: 'Olympisch Stadion', kind: 'oldstadium', at: [352, 664], near: 'S110 Eddylaan' },
  { id: 'ikaaea', name: 'IKAAS', real: 'IKEA', kind: 'bigbox', at: [776, 652], near: 'S106 Dokweg' },
  { id: 'dnb', name: 'De Kaaslandsche Bank', real: 'De Nederlandsche Bank', kind: 'bank', at: [574, 520], near: 'S108 Mayolaan' },
  { id: 'markthal', name: 'Centrale Kaasmarkthallen', real: 'Centrale Markthallen', kind: 'markthal', at: [86, 492], near: 'S113 Duinlaan' },
  { id: 'heineken', name: 'Brouwerij Kaaineken', real: 'the Heineken brewery', kind: 'brewery', at: [458, 652], near: 'S109 Kuiplaan' },
];

// ---- main roads: the Ringweg round the old town, the stadsroutes from the A10 (s80), and the roads that tie the quarters in.
// The painter draws them, the map names them.
const rs = ring(90), rsw = ring(150), rse = ring(30), rw = ring(178), re = ring(2), ow = polar(150, 170), os = polar(90, 150), oe = polar(30, 170);
const east = (key) => { const P = planOf(key); return toMap(key, P.east.x, P.east.z); }, west = (key) => gate(key);
const wbs = [400, 318], nwb = [400, 218], nc = [600, 232], neb = [878, 196], n1 = [150, 192], n3 = [600, 168], n4 = [800, 158], n5 = [960, 128], n6 = [1080, 82], n7 = [578, 60], d1 = [895, 392], d3 = [1165, 525], d4 = [1080, 690], s3 = [140, 360];
const LB = planOf('lampas').box, lamS = toMap('lampas', 152, LB.z1), lamN = toMap('lampas', 152, LB.z0), homeW = toMap('home', -345, 1.6), homeN = toMap('home', 0, -60);
const R = (name, pts, o = {}) => ({ name, pts, ...o });
export const ROADS = [
  R('Ringweg', arc(178, 150, RING_R, 4), { ring: 1 }), R('Ringweg', arc(150, 90, RING_R, 4), { ring: 1 }), R('Ringweg', arc(90, 30, RING_R, 4), { ring: 1 }), R('Ringweg', arc(30, 2, RING_R, 4), { ring: 1 }),
  ...RING_EXITS.filter((e) => e.road).map((e) => R(e.street, [e.at, ...e.road], { s80: e.id })),
  // (2026-12-25) the S108 and the S109 run on south of the ring as well, to Badkaasdorp and Eddy's house off the A9 (js/badkaasdorp.js)
  R('Badkaaslaan', [RING_EXITS.find((e) => e.id === 'S108').at, [650, 738], [560, 756], [400, 750]], { s80: 'S108' }), R('Badkaasbaan', [RING_EXITS.find((e) => e.id === 'S109').at, [500, 728], [400, 750], [280, 752], [205, 727], [140, 722]], { s80: 'S109' }),
  R('Kaaswijkerweg', [homeN, [322, 520], rsw]), R('Duinweg', [homeW, [138, 540], [146, 472], west('sand'), s3]), R('Kasbahkade', [s3, rw]), R('Sumaklaan', [east('sand'), [332, 446], rsw]),
  R('Frietkade', [rw, wbs]), R('Sauslaan', [wbs, ow]), R('Frietstraat', [rsw, ow, west('lampas')]), R('Mayolaan', [os, lamS]), R('Bitterbalstraat', [rse, oe, east('lampas')]), R('Kuipstraat', [east('pijp'), [663, 589]]),
  R('Westerbrug', [wbs, nwb], { bridge: 1 }), R('Kaasbrug', [lamN, nc], { bridge: 1 }), R('Oosterbrug', [re, neb], { bridge: 1 }),
  R('Hipsterlaan', [n1, [300, 162], west('nosh')]), R('Hipsterlaan', [east('nosh'), n3]), R('Avocadoweg', [n3, n4]), R('Oatlaan', [n4, n5]), R('Speltdijk', [n5, n6]), R('Akkerweg', [n3, n7]),
  R('Brugstraat', [nwb, [416, 172], west('nosh')]), R('Kombuchalaan', [nc, n3]), R('Gemberdijk', [neb, n4]),
  R('Kadeweg', [re, d1]), R('Containerweg', [d1, [960, 498], [1040, 540], east('docks')]), R('Containerweg', [east('docks'), [1046, 628], d4]), R('Havenstraat', [east('docks'), d3]), R('Kardemomweg', [rse, [843, 520], west('docks')]),
];

// Almere (2026-11-28): the polder town east of the city, across the IJmeer, where Blokaas Specijeren has its hall. Off the
// painted picture (that ends at x 1200; beyond it the map is water), so kaasmap.js draws it as vectors when it is known.
export const ALMERE = {
  land: [[1296, 150], [1520, 120], [1560, 260], [1540, 470], [1420, 520], [1318, 470], [1302, 380], [1290, 260]],
  water: { cx: 1404, cy: 330, rx: 34, ry: 18 }, // het Weerwater
  roads: [[[1352, 360], [1430, 360], [1500, 300]], [[1340, 200], [1340, 460]], [[1430, 170], [1430, 500]], [[1300, 270], [1530, 270]], [[1330, 430], [1520, 430]], [[1430, 360], [1470, 470]]],
  hal: [1490, 410], // Blokaas Specijeren, Bedrijventerrein De Zuinige Vaart
  names: [['ALMERE', 1412, 222, 15], ['Almere-Haven', 1360, 486, 9], ['Almere-Stad', 1386, 300, 9], ['Almere-Buiten', 1488, 190, 9], ['De Zuinige Vaart', 1478, 452, 8.5], ['IJmeer', 1252, 300, 11]],
  east: 1580, // how far east the map may pan once Almere is known
};
export function inPoly(x, y, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
export const regionOf = (x, y) => (inPoly(x, y, RIVER) ? 'water' : Object.keys(REGIONS).find((r) => inPoly(x, y, REGIONS[r])) || 'start');
export function bboxOf(r) {
  if (r === 'fin') return [ISLAND.cx - 70, ISLAND.cy - 45, ISLAND.cx + 70, ISLAND.cy + 45];
  return REGIONS[r].reduce((b, [x, y]) => [Math.max(0, Math.min(b[0], x)), Math.max(0, Math.min(b[1], y)), Math.min(W, Math.max(b[2], x)), Math.min(H, Math.max(b[3], y))], [1e9, 1e9, -1e9, -1e9]);
}

// the way from the warehouse to a place. On Eddy's own street: down the Kruidenstraat. Anywhere else it is a drive: the
// street to its east end, the Eddylaan to the A10, round the ring (ringTrip), off at the quarter's exit and down its stadsroute.
const DRIVE_KEY = { lampas: 'lampas', nosh: 'nosh', abd: 'docks', para: 'sand', fin: 'docks', air: 'air', pijp: 'pijp', almere: 'almere' };
const streetY = toMap('home', 0, 1.6)[1];
export function route(to, region) {
  const key = DRIVE_KEY[region]; if (key) return ringRoute(to, key);
  const pts = [HOME, [HOME[0], streetY], [to[0], streetY], to];
  return { pts, km: plen(pts) * TS / 1000, via: 'Kruidenstraat' };
}
export function ringRoute(to, key) {
  const T = ringTrip(key), e = T.exit;
  const out = [HOME, [HOME[0], streetY], ...[HOME_EXIT.at, ...HOME_EXIT.road].reverse(), ...T.pts];
  const pts = [...out, ...(e.road || []), to];
  return { pts, km: plen(pts) * 3 / 1000, via: `A10 ${e.kind === 'K' ? `→ ${e.hw}` : `afrit ${e.id}, ${e.street}`}`, ring: T };
}
