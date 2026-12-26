import { K, M } from './schaal.js'; // (2026-12-06) bulk trade: kilos x K, fixed money x M
import { afterAct } from './economy.js'; // "opens at Kruidenbaron (after Act 2)" (playtest 2026-12-12 P1)
// Nachtklussen on the Kaasdows PC: the Plannenbord lists tonight's targets (a rival joint's back rooms at night),
// sells floor plans (show the guards' sight cones) and tools, and fences hot goods through The Russian.
// The heist itself runs in the mission engine (mission.js, opts.heist). A clean night adds no faction heat; a loud
// one does, and every hit on a faction raises its suspicion: more guards on the next Nachtklus against them.
// Stolen crates stay "hot" for 3 market days: The Russian buys them now at half price, or wait and sell them
// as ordinary Lampas crates on Kaasplaats. Lives in state.heists.

const TOOLS = [
  { id: 'lockpick', name: 'Lockpick set', price: 400, rank: 1, text: 'Safes open faster and much more quietly.' },
  { id: 'shoes', name: 'Sluipschoenen', price: 350, rank: 1, text: 'Soft-soled shoes: guards hear your footsteps from half as far.' },
  { id: 'bag', name: 'Big sports bag', price: 600, rank: 2, text: '+1 bag slot: one more item per trip to the van.' },
  { id: 'nv', name: 'Night-vision goggles', price: 1800, rank: 3, text: 'V (or N, or NACHTZICHT on a phone) on a Nachtklus: see in the dark rooms, green and grainy. Needed for blackout jobs.' },
];
// the kinds of night job; each opens at a rank, so the Plannenbord grows with you (the slow hustle)
const JOBS = {
  kratten: { name: 'Kratten', rank: 0, text: 'Spice crates and a safe. Carry what you can.' },
  recept: { name: 'Receptendief', rank: 1, pay: 900, text: "Steal their recipe book from the boss's desk. Kevin pays W 9.000 for it, and they can't copy your blends for a while." },
  bug: { name: 'Afluisteren', rank: 2, pay: 600, text: 'Plant two bugs on their phones. The Fluisteraar pays W 6.000 and you get two free floor plans.' },
  stroom: { name: 'Stroomstoring', rank: 3, needs: 'nv', text: 'Blackout all night: no lights anywhere, guards with torches. Every crate counts double.' },
  spook: { name: 'Spookcontract', rank: 4, pay: 3000, text: 'A ghost contract: in and out with no alarm and no kills (a slaapgreep is fine). W 30.000 on top.' },
  // faction jobs (per-act extras, 2026-12-05): only on that faction's joints, once their nights open halfway through the act
  kas: { name: 'Daktuin', faction: 'noshgey', rank: 1, pay: 600, text: 'Their rooftop greenhouse grows heirloom seeds under glass. Take both trays: Ome Joop plants them on his volkstuin (120 kg Bio zaatar each) and a defector at the Albert Kuip pays W 6.000 a tray. Watch the fietskoerier: he patrols fast.' },
  ruim: { name: 'Smokkelruim', faction: 'abdavissies', rank: 2, pay: 500, text: "A smuggler's chest, padlocked. One guard carries the keys on his belt: put him to sleep, take the keys, carry out both bundles. Each is 2 crates of dock spice, and De Fluisteraar pays W 5.000 for its manifest." },
};
for (const g of TOOLS) g.price *= M; for (const k in JOBS) if (JOBS[k].pay) JOBS[k].pay *= M; // heist gear and job pay at trader prices
const RANK_NAMES = ['Hulpje', 'Mengmeester', 'Kruidenhandelaar', 'Kruidenbaron', 'Spice Master'];
const PLAN_COST = 150 * M, HOT_DAYS = 3, FENCE = 75 * M;
// what a stolen crate is, per faction: what The Russian pays now, and what it becomes once it cools down
const LOOT = { lampas: { name: 'Lampas spice', fence: 75, cool: null }, noshgey: { name: 'Bio spice', fence: 120, cool: ['paprika', 'bio', 8] }, abdavissies: { name: 'dock spice', fence: 150, cool: ['kardemom', 'std', 4] }, kemal: { name: "Kemal's spice", fence: 120, cool: ['paprika', 'std', 10] },
  blok: { name: 'Blokaas spice', fence: 120, cool: ['paprika', 'std', 10] }, noot: { name: "the twins' spice", fence: 120, cool: ['paprika', 'std', 10] }, zee: { name: 'Zen Kruiden', fence: 120, cool: ['paprika', 'std', 10] } }; // the challengers of De Kroon
