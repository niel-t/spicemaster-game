// Rondje met Eddy (2027-01-01, "Eddy takes you along and introduces you to the Bazaar"): a guided round through De Bazaar. Eddy walks by himself and
// talks to you, the one behind the glass; the people who run the place introduce themselves, and you ask the questions. Most of them are Muslim, and
// they are who they are here: shoemakers' daughters, a retired steelworker, a goldsmith. The jokes are theirs or about Eddy, never about their faith.
// state.bazaar.rond = { at (next stop), met: { id: 1 }, done, asked }
import { PRAAT } from './bazaarpraat.js';
import { chestText } from './characters.js';

const E = 'Eddy Jr.', LANE = -25.6, LOW = -20.2, FOOD = -37.3, EAT = -53.1;
// at: where the host stands (the town's own metres); counter: somebody js/bazaar.js already has behind a grill; stop: where Eddy stands; via: his way there
export const HOSTS = [
  { id: 'naima', who: 'Naima', shop: 'NIKKIE', at: [51.9, -28.7], stop: [50.4, -27.5], via: [[57.5, -9.5], [57.5, LANE], [50.4, LANE]],
    look: { fem: 1, skin: 0xd0a078, hair: 0x1a1210, hs: 'long', shirt: 0x2a2a32, jacket: 0x2a2a32, pants: 0x2a3a5a, paint: { coat: true, under: [200, 80, 42], fleece: [70, 70, 82], buttons: false } },
    eddy: ['This is Naima. She is not looking at your face, she is looking at your shoes.'], hi: 'Salam aleikum! Forty-two, wide foot, and you walk on the outside. Do not tell me. I know.',
    ask: [['How do you know that?', 'Fifteen years of Saturdays. My mother sold shoes here out of a van, and I did my homework under the table, between the boxes. You learn a lot about people from down there.'], ['Are they real?', 'They are real shoes. What it says on them is a matter of spelling.']] },
  { id: 'bilal', who: 'Bilal', shop: 'ABIBAS', at: [42.9, -28.7], stop: [41.4, -27.5], via: [[50.4, LANE], [41.4, LANE]],
    look: { skin: 0xc8946a, hair: 0x14100c, hs: 'buzz', beard: 0x1a1410, shirt: 0x14499a, pants: 0x1a1a22, shoes: 0xe8e8e8, paint: { tracksuit: true, neck: 'crew' }, badge: chestText('ABIBAS', '#ffffff', 20, 1.24) },
    eddy: ['Bilal. Twenty-three, and the only one in this hall who keeps a receipt.'], hi: 'Salam, welcome! Any friend of Eddy pays cash, please. Eddy himself too.',
    ask: [['Are you here every day?', 'Weekends. From Monday I study accountancy in Haarkaas. In two years I do the books of the whole hall. Then suddenly everybody has a register with money in it.'], ['What do I wear to a wedding here?', 'To my sister\'s henna evening? Anything you like, but come hungry. Two hundred guests, and my aunt counts who ate too little.']] },
  { id: 'mustafa', who: 'Hadj Mustafa', shop: 'STILTERUIMTE', at: [37.2, -28.4], stop: [35.6, -27.3], via: [[41.4, LANE], [35.8, LANE]],
    look: { skin: 0xb88058, hair: 0xd8d4cc, hs: 'buzz', beard: 0xe0dcd4, fluff: 1, hat: 'kufi', hatC: 0xf4f2ec, shirt: 0xe8e0d0, jacket: 0x8a7a62, pants: 0xe8e0d0, robe: 1, glasses: 1, calm: 1 },
    eddy: ['Now we lower our voices a little. This is the prayer room. Shoes off, phones off.', 'Five times a day there is a prayer. Whoever goes in is gone for ten minutes, and a neighbour minds the till.'], hi: 'Wa aleikum salaam. Come, look from the door, you are welcome. I keep the key, and I keep the shoes in pairs. That second one is the real job.',
    ask: [['How long have you been in Beverkaas?', 'I came from Nador in 1971, for two years. To the Hoogovens, on the hot side. Those two years are not quite over yet.'], ['Who minds the till during prayer?', 'Truus, mostly. On a Friday afternoon she runs three registers at once. And at Christmas we fry for her. Nobody ever wrote it down. It has never gone wrong.'], ['What is Ramadan like here?', 'All day you smell the food, and you wait. So you learn what hungry is. Then the sun goes down, and every table in the hall is full within a minute. Everybody gets dates, also who did not fast. Especially Eddy.']] },
  { id: 'leyla', who: 'Leyla', shop: 'GUCCHEESE', at: [73.9, -28.7], stop: [72.4, -27.5], via: [[35.8, LANE], [72.4, LANE]],
    look: { fem: 1, skin: 0xe0b48e, hair: 0x2a1a10, hs: 'long', hat: 'wrap', hatC: 0x1f7a6a, shirt: 0xf2e8d2, jacket: 0x1f5a4a, pants: 0x2a2a30, skirt: 0x2a2a30 },
    eddy: ['Leyla. The bags belong to her uncle. Everything that is beautiful belongs to her.'], hi: 'Hoi, selam! Uncle sells the bags. The scarves are mine, and those really do come from a designer. Me.',
    ask: [['You design them yourself?', 'Every single one. At the fashion academy they asked where I get my inspiration. I said: from forty aunts with an opinion.'], ['Do you always wear one?', 'I do, since I was nineteen, because I want to. My sister does not. My mother does, and hers never matches. Three women, three choices, one mirror in the morning. The mirror, that is what we fight about.']] },
  { id: 'khadija', who: 'Khadija', shop: 'KRUIDENBAZAAR', at: [84.5, -21.5], stop: [83, -20.9], via: [[72.4, LANE], [78.75, LANE], [78.75, LOW], [83, LOW]],
    look: { fem: 1, skin: 0xb87a52, hair: 0x1a1210, hs: 'long', hat: 'wrap', hatC: 0xf2e6c4, body: 'stocky', shirt: 0x8a3a2a, jacket: 0x8a3a2a, pants: 0x2a2a30, skirt: 0x5a2a22 },
    eddy: ['Stand up straight. Khadija smells from across the hall whether somebody stretched his spices with flour.', 'I never did that. Twice.'], hi: 'Marhaba. Here, smell. No, not with a face like that. Eyes closed.',
    ask: [['What am I smelling?', 'Ras el hanout. It means: the head of the shop. The best the shop has. There are twenty-seven spices in mine. Eddy always guesses nine.'], ['Is Eddy any good?', 'His father was good. The boy is good too, but that stays between you and me. If he hears it, he raises the price.']] },
  { id: 'fatma', who: 'Fatma', shop: 'EXOTIC LAMP', at: [104.9, -28.7], stop: [103.4, -27.5], via: [[83, LOW], [88.7, LOW], [88.7, LANE], [103.4, LANE]], pass: 'That is Younes, of the Game Paleis. Nineteen, and he finished every game he sells. That is why the boxes are open.',
    look: { fem: 1, skin: 0xe0b48e, hair: 0x8a8a86, hs: 'long', hat: 'wrap', hatC: 0x6a2a5a, glasses: 1, body: 'stocky', shirt: 0xd8c8b0, jacket: 0x5a3a5a, pants: 0x2a2a30 },
    eddy: ['You saw those lamps from the door, and everybody asks which factory. There is no factory. There is Fatma.'], hi: 'Hoş geldiniz, welcome! Look with your eyes, please. The green one is still drying.',
    ask: [['You make them here?', 'In the back. Every piece of glass by hand, three days for one lamp. My grandfather taught me in Konya. Now I teach three girls and a retired bus driver. The bus driver is the best.'], ['Which one would suit Eddy?', 'The one with the crack. The light comes out just the same. Right there, even a little more.']] },
  { id: 'ibrahim', who: 'Ibrahim', shop: 'GOUDSOUK', at: [122.9, -28.7], stop: [121.4, -27.5], via: [[103.4, LANE], [121.4, LANE]], pass: 'Imran, the GSM Dokter. He was an engineer in Lahore. He says a phone is a power station, only smaller and with sauce in it.',
    look: { skin: 0xd0a078, hair: 0x9a9a96, hs: 'slick', stache: 1, glasses: 1, body: 'stocky', shirt: 0x1a3a30, jacket: 0x1a3a30, pants: 0x1a1a22, calm: 1, paint: { coat: true, under: [244, 242, 236], fleece: [44, 90, 74], buttons: false } },
    eddy: ['Ibrahim. He weighs everything to a hundredth of a gram. Also what you say.'], hi: 'As-salamu alaykum. Sit down. In this shop we first drink tea, and then we do not buy anything.',
    ask: [['Who is all this gold for?', 'For brides. From her mother, from his mother, from every aunt. It is hers, whatever happens. It looks like jewellery, but it is a woman\'s own savings account.'], ['Where did you learn this?', 'In Baghdad, in my father\'s shop on River Street. When I left I had these scales under my coat, and nothing else. They still weigh honestly. So do I.']] },
  { id: 'farid', who: 'Farid', shop: 'FALAFEL FARID', counter: true, stop: [102.9, -57.9], via: [[121.4, LANE], [128.2, LANE], [128.2, FOOD], [89, FOOD], [89, EAT], [103.4, EAT]], pass: 'And this is why everybody comes. Nine hundred chairs, and never one free.',
    eddy: ['Farid. The tea is free, and the story that comes with it takes half an hour.'], hi: 'Ahlan, ahlan! A friend of Eddy! Then the tea is free. It is free for everybody, but for you I pour it from higher up.',
    ask: [['Whose recipe is it?', 'My mother\'s, from Aleppo. Chickpeas, no beans. Every Sunday she checks them over the video. Yes, by phone. She hears whether they are crisp.'], ['What exactly is halal?', 'It means: permitted, and done properly. How the animal is slaughtered, what goes in, and what stays out. So no pork, no wine in the sauce. And no flour in the spices, Eddy. That last one is not in the book. That one is mine.']] },
  { id: 'orhan', who: 'Orhan', shop: 'ISTANBUL EXPRES', counter: true, stop: [74.9, -57.9], via: [[103.4, EAT], [75.4, EAT]], pass: 'Radj is a Hindu, and Truus is from Egmond aan Kaas. At the Suikerfeest they hang the garlands with the others, because Truus has the ladder.',
    eddy: ['Orhan. There is always a wedding. I have never seen a bride.'], hi: 'Hoş geldin! Are you hungry? That was not a question.',
    ask: [['Is there really a wedding?', 'Always! When one of us marries, the whole hall cooks. Farid does the starters, Hamdi the meat, I do the bread. Radj does the music, and nobody asked him.'], ['Who has the best shoarma, you or Hamdi?', 'Mine is döner. DÖNER. Say "shoarma" here and you get a lecture of half an hour. Hamdi\'s lecture takes an hour. So I win.']] },
  { id: 'hamdi', who: 'Hamdi', shop: 'PIRAMIDE GRILL', counter: true, stop: [46.9, -57.9], via: [[75.4, EAT], [47.4, EAT]],
    eddy: ['And the last one. Hamdi. He owes me money, he owes my father money, and if my van breaks down at three in the night, he is the one I ring.'], hi: 'Ahlan wa sahlan! You brought a guest! Sit, sit! Today you do not pay!',
    ask: [['Do you ever pay Eddy?', 'Always! Later. My father used to say: a small debt keeps a friendship warm. I do it for Eddy.'], ['What are you proud of?', 'I came from Alexandria with one knife. That was thirty years ago. My daughter is a doctor now, a real one, in the hospital in Haarkaas. On Saturdays she still comes to cut the onions. She is the fastest of us all.']] },
];
// four more behind their own counter: no stop on the round, but they talk when Eddy stops by
export const EXTRAS = [
  { id: 'younes', who: 'Younes', shop: 'GAME PALEIS', at: [95.9, -28.7], look: { skin: 0xc8946a, hair: 0x1a1210, hs: 'curly', shirt: 0x6a2ab8, pants: 0x2a2a30, shoes: 0xe8e8e8, badge: chestText('1UP', '#f6d84a', 34, 1.22) } },
  { id: 'imran', who: 'Imran', shop: 'GSM DOKTER', at: [113.9, -28.7], look: { skin: 0xa8704a, hair: 0x14100c, hs: 'slick', beard: 0x1a1410, glasses: 1, shirt: 0xc8102e, jacket: 0xc8102e, pants: 0x1a1a22, paint: { coat: true, under: [244, 242, 236], fleece: [224, 42, 68], buttons: false } } },
  { id: 'salma', who: 'Salma', shop: 'LOUIS FETTON', at: [64.9, -28.7], look: { fem: 1, skin: 0xe0b48e, hair: 0x4a2818, hs: 'long', shirt: 0x24242c, jacket: 0x24242c, pants: 0x2a2a30, skirt: 0x2a2a30, heels: 1, paint: { coat: true, under: [232, 176, 192], fleece: [52, 52, 62], buttons: false } } },
  { id: 'tarik', who: 'Tarik', shop: 'KAASVIN KLEIN', at: [82.9, -28.7], look: { skin: 0xb87a52, hair: 0x14100c, hs: 'buzz', stubble: 1, stache: 1, shirt: 0xe8e4dc, pants: 0x3a4a6a, shoes: 0xe8e8e8, badge: chestText('KAASVIN', '#3a3a40', 19, 1.3) } },
];
export const SPOTS = HOSTS.concat(EXTRAS).filter((h) => h.at).flatMap((h) => [h.at, ...(h.stop ? [h.stop] : [])]); // kept free of the painted crowd

