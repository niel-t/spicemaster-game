// De zaak (2026-12-06, Tristan: "you should be able to enter the shoarma shops where people are in line to talk to the
// owner etc. create a bunch of owners all muslim/arab related or in some cases turkish names").
// A joint that buys from Eddy & Zn (the queue outside, js/imperium.js) has a door you can walk through: a shoarma zaak
// with red and white tiles, the döner turning on its spit, a lit menu board with the owner's prices, sauce bottles on
// the tables, a few people eating and the owner behind the counter. Every joint has its own owner (OWNERS): Moroccan,
// Turkish, Egyptian, Syrian, Lebanese, Palestinian, Iraqi, Tunisian Amsterdammers, each with his or her own voice.
// What the owner can do with Eddy, once a day each:
//   Hoe gaat de zaak?   how the spice is doing in his kitchen (trust, the last delivery), a little buurt rep
//   Proeven             a kapsalon or a döner on the house, and a story
//   Extra bestelling    when the zaak is busy he buys a few bags on the spot from the warehouse, and trusts Eddy more
//   Kom terug           when he went back to the Lampas: a free sack to taste wins him back (the order stops pausing)
// The room is one shared interior built once and moved behind the joint Eddy walks into (like the canal shops, js/winkels.js).
// deps (2026-12-06, js/razmeet.js): reserved(j) -> chair indices kept free, onEnter(j, room) -> true when Razim sits there, onLeave()
// deps: THREE, scene, player, state, econ, kit(), makePerson(look), sit(p, y), animate(p, v, dt), say(p, t, c), addInteract,
//       dialogue, choice, toast, beep, addMoney, busy(), setBounds(b), bounds(), snapCam(), hour(), day(), mood(id) (js/imperium.js),
//       blendOf(id) -> blend id the joint buys, rep(jid, d, why), save(), low
import { mk } from './buurtfolk.js';
import { BLENDS } from './economy.js';
import { transit } from './transit.js';
import { K } from './schaal.js';

