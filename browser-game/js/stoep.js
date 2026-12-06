// Stoepleven (2026-12-06, the game-designer pass: "nobody sits, queues or hangs about"). Two Amsterdam things on the pavements:
//   bankjes  every café and snack place in the buurten, on the Komijnstraat and in the districts (js/wijkleven.js venues)
//            gets a bench against the facade with a little side table and a pot of geraniums. Who sits there follows
//            the weather and the clock (js/kaasweer.js, js/klok.js): full in the sun, a brave one under a blanket in the
//            frost, empty in a downpour, a late pair after ten. They chat as Eddy walks past, and once a day per bench he can
//            buy the terrace a round (een rondje geven, W 25): the buurt likes him a bit more (js/buurtrep.js).
//   geveltuintjes  the strips of soil against the house fronts where stokrozen grow up the wall: tall and flowering in
//            summer, green in spring, brown stalks in autumn, cut back in winter (shared materials, retinted per season).
// deps: THREE, scene, player, kit(), makePerson(look), sit(p, y), animate(p, v, dt), say(p, text, col), addInteract,
//       dialogue, toast, busy(), state, addMoney, rep(townKey, d, why), hour(), weather() -> { id, out, wet }, season() -> id,
//       day(), hidden() (a mission is on), low (phone)
import { mk } from './buurtfolk.js';

