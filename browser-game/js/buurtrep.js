// Buurtreputatie (2026-11-26): what each neighbourhood thinks of Eddy, from -100 (gehaat) to +100 (een van ons).
// It moves with what he does there: on-time deliveries and missed orders to the joints, fair deals and lies caught
// while haggling, raids that free a street, swinging the Maboota or hitting people on the street, Wijkagent Bakker's
// visits, and the klusjes and vaste-klant orders of the shopkeepers (js/winkels.js). It drifts slowly back to neutral.
// What it changes (no new systems, it leans on the ones there are):
//   prices   joints in a buurt that likes Eddy pay up to 12% more for their spice, a buurt that hates him up to 12% less
//   hiring   the Uitzendbureau sends an extra candidate (a neighbour's kid, hard-working) when the Kipkruidenkade likes
//            Eddy, and one fewer when it doesn't
//   police   on a street that likes him people wait longer before calling the police about the Maboota (and quicker
//            where they don't); Wijkagent Bakker lets a well-liked Eddy off with a warning once
//   heat     the gangs' heat (economy.js) cools a little faster where the buurt is on Eddy's side, and climbs where it isn't
//   gunsten  (slice 2) Gerespecteerd: Feestjes, and the cafés warn a day before a rival campaign (economy.js campaignAhead). Een van ons:
//            a local applies at the Uitzendbureau (sollicitanten.js LOCAL_CREW) and a buurtwacht keeps rivals off a client one night in 14 days
//   kruid    (2026-12-18, Gunsten) the raw-spice shops in a buurt that knows Eddy sell cheaper, and twice the crate higher up
//            (perks(); the favours that earn it are js/wijkleven.js)
// state.buurtrep = { v: { [id]: n }, log: [{ day, id, d, why }], tier: { [id]: t }, gunst: { [id]: favours done },
//   apply: { [id]: day the local applies }, joined: { [id]: day hired }, wacht: { [id]: day of the last buurtwacht } }
import { LOCAL_CREW } from './sollicitanten.js';

export const BUURTEN = [
  { id: 'kade', name: 'Kipkruidenkade', what: 'your own block, both sides of the canal', start: 10 },
  { id: 'spekbuurt', name: 'Spekbuurt', what: 'butchers, the paid parking and Manager Kees', clients: ['spekbuurt', 'bram'], heat: 'lampas' },
  { id: 'kroketkade', name: 'Kroketkade', what: 'the quay with the snackbars and the fish stores', clients: ['kroketkade'], heat: 'lampas' },
  { id: 'uitjesbuurt', name: 'Uitjesbuurt', what: 'onion cellars and Mevrouw Ui', clients: ['uitjesbuurt'], heat: 'lampas' },
  { id: 'vettenburg', name: 'Oude Kaaswijk', what: 'the Lampas joints you took', group: 'Oude Kaaswijk', heat: 'lampas', show: (st) => !!st.district1 },
  { id: 'hipster', name: 'Hipsterheuvel', what: 'oat milk, beards, the Noshgey Kariot', group: 'Hipsterheuvel', heat: 'noshgey', show: (st) => !!st.act1 },
  { id: 'dokken', name: 'De Duistere Dokken', what: 'the Abdavissies\' docks', group: 'Dokken', heat: 'abdavissies', show: (st) => !!st.act2 },
  { id: 'zandwijk', name: 'De Zandwijk', what: 'the Paravim souk', group: 'Zandwijk', heat: 'paravim', show: (st) => !!st.act2 },
  { id: 'denkaas', name: 'Den Kaas', what: 'the government, and the gentlemen who feed it', group: 'Den Kaas', show: (st) => !!(st.haag && st.haag.called) }, // js/denkaas.js
];
const TIERS = [[-60, 'Gehaat', '#b0201a'], [-25, 'Gewantrouwd', '#d06a1a'], [10, 'Onbekend', '#8a8a8a'], [35, 'Bekend gezicht', '#5a9a3a'], [70, 'Gerespecteerd', '#2a8a5a'], [101, 'Een van ons', '#1a6aa8']];
export const tierOf = (v) => { for (let i = 0; i < TIERS.length; i++) if (v < TIERS[i][0]) return { i, name: TIERS[i][1], col: TIERS[i][2] }; return { i: 5, name: TIERS[5][1], col: TIERS[5][2] }; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), WACHT = 14;
const KRUID = { kade: 1, spekbuurt: 1, kroketkade: 1, uitjesbuurt: 1, vettenburg: 1, hipster: 1, dokken: 1, zandwijk: 1, denkaas: 1 }; // the buurten with a town of their own (js/wijkleven.js REP_OF): favours and a kruid shop perk

