// The neighbourhood round Eddy's house off the A9 (2026-12-24, Tristan: "Can you use the rest of Google maps to further define the
// neighbourhood roads etc?"; 2026-12-25: "take into account the ring road the access to the roads for the big mall kaashart and the
// remainder of S roads for that specific region"). The street pattern follows open map data (street layout © OpenStreetMap
// contributors, ODbL), turned so the slip road runs along +x and drawn at three quarters of its size.
//   S108  the dual road past the flat, south over two roundabouts to the A10 (both ends: js/ringweg.js 'buiten', js/rit.js leaveBy)
//   S109  the same, further west; its viaduct over the A9 is closed
//   N     the mall road between the two, with KAASHART's car park, garage and entrances on it; G its second way in, round the garage
//   X     the link road in the south, S109 to S108; T and W: the next block down
// and the side streets with rows of houses in between. No real names. js/hoekhuis.js builds it, only on trips to or from the house.
// Everything that stands there is built in blocks of 90 m as the van comes near, and thrown away again far behind it.
import { MASS, boxHit, ease, share, shoveVan, slideAlong } from './botsing.js';
import { createKaashart } from './kaashart.js';
import { asphalt, blobGeo, klinker, surface } from './richtex.js';
import { roundabout } from './rijstrook.js';

const LINES = { // the brick side streets, centre lines, [x, z]
  A: [[1978, 632], [1978, 668], [1974.5, 700], [1969.5, 738], [1971.5, 770], [1978, 803]], // between the house and the flat
  B: [[2033, 646], [2029, 672], [2026, 702], [2025, 732], [2027, 768], [2032, 800]],
  C: [[2084, 651], [2078, 680], [2076, 705], [2077, 727], [2083, 765], [2093, 802]],
  D: [[2136, 664], [2131, 692], [2124, 734]],
  F: [[2033, 646], [2058, 648], [2084, 651], [2112, 657], [2136, 664]], // along the foot of the ramp
  P: [[1942.5, 739.4], [1950, 740], [1969.5, 738], [2025, 732], [2051, 728.5], [2077, 727], [2104, 728.5], [2124, 734], [2138, 746], [2148, 751.6], [2156, 752]], // the cross street, to the crossing road
  E: [[1978, 803], [2005, 804], [2032, 800], [2062, 800], [2093, 802]],
  A2: [[1978, 803], [1990, 835], [2009, 868], [2030, 902]],
  B2: [[2032, 800], [2045, 834], [2069, 873]],
  C2: [[2093, 802], [2106, 826], [2098, 852], [2069, 873], [2048, 889], [2030, 902]],
  U: [[2030, 902], [2054, 941], [2098, 914], [2146, 886], [2178, 852], [2200, 818]],
  V: [[2054, 941], [2098, 970], [2172, 954], [2160, 905], [2146, 886]],
  H: [[1986, 986], [1971, 935], [1957, 898], [1936, 864], [1913, 844], [1892, 844], [1866, 858], [1838, 874], [1816, 890], [1806, 925], [1800, 960], [1796, 1009]],
  I: [[1866, 858], [1884, 884], [1901, 910], [1915, 940], [1934, 1000]],
  J: [[1901, 910], [1851, 925], [1806, 925]],
  K: [[1681, 996], [1684, 958], [1691, 900], [1699, 850], [1728, 853], [1752, 858], [1756, 900], [1748, 950], [1739, 994]],
  L: [[1632, 990], [1639, 952], [1645, 900], [1653, 853], [1676, 850], [1699, 850]],
  O: [[1590, 984], [1597, 924], [1606, 850], [1630, 850], [1653, 853]],
};
const c2 = (P, o) => P.map(([x, z], i) => { const [ax, az] = P[Math.max(0, i - 1)], [bx, bz] = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az); return [x + (bz - az) / l * o, z - (bx - ax) / l * o]; }); // the line o metres to the left
const S108b = [[2040, 988], [2055, 1050], [2069.5, 1114]], S108c = [[2077, 1146], [2088, 1190], [2106, 1262], [2126, 1345]], S109m = [[1230, 655], [1227, 712], [1217, 800], [1204, 915], [1203, 960], [1206, 1002], [1218, 1070], [1239, 1150], [1265, 1255], [1288, 1345]];
const MAIN = { // the tarmac roads: [line, half width]
  M0: [[[1940, 612.5], [1932, 640], [1923, 668], [1922, 705], [1928, 736], [1946, 778], [1966, 824], [1985, 870], [2005, 915], [2019, 954]], 3.3], // S108 southbound
  M1: [[[1945, 616], [1938, 640], [1933, 668], [1932, 705], [1938, 730], [1957, 768], [1977, 824], [1996, 870], [2015, 912], [2030, 952]], 3.3], // and northbound
  M2: [c2(S108b, -5), 3.3], M3: [c2(S108b, 5), 3.3], M4: [c2(S108c, -5.4), 3.3], M5: [c2(S108c, 5.4), 3.3],
  S0: [c2(S109m, -7), 3.3], S1: [c2(S109m, 7), 3.3], // S109, southbound and northbound
  N: [[[1220, 703], [1259, 708], [1300, 713], [1333, 717], [1350, 715.5], [1361, 705], [1367, 675], [1377, 657], [1397, 651], [1457, 656], [1553, 667], [1682, 681], [1745, 688], [1766, 692], [1776, 701], [1786, 712], [1804, 718], [1852, 725], [1908, 735], [1928, 738], [1944.5, 739.6]], 3.6],
  G: [[[1851, 725], [1849.5, 745], [1851, 764], [1862, 775], [1900, 777], [1943, 771]], 3.2],
  X1: [[[2015, 975], [1988, 989], [1934, 1003], [1901, 1011], [1853, 1015], [1796, 1013], [1748, 1008]], 3.6],
  X2: [[[1726, 1005], [1632, 993], [1472, 971], [1383, 959], [1344, 952]], 3.6], X3: [[[1322, 949], [1267, 942], [1212, 935], [1197, 933]], 3.6],
  T: [[[1736, 1018], [1732, 1040], [1725, 1089], [1723, 1118], [1733, 1162], [1748, 1186], [1800, 1187], [1878, 1171], [1964, 1151], [2012, 1142], [2059, 1132]], 3.6],
};
const ROT = { R1: [2030, 970, 15], R2: [2073, 1130, 14], R3: [1737, 1007, 11], R4: [1333, 951, 11] }; // the roundabouts
const WATER = [[[1951, 852], [1972, 893], [1986, 930], [1992, 958]], [[1561, 772], [1559, 850], [1553, 920], [1548, 962]], [[1770, 1201], [1880, 1184], [1964, 1164], [2050, 1144]], [[1290, 733], [1330, 735], [1352, 737]]];
// the way home from the house: [x, z, label], one after the other (js/rit.js fromVilla)
export const WAY = [[1969.5, 736, 'links · dwarsstraat'], [2077, 727, 'rechtdoor'], [2153, 752, 'links · A9']];
export const SOUTH = 1272; // how far the neighbourhood can be driven
// the way out to the A10 from where the van is: [x, z, label]
export const outWay = (x, z) => (x < 1700 ? [1255, 1262, 'S109 → A10'] : z < 938 ? [2019, 952, 'rotonde · rechtdoor'] : z < 1096 ? [2063, 1112, 'rotonde · rechtdoor'] : [2100, 1262, 'S108 → A10']);
const ONE = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'S0', 'S1']; // one way: south, north, south ...
const PORT = 1254; // past this the S-road is on its way to the A10
// where an S-road comes in from the A10: [x, z, heading], and the way to the house from there
export const FROM = { S108: { at: [2110.5, 1246, Math.PI + 0.24], way: [[2087, 1138, 'rotonde · rechtdoor'], [2075, 1110, 'S108'], [2045, 978, 'rotonde · rechtdoor'], [2030, 950, 'S108'], [1977, 824, 'S108'], [1941, 736, 'rechts · dwarsstraat'], [1968, 736, 'links · langs de flat']] },
  S109: { at: [1270.5, 1246, Math.PI + 0.24], way: [[1213, 940, 'S109 rechtdoor'], [1236, 708, 'rechts · KAASHART'], [1364, 696, 'langs KAASHART'], [1402, 651, 'langs KAASHART'], [1760, 690, 'KAASHART'], [1804, 718, 'langs de garage'], [1930, 738, 'rechtdoor over de S108'], [1968, 736, 'links · langs de flat']] } };

