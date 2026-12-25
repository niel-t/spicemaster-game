// Tegenzet (design 4-gang-moves.md): after De Gouden Molen what is left of the Lampas, the Noshgey Kariot and the
// Abdavissies strike back. Each holds a grudge (wrok, 0-100): 30 the day the finale is first seen, +10 every Dinsdag (+5 per New
// Game+ level). Every Dinsdag morning (Maandag has the Krant and the bills) the angriest gang makes the strongest move its grudge
// allows (a tie between moves of one strength goes by the day's seed), never a move of last week; Eddy has 3 days to answer it: a raid
// there (a remix, the day; pays 0.3T and 300 rep on top, grudge -40), pay (-20) or a deal (-10). Ignored, the cost lands and the grudge
// stays. All of it is economy.js's own machinery: the move's cost is an e.press campaign or an e.retaken Pand with `late: true`
// (rivals() and turf() keep those after the acts), answerRaid ends it; a Belegering is the old warehouse siege (e.siege, updateSiege).
// Slice 2: Weggekaapt, Haven dicht, Belegering, Ontzag (3 raid answers in a row: a quiet week), "Razim regelt het" (the Bank tab's
// switch: auto-pay at 1.25x), New Game+ (costs x(1 + 0.25 ngp) up to x2; from NG+ 2 a second gang at 80+ may move the same week).
// Waits while a siege or a story card is up.
// state.tegenzet = { start, wrok: { lampas, noshgey, abdavissies }, last, lastAll, due, open, more, streak, quiet, siegeDay, razim, paid: [] }
//   open/more: { m, f, day, left, target, group, acct, nak, T, pay, told }
import { WAREHOUSES } from './economy.js';
import { registerSave } from './save.js';
registerSave('tegenzet');

const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const rng32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hashStr = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r10 = (n) => Math.round(n / 10) * 10;
const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const TZ = { start: 30, week: 10, ngpWeek: 5, ngpCost: 0.25, ngpMax: 2, second: { ngp: 2, wrok: 80 }, days: 3, minT: 20000, raidT: 0.3, raidRep: 300, drop: { raid: 40, pay: 20, deal: 10 }, siegeLoss: 60, siegeGap: 28, ontzag: 3, razim: 1.25 };
// the gangs: their old district (key accounts there), who calls Eddy about them (as in main.js updateSiege)
const GANGS = {
  lampas: { name: 'Lampas', group: 'Oude Kaaswijk', area: 'Oude Kaaswijk', who: 'Kevin' },
  noshgey: { name: 'Noshgey Kariot', group: 'Hipsterheuvel', area: 'Hipsterheuvel', who: 'Shooki' },
  abdavissies: { name: 'Abdavissies', group: 'Dokken', area: 'De Duistere Dokken', who: 'De Fluisteraar' },
};
// strongest first. pay: x T (fee: x the harbour fee); ign/deal: what the press entry does; Pand bezet is the Lampas' (every Pand is in their old Kipkruidenkwartier,
// and the game's lost-Pand texts say "the Lampas"), Haven dicht the Abdavissies' (their old harbour blockade, PRESSURE.block); Belegering has no card: the siege's own question is the answer
const MOVES = [
  { id: 'siege', name: 'Belegering', need: 100 },
  { id: 'pand', name: 'Pand bezet', need: 80, only: 'lampas', pay: 0.6 },
  { id: 'klant', name: 'Omgekochte klant', need: 60, pay: 0.4, ign: 7, trust: -15, deal: { pay: 0.85, days: 14 } },
  { id: 'kaap', name: 'Weggekaapt', need: 60, pay: 0.3, deal: { off: 2, mood: 30 } },
  { id: 'prijs', name: 'Prijsoorlog', need: 40, pay: 0.5, ign: 7, cut: 0.65, deal: { pay: 0.8, days: 4 } },
  { id: 'haven', name: 'Haven dicht', need: 40, only: 'abdavissies', fee: 2, ign: 5 },
];

