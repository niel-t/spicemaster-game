import { K, M } from './schaal.js'; // (2026-12-06) bulk trade: kilos x K, fixed money x M
// Vandaag (2026-11-26): three small goals from cousin Shooki every market day, so there is always an obvious next thing
// to do among all the systems. They suit Eddy's rank (Hulpje: order spice, rack pallets, talk to the street;
// Mengmeester: haggle, a raid, a klusje; Kruidenhandelaar and up: bigger stock, more cash, the buurt) and what is open
// to him (no van repair goal with a fresh van, no bills goal without open bills). Each one pays a little; all three
// pay a bonus. Rolled from the day number, so a reload shows the same three. A Frutiger Aero card like Shooki's tips,
// top right; on a phone it starts folded to one line.
// state.vandaag = { day, goals: [{ id, n, base, prog, done }], bonus, streak }

// Goals pay a tip, not a wage (gameplay audit G3): all three plus the bonus (5x this) stay well under a trade day. Measured on the
// first-hour saves the clients paid W 3.500-3.800 a day with one Naknik and W 5.800-8.000 with two; 5 x W 250/300 = W 1.250/1.500.
// Was [60, 120, 250, 400, 600], when all three paid W 6.000 at Mengmeester, more than the trade itself on day 3.
export const RANK_PAY = [25, 30, 60, 100, 150].map((w) => w * M); // js/top10.js pays its Dagdoel from this too
// (late-game playtest 2026-12-26) with millions in the bank W 1.000 was nothing: from W 1,5 million on a goal pays a thousandth of what
// Eddy has, up to GOAL_MAX. Set once, when the day's goals are, so the card never changes its mind.
export const GOAL_MAX = 10000, goalPay = (r, money) => Math.max(RANK_PAY[r], Math.min(GOAL_MAX, Math.round((money || 0) / 1000 / 500) * 500));
// What tonight's mix and tomorrow's orders come to (gameplay audit G2, G3): tonight is what the crew can mix from the spice on the
// shelves and the truck (nothing ordered today lands before the mix); spare means every order is covered.
function supply(c) {
  const E = c.econ, e = E.ensure(), b = E.BLENDS.find((x) => x.id === e.order), dock = E.dockIn ? E.dockIn() : [];
  let tonight = b && E.blendOpen(b) && (E.mixers() || (E.helpKg && E.helpKg())) ? E.dayKg() : 0;
  if (tonight) for (const [id, w] of Object.entries(b.mix)) tonight = Math.min(tonight, Math.floor((E.GRADES.reduce((a, g) => a + E.stockOf(id, g.id), 0) + dock.filter((o) => o.id === id).reduce((a, o) => a + o.kg, 0)) * 10 / w));
  const many = !!(tonight && E.mixMax && E.mixMax() > 2 && E.chosen().length > 1), plan = many ? E.mixPlan(E.dayKg()) : null; if (many) tonight = plan.reduce((a, [, kg]) => a + kg, 0); // De Doseertoren: all of tonight's blends
  const need = {}; for (const k of E.activeClients()) if (!(e.pause[k.id] > 0)) { const id = (E.buys || E.blendFor)(k); need[id] = (need[id] || 0) + E.orderKg(k); }
  let total = 0, can = 0; for (const [id, kg] of Object.entries(need)) { const have = Math.floor(E.blendOf(id).kg) + (plan ? (plan.find(([x]) => x.id === id) || [0, 0])[1] : b && id === b.id ? tonight : 0); total += kg; can += Math.min(kg, have); }
  return { tonight: Math.max(0, tonight), total, can, spare: total > 0 && can >= total };
}
const potGoal = (c) => { const P = c.state.act1 && c.potjes && c.potjes(); return P && P.goal ? P.goal() : null; }; // js/potjes.js goal(): the next step towards jars on the shelves
const POT_STEP = 3000 * M; // a Potjes saving goal asks for about a good trade day more in the bank
const tens = (kg) => Math.floor(kg * 0.8 / 10) * 10; // 80% of what can be done, rounded down: room for a Naknik's nap
// kind 'night': settled the next morning from the night's mix and the clients' report (outcomes, not opening a tab: gameplay audit G3)
const mixKg = (c) => { const m = c.econ.ensure().lastMix; return m ? m.kg || 0 : 0; };
const fedKg = (c) => { const r = c.econ.ensure().report, names = new Set(c.econ.activeClients().map((k) => k.name)); return r && Array.isArray(r.rows) ? r.rows.reduce((a, x) => a + (names.has(x.name) ? x.kg || 0 : 0), 0) : 0; };
const fedLabel = (n, c, g) => (g && g.all ? 'every client order in full tomorrow morning' : `${n} kg of blend to your clients tomorrow morning`);
const fedN = (c) => { const s = supply(c); return s.spare ? s.total : tens(s.can); }; // every order when there is blend for all of them
const mixPast = (n) => `${n} kg mixed`, fedPast = (n, g) => (g && g.all ? 'every order delivered in full' : `${n} kg delivered`);
// id: [rank from, label(n), n per rank, kind: 'note' (counted events) | 'poll' (a value read from the game) | 'night', when(ctx)]
const GOALS = {
  order: { r: 0, label: () => 'Order spice on the Kruidenbeurs', n: [1], kind: 'note' },
  rack: { r: 0, label: () => 'Do warehouse work: rack the pallets', n: [1], kind: 'poll', val: (c) => (c.econ.today().did.loods ? 1 : 0) },
  rit: { r: 0, label: () => 'Do a delivery run in the Oofmobiel', n: [1], kind: 'poll', val: (c) => (c.econ.today().did.rit || c.econ.today().did.levering ? 1 : 0), when: (c) => !!(c.state.drives && Object.keys(c.state.drives).length) },
  talk: { r: 0, label: (n) => `Talk to ${n} shopkeepers on the block`, n: [2, 3, 3], kind: 'note' },
  mixn: { r: 0, label: (n) => `Mix ${n} kg of blend tonight`, kind: 'night', nOf: (c) => tens(supply(c).tonight), night: mixKg, past: mixPast }, // was "check on a Naknik" (a click)
  full: { r: 0, label: (n, c, g) => 'Deliver ' + fedLabel(n, c, g), kind: 'night', nOf: fedN, all: (c) => supply(c).spare, night: fedKg, past: fedPast }, // was "read the Krant" (a tab)
  klus: { r: 0, label: () => 'Do a klusje for a shopkeeper', n: [1], kind: 'note', when: (c) => c.klusOpen() },
  stock: { r: 1, label: (n) => `Get ${n} kg of blends on the shelves`, n: [10, 15, 30, 50].map((n) => n * K), kind: 'poll', val: (c) => Math.floor(Object.values(c.econ.ensure().blends).reduce((a, b) => a + (b.kg || 0), 0)), abs: true, grow: 5 },
  haggle: { r: 1, label: () => 'Close a deal by haggling', n: [1], kind: 'note', when: (c) => c.unlocked('werk') },
  raid: { r: 1, label: () => 'Win a raid with a B or better', n: [1], kind: 'note', when: (c) => c.econ.canRaid ? c.econ.canRaid() !== false : true },
  cash: { r: 1, label: (n) => `Get your bank to W ${n.toLocaleString('nl-NL')}`, n: [1000, 2500, 6000, 12000, 25000], kind: 'poll', val: (c) => c.state.money, abs: true, money: true, grow: 500 },
  buurt: { r: 2, label: () => 'Win the Kipkruidenkade over a little (+3)', n: [3], kind: 'poll', val: (c) => Math.floor(c.rep('kade')) },
  repair: { r: 0, label: () => 'Get the Oofmobiel fixed at Garage Mo', n: [1], kind: 'poll', val: (c) => (c.wear() < 5 ? 1 : 0), abs: true, when: (c) => c.wear() >= 30, must: true },
  bills: { r: 0, label: () => 'Pay your open bills (Rekeningen)', n: [1], kind: 'poll', val: (c) => (c.owing() ? 0 : 1), abs: true, when: (c) => c.owing() > 0, must: true },
  // Acts 2-3: the money has a goal, Eddy's Potjes (gameplay audit T2): save towards the next step, then list a chain
  potsave: { r: 2, label: (n) => `Put money aside for <b>Eddy's Potjes</b>: get your bank to W ${n.toLocaleString('nl-NL')}`, kind: 'poll', val: (c) => c.state.money, abs: true, money: true, when: (c) => { const g = potGoal(c); return !!g && g.cost > c.state.money; }, nOf: (c) => { const g = potGoal(c); return g ? Math.min(g.cost, Math.ceil((c.state.money + POT_STEP) / 5000) * 5000) : 0; } },
  potlist: { r: 3, label: () => "Get your jars onto a new supermarket's shelves (Eddy's Potjes)", n: [1], kind: 'poll', val: (c) => { const P = c.potjes && c.potjes(); return P ? Object.values(P.ensure().list).filter((l) => l.on).length : 0; }, when: (c) => { const g = potGoal(c); return !!g && g.kind === 'list' && g.cost <= c.state.money; } },
  // week one (lead designer P3, 2026-12-06): the loop in order, not three random chores (see GUIDED_DAYS below)
  buy: { r: 0, label: () => '<b>Buy</b>: order spice on the Kruidenbeurs', n: [1], kind: 'note', guided: true },
  mix: { r: 0, label: (n) => `<b>Mix</b>: ${n} kg of blend tonight (the Naknikim mix after dark, from the spice on the shelves)`, kind: 'night', guided: true, nOf: (c) => tens(supply(c).tonight), night: mixKg, past: mixPast }, // was "check the Mengkamer": paid for opening a tab
  lever: { r: 0, label: (n, c, g) => (g && g.mix ? '<b>Mix and deliver</b>: ' + fedLabel(n, c, g) + '. The Naknikim do it tonight; no raid today, first the orders you have' : '<b>Deliver</b>: ' + fedLabel(n, c, g) + '. No raid today, first the orders you have'), kind: 'night', guided: true, nOf: fedN, all: (c) => supply(c).spare, night: fedKg, past: fedPast }, // instead of "raid" when there is no spare blend (G2)
  dag: { r: 0, label: (n, c, g) => (g && g.grow ? '<b>Raid</b>: take the next joint. The shelves cover tonight, and with a bigger name you may hire more Naknikim' : c && c.state.drives && Object.keys(c.state.drives).length ? '<b>Deliver or raid</b>: a delivery run, a Klusbord order, or take a joint' : '<b>Raid</b>: take a joint (the Oofmobiel is out front)'), n: [1], kind: 'poll', guided: true,
    val: (c) => { const t = c.econ.today().did; return t.rit || t.levering || (c.state.vandaag && c.state.vandaag.raid === c.econ.ensure().day) ? 1 : 0; } },
};
// The first GUIDED_DAYS market days after the tour, Shooki's card walks the loop instead of rolling goals: buy, mix, then
// deliver or raid (a raid takes the whole day, so it is one or the other). Saves from before this, and New Game+, skip it.
export const GUIDED_DAYS = 5;
const rng = (seed) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');

