// The geography of Kaasland, for the Map of Kaasland (kaasmap.js) and its painter (kaasaerial.js).
// A Dutch river city laid out from scratch, in a 1200x800 map space (north is up):
//   - De Kaas, a river across the top third, widening east into the Kaasbaai with the windmill island
//   - Oude Kaaswijk (Act 1, Lampas): a half-ring of canals around the old centre on the south bank
//   - Kipkruidenkwartier (home): the 19th-century grid south-west of the canal ring
//   - Hipsterheuvel (Act 2, Noshgey Kariot): villas and gardens on the north bank, farmland further east
//   - De Duistere Dokken (Act 3, Abdavissies): harbour basins, sheds and container yards in the south-east
//   - De Zandwijk (Paravim): a walled desert quarter west of the old centre, Ras al Gara's turf
// One map unit is about 5 m.

export const W = 1200, H = 800, M_PER_UNIT = 5;
export const C0 = [600, 318]; // the old centre, on the south bank
const rad = (a) => a * Math.PI / 180;
export const polar = (a, r) => [C0[0] + r * Math.cos(rad(a)), C0[1] + r * Math.sin(rad(a))];
export function arc(a0, a1, r, step = 4) { const pts = [], s = a0 < a1 ? step : -step; for (let a = a0; s > 0 ? a <= a1 + 1e-6 : a >= a1 - 1e-6; a += s) pts.push(polar(a, r)); return pts; }

export const NORTH_BANK = [[-20, 232], [150, 240], [300, 228], [450, 238], [600, 250], [750, 240], [850, 222], [920, 186], [1000, 166], [1100, 158], [1220, 150]];
export const SOUTH_BANK = [[-20, 300], [150, 308], [300, 300], [450, 310], [600, 318], [750, 312], [850, 306], [920, 312], [1000, 300], [1100, 296], [1220, 300]];
export const RIVER = [...NORTH_BANK, ...SOUTH_BANK.slice().reverse()];
export const ISLAND = { cx: 1010, cy: 232, rx: 38, ry: 20 };
export const CANALS = [105, 150, 195, 240]; // canal rings of the old town (radius from C0), named in kaasmap
export const CANAL_NAMES = ['Zoutgracht', 'Pepergracht', 'Saffraangracht', 'Kaneelsingel'];
export const BASINS = [[915, 290, 30, 120], [1012, 290, 28, 230], [1108, 290, 26, 130]]; // harbour basins [x, y, w, h]
export const MARINA = [35, 200, 60, 45];
export const SLOOT = [[705, 722], [760, 692], [805, 668], [850, 652], [905, 646], [960, 652]]; // the smugglers' canal
export const YARDS = [[880, 670, 110, 70], [1050, 560, 120, 60], [1060, 740, 110, 50], [940, 450, 60, 70]]; // container yards
export const SILOS = [1160, 340];
export const RING_R = 274; // the Ringweg around the canal ring

