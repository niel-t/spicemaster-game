// Gang variety (gameplay audit R10, design 1 "Enemy variety per gang", first slice): per-gang guns and the Lampas Flessengooier.
// mission.js calls reset() at the end of every resetFloor, chase() from a specialist's chase branch, update() once a frame.
// The ramp follows the joint's place in its act (ctx.joint in main.js: the k of the LAMPAS / NOSH / ABD tables), not the rank:
// joints 1-2 of an act stay as they were (the act's opener, and District 1 is in no act table at all).
//
// Flessengooier: a Lampas gunman who, when he cannot see you and your last-known spot is 4-10 m off, lights a bottle of frying fat
// (a flame over his hand and a fsst, 0.6 s) and lobs it there. A red ring marks the landing 0.9 s ahead. The bottle hits for a heart,
// the fat burns 3 s (a heart a second you stand in it, Lampas too). Shoot or floor him while the rag burns: the bottle drops at his feet.
//
// Vaper (Noshgey, second slice; the owner chose this over pepper spray): he sees you at 2.5-7 m, takes a deep pull (the tip of his vape
// glows, 0.6 s, a mint ring lies on the floor where you stand) and blows a cloud into the ring (0.5 s on its way). The cloud hangs 4.5 s:
// nobody sees through it, you or them (mission.js smokeAt), and standing in it your shots go wide and nothing locks on. No damage.
// Hit him during the pull and he chokes on it (2 s). One cloud per 10 s for the whole crew, however many vapers: they are never blind
// more than 45% of the time, and inside 1.6 m (thin) people do see each other, so a cloud is no place to camp.
//
// Lichtkogelman (Abdavissies, second slice): arm up and a shout (0.5 s), then a slow red flare (12 m/s, a red ring marks the landing).
// It lights a ring 6 m across for 8 s: in it you are MARKED (the hunters keep knowing where you are, searchers join the hunt, they react
// faster). Step out, or stamp it out (E on the flare, 0.6 s); in water it goes out by itself. One flare alive, one per 9 s. On a Nachtklus
// (heist.js: suspicion 2 or more) one man carries it and only fires at what a half-alerted guard is looking for: there the light counts
// as a lamp (litAt), so you are seen from further off, before any alarm.
// De Beller (De Nette Heeren, Den Kaas): he doesn't fight. Once he has seen you he stands still and phones the politie: a blue bar over his
// head fills in 6 s, and an arrow on the screen edge turns blue. Any hit breaks the call; he starts again 4 s later. When the bar is full the
// politie is there in 75 s (mission.js polStart). One in the town's first joint, two in the second: the level's bel cells say where.
// No lights: the burning patch is an additive disc plus a few fire particles (a PointLight would recompile every material, lightpool.js).
export const SPEC = { fles: { wind: 0.6, fly: 0.9, rate: 3.5, min: 4, max: 10, r: 1.3, burn: 3, score: 200 },
  vape: { wind: 0.6, fly: 0.5, rate: 10, min: 2.5, max: 7, r: 2, life: 4.5, choke: 2, thin: 1.6, spr: 2.5, spr0: 0.06, sprMax: 0.2, score: 200 },
  flare: { wind: 0.5, speed: 12, rate: 9, min: 6, max: 16, r: 3, life: 8, react: 0.7, stamp: 0.6, reach: 1.2, score: 200 },
  bel: { wind: 6, first: 1.2, again: 4, score: 250 } };
const NAME = { fles: 'FLESSENGOOIER', vape: 'VAPER', flare: 'LICHTKOGELMAN', bel: 'DE BELLER' };
// specialists per raid by joint k: none in 1-2, one in 3-4, two in 5-7, three from 8; New Game+ adds one (cap 4)
export const rampOf = (k, ngp) => Math.min(4, (k >= 8 ? 3 : k >= 5 ? 2 : k >= 3 ? 1 : 0) + (ngp ? 1 : 0));
const PISTOLS = new Set(['makarov', 'cz']), GUNMEN = new Set(['makarov', 'cz', 'shotgun']);

