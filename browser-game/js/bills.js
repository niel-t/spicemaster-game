// Weekrekeningen (2026-11-26): the bills that come with running a spice business in Kaasland. Every Maandag morning
// (js/kaasweer.js: day 1 is a Maandag) the week's bills are paid out of Eddy's Wilders:
//   Erfpacht   the ground lease the gemeente charges on the loods plot, more once De Hal and De Overkapping stand
//   Panden     the extra warehouses (Kroketkade, Uitjesbuurt, Spekbuurt)
//   Woning     VvE service costs on the Bovenwoning, the erfpacht canon on the Grachtenpand
//   Lonen      the Naknikim's weekly pay
//   Brandstof  diesel for every drive in the Oofmobiel that week (bigger vans drink more)
//   Verzekering optional van insurance at Garage Mo: half price repairs and a free tow out of the canal
// Tuned to "start slow, hustle, become a trader": the first week is on Pa, rent is cheaper while Eddy is a Hulpje or
// Mengmeester, and a week he can't pay isn't game over: the bill waits (a 10% incasso fee after another week) and unpaid
// Naknikim sulk (mood drops, so they nap) until they get their money; the bank collects it the first morning the Wilders cover it.
// state.bills = { from, week, fuel, ins, debt: [{ week, total, items, late }], last: { week, total, items, paid } }

const WAGE_DAY = 150; // W per Naknik per day (2026-12-06: a real day's pay, next to bulk kilos at real prices; was 18)
const FUEL = { blauw: 25, zilver: 32, reus: 45 };
const RENT = { loods: 900, hal: 1400, tent: 1200, pand: 600, boven: 350, gracht: 1400, villa: 1100, ins: 250 }; // a week (2026-12-06: real Amsterdam money; was 100/160/140/70/55/160/40)
// Costs that grow with the empire (gameplay audit T2): bills were under 2% of income from Act 2 on, so money stopped mattering.
// Every joint Eddy holds costs a week (the lookout, the bakfiets, the envelope for the wijkagent; dearer in the richer districts),
// and every kilo the line mixes costs its stukloon, the blue bag and the power. Bills come to about 10-20% of the trade's income.
// (playtest 2026-12-10 T4) was 1000/3500/4500/4500: Wijkposten alone took 24-26% of trade income in 200-day sims (33-45% late; P4 saw up to 69%),
// all bills 35%. A district's key accounts pay W 15k-39k a week per joint at full delivery; this is about 6-7% of that per joint. Same sims after:
// Wijkposten 13-14% and all bills 22-25% with a sleepy crew missing orders, so near the 10-20% above once the orders are met.
const JOINT_WEEK = { lampas: 800, nosh: 1500, abd: 2000, para: 2500, haag: 2500 }; // W a week per joint, by district (D1's joints count as lampas)
const JOINT_AREA = { nosh: ['joppiehaven', 'frikandelhaven', 'havermelkhaven', 'kombuchakwartier', 'gembergracht', 'avocadoakkers', 'glutenvrijegaarde', 'quinoaplantage', 'oatoase', 'speltpolder'], abd: ['komijnkade', 'kaneelsilos', 'paprikapakhuis', 'kruidnagelkade', 'peperhaven', 'kurkumaloods', 'saffraanpier', 'nootmuskade', 'smokkelsloot', 'containerchaos', 'kardemomdok'], para: ['couscouskade', 'zaatarmarkt', 'sumaksteeg', 'harissahof', 'dadelplein', 'kasbahalgara'], haag: ['achterkamertje', 'drogegreen', 'goudengraat', 'zoutekakker', 'casinodepier', 'witteboord'] };
const KG_COST = 2; // W per kg of blend mixed: stukloon, blue bags, power
const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');

