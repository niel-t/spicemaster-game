// Who is on the road (2026-12-09, Tristan: "the traffic is mostly the same vehicles, in the same colors, fix that as well").
// One picker for every traffic pool: the A10 and the stadsroutes (js/ringweg.js), the snelweg strip (js/rit.js), the district
// streets (js/straatleven.js) and the home street (js/main.js). It mixes Kaasland's 80s street cars, today's cars (vehicles.js
// MODERN_CARS: hatchback, city car, Kaasla, taxi, crossover, bestelbus) and now and then one of the posh parody cars
// (js/shoarma.js FANCY_CARS: Sterrenklasse, Ringkaas, Kaasrover, Uruskaas), in Dutch colours: mostly grey, black, white and
// silver on the new cars, the old ones in their cheerful paint. repaint() gives a car a new colour when its pool puts it back
// on the road, so a small pool still looks like a busy road (a colour change is free: the paint is one material).
import { CAR_MODELS, MODERN_CARS } from './vehicles.js';
import { FANCY_CARS, FANCY_PAINT } from './shoarma.js';
import { BIZ } from './livery.js';
import { IS_PHONE } from './mobile.js'; // phones get no lofted posh cars in traffic (thousands of triangles each)

const M = Object.fromEntries(MODERN_CARS.map((m) => [m.n, m]));
// the colours of a Dutch car park: grey, black, white and silver most of all, a dark blue, now and then something brave
const NL = [0x6a6e74, 0x6a6e74, 0x3a3e44, 0x3a3e44, 0x3a3e44, 0x1a1c20, 0x1a1c20, 0x1a1c20, 0xf0f0ec, 0xf0f0ec, 0xf0f0ec, 0xa8aeb4, 0xa8aeb4, 0xa8aeb4,
  0x1f3c6a, 0x1f3c6a, 0x2a5aa0, 0xa8202a, 0x2f5a3a, 0xc8b89a, 0xd8782a, 0xe0b020, 0x7aaad0, 0x5a3a2a, 0x8a1a2a];
// the 80s cars keep the street's own cheerful paint (main.js CAR_PAINT), with a few dull ones mixed in
const RETRO = [0xc8102e, 0xf2e8c8, 0x1f4fa0, 0x2f6a3a, 0xe8b020, 0x7a2a5a, 0xd8d8d8, 0x1a1a1a, 0xff7a3a, 0x5ac8c0, 0xff8fb8, 0x8a6a4a, 0x3a3a6a, 0x9a9a8a, 0x6a5a3a];
// how often each turns up where: [kind, weight]. modern: a MODERN_CARS name; retro: a CAR_MODELS index; fancy: any FANCY_CARS
const MIX = {
  snelweg: [['Kaaspolo', 18], ['Kaasje', 6], ['Kaasla Model K', 12], ['Kaasius Taxi', 3], ['Kaasguan', 15], ['Kaasprinter', 8], [0, 5], [1, 4], [4, 5], [2, 2], [6, 3], [7, 2], [3, 1], [5, 1], ['fancy', 9]],
  stad: [['Kaaspolo', 14], ['Kaasje', 8], ['Kaasla Model K', 8], ['Kaasius Taxi', 7], ['Kaasguan', 10], ['Kaasprinter', 8], [0, 6], [1, 6], [4, 5], [2, 4], [6, 4], [7, 4], [3, 3], ['fancy', 5]],
  wijk: [['Kaaspolo', 10], ['Kaasje', 9], ['Kaasla Model K', 4], ['Kaasius Taxi', 4], ['Kaasguan', 6], ['Kaasprinter', 6], [0, 8], [1, 9], [4, 6], [2, 7], [6, 6], [7, 6], [3, 6], [5, 1], ['fancy', 3]],
};
const pickW = (list, rnd) => { let t = 0; for (const [, w] of list) t += w; let u = rnd() * t; for (const it of list) { u -= it[1]; if (u <= 0) return it[0]; } return list[0][0]; };
const of = (list, rnd) => list[Math.floor(rnd() * list.length) % list.length];
function paintFor(kind, rnd) { return kind === 'taxi' ? of([0x1a1c20, 0x1a1c20, 0x1f2a44], rnd) : kind === 'van' ? of([0xf2f2ee, 0xf2f2ee, 0xf2f2ee, 0xa8aeb4, 0x1f3c6a, 0x1a1c20], rnd) : kind === 'fancy' ? of(FANCY_PAINT, rnd) : kind === 'retro' ? of(RETRO, rnd) : of(NL, rnd); }
// the makeCar() options for one traffic car; o.noFancy keeps the heavier lofted cars out (a pool that has its share already)
export function trafficOpts(rnd, where = 'stad', o = {}) {
  let k = pickW(MIX[where] || MIX.stad, rnd); if (k === 'fancy' && (o.noFancy || IS_PHONE)) k = 'Kaaspolo';
  if (k === 'fancy') { const profile = of(FANCY_CARS.filter((c) => c.n !== 'Geländekaas G63' || rnd() < 0.5), rnd); return { profile, paint: paintFor('fancy', rnd), mix: 'fancy' }; }
  if (typeof k === 'number') return { model: k, paint: paintFor('retro', rnd), mix: 'retro' };
  const kind = k === 'Kaasius Taxi' ? 'taxi' : k === 'Kaasprinter' ? 'van' : 'modern', opts = { profile: M[k], paint: paintFor(kind, rnd), mix: kind };
  if (kind === 'van' && rnd() < 0.6) opts.livery = 'biz' + Math.floor(rnd() * BIZ.length); // a bestelbus of some Kaasland business
  return opts;
}
// make a traffic car: makeCar(opts) as the pool has it; the kind is kept for repaint()
export function trafficCar(makeCar, rnd, where, o) { const opts = trafficOpts(rnd, where, o), g = makeCar(opts); g.userData.mix = opts.mix; return g; }
// a new colour for a car the pool puts back on the road (taxis and lettered vans keep theirs)
export function repaint(g, rnd) { const u = g && g.userData; let m = u && u.paint; if (!m || !m.color || !u.mix || u.mix === 'taxi' || u.mix === 'van') return;
  if (!u.ownPaint) { const c = m.clone(); g.traverse((o) => { if (o.material === m) o.material = c; }); u.paint = m = c; u.ownPaint = true; } // (street cars share one material per colour: take a copy of our own first)
  m.color.setHex(paintFor(u.mix, rnd)); }
