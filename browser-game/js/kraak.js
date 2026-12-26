// De Grote Kraak (design 6-grote-kraak.md, part 1): one big job with Eddy's own money on the table. The first one, De Kruidenveiling in
// Aalsmeer, opens the moment De Gouden Molen is finished, also in the middle of a season of De Kroon, and stays open until it is done.
// After that it comes back in a free week between two seasons, KRAAK.gap days after the last one at the earliest.
//   the plan      on top of the Plannenbord: the stake (paid at once, never paid back), two Naknikim and a post for each (js/kraakpost.js)
//   preparations  at most two, one day each, both optional: the floor plan (a Nachtklus in a Lampas joint: guards' sight cones and a second
//                 door) and the flower truck (a kaping on the A10, js/kaping.js TRUCKS.veiling: Eddy starts inside, past the first guard)
//   the night     js/levels/veilinghal.js through js/mission.js (HEIST.kind 'kraak'). One night, no second try. What is in the van counts
//   after         every crate is worth stake.pays / crates. A Naknik left behind sits at the police station for a week (js/crew.js jail)
// The money was worked out first (scratch kraak.py) and checked with a bot that plays the hall: see docs/decisions.md.
// state.kraak = { told, n, last, plan: { st, paid, crew: [{ name, post }], prep: { plan, truck }, joint } | null, clock, end: { day, ... }, hist }
import { M } from './schaal.js';
import { registerSave } from './save.js';
import { POSTS, callsOf, POLITIE } from './kraakpost.js';
import { BAIL } from './crew.js';
registerSave('kraak');

export const KRAAK = { gap: 21, bureau: 7 };
export const STAKES = {
  klein: { name: 'Klein', pay: 10000 * M, pays: 35000 * M, crates: 9, guards: 10 },
  groot: { name: 'Groot', pay: 30000 * M, pays: 100000 * M, crates: 14, guards: 14 },
};
const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
export const payout = (st, crates) => { const S = STAKES[st]; return Math.round(S.pays * Math.min(S.crates, crates) / S.crates / 1000) * 1000; };