// d: S() -> state.bazaar, player, dialogue, choice, toast, beep, save(), busy(), riding(), snapCam(), faces, drive({ jump }), route(null), trust(id)
export function createRondje(d) {
  const R = () => { const s = d.S(); return (s.rond = s.rond && typeof s.rond === 'object' ? s.rond : { at: 0, met: {} }); };
  let town = null, on = false, want = false, path = [], cur = null, near = 0, stuck = 0, last = null, pull = 0, jumps = 0;
  const PEOPLE = HOSTS.concat(EXTRAS, d.owners), person = (id) => PEOPLE.find((q) => q.id === id), spoke = (id) => (R().sp && R().sp[id]) | 0;
  const at2 = (h) => h.at || [(h.x ?? h.stop[0] - 0.9) + 0.2, -61]; // where they stand
  // a chat: the next of their talks (js/bazaarpraat.js), and from then on Eddy knows the name
  function chat(id) { town.ready(id); const h = person(id), L = PRAAT[id], r = R(), n = spoke(id); r.sp = r.sp || {}; r.sp[id] = n + 1; d.save(); d.dialogue(L[n % L.length].map((l) => (l[0] === '>' ? [E, l.slice(1)] : [h.who, l]))); }
  const keeper = (shop) => { const h = PEOPLE.find((q) => q.shop === shop && q.at); return h || null; }, known = (h) => !!(h && (R().met[h.id] || spoke(h.id)));
  const met = (shop) => { const h = HOSTS.find((q) => q.shop === shop); return h && R().met[h.id] ? h : null; };
  const at = () => [d.player.position.x - town.t.O.x, d.player.position.z - town.t.O.z];
  function setTown(t) { town = t; on = false; cur = null; path = []; }

  function offer() { // at the tent, or the first time you come in
    const r = R(), half = r.at > 0 && !r.done; r.asked = 1;
    if (half) return d.choice(E, `"We were not finished, you and me. Next up is <b>${HOSTS[r.at].who}</b>."`, ['Go on', 'From the start', 'Not now'], (i) => { if (i === 2) return; if (i === 1) r.at = 0; begin(); });
    d.choice(E, r.done ? '"Once more? They will like that. They will also try to sell you something again."' : '"You. Yes, you, with your finger on the glass. You take me everywhere, and nobody here has ever met you. Come along, I will introduce you."', ['Rondje met Eddy', 'Not now'], (i) => { if (i) return; r.at = 0; hello(); });
  }
  function hello() {
    d.choice(E, '"First lesson. In here you greet people before you look at the price. What do you say?"', ['Salam aleikum', 'Wa aleikum salaam', 'Goedemorgen'], (i) => d.dialogue([[E, [
      'Good. It means: peace be with you. They answer "wa aleikum salaam": and with you. That is half the work done.', 'That is the answer, not the hello. You are ahead of the conversation, just like my father. You say "salam aleikum": peace be with you.', 'Also good. Nobody bites here, and half of them say it back in better Dutch than mine. But try "salam aleikum": peace be with you. You will see them light up.'][i]],
      [E, 'I walk, you look around. Want to go your own way? Just push me.']], begin), 2);
  }
  function begin() { on = true; pull = 0; d.route(null); go(); }
  function go() { const r = R(), h = HOSTS[r.at]; if (!h) return finish(); cur = h; town.ready(h.id); path = h.via.concat([h.stop]).map((p) => p.slice()); stuck = 0; last = null; near = 0;
    if (r.at && Math.hypot(at()[0] - path[0][0], at()[1] - path[0][1]) > 9) home(h); if (h.pass) setTimeout(() => { if (on && cur === h && path.length) d.toast('EDDY', h.pass, 6); }, h.counter ? 1500 : 3200); }
  // picked up again from somewhere else: back to the entrance aisle first, which reaches both lanes and the food court
  function home(h) { const z = at()[1], x = at()[0]; if (x > 36 && x < 128 && z < -36 && h.counter && h.id !== 'farid') { path = [[x, EAT], [h.stop[0] + 0.5, EAT], h.stop.slice()]; return; }
    const first = h.via[h.via.length - 1], food = h.counter; d.place(town.t.O.x + 57.5, town.t.O.z + (food ? EAT : LANE)); path = [[first[0], food ? EAT : h.id === 'khadija' ? LANE : LANE], h.stop.slice()]; if (h.id === 'khadija') path = [[78.75, LANE], [78.75, LOW], [83, LOW], h.stop.slice()]; }
  function arrive() {
    const h = cur, r = R(), left = h.ask.map((q, i) => i); path = []; near = 1; d.beep(660, 0.06, 'triangle', 0.04);
    const talk = (line) => d.choice(h.who, line, [...left.map((i) => h.ask[i][0]), r.at === HOSTS.length - 1 ? 'Shukran, Hamdi' : 'On with Eddy'], (i) => { if (i < left.length) { const q = left.splice(i, 1)[0]; return d.dialogue([[h.who, h.ask[q][1]]], () => (left.length ? talk('"Anything else you want to know?"') : next())); } next(); });
    r.met[h.id] = 1; d.dialogue(h.eddy.map((l) => [E, l]), () => talk(`"${h.hi}"`));
  }
  function next() { const r = R(); near = 0; r.at++; d.save(); if (r.at >= HOSTS.length) finish(); else go(); }
  function finish() {
    const r = R(), first = !r.done; on = false; cur = null; path = []; r.done = 1; r.at = 0; if (first) for (const id of ['hamdi', 'orhan', 'farid']) d.trust(id, 1); d.save();
    d.dialogue([[E, 'So. You came in and saw a hundred stalls. Now you know who stands behind them.'], [E, 'My father always said: in De Bazaar you do not buy from a shop, you buy from a person. He also said: count your change.'], [E, 'Go and have a look around. They know you now. And if you have the time: sit on the bench outside at six. Then you will see where the empty registers go.']],
      () => { d.toast('THEY KNOW YOU NOW', 'The people you met give you <b>20% off</b> in their shops. The round starts again at the tent, whenever you like.', 6); d.arrived(); });
  }
  function stop() { on = false; cur = null; path = []; near = 0; d.save(); d.toast('EDDY', '"Fine, you lead. I am at the tent when you want to go on."', 4); d.arrived(); }

  // the walking: js/main.js asks for a direction each frame while a round is on; whoever pushes the stick himself for a moment gets Eddy back
  function lead(mx, mz, dt) {
    if (!on || !town) return null;
    if (Math.hypot(mx, mz) > 0.5) { pull += dt; if (pull > 0.45) { pull = 0; d.choice(E, '"Hey, who is leading here?"', ['On with the round', 'Look around myself'], (i) => { if (i) stop(); }, 0); return { x: 0, z: 0 }; } } else pull = Math.max(0, pull - dt);
    if (!path.length) return { x: 0, z: 0 };
    const [x, z] = at(), [tx, tz] = path[0], dx = tx - x, dz = tz - z, l = Math.hypot(dx, dz);
    if (l < (path.length > 1 ? 0.45 : 0.22)) { path.shift(); stuck = 0; last = null; if (!path.length) arrive(); return { x: 0, z: 0 }; }
    if (!last || last - l > 0.25) { last = l; stuck = 0; } else if ((stuck += dt) > 1.6) { jumps++; stuck = 0; last = null; d.place(town.t.O.x + tx, town.t.O.z + tz); } // somebody in the way: round him in one step
    const k = Math.min(1, Math.max(0.45, l / 0.9)); return { x: dx / l * k, z: dz / l * k };
  }
  const nearest = () => { const [x, z] = at(); let b = null, m = 4.2; for (const h of PEOPLE) { const p = at2(h), l = Math.hypot(p[0] - x, p[1] - z); if (l < m) { m = l; b = h; } } return b; };
  function tick(dt) { // from the town's tick
    if (on && d.riding()) { on = false; path = []; cur = null; near = 0; }
    const C = town.t.indoorCam, talk = !d.riding() && d.talking() && (on ? near && cur : nearest()), t = talk ? (talk.at ? [4.3, 3.8] : [4.3, 4.9]) : [10.4, 11.6], k = Math.min(1, dt * 2.8); C[0] += (t[0] - C[0]) * k; C[1] += (t[1] - C[1]) * k; // closer while somebody talks
    { const F = town.t.talkOff, [x, z] = at(), p = talk ? at2(talk) : null, dx = p ? p[0] - x : 0, w = [dx * 0.5, p ? (p[1] - z) * 0.6 : 0, p ? (dx < -0.2 ? -1 : 1) * 1.3 * Math.max(0, 1 - Math.abs(dx) / 1.9) : 0]; for (let i = 0; i < 3; i++) F[i] += (w[i] - F[i]) * k; }
    if (talk) { const who = (document.getElementById('dlgwho') || {}).textContent, [x, z] = at(), p = at2(talk), want = who === E && on ? 0 : Math.atan2(p[0] - x, p[1] - z), y = d.player.rotation.y; d.player.rotation.y = y + Math.atan2(Math.sin(want - y), Math.cos(want - y)) * Math.min(1, dt * 7); } // to you when he talks to you, to them when they talk
    if (!on && !d.busy() && !d.riding() && !d.shut()) { if (want) { want = false; R().asked = 1; hello(); } else if (!R().asked && town.t.indoor()) offer(); }
  }
  const visit = () => { want = true; R().at = 0; d.drive({ jump: true }); }; // from the map: Nico drives, the round starts at the gate
  return { HOSTS, offer, begin, lead, tick, setTown, visit, met, chat, keeper, known, stop, on: () => on, done: () => !!R().done, state: () => ({ on, cur: cur && cur.id, path, jumps }) };
}
