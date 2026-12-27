// Klaarzetten (the warehouse, part 2, 2026-12-26): every client's order is a pallet of its own. A Naknik collects its blue bags,
// wraps the pallet, wheels it to the dock and stacks it there with the client's name on top; when the Kaasland Koerier comes
// (js/goederen.js, 16:00 - 18:30) the pallets go on the truck one by one. In the shed, before De Hal, they are wrapped where they stand,
// by the roller door.
// What can be packed: the blend on the shelves plus what the line has bagged so far today. A blend nobody has yet waits for the mix and
// goes out tonight, as every order did before. An order that could be packed and wasn't when the truck leaves is late: no freight money
// for it and the client trusts Eddy a little less for it (js/economy.js deliver). Never on a day Eddy was away: hours that pass while
// nobody looks (a raid, a jump of the clock) count as work done by the crew.
// Eddy says who goes first (econ.ensure().first, three at most): packed first, and served first at night when a blend runs short.
// state.orders = { day, list: [{ id, name, group, blend, kg, n (bags), got, st, at, lv }] }
//   st: open -> bouw (bags are coming) -> klaar (wrapped) -> rit (on its way to the truck) -> weg; or laat
//   at: 'b0'/'b1' a packing place in De Hal, 'd0'.. a place by the dock (or by the roller door in the shed), null: not on the floor
import { M } from './schaal.js';
import { SLOTS } from './goederen.js'; // the koerier's hours (the Wet Venstertijden moves them)

export const FIRST_MAX = 3, FREIGHT = 3 * M; // FREIGHT: what the joints pay for an order that is on the truck in time
const BAG = 25, OPEN = 8, PER_H = 0.7; // PER_H: orders a Naknik packs in an hour nobody looked at
const CW = 256, CH = 128, COLS = 4, ROWS = 8;

