// Free roaming, step 1 (2026-11-26, a test): the home street no longer ends at the club and the showroom. It runs on
// into the three buurten of Kipkruidenkwartier as one continuous walk:
//   Uitjesbuurt (x -340..-220) | Spekbuurt (-220..-100) | Kipkruidenkade, the home street (-100..100) | Kroketkade (100..220)
// Each buurt is a "chunk": the same street cross-section (js/main.js streetPiece), its own shops, and the joint whose
// door starts that buurt's raid on foot (or a word with your client once it's yours).
// Streaming: a chunk is built the first time Eddy comes near, a few houses a frame so nothing hitches; it is hidden
// (no drawing, no matrix walk, no cutaway ray tests, collision boxes off) once he is far away and shown again when he
// comes back. Walkers, cyclists and traffic keep to a window around Eddy (js/main.js), so every stretch is as busy as
// the home street without one extra person or car.
// The top-down drive, the missions and the saves are untouched: this only adds street.

import { buildRotondes, buildGiveWays, DIMS } from './rotonde.js';
import { createSurface, bayStrip, baysOf, bayIn } from './kruising.js'; // (2026-12-25) the kerb goes round the corner into every dwarsstraat, the bays stop short of it
import { build as buildLandmark, LANDMARKS, KOMIJN_LANDMARKS } from './landmarks.js';
import { tileMesh } from './tilesplit.js';

const NZ = -11.0002, SZoff = 0.0002; // a hair off the home rows, so these houses stay off the buurtkaart
export const CHUNKS = [
  { id: 'uitjesbuurt', name: 'Uitjesbuurt', a: -340, b: -220, seed: 61, joint: 'uitjesbuurt', jointSign: 'DE ZURE UI', jointAt: 8, end: -1, client: 'uitjesbuurt',
    signs: { 2: 'GROENTEBOER PREI', 5: 'UIENSOEP & CO', 12: 'AUGURKENKELDER', 15: 'DE HUILENDE UI', 18: 'ZUURKOOL & ZO' }, far: { 3: 'BROODJE UI', 9: 'TABAK & LOTTO', 14: 'STOMERIJ TRAAN' } },
  { id: 'spekbuurt', name: 'Spekbuurt', a: -220, b: -100, seed: 37, joint: 'spekbuurt', jointSign: 'SLAGER & SHOARMA', jointAt: 9, client: 'spekbuurt',
    signs: { 2: 'SLAGERIJ DE SPEKLAP', 5: 'ROOKWORST PALEIS', 13: 'POELIER KIPPETJE', 16: 'HET GEHAKTBALLETJE', 19: 'WORST & ZO' }, far: { 4: 'PARKEERBEHEER', 10: 'CAFE DE SPEKNEK', 15: 'SLIJTERIJ PROOST' } },
  { id: 'kroketkade', name: 'Kroketkade', a: 100, b: 220, seed: 83, joint: 'kroketkade', jointSign: 'SNACKBAR KROKETKADE', jointAt: 10, end: 1, client: 'kroketkade',
    signs: { 2: 'VISHANDEL DE HARING', 5: 'KROKETTENKONING', 7: 'UIT DE MUUR', 14: 'KIBBELING & CO', 17: 'TOUWSLAGERIJ ANKER' }, far: { 3: 'CAFE DE KADE', 8: 'BOOTVERHUUR', 13: 'FRITUUR DE MEEUW' } },
];
const NEAR = 95, FAR_HIDE = 150;
// the grid: the Komijnstraat one block north of the kade (z: garden wall, south pavement, road, parking strip, north pavement, houses)
// and the dwarsstraten that join them (x of their centre lines; each is 8 m between the house fronts)
export const BZ = { wall: -47.5, pS: -50, road: -56, bay: -58, pN: -60.5, house: -65 };
export const CROSS = [-330, -224, -104, 104, 210];
const YARD = [10.9, 26.1];
const offGate = (x, m) => x < YARD_GATE[0] - m || x > YARD_GATE[1] + m; // the uitrit of the laadplein: no tree, bollard or parked car in the trucks' way // the laadplein behind De Hal, between its fences (De Vulhal stands on its north end, js/potjes.js)
export const YARD_GATE = [20.0, 25.8]; // (2026-12-06: moved east, so the trucks pass De Vulhal) the gap in the garden wall where the laadplein behind De Hal meets the Komijnstraat (js/main.js)
// where the dwarsstraten meet the Komijnstraat: a rotonde each (js/rotonde.js), the north row open on a plein with a landmark
export const ROT_Z = -54, ROT_GAP = 13.5;
// (2026-12-06 tidy, Tristan: too many, too close) only these two get a rotonde, 328 m apart; the other dwarsstraten meet the
// Komijnstraat at a plain T-junction with haaientanden (js/rotonde.js buildGiveWays)
export const KRING = [-224, 104];
export const KOMIJN_RING = { car: (DIMS.komijn.ra + DIMS.komijn.ro) / 2 + 0.2, walk: (DIMS.komijn.rf + DIMS.komijn.rw) / 2, L: 8, Lw: 11, southTurn: true, D: DIMS.komijn };
const CW = 4;

