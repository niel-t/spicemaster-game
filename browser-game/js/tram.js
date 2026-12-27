// The trams of Oude Kaaswijk (2026-12-25, Tristan: "make room for the middle line where trams drive"). The three long streets of the
// Centrum have a tram bed between the lanes (js/stadsplan.js gridOf): two tracks in grey klinkers with a low kerb on either side, tarmac
// where a dwarsstraat crosses, masts down the middle that carry the wires, a stootjuk at each end and a halte before some junctions.
//
// Line 26 runs through the first street (with two trams), 5 and 13 through the other two. A tram goes up and down: it keeps to the right,
// waits at the end, and leaves the other way over the wissel to the other track. It stops at its haltes, for the verkeerslichten of
// js/stoplicht.js, behind another tram, and for anybody on the track, ringing its bell. It is a wall to whoever drives into it.
// Nothing moves during a raid (js/wijk.js update). When the Kaasland fonds has paid for "Tram 26 in Eddy & Zn colours" (js/naam.js) it is.
import { KR } from './kruising.js';

const SEC = 6.7, HALF = 10.1, WID = 2.3; // a section's pitch, half a tram, its width
const END = 22;            // where the middle of a tram stands at the end of the line, from the last dwarsstraat
const W0 = 43, W1 = 59;    // the wissel, from the last dwarsstraat
const LINES = [26, 5, 13];
const VMAX = 8.5, VW = 3.6, ACC = 1.0, BRK = 1.5; // m/s, m/s over the wissel, m/s2
const ss = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

