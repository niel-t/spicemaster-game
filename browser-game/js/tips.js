// Shooki's tips: cousin Shooki texts Eddy a short explanation the first time each topic comes up, from the very
// first minute (walking, listing Dad's junk) to every Kaasdows tab, the Russian's shop, missions, the drive, the
// phone, Nachtklussen and the siege. A message card in the corner, never blocking: OK (or H) closes it, it fades by
// itself after a while, and "no more tips" turns them off. Each tip shows once (state.tips.told), saved with the game.

import { cardBottom, touchWords, isTouchUI } from './mobile.js';
import { onInputMode } from './input.js';
import { NAK_BY_RANK, PER_NAKNIK } from './economy.js'; // the rank caps, so the tip can't drift from the balance (it said a Mengmeester gets three)
export const TIPS = {
  start: ['Welcome home, cuz', "Bro! Cousin Shooki here. I text you when something's new. <b>WASD</b> walk, <b>Shift</b> run, <b>E</b> talk or use, <b>mouse wheel</b> zoom. Your dad is waiting inside. Go."],
  'step:list': ["Dad's junk", 'Walk up to every old machine and press <b>E</b> to put it up for sale. Six things. The counter is top left.'],
  'step:sell': ['Selling', 'The <b>Kaasdows XL</b> PC is at the back of the warehouse. Log in with <b>E</b> and sell your listings on <b>Kaasplaats</b>. Take the best bid, bro.'],
  'step:hire': ['Start mixing', 'Money in your pocket? A <b>mixing table</b>, then a <b>Naknik</b>. Both on the PC. No table, no spice.'],
  'step:russian': ['The Russian', 'Pawn shop <b>Pandjeshuis Spasibo</b>, east end of the street. Dad\'s old friend. He sells guns, but guns only work on missions. In the street it\'s the stick.'],
  'step:free': ['How the trade works', 'Every <b>market day</b> you pick: a <b>raid</b> (that takes the whole day), or <b>warehouse work and deliveries</b> together. Then sleep: your Naknikim mix overnight, clients pay, prices move. Take joints, sell spice, get a name.'],
  'tab:sell': ['Kaasplaats', 'Second-hand market. Buyers bid on what you list, you pick. Later you buy and sell <b>shoarma machines</b> here too: sell one to a joint and they order more spice.'],
  'tab:shop': ['Mixing table', 'Steel table, bowls, sacks. It\'s where the Naknikim work. One table, up to three Naknikim, once you have the name for it.'],
  'tab:hire': ['Naknikim', 'Each Naknik mixes <b>' + Math.round(PER_NAKNIK * 0.8) + '-' + Math.round(PER_NAKNIK * 1.2) + ' kg</b> of blend every market day (by their <b>Tempo</b>) from the spice on your shelves. No spice, no blend, no money. The agency trusts a <b>Hulpje</b> with ' + NAK_BY_RANK[0] + ' Naknikim, a <b>Mengmeester</b> with ' + NAK_BY_RANK[1] + ' in all (Panden included), a <b>Kruidenhandelaar</b> with as many as you have room for. The table seats three: more room comes with the Loods and extra warehouses.'],
  rest: ['Rest day', 'Bro, you already had a lazy day. Sleep comes after work: a <b>delivery run</b> in the Oofmobiel, a <b>Klusbord</b> job, racking pallets or a <b>raid</b>. One rest day every three days, that\'s the deal.'],
  shop: ['Pandjeshuis Spasibo', 'Guns, ammo, armour, attachments. <b>Cash only</b>. You can sell stuff back. Everything you buy goes into your kit for missions. Esc to leave.'],
  'tab:beurs': ['Kruidenbeurs', 'The spice market. Prices move every market day: buy low, bro. Orders come <b>two days</b> later. You only see the spices your recipes use: every new recipe brings its own. Cheap <b>Lampas</b> grade and <b>express</b> delivery come after the first three raids, five-star <b>Bio</b> after Act 1. 500 kg orders open at <b>Mengmeester</b>.'],
  'tab:meng': ['Mengkamer', 'Pick <b>one blend</b> a day for the Naknikim. Quality is the average stars of what goes in. "Cheapest first" saves money, "best first" makes clients happy.'],
  'tab:rapport': ['Dagrapport', 'Who paid, who didn\'t. A missed order costs trust and control of that joint. Watch the <b>heat</b> bars too: angry gangs start price wars, lean on clients and take joints back.'],
  dispute: ['Haggling client', "Bro, some clients haggle over the bill, and they pay nothing until you pick on their card. <b>20% off</b>: they pay the rest now and like you more. <b>Insist</b>: the % is the chance they pay it all; if not, no money and a lot less trust. <b>Cut off</b>: no money, less trust, and they buy Lampas junk for two days. When in doubt, take the 20%."], // the first Dagrapport opened on Manager Kees with no word on the buttons (playtest 2026-12-14 s1 #4)
  'tab:jobs': ['Klusbord', 'New jobs every market day. <b>Spoed</b> orders pay extra for blend you have: load the van at the door and drive it to De Peperpijp yourself, or let Shooki do it for a cut, <b>deals</b> are cheap spice, <b>stash</b> jobs pay for a remix raid. Jobs give reputation too.'],
  'tab:ideas': ['Ideeënboek', 'People in the street have ideas. Someone with a <b>(!)</b> over their head has something new to say. Every idea opens or improves something.'],
  'tab:werk': ['De Werkplaats', 'Build shoarma machines from parts to the specs on the board, run the draaitest, deliver. Repair broken ones. And upgrade the Kaasdows itself: more jobs, free rumours.'],
  'tab:garage': ['Garage Mo', 'Better vans and add-ons: springs, a hidden compartment, chip tuning, tinted windows. Park badly and you get a <b>wheel clamp</b>. Carry a lot of cash and the <b>tax inspector</b> finds you.'],
  'tab:plan': ['Plannenbord', 'Night jobs. Sneak in, fill the bag, carry it to the van, drive home. Get seen and the alarm fills: then it\'s loud and the gang remembers. The Russian buys the hot crates.'],
  'tab:map': ['Map of Kaasland', 'Every district, who holds what, what\'s next. You drive there from the <b>Oofmobiel</b> out front.'],
  'tab:woning': ['Woning', 'Your own place upstairs. Furniture is not just pretty, bro: every piece gives a little perk.'],
  'tab:bank': ['My Wilders', 'Your money, your <b>rank</b> and your property. Rank comes from reputation: clients paying, raids, Klusbord jobs, and at half rate the Groothandel and Potjes. Higher rank, better gear and better parts.'],
  mission: ['First raid', '<b>Mouse</b> aims, <b>click</b> or <b>F</b> attacks. <b>1 2 3</b> weapons, <b>R</b> reload, <b>E</b> grab and throw, or from behind an unaware one a quiet takedown. Stay out of the faint cones on the floor. Three hits and you\'re down: <b>Backspace</b> tries again. Clear the floor and the joint is yours.'], // the takedown too: the tour teaches E for it (playtest 2026-12-14 s1 #5)
  shield: ['Tray shields', 'Bro, see the guy with the <b>copper tray</b>? It stops bullets from the front, until it buckles. He turns slow: <b>walk round him</b> and shoot his side or back. Or a <b>grenade</b>, or the Maboota: one hit and he reels, two and the tray goes flying.'], // gameplay audit R10
  remix: ['Remix raid', 'A joint you already own, but tonight it\'s different: other rules, other score. Stash jobs on the Klusbord pay for these.'],
  heist: ['Nachtklus', 'Stay out of the light and the sight cones. Walking is quiet, <b>Shift</b> is loud, shots are very loud. <b>N</b> for night vision if you have it. Full bag? Back to the van.'],
  siege: ['Spice war', 'They\'re coming for the warehouse. Wave after wave through the doors: the bigger your name and crew, the more come. Keep them away from the Naknikim under the tables. A barricade and an oil drum help.'],
  drive: ['Driving', 'You drive it yourself now, bro. <b>W</b> gas, <b>S</b> brake and reverse, <b>A D</b> steer, <b>H</b> horn. The roads are the ones on the map: from the end of the kade an 80 road takes you up to the <b>A10</b>, the ring goes round the whole city both ways, and every afrit has its own 80 road into its district. Follow the yellow light, read the blue signs, mind the traffic. <b>M</b> opens the map: which afrit goes where. A wrong afrit is no drama: over the viaduct and back on. The bar top left is the van.'],
  day: ['Plan your day', 'One day, one plan, bro. A <b>raid</b> takes the whole day, and only if you have not worked yet; the van is out, so my courier does the round that night and keeps his cut. <b>Racking pallets</b> and <b>deliveries</b> (one van run, Klusbord orders) fit together in one day, and the van run gets you a sales visit: one buyer pays more. Done? <b>Sleep</b> in your bed or hit <b>Dag afsluiten</b> on the PC. A day with nothing done is a <b>rest day</b>: one every three days. The plan for today is under your objective.'],
  'tab:krant': ['Krant voor het Kaasvolk', 'The paper, bro. Every morning: what you did yesterday (yes, they write about you), the <b>weather</b> and the forecast, and the <b>Snackbarbarometer</b>: Friday, Saturday, sun and holidays mean bigger orders, Monday and rain mean smaller. Storm or snow? The truck comes a day late, so order early.'],
  buurt: ['Buurtkaart', 'Every shop on the block, cuz. Click one: who runs it, if it is open today, and its ad. <b>Set route</b> and follow the yellow light. The posters on the green plakzuilen by the canal are ads for the same places.'],
  weer: ['Weather', 'Look outside, cuz. The weather changes every day: rain and storms keep people home (smaller orders), sun fills the terraces, frost and snow make the Oofmobiel slide. The forecast is in <b>Krant voor het Kaasvolk</b> on the PC, or on the mat at home.'],
  order: ['Ordered', 'Nothing arrives the same day, bro. Spice comes on the morning <b>two days</b> later. Plan ahead: order before the shelves run empty.'],
  phone: ['Phone', 'Your phone is ringing, bro. Press <b>T</b> to answer. Hakan wants kipkraud: say yes and I bring it tomorrow, if there\'s Kip Shoarma in stock.'],
  razim: ['Razim', 'That\'s Razim, bro. He wants shoarma. He always wants shoarma. His texts are under <b>Razim</b> in the Shmokia (<b>T</b>). Reply or don\'t, he texts again anyway.'],
  henk: ['Henk Cijfer', 'Henk, bro. Your bookkeeper, with a Porsjee. He is in the Shmokia now: call him for tomorrow&#39;s prices. Before the tax inspector comes, go to his office on the kade and let him <b>do your books</b>: the fine on cash drops to a fifth.'],
  mcwey: ['McWey', 'McWey, bro. Account manager at Kaapra, drives the same matte-grey Kaapra Formaggio everywhere, talks about his manager Erik and a hundred colleagues you have never met, and scrolls Kaasplaats for cars and Kaaslex watches he cannot afford. Tap a <b>link</b> and tell him what you think: nice, sensible or blunt, your call. And no, he never comes to you. You go to him.'],
  razimVisit: ['Razim, in person', 'Bro, he just shows up. Buy him a broodje and he goes home happy. Say you\'re working and he follows you around all day. I\'m only telling you.'],
  maboota: ['Put it away, bro', 'Somebody saw your stick and called the cops. On the street the <b>Maboota</b> stays holstered (<b>1</b>). Take it out on a mission, not in front of tourists. Hit somebody out here and they call for sure.'],
  wijkagent: ['Wijkagent', "That's Bakker, the wijkagent. First two times it's just a chat, bro. After that it's fines, and if you lie they search the warehouse and take spice. And the gangs hear about it."],
  shmokia: ['Shmokia', 'Your phone. Call people, trade a bit. <b>T</b> opens and closes it.'],
  haggle: ['Haggling', 'They want a deal. Offer, counter, walk away. Push too hard and they leave. Be too soft and you lose money.'],
  crew: ['Your Naknikim', 'Each Naknik has a name, a mood and three stats: <b>Mengen</b> (fewer mistakes), <b>Tempo</b> (kilos a day) and <b>Werkethiek</b> (how long before he naps). Send one on an <b>errand</b> (they skip mixing that day) or give a <b>day off</b> when they are tired. Watch them work the line: vaten from the pallets into the mixer, blend into blue bags. <b>Lift a vat</b> or <b>fill a bag</b> yourself and the batch of tonight grows.'],
  potjesgoal: ['Pa\'s dream: Eddy\'s Potjes', 'Cuz, the Lampas are done and the Wilders keep coming. You know what Pa always wanted? <b>His kruiden in jars, in the supermarket.</b> A gram in a jar pays two, three times a gram in a blue bag. You need <b>De Overkapping</b> and a <b>Potjeslijn</b> in De Loods, a Kruidenbaron name for the inkopers, then a listing fee per chain. Save for it, bro: the <b>Wegwijzer</b> on the PC says what\'s next.'],
  bills: ['Weekrekeningen', 'Bro, a real business pays bills. Every <b>Maandag</b> the gemeente wants erfpacht for the loods, the Naknikim want their pay, every joint you hold costs a lookout and every kilo you mix costs bags and stukloon, and the Oofmobiel drinks diesel. Pa paid week one. Check <b>Rekeningen</b> on the PC so Maandag is no surprise.'],
  aanmaning: ['Aanmaning', 'Bro, the bills bounced. No drama, they wait on the PC, but the Naknikim are sulking and next Maandag the gemeente adds 10%. Sell some spice and pay it in <b>Rekeningen</b>.'],
  wear: ['Slijtage', 'Bro, hear that knock? Every drive wears the Oofmobiel, and crashes wear it fast. Past 60% it rattles and loses speed. Mo fixes it, cheaper with van insurance.'],
  clamp: ['Wheel clamp', 'Parked like a tourist, bro. The parking office wants the fine <i>and</i> your open tickets. Mo cuts it off cheaper, but the tickets stay open.'],
  parking: ['Paid parking', 'Bro, that bay is <b>betaald parkeren</b>. The meter is cheap but it\'s right in front of their window. The app (<b>B</b>) costs a bit more. Skip it and the scan car writes you a ticket. Two open tickets and they clamp the van.'],
  parkstreet: ['Betaald parkeren', 'Bro, those white lines cost money: <b>a few Wilders an hour</b>, nine to midnight. Press <b>B</b> when you get out and the app pays by itself until you drive off. Forget it, or park like a tourist, and the <b>scanauto</b> writes you a ticket. The lot behind the warehouse is free.'],
  scanauto: ['De scanauto', 'See that little white car with the cameras? It scans every plate in the street. It drives slow, so you still have time to pay. And if it already got you... I heard the driver scares easy, and loket 9 sometimes <b>takes a fine back</b>. Not in front of the kids, bro.'],
  boa: ['BOA', 'That is not police, bro. That is a <b>BOA</b>. He writes fines and he watches a lot of films. Pay him, talk to him, or run: he gets a stitch after five seconds. Don\'t hit him, then the <b>real</b> police come.'],
  inspector: ['Tax inspector', 'Van der Belasting. Pay, bribe, or offer him garlic sauce. A hidden compartment in the van keeps cash out of his sight.'],
};
const NOW = ['drive', 'dispute']; // about what Eddy is doing this minute: it goes before a tip already on screen (the dispute card is on the Dagrapport now, the Weather tip can wait)
const STEP_KEYS = ['start', 'step:list', 'step:sell', 'step:hire', 'step:russian', 'step:free'];

