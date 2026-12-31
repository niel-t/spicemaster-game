// De Kroon van Kaasland (design 5-endgame.md, idea A, part 1): the seasons after De Gouden Molen. Oom Gerrit was pulled out of the
// river with a good lawyer, and sells what he knows to Kruidenkoning Kemal from Zaandam. A season is 28 days, up to six districts (De
// Zandwijk and, since 2026-12-27, Den Kaas once Eddy has a joint there), each with a share 0-100; above 50 it is Eddy's. Every Maandag Kemal pushes the weakest district Eddy still
// holds. Each night every share goes up with the orders Eddy filled there and down with Kemal's vans. The answers: a raid there, one
// of his trucks on the A10 (a kaping), a favour for a local (a gunst), or a week of lower prices. The second of a kind in one
// district in one week counts half, the third a quarter. After four weeks the count: 3 districts or more is the crown.
// The balance was worked out first (scratch season2.py): no answers loses, two a week wins about 2 in 3 of the first season with
// average deliveries and nearly always with good ones, three nearly always. Each crown makes Kemal's next season stronger.
// Losing never takes joints, money or weapons: the districts he holds pay 25% less and the Top 10 sticker bonus is off, for a season
// or until they are back above 50. While a season runs, Tegenzet makes no new moves (the gangs work for Kemal): one threat a week.
// Part 3: every crown brings the next challenger (js/kroonwie.js) with a rule of their own, and in the fourth week Oom Gerrit sells the
// address of their hall: a raid there (js/levels/kroonhallen.js) stops the push for good. k.who, k.extra (a returning one's second
// rule), k.tgt2 / tgtJoint2 (the twins), k.halt { district: nights }, k.hall 'open' | 'won'. A save without k.who plays Kemal.
// state.kroon = { start, phase: 'wait' | 'offer' | 'on', next, n, wins, crown, begin, ids, s: {}, tgt, tgtJoint, luck, stop, did: {}, acts, cut: {}, pen: { ids, until } | null, end, hist }
import { M } from './schaal.js';
import { registerSave } from './save.js';
import { wie, RULES, Cap, poss, vb, nextWho, hallOf } from './kroonwie.js';
registerSave('kroon');

export const KR = { days: 28, start: 60, back: 50, own: 50, need: 3, push: 3.2, side: 0.9, trade: 0.8, luck: [0.55, 1.45], raid: 14, retake: 7, kap: 10, kapStop: 2, gunst: 6, cut: 1, cutDays: 7, cutPay: 0.9, harder: 0.15, maxWins: 2, prize: 50000 * M, lostPay: 0.75, penDays: 35, free: 7, skip: 28,
  twin: 0.7, twinHalt: 1, fame: 7, fameGunst: 2, hallDay: 21, hall: 6, asks: [2, 3, 3, 4] }; // part 3. twin: each push of two; fame: the Zaterdag show; asks: answers a week the reminder asks for, by crowns won
export const HALF = [1, 0.5, 0.25];
// region: the map's key (js/kaasmap.js ACTS); group: the key accounts' (economy.js KEY_ACCOUNTS); rep: its buurten (js/buurtrep.js)
export const DIST = [
  { id: 'home', name: 'Kipkruidenkwartier', region: 'start', group: null, rep: ['kade', 'spekbuurt', 'kroketkade', 'uitjesbuurt'] },
  { id: 'kaas', name: 'Oude Kaaswijk', region: 'lampas', group: 'Oude Kaaswijk', rep: ['vettenburg'] },
  { id: 'hip', name: 'Hipsterheuvel', region: 'nosh', group: 'Hipsterheuvel', rep: ['hipster'] },
  { id: 'dok', name: 'De Duistere Dokken', region: 'abd', group: 'Dokken', rep: ['dokken'] },
  { id: 'zand', name: 'De Zandwijk', region: 'para', group: 'Zandwijk', rep: ['zandwijk'] },
  { id: 'haag', name: 'Den Kaas', region: 'haag', group: 'Den Kaas', rep: ['denkaas'] }, // (2026-12-27) the sixth. The crown stays at 3 (scratch season sums: 0 / 5 / 64 / 99% with 0-3 answers a week, as with five)
];
const BY = Object.fromEntries(DIST.map((d) => [d.id, d]));
const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const rng32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hashStr = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CSS = `#kroonCard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:58;box-sizing:border-box;width:min(560px,calc(100vw - 28px));max-height:calc(100vh - 28px);display:none;flex-direction:column;padding:16px 18px;border-radius:18px;color:#3a2000;font:400 14px/1.45 "Segoe UI",Tahoma,Arial,sans-serif;background:linear-gradient(180deg,#fffaf0,#fdeec8 50%,#f8dfa6 52%,#fdf0cf);box-shadow:0 0 0 2px #c8901c,0 14px 34px rgba(60,30,0,.5)}
#kroonCard .kr-k{font-size:11px;font-weight:700;letter-spacing:.06em;color:#8a5a08;text-transform:uppercase}#kroonCard .kr-t{font:700 22px "Segoe UI",Tahoma,Arial;color:#5a2e00}#kroonCard .kr-l{margin:8px 0 10px;overflow-y:auto;min-height:0}#kroonCard .kr-l p{margin:0 0 8px}
#kroonCard .kr-b{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}#kroonCard button{font:600 14px "Segoe UI",Tahoma,Arial;color:#3a2000;border:1px solid #b07a10;border-radius:10px;min-height:36px;padding:6px 16px;background:linear-gradient(180deg,#fff 0%,#fdf3dc 48%,#f3dfb0 52%,#fbf0d4 100%);cursor:pointer}
#kroonCard button.go{background:linear-gradient(180deg,#fff1c8,#ffd27a 22%,#f2b84b 49%,#df8d1c 51%,#eda43a 80%,#ffc865)}body.touch #kroonCard button{min-height:46px;padding:6px 20px}
.kr-row{display:grid;grid-template-columns:minmax(96px,150px) 1fr 30px;gap:8px;align-items:center;margin:3px 0;font-size:13px;line-height:1.2}.kr-row b{font-weight:700}.kr-row em{font-style:normal;font-weight:700;text-align:right}
.kr-bar{position:relative;height:12px;border-radius:6px;background:#6a2a78;overflow:hidden;box-shadow:inset 0 0 0 1px rgba(0,0,0,.3)}.kr-bar i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(180deg,#ffd76a,#e0951a)}.kr-bar u{position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;background:#fff;opacity:.9}
@media (max-height:480px){#kroonCard{padding:10px 14px;font-size:13px}#kroonCard .kr-t{font-size:17px}}`;

