// Eddy's house off the A9 (2026-12-24, Tristan: "when Eddy buys his house it's right next to the highway A9, like you take the
// exit and the house is there", two Street View photos of the house, then two of the slip road: "It's the house here closest to
// the highway, use this for reference and the rest of the roads and stuff"). Afrit 3 of the A9 (js/rit.js, only on this trip):
// before the ramp climbs a lane forks off on the right, and the gable of the end house stands straight ahead, right beside the
// slip road. Along the ramp a white noise wall on concrete barriers starts at the house. Round it: a black mesh fence, the
// roadworks that never end, big trees and a brick flat. Behind the row a street runs to the crossing road and back to the A9.
// Everything static goes into the strip's one scenery mesh; the two roads are two extra draws.
import { blobGeo } from './richtex.js';
import { syncCharacters } from './characters.js';
import { mk } from './buurtfolk.js';

// the neighbours of the Kardemomflat: the first five are alive and have names, the rest are baked. arms: [right, left] as [x, z]
const LEAN = [[-0.55, 0], [-0.55, 0]], FILM = [[-1.1, 0], [-0.9, 0]], CHAI = [[-0.75, 0], [0, 0]], POINT = [[-1.15, 0], [-0.3, 0]];
const NEIGH = [
  { name: 'Rajesh', look: { skin: 0xa87048, hair: 0x14100e, hs: 'normal', stache: 1, body: 'stocky', shirt: 0x2a6aa8, pants: 0x2a2a30, glasses: 1 } },
  { name: 'Priya', look: { fem: 1, skin: 0xb88058, hair: 0x120e0c, hs: 'long', shirt: 0xc8325a, pants: 0x2a3a6a } },
  { name: 'Uncle Suresh', look: { skin: 0x8a5a3a, hair: 0xb8b4ac, hs: 'normal', stache: 1, body: 'fat', shirt: 0xf0ead8, pants: 0x6a5a4a } },
  { name: 'Arjun', look: { skin: 0x9a6440, hair: 0x100c0a, hs: 'slick', beard: 0x14100e, shirt: 0x1a5ab8, pants: 0x3a4a6a } },
  { name: 'Sunita', look: { fem: 1, skin: 0xa06a44, hair: 0x1a1412, hs: 'long', body: 'stocky', shirt: 0xe8941a, pants: 0x8a2a5a, robe: 1 } },
  { arms: LEAN, look: { skin: 0xa87048, hair: 0x120e0c, hs: 'normal', shirt: 0xf4f2ec, pants: 0x2a2a30, stache: 1 } },
  { arms: FILM, look: { fem: 1, skin: 0xb07a50, hair: 0x120e0c, hs: 'long', shirt: 0x1a8a7a, pants: 0x1a8a7a, robe: 1 } },
  { arms: CHAI, look: { skin: 0x8e5c3a, hair: 0x9a968e, hs: 'normal', glasses: 1, body: 'stocky', shirt: 0x7a4a3a, pants: 0x3a3a40 } },
  { arms: LEAN, look: { fem: 1, skin: 0x9a6440, hair: 0x14100e, hs: 'long', shirt: 0xd8a01a, pants: 0x7a2a4a, robe: 1 } },
  { arms: POINT, look: { skin: 0xb07a50, hair: 0x100c0a, hs: 'curly', shirt: 0x3a7a4a, pants: 0x3a4a6a } },
  { arms: LEAN, look: { skin: 0x8a5838, hair: 0x100c0a, hs: 'buzz', beard: 0x14100e, body: 'fat', shirt: 0x8a2a3a, pants: 0x2a2a30 } },
  { arms: CHAI, look: { fem: 1, skin: 0xa87048, hair: 0xa8a49c, hs: 'long', glasses: 1, body: 'stocky', shirt: 0x7a3a8a, pants: 0x7a3a8a, robe: 1 } },
  { arms: FILM, look: { skin: 0x9e6844, hair: 0x120e0c, hs: 'normal', glasses: 1, shirt: 0x4a5a6a, pants: 0x2a2a30 } },
  { arms: LEAN, look: { fem: 1, skin: 0xb88058, hair: 0x14100e, hs: 'long', shirt: 0x2a4aa8, pants: 0x2a2a30 } },
  { arms: LEAN, look: { skin: 0xa06a44, hair: 0x14100e, hs: 'slick', shirt: 0xe07a2a, pants: 0x4a4a52 } },
].map((n) => ({ ...n, look: mk({ calm: 0.6, ...n.look }) }));
const HI = ['He is home! Everybody, he is home!', 'Eddy bhai! What is in the van today?', 'That is turmeric. I smell it from the fourth floor.', 'Nice chimney, neighbour! We were just discussing it.', 'You parked crooked. We all saw it.', 'Come up for chai! Second floor, all doors.', 'Your cumin is good. My mother says: not good enough.', 'We are not watching. We live here.', 'Three minutes later than yesterday, Eddy!'];
const BYE = ['Where is he going? Somebody write it down.', 'Drive safe, Eddy bhai! We watch the house!', 'Bring cardamom! The green one!', 'Left at the end, then up! We checked!', 'He forgot to close the gate. No, it is closed.', 'Bye Eddy! Same time tomorrow?'];

export const VPARK = { x: 1980, z: 629 }; // the paving beside the gable: the yellow ring
export const VJOIN = { x: 2156, z: 752 }; // where the street behind the house meets the crossing road