// the same tips with the touch buttons (touchWords handles the simple key names; these say it differently)
const TOUCH_TIPS = {
  mission: "Your <b>right thumb</b> aims, push it past the ring to shoot. <b>WISSEL</b> weapons, <b>RELOAD</b>, <b>ACTIE</b> grab and throw (from behind an unaware one: a quiet takedown), <b>GRANAAT</b> held down (drag off it to aim) and let go. Three hits and you're down: <b>OPNIEUW</b> tries again. Clear the floor and the joint is yours.",
  heist: 'Stay out of the light and the sight cones. Walking is quiet, <b>SPRINT</b> is loud, shots are very loud. <b>NACHTZICHT</b> for night vision if you have it. Full bag? Back to the van.',
  drive: 'You drive it yourself now, bro. <b>GAS</b> drives, <b>REM</b> brakes and backs up, slide your thumb on the bar to steer, <b>CLAXON</b> honks. The roads are the ones on the map: an 80 road from the end of the kade up to the <b>A10</b>, the ring round the city both ways, and an 80 road from every afrit into its district. Follow the yellow light and the blue signs; <b>KAART</b> shows which afrit goes where. A wrong afrit is no drama: over the viaduct and back on.',
  phone: "Your phone is ringing, bro. <b>Tap the phone</b> to answer. Hakan wants kipkraud: say yes and I bring it tomorrow, if there's Kip Shoarma in stock.",
  shield: 'Bro, see the guy with the <b>copper tray</b>? It stops bullets from the front, until it buckles. He turns slow: <b>walk round him</b> and shoot his side or back. Or a <b>GRANAAT</b>, or <b>SLAAN</b> with the Maboota: one hit and he reels, two and the tray goes flying.',
  shmokia: 'Your phone. Call people, trade a bit. The <b>SHMOKIA</b> button opens it, <b>C</b> goes back and closes it.',
};
export function createTips(d) {
  const { state, beep } = d;
  const T = () => (state.tips && typeof state.tips === 'object' ? state.tips : (state.tips = { told: {}, off: false }));
  const queue = []; let el = null, cur = null, life = 0;
  function build() {
    el = document.createElement('div'); el.id = 'shookitip';
    // Shooki: black tee, worn denim apron, stubble, the grin (cartoon of Tristan's photo, assets/face_shooki_sq.jpg)
    el.innerHTML = '<div class="st-av"><img src="./assets/face_shooki_sq.jpg" alt="Shooki"></div><div class="st-body"><div class="st-from">Shooki <span>· tip</span></div><div class="st-title"></div><div class="st-text"></div><div class="st-btns"><button class="st-ok">Tamam bro <small>[H]</small></button><button class="st-off">no more tips</button></div></div>';
    const css = document.createElement('style');
    css.textContent = `#shookitip{position:fixed;left:16px;bottom:44px;z-index:61;display:none;gap:12px;align-items:flex-start;width:min(430px,calc(100vw - 32px));padding:12px 14px;background:rgba(40,24,14,.95);border:2px solid #e8a33d;border-radius:14px 14px 14px 4px;box-shadow:0 6px 24px rgba(0,0,0,.45);color:#f3e6c8;font:400 14px/1.4 Rubik,Arial,sans-serif;animation:stIn .25s ease-out}
#shookitip .st-av img{width:56px;height:56px;border-radius:50%;object-fit:cover;background:#b8642a;border:2px solid #e8a33d;display:block}
#shookitip .st-from{font-weight:700;color:#e8a33d;font-size:12px;letter-spacing:.04em;text-transform:uppercase}#shookitip .st-from span{color:#c8a47a;font-weight:400}
#shookitip .st-title{font:700 16px Rubik,Arial,sans-serif;color:#ffd36b;margin:2px 0 3px}#shookitip b{color:#fff}
#shookitip .st-btns{margin-top:8px;display:flex;gap:10px;align-items:center}
#shookitip .st-ok{font:700 13px Rubik,Arial;padding:5px 12px;border-radius:8px;border:2px solid #e8a33d;background:#a8431e;color:#fff;cursor:pointer}#shookitip .st-ok small{opacity:.7}
#shookitip .st-off{font:400 12px Rubik,Arial;background:none;border:none;color:#c8a47a;text-decoration:underline;cursor:pointer}
body.touch #shookitip .st-ok,body.touch #shookitip .st-off{min-height:44px} /* 44 px on touch (playtest U7) */
@keyframes stIn{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}`;
    document.head.appendChild(css); document.body.appendChild(el);
    el.querySelector('.st-ok').onclick = (e) => { e.stopPropagation(); close(); };
    el.querySelector('.st-off').onclick = (e) => { e.stopPropagation(); T().off = true; queue.length = 0; close(); if (d.save) d.save(); };
    el.addEventListener('click', (e) => e.stopPropagation());
    addEventListener('keydown', (e) => { if (cur && !away && e.code === 'KeyH' && !e.repeat) close(); });
  }
  function next() {
    if (cur || !queue.length || (d.busy && d.busy()) || (d.away && d.away())) return; // Shooki's guide card is up: wait for it
    const qi = d.hold ? queue.findIndex((x) => !d.hold(x)) : 0; if (qi < 0) return; // a raid is on: only its own tips now, the rest wait
    const k = queue.splice(qi, 1)[0], t = TIPS[k]; if (!t || stale(k)) return next(); // a Chapter 0 step the player already left
    if (!el) build();
    cur = k; life = 9 + t[1].replace(/<[^>]+>/g, '').length / 14; // reading time
    el.classList.toggle('st-fight', k === 'mission' || k === 'shield'); // the raid's controls stay up through fight focus (gameplay audit G4; js/fightfocus.js)
    el.querySelector('.st-title').textContent = t[0]; words();
    { const k2 = el.querySelector('.st-ok small'); if (k2) k2.textContent = document.body.classList.contains('riding') ? '' : document.body.classList.contains('pad') ? '[Y]' : '[H]'; } el.style.bottom = bottomNow() + 'px'; el.style.display = 'flex'; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    if (beep) { beep(1180, 0.05, 'square', 0.03); setTimeout(() => beep(1480, 0.06, 'square', 0.03), 90); }
  }
  const words = () => { if (!el || !cur || !TIPS[cur]) return; let s = (isTouchUI() && TOUCH_TIPS[cur]) || TIPS[cur][1]; if (d.noKrant && d.noKrant()) s = s.replace(/ The forecast is in <b>Krant[^.]*\./, ''); el.querySelector('.st-text').innerHTML = touchWords(s); const k2 = el.querySelector('.st-ok small'); if (k2) k2.textContent = document.body.classList.contains('riding') ? '' : document.body.classList.contains('pad') ? '[Y]' : '[H]'; }; // the key on OK follows the device too: a tip up before the pad was used kept [H] (controller pass) // no pointer to a Krant the Wegwijzer calls "not open yet" (playtest 2026-12-14 s1 #8)
  onInputMode(words); // a tip drawn while a key was the last input kept "Shift is loud ... N" after the next tap (playtest 2026-12-14 s2 #6)
  // on a PC in a raid the hearts / weapons box sits bottom left, where the card goes: the card stands on top of it (T3 via the lead)
  function bottomNow() { const b = cardBottom(), h = document.getElementById('nvHud'); if (document.body.classList.contains('touch') || !h || !h.getClientRects().length) return b; const r = h.getBoundingClientRect(); return r.width && r.left < 16 + el.offsetWidth && r.top > innerHeight / 2 ? Math.max(b, Math.round(innerHeight - r.top + 8)) : b; }
  const stale = (k) => k.startsWith('step:') && state.step !== k.slice(5);
  function close() { if (!el) return; el.style.display = 'none'; cur = null; away = false; setTimeout(next, 350); }
  // show a topic's tip the first time it comes up
  function show(k) {
    const t = T(); if (t.off || !TIPS[k] || t.told[k]) return false;
    if (d.held && d.held(k)) { t.told[k] = true; return false; } // Shooki's guide card is explaining this right now
    t.told[k] = true; if (d.save) d.save();
    queue.unshift(k); // what's on screen now goes first
    if (cur && !stale(cur) && NOW.includes(k) && !NOW.includes(cur)) { queue.splice(1, 0, cur); close(); return true; } // the drive is on now: the Weather tip held its slot for the whole first trip and Driving came on arrival (playtest 2026-12-14 s4 D1); the pushed one comes back after
    if (cur && stale(cur)) close(); else next();
    return true;
  }
  // the Kaasdows Help menu: show a topic's tip again on request, even if it was seen or tips are off
  function again(k) { if (!TIPS[k]) return false; queue.unshift(k); if (cur) close(); else next(); return true; }
  // fades by itself; while a dialogue or choice is up the card steps aside and its reading time waits (it used to run out
  // behind the dialogue box, so a tip that popped up mid-conversation was gone before anyone could read it)
  let away = false;
  let raidOn = false; // the raid's controls go when the raid is over: "First raid" was still up at home (playtest 2026-12-25)
  function update(dt) {
    const inR = !!(d.inRaid && d.inRaid()); if (raidOn && !inR && (cur === 'mission' || cur === 'shield')) { raidOn = false; away = false; close(); return; } raidOn = inR;
    if (cur && d.away && (d.away() || (d.hold && d.hold(cur)))) { if (!away) { away = true; el.style.display = 'none'; } return; }
    if (away) { away = false; if (cur) { el.style.display = 'flex'; el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } }
    if (cur) { const bt = bottomNow() + 'px'; if (el.style.bottom !== bt) el.style.bottom = bt; } // the raid HUD comes and goes under it
    if (cur && (life -= dt) <= 0) close(); else if (!cur && queue.length) next();
  }
  // a save from before the tips: anything already past Chapter 0 doesn't need the Chapter 0 ones
  function migrate(saved) { state.tips = saved && typeof saved === 'object' ? { told: { ...(saved.told || {}) }, off: !!saved.off } : { told: {}, off: false }; if (state.step === 'free') for (const k of STEP_KEYS) state.tips.told[k] = true; }
  function reset() { state.tips = { told: {}, off: false }; }
  const showing = () => cur;
  return { show, again, update, migrate, reset, showing, close, TIPS };
}
