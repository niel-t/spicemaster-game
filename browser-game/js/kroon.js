// De Kroon van Kaasland (design 5-endgame.md, idea A, part 1): the seasons after De Gouden Molen. Oom Gerrit was pulled out of the
// river with a good lawyer, and sells what he knows to Kruidenkoning Kemal from Zaandam. A season is 28 days, five districts (four
// without De Zandwijk), each with a share 0-100; above 50 it is Eddy's. Every Maandag Kemal pushes the weakest district Eddy still
// holds. Each night every share goes up with the orders Eddy filled there and down with Kemal's vans. The answers: a raid there, one
// of his trucks on the A10 (a kaping), a favour for a local (a gunst), or a week of lower prices. The second of a kind in one
// district in one week counts half, the third a quarter. After four weeks the count: 3 districts or more is the crown.
// The balance was worked out first (scratch season2.py): no answers loses, two a week wins about 2 in 3 of the first season with
// average deliveries and nearly always with good ones, three nearly always. Each crown makes Kemal's next season stronger.
// Losing never takes joints, money or weapons: the districts he holds pay 25% less and the Top 10 sticker bonus is off, for a season
// or until they are back above 50. While a season runs, Tegenzet makes no new moves (the gangs work for Kemal): one threat a week.
// state.kroon = { start, phase: 'wait' | 'offer' | 'on', next, n, wins, crown, begin, ids, s: {}, tgt, tgtJoint, luck, stop, did: {}, acts, cut: {}, pen: { ids, until } | null, end, hist }
import { M } from './schaal.js';
import { registerSave } from './save.js';
registerSave('kroon');

