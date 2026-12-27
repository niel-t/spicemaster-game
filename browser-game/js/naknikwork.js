// The Naknikim at work (Tristan 2026-11-15): between stints of stirring at their mixing table they run little jobs around
// De Loods: grab a sack from the pile by the table, a dock pallet or the racking, carry it across, put it on a rack beam,
// top up the pile, tip it into the menger, the mill or the trilzeef, or check a sack on the floor scale before racking it
// (2026-12-06: the kruidenketels and the big paddle are gone; at the table they scoop and weigh on a bench scale, js/weegzeef.js).
// Paths: a coarse grid over the warehouse rooms, blocked by the game's own solids (walls, tables, racks, machines), A* plus
// string pulling. Poses: layered on the mocap base pose through the character's ps2 `extra` hook (js/characters.js), so the
// legs keep walking on motion capture while the arms carry, reach, pour and stir.
import * as THREE from '../vendor/three.module.min.js';
import { kit } from './richtex.js';

const X = [1, 0, 0], Y = [0, 1, 0];
const CELL = 0.3, PAD = 0.28, ROOM_PAD = 0.3;
const SPICE = [0xc2412d, 0x8a5a2a, 0xe2a21a, 0x9aa04a, 0xa0562a, 0xe86a1a];
const lerp = (a, b, k) => a + (b - a) * k;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// arm / body poses (radians): lo = arm lowered from the A-pose, ax = arm raised forward (negative), ay = arm turned inward,
// el = elbow bend, sp = bend at the waist, cr = crouch, on = how much the arms leave the mocap swing
const POSE = {
  none: { on: 0, lo: 0.5, ax: 0, ay: 0, el: 0.25, sp: 0, cr: 0 },
  carry: { on: 1, lo: 0.66, ax: -0.72, ay: 0.5, el: 1.5, sp: -0.08, cr: 0 },
  floor: { on: 1, lo: 0.6, ax: -1.05, ay: 0.32, el: 0.3, sp: 0.6, cr: 0.5 },
  mid: { on: 1, lo: 0.66, ax: -1.3, ay: 0.36, el: 0.45, sp: 0.18, cr: 0 },
  high: { on: 1, lo: 0.66, ax: -2.55, ay: 0.28, el: 0.35, sp: -0.1, cr: 0 },
  pour: { on: 1, lo: 0.66, ax: -2.05, ay: 0.42, el: 1.05, sp: -0.06, cr: 0 },
  stir: { on: 1, lo: 0.66, ax: -1.4, ay: 0.38, el: 0.85, sp: 0.22, cr: 0 }, // hands at shoulder height: the tables come up to a Naknik's chest
  push: { on: 1, lo: 0.66, ax: -0.95, ay: 0.16, el: 0.35, sp: 0.2, cr: 0 }, // both hands on the handle of a steekwagen or a pallet truck
  pack: { on: 1, lo: 0.66, ax: -1.25, ay: 0.46, el: 1.05, sp: 0.26, cr: 0 }, // scooping blend into a blue bag at the packing table
};
const KEYS = ['on', 'lo', 'ax', 'ay', 'el', 'sp', 'cr'];

