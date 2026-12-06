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

  // ---- a terrace on the stoep at a café or snack place (v: a wijkleven venue; face: +1 the facade looks +z, -1 it looks -z;
  // dep: how far out from the facade it may come, so the walkers keep their pavement). Left of the door, clear of it: bistro
  // tables with chairs round them, a planter at each end, a parasol over every table that opens when people sit in the sun.
  const PARA = [[0xf4f2ec, 0xc8402a], [0x2f6a3a, 0xf4f2ec], [0x1f4fa0, 0xf4f2ec], [0xc8402a, 0xf2c31a]];
  function add(v, face = 1, dep = 1.9) {
    if (!v || !/^(cafe|eten)$/.test(v.kind)) return null;
    const F = v.z - face * 0.6, cx = v.x - 2.1 * face, g = new THREE.Group(); g.position.set(cx, 0, F); g.rotation.y = face > 0 ? 0 : Math.PI; scene.add(g);
    const K = deps.kit(), IRON = 0x24302a, TOP = 0xe8e2d0, CHAIR = [0xc8402a, 0x2f6a3a, 0x3a3a3a, 0x8a5a32][(v.id.length) % 4];
    const narrow = dep < 1.5, tables = narrow ? [[-1.2, 0.5], [0.6, 0.5]] : [[-1.2, 1.0], [0.55, 1.0]], seats = [];
    const chair = (x, z, ry) => { const fx = Math.sin(ry), fz = Math.cos(ry); K.box(0.4, 0.04, 0.4, CHAIR, x, 0.45, z); K.box(0.4, 0.42, 0.04, CHAIR, x - fx * 0.2, 0.68, z - fz * 0.2, ry); for (const [a, b] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) K.box(0.03, 0.45, 0.03, IRON, x + a, 0.22, z + b); seats.push({ x, z, ry }); };
    for (const [tx, tz] of tables) {
      K.cyl(0.32, 0.32, 0.03, TOP, tx, 0.74, tz, 16); K.cyl(0.03, 0.03, 0.72, IRON, tx, 0.37, tz, 6); K.cyl(0.2, 0.2, 0.02, IRON, tx, 0.01, tz, 12);
      K.cyl(0.03, 0.03, 0.09, 0xf2c31a, tx + 0.08, 0.8, tz, 6); K.cyl(0.035, 0.03, 0.1, 0xf4f2ec, tx - 0.1, 0.81, tz + 0.05, 6); // a glass of beer and a koffie
      if (narrow) { chair(tx - 0.55, tz, Math.PI / 2); chair(tx + 0.55, tz, -Math.PI / 2); } else { chair(tx, tz - 0.55, 0); chair(tx, tz + 0.55, Math.PI); chair(tx + 0.58, tz, -Math.PI / 2); }
    }
    for (const ex of [-2.1, 1.2]) { K.box(0.5, 0.42, 0.42, 0x6a4a2a, ex, 0.21, narrow ? 0.3 : 0.45); K.geo(new THREE.IcosahedronGeometry(0.28, 0), 0x3a6a2a, ex, 0.6, narrow ? 0.3 : 0.45); } // planters with buxus
    const m = K.build(); if (m) { m.castShadow = !deps.low; g.add(m); }
    // parasols: a pole always, the canopy open or folded
    const pc = PARA[(v.id.length * 3) % PARA.length], paras = [];
    for (const [tx, tz] of tables) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.3, 6), new THREE.MeshLambertMaterial({ color: 0xe8e2d0 })); pole.position.set(tx, 1.15, tz); g.add(pole);
      const R = narrow ? 0.7 : 0.9, cm = new THREE.MeshLambertMaterial({ color: pc[0], side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }), rm = new THREE.MeshLambertMaterial({ color: pc[1], side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false });
      const open = new THREE.Mesh(new THREE.ConeGeometry(R, 0.35, 8, 1, true), cm); open.position.set(tx, 2.45, tz); g.add(open);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.01, R + 0.01, 0.1, 8, 1, true), rm); rim.position.set(tx, 2.25, tz); g.add(rim); // see-through when Eddy comes close, so the people under it show
      const shut = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.05, 1.1, 6), new THREE.MeshLambertMaterial({ color: pc[0] })); shut.position.set(tx, 1.75, tz); g.add(shut);
      paras.push({ open, rim, shut });
    }
    const b = { v, g, face, F, dep: narrow ? 1.0 : dep, cx, people: [], want: 0, seats, paras, id: `stoep:${v.id}`, on: true };
    benches.push(b);
    deps.addInteract({ pos: () => new THREE.Vector3(cx, 0, F + face * (b.dep + 0.5)), r: 1.6, enabled: () => g.visible && b.on && b.people.filter((p) => p.visible).length >= 2 && !deps.busy(),
      label: () => (used(b.id) ? 'Terras · proost' : 'Terras · geef een rondje (W 25)'), act: () => round(b) });
    return b;
  }
  // the walkers' lane past a terrace: out round it (main.js asks this for every walker on the kade and the quay)
  function lane(x, z) {
    for (const b of benches) { if (!b.on || !b.g.visible) continue; if (Math.abs(x - b.cx) > 4.6) continue;
      const edge = b.F + b.face * (b.dep + 0.45); if (b.face > 0 ? z < edge && z > b.F : z > edge && z < b.F) return edge; }
    return null;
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
    return Math.max(0, Math.min(deps.low ? 2 : 4, Math.floor(base * 1.6 + luck - 0.3)));
  }
  function seat(b, i) {
    const order = [0, 3, 1, 4, 2, 5], st = b.seats[order[i] % b.seats.length];
    const p = deps.makePerson(SITTERS[(b.v.id.length + i * 2) % SITTERS.length]); b.g.add(p); deps.sit(p, 0.47);
    p.position.set(st.x - Math.sin(st.ry) * 0.05, 0, st.z - Math.cos(st.ry) * 0.05); p.rotation.y = st.ry; p.visible = false; p.userData.cupPh = i * 2.1; b.people.push(p); return p;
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
        const h = deps.hour(); b.on = b.v.kind === 'eten' ? h >= 11 && h < 24 : h >= 9 && h < 26.5; // outside the hours the terrace is stacked inside
        b.want = b.on ? wantAt(b) : 0; for (let k = 0; k < b.g.children.length; k++) b.g.children[k].visible = b.on || b.g.children[k].isSkinnedMesh;
        const w = deps.weather(), sunny = b.want > 0 && !(h >= 21 || h < 7) && w.wet < 0.5; for (const q of b.paras) { q.open.visible = q.rim.visible = b.on && sunny; q.shut.visible = b.on && !sunny; }
        while (b.near && b.people.length < b.want && built < 1) { seat(b, b.people.length); built++; } // one new person a tick: no hitch
        b.people.forEach((p, i) => { p.visible = i < b.want; });
      }
    }
    for (const b of benches) {
      if (!b.near) continue;
      for (const p of b.people) if (p.visible) { deps.animate(p, 0, dt); const u = p.userData; u.cupPh += dt; if (u.arms && u.arms[1]) u.arms[1].rotation.x = -0.9 - Math.max(0, Math.sin(u.cupPh * 0.7)) * 0.6; }
      { const d = Math.hypot(b.g.position.x - P.x, b.g.position.z - P.z), op = d < 4 ? 0.22 : d < 9 ? 0.22 + (d - 4) / 5 * 0.5 : 0.72; for (const q of b.paras) { q.open.material.opacity = op; q.rim.material.opacity = Math.min(1, op + 0.1); } }
      if (sayCd <= 0 && !deps.busy()) { const p = b.people.find((q) => q.visible); if (p && Math.hypot(b.g.position.x - P.x, b.g.position.z - P.z) < 3.6) { sayCd = 11; const h = deps.hour(), w = deps.weather(); deps.say(p, pick(h >= 22 || h < 6 ? CHAT.nacht : CHAT[w.id] || CHAT.bewolkt), '#6a8ab0'); } }
    }
  }
  return { add, lane, geveltuin, update, get benches() { return benches; }, get gardens() { return gardens; } };
}
