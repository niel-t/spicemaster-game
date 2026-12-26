// Vaardigheden (2026-12-26, Tristan: "Go for 1", skills that grow by doing): Eddy gets better at what he actually does.
// Five skills, each from level 1 to 10, and each one only grows by doing it:
//   Afdingen  every deal haggled, every push that works, every story they swallow   (js/haggle.js)
//   Mengen    vaten tipped and blue bags stacked with your own hands, and the night batch   (js/productie.js, economy advance)
//   Rijden    trips in the Oofmobiel: arriving, clean (no dents), under par, rivals wrecked, the politie shaken off   (js/rit.js wrappers in main.js)
//   Vechten   knockdowns, counters, raids won, a boss floored   (js/mission.js)
//   Sluipen   slaapgrepen, Nachtklussen pulled off, ghost runs   (js/mission.js, js/heist.js)
// Every level gives a small bonus of its own, and at levels 3, 6 and 9 Eddy picks one of two perks (it stays for good).
// Not the knacks (js/woning.js PERKS: one pick of three at reputation milestones, combat only): these are tied to one
// skill, grow from the work itself, and most of them touch the trade, the van and the Nachtklus instead of the fight.
// Slow start (Tristan 2026-11-15: "start slow, hustle, then become a real trader"): the rank caps the level.
// Hulpje 3, Mengmeester 5, Kruidenhandelaar 7, Kruidenbaron 9, Spice Master 10. XP past the cap is kept, so a rank-up
// can bring a level (or two) at once. Perk picks wait until Shooki's tutorial is done and Eddy is not busy.
// state.skills = { xp: { afdingen, mengen, rijden, vechten, sluipen }, perks: { afdingen: [i3, i6, i9] }, seen: { skill: level }, seeded, day, dayXp: {} }
// An old save has no state.skills: ensure() fills it, and seed() once gives Eddy half the XP his Cijfers (js/stats.js) say
// he has earned already, so a veteran Eddy does not start as a beginner.

import { registerSave } from './save.js';
registerSave('skills');

