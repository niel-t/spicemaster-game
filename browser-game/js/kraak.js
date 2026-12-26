// De Grote Kraak (design 6-grote-kraak.md, part 1): one big job with Eddy's own money on the table. The first one, De Kruidenveiling in
// Aalsmeer, opens the moment De Gouden Molen is finished, also in the middle of a season of De Kroon, and stays open until it is done.
// After that it comes back in a free week between two seasons, KRAAK.gap days after the last one at the earliest.
//   the plan      on top of the Plannenbord: the stake (paid at once, never paid back), two Naknikim and a post for each (js/kraakpost.js)
//   part 2: De Kaaslandsche Bank (js/levels/goudbank.js), KRAAK.next days after the first auction: gold bars, a third stake (Alles of niks), and with
//                 the alarm on the politie chases him round the A10 (js/goudvlucht.js) before anything counts. After that the two take turns
//   part 3: the Rijkskruidmuseum (js/levels/kruidmuseum.js): light beams, boards that creak, one old night watchman, and the painting of Eddy's
//                 great-great-grandfather (k.doek). It stays the next job until he hangs above the mixing table; then Pa has something to say
//                 (paScene). After that the auction and the bank take turns, every other time with other rounds (HEIST.alt, the levels' alt)
//                 and one higher stake each (after: true)
//   preparations  at most two, one day each, both optional: the floor plan (a Nachtklus in a Lampas joint: guards' sight cones and a second
//                 door) and the flower truck (a kaping on the A10, js/kaping.js TRUCKS.veiling: Eddy starts inside, past the first guard)
//   the night     js/levels/veilinghal.js through js/mission.js (HEIST.kind 'kraak'). One night, no second try. What is in the van counts
//   after         every crate is worth stake.pays / crates. A Naknik left behind sits at the police station for a week (js/crew.js jail)
// The money was worked out first (scratch kraak.py) and checked with a bot that plays the hall: see docs/decisions.md.
// state.kraak = { told, n, last, plan: { st, paid, crew: [{ name, post }], prep: { plan, truck }, joint } | null, clock, bar, doek (day), pa (his scene is due), mus (tries), rb (returning jobs), end: { day, ... }, hist }
import { M } from './schaal.js';
import { registerSave } from './save.js';
import { POSTS, callsOf, politieIn } from './kraakpost.js';
import { BAIL } from './crew.js';
registerSave('kraak');