export function createNaknikWork(deps) {
  const { scene, solids, animate } = deps;
  const lam = (o) => new THREE.MeshLambertMaterial(o);

  // ---------------------------------------------------------------- props
  const burlap = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#c8b088'; g.fillRect(0, 0, 64, 64);
    g.globalAlpha = 0.25; g.strokeStyle = '#7a6040'; for (let i = 0; i < 64; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = '#b8402a'; g.fillRect(18, 22, 28, 20); g.fillStyle = '#f2ead8'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.fillText('E', 32, 37);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const sackGeo = new THREE.BoxGeometry(0.34, 0.24, 0.26), tieGeo = new THREE.CylinderGeometry(0.05, 0.09, 0.08, 6);
  const sackMat = lam({ map: burlap });
  function makeSack() {
    const g = new THREE.Group();
    const b = new THREE.Mesh(sackGeo, sackMat); b.castShadow = true; g.add(b);
    const t = new THREE.Mesh(tieGeo, lam({ color: 0xc8b088 })); t.position.y = 0.15; g.add(t);
    return g;
  }
  // the aluminium kruidenschep (scoop) he works the table with: a short handle and a round cup, the open end away from the fist
  const alu = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: 0x777777, side: THREE.DoubleSide });
  const scoopHandle = new THREE.CylinderGeometry(0.016, 0.018, 0.14, 6); scoopHandle.translate(0, -0.07, 0);
  const scoopCup = new THREE.CylinderGeometry(0.055, 0.05, 0.13, 10, 1, true); scoopCup.translate(0, -0.205, 0);
  const scoopBack = new THREE.CircleGeometry(0.05, 10); scoopBack.rotateX(Math.PI / 2); scoopBack.translate(0, -0.14, 0);
  const scoopFill = new THREE.CircleGeometry(0.05, 10); scoopFill.rotateX(Math.PI / 2); scoopFill.translate(0, -0.22, 0);
  let scoopGeo = null; // handle, cup and back as one mesh
  function makePaddle() {
    if (!scoopGeo) { const K = kit(); for (const q of [scoopHandle, scoopCup, scoopBack]) K.geo(q, 0xd4d8dc, 0, 0, 0); scoopGeo = K.build().geometry; }
    const g = new THREE.Group(); g.add(new THREE.Mesh(scoopGeo, alu));
    const f = new THREE.Mesh(scoopFill, lam({ color: 0xc8641e, side: THREE.DoubleSide })); f.visible = false; g.add(f); g.userData.fill = f; return g;
  }
  // his own tub of spice on the table in front of him (a white HDPE kuip), and his PPE: an FFP2 dust mask and a hairnet
  const tubGeo = new THREE.CylinderGeometry(0.11, 0.095, 0.13, 12, 1, true), tubBase = new THREE.CircleGeometry(0.095, 12), tubTopGeo = new THREE.CircleGeometry(0.1, 12), tubMat = lam({ vertexColors: true, side: THREE.DoubleSide });
  function makeTub(col) { // one mesh: the white kuip, open, with the spice in it a little below the rim
    const K = kit(); K.geo(tubGeo, 0xf2f0ea, 0, 0.065, 0); K.geo(tubTopGeo, col, 0, 0.115, 0, -Math.PI / 2); K.geo(tubBase, 0xe8e6e0, 0, 0.002, 0, Math.PI / 2);
    const m = K.build(tubMat); m.receiveShadow = false; return m;
  }
  const maskGeo = new THREE.SphereGeometry(0.1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), maskMat = lam({ color: 0xf6f4ee });
  const netGeo = new THREE.SphereGeometry(0.17, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), netMat = lam({ color: 0xa8d4ff, transparent: true, opacity: 0.82 });
  const tubs = []; // [Naknik, tub]: a Naknik the siege took leaves his tub behind, hidden
  function dressPPE(n) {
    const u = n.userData, hd = u.head; if (!hd || u.ppe) return; u.ppe = true;
    const m = new THREE.Mesh(maskGeo, maskMat); m.rotation.x = Math.PI / 2; m.scale.set(1, 0.62, 0.85); m.position.set(0, deps.ppe ? deps.ppe.maskY : 0.06, deps.ppe ? deps.ppe.maskZ : 0.13); hd.add(m);
    const look = u.ps2 && u.ps2.look; if (look && look.hat) return; // a Naknik with a hat keeps it (the hairnet is under it)
    const h = new THREE.Mesh(netGeo, netMat); h.scale.set(1, 0.8, 1.08); h.position.set(0, deps.ppe ? deps.ppe.netY : 0.2, -0.01); hd.add(h);
  }
  // sacks left on a rack beam: they stay a while, then count as stock on the pallets
  const placed = [];
  function placeSack(p, ry) {
    const s = makeSack(); s.position.copy(p); s.rotation.y = ry + rnd(-0.3, 0.3); scene.add(s); placed.push({ s, life: rnd(35, 60) });
    while (placed.length > 14) scene.remove(placed.shift().s);
  }
  // a stream of spice from a tipped sack
  const streams = [];
  const streamGeo = new THREE.CylinderGeometry(0.03, 0.05, 1, 6); streamGeo.translate(0, -0.5, 0);
  function pourStream(from, toY, col, dur) {
    const m = new THREE.Mesh(streamGeo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, depthWrite: false }));
    m.position.copy(from); m.scale.y = Math.max(0.05, from.y - toY); scene.add(m); streams.push({ m, t: dur, d: dur });
  }

  // ---------------------------------------------------------------- the weeg- en zeefhoek (js/weegzeef.js), where the kruidenketels stood
  const gear = deps.gear || { update() {}, stations: () => [] };

  // ---------------------------------------------------------------- walking grid
  let grid = null, gridAt = -1e9;
  function buildGrid() {
    const rooms = deps.rooms();
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const r of rooms) { x0 = Math.min(x0, r.x0); x1 = Math.max(x1, r.x1); z0 = Math.min(z0, r.z0); z1 = Math.max(z1, r.z1); }
    const w = Math.ceil((x1 - x0) / CELL), h = Math.ceil((z1 - z0) / CELL), f = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const cx = x0 + (i + 0.5) * CELL, cz = z0 + (j + 0.5) * CELL;
      for (const r of rooms) if (cx > r.x0 + ROOM_PAD && cx < r.x1 - ROOM_PAD && cz > r.z0 + ROOM_PAD && cz < r.z1 - ROOM_PAD) { f[j * w + i] = 1; break; }
    }
    for (const s of solids) {
      if (s.off || s.maxx < x0 || s.minx > x1 || s.maxz < z0 || s.minz > z1) continue;
      const i0 = Math.max(0, Math.floor((s.minx - PAD - x0) / CELL)), i1 = Math.min(w - 1, Math.floor((s.maxx + PAD - x0) / CELL));
      const j0 = Math.max(0, Math.floor((s.minz - PAD - z0) / CELL)), j1 = Math.min(h - 1, Math.floor((s.maxz + PAD - z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const cx = x0 + (i + 0.5) * CELL, cz = z0 + (j + 0.5) * CELL;
        if (cx > s.minx - PAD && cx < s.maxx + PAD && cz > s.minz - PAD && cz < s.maxz + PAD) f[j * w + i] = 0;
      }
    }
    grid = { x0, z0, w, h, f }; gridAt = performance.now();
  }
  const freshGrid = () => { if (!grid || performance.now() - gridAt > 2500) buildGrid(); return grid; };
  const cellOf = (G, x, z) => [Math.floor((x - G.x0) / CELL), Math.floor((z - G.z0) / CELL)];
  const free = (G, i, j) => i >= 0 && j >= 0 && i < G.w && j < G.h && G.f[j * G.w + i] === 1;
  const centre = (G, i, j) => ({ x: G.x0 + (i + 0.5) * CELL, z: G.z0 + (j + 0.5) * CELL });
  function snap(G, x, z) {
    const [ci, cj] = cellOf(G, x, z); if (free(G, ci, cj)) return [ci, cj];
    let best = null, bd = 1e9;
    for (let r = 1; r <= 8 && !best; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
      if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r || !free(G, i, j)) continue;
      const c = centre(G, i, j), d = (c.x - x) ** 2 + (c.z - z) ** 2; if (d < bd) { bd = d; best = [i, j]; }
    }
    return best;
  }
  function los(G, a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d / (CELL * 0.4));
    for (let k = 1; k < n; k++) { const t = k / n, [i, j] = cellOf(G, a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t); if (!free(G, i, j)) return false; }
    return true;
  }
  function findPath(from, to) {
    const G = freshGrid(), s = snap(G, from.x, from.z), e = snap(G, to.x, to.z);
    if (!s || !e) return null;
    const W = G.w, N = W * G.h, si = s[1] * W + s[0], ei = e[1] * W + e[0];
    const gs = new Float32Array(N).fill(1e9), came = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
    const heap = []; const push = (i, f) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const hx = (i) => { const dx = Math.abs((i % W) - e[0]), dz = Math.abs(((i / W) | 0) - e[1]); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    gs[si] = 0; push(si, hx(si));
    let found = si === ei;
    while (heap.length && !found) {
      const [, c] = pop(); if (closed[c]) continue; closed[c] = 1;
      if (c === ei) { found = true; break; }
      const ci = c % W, cj = (c / W) | 0;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (!free(G, ni, nj)) continue;
        if (di && dj && (!free(G, ci + di, cj) || !free(G, ci, cj + dj))) continue; // no corner cutting
        const n = nj * W + ni; if (closed[n]) continue;
        const g = gs[c] + (di && dj ? 1.414 : 1); if (g < gs[n]) { gs[n] = g; came[n] = c; push(n, g + hx(n)); }
      }
    }
    if (!found) return null;
    const cells = []; for (let c = ei; c !== -1; c = c === si ? -1 : came[c]) cells.push(centre(G, c % W, (c / W) | 0));
    cells.reverse();
    // string pulling
    const out = [cells[0]];
    for (let k = 1; k < cells.length; k++) { if (k === cells.length - 1 || !los(G, out[out.length - 1], cells[k + 1])) out.push(cells[k]); }
    const pts = [];
    if (Math.hypot(out[0].x - from.x, out[0].z - from.z) > 0.15) pts.push(out[0]);
    for (let k = 1; k < out.length; k++) pts.push(out[k]);
    pts.push({ x: to.x, z: to.z });
    return pts;
  }

  // ---------------------------------------------------------------- one Naknik's job
  const busy = new Map(); // station key -> Naknik
  // his place at the table: the spots along the long side step a little closer, so the scoop reaches the bowl
  const homeOf = (n) => {
    const q = postOf(n); if (q) return q;
    const t = n.userData.target, f = n.userData.face, dx = f[0] - t.x, dz = f[1] - t.z, d = Math.hypot(dx, dz);
    const k = Math.abs(dz) > Math.abs(dx) && d > 1 ? 0.3 / d : 0;
    return { x: t.x + dx * k, z: t.z + dz * k };
  };
  const bowlOf = (n) => { const q = postOf(n); return new THREE.Vector3(q ? q.fx : n.userData.face[0], 1.3, q ? q.fz : n.userData.face[1]); };
  // De lijnploeg (late-game playtest 2026-12-26): while there is a batch to run in De Hal, up to three Naknikim stand at the big line
  // itself instead of at a mixing table: one tips the vaten, one feeds the bag machine, one stacks the bags (js/productie.js linePosts).
  // The tables nearest to it give them up first, and one Naknik always stays at a table. Before, everybody walked over from his table
  // between two stints of stirring, and the jar line's seven counted as "out" for the whole hall, so the mixer stood deserted.
  const posts = new Map(); let postT = 0;
  const postOf = (n) => posts.get(n) || null;
  function dealPosts() {
    const L = deps.linePosts ? deps.linePosts() : [], G = L.length ? freshGrid() : null;
    const crew = deps.list().filter((n) => n.visible && !n.userData.jar && !n.userData.walking && n.userData.work && !n.userData.work.nap), k = Math.min(L.length, Math.max(0, crew.length - 1)), rank = { hall: 0, tent: 1, shed: 2 };
    for (const n of [...posts.keys()]) if (!crew.includes(n) || L.findIndex((q) => q.role === posts.get(n).role) < 0 || L.findIndex((q) => q.role === posts.get(n).role) >= k) posts.delete(n);
    for (let i = 0; i < k; i++) {
      const q = L[i], c = snap(G, q.x, q.z); if (!c) continue; const at = centre(G, c[0], c[1]);
      let n = [...posts.keys()].find((m) => posts.get(m).role === q.role);
      if (!n) n = crew.filter((m) => !posts.has(m) && !m.userData.work.plan.length).sort((a, b) => rank[a.userData.workArea] - rank[b.userData.workArea])[0];
      if (n) posts.set(n, { role: q.role, x: at.x, z: at.z, fx: q.fx, fz: q.fz });
    }
  }
  // De orderpickers (js/orders.js): up to four from the tables pack the clients' pallets. The incoming truck goes before them when hands are
  // short; for the koerier's truck there is always one, or there would be nothing to load.
  const picking = new Set();
  function dealPickers() {
    const want = deps.orderWork ? deps.orderWork() : 0, crew = deps.list().filter((n) => n.visible && !n.userData.jar && !n.userData.walking && n.userData.work && !n.userData.work.nap && !posts.has(n)), t = deps.truckKind ? deps.truckKind() : null;
    const c = crew.length, k = Math.min(want, c >= 6 ? (t ? 2 : 4) : c >= 4 ? (t ? 1 : 3) : c >= 3 && !t ? 2 : t === 'in' ? 0 : 1), rank = { hall: 0, tent: 1, shed: 2 };
    for (const n of [...picking]) if (!crew.includes(n)) picking.delete(n);
    for (const n of [...picking].reverse()) if (picking.size > k && !n.userData.work.job) picking.delete(n);
    for (const n of crew.slice().sort((a, b) => (a.userData.work.plan.length ? 1 : 0) - (b.userData.work.plan.length ? 1 : 0) || rank[a.userData.workArea] - rank[b.userData.workArea])) { if (picking.size >= k) break; picking.add(n); }
  }
  function planOrder(n) {
    const W = n.userData.work, r = deps.orderJob ? deps.orderJob(n) : null; if (!r) return false;
    const home = homeOf(n), b = bowlOf(n), plan = []; for (const [s, act] of r.steps) plan.push({ go: s }, { act, s });
    plan.push({ go: { x: home.x, z: home.z, fx: b.x, fz: b.z, home: true } }); W.plan = plan; W.step = null; deps.orderStart(W, r); return true;
  }
  function init(n) {
    const u = n.userData; if (u.work) return u.work;
    const W = u.work = { plan: [], step: null, path: null, t: rnd(2, 9), stir: 0, pp: { ...POSE.none }, pose: 'stir', sack: null, sackCol: pick(SPICE), tilt: 0, paddle: makePaddle(), ph: Math.random() * 6, keys: [] };
    const h = homeOf(n); u.workArea = h.z > -21 ? 'shed' : h.x < -11 ? 'tent' : 'hall';
    W.paddle.visible = false; n.add(W.paddle);
    dressPPE(n);
    if (!u.jar) { W.tub = makeTub(pick(SPICE)); W.tub.visible = false; scene.add(W.tub); tubs.push([n, W.tub]); }
    W.sack = new THREE.Group(); W.sack.visible = false; n.add(W.sack); W.carry = {};
    W.carry.sack = makeSack(); W.sack.add(W.carry.sack);
    for (const [k, f] of Object.entries(deps.carry || {})) { const m = f(); m.visible = false; W.sack.add(m); W.carry[k] = m; } // the production line's vat, bucket and blue bag (js/productie.js)
    if (u.ps2) u.ps2.extra = (R, rot, lower, hinge) => poseArms(W, R, rot, lower, hinge);
    return W;
  }
  function poseArms(W, R, rot, lower, hinge) {
    const P = W.pp, k = P.on, st = W.pose === 'pack' ? 0.55 : 0, dip = W.pose === 'stir' ? scoopDip(W) : 0;
    if (k > 0.02) for (const s of [-1, 1]) {
      const u = s > 0 ? 'uarmL' : 'uarmR', f = s > 0 ? 'farmL' : 'farmR', h = s > 0 ? 'handL' : 'handR';
      delete R[u]; delete R[f]; delete R[h];
      // packing: the hands circle; at the table: the scoop hand (right) dips into his tub and comes up over the bowl on the scale,
      // the left hand steadies the tub
      const ph = W.ph + (s > 0 ? 0.9 : 0), cx = st * Math.sin(ph) * (s > 0 ? 0.2 : 0.28), cy = st * Math.cos(ph) * 0.16, sd = s < 0 ? dip * 0.45 - 0.3 : W.pose === 'stir' ? -0.1 : 0;
      lower(s, lerp(0.5, P.lo, k)); rot(u, X, (P.ax + cx + sd) * k); rot(u, Y, -s * (P.ay + cy - (s < 0 ? 0.2 * dip : 0)) * k); rot(f, hinge(s), lerp(0.25, P.el + st * Math.sin(ph + 1.2) * 0.2 + (s < 0 ? 0.3 * dip : 0), k));
    }
    if (Math.abs(P.sp + 0.14 * dip) > 0.005) { rot('spine', X, (P.sp + 0.14 * dip) * 0.6); rot('chest', X, (P.sp + 0.14 * dip) * 0.4); }
    if (st && k > 0.5) rot('chest', Y, Math.sin(W.ph) * 0.12);
    if (P.cr > 0.01) { const c = P.cr; rot('thighL', X, -1.3 * c); rot('thighR', X, -1.2 * c); rot('shinL', X, 2.0 * c); rot('shinR', X, 1.9 * c); rot('footL', X, -0.7 * c); rot('footR', X, -0.7 * c); }
  }
  const scoopDip = (W) => (1 - Math.cos(W.ph * 0.5)) / 2; // 1: the scoop down in the tub, 0: over the bowl on the scale
  const fist = new THREE.Vector3(), fist2 = new THREE.Vector3(), tmp = new THREE.Vector3();
  function hands(n) { // world positions of both fists (from last frame's pose)
    const a = n.userData.arms; a[0].updateWorldMatrix(true, false); a[1].updateWorldMatrix(true, false);
    fist.set(0, -0.68, 0.05).applyMatrix4(a[0].matrixWorld); fist2.set(0, -0.68, 0.05).applyMatrix4(a[1].matrixWorld);
  }
  const hold = (W, kind) => { const kk = W.carry[kind] ? kind : 'sack'; W.floor = W.carry[kk].userData.floor || 0; for (const [k, m] of Object.entries(W.carry)) m.visible = k === kk; if (W.carry[kind] && W.carry[kind].userData.paint) W.carry[kind].userData.paint(); };
  const pace = (n) => (deps.pace ? deps.pace(n) : null) || { speed: 1, rest: 1 }; // Tempo and Werkethiek of this Naknik (js/crew.js)
  function release(W) { for (const k of W.keys) busy.delete(k); W.keys = []; }
  const letGo = (W, key) => { if (key && !W.plan.some((q) => (q.s || q.go || {}).key === key)) { busy.delete(key); W.keys = W.keys.filter((k) => k !== key); } }; // done at this station: the next one can have it (two men at a tail lift used to hold it until they were home again)
  function reserve(W, n, key) { if (!key) return true; if (busy.has(key) && busy.get(key) !== n) return false; busy.set(key, n); W.keys.push(key); return true; }

  // what this Naknik could do now: { grab: [...], store: [...], pour: [...], line } from the sites near him
  function options(n) {
    const S = deps.stations(n), home = homeOf(n), near = (s) => Math.hypot(s.x - home.x, s.z - home.z);
    const ok = (s) => near(s) < (s.far ? 80 : s.area === n.userData.workArea ? 30 : 16) && !(busy.has(s.key) && busy.get(s.key) !== n);
    const by = (f) => S.filter((s) => f(s) && ok(s)).sort((a, b) => near(a) - near(b));
    const line = {}; for (const s of S) if (s.prod && ok(s)) (line[s.prod] || (line[s.prod] = [])).push(s); // the production line: vat, mixer, scoop, pack, hopper, belt, out
    return { grab: by((s) => s.grab && !s.prod), store: by((s) => s.store && !s.prod), drop: by((s) => s.kind === 'pile'), pour: by((s) => s.pour && !s.prod), line, all: S };
  }
  const nearPick = (list, k = 3) => (list.length ? list[Math.floor(Math.random() * Math.min(k, list.length))] : null);
  function planErrand(n, force) { // (force: a kind of errand, for the tests)
    if (!force && picking.has(n)) { if (planOrder(n)) return true; if (picking.size && deps.truckIn && deps.truckIn()) return false; }
    n.userData.work.job = null;
    const crew = deps.list(); // Naknikim the siege dragged off leave their spots free
    for (const [k, v] of busy) if (!crew.includes(v)) busy.delete(k);
    const W = n.userData.work, o = options(n), home = homeOf(n), bowl = bowlOf(n);
    const gs = gear.stations().filter((q) => Math.hypot(q.scale.x - home.x, q.scale.z - home.z) < 16), free = (st) => !(busy.has(st.key) && busy.get(st.key) !== n);
    const sieves = gs.map((q) => q.sieve).filter(free), scales = gs.map((q) => q.scale).filter(free);
    const kinds = [], jar = !!n.userData.jar;
    if (o.grab.length && o.store.length) kinds.push('store', 'store');
    if (o.grab.length && o.drop.length) kinds.push('restock');
    if (o.grab.length && (o.pour.length || sieves.length)) kinds.push('feed', 'feed');
    if (o.grab.length) kinds.push('bowl');
    if (o.grab.length && o.store.length && scales.length) kinds.push('weeg', 'weeg');
    // the line comes first while today's batch isn't done: vaten into the mixer, blend into blue bags, bags onto the pallet
    const Ln = o.line, lk = [];
    if (Ln.vat && Ln.mixer) lk.push('l-vat', 'l-vat');
    if (Ln.scoop && Ln.pack && Ln.out) lk.push('l-pack', 'l-pack');
    if (Ln.scoop && Ln.hopper) lk.push('l-feed', 'l-feed');
    if (Ln.belt && Ln.out) lk.push('l-belt', 'l-belt', 'l-belt');
    if (Ln.haulA && Ln.haulB) lk.push('l-haul');
    const truck = !!(Ln.truckA && Ln.truckB), post = postOf(n); // a goods truck is in (js/goederen.js): the pallets come first
    if (post) { // at the line: his own part of it; nothing to do there, then whatever keeps it going; and the truck if there is hardly anyone else
      const own = { tip: ['l-vat'], tip2: ['l-vat'], feed: ['l-feed', 'l-pack'], stack: ['l-belt', 'l-pack'] }[post.role].filter((k) => lk.includes(k)), idle = (W.idle | 0) >= 4 ? lk.filter((k) => k !== 'l-haul') : [];
      const others = truck ? deps.list().filter((m) => m.visible && !posts.has(m) && hauls(m)).length : 9, mine = others < 2 || (others < 4 && post.role === 'stack') ? ['l-truck'] : own.length ? own.slice(0, 1) : idle;
      if (!mine.length) { W.idle = (W.idle | 0) + 1; return false; } lk.length = 0; lk.push(...mine);
    } else if (posts.size) { // the line has its own men: the others keep out of their way, and haul
      const R = new Set([...posts.values()].map((q) => q.role)), theirs = { 'l-vat': 'tip', 'l-feed': 'feed', 'l-pack': 'feed', 'l-belt': 'stack' };
      for (let i = lk.length - 1; i >= 0; i--) if (R.has(theirs[lk[i]])) lk.splice(i, 1);
    }
    if (!force && !truck && hauls(n)) return false; // every spot at the lift is taken: he goes in a moment, not off on another job
    if (jar) { lk.length = kinds.length = 0; if (!truck) return false; }
    if (!force && (lk.length || truck) && (truck || post || Math.random() < 0.8 || !kinds.length)) {
      const kd = post ? pick(lk) : truck ? 'l-truck' : pick(lk), one = (a) => a[Math.floor(Math.random() * a.length)];
      const steps = kd === 'l-vat' ? [[one(Ln.vat), 'grab'], [Ln.mixer[0], 'pour']] : kd === 'l-pack' ? [[Ln.scoop[0], 'grab'], [Ln.pack[0], 'pack'], [Ln.out[0], 'drop']] : kd === 'l-feed' ? [[Ln.scoop[0], 'grab'], [Ln.hopper[0], 'pour']] : kd === 'l-haul' ? [[one(Ln.haulA), 'grab'], [one(Ln.haulB), 'drop']] : kd === 'l-truck' ? [[one(Ln.truckA), 'grab'], [one(Ln.truckB), 'drop']] : [[Ln.belt[0], 'grab'], [Ln.out[0], 'drop']];
      if (steps.every(([s]) => reserve(W, n, s.key))) {
        const plan = []; for (const [s, act] of steps) plan.push({ go: s }, { act, s });
        plan.push({ go: { x: home.x, z: home.z, fx: bowl.x, fz: bowl.z, home: true } });
        W.plan = plan; W.step = null; W.idle = 0; return true;
      }
      release(W); if (post) { W.idle = (W.idle | 0) + 1; return false; }
    }
    if (post) return false;
    if (!kinds.length) return false;
    if (force && !kinds.includes(force)) return false;
    const kind = force || pick(kinds), plan = [];
    if (kind === 'weeg') { // a sack onto the floor scale, read the indicator, then up onto a rack beam
      const src = nearPick(o.grab.filter((s) => s.kind !== 'pile')), sc = pick(scales), dst = src && nearPick(o.store.filter((s) => s.key !== src.key));
      if (!src || !dst) return false;
      if (!reserve(W, n, src.key) || !reserve(W, n, sc.key) || !reserve(W, n, dst.key)) { release(W); return false; }
      plan.push({ go: src }, { act: 'grab', s: src }, { go: sc }, { act: 'drop', s: sc }, { act: 'wait', s: sc, pose: 'mid', dur: rnd(1.4, 2.4) }, { act: 'grab', s: sc }, { go: dst }, { act: 'store', s: dst });
    } else {
      let src = nearPick(o.grab.filter((s) => s.kind !== 'pile' || kind !== 'restock'));
      if (!src) return false;
      let dst = null;
      if (kind === 'store') dst = nearPick(o.store.filter((s) => s.key !== src.key));
      else if (kind === 'restock') dst = o.drop.find((s) => s.key !== src.key) || null;
      else if (kind === 'feed') { const pool = o.pour.concat(sieves); dst = nearPick(pool.sort((a, b) => Math.hypot(a.x - home.x, a.z - home.z) - Math.hypot(b.x - home.x, b.z - home.z)), 2); }
      else dst = { kind: 'bowl', x: home.x, z: home.z, fx: bowl.x, fz: bowl.z, h: 'mid', pour: true, ty: 1.3 };
      if (!dst) return false;
      if (!reserve(W, n, src.key) || !reserve(W, n, dst.key)) { release(W); return false; }
      plan.push({ go: src }, { act: 'grab', s: src }, { go: dst }, { act: dst.pour ? 'pour' : dst.kind === 'pile' ? 'drop' : 'store', s: dst });
    }
    plan.push({ go: { x: home.x, z: home.z, fx: bowl.x, fz: bowl.z, home: true } });
    W.plan = plan; W.step = null;
    return true;
  }

  // a truck at the dock: the table crews carry, and the two of the jar line who rack the boxes (their part can wait)
  const hauls = (n) => !!(deps.truckIn && deps.truckIn()) && !postOf(n) && !picking.has(n) && !(n.userData.work && n.userData.work.nap) && (!n.userData.jar || n.userData.jarRole === 3);
  // at most half of a table's Naknikim (rounded up) are off on a job at once, so the bowl keeps turning
  function mayLeave(n) {
    if (postOf(n) || picking.has(n) || (deps.truckIn && deps.truckIn())) return true; // the line and the trucks don't wait for the bowl
    let out = 0, all = 0;
    for (const m of deps.list()) { if (!m.userData.work || m.userData.jar || posts.has(m) || m.userData.workArea !== n.userData.workArea) continue; /* (the vullers at the jar line have a chain of their own) */ all++; if (m.userData.work.plan.length) out++; }
    return out < Math.max(1, Math.ceil(all / 2));
  }

  function face(n, x, z, dt, rate = 6) {
    const want = Math.atan2(x - n.position.x, z - n.position.z); let d = want - n.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
    n.rotation.y += d * Math.min(1, dt * rate); return Math.abs(d);
  }
  function setPose(W, name) { W.pose = name; }
  function blend(W, dt) {
    const T = POSE[W.pose] || POSE.none, k = Math.min(1, dt * 7);
    for (const key of KEYS) W.pp[key] += (T[key] - W.pp[key]) * k;
  }

  // a stand with a queue (the tail lift): somebody nearer to it than he is? Then he waits a step back
  function queued(n, g) {
    const me = Math.hypot(n.position.x - g.x, n.position.z - g.z); if (me > 1.9 || me < 0.3) return false;
    return deps.list().some((m) => { if (m === n || !m.visible) return false; const w = m.userData.work, d = Math.hypot(m.position.x - g.x, m.position.z - g.z); return d < 0.9 && d < me && !!(w && (w.plan.length || w.step)); });
  }
  // round a colleague instead of through him (late-game playtest 2026-12-26): whoever is close in front pushes him aside, to his own right
  // when they meet head on, to the free side when the other one stands still. Only where the floor is free; if that gets him nowhere for a
  // second and a half he squeezes past as before, so nobody is ever stuck.
  const PASS = 0.68;
  function passing(n, W, dx, dz, far, dt) {
    const out = { x: dx, z: dz, hit: false }; if (W.squeeze > 0) { W.squeeze -= dt; return out; }
    const R = Math.min(PASS, Math.max(0.3, far * 0.9)); let ax = 0, az = 0;
    for (const m of deps.list()) {
      if (m === n || !m.visible) continue; const ox = m.position.x - n.position.x, oz = m.position.z - n.position.z; if (Math.abs(ox) > R || Math.abs(oz) > R) continue;
      const d = Math.hypot(ox, oz), ahead = ox * dx + oz * dz; if (d >= R || ahead < -0.05) continue;
      const w = m.userData.work, walks = !!(w && w.step && w.step.go), side = ox * -dz + oz * dx, turn = walks && Math.abs(side) < 0.25 ? 1 : side > 0 ? -1 : 1, k = Math.min(1, (R - d) / R * 2.2); // side > 0: he is on my right
      ax += -dz * turn * k * 1.5 - ox / (d || 1) * k * 0.7; az += dx * turn * k * 1.5 - oz / (d || 1) * k * 0.7; out.hit = true;
    }
    if (!out.hit) { W.jam = Math.max(0, (W.jam || 0) - dt); return out; }
    W.jam = (W.jam || 0) + dt; if (W.jam > 1.5) { W.jam = 0; W.squeeze = 1; return { x: dx, z: dz, hit: false }; }
    const G = grid, ok = (x, z) => { if (!G) return false; const c = cellOf(G, n.position.x + x * 0.3, n.position.z + z * 0.3); return free(G, c[0], c[1]); };
    for (const s of [1, -1]) { const x = dx + ax * s, z = dz + az * s, l = Math.hypot(x, z) || 1; if (ok(x / l, z / l)) { out.x = x / l; out.z = z / l; return out; } }
    out.x = dx * 0.25; out.z = dz * 0.25; return out; // no room on either side: slow down behind him
  }
  // walk along W.path; returns true on arrival
  function walk(n, W, dt, speed) {
    const p = W.path; if (!p || !p.length) return true;
    const w = p[0], dx = w.x - n.position.x, dz = w.z - n.position.z, d = Math.hypot(dx, dz);
    if (d < 0.08) { p.shift(); if (!p.length) return true; }
    const g = W.step && W.step.go; if (g && g.q && queued(n, g)) { if ((W.wait = (W.wait || 0) + dt) < 8) { face(n, g.fx, g.fz, dt, 8); animate(n, 0, dt); return false; } } else W.wait = 0;
    const st = Math.min(d, speed * dt), last = p.length === 1, far = last ? d : 9, v = passing(n, W, dx / (d || 1), dz / (d || 1), far, dt); if (v.hit && !last && d < 0.55) { p.shift(); return false; } // somebody stands on the corner: cut it
    n.position.x += v.x * st; n.position.z += v.z * st;
    face(n, w.x, w.z, dt, 9);
    animate(n, speed, dt);
    return false;
  }

  function update(n, dt, napping) {
    const u = n.userData, W = init(n);
    W.nap = !!napping; const post = postOf(n);
    if (W.tub) { W.tub.visible = n.visible && !post; if (W.tub.visible) placeTub(n, W); }
    if (!n.visible) { reset(n); return false; }
    if (deps.frozen && deps.frozen(n)) { animate(n, 0, dt); return false; } // Eddy is talking to him
    W.ph += dt * 5.5;
    const home = homeOf(n), atHome = Math.hypot(n.position.x - home.x, n.position.z - home.z) < 0.12;
    if (napping && !W.plan.length && atHome) { W.pp = { ...POSE.none }; W.pose = 'none'; W.paddle.visible = false; W.sack.visible = false; u.body.position.y = 0; return true; }
    if (napping && W.plan.length && !(W.plan[0].go && W.plan[0].go.home)) { drop(n, W); W.plan = [{ go: { x: home.x, z: home.z, fx: W.plan.length ? bowlOf(n).x : 0, fz: bowlOf(n).z, home: true } }]; W.step = null; W.path = null; }
    u.body.rotation.x = 0;

    if (!W.plan.length) {
      if (!atHome) { W.plan = [{ go: { x: home.x, z: home.z, fx: bowlOf(n).x, fz: bowlOf(n).z, home: true } }]; }
      else if (u.jar) { // a vuller at the jar line (js/potjes.js): stays at his station, hands busy at the belt
        face(n, u.face[0], u.face[1], dt);
        const run = !deps.jarRun || deps.jarRun();
        setPose(W, run ? (Math.sin(W.ph * 0.42 + (u.phase || 0)) > 0.15 ? 'pack' : 'mid') : 'none'); animate(n, 0, dt);
        W.t -= dt;
        if (W.t <= 0 && hauls(n) && planErrand(n)) { /* the truck first */ }
        else if (run && W.t <= 0 && !napping) { // his part of the chain: glass to the belt, bags into the hopper, jars into boxes, boxes onto the racking
          const steps = deps.jarJob ? deps.jarJob(n) : null;
          if (steps && steps.every(([st]) => reserve(W, n, st.key))) { const plan = []; for (const [st, act] of steps) plan.push({ go: st }, { act, s: st }); plan.push({ go: { x: home.x, z: home.z, fx: u.face[0], fz: u.face[1], home: true } }); W.plan = plan; W.step = null; }
          else { release(W); W.t = rnd(1.5, 3); }
        }
      }
      else { // stir at the table, or ready at his post on the line
        face(n, post ? post.fx : u.face[0], post ? post.fz : u.face[1], dt);
        setPose(W, post ? 'none' : 'stir'); animate(n, 0, dt);
        W.t -= dt;
        if (W.t <= 0 && !napping) {
          if (mayLeave(n) && planErrand(n)) { /* off he goes */ } else W.t = post || hauls(n) || picking.has(n) ? rnd(0.4, 0.9) : rnd(2, 5);
        }
      }
    }
    if (W.plan.length) runPlan(n, W, dt);
    blend(W, dt);
    props(n, W, dt);
    // crouch: the body sinks with the knees
    u.body.position.y = -0.4 * W.pp.cr * (u.body.scale.y || 1);
    return false;
  }

  function runPlan(n, W, dt) {
    const s = W.plan[0];
    if (!W.step) { W.step = s; W.st = 0; if (s.go) { W.path = findPath(n.position, s.go); if (!W.path) { abort(n, W); return; } } }
    W.st += dt;
    const next = () => { W.plan.shift(); W.step = null; W.path = null; }, done = (st) => { next(); letGo(W, st.key);
      if (W.plan.length === 1 && W.plan[0].go && W.plan[0].go.home && (hauls(n) || picking.has(n))) { const back = W.plan; W.plan = []; if (!planErrand(n)) W.plan = back; } }; // another pallet on the truck: straight back to it, not home first
    if (s.go) {
      setPose(W, W.sack.visible ? (W.floor ? 'push' : 'carry') : 'none');
      if (walk(n, W, dt, (W.sack.visible ? (W.floor ? (W.cargo && (W.cargo.prod === 'truckA' || W.cargo.fast) ? 1.6 : 1.25) : 1.5) : 1.9) * pace(n).speed)) {
        if (face(n, s.go.fx, s.go.fz, dt, 8) < 0.15 || W.st > 30) { if (s.go.home) { release(W); W.t = postOf(n) || picking.has(n) ? rnd(0.2, 0.8) * pace(n).rest : deps.truckIn && !n.userData.jar && deps.truckIn() ? rnd(0.3, 1.2) : n.userData.jar ? rnd(2, 6) * pace(n).rest : rnd(7, 18) * pace(n).rest * (deps.lineBusy && deps.lineBusy() ? 0.2 : 1); } next(); }
        else animate(n, 0, dt);
      }
      return;
    }
    // acts at a station
    const st = s.s; face(n, st.fx, st.fz, dt, 8); animate(n, 0, dt);
    const h = (s.act === 'grab' ? st.hg : st.hs) || st.h || 'mid';
    if (s.act === 'grab') {
      setPose(W, W.st < 0.85 ? h : W.floor ? 'push' : 'carry');
      if (W.st > 0.5 && !W.sack.visible) { if (st.canGrab && !st.canGrab()) { abort(n, W); return; } /* the last pallet went to somebody else */ W.sack.visible = true; W.cargo = st; W.sackCol = st.col || pick(SPICE); if (st.onGrab) { const c = st.onGrab(W); if (c) W.sackCol = c; } hold(W, st.carry || 'sack'); }
      if (W.st > 1.25) done(st);
    } else if (s.act === 'store' || s.act === 'drop') {
      setPose(W, W.st < 0.75 ? h : 'none');
      if (W.st > 0.6 && W.sack.visible) { W.sack.visible = false; W.cargo = null; if (s.act === 'store' && st.put) placeSack(st.put, n.rotation.y); if (st.onDrop) st.onDrop(n); }
      if (W.st > 1.1) done(st);
    } else if (s.act === 'pack') { // at the packing table: the bucket goes down, he scoops and weighs, and a labelled blue bag comes up
      setPose(W, W.st < 3.0 ? 'pack' : 'carry');
      if (W.st > 0.5 && W.st < 3.0) W.sack.visible = false;
      if (W.st >= 3.0 && !W.sack.visible) { W.sack.visible = true; hold(W, st.packCarry || 'zak'); if (st.onPack) st.onPack(n); }
      if (W.st > 3.5) done(st);
    } else if (s.act === 'wrap') { // round and round with the film
      setPose(W, 'pack'); if (st.onWork) st.onWork(Math.min(1, W.st / st.dur)); if (W.st > st.dur) { if (st.onDone) st.onDone(); done(st); }
    } else if (s.act === 'wait') { // reading the scale: a look at the indicator
      setPose(W, s.pose || 'mid'); if (W.st > s.dur) next();
    } else if (s.act === 'pour') {
      if (W.floor) hold(W, 'vat'); // off the steekwagen: he lifts the vat to tip it
      setPose(W, W.st < 2.1 ? 'pour' : 'none');
      W.tilt = W.st > 0.6 && W.st < 2.0 ? Math.min(1, (W.st - 0.6) * 3) : Math.max(0, W.tilt - dt * 4);
      if (W.st > 0.8 && W.st < 1.9 && !W.poured) { W.poured = true; tmp.copy(W.sack.position); n.localToWorld(tmp); pourStream(tmp.setY(tmp.y - 0.08), st.ty || 1.0, W.sackCol, 1.1); if (st.onPour) st.onPour(n); if (deps.onPour) deps.onPour(n, st); }
      if (W.st > 2.0 && W.sack.visible) W.sack.visible = false;
      if (W.st > 2.0) W.cargo = null;
      if (W.st > 2.4) { W.poured = false; W.tilt = 0; done(st); }
    } else next();
  }
  function drop(n, W) { const c = W.cargo; W.cargo = null; W.sack.visible = false; W.tilt = 0; release(W); if (c && c.onLost) c.onLost(W); } // (a pallet that never arrived goes back on the truck)
  function abort(n, W) { drop(n, W); W.plan = []; W.step = null; W.path = null; const home = homeOf(n); if (Math.hypot(n.position.x - home.x, n.position.z - home.z) > 0.12) { const p = findPath(n.position, home); if (p) { W.plan = [{ go: { ...home, fx: bowlOf(n).x, fz: bowlOf(n).z, home: true } }]; } else { n.position.set(home.x, 0, home.z); } } W.t = rnd(4, 8); }
  function reset(n) {
    const W = n.userData.work; if (!W) return; posts.delete(n); picking.delete(n); W.job = null;
    drop(n, W); W.plan = []; W.step = null; W.path = null; W.pp = { ...POSE.none }; W.pose = 'stir';
    const home = homeOf(n); n.position.set(home.x, 0, home.z); n.rotation.y = Math.atan2(n.userData.face[0] - home.x, n.userData.face[1] - home.z); W.jam = W.squeeze = 0;
    W.paddle.visible = false; n.userData.body.position.y = 0; W.t = rnd(3, 9);
  }

  // the sack follows both fists; at the table the scoop works between his tub and the bowl
  function props(n, W, dt) {
    const stirring = W.pose === 'stir' && !W.plan.length && !postOf(n);
    if (!W.sack.visible && !stirring) { W.paddle.visible = false; return; }
    hands(n);
    if (W.sack.visible && W.floor) { W.sack.position.set(0, 0, W.floor); W.sack.rotation.set(0, 0, 0); W.sack.userData.set = false; } // it rolls on the floor in front of him
    else if (W.sack.visible) {
      tmp.addVectors(fist, fist2).multiplyScalar(0.5);
      const fw = new THREE.Vector3(Math.sin(n.rotation.y), 0, Math.cos(n.rotation.y));
      tmp.addScaledVector(fw, 0.1); tmp.y -= W.pose === 'high' || W.pose === 'pour' ? -0.06 : 0.05;
      n.worldToLocal(tmp); W.sack.position.lerp(tmp, W.sack.userData.set ? Math.min(1, dt * 20) : 1); W.sack.userData.set = true;
      W.sack.rotation.set(-W.tilt * 1.7, 0, 0);
    } else W.sack.userData.set = false;
    if (stirring) { // the scoop rides the scoop hand, its cup aimed at the tub on the way down and at the bowl on the way up
      W.paddle.visible = W.pp.on > 0.7;
      const arm = n.userData.arms[0]; if (W.paddle.parent !== arm) arm.add(W.paddle);
      const dip = scoopDip(W), b = bowlOf(n), t = W.tubAt || b;
      const tip = new THREE.Vector3(lerp(b.x, t.x, dip), lerp(1.24, 1.04, dip), lerp(b.z, t.z, dip));
      const ws = arm.getWorldScale(tmp).y || 1, inv = arm.matrixWorld.clone().invert();
      const fl = new THREE.Vector3(0, -0.68, 0.05), dir = tip.applyMatrix4(inv).sub(fl).normalize();
      W.paddle.scale.setScalar(0.75 / ws); W.paddle.position.copy(fl);
      W.paddle.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
      W.paddle.userData.fill.visible = Math.sin(W.ph * 0.5) < 0; // full on the way up to the bowl
    }
  }
  function placeTub(n, W) { // on the table between him and the bowl, a hand's width to his right
    const h = homeOf(n), b = bowlOf(n), dx = b.x - h.x, dz = b.z - h.z, d = Math.hypot(dx, dz) || 1, fx = dx / d, fz = dz / d;
    const r = Math.min(0.9, Math.max(0.45, d * 0.5)); // from the bowl
    W.tubAt = { x: b.x - fx * r - fz * 0.12, z: b.z - fz * r + fx * 0.12 }; W.tub.position.set(W.tubAt.x, 0.96, W.tubAt.z);
  }

  // per frame, once: the weeg- en zeefhoek, sacks left on the racks, pour streams
  function tick(dt) {
    gear.update(dt); if ((postT -= dt) <= 0) { postT = 0.8; dealPosts(); dealPickers(); }
    for (const [n, t] of tubs) if (t.visible && !n.parent) t.visible = false;
    for (let i = placed.length - 1; i >= 0; i--) { placed[i].life -= dt; if (placed[i].life <= 0) { scene.remove(placed[i].s); placed.splice(i, 1); } }
    for (let i = streams.length - 1; i >= 0; i--) { const s = streams[i]; s.t -= dt; s.m.material.opacity = 0.8 * Math.min(1, s.t / 0.3); if (s.t <= 0) { scene.remove(s.m); s.m.material.dispose(); streams.splice(i, 1); } }
  }
  return { errand: (n, kind) => { const W = init(n); if (W.plan.length) return false; return planErrand(n, kind); }, update, reset, tick, findPath, buildGrid, busy, placed, posts, picking };
}
