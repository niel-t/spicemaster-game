// De Grote Kraak, job 2 (js/kraak.js): out of De Kaaslandsche Bank with the alarm on. The politie is waiting on the A10, and Eddy has the
// gold in the back. Every other chase on the A10 ends at any afrit (js/ringpolitie.js); this one doesn't: motoragenten stand at all of
// them but one, and that is where Kevin's uncle has a garage. Shake them off on the way and the road is free, but the afrit stays the same.
//   a shove of a Kaasla     a bar goes out of the back doors, one every GOUD.spill seconds at most
//   a guarded afrit         GOUD.toll bar for the motoragenten, and back onto the A10
//   caught, a wreck, turned round before they gave up: everything in the van is gone, but for what fits in Mo's hidden compartment
// js/rit.js drives it: tick() every frame on the A10, lost() at the end. o: { n, cars, keep, exit: text for the HUD }
export const GOUD = { spill: 12, toll: 1, back: 60, front: 120, push: 0.35, keep: 3 };
export function createVlucht(o) {
  const V = { n0: o.n, n: o.n, dropped: 0, toll: 0, seized: false, on: false, free: false, t: 0, spillT: -9, ring: null, wait: 0, why: '' };
  const bars = (n) => `${n} gold bar${n === 1 ? '' : 's'}`;
  // c: { rw, B, exit: js/kaasgeo.js exit of the garage, chase(n) (they come), leave(), blocked(e), politie: are they on him }
  function tick(dt, c) {
    const S = c.rw.state, r = S.cur; if (!r) return; V.t += dt;
    if (r.kind === 'ring') { V.ring = r; if (!V.on && !V.free && (V.wait += dt) > 0.8) { V.on = true; c.chase(o.cars); } return; }
    if (r.kind !== 'afrit' || !V.ring) return;
    const [lx, lz] = c.rw.lOf(c.B.x, c.B.z), q = c.rw.near(V.ring, lx, lz, null); if (Math.abs(q.d) <= V.ring.hw + 4.5) return; // clear of the A10
    const e = r.X && r.X.e; V.ring = null; if (e === c.exit) { c.leave(); return; }
    V.on = false; V.wait = 0; const n = V.free ? 0 : Math.min(GOUD.toll, V.n); V.n -= n; V.toll += n; c.blocked(e, n);
  }
  const spill = () => { if (V.n < 1 || V.free || V.t - V.spillT < GOUD.spill) return 0; V.spillT = V.t; V.n--; V.dropped++; return 1; };
  const lost = () => { V.seized = true; const k = Math.min(V.n, o.keep | 0); V.n = k; return k; };
  const risk = () => (V.free ? 0 : Math.max(0, V.n - (o.keep | 0)));
  const hud = () => `<div class="kp"><b>GOUD</b> ${V.n}/${V.n0} · ${V.free ? 'de politie is weg' : 'alle afritten dicht'}, <b>${o.exit}</b> is open</div>`;
  const result = (why) => ({ n: V.n, of: V.n0, dropped: V.dropped, toll: V.toll, seized: V.seized, free: V.free, why });
  return { V, tick, spill, lost, risk, hud, result, bars, calm: () => { V.free = true; } };
}