export const KRAAK = { gap: 21, next: 7, bureau: 7 }; // next: days until a job he has never done
export const JOBS = {
  veiling: { level: 'veilinghal', title: 'De Kruidenveiling', where: 'De Kruidenveiling, Aalsmeer', icon: '🌷', col: '#2f8a4a', dark: '#1f5a34', bg: '#eef6e8', unit: ['crate', 'crates'], loot: 'crates of saffron', cap: 3,
    stakes: { klein: { name: 'Klein', pay: 10000 * M, pays: 35000 * M, crates: 9, guards: 10 }, groot: { name: 'Groot', pay: 30000 * M, pays: 100000 * M, crates: 14, guards: 14 }, alles: { name: 'Alles of niks', pay: 100000 * M, pays: 300000 * M, crates: 18, guards: 16, after: true } },
    about: 'The night before the big auction the saffron of half of Europe stands in one cold store.', wait: 'They sell flowers in there until eight, boss. Wait until dark.', short: 'the floor plan', trophy: 'clock', closed: 'They bought new locks, boss.', draws: 'the hall',
    plan: { title: 'The auction\'s floor plan', doc: 'The floor plan', col: 0x2f8a4a, note: 'The guards of the auction play cards here, and one of them left his folder on the table.', name: 'The floor plan', got: 'you see the guards\' sight cones, and the dock door is a second way out.', off: 'Shows the guards\' sight cones and opens a second way out.', yes: ['YOU HAVE THE FLOOR PLAN', 'The guards\' sight cones will show on the floor, and there is a second way out: the dock door.'], no: ['NO FLOOR PLAN', 'The folder is still on that table.'] },
    truck: { spec: 'veiling', truck: 'Bloemenxpress', name: 'The flower truck', got: 'you start inside the dock, past the first guard.', off: 'You ride in between the tulips and start past the first guard.', yes: 'Kevin parks it in a shed in Aalsmeer. On the night you ride in between the tulips and start inside the dock.', no: 'Bloemenxpress drives every day.' } },
  bank: { level: 'goudbank', title: 'De Kaaslandsche Bank', where: 'De Kaaslandsche Bank, S108', icon: '🏦', col: '#b8861e', dark: '#6a4a08', bg: '#fbf4dc', unit: ['gold bar', 'gold bars'], loot: 'gold bars', cap: 1, gold: true, chase: true,
    stakes: { klein: { name: 'Klein', pay: 10000 * M, pays: 35000 * M, crates: 5, guards: 10, cars: 1 }, groot: { name: 'Groot', pay: 30000 * M, pays: 100000 * M, crates: 8, guards: 12, cars: 2 }, alles: { name: 'Alles of niks', pay: 100000 * M, pays: 300000 * M, crates: 12, guards: 15, cars: 3 }, dubbel: { name: 'Dubbel of niks', pay: 200000 * M, pays: 600000 * M, crates: 13, guards: 14, cars: 3, after: true } },
    about: 'The gold of all Kaasland lies in one vault on the S108. <b>One bar fills both hands</b>: you walk slowly and you can\'t shoot. Leave with the alarm on, and the politie chases you round the A10.', wait: 'There is a lady at the counter until eight, boss. Wait until dark.', short: 'the briefcase', trophy: 'bar', closed: 'I am still drawing the bank, boss.', draws: 'the vault',
    plan: { title: 'The bank manager\'s briefcase', doc: 'The briefcase', col: 0x6a4a2a, note: 'The manager of De Kaaslandsche Bank loses at cards here every week. This week he lost his briefcase too.', name: 'The manager\'s briefcase', got: 'the code of the vault, the guards\' sight cones, and the key of the garage door as a second way out.', off: 'Has the code of the vault (or it takes a drill and 40 loud seconds), shows the guards\' sight cones and opens a second way out.', yes: ['YOU HAVE THE BRIEFCASE', 'The code of the vault, the rounds of the guards, the key of the garage. And a cheese sandwich.'], no: ['NO BRIEFCASE', 'It is still in that joint.'] },
    truck: { spec: 'bank', truck: 'Waardevol Transport', name: 'The money truck', got: 'you start inside the garage, past the first guard.', off: 'They open the garage for it themselves: you start inside, past the first guard.', yes: 'Kevin found two caps on the dashboard. On the night they open the garage door for you.', no: 'Waardevol Transport drives every day.' } },
  museum: { level: 'kruidmuseum', title: 'the Rijkskruidmuseum', where: 'Rijkskruidmuseum, De Peperpijp', icon: '🖼️', col: '#8a3a2a', dark: '#6a2418', bg: '#faeee6', unit: ['painting', 'paintings'], loot: 'small paintings', cap: 2, pol: 60, short: 'the floor plan', trophy: 'doek',
    stakes: { klein: { name: 'Klein', pay: 10000 * M, pays: 35000 * M, crates: 6, guards: 4 }, groot: { name: 'Groot', pay: 30000 * M, pays: 100000 * M, crates: 8, guards: 5 }, alles: { name: 'Alles of niks', pay: 100000 * M, pays: 300000 * M, crates: 11, guards: 7 } },
    about: 'Next to De Nachtwacht hangs a man who sells cumin. He is Eddy\'s <b>great-great-grandfather</b>, and he comes home. The small paintings pay for the evening. Hardly any guards, but <b>red beams</b>, a floor that creaks, and one old night watchman. When the bell goes, the small paintings lock themselves to the wall.', wait: 'It is full of schoolchildren until five, boss. Wait until dark.', closed: 'I am still counting the beams, boss.', draws: 'every beam',
    plan: { title: 'The museum\'s floor plan', doc: 'The floor plan', col: 0x8a3a2a, note: 'A guard of the Rijkskruidmuseum plays cards here on Tuesdays. He draws in the margins.', name: 'The floor plan', got: 'you see every beam, the boards that creak and the guards\' sight cones, and the dock door is a second way out.', off: 'Shows every beam (without it you only see the ones near you), the boards that creak and the guards\' sight cones, and opens a second way out.', yes: ['YOU HAVE THE FLOOR PLAN', 'Every beam, every board that creaks, and where the watchman keeps his coffee.'], no: ['NO FLOOR PLAN', 'It is still in that joint.'] },
    truck: { spec: 'museum', truck: 'Van Doek & Zn', name: 'The art truck', got: 'you start inside the loading bay, past the first guard.', off: 'They take you in as a delivery: you start inside, past the first guard.', yes: 'Kevin found a blanket and a sticker that says THIS WAY UP. On the night you are the delivery.', no: 'Van Doek & Zn drives every day.' } },
};
export const STAKES = JOBS.veiling.stakes, stakesOf = (j) => (JOBS[j] || JOBS.veiling).stakes;
const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// (late-game playtest 2026-12-26) the table grows with his bank: with W 12 million "Alles of niks" for W 1 million was pocket money. f is 1 up
// to W 4 million, then half a step per W 2 million, 5 at most. What he puts in goes x f, but what comes on top only pays back 2 for 1: the
// bigger the stake, the thinner the margin. Klein stays Klein. The plan keeps its own f (p.f).
export const growOf = (money) => Math.max(1, Math.min(5, Math.floor((money || 0) / 2e6) / 2));
export const grown = (id, s, f = 1) => (!s || id === 'klein' || !(f > 1) ? s : { ...s, pay: s.pay * f, pays: s.pays + (f - 1) * s.pay * 2 });
export const payout = (st, crates, job, f = 1) => { const S = grown(st, stakesOf(job)[st], f); return Math.round(S.pays * Math.min(S.crates, crates) / S.crates / 1000) * 1000; };