// deps: state, econ, toast(t, txt, s), save(), dayName?
export function createBuurtRep(deps) {
  const { state } = deps;
  function S() {
    const s = state.buurtrep && typeof state.buurtrep === 'object' ? state.buurtrep : (state.buurtrep = {});
    if (!s.v || typeof s.v !== 'object') s.v = {}; if (!Array.isArray(s.log)) s.log = []; if (!s.tier || typeof s.tier !== 'object') s.tier = {}; if (!s.gunst || typeof s.gunst !== 'object') s.gunst = {};
    for (const k of ['apply', 'joined', 'wacht']) if (!s[k] || typeof s[k] !== 'object') s[k] = {}; // slice 2: older saves start empty
    for (const b of BUURTEN) if (typeof s.v[b.id] !== 'number') s.v[b.id] = b.start || 0;
    return s;
  }
  const get = (id) => S().v[id] || 0;
  const day = () => deps.econ.ensure().day;
  const byId = Object.fromEntries(BUURTEN.map((b) => [b.id, b]));
  const ofClient = (cid) => (BUURTEN.find((b) => b.clients && b.clients.includes(cid)) || (cid === 'schmatzel' ? byId.kade : null));
  function add(id, d, why, quiet) {
    if (!byId[id] || !d || state.step !== 'free') return;
    const s = S(), v0 = s.v[id], v1 = clamp(Math.round((v0 + d) * 10) / 10, -100, 100); s.v[id] = v1;
    if (why) { s.log.unshift({ day: day(), id, d: Math.round(d * 10) / 10, why }); if (s.log.length > 24) s.log.length = 24; }
    const t0 = tierOf(v0).i, t1 = tierOf(v1).i; applies(id, day() + 1); // before the toast says so
    if (t1 !== t0 && !quiet && deps.toast) {
      const T = tierOf(v1);
      deps.toast(byId[id].name.toUpperCase(), t1 > t0 ? `${theB(id)} warms to you: <b>${T.name}</b>. ${perkLine(id, v1, true)}` : `${theB(id)} goes cold on you: <b>${T.name}</b>. ${perkLine(id, v1, false, true)}`, t1 > t0 && t1 >= 4 && KRUID[id] ? 7 : 4.5);
    }
  }
  const theB = (id) => (/^(De|Het) /.test(byId[id].name) ? byId[id].name : `The ${byId[id].name}`); // "De Zandwijk" has its article already
  const perkLine = (id, v, up, down) => { const b = byId[id], pc = Math.round((priceBias(id, v) - 1) * 100); return (!(b.clients || b.group) ? (id === 'kade' ? 'It shows in who applies for work and who calls the police.' : '') : !pc ? 'Prices are normal there.' : down && pc > 0 ? `Their joints still pay +${pc}% for your spice, less than before.` : `Their joints pay ${pc > 0 ? '+' : ''}${pc}% for your spice.`) + (KRUID[id] ? ` ${kruidLine(v)}${up ? newLine(id, v) : ''}` : ''); };
  // ---- perks (design 3-district-favours): the kruid shop of a buurt that knows Eddy sells under the beurs. Tiers: Bekend gezicht 0.80,
  // Gerespecteerd 0.75 and twice the crate, Een van ons 0.70 (everyone else 0.85, the old price). kruidKg multiplies the crate.
  const perks = (id, v = get(id)) => { const i = tierOf(v).i; return { tier: i, kruidMul: i >= 5 ? 0.70 : i >= 4 ? 0.75 : i >= 3 ? 0.80 : 0.85, kruidKg: i >= 4 ? 2 : 1, feest: i >= 4, warn: i >= 4 && id !== 'denkaas' /* no rival campaigns down there */ && !!(byId[id] && byId[id].group) && rivalsLeft(), wacht: i >= 5 && canWacht(id), naknik: i >= 5 }; };
  const rivalsLeft = () => !state.act3; // the Noshgey and the Abdavissies are the ones who campaign; with both gone (Tegenzet announces its own moves) the cafés have nothing to warn of
  const canWacht = (id) => !!(byId[id] && ((byId[id].group && id !== 'denkaas') || (byId[id].clients && !state.act2))); // a buurt with clients a rival can go after (the joints next to home only get review-bombs, and those stop with the Noshgey)
  const newLine = (id, v) => { const p = perks(id, v), L = LOCAL_CREW[id]; return p.tier === 4 ? ` New: the locals ask you for a Feestje${p.warn ? ', and the cafés warn you a day before a rival campaign' : ''}.` : p.tier === 5 ? ` New: ${[p.wacht ? 'a buurtwacht (one night in 14 days no rival touches a client there)' : '', L && !S().joined[id] ? `<b>${L.name}</b> applies at the Uitzendbureau tomorrow, no fee` : ''].filter(Boolean).join(', and ')}.` : ''; };
  // the local who joins: he applies the market day after the buurt calls Eddy one of theirs, and keeps coming until he is hired (once per buurt)
  const applies = (id, d) => { const s = S(); if (LOCAL_CREW[id] && s.v[id] >= 70 && s.apply[id] == null && !s.joined[id]) s.apply[id] = d; };
  const applicants = () => { const s = S(), d = day(); return Object.keys(LOCAL_CREW).filter((id) => s.apply[id] <= d && !s.joined[id] && s.v[id] >= 35).map((id) => LOCAL_CREW[id]); }; // a missed order the same night doesn't send him home; losing the buurt's respect does
  const join = (id) => { S().joined[id] = day(); };
  const fired = (id, name) => add(id, -15, `let ${name} go`);
  // the buurtwacht: a client there (cid, or a key account by its district g) under a review-bomb or poached: tonight the neighbours keep the rivals out, once in WACHT days
  function wacht(cid, g) { const b = g ? BUURTEN.find((x) => x.group === g) : ofClient(cid); if (!b || !perks(b.id).wacht) return null; const s = S(), d = day(), w = s.wacht[b.id]; if (w != null && w !== d && d - w < WACHT) return null; if (w !== d) { s.wacht[b.id] = d; s.log.unshift({ day: d, id: b.id, d: 0, why: 'the buurtwacht kept the rivals out' }); if (s.log.length > 24) s.log.length = 24; } return b.name; }
  const kruidLine = (v) => { const p = perks(null, v); return p.tier < 3 ? 'Its kruid shops sell at the usual 15% under the beurs.' : `Its kruid shops now sell at ${Math.round((1 - p.kruidMul) * 100)}% under the beurs${p.kruidKg > 1 ? ', twice the crate' : ''}.`; };
  const favour = (id) => { if (!byId[id]) return; const s = S(); s.gunst[id] = (s.gunst[id] || 0) + 1; };
  // ---- effects
  const priceBias = (id, v = get(id)) => 1 + clamp(v, -100, 100) / 100 * 0.12;
  const sellBias = (cid) => { const b = ofClient(cid); return b ? priceBias(b.id) : 1; };
  const groupBias = (name) => { const b = BUURTEN.find((x) => x.group && name && name.includes(x.group)); return b ? priceBias(b.id) : 1; };
  const hireExtra = () => { const v = get('kade'); return v >= 35 ? 1 : v <= -25 ? -1 : 0; };
  const callMult = () => { const v = get('kade'); return v >= 35 ? 1 + Math.min(1, v / 100) : v <= -25 ? 0.6 : 1; }; // > 1: neighbours wait longer before calling
  const pardon = () => { const s = S(); if (get('kade') >= 50 && (s.pardonDay == null || day() - s.pardonDay >= 14)) { s.pardonDay = day(); return true; } return false; };
  function heatBias(faction) { // per day: added to that gang's heat change
    const ids = BUURTEN.filter((b) => b.heat === faction && (!b.show || b.show(state))).map((b) => b.id); if (!ids.length) return 0;
    const avg = ids.reduce((a, id) => a + get(id), 0) / ids.length; return avg >= 35 ? -2 : avg <= -25 ? 2 : 0;
  }
  // ---- events
  const sale = (cid, ok) => { const b = ofClient(cid); if (b) add(b.id, ok ? 0.8 : -1.5, ok ? null : 'a missed order'); };
  const group = (name, ok) => { const b = BUURTEN.find((x) => x.group && name && name.includes(x.group)); if (b) add(b.id, ok ? 0.5 : -0.8); };
  const RAID_BUURT = { spekbuurt: 'spekbuurt', kroketkade: 'kroketkade', uitjesbuurt: 'uitjesbuurt' };
  function raid(levelId, grade, sets) {
    const id = RAID_BUURT[levelId] || (sets && Object.keys(sets).find((k) => sets[k].includes(levelId)));
    if (id) add(id, /^(S|A)/.test(grade || '') ? 6 : grade === 'D' ? 2 : 4, `freed ${levelId} (${grade || '?'})`);
  }
  function onDay(d) { // slow drift back towards neutral
    const s = S(); for (const b of BUURTEN) applies(b.id, d); /* a save that was already Een van ons */ { const n = applicants().filter((L) => s.apply[L.local] === d).map((L) => L.name); if (n.length && deps.toast) deps.toast('UITZENDBUREAU', `${n.join(' and ')} climbed the stairs this morning and asked for you by name. No fee.`, 5); } for (const b of BUURTEN) { const v = s.v[b.id], base = b.start || 0; if (Math.abs(v - base) > 20) s.v[b.id] = Math.round((v - Math.sign(v - base) * 0.5) * 10) / 10; }
  }
  // ---- the PC tab
  function extra(id, p) { // slice 2's perks in the table: what works now
    const s = S(), L = LOCAL_CREW[id], w = s.wacht[id], left = w == null ? 0 : WACHT - (day() - w), out = [];
    if (p.feest) out.push('Feestjes'); if (p.warn) out.push('cafés warn of rival campaigns');
    if (p.wacht) out.push(left > 0 ? `buurtwacht again in ${left} day${left > 1 ? 's' : ''}` : 'buurtwacht ready');
    if (L && s.joined[id]) out.push((state.crew || []).some((m) => m && m.local === id) ? `${L.name} works for you` : `${L.name} worked for you`); else if (L && s.apply[id] != null && s.v[id] >= 35) out.push(`<b>${L.name}</b> ${s.apply[id] <= day() ? 'is at the Uitzendbureau' : 'applies tomorrow'}`);
    return out.map((x) => `<br>${x}`).join('');
  }
  const perkCell = (id, v) => { if (!KRUID[id]) return '–'; const p = perks(id, v), n = S().gunst[id] || 0, j = Math.max(3, p.tier + 1); return `kruid shop ${Math.round((1 - p.kruidMul) * 100)}% off${p.kruidKg > 1 ? ', 2× crate' : ''}${extra(id, p)}${j <= 5 ? `<br><span style="color:#888">${TIERS[j][1]} (${TIERS[j - 1][0]}): ${j === 3 ? '20% off' : j === 4 ? `25% off, 2× crate, Feestjes${byId[id].group && rivalsLeft() ? ', cafés warn of rivals' : ''}` : `30% off${canWacht(id) ? ', buurtwacht' : ''}${LOCAL_CREW[id] && !S().joined[id] ? `, ${LOCAL_CREW[id].name} applies for work` : ''}`}</span>` : ''}${n ? `<br>${n} favour${n > 1 ? 's' : ''} done` : ''}`; };
  function html() {
    const s = S(), rows = BUURTEN.filter((b) => !b.show || b.show(state));
    let h = '<div class="well"><b>Buurten</b> · what each neighbourhood thinks of you. Deliver on time, deal fair, help the shopkeepers and keep the Maboota holstered. It slowly drifts back to neutral.</div><table class="list" style="margin-top:8px"><tr><th>Buurt</th><th>Standing</th><th>What it does</th><th>Perks</th></tr>';
    for (const b of rows) {
      const v = s.v[b.id], T = tierOf(v), pct = (v + 100) / 2, eff = [];
      if (b.clients || b.group) { const pc = Math.round((priceBias(b.id) - 1) * 100); if (pc) eff.push(`joints pay ${pc > 0 ? '+' : ''}${pc}%`); }
      if (b.id === 'kade') { const he = hireExtra(); if (he) eff.push(he > 0 ? 'an extra candidate at the Uitzendbureau' : 'one candidate fewer at the Uitzendbureau'); const c = callMult(); if (c !== 1) eff.push(c > 1 ? 'neighbours are slow to call the police' : 'neighbours call the police quickly'); if (v >= 50) eff.push('Bakker lets you off once'); }
      if (b.heat) { const hb = heatBias(b.heat); if (hb) eff.push(hb < 0 ? 'gang heat cools faster' : 'gang heat climbs faster'); }
      h += `<tr><td><b>${b.name}</b><br><small>${b.what}</small></td><td style="white-space:nowrap"><span style="display:inline-block;width:110px;height:10px;border:1px solid #555;vertical-align:middle;background:linear-gradient(90deg,${T.col} ${pct}%,#eee ${pct}%)"></span> <b style="color:${T.col}">${T.name}</b> <small>(${Math.round(v)})</small></td><td><small>${eff.join(' · ') || 'nothing yet'}</small></td><td><small>${perkCell(b.id, v)}</small></td></tr>`;
    }
    h += '</table>';
    if (s.log.length) h += `<div class="well" style="margin-top:8px"><b>Lately</b><br><small>${s.log.slice(0, 8).map((l) => `Day ${l.day}: ${byId[l.id] ? byId[l.id].name : l.id} ${l.d ? `${l.d > 0 ? '+' : ''}${l.d} (${l.why})` : l.why}`).join('<br>')}</small></div>`;
    return h;
  }
  return { the: (id) => theB(id).replace(/^The /, 'the '), ensure: S, get, add, perks, favour, applicants, join, fired, wacht, sale, group, raid, onDay, priceBias, sellBias, groupBias, hireExtra, callMult, pardon, heatBias, html, tierOf, BUURTEN };
}
