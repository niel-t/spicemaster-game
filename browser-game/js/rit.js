import { meet, shoveVan, slideAlong, MASS } from './botsing.js';
import { crash as crashSound } from './carsound.js'; // car-into-car crunches
import { trackEngine } from './enginesound.js'; // the trucks and the coach rumble (cars are tracked by vehicles.js)
import { K, M } from './schaal.js'; // (2026-12-06) bulk trade: kilos x K, fixed money x M
// De rit (2026-11-26, free roaming step 2): every drive in the Oofmobiel is driven in 3D, in the same world and with
// the same pedals as the borrowed cars (js/bikes.js). It replaces the top-down drive (the old js/drive.js).
//   1. De straat: Eddy pulls out of his parking at the warehouse and drives the home street east, through Kroketkade,
//      to the oprit (the yellow light and the arrow on the screen edge point the way).
//   2. De snelweg: Kaasland has Amsterdam's motorways. Every trip starts on the A10 ring and turns onto the motorway
//      for its district, as on the map (js/kaasgeo.js HIGHWAYS): the A4 for Schiptagat airport, the A8 for Hipsterheuvel, the A1
//      for the docks, the A5 for De Zandwijk, and afrit S108 of the ring itself for Oude Kaaswijk (2026-12-06: the ring on the map decides the exit, the distance and the signs: js/kaasgeo.js ringTrip). Three lanes, a vluchtstrook, blue ANWB signs on gantries, trucks on the
//      right, fast cars on the left, wegwerkzaamheden that close a lane, a flitspaal, and past half-way a rival gang's
//      cars that ram the van: lead them into the roadworks or a truck and they wreck (a bounty).
//   3. Take the afrit on the right and park in the yellow ring: the raid, the delivery or the pick-up starts.
//      Miss the afrit and it is the next one and back: half a minute gone.
//   4. (2026-11-27) The afrit is a real ramp now. It climbs to a crossing road on a viaduct over the snelweg: turn right at the
//      top and you are off to the town, turn left and you cross over the snelweg, take the oprit down onto the other
//      carriageway and drive back the other way. At the knooppunt at its end: turn round for another go, or go home.
// The same contract as the old drive, so every caller kept working: start({ van, from, to, theme, mission, noPay,
// airport, arrived, doneLabel, johan, grip, onEvent, onDone }) and onDone({ arrived, pay, time, wrecked, bumped }).
// Events for the passenger (js/freddy.js) and the wear (js/garage.js): start, ped, crash, wreck, ambush, arrive, fail.
// 2026-11-27: the snelweg politie (js/snelpolitie.js) chases a van that gives them a reason; deps.onPolice(kind, data)
// hears 'chase', 'escape' and 'arrest'. Without Garage Mo's turbo (o.van.turbo) the van hits its begrenzer at 155 km/u.
import { createSnelPolitie } from './snelpolitie.js';
import { transit } from './transit.js';
import { WIJKEN } from './wijk.js';
import { createSchiptagat } from './schiptagat.js'; import { laneNetting, line } from './rijstrook.js'; // (2026-12-25) the lanes the arrows on the road follow
import { createHoekhuis, VPARK } from './hoekhuis.js'; import { FROM, WAY, SOUTH, outWay } from './badkaasdorp.js'; // (2026-12-24) Eddy's house beside the A9 slip road
import { ringTrip, exitFor } from './kaasgeo.js';
import { createRingPolitie } from './ringpolitie.js'; // (slice 3) the politie and the flitsers of the A10
import { createVlucht, GOUD } from './goudvlucht.js'; import { createKapingRun } from './kaping.js'; // (design 2) the kaping op de A10: a Lampas truck to ram, stop and unload
import { createRingweg, SC as RING_SC } from './ringweg.js'; // (2026-12-07) the whole A10, drivable, as on the map // (2026-12-06) the A10 ring on the map decides where you leave it and how far that is
import { trafficCar } from './carmix.js';
import { makeBackdrop } from './wegzicht.js'; // (2026-12-09) the hazy skyline round the horizon // (2026-12-09) the strip's cars: the same mix of models and colours as the ring
const VILLA_NAME = 'Hoekhuis Badkaasdorp'; // Eddy's house at afrit 3 of the A9 (js/woning.js HOMES 'villa')
const PAR = 75, BOUNTY = 50 * M, BASE_PAY = 250 * M;
// (2026-11-30) flitsboetes that hurt, the CJIB way: the measured speed minus the meetcorrectie (3 km/u, 3 % above 100), then
// the tariff for how far over the limit it is (120 on the A4/A6 strip, 100 on the A10: js/ringweg.js A10_MAX). Past 50 over it is the officier van justitie, not a tariff. A flitsbus adds its kosten.
const FLITS_T = [[5, 45], [10, 120], [15, 210], [20, 290], [25, 380], [30, 470], [40, 650], [50, 950]];
export function flitsFine(kmh, max = 120) { const c = Math.floor(kmh - Math.max(3, kmh * 0.03)), over = c - max; if (over <= 0) return { c, over, fine: 0 }; const row = FLITS_T.find(([o]) => over <= o); return { c, over, fine: row ? row[1] : 1600, ovj: !row }; }
const X0 = 1000, Z0 = 600, LEN = 1200, LW = 3.4, EXIT0 = LEN - 420, EXIT1 = LEN - 290, TAPER = 60; // the motorway runs east from X0, centre lane on Z0; the uitvoegstrook opens with a taper at EXIT0, the afrit leaves it at the puntstuk at EXIT1
const NEDGE = Z0 - LW * 1.5 - 0.9, SEDGE = Z0 + LW * 1.5 + 2.7; // the guard rail in the middle, and the outside of the vluchtstrook
const FEDGE = NEDGE - 14.9; // the outside of the far carriageway's vluchtstrook (lanes from NEDGE - 1.6 to NEDGE - 11.4)
// the afrit and the crossing road: XC is the road over the snelweg, J the junction at the top of the afrit, JN the one on
// the far side where the oprit goes down onto the other carriageway; everything up there is UP metres above the snelweg
const XC = X0 + LEN - 40, UP = 6, ZJ = SEDGE + 26, ZJN = NEDGE - 30, ZEND = ZJ + 140, RW2 = 4.4; // RW2: half the crossing road; ZEND: the foot of the road down to the town
const PARK = { x: XC, z: ZEND + 8 }; // where the exit road reaches the town: drive onto the yellow ring
const ZU = Z0 + LW * 2; // the middle of the uitvoegstrook
const RX0 = X0 + EXIT1, RZS = ZU, RZN = NEDGE - 13.15; // where the ramps leave and join the carriageways (RZN: the middle of the invoegstrook)
const DECKA = FEDGE - 0.7, DECKB = SEDGE + 1.6; // the viaduct spans both carriageways and their vluchtstroken
const bez = (a, b, c, d, t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
const ss = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
// (2026-11-30) the ramps as Rijkswaterstaat draws them: a long, gentle S off the uitvoegstrook, a climb of at most ~6 %
// that only starts once the afrit is clear of the snelweg (so its bank never reaches the vluchtstrook), and a flat
// opstelvak at the top where it widens to two lanes for the junction. A ramp is a polyline with its arc length.
function mkRamp(a, b, c, d, n = 64) { const P = Array.from({ length: n + 1 }, (_, i) => bez(a, b, c, d, i / n)), cum = [0]; for (let i = 1; i <= n; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, cum, L: cum[n] }; }
const RAMP_S = mkRamp([RX0, ZU], [RX0 + 40, ZU], [XC - RW2 - 90, ZJ], [XC - RW2, ZJ]); // afrit: from the puntstuk up to J
const RAMP_N = mkRamp([XC - RW2, ZJN], [XC - RW2 - 90, ZJN], [RX0 + 40, RZN], [RX0, RZN]); // oprit: from JN down to the invoegstrook
// a point on a ramp at arc length s: position and unit direction
function rampAt(R, s) { const { P, cum } = R; s = Math.max(0, Math.min(R.L, s)); let i = 1; while (i < P.length - 1 && cum[i] < s) i++; const t = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1), [ax, az] = P[i - 1], [bx, bz] = P[i], l = Math.hypot(bx - ax, bz - az) || 1; return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / l, tz: (bz - az) / l }; }
// the nearest point of a ramp: arc length s and the signed distance d (+ is left of the direction of travel)
function rampBox(R) { const b = [1e9, -1e9, 1e9, -1e9]; for (const [x, z] of R.P) { b[0] = Math.min(b[0], x); b[1] = Math.max(b[1], x); b[2] = Math.min(b[2], z); b[3] = Math.max(b[3], z); } const m = 7 + UP * 1.6; return [b[0] - m, b[1] + m, b[2] - m, b[3] + m]; } // where a ramp and its bank can be: nothing to look up outside it
function rampNear(R, x, z) { const { P, cum } = R; let best = 1e9, bs = 0, bd = 0; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, ll = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / ll)), px = ax + dx * t, pz = az + dz * t, q = Math.hypot(x - px, z - pz);
  if (q < best) { best = q; bs = cum[i] + t * Math.sqrt(ll); const l = Math.sqrt(ll); bd = ((x - px) * (dz / l) + (z - pz) * (-dx / l)); } } return { s: bs, d: bd, q: best }; }
// paved width either side of the ramp's lane (left +): a 3.5 m lane, a narrow left shoulder, a wider right one, and on the
// afrit a second lane on the left over the last stretch (left turn and right turn have their own opstelstrook)
const FLARE = (R, s) => (R === RAMP_S ? ss((s - (R.L - 62)) / 22) : 0);
const padL = (R, s) => 2.1 + 3.5 * FLARE(R, s), padR = () => 2.9;
// the height profile, and the climb's start found so the grass bank (1 : 1.6) stays off the snelweg: on the afrit the
// bank's foot on the left must stay right of the vluchtstrook rail, on the oprit left of the far one
function profile(R, up) { // up: climbs along s (afrit), else descends (oprit)
  const flat = 18, clear = (s0, s1) => { for (let s = 0; s <= R.L; s += 2) { const t = up ? (s - s0) / (s1 - s0) : 1 - (s - s0) / (s1 - s0), y = UP * ss(t), p = rampAt(R, s), toe = 0.4 + 1.6 * y + padL(R, s); if (y > 0.02 && (up ? p.z - toe < SEDGE + 0.6 : p.z + toe > FEDGE - 0.6)) return false; } return true; };
  if (up) { const s1 = R.L - flat; let s0 = 4; while (s0 < s1 - 60 && !clear(s0, s1)) s0 += 2; return { s0, s1, y: (s) => UP * ss((s - s0) / (s1 - s0)) }; }
  const s0 = flat; let s1 = R.L - 4; while (s1 > s0 + 60 && !clear(s0, s1)) s1 -= 2; return { s0, s1, y: (s) => UP * (1 - ss((s - s0) / (s1 - s0))) };
}
const PROF_S = profile(RAMP_S, true), PROF_N = profile(RAMP_N, false);
// the crossing road's height along z: up its bank on the far side, flat over the viaduct and both junctions, then a long
// gentle descent to the town in the south (the far end runs down to the polder and is closed off)
const ZTOP0 = ZJN - 9, ZTOP1 = ZJ + 7, ZFAR = ZJN - 90, ZLOW = PARK.z + 24;
const yCross = (z) => (z < ZTOP0 ? UP * ss((z - ZFAR) / (ZTOP0 - ZFAR)) : z <= ZTOP1 ? UP : UP * (1 - ss((z - ZTOP1) / (ZEND - ZTOP1))));
// the ground under a raised road: the road itself, then the bank falling away at 1 : 1.6
const onBank = (y0, d, half) => (d <= half + 0.4 ? y0 : Math.max(0, y0 - (d - half - 0.4) / 1.6));
function rampGround(R, PR, x, z) { const b = R.box || (R.box = rampBox(R)); if (x < RX0 - 2 || x < b[0] || x > b[1] || z < b[2] || z > b[3]) return 0; const n = rampNear(R, x, z), y0 = PR.y(n.s); if (y0 <= 0) return 0; const end = n.s <= 0.01 || n.s >= R.L - 0.01; return onBank(y0, end ? n.q : Math.abs(n.d), end ? padL(R, n.s) : n.d > 0 ? padL(R, n.s) : padR(R, n.s)); }
const BEGRENZER = 155 / 3.6, TURBO_MIN = 56, TURBO_MAX = 60; // m/s on the motorway: the limiter without Mo's turbo; with it, ~190 km/u and up (the politie: 160)
const W_ = 0xf4f2ec;
const TURN_X = X0 + 420; // driving back the other way: the knooppunt where you turn round (or go home)
const fmtT = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
// where each trip goes: the motorway, the afrit number, the towns on the signs, the land beside the road
export const ROUTES = {
  lampas: { a: 'A10', afrit: 'S108', via: 'Centrum', other: ['A2', 'Uitkaas'], gang: 'Lampas', props: 'brick', ground: 0x7a8a5a },
  nosh: { a: 'A10', afrit: 'S101', via: 'Hipsterheuvel', other: ['A7', 'Purmerkaas'], gang: 'Noshgey Kariot', props: 'hip', ground: 0x7a9a5a },
  docks: { a: 'A10', afrit: 'S106', via: 'Dokken', other: ['A2', 'Uitkaas'], gang: 'Abdavissies', props: 'docks', ground: 0x6a6e72 },
  sand: { a: 'A10', afrit: 'S113', via: 'Zandwijk', other: ['A8', 'Kaasdam'], gang: 'Paravim', props: 'sand', ground: 0xd8b878 },
  pijp: { a: 'A10', afrit: 'S109', via: 'Kaas-Zuid', other: ['A2', 'Uitkaas'], gang: '', props: 'brick', ground: 0x7a8a5a }, // De Peperpijp, the spoed customers (js/spoed.js)
  air: { a: 'A4', afrit: 2, via: 'Den Kaas', other: ['A9', 'Kaasstelveen'], gang: '', props: 'air', ground: 0x7a9a5a },
  villa: { a: 'A9', afrit: 3, via: 'Badkaasdorp', other: ['A4', 'Den Kaas'], gang: '', props: 'villa', ground: 0x7a9a5a }, // (2026-12-24) Eddy's villa at the foot of afrit 3 (js/woning.js)
  almere: { a: 'A6', afrit: 5, via: 'Almere', other: ['A1', 'Kaasfoort'], gang: 'Blokaas', props: 'polder', ground: 0x86a25a }, // over the IJmeer to Almere (js/blokaas.js)
  bazaar: { a: 'A5', afrit: 8, via: 'Beverkaas', other: ['A10', 'Kaasland'], gang: '', props: 'air', ground: 0x7a9a5a }, // over the canal to De Bazaar (js/bazaar.js)
  haag: { a: 'A4', afrit: 8, via: 'Den Kaas', other: ['A12', 'Uitkaas'], gang: 'De Nette Heeren', props: 'air', ground: 0x7a9a5a }, // past Schiptagat and over the viaduct (js/denkaas.js)
};