// deps: state, econ, addMoney(n), toast, save, crew() (js/crew.js), season() (a season of De Kroon runs), joints() -> [{ id, name }] the Lampas
//   joints he can break into, choice, dialogue, tools() -> { bag, shoes, nv }, enter(id, heist), blocked() -> why not today | null, truckGo(done) -> why not |
//   null, isNight, waitNight, openPlan, covered() (the loading card is up), refresh()
export function createKraak(deps) {
  const { state, econ } = deps;
  const day = () => econ.ensure().day;
  const S = () => {
    if (!state.finale) return null; // New Game+: the hall waits for the next ending
    let k = state.kraak; if (!k || typeof k !== 'object') k = state.kraak = { told: 0, n: 0, last: 0, plan: null, clock: false, end: null, hist: [] };
    if (k.plan && !STAKES[k.plan.st]) k.plan = null; return k;
  };
  const open = () => { const k = S(); return !!k && !deps.running() && (!!k.plan || !k.n || (!deps.season() && day() - k.last >= KRAAK.gap)); };
  const plan = () => { const k = S(); return k && k.plan; };
  const crewAll = () => deps.crew().ensure().filter((m) => !m.temp);
  const pick = (c) => (c && c.name ? crewAll().find((m) => m.name === c.name && !m.away) : null);
  const picked = () => plan().crew.filter((c) => pick(c) && POSTS[c.post]);
  const need = () => Math.min(2, crewAll().filter((m) => !m.away).length);

  function stake(st) {
    const s = STAKES[st], k = S(); if (!s || !k || k.plan || !open()) return;
    if (state.money < s.pay) { deps.toast('DE GROTE KRAAK', `Kevin: "${fmt(s.pay)}, boss. In cash. You are ${fmt(s.pay - state.money)} short."`, 3.5); return; }
    deps.closePC(); deps.choice('Kevin', `"${s.name}: you put in <b>${fmt(s.pay)}</b>. ${s.crates} crates of saffron, together worth <b>${fmt(s.pays)}</b>. About ${s.guards} guards. The money is gone tonight, boss, whatever happens: the buyers want to see it first."`, [`Put in ${fmt(s.pay)}`, 'Not yet'], (i) => {
      if (i !== 0 || S().plan || state.money < s.pay) { deps.openPlan(); return; }
      deps.addMoney(-s.pay); const best = crewAll().filter((m) => !m.away).sort((a, b) => callsOf(b) - callsOf(a) || b.mood - a.mood), P = ['uitkijk', 'sjouwer'];
      k.plan = { st, paid: s.pay, day: day(), crew: [0, 1].map((n) => ({ name: best[n] ? best[n].name : '', post: P[n] })), prep: { plan: 0, truck: 0 }, joint: null };
      const L = deps.joints(); if (L.length) k.plan.joint = L[hash(`kraak#${k.n}#${day()}`) % L.length].id;
      deps.save(); deps.toast('THE MONEY IS ON THE TABLE', 'Kevin draws the hall on the Plannenbord. Prepare for a day or two, or go tonight.', 4); deps.openPlan(); });
  }

  // ---- preparation 1: a Nachtklus on the Plannenbord (js/heist.js extraTarget)
  function target() {
    const p = plan(); if (!p || p.prep.plan || !p.joint) return null; const j = deps.joints().find((x) => x.id === p.joint) || deps.joints()[0]; if (!j) return null;
    return { id: j.id, title: `The auction's floor plan · ${j.name}`, faction: 'lampas', kind: 'tekening', to: j.name, docs: [{ id: 'tekening', name: 'The floor plan', col: 0x2f8a4a }], guards: 'skeleton crew',
      note: '<b>For De Grote Kraak.</b> The guards of the auction play cards here, and one of them left his folder on the table. Get it into the van. An alarm is no problem, coming home without it is: then try again another night.',
      onEnd: (res) => { const q = plan(); if (q && (res.docs || []).includes('tekening')) { q.prep.plan = 1; deps.save(); deps.toast('YOU HAVE THE FLOOR PLAN', 'The guards\' sight cones will show on the floor, and there is a second way out: the dock door.', 5); } else deps.toast('NO FLOOR PLAN', 'The folder is still on that table. Try again another night, or go in without it.', 4.5); if (res.crates) deps.addHot(res.crates); } };
  }
  // ---- preparation 2: the flower truck on the A10
  function truck() {
    const p = plan(); if (!p || p.prep.truck) return; const why = deps.truckGo((k) => { const q = plan(); if (!q) return;
      if (k && k.crates && !k.seized) { q.prep.truck = 1; setTimeout(() => deps.toast('YOU HAVE THE TRUCK', 'Kevin parks it in a shed in Aalsmeer. On the night you ride in between the tulips and start inside the dock.', 5), 1600); } else setTimeout(() => deps.toast('NO TRUCK', 'Bloemenxpress drives every day. Try again tomorrow, or walk in through the front door.', 4.5), 1600);
      deps.save(); });
    if (why) deps.toast('NOT TODAY', why, 4);
  }

  // ---- the night
  function go() {
    const p = plan(); if (!p) return; const c = picked();
    if (c.length < need() || (c.length === 2 && (c[0].name === c[1].name || c[0].post === c[1].post))) { deps.toast('DE GROTE KRAAK', 'Kevin: "Two different Naknikim, two different posts, boss. I drew two little hats."', 3.5); return; }
    const why = deps.blocked(); if (why) { deps.toast('NOT TODAY', why, 4); return; }
    if (!deps.isNight()) { deps.closePC(); deps.choice('Kevin', '"They sell flowers in there until eight, boss. Wait until dark."', ['Wait until dark (20:30)', 'Not now'], (i) => { if (i === 0) { deps.waitNight(); go(); } else deps.openPlan(); }); return; }
    const s = STAKES[p.st], T = deps.tools(), k = S();
    deps.enter('veilinghal', { title: 'De Kruidenveiling', kind: 'kraak', day: day(), cap: 3 + (T.bag ? 1 : 0), lootN: s.crates, guards: s.guards + (k.n ? 1 : 0), cased: !!p.prep.plan, plan: !!p.prep.plan, truck: !!p.prep.truck, shoes: !!T.shoes, nv: !!T.nv, faction: 'veiling',
      crew: c.map((x) => ({ name: x.name, post: x.post, calls: callsOf(pick(x)) })), onEnd: ended });
  }
  function ended(res) {
    const k = S(), p = k && k.plan; if (!p) return; const s = STAKES[p.st], n = Math.min(s.crates, res.crates | 0), pay = payout(p.st, n), left = (res.crew || []).filter((c) => !c.out).map((c) => c.name);
    if (pay) deps.addMoney(pay); for (const nm of left) deps.crew().jail(nm, KRAAK.bureau);
    if (deps.xp) deps.xp('sluipen', n ? 30 + (res.loud ? 0 : 20) : 8, n ? 'De Grote Kraak.' : 'De Grote Kraak went wrong. You learned something.');
    if (econ.addRep) econ.addRep(n >= s.crates ? 400 : n ? 200 : 25);
    const clock = !k.clock && pay > p.paid; if (clock) k.clock = true;
    k.end = { day: day() + 1, st: p.st, n, of: s.crates, pay, paid: p.paid, loud: !!res.loud, died: !!res.died, left }; k.hist.push({ d: day(), st: p.st, n, pay }); if (k.hist.length > 12) k.hist.shift();
    k.n++; k.last = day(); k.plan = null; deps.save(); if (clock && deps.trophy) deps.trophy();
    const net = pay - p.paid, L = [`<b>${n} of ${s.crates}</b> crates of saffron in the van: <b>${fmt(pay)}</b>. You put in ${fmt(p.paid)}, so you ${net >= 0 ? `made <b style="color:#2a7d1c">${fmt(net)}</b>` : `lost <b style="color:#b8321e">${fmt(-net)}</b>`}.`];
    if (left.length) L.push(`${left.join(' and ')} ${left.length > 1 ? 'are' : 'is'} at the police station for a week. ${fmt(BAIL)} gets ${left.length > 1 ? 'each of them' : 'your Naknik'} out by tomorrow (Mengkamer, crew mood).`);
    if (clock) L.push('Kevin unscrewed the auction clock on his way out. It hangs in the warehouse.');
    const line = n >= s.crates ? '"Every crate, boss. EVERY crate. They will be selling tulips for a week."' : net >= 0 ? '"Not bad, boss. Not bad. My mother would have cried."' : n ? '"It happens, boss. We have some saffron. We have a lot of saffron, for people who cook at home."' : '"So. Boss. About the money."';
    const show = () => { if (deps.covered()) { setTimeout(show, 200); return; } deps.choice('Kevin', `${line}<br>${L.join('<br>')}`, ['Home'], () => { econ.advance('on De Grote Kraak'); deps.save(); if (deps.refresh) deps.refresh(); }); };
    show();
  }

  // ---- what the player sees
  const B = 'class="b95" style="min-height:44px;min-width:44px;padding:0 14px;margin:4px 6px 0 0;font-weight:bold"', SEL = 'style="min-height:44px;font-size:14px;padding:0 6px;margin:2px 4px 2px 0;max-width:46%"';
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n)), box = 'class="well" data-kraak style="margin-bottom:8px;background:#eef6e8;border:2px solid #2f8a4a"', Head = '<b style="color:#1f5a34">🌷 DE GROTE KRAAK</b> · De Kruidenveiling, Aalsmeer';
  function html() {
    const k = S(); if (!k) return ''; const p = k.plan;
    if (!open()) return k.n ? `<div ${box}>${Head}<br><small>Kevin: "They bought new locks, boss. Give them ${Math.max(1, KRAAK.gap - (day() - k.last))} more days${deps.season() ? ', and wait until the season is over' : ''}."</small></div>` : '';
    if (!p) return `<div ${box}>${Head}<br>The night before the big auction the saffron of half of Europe stands in one cold store. You put in your own money, take two of your Naknikim and go in at night. <b>One night, no second try. If it goes wrong, the money is gone.</b>
      <table class="list" style="margin:6px 0"><tr><th>Stake</th><th>You put in</th><th>Everything out is worth</th><th>To carry</th><th>Guards</th><th></th></tr>${Object.entries(STAKES).map(([id, s]) => `<tr><td><b>${s.name}</b></td><td>${fmt(s.pay)}</td><td><b>${fmt(s.pays)}</b></td><td>${s.crates} crates</td><td>about ${s.guards}</td><td><button ${B} data-kk="stake" data-id="${id}"${state.money < s.pay ? ' disabled' : ''}>${state.money < s.pay ? `${fmt(s.pay - state.money)} short` : 'Put it in'}</button></td></tr>`).join('')}</table>
      <small>Every crate counts for its share. After that you get as many days as you like to prepare.</small></div>`;
    const s = STAKES[p.st], free = crewAll().filter((m) => !m.away), pr = (ok, t, off, btn) => `<div style="margin:3px 0">${ok ? '<b style="color:#1d6b28">✓</b>' : '○'} ${ok ? t : off}${ok ? '' : ` ${btn}`}</div>`, why = deps.blocked();
    const slot = (n) => { const c = p.crew[n] || {}, m = pick(c), P = POSTS[c.post]; return `<div style="margin:4px 0"><select ${SEL} data-kksel="${n}" aria-label="Naknik ${n + 1}"><option value="">Who?</option>${free.map((x) => `<option value="${x.name}"${x.name === c.name ? ' selected' : ''}>${x.name} ${stars(x.skill)}${x.mood < 30 ? ' 😠' : ''}</option>`).join('')}</select><select ${SEL} data-kkpost="${n}" aria-label="Post ${n + 1}">${Object.entries(POSTS).map(([id, x]) => `<option value="${id}"${id === c.post ? ' selected' : ''}>${x.name}</option>`).join('')}</select><br><small>${m ? `<b>${callsOf(m)}×</b> a night${m.mood < 30 ? ' (bad mood: one less)' : ''}. ` : ''}${P ? `${P.text} Stands ${P.at}.` : ''}${c.post === 'chauffeur' && !p.prep.plan ? ' <b style="color:#a00">No use without the floor plan: the other door is shut.</b>' : ''}</small></div>`; };
    return `<div ${box}>${Head} · <b>${s.name}</b>: ${fmt(p.paid)} in, ${s.crates} crates worth <b>${fmt(s.pays)}</b>, about ${s.guards} guards
      <div style="margin:8px 0 2px"><b>Preparing</b> <small>(one day each, you can skip both)</small>${p.st === 'groot' && !(p.prep.plan + p.prep.truck) ? ' <small>Kevin: "Groot, with nothing prepared? I would not, boss. And I robbed a bakery once."</small>' : ''}</div>
      ${pr(p.prep.plan, 'The floor plan: you see the guards\' sight cones, and the dock door is a second way out.', '<b>The floor plan.</b> Shows the guards\' sight cones and opens a second way out.', `<small>${p.joint ? `A Nachtklus: ${(deps.joints().find((x) => x.id === p.joint) || { name: 'a Lampas joint' }).name}, in the list below.` : ''}</small>`)}
      ${pr(p.prep.truck, 'The flower truck: you start inside the dock, past the first guard.', '<b>The flower truck.</b> You ride in between the tulips and start past the first guard.', `<br><button ${B} data-kk="truck">Take the truck on the A10</button>`)}
      <div style="margin:8px 0 2px"><b>Your two Naknikim</b> <small>(they stand at their post, and you call on them)</small></div>${slot(0)}${slot(1)}
      <div style="margin:8px 0 2px"><button ${B} data-kk="go">${why ? 'Not today' : 'Tonight we go'}</button> <small>${why || `One night. When the alarm goes, the politie is there in ${POLITIE} seconds, and whoever is still at the post stays behind.`}</small></div></div>`;
  }
  function bind(body, rerender) {
    body.querySelectorAll('[data-kk]').forEach((b) => b.onclick = () => { const a = b.dataset.kk; if (a === 'stake') stake(b.dataset.id); else if (a === 'truck') truck(); else if (a === 'go') go(); else if (a === 'open') deps.openPlan(); });
    const set = (n, key, v) => { const p = plan(); if (!p) return; const o = p.crew[1 - n]; if (v && o && o[key] === v) o[key] = p.crew[n][key]; p.crew[n][key] = v; deps.save(); rerender(); }; // picking what the other one has swaps them
    body.querySelectorAll('[data-kksel]').forEach((b) => b.onchange = () => set(+b.dataset.kksel, 'name', b.value)); body.querySelectorAll('[data-kkpost]').forEach((b) => b.onchange = () => set(+b.dataset.kkpost, 'post', b.value));
  }
  const prepN = (p) => p.prep.plan + p.prep.truck;
  function cardHTML() { // the Dagrapport: short, the plan itself is on the Plannenbord
    if (!open()) return ''; const k = S(), p = k.plan; if (!p && k.told && day() - k.told > 3) return '';
    return `<div ${box}>${Head}<br>${p ? `${fmt(p.paid)} is on the table. ${prepN(p)} of 2 preparations done.` : `Kevin has a plan: you put in ${fmt(STAKES.klein.pay)} or ${fmt(STAKES.groot.pay)}, and come home with up to ${fmt(STAKES.groot.pays)}.`} <button ${B} data-kk="open">Open the Plannenbord</button></div>`;
  }
  const todo = () => { if (!open()) return null; const p = plan(); return p ? `De Grote Kraak: ${fmt(p.paid)} is on the table${prepN(p) < 2 ? `, ${prepN(p)} of 2 preparations done` : ' and you are ready'}. Go when you like, at night.` : S().n || day() - S().told > 7 ? null : 'De Grote Kraak: Kevin wants to rob the Kruidenveiling. The plan is on the Plannenbord.'; };
  const side = () => { const k = S(); if (!k) return null; const h = k.hist.at(-1), was = h ? ` Last time: ${h.n} crates, ${fmt(h.pay)}.` : ''; return k.plan ? `${STAKES[k.plan.st].name}: ${fmt(k.plan.paid)} is on the table. ${prepN(k.plan)} of 2 preparations done.` : open() ? `Kevin wants to rob De Kruidenveiling. Pick a stake on the Plannenbord.${was}` : `Kevin is waiting for the auction to forget you.${was}`; };
  function stories(d) { // the Krant
    const e = S() && state.kraak.end; if (!e || e.day !== d) return [];
    if (!e.n) return [{ p: 9.6, head: 'INBRAAK OP DE KRUIDENVEILING MISLUKT', body: 'Someone broke into the auction in Aalsmeer last night and left with nothing. "He was pushed over by a cart of tulips," says a guard. "Twice."' }];
    const all = e.n >= e.of; return [{ p: 9.7, head: all ? 'ALL THE SAFFRON IS GONE' : `${e.n} CRATES OF SAFFRON GONE IN AALSMEER`, body: `${all ? 'The big saffron auction opened this morning with an empty table.' : `This morning's saffron auction was shorter than planned: ${e.n} of ${e.of} crates are missing.`} ${e.loud ? 'The politie came in 75 seconds. "That is fast for us," says a spokesperson.' : 'Nobody saw a thing. The flower trains rode all night, as always.'}${e.left.length ? ` The politie holds ${e.left.length > 1 ? 'two small men' : 'a small man'} in a yellow vest, who only ask${e.left.length > 1 ? '' : 's'} for soup.` : ''}` }];
  }
  // ---- Kevin tells it once, when Eddy is free on the street (main.js updateKraak); later windows get one line
  const due = () => { const k = S(); return !!k && open() && !k.plan && (!k.told || (k.n > 0 && k.told < k.last + 1)); };
  function tell() {
    const k = S(); k.told = Math.max(1, day()); deps.save();
    if (k.n) { deps.toast('KEVIN', '"Boss. The auction has new saffron. And the same old locks." The plan is on the Plannenbord.', 5); return; }
    deps.dialogue([['Kevin', 'Boss. Boss. Not here. ...Okay, here. You know the flower auction in Aalsmeer?'], ['Eddy Jr.', 'Tulips, Kevin?'], ['Kevin', 'Saffron. Once a week they sell saffron. The night before, it all stands in one cold store. My cousin mops there.'],
      ['Eddy Jr.', 'And the catch?'], ['Kevin', 'The buyers want to see money first. Your money. And there are little trains in there, with flowers on. They do not stop, boss. My cousin has a limp.'], ['Kevin', 'I drew it all on the Plannenbord. Two of your Naknikim, one night. We do it once, so we do it right.']], () => { if (deps.refresh) deps.refresh(); });
  }
  return { ensure: S, open, plan, target, html, bind, cardHTML, todo, side, stories, due, tell, go, ended, stake, truck, STAKES, payout };
}
