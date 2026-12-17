// Tegenzet (design 4-gang-moves.md, first slice): after De Gouden Molen what is left of the Lampas, the Noshgey Kariot and the
// Abdavissies strike back. Each holds a grudge (wrok, 0-100): 30 the day the finale is first seen, +10 every Dinsdag. Every Dinsdag
// morning (Maandag has the Krant and the bills) the angriest gang makes the strongest move its grudge allows, never the move of
// last time; Eddy has 3 days to answer it: a raid there (a remix, the day; pays 0.3T and 300 rep on top, grudge -40), pay (-20) or
// a deal (-10). Ignored, the cost lands and the grudge stays. All of it is economy.js's own machinery: the move's cost is an
// e.press campaign or an e.retaken Pand with `late: true` (rivals() and turf() keep those after the acts), answerRaid ends it.
// Waits while a siege or a story card is up. Not in this slice: Haven dicht, Weggekaapt, Belegering, Ontzag, Razim, NG+ scaling.
// state.tegenzet = { start, wrok: { lampas, noshgey, abdavissies }, last, due, open: { m, f, day, left, target, group, acct, T, pay, told } }
import { WAREHOUSES } from './economy.js';
import { registerSave } from './save.js';
registerSave('tegenzet');

const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const rng32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hashStr = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const r10 = (n) => Math.round(n / 10) * 10;

export const TZ = { start: 30, week: 10, days: 3, minT: 20000, raidT: 0.3, raidRep: 300, drop: { raid: 40, pay: 20, deal: 10 } };
// the gangs: their old district (key accounts there), who calls Eddy about them (as in main.js updateSiege)
const GANGS = {
  lampas: { name: 'Lampas', group: 'Oude Kaaswijk', area: 'Oude Kaaswijk', who: 'Kevin' },
  noshgey: { name: 'Noshgey Kariot', group: 'Hipsterheuvel', area: 'Hipsterheuvel', who: 'Shooki' },
  abdavissies: { name: 'Abdavissies', group: 'Dokken', area: 'De Duistere Dokken', who: 'De Fluisteraar' },
};
// strongest first. pay: x T; ign/deal: what the press entry does; Pand bezet is the Lampas' (every Pand is in their old Kipkruidenkwartier, and the game's lost-Pand texts say "the Lampas")
const MOVES = [
  { id: 'pand', name: 'Pand bezet', need: 80, only: 'lampas', pay: 0.6 },
  { id: 'klant', name: 'Omgekochte klant', need: 60, pay: 0.4, ign: 7, trust: -15, deal: { pay: 0.85, days: 14 } },
  { id: 'prijs', name: 'Prijsoorlog', need: 40, pay: 0.5, ign: 7, cut: 0.65, deal: { pay: 0.8, days: 4 } },
];