// deps: THREE, scene, player, state, kit(), lam, signTex, makeCar(opts), makeVan(), fiets, oof, oofSolid,
//       solid(), setBounds(b), snapCam(), buurt(), toast, beep, choice, RC, exit: { x, z }, roadMat, day(), blockedStart()
export function createRit(deps) {
  const { THREE, scene, player, state } = deps;
  // the van's dents carry from the drive out to the drive back: it read 55% on arrival and 99% on the way home (playtest 2026-12-11 D7).
  // Kept in the save (state.van.hp) so a reload doesn't fix it; home turns what is left into wear at Garage Mo (playtest 2026-12-12 D4)
  const carry = { get v() { const h = state.van && +state.van.hp; return h > 0 && h < 100 ? h : 100; }, set v(h) { if (state.van) { if (h > 0 && h < 99.5) state.van.hp = Math.round(h); else delete state.van.hp; } } };
  // Omkeren or a wreck: Garage Mo's tow truck brings the van home, from the district end of the trip (D4). Free while still in the home street
  const towFee = () => (R.phase === 'street' && !R.opts.skipStreet ? 0 : deps.towFee ? deps.towFee(R.awayKey || 'lampas') : 0);
  const atHome = (hp) => { if (hp < 100 && deps.homeDents) deps.homeDents(100 - Math.max(0, hp)); carry.v = 100; }; // Mo hammers out what the trip left
  const R = { active: false, phase: null, opts: null, t: 0, hp: 100, bumped: 0, wrecked: 0, smart: 0, ambush: 0, over: false, route: ROUTES.lampas, flashed: false };
  let van = null, veh = null, strip = null, scenery = null, ring = null, flash = null;
  const cars = [], works = [], gang = [], sols = [], far = [], spinners = []; let lampPool = null, headPool = null; let johanCue = null, johanRun = null, vBase = 19, crashT = 0;
  // ---- the fade and the trip card
  // the cover between places (js/transit.js): a loading card for the snelweg and the district at the end of it
  const fadeTo = (fn, card) => transit.go(fn, card ? { card } : {});
  const roadCard = (o, route) => ({ kicker: `${route.a === 'A10' ? 'A10 ring' : `A10 → ${route.a}`}${R.trip ? ` · ${(((R.ringM || 0) + (R.roadM || 0)) / 1000).toFixed(1).replace('.', ',')} km` : ''} · ${R.trip && R.trip.exit.street ? `afrit ${R.trip.exit.id} ${R.trip.exit.street}` : `afrit ${route.afrit}`}`, title: o.to, sub: route.via ? `via ${route.via}${route.gang ? ` · ${route.gang} turf at the end` : ''}` : '', theme: 'snelweg', art: `${route.a}|${route.via || o.to}`, tips: 'drive' });
  const css = document.createElement('style');
  css.textContent = `#rit{position:fixed;left:16px;top:44px;z-index:9;display:none;min-width:230px;padding:8px 12px 9px;border-radius:12px;color:#fff;font:600 13px/1.35 Rubik,"Segoe UI",Arial,sans-serif;text-shadow:0 1px 2px #000;background:rgba(30,18,10,.72);border:1px solid rgba(255,226,170,.5)}
html.aero #rit{background:linear-gradient(180deg,rgba(120,80,48,.62),rgba(70,42,22,.66) 48%,rgba(42,25,13,.74) 52%,rgba(54,33,18,.7));-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
#rit b{color:#ffd36b}#rit .an{display:inline-block;padding:0 5px;border-radius:4px;background:#c8102e;color:#fff;font-weight:800;text-shadow:none}
#rit .bar{height:9px;margin:5px 0 3px;border-radius:6px;background:rgba(0,0,0,.45);overflow:hidden;border:1px solid rgba(255,240,210,.5)}#rit .bar i{display:block;height:100%;background:#6ed36e;transition:width .2s}
#rit small{font-weight:400;color:#f3e6c8}#rit .pol{display:inline-block;margin-top:3px;padding:1px 8px;border-radius:9px;font-weight:800;letter-spacing:.06em;color:#fff;animation:ritpol .7s steps(2) infinite}#rit .pol i{font-style:normal;opacity:.3}@keyframes ritpol{0%{background:#1f4fd8}100%{background:#c8102e}}#rit button{margin-top:5px;pointer-events:auto;font:600 11px Rubik,Arial;color:#fff;background:rgba(0,0,0,.35);border:1px solid rgba(255,226,170,.5);border-radius:8px;padding:2px 8px;cursor:pointer}
body.ritting #objective,body.ritting #area,body.ritting #ftsOff,body.ritting #fts .spd,body.ritting #kit,body.ritting #weapon,body.ritting #income{display:none!important}
#rit .kp{margin-top:6px;padding-top:5px;border-top:1px solid rgba(255,226,170,.35)}#rit .kp b{color:#f2c14e}#rit .kpc{display:inline-block;margin-top:3px;padding:1px 8px;border-radius:9px;font-weight:800;color:#fff;background:#c8102e}#rit .kpt{color:#ffb14a;font-weight:800}#rit .cam{display:inline-block;margin-top:3px;padding:1px 8px;border-radius:9px;font-weight:800;color:#2a1a04;background:#ffd36b;text-shadow:none}
#kpLaden{position:fixed;left:50%;top:38%;z-index:9;display:none;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;pointer-events:none;font:800 15px/120px Rubik,Arial,sans-serif;color:#fff;text-align:center;text-shadow:0 1px 3px #000}#kpLaden::before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(#ffd23a var(--p),rgba(0,0,0,.45) 0);-webkit-mask:radial-gradient(circle,transparent 46px,#000 47px);mask:radial-gradient(circle,transparent 46px,#000 47px)}#kpLaden span{position:relative}
#rit{box-sizing:border-box;max-width:340px}#rit .xs{margin:4px -4px 0;cursor:pointer}#rit .xs div{display:flex;align-items:center;gap:7px;padding:2px 5px;border-radius:6px;line-height:1.25}#rit .xs .an{flex:0 0 auto;min-width:32px;box-sizing:border-box;text-align:center}#rit .xs i{flex:1;min-width:0;font-style:normal;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#rit .xs b{flex:0 0 auto;color:#fff}
#rit .xs .shut i,#rit .xs .shut b{opacity:.62;font-weight:500}#rit .xs .me{background:#ffd23a;color:#2a1a04;text-shadow:none;font-weight:800}#rit .xs .me b{color:#2a1a04}#rit .xs .me i,#rit .xs .me b{opacity:1;font-weight:800}#rit .xs .far{margin-top:4px}
@media (max-height:500px){#rit .xs div:nth-child(2):not(.me){display:none}} /* a phone on its side: the next exit and your own */
@media (max-width:820px),(max-height:500px){#rit{left:8px;top:8px;min-width:0;font-size:11.5px;padding:6px 9px}}
@media (max-width:480px){#rit{top:calc(46px + env(safe-area-inset-top));right:8px}} /* an upright phone: below the money, which sat on the route line (Tristan's screenshot 2026-12-25) */`;
  document.head.appendChild(css);
  const hudEl = document.createElement('div'); hudEl.id = 'rit'; document.body.appendChild(hudEl);
  const ladenEl = document.createElement('div'); ladenEl.id = 'kpLaden'; document.body.appendChild(ladenEl); // the LADEN ring (js/kaping.js)
  hudEl.addEventListener('click', (e) => { if (e.target.closest('button')) { e.stopPropagation(); giveUp(); } });
  let hudKey = '';
  const badkaas = () => { const B = veh.B, w = hoek.buurt.where(B.x, B.z), t = (id) => `<span class="an" style="background:#14499a">${id}</span>`, A = '<span class="an">A10</span>'; // (2026-12-25) somewhere in Badkaasdorp
    const far = `${Math.max(0, Math.round((1254 - B.z) / 10) * 10)} m`, go = R.villaBack ? 'naar huis' : 'your house is ahead, by the <span class="an">A9</span>';
    return w === 'S108' || w === 'S109' ? `${t(w)} · ${A} south ${far} · ${go}` : w ? `<b>${w}</b> · ${t('S109')} west · ${t('S108')} east · ${go}` : `Badkaasdorp · ${t('S108')} · ${go}`; };
  function hud() {
    const o = R.opts, rt = R.route, kmh = Math.round((veh.B.ms ?? Math.abs(veh.B.v)) * 3.6); // ground speed (js/bikes.js B.ms, playtest 2026-12-11 D7)
    const where = R.phase === 'aring' && rw ? rw.hud()
      : R.phase === 'street' ? `oprit <span class="an">A10</span> ${Math.max(0, Math.round(deps.exit.x - veh.B.x))} m`
      : R.west ? `<span class="an">${rt.a}</span> the other way · knooppunt ${Math.max(0, Math.round(veh.B.x - turnX()))} m`
      : R.airIn && sch ? sch.hud()
      : isVilla() && hoek && !(R.up && veh.B.z < ZJ + 8) && (veh.B.z > 775 || (veh.B.z > 640 && veh.B.x < 1915)) ? badkaas()
      : isVilla() && R.villaBack && veh.B.z > SEDGE + 1 && !(R.up && veh.B.z < ZJ + 8) ? 'past the flat, <b>left</b> at the cross street, then <b>left</b> up to the <span class="an">A9</span>'
      : isVilla() && !R.villaBack && !R.up && veh.B.z > SEDGE + 1 ? `keep <b>right</b>: <b>${o.to}</b>, beside the slip road · ${Math.round(Math.hypot(VPARK.x - veh.B.x, VPARK.z - veh.B.z))} m`
      : isVilla() && !R.villaBack && R.up ? `too far: at the top <b>right</b>, down, then the first street on the <b>right</b> to ${o.to}`
      : veh.B.z > ZJ + 6 && Math.abs(veh.B.x - XC) < 12 ? `down to <b>${o.to}</b> · ${Math.max(0, Math.round(PARK.z - veh.B.z))} m`
      : R.up || veh.B.z > SEDGE + 1 ? `afrit ${rt.afrit}: at the top <b>right</b> ${o.to} · <b>left</b> over the snelweg, back the other way`
      : veh.B.x < X0 + (R.off || 0) + 170 && rt.a !== 'A10' ? `<span class="an">A10</span> ring → <span class="an">${rt.a}</span>` : `<span class="an">${rt.a}</span> afrit ${rt.afrit} ${o.to} ${X0 + EXIT0 - veh.B.x < 6 ? 'nu ↗' : `${Math.round(X0 + EXIT0 - veh.B.x)} m`}`;
    const h = `<b>${o.from} → ${o.to}</b><br>${fmtT(R.t)} <small>(par ${fmtT(R.par || PAR)})</small> · <b>${kmh} km/u</b>${where.includes('class="xs"') ? ' · ' : '<br>'}${where}<div class="bar"><i style="width:${R.hp}%;background:${R.hp > 60 ? '#6ed36e' : R.hp > 30 ? '#ffd36b' : '#ff4a4a'}"></i></div><small>${o.hud ? `<b>${o.hud()}</b> · ` : ''}Oofmobiel ${Math.round(R.hp)}%${R.smart ? ` · CJIB −W ${R.smart}` : ''}${veh.cruise && veh.cruise.on ? ` · <b>CRUISE ${Math.round(veh.cruise.v * 3.6)}</b>` : ''}${R.phase === 'ring' || R.phase === 'aring' ? ` · 🍌×${R.bananas | 0}` : ''}${R.bonus ? ` · claxon +W ${R.bonus}` : ''}${R.wrecked ? ` · ${R.wrecked} wrecked` : ''}</small>${R.kp ? R.kp.hud() : ''}${R.gv ? R.gv.hud() : ''}${R.phase === 'aring' && rp ? rp.hud() : ''}${pol.stars ? `<br><span class="pol">POLITIE ${'★'.repeat(pol.stars)}<i>${'★'.repeat(3 - pol.stars)}</i></span>${R.phase === 'aring' && !R.gv ? ' <small>elke afrit = weg</small>' : ''}` : ''}<br><button>Omkeren (give up)</button>`;
    if (h !== hudKey) { hudEl.innerHTML = h; hudKey = h; }
    { const l = R.kp && !R.over ? R.kp.loading() : null, k = l == null ? '' : `${Math.round(l * 100)}`; if (k !== ladenEl.dataset.k) { ladenEl.dataset.k = k; ladenEl.style.display = k ? 'block' : 'none'; if (k) { ladenEl.style.setProperty('--p', `${k}%`); ladenEl.innerHTML = `<span>LADEN ${R.kp.core.T.crates}/${R.kp.core.T.n}</span>`; } } }
  }
  const ev = (type, data) => { const o = R.opts; if (o && o.onEvent) try { o.onEvent(type, data); } catch (e) { console.error(e); } };
  const box2 = (s, x, z, hx, hz) => Object.assign(s, { minx: x - hx, maxx: x + hx, minz: z - hz, maxz: z + hz });

  // ---- the other traffic (2026-11-26: real vehicles instead of boxes). Everything faces +x; one kit mesh per vehicle,
  // a livery plane on each side, and unlit red tail lights that read at any hour.
  const GL = 0x1c2630, TYRE = 0x16161a, HUB = 0xb8bcc2, CHROME = 0xc8ccd2;
  const tail = (g, x, y, zs, w = 0.34, h = 0.16) => { const m = new THREE.MeshBasicMaterial({ color: 0xff2a1a }); for (const z of zs) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, w), m); q.position.set(x, y, z); g.add(q); (g.userData.tail || (g.userData.tail = [])).push(q); } }; // (tagged: js/kaping.js flashes the kaping truck's)
  const livery = (g, text, sub, bg, fg, w, h, x, y, zHalf) => { const t = deps.signTex([{ t: text, size: 62 }, ...(sub ? [{ t: sub, size: 26, color: fg }] : [])], bg, fg, 512, Math.round(512 * h / w)); for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), deps.lam({ map: t })); p.position.set(x, y, s * zHalf); p.rotation.y = s > 0 ? 0 : Math.PI; g.add(p); (g.userData.liv || (g.userData.liv = [])).push(p); } };
  const wheelSet = (K, xs, zHalf, r = 0.52) => { for (const x of xs) for (const s of [1, -1]) { K.cyl(r, r, 0.34, TYRE, x, r, s * zHalf, 14, Math.PI / 2); K.cyl(r * 0.5, r * 0.5, 0.36, HUB, x, r, s * zHalf, 10, Math.PI / 2); } };
  // a DAF-like cab-over tractor: the cab ends at x = nose, the fifth wheel sits behind it
  function tractor(K, nose, col) {
    const x = nose - 1.15;
    K.box(2.3, 2.1, 2.46, col, x, 2.15, 0); K.box(2.1, 0.5, 2.4, col, x - 0.1, 3.4, 0); K.box(1.6, 0.42, 2.3, col, x - 0.35, 3.78, 0, 0, 0, 0.16); // cab, roof, wind deflector
    K.box(0.06, 0.95, 2.1, GL, nose + 0.005, 2.55, 0); for (const s of [1, -1]) K.box(0.9, 0.7, 0.05, GL, x + 0.35, 2.55, s * 1.235); // windscreen and door glass
    K.box(0.08, 0.75, 1.9, 0x2a2e34, nose + 0.01, 1.55, 0); for (let i = 0; i < 3; i++) K.box(0.1, 0.07, 1.7, CHROME, nose + 0.02, 1.34 + i * 0.2, 0); // grille
    K.box(0.3, 0.42, 2.5, 0x2a2e34, nose - 0.1, 0.78, 0); for (const s of [1, -1]) { K.box(0.08, 0.2, 0.42, 0xfff6d8, nose + 0.06, 0.82, s * 0.92); K.box(0.12, 0.5, 0.12, 0x2a2e34, nose - 0.25, 2.75, s * 1.42); K.box(0.06, 0.42, 0.26, GL, nose - 0.25, 2.75, s * 1.5); K.box(0.7, 0.5, 0.5, 0x2a2e34, x - 0.2, 0.75, s * 1.02); }
    K.box(3.4, 0.36, 1.0, 0x2a2c30, x - 1.9, 0.86, 0); for (const s of [1, -1]) K.cyl(0.3, 0.3, 1.1, CHROME, x - 2.0, 0.78, s * 0.95, 12, 0, 0, Math.PI / 2); K.cyl(0.07, 0.07, 1.9, CHROME, x - 1.35, 2.9, 1.0, 8); // chassis, tanks, exhaust
    wheelSet(K, [x + 0.25, x - 3.3], 1.08);
  }
  function rearEnd(K, g, x, top, zh = 1.24) { // doors, the red and yellow chevrons, the underrun bar
    K.box(0.05, top - 1.25, zh * 2 - 0.1, 0xe8e6e0, x - 0.01, (top + 1.25) / 2, 0); K.box(0.07, top - 1.3, 0.05, 0x6a6e74, x - 0.02, (top + 1.25) / 2, 0);
    for (let i = 0; i < 6; i++) K.box(0.06, 0.2, zh * 2 / 6, i % 2 ? 0xe8202a : 0xf2c31a, x - 0.03, 1.12, -zh + zh / 6 + i * zh / 3);
    K.box(0.12, 0.14, zh * 2, 0x2a2c30, x - 0.05, 0.62, 0); tail(g, x - 0.05, 0.92, [zh - 0.22, -zh + 0.22], 0.36, 0.2);
  }
  function makeTruck(kind, i) {
    const g = new THREE.Group(), K = deps.kit(), nose = 8.2, cols = [0x2a5a9a, 0xc8402a, 0x2f7a4a, 0xf2efe6, 0xe8a020], col = cols[i % cols.length];
    tractor(K, nose, kind === 'tank' ? 0xf2efe6 : col);
    const x0 = -8.2, x1 = 4.5, L = x1 - x0, cx = (x0 + x1) / 2; // the trailer
    K.box(L, 0.3, 2.3, 0x2a2c30, cx, 1.1, 0); wheelSet(K, [x0 + 1.5, x0 + 2.85, x0 + 4.2], 1.08); for (const s of [1, -1]) K.box(4.2, 0.08, 0.5, 0x2a2c30, x0 + 2.85, 1.18, s * 1.06); K.box(0.18, 0.9, 0.18, 0x2a2c30, x1 - 2.6, 0.6, 0.6); K.box(0.18, 0.9, 0.18, 0x2a2c30, x1 - 2.6, 0.6, -0.6);
    if (kind === 'box') { const B = [['ALBERT KAAS', 'Elke dag vers', '#1a6ab8', '#ffffff'], ['KAASLAND LOGISTIEK', 'Kipkruidenkwartier · Europa', '#f2efe6', '#c8102e'], ['DE HARING VERS', 'Vis uit Kroketkade', '#12506a', '#ffe14a'], ['SPEKSLAGER & ZN', 'Worst op wielen', '#8a1a1a', '#fff2c8']][i % 4];
      K.box(L, 2.75, 2.5, parseInt(B[2].slice(1), 16), cx, 2.65, 0); K.box(L + 0.02, 0.1, 2.52, 0x8a8e94, cx, 1.3, 0); K.box(L + 0.02, 0.08, 2.52, 0x8a8e94, cx, 4.02, 0); rearEnd(K, g, x0, 4.0);
      const m = K.build(); m.castShadow = true; g.add(m); livery(g, B[0], B[1], B[2], B[3], L - 1.2, 2.3, cx, 2.65, 1.262); }
    else if (kind === 'tank') { K.cyl(1.22, 1.22, L - 0.4, 0xc8ccd2, cx, 2.5, 0, 18, 0, 0, Math.PI / 2); for (const dx of [-4.5, -1.5, 1.5, 4.5]) K.cyl(1.25, 1.25, 0.12, 0x9a9ea6, cx + dx, 2.5, 0, 18, 0, 0, Math.PI / 2); K.box(L - 1, 0.12, 0.6, 0x8a8e94, cx, 3.76, 0); for (const dx of [-3, 0, 3]) K.cyl(0.3, 0.3, 0.16, 0x8a8e94, cx + dx, 3.86, 0, 10);
      K.box(0.1, 0.5, 2.2, 0x2a2c30, x0 + 0.1, 1.4, 0); for (let k = 0; k < 6; k++) K.box(0.06, 0.2, 0.4, k % 2 ? 0xe8202a : 0xf2c31a, x0 - 0.02, 1.12, -1.0 + k * 0.4); tail(g, x0 - 0.02, 0.92, [0.95, -0.95], 0.36, 0.2);
      const m = K.build(); m.castShadow = true; g.add(m); livery(g, 'KAASMELK', 'Vers van de polder', '#e8ecf0', '#1a6ab8', 6.5, 1.3, cx, 2.55, 1.24); }
    else { const cc = [0xc8402a, 0x2a5a9a, 0xe8a020, 0x3a7a4a][i % 4]; K.box(L - 0.3, 2.6, 2.44, cc, cx, 2.55, 0); for (let rx = x0 + 0.5; rx < x1 - 0.3; rx += 0.42) for (const s of [1, -1]) K.box(0.16, 2.4, 0.05, cc, rx, 2.55, s * 1.245); K.box(L - 0.2, 0.14, 2.5, 0x4a4e54, cx, 1.28, 0); K.box(L - 0.2, 0.12, 2.5, 0x4a4e54, cx, 3.88, 0); rearEnd(K, g, x0 + 0.1, 3.85);
      const m = K.build(); m.castShadow = true; g.add(m); livery(g, ['KAASLINE', 'DOKKEN LLOYD', 'ABDAVISSIES & CO', 'CMA KGM'][i % 4], null, '#' + cc.toString(16).padStart(6, '0'), '#ffffff', 5.5, 1.3, cx, 3.0, 1.275); }
    trackEngine(g, 'truck'); return { g, half: 8.3 };
  }
  function makeCoach() { // a touring car: the Kaasliner to Costa del Kaas
    const g = new THREE.Group(), K = deps.kit(), L = 12, c = 0xf4f2ec;
    K.box(L, 2.5, 2.5, c, 0, 2.0, 0); K.box(L - 0.4, 0.5, 2.4, c, -0.1, 3.42, 0); K.box(L + 0.02, 0.5, 2.52, 0xff8a1c, 0, 1.35, 0); K.box(L + 0.02, 0.14, 2.52, 0x1a2a5a, 0, 1.7, 0);
    for (const s of [1, -1]) K.box(L - 2.4, 0.95, 0.05, GL, -0.4, 2.62, s * 1.26); K.box(0.06, 1.5, 2.3, GL, L / 2 + 0.01, 2.35, 0); K.box(0.06, 0.8, 2.0, GL, -L / 2 - 0.01, 2.7, 0);
    for (const s of [1, -1]) { K.box(0.08, 0.2, 0.44, 0xfff6d8, L / 2 + 0.04, 1.0, s * 0.9); K.box(0.14, 0.5, 0.14, 0x2a2e34, L / 2 - 0.2, 3.0, s * 1.42); }
    K.box(0.3, 0.4, 2.52, 0x2a2e34, L / 2 - 0.1, 0.72, 0); K.box(0.3, 0.4, 2.52, 0x2a2e34, -L / 2 + 0.1, 0.72, 0); K.box(1.6, 0.3, 1.2, 0xd8d4cc, -3, 3.8, 0); wheelSet(K, [4.1, -3.3, -4.5], 1.1, 0.5);
    const m = K.build(); m.castShadow = true; g.add(m); tail(g, -L / 2 - 0.03, 1.15, [0.95, -0.95], 0.4, 0.3);
    livery(g, 'KAASLINER', 'Costa del Kaas · elke vrijdag', '#f4f2ec', '#ff8a1c', 6, 0.62, -0.4, 1.72, 1.268);
    trackEngine(g, 'truck'); return { g, half: 6.1 };
  }
  function makeCaravanCombo() { // a family car towing the sleurhut: where there is a Dutch motorway, there is a caravan
    const g = new THREE.Group(), car = deps.makeCar({ model: [2, 0, 4][Math.floor(Math.random() * 3)], paint: [0x6a6e74, 0xf0f0ec, 0x1f3c6a, 0xa8202a][Math.floor(Math.random() * 4)] }), ch = car.userData.half; car.position.x = 3.4; g.add(car);
    const K = deps.kit(), cx = -1.9; K.box(4.4, 1.9, 2.1, 0xf6f4ee, cx, 1.55, 0); K.box(4.0, 0.3, 2.0, 0xf6f4ee, cx, 2.6, 0); K.box(4.42, 0.22, 2.12, 0x2a8ad8, cx, 1.25, 0); K.box(4.42, 0.08, 2.12, 0xe8a020, cx, 1.02, 0);
    for (const s of [1, -1]) { K.box(1.3, 0.6, 0.05, GL, cx + 0.6, 1.95, s * 1.06); K.box(0.7, 0.6, 0.05, GL, cx - 1.2, 1.95, s * 1.06); } K.box(0.05, 0.7, 1.4, GL, cx + 2.21, 1.95, 0); K.box(0.05, 0.6, 1.2, GL, cx - 2.21, 2.0, 0);
    K.box(1.5, 0.08, 0.08, 0x2a2c30, cx + 2.9, 0.55, 0); K.box(0.5, 0.5, 0.7, 0xd8d4cc, cx + 2.5, 0.85, 0); wheelSet(K, [cx - 0.2], 1.0, 0.34); K.box(0.3, 0.2, 1.6, 0xf6f4ee, cx - 0.2, 2.85, 0); // towbar, gas locker, wheels, roof vent
    const m = K.build(); m.castShadow = true; g.add(m); tail(g, cx - 2.24, 0.95, [0.85, -0.85]); tail(car, -ch - 0.02, 0.74, [0.55, -0.55], 0.3, 0.12);
    return { g, half: 5.6 };
  }
  // the far carriageway: cheap little cars coming the other way, there to be seen
  function farCar(i) {
    const g = new THREE.Group(), K = deps.kit(), c = [0xc8102e, 0xf2e8c8, 0x1f4fa0, 0x2d2d2d, 0xd8d8d8, 0x2f6a3a, 0xe8b020, 0x7a2a5a][i % 8], van = i % 4 === 3;
    K.box(van ? 4.8 : 4.2, van ? 1.5 : 0.75, 1.8, c, 0, van ? 1.1 : 0.7, 0); if (!van) { K.box(2.2, 0.6, 1.6, c, -0.2, 1.3, 0); K.box(2.25, 0.42, 1.5, GL, -0.2, 1.3, 0); K.box(2.0, 0.44, 1.62, GL, -0.2, 1.3, 0); } else K.box(0.06, 0.6, 1.6, GL, 2.41, 1.35, 0);
    for (const x of [1.35, -1.35]) for (const s of [1, -1]) K.cyl(0.33, 0.33, 0.24, TYRE, x, 0.33, s * 0.86, 10, Math.PI / 2);
    const m = K.build(); g.add(m); const hl = new THREE.MeshBasicMaterial({ color: 0xfff4c8 }); for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.32), hl); q.position.set(van ? 2.42 : 2.12, 0.72, s * 0.62); g.add(q); }
    g.rotation.y = Math.PI; return g;
  }
  // ---- flitsers (Tristan 2026-11-26): flitspalen on the verge and unmarked vans with a camera in the back, parked on the
  // vluchtstrook. Eddy can't see one without saying something, in Dutch or in Hebrew. Past one faster than 120 and it
  // flashes (a fine); sound the claxon at one and it is bonus Wilders on the trip.
  const RLI = '⁧', PDI = '⁩';
  const RANT_NL = ['Godverdomme, wéér een flitspaal!', 'Kutflitsers! Dieven met een camera!', 'Klootzakken! Ik betaal al erfpacht!', 'Rot op met je kastje, eikel!', 'Stelletje zakkenvullende lulhannesen!', 'Honderdtwintig is voor bejaarden, sukkels!', 'Flits je moeder, lul!', 'Kijk ze staan, die hufters. Langs de vluchtstrook nog wel.'];
  const RANT_HE = [['בן זונה!', 'ben zona!', 'klootzak!'], ['כוס אמק, עוד מצלמה!', 'kus emek, od matslema!', 'godverdomme, nog een camera!'], ['לך תזדיין עם המצלמה שלך!', 'lech tizdayen im hamatslema shelcha!', 'rot op met je camera!'], ['יא מניאק, אני רק נוסע עם פפריקה!', "ya manyak, ani rak nose'a im paprika!", 'klootzak, ik rij alleen maar met paprika!'], ['בני זונות, גנבים עם רישיון!', 'bnei zonot, ganavim im rishayon!', 'klootzakken, dieven met een vergunning!'], ['חרא של מדינה!', 'chara shel medina!', 'kutland!'], ['מה אתם רוצים מהחיים שלי, יא זבל?!', 'ma atem rotsim mehachayim sheli, ya zevel?!', 'wat willen jullie van mijn leven, stuk vuil?!']];
  const HONK_NL = ['TOEEET! Krijg de klere, flitsmeneer!', 'TOET! Flits dit, klootzak!', 'TOET TOET! Groeten van Eddy, lul!', 'TOEEET! Koffie over je broek? Mooi zo, eikel!'];
  const HONK_HE = [['תאכל חרא, בן זונה!', 'tochal chara, ben zona!', 'vreet stront, klootzak!'], ['יאללה ביי, יא מניאק!', 'yalla bye, ya manyak!', 'doei doei, eikel!'], ['כוס אמק, תתעוררו שם!', "kus emek, tit'oreru sham!", 'godverdomme, wakker worden daar!']];
  const cams = []; let rantT = 0;
  const rantEl = document.createElement('div'); rantEl.id = 'ritRant'; document.body.appendChild(rantEl);
  { const st = document.createElement('style'); st.textContent = `#ritRant{position:fixed;left:50%;bottom:118px;transform:translateX(-50%);z-index:10;display:none;max-width:min(520px,88vw);padding:8px 16px 9px;border-radius:16px 16px 16px 4px;text-align:center;color:#07304f;font:700 15px/1.3 "Segoe UI",Tahoma,Rubik,Arial,sans-serif;background:linear-gradient(180deg,rgba(255,255,255,.96),rgba(226,244,255,.94) 50%,rgba(204,236,255,.94) 52%,rgba(232,248,255,.96));box-shadow:0 0 0 2px rgba(80,170,230,.6),0 8px 22px rgba(0,40,80,.4);pointer-events:none}
#ritRant small{display:block;font-weight:400;font-size:12px;color:#3a6a8a}#ritRant b{color:#b8501a}#ritRant .he{font-size:18px;direction:rtl;unicode-bidi:isolate}
body.touch #ritRant{bottom:calc(196px + env(safe-area-inset-bottom));font-size:13.5px}`; document.head.appendChild(st); }
  function rant(set, extra) { const he = Math.random() < 0.4, pool = typeof set === 'object' ? (he ? set.he : set.nl) : set === 'honk' ? (he ? HONK_HE : HONK_NL) : he ? RANT_HE : RANT_NL, l = pool[Math.floor(Math.random() * pool.length)];
    rantEl.innerHTML = (Array.isArray(l) ? `<span class="he">${RLI}${l[0]}${PDI}</span><small>${l[1]} · ${l[2]}</small>` : l) + (extra ? `<small><b>${extra}</b></small>` : ''); rantEl.style.display = 'block'; rantT = 3.4; }
  const pol = createSnelPolitie({ shoved: () => spillCrate(), fineMul: deps.fineMul, THREE, kit: deps.kit, lam: deps.lam, makeCar: deps.makeCar, beep: deps.beep, toast: deps.toast, rant: (set, extra) => rant(set, extra), nightK: deps.nightK, cars: () => cars, Z0, LW, SEDGE, NEDGE, X0,
    onPolice: (k, data) => { if (k === 'escape' && R.kp) R.kp.calm(); if (k === 'escape' && R.gv && data && data.how !== 'afrit') { R.gv.calm(); deps.toast('THEY GIVE UP', `The gold of all Kaasland, and they go for coffee. Now quietly to <b>${exitName(R.trip.exit)}</b>.`, 4); } ev('police', { kind: k, ...data }); if (deps.onPolice) try { deps.onPolice(k, data); } catch (e) { console.error(e); } } });
  const polInfo = () => ({ B: veh.B, van: (R.opts.van && R.opts.van.name) || 'Oofmobiel', route: R.phase === 'aring' ? 'A10' : R.route.a, to: R.opts.to });
  const polLater = (why, ms) => { const ph = R.phase; setTimeout(() => { if (R.active && !R.over && R.phase === ph && (ph === 'ring' || (rp && rp.van.on))) pol.trigger(why, polInfo()); }, ms); }; // (they radio it through first; not once he is off that road)
  // ---- cruise control and bananas (2026-11-30). C sets the cruise to the speed you are doing (+ and - change it by 5 km/u,
  // the brake or a crash switches it off: js/bikes.js holds the speed). B throws a banana out of the passenger window: on the
  // lens of a flitsbus it blinds it for the rest of the trip, but the two agents inside may well come after you.
  const BAN_NL = ['Hap, slik, weg, flitsmeneer!', 'Eet smakelijk, klootzak!', 'Vitamientjes voor de camera!', 'Banaan op je lens, lul! Flits dat maar!', 'Kijk maar eens door een banaan, sukkels!'];
  const BAN_HE = [['תאכל בננה, יא קוף!', 'tochal banana, ya kof!', 'vreet een banaan, aap!'], ['קח בננה, בן זונה!', 'kach banana, ben zona!', 'pak aan, een banaan, klootzak!'], ['תצלם את זה, יא אפס!', 'tetsalem et ze, ya efes!', 'fotografeer dát maar, nul!']];
  const BLIND_NL = ['Haha! Flits maar, met je banaan voor je oog!', 'Honderdveertig en hij ziet NIKS! Banaan, bitches!', 'Kijk ze zitten, achter hun bananenscherm!'];
  const BLIND_HE = [['הוא לא רואה כלום, יא מטומטמים!', "hu lo ro'e klum, ya metumtamim!", 'hij ziet niks, idioten!'], ['בננה בעין, חחח!', 'banana ba-ayin, chachacha!', 'banaan in je oog, hahaha!']];
  const banGeo = (() => { const g = new THREE.TorusGeometry(0.17, 0.05, 6, 12, 2.3); g.rotateZ(-1.15); return g; })(), banMat = deps.lam({ color: 0xf2d43a }), tipMat = deps.lam({ color: 0x4a3420 });
  const tipGeo = new THREE.SphereGeometry(0.045, 5, 4);
  function makeBanana() { const g = new THREE.Group(), m = new THREE.Mesh(banGeo, banMat); m.castShadow = true; g.add(m); for (const a of [-1.15, 1.15]) { const t = new THREE.Mesh(tipGeo, tipMat); t.position.set(0.17 * Math.cos(a), 0.17 * Math.sin(a), 0); g.add(t); } return g; }
  const flying = []; // { g, vx, vy, vz, t }
  function cruiseOff(why) { if (!veh || !veh.cruise) return; const was = veh.cruise.on; veh.cruise.on = false; if (was && why) { deps.beep(520, 0.06, 'triangle', 0.04); setTimeout(() => deps.beep(390, 0.08, 'triangle', 0.04), 70); } }
  function toggleCruise() {
    if (!R.active || R.over || R.phase === 'fade' || !veh || deps.fiets.current !== veh) return; const cc = veh.cruise;
    if (cc.on) { cruiseOff('knop'); return; }
    const kmh = Math.abs(veh.B.v) * 3.6; if (kmh < 30 || veh.B.v < 0) { deps.toast('CRUISE CONTROL', 'Only from 30 km/u, going forwards.', 1.8); return; }
    cc.v = Math.round(kmh) / 3.6; cc.on = true; deps.beep(660, 0.06, 'triangle', 0.04); setTimeout(() => deps.beep(880, 0.08, 'triangle', 0.04), 70);
    if (!R.ccTold) { R.ccTold = true; deps.toast('CRUISE CONTROL', `Holding ${Math.round(kmh)} km/u. <b>+</b>/<b>−</b> 5 km/u, brake or <b>C</b> to switch it off. (The flitser takes 3 km/u off what it measures. Just saying.)`, 4); }
  }
  function cruiseAdj(d) { const cc = veh && veh.cruise; if (!cc || !cc.on) return; cc.v = Math.max(30 / 3.6, Math.min(veh.k.vmax, cc.v + d / 3.6)); deps.beep(d > 0 ? 880 : 520, 0.04, 'triangle', 0.03); }
  function throwBanana() {
    if (!R.active || R.over || (R.phase !== 'ring' && R.phase !== 'aring') || !veh || deps.fiets.current !== veh) return;
    if (!(R.bananas > 0)) { deps.toast('OP', 'No bananas left. Pa ate the last one at the warehouse.', 1.8); return; }
    R.bananas--; const B = veh.B, fx = Math.sin(B.h), fz = Math.cos(B.h), rx = -fz, rz = fx, g = makeBanana(), y0 = van.position.y + 1.7;
    g.position.set(B.x + rx * 1.1 + fx * 0.6, y0, B.z + rz * 1.1 + fz * 0.6); const onA10 = R.phase === 'aring'; (onA10 ? scene : strip).add(g);
    let vr = 7, vy = 4.2; // out of the window and up; a flitsbus ahead on the right gets a little help with the aim
    const tgt = cams.find((c) => c.kind === 'bus' && !c.dead && c.x - 2.4 - B.x > 8 && c.x - 2.4 - B.x < 75 && B.v > 3);
    if (tgt) { const t = (tgt.x - 2.3 - g.position.x) / Math.max(4, B.v * 0.92), side = (SEDGE - 1.25 + 0.3) - g.position.z; vr = Math.max(0.5, Math.min(16, side / t)); vy = Math.max(1.5, Math.min(13, (4.9 * t * t - (y0 - 1.45)) / t)); } // (the lens: behind the rear window)
    if (onA10 && rp) { const c = rp.cams.find((q) => q.kind === 'bus' && !q.dead); if (c && B.v > 3) { const [lx, lz] = rp.lens(c), dx = lx - g.position.x, dz = lz - g.position.z, on = dx * fx + dz * fz, side = dx * rx + dz * rz; if (on > 7 && on < 75) { const t = on / Math.max(4, B.v * 0.92); vr = Math.max(0.5, Math.min(16, side / t)); vy = Math.max(1.5, Math.min(13, 4.9 * t - (y0 - 1.45) / t)); } } } // the same on the A10, whichever way it bends
    flying.push({ g, y0: onA10 ? van.position.y : 0, vx: fx * B.v * 0.92 + rx * vr, vy, vz: fz * B.v * 0.92 + rz * vr, t: 0, spin: 9 + Math.random() * 6 });
    deps.beep(300, 0.05, 'triangle', 0.04);
  }
  // a Kaasla shoves the van in a kaping: a crate goes out of the back doors and tumbles down the A10 (Mo's hidden compartment holds them)
  let crateGeo = null, crateMat = null, barGeo = null, barMat = null; // (a gold bar: js/goudvlucht.js)
  function spillCrate() {
    const gv = R.gv; if (R.over || (gv ? !gv.spill() : !R.kpo || !R.kp || (R.opts.van && R.opts.van.hidden) || !R.kp.spill())) return; const n = gv ? gv.V.n : R.kp.carried, B = veh.B, fx = Math.sin(B.h), fz = Math.cos(B.h); if (!gv) R.kpLost = (R.kpLost || 0) + 1;
    if (!crateGeo) { crateGeo = new THREE.BoxGeometry(0.85, 0.6, 0.85); const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#c08e4e'; x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 4; i++) { x.fillStyle = ['#c99a5a', '#b98646', '#cfa264', '#bd8c4c'][i]; x.fillRect(0, i * 32 + 1, 128, 29); } x.fillStyle = '#8f6430'; x.fillRect(0, 0, 14, 128); x.fillRect(114, 0, 14, 128); x.fillStyle = '#b8321f'; x.font = '900 25px Arial, sans-serif'; x.textAlign = 'center'; x.fillText('KRUID', 64, 73);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; crateMat = deps.lam({ map: t }); }
    if (gv && !barGeo) { barGeo = new THREE.BoxGeometry(1.0, 0.34, 0.5); barMat = deps.lam({ color: 0xf0c038, emissive: 0x6a4a00 }); }
    const g = new THREE.Mesh(gv ? barGeo : crateGeo, gv ? barMat : crateMat); g.position.set(B.x - fx * 2.4, van.position.y + 1.5, B.z - fz * 2.4); g.rotation.y = B.h; scene.add(g);
    const side = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 1.5), on = B.v + 6; /* up and past the van first, where the camera sees it, then it bounces away behind him */ flying.push({ g, crate: 0.32, hops: 2, y0: van.position.y, vx: fx * on - fz * side, vy: 4.6, vz: fz * on + fx * side, t: 0, spin: 5 + Math.random() * 4 });
    deps.beep(150, 0.16, 'square', 0.05); setTimeout(() => deps.beep(110, 0.22, 'sawtooth', 0.04), 110);
    if (gv) { deps.toast('GOUD KWIJT!', n ? `A gold bar slides over the A10. <b>${n}</b> left. Stay away from their bumpers.` : 'That was the last bar. The van is empty.', 2.6); return; }
    deps.toast('KRAT KWIJT!', n ? `The shove knocked a crate out of the back. <b>${n}</b> left. Stay away from their bumpers.` : 'That was the last one. The van is empty.', 2.4);
  }
  function bananas(dt) {
    for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i], p = f.g.position; f.t += dt;
      if (f.vy !== null) { f.vy -= 9.81 * dt; p.x += f.vx * dt; p.y += f.vy * dt; p.z += f.vz * dt; f.g.rotation.z += f.spin * dt; f.g.rotation.y += f.spin * 0.4 * dt;
        if (f.crate) { if (p.y <= f.y0 + f.crate) { p.y = f.y0 + f.crate; if (f.hops-- > 0) { f.vy = 1.4 + f.hops; f.vx *= 0.55; f.vz *= 0.55; } else { f.vy = null; f.g.rotation.set(0, f.g.rotation.y, 0); } } if (f.t > 14) { f.g.removeFromParent(); flying.splice(i, 1); } continue; }
        const hit = R.phase === 'aring' ? rp && rp.cams.find((c) => { if (c.kind !== 'bus' || c.dead) return false; const [a, b] = rp.onBus(c, p.x, p.z); return a > -2.7 && a < 0.6 && Math.abs(b) < 1.25 && p.y < 2.1; }) : cams.find((c) => c.kind === 'bus' && !c.dead && p.x > c.x - 2.7 && p.x < c.x + 0.6 && Math.abs(p.z - (SEDGE - 1.25)) < 1.25 && p.y < 2.1);
        if (hit) { f.g.removeFromParent(); flying.splice(i, 1); blind(hit); continue; }
        if (p.y <= f.y0 + 0.05) { p.y = f.y0 + 0.05; f.vy = null; f.g.rotation.set(Math.PI / 2, 0, Math.random() * 6); } } // splat on the road
      if (f.t > 14 || Math.hypot(p.x - veh.B.x, p.z - veh.B.z) > 260) { f.g.removeFromParent(); flying.splice(i, 1); }
    }
  }
  function blind(c) {
    c.dead = true; const s = makeBanana(); s.position.set(-2.37, 1.42, 0.3); s.rotation.set(0, Math.PI / 2, 0.4); s.scale.setScalar(1.3); s.userData.banana = true; c.g.add(s);
    deps.beep(180, 0.08, 'square', 0.05); setTimeout(() => deps.beep(1200, 0.05, 'square', 0.04), 90);
    rant({ nl: BAN_NL, he: BAN_HE }, 'Banaan op de lens: deze flitsbus ziet niks meer'); if (deps.onBanana) deps.onBanana();
    if (!pol.on && Math.random() < 0.2) polLater('banaan', 1500); // the two agents inside did not find it funny
  }
  addEventListener('keydown', (e) => {
    if (!R.active || R.over || e.repeat || state.inDialogue || state.inPC || (deps.isPaused && deps.isPaused())) return;
    if (e.code === 'KeyC') { e.preventDefault(); toggleCruise(); }
    else if (e.code === 'KeyB') { e.preventDefault(); throwBanana(); }
    else if (e.code === 'Equal' || e.code === 'NumpadAdd') cruiseAdj(5);
    else if (e.code === 'Minus' || e.code === 'NumpadSubtract') cruiseAdj(-5);
  });
  // the touch buttons, above the gas pedal (js/bikes.js #fts): CRUISE and a banana
  { const st = document.createElement('style'); st.textContent = `#ritBtns{position:fixed;right:max(16px,env(safe-area-inset-right));bottom:164px;z-index:10;display:none;flex-direction:column;gap:8px}
body.touch.ritting #ritBtns{display:flex}#ritBtns div{width:104px;height:42px;border-radius:21px;display:flex;align-items:center;justify-content:center;color:#fff;font:800 12px Rubik,Arial,sans-serif;text-shadow:0 1px 0 rgba(0,0,0,.6);border:2px solid rgba(255,226,170,.8);box-shadow:0 4px 10px rgba(0,0,0,.4);background:linear-gradient(180deg,rgba(90,60,36,.8),rgba(40,24,14,.85) 50%,rgba(28,16,8,.9) 51%);touch-action:none;user-select:none;-webkit-user-select:none}
#ritBtns div.on{background:linear-gradient(180deg,#8fd36a,#3f8f2a 50%,#2f7a1e 51%)}#ritBtns .ban{background:linear-gradient(180deg,#ffe98a,#e8b81a 50%,#c8981a 51%);color:#4a3008;text-shadow:0 1px 0 rgba(255,255,255,.5)}
@media (max-height:420px){#ritBtns{bottom:140px}}`; document.head.appendChild(st); }
  const btns = document.createElement('div'); btns.id = 'ritBtns'; btns.innerHTML = '<div id="ritCC">CRUISE</div><div id="ritBan" class="ban">🍌 BANAAN</div>'; document.body.appendChild(btns);
  btns.addEventListener('pointerdown', (e) => { const b = e.target.closest('div[id]'); if (!b) return; e.preventDefault(); e.stopPropagation(); if (b.id === 'ritCC') toggleCruise(); else if (b.id === 'ritBan') throwBanana(); });
  btns.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  function btnState() { const c = document.getElementById('ritCC'), b = document.getElementById('ritBan'), on = !!(veh && veh.cruise && veh.cruise.on); c.classList.toggle('on', on); const t = on ? `CRUISE ${Math.round(veh.cruise.v * 3.6)}` : 'CRUISE'; if (c.textContent !== t) c.textContent = t; const bt = `🍌 BANAAN ×${R.bananas | 0}`; if (b.textContent !== bt) b.textContent = bt; }
  function makeFlitspaal() { const g = new THREE.Group(), K = deps.kit(); K.cyl(0.14, 0.18, 3.0, 0x6a6e74, 0, 1.5, 0, 10); K.box(0.62, 0.95, 0.62, 0x7a7e84, 0, 3.4, 0); K.box(0.66, 0.16, 0.66, 0xf2c31a, 0, 3.0, 0); K.box(0.66, 0.1, 0.66, 0x1a1a1a, 0, 3.86, 0);
    for (const [y, r] of [[3.58, 0.13], [3.26, 0.1]]) K.cyl(r, r, 0.08, 0x16161a, -0.32, y, 0, 12, 0, 0, Math.PI / 2); K.box(0.9, 0.05, 0.9, 0x9a9690, 0, 0.03, 0); const m = K.build(); m.castShadow = true; g.add(m); return g; }
  function makeFlitsbus() { // an unmarked grey van, back doors to the traffic, the camera behind the rear window and a radar on a tripod beside it
    const g = new THREE.Group(), K = deps.kit(), c = 0x5a5e66;
    K.box(4.6, 1.5, 1.9, c, 0, 1.15, 0); K.box(1.3, 0.9, 1.85, c, 1.6, 0.85, 0); K.box(0.06, 0.6, 1.6, GL, 2.27, 1.45, 0); for (const s of [1, -1]) K.box(0.9, 0.5, 0.05, GL, 1.3, 1.5, s * 0.96);
    K.box(0.05, 0.62, 1.5, GL, -2.31, 1.45, 0); K.box(0.3, 0.3, 0.4, 0x16161a, -2.2, 1.4, 0.3); K.cyl(0.11, 0.11, 0.16, 0x2a4a6a, -2.36, 1.4, 0.3, 12, 0, 0, Math.PI / 2); // the lens behind the glass
    K.box(0.3, 0.3, 2.0, 0x2a2c30, -2.28, 0.5, 0); for (const x of [1.45, -1.45]) for (const s of [1, -1]) K.cyl(0.36, 0.36, 0.26, TYRE, x, 0.36, s * 0.9, 12, Math.PI / 2);
    for (const a of [0, 2.1, 4.2]) K.cyl(0.025, 0.025, 1.3, 0x2a2c30, -3.4 + Math.cos(a) * 0.28, 0.6, 1.5 + Math.sin(a) * 0.28, 5, Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); K.box(0.4, 0.3, 0.3, 0x3a3e44, -3.4, 1.35, 1.5); K.cyl(0.1, 0.1, 0.1, 0x16161a, -3.62, 1.35, 1.5, 10, 0, 0, Math.PI / 2); // the radar on its tripod
    K.cyl(0.05, 0.22, 0.6, 0xff6a1a, -4.6, 0.3, 0.9, 8); K.cyl(0.05, 0.22, 0.6, 0xff6a1a, -6.2, 0.3, 0.4, 8); // two cones, for form's sake
    const m = K.build(); m.castShadow = true; g.add(m); return g; }
  // ---- matrix signs and wegwerkzaamheden, the Dutch way (Tristan 2026-11-26): LED boards over each lane that count the
  // speed down (90, 70 in a red ring), then the white arrow that sends the lane left, then the red cross over the closed
  // lane, and "einde" after the works; amber lights flash in the corners. On the road: yellow warning signs on the
  // verge, a taper of bakens, the pijlwagen with its lit arrow and crash cushion, schrikhekken, a digger, men in orange.
  const LED = {}, blinkA = [], blinkB = [];
  function led(key) {
    if (LED[key]) return LED[key];
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
    c.fillStyle = '#060606'; c.fillRect(0, 0, 128, 128); c.lineCap = c.lineJoin = 'round'; c.shadowBlur = 7;
    const stroke = (col, w, pts) => { c.strokeStyle = col; c.shadowColor = col; c.lineWidth = w; c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
    if (/^\d+$/.test(key)) { c.strokeStyle = '#ff2a1a'; c.shadowColor = '#ff2a1a'; c.lineWidth = 11; c.beginPath(); c.arc(64, 64, 50, 0, 7); c.stroke(); c.fillStyle = '#ffffff'; c.shadowColor = '#ffffff'; c.font = `900 ${key.length > 2 ? 50 : 62}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(key, 64, 68); }
    else if (key === 'arrow') { stroke('#ffffff', 15, [[100, 26], [34, 96]]); stroke('#ffffff', 15, [[30, 52], [30, 100], [78, 100]]); } // the lane ends: move over to the left
    else if (key === 'cross') { stroke('#ff2a1a', 17, [[26, 26], [102, 102]]); stroke('#ff2a1a', 17, [[102, 26], [26, 102]]); }
    else if (key === 'green') { stroke('#3aff5a', 15, [[64, 20], [64, 100]]); stroke('#3aff5a', 15, [[34, 70], [64, 104], [94, 70]]); }
    else if (key === 'end') { c.strokeStyle = '#ffffff'; c.shadowColor = '#ffffff'; c.lineWidth = 8; c.beginPath(); c.arc(64, 64, 48, 0, 7); c.stroke(); for (const d of [-9, 0, 9]) stroke('#ffffff', 4, [[98 + d, 30 + d], [30 + d, 98 + d]]); }
    c.shadowBlur = 0; c.fillStyle = '#060606'; for (let i = 0; i < 128; i += 6) { c.fillRect(i, 0, 1.6, 128); c.fillRect(0, i, 128, 1.6); } // the dots of an LED board
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return (LED[key] = new THREE.MeshBasicMaterial({ map: t, fog: false }));
  }
  const amber = new THREE.MeshBasicMaterial({ color: 0xffb41a, fog: false });
  // one board over a lane: the black housing (kit), the LED face, and the four flashers when it warns
  function matrixBoard(parent, K, key, x, y, z, flash, S = 1.7) {
    const F = S - 0.2, e = S / 2 - 0.23;
    K.box(0.34, S, S, 0x121214, x, y, z); K.box(0.5, 0.08, S + 0.1, 0x121214, x - 0.2, y + S / 2 + 0.04, z); K.box(0.2, 0.5, 0.2, 0x8a8e94, x + 0.05, y + S / 2 + 0.2, z); // housing, sun hood, hanger
    const f = new THREE.Mesh(new THREE.PlaneGeometry(F, F), led(key)); f.position.set(x - 0.18, y, z); f.rotation.y = -Math.PI / 2; parent.add(f);
    if (flash) [[e, e], [-e, -e], [e, -e], [-e, e]].forEach(([dy, dz], i) => { const q = new THREE.Mesh(new THREE.CircleGeometry(S * 0.07, 10), amber); q.position.set(x - 0.185, y + dy, z + dz); q.rotation.y = -Math.PI / 2; parent.add(q); (i < 2 ? blinkA : blinkB).push(q); });
  }
  // a signaalportaal: two posts and a beam across the three lanes (zc: the middle lane, in the parent's own coordinates)
  function portal(parent, K, x, zc, keys, flash) {
    const zA = zc - LW * 1.5 - 1.4, zB = zc + LW * 1.5 + 3.4, c = 0x9a9ea6;
    for (const z of [zA, zB]) { K.box(0.3, 8.0, 0.3, c, x, 4.0, z); K.box(1.0, 0.3, 1.0, 0x8a8680, x, 0.15, z); }
    for (const y of [7.0, 7.9]) K.box(0.16, 0.16, zB - zA, c, x, y, (zA + zB) / 2); for (let z = zA + 0.6; z < zB; z += 1.2) K.box(0.08, 1.0, 0.08, c, x, 7.45, z, 0, Math.round(z) % 2 ? 0.7 : -0.7, 0);
    keys.forEach((k, i) => matrixBoard(parent, K, k, x - 0.3, 6.35, zc + (i - 1) * LW, flash, 2.7)); // big and low enough to read from the driving seat
  }
  const canvasSign = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = Math.round(128 * h / w); draw(cv.getContext('2d'), cv.width, cv.height); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return deps.lam({ map: t, transparent: true }); };
  let signWerk = null, signLane = null, sign70 = null;
  function roadSign(parent, K, mat, w, h, x, y, z) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x - 0.04, y, z); m.rotation.y = -Math.PI / 2; parent.add(m); K.box(0.1, y + h / 2, 0.1, 0x8a8e94, x + 0.04, (y + h / 2) / 2, z); }
  function worker(K, x, z, ry) { K.box(0.2, 0.75, 0.3, 0x2a3040, x, 0.38, z, ry); K.box(0.26, 0.6, 0.42, 0xff7a1a, x, 1.05, z, ry); K.box(0.27, 0.1, 0.43, 0xf2e86a, x, 1.0, z, ry); K.box(0.27, 0.1, 0.43, 0xf2e86a, x, 1.2, z, ry); K.geo(new THREE.SphereGeometry(0.14, 8, 6), 0xe8b890, x, 1.52, z); K.cyl(0.16, 0.17, 0.1, 0xf4f2ec, x, 1.62, z, 8); }
  // the whole closure as one group, standing on the right lane: x = 0 is the pijlwagen, the taper runs back to -46, the works on to +30
  function makeWorks() {
    const g = new THREE.Group(), K = deps.kit(), zc = -LW, zv = LW * 0.5 + 3.6; // zc: the middle lane, zv: the verge, seen from the right lane
    signWerk = signWerk || canvasSign(1, 0.9, (c, w, h) => { c.fillStyle = '#d8202a'; c.beginPath(); c.moveTo(w / 2, 2); c.lineTo(w - 2, h - 2); c.lineTo(2, h - 2); c.closePath(); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(w / 2, 22); c.lineTo(w - 22, h - 13); c.lineTo(22, h - 13); c.closePath(); c.fill();
      c.fillStyle = '#111'; c.beginPath(); c.arc(60, 58, 6, 0, 7); c.fill(); c.fillRect(54, 64, 11, 22); c.fillRect(52, 84, 5, 16); c.fillRect(62, 84, 5, 16); c.save(); c.translate(70, 70); c.rotate(0.7); c.fillRect(0, -2, 26, 4); c.restore(); c.beginPath(); c.moveTo(84, 96); c.lineTo(100, 96); c.lineTo(92, 84); c.closePath(); c.fill(); }); // a man with a shovel and his heap
    signLane = signLane || canvasSign(1, 1.2, (c, w, h) => { c.fillStyle = '#f2c31a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 4; c.strokeRect(3, 3, w - 6, h - 6); c.fillStyle = '#111'; for (const x of [30, 62]) { c.fillRect(x - 5, 40, 10, 90); c.beginPath(); c.moveTo(x, 18); c.lineTo(x + 15, 44); c.lineTo(x - 15, 44); c.closePath(); c.fill(); } c.fillRect(89, 74, 10, 56); c.fillStyle = '#d8202a'; c.fillRect(78, 62, 32, 12); }); // two lanes go on, the right one ends
    sign70 = sign70 || canvasSign(1, 1, (c, w, h) => { c.fillStyle = '#f2c31a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(64, 64, 54, 0, 7); c.fill(); c.strokeStyle = '#d8202a'; c.lineWidth = 13; c.beginPath(); c.arc(64, 64, 47, 0, 7); c.stroke(); c.fillStyle = '#111'; c.font = '900 56px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('70', 64, 68); });
    // the countdown over the road, and the yellow signs on the verge
    portal(g, K, -330, zc, ['90', '90', '90'], true); portal(g, K, -190, zc, ['70', '70', 'arrow'], true); portal(g, K, -70, zc, ['70', '70', 'cross'], true); portal(g, K, 64, zc, ['end', 'end', 'end'], false);
    roadSign(g, K, signWerk, 1.9, 1.7, -400, 2.3, zv); roadSign(g, K, signLane, 1.5, 1.8, -260, 2.3, zv); roadSign(g, K, sign70, 1.3, 1.3, -150, 2.2, zv); roadSign(g, K, sign70, 1.3, 1.3, -150, 2.2, zc - LW * 1.5 - 1.6);
    // the taper: geleidebakens (red and white, a lamp on top) from the edge line across the lane, then along the works
    for (let i = 0; i < 20; i++) { const x = -46 + i * 2.3, z = i < 12 ? LW * 0.5 - (i / 11) * (LW - 0.3) : -LW * 0.5 + 0.3; K.box(0.5, 0.12, 0.5, 0x2a2c30, x, 0.06, z); K.box(0.06, 0.95, 0.26, 0xf4f2ec, x, 0.6, z);
      for (let s = 0; s < 3; s++) K.box(0.07, 0.16, 0.27, 0xd8202a, x, 0.3 + s * 0.3, z, 0, 0.5, 0); const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 5), amber); l.position.set(x, 1.14, z); g.add(l); (i % 2 ? blinkA : blinkB).push(l); }
    for (let x = 4; x < 32; x += 3.4) { K.cyl(0.05, 0.2, 0.55, 0xff6a1a, x, 0.28, -LW * 0.5 + 0.3, 8); K.cyl(0.11, 0.15, 0.1, 0xf4f2ec, x, 0.36, -LW * 0.5 + 0.3, 8); }
    // the pijlwagen: a yellow truck, back to the traffic, with the red and white crash cushion and the lit arrow board
    K.box(4.6, 1.5, 2.3, 0xf2a01a, 0.6, 1.25, 0); K.box(1.7, 1.9, 2.3, 0xf2a01a, 3.6, 1.45, 0); K.box(0.06, 0.7, 2.0, GL, 4.47, 1.95, 0); K.box(5.6, 0.3, 2.1, 0x2a2c30, 1.4, 0.55, 0); wheelSet(K, [3.4, -0.6], 1.02, 0.46);
    K.box(1.9, 0.9, 2.2, 0xe8e4dc, -2.7, 0.75, 0); for (let s = 0; s < 6; s++) K.box(0.06, 0.92, 0.37, s % 2 ? 0xd8202a : 0xf4f2ec, -3.66, 0.75, -0.92 + s * 0.37); K.box(0.9, 0.16, 0.16, 0x2a2c30, -1.5, 0.6, 0.7); K.box(0.9, 0.16, 0.16, 0x2a2c30, -1.5, 0.6, -0.7);
    K.box(0.16, 1.4, 0.16, 0x2a2c30, -1.6, 2.6, 0.9); K.box(0.16, 1.4, 0.16, 0x2a2c30, -1.6, 2.6, -0.9); K.box(0.22, 2.6, 2.6, 0x121214, -1.72, 4.0, 0);
    { const f = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), led('arrow')); f.position.set(-1.84, 4.0, 0); f.rotation.y = -Math.PI / 2; g.add(f); blinkA.push(f);
      for (const dz of [1.08, -1.08]) { const q = new THREE.Mesh(new THREE.CircleGeometry(0.15, 10), amber); q.position.set(-1.845, 5.08, dz); q.rotation.y = -Math.PI / 2; g.add(q); blinkB.push(q); }
      for (const dz of [0.55, -0.55]) { const q = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), amber); q.position.set(3.6, 2.52, dz); g.add(q); (dz > 0 ? blinkA : blinkB).push(q); } }
    // the works themselves: a schrikhek at each end, milled tarmac, a digger, a roller, a heap of sand, three men in orange
    for (const x of [7.5, 31]) { for (let s = 0; s < 5; s++) K.box(0.08, 0.3, 0.44, s % 2 ? 0xd8202a : 0xf4f2ec, x, 1.0, -0.88 + s * 0.44); K.box(0.08, 1.2, 0.08, 0x8a8e94, x, 0.6, 0.95); K.box(0.08, 1.2, 0.08, 0x8a8e94, x, 0.6, -0.95); }
    K.box(22, 0.012, LW - 0.5, 0x2e2f33, 19.5, 0.03, 0); K.box(4.5, 0.6, 2.0, 0xc8a878, 12, 0.3, 0.1); K.geo(new THREE.SphereGeometry(1, 8, 5), 0xc8a878, 12, 0.5, 0.1, 0, 0, 0, 2.0, 0.7, 0.9);
    K.box(3.0, 0.8, 2.0, 0x2a2c30, 19, 0.5, 0); K.box(2.2, 1.3, 1.8, 0xf2c31a, 18.8, 1.5, 0); K.box(1.2, 1.2, 1.2, GL, 19.6, 2.0, 0.2); K.box(3.2, 0.3, 0.3, 0xf2c31a, 21.3, 2.6, -0.4, 0, 0, 0.5); K.box(2.4, 0.26, 0.26, 0xf2c31a, 23.2, 2.3, -0.4, 0, 0, -0.9); K.box(0.7, 0.6, 0.7, 0x3a3c40, 24.0, 1.1, -0.4); // the digger
    K.cyl(0.6, 0.6, 1.7, 0x5a5e62, 27.2, 0.6, 0, 14, Math.PI / 2); K.cyl(0.5, 0.5, 1.7, 0x5a5e62, 29.3, 0.5, 0, 14, Math.PI / 2); K.box(1.9, 1.0, 1.5, 0xf2a01a, 28.3, 1.3, 0); K.box(0.9, 0.9, 1.2, GL, 28.6, 2.1, 0); // the wals
    worker(K, 14.6, 0.9, 0.4); worker(K, 16.2, -0.7, -0.8); worker(K, 25.6, 0.8, 1.9);
    const m = K.build(); m.castShadow = true; g.add(m); return g;
  }
  // ---- the motorway: built once, signed and dressed per trip
  function buildStrip() {
    strip = new THREE.Group(); scene.add(strip); strip.userData.backdrop = makeBackdrop(THREE); strip.add(strip.userData.backdrop);
    const K = deps.kit().detail(), cx = X0 + LEN / 2, L = LEN + 120;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(L, SEDGE - NEDGE), deps.roadMat); { const uv = road.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * L / 200); uv.setY(i, uv.getY(i) * 2.2); } }
    road.rotation.x = -Math.PI / 2; road.position.set(cx, 0.02, (NEDGE + SEDGE) / 2); road.receiveShadow = true; strip.add(road);
    // the uitvoegstrook takes the place of the vluchtstrook and is a little wider: the extra tarmac outside it, taper and all
    strip.add(band(lineOf([[X0 + EXIT0, SEDGE - 0.05], [RX0 + 2, SEDGE - 0.05]]), () => 0, () => 0, (s) => Math.max(0.01, Z0 + LW * 1.5 + LW * Math.min(1, s / TAPER) + 0.55 - SEDGE), deps.roadMat, 0.016)); // (it lay 12 mm under the grass: the edge line ran over green, playtest 2026-12-27)
    for (const z of [Z0 - LW / 2, Z0 + LW / 2]) for (let x = X0 - 50; x < X0 + LEN + 50; x += 12) K.box(3, 0.01, 0.15, W_, x, 0.035, z); // lane lines: 3 m on, 9 m off
    K.box(L, 0.01, 0.2, W_, cx, 0.035, Z0 - LW * 1.5); K.box(EXIT0 + 60, 0.01, 0.2, W_, X0 + EXIT0 / 2 - 30, 0.035, Z0 + LW * 1.5); // edge lines (the right one opens at the afrit)
    K.box(LEN - EXIT1 + 60, 0.01, 0.2, W_, X0 + (EXIT1 + LEN) / 2 + 30, 0.035, Z0 + LW * 1.5);
    // the middenberm: a guard rail on posts, and the far carriageway behind it
    K.box(L, 0.32, 0.08, 0xb8bcc2, cx, 0.62, NEDGE + 0.3); for (let x = X0 - 50; x < X0 + LEN + 50; x += 4) K.box(0.1, 0.7, 0.1, 0x8a8e94, x, 0.35, NEDGE + 0.36);
    { const far2 = new THREE.Mesh(new THREE.PlaneGeometry(L, NEDGE - 0.9 - FEDGE), deps.roadMat); const uv = far2.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) { uv.setX(i, uv.getX(i) * L / 200); uv.setY(i, uv.getY(i) * 2.05); }
      far2.rotation.x = -Math.PI / 2; far2.position.set(cx, 0.02, (NEDGE - 0.9 + FEDGE) / 2); far2.receiveShadow = true; strip.add(far2); } // the far carriageway, with its own vluchtstrook (where the invoegstrook runs)
    // hectometre posts and reflector posts on the right
    for (let x = X0; x < X0 + EXIT0; x += 100) { K.box(0.5, 0.7, 0.06, 0x2a7a3a, x, 0.75, SEDGE + 0.5); K.box(0.06, 0.6, 0.06, 0x8a8e94, x, 0.3, SEDGE + 0.5); }
    for (let x = X0 - 40; x < X0 + EXIT0; x += 25) { K.box(0.1, 0.9, 0.1, W_, x, 0.45, SEDGE + 0.25); K.box(0.11, 0.14, 0.11, 0xd8202a, x, 0.72, SEDGE + 0.25); }
    // the car park: bays and a kerb

    // a proper middenberm: a rail on each side, the anti-glare hedge between them, and the far carriageway's own lines
    K.box(L, 0.32, 0.08, 0xb8bcc2, cx, 0.62, NEDGE - 0.9); for (let x = X0 - 48; x < X0 + LEN + 50; x += 4) K.box(0.1, 0.7, 0.1, 0x8a8e94, x, 0.35, NEDGE - 0.84); K.box(L, 0.9, 0.5, 0x3e6a3a, cx, 0.55, NEDGE - 0.3);
    for (const z of [NEDGE - 4.85, NEDGE - 8.15]) for (let x = X0 - 50; x < X0 + LEN + 50; x += 12) K.box(3, 0.01, 0.15, W_, x, 0.035, z); K.box(L, 0.01, 0.2, W_, cx, 0.035, NEDGE - 1.6); K.box(RX0 - 150 - X0 + 60, 0.01, 0.2, W_, (X0 - 60 + RX0 - 150) / 2, 0.035, NEDGE - 11.4); K.box(X0 + LEN + 60 - RX0, 0.01, 0.2, W_, (RX0 + X0 + LEN + 60) / 2, 0.035, NEDGE - 11.4); // (open along the invoegstrook)
    K.box(EXIT0 + 60, 0.02, 2.5, 0x5a5c60, X0 + EXIT0 / 2 - 30, 0.024, SEDGE - 1.3); for (let x = X0 - 40; x < X0 + EXIT0; x += 0.9) K.box(0.3, 0.012, 0.12, 0x3a3c40, x, 0.04, Z0 + LW * 1.5 + 0.35); // the vluchtstrook is a paler tarmac, with a ribbelstrook along the line
    strip.add(...K.buildBlocks());
    ring = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffc83a, transparent: true, opacity: 0.85, fog: false })); ring.position.set(PARK.x, 0.06, PARK.z); strip.add(ring);
    flash = new THREE.Mesh(new THREE.PlaneGeometry(26, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false })); flash.position.set(X0 + 520, 0.08, Z0); strip.add(flash);
    // traffic, all going Eddy's way: trucks, a tanker, a container, a caravan and a coach on the right and in the middle, fast cars on the left
    const mk = [() => makeTruck('box', 0), () => makeTruck('tank', 1), () => makeTruck('cont', 2), () => makeTruck('box', 3), makeCaravanCombo, makeCoach];
    for (let i = 0; i < 15; i++) {
      const heavy = i < mk.length, lane = heavy ? (i === 5 ? 0 : 1) : i < 11 ? (i % 2 ? 0 : 1) : -1; let g, half;
      if (heavy) ({ g, half } = mk[i]()); else { g = trafficCar(deps.makeCar, Math.random, 'snelweg', { noFancy: i % 4 !== 1 }); half = g.userData.half; tail(g, -half - 0.02, 0.74, [0.55, -0.55], 0.3, 0.12); }
      strip.add(g); cars.push({ g, lane, truck: heavy, half, v: heavy ? (i === 5 ? 25 : i === 4 ? 22 : 21 + (i % 3)) : lane < 0 ? 31 + (i % 3) : lane === 0 ? 26 + (i % 3) : 23, vv: 0 });
    }
    for (let i = 0; i < 8; i++) { const g = farCar(i); g.position.set(X0 + i * 130, 0, NEDGE - 3.2 - (i % 3) * 3.3); strip.add(g); far.push({ g, v: 27 + (i % 4) * 2 }); } // and the other carriageway
    { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c2 = cv.getContext('2d'), gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 64, 64);
      const glow = new THREE.CanvasTexture(cv), n = Math.ceil(LEN / 45), m4 = new THREE.Matrix4(); // the lamp masts light the road at night: one additive quad a lamp
      lampPool = new THREE.InstancedMesh(new THREE.PlaneGeometry(34, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow, color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), n);
      for (let i = 0; i < n; i++) { m4.makeTranslation(X0 + 20 + i * 45, 0.07, Z0 - 0.5); lampPool.setMatrixAt(i, m4); } lampPool.visible = false; lampPool.renderOrder = 3; strip.add(lampPool);
      headPool = new THREE.Mesh(new THREE.PlaneGeometry(16, 7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glow, color: 0xfff2d0, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); headPool.visible = false; headPool.renderOrder = 3; scene.add(headPool); }
    for (const kind of ['paal', 'paal', 'bus', 'bus']) { const g = kind === 'paal' ? makeFlitspaal() : makeFlitsbus(); strip.add(g); cams.push({ g, kind, x: 0, sol: kind === 'bus' ? deps.solid(0, 0, 0, 0) : null }); }
    // wegwerkzaamheden: one long closure of the right lane, with everything that leads up to it (makeWorks)
    { const g = makeWorks(); strip.add(g); works.push({ g, sol: deps.solid(0, 0, 0, 0), sol2: deps.solid(0, 0, 0, 0) }); }
    for (let i = 0; i < 2; i++) { const g = deps.makeCar({ paint: 0xff7a1a, lampas: true, model: 0 }); strip.add(g); gang.push({ g, on: false, dead: false, v: 0, cool: 0 }); }
    // what the van can't drive through: the middenberm rail, the grass beyond the vluchtstrook and the uitvoegstrook, the far side, the start
    for (const s of [(cross.median = deps.solid(X0 - 60, XC - RW2 - 0.6, NEDGE - 1, NEDGE + 0.2)), deps.solid(XC + RW2 + 0.6, X0 + LEN + 60, NEDGE - 1, NEDGE + 0.2), (verge[0] = deps.solid(X0 - 60, X0 + EXIT0, SEDGE, SEDGE + 30)), (verge[1] = deps.solid(X0 + EXIT0, RX0 - 3, SEDGE + 1.7, SEDGE + 30)),
      deps.solid(X0 - 8, X0 - 7, FEDGE, SEDGE), (cross.fedge = deps.solid(X0 - 60, RX0 - 3, FEDGE - 0.7, FEDGE - 0.1))]) sols.push(s);
    buildRamps();
    pol.build(strip); // the snelweg politie: three Kaasla's, hidden until somebody calls it in
    strip.visible = false; solidsOff(true);
  }
  // ---- the afrit, the viaduct and the oprit on the far side (2026-11-27)
  const lowSols = [], upSols = []; // lowSols: only there when the van is down on the snelweg; upSols: only when it is up on the viaduct
  const NOSE = { s: 0, n: 0 }; // where the grass of each puntstuk begins (arc length on RAMP_S / RAMP_N), for the crash cushion and the signs
  // ---- paving and painting along a line ({ P, cum, L }): offsets are + to the left of the direction of travel
  const lineOf = (pts) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { P: pts, cum, L: cum[cum.length - 1] }; };
  const ccw = (a, b, c) => (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) >= 0; // seen from above, counter-clockwise: the face looks up
  function upFacing(pos, idx) { for (let i = 0; i < idx.length; i += 3) { const v = (k) => [pos[idx[k] * 3], 0, pos[idx[k] * 3 + 2]]; if (!ccw(v(i), v(i + 1), v(i + 2))) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } } }
  // a band of tarmac from fL(s) on the left to fR(s) on the right, at the height yOf(s, p)
  function band(Q, yOf, fL, fR, mat, y0 = 0.03) {
    const pos = [], uv = [], idx = [], n = Math.max(2, Math.ceil(Q.L / 2));
    for (let i = 0; i <= n; i++) { const s = Q.L * i / n, p = rampAt(Q, s), ux = p.tz, uz = -p.tx, y = yOf(s, p) + y0, l = fL(s), r = fR(s);
      pos.push(p.x + ux * l, y, p.z + uz * l, p.x - ux * r, y, p.z - uz * r); uv.push(s / 200, 0, s / 200, (l + r) / 6.8); if (i) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    upFacing(pos, idx); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
  }
  // the bank under a raised road: a flat top a little wider than the road, grass falling away at 1 : 1.6 (as onBank), left out where skip(x, z) says so
  function bank(Q, yOf, fL, fR, skip) {
    const pos = [], col = [], c1 = new THREE.Color(0x6f9048), c2 = new THREE.Color(0x587a3a), n = Math.ceil(Q.L / 2);
    const sec = (s) => { const p = rampAt(Q, s), ux = p.tz, uz = -p.tx, y = Math.max(0, yOf(s, p) - 0.04), l = fL(s) + 0.4, r = fR(s) + 0.4, ol = l + y * 1.6, or = r + y * 1.6;
      return { y, p, v: [[p.x + ux * ol, 0, p.z + uz * ol], [p.x + ux * l, y, p.z + uz * l], [p.x - ux * r, y, p.z - uz * r], [p.x - ux * or, 0, p.z - uz * or]] }; };
    for (let i = 0; i < n; i++) { const A = sec(Q.L * i / n), Bq = sec(Q.L * (i + 1) / n); if (A.y < 0.02 && Bq.y < 0.02) continue; if (skip && skip((A.p.x + Bq.p.x) / 2, (A.p.z + Bq.p.z) / 2)) continue;
      for (let k = 0; k < 3; k++) { const c = k === 1 ? c1 : c2; for (const v of [A.v[k], Bq.v[k], A.v[k + 1], A.v[k + 1], Bq.v[k], Bq.v[k + 1]]) { pos.push(...v); col.push(c.r, c.g, c.b); } } }
    if (!pos.length) return null;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; return m;
  }
  // road paint: white triangles, gathered and pushed into the kit as one geometry
  const paintPos = [];
  const tri = (a, b, c) => paintPos.push(...a, ...(ccw(a, b, c) ? [...b, ...c] : [...c, ...b]));
  const quad = (a, b, c, d) => { tri(a, b, c); tri(b, d, c); };
  function stripe(Q, yOf, off, w, s0, s1) { // a painted line from s0 to s1, off(s) from the middle
    const n = Math.max(1, Math.ceil((s1 - s0) / 2)), at = (s, o) => { const p = rampAt(Q, s), y = yOf(s, p) + 0.05; return [p.x + p.tz * o, y, p.z - p.tx * o]; };
    for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, oa = off(a), ob = off(b); quad(at(a, oa + w / 2), at(a, oa - w / 2), at(b, ob + w / 2), at(b, ob - w / 2)); }
  }
  const dashes = (Q, yOf, off, w, s0, s1, on, gap) => { for (let s = s0; s < s1 - 0.2; s += on + gap) stripe(Q, yOf, off, w, s, Math.min(s1, s + on)); };
  const flatLine = (x0, z0, x1, z1, w, y = 0.04) => { const l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l * w / 2, nz = (x1 - x0) / l * w / 2; quad([x0 + nx, y, z0 + nz], [x0 - nx, y, z0 - nz], [x1 + nx, y, z1 + nz], [x1 - nx, y, z1 - nz]); };
  // a Dutch road arrow, flat at (x, y, z) pointing along (tx, tz): turn -1 left, 1 right, 0 straight on
  function arrow(x, y, z, tx, tz, turn) {
    const ux = tz, uz = -tx, P = (a, b) => [x + tx * a + ux * b, y, z + tz * a + uz * b]; // a: forwards, b: to the left
    const sh = turn ? [[-2.6, 0], [0.3, 0], [1.5, -turn * 1.2]] : [[-2.6, 0], [1.4, 0]];
    for (let i = 0; i < sh.length - 1; i++) { const [a0, b0] = sh[i], [a1, b1] = sh[i + 1], l = Math.hypot(a1 - a0, b1 - b0), na = -(b1 - b0) / l * 0.14, nb = (a1 - a0) / l * 0.14; quad(P(a0 + na, b0 + nb), P(a0 - na, b0 - nb), P(a1 + na, b1 + nb), P(a1 - na, b1 - nb)); }
    const [a1, b1] = sh[sh.length - 1], [a0, b0] = sh[sh.length - 2], l = Math.hypot(a1 - a0, b1 - b0), da = (a1 - a0) / l, db = (b1 - b0) / l;
    tri(P(a1 + da * 1.1, b1 + db * 1.1), P(a1 - db * 0.48, b1 + da * 0.48), P(a1 + db * 0.48, b1 - da * 0.48)); // the head
  }
  const haai = (x, y, z, tx, tz) => tri([x + tz * 0.25, y, z - tx * 0.25], [x - tz * 0.25, y, z + tx * 0.25], [x - tx * 0.6, y, z - tz * 0.6]); // a shark's tooth, pointing at the driver
  // a guard rail along a line: posts and a rail tilted with the slope, so it follows the road up
  function rail(K, Q, yOf, off, s0 = 0, s1 = Q.L) {
    for (let s = s0; s < s1 - 0.5; s += 4) { const b = Math.min(s1, s + 4), pa = rampAt(Q, s), pb = rampAt(Q, b), oa = off(s), ob = off(b), ax = pa.x + pa.tz * oa, az = pa.z - pa.tx * oa, bx = pb.x + pb.tz * ob, bz = pb.z - pb.tx * ob, ya = yOf(s, pa), yb = yOf(b, pb), l = Math.hypot(bx - ax, bz - az);
      K.box(Math.hypot(l, yb - ya) + 0.06, 0.32, 0.07, 0xb8bcc2, (ax + bx) / 2, (ya + yb) / 2 + 0.62, (az + bz) / 2, -Math.atan2(bz - az, bx - ax), 0, Math.atan2(yb - ya, l)); K.box(0.1, 0.72, 0.1, 0x8a8e94, ax, ya + 0.36, az); }
  }
  function buildRamps() {
    const K = deps.kit().detail(), CON = 0xb4afa4, roadM = deps.roadMat;
    const yS = (s) => PROF_S.y(s), yN = (s) => PROF_N.y(s), y0 = () => 0;
    // the two ramps: tarmac on a grass bank, the right edge line, a guard rail on both sides once they are up off the ground
    for (const [Q, yOf, PR] of [[RAMP_S, yS, PROF_S], [RAMP_N, yN, PROF_N]]) {
      strip.add(band(Q, yOf, (s) => padL(Q, s), (s) => padR(Q, s), roadM)); const b = bank(Q, yOf, (s) => padL(Q, s), (s) => padR(Q, s)); if (b) strip.add(b);
      stripe(Q, yOf, () => -1.85, 0.15, 0, Q.L);
      const rs0 = Q === RAMP_S ? PR.s0 + 8 : 0, rs1 = Q === RAMP_S ? Q.L : PR.s1 - 8;
      rail(K, Q, yOf, (s) => -padR(Q, s) - 0.5, rs0, rs1); rail(K, Q, yOf, (s) => padL(Q, s) + 0.5, rs0, rs1);
    }
    // the afrit: one lane, then a second one on the left for the last stretch (links: over the snelweg and back; rechts: the town),
    // the dividing line dashed, then solid, an arrow in each lane, and haaientanden at the junction
    { const Q = RAMP_S, L = Q.L, sF = L - 62;
      stripe(Q, yS, (s) => 1.85 + 3.5 * FLARE(Q, s), 0.15, 0, L); // the left edge line, swinging out with the flare
      dashes(Q, yS, () => 1.85, 0.12, sF + 14, L - 30, 3, 3); stripe(Q, yS, () => 1.85, 0.12, L - 30, L - 1.2);
      for (const sa of [L - 12, L - 34]) { const p = rampAt(Q, sa), y = yS(sa) + 0.06; arrow(p.x, y, p.z, p.tx, p.tz, 1); arrow(p.x + p.tz * 3.5, y, p.z - p.tx * 3.5, p.tx, p.tz, -1); }
      const pe = rampAt(Q, L - 0.9); for (let v = -1.5; v <= 5.3; v += 0.6) haai(pe.x + pe.tz * v, UP + 0.06, pe.z - pe.tx * v, pe.tx, pe.tz); }
    // the oprit: one lane and its left line, coming off the crossing road at JN
    stripe(RAMP_N, yN, () => 1.85, 0.15, 0, RAMP_N.L);
    // the puntstukken, where a ramp and a carriageway part: two solid lines, the verdrijvingsvlak between them (white
    // diagonals), then grass, and on the afrit a crash cushion. eL: the carriageway's edge line; side +1 the near side, -1 the far one
    for (const [Q, eL, side] of [[RAMP_S, Z0 + LW * 1.5, 1], [RAMP_N, NEDGE - 11.4, -1]]) {
      const sOf = (k) => (Q === RAMP_S ? k : Q.L - k), gap = (s) => side * (rampAt(Q, s).z - eL) - 1.85; // from the edge line to the ramp's left line
      let kN = 0; while (kN < Q.L && gap(sOf(kN)) < 4.2) kN += 0.5;
      if (Q === RAMP_S) NOSE.s = kN; else NOSE.n = Q.L - kN;
      for (let k = 1.5; k < kN - 2; k += 3.2) { const s = sOf(k), p = rampAt(Q, s); if (gap(s) < 0.6) continue; const lx = p.x + p.tz * 1.85, lz = p.z - p.tx * 1.85; flatLine(lx, lz, lx - p.tx * 2.4, eL + side * 0.12, 0.3, 0.045); }
      if (Q === RAMP_S) { const p = rampAt(Q, kN), x = p.x, z = (eL + p.z - 1.85) / 2; K.box(3.2, 0.8, 0.9, 0x6a6e74, x + 1.6, 0.4, z); for (let i = 0; i < 4; i++) K.box(0.1, 0.72, 0.94, i % 2 ? 0x16161a : 0xf2c31a, x + 0.05 + i * 0.1, 0.45, z); } // the obstakelbeveiliger
    }
    // the uitvoegstrook: the taper (its right edge line runs out diagonally), the blokmarkering, and its right edge to the puntstuk
    flatLine(X0 + EXIT0, Z0 + LW * 1.5 + 0.1, X0 + EXIT0 + TAPER, Z0 + LW * 2.5 - 0.1, 0.15); flatLine(X0 + EXIT0 + TAPER, Z0 + LW * 2.5 - 0.1, RX0, Z0 + LW * 2.5 - 0.1, 0.15);
    for (let x = X0 + EXIT0 + 6; x < RX0 - 1; x += 3) flatLine(x, Z0 + LW * 1.5, x + 1.2, Z0 + LW * 1.5, 0.45); // blokmarkering: short, fat blocks
    // the invoegstrook on the far side: the oprit runs on into it, blokmarkering against the right lane for 150 m, then its
    // outer line tapers back in and the vluchtstrook takes over again
    { const xI1 = RX0, xI0 = RX0 - 150, xT = xI0 - TAPER;
      for (let x = xI0; x < xI1 - 1; x += 3) flatLine(x, NEDGE - 11.4, x + 1.2, NEDGE - 11.4, 0.45);
      flatLine(xI1, NEDGE - 14.8, xI0, NEDGE - 14.8, 0.15); flatLine(xI0, NEDGE - 14.8, xT, NEDGE - 11.5, 0.15); }
    // the crossing road as one line from the far side to the town: up on its bank, over both carriageways on the viaduct, down again
    const C = lineOf(Array.from({ length: Math.ceil((ZLOW - ZFAR) / 2) + 1 }, (_, i) => [XC, ZFAR + i * 2])), yC = (s, p) => yCross(p.z), inDeckZ = (x, z) => z > DECKA && z < DECKB;
    strip.add(band(C, yC, () => RW2, () => RW2, roadM));
    { const b = bank(C, yC, () => RW2, () => RW2, inDeckZ); if (b) strip.add(b); }
    // where the afrit comes in (J) and the oprit leaves (JN) the west side of the crossing road is open: no edge line, no rail
    const mouths = [[ZJN - 2.9 - 4, ZJN + 2.1 + 4], [ZJ - 5.6 - 4, ZJ + 2.9 + 4]].map(([a, b]) => [a - ZFAR, b - ZFAR]), westRuns = (s0, s1) => { const r = []; let a = s0; for (const [m0, m1] of mouths) { if (m0 > a) r.push([a, Math.min(m0, s1)]); a = Math.max(a, m1); } if (a < s1) r.push([a, s1]); return r; };
    stripe(C, yC, () => RW2 - 0.35, 0.15, 0, C.L); for (const [a, b] of westRuns(0, C.L)) stripe(C, yC, () => -(RW2 - 0.35), 0.15, a, b);
    dashes(C, yC, () => 0, 0.15, 0, C.L, 3, 4); // the centre line
    // the viaduct: a concrete deck with edge beams, columns in the middenberm and the verges, abutments where the banks stop
    const dl = DECKB - DECKA, dz = (DECKA + DECKB) / 2;
    // (2026-11-30) the deck as wide as the road and its bank top, solid concrete parapets with a steel rail on top, so from
    // the van it reads as one road over the bridge, not a strip with a hole on either side
    K.box(RW2 * 2 + 1.6, 0.8, dl + 1.2, CON, XC, UP - 0.42, dz); for (const sd of [-1, 1]) { K.box(0.45, 1.05, dl + 2.4, 0xd4d0c6, XC + sd * (RW2 + 0.6), UP + 0.5, dz); K.box(0.12, 0.1, dl + 2.4, 0x9aa0a6, XC + sd * (RW2 + 0.6), UP + 1.08, dz); K.box(0.5, 0.16, dl + 1.2, 0x2f6a8a, XC + sd * (RW2 + 0.6), UP - 0.74, dz); }
    for (let k = -2; k <= 2; k++) K.box(0.6, 0.55, dl, 0x9a958c, XC + k * 1.7, UP - 1.08, dz); // the beams under the deck
    for (const pz of [NEDGE - 0.3, DECKA + 0.6, DECKB - 0.6]) { K.box(RW2 * 2 - 0.6, 0.7, 1.1, CON, XC, UP - 1.6, pz); for (const dx of [-2.6, 2.6]) { K.cyl(0.5, 0.55, UP - 1.95, CON, XC + dx, (UP - 1.95) / 2, pz, 12); if (pz !== NEDGE - 0.3) lowSols.push(deps.solid(XC + dx - 0.55, XC + dx + 0.55, pz - 0.55, pz + 0.55)); } }
    // the landhoofden: a concrete wall closing each end of the bank (its full width, wing walls down the grass slopes), with a cap
    for (const z of [DECKA, DECKB]) { const sh = new THREE.Shape(), t = RW2 + 0.4, o = t + UP * 1.6, f = z === DECKA ? -1 : 1; sh.moveTo(-o, 0); sh.lineTo(o, 0); sh.lineTo(t, UP - 0.02); sh.lineTo(-t, UP - 0.02); sh.closePath();
      K.geo(new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false }), 0xb0aba0, XC, 0, z + (f > 0 ? 0 : -0.7)); K.box(RW2 * 2 + 1.8, 0.3, 1.0, 0xc4bfb4, XC, UP - 0.15, z + f * 0.35); }
    // railings along the whole raised stretch of the crossing road
    { const s0 = ZTOP0 - 14 - ZFAR, s1 = ZEND - 40 - ZFAR; rail(K, C, yC, () => RW2 + 0.45, s0, s1); for (const [a, b] of westRuns(s0, s1)) rail(K, C, yC, () => -(RW2 + 0.45), a, b); }
    // guard rails along the outside of both carriageways past the puntstukken (the ramps leave through the gap before them)
    { const a = rampAt(RAMP_S, NOSE.s), b = rampAt(RAMP_N, NOSE.n);
      for (const [x0, zz] of [[a.x, SEDGE + 0.35], [b.x, FEDGE - 0.35]]) { rail(K, lineOf([[x0, zz], [X0 + LEN + 40, zz]]), y0, () => 0);
        sols.push(deps.solid(x0, XC - RW2 - 1, zz - 0.25, zz + 0.25), deps.solid(XC + RW2 + 1, X0 + LEN + 60, zz - 0.25, zz + 0.25)); lowSols.push(deps.solid(XC - RW2 - 1, XC + RW2 + 1, zz - 0.25, zz + 0.25)); } }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(paintPos, 3)); const nn = new Float32Array(paintPos.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); K.geo(g, W_, 0, 0, 0); paintPos.length = 0; }
    strip.add(...K.buildBlocks());
    // what keeps the van on the viaduct while it is up there, and what keeps it out of the gap in the middenberm rail while it is down
    for (const sd of [-1, 1]) upSols.push(deps.solid(XC + sd * (RW2 + 0.2), XC + sd * (RW2 + 0.6), DECKA - 0.5, DECKB + 0.5));
    lowSols.push(deps.solid(XC - RW2 - 0.6, XC + RW2 + 0.6, NEDGE - 1, NEDGE + 0.2));
    for (const q of [...upSols, ...lowSols]) { q.off = true; }
  }
  // the ground under the van (js/bikes.js tilts it and lets gravity work): 0 on the snelweg; the ramps and the crossing road
  // with their banks. Over the snelweg there are two levels, the deck and the road under it: R.up says which one the van is on.
  function groundAt(x, z) {
    if (R.active && R.phase === 'aring' && rw) return rw.groundAt(x, z); // on the roads of the map: ramps and viaducts (js/ringweg.js)
    if (!R.active || R.phase !== 'ring') return 0;
    if (z > DECKA && z < DECKB) return R.up && Math.abs(x - XC) < RW2 + 1.2 ? UP : 0;
    let y = 0; if (z > ZFAR && z < ZLOW && Math.abs(x - XC) < RW2 + 14) y = onBank(yCross(z), Math.abs(x - XC), RW2);
    if (x > RX0 - 2) { if (z > SEDGE) y = Math.max(y, rampGround(RAMP_S, PROF_S, x, z)); else if (z < FEDGE) y = Math.max(y, rampGround(RAMP_N, PROF_N, x, z)); }
    if (hoek && isVilla()) y = Math.max(y, hoek.ground(x, z)); // the street behind Eddy's house climbs onto the crossing road
    if (sch && sch.on) y = Math.max(y, sch.ground(x, z)); // Schiptagat's Vertrek deck
    return y;
  }
  // ---- Schiptagat (js/schiptagat.js, 2026-12-06): off the A4 afrit straight into the forecourt, Vertrek or Aankomst at the split,
  // one way round and out on the ring road back to the entrance or onto the A4 oprit home
  const isAir = () => !!(R.opts && (R.opts.airport || R.opts.theme === 'air'));
  const flushPaint = (K) => { if (!paintPos.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(paintPos, 3)); const nn = new Float32Array(paintPos.length); for (let i = 1; i < nn.length; i += 3) nn[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); K.geo(g, W_, 0, 0, 0); paintPos.length = 0; };
  let sch = null; const verge = [], cross = {}; // the fields south of the snelweg are closed off, but for Schiptagat's ring road and oprit
  const schip = () => sch || (sch = createSchiptagat({ THREE, deps, strip, R, state, pol, veh: () => veh, finish: (a, t, s) => finish(a, t, s),
    help: { band, bank, stripe, dashes, flatLine, arrow, haai, lineOf, rampAt, rail, flushPaint }, geo: { RAMP_S, RX0, SEDGE, NEDGE, FEDGE, RZN, XC, ZJ, UP, RW2, X0 },
    crossOff: (off) => { for (const s of [cross.median, cross.fedge, cross.fedgeE, verge[0]]) if (s) s.off = off; } }));
  const turnX = () => (sch && sch.on ? X0 + 200 : TURN_X); // (2026-12-06) on an airport trip the flyover lands west of the usual knooppunt, so it is further on
  // the knooppunt after the flyover: home, or round again for another go at Schiptagat (the return loop)
  const airDone = () => !!(sch && sch.on && R.job && (R.job.done || R.job.aboard)); // Pa is in the van, or off at Vertrek: nothing left to turn round for, so no question (playtest 2027-01-01)
  function airKnoop(B) {
    const J = R.job, waiting = J && J.kind === 'pickup' && !J.aboard;
    deps.choice('Knooppunt A4 / A10', waiting ? `${J.who} is still waiting at Schiptagat. Home without him, or turn round for another go?` : 'Home along the A10, or turn round for another lap of Schiptagat?', ['Home · A10 Kipkruidenkwartier', 'Keren · terug naar Schiptagat'], (i) => {
      if (i === 0) { R.asking = false; finish(true); return; }
      fadeTo(() => { R.t += 15; R.west = false; R.asking = false; R.airIn = false; setLevel(false); B.x = X0 + EXIT0 - 300; B.z = Z0 + LW; B.h = Math.PI / 2; B.v = 18; Object.assign(veh.k, { vmax: hwTop(), turn: 0.95, grip: 9 }); pol.shift(B.x - turnX());
        const Bu = deps.buurt(); if (Bu) Bu.setPoint(sch.EX, sch.ZR + 20, 'Schiptagat'); deps.toast('GEKEERD', `Round the knooppunt and back on the A4: 15 seconds. Afrit ${R.route.afrit}, keep right for Schiptagat.`, 3); deps.snapCam(); }); });
  }
  function airShow(on) { for (const v of verge) v.maxz = SEDGE + (on ? 4.5 : 30);
    if (on) { const xf = schip().XF; if (!cross.fedgeE) { cross.fedgeE = deps.solid(xf - 95, RX0 - 3, FEDGE - 0.7, FEDGE - 0.1); sols.push(cross.fedgeE); } cross.fedge.maxx = xf - 175; cross.fedgeE.off = false; } else if (cross.fedgeE) { cross.fedge.maxx = RX0 - 3; cross.fedgeE.off = true; } if (!on && !sch) return; schip().show(on); ring.visible = !on; }
  function setLevel(up) { R.up = up; for (const q of upSols) q.off = !R.active || !up; for (const q of lowSols) q.off = !R.active || up; }
  function solidsOff(off) { if (off) { for (const q of [...upSols, ...lowSols]) q.off = true; } else setLevel(!!R.up); for (const s of sols) s.off = off; for (const w of works) { w.sol.off = off; w.sol2.off = off; } for (const c of cams) if (c.sol) c.sol.off = off; if (hoek) for (const s of hoek.sols) s.off = off || !isVilla(); }
  // a blue ANWB sign: lines of [text, size, colour]
  function sign(lines, w, h, x, y, z, ry = -Math.PI / 2, bg = '#14499a') { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), deps.lam({ map: deps.signTex(lines.map(([t, size, color]) => ({ t, size, color: color || '#ffffff' })), bg, '#ffffff', 512, Math.round(512 * h / w)), emissive: bg === '#14499a' ? 0x0a2040 : 0x202020 })); m.position.set(x + Math.sin(ry) * 0.12, y, z + Math.cos(ry) * 0.12); m.rotation.y = ry; scenery.add(m); return m; } // (in front of its post)
  function gantry(K, x, lines, matrix) { // a steel truss portaal: lattice legs and beam, the blue boards, and a matrix board over each lane
    const zA = NEDGE - 0.6, zB = SEDGE + 0.8, span = zB - zA, zc = (zA + zB) / 2, c = 0x9a9ea6;
    for (const z of [zA, zB]) { for (const dx of [-0.45, 0.45]) K.box(0.16, 7.6, 0.16, c, x + dx, 3.8, z); for (let y = 0.6; y < 7; y += 1.3) K.box(1.0, 0.08, 0.08, c, x, y, z, 0, 0, y % 2.6 < 1.3 ? 0.9 : -0.9); K.box(1.3, 0.3, 0.7, 0x8a8680, x, 0.15, z); }
    for (const y of [6.2, 7.5]) for (const dx of [-0.45, 0.45]) K.box(0.14, 0.14, span, c, x + dx, y, zc); for (let z = zA; z < zB; z += 1.3) K.box(0.08, 1.4, 0.08, c, x - 0.45, 6.85, z, 0, (z / 1.3) % 2 < 1 ? 0.75 : -0.75, 0);
    lines.forEach((ln, i) => { const z = Z0 - LW + i * LW * 1.75; sign(ln, 5.6, 2.2, x - 0.62, 6.5, z); K.box(0.1, 2.3, 5.7, 0x6a6e74, x - 0.55, 6.5, z); });
    (matrix || ['100', '100', '100']).forEach((t, i) => matrixBoard(scenery, K, t, x - 0.55, 8.8, Z0 + (i - 1) * LW, false));
  }
  function turbine(x, z) { const K2 = deps.kit(); K2.cyl(0.7, 1.4, 44, 0xf4f4f0, x, 22, z, 12); K2.box(4.2, 1.8, 1.8, 0xf4f4f0, x + 0.6, 44.6, z); const m = K2.build(); scenery.add(m);
    const hub = new THREE.Group(), kb = deps.kit(); kb.cyl(0.9, 0.9, 1.2, 0xe8e8e4, 0, 0, 0, 10, 0, 0, Math.PI / 2); for (let a = 0; a < 3; a++) { const an = a * Math.PI * 2 / 3; kb.box(0.3, 17, 1.3, 0xf4f4f0, -0.2, Math.cos(an) * 8.5, Math.sin(an) * 8.5, 0, an, 0); }
    hub.add(kb.build()); hub.position.set(x - 1.7, 44.6, z); scenery.add(hub); spinners.push(hub); }
  // ---- Eddy's house off the A9 (js/hoekhuis.js): right beside the slip road, only built and solid on a trip to or from it
  const kaasOpen = () => !!(deps.kaasOpen && deps.kaasOpen()); // Den Kaas: the red barrier on the viaduct is gone (js/denkaas.js)
  let hoek = null; const isVilla = () => !!(R.route && R.route.props === 'villa'), parkAt = () => (isVilla() ? VPARK : PARK);
  const hoekhuis = () => hoek || (hoek = createHoekhuis({ bump: (rel) => { crashSound(rel); crash(rel); }, THREE, RAMP_S, PROF_S, deps, rampAt, padR, lineOf, bez, band, stripe, dashes, flatLine, arrow, haai, solid: deps.solid, roadMat: deps.roadMat,
    groundAt: (x, z) => Math.max(z > ZFAR && z < ZLOW && Math.abs(x - XC) < RW2 + 14 ? onBank(yCross(z), Math.abs(x - XC), RW2) : 0, z > SEDGE ? rampGround(RAMP_S, PROF_S, x, z) : 0) }));
  function dress(key) {
    if (scenery) { strip.remove(scenery); scenery.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); }); }
    scenery = new THREE.Group(); strip.add(scenery); spinners.length = 0;
    if (hoek) hoek.show(false);
    const T = R.route, o = R.opts, K = deps.kit().detail(), to = String(o.to), AIRW = isAir() ? schip().XW - 20 : 1e9, XFL = isAir() ? schip().XF : -1e9; let s = 11 + key.length * 17; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 300, 440), deps.lam({ color: T.ground })); gr.rotation.x = -Math.PI / 2; gr.position.set(X0 + LEN / 2, 0, Z0 + 80); gr.receiveShadow = true; scenery.add(gr);
    // the signs: the ring, the knooppunt, the afrit
    if ((R.off || 0) < 300) { // the ring signs (js/kaasgeo.js): the A10 the way you are going round, then the next exit you pass on the right
      const tr = R.trip, off = R.off || 0, nx = tr && tr.passed[0], ex = tr ? tr.exit : null, lbl = ex ? (ex.kind === 'K' ? `${ex.hw} · ${ex.name.replace('Knooppunt ', 'Kp. ')}` : `${ex.id} ${ex.name}`) : T.via;
      gantry(K, X0 + off + 70, [[['A10', 44, '#ff5a6a'], [`Ring ${tr && tr.dir > 0 ? 'Noord' : 'Zuid'}`, 34], [tr ? `${tr.km.toFixed(1).replace('.', ',')} km` : '', 30]], [[ex && ex.kind === 'K' ? T.a : 'A10', 44, '#ff5a6a'], [lbl, 30], [to, 30, '#ffe14a']]], ['100', '100', '100']);
      gantry(K, X0 + off + 170, nx ? [[[nx.kind === 'K' ? `${nx.hw}` : nx.id, 44, nx.kind === 'K' ? '#ff5a6a' : '#ffe14a'], [nx.kind === 'K' ? nx.name.replace('Knooppunt ', 'Kp. ') : nx.name, 30], ['↗ niet nemen', 30]], [[T.a, 44, '#ff5a6a'], [`${T.via} · ${to}`, 30], ['↑', 40]]]
        : [[[T.other[0], 44, '#ff5a6a'], [T.other[1], 34], ['↖', 40]], [[T.a, 44, '#ff5a6a'], [`${T.via} · ${to}`, 30], ['↑', 40]]], ['100', '100', '100']);
      if (tr && tr.passed.length > 1) { const rest = tr.passed.slice(1, 4).map((e) => (e.kind === 'K' ? e.hw : e.id)).join(' · '); sign([['Volgende', 26], [rest, 34, '#ffe14a']], 4.2, 1.8, X0 + off + 260, 3.0, SEDGE + 3.2); for (const dz of [2.6, 3.8]) K.box(0.14, 2.2, 0.14, 0x8a8e94, X0 + off + 260.1, 1.1, SEDGE + dz); }
    }
    gantry(K, X0 + EXIT0 - 150, [[[T.a, 44, '#ff5a6a'], [T.via, 34], ['↑', 40]], [[`afrit ${T.afrit}`, 30, '#ffe14a'], [to, 38], ['300 m ↗', 34]]], ['green', 'green', 'green']);
    sign([[`${T.afrit}`, 30, '#ffe14a'], [to, 40], ['↗', 44]], 4.6, 2.6, X0 + EXIT0 + 6, 3.2, SEDGE + 3.2); for (const dz of [2.2, 4.2]) K.box(0.16, 2.2, 0.16, 0x8a8e94, X0 + EXIT0 + 6.1, 1.1, SEDGE + dz); // at the start of the uitvoegstrook
    { const p = rampAt(RAMP_S, NOSE.s), ux = p.x + 4.5, uz = (Z0 + LW * 1.5 + p.z - 1.85) / 2; sign([[`${T.afrit}`, 44, '#ffe14a'], ['UIT', 40]], 1.6, 1.3, ux, 1.7, uz); K.box(0.12, 1.2, 0.12, 0x8a8e94, ux + 0.1, 0.6, uz); } // on the puntstuk, behind the crash cushion
    // at the top of the afrit: right to the town, left over the snelweg and back the other way
    sign([[(isAir() ? (kaasOpen() ? 'Den Kaas' : 'Den Kaas (afgesloten)') : to) + ' →', 34, '#ffe14a'], ['← ' + T.a + ' · terug', 34]], 5.4, 2.0, XC + RW2 + 1.5, UP + 2.6, ZJ, -Math.PI / 2); for (const dz of [-0.9, 0.9]) K.box(0.14, 2.0, 0.14, 0x8a8e94, XC + RW2 + 1.62, UP + 1.0, ZJ + dz);
    sign([[T.a, 40, '#ff5a6a'], ['← oprit · terug', 30]], 3.0, 1.3, XC - RW2 - 2.2, UP + 2.3, ZJN - 4, 0); K.box(0.14, 1.8, 0.14, 0x8a8e94, XC - RW2 - 2.2, UP + 0.9, ZJN - 4.06);
    if (T.props === 'villa') { hoekhuis().build(K, sign, (m) => scenery.add(m)); hoek.roads((m) => scenery.add(m), T.ground); flushPaint(K); hoek.show(true, strip); } else { sign([['P', 70], [isAir() ? 'Den Kaas' : to, 30]], 3, 2.2, PARK.x + 6, 2.6, PARK.z - 2, Math.PI); K.box(0.14, 1.6, 0.14, 0x8a8e94, PARK.x + 6, 0.8, PARK.z - 1.9); }
    sign([['KNOOPPUNT', 34, '#ffe14a'], ['keren · of naar huis', 28]], 4.6, 1.8, TURN_X + 60, 3.0, FEDGE - 1.2, Math.PI / 2); K.box(0.16, 2.2, 0.16, 0x8a8e94, TURN_X + 60, 1.1, FEDGE - 1.2);
    // the land beside the road
    for (let x = X0 - 30; x < X0 + LEN + 40; ) {
      const w = 8 + rnd() * 10, cx = x + w / 2, far = cx > X0 + EXIT0 - 10, zz = far ? SEDGE + 34 + rnd() * 8 : SEDGE + 7 + rnd() * 10;
      if (cx > AIRW || (far && (Math.abs(cx - XC) < w / 2 + 16 || (cx > RX0 && zz < SEDGE + 50) || (T.props === 'villa' && cx > X0 + 165)))) { x += w; continue; } // the afrit and the exit road run through here
      if (T.props === 'brick') { const h = 7 + rnd() * 7, c = [0x8a4a3a, 0x9a5a44, 0x6a3a30, 0xb08a6a][Math.floor(rnd() * 4)]; K.box(w - 0.6, h, 9, c, cx, h / 2, zz + 4.5); for (let wx = cx - w / 2 + 1.2; wx < cx + w / 2 - 0.8; wx += 1.8) for (let wy = 2.2; wy < h - 1; wy += 2.4) K.box(0.9, 1.2, 0.1, 0xf2e6c0, wx, wy, zz - 0.03); K.box(w - 0.3, 0.5, 9.4, 0x3a2a24, cx, h + 0.25, zz + 4.5); }
      else if (T.props === 'hip') { const h = 3 + rnd() * 4, c = [0xff8fb8, 0x5ac8c0, 0xf2c14e, 0x9ad06a, 0xff7a3a][Math.floor(rnd() * 5)]; K.box(w - 2, h, 6, c, cx, h / 2, zz + 3); K.box(w - 1.6, 0.2, 6.6, W_, cx, h + 0.1, zz + 3); K.cyl(0.14, 0.18, 2.6, 0x5e4636, cx + w / 2, 1.3, zz - 2, 8); K.cyl(1.5, 1.1, 2.0, 0x4f8a3c, cx + w / 2, 3.4, zz - 2, 8); }
      else if (T.props === 'docks') { const n = 1 + Math.floor(rnd() * 3); for (let k = 0; k < n; k++) K.box(w - 1, 2.6, 2.6, [0xc8402a, 0x2a5a9a, 0xe8a020, 0x3a7a4a, 0x8a8a8a][Math.floor(rnd() * 5)], cx, 1.3 + k * 2.65, zz + 2); if (rnd() < 0.22) { K.box(0.7, 22, 0.7, 0xf2c31a, cx, 11, zz + 9); K.box(0.7, 0.7, 18, 0xf2c31a, cx, 21.5, zz + 2); } }
      else if (T.props === 'sand') { K.geo(new THREE.SphereGeometry(1, 10, 6), 0xe0c088, cx, -0.8, zz + 5, 0, rnd() * 3, 0, w * 0.8, 2.5 + rnd() * 3, 7); if (rnd() < 0.45) { K.cyl(0.16, 0.22, 5, 0x8a6a3a, cx, 2.5, zz, 8); for (let a = 0; a < 6; a++) K.box(2.4, 0.06, 0.55, 0x3a8a3a, cx + Math.cos(a) * 1.1, 5, zz + Math.sin(a) * 1.1, a, 0, 0.35); } else if (rnd() < 0.3) K.geo(new THREE.SphereGeometry(1, 8, 5), 0x7a9a4a, cx, 0.2, zz - 2, 0, 0, 0, 1.4, 0.7, 1.2); } // dunes, palms, helmgras
      else { // the polder round Schiptagat: a ditch, cows, the odd windmill
        K.box(w, 0.02, 1.2, 0x3a6a7a, cx, 0.015, zz + 3); if (rnd() < 0.3) { K.box(1.6, 1.0, 0.7, W_, cx, 0.9, zz - 1); K.box(0.5, 0.5, 0.5, 0x1a1a1a, cx + 0.9, 1.3, zz - 1); for (const lx of [-0.5, 0.5]) K.box(0.14, 0.5, 0.14, W_, cx + lx, 0.25, zz - 1); }
        if (rnd() < 0.12) { K.cyl(1.2, 2.0, 7, 0x6a4a3a, cx, 3.5, zz + 12, 8); K.cyl(0.2, 1.4, 1.6, 0x3a2a24, cx, 7.8, zz + 12, 8); for (let a = 0; a < 4; a++) K.box(0.5, 6.5, 0.08, W_, cx - 1.3, 7 + Math.sin(a * Math.PI / 2) * 3.2, zz + 12 + Math.cos(a * Math.PI / 2) * 3.2, 0, a * Math.PI / 2, 0); }
      }
      x += w;
    }
    // ---- roadside furniture (2026-11-26): what makes a Dutch snelweg look like one
    for (const [bx, n] of [[X0 + EXIT0 - 300, 3], [X0 + EXIT0 - 200, 2], [X0 + EXIT0 - 100, 1]]) { // afritbakens: three, two, one blue stripe
      K.box(0.1, 1.5, 0.1, 0x8a8e94, bx, 0.75, SEDGE + 1.1); K.box(0.06, 1.5, 0.46, W_, bx - 0.06, 1.9, SEDGE + 1.1); for (let i = 0; i < n; i++) K.box(0.07, 0.2, 0.5, 0x1a4ab8, bx - 0.08, 2.35 - i * 0.42, SEDGE + 1.1, 0, 0.5, 0); }
    for (let x = X0 + 110; x < X0 + EXIT0 - 60; x += 260) { K.box(0.34, 1.5, 0.34, 0xf2c31a, x, 0.75, SEDGE + 1.3); K.box(0.4, 0.3, 0.4, 0x1a4a9a, x, 1.62, SEDGE + 1.3); K.box(0.9, 0.05, 0.9, 0x9a9690, x, 0.03, SEDGE + 1.3); } // praatpalen
    for (const vx of [X0 + 215, X0 + EXIT0 - 60].filter((v) => v < AIRW)) { // two viaducts: a deck high over the road, columns in the middenberm and the verge, the embankments, a railing
      const z0 = NEDGE - 20, z1 = SEDGE + 20, zc = (z0 + z1) / 2, zl = z1 - z0;
      K.box(11, 1.1, zl, 0xbdb8ae, vx, 11.3, zc); K.box(11.4, 0.3, zl, 0x9a968e, vx, 11.95, zc); K.box(9, 0.04, zl, 0x4a4c52, vx, 12.12, zc);
      for (const dx of [-5.5, 5.5]) { K.box(0.14, 0.9, zl, 0x6a8a9a, vx + dx, 12.6, zc); for (let z = z0 + 2; z < z1; z += 4) K.box(0.16, 1.0, 0.16, 0x5a6a74, vx + dx, 12.6, z); }
      for (const pz of [NEDGE - 1.1, NEDGE - 11.8, SEDGE + 1.9]) for (const dx of [-3.4, 3.4]) { K.cyl(0.6, 0.6, 10.8, 0xb0aba0, vx + dx, 5.4, pz, 14); K.box(1.8, 0.5, 1.8, 0xa8a398, vx + dx, 10.6, pz); }
      for (const [ez, s] of [[z0, -1], [z1, 1]]) { K.box(11, 1.0, 30, 0x6a8a4a, vx, 5.2, ez + s * 13.6, 0, s * -0.38, 0); K.box(9, 0.05, 30, 0x4a4c52, vx, 5.76, ez + s * 13.6, 0, s * -0.38, 0); }
      for (const [cx2, cz2, cc] of [[vx - 1.6, zc - 6, 0xc8102e], [vx + 1.7, zc + 9, 0xf2e8c8]]) { K.box(1.8, 0.7, 4.2, cc, cx2, 12.6, cz2); K.box(1.6, 0.55, 2.2, GL, cx2, 13.2, cz2 - 0.2); } // somebody crossing over the top
    }
    { const gx = X0 + 150, gz = SEDGE + 15; // a tankstation on the right: Kaasolie, with the shop, the canopy and the price totem
      K.box(46, 0.04, 20, 0x55575c, gx, 0.02, gz); K.box(18, 0.5, 10, W_, gx, 5.2, gz); K.box(18.2, 0.7, 10.2, 0xff8a1c, gx, 4.75, gz); for (const [dx, dz] of [[-7, -3.6], [7, -3.6], [-7, 3.6], [7, 3.6]]) K.cyl(0.22, 0.22, 4.5, 0xd8d4cc, gx + dx, 2.25, gz + dz, 10);
      for (const dx of [-5, 0, 5]) { K.box(1.2, 0.2, 3.2, 0x9a9690, gx + dx, 0.1, gz); for (const dz of [-0.9, 0.9]) { K.box(0.7, 1.5, 0.5, 0xf4f2ec, gx + dx, 0.95, gz + dz); K.box(0.72, 0.4, 0.52, 0xff8a1c, gx + dx, 1.5, gz + dz); K.box(0.5, 0.3, 0.05, GL, gx + dx, 1.15, gz + dz + 0.27); } }
      K.box(14, 3.6, 7, 0xe8e4dc, gx, 1.8, gz + 13); K.box(14.4, 0.5, 7.4, 0xff8a1c, gx, 3.85, gz + 13); K.box(9, 2.2, 0.08, 0x7ab8e8, gx, 1.5, gz + 9.48); K.box(1.6, 2.4, 0.1, 0x3a4a5a, gx + 5.4, 1.2, gz + 9.47);
      K.box(4.2, 0.75, 1.8, 0x2a5a9a, gx - 5, 0.7, gz + 4.2); K.box(2.2, 0.6, 1.6, 0x2a5a9a, gx - 5.2, 1.3, gz + 4.2); K.box(2.0, 0.44, 1.62, GL, gx - 5.2, 1.3, gz + 4.2); // somebody filling up
      K.box(0.5, 7.5, 0.5, 0x8a8e94, gx - 26, 3.75, gz - 6); sign([['KAASOLIE', 56, '#ffffff'], ['Euro95  1.98', 34, '#ffe14a'], ['Diesel  1.79', 34, '#ffe14a'], ['Koffie  W 2', 30]], 3.4, 4.4, gx - 26.3, 6.2, gz - 6, -Math.PI / 2, '#d86a10');
      sign([['KAASOLIE', 80, '#ffffff']], 9, 1.4, gx, 4.75, gz - 5.12, Math.PI, '#ff8a1c'); sign([['Tanken · Shop · WC', 40]], 5, 0.9, gx - 30, 2.4, SEDGE + 3.2); K.box(0.14, 2.0, 0.14, 0x8a8e94, gx - 29.9, 1.0, SEDGE + 3.2); }
    // the verge on the right: a sloot, and a row of trees that suits the land
    K.box(EXIT0 + 20, 0.03, 1.5, 0x35606a, X0 + EXIT0 / 2 - 20, 0.02, SEDGE + 3.6); K.box(EXIT0 + 20, 0.02, 0.5, 0x5a7a44, X0 + EXIT0 / 2 - 20, 0.04, SEDGE + 2.7);
    if (T.props !== 'sand' && T.props !== 'docks') for (let x = X0 - 20, i = 0; x < X0 + EXIT0 - 20; x += 13, i++) { if (Math.abs(x - (X0 + 150)) < 30 || Math.abs(x - (X0 + 215)) < 9 || x > AIRW) continue; const h = 9 + (i % 3) * 1.5, z = SEDGE + 5.6; K.cyl(0.16, 0.24, h * 0.45, 0x5e4a36, x, h * 0.22, z, 7);
      if (T.props === 'air' || T.props === 'polder' || T.props === 'villa') K.cyl(0.25, 1.25, h, [0x4f7a34, 0x5f8a3c, 0x46703a][i % 3], x, h * 0.62, z, 8); else K.geo(new THREE.SphereGeometry(1, 8, 6), [0x4f7a34, 0x5f8a3c, 0x46703a][i % 3], x, h * 0.62, z, 0, i, 0, 2.6, h * 0.36, 2.6); } // poplars by the polder, plane trees in town
    // far away: what tells you where you are
    if (T.props === 'brick' || T.props === 'hip') for (let x = X0 - 60, i = 0; x < X0 + LEN + 80; x += 22 + rnd() * 16, i++) { if (Math.abs(x - XC) < 30) continue;  const h = 16 + rnd() * 30, w = 12 + rnd() * 10, z = SEDGE + 78 + rnd() * 24, c = T.props === 'hip' ? [0xe8d8c8, 0xd8c8e0, 0xc8e0d8, 0xf0d8a8][i % 4] : [0x8a7a70, 0x9a8a7a, 0x6a6a72, 0xa89a88][i % 4]; K.box(w, h, 12, c, x, h / 2, z); for (let wy = 3; wy < h - 2; wy += 3.4) K.box(w - 2, 1.3, 0.1, 0xf2e6c0, x, wy, z - 6.03); }
    if (T.props === 'docks') for (let x = X0 + 40; x < X0 + LEN; x += 120) { if (Math.abs(x + 15 - XC) < 50) continue;  const z = SEDGE + 70; K.box(1.4, 40, 1.4, 0xf2c31a, x - 7, 20, z); K.box(1.4, 40, 1.4, 0xf2c31a, x + 7, 20, z); K.box(16, 1.6, 2, 0xf2c31a, x, 40, z); K.box(2, 1.6, 46, 0xf2c31a, x, 41.6, z - 12, 0, 0.14, 0); K.box(4, 3, 4, 0xe8e4dc, x, 37.6, z - 8); K.box(60, 14, 16, [0x2a3a5a, 0x5a2a2a, 0x2a4a3a][Math.round(x) % 3], x + 30, 7, z + 26); } // gantry cranes and a ship behind them
    if (T.props === 'sand') { K.cyl(1.6, 2.4, 22, 0xf4f2ec, X0 + EXIT0 - 80, 11, SEDGE + 80, 12); for (const y of [5, 11, 17]) K.cyl(2.0, 2.2, 2.2, 0xc8102e, X0 + EXIT0 - 80, y, SEDGE + 80, 12); K.cyl(1.2, 1.9, 2.6, 0x2a2e34, X0 + EXIT0 - 80, 23.3, SEDGE + 80, 10); } // the vuurtoren of De Zandwijk
    if (T.props === 'polder') for (let x = X0 + 60, i = 0; x < X0 + LEN; x += 70 + rnd() * 40, i++) { if (Math.abs(x - XC) < 46) continue;  const w = 30 + rnd() * 26, z = SEDGE + 70 + rnd() * 20, c = [0xd8d4ca, 0xc8ccd0, 0xe2dccc, 0xb8c0c4][i % 4]; K.box(w, 7 + rnd() * 3, 22, c, x, 4, z); K.box(w + 0.4, 0.4, 22.4, [0x2a5a9a, 0x8a8e94, 0xc8402a][i % 3], x, 8.3, z); K.box(w * 0.3, 3, 0.1, 0x3a4a5a, x - w * 0.2, 1.5, z - 11.05); } // Almere: flat XXL halls on the bedrijventerreinen, and the IJmeer glinting behind
    if (T.props === 'polder') K.box(LEN + 200, 0.05, 60, 0x5a8aa0, X0 + LEN / 2, 0.03, SEDGE + 130);
    if (T.props === 'air' || T.props === 'sand' || T.props === 'docks' || T.props === 'polder' || T.props === 'villa') for (const [tx, tz] of [[X0 + 200, SEDGE + 60], [X0 + 430, SEDGE + 78], [X0 + 640, SEDGE + 64]].filter(([tx]) => tx < AIRW)) turbine(tx, tz); // wind turbines, turning
    // sound barriers behind the far carriageway, and lamp masts in the middenberm
    for (let x = X0 - 40, i = 0; x < RX0 - 12; x += 8, i++) if (x + 8 < XFL - 182 || x > XFL + 8) K.box(7.8, 3.6, 0.3, i % 2 ? 0x5a8a6a : 0x4a7a5a, x + 4, 1.8, FEDGE - 1.0);
    for (let x = X0 + 20; x < X0 + LEN; x += 45) { if (Math.abs(x - XFL) < 9) continue; K.cyl(0.1, 0.18, 12, 0x8a8e94, x, 6, NEDGE - 0.6, 8); for (const s of [1, -1]) { K.box(0.2, 0.12, 3.6, 0x8a8e94, x, 11.9, NEDGE - 0.6 + s * 1.7, 0, s * -0.12, 0); K.box(0.5, 0.12, 0.9, 0xfff4d0, x, 11.95, NEDGE - 0.6 + s * 3.5); } } // double-armed masts, one arm over each carriageway
    scenery.add(...K.buildBlocks());
  }
  function layout() { // a different motorway every trip: where the works are and how the traffic is spread
    const o = R.opts; let s = ((state.raids | 0) * 7 + (deps.day ? deps.day() : 1) * 13 + String(o.to).length) % 2147483647 || 3; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    works.forEach((w) => { const x = (R.off || 0) > 200 ? X0 - 400 : X0 + 470 + rnd() * 16, /* a short hop round the ring joins past the works */ z = Z0 + LW; w.g.position.set(x, 0, z); box2(w.sol, x + 18.5, z, 14.5, 1.5); box2(w.sol2, x + 0.4, z, 4.2, 1.2); w.sol.off = w.sol2.off = false; });
    cars.forEach((c) => { c.w = c.push = 0; c.lane = c.lane0 ?? (c.lane0 = c.lane); c.g.position.set(X0 + (R.off || 0) + 60 + rnd() * (LEN - 200 - (R.off || 0)), 0, Z0 + c.lane * LW); c.g.rotation.y = 0; c.wreck = false; c.vv = c.v; });
    gang.forEach((g) => { g.on = false; g.dead = false; g.g.visible = false; if (g.g.userData.paint) g.g.userData.paint.color.setHex(0xff7a1a); });
    flash.material.opacity = 0;
    const cx = [X0 + 270 + rnd() * 30, X0 + 560 + rnd() * 30, X0 + 90 + rnd() * 30, X0 + 640 + rnd() * 40]; // two palen, two flitsbussen
    const use = [false, false, false, rnd() < 0.3]; // (2026-12-07, Tristan: fewer flitsers and flitsbussen) the strip is only the last stretch now: a flitsbus there on about one trip in three
    cams.forEach((c, i) => { c.x = use[i] ? cx[i] : X0 - 600 - i * 20; c.seen = c.done = c.honked = c.dead = false; for (const k of [...c.g.children]) if (k.userData.banana) c.g.remove(k); if (c.kind === 'paal') c.g.position.set(c.x, 0, SEDGE + 1.0); else { c.g.position.set(c.x, 0, SEDGE - 1.25); box2(c.sol, c.x - 0.6, SEDGE - 1.25, 3.4, 1.0); c.sol.off = false; } });
    far.forEach((f, i) => { f.g.position.x = X0 + i * 130 + rnd() * 60; });
    pol.reset(); pol.park(rnd() < 0.2 ? X0 + 330 + rnd() * 240 : 0); // some days a patrol car waits on the vluchtstrook with a speed gun
  }

  // ---- start
  function start(o) {
    if (R.active || (deps.blockedStart && deps.blockedStart())) return false;
    if (!van) { van = deps.makeVan(); van.visible = false; scene.add(van); veh = deps.fiets.adopt(van, { kind: 'car', name: 'Oofmobiel', own: true, quiet: true, half: 2.6, width: 2.0, locked: () => R.active && !R.over, k: { vmax: 19, acc: 7, brake: 16, rev: -5, turn: 1.5, grip: 4.5, r: 1.0, nose: 1.9 } }); veh.ground = groundAt; veh.cruise = { on: false, v: 0, off: (why) => cruiseOff(why) }; }
    R.opts = o; R.route = o.airport ? ROUTES.air : ROUTES[o.theme] || ROUTES.lampas;
    { // the ring (js/kaasgeo.js ringTrip): which exit, which way round, how far, and the exits passed on the way. Far trips use the
      // whole strip, near ones join it closer to their afrit; par follows the distance driven.
      const key = o.airport ? 'air' : /kipkruiden/i.test(String(o.to)) ? 'home' : ROUTES[o.theme] ? o.theme : 'lampas', fromKey = o.fromKey || (o.skipStreet ? Object.keys(WIJKEN).find((k) => WIJKEN[k].name === o.from) : null);
      R.awayKey = key === 'home' ? fromKey || null : key; // the district end, for the tow fee (D4)
      R.trip = o.free ? null : ringTrip(key, fromKey && fromKey !== key ? fromKey : key === 'home' ? 'lampas' : 'home'); // (2026-12-09) o.free: just driving, no destination (js/naad.js)
      if (!R.trip) { R.off = EXIT0 - 200; R.ringM = R.roadM = 0; R.par = 0; } else {
      R.off = Math.round(360 * (1 - Math.max(0, Math.min(1, (R.trip.km - 0.5) / 5))));
      R.ringM = R.trip.units * RING_SC; R.off = EXIT0 - 200; // the ring is driven for real now (js/ringweg.js); the strip is only the last stretch to the afrit
      R.roadM = R.trip.roadUnits * RING_SC; R.par = Math.round((22 + R.ringM / 30 + R.roadM / 19 + (key === 'air' || key === 'almere' || key === 'villa' ? 22 : 0)) * (deps.parMul ? deps.parMul() : 1)); } // parMul: Rijden perk Kaasland op je duim (js/vaardigheden.js)
    }
    if (R.kp) R.kp.end(); R.kp = null; R.kpo = o.kaping && !o.jump ? o.kaping : null; // (design 2) made on the A10, where js/ringweg.js is
    R.gv = o.goud ? createVlucht({ ...o.goud, keep: o.van && o.van.hidden ? GOUD.keep : 0, exit: exitName(R.trip.exit) }) : null; // De Grote Kraak, the bank
    R.villa = o.theme === 'villa'; R.villaBack = !!o.villaOut; // (2026-12-24) to Eddy's house off the A9, or from it back home
    Object.assign(R, { active: true, phase: 'street', t: 0, hp: carry.v, hp0: carry.v, tow: 0, towed: false, bumped: 0, wrecked: 0, smart: 0, bonus: 0, ambush: 0, over: false, hard: 0, lim: false, parkWarn: false });
    vBase = Math.max(15, ((o.van && o.van.maxV) || 26) * 0.72); Object.assign(veh.k, { vmax: vBase, acc: 7, curve: 0, turn: 1.5, grip: 4.5 }); veh.cruise.on = false; R.bananas = 3; veh.gripMul = Math.max(0.35, o.grip || 1);
    if (johanRun) johanRun.end(); johanRun = null; johanCue = o.johan || null;
    // (2026-12-07) Snelreis (js/snelreis.js): Mo's chauffeur drives, Eddy skips the ring. A district or home arrives at once, through
    // the usual arrival card; Schiptagat and Almere start on the last stretch of the A4/A6, where the forecourt and the hall are.
    const jumpKey = /kipkruiden/i.test(String(o.to)) ? null : o.airport || o.theme === 'air' ? 'air' : o.theme === 'almere' ? 'almere' : null;
    if (o.jump) { johanCue = null; R.jump = true; } else R.jump = false;
    if (o.jump && !jumpKey) { deps.oof.visible = false; deps.oofSolid.off = true; van.visible = true; van.position.copy(deps.oof.position); deps.fiets.mount(veh); R.phase = 'fade'; ev('start', { to: o.to }); finish(true); return true; }
    const sm = o.seam || null; // (2026-12-09, js/naad.js) rolling out of a quarter onto its stadsroute: no card, the van carries on as it was
    const begin = () => {
      if (!strip) buildStrip(); // the first trip builds the snelweg: behind the loading card now, not before the fade (prebuild() does it earlier)
      deps.oof.visible = false; deps.oofSolid.off = true; van.visible = true;
      if (sm) { van.position.set(sm.x, 0, sm.z); van.rotation.set(0, sm.h - Math.PI / 2, 0); } else { van.position.copy(deps.oof.position); van.rotation.copy(deps.oof.rotation); }
      deps.fiets.mount(veh); document.body.classList.add('ritting'); hudEl.style.display = 'block'; crashT = 0;
      if (sm) { ev('start', { to: o.to }); placeOnRing(R.trip ? R.trip.from : sm.from || exitFor(o.fromKey || 'home'), sm); return; }
      { const hint = document.querySelector('#fts .hint'); if (hint) hint.innerHTML = '<span class="ctl-mouse"><b>W</b> gas · <b>S</b> remmen · <b>A</b><b>D</b> sturen · <b>C</b> cruise <b>+</b><b>−</b> · <b>B</b> banaan · <b>H</b> claxon · <b>M</b> kaart</span><span class="ctl-pad"><b>RT</b> gas · <b>LT</b> remmen · <b>L</b> sturen · <b>X</b> cruise <b>▲</b><b>▼</b> · <b>Y</b> banaan · <b>B</b> claxon · <b>RB</b> camera · <b>Back</b> kaart</span>'; } // and the pad's (controller pass)
      const B = deps.buurt(); if (B) B.setPoint(deps.exit.x, deps.exit.z, 'Eddylaan · naar de A10');
      if (!o.skipStreet) deps.toast(`${o.from} → ${o.to}`, `Pull out and drive <b>east</b> to the end of the street: the <b>Eddylaan</b> (80) takes you to the <b>A10</b>${R.trip && R.trip.exit.street ? `, afrit ${R.trip.exit.id}` : `, then the <b>${R.route.a}</b>`}.${o.mission ? ' ' + o.mission : ''}`, 4.8);
      deps.snapCam(); ev('start', { to: o.to });
      if (o.villaOut) { enterRing(); fromVilla(); return; } // out of Eddy's front door: the van on his drive, nose to the exit road
      if (o.jump) { R.off = EXIT0 - 120; enterRing(); } // snelreis to Schiptagat / Almere: the chauffeur hands over just before the afrit
      else if (o.skipStreet) enterBig(); // from another district: straight onto the A10 at its exit (js/wijk.js)
    };
    if (sm) begin(); else fadeTo(begin, o.jump ? { kicker: `${o.driver ? 'Met Pa' : 'Snelreis'} · ${R.route.a} · afrit ${R.route.afrit}`, title: o.to, sub: o.driver ? 'Pa drives, Eddy gets the stories' : "Mo's chauffeur drives, Eddy naps in the passenger seat", theme: 'snelweg', art: `${R.route.a}|${o.to}`, tips: 'drive' } : roadCard(o, R.route));
    return true;
  }
  function fromVilla() { // the way back from the villa: the street behind the house, left up the crossing road, over the viaduct, down the oprit onto the A9 the other way, the knooppunt, home
    const B = veh.B; B.x = VPARK.x - 2; B.z = VPARK.z; B.h = 0; B.v = 0; veh.gnd = null; van.position.set(B.x, 0, B.z); van.rotation.y = B.h - Math.PI / 2; R.vWay = 0; R.south = '';
    Object.assign(veh.k, { vmax: vBase, turn: 1.5, grip: 4.5 }); setLevel(false);
    const Bu = deps.buurt(); if (Bu) Bu.setPoint(...WAY[0]); deps.snapCam();
    deps.toast('A9 · NAAR HUIS', 'Down the street past the flat, <b>left</b> at the cross street, and at the end <b>left</b> up and over the viaduct. Then the <b>oprit</b> down onto the A9 towards the A10. At the knooppunt the van knows the way home.', 5);
  }
  function toRing() { R.phase = 'fade'; fadeTo(enterBig, roadCard(R.opts, R.route)); }
  // ---- the roads of the map (2026-12-07, js/ringweg.js): from the quarter's gate down its stadsroute (80), up the oprit, round
  // the A10, off at whichever afrit Eddy takes, over the viaduct and down the stadsroute of the quarter he is going to
  let rw = null, rp = null;
  const ringweg = () => rw || (rw = createRingweg({ leads: deps.leads, open: deps.quarterOpen, airOpen: () => !!(deps.villaOpen && deps.villaOpen()), fogFar: () => (scene.fog ? scene.fog.far : 140), seen: deps.seen, streetAt: deps.streetAt, handIn: deps.handIn, lentOn: deps.lentOn, gateAt: (e, out) => (deps.gateAt ? deps.gateAt(e, out) : 9), THREE, scene, kit: deps.kit, lam: deps.lam, signTex: deps.signTex, makeCar: deps.makeCar, heavy: (k, i) => (k === 'coach' ? makeCoach() : k === 'caravan' ? makeCaravanCombo() : makeTruck(k, i)) }));
  const ringPol = () => rp || (rp = createRingPolitie({ law: deps.camLaw, THREE, rw: ringweg(), pol, paal: makeFlitspaal, bus: makeFlitsbus, B: () => veh.B }));
  const exitName = (e) => (e.kind === 'K' ? `${e.name} (${e.hw})` : `afrit ${e.id} ${e.to || e.name}`);
  function placeOnRing(from, sm, outer) { // outer: up the S-road from Badkaasdorp, outside the ring
    // at an exit's gate (or the far end of its motorway), nose to the ring; sm: or just where the van already is (js/naad.js)
    const W = ringweg(), p = W.start({ from, trip: R.trip, at: sm || null, outer }), o = R.opts;
    if (strip) { strip.visible = false; solidsOff(true); } ringPol().start(!!R.route && R.route.a !== 'A10');
    Object.assign(veh.k, { vmax: hwTop(), acc: o.van && o.van.turbo ? 11 : 7.5, curve: 3, turn: 1.05, grip: 9 });
    if (sm) { Object.assign(veh.B, { x: sm.x, z: sm.z, h: sm.h, hp: sm.h, v: sm.v || 0, vh: sm.vh ?? sm.h, yr: sm.yr || 0, sa: sm.sa || 0 }); veh.gnd = null; van.position.set(sm.x, p.y, sm.z); van.rotation.set(0, sm.h - Math.PI / 2, 0); }
    else { veh.B.x = p.x; veh.B.z = p.z; veh.B.h = p.h; veh.B.v = 11; } // (rolling out of the quarter's stadspoort) veh.gnd = null; van.position.set(p.x, p.y, p.z); van.rotation.y = p.h;
    deps.setBounds(p.box); R.up = false; R.west = false; R.phase = 'aring'; R.gl = ''; R.gt = 0; if (!sm) deps.snapCam();
    if (o.scout && !R.ambush && !R.kpo) setTimeout(() => { if (R.active && !R.over && R.phase === 'aring' && !rp.van.on) deps.toast('VERKENNEN', 'Scouting Oude Kaaswijk: the Lampas know this van. Expect them on the <b>A10</b>, one behind you and one ahead.', 4.5); }, 1500);
  }
  function enterBig() {
    const t = R.trip; placeOnRing(t.from); if (R.gv) { deps.toast('RIJDEN!', `Down the <b>${t.from.street}</b> onto the A10. Kevin on the phone: "Every afrit is closed, boss, but my uncle knows somebody at <b>${exitName(t.exit)}</b>. ONLY that one." ${t.passed.length} ${t.passed.length === 1 ? 'exit comes' : 'exits come'} first: drive past.`, 7); return; }
    const fs = t.from.street ? `the <b>${t.from.street}</b> (80) to the A10` : `the <b>${t.from.hw}</b> to the A10`, ts = t.exit.street ? `then the <b>${t.exit.street}</b> (80) into ${R.opts.to}` : `then the <b>${t.exit.hw}</b>`;
    deps.toast(`${R.opts.from} → ${R.opts.to}`, `${fs}, ${t.dir > 0 ? 'with the clock' : 'against the clock'} to <b>${exitName(t.exit)}</b>, ${ts}. Follow the yellow light. Every afrit on the map is real: take a wrong one and you drive back.`, 6);
  }
  // (2026-12-25) Badkaasdorp lies on the S108 and the S109 too: at the south end of either the A10 takes over, home or (with the
  // house still to reach) round to the A9; and who takes either afrit on his way to the house and turns away from the city rolls in there
  function leaveBy(id) { const key = id === 'S109' ? 'pijp' : 'lampas', back = R.villaBack, e = exitFor(key); R.phase = 'fade'; pol.reset();
    R.trip = ringTrip(back ? 'home' : 'villa', key); R.villaBack = false; R.off = EXIT0 - 200;
    fadeTo(() => { placeOnRing(e, null, true); deps.toast(`${id} → A10`, `Over the viaduct and onto the ring, ${R.trip.dir > 0 ? 'with the clock' : 'against the clock'} to <b>${exitName(R.trip.exit)}</b>. Follow the yellow light.`, 5); },
      { kicker: `${id} · Badkaasdorp uit`, title: 'A10', sub: back ? 'naar huis, Kipkruidenkwartier' : `rondje om, terug naar ${VILLA_NAME}`, theme: 'snelweg', art: `A10|${id}`, tips: 'drive' }); }
  const villaBound = () => (R.trip ? R.villa && !(R.opts && R.opts.villaOut) : !!(deps.villaOpen && deps.villaOpen()));
  function reached(ev) { // the end of a road: a quarter's gate, or where a motorway leaves the map
    const o = R.opts, t = R.trip, e = ev.exit; if (R.gv) { gvCtx.blocked(e, 0); return; } // with the gold in the back there is only one way (js/goudvlucht.js)
    if (ev.type === 'gate' && deps.seamGate) { const key = deps.seamGate(e); if (key) { seamOut(e, key); return; } } // (2026-12-09) a quarter stitched onto its gate: roll on in (js/naad.js)
    if (ev.type === 'buiten' && villaBound()) { R.phase = 'fade'; if (!t) { R.villa = true; R.opts = { ...o, to: VILLA_NAME, theme: 'villa', noPay: true }; R.route = ROUTES.villa; }
      fadeTo(() => { if (rw) rw.stop(); enterRing(e.id); }, { ...roadCard(R.opts, R.route), kicker: `${e.id} · Badkaasdorp in` }); return; }
    if (ev.type === 'buiten') { R.phase = 'fade'; deps.beep(220, 0.12, 'square', 0.04); fadeTo(() => { placeOnRing(e, null, true); deps.toast('OMGEKEERD', `The ${e.id} runs on to Badkaasdorp, and Eddy has no business there now. Turned round: back to the A10.`, 4); }, { kicker: `${e.id} · omkeren`, title: 'Badkaasdorp', sub: 'terug naar de A10', theme: 'snelweg', art: `A10|${e.id}`, tips: 'drive' }); return; }
    if (!t && ev.type !== 'gate' && ev.type !== 'buiten' && !(e.gate && ev.key === e.gate) && e.dest && e.dest.includes('villa') && deps.villaOpen && deps.villaOpen()) { // (js/ringweg.js: with Den Kaas open, only from the right-hand lane at the split)
      // (2026-12-24) just driving, onto the A4 with a house on the A9: home to the villa
      R.phase = 'fade'; R.villa = true; R.opts = { ...o, to: VILLA_NAME, theme: 'villa', noPay: true }; R.route = ROUTES.villa; fadeTo(() => { if (rw) rw.stop(); enterRing(); }, roadCard(R.opts, R.route)); return; }
    if (!t) { R.phase = 'fade'; deps.beep(220, 0.12, 'square', 0.04); // just driving, and this road goes nowhere Eddy can go yet: turned round
      fadeTo(() => { placeOnRing(e); deps.toast('AFGESLOTEN', `${ev.type === 'gate' ? `${e.to || e.name} is not open to Eddy yet` : `The ${e.hw} leaves Kaasland here`}. Turned round: back to the A10.`, 4); }, { kicker: `${ev.type === 'gate' ? e.id + ' ' + e.street : e.hw} · omkeren`, title: ev.type === 'gate' ? e.to : e.name, sub: 'terug naar de A10', theme: 'snelweg', art: `A10|${e.name}`, tips: 'drive' }); return; }
    if (e === t.exit && ev.type === 'gate' && (!e.gate || !t.key || t.key === e.gate)) { // (Den Kaas and Schiptagat share the A4: only the one he goes to)
      veh.B.v *= 0.35; const B = deps.buurt(); if (B) B.clearRoute(); finish(true); return; }
    if (e === t.exit) { R.phase = 'fade'; fadeTo(() => { if (rw) rw.stop(); enterRing(); }, roadCard(o, R.route)); return; } // Schiptagat on the A4, Almere on the A6: the old snelweg does the last stretch
    R.phase = 'fade'; deps.beep(220, 0.12, 'square', 0.04);
    const what = ev.type === 'gate' ? `${e.gate ? e.lead || 'Den Kaas' : e.to} is not where you are going` : `The ${e.hw} leaves Kaasland here`;
    fadeTo(() => { placeOnRing(e); deps.toast('VERKEERD GEREDEN', `${what}. Turned round: back to the A10, <b>${exitName(t.exit)}</b>.`, 4.5); },
      { kicker: `${ev.type === 'gate' ? e.id + ' ' + e.street : e.hw} · omkeren`, title: ev.type === 'gate' ? e.to : e.name, sub: `terug naar de A10, richting ${exitName(t.exit)}`, theme: 'snelweg', art: `A10|${e.name}`, tips: 'drive' });
  }
  function enterRing(via) { // via: over the S108 or the S109 into Badkaasdorp, instead of along the A9
    {
      pol.use(null); if (rp) rp.stop(); // the Kaasla's back on the strip
      const o = R.opts; dress(o.airport ? 'air' : o.theme || 'lampas'); layout(); strip.visible = true; solidsOff(false);
      Object.assign(veh.k, { vmax: hwTop(), acc: o.van && o.van.turbo ? 11 : 7.5, curve: 3, turn: 0.95, grip: 9 }); // the motorway: top gear, an engine that pulls hard right up to it (curve), and steering that changes lanes instead of spinning the van
      veh.B.x = X0 + 4 + (R.off || 0); veh.B.z = Z0 + LW; veh.B.h = Math.PI / 2; veh.B.v = 18; veh.gnd = null; van.position.set(veh.B.x, 0, veh.B.z);
      const air = isAir(); airShow(air); R.job = air ? (o.job || (deps.airJob && deps.airJob()) || null) : null; R.airIn = false; if (air) schip().start(R.job);
      deps.setBounds({ x0: X0 - 6, x1: X0 + LEN + 19, z0: air ? Math.min(ZJN - 6, schip().FLYZ - 10) : ZJN - 6, z1: air ? Math.max(PARK.z + 4, schip().TZ + 2) : o.theme === 'villa' ? SOUTH : PARK.z + 4 }); R.up = false; R.west = false; R.asking = false; setLevel(false);
      const B = deps.buurt(); if (B) { if (air) B.setPoint(sch.EX, sch.ZR + 20, 'Schiptagat'); else B.setPoint(parkAt().x, parkAt().z, o.to); } ring.position.set(parkAt().x, 0.08, parkAt().z);
      R.vWay = 0; R.via = via || null; if (via) { const F = FROM[via], q = veh.B; q.x = F.at[0]; q.z = F.at[1]; q.h = F.at[2]; q.v = 13; if (q.vh != null) q.vh = q.h; veh.gnd = null; van.position.set(q.x, 0, q.z); van.rotation.y = q.h - Math.PI / 2; Object.assign(veh.k, { vmax: vBase, turn: 1.5, grip: 4.5 }); if (B) B.setPoint(...F.way[0]); hoek.tick(0, q, false); hoek.buurt.tick(0, q, true); }
      R.phase = 'ring'; deps.snapCam();
      if (via) deps.toast(`A10 → ${via}`, via === 'S108' ? 'Badkaasdorp from the south: straight on over the two roundabouts, past KAASHART, then <b>right</b> into the cross street and <b>left</b> along the flat.' : 'Badkaasdorp from the west: up the S109, <b>right</b> past KAASHART, straight over the S108 and <b>left</b> along the flat.', 5.5); else
      if (R.villa && !R.villaBack) deps.toast('A10 → A4 → A9', `Knooppunt Badkaasdorp behind you: the <b>A9</b>. Afrit <b>3 Badkaasdorp</b> on the right at the end. Before the ramp climbs, keep <b>right</b>: your house is the one beside the slip road.`, 5); else
      if (air) deps.toast('A10 → A4', `Schiptagat: afrit ${R.route.afrit}, on the right at the end. Keep <b>right</b> where the afrit splits and you roll straight into the airport. Trucks keep right, the works close a lane, and there is a flitspaal at 120.`, 4.4); else deps.toast(R.route.a === 'A10' ? 'A10 RING' : `A10 → ${R.route.a}`, `${o.to}: afrit ${R.route.afrit}, on the right at the end. Up the ramp, then right for the town (left takes you over the snelweg and back). Trucks keep right, the works close a lane, and there is a flitspaal at 120.`, 4);
    }
  }
  // the motorway top speed: the van's own, up to the begrenzer at 155; Mo's turbo takes it out and adds a lot (js/garage.js)
  function hwTop() { const o = R.opts, own = vBase * 2.2; return o.van && o.van.turbo ? Math.min(TURBO_MAX, Math.max(TURBO_MIN, own + 10)) : Math.min(BEGRENZER, own); } // (2026-11-30) ~150 km/u in Dad's van: 120 comes far too easily
  // ---- the kaping (js/kaping.js): the run lives on the ring; the police clock and the afrit end the trip here
  const KAPING_POL = { n: 2, back: 45, front: 90 }, KAPING_PUSH = 0.5; // two Kaasla's under the 1 star of a first offence: one waiting ahead, one behind, close enough to be on him while he loads the last crate or drives off (90 and 220 m: they were near him for 8 of the 25 s and half the kapingen were a formality); PUSH: with crates in the back they shove more (js/polkern.js), and a shove costs a crate
  // the arrest, on either snelweg: the fine, the end of the trip, and a kaping's crates gone unless Mo's hidden compartment has them
  function arrested(fine, stars) { if (deps.onPolice) try { deps.onPolice('arrest', { fine, stars }); } catch (e) { console.error(e); }
    const W = `W ${fine.toLocaleString('nl-NL')}`; if (R.gv) { const k = R.gv.lost(); finish(false, 'OPGEPAKT', `The politie box the van in. Fine ${W}, and the gold goes back to the bank${k ? `. All but ${R.gv.bars(k)}, in Mo's hidden compartment` : ''}.`); return; } if (!(R.kpo && R.kp)) { finish(false, 'OPGEPAKT', `The snelweg politie pulls you off the ${R.phase === 'aring' ? 'A10' : R.route.a}. Fine ${W}, and the trip is over.`); return; }
    const r = R.kp.result(), hid = !!(R.opts.van && R.opts.van.hidden); R.kpSeized = !hid;
    finish(false, 'OPGEPAKT', `The politie box the van in. Fine ${W}${r.crates ? hid ? `; the ${r.crates} crates sit in Mo's hidden compartment and stay yours` : `; the ${r.crates} crates are seized` : ''}. The trip is over.`); }
  // the Lampas who wait for the scout (the Klusbord job says so; no other trip on the A10 has an ambush): the kaping's escort, without a truck
  const ambushRun = () => { R.ambush = 1; ev('ambush'); return (R.kp = createKapingRun({ ambush: true, rw: ringweg(), van: R.opts.van, spec: 'lampas', signTex: deps.signTex, smoke: deps.smoke, THREE, B: () => veh && veh.B })); };
  // a kaping with the politie behind him and crates in the back: Omkeren or a wreck is no way out, they take the crates (Mo's hidden compartment keeps them)
  const kpAtRisk = () => { if (R.gv) return R.gv.risk(); if (!(R.kpo && R.kp && pol.on) || (R.opts.van && R.opts.van.hidden)) return 0; return R.kp.result().crates | 0; };
  const kpRun = () => R.kp || (R.kp = createKapingRun({ rw: ringweg(), van: R.opts.van, spec: (R.kpo && R.kpo.spec) || 'lampas', signTex: deps.signTex, smoke: deps.smoke, THREE, B: () => veh && veh.B }));
  const kpCtx = { get B() { return veh.B; }, get t() { return R.t; }, get hitT() { return crashT; }, set hitT(v) { crashT = v; }, get noAuto() { return !R.kpo; }, damage: (n) => damage(n), crash: (rel) => { if (rel > 8) ev('crash'); crashSound(rel); }, toast: (a, b, t) => deps.toast(a, b, t), beep: (...a) => deps.beep(...a),
    police: () => { pol.trigger('kaping', polInfo(), KAPING_POL); }, // (slice 3) the clock ran out: not the end of the trip any more, the politie joins in
    get politie() { return pol.on; }, bounty: BOUNTY, spun: () => { R.wrecked++; ev('wreck'); deps.toast('WRAK!', `One of theirs is done. +W ${BOUNTY}.`, 1.8); }, // (the ambush)
    leave: () => { const r = R.kp.result(), w = (n) => `W ${(n | 0).toLocaleString('nl-NL')}`; R.kpOff = true;
      finish(false, r.crates ? 'ONTSNAPT' : 'KAPING MISLUKT', r.crates ? `Off the A10${r.pol ? ' with the politie on your bumper' : r.clock != null ? ` with ${Math.ceil(r.clock)} s on the clock` : ''}: ${r.crates} hot crates of ${r.name} in the back${R.kpLost ? ` (${R.kpLost} on the A10)` : ''}. The Russian pays ${w((r.fence || 75) * M)} each now, or wait 3 days.` : r.gone ? 'The truck got away. Home, empty.' : r.spawned ? 'Off the A10 without the crates. Home, empty.' : 'Off the A10 before the truck showed up.'); } };
  const gvCtx = { get rw() { return rw; }, get B() { return veh.B; }, get exit() { return R.trip.exit; }, chase: (n) => pol.trigger('goud', { ...polInfo(), to: exitName(R.trip.exit) }, { n, back: GOUD.back, front: GOUD.front }),
    leave: () => { const v = R.gv.V; finish(false, v.n ? 'ONTSNAPT' : 'EMPTY VAN', v.n ? `Off the A10 and into the garage of Kevin's uncle, door down, lights off: <b>${R.gv.bars(v.n)}</b> of the ${v.n0} are still in the van.` : 'Off the A10, with nothing in the back. The uncle makes soup.'); },
    blocked: (e, n) => { R.phase = 'fade'; pol.reset(); deps.beep(220, 0.12, 'square', 0.04); fadeTo(() => { placeOnRing(e); deps.toast('AFRIT DICHT', `${n ? `Motoragenten. They pull ${R.gv.bars(n)} out of the back before Eddy is round.` : 'Not this one.'} Back onto the A10: <b>${exitName(R.trip.exit)}</b> is the one.`, 4.5); },
      { kicker: `${e.id || e.hw} · afgezet`, title: 'AFRIT DICHT', sub: `terug naar de A10, richting ${exitName(R.trip.exit)}`, theme: 'snelweg', art: `A10|${e.name}`, tips: 'drive' }); } };
  const rpCtx = { get info() { return R.gv ? { ...polInfo(), to: exitName(R.trip.exit) } : polInfo(); }, get kaping() { return !!R.kpo || !!R.gv; }, damage: (n) => damage(n), arrest: (fine, st) => arrested(fine, st), hit: (rel) => { if (R.t - crashT > 0.6) { crashT = R.t; if (rel > 8) ev('crash'); damage((rel - 2) * 1.1); crashSound(rel); } },
    seen: () => rant('see'), pass: (c) => snapped(c, rp.van.v * 3.6, rw.A10_MAX, () => rp.zap(c)) };
  function damage(n) { if (R.over) return; if (n > 2) cruiseOff('crash'); n *= (R.opts.van && R.opts.van.dmg) || 1; R.hp = Math.max(0, R.hp - n); if (R.hp <= 0) { R.tow = towFee(); R.towed = true; finish(false, 'OOFMOBIEL KAPOT', `The van gave up. Freddy Sr. would have had words. Ahaval was one of them.${R.tow ? ` Garage Mo tows it home: −W ${R.tow.toLocaleString('nl-NL')}.` : ''}`); } }
  function crash(speed) { if (!R.active || R.over || R.t - crashT < 0.7) return; crashT = R.t; if (speed > 4) cruiseOff('crash'); if (speed > 9) ev('crash'); damage(Math.max(0, speed - 5) * (R.phase === 'ring' ? 0.9 : 1.3)); } // a scrape costs little, a wall at speed a lot
  function honked() { // Eddy's claxon: at a flitser within earshot it is worth something
    if (!R.active || R.over || (R.phase !== 'ring' && R.phase !== 'aring') || !veh) return; const B = veh.B, A10 = R.phase === 'aring', gap = (c) => (A10 ? c.s - rp.van.s : c.x - B.x);
    for (const c of A10 ? (rp && rp.van.on ? rp.cams : []) : cams) if (!c.honked && gap(c) < 110 && gap(c) > -50) { c.honked = true; const b = c.kind === 'bus' ? 30 : 15; R.bonus += b; rant('honk', `+W ${b} claxonbonus`); deps.beep(1047, 0.1, 'triangle', 0.05); if (deps.onHonk) deps.onHonk(c.kind);
      // (2026-12-09) a claxon is not an offence: the agents in the flitsbus only glare now, nobody comes after Eddy for it
      return; }
  }
  function giveUp() { if (!R.active || R.over) return; const fee = towFee(), w = fee ? `W ${fee.toLocaleString('nl-NL')}` : '', W = (n) => `W ${(n | 0).toLocaleString('nl-NL')}`; // the price up front (D4)
    const cr = kpAtRisk(), risk = cr ? ` <b>${R.gv ? `Every afrit is closed: the politie takes ${R.gv.bars(cr)}.` : `The politie is behind you: they take the ${cr} crates.`}</b>` : '';
    // the whole price (s3 E4/E5): Mo's tow spares the drive back, driving home yourself is free but wears the van; the dents go to Mo either way
    const fw = deps.failW ? deps.failW() : 0, dw = R.hp < 99 && deps.dentW ? deps.dentW(100 - R.hp) : 0, dents = dw ? ` The dents cost ${W(dw)} at Mo's either way.` : '', home = (tow, t) => { if (R.over) return; R.towed = true; R.tow = tow ? towFee() : 0; finish(false, 'OMGEKEERD', t()); };
    if (!fee) { deps.choice('Eddy Jr.', `Turn the Oofmobiel round and go home? The trip is lost.${risk}`, ['Omkeren', 'Keep driving'], (i) => { if (i === 0) home(false, () => 'Back to the warehouse.'); }); return; } // still in the home street: nothing to drive back (R.towed: no trip wear)
    deps.choice('Eddy Jr.', `Turn the Oofmobiel round and go home? The trip is lost.${risk} Garage Mo's tow truck brings the van home for <b>${w}</b>${deps.insured && deps.insured() ? ' (half paid by the insurance)' : ''}. Drive it back yourself and it costs nothing now, but the van takes the wear: <b>${W(fw)}</b> at Mo's.${dents}`, [`Tow home · ${w}`, `Drive home · wear ${W(fw)}`, 'Keep driving'],
      (i) => { if (i === 0) home(true, () => `Garage Mo towed the van back to the warehouse: −W ${R.tow.toLocaleString('nl-NL')}.`); else if (i === 1 && !R.over) finish(false, 'OMGEKEERD', `Eddy limps the Oofmobiel home himself. The wear goes on Mo's bill: ${W(fw)}.`); }); }
  // (2026-12-09, js/naad.js) through the gate into a quarter stitched onto it: the trip ends on the spot, no card. A planned trip
  // arrives if this is where it was going; any other open quarter (home included) ends it unarrived, and Eddy is simply there
  function seamOut(e, key) { const t = R.trip, B = veh.B, arrived = !t || (e === t.exit && (!e.gate || !t.key || t.key === key));
    finish(arrived, arrived ? '' : 'OMGEKEERD', arrived ? '' : `Off the ${t && t.exit.hw ? t.exit.hw : 'A10'} somewhere else: the trip to ${R.opts.to} is off.`, { x: B.x, z: B.z, h: B.h, v: B.v, vh: B.vh, yr: B.yr, sa: B.sa, key, e }); }
  function stopSeam() { if (johanRun) johanRun.end(); johanRun = johanCue = null; // like stop(), but the van carries on in the quarter: nothing is put back, the camera is not touched, the roads stay drawn behind
    if (!R.active) return;
    if (deps.fiets.current === veh) { veh.locked = () => false; deps.fiets.dismount(); veh.locked = () => R.active && !R.over; }
    R.active = false; R.phase = null; hudEl.style.display = 'none'; ladenEl.style.display = 'none'; ladenEl.dataset.k = ''; document.body.classList.remove('ritting'); if (R.kp) { R.kp.end(); R.kp = null; } R.kpo = null;
    van.visible = false; rantEl.style.display = 'none'; airShow(false); R.job = null; if (headPool) headPool.visible = false; pol.reset(); cruiseOff(); for (const f of flying) f.g.removeFromParent(); flying.length = 0;
    if (strip) { strip.visible = false; solidsOff(true); } if (rp) rp.stop(); if (rw) rw.stop(true);
    deps.setBounds(null); const B = deps.buurt(); if (B) B.clearRoute(); deps.oof.visible = true; deps.oofSolid.off = false;
  }
  const fastPay = () => Math.max(0, Math.round(((R.par || PAR) - R.t) * 3 * M)); // the seconds under par; on the bill too (playtest 2027-01-01: fee and wrecks did not add up to the total)
  function finish(arrived, title, sub, sm) {
    if (R.over) return; { const n = !arrived && (title === 'OMGEKEERD' || title === 'OOFMOBIEL KAPOT') ? kpAtRisk() : 0; if (n) { if (R.gv) { R.gv.lost(); sub += ` The politie takes ${R.gv.bars(n)} out of the van.`; } else { R.kpSeized = true; sub += ` The politie was right behind you: the ${n} crates are seized.`; } } } R.over = true;
    if (sm) { const o = R.opts, free = !R.trip, pay = !arrived || free ? 0 : o.noPay ? (R.bonus | 0) : Math.max(0, BASE_PAY + R.wrecked * BOUNTY + fastPay()) + (R.bonus | 0);
      if (arrived && !free) { ev('arrive', { t: R.t, par: R.par || PAR, bumped: R.bumped, dents: Math.round(R.hp0 - R.hp) }); deps.beep(523, 0.15, 'triangle', 0.06); setTimeout(() => deps.beep(784, 0.3, 'triangle', 0.06), 160);
        deps.toast('AANGEKOMEN!', `${o.to} in ${fmtT(R.t)} (par ${fmtT(R.par || PAR)}). ${o.noPay ? (o.arrived || '') : `Fee W ${BASE_PAY}${R.wrecked ? ` · ${R.wrecked} wrecked +W ${R.wrecked * BOUNTY}` : ''}${fastPay() ? ` · ${fmtT((R.par || PAR) - R.t)} under par +W ${fastPay()}` : ''}${R.smart ? ` · CJIB already took W ${R.smart}` : ''}${R.bonus ? ` · claxonbonus +W ${R.bonus}` : ''} · total W ${pay}.`}`, 4.5); }
      else if (!arrived) { ev('fail', { title }); deps.toast('ANDERE AFSLAG', sub, 3.6); }
      const res = { speed: Math.abs(sm.v || 0), arrived, pay, time: R.t, wrecked: R.wrecked, bumped: R.bumped, air: false, job: R.job, why: arrived ? '' : title, seam: sm, place: sm.key, cancelled: !arrived, free, target: R.opts && R.opts.raidId || null };
      if (sm.key === 'home') atHome(R.hp); else carry.v = R.hp; stopSeam(); if (deps.seamArrive) deps.seamArrive(res); if (o.onDone) o.onDone(res); return; }
    const o = R.opts, pay = !arrived ? 0 : o.noPay ? (R.bonus | 0) : Math.max(0, BASE_PAY + R.wrecked * BOUNTY + fastPay()) + (R.bonus | 0); // the flitsboetes went to the CJIB on the spot (deps.onFine)
    if (arrived) { ev('arrive', { t: R.t, par: R.par || PAR, bumped: R.bumped, dents: Math.round(R.hp0 - R.hp) }); deps.beep(523, 0.15, 'triangle', 0.06); setTimeout(() => deps.beep(784, 0.3, 'triangle', 0.06), 160); }
    else { ev('fail', { title, towed: R.towed, kaping: !!R.kpOff }); deps.beep(160, 0.3, 'sawtooth', 0.06); if (R.tow && deps.tow) deps.tow(R.tow, title === 'OMGEKEERD' ? 'Omkeren' : 'a wreck'); }
    const villaIn = arrived && R.villa && !R.villaBack, villaHome = arrived && R.villaBack; // (2026-12-24) Eddy's house off the A9
    if (arrived && R.jump && o.driver) deps.toast(String(o.to).toUpperCase(), o.driver, 4); else if (arrived && R.jump && !(sch && sch.on)) deps.toast('SNELREIS', `${o.to}. Mo's chauffeur hands Eddy the keys and takes the tram back.${o.arrived ? ' ' + o.arrived : ''}`, 3.4); else
    if (villaIn) deps.toast('THUIS', `Afrit 3, keep right, and there it is: ${VILLA_NAME}. The Oofmobiel on your own paving, the A9 humming behind the wall.`, 3.6);
    else if (villaHome) deps.toast('A9 · NAAR HUIS', 'The knooppunt, the A4, the A10 and the Eddylaan: home to Kipkruidenkwartier.', 3);
    else deps.toast(arrived ? (sch && sch.on ? 'A4 · NAAR HUIS' : 'AANGEKOMEN!') : title, arrived && sch && sch.on ? 'Off the forecourt, up the A4 and home to Kipkruidenkwartier.' : arrived ? `${o.to} in ${fmtT(R.t)} (par ${fmtT(R.par || PAR)}). ${o.noPay ? (o.arrived || '') : `Fee W ${BASE_PAY}${R.wrecked ? ` · ${R.wrecked} wrecked +W ${R.wrecked * BOUNTY}` : ''}${fastPay() ? ` · ${fmtT((R.par || PAR) - R.t)} under par +W ${fastPay()}` : ''}${R.smart ? ` · CJIB already took W ${R.smart}` : ''}${R.bonus ? ` · claxonbonus +W ${R.bonus}` : ''} · total W ${pay}.`}` : sub, 4.5);
    const J = R.job, res = { villa: villaIn, villaHome, speed: veh ? Math.abs(veh.B.v) : 0, arrived, pay, time: R.t, wrecked: R.wrecked, bumped: R.bumped, air: arrived && !!(sch && sch.on), job: J, why: arrived ? '' : title, kaping: R.kpo ? { ...(R.kp ? R.kp.result(title) : { crates: 0, spawned: false }), seized: !!R.kpSeized, lost: R.kpLost || 0 } : null, goud: R.gv ? R.gv.result(title) : null };
    if (R.kp) R.kp.end(); R.kpSeized = R.kpOff = false; R.kpLost = 0;
    const wk = WIJKEN[o.theme], home = !arrived || res.air || villaIn || /kipkruiden/i.test(o.to); if (home) atHome(R.hp); else carry.v = R.hp;
    const card = villaIn ? { kicker: `${R.route.a} · afrit ${R.route.afrit} · thuis`, title: VILLA_NAME, sub: "Badkaasdorp · Eddy's own front door", theme: 'home', tips: 'home' } : home ? { kicker: arrived ? `${R.route.a} · afslag naar huis` : 'Terug naar huis', title: 'Kipkruidenkwartier', sub: 'Eddy & Zn · the warehouse on the kade', theme: 'home', tips: 'home' }
      : { kicker: `Afrit ${R.route.afrit} · welkom in`, title: o.to, sub: wk ? [wk.real, wk.gang && wk.gang !== 'customers' && !wk.market && !wk.custom ? `${wk.gang} turf` : ''].filter(Boolean).join(' · ') : '', theme: o.airport ? 'air' : o.theme || 'lampas', art: o.to, tips: o.airport || o.theme === 'air' ? 'air' : 'wijk' };
    setTimeout(() => fadeTo(() => { stop(); if (o.onDone) o.onDone(res);
      if (villaIn && deps.villaArrive) deps.villaArrive(); // straight in through the front door, behind the same card (js/main.js -> js/woning.js)
      if (villaHome && deps.home) deps.home(); // back on the kade at the wheel, as from the airport
      if (res.air) { if (deps.home) deps.home(); if (J && J.aboard && !J.done) { J.done = true; if (J.onHome) J.onHome(res); } } // off the A4 at home: back on the kade at the wheel, the passenger with you
    }, card), R.jump && arrived && !(sch && sch.on) ? 0 : arrived ? 900 : 1400);
  }
  function stop() { if (johanRun) johanRun.end(); johanRun = johanCue = null; // everything back where it was: the van on its parking, Eddy next to it
    if (!R.active) return;
    R.active = false; R.phase = null; hudEl.style.display = 'none'; ladenEl.style.display = 'none'; ladenEl.dataset.k = ''; document.body.classList.remove('ritting'); if (R.kp) { R.kp.end(); R.kp = null; } R.kpo = null;
    if (deps.fiets.current === veh) { veh.locked = () => false; deps.fiets.dismount(); veh.locked = () => R.active && !R.over; }
    van.visible = false; rantEl.style.display = 'none'; airShow(false); R.job = null; if (headPool) headPool.visible = false; pol.reset(); cruiseOff(); for (const f of flying) f.g.removeFromParent(); flying.length = 0;
    if (strip) { strip.visible = false; solidsOff(true); } if (rp) rp.stop(); if (rw) rw.stop();
    deps.setBounds(null); const B = deps.buurt(); if (B) B.clearRoute();
    deps.oof.visible = true; deps.oofSolid.off = false;
    player.visible = true; player.position.set(deps.oof.position.x + 1.9, 0, deps.oof.position.z + 2.2); player.rotation.set(0, 0, 0); deps.snapCam();
  }

  // ---- per frame
  const hardHit = () => { if (R.t - (R.hardT ?? -99) > 30) R.hard = 0; R.hardT = R.t; if ((R.hard = (R.hard | 0) + 1) >= 2 || pol.on) pol.trigger('hit', polInfo()); };
  // past a flitser: the fine, and the politie after him when it is far too fast. max: the limit there
  function snapped(c, kmh, max, zap) { const F = flitsFine(kmh, max);
    if (c.dead) { if (F.fine) rant({ nl: BLIND_NL, he: BLIND_HE }); return; } // a banana on the lens: it sees nothing
    if (!F.fine) return; const base = F.fine + (c.kind === 'bus' ? 30 : 0), r = deps.onFine ? deps.onFine(base, c.kind, F) : { amt: base, paid: 0, mul: 1 }; R.smart += r.amt; R.bumped++; zap(); deps.beep(1400, 0.05, 'square', 0.05);
    deps.toast(F.ovj ? 'FLITS! OFFICIER VAN JUSTITIE' : 'FLITS!', `Gemeten ${Math.round(kmh)}, gecorrigeerd ${F.c} km/u: ${F.over} te hard${max !== 120 ? ` (max ${max})` : ''}. The CJIB will send W ${r.amt}${r.mul > 1 ? ` (×${r.mul}: your ${r.n === 2 ? 'second' : r.n === 3 ? 'third' : r.n + 'th'} this week)` : ''}, plus W 9 administratiekosten.${F.ovj ? ' Fifty over: that is not a boete any more, that is a court date.' : ''}`, 4.2);
    if (!pol.on && F.over > 30) polLater('flits', 1200); }
  // the van against another vehicle on the last stretch, which runs along x (js/botsing.js): c remembers the pair, o is the other one
  const TA = { s: 0, d: 0, v: 0, w: 0 };
  function touch(c, o, B, dt, dims, opt) { const sn = Math.sin(B.h), cs = Math.cos(B.h), sl = B.sl || 0, ex = Math.max(0, Math.abs(cs) - 0.2); TA.s = B.x; TA.d = B.z; TA.v = sn * B.v + sl * cs; TA.w = cs * B.v - sl * sn; const v0 = TA.v, w0 = TA.w;
    const m = meet(c, TA, o, { ha: 2.35 * Math.abs(sn) + ex, wa: Math.abs(sn) + 2.35 * ex, wb: 1, ...dims }, dt, opt); if (!m) return null;
    if (TA.v !== v0 || TA.w !== w0) shoveVan(B, TA.v - v0, TA.w - w0); B.x = TA.s; B.z = TA.d; if (m.side) { slideAlong(B, Math.PI / 2, dt); B.v *= 1 - Math.min(0.3, dt * 0.08); } return m; }
  // which way the road runs under the van (js/stuur.js): the snelweg along x, the ramps their own way, the streets behind them along x and z (Badkaasdorp's bend: js/badkaasdorp.js wayAt)
  const DIR = { h: 0, k: 0 };
  function roadDir(B) {
    if (R.phase === 'aring') return rw ? rw.wayAt(B) : null; if (R.phase !== 'ring') return null;
    let be = 9; const take = (h, k) => { const e = Math.abs(Math.asin(Math.max(-1, Math.min(1, Math.sin(h - B.h))))); if (e < be) { be = e; DIR.h = h; DIR.k = k; } };
    if (!R.up && B.z > FEDGE - 1 && B.z < SEDGE + 1) take(Math.PI / 2, 0); else { const W = hoek && isVilla() ? hoek.buurt.wayAt(B) : null; if (W) { take(W.h, W.k); if (Math.abs(B.x - XC) < RW2) take(0, 0); } else { take(Math.PI / 2, 0); take(0, 0); } }
    if (B.x > RX0 - 4) for (const Q of [RAMP_S, RAMP_N]) { const n = rampNear(Q, B.x, B.z); if (n.q > 6 || n.s < 0.5 || n.s > Q.L - 0.5) continue; const p = rampAt(Q, n.s - 7), q = rampAt(Q, n.s + 7); take(Math.atan2(p.tx + q.tx, p.tz + q.tz), Math.atan2(p.tz * q.tx - p.tx * q.tz, p.tx * q.tx + p.tz * q.tz) / 14); }
    return DIR; }
  // the arrows on the road (js/routeguide.js): the points to drive from the van to the next point and past it, in the lane. On the ring that is
  // js/ringweg.js path(); on the last stretch the lanes below: the snelweg both ways, the afrit, the oprit, the road over the viaduct, and what lies behind it
  const nets = {}, half = {}; function net(piece) { const kind = sch && sch.on ? 'air' : isVilla() ? 'villa' : 'town'; if (nets[kind]) return piece ? null : nets[kind];
    if (half[kind]) { for (;;) { const r = half[kind].next(); if (r.done) { half[kind] = null; nets[kind] = r.value; if (piece) r.value.ahead([[parkAt().x, parkAt().z]]); return piece ? true : r.value; } if (piece) return true; } } // piece: only a bit of the work; null when there is none left
    const xe = X0 + LEN + 40, L = [-1, 0, 1].map((l) => ({ p: line(X0 - 40, Z0 + l * LW, xe, Z0 + l * LW), fast: true, w: 1.02 - l * 0.02 })), XA = X0 + EXIT0 + TAPER * 0.7; // keep right
    L.push(...[3.2, 6.5, 9.8].map((d, i) => ({ p: line(xe, NEDGE - d, X0 - 40, NEDGE - d), fast: true, w: 1.04 - i * 0.02 })), { p: line(XA, ZU, RX0 + (kind === 'air' ? 8 : -1), ZU), fast: true, open: [14, 80] });
    if (kind === 'air') L.push(...schip().lanes()); else {
      const pts = (Q, a, b, d = () => 0) => { const n = Math.ceil((b - a) / 4); return Array.from({ length: n + 1 }, (_, i) => { const s = a + (b - a) * i / n, p = rampAt(Q, s), o = d(s); return [p.x + p.tz * o, p.z - p.tx * o]; }); }, yS = (x, z) => PROF_S.y(rampNear(RAMP_S, x, z).s), yN = (x, z) => PROF_N.y(rampNear(RAMP_N, x, z).s);
      L.push({ p: pts(RAMP_S, 0, RAMP_S.L - 3), y: yS, open: [RAMP_S.L - 12, 1e9] }, { p: pts(RAMP_S, RAMP_S.L - 62, RAMP_S.L - 0.5, (s) => 3.5 * FLARE(RAMP_S, s)), y: yS, open: [54, 1e9] }, // up the afrit, and its lane for turning left
        { p: pts(RAMP_N, 0, RAMP_N.L), y: yN, open: [0, 8] }, { p: line(RX0, RZN, RX0 - 150, RZN), fast: true, open: [10, 105] }, // the oprit and its invoegstrook
        { p: line(XC - RW2 / 2, ZJN - 6, XC - RW2 / 2, ZLOW), y: (x, z) => yCross(z), turn: true }, { p: line(XC + RW2 / 2, ZLOW, XC + RW2 / 2, ZJN - 6), y: (x, z) => yCross(z), turn: true });
      if (kind === 'villa') L.push({ p: [...hoekhuis().FORK.P, [VPARK.x, VPARK.z]] }, ...hoekhuis().buurt.lanes()); }
    half[kind] = laneNetting(L); return piece ? true : net(); }
  function lanePath(rt, y = 0) { if (!R.active || !veh) return null; const B = veh.B; if (R.phase === 'aring') return rw ? rw.path(6, 110) : null; if (R.phase !== 'ring') return null;
    const up = B.x < XC - RW2 - 4 && R.up ? rampNear(RAMP_N, B.x, B.z) : null; if (!R.west && ((up && up.q < 6) || (B.z < FEDGE + 3 && B.x < RX0 + 60 && Math.sin(B.h) < 0))) rt = { x: turnX(), z: NEDGE - 6.5 }; // on the oprit there is one way: down it and on to the knooppunt
    const G = [[rt.x, rt.z]], is = (q) => q && Math.abs(q[0] - rt.x) < 1 && Math.abs(q[1] - rt.z) < 1, then = (W) => { const i = W.findIndex(is); if (i >= 0) G.push(...W.slice(i + 1, i + 4)); }; // the points after this one, so that the van comes past it in the right lane
    if (isVilla()) { if (R.via && !R.villaBack) then([...FROM[R.via].way, [VPARK.x, VPARK.z]]); else if (R.villaBack && !R.west) { if (R.south) for (let q = outWay(rt.x, rt.z + 3), n = 0; n < 2 && !is(q); n++) { G.push(q); const o = outWay(q[0], q[1] + 3); if (o[1] === q[1]) break; q = o; } else then([...WAY, [XC - RW2, ZJN - 6], [turnX(), NEDGE - 6.5]]); } }
    const P = net().path({ x: B.x, z: B.z, y, h: B.h }, G.map(([x, z]) => [x, z]), 6, 110);
    if (P && !R.west) for (const w of works) { const x = w.g.position.x; for (const p of P) if (Math.abs(p[1] - Z0 - LW) < 1.2 && p[2] < 1) { const d = p[0] - x; p[1] -= LW * ss((d + 105) / 50) * (1 - ss((d - 40) / 50)); } } // round the works, a lane to the left
    return P; }
  const hitBox = (ax, az, ahx, ahz, bx, bz, bhx, bhz) => Math.abs(ax - bx) < ahx + bhx && Math.abs(az - bz) < ahz + bhz;
  function update(dt) {
    if (!R.active || R.over || R.phase === 'fade' || !veh || deps.fiets.current !== veh) return;
    if (!state.inDialogue && !state.inPC) R.t += dt; // the run clock stops while someone is talking (Johan) or the PC is open
    const B = veh.B, sp = Math.abs(B.v);
    { const bd = R.phase === 'aring' && rw ? rw.root.userData.backdrop : R.phase === 'ring' && strip ? strip.userData.backdrop : null, lp = R.phase === 'aring' && rw ? rw.lOf(B.x, B.z) : [B.x, B.z]; if (bd) { const r = R.phase === 'aring' && rw.state.cur; bd.userData.skin(r === (rw && rw.A4X.K) && rw.state.s < r.split ? 'haag' : null); } /* the ministries, from the A4 */ if (bd) bd.userData.follow(lp[0], van.position.y, lp[1], scene); } // the skyline stays round the van (in the network's own coordinates: js/ringweg.js setAnchor)
    { const n = deps.nightK ? deps.nightK() : 0; headPool.visible = n > 0.3; if (headPool.visible) { headPool.position.set(B.x + Math.sin(B.h) * 9, 0.09, B.z + Math.cos(B.h) * 9); headPool.rotation.y = B.h - Math.PI / 2; } } // the van's headlights on the road
    if (R.phase === 'street') {
      if (B.x >= deps.exit.x - 3 && Math.abs(B.z - deps.RC) < 6) toRing();
      hud(); btnState(); return;
    }
    if (R.phase === 'aring') { // on the A10 itself (js/ringweg.js)
      const res = rw.update(dt, B, { red: () => { if (R.t - (R.redT || -9) > 6) { R.redT = R.t; deps.toast('DOOR ROOD', 'That light was red. Nobody saw it. This time.', 2.4); deps.beep(300, 0.12, 'square', 0.04); } }, knock: (rel) => { if (rel > 2 && R.t - crashT > 0.6) { crashT = R.t; crashSound(rel); } }, scrape: (s) => { if (R.t - crashT > 0.8) { crashT = R.t; damage(Math.max(0, s - 12) * 0.12); } },
        bump: (rel, car) => { if (car && R.kp && R.kp.core && R.kp.core.civ(rel)) deps.toast('112', 'A hard hit on a civilian car: someone else called it in too. The police clock: −10 s.', 2.2); if (rel > 2 && R.t - crashT > 0.6) { crashT = R.t; if (rel > 8) ev('crash'); damage((rel - 2) * 1.1); crashSound(rel);
          if (car && car.ring && rel > 10 && !R.over && !(R.kpo && R.kp && !R.kp.politie)) hardHit(); } } }); // (a kaping has its 112 clock for that, until it has run out)
      if (res) { reached(res); hud(); btnState(); return; }
      if (johanCue && !johanRun && !R.gv && !R.kpo) { const st = rw.state; if (st.cur.kind === 'cross') johanRun = johanCue.scene(rw); } // Johan pulls up beside the van on a 2x2 road (js/johan.js)
      if (johanRun) { const q = johanRun.tick(dt, B); if (q) { johanRun = null; if (q === 'done') johanCue = null; } else if (johanRun.ph === 'talk' || johanRun.ph === 'come') veh.cruise.on = false; }
      if (!R.prep && R.t > 3 && villaBound() && (R.beat = (R.beat | 0) + 1) % 3 === 0) R.prep = !(hoekhuis().prep() || net(true)); // on his way to the house: its neighbourhood and the neighbours, a piece every third frame, so there is nothing left to wait for when he gets there
      bananas(dt); if (rantT > 0 && (rantT -= dt) <= 0) rantEl.style.display = 'none';
      if (R.kpo && R.kp) pol.state.push = R.kp.carried ? KAPING_PUSH : 0; else if (R.gv) pol.state.push = R.gv.V.n ? GOUD.push : 0;
      ringPol().tick(dt, rpCtx); if (R.over) return;
      if (R.opts.scout && !R.ambush && !R.kpo) { if (R.opts.van && R.opts.van.tint) { if (rp.van.on) { R.ambush = 2; deps.toast('GETINTE RAMEN', 'Two Lampas cars on the vluchtstrook. They look straight at the Oofmobiel and see nobody. Worth every Wilder.', 3.4); } } else ambushRun(); }
      if (R.kpo || R.kp) { kpRun().tick(dt, kpCtx); if (R.over) return; }
      if (R.gv) { R.gv.tick(dt, gvCtx); if (R.over || R.phase !== 'aring') { hud(); btnState(); return; } }
      if ((R.gt = (R.gt || 0) - dt) <= 0) { R.gt = 0.25; const g = rw.guide(), Bu = deps.buurt(); if (g && Bu && g.label + '|' + Math.round(g.x) !== R.gl) { R.gl = g.label + '|' + Math.round(g.x); Bu.setPoint(g.x, g.z, g.label, true, rw.groundAt(g.x, g.z)); } } // the sat-nav: the yellow light stands at the next turn
      hud(); btnState(); return;
    }
    // hit from behind he gets out of the way: the lane on the right first, if there is room and no roadworks in it, else the left one
    function makeWay(c) { const x = c.g.position.x; for (const l of [c.lane + 1, c.lane - 1]) { if (l < -1 || l > 1) continue; const z = Z0 + l * LW, near1 = (q, h) => Math.abs(q.z - z) < 2.2 && Math.abs(q.x - x) < c.half + h + 7;
      if (cars.some((o) => o !== c && near1(o.g.position, o.half)) || pol.units.some((u) => u.mode !== 'off' && near1(u.g.position, u.half)) || (l === 1 && works.some((w) => { const d = w.g.position.x - x; return d > -50 && d < 200; }))) continue; c.lane = l; c.push = 2; return; } }
    // traffic: everybody keeps their lane and their speed, brakes for what is in front, and stays within sight of the van
    for (const c of cars) {
      const p = c.g.position; if (c.wreck) { if (p.x < B.x - 140) { c.wreck = false; p.x = B.x + 230; } continue; }
      let want = c.push > 0 ? Math.max(c.v, Math.min(B.v + 1.5, c.truck ? c.v + 3 : 99)) : c.v; const free = want, pz = p.z, to = (z) => { p.z += Math.max(-3, Math.min(3, (z - p.z) * 1.5)) * Math.min(dt, 0.1); }; if (c.push > 0) c.push -= dt; // hit from behind: he puts his foot down
      const look = 12 + c.vv * 1.3; // (2026-12-05) far enough ahead to stop from 120 for a van standing on the road, not 12 m
      for (const q of cars) if (q !== c && Math.abs(q.g.position.z - p.z) < 1.5 && q.g.position.x > p.x && q.g.position.x - p.x < c.half + q.half + look) want = Math.min(want, (q.wreck ? 0 : q.vv) - 1 - Math.max(0, c.half + q.half + 6 - (q.g.position.x - p.x)));
      if (c.lane === 1) { let tz = Z0 + LW; for (const w of works) { const d = w.g.position.x - p.x; if (d > -40 && d < 110) tz = Z0; } to(tz); } // round the works and back
      if (!R.up && Math.abs(B.z - p.z) < 1.6 && B.x > p.x && B.x - p.x < c.half + 2.6 + look) want = Math.min(want, B.v - 1 - Math.max(0, c.half + 2.6 + 6 - (B.x - p.x))); // and for Eddy (and back off when too close)
      for (const u of pol.units) if (u.mode !== 'off' && Math.abs(u.g.position.z - p.z) < 1.6 && u.g.position.x > p.x && u.g.position.x - p.x < c.half + u.half + 12) want = Math.min(want, u.v - 1); // and for the politie
      c.vv += Math.max((want === free ? -4 : -14) * dt, Math.min(4 * dt, Math.max(0, want) - c.vv)); p.x += c.vv * dt;
      if (p.x < B.x - 150) { p.x = B.x + 210 + Math.random() * 60; p.z = Z0 + c.lane * LW; } else if (p.x > B.x + 290) { const nx = B.x - 120 - Math.random() * 20; p.x = pol.units.some((u) => u.mode !== 'off' && Math.abs(u.g.position.x - nx) < 45) ? B.x + 210 + Math.random() * 60 : nx; p.z = Z0 + c.lane * LW; } // never drop a car on top of a police car
      if (c.w) { p.z += c.w * dt; c.w *= Math.exp(-3 * dt); if (Math.abs(c.w) < 0.03) c.w = 0; } if (c.lane !== 1) to(Z0 + c.lane * LW); // knocked aside: back into its lane
      if (!R.up && Math.abs(p.x - B.x) < c.half + 4 && Math.abs(p.z - B.z) < 4.5) { // a touch: what counts is the difference in speed
        const behind = B.x < p.x, dv = B.v - c.vv, near1 = Math.abs(B.z - p.z) < 1.25, o = { s: p.x, d: p.z, v: c.vv, w: c.w || 0 }, m = touch(c.ct || (c.ct = {}), o, B, dt, { hb: c.half, mb: c.half > 4 ? MASS.heavy : MASS.car });
        if (m) { p.x = o.s; p.z = o.d; c.vv = Math.max(0, o.v); c.w = o.w; if (behind && !m.side) { c.push = 1.4; if (m.first && !c.truck) makeWay(c); }
          if (m.first && m.rel > 2 && R.t - crashT > 0.6) { crashT = R.t; if (m.rel > 8) ev('crash'); damage((m.rel - 2) * 1.6); crashSound(m.rel);
            // (2026-12-09) only Eddy's nose into somebody's tail counts: a car that merges or brakes into him, or a scrape along
            // the side, is not his doing. Two such rear-ends within half a minute and they call it in.
            if (behind && !m.side && near1 && dv > 10 && !R.over) hardHit(); } }
      }
      if (dt > 0) c.g.rotation.y += (Math.max(-0.2, Math.min(0.2, (pz - p.z) / dt / Math.max(9, c.vv))) - c.g.rotation.y) * Math.min(1, dt * 8); // his nose follows
    }
    // the flitsers: Eddy sees one and says so; too fast past it and it flashes
    if (!R.airIn) for (const c of cams) { const d = c.x - B.x;
      if (!c.seen && d > 0 && d < 140) { c.seen = true; rant('see'); }
      if (!c.done && d < 0) { c.done = true; snapped(c, sp * 3.6, 120, () => { flash.position.x = c.x; flash.material.opacity = 0.9; }); } }
    if (flash.material.opacity > 0) flash.material.opacity = Math.max(0, flash.material.opacity - dt * 4);
    if (rantT > 0 && (rantT -= dt) <= 0) rantEl.style.display = 'none';
    bananas(dt);
    { const vx = B.v * Math.sin(B.h); // Eddy's speed along x (negative: driving west, the way the far carriageway goes)
      for (const f of far) { const q = f.g.position; let v = f.v;
        if (R.west && !R.up && Math.abs(q.z - B.z) < 1.7 && q.x > B.x && q.x - B.x < 16) v = Math.min(v, Math.max(0, -vx - 1));
        f.vv = (f.vv ?? f.v) + Math.max(-14 * dt, Math.min(4 * dt, v - (f.vv ?? f.v))); q.x -= f.vv * dt;
        if (f.z0 === undefined) f.z0 = q.z; if (f.w) { q.z += f.w * dt; f.w *= Math.exp(-3 * dt); if (Math.abs(f.w) < 0.03) f.w = 0; } q.z += (f.z0 - q.z) * Math.min(1, dt * 1.5);
        if (R.west && !R.up && Math.abs(q.x - B.x) < 7 && Math.abs(q.z - B.z) < 4.5) { const o = { s: q.x, d: q.z, v: -f.vv, w: f.w || 0 }, m = touch(f.ct || (f.ct = {}), o, B, dt, { hb: 2.2 });
          if (m) { q.x = o.s; q.z = o.d; f.vv = Math.max(0, -o.v); f.w = o.w; if (m.first && m.rel > 2 && R.t - crashT > 0.6) { crashT = R.t; damage((m.rel - 2) * 1.6); crashSound(m.rel); } } }
        if (q.x < B.x - 160) { q.x = B.x + 330 + Math.random() * 120; f.vv = f.v; } else if (q.x > B.x + 520) q.x = B.x + 300; } }
    for (const h of spinners) h.rotation.x += dt * 1.1;
    { const on = Math.floor(R.t * 2.2) % 2 === 0; for (const q of blinkA) q.visible = on; for (const q of blinkB) q.visible = !on; } // amber, left right left right
    { const n = deps.nightK ? deps.nightK() : 0; lampPool.visible = n > 0.05; lampPool.material.opacity = 0.5 * n; }
    // the gang: past half-way two of their cars come up from behind and ram
    const o = R.opts;
    if (!R.ambush && B.x > X0 + LEN * 0.42) {
      if (o.noPay || isAir() || (o.van && o.van.tint)) R.ambush = 2; // nobody is after a man fetching his father, and tinted windows hide the rest
      else { R.ambush = 1; ev('ambush'); gang.forEach((g, i) => { g.on = true; g.dead = false; g.v = sp + 3; g.cool = 0; g.g.visible = true; g.g.position.set(B.x - 40 - i * 14, 0, Z0 + (i ? -LW : LW)); g.g.rotation.y = 0; });
        deps.toast('HINDERLAAG!', `The ${(R.route.gang || 'Lampas').replace(/^De /, '')} are on your bumper. Lead them into the roadworks or the back of a truck.`, 3.4); deps.beep(880, 0.1, 'square', 0.05); }
    }
    for (const g of gang) {
      if (!g.on || g.dead) continue; const p = g.g.position;
      if (pol.on) { g.v += (14 - g.v) * Math.min(1, dt * 1.2); p.x += g.v * dt; p.z += (SEDGE - 1.3 - p.z) * Math.min(1, dt); if (p.x < B.x - 80) { g.on = false; g.g.visible = false; } continue; } // blue lights: the gang lets go and takes the vluchtstrook
      if (g.cool > 0) { g.cool -= dt; g.v += (Math.max(6, sp - 5) - g.v) * Math.min(1, dt * 2); } else g.v += (Math.min(veh.k.vmax + 3, sp + 7) - g.v) * Math.min(1, dt * 1.5);
      p.x += g.v * dt; p.z += (B.z - p.z) * Math.min(1, dt * 0.9);
      const hitWork = works.some((w) => hitBox(p.x, p.z, 2.1, 0.9, w.g.position.x + 18.5, w.g.position.z, 14.5, 1.4) || hitBox(p.x, p.z, 2.1, 0.9, w.g.position.x + 0.4, w.g.position.z, 4.2, 1.2)), hitCar = cars.find((c) => !c.wreck && hitBox(p.x, p.z, 2.1, 0.9, c.g.position.x, c.g.position.z, c.half, 1.0) && g.v - c.vv > 4);
      if (hitWork || hitCar) { g.dead = true; if (g.g.userData.paint) g.g.userData.paint.color.setHex(0x3a2a20); R.wrecked++; ev('wreck'); deps.toast('WRAK!', `One of theirs is done. +W ${BOUNTY}.`, 1.8); deps.beep(90, 0.3, 'sawtooth', 0.07);
        continue; } // (2026-12-09) the gang's own wreck is theirs: it no longer brings the politie after Eddy
      if (!R.up) { const o = { s: p.x, d: p.z, v: g.v, w: 0 }, m = touch(g.ct || (g.ct = {}), o, B, dt, { hb: 2.1, wb: 0.9 }); if (m) { p.x = o.s; p.z = o.d; g.v = Math.max(0, o.v); if (m.first && !(g.cool > 0)) { damage(8); ev('crash'); g.cool = 2.4; crashSound(10); } } }
      if (p.x < B.x - 90) p.x = B.x - 50;
    }
    // the snelweg politie: chasing, debating, arresting
    pol.update(dt, { B, up: R.up, west: R.west, cars, works, info: polInfo(), damage, arrest: arrested });
    if (R.over) return;
    if (!R.lim && !(o.van && o.van.turbo) && vBase * 2.2 > BEGRENZER && sp > BEGRENZER - 1.5) { R.lim = true; deps.toast('BEGRENZER', "155 km/u and the Oofmobiel won't give more: the speed limiter. Garage Mo knows a guy with a turbo.", 3.4); }
    // off the snelweg (the afrit, the crossing road, the oprit's top): the van drops out of top gear, gently, like taking your foot off
    { const off = B.z > SEDGE + 1.4 || B.z < FEDGE - 0.2 || R.up || van.position.y > 0.4;
      if (off && veh.k.vmax > vBase) Object.assign(veh.k, { vmax: Math.max(vBase, veh.k.vmax - 7 * dt), turn: 1.5, grip: 4.5 }); }
    // up or down: on the deck of the viaduct the van keeps the level it came with (deck or the snelweg under it); anywhere
    // else the ground decides (js/bikes.js puts the van on groundAt and tilts it with the slope)
    { const inDeck = Math.abs(B.x - XC) < RW2 + 1.2 && B.z > DECKA - 0.5 && B.z < DECKB + 0.5;
      if (!inDeck) { const up = groundAt(B.x, B.z) > 2.5; if (up !== R.up) setLevel(up); }
      if (!R.west && B.z < NEDGE - 1 && B.z > FEDGE - 4 && !R.up && R.villaBack) { R.west = true; deps.toast('A9 · RICHTING A10', 'On the A9 towards the knooppunt: keep going and the A4 and the A10 take you home.', 3.4); const Bu = deps.buurt(); if (Bu) Bu.setPoint(turnX(), NEDGE - 6.5, 'knooppunt · naar huis'); }
      if (!R.west && B.z < NEDGE - 1 && B.z > FEDGE - 4 && !R.up) { R.west = true; deps.toast('DE ANDERE KANT OP', airDone() ? `The ${R.route.a} back to the city. Past the knooppunt and ${R.job.aboard ? `${R.job.who} is home` : 'you are home'}.` : `Back the other way on the ${R.route.a}. At the knooppunt you can turn round, or call it a day and go home.`, 3.6); const Bu = deps.buurt(); if (Bu) Bu.setPoint(turnX(), NEDGE - 6.5, 'knooppunt'); }
      if (R.west && B.z > NEDGE + 0.5 && !R.villaBack) { R.west = false; const Bu = deps.buurt(); if (Bu) { if (sch && sch.on) Bu.setPoint(sch.EX, sch.ZR + 20, 'Schiptagat'); else Bu.setPoint(parkAt().x, parkAt().z, o.to); } }
      if (R.west && !R.asking && B.x < turnX()) { R.asking = true; if (airDone()) { finish(true); return; } B.v = 0; if (sch && sch.on) { airKnoop(B); return; }
        if (R.villaBack) { finish(true); return; } // from the villa: the knooppunt, the A4, the A10 and the Eddylaan home
        deps.choice('Knooppunt', `${R.route.a}, the other way. Turn round and try afrit ${R.route.afrit} again, or give up and drive home?`, [`Turn round to ${o.to}`, 'Go home'], (i) => {
          if (i === 1) { finish(false, 'OMGEKEERD', `You turned round and drove home. ${o.to} will have to wait.`); return; }
          fadeTo(() => { R.t += 15; R.west = false; R.asking = false; setLevel(false); B.x = X0 + EXIT0 - 300; B.z = Z0 + LW; B.h = Math.PI / 2; B.v = 18; Object.assign(veh.k, { vmax: hwTop(), turn: 0.95, grip: 9 }); pol.shift(B.x - TURN_X); const Bu = deps.buurt(); if (Bu) Bu.setPoint(parkAt().x, parkAt().z, o.to); deps.toast('GEKEERD', `Round the knooppunt and back on the ${R.route.a}: 15 seconds. Afrit ${R.route.afrit}, on the right.`, 3); deps.snapCam(); }); }); }
      if (R.west && veh.k.vmax < hwTop() && B.z > FEDGE && B.z < NEDGE - 1 && van.position.y < 0.2) Object.assign(veh.k, { vmax: hwTop(), turn: 0.95, grip: 9 }); // back on a carriageway: top gear again
    }
    if (B.x > X0 + LEN + 12 && B.z < SEDGE) { R.t += 25; pol.shift(X0 + EXIT0 - 260 - B.x); B.x = X0 + EXIT0 - 260; if (!pol.on) { B.z = Z0 + LW; B.v = 20; } deps.toast('AFRIT GEMIST', `That was afrit ${R.route.afrit}. The next one and back: 25 seconds gone.`, 3); deps.snapCam(); }
    if (sch && sch.on) { const pd = Math.hypot(B.x - PARK.x, B.z - PARK.z); if (pd < 9 && !R.kaasSaid && kaasOpen()) { R.kaasSaid = true; deps.toast('DEN KAAS', 'That way is Den Kaas, and today is <b>Schiptagat</b>. Turn round, back over the viaduct.', 4); } else if (pd > 40) R.kaasSaid = false;
      if (sch.update(dt, veh, van)) return; hud(); btnState(); return; } // Schiptagat: the forecourt instead of the car park
    if (isVilla() && hoek && B.z > 1200) { const id = hoek.buurt.portal(B); if (id) { leaveBy(id); return; } }
    if (R.via && !R.villaBack) { const F = FROM[R.via].way, n = R.vWay, Bu = deps.buurt(); if (Bu && n < F.length && Math.hypot(B.x - F[n][0], B.z - F[n][1]) < 16) { R.vWay++; if (F[n + 1]) Bu.setPoint(...F[n + 1]); else Bu.setPoint(VPARK.x, VPARK.z, VILLA_NAME); } }
    ring.material.opacity = 0.6 + Math.sin(R.t * 5) * 0.25; if (hoek && isVilla()) hoek.tick(dt, B, R.villaBack);
    if (R.villaBack) { /* from the villa: its drive is where he started, home is the other way */
      { const Bs = deps.buurt(), W = B.z > 810 && Bs ? outWay(B.x, B.z) : null, id = W ? W[0] + W[2] : ''; if (Bs && id !== (R.south || '')) { R.south = id; if (W) Bs.setPoint(...W); else if (R.vWay < 9) Bs.setPoint(...WAY[Math.min(R.vWay, WAY.length - 1)]); } } // (2026-12-25) gone south instead: the S-road home
      const Bu = deps.buurt(), n = R.vWay; if (Bu && !R.south && n <= WAY.length && ((Math.abs(B.x - XC) < 6 && B.z < WAY[2][1] + 8) || (n === WAY.length - 1 && Math.hypot(B.x - WAY[n][0], B.z - WAY[n][1]) < 12))) { R.vWay = 9; Bu.setPoint(XC - RW2, ZJN - 6, 'A9 · richting A10'); }
      else if (Bu && !R.south && n < WAY.length - 1 && (Math.hypot(B.x - WAY[n][0], B.z - WAY[n][1]) < 13 || (B.z > 690 && B.x > WAY[n][0] + 8))) Bu.setPoint(...WAY[++R.vWay]); } else
    if (Math.hypot(B.x - parkAt().x, B.z - parkAt().z) < 4.2 && sp < 9) { if (!pol.close(B)) { finish(true); return; } if (!R.parkWarn) { R.parkWarn = true; deps.toast('NIET NU', 'Park with the politie right behind you? Shake them off first.', 2.6); } }
    hud(); btnState();
  }
  const prebuild = () => { if (!strip) buildStrip(); ringPol(); }; // (2026-12-09) build both snelwegen at a quiet moment, so no trip has to wait behind a card (js/naad.js)
  return { get hoek() { return hoek; }, get gv() { return R.gv; }, get johan() { return johanRun; }, _toStrip: () => { if (R.active && R.phase === "aring") { if (rw) rw.stop(); enterRing(); return true; } return false; }, /* (debug) skip the ring lap: onto the trip's last stretch */ get kaping() { return R.active && R.phase === 'aring' ? kpRun().debug : null; }, get ringpol() { return rp; }, trigger: (why, o) => pol.trigger(why, polInfo(), o), /* (debug) */ reanchored: () => { R.gl = ''; R.gt = 0; }, prebuild, built: () => !!rw && !!strip, ring: () => rw, _air: () => ({ asking: R.asking, vis: !!(sch && sch.on), phase: R.phase, over: R.over, dlg: state.inDialogue, kr: R.kr, sch }), _flying: flying, RAMP: { XC, ZJ, ZJN, UP, TURN_X, RX0, RZS, RZN, EXIT0: X0 + EXIT0, DECKA, DECKB, FEDGE, SEDGE, PROF_S, PROF_N, at: (n, s) => rampAt(n ? RAMP_N : RAMP_S, s), L: [RAMP_S.L, RAMP_N.L] }, roadDir, lanePath, _net: net, groundAt, pol, traffic: cars, honked, cams, start, stop, update, crash, giveUp, get active() { return R.active; }, get phase() { return R.phase; }, get run() { return R; }, vehicle: () => veh, X0, Z0, LEN, PAR, PARK, ROUTES };
}