// g: the strip's geometry and paint tools from js/rit.js
export function createHoekhuis(g) {
  const { THREE, RAMP_S, PROF_S, rampAt, padR, lineOf, bez, band, stripe, dashes, flatLine, arrow, haai, groundAt, solid: newSolid, roadMat } = g;
  const sols = [], pool = []; let used = 0;
  const solid = (minx, maxx, minz, maxz) => { let q = pool[used]; if (q) Object.assign(q, { minx, maxx, minz, maxz }); else pool.push(q = newSolid(minx, maxx, minz, maxz)); used++; return q; }; // the scenery is built again every trip, the solids are kept
  const curve = (a, b, c, d, n) => Array.from({ length: n + 1 }, (_, i) => bez(a, b, c, d, i / n));
  const FORK = lineOf(curve([1912, 608], [1945, 609], [1955, 625], [1972, 628], 28)); // off the afrit, still on the flat
  const STREET = lineOf([...curve([1978, 634], [1978, 664], [1978, 685], [2006, 687], 34), ...curve([2006, 687], [2060, 691], [2100, 752], [2156, 752], 60).slice(1)]); // between the house and the flat, then to the crossing road
  const FR = 0xf4f2ec, GLS = 0x4a5868, CON = 0xc2bdb2, STEEL = 0x8a8e94;
  const prism = (len, depth, h) => { const sh = new THREE.Shape(); sh.moveTo(-depth / 2, 0); sh.lineTo(depth / 2, 0); sh.lineTo(0, h); sh.closePath(); const q = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); q.translate(0, 0, -len / 2); q.rotateY(Math.PI / 2); return q; }; // a gable: the triangle across z, its length along x
  // a concrete barrier (New Jersey profile), 3.9 m, its length along x
  const JER = (() => { const sh = new THREE.Shape(); for (const [i, [x, y]] of [[-0.32, 0], [0.32, 0], [0.32, 0.1], [0.16, 0.38], [0.1, 0.95], [-0.1, 0.95], [-0.16, 0.38], [-0.32, 0.1]].entries()) sh[i ? 'lineTo' : 'moveTo'](x, y); sh.closePath(); const q = new THREE.ExtrudeGeometry(sh, { depth: 3.9, bevelEnabled: false }); q.translate(0, 0, -1.95); q.rotateY(Math.PI / 2); return q; })();
  // a road sign's plate facing the driver who comes from the west: n corners, up or down
  const plate = (K, n, r, col, x, y, z, rot = 0) => { const q = new THREE.CylinderGeometry(r, r, 0.04, n); q.rotateY(rot); q.rotateZ(Math.PI / 2); K.geo(q, col, x, y, z); };

  // a row of 1950s houses along x, fronts to the north: brick, orange pantiles, dormers. w: the widths; mine: Eddy's end house
  function row(K, x0, w, zf, mine) {
    const D = 9, W2 = 5.6, RH = 3.0, BR = 0x9c8068, BR2 = 0x8e7460, TILE = 0xd2582e, PNL = 0xe6e4de, CLAD = [0x3a6a54, FR, 0x3a4252, FR, 0x4a4e56];
    const W = w.reduce((a, b) => a + b, 0), x1 = x0 + W, cx0 = (x0 + x1) / 2, zc = zf + D / 2, slope = Math.atan2(RH, D / 2 + 0.45), sl = Math.hypot(RH, D / 2 + 0.45);
    K.box(W, W2, D, BR, cx0, W2 / 2, zc); K.box(W + 0.1, 0.3, D + 0.1, 0x6a5a4a, cx0, 0.15, zc); // brick walls, a dark plinth
    for (let y = 0.45; y < W2 - 0.1; y += 0.5) K.box(W + 0.02, 0.03, D + 0.02, 0x7a604c, cx0, y, zc); // brick coursing
    K.geo(prism(W, D, RH), BR2, cx0, W2, zc); // the gable brick (only the ends show)
    for (const s of [-1, 1]) { K.box(W + 0.5, 0.16, sl, TILE, cx0, W2 + RH / 2 + 0.02, zc + s * (D / 4 + 0.22), 0, s * slope); K.box(W + 0.5, 0.14, 0.18, FR, cx0, W2 - 0.05, zc + s * (D / 2 + 0.42)); } // the pantile slopes, the gutters
    K.box(W + 0.5, 0.18, 0.3, 0xb84a26, cx0, W2 + RH + 0.05, zc); // the ridge tiles
    let x = x0; w.forEach((hw, i) => { const cx = x + hw / 2, own = mine && !i;
      // the upper floor: one wide window over a white panel; the ground floor: two windows (Eddy's: the sliding doors); the back the same, plainer
      for (const s of [-1, 1]) { const zw = s < 0 ? zf : zf + D, q = (d) => zw + s * d; K.box(hw - 1.6, 1.0, 0.08, PNL, cx, 2.75, q(0.04)); K.box(hw - 1.6, 1.9, 0.08, FR, cx, 4.3, q(0.04)); K.box(hw - 1.9, 1.7, 0.06, GLS, cx, 4.3, q(0.09));
        for (const dx of [-(hw - 1.9) / 6, (hw - 1.9) / 6]) K.box(0.07, 1.7, 0.08, FR, cx + dx, 4.3, q(0.12));
        K.box(hw - 1.6, 2.0, 0.08, FR, cx, 1.15, q(0.04)); K.box(hw - 1.9, 1.8, 0.06, own ? 0x5a6a78 : GLS, cx, 1.15, q(0.09)); K.box(0.07, 1.8, 0.08, FR, cx, 1.15, q(0.12)); }
      { const dy = W2 + 1.15, dz = zf + 1.5, dw = hw - 2.2, cl = CLAD[i % CLAD.length]; K.box(dw, 1.5, 2.2, cl, cx, dy, dz + 0.3); K.box(dw + 0.3, 0.16, 2.6, own ? FR : cl, cx, dy + 0.83, dz + 0.3); // the flat dormer in the front slope
        K.box(dw - 0.4, 1.0, 0.06, FR, cx, dy, dz - 0.82); K.box(dw - 0.6, 0.86, 0.05, GLS, cx, dy, dz - 0.86); for (const dx of [-dw / 6, dw / 6]) K.box(0.06, 0.86, 0.06, FR, cx + dx, dy, dz - 0.9); }
      if (i) { K.cyl(0.07, 0.07, W2, FR, x, W2 / 2, zf - 0.08, 6); K.box(0.9, 1.5, 0.7, BR2, x, W2 + RH + 0.55, zc + 0.6); K.box(1.0, 0.12, 0.8, 0x6a5a4a, x, W2 + RH + 1.32, zc + 0.6); } // drainpipe and a chimney on every party wall
      x += hw; });
    // the west gable: the chimney up the middle
    const gx = x0 - 0.05; K.box(0.7, W2 + RH + 1.3, 1.3, BR2, gx - 0.3, (W2 + RH + 1.3) / 2, zc); K.box(0.85, 0.16, 1.45, 0x6a5a4a, gx - 0.3, W2 + RH + 1.38, zc);
    sols.push(solid(x0 - 0.6, x1, zf - 0.1, zf + D + 0.1));
    if (!mine) return;
    // Eddy's: a steel balcony with a white door on the gable, a little window low down
    const zb = zc - 2.6; K.box(0.08, 2.1, 0.95, FR, gx - 0.04, 4.1, zb); K.box(0.05, 1.9, 0.75, 0xe8ecef, gx - 0.08, 4.1, zb);
    K.box(1.5, 0.08, 2.4, 0x7a7e84, gx - 0.75, 3.05, zb); for (const dz of [-1.2, 1.2]) for (const y of [3.55, 4.0]) K.box(1.5, 0.05, 0.05, 0x7a7e84, gx - 0.75, y, zb + dz); for (const y of [3.3, 3.55, 3.8, 4.03]) K.box(0.05, 0.05, 2.4, STEEL, gx - 1.5, y, zb); for (const dz of [-1.2, 0, 1.2]) K.box(0.06, 1.0, 0.06, STEEL, gx - 1.5, 3.55, zb + dz);
    for (const dz of [-1.0, 1.0]) K.box(0.08, 1.4, 0.08, 0x6a6e74, gx - 0.75, 2.4, zb + dz, 0, 0, 0.6);
    K.box(0.06, 0.9, 0.7, FR, gx - 0.04, 1.2, zc + 2.6); K.box(0.04, 0.75, 0.55, GLS, gx - 0.08, 1.2, zc + 2.6);
  }

  function tree(K, x, z, h, r, i) { K.cyl(0.22, 0.38, h * 0.45, 0x5e4a36, x, h * 0.22, z, 7); const C = [0x3f6a2a, 0x4a7630, 0x57803a]; for (let k = 0; k < 5; k++) { const a = i * 1.7 + k * 2.4, q = k ? r * 0.55 : 0; K.geo(blobGeo(1 + ((i + k) % 5), 1), C[(i + k) % 3], x + Math.cos(a) * q, h * (0.4 + k * 0.12), z + Math.sin(a) * q, 0, a, 0, r * (1 - k * 0.1), r * (1.05 - k * 0.08), r * (1 - k * 0.1)); } }
  const bush = (K, x, z, r, i) => K.geo(blobGeo(1 + (i % 5), 1), [0x4f7a34, 0x3f6a2a, 0x6a8f42][i % 3], x, r * 0.6, z, 0, i, 0, r, r * 0.9, r);
  function lamp(K, x, z, y = 0, dir = -1) { K.cyl(0.07, 0.13, 9.5, STEEL, x, y + 4.75, z, 8); K.box(0.1, 0.1, 1.4, STEEL, x, y + 9.45, z + dir * 0.6); K.box(0.32, 0.14, 0.8, 0x5a5e64, x, y + 9.45, z + dir * 1.5); }
  function bouwhek(K, x0, z0, x1, z1) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 3.4)), ry = -Math.atan2(z1 - z0, x1 - x0); // construction fence: panels of tube and wire on concrete feet
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, w = l / n - 0.1; for (const y of [0.25, 1.95]) K.box(w, 0.05, 0.05, 0xa8acb2, x, y, z, ry); for (let k = 0; k <= 6; k++) { const o = (k / 6 - 0.5) * w; K.box(k % 6 ? 0.02 : 0.05, 1.75, 0.03, 0xa8acb2, x + Math.cos(ry) * o, 1.1, z - Math.sin(ry) * o, ry); } K.box(0.7, 0.14, 0.24, 0x9a958c, x - Math.cos(ry) * w / 2, 0.07, z + Math.sin(ry) * w / 2, ry + Math.PI / 2); } }
  function barriers(K, x0, z0, x1, z1, hard = true) { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 4)), ry = -Math.atan2(z1 - z0, x1 - x0); for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u; K.geo(JER, CON, x, 0, z, 0, ry + (i % 3 - 1) * 0.012, 0); if (hard) sols.push(solid(x - 2, x + 2, z - 0.5, z + 0.5)); } }

  // the Kardemomflat (Tristan 2026-12-24: "The flat has to be closer to his house and there should be many Indian people watching his
  // house from the balcony's", then drew where it goes: "Move the flat here like this"): a long block on the near side of the street,
  // one short end at the paving, the long front across the street from Eddy's gable. Balconies on both of those sides
  const FL = { x0: 1961.2, D: 11, H: 15, z0: 634.6, L: 37 }, SPOTS = []; // SPOTS: where the neighbours stand, [x, y, z, outward yaw]
  function flat(K, sign) {
    const { x0, D, H, z0, L } = FL, x1 = x0 + D, z1 = z0 + L, cx = x0 + D / 2, cz = z0 + L / 2, WASH = [0xe8a33d, 0xc83a5a, 0x2a7a8a, 0xf4f2ec, 0x7a3a8a, 0x3a9a5a]; SPOTS.length = 0;
    K.box(D, H, L, 0x7e6250, cx, H / 2, cz); for (let y = 0.6; y < H; y += 0.6) K.box(D + 0.02, 0.03, L + 0.02, 0x6a5040, cx, y, cz); K.box(D + 0.5, 0.45, L + 0.5, FR, cx, H + 0.2, cz); sols.push(solid(x0, x1 + 1.3, z0 - 1.3, z1));
    // one bay in the wall's own frame: a along the wall, o out of it
    const bay = (at, ry, f, k, n) => { const y = 1.6 + f * 2.95, B = (w, h, d, c, a, yy, o) => { const [x, z] = at(a, o); K.box(w, h, d, c, x, yy, z, ry); };
      B(2.8, 2.3, 0.1, FR, 0, y - 0.15, 0.03); B(1.0, 2.0, 0.08, GLS, -0.7, y - 0.15, 0.08); B(1.1, 1.4, 0.08, GLS, 0.6, y + 0.1, 0.08);
      if (!f) return;
      B(3.3, 0.14, 1.3, 0xdedad0, 0, y - 1.4, 0.65); B(3.3, 0.07, 0.07, FR, 0, y - 0.4, 1.28); for (let b = 0; b <= 11; b++) B(0.05, 0.95, 0.04, FR, -1.62 + b * 0.295, y - 0.87, 1.28); for (const e of [-1.63, 1.63]) B(0.05, 0.95, 1.2, 0xe8e6e0, e, y - 0.87, 0.65);
      if ((f + k) % 3 === 0) for (let q = 0; q < 3; q++) B(0.75, 0.7 + (q % 2) * 0.2, 0.03, WASH[(f * 2 + k + q) % 6], -1.0 + q * 0.95, y - 0.8, 1.35); // a wash over the railing
      else if ((f + k) % 3 === 1) for (let q = 0; q < 2; q++) { B(0.5, 0.2, 0.2, 0xa8583a, -0.9 + q * 1.7, y - 0.5, 1.4); B(0.44, 0.22, 0.24, q ? 0xf2a01a : 0x4f7a34, -0.9 + q * 1.7, y - 0.32, 1.4); } // flower boxes, marigolds
      for (let q = 0; q < 8; q++) if ((f + k) % 2) B(0.07, 0.09, 0.07, [0xffd36b, 0xff8a5a, 0x9ad0ff][q % 3], -1.5 + q * 0.43, y + 1.12 - Math.sin((q / 7) * Math.PI) * 0.16, 1.2); // a string of lights
      for (let q = 0; q < n; q++) { const [x, z] = at(-1.05 + (n > 1 ? q * 2.1 / (n - 1) : 1.05) + ((f * 7 + k * 3 + q) % 3 - 1) * 0.12, 0.84); SPOTS.push([x, y - 1.33, z, ry + Math.PI]); } };
    const window2 = (at, ry, y) => { for (const [w, h, d, c, a, o] of [[2.8, 1.9, 0.1, FR, 0, 0.03], [1.55, 1.6, 0.08, GLS, -0.5, 0.08], [0.8, 1.6, 0.08, 0x5a6a78, 0.85, 0.08]]) { const [x, z] = at(a, o); K.box(w, h, d, c, x, y, z, ry); } };
    for (let f = 0; f < 5; f++) { const y = 1.6 + f * 2.95;
      for (let k = 0; k < 5; k++) { const c = z0 + 3.7 + k * 7.4; bay((a, o) => [x1 + o, c - 1.7 + a], -Math.PI / 2, f, k, 3 - ((f + k) % 3 === 2 ? 1 : 0)); window2((a, o) => [x1 + o, c + 1.8 + a], -Math.PI / 2, y); // the long front, across the street from the house
        for (const q of [-1.8, 1.8]) window2((a, o) => [x0 - o, c + q + a], Math.PI / 2, y); } // the back: windows
      for (const [k, dx] of [[5, 2.9], [6, 7.9]]) bay((a, o) => [x0 + dx + a, z0 - o], 0, f, k, 3); } // the short end, at the paving
    sign([['KARDEMOMFLAT', 60, '#ffffff']], 6.4, 0.9, cx, 15.9, z0 - 0.2, Math.PI, '#5a4030'); sign([['KARDEMOMFLAT', 60, '#ffffff']], 6.4, 0.9, x1 + 0.2, 15.9, z0 + 8, Math.PI / 2, '#5a4030');
  }

  // ---- the neighbours: everybody on a balcony, everybody looking at Eddy's house, and at the Oofmobiel once it is near. A dozen
  // looks, each posed once and baked into an instanced mesh (two draws a look), five live ones on the nearest balconies who wave and shout
  let folk = null; const HOUSE = [1997, 635];
  function people() {
    const { deps } = g, low = !!deps.low, grp = new THREE.Group(), spots = SPOTS.map((q, i) => ({ q, d: Math.hypot(q[0] - VPARK.x, (q[1] - 2) * 2, q[2] - VPARK.z), i })).sort((a, b) => a.d - b.d);
    const live = [], used = new Set(); for (const s of spots) { if (live.length >= (low ? 2 : 5)) break; if (live.some((o) => Math.hypot(o.q[0] - s.q[0], o.q[2] - s.q[2]) < 1.9 && Math.abs(o.q[1] - s.q[1]) < 1)) continue; live.push(s); used.add(s.i); }
    const L = live.map((s, i) => { const p = deps.makePerson(NEIGH[i].look); grp.add(p); p.position.set(s.q[0], s.q[1], s.q[2]); return { p, q: s.q, name: NEIGH[i].name, wave: 0, h: s.q[3] }; });
    const rest = spots.filter((s) => !used.has(s.i)).filter((s, i) => !low || i % 2 === 0).sort((a, b) => a.i - b.i), looks = NEIGH.slice(5), N = low ? 6 : looks.length, sets = [];
    for (let k = 0; k < N; k++) { const mine = rest.filter((s, i) => (i + Math.floor(i / N) * 3) % N === k); if (!mine.length) continue; const list = mine.map((s) => ({ q: s.q, h: s.q[3], ph: s.i * 1.7, k: 0.94 + (s.i % 5) * 0.03 }));
      const meshes = bake(looks[k], grp, deps).map(([geo, mat]) => { const m = new THREE.InstancedMesh(geo, mat, list.length); m.frustumCulled = false; m.castShadow = false; grp.add(m); return m; }); sets.push({ list, meshes }); }
    return { grp, L, sets, t: 0, say: 1.2, n: 0, last: -1 };
  }
  function bake(n, grp, deps) { // one person, posed, as plain geometry
    const p = deps.makePerson(n.look), u = p.userData; grp.add(p); (n.arms || []).forEach(([x, z], i) => { u.arms[i].rotation.x = x; u.arms[i].rotation.z = z; }); const vis = []; for (let o = grp; o; o = o.parent) { vis.push([o, o.visible]); o.visible = true; }
    grp.updateMatrixWorld(true); syncCharacters(null); grp.updateMatrixWorld(true); u.body.updateMatrix(); const v = new THREE.Vector3(), w = new THREE.Vector3();
    const out = u.ps2.md.meshes.map((m) => { const src = m.geometry, geo = new THREE.BufferGeometry(), P = src.attributes.position, N = src.attributes.normal, pos = new Float32Array(P.count * 3), nor = new Float32Array(P.count * 3);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); w.fromBufferAttribute(N, i).multiplyScalar(0.01).add(v); m.applyBoneTransform(i, v); m.applyBoneTransform(i, w); v.applyMatrix4(u.body.matrix); w.applyMatrix4(u.body.matrix).sub(v).normalize(); v.toArray(pos, i * 3); w.toArray(nor, i * 3); }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', src.attributes.uv); if (src.index) geo.setIndex(src.index); return [geo, m.material]; });
    for (const [o, f] of vis) o.visible = f; grp.remove(p); return out;
  }
  const M4 = new THREE.Matrix4(), QT = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), PV = new THREE.Vector3(), SV = new THREE.Vector3();
  function show(on, parent) { if (on && !folk && SPOTS.length) { folk = people(); } if (!folk) return; if (on && folk.grp.parent !== parent) parent.add(folk.grp); folk.grp.visible = on; if (on) { folk.n = 0; folk.say = 1.2; } }
  // B: the van; leaving: Eddy drives off from home. Heads follow the van near the house, else the house itself
  function tick(dt, B, leaving) {
    if (!folk || !folk.grp.visible) return; const F = folk, dv = Math.hypot(B.x - 1974, B.z - 640); F.t += dt; if (dv > 170) return;
    const near = dv < 60, tx = near ? B.x : HOUSE[0], tz = near ? B.z : HOUSE[1], turn = (o, w) => { let a = Math.atan2(tx - o.q[0], tz - o.q[2]) - o.q[3]; a = Math.atan2(Math.sin(a), Math.cos(a)); a = o.q[3] + Math.max(-1.35, Math.min(1.35, a)) + w; let d = a - o.h; d = Math.atan2(Math.sin(d), Math.cos(d)); o.h += d * Math.min(1, dt * 2.5); };
    for (const S of F.sets) { S.list.forEach((o, i) => { turn(o, Math.sin(F.t * 0.5 + o.ph) * 0.1); QT.setFromAxisAngle(UP, o.h); M4.compose(PV.set(o.q[0], o.q[1], o.q[2]), QT, SV.set(o.k, o.k * (1 + Math.sin(F.t * 1.9 + o.ph) * 0.006), o.k)); for (const m of S.meshes) m.setMatrixAt(i, M4); }); for (const m of S.meshes) m.instanceMatrix.needsUpdate = true; }
    for (const o of F.L) { turn(o, 0); o.p.rotation.y = o.h; const a = o.p.userData.arms[0]; if (o.wave > 0) { o.wave -= dt; a.rotation.x = 0.03; a.rotation.z = -2.35 + Math.sin(F.t * 11) * 0.3; } else a.rotation.x = a.rotation.z = 0; }
    if (dv < 48 && (F.say -= dt) <= 0 && F.L.length) { const T = leaving ? BYE : HI, o = F.L[F.n % F.L.length], i = (F.start = F.start ?? Math.floor(Math.random() * T.length)) + F.n; F.n++; F.say = 2.6; o.wave = 1.8; if (F.n <= 6 && g.deps.personSay) g.deps.personSay(o.p, T[i % T.length], '#e8a33d', o.name); else F.say = 9; }
  }

  // roads: a mesh each, and their paint (the caller flushes the paint into the kit)
  function roads(add) {
    const y0 = () => 0.03, yS = (s, p) => groundRoad(p.x, p.z) + 0.02;
    const island = (s) => { if (s > 60) return 3.1; const a = rampAt(FORK, s), b = rampAt(RAMP_S, a.x - 1908); return Math.max(3.1, (a.z - b.z - 2.2) / Math.max(0.5, a.tx)); }; // tarmac under the hatching, up to the ramp's edge
    add(band(FORK, y0, island, () => 3.1, roadMat)); add(band(STREET, yS, () => 3, () => 3, roadMat));
    stripe(FORK, y0, () => -2.85, 0.13, 6, FORK.L); stripe(FORK, y0, () => 2.85, 0.13, 30, FORK.L);
    dashes(STREET, yS, () => 0, 0.12, 14, STREET.L - 12, 3, 5); for (const o of [-2.75, 2.75]) stripe(STREET, yS, () => o, 0.1, 6, STREET.L);
    // the mouth onto the afrit: shark teeth for whoever comes from the house, and the hatched island between the two
    { const p = rampAt(FORK, 26); for (let v = -2.4; v <= 2.4; v += 0.7) haai(p.x + p.tz * v, 0.09, p.z - p.tx * v, -p.tx, -p.tz); }
    for (let s = 34; s < 60; s += 3) { const a = rampAt(FORK, s), b = rampAt(RAMP_S, a.x - 1908), ax = a.x + a.tz * 3.2, az = a.z - a.tx * 3.2, bz = b.z + 2.6; if (az - bz > 0.7 && az - bz < 5) flatLine(ax, az, ax - 1.6, bz, 0.32, 0.085); }
    { const e = STREET.L - 1.4, p = rampAt(STREET, e), y = groundRoad(p.x, p.z) + 0.12; for (let v = -2.4; v <= -0.2; v += 0.6) haai(p.x + p.tz * v, y, p.z - p.tx * v, p.tx, p.tz); const q = rampAt(STREET, e - 12); arrow(q.x - q.tz * 1.5, groundRoad(q.x, q.z) + 0.1, q.z + q.tx * 1.5, q.tx, q.tz, -1); }
  }
  // the street climbs onto the foot of the crossing road's bank
  const ground = (x, z) => { const t = Math.max(0, Math.min(1, (x - 2142) / 11)); return t > 0 && x < 2156 && z > 747 && z < 757 ? groundAt(2156, z) * t * t * (3 - 2 * t) : 0; }; // also under the wheels (js/rit.js groundAt)
  const groundRoad = (x, z) => Math.max(0, groundAt(x, z), ground(x, z));

  function build(K, sign) {
    sols.length = 0; used = 0;
    // ---- the ground: rough grass and sand in the verge, klinkers beside the gable
    for (const [x, z, rx, rz, c, y] of [[1955, 633, 11, 5.5, 0xb8a47c, 0.010], [1944, 634, 9, 4, 0xb8a47c, 0.013], [1950, 631, 5, 2, 0x8aa05a, 0.017], [1961, 636, 5, 2.6, 0x7a9450, 0.02], [1941, 635.5, 4, 1.8, 0x93a866, 0.022]]) K.geo(new THREE.CylinderGeometry(1, 1, 0.012, 14), c, x, y, z, 0, 0.1, 0, rx, 1, rz);
    K.box(19, 0.05, 16, 0x8e8a84, 1977.5, 0.012, 630); for (let k = 0; k < 16; k++) K.box(19, 0.012, 0.05, 0x6e6a64, 1977.5, 0.04, 622.5 + k); for (let k = 0; k < 19; k++) K.box(0.04, 0.012, 16, 0x7a766f, 1968.5 + k, 0.039, 630); // klinkers
    // ---- the row: Eddy's end house, four neighbours; more of the same behind it
    row(K, 1991, [7.2, 7, 7, 7, 7], 630.5, true); row(K, 2041, [7, 7, 7, 7], 646, false); row(K, 1994, [7, 7, 7, 7], 700, false);
    // the gardens: a dark mesh fence round Eddy's, low hedges next door
    const BLK = 0x2a3230, fx = 1987.2, zN = 625.2, zS = 644; const mesh = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0), n = Math.round(l / 2.4); K.box(l, 1.7, 0.05, BLK, (x0 + x1) / 2, 0.88, (z0 + z1) / 2, ry); for (let i = 0; i <= n; i++) K.box(0.08, 1.9, 0.08, 0x161c1a, x0 + (x1 - x0) * i / n, 0.95, z0 + (z1 - z0) * i / n); };
    mesh(fx, zN, fx, 627.4); mesh(fx, 632.8, fx, zS); mesh(fx, zN, 1998, zN + 1.4); mesh(fx, zS, 2026, zS);
    K.box(0.08, 1.8, 4.2, 0x2a4a3e, fx, 0.95, 630.7); for (let k = 0; k < 9; k++) K.box(0.1, 1.7, 0.04, 0x22402f, fx, 0.95, 628.7 + k * 0.5); // the green sliding gate
    K.box(0.6, 2.1, 0.6, 0x8a4e3a, fx, 1.05, 628.0); K.box(0.7, 0.1, 0.7, 0x5a3a2a, fx, 2.15, 628.0); K.box(0.14, 0.4, 0.32, 0x2a2a2a, fx - 0.36, 1.15, 628.0); // the brick post with the mailbox
    sign([['3', 44, '#ffffff'], ['E. Jr.', 26, '#f2e6c8']], 0.46, 0.5, fx - 0.32, 1.72, 628.0, -Math.PI / 2, '#2a1a10');
    K.box(39, 0.03, 13, 0x6a8a48, 2007, 0.012, 637.5); // grass round the row
    for (let i = 0; i < 4; i++) K.box(0.5, 1.1, 2.6, 0x3f6a2a, 2005.2 + i * 7, 0.55, 629);
    bush(K, 1989, 641.5, 1.2, 1); bush(K, 1988.6, 634.6, 0.9, 2); K.box(2.2, 2.2, 2.4, 0x8a6a44, 1996, 1.1, 642.3); K.box(2.5, 0.14, 2.7, 0x4a4e56, 1996, 2.25, 642.3); // a shed
    // ---- the white noise wall on concrete barriers, from the house along the ramp to the top
    for (let s = 74, i = 0; s < RAMP_S.L - 36; s += 4, i++) { const p = rampAt(RAMP_S, s), o = padR() + 0.95, x = p.x - p.tz * o, z = p.z + p.tx * o, ry = -Math.atan2(p.tz, p.tx), y = PROF_S.y(s) - 0.05, up = Math.atan2(PROF_S.y(s + 2) - PROF_S.y(s - 2), 4);
      K.geo(JER, CON, x, y, z, 0, ry, up); K.box(3.94, 3.1, 0.12, i % 2 ? 0xf6f6f2 : 0xeeeeea, x, y + 2.45, z, ry, 0, up); K.box(0.12, 3.25, 0.2, 0xb8bcc2, x - Math.cos(ry) * 1.98, y + 2.45, z + Math.sin(ry) * 1.98, ry); for (const q of [-1, 0, 1]) K.box(0.03, 3.0, 0.14, 0xd0d2d0, x + Math.cos(ry) * q, y + 2.45, z - Math.sin(ry) * q, ry);
      sols.push(solid(x - 2, x + 2, z - 0.55, z + 0.55)); }
    { const a = rampAt(RAMP_S, 58), b = rampAt(RAMP_S, 73); barriers(K, a.x, a.z + 3.7, b.x, b.z + 3.85); } // and the bare barriers that run out in front of it
    // ---- the verge in front of the house: warning triangle, the yellow board, the schrikhek with its blue arrow
    const post = (x, z, h) => K.box(0.07, h, 0.07, STEEL, x + 0.06, h / 2, z);
    post(1958, 628.4, 2.6); plate(K, 3, 0.62, 0xd01c22, 1958, 2.35, 628.4, Math.PI / 2); plate(K, 3, 0.42, 0xf6f4ee, 1957.97, 2.35, 628.4, Math.PI / 2); K.box(0.03, 0.3, 0.07, 0x1a1a1a, 1957.94, 2.38, 628.4); K.box(0.03, 0.07, 0.07, 0x1a1a1a, 1957.94, 2.14, 628.4); K.box(0.04, 0.32, 0.95, 0xf2c31a, 1957.98, 1.75, 628.4);
    for (const dz of [-0.6, 0.6]) post(1957, 632 + dz, 3); sign([['WERK A9', 96, '#1a1a1a'], ['afrit 3', 70, '#1a1a1a'], ['tot sint-', 70, '#1a1a1a'], ['juttemis', 70, '#1a1a1a']], 1.9, 1.9, 1956.9, 2.5, 632, -Math.PI / 2, '#f2b81a');
    { const x = 1949, z = 629; for (const dz of [-0.9, 0.9]) post(x, z + dz, 1.5); for (const y of [0.75, 1.25]) for (let k = 0; k < 6; k++) K.box(0.05, 0.26, 0.4, k % 2 ? 0xf4f2ec : 0xd01c22, x, y, z - 1 + k * 0.4); sign([['←', 90, '#ffffff']], 0.95, 0.8, x - 0.02, 1.85, z, -Math.PI / 2, '#1a52b8'); post(x, z, 1.6); }
    // the give-way sign at the fork's mouth, its steel frame, and the toppled red plastic barriers beside it
    { const x = 1937, z = 618.6; post(x, z, 2.6); plate(K, 3, 0.6, 0xd01c22, x + 0.1, 2.5, z, -Math.PI / 2); plate(K, 3, 0.4, 0xf6f4ee, x + 0.13, 2.5, z, -Math.PI / 2); for (const dz of [-1.2, 1.2]) { K.box(1.1, 0.06, 0.06, STEEL, x, 0.12, z + dz); K.box(0.06, 0.7, 0.06, STEEL, x + 0.4, 0.4, z + dz, 0, 0, 0.3); } K.box(0.06, 0.06, 2.6, STEEL, x, 0.35, z); }
    K.box(2.0, 0.9, 0.5, 0xd8323a, 1932, 0.4, 619.6, 0.5, 0, 0.35); K.box(1.7, 0.5, 0.9, 0xd8323a, 1929.4, 0.26, 620.6, -0.4); K.box(1.5, 0.5, 0.8, 0xf0eee8, 1933.8, 0.24, 621.2, 0.9);
    // concrete barriers along the uitvoegstrook and round the verge (one with the contractor's sticker)
    barriers(K, 1868, 611.2, 1908, 611.2, false); barriers(K, 1910, 612.6, 1922, 615.4); sign([['T&M', 60, '#2a6ab0']], 0.6, 0.5, 1890, 0.62, 611.0, Math.PI, '#f4f2ec');
    // yellow temporary markers along the fork's left line
    for (let s = 30; s < FORK.L; s += 6) { const p = rampAt(FORK, s); K.box(1.1, 0.03, 0.16, 0xf2a01a, p.x + p.tz * 2.6, 0.09, p.z - p.tx * 2.6, -Math.atan2(p.tz, p.tx)); }
    // ---- the big trees, the bushes under them, the grey cabinet, the fences, the flat
    [[1933, 645, 17, 4.4], [1940, 648, 19, 4.8], [1947, 645, 14, 3.8], [1928, 651, 15, 4.2], [1951, 654, 12, 3.4], [1991, 654, 9, 2.8], [2003, 660, 11, 3.4], [2016, 653, 8, 2.6]].forEach(([x, z, h, r], i) => tree(K, x, z, h, r, i)); sols.push(solid(1927, 1951, 643.4, 652.6));
    for (let i = 0; i < 9; i++) bush(K, 1926 + i * 3, 641 + (i % 3) * 0.8, 1.5 + (i % 4) * 0.35, i);
    K.box(3.4, 1.7, 1.4, 0xaab0ae, 1919, 0.85, 640.5); K.box(3.6, 0.1, 1.6, 0x8e9492, 1919, 1.74, 640.5); bouwhek(K, 1890, 638.6, 1916, 638.6);
    flat(K, sign);
    lamp(K, 1938, 634); lamp(K, 1985.6, 622.6); lamp(K, 1890, 612.4); for (const s of [40, 85, 130, 175]) { const p = rampAt(STREET, s); lamp(K, p.x + p.tz * 4, p.z - p.tx * 4, 0, 1); }
    // ---- between the ramp and the snelweg: the sand of the works, fenced off, and the blue motorway sign
    K.box(100, 0.03, 4, 0xd0bc92, 2052, 0.012, 611.2); for (let i = 0; i < 5; i++) K.geo(blobGeo(1 + i, 1), 0xc8b488, 2010 + i * 19, 0, 611.4, 0, i, 0, 4, 1.1, 1.6); bouwhek(K, 1986, 609.4, 2095, 609.4);
    post(1978, 610.6, 3); sign([['A9', 60, '#ffffff'], ['↑', 50]], 1.2, 1.6, 1977.9, 3, 610.6, -Math.PI / 2, '#1a52b8');
    // ---- far off: the church spire over the wall, a crane as always
    { const x = 2100, z = 657; K.box(5, 17, 5, 0x7a4a38, x, 8.5, z); K.box(5.4, 0.4, 5.4, 0xd8d0c0, x, 17, z); for (const s of [0, 1]) K.box(s ? 5.1 : 1.4, 2.4, s ? 1.4 : 5.1, 0x2a2e34, x, 14.4, z); K.cyl(0.05, 3.4, 11, 0x3a444c, x, 22.6, z, 4, 0, Math.PI / 4); K.box(14, 7, 8, 0x8a5642, x + 9, 3.5, z); K.geo(prism(14, 8.6, 4), 0x4a4e56, x + 9, 7, z); sols.push(solid(x - 2.6, x + 16, z - 4.2, z + 4.2)); }
    { const x = 2192, z = 556; for (let y = 0; y < 34; y += 2) { for (const s of [-0.8, 0.8]) K.box(1.6, 0.12, 0.12, 0x3a5a9a, x, y + 1, z + s); K.box(0.12, 2.3, 0.12, 0x3a5a9a, x, y + 1, z, 0, 0, 0.7); } for (const dx of [-0.8, 0.8]) for (const dz of [-0.8, 0.8]) K.box(0.14, 34, 0.14, 0x2a4a8a, x + dx, 17, z + dz); K.box(30, 0.9, 0.9, 0x2a4a8a, x - 6, 34.5, z); K.box(2.4, 1.6, 1.6, 0xe8e4dc, x, 33.4, z); K.box(3, 2, 2, STEEL, x + 7, 34, z); K.box(0.05, 12, 0.05, 0x2a2a2a, x - 16, 28, z); }
    // ---- the street behind: trees, and the way back to the snelweg
    [[1990, 674], [2010, 677], [2034, 670], [2054, 684], [2070, 730], [2092, 716], [2118, 758], [2132, 742]].forEach(([x, z], i) => tree(K, x, z, 8 + (i % 3), 2.4, i + 3));
    for (const dz of [-0.9, 0.9]) K.box(0.1, 2.4, 0.1, STEEL, 2166 , 1.6, 752 + dz); sign([['← A9 · A10', 44, '#ffffff'], ['Badkaasdorp →', 32]], 3.4, 1.4, 2165.9, 2.9, 752);
    sign([['Afrit 3 · nr. 3', 56, '#ffffff'], ['Eddy Jr. →', 62, '#ffe14a']], 2.8, 1.1, 1941.9, 2.6, 624.6); for (const dz of [-0.9, 0.9]) post(1942, 624.6 + dz, 2.4);
  }
  return { show, tick, ground, sols, FORK, STREET, roads, build };
}
