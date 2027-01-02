// Naam maken (playtest 2026-12-10 T3, option M): one-off projects that turn Wilders into reputation, so a rank gate can be
// worked at with the money that piles up in the long stretches (P4: W 43k → 329k at Mengmeester, d31-55). Each tier opens
// at its rank and pays well under half of the gap to the next rank in all, and the build days set a floor, so slow players
// gain most and nobody buys a rank outright. One project at a time (like the Loods builders), finished on the day end.
// Tier 4, Nalatenschap (playtest 2026-12-11 T1 B1): after Act 3 money piled up with nothing to buy (W 2.2-2.6M at Spice Master,
// all 14 projects done). Five dear legacy projects, in order, open on Act 3 (not a rank); their rep toward Spice Master is 4.000
// in all (RANKS pays for it), after Spice Master each gives a legacy star instead, and the last ends on the closing card.
// deps: state, econ, rank() index, addMoney(n, el), toast(t, txt, s), save(), beep?, endCard(card), fact?(kind, data) (the Krant, js/kaasweer.js)
import { RANKS, NAK_BY_RANK, RANK_ACT, afterAct, STAR_PAY, STAR_CAP } from './economy.js';
import { M } from './schaal.js';
// THE TABLE (retune here). cost in W / M (x M below, like the Loods), rep paid on completion, days to build.
// Tier rep in all 1.600 / 3.400 / 5.000 / 4.000: under half the gap with the T1 A2 RANKS 7.000 / 24.000 / 48.000 (gaps 6.500 / 17.000 / 24.000).
export const PROJECTS = [
  { id: 'shirt', tier: 1, name: 'Shirt sponsor VV Kaaswijk Boys', what: '"EDDY & ZN KRUIDEN" across eleven bellies every Zondag.', perk: 'The kantine sells your blend to the fans: +W 1.000 a week (Rekeningen).', cost: 4000, rep: 250, days: 2, done: 'Zondag the Kaaswijk Boys run out in your shirts. They lose 4-1, but the whole kantine chants "EDDY! EDDY!"' },
  { id: 'kraam', tier: 1, name: 'A stall on the Albert Kuipmarkt', what: 'A Zaterdag stall with tasting bowls and a hand-painted board.', cost: 5000, rep: 300, days: 3, done: 'The Kuipmarkt stall is up. Tantes queue for a taste and leave with a bag and your phone number.' },
  { id: 'neon', tier: 1, name: '"Eddy & Zn" neon on the Loods', what: 'Two metres of red neon over the door, visible from the ringweg.', cost: 6000, rep: 400, days: 3, done: 'The neon buzzes on at dusk: EDDY & ZN. Pa stands under it for ten minutes and says nothing.' },
  { id: 'keurmerk', tier: 1, name: 'Food Authority keurmerk', what: 'Inspections, paperwork, a laminated certificate for every client.', perk: 'Picky clients trust you more: +5 trust now and every Maandag.', cost: 10000, rep: 650, days: 3, done: 'The inspector licks a finger, tastes, and stamps the keurmerk. The picky kitchens frame it.' },
  { id: 'kermis', tier: 2, name: 'Koningsdag kermis tent', what: 'An orange tent at the kermis: kipkruiden on everything.', cost: 8000, rep: 450, days: 3, done: 'Koningsdag: the tent smells of your Kip Shoarma all the way to the draaimolen. Sold out by four.' },
  { id: 'jingle', tier: 2, name: 'Radio Kaas FM jingle', what: 'A thirty-second jingle between the traffic jams. "Eddy & Zn, da\'s kruiden, man!"', cost: 7000, rep: 400, days: 2, done: 'Radio Kaas FM plays the jingle at eight. By nine three Naknikim are singing it at the kuip.' },
  { id: 'voedselbank', tier: 2, name: 'Spice for the Voedselbank', what: 'A pallet of blend a month for the Voedselbank Kaasland.', cost: 9000, rep: 550, days: 3, done: 'The Voedselbank volunteers wave at the van. The Krant runs a photo: "Kruidenzoon geeft terug".' },
  { id: 'gala', tier: 2, name: 'Table at the Ondernemersgala', what: 'A suit, a table for ten and a speech you will forget halfway.', cost: 10000, rep: 550, days: 3, done: 'At the Ondernemersgala the wethouder shakes your hand twice. You forget the speech. Nobody minds.' },
  { id: 'mcwey', tier: 2, name: 'McWey cooking show', what: 'A guest spot on the McWey kookshow: Eddy cooks, McWey tastes.', cost: 12000, rep: 650, days: 4, done: 'McWey tastes your Kip Shoarma on camera and goes quiet. "Dit, mensen. Dit is het."' },
  { id: 'kiosk', tier: 2, name: "Pa's old kiosk restored", what: 'The kiosk on the Komijnstraat where Freddy Sr. started, back in its 1987 colours.', cost: 14000, rep: 800, days: 4, done: "Pa's old kiosk opens again. Freddy Sr. sells the first bag himself and gives the change back twice." },
  { id: 'fcshirt', tier: 3, name: 'Kaasland FC shirt', what: 'Your name on the shirt of the first division. Every match on tv.', cost: 50000, rep: 1000, days: 4, done: 'Kaasland FC walks out in EDDY & ZN. Thirty thousand people sing a song with your name in it.' },
  { id: 'kookboek', tier: 3, name: 'The Eddy & Zn kookboek', what: 'Pa\'s recipes (the safe ones) in a hardback with photos.', cost: 40000, rep: 900, days: 3, done: 'The kookboek is in every shop window. The safe recipes, Pa insists. The real ones stay in the notebook.' },
  { id: 'float', tier: 3, name: 'A Gouden Mix float', what: 'A float in the parade: a golden mixing kuip, two storeys high.', cost: 60000, rep: 1200, days: 4, done: 'The Gouden Mix float rolls down the gracht, the Naknikim throwing sachets. The paper calls it "smakelijk".' },
  { id: 'beeld', tier: 3, name: 'A statue of Pa on the kade', what: 'Freddy Sr. in bronze, holding a bag of blend, looking at the water.', cost: 100000, rep: 1900, days: 5, done: 'The statue of Freddy Sr. is unveiled on the kade. Pa cries, then complains the nose is wrong.' },
  // tier 4, Nalatenschap: opens after Act 3, one after the other; 600-1.000 rep each (4.000 in all, T1 B1 cap), a legacy star once Eddy is Spice Master. W 0.4-1.0M (was 0.8-2.5M: the ending came 115 days after the finale on W 65k a day net; now about 55, playtest 2026-12-14 s3 E1)
  { id: 'museum', tier: 4, name: 'Het Kruidenmuseum', what: "Pa's first mixing kuip, the 1987 price lists and a smell room, in the old waag.", perk: 'Tickets and the museum shop: +W 5.000 a week (Rekeningen).', cost: 40000, rep: 600, days: 5, done: 'The Kruidenmuseum opens. A school class sniffs the smell room and one boy shouts "dit is mijn oma\'s keuken!"' },
  { id: 'stichting', tier: 4, name: 'Eddy & Zn Stichting', what: 'Kitchen lessons and a first job for Kaasland kids who need one.', perk: 'Every client trusts you a little more: +3 trust every Maandag.', cost: 50000, rep: 700, days: 6, done: 'The first twelve kids of the Stichting mix their own blend. Shooki teaches them to haggle. Too well.' },
  { id: 'fabriek', tier: 4, name: 'The Gouden Mix fabriek', what: 'A real factory on the ringweg, a golden kuip on the roof. The recipe stays in the safe.', cost: 65000, rep: 800, days: 6, done: 'The fabriek runs its first shift. On the roof the golden kuip turns slowly. Pa checks the safe twice.' },
  { id: 'prijs', tier: 4, name: 'De Kaasland Kruidenprijs', what: 'A yearly prize for the best young kitchen in Kaasland, with Eddy on the jury.', cost: 80000, rep: 900, days: 7, done: 'The first Kruidenprijs goes to a snackbar from De Zandwijk. McWey hands it over and steals a bitterbal.' },
  { id: 'dam', tier: 4, name: "Pa's bronze on the Dam", what: 'Freddy Sr. and Eddy Jr. in bronze on the Dam, one bag of blend between them.', cost: 100000, rep: 1000, days: 8, done: 'On the Dam the cloth comes off: father and son in bronze. Pa looks a long time. "The nose is right this time, jongen."' },
];
for (const p of PROJECTS) p.cost *= M; // W at trader prices, like the Loods upgrades
export const SPONSOR_WEEK = 100 * M; // the shirt's kantine sales, a week
export const MUSEUM_WEEK = 500 * M; // the Kruidenmuseum's tickets, a week (tier 4)
export const STICHTING_TRUST = 3; // the Stichting: every client, every Maandag (tier 4)
export const LEGACY_FROM = 4; // rank index (Spice Master): from here a tier-4 project gives a legacy star, not rep
export const KEUR_TRUST = 5; // the keurmerk, for picky clients: on completion and every Maandag
// Het Kaasland fonds (playtest 2026-12-12 P5): after the bronze on the Dam money grew 0.4M → 6.3M in 54 days with nothing to buy.
// One gift at a time, repeatable, each a legacy star and a Krant headline the next morning; the price climbs 15% a gift from
// W 500.000 (about 8 days of late-game income). Was 30%: on a flat W 55-75k a day the gap grew from 8 to 30 days by gift 6 (pt14 s3 E7). The names go round.
export const FONDS_BASE = 50000, FONDS_UP = 1.15, FONDS_DAYS = 3;
// what a star does: STAR_PAY in js/economy.js (pt14 s3 E7)
const payLine = (n) => `clients pay <b>+${Math.round(STAR_PAY * Math.min(STAR_CAP, n) * 100)}%</b>${n >= STAR_CAP ? ' (the most stars can do)' : ''}`;
export const FONDS = [
  { name: 'Het Freddy Sr. park', what: 'Grass, a playground and a bench with a brass plaque on the old kade.', head: 'Kade gets a park: "Freddy Sr. would have sat right there"', body: 'The Eddy & Zn fonds pays for a park on the kade. Pa tests the bench. Twice.' },
  { name: 'Schoolkeukens in Kaas-Noord', what: 'A real kitchen in six schools, spice rack included.', head: 'Six schools cook with real spice', body: 'The Kaasland fonds puts a kitchen in six schools. The first lesson: Kip Shoarma. The second: washing up.' },
  { name: 'De Kruidenbrug', what: 'A new bike bridge over the gracht, its railings shaped like cinnamon sticks.', head: 'Cinnamon bridge opens over the gracht', body: 'Fietsers stop halfway to sniff the railings. "They smell of nothing," says the wethouder. "Thank God."' },
  { name: 'Het Kruidenfestival', what: 'Three days on the Museumplein: every snackbar in Kaasland, one stage, free entry.', head: 'Kruidenfestival: 80.000 visitors, zero spice left', body: 'Three days, every snackbar in Kaasland, and McWey on stage until the police pull the plug.' },
  { name: 'Tram 26 in Eddy & Zn colours', what: 'A whole tram line in blue and gold, a sachet on every seat.', head: 'Tram 26 smells of komijn now', body: 'Commuters complain, then ask where they can buy it. The fonds has the answer.' },
];
// where New Game+ is and what it keeps (startNewGamePlus in main.js): for the ending card and the fonds block (P5)
export const NGP_LINE = (state) => `${state.finale ? 'New Game+ waits at De Gouden Molen on the Map (PC): tap its pin.' : 'New Game+ opens once De Gouden Molen is yours (Hoofdstuk 4, on the Map).'} It keeps your Wilders, rank, kit, machines, stock and legacy stars; every territory goes back to its faction and every enemy takes one more hit.`;
export function createNaam(deps) {
  const { state, econ } = deps;
  const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
  const day = () => econ.ensure().day;
  const rank = () => (deps.rank ? deps.rank() : 0);
  function ensure() { const n = state.naam && typeof state.naam === 'object' ? state.naam : (state.naam = {}); n.done = n.done && typeof n.done === 'object' ? n.done : {}; n.job = n.job || null; n.stars = n.stars | 0; return n; }
  const has = (id) => !!ensure().done[id];
  const act3 = () => !!state.act3 || (state.ngp | 0) > 0; // tier 4 waits on the story, not a rank (T1 B1); New Game+ resets act3 but it was done
  const T4 = PROJECTS.filter((p) => p.tier === 4);
  const why = (p) => (has(p.id) ? 'done' : p.tier === 4 ? (!act3() ? 'opens after Act 3, the Abdavissies' : T4.find((x) => !has(x.id)) !== p ? `opens after ${T4[T4.indexOf(p) - 1].name}` : null) : rank() < p.tier ? `opens at ${RANKS[p.tier][1]}${afterAct(p.tier, state)}` : null); // tier 4 goes in order: the bronze on the Dam is the last
  const legacy = () => rank() >= LEGACY_FROM; // a tier-4 project now gives a legacy star instead of rep
  const repOf = (p) => (p.tier === 4 && legacy() ? 0 : p.rep);
  const open = () => PROJECTS.filter((p) => !why(p));
  const fondsOpen = () => has('dam'); // after the Nalatenschap ending, kept through New Game+ (P5)
  function fonds() { const k = ensure().fonds | 0, f = FONDS[k % FONDS.length], round = Math.floor(k / FONDS.length); return { id: 'fonds', tier: 5, rep: 0, days: FONDS_DAYS, k, cost: Math.round(FONDS_BASE * M * Math.pow(FONDS_UP, k) / 1000) * 1000, name: `Kaasland fonds: ${f.name}${round ? ` (${round + 1}e ronde)` : ''}`, what: f.what, f }; }
  const proj = (id) => (id === 'fonds' ? fonds() : PROJECTS.find((x) => x.id === id));
  function start(id, el) {
    const n = ensure(), p = proj(id); if (!p) return 'Unknown.';
    if (n.job) return `Still busy on ${proj(n.job.id).name}.`;
    if (id === 'fonds' && !fondsOpen()) return "Not yet: opens after Pa's bronze on the Dam.";
    const w = id === 'fonds' ? null : why(p); if (w) return w === 'done' ? 'Already done.' : `Not yet: ${w}.`;
    if ((state.money || 0) < p.cost) return `Not enough Wilders (${fmt(p.cost)}).`;
    deps.addMoney(-p.cost, el); n.job = { id, start: day(), done: day() + p.days };
    if (deps.beep) deps.beep(520, 0.1, 'square', 0.04);
    if (deps.save) deps.save(); return null;
  }
  const picky = () => [...econ.activeClients(), ...(econ.accounts ? econ.accounts() : [])].filter((c) => c.kind === 'picky');
  function keur() { const e = econ.ensure(); for (const c of picky()) e.trust[c.id] = Math.min(100, econ.trustOf(c.id) + KEUR_TRUST); }
  function stichting() { const e = econ.ensure(); for (const c of [...econ.activeClients(), ...(econ.accounts ? econ.accounts() : [])]) e.trust[c.id] = Math.min(100, econ.trustOf(c.id) + STICHTING_TRUST); }
  function finish() {
    const n = ensure(), j = n.job; if (!j) return; n.job = null;
    const p = proj(j.id); if (!p) return;
    if (p.id === 'fonds') { n.fonds = (n.fonds | 0) + 1; n.stars++; const got = `a legacy star (${'★'.repeat(n.stars)}: ${payLine(n.stars).replace(/<\/?b>/g, '')})`; // the gift: a star, a Dagrapport line, tomorrow's Krant headline (js/kaasweer.js)
      const r = econ.ensure().report; if (r) (r.bills = r.bills || []).push({ t: `${p.name} is done, ${got}.` }); if (deps.fact) deps.fact('fonds', { head: p.f.head, body: p.f.body });
      if (deps.toast) deps.toast('KAASLAND FONDS', `${p.f.body} <b>${got[0].toUpperCase() + got.slice(1)}.</b> <small>The next gift: ${fmt(fonds().cost)}.</small>`, 6); if (deps.save) deps.save(); return; }
    const rp = repOf(p), got = rp ? `+${rp.toLocaleString('nl-NL')} reputation` : `a legacy star (${'★'.repeat(n.stars + 1)})`;
    n.done[p.id] = day(); if (rp) econ.addRep(rp); else n.stars++; if (p.id === 'keurmerk') keur(); if (p.id === 'stichting') stichting();
    const r = econ.ensure().report; if (r) (r.bills = r.bills || []).push({ t: `Naam maken: ${p.name} is done, ${got}.` }); // a line on the Dagrapport (its bills list is the morning's notes)
    if (deps.toast) deps.toast(p.tier === 4 ? 'NALATENSCHAP' : 'NAAM GEMAAKT', `${p.done} <b>${got[0].toUpperCase() + got.slice(1)}.</b>${p.perk ? ` <small>${p.perk}</small>` : ''}`, 6);
    if (p.id === 'dam' && deps.endCard) deps.endCard({ k: 'Nalatenschap', t: 'Spice Master of Kaasland', w: 'De Dam, Kaasland', s: `From a shed full of Pa's junk to a bronze on the Dam. ${econ.ensure().day} market days, and every kitchen in Kaasland knows the name Eddy & Zn. Pa was right about the recipe. He was wrong about the nose. ${NGP_LINE(state)} The Kaasland fonds opens under Naam maken (Bank tab): gifts to the city, a legacy star each.` }); // the last tier-4 project: the closing card (verhaal.js card style)
    if (deps.save) deps.save();
  }
  function onDay(d) { // a market day began (econ deps.onDay)
    const n = ensure();
    if (n.job && d >= n.job.done) finish();
    if (has('keurmerk') && (d - 1) % 7 === 0) keur();
    if (has('stichting') && (d - 1) % 7 === 0) stichting();
  }
  const weekly = () => [...(has('shirt') ? [{ k: 'sponsor', label: 'Kantine VV Kaaswijk Boys', amt: -SPONSOR_WEEK, note: 'your shirt sponsor: the fans buy your blend (income)' }] : []), ...(has('museum') ? [{ k: 'museum', label: 'Het Kruidenmuseum', amt: -MUSEUM_WEEK, note: 'tickets and the museum shop (income)' }] : [])]; // a negative line on the Maandag bills (js/bills.js)
  // the gate holds: the story or the crew waits on the next rank (for "Wat nu?", js/pchelp.js)
  function gate() {
    const r = rank(); if (!RANKS[r + 1]) return false;
    const rc = NAK_BY_RANK[r], capped = rc !== undefined && (state.naknik || 0) + econ.whNaknik() >= rc;
    return capped || (!!state.act1 && !state.act2 && r < 2) || (!!state.act2 && !state.act3 && r < 3);
  }
  const suggest = () => { if (ensure().job) return null; const L = open().sort((a, b) => a.cost - b.cost), rich = L.filter((p) => p.tier < 4 && (state.money || 0) >= 3 * p.cost).sort((a, b) => b.rep / b.days - a.rep / a.days); return rich[0] || L[0] || null; }; // the one that brings most a day of what the bank holds three times over, else the cheapest
  const nextLegacy = () => (act3() ? T4.find((p) => !has(p.id)) || (fondsOpen() ? fonds() : null) : null); // then the Kaasland fonds, round and round (P5) // the late money goal for "Wat nu?" (js/pchelp.js, T1 B1)
  function html() {
    const n = ensure(), r = rank(); if (r < 1) return '';
    const btn = 'class="b95" style="min-height:44px;min-width:96px;padding:6px 12px"';
    const j = n.job && proj(n.job.id);
    let h = `<div class="well" style="margin-top:8px"><b>Naam maken</b> · make a name in Kaasland. Projects turn Wilders into reputation, one at a time.${j ? `<br>Building now: <b>${j.name}</b>, ready on day <b>${n.job.done}</b> (${repOf(j) ? `+${repOf(j).toLocaleString('nl-NL')} rep` : 'a legacy star'}).` : ''}${n.stars ? `<br>Legacy: <b style="color:#b07a10">${'★'.repeat(n.stars)}</b>, ${payLine(n.stars)}` : ''}</div>`;
    const tiers = [1, 2, 3].filter((t) => t <= r).concat(act3() ? [4] : []);
    for (const t of tiers) {
      const list = PROJECTS.filter((p) => p.tier === t), left = list.filter((p) => !has(p.id));
      h += `<table class="list" style="margin-top:6px"><tr><th>${t === 4 ? 'Nalatenschap (legacy), one after the other' : `${RANKS[t][1]} projects`} · ${list.length - left.length} / ${list.length} done</th><th style="text-align:right">Cost</th><th style="text-align:right">Rep</th><th></th></tr>`;
      for (const p of list) {
        const done = has(p.id), busy = n.job && n.job.id === p.id;
        const w = !done && !busy && why(p), act = done ? `<small>done day ${n.done[p.id]}</small>` : busy ? `<small>ready day ${n.job.done}</small>` : w ? `<small>${w}</small>` : `<button ${btn} data-naam="${p.id}"${n.job || (state.money || 0) < p.cost ? ' disabled' : ''}>Start · ${p.days} day${p.days > 1 ? 's' : ''}</button>`;
        h += `<tr${done ? ' style="opacity:.55"' : ''}><td><b>${p.name}</b><br><small>${p.what}${p.perk ? ` <b>${p.perk}</b>` : ''}</small></td><td style="text-align:right;white-space:nowrap">${fmt(p.cost)}</td><td style="text-align:right;white-space:nowrap">${repOf(p) ? `+${repOf(p).toLocaleString('nl-NL')}` : '★'}</td><td>${act}</td></tr>`;
      }
      h += '</table>';
    }
    if (fondsOpen()) { const f = fonds(), busy = n.job && n.job.id === 'fonds'; // (P5) the repeatable gift after the ending, and where New Game+ is
      h += `<table class="list" style="margin-top:6px"><tr><th>Kaasland fonds · gifts to the city, one at a time, again and again · ${n.fonds | 0} given</th><th style="text-align:right">Cost</th><th style="text-align:right">Rep</th><th></th></tr><tr><td><b>${f.name}</b><br><small>${f.what} <b>A legacy star${n.stars < STAR_CAP ? ` (every client pays ${Math.round(STAR_PAY * 100)}% more)` : ''} and tomorrow's Krant headline. Each next gift costs ${Math.round((FONDS_UP - 1) * 100)}% more.</b></small></td><td style="text-align:right;white-space:nowrap">${fmt(f.cost)}</td><td style="text-align:right">★</td><td>${busy ? `<small>ready day ${n.job.done}</small>` : `<button ${btn} data-naam="fonds"${n.job || (state.money || 0) < f.cost ? ' disabled' : ''}>Start · ${f.days} days</button>`}</td></tr></table>`;
      h += `<div class="well" style="margin-top:6px"><small><b>After the ending:</b> ${NGP_LINE(state)}</small></div>`; }
    if (RANKS[r + 1] && r + 1 <= 3) { const nx = PROJECTS.filter((p) => p.tier === r + 1); h += `<div class="well" style="margin-top:6px"><small>${nx.length} more projects open at ${RANKS[r + 1][1]}${RANK_ACT[r + 1] && !state[RANK_ACT[r + 1].k] && !(state.ngp | 0) ? ` (and ${RANK_ACT[r + 1].act} done)` : ''} (+${nx.reduce((a, p) => a + p.rep, 0).toLocaleString('nl-NL')} rep in all).</small></div>`; }
    if (r >= 3 && !act3()) h += `<div class="well" style="margin-top:6px"><small>${T4.length} Nalatenschap (legacy) projects open after Act 3, the Abdavissies: the big money goals of Kaasland.</small></div>`;
    return h;
  }
  function bind(body, rerender) {
    body.querySelectorAll('[data-naam]').forEach((b) => b.onclick = () => { const err = start(b.dataset.naam, b); if (err && deps.toast) deps.toast('NAAM MAKEN', err, 2.5); rerender(); });
  }
  return { PROJECTS, ensure, has, why, open, start, finish, onDay, weekly, gate, suggest, nextLegacy, repOf, fonds, fondsOpen, html, bind };
}