export const SKILLS = [
  { id: 'afdingen', name: 'Afdingen', en: 'Haggling', icon: '🤝', how: 'Haggle with real people: every deal, every push that works, every story they believe.',
    lvl: (L) => ({ hgPush: 0.02 * (L - 1) }), lvlText: (L) => `+${2 * (L - 1)}% chance that a push works`,
    perks: [
      [{ name: 'Lange adem', desc: 'Everyone takes one more push before their price is final.', fx: { hgPat: 1 } },
        { name: 'Eerlijk duurt het langst', desc: 'A story that gets caught costs no trust.', fx: { hgSafe: 1 } }],
      [{ name: 'Sterk openingsbod', desc: 'They open 30% closer to your price.', fx: { hgOpen: 0.3 } },
        { name: 'Gladde prater', desc: 'Your stories are believed 15% more often.', fx: { hgStory: 0.15 } }],
      [{ name: 'Handjeklap', desc: 'Every deal earns twice the trust.', fx: { hgTrust: 0.5 } },
        { name: 'Gouden tong', desc: 'A push that works closes 25% more of the gap.', fx: { hgGap: 0.25 } }],
    ] },
  { id: 'mengen', name: 'Mengen', en: 'Mixing', icon: '🥄', how: 'Lift vaten and tip them into the mixer, fill and stack blue bags yourself. The night batch counts a little too.',
    lvl: (L) => ({ mxCare: 0.04 * (L - 1) }), lvlText: (L) => `${4 * (L - 1)}% fewer slips by the Naknikim`,
    perks: [
      [{ name: 'Sterke rug', desc: 'Tip twice as many vaten a day with your own hands.', fx: { mxHelp: 1 } },
        { name: 'Neus voor kruiden', desc: '+¼ star on every batch.', fx: { mxQ: 0.25 } }],
      [{ name: 'Strakke ploeg', desc: 'Night batches +6% kg.', fx: { mxKg: 0.06 } },
        { name: 'Scherp oog', desc: 'The Naknikim slip half as often.', fx: { mxCare: 0.5 } }],
      [{ name: 'Meester van de kuip', desc: '+½ star on every batch.', fx: { mxQ: 0.5 } },
        { name: 'Ploegbaas', desc: 'Night batches +10% kg.', fx: { mxKg: 0.1 } }],
    ] },
  { id: 'rijden', name: 'Rijden', en: 'Driving', icon: '🚐', how: 'Drive the Oofmobiel: arrive, arrive clean, beat the par, wreck the rivals who ram you, shake off the politie.',
    lvl: (L) => ({ rdWear: 0.03 * (L - 1) }), lvlText: (L) => `${3 * (L - 1)}% less wear on the van`,
    perks: [
      [{ name: 'Zachte voet', desc: 'Dents cost half the wear.', fx: { rdDent: 0.5 } },
        { name: 'Zuinige voet', desc: 'Every fourth drive costs no diesel.', fx: { rdFuel: 1 } }],
      [{ name: 'Maatje van Mo', desc: 'Repairs at Garage Mo are 15% cheaper.', fx: { rdRepair: 0.15 } },
        { name: 'Chauffeurskorting', desc: 'Snelreis is 25% cheaper.', fx: { rdFare: 0.25 } }],
      [{ name: 'Kaasland op je duim', desc: 'Par times 15% longer: a bigger time bonus on every paid run.', fx: { rdPar: 0.15 } },
        { name: 'Koele kop', desc: 'Flitser fines 25% lower.', fx: { rdFlits: 0.25 } }],
    ] },
  { id: 'vechten', name: 'Vechten', en: 'Fighting', icon: '👊', how: 'Fight on raids: floor them, counter them, win the raid, drop the boss.',
    lvl: (L) => ({ vcDown: 0.05 * (L - 1) }), lvlText: (L) => `Floored foes stay down ${5 * (L - 1)}% longer`,
    perks: [
      [{ name: 'Ontwapenaar', desc: 'A foe reeling from the Maboota drops his knife or bat twice as often.', fx: { vcDisarm: 0.35 } },
        { name: 'Tegenaanval', desc: 'A COUNTER also dazes everyone within 2.5 m.', fx: { vcCounter: 1 } }],
      [{ name: 'Eerste klap', desc: '30% chance the first swing floors a foe who saw you coming.', fx: { vcFirst: 0.3 } },
        { name: 'Dreun', desc: 'The overhead slam hits up to five foes, wider.', fx: { vcSlam: 2 } }],
      [{ name: 'Straatvechter', desc: 'Every fifth knockdown in a raid gives back a heart.', fx: { vcHeal: 1 } },
        { name: 'Intimidatie', desc: 'Floor someone and everyone within 6 m flinches before attacking.', fx: { vcScare: 1 } }],
    ] },
  { id: 'sluipen', name: 'Sluipen', en: 'Sneaking', icon: '🌙', how: 'Nachtklussen: slaapgrepen, a full bag home, and above all a ghost run with no alarm.',
    lvl: (L) => ({ slAlarm: 0.03 * (L - 1) }), lvlText: (L) => `The alarm rises ${3 * (L - 1)}% slower`,
    perks: [
      [{ name: 'Stille hand', desc: 'Safes crack 30% faster and quieter.', fx: { slPick: 0.3 } },
        { name: 'Diepe zakken', desc: '+1 space in the bag on a Nachtklus.', fx: { slBag: 1 } }],
      [{ name: 'Koel bloed', desc: 'The alarm cools twice as fast while nobody hunts you.', fx: { slCool: 1 } },
        { name: 'Zakkenroller', desc: '+15% cash from every safe.', fx: { slCash: 0.15 } }],
      [{ name: 'Spook', desc: 'Once a Nachtklus, the alarm stops at 99% instead of going off.', fx: { slSpook: 1 } },
        { name: 'Lange vingers', desc: 'The slaapgreep works from further away and more from the side.', fx: { slReach: 1 } }],
    ] },
];
export const BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const MAX_LVL = 10;
export const PERK_AT = [3, 6, 9];
export const CAP_BY_RANK = [3, 5, 7, 9, 10]; // Hulpje, Mengmeester, Kruidenhandelaar, Kruidenbaron, Spice Master (economy.js RANKS)
export const xpFor = (L) => 25 * (L - 1) * L; // total XP to reach level L: 0, 50, 150, 300, 500, 750, 1050, 1400, 1800, 2250
const DAY_CAP = { mengen: 120 }; // the night batch and the hands-on work can't level Mengen in a week by grinding one day
const RANK_NAMES = ['Hulpje', 'Mengmeester', 'Kruidenhandelaar', 'Kruidenbaron', 'Spice Master'];