// deps: state, econ, garage, loods(), naam(), woning(), crew, rank(), addMoney(n, el, post), toast(t, txt, s), tip(k), save(), eligible(), dayName(d),
//       kas (js/kasboek.js: the Kaasbank statement; the bills are booked on it line by line, and the toasts say how the week went)
export function createBills(deps) {
  const { state, econ } = deps;
  function ensure() {
    const b = state.bills && typeof state.bills === 'object' ? state.bills : (state.bills = {});
    b.fuel = b.fuel | 0; b.kg = +b.kg || 0; b.ins = !!b.ins; if (!Array.isArray(b.debt)) b.debt = []; if (!Array.isArray(b.park)) b.park = []; // (2026-12-05) park: parking fines through the CJIB (js/parkeren.js)
    return b;
  }
  const day = () => econ.ensure().day;
  const weekOf = (d) => Math.floor((d - 1) / 7) + 1; // week 1 = days 1-7 (Maandag to Zondag)
  const rentMult = () => { const r = deps.rank ? deps.rank() : 2; return r <= 0 ? 0.6 : r === 1 ? 0.8 : 1; }; // the gemeente gives starters a break
  function items() {
    const L = deps.loods && deps.loods(), W = deps.woning && deps.woning(), out = [], m = rentMult();
    const add = (k, label, amt, note) => { if (amt > 0) out.push({ k, label, amt: Math.round(amt / 5) * 5, note: note || '' }); };
    let erf = RENT.loods; const notes = ['the loods plot'];
    if (L && L.has && L.has('hal')) { erf += RENT.hal; notes.push('De Hal'); }
    if (L && L.has && L.has('tent')) { erf += RENT.tent; notes.push('De Overkapping'); }
    add('erfpacht', 'Erfpacht', erf * m, notes.join(', '));
    const wh = econ.ensure().wh || {}, ret = econ.ensure().retaken || {}, shut = econ.whShut ? econ.whShut().map((w) => w.id) : [], panden = Object.keys(wh).filter((id) => wh[id] && !ret[id] && !shut.includes(id)); // a shut Pand costs nothing (pt14 s3 E8)
    add('panden', 'Panden', panden.length * RENT.pand * m, `${panden.length} extra warehouse${panden.length === 1 ? '' : 's'}`);
    const homes = W && W.ensure ? W.ensure().homes || [] : [];
    if (homes.includes(1)) add('boven', 'VvE Bovenwoning', RENT.boven * m, 'service costs');
    if (homes.includes(2)) add('gracht', 'Erfpacht Grachtenpand', RENT.gracht * m, 'canon to the gemeente');
    if (homes.includes(3)) add('villa', 'OZB + VvE Hoekhuis Badkaasdorp', RENT.villa * m, 'the corner house at A9 afrit 3');
    const held = Object.keys(state.owned || {}).filter((id) => state.owned[id] && !ret[id]), area = (id) => Object.keys(JOINT_AREA).find((k) => JOINT_AREA[k].includes(id)) || 'lampas';
    add('wijk', 'Wijkposten', held.reduce((a, id) => a + JOINT_WEEK[area(id)], 0) * m, `${held.length} joint${held.length === 1 ? '' : 's'} you hold: a lookout, a bakfiets and an envelope each`);
    const b0 = ensure(); add('stukloon', 'Stukloon en zakken', b0.kg * KG_COST, `${Math.round(b0.kg).toLocaleString('nl-NL')} kg mixed this week × W ${KG_COST.toLocaleString('nl-NL', { minimumFractionDigits: 2 })}`);
    const home = deps.crew ? deps.crew.ensure().filter((m) => !m.temp).length : (state.naknik | 0), /* temps are paid by the day (js/contracten.js) */ inPand = panden.reduce((a, id) => a + (wh[id].naknik | 0), 0), crew = home + inPand; // the Pand Naknikim draw the same wage (playtest 2026-12-10 T6: they were missing from Lonen)
    add('lonen', 'Lonen', crew * WAGE_DAY * 7, `${crew} Naknik${crew === 1 ? '' : 'im'}${inPand ? ` (${inPand} in the Panden)` : ''} × ${fmt(WAGE_DAY)} a day`);
    const b = ensure(), tier = deps.garage ? deps.garage.ensure().tier : 'blauw';
    add('brandstof', 'Brandstof', b.fuel * (FUEL[tier] || 25), `${b.fuel} drive${b.fuel === 1 ? '' : 's'} this week`);
    if (b.ins) add('verzekering', 'Verzekering', RENT.ins, 'Garage Mo, van cover');
    if (b.park.length) out.push({ k: 'parkeren', label: 'Parkeerboetes (CJIB)', amt: b.park.reduce((a, x) => a + x.amt, 0), note: b.park.slice(-3).map((x) => x.label).join('; ') + (b.park.length > 3 ? ` +${b.park.length - 3} more` : '') });
    const N = deps.naam && deps.naam(); if (N) out.push(...N.weekly()); // income from a Naam maken perk, as a negative line (playtest 2026-12-10 T3)
    return out;
  }
  const total = (list) => list.reduce((a, x) => a + x.amt, 0);
  const debtSum = () => ensure().debt.reduce((a, d) => a + d.total, 0);

  // a market day began (econ deps.onDay): on a Maandag the week that just ended is billed
  function onDay(d) {
    const b = ensure();
    if (!deps.eligible || !deps.eligible()) { b.from = null; return; }
    if (!b.from) { b.from = d; b.week = weekOf(d); b.fuel = 0; b.kg = 0; return; } // the clock starts once the business does
    b.kg += (econ.ensure().lastMix || {}).kg || 0; // last night's mix goes on this week's stukloon (T2)
    if (deps.kas) { const y = deps.kas.dayTotals(d - 1); if (y.in || y.out) note(`Kaasbank, day ${d - 1}: +${fmt(y.in)} in, −${fmt(y.out)} out. Balance ${fmt(state.money)}.`); } // yesterday on the statement, on the Dagrapport
    if (b.debt.length && state.money >= debtSum()) payDebt(null, true); // the bank collects open bills the first morning it covers them, before the incasso and the new week (playtest 2026-12-10 B3: week 10 still open on day 144 with W 298k)
    for (const x of b.debt) if (!x.late && weekOf(d) > x.week + 1) { x.late = true; x.total = Math.round(x.total * 1.1 / 5) * 5; } // another week unpaid: incasso
    if ((d - 1) % 7 === 6 && d - b.from >= 6 && deps.kas) { const f = deps.kas.forecast(); if (f && f.short) { note(`Tomorrow's bills: about ${fmt(f.take)}. You have ${fmt(state.money)}: ${fmt(-f.after)} short.`, true); if (deps.toast) deps.toast('MORGEN REKENINGEN', `Maandag the bank takes about ${fmt(f.take)} for the week's bills${f.owe ? ' and the open ones' : ''}. You have ${fmt(state.money)}: <b>${fmt(-f.after)} short</b>. Sell today, or the Naknikim go unpaid. <i>(My Wilders on the PC)</i>`, 6); } } // Zondag: a warning while there is still a day to sell
    if ((d - 1) % 7 !== 0 || weekOf(d) <= (b.week || 0)) return;
    const wk = weekOf(d) - 1; b.week = weekOf(d);
    const list = items(), sum = total(list); b.fuel = 0; b.kg = 0; b.park = [];
    if (d - b.from < 7) { // the first (part) week: Pa paid it
      b.last = { week: wk, total: sum, items: list, paid: 'pa' };
      if (deps.toast) deps.toast('WEEKREKENINGEN', `Your first week of bills (${fmt(sum)}) is on Pa. "Freddy's Rule Number One: a king pays the first round. From now on the gemeente writes to you, jongen. Do not be a Frayer." Every Maandag: erfpacht, lonen, brandstof. <i>(Rekeningen on the PC)</i>`, 6);
      if (deps.tip) deps.tip('bills'); if (deps.save) deps.save(); return;
    }
    if (!sum) return;
    if (state.money >= sum) {
      deps.addMoney(-sum, null, { p: 'rekening', items: list.map((x) => ({ label: `${x.label} · week ${wk}`, amt: x.amt })) }); b.last = { week: wk, total: sum, items: list, paid: true }; note(`Weekrekeningen week ${wk}: −${fmt(sum)}, paid.`);
      const wl = deps.kas ? deps.kas.weekLine(wk, sum) : ''; if (wl) note(wl);
      if (deps.toast) deps.toast('WEEKREKENINGEN BETAALD', `${list.map((x) => `${x.label} ${fmt(x.amt)}`).join(' · ')}. Total −${fmt(sum)}.${wl ? `<br>${wl} Balance now ${fmt(state.money)}.` : ''}`, 6);
    } else {
      b.debt.push({ week: wk, total: sum, items: list, late: false }); b.last = { week: wk, total: sum, items: list, paid: false }; note(`Weekrekeningen week ${wk}: ${fmt(sum)} not paid, short on Wilders. The bank takes it the first morning you have it.`, true);
      sulk();
      if (deps.toast) deps.toast('AANMANING', `Not enough Wilders for this week's bills (${fmt(sum)}). The bank takes them the first morning your Wilders cover it (or pay on the PC, Rekeningen), but the Naknikim want their pay and the gemeente adds 10% if it's still open next Maandag.`, 6);
      if (deps.tip) deps.tip('aanmaning');
    }
    if (deps.save) deps.save();
  }
  function note(t, bad) { const r = econ.ensure().report; if (r) (r.bills = r.bills || []).push({ t, bad: !!bad }); } // a line on today's Dagrapport (js/economy.js reportHTML)
  function sulk() { if (!deps.crew) return; for (const m of deps.crew.ensure()) m.mood = Math.max(0, (m.mood | 0) - 25); }
  function payDebt(el, auto) { // auto: the morning collection in onDay
    const b = ensure(), sum = debtSum(); if (!sum) return true;
    if (state.money < sum) { if (deps.toast) deps.toast('REKENINGEN', `You need ${fmt(sum)} to clear the open bills.`, 2.5); return false; }
    const wks = b.debt.map((x) => x.week).join(', ');
    deps.addMoney(-sum, el, { p: 'rekening', items: b.debt.map((x) => ({ label: `Open bills week ${x.week}${x.late ? ' + 10% incasso' : ''}`, amt: x.total })) }); b.debt = []; if (b.last && b.last.paid === false) b.last.paid = true;
    if (deps.crew) for (const m of deps.crew.ensure()) m.mood = Math.min(100, (m.mood | 0) + 15);
    if (auto) note(`Open bills (week ${wks}) collected: −${fmt(sum)}.`);
    if (deps.toast) deps.toast('REKENINGEN BETAALD', `${auto ? `The bank collected the open bills (week ${wks}): ` : ''}−${fmt(sum)}. The gemeente is quiet again and the Naknikim count their money twice.`, auto ? 5 : 3.5);
    if (deps.save) deps.save(); return true;
  }
  const drove = () => { ensure().fuel++; };
  const parkFine = (amt, label) => { ensure().park.push({ amt, label: label || '' }); if (deps.save) deps.save(); };
  const owing = () => debtSum();
  const nextMonday = () => { const d = day(); return d + ((8 - (d % 7)) % 7 || 7); };

  // ---- the PC tab
  function html() {
    const b = ensure(), now = items(), sum = total(now), owe = debtSum();
    const on = !!(deps.eligible && deps.eligible());
    const row = (x) => `<tr><td><b>${x.label}</b><br><small>${x.note}</small></td><td style="text-align:right">${fmt(x.amt)}</td></tr>`;
    let h = `<div class="well"><b>Weekrekeningen</b> · paid every <b>Maandag</b> morning from your Wilders. ${on ? `Next: <b>day ${nextMonday()}</b>${deps.dayName ? ` (${deps.dayName(nextMonday())})` : ''}.` : 'They start once the mixing table is running.'}${rentMult() < 1 ? ` <small>Starter discount on rent: ${Math.round((1 - rentMult()) * 100)}% while you're a ${rentMult() < 0.7 ? 'Hulpje' : 'Mengmeester'}.</small>` : ''}</div>`;
    if (deps.kas) h += deps.kas.billsHTML(); // the balance, what Maandag leaves of it, and last week against its income
    if (owe) h += `<div class="well" style="margin-top:8px;background:#fff0f0"><b style="color:#a00">Open: ${fmt(owe)}</b> ${b.debt.map((d) => `(week ${d.week}${d.late ? ', +10% incasso' : ''})`).join(' ')}. <small>Unpaid Naknikim are grumpy and nap at the table.</small> <button class="b95" data-billpay="1">Pay ${fmt(owe)}</button></div>`;
    h += `<table class="list" style="margin-top:8px"><tr><th>This week so far</th><th style="text-align:right">Bill</th></tr>${now.map(row).join('') || '<tr><td colspan="2"><small>Nothing yet.</small></td></tr>'}<tr><td><b>Total on Maandag</b></td><td style="text-align:right"><b>${fmt(sum)}</b></td></tr></table>`;
    if (b.last) h += `<div class="well" style="margin-top:8px"><small>Last week (${b.last.week}): ${fmt(b.last.total)} · ${b.last.paid === 'pa' ? 'paid by Pa' : b.last.paid ? 'paid' : '<b style="color:#a00">not paid</b>'}</small></div>`;
    const tier = deps.garage ? deps.garage.ensure().tier : 'blauw';
    h += `<div class="well" style="margin-top:8px"><small><b>How it adds up:</b> erfpacht ${fmt(RENT.loods)} on the loods (+${fmt(RENT.hal)} De Hal, +${fmt(RENT.tent)} De Overkapping), ${fmt(RENT.pand)} a pand, ${fmt(JOINT_WEEK.lampas)} a joint (${fmt(JOINT_WEEK.nosh)} on Hipsterheuvel, ${fmt(JOINT_WEEK.abd)} in the docks), W ${KG_COST.toLocaleString('nl-NL', { minimumFractionDigits: 2 })} a kg mixed, Naknikim ${fmt(WAGE_DAY)} a day each, diesel ${fmt(FUEL[tier] || 25)} a drive in your van. Van insurance is at Garage Mo.</small></div>`;
    return h;
  }
  function bind(body, rerender) { body.querySelectorAll('[data-billpay]').forEach((x) => x.onclick = () => { payDebt(x); rerender(); }); }
  const setIns = (on) => { ensure().ins = !!on; if (deps.save) deps.save(); };
  return { ensure, items, onDay, payDebt, drove, parkFine, owing, html, bind, setIns, insured: () => ensure().ins, weekOf, WAGE_DAY, FUEL, RENT };
}