export function createTegenzet(deps) {
  const { state, econ } = deps;
  const S = () => {
    if (!state.finale) { if (state.tegenzet) state.tegenzet = null; return null; } // before the ending (and a New Game+ run until its own ending): nothing
    let t = state.tegenzet; if (!t || typeof t !== 'object') t = state.tegenzet = { start: econ.ensure().day, wrok: {}, last: null, due: false, open: null }; // an old save: starts clean the first time it is looked at
    for (const f of Object.keys(GANGS)) if (!(t.wrok[f] >= 0)) t.wrok[f] = TZ.start;
    return t;
  };
  const accts = (g) => econ.accounts().filter((a) => a.group === GANGS[g].group);
  const myJoints = (g) => { const ids = (econ.KEY_ACCOUNTS.find((a) => a.group === GANGS[g].group) || { ids: [] }).ids, js = deps.joints(); return ids.filter((id) => js.includes(id) && !econ.isRetaken(id)); };
  const groupOf = (id) => (econ.KEY_ACCOUNTS.find((a) => a.ids.includes(id)) || {}).group;
  const trade = () => { const r = econ.ensure().report || {}; return Math.max(TZ.minT, (r.paid || 0) + (r.sales || 0)); }; // T: yesterday's trade, as harbourFee
  const nm = (id) => { const a = econ.KEY_ACCOUNTS.find((x) => x.id === id); return a ? a.name.replace(/ \(.*\)$/, '') : deps.jointName(id); }; // a key account, or a joint
  const mv = (o) => MOVES.find((m) => m.id === o.m);

  // a target the move can hit for gang g, or null (seeded by the day)
  function target(m, g, r) {
    const rp = (a) => a[Math.floor(r() * a.length)];
    if (m.id === 'pand') { const e = econ.ensure(), ps = WAREHOUSES.filter((w) => e.wh[w.id] && deps.joints().includes(w.id) && !econ.isRetaken(w.id)); return ps.length ? { target: rp(ps).id } : null; }
    const js = myJoints(g), as = accts(g); if (!js.length || !as.length) return null;
    if (m.id === 'klant') { const busy = econ.ensure().press.filter((p) => p.ids).flatMap((p) => p.ids), free = as.filter((a) => !busy.includes(a.id)); return free.length ? { target: rp(js), group: GANGS[g].group, acct: rp(free).id } : null; }
    return econ.ensure().press.some((p) => p.kind === 'undercut' && p.group === GANGS[g].group) ? null : { target: rp(js), group: GANGS[g].group };
  }
  function make(t, d) {
    const r = rng32(hashStr(`tegenzet#${d}`)), gs = Object.keys(GANGS).map((f) => [f, t.wrok[f] + r() * 0.5]).sort((a, b) => b[1] - a[1]).map(([f]) => f); // the angriest first; a tie goes by the day's seed
    for (const f of gs) for (const m of MOVES) {
      if (t.wrok[f] < m.need || m.id === t.last || (m.only && m.only !== f)) continue;
      const tg = target(m, f, r); if (!tg) continue;
      const T = trade(); t.open = { m: m.id, f, day: d, left: TZ.days, ...tg, T, pay: r10(T * m.pay), told: false }; t.last = m.id; t.due = false;
      deps.note('tegenzet', { head: `${GANGS[f].name} strike back: ${m.name}`, body: `${what(t.open)} "They're not finished," says a regular. "They're just poorer."` });
      if (deps.save) deps.save(); return;
    }
    t.due = false; // nobody has a move this week (the grudge is too low, or the only move is last week's): a quiet week
  }
  // what happened, in the gang's words
  function what(o) {
    const g = GANGS[o.f];
    if (o.m === 'prijs') return `The ${g.name} sell spice for next to nothing next to your key accounts in ${g.area}.`;
    if (o.m === 'klant') return `The ${g.name} paid ${nm(o.acct)} to buy from them.`;
    return `The ${g.name} sit in your Pand at ${nm(o.target)}, and they're not leaving.`;
  }
  function costLine(o) {
    const m = mv(o);
    if (o.m === 'prijs') return `the key accounts in ${GANGS[o.f].area} pay ${Math.round(m.cut * 100)}% for ${m.ign} days`;
    if (o.m === 'klant') return `${nm(o.acct)} buys from them for ${m.ign} days and trusts you ${-m.trust} less`;
    return `the Pand shuts (no mixing there) and loses 30% of its stock until you take it back`;
  }
  const answerLine = (o) => (o.m === 'pand' ? `remix ${nm(o.target)}` : `remix a joint in ${GANGS[o.f].area}`);
  const dealLine = (o) => { const m = mv(o); return m.deal ? (o.m === 'prijs' ? `match their price: ${Math.round(m.deal.pay * 100)}% for ${m.deal.days} days` : `${Math.round((1 - m.deal.pay) * 100)}% off for ${nm(o.acct)}, ${m.deal.days / 7} weeks`) : ''; };
  const left = (o) => (o.left > 1 ? `${o.left} days left` : 'last day');

  function close(t, how) { const o = t.open; t.open = null; t.wrok[o.f] = clamp(t.wrok[o.f] - TZ.drop[how], 0, 100); if (deps.save) deps.save(); return o; }
  // the cost of a move nobody answered: the same press entries and retake the acts used, marked late so they outlive the acts
  function ignore(t) {
    const o = t.open, m = mv(o), e = econ.ensure(), g = GANGS[o.f]; t.open = null; let line;
    if (o.m === 'prijs') { e.press.push({ kind: 'undercut', f: o.f, group: o.group, days: m.ign, pay: m.cut, late: true }); line = `The ${g.name} price war goes on: the key accounts in ${g.area} pay ${Math.round(m.cut * 100)}% for ${m.ign} days. A raid there ends it.`; }
    else if (o.m === 'klant') { e.press.push({ kind: 'poach', f: o.f, ids: [o.acct], days: m.ign, late: true }); econ.addTrust(o.acct, m.trust); line = `${nm(o.acct)} buys from the ${g.name} for ${m.ign} days (trust ${m.trust}). A raid in ${g.area} ends it.`; }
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
    if (t.open && --t.open.left <= 0) ignore(t);
    if (deps.weekday(d) === 1) { for (const f of Object.keys(GANGS)) t.wrok[f] = clamp(t.wrok[f] + TZ.week, 0, 100); t.due = true; } // Dinsdag
    if (t.due && !t.open && !deps.hold()) make(t, d); // a siege or a story card up: tomorrow morning
  }
  // ---- a raid ended (main.js econ onRaid, before answerRaid): the right one answers the move
  function raid(r) {
    const t = S(), o = t && t.open; if (!o || !r || !(o.m === 'pand' ? r.id === o.target : groupOf(r.id) === o.group)) return;
    close(t, 'raid'); const pay = r10(o.T * TZ.raidT), g = GANGS[o.f];
    deps.addMoney(pay); econ.addRep(TZ.raidRep);
    deps.note('tegenzet', { head: pick2(o.day, ['Eddy slaat terug', `Eddy slaat terug in ${o.m === 'pand' ? 'Kipkruidenkwartier' : g.area}`]), body: `The ${g.name} came for ${o.m === 'pand' ? 'his Pand' : 'his trade'}. One night later they were counting their teeth. Their stash went home with him: ${fmt(pay)}.` });
    if (deps.toast) deps.toast('EDDY SLAAT TERUG', `The ${g.name} back off: +${fmt(pay)} from their stash, +${TZ.raidRep} rep. Their grudge -${TZ.drop.raid}.`, 5);
  }
  const pick2 = (d, a) => a[d % a.length];
  // ---- the Dagrapport card's buttons
  function answer(how, el) {
    const t = S(), o = t && t.open; if (!o) return null; const g = GANGS[o.f], m = mv(o);
    if (how === 'pay') {
      if (state.money < o.pay) return `They want ${fmt(o.pay)}. You have ${fmt(state.money)}.`;
      deps.addMoney(-o.pay, el); close(t, 'pay'); deps.note('tegenzet', { head: `${g.name} paid off`, body: `Word is the spice trader paid the ${g.name} ${fmt(o.pay)} to go away. "That's not respect, that's rent," says a regular.` });
      if (deps.toast) deps.toast('PAID', `The ${g.name} count ${fmt(o.pay)} and leave. Their grudge -${TZ.drop.pay}.`, 4); return null;
    }
    if (how === 'deal' && m.deal) {
      econ.ensure().press.push({ kind: 'undercut', f: o.f, ...(o.m === 'prijs' ? { group: o.group } : { ids: [o.acct] }), days: m.deal.days, pay: m.deal.pay, late: true, deal: true }); close(t, 'deal');
      if (deps.toast) deps.toast('DEAL', `${o.m === 'prijs' ? `You match their price in ${g.area}: ${Math.round(m.deal.pay * 100)}% for ${m.deal.days} days` : `${nm(o.acct)} gets ${Math.round((1 - m.deal.pay) * 100)}% off for ${m.deal.days / 7} weeks and stays`}. Their grudge -${TZ.drop.deal}.`, 4); return null;
    }
    if (how === 'raid') { deps.way(o.target); return null; }
    return null;
  }
  // ---- what the player sees
  function cardHTML() {
    const t = S(), o = t && t.open; if (!o) return ''; const g = GANGS[o.f], m = mv(o), B = 'class="b95" style="min-height:44px;min-width:44px;padding:0 14px;margin:4px 6px 0 0;font-weight:bold"';
    return `<div class="well" data-tzcard style="margin-bottom:8px;background:#fff0f0;border:2px solid #a00"><b style="color:#a00">TEGENZET · ${g.name.toUpperCase()}</b> · ${m.name} · <b style="color:#a00">${left(o)}</b><br>${what(o)}<br><small>Ignore it and ${costLine(o)}.</small><br>
      <button ${B} data-tz="raid">Raid · Wijs de weg (${nm(o.target)})</button><button ${B} data-tz="pay">Pay ${fmt(o.pay)}</button>${m.deal ? `<button ${B} data-tz="deal">Deal</button>` : ''}<br><small>Raid: ${answerLine(o)}; it takes the day, and their stash pays ${fmt(r10(o.T * TZ.raidT))} and ${TZ.raidRep} rep on top.${m.deal ? ` Deal: ${dealLine(o)}.` : ''}</small></div>`;
  }
  function bind(body, rerender) { body.querySelectorAll('[data-tz]').forEach((b) => b.onclick = () => { const msg = answer(b.dataset.tz, b); if (msg && deps.toast) deps.toast('TEGENZET', msg, 3); if (rerender && b.dataset.tz !== 'raid') rerender(); }); }
  function todo() { const t = S(), o = t && t.open; if (!o) return null; const g = GANGS[o.f]; return `Tegenzet: ${o.m === 'prijs' ? `the ${g.name} undercut you in ${g.area}` : o.m === 'klant' ? `the ${g.name} bought ${nm(o.acct)}` : `the ${g.name} sit in your Pand at ${nm(o.target)}`}. ${left(o).charAt(0).toUpperCase() + left(o).slice(1)}: ${answerLine(o)}, or pay ${fmt(o.pay)}.`; }
  const isTarget = (id) => { const t = state.finale && state.tegenzet, o = t && t.open; return !!o && o.target === id; }; // the map's red pin and the TAKE IT BACK remix
  function untold() { const t = state.finale && state.tegenzet, o = t && t.open; if (!o || o.told) return null; const g = GANGS[o.f]; return { who: g.who, line: callLine(o), big: `TEGENZET · ${g.name.toUpperCase()}`, small: `${what(o)} ${left(o).charAt(0).toUpperCase() + left(o).slice(1)}: ${answerLine(o)}, pay ${fmt(o.pay)}, or see the Dagrapport.` }; }
  function told() { const o = state.tegenzet && state.tegenzet.open; if (o) o.told = true; if (deps.save) deps.save(); }
  function callLine(o) {
    const g = GANGS[o.f], w = o.m === 'prijs' ? `they're selling spice for nothing in ${g.area}` : o.m === 'klant' ? `they paid ${nm(o.acct)} to buy from them` : `they're sitting in your Pand at ${nm(o.target)}`;
    return o.f === 'lampas' ? `"Bro. The Lampas aren't done. ${w.charAt(0).toUpperCase() + w.slice(1)}. Three days, bro, then it sticks."` : o.f === 'noshgey' ? `"Cousin! The Noshgey Kariot are back: ${w}. You have three days, then it's on Instagram."` : `(whispers) "The Abdavissies remember you. ${w.charAt(0).toUpperCase() + w.slice(1)}. Three days."`;
  }
  const stories = (y) => y.filter((f) => f.kind === 'tegenzet').map((f) => ({ p: 8.7, head: f.head, body: f.body })); // the Krant, the morning after
  return { onDay, raid, answer, cardHTML, bind, todo, isTarget, untold, told, stories, ensure: S, MOVES, GANGS };
}
