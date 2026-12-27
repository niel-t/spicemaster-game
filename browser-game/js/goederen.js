import { K, M } from './schaal.js';
import { PLACE_KG } from './economy.js';
import { FREIGHT } from './orders.js';
import { makeBoxTruck } from './truck.js'; // (2026-12-06) the box truck is shared with the jar truck (js/potjes.js) // (2026-12-06) bulk trade: kilos x K, fixed money x M
// Goederenverkeer (Tristan 2026-11-27): now that the day has hours, goods come and go in timeslots.
//   INKOMEND  09:00 - 11:30  the Groothandel's truck with the spice orders that are due today. The kilos are on the
//                            truck until it is unloaded: only then are they on the shelves (js/economy.js dockIn/receive).
//   UITGAAND  16:00 - 18:30  Kaasland Koerier collects the blends for the joints.
// The Naknikim do the work once their shift has started (08:00): the more of them, the quicker. Eddy can lend a hand
// (E at the truck), and with nobody on the payroll he does all of it. A truck that stands there until the end of its
// slot costs wachtgeld. And some nights the driver is early: the phone rings at 05:30, the truck is at the door, the
// Naknikim are still in bed, and Eddy does it himself in his pyjamas for a night bonus, or lets it ring and pays.
// Until De Hal is built the trucks stop in front of the shed; after that they back up to the hall's dock door and the
// shed's roller door is bricked up to an ordinary door (js/main.js shedFront).
// (late-game playtest 2026-12-26) the load is real pallets now, PLACE_KG each: a truck only empties or fills when somebody carries one across
// (it used to run on a timer, under 25 seconds, whether anybody walked or not), every pallet inside is on the shelves at once, and the
// koerier takes the clients' own pallets, one an order (js/orders.js), instead of 240 kg at most.
// state.goed = { day, in: job | null, out: job | null, lastNight }, job = { st: 'due' | 'here' | 'done', prog, kg, night, n (pallets), d (of those, carried across), ids (out: the orders he takes, js/orders.js) }

export const SLOTS = { in: [9, 11.5], out: [16, 18.5], night: [5.5, 7.5] };
const WACHTGELD = 30 * M, NACHT = 40 * M, STEPS = 6, TRIPS = 12; // TRIPS: the most pallets a truck carries; a bigger load goes on fuller ones

