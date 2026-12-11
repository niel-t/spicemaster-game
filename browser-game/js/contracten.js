// Aanbestedingen (T3 option L, 2026-12-10): big rank-tiered supply contracts ("tenders") and Uitzendbureau temps.
// The dead stretches (T3 proposal): from Mengmeester on, money piled up while rep crawled, because a 5-Naknik cap or a
// saturated client list capped the kilos. A tender is a deadline and a payday: thousands of kilos of one blend in a week
// or two, delivered from blend stock before the regular clients (economy.js deliver(), the 'pre' hook), paid per kilo
// (so the sales rep comes as usual) plus a rep bonus for a full delivery; a short delivery costs the buurt's trust.
// One at a time, a new offer about every TENDER.every market days, offered for TENDER.wait days.
// Temps: the Uitzendbureau lends up to TENDER.temp.max uitzendkrachten past the rank cap, for a fee and a day wage,
// gone after TENDER.temp.days market days. They mix like any Naknik (average stats) and wear a hi-vis shirt.
// state.tender = { next, offer: { ...deal, until }, active: { ...deal, from, due, done, paid, mode, log: [{ d, kg, pay }] }, hist: [{ d, id, name, kg, done, ok }] }
// Temps live in state.crew like the others, with temp: { until } (main.js keeps them last, on their own spots).

const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const nf = (n) => Math.round(n).toLocaleString('nl-NL');
const stars = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

// ---- the tuning, in one place (the T3 proposal's numbers). kg and W are real kilos and Wilders (not x K / x M).
export const TENDER = {
  every: 15, wait: 3, first: 2, // market days between offers (15, was 10: with S and M stacked, every 10 days brought Kruidenbaron ~d75 for P4; T3 combined replay), days an offer stays open, days to the first offer once a rank opens them
  failGap: 14, // a failed tender: days before the next offer
  shortTrust: 20, // buurt trust lost when nothing was delivered (scaled by the share short)
  doneTrust: 5, // buurt trust gained by a full delivery
  tiers: [ // by rank index: 0 Hulpje gets none, 1 Mengmeester, 2 Kruidenhandelaar, 3+ Kruidenbaron and Spice Master
    [],
    [
      { id: 'kermis', name: 'Kermis Kaasland', who: 'Kermisbaas Toon', buurt: 'kade', blend: 'kip', kg: 1800, days: 7, minQ: 1, per: 30, bonus: 450, text: 'Forty shoarma stands on the Kermis, one week, all of them on your Kip.' }, // tier 1 kg -40% (playtest 2026-12-11 T4): 3.000 / 2.500 kg was 429 / 417 kg a night against a Mengmeester crew's spare of -460 to +105 kg (+200-240 with 2 temps), so it never fit; now 257 / 250
      { id: 'braderie', name: 'Braderie Kipkruidenkade', who: 'Winkeliersvereniging', buurt: 'kade', blend: 'kip', kg: 1500, days: 6, minQ: 1, per: 31, bonus: 400, text: 'The whole quay grills for six days. They want the boy of Freddy Sr.' },
    ],
    [
      { id: 'kazerne', name: 'Defensie catering, Kazerne Kaaswijk', who: 'Majoor Van Dalen', buurt: 'vettenburg', blend: 'kip', kg: 8000, days: 14, minQ: 2, per: 30, bonus: 1100, text: 'Two thousand soldiers on exercise eat shoarma twice a day. Standaard or better, no excuses.' },
      { id: 'klm', name: 'KLM inflight catering', who: 'Inkoper Schiphol-Kaas', buurt: 'vettenburg', blend: 'lams', kg: 8000, days: 14, minQ: 2, per: 33, bonus: 1100, text: 'A lamb wrap on every flight to the sun. The trays are counted to the gram.' },
      { id: 'kaaspop', name: 'Festival Kaaspop', who: 'Producer Floor', buurt: 'vettenburg', blend: 'kip', kg: 6000, days: 10, minQ: 2, per: 31, bonus: 900, text: 'Three stages, ninety food trucks, ten days. All of them on one Kip.' },
    ],
    [
      { id: 'ns', name: 'NS stationsrestauraties', who: 'Category manager Ingrid', buurt: 'dokken', blend: 'kebab', kg: 15000, days: 21, minQ: 3, per: 45, bonus: 1500, text: 'Every station kiosk in Kaasland sells a kebab broodje. Three weeks to fill the pipeline.' },
      { id: 'ziekenhuis', name: 'Ziekenhuizen Kaasland (keukens)', who: 'Diëtist Marloes', buurt: 'hipster', blend: 'groen', kg: 12000, days: 18, minQ: 3, per: 55, bonus: 1500, text: 'Healthy and green, says the board. Your Groene Shoarma, for every hospital kitchen.' },
    ],
  ],
  temp: { fee: 6900, day: 600, days: 7, max: 2 },
  tempNames: ['Invaller Joop', 'Invaller Kees', 'Invaller Truus', 'Invaller Sjors', 'Invaller Mien', 'Invaller Dirk', 'Invaller Fenna', 'Invaller Bas'],
};
const MODES = { schema: ['On schedule', 'the kilos still to go, spread over the days left, before the clients'], voorrang: ['Tender first', 'everything it still needs, before the clients (they may go short)'], rest: ['Clients first', 'what the clients leave'] };
const TEMP_LOOK = { skin: 0xd8a07a, hair: 0x1d1510, hs: 'normal', hat: 'ballcap', hatC: 0xffd000, shirt: 0xff8a00, body: 'normal', scale: 0.66 }; // hi-vis: you can see who is only here for the week