export function createSpecialists(c) {
  const { THREE, rng32, hashStr, player, P, sfx, beep, popup, say, banner, particle, fireM } = c;
  const S = { list: [], bottles: [], patches: [], clouds: [], flare: null, vapeCd: 0, flareCd: 0, stampT: 0, marked: false, fogged: false, tag: '', heist: false, halfT: 0, seen: {}, mix: null, n: { lit: 0, thrown: 0, countered: 0, hit: 0, burnt: 0, pulls: 0, clouds: 0, choked: 0, shots: 0, flares: 0, fizzled: 0, stamped: 0, marked: 0, dialled: 0, called: 0, hungup: 0 } }; // n: counts for play tests // mix: the weapon count after the swaps (test hook)
  const F = SPEC.fles, V = SPEC.vape, L = SPEC.flare;
  // shared meshes, made once: at most two bottles in flight, a ring each, a few patches (pooled; root changes per level)
  const bottleGeo = new THREE.SphereGeometry(0.1, 8, 6), bottleM = new THREE.MeshBasicMaterial({ color: 0x3a5a2a });
  const flameM = new THREE.MeshBasicMaterial({ color: 0xff9a2a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }), flameGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const ringGeo = new THREE.RingGeometry(F.r - 0.16, F.r, 32), discGeo = new THREE.CircleGeometry(F.r, 24);
  const ringM = new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.85, depthWrite: false }), fillM = new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.22, depthWrite: false });
  const fatTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32); // hot middle, licking edge: reads as fire from the top-down camera, not a flat disc
    gr.addColorStop(0, 'rgba(255,235,140,1)'); gr.addColorStop(0.35, 'rgba(255,150,40,0.95)'); gr.addColorStop(0.75, 'rgba(210,60,10,0.6)'); gr.addColorStop(1, 'rgba(120,20,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, r = 6 + Math.random() * 20; g.fillStyle = `rgba(255,${200 + Math.random() * 55 | 0},90,${0.25 + Math.random() * 0.3})`; g.beginPath(); g.arc(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 2 + Math.random() * 4, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const fatM = new THREE.MeshBasicMaterial({ map: fatTex, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const flat = (m) => { m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m; };
  // the vape cloud: three soft flat discs, not a pile of spheres (the camera looks straight down, and each layer is overdraw on a tablet)
  const puffTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 42, q = 12 + r() * 12, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, v = 205 + r() * 50 | 0, gr = g.createRadialGradient(x, y, 0, x, y, q); gr.addColorStop(0, `rgba(${v},${v},${v},0.55)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const puffM = new THREE.MeshBasicMaterial({ map: puffTex, color: 0xc4c0d4, transparent: true, opacity: 0.8, depthWrite: false }), puffGeo = new THREE.PlaneGeometry(2.7, 2.7); // (unit cloud: scaled by its radius)
  const mintM = new THREE.MeshBasicMaterial({ color: 0xa8ffe8, transparent: true, opacity: 0.85, depthWrite: false }), mintFillM = new THREE.MeshBasicMaterial({ color: 0xa8ffe8, transparent: true, opacity: 0.2, depthWrite: false }); // mint, not red: it doesn't hurt
  const ringOf = (r) => [new THREE.RingGeometry(r - 0.16, r, 40), new THREE.CircleGeometry(r, 32)], [vRingG, vDiscG] = ringOf(V.r), [fRingG, fDiscG] = ringOf(L.r);
  const tipM = new THREE.MeshBasicMaterial({ color: 0x7affea, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  // the flare: a red pool of light with a bright rim (the edge is the rule: outside it you are not marked), drawn additive on the floor, no lamp
  const poolTex = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'), gr = g.createRadialGradient(128, 128, 3, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,170,130,1)'); gr.addColorStop(0.1, 'rgba(255,60,40,0.85)'); gr.addColorStop(0.5, 'rgba(230,24,20,0.5)'); gr.addColorStop(0.93, 'rgba(200,10,14,0.36)'); gr.addColorStop(0.945, 'rgba(255,70,60,0.95)'); gr.addColorStop(0.985, 'rgba(255,70,60,0.95)'); gr.addColorStop(1, 'rgba(255,40,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const poolM = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }), redM = new THREE.MeshBasicMaterial({ color: 0xff3322 }), redGlowM = new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  const pistolM = new THREE.MeshBasicMaterial({ color: 0xff7a10 }), pistolG = new THREE.CylinderGeometry(0.075, 0.06, 0.42, 8);
  const phoneG = new THREE.BoxGeometry(0.09, 0.2, 0.05), phoneM = new THREE.MeshBasicMaterial({ color: 0x6ac8ff });
  // the call bar: two sprites over his head, drawn through hedges and walls, because you have to find him in time
  const barM = (color, o) => new THREE.SpriteMaterial({ color, transparent: true, opacity: o, depthTest: false, depthWrite: false }), barBackM = barM(0x0a1420, 0.8), barFillM = barM(0x6ac8ff, 1);
  const callBar = (e) => { let g = e.userData.callBar; if (!g) { g = new THREE.Group(); g.userData.kit = true; const b = new THREE.Sprite(barBackM), q = new THREE.Sprite(barFillM); b.scale.set(1.5, 0.3, 1); b.renderOrder = 20; q.renderOrder = 21; g.add(b, q); g.position.y = 2.75; e.add(g); e.userData.callBar = g; } return g; };
  const pool = { b: [], r: [], p: [], v: [], vr: [], f: [], fr: [] };
  const take = (k, make) => pool[k].pop() || make();
  const mkBottle = () => { const g = new THREE.Mesh(bottleGeo, bottleM), fl = new THREE.Mesh(flameGeo, flameM); fl.position.y = 0.14; fl.scale.setScalar(0.7); g.add(fl); g.userData.kit = true; return g; };
  const mkRing = (rg = ringGeo, dg = discGeo, rm = ringM, fm = fillM) => { const g = new THREE.Group(), ring = flat(new THREE.Mesh(rg, rm)), fill = flat(new THREE.Mesh(dg, fm)); g.add(ring, fill); g.userData.fill = fill; g.userData.kit = true; return g; };
  const mkPatch = () => { const m = flat(new THREE.Mesh(discGeo, fatM.clone())); m.userData.kit = true; return m; };
  const mkCloud = () => { const g = new THREE.Group(), m = puffM.clone(); for (const y of [0.5, 1.15, 1.75]) { const d = flat(new THREE.Mesh(puffGeo, m)); d.position.y = y; d.renderOrder = 4; d.rotation.z = y * 5; g.add(d); } g.userData.m = m; g.userData.kit = true; return g; };
  const mkFlare = () => { const g = new THREE.Group(), core = new THREE.Mesh(bottleGeo, redM), glow = new THREE.Mesh(flameGeo, redGlowM), light = flat(new THREE.Mesh(new THREE.PlaneGeometry(L.r * 2, L.r * 2), poolM)); g.add(core, glow, light); g.userData = { kit: true, glow, light }; return g; };
  const drop = (o, k) => { if (o.parent) o.parent.remove(o); pool[k].push(o); };
  const handFlame = (e) => { let fl = e.userData.specFlame; if (!fl) { fl = new THREE.Mesh(flameGeo, flameM); fl.userData.kit = true; fl.position.set(0.28, 2.05, 0.1); e.add(fl); e.userData.specFlame = fl; } return fl; };

  // the wind-ups of the new two: a prop and the right arm (the flare gun overhead, the vape to his mouth) through the character's pose hook. A held gun drives the arms (characters.js setHold), so it steps aside for that half second
  const PROP = { vape: () => { const g = new THREE.Mesh(flameGeo, tipM); g.position.set(0, 1.72, 0.42); return g; },
    flare: () => { const g = new THREE.Mesh(pistolG, pistolM), t = new THREE.Mesh(flameGeo, redGlowM); t.position.y = -0.3; g.add(t); g.position.set(0, -0.86, 0.05); return g; } };
  PROP.bel = () => { const g = new THREE.Mesh(phoneG, phoneM); g.position.set(-0.2, 1.74, 0.16); g.rotation.set(0.3, 0.5, 0.25); return g; };
  const ARMX = { flare: [-2.95, 0.08], vape: [-1.25, 1.95], bel: [-1.05, 2.25] }, ax = [1, 0, 0], armUp = {}; for (const k in ARMX) armUp[k] = (R, rot, lower, hinge) => { delete R.uarmR; delete R.farmR; delete R.handR; lower(-1, 0.62); rot('uarmR', ax, ARMX[k][0]); rot('farmR', hinge(-1), ARMX[k][1]); };
  const propOf = (e, k) => { const u = e.userData, q = u.specProp || (u.specProp = {}); if (!q[k]) { q[k] = PROP[k](); q[k].userData.kit = true; (k === 'flare' ? u.arms[0] : e).add(q[k]); } return q[k]; };
  function pose(e, k) { const u = e.userData; propOf(e, k).visible = true; if (u.hold && !u.specHold) { u.specHold = u.hold; u.hold = null; for (const g of [u.specHold.gun, u.specHold.gun2]) if (g) g.visible = false; } const q = u.ps2; if (q && q.extra !== armUp[k]) { u.specExtra = q.extra || null; q.extra = armUp[k]; } }
  function unpose(e) { const u = e.userData, h = u.specHold; for (const k in u.specProp || {}) u.specProp[k].visible = false; if (u.ps2 && (u.ps2.extra === armUp.flare || u.ps2.extra === armUp.vape || u.ps2.extra === armUp.bel)) u.ps2.extra = u.specExtra; if (!h) return; u.specHold = null;
    for (const g of [h.gun, h.gun2]) if (g) g.visible = true; if (u.foe.weapon && !u.hold) u.hold = h; else for (const g of [h.gun, h.gun2]) if (g && g.parent) g.parent.remove(g); } // lost his gun meanwhile (floored, shot): it is on the floor now, not in his hand

  function clear() {
    for (const q of S.clouds) { drop(q.g, 'v'); if (q.ring) drop(q.ring, 'vr'); } S.clouds.length = 0; douse();
    S.vapeCd = S.flareCd = S.stampT = S.halfT = 0; S.marked = S.fogged = false; S.tag = '';
    for (const b of S.bottles) { drop(b.g, 'b'); drop(b.ring, 'r'); } S.bottles.length = 0;
    for (const p of S.patches) drop(p.m, 'p'); S.patches.length = 0;
    for (const e of S.list) { const f = e.userData.foe; f.spec = null; f.specT = 0; unpose(e); dropRing(f); if (f.pers0) { f.pers = f.pers0; f.pers0 = null; } if (e.userData.specFlame) e.userData.specFlame.visible = false; if (e.userData.callBar) e.userData.callBar.visible = false; } S.list.length = 0; S.call = 0;
  }
  const gunmen = () => c.enemies.filter((e) => { const f = e.userData.foe; return (f.alive || f.pend) && !f.boss && !f.type && !f.reserve && !f.shield && GUNMEN.has(f.pend ? f.waveW : f.weapon); });
  function enlist(e, spec, cd) { const f = e.userData.foe; f.spec = spec; f.called = false; f.specT = 0; f.specCd = cd; f.specDead = false; if (spec === 'flare') { f.pers0 = f.pers; f.pers = 'careful'; } S.list.push(e); } // the flare man hangs back
  // after resetFloor: gun swaps per gang and the specialist pick (seeded on the level id, so a retry meets the same men)
  function reset(J, o) {
    clear(); S.seen = {}; S.mix = null; S.heist = !!(o && o.heist);
    for (const e of c.enemies) { const f = e.userData.foe; f.burstN = 0; f.bn = 0; }
    if (o.heist && o.heist.flare) { const m = gunmen().filter((e) => e.userData.foe.alive), r = rng32(hashStr(c.LV().id + '#flare')); if (m.length > 1) enlist(m[Math.floor(r() * m.length)], 'flare', 0); return; } // a suspicious Abdavissies night: one Lichtkogelman among the guards
    if (!J || o.heist || o.defend || o.visit) return;
    const r = rng32(hashStr(c.LV().id + '#gang')), k = J.k || 0;
    const men = gunmen();
    const arm = (e, w) => { const f = e.userData.foe; if (f.pend) f.waveW = w; else c.setFoeWeapon(e, w); f.burstN = w === 'smg' ? 4 : w === 'm16' ? 3 : 0; };
    const wOf = (e) => (e.userData.foe.pend ? e.userData.foe.waveW : e.userData.foe.weapon);
    const shuffled = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    if (k >= 3) { // the act's opener stays as it was
      if (J.gang === 'noshgey') for (const e of men) { const w = wOf(e); if (w === 'makarov') arm(e, 'cz'); else if (w === 'shotgun') arm(e, 'pump'); } // Hipsterheuvel money: CZs and pump guns
      if (J.gang === 'abdavissies') { for (const e of men) if (wOf(e) === 'makarov') arm(e, 'cz'); // smugglers' 9mm
        if (k >= 4) { const rooms = new Map(); for (const e of men) { const q = e.userData.foe.room ?? -1; rooms.set(q, [...(rooms.get(q) || []), e]); }
          for (const g of rooms.values()) if (g.length >= 2 && r() < 0.5) arm(shuffled(g)[0], 'm16'); } } // at most one M16 a room
    }
    let pick = shuffled(men.filter((e) => !e.userData.foe.pend));
    if (J.gang === 'lampas') {
      if (k >= 6) { const n = Math.max(1, Math.round(men.length / 5)); for (const e of shuffled(men).slice(0, n)) arm(e, 'smg'); pick = pick.filter((e) => wOf(e) !== 'smg'); } // 1 in 5 gunmen gets an Uzi
      const n = Math.min(rampOf(k, c.state.ngp || 0), Math.max(0, pick.length - 1)); // never the whole floor
      for (const e of pick.slice(0, n)) { const f = e.userData.foe; if (!PISTOLS.has(f.weapon)) arm(e, 'makarov'); f.burstN = 0; f.spec = 'fles'; f.specT = 0; f.specCd = 1 + r() * 2; f.specDead = false; S.list.push(e); }
    }
    if (J.gang === 'heeren') { // De Beller: the men nearest the level's bel cells, unarmed but for the phone
      const cells = (c.LV().bel || []).slice(), left = pick.slice(); for (let i = cells.length - 1; i > 0; i--) { const q = Math.floor(r() * (i + 1)); [cells[i], cells[q]] = [cells[q], cells[i]]; }
      for (const [x, z] of cells.slice(0, Math.min(k, 3) + (c.state.ngp ? 1 : 0))) { if (left.length < 2) break; const d = (e) => Math.hypot(e.position.x - c.OX() - x, e.position.z - c.Z0() - z); left.sort((p, q) => d(p) - d(q)); const e = left.shift(); c.setFoeWeapon(e, null); enlist(e, 'bel', SPEC.bel.first); }
    }
    const spec = J.gang === 'noshgey' ? 'vape' : J.gang === 'abdavissies' ? 'flare' : null;
    if (spec) { pick = pick.filter((e) => wOf(e) !== 'm16'); for (const e of pick.slice(0, Math.min(rampOf(k, c.state.ngp || 0), Math.max(0, pick.length - 1)))) { if (wOf(e) !== 'cz') arm(e, 'cz'); enlist(e, spec, 1 + r() * 2); } } // (they drop a CZ: 9mm)
    S.mix = {}; for (const e of c.enemies) { const f = e.userData.foe, w = wOf(e); if ((f.alive || f.pend) && w) S.mix[w] = (S.mix[w] || 0) + 1; } S.mix[spec || (J.gang === 'heeren' ? 'bel' : 'fles')] = S.list.length;
  }
  // a cheap line test for the lob: walls ('#') block it, counters and racks don't (it arcs over them)
  const clearArc = (ax, az, bx, bz) => { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / 0.4); for (let i = 1; i < n; i++) { const t = i / n; if (c.cellAt(ax + (bx - ax) * t, az + (bz - az) * t) === '#') return false; } return true; };
  // from the chase branch: returns the angle to face while he lights and throws (he stands), or null to chase as a gunman
  function chase(e, f, see, dt) {
    if (f.spec === 'bel') return beller(e, f, see, dt);
    if (f.spec !== 'fles') return f.spec === 'vape' ? vaper(e, f, see, dt) : f.spec === 'flare' && !S.heist ? flareman(e, f, see, dt) : null;
    f.specCd -= dt;
    if (f.specT > 0) { f.specT -= dt; const fl = handFlame(e); fl.visible = true; fl.scale.setScalar(1.7 + Math.sin(performance.now() * 0.05) * 0.4); // big enough to read on the tablet from the top-down camera
      if (f.specT <= 0) { fl.visible = false; lob(e, f.tx, f.tz); f.specCd = F.rate; }
      return Math.atan2(f.tx - e.position.x, f.tz - e.position.z); }
    if (see || f.specCd > 0 || f.seeT > 8 || f.flinch > 0 || f.dazeT > 0 || S.bottles.length >= 2 || c.P.dead) return null;
    const d = Math.hypot(f.lkx - e.position.x, f.lkz - e.position.z);
    if (d < F.min || d > F.max || !clearArc(e.position.x, e.position.z, f.lkx, f.lkz)) return null;
    f.specT = F.wind; f.tx = f.lkx; f.tz = f.lkz; S.n.lit++; // the wind-up: the rag catches (the tell), he faces the spot
    for (let i = 0; i < 3; i++) setTimeout(() => beep(2600 + i * 500, 0.18, 'sawtooth', 0.012), i * 50); // fsst
    say(e.userData.bubble, ['Frituurvet!', 'Proef dit maar!', 'Heet hè?!'][Math.floor(Math.random() * 3)], '#ff7a1a');
    if (!S.seen.fles) { S.seen.fles = true; banner('FLESSENGOOIER', 'He lobs burning frying fat where he last saw you. Step out of the red ring, or shoot him while he lights it.', 3); }
    return Math.atan2(f.tx - e.position.x, f.tz - e.position.z);
  }
  const eyes = (e) => Math.atan2(player.position.x - e.position.x, player.position.z - e.position.z);
  function beller(e, f, see, dt) { // he never comes for you: he stands and phones, and once the politie is on its way he only looks pleased
    if (f.specT > 0 || f.called || c.R().pol > 0) return eyes(e);
    if ((f.specCd -= dt) > 0 || f.flinch > 0 || f.dazeT > 0 || P.dead || c.R().cleared) return eyes(e);
    f.specT = SPEC.bel.wind; S.n.dialled++; [697, 852, 770].forEach((h, i) => setTimeout(() => beep(h * 1.6, 0.1, 'sine', 0.05), i * 130));
    say(e.userData.bubble, ['Met Van Swieten, SPOED!', 'Ja, goedenavond, politie?', 'Er loopt hier een man in SNEAKERS.', 'Eén moment meneer, ik bel even.'][Math.floor(Math.random() * 4)], '#6ac8ff');
    if (!S.seen.bel) { S.seen.bel = true; banner('DE BELLER', 'He phones the politie. Hit him before the blue bar over his head is full.', 3); }
    return eyes(e);
  }
  function callTick(dt) { let on = 0; // runs on whatever the man does: a call doesn't stop because he loses sight of you
    for (const e of S.list) { const f = e.userData.foe; if (f.spec !== 'bel') continue; const live = f.specT > 0 && f.alive && !(f.down > 0), bar = e.userData.callBar; if (bar) bar.visible = live; if (!live) continue;
      if (P.dead) continue; f.state = 'chase'; f.seeT = Math.min(f.seeT || 0, 3); f.specT -= dt; const k = 1 - Math.max(0, f.specT) / SPEC.bel.wind, g = callBar(e), q = g.children[1]; g.visible = true; g.position.set(Math.sin(e.rotation.y) * 1.0, 2.75, -Math.cos(e.rotation.y) * 1.0); /* up the screen, whichever way he faces: not on top of him */ q.scale.set(1.38 * k + 0.001, 0.18, 1); q.center.set(0.69 / (1.38 * k + 0.001), 0.5); on = Math.max(on, Math.ceil(f.specT));
      if (Math.floor((f.specT + dt) / 1.5) !== Math.floor(f.specT / 1.5)) { beep(425, 0.35, 'sine', 0.035); } // the ringing tone
      if (f.specT <= 0) { f.specT = 0; f.called = true; g.visible = false; unpose(e); S.n.called++; for (const o of S.list) { const of = o.userData.foe; if (o !== e && of.spec === 'bel' && of.specT > 0) { of.specT = 0; unpose(o); if (o.userData.callBar) o.userData.callBar.visible = false; } } say(e.userData.bubble, 'Ze komen eraan. Fijne avond.', '#6ac8ff'); c.called(e); } }
    if (on !== S.call) { S.call = on; c.hud(); } }
  const facing = (e, f) => Math.atan2(f.tx - e.position.x, f.tz - e.position.z);
  function vaper(e, f, see, dt) {
    f.specCd -= dt;
    if (f.specT > 0) { f.specT -= dt; if (f.specT <= 0) { unpose(e); puffAt(e, f.tx, f.tz); f.specCd = 1; } return facing(e, f); }
    if (!see || S.vapeCd > 0 || f.specCd > 0 || f.flinch > 0 || f.dazeT > 0 || P.dead) return null;
    const d = Math.hypot(player.position.x - e.position.x, player.position.z - e.position.z);
    if (d < V.min || d > V.max || !clearArc(e.position.x, e.position.z, player.position.x, player.position.z)) return null;
    f.tx = player.position.x; f.tz = player.position.z; pull(e); return facing(e, f);
  }
  function pull(e) { // the wind-up: the tip lights up, the ring lies where you stand now
    const f = e.userData.foe; f.specT = V.wind; S.vapeCd = V.rate; S.n.pulls++; dropRing(f);
    f.vRing = take('vr', () => mkRing(vRingG, vDiscG, mintM, mintFillM)); f.vRing.position.set(f.tx, 0.05, f.tz); f.vRing.userData.fill.scale.setScalar(0.05); c.root().add(f.vRing);
    for (let i = 0; i < 6; i++) setTimeout(() => beep(150 + i * 55, 0.13, 'sawtooth', 0.02), i * 95); beep(1500, 0.5, 'sine', 0.008); // the pull: a crackling rise
    say(e.userData.bubble, ['Mango ijs...', 'Even dampen.', 'Nul nicotine, bro.'][Math.floor(Math.random() * 3)], '#a8ffe8');
  }
  function puffAt(e, tx, tz) {
    const f = e.userData.foe, g = take('v', mkCloud); g.position.set(e.position.x, 0, e.position.z); c.root().add(g);
    S.clouds.push({ g, x0: e.position.x, z0: e.position.z, x: tx, z: tz, t: 0, r: V.r, fly: V.fly, life: V.life, ring: f.vRing, up: false }); f.vRing = null; S.n.clouds++;
    if (!S.seen.vape) { S.seen.vape = true; banner('VAPER', 'He blows a cloud into the ring: nobody sees through it and your aim goes wild inside. Step out, or hit him while he inhales.', 3.5); } // with the cloud, not the pull: the banner would cover him just when you can hit him
    for (let i = 0; i < 4; i++) setTimeout(() => beep(420 - i * 70, 0.16, 'triangle', 0.02), i * 60); // pffff
  }
  const coughAt = (x, z) => { const g = take('v', mkCloud); g.position.set(x, 0, z); c.root().add(g); S.clouds.push({ g, x, z, x0: x, z0: z, t: 0, r: 0.8, fly: 0, life: 1.2, ring: null, up: false, cough: true }); }; // a puff round his own head: only for show
  const inCloud = (x, z, give = 0) => { for (const q of S.clouds) if (q.up && Math.hypot(x - q.x, z - q.z) < q.r + give) return true; return false; };

  function flareman(e, f, see, dt) {
    f.specCd -= dt;
    if (f.specT > 0) return firing(e, f, dt);
    if (f.specCd > 0 || S.flareCd > 0 || S.flare || f.seeT > 5 || f.flinch > 0 || f.dazeT > 0 || P.dead) return null;
    return aimFlare(e, f.lkx, f.lkz) ? facing(e, f) : null; // where he sees you, or last saw you
  }
  function firing(e, f, dt) { f.specT -= dt; if (f.specT <= 0) { unpose(e); shootFlare(e, f.tx, f.tz); f.specCd = 1; } return facing(e, f); }
  function aimFlare(e, x, z) {
    const f = e.userData.foe, d = Math.hypot(x - e.position.x, z - e.position.z); if (d < L.min || d > L.max || !clearArc(e.position.x, e.position.z, x, z)) return false;
    f.tx = x; f.tz = z; f.specT = L.wind; S.flareCd = L.rate; S.n.shots++;
    say(e.userData.bubble, ['LICHT!', 'Licht op hem!', 'Daar! LICHT!'][Math.floor(Math.random() * 3)], '#ff5a4a'); beep(620, 0.12, 'square', 0.05); setTimeout(() => beep(930, 0.2, 'square', 0.05), 130); // the shout
    return true;
  }
  function shootFlare(e, tx, tz) {
    douse(); const g = take('f', mkFlare), ring = take('fr', () => mkRing(fRingG, fDiscG)); g.position.set(e.position.x, 2.4, e.position.z); g.scale.setScalar(1); g.userData.light.visible = false; g.userData.glow.scale.setScalar(2.2);
    ring.position.set(tx, 0.05, tz); ring.userData.fill.scale.setScalar(0.05); c.root().add(g, ring);
    S.flare = { g, ring, x0: e.position.x, z0: e.position.z, x: tx, z: tz, t: 0, fly: Math.max(0.5, Math.hypot(tx - e.position.x, tz - e.position.z) / L.speed), lit: false }; S.n.flares++;
    sfx('throw'); beep(1400, 0.6, 'sawtooth', 0.02); beep(90, 0.15, 'square', 0.06);
    if (!S.seen.flare) { S.seen.flare = true; banner('LICHTKOGELMAN', S.heist ? 'In the red light the guards see you like under a lamp. Stay out of it, or press E on the flare to stamp it out.' : 'In the red light they all know where you are. Step out of it, or press E on the flare to stamp it out.', 3.5); }
  }
  function douse() { const q = S.flare; if (!q) return; S.flare = null; S.stampT = 0; drop(q.g, 'f'); if (q.ring) drop(q.ring, 'fr'); }
  const fizz = () => { for (let i = 0; i < 5; i++) setTimeout(() => beep(3200 - i * 450, 0.12, 'sawtooth', 0.014), i * 45); };
  const lit = (p) => { const q = S.flare; return !!q && q.lit && Math.hypot(p.x - q.x, p.z - q.z) < L.r && clearArc(q.x, q.z, p.x, p.z); }; // the light stops at walls: next door you are not marked
  const canStamp = () => { const q = S.flare; return !!q && q.lit && !(S.stampT > 0) && !P.dead && Math.hypot(player.position.x - q.x, player.position.z - q.z) < L.reach; };
  function stamp() { if (!canStamp()) return; S.stampT = L.stamp; popup(player.position, 'STAMP...', '#ffb39a'); beep(110, 0.08, 'square', 0.06); }
  function updateNew(dt) {
    S.vapeCd -= dt; S.flareCd -= dt;
    for (const e of S.list) { const f = e.userData.foe; if (f.specT > 0 && f.spec !== 'fles') { const pr = propOf(e, f.spec), k = 1 - f.specT / SPEC[f.spec].wind; pose(e, f.spec);
      if (f.spec === 'vape') { pr.scale.setScalar(0.6 + k * 0.9 + Math.sin(performance.now() * 0.06) * 0.15); if (f.vRing) f.vRing.userData.fill.scale.setScalar(0.05 + 0.5 * k); } else if (f.spec === 'flare') pr.children[0].scale.setScalar(0.6 + k * 1.4); } }
    if (S.heist && S.flareCd <= 0 && !S.flare) { // a Nachtklus: somebody heard something. Half a breath later the flare goes where he is looking
      const o = c.enemies.find((e) => { const f = e.userData.foe; return f.alive && !(f.down > 0) && f.state === 'search'; }), e = S.list[0], f = e && e.userData.foe; S.halfT = o ? S.halfT + dt : 0;
      if (o && S.halfT > 0.6 && f && f.alive && !(f.down > 0) && f.state !== 'chase' && !(f.specT > 0) && !P.dead) aimFlare(e, o.userData.foe.sx, o.userData.foe.sz); }
    for (let i = S.clouds.length - 1; i >= 0; i--) { const q = S.clouds[i]; q.t += dt; const k = q.fly ? Math.min(1, q.t / q.fly) : 1, m = q.g.userData.m;
      q.g.position.set(q.x0 + (q.x - q.x0) * k, 0, q.z0 + (q.z - q.z0) * k);
      if (k >= 1 && !q.up && !q.cough) { q.up = true; if (q.ring) { drop(q.ring, 'vr'); q.ring = null; } c.smokeAt(q.x - c.OX(), q.z - c.Z0(), q.r, q.life); }
      if (q.ring) q.ring.userData.fill.scale.setScalar(0.55 + 0.45 * k);
      const a = q.t - q.fly, left = q.life - a, grow = q.up || q.cough ? Math.min(1, 0.45 + a * 2.2) : 0.25 + 0.2 * k; q.g.scale.set(q.r * grow, 1, q.r * grow);
      m.opacity = 0.8 * Math.min(1, 0.5 + q.t * 2, Math.max(0, left * 1.8)); q.g.children.forEach((d, j) => { d.rotation.z += dt * (0.25 - j * 0.2); });
      if (left <= 0) { drop(q.g, 'v'); S.clouds.splice(i, 1); } }
    const q = S.flare; if (q) { q.t += dt; const u = q.g.userData, k = Math.min(1, q.t / q.fly);
      if (!q.lit) { q.g.position.set(q.x0 + (q.x - q.x0) * k, 2.4 * (1 - k) + 6 * k * (1 - k) + 0.1, q.z0 + (q.z - q.z0) * k); q.ring.userData.fill.scale.setScalar(0.05 + 0.95 * k);
        if (Math.random() < dt * 22) particle(redM, q.g.position.x, q.g.position.y, q.g.position.z, (Math.random() - 0.5), 2, (Math.random() - 0.5), 0.1 + Math.random() * 0.08, 0.45, 'fire');
        if (k >= 1) { drop(q.ring, 'fr'); q.ring = null; q.g.position.set(q.x, 0.06, q.z); if (c.cellAt(q.x, q.z) === '~') { S.n.fizzled++; popup(q.g.position, 'TSSSS...', '#9fd3ff'); fizz(); douse(); } // in the water: out
          else { q.lit = true; q.t = 0; u.light.visible = true; u.light.position.y = -0.012; fizz(); c.alertNoise(new THREE.Vector3(q.x, 0, q.z), S.heist ? 5 : 12); } } }
      else { const left = L.life - q.t, fl = 0.9 + Math.sin(q.t * 31) * 0.06 + Math.sin(q.t * 47) * 0.05; u.light.scale.setScalar(1); poolM.opacity = 0.85 * fl * Math.min(1, left * 1.5); u.glow.scale.setScalar(1.8 + fl);
        if (Math.random() < dt * 9) particle(redM, q.x, 0.2, q.z, (Math.random() - 0.5) * 3, 2 + Math.random() * 2, (Math.random() - 0.5) * 3, 0.06 + Math.random() * 0.05, 0.4, 'fire');
        if (S.stampT > 0) { if (P.dead || Math.hypot(player.position.x - q.x, player.position.z - q.z) > L.reach + 0.3) S.stampT = 0; // walked off it
          else { const was = S.stampT; S.stampT -= dt; if (was > 0.3 && S.stampT <= 0.3) beep(100, 0.08, 'square', 0.06); if (S.stampT <= 0) { S.n.stamped++; popup(player.position, 'UIT!', '#b9d46e', true); beep(80, 0.12, 'square', 0.08); fizz(); douse(); } } }
        if (S.flare && left <= 0) douse(); } }
    // what it does to Eddy
    const pp = player.position, on = !P.dead && lit(pp), fog = !P.dead && inCloud(pp.x, pp.z);
    if (on && !S.marked) { S.n.marked++; popup(pp, 'MARKED!', '#ff5a4a', true); beep(880, 0.08, 'square', 0.04); } S.marked = on; S.fogged = fog;
    if (on) for (const e of c.enemies) { const f = e.userData.foe; if (!f.alive || f.down > 0 || !e.visible) continue;
      if (f.state === 'search') { if (S.heist) { f.sx = pp.x; f.sz = pp.z; } else { f.state = 'chase'; f.react = Math.max(f.react, 0.6); f.seeT = 3; f.path = null; f.argue = null; } } // no more searching: he comes (a Nachtklus: he walks to the light, and may still not see you)
      if (f.state === 'chase') { f.lkx = pp.x; f.lkz = pp.z; f.seeT = Math.min(f.seeT, 3); } } // and nobody who hunts you loses you (6 s without sight would)
    const tag = (on ? 'MARKED' : '') + (fog ? 'VAPE' : ''); if (tag !== S.tag) { S.tag = tag; c.hud(); }
  }
  function lob(e, tx, tz) {
    const g = take('b', mkBottle), ring = take('r', mkRing), root = c.root(), y0 = 1.9;
    g.position.set(e.position.x, y0, e.position.z); ring.position.set(tx, 0.05, tz); ring.userData.fill.scale.setScalar(0.05); root.add(g, ring);
    S.bottles.push({ g, ring, x0: e.position.x, z0: e.position.z, tx, tz, t: 0, y0 }); sfx('throw'); S.n.thrown++;
  }
  function patchAt(x, z) {
    const m = take('p', mkPatch); m.position.set(x, 0.045, z); m.scale.setScalar(1); c.root().add(m); S.patches.push({ m, x, z, t: 0, burnT: {} });
    sfx('glass'); beep(70, 0.35, 'sawtooth', 0.07); beep(140, 0.25, 'square', 0.04); // the smash and the whoomp
    for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, v = 1 + Math.random() * 3; particle(fireM[i % 3], x, 0.3, z, Math.cos(a) * v, 1 + Math.random() * 3, Math.sin(a) * v, 0.08 + Math.random() * 0.1, 0.3 + Math.random() * 0.4, 'fire'); }
    c.alertNoise(new THREE.Vector3(x, 0, z), 6);
  }
  const dropRing = (f) => { if (f.vRing) { drop(f.vRing, 'vr'); f.vRing = null; } };
  function spoil(e, f) { // the counters: hit during the pull he chokes on his own cloud; hit with the arm up the flare never goes
    unpose(e); dropRing(f); if (f.spec === 'bel') { S.n.hungup++; f.specCd = SPEC.bel.again; if (e.userData.callBar) e.userData.callBar.visible = false; popup(e.position, f.alive ? 'OPGEHANGEN!' : 'GESPREK BEËINDIGD', '#6ac8ff', true); beep(180, 0.2, 'square', 0.05); return; }
    if (f.spec === 'vape') { S.n.choked++; if (f.alive) { f.dazeT = Math.max(f.dazeT || 0, V.choke); } coughAt(e.position.x, e.position.z); popup(e.position, 'UCHE UCHE!', '#a8ffe8', true); for (let i = 0; i < 3; i++) setTimeout(() => beep(190 - i * 20, 0.09, 'sawtooth', 0.05), i * 170); }
    else { S.n.countered++; popup(e.position, 'GEEN LICHT!', '#ffb39a'); }
  }
  const inPatch = (p, o) => Math.hypot(o.position.x - p.x, o.position.z - p.z) < F.r * 0.92;
  function update(dt) {
    const R = c.R(); callTick(dt); updateNew(dt);
    for (const e of S.list) { const f = e.userData.foe;
      if (f.specT > 0 && (!f.alive || f.down > 0 || f.flinch > 0 || f.dazeT > 0)) { f.specT = 0; if (f.spec !== 'fles') { spoil(e, f); continue; } if (e.userData.specFlame) e.userData.specFlame.visible = false; patchAt(e.position.x, e.position.z); popup(e.position, 'EIGEN VET!', '#ff9a2a'); S.n.countered++; } // the counter: hit while the rag burns, the bottle drops at his feet
      if (f.spec !== 'bel' && f.specT > 0 && ((f.state !== 'chase' && !S.heist) || P.dead)) { f.specT = 0; if (f.spec === 'fles') handFlame(e).visible = false; else { unpose(e); dropRing(f); } } // lost the chase mid wind-up: the rag goes out
      if (!f.alive && !f.specDead) { f.specDead = true; R.score += F.score; popup(e.position, NAME[f.spec] + ' +W ' + F.score, '#ff9a2a'); } }
    for (let i = S.bottles.length - 1; i >= 0; i--) { const b = S.bottles[i]; b.t += dt; const k = Math.min(1, b.t / F.fly);
      b.g.position.set(b.x0 + (b.tx - b.x0) * k, b.y0 * (1 - k) + 3.2 * k * (1 - k) + 0.05, b.z0 + (b.tz - b.z0) * k); b.g.rotation.x += dt * 12;
      b.ring.userData.fill.scale.setScalar(0.05 + 0.95 * k); b.ring.children[0].material.opacity = 0.6 + 0.35 * Math.sin(b.t * 30);
      if (k >= 1) { drop(b.g, 'b'); drop(b.ring, 'r'); S.bottles.splice(i, 1); patchAt(b.tx, b.tz);
        const p = S.patches[S.patches.length - 1]; if (inPatch(p, player)) { S.n.hit++; const dx = player.position.x - b.tx, dz = player.position.z - b.tz, l = Math.hypot(dx, dz) || 1; c.hurtPlayer([dx / l * 0.3, dz / l * 0.3], 'fles'); } } }
    for (let i = S.patches.length - 1; i >= 0; i--) { const p = S.patches[i]; p.t += dt; const left = F.burn - p.t;
      p.m.material.opacity = (0.8 + Math.sin(p.t * 23) * 0.1 + Math.sin(p.t * 37) * 0.08) * Math.min(1, left * 2); p.m.scale.setScalar(1 + Math.sin(p.t * 17) * 0.03); p.m.rotation.z += dt * 0.6;
      if (Math.random() < dt * 10) { const a = Math.random() * 6.28, rr = Math.sqrt(Math.random()) * F.r * 0.85; particle(fireM[i % 2], p.x + Math.cos(a) * rr, 0.1, p.z + Math.sin(a) * rr, 0, 2 + Math.random() * 1.5, 0, 0.09 + Math.random() * 0.08, 0.35, 'fire'); }
      if (!P.dead && inPatch(p, player)) { if (P.invT <= 0) S.n.burnt++; const dx = player.position.x - p.x, dz = player.position.z - p.z, l = Math.hypot(dx, dz) || 1; c.hurtPlayer([dx / l * 0.3, dz / l * 0.3], 'fles'); } // a heart a second: hurtPlayer's own 1.1 s grace sets the pace
      for (const e of c.enemies) { const f = e.userData.foe; if (!f.alive || !e.visible || f.down > 0 || !inPatch(p, e)) continue; // it burns Lampas too
        if ((p.burnT[f.id] || 0) <= p.t) { p.burnT[f.id] = p.t + 1; c.hitEnemy(e, 'fles', [e.position.x - p.x || 0.01, e.position.z - p.z || 0.01].map((v) => v / (Math.hypot(e.position.x - p.x, e.position.z - p.z) || 1)), 1); popup(e.position, 'HEET!', '#ff9a2a'); } }
      if (left <= 0) { drop(p.m, 'p'); S.patches.splice(i, 1); } }
  }
  // an Uzi or M16 man fires in bursts (4 / 3 rounds) with a pause, not one long stream (the Uzi's ecd is the player's fire rate)
  const shotCd = (f, base) => (!f.burstN || !(f.weapon === 'smg' || f.weapon === 'm16') ? base : (f.bn = ((f.bn | 0) + 1) % f.burstN) ? Math.min(base, 0.16) : 1.7); // (a dropped Uzi picked up by a Makarov man stays single shots)
  // what mission.js asks: Eddy's spread and lock in the cloud, sight at arm's length in it, the light for litAt, their reaction while he is marked, the word next to the hearts
  const spread = (s) => (S.fogged ? Math.min(s * V.spr + V.spr0, s + V.sprMax) : s), thin = (x, z, d) => d < V.thin && inCloud(x, z, 0.75);
  const tag = () => (S.marked ? ' <span style="color:#ff5a4a;font-size:12px">MARKED</span>' : '') + (S.fogged ? ' <span style="color:#a8ffe8;font-size:12px">VAPE · CAN\'T AIM</span>' : '') + (S.call ? ` <span style="color:#6ac8ff;font-size:12px">DE BELLER ${S.call} S</span>` : '');
  return { SPEC, reset, chase, update, clear, shotCd, spread, thin, lit, canStamp, stamp, tag, wind: firing, reactX: () => (S.marked ? L.react : 1), get fogged() { return S.fogged; }, get marked() { return S.marked; }, get clouds() { return S.clouds; }, get flare() { return S.flare; }, get cds() { return { vape: S.vapeCd, flare: S.flareCd }; }, debugPull: (i, x, z) => { const e = c.enemies[i], f = e.userData.foe; f.state = 'chase'; f.tx = x; f.tz = z; pull(e); }, debugFlare: (i, x, z) => shootFlare(c.enemies[i], x, z), get mix() { return S.mix; }, get list() { return S.list; }, get bottles() { return S.bottles; }, get patches() { return S.patches; }, get n() { return S.n; }, debugLob: (i, x, z) => lob(c.enemies[i], x, z), debugThrow: (i, x, z) => { const e = c.enemies[i], f = e.userData.foe; f.state = 'chase'; f.specT = F.wind; f.tx = x; f.tz = z; S.n.lit++; } };
}