for (const L of Object.values(LOOT)) { L.fence *= M; if (L.cool) L.cool[2] *= K; } // (2026-12-06) the rescale scaled FENCE but this table is what pays
const rng32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hashStr = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const FNAME = { lampas: 'Lampas', noshgey: 'Noshgey Kariot', abdavissies: 'Abdavissies', paravim: 'Paravim' };
const TIPPER = { noshgey: 'Shooki', abdavissies: 'De Fluisteraar' }; // who tips you off about their nights (Kevin only knows the Lampas)

// deps: state, econ, garage, addMoney(n, el), toast, save(), levels() -> [{ id, name, faction, owned, unlocked }],
//       go(id, heistOpts) starts the mission, closePC()
export function createHeists(deps) {
  const { state, econ } = deps;
  const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
  const day = () => econ.ensure().day;
  function ensure() {
    const h = state.heists && typeof state.heists === 'object' ? state.heists : (state.heists = {});
    h.done = h.done || {}; h.hot = Array.isArray(h.hot) ? h.hot : []; h.susp = h.susp || {}; h.plans = h.plans || {}; h.tools = h.tools || {};
    h.runs = +h.runs || 0; h.clean = +h.clean || 0; h.freePlans = +h.freePlans || 0; h.dailyBest = h.dailyBest || {};
    if ((state.ngp || 0) !== (h.ngpSeen || 0)) { h.ngpSeen = state.ngp || 0; h.susp = {}; h.plans = {}; } // New Game+: the factions forget who robbed them
    if (h.day !== day()) roll(h);
    // an extra target from another module (js/blokaas.js: the Blokaas hall in Almere), refreshed on every look at the board
    h.targets = h.targets.filter((t) => !t.ext); for (const x of [].concat((deps.extraTarget && deps.extraTarget()) || [])) if (x) h.targets.push({ ...x, ext: true }); // (several: the floor plan for De Grote Kraak, js/kraak.js)
    return h;
  }
  function roll(h) { // tonight's targets, seeded by the market day
    const d = day(), r = rng32(hashStr(`heist#${d}`));
    h.day = d; h.targets = [];
    if (!h.done.tutorial) h.targets.push({ id: 'spekbuurt', tutorial: true, title: "Dad's old grill", note: "The Lampas keep Freddy Sr.'s old döner grill in their Spekbuurt storeroom. Get it back. No safe, just the grill and whatever crates you can carry.", faction: 'lampas' });
    const lv = (deps.levels ? deps.levels() : []).filter((l) => l.unlocked && (h.done.tutorial || l.id !== 'spekbuurt') && (!deps.nightsOpen || deps.nightsOpen(l.faction))); // per-act extras: Noshgey / dock nights open halfway through their act
    const pool = lv.filter((l) => !l.owned).length ? lv.filter((l) => !l.owned) : lv;
    const pick = pool.slice(); for (let i = pick.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pick[i], pick[j]] = [pick[j], pick[i]]; }
    const t0 = new Date(), date = `${t0.getFullYear()}-${String(t0.getMonth() + 1).padStart(2, '0')}-${String(t0.getDate()).padStart(2, '0')}`;
    if (h.done.tutorial && lv.length) { const dl = lv[hashStr(`nachtklus#${date}`) % lv.length]; h.targets.push({ id: dl.id, title: `${dl.name} (daily)`, faction: dl.faction, safe: true, daily: date, note: `Today's daily Nachtklus, the same for everyone: the safe holds double. Your best haul today: ${fmt((h.dailyBest[date] || 0))}.` }); }
    const kinds = Object.keys(JOBS).filter((k) => k !== 'kratten' && !JOBS[k].faction), rest = pick.filter((l) => !h.targets.some((t) => t.id === l.id));
    for (const l of rest.slice(0, 2)) h.targets.push({ id: l.id, title: l.name, faction: l.faction, safe: true, kind: 'kratten', note: `${FNAME[l.faction] || 'Rival'} back rooms at night: spice crates and a safe.${l.owned ? ' (Yours by day, but they sneak stock back in at night.)' : ''}` });
    const nSpecial = rank() >= 3 ? 2 : 1, near = kinds.filter((k) => JOBS[k].rank <= rank() + 1); // the next tier shows up locked, as a teaser
    let added = 0;
    if (h.done.tutorial && near.length) for (const l of rest.slice(2).concat(rest.slice(0, 2))) { // one special job a night, two for a Kruidenbaron and up
      if (added >= nSpecial) break; const k = near[Math.floor(r() * near.length)]; if (h.targets.some((t) => t.kind === k)) continue;
      h.targets.push({ id: l.id, title: `${l.name} · ${JOBS[k].name}`, faction: l.faction, kind: k, safe: k === 'stroom' || k === 'spook', note: JOBS[k].text }); added++;
    }
    if (h.done.tutorial) for (const [k, J] of Object.entries(JOBS)) { // a faction job most nights (always the first time), on one of that faction's joints
      if (!J.faction) continue; const fl = lv.filter((l) => l.faction === J.faction); if (!fl.length) continue; fl.sort((a, b) => hashStr(`${k}#${d}#${a.id}`) - hashStr(`${k}#${d}#${b.id}`));
      if ((h.firstSeen || {})[k] && r() > 0.6) continue;
      const l = fl.find((x) => !h.targets.some((t) => t.id === x.id)) || fl[0];
      h.targets = h.targets.filter((t) => !(t.id === l.id && !t.daily)); h.targets.push({ id: l.id, title: `${l.name} · ${J.name}`, faction: l.faction, kind: k, safe: true, note: `${TIPPER[J.faction] ? `${TIPPER[J.faction]}'s tip. ` : ''}${J.text}` });
      h.firstSeen = h.firstSeen || {}; if (!h.firstSeen[k]) h.firstSeen[k] = d;
    }
  }
  function cap() { const h = ensure(), c = deps.garage ? deps.garage.stats().cargo : 300; return 2 + (h.tools.bag ? 1 : 0) + (c >= 800 ? 2 : c >= 550 ? 1 : 0); }
  function coolDown() { // hot crates older than HOT_DAYS become ordinary crates (sell on Kaasplaats)
    const h = ensure(), d = day(); let n = 0;
    let stockLines = [];
    h.hot = h.hot.filter((x) => { if (d - x.day < HOT_DAYS) return true; const L = LOOT[x.f || 'lampas']; if (L.cool) { const e = econ.ensure(), k = `${L.cool[0]}:${L.cool[1]}`; e.stock[k] = +((e.stock[k] || 0) + L.cool[2] * x.n).toFixed(2); stockLines.push(`${L.cool[2] * x.n} kg ${L.name}`); } else n += x.n; return false; });
    if (stockLines.length && deps.toast) deps.toast('COOLED DOWN', `Stolen goods went into your warehouse stock: ${stockLines.join(', ')}.`, 4);
    if (n) { state.loot = (state.loot || 0) + n; if (deps.toast) deps.toast('COOLED DOWN', `${n} stolen crate(s) aren't hot any more. Sell them on Kaasplaats as ordinary Lampas crates.`, 4); if (deps.save) deps.save(); }
  }
  const hotCount = () => ensure().hot.reduce((a, x) => a + x.n, 0);
  const hotValue = () => ensure().hot.reduce((a, x) => a + x.n * LOOT[x.f || 'lampas'].fence, 0);
  function fence(el) {
    const h = ensure(), n = hotCount(), v = hotValue(); if (!n) return;
    deps.addMoney(v, el); h.hot = [];
    if (deps.toast) deps.toast('PANDJESHUIS SPASIBO', `The Russian takes ${n} hot crate(s): +${fmt(v)}. "I don't ask, you don't tell. Is good system."`, 4);
    if (deps.save) deps.save();
  }
  function buyPlan(n, el) {
    const h = ensure(), t = h.targets[n]; if (!t) return;
    if (h.freePlans > 0) h.freePlans--; else { if (state.money < PLAN_COST) return 'Not enough Wilders.'; deps.addMoney(-PLAN_COST, el); }
    h.plans[t.id] = day();
    if (deps.toast) deps.toast('FLOOR PLAN', `Kevin sketched ${t.title} on a napkin: you'll see the guards' sight cones tonight.`, 3);
    if (deps.save) deps.save();
  }
  const rank = () => (deps.rank ? deps.rank() : 9);
  function buyTool(id, el) {
    const h = ensure(), T = TOOLS.find((x) => x.id === id); if (!T || h.tools[id]) return;
    if (rank() < (T.rank || 0)) return `The Russian: "For ${RANK_NAMES[T.rank]}, not for you. Yet."`;
    if (state.money < T.price) return 'Not enough Wilders.';
    deps.addMoney(-T.price, el); h.tools[id] = day(); if (deps.save) deps.save();
  }
  const lockOf = (t) => { const J = JOBS[t.kind || 'kratten']; if (!J || t.tutorial || t.daily) return null; if (rank() < J.rank) return `opens at ${RANK_NAMES[J.rank]}${afterAct(J.rank, state)}`; if (J.needs && !ensure().tools[J.needs] && !(J.needs === 'nv' && state.gear && state.gear.nvg)) return 'needs night-vision goggles'; return null; };
  // Sluipen XP for the night's work (js/vaardigheden.js): home with the haul, more for a quiet run, most for a ghost run
  function skEnd(res) { if (!deps.xp || !res) return; if (res.died || res.failed) return deps.xp('sluipen', 5, 'Caught, but you learned something.'); deps.xp('sluipen', 20 + (res.ghost ? 25 : !res.loud ? 10 : 0), res.ghost ? 'A ghost run: nobody knew you were there.' : 'Home with the haul.'); }
  function go(n) {
    const h = ensure(), t = h.targets[n]; if (!t) return;
    const lock = lockOf(t); if (lock) { if (deps.toast) deps.toast('PLANNENBORD', `Kevin: "Not this one yet, boss. It ${lock}."`, 3); return; }
    const extra = Math.min(4, h.susp[t.faction] || 0);
    if (deps.closePC) deps.closePC();
    const kind = t.kind || 'kratten';
    if (t.ext) { deps.go(t.id, { title: t.title, day: day(), cap: cap(), cased: true, lockpick: !!h.tools.lockpick, shoes: !!h.tools.shoes, nv: !!h.tools.nv || !!(state.gear && state.gear.nvg), faction: t.faction, kind: t.kind, word: t.word, docs: t.docs, absent: t.absent, extra: 0, theme: t.theme, to: t.to,
      onEnd: (res) => { h.runs++; skEnd(res); if (!res.loud && (res.docs || []).length) h.clean++; if (t.onEnd) t.onEnd(res); setTimeout(() => { econ.advance('on a Nachtklus'); if (deps.save) deps.save(); }, 4500); if (deps.save) deps.save(); } }); return; }
    deps.go(t.id, { title: t.title, day: day(), cap: cap(), cased: h.plans[t.id] === day() || !!t.tutorial, lockpick: !!h.tools.lockpick, shoes: !!h.tools.shoes, nv: !!h.tools.nv || !!(state.gear && state.gear.nvg), faction: t.faction, safe: !!t.safe, special: t.tutorial ? 'grill' : kind === 'recept' ? 'book' : null, kind, blackout: kind === 'stroom', cashX: (t.daily ? 2 : 1) * (kind === 'stroom' ? 1.5 : 1), extra: kind === 'spook' ? Math.max(2, extra) : extra, flare: t.faction === 'abdavissies' && extra >= 2, /* js/specialists.js: a Lichtkogelman among the guards */ onEnd: (res) => ended(t, res) });
  }
  function ended(t, res) {
    const h = ensure(), lines = [];
    h.runs++; skEnd(res);
    let crates = res.crates * (t.kind === 'stroom' ? 2 : 1);
    if (res.loud && crates && !(deps.garage && deps.garage.has('luik'))) { crates--; lines.push('The Lampas rammed the van on the way home: one crate fell out the back (a hidden compartment would have kept it).'); }
    if (crates) { h.hot.push({ n: crates, day: day(), f: t.faction }); const L = LOOT[t.faction] || LOOT.lampas; lines.push(`${crates} hot crate(s) of ${L.name} in the warehouse: The Russian buys them now for ${fmt(L.fence)} each, or wait ${HOT_DAYS} days${L.cool ? ` and they go into your stock (${L.cool[2]} kg ${L.cool[0]} each)` : ` and sell them for ${fmt(150 * M)} on Kaasplaats`}.`); }
    if (res.cash) { deps.addMoney(res.cash); lines.push(`Safe: +${fmt(res.cash)}.`); }
    if (t.daily) { const haul = res.cash + res.crates * 150 * M; if (haul > (h.dailyBest[t.daily] || 0)) { h.dailyBest[t.daily] = haul; lines.push(`New best daily haul: ${fmt(haul)}.`); } }
    if (t.kind === 'recept' && res.book) { deps.addMoney(JOBS.recept.pay); h.books = (+h.books || 0) + 1; lines.push(`Kevin takes the ${FNAME[t.faction] || 'rival'} recipe book: +${fmt(JOBS.recept.pay)}. "Bro, they put cinnamon in everything."`); }
    if (t.kind === 'bug' && res.bugsOf && res.bugs >= res.bugsOf) { deps.addMoney(JOBS.bug.pay); h.freePlans += 2; h.susp[t.faction] = Math.max(0, (h.susp[t.faction] || 0) - 1); lines.push(`Both bugs are live: +${fmt(JOBS.bug.pay)} and 2 free floor plans. You hear them plan their guard rota, so they're less on edge.`); }
    else if (t.kind === 'bug' && res.bugs) lines.push(`Only ${res.bugs} of ${res.bugsOf} bugs planted: the Fluisteraar pays for both or nothing.`);
    if (t.kind === 'kas' && res.seeds) {
      const e = econ.ensure(), kg = 12 * K * res.seeds, k = 'zaatar:bio'; e.stock[k] = +((e.stock[k] || 0) + kg).toFixed(2); deps.addMoney(JOBS.kas.pay * res.seeds);
      lines.push(`${res.seeds} tray(s) of heirloom seeds: Ome Joop plants them on his volkstuin (+${kg} kg Bio zaatar in stock) and the Albert Kuip defector pays +${fmt(JOBS.kas.pay * res.seeds)}. ${res.seeds >= (res.seedsOf || 2) ? '"Organic, fair-trade and stolen. Very on-brand."' : 'He wanted both trays.'}`);
    } else if (t.kind === 'kas') lines.push('No seeds tonight. The Noshgey will post about it anyway.');
    if (t.kind === 'ruim' && res.smokkel) {
      h.hot.push({ n: 2 * res.smokkel, day: day(), f: 'abdavissies' }); deps.addMoney(JOBS.ruim.pay * res.smokkel);
      lines.push(`${res.smokkel} bundle(s) of smokkelwaar: ${2 * res.smokkel} hot crates of dock spice, and De Fluisteraar pays +${fmt(JOBS.ruim.pay * res.smokkel)} for the manifest${res.smokkel > 1 ? 's' : ''}. (whispers) "Now I know which ships to watch."`);
    } else if (t.kind === 'ruim') lines.push('The smuggler\'s chest stayed shut. The keys are still on that belt.');
    if (t.kind === 'spook') { if (res.ghost && !res.failed && !res.kills && (res.crates || res.cash || res.book)) { deps.addMoney(JOBS.spook.pay); lines.push(`Ghost contract done: +${fmt(JOBS.spook.pay)}. "Like you were never there," says the voice on the phone.`); } else lines.push('The ghost contract is blown. No bonus tonight.'); }
    if (res.kos) lines.push(`${res.kos} guard(s) wake up tomorrow with a headache and no idea what happened.`);
    const got = res.crates || res.cash || res.grill || res.book || res.seeds || res.smokkel || (t.kind === 'bug' && res.bugs);
    if (econ.addRep && got) econ.addRep(res.loud ? 60 : t.kind === 'spook' && !res.failed ? 300 : 150);
    if (res.grill) {
      h.done.tutorial = true; const e = econ.ensure(); e.machines.grill = (e.machines.grill || 0) + 1;
      lines.push("Dad's old grill is back in the warehouse. Sell it to a joint, or strip it in the Werkplaats.");
      if (econ.learn) setTimeout(() => econ.learn('spion'), 8000);
    }
    if (res.loud) {
      const e = econ.ensure();
      if (t.faction === 'lampas' && !state.act1) { e.heat.lampas = Math.min(100, (e.heat.lampas || 0) + 20); lines.push('It got loud: Lampas heat +20.'); }
      else if ((t.faction === 'noshgey' && !state.act2) || (t.faction === 'abdavissies' && !state.act3)) { e.heat[t.faction] = Math.min(100, (e.heat[t.faction] || 0) + 15); lines.push(`It got loud: ${FNAME[t.faction]} heat +15. Enough of that and they come for your warehouse.`); } // per-act extras: loud nights feed their siege
      else lines.push('It got loud. They will remember this.');
    } else if (got) {
      h.clean++; lines.push('Clean: nobody saw a thing, no heat.');
      if (res.ghost) { const g = Math.round(((res.cash || 0) + res.crates * FENCE) * 0.5 / 10) * 10; h.ghosts = (+h.ghosts || 0) + 1; if (g) deps.addMoney(g); if (econ.addRep) econ.addRep(100); lines.push(`GHOST: no alarm, nobody hurt. Bonus +${fmt(g)} and extra reputation.`); }
    }
    if (got && t.kind !== 'bug') h.susp[t.faction] = (h.susp[t.faction] || 0) + 1;
    if (!lines.length) lines.push('You drove home with nothing. Tomorrow is another night.');
    const td = econ.today && econ.today(); if (td) td.heist = `Nachtklus ${t.title || ''}: ${res.loud ? 'loud' : 'clean'}${crates ? `, ${crates} hot crate(s) in the warehouse` : ''}${res.cash ? `, safe ${fmt(res.cash)}` : ''}${!res.loud && got && res.ghost ? ', ghost bonus' : ''}${got ? '' : ', nothing taken'}`; // the Dagrapport line (pt14 s2 #3)
    const show = () => { if (deps.covered && deps.covered()) { setTimeout(show, 150); return; } if (deps.toast) deps.toast(res.loud ? 'NACHTKLUS · LOUD' : 'NACHTKLUS · CLEAN', lines.join('<br>'), 7); setTimeout(() => { econ.advance('on a Nachtklus'); coolDown(); if (deps.save) deps.save(); }, 7000); }; // a heist is a raid: it takes the whole day. It fired under the loading cover and the day-end toasts replaced it 1.9 s after the lift: wait for the lift, then hold it its 7 s (pt14 s2 #3)
    show();
    if (deps.save) deps.save();
  }

  function html() {
    if (econ.learn && !(econ.has && econ.has('nachtklus'))) setTimeout(() => econ.learn('nachtklus'), 300);
    const h = ensure(); coolDown();
    let out = (deps.topHTML ? deps.topHTML() : '') + `<div class="well"><b>Plannenbord</b> · tonight's Nachtklussen · bag: <b>${cap()} slots</b> per trip to the van · clean nights: <b>${h.clean}</b> of ${h.runs}${h.freePlans ? ` · free floor plans: <b>${h.freePlans}</b> (from a spy module or a Naknik scout)` : ''}<br><small>Sneak in at night, fill the bag, carry it out to the Oofmobiel, drive home. Being seen fills the alarm; a full alarm turns it into a loud raid (heat). A floor plan shows the guards' sight cones. Every hit on a faction makes them more careful next time.</small></div>`;
    out += '<table class="list" style="margin-top:8px"><tr><th>Target</th><th>What\'s there</th><th>Guards</th><th></th></tr>';
    for (const [n, t] of h.targets.entries()) {
      const planned = h.plans[t.id] === day() || t.tutorial || t.ext, s = h.susp[t.faction] || 0;
      const lock = lockOf(t), J = JOBS[t.kind];
      out += `<tr${lock ? ' style="opacity:.6"' : ''}><td><b>${t.title}</b><br><small>${FNAME[t.faction] || ''}${t.tutorial ? ' · tutorial' : J && t.kind !== 'kratten' ? ` · <b>${J.name}</b>` : ''}</small></td><td><small>${t.note}</small></td><td><small>${t.guards || (t.kind === 'stroom' ? 'torches' : s ? `on edge (+${Math.min(4, s)})` : 'skeleton crew')}</small></td><td>${lock ? `<small style="color:#888">🔒 ${lock}</small>` : `${planned ? '<small style="color:#070">floor plan ✓</small><br>' : `<button class="b95" data-hplan="${n}">${h.freePlans ? `Free floor plan (${h.freePlans} left)` : `Floor plan ${fmt(PLAN_COST)}`}</button><br>`}<button class="b95" data-hgo="${n}" style="margin-top:4px">Go tonight</button>`}</td></tr>`;
    }
    out += '</table>';
    const hot = hotCount();
    out += `<div class="well" style="margin-top:8px"><b>Pandjeshuis Spasibo</b> · The Russian fences hot goods · Hot crates: <b>${hot}</b> ${hot ? `<button class="b95" data-hfence>Sell all for ${fmt(hotValue())}</button>` : ''}<br><small>Or wait ${HOT_DAYS} market days: Lampas crates sell for W 1.500 on Kaasplaats, Bio and dock-spice crates go into your warehouse stock (80 kg Bio paprika, 40 kg kardemom).</small></div>`;
    out += '<table class="list" style="margin-top:8px"><tr><th>Tools from The Russian</th><th>What it does</th><th>Price</th><th></th></tr>';
    for (const T of TOOLS) out += `<tr><td><b>${T.name}</b></td><td><small>${T.text}</small></td><td>${fmt(T.price)}</td><td>${h.tools[T.id] ? '<b style="color:#070">owned</b>' : rank() < (T.rank || 0) ? `<small style="color:#888">at rank ${RANK_NAMES[T.rank]}</small>` : `<button class="b95" data-htool="${T.id}">Buy</button>`}</td></tr>`;
    out += '<tr><td colspan="4"><small>Stay in the <b>shadows</b>: in a lit room a guard spots you from far, in the dark only up close. The <b>stroomkast</b> (fuse box) near the way in cuts every light, until a guard walks over and fixes it. Come up behind a guard who hasn\'t seen you and press E for a <b>slaapgreep</b> (no kill). Guns are loud: any unsilenced shot fills the alarm; the MP5SD and the CZ suppressor (The Russian, after Kipkruidenkwartier) stay quiet. No alarm and nobody hurt is a <b>ghost</b> run: +50% on the haul.</small></td></tr>';
    out += `<tr><td colspan="4"><small><b>Night jobs</b>: ${Object.values(JOBS).filter((J) => !J.faction || Object.keys(h.firstSeen || {}).some((k) => JOBS[k] === J)).map((J) => `${J.name} (${RANK_NAMES[J.rank]}${J.needs ? ', goggles' : ''})${rank() >= J.rank ? ' ✓' : ''}`).join(' · ')}</small></td></tr>`;
    return out + '</table>';
  }
  function bind(body, rerender) {
    const msg = (m) => { if (m && deps.toast) deps.toast('PLANNENBORD', m, 2.5); rerender(); };
    if (deps.topBind) deps.topBind(body, rerender);
    body.querySelectorAll('[data-hplan]').forEach((b) => b.onclick = () => msg(buyPlan(+b.dataset.hplan, b)));
    body.querySelectorAll('[data-hgo]').forEach((b) => b.onclick = () => go(+b.dataset.hgo));
    const f = body.querySelector('[data-hfence]'); if (f) f.onclick = () => { fence(f); rerender(); };
    body.querySelectorAll('[data-htool]').forEach((b) => b.onclick = () => msg(buyTool(b.dataset.htool, b)));
  }
  const addHot = (n, f = 'lampas') => { if (!(n > 0)) return; ensure().hot.push({ n, day: day(), f }); if (deps.save) deps.save(); }; // hot crates from elsewhere: a kaping on the A10 (js/kaping.js)
  return { ensure, html, bind, go, fence, cap, hotCount, coolDown, addHot };
}