// deps: state, econ, addMoney(n), toast, save, crew() (js/crew.js), season() (a season of De Kroon runs), joints() -> [{ id, name }] the Lampas
//   joints he can break into, choice, dialogue, tools() -> { bag, shoes, nv }, enter(id, heist), blocked() -> why not today | null, truckGo(done) -> why not |
//   null, isNight, waitNight, openPlan, covered() (the loading card is up), refresh()
export function createKraak(deps) {
  const { state, econ } = deps;
  const day = () => econ.ensure().day;
  const S = () => {
    if (!state.finale) return null; // New Game+: the hall waits for the next ending
    let k = state.kraak; if (!k || typeof k !== 'object') k = state.kraak = { told: 0, n: 0, last: 0, plan: null, clock: false, end: null, hist: [] };
    if (k.plan && !stakesOf(k.plan.job)[k.plan.st]) k.plan = null; return k;
  };
  // which job is up: the plan's, else the first he has not done, else the one he did not do last
  const done = (j) => { const k = S(); return j === 'veiling' ? k.n > 0 : j === 'bank' ? !!k.bank : !!k.doek; }; // the museum: only once great-great-grandfather is out
  const jobId = () => { const k = S(); return k.plan ? k.plan.job || 'veiling' : ['veiling', 'bank', 'museum'].find((j) => !done(j)) || (k.lastJob === 'veiling' ? 'bank' : 'veiling'); };
  const JB = () => JOBS[jobId()], again = () => done(jobId()) || (jobId() === 'museum' && S().mus > 0), gapD = () => (again() ? KRAAK.gap : KRAAK.next), units = (J, n) => J.unit[n === 1 ? 0 : 1];
  const stakesNow = (J) => Object.fromEntries(Object.entries(J.stakes).filter(([, s]) => !s.after || done('museum')).map(([id, s]) => [id, grown(id, s, growOf(state.money))]));
  const open = () => { const k = S(); return !!k && !deps.running() && (!!k.plan || !k.n || (!deps.season() && day() - k.last >= gapD())); };
  const plan = () => { const k = S(); return k && k.plan; };
  const crewAll = () => deps.crew().ensure().filter((m) => !m.temp);
  const pick = (c) => (c && c.name ? crewAll().find((m) => m.name === c.name && !m.away) : null);
  const picked = () => plan().crew.filter((c) => pick(c) && POSTS[c.post]);
  const need = () => Math.min(2, crewAll().filter((m) => !m.away).length);

  function stake(st) {
    const k = S(), J = k && JB(), s = J && stakesNow(J)[st], f = growOf(state.money); if (!s || !k || k.plan || !open()) return;
    if (state.money < s.pay) { deps.toast('DE GROTE KRAAK', `Kevin: "${fmt(s.pay)}, boss. In cash. You are ${fmt(s.pay - state.money)} short."`, 3.5); return; }
    deps.closePC(); deps.choice('Kevin', `"${s.name}: you put in <b>${fmt(s.pay)}</b>. ${s.crates} ${J.loot}, together worth <b>${fmt(s.pays)}</b>.${J === JOBS.museum ? ' And great-great-grandfather. He is not for sale.' : ''} About ${s.guards} guards. The money is gone tonight, boss, whatever happens: the buyers want to see it first."`, [`Put in ${fmt(s.pay)}`, 'Not yet'], (i) => {
      if (i !== 0 || S().plan || state.money < s.pay) { deps.openPlan(); return; }
      deps.addMoney(-s.pay); const best = crewAll().filter((m) => !m.away).sort((a, b) => callsOf(b) - callsOf(a) || b.mood - a.mood), P = ['uitkijk', 'sjouwer'];
      k.plan = { job: jobId(), st, f, paid: s.pay, day: day(), crew: [0, 1].map((n) => ({ name: best[n] ? best[n].name : '', post: P[n] })), prep: { plan: 0, truck: 0 }, joint: null };
      const L = deps.joints(); if (L.length) k.plan.joint = L[hash(`kraak#${k.n}#${day()}`) % L.length].id;
      deps.save(); deps.toast('THE MONEY IS ON THE TABLE', `Kevin draws ${J.draws} on the Plannenbord. Prepare for a day or two, or go tonight.`, 4); deps.openPlan(); });
  }

  // ---- preparation 1: a Nachtklus on the Plannenbord (js/heist.js extraTarget)
  function target() {
    const p = plan(); if (!p || p.prep.plan || !p.joint) return null; const j = deps.joints().find((x) => x.id === p.joint) || deps.joints()[0]; if (!j) return null;
    const Q = JB().plan; return { id: j.id, title: `${Q.title} · ${j.name}`, faction: 'lampas', kind: 'tekening', to: j.name, docs: [{ id: 'tekening', name: Q.doc, col: Q.col }], guards: 'skeleton crew', word: Q.doc.replace(/^The /, '').toUpperCase(),
      note: `<b>For De Grote Kraak.</b> ${Q.note} Get it into the van. An alarm is no problem, coming home without it is: then try again another night.`,
      onEnd: (res) => { const q = plan(); if (q && (res.docs || []).includes('tekening')) { q.prep.plan = 1; deps.save(); deps.toast(...Q.yes, 5); } else deps.toast(Q.no[0], `${Q.no[1]} Try again another night, or go in without it.`, 4.5); if (res.crates) deps.addHot(res.crates); } };
  }
  // ---- preparation 2: the flower truck on the A10
  function truck() {
    const p = plan(); if (!p || p.prep.truck) return; const T = JB().truck, why = deps.truckGo((k) => { const q = plan(); if (!q) return;
      if (k && k.crates && !k.seized) { q.prep.truck = 1; setTimeout(() => deps.toast('YOU HAVE THE TRUCK', T.yes, 5), 1600); } else setTimeout(() => deps.toast('NO TRUCK', `${T.no} Try again tomorrow, or walk in through the front door.`, 4.5), 1600);
      deps.save(); }, T);
    if (why) deps.toast('NOT TODAY', why, 4);
  }

  // ---- the night
  function go() {
    const p = plan(); if (!p) return; if (p.out) { deps.closePC(); flee(); return; } const c = picked(), J = JB();
    if (c.length < need() || (c.length === 2 && (c[0].name === c[1].name || c[0].post === c[1].post))) { deps.toast('DE GROTE KRAAK', 'Kevin: "Two different Naknikim, two different posts, boss. I drew two little hats."', 3.5); return; }
    const why = deps.blocked(); if (why) { deps.toast('NOT TODAY', why, 4); return; }
    if (!deps.isNight()) { deps.closePC(); deps.choice('Kevin', `"${J.wait}"`, ['Wait until dark (20:30)', 'Not now'], (i) => { if (i === 0) { deps.waitNight(); go(); } else deps.openPlan(); }); return; }
    const s = J.stakes[p.st], T = deps.tools(), k = S();
    deps.enter(J.level, { title: J.title, kind: 'kraak', day: day(), gold: !!J.gold, pol: J.pol, cap: J.cap + (T.bag && !J.gold ? 1 : 0), lootN: s.crates, guards: s.guards + (done(jobId()) ? 1 : 0), alt: done('museum') && (k.rb | 0) % 4 < 2, /* the auction, the bank with other rounds, then both as they were */ cased: !!p.prep.plan, plan: !!p.prep.plan, truck: !!p.prep.truck, shoes: !!T.shoes, nv: !!T.nv, faction: jobId(),
      crew: c.map((x) => ({ name: x.name, post: x.post, calls: callsOf(pick(x)) })), onEnd: ended });
  }
  // the bank, with the alarm on: first round the A10 with it (js/goudvlucht.js). p.out is what he drove off with; a game closed on the way starts the drive again
  function ended(res) {
    const p = plan(); if (!p) return; const J = JB(), s = J.stakes[p.st], n = Math.min(s.crates, res.crates | 0);
    if (J.chase && res.loud && !res.died && n) { p.out = { n, crew: res.crew || [] }; deps.save(); flee(); return; } settle(res);
  }
  function flee() {
    const p = plan(); if (!p || !p.out) return; if (deps.covered()) { setTimeout(flee, 250); return; }
    deps.flee({ n: p.out.n, cars: JB().stakes[p.st].cars, far: p.st === 'alles' }, (g) => { const q = plan(); if (!q || !q.out) return; const o = q.out; if (!g) return; delete q.out; settle({ crates: g.n, loud: true, died: false, crew: o.crew, road: g, inside: o.n }); });
  }
  function settle(res) {
    const k = S(), p = k && k.plan; if (!p) return; const id = jobId(), J = JB(), s = J.stakes[p.st], n = Math.min(s.crates, res.crates | 0), pay = payout(p.st, n, id, p.f), left = (res.crew || []).filter((c) => !c.out).map((c) => c.name);
    if (pay) deps.addMoney(pay); for (const nm of left) deps.crew().jail(nm, KRAAK.bureau);
    if (deps.xp) deps.xp('sluipen', n ? 30 + (res.loud ? 0 : 20) : 8, n ? 'De Grote Kraak.' : 'De Grote Kraak went wrong. You learned something.');
    if (econ.addRep) econ.addRep(n >= s.crates ? 400 : n ? 200 : 25);
    if (done('museum')) k.rb = (k.rb | 0) + 1; const prize = (id === 'museum' ? !!res.doek : pay > p.paid) && !k[J.trophy]; if (prize) { k[J.trophy] = id === 'museum' ? day() : true; if (id === 'museum') k.pa = 1; } if (id === 'bank') k.bank = (k.bank | 0) + 1; if (id === 'museum') k.mus = (k.mus | 0) + 1; k.lastJob = id;
    k.end = { job: id, day: day() + 1, st: p.st, n, of: s.crates, pay, paid: p.paid, loud: !!res.loud, died: !!res.died, doek: !!res.doek, left, road: res.road ? { free: !!res.road.free, lost: (res.inside | 0) - n, why: res.road.why } : null }; k.hist.push({ d: day(), j: id, st: p.st, n, pay }); if (k.hist.length > 12) k.hist.shift();
    k.n++; k.last = day(); k.plan = null; deps.save(); if (prize && deps.trophy) deps.trophy();
    const net = pay - p.paid, L = [`<b>${n} of ${s.crates}</b> ${J.loot} ${res.road ? 'made it off the A10' : 'in the van'}: <b>${fmt(pay)}</b>.${res.road && res.inside > n ? ` You drove off with ${res.inside}.` : ''} You put in ${fmt(p.paid)}, so you ${net >= 0 ? `made <b style="color:#2a7d1c">${fmt(net)}</b>` : `lost <b style="color:#b8321e">${fmt(-net)}</b>`}.`];
    if (left.length) L.push(`${left.join(' and ')} ${left.length > 1 ? 'are' : 'is'} at the police station for a week. ${fmt(BAIL)} gets ${left.length > 1 ? 'each of them' : 'your Naknik'} out by tomorrow (Mengkamer, crew mood).`);
    if (id === 'museum') L.push(res.doek ? '<b>And great-great-grandfather is out.</b> He hangs above the mixing table now, on two chains. Pa will want to see that.' : '<b>Great-great-grandfather still hangs in the museum.</b> We go back for him, boss. Not soon. But we go back.'); else if (prize) L.push(id === 'bank' ? 'Kevin kept one bar behind. "For the door, boss. It always falls shut." It holds the warehouse door open now.' : 'Kevin unscrewed the auction clock on his way out. It hangs in the warehouse.');
    const line = id === 'museum' ? (res.doek ? (n >= s.crates ? '"All of them, boss. And him. I said good evening, and I think he nodded."' : n ? '"We have him, boss. He looked at me the whole way home. You all have that nose."' : '"No money, boss. But we have him, and he is not for sale anyway."') : n ? '"Nice little paintings, boss. But the wrong family."' : '"So. Boss. I know a lot about beams now."') : id === 'bank' ? (n >= s.crates ? '"All of it, boss. I sat on it for a minute. It is not even comfortable."' : net >= 0 ? '"Gold, boss. My back hurts and I have never been happier."' : n ? '"We have some gold, boss. Less than we had money."' : '"So. Boss. The bank still has all of it. And now some of yours."') : n >= s.crates ? '"Every crate, boss. EVERY crate. They will be selling tulips for a week."' : net >= 0 ? '"Not bad, boss. Not bad. My mother would have cried."' : n ? '"It happens, boss. We have some saffron. We have a lot of saffron, for people who cook at home."' : '"So. Boss. About the money."';
    const show = () => { if (deps.covered()) { setTimeout(show, 200); return; } deps.choice('Kevin', `${line}<br>${L.join('<br>')}`, ['Home'], () => { econ.advance('on De Grote Kraak'); deps.save(); if (deps.refresh) deps.refresh(); }); };
    show();
  }

  // ---- what the player sees
  const B = 'class="b95" style="min-height:44px;min-width:44px;padding:0 14px;margin:4px 6px 0 0;font-weight:bold"', SEL = 'style="min-height:44px;font-size:14px;padding:0 6px;margin:2px 4px 2px 0;max-width:46%"';
  const stars = (n) => '★'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n)), boxOf = (J) => `class="well" data-kraak style="margin-bottom:8px;background:${J.bg};border:2px solid ${J.col}"`, headOf = (J) => `<b style="color:${J.dark}">${J.icon} DE GROTE KRAAK</b> · ${J.where}`;
  function html() {
    const k = S(); if (!k) return ''; const p = k.plan;
    const J = JB(), ST = J.stakes, box = boxOf(J), Head = headOf(J); if (p && p.out) return `<div ${box}>${Head}<br>The politie is still behind you, with <b>${p.out.n} ${units(J, p.out.n)}</b> in the van. <button ${B} data-kk="go">Drive on</button></div>`;
    if (!open()) return k.n ? `<div ${box}>${Head}<br><small>Kevin: "${again() ? 'They bought new locks, boss.' : J.closed} Give ${again() ? 'them' : 'me'} ${Math.max(1, gapD() - (day() - k.last))} more days${deps.season() ? ', and wait until the season is over' : ''}."</small></div>` : '';
    if (!p) return `<div ${box}>${Head}<br>${J.about} You put in your own money, take two of your Naknikim and go in at night. <b>One night, no second try. If it goes wrong, the money is gone.</b>
      <table class="list" style="margin:6px 0"><tr><th>Stake</th><th>You put in</th><th>Everything out is worth</th><th>To carry</th><th>Guards</th><th></th></tr>${Object.entries(stakesNow(J)).map(([id, s]) => `<tr><td><b>${s.name}</b></td><td>${fmt(s.pay)}</td><td><b>${fmt(s.pays)}</b></td><td>${s.crates} ${J.unit[1]}</td><td>about ${s.guards}</td><td><button ${B} data-kk="stake" data-id="${id}"${state.money < s.pay ? ' disabled' : ''}>${state.money < s.pay ? `${fmt(s.pay - state.money)} short` : 'Put it in'}</button></td></tr>`).join('')}</table>
      ${growOf(state.money) > 1 ? '<small>Kevin: "The buyers heard what is in your bank, boss. They want to see more of it on the table."</small><br>' : ''}<small>Every ${J.unit[0]} counts for its share. After that you get as many days as you like to prepare.</small></div>`;
    const s = grown(p.st, ST[p.st], p.f), free = crewAll().filter((m) => !m.away), pr = (ok, t, off, btn) => `<div style="margin:3px 0">${ok ? '<b style="color:#1d6b28">✓</b>' : '○'} ${ok ? t : off}${ok ? '' : ` ${btn}`}</div>`, why = deps.blocked();
    const slot = (n) => { const c = p.crew[n] || {}, m = pick(c), P = POSTS[c.post]; return `<div style="margin:4px 0"><select ${SEL} data-kksel="${n}" aria-label="Naknik ${n + 1}"><option value="">Who?</option>${free.map((x) => `<option value="${x.name}"${x.name === c.name ? ' selected' : ''}>${x.name} ${stars(x.skill)}${x.mood < 30 ? ' 😠' : ''}</option>`).join('')}</select><select ${SEL} data-kkpost="${n}" aria-label="Post ${n + 1}">${Object.entries(POSTS).map(([id, x]) => `<option value="${id}"${id === c.post ? ' selected' : ''}>${x.name}</option>`).join('')}</select><br><small>${m ? `<b>${callsOf(m)}×</b> a night${m.mood < 30 ? ' (bad mood: one less)' : ''}. ` : ''}${P ? `${(J.gold && P.gold) || P.text} Stands ${P.at}.` : ''}${c.post === 'chauffeur' && !p.prep.plan ? ` <b style="color:#a00">No use without ${J.short}: the other door is shut.</b>` : ''}</small></div>`; };
    return `<div ${box}>${Head} · <b>${s.name}</b>: ${fmt(p.paid)} in, ${s.crates} ${J.unit[1]} worth <b>${fmt(s.pays)}</b>, about ${s.guards} guards
      <div style="margin:8px 0 2px"><b>Preparing</b> <small>(one day each, you can skip both)</small>${p.st !== 'klein' && !(p.prep.plan + p.prep.truck) ? ` <small>Kevin: "${s.name}, with nothing prepared? I would not, boss. And I robbed a bakery once."</small>` : ''}</div>
      ${pr(p.prep.plan, `${J.plan.name}: ${J.plan.got}`, `<b>${J.plan.name}.</b> ${J.plan.off}`, `<small>${p.joint ? `A Nachtklus: ${(deps.joints().find((x) => x.id === p.joint) || { name: 'a Lampas joint' }).name}, in the list below.` : ''}</small>`)}
      ${pr(p.prep.truck, `${J.truck.name}: ${J.truck.got}`, `<b>${J.truck.name}.</b> ${J.truck.off}`, `<br><button ${B} data-kk="truck">Take the truck on the A10</button>`)}
      <div style="margin:8px 0 2px"><b>Your two Naknikim</b> <small>(they stand at their post, and you call on them)</small></div>${slot(0)}${slot(1)}
      <div style="margin:8px 0 2px"><button ${B} data-kk="go">${why ? 'Not today' : 'Tonight we go'}</button> <small>${why || `One night. When the alarm goes, the politie is there in ${politieIn(J)} seconds, and whoever is still at the post stays behind.`}</small></div></div>`;
  }
  function bind(body, rerender) {
    body.querySelectorAll('[data-kk]').forEach((b) => b.onclick = () => { const a = b.dataset.kk; if (a === 'stake') stake(b.dataset.id); else if (a === 'truck') truck(); else if (a === 'go') go(); else if (a === 'open') deps.openPlan(); });
    const set = (n, key, v) => { const p = plan(); if (!p) return; const o = p.crew[1 - n]; if (v && o && o[key] === v) o[key] = p.crew[n][key]; p.crew[n][key] = v; deps.save(); rerender(); }; // picking what the other one has swaps them
    body.querySelectorAll('[data-kksel]').forEach((b) => b.onchange = () => set(+b.dataset.kksel, 'name', b.value)); body.querySelectorAll('[data-kkpost]').forEach((b) => b.onchange = () => set(+b.dataset.kkpost, 'post', b.value));
  }
  const prepN = (p) => p.prep.plan + p.prep.truck;
  function cardHTML() { // the Dagrapport: short, the plan itself is on the Plannenbord
    if (!open()) return ''; const k = S(), p = k.plan, J = JB(), ST = J.stakes, box = boxOf(J), Head = headOf(J), big = Object.values(stakesNow(J)).at(-1); if (!p && k.told && day() - k.told > 3) return '';
    return `<div ${box}>${Head}<br>${p ? `${fmt(p.paid)} is on the table. ${prepN(p)} of 2 preparations done.` : `Kevin has a plan: you put in ${fmt(ST.klein.pay)}${Object.keys(stakesNow(J)).length > 2 ? ' to ' : ' or '}${fmt(big.pay)}, and come home with up to ${fmt(big.pays)}.`} <button ${B} data-kk="open">Open the Plannenbord</button></div>`;
  }
  const todo = () => { if (!open()) return null; const p = plan(); return p ? `De Grote Kraak: ${fmt(p.paid)} is on the table${prepN(p) < 2 ? `, ${prepN(p)} of 2 preparations done` : ' and you are ready'}. Go when you like, at night.` : done(jobId()) || day() - S().told > 7 ? null : `De Grote Kraak: Kevin wants to rob ${JB().title}. The plan is on the Plannenbord.`; };
  const side = () => { const k = S(); if (!k) return null; const h = k.hist.at(-1), was = (h ? ` Last time: ${h.n} ${units(JOBS[h.j] || JOBS.veiling, h.n)}, ${fmt(h.pay)}.` : '') + (k.doek ? ' Great-great-grandfather hangs above the mixing table.' : ''); return k.plan ? `${JB().stakes[k.plan.st].name}: ${fmt(k.plan.paid)} is on the table. ${prepN(k.plan)} of 2 preparations done.` : open() ? `Kevin wants to rob ${JB().title}. Pick a stake on the Plannenbord.${was}` : done(jobId()) ? `Kevin is waiting for them to forget you.${was}` : `Kevin is drawing something bigger.${was}`; };
  function stories(d) { // the Krant
    const k = S(); if (!k) return []; if (k.doek && d === k.doek + 9) return [{ p: 8.6, head: 'NIGHT WATCHMAN (71) STOPS AFTER 40 YEARS', body: 'The night watchman of the Rijkskruidmuseum retires. "There is nobody left to say good evening to," he says. He knows where the man with the cumin is, he adds. "He is with his family. He hangs straight. I looked through the window."' }];
    const e = k.end; if (!e || e.day !== d) return []; if (e.job === 'bank') return bankStory(e); if (e.job === 'museum') return museumStory(e);
    if (!e.n) return [{ p: 9.6, head: 'INBRAAK OP DE KRUIDENVEILING MISLUKT', body: 'Someone broke into the auction in Aalsmeer last night and left with nothing. "He was pushed over by a cart of tulips," says a guard. "Twice."' }];
    const all = e.n >= e.of; return [{ p: 9.7, head: all ? 'ALL THE SAFFRON IS GONE' : `${e.n} CRATES OF SAFFRON GONE IN AALSMEER`, body: `${all ? 'The big saffron auction opened this morning with an empty table.' : `This morning's saffron auction was shorter than planned: ${e.n} of ${e.of} crates are missing.`} ${e.loud ? 'The politie came in 75 seconds. "That is fast for us," says a spokesperson.' : 'Nobody saw a thing. The flower trains rode all night, as always.'}${e.left.length ? ` The politie holds ${e.left.length > 1 ? 'two small men' : 'a small man'} in a yellow vest, who only ask${e.left.length > 1 ? '' : 's'} for soup.` : ''}` }];
  }
  function museumStory(e) {
    const g = (n) => `${n} small painting${n === 1 ? '' : 's'}`, held = e.left.length ? ` The politie holds ${e.left.length > 1 ? 'two small men who say they are statues' : 'a small man who says he is a statue'}.` : '';
    if (!e.doek) return [{ p: 9.6, head: e.n ? `${g(e.n).toUpperCase()} GONE FROM THE RIJKSKRUIDMUSEUM` : 'BREAK-IN AT THE RIJKSKRUIDMUSEUM FAILS', body: `${e.n ? 'De Nachtwacht still hangs. "It is too big," says the museum. "Everybody always looks at us as if we did that on purpose."' : 'Somebody walked through a beam of light and ran. "It happens every week," says the museum. "Usually they are eight years old."'}${held}` }];
    return [{ p: 9.9, head: 'THE MAN WITH THE CUMIN IS GONE', body: `They did not take De Nachtwacht. They took the small one next to it.${e.n ? ` And ${g(e.n)}.` : ''} "It was on loan," says the museum. "Since 1911. For two weeks." The night watchman (71) has asked for a day off.${e.loud ? ' "I rang the bell," he says. "He would have wanted that."' : ''}${held}` }];
  }
  function bankStory(e) {
    const g = (n) => `${n} gold bar${n === 1 ? '' : 's'}`, R0 = e.road;
    if (!e.n) return [{ p: 9.6, head: R0 ? 'GOLD BACK IN THE BANK AFTER CHASE ON THE A10' : 'BREAK-IN AT DE KAASLANDSCHE BANK FAILS', body: R0 ? 'The gold of Kaasland went for a drive last night, and is home again. "It was the first time since 1814," says the bank. "We think it enjoyed it."' : 'Somebody broke into De Kaaslandsche Bank last night and left with nothing. The manager is relieved. He is still looking for his briefcase.' }];
    return [{ p: 9.8, head: e.n >= e.of ? 'THE VAULT IS EMPTY' : `${g(e.n).toUpperCase()} GONE FROM THE BANK`, body: `${e.n >= e.of ? 'De Kaaslandsche Bank opened this morning with a very clean vault.' : `De Kaaslandsche Bank counted three times: ${g(e.n)} short.`} ${R0 ? `A van was chased round the A10 with every afrit closed but one. "That one was on my list," says a spokesperson, "but the list was long."${R0.lost > 0 ? ` ${g(R0.lost)[0].toUpperCase() + g(R0.lost).slice(1)} came back, found by road workers and honest people.` : ''}` : 'Nobody heard a thing.'}${e.left.length ? ` The politie holds ${e.left.length > 1 ? 'two small men who say they were' : 'a small man who says he was'} waiting for a loan.` : ''}` }];
  }
  // ---- Kevin tells it once, when Eddy is free on the street (main.js updateKraak); later windows get one line
  const due = () => { const k = S(); return !!k && open() && !k.plan && (!k.told || (k.n > 0 && k.told < k.last + 1)); };
  function tell() {
    const k = S(); k.told = Math.max(1, day()); deps.save();
    if (done(jobId())) { deps.toast('KEVIN', `"Boss. ${done('museum') && !k.rb ? 'They have all forgotten us again, and there is a bigger stake now. ' : ''}${jobId() === 'bank' ? 'The bank has new gold. And the same old vault' : 'The auction has new saffron. And the same old locks'}." The plan is on the Plannenbord.`, 5); return; }
    if (jobId() === 'museum' && k.mus) { deps.toast('KEVIN', '"Boss. He still hangs there. I looked. He looked back." The plan is on the Plannenbord.', 5); return; }
    if (jobId() === 'museum') { deps.dialogue([['Kevin', 'Boss. Have you ever been to the Rijkskruidmuseum?'], ['Eddy Jr.', 'With school. I was sick on the bus.'], ['Kevin', 'There is a man in there, next to De Nachtwacht. Small painting. He sells cumin. Boss, he has your nose.'],
      ['Eddy Jr.', 'That is my great-great-grandfather. Pa always says they borrowed him.'], ['Kevin', 'Borrowed.'], ['Eddy Jr.', 'For two weeks. In 1911.'], ['Kevin', 'Then it is not stealing, boss. We are the library.'],
      ['Kevin', 'Hardly any guards. But light, boss. Red light, all over, on and off. And the floor creaks. And there is one night watchman. He is seventy-one and he talks to your great-great-grandfather.'], ['Eddy Jr.', 'What does he say?'], ['Kevin', 'Good evening, mostly.']], () => { if (deps.refresh) deps.refresh(); }); return; }
    if (jobId() === 'bank') { deps.dialogue([['Kevin', 'Boss. That was flowers. I have been thinking bigger.'], ['Eddy Jr.', 'Kevin. No.'], ['Kevin', 'De Kaaslandsche Bank. On the S108. You drive past it every day. All the gold of Kaasland, boss, in one room.'],
      ['Eddy Jr.', 'And how heavy is gold?'], ['Kevin', 'I tried a bar in the museum shop. Both hands. You can\'t run with it, you can\'t shoot with it, and you can\'t scratch your nose.'], ['Kevin', 'And if the bell rings they close the whole A10. But my uncle has a garage.'], ['Eddy Jr.', 'Your cousin mops, your uncle has a garage. Does anybody in your family have a normal job?'], ['Kevin', 'My aunt works at the bank, boss.']], () => { if (deps.refresh) deps.refresh(); }); return; }
    deps.dialogue([['Kevin', 'Boss. Boss. Not here. ...Okay, here. You know the flower auction in Aalsmeer?'], ['Eddy Jr.', 'Tulips, Kevin?'], ['Kevin', 'Saffron. Once a week they sell saffron. The night before, it all stands in one cold store. My cousin mops there.'],
      ['Eddy Jr.', 'And the catch?'], ['Kevin', 'The buyers want to see money first. Your money. And there are little trains in there, with flowers on. They do not stop, boss. My cousin has a limp.'], ['Kevin', 'I drew it all on the Plannenbord. Two of your Naknikim, one night. We do it once, so we do it right.']], () => { if (deps.refresh) deps.refresh(); });
  }
  // ---- Pa sees him (js/main.js, the first time Eddy stands in the warehouse with the painting up). Once
  const paDue = () => { const k = S(); return !!k && !!k.doek && !!k.pa; };
  function paScene(here, done2) { // here: Pa is back from Costa del Kaas. If not, he gets a photo
    const k = S(); k.pa = 0; deps.save(); deps.dialogue([['Freddy Sr.', here ? 'Eddy. What is... who is that above the table?' : '(on the phone) Eddy. You sent me a photo of the mixing table. Who is that above it?'], ['Eddy Jr.', 'You know who that is, Pa.'], ['Freddy Sr.', '...That is Eduard. That is the first Eddy. He had one sack of cumin, a wheelbarrow and that moustache.'],
      ['Freddy Sr.', 'My grandfather lent him to the museum. 1911. Two weeks, they said. They would look after him.'], ['Eddy Jr.', 'You always told me he was borrowed. I thought it was one of your stories.'], ['Freddy Sr.', 'I have the receipt, jongen. In my wallet. My father carried it, and I carry it.'],
      ['Eddy Jr.', 'You have a RECEIPT? Pa. We could have walked in at the front door. In the afternoon.'], ['Freddy Sr.', 'And stand in a queue? Freddy\'s Rule Number One: never ask for what is yours.'], ['Freddy Sr.', 'Eddy & Zn. All my life I thought the Eddy was you, and the Zn was a mistake of the sign painter.'],
      ['Freddy Sr.', here ? 'He hangs a bit to the left. No. Leave him. He always did.' : 'He hangs a bit to the left. I can see it from Costa del Kaas. Leave him. He always did.'], ['Eddy Jr.', 'Are you crying, Pa?'], ['Freddy Sr.', 'It is the cumin.']], done2 || (() => {}));
  }
  const OPA = ['He looks as if he knows what the cumin costs.', 'The same nose. Four generations, one nose.', 'He hangs a bit to the left. Pa says to leave him.', '"KOMIJN," it says on his sack. No price. He would have made you ask.', 'Somebody has left a little bag of coffee on the table under him. And a note: "Goedenavond, meneer."'];
  const opaLine = () => { const k = S(); k.opa = ((k.opa | 0) + 1) % OPA.length; return OPA[k.opa]; };
  return { paDue, paScene, opaLine, get job() { return jobId(); }, flee, settle, JOBS, ensure: S, open, plan, target, html, bind, cardHTML, todo, side, stories, due, tell, go, ended, stake, truck, STAKES, payout };
}
