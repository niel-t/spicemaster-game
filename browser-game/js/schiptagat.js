// Schiptagat, the forecourt (2026-12-06 rework, Tristan: "the afrit should lead straight to the airport, a split with signs for
// Vertrek and Aankomst, textures, people walking at the drop-off, BOAs who fine you for standing too long, cars dropping people
// off, and a one-way exit onto a ring road back to the entrance and the A4").
// It lives in the snelweg scene of js/rit.js and only shows on airport trips (opts.airport or theme 'air'). The layout, seen
// from above with the A4 along the top (x east, z south):
//   · the afrit leaves the uitvoegstrook on the right before the viaduct ramp starts to climb and bends south, flat, straight
//     into the airport road (the ramp to the viaduct is still there: that is Den Kaas, with a red barrier on it until js/denkaas.js opens it)
//   · the ring road comes in from the west and joins as the second lane; both lanes run south under a yellow gantry: left
//     lane VERTREK, right lane AANKOMST, and the road splits
//   · AANKOMST turns right onto the ground road (ZA) past the Aankomst plaza (taxis, benches, the roltrap pavilions, a yellow
//     kerb: stopverbod) and P1 Kort Parkeren behind its slagboom (W 15)
//   · VERTREK carries on, turns right and climbs onto the deck (ZV) along the terminal's upper floor: the Kiss & Ride kerb lane
//     and the wide pavement where people get out and wheel their cases to the doors
//   · at the west end both run down onto one plain, one way only, and turn north: straight on is the A4 oprit home, right is
//     the ring road along the top, back east to the entrance for another go
// The job (js/freddy.js) is the same as before: { kind: 'pickup' | 'drop', who, lines, onAboard, onDone, onHome }.
import { klinker, surface, LOW, mergeStatic } from './richtex.js';
import { IS_PHONE } from './mobile.js';

const ss = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

