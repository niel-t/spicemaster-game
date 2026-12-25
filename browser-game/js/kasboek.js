// Kasboek (2026-12-25, Tristan: "make the economy with Wilders stick more with bills and the bank overview").
// Before this the Wilders, the Maandag bills and the bank tab were three stories: the bank tab only showed the balance,
// the Rekeningen tab only the bills, and the Overzicht Geld list was forgotten on every reload. Now every Wilder in or
// out is booked on the Kaasbank statement with a post (sales, spices, wages, bills, fines...), saved with the game:
//   My Wilders (PC):  this week in and out per post, last week's result with the bills in it, what Maandag will take
//                     and what is left after, and the statement with the balance after every line.
//   Rekeningen:       the same Maandag forecast against the balance, and last week's bills as a share of the income.
//   Overzicht Geld:   the statement (it used to be a list that only lived this session).
//   Maandag:          the bills are booked line by line (Erfpacht, Lonen, ...), and the toast says how the week went.
// Every module books under its own posts (main.js mny(in, out)); a caller can name a post itself: addMoney(n, el, 'boete'),
// or the post and the line: addMoney(n, el, 'verkoop|Deliveries to clients').
// state.kas = { rows: [{ d, n, p, w, b }], days: { [day]: { [post]: [in, out] } } }
//   rows: newest first, the last ROWS lines; w = what (the button, the toast, the PC program); b = the balance after
//   days: the totals per post for the last KEEP_DAYS days (the weeks are counted from them)

export const POSTS = {
  verkoop: 'Sales to clients', handel: 'Groothandel, Werkplaats, Potjes', buit: 'Raids, jobs and rewards',
  inkoop: 'Spices (Kruidenbeurs)', loods: 'Loods, machines, Panden', personeel: 'Naknikim and the agency',
  rekening: 'Weekrekeningen', boete: 'Fines, CJIB, tax', bende: 'Gangs and bribes', auto: 'Van, garage, travel',
  wapens: 'Weapons and gear', woning: 'Home and furniture', uit: 'Shops, food, going out', naam: 'Naam maken',
  lening: "Nabil's loan", overig: 'Other',
};
const ROWS = 160, KEEP_DAYS = 63, MERGE_MS = 60000;
const WD = ['Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za', 'Zo']; // day 1 is a Maandag (js/kaasweer.js)
const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const sgn = (n) => (n >= 0 ? '+' : '−') + fmt(Math.abs(n));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const strip = (h) => String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
export const weekOf = (d) => Math.floor((Math.max(1, d) - 1) / 7) + 1; // as js/bills.js
const POS = 'color:#1a8a2a;font-weight:600', NEG = 'color:#c0301a;font-weight:600';