// deps: THREE, scene, player, state, streetPiece(a, b), house(...), spanWidths(len, k), solid(...), solids, fadeables, car(x, z, col, rot, solid),
//       box(...), lam, signTex, addInteract, busy(), SROW, RC, FAR, owns(id), raid(id), clientLine(id) -> [who, line] | null,
//       dialogue, choice, toast, setArea(text), canRoam(), low (phone), WALK, HOME: { x0, x1 }
export function createRoam(deps) {
  const { THREE, scene, player, state } = deps;
  const fresh = (c) => ({ ...c, st: 'none', steps: null, objs: [], sols: [], houses: [], built: 0, total: 0, vis: false, door: null });
  const chunks = CHUNKS.map(fresh);
  const homeBack = fresh({ id: 'komijnstraat', name: 'Kipkruidenkwartier', a: -100, b: 100, seed: 17, backOnly: true }); // the Komijnstraat behind the home street
  // (2026-12-06) each buurt is a "town" for js/wijkleven.js: its shop signs are venues, its pavements have locals, and street
  // encounters happen there, like in the districts. The Komijnstraat behind all of them is one town of its own ('komijn').
  const lmAt = (X) => { const LM = LANDMARKS[KOMIJN_LANDMARKS[String(X)]]; return LM ? { name: LM.name, x: X, z: BZ.pN + 0.9 } : null; };
  for (const c of chunks) { const X = CROSS.find((q) => q > c.a && q < c.b); c.town = { key: c.id, name: c.name, roam: true, lm: X != null ? lmAt(X) : null, W: { name: c.name, get gang() { return deps.owns(c.joint) && !(deps.retaken && deps.retaken(c.joint)) ? null : 'lampas'; } } }; }
  const komijnTown = { key: 'komijn', name: 'Komijnstraat', roam: true, W: { name: 'Komijnstraat', gang: null },
    get lm() { const x = player.position.x, X = CROSS.reduce((b, q) => (Math.abs(q - x) < Math.abs(b - x) ? q : b), CROSS[0]); return lmAt(X); } };
  // where Eddy is: the kade of a buurt, the Komijnstraat (or null on the home street, which has its own shopkeepers)
  const townAt = (x, z) => { if (x < CHUNKS[0].a || x > CHUNKS[CHUNKS.length - 1].b) return null; if (z < -40) return komijnTown; const c = chunks.find((q) => x >= q.a && x < q.b); return c ? c.town : null; };
  const venueAt = (town, sign, x, z, face = 1, dep = 1.9) => { if (deps.venue && sign) deps.venue(town, sign, { x, z, face, dep }); }; // dep: room for a terrace on that pavement (js/stoep.js)
  const LOCAL_FREE = (x, c, far) => CROSS.every((X) => Math.abs(x - X) > 7) && (!c || ((far ? c.vxF : [c.door.x, ...c.vxN]).every((v) => Math.abs(x - v) > 3.2))); // not in front of a door or a dwarsstraat
  // ---- the grid behind the kade (Tristan 2026-11-26: "complete open world ... you can only drive one street"):
  // the Komijnstraat runs parallel to the kade, one block north, and five dwarsstraten join the two, so the buurten
  // are blocks you can walk and drive round. Built in the same streamed steps as the kade itself.
  // (2026-12-06) the whole Komijnstraat, west to east, in 26 m stretches: every shop its own name (they are venues now, js/wijkleven.js)
  const KOMIJN_SIGNS = ['BAKKERIJ KOMIJN', 'FIETSENMAKER JAAP', 'WASSERETTE SOP', 'AVONDWINKEL 24/7', 'CAFE DE NOOTMUSKAAT', 'KAPPER KNIP', 'TOKO PEPER', 'SNACKBAR DE HOEK', 'BLOEMEN BEP', 'SLIJTERIJ DE KURK',
    'KAASHANDEL DE KOE', 'BROODJE BERT', 'BRUIN CAFE T SMALLE', 'BARBIER ALI', 'TOKO SAMBAL', 'DROGISTERIJ', 'HAVERMELK HUUB', 'FRITUUR KOMIJN', 'TABAK & LOTTO', 'POFFERTJES PIET', 'KRINGLOOP', 'STROOPWAFEL STIEN'];
  const GARAGE = [0x2f6a3a, 0x1f4fa0, 0x8a2a22, 0xe8e2d0, 0x3a3a3a, 0xc8a020];
  const flat = (g, x0, x1, z0, z1, m, y, alongZ) => { // a strip of street: the texture runs along its length, like the kade's
    const len = alongZ ? z1 - z0 : x1 - x0, wid = alongZ ? x1 - x0 : z1 - z0, geo = new THREE.PlaneGeometry(len, wid), uv = geo.attributes.uv, k = len / 200;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * k);
    const p = new THREE.Mesh(geo, m); p.rotation.x = -Math.PI / 2; if (alongZ) p.rotation.z = Math.PI / 2; p.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); p.receiveShadow = true; g.add(p); return p;
  };
  const cut = (a, b, half, min = 3, at = CROSS) => { let out = [[a, b]]; for (const X of at) out = out.flatMap(([p, q]) => (X + half <= p || X - half >= q ? [[p, q]] : [[p, X - half], [X + half, q]])); return out.filter(([p, q]) => q - p > min); };
  const KTEE = CROSS.filter((X) => !KRING.includes(X)), CR = 1.5; // the plain T-junctions of the Komijnstraat, and the radius of the corners of these narrow streets
  function backSteps(S, c) {
    const { a, b, seed } = c, L = b - a, cx = (a + b) / 2, low = deps.low, ST = deps.ST, W = 0xf4f2ec;
    S.push(() => { // the Komijnstraat itself: tarmac, a parking strip on the north side, klinker pavements
      const g = new THREE.Group(), K = deps.kit(), T = deps.kit();
      flat(g, a, b, -130, -70, deps.groundMat, 0);
      flat(g, a, b, BZ.road, BZ.pS, ST.road, 0.02); flat(g, a, b, BZ.pN, BZ.bay, ST.paveN, 0.012); flat(g, a, b, BZ.pS, BZ.wall, ST.paveN, 0.012);
      const F = createSurface(THREE, undefined, low), segs = baysOf(a, b, a, KTEE), rf = DIMS.komijn.rf; // both kerbs open at a rotonde; opposite a T-junction the bays make way for pavement, and the south kerb goes round its corners
      for (const [p, q] of cut(a, b, rf, 0.05, KRING)) { const at = segs.map(([u, v]) => [Math.max(u, p), Math.min(v, q)]).filter(([u, v]) => v - u > 0.05); bayStrip(F, p, q, BZ.road, BZ.bay, at); for (const [u, v] of cut(p, q, 2.5 + CR, 0.05, KTEE)) F.kerb([[u, BZ.pS + 0.09], [v, BZ.pS + 0.09]]); }
      for (const X of KRING) F.rect('bay', Math.max(a, X - rf), Math.min(b, X + rf), BZ.bay, BZ.road, 0.022);
      F.build(g, { bay: ST.bay, road: ST.road, pave: ST.paveN, kerb: deps.kerbMat });
      for (let x = a + 2; x < b; x += 4) if (KRING.every((X) => Math.abs(x - X) > rf + 1) && KTEE.every((X) => Math.abs(x - X) > 5)) K.box(2, 0.01, 0.12, W, x, 0.035, (BZ.road + BZ.pS) / 2);
      for (const [p, q] of segs.flatMap(([u, v]) => cut(u, v, rf, 0.5, KRING))) K.box(q - p, 0.01, 0.1, W, (p + q) / 2, 0.032, BZ.road);
      for (let x = a; x < b; x += 5.6) if (KRING.every((X) => Math.abs(x - X) > rf + 1) && segs.some(([u, v]) => x > u - 0.05 && x < v + 0.05)) K.box(0.1, 0.01, 1.9, W, x, 0.032, (BZ.bay + BZ.road) / 2);
      const km = K.build(); if (km) g.add(km);
      { const pts = []; for (let x = a + 9; x < b; x += 18) if (CROSS.every((X) => Math.abs(x - X) > 10)) pts.push([x, BZ.bay + 0.6]); deps.lampPool(pts, g); } // light under the lamps at night
      scene.add(g);
    });
    for (let sa = a; sa < b; sa += 40) S.push(() => { // lamps, lindens and Amsterdammertjes, a stretch at a time (so what is off screen is not drawn)
      const K = deps.kit(), T = deps.kit(), sb = Math.min(b, sa + 40), inS = (x) => x >= sa && x < sb;
      for (let x = a + 9; x < b; x += 18) if (inS(x) && CROSS.every((X) => Math.abs(x - X) > 10)) deps.lamp(x, BZ.bay - 0.5, K);
      for (let x = a + 4; x < b; x += 13) if (inS(x) && offGate(x, 1.5) && CROSS.every((X) => Math.abs(x - X) > 9)) deps.tree(x, BZ.pS + 0.9, 0.8, T);
      for (let x = a + 1.4; x < b; x += 2.8) if (inS(x) && offGate(x, 0.4) && CROSS.every((X) => Math.abs(x - X) > 8.6)) deps.bollard(x, BZ.pS + 0.25, K);
      const km = K.build(), tm = T.build(); if (km) scene.add(km); if (tm) { tm.castShadow = !low; scene.add(tm); }
    });
    const gsp = []; // the Komijnstraat's stokrozen (js/stoep.js)
    { let k = 0; for (const [p0, q0] of cut(a, b, ROT_GAP, 1)) { let x = p0; for (const w of deps.spanWidths(q0 - p0, seed + 11 + k)) { const xx = x + w / 2, kk = k; if ((kk * 5 + seed) % 3 === 0 && x + w < q0 - 1) gsp.push([x + w, kk + seed]); // the north side: houses and corner shops (open where a rotonde is)
      const sg = kk % 4 === 1 ? KOMIJN_SIGNS[Math.floor((xx - CHUNKS[0].a) / 26) % KOMIJN_SIGNS.length] : null;
      S.push(() => deps.house(xx, BZ.house, w, 9, 9 + ((kk + seed) % 4) * 1.1, 0, kk + seed + 6, sg, low ? { simple: true } : {})); if (sg) S.push(() => venueAt(komijnTown, sg, xx + (w * 0.9 / 2 - 0.72), BZ.house + 4.5 + 0.6, 1, 1.0)); /* a corner shop's venue: a step of its own */ x += w; k++; } } }
    if (deps.geveltuin) S.push(() => deps.geveltuin(gsp, BZ.house + 4.5, 1));
    if (deps.cultuur) S.push(() => deps.cultuur.komijn(a, b, CROSS, KRING)); // (2026-12-24, js/cultuur.js) flags on the fronts, vlaggenlijnen over the street
    const gate = ([p, q]) => (YARD_GATE[1] <= p || YARD_GATE[0] >= q ? [[p, q]] : [[p, YARD_GATE[0]], [YARD_GATE[1], q]].filter(([u, v]) => v - u > 1));
    for (const [p0, q0] of cut(a, b, 13, 1).flatMap(gate)) for (let p = p0; p < q0; p += 50) S.push(() => { // the south side: the back of the kade's gardens, a long brick wall with garage doors and gates, trees over it
      const K = deps.kit(), T = deps.kit(), q = Math.min(q0, p + 50);
      {
        K.box(q - p, 2.3, 0.3, 0x8a4a3a, (p + q) / 2, 1.15, BZ.wall + 0.15); K.box(q - p, 0.1, 0.4, 0xcfc8b8, (p + q) / 2, 2.35, BZ.wall + 0.15);
        let i = Math.round(p);
        for (let x = p + 4; x < q - 1; x += 9, i++) {
          if (i % 3 === 2) { K.box(1.1, 1.9, 0.08, GARAGE[i % 6], x, 0.95, BZ.wall - 0.02); K.box(1.3, 0.12, 0.14, 0x4a2a22, x, 1.96, BZ.wall - 0.02); } // a garden gate
          else { K.box(2.7, 2.1, 0.08, GARAGE[(i * 5) % 6], x, 1.05, BZ.wall - 0.02); for (let r = 0; r < 4; r++) K.box(2.7, 0.03, 0.1, 0x1a1a1a, x, 0.4 + r * 0.5, BZ.wall - 0.03); K.box(3.0, 0.14, 0.5, 0x3a3c40, x, 2.5, BZ.wall + 0.2); } // a garage door under a flat roof
          if (i % 2 === 0 && !low) deps.tree(x + 4.5, BZ.wall + 2.6, 0.75, T);
        }
        for (const [u, v] of [[p, Math.min(q, YARD[0])], [Math.max(p, YARD[1]), q]]) if (v - u > 0.05) deps.solid(u, v, BZ.wall, -37.6); // the gardens behind the wall; the laadplein (the yard behind De Hal) stays open up to the wall
      }
      const km = K.build(), tm = T.build(); if (km) { km.castShadow = !low; scene.add(km); } if (tm) { tm.castShadow = true; scene.add(tm); }
    });
    { let k = seed; for (let x = a + 2.8; x < b - 3; x += 5.6) { k++; if ((k * 7) % (low ? 6 : 3) === 0 && CROSS.every((X) => Math.abs(x - X) > 10.5)) { const kk = k, xx = x; S.push(() => deps.car(xx, (BZ.bay + BZ.road) / 2, null, (kk % 2) * Math.PI, true)); } } } // parked along the north kerb, one car a step
    for (const X of CROSS) if (X > a && X < b) crossSteps(S, X, seed + Math.abs(X), low, c);
    if (deps.locals) { // a few Komijnstraat locals on this stretch, against the garden wall, one a step
      const n = Math.max(1, Math.round((b - a) / (low ? 110 : 60))), sp = [];
      for (let i = 0; i < n; i++) { let x = a + (b - a) * (i + 0.5) / n; for (let t = 0; t < 8 && !(LOCAL_FREE(x) && Math.abs(((x - a - 4) % 13 + 13) % 13 - 6.5) > 1.6 && Math.abs(x - YARD_GATE[0]) > 6 && Math.abs(x - YARD_GATE[1]) > 6); t++) x += 2.3; sp.push({ x, z: BZ.wall - 0.55, face: Math.PI }); }
      for (const q of sp) S.push(() => deps.locals(komijnTown, [q], { lazy: true }));
    }
  }
  function crossSteps(S, X, seed, low, c) {
    const ST = deps.ST, z0 = BZ.wall, z1 = -15.5;
    S.push(() => { // a dwarsstraat: one lane of klinkers between two narrow pavements, from the kade to the Komijnstraat
      const g = new THREE.Group(), K = deps.kit();
      const F = createSurface(THREE, undefined, low), tee = !KRING.includes(X); // (2026-12-25) from the lanes of the kade to the lanes of the Komijnstraat, the kerbs round the corners at either end
      F.rect('road', X - 2.5, X + 2.5, BZ.pS - (tee ? 0.4 : 0), deps.RC - 2.6, 0.024, { alongZ: true }); // (2026-12-07: tarmac like the rest of the city, not klinkers)
      for (const s of [-1, 1]) { flat(g, X + s * 3.25 - 0.75, X + s * 3.25 + 0.75, z0, -7, ST.paveN, 0.014, true); F.kerb([...(tee ? F.bend('road', X + s * 2.5, BZ.pS, s, 1, 0.027, CR) : [[X + s * 2.59, z0]]), [X + s * 2.59, -7]]); }
      F.build(g, { road: ST.road, kerb: deps.kerbMat }); buildGiveWays(deps, [{ x: X, z: deps.RC, a: 'n', u: 3.35, hw: 2.5, r: true }], g); // whoever comes out of the dwarsstraat waits for the kade
      for (let z = z0 + 6; z < -9; z += 14) deps.lamp(X - 3.3, z, K);
      for (let z = z0 + 2; z < -8; z += 2.6) deps.bollard(X + 2.75, z, K);
      const km = K.build(); if (km) g.add(km); scene.add(g);
    });
    for (const s of [-1, 1]) { let z = z0, k = 0; for (const w of deps.spanWidths(z1 - z0, seed + (s > 0 ? 3 : 0))) { const zz = z + w / 2, kk = k; // houses down both sides, facing the dwarsstraat
      S.push(() => { deps.house(X + s * 8.5, zz, w, 9, 9 + ((kk + seed) % 4) * 1.1, s < 0 ? Math.PI / 2 : -Math.PI / 2, kk + seed + 2, null, low ? { simple: true } : {}); }); z += w; k++; }
      S.push(() => { deps.solid(X + s * 4, X + s * 13, z0, z1); }); }
    S.push(() => { // the rotonde where it meets the Komijnstraat, the plein behind it and what stands there
      const g = new THREE.Group(), kind = KOMIJN_LANDMARKS[String(X)], LM = LANDMARKS[kind], zf = BZ.pN - 2.2; scene.add(g);
      if (KRING.includes(X)) buildRotondes(deps, [{ x: X, z: ROT_Z, arms: ['e', 'w', 's'], art: ['tulips', 'xxx', 'tree', 'tulips', 'xxx'][CROSS.indexOf(X)] }], DIMS.komijn, g);
      else buildGiveWays(deps, [{ x: X, z: (BZ.road + BZ.pS) / 2, a: 's', u: (BZ.pS - BZ.road) / 2 + 0.35, hw: 2.5, r: true }], g);
      flat(g, X - ROT_GAP, X + ROT_GAP, zf - 7, BZ.pN, ST.paveN, 0.011);
      const KP = deps.kit(), TP = deps.kit(); for (const s of [-1, 1]) deps.tree(X + s * 11.6, BZ.pN - 2.5, 0.8, TP);
      const pm = KP.build(), tm = TP.build(); if (pm) g.add(pm); if (tm) { tm.castShadow = !low; g.add(tm); }
      if (LM) buildLandmark(kind, { THREE, kit: deps.kit, x: X, z: zf, low, add: (m) => g.add(m),
        sign: (lines, w, hh, x, y, z, bg, fg, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), deps.lam({ map: deps.signTex(lines.map(([tx, size]) => ({ t: tx, size })), bg, fg, 512, Math.max(64, Math.round(512 * hh / w))) })); m.position.set(x, y, z); m.rotation.y = ry || 0; g.add(m); return m; } });
      if (LM) deps.addInteract({ pos: () => new THREE.Vector3(X, 0, BZ.pN + 0.9), r: 2.2, enabled: () => c.vis && c.st === 'done' && !deps.busy(), label: () => `${LM.name} · read the plaque`,
        act: () => deps.toast(LM.name.toUpperCase(), `${LM.blurb} <small>Kaasland's ${LM.real}. Kipkruidenkwartier is Kaasland's Jordaan.</small>`, 7) });
    });
  }

  // ---- the plan of a chunk: the same list every time (so the joint's door is known before anything is built)
  function plan(c) {
    const L = c.b - c.a, north = [], south = []; let x = c.a, k = 0;
    cut(c.a, c.b, CW).forEach(([p, q], i) => { x = p; for (const w of deps.spanWidths(q - p, c.seed + i * 7)) { north.push({ x: x + w / 2, w, k }); x += w; k++; } });
    x = c.a; k = 0; for (const w of deps.spanWidths(L, c.seed + 5)) { south.push({ x: x + w / 2, w, k }); x += w; k++; }
    return { north, south };
  }
  for (const c of chunks) {
    c.plan = plan(c);
    const j = c.plan.north[Math.min(c.jointAt, c.plan.north.length - 1)]; c.jointHouse = j;
    c.door = { x: j.x + (j.w * 0.9 / 2 - 0.72), z: -5.9 }; // the shopfront's door is on the right (js/main.js shopfront)
    c.vxN = c.plan.north.filter((h) => h !== j && c.signs[h.k]).map((h) => h.x + (h.w * 0.9 / 2 - 0.72)); // the venue doors (js/wijkleven.js)
    c.vxF = c.plan.south.filter((h) => c.far[h.k]).map((h) => h.x - (h.w * 0.9 / 2 - 0.72));
    deps.addInteract({ pos: () => new THREE.Vector3(c.door.x, 0, c.door.z), r: 1.5, enabled: () => c.vis && c.st === 'done' && !deps.busy(),
      label: () => (deps.razimAt && deps.razimAt(c.joint) ? `${jointName(c)} · Razim wacht binnen` : deps.owns(c.joint) && deps.retaken(c.joint) ? `${jointName(c)} · ${deps.raidBlock && deps.raidBlock() ? 'raid kan pas morgen' : 'win it back'}` : deps.owns(c.joint) ? `${jointName(c)} · your client` : `${jointName(c)} · ${c.joint === 'spekbuurt' || deps.owns('spekbuurt') ? (deps.raidBlock && deps.raidBlock() ? 'raid kan pas morgen' : 'raid this joint') : 'Lampas joint'}`), act: () => knock(c) });
  }
  const jointName = (c) => c.jointSign.replace(/\b(\w)(\w*)/g, (m, a, b) => a + b.toLowerCase()).replace('Snackbar Kroketkade', 'Snackbar Kroketkade');
  function knock(c) {
    const nm = jointName(c);
    if (deps.razimAt && deps.razimAt(c.joint) && deps.enterJoint) { deps.enterJoint({ id: c.joint, name: nm, x: c.door.x, z: c.door.z }); return; } // (2026-12-06) Razim waits inside (js/razmeet.js)
    if (deps.owns(c.joint) && !deps.retaken(c.joint)) { deps.choice(nm, `Yours, and a client of Eddy & Zn. ${(deps.kroon && deps.kroon(c.joint)) || 'The Lampas sneak back in every night'}: a <b>remix raid</b> takes the whole day.`, [deps.enterJoint ? 'Naar binnen' : 'Say hello', 'Remix raid', 'Leave'], (i) => { if (i === 0 && deps.enterJoint) deps.enterJoint({ id: c.joint, name: nm, x: c.door.x, z: c.door.z }); /* (2026-12-06) walk in and talk to the owner (js/zaak.js) */ else if (i === 0) { const l = deps.clientLine(c.client); deps.dialogue([l || [nm, 'Open for business. Your spice, our shoarma.']]); } else if (i === 1) { back = { x: c.door.x, z: c.door.z + 1.2 }; deps.raid(c.joint); } }); return; } // (2026-11-30) remix raids start at the door, not from the map
    if (state.step !== 'free' || !state.kit.includes('maboota')) { deps.toast(nm.toUpperCase(), 'Lampas inside. Get a weapon from The Russian first.', 3); return; }
    if (c.joint !== 'spekbuurt' && !deps.owns('spekbuurt')) { deps.toast(nm.toUpperCase(), 'Lampas turf. Take Spekbuurt first: their back office runs these streets.', 3.5); return; }
    if (deps.raidBlock && deps.raidBlock()) { deps.raid(c.joint); return; } // (2026-12-06) not today: the refusal box says why and how to get to tomorrow
    deps.choice('Eddy Jr.', `${nm}. ${deps.retaken(c.joint) ? 'The Lampas took it back.' : 'The Lampas sell their watered-down spice here.'} Walk in and take it? <small>A raid takes the whole day.</small>`, ['Kick the door in', 'Not now'], (i) => { if (i === 0) { back = { x: c.door.x, z: c.door.z + 1.2 }; deps.raid(c.joint); } });
  }
  let back = null; // where Eddy stands again after a raid he walked into

  // ---- building, a step a frame
  function steps(c) {
    const S = []; if (c.backOnly) { backSteps(S, c); return S; }
    const { north, south } = c.plan, low = deps.low;
    { const sp = deps.streetPieceSteps(c.a, c.b, 4); S.push(() => { sp.steps[0](); scene.add(sp.g); }); for (const f of sp.steps.slice(1)) S.push(f); } // the street itself over six frames: ~20 ms in one was the worst frame walking in
    for (const h of north) {
      const joint = h === c.jointHouse, sign = joint ? c.jointSign : c.signs[h.k] || null;
      S.push(() => { deps.house(h.x, NZ, h.w, 9, joint ? 10.5 : 9 + ((h.k + c.seed) % 4) * 1.1, 0, h.k + c.seed, sign); deps.solid(h.x - h.w / 2, h.x + h.w / 2, -15.5, -6.5); });
      if (!joint && sign) S.push(() => venueAt(c.town, sign, h.x + (h.w * 0.9 / 2 - 0.72), -5.9)); // the shop is a venue (js/wijkleven.js), a step of its own
    }
    if (deps.cultuur) S.push(() => deps.cultuur.kade(north)); // (2026-12-24, js/cultuur.js) the tricolour and the city flag on the north row
    if (deps.geveltuin) S.push(() => { // stokrozen against the house fronts (js/stoep.js), at the party walls, not in front of a door
      const doors = [c.door.x, ...c.vxN], sp = [];
      for (const h of north) { const x = h.x + h.w / 2; if ((h.k * 7 + c.seed) % 3 !== 0 && CROSS.every((X) => Math.abs(x - X) > 6.5) && doors.every((d) => Math.abs(x - d) > 1.6) && x < c.b - 2) sp.push([x, h.k + c.seed]); }
      deps.geveltuin(sp, -6.5, 1); });
    for (const h of south) { S.push(() => deps.house(h.x, deps.SROW + SZoff, h.w, 8, 9 + ((h.k + c.seed) % 4), Math.PI, h.k + c.seed + 3, c.far[h.k] || null)); if (c.far[h.k]) S.push(() => venueAt(c.town, c.far[h.k], h.x - (h.w * 0.9 / 2 - 0.72), deps.FAR.front - 0.7, -1)); }
    if (!low) { let x = c.a, i = 0; while (x < c.b) { const w = 5 + (i % 3), xx = x, ii = i; if (CROSS.every((X) => Math.abs(xx + w / 2 - X) > 13 + w / 2)) S.push(() => { deps.house(xx + w / 2, -25.5, w, 9, 10 + (ii % 4) * 1.2, 0, ii + c.seed, null, { simple: true }); }); x += w; i++; } }
    { // parked cars, thinner than on the home street; one car a step (all in one step was a 120 ms frame walking into a buurt)
      const segs = baysOf(c.a, c.b, c.a, CROSS); let k = c.seed; for (let x = c.a + 2.8; x < c.b - 3; x += 5.6) for (const z of [deps.RC - 4, deps.RC + 4]) { k++; if ((k * 7) % (low ? 5 : 3) !== 0 || Math.abs(x - c.door.x) < 3.5 || !bayIn(segs, x)) continue; /* not in or opposite a dwarsstraat */ const kk = k, xx = x; S.push(() => deps.car(xx, z, null, (kk % 2) * Math.PI, true)); }
    }
    if (c.end) S.push(() => { // where the street stops for now: roadworks
      const x = c.end > 0 ? c.b - 3 : c.a + 3, K = deps.kit();
      if (!(c.end > 0 && deps.openEnd && deps.openEnd())) for (let z = -6; z <= deps.RC + 10.5; z += 2.4) { K.box(0.12, 1.0, 0.12, 0x8a8a8a, x, 0.5, z - 1.0); K.box(0.12, 1.0, 0.12, 0x8a8a8a, x, 0.5, z + 1.0); for (let q = 0; q < 4; q++) K.box(0.06, 0.22, 0.5, q % 2 ? 0xf4f2ec : 0xd8202a, x, 0.85, z - 0.75 + q * 0.5); }
      for (let z = deps.FAR.edge + 1; z <= deps.FAR.front - 0.5; z += 2.4) { K.box(0.12, 1.0, 0.12, 0x8a8a8a, x, 0.5, z - 1.0); for (let q = 0; q < 4; q++) K.box(0.06, 0.22, 0.5, q % 2 ? 0xf4f2ec : 0xd8202a, x, 0.85, z - 0.75 + q * 0.5); }
      const m = K.build(); if (m) scene.add(m);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), deps.lam({ map: deps.signTex([{ t: 'WEGWERKZAAMHEDEN', size: 40 }, { t: 'Kaasland bouwt verder', size: 24, color: '#1a1a1a' }], '#f2c31a', '#1a1a1a', 512, 196) }));
      sg.position.set(x - c.end * 0.2, 1.6, deps.RC); sg.rotation.y = c.end > 0 ? -Math.PI / 2 : Math.PI / 2; if (!(c.end > 0 && deps.openEnd && deps.openEnd())) scene.add(sg); // (2026-12-09) the east end of the kade runs on into the Eddylaan (js/naad.js): only the quay across the canal keeps its barrier
    });
    backSteps(S, c);
    if (deps.locals) { // the buurt's locals: against the shop fronts on the kade and on the quay across the canal, one a step
      const sp = [], n = low ? 3 : 5;
      for (let i = 0; i < n; i++) { const farSide = i % 3 === 2; let x = c.a + (c.b - c.a) * (i + 0.5) / n; for (let t = 0; t < 8 && !LOCAL_FREE(x, c, farSide); t++) x += (t % 2 ? -1 : 1) * 2.9 * (t + 1); x = Math.max(c.a + 6, Math.min(c.b - 8, x)); sp.push(farSide ? { x, z: deps.FAR.front - 0.75, face: Math.PI } : { x, z: -6.05, face: 0 }); }
      for (const q of sp) S.push(() => deps.locals(c.town, [q], { lazy: true }));
    }
    return S;
  }
  function buildStep(c) {
    if (!c.steps) { c.steps = steps(c); c.total = c.steps.length; c.st = c.total ? 'building' : 'done'; if (!c.total) c.steps = null; return; } // the plan gets a frame of its own; the first step runs next frame
    const n0 = scene.children.length, s0 = deps.solids.length, f0 = deps.fadeables.length;
    try { c.steps[c.built](); } catch (e) { console.error('roam: ' + c.id + ' step ' + c.built, e); }
    for (const o of scene.children.slice(n0)) for (const m of o.isMesh ? [o] : o.isGroup ? o.children.slice() : []) if (m.isMesh) tileMesh(THREE, m, 32); // street-long kits (the Komijnstraat's markings, a stretch's walls) in 32 m tiles: only what is in view draws (playtest F1)
    c.built++;
    for (let i = n0; i < scene.children.length; i++) c.objs.push(scene.children[i]);
    for (let i = s0; i < deps.solids.length; i++) c.sols.push(deps.solids[i]);
    for (let i = f0; i < deps.fadeables.length; i++) c.houses.push(deps.fadeables[i]);
    if (c.built >= c.total) { c.st = 'done'; c.steps = null; }
  }
  function setVis(c, on) {
    if (c.vis === on) return; c.vis = on;
    for (const o of c.objs) if (!o.userData.moved) o.visible = on; // a car Eddy drove off in stays where he left it
    for (const s of c.sols) if (!s.moved) s.off = !on;
    const F = deps.fadeables;
    if (on) { for (const h of c.houses) if (!F.includes(h)) F.push(h); }
    else for (const h of c.houses) { const i = F.indexOf(h); if (i >= 0) F.splice(i, 1); }
  }
  const distTo = (c, x) => (x < c.a ? c.a - x : x > c.b ? x - c.b : 0);
  const regionAt = (x) => { const c = chunks.find((q) => x >= q.a && x < q.b); return c ? c.name : 'Kipkruidenkwartier'; };
  let lastArea = '', frame = 0, wasMission = false, hush = false; const all = [homeBack, ...chunks];
  function update(dt, inMission) {
    if (inMission) { wasMission = true; return; }
    const on = deps.canRoam();
    if (wasMission) { wasMission = false; lastArea = ''; hush = true; /* back where he was: no greeting, and the joint he just took is only his a frame later */ if (back && on) { player.position.set(back.x, 0, back.z); if (deps.snapCam) deps.snapCam(); } else if (back && deps.offRoam) deps.offRoam(); back = null; } // the first raid ends the tour's 'raid' step and the kade shuts again: stay where the raid dropped him (the shed), not at the clamp at x -70 (playtest 2026-12-10 B7)
    deps.WALK.x0 = on ? chunks[0].a + 4 : deps.HOME.x0; deps.WALK.x1 = on ? chunks[chunks.length - 1].b - 4 : deps.HOME.x1; deps.WALK.z0 = on ? BZ.pN + 0.3 : -37.2;
    if (!on) { if (homeBack.st !== 'done') buildStep(homeBack); homeBack.vis = true; return; } // the Komijnstraat is the view behind the plot from day one
    const x = player.position.x; frame++;
    for (const c of all) {
      const d = distTo(c, x);
      if (d < NEAR) { if (c.st !== 'done' && (deps.low ? frame % 2 === 0 : true)) { buildStep(c); if (!c.vis) { c.vis = true; } } else if (c.st === 'done') setVis(c, true); }
      else if (d > FAR_HIDE && c.vis && c.st === 'done') setVis(c, false);
    }
    const a = regionAt(x); if (a !== lastArea) { lastArea = a; deps.setArea(`KAASLAND · ${a.toUpperCase()}`); if (a !== 'Kipkruidenkwartier' && !hush) deps.toast(a.toUpperCase(), chunks.find((q) => q.name === a).joint && deps.owns(chunks.find((q) => q.name === a).joint) ? 'Your turf.' : 'Lampas turf.', 2.2); } hush = false;
  }
  const stats = () => all.map((c) => ({ id: c.id, st: c.st, built: c.built, total: c.total, vis: c.vis, objs: c.objs.length, houses: c.houses.length }));
  function prebuild(id) { const c = all.find((q) => q.id === id); while (c && c.st !== 'done') buildStep(c); if (c) { c.vis = true; } return c; } // tests
  return { update, chunks, regionAt, stats, prebuild, setVis, townAt, towns: () => [...chunks.map((c) => c.town), komijnTown] };
}