// deps: THREE, scene, kit, lam, signTex, solid, low, gold() -> tram 26 in blue and gold, beep(f, len, type, vol), eddy() -> { x, z, r, car },
//       cars() -> [{ x, z, ex, ez }] everything on wheels in the street (half sizes along x and z)
// P: { O, SZ, XS, M (js/stadsplan.js gridOf), F (js/kruising.js createSurface), g, phase() -> 'green' | 'amber' | 'red', lit: [X], stop }
export function createTrams(deps, P) {
  const { THREE, scene, low } = deps, { O, SZ, XS, M, F, g } = P, XE = XS[XS.length - 1], [b0, b1] = M.tram.bed, [tw, te] = M.tram.tracks;
  const inner = XS.slice(1, -1), stopsOf = (i) => inner.filter((X, k) => (k + i) % 2 === 0);
  // where the track lies at x (from the middle of the street) for a tram that goes dir: over the wissel at the start of each trip
  const zAt = (x, dir) => (dir > 0 ? tw + (te - tw) * ss((x - W0) / (W1 - W0)) : te + (tw - te) * ss((XE - W0 - x) / (W1 - W0)));

  // ---------------------------------------------------------------- the bed, the rails, the masts and the haltes
  const K = deps.kit(), WK = deps.kit(), STEEL = 0x8f9399, DARK = 0x2a2e34;
  SZ.forEach((zs, i) => {
    const xa = XS[0] + KR.be, xb = XE - KR.be, west = i ? XS[0] - M.DW : P.X0, z0 = zs + b0, z1 = zs + b1;
    // klinkers between the junctions, tarmac across them
    F.rect('road', west, xa, z0, z1, 0.02, { v0: 0.07, v1: 0.93 }); F.rect('road', xb, XE + M.DW, z0, z1, 0.02, { v0: 0.07, v1: 0.93 });
    XS.slice(0, -1).forEach((X, j) => { const a = X + KR.be, b = XS[j + 1] - KR.be, q = 0.7;
      F.rect('tram', a, b, z0, z1, 0.02); if (j) F.rect('road', X - KR.be, a, z0, z1, 0.02, { v0: 0.07, v1: 0.93 });
      F.kerb([...F.corner(a, z0, 1, 1, q).reverse(), ...F.corner(b, z0, -1, 1, q)], { h: 0.09, w: 0.2 }); F.kerb([...F.corner(a, z1, 1, -1, q).reverse(), ...F.corner(b, z1, -1, -1, q)], { h: 0.09, w: 0.2 }); });
    // the rails: both tracks from end to end, and the wissel at either side
    const rail = (pts) => { for (const s of [-1, 1]) { const q = pts.map(([x, z], k) => { const p = pts[Math.max(0, k - 1)], n = pts[Math.min(pts.length - 1, k + 1)], d = Math.hypot(n[0] - p[0], n[1] - p[1]); return [x - (n[1] - p[1]) / d * s * 0.72, z + (n[0] - p[0]) / d * s * 0.72]; }); F.kerb(q, { h: 0.03, w: 0.3, k: 'goot' }); F.kerb(q, { h: 0.04, w: 0.08, k: 'rail' }); } }; // (each in a strip of tar)
    for (const t of [tw, te]) { const n = Math.ceil((xb - xa) / 28); rail(Array.from({ length: n + 1 }, (_, k) => [xa + 0.9 + (xb - xa - 1.8) * k / n, zs + t])); }
    for (const dir of [1, -1]) { const n = low ? 8 : 14, x0 = dir > 0 ? W0 : XE - W1; rail(Array.from({ length: n + 1 }, (_, k) => { const x = x0 + (W1 - W0) * k / n; return [x, zs + zAt(x, dir)]; })); }
    // a stootjuk at the end of each track
    for (const [x, s] of [[xa + 0.55, 1], [xb - 0.55, -1]]) for (const t of [tw, te]) { K.box(0.3, 0.75, 1.9, DARK, O.x + x, 0.4, O.z + zs + t); for (let k = 0; k < 4; k++) K.box(0.06, 0.26, 0.46, k % 2 ? 0xf4f2ec : 0xd8202a, O.x + x + s * 0.18, 0.62, O.z + zs + t - 0.69 + k * 0.46); }
    // masts down the middle with an arm over each track, and the wires (not on a phone)
    const zm = zs + (tw + te) / 2, YW = 5.55; const masts = XS.slice(0, -1).flatMap((X, j) => [12, 28.5, 47, 64].map((q) => X + q)).filter((x) => !(x > W0 - 1 && x < W1 + 1) && !(x > XE - W1 - 1 && x < XE - W0 + 1));
    for (const x of masts) { K.cyl(0.07, 0.1, 6.1, DARK, O.x + x, 3.05, O.z + zm, 8); K.cyl(0.15, 0.17, 0.35, DARK, O.x + x, 0.2, O.z + zm, 8); K.box(0.06, 0.06, 4.0, DARK, O.x + x, 5.85, O.z + zm); for (const t of [tw, te]) K.box(0.04, 0.26, 0.04, DARK, O.x + x, 5.7, O.z + zs + t); K.cyl(0.05, 0.1, 0.14, 0xd8b040, O.x + x, 6.16, O.z + zm, 8); deps.solid(O.x + x - 0.1, O.x + x + 0.1, O.z + zm - 0.1, O.z + zm + 0.1); }
    if (!low) for (const t of [tw, te]) for (let x = xa; x < xb - 0.1; x += 28) { const x1 = Math.min(xb, x + 28); WK.box(x1 - x, 0.028, 0.028, 0x1c1e22, O.x + (x + x1) / 2, YW, O.z + zs + t); }
    // the haltes: a sign with the line on the pavement by the zebra, for either way
    const stops = stopsOf(i); if (stops.length) { const tex = deps.lam({ map: deps.signTex([{ t: `${LINES[i % 3]}`, size: 92 }, { t: 'HALTE', size: 40 }], '#14499a', '#ffffff', 192, 192) }), P4 = [];
      for (const X of stops) for (const s of [-1, 1]) { const x = X + s * (KR.stopM + 0.9), z = s < 0 ? zs + M.RW + 0.75 : zs + M.bay - 0.75; // (east: the south side, before the junction; west: the north side)
        K.cyl(0.045, 0.055, 2.9, 0x8a8e94, O.x + x, 1.45, O.z + z, 6); K.box(0.72, 0.72, 0.05, 0xf2c31a, O.x + x, 2.62, O.z + z); P4.push([x, z]); }
      const G4 = []; for (const [x, z] of P4) for (const s of [1, -1]) { const q = new THREE.PlaneGeometry(0.62, 0.62); if (s < 0) q.rotateY(Math.PI); q.translate(O.x + x, 2.62, O.z + z + s * 0.035); G4.push(q); }
      for (const q of G4) { const m = new THREE.Mesh(q, tex); g.add(m); } } });
  { const m = K.build(); if (m) { m.castShadow = !low; g.add(m); } const w = WK.build(); if (w) { w.castShadow = false; g.add(w); } }

  // ---------------------------------------------------------------- the trams themselves: two cabs and a middle section, like a Combino
  const LIV = { gvk: { body: 0xf2f0ea, band: 0x1f5fb0, low: 0x3a4048, roof: 0xc9ccd0 }, gold: { body: 0x16407e, band: 0xe0b030, low: 0x101c30, roof: 0x1c4c92 }, htk: { body: 0xf2f0ea, band: 0xc8102e, low: 0x8a1420, roof: 0xd8d4cc } }, geoms = {};
  function sections(k) { if (geoms[k]) return geoms[k]; const c = LIV[k], GLASS = 0x1c2630, W = WID / 2;
    const side = (S, x0, x1) => { for (const s of [-1, 1]) { const z = s * (W + 0.005); // glass, doors and the band along one section, on both sides
      S.box(x1 - x0, 1.15, 0.03, GLASS, (x0 + x1) / 2, 2.02, z); S.box(x1 - x0, 0.16, 0.035, c.band, (x0 + x1) / 2, 1.28, z); S.box(x1 - x0, 0.1, 0.035, c.band, (x0 + x1) / 2, 2.72, z); } };
    const door = (S, x) => { for (const s of [-1, 1]) { const z = s * (W + 0.02); S.box(1.4, 2.2, 0.04, c.band, x, 1.5, z); for (const q of [-0.34, 0.34]) S.box(0.56, 1.75, 0.05, GLASS, x + q, 1.62, z); } };
    const bogie = (S, x) => { S.box(1.9, 0.42, WID - 0.3, 0x16181c, x, 0.3, 0); for (const q of [-0.6, 0.6]) for (const s of [-1, 1]) S.cyl(0.29, 0.29, 0.1, 0x3a3d42, x + q, 0.31, s * (W - 0.12), low ? 8 : 12, Math.PI / 2); };
    const cab = deps.kit(), mid = deps.kit(); // the cab points east (+x)
    { const p = new THREE.Shape(); p.moveTo(-3.2, 0.42); p.lineTo(2.9, 0.42); p.lineTo(3.32, 0.62); p.lineTo(3.42, 1.25); p.lineTo(2.72, 2.98); p.lineTo(2.5, 3.14); p.lineTo(-3.2, 3.14); p.closePath();
      cab.geo(new THREE.ExtrudeGeometry(p, { depth: WID, bevelEnabled: false }).translate(0, 0, -W), c.body, 0, 0, 0);
      const a = Math.atan2(2.98 - 1.25, 3.42 - 2.72), cx = 3.07, cy = 2.115; cab.box(1.5, 0.05, WID - 0.3, GLASS, cx + 0.015, cy + 0.04, 0, 0, 0, -a); // the windscreen, leaning back
      for (const s of [-1, 1]) { const w = new THREE.Shape(); w.moveTo(1.62, 1.42); w.lineTo(3.22, 1.42); w.lineTo(2.68, 2.66); w.lineTo(1.62, 2.66); w.closePath(); const q = new THREE.ShapeGeometry(w); if (s < 0) q.rotateY(Math.PI).scale(-1, 1, 1); cab.geo(q.index ? q.toNonIndexed() : q, GLASS, 0, 0, s * (W + 0.02)); } // the driver's window
      cab.box(6.1, 0.3, WID + 0.02, c.low, -0.15, 0.55, 0); side(cab, -3.1, 0.0); door(cab, 0.85); door(cab, -2.35); bogie(cab, -0.6);
      for (const s of [-1, 1]) { cab.box(0.05, 0.14, 0.34, 0xfff2c8, 3.4, 0.98, s * 0.78); cab.box(0.05, 0.08, 0.2, 0xc8202a, 3.36, 0.74, s * 0.86); } cab.box(0.08, 0.1, 1.5, c.band, 3.42, 1.24, 0);
      cab.box(3.4, 0.22, 1.5, c.roof, -1.0, 3.25, 0); cab.box(0.3, 2.5, WID - 0.35, 0x24272c, -3.3, 1.75, 0); } // the roof units, and the harmonica to the middle
    { mid.box(6.1, 2.72, WID, c.body, 0, 1.78, 0); mid.box(6.1, 0.3, WID + 0.02, c.low, 0, 0.55, 0); side(mid, -3.0, 3.0); door(mid, 0); bogie(mid, -1.9); bogie(mid, 1.9);
      mid.box(2.2, 0.22, 1.5, c.roof, -1.7, 3.25, 0); mid.box(1.2, 0.12, 1.2, 0x3a3d42, 1.4, 3.2, 0);
      for (const q of [-1, 1]) { mid.box(1.62, 0.06, 0.06, 0x3a3d42, 1.0, 3.83, q * 0.35, 0, 0, -0.719); mid.box(1.62, 0.045, 0.045, 0x3a3d42, 0.95, 4.91, q * 0.18, 0, 0, 0.794); } mid.box(0.07, 0.07, 0.8, 0x3a3d42, 0.4, 4.35, 0); mid.box(0.12, 0.05, 1.6, 0x1a1c20, 1.5, 5.49, 0); } // the pantograph
    const build = (q) => { const m = q.build(); return { geo: m.geometry, mat: m.material, m }; }; return (geoms[k] = { cab: build(cab), mid: build(mid) }); }
  const G = new THREE.Group(); G.name = 'trams'; scene.add(G); const trams = [];
  SZ.forEach((zs, i) => { const n = i === 0 && !low ? 2 : 1;
    for (let k = 0; k < n; k++) { const S = sections(i === 0 && deps.gold && deps.gold() ? 'gold' : deps.liv || 'gvk'), T = new THREE.Group(), parts = [S.cab, S.mid, S.cab].map((s, q) => { const o = new THREE.Group(), m = q < 2 && !s.used ? s.m : new THREE.Mesh(s.geo, s.mat); s.used = true; m.castShadow = !low; m.receiveShadow = true; o.add(m); T.add(o); return o; });
      const dest = deps.signTex([{ t: `${LINES[i % 3]}  ${['Kaasstation', 'Weesperpoort', 'Museumplein'][i % 3]}`, size: 46 }], '#101418', '#ffb020', 512, 84), dm = new THREE.MeshBasicMaterial({ map: dest, toneMapped: false });
      for (const q of [0, 2]) { const s = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.28), dm); s.position.set(2.86, 2.82, 0); s.rotation.set(0, Math.PI / 2, 0); s.rotation.order = 'YXZ'; s.rotation.x = -0.38; parts[q].children[0].add(s); }
      G.add(T); const dir = k ? -1 : 1, X = k ? XE - END : XS[0] + END; trams.push({ i, zs, T, parts, x: X, dir, v: 0, wait: 3 + i * 5 + k * 6, served: null, bell: 0, sol: Object.assign(deps.solid(0, 0, 0, 0), { tram: true }), z: 0 }); } });

  function place(t) { let z0 = 1e9, z1 = -1e9;
    t.parts.forEach((o, q) => { const x = t.x + (q - 1) * SEC, a = zAt(x - 2.2, t.dir), b = zAt(x + 2.2, t.dir), z = (a + b) / 2; o.position.set(O.x + x, 0, O.z + t.zs + z); o.rotation.y = Math.atan2(a - b, 4.4) + (q === 0 ? Math.PI : 0); z0 = Math.min(z0, a, b); z1 = Math.max(z1, a, b); });
    t.z = (z0 + z1) / 2; Object.assign(t.sol, { minx: O.x + t.x - HALF, maxx: O.x + t.x + HALF, minz: O.z + t.zs + z0 - WID / 2, maxz: O.z + t.zs + z1 + WID / 2 }); }
  for (const t of trams) place(t);

  // ---------------------------------------------------------------- driving
  const near = (t, r) => { const E = deps.eddy && deps.eddy(); return E && Math.hypot(E.x - O.x - t.x, E.z - O.z - t.zs) < r; };
  const ding = (t, n, vol) => { if (!deps.beep || !near(t, 42)) return; for (let k = 0; k < n; k++) setTimeout(() => { deps.beep(1870, 0.22, 'triangle', vol); deps.beep(2810, 0.12, 'sine', vol * 0.6); }, k * 210); };
  function update(dt) {
    dt = Math.min(dt, 0.1); const E = deps.eddy && deps.eddy(), cars = deps.cars ? deps.cars() : [], ph = P.phase();
    for (const t of trams) { t.bell -= dt;
      if (t.wait > 0) { t.wait -= dt; if (t.wait <= 0) { if (t.turn) { t.dir = -t.dir; t.turn = false; t.served = null; } ding(t, 2, 0.03); } continue; }
      const d = t.dir, front = t.x + d * HALF, to = (x) => (x - front) * d; let room = to((d > 0 ? XE - END : XS[0] + END) + d * HALF), end = true, halt = null, hard = false; const lim = (r) => { if (r < room) { room = r; end = false; return true; } return false; };
      // the next junction: its verkeerslicht, its halte, and whether the end of the line behind it is free
      for (const X of P.lit) { const r = to(X - d * P.stop); if (r < -0.6 || r > 45) continue;
        if (stopsOf(t.i).includes(X) && t.served !== X && lim(r)) halt = X;
        if (ph !== 'green' && !(ph === 'amber' && r < t.v * t.v / (2 * BRK) - 0.3)) lim(r);
        if (X === (d > 0 ? inner[inner.length - 1] : inner[0]) && trams.some((o) => o !== t && o.i === t.i && (d > 0 ? o.x + HALF + 1 > XE - W1 : o.x - HALF - 1 < W1))) lim(r); }
      for (const o of trams) if (o !== t && o.i === t.i && o.dir === d && (o.x - t.x) * d > 0) lim(to(o.x - d * (HALF + 5)));
      // anybody on the track: brake hard, ring the bell
      const block = (x, z, ex, ez) => { x -= O.x; z -= O.z + t.zs; const r = to(x) - ex; if (r < -HALF * 2 || r > 26 || Math.abs(z) > 12) return; if (Math.abs(z - zAt(x, d)) > WID / 2 + 0.3 + ez) return; if (r < -0.8) return; if (r - 1.6 < room) { room = Math.max(0, r - 1.6); end = false; halt = null; hard = r < 16; } };
      if (E && !E.car) block(E.x, E.z, E.r, E.r); for (const c of cars) block(c.x, c.z, c.ex, c.ez);
      if (hard && t.bell <= 0) { t.bell = 1.7; ding(t, 3, 0.05); }
      const wx = d > 0 ? t.x - HALF < W1 && t.x + HALF > W0 - 6 : t.x + HALF > XE - W1 && t.x - HALF < XE - W0 + 6, top = wx ? VW : VMAX, want = room < 0.08 ? 0 : Math.min(top, Math.sqrt(2 * (hard ? 3 : BRK) * Math.max(0, room)) + 0.05);
      t.v = want > t.v ? Math.min(want, t.v + ACC * dt) : Math.max(want, t.v - (hard ? 5 : BRK * 1.5) * dt); t.x += d * Math.min(t.v * dt, Math.max(0, room));
      if (room < 0.15 && end) { t.v = 0; t.wait = 14; t.turn = true; } else if (room < 0.15 && halt !== null) { t.v = 0; t.wait = 7; t.served = halt; }
      place(t); }
  }
  // is the tram bed of street i free between a and b (the world's x), now and in the next few seconds? (js/straatleven.js: to steer round something)
  const free = (i, a, b) => !trams.some((t) => t.i === i && O.x + t.x + HALF + (t.dir > 0 ? 8 + t.v * 6 : 3) > a && O.x + t.x - HALF - (t.dir < 0 ? 8 + t.v * 6 : 3) < b);
  return { update, free, trams, zAt };
}