// deps: state, econ, rank(), unlocked(tab), klusOpen(), rep(id), wear(), owing(), addMoney(n), addRep(n), toast(t, txt, s),
//       save(), hidden() (title, missions, PC, dialogue...), isTouch()
export function createVandaag(deps) {
  const { state, econ } = deps;
  const ctx = { state, econ, potjes: deps.potjes, unlocked: deps.unlocked, klusOpen: deps.klusOpen, rep: deps.rep, wear: deps.wear, owing: deps.owing };
  const S = () => { const v = state.vandaag && typeof state.vandaag === 'object' ? state.vandaag : (state.vandaag = {}); if (!Array.isArray(v.goals)) v.goals = []; v.streak = v.streak | 0; return v; };
  const live = () => state.step === 'free' && !!state.table && !(deps.tutorial && deps.tutorial());
  const rank = () => Math.max(0, Math.min(4, deps.rank()));
  const nFor = (G) => G.n[Math.min(rank(), G.n.length - 1)];
  const safe = (f, dflt) => { try { return f(); } catch (e) { return dflt; } };
  const valOf = (G) => safe(() => G.val(ctx), 0);
  const guided = () => { const v = S(); return v.g != null && v.g < GUIDED_DAYS; };
  const loop = () => (S().goals.some((g) => g.id === 'lever') ? 'deliver' : 'deliver or raid'); // no raid on a day without spare blend (G2)
  function roll(d) {
    const v = S(), r = rank(), R = rng(d * 7919 + (v.seed || (v.seed = 1 + Math.floor(Math.random() * 1e6))));
    if (v.day === d - 1) settle(); // last night's mix and this morning's deliveries
    v.w = goalPay(r, state.money);
    if (v.g == null) v.g = v.day == null && !state.ngp ? 0 : GUIDED_DAYS; // a fresh game gets week one; an older save or New Game+ does not
    else if (v.g < GUIDED_DAYS && v.day !== d) v.g++; // (the same day again: a save with a retired goal re-rolls)
    const mk = (id) => { const G = GOALS[id], n = G.nOf ? safe(() => G.nOf(ctx), 0) : G.grow ? Math.ceil((Math.max(0, valOf(G)) + nFor(G)) / G.grow) * G.grow : nFor(G); return { id, n, base: G.kind === 'poll' && !G.abs ? valOf(G) : 0, prog: 0, done: false, ...(G.all && safe(() => G.all(ctx), false) ? { all: true } : {}) }; };
    if (guided()) { const sp = safe(() => supply(ctx), null), mixOk = !!sp && tens(sp.tonight) >= 10, full = !!sp && sp.tonight > 0 && sp.tonight >= econ.dayKg() * 0.95, grow = !!sp && !sp.spare && full && v.g > 0 && v.dagDay !== d - 1, // two Naknikim never cover every order, so "no raid" stood there all week beside the story's "take Kroketkade" (playtest 2027-01-01): with a full night's mix on the shelves, every other day is a raid day
      dag = !sp || sp.spare || tens(sp.can) < 10 || grow, buy = safe(() => deps.needSpice(), true); v.dagDay = dag ? d : v.dagDay; v.day = d; v.bonus = false; v.goals = [buy ? 'buy' : dag ? null : 'talk', mixOk && dag ? 'mix' : null, dag ? 'dag' : 'lever'].filter(Boolean).map(mk); if (grow) v.goals.forEach((g) => { if (g.id === 'dag') g.grow = true; }); if (mixOk && !dag) v.goals.forEach((g) => { if (g.id === 'lever') g.mix = true; }); render(true); return; } // no blend to mix tonight: two goals; no spare blend: deliver, not raid (G2); mix and deliver are one night's work, so one goal that pays once (gameplay audit G3)
    const ok = Object.entries(GOALS).filter(([, G]) => !G.guided && r >= G.r && (!G.when || safe(() => G.when(ctx), false)) && (!G.nOf || safe(() => G.nOf(ctx), 0) >= 10));
    const must = ok.filter(([, G]) => G.must).map(([id]) => id), pool = ok.filter(([, G]) => !G.must).map(([id]) => id);
    if (pool.includes('mixn') && pool.includes('full')) pool.splice(pool.indexOf(R() < 0.5 ? 'mixn' : 'full'), 1); // never both: the night's mix is what goes out in the morning, so it would pay twice (gameplay audit G3)
    const pick = must.slice(0, 1); // one chore at most (fix the van, pay the bills)
    const fresh = pool.filter((id) => GOALS[id].r === r); // at least one that fits the rank you just reached
    if (fresh.length && pick.length < 3) pick.push(fresh[Math.floor(R() * fresh.length)]);
    const rest = pool.filter((id) => !pick.includes(id)); while (pick.length < 3 && rest.length) pick.push(rest.splice(Math.floor(R() * rest.length), 1)[0]);
    v.day = d; v.bonus = false; // goals with grow aim above what Eddy already has
    v.goals = pick.map(mk);
    render(true);
  }
  function settle() { // night goals pay in the morning, from the Dagrapport (gameplay audit G3)
    const v = S(), got = []; let w = 0;
    for (const g of v.goals) { const G = GOALS[g.id]; if (!G || G.kind !== 'night' || g.done) continue; g.prog = Math.min(g.n, safe(() => G.night(ctx), 0)); if (g.prog >= g.n) { g.done = true; w += pay(g, true); got.push(G.past(g.n, g)); } }
    if (got.length) { deps.toast('VANDAAG', `Shooki's goals, last night: ${got.join(', ')}. +${fmt(w)}`, 3.5); bonusCheck(); } // one toast: two of them would replace each other
  }
  const payNow = () => S().w || goalPay(rank(), state.money); // set when the day's goals are
  function bonusCheck() { const v = S(); if (!v.bonus && v.goals.length && v.goals.every((g) => g.done)) { v.bonus = true; v.streak++; const b = payNow() * 2; deps.addMoney(b); if (deps.addRep) deps.addRep(15); const n = v.goals.length; peekUntil = performance.now() + 7000; render(); deps.toast(n === 3 ? 'ALLE DRIE, CUZ!' : n === 2 ? 'ALLEBEI, CUZ!' : 'ALLES, CUZ!', `Shooki: "${n === 3 ? 'All three' : n === 2 ? 'Both' : 'All'} of my goals for today done, bro (${document.body.classList.contains('hux-tabs') ? 'the Vandaag tab, top left' : 'my card, top right'}). Pa would be proud. Don't tell him I said that." Bonus +${fmt(b)}${v.streak > 1 ? ` · ${v.streak} days in a row` : ''}.`, 5); } } // say what the goals were and where they are: "ALLE DRIE" came with nothing explaining the three (and week one has two) (playtest 2026-12-14 s1 #12)
  function check() {
    if (!live()) return; const v = S(), d = econ.ensure().day;
    if (v.day !== d || v.goals.some((g) => !GOALS[g.id])) { roll(d); return; } // a goal that no longer exists (an older save): today's goals again
    const dup = v.goals.find((g) => (g.id === 'mix' || g.id === 'mixn') && !g.done); // a save rolled before G3's fix: drop the Mix goal, Deliver pays for that night once
    if (dup && v.goals.some((g) => (g.id === 'lever' || g.id === 'full') && !g.done)) { v.goals = v.goals.filter((g) => g !== dup); for (const g of v.goals) if (g.id === 'lever') g.mix = true; render(true); }
    let changed = false;
    for (const g of v.goals) {
      const G = GOALS[g.id]; if (!G || g.done) continue;
      if (G.kind === 'poll') { const p = Math.max(0, Math.min(g.n, valOf(G) - g.base)); if (p !== g.prog) { g.prog = p; changed = true; } }
      if (g.prog >= g.n) { g.done = true; changed = true; pay(g); }
    }
    if (changed) { bonusCheck(); render(); if (deps.save) deps.save(); }
  }
  function pay(g, quiet) { const w = payNow(); deps.addMoney(w); if (deps.addRep) deps.addRep(5); deps.beep && deps.beep(880, 0.06, 'triangle', 0.04); if (!quiet) flash(g.id, w); return w; }
  function note(kind, data) {
    if (!live()) return; const v = S(); if (v.day !== econ.ensure().day) return;
    if (kind === 'raid') v.raid = v.day; // week one's "deliver or raid" counts any raid you come back from
    const alias = { order: 'buy' }[kind];
    for (const g of v.goals) { if (g.done || GOALS[g.id].kind !== 'note') continue;
      if (g.id === alias) g.prog = Math.min(g.n, g.prog + 1);
      if (g.id === kind && !(kind === 'raid' && data && !/^(S|A|B)/.test(data))) g.prog = Math.min(g.n, g.prog + 1); }
    check(); render();
  }

  // ---------------------------------------------------------------- the card
  const el = document.createElement('div'); el.id = 'vandaag';
  const css = document.createElement('style');
  css.textContent = `#vandaag{position:fixed;right:16px;top:118px;z-index:30;width:268px;display:none;padding:9px 12px 10px;border-radius:16px 16px 6px 16px;color:#07304f;font:400 13px/1.35 "Segoe UI",Tahoma,Rubik,Arial,sans-serif;
  background:linear-gradient(180deg,rgba(255,255,255,.95) 0%,rgba(236,248,255,.92) 42%,rgba(204,236,255,.9) 54%,rgba(226,246,255,.94) 100%);border:1px solid #fff;-webkit-backdrop-filter:blur(12px) saturate(1.6);backdrop-filter:blur(12px) saturate(1.6);
  box-shadow:0 0 0 2px rgba(80,170,230,.55),0 8px 22px rgba(0,40,80,.35),inset 0 1px 0 #fff,inset 0 -8px 16px rgba(90,180,240,.18);user-select:none}
#vandaag::before{content:"";position:absolute;left:8px;right:8px;top:3px;height:30%;border-radius:13px 13px 50% 50%/13px 13px 8px 8px;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.9),rgba(255,255,255,0))}
#vandaag>*{position:relative}
#vandaag .vd-h{display:flex;align-items:center;gap:8px;cursor:pointer}
#vandaag .vd-h img{width:30px;height:30px;border-radius:50%;object-fit:cover;border:2px solid #fff;box-shadow:0 0 0 1px rgba(40,120,180,.5);background:#5ab4ea}
#vandaag .vd-t{flex:1;font-weight:700;color:#0a6ab0;font-size:11px;letter-spacing:.05em;text-transform:uppercase}#vandaag .vd-t b{display:block;color:#07406a;font-size:15px;letter-spacing:0;text-transform:none}
#vandaag .vd-n{font-weight:700;color:#07406a;font-size:13px;padding:2px 8px;border-radius:10px;background:linear-gradient(180deg,#fff,#d8efff);box-shadow:inset 0 0 0 1px #8cc4e8}
#vandaag ul{list-style:none;margin:7px 0 0;padding:0}#vandaag li{display:flex;gap:8px;align-items:flex-start;padding:4px 0;border-top:1px solid rgba(90,160,210,.25)}
#vandaag li i{flex:none;width:16px;height:16px;margin-top:1px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#bfe2f8 45%,#7ab8e0);box-shadow:inset 0 0 0 1px #5e9cc6}
#vandaag li.ok i{background:radial-gradient(circle at 35% 30%,#f4ffe0,#9ae05a 45%,#3a9a2a);box-shadow:inset 0 0 0 1px #2a7a1a}#vandaag li.ok i::after{content:"✓";display:block;color:#fff;font:700 11px/16px Arial;text-align:center}
#vandaag li span{flex:1}#vandaag li.ok span{color:#5a7a8a;text-decoration:line-through}#vandaag li small{flex:none;color:#b8501a;font-weight:700}#vandaag li em{font-style:normal;color:#4a7a9a;font-size:11px}
#vandaag.fold ul,#vandaag.fold .vd-f{display:none}#vandaag .vd-f{margin-top:5px;font-size:11px;color:#4a7a9a}
#vandaag li.pop{animation:vdPop .9s ease-out}@keyframes vdPop{0%{background:rgba(154,224,90,.6)}100%{background:transparent}}
body.touch #vandaag{top:auto;bottom:auto;top:calc(150px + env(safe-area-inset-top));width:min(250px,46vw);font-size:12px}
@media (max-width:820px),(max-height:500px){#vandaag{top:calc(92px + env(safe-area-inset-top));right:calc(10px + env(safe-area-inset-right));width:min(240px,48vw);padding:7px 9px;font-size:11.5px}#vandaag .vd-h img{width:24px;height:24px}#vandaag .vd-t b{font-size:13px}}`;
  document.head.appendChild(css); document.body.appendChild(el);
  let folded = null, popId = null;
  el.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('.vd-h')) { folded = !isFolded(); render(); } });
  let peekUntil = 0, goalsKey = ''; // folded to a pill by default (UI pass 2026-11-29); it opens for a few seconds when a goal ticks or new goals arrive
  const isFolded = () => (performance.now() < peekUntil ? false : folded === null ? true : folded);
  function flash(id, w) { popId = id; peekUntil = performance.now() + 5000; render(); setTimeout(() => { popId = null; }, 900); const g = S().goals.find((x) => x.id === id), G = GOALS[id]; deps.toast('VANDAAG', `${G.label(g.n, ctx, g).replace(/<[^>]+>/g, '')}: done. +${fmt(w)}`, 2.5); }
  let last = '';
  function render(force) {
    const v = S(), show = live() && v.goals.length && !deps.hidden();
    if (!show) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
    const gk = v.goals.map((g) => g.id).join(','); if (gk !== goalsKey) { if (goalsKey) peekUntil = performance.now() + 7000; goalsKey = gk; }
    const done = v.goals.filter((g) => g.done).length, w = payNow();
    const html = `<div class="vd-h"><img src="./assets/face_shooki_sq.jpg" alt=""><div class="vd-t">Shooki · vandaag<b>${done === v.goals.length ? 'Klaar voor vandaag!' : guided() ? `Week one · day ${v.g + 1} of ${GUIDED_DAYS}` : 'Three things for today'}</b></div><div class="vd-n">${done}/${v.goals.length}</div></div>
      <ul>${v.goals.map((g) => { const G = GOALS[g.id], cnt = G.kind === 'night' ? (g.done ? '' : ' <em>counts at the morning report</em>') : g.n > 1 && !g.done && !G.money ? ` <em>${G.abs ? Math.min(g.n, Math.max(0, valOf(G))) : g.prog}/${g.n}</em>` : ''; return `<li class="${g.done ? 'ok' : ''}${popId === g.id ? ' pop' : ''}"><i></i><span>${G.label(g.n, ctx, g)}${cnt}</span><small>${g.done ? '' : '+' + fmt(w)}</small></li>`; }).join('')}</ul>
      ${deps.extra ? deps.extra() : ''}
      <div class="vd-f">${guided() ? `<b>Buy → mix → ${loop()}.</b> That's the whole trade, bro. ` : ''}${v.bonus ? `All done${v.streak > 1 ? `, ${v.streak} days in a row` : ''}. New goals tomorrow.` : `All ${v.goals.length === 3 ? 'three' : 'of them'}: +${fmt(w * 2)} bonus. New ones every market day.`}</div>`;
    if (el.style.display !== 'block') el.style.display = 'block';
    if (innerWidth <= 600 && innerHeight > innerWidth) { // a phone held upright: under the objective box, clear of SHMOKIA
      const ob = document.getElementById('objective'); let bot = 0; if (ob && ob.style.opacity !== '0') for (const e of [ob, ...ob.querySelectorAll('*')]) { const r = e.getBoundingClientRect(); if (r.height) bot = Math.max(bot, r.bottom); } const dsE = document.getElementById('dstrip'); if (dsE && dsE.style.display === 'block') bot = Math.max(bot, dsE.getBoundingClientRect().bottom); const y = Math.round(bot ? bot + 14 : 110) + 'px';
      if (el.style.top !== y) { el.style.top = y; el.style.left = 'calc(10px + env(safe-area-inset-left))'; el.style.right = 'auto'; }
    } else if (el.style.top) { el.style.top = el.style.left = el.style.right = ''; }
    el.classList.toggle('fold', isFolded());
    if (html !== last || force) { el.innerHTML = html; last = html; }
  }
  let t = 0;
  function update(dt) { t += dt; if (t < 0.4) return; t = 0; check(); render(); }
  const labelOf = (g) => (GOALS[g.id] ? GOALS[g.id].label(g.n, ctx, g) : g.id);
  // Eddy's own part of today is done (what is left happens at night): he may end the day, rest day or not (js/main.js endDay)
  const dayDone = () => { const v = S(), own = v.goals.filter((g) => GOALS[g.id] && GOALS[g.id].kind !== 'night'); return guided() && v.day === econ.ensure().day && own.length > 0 && own.every((g) => g.done); };
  const noRaid = () => guided() && live() && S().goals.some((g) => g.id === 'lever'); // Shooki says: first the orders
  const weekNote = () => (dayDone() ? "That's your part. End the day when you like: your bed, or Dag afsluiten on the PC." : guided() ? `Week one, day ${S().g + 1} of ${GUIDED_DAYS}: buy → mix → ${loop()}. That's the whole trade.` : '');
  return { update, note, roll, render, ensure: S, GOALS, el, guided, labelOf, weekNote, dayDone, noRaid };
}