const O = (o) => mk({ calm: 0.75, smile: 1, ...o });
// the owners. sign: what is on the menu board; words: the little words they use; hi: how they open; story: one about Pa
export const OWNERS = [
  { name: 'Ömer Yıldız', from: 'Kayseri', sign: 'YILDIZ GRILL', look: O({ skin: 0xd8a880, hair: 0x2a1a10, hs: 'slick', stache: 1, body: 'stocky', shirt: 0xf4f2ec, pants: 0x2a2a30, sleeves: 'short' }),
    words: ['kardeşim', 'abi', 'maşallah'], hi: ['Hoş geldin, kardeşim! Eddy, sit, sit. Çay?', 'Abi! The döner is turning, the people are queuing, life is good.'], story: 'Your father came here in 1994 with a bag of pul biber from his own pocket. He said: Ömer, this is how the spit should smell. He was right, that stubborn man.' },
  { name: 'Abu Samir', from: 'Alexandrië', sign: 'ABU SAMIR', look: O({ skin: 0xc8946a, hair: 0xb0aaa0, hs: 'normal', beard: 0xb0aaa0, body: 'big', shirt: 0xe8e0c8, jacket: 0x5a6a7a, pants: 0x3a3a40 }),
    words: ['ya habibi', 'wallahi', 'yalla'], hi: ['Ya habibi, Eddy! Come, come, the kofta is fresh.', 'Wallahi, the young Freddy! Every day you look more like your father. Poor you.'], story: 'In Alexandria my grandfather sold spice by the sea. Here I sell shoarma by the gracht. Water everywhere, habibi, but here it is cold.' },
  { name: 'Hatice Şahin', from: 'Gaziantep', sign: 'ŞAHIN ANTEP', look: O({ fem: 1, skin: 0xd8a880, hair: 0x2a1a10, hs: 'long', body: 'stocky', shirt: 0x8a3a3a, jacket: 0x5a2a2a, pants: 0x2a2a30, skirt: 0x2a2a30, hat: 'wrap', hatC: 0x3a5a8a }),
    words: ['canım', 'evladım', 'inşallah'], hi: ['Evladım! You eat too little. Sit. Lahmacun.', 'Canım, Eddy! The lahmacun is from my mother\'s recipe and the spice is from your father\'s. Perfect marriage.'], story: 'When my husband died, your father brought kruiden every week and never sent a bill for a month. I have not forgotten. I will never forget.' },
  { name: 'Mohammed el Amrani', from: 'Nador', sign: 'EL AMRANI', look: O({ skin: 0xc8946a, hair: 0x1a1210, hs: 'buzz', beard: 0x1a1210, body: 'slim', shirt: 0xf4f2ec, pants: 0x2a2a30, sleeves: 'short' }),
    words: ['wollah', 'sahbi', 'inshallah'], hi: ['Sahbi! Eddy! Wollah, you came. Sit, I make you something.', 'Eddy, wollah, the kapsalon today is legendary. Even the cheese is happy.'], story: 'My father had a stall in Nador, I have a zaak in Kaasterdam, my son wants to be a YouTuber. Progress, sahbi.' },
  { name: 'Mehmet Öztürk', from: 'Konya', sign: 'ÖZTÜRK DÖNER', look: O({ skin: 0xe0b090, hair: 0x5a4a3a, hs: 'normal', stache: 1, body: 'big', shirt: 0xd8202a, pants: 0x2a2a30, sleeves: 'short' }),
    words: ['abi', 'kanka', 'vallahi'], hi: ['Abi! Look at this spit. Look at it. Forty kilo, turning since six.', 'Vallahi Eddy, since your spice the queue goes round the corner.'], story: 'I came to Holland in 1988 to work in a cheese factory. Now I make döner. The cheese factory closed. Who is laughing now?' },
  { name: 'Khalid Benali', from: 'Tanger', sign: 'BENALI GRILL', look: O({ skin: 0xb8845a, hair: 0x1a1210, hs: 'slick', stubble: 1, body: 'stocky', shirt: 0x2a2a2a, jacket: 0x6a5a3a, pants: 0x3a3428, chain: 1 }),
    words: ['akhi', 'wallah', 'zwaar'], hi: ['Akhi Eddy! Wallah, perfect timing. The kip is just off the grill.', 'Eddy! You know what they say here? Benali Grill, zwaar lekker.'], story: 'From my door in Tanger you see Spain. From my door here you see a bike rack. But the shoarma is better here. Do not tell my mother.' },
  { name: 'Samira el Idrissi', from: 'Al Hoceima', sign: 'SAMIRA', look: O({ fem: 1, skin: 0xc8946a, hair: 0x1a1210, hs: 'long', body: 'slim', shirt: 0xf4f2ec, jacket: 0x2f6a3a, pants: 0x2a2a30, hat: 'wrap', hatC: 0x8a3a6a }),
    words: ['habibi', 'wallah', 'hamdullah'], hi: ['Eddy, habibi! Hamdullah, you look healthy. Too healthy. Eat.', 'Wallah Eddy, the msemen are still warm. Sit down.'], story: 'My mother cooked for forty people at every wedding. I cook for four hundred a day. She says I still do the harissa wrong.' },
  { name: 'Omar Haddad', from: 'Aleppo', sign: 'HADDAD', look: O({ skin: 0xd8a880, hair: 0x3a2a1e, hs: 'normal', beard: 0x3a2a1e, glasses: 1, body: 'slim', shirt: 0xe8e0c8, jacket: 0x2a3a4a, pants: 0x3a3a40 }),
    words: ['ya akhi', 'yalla', 'tfaddal'], hi: ['Tfaddal, Eddy, come in. Shawarma like in Aleppo, almost.', 'Ya akhi! You brought the cold with you. Sit near the spit.'], story: 'In Aleppo we had a shop on the souk for three generations. Here I started again with one spit and a dream. Your father gave me credit when the bank said no.' },
  { name: 'Kemal Aydın', from: 'Izmir', sign: 'AYDIN KEBAP', look: O({ skin: 0xe0b090, hair: 0xb8b0a0, hs: 'normal', stache: 1, body: 'stocky', shirt: 0xf4f2ec, jacket: 0x1f4fa0, pants: 0x2a2a30 }),
    words: ['abi', 'hadi', 'aşkolsun'], hi: ['Hadi Eddy, sit! Ayran is on me.', 'Abi, I tell everybody: the kebap is Aydın, the spice is Eddy & Zn.'], story: 'Izmir has the sea and the best girls and the best köfte. Kaasterdam has rain. But here they pay on time. Mostly.' },
  { name: 'Rachid Ouali', from: 'Oujda', sign: 'OUALI', look: O({ skin: 0xc8946a, hair: 0x2a1a10, hs: 'buzz', stubble: 1, body: 'big', shirt: 0xf2a020, pants: 0x2a3a5a, sleeves: 'short' }),
    words: ['sahbi', 'wollah', 'mattie'], hi: ['Mattie! Sahbi! Wollah, kom binnen.', 'Eddy, wollah, a man came in yesterday and asked who makes the spice. I said: the son of Freddy. He said: respect.'], story: 'I played football for Ajax youth. Two weeks. Then I broke my leg and started grilling. Best thing that ever happened to me.' },
  { name: 'Nour Mansour', from: 'Beiroet', sign: 'MANSOUR', look: O({ fem: 1, skin: 0xe0b090, hair: 0x3a2a1e, hs: 'big', body: 'slim', shirt: 0xe8c040, jacket: 0x3a3a40, pants: 0x2a2a30 }),
    words: ['habibi', 'yalla', 'ahlan'], hi: ['Ahlan, Eddy! Yalla, try the toum. The garlic will save your life.', 'Habibi, this is Beirut on the gracht. Sit.'], story: 'Beirut taught me that the spit never stops, whatever happens outside. Your father was the same. A storm, a strike, the Lampas: Freddy delivered.' },
  { name: 'Selim Çelik', from: 'Trabzon', sign: 'ÇELIK ET', look: O({ skin: 0xd8a880, hair: 0x1a1210, hs: 'curly', body: 'slim', shirt: 0x2a2a2a, pants: 0x2a2a30, hat: 'beanie', hatC: 0x1a1a1a }),
    words: ['kanka', 'abi', 'yaa'], hi: ['Kanka! Eddy! You want hamsi? No? Okay, döner.', 'Abi, from Trabzon we are loud. Sorry. HOŞ GELDİN.'], story: 'In Trabzon we put anchovies in everything. Here I tried anchovy shoarma once. Once.' },
  { name: 'Bilal Tahiri', from: 'Casablanca', sign: 'TAHIRI', look: O({ skin: 0xb8845a, hair: 0x1a1210, hs: 'slick', beard: 0x1a1210, body: 'stocky', shirt: 0xf4f2ec, jacket: 0x1a1a22, pants: 0x1a1a22 }),
    words: ['akhi', 'bismillah', 'mashallah'], hi: ['Mashallah, Eddy! The kruiden man himself.', 'Akhi, bismillah, sit. The tajine is not on the menu but for you it is.'], story: 'Every Friday after the mosque the whole street comes for kip. Every Friday I thank your spice. And Allah. Mostly Allah.' },
  { name: 'Ibrahim Saleh', from: 'Nablus', sign: 'SALEH', look: O({ skin: 0xd8a880, hair: 0xd8d4cc, hs: 'normal', beard: 0xd8d4cc, body: 'slim', shirt: 0xe8e0c8, jacket: 0x5a4a3a, pants: 0x4a4a4a }),
    words: ['ya ibni', 'ahlan', 'inshallah'], hi: ['Ahlan wa sahlan, ya ibni. Sit. Knafeh after.', 'Eddy, ya ibni, your za\'atar is almost as good as from Nablus. Almost.'], story: 'Olive trees, my father had. Two hundred. I have one in a pot on the stoep. It gives three olives a year. I eat them like gold.' },
  { name: 'Ali Jabbar', from: 'Basra', sign: 'JABBAR', look: O({ skin: 0xc8946a, hair: 0x2a1a10, hs: 'buzz', stache: 1, body: 'big', shirt: 0x5a7a9a, pants: 0x2a2a30, sleeves: 'short' }),
    words: ['habibi', 'wallah', 'shlonak'], hi: ['Shlonak, Eddy? Wallah, good to see you. Tea, Iraqi style, very sweet.', 'Habibi! The tikka is marinated since yesterday. With your spice.'], story: 'In Basra the date palms, here the tulips. Both very orange in the right month.' },
  { name: 'Yusuf Demir', from: 'Ankara', sign: 'DEMIR', look: O({ skin: 0xe0b090, hair: 0x2a1a10, hs: 'normal', body: 'slim', shirt: 0xf4f2ec, pants: 0x2a2a30, glasses: 1, sleeves: 'short' }),
    words: ['abi', 'tamam', 'inşallah'], hi: ['Abi, tamam, sit, sit. İskender?', 'Eddy Bey! I studied accounting in Ankara. Now I count döner. Same thing.'], story: 'My father said: Yusuf, become a doctor. I said: baba, people need döner more than doctors. He still does not talk about it.' },
  { name: 'Fatima Bouazza', from: 'Tetouan', sign: 'BOUAZZA', look: O({ fem: 1, skin: 0xc8946a, hair: 0x1a1210, hs: 'big', body: 'stocky', shirt: 0x7a3a5a, pants: 0x2a2a30, skirt: 0x2a2a30, hat: 'wrap', hatC: 0xf4f2ec }),
    words: ['benti', 'wollah', 'hamdullah'], hi: ['Eddy! Wollah, come, my son is in the kitchen, I am the boss.', 'Hamdullah, the zaak is full. Sit at the window, the best seat.'], story: 'Thirty years ago this was a herring shop. The old man sold it to me for one euro and a promise: never sell herring. I kept the promise.' },
  { name: 'Tarek Ben Youssef', from: 'Sfax', sign: 'BEN YOUSSEF', look: O({ skin: 0xd0a070, hair: 0x2a1a10, hs: 'curly', stubble: 1, body: 'slim', shirt: 0xe8202a, jacket: 0x2a2a2a, pants: 0x2a2a30 }),
    words: ['khouya', 'yezzi', 'barcha'], hi: ['Khouya Eddy! Harissa? Barcha harissa.', 'Eddy, khouya, today I make lablabi. Nobody orders it. I eat it myself.'], story: 'In Sfax my uncle had an olive press. Here I press garlic. Ten kilo a day. My hands smell like Sfax.' },
];
// the three kade joints have their own owner, the district joints get one by name
const FIXED = { spekbuurt: 0, kroketkade: 1, uitjesbuurt: 2 };
export const ownerOf = (id) => { if (FIXED[id] != null) return OWNERS[FIXED[id]]; let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return OWNERS[3 + (h % (OWNERS.length - 3))]; };
const DINE = [
  O({ skin: 0xf0c8a8, hair: 0x6a4a2a, hs: 'normal', body: 'slim', shirt: 0x3a5a7a, pants: 0x3a3a40 }),
  O({ fem: 1, skin: 0xc8946a, hair: 0x1a1210, hs: 'curly', body: 'slim', shirt: 0xe8c040, pants: 0x2a3a5a }),
  O({ skin: 0xb8845a, hair: 0x1a1210, hs: 'buzz', body: 'stocky', shirt: 0x2a2a2a, jacket: 0x8a6a4a, pants: 0x3a3428 }),
  O({ fem: 1, skin: 0xf2d0b8, hair: 0xe8c860, hs: 'big', body: 'stocky', shirt: 0x5a8a5a, pants: 0x3a3a40 }),
];
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (n) => `W ${Math.round(n).toLocaleString('nl-NL')}`;
const RW = 10, RD = 7, RH = 3.0, BACK = 110; // the room: 10 x 7 m, 110 m behind the joint's door