// deps: state, econ, rank(), addMoney(n, el), addRep(n), toast(t, txt, s), save(), buurt(id, d, why), blendName(id), canHire(), onTemp(entry), dropTemps(), open(tab)
export function createContracten(deps) {
  const { state, econ } = deps;
  const day = () => econ.ensure().day;
  const hashDay = (d) => { let h = 2166136261 ^ (d * 7919); h = Math.imul(h ^ (h >>> 13), 16777619); return (h >>> 0) / 4294967296; };
  const bName = (id) => (econ.BLENDS.find((b) => b.id === id) || { name: id }).name;
  function S() {
    const t = state.tender && typeof state.tender === 'object' ? state.tender : (state.tender = {});
    if (!Array.isArray(t.hist)) t.hist = [];
    return t;
  }
  const tierOf = (r = deps.rank()) => TENDER.tiers[Math.min(r, TENDER.tiers.length - 1)] || [];
  const open = (x) => { const b = econ.BLENDS.find((y) => y.id === x.blend); return !!b && econ.blendOpen(b); };
  function roll(d) { // a deal from this rank's tier, seeded by the day so a reload offers the same; not the last one again
    const list = tierOf().filter(open), last = S().hist[0]; if (!list.length) return null;
    const pool = list.length > 1 && last ? list.filter((x) => x.id !== last.id) : list, x = pool[Math.floor(hashDay(d) * pool.length) % pool.length];
    return { ...x, tier: Math.min(deps.rank(), TENDER.tiers.length - 1), until: d + TENDER.wait - 1 };
  }
  function tick(d = day()) { // offers come and go; called each market day and when the program opens
    const t = S(); if (deps.rank() < 1 || state.step !== 'free') return;
    if (t.next == null) t.next = d + TENDER.first;
    if (t.offer && d > t.offer.until) { t.offer = null; t.next = d + TENDER.every - TENDER.wait; }
    if (!t.offer && !t.active && d >= t.next) { t.offer = roll(d); if (t.offer && deps.toast) deps.toast('AANBESTEDING', `<b>${t.offer.name}</b> wants ${nf(t.offer.kg)} kg ${bName(t.offer.blend)} in ${t.offer.days} market days (+${nf(t.offer.bonus)} rep on a full delivery). Accept or decline under <b>Aanbestedingen</b> on the PC.`, 6); }
  }
  const daysLeft = (a, d = day()) => Math.max(1, a.due - d); // delivery nights left, tonight included
  const quota = (a, d = day()) => Math.ceil(Math.max(0, a.kg - a.done) / daysLeft(a, d));
  const takeToday = (a) => (a.mode === 'voorrang' ? a.kg - a.done : quota(a));
  function accept(mode) {
    const t = S(), o = t.offer; if (!o || t.active) return false;
    const d = day(); t.active = { ...o, from: d, due: d + o.days, done: 0, paid: 0, mode: MODES[mode] ? mode : 'schema', log: [] }; delete t.active.until; t.offer = null;
    if (deps.toast) deps.toast('TENDER SIGNED', `${o.name}: ${nf(o.kg)} kg ${bName(o.blend)} by market day ${d + o.days - 1}. The first kilos go out tonight, before your clients.`, 4.5);
    if (deps.save) deps.save(); return true;
  }
  function decline() { const t = S(); if (!t.offer) return; t.hist.unshift({ d: day(), id: t.offer.id, name: t.offer.name, kg: t.offer.kg, done: 0, no: true }); t.hist.length = Math.min(t.hist.length, 8); t.offer = null; t.next = day() + TENDER.every; if (deps.save) deps.save(); }
  function setMode(m) { const a = S().active; if (a && MODES[m]) { a.mode = m; if (deps.save) deps.save(); } }
  // economy.js deliver(): 'pre' before the clients take their orders, 'post' after them. Pushes Dagrapport rows, returns the pay.
  function deliver(phase, rows) {
    const t = S(), a = t.active; if (!a) return 0;
    const e = econ.ensure(), d = e.day; let pay = 0;
    if ((phase === 'pre') !== (a.mode === 'rest')) {
      const have = econ.blendOf(a.blend), want = Math.max(0, takeToday(a)), q = Math.round(have.q || 0);
      const kg = q < a.minQ ? 0 : Math.min(want, Math.floor(have.kg || 0));
      if (kg > 0) { have.kg -= kg; if (have.kg <= 0) delete e.blends[a.blend]; else e.blends[a.blend] = have; pay = Math.round(kg * a.per); a.done += kg; a.paid += pay; }
      a.log.push({ d, kg, pay }); if (a.log.length > 21) a.log.shift();
      const note = q < a.minQ && have.kg >= 1 ? `REFUSED: your ${bName(a.blend)} is ${stars(q)}, they want ${stars(a.minQ)} or better` : kg < want ? `short ${nf(want - kg)} kg today` : 'on schedule';
      rows.push({ name: `TENDER ${a.name}`, want: `${nf(want)} kg ${bName(a.blend)}`, kg, q: have.q || 0, note: `${note} · ${nf(a.done)} / ${nf(a.kg)} kg${a.mode === 'rest' ? ' (after the clients)' : ' (before the clients)'}`, pay });
    }
    if (phase !== 'post') return pay;
    if (a.done >= a.kg) finish(true, rows);
    else if (d >= a.due - 1) finish(false, rows);
    return pay;
  }
  function finish(ok, rows) {
    const t = S(), a = t.active, d = day(); t.active = null;
    t.hist.unshift({ d, id: a.id, name: a.name, kg: a.kg, done: a.done, paid: a.paid, ok }); t.hist.length = Math.min(t.hist.length, 8);
    if (ok) {
      if (deps.addRep) deps.addRep(a.bonus); if (deps.buurt) deps.buurt(a.buurt, TENDER.doneTrust, `${a.name} delivered in full`);
      t.next = d + 1 + TENDER.every;
      rows.push({ name: `TENDER ${a.name}`, note: `<b>DELIVERED IN FULL: +${nf(a.bonus)} rep bonus</b> (${fmt(a.paid)} paid in all)`, pay: 0 });
      if (deps.toast) setTimeout(() => deps.toast('TENDER DELIVERED', `${a.who}: "${nf(a.kg)} kilo, on the dot." <b>+${nf(a.bonus)} rep</b> on top of ${fmt(a.paid)}.`, 5), 5600); // after the market-day toast
    } else {
      const share = 1 - a.done / a.kg, hit = Math.round(TENDER.shortTrust * share);
      if (deps.buurt && hit) deps.buurt(a.buurt, -hit, `${a.name}: ${nf(a.kg - a.done)} kg short`);
      t.next = d + 1 + TENDER.failGap;
      rows.push({ name: `TENDER ${a.name}`, note: `<b style="color:#a00">DEADLINE MISSED: ${nf(a.kg - a.done)} kg short</b>, no bonus, the buurt talks (trust -${hit})`, pay: 0 });
      if (deps.toast) setTimeout(() => deps.toast('TENDER MISSED', `${a.who}: "${nf(a.done)} of ${nf(a.kg)} kilo? We'll remember." No bonus, and the buurt heard about it.`, 5), 5600);
    }
  }
  // economy.js wants(): the next delivery's kilos count as demand (capacity line, Willem's orders, "Wat nu?")
  const wantKg = () => { const a = S().active; return a ? { [a.blend]: quota(a) } : {}; };

  // ---- temps
  const crew = () => (Array.isArray(state.crew) ? state.crew : []).slice(0, state.naknik || 0);
  const temps = () => crew().filter((m) => m && m.temp).length;
  function hireTemp(el) {
    const T = TENDER.temp; if (temps() >= T.max || !deps.canHire() || state.money < T.fee) return false;
    const used = new Set(crew().map((m) => m.name)), name = TENDER.tempNames.find((n) => !used.has(n)) || 'Invaller';
    deps.addMoney(-T.fee, el);
    deps.onTemp({ name, skill: 3, tempo: 3, ethic: 3, quirk: 'Uitzendkracht', quirkText: `Only here until market day ${day() + T.days}.`, look: { ...TEMP_LOOK, skin: [0xe8b890, 0xc48a62, 0xf0c8a8, 0xa8744e][used.size % 4] }, mood: 70, away: null, temp: { until: day() + T.days } });
    return true;
  }
  function onDay(d) { // after the night: the temps' day wage, and the ones whose week is up go home
    tick(d);
    const T = TENDER.temp, here = crew().filter((m) => m && m.temp); if (!here.length) return;
    const wage = here.length * T.day; deps.addMoney(-wage);
    const gone = here.filter((m) => d >= m.temp.until), r = econ.ensure().report;
    if (r && Array.isArray(r.rows)) r.rows.push({ name: 'Uitzendbureau', note: `${here.length} temp${here.length > 1 ? 's' : ''} × ${fmt(T.day)} day wage: ${fmt(wage)}${gone.length ? `. ${gone.map((m) => m.name).join(' and ')} went home (week over)` : ''}`, pay: 0 });
    if (gone.length) { deps.dropTemps(); if (deps.toast) setTimeout(() => deps.toast('TEMPS GONE', `${gone.map((m) => m.name).join(' and ')} handed in the hi-vis: the week is over. Hire again at the Uitzendbureau.`, 4), 6000); }
  }
  function tempHTML() {
    const T = TENDER.temp, here = crew().filter((m) => m && m.temp), full = here.length >= T.max, d = day();
    return `<div class="well" style="margin:8px 0;background:#fff6e0"><b>Uitzendkrachten · temps for a week</b><br>The agency lends you up to <b>${T.max}</b> temps on top of your rank's cap: <b>${fmt(T.fee)}</b> each up front, <b>${fmt(T.day)}</b> a market day, gone after <b>${T.days}</b> market days. They mix like an average Naknik (about ${Math.round(econ.perNaknik())} kg a night) at a folding table by the shed door. For a tender, or a rush.
      ${here.length ? `<br>Here now: ${here.map((m) => `<b>${m.name}</b> (until day ${m.temp.until}, ${Math.max(0, m.temp.until - d)} market day${m.temp.until - d === 1 ? '' : 's'} left)`).join(', ')}` : ''}
      <br><button class="b95" data-temp style="min-height:34px" ${full || !deps.canHire() ? 'disabled' : `data-need="${T.fee}"${state.money < T.fee ? ' disabled' : ''}`}>${full ? `${T.max} temps already` : !deps.canHire() ? 'A mixing table first' : `Hire a temp · ${fmt(T.fee)}`}</button></div>`;
  }
  function tempBind(body, rerender) { const b = body.querySelector('[data-temp]'); if (b) b.onclick = () => { if (hireTemp(b)) rerender(); }; }

  // ---- the PC program
  const visible = () => deps.rank() >= 1 || !!S().active || S().hist.length > 0;
  function html() {
    tick(); const t = S(), d = day(), crewKg = econ.dayKg(), want = econ.wants();
    let h = `<div class="well" style="margin-bottom:8px"><b>Aanbestedingen</b> · market day <b>${d}</b><br><small>Big one-off supply contracts: thousands of kilos of one blend by a deadline. Paid per kilo as it goes out (sales rep as usual), plus a <b>rep bonus</b> for a full delivery. A short one costs the buurt's trust. One at a time; a new offer about every ${TENDER.every} market days.</small></div>`;
    if (deps.rank() < 1 && !t.active) h += '<div class="well">The big buyers only call a <b>Mengmeester</b>. Keep the clients happy.</div>';
    const o = t.offer, a = t.active;
    if (o) {
      const per = Math.ceil(o.kg / o.days), cl = want[o.blend] || 0, rep = Math.round(o.kg * o.per / 200) + o.bonus;
      h += `<div class="well" style="margin-bottom:8px;background:#fffbe6;border:2px solid #d9a21a"><b style="font-size:15px">${o.name}</b> <small>· ${o.who}</small><br><i>"${o.text}"</i>
        <table class="list" style="margin:6px 0"><tr><td>Wants</td><td><b>${nf(o.kg)} kg ${bName(o.blend)}</b>, ${stars(o.minQ)} or better</td></tr><tr><td>Deadline</td><td>${o.days} market days (about <b>${nf(per)} kg a night</b>)</td></tr><tr><td>Pays</td><td>${fmt(o.per)} a kg, ${fmt(o.kg * o.per)} in all</td></tr><tr><td>Reputation</td><td>about <b>${nf(rep)}</b> (${nf(Math.round(o.kg * o.per / 200))} from the sales, <b>+${nf(o.bonus)}</b> bonus for a full delivery)</td></tr></table>
        <small>Your crew mixes about <b>${nf(crewKg)} kg</b> a night (all blends); your clients want <b>${nf(cl)} kg ${bName(o.blend)}</b> a day. This tender needs ${nf(per)} kg a night on top${per + cl > crewKg ? `: <b style="color:#a00">${nf(per + cl - crewKg)} kg more than you mix</b>. Temps at the Uitzendbureau, more mixers on the Loods tab, or let some clients go short` : ': you can carry it'}. Open until market day ${o.until}.</small><br>
        <button class="b95" data-tacc="schema" style="min-height:38px;font-weight:bold">Accept (on schedule)</button> <button class="b95" data-tacc="voorrang" style="min-height:38px">Accept (tender first)</button> <button class="b95" data-tdec style="min-height:38px">Decline</button></div>`;
    }
    if (a) {
      const left = a.kg - a.done, dl = daysLeft(a, d), q = quota(a, d), pct = Math.round(a.done / a.kg * 100), cl = (want[a.blend] || 0) - q, shelf = Math.floor(econ.blendOf(a.blend).kg || 0), mixT = (econ.mixPlan(econ.mixers() || econ.helpKg() ? crewKg : 0).find(([b]) => b.id === a.blend) || [0, 0])[1], night = shelf + mixT, tk = takeToday(a), take = Math.min(tk, a.mode === 'rest' ? Math.max(0, night - cl) : night); // the tender takes its kilos after the night's mix (playtest 2026-12-11 T3): the morning shelf alone said 0 kg while 700+ went out
      h += `<div class="well" style="margin-bottom:8px;border:2px solid #3a8a2a"><b style="font-size:15px">${a.name}</b> <small>· ${a.who} · ${stars(a.minQ)} or better</small><br>
        <b>${nf(a.done)} / ${nf(a.kg)} kg ${bName(a.blend)}</b> · ${fmt(a.paid)} paid · <b>${dl}</b> delivery night${dl > 1 ? 's' : ''} left (last on market day ${a.due - 1})
        <div style="height:14px;margin:5px 0;background:#ddd;border:1px solid #888"><i style="display:block;height:100%;width:${pct}%;background:#3a8a2a"></i></div>
        Still to go: <b>${nf(left)} kg</b>, about <b>${nf(q)} kg a night</b>. On the shelf now: ${nf(shelf)} kg ${bName(a.blend)}; your clients want ${nf(Math.max(0, cl))} kg of it a day.<br>
        <b>Tonight</b> the tender takes ${a.mode === 'rest' ? 'what the clients leave' : `<b>${nf(tk)} kg</b> before the clients`} <small>(${MODES[a.mode][0].toLowerCase()}; the crew mixes about ${nf(mixT)} kg ${bName(a.blend)} tonight, so about ${nf(night)} kg is there)</small>${a.mode === 'rest' ? `: about <b>${nf(take)} kg</b>` : take < tk ? `, <b style="color:#b06000">but only about ${nf(take)} kg is there</b>` : night - tk < cl ? `, <b style="color:#b06000">so your clients go about ${nf(cl - Math.max(0, night - tk))} kg short</b>` : ''}.<br>
        <span>Who goes first: ${Object.entries(MODES).map(([k, [n, w]]) => `<button class="b95" data-tmode="${k}" style="min-height:34px;${a.mode === k ? 'font-weight:bold;border-style:inset' : ''}" title="${w}">${n}</button>`).join(' ')}</span><br><small>${MODES[a.mode][0]}: the tender gets ${MODES[a.mode][1]}.</small>
        ${a.log.length ? `<br><small>Deliveries: ${a.log.slice(-7).map((x) => `day ${x.d} ${nf(x.kg)} kg`).join(' · ')}</small>` : ''}</div>`;
    }
    if (!o && !a && deps.rank() >= 1) h += `<div class="well" style="margin-bottom:8px">No tender open. The next offer comes around market day <b>${Math.max(d, t.next || d)}</b>.</div>`;
    h += `<div class="well" style="margin-bottom:8px"><b>Temps</b> · ${temps()} of ${TENDER.temp.max} hired. More hands for a tender: <button class="b95" data-tgo="hire" style="min-height:34px">Naknik Uitzendbureau</button></div>`;
    if (t.hist.length) h += `<p><small>Earlier: ${t.hist.slice(0, 5).map((x) => `day ${x.d} ${x.name}: ${x.no ? 'declined' : x.ok ? `<b style="color:#070">delivered</b> (${nf(x.kg)} kg)` : `<b style="color:#a00">missed</b> (${nf(x.done)} / ${nf(x.kg)} kg)`}`).join(' · ')}</small></p>`;
    return h;
  }
  function bind(body, rerender) {
    body.querySelectorAll('[data-tacc]').forEach((b) => b.onclick = () => { if (accept(b.dataset.tacc)) rerender(); });
    body.querySelectorAll('[data-tdec]').forEach((b) => b.onclick = () => { decline(); rerender(); });
    body.querySelectorAll('[data-tmode]').forEach((b) => b.onclick = () => { setMode(b.dataset.tmode); rerender(); });
    body.querySelectorAll('[data-tgo]').forEach((b) => b.onclick = () => { if (deps.open) deps.open(b.dataset.tgo); });
  }
  // the Dagrapport's line (economy.js reportHTML)
  function reportHTML() {
    const t = S(), a = t.active, o = t.offer; if (!a && !o) return '';
    if (o) return `<div class="well" style="margin-bottom:8px;background:#fffbe6"><b>Tender offered:</b> ${o.name}, ${nf(o.kg)} kg ${bName(o.blend)} in ${o.days} market days (+${nf(o.bonus)} rep). Open until day ${o.until}: <button class="b95" data-tgo="tender">Aanbestedingen</button></div>`;
    const q = quota(a), dl = daysLeft(a);
    return `<div class="well" style="margin-bottom:8px;background:#f0fff0"><b>Tender ${a.name}:</b> ${nf(a.done)} / ${nf(a.kg)} kg ${bName(a.blend)}, ${dl} night${dl > 1 ? 's' : ''} left. Tonight it takes ${a.mode === 'rest' ? 'what the clients leave' : `<b>${nf(a.mode === 'voorrang' ? a.kg - a.done : q)} kg</b> before the clients`} (${MODES[a.mode][0].toLowerCase()}). <button class="b95" data-tgo="tender">Aanbestedingen</button></div>`;
  }
  function reportBind(body) { body.querySelectorAll('[data-tgo]').forEach((b) => b.onclick = () => { if (deps.open) deps.open(b.dataset.tgo); }); }
  // "Wat nu?" (pchelp.js todo): one line, only for an open offer or a tender falling behind
  function todo() {
    const t = S(), o = t.offer, a = t.active;
    if (o) return `A tender is open: ${o.name}, ${nf(o.kg)} kg ${bName(o.blend)} in ${o.days} days (+${nf(o.bonus)} rep). Accept or decline by day ${o.until}.`;
    if (a) { const need = quota(a), crewKg = econ.dayKg(); if (a.done + (econ.blendOf(a.blend).kg || 0) < a.kg && need > crewKg * 0.6) return `Tender ${a.name} is behind: ${nf(a.kg - a.done)} kg to go in ${daysLeft(a)} nights. Mix ${bName(a.blend)}, or hire temps.`; }
    return null;
  }
  return { TENDER, S, tick, accept, decline, setMode, deliver, wantKg, temps, hireTemp, onDay, tempHTML, tempBind, visible, html, bind, reportHTML, reportBind, todo };
}
