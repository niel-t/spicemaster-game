import { K, M } from './schaal.js'; // (2026-12-06) bulk trade: kilos x K, fixed money x M
// The people of Kipkruidenkwartier who give Eddy Jr. ideas for the spice war.
// Each one turns up when the story is ready for them, talks in their own voice and writes an idea into the
// Ideeënboek (js/economy.js IDEAS), which unlocks or improves an economy system. Original parody characters,
// built on the same character engine as the rest of the cast (makePerson in main.js).

export function initNpcs(d) {
  const { tutorial, THREE, scene, makePerson, addInteract, dialogue, choice, toast, state, econ, player, addMoney, animate, solid, owns, mission, sit } = d;
  const rank = () => econ.rank().i; // story-gated (T1 A3)
  const met = (id) => !!(state.npcs && state.npcs[id]);
  const meet = (id) => { state.npcs = state.npcs && typeof state.npcs === 'object' ? state.npcs : {}; state.npcs[id] = true; };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const name = (id) => econ.INGREDIENTS.find((g) => g.id === id).name;
  const B = () => econ.ensure().blends;

  const SHOOKI_LOODS = [-12.4, -20.42, 0], SHOOKI_VAN = [6.4, -8.9, 0.35], SHOOKI_DOOR = [9.7, -5.6, 0]; // in his chair in the kantoor, facing the room (2026-12-06; was by the east wall of the loods) / in front of his Kangoo / waiting outside the shutter, east of his Kangoo (2026-11-30: clear of both vans' way out)
  // Shooki's errands: he stays a while at one spot, and only when he has got there and lingered does he head for the other.
  // (This used to flip on the wall clock every 26 s: a slow frame rate or a dialogue paused his walk, the clock flipped back,
  // and he vanished mid-pavement and popped up at the other end.)
  const errand = { van: false, wait: 18 };
  // the warehouse (WH in main.js), the street in front of it, and the private lot where the Kangoo stands
  const zone = (p) => (p[0] > -14 && p[0] < 1 && p[1] < -7 && p[1] > -21 ? 0 : p[0] > 1.6 && p[1] < -6.3 ? 2 : 1);
  const LEGS = [[[-4.75, -8.4], [-4.75, -6.0]], [[5.2, -6.0]]]; // warehouse <-> street through the door (the middle of the shutter, and the steel door once De Hal stands), street <-> lot along the pavement
  // the kantoor (main.js OFFICE): in through its door, round the visitor chairs and behind his desk; from the door to the
  // street door past the Kruidenmolen's corner and clear of the old junk
  const inOffice = (p) => p[0] < -7.4 && p[1] < -17.0 && p[1] > -21;
  const OFFICE_WAY = [[-7.6, -10.2], [-8.85, -16.2], [-8.85, -17.6], [-11.15, -18.3], [-11.15, -20.42]]; // from the street door's side inwards
  // the coffee: a mug in his right hand while he sits, on the desk while he is away
  const mug = new THREE.Group(); { const wm = new THREE.MeshLambertMaterial({ color: 0xf4f2ec });
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.1, 10), wm); mug.add(cup);
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 5, 8), wm); ear.position.set(0.05, 0, 0); mug.add(ear);
    const cof = new THREE.Mesh(new THREE.CircleGeometry(0.04, 10), new THREE.MeshLambertMaterial({ color: 0x3a2014 })); cof.rotation.x = -Math.PI / 2; cof.position.y = 0.045; mug.add(cof); }
  const MUG_DESK = [-12.0, 0.825, -19.85];
  mug.position.set(...MUG_DESK); scene.add(mug);
  const X = [1, 0, 0], Y = [0, 1, 0];
  // the sip loop: hold the mug in front of his belly, now and then bring it up and drink (with a little tilt of the head)
  const SIP_REST = { lo: 0.62, ax: -0.5, ay: 0.28, el: 1.5 }, SIP_UP = { lo: 0.95, ax: -0.75, ay: 0.7, el: 2.35 };
  function coffeePose(c) {
    return (R, rot, lower, hinge) => {
      const k = c.sipK || 0, P = (f) => SIP_REST[f] + (SIP_UP[f] - SIP_REST[f]) * k;
      delete R.uarmR; delete R.farmR; delete R.handR;
      lower(-1, P('lo')); rot('uarmR', X, P('ax')); rot('uarmR', Y, P('ay')); rot('farmR', hinge(-1), P('el'));
      if (k > 0.6) rot('head', X, -0.22 * (k - 0.6) / 0.4);
    };
  }
  function seat(c, on) {
    const p = c.p, u = p.userData; c.sat = on;
    if (on) { sit(p); p.rotation.y = c.spot[2]; mug.position.set(0, -0.66, 0.08); mug.rotation.set(0, 0, 0); u.arms[0].add(mug); c.sipT = 2 + Math.random() * 4; c.sipK = 0; if (u.ps2) u.ps2.extra = coffeePose(c); }
    else { u.seated = false; u.body.position.y = 0; u.legs.forEach((l) => { l.rotation.x = 0; }); scene.add(mug); mug.position.set(...MUG_DESK); mug.rotation.set(0, 0, 0); if (u.ps2 && u.ps2.extra) u.ps2.extra = null; }
  }
  function sipTick(c, dt) { // ~9 s round: rest 5-8 s, 0.7 s up, 1.3 s drinking, 0.7 s down
    c.sipT -= dt; const t = c.sipT;
    if (t > 0) c.sipK = Math.max(0, c.sipK - dt * 1.4);
    else if (t > -0.7) c.sipK = Math.min(1, -t / 0.7);
    else if (t > -2.0) c.sipK = 1;
    else if (t > -2.7) c.sipK = 1 - (-t - 2.0) / 0.7;
    else { c.sipK = 0; c.sipT = 5 + Math.random() * 3; }
  }
  const CAST = [
    { // Shooki: the cousin (Game Bible idea, Drive 06_Shooki)
      id: 'shooki', who: 'Shooki', label: 'Talk to cousin Shooki',
      look: { denim: true, front: '#1e1f24a', shirt: 0x1e1f24, apron: 0x4a5e76, pants: 0x34343a, head: { skin: 0xc8946c, hair: '#2a2420', brow: '#1a1410', bald: true, hairLine: 64, mouth: 'laugh', iris: '#3a2a1a', beard: '#3a3430' }, belly: 0.3, skin: 0xc8946c }, // black tee, worn denim apron, stubble (assets/face_shooki.jpg)
      // once the district is Eddy's he runs errands: a while by his Kangoo, a while in the loods, walking between the two
      pos: () => (state.district1 && met('shooki') ? (errand.van ? SHOOKI_VAN : SHOOKI_LOODS) : met('shooki') ? SHOOKI_LOODS : SHOOKI_DOOR),
      tick(dt) { // runs while he is on screen: count down only while he stands still and nobody is talking to him
        if (!state.district1 || !met('shooki') || this.path || state.inDialogue) return;
        if ((errand.wait -= dt) <= 0) { errand.van = !errand.van; errand.wait = 20 + Math.random() * 14; }
      },
      route: (from, to) => { // every move is walked: out of the kantoor, through the door, along the pavement, into the parking
        const a = zone(from), b = zone(to), way = [];
        if (inOffice(from) && !inOffice(to)) way.push(...OFFICE_WAY.slice(0, -1).reverse()); // out of the kantoor first
        if (a < b) for (let k = a; k < b; k++) way.push(...LEGS[k]);
        else for (let k = a - 1; k >= b; k--) way.push(...LEGS[k].slice().reverse());
        if (inOffice(to) && !inOffice(from)) way.push(...OFFICE_WAY);
        return [...way, to];
      },
      desk: (spot) => inOffice(spot), // sits down with his coffee when he gets here
      show: () => met('shooki') || owns('spekbuurt') || (state.step === 'free' && tutorial && (tutorial.at('shooki') || !tutorial.active())), // a skipped tour still leaves him outside the shutter
      news: () => !met('shooki') || (owns('spekbuurt') && !econ.has('koerier')) || (!!state.district1 && !state.npcs.kangoo),
      talk() {
        if (!met('shooki') && tutorial && tutorial.at('shooki')) { meet('shooki'); return tutorial.shooki(() => d.save()); } // the tour starts here
        const tip = tutorial && tutorial.shookiTip(); if (tip) return dialogue([['Shooki', tip]]);
        if (d.debrief && d.debrief('shooki')) return; // he saw Eddy with the protesters (js/activists.js)
        if (met('shooki') && state.district1 && !state.npcs.kangoo) { // the first talk after the district falls: his new van
          state.npcs.kangoo = true;
          return dialogue([
            ['Shooki', 'Bro. BRO. Look outside. Next to your Oofmobiel.'],
            ['Eddy Jr.', 'Is that... a Renault Kangoo?'],
            ['Shooki', 'Renault Kangoo, diesel, two hundred eighty thousand kilometres, one owner. Well. Four owners. Now five.'],
            ['Shooki', 'The whole Kipkruidenkwartier is yours now, so your cousin needs a real company van. "Shooki Koerier, 24/7, familieprijs." I did the letters myself.'],
            ['Eddy Jr.', 'The K is backwards.'],
            ['Shooki', 'That is branding, bro. Hakan\'s kipkraud, the joints, the Klusbord jobs: Shooki delivers. Where Shooki is, the Kangoo is.'],
          ], () => { if (!econ.has('koerier')) econ.learn('koerier'); d.save(); });
        }
        if (met('shooki') && !econ.has('koerier') && owns('spekbuurt')) return dialogue([['Shooki', 'Bro! Spekbuurt! Respect. Now I run errands for you: pick-ups, drop-offs, whatever. Family price.'], ['Shooki', 'Every day I put one extra job on your Klusbord. You do the job, I take a little kebab. Deal? Deal.']], () => { econ.learn('koerier'); d.save(); });
        if (!met('shooki') && !owns('spekbuurt')) { // the tour was skipped before he was met: he says hello anyway
          meet('shooki');
          return dialogue([
            ['Shooki', 'Cousin! Eddy! Tante Gerda said you took over the warehouse. Respect, bro.'],
            ['Eddy Jr.', 'Shooki? Last time I saw you, you were selling ringtones.'],
            ['Shooki', 'Ringtones were the future, bro. Now spice is the future. You know the trade already, I see it in your eyes. Tired eyes. Trader eyes.'],
            ['Shooki', 'Take a joint from the Lampas and I come work for you. Family price. Until then I hang around the loods, eat your stroopwafels.'],
          ], () => d.save());
        }
        if (!met('shooki')) {
          meet('shooki');
          return dialogue([
            ['Shooki', 'Cousin! Eddy! I heard you took Spekbuurt. Respect, bro.'],
            ['Eddy Jr.', 'Shooki? Last time I saw you, you were selling ringtones.'],
            ['Shooki', 'Ringtones were the future, bro. Now spice is the future. I run errands for you: pick-ups, drop-offs, whatever. Family price.'],
            ['Shooki', 'Every day I put one extra job on your Klusbord. You do the job, I take a little kebab. Deal? Deal.'],
          ], () => { econ.learn('koerier'); d.save(); });
        }
        dialogue([['Shooki', rnd(['Bro, check the Klusbord. I found you something.', 'My second phone is for business. The first one is also for business.', 'Tante Gerda says hi. She says eat something.', 'I told the Lampas I am your cousin. They laughed. Then they stopped laughing.'])]]);
      },
    },
    // Henk Cijfer (Drive 03_Accountant) moved off the street into his own office on the kade: js/henk.js
    { // Slager Bram: the loyal butcher (Game Bible: loyal butcher perks)
      id: 'bram', who: 'Slager Bram', label: 'Talk to Slager Bram',
      look: { front: '#f2efe6a', shirt: 0xf2efe6, pants: 0x3a3a40, rolled: true, stache: true, head: { skin: 0xf0b898, bald: true, brow: '#8a5a3a', mouth: 'smile', iris: '#3a2a1a' }, belly: 1.4, scale: 1.12, skin: 0xf0b898 },
      pos: () => [5.6, 10.6, Math.PI],
      show: () => !!state.table,
      news: () => !met('bram') || (!econ.has('vasteklant') && (B().lams || { kg: 0 }).kg >= 10),
      talk() {
        if (econ.has('vasteklant')) return dialogue([['Slager Bram', `Trust ${econ.trustOf('bram')}. ${econ.trustOf('bram') >= 70 ? 'My Bio man gives you a price now. Tell him Bram sent you.' : 'Keep the spice coming and my Bio man will give you a price.'}`]]);
        const L = B().lams;
        if (L && L.kg >= 10) {
          if (L.q < 2.5) return dialogue([['Slager Bram', '*sniffs* ... Flour. Lampas flour. Three stars, jongen, or don\'t come back.']]);
          L.kg -= 10; if (L.kg <= 0) delete B().lams; meet('bram');
          return dialogue([
            ['Slager Bram', '*sniffs* ... *sniffs again* ... THIS. This is the smell of 1989.'],
            ['Slager Bram', 'From now on you supply my shop. Ten kilo a day. Keep me happy and my Bio supplier gives you a price.'],
          ], () => { econ.learn('vasteklant'); d.save(); });
        }
        meet('bram');
        dialogue([
          ['Slager Bram', 'You\'re Eddy\'s boy? Your father\'s lamb spice made grown men cry. My men cried. I cried.'],
          ['Slager Bram', 'Bring me 100 kg of Lams Shoarma. Three stars, no Lampas flour. Then we talk business.'],
        ]);
      },
    },
    { // Ome Joop: Freddy Sr.'s old grinder, keeper of the notebook (Game Bible: Freddy Sr.'s notebook)
      id: 'joop', who: 'Ome Joop', label: 'Talk to Ome Joop', seated: true,
      look: { front: '#6a5040', shirt: 0x6a5040, pants: 0x4a4038, ballcap: 0x5a4a3a, head: { skin: 0xf0c8a8, hair: '#d8d4cc', brow: '#c8c4bc', hairLine: 80, mouth: 'smile', glasses: true, iris: '#4a6a8a' }, belly: 0.6, skin: 0xf0c8a8 },
      pos: () => [-6, 11.9, Math.PI],
      show: () => ['russian', 'free'].includes(state.step),
      page() { const u = econ.ensure().unl || {}; if (!econ.has('recept1')) return u.a1half ? 'recept1' : null; if (!econ.has('recept2')) return u.a3half ? 'recept2' : null; /* the recipe pages come with the story milestones (economy.js MILESTONES) */ if (!econ.has('gouden1')) return rank() >= 3 ? 'gouden1' : null; return null; },
      news() { return !met('joop') || !!this.page(); },
      talk() {
        if (!met('joop')) {
          meet('joop');
          return dialogue([
            ['Ome Joop', 'Eh? Speak up, my hearing aid is whistling. ... Eddy? Little Eddy\'s boy?'],
            ['Ome Joop', 'I ground spice for your father for forty years. Before the machines. Before the Lampas.'],
            ['Ome Joop', 'He left his notebook with me. Pages for the right man. Make a name for yourself, then come back.'],
            ...(tutorial && tutorial.at('joop') ? [['Eddy Jr.', 'A name? How?'], ['Ome Joop', 'Sell good spice. Take joints. Do the jobs on that Klusbord. Kaasland talks, and every Wilder you earn the honest way is reputation. Your rank is on the PC, under My Wilders.'], ['Ome Joop', 'Hulpje first. Then Mengmeester, Kruidenhandelaar, Kruidenbaron. Each rank, people trust you with more. Come back a Mengmeester, or with the whole Kipkruidenkwartier, and you get page one.']] : []),
          ], () => { if (tutorial) tutorial.metJoop(); d.save(); });
        }
        if (tutorial && tutorial.at('joop')) return dialogue([['Ome Joop', 'Shooki sent you? Good boy, Shooki. Listen: sell good spice, take joints, do the jobs on that Klusbord. Every honest Wilder is reputation. Your rank is on the PC, under My Wilders.'], ['Ome Joop', 'Hulpje first. Then Mengmeester, Kruidenhandelaar, Kruidenbaron. Come back a Mengmeester, or with the whole Kipkruidenkwartier, and you get page one of the notebook.']], () => { tutorial.metJoop(); d.save(); });
        const pg = this.page();
        const T = {
          recept1: [['Ome Joop', 'They say the Kipkruidenkwartier listens to you now. Hm. Here, page one. Slagerskruiden. The butchers will love you.']],
          recept2: [['Ome Joop', 'Kruidenhandelaar, they call you. Your father was one too. Page two: Shoarma Speciaal. Don\'t be stingy with the kardemom.']],
          gouden1: [['Ome Joop', 'Kruidenbaron. Then it is time.'], ['Ome Joop', 'The last page. De Gouden Mix. Your father never finished it. Read it slowly. Then go to the docks.']],
        };
        if (pg) return dialogue(T[pg], () => { econ.learn(pg); d.save(); });
        const need = !econ.has('recept1') ? 'you are halfway through the Lampas' : !econ.has('recept2') ? 'you are halfway through the docks' : !econ.has('gouden1') ? 'you are a Kruidenbaron' : null;
        dialogue([['Ome Joop', need ? `Not yet, jongen. Come back when ${need}. The ducks and I are not going anywhere.` : rnd(['The ducks like your father\'s paprika. Don\'t tell anyone.', 'In my day a kilo of saffraan cost a bicycle. Now it costs a car.', 'Go to the docks, boy. That is where the Gouden Mix comes from.'])]]);
      },
    },
    { // Monteur Mo: Dad's machine man
      id: 'mo', who: 'Monteur Mo', label: 'Talk to Monteur Mo',
      look: { front: '#2a4a6a', shirt: 0x2a4a6a, pants: 0x2a4a6a, rolled: true, head: { skin: 0xc89070, hair: '#1a1410', brow: '#14100c', hairLine: 70, mouth: 'smile', iris: '#3a2a1a', beard: '#241c16' }, belly: 0.9, skin: 0xc89070 },
      pos: () => [31.5, -5.6, 0],
      show: () => met('mo') || (econ.feat('werk') && Object.values(econ.ensure().installed || {}).some((a) => a.length)), // 2026-11-29: Mo and his Werkplaats come in Act 3 (Henk's repair table is Act 2)
      news: () => !met('mo'),
      talk() {
        if (!met('mo')) {
          meet('mo');
          return dialogue([
            ['Monteur Mo', 'You sold a grill to that joint? I can smell it from here. Good grill. Your father\'s kind of grill.'],
            ['Monteur Mo', 'Henk patches up broken ones, I hear. Good. But a real man builds his own. Parts from Kaasplaats, a bench, a draaitest. I show you.'],
            ['Monteur Mo', 'Open the Werkplaats on your computer. Build to the spec on the board, and the joints pay double.'],
            ['Monteur Mo', 'No phone. You want me, you come here.'],
          ], () => { econ.learn('opknappen'); d.save(); });
        }
        const e = econ.ensure(), lack = econ.activeClients().find((c) => !(e.installed[c.id] || []).includes('grill'));
        dialogue([['Monteur Mo', lack ? `${lack.name} still has no döner grill. Put one in and they order forty percent more spice.` : rnd(['Every joint has a grill now. Your father would cry.', 'Bring me something broken. I get bored.'])]]);
      },
    },
    { // De Fluisteraar: the rumour man under the bridge
      id: 'fluist', who: 'De Fluisteraar', label: 'Talk to the man under the bridge',
      look: { suit: true, shirt: 0x2a2a28, pants: 0x2a2a28, feltHat: 0x1a1a1a, stache: true, head: { skin: 0xe0b090, hair: '#2a2a2a', brow: '#1a1a1a', slick: true, mouth: 'smile', iris: '#2a2a2a' }, belly: 0.3, skin: 0xe0b090 },
      pos: () => [11.0, 11.4, -Math.PI / 2],
      show: () => met('fluist') || econ.ensure().day >= 5,
      news: () => !met('fluist'),
      talk() {
        const e = econ.ensure();
        const offer = () => {
          if (e.whisperDay === e.day) return dialogue([['De Fluisteraar', `(whispers) Already told you. ${econ.rumour()}.`]]);
          choice('De Fluisteraar', '(whispers) Five hundred Wilders and you hear what happens on the market tomorrow.', ['Pay W 500', 'Not now'], (i) => {
            if (i !== 0) return dialogue([['De Fluisteraar', '(whispers) Your loss.']]);
            if (state.money < 50 * M) return dialogue([['De Fluisteraar', '(whispers) Five hundred. Not four hundred ninety-nine.']]);
            addMoney(-50 * M); e.whisperDay = e.day; d.save();
            dialogue([['De Fluisteraar', `(whispers) ${econ.rumour()}.`]]);
          });
        };
        if (!met('fluist')) {
          meet('fluist');
          return dialogue([
            ['De Fluisteraar', '(whispers) psst... Eddy...'],
            ['Eddy Jr.', 'Why are you whispering? It\'s the middle of the day.'],
            ['De Fluisteraar', '(whispers) The market has ears. I hear what happens tomorrow, before it happens.'],
          ], () => { econ.learn('geruchten'); d.save(); offer(); });
        }
        offer();
      },
    },
    { // Kevin: a fed-up Lampas foot soldier
      id: 'kevin', who: 'Kevin', label: 'Talk to the Lampas on his break',
      look: { lampas: true, front: '#e8862c', shirt: 0xe8862c, pants: 0x2a2a30, ballcap: 0xe8862c, cigarette: true, head: { skin: 0xf4d2bc, hair: '#d8c080', brow: '#a89060', hairLine: 40, mouth: 'smile', iris: '#3a3a3a' }, belly: 0.4, skin: 0xf4d2bc },
      pos: () => [-30.5, -5.4, Math.PI / 2],
      show: () => met('kevin') || econ.ensure().heat.lampas >= 40,
      news: () => !met('kevin'),
      talk() {
        const offer = () => {
          const e = econ.ensure();
          choice('Kevin', `"${econ.kevinTip()}" ${e.kevinBribe ? 'And your next retake is a quiet night, like we said.' : 'W 3.000 and I tell the boys the next job is cancelled. Half of them stay home.'}`, e.kevinBribe ? ['Thanks, Kevin', 'Bye'] : ['Pay W 3.000', 'Not now'], (i) => {
            if (e.kevinBribe || i !== 0) return;
            const m = econ.bribeKevin(); dialogue([['Kevin', m || 'Nice. Your next retake: half the crew stays home. You never saw me.']]);
          });
        };
        if (!met('kevin')) {
          meet('kevin');
          return dialogue([
            ['Kevin', 'Yo. Don\'t hit me. I\'m on my break.'],
            ['Kevin', 'I\'m Lampas, yeah, but the boss pays me in expired frikandellen. I\'m done, bro.'],
            ['Kevin', 'I hear stuff. When they\'re coming for you, I\'ll tell you. Check your Dagrapport, I\'ll leave a note.'],
          ], () => { econ.learn('lampastips'); d.save(); offer(); });
        }
        offer();
      },
    },
  ];

  for (const c of CAST) {
    const p = makePerson({ ...c.look });
    p.visible = false; scene.add(p); c.p = p;
    c.solid = solid(0, 0, 0, 0); c.solid.off = true;
    if (c.seated) { sit(p); const bench = new THREE.Group(); const wood = new THREE.MeshLambertMaterial({ color: 0x6a4428 }), iron = new THREE.MeshLambertMaterial({ color: 0x222222 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.5), wood); seat.position.y = 0.45; bench.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.4, 0.06), wood); back.position.set(0, 0.75, -0.24); bench.add(back);
      for (const x of [-0.8, 0.8]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.45), iron); l.position.set(x, 0.22, 0); bench.add(l); }
      c.bench = bench; scene.add(bench); bench.visible = false; }
    addInteract({ obj: p, pos: () => p.position, r: 2.0, enabled: () => p.visible && !(mission && mission.active), label: () => c.label + (c.news && c.news.call(c) ? '  (!)' : ''), act: () => c.talk() });
  }
  // snap: put the character on its spot (it just appeared). Otherwise a new spot is walked to when the cast member has a route,
  // and an unchanged spot leaves position and facing alone (re-setting the facing twice a second made people near the player keep turning)
  function place(c, snap) {
    const [x, z, r] = c.pos();
    const same = c.spot && Math.hypot(c.spot[0] - x, c.spot[1] - z) < 0.05;
    if (same && !snap) return;
    const from = [c.p.position.x, c.p.position.z], path = !snap && c.route ? c.route(from, [x, z]) : null;
    c.spot = [x, z, r]; c.home = r;
    if (path) { c.path = path.map((w) => [w[0], w[1]]); c.solid.off = true; return; }
    c.path = null; c.p.position.set(x, 0, z); if (snap !== 'arrived') c.p.rotation.y = r; // after a walk the facing eases round below
    Object.assign(c.solid, { minx: x - 0.3, maxx: x + 0.3, minz: z - 0.3, maxz: z + 0.3 });
    if (c.bench) { c.bench.position.set(x, 0, z + 0.05); c.bench.rotation.y = r + Math.PI; }
  }
  let t = 0;
  function update(dt) {
    t -= dt;
    if (t <= 0) { // visibility and spots are cheap to re-check twice a second
      t = 0.5;
      for (const c of CAST) {
        const on = !(mission && mission.active) && c.show();
        if (on) place(c, !c.p.visible);
        c.p.visible = on; c.solid.off = !on || !!c.path; if (c.bench) c.bench.visible = on;
        if (!on && c.sat) seat(c, false); // gone (out with the Kangoo, a mission): his mug waits on the desk
      }
    }
    for (const c of CAST) {
      if (!c.p.visible) continue;
      if (c.tick) c.tick(dt);
      const dx = player.position.x - c.p.position.x, dz = player.position.z - c.p.position.z;
      const sitNow = !!(c.desk && !c.path && c.spot && c.desk(c.spot));
      if (sitNow !== !!c.sat) seat(c, sitNow);
      if (c.sat) { if (!state.inDialogue) sipTick(c, dt); continue; } // in his chair: no turning to face Eddy, no idle sway
      if (c.path && !state.inDialogue) { // walking to a new spot
        const w = c.path[0], mx = w[0] - c.p.position.x, mz = w[1] - c.p.position.z, L = Math.hypot(mx, mz), sp = 1.7;
        if (L < 0.08) { c.path.shift(); if (!c.path.length) { c.path = null; place(c, 'arrived'); } continue; }
        c.p.position.x += mx / L * Math.min(L, sp * dt); c.p.position.z += mz / L * Math.min(L, sp * dt);
        const want = Math.atan2(mx, mz); c.p.rotation.y += Math.atan2(Math.sin(want - c.p.rotation.y), Math.cos(want - c.p.rotation.y)) * Math.min(1, dt * 8);
        animate(c.p, sp, dt);
        continue;
      }
      if (!c.seated) {
        const want = dx * dx + dz * dz < 16 ? Math.atan2(dx, dz) : c.home;
        c.p.rotation.y += Math.atan2(Math.sin(want - c.p.rotation.y), Math.cos(want - c.p.rotation.y)) * Math.min(1, dt * 3);
        animate(c.p, 0, dt);
      }
    }
  }
  return { CAST, update, meet, met, errand };
}