const S = (o) => mk({ calm: 0.9, ...o });
const SITTERS = [
  S({ fem: 1, skin: 0xf2d0b8, hair: 0xc89a5a, hs: 'long', body: 'slim', shirt: 0x5a7a9a, jacket: 0x3a4a5a, pants: 0x2a2a30 }),
  S({ skin: 0xe8b896, hair: 0x6a4a2a, hs: 'normal', beard: 0x5a3a20, body: 'stocky', shirt: 0xe8e0c8, jacket: 0x6a5a3a, pants: 0x3a3428 }),
  S({ fem: 1, skin: 0xc8946a, hair: 0x1a1210, hs: 'curly', body: 'slim', shirt: 0xd86a3a, pants: 0x2a3a5a }),
  S({ skin: 0xf0c8a8, hair: 0xd8d4cc, hs: 'normal', glasses: 1, body: 'big', shirt: 0x7a8a6a, jacket: 0x4a4a3a, pants: 0x4a4a4a, hat: 'fedora', hatC: 0x3a3a3a }),
  S({ fem: 1, skin: 0xf0c0a0, hair: 0xe8c860, hs: 'big', body: 'stocky', shirt: 0xc85a7a, pants: 0x3a3a40, skirt: 0x3a3a40 }),
  S({ skin: 0xd8a880, hair: 0x2a1a10, hs: 'buzz', stubble: 1, body: 'slim', shirt: 0x2a2a2a, jacket: 0x8a6a4a, pants: 0x3a3a40, hat: 'beanie', hatC: 0x8a2a2a }),
];
const CHAT = {
  zon: ['Eindelijk terrasweer!', 'Nog een witbiertje?', 'Zon op je bakkes, man.', 'Ik zit hier tot de zon weg is. Of het bier.'],
  bewolkt: ['Droog is droog. Terras is terras.', 'Biertje? Het is ergens vijf uur.'],
  motregen: ['Dit is geen regen. Dit is vocht.', 'Ik zit onder de luifel. Bijna droog.'],
  vorst: ['Deken om, koffie erbij. Terras is terras.', 'Mijn bier bevriest. Gezellig!'],
  sneeuw: ['Sneeuw op mijn bitterbal. Prachtig.'],
  hitte: ['Dertig graden. Nog één, dan ga ik zwemmen in de gracht.', 'Ik smelt. Proost.'],
  mist: ['Ik zie de overkant niet. Scheelt weer zwaaien.'],
  nacht: ['Nog eentje dan.', 'Laatste ronde. Echt de laatste.', 'Wie fietst er naar huis? Niemand.'],
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
// stokrozen per season: flower colour (null = no flowers), stalk colour, stalk height
const SEASON_LOOK = { zomer: [0xe8628a, 0x4a7a3a, 1], lente: [null, 0x5a8a3a, 0.55], herfst: [null, 0x8a6a3a, 0.8], winter: [null, 0x6a5a40, 0.22] };

export function createStoep(deps) {
  const { THREE, scene, player, state } = deps;
  const benches = [], gardens = [];
  let sayCd = 0, tick = 0, season = '';
  const stalkMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, color: 0x4a7a3a });
  const flowerMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, color: 0xe8628a });
  const used = (id) => { const d = deps.day(); if (!state.stoep || state.stoep.day !== d) state.stoep = { day: d, done: {} }; return !!state.stoep.done[id]; };

  // ---- a bench against the facade at a café or snack place (v: a wijkleven venue; face: +1 the facade looks +z, -1 it looks -z)
  function add(v, face = 1) {
    if (!v || !/^(cafe|eten)$/.test(v.kind)) return null;
    const F = v.z - face * 0.6, bx = v.x - 1.95 * face, K = deps.kit(), g = new THREE.Group(); g.position.set(bx, 0, F); g.rotation.y = face > 0 ? 0 : Math.PI; scene.add(g);
    const WOOD = 0x8a5a32, IRON = 0x1e3a2a;
    K.box(1.7, 0.06, 0.4, WOOD, 0, 0.45, 0.3); K.box(1.7, 0.36, 0.05, WOOD, 0, 0.72, 0.1); // seat and back against the wall
    for (const s of [-0.78, 0.78]) { K.box(0.05, 0.45, 0.38, IRON, s, 0.22, 0.3); K.box(0.05, 0.6, 0.05, IRON, s, 0.62, 0.12); }
    K.cyl(0.2, 0.2, 0.03, 0xe8e2d0, 1.15, 0.6, 0.32, 14); K.cyl(0.025, 0.025, 0.6, IRON, 1.15, 0.3, 0.32, 6); K.cyl(0.14, 0.14, 0.02, IRON, 1.15, 0.01, 0.32, 10); // the bistro table at the end
    K.cyl(0.16, 0.12, 0.3, 0xb8643a, -1.15, 0.15, 0.22, 10); for (let i = 0; i < 5; i++) K.box(0.09, 0.09, 0.09, i % 2 ? 0xd8202a : 0x3a6a2a, -1.15 + Math.cos(i * 1.3) * 0.08, 0.36 + (i % 2) * 0.05, 0.22 + Math.sin(i * 1.3) * 0.08); // geraniums
    const m = K.build(); if (m) { m.castShadow = !deps.low; g.add(m); }
    const b = { v, g, face, people: [], want: 0, id: `stoep:${v.id}` };
    benches.push(b);
    deps.addInteract({ pos: () => new THREE.Vector3(bx, 0, F + face * 1.3), r: 1.4, enabled: () => g.visible && b.people.filter((p) => p.visible).length >= 2 && !deps.busy(),
      label: () => (used(b.id) ? 'Terras · proost' : 'Terras · geef een rondje (W 25)'), act: () => round(b) });
    return b;
  }
  function round(b) {
    if (used(b.id)) { deps.dialogue([['Het terras', pick(['Proost, Eddy!', 'Op Freddy\'s zoon!', 'Weer eentje? Nee hoor, morgen weer.'])]]); return; }
    if (state.money < 25) { deps.toast('GEEN GELD', 'A round for the terrace is W 25.', 2); return; }
    deps.addMoney(-25); state.stoep.done[b.id] = 1; if (deps.rep) deps.rep(b.v.key, 3, `bought a round at ${b.v.name}`); if (deps.save) deps.save();
    deps.dialogue([['Eddy Jr.', 'Rondje van de zaak! Of nou ja, van Eddy & Zn.'], ['Het terras', pick(['PROOST! Op de kruidenkoning!', 'Ha! Die zoon van Freddy, die is goed.', 'Gezellig! Nog eentje en we kopen allemaal kruiden bij jou.'])]]);
    for (const p of b.people) if (p.visible) deps.say(p, pick(['Proost!', 'Op Eddy!', 'Lekker!']), '#5a9a3a');
  }
  // how many sit there now: weather, clock, and a little luck per bench and hour so it doesn't flicker
  function wantAt(b) {
    const h = deps.hour(), w = deps.weather(), hb = Math.floor(h);
    if (b.v.kind === 'eten' && (h < 11 || h >= 24)) return 0;
    if (h < 9 || h >= 26.5) return 0;
    if (w.wet >= 1 || w.id === 'storm') return 0; // buien, storm: everybody inside
    const night = h >= 22 || h < 6;
    let base = night ? 1.2 : (w.id === 'zon' || w.id === 'hitte' ? 2.6 : 1.6) * w.out;
    if (w.id === 'vorst' || w.id === 'sneeuw') base = 0.9;
    const luck = ((b.v.id.length * 31 + hb * 17 + deps.day() * 7) % 10) / 10;
    return Math.max(0, Math.min(deps.low ? 1 : 2, Math.floor(base + luck - 0.4)));
  }
  function seat(b, i) {
    const p = deps.makePerson(SITTERS[(b.v.id.length + i * 2) % SITTERS.length]); b.g.add(p); deps.sit(p, 0.47);
    p.position.set(-0.45 + i * 0.75, 0, 0.36); p.rotation.y = 0; p.visible = false; p.userData.cupPh = i * 2.1; b.people.push(p); return p;
  }

  // ---- geveltuintjes: stokrozen in a strip against the facade, from x0 to x1 at the facade line z (face as above)
  function geveltuin(spots, z, face = 1) {
    if (!spots.length) return null;
    const KS = deps.kit(), KF = deps.kit();
    for (const [x, seed] of spots) {
      const n = 3 + (seed % 3);
      KS.box(0.9, 0.06, 0.32, 0x5a4232, x, 0.03, z + face * 0.18); // the open tile with soil
      for (let i = 0; i < n; i++) { const sx = x - 0.35 + i * 0.7 / Math.max(1, n - 1), hgt = 1.3 + ((seed * 7 + i * 13) % 9) / 10, sz = z + face * (0.12 + (i % 2) * 0.1);
        KS.box(0.04, hgt, 0.04, 0xffffff, sx, hgt / 2, sz); KS.box(0.22, 0.03, 0.12, 0xd8ffd0, sx, hgt * 0.35, sz, i);
        for (let k = 0; k < 4; k++) KF.box(0.11, 0.09, 0.11, k % 2 ? 0xffffff : 0xffe0e8, sx + (k % 2 ? 0.05 : -0.05), hgt * (0.62 + k * 0.1), sz + face * 0.04); }
    }
    const g = new THREE.Group(); scene.add(g);
    const ms = KS.build(stalkMat), mf = KF.build(flowerMat); if (ms) { ms.castShadow = false; g.add(ms); } if (mf) { mf.castShadow = false; g.add(mf); }
    const gd = { g, ms, mf }; gardens.push(gd); applySeason(gd); return g;
  }
  function applySeason(gd) { const L = SEASON_LOOK[season] || SEASON_LOOK.zomer; if (gd.ms) gd.ms.scale.y = L[2]; if (gd.mf) { gd.mf.visible = !!L[0]; gd.mf.scale.y = L[2]; } }

  function update(dt) {
    sayCd -= dt; tick -= dt;
    const P = player.position, hide = deps.hidden && deps.hidden();
    if (tick <= 0) { tick = 0.6;
      const s = deps.season(); if (s !== season) { season = s; const L = SEASON_LOOK[s] || SEASON_LOOK.zomer; stalkMat.color.setHex(L[1]); if (L[0]) flowerMat.color.setHex(L[0]); for (const gd of gardens) applySeason(gd); }
      let built = 0;
      for (const b of benches) {
        const d = Math.hypot(b.g.position.x - P.x, b.g.position.z - P.z);
        b.near = d < 55 && !hide; b.g.visible = d < 95 && !hide;
        if (!b.g.visible) continue;
        b.want = wantAt(b);
        while (b.near && b.people.length < b.want && built < 1) { seat(b, b.people.length); built++; } // one new person a tick: no hitch
        b.people.forEach((p, i) => { p.visible = i < b.want; });
      }
    }
    for (const b of benches) {
      if (!b.near) continue;
      for (const p of b.people) if (p.visible) { deps.animate(p, 0, dt); const u = p.userData; u.cupPh += dt; if (u.arms && u.arms[1]) u.arms[1].rotation.x = -0.9 - Math.max(0, Math.sin(u.cupPh * 0.7)) * 0.6; }
      if (sayCd <= 0 && !deps.busy()) { const p = b.people.find((q) => q.visible); if (p && Math.hypot(b.g.position.x - P.x, b.g.position.z - P.z) < 3.6) { sayCd = 11; const h = deps.hour(), w = deps.weather(); deps.say(p, pick(h >= 22 || h < 6 ? CHAT.nacht : CHAT[w.id] || CHAT.bewolkt), '#6a8ab0'); } }
    }
  }
  return { add, geveltuin, update, get benches() { return benches; }, get gardens() { return gardens; } };
}
