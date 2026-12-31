// De Kaaskamer (2026-12-27, design/7 part 2): the parliament in Den Kaas. Every second Donderdag it votes on one law about spice, and the
// outcome counts until the next vote. 15 seats, 5 parties of 3; 8 is a majority. Each party gives Eddy its three seats for something he
// already knows how to do (PARTY). A party he leaves alone gives him each seat 3 times in 10. The day before the vote De Nette Heeren buy
// back one party he won, unless he raided one of their joints in these two weeks; doing it again wins it back.
//  The odds of these numbers (40.000 votes a case): 2 parties 10%, 3 parties 58%, 4 parties sure; with a raid on the Heeren 81% / sure.
//  Losing costs two weeks of bother (about 5% of the income, or something small in the way), never joints, money or weapons.
//  "Stay out of politics" is a button: no vote, no law, no loss. The card brings him back in.
//  How it starts: Johan rings about it once Het Achterkamertje is Eddy's (js/denkaas.js, call 'vote').
// The laws are read by the rest of the game with law(id): 1 Eddy won it, -1 the Heeren did, 0 not in force (main.js, near createKaaskamer).
// state.kamer = { phase: 'on' | 'out', n, begin, vote (day), law, did: { [party]: 1 }, gave, bought, raid (joint id), fine (why), seen: [laws had],
//                 eff: { law, win, until } | null, last: { law, win, seats: { [party]: 0-3 }, day, bought, seen } | null, hist: [] }
import { M } from './schaal.js';
import { registerSave } from './save.js';
registerSave('kamer');

export const KK = { term: 14, day: 3 /* Donderdag */, first: 5, need: 8, seats: 3, chance: 0.3, giftMin: 500 * M, giftMax: 10000 * M, giftPart: 0.4, groen: [50, 500, 0.25], cheeses: 12, cheeseNeed: 8, accijns: 0.05, uit: 0.4, lunch: 1000 * M };
// uit: the chance of an open seat once Johan is out and the Heeren have lost their man inside; lunch: what Johan's lunches cost a vote when he works for Eddy (js/denkaas.js)
// giftPart: the donation, as a part of what the clients paid last night (playtest 2026-12-31: 3% of the bank was W 230.000 for a law worth W 40.000).
// 5% on two weeks of trade is 0.7 of a night's pay, a lost vote costs the same: three of the five seats he still needs are worth about 0.4
// the order they sit in, left to right as in the real one
export const PARTY = [
  { id: 'groen', name: 'Groen Kruid', col: '#3f9a44', want: 'a delivery of Groene Shoarma', who: 'Fractieleider Fleur Munt', say: 'We are against meat. We are for Groene Shoarma. It is a nuanced position.' },
  { id: 'kaas', name: 'Partij van de Kaas', col: '#e0a020', want: 'a favour for somebody in any buurt', who: 'Fractieleider Truus Belegen', say: 'Help one of our people with something small. We hear about it. We hear about everything.' },
  { id: 'boer', name: 'Boer & Bord', col: '#7a9a2a', want: 'a trailer of kaas, brought to Den Kaas', who: 'Fractieleider Teun Hek', say: 'Twelve kazen, one trailer. If you can drive, you can govern.' },
  { id: 'orde', name: 'Orde & Netheid', col: '#2a4a9a', want: 'no fine and no police chase until the vote', who: 'Fractieleider mr. Streng', say: 'We read everybody\'s file, meneer. Keep yours thin.' },
  { id: 'friet', name: 'Vrije Friet Partij', col: '#d8602a', want: 'a donation', who: 'Fractieleider Bob Fritter', say: 'Freedom isn\'t free. There is a price list.' },
];
export const LAWS = {
  accijns: { name: 'De Kruidenaccijns', what: 'What happens to the tax on spice?', win: 'Everybody pays you 5% more a kilo.', lose: 'Everybody pays you 5% less a kilo.', head: ['TAX ON SPICE GOES DOWN', 'TAX ON SPICE GOES UP'] },
  parkeer: { name: 'De Parkeerwet', what: 'Do spice vans get a parking permit?', win: 'A spice permit: your vans park for free in every paid bay.', lose: 'Parking fines are doubled, and the scan car comes twice as fast.', head: ['SPICE VANS PARK FOR FREE', 'PARKING FINES DOUBLED'] },
  camera: { name: 'Wet Cameratoezicht', what: 'More cameras, or fewer?', win: 'No flitsers on the A10, and the police on the street give up sooner.', lose: 'A flitser on nearly every ride, and the police on the street look for you longer.', head: ['CAMERAS GO OFF', 'CAMERAS EVERYWHERE'] },
  venster: { name: 'Wet Venstertijden', what: 'When may trucks be in the street?', win: 'Your trucks come an hour earlier: more time at the dock.', lose: 'Your trucks leave an hour earlier: less time at the dock.', head: ['TRUCKS MAY COME EARLIER', 'TRUCKS OUT AN HOUR EARLIER'] },
  wapen: { name: 'De Wapenwet', what: 'What does "sports equipment" cost?', win: 'Everything at Pandjeshuis Spasibo is 20% cheaper.', lose: 'Ammo at Pandjeshuis Spasibo costs 30% more.', head: ['SPORTS SHOPS CHEER', 'AMMUNITION TAX PASSED'] },
  vest: { name: 'De Vestwet', what: 'Who may wear body armour?', win: 'Your armour takes one extra hit in every raid.', lose: 'One in four of their guards wears a vest: one hit more.', head: ['BETTER VESTS FOR SHOPKEEPERS', 'GUARDS MAY WEAR VESTS'] },
};
const LAW_IDS = Object.keys(LAWS), P = Object.fromEntries(PARTY.map((p) => [p.id, p])), BUY = ['groen', 'kaas', 'boer', 'friet']; // a clean record can't be bought back
const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const rng32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hashStr = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const days = (n) => `${n} day${n === 1 ? '' : 's'}`;
const B = 'class="b95" style="min-height:44px;min-width:44px;padding:0 14px;margin:4px 6px 0 0;font-weight:bold"';