// deps: state, rank() 0-4, day(), toast, beep, choice(who, html, options, cb), busy(), calm(), held() (the tutorial: no picks yet), save()
export function createVaardigheden(deps) {
  const { state } = deps;
  function ensure() {
    const s = state.skills && typeof state.skills === 'object' ? state.skills : (state.skills = {});
    if (!s.xp || typeof s.xp !== 'object') s.xp = {};
    if (!s.perks || typeof s.perks !== 'object') s.perks = {};
    if (!s.seen || typeof s.seen !== 'object') s.seen = {};
    if (!s.dayXp || typeof s.dayXp !== 'object') s.dayXp = {};
    for (const k of SKILLS) { s.xp[k.id] = Math.max(0, +s.xp[k.id] || 0); if (!Array.isArray(s.perks[k.id])) s.perks[k.id] = []; s.seen[k.id] = Math.max(1, s.seen[k.id] | 0); }
    return s;
  }
  const cap = () => CAP_BY_RANK[Math.max(0, Math.min(4, deps.rank() | 0))];
  const rawLevel = (id) => { const x = ensure().xp[id]; let L = 1; while (L < MAX_LVL && x >= xpFor(L + 1)) L++; return L; };
  const level = (id) => Math.min(rawLevel(id), cap());
  const capRank = (L) => CAP_BY_RANK.findIndex((c) => c >= L); // the rank a level needs

  // ---- the effects: every level's own bonus plus the perks picked, summed per key (callers ask fx('hgPush') etc.)
  let fxCache = null, fxSig = '';
  function fx(k) {
    const s = ensure(), sig = SKILLS.map((d) => level(d.id) + ':' + s.perks[d.id].join('')).join('|');
    if (sig !== fxSig || !fxCache) {
      fxSig = sig; fxCache = {};
      for (const d of SKILLS) {
        const L = level(d.id); for (const [key, v] of Object.entries(d.lvl(L))) fxCache[key] = (fxCache[key] || 0) + v;
        s.perks[d.id].forEach((pick, tier) => { const p = d.perks[tier] && d.perks[tier][pick]; if (p && L >= PERK_AT[tier]) for (const [key, v] of Object.entries(p.fx)) fxCache[key] = (fxCache[key] || 0) + v; });
      }
    }
    return fxCache[k] || 0;
  }

  // ---- XP: only from doing. why: a short line for the level-up toast
  function xp(id, n, why) {
    const d = BY_ID[id]; if (!d || !(n > 0) || state.step === 'title') return;
    const s = ensure(), today = deps.day ? deps.day() : 0;
    if (s.day !== today) { s.day = today; s.dayXp = {}; }
    if (DAY_CAP[id]) { const left = DAY_CAP[id] - (s.dayXp[id] || 0); if (left <= 0) return; n = Math.min(n, left); }
    s.dayXp[id] = (s.dayXp[id] || 0) + n;
    const before = level(id); s.xp[id] += n;
    if (level(id) > before) levelUp(id, why);
  }
  function levelUp(id, why) {
    const s = ensure(), d = BY_ID[id], L = level(id); if (L <= s.seen[id]) return;
    s.seen[id] = L; fxCache = null;
    const perk = PERK_AT.includes(L) ? ' A perk to pick: it comes up when Eddy has a quiet moment (or Overzicht, Tab, > Vaardigheden).' : !s.told ? ' All five skills: Overzicht (Tab) > Vaardigheden.' : ''; s.told = true;
    const top = L >= cap() && L < MAX_LVL ? ` That is as far as a ${RANK_NAMES[deps.rank() | 0] || 'Hulpje'} goes: more at ${RANK_NAMES[capRank(L + 1)]}.` : '';
    if (deps.toast) deps.toast(`${d.name.toUpperCase()} ${L}`, `${why ? why + ' ' : ''}${d.lvlText(L)}.${perk}${top}`, 4);
    if (deps.beep) { deps.beep(660, 0.08, 'triangle', 0.05); setTimeout(() => deps.beep(990, 0.12, 'triangle', 0.05), 110); }
    if (deps.save) deps.save();
  }
  // a rank-up can open levels that were banked: say so once the rank lands
  function rankCheck() { for (const d of SKILLS) if (level(d.id) > ensure().seen[d.id]) levelUp(d.id, `${RANK_NAMES[deps.rank() | 0]}: the hustle pays off.`); }

  // ---- perks: one pick at levels 3, 6 and 9, offered when it is quiet (as the knacks are, js/woning.js)
  const owed = (id) => { const s = ensure(), L = level(id); return PERK_AT.findIndex((at, t) => L >= at && s.perks[id][t] == null); }; // the first perk tier earned and not picked, or -1
  const pending = () => SKILLS.filter((d) => owed(d.id) >= 0).map((d) => d.id);
  let picking = false, later = 0;
  function offer(id) {
    const d = BY_ID[id], tier = owed(id); if (!d || tier < 0 || picking) return false;
    const [a, b] = d.perks[tier]; picking = true;
    deps.choice('Eddy Jr.', `${d.icon} <b>${d.name} ${PERK_AT[tier]}</b>. I'm getting the hang of this. Pick one, it stays for good.<br><small><b>${a.name}</b>: ${a.desc}<br><b>${b.name}</b>: ${b.desc}</small>`,
      [a.name, b.name, 'Later'], (i) => {
        picking = false;
        if (i > 1) { later = 90; return; } // Later: ask again in a minute and a half (or pick it in Overzicht > Vaardigheden)
        ensure().perks[id][tier] = i; fxCache = null;
        if (deps.beep) deps.beep(880, 0.08, 'triangle', 0.05);
        if (deps.toast) deps.toast('NIEUWE PERK', `${d.name}: <b>${d.perks[tier][i].name}</b>. ${d.perks[tier][i].desc}`, 3.4);
        if (deps.save) deps.save();
      });
    return true;
  }
  let tickT = 2, rankSeen = -1;
  function update(dt) {
    if (state.step !== 'free') return;
    seed(); // once per save (s.seeded)
    if ((tickT -= dt) > 0) return; tickT = 1;
    const r = deps.rank() | 0; if (r !== rankSeen) { if (rankSeen >= 0) rankCheck(); rankSeen = r; }
    if (later > 0) { later--; return; }
    if (picking || (deps.held && deps.held()) || (deps.busy && deps.busy()) || (deps.calm && !deps.calm())) return;
    const p = pending(); if (p.length) offer(p[0]);
  }

  // ---- an old save: what Eddy did before the skills existed counts for half (js/stats.js counters), once
  function seed() {
    const s = ensure(); if (s.seeded) return; s.seeded = true;
    const n = (state.stats && state.stats.n) || {}, half = (v) => Math.round(Math.max(0, +v || 0) / 2);
    const from = { afdingen: (n.haggles || 0) * 10, mengen: Math.min(900, (n.kg || 0) / 400), rijden: (n.days || 0) * 4 + (n.escapes || 0) * 15, vechten: (n.kos || 0) * 3 + (n.raids || 0) * 15, sluipen: (n.heists || 0) * 40 };
    for (const d of SKILLS) { s.xp[d.id] += half(from[d.id]); s.seen[d.id] = Math.max(s.seen[d.id], level(d.id)); }
    fxCache = null;
  }

  // ================================================================== Overzicht > Vaardigheden (js/hub.js)
  const bar = (f, col) => `<span style="display:inline-block;width:150px;height:10px;border:1px solid #7a9ab8;border-radius:5px;vertical-align:middle;background:linear-gradient(90deg,${col} ${Math.round(f * 100)}%,#fff ${Math.round(f * 100)}%)"></span>`;
  function html() {
    const s = ensure(), c = cap(), r = deps.rank() | 0;
    let h = `<div class="well"><b>Vaardigheden</b> · what Eddy gets better at by doing it. Every level gives a small bonus, and at levels ${PERK_AT.join(', ')} you pick a perk that stays for good.<br><small>As a <b>${RANK_NAMES[r]}</b> a skill goes up to level <b>${c}</b>${c < MAX_LVL ? ` (${RANK_NAMES[r + 1]}: ${CAP_BY_RANK[r + 1]})` : ''}. XP past that is kept for later.</small></div>`;
    for (const d of SKILLS) {
      const L = level(d.id), raw = rawLevel(d.id), x = s.xp[d.id], top = L >= MAX_LVL, capped = !top && L >= c && x >= xpFor(L + 1);
      const f = top ? 1 : Math.min(1, (x - xpFor(L)) / (xpFor(L + 1) - xpFor(L)));
      const next = top ? 'Top level' : L >= c && !capped ? `${Math.round(x - xpFor(L))} / ${xpFor(L + 1) - xpFor(L)} XP banked for level ${L + 1}, which opens at ${RANK_NAMES[capRank(L + 1)]}` : capped ? `<b>Full</b> for a ${RANK_NAMES[r]}: ${raw > L ? `${raw - L} level${raw - L > 1 ? 's' : ''} banked, ` : ''}more at ${RANK_NAMES[capRank(L + 1)]}` : `${Math.round(x - xpFor(L))} / ${xpFor(L + 1) - xpFor(L)} XP to level ${L + 1}`;
      h += `<div class="well" style="margin-top:8px"><b style="font-size:15px">${d.icon} ${d.name}</b> <small>(${d.en})</small> · level <b>${L}</b>${L < MAX_LVL ? ` / ${Math.min(MAX_LVL, c)}` : ''}<br>${bar(f, capped ? '#e8a01a' : '#3a9ae0')} <small>${next}</small><br>`;
      h += `<small>${d.how}<br>Now: <b>${L > 1 ? d.lvlText(L) : 'nothing yet'}</b>${!top ? ` · next level: ${d.lvlText(L + 1)}` : ''}</small>`;
      h += '<table class="list" style="margin-top:6px">';
      d.perks.forEach((pair, t) => {
        const at = PERK_AT[t], got = s.perks[d.id][t], open = L >= at && got == null;
        h += `<tr><td style="white-space:nowrap;vertical-align:top"><small>Level ${at}</small></td>${pair.map((p, i) => `<td style="vertical-align:top${got === i ? ';background:#e6f6d8' : got != null ? ';opacity:.45' : ''}"><small><b>${got === i ? '✓ ' : ''}${p.name}</b><br>${p.desc}</small>${open ? `<br><button class="ovb" data-sk="${d.id}:${t}:${i}">Pick</button>` : ''}</td>`).join('')}</tr>`;
      });
      h += '</table></div>';
    }
    return h;
  }
  function bind(body, rerender) {
    body.querySelectorAll('[data-sk]').forEach((b) => b.onclick = () => {
      const [id, t, i] = b.dataset.sk.split(':'), tier = +t, pick = +i, d = BY_ID[id];
      if (!d || owed(id) !== tier) return;
      ensure().perks[id][tier] = pick; fxCache = null;
      if (deps.beep) deps.beep(880, 0.08, 'triangle', 0.05);
      if (deps.toast) deps.toast('NIEUWE PERK', `${d.name}: <b>${d.perks[tier][pick].name}</b>. ${d.perks[tier][pick].desc}`, 3);
      if (deps.save) deps.save(); if (rerender) rerender();
    });
  }
  return { SKILLS, ensure, level, rawLevel, cap, fx, xp, update, pending, offer, html, bind, seed, rankCheck };
}