// deps: THREE, scene, player, state, econ, klok, kit, lam, signTex, solid, addInteract, toast, beep, addMoney, dialogue, phone(),
//       naknik() -> how many are employed, hal() -> De Hal is built, inHall() -> Eddy is in it, front: { x, z }, dock: { x, z },
//       ready() (free play, tutorial done), busy(), save(), setHour(h), fmt(h) -> 'HH:MM'
export function createGoederen(deps) {
  const { THREE, scene, player, state, econ } = deps;
  const G = () => { const g = state.goed && typeof state.goed === 'object' ? state.goed : (state.goed = {}); if (g.in === undefined) g.in = null; if (g.out === undefined) g.out = null; return g; };
  const KIND = { in: { nm: 'INKOMEND', verb: 'lossen', who: 'Groothandel Peper & Zn', col: 0xe8862c, bg: '#e8862c', fg: '#ffffff' }, out: { nm: 'UITGAAND', verb: 'laden', who: 'Kaasland Koerier', col: 0x14499a, bg: '#14499a', fg: '#ffd23a' } };
  const blendKg = () => Object.values(econ.ensure().blends || {}).reduce((a, b) => a + ((b && b.kg) || 0), 0);
  const dockKg = () => (econ.dockIn ? econ.dockIn().reduce((a, o) => a + o.kg, 0) : 0);

  // ---- the trucks: a 7.5-tonne box truck with a tail lift (in front of the shed), or its back in the hall's dock door.
  // Built to be looked at from behind and above (Tristan 2026-11-27: glass, wheels, depth in the cargo area): the box is
  // hollow, with a plywood-lined bay, lashing rails, a strip light and freight deep inside under a rolled-up shutter.
  // ---- the trucks: the shared 7.5-tonne box truck (js/truck.js) in the two firms' liveries
  const LIVERY = {
    in: { logo: 'peper', freight: 'vats', line: 'specerijen · groot en klein', rear: 'PEPER & ZN', plate: 'BX-PP-88', web: 'www.peperenzn.kl', phone: '020 - 744 37 37', addr: 'Komijnkade 12, Kaasland', hoe: '0800-PEPERZN', eco: 'Rijdt op', eco2: 'frituurvet' },
    out: { logo: 'koerier', freight: 'bags', line: 'vandaag besteld, vandaag geladen', rear: 'KAASLAND KOERIER', plate: 'KK-01-RR', web: 'www.kaaslandkoerier.kl', phone: '088 - KOERIER', addr: 'Distributiecentrum Schiptagat', hoe: '0800-KOERIER', eco: '100% groene', eco2: 'kilometers*' },
  };
  function truck(kind) {
    const t = makeBoxTruck({ THREE, kit: deps.kit, signTex: deps.signTex, lam: deps.lam || ((o) => new THREE.MeshLambertMaterial(o)), canvasTex: deps.canvasTex }, { ...KIND[kind], ...LIVERY[kind] });
    t.g.visible = false; scene.add(t.g);
    return { g: t.g, load: t.load, sol: Object.assign(deps.solid(0, 0, 0, 0), { off: true }) };
  }
  const T = { in: truck('in'), out: truck('out') };
  const site = () => (deps.hal() ? { hall: true, x: deps.dock.x, z: deps.dock.z } : { hall: false, x: deps.front.x, z: deps.front.z });
  function show(kind, on) {
    const t = T[kind], s = site(); t.g.visible = on; t.sol.off = !on; if (!on) return;
    if (s.hall) { t.g.position.set(s.x + 4.6, 0, s.z); t.g.rotation.y = 0; Object.assign(t.sol, { minx: s.x + 0.6, maxx: s.x + 8.6, minz: s.z - 1.3, maxz: s.z + 1.3 }); } // backed up to the dock door, nose east
    else { t.g.position.set(s.x, 0, s.z); t.g.rotation.y = 0; Object.assign(t.sol, { minx: s.x - 3.6, maxx: s.x + 3.8, minz: s.z - 1.25, maxz: s.z + 1.25 }); }
  }
  const spot = () => { const s = site(); return s.hall ? new THREE.Vector3(s.x - 2.0, 0, s.z) : new THREE.Vector3(s.x - 4.6, 0, s.z - 1.9); }; // where Eddy stands to help
  const far = new THREE.Vector3(0, -99, 0);
  let lastHand = 0, active = null;
  const here = (k) => { const j = G()[k]; return j && j.st === 'here' ? j : null; };
  const cur = () => (here('in') ? 'in' : here('out') ? 'out' : null);
  deps.addInteract({ pos: () => (cur() && (!site().hall || deps.inHall()) ? spot() : far), r: 2.4, enabled: () => !!cur() && !deps.busy() && (!site().hall || deps.inHall()),
    label: () => { const k = cur(), j = G()[k]; return `${KIND[k].who} · ${KIND[k].verb} (${j.d | 0} of ${count(j)} pallets)`; },
    act: () => { const k = cur(), j = G()[k], now = performance.now(); if (now - lastHand < 650) return; lastHand = now; j.hand = (j.hand | 0) + 1; carried(k, Math.max(1, Math.round(count(j) / STEPS)), true); deps.beep(k === 'in' ? 300 : 360, 0.07, 'square', 0.04); } });

  function arrive(k, night) {
    const j = G()[k]; j.st = 'here'; j.prog = 0; j.d = 0; j.n = 0; if (k === 'out') { const L = O().forTruck(); j.ids = L.map((o) => o.id); j.n = L.length; j.d = L.filter((o) => o.st === 'weg').length; j.kg = L.reduce((a, o) => a + o.kg, 0); if (!j.n) { j.ids = null; j.st = night ? 'due' : 'done'; return; } } count(j); fly.clear(); j.night = !!night; show(k, true); active = k;
    const n = deps.naknik(), slot = night ? SLOTS.night : SLOTS[k], where = site().hall ? 'at the dock of De Hal' : 'in front of the shed';
    if (!night && !site().hall && deps.openDoor) deps.openDoor(); // the Naknikim wheel the pallets in and out through the roller door
    if (!night) deps.toast(KIND[k].nm, `${KIND[k].who} is ${where} until ${deps.fmt(slot[1])}: ${count(j)} pallet${count(j) > 1 ? 's' : ''}, ${Math.round(j.kg)} kg to ${k === 'in' ? 'unload' : 'load'}. ${n ? `The Naknikim are on it${n > 1 ? '' : ', slowly: there is only one'}. Lend a hand at the truck if you like.` : 'Nobody on the payroll: do it yourself at the truck.'}`, 6);
    deps.beep(196, 0.25, 'sawtooth', 0.04);
  }
  // ---- pallets: how many this load is, who is on his way with one, and one that arrives
  const fly = new Map(); // a Naknik with a pallet -> when he took it
  const count = (j) => j.n || (j.n = Math.max(1, Math.min(TRIPS, Math.ceil(j.kg / PLACE_KG - 0.01))));
  const riding = () => { const t = performance.now(); for (const [w, at] of fly) if (t - at > 60000) fly.delete(w); return fly.size; };
  const O = () => deps.orders();
  const left = (j) => count(j) - (j.d | 0) - riding();
  function carried(k, n, byEddy) {
    const j = G()[k]; if (!j || j.st !== 'here') return; if (k === 'out' && byEddy && !(n = O().loadSome(j.ids || [], n, j.night || !deps.naknik()))) return deps.toast('NOG NIETS KLAAR', 'No pallet is wrapped yet. Put bags on the pallet at the packing place, that helps.', 2.5); j.d = Math.min(count(j), (j.d | 0) + n); j.prog = j.d / j.n;
    if (k === 'in' && econ.receive && j.d < j.n) { j.got = (j.got || 0) + econ.receive(j.kg / j.n * n); if (deps.shelf) deps.shelf(); }
    if (j.d >= j.n) finish(k, byEddy);
  }
  function finish(k, byEddy) {
    const j = G()[k], K = KIND[k]; j.st = 'done'; let bonus = 0, got = 0;
    if (k === 'in') got = (j.got || 0) + (econ.receive ? econ.receive() : 0); j.prog = 1; j.d = count(j); fly.clear();
    if (j.night) bonus += NACHT; else if (j.hand >= 3) bonus += 10 * M; // the driver tips a man who carries his own vaten
    let gone = null; if (k === 'out') { gone = O().leave(j.ids || []); bonus += gone.ok * FREIGHT; } // on time: the joints pay the freight, an order at a time
    if (bonus) deps.addMoney(bonus);
    deps.toast(k === 'in' ? 'GELOST' : 'GELADEN', k === 'in' ? `${Math.round(got || j.kg)} kg on the shelves.${bonus ? ` +W ${bonus}${j.night ? ' night bonus' : ' from the driver'}.` : ''}` : `${gone.ok} order${gone.ok === 1 ? '' : 's'} on the way to the clients.${bonus ? ` +W ${bonus}${j.night ? ' with the night bonus' : ' freight'}.` : ''}${gone.late.length ? ` Not packed in time: ${gone.late.slice(0, 3).join(', ')}${gone.late.length > 3 ? ` and ${gone.late.length - 3} more` : ''}. They get it late tonight.` : ''}`, gone && gone.late.length ? 6.5 : 4.5);
    deps.beep(523, 0.12, 'triangle', 0.05); setTimeout(() => deps.beep(784, 0.2, 'triangle', 0.05), 140);
    leaveAt = 2.5; leaving = k; deps.save();
  }
  let leaving = null, leaveAt = 0;
  function timeout(k) {
    const j = G()[k], K = KIND[k];
    if (j.night) { j.night = false; j.st = 'due'; j.prog = 0; j.kg -= j.got || 0; j.got = 0; j.d = j.n = 0; j.ids = null; if (j.kg < 1) { j.st = 'done'; show(k, false); return; } show(k, false); deps.addMoney(-WACHTGELD); deps.toast('TE LAAT', `${K.who} has gone. He is back at ${deps.fmt(SLOTS[k][0])}, and he charges the second trip: −W ${WACHTGELD}.`, 5); deps.save(); return; }
    if (k === 'out' && !j.ids) { j.ids = O().forTruck().map((o) => o.id); j.n = j.ids.length; if (!j.n) { j.st = 'done'; show(k, false); return; } } // the clock jumped past him
    if (deps.naknik() > 0) { finish(k, false); return; } // the crew was there all slot: a clock that jumped past it (waiting for dark, a raid) is no reason for wachtgeld (playtest 2026-11-28)
    j.st = 'done'; show(k, false); deps.addMoney(-WACHTGELD);
    if (k === 'in') { const got = econ.receive ? econ.receive() : 0; deps.toast('WACHTGELD', `Nobody came out. The driver stacked ${Math.round(got || j.kg)} kg on the pavement himself and wrote a bill: −W ${WACHTGELD}.`, 5); }
    else { O().leave(j.ids || O().forTruck().map((o) => o.id)); deps.toast('WACHTGELD', `The koerier waited until ${deps.fmt(SLOTS.out[1])} and left empty. The joints get their blend late tonight: −W ${WACHTGELD}.`, 5); }
    deps.save();
  }

  // ---- a new market day: what is due, and whether the driver is early tonight
  function onDay(day) {
    const g = G(); g.day = day; for (const k of ['in', 'out']) show(k, false); leaving = null;
    if (!deps.ready()) { g.in = g.out = null; if (econ.receive) econ.receive(); return; }
    const kin = dockKg(), kout = deps.naknik() > 0 || blendKg() >= 5 ? econ.orders().reduce((a, o) => a + o.kg, 0) : 0; fly.clear();
    g.in = kin > 0 ? { st: 'due', prog: 0, kg: kin, night: false } : null;
    g.out = kout >= 5 ? { st: 'due', prog: 0, kg: kout, night: false } : null;
    const k = g.in ? 'in' : g.out ? 'out' : null;
    if (k && day > 7 && day - (g.lastNight || 0) >= 3 && (Math.random() < 0.3 || window.__goedNight)) { g.lastNight = day; nightCall(k); } // not in week one: a missed 05:30 call cost W 300 before anyone had said a day has hours (gameplay audit G7)
  }
  function nightCall(k) {
    const K = KIND[k], j = G()[k];
    deps.setHour(SLOTS.night[0]); arrive(k, true);
    const still = () => { const q = G()[k]; return q === j && q.st === 'here' && q.night; }; // (a call that comes through late is about nothing)
    const talk = () => still() && deps.dialogue([
      ['Chauffeur', k === 'in' ? `Meneer Eddy? ${K.who}. I am at your door with ${Math.round(j.kg)} kilo. Your men are not there. It is half past five, I know what time it is.` : `Kaasland Koerier. I am early, the ring was empty. You have ${Math.round(j.kg)} kilo for me or not?`],
      ['Eddy Jr.', 'It is the middle of the night.'],
      ['Chauffeur', `It is the start of my day. I wait until ${deps.fmt(SLOTS.night[1])}. After that I come back in my normal slot and you pay the second trip.`],
    ], () => deps.toast(K.nm + ' · 05:30', `The truck is ${site().hall ? 'at the dock of De Hal' : 'in front of the shed'} until ${deps.fmt(SLOTS.night[1])}. The Naknikim start at 08:00: do it yourself for a night bonus of W ${NACHT}, or go back to bed and pay W ${WACHTGELD}.`, 7));
    const missed = () => still() && deps.toast('GEMISTE OPROEP · 05:30', `${K.who} is ${site().hall ? 'at the dock' : 'at the door'} until ${deps.fmt(SLOTS.night[1])}. Night bonus W ${NACHT} if you ${K.verb === 'lossen' ? 'unload' : 'load'} it yourself.`, 6);
    const ph = deps.phone && deps.phone();
    if (!(ph && ph.ringWith && ph.ringWith('truck', { name: `Chauffeur · ${K.who}`, img: null, talk, missed }))) setTimeout(talk, 900);
  }
  function update(dt) {
    const g = G(); if (!deps.ready()) return;
    if (leaving) { if ((leaveAt -= dt) <= 0) { show(leaving, false); leaving = null; } }
    const h = deps.klok.hour(), n = deps.naknik();
    for (const k of ['in', 'out']) {
      const j = g[k]; if (!j) continue; const t = T[k];
      if (j.st === 'here' && k === 'out' && !j.ids) j.st = 'due'; // a save from before the orders had pallets of their own
      if (j.st === 'due' && h >= SLOTS[k][0] && h < SLOTS[k][1]) arrive(k, false);
      else if (j.st === 'due' && h >= SLOTS[k][1]) timeout(k); // Eddy was away all through the slot
      if (j.st !== 'here') continue;
      if (!t.g.visible) show(k, true); // (after a reload)
      showLoad(k, j, t);
      if (h >= (j.night ? SLOTS.night[1] : SLOTS[k][1])) timeout(k);
    }
  }
  // ---- the Naknikim do it in plain sight (Tristan 2026-11-27): a hand pallet truck from the tail lift to the racking, or a
  // wrapped pallet of blue bags from the UIT places onto the lift. js/naknikwork.js runs it as an 'l-truck' errand.
  const take = (j) => ({ canGrab: () => j.st === 'here' && left(j) > 0, onLost: (W) => fly.delete(W) });
  // Where a Naknik stands with the pallet truck: right behind one of the two pallets that are out (his forks reach 0.92 m), so what he takes
  // is the pallet that was there. Two stands, each with a second place in the queue: `q` waits a step back until the first is gone.
  function liftStands() {
    const s = site(), S2 = s.hall ? [-0.58, 0.58].map((dz) => ({ x: s.x - 2.12, z: s.z + dz, fx: s.x, fz: s.z + dz })) // inside the dock door
      : [-4.3, -5.8].map((dx) => ({ x: s.x + dx, z: s.z - 1.5, fx: s.x + dx, fz: s.z })); // on the pavement, north of the lift
    return [...S2, ...S2.map((p) => ({ ...p }))].map((p) => ({ ...p, q: true }));
  }
  // the pallets you see: two out (one per stand), two behind them. The next one rolls out two seconds after one is taken; a loaded one rolls in.
  const front = (i) => (site().hall ? 2 + (i % 2) : (i % 2) * 2), swap = [0, 0, 0, 0], moved = (i) => { swap[front(i)] = performance.now() + 2200; };
  function showLoad(k, j, t) {
    const a = front(0), b = front(1), order = [a, b, ...[0, 1, 2, 3].filter((x) => x !== a && x !== b)], now = performance.now();
    order.forEach((x, rank) => { const m = t.load[x]; if (m) m.visible = k === 'in' ? rank < left(j) && swap[x] < now : rank < 2 ? swap[x] > now : (j.d | 0) > rank - 2; });
  }
  function stations() {
    const k = cur(); if (!k || !deps.ready()) return [];
    const j = G()[k]; if (j.night || left(j) <= 0 || deps.klok.hour() < 8 || !deps.naknik()) return [];
    const s = site(), area = s.hall ? 'hall' : 'shed', inb = k === 'in', ids = () => (econ.dockIn ? econ.dockIn().map((o) => o.id) : []);
    const lift = liftStands().map((p, i) => ({ key: `truckL${i}`, kind: 'pallet', area, far: true, ...p, h: 'mid' }));
    if (!inb) { // a client's own pallet from the dock onto the lift: the top one of a stack
      const L = O().loads().filter((q) => (j.ids || []).includes(q.o.id)); if (!L.length) return [];
      return [...L.map((q) => ({ ...q, kind: 'pallet', area, far: true, h: 'mid', prod: 'truckA', carry: 'jackB', grab: true, canGrab: () => j.st === 'here' && q.o.st === 'klaar', onLost: (W) => { fly.delete(W); O().lost(q.o); }, onGrab: (W) => { O().grab(q.o); W.order = q.o; fly.set(W, performance.now()); return null; } })),
        ...lift.map((q, i) => ({ ...q, prod: 'truckB', onDrop: (m) => { const W = m.userData.work; if (!fly.delete(W)) return; if (W.order) O().loaded(W.order); W.order = null; moved(i); carried('out', 1); } }))];
    }
    const ends = (deps.haulSpots ? deps.haulSpots(k, s.hall) : []).map((p, i) => ({ key: `truckE${i}`, kind: 'pallet', area, far: true, ...p, h: 'mid' }));
    if (!lift.length || !ends.length) return [];
    return [...lift.map((q, i) => ({ ...q, prod: 'truckA', carry: 'jack', grab: true, ...take(j), onGrab: (W) => { moved(i); if (deps.setHaul) deps.setHaul(ids()); fly.set(W, performance.now()); return 0xc8a05a; } })), ...ends.map((q) => ({ ...q, prod: 'truckB', onDrop: (m) => { if (fly.delete(m.userData.work)) carried('in', 1); } }))]; // off the lift, into the warehouse
  }
  // the pavement between the roller door and the truck, walkable while a truck stands in front of the shed
  const apron = () => (cur() && !site().hall && deps.klok.hour() >= 8 ? { x0: -9.6, x1: -1.4, z0: deps.front.z - 5.2, z1: deps.front.z - 0.25 } : null);
  // what the PC and the day strip can say about today
  function line() {
    const g = G(), out = [];
    for (const k of ['in', 'out']) { const j = g[k]; if (!j) continue; out.push(`${KIND[k].nm.toLowerCase()} ${deps.fmt(SLOTS[k][0])}–${deps.fmt(SLOTS[k][1])}: ${Math.round(j.kg)} kg ${j.st === 'done' ? '✓' : j.st === 'here' ? `(${j.d | 0}/${count(j)})` : ''}`); }
    return out.join(' · ');
  }
  const busyKind = () => { const k = cur(); return k && !G()[k].night && deps.klok.hour() >= 8 && left(G()[k]) > 0 ? k : null; };
  // is a truck at the dock, or due there within h hours?
  const dockBusy = (h = 0) => T.in.g.visible || T.out.g.visible || (h > 0 && deps.ready() && ['in', 'out'].some((k) => { const j = G()[k], q = deps.klok.hour(); return !!j && j.st === 'due' && q > SLOTS[k][0] - h && q < SLOTS[k][1]; }));
  return { dockBusy, onDay, update, line, busyKind, busyIn: () => { const k = busyKind(); return k === 'in' || (k === 'out' && O().loads().some((q) => (G().out.ids || []).includes(q.o.id))); }, SLOTS, trucks: T, state: G, site, nightCall, finish, stations, apron, liftStands };
}