// deps: state, econ, addMoney(n), toast, save, weekday(d) 0 = Maandag, joints() -> the Heeren's joints Eddy owns, jointName(id), way(id) the route
//       to a raid there, ride() -> null | why not (Boer & Bord's trailer: main.js), openTab(t), openKrant(), beep, changed()
export function createKaaskamer(deps) {
  const { state, econ } = deps, day = () => econ.ensure().day;
  const jo = () => (deps.johan ? deps.johan() : null), chance = () => (jo() === 'uit' ? KK.uit : KK.chance);
  const S = () => { const k = state.kamer; return k && typeof k === 'object' ? k : null; };
  const live = () => { const k = S(); return !!state.finale && !!k && k.phase === 'on'; };
  const left = (k = S()) => k.vote - day();
  const save = () => { if (deps.save) deps.save(); };
  // the next Donderdag at least `min` days on (without a calendar: exactly min)
  const nextVote = (from, min) => { for (let i = min; i < min + 7; i++) if (deps.weekday(from + i) === KK.day) return from + i; return from + min; };

  function term(k, d, vote) { // a new law on the table
    k.n = (k.n | 0) + 1; k.begin = d; k.vote = vote; k.did = {}; k.gave = 0; k.ask = null; k.bought = null; k.raid = null; k.fine = null;
    k.seen = Array.isArray(k.seen) ? k.seen : []; let open = LAW_IDS.filter((x) => !k.seen.includes(x)); if (!open.length) { k.seen = k.law ? [k.law] : []; open = LAW_IDS.filter((x) => !k.seen.includes(x)); }
    k.law = k.n === 1 ? 'accijns' : open[Math.floor(rng32(hashStr(`kamer#${k.n}#${d}`))() * open.length)]; k.seen.push(k.law); // the first one is the one everybody understands
  }
  function start() { if (S()) return; const k = state.kamer = { phase: 'on', n: 0, seen: [], hist: [], eff: null, last: null }, d = day(); term(k, d, nextVote(d, KK.first)); save(); if (deps.changed) deps.changed(); deps.toast('DE KAASKAMER', `On Donderdag, day ${k.vote}, they vote on <b>${LAWS[k.law].name}</b>. Win ${KK.need} of the 15 seats. It is all on your pc: <b>De Kaaskamer</b>.`, 7); }
  function out() { const k = S(); if (!k || k.phase === 'out') return; k.phase = 'out'; save(); if (deps.changed) deps.changed(); deps.toast('DE KAASKAMER', 'Eddy stays out of politics. No votes, no new laws. Johan is disappointed, but not angry.', 4.5); }
  function back() { const k = S(); if (!k || k.phase !== 'out') return; const d = day(); k.phase = 'on'; term(k, d, nextVote(d, KK.first)); save(); if (deps.changed) deps.changed(); deps.toast('DE KAASKAMER', `Back at the table. The next vote is on day ${k.vote}: <b>${LAWS[k.law].name}</b>.`, 4.5); }

  // ---- what wins a party
  const has = (k, id) => (id === 'orde' ? !k.fine : !!k.did[id] && k.bought !== id);
  const sure = (k = S()) => PARTY.filter((p) => has(k, p.id)).length * KK.seats;
  function won(id, line) {
    if (!live()) return false; const k = S(); if (has(k, id)) return false; const again = k.bought === id; k.did[id] = 1; if (again) k.bought = null; save();
    setTimeout(() => deps.toast(`🏛 ${P[id].name.toUpperCase()}`, `${line} ${again ? 'They are yours again' : 'Their three seats are yours'}: ${sure(k)} sure, ${KK.need} needed.`, 5), 2200); return true;
  }
  const gunst = () => won('kaas', 'Truus Belegen heard about your favour.');
  const ask = () => { const r = econ.ensure().report; return Math.min(KK.giftMax, Math.max(KK.giftMin, Math.round(((r && r.paid) || 0) * KK.giftPart / (100 * M)) * 100 * M)); };
  const gift = (k = S()) => (k ? k.ask || (k.ask = ask()) : ask()) * (k && k.gave ? 2 : 1); // one price a term, and the second time they know he pays
  function donate(el) { const k = S(), n = gift(k); if (!live() || has(k, 'friet')) return null; if (state.money < n) return `The Vrije Friet Partij wants ${fmt(n)}.`; deps.addMoney(-n, el); k.gave = (k.gave | 0) + 1; won('friet', `Bob Fritter counted ${fmt(n)} twice.`); return null; }
  const groenKg = () => Math.max(KK.groen[0], Math.min(KK.groen[1], Math.round(econ.dayKg() * KK.groen[2] / 25) * 25));
  function groen() {
    const k = S(); if (!live() || has(k, 'groen')) return null; const e = econ.ensure(), cur = econ.blendOf('groen'), kg = groenKg();
    if (!(cur.kg >= kg)) return `Groen Kruid wants ${kg} kg Groene Shoarma. You have ${Math.floor(cur.kg || 0)} kg: mix some in the Mengkamer.`;
    cur.kg -= kg; if (cur.kg <= 0) delete e.blends.groen; else e.blends.groen = cur; won('groen', `${kg} kg went to their canteen.`); return null;
  }
  function kaas(n) { // the trailer came in with n cheeses (main.js, js/aanhanger.js)
    if (!live()) return; if (n >= KK.cheeseNeed) { won('boer', `Teun Hek counted ${n} of ${KK.cheeses} kazen.`); return; }
    setTimeout(() => deps.toast('BOER & BORD', `Teun Hek counted ${n} of ${KK.cheeses} kazen. He wanted ${KK.cheeseNeed}. "The rest is on the A10, I heard it on the radio." Another day, another trailer.`, 5.5), 2200);
  }
  function fined(why) { if (!live()) return; const k = S(); if (k.fine) return; k.fine = why; save(); setTimeout(() => deps.toast('🏛 ORDE & NETHEID', `They read it in your file: ${why}. Their three seats are gone until the next vote.`, 5), 5200); }
  function raid(id) { // main.js econ onRaid: any raid on one of theirs, the first or a remix
    if (!live()) return; const k = S(); if (k.raid) return; k.raid = id; save();
    setTimeout(() => deps.toast('DE NETTE HEEREN', `They are counting their chairs in ${deps.jointName(id)}. No time to buy anybody back before this vote.`, 5), 2600);
  }

  // ---- the day roll: the Heeren go shopping the day before, the vote is on the day itself (before the kitchens open)
  function onDay(d) {
    const k = S(); if (!k || !state.finale) return; if (k.eff && d >= k.eff.until) k.eff = null; if (k.phase !== 'on') return;
    if (d >= k.vote) { count(k, d); return; }
    if (d === k.vote - 1 && jo() === 'in') { if (!BUY.some((id) => has(k, id))) return; deps.addMoney(-Math.min(KK.lunch, Math.max(0, state.money))); deps.toast('JOHAN', `He had lunch with everybody the Heeren wanted to have lunch with. Nobody was bought back. The bill: ${fmt(KK.lunch)}. "There was turbot, Eddy."`, 6); return; }
    if (d === k.vote - 1) {
      const L = BUY.filter((id) => has(k, id)); if (k.raid || !L.length) return;
      k.bought = L[Math.floor(rng32(hashStr(`heeren#${k.n}#${k.begin}`))() * L.length)]; save();
      deps.toast('DE NETTE HEEREN', `They had lunch with <b>${P[k.bought].name}</b>: those three seats are open again. <b>The vote is tomorrow.</b> Do it again today and you have them back.`, 8, { top: true, go: () => deps.openTab('kamer'), goLabel: 'De Kaaskamer' });
    }
  }
  // a party the Heeren bought back is where it was before Eddy came by: its seats are open, not lost (playtest 2026-12-31: one party won and
  // bought back left him at 1 in 10, doing nothing at all at 3 in 10)
  function count(k, d) {
    const r = rng32(hashStr(`stem#${k.n}#${k.begin}`)), seats = {}; let n = 0;
    for (const p of PARTY) { let s = 0; for (let i = 0; i < KK.seats; i++) { const x = r(); if (has(k, p.id) || (!(p.id === 'orde' && k.fine) && x < chance())) s++; } seats[p.id] = s; n += s; }
    const win = n >= KK.need; k.last = { law: k.law, win, seats, n, day: d, bought: k.bought, seen: false }; k.eff = { law: k.law, win, until: d + KK.term }; k.hist = [...(k.hist || []), { law: k.law, win, n, day: d }].slice(-12);
    term(k, d, nextVote(d, KK.term)); k.eff.until = k.vote; save(); if (deps.changed) deps.changed();
  }
  const law = (id) => { const k = state.finale && S(), e = k && k.eff; return e && e.law === id ? (e.win ? 1 : -1) : 0; };
  const payMul = () => 1 + KK.accijns * law('accijns');

  // ---- what the player sees: the seats as a half circle (sure, open, gone), the same on the pc and on the card
  function seatsSVG(cell, anim) { // cell(party index, seat) -> { fill, stroke }
    const pt = []; for (const [n, rad] of [[4, 34], [5, 53], [6, 72]]) for (let i = 0; i < n; i++) { const a = Math.PI * (1 - (i + 0.5) / n); pt.push([a, 90 + Math.cos(a) * rad, 82 - Math.sin(a) * rad]); }
    pt.sort((a, b) => b[0] - a[0] || a[2] - b[2]);
    return `<svg viewBox="0 0 180 92" style="width:min(300px,78vw);height:auto;display:block;margin:2px auto" aria-hidden="true">${pt.map(([, x, y], i) => { const c = cell(Math.floor(i / 3), i % 3); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="7.4" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.8"${c.dash ? ' stroke-dasharray="3 2"' : ''}${anim ? ` style="opacity:0;animation:kkSeat .35s ${(0.5 + i * 0.13).toFixed(2)}s forwards"` : ''}/>`; }).join('')}<text x="90" y="86" text-anchor="middle" font-family="Segoe UI,Arial" font-weight="700" font-size="15" fill="#3a2000">${cell.mid || ''}</text></svg>`;
  }
  const planCell = (k) => Object.assign((p, s) => { const q = PARTY[p]; return has(k, q.id) ? { fill: q.col, stroke: '#3a2000' } : q.id === 'orde' && k.fine ? { fill: '#5a5a66', stroke: '#2a2a32' } : { fill: '#fff', stroke: q.col, dash: 1 }; }, { mid: `${sure(k)} / ${KK.need}` });
  const voteCell = (L) => Object.assign((p, s) => { const q = PARTY[p], mine = s < L.seats[q.id]; return mine ? { fill: q.col, stroke: '#3a2000' } : { fill: '#5a5a66', stroke: '#2a2a32' }; }, { mid: String(L.n) });
  const odds = (k) => { const s = sure(k), open = PARTY.filter((p) => !has(k, p.id) && !(p.id === 'orde' && k.fine)).length * KK.seats, q = KK.need - s; if (q <= 0) return 1; let pr = 0; for (let i = q; i <= open; i++) { let c = 1; for (let j = 0; j < i; j++) c = c * (open - j) / (j + 1); pr += c * chance() ** i * (1 - chance()) ** (open - i); } return pr; };
  const effLine = (k) => (k.eff ? `<b>${LAWS[k.eff.law].name}</b>, until day ${k.eff.until}: ${k.eff.win ? LAWS[k.eff.law].win : LAWS[k.eff.law].lose}` : '');
  function html() {
    const k = S(); if (!k) return ''; const eff = k.eff ? `<div class="well" style="margin-bottom:8px;background:${k.eff.win ? '#eefbe8' : '#fdeee8'}"><b style="color:${k.eff.win ? '#1d6b28' : '#8a1c0c'}">In force now.</b> ${effLine(k)}</div>` : '';
    if (k.phase === 'out') return `${eff}<div class="well"><b>You stay out of politics.</b> No votes and no new laws: nothing to win, nothing to lose.<br><button ${B} data-kk="back">Back to the table</button></div>`;
    const L = LAWS[k.law], n = left(k), s = sure(k), J = deps.joints(), eve = n === 1;
    const does = { // [the state of it, a button]
      kaas: has(k, 'kaas') ? 'Done.' : 'Anybody with an orange <b>!</b> in any district.',
      friet: has(k, 'friet') ? 'Done.' : `<button ${B} data-kk="gift">Donate ${fmt(gift(k))}</button>`,
      groen: has(k, 'groen') ? 'Done.' : (() => { const kg = groenKg(), got = Math.floor(econ.blendOf('groen').kg || 0); return got >= kg ? `<button ${B} data-kk="groen">Send ${kg} kg (you have ${got})</button>` : `${kg} kg, you have ${got}. <button ${B} data-kk="meng">Mengkamer</button>`; })(),
      boer: has(k, 'boer') ? 'Done.' : (() => { const why = deps.ride ? deps.ride(true) : null; return why ? `<small>${why}</small>` : `<button ${B} data-kk="ride">Hook up the trailer</button><br><small>Den Kaas by the A10 and the A4. ${KK.cheeses} kazen: a knock costs two, a bend too fast costs one. ${KK.cheeseNeed} must arrive. It is also today's delivery run.</small>`; })(),
      orde: k.fine ? `<span style="color:#8a1c0c">Gone: ${k.fine}.</span>` : 'Clean so far.',
    };
    const row = (p) => { const h = has(k, p.id), gone = k.bought === p.id; return `<div class="kk-row" style="border-left-color:${p.col}"><div><b>${p.name}</b>${h ? ` <b style="color:#1d6b28">✔ 3 seats</b>` : gone ? ' <b style="color:#8a1c0c">bought by the Heeren</b>' : ''}<br><small>${p.who}: "${p.say}"</small></div><div>${h ? '' : `Wants ${p.want}.${gone ? ' <b>Again, today.</b>' : ''}<br>`}${does[p.id]}</div></div>`; };
    const pr = odds(k), say = pr >= 1 ? 'Enough, if it stays like this.' : pr > 0.55 ? 'More likely than not.' : pr > 0.25 ? 'It could go either way.' : pr > 0.08 ? 'Not likely yet.' : 'Hardly a chance yet.';
    return `${eff}<div class="well" style="margin-bottom:8px;background:#fff8e4;border:2px solid #b07a10"><b style="color:#7a4a00">🏛 ON THE TABLE: ${L.name.toUpperCase()}</b> · the vote is ${n <= 0 ? 'today' : eve ? '<b>tomorrow</b>' : `on Donderdag, in <b>${days(n)}</b>`}<br>${L.what}
      <div style="margin:4px 0"><b style="color:#1d6b28">You win:</b> ${L.win}<br><b style="color:#8a1c0c">They win:</b> ${L.lose}<br><small>It counts until the vote after this one.</small></div>
      ${seatsSVG(planCell(k))}<div style="text-align:center"><b>${s} of the 15 seats are sure.</b> ${KK.need} is a majority. ${say}<br><small>Filled: yours. Open: ${Math.round(chance() * 10)} in 10 each. Grey: theirs.</small></div></div>
      <style>.kk-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:center;padding:7px 10px;margin:0 0 6px;background:#fffdf6;border:1px solid #d8c49a;border-left:7px solid #888;border-radius:6px;line-height:1.35}@media(max-width:620px){.kk-row{grid-template-columns:1fr;gap:4px}}</style>
      ${PARTY.map(row).join('')}
      <div class="well" style="margin-top:4px"><b>De Nette Heeren</b> ${jo() === 'in' ? `can buy nobody back: Johan works for you. The day before every vote he has lunch with all of them, ${fmt(KK.lunch)}.` : k.raid ? `are busy with ${deps.jointName(k.raid)}. They buy nobody back this time.` : `${eve ? 'have been shopping.' : 'buy back one party you won, the day before the vote: its seats are open again. A raid on one of their joints in these two weeks keeps them busy.'}<br>${J.map((id) => `<button ${B} data-kk="raid" data-id="${id}">Raid ${deps.jointName(id)}</button>`).join('')}`}</div>
      <div style="margin-top:8px"><button ${B} data-kk="out">Stay out of politics</button><br><small>No votes, no new laws, nothing lost. You can come back whenever you like.</small></div>`;
  }
  function bind(body, rerender) {
    body.querySelectorAll('[data-kk]').forEach((b) => b.onclick = () => { const a = b.dataset.kk; let m = null;
      if (a === 'raid') return deps.way(b.dataset.id); if (a === 'meng') return deps.openTab('meng');
      if (a === 'ride') m = deps.ride(); else if (a === 'gift') m = donate(b); else if (a === 'groen') m = groen(); else if (a === 'out') out(); else if (a === 'back') back();
      if (m) deps.toast('DE KAASKAMER', m, 4); if (rerender) rerender(); });
  }
  function report() { const k = live() && S(); if (!k) return ''; const n = left(k); return `<div class="well" data-kkcard style="margin-bottom:8px;background:#fff8e4;border:2px solid #b07a10"><b style="color:#7a4a00">🏛 DE KAASKAMER</b> · ${LAWS[k.law].name}, the vote is ${n === 1 ? 'tomorrow' : `in ${days(n)}`}. <b>${sure(k)} seats sure, ${KK.need} needed.</b>${k.eff ? `<br><small>In force now: ${effLine(k)}</small>` : ''}<br><button ${B} data-kkopen>De Kaaskamer</button></div>`; }
  const reportBind = (body) => body.querySelectorAll('[data-kkopen]').forEach((b) => b.onclick = () => deps.openTab('kamer'));
  function todo() { // the last days before the vote only: it is not a second day plan
    if (!live()) return null; const k = S(), n = left(k); if (n > 5 || sure(k) >= KK.need) return null;
    return k.bought ? `De Kaaskamer: the Heeren bought ${P[k.bought].name}. The vote is tomorrow: ${sure(k)} seats sure, ${KK.need} needed.` : `De Kaaskamer votes on ${LAWS[k.law].name} ${n === 1 ? 'tomorrow' : `in ${days(n)}`}: ${sure(k)} seats sure, ${KK.need} needed.`;
  }
  function side() { const k = state.finale && S(); if (!k) return null; const w = (k.hist || []).filter((h) => h.win).length, t = (k.hist || []).length; return (k.phase === 'out' ? 'You stay out of politics. The way back is on your pc.' : `${LAWS[k.law].name}: the vote is on day ${k.vote}. ${sure(k)} seats sure, ${KK.need} needed.`) + (t ? ` Won ${w} of the last ${t}.` : ''); }
  function stories(d) { // the Krant
    const k = state.finale && S(), L = k && k.last; if (L && L.day === d) return [{ p: 9.4, head: LAWS[L.law].head[L.win ? 0 : 1], body: `De Kaaskamer voted on ${LAWS[L.law].name}: ${L.n} of the 15 seats followed Eddy & Zn. ${L.win ? 'Jonkheer Pieter-Bas van Brie called it "regrettable" and ordered another coffee.' : 'Jonkheer Pieter-Bas van Brie called it "a victory for good taste".'}` }];
    if (k && k.bought && k.vote - 1 === d) return [{ p: 8.2, head: `LUNCH FOR ${P[k.bought].name.toUpperCase()}`, body: 'Three members were seen at a long table with four gentlemen without socks. Nobody discussed the vote, said everybody.' }];
    return [];
  }

  // ---- the card on the morning of the vote (main.js shows it once Eddy is free on the street)
  let el = null, open = false, openAt = 0;
  const due = () => { const k = state.finale && S(); return !!(k && k.last && !k.last.seen); };
  function show() {
    if (open || !due()) return; const k = S(), L = k.last, W = LAWS[L.law];
    if (!el) { css(); el = document.createElement('div'); el.id = 'kamerCard'; document.body.appendChild(el); for (const ev of ['pointerdown', 'mousedown', 'touchstart']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }); }
    el.innerHTML = `<div class="k">De Kaaskamer · the vote on ${W.name}</div><div class="t">${L.win ? '🏛 Aangenomen: the law is yours' : '🏛 The Heeren win this one'}</div>
      <div class="l">${seatsSVG(voteCell(L), true)}<p style="text-align:center"><b>${L.n} of the 15 seats</b> voted with you. ${KK.need} was enough.</p><p><small>${PARTY.map((p) => `${p.name} ${L.seats[p.id]}`).join(' · ')}</small></p>
      <p><b>${L.win ? W.win : W.lose}</b><br>Until day ${k.eff ? k.eff.until : L.day + KK.term}.</p><p>${k.phase === 'on' ? `Next on the table: <b>${LAWS[k.law].name}</b>, day ${k.vote}.` : ''}</p></div>
      <div class="b"><button class="pc">See the next law</button><button class="go">Ok</button></div>`;
    el.querySelector('.go').onclick = () => close(); el.querySelector('.pc').onclick = () => { if (close()) deps.openTab('kamer'); };
    el.style.display = 'flex'; open = true; openAt = performance.now(); state.inPC = true;
    if (deps.beep) setTimeout(() => (L.win ? [523, 659, 784, 1046] : [330, 262, 196]).forEach((f, i) => setTimeout(() => deps.beep(f, 0.16, 'triangle', 0.05), i * 140)), 2300);
  }
  function close(force) { if (!open || (!force && performance.now() - openAt < 350)) return false; open = false; el.style.display = 'none'; state.inPC = false; const k = S(); if (k && k.last) k.last.seen = true; save(); return true; }
  function css() {
    if (document.getElementById('kamer-css')) return; const st = document.createElement('style'); st.id = 'kamer-css';
    st.textContent = `#kamerCard{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:58;box-sizing:border-box;width:min(520px,calc(100vw - 28px));max-height:calc(100vh - 28px);display:none;flex-direction:column;padding:16px 18px;border-radius:18px;color:#3a2000;font:400 14px/1.45 "Segoe UI",Tahoma,Arial,sans-serif;background:linear-gradient(180deg,#fffaf0,#fdeec8 50%,#f8dfa6 52%,#fdf0cf);box-shadow:0 0 0 2px #c8901c,0 14px 34px rgba(60,30,0,.5)}
#kamerCard .k{font-size:11px;font-weight:700;letter-spacing:.06em;color:#8a5a08;text-transform:uppercase}#kamerCard .t{font:700 22px "Segoe UI",Tahoma,Arial;color:#5a2e00}#kamerCard .l{margin:8px 0 10px;overflow-y:auto;min-height:0}#kamerCard .l p{margin:0 0 8px}#kamerCard .b{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}
#kamerCard button{font:600 14px "Segoe UI",Tahoma,Arial;color:#3a2000;border:1px solid #b07a10;border-radius:10px;min-height:36px;padding:6px 16px;background:linear-gradient(180deg,#fff 0%,#fdf3dc 48%,#f3dfb0 52%,#fbf0d4 100%);cursor:pointer}#kamerCard button.go{background:linear-gradient(180deg,#fff1c8,#ffd27a 22%,#f2b84b 49%,#df8d1c 51%,#eda43a 80%,#ffc865)}body.touch #kamerCard button{min-height:46px;padding:6px 20px}
@keyframes kkSeat{to{opacity:1}}@media (max-height:480px){#kamerCard{padding:10px 14px;font-size:13px}#kamerCard .t{font-size:17px}#kamerCard svg{width:200px!important}}`; document.head.appendChild(st);
  }
  if (typeof addEventListener === 'function') addEventListener('keydown', (e) => { if (!open || !['KeyE', 'Enter', 'Space', 'Escape', 'NumpadEnter'].includes(e.code)) return; if (e.code !== 'KeyE' && e.code !== 'Escape' && el.contains(document.activeElement)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) close(); }, true);
  const update = () => { if (open && !state.inPC) close(true); }; // something else took the screen over

  return { start, out, back, onDay, gunst, donate, groen, kaas, fined, raid, law, payMul, html, bind, report, reportBind, todo, side, stories, due, show, close, update, on: live, visible: () => !!(state.finale && S()), isOpen: () => open, wantsRide: () => live() && !has(S(), 'boer'), sure, odds, left, gift, S };
}
