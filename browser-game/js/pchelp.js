// Kaasdows wegwijs: every PC program says what it is for, what it needs and where it leads, and the Wegwijzer program
// draws the whole trade as one chain with Eddy's live numbers and a short "Wat nu?" list.
//   - decorate(body, tab): the "Wat kan ik hier?" bar on top of a program window (open for the first visits, then one line)
//   - iconInfo(id): the hover card text and the badge on a desktop icon (3 jobs, an open bill, nothing to mix)
//   - wijzerHTML() / bindWijzer(body): the Wegwijzer program
//   - unlockHTML(id): the bullets on the "Nieuw op je pc" card
// deps: state, econ, open(tab), label(tab), has(tab) is the program on the desktop, bills(), garage(), loods(), rank() {i, name, next, need}, potjes(), naam()
import { ARMOUR } from './arsenal.js';
import { WAREHOUSES, NAK_BY_RANK, MIX2_RANK, RANKS, REP_TRADE, afterAct } from './economy.js';
import { M } from './schaal.js';
const WELL = 3, NAK_FEE = 690 * M; // a buy is signposted once the bank holds 3x its price; NAK_FEE: the agency's dearest fee (sollicitanten.js feeOf)
export function createPcHelp(deps) {
  const { state, econ } = deps;
  const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
  const H = () => (state.pcHelp && typeof state.pcHelp === 'object' ? state.pcHelp : (state.pcHelp = { seen: {}, open: {} }));
  // [what you do here, what you need, [[program, why you go there next], ...]]
  const APP = {
    wijzer: ['See how the whole trade fits together, with your own numbers, and what to do next.', 'Nothing. Open it whenever you lose the thread.', []],
    sell: ['List Dad\'s junk and take the best bid. Later: buy grills, ovens and fryers and sell them to your joints.', 'Junk listed in the street (E), or Wilders to buy machines.', [['jobs', 'machine deliveries pay extra'], ['rapport', 'a joint with your machine orders more spice'], ['werk', 'fix up broken machines']]],
    hire: [`Hire Naknikim. Every Naknik mixes ${Math.round(econ.perNaknik() * 0.8)}-${Math.round(econ.perNaknik() * 1.2)} kg of blend each night by their Tempo, from the spice on your shelves.`, `A mixing table, rank for more than one (Hulpje ${NAK_BY_RANK[0]}, Mengmeester ${NAK_BY_RANK[1]} in all, Panden included), W 150 a day in wages.`, [['meng', 'pick what they mix tonight'], ['bills', 'their wages are paid on Maandag']]],
    shop: ['Buy the steel mixing table the Naknikim work at. No table, no blend.', 'W 6.000.', [['hire', 'hire your first Naknik']]],
    beurs: ['Buy the spices your recipes use. <b>Fill up</b> buys enough until the truck comes, plus two nights. New recipes bring new spices.', 'Wilders and room on the shelves in De Loods.', [['meng', 'it arrives in 2 days (express 1), then the Naknikim mix it'], ['loods', 'more room for more spice'], ['krant', 'the forecast says when orders get bigger']]],
    meng: ['Pick the blend the Naknikim mix tonight (two from Kruidenbaron, three with De Doseertoren). Sell spare blend to the Groothandel.', 'Spice on the shelves (Kruidenbeurs) and Naknikim (Uitzendbureau).', [['rapport', 'clients take their orders from your blend stock'], ['beurs', 'order what a recipe is short of']]],
    rapport: ['Who paid last night, who missed out, and how angry the gangs are. Missed orders cost trust and joints.', 'Blend in stock for every client\'s order.', [['meng', 'mix what they asked for'], ['beurs', 'order what ran out'], ['map', 'high heat: they come to take joints back']]],
    jobs: ['Today\'s jobs: spoed deliveries, cheap deals, machine deliveries and stash jobs. New ones every market day.', 'Blend in stock or a machine in the warehouse, and the Oofmobiel.', [['sell', 'buy the machine a job asks for'], ['bank', 'jobs give reputation: rank up']]],
    ideas: ['Every idea people in the street gave you, and what it opened up.', 'Talk to people with a (!) above their head.', [['meng', 'some ideas are recipes'], ['plan', 'one of them starts the Nachtklussen']]],
    werk: ['Build shoarma machines from parts to a spec, run the draaitest, repair broken ones. Upgrade this pc too.', 'Parts (Wilders) and a first machine sold.', [['sell', 'sell what you built'], ['jobs', 'deliver to a joint that asked']]],
    garage: ['Trade up the van, fit add-ons, fix the wear and pay parking tickets.', 'Wilders, and rank for the bigger vans.', [['bills', 'van insurance goes on the Maandag bills'], ['plan', 'cargo caps a Nachtklus haul']]],
    plan: ['Night jobs on rival joints: sneak in, fill the bag, carry it to the van. Seen means alarm, alarm means heat.', 'The night. A floor plan (W 1.500) shows the sight cones; a silencer keeps shots quiet.', [['rapport', 'heat shows here'], ['sell', 'hot crates sell after 3 days']]],
    map: ['Every district: who holds what and what is next. Raids start from here or at the joint\'s door.', 'The Oofmobiel out front, and a day you have not worked yet.', [['rapport', 'a joint you take becomes a client'], ['beurs', 'more turf, cheaper spice at home']]],
    woning: ['Your homes and furniture. Most pieces give a small knack while you live there.', 'Wilders; the bigger homes need rank.', [['bank', 'rank opens the Bovenwoning'], ['map', 'rank 3: the Hoekhuis at A9 afrit 3']]],
    loods: ['Build the warehouse out: racking for more spice, machines that mix faster.', 'Wilders, rank, and market days for the builders.', [['meng', 'more kg a night'], ['beurs', 'room for bigger orders']]],
    bank: ['Your money, your rank and your property. The Kaasbank statement shows every Wilder in and out per post, this week and last week with its bills, and what Maandag leaves you. Rank comes from reputation: clients paying, raids, jobs, Naam maken projects (from Mengmeester), and at half rate the Groothandel and Potjes. Sales count for less at each rank from Kruidenhandelaar: a bigger name needs bigger deeds.', 'Nothing; it only counts.', [['loods', 'spend it on the warehouse'], ['hire', 'rank lets you hire more']]],
    krant: ['The paper: yesterday in Kaasland, the weather and the forecast. Sun and weekends mean bigger orders.', 'A new day.', [['beurs', 'order early before a storm']]],
    buurt: ['Every shop on the block: who runs it, which days it is open, and a route there.', 'Nothing.', [['rep', 'helping shopkeepers lifts your name']]],
    bills: ['What Maandag costs you: erfpacht, wages, insurance. Paid from your Wilders that morning, booked line by line on the Kaasbank statement (My Wilders).', 'Enough Wilders on Maandag morning.', [['bank', 'keep a buffer'], ['garage', 'tickets end up here too']]],
    kamer: ['Den Kaas votes on one law about spice every second Donderdag. Eight of the 15 seats and it goes your way until the next vote.', 'Five parties, three seats each: do what a party wants and its seats are sure.', [['meng', 'Groene Shoarma for Groen Kruid'], ['map', 'a raid on the Heeren stops them buying a party back']]],
    rep: ['What each neighbourhood thinks of you, and what that changes in prices and orders.', 'Deliver on time, deal fair, keep the Maboota holstered.', [['rapport', 'missed orders cost standing']]],
    media: ['Music for the warehouse.', 'Nothing.', []],
  };
  // Dad's junk all sold: Kaasplaats no longer says "List Dad's junk" (playtest 2026-12-14 s1 #11)
  const SOLD = ['Buy grills, ovens and fryers and sell them to your joints: a joint with your machine orders more spice. Dad\'s junk is all sold.', 'Wilders to buy machines.', APP.sell[2]];
  const app = (t) => (t === 'sell' && deps.junkLeft && !deps.junkLeft() ? SOLD : APP[t]);
  const name = (id) => (deps.label ? deps.label(id) : id);
  // ------------------------------------------------------------------ live numbers
  const canOf = (b, day) => { let can = day; for (const [id, w] of Object.entries(b.mix)) can = Math.min(can, Math.floor((econ.GRADES.reduce((a, g) => a + econ.stockOf(id, g.id), 0) + onTruck(id)) * 10 / w)); return Math.max(0, can); }; // kg of b the whole crew could mix tonight from the shelves
  const spiceShort = (b, kg) => Object.entries(b.mix).filter(([id, w]) => econ.GRADES.reduce((a, g) => a + econ.stockOf(id, g.id), 0) * 10 / w < kg).map(([id]) => (econ.INGREDIENTS.find((g) => g.id === id) || { name: id }).name).join(' and ');
  // the truck at the door counts: the Naknikim unload it, and whatever is still on it is in by nightfall (economy.js advance)
  const onTruck = (id) => (state.naknik && econ.dockIn ? econ.dockIn().filter((o) => o.id === id).reduce((a, o) => a + o.kg, 0) : 0);
  function blendNow() {
    const e = econ.ensure(), b = econ.BLENDS.find((x) => x.id === e.order) || econ.BLENDS[0], day = econ.dayKg();
    const have = (id) => econ.GRADES.reduce((a, g) => a + econ.stockOf(id, g.id), 0) + onTruck(id);
    let can = day, short = null;
    for (const [id, w] of Object.entries(b.mix)) { const k = Math.floor(have(id) * 10 / w); if (k < can) { can = k; short = id; } }
    const ing = short ? (econ.INGREDIENTS.find((g) => g.id === short) || { name: short }).name : null;
    return { b, day, can: Math.max(0, can), ing, short };
  }
  // De Doseertoren mixes three or four blends by the orders: the blend whose spice stops it first, against its own share of the crew (not the whole crew on the first blend)
  const many = () => !!(econ.mixMax && econ.mixMax() > 2 && econ.chosen().length > 1);
  function tonight() {
    const m = blendNow(); if (!many()) return m;
    const got = econ.mixPlan(m.day), L = econ.mixPlan(m.day, { free: true }).filter(([, kg]) => kg > 0).map(([b, kg]) => { const can = Math.min(kg, (got.find(([x]) => x === b) || [0, 0])[1]); let short = null, lo = kg; for (const [id, w] of Object.entries(b.mix)) { const k = Math.floor(econ.GRADES.reduce((a, g) => a + econ.stockOf(id, g.id), 0) * 10 / w); if (k < lo) { lo = k; short = id; } } return { b, day: kg, can: short ? can : kg, short, ing: short ? (econ.INGREDIENTS.find((g) => g.id === short) || { name: short }).name : null }; });
    return L.filter((x) => x.can < x.day).sort((x, y) => (y.day - y.can) - (x.day - x.can))[0] || L[0] || m;
  }
  function demand() { // tomorrow's orders per blend from econ.wants(), the Dagrapport's own numbers (trust, pauses, poached and key accounts, regulars, Hakan's phone order), against what there will be (playtest 2026-12-09 B3: the base c.kg said 230 kg while the clients wanted 76-447)
    const m = blendNow(), plan = econ.mixPlan ? econ.mixPlan(m.day) : [[m.b, m.can]], out = [];
    for (const [id, kg] of Object.entries(econ.wants ? econ.wants() : {})) { const b = econ.BLENDS.find((x) => x.id === id); if (!b || !(kg > 0)) continue; const shelf = Math.floor(econ.blendOf(id).kg), p = plan.find(([x]) => x.id === id), tonight = p ? (plan.length === 1 && p[0] === m.b ? Math.max(p[1], m.can) : p[1]) : 0; out.push({ id, b, name: b.name, kg, shelf, on: !!p, have: shelf + tonight, most: shelf + m.day, can: canOf(b, m.day) }); } // on: in tonight's mix; most: the whole crew on it with every spice in stock; can: the whole crew on it with the spice on the shelves
    return out;
  }
  const thin = (id) => { const o = econ.orders().find((x) => x.id === id), d = o && demand().find((x) => x.id === o.blend); return !!o && !(econ.ensure().first || []).includes(id) && (!d || d.kg > d.have); }; // this joint may go short tonight, and Eddy didn't put it first
  const crewShort = (D) => D.reduce((a, d) => a + Math.max(0, d.kg - d.shelf), 0) > econ.dayKg(); // even mixing only what's wanted, the crew can't make it all
  const rep = () => econ.ensure().report;
  const jobsOpen = () => { const j = econ.ensure().jobs; return Array.isArray(j) ? j.filter((x) => x && !x.done && !x.taken).length : 0; };
  function live(id) {
    try {
      const e = econ.ensure(), nk = state.naknik || 0;
      if (id === 'beurs') return { t: `${Math.round(econ.stockTotal())} / ${econ.cap()} kg on the shelves${econ.inboundKg() >= 1 ? ` · ${Math.round(econ.inboundKg())} kg on the way` : ''}` }; // whole kilos: "1835.6999999999998 kg on the way" (playtest 2026-12-11 T7)
      if (id === 'meng') { if (!nk) return { t: 'No Naknikim yet: nobody mixes tonight', warn: true }; const m = blendNow(), pl = econ.mixPlan ? econ.mixPlan(m.day) : []; if (pl.length > 1) { const k = pl.reduce((a, [, kg]) => a + kg, 0); return { t: `Tonight: ${pl.map(([x, kg]) => `${x.name} ${kg}`).join(' + ')} of ${m.day} kg`, warn: k < m.day, badge: k < m.day ? '!' : '' }; } return { t: `Tonight: ${m.b.name}, ${m.can} of ${m.day} kg${m.ing && m.can < m.day ? ` (short of ${m.ing})` : ''}`, warn: m.can < m.day, badge: m.can < m.day ? '!' : '' }; }
      if (id === 'rapport') { const r = rep(); if (!r || !r.rows || !r.rows.length) return { t: 'No clients yet: take a joint and it orders every market day' }; return { t: `Last night: ${fmt(r.paid || 0)} paid${r.missed ? `, ${r.missed} order(s) missed` : ''}${r.short ? `, ${r.short} short by ${r.shortKg} kg` : ''}${r.missed || r.short ? '' : ', every order delivered'}`, warn: !!(r.missed || r.short), badge: r.missed || r.short ? '!' : '' }; }
      if (id === 'hire') return { t: `${nk} Naknik${nk === 1 ? '' : 'im'} on the payroll` };
      if (id === 'jobs') { const n = jobsOpen(); return { t: n ? `${n} job${n > 1 ? 's' : ''} on the board today` : 'Nothing left on the board today', badge: n ? String(n) : '' }; }
      if (id === 'bills') { const B = deps.bills && deps.bills(); if (!B) return null; const owe = B.owing ? B.owing() : 0; const wk = B.items ? B.items().reduce((a, x) => a + x.amt, 0) : 0; return { t: owe ? `${fmt(owe)} open: pay it before the inspector does` : `Next Maandag: about ${fmt(wk)}`, warn: !!owe, badge: owe ? '€' : '' }; }
      if (id === 'garage') { const G = deps.garage && deps.garage(); if (!G) return null; const g = G.ensure(); const wr = Math.round(g.wear || 0); return { t: g.clamp ? 'Wheel clamp on the van' : `Van wear ${wr}%`, warn: !!g.clamp || wr >= 60, badge: g.clamp || wr >= 60 ? '!' : '' }; }
      if (id === 'bank') { const r = deps.rank && deps.rank(), sh = econ.whShut ? econ.whShut().length : 0; return { t: `${fmt(state.money || 0)}${r ? ` · ${r.name}${r.wait ? `, ${r.next} waits on ${r.wait}` : r.next ? `, ${r.need} rep to ${r.next}` : ''}` : ''}${sh ? ` · ${sh} Pand${sh > 1 ? 'en' : ''} shut` : ''}`, warn: !!sh }; } // pt14 s3 E8
      if (id === 'sell') return { t: `Balance ${fmt(state.money || 0)}` };
      if (id === 'loods') return { t: `${econ.placesUsed()} / ${econ.places()} pallet places used` };
      if (id === 'map') { const o = Object.keys(state.owned || {}).length; return { t: `${o} joint${o === 1 ? '' : 's'} taken so far` }; }
      if (id === 'potjes') { const P = deps.potjes && deps.potjes(); if (!P) return null; const n = P.jarCount(), g = P.goal && P.goal(); return { t: n ? `${n.toLocaleString('nl-NL')} jars in the warehouse` : g ? `Next: ${{ save: `${fmt(g.cost)} for the jar line`, build: `${fmt(g.cost)} for the jar line`, range: 'pick your jars', list: `a listing, ${fmt(g.cost)}`, aw: `a campaign, ${fmt(g.cost)}`, fill: 'more jars', auto: `the Vulautomaat, ${fmt(g.cost)}` }[g.kind] || fmt(g.cost)}` : 'Jars on the shelves' }; }
      if (id === 'ideas') { const n = Object.keys(e.ideas || {}).length; return { t: `${n} idea${n === 1 ? '' : 's'} so far` }; }
    } catch (err) { return null; }
    return null;
  }
  // ------------------------------------------------------------------ one early purchase (gameplay audit G3)
  // By day 5 a first-hour player had W 111.000 and nothing said what it was for. When the bank holds well over the price of the
  // next useful step, name one: another Naknik while the rank allows it, a bay of racking once the shelves are half full, or a
  // Pand in a district Eddy holds. Nothing while bills are open or "Wat nu?" already says it.
  function spend(out) {
    const money = state.money || 0, nk = state.naknik || 0, has = (t) => !deps.has || deps.has(t), bank = `You have ${fmt(money)} in the bank`;
    const B = deps.bills && deps.bills(); if (B && B.owing && B.owing()) return null;
    const room = deps.nakRoom ? deps.nakRoom() : null, short = crewShort(demand()); // short: the crew can't mix what the clients want
    if (short && room && nk && nk < room.cap && has('hire') && money >= WELL * NAK_FEE && !out.some((x) => x[0] === 'hire')) return ['hire', `${bank}: hire Naknik number ${nk + 1}. Each mixes about ${econ.perNaknik()} kg more a night (agency fee up to ${fmt(NAK_FEE)}, then W 150 a day).`];
    const L = deps.loods && deps.loods(), up = (ids) => ids.map((id) => L.UPGRADES.find((x) => x.id === id)).find((x) => x && !L.why(x)), free = L && L.why && has('loods') && !L.ensure().job;
    if (free && short) { const u = up(['menger1', 'menger2', 'menger3']); if (u && money >= WELL * L.costOf(u) && !out.some((x) => x[0] === 'loods')) return ['loods', `${bank}: build the ${u.name} on the Loods tab (${fmt(L.costOf(u))}). ${u.what.split(/(?<=\.)\s/).pop()}`]; }
    if (free && econ.placesUsed() >= econ.places() / 2) { const u = up(['rek', 'kavel', 'hal']); if (u && money >= WELL * L.costOf(u) && !out.some((x) => x[0] === 'loods')) return ['loods', `${bank} and the shelves are ${Math.round(econ.placesUsed() / econ.places() * 100)}% full: build ${u.id === 'rek' ? 'a bay of racking' : u.name} on the Loods tab (${fmt(L.costOf(u))}) for room to buy in bulk.`]; }
    const e = econ.ensure(), held = econ.activeClients().map((c) => c.id), w = WAREHOUSES.find((x) => held.includes(x.id) && !(e.wh || {})[x.id]), rc = NAK_BY_RANK[econ.rank().i], capped = rc !== undefined && nk + econ.whNaknik() >= rc; // capped: hireAt refuses a Naknik there too, the rank counts the Panden (playtest 2026-12-09 B4)
    if (w && money >= WELL * w.cost && has('bank')) return ['bank', `${bank}: buy ${w.name} (${fmt(w.cost)}, Panden on the Bank tab). More shelf room${capped ? '' : ' and two Naknik places'} in a district you hold.`];
    return null;
  }
  // the crew is full and the clients want more: name the next thing to build, not "build on the Loods tab" (playtest 2027-01-02 #3: W 106.000 in the
  // bank, 348 of 540 kg a night, and eight builds to guess from). First what mixes more, then the road to a second mixing table.
  const GROW = ['menger1', 'inpak', 'rek', 'kavel', 'hal', 'tafel2'];
  function nextBuild() {
    const L = deps.loods && deps.loods(); if (!L || !L.why || (deps.has && !deps.has('loods'))) return null;
    const E = L.ensure(), U = (id) => L.UPGRADES.find((x) => x.id === id), todoB = GROW.filter((id) => (id === 'rek' ? !E.racks && !L.has('hal') : !L.has(id)));
    if (E.job && todoB.includes(E.job.id)) return { job: U(E.job.id).name };
    const id = todoB[0]; if (!id) return null; const u = U(id), w = L.why(u); if (w && w !== 'built') return null;
    const goal = ['menger1', 'inpak'].includes(id) ? ': the same crew mixes more' : id === 'tafel2' ? ': room for 2 more Naknikim' : `, on the way to the ${U('tafel2').name} (2 more Naknikim)`;
    return { name: id === 'rek' ? 'a Palletstelling' : id === 'hal' ? u.name : 'the ' + u.name, cost: L.costOf(u), days: u.days, goal };
  }
  // ------------------------------------------------------------------ Wat nu? (the three most useful next steps)
  const stuckTill = () => { const d = econ.ensure().day; if (!econ.truckLate || !(econ.truckLate(d) || econ.truckLate(d + 1))) return 0; let k = d + 1; while (econ.truckLate(k) && k < d + 10) k++; return k; }; // storm or snow: the first morning a truck gets through
  const NEW_DAYS = 3, fresh = (t) => { const h = H(), d = econ.ensure().day; h.newDay = h.newDay || {}; if (h.newDay[t] == null) h.newDay[t] = d; return d - h.newDay[t] < NEW_DAYS; };
  // the look ahead (playtest 2026-12-14 s1 #1): "Wat nu?" warned only once tonight's mix fell short, and an order takes ORDER_DAYS
  // mornings. A new player hired a second Naknik on day 2 (the 300 kg from Shooki's sack then lasts half as long) and nights 3 and 4
  // mixed nothing. Walk tonight's blend night by night, the shelves plus each truck on its morning, up to the night an order placed
  // now lands; name the first spice that runs out.
  function runOut(m) {
    const e = econ.ensure(), d0 = e.day, lead = econ.ORDER_DAYS, have = (id) => econ.GRADES.reduce((a, g) => a + econ.stockOf(id, g.id), 0), dock = econ.dockIn ? econ.dockIn() : [];
    let first = null;
    const uses = {}, plan = many() ? econ.mixPlan(econ.dayKg(), { free: true }) : [[m.b, m.day]], all = plan.reduce((a, [, kg]) => a + kg, 0); for (const [b, kg] of plan) for (const [id, w] of Object.entries(b.mix)) uses[id] = (uses[id] || 0) + kg * w / 10;
    for (const [id, use] of Object.entries(uses)) {
      if (!use) continue; let st = have(id) + dock.filter((o) => o.id === id).reduce((a, o) => a + o.kg, 0);
      for (let k = 0; k < lead; k++) { if (k) st += e.inbound.filter((o) => o.id === id && o.day === d0 + k).reduce((a, o) => a + o.kg, 0); if (st + 0.5 < use) { if (!first || k < first.k) first = { id, k }; break; } st -= use; }
    }
    if (!first) return '';
    const nm = (econ.INGREDIENTS.find((g) => g.id === first.id) || { name: first.id }).name, night = first.k === 0 ? 'tonight' : first.k === 1 ? 'tomorrow night' : `on day ${d0 + first.k}`;
    return `Order ${nm} today: at ${all} kg a night it runs out ${night}, and an order takes ${lead} days to arrive (day ${d0 + lead}).`;
  }
  const more = (m) => { const f = econ.recipePlan(true, m.b.id); return f.lines.length > 0; }; // what is on its way does not last two nights past the next truck: "ordering more won't bring it sooner" kept new players from it, and nights 6 to 8 mixed nothing (playtest 2026-12-31 #2)
  function todo() {
    const out = [], nk = state.naknik || 0, has = (t) => !deps.has || deps.has(t); let capSaid = false; // .hud: the short line for the card on the street ('' = not there, the line above says it already)
    try {
      if (!state.table && has('shop')) out.push(['shop', 'Buy a mixing table: without it nobody can mix.']);
      else if (!nk && has('hire')) out.push(['hire', 'Hire a Naknik: they turn spice into blend every night.']);
      if (nk) { const m = tonight(); if (m.can < m.day) { const dock = econ.dockIn ? econ.dockIn() : [], kg = Math.round(dock.filter((o) => (m.ing ? o.id === m.short : true)).reduce((a, o) => a + o.kg, 0)); // on the truck at the door: unload it, don't order more (gameplay audit G10)
        const st = stuckTill(), d0 = econ.ensure().day, ib = Math.round(econ.ensure().inbound.filter((o) => (m.ing ? o.id === m.short : true)).reduce((a, o) => a + o.kg, 0));
        if (kg > 0) out.push(['beurs', `${kg} kg ${m.ing || 'spice'} is on the truck at the door: the Naknikim unload it. ${more(m) ? `Tonight still stops at ${m.can} of ${m.day} kg, so order for the nights after: Fill up.` : 'Enough is on its way.'}`]);
        else if (st) out.push(['beurs', `${econ.weatherName()}: the trucks are stuck on the A-Kaas until day ${st}${ib ? ` with ${ib} kg ${m.ing || 'spice'} on board` : ''}. Tonight's ${m.b.name} stops at ${m.can} of ${m.day} kg; ${ib && !more(m) ? 'enough is on its way' : `order now for the nights after, it lands on day ${Math.max(d0 + 2, st)}`}.`]); // not "Order Paprika" through a 4-day snow spell (playtest 2026-12-11 T6)
        else if (ib > 0 && m.ing) { const land = Math.min(...econ.ensure().inbound.filter((o) => o.id === m.short).map((o) => o.day)); out.push(['beurs', `Tonight's ${m.b.name} stops at ${m.can} of ${m.day} kg: the ${ib} kg ${m.ing} you ordered lands on day ${land}.${more(m) ? ' Order for the nights after too: Fill up.' : ''}`]); } // ordered already: not "Order Paprika" a second time (playtest 2026-12-14 s1 #2)
        else out.push(['beurs', m.ing ? `Order ${m.ing}: tonight's ${m.b.name} stops at ${m.can} of ${m.day} kg.` : `Order spice: tonight only ${m.can} of ${m.day} kg gets mixed.`]); }
        else if (!(deps.foreman && deps.foreman())) { /* Ab mixes something else tomorrow night: "at this blend a night it runs out" is not true with him */ const r = runOut(m); if (r) out.push(['beurs', r]); } } // tonight is fine, but the shelves run dry before an order placed today could land
      const D = nk ? demand() : []; // no Naknik yet: the table or the hire above already says it
      const ab = !!(deps.foreman && deps.foreman()); // Voorman Ab picks: a blend he leaves out tonight is his to plan, not a job for the player (js/stations.js)
      const tiny = econ.dayKg() * 0.1; for (const d of D) if (!(ab && !d.on && d.can >= d.kg - d.shelf) && d.have < d.kg && (d.on || d.kg - d.have >= tiny)) { // not the whole crew onto a 6 kg order (playtest 2026-12-11 T6) // more than tonight's mix covers: name the real limit, not "mix it" (gameplay audit G2, playtest 2026-12-09 B4)
        const room = deps.nakRoom ? deps.nakRoom() : null, r = deps.rank && deps.rank(), m = blendNow(), mk = m.day, lead = `Clients want ${d.kg} kg ${d.name} tomorrow, you will have ${d.have} kg.`, crew = `${nk + econ.whNaknik()} Naknik${nk + econ.whNaknik() === 1 ? ' mixes' : 'im mix'}${econ.whNaknik() ? ` (${econ.whNaknik()} at the Panden)` : ''} about ${mk} kg a night`; // the Panden count, as in the rank cap next to it (playtest 2026-12-10 T6)
        const ri = econ.rank().i, rc = NAK_BY_RANK[ri], all = nk + econ.whNaknik(), two = ri >= MIX2_RANK, mix2 = `${RANKS[MIX2_RANK][1]} rank${afterAct(MIX2_RANK, state)}`;
        const hireMsg = !room ? '' : nk < room.cap && has('hire') ? 'hire another' : rc !== undefined && all >= rc && r && r.next ? `a ${r.name} may have ${rc} Naknik${rc === 1 ? '' : 'im'} in all, Panden included. A ${r.next} may hire more: ${r.need} rep to go (clients paying, raids, Klusbord jobs)` : 'the warehouse has no room for more: build on the Loods tab, or hire at a Pand (Bank tab)', hireTab = !room ? '' : nk < room.cap && has('hire') ? 'hire' : rc !== undefined && all >= rc && r && r.next ? 'bank' : 'loods';
        if (ab && !d.on) { if (!out.some((x) => x[0] === 'beurs')) out.push(['beurs', `${lead} The spice is what stops it: order ${spiceShort(d.b, d.kg - d.shelf) || 'spice'} on the Kruidenbeurs.`]); }
        else if (!d.on) { // one blend a night (two from Kruidenbaron), and this one isn't in it: switching is what helps tonight, more hands don't (playtest 2026-12-09 B4)
          const more = d.can < d.kg - d.shelf ? ` with the ${spiceShort(d.b, d.kg - d.shelf)} on the shelves: order more` : ', spare keeps on the shelves', thin = crewShort(D) && hireMsg ? ` For every blend every day they're too few: ${hireMsg}.` : '';
          const N = econ.mixMax ? econ.mixMax() : two ? 2 : 1, on = econ.chosen ? econ.chosen() : [m.b], L2 = deps.loods && deps.loods(), bu = L2 && L2.why && has('loods') && !L2.ensure().job ? ['doseer', 'lijn2'].map((id) => L2.UPGRADES.find((x) => x.id === id)).find((x) => x && !L2.why(x)) : null;
          if (N > 2 && on.length < N) out.push(['meng', `${lead} The Doseertoren weighs off ${N} blends a night and you picked ${on.length}: + Add ${d.name} in the Mengkamer (they can mix ${d.can} kg of it${more}).${thin}`]);
          else if (two && on.length >= N && bu && d.can >= d.kg - d.shelf && (state.money || 0) >= WELL * L2.costOf(bu)) out.push(['loods', `${lead} The ${N === 2 ? 'two' : 'three'} blends of tonight are taken: ${bu.name} on the Loods tab (${fmt(L2.costOf(bu))}) makes it ${N === 2 ? 'three' : 'four'} a night.`]);
          else if (N > 2) out.push(['meng', `${lead} Tonight's ${N} blends are ${on.map((x) => x.name).join(', ')}: swap one for ${d.name} in the Mengkamer (they can mix ${d.can} kg${more}).${thin}`]);
          else if (two && econ.mixPlan(mk).length < 2) out.push(['meng', `${lead} Tonight the Naknikim mix only ${m.b.name}: add ${d.name} as the second blend in the Mengkamer (they can mix ${d.can} kg of it${more}).${thin}`]);
          else out.push(['meng', `${lead} The Naknikim mix ${two ? 'two blends' : 'one blend'} a night and ${d.name} isn't ${two ? 'one of them' : 'it'}: switch tonight's blend to ${d.name} in the Mengkamer (they can mix ${d.can} kg${more}).${two ? '' : ` From ${mix2} they mix two a night.`}${thin}`]);
        } else if (crewShort(D) && room) { const ro = hireMsg === 'hire another' && !out.some((x) => x[0] === 'beurs') ? runOut({ ...m, day: m.day + econ.perNaknik() }) : ''; out.push([hireTab, `${lead} ${crew}${hireTab === 'hire' ? ': ' : hireTab === 'bank' ? ', and ' : ' and '}${hireMsg}.${ro ? ` Then ${ro.charAt(0).toLowerCase() + ro.slice(1)}` : ''}`]);
          const nb = hireTab === 'loods' && nextBuild(); if (nb) {
            const t = nb.job ? `${nb.job} is being built: that helps.` : `Build ${nb.name} on the Loods tab (${fmt(nb.cost)}, ${nb.days} day${nb.days > 1 ? 's' : ''})${nb.goal}.${(state.money || 0) < nb.cost ? ` You have ${fmt(state.money || 0)}.` : ''}`;
            out[out.length - 1][1] = `${lead} ${crew} and there is no room for more. ${t}${nb.job ? '' : ' A Pand on the Bank tab has Naknik places too.'}`; out[out.length - 1].hud = `Clients want ${d.kg} kg ${d.name} tomorrow, you will have ${d.have}. ${t}`; }
          if (hireTab === 'bank') { out[out.length - 1].hud = `Clients want ${d.kg} kg ${d.name} tomorrow, you will have ${d.have}. As ${r.next} you may hire more Naknikim: ${r.need} rep to go.`; capSaid = true; } } // the crew is the limit
        else if (d.can < d.kg - d.shelf) { if (!out.some((x) => x[0] === 'beurs')) out.push(['beurs', `${lead} The spice runs out first: order ${spiceShort(d.b, d.kg - d.shelf) || 'spice'} on the Kruidenbeurs.`]); } // in tonight's mix and the spice stops it (often already said above)
        else out.push(['meng', `${lead} Give ${d.name} a bigger share of the crew (the crew split in the Mengkamer).${econ.mixMax && econ.mixMax() > 2 ? ' The split by the orders does that by itself.' : ''}`]); // two blends and its share is too small
        break; }
      const Vm = nk && deps.voorman && deps.voorman(); if (Vm && has('hire')) out.push(['hire', `Hire ${Vm.name} (${fmt(Vm.cost)}): he picks the blends every night, so the clients' orders fit without you puzzling over it.`]);
      const Wi = nk && deps.willem && deps.willem(); if (Wi && (state.money || 0) >= Wi.cost && has(Wi.pc ? 'hire' : 'shop')) out.push(Wi.pc ? ['hire', `Hire Willem de Inkoper (${fmt(Wi.cost)}): every morning he orders the spice for the blend the Naknikim mix, so no more buying by hand.`] : ['shop', `Buy the inkoop computer for De Hal (Equipment), then hire Willem de Inkoper at the Uitzendbureau (${fmt(Wi.cost)} for both): every morning he orders the spice for the blend the Naknikim mix.`]); // he buys the spice so the player stops tapping Buy (playtest 2026-12-10 T5)
      { const cr = (Array.isArray(state.crew) ? state.crew : []).filter((m) => m && !m.away), naps = cr.filter((m) => m.mood < 25).length, low = cr.filter((m) => m.mood < 30).length; // 30: the rest rota's line and the Mengkamer's 'tired' (pt14 s3 E6) // the hidden mood: nappers mix half (playtest 2026-12-10 T1)
        const rota = !!(state.crewRota && state.crewRota.on); // the rota rests the low moods by itself (js/crew.js): only a napper it hasn't reached yet needs a hand (playtest 2026-12-12 P3)
        if (nk && rota && naps) out.push(['meng', `${naps} of your ${cr.length} Naknikim ${naps === 1 ? 'naps' : 'nap'} at the table (mood under 25) and mix${naps === 1 ? 'es' : ''} half. The rest rota sends ${naps === 1 ? 'him' : 'them'} off tomorrow; a day off by hand now (Crew mood in the Mengkamer) gets ${naps === 1 ? 'him' : 'them'} back a night sooner.`]);
        else if (nk && !rota && (naps || low * 2 >= cr.length && low)) out.push(['meng', naps ? `${naps} of your ${cr.length} Naknikim ${naps === 1 ? 'naps' : 'nap'} at the table (mood under 25) and mix${naps === 1 ? 'es' : ''} half: give ${naps === 1 ? 'that one' : 'them'} a day off (Crew mood in the Mengkamer: no mixing tonight, +35 mood tomorrow), or switch the rest rota back on there.` : `Your crew is wearing down: ${low} of ${cr.length} Naknikim under 30 mood. A day off now (Crew mood in the Mengkamer) beats napping at half speed later, or switch the rest rota back on there.`]); }
      { const T = deps.tender && deps.tender(); if (T && has('tender')) out.push(['tender', T]); } // an open tender offer, or a signed one falling behind (js/contracten.js, T3 option L)
      { const N = deps.naam && deps.naam(), p = N && N.gate() && N.suggest(); if (p && has('bank') && (state.money || 0) >= WELL * p.cost) out.push(['bank', `Turn your ${fmt(state.money || 0)} into reputation: start ${p.name} under Naam maken on the Bank tab (${fmt(p.cost)}, +${p.rep.toLocaleString('nl-NL')} rep in ${p.days} days).`, 'naam']); const r = out[out.length - 1]; if (r && r[2] === 'naam' && ((state.act1 && !state.act2 && econ.rank().i < 2) || (state.act2 && !state.act3 && econ.rank().i < 3))) r.hud = ''; /* the story line above it on the street says the same */ } // money into rank while a gate waits; the rep-sources line below says which rank (playtest 2026-12-10 T3)
      { const N = deps.naam && deps.naam(), p = N && N.nextLegacy && !N.ensure().job && N.nextLegacy(); if (p && has('bank') && !out.some((x) => x[2] === 'naam')) out.push(['bank', `${(state.money || 0) >= p.cost ? 'Build' : 'Save up for'} ${p.name} under Naam maken, ${p.id === 'fonds' ? 'after the ending' : 'Nalatenschap'} (${fmt(p.cost)}${(state.money || 0) < p.cost ? `, you have ${fmt(state.money || 0)}` : ''}): ${N.repOf(p) ? `+${N.repOf(p).toLocaleString('nl-NL')} rep toward Spice Master` : 'a legacy star'}.`, 'naam']); } // after Act 3 the money's goal: the legacy projects (T1 B1)
      { const N = deps.naam && deps.naam(); if (state.finale && N && N.ensure().done.dam && has('map')) out.splice(Math.min(out.length, 3), 0, ['map', 'The story is told. New Game+ waits at De Gouden Molen on the Map of Kaasland: tap its pin. It keeps your Wilders, rank, kit, stock and legacy stars; the joints go back to their factions.']); } // after the ending the list only said "save up for the fonds" (playtest 2026-12-14 s3 E2)
      const B = deps.bills && deps.bills(); if (B && B.owing && B.owing()) out.push(['bills', `Pay the open bills (${fmt(B.owing())}) before Van der Belasting adds interest.`]);
      const LJ = deps.loods && deps.loods(); if (LJ && LJ.why && has('loods') && has('sell') && LJ.UPGRADES.some((u) => /Dad's junk/.test(LJ.why(u) || ''))) out.push(['sell', "Sell the rest of Dad's junk (E on each old machine, then Kaasplaats): the Loods builders start nothing in a full shed."]); // the Loods says "sell all of Dad's junk first", so this list must too (playtest 2026-12-09, section 4)
      const G = deps.garage && deps.garage(); if (G) { const g = G.ensure(); if (g.clamp) out.push(['garage', 'The van has a wheel clamp: pay at Garage Mo.']); else if ((g.wear || 0) >= 60) out.push(['garage', `The van is at ${Math.round(g.wear)}% wear: Mo can fix it.`]); }
      { const sh = econ.whShut ? econ.whShut() : [], n = sh.reduce((a, w) => a + (econ.ensure().wh[w.id].naknik | 0), 0); if (sh.length && has('map')) out.push(['map', `${sh.map((w) => w.name).join(', ')} ${sh.length > 1 ? 'are' : 'is'} shut: the Lampas hold ${sh.map((w) => w.id.charAt(0).toUpperCase() + w.id.slice(1)).join(', ')} again. Take ${sh.length > 1 ? 'them' : 'it'} back (Map of Kaasland) and ${n ? `the ${n} Naknikim there mix again` : 'the shelves open again'}; until then no rent or wages.`]); } // a lost district pauses its Pand (pt14 s3 E8)
      const buy = spend(out), P = state.act1 && deps.potjes && deps.potjes(), pg = P && P.goal && P.goal(), pot = pg && has(pg.tab) && !out.some((x) => x[0] === pg.tab) ? [pg.tab, pg.text + (pg.cost > (state.money || 0) ? ` <small>(you have ${fmt(state.money || 0)} of ${fmt(pg.cost)})</small>` : '')] : null; // after the Lampas, the money's goal: Eddy's Potjes (gameplay audit T2)
      if (pot && pg.cost <= (state.money || 0)) out.push(pot); // the bank covers it: the goal goes before a small buy (playtest 2026-12-09 G3)
      if (buy && !out.some((x) => x[0] === buy[0])) out.push(buy); else if (pot && !buy && !out.includes(pot)) out.push(pot);
      if (jobsOpen() && has('jobs')) out.push(['jobs', `${jobsOpen()} job${jobsOpen() > 1 ? 's' : ''} on the Klusbord: extra Wilders and reputation.`]);
      const nw = (deps.newTabs ? deps.newTabs() : []).filter((t) => APP[t] && fresh(t))[0]; if (nw) out.push([nw, `New on your pc: ${name(nw)}. ${app(nw)[0]}`]); // 3 days, not until it is opened: P7 never opened the Plannenbord and the card sat there from day 7 to 216 (playtest 2026-12-11 T9)
      if (out.length < 2 && has('map')) out.push(['map', 'Take the next joint (Map of Kaasland): more clients, cheaper spice.']);
      { const ri = econ.rank().i, nx = RANKS[ri + 1], rc = NAK_BY_RANK[ri], story = (state.act1 && !state.act2 && ri < 2) || (state.act2 && !state.act3 && ri < 3), cap = rc !== undefined && nk + econ.whNaknik() >= rc && nk && crewShort(D), n = jobsOpen(); if (nx && (story || cap) && !econ.rank().wait) { const j = out.findIndex((x) => x[0] === 'jobs'); if (j >= 0) out.splice(j, 1); const at = Math.min(out.length, 2); out.splice(at, 0, [n && has('jobs') ? 'jobs' : 'bank', `${story ? 'The next chapter waits' : 'The agency hires no more Naknikim'} for ${nx[1]} rank: ${Math.max(0, nx[0] - Math.round(econ.ensure().rep)).toLocaleString('nl-NL')} reputation to go. It comes from Klusbord jobs (60 each${n ? `, ${n} on the board today` : ''}), remix raids on joints you hold (100, an S grade 250), client sales${has('tender') ? ' and tenders' : ''} (1 a ${fmt(20 * M * econ.salesDim())} at your rank), the Groothandel in the Mengkamer (1 a ${fmt(REP_TRADE * econ.salesDim())})${deps.naam && ri >= 1 && has('bank') && deps.naam() && (deps.naam().suggest() || deps.naam().ensure().job) ? ' and Naam maken projects (Bank tab)' : ''}.`]); out[at].hud = !story && capSaid ? '' : `${nx[1]} rank: ${Math.max(0, nx[0] - Math.round(econ.ensure().rep)).toLocaleString('nl-NL')} rep to go. Klusbord jobs, remix raids and paying clients count.`; const pj = out.findIndex((x) => x[2] === 'naam'); if (pj > at + 1) out.splice(at + 1, 0, ...out.splice(pj, 1)); } } // the project the bank can pay goes right under it, inside the 4-line cut (T3 combined) // a rank gate holds and money can't buy it: name the rep sources, the jobs first (T3 S; P4 and the sim never took a Klusbord job)
      { const r = econ.rank(), w = r.wait; if (w && w.joints) { const n = w.joints.filter((id) => state.owned && state.owned[id]).length; out.splice(Math.min(out.length, 1), 0, [has('map') ? 'map' : 'bank', `<b>${r.next[1]} waits on ${w.act}</b>: the reputation is there and banked, the rank comes the day ${w.who} fall. Take their joints in ${w.where} (Map of Kaasland): ${n} of ${w.joints.length} taken, ${w.last} last.${r.i + 1 === MIX2_RANK ? ' With the rank come more Naknikim, two blends a night and Eddy\'s Potjes.' : ''}`]); } } // 24 days of W 1.1M and no word on the story gate (playtest 2026-12-12 P1)
      if (state.district1 && !state.act1 && state.owned && !state.owned.frietwijk && has('map')) { // Frietwijk is the step up, and nothing said to buy armour first (playtest 2027-01-02 raid 4)
        const L = state.loadout || {}, bare = !L.armour && !(L.vest > 0), gun = !(L.guns && L.guns.some(Boolean)) && !(state.kit || []).some((k) => k === 'makarov' || k === 'shotgun');
        if (bare) { const t = `a Kevlar vest (${fmt(ARMOUR.vest.price)})${gun ? ' and a pistol' : ''} at Pandjeshuis Spasibo, east end of the kade`; const r = ['map', `<b>Frietwijk is the biggest raid so far.</b> Buy ${t} first: a vest stops a hit.`]; r.hud = `<b>Before Frietwijk:</b> buy ${t}.`; out.unshift(r); } }
      { const F = econ.ensure().first || [], w = has('rapport') && !state.act1 && econ.weakJoint && econ.weakJoint(0, F), hold = w ? Math.round(econ.controlOf(w.id)) : 100; // the same joint went short every night and fell four times (playtest 2027-01-02)
        if (w && hold <= 40 && F.length < 3 && thin(w.id)) { const t = `hold ${hold} of 100, and a missed order costs 10. There is too little mix for everybody: press First at ${w.name}`; const r = ['rapport', `<b>${w.name} is slipping</b>: ${t} under Today's orders.`]; r.hud = `<b>${w.name} is slipping</b> (hold ${hold} of 100): put it First under Today's orders (Dagrapport), so it gets its mix tonight.`; out.unshift(r); } }
      { const due = econ.retakeDue && !econ.retakeDue(0, thin) && econ.retakeDue(1); if (due && has('rapport')) { const r = ['rapport', `<b>Kevin: "They want ${due.name} back tomorrow night."</b> Heat ${due.heat} of 100: tribute on the Dagrapport (${fmt(due.cost)}) takes off 30.`]; r.hud = `<b>Kevin: "They want ${due.name} back tomorrow night."</b> Tribute (${fmt(due.cost)}, Dagrapport on the PC) cools them by 30.`; out.unshift(r); } }
      { const due = econ.retakeDue && econ.retakeDue(0, thin); if (due && has('rapport')) { const r = ['rapport', `<b>The Lampas want ${due.name} back tonight</b> (heat ${due.heat} of 100). Pay them tribute on the Dagrapport (${fmt(due.cost)}, heat -30), or win it back tomorrow with a raid.`]; r.hud = `<b>The Lampas want ${due.name} back tonight.</b> Pay tribute (${fmt(due.cost)}, Dagrapport on the PC) or win it back later.`; out.unshift(r); } } // Kroketkade fell on day 9 in every test week and only the morning card of day 9 said so (playtest 2027-01-02 #2)
      { const lost = econ.retakenJoints ? econ.retakenJoints() : []; if (lost.length && has('map')) { const r = ['map', `<b>Win ${lost.join(' and ')} back</b>: the Lampas took ${lost.length > 1 ? 'them' : 'it'}, and ${lost.length > 1 ? 'they order' : 'it orders'} nothing until you do. Raid ${lost.length > 1 ? 'them' : 'it'} from the Map of Kaasland; that also cools the Lampas by 30.`]; r.hud = `<b>Win ${lost.join(' and ')} back</b> with a raid: no orders from there until you do.`; out.unshift(r); } }
      { const KK = deps.kroon && deps.kroon(); if (KK) out.unshift([has('rapport') ? 'rapport' : 'map', KK]); } // a season of De Kroon (js/kroon.js)
      { const DK = deps.haag && deps.haag(); if (DK && has('map')) { const i = out.findIndex((x) => x[0] === 'map' && /Take the next joint/.test(x[1])); if (i >= 0) out.splice(i, 1); out.splice(Math.min(out.length, 1), 0, ['map', DK]); } } // the next joint in Den Kaas (js/denkaas.js)
      { const KA = deps.kamer && deps.kamer(); if (KA && has('kamer')) out.unshift(['kamer', KA]); } // the vote in De Kaaskamer (js/kaaskamer.js)
      { const GK = deps.kraak && deps.kraak(); if (GK && has('plan')) out.unshift(['plan', GK]); } // De Grote Kraak (js/kraak.js)
      { const TZ = deps.tegenzet && deps.tegenzet(); if (TZ) out.unshift([has('rapport') ? 'rapport' : 'map', TZ]); } // a Tegenzet move to answer (js/tegenzet.js): first, it costs if left 3 days
    } catch (err) { /* a fresh save without an economy yet */ }
    return out.slice(0, 4);
  }
  // ------------------------------------------------------------------ the bar on top of each program
  const css = document.createElement('style');
  css.textContent = `
.pch{margin:0 0 10px;border-radius:10px;border:1px solid rgba(47,95,168,.35);background:linear-gradient(180deg,#f4f9ff,#e2eefc);box-shadow:inset 0 1px 0 #fff;font-size:13px;color:#1d2f4a;overflow:hidden}
.pch-top{display:flex;gap:10px;align-items:center;padding:7px 10px;cursor:pointer;user-select:none}
.pch-top .i{flex:0 0 22px;height:22px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#8fd0ff,#2f7fd8);color:#fff;font:700 13px/22px Georgia,serif;text-align:center;box-shadow:0 1px 2px rgba(0,0,0,.25)}
.pch-top .d{flex:1;min-width:0}.pch-top .d b{color:#163a7a}
.pch-top .lv{flex:0 1 auto;font-size:12px;padding:2px 9px;border-radius:999px;background:#fff;border:1px solid #b9cde8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46%}
.pch-top .lv.w{background:#fff1e6;border-color:#f0a46a;color:#8a3a00;font-weight:600}
.pch-top .tg{font-size:11px;color:#2f5fa8;white-space:nowrap}
.pch-body{display:none;grid-template-columns:1fr 1fr 1.3fr;gap:10px;padding:2px 10px 10px}
.pch.open .pch-body{display:grid}
.pch-body h4{margin:0 0 3px;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:#2f5fa8}
.pch-body p{margin:0;line-height:1.35}
.pch-go{display:flex;flex-direction:column;gap:4px}
.pch-go button{all:unset;cursor:pointer;display:block;padding:4px 8px;border-radius:7px;background:#fff;border:1px solid #b9cde8;line-height:1.3}
.pch-go button:hover{background:#eaf4ff;border-color:#5a95e0}.pch-go button b{color:#163a7a}.pch-go button:before{content:'→ ';color:#2f7fd8;font-weight:700}
.pch.pulse{animation:pchPulse 1.2s ease-out 3}
@keyframes pchPulse{0%{box-shadow:0 0 0 0 rgba(47,127,216,.7)}100%{box-shadow:0 0 0 12px rgba(47,127,216,0)}}
@media (max-width:700px){.pch-body{grid-template-columns:1fr}.pch-top .lv{display:none}.pch-top .tg{display:none}}
#kdtip{position:fixed;z-index:10050;display:none;max-width:260px;padding:8px 10px;border-radius:9px;background:linear-gradient(180deg,#fdfeff,#e6f0fc);border:1px solid #7fa6d8;box-shadow:0 6px 18px rgba(0,30,80,.3);font:13px/1.35 Selawik,'Segoe UI',Nunito,Arial,sans-serif;color:#1d2f4a;pointer-events:none}
#kdtip b{color:#163a7a}#kdtip .l{margin-top:4px;font-size:12px;color:#2f5fa8}#kdtip .l.w{color:#a84400;font-weight:600}
#pc .icon .g{position:relative}
#pc .icon .bdg{position:absolute;left:-4px;top:-2px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:radial-gradient(circle at 35% 30%,#ff9a6a,#d8401a);color:#fff;font:700 11px/18px Arial,sans-serif;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.4);border:1px solid #fff;box-sizing:border-box}
#nieuwcard .nc-l{margin:6px 0 0;padding-left:18px;font-size:12.5px;line-height:1.35}#nieuwcard .nc-l li{margin-bottom:3px}
.wz{font-size:13px;color:#1d2f4a}
.wz h3{margin:4px 0 6px;font-size:14px;color:#163a7a}
.wz .now{display:flex;flex-direction:column;gap:5px;margin-bottom:12px}
.wz .now button{all:unset;cursor:pointer;display:flex;gap:9px;align-items:flex-start;padding:7px 10px;border-radius:9px;background:linear-gradient(180deg,#fffaf0,#fdecc8);border:1px solid #e7b866;line-height:1.35}
.wz .now button:hover{border-color:#c7861a}.wz .now button i{font-style:normal;flex:0 0 auto;font-weight:700;color:#a85e00;min-width:110px}
.wz .chain{display:flex;flex-wrap:wrap;align-items:stretch;gap:4px;margin-bottom:12px}
.wz .chain .ar{align-self:center;color:#2f7fd8;font-weight:700;font-size:18px;padding:0 2px}
.wz .card{all:unset;cursor:pointer;box-sizing:border-box;flex:1 1 120px;min-width:118px;padding:8px 10px;border-radius:10px;background:linear-gradient(180deg,#fff,#e8f1fd);border:1px solid #9fbde6;box-shadow:inset 0 1px 0 #fff}
.wz .card:hover{border-color:#2f7fd8}.wz .card b{display:block;color:#163a7a;margin-bottom:2px}.wz .card small{display:block;font-size:11.5px;line-height:1.3;color:#3a4f6e}
.wz .card .v{display:block;margin-top:4px;font-size:12px;font-weight:600;color:#1d5a2a}.wz .card .v.w{color:#a84400}
.wz .card.off{opacity:.45;cursor:default}
.wz .row{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin-bottom:12px}
@media (max-width:700px){.wz .chain .ar{transform:rotate(90deg);width:100%;text-align:center;line-height:10px}.wz .card{flex-basis:100%}.wz .now button i{min-width:0}.wz .now button{flex-direction:column;gap:2px}}`;
  document.head.appendChild(css);
  function decorate(body, tab, keep) { // keep: the open state of this tab's bar before a re-render (a sale on Kaasplaats): not a new visit, and the table under it doesn't jump (playtest 2026-12-06)
    if (!body || !APP[tab] || tab === 'wijzer' || tab === 'media') return;
    if (body.firstElementChild && body.firstElementChild.classList.contains('pch') && body.firstElementChild.dataset.t === tab) { refreshBar(body.firstElementChild, tab); return; }
    const h = H(), quiet = deps.quiet && deps.quiet(), seen = quiet || keep != null ? (h.seen[tab] || 0) : (h.seen[tab] = (h.seen[tab] || 0) + 1), open = h.pulse === tab || (h.open[tab] !== undefined ? h.open[tab] : keep != null ? keep : !quiet && seen <= 1); // (2026-12-25: first visit only, it pushed the page down; was three) open for the first three visits (Shooki's tour does the talking while it runs)
    const [doe, nodig, go] = app(tab);
    const el = document.createElement('div'); el.className = 'pch' + (open ? ' open' : '') + (h.pulse === tab ? ' pulse' : ''); el.dataset.t = tab; if (h.pulse === tab) h.pulse = null;
    el.innerHTML = `<div class="pch-top"><span class="i">i</span><span class="d"><b>Wat kan ik hier?</b> ${doe.split(/(?<=\.)\s/)[0]}</span><span class="lv"></span><span class="tg">${open ? 'minder ▴' : 'meer ▾'}</span></div>
      <div class="pch-body"><div><h4>Hier doe je</h4><p>${doe}</p></div><div><h4>Je hebt nodig</h4><p>${nodig}</p></div><div><h4>En daarna</h4><div class="pch-go">${go.filter(([t]) => !deps.has || deps.has(t)).map(([t, why]) => `<button data-go="${t}"><b>${name(t)}</b>: ${why}</button>`).join('') || '<p>That\'s it.</p>'}</div></div></div>`;
    el.querySelector('.pch-top').onclick = (ev) => { ev.stopPropagation(); const on = !el.classList.contains('open'); el.classList.toggle('open', on); h.open[tab] = on; el.querySelector('.tg').textContent = on ? 'minder ▴' : 'meer ▾'; };
    el.querySelectorAll('[data-go]').forEach((b) => b.onclick = (ev) => { ev.stopPropagation(); deps.open(b.dataset.go, b.dataset.gosub); });
    refreshBar(el, tab); body.insertBefore(el, body.firstChild);
  }
  function refreshBar(el, tab) { const l = live(tab), lv = el.querySelector('.lv'); if (!lv) return; lv.style.display = l ? '' : 'none'; if (l) { lv.textContent = l.t; lv.className = 'lv' + (l.warn ? ' w' : ''); } }
  // ------------------------------------------------------------------ desktop icons
  function iconInfo(id) { const a = app(id), l = live(id); return { tip: a ? a[0] : '', live: l ? l.t : '', warn: !!(l && l.warn), badge: (l && l.badge) || '' }; }
  let tipEl = null, tipArmed = true, tipFrom = null; // after a click, no hover tip until the mouse really moves (playtest 2026-12-06: the tip sat over the window that had just opened)
  addEventListener('mousemove', (e) => { if (!tipArmed && tipFrom && Math.hypot(e.clientX - tipFrom[0], e.clientY - tipFrom[1]) > 6) tipArmed = true; }, { passive: true });
  function hoverIcons(root, progs) { // a hover card on mouse, badges for everyone
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.id = 'kdtip'; document.body.appendChild(tipEl); }
    const els = root.querySelectorAll('.icon');
    els.forEach((d, i) => {
      const p = progs[i]; if (!p) return; const inf = iconInfo(p.id);
      if (inf.badge) { const g = d.querySelector('.g'); if (g && !g.querySelector('.bdg')) g.insertAdjacentHTML('beforeend', `<b class="bdg">${inf.badge}</b>`); }
      d.onmouseenter = () => { if (document.body.classList.contains('touch') || !tipArmed) return; const f = iconInfo(p.id); if (!f.tip) return; tipEl.innerHTML = `<b>${p.label}</b><br>${f.tip}${f.live ? `<div class="l${f.warn ? ' w' : ''}">${f.live}</div>` : ''}`; const r = d.getBoundingClientRect(); tipEl.style.display = 'block'; const w = tipEl.offsetWidth; tipEl.style.left = Math.min(innerWidth - w - 8, r.right + 6) + 'px'; tipEl.style.top = Math.max(8, Math.min(innerHeight - tipEl.offsetHeight - 50, r.top)) + 'px'; };
      d.onmouseleave = () => { tipEl.style.display = 'none'; };
      d.addEventListener('click', (e) => { tipEl.style.display = 'none'; tipArmed = false; tipFrom = [e.clientX, e.clientY]; });
    });
  }
  const hideTip = () => { if (tipEl) tipEl.style.display = 'none'; };
  // ------------------------------------------------------------------ the Wegwijzer program
  function card(t, sub, v, warn) { const on = !deps.has || deps.has(t); return `<button class="card${on ? '' : ' off'}" ${on ? `data-go="${t}"` : ''}><b>${name(t)}</b><small>${sub}</small>${v ? `<span class="v${warn ? ' w' : ''}">${on ? v : 'not open yet'}</span>` : on ? '' : '<span class="v">not open yet</span>'}</button>`; }
  const lv = (id) => live(id) || { t: '' };
  function wijzerHTML() {
    const td = todo(), ar = '<span class="ar">→</span>';
    const L = (id) => lv(id).t, W = (id) => !!lv(id).warn;
    let h = '<div class="wz">';
    h += `<h3>Wat nu?</h3><div class="now">${td.length ? td.map(([t, s, sub]) => `<button data-go="${t}"${sub === 'naam' ? ' data-gosub="naam"' : ''}><i>${name(t)}</i><span>${s}</span></button>`).join('') : '<p>Nothing urgent. Go take a joint, or sleep and let the Naknikim work.</p>'}</div>`;
    h += '<h3>Zo verdien je je geld · the spice chain</h3><div class="chain">' + [
      card('beurs', 'Buy spice. It arrives in 2 days.', L('beurs')),
      card('loods', 'The shelves where it waits.', L('loods')),
      card('meng', econ.rank().i >= MIX2_RANK ? `The Naknikim mix up to ${['', 'one', 'two', 'three', 'four'][econ.mixMax ? econ.mixMax() : 2]} blends a night${econ.mixMax && econ.mixMax() < 4 ? ` (${econ.mixMax() < 3 ? 'De Doseertoren' : 'a Tweede Reuzenmenger'} on the Loods tab makes it ${econ.mixMax() < 3 ? 'three' : 'four'})` : ''}.` : `The Naknikim mix one blend a night (two from ${RANKS[MIX2_RANK][1]}).`, L('meng'), W('meng')), // was always "one blend" (playtest 2026-12-10 T6)
      card('rapport', 'Clients take their order and pay.', L('rapport'), W('rapport')),
      card('bank', 'Wilders and reputation: rank up.', L('bank')),
      card('potjes', "The money's goal: your blends in jars in the supermarkets.", L('potjes')), // the end of the chain from Kruidenbaron on (playtest 2026-12-09 G3)
    ].join(ar) + '</div>';
    h += '<h3>Extra geld</h3><div class="row">' + card('sell', 'Sell junk, trade machines to your joints.', '') + card('jobs', 'Daily deliveries and deals.', L('jobs')) + card('werk', 'Build and repair machines.', '') + card('plan', 'Rob rival joints at night.', '') + '</div>';
    h += '<h3>Groeien</h3><div class="row">' + card('map', 'Take joints: more clients, cheaper spice.', L('map')) + card('hire', 'More Naknikim, more kg.', L('hire')) + card('loods', 'Racking and faster machines.', '') + card('ideas', 'Tips from the street open new things.', L('ideas')) + '</div>';
    h += '<h3>Kosten en risico</h3><div class="row">' + card('bills', 'Paid every Maandag.', L('bills'), W('bills')) + card('garage', 'Van wear, tickets, upgrades.', L('garage'), W('garage')) + card('rep', 'What the buurt thinks of you.', '') + card('krant', 'Weather and demand.', '') + '</div>';
    return h + '</div>';
  }
  function bindWijzer(body) { body.querySelectorAll('[data-go]').forEach((b) => b.onclick = (ev) => { ev.stopPropagation(); deps.open(b.dataset.go, b.dataset.gosub); }); }
  // ------------------------------------------------------------------ the "Nieuw op je pc" card
  function unlockHTML(id, line) {
    const a = app(id); if (!a) return line;
    if (id === 'wijzer') return `${line}<ul class="nc-l"><li>It opens with <b>Wat nu?</b>: the next useful things to do, from your own stock and bills.</li><li>Every program now has a <b>Wat kan ik hier?</b> bar on top, and the desktop icons explain themselves when you point at them.</li></ul>`;
    const go = a[2].filter(([t]) => !deps.has || deps.has(t)).slice(0, 2);
    return `${line}<ul class="nc-l"><li><b>Hier doe je:</b> ${a[0]}</li><li><b>Je hebt nodig:</b> ${a[1]}</li>${go.length ? `<li><b>En daarna:</b> ${go.map(([t, w]) => `${name(t)} (${w})`).join('; ')}</li>` : ''}</ul>`;
  }
  const pulseNext = (tab) => { H().pulse = tab; H().open[tab] = true; };
  return { APP, decorate, iconInfo, hoverIcons, hideTip, wijzerHTML, bindWijzer, unlockHTML, todo, pulseNext, live };
}