export function createSchiptagat(C) {
  const { THREE, deps, strip, R, state } = C, H = C.help, G = C.geo;
  // ---- the plan
  const EX = G.RX0 + 52, XE = EX + 1.75, XWL = EX - 1.75; // the airport road (two lanes south) and its lanes
  const ZR = G.SEDGE + 34, ZS = ZR + 58, ZG = ZS - 20, ZA = ZS + 18, ZV = ZA + 20, KERB = ZV + 5.0, TZ = ZV + 14; // ring road, split, gantry, Aankomst, Vertrek, the kerb, the terminal front
  const XA = EX - 16, V0 = 4, V1 = 100, V2 = 250, V3 = 330, VUP = 5.4, T0 = 104, T1 = 246; // u = XA - x: along the forecourt, westwards
  const XW = XA - 352; // the exit road north (and the ring road's west side)
  const KR = { u0: 116, u1: 232, z: ZV + 2.8, max: 40 }; // the Kiss & Ride kerb lane and how long you may stand in it
  const SV = { u0: T0 - 4, u1: T1 + 4, z: ZA + 2.4, max: 8 }; // the Aankomst kerb lane: stopverbod (taxis only)
  const P1 = { x0: XA - 232, x1: XA - 150, z0: ZA - 32, z1: ZA - 7, bar: XA - 158, bay: { x: XA - 196, z: ZA - 15 } }, P1_FEE = 15;
  const OPRIT = { x: XW - 138, z: G.SEDGE + 1 }; // where the route arrow points for the way home: the flyover
  const DOORS = [138, 175, 212].map((u) => ({ x: XA - u, z: TZ - 0.9, y: VUP + 0.18 }));
  const PAV = [144, 206].map((u) => ({ x: XA - u, z: ZV - 7.6, y: 0.16 })); // the roltrap pavilions on the Aankomst plaza
  const xOf = (u) => XA - u, uOf = (x) => XA - x;
  const yVert = (x) => { const u = XA - x; return u < V0 || u > V3 ? 0 : u < V1 ? VUP * ss((u - V0) / (V1 - V0)) : u <= V2 ? VUP : VUP * (1 - ss((u - V2) / (V3 - V2))); };
  const bez = (a, b, c, d, n = 28) => H.lineOf(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = 1 - t; return [w * w * w * a[0] + 3 * w * w * t * b[0] + 3 * w * t * t * c[0] + t * t * t * d[0], w * w * w * a[1] + 3 * w * w * t * b[1] + 3 * w * t * t * c[1] + t * t * t * d[1]]; }));
  const p0 = H.rampAt(G.RAMP_S, 10);
  const AF = bez([p0.x, p0.z], [p0.x + 26, p0.z + 1.2], [XE, ZR - 14], [XE, ZR + 20]); // off the uitvoegstrook, flat, into the east lane
  const RM = bez([EX - 34, ZR], [EX - 16, ZR], [XWL, ZR + 6], [XWL, ZR + 20]); // the ring road joining as the west lane
  const AK = bez([XWL, ZS], [XWL, ZS + 10], [XWL - 6, ZA], [XWL - 16, ZA]); // right to Aankomst
  const VK = bez([XE, ZS], [XE, ZS + 24], [XE - 8, ZV], [XA, ZV]); // on to Vertrek
  const CR = bez([XW + 1.75, ZR + 18], [XW + 1.75, ZR + 6], [XW + 8, ZR], [XW + 18, ZR]); // the exit road's right lane onto the ring
  const VL = H.lineOf([[XA, ZV], [XA - 334, ZV]]);
  // (2026-12-06, Tristan) the way out: no plain any more. Aankomst bends north into the right lane, Vertrek swings round outside it into
  // the left lane, and both run on side by side into the two-lane exit road with a dashed line between them: a weefvak, so a car from
  // Vertrek can weave right for the ring road while one from Aankomst weaves left for the A4
  const ZX = ZA - 16; // where the two exit lanes have become the exit road
  const AX = bez([XA - 334, ZA], [XW + 10, ZA], [XW + 1.75, ZA - 5], [XW + 1.75, ZX]);
  const VX = bez([XA - 334, ZV], [XW + 6, ZV], [XW - 1.75, ZV - 12], [XW - 1.75, ZX]);
  // (2026-12-06, Tristan: "connect it to a flyover so you can take the highway, and a return loop") straight on at the fork is the
  // A4 oprit as a real flyover: it bends west along the snelweg and climbs, turns north on top, crosses both carriageways on a
  // viaduct, comes down on the far side, swings west and merges onto the westbound A4 (home). At the knooppunt further on you can
  // still turn round for another go at Schiptagat (rit.js airKnoop): the return loop.
  const XF = XW - 138, ZP = G.SEDGE + 14, FLYZ = G.FEDGE - 98, FUP = G.UP; // the viaduct's x, the climb's z, the loop at the far end, the height
  const DZA = G.FEDGE - 0.7, DZB = G.SEDGE + 1.6; // the deck spans both carriageways and their vluchtstroken
  const FLY = (() => { const P = [], add = (Q) => { for (const q of Q.P) { const l = P[P.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 0.3) P.push(q); } }, seg = (a, b, n) => H.lineOf(Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]));
    add(bez([XW - 2.2, ZR + 18], [XW - 2.2, ZR - 2], [XW - 12, ZP], [XW - 30, ZP], 16)); add(seg([XW - 30, ZP], [XF + 14, ZP], 24)); add(bez([XF + 14, ZP], [XF + 5, ZP], [XF, ZP - 5], [XF, ZP - 12], 14));
    add(seg([XF, ZP - 12], [XF, FLYZ + 14], 40)); add(bez([XF, FLYZ + 14], [XF, FLYZ + 4], [XF - 6, FLYZ], [XF - 16, FLYZ], 12)); add(bez([XF - 16, FLYZ], [XF - 80, FLYZ], [XF - 110, G.RZN], [XF - 172, G.RZN], 30));
    return H.lineOf(P); })();
  const sAt = (f) => { for (let i = 0; i < FLY.P.length; i++) if (f(FLY.P[i])) return FLY.cum[i]; return FLY.L; };
  const FS = { a: sAt((p) => p[0] < XW - 34), c: sAt((p) => p[1] < G.FEDGE - 6) }; FS.b = FS.a + 90; FS.d = FS.c + 82; FS.curve = [sAt((p) => p[0] < XF + 15), sAt((p) => p[1] < ZP - 12)];
  const yF = (s) => (s < FS.a ? 0 : s < FS.b ? FUP * ss((s - FS.a) / (FS.b - FS.a)) : s < FS.c ? FUP : s < FS.d ? FUP * (1 - ss((s - FS.c) / (FS.d - FS.c))) : 0);
  function flyNear(x, z) { const { P, cum } = FLY; let best = 1e9, bs = 0, bd = 0; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, ll = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / ll)), px = ax + dx * t, pz = az + dz * t, q = Math.hypot(x - px, z - pz);
    if (q < best) { best = q; const l = Math.sqrt(ll); bs = cum[i] + t * l; bd = (x - px) * (dz / l) - (z - pz) * (dx / l); } } return { s: bs, d: bd, q: best }; }
  const overDeck = (x, z) => Math.abs(x - XF) < 4.2 && z > DZA && z < DZB;
  const flyBox = (x, z) => x > XF - 200 && x < XW + 8 && z > FLYZ - 8 && z < ZR + 22;
  const pad = (a0, a1) => (s, Q) => lerp(a0, a1, ss(s / Q.L));

  // ---- textures, painted once (no downloads): the curtain wall, concrete, the words on the road
  const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (c, rx = 1, ry = 1, srgb = true) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = LOW ? 2 : 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  let MAT = null;
  function mats() {
    if (MAT) return MAT; const S = LOW ? 0.5 : 1, rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    // the glass: sky in it at the top, the hall behind it lower down, white mullions, the floor edge of the upper hall (VUP of 16 m)
    const gw = 256 * S, gh = 512 * S, fl = gh * (1 - VUP / 16);
    const paintGlass = (g, w, h, lit) => {
      if (!lit) { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#cfe8ef'); gr.addColorStop(0.22, '#8fbcd2'); gr.addColorStop(0.55, '#4f7f9e'); gr.addColorStop(1, '#2a4560'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = 'rgba(255,255,255,.16)'; for (const [a, b] of [[0.1, 0.22], [0.55, 0.6], [0.72, 0.9]]) { g.beginPath(); g.moveTo(w * a, 0); g.lineTo(w * b, 0); g.lineTo(w * b - h * 0.5, h); g.lineTo(w * a - h * 0.5, h); g.fill(); } }
      else { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); }
      // the upper hall: warm light, check-in desks and their yellow boards
      g.fillStyle = lit ? 'rgba(255,214,140,.85)' : 'rgba(255,214,150,.38)'; g.fillRect(0, fl - h * 0.12, w, h * 0.12);
      for (let x = w * 0.08; x < w; x += w * 0.25) { g.fillStyle = lit ? '#000' : 'rgba(30,40,50,.65)'; g.fillRect(x, fl - h * 0.045, w * 0.16, h * 0.045); g.fillStyle = '#f6c900'; g.fillRect(x + w * 0.02, fl - h * 0.105, w * 0.12, h * 0.022); }
      g.fillStyle = lit ? 'rgba(255,214,140,.5)' : 'rgba(255,214,150,.25)'; g.fillRect(0, h - h * 0.08, w, h * 0.08); // the ground floor
      if (!lit) { g.fillStyle = '#eef0ec'; for (let x = 0; x <= w; x += w / 4) g.fillRect(x - 2 * S, 0, 4 * S, h); for (const y of [h * 0.18, h * 0.42, fl, h * 0.86]) g.fillRect(0, y - 1.5 * S, w, 3 * S); g.fillStyle = '#d8d6ce'; g.fillRect(0, fl - 5 * S, w, 10 * S); }
    };
    const glassC = cv(gw, gh, (g, w, h) => paintGlass(g, w, h, false)), glowC = cv(gw / 2, gh / 2, (g, w, h) => paintGlass(g, w, h, true));
    const glass = new THREE.MeshStandardMaterial({ map: tex(glassC, 142 / 12, 1), emissiveMap: tex(glowC, 142 / 12, 1), emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.18, metalness: 0.35 });
    // concrete: light Dutch beton, formwork joints and tie holes, rain streaks
    const conC = cv(256 * S, 256 * S, (g, w, h) => { g.fillStyle = '#cdc8bd'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900 * S; i++) { const v = 150 + rnd() * 70; g.fillStyle = `rgba(${v},${v - 4},${v - 12},.18)`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 9 * S, 2 + rnd() * 9 * S); }
      g.fillStyle = 'rgba(70,64,56,.14)'; for (let i = 0; i < 26; i++) { const x = rnd() * w; g.fillRect(x, h * 0.35 * rnd(), 1.5 * S, h * (0.3 + rnd() * 0.6)); }
      g.fillStyle = 'rgba(60,56,50,.5)'; g.fillRect(0, h / 2 - S, w, 2 * S); g.fillRect(w / 2 - S, 0, 2 * S, h); g.fillRect(0, 0, w, 2 * S); g.fillRect(0, 0, 2 * S, h);
      g.fillStyle = 'rgba(50,46,42,.55)'; for (const x of [0.25, 0.75]) for (const y of [0.25, 0.75]) { g.beginPath(); g.arc(w * x, h * y, 3 * S, 0, 7); g.fill(); } });
    const concrete = new THREE.MeshStandardMaterial({ map: tex(conC, 1, 1), roughness: 0.95, side: THREE.DoubleSide });
    // the words on the road: one atlas, rows of 64 px, white on nothing
    const WORDS = ['VERTREK', 'AANKOMST', 'KISS & RIDE', 'TAXI', 'P1', 'A4 ↑', 'BUS'];
    const wordC = cv(512, 64 * WORDS.length, (g, w) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; WORDS.forEach((t, i) => { g.font = `900 ${t.length > 8 ? 56 : 60}px Arial Black, Impact, sans-serif`; g.save(); g.translate(w / 2, i * 64 + 34); g.scale(1, 1.05); g.fillText(t, 0, 0); g.restore(); }); });
    const words = new THREE.MeshLambertMaterial({ map: tex(wordC), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const paving = surface(klinker('grey'), 1, 1, { rough: 0.9, nscale: 1.0, macroAmt: 0.12 });
    const krM = new THREE.MeshBasicMaterial({ color: 0xe8467a, transparent: true, opacity: 0.32, depthWrite: false }), yelM = new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.38, depthWrite: false });
    return (MAT = { glass, concrete, words, WORDS, paving, krM, yelM });
  }

  // ---- build (first airport trip, behind the loading card)
  let g = null; const sols = [], flyUp = [], flyLow = [], fig = { pa: null, arm: null, barSol: null, block: null, barrier: null, signs: null };
  const cars = [], walkers = [], boas = [];
  function build() {
    const M = mats(); g = new THREE.Group(); strip.add(g); const K = deps.kit(), roadM = deps.roadMat, WH = 0xf4f2ec, CON = 0xc4c0b6, STEEL = 0x8a8e94, YEL = '#f6c900';
    const flat = (x0, x1, z0, z1, m, y = 0.02, uvs = true) => { const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0); if (uvs) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * (x1 - x0) / 200); uv.setY(i, uv.getY(i) * (z1 - z0) / 7); } } const p = new THREE.Mesh(geo, m); p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); p.receiveShadow = true; g.add(p); return p; };
    const tiled = (x0, x1, z0, z1, m, y, rep = 2.4) => { const p = flat(x0, x1, z0, z1, m, y, false), uv = p.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * (x1 - x0) / rep); uv.setY(i, uv.getY(i) * (z1 - z0) / rep); } return p; };
    const board = (lines, w, h, x, y, z, ry = 0, bg = YEL, fg = '#111111') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), deps.lam({ map: deps.signTex(lines.map(([t, size, color]) => ({ t, size, color: color || fg })), bg, fg, 512, Math.round(512 * h / w)), emissive: 0x202010 })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
    const post = (x, z, h, w = 0.12) => K.box(w, h, w, STEEL, x, h / 2, z);
    const S = (a, b, c, d) => { const q = deps.solid(Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d)); q.off = true; sols.push(q); return q; };
    const yV = (s, p) => yVert(p.x), y0 = () => 0;
    // the polder round the airport, under everything
    flat(XW - 60, EX + 40, ZR - 20, TZ + 140, deps.lam({ color: 0x7c9c5c }), 0.006, false);
    // ---- the roads
    g.add(H.band(AF, y0, (s) => pad(2.1, 2.65)(s, AF), (s) => pad(2.9, 1.75)(s, AF), roadM, 0.034));
    g.add(H.band(RM, y0, (s) => pad(3, 1.75)(s, RM), (s) => pad(3, 2.65)(s, RM), roadM, 0.034));
    g.add(H.band(AK, y0, (s) => pad(1.75, 4.4)(s, AK), (s) => pad(2.65, 4.4)(s, AK), roadM, 0.036));
    g.add(H.band(VK, y0, (s) => pad(2.65, 5.0)(s, VK), (s) => pad(1.75, 4.6)(s, VK), roadM, 0.035));
    g.add(H.band(CR, y0, (s) => pad(1.75, 3)(s, CR), (s) => pad(2.65, 3)(s, CR), roadM, 0.035));
    g.add(H.band(VL, yV, () => 5.0, () => 4.6, roadM, 0.035));
    flat(EX - 4.4, EX + 4.4, ZR + 19.5, ZS + 0.5, roadM, 0.033); // the airport road, two lanes
    flat(XA - 334.5, XA - 1.5, ZA - 4.4, ZA + 4.4, roadM, 0.033); // Aankomst
    g.add(H.band(AX, y0, (s) => pad(4.4, 1.75)(s, AX), (s) => pad(4.4, 2.65)(s, AX), roadM, 0.034)); // the exit lane from Aankomst (right)
    g.add(H.band(VX, y0, (s) => pad(5.0, 2.65)(s, VX), (s) => pad(4.6, 1.75)(s, VX), roadM, 0.033)); // and the one from Vertrek (left)
    flat(XW - 4.4, XW + 4.4, ZR + 17.5, ZX + 0.5, roadM, 0.031); // the exit road, north
    // the flyover: tarmac on a grass bank, open over the carriageways where the deck carries it
    { const yFs = (s) => yF(s); g.add(H.band(FLY, yFs, () => 2.6, () => 2.6, roadM, 0.04)); const bk = H.bank(FLY, yFs, () => 2.6, () => 2.6, (x, z) => overDeck(x, z)); if (bk) g.add(bk);
      H.rail(K, FLY, yFs, () => 3.0, FS.a + 14, FS.d - 10); H.rail(K, FLY, yFs, () => -3.0, FS.a + 14, FS.d - 10);
      const dl = DZB - DZA, dz = (DZA + DZB) / 2; K.box(7.6, 0.8, dl + 1.2, CON, XF, FUP - 0.42, dz);
      for (const sd of [-1, 1]) { K.box(0.45, 1.05, dl + 2.4, 0xd4d0c6, XF + sd * 3.3, FUP + 0.5, dz); K.box(0.12, 0.1, dl + 2.4, 0x9aa0a6, XF + sd * 3.3, FUP + 1.08, dz); K.box(0.5, 0.16, dl + 1.2, 0x2f6a8a, XF + sd * 3.3, FUP - 0.74, dz); }
      for (let k = -1; k <= 1; k++) K.box(0.6, 0.55, dl, 0x9a958c, XF + k * 1.9, FUP - 1.08, dz);
      for (const pz of [G.NEDGE - 0.3, DZA + 0.6, DZB - 0.6]) { K.box(6.2, 0.7, 1.1, CON, XF, FUP - 1.6, pz); for (const dx of [-2.4, 2.4]) { K.cyl(0.5, 0.55, FUP - 1.95, CON, XF + dx, (FUP - 1.95) / 2, pz, 12); const q = deps.solid(XF + dx - 0.55, XF + dx + 0.55, pz - 0.55, pz + 0.55); q.off = true; flyLow.push(q); sols.push(q); } }
      for (const z of [DZA, DZB]) { const sh = new THREE.Shape(), t = 3.0, o = t + FUP * 1.6, f = z === DZA ? -1 : 1; sh.moveTo(-o, 0); sh.lineTo(o, 0); sh.lineTo(t, FUP - 0.02); sh.lineTo(-t, FUP - 0.02); sh.closePath();
        K.geo(new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false }), 0xb0aba0, XF, 0, z + (f > 0 ? 0 : -0.7)); K.box(7.8, 0.3, 1.0, 0xc4bfb4, XF, FUP - 0.15, z + f * 0.35); }
      // its walls, only there while the van is up on it: the straights as long strips, the bend on top as posts
      const up = (a, b, c, d) => { const q = deps.solid(Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d)); q.off = true; flyUp.push(q); };
      up(XF + 14, XW - 34, ZP - 3.3, ZP - 2.9); up(XF + 14, XW - 34, ZP + 2.9, ZP + 3.3); up(XF - 3.3, XF - 2.9, G.FEDGE - 86, ZP - 12); up(XF + 2.9, XF + 3.3, G.FEDGE - 86, ZP - 12);
      for (let s = FS.curve[0]; s <= FS.curve[1]; s += 1.0) { const p = H.rampAt(FLY, s); for (const o of [3.1, -3.1]) { const x = p.x + p.tz * o, z = p.z - p.tx * o; up(x - 0.3, x + 0.3, z - 0.3, z + 0.3); } }
      board([['A4  ←', 60, '#ffffff'], ['A10 · Kaasland · Kipkruidenkwartier', 22, '#ffffff']], 4.6, 1.8, XW - 30, 2.9, ZP + 4.4, -Math.PI / 2, '#14499a', '#ffffff'); post(XW - 29.9, ZP + 4.4, 2.0);
      board([['A4  →  A10', 50, '#ffffff'], ['invoegen · Kaasland', 26, '#ffffff']], 4.4, 1.7, XF - 60, 2.9, FLYZ - 4.4, Math.PI / 2, '#14499a', '#ffffff'); post(XF - 60.1, FLYZ - 4.4, 2.0); }
    flat(XW + 17.5, EX - 33.5, ZR - 3, ZR + 3, roadM, 0.03); // the ring road along the top
    // ---- paint: edge lines, lane lines, arrows, the gore at every split, haaientanden where you give way, the words
    const st = (Q, yOf, off, s0 = 0, s1 = Q.L, w = 0.15) => H.stripe(Q, yOf, off, w, s0, s1);
    st(AF, y0, (s) => pad(2.1, 2.65)(s, AF) - 0.3, 12, AF.L); st(AF, y0, (s) => -pad(2.9, 1.75)(s, AF) + 0.3, 6, AF.L - 10);
    st(RM, y0, (s) => pad(3, 1.75)(s, RM) - 0.3, 0, RM.L - 10); st(RM, y0, (s) => -pad(3, 2.65)(s, RM) + 0.3);
    st(AK, y0, (s) => -pad(2.65, 4.4)(s, AK) + 0.3); st(AK, y0, (s) => pad(1.75, 4.4)(s, AK) - 0.3, 6, AK.L);
    st(VK, y0, (s) => pad(2.65, 5.0)(s, VK) - 0.3); st(VK, y0, (s) => -pad(1.75, 4.6)(s, VK) + 0.3, 6, VK.L);
    st(CR, y0, (s) => -pad(2.65, 3)(s, CR) + 0.3); st(CR, y0, (s) => pad(1.75, 3)(s, CR) - 0.3, 6, CR.L);
    st(VL, yV, () => -4.3); st(VL, yV, () => 4.7, 0, VL.L); H.dashes(VL, yV, () => 1.0, 0.15, 4, VL.L - 6, 3, 6); // north edge, the kerb lane's line, the lane line
    H.flatLine(EX + 4.1, ZR + 20, EX + 4.1, ZS, 0.15); H.flatLine(EX - 4.1, ZR + 20, EX - 4.1, ZS, 0.15); for (let z = ZR + 22; z < ZG - 4; z += 9) H.flatLine(EX, z, EX, z + 3, 0.15); H.flatLine(EX, ZG - 4, EX, ZS, 0.15); // the lanes: dashed, then solid before the split
    for (let x = XA - 330; x < XA - 4; x += 12) H.flatLine(x, ZA, x + 3, ZA, 0.15); H.flatLine(XA - 334, ZA - 4.1, XA - 2, ZA - 4.1, 0.15); H.flatLine(XA - 334, ZA + 4.1, XA - 2, ZA + 4.1, 0.15);
    st(AX, y0, (s) => -pad(4.4, 2.65)(s, AX) + 0.3); st(VX, y0, (s) => pad(5.0, 2.65)(s, VX) - 0.3); st(VX, y0, (s) => -pad(4.6, 1.75)(s, VX) + 0.3, 0, VX.L * 0.55); st(AX, y0, (s) => pad(4.4, 1.75)(s, AX) - 0.3, 0, AX.L * 0.45); // outer edges, and the gore between the two until they meet
    H.flatLine(XW - 4.1, ZR + 18, XW - 4.1, ZX, 0.15); H.flatLine(XW + 4.1, ZR + 22, XW + 4.1, ZX, 0.15); for (let z = ZR + 24; z < ZX + 4; z += 5) H.flatLine(XW, z, XW, z + 2.4, 0.3); // the weefvak: short fat dashes, weave as you like
    st(FLY, yF, () => 2.3, 6, FLY.L - 4); st(FLY, yF, () => -2.3, 6, FLY.L - 4); H.flatLine(XW + 17.5, ZR - 2.7, EX - 34, ZR - 2.7, 0.15); H.flatLine(XW + 17.5, ZR + 2.7, EX - 34, ZR + 2.7, 0.15);
    for (const [x, z, tx, tz, t] of [[XWL, ZG - 12, 0, 1, 1], [XE, ZG - 12, 0, 1, 0], [XWL, ZG + 8, 0, 1, 1], [XE, ZG + 8, 0, 1, 0], [XW + 2.2, ZR + 32, 0, -1, 1], [XW - 2.2, ZR + 32, 0, -1, 0], [XW + 40, ZR, 1, 0, 0], [XW + 160, ZR, 1, 0, 0], [XW + 280, ZR, 1, 0, 0], [XA - 40, ZA - 2, -1, 0, 0], [XA - 40, ZA + 2, -1, 0, 0], [XA - 300, ZA - 2, -1, 0, 0]])
      H.arrow(x, 0.06, z, tx, tz, t);
    for (let v = -2.6; v <= 2.6; v += 0.6) H.haai(EX - 30 + v * 0.0, 0.06, ZR + v, 1, 0); // the ring gives way to the afrit before it joins
    // the gores: a verdrijvingsvlak of white diagonals where the airport road splits
    for (let z = ZS + 2; z < ZS + 16; z += 2.2) H.flatLine(EX - 0.9, z, EX + 0.9, z + 1.6, 0.3);
    H.flatLine(EX, ZS - 0.5, EX - 1.8, ZS + 16, 0.15); H.flatLine(EX, ZS - 0.5, EX + 1.2, ZS + 16, 0.15);
    // the zebras over Aankomst
    { const zb = (x) => { for (let z = ZA - 3.9; z < ZA + 3.9; z += 1.0) H.flatLine(x - 1.8, z, x + 1.8, z, 0.5); }; zb(xOf(160)); zb(xOf(222)); }
    // the words: quads on the atlas
    { const pos = [], uv = [], n = M.WORDS.length, word = (i, x, z, y, len, ry) => { const c = Math.cos(ry), s = Math.sin(ry), hw = len / 2, hd = len * 0.3 / 2, P = (a, b) => [x + a * c + b * s, y, z - a * s + b * c], v0 = 1 - (i + 1) / n, v1 = 1 - i / n;
      const A = P(-hw, -hd), B = P(hw, -hd), Cc = P(hw, hd), D = P(-hw, hd); pos.push(...A, ...D, ...B, ...B, ...D, ...Cc); uv.push(0, v1, 0, v0, 1, v1, 1, v1, 0, v0, 1, v0); };
      // ry: the word reads for a driver going along -z when 0... here: heading south, ry = PI/2 puts the baseline across the lane
      word(0, XE, ZG - 22, 0.065, 3.2, Math.PI); word(1, XWL, ZG - 22, 0.065, 3.2, Math.PI); word(0, XE, ZS - 7, 0.065, 3.0, Math.PI); word(1, XWL, ZS - 7, 0.065, 3.0, Math.PI);
      for (const u of [KR.u0 + 10, KR.u0 + 56, KR.u1 - 12]) word(2, xOf(u), KR.z, VUP + 0.075, 3.4, Math.PI / 2);
      for (const u of [T0 + 14, T1 - 18]) word(3, xOf(u), SV.z, 0.07, 3.0, Math.PI / 2);
      word(5, XW - 2.2, ZR + 12, 0.065, 3.0, 0); word(4, P1.bar, ZA - 10.5, 0.06, 2.4, Math.PI / 2);
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); const wm = new THREE.Mesh(geo, M.words); wm.renderOrder = 2; g.add(wm); }
    { const kr = new THREE.Mesh(new THREE.PlaneGeometry(KR.u1 - KR.u0, 3.6), M.krM); kr.rotation.x = -Math.PI / 2; kr.position.set(xOf((KR.u0 + KR.u1) / 2), VUP + 0.06, KR.z + 0.2); kr.renderOrder = 1; g.add(kr); }
    // ---- the Vertrek deck: concrete underneath, pillars, parapets in textured beton, the pavement with its kerb and bollards
    const ribbon = []; // quads in the concrete texture: [ax, ay0, az, bx, by0, bz, h0, h1] vertical faces
    const face = (ax, az, bx, bz, ya0, ya1, yb0, yb1) => { const L = Math.hypot(bx - ax, bz - az) / 4; ribbon.push([ax, ya0, az, 0, ya0 / 4], [bx, yb0, bz, L, yb0 / 4], [ax, ya1, az, 0, ya1 / 4], [ax, ya1, az, 0, ya1 / 4], [bx, yb0, bz, L, yb0 / 4], [bx, yb1, bz, L, yb1 / 4]); };
    for (let u = V0 + 2; u < V3 - 2; u += 4) { const xa = xOf(u), xb = xOf(u + 4), ya = yVert(xa), yb = yVert(xb);
      if (Math.max(ya, yb) > 0.6) { K.box(Math.hypot(4, yb - ya) + 0.05, 0.7, (u > V1 - 2 && u < V2 + 2 ? TZ : KERB + 0.4) - (ZV - 4.8), CON, (xa + xb) / 2, (ya + yb) / 2 - 0.42, ((u > V1 - 2 && u < V2 + 2 ? TZ : KERB + 0.4) + ZV - 4.8) / 2, 0, 0, -Math.atan2(yb - ya, 4)); }
      face(xa, ZV - 4.85, xb, ZV - 4.85, ya - 0.8, ya + 1.05, yb - 0.8, yb + 1.05); // the north parapet and the deck edge, one face
      if (u < V1 - 2 || u > V2 + 2) face(xa, KERB + 0.45, xb, KERB + 0.45, ya - 0.8, ya + 1.05, yb - 0.8, yb + 1.05); // the ramps' south parapet
      K.box(Math.hypot(4, yb - ya) + 0.05, 0.12, 0.5, 0xd8d4ca, (xa + xb) / 2, (ya + yb) / 2 + 1.1, ZV - 4.85, 0, 0, -Math.atan2(yb - ya, 4)); }
    for (let u = V0 + 26; u < V3 - 16; u += 16) { const x = xOf(u), y = yVert(x); if (y < 1.6) continue; for (const dz of [-3.2, 3.2]) K.cyl(0.5, 0.6, y - 0.7, CON, x, (y - 0.7) / 2, ZV + dz, 10); if (u > V1 && u < V2) K.cyl(0.5, 0.6, y - 0.7, CON, x, (y - 0.7) / 2, ZV + 10.5, 10); }
    face(xOf(V1 - 2), TZ, xOf(V2 + 2), TZ, -0.05, VUP - 0.4, -0.05, VUP - 0.4); // the plinth under the pavement at the terminal front
    { const pos = [], uv = []; for (const [x, y, z, u, v] of ribbon) { pos.push(x, y, z); uv.push(u, v); } const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, M.concrete); m.castShadow = true; m.receiveShadow = true; g.add(m); }
    tiled(xOf(V2 + 2), xOf(V1 - 2), KERB, TZ, M.paving, VUP + 0.17); // the pavement at Vertrek
    K.box(V2 - V1 + 4, 0.2, 0.3, 0xb8b4aa, xOf((V1 + V2) / 2), VUP + 0.08, KERB + 0.1); // the kerb
    for (let u = V1 + 1; u < V2; u += 3.2) K.cyl(0.11, 0.13, 0.9, 0x3a3e44, xOf(u), VUP + 0.6, KERB + 0.55, 6); // bollards
    // the canopy over the pavement: a white wing on slim steel trees
    const KF = deps.kit(); // what hangs over the Vertrek road and pavement: faded out while the van is under it, so the camera can see
    KF.box(T1 - T0 + 16, 0.35, TZ - KERB + 3, WH, xOf((T0 + T1) / 2), VUP + 8.4, (KERB + TZ) / 2 - 0.6, 0.0, 0, 0); KF.box(T1 - T0 + 16, 0.5, 0.5, 0xd8d6ce, xOf((T0 + T1) / 2), VUP + 8.2, KERB - 1.2);
    for (let u = T0 + 6; u < T1; u += 14) { const x = xOf(u); KF.cyl(0.14, 0.2, 7.0, 0xc8ccd2, x, VUP + 3.6, KERB + 1.6, 8); for (const s of [-1, 1]) KF.box(0.08, 2.4, 0.08, 0xc8ccd2, x + s * 0.8, VUP + 7.6, KERB + 1.6, 0, 0, s * 0.6); }
    // ---- the terminal: a long glass hall in the curtain-wall texture, white roof with a deep overhang, the name on top
    { const w = T1 - T0, x = xOf((T0 + T1) / 2), fa = new THREE.Mesh(new THREE.PlaneGeometry(w, 16), M.glass); fa.position.set(x, 8, TZ); fa.rotation.y = Math.PI; g.add(fa);
      K.box(w, 16, 40, 0xe2e0d8, x, 8, TZ + 20.05); KF.box(w + 12, 1.2, 48, WH, x, 16.6, TZ + 18); KF.box(w + 12.4, 0.5, 1.0, 0xc8c8c4, x, 15.9, TZ - 5.6);
      for (let i = 0; i < 5; i++) KF.box(w * 0.18, 2.6 - i * 0.3, 30, 0xeef0ee, x - w * 0.36 + i * w * 0.18, 18.4 + Math.sin(i * 1.3) * 0.6, TZ + 20); // the wavy roof lights
      { const fm = KF.build(); fm.material = fm.material.clone(); fm.material.transparent = true; fm.castShadow = true; g.add(fm); fig.over = fm; }
      board([['SCHIPTAGAT', 82, '#14499a']], 48, 4.6, x, 13.4, TZ - 0.15, Math.PI, '#f4f4f0', '#14499a');
      board([['✈  Kaasland Airport', 46, '#14499a']], 22, 1.6, x, 10.4, TZ - 0.15, Math.PI, '#f4f4f0', '#14499a');
      DOORS.forEach((d, i) => { K.box(5.2, 3.0, 0.2, 0x1a2a38, d.x, VUP + 1.7, TZ - 0.05); K.box(0.12, 3.0, 0.25, WH, d.x, VUP + 1.7, TZ - 0.1); board([[`VERTREK  ${i + 1}`, 64], ['Departures', 34]], 4.6, 1.3, d.x, VUP + 4.0, TZ - 0.18, Math.PI); });
      S(xOf(T1), xOf(T0), TZ - 0.1, TZ + 40); }
    // the board over the Vertrek road: where the doors are
    for (const [u, t1, t2] of [[V1 - 8, '✈ VERTREK', 'Departures · Kiss & Ride ↓'], [T1 + 6, 'A4 · P1 · ↻ Aankomst', 'uitgang · exit · eenrichting']]) { const x = xOf(u), y = yVert(x) + 5.8; board([[t1, 60], [t2, 30]], 10, 2.4, x, y, ZV - 0.3, -Math.PI / 2); K.box(0.2, 0.2, 10, STEEL, x + 0.15, y + 1.3, ZV); for (const dz of [-4.9, 5.2]) K.box(0.2, y + 1.3 - yVert(x), 0.2, STEEL, x + 0.15, yVert(x) + (y + 1.3 - yVert(x)) / 2, ZV + dz); }
    for (const u of [KR.u0 - 2, KR.u1 + 2]) { const x = xOf(u); board([['KISS & RIDE', 50, '#ffffff'], [`max ${KR.max} sec · alleen in- en uitstappen`, 24, '#ffffff']], 4.2, 1.6, x, VUP + 2.6, KERB + 0.9, -Math.PI / 2, '#c8306a', '#ffffff'); K.box(0.12, 2.6, 0.12, STEEL, x + 0.1, VUP + 1.3, KERB + 0.9); }
    // ---- Aankomst: the plaza (paving, a kerb with the yellow stopverbod line), the roltrap pavilions, benches, the taxi stand, the bus shelter
    tiled(xOf(T1 + 4), xOf(T0 - 4), ZA + 4.4, ZV - 4.9, M.paving, 0.16);
    K.box(T1 - T0 + 8, 0.16, 0.3, 0xb8b4aa, xOf((T0 + T1) / 2), 0.08, ZA + 4.45); K.box(T1 - T0 + 8, 0.03, 0.14, 0xf2c31a, xOf((T0 + T1) / 2), 0.17, ZA + 4.42);
    for (let u = T0 - 2; u < T1 + 4; u += 3.2) if (Math.abs(u - 160) > 2.5 && Math.abs(u - 222) > 2.5) K.cyl(0.11, 0.13, 0.9, 0x3a3e44, xOf(u), 0.6, ZA + 4.9, 6);
    for (const p of PAV) { const gm = new THREE.Mesh(new THREE.BoxGeometry(7, 4.2, 4.6), M.glass); gm.position.set(p.x, 2.25, p.z); g.add(gm); K.box(7.6, 0.35, 5.2, WH, p.x, 4.5, p.z); board([['AANKOMST', 56], ['Arrivals · roltrap ↑ Vertrek', 26]], 5.2, 1.2, p.x, 3.4, p.z - 2.33, Math.PI); }
    for (const u of [128, 186, 236]) { const x = xOf(u); K.box(2.4, 0.1, 0.6, 0x8a6a4a, x, 0.62, ZV - 11); K.box(2.4, 0.5, 0.1, 0x8a6a4a, x, 0.9, ZV - 10.72); for (const dx of [-1, 1]) K.box(0.08, 0.5, 0.5, STEEL, x + dx, 0.4, ZV - 11); K.cyl(0.25, 0.25, 0.8, 0x2a6a3a, x + 2.2, 0.56, ZV - 11, 8); }
    { const x = xOf(T0 + 6); K.box(6, 0.12, 2, 0xd8dce0, x, 2.7, ZA + 6.4); K.box(6, 2.4, 0.06, 0x9ab8c8, x, 1.5, ZA + 7.4); for (const dx of [-2.9, 2.9]) post(x + dx, ZA + 6.4, 2.6, 0.1); board([['BUS', 60], ['Kaasdam CS · Den Kaas', 28]], 2.4, 1.0, x + 3.6, 2.3, ZA + 5.3, -Math.PI / 2, '#ffffff', '#14499a'); }
    board([['TAXI', 72]], 2.4, 1.0, xOf(T0 + 14), 3.0, ZA + 5.0, Math.PI, '#111111', '#f6c900'); post(xOf(T0 + 14), ZA + 5.1, 2.5);
    board([['STOPVERBOD', 44, '#ffffff'], ['alleen taxi · bus', 28, '#ffffff']], 3.0, 1.2, xOf(T0 - 2), 2.6, ZA + 5.0, -Math.PI / 2, '#c8102e', '#ffffff'); post(xOf(T0 - 2) + 0.1, ZA + 5.0, 2.0);
    // ---- the gantry at the split, and the signs at the forks
    { const y = 5.9; K.box(0.4, 0.4, 0.4, STEEL, EX - 5.6, 0.2, ZG); for (const x of [EX - 5.6, EX + 5.6]) K.box(0.3, y + 1.2, 0.3, STEEL, x, (y + 1.2) / 2, ZG); K.box(11.6, 0.3, 0.3, STEEL, EX, y + 1.15, ZG); K.box(11.6, 0.3, 0.3, STEEL, EX, y - 1.1, ZG);
      board([['AANKOMST ↘', 64], ['Arrivals · P1 · Taxi', 34]], 4.0, 2.0, XWL - 0.1, y, ZG - 0.2, Math.PI); board([['✈ VERTREK ↓', 64], ['Departures · Kiss & Ride', 32]], 4.0, 2.0, XE + 0.1, y, ZG - 0.2, Math.PI); }
    board([['✈ SCHIPTAGAT', 44, '#ffffff'], ['Vertrek · Aankomst · P1', 28, '#ffffff'], ['↘', 46, '#ffffff']], 4.4, 2.6, p0.x + 22, 2.6, p0.z + 9, -Math.PI / 2 - 0.35, '#14499a', '#ffffff'); post(p0.x + 22.2, p0.z + 9.4, 2.4);
    fig.signs = [['afgesloten · closed', '#ffe14a'], ['Binnenhof · Centrum', '#ffffff']].map(([t, c]) => board([['Den Kaas  ↗', 40, '#ffffff'], [t, 28, c]], 3.6, 1.6, p0.x + 32, 2.6, p0.z + 0.2, -Math.PI / 2, '#14499a', '#ffffff')); post(p0.x + 32.1, p0.z + 0.2, 1.9);
    board([['A4  ↑', 54, '#ffffff'], ['A10 · Kaasland · Kipkruidenkwartier', 22, '#ffffff']], 4.6, 1.8, XW - 6.4, 2.8, ZR + 24, 0, '#14499a', '#ffffff'); post(XW - 6.4, ZR + 23.9, 2.0);
    board([['↱  SCHIPTAGAT', 42], ['Vertrek · Aankomst · nog een rondje', 22]], 4.6, 1.8, XW + 7.4, 2.8, ZR + 24, 0); post(XW + 7.4, ZR + 23.9, 2.0);
    for (const [x, z, ry] of [[XW + 6.4, ZX - 4, 0], [XW + 60, ZR - 4.2, 0], [XW + 200, ZR - 4.2, 0], [EX - 40, ZR - 4.2, 0]]) { board([['→', 70, '#ffffff']], 1.4, 0.5, x, 2.0, z, ry, '#14499a', '#ffffff'); post(x, z + (ry ? 0.05 : -0.05), 1.75, 0.08); } // eenrichtingsweg
    // ---- P1 Kort Parkeren: tarmac, white bays, the fence, the slagboom and its ticket machine
    flat(P1.x0, P1.x1, P1.z0, P1.z1, roadM, 0.018); flat(P1.bar - 3, P1.bar + 3, P1.z1, ZA - 4.4, roadM, 0.019);
    for (let x = P1.x0 + 3; x < P1.x1 - 2; x += 2.8) for (const z of [P1.z0 + 2.6, P1.z0 + 12.6]) H.flatLine(x, z - 2.3, x, z + 2.3, 0.1, 0.035);
    K.box(0.5, 1.2, 0.5, 0xd8202a, P1.bar - 3.4, 0.6, ZA - 6.6); K.box(0.5, 1.4, 0.4, 0xf2c31a, P1.bar + 3.4, 0.7, ZA - 6.2);
    { const arm = new THREE.Group(), a = deps.kit(); for (let i = 0; i < 6; i++) a.box(1.0, 0.1, 0.1, i % 2 ? 0xd8202a : WH, 0.5 + i, 0, 0); arm.add(a.build()); arm.position.set(P1.bar - 3.2, 1.05, ZA - 6.6); g.add(arm); fig.arm = arm; }
    board([['P1  Kort Parkeren', 52], [`W ${P1_FEE} · ophalen bij Aankomst`, 32]], 6.5, 2.0, P1.bar + 6, 3.0, ZA - 5.6, Math.PI); post(P1.bar + 6, ZA - 5.5, 2.6);
    for (let x = P1.x0; x < P1.x1 + 28; x += 2.5) K.box(0.06, 1.6, 0.06, 0x6a6e74, x, 0.8, P1.z0 - 0.25);
    for (let i = 0; i < 7; i++) { const c = deps.makeCar({ model: i % 3, paint: [0x8a8e94, 0x1a1c22, 0xe8e8e4, 0x7a2a2a, 0x2a4a7a, 0xd8c8a0, 0x3a5a3a][i] }); c.position.set(P1.x0 + 4.4 + i * 9.8 + (i % 2) * 2.8, 0, P1.z0 + (i % 2 ? 2.6 : 12.6)); c.rotation.y = Math.PI / 2 * (i % 2 ? 1 : -1); parkedG().add(c); }
    S(XA - 336, P1.bar - 3.2, ZA - 5.4, ZA - 4.9); S(P1.bar + 3.2, XA - 2, ZA - 5.4, ZA - 4.9); S(P1.x0 - 0.5, P1.x0, P1.z0, ZA - 5.4); S(P1.x1 + 27.5, P1.x1 + 28, P1.z0, ZA - 5.4); S(P1.x0, P1.x1 + 28, P1.z0 - 0.5, P1.z0);
    fig.barSol = S(P1.bar - 3.2, P1.bar + 3.2, ZA - 6.9, ZA - 6.3);
    // ---- the deck's walls, the plaza's bollards, the kerbs nobody drives over
    S(xOf(V3 - 2), xOf(V0 + 2), ZV - 5.1, ZV - 4.6); S(xOf(V3 - 2), xOf(V0 + 2), KERB + 0.2, KERB + 0.7); S(xOf(T1 + 4), xOf(T0 - 4), ZA + 4.6, ZA + 5.2);
    S(xOf(T1 + 4), xOf(T1 + 4) + 0.5, ZA + 4.6, ZV - 4.6); S(xOf(T0 - 4) - 0.5, xOf(T0 - 4), ZA + 4.6, ZV - 4.6); // the plaza's ends
    S(XA - 330, XA - 1, ZV - 5.1, ZV - 4.6); // nobody gets under the deck from the Vertrek plain side either
    fig.block = S(G.XC - G.RW2 - 0.5, G.XC + G.RW2 + 0.5, G.ZJ + 15, G.ZJ + 16); // Den Kaas: closed at the top
    { const b = deps.kit(); b.box(G.RW2 * 2, 1.0, 0.4, 0xd8202a, G.XC, G.UP + 0.5, G.ZJ + 15.5); for (let i = -3; i <= 3; i++) b.box(0.6, 0.4, 0.42, WH, G.XC + i * 1.2, G.UP + 0.5, G.ZJ + 15.5); fig.barrier = b.build(); g.add(fig.barrier); }
    airside(K, S, flat, board, post);
    // lamps along the roads, flags at the entrance, trolleys at Vertrek
    for (let x = XA - 330; x < XA; x += 24) { post(x, ZA - 5.2, 9, 0.16); K.box(1.6, 0.14, 0.4, STEEL, x, 9, ZA - 4.4); }
    for (let z = ZR + 24; z < ZS; z += 24) { post(EX + 5.6, z, 9, 0.16); K.box(0.4, 0.14, 1.6, STEEL, EX + 4.8, 9, z); }
    for (let x = XW + 30; x < EX - 40; x += 30) { post(x, ZR - 3.8, 8, 0.14); K.box(1.4, 0.14, 0.4, STEEL, x, 8, ZR - 3.1); }
    for (let i = 0; i < 6; i++) { const fz = ZR + 26 + i * 3; K.cyl(0.05, 0.06, 7, 0xc8ccd2, EX + 7.5, 3.5, fz, 6); K.box(0.03, 0.9, 1.5, [0xd8202a, WH, 0x14499a, 0xe8862c, 0xf2c31a, 0x2a8a4a][i], EX + 7.5, 6.4, fz + 0.8); }
    for (let i = 0; i < 6; i++) { const x = xOf(T0 + 2 + i * 0.34); K.box(0.32, 0.06, 0.8, 0xc8ccd2, x, VUP + 0.5, TZ - 2.2); K.box(0.3, 0.7, 0.04, 0xc8ccd2, x, VUP + 0.85, TZ - 1.85); }
    H.flushPaint(K);
    { const km = K.build(); if (km) { km.castShadow = true; km.receiveShadow = true; g.add(km); } }
    people();
    g.visible = false;
  }

  // ---- airside and landside (2026-12-06, Tristan: "the parking garage, the buildings next to it and the runway should have more
  // details, this might become a thing later in the game"): P2 with its floors, cars, spiral ramp and roof; the Kaasilton with podium,
  // tower and porte-cochère; the platform with stands, ground crew and three aircraft at the gates; a hangar, the fire station, a
  // turning radar, and a real runway with its markings where a plane takes off now and then.
  const RWZ = TZ + 178, RWW = 45, RWX0 = XW - 260, RWX1 = EX + 180; // the runway: along x behind the terminal
  // (2026-12-06, Tristan: "create real planes") an airliner the size of a Kaasbus A320: a lathed fuselage in a painted livery (windows,
  // doors, cheatline, the airline's name), swept tapered wings with winglets, a swept fin with the logo, nacelles with a fan face, the gear.
  // Nose along +x, wheels on y = 0. Materials are shared per colour, so a group of them merges into a few draw calls (mergeStatic).
  const JM = {}; const jmat = (k, f) => JM[k] || (JM[k] = f());
  const lamC = (c) => jmat('c' + c, () => deps.lam({ color: c }));
  // the fuselage paint: u runs round the body (0 the +z side, 0.25 the belly, 0.5 the -z side, 0.75 the top), v from tail (0) to nose (1).
  // (2026-12-06, Tristan: "make the letters nicer") drawn at 512 × 2048, the name in an italic airline face with an outline and a small
  // cheese-wedge mark, and the glyphs squashed by KA so they come out in proportion on a body that is 12.6 m round and 38.6 m long
  const BRAND = { KAASAIR: 'KaasAir', KAASLAND: 'Kaasland', EDAMJET: 'EdamJet', GOUDAVIA: 'Goudavia' };
  function liveryTex(liv, name, reg) {
    return jmat('t' + name, () => { const R = LOW ? 1.5 : 2, W = 256 * R, Hh = 1024 * R, KA = (W / 12.57) / (Hh / 38.6), c = cv(W, Hh, (gx) => {
      const col = '#' + liv.toString(16).padStart(6, '0'), dark = '#' + [16, 8, 0].map((sh) => Math.round(((liv >> sh) & 255) * 0.55).toString(16).padStart(2, '0')).join(''), U = (u) => u * W, V = (v) => (1 - v) * Hh;
      gx.fillStyle = '#f4f5f2'; gx.fillRect(0, 0, W, Hh); gx.fillStyle = '#c9ccd0'; gx.fillRect(U(0.14), 0, U(0.22), Hh); // white top, grey belly
      for (const [a, b] of [[0.012, 0.05], [0.45, 0.488]]) { gx.fillStyle = col; gx.fillRect(U(a), V(0.86), U(b - a), Hh * 0.8); gx.fillStyle = '#f6c900'; gx.fillRect(U(a > 0.3 ? a - 0.008 : b), V(0.86), U(0.006), Hh * 0.8); } // the cheatline both sides, a thin gold pinstripe
      gx.fillStyle = col; gx.fillRect(U(0.6), V(0.14), U(0.26), Hh * 0.1); // the tail end of the top in the livery colour
      gx.fillStyle = '#1e2832'; for (let v = 0.2; v < 0.82; v += 0.0145) for (const u of [0.963, 0.528]) { gx.beginPath(); gx.roundRect ? gx.roundRect(U(u) - 3 * R, V(v) - 4 * R, 6 * R, 7.5 * R, 2.5 * R) : gx.rect(U(u) - 3 * R, V(v) - 4 * R, 6 * R, 7.5 * R); gx.fill(); } // passenger windows, rounded
      gx.fillStyle = '#1a2430'; for (const [u, d] of [[0.94, -1], [0.55, 1]]) for (let k = 0; k < 3; k++) { const vv = 0.918 + k * 0.009; gx.beginPath(); gx.moveTo(U(u), V(vv)); gx.lineTo(U(u) + d * 9 * R, V(vv)); gx.lineTo(U(u) + d * 9 * R - d * 2 * R, V(vv + 0.007)); gx.lineTo(U(u) + d * 1 * R, V(vv + 0.007)); gx.closePath(); gx.fill(); } gx.fillRect(U(0.72), V(0.93) - 8 * R, U(0.06), 9 * R); // the cockpit windows wrapping over the nose
      gx.fillStyle = '#d8dade'; for (const v of [0.19, 0.86]) for (const u of [0.962, 0.529]) gx.fillRect(U(u) - 6 * R, V(v) - 9 * R, 12 * R, 18 * R); // the doors, a shade darker than the paint
      const txt = BRAND[name] || name, side = (u, flip, f) => { gx.save(); gx.translate(U(u), V(0.62)); gx.rotate(flip ? -Math.PI / 2 : Math.PI / 2); gx.scale(1, KA); f(); gx.restore(); };
      for (const [u, flip] of [[0.912, true], [0.583, false]]) side(u, flip, () => {
        gx.font = `italic 800 ${28 * R}px Rubik, "Segoe UI", "Trebuchet MS", Arial, sans-serif`; gx.textAlign = 'center'; gx.textBaseline = 'middle'; const tw = gx.measureText(txt).width;
        gx.lineJoin = 'round'; gx.lineWidth = 3.5 * R; gx.strokeStyle = "#ffffff"; gx.strokeText(txt, 0, 0); gx.fillStyle = col; gx.fillText(txt, 0, 0); gx.lineWidth = 1.2 * R; gx.strokeStyle = dark; gx.strokeText(txt, 0, 0);
        const x0 = -tw / 2 - 24 * R; gx.fillStyle = "#f6c900"; gx.beginPath(); gx.moveTo(x0 - 10 * R, 6 * R); gx.lineTo(x0 + 10 * R, -9 * R); gx.lineTo(x0 + 8 * R, 9 * R); gx.closePath(); gx.fill(); gx.fillStyle = '#e0a400'; for (const [a, b, r] of [[1, 2.5, 2.1], [5, -2.5, 1.4], [-4, 5, 1.1]]) { gx.beginPath(); gx.arc(x0 + a * R, b * R, r * R, 0, 7); gx.fill(); } }); // the name and the cheese mark
      for (const [u, flip] of [[0.985, true], [0.512, false]]) { gx.save(); gx.translate(U(u), V(0.16)); gx.rotate(flip ? -Math.PI / 2 : Math.PI / 2); gx.scale(1, KA); gx.fillStyle = '#4a5058'; gx.font = `700 ${15 * R}px Rubik, "Segoe UI", Arial, sans-serif`; gx.textAlign = 'center'; gx.textBaseline = 'middle'; gx.fillText(reg, 0, 0); gx.restore(); } });
      return deps.lam({ map: tex(c) }); }); }
  function finMat(liv) { return jmat('f' + liv, () => { const c = cv(256, 256, (gx, w, h) => { gx.fillStyle = '#' + liv.toString(16).padStart(6, '0'); gx.fillRect(0, 0, w, h); gx.fillStyle = '#f6c900'; gx.beginPath(); gx.moveTo(w * 0.28, h * 0.62); gx.lineTo(w * 0.78, h * 0.42); gx.lineTo(w * 0.7, h * 0.74); gx.closePath(); gx.fill(); gx.fillStyle = '#e8a800'; for (const [x, y, r] of [[0.55, 0.55, 0.04], [0.66, 0.6, 0.025], [0.48, 0.63, 0.02]]) { gx.beginPath(); gx.arc(w * x, h * y, w * r, 0, 7); gx.fill(); } });
    const t = tex(c); t.repeat.set(1 / 8, 1 / 7.5); t.offset.set(19.5 / 8, 0); return deps.lam({ map: t }); }); } // a cheese wedge on the tail
  const JG = {}; const jgeo = (k, f) => JG[k] || (JG[k] = f());
  function makeJet(liv, name, reg) {
    const J = new THREE.Group(), FY = 4.0, WHT = lamC(0xe4e7ea), GRY = lamC(0x9aa0a8), DK = lamC(0x1c2026), add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; J.add(o); return o; };
    const body = jgeo('body', () => new THREE.LatheGeometry([[0, -19.6], [0.3, -19.4], [0.75, -18], [1.3, -15.8], [1.75, -13], [1.98, -10], [2.0, -7], [2.0, 11], [1.92, 13.4], [1.68, 15.4], [1.3, 16.9], [0.85, 18], [0.4, 18.7], [0, 19]].map(([r, y]) => new THREE.Vector2(r, y)), 28));
    if (!body.userData.vlen) { const ps = body.attributes.position, uv = body.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, (ps.getY(i) + 19.6) / 38.6); uv.needsUpdate = true; body.userData.vlen = true; } // v by length, not by profile point, so the paint is not stretched along the straight middle
    add(body, liveryTex(liv, name, reg), 0, FY, 0, 0, 0, -Math.PI / 2);
    const wingShape = (pts) => { const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath(); return s; };
    const mirr = (pts, sd) => pts.map(([x, y]) => [x, y * sd]);
    const wing = (sd) => jgeo('wing' + sd, () => new THREE.ExtrudeGeometry(wingShape(mirr([[3.2, 0], [-4.4, 16.6], [-6.4, 17.2], [-6.2, 2.2], [-5.6, 0]], sd)), { depth: 0.32, bevelEnabled: false }));
    const stab = (sd) => jgeo('stab' + sd, () => new THREE.ExtrudeGeometry(wingShape(mirr([[-14.6, 0], [-18.4, 6.0], [-19.6, 6.0], [-19.2, 0]], sd)), { depth: 0.18, bevelEnabled: false }));
    const fin = jgeo('fin', () => new THREE.ExtrudeGeometry(wingShape([[-11.6, 0], [-17.4, 6.6], [-19.6, 6.6], [-19.7, 0]]), { depth: 0.36, bevelEnabled: false }));
    const wlet = jgeo('wlet', () => new THREE.ExtrudeGeometry(wingShape([[0, 0], [-1.2, 1.9], [-2.0, 1.9], [-2.0, 0]]), { depth: 0.12, bevelEnabled: false }));
    for (const sd of [1, -1]) { add(wing(sd), WHT, 0, FY - 1.3, sd * 1.4, Math.PI / 2 - sd * 0.07, 0, 0); add(stab(sd), WHT, 0, FY + 0.8, sd * 0.4, Math.PI / 2, 0, 0); add(wlet, finMat(liv), -4.2, FY - 1.1 + 1.3, sd * 18.2, 0, 0, 0); }
    add(fin, finMat(liv), 0, FY + 1.5, -0.18);
    const nac = jgeo('nac', () => new THREE.LatheGeometry([[0.98, -2.4], [1.12, -2.0], [1.16, -1.2], [1.12, 0.6], [0.92, 1.7], [0.6, 2.2], [0.3, 2.5]].map(([r, y]) => new THREE.Vector2(r, y)), 20)), fan = jgeo('fan', () => new THREE.CircleGeometry(0.98, 20));
    for (const sd of [1, -1]) { add(nac, GRY, 1.2, FY - 2.3, sd * 5.8, 0, 0, Math.PI / 2); add(fan, DK, 3.55, FY - 2.3, sd * 5.8, 0, Math.PI / 2, 0); add(jgeo('pyl', () => new THREE.BoxGeometry(3.0, 0.9, 0.28)), WHT, 0.4, FY - 1.55, sd * 5.8); }
    const strut = jgeo('strut', () => new THREE.CylinderGeometry(0.12, 0.12, FY - 1.6, 6)), wheel = jgeo('wheel', () => new THREE.CylinderGeometry(0.55, 0.55, 0.4, 12));
    for (const [x, z] of [[14.2, 0], [-1.6, 2.6], [-1.6, -2.6]]) { add(strut, GRY, x, 0.55 + (FY - 1.6) / 2, z); for (const dz of [-0.28, 0.28]) add(wheel, DK, x, 0.55, z + dz, Math.PI / 2); }
    return J;
  }
  const FLEET = [[0x14a0e0, 'KAASAIR', 'PH-KAA'], [0x14499a, 'KAASLAND', 'PH-EDY'], [0xe8862c, 'EDAMJET', 'PH-GDA'], [0x2a7a4a, 'GOUDAVIA', 'PH-GOU']];
  let fleet = null; const parkedG = () => fig.parked || (fig.parked = new THREE.Group(), g.add(fig.parked), fig.parked); // every parked car, merged per material at the end
  function plane(K, x, y, z, ry, liv, sc = 1) { // places a modelled airliner (K: unused, kept for the old call sites)
    const F = FLEET.find((f) => f[0] === liv) || [liv, 'KAASLAND', 'PH-XXX'], j = makeJet(F[0], F[1], F[2]); j.position.set(x, y, z); j.rotation.y = ry; j.scale.setScalar(sc); fleet.add(j); return j;
  }
  function airside(K, S, flat, board, post) {
    fleet = new THREE.Group(); g.add(fleet);
    const WH = 0xf4f2ec, CON = 0xc4c0b6, STEEL = 0x8a8e94, YEL = 0xf2c31a, CARS = [0x1a1c22, 0xc8102e, 0xe8e8e4, 0x2a5a9a, 0x6a6e74, 0x2a6a3a, 0xd8c8a0, 0x8a8e94];
    const cg = parkedG(); let nCar = 0; // (2026-12-06) the game's own textured car models, merged per material afterwards
    const car = (x, y, z, ry, col) => { const c = deps.makeCar({ model: nCar++ % 5, paint: col }); c.position.set(x, y, z); c.rotation.y = ry; cg.add(c); };
    // the tower (tall and thin with its wide cabin, like the one at Schiphol), with a turning radar beside it
    { const tx = xOf(300), tz = TZ + 70; K.cyl(2.0, 2.8, 52, 0xe8e8e4, tx, 26, tz, 12); K.cyl(6.0, 3.6, 4.0, 0x2a4a66, tx, 54, tz, 14); K.cyl(6.4, 6.4, 0.6, WH, tx, 56.3, tz, 14); K.cyl(1.4, 1.4, 4, WH, tx, 58.6, tz, 8); K.cyl(0.08, 0.08, 6, 0xd8202a, tx, 63, tz, 5); S(tx - 3, tx + 3, tz - 3, tz + 3);
      for (let i = 0; i < 6; i++) K.box(0.3, 3.4, 0.2, WH, tx + Math.cos(i * 1.047) * 5.4, 54, tz + Math.sin(i * 1.047) * 5.4, -i * 1.047); // the cabin's mullions
      const rx = tx + 30, rz = tz + 30; K.cyl(0.5, 0.8, 14, STEEL, rx, 7, rz, 8); const rad = new THREE.Group(), kr = deps.kit(); kr.box(7, 1.6, 0.3, 0xe8e8e4, 0, 0.8, 0.6, 0, -0.3, 0); kr.box(0.6, 0.6, 1.2, STEEL, 0, 0, 0); rad.add(kr.build()); rad.position.set(rx, 14.4, rz); g.add(rad); fig.radar = rad; }
    // ---- P2 Lang Parkeren: five open floors on a grid of columns, two-tone parapets, cars inside, a spiral ramp, lift cores, solar on the roof
    { const x0 = XA - 132, x1 = XA - 40, z0 = ZR + 12, z1 = ZA - 12, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, FH = 3.2, NL = 5;
      for (let lv = 0; lv <= NL; lv++) { const y = lv * FH; K.box(x1 - x0, 0.5, z1 - z0, CON, cx, y + 0.25, cz);
        if (lv) for (const [px, pz, w, d] of [[cx, z0 + 0.2, x1 - x0, 0.3], [cx, z1 - 0.2, x1 - x0, 0.3], [x0 + 0.2, cz, 0.3, z1 - z0], [x1 - 0.2, cz, 0.3, z1 - z0]]) { K.box(w, 1.0, d, lv % 2 ? 0xb8b2a4 : 0x8a7a6a, px, y + 1.0, pz); K.box(w + 0.02, 0.12, d + 0.02, 0x5a5048, px, y + 1.5, pz); } // parapet and its rail
        if (lv < NL) { for (let x = x0 + 1; x <= x1 - 1; x += 9) for (const z of [z0 + 1, cz, z1 - 1]) K.box(0.6, FH - 0.5, 0.6, 0xa8a49a, x, y + 0.5 + (FH - 0.5) / 2, z);
          for (let i = 0; i < 9; i++) { const k = (lv * 7 + i * 3) % 11; if (k < 3 || (IS_PHONE && (i + lv) % 2)) continue; car(x0 + 6 + i * 9.4, y + 0.5, i % 2 ? z0 + 4 : z1 - 4, Math.PI / 2, CARS[(lv * 3 + i) % CARS.length]); } // parked cars, nose in
          K.box(x1 - x0 - 2, 0.03, 0.14, WH, cx, y + 0.52, cz - 6); K.box(x1 - x0 - 2, 0.03, 0.14, WH, cx, y + 0.52, cz + 6); } }
      for (let x = x0 + 4; x < x1; x += 6) for (const z of [z0 + 6, z1 - 6]) K.box(4.6, 0.12, 2.4, 0x1e2e4e, x, NL * FH + 1.1, z, 0, 0.32, 0); // solar panels on the roof
      for (const x of [x0 + 10, x1 - 10]) { K.cyl(0.12, 0.16, 6, STEEL, x, NL * FH + 3.5, cz, 6); K.box(1.2, 0.2, 0.4, STEEL, x, NL * FH + 6.5, cz); }
      const rx = x1 + 8, rr = 7; K.cyl(1.4, 1.4, NL * FH + 1, CON, rx, (NL * FH + 1) / 2, cz, 12); // the spiral ramp: a core and a helix of slabs
      for (let i = 0; i < NL * 10; i++) { const a = i * Math.PI / 5, y = i * FH / 10 + 0.4; K.box(4.6, 0.35, 4.2, CON, rx + Math.cos(a) * rr * 0.6, y, cz + Math.sin(a) * rr * 0.6, -a, 0, 0.12); if (i % 2 === 0) K.box(0.25, 1.0, 4.2, 0xb8b2a4, rx + Math.cos(a) * (rr + 0.4), y + 0.6, cz + Math.sin(a) * (rr + 0.4), -a); }
      for (const [lx, lz] of [[x0 - 2.5, z0 + 6], [x0 - 2.5, z1 - 6]]) { K.box(5, NL * FH + 4, 5, 0x3a5a78, lx, (NL * FH + 4) / 2, lz); K.box(5.2, 0.5, 5.2, WH, lx, NL * FH + 4.2, lz); for (let y = 2; y < NL * FH + 3; y += FH) K.box(5.1, 0.2, 5.1, 0xd8d4cc, lx, y, lz); } // glass lift and stair cores
      K.box(x1 - x0, 1.0, 0.3, 0x14499a, cx, NL * FH + 2.0, z1 + 0.1); board([['P2  Lang Parkeren', 60, '#ffffff']], 16, 2.4, cx, NL * FH + 3.6, z1 + 0.3, 0, '#14499a', '#ffffff');
      board([['P2  Lang Parkeren', 52, '#ffffff'], ['VRIJ  214', 64, '#5aff7a'], ['W 4 / uur · W 30 / dag', 28, '#ffffff']], 6, 3.2, cx + 20, 3.4, z0 - 0.4, Math.PI, '#14499a', '#ffffff'); post(cx + 20, z0 - 0.3, 1.8, 0.2);
      flat(cx - 4, cx + 4, ZR + 3, z0, deps.roadMat, 0.03); for (const dx of [-1, 1]) { K.box(0.5, 1.2, 0.5, 0xd8202a, cx + dx * 4.4, 0.6, z0 - 2); K.box(3.6, 0.1, 0.1, 0xd8202a, cx + dx * 2.4, 1.05, z0 - 2); } // the way in from the ring road, two slagbomen
      S(x0 - 5, rx + rr + 1, z0, z1); }
    // ---- the Kaasilton: a two-storey glass podium, a tower set back on it, floor bands and mullions, a porte-cochère facing the ring road
    { const x0 = XA - 320, x1 = XA - 262, z0 = ZR + 14, z1 = ZA - 14, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, TH = 36;
      const gp = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 7, z1 - z0), mats().glass); gp.position.set(cx, 3.5, cz); g.add(gp); K.box(x1 - x0 + 1, 0.6, z1 - z0 + 1, WH, cx, 7.2, cz);
      const tx0 = x0 + 5, tx1 = x1 - 5, tz0 = z0 + 10, tz1 = z1 - 6, tcx = (tx0 + tx1) / 2, tcz = (tz0 + tz1) / 2;
      K.box(tx1 - tx0, TH - 7, tz1 - tz0, 0x2e4a66, tcx, 7 + (TH - 7) / 2, tcz); // the glass of the tower...
      for (let y = 9; y < TH; y += 3) K.box(tx1 - tx0 + 0.3, 0.7, tz1 - tz0 + 0.3, 0xe8e4dc, tcx, y, tcz); // ...floor bands...
      for (let x = tx0 + 1.5; x < tx1; x += 3) for (const z of [tz0 - 0.18, tz1 + 0.18]) K.box(0.25, TH - 7, 0.2, 0xe8e4dc, x, 7 + (TH - 7) / 2, z); // ...mullions
      for (let z = tz0 + 1.5; z < tz1; z += 3) for (const x of [tx0 - 0.18, tx1 + 0.18]) K.box(0.2, TH - 7, 0.25, 0xe8e4dc, x, 7 + (TH - 7) / 2, z);
      K.box(tx1 - tx0 + 2, 1.2, tz1 - tz0 + 2, WH, tcx, TH + 0.6, tcz); K.box(12, 3, 8, 0x9a9690, tcx + 6, TH + 2.7, tcz); K.cyl(0.1, 0.12, 9, STEEL, tcx - 10, TH + 5.7, tcz, 6); // roof, plant room, mast
      board([['KAASILTON', 80, '#ffffff']], 22, 3.0, tcx, TH + 2.8, tz0 - 0.5, Math.PI, '#1a2a4a', '#ffffff'); board([['KAASILTON', 70, '#ffffff'], ['Schiptagat Airport Hotel', 30, '#ffffff']], 18, 3.4, tcx, TH - 3, tz1 + 0.3, 0, '#1a2a4a', '#ffffff');
      K.box(20, 0.6, 10, WH, cx, 5.2, z0 - 5); for (const dx of [-9, 9]) for (const dz of [-9, -1.2]) K.cyl(0.25, 0.25, 5, 0xc8ccd2, cx + dx, 2.6, z0 + dz, 8); board([['KAASILTON', 46, '#ffffff']], 7, 1.0, cx, 5.0, z0 - 10.05, Math.PI, '#1a2a4a', '#ffffff'); // the porte-cochère
      flat(cx - 12, cx + 12, ZR + 3, z0, deps.roadMat, 0.03); for (let i = 0; i < 3; i++) { const fx = cx - 14 - i * 2.4; K.cyl(0.06, 0.07, 9, 0xc8ccd2, fx, 4.5, z0 - 2, 6); K.box(0.03, 1.1, 1.8, [0xd8202a, 0x1a2a4a, 0xf2c31a][i], fx, 8.2, z0 - 1.1); }
      for (const dx of [-16, 16]) { K.box(3, 0.8, 3, 0x9a8a7a, cx + dx, 0.4, z0 - 3); K.geo(new THREE.SphereGeometry(1.4, 8, 6), 0x3f6a34, cx + dx, 1.6, z0 - 3); }
      car(cx - 4, 0, z0 - 5, 0, 0x1a1c22); car(cx + 5, 0, z0 - 5, Math.PI, 0xe8e8e4);
      S(x0, x1, z0, z1); }
    // ---- the platform: concrete, the stands with their yellow lead-in lines, the aircraft, jetways and the crews round them
    flat(xOf(T1 + 60), XA + 30, TZ + 40, TZ + 150, deps.lam({ color: 0x9a9c9e }), 0.012, false);
    for (let x = xOf(T1 + 60); x < XA + 30; x += 7.5) K.box(0.08, 0.02, 110, 0x86888a, x, 0.02, TZ + 95); // expansion joints
    [[T0 + 10, 0x14a0e0, 'D1'], [T0 + 60, 0x14499a, 'D2'], [T0 + 110, 0xe8862c, 'D3']].forEach(([u, liv, nm], i) => { const px = xOf(u), pz = TZ + 64;
      plane(K, px, 0, pz, Math.PI / 2, liv); // nose to the terminal (north)
      K.box(0.3, 0.02, 60, YEL, px, 0.03, pz + 4); K.box(8, 0.02, 0.3, YEL, px, 0.03, TZ + 44); board([[nm, 80, '#111111']], 2.2, 1.4, px + 6, 2.6, TZ + 41, 0, '#f6c900', '#111111'); // lead-in line, stop bar, the stand
      K.box(2.6, 3.2, 14, 0xd8d4ca, px + 3, VUP - 1, TZ + 47); K.cyl(1.8, 1.8, 3.4, 0xc8c4ba, px + 3, VUP - 1, TZ + 54.5, 12); K.box(0.8, VUP - 2.6, 0.8, STEEL, px + 3, (VUP - 2.6) / 2, TZ + 53); // the jetway, its rotunda and leg
      if (i === 0) { K.box(2.6, 1.4, 1.6, YEL, px - 9, 0.9, pz - 6); for (let k = 0; k < 3; k++) { K.box(2.8, 1.6, 1.6, 0x9aa0a6, px - 13 - k * 3.4, 1.1, pz - 6); K.box(2.4, 0.9, 1.5, [0x3a6aaa, 0xd8202a, 0x2a2a2e][k], px - 13 - k * 3.4, 1.9, pz - 6); } } // a tug and its baggage carts
      if (i === 1) { K.box(9, 3, 2.6, WH, px + 10, 1.9, pz + 4); K.box(3, 2.6, 2.6, 0xd8202a, px + 15.5, 1.7, pz + 4); board([['KAASOLIE  JET A-1', 40, '#ffffff']], 7, 1.0, px + 10, 2.2, pz + 2.65, 0, '#d86a10', '#ffffff'); } // the fuel truck
      if (i === 2) { K.box(6, 1.2, 2.4, WH, px - 10, 1.0, pz + 8); for (let k = 0; k < 8; k++) K.box(1.2, 0.2, 2.0, 0x9aa0a6, px - 9 + k * 0.8, 1.6 + k * 0.45, pz + 8); K.box(5, 3.4, 2.4, 0x2a4a8a, px - 9, 2.6, pz - 8); K.box(4, 0.3, 2.6, 0xc8ccd2, px - 6.5, 4.4, pz - 8); } // stairs and the catering truck
    });
    // the hangar: a barrel roof, its big doors with two open and a plane inside, and the airline on top
    { const hx = XA - 46, hz = TZ + 82, L = 60, R = 24; K.cyl(R, R, L, 0xd8dcdf, hx, 0, hz, 18, 0, 0, Math.PI / 2); K.box(L + 0.4, 6, R * 2 + 0.4, 0xb8bcc0, hx, 3, hz);
      for (let i = 0; i < 6; i++) K.box(0.4, 14, 7.6, i < 2 || i > 3 ? 0x6a7a8a : 0x2a2c30, hx - L / 2 - 0.25, 7, hz - R + 4 + i * 8);
      plane(K, hx - L / 2 + 14, 0, hz, Math.PI, 0x2a7a4a, 0.85); board([['KAASLAND AIR', 90, '#14499a'], ['Maintenance · Onderhoud', 34, '#14499a']], 30, 5, hx - L / 2 - 0.5, 18, hz, -Math.PI / 2, '#f4f4f0', '#14499a'); S(hx - L / 2, hx + L / 2, hz - R, hz + R); }
    // the fire station by the runway, and the windsock
    { const fx = EX + 40, fz = TZ + 140; K.box(30, 8, 16, 0xe8e4dc, fx, 4, fz); for (let i = 0; i < 4; i++) K.box(5.5, 5.5, 0.2, 0xc8102e, fx - 10.5 + i * 7, 2.75, fz - 8.05); K.box(30.4, 0.6, 16.4, 0xc8102e, fx, 8.2, fz); board([['BRANDWEER', 54, '#ffffff'], ['Schiptagat', 30, '#ffffff']], 10, 2, fx, 6.6, fz - 8.2, Math.PI, '#c8102e', '#ffffff');
      for (let i = 0; i < 2; i++) { K.box(9, 3.2, 3, 0xe8e030, fx - 8 + i * 12, 1.9, fz - 14); K.box(3, 1.4, 2.8, 0xe8e030, fx - 3.2 + i * 12, 3.9, fz - 14); }
      K.cyl(0.08, 0.1, 7, STEEL, RWX1 - 120, 3.5, RWZ - RWW / 2 - 14, 6); for (let i = 0; i < 4; i++) K.cyl(0.55 - i * 0.1, 0.45 - i * 0.1, 0.9, i % 2 ? WH : 0xff6a1a, RWX1 - 120 + 0.5 + i * 0.9, 6.6, RWZ - RWW / 2 - 14, 8, 0, 0, Math.PI / 2); }
    // ---- the runway: dark asphalt, white edges, centre line, piano keys and numbers at both thresholds, touchdown bars, edge lights; two taxiways in
    { flat(RWX0, RWX1, RWZ - RWW / 2, RWZ + RWW / 2, deps.lam({ color: 0x3e4044 }), 0.014, false); flat(RWX0 - 40, RWX1 + 40, RWZ - RWW / 2 - 25, RWZ + RWW / 2 + 25, deps.lam({ color: 0x86a858 }), 0.008, false);
      for (const z of [RWZ - RWW / 2 + 1, RWZ + RWW / 2 - 1]) H.flatLine(RWX0, z, RWX1, z, 0.9, 0.03);
      for (let x = RWX0 + 70; x < RWX1 - 70; x += 50) H.flatLine(x, RWZ, x + 30, RWZ, 0.9, 0.03);
      for (const [x0, d] of [[RWX0 + 6, 1], [RWX1 - 6, -1]]) { for (let k = 0; k < 8; k++) for (const sd of [-1, 1]) H.flatLine(x0, RWZ + sd * (3 + k * 2.4), x0 + d * 30, RWZ + sd * (3 + k * 2.4), 1.4, 0.03);
        for (const off of [150, 300]) for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) H.flatLine(x0 + d * off, RWZ + sd * (6 + k * 2), x0 + d * (off + 22), RWZ + sd * (6 + k * 2), 1.0, 0.03); }
      for (const [x, ry, t] of [[RWX0 + 48, -Math.PI / 2, '09'], [RWX1 - 48, Math.PI / 2, '27']]) { const tc = cv(256, 128, (gx, w, h) => { gx.fillStyle = '#fff'; gx.font = '900 110px Arial Black, Impact, sans-serif'; gx.textAlign = 'center'; gx.textBaseline = 'middle'; gx.fillText(t, w / 2, h / 2 + 6); });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), new THREE.MeshLambertMaterial({ map: tex(tc), transparent: true, depthWrite: false })); m.rotation.set(-Math.PI / 2, 0, ry); m.position.set(x, 0.05, RWZ); g.add(m); }
      for (let x = RWX0; x <= RWX1; x += 60) for (const z of [RWZ - RWW / 2 - 1.5, RWZ + RWW / 2 + 1.5]) { K.box(0.3, 0.5, 0.3, 0x5a5e64, x, 0.25, z); K.box(0.36, 0.2, 0.36, 0xfff4c0, x, 0.6, z); }
      for (const tx of [xOf(T0 + 60), XA + 10]) { flat(tx - 11, tx + 11, TZ + 150, RWZ - RWW / 2, deps.lam({ color: 0x5a5c60 }), 0.013, false); K.box(0.3, 0.02, RWZ - RWW / 2 - TZ - 150, YEL, tx, 0.03, (TZ + 150 + RWZ - RWW / 2) / 2); for (let k = 0; k < 4; k++) K.box(22, 0.02, 0.3, YEL, tx, 0.03, RWZ - RWW / 2 - 6 - k * 0.8); for (let z = TZ + 152; z < RWZ - RWW / 2; z += 30) K.box(0.3, 0.4, 0.3, 0x2a6aea, tx - 12, 0.2, z); } // taxiways, their yellow lines, holding bars, blue lights
      for (let x = xOf(T1 + 60); x < XA + 30; x += 3) K.box(0.05, 2.4, 0.05, 0x6a6e74, x, 1.2, TZ + 151); K.box(XA + 30 - xOf(T1 + 60), 0.05, 0.05, 0x6a6e74, (xOf(T1 + 60) + XA + 30) / 2, 2.4, TZ + 151); } // the fence round the platform
    // a plane of its own that takes off every minute or so (moved in airsideTick)
    { const jet = new THREE.Group(); jet.add(makeJet(0xc8102e, 'KAASAIR', 'PH-TKO')); jet.visible = false; g.add(jet); fig.jet = jet; fig.jetT = 8; }
    mergeStatic(fleet); mergeStatic(cg); // the parked aircraft and the cars: a handful of draw calls each
  }
  function airsideTick(dt) {
    if (fig.radar) fig.radar.rotation.y += dt * 1.6;
    const J = fig.jet; if (!J) return; fig.jetT -= dt;
    if (!J.visible) { if (fig.jetT <= 0) { J.visible = true; J.position.set(RWX1 - 40, 0, RWZ); J.rotation.set(0, Math.PI, 0); fig.jetV = 0; } return; }
    fig.jetV = Math.min(85, fig.jetV + dt * (fig.jetV < 70 ? 3.2 : 2)); J.position.x -= fig.jetV * dt;
    if (fig.jetV > 66) { J.rotation.z = Math.min(0.16, J.rotation.z + dt * 0.12); J.position.y += Math.sin(J.rotation.z) * fig.jetV * dt; } // rotate and climb
    if (J.position.y > 260 || J.position.x < RWX0 - 1500) { J.visible = false; J.rotation.z = 0; J.position.y = 0; fig.jetT = 45 + Math.random() * 30; }
  }

  // ---- people: walkers with their cases, two BOAs, and the cars that drop people off and loop round the ring
  const NW = IS_PHONE ? 4 : 10, NC = IS_PHONE ? 3 : 6;
  let caseGeo = null, caseMat = null;
  let life = null; // the walkers, BOAs and cars: only alive once Eddy is off the snelweg
  function people() {
    life = new THREE.Group(); g.add(life);
    caseGeo = new THREE.BoxGeometry(0.42, 0.55, 0.26); caseMat = deps.lam({ color: 0x2a3a5a });
    for (let i = 0; i < NW; i++) { const p = deps.passerBy(901 + i * 37); p.visible = false; life.add(p); if (i % 3 !== 2) { const c = new THREE.Mesh(caseGeo, i % 2 ? caseMat : deps.lam({ color: [0xd8202a, 0xe8862c, 0x7a7a80][i % 3] })); c.position.set(0.3, 0.3, -0.45); p.add(c); }
      walkers.push({ p, on: false, t: 1 + i * 0.8, a: null, b: null, wait: 0, deck: i % 2 === 0, back: false, ride: null }); }
    if (deps.makeHandhaver) for (const [i, deck] of [[0, true], [1, false]]) { const p = deps.makeHandhaver(); life.add(p); boas.push({ p, deck, x: deck ? xOf(150) : xOf(190), dir: i ? 1 : -1, mode: 'walk', t: 0, target: null, cool: 0 }); }
    for (let i = 0; i < NC; i++) { const c = deps.makeCar({ model: i % 4, paint: [0x1a1c22, 0xc8102e, 0xe8e8e4, 0x2a5a9a, 0x6a6e74, 0x2a6a3a][i % 6] }); life.add(c); const sol = deps.solid(0, 0.1, 0, 0.1); sol.off = true; sols.push(sol);
      cars.push({ c, sol, route: i % 2 ? 'A' : 'V', s: 0, v: 0, stop: -1, wait: 0, done: false, ped: null }); }
  }
  // the cars' two laps: Vertrek (up on the deck, a stop in the Kiss & Ride lane) and Aankomst (a stop at the taxi kerb); both
  // go round the ring road and back in at the top. The deck's lane change into the kerb lane is part of the line.
  let LAP = null;
  function laps() {
    if (LAP) return LAP;
    const pts = (Q, a = 0, b = Q.L, step = 3) => { const o = []; for (let s = a; s <= b; s += step) { const p = H.rampAt(Q, s); o.push([p.x, p.z]); } return o; };
    const ring = [...pts(CR, 0, CR.L, 2), [EX - 40, ZR], ...pts(RM, 0, RM.L, 2)];
    const V = [[XWL, ZR + 24], [XE, ZR + 40], [XE, ZS], ...pts(VK, 0, VK.L, 2), [xOf(30), ZV - 2.2], [xOf(KR.u0 - 14), ZV - 2.2], [xOf(KR.u0), KR.z], [xOf(KR.u1), KR.z], [xOf(KR.u1 + 14), ZV - 2.2], [xOf(V3 + 4), ZV - 2.2], ...pts(VX, 0, VX.L, 2), [XW - 1.75, ZX - 6], [XW + 1.75, ZR + 30], ...ring];
    const A = [[XWL, ZR + 24], [XWL, ZS], ...pts(AK, 0, AK.L, 2), [xOf(T0 - 16), ZA - 2.2], [xOf(T0 - 4), SV.z], [xOf(T1), SV.z], [xOf(T1 + 12), ZA - 2.2], ...pts(AX, 0, AX.L, 2), [XW + 1.75, ZR + 30], ...ring];
    const close = (P) => H.lineOf([...P, P[0]]);
    const LV = close(V), LA = close(A), stopAt = (Q, x0, x1) => { let best = 0; for (let s = 0; s < Q.L; s += 1) { const p = H.rampAt(Q, s); if (p.x < x0 && p.x > x1) { best = s; break; } } return best; };
    return (LAP = { V: LV, A: LA, kr0: stopAt(LV, xOf(KR.u0 + 8), xOf(KR.u1)), sv0: stopAt(LA, xOf(T0 + 4), xOf(T1)) });
  }

  // the lanes, for the arrows on the road (js/rijstrook.js): in off the afrit, left up to Vertrek or right to Aankomst, and out over the flyover or round again
  const lanes = () => { const split = [0, ZG - 6 - ZR - 21], late = [14, 1e9]; return [{ p: AF.P }, { p: [[XE, ZR + 21], [XE, ZS]], open: split, w: 1.02 }, { p: [[XWL, ZR + 21], [XWL, ZS]], open: split, w: 1.02 }, // over to your side before the solid line under the gantry
    { p: [...VK.P, [xOf(30), ZV - 2.2], [xOf(V3 + 4), ZV - 2.2], ...VX.P], y: yVert, open: late }, { p: [[xOf(KR.u0 - 14), ZV - 2.2], [xOf(KR.u0), KR.z], [xOf(KR.u1), KR.z], [xOf(KR.u1 + 14), ZV - 2.2]], y: yVert },
    { p: [...AK.P, [XWL - 30, ZA - 2.2], [xOf(V3), ZA - 2.2], ...AX.P.slice(3)], open: late }, { p: [[XW - 1.75, ZX], [XW - 1.75, ZR + 18]] }, { p: [[XW + 1.75, ZX], [XW + 1.75, ZR + 18]], w: 1.1 }, // the weefvak: left for the A4 early
    { p: [...CR.P, ...RM.P] }, { p: FLY.P, y: (x, z) => yF(flyNear(x, z).s) }]; };

  // ---- the ground: the deck, then nothing but flat polder
  function setFly(on) { R.flyUp = on; for (const q of flyUp) q.off = !on; for (const q of flyLow) q.off = on; if (C.crossOff) C.crossOff(on); }
  function flyGround(x, z) { if (overDeck(x, z)) return R.flyUp && Math.abs(x - XF) < 3.4 ? FUP : 0; const n = flyNear(x, z), y0 = yF(n.s); if (y0 <= 0) return 0; const end = n.s <= 0.01 || n.s >= FLY.L - 0.01, d = end ? n.q : Math.abs(n.d); return d <= 3.0 ? y0 : Math.max(0, y0 - (d - 3.0) / 1.6); }
  function ground(x, z) { if (!g || !g.visible) return 0; if (flyBox(x, z)) { const y = flyGround(x, z); if (y > 0) return y; } const u = XA - x; if (u < V0 - 1 || u > V3 + 1) return 0; const zz = z - ZV; if (zz < -5.2) return 0; if (zz < 5.4 || (u > V1 - 2 && u < V2 + 2 && z < TZ + 0.2)) return yVert(x); return 0; }

  // ---- show / start
  function show(on) {
    if (on && !g) build(); if (!g) return; g.visible = on; for (const q of sols) q.off = !on; for (const q of flyUp) q.off = true; R.flyUp = false; R.flyWarn = false; if (on) for (const q of flyLow) q.off = false; else if (C.crossOff) C.crossOff(false); for (const c of cars) c.sol.off = !on;
    { const open = !!(deps.kaasOpen && deps.kaasOpen()); fig.barrier.visible = !open; fig.signs[0].visible = !open; fig.signs[1].visible = open; if (on && open) fig.block.off = true; } // Den Kaas (js/denkaas.js)
    if (on) { fig.paid = false; fig.arm.rotation.z = 0; fig.barSol.off = false; R.kr = 0; R.krZone = null; R.boa = null; R.krFined = 0; placeTraffic(); }
    if (fig.pa) fig.pa.visible = false;
  }
  function placeTraffic() {
    const L = laps(); cars.forEach((k, i) => { const Q = L[k.route]; k.s = (i * 0.37 + 0.1) * Q.L % Q.L; k.v = 7; k.wait = 0; k.done = false; k.stop = k.route === 'V' ? L.kr0 + (i % 3) * 18 : L.sv0 + (i % 2) * 30; });
    walkers.forEach((w, i) => { w.on = false; w.t = 0.4 + i * 0.6; w.ride = null; });
    boas.forEach((b, i) => { b.mode = 'walk'; b.x = b.deck ? xOf(150 + i * 20) : xOf(200); b.target = null; b.cool = 0; b.p.visible = true; });
  }
  function start(job) {
    if (fig.pa) fig.pa.visible = false; R.paWalk = null;
    if (job && job.kind === 'pickup' && deps.makePa) { if (!fig.pa) { fig.pa = deps.makePa(); g.add(fig.pa); } const p = fig.pa, d = DOORS[1]; p.visible = true; p.position.set(d.x, d.y, d.z + 0.3); p.rotation.y = Math.PI; }
  }
  function arrive() {
    R.airIn = true; const J = R.job, Bu = deps.buurt();
    if (J && J.kind === 'pickup') { if (Bu) Bu.setPoint(xOf(175), KR.z, `Vertrek · ${J.who}`); deps.toast('SCHIPTAGAT', `Keep <b>left</b> for <b>Vertrek</b>, up the ramp, and stop in the pink <b>Kiss & Ride</b> lane: ${J.who} comes upstairs (Aankomst means P1, W ${P1_FEE}). ${KR.max} seconds, then a BOA comes for you.`, 6.5); }
    else if (J) { if (Bu) Bu.setPoint(xOf(175), KR.z, 'Vertrek'); deps.toast('SCHIPTAGAT', `${J.who} has a plane to catch. Keep <b>left</b> for <b>Vertrek</b>, up the ramp, and stop in the pink <b>Kiss & Ride</b> lane. ${KR.max} seconds max: there are BOAs.`, 6.5); }
    else { if (Bu) Bu.setPoint(OPRIT.x, OPRIT.z, 'A4 oprit'); deps.toast('SCHIPTAGAT', 'Vertrek left and up, Aankomst right. One way round: at the end the A4 oprit home, or the ring road back for another go.', 5); }
  }
  const toOprit = () => { const Bu = deps.buurt(); if (Bu) Bu.setPoint(OPRIT.x, OPRIT.z, 'A4 oprit'); };

  // ---- per frame. Returns true when the trip ended this frame.
  const tmp = { x: 0, z: 0 };
  function update(dt, veh, van) {
    const B = veh.B, sp = Math.abs(B.v), J = R.job, vy = van.position.y;
    if (!R.airIn && B.z > G.SEDGE + 16 && B.x < EX + 30 && B.x > XW - 20) arrive();
    life.visible = !!R.airIn; for (const k of cars) if (!R.airIn) k.sol.off = true;
    if (R.airIn) { walk(dt); boaTick(dt, B, sp, vy); traffic(dt, B, vy); airsideTick(dt); }
    { const u = uOf(B.x), under = u > T0 - 30 && u < T1 + 30 && B.z > ZV - 6 && vy > 2, m = fig.over.material, o = m.opacity + ((under ? 0.14 : 1) - m.opacity) * Math.min(1, dt * 5); m.opacity = o; m.depthWrite = o > 0.95; fig.over.castShadow = true; }
    if (fig.pa && fig.pa.visible && deps.animate) deps.animate(fig.pa, R.paWalk ? 1.6 : 0, dt);
    // the slagboom
    { const near = Math.abs(B.x - P1.bar) < 3.4 && B.z < ZA - 4.4 + 0.6 && B.z > ZA - 9.5;
      if (near && !fig.paid && !R.asking && B.z > ZA - 7.5) { R.asking = true; B.v = 0;
        deps.choice('P1 · Kort Parkeren', `The machine wants W ${P1_FEE} before the arm goes up.${J && J.kind === 'pickup' ? ` ${J.who} said he would wait at Aankomst.` : ''}`, [`Pay W ${P1_FEE}`, 'Drive on'], (i) => { R.asking = false; if (i === 0) { if (deps.pay && deps.pay(P1_FEE)) { fig.paid = true; fig.barSol.off = true; deps.beep(880, 0.08, 'triangle', 0.04); } else deps.toast('P1', 'Not enough Wilders. The arm stays down.', 2.4); } B.z = Math.max(B.z, ZA - 4.4 + 0.8); }); }
      fig.arm.rotation.z += ((fig.paid ? 1.45 : 0) - fig.arm.rotation.z) * Math.min(1, dt * 3); }
    // the zones: Kiss & Ride up on the deck, the stopverbod at Aankomst. The clock runs while the van stands in one.
    const u = uOf(B.x), inKR = u > KR.u0 && u < KR.u1 && Math.abs(B.z - KR.z) < 2.3 && Math.abs(vy - VUP) < 0.7, inSV = u > SV.u0 && u < SV.u1 && Math.abs(B.z - SV.z) < 2.1 && vy < 0.6;
    const zone = inKR ? KR : inSV ? SV : null, standing = zone && sp < 1.2;
    if (zone !== R.krZone) { R.krZone = zone; R.kr = 0; }
    if (standing && !state.inDialogue && !R.asking && !state.inPC) R.kr += dt; else if (!zone) R.kr = 0;
    if (standing && R.kr > zone.max && !R.boa) sendBoa(B, zone);
    // the job at the kerb
    if (J && !J.done && !R.asking && !state.inDialogue) {
      const atP = Math.abs(B.x - P1.bay.x) < 4.6 && Math.abs(B.z - P1.bay.z) < 2.4 && vy < 0.6 && sp < 1.6;
      if (J.kind === 'pickup' && !J.aboard) {
        if (inKR && sp < 1.2 && fig.pa) { // he comes out of the doors and walks to the van
          tmp.x = B.x; tmp.z = KERB + 0.9; const p = fig.pa.position, dx = tmp.x - p.x, dz = tmp.z - p.z, d = Math.hypot(dx, dz);
          if (d > 0.8) { R.paWalk = true; const st = Math.min(d, 1.7 * dt); p.x += dx / d * st; p.z += dz / d * st; fig.pa.rotation.y = Math.atan2(dx, dz); }
          else aboard(false);
        } else if (atP) aboard(true);
        else if (R.paWalk && fig.pa) R.paWalk = false; // Eddy drove on: he stands and waits where he is
      } else if (J.kind === 'drop' && inKR && sp < 1.2) { B.v = 0; J.done = true; deps.beep(523, 0.12, 'triangle', 0.05);
        if (deps.makePa) { if (!fig.pa) { fig.pa = deps.makePa(); g.add(fig.pa); } const p = fig.pa; p.visible = true; p.position.set(B.x, VUP + 0.18, KERB + 0.9); R.paWalk = 'off'; }
        (deps.dialogue || ((l, cb) => cb()))(J.lines || [[J.who, 'This is me. Vertrek. Do not wait, I hate goodbyes.']], () => { toOprit(); deps.toast(`${J.who.toUpperCase()} IS OFF`, 'Through the sliding doors and gone. Drive on: one way round, the A4 oprit at the end.', 4.5); if (J.onDone) J.onDone(); }); }
    }
    if (R.paWalk === 'off' && fig.pa && fig.pa.visible) { const p = fig.pa.position, d0 = DOORS.reduce((a, d) => (Math.abs(d.x - p.x) < Math.abs(a.x - p.x) ? d : a)), dx = d0.x - p.x, dz = d0.z - p.z, d = Math.hypot(dx, dz); if (d < 0.6) { fig.pa.visible = false; R.paWalk = null; } else { p.x += dx / d * 1.5 * dt; p.z += dz / d * 1.5 * dt; fig.pa.rotation.y = Math.atan2(dx, dz); } }
    // the flyover: up on it or down below? (over the carriageways the deck keeps the level the van came with)
    if (!overDeck(B.x, B.z)) { let on = false; if (flyBox(B.x, B.z)) { const n = flyNear(B.x, B.z); on = Math.abs(n.d) < 3.6 && n.s > FS.a && n.s < FS.d && vy > 0.8; if (n.s > FS.a - 10 && n.s < FS.a && !R.flyWarn && J && J.kind === 'pickup' && !J.aboard) { R.flyWarn = true; deps.toast('NOG NIET', `${J.who} is still waiting at Schiptagat. The A4 takes you home without him: right at the fork is the ring road back.`, 4); } } if (on !== !!R.flyUp) setFly(on); }
    return false;
  }
  function aboard(p1) {
    const J = R.job, B = C.veh().B; B.v = 0; J.aboard = true; R.paWalk = null; if (fig.pa) fig.pa.visible = false; deps.beep(660, 0.1, 'triangle', 0.05); if (J.onAboard) J.onAboard();
    const pre = J.who === 'Freddy Sr.' ? (!p1 ? [['Freddy Sr.', 'VERTREK?! I land at Aankomst, Eddy. I just walked up two escalators with a sombrero and the duty-free.'], ['Eddy Jr.', 'Aankomst is P1, Pa. Fifteen Wilders.'], ['Freddy Sr.', '...That is my son. Freddy\'s Rule Number One: never pay to wait. I taught you well.'], ['Freddy Sr.', 'Now DRIVE, before that BOA with the little cap writes us both up.']] : [['Freddy Sr.', 'You PAID for P1? Fifteen Wilders to stand still? Who raised you?'], ['Eddy Jr.', 'You did, Pa.'], ['Freddy Sr.', 'Then I failed. Next time, Vertrek. Everybody picks up at Vertrek.']]) : [];
    (deps.dialogue || ((l, cb) => cb()))([...pre, ...(J.lines || [[J.who, 'There you are.']])], () => { toOprit(); deps.toast(`${J.who.toUpperCase()} IS IN`, 'Suitcases in the back. One way round: down at the end, then straight on for the A4 oprit.', 4.5); });
  }

  // ---- the BOAs: they walk their beat, and when a van stands too long one walks over and writes it up
  const LINES = { KR: ['Kiss & Ride, meneer. Kissen en rijden. Niet kissen en wonen.', 'Veertig seconden is veertig seconden. Ik schrijf.', 'Dit is geen camping. Bon.', 'Zo, uitgezoend? Dan gaan we schrijven.'], SV: ['Stopverbod! Gele streep, ziet u die niet?', 'Alleen taxi en bus hier. U bent geen taxi. Bon.', 'Even wachten is ook stilstaan, meneer.'] };
  const ESC = ['Ja, rij maar door!', 'Volgende keer heb ik je!', 'Ik heb je kenteken, hoor!'];
  function sendBoa(B, zone) {
    const deck = zone === KR, b = boas.find((q) => q.deck === deck) || boas[0]; if (!b) { fine(zone); return; }
    R.boa = { b, zone, x: B.x, z: B.z }; b.mode = 'go'; b.target = { x: B.x, z: deck ? KERB + 0.9 : ZA + 5.4 };
    if (deps.personSay) deps.personSay(b.p, deck ? 'Meneer! Kiss & Ride!' : 'Hé! Stopverbod!', '#ffd36b', 'BOA Schiptagat');
  }
  function fine(zone) {
    const base = zone === KR ? 95 : 110, amt = Math.round(base * (deps.fineMul ? deps.fineMul() : 1));
    if (deps.cjib) deps.cjib(amt, zone === KR ? 'Kiss & Ride Schiptagat: te lang stilgestaan' : 'Schiptagat Aankomst: stilstaan bij stopverbod');
    R.krFined++; R.smart = (R.smart || 0) + amt; deps.beep(330, 0.18, 'square', 0.05);
    deps.toast('BEKEURD!', `${zone === KR ? `Kiss & Ride means ${KR.max} seconds, not a picnic.` : 'Yellow kerb at Aankomst: stopverbod, taxis and buses only.'} The CJIB sends W ${amt}, plus W 9 administratiekosten.`, 4);
  }
  function boaTick(dt, B, sp, vy) {
    for (const b of boas) {
      const p = b.p, y = b.deck ? VUP + 0.18 : 0.17, zBeat = b.deck ? KERB + 2.4 : ZA + 6.4; let speed = 0;
      if (b.mode === 'walk') { const x0 = b.deck ? xOf(T1 - 4) : xOf(T1), x1 = b.deck ? xOf(T0 + 4) : xOf(T0); b.x += b.dir * 1.0 * dt; if (b.x > x1) b.dir = -1; if (b.x < x0) b.dir = 1; p.position.set(b.x, y, p.position.z + (zBeat - p.position.z) * Math.min(1, dt * 2)); p.rotation.y = b.dir > 0 ? Math.PI / 2 : -Math.PI / 2; speed = 1.0; }
      else if (b.mode === 'go' || b.mode === 'back') { const T = b.target, dx = T.x - p.position.x, dz = T.z - p.position.z, d = Math.hypot(dx, dz);
        if (b.mode === 'go' && R.boa && R.boa.b === b) { const gone = Math.hypot(B.x - R.boa.x, B.z - R.boa.z) > 3.5 || sp > 2;
          if (gone) { if (deps.personSay) deps.personSay(p, ESC[Math.floor(Math.random() * ESC.length)], '#ffd36b', 'BOA Schiptagat'); b.mode = 'back'; b.target = { x: p.position.x, z: zBeat }; R.boa = null; R.kr = R.krZone ? R.krZone.max * 0.5 : 0; continue; }
          if (d < 1.2) { const z = R.boa.zone, L = LINES[z === KR ? 'KR' : 'SV']; if (deps.personSay) deps.personSay(p, L[Math.floor(Math.random() * L.length)], '#ffd36b', 'BOA Schiptagat'); fine(z); b.mode = 'write'; b.t = 2.2; R.boa = null; R.kr = -25; continue; } }
        if (d < 0.5) { b.mode = 'walk'; b.x = p.position.x; } else { const st = Math.min(d, (b.mode === 'go' ? 2.6 : 1.2) * dt); p.position.x += dx / d * st; p.position.z += dz / d * st; p.position.y = y; p.rotation.y = Math.atan2(dx, dz); speed = b.mode === 'go' ? 2.6 : 1.2; } }
      else if (b.mode === 'write') { b.t -= dt; if (b.t <= 0) { b.mode = 'back'; b.target = { x: p.position.x, z: zBeat }; } }
      if (deps.animate) deps.animate(p, speed, dt);
    }
  }

  // ---- walkers: out of a door (or a car), to the kerb or the plaza, a pause, back in
  function spotFor(w) {
    if (w.deck) return { x: xOf(T0 + 6 + Math.random() * (T1 - T0 - 12)), z: KERB + 1.2 + Math.random() * 6.5, y: VUP + 0.18 };
    return { x: xOf(T0 + Math.random() * (T1 - T0)), z: ZA + 5.6 + Math.random() * 7, y: 0.17 };
  }
  function walk(dt) {
    for (const w of walkers) {
      if (!w.on) { w.t -= dt; if (w.t > 0) continue; const d = w.deck ? DOORS[Math.floor(Math.random() * DOORS.length)] : PAV[Math.floor(Math.random() * PAV.length)];
        w.a = { x: d.x + (Math.random() - 0.5) * 3, z: d.z + (w.deck ? 0 : -2.4), y: d.y }; w.b = spotFor(w); w.back = false; w.on = true; w.wait = 0; w.p.visible = true; w.p.position.set(w.a.x, w.a.y, w.a.z); }
      const p = w.p.position, T = w.back ? w.a : w.b; if (w.wait > 0) { w.wait -= dt; if (deps.animate) deps.animate(w.p, 0, dt); continue; }
      const dx = T.x - p.x, dz = T.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.4) { if (w.back) { w.on = false; w.p.visible = false; w.t = 1 + Math.random() * 4; w.ride = null; } else { w.back = true; w.wait = 2 + Math.random() * 6; } continue; }
      const st = Math.min(d, 1.3 * dt); p.x += dx / d * st; p.z += dz / d * st; w.p.rotation.y = Math.atan2(dx, dz); if (deps.animate) deps.animate(w.p, 1.3, dt);
    }
  }
  function passenger(x, z, y, deck) { // somebody gets out of a car at the kerb and walks to the doors
    const w = walkers.find((q) => !q.on && q.deck === deck) || walkers.find((q) => !q.on); if (!w) return;
    const d = deck ? DOORS.reduce((a, q) => (Math.abs(q.x - x) < Math.abs(a.x - x) ? q : a)) : PAV.reduce((a, q) => (Math.abs(q.x - x) < Math.abs(a.x - x) ? q : a));
    w.deck = deck; w.on = true; w.back = true; w.wait = 0.8; w.a = { x: d.x, z: d.z + (deck ? 0 : -2.4), y: d.y }; w.p.visible = true; w.p.position.set(x, y, z);
  }

  // ---- the cars: follow their lap, brake for whatever is in front (Eddy too), stop at the kerb, let somebody out
  function traffic(dt, B, vy) {
    const L = laps(), P = cars.map((k) => { const Q = L[k.route], q = H.rampAt(Q, k.s); return { x: q.x, z: q.z, tx: q.tx, tz: q.tz, y: ground(q.x, q.z) }; });
    cars.forEach((k, i) => {
      const Q = L[k.route], me = P[i]; let want = uOf(me.x) > V0 && uOf(me.x) < V3 && Math.abs(me.z - ZV) < 6 ? 7 : 10;
      const ahead = (x, z, y, gap) => { const dx = x - me.x, dz = z - me.z, a = dx * me.tx + dz * me.tz, lat = Math.abs(dx * me.tz - dz * me.tx); return a > 0 && a < gap && lat < 2.4 && Math.abs(y - me.y) < 2; };
      for (let j = 0; j < cars.length; j++) if (j !== i && ahead(P[j].x, P[j].z, P[j].y, 9)) want = 0;
      if (ahead(B.x, B.z, vy, 10)) want = 0;
      // the stop: Vertrek cars in the Kiss & Ride lane (not where Eddy stands), Aankomst cars at the taxi kerb
      const dS = (k.stop - k.s + Q.L) % Q.L;
      if (!k.done && dS < 14) { if (Math.hypot(B.x - me.x, B.z - me.z) < 9) { k.done = true; } else { want = Math.min(want, dS * 0.7); if (dS < 0.6 && k.v < 0.4) { if (k.wait <= 0) { k.wait = 5 + Math.random() * 4; const deck = k.route === 'V'; passenger(me.x - me.tz * 0 , deck ? KERB + 1 : ZA + 5.4, deck ? VUP + 0.18 : 0.17, deck); } k.wait -= dt; if (k.wait <= 0.05) { k.done = true; k.wait = 0; } else want = 0; } } }
      k.v += Math.max(-9 * dt, Math.min(3 * dt, want - k.v)); const was = k.s; k.s = (k.s + k.v * dt) % Q.L; if (k.s < was) { k.done = false; if (Math.random() < 0.3) k.route = k.route === 'V' ? 'A' : 'V', k.s = 0, k.stop = k.route === 'V' ? L.kr0 + Math.floor(Math.random() * 4) * 20 : L.sv0 + Math.floor(Math.random() * 3) * 30; }
      const q = H.rampAt(L[k.route], k.s), y = ground(q.x, q.z), q2 = H.rampAt(L[k.route], k.s + 2.5), y2 = ground(q2.x, q2.z), h = Math.atan2(q.tx, q.tz);
      k.c.position.set(q.x, y, q.z); k.c.rotation.set(0, h - Math.PI / 2, Math.atan2(y2 - y, 2.5));
      const hx = Math.abs(q.tx) * 2.2 + Math.abs(q.tz) * 0.95, hz = Math.abs(q.tz) * 2.2 + Math.abs(q.tx) * 0.95; Object.assign(k.sol, { minx: q.x - hx, maxx: q.x + hx, minz: q.z - hz, maxz: q.z + hz });
      k.sol.off = Math.abs(y - vy) > 2; // a car up on the deck is no wall for a van down below
    });
  }

  // ---- what the HUD says
  function hud() {
    const J = R.job, z = R.krZone, B = C.veh().B;
    if (z && R.kr > 0.4) { const left = Math.max(0, Math.ceil(z.max - R.kr)); return `${z === KR ? '<b>Kiss & Ride</b>' : '<b>Stopverbod</b> (taxi)'} · <b style="color:${left < 10 ? '#ff6a5a' : '#ffd36b'}">${left} s</b>${R.boa ? ' · <b>BOA on the way!</b>' : ''}${R.paWalk === true && J ? `<br>${J.who} is coming out · <b>stay put</b>` : ''}`; }
    if (J && !J.done && !(J.kind === 'pickup' && J.aboard)) return R.paWalk === true ? `${J.who} is coming out · stay put` : `Schiptagat: keep <b>left</b> for <b>Vertrek</b>, stop in the pink Kiss & Ride lane · P1 W ${P1_FEE}`;
    return `Schiptagat · one way round · <b>A4 oprit</b> ${Math.max(0, Math.round(Math.abs(OPRIT.x - B.x) + Math.abs(OPRIT.z - B.z)))} m`;
  }
  const bounds = () => ({ x1: EX + 30, z1: TZ + 2 });
  return { lanes, lines: () => ({ AF, RM, AK, VK, CR, VL, FLY, FS, ...laps() }), XF, FLYZ, build, show, start, update, ground, hud, bounds, get on() { return !!(g && g.visible); }, OPRIT, P1, KR, SV, ZA, ZV, ZR, ZS, EX, XA, XW, KERB, TZ, DOORS, xOf, cars, boas, walkers, _fig: fig };
}
