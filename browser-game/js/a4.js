// De A4 naar Den Kaas (2026-12-31, Tristan: "overhaul Den Kaas and have a highway road to it"): what stands beside the motorway between the split
// for Schiptagat and the gate of the town. The road itself is one of js/ringweg.js's (A4X: s = 0 at the gate, s = split at the fork, and up to the
// ring); this file only dresses it: the gantries, the lane that leaves for Schiptagat and the A9, the vangrails, the polder with its ditches,
// glasshouses, cows and mills, and the dunes with the sea at the last bend. Everything still goes into a few kit meshes, which js/ringweg.js cuts
// into tiles, so only what is in view draws.
import { ss } from './wegplan.js';

const W = 0xf4f2ec, STEEL = 0x8a8e94, GLASS = 0xbfdde2;
// c: { THREE, kit, lam, K (the signs' kit), board, rond, r (the road), at, pos, strip, merge, root, KHW, KLANE, onRoad, toW, low, trees }
export function dressA4(c) {
  const { THREE, K, board, rond, r, at, pos, strip, merge, root, KHW, KLANE, onRoad, low } = c, sp = r.split, spins = [], G = c.kit(), lam = c.lam;
  let seed = 4711; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dirAt = (s, way) => { const a = at(r, s); return { x: a.x, z: a.z, y: a.y, hx: a.tx * way, hz: a.tz * way, rx: -a.tz * way, rz: a.tx * way, ry: Math.atan2(-a.tz * way, -a.tx * way) }; }; // way 1: towards the ring. rx: to the right of who drives that way
  // ---- a gantry over the whole road; panels: [{ lines, w, l (metres right of the middle), bg }], read by who drives `way`
  const portaal = (s, way, panels) => { const q = dirAt(s, way), y = q.y, H = 6.9, half = KHW + 1.6; for (const e of [-1, 1]) { K.cyl(0.17, 0.22, H, STEEL, q.x + q.rx * half * e, y + H / 2, q.z + q.rz * half * e, 8); }
    for (const yy of [H, H - 0.9]) K.box(half * 2, 0.16, 0.16, STEEL, q.x, y + yy, q.z, q.ry); for (let i = -4; i <= 4; i++) K.box(0.08, 0.9, 0.08, STEEL, q.x + q.rx * half * i / 4.4, y + H - 0.45, q.z + q.rz * half * i / 4.4, q.ry);
    for (const p of panels) board(p.lines, p.w, p.h || 2.5, q.x + q.rx * p.l, y + H - 0.4, q.z + q.rz * p.l, -q.hx, -q.hz, p.bg); };
  const RED = '#ff6a7a', YEL = '#ffe14a';
  const uit = (m) => portaal(sp + m, -1, [{ lines: [['A4', 44, RED], ['Den Kaas', 46], [m > 60 ? 'Leidsekaas' : '↑', 30]], w: 4.9, l: 1.4 }, { lines: [['✈ Schiptagat', 40], ['A9 · Badkaasdorp', 34, YEL], [m > 60 ? `${m} m ↗` : '↗', 32]], w: 4.9, l: 6.9 }]);
  uit(150); uit(28);
  portaal(sp - 520, -1, [{ lines: [['A4', 44, RED], ['Den Kaas', 50], ['Regeringswijk · Strand', 28]], w: 6.4, l: KHW / 2 }]);
  portaal(330, -1, [{ lines: [['Den Kaas', 54], ['Centrum · Binnenhof', 34], ['Kaasveningen 🏖', 30, YEL]], w: 6.4, l: KHW / 2 }]);
  portaal(420, 1, [{ lines: [['A4', 44, RED], ['Kaasland', 50], ['A10 · Schiptagat', 30]], w: 6.4, l: KHW / 2 }]);
  portaal(sp - 170, 1, [{ lines: [['A10', 44, RED], ['Ring Kaasland', 44], ['↑', 30]], w: 5.4, l: KHW / 2 }]);
  // the limits: 100 past the split, 70 and 50 down to the gate; the town's own name board, green and yellow with its stork
  const paal = (key, s, way) => { const q = dirAt(s, way), l = KHW + 1.5, x = q.x + q.rx * l, z = q.z + q.rz * l; rond(key, x, q.y + 2.6, z, -q.hx, -q.hz); K.box(0.12, 2.6, 0.12, STEEL, x, q.y + 1.3, z); };
  paal('100', sp - 70, -1); paal('100', sp - 700, -1); paal('70', 770, -1); paal('70', 620, -1); paal('50', 128, -1); // (70 through the long bend by the dunes)
  { const j = Math.min(r.X.sJ[1], r.X.sJ[-1]); paal('70', j - 220, 1); paal('50', j - 110, 1); } // and down again before the turn to the A10
  for (let s = 690; s > 340; s -= 32) { const q = dirAt(s, -1), o = KHW + 1.9, ox = q.x + q.rx * o, oz = q.z + q.rz * o; K.box(0.1, 1.5, 0.1, STEEL, ox, 0.75, oz); K.box(1.5, 0.62, 0.05, 0xf4f2ec, ox, 1.6, oz, q.ry + 0.35); for (const e of [-0.36, 0.12]) for (const v of [-1, 1]) K.box(0.42, 0.13, 0.07, 0xd8202a, ox + q.rx * e * 1.1, 1.6 + v * 0.13, oz + q.rz * e * 1.1, q.ry + 0.35, 0, v * 0.75); } // the red arrows on the outside of it paal('100', 150, 1); paal('100', 760, 1);
  { const q = dirAt(140, -1), l = KHW + 3, x = q.x + q.rx * l, z = q.z + q.rz * l; board([['DEN KAAS', 52], ['gemeente Den Kaas · regeringszetel', 22]], 4.2, 1.6, x, 2.7, z, -q.hx, -q.hz); for (const e of [-1.6, 1.6]) K.box(0.12, 2.2, 0.12, STEEL, x + q.rx * e, 1.1, z + q.rz * e);
    // the stork with a wheel of cheese for a baby
    const bx = x + q.rx * 4.6, bz = z + q.rz * 4.6; G.cyl(0.5, 0.6, 1.1, 0xcfc4a8, bx, 0.55, bz, 8); for (const e of [-0.12, 0.12]) G.cyl(0.035, 0.035, 1.1, 0xd8402a, bx + e, 1.6, bz, 5); G.geo(new THREE.SphereGeometry(0.42, 8, 6), W, bx, 2.4, bz, 0, 0, 0, 1.25, 0.8, 0.8); G.box(0.5, 0.3, 0.4, 0x1a1c20, bx - 0.45, 2.4, bz); G.cyl(0.07, 0.09, 0.8, W, bx + 0.42, 2.85, bz, 6); G.geo(new THREE.SphereGeometry(0.15, 7, 5), W, bx + 0.44, 3.3, bz); G.box(0.7, 0.07, 0.07, 0xd8402a, bx + 0.85, 3.25, bz); G.cyl(0.24, 0.24, 0.16, 0xf2c31a, bx + 1.15, 2.95, bz, 10, Math.PI / 2); }
  // ---- the fork: a third lane opens on the right 130 m before the split and bends away behind it, into the trees; and one that comes back the other way
  const lane = [], line = []; for (const way of [-1, 1]) { const side = way, f = (t) => KHW - 0.2 + 3.7 * ss(t / 45), off = (t) => 46 * Math.pow(Math.max(0, (t - 118) / 130), 2), A = [], B = [], L1 = [], L2 = [], M1 = [], M2 = [], P = (s, d, y) => { const [x, z, yy] = pos(r, s, side * d); return [x, yy + y, z]; };
    for (let t = 0; t <= 250; t += 5) { const s = sp + 130 - t, o = off(t), i = KHW - 0.6 + o, e = f(t) + o + 1.6 * ss((t - 90) / 60); if (s < 4) break; A.push(P(s, i, 0.03)); B.push(P(s, Math.max(i + 0.1, e), 0.03)); if (t > 20) { L1.push(P(s, e - 0.45, 0.05)); L2.push(P(s, e - 0.25, 0.05)); } if (t > 118) { M1.push(P(s, i + 0.35, 0.05)); M2.push(P(s, i + 0.55, 0.05)); } }
    const S = (a, b) => (side > 0 ? strip(a, b) : strip(b, a)); lane.push(S(A, B)); line.push(S(L1, L2), S(M1, M2)); for (let t = 24; t < 118; t += 4) line.push(S([P(sp + 130 - t, KHW - 0.55, 0.055), P(sp + 129 - t, KHW - 0.55, 0.055)], [P(sp + 130 - t, KHW - 0.2, 0.055), P(sp + 129 - t, KHW - 0.2, 0.055)])); }
  { const m = new THREE.Mesh(merge(lane), lam({ color: 0x4c4e52, side: THREE.DoubleSide })); m.receiveShadow = true; root.add(m); root.add(new THREE.Mesh(merge(line), lam({ color: 0xf2f0e8, side: THREE.DoubleSide }))); }
  // ---- vangrails on both sides, open at the fork
  { const V = []; for (const d of [-KHW - 0.7, KHW + 0.7]) for (const [a, b] of [[132, sp - 128], [sp + 134, sp + 190]]) { const A = [], B = [], n = Math.ceil((b - a) / 8); if (b - a < 8) continue; for (let i = 0; i <= n; i++) { const [x, z, y] = pos(r, a + (b - a) * i / n, d); A.push([x, y + 0.45, z]); B.push([x, y + 0.78, z]); } V.push(strip(A, B)); for (let s = a; s <= b; s += low ? 16 : 8) { const [x, z, y] = pos(r, s, d * 1.01); G.box(0.1, 0.7, 0.1, STEEL, x, y + 0.35, z); } }
    root.add(new THREE.Mesh(merge(V), lam({ color: 0xb8bcc2, side: THREE.DoubleSide }))); }
  // ---- the polder. Nothing may stand on a road; the first 260 m belong to the town's own ground
  const clear = (x, z, m) => !onRoad(x, z, m);
  { const D = []; for (const d of [-KHW - 8, KHW + 8]) for (const [a, b] of [[290, sp - 150]]) { const A = [], B = []; for (let s = a; s <= b; s += 8) { const p = pos(r, s, d), q = pos(r, s, d + 2.6 * Math.sign(d)); (d > 0 ? A : B).push([p[0], 0.0, p[1]]); (d > 0 ? B : A).push([q[0], 0.0, q[1]]); } D.push(strip(A, B)); }
    root.add(new THREE.Mesh(merge(D), new THREE.MeshStandardMaterial({ color: 0x5a8a9c, roughness: 0.25, metalness: 0.2, side: THREE.DoubleSide }))); } // the ditches along the road
  // glasshouses: rows of little glass gables, some with the pink light of the kwekers inside
  const kas = (s, d, n, len) => { const a = at(r, s), [x, z] = pos(r, s, d), ry = Math.atan2(-a.tz, a.tx), bay = 6.4, w = n * bay; if (!clear(x, z, Math.hypot(w, len) / 2 + 4)) return; const lit = rnd() < 0.35, col = lit ? 0xe8b8d0 : GLASS, ux = a.tx, uz = a.tz, vx = -a.tz, vz = a.tx;
    G.box(w, 3.2, len, col, x, 1.6, z, ry); G.box(w + 0.2, 0.5, len + 0.2, 0xb0aca0, x, 0.25, z, ry); const sh = new THREE.Shape([new THREE.Vector2(-bay / 2, 0), new THREE.Vector2(bay / 2, 0), new THREE.Vector2(0, 1.7)]);
    for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * bay, gg = new THREE.ExtrudeGeometry(sh, { depth: len, bevelEnabled: false }); gg.translate(0, 0, -len / 2); G.geo(gg, i % 2 ? col : lit ? 0xf0c8dc : 0xcfe6ea, x + ux * o, 3.2, z + uz * o, 0, ry, 0); const e = o - bay / 2; for (const f of [-1, 1]) G.box(0.14, 3.3, 0.14, W, x + ux * e + vx * f * len / 2, 1.65, z + uz * e + vz * f * len / 2, ry); G.box(0.12, 0.12, len, W, x + ux * o, 4.92, z + uz * o, ry); }
    if (rnd() < 0.6) { const tx = x + ux * (w / 2 + 5), tz = z + uz * (w / 2 + 5); if (clear(tx, tz, 5)) { G.cyl(2.6, 2.6, 4.6, 0xd8dce0, tx, 2.3, tz, low ? 8 : 14); G.cyl(0.2, 2.7, 0.7, 0xc0c4c8, tx, 4.95, tz, low ? 8 : 14); } } }; // the warm water tank
  for (const [s, d, n, l] of [[sp - 210, 46, 7, 48], [sp - 270, -50, 6, 54], [sp - 330, 44, 8, 44], [sp - 390, -46, 8, 48], [sp - 460, 52, 6, 60], [sp - 640, -52, 7, 56], [sp - 720, 48, 7, 48], [sp - 800, -46, 6, 44]]) if (s > 330) kas(s, d, n, l);
  // two mills on the dike, sails turning slowly
  const molen = (s, d) => { const a = at(r, s), [x, z] = pos(r, s, d); if (!clear(x, z, 12)) return; const g = Math.sign(-d); G.cyl(4.2, 4.8, 1.6, 0x9a5a44, x, 0.8, z, 8); G.cyl(2.3, 4.1, 9, 0x5a4636, x, 6.1, z, 8); G.cyl(4.9, 4.9, 0.25, 0x8a6e4a, x, 2.6, z, 10); G.geo(new THREE.SphereGeometry(2.4, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), 0x3a2e26, x, 10.6, z, 0, 0, 0, 1, 1.1, 1); G.box(1, 2, 0.2, 0x2f5a3a, x - a.tz * g * 4.3, 1.6, z + a.tx * g * 4.3, Math.atan2(-a.tz * g, a.tx * g));
    const hub = new THREE.Group(), kb = c.kit(); for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + 0.4, cy = Math.cos(an), cz = Math.sin(an); kb.box(0.16, 9.4, 0.22, 0x4a3626, 0, cy * 4.7, cz * 4.7, 0, an, 0); kb.box(0.06, 7.4, 1.3, i % 2 ? 0xe8e0cc : 0xd8402a, 0.02, cy * 5.4 - cz * 0.7, cz * 5.4 + cy * 0.7, 0, an, 0); } kb.cyl(0.3, 0.3, 0.8, 0x2a2420, 0, 0, 0, 8, 0, 0, Math.PI / 2); hub.add(kb.build());
    hub.position.set(x - a.tz * g * 3.1, 11.2, z + a.tx * g * 3.1); hub.rotation.y = Math.atan2(-(a.tx * g), -a.tz * g); root.add(hub); spins.push(hub); };
  molen(sp - 550, 34); molen(sp - 905, 36);
  // cows, in their own world
  for (let i = 0; i < (low ? 10 : 26); i++) { const s = 420 + rnd() * (sp - 640), d = (rnd() < 0.5 ? -1 : 1) * (24 + rnd() * 34), [x, z] = pos(r, s, d); if (!clear(x, z, 4)) continue; const ry = rnd() * 6.3, cs = Math.cos(ry), sn = Math.sin(ry), at2 = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs], bl = i % 4 === 0 ? 0x8a4a2a : 0x1c1c1e; G.box(1.9, 0.9, 0.7, W, x, 1.05, z, ry); const p = at2(0.3, 0); G.box(0.8, 0.94, 0.74, bl, p[0], 1.06, p[1], ry); const h = at2(1.25, 0); G.box(0.55, 0.45, 0.4, i % 3 ? bl : W, h[0], 1.35 - (i % 3 ? 0.5 : 0), h[1], ry); for (const [lx, lz] of [[0.75, 0.25], [0.75, -0.25], [-0.75, 0.25], [-0.75, -0.25]]) { const q = at2(lx, lz); G.box(0.14, 0.65, 0.14, W, q[0], 0.32, q[1], ry); } }
  // poplars in rows between the fields, and pollard willows on the ditch
  for (const [s, d0] of [[sp - 170, 1], [sp - 430, -1], [sp - 590, 1], [sp - 860, -1]]) for (let i = 0; i < 9; i++) { const [x, z] = pos(r, s, d0 * (22 + i * 8)); if (clear(x, z, 4)) c.trees.push({ x, z, k: 1 + rnd() * 0.2, kind: 1, ry: rnd() * 6.28, tint: i % 6 }); }
  for (let s = 310; s < sp - 150; s += low ? 60 : 34) { const d = (Math.round(s / 34) % 2 ? 1 : -1) * (KHW + 12.5), [x, z] = pos(r, s, d); if (!clear(x, z, 3)) continue; G.cyl(0.28, 0.4, 2, 0x5e4a36, x, 1, z, 6); G.geo(new THREE.IcosahedronGeometry(1, 0), 0x7f9a52, x, 2.7, z, 0, s, 0, 1.3, 1.1, 1.3); }
  // ---- the last bend: dunes with helmgras on the outside of it, and past them the sea
  for (let s = 330; s < 760; s += low ? 22 : 13) for (const [d, k] of [[KHW + 26, 1], [KHW + 44, 1.5]]) for (const sd of [-1, 1]) { const [x, z] = pos(r, s + k * 5, sd * d), [mx] = c.toMap(x, z); if (mx > 52 || !clear(x, z, 12)) continue; const w = 7 + rnd() * 5; G.geo(new THREE.SphereGeometry(1, 9, 5), rnd() < 0.3 ? 0xd8c48c : 0xe6d2a0, x, -0.8, z, 0, rnd() * 3, 0, w * 1.3, (2 + rnd() * 2) * k, w); for (let i = 0; i < (low ? 1 : 3); i++) G.cyl(0.02, 0.35, 0.9, i % 2 ? 0x8a9a52 : 0x6f8444, x + (rnd() - 0.5) * w, 1.2 * k + 0.6, z + (rnd() - 0.5) * w * 0.7, 4); }
  { const [ax, az] = c.toW([33, 806]), [bx, bz] = c.toW([430, 1200]), m = new THREE.Mesh(new THREE.PlaneGeometry(bx - ax, bz - az).rotateX(-Math.PI / 2), lam({ color: 0x86a860, polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 6 })); m.position.set((ax + bx) / 2, -0.022, (az + bz) / 2); m.receiveShadow = true; root.add(m); } // grass under everything: the fields of js/ringweg.js leave holes in the bends
  { const [x1, z0] = c.toW([33, 930]), [x0, z1] = c.toW([-130, 1140]), sand = new THREE.Mesh(new THREE.PlaneGeometry(42, z1 - z0).rotateX(-Math.PI / 2), lam({ color: 0xe6d2a0 })), sea = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3f7f92, roughness: 0.22, metalness: 0.25, emissive: 0x0c2a34, emissiveIntensity: 0.5 }));
    sand.position.set(x1 + 16, 0.004, (z0 + z1) / 2); sea.position.set((x0 + x1) / 2, 0.01, (z0 + z1) / 2); root.add(sand, sea); }
  { const m = G.build(); if (m) { m.castShadow = !low; root.add(m); } }
  return { spins };
}