export function createTegenzet(deps) {
  const { state, econ } = deps;
  const S = () => {
    if (!state.finale) { if (state.tegenzet) state.tegenzet = null; return null; } // before the ending (and a New Game+ run until its own ending): nothing
    let t = state.tegenzet; if (!t || typeof t !== 'object') t = state.tegenzet = { start: econ.ensure().day, wrok: {}, last: null, due: false, open: null }; // an old save: starts clean the first time it is looked at
    for (const f of Object.keys(GANGS)) if (!(t.wrok[f] >= 0)) t.wrok[f] = TZ.start;
    return t;
  };
  const ngp = () => Math.max(0, state.ngp || 0);
  const costX = () => Math.min(TZ.ngpMax, 1 + TZ.ngpCost * ngp()); // New Game+: the gangs ask more
  const opens = (t) => [t.open, t.more].filter(Boolean);
  const day = () => econ.ensure().day;
  const accts = (g) => econ.accounts().filter((a) => a.group === GANGS[g].group);
  const myJoints = (g) => { const ids = (econ.KEY_ACCOUNTS.find((a) => a.group === GANGS[g].group) || { ids: [] }).ids, js = deps.joints(); return ids.filter((id) => js.includes(id) && !econ.isRetaken(id)); };
  const groupOf = (id) => (econ.KEY_ACCOUNTS.find((a) => a.ids.includes(id)) || {}).group;
  const trade = () => { const r = econ.ensure().report || {}; return Math.max(TZ.minT, (r.paid || 0) + (r.sales || 0)); }; // T: yesterday's trade, as harbourFee
  const nm = (id) => { const a = econ.KEY_ACCOUNTS.find((x) => x.id === id); return a ? a.name.replace(/ \(.*\)$/, '') : deps.jointName(id); }; // a key account, or a joint
  const mv = (o) => MOVES.find((m) => m.id === o.m);
  const home = () => (deps.crew ? deps.crew().ensure().filter((m) => m && !m.temp) : []); // the regulars at home (temps go home by themselves)
  const nakOf = (name) => home().find((m) => m.name === name);
  const at = (o) => (o.m === 'pand' || o.m === 'kaap'); // answered by a remix of that one joint, not any in the district

  // a target the move can hit for gang g, or null (seeded by the day)
  function target(m, g, r, t) {
    const rp = (a) => a[Math.floor(r() * a.length)], e = econ.ensure(), taken = opens(t);
    if (m.id === 'siege') return !econ.siegeDue() && !(day() - (t.siegeDay ?? -1e9) < TZ.siegeGap) ? {} : null; // at most one every 4 weeks
    if (m.id === 'pand') { const ps = WAREHOUSES.filter((w) => e.wh[w.id] && deps.joints().includes(w.id) && !econ.isRetaken(w.id) && !taken.some((o) => o.target === w.id)); return ps.length ? { target: rp(ps).id } : null; }
    const js = myJoints(g); if (!js.length) return null;
    if (m.id === 'kaap') { const c = home().filter((x) => !taken.some((o) => o.nak === x.name)); if (c.length < 2) return null; const best = c.slice().sort((a, b) => ((b.skill || 0) + (b.tempo || 3)) - ((a.skill || 0) + (a.tempo || 3)) || (b.mood || 0) - (a.mood || 0))[0]; return { target: rp(js), group: GANGS[g].group, nak: best.name }; } // the best mixer: Mengen + Tempo
    if (m.id === 'haven') return e.press.some((p) => p.kind === 'block') ? null : { target: rp(js), group: GANGS[g].group };
    const as = accts(g); if (!as.length) return null;
    if (m.id === 'klant') { const busy = e.press.filter((p) => p.ids).flatMap((p) => p.ids), free = as.filter((a) => !busy.includes(a.id)); return free.length ? { target: rp(js), group: GANGS[g].group, acct: rp(free).id } : null; }
    return e.press.some((p) => p.kind === 'undercut' && p.group === GANGS[g].group) ? null : { target: rp(js), group: GANGS[g].group };
  }
  const priceOf = (m, T) => r10((m.fee ? m.fee * (econ.harbourFee ? econ.harbourFee() : T * 0.05) : T * (m.pay || 0)) * costX());
  // one gang's move (skip: gangs already moving this week, not: move ids it may not make, min: the grudge it needs); true if one was made
  function pick(t, d, r, gs, not, min = 0) {
    for (const f of gs) {
      if (t.wrok[f] < min) continue;
      const ms = MOVES.filter((m) => t.wrok[f] >= m.need && !not.includes(m.id) && !(m.only && m.only !== f)).map((m) => [m, m.need + r() * 0.5]).sort((a, b) => b[1] - a[1]).map(([m]) => m); // strongest first, a tie by the seed
      for (const m of ms) {
        const tg = target(m, f, r, t); if (!tg) continue;
        if (m.id === 'siege') { econ.ensure().siege = { faction: f, day: d, tz: true }; t.siegeDay = d; deps.note('tegenzet', { head: `The ${GANGS[f].name} come for the warehouse`, body: `What is left of the ${GANGS[f].name} gathered outside Eddy's warehouse last night. "This is not over," one of them told the Krant, from behind a crate.` }); return { m: 'siege', f }; }
        const T = trade(), o = { m: m.id, f, day: d, left: TZ.days, ...tg, T, pay: priceOf(m, T), told: false };
        deps.note('tegenzet', { head: `${GANGS[f].name} strike back: ${m.name}`, body: `${what(o)} "They're not finished," says a regular. "They're just poorer."` });
        return o;
      }
    }
    return null;
  }
  function make(t, d) {
    const r = rng32(hashStr(`tegenzet#${d}`)), gs = Object.keys(GANGS).map((f) => [f, t.wrok[f] + r() * 0.5]).sort((a, b) => b[1] - a[1]).map(([f]) => f); // the angriest first; a tie goes by the day's seed
    const was = t.lastAll || (t.last ? [t.last] : []), a = pick(t, d, r, gs, was), made = [];
    if (a) made.push(a);
    if (a && ngp() >= TZ.second.ngp) { const b = pick(t, d, r, gs.filter((f) => f !== a.f), [...was, a.m, 'siege'], TZ.second.wrok); if (b) made.push(b); } // NG+ 2: a second angry gang the same week
    t.due = false; if (!made.length) return; // nobody has a move this week (the grudge is too low, or the only move is last week's): a quiet week
    t.last = made[0].m; t.lastAll = made.map((o) => o.m);
    for (const o of made) { if (o.m === 'siege') continue; if (!t.open) t.open = o; else t.more = o; razim(t, o); }
    if (deps.save) deps.save();
  }
  // "Razim regelt het" (the Bank tab): he pays every move at 1.25x the pay price, if the money is there; a move with no price (the siege) or too dear comes as normal
  function razim(t, o) {
    if (!t.razim || !o.pay) return; const cost = r10(o.pay * TZ.razim); if (state.money < cost) { o.razimNo = cost; return; }
    deps.addMoney(-cost); close(t, o, 'pay'); const g = GANGS[o.f];
    t.paid = [...(t.paid || []).filter((p) => p.day > day() - TZ.days), { m: o.m, f: o.f, day: o.day, cost, what: what(o), told: false }];
    deps.note('tegenzet', { head: `${g.name} paid off`, body: `Word is a man in a black sweater paid the ${g.name} ${fmt(cost)} on the spice trader's behalf. "Razim regelt het," he said, and left.` });
  }

  // what happened, in the gang's words
  function what(o) {
    const g = GANGS[o.f];
    if (o.m === 'prijs') return `The ${g.name} sell spice for next to nothing next to your key accounts in ${g.area}.`;
    if (o.m === 'klant') return `The ${g.name} paid ${nm(o.acct)} to buy from them.`;
    if (o.m === 'kaap') return `The ${g.name} offered ${o.nak}, your best Naknik, double pay. They meet at ${nm(o.target)}.`;
    if (o.m === 'haven') return `The ${g.name} block the harbour: their boats sit across the Dokken channel.`;
    return `The ${g.name} sit in your Pand at ${nm(o.target)}, and they're not leaving.`;
  }
  function costLine(o) {
    const m = mv(o);
    if (o.m === 'prijs') return `the key accounts in ${GANGS[o.f].area} pay ${Math.round(m.cut * 100)}% for ${m.ign} days`;
    if (o.m === 'klant') return `${nm(o.acct)} buys from them for ${m.ign} days and trusts you ${-m.trust} less`;
    if (o.m === 'kaap') return `${o.nak} leaves for good (hire a new one at the Uitzendbureau)`;
    if (o.m === 'haven') return `spice costs 30% more on the Kruidenbeurs for ${m.ign} days, and no harbour fee will open it`;
    return `the Pand shuts (no mixing there) and loses 30% of its stock until you take it back`;
  }
  const answerLine = (o) => (o.m === 'pand' ? `remix ${nm(o.target)}` : o.m === 'kaap' ? `remix ${nm(o.target)}, where they meet` : `remix a joint in ${GANGS[o.f].area}`);
  const dealLine = (o) => { const m = mv(o); return !m.deal ? '' : o.m === 'prijs' ? `match their price: ${Math.round(m.deal.pay * 100)}% for ${m.deal.days} days` : o.m === 'kaap' ? `${o.nak} gets ${m.deal.off} days off on you and +${m.deal.mood} mood, and stays` : `${Math.round((1 - m.deal.pay) * 100)}% off for ${nm(o.acct)}, ${m.deal.days / 7} weeks`; };
  const left = (o) => (o.left > 1 ? `${o.left} days left` : 'last day');
  const short = (o) => { const g = GANGS[o.f]; return o.m === 'prijs' ? `the ${g.name} undercut you in ${g.area}` : o.m === 'klant' ? `the ${g.name} bought ${nm(o.acct)}` : o.m === 'kaap' ? `the ${g.name} want ${o.nak}, your best Naknik` : o.m === 'haven' ? `the ${g.name} block the harbour` : `the ${g.name} sit in your Pand at ${nm(o.target)}`; };

  // an answered move: the grudge drops; three raid answers in a row buy a quiet week (Ontzag)
  function close(t, o, how) {
    if (t.open === o) { t.open = t.more || null; t.more = null; } else if (t.more === o) t.more = null;
    t.wrok[o.f] = clamp(t.wrok[o.f] - TZ.drop[how], 0, 100); streak(t, how === 'raid'); if (deps.save) deps.save(); return o;
  }
  function streak(t, raid) {
    if (!raid) { t.streak = 0; return; }
    t.streak = (t.streak || 0) + 1; if (t.streak < TZ.ontzag) return;
    t.streak = 0; t.quiet = true; if (deps.toast) setTimeout(() => deps.toast('ONTZAG', `${TZ.ontzag} times in a row Eddy hit back. The gangs keep their heads down: next week the street is quiet.`, 5), 5500);
  }
  // the cost of a move nobody answered: the same press entries and retake the acts used, marked late so they outlive the acts
  function ignore(t, o) {
    const m = mv(o), e = econ.ensure(), g = GANGS[o.f]; if (t.open === o) { t.open = t.more || null; t.more = null; } else t.more = null; t.streak = 0; let line;
    if (o.m === 'prijs') { e.press.push({ kind: 'undercut', f: o.f, group: o.group, days: m.ign, pay: m.cut, late: true }); line = `The ${g.name} price war goes on: the key accounts in ${g.area} pay ${Math.round(m.cut * 100)}% for ${m.ign} days. A raid there ends it.`; }
    else if (o.m === 'klant') { e.press.push({ kind: 'poach', f: o.f, ids: [o.acct], days: m.ign, late: true }); econ.addTrust(o.acct, m.trust); line = `${nm(o.acct)} buys from the ${g.name} for ${m.ign} days (trust ${m.trust}). A raid in ${g.area} ends it.`; }
    else if (o.m === 'haven') { e.press.push({ kind: 'block', f: o.f, days: m.ign, late: true }); line = `The ${g.name} keep the harbour shut: spice costs 30% more on the Kruidenbeurs for ${m.ign} days. A raid on a Dokken joint opens it.`; } // economy.js price(): blocked()
    else if (o.m === 'kaap') { const ok = deps.leave ? deps.leave(o.nak) : false; line = ok ? `${o.nak} took the ${g.name}'s money and left. The mixing table has a gap; the Uitzendbureau has people.` : `The ${g.name} waited for ${o.nak}, who was already gone.`; }
    else { // Pand bezet: shut (economy.js whShut), 30% of the stock it holds gone, until the TAKE IT BACK remix (raidDone)
      const w = WAREHOUSES.find((x) => x.id === o.target), share = Math.min(1, w.kg / Math.max(1, econ.cap())), lost = 0.3 * share; let kg = 0;
      for (const k of Object.keys(e.stock)) { const n = Math.floor(e.stock[k] * lost); kg += n; e.stock[k] -= n; if (e.stock[k] <= 0.001) delete e.stock[k]; }
      e.retaken[o.target] = { late: true, f: o.f }; line = `The ${g.name} kept ${w.name}: it is shut${kg ? ` and ${kg.toLocaleString('nl-NL')} kg of spice went with them` : ''}. Take it back: remix ${nm(o.target)}.`;
    }
    e.turfNews = [...(e.turfNews || []), line]; // the Dagrapport's "YOUR RIVALS STRUCK BACK"
    deps.note('tegenzet', { head: `Eddy lets it go: the ${g.name} win this round`, body: line });
    if (deps.toast) deps.toast(`TEGENZET · ${g.name.toUpperCase()}`, `Nobody answered. ${line}`, 6);
  }

  // ---- the day roll (main.js econ onDay): count down, then Dinsdag's move
  function onDay(d) {
    const t = S(); if (!t) return;
    for (const o of opens(t)) if (--o.left <= 0) ignore(t, o);
    if (deps.season && deps.season()) { t.due = false; return; } // a season of De Kroon: the gangs work for Kemal, one threat a week (js/kroon.js)
    if (deps.weekday(d) === 1) {
      if (t.quiet) { t.quiet = false; t.due = false; deps.note('tegenzet', { head: 'De straat is stil', body: 'No gang made a move on Eddy this week. "They cross the street when his van comes by," says a regular. "Even the Lampas."' }); if (deps.save) deps.save(); return; } // Ontzag: the week passes, the grudges stay where they are
      for (const f of Object.keys(GANGS)) t.wrok[f] = clamp(t.wrok[f] + TZ.week + TZ.ngpWeek * ngp(), 0, 100); t.due = true; // Dinsdag
    }
    if (t.due && !opens(t).length && !deps.hold()) make(t, d); // a siege or a story card up: tomorrow morning
  }
  // ---- a raid ended (main.js econ onRaid, before answerRaid): the right one answers the move
  function raid(r) {
    const t = S(), o = t && opens(t).find((x) => r && (at(x) ? r.id === x.target : groupOf(r.id) === x.group)); if (!o) return;
    close(t, o, 'raid'); const pay = r10(o.T * TZ.raidT), g = GANGS[o.f];
    deps.addMoney(pay); econ.addRep(TZ.raidRep);
    if (o.m === 'kaap') { const n = nakOf(o.nak); if (n) n.mood = Math.min(100, (n.mood || 0) + 10); }
    const where = o.m === 'pand' ? 'Kipkruidenkwartier' : g.area, about = o.m === 'pand' ? 'his Pand' : o.m === 'kaap' ? `his Naknik ${o.nak}` : o.m === 'haven' ? 'his harbour' : 'his trade';
    deps.note('tegenzet', { head: pick2(o.day, ['Eddy slaat terug', `Eddy slaat terug in ${where}`]), body: `The ${g.name} came for ${about}. One night later they were counting their teeth. Their stash went home with him: ${fmt(pay)}.` });
    if (deps.toast) deps.toast('EDDY SLAAT TERUG', `The ${g.name} back off${o.m === 'kaap' ? `: ${o.nak} stays (and is rather proud)` : ''}: +${fmt(pay)} from their stash, +${TZ.raidRep} rep. Their grudge -${TZ.drop.raid}.`, 5);
  }
  // ---- a Belegering's end (economy.js siegeResult): the siege's own loss stands; won, it counts as a raid answer
  function siege(win, sg) {
    const t = S(); if (!t || !sg || !sg.tz) return; const f = sg.faction, g = GANGS[f]; if (!g) return;
    if (win) { t.wrok[f] = clamp(t.wrok[f] - TZ.drop.raid, 0, 100); streak(t, true); deps.note('tegenzet', { head: 'Eddy slaat terug', body: `The ${g.name} came for his warehouse. They left on foot, without their crowbars.` }); }
    else { t.wrok[f] = Math.min(t.wrok[f], TZ.siegeLoss); t.streak = 0; deps.note('tegenzet', { head: `The ${g.name} raid Eddy's warehouse`, body: `They walked out with sacks of his spice. "Now we're even," one said. Nobody believes that.` }); }
    if (deps.save) deps.save();
  }
  const pick2 = (d, a) => a[d % a.length];
  // ---- the Dagrapport card's buttons (i: which of this week's moves)
  function answer(how, el, i = 0) {
    const t = S(), o = t && opens(t)[i]; if (!o) return null; const g = GANGS[o.f], m = mv(o);
    if (how === 'pay') {
      if (state.money < o.pay) return `They want ${fmt(o.pay)}. You have ${fmt(state.money)}.`;
      deps.addMoney(-o.pay, el); close(t, o, 'pay'); deps.note('tegenzet', { head: `${g.name} paid off`, body: `Word is the spice trader paid the ${g.name} ${fmt(o.pay)} to go away. "That's not respect, that's rent," says a regular.` });
      if (deps.toast) deps.toast('PAID', `The ${g.name} count ${fmt(o.pay)} and leave${o.m === 'haven' ? ': the harbour is open' : o.m === 'kaap' ? `: ${o.nak} stays` : ''}. Their grudge -${TZ.drop.pay}.`, 4); return null;
    }
    if (how === 'deal' && m.deal && o.m === 'kaap') {
      const n = nakOf(o.nak); if (!n) return `${o.nak} isn't here any more.`;
      n.mood = Math.min(100, (n.mood || 0) + m.deal.mood); n.away = { kind: 'off', back: Math.max(n.away ? n.away.back : 0, day() + m.deal.off) }; close(t, o, 'deal'); // crew.js: a day off, two market days long
      if (deps.toast) deps.toast('DEAL', `${o.nak} gets ${m.deal.off} days off on you and +${m.deal.mood} mood, and tells the ${g.name} no. Their grudge -${TZ.drop.deal}.`, 4); return null;
    }
    if (how === 'deal' && m.deal) {
      econ.ensure().press.push({ kind: 'undercut', f: o.f, ...(o.m === 'prijs' ? { group: o.group } : { ids: [o.acct] }), days: m.deal.days, pay: m.deal.pay, late: true, deal: true }); close(t, o, 'deal');
      if (deps.toast) deps.toast('DEAL', `${o.m === 'prijs' ? `You match their price in ${g.area}: ${Math.round(m.deal.pay * 100)}% for ${m.deal.days} days` : `${nm(o.acct)} gets ${Math.round((1 - m.deal.pay) * 100)}% off for ${m.deal.days / 7} weeks and stays`}. Their grudge -${TZ.drop.deal}.`, 4); return null;
    }
    if (how === 'raid') { deps.way(o.target); return null; }
    return null;
  }
  // ---- what the player sees
  const B = 'class="b95" style="min-height:44px;min-width:44px;padding:0 14px;margin:4px 6px 0 0;font-weight:bold"';
  function card(o, i) {
    const g = GANGS[o.f], m = mv(o);
    return `<div class="well" data-tzcard style="margin-bottom:8px;background:#fff0f0;border:2px solid #a00"><b style="color:#a00">TEGENZET · ${g.name.toUpperCase()}</b> · ${m.name} · <b style="color:#a00">${left(o)}</b><br>${what(o)}<br><small>Ignore it and ${costLine(o)}.${o.razimNo ? ` Razim would have paid it, but the ${fmt(o.razimNo)} isn't in the bank.` : ''}</small><br>
      <button ${B} data-tz="raid" data-tzi="${i}">Raid · Wijs de weg (${nm(o.target)})</button><button ${B} data-tz="pay" data-tzi="${i}">Pay ${fmt(o.pay)}</button>${m.deal ? `<button ${B} data-tz="deal" data-tzi="${i}">Deal</button>` : ''}<br><small>Raid: ${answerLine(o)}; it takes the day, and their stash pays ${fmt(r10(o.T * TZ.raidT))} and ${TZ.raidRep} rep on top.${m.deal ? ` Deal: ${dealLine(o)}.` : ''}</small></div>`;
  }
  function cardHTML() {
    const t = S(); if (!t) return '';
    const paid = (t.paid || []).filter((p) => p.day > day() - TZ.days).map((p) => `<div class="well" data-tzrazim style="margin-bottom:8px;background:#f2f2f2;border:2px solid #555"><b>RAZIM REGELDE HET · ${GANGS[p.f].name.toUpperCase()}</b> · ${mv(p).name} (day ${p.day})<br>${p.what}<br><small>Razim paid them <b>${fmt(p.cost)}</b> from your account (the price ×${TZ.razim}). Switch it off on the Bank tab.</small></div>`).join('');
    return opens(t).map(card).join('') + paid;
  }
  function bind(body, rerender) { body.querySelectorAll('[data-tz]').forEach((b) => b.onclick = () => { const msg = answer(b.dataset.tz, b, +(b.dataset.tzi || 0)); if (msg && deps.toast) deps.toast('TEGENZET', msg, 3); if (rerender && b.dataset.tz !== 'raid') rerender(); }); }
  function todo() { const t = S(), os = t ? opens(t) : []; if (!os.length) return null; const o = os[0]; return `Tegenzet: ${short(o)}. ${cap1(left(o))}: ${answerLine(o)}, or pay ${fmt(o.pay)}.${os.length > 1 ? ` And ${short(os[1])}.` : ''}`; }
  const isTarget = (id) => { const t = state.finale && state.tegenzet; return !!t && opens(t).some((o) => o.target === id); }; // the map's red pin and the TAKE IT BACK remix
  // the caller's line once Eddy is free: this week's moves, then the ones Razim paid
  function untold() {
    const t = state.finale && state.tegenzet; if (!t) return null; const o = opens(t).find((x) => !x.told);
    if (o) { const g = GANGS[o.f]; return { who: g.who, line: callLine(o), big: `TEGENZET · ${g.name.toUpperCase()}`, small: `${what(o)} ${cap1(left(o))}: ${answerLine(o)}, pay ${fmt(o.pay)}, or see the Dagrapport.` }; }
    const p = (t.paid || []).find((x) => !x.told); if (!p) return null; const g = GANGS[p.f];
    return { who: 'Razim', line: `"Eddy. The ${g.name} tried something: ${mv(p).name}. I gave them ${fmt(p.cost)} of yours and they went away. Razim regelt het."`, big: `RAZIM PAID THE ${g.name.toUpperCase()}`, small: `${p.what} Razim paid ${fmt(p.cost)} from your account (×${TZ.razim}). The Bank tab switches him off.` };
  }
  function told() { const t = state.tegenzet; if (!t) return; const o = opens(t).find((x) => !x.told) || (t.paid || []).find((x) => !x.told); if (o) o.told = true; if (deps.save) deps.save(); }
  function callLine(o) {
    const g = GANGS[o.f], w = o.m === 'prijs' ? `they're selling spice for nothing in ${g.area}` : o.m === 'klant' ? `they paid ${nm(o.acct)} to buy from them` : o.m === 'kaap' ? `they offered ${o.nak} double pay. They meet at ${nm(o.target)}` : o.m === 'haven' ? `their boats are across the harbour. No spice gets in cheap` : `they're sitting in your Pand at ${nm(o.target)}`;
    return o.f === 'lampas' ? `"Bro. The Lampas aren't done. ${cap1(w)}. Three days, bro, then it sticks."` : o.f === 'noshgey' ? `"Cousin! The Noshgey Kariot are back: ${w}. You have three days, then it's on Instagram."` : `(whispers) "The Abdavissies remember you. ${cap1(w)}. Three days."`;
  }
  // ---- the Bank tab's switch
  function bankHTML() {
    const t = S(); if (!t) return '';
    return `<div class="well" style="margin-top:8px"><b>Razim regelt het</b> <button ${B} data-tzrazim-sw="1">${t.razim ? 'On' : 'Off'}</button><br><small>${t.razim ? `On: Razim pays every Tegenzet move the day it comes, at ${TZ.razim}× its pay price, when the money is in the bank. You get his call and a grey card in the Dagrapport.` : `Off: you answer the gangs' moves yourself. On, Razim pays each one at ${TZ.razim}× its pay price, as long as the money is in the bank.`}</small></div>`;
  }
  function bankBind(body, rerender) { body.querySelectorAll('[data-tzrazim-sw]').forEach((b) => b.onclick = () => { const t = S(); if (!t) return; t.razim = !t.razim; if (deps.save) deps.save(); if (deps.toast) deps.toast('RAZIM REGELT HET', t.razim ? `On. "I pay them, you pay me. ${TZ.razim}×, habibi. Business."` : 'Off. "As you like. You know where I am."', 3); if (rerender) rerender(); }); }
  const stories = (y) => y.filter((f) => f.kind === 'tegenzet').map((f) => ({ p: 8.7, head: f.head, body: f.body })); // the Krant, the morning after
  return { onDay, raid, siege, answer, cardHTML, bind, bankHTML, bankBind, todo, isTarget, untold, told, stories, ensure: S, costX, MOVES, GANGS };
}