const blob = (cx, cy, rx, ry, seed) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, k = 1 + 0.1 * Math.sin(3 * a + seed) + 0.06 * Math.sin(7 * a + seed * 2); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
export const PARKS = [
  ['Granolabos', blob(300, 95, 95, 48, 1), true], ['Kaaspark', blob(530, 705, 46, 28, 2), true], ['Kipkruidenpark', blob(150, 762, 42, 24, 3), true], ['Dadeloase', blob(185, 455, 24, 16, 6), true],
  ['Hofje van Freddy Sr.', blob(372, 652, 15, 10, 4), false], ['Oosterpark', blob(760, 105, 40, 26, 5), true],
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

// where each territory sits
export const PLACES = {
  // the buurten on Eddy's own street, west to east as you walk them in the game (js/roam.js CHUNKS): Uitjesbuurt,
  // Spekbuurt, the warehouse, Kroketkade, then the A10 oprit at the east end (2026-12-06)
  Uitjesbuurt: [0, 0], Spekbuurt: [0, 0], Kroketkade: [0, 0],
  Mayonaisemarkt: [600, 352], Knoflooksteeg: [656, 398], Frietwijk: [520, 432], Sauzenbuurt: [420, 420], 'Halve Kip Plein': [690, 505], Loempialaan: [590, 480], Bitterbalbuurt: [790, 402], Pindasausplein: [360, 330],
  Joppiehaven: [118, 206], Frikandelhaven: [232, 214], Havermelkhaven: [360, 192], 'Kombucha-kwartier': [500, 176], Gembergracht: [640, 206], 'Avocado-akkers': [560, 78], 'Glutenvrije Gaarde': [760, 165], Quinoaplantage: [945, 95], 'Oat-oase': [1060, 120], Speltpolder: [1145, 48],
  Komijnkade: [892, 345], "Kaneelsilo's": [1160, 365], Paprikapakhuis: [965, 420], Kruidnagelkade: [1058, 380], Peperhaven: [1100, 462], Kurkumaloods: [880, 485], Saffraanpier: [1160, 600], Nootmuskade: [1000, 600], Smokkelsloot: [830, 636], Containerchaos: [935, 705], Kardemomdok: [1110, 720],
  'De Gouden Molen': [ISLAND.cx, ISLAND.cy],
};
export const HOME = [300, 600]; // the Eddy & Zn warehouse
// Eddy's street (2026-12-06): the Kruidenstraat runs along the grid (12 degrees off east), the warehouse on its north side and
// the Kipkruidengracht with the Kipkruidenkade on the south side, as in the game (main.js: warehouse, street, canal, far quay).
// u runs east along the street from the warehouse, v south across it, in map units.
export const STREET_ANG = -12 * Math.PI / 180;
export const onStreet = (u, v = 0) => [HOME[0] + u * Math.cos(STREET_ANG) - v * Math.sin(STREET_ANG), HOME[1] + u * Math.sin(STREET_ANG) + v * Math.cos(STREET_ANG)];
export const STREET = { v: 9, u0: -190, u1: 150 }; // the Kruidenstraat
export const GRACHT = { v: 19, u0: -200, u1: 160, name: 'Kipkruidengracht' }; // the canal, with the Kipkruidenkade beyond it
Object.assign(PLACES, { Uitjesbuurt: onStreet(-150, 2), Spekbuurt: onStreet(-78, 2), Kroketkade: onStreet(76, 2) });
// De Peperpijp (2026-12-06): the old quarter round the Albert Kuipmarkt (js/wijk.js WIJKEN.pijp), between the Ringweg and the
// A10 south of the canal ring, off the A10 at afrit S109. No gang, no joints: the spoed customers (js/spoed.js).
export const PIJP = { poly: [[476, 606], [560, 600], [664, 597], [690, 628], [668, 664], [560, 666], [478, 668], [462, 640]], market: [[494, 634], [560, 628], [652, 622]], label: [570, 652] };
// Schiptagat, the little airport south of Kaaspark (Freddy Sr. flies back from Costa del Kaas here, js/freddy.js)
export const AIRPORT = { x: 584, y: 736, w: 112, h: 58, pin: [636, 750] };
export const ACT_AT = { start: [250, 770], lampas: [600, 560], nosh: [690, 112], abd: [980, 785], para: [150, 528] };
// De Zandwijk: the Paravim came from the desert and took the west quay. Six missions (main.js PARA), open after Act 2.
export const KASBAH = { cx: 72, cy: 340, s: 34 }; // Ras al Gara's fortress
export const SOUK = [[150, 380], [178, 392], [205, 402], [232, 410], [262, 414]];
export const PARA_PLACES = {
  'Kasbah al Gara': [KASBAH.cx, KASBAH.cy], Couscouskade: [235, 322], "Za'atarmarkt": [180, 396], Harissahof: [96, 452], Sumaksteeg: [278, 432], Dadelplein: [244, 482],
};

// main roads: nodes and named edges (with their polyline). Routes run over these, and the painter draws them.
export const NODES = {
  home: [...HOME, 'start'], kw: [...onStreet(STREET.u0, STREET.v), 'start'], ke: [...onStreet(STREET.u1, STREET.v), 'start'], s1: [440, 660, 'start'], s2: [140, 600, 'start'], s3: [140, 360, 'para'], p1: [150, 478, 'para'],
  rw: [...ring(178), 'start'], rsw: [...ring(150), 'start'], rs: [...ring(90), 'start'], rse: [...ring(30), 'abd'], re: [...ring(2), 'abd'],
  wbs: [400, 318, 'lampas'], c: [600, 352, 'lampas'], ow: [...polar(150, 170), 'lampas'], os: [...polar(90, 150), 'lampas'], oe: [...polar(30, 170), 'lampas'],
  nwb: [400, 218, 'nosh'], nc: [600, 232, 'nosh'], neb: [878, 196, 'nosh'],
  n1: [150, 192, 'nosh'], n2: [400, 172, 'nosh'], n3: [600, 168, 'nosh'], n4: [800, 158, 'nosh'], n5: [960, 128, 'nosh'], n6: [1080, 82, 'nosh'], n7: [540, 60, 'nosh'],
  ap: [636, 744, 'start'], d1: [895, 392, 'abd'], d2: [985, 545, 'abd'], d3: [1165, 525, 'abd'], d4: [1080, 690, 'abd'], d5: [820, 600, 'abd'],
};
const R = (a, b, name, o = {}) => ({ a, b, name, ...o });
export const ROADS = [
  R('rw', 'rsw', 'Ringweg', { ring: [178, 150] }), R('rsw', 'rs', 'Ringweg', { ring: [150, 90] }), R('rs', 'rse', 'Ringweg', { ring: [90, 30] }), R('rse', 're', 'Ringweg', { ring: [30, 2] }),
  R('kw', 'home', 'Kruidenstraat', { via: [onStreet(-70, STREET.v), onStreet(0, STREET.v)] }), R('home', 'ke', 'Kruidenstraat', { via: [onStreet(0, STREET.v), onStreet(70, STREET.v)] }),
  R('home', 'rsw', 'Kaaswijkerweg'), R('home', 's1', 'Kipkruidenlaan'), R('s1', 'rs', 'Kipkruidenlaan'), R('home', 's2', 'Eddystraat'), R('s2', 'p1', 'Duinweg'), R('p1', 's3', 'Duinweg'), R('s3', 'rw', 'Kasbahkade'),
  R('rw', 'wbs', 'Frietkade'), R('wbs', 'ow', 'Sauslaan'), R('rsw', 'ow', 'Frietstraat'), R('ow', 'c', 'Frietstraat'), R('rs', 'os', 'Mayolaan'), R('os', 'c', 'Mayolaan'), R('rse', 'oe', 'Bitterbalstraat'), R('oe', 'c', 'Bitterbalstraat'),
  R('wbs', 'nwb', 'Westerbrug', { bridge: 1 }), R('c', 'nc', 'Kaasbrug', { bridge: 1 }), R('re', 'neb', 'Oosterbrug', { bridge: 1 }),
  R('n1', 'n2', 'Hipsterlaan'), R('n2', 'n3', 'Hipsterlaan'), R('n3', 'n4', 'Avocadoweg'), R('n4', 'n5', 'Oatlaan'), R('n5', 'n6', 'Speltdijk'), R('n3', 'n7', 'Akkerweg'),
  R('nwb', 'n2', 'Brugstraat'), R('nc', 'n3', 'Kombuchalaan'), R('neb', 'n4', 'Gemberdijk'),
  R('s1', 'ap', 'Schiptagatweg', { via: [[590, 666]] }),
  R('re', 'd1', 'Kadeweg'), R('d1', 'd2', 'Containerweg'), R('d2', 'd3', 'Havenstraat'), R('d2', 'd4', 'Containerweg'), R('rse', 'd5', 'Dokweg'), R('d5', 'd2', 'Dokweg'),
].map((r) => ({ ...r, pts: r.ring ? arc(r.ring[0], r.ring[1], RING_R, 4) : [NODES[r.a].slice(0, 2), ...(r.via || []), NODES[r.b].slice(0, 2)] }));

// the snelwegen (2026-11-26), after Amsterdam's: the A10 ring round the whole city and the motorways that leave it.
// js/rit.js drives them (the A8 for Hipsterheuvel, the A1 for the docks, the A5 for De Zandwijk, the A4 for Schiptagat,
// afrit S108 of the ring for Oude Kaaswijk; since 2026-12-06 RING_EXITS below decides each trip's exit and distance); the painter and the map draw them here. shield: where the number sits.
export const HIGHWAYS = [
  { id: 'A10', ring: true, pts: [[120, 118], [330, 48], [620, 30], [900, 40], [1120, 96], [1190, 220], [1192, 470], [1130, 640], [990, 722], [820, 742], [700, 690], [600, 668], [470, 670], [380, 690], [300, 722], [190, 742], [70, 690], [30, 560], [24, 400], [40, 240]], shields: [[470, 38], [1192, 345], [905, 734], [27, 480]] },
  { id: 'A8', pts: [[620, 30], [632, 8], [640, -30]], shields: [[658, 14]] },
  { id: 'A1', pts: [[1192, 470], [1206, 500], [1240, 520]], shields: [[1178, 512]] },
  { id: 'A2', pts: [[820, 742], [832, 775], [838, 830]], shields: [[852, 778]] },
  { id: 'A4', pts: [[600, 668], [588, 700], [578, 740], [570, 780], [560, 830]], shields: [[562, 752]] },
  { id: 'A9', pts: [[572, 772], [470, 790], [360, 800], [250, 830]], shields: [[420, 786]] },
  { id: 'A5', pts: [[24, 400], [6, 392], [-30, 380]], shields: [[22, 372]] },
  // the A6 (2026-11-28): off the A1 just past the city, over De Lange Polderbrug across the IJmeer to Almere (js/blokaas.js)
  { id: 'A6', pts: [[1214, 506], [1250, 470], [1286, 430], [1318, 392], [1352, 360]], shields: [[1262, 432]], bridge: [[1222, 498], [1300, 414]] },
];
// The A10 ring controls the drive (2026-12-06, Tristan: "make the ring control the locations where you need to drive off").
// Every exit sits at a point on the A10 polyline, in clockwise order from the north-west: numbered afritten S101..S116 and
// the knooppunten where a motorway leaves. Each trip (js/rit.js ROUTES) leaves at its own exit; the drive's length, its
// gantry signs and the map's route all come from the ring distance between Eddy's oprit (S110) and that exit.
const A10 = HIGHWAYS[0].pts, A10_CUM = [0]; for (let i = 1; i <= A10.length; i++) { const p = A10[i - 1], q = A10[i % A10.length]; A10_CUM.push(A10_CUM[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
export const RING_LEN = A10_CUM[A10.length]; // map units round the ring (x5 m)
export function ringAt(sv) { sv = ((sv % RING_LEN) + RING_LEN) % RING_LEN; let i = 1; while (A10_CUM[i] < sv) i++; const p = A10[i - 1], q = A10[i % A10.length], f = (sv - A10_CUM[i - 1]) / (A10_CUM[i] - A10_CUM[i - 1]); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; }
export function ringS(x, y) { let best = 1e9, bs = 0; for (let i = 1; i <= A10.length; i++) { const p = A10[i - 1], q = A10[i % A10.length], dx = q[0] - p[0], dy = q[1] - p[1], ll = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / ll)), d = (p[0] + dx * t - x) ** 2 + (p[1] + dy * t - y) ** 2; if (d < best) { best = d; bs = A10_CUM[i - 1] + t * Math.sqrt(ll); } } return bs; }
// kind 'S': an afrit (to: where it goes, road: the connector into town); 'K': a knooppunt (hw: the motorway that leaves)
export const RING_EXITS = [
  { id: 'S101', kind: 'S', name: 'Kaas-Noordwest', at: [225, 83] },
  { id: 'Kp. Kaasplein', kind: 'K', hw: 'A8', name: 'Knooppunt Kaasplein', at: [620, 30], dest: ['nosh'] },
  { id: 'S102', kind: 'S', name: 'Speltpolder', at: [900, 40] },
  { id: 'S103', kind: 'S', name: 'Kaasbaai', at: [1158, 160] },
  { id: 'Kp. Watergraafskaas', kind: 'K', hw: 'A1', name: 'Knooppunt Watergraafskaas', at: [1192, 470], dest: ['docks', 'almere'] },
  { id: 'S104', kind: 'S', name: 'Kaneelhaven', at: [1161, 555] },
  { id: 'S105', kind: 'S', name: 'Kardemom', at: [1062, 681] },
  { id: 'S106', kind: 'S', name: 'Smokkelsloot', at: [930, 729] },
  { id: 'Kp. Amstelkaas', kind: 'K', hw: 'A2', name: 'Knooppunt Amstelkaas', at: [820, 742] },
  { id: 'S107', kind: 'S', name: 'Halve Kip', at: [748, 712] },
  { id: 'S108', kind: 'S', name: 'Centrum', to: 'Oude Kaaswijk', at: [660, 679], road: [[650, 650], [612, 596]], dest: ['lampas'] },
  { id: 'Kp. De Nieuwe Kaas', kind: 'K', hw: 'A4', name: 'Knooppunt De Nieuwe Kaas', at: [600, 668], dest: ['air'] },
  { id: 'S109', kind: 'S', name: 'Kaas-Zuid', to: 'De Peperpijp', at: [535, 669], road: [[548, 646], [560, 629]], dest: ['pijp'] },
  { id: 'S110', kind: 'S', name: 'Kipkruidenkwartier', to: 'Kipkruidenkwartier', at: [440, 677], home: true, road: [[446, 650], [452, 610], onStreet(STREET.u1, STREET.v)], dest: ['home'] },
  { id: 'S111', kind: 'S', name: 'Kipkruidenpark', at: [245, 732] },
  { id: 'S112', kind: 'S', name: 'Uitjes-Zuid', at: [92, 712] },
  { id: 'Kp. Westpoort', kind: 'K', hw: 'A5', name: 'Knooppunt Westpoort', at: [24, 400], dest: ['sand'] },
  { id: 'S113', kind: 'S', name: 'Zandwijk-Noord', at: [32, 300] },
  { id: 'S114', kind: 'S', name: 'Joppiehaven', at: [70, 170] },
].map((e) => ({ ...e, s: ringS(e.at[0], e.at[1]) }));
export const HOME_EXIT = RING_EXITS.find((e) => e.home);
export const exitFor = (key) => RING_EXITS.find((e) => e.dest && e.dest.includes(key)) || RING_EXITS.find((e) => e.id === 'S108');
// the way round the ring from Eddy's oprit to an exit: the shorter direction, the distance, and the exits passed on the way
export function ringTrip(key, from = 'home') {
  const to = exitFor(key), a = (from === 'home' ? HOME_EXIT : exitFor(from)).s, cw = ((to.s - a) % RING_LEN + RING_LEN) % RING_LEN, ccw = RING_LEN - cw, dir = cw <= ccw ? 1 : -1, d = Math.min(cw, ccw);
  const passed = RING_EXITS.filter((e) => e !== to && e.s !== a && (dir > 0 ? ((e.s - a + RING_LEN) % RING_LEN) < cw : ((a - e.s + RING_LEN) % RING_LEN) < ccw)).sort((p, q) => (dir > 0 ? ((p.s - a + RING_LEN) % RING_LEN) - ((q.s - a + RING_LEN) % RING_LEN) : ((a - p.s + RING_LEN) % RING_LEN) - ((a - q.s + RING_LEN) % RING_LEN)));
  const pts = []; for (let k = 0; k <= d; k += 6) pts.push(ringAt(a + dir * k)); pts.push(ringAt(a + dir * d));
  return { exit: to, from: from === 'home' ? HOME_EXIT : exitFor(from), dir, km: d * M_PER_UNIT / 1000, units: d, passed, pts, toward: (passed[0] || to) };
}
// the afrit roads the painter draws (S108 Oude Kaaswijk, S109 De Peperpijp, S110 home)
export const AFRITS = RING_EXITS.filter((e) => e.road).map((e) => ({ id: e.id, to: e.to, home: !!e.home, pts: [e.at, ...e.road] }));

// Almere (2026-11-28): the polder town east of the city, across the IJmeer, where Blokaas Specijeren has its hall. Off the
// painted picture (that ends at x 1200; beyond it the map is water), so kaasmap.js draws it as vectors when it is known.
// Straight polder roads, the Weerwater, and the bedrijventerrein De Zuinige Vaart.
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

// shortest way over the main roads, from the warehouse to a place; returns the polyline, km and the main road
const DRIVE_KEY = { lampas: 'lampas', nosh: 'nosh', abd: 'docks', para: 'sand', fin: 'nosh', air: 'air', pijp: 'pijp', almere: 'almere' };
export function route(to, region) { // places on Eddy's own street go by road; everything else is a drive over the A10 (ringTrip)
  const key = DRIVE_KEY[region]; if (key) return ringRoute(to, key);
  return streetRoute(to, region);
}
export function ringRoute(to, key) {
  const T = ringTrip(key), e = T.exit, len = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
  const out = [HOME, ...HOME_EXIT.road.slice().reverse(), ...T.pts];
  let tail = [];
  if (e.road) tail = e.road; // a knooppunt: off the ring there, then into the district
  const pts = [...out, ...tail, to];
  return { pts, km: len(pts) * M_PER_UNIT / 1000, via: `A10 ${e.kind === 'K' ? `→ ${e.hw}` : `afrit ${e.id}`}`, ring: T };
}
function streetRoute(to, region) {
  const len = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
  const adj = {}; for (const r of ROADS) { const d = len(r.pts); (adj[r.a] = adj[r.a] || []).push([r.b, d, r, false]); (adj[r.b] = adj[r.b] || []).push([r.a, d, r, true]); }
  const want = region === 'fin' ? 'nosh' : region;
  const near = Object.keys(NODES).filter((id) => NODES[id][2] === want).sort((a, b) => Math.hypot(NODES[a][0] - to[0], NODES[a][1] - to[1]) - Math.hypot(NODES[b][0] - to[0], NODES[b][1] - to[1]))[0];
  const dist = { home: 0 }, prev = {}, todo = new Set(Object.keys(NODES));
  while (todo.size) {
    let u = null; for (const v of todo) if (dist[v] !== undefined && (u === null || dist[v] < dist[u])) u = v;
    if (u === null || u === near) break; todo.delete(u);
    for (const [v, d, r, rev] of adj[u] || []) if (todo.has(v) && (dist[v] === undefined || dist[u] + d < dist[v])) { dist[v] = dist[u] + d; prev[v] = [u, r, rev]; }
  }
  const legs = []; let v = near; while (prev[v]) { legs.unshift(prev[v]); v = prev[v][0]; }
  let pts = [HOME]; const names = {};
  for (const [, r, rev] of legs) { const p = rev ? r.pts.slice().reverse() : r.pts; pts = pts.concat(p.slice(1)); names[r.name] = (names[r.name] || 0) + len(p); }
  pts.push(to);
  const main = Object.entries(names).sort((a, b) => b[1] - a[1])[0];
  return { pts, km: len(pts) * M_PER_UNIT / 1000, via: main ? main[0] : '' };
}