export function createBadkaasdorp(g) {
  const { THREE, lineOf, rampAt, haai, groundRoad, lam, tree, barriers, prism, solid, sols } = g, low = !!g.low;
  const smooth = (P) => { const c = new THREE.CatmullRomCurve3(P.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'); return lineOf(c.getSpacedPoints(Math.ceil(c.getLength() / 2)).map((p) => [p.x, p.z])); };
  const S = Object.fromEntries(Object.entries(LINES).map(([k, P]) => [k, smooth(P)])), M = {}, WID = {};
  for (const [k, [P, w]] of Object.entries(MAIN)) { M[k] = smooth(P); WID[k] = w; }
  for (const [k, [x, z, r]] of Object.entries(ROT)) { M[k] = lineOf(Array.from({ length: 49 }, (_, i) => [x + Math.cos(i / 24 * Math.PI) * r, z + Math.sin(i / 24 * Math.PI) * r])); WID[k] = 3.8; }
  const HW = 2.8, SET = 7.8, D = 9, FR = 0xf4f2ec, GLS = 0x4a5868; // half a side street, the house fronts from its middle, the depth of a house
  let seed = 41; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const SK = Object.keys(S), MK = Object.keys(M), rects = []; // rects: everything solid, [x0, x1, z0, z1]

  // ---- what is taken: a grid of 1 m cells, so every house lands on free ground, and which roads run over a cell (a bit each)
  const GX = 1165, GZ = 600, GW = 1065, GD = 760; let roadG = null, full = null;
  const cell = (x, z) => { const i = Math.floor(x - GX), j = Math.floor(z - GZ); return i < 0 || j < 0 || i >= GW || j >= GD ? -1 : j * GW + i; };
  const disc = (x, z, r, fn) => { for (let a = Math.floor(x - r); a <= x + r; a++) for (let b = Math.floor(z - r); b <= z + r; b++) if (Math.hypot(a + 0.5 - x, b + 0.5 - z) <= r) { const c = cell(a, b); if (c >= 0) fn(c); } };
  const taken = (x0, x1, z0, z1) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) { const c = cell(x, z); if (c >= 0) full[c] = 1; } };
  const free = (at, W, D0, D1) => { for (let u = -0.5; u <= W + 0.5; u += 1) for (let v = D0; v <= D1; v += 1) { const c = cell(...at(u, v)); if (c < 0 || full[c]) return false; } return true; };
  const take = (at, W, D0, D1) => { for (let u = -1; u <= W + 1; u += 0.7) for (let v = D0; v <= D1; v += 0.7) { const c = cell(...at(u, v)); if (c >= 0) full[c] = 1; } };
  // a frame beside a road: u along the front, v back from it; side 1: left of the direction of travel
  const beside = (Q, s, W, set, side) => { const p = rampAt(Q, s + W / 2), nx = p.tz * side, nz = -p.tx * side, a = Math.atan2(nx, nz), ca = Math.cos(a), sa = Math.sin(a), ox = p.x + nx * set - (W / 2) * ca, oz = p.z + nz * set + (W / 2) * sa; return { a, ox, oz, at: (u, v) => [ox + u * ca + v * sa, oz - u * sa + v * ca] }; };
  // the big buildings: a middle, width, depth, height, colour, turn (the mall road runs 6 degrees off the snelweg)
  const T6 = -0.105, BLOCKS = [
    { x: 1684, z: 731, w: 146, d: 62, h: 14, c: 0xeadfc8, a: T6, mall: 1 }, { x: 1700, z: 799, w: 76, d: 42, h: 12, c: 0xa87058, a: T6 }, { x: 1843, z: 808, w: 126, d: 32, h: 13, c: 0xeadfc8, a: T6, mall: 2 },
    { x: 1884, z: 689, w: 36, d: 54, h: 13, c: 0xa8604a, a: 0, mall: 3 }, { x: 1828, z: 692, w: 54, d: 28, h: 10, c: 0xc8c0b4, a: 0 },
    { x: 1418, z: 688, w: 80, d: 44, h: 17, c: 0x8a9aa4, a: T6 }, { x: 1512, z: 706, w: 56, d: 48, h: 22, c: 0x9a7460, a: T6 },
    { x: 1440, z: 630, w: 46, d: 20, h: 20, c: 0xb8b0a4, a: T6 }, { x: 1532, z: 636, w: 48, d: 22, h: 24, c: 0x8a9aa4, a: T6 }, { x: 1632, z: 646, w: 50, d: 22, h: 18, c: 0xa87058, a: T6 }, { x: 1722, z: 654, w: 44, d: 22, h: 21, c: 0xb8b0a4, a: T6 }, { x: 1300, z: 650, w: 60, d: 46, h: 19, c: 0x9a7460, a: T6 },
    { x: 1276, z: 758, w: 34, d: 46, h: 16, c: 0x8a9aa4, a: T6 }, { x: 1330, z: 775, w: 40, d: 40, h: 13, c: 0xa87058, a: T6 }, { x: 1408, z: 848, w: 44, d: 52, h: 18, c: 0xb8b0a4, a: T6 }, { x: 1468, z: 858, w: 44, d: 52, h: 18, c: 0xb8b0a4, a: T6 }, { x: 1522, z: 788, w: 44, d: 50, h: 14, c: 0x9a7460, a: T6 }, { x: 1300, z: 868, w: 26, d: 60, h: 25, c: 0x8a9aa4, a: T6 } ];
  const frame = (b) => { const ca = Math.cos(b.a), sa = Math.sin(b.a), ox = b.x - (b.w / 2) * ca - (b.d / 2) * sa, oz = b.z + (b.w / 2) * sa - (b.d / 2) * ca; return { a: b.a, ox, oz, at: (u, v) => [ox + u * ca + v * sa, oz - u * sa + v * ca] }; };
  const LOT = [1788, 1843, 733, 773], GAR = { x: 1892, z: 756, w: 56, d: 22, a: T6 };

  let rows = null, cars = null, posts = null, flats = null, planJob = null, planned = false;
  const prep = () => { if (planned) return false; planJob = planJob || planning(); if (planJob.next().done) { planned = true; planJob = null; } return true; }; // a piece of the plan (a frame's worth), while the van is still on the A10; false: it was done
  const plan = () => { while (prep()); };
  function* planning() {
    roadG = new Uint32Array(GW * GD); full = new Uint8Array(GW * GD); rows = []; cars = []; posts = []; flats = [];
    // (31 bits are enough: the side streets share theirs in groups that never meet)
    const bit = {}; SK.forEach((k, i) => { bit[k] = 1 << (i % 12); }); MK.forEach((k, i) => { bit[k] = 1 << (12 + i); });
    const mark = (k, Q, r, wide) => { for (const [x, z] of Q.P) { disc(x, z, r, (c) => { roadG[c] |= bit[k]; }); disc(x, z, wide, (c) => { full[c] = 1; }); } };
    for (const k of SK) mark(k, S[k], HW + 0.3, 4.6); yield; for (const k of MK) { mark(k, M[k], WID[k] + 0.3, WID[k] + 2.2); yield; }
    for (let x = 1900; x < GX + GW; x += 2) { if (x % 40 === 0) yield; for (let z = GZ; z < 830; z += 2) if (groundRoad(x, z) > 0.03) disc(x, z, 2.5, (c) => { full[c] = 1; }); }
    yield;
    taken(1959, 1975, 631, 673); taken(1966, 1988, 620, 639); taken(1985, 2029, 622, 645); taken(1981, 2002, 644, 656); taken(1937, 1960, 636, 672); // the flat, the paving, Eddy's row and the view of it, the big trees
    taken(1165, 1230, 600, 640); taken(1780, 1864, 630, 662); taken(LOT[0] - 2, LOT[1] + 2, LOT[2] - 3, LOT[3] + 3); taken(1605, 1766, 684, 700); taken(1902, 1914, 662, 720); taken(1756, 1787, 722, 782); taken(1782, 1846, 776, 790); // the mall's square and its paving
    for (const b of [...BLOCKS, GAR]) take(frame(b).at, b.w, -2, b.d + 2);
    for (const P of WATER) for (const [x, z] of smooth(P).P) disc(x, z, 7, (c) => { full[c] = 1; });
    for (const [x, z, r] of Object.values(ROT)) disc(x, z, r, (c) => { full[c] = 1; });
    yield;
    // walk along a street; where a straight row of n houses fits beside it, facing it, put one
    const along = (k, side, from = 0, to = 1e9) => { const Q = S[k]; for (let s = from; s < Math.min(to, Q.L) - 14;) { let n = 7;
      for (; n >= 2; n--) { const W = n * 7; if (s + W > Math.min(to, Q.L)) continue; const e0 = rampAt(Q, s), e1 = rampAt(Q, s + W); if (e0.tx * e1.tx + e0.tz * e1.tz < 0.985) continue;
        const f = beside(Q, s, W, SET, side); if (!free(f.at, W, -1.8, D + 3)) continue; take(f.at, W, -1.8, D + 4); rows.push({ ...f, n, W, tone: Math.floor(rnd() * 3) }); s += W + 2.5; break; }
      if (n < 2) s += 2; } };
    along('P', -1); along('P', 1, 50, 108); along('F', -1); yield; for (const k of ['A', 'B', 'C']) { along(k, 1); along(k, -1); yield; } along('D', -1); along('D', 1); along('E', 1); along('E', -1); yield;
    for (const k of ['A2', 'B2', 'C2', 'U', 'V', 'H', 'I', 'J', 'K', 'L', 'O']) { along(k, 1); along(k, -1); yield; }
    // blocks of flats along the big roads, end on or side on, set back behind the trees
    for (const [k, side] of [['X1', 1], ['X1', -1], ['X2', 1], ['X2', -1], ['X3', 1], ['X3', -1], ['T', 1], ['T', -1], ['S1', 1], ['S0', -1], ['M3', 1], ['M2', -1], ['M5', 1], ['M4', -1], ['N', 1], ['N', -1]]) { const Q = M[k];
      for (let s = 8; s < Q.L - 24;) { const W = 24 + Math.floor(rnd() * 4) * 6, DD = 12 + Math.floor(rnd() * 2) * 4, f = beside(Q, s, W, 14, side); if (s + W < Q.L && free(f.at, W, -3, DD + 3)) { take(f.at, W, -3, DD + 3); flats.push({ ...f, W, D: DD, h: 9 + Math.floor(rnd() * 3) * 3, tone: Math.floor(rnd() * 3) }); s += W + 10; } else s += 5; } yield; }
    // parked cars, trees and lamps along the kerbs, clear of every corner
    for (const [i, k] of SK.entries()) { const Q = S[k], clear = (s) => { for (const d of [-7, -3.5, 0, 3.5, 7]) { const p = rampAt(Q, s + d); for (const o of [-5, 0, 5]) { const c = cell(p.x + p.tz * o, p.z - p.tx * o); if (c >= 0 && roadG[c] & ~bit[k]) return false; } } return s > 9 && s < Q.L - 9; };
      for (let s = 10; s < Q.L - 8; s += 6.2) for (const side of [1, -1]) { if (!clear(s) || rnd() > (k === 'P' ? 0.18 : 0.36)) continue; const p = rampAt(Q, s), x = p.x + p.tz * 3.75 * side, z = p.z - p.tx * 3.75 * side; if (groundRoad(x, z) > 0.03 || (k === 'A' && s < 12) || cars.some((c) => c.k === k && c.side !== side && Math.abs(c.s - s) < 9)) continue; cars.push({ k, s, side, x, z, a: Math.atan2(p.tx, p.tz) + (side > 0 ? 0 : Math.PI), c: Math.floor(rnd() * 9) }); } // never two opposite each other
      for (let s = 14, j = 0; s < Q.L - 10; s += 12, j++) { if (!clear(s)) continue; const side = j % 2 ? 1 : -1, p = rampAt(Q, s), x = p.x + p.tz * 5.3 * side, z = p.z - p.tx * 5.3 * side; if (cars.some((c) => Math.hypot(c.x - x, c.z - z) < 2.6) || groundRoad(x, z) > 0.03) continue; posts.push({ x, z, kind: j % 3 === 0 ? 'lamp' : 'boom', i: j + i }); } if (i % 4 === 3) yield; }
    yield;
    // the big roads: tall lamps and big trees on both sides, on what is still free
    for (const k of MK) if (!ROT[k]) { const Q = M[k]; for (let s = 16, j = 0; s < Q.L - 10; s += 15, j++) for (const side of [1, -1]) { const p = rampAt(Q, s), o = WID[k] + (j % 3 ? 4.4 : 2.7), x = p.x + p.tz * o * side, z = p.z - p.tx * o * side, c = cell(x, z); if (c < 0 || (full[c] && j % 3) || roadG[c] || groundRoad(x, z) > 0.03) continue; let ok = true; disc(x, z, j % 3 ? 2.4 : 1, (q) => { if (roadG[q] || (j % 3 && full[q])) ok = false; }); if (!ok || (z < 670 && x > 1900) || posts.some((q) => Math.hypot(q.x - x, q.z - z) < 6)) continue; posts.push({ x, z, kind: j % 3 ? 'tree' : 'mast', i: j, a: Math.atan2(-p.tz * side, p.tx * side) }); } yield; }
    // the mall's car park: two double rows of bays, a good half taken
    for (let i = 0; i < 17; i++) for (const z of [737, 750.4, 755.6, 769]) if (rnd() < 0.55 && !(z === 737 && i > 6 && i < 10) && !(z > 750 && z < 756 && (i === 5 || i === 8 || i === 11))) cars.push({ x: LOT[0] + 4 + i * 2.95, z, a: rnd() < 0.5 ? 0 : Math.PI, c: Math.floor(rnd() * 9) });
    for (let i = 0; i < 7; i++) if (i !== 3) cars.push({ x: 1910.6, z: 667 + i * 7.2, a: i % 2 ? 0 : Math.PI, c: (i * 4 + 1) % 9 });
    full = null;
  }

  // ---- a kit whose parts are given in a turned frame: origin (ox, oz), turned a round the vertical
  const E = new THREE.Euler(), Q1 = new THREE.Quaternion(), QA = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
  const turned = (K, ox, oz, a) => { const ca = Math.cos(a), sa = Math.sin(a), R = (rx, ry, rz) => { if (!rx && !rz) return [0, ry + a, 0]; E.setFromQuaternion(Q1.setFromEuler(E.set(rx, ry, rz)).premultiply(QA.setFromAxisAngle(UP, a))); return [E.x, E.y, E.z]; }, X = (x, z) => ox + x * ca + z * sa, Z = (x, z) => oz - x * sa + z * ca;
    return { box: (w, h, d, c, x, y, z, ry = 0, rx = 0, rz = 0) => { const r = R(rx, ry, rz); K.box(w, h, d, c, X(x, z), y, Z(x, z), r[1], r[0], r[2]); }, cyl: (t, b, h, c, x, y, z, seg, rx = 0, ry = 0, rz = 0) => { const r = R(rx, ry, rz); K.cyl(t, b, h, c, X(x, z), y, Z(x, z), seg, ...r); }, geo: (q, c, x, y, z) => K.geo(q, c, X(x, z), y, Z(x, z), 0, a, 0) }; };

  // a row like Eddy's, but plainer: fewer parts a house, there are hundreds of them
  const BRICK = [[0x9c8068, 0x8e7460], [0x8a5a44, 0x7c4e3a], [0xa8907a, 0x98806a]], TILE = [0xd2582e, 0xb84a2e, 0x8a4a3a], DOOR = [0x2a4a3e, 0x7a2a2a, 0x2a4a7a, 0xe8e4da, 0xc8881a];
  function row(K0, r) {
    const K = turned(K0, r.ox, r.oz, r.a), { n, W } = r, H = 5.4, RH = 2.9, [b1, b2] = BRICK[r.tone], sl = Math.hypot(RH, D / 2 + 0.4), an = Math.atan2(RH, D / 2 + 0.4);
    K.box(W, H, D, b1, W / 2, H / 2, D / 2); K.box(W + 0.1, 0.3, D + 0.1, 0x6a5a4a, W / 2, 0.15, D / 2); K.geo(prism(W, D, RH), b2, W / 2, H, D / 2); for (let y = 0.9; y < H; y += 0.9) K.box(W + 0.02, 0.03, D + 0.02, 0x7a604c, W / 2, y, D / 2);
    for (const s of [-1, 1]) { K.box(W + 0.4, 0.16, sl, TILE[r.tone], W / 2, H + RH / 2 + 0.02, D / 2 + s * (D / 4 + 0.2), 0, s * an); K.box(W + 0.4, 0.14, 0.18, FR, W / 2, H - 0.05, D / 2 + s * (D / 2 + 0.38)); }
    for (let i = 0; i < n; i++) { const x = i * 7 + 3.5, m = i % 2 ? 1 : -1;
      for (const [z, s] of [[0, -1], [D, 1]]) { K.box(5, 1.7, 0.08, FR, x, 4.1, z + s * 0.04); for (const q of [-1.62, 0, 1.62]) K.box(1.45, 1.45, 0.06, GLS, x + q, 4.1, z + s * 0.07); K.box(3.1, 1.9, 0.08, FR, x - m * 0.95, 1.45, z + s * 0.04); K.box(2.8, 1.6, 0.06, GLS, x - m * 0.95, 1.45, z + s * 0.07); K.box(1.0, 2.15, 0.1, s < 0 ? DOOR[(i + r.tone) % 5] : FR, x + m * 1.9, 1.1, z + s * 0.04); }
      if ((i * 3 + r.tone) % 4) { const c = [0x3a4252, FR, 0x3a6a54][(i + r.tone) % 3]; K.box(4.4, 1.4, 2.2, c, x, H + 1.1, 1.8); K.box(4.7, 0.15, 2.6, c, x, H + 1.88, 1.8); K.box(4.0, 0.9, 0.06, GLS, x, H + 1.15, 0.68); }
      K.box(0.8, 1.4, 0.7, b2, i * 7 + 0.3, H + RH + 0.45, D / 2 + 0.4);
      K.box(5.4, 0.75, 0.4, i % 3 ? 0x3f6a2a : 0x8a5a44, x - m * 0.7, 0.38, -1.9); if (i % 2) K.box(2, 2, 1.8, 0x7a6248, x, 1, D + 3); } // a hedge or a low wall, a shed in the garden
    K.box(W, 1.6, 0.08, 0x7a6248, W / 2, 0.8, D + 4); K.box(W, 0.02, D + 6, 0x7a9a4c, W / 2, 0.014, D / 2 + 1); // the garden fence, the lawns
  }
  const PAINT = [0x2a3a5a, 0xc8ccd0, 0x1a1a1e, 0x8a2a2a, 0xf0eee8, 0x4a5a4a, 0x6a7078, 0x3a6a9a, 0xd8a01a];
  function car(K0, c) { const K = turned(K0, c.x, c.z, c.a), p = PAINT[c.c], van = c.c === 4; K.box(1.76, 0.6, 4.2, p, 0, 0.62, 0); K.box(1.56, van ? 0.9 : 0.52, van ? 3 : 2.2, 0x26303a, 0, van ? 1.35 : 1.16, -0.25); K.box(1.5, 0.07, van ? 2.9 : 1.75, p, 0, van ? 1.83 : 1.45, -0.28); K.box(1.7, 0.16, 0.08, 0x3a3e44, 0, 0.45, 2.1);
    for (const s of [-1, 1]) { K.box(0.36, 0.16, 0.06, 0xfff4d0, s * 0.62, 0.72, 2.1); K.box(0.36, 0.16, 0.06, 0xc81e1e, s * 0.62, 0.76, -2.1); for (const z of [-1.3, 1.3]) K.cyl(0.32, 0.32, 0.2, 0x16161a, s * 0.82, 0.32, z, 10, 0, 0, Math.PI / 2); } }

  const boxSolid = (at, W, DD) => { const n = Math.max(1, Math.ceil(W / 9)); for (let i = 0; i < n; i++) { const c = [at(W * i / n, 0), at(W * (i + 1) / n, 0), at(W * i / n, DD), at(W * (i + 1) / n, DD)], xs = c.map((q) => q[0]), zs = c.map((q) => q[1]); rects.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]); } };
  // an office: bands of glass between piers, a white roof edge; the halls of the mall get their fronts from js/kaashart.js
  function block(K0, b) { const f = frame(b), K = turned(K0, f.ox, f.oz, f.a), { w, d, h, c } = b; K.box(w, h, d, c, w / 2, h / 2, d / 2); K.box(w + 0.6, 0.5, d + 0.6, FR, w / 2, h + 0.1, d / 2);
    if (b.mall) { for (let y = 6; y < h - 1.5; y += 3.4) K.box(w - 3, 1.9, 0.12, GLS, w / 2, y, d); for (let x = 3; x < w; x += 9) K.box(0.5, h - 1, 0.3, 0xd8c6a4, x, h / 2, d); K.box(w + 0.2, 0.6, d + 0.2, 0x6a5a4a, w / 2, 0.3, d / 2); } // (only the back is plain)
    else { for (let y = 2; y < h - 1.5; y += 3.4) { K.box(w - 3, 1.9, d + 0.12, GLS, w / 2, y, d / 2); K.box(w + 0.12, 1.9, d - 3, GLS, w / 2, y, d / 2); } for (let x = 3; x < w; x += 4.5) K.box(0.5, h - 1, d + 0.3, c, x, h / 2, d / 2); for (let z = 3; z < d; z += 4.5) K.box(w + 0.3, h - 1, 0.5, c, w / 2, h / 2, z); }
    for (let i = 0; i < 3; i++) K.box(5, 1.8, 4, 0x9aa0a4, w * (0.2 + i * 0.28), h + 1.1, d * 0.45); // the machines on the roof
  }
  const mall = createKaashart({ THREE, lam, tree, turned, frame, blobGeo, low, rects });
  function garage(K0) { const f = frame(GAR), K = turned(K0, f.ox, f.oz, f.a), { w, d } = GAR; for (let k = 0; k < 4; k++) { const y = 0.2 + k * 3; K.box(w, 0.35, d, 0xb8b4aa, w / 2, y, d / 2); if (k) { K.box(w + 0.1, 0.9, 0.16, k % 2 ? 0xe0a020 : FR, w / 2, y + 0.5, 0); K.box(w + 0.1, 0.9, 0.16, k % 2 ? 0xe0a020 : FR, w / 2, y + 0.5, d); for (const x of [0, w]) K.box(0.16, 0.9, d, FR, x, y + 0.5, d / 2); } if (k < 3) K.box(w - 5, 2.6, d - 5, 0x2a2e32, w / 2, y + 1.6, d / 2); }
    for (let x = 0.4; x <= w; x += 6.9) for (const z of [0.4, d - 0.4]) K.box(0.5, 9.2, 0.5, 0xa8a49a, x, 4.6, z); for (let i = 0; i < 12; i++) { const p = PAINT[(i * 5) % 9], x = 4 + (i * 4.3) % (w - 8), z = i % 2 ? 3.4 : d - 3.4, y = 3.4 + (i % 3) * 3; K.box(1.7, 0.6, 4, p, x, y + 0.6, z); K.box(1.5, 0.5, 2.1, 0x26303a, x, y + 1.1, z); }
    K.box(5, 13, 5, 0x9a7460, w - 2.5, 6.5, d / 2); }
  const FLAT = [0x8a5a44, 0xa8907a, 0x9c8068];
  function flatRow(K0, f) { const K = turned(K0, f.ox, f.oz, f.a), { W, D: DD, h } = f; K.box(W, h, DD, FLAT[f.tone], W / 2, h / 2, DD / 2); K.box(W + 0.5, 0.4, DD + 0.5, FR, W / 2, h + 0.15, DD / 2);
    for (let y = 1.5; y < h; y += 3) for (let x = 3; x < W - 1; x += 6) for (const [z, s] of [[0, -1], [DD, 1]]) { K.box(4.6, 1.7, 0.1, FR, x, y + 0.1, z + s * 0.03); K.box(2.2, 1.4, 0.08, GLS, x - 1.1, y + 0.1, z + s * 0.08); K.box(1.7, 1.4, 0.08, 0x5a6a78, x + 1.1, y + 0.1, z + s * 0.08); if (y > 2 && s < 0) K.box(4.4, 0.9, 0.9, [0xdedad0, 0xc8d0d4, 0xe0a020][f.tone], x, y - 0.9, z - 0.5); } }

  // several streets as one mesh: Q a line, h half its width, y its height; the texture in metres
  function ribbons(list, mat, per = 3) { const pos = [], uv = [], idx = []; for (const [Q, h, y] of list) { const n = Math.ceil(Q.L / 2), b = pos.length / 3; for (let i = 0; i <= n; i++) { const s = Q.L * i / n, p = rampAt(Q, s), yy = groundRoad(p.x, p.z) + y; pos.push(p.x + p.tz * h, yy, p.z - p.tx * h, p.x - p.tz * h, yy, p.z + p.tx * h); uv.push(s / per, 0, s / per, (2 * h) / per); if (i) { const a = b + (i - 1) * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(idx); q.computeVertexNormals(); const N = q.attributes.normal; if (N.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } q.setIndex(idx); q.computeVertexNormals(); } const m = new THREE.Mesh(q, mat); m.receiveShadow = true; return m; }
  // painted lines: quads every 4 m along Q, o metres left of it, broken wherever another road crosses
  let bitOf = null;
  function paint(list) { const pos = [], idx = []; const put = (Q, o, w, s0, s1, me) => { const n = Math.max(1, Math.round((s1 - s0) / 4)); let last = false; for (let i = 0; i <= n; i++) { const p = rampAt(Q, s0 + (s1 - s0) * i / n), x = p.x + p.tz * o, z = p.z - p.tx * o, c = me ? cell(x, z) : -1, ok = !(c >= 0 && roadG[c] & ~me), b = pos.length / 3; if (ok) { const y = groundRoad(p.x, p.z) + 0.092; pos.push(x + p.tz * w / 2, y, z - p.tx * w / 2, x - p.tz * w / 2, y, z + p.tx * w / 2); if (last) idx.push(b - 2, b - 1, b, b - 1, b + 1, b); } last = ok; } };
    for (const a of list) put(...a); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q.computeVertexNormals(); if (q.attributes.normal.getY(0) < 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } q.setIndex(idx); q.computeVertexNormals(); } return new THREE.Mesh(q, lineM); }
  const teeth = (Q, s, dir, half = 2.6) => { const p = rampAt(Q, s); for (let v = -half; v <= half; v += 0.7) haai(p.x + p.tz * v, groundRoad(p.x, p.z) + 0.1, p.z - p.tx * v, p.tx * dir, p.tz * dir); }; // dir 1: for who drives along Q, -1: for who comes the other way
  let brickM = null, paveM = null, tarM = null, lineM = null, waterM = null;
  function roads(add, ground) {
    plan();
    brickM = brickM || surface(klinker('red'), 1, 1, { rough: 0.92, macroAmt: 0.16 }); tarM = tarM || surface(asphalt('grey'), 1, 1, { rough: 0.95, macroAmt: 0.2 }); paveM = paveM || lam({ color: 0xb0aaa0 }); lineM = lineM || lam({ color: 0xf4f2ec }); waterM = waterM || lam({ color: 0x5a8a9a });
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(1500, 560), lam({ color: ground })); m.rotation.x = -Math.PI / 2; m.position.set(1600, 0, 1180); m.receiveShadow = true; add(m); } // the land south of the strip's own
    const L = SK.map((k) => S[k]);
    add(ribbons(L.map((Q, i) => [Q, 5.4, 0.020 + i * 0.0007]).concat(MK.map((k, i) => [M[k], WID[k] + (ROT[k] ? 1.6 : 1.3), 0.018 + i * 0.0007])), paveM));
    add(ribbons(MK.map((k, i) => [M[k], WID[k], 0.038 + i * 0.0009]), tarM, 6)); add(ribbons(L.map((Q, i) => [Q, HW, 0.056 + i * 0.0012]), brickM)); add(ribbons(WATER.map((P, i) => [smooth(P), 5, 0.03 + i * 0.001]), waterM));
    { const m = new THREE.Mesh(new THREE.PlaneGeometry(LOT[1] - LOT[0], LOT[3] - LOT[2]), tarM); m.geometry.attributes.uv.array.forEach((v, i, a) => { a[i] = v * (i % 2 ? 7 : 9); }); m.rotation.x = -Math.PI / 2; m.position.set((LOT[0] + LOT[1]) / 2, 0.045, (LOT[2] + LOT[3]) / 2); m.receiveShadow = true; add(m); }
    bitOf = Object.fromEntries(MK.map((k, i) => [k, 1 << (12 + i)])); const P = [];
    for (const k of MK) { const Q = M[k], w = WID[k], me = bitOf[k]; for (const o of ROT[k] ? [-w + 0.25] : [-w + 0.3, w - 0.3]) P.push([Q, o, 0.13, ROT[k] ? 0 : 2, Q.L, me]); if (ROT[k] || k === 'G') continue; for (let s = 10; s < Q.L - 6; s += ONE.includes(k) ? 9 : 6) P.push([Q, 0, 0.12, s, s + (ONE.includes(k) ? 3 : 2.6), me]); }
    const bay = (x0, z0, x1, z1) => P.push([lineOf([[x0, z0], [x1, z1]]), 0, 0.1, 0, Math.hypot(x1 - x0, z1 - z0), 0]); for (let i = 0; i <= 17; i++) for (const [a, b] of [[734.4, 739.6], [748, 758], [766.4, 771.6]]) if (!(a < 740 && i > 7 && i < 10)) bay(LOT[0] + 2.5 + i * 2.95, a, LOT[0] + 2.5 + i * 2.95, b); bay(LOT[0] + 2.5, 753, LOT[0] + 52.6, 753);
    add(paint(P));
    // give way: at the roundabouts, and where a smaller road meets a bigger one
    teeth(M.M0, M.M0.L - 1, 1); teeth(M.M3, 1.4, -1); teeth(M.X1, 1.6, -1); teeth(M.X1, M.X1.L - 1.4, 1); teeth(M.X2, 1.4, -1); teeth(M.X2, M.X2.L - 1.4, 1); teeth(M.X3, 1.4, -1); teeth(M.X3, M.X3.L - 24, 1); teeth(M.T, 1.4, -1); teeth(M.T, M.T.L - 1.4, 1); teeth(M.M2, M.M2.L - 1, 1); teeth(M.M5, 1.4, -1);
    teeth(M.N, M.N.L - 27.5, 1); teeth(M.N, 22, -1); teeth(M.G, 5.4, -1); teeth(M.G, M.G.L - 5.6, 1); teeth(S.P, 1.4, -1, 2.2);
    { const Q = S.P, p = rampAt(Q, Q.L - 1.6), y = groundRoad(p.x, p.z) + 0.12; for (let v = -2.3; v <= -0.2; v += 0.6) haai(p.x + p.tz * v, y, p.z - p.tx * v, p.tx, p.tz); }
  }

  // ---- the scenery, in blocks of 90 m
  let chunks = new Map(), grp = null, job = null, fleet = null, bank = [], bx = 1e9, bz = 1e9, fronts = [];
  const put = (x, z, r, fn) => { const k = Math.floor(x / 90) + ',' + Math.floor(z / 90); let c = chunks.get(k); if (!c) chunks.set(k, c = { x: (Math.floor(x / 90) + 0.5) * 90, z: (Math.floor(z / 90) + 0.5) * 90, r: 0, list: [], mesh: null }); c.r = Math.max(c.r, r); c.list.push(fn); return c; };
  function build(K, sign, kit) {
    plan(); rects.length = 0; chunks = new Map(); job = null; fleet = null; grp = new THREE.Group(); bank = []; bx = 1e9; fronts = [];
    build.kit = kit; for (let i = 0; i < 170; i++) { const q = solid(9e5, 9e5 + 1, 9e5, 9e5 + 1); sols.push(q); bank.push(q); } // the nearest of rects, moved along with the van
    for (const r of rows) { const [x, z] = r.at(r.W / 2, D / 2); put(x, z, r.W / 2, (k) => row(k, r)); for (let i = 0; i < r.n; i++) { const c = [r.at(i * 7, 0), r.at(i * 7 + 7, 0), r.at(i * 7, D), r.at(i * 7 + 7, D)], xs = c.map((q) => q[0]), zs = c.map((q) => q[1]); rects.push([Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]); } }
    for (const c of cars) { put(c.x, c.z, 2, (k) => car(k, c)); const w = Math.abs(Math.cos(c.a)) * 0.8 + Math.abs(Math.sin(c.a)) * 2, d = Math.abs(Math.cos(c.a)) * 2 + Math.abs(Math.sin(c.a)) * 0.8; rects.push([c.x - w, c.x + w, c.z - d, c.z + d]); }
    for (const b of BLOCKS) { put(b.x, b.z, b.w / 2, (k) => block(k, b)); boxSolid(frame(b).at, b.w, b.d); } put(GAR.x, GAR.z, GAR.w / 2, garage); boxSolid(frame(GAR).at, GAR.w, GAR.d);
    for (const f of flats) { const [x, z] = f.at(f.W / 2, f.D / 2); put(x, z, f.W / 2, (k) => flatRow(k, f)); boxSolid(f.at, f.W, f.D); }
    for (const p of posts) put(p.x, p.z, 1, (k) => { if (p.kind === 'lamp') { k.cyl(0.05, 0.09, 5, 0x3a4a44, p.x, 2.5, p.z, 6); k.cyl(0.3, 0.2, 0.4, 0xf4ecd0, p.x, 5.1, p.z, 8); k.cyl(0.02, 0.36, 0.16, 0x3a4a44, p.x, 5.4, p.z, 8); } else if (p.kind === 'boom') { k.cyl(0.1, 0.15, 2.4, 0x5e4a36, p.x, 1.2, p.z, 6); k.geo(blobGeo(1 + (p.i % 5), 1), [0x4f7a34, 0x6a8f42, 0x5a8438][p.i % 3], p.x, 3.5, p.z, 0, p.i, 0, 1.5, 1.7, 1.5); }
      else if (p.kind === 'tree') tree(k, p.x, p.z, 8 + (p.i % 3), 2.3, p.i); else { const T = turned(k, p.x, p.z, p.a); T.cyl(0.07, 0.12, 8.5, 0x8a8e94, 0, 4.25, 0, 8); T.box(0.1, 0.1, 1.8, 0x8a8e94, 0, 8.45, 0.8); T.box(0.32, 0.14, 0.8, 0x5a5e64, 0, 8.42, 1.8); } });
    for (const P of WATER) { const Q = smooth(P); for (let s = 0; s <= Q.L; s += 6) { const p = rampAt(Q, s); rects.push([p.x - 3.6, p.x + 3.6, p.z - 3.4, p.z + 3.4]); } }
    // the roundabouts: grass, a kerb, bushes; the first one carries the pride of Badkaasdorp
    for (const [k, [x, z, r]] of Object.entries(ROT)) { const q = r - 4.6; put(x, z, r, (K) => { K.cyl(q, q, 0.24, 0xb8b4aa, x, 0.12, z, 32); K.cyl(q - 0.5, q - 0.3, 0.4, 0x6a9048, x, 0.2, z, 32);
      if (k === 'R1') { K.cyl(3.4, 3.4, 0.7, 0x8a8478, x, 0.7, z, 24); K.geo(new THREE.CylinderGeometry(3.1, 3.1, 2.4, 28, 1, false, 0.9, Math.PI * 2 - 0.9), 0xf2b81a, x, 2.9, z, 0.5, 0, 0); K.cyl(1.2, 1.2, 0.3, 0xc8322e, x, 4.0, z + 0.5, 16, 0.5); for (let i = 0; i < 9; i++) K.geo(blobGeo(1 + (i % 5), 1), [0xc8322e, 0xf2c31a, 0x4f7a34][i % 3], x + Math.cos(i * 0.7) * 6.6, 0.6, z + Math.sin(i * 0.7) * 6.6, 0, i, 0, 1, 0.6, 1); }
      else { tree(K, x, z, 8, 2.4, 1); for (let i = 0; i < 6; i++) K.geo(blobGeo(1 + (i % 5), 1), 0x4f7a34, x + Math.cos(i) * (q - 2.4), 0.5, z + Math.sin(i) * (q - 2.4), 0, i, 0, 1, 0.8, 1); } }); const e = q * 0.72; rects.push([x - e, x + e, z - e, z + e], [x - q, x + q, z - q * 0.45, z + q * 0.45], [x - q * 0.45, x + q * 0.45, z - q, z + q]); }
    // traffic lights where the mall road and the link road meet the S-roads: amber, blinking, as they always are
    for (const [x, z] of [[1911, 730], [1945, 746], [1213, 696], [1250, 712], [1212, 941], [1192, 926]]) put(x, z, 1, (K) => { K.cyl(0.07, 0.09, 3.4, 0x3a4a44, x, 1.7, z, 8); K.box(0.36, 1.05, 0.36, 0x1a1c1e, x, 3.3, z); for (const [y, c] of [[3.62, 0x4a1a1a], [3.3, 0xffb020], [2.98, 0x1a3a22]]) for (const s of [-1, 1]) { K.box(0.2, 0.2, 0.05, c, x, y, z + s * 0.19); K.box(0.05, 0.2, 0.2, c, x + s * 0.19, y, z); } });
    // the old trees and the pond by the snelweg, the paving in front of the shops, the park beyond the crossing road
    put(1822, 645, 40, (K) => { K.geo(new THREE.CylinderGeometry(1, 1, 0.02, 22), 0x6a9048, 1822, 0.014, 645, 0, 0, 0, 36, 1, 11); K.geo(new THREE.CylinderGeometry(1, 1, 0.02, 22), 0x5a8a9a, 1822, 0.03, 645, 0, 0, 0, 30, 1, 7.5); for (let i = 0; i < 6; i++) tree(K, 1792 + i * 12, 656 + (i % 2) * 3, 9 + (i % 3) * 2, 3, i); }); rects.push([1794, 1850, 639, 652]);
    
    put(2200, 730, 40, (K) => { for (let i = 0; i < 7; i++) tree(K, 2182 + (i % 3) * 13, 690 + i * 14, 9 + (i % 3) * 2, 3.2, i); K.geo(new THREE.CylinderGeometry(1, 1, 0.02, 20), 0x5a8a9a, 2206, 0.03, 745, 0, 0, 0, 9, 1, 26); });
    // the S109's viaduct over the A9 is up, of course
    barriers(K, 1216, 668, 1244, 668); barriers(K, 1218, 641, 1244, 641);
    // ---- the signs: [lines, width, height, x, y, z, turn]; posts under them
    const Y = '#ffe14a', RD = '#ff5a6a', board = (L, w, h, x, y, z, ry, bg) => { sign(L, w, h, x, y, z, ry, bg); const c = Math.cos(ry), s = Math.sin(ry); for (const d of [-w * 0.36, w * 0.36]) K.box(0.1, y - h / 2 + 0.3, 0.1, 0x8a8e94, x + c * d - s * 0.08, (y - h / 2 + 0.3) / 2, z - s * d - c * 0.08); };
    board([['KAASHART P →', 60, Y], ['S109 →', 44], ['S108 · A10 ↑', 44]], 3.6, 2, 1914.6, 2.9, 706, Math.PI); board([['S108', 60, Y], ['A10 · Ring ↑', 46], ['S109 →', 46]], 3.4, 2, 1998, 2.9, 934, Math.PI); board([['S108 → A10', 60, Y], ['Ring Amsterkaas', 40]], 3.8, 1.6, 2086.5, 2.8, 1218, Math.PI);
    board([['KAASHART · A9 ↑', 54, Y], ['S109 ←', 46]], 3.4, 1.6, 2057, 2.7, 1018, 0); board([['A9 →', 64, RD], ['Badkaasdorp →', 44], ['KAASHART P ←', 44, Y]], 3.4, 2, 1956.6, 2.9, 757, 0);
    board([['KAASHART P ↑', 60, Y], ['S108 · A9 ↑', 46]], 3.6, 1.6, 1262, 2.7, 714, -Math.PI / 2); board([['KAASHART →', 60, Y], ['S109 afgesloten ↑', 40]], 3.6, 1.6, 1236, 2.7, 748, 0); board([['S109 → A10', 60, Y], ['Ring Amsterkaas', 40]], 3.8, 1.6, 1243.5, 2.8, 1218, Math.PI);
    board([['S109', 60, Y], ['A10 ←', 46], ['KAASHART →', 46]], 3.4, 2, 1258, 2.9, 935, Math.PI / 2); board([['S108', 60, Y], ['A10 →', 46], ['A9 · KAASHART ←', 46]], 3.4, 2, 1978, 2.9, 1000, -Math.PI / 2);
    board([['P', 96], ['KAASHART', 40, Y]], 1.8, 2.2, 1806, 2.8, 729, Math.PI, '#1a52b8'); board([['P garage', 60], ['← 412 vrij', 44, Y]], 2.6, 1.6, 1856.5, 2.6, 730.8, -Math.PI / 2, '#1a52b8');
    for (const m of mall.build(put, { H1: BLOCKS[0], H2: BLOCKS[2], H3: BLOCKS[3], GAR, LOT })) { grp.add(m); fronts.push(m); } // KAASHART's fronts, its square and its flags
    tick(0, { x: 1978, z: 640, h: 0, v: 0 }, true); return grp;
  }

  // ---- the traffic: two loops round the four big roads, everybody turning right one way and left the other
  function loops() { const off = (Q, o, rev, s0, s1) => { const a = []; for (let s = s0; s <= s1; s += 4) { const p = rampAt(Q, s), k = rev ? -1 : 1; a.push([p.x - p.tz * o * k, p.z + p.tx * o * k]); } return rev ? a.reverse() : a; }; // o: metres right of the way you drive
    const arc = ([x, z, r], a0, a1) => { const n = Math.ceil(Math.abs(a1 - a0) / 0.35); return Array.from({ length: n - 1 }, (_, i) => { const a = a0 + (a1 - a0) * (i + 1) / n; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; }); }, sz = (Q, z) => { let s = 0; while (s < Q.L && rampAt(Q, s).z < z) s += 2; return s; }, PI = Math.PI, { N, M0, M1, X1, X2, X3, S0, S1 } = M;
    const one = [...off(N, 1.7, false, 34, N.L - 30), ...off(M0, 1.6, false, sz(M0, 752), M0.L - 3), ...arc(ROT.R1, -1.9, -2.9), ...off(X1, 1.8, false, 6, X1.L - 4), ...arc(ROT.R3, -0.2, -PI + 0.2), ...off(X2, 1.8, false, 4, X2.L - 4), ...arc(ROT.R4, -0.2, -PI + 0.2), ...off(X3, 1.8, false, 4, X3.L - 26), ...off(S1, 1.5, true, sz(S1, 722), sz(S1, 918))];
    const two = [...off(N, 1.7, true, 22, N.L - 18), ...off(S0, 1.6, false, sz(S0, 720), sz(S0, 920)), ...off(X3, 1.8, true, 4, X3.L - 12), ...arc(ROT.R4, PI - 0.2, 0.2), ...off(X2, 1.8, true, 4, X2.L - 4), ...arc(ROT.R3, PI - 0.2, 0.2), ...off(X1, 1.8, true, 6, X1.L - 4), ...arc(ROT.R1, PI - 0.3, -1.2), ...off(M1, 1.6, true, sz(M1, 752), M1.L - 3)];
    return [one, two].map((P) => smooth([...P, P[0]])); }
  let LOOP = null;
  function traffic(dt, B) {
    if (!fleet) { LOOP = LOOP || loops(); fleet = Array.from({ length: low ? 6 : 12 }, (_, i) => { const K = build.kit(); car(K, { x: 0, z: 0, a: 0, c: (i * 4 + 1) % 9 }); const m = K.build(); m.visible = false; grp.add(m); return { m, Q: LOOP[i % 2], s: 0, v: 0, top: 9.5 + (i % 4), i, hit: 0, on: false, p: { x: 0, z: 0, tx: 0, tz: 1 } }; }); }
    const fx = Math.sin(B.h), fz = Math.cos(B.h);
    for (const c of fleet) { let d = Math.hypot(c.p.x - B.x, c.p.z - B.z);
      if (!c.on || d > 235) { c.on = false; for (let t = 0; t < 6 && !c.on; t++) { const s = Math.random() * c.Q.L, p = rampAt(c.Q, s), e = Math.hypot(p.x - B.x, p.z - B.z); if (e > 165 && e < 225 && !fleet.some((o) => o !== c && o.on && Math.hypot(o.p.x - p.x, o.p.z - p.z) < 16)) { c.on = true; c.s = s; c.v = c.top; c.p = p; d = e; } } c.m.visible = c.on; if (!c.on) continue; } // out of the mist: back in, somewhere else
      const p = c.p, n = rampAt(c.Q, (c.s + 9) % c.Q.L), bend = p.tx * n.tx + p.tz * n.tz; let want = bend < 0.93 ? Math.min(c.top, 5.5) : c.top;
      const dx = B.x - p.x, dz = B.z - p.z, ax = dx * p.tx + dz * p.tz, l0 = dx * p.tz - dz * p.tx, face = fx * p.tx + fz * p.tz < 0.3; c.o = c.o || 0; c.o += Math.max(-1.6 * dt, Math.min(1.6 * dt, (face && ax > -7 && ax < 32 && l0 > -1 && l0 < 3.2 ? Math.min(2.6, Math.max(0, 2.3 - l0)) : 0) - c.o)); const la = Math.abs(l0 + c.o); // l0: how far left of its lane Eddy is; o: over to the right for him when he comes the other way in the middle of the road
      if (ax > 0 && ax < 8 + c.v * 1.5 && la < 2.15) { want = Math.min(want, Math.max(0, (ax - 6.5) * 0.7)); if (c.v < 0.4) c.wait = (c.wait || 0) + dt; } else c.wait = 0; // Eddy is in front: brake
      if (c.wait > 2.5) { c.wait = 0; c.back = 3; } if (c.push > 0) { c.push -= dt; want = Math.max(want, Math.min(14, B.v + 1.5)); } if (c.back > 0) { c.back -= dt; want = -2.4; } // nose to nose for too long: they give up and back off, so nobody is ever stuck
      for (const o of fleet) { if (o === c || !o.on) continue; const ex = o.p.x - p.x, ez = o.p.z - p.z, a = ex * p.tx + ez * p.tz, l = Math.abs(ex * p.tz - ez * p.tx); if (a > 0 && a < 7 + c.v && l < 2.2 && (o.Q === c.Q || o.i < c.i)) want = Math.min(want, Math.max(0, o.Q === c.Q ? o.v - 1 : 0, (a - 6) * 0.6)); }
      c.v += Math.max(-9 * dt, Math.min(3 * dt, want - c.v)); c.s = (c.s + c.v * dt + c.Q.L) % c.Q.L; c.p = rampAt(c.Q, c.s); c.hit -= dt;
      const h = Math.atan2(c.p.tx, c.p.tz); let t = h - c.m.rotation.y; t = Math.atan2(Math.sin(t), Math.cos(t)); c.m.position.set(c.p.x - c.p.tz * c.o, 0.05, c.p.z + c.p.tx * c.o); c.m.rotation.y += d > 160 ? t : t * Math.min(1, dt * 8);
      if (c.ow) { c.o = Math.max(-1.2, Math.min(2.8, c.o + c.ow * dt)); c.ow *= Math.exp(-4 * dt); if (Math.abs(c.ow) < 0.05) c.ow = 0; } if (d < 9) touch(c, B, dt); }
  }

  // Eddy's van against one of them (js/botsing.js): they share their speed once and push along together. The car keeps to its line, so
  // it takes what lies along it as speed and the rest as a step aside (o, to its right)
  const TV = { h: 2.5, w: 1 }, TC = { h: 2.1, w: 0.88 };
  function touch(c, B, dt) { const p = c.p, sn = Math.sin(B.h), cs = Math.cos(B.h), sl = B.sl || 0; TV.x = B.x; TV.z = B.z; TV.ux = sn; TV.uz = cs; TC.x = c.m.position.x; TC.z = c.m.position.z; TC.ux = p.tx; TC.uz = p.tz;
    const q = boxHit(TV, TC); if (!q) return; const al = q.nx * p.tx + q.nz * p.tz, side = Math.abs(al) < 0.5, close = -((sn * B.v + sl * cs - p.tx * c.v) * q.nx + (cs * B.v - sl * sn - p.tz * c.v) * q.nz), part = side ? 0.7 : 0, w = share(close + part, MASS.van, MASS.car), first = !(c.hit > 0); c.hit = 0.7;
    if (close + part > 0) { shoveVan(B, q.nx * w.a, q.nz * w.a); c.v -= al * w.b; c.ow = (c.ow || 0) + (q.nx * p.tz - q.nz * p.tx) * w.b; }
    if (side) slideAlong(B, Math.atan2(p.tx, p.tz), dt); else if (al < 0 && sn * p.tx + cs * p.tz > 0.7) c.push = 1.4; // hit from behind: he puts his foot down
    const e = ease(q.d, dt); B.x += q.nx * e; B.z += q.nz * e; if (first && close > 2 && g.bump) g.bump(close); }

  function tick(dt, B, all) {
    if (!grp) return; const dist = (c) => Math.hypot(c.x - B.x, c.z - B.z) - c.r;
    const make = (c, steps) => { const K = build.kit().detail(); for (const f of c.list) f(K); const b = K.buildSteps(steps); return { c, b, i: 0, n: steps }; }, done = (j) => { j.c.mesh = j.b.mesh(); if (j.c.mesh) { j.c.mesh.matrixAutoUpdate = false; grp.add(j.c.mesh); } j.c.busy = false; };
    if (all) for (const c of chunks.values()) if (!c.mesh && dist(c) < 170) { const j = make(c, 1); j.b.steps[0](); done(j); }
    if (job) { job.b.steps[job.i++](); if (job.i >= job.n) { done(job); job = null; } }
    else { let best = null, bd = 235; for (const c of chunks.values()) { if (c.mesh) continue; const d = dist(c); if (d < bd) { bd = d; best = c; } } if (best) { best.busy = true; job = make(best, 5); } } // one block at a time, a slice a frame
    for (const c of chunks.values()) if (c.mesh) { const d = dist(c); c.mesh.visible = d < 215; if (d > 420) { c.mesh.removeFromParent(); c.mesh.geometry.dispose(); c.mesh = null; } }
    for (const m of fronts) { const q = m.geometry.boundingSphere; m.visible = Math.hypot(q.center.x - B.x, q.center.z - B.z) - q.radius < 215 && m.userData.need.every((c) => c.mesh); } // never a window before its wall
    if (Math.hypot(B.x - bx, B.z - bz) > 8) { bx = B.x; bz = B.z; const near = []; for (const r of rects) { const d = Math.max(r[0] - bx, bx - r[1], r[2] - bz, bz - r[3]); if (d < 45) near.push([d, r]); } near.sort((a, b) => a[0] - b[0]); bank.forEach((q, i) => { const r = near[i] ? near[i][1] : [9e5, 9e5 + 1, 9e5, 9e5 + 1]; q.minx = r[0]; q.maxx = r[1]; q.minz = r[2]; q.maxz = r[3]; }); }
    if (dt && B.z > 612) traffic(dt, B); else if (fleet) for (const c of fleet) { c.on = false; c.m.visible = false; }
  }
  // which way the road runs under the van, for its steering (js/stuur.js): heading h and bend k, or null off the roads. The few lines
  // near him are looked up again every 6 m; extra: roads that are not in this file (the lane off the afrit)
  const ALL = [...SK.map((k) => [S[k], HW]), ...MK.map((k) => [ROT[k] ? lineOf(Array.from({ length: 57 }, (_, i) => [ROT[k][0] + Math.cos((i - 4) / 24 * Math.PI) * ROT[k][2], ROT[k][1] + Math.sin((i - 4) / 24 * Math.PI) * ROT[k][2]])) : M[k], WID[k]])], extra = [], DIR = { h: 0, k: 0 }; let cand = [], cx = 1e9, cz = 1e9;
  function wayAt(B) { if (Math.hypot(B.x - cx, B.z - cz) > 6) { cx = B.x; cz = B.z; cand = []; for (const [Q, w] of [...ALL, ...extra]) { let bd = 1e9, bi = 0; for (let i = 0; i < Q.P.length; i++) { const d = Math.hypot(Q.P[i][0] - cx, Q.P[i][1] - cz); if (d < bd) { bd = d; bi = i; } } if (bd < w + 9) cand.push([Q, w, bi]); } }
    let be = 9; for (const [Q, w, at] of cand) { let bd = 1e9, bi = 0; for (let i = Math.max(0, at - 9); i <= Math.min(Q.P.length - 1, at + 9); i++) { const d = Math.hypot(Q.P[i][0] - B.x, Q.P[i][1] - B.z); if (d < bd) { bd = d; bi = i; } } if (bd > w + 0.8 || bi === 0 || bi === Q.P.length - 1) continue;
      const s = Q.cum[bi], p = rampAt(Q, s - 5), q = rampAt(Q, s + 5), h = Math.atan2(p.tx + q.tx, p.tz + q.tz), e = Math.abs(Math.asin(Math.max(-1, Math.min(1, Math.sin(h - B.h))))); if (e < be) { be = e; DIR.h = h; DIR.k = Math.atan2(p.tz * q.tx - p.tx * q.tz, p.tx * q.tx + p.tz * q.tz) / Math.max(4, Math.min(Q.L, s + 5) - Math.max(0, s - 5)); } }
    return be < 9 ? DIR : null; }
  // the lanes of all of it, for the arrows on the road (js/rijstrook.js): on the right in the two-way streets, the right-hand lane of the S-roads
  function lanes() { const A = [], turn = true, off = (Q, o, rev) => { const n = Math.ceil(Q.L / 3), k = rev ? -1 : 1, P = Array.from({ length: n + 1 }, (_, i) => { const p = rampAt(Q, Q.L * i / n); return [p.x - p.tz * o * k, p.z + p.tx * o * k]; }); return rev ? P.reverse() : P; };
    for (const k of SK) A.push({ p: off(S[k], 1.35, false), turn }, { p: off(S[k], 1.35, true), turn });
    for (const k of MK) { if (ROT[k]) { const [x, z, r] = ROT[k]; A.push({ p: roundabout(x, z, r + 0.4), loop: true }); continue; } const one = ONE.indexOf(k); if (one >= 0) A.push({ p: off(M[k], 1.65, one % 2 === 1) }); else A.push({ p: off(M[k], 1.75, false), turn }, { p: off(M[k], 1.75, true), turn }); }
    return A; }
  const nearQ = (Q, x, z) => { let d = 1e9; for (let i = 0; i < Q.P.length; i += 2) d = Math.min(d, Math.hypot(Q.P[i][0] - x, Q.P[i][1] - z)); return d; };
  // where the van is, for the HUD: an S-road, the mall or the streets; and the end of an S-road, where the A10 takes over
  const where = (x, z) => { const on = (K, m) => K.some((k) => nearQ(M[k], x, z) < m); return on(['M0', 'M1', 'M2', 'M3', 'M4', 'M5', 'R1', 'R2'], 7) ? 'S108' : on(['S0', 'S1'], 7) ? 'S109' : on(['N', 'G'], 9) || (x > 1600 && x < 1860 && z > 690 && z < 790) ? 'KAASHART' : ''; };
  const portal = (B) => (B.z > PORT && Math.cos(B.h) * Math.sign(B.v || 1) > 0 ? (B.x > 1700 ? 'S108' : 'S109') : null);
  return { build, roads, tick, prep, where, portal, wayAt, lanes, extra, S, M, rects, get rows() { return rows; }, get cars() { return cars; }, get chunks() { return chunks; }, get fleet() { return fleet; }, get flats() { return flats; } };
}