// deps: THREE, scene, state, econ, prod, lam, canvasTex, solid, hallAt, inHall(), hal(), hour(), naknik(), ready(), truck() -> the
//       koerier's job of today, addInteract, player, toast, beep, openList(), save()
export function createOrders(deps) {
  const { THREE, scene, state, econ, prod } = deps, [HX, HZ] = deps.hallAt;
  const blendName = (id) => (econ.BLENDS.find((b) => b.id === id) || { name: id }).name;
  const S = () => { const o = state.orders && typeof state.orders === 'object' ? state.orders : (state.orders = { day: 0, list: [] }); if (!Array.isArray(o.list)) o.list = []; return o; };
  const list = () => S().list, hall = () => deps.hal();
  const first = () => { const e = econ.ensure(); return Array.isArray(e.first) ? e.first : (e.first = []); };

  // ---- the places. h: where a Naknik stands
  const HALL_B = [8.9, 10.2].map((x) => ({ x: HX + x, z: HZ + 4.2, ry: 0, sx: HX + x, sz: HZ + 3.2 })), HALL_D = [7.4, 6.1, 8.7].map((x) => ({ x: HX + x, z: HZ + 6.3, ry: 0, sx: HX + x, sz: HZ + 5.3 })); // the packing in front, in sight; the finished stacks against the wall
  const SHED_D = [4, 3].map((i) => { const s = prod.SHED_SPOTS[i], a = prod.standAt(s); return { x: s.x, z: s.z, ry: s.ry, sx: a.x, sz: a.z, i }; });
  const place = (at) => (!at ? null : at[0] === 'b' ? HALL_B[+at[1]] : (hall() ? HALL_D : SHED_D)[+at[1]]);
  const levels = () => (hall() ? 3 : 2), docks = () => (hall() ? HALL_D : SHED_D).map((_, i) => 'd' + i);
  const on = (at) => list().filter((o) => o.at === at && o.st !== 'weg' && o.st !== 'laat').sort((a, b) => a.lv - b.lv);
  const floorOf = (o) => on(o.at).filter((q) => q.st !== 'rit' || q === o).indexOf(o);
  const isTop = (o) => { const s = on(o.at).filter((q) => q.st !== 'rit'); return s[s.length - 1] === o; };
  const freeDock = () => docks().map((d) => [d, on(d).length + [...jobs.values()].filter((j) => j.to === d).length]).filter(([, n]) => n < levels()).sort((a, b) => a[1] - b[1]).map(([d]) => d)[0] || null;
  const put = (o, at) => { o.at = at; const s = on(at).filter((q) => q !== o); o.lv = s.length ? s[s.length - 1].lv + 1 : 0; dirty = true; };

  // ---- the day's list
  const rank = (o) => { const i = first().indexOf(o.id); return i < 0 ? 9 : i; };
  const bagsFor = (kg) => Math.max(1, Math.min(8, Math.ceil(kg / BAG - 0.01)));
  function sync() { // clients come and go while the day runs; an order somebody has started on stays as it is
    const s = S(), day = econ.ensure().day; if (s.day !== day) { s.day = day; s.list = []; jobs.clear(); }
    if (!deps.ready() || !state.table) { s.list = s.list.filter((o) => o.st !== 'open'); return; }
    const now = econ.orders(), by = new Map(now.map((c) => [c.id, c]));
    s.list = s.list.filter((o) => o.st !== 'open' || by.has(o.id));
    for (const c of now) { const o = s.list.find((q) => q.id === c.id); if (!o) s.list.push({ ...c, n: bagsFor(c.kg), got: 0, st: 'open', at: null, lv: 0 }); else if (o.st === 'open') Object.assign(o, c, { n: bagsFor(c.kg) }); }
    s.list.sort((a, b) => rank(a) - rank(b)); dirty = true;
  }
  // kilos per blend that are there to pack: the shelves, and the share of tonight's mix that has gone through the line by now
  function there() {
    const e = econ.ensure(), out = {}; for (const id of Object.keys(e.blends || {})) out[id] = Math.floor(econ.blendOf(id).kg);
    const T = prod.target(), p = prod.state(), k = T > 0 ? Math.min(1, Math.max((p.out || 0) / T, (deps.hour() - OPEN) / 9)) : 0; let kg = Math.max(0, T * k);
    if (deps.naknik() > 0) for (const [b, n] of econ.mixSeq(econ.dayKg())) { const t = Math.min(n, kg); kg -= t; if (t > 0) out[b.id] = (out[b.id] || 0) + t; }
    return out;
  }
  const planned = () => new Set(deps.naknik() > 0 ? econ.mixPlan(econ.dayKg()).filter(([, kg]) => kg > 0).map(([b]) => b.id) : []);
  function can() { // ids of the orders there is blend for now, in the order they will be packed
    const T = there(), L = list(), out = new Set();
    for (const o of L) if (o.st !== 'open' && o.st !== 'laat') { T[o.blend] = (T[o.blend] || 0) - o.kg; out.add(o.id); }
    for (const o of L) if (o.st === 'open' && (T[o.blend] || 0) >= o.kg) { T[o.blend] -= o.kg; out.add(o.id); }
    return out;
  }
  let canNow = new Set();
  const over = () => { const j = deps.truck(); return !!(j && j.st === 'done') || deps.hour() >= SLOTS.out[1]; };
  const wanted = (o) => { const j = deps.truck(); return canNow.has(o.id) && !(j && j.st === 'here' && j.ids && !j.ids.includes(o.id)); }; // the truck is here: only what was promised to it
  const ready = () => list().filter((o) => o.st === 'klaar');
  function taken() { // bags off the shelves per blend: on a pallet, under a Naknik's hands or gone with the truck
    const t = {}; if (S().day !== econ.ensure().day) return t; for (const o of list()) if (o.got > 0 && o.st !== 'open') t[o.blend] = (t[o.blend] || 0) + o.got;
    for (const j of jobs.values()) if (j.has) t[j.o.blend] = (t[j.o.blend] || 0) + j.lot; return t;
  }

  // ---- the Naknikim (js/naknikwork.js pickers): one errand at a time
  const jobs = new Map(); let seq = 0; // work record -> { o, kind, lot, has, to }
  const live = () => { for (const [w, j] of jobs) if (w.job !== j || !w.plan.length) jobs.delete(w); };
  const coming = (o) => [...jobs.values()].filter((j) => j.o === o && j.kind === 'pick').reduce((a, j) => a + j.lot, 0);
  const st = (P, o, extra) => ({ key: `or${++seq}`, x: P.sx, z: P.sz, fx: P.x, fz: P.z, q: true, h: 'mid', ...extra });
  function stage(o, d) { // a wrapped pallet from the packing place to the dock
    const A = place(o.at), B = HALL_D[+d[1]], j = { o, kind: 'stage', lot: 0, to: d };
    return { j, steps: [[st(A, o, { grab: true, carry: 'jackB', fast: true, canGrab: () => o.st === 'klaar' && o.at && o.at[0] === 'b', onGrab: () => { prod.setHaul(null, Array(o.n).fill(o.blend)); j.from = o.at; o.at = null; dirty = true; return null; }, onLost: () => { put(o, on(j.from).length ? d : j.from); } }), 'grab'], [st(B, o, { onDrop: () => { j.to = null; put(o, d); } }), 'drop']] };
  }
  function job() {
    live(); if (!deps.ready() || over() || deps.hour() < OPEN) return null;
    const L = list(), H = hall();
    if (H) for (const o of L) if (o.st === 'klaar' && o.at && o.at[0] === 'b' && ![...jobs.values()].some((j) => j.o === o)) { const d = freeDock(); if (d) return stage(o, d); }
    for (const o of L) if (o.st === 'bouw' && o.got >= o.n && o.at && ![...jobs.values()].some((j) => j.o === o)) {
      const j = { o, kind: 'wrap', lot: 0 }; return { j, steps: [[st(place(o.at), o, { dur: 3.6, onWork: (k) => { o.wr = k; }, onDone: () => wrapped(o) }), 'wrap']] };
    }
    const short = L.filter((q) => q.st === 'bouw' && q.at && q.got + coming(q) < q.n); let o = short.find((q) => !coming(q));
    if (!o) {
      const spot = H ? ['b0', 'b1'].find((b) => !on(b).length) : docks().filter((d) => on(d).length < levels() && !on(d).some((q) => q.st === 'bouw')).sort((a, b) => on(a).length - on(b).length)[0];
      o = spot && L.find((q) => q.st === 'open' && wanted(q)); if (o) { o.st = 'bouw'; o.got = 0; o.wr = 0; put(o, spot); } else o = short[0]; if (!o) return null;
    }
    const src = prod.bagSource(o.blend), j = { o, kind: 'pick', lot: Math.min(4, o.n - o.got - coming(o)) }; if (!src) return null;
    return { j, steps: [[{ ...src, key: `or${++seq}`, q: true, h: 'mid', grab: true, carry: 'karB', fast: true, onGrab: () => { j.has = true; prod.setCart(j.lot, o.blend); return 0x2a5aa8; }, onLost: () => { j.has = false; } }, 'grab'],
      [st(place(o.at), o, { onDrop: () => { j.has = false; if (o.st === 'bouw') o.got = Math.min(o.n, o.got + j.lot); j.lot = 0; dirty = true; } }), 'drop']] };
  }
  const start = (W, r) => { jobs.set(W, r.j); W.job = r.j; };
  function wrapped(o) { if (o.st !== 'bouw') return; o.got = o.n; o.wr = 1; o.st = 'klaar'; dirty = true; tell(o); }
  function tell(o) { // once, the first time Eddy is around to see it
    const s = S(), P = place(o.at); if (s.told || !P || Math.hypot(P.x - deps.player.position.x, P.z - deps.player.position.z) > 14) return; s.told = 1;
    deps.toast('DE EERSTE ORDER STAAT KLAAR', `Every order is a pallet of its own now, this one is for ${o.name}. The koerier takes them along from 16:00. Who goes first, you say on the PC: Dagrapport.`, 7);
  }
  // how many of the crew the orders can use now
  const work = () => { if (!deps.ready() || over() || deps.hour() < OPEN) return 0; const b = list().filter((o) => o.st === 'bouw' || (o.st === 'open' && wanted(o)) || (o.st === 'klaar' && o.at && o.at[0] === 'b')).length; return Math.min(4, b); };

  // ---- the koerier (js/goederen.js)
  const forTruck = () => { sync(); canNow = can(); return list().filter((o) => canNow.has(o.id)); }; // what he will take when he comes now
  const loads = () => ready().filter((o) => o.at && isTop(o)).map((o) => { const P = place(o.at); return { key: `orP${o.id}`, x: P.sx, z: P.sz, fx: P.x, fz: P.z, o }; });
  const grab = (o) => { o.st = 'rit'; prod.setHaul(null, Array(o.n).fill(o.blend)); dirty = true; };
  const lost = (o) => { if (o.st === 'rit') { o.st = 'klaar'; dirty = true; } };
  const loaded = (o) => { o.st = 'weg'; o.at = null; dirty = true; };
  function loadSome(ids, n, force) { // Eddy carries them himself: the wrapped ones; force: at night, or without a crew, he packs as he goes
    const L = list().filter((o) => ids.includes(o.id) && (o.st === 'klaar' || (force && (o.st === 'open' || o.st === 'bouw')))).sort((a, b) => (a.st === 'klaar' ? 0 : 1) - (b.st === 'klaar' ? 0 : 1) || (isTop(b) ? 1 : 0) - (isTop(a) ? 1 : 0)).slice(0, n);
    for (const o of L) { o.got = o.n; loaded(o); } return L.length;
  }
  function leave(ids) { // he drives off: what is wrapped goes along, the rest is late. -> { ok, late: [names] }
    let ok = 0; const late = [];
    for (const o of list()) { if (!ids.includes(o.id)) continue; if (o.st === 'klaar' || o.st === 'rit') loaded(o); if (o.st === 'weg') ok++; else { o.st = 'laat'; o.at = null; late.push(o.name); } }
    jobs.clear(); dirty = true; return { ok, late };
  }
  const wasLate = (id) => S().day === econ.ensure().day && list().some((o) => o.id === id && o.st === 'laat');

  // hours nobody saw (a raid, another town's clock, waiting for dark): the crew packed on
  let lastH = -1, lastDay = -1, credit = 0;
  function unseen(h) {
    const day = econ.ensure().day; if (day !== lastDay || lastH < 0 || h < lastH) { const fresh = lastDay !== day && list().every((o) => o.st === 'open'); lastDay = day; credit = 0; lastH = fresh && h > OPEN + 0.5 ? OPEN : h; if (lastH === h) return; } // (a day that is already hours old: they have been at it)
    const from = lastH; lastH = h; if (h - from < 0.12 || !deps.naknik()) return;
    credit += Math.max(0, Math.min(h, SLOTS.out[1]) - Math.max(from, OPEN)) * Math.min(4, deps.naknik()) * PER_H; const c0 = can();
    for (const o of list()) { if (credit < 1) break; if (o.st !== 'bouw' && !(o.st === 'open' && c0.has(o.id))) continue; credit--; o.st = 'bouw'; wrapped(o); const d = o.at && o.at[0] === 'd' ? null : freeDock(); if (d) put(o, d); else if (!o.at || o.at[0] === 'b') o.at = null; }
  }

  const settle = () => { for (const o of list()) if (o.st === 'klaar' && !o.at && ![...jobs.values()].some((j) => j.o === o)) { const d = freeDock(); if (!d) return; put(o, d); } }; // wrapped, but the dock was full: it stands there as soon as there is room

  // ---- Eddy helps: a bag a press at the packing place, and the last press wraps it
  let pressAt = 0;
  const near = () => { const p = deps.player.position; return list().filter((o) => o.st === 'bouw' && o.at).map((o) => [o, Math.hypot(place(o.at).sx - p.x, place(o.at).sz - p.z)]).sort((a, b) => a[1] - b[1])[0]; };
  const helpAt = () => { const n = near(); if (n && n[1] < 2.2) return n[0]; return null; };
  function help() {
    const now = performance.now(), o = helpAt(); if (!o || now - pressAt < 450) return; pressAt = now;
    if (o.got + coming(o) < o.n) { o.got++; deps.beep(300, 0.06, 'square', 0.04); } else if (o.got >= o.n) { wrapped(o); deps.beep(523, 0.12, 'triangle', 0.05); if (hall()) { const d = freeDock(); if (d && ![...jobs.values()].some((j) => j.o === o)) put(o, d); } deps.toast('KLAAR', `The pallet for ${o.name} is wrapped.`, 2); }
    dirty = true;
  }
  const far = new THREE.Vector3(0, -99, 0), here = () => deps.ready() && (!hall() || deps.inHall()) && list().length > 0, v = new THREE.Vector3();
  deps.addInteract({ pos: () => { const o = here() && helpAt(); if (!o) return far; const P = place(o.at); return v.set(P.sx, 0, P.sz); }, r: 1.7, enabled: () => here() && !!helpAt(),
    label: () => { const o = helpAt(); return !o ? '' : o.got >= o.n ? `Wrap the pallet for ${o.name}` : `${o.name} · put a bag on (${o.got} of ${o.n})`; }, act: help });
  const vb = new THREE.Vector3();
  deps.addInteract({ pos: () => { if (!here()) return far; const P = hall() ? HALL_D[0] : SHED_D[0]; return vb.set(P.sx - (hall() ? 0 : 0.3), 0, P.sz - (hall() ? 0.2 : 0)); }, r: 1.6, enabled: () => here() && !helpAt() && (hall() || list().some((o) => o.at)), label: () => `Orders · ${sum()}`, act: () => deps.openList() });

  // ---- what the player reads
  const NOTE = { klaar: 'ready', rit: 'being loaded', weg: 'on the truck', laat: 'LATE' };
  function status(o, plan = planned()) {
    if (o.st === 'bouw') return o.got >= o.n ? (deps.naknik() ? 'being wrapped' : 'to wrap') : `packing, ${o.got} of ${o.n} bags`;
    if (NOTE[o.st]) return NOTE[o.st];
    if (canNow.has(o.id)) return 'to pack'; return plan.has(o.blend) ? 'waits for the mix' : `no ${blendName(o.blend)}`;
  }
  const count = () => { const L = list(); return { all: L.length, done: L.filter((o) => ['klaar', 'rit', 'weg'].includes(o.st)).length, late: L.filter((o) => o.st === 'laat').length }; };
  const sum = () => { const c = count(); return `${c.done} of ${c.all} ready${c.late ? `, ${c.late} late` : ''}`; };
  function html() {
    if (!deps.ready() || !state.table) return ''; sync(); canNow = can(); const L = list(); if (!L.length) return ''; const F = first(), plan = planned();
    const col = (o) => (o.st === 'laat' ? '#a00' : ['klaar', 'rit', 'weg'].includes(o.st) ? '#070' : o.st === 'open' && !canNow.has(o.id) ? (plan.has(o.blend) ? '#777' : '#b06000') : '#1a3f86');
    return `<div class="well" style="margin-bottom:8px"><b>Today's orders</b> · ${sum()}<br><small>The koerier takes the wrapped pallets between 16:00 and 18:30. What waits for the mix goes out tonight. Put up to ${FIRST_MAX} clients first: they are packed first, and served first when a blend runs short.</small>
      <table class="list" style="margin-top:4px"><tr><th>Client</th><th>Order</th><th>Pallet</th><th></th></tr>${L.map((o) => `<tr><td>${F.includes(o.id) ? '★ ' : ''}<b>${o.name}</b></td><td>${o.kg} kg ${blendName(o.blend)}</td><td style="color:${col(o)}">${status(o, plan)}</td><td><button class="b95" data-first="${o.id}"${!F.includes(o.id) && F.length >= FIRST_MAX ? ' disabled' : ''}>${F.includes(o.id) ? 'Not first' : 'First'}</button></td></tr>`).join('')}</table></div>`;
  }
  function toggle(id) { const F = first(), i = F.indexOf(id); if (i >= 0) F.splice(i, 1); else if (F.length < FIRST_MAX) F.push(id); sync(); if (deps.save) deps.save(); }
  const bind = (body, rerender) => body.querySelectorAll('[data-first]').forEach((b) => { b.onclick = () => { toggle(b.dataset.first); rerender(); }; });

  // ---- the pallets you see, and the paper with the client's name on each
  const cv = document.createElement('canvas'); cv.width = CW * COLS; cv.height = CH * ROWS; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const slipMat = deps.lam({ map: tex }), slips = [], show = []; let slipSig = '', dirty = true;
  const slipGeo = (i) => { if (slips[i]) return slips[i]; const g = new THREE.PlaneGeometry(0.92, 0.46), u = g.attributes.uv, cx = i % COLS, cy = Math.floor(i / COLS); for (let k = 0; k < u.count; k++) u.setXY(k, (cx + u.getX(k)) / COLS, 1 - (cy + 1 - u.getY(k)) / ROWS); g.rotateX(-Math.PI / 2); return (slips[i] = g); };
  function drawSlips(L) {
    const sg = L.map((o) => o.id + o.kg + o.blend + rank(o)).join(); if (sg === slipSig) return; slipSig = sg; const g = cv.getContext('2d');
    L.slice(0, COLS * ROWS).forEach((o, i) => { const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH, F = rank(o) < 9; g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip(); g.fillStyle = F ? '#ffe08a' : '#fbf7ea'; g.fillRect(x, y, CW, CH); g.fillStyle = '#1a3f86'; g.fillRect(x, y, CW, 14);
      g.fillStyle = '#1a1a1a'; g.textAlign = 'center'; const nm = o.name.replace(/\s*\(.*\)/, ''), w = nm.split(' '); let a = nm, b = ''; if (nm.length > 14) { let k = 1, best = 99; for (let q = 1; q < w.length; q++) { const d = Math.abs(w.slice(0, q).join(' ').length - w.slice(q).join(' ').length); if (d < best) { best = d; k = q; } } a = w.slice(0, k).join(' '); b = w.slice(k).join(' '); }
      g.font = '900 33px Arial'; g.fillText(a, x + CW / 2, y + (b ? 48 : 62), CW - 14); if (b) g.fillText(b, x + CW / 2, y + 82, CW - 14); g.font = '700 25px Arial'; g.fillStyle = '#7a3a10'; g.fillText(`${F ? '★ ' : ''}${o.kg} kg ${blendName(o.blend)}`, x + CW / 2, y + 116, CW - 14); g.restore(); });
    tex.needsUpdate = true;
  }
  const sols = [...HALL_B, ...HALL_D].map((p) => { const s = deps.solid(p.x - 0.6, p.x + 0.6, p.z - 0.5, p.z + 0.5); s.off = true; return s; });
  const heights = (n) => 0.16 + Math.ceil(n / 4) * 0.182;
  function draw() {
    const L = list(), H = hall(), seen = S().day === econ.ensure().day; drawSlips(L);
    L.forEach((o, i) => {
      let q = show[i]; const vis = seen && !!o.at && (o.st === 'bouw' || o.st === 'klaar') && (H || o.got > 0 || o.st === 'klaar'); if (!q && !vis) return;
      if (!q) { const g = new THREE.Group(); g.visible = false; scene.add(g); q = show[i] = { g, m: prod.palletMesh(), w: prod.wrapMesh(), s: new THREE.Mesh(slipGeo(i % (COLS * ROWS)), slipMat) }; g.add(q.m, q.w, q.s); }
      q.g.visible = vis; if (!vis) return; const P = place(o.at), k = floorOf(o), under = on(o.at).filter((x) => x.st !== 'rit').slice(0, Math.max(0, k)), y = under.reduce((a, x) => a + heights(x.n), 0), top = Math.ceil(o.got / 4) * 0.182;
      q.g.position.set(P.x, y, P.z); q.g.rotation.y = P.ry; q.m.geometry = prod.loadGeo(o.got ? { bags: Array(o.got).fill(o.blend) } : null, P.ry);
      const wr = o.st === 'klaar' ? 1 : o.wr || 0; q.w.visible = wr > 0.03; q.w.scale.set(1, Math.max(0.05, wr * (top + 0.03) / 0.4), 1); q.w.position.y = 0.15 + wr * (top + 0.03) / 2; q.w.rotation.y = -P.ry;
      q.s.visible = isTop(o); q.s.position.y = 0.15 + top + 0.035; q.s.rotation.y = -P.ry;
    });
    for (let i = L.length; i < show.length; i++) if (show[i]) show[i].g.visible = false;
    [...HALL_B.map((_, i) => 'b' + i), ...HALL_D.map((_, i) => 'd' + i)].forEach((at, i) => { sols[i].off = !(H && seen && on(at).length); });
  }
  const shedHeld = () => (hall() || S().day !== econ.ensure().day ? [] : SHED_D.filter((p, i) => on('d' + i).length).map((p) => p.i)); // pallet places of the shed an order stands on: no stock there

  let slow = 0;
  function update(dt) {
    slow -= dt; const h = deps.hour(); if (S().day !== econ.ensure().day || h - lastH > 0.12 || slow <= 0) { slow = 1.5; sync(); live(); unseen(h); settle(); canNow = can(); }
    lastH = Math.max(lastH, h); for (const j of jobs.values()) if (j.kind === 'wrap') dirty = true;
    if (dirty) { dirty = false; draw(); }
  }
  // a reload: nobody is on his way any more
  for (const o of list()) { if (o.st === 'rit') o.st = 'klaar'; if (o.st === 'klaar' && !o.at) o.lv = 0; }
  return { update, job, start, work, forTruck, loads, grab, lost, loaded, loadSome, leave, wasLate, taken, shedHeld, html, bind, count, sum, status, ready, toggle, list, HALL_B, HALL_D, place, can: () => canNow };
}