// deps: state, day(), guess() -> a why when nothing else says it, bills() -> js/bills.js (or null)
export function createKasboek(deps) {
  const { state } = deps;
  let lastToast = null; // { title, t }: a Wilders change right after a toast is usually what the toast is about
  const live = new WeakMap(); // row -> performance.now() of its last change, for merging (not saved)
  function ensure() {
    const k = state.kas && typeof state.kas === 'object' ? state.kas : (state.kas = {});
    if (!Array.isArray(k.rows)) k.rows = []; if (!k.days || typeof k.days !== 'object') k.days = {};
    return k;
  }
  const day = () => (deps.day ? deps.day() : 1) || 1;
  const postOf = (p) => (POSTS[p] ? p : 'overig');

  // book a change that already happened to state.money (bal: the balance after this line, when it isn't state.money)
  function add(n, post, why, bal) {
    n = Math.round(n); if (!n || !isFinite(n)) return;
    if (typeof post === 'string' && post.includes('|')) { const [p0, w0] = post.split('|'); post = p0; why = why || w0; } // 'post|what': a caller names the line too
    const k = ensure(), d = day(), p = postOf(post), t = performance.now();
    if (!why && lastToast && t - lastToast.t < 700) why = lastToast.title;
    why = strip(why).slice(0, 56);
    const D = k.days[d] || (k.days[d] = {}), tot = D[p] || (D[p] = [0, 0]); tot[n >= 0 ? 0 : 1] += Math.abs(n);
    const L = k.rows[0];
    if (L && L.d === d && L.p === p && L.w && L.w === why && Math.sign(L.n) === Math.sign(n) && t - (live.get(L) || -1e9) < MERGE_MS) { L.n += n; L.k = (L.k || 1) + 1; L.b = bal ?? state.money; live.set(L, t); }
    else {
      const r = { d, n, p, w: why || '', b: Math.round(bal ?? state.money) }; k.rows.unshift(r); live.set(r, t); if (k.rows.length > ROWS) k.rows.length = ROWS;
      if (!why) setTimeout(() => { if (r.w) return; r.w = lastToast && lastToast.t >= t - 50 ? lastToast.title : (deps.guess ? strip(deps.guess()) : ''); }, 700);
    }
    for (const x of Object.keys(k.days)) if (+x < d - KEEP_DAYS) delete k.days[x];
  }
  function noteToast(title) {
    lastToast = { title: strip(title).slice(0, 56), t: performance.now() };
    const r = ensure().rows[0]; if (r && !r.w && performance.now() - (live.get(r) || 0) < 700) r.w = lastToast.title;
  }

  // the totals of a set of days: { in, out, posts: { p: [in, out] } }
  function sum(from, to, skip) {
    const k = ensure(), o = { in: 0, out: 0, posts: {} };
    for (let d = from; d <= to; d++) { const D = k.days[d]; if (!D) continue; for (const p in D) { if (skip && skip.includes(p)) continue; const a = o.posts[p] || (o.posts[p] = [0, 0]); a[0] += D[p][0]; a[1] += D[p][1]; o.in += D[p][0]; o.out += D[p][1]; } }
    return o;
  }
  const weekDays = (w) => [(w - 1) * 7 + 1, w * 7];
  // a market week: its trade (the bills it was charged on the next Maandag go with it, not with the week they were paid in)
  function week(w) {
    const [a, b] = weekDays(w), o = sum(a, b, ['rekening']), B = deps.bills && deps.bills(), bs = B ? B.ensure() : null;
    let bill = 0, billState = null;
    if (bs && bs.last && bs.last.week === w) { billState = bs.last.paid; bill = bs.last.paid === 'pa' ? 0 : bs.last.total; }
    else if (bs && w === weekOf(day()) && B) { bill = B.items().reduce((x, i) => x + i.amt, 0); billState = 'due'; }
    if (bs) { const open = bs.debt.find((x) => x.week === w); if (open) { bill = open.total; billState = false; } }
    return { ...o, bill, billState, net: o.in - o.out - bill, days: [a, b] };
  }
  const startDay = () => { const k = ensure(), ds = Object.keys(k.days).map(Number); return ds.length ? Math.min(...ds) : day(); };

  // ---- what Maandag will take, against the balance
  function forecast() {
    const B = deps.bills && deps.bills(); if (!B || !B.ensure().from) return null;
    const due = B.items().reduce((a, x) => a + x.amt, 0), owe = B.owing(), d = day(), next = d + ((8 - (d % 7)) % 7 || 7);
    const firstWeek = next - B.ensure().from < 7; // Pa pays the first (part) week
    const take = (firstWeek ? 0 : due) + owe, after = state.money - take;
    return { due, owe, next, take, after, short: after < 0, firstWeek, inDays: next - d };
  }
  function forecastHTML(small) {
    const f = forecast(); if (!f) return '';
    const when = f.inDays === 1 ? 'tomorrow (Maandag)' : `Maandag, day ${f.next} (in ${f.inDays} days)`;
    const head = f.firstWeek ? `Bills ${when}: ${fmt(f.due)}, <b>on Pa</b> this first week` : `Bills ${when}: <b>${fmt(f.due)}</b> so far this week`;
    const owe = f.owe ? ` + <b style="${NEG}">${fmt(f.owe)} still open</b>` : '';
    const after = f.short ? `<b style="${NEG}">You are ${fmt(-f.after)} short.</b> The bank takes it the first morning your Wilders cover it; the Naknikim want their pay and the gemeente adds 10% after a week.` : `After the bills: <b style="${POS}">${fmt(f.after)}</b> left.`;
    return `<div class="well" style="margin-top:8px;${f.short ? 'background:#fff0f0;border-color:#e0a0a0' : ''}">${head}${owe}. Balance now <b data-bal>${fmt(state.money)}</b>. ${after}${small ? '' : ' <small>(the bill grows with every drive, kilo mixed and Naknik day until then)</small>'}</div>`;
  }

  // ---- a week as a table: one row per post, in and out
  function weekTable(W, title) {
    const ps = Object.keys(POSTS).filter((p) => W.posts[p] && (W.posts[p][0] || W.posts[p][1]));
    const cell = (v, neg) => (v ? `<span style="${neg ? NEG : POS}">${neg ? '−' : '+'}${fmt(v)}</span>` : '');
    let h = `<table class="list" style="margin-top:6px"><tr><th>${title}</th><th style="text-align:right">In</th><th style="text-align:right">Out</th></tr>`;
    h += ps.map((p) => `<tr><td>${POSTS[p]}</td><td style="text-align:right">${cell(W.posts[p][0])}</td><td style="text-align:right">${cell(W.posts[p][1], true)}</td></tr>`).join('') || '<tr><td colspan="3"><small>No Wilders moved yet.</small></td></tr>';
    if (W.billState !== null) {
      const lbl = W.billState === 'pa' ? 'paid by Pa' : W.billState === 'due' ? 'due on Maandag, so far' : W.billState === false ? '<b style="color:#a00">not paid yet</b>' : 'paid on Maandag';
      h += `<tr><td>Weekrekeningen <small>(${lbl})</small></td><td></td><td style="text-align:right">${W.bill ? cell(W.bill, true) : '<small>W 0</small>'}</td></tr>`;
    }
    const share = W.in > 0 && W.bill ? ` <small>· bills ${Math.round(W.bill / W.in * 100)}% of the income</small>` : '';
    h += `<tr><td><b>Result</b>${share}</td><td style="text-align:right"><b>${fmt(W.in)}</b></td><td style="text-align:right"><b>${fmt(W.out + W.bill)}</b></td></tr>`;
    h += `<tr><td colspan="3" style="text-align:right">Net: <b style="${W.net >= 0 ? POS : NEG}">${sgn(W.net)}</b></td></tr></table>`;
    return h;
  }

  function rowsHTML(n) {
    const rows = ensure().rows.filter((r) => r.n).slice(0, n);
    return `<table class="list" style="margin-top:6px"><tr><th>Day</th><th>What</th><th style="text-align:right">Wilders</th><th style="text-align:right">Balance</th></tr>${rows.map((r) => `<tr><td>${WD[(r.d - 1) % 7]} ${r.d}</td><td>${esc(r.w || POSTS[r.p])}${r.k > 1 ? ` <small>(${r.k}×)</small>` : ''}<br><small>${POSTS[r.p] || ''}</small></td><td style="text-align:right;${r.n >= 0 ? POS : NEG}">${sgn(r.n)}</td><td style="text-align:right"><small>${fmt(r.b)}</small></td></tr>`).join('') || '<tr><td colspan="4"><small>Nothing booked yet.</small></td></tr>'}</table>`;
  }

  // the Kaasbank statement on the My Wilders tab, in parts for its sub-tabs (js/pcnav.js)
  function weeksHTML() {
    const d = day(), w = weekOf(d), cur = week(w), since = startDay();
    let h = `<div class="well" data-nav="This week"><b>Kaasbank · this week</b> (week ${w}, day ${weekDays(w)[0]}-${weekDays(w)[1]})${weekTable(cur, 'Post')}</div>`;
    if (w > 1 && weekDays(w - 1)[1] >= since) h += `<div class="well" style="margin-top:8px" data-nav="Last week"><b>Last week</b> (week ${w - 1})${weekTable(week(w - 1), 'Post')}</div>`;
    return h;
  }
  function afschriftHTML() { const since = startDay(); return `<div class="well"><b>Afschrift</b> · the latest lines, newest first${rowsHTML(40)}${since > 1 ? `<small>The statement runs from day ${since}.</small>` : ''}</div>`; }
  // one well for the first tab: this week in a line, with a button to the details
  function summaryHTML() {
    const d = day(), cur = week(weekOf(d));
    return `<div class="well" style="margin-top:8px"><b>This week</b>: <span style="${POS}">+${fmt(cur.in)}</span> in · <span style="${NEG}">−${fmt(cur.out)}</span> out${cur.bill ? ` · bills so far <span style="${NEG}">−${fmt(cur.bill)}</span>` : ''} · net <b style="${cur.net >= 0 ? POS : NEG}">${sgn(cur.net)}</b> <button class="b95" data-sub-go="week">Per post</button> <button class="b95" data-sub-go="afschrift">Afschrift</button></div>`;
  }
  const bankHTML = () => forecastHTML() + weeksHTML() + afschriftHTML();
  // the Overzicht Geld tab
  function geldHTML() {
    const d = day(), cur = week(weekOf(d)), f = forecast();
    let h = `<div class="well"><b>${fmt(state.money)}</b> in the Kaasbank. This week: <span style="${POS}">+${fmt(cur.in)}</span> in, <span style="${NEG}">−${fmt(cur.out)}</span> out${f ? `; Maandag's bills ${f.firstWeek ? `are on Pa (${fmt(f.due)})` : `about ${fmt(f.due + f.owe)}, ${f.short ? `<b style="${NEG}">${fmt(-f.after)} short</b>` : `${fmt(f.after)} left after`}`}` : ''}. <small>The full statement: My Wilders on the PC.</small></div>`;
    return h + rowsHTML(60);
  }
  // one line for the Rekeningen tab: last week's bills against last week's income
  function billsHTML() {
    const w = weekOf(day()) - 1; if (w < 1) return forecastHTML(true);
    const W = week(w);
    const ratio = W.in > 0 && W.bill ? `${Math.round(W.bill / W.in * 100)}% of the ${fmt(W.in)} that came in` : W.in > 0 ? 'nothing to pay' : 'no income booked';
    return forecastHTML(true) + `<div class="well" style="margin-top:8px"><small><b>Week ${w} in the Kaasbank:</b> +${fmt(W.in)} in, −${fmt(W.out)} spent, bills ${fmt(W.bill)} (${ratio}). Net <b style="${W.net >= 0 ? POS : NEG}">${sgn(W.net)}</b>. Per post: My Wilders.</small></div>`;
  }
  // a line for the Maandag toast and the Dagrapport: how the week went
  function weekLine(w, bill) {
    const W = sum(...weekDays(w), ['rekening']), net = W.in - W.out - bill;
    return `Week ${w}: +${fmt(W.in)} in, −${fmt(W.out)} spent${bill ? `, bills −${fmt(bill)}${W.in > 0 ? ` (${Math.round(bill / W.in * 100)}% of the income)` : ''}` : ''}. Net ${sgn(net)}.`;
  }
  const dayTotals = (d) => sum(d, d);

  return { ensure, add, noteToast, week, sum, forecast, forecastHTML, bankHTML, weeksHTML, afschriftHTML, summaryHTML, geldHTML, billsHTML, weekLine, dayTotals, rows: () => ensure().rows, POSTS };
}