export const KR = { days: 28, start: 60, back: 50, own: 50, need: 3, push: 3.2, side: 0.9, trade: 0.8, luck: [0.55, 1.45], raid: 14, retake: 7, kap: 10, kapStop: 2, gunst: 6, cut: 1, cutDays: 7, cutPay: 0.9, harder: 0.15, maxWins: 3, prize: 50000 * M, lostPay: 0.75, penDays: 35, free: 7, skip: 28 };
export const HALF = [1, 0.5, 0.25];
// region: the map's key (js/kaasmap.js ACTS); group: the key accounts' (economy.js KEY_ACCOUNTS); rep: its buurten (js/buurtrep.js)
export const DIST = [
  { id: 'home', name: 'Kipkruidenkwartier', region: 'start', group: null, rep: ['kade', 'spekbuurt', 'kroketkade', 'uitjesbuurt'] },
  { id: 'kaas', name: 'Oude Kaaswijk', region: 'lampas', group: 'Oude Kaaswijk', rep: ['vettenburg'] },
  { id: 'hip', name: 'Hipsterheuvel', region: 'nosh', group: 'Hipsterheuvel', rep: ['hipster'] },
  { id: 'dok', name: 'De Duistere Dokken', region: 'abd', group: 'Dokken', rep: ['dokken'] },
  { id: 'zand', name: 'De Zandwijk', region: 'para', group: 'Zandwijk', rep: ['zandwijk'] },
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
    return k;
  };
  const on = () => { const k = S(); return !!k && k.phase === 'on' && day() - k.begin < KR.days; };
  const distOf = (id) => { const J = deps.joints(true); const d = DIST.find((x) => (J[x.id] || []).includes(id)); return d ? d.id : null; };
  const lvl = (k) => 1 + KR.harder * Math.min(KR.maxWins, k.wins | 0);
  const held = (k) => k.ids.filter((i) => k.s[i] > KR.own);
  const week = (k) => Math.min(4, Math.floor((day() - k.begin) / 7) + 1);
  const n0 = (v) => (v > KR.own ? Math.max(51, Math.round(v)) : Math.min(50, Math.round(v))); // 50.3 is Eddy's: the number must not say 50
  let cnt = {}; // last night's orders per district, counted while the day turns
  const sold = (d, ok) => { if (!d) return; const c = cnt[d] || (cnt[d] = [0, 0]); c[1]++; if (ok) c[0]++; };
  const pace = (k, i, serve) => KR.trade * serve - (i === k.tgt ? (k.stop > 0 ? 0 : KR.push * lvl(k) * k.luck) : KR.side * lvl(k)) + (k.cut[i] > 0 ? KR.cut : 0);

  function push(k, d) { // Maandag: the weakest district Eddy still holds, not last week's
    const w = Math.floor((d - k.begin) / 7), r = rng32(hashStr(`kroon#${k.n}#${k.begin}#${w}`));
    let c = k.ids.filter((i) => k.s[i] > KR.own && i !== k.tgt); if (!c.length) c = k.ids.filter((i) => i !== k.tgt);
    k.tgt = c.map((i) => [k.s[i] + r() * 8 - 4, i]).sort((a, b) => a[0] - b[0])[0][1];
    k.luck = +(KR.luck[0] + r() * (KR.luck[1] - KR.luck[0])).toFixed(2); k.stop = 0; k.did = {}; k.acts = 0; k.pushDay = d;
    const js = (deps.joints()[k.tgt] || []).filter((id) => !econ.isRetaken(id)); k.tgtJoint = js.length ? js[Math.floor(r() * js.length)] : null;
  }
  const HOW = (k) => (k.luck < 0.85 ? 'half his vans' : k.luck > 1.15 ? 'every van he has' : 'a row of vans');

  function begin() { // the player said yes
    const k = S(); if (!k || k.phase !== 'offer') return; const d = day(), J = deps.joints(), old = k.pen && k.pen.until > d ? k.pen.ids : [];
    k.phase = 'on'; k.n = (k.n | 0) + 1; k.begin = d - Math.max(0, deps.weekday(d)); k.ids = DIST.map((x) => x.id).filter((i) => (J[i] || []).length); k.tgt = null; k.cut = {}; k.end = null;
    k.s = Object.fromEntries(k.ids.map((i) => [i, old.includes(i) ? KR.back : KR.start])); push(k, d); if (deps.save) deps.save();
    if (deps.toast) deps.toast('👑 DE KROON VAN KAASLAND', `Season ${k.n}, week 1 of 4. Kemal pushes ${BY[k.tgt].name} with ${HOW(k)}. The Dagrapport has your answers.`, 6);
  }
  function skip() { const k = S(); if (!k || k.phase !== 'offer') return; k.phase = 'wait'; k.next = day() + KR.skip; if (deps.save) deps.save(); if (deps.toast) deps.toast('👑 NOT THIS SEASON', 'Kemal sells his spice in Zaandam for now. No crown, nothing lost. He calls again in four weeks.', 4.5); }

  function count(k, d) { // after the fourth Zondag
    const h = held(k), lost = k.ids.filter((i) => !h.includes(i)), won = h.length >= KR.need;
    k.end = { n: k.n, won, s: { ...k.s }, held: h.length, of: k.ids.length, day: d, seen: false }; k.hist = [...(k.hist || []), { n: k.n, won, held: h.length, of: k.ids.length }].slice(-8);
    k.phase = 'wait'; k.next = d + KR.free; k.tgt = null; k.crown = won;
    if (won) { k.wins = (k.wins | 0) + 1; k.pen = null; deps.addMoney(KR.prize); if (deps.star) deps.star(); }
    else k.pen = { ids: lost, until: d + KR.penDays };
  }

  // ---- the day roll (main.js econ onDay), after last night's deliveries
  function onDay(d) {
    const c = cnt; cnt = {}; const k = S(); if (!k) return; const wd = deps.weekday(d);
    if (k.pen && k.pen.until <= d) k.pen = null;
    if (k.phase === 'offer') k.phase = 'wait'; // not answered yet: he calls again (below)
    if (k.phase === 'wait') { if (wd >= 0 && wd <= 2 && d >= k.next) k.phase = 'offer'; return; }
    if (k.phase !== 'on') return;
    const was = held(k), J = deps.joints(); if (!k.ids.includes('zand') && (J.zand || []).length) { k.ids.push('zand'); k.s.zand = KR.start; }
    for (const i of k.ids) { const x = c[i], serve = x && x[1] ? x[0] / x[1] : 0; (k.serve = k.serve || {})[i] = serve; k.s[i] = +clamp(k.s[i] + pace(k, i, serve), 0, 100).toFixed(2); }
    if (k.stop > 0) k.stop--;
    for (const i of Object.keys(k.cut)) if (--k.cut[i] <= 0) delete k.cut[i];
    back(k); const now = held(k), gone = was.filter((i) => !now.includes(i)), won = now.filter((i) => !was.includes(i));
    if (d - k.begin >= KR.days) { count(k, d); if (deps.save) deps.save(); return; } // the card comes once Eddy is free
    const flip = `${gone.length ? ` <b>${gone.map((i) => BY[i].name).join(', ')}</b> went over to Kemal.` : ''}${won.length ? ` <b>${won.map((i) => BY[i].name).join(', ')}</b> is yours again.` : ''}`;
    if ((d - k.begin) % 7 === 0) { push(k, d); if (deps.toast) deps.toast(`DE KROON · WEEK ${week(k)} OF 4`, `Kemal pushes <b>${BY[k.tgt].name}</b> with ${HOW(k)}.${flip}${bars(k)}`, 7); }
    else if (flip && deps.toast) deps.toast('DE KROON', `${flip.trim()} You hold ${now.length} of ${k.ids.length}.`, 5);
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
    if (!r || !on()) return; const k = S(), i = distOf(r.id); if (!i || !k.ids.includes(i)) return;
    if (i === k.tgt) gain(k, i, 'raid', KR.raid, 'KEMAL PUSHED BACK', "His men left without their vans' keys."); else if (k.s[i] <= KR.own) gain(k, i, 'raid', KR.retake, 'BACK IN BUSINESS', 'A shop there took his sign down.');
  }
  function kaping() { if (!on()) return; const k = S(); k.stop = KR.kapStop; gain(k, k.tgt, 'kap', KR.kap, 'HIS TRUCK IS EMPTY', `No spice, no push: his vans stand still for ${KR.kapStop} days.`); }
  function gunst(rep) { if (!on()) return; const k = S(), d = DIST.find((x) => x.rep.includes(rep)); if (d && k.ids.includes(d.id)) gain(k, d.id, 'gunst', KR.gunst, 'THE BUURT TALKS', 'A favour goes round faster than a flyer.'); }
  function cut() { if (!on()) return 'No season is running.'; const k = S(); if (k.cut[k.tgt] > 0) return `Your prices in ${BY[k.tgt].name} are down already (${k.cut[k.tgt]} days left).`; k.cut[k.tgt] = KR.cutDays; k.acts++; if (deps.save) deps.save(); if (deps.toast) deps.toast('👑 LOWER PRICES', `${BY[k.tgt].name} pays 10% less for ${KR.cutDays} days, and gains 1 a night.`, 4); return null; }

  // ---- what it does to the trade: a factor on what a district pays, and the Top 10 sticker
  const bias = (i) => { const k = state.finale && state.kroon; if (!k || !i) return 1; return (k.pen && k.pen.ids.includes(i) ? KR.lostPay : 1) * (k.phase === 'on' && k.cut && k.cut[i] > 0 ? KR.cutPay : 1); };
  const groupBias = (g) => { const d = DIST.find((x) => x.group === g); return d ? bias(d.id) : 1; };
  const noSticker = () => !!(state.finale && state.kroon && state.kroon.pen);
  const groupSold = (g, ok) => { const d = DIST.find((x) => x.group === g); if (d) sold(d.id, ok); };

  // ---- what the player sees
  const row = (i, v, tgt) => `<div class="kr-row"><span>${tgt ? '<b>' : ''}${BY[i].name}${tgt ? ' ◀</b>' : ''}</span><span class="kr-bar"><i style="width:${clamp(v, 0, 100).toFixed(1)}%"></i><u></u></span><em style="color:${v > KR.own ? '#1d6b28' : '#8a1c0c'}">${n0(v)}</em></div>`;
  const bars = (k, s = k.s) => `<div class="kr-bars">${Object.keys(s).map((i) => row(i, s[i], i === k.tgt)).join('')}</div>`;
  const B = 'class="b95" style="min-height:44px;min-width:44px;padding:0 14px;margin:4px 6px 0 0;font-weight:bold"';
  const penLine = (k) => (k.pen ? `<br><span style="color:#a00">${k.pen.ids.map((i) => BY[i].name).join(', ')} ${k.pen.ids.length > 1 ? 'pay' : 'pays'} 25% less and the Top 10 sticker does nothing, until day ${k.pen.until}${k.phase === 'on' ? ' or until you hold them again' : ''}.</span>` : '');
  function cardHTML() {
    const k = S(); if (!k) return '';
    if (k.phase === 'on' && on()) {
      const t = BY[k.tgt], v = pace(k, k.tgt, (k.serve && k.serve[k.tgt]) || 0.7), nr = (kind) => HALF[Math.min(2, k.did[`${kind}:${k.tgt}`] | 0)], pl = (b, kind) => `+${String(Math.round(b * nr(kind) * 10) / 10)}`, left = KR.days - (day() - k.begin), c = k.cut[k.tgt] > 0;
      return `<div class="well" data-krcard style="margin-bottom:8px;background:#fff8e4;border:2px solid #b07a10"><b style="color:#7a4a00">👑 DE KROON VAN KAASLAND</b> · season ${k.n}, week ${week(k)} of 4 · <b>${left > 1 ? `${left} days left` : 'last day'}</b><br>Kemal pushes <b>${t.name}</b> with ${HOW(k)}: ${k.stop > 0 ? `his vans stand still for ${k.stop} more night${k.stop > 1 ? 's' : ''}` : `about ${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)} a night there`}. You hold <b>${held(k).length} of ${k.ids.length}</b>; ${KR.need} at the end is the crown.
      <div style="max-width:460px;margin:6px 0">${bars(k)}</div>
      ${k.tgtJoint ? `<button ${B} data-kr="raid">Raid ${deps.jointName(k.tgtJoint)} (${pl(KR.raid, 'raid')})</button>` : ''}${deps.truck && deps.truck() ? `<button ${B} data-kr="jobs">His truck on the A10 (${pl(KR.kap, 'kap')})</button>` : ''}<button ${B} data-kr="cut"${c ? ' disabled' : ''}>${c ? `Prices down, ${k.cut[k.tgt]} days left` : `Lower prices for a week (+${KR.cutDays * KR.cut})`}</button><br>
      <small>Raid: any joint in ${t.name}, it takes the day. ${deps.truck && deps.truck() ? '' : 'His trucks turn up on the Klusbord some days (+10, and his push stops 2 nights). '}A gunst for a local gives +6 in that local's own district. Lower prices cost 10% of what ${t.name} pays. Filled orders hold a district he leaves alone.</small>${penLine(k)}</div>`;
    }
    if (k.pen || (k.end && day() - k.end.day < KR.free)) return `<div class="well" data-krcard style="margin-bottom:8px;background:#fff8e4;border:2px solid #b07a10"><b style="color:#7a4a00">👑 DE KROON VAN KAASLAND</b>${k.end ? ` · season ${k.end.n}: ${k.end.won ? `the crown is yours (${k.end.held} of ${k.end.of})` : `Kemal wears it (you held ${k.end.held} of ${k.end.of})`}` : ''}${penLine(k)}</div>`;
    return '';
  }
  function bind(body, rerender) { body.querySelectorAll('[data-kr]').forEach((b) => b.onclick = () => { const a = b.dataset.kr, k = S(); if (a === 'raid') return k && k.tgtJoint && deps.way(k.tgtJoint); if (a === 'jobs') return deps.openJobs(); const m = cut(); if (m && deps.toast) deps.toast('DE KROON', m, 3); if (rerender) rerender(); }); }
  function todo() { if (!on()) return null; const k = S(); if (k.acts >= 2) return null; return `De Kroon: Kemal pushes ${BY[k.tgt].name} (${n0(k.s[k.tgt])}). ${k.acts ? 'One more answer this week keeps it safe' : 'Raid there, take his truck, do a gunst or lower your prices: two answers a week'}.`; }
  function side() { // the Zijklussen line
    const k = S(); if (!k) return null; const cr = k.wins ? ` Crowns: ${'👑'.repeat(Math.min(5, k.wins))}${k.wins > 5 ? ` ×${k.wins}` : ''}.` : '';
    return (k.phase === 'on' && on() ? `Season ${k.n}, week ${week(k)} of 4. You hold ${held(k).length} of ${k.ids.length}; ${KR.need} wins. Kemal pushes ${BY[k.tgt].name}.` : k.phase === 'offer' ? 'Kemal wants to talk about who is king.' : `The next season can start on the first Maandag from day ${k.next}.`) + cr;
  }
  const map = () => { if (!on()) return null; const k = S(); return Object.fromEntries(k.ids.map((i) => [BY[i].region, { v: k.s[i], n: n0(k.s[i]), tgt: i === k.tgt }])); };
  const note = (id) => { if (!on()) return ''; const k = S(), i = distOf(id); if (!i || !k.ids.includes(i)) return ''; const u = HALF[Math.min(2, k.did[`raid:${i}`] | 0)]; return i === k.tgt ? `<b style="color:#7a4a00">👑 Kemal pushes this district: a raid here is +${KR.raid * u} for De Kroon.</b><br>` : k.s[i] <= KR.own ? `<b style="color:#7a4a00">👑 Kemal holds this district: a raid here is +${KR.retake * u} for De Kroon.</b><br>` : ''; };
  function stories(d) { // the Krant
    const k = state.finale && state.kroon; if (!k) return [];
    if (k.end && k.end.day === d) return [{ p: 9.9, head: k.end.won ? 'EDDY JR. IS KONING VAN KAASLAND' : 'KEMAL DRAAGT DE KROON', body: k.end.won ? `The final count: ${k.end.held} of ${k.end.of} districts buy from Eddy & Zn. Kruidenkoning Kemal had "king" painted off his van the same night. "Temporarily," he says.` : `The final count: Eddy & Zn. holds ${k.end.held} of ${k.end.of} districts. Kruidenkoning Kemal wore the crown on the A10 with his window open. "It says so on my van," he says. "Now it says so everywhere."` }];
    if (k.phase === 'on' && k.pushDay === d) return [{ p: 8.8, head: `Kemal's vans roll into ${BY[k.tgt].name}`, body: `Kruidenkoning Kemal from Zaandam hands out free paprika in ${BY[k.tgt].name}. An older gentleman in a wet coat, who will not give his name, points out the good customers. "I know the family," he says.` }];
    return [];
  }

  // ---- the card: his offer, and the final count (main.js opens it once Eddy is free on the street)
  let el = null, open = false, openAt = 0, mode = null;
  const due = () => { const k = state.finale && S(); return k ? (k.end && !k.end.seen ? 'end' : k.phase === 'offer' ? 'offer' : null) : null; };
  function show() {
    mode = due(); if (!mode || open) return; const k = S(), N = Object.values(deps.joints()).filter((a) => a.length).length;
    if (!el) { css(); el = document.createElement('div'); el.id = 'kroonCard'; document.body.appendChild(el); for (const ev of ['pointerdown', 'mousedown', 'touchstart']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }); }
    if (mode === 'offer') {
      const first = !k.n, st = lvl(k);
      el.innerHTML = `<div class="kr-k">Phone · Kruidenkoning Kemal, Zaandam</div><div class="kr-t">👑 De Kroon van Kaasland</div><div class="kr-l"><p>${first ? '"Eddy Jr.? Kemal. There is one king of spice, jongen. It says so on my van. Your oom Gerrit came by, soaking wet, with a very good lawyer. He told me where all your customers live."' : k.end && k.end.won ? '"You had one good season. One. I bought more vans."' : k.end ? '"The crown fits me, jongen. Come and try to take it off."' : '"Changed your mind, jongen? The van still says king."'}</p>
        <p><b>Four weeks, ${N} districts.</b> Each has a bar: above 50 it is yours. Every Maandag Kemal pushes one of them. Push back with a raid there, one of his trucks on the A10, a gunst for a local, or a week of lower prices. Filled orders hold the rest.</p>
        <p><b>Hold ${KR.need} at the end:</b> the crown, ${fmt(KR.prize)} and a legacy star.<br><b>Lose:</b> his districts pay 25% less for a season and your Top 10 sticker does nothing. You keep every joint.${st > 1 ? `<br><b>Kemal is ${Math.round((st - 1) * 100)}% stronger this time.</b>` : ''}</p></div>
        <div class="kr-b"><button class="no">Not this season</button><button class="go">Come and get it</button></div>`;
    } else {
      const E = k.end;
      el.innerHTML = `<div class="kr-k">De Kroon van Kaasland · season ${E.n} · the final count</div><div class="kr-t">${E.won ? '👑 The crown is yours' : 'Kemal wears the crown'}</div><div class="kr-l"><div style="margin:4px 0 10px">${bars({ tgt: null }, E.s)}</div><p>You hold <b>${E.held} of ${E.of}</b> districts. ${E.won ? `<b>+${fmt(KR.prize)}</b> and a legacy star.` : `You needed ${KR.need}.`}</p>
        <p>${E.won ? 'Kemal: "Fine. King of Kaasland. I am still king of Zaandam. And of the A8."' : `Kemal: "One king, jongen. I said it." ${k.pen ? `${k.pen.ids.map((i) => BY[i].name).join(', ')} pay${k.pen.ids.length > 1 ? '' : 's'} 25% less until day ${k.pen.until}, and the Top 10 sticker does nothing. ` : ''}Your joints are all still yours.`}</p><p><small>A week without Kemal now. He calls again on Maandag.</small></p></div>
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

  return { onDay, raid, kaping, gunst, cut, begin, skip, sold, groupSold, bias, groupBias, noSticker, cardHTML, bind, todo, side, map, note, stories, due, show, close, update, on, isOpen: () => open, ensure: S, distOf, KR, DIST };
}