export function createZaak(deps) {
  const { THREE, scene, player, state } = deps;
  let room = null, inside = null, prev = null;
  // (2026-12-07, Tristan: "I want the shop to be exactly the same in the free roam as when triggering the raids") a joint of
  // Eddy's own is entered as the very level its raid is fought in (js/mission.js VISIT), in the same spot in the street: nobody
  // to fight, the owner inside and people eating. lvl: that visit ({ j, ow, owner, people }); the old shared room is only used
  // when Razim has a table booked (js/razmeet.js needs its chairs).
  let lvl = null; const owners = new Map(), standers = [];
  const S = () => { const d = deps.day(); if (!state.zaak || state.zaak.day !== d) state.zaak = { day: d, done: {} }; return state.zaak; };
  const done = (id, what) => !!S().done[`${id}:${what}`], mark = (id, what) => { S().done[`${id}:${what}`] = 1; deps.save(); };

  function build() {
    const g = new THREE.Group(); g.visible = false; scene.add(g); const Kt = deps.kit(), hw = RW / 2, hd = RD / 2;
    for (let i = 0; i < 10; i++) for (let k = 0; k < 7; k++) Kt.box(1, 0.04, 1, (i + k) % 2 ? 0xc8302a : 0xf4f2ec, -hw + 0.5 + i, 0.02, -hd + 0.5 + k); // red and white tiles
    Kt.box(RW, RH, 0.15, 0xf2e8d0, 0, RH / 2, -hd); Kt.box(0.15, RH, RD, 0xf2e8d0, -hw, RH / 2, 0); Kt.box(0.15, RH, RD, 0xf2e8d0, hw, RH / 2, 0); // walls (the front stays open to the camera)
    for (let i = 0; i < 20; i++) Kt.box(0.5, 0.5, 0.03, i % 2 ? 0x1f6a8a : 0xf4f2ec, -hw + 0.25 + i * 0.5, 1.45, -hd + 0.09); // a band of blue tiles behind the counter
    Kt.box(0.6, 0.1, RD - 0.2, 0x0c5a40, -hw + 0.08, RH - 0.2, 0); Kt.box(RW, 0.1, 0.12, 0x0c5a40, 0, RH - 0.2, -hd + 0.1);
    // the counter with the glass case of salads, the till, the spit and its grill
    Kt.box(6.2, 1.0, 0.8, 0x0c5a40, -1.4, 0.5, -1.6); Kt.box(6.2, 0.05, 0.85, 0xd8d8d8, -1.4, 1.02, -1.6);
    for (let i = 0; i < 6; i++) Kt.box(0.7, 0.12, 0.45, [0x5a8a3a, 0xd8202a, 0xf4f2ec, 0xe8a020, 0x8a3a6a, 0x3a6a2a][i], -3.8 + i * 0.85, 1.12, -1.6);
    Kt.box(4.4, 0.4, 0.03, 0xbfe8ff, -2.0, 1.3, -1.25, 0, -0.5); // the sneeze glass
    Kt.box(0.5, 0.3, 0.4, 0x2a2a2e, 1.3, 1.2, -1.6); Kt.box(0.9, 1.5, 0.2, 0x8a8a8a, -3.9, 1.6, -3.3); Kt.box(0.8, 1.2, 0.05, 0xff6a2a, -3.9, 1.6, -3.18); // till, grill element
    Kt.box(0.8, 1.9, 0.7, 0xd8202a, 4.4, 0.95, -2.9); Kt.box(0.65, 1.6, 0.04, 0xbfe8ff, 4.4, 1.0, -2.53); for (let i = 0; i < 12; i++) Kt.cyl(0.04, 0.04, 0.18, [0xf08a1a, 0x2a8a3a, 0xf4f2ec, 0xd8202a][i % 4], 4.15 + (i % 4) * 0.17, 0.5 + Math.floor(i / 4) * 0.45, -2.6, 6); // the drinks fridge
    // tables with sauce bottles: knoflook and sambal
    const TB = [[1.2, 1.2], [3.2, 1.2], [3.2, -0.6]], chairs = [];
    for (const [x, z] of TB) { Kt.box(0.9, 0.05, 0.7, 0xf4f2ec, x, 0.75, z); Kt.box(0.07, 0.72, 0.07, 0x8a8a8a, x, 0.37, z); Kt.cyl(0.04, 0.04, 0.16, 0xf4f2ec, x - 0.12, 0.85, z, 6); Kt.cyl(0.04, 0.04, 0.16, 0xd8202a, x + 0.05, 0.85, z, 6); Kt.box(0.12, 0.1, 0.06, 0xd8d8d8, x + 0.25, 0.83, z, 6);
      for (const dx of [-0.6, 0.6]) { Kt.box(0.4, 0.04, 0.4, 0xd8202a, x + dx, 0.45, z); Kt.box(0.04, 0.44, 0.4, 0xd8202a, x + dx + (dx > 0 ? 0.2 : -0.2), 0.68, z); chairs.push({ x: x + dx, z, ry: dx > 0 ? -Math.PI / 2 : Math.PI / 2 }); } }
    const m = Kt.build(); if (m) g.add(m);
    // the döner on its spit, turning
    const spit = new THREE.Group(); spit.position.set(-3.9, 0, -2.9); g.add(spit);
    spit.add(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: 0.6, roughness: 0.3 }))).position.y = 1.55;
    const meat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 0.85, 12), new THREE.MeshLambertMaterial({ color: 0x9a5a2a })); meat.position.y = 1.5; spit.add(meat);
    for (let i = 0; i < 6; i++) { const ch = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.7, 0.04), new THREE.MeshLambertMaterial({ color: 0x6a3a1a })); const a = i / 6 * Math.PI * 2; ch.position.set(Math.cos(a) * 0.25, 1.5, Math.sin(a) * 0.25); ch.rotation.y = -a; spit.add(ch); }
    // the menu board over the counter, redrawn for each owner
    const mc = document.createElement('canvas'); mc.width = 1024; mc.height = 256; const mt = new THREE.CanvasTexture(mc); mt.colorSpace = THREE.SRGBColorSpace;
    const menu = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 1.25), new THREE.MeshBasicMaterial({ map: mt })); menu.position.set(-1.0, 2.3, -hd + 0.1); g.add(menu);
    const sticker = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#7a1712'; x.beginPath(); x.arc(128, 128, 124, 0, 7); x.fill(); x.fillStyle = '#f4b81a'; x.beginPath(); x.arc(128, 128, 112, 0, 7); x.fill(); x.fillStyle = '#7a1712'; x.textAlign = 'center'; x.font = '900 30px Arial'; x.fillText('MET KRUIDEN', 128, 96); x.font = '900 46px Arial'; x.fillText('EDDY & ZN', 128, 160); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: t, transparent: true })); })();
    sticker.position.set(3.0, 1.9, -hd + 0.1); g.add(sticker);
    const light = new THREE.PointLight(0xfff0d8, 0, 16, 1.4); light.position.set(0, RH - 0.3, 0); g.add(light);
    return { g, spit, mc, mt, chairs, light, people: [], owner: null, ownerOf: null, diners: [] };
  }
  function drawMenu(ow) {
    const c = room.mc, x = c.getContext('2d'); x.fillStyle = '#0a2a1e'; x.fillRect(0, 0, 1024, 256); x.strokeStyle = '#f2c31a'; x.lineWidth = 8; x.strokeRect(6, 6, 1012, 244);
    x.fillStyle = '#f2c31a'; x.textAlign = 'center'; x.font = '900 64px Arial'; x.fillText(ow.sign, 512, 74);
    x.font = '700 34px Arial'; x.fillStyle = '#ffffff'; x.fillText('DÖNER W 6  ·  KAPSALON W 8,50  ·  SHOARMA W 7  ·  FALAFEL W 6', 512, 140);
    x.fillStyle = '#ffd890'; x.font = '700 30px Arial'; x.fillText('LAHMACUN W 4  ·  AYRAN W 2  ·  MUNTTHEE W 2  ·  HALAL', 512, 192); x.fillStyle = '#e8862c'; x.font = 'italic 26px Arial'; x.fillText(`met kruiden van Eddy & Zn · sinds ${ow.from}`, 512, 234);
    room.mt.needsUpdate = true;
  }
  const ox = () => (room ? room.g.position.x : 0), oz = () => (room ? room.g.position.z : 0);
  function enter(j) {
    const ow = ownerOf(j.id);
    if (deps.hour() < 11 || deps.hour() >= 27) { deps.toast('GESLOTEN', `${ow.sign} opens at 11:00. ${ow.name} is asleep, or at the groothandel.`, 2.5); return; }
    if (deps.visit && !(deps.reserved && deps.reserved(j).length)) { interacts(); enterLevel(j, ow); return; }
    if (!room) { room = build(); interacts(); }
    deps.beep(1320, 0.05, 'sine', 0.04); setTimeout(() => deps.beep(990, 0.12, 'sine', 0.035), 90);
    transit.go(() => {
      prev = { bounds: deps.bounds(), x: player.position.x, z: player.position.z, door: { x: j.x, z: j.z } };
      room.g.position.set(j.x, 0, j.z - BACK); room.g.visible = true; room.light.intensity = 2.4; inside = { j, ow };
      drawMenu(ow);
      if (room.ownerOf !== ow) { if (room.owner) room.g.remove(room.owner); room.owner = deps.makePerson(ow.look); room.g.add(room.owner); room.ownerOf = ow; }
      room.owner.position.set(-1.6, 0, -2.45); room.owner.rotation.y = 0;
      // who is eating: as many as the queue outside would be, two to five
      const m = deps.mood(j.id), n = m.k === 'away' ? 1 : m.tr >= 70 ? 5 : m.tr >= 45 ? 4 : 2;
      while (room.diners.length < (deps.low ? 3 : 5)) { const p = deps.makePerson(DINE[room.diners.length % DINE.length]); deps.sit(p, 0.47); p.visible = false; room.g.add(p); room.diners.push(p); }
      const res = deps.reserved ? deps.reserved(j) : [], free = room.chairs.filter((c, k) => !res.includes(k)); // (2026-12-06) Razim's table stays free for him and Eddy (js/razmeet.js)
      room.diners.forEach((p, i) => { const c = free[(i * 2 + (j.id.length % 2) + Math.floor(i / 3)) % free.length]; p.position.set(c.x, 0, c.z); p.rotation.y = c.ry; p.visible = i < Math.min(n, room.diners.length); });
      player.position.set(j.x + 3.6, 0, j.z - BACK + RD / 2 - 0.6); player.rotation.y = Math.PI;
      deps.setBounds({ x0: j.x - RW / 2 + 0.35, x1: j.x + RW / 2 - 0.35, z0: j.z - BACK - RD / 2 + 0.3, z1: j.z - BACK + RD / 2 - 0.2 });
      deps.snapCam(); const raz = deps.onEnter ? deps.onEnter(j, room) : false; deps.toast(ow.sign, raz ? `${j.name}. Razim waves from the table by the window.` : `${j.name}. ${ow.name}, from ${ow.from}, behind the counter.`, 3);
    }, { label: ow.sign, theme: 'room' });
  }
  function enterLevel(j, ow) {
    deps.beep(1320, 0.05, 'sine', 0.04); setTimeout(() => deps.beep(990, 0.12, 'sine', 0.035), 90);
    const ok = deps.visit(j, { label: ow.sign, onIn: (L) => {
      let owner = owners.get(ow.name); if (!owner) { owner = deps.makePerson(ow.look); scene.add(owner); owners.set(ow.name, owner); }
      // where everybody stands: the spots the level itself uses for its people. The owner near the door, not in the doorway
      const d = (q) => Math.hypot(q.x - L.start.x, q.z - L.start.z), spots = L.spots.filter((q) => !q.boss && d(q) > 3.2).sort((a, b) => d(a) - d(b));
      const os = spots.shift() || { x: L.start.x, z: L.start.z - 4, r: 0 };
      owner.position.set(os.x, 0, os.z); owner.rotation.y = Math.atan2(L.start.x - os.x, L.start.z - os.z); owner.visible = true;
      const m = deps.mood(j.id), n = Math.min(spots.length, m.k === 'away' ? 1 : m.tr >= 70 ? (deps.low ? 3 : 5) : m.tr >= 45 ? 3 : 2), people = [];
      while (standers.length < n) { const p = deps.makePerson(DINE[standers.length % DINE.length]); scene.add(p); standers.push(p); }
      standers.forEach((p, i) => { p.visible = i < n; if (i < n) { const q = spots[Math.min(spots.length - 1, Math.floor((i + 0.5) * spots.length / n))]; p.position.set(q.x + (i % 2 ? 0.5 : -0.4), 0, q.z + 0.3); p.rotation.y = q.r + i; people.push(p); } });
      lvl = { j, ow, owner, people };
      deps.toast(ow.sign, `${j.name}. ${ow.name}, from ${ow.from}, is in. The way out is the door you came in by.`, 3.5);
    }, onOut: () => { if (lvl) { lvl.owner.visible = false; for (const p of standers) p.visible = false; } const was = lvl; lvl = null; if (was && !j.apply) { player.position.set(j.x, 0, j.z + 1.1); player.rotation.y = 0; deps.snapCam(); } } });
    if (ok === false) { if (!room) room = build(); }
  }
  function leave() {
    if (!inside) return; const p = prev;
    deps.beep(990, 0.08, 'sine', 0.03);
    transit.go(() => { if (deps.onLeave) deps.onLeave(); inside = null; room.g.visible = false; room.light.intensity = 0; deps.setBounds(p ? p.bounds : null); if (p) player.position.set(p.door.x, 0, p.door.z + 1.1); player.rotation.y = 0; prev = null; deps.snapCam(); });
  }
  function talk() {
    const { j, ow } = inside || lvl, own = lvl ? lvl.owner : room.owner, nm = ow.name.split(' ')[0] === 'Abu' ? ow.name : ow.name.split(' ')[0], m = deps.mood(j.id), E = 'Eddy Jr.';
    own.rotation.y = lvl ? Math.atan2(player.position.x - own.position.x, player.position.z - own.position.z) : Math.atan2(player.position.x - own.position.x - ox(), player.position.z - own.position.z - oz());
    const opts = [['Hoe gaat de zaak?', 'how']];
    opts.push([done(j.id, 'eat') ? 'Proeven (gehad vandaag)' : 'Proeven (op het huis)', 'eat']);
    if (m.k === 'away') opts.push([done(j.id, 'back') ? 'Kom terug (morgen weer)' : 'Kom terug naar Eddy & Zn', 'back']);
    else if (!done(j.id, 'extra')) opts.push(['Extra bestelling?', 'extra']);
    opts.push(['Tot ziens', 'bye']);
    deps.choice(ow.name, pick(ow.hi), opts.map((o) => o[0]), (i) => {
      const k = opts[i] && opts[i][1], w = pick(ow.words);
      if (k === 'how') {
        const line = { good: `${w[0].toUpperCase() + w.slice(1)}, look around. Full every evening. Since your kruiden the people come back three times a week.`, short: `Yesterday I ran out at nine, ${w}. The people in the queue were angry with me. Bring a bit more, okay?`, missed: `${w[0].toUpperCase() + w.slice(1)}, yesterday nothing came. Nothing! I made shoarma with salt and prayers. Do not do that to me again.`, bad: `Honestly, ${w}? Last bag tasted of flour. My customers have tongues, Eddy.`, away: `I buy from the Lampas now, ${w}. Their spice is bad, but it comes. Yours did not.` }[m.k] || `Good, ${w}. Good.`;
        deps.dialogue([[ow.name, line], [E, m.k === 'good' ? '(Pa would be proud. Probably. He would also complain about the price.)' : '(Mix more. Deliver on time. Noted.)']], () => { if (!done(j.id, 'how')) { mark(j.id, 'how'); if (deps.rep) deps.rep(j.id, 1, `a chat with ${ow.name}`); } });
      } else if (k === 'eat') {
        if (done(j.id, 'eat')) return deps.dialogue([[ow.name, `Again? ${w[0].toUpperCase() + w.slice(1)}, tomorrow. Your belly needs a rest. My spit too.`]]);
        mark(j.id, 'eat'); deps.beep(660, 0.08, 'triangle', 0.04);
        deps.dialogue([[ow.name, `${pick(['A kapsalon, extra cheese.', 'A döner, everything on it, sambal on the side.', 'Shoarma on a plate, with garlic sauce like in the old days.'])} On the house, ${w}.`], [ow.name, ow.story], [E, '(The spice is ours. The rest is all theirs. Not bad at all.)']]);
      } else if (k === 'extra') {
        const bid = deps.blendOf(j.id), b = BLENDS.find((x) => x.id === bid) || BLENDS[0], e = deps.econ.ensure(), have = (e.blends[b.id] && e.blends[b.id].kg) || 0, kg = (m.tr >= 60 ? 5 : 3) * K, price = Math.round(b.value * kg * 1.05 / 10) * 10;
        deps.choice(ow.name, `It is busy, ${w}. Can you bring <b>${kg} kg ${b.name}</b> today? ${fmt(price)}, cash. ${have >= kg ? '' : `<span style="color:#c33">(You have ${Math.floor(have)} kg on the shelves.)</span>`}`, [have >= kg ? `Deal (+${fmt(price)})` : 'Next time', 'No'], (n) => {
          if (n !== 0 || have < kg) return; mark(j.id, 'extra'); const bl = e.blends[b.id]; bl.kg = +(bl.kg - kg).toFixed(2); if (bl.kg <= 0.001) delete e.blends[b.id];
          deps.addMoney(price); e.trust = e.trust || {}; e.trust[j.id] = Math.min(100, (e.trust[j.id] ?? 60) + 3); deps.save(); deps.beep(880, 0.08, 'triangle', 0.05);
          deps.toast('VERKOCHT', `${kg} kg ${b.name} to ${ow.sign}: +${fmt(price)}. ${nm} trusts Eddy & Zn a little more.`, 3);
        });
      } else if (k === 'back') {
        if (done(j.id, 'back')) return deps.dialogue([[ow.name, `I said I think about it, ${w}. Tomorrow.`]]);
        const bid = deps.blendOf(j.id), b = BLENDS.find((x) => x.id === bid) || BLENDS[0], e = deps.econ.ensure(), have = (e.blends[b.id] && e.blends[b.id].kg) || 0, kg = 2 * K;
        deps.choice(ow.name, `Convince me, ${w}. The Lampas are cheap and they come every day.`, [have >= kg ? `A free sack: ${kg} kg ${b.name}, taste the difference` : `(You need ${kg} kg ${b.name} on the shelves)`, 'Laat maar'], (n) => {
          mark(j.id, 'back'); if (n !== 0 || have < kg) return;
          const bl = e.blends[b.id]; bl.kg = +(bl.kg - kg).toFixed(2); if (bl.kg <= 0.001) delete e.blends[b.id];
          e.pause = e.pause || {}; e.pause[j.id] = 0; e.trust = e.trust || {}; e.trust[j.id] = Math.max(e.trust[j.id] || 0, 40); deps.save();
          deps.dialogue([[ow.name, `${w[0].toUpperCase() + w.slice(1)}... this is the real thing. Okay. Okay! Tomorrow you deliver again. The Lampas can keep their paint bucket.`]]); deps.toast('KLANT TERUG', `${ow.sign} buys from Eddy & Zn again from tomorrow.`, 3.5);
        });
      }
    });
  }
  let inOn = false;
  function interacts() {
    if (inOn) return; inOn = true;
    deps.addInteract({ pos: () => new THREE.Vector3(ox() - 1.6, 0, oz() - 1.05), r: 1.8, enabled: () => !!inside && !deps.busy(), label: () => `${inside ? inside.ow.name : ''} · praten`, act: talk });
    deps.addInteract({ pos: () => (lvl ? lvl.owner.position : player.position), r: 2.0, enabled: () => !!lvl && !state.inDialogue, label: () => `${lvl ? lvl.ow.name : ''} · praten`, act: talk });
    deps.addInteract({ pos: () => new THREE.Vector3(ox() + 3.6, 0, oz() + RD / 2 - 0.3), r: 1.2, enabled: () => !!inside && !deps.busy(), label: () => 'Naar buiten', act: leave });
  }
  function update(dt) {
    if (lvl) { deps.animate(lvl.owner, 0, dt); for (const p of lvl.people) { deps.animate(p, 0, dt); const u = p.userData; u.eat = (u.eat || Math.random() * 6) + dt; if (u.arms && u.arms[1]) u.arms[1].rotation.x = -1.0 - Math.max(0, Math.sin(u.eat * 1.4)) * 0.5; } return; }
    if (!inside || !room) return;
    room.spit.rotation.y += dt * 0.6;
    if (room.owner) deps.animate(room.owner, 0, dt);
    for (const p of room.diners) if (p.visible) { deps.animate(p, 0, dt); const u = p.userData; u.eat = (u.eat || Math.random() * 6) + dt; if (u.arms && u.arms[1]) u.arms[1].rotation.x = -1.0 - Math.max(0, Math.sin(u.eat * 1.4)) * 0.5; }
  }
  const camFocus = (p) => new THREE.Vector3(ox() * 0.6 + p.x * 0.4, 0, (oz() - 0.4) * 0.6 + p.z * 0.4);
  const camHeight = () => RD * 1.1 + 4.2;
  return { enter, leave, update, visiting: () => lvl, inside: () => !!inside, where: () => inside, camFocus, camHeight, OWNERS, ownerOf };
}