// deps: state, econ, addMoney, toast(big, small, t), save, beep, weekday(d), joints() -> { home: [ids Eddy owns], kaas, ... }, jointName(id), way(id),
//   star() (a legacy star), truck() (one of his trucks is on the Klusbord today), openJobs(), openKrant()
export function createKroon(deps) {
  const { state, econ } = deps;
  const day = () => econ.ensure().day;
  const S = () => {
    let k = state.kroon; if (k && typeof k !== 'object') k = state.kroon = null;
    if (!state.finale) { if (k && k.phase !== 'ng') state.kroon = { phase: 'ng', wins: k.wins | 0, n: k.n | 0, hist: k.hist || [] }; return null; } // New Game+: the crowns stay, the season waits for the next ending
    if (!k || k.phase === 'ng') { const t0 = state.tegenzet && state.tegenzet.start; k = state.kroon = { ...(k || { wins: 0, n: 0, hist: [] }), phase: 'wait', start: t0 > 0 ? t0 : day(), crown: false, pen: null, end: null }; k.next = k.start + KR.free; }
    if (k.phase !== 'wait' && !k.who) k.who = 'kemal'; // a save from before part 3
    return k;
  };
  const W = (k = state.kroon) => wie(k && k.who); // who he plays, or played last
  const has = (k, r) => W(k).rule === r || k.extra === r;
  const tg = (k) => [k.tgt, k.tgt2].filter(Boolean);
  const names = (k) => tg(k).map((i) => BY[i].name).join(' and ');
  const still = (k, i) => k.hall === 'won' || k.stop > 0 || !!(k.halt && k.halt[i] > 0);
  const on = () => { const k = S(); return !!k && k.phase === 'on' && day() - k.begin < KR.days; };
  const distOf = (id) => { const J = deps.joints(true); const d = DIST.find((x) => (J[x.id] || []).includes(id)); return d ? d.id : null; };
  const lvl = (k) => 1 + KR.harder * Math.min(KR.maxWins, k.wins | 0);
  const held = (k) => k.ids.filter((i) => k.s[i] > KR.own);
  const week = (k) => Math.min(4, Math.floor((day() - k.begin) / 7) + 1);
  const n0 = (v) => (v > KR.own ? Math.max(51, Math.round(v)) : Math.min(50, Math.round(v))); // 50.3 is Eddy's: the number must not say 50
  let cnt = {}; // last night's orders per district, counted while the day turns
  const sold = (d, ok) => { if (!d) return; const c = cnt[d] || (cnt[d] = [0, 0]); c[1]++; if (ok) c[0]++; };
  const pace = (k, i, serve) => KR.trade * serve - (tg(k).includes(i) ? (still(k, i) ? 0 : KR.push * lvl(k) * k.luck * (k.tgt2 ? KR.twin : 1)) : KR.side * lvl(k)) + (k.cut[i] > 0 ? KR.cut : 0);

  function push(k, d) { // Maandag: the weakest district Eddy still holds, not last week's
    const w = Math.floor((d - k.begin) / 7), r = rng32(hashStr(`kroon#${k.n}#${k.begin}#${w}`));
    const was = tg(k), c = k.ids.map((i) => [(was.includes(i) ? 400 : k.s[i] > KR.own ? 0 : 200) + k.s[i] + r() * 8 - 4, i]).sort((a, b) => a[0] - b[0]);
    k.tgt = c[0][1]; k.tgt2 = has(k, 'twins') && c[1] ? c[1][1] : null;
    k.luck = +(KR.luck[0] + r() * (KR.luck[1] - KR.luck[0])).toFixed(2); k.stop = 0; k.halt = {}; k.did = {}; k.acts = 0; k.pushDay = d;
    const J = deps.joints(), pick = (i) => { const js = i ? (J[i] || []).filter((id) => !econ.isRetaken(id)) : []; return js.length ? js[Math.floor(r() * js.length)] : null; }; k.tgtJoint = pick(k.tgt); k.tgtJoint2 = pick(k.tgt2);
  }
  const HOW = (k) => W(k).how[k.luck < 0.85 ? 0 : k.luck > 1.15 ? 2 : 1];
  const pushes = (k) => `${W(k).nm} ${vb(W(k), 'pushes', 'push')}`;

  function begin() { // the player said yes
    const k = S(); if (!k || k.phase !== 'offer') return; const d = day(), J = deps.joints(), old = k.pen && k.pen.until > d ? k.pen.ids : [];
    k.phase = 'on'; k.asked = null; k.n = (k.n | 0) + 1; k.begin = d - Math.max(0, deps.weekday(d)); k.ids = DIST.map((x) => x.id).filter((i) => (J[i] || []).length); k.tgt = k.tgt2 = null; k.cut = {}; k.end = null; k.hall = null;
    k.s = Object.fromEntries(k.ids.map((i) => [i, old.includes(i) ? KR.back : KR.start])); push(k, d); if (deps.save) deps.save();
    if (deps.toast) deps.toast('👑 DE KROON VAN KAASLAND', `Season ${k.n}, week 1 of 4. ${Cap(pushes(k))} ${names(k)} with ${HOW(k)}. The Dagrapport has your answers.`, 6);
  }
  function skip() { const k = S(); if (!k || k.phase !== 'offer') return; k.phase = 'wait'; k.asked = k.who; k.next = day() + KR.skip; if (deps.save) deps.save(); if (deps.toast) deps.toast('👑 NOT THIS SEASON', `${W(k).home} No crown, nothing lost. The next call is in four weeks.`, 4.5); }

  function count(k, d) { // after the fourth Zondag
    const h = held(k), lost = k.ids.filter((i) => !h.includes(i)), won = h.length >= KR.need;
    k.end = { n: k.n, who: k.who, extra: k.extra || null, won, s: { ...k.s }, held: h.length, of: k.ids.length, day: d, seen: false }; k.hist = [...(k.hist || []), { n: k.n, who: k.who, won, held: h.length, of: k.ids.length }].slice(-8);
    k.phase = 'wait'; k.next = d + KR.free; k.tgt = k.tgt2 = null; k.crown = won; k.hall = null;
    if (won) { k.wins = (k.wins | 0) + 1; k.pen = null; deps.addMoney(KR.prize); if (deps.star) deps.star(); }
    else k.pen = { ids: lost, until: d + KR.penDays };
  }

  // ---- the day roll (main.js econ onDay), after last night's deliveries
  function onDay(d) {
    const c = cnt; cnt = {}; const k = S(); if (!k) return; const wd = deps.weekday(d);
    if (k.pen && k.pen.until <= d) k.pen = null;
    if (k.phase === 'offer') k.phase = 'wait'; // not answered yet: he calls again (below)
    if (k.phase === 'wait') { if (wd >= 0 && wd <= 2 && d >= k.next) { k.phase = 'offer'; [k.who, k.extra] = nextWho(k.wins | 0, k.end); } return; }
    if (k.phase !== 'on') return;
    const was = held(k), J = deps.joints(); for (const i of ['zand', 'haag']) if (!k.ids.includes(i) && (J[i] || []).length) { k.ids.push(i); k.s[i] = KR.start; }
    for (const i of k.ids) { const x = c[i], serve = x && x[1] ? x[0] / x[1] : 0; (k.serve = k.serve || {})[i] = serve; k.s[i] = +clamp(k.s[i] + pace(k, i, serve), 0, 100).toFixed(2); }
    let show = ''; if (has(k, 'fame') && wd === 6 && k.hall !== 'won') { // last night was Zaterdag: the free show
      const saved = (k.did[`gunst:${k.tgt}`] | 0) > 0; if (!saved) k.s[k.tgt] = +clamp(k.s[k.tgt] - KR.fame, 0, 100).toFixed(2);
      show = saved ? ` The show in ${BY[k.tgt].name} was half empty: they were talking about your gunst.` : ` The free show in ${BY[k.tgt].name} was full: -${KR.fame}.`; }
    if (k.stop > 0) k.stop--; for (const i of Object.keys(k.halt || {})) if (--k.halt[i] <= 0) delete k.halt[i];
    for (const i of Object.keys(k.cut)) if (--k.cut[i] <= 0) delete k.cut[i];
    back(k); const now = held(k), gone = was.filter((i) => !now.includes(i)), won = now.filter((i) => !was.includes(i));
    if (d - k.begin >= KR.days) { count(k, d); if (deps.save) deps.save(); return; } // the card comes once Eddy is free
    const flip = `${gone.length ? ` <b>${gone.map((i) => BY[i].name).join(', ')}</b> went over to ${W(k).nm}.` : ''}${won.length ? ` <b>${won.map((i) => BY[i].name).join(', ')}</b> is yours again.` : ''}`;
    if (d - k.begin >= KR.hallDay && !k.hall) k.hall = 'open';
    if ((d - k.begin) % 7 === 0) { if (k.hall === 'won') { k.did = {}; k.acts = 0; } else push(k, d); const c = W(k);
      if (deps.toast) deps.toast(`DE KROON · WEEK ${week(k)} OF 4`, `${Cap(pushes(k))} <b>${names(k)}</b> with ${HOW(k)}.${flip}${k.hall === 'open' ? ` <b>Oom Gerrit called with an address in ${c.hall.place}: ${poss(c)} own hall. A raid there ends the push.</b>` : ''}${bars(k)}`, k.hall === 'open' ? 9 : 7); }
    else if ((flip || show) && deps.toast) deps.toast('DE KROON', `${(show + flip).trim()} You hold ${now.length} of ${k.ids.length}.`, 5);
  }
  const back = (k) => { if (k.pen) { k.pen.ids = k.pen.ids.filter((i) => !(k.phase === 'on' && k.s[i] > KR.own)); if (!k.pen.ids.length) k.pen = null; } }; // won back: full pay again

  // ---- the answers
  function gain(k, i, kind, base, big, why) {
    const key = `${kind}:${i}`, u = k.did[key] | 0, v = Math.round(base * HALF[Math.min(2, u)] * 10) / 10, was = k.s[i], own = was > KR.own; k.did[key] = u + 1; k.acts++;
    k.s[i] = +clamp(was + v, 0, 100).toFixed(2); back(k); if (deps.save) deps.save();
    const now = n0(k.s[i]); // before the night takes its share
    if (deps.toast) setTimeout(() => deps.toast(`👑 ${big}`, `${why} ${BY[i].name} +${v}: ${n0(was)} to ${now}.${!own && now > KR.own ? ' It is yours again.' : ''}${u ? ` (The ${u === 1 ? 'second' : 'next'} one here this week counts ${u === 1 ? 'half' : 'a quarter'}.)` : ''}`, 5), 1800);
    return v;
  }
  function raid(r) { // main.js econ onRaid: his men are in the district he pushes, and in the ones he holds
    if (!r || !on()) return; const k = S(), h = hallOf(r.id); if (h) { if (h === W(k)) hallWon(k); return; } const i = distOf(r.id); if (!i || !k.ids.includes(i)) return;
    if (tg(k).includes(i)) { const o = tg(k).find((x) => x !== i); if (o) k.halt[o] = Math.max(k.halt[o] | 0, KR.twinHalt); // the other brother stands still for a night
      gain(k, i, 'raid', KR.raid, `${W(k).nm.toUpperCase()} PUSHED BACK`, `The crew left without their vans' keys.${o ? ` In ${BY[o].name} nothing moves tonight${W(k).pl ? ': they blame each other' : ''}.` : ''}`); } else if (k.s[i] <= KR.own) gain(k, i, 'raid', KR.retake, 'BACK IN BUSINESS', 'A shop there took the sign down.');
  }
  function hallWon(k) { // the closing raid: nothing moves any more, and every district the challenger pushes or holds comes back a bit
    if (k.hall === 'won') return; k.hall = 'won'; const L = k.ids.filter((i) => tg(k).includes(i) || k.s[i] <= KR.own); for (const i of L) k.s[i] = +clamp(k.s[i] + KR.hall, 0, 100).toFixed(2);
    k.acts++; back(k); if (deps.save) deps.save();
    if (deps.toast) setTimeout(() => deps.toast(`👑 ${W(k).hall.name.toUpperCase()} IS OUT OF BUSINESS`, `No more vans until the count. ${L.map((i) => BY[i].name).join(', ')}: +${KR.hall}. You hold ${held(k).length} of ${k.ids.length}.${bars(k)}`, 7), 1800);
  }
  function kaping() { if (!on()) return; const k = S(), c = W(k); k.stop = KR.kapStop; gain(k, tg(k).sort((a, b) => k.s[a] - k.s[b])[0], 'kap', KR.kap, `${c.his.toUpperCase()} TRUCK IS EMPTY`, `No spice, no push: ${c.his} vans stand still for ${KR.kapStop} days.`); }
  const gunstBase = (k) => KR.gunst * (has(k, 'fame') ? KR.fameGunst : 1);
  function gunst(rep) { if (!on()) return; const k = S(), d = DIST.find((x) => x.rep.includes(rep)); if (d && k.ids.includes(d.id)) gain(k, d.id, 'gunst', gunstBase(k), 'THE BUURT TALKS', 'A favour goes round faster than a flyer.'); }
  function cut(i) {
    if (!on()) return 'No season is running.'; const k = S(); i = tg(k).includes(i) ? i : k.tgt; if (has(k, 'cheap')) return `${Cap(W(k).nm)} ${vb(W(k), 'is', 'are')} always cheaper. Lower prices only cost you money.`;
    if (k.cut[i] > 0) return `Your prices in ${BY[i].name} are down already (${k.cut[i]} days left).`;
    k.cut[i] = KR.cutDays; k.acts++; if (deps.save) deps.save(); if (deps.toast) deps.toast('👑 LOWER PRICES', `${BY[i].name} pays 10% less for ${KR.cutDays} days, and gains 1 a night.`, 4); return null;
  }
  // the hall: open from the fourth week, until it is won or the season ends
  const hall = () => { if (!on()) return null; const k = S(); return k.hall ? { ...W(k).hall, who: k.who, state: k.hall } : null; };

  // ---- what it does to the trade: a factor on what a district pays, and the Top 10 sticker
  const bias = (i) => { const k = state.finale && state.kroon; if (!k || !i) return 1; return (k.pen && k.pen.ids.includes(i) ? KR.lostPay : 1) * (k.phase === 'on' && k.cut && k.cut[i] > 0 ? KR.cutPay : 1); };
  const groupBias = (g) => { const d = DIST.find((x) => x.group === g); return d ? bias(d.id) : 1; };
  const noSticker = () => !!(state.finale && state.kroon && state.kroon.pen);
  const groupSold = (g, ok) => { const d = DIST.find((x) => x.group === g); if (d) sold(d.id, ok); };

  // ---- what the player sees
  const row = (i, v, tgt, col) => `<div class="kr-row"><span>${tgt ? '<b>' : ''}${BY[i].name}${tgt ? ' ◀</b>' : ''}</span><span class="kr-bar" style="background:${col}"><i style="width:${clamp(v, 0, 100).toFixed(1)}%"></i><u></u></span><em style="color:${v > KR.own ? '#1d6b28' : '#8a1c0c'}">${n0(v)}</em></div>`;
  const bars = (k, s = k.s) => `<div class="kr-bars">${Object.keys(s).map((i) => row(i, s[i], tg(k).includes(i), W(k).bar)).join('')}</div>`;
  const B = 'class="b95" style="min-height:44px;min-width:44px;padding:0 14px;margin:4px 6px 0 0;font-weight:bold"';
  const penLine = (k) => (k.pen ? `<br><span style="color:#a00">${k.pen.ids.map((i) => BY[i].name).join(', ')} ${k.pen.ids.length > 1 ? 'pay' : 'pays'} 25% less and the Top 10 sticker does nothing, until day ${k.pen.until}${k.phase === 'on' ? ' or until you hold them again' : ''}.</span>` : '');
  const ruleLines = (k) => [W(k).rule, k.extra].filter(Boolean).map((r) => RULES[r].line(W(k)));
  function cardHTML() {
    const k = S(); if (!k) return ''; const w = W(k), Head = `<b style="color:#7a4a00">👑 DE KROON VAN KAASLAND</b>`, box = 'class="well" data-krcard style="margin-bottom:8px;background:#fff8e4;border:2px solid #b07a10"';
    if (k.phase === 'on' && on()) {
      const T = tg(k), two = T.length > 1, nr = (kind, i) => HALF[Math.min(2, k.did[`${kind}:${i}`] | 0)], pl = (b, kind, i) => `+${String(Math.round(b * nr(kind, i) * 10) / 10)}`, left = KR.days - (day() - k.begin), cheap = has(k, 'cheap'), truck = !!(deps.truck && deps.truck()), over = k.hall === 'won';
      const rate = (i) => { const v = pace(k, i, (k.serve && k.serve[i]) || 0.7), n = Math.max(k.stop | 0, (k.halt && k.halt[i]) | 0); return still(k, i) ? `${w.his} vans stand still for ${n} more night${n > 1 ? 's' : ''}` : `about ${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)} a night there`; };
      const status = over ? `<b>${w.hall.name} is out of business.</b> No more vans until the count.` : two ? `${Cap(pushes(k))} <b>${BY[T[0]].name}</b> (${rate(T[0])}) and <b>${BY[T[1]].name}</b> (${rate(T[1])}) with ${HOW(k)}.` : `${Cap(pushes(k))} <b>${BY[k.tgt].name}</b> with ${HOW(k)}: ${rate(k.tgt)}.`;
      const fameT = has(k, 'fame') && !over ? ((k.did[`gunst:${k.tgt}`] | 0) > 0 ? ` The Zaterdag show in ${BY[k.tgt].name} will be empty.` : ` Zaterdag: a free show in ${BY[k.tgt].name} (−${KR.fame}), unless you do a gunst there first.`) : '';
      const hallB = k.hall === 'open' ? `<div style="margin:4px 0 2px"><button ${B} data-kr="hall">🏴 Raid ${w.hall.name}, ${w.hall.place}</button><br><small>Oom Gerrit: "${w.hall.tip}" Win and the push is over: +${KR.hall} in every district ${w.he} ${vb(w, 'pushes or holds', 'push or hold')}. It takes the day, and you can try again tomorrow.</small></div>` : '';
      return `<div ${box}>${Head} · season ${k.n} vs <b>${w.full}</b>, week ${week(k)} of 4 · <b>${left > 1 ? `${left} days left` : 'last day'}</b><br>${status}${fameT} You hold <b>${held(k).length} of ${k.ids.length}</b>; ${KR.need} at the end is the crown.
      <div style="max-width:460px;margin:6px 0">${bars(k)}</div>${hallB}
      ${over ? '' : T.map((i, n) => { const j = n ? k.tgtJoint2 : k.tgtJoint; return j ? `<button ${B} data-kr="raid" data-id="${j}">Raid ${deps.jointName(j)} (${pl(KR.raid, 'raid', i)})</button>` : ''; }).join('')}${truck && !over ? `<button ${B} data-kr="jobs">${Cap(w.his)} truck on the A10 (${pl(KR.kap, 'kap', T.slice().sort((a, b) => k.s[a] - k.s[b])[0])})</button>` : ''}${over ? '' : cheap ? `<button ${B} disabled>Lower prices: no use, ${w.he} ${vb(w, 'is', 'are')} cheaper</button>` : T.map((i) => `<button ${B} data-kr="cut" data-id="${i}"${k.cut[i] > 0 ? ' disabled' : ''}>${k.cut[i] > 0 ? `${two ? `${BY[i].name}: p` : 'P'}rices down, ${k.cut[i]} days left` : `Lower prices ${two ? `in ${BY[i].name}` : 'for a week'} (+${KR.cutDays * KR.cut})`}</button>`).join('')}<br>
      <small>${over ? '' : `Raid: any joint in ${names(k)}, it takes the day.${two ? ' A win also stops the other push for a night.' : ''} ${truck ? '' : `${Cap(w.his)} trucks turn up on the Klusbord some days (+${KR.kap}, and the push stops ${KR.kapStop} nights). `}`}A gunst for a local gives +${gunstBase(k)} in that local's own district. ${cheap || over ? '' : `Lower prices cost 10% of what ${two ? 'that district' : BY[k.tgt].name} pays. `}Filled orders hold a district ${w.he} ${vb(w, 'leaves', 'leave')} alone.</small>${penLine(k)}</div>`;
    }
    if (k.pen || (k.end && day() - k.end.day < KR.free)) { const e = k.end && wie(k.end.who); return `<div ${box}>${Head}${k.end ? ` · season ${k.end.n}: ${k.end.won ? `the crown is yours (${k.end.held} of ${k.end.of})` : `${e.nm} ${vb(e, 'wears', 'wear')} it (you held ${k.end.held} of ${k.end.of})`}` : ''}${penLine(k)}</div>`; }
    return '';
  }
  function bind(body, rerender) { body.querySelectorAll('[data-kr]').forEach((b) => b.onclick = () => { const a = b.dataset.kr; if (a === 'raid') return b.dataset.id && deps.way(b.dataset.id); if (a === 'jobs') return deps.openJobs(); if (a === 'hall') return deps.hall && deps.hall(hall()); const m = cut(b.dataset.id); if (m && deps.toast) deps.toast('DE KROON', m, 3); if (rerender) rerender(); }); }
  const asks = (k) => KR.asks[Math.min(KR.asks.length - 1, k.wins | 0)], NUM = ['no', 'one', 'two', 'three', 'four'];
  function todo() {
    if (!on()) return null; const k = S(), w = W(k), n = asks(k); if (k.hall === 'won') return null;
    if (k.hall === 'open') return `De Kroon: Oom Gerrit gave you the address of ${poss(w)} hall, ${w.hall.name} in ${w.hall.place}. A raid there ends the push.`;
    if (k.acts >= n) return null; const L = n - k.acts;
    return `De Kroon: ${pushes(k)} ${tg(k).map((i) => `${BY[i].name} (${n0(k.s[i])})`).join(' and ')}. ${k.acts ? `${Cap(NUM[L])} more answer${L > 1 ? 's' : ''} this week keep${L > 1 ? '' : 's'} it safe` : `Raid there, take ${w.his} truck, do a gunst${has(k, 'cheap') ? '' : ' or lower your prices'}: ${NUM[n]} answers a week`}.`;
  }
  function side() { // the Zijklussen line
    const k = S(); if (!k) return null; const cr = k.wins ? ` Crowns: ${'👑'.repeat(Math.min(5, k.wins))}${k.wins > 5 ? ` ×${k.wins}` : ''}.` : '';
    return (k.phase === 'on' && on() ? `Season ${k.n}, week ${week(k)} of 4. You hold ${held(k).length} of ${k.ids.length}; ${KR.need} wins. ${k.hall === 'won' ? `${W(k).hall.name} is out of business.` : `${Cap(pushes(k))} ${names(k)}.${k.hall === 'open' ? ` The hall in ${W(k).hall.place} is open: raid it from the Dagrapport.` : ''}`}` : k.phase === 'offer' ? `${Cap(W(k).nm)} ${vb(W(k), 'wants', 'want')} to talk about who is king.` : `The next season can start on the first Maandag from day ${k.next}.`) + cr;
  }
  const whoLine = () => { const k = S(); return k ? `${W(k).full}, ${W(k).from}` : `${wie().full}, ${wie().from}`; };
  const map = () => { if (!on()) return null; const k = S(), w = W(k); return Object.fromEntries(k.ids.map((i) => [BY[i].region, { v: k.s[i], n: n0(k.s[i]), tgt: k.hall !== 'won' && tg(k).includes(i), col: w.bar, say: Cap(pushes(k)) }])); };
  const note = (id) => { if (!on()) return ''; const k = S(), i = distOf(id), w = W(k); if (!i || !k.ids.includes(i) || k.hall === 'won') return ''; const u = HALF[Math.min(2, k.did[`raid:${i}`] | 0)]; return tg(k).includes(i) ? `<b style="color:#7a4a00">👑 ${Cap(pushes(k))} this district: a raid here is +${KR.raid * u} for De Kroon.</b><br>` : k.s[i] <= KR.own ? `<b style="color:#7a4a00">👑 ${Cap(w.nm)} ${vb(w, 'holds', 'hold')} this district: a raid here is +${KR.retake * u} for De Kroon.</b><br>` : ''; };
  function stories(d) { // the Krant
    const k = state.finale && state.kroon; if (!k) return [];
    if (k.end && k.end.day === d) { const e = wie(k.end.who); return [{ p: 9.9, head: k.end.won ? 'EDDY JR. IS KONING VAN KAASLAND' : e.news.lost[0], body: k.end.won ? `The final count: ${k.end.held} of ${k.end.of} districts buy from Eddy & Zn. ${e.news.won}` : `The final count: Eddy & Zn. holds ${k.end.held} of ${k.end.of} districts. ${e.news.lost[1]}` }]; }
    if (k.phase === 'on' && k.pushDay === d) { const f = (t) => (t.includes('##') ? t.replace('##', k.tgt2 ? BY[k.tgt2].name : 'the rest').replace('#', BY[k.tgt].name) : t.replace('#', names(k))); return [{ p: 8.8, head: f(W(k).news.push[0]), body: f(W(k).news.push[1]) }]; }
    return [];
  }

  // ---- the card: his offer, and the final count (main.js opens it once Eddy is free on the street)
  let el = null, open = false, openAt = 0, mode = null;
  const due = () => { const k = state.finale && S(); return k ? (k.end && !k.end.seen ? 'end' : k.phase === 'offer' ? 'offer' : null) : null; };
  function show() {
    mode = due(); if (!mode || open) return; const k = S(), N = Object.values(deps.joints()).filter((a) => a.length).length;
    if (!el) { css(); el = document.createElement('div'); el.id = 'kroonCard'; document.body.appendChild(el); for (const ev of ['pointerdown', 'mousedown', 'touchstart']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }); }
    if (mode === 'offer') {
      const st = lvl(k), w = W(k), again = k.end && !k.end.won && (k.end.who || 'kemal') === k.who, say = again ? w.offer.lost : k.asked === k.who ? w.offer.skip : (k.wins | 0) >= 4 || (k.hist || []).some((h) => (h.who || 'kemal') === k.who) ? w.offer.back : w.offer.first, L = ruleLines(k);
      el.innerHTML = `<div class="kr-k">Phone · ${w.full}, ${w.from}</div><div class="kr-t">👑 De Kroon van Kaasland</div><div class="kr-l"><p>"${say}"</p>
        <p><b>Four weeks, ${N} districts.</b> Each has a bar: above 50 it is yours. Every Maandag ${pushes(k)} ${has(k, 'twins') ? 'two' : 'one'} of them. Push back with a raid there, one of ${w.his} trucks on the A10${has(k, 'cheap') ? ' or a gunst for a local' : ', a gunst for a local, or a week of lower prices'}. Filled orders hold the rest.</p>
        ${L.length ? `<p><b>${L.length > 1 ? 'Two rules' : 'The catch'}:</b> ${L.join('<br>')}</p>` : ''}
        <p><b>Hold ${KR.need} at the end:</b> the crown, ${fmt(KR.prize)} and a legacy star.<br><b>Lose:</b> ${w.his} districts pay 25% less for a season and your Top 10 sticker does nothing. You keep every joint.${st > 1 ? `<br><b>The push is ${Math.round((st - 1) * 100)}% stronger than in the first season.</b>` : ''}</p></div>
        <div class="kr-b"><button class="no">Not this season</button><button class="go">Come and get it</button></div>`;
    } else {
      const E = k.end, w = wie(E.who), nx = wie(nextWho(k.wins | 0, E)[0]);
      el.innerHTML = `<div class="kr-k">De Kroon van Kaasland · season ${E.n} · the final count</div><div class="kr-t">${E.won ? '👑 The crown is yours' : `${Cap(w.nm)} ${vb(w, 'wears', 'wear')} the crown`}</div><div class="kr-l"><div style="margin:4px 0 10px">${bars({ tgt: null, who: E.who }, E.s)}</div><p>You hold <b>${E.held} of ${E.of}</b> districts. ${E.won ? `<b>+${fmt(KR.prize)}</b> and a legacy star.` : `You needed ${KR.need}.`}</p>
        <p>${E.won ? `${Cap(w.nm)}: "${w.end.won}"` : `${Cap(w.nm)}: "${w.end.lost}" ${k.pen ? `${k.pen.ids.map((i) => BY[i].name).join(', ')} pay${k.pen.ids.length > 1 ? '' : 's'} 25% less until day ${k.pen.until}, and the Top 10 sticker does nothing. ` : ''}Your joints are all still yours.`}</p><p><small>A week of rest now. ${E.won ? (nx === w ? 'Then somebody calls.' : `Word is ${nx.full} from ${nx.from} ${vb(nx, 'has', 'have')} been asking about you.`) : `${Cap(w.nm)} ${vb(w, 'calls', 'call')} again on Maandag.`}</small></p></div>
        <div class="kr-b"><button class="kr">Lees de Krant</button><button class="go">Ok</button></div>`;
    }
    const q = (s, f) => { const b = el.querySelector(s); if (b) b.onclick = () => { if (close()) f(); }; }, m = mode;
    q('.go', () => { if (m === 'offer') begin(); }); q('.no', skip); q('.kr', () => deps.openKrant && deps.openKrant());
    el.style.display = 'flex'; open = true; openAt = performance.now(); state.inPC = true;
    if (mode === 'end') { for (const b of el.querySelectorAll('.kr-bar i')) { const w = b.style.width; b.style.width = '50%'; requestAnimationFrame(() => requestAnimationFrame(() => { b.style.transition = 'width 1.1s ease-out'; b.style.width = w; })); } }
    if (deps.beep) (mode === 'end' && k.end.won ? [523, 659, 784, 1046] : mode === 'end' ? [330, 262, 196] : [660, 880]).forEach((f, i) => setTimeout(() => deps.beep(f, 0.16, 'triangle', 0.05), i * 140));
  }
  function close(force) { if (!open || (!force && performance.now() - openAt < 350)) return false; open = false; el.style.display = 'none'; state.inPC = false; if (mode === 'end') { const k = S(); if (k && k.end) k.end.seen = true; if (deps.save) deps.save(); } return true; }
  function css() { if (typeof document === 'undefined' || document.getElementById('kroon-css')) return; const st = document.createElement('style'); st.id = 'kroon-css'; st.textContent = CSS; document.head.appendChild(st); }
  css();
  if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { // an offer wants a real choice: E and Enter only answer the final count
    if (!open || !['KeyE', 'Enter', 'Space', 'Escape', 'NumpadEnter'].includes(e.code)) return;
    if (e.code !== 'KeyE' && e.code !== 'Escape' && el.contains(document.activeElement)) return;
    e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return;
    if (mode === 'end') close(); else if (e.code === 'Escape') { if (close()) { const k = S(); k.phase = 'wait'; k.next = Math.max(k.next, day() + 1); } } // later: he calls again tomorrow, or next Maandag
  }, true);
  function update() { if (open && !state.inPC) close(true); } // something else took the screen over

  return { onDay, raid, kaping, gunst, cut, begin, skip, sold, groupSold, bias, groupBias, noSticker, cardHTML, bind, todo, side, whoLine, map, note, hall, who: () => W(), targets: () => { const k = state.kroon; return k ? tg(k) : []; }, stopped: (i) => still(state.kroon, i), stories, due, show, close, update, on, isOpen: () => open, ensure: S, distOf, KR, DIST };
}
