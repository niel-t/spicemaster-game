// Naam maken (playtest 2026-12-10 T3, option M): one-off projects that turn Wilders into reputation, so a rank gate can be
// worked at with the money that piles up in the long stretches (P4: W 43k → 329k at Mengmeester, d31-55). Each tier opens
// at its rank and pays well under half of the gap to the next rank in all, and the build days set a floor, so slow players
// gain most and nobody buys a rank outright. One project at a time (like the Loods builders), finished on the day end.
// deps: state, econ, rank() index, addMoney(n, el), toast(t, txt, s), save(), beep?
import { RANKS, NAK_BY_RANK } from './economy.js';
import { M } from './schaal.js';
// THE TABLE (retune here). cost in W / M (x M below, like the Loods), rep paid on completion, days to build.
// Tier rep in all 1.600 / 3.400 / 5.000: under half the gap with the T3 S+M+L RANKS 5.500 / 16.000 / 44.000 (gaps 5.000 / 10.500 / 28.000).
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
];
for (const p of PROJECTS) p.cost *= M; // W at trader prices, like the Loods upgrades
export const SPONSOR_WEEK = 100 * M; // the shirt's kantine sales, a week
export const KEUR_TRUST = 5; // the keurmerk, for picky clients: on completion and every Maandag
export function createNaam(deps) {
  const { state, econ } = deps;
  const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
  const day = () => econ.ensure().day;
  const rank = () => (deps.rank ? deps.rank() : 0);
  function ensure() { const n = state.naam && typeof state.naam === 'object' ? state.naam : (state.naam = {}); n.done = n.done && typeof n.done === 'object' ? n.done : {}; n.job = n.job || null; return n; }
  const has = (id) => !!ensure().done[id];
  const why = (p) => (has(p.id) ? 'done' : rank() < p.tier ? `opens at ${RANKS[p.tier][1]}` : null);
  const open = () => PROJECTS.filter((p) => !why(p));
  function start(id, el) {
    const n = ensure(), p = PROJECTS.find((x) => x.id === id); if (!p) return 'Unknown.';
    if (n.job) return `Still busy on ${PROJECTS.find((x) => x.id === n.job.id).name}.`;
    const w = why(p); if (w) return w === 'done' ? 'Already done.' : `Not yet: ${w}.`;
    if ((state.money || 0) < p.cost) return `Not enough Wilders (${fmt(p.cost)}).`;
    deps.addMoney(-p.cost, el); n.job = { id, start: day(), done: day() + p.days };
    if (deps.beep) deps.beep(520, 0.1, 'square', 0.04);
    if (deps.save) deps.save(); return null;
  }
  const picky = () => [...econ.activeClients(), ...(econ.accounts ? econ.accounts() : [])].filter((c) => c.kind === 'picky');
  function keur() { const e = econ.ensure(); for (const c of picky()) e.trust[c.id] = Math.min(100, econ.trustOf(c.id) + KEUR_TRUST); }
  function finish() {
    const n = ensure(), j = n.job; if (!j) return; n.job = null;
    const p = PROJECTS.find((x) => x.id === j.id); if (!p) return;
    n.done[p.id] = day(); econ.addRep(p.rep); if (p.id === 'keurmerk') keur();
    const r = econ.ensure().report; if (r) (r.bills = r.bills || []).push({ t: `Naam maken: ${p.name} is done, +${p.rep.toLocaleString('nl-NL')} reputation.` }); // a line on the Dagrapport (its bills list is the morning's notes)
    if (deps.toast) deps.toast('NAAM GEMAAKT', `${p.done} <b>+${p.rep.toLocaleString('nl-NL')} reputation.</b>${p.perk ? ` <small>${p.perk}</small>` : ''}`, 6);
    if (deps.save) deps.save();
  }
  function onDay(d) { // a market day began (econ deps.onDay)
    const n = ensure();
    if (n.job && d >= n.job.done) finish();
    if (has('keurmerk') && (d - 1) % 7 === 0) keur();
  }
  const weekly = () => (has('shirt') ? [{ k: 'sponsor', label: 'Kantine VV Kaaswijk Boys', amt: -SPONSOR_WEEK, note: 'your shirt sponsor: the fans buy your blend (income)' }] : []); // a negative line on the Maandag bills (js/bills.js)
  // the gate holds: the story or the crew waits on the next rank (for "Wat nu?", js/pchelp.js)
  function gate() {
    const r = rank(); if (!RANKS[r + 1]) return false;
    const rc = NAK_BY_RANK[r], capped = rc !== undefined && (state.naknik || 0) + econ.whNaknik() >= rc;
    return capped || (!!state.act1 && !state.act2 && r < 2) || (!!state.act2 && !state.act3 && r < 3);
  }
  const suggest = () => (ensure().job ? null : open().sort((a, b) => a.cost - b.cost)[0] || null); // the cheapest project that can start now
  function html() {
    const n = ensure(), r = rank(); if (r < 1) return '';
    const btn = 'class="b95" style="min-height:44px;min-width:96px;padding:6px 12px"';
    const j = n.job && PROJECTS.find((x) => x.id === n.job.id);
    let h = `<div class="well" style="margin-top:8px"><b>Naam maken</b> · make a name in Kaasland. Projects turn Wilders into reputation, one at a time.${j ? `<br>Building now: <b>${j.name}</b>, ready on day <b>${n.job.done}</b> (+${j.rep.toLocaleString('nl-NL')} rep).` : ''}</div>`;
    const tiers = [1, 2, 3].filter((t) => t <= r);
    for (const t of tiers) {
      const list = PROJECTS.filter((p) => p.tier === t), left = list.filter((p) => !has(p.id));
      h += `<table class="list" style="margin-top:6px"><tr><th>${RANKS[t][1]} projects · ${list.length - left.length} / ${list.length} done</th><th style="text-align:right">Cost</th><th style="text-align:right">Rep</th><th></th></tr>`;
      for (const p of list) {
        const done = has(p.id), busy = n.job && n.job.id === p.id;
        const act = done ? `<small>done day ${n.done[p.id]}</small>` : busy ? `<small>ready day ${n.job.done}</small>` : `<button ${btn} data-naam="${p.id}"${n.job || (state.money || 0) < p.cost ? ' disabled' : ''}>Start · ${p.days} day${p.days > 1 ? 's' : ''}</button>`;
        h += `<tr${done ? ' style="opacity:.55"' : ''}><td><b>${p.name}</b><br><small>${p.what}${p.perk ? ` <b>${p.perk}</b>` : ''}</small></td><td style="text-align:right;white-space:nowrap">${fmt(p.cost)}</td><td style="text-align:right;white-space:nowrap">+${p.rep.toLocaleString('nl-NL')}</td><td>${act}</td></tr>`;
      }
      h += '</table>';
    }
    if (RANKS[r + 1] && r + 1 <= 3) { const nx = PROJECTS.filter((p) => p.tier === r + 1); h += `<div class="well" style="margin-top:6px"><small>${nx.length} more projects open at ${RANKS[r + 1][1]} (+${nx.reduce((a, p) => a + p.rep, 0).toLocaleString('nl-NL')} rep in all).</small></div>`; }
    return h;
  }
  function bind(body, rerender) {
    body.querySelectorAll('[data-naam]').forEach((b) => b.onclick = () => { const err = start(b.dataset.naam, b); if (err && deps.toast) deps.toast('NAAM MAKEN', err, 2.5); rerender(); });
  }
  return { PROJECTS, ensure, has, why, open, start, finish, onDay, weekly, gate, suggest, html, bind };
}
