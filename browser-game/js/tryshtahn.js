// Tryshtahn Auto, rebuilt (Tristan 2026-11-30): "add to the story line on the car sales guy, redesign his building, a logo
// and an interior". The round glass pavilion with bunting, twelve metres back on an empty plot, is gone. In its place, on
// the building line between the canal houses: an Amsterdam School garage from the twenties. Dark red brick, a round corner
// tower with the name running down it, a tiled name band, steel shop windows with little panes, an open roll door to the
// werkplaats (the order cars now drive straight in: js/autobestel.js BOX), iron gates in the alleys either side, a flag on
// a bracket, and the logo painted big on the flat roof (the street camera looks down on it). The logo itself is in js/buurtlogos.js ('dealer').
// Inside, all walkable, the upper walls and the roof fold away like Club Monique:
//   · the showroom: black-and-white marble, the Kombi, the Zuidwester and (2026-12-08) the Uruskaas on turntables, the
//     golden Phantom on a podium behind a velvet rope, Tryshtahn behind a round desk in the tower. Since 2026-12-08 the
//     building runs 9 m deeper (BACK) so the turntables stand clear of every door;
//   · his office: herringbone parquet, the desk, the safe, the key cabinet, "Verkoper van het Jaar 2004";
//   · aftersales (the Papierkamer until 2026-12-08): Smeerkees the Naknik sells parts and upgrades for Eddy's own cars
//     (js below: AFTER). Before that it was "lots of paperwork" (venues.js, 2026-11-24): archive cabinets, the fax, the coffee
//     machine that costs W 2;
//   - the werkplaats: a two-post lift with a car up in the air, the tool wall, tyres.
// The story (state.dealer.story = { s, d, ... }), on top of the immigrant price and the car orders (js/autobestel.js):
//   1. Neef Bryan: the one who actually sells the cars (Neon Vice's Victory Vic Velour). From Volendam, so he gets the
//      local price. Of course he does. Two fingers up.
//   2. De Keuring: an inspector of the KDW (the Kaaslandse Dienst Wegverkeer) walks in for the papers of the three cars.
//      Tryshtahn stalls him with stroopwafels; Eddy has 100 seconds to find three kentekenbewijzen somewhere in the building.
//   3. Het Gouden Phantom: Rank Kruidenhandelaar. The Phantom was never paid for. The deurwaarder comes in the morning.
//      Eddy drives it out through the glass doors, down the kade, to the kerb outside his own warehouse, where it goes
//      under a dekzeil. Next time in the showroom: the deurwaarder at the empty podium.
//   4. Ereburger: once Tryshtahn pays local price for orders (8 cars, Kruidenbaron): a framed certificate, the Phantom
//      is Eddy's, and the showroom finally sells to him at the local price.
//   From beat 2 the "financing department" opens: the Kombi and the Zuidwester can be bought (immigrant price, local after
//   beat 4). Bought cars wait in Eddy's two bays at the kerb in front of the showroom and drive like any car.
//
// deps: THREE, scene, box, cyl, lam, canvasTex, signTex, solid, addInteract, player, state, dialogue, choice, toast, beep,
//       addMoney, save(), day(), makePerson(look, scale), animate(p, dt), passerBy(seed), makeCar(opts), orders() (autobestel),
//       fiets(), politie(), rank(), chats(), refresh(), stats(), fadeHi (bool), LOOK_T (Tryshtahn's look)

import { logoImages } from './buurtlogos.js';
import { hex01 } from './characters.js';
import { kit, mergeStatic } from './richtex.js';
import { PORSJEE } from './henk.js';
import { FANCY_CARS } from './shoarma.js'; // (2026-12-08) the Uruskaas on the third turntable: De Zandwijk's lofted model
import { createJelle } from './jelle.js'; // (2026-12-19) Jelle picks up his Svea 950 and leaves the driver door at the roll door: once, in the werkplaats
import { M as MX } from './schaal.js'; // (2026-12-06) fixed money x M (named MX here: M is the car model in this file): rewards and car prices

export const PLOT = { x0: 52, x1: 80, z0: -36, z1: -6.5 };
// The garage is drawn in its own frame (the numbers below) and stands DZ metres further towards the street, its facade on
// the building line of the north row (z -6.5) between the canal houses. Solids, interact spots and people get +DZ.
const DZ = 12.5;
// (2026-12-08, Tristan: "the showroom is cramped, the turntables block the doors") the building runs BACK metres deeper into
// the empty yard: the showroom gets all of it, the office, the Papierkamer and the back of the werkplaats move back with their
// furniture (KB/solB/V3B below draw at their old numbers, BACK further back).
const BACK = 9;
const BLD = { x0: 53.5, x1: 78.5, z0: -35 - BACK, z1: -19, h: 7.2, band: 3.4 }; // the garage; the ground floor is band high
const SR = { x0: 53.8, x1: 70.6, z0: -27.6 - BACK, z1: -19.15 }; // showroom (16.8 x 17.45 m)
const OF = { x0: 53.8, x1: 61.6, z0: -34.7 - BACK, z1: -27.9 - BACK }; // Tryshtahn's office
const PK = { x0: 61.9, x1: 70.6, z0: -34.7 - BACK, z1: -27.9 - BACK }; // aftersales (the Papierkamer until 2026-12-08)
const WP = { x0: 70.9, x1: 78.2, z0: -34.7 - BACK, z1: -19.15 }; // werkplaats
const OFD = { x0: 59.0, x1: 60.4 }, PKD = { x0: 64.1, x1: 65.5 }, WPD = { z0: -22.9, z1: -20.1 }; // the doors off the showroom: office and aftersales behind the podium, the werkplaats in the front corner
const TOWER = { x: 55.5, z: -21, r: 2, h: 11.5 }; // set into the corner: its round front just touches the building line
const DOOR = { x0: 60.05, x1: 64.45 }, ROLL = { x0: 71.6, x1: 77.6 };
const PODIUM = { x: 62.25, z: -29.6 }; // the Phantom, centre stage, a straight run out of the glass doors
// the cars for sale, each on its own turntable: two rows either side of the podium, nothing in front of a door
const BO = { x0: 53.8, x1: 58.4, z0: -36.6, z1: -30.4, dx0: 56.6, dx1: 57.8, dx: 55.6, dz: -33.5, bx: 54.75, ex: 57.0 }; // Bryan's office: walls, door gap, desk, where he and Eddy stand
const TT = { kombi: { x: 56.9, z: -25.6 }, zuid: { x: 67.6, z: -25.6 }, urus: { x: 67.6, z: -31.6 } };
export const OWN_BAYS = [{ x: 55.4, z: -2.4 }, { x: 67.8, z: -2.4 }, { x: 83.0, z: -2.4 }]; // Eddy's bays at the kerb (world; occasions in the first two until he buys), clear of the glass doors and the roll door; the third past the roll door
export const HIDE = { x0: -11.6, x1: -5.4, z0: -3.8, z1: -1.0, x: -8.5, z: -2.4 }; // the kerb outside Eddy's warehouse: the Phantom's hiding place
const INK = '#2a1a10';

const fmt = (n) => 'W ' + Math.round(n).toLocaleString('nl-NL');
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// Bryan's extras, painted over the finished sheets (512 px): the gel shine and the aviators, and the open shirt with the gold
const BRY = { ey: 182, my: 266 }; // eye line and moustache line on the 512 px head sheet
function bryanHead(cv) {
  const x = cv.getContext('2d'), g = x.createLinearGradient(0, 7, 0, 15); // the hair strip: hairline (7) to nape (15)
  for (const [t, c] of [[0, '#2c180b'], [0.24, '#4a2a14'], [0.36, '#d8a868'], [0.45, '#54301a'], [1, '#22120a']]) g.addColorStop(t, c);
  x.fillStyle = g; x.fillRect(0, 7, 512, 8);
  for (let i = 0; i < 512; i += 5) { x.fillStyle = (i * 37) % 23 > 11 ? 'rgba(30,14,4,.42)' : 'rgba(255,214,150,.14)'; x.fillRect(i, 7, 2, 8); }
  const C = 256, ey = BRY.ey;
  x.fillStyle = '#3a2110'; x.beginPath(); x.moveTo(C, BRY.my - 1); // the pencil moustache: two thin strokes
  for (const s of [1, -1]) { x.moveTo(C + s * 2, BRY.my - 2); x.quadraticCurveTo(C + s * 14, BRY.my - 8, C + s * 34, BRY.my + 5); x.quadraticCurveTo(C + s * 13, BRY.my - 1, C + s * 2, BRY.my + 3); } x.fill();
  for (const s of [1, -1]) { // aviators: a gold teardrop frame, amber glass that is darker on top, a glint
    const p = () => { x.beginPath(); x.moveTo(C + s * 7, ey - 11); x.quadraticCurveTo(C + s * 31, ey - 15, C + s * 55, ey - 10); x.quadraticCurveTo(C + s * 60, ey + 13, C + s * 40, ey + 25); x.quadraticCurveTo(C + s * 17, ey + 28, C + s * 9, ey + 2); x.closePath(); };
    const l = x.createLinearGradient(0, ey - 14, 0, ey + 25); l.addColorStop(0, 'rgba(70,26,6,.96)'); l.addColorStop(1, 'rgba(214,110,30,.86)'); p(); x.fillStyle = l; x.fill();
    x.save(); x.clip(); x.fillStyle = 'rgba(255,236,200,.75)'; x.beginPath(); x.moveTo(C + s * 31 - 8, ey - 14); x.lineTo(C + s * 31 - 2, ey - 14); x.lineTo(C + s * 31 - 11, ey + 25); x.lineTo(C + s * 31 - 17, ey + 25); x.fill(); x.restore();
    p(); x.strokeStyle = '#6a430c'; x.lineWidth = 4; x.stroke(); x.strokeStyle = '#f2c14e'; x.lineWidth = 2.4; x.stroke();
    x.beginPath(); x.moveTo(C + s * 55, ey - 8); x.lineTo(C + s * 102, ey - 5); x.stroke(); }
  x.beginPath(); x.moveTo(C - 6, ey - 10); x.lineTo(C + 6, ey - 10); x.moveTo(C - 6, ey - 4); x.quadraticCurveTo(C, ey - 8, C + 6, ey - 4); x.stroke();
}
function bryanBody(cv) {
  const x = cv.getContext('2d'), fx = (m) => 256 + m * 340, ty = (Y) => (1.51 - Y) / 0.71 * 290;
  const V = x.createLinearGradient(0, ty(1.51), 0, ty(1.24)); V.addColorStop(0, '#c98a62'); V.addColorStop(1, '#dc9c74'); // the shirt is open to here
  x.fillStyle = V; x.beginPath(); x.moveTo(fx(-0.062), 0); x.lineTo(fx(0.062), 0); x.lineTo(fx(0.05), ty(1.4)); x.lineTo(fx(0), ty(1.23)); x.lineTo(fx(-0.05), ty(1.4)); x.closePath(); x.fill(); x.strokeStyle = 'rgba(90,16,44,.8)'; x.lineWidth = 2; x.stroke();
  for (const [d, w] of [[1.4, 2.4], [1.3, 3.2]]) { x.beginPath(); x.moveTo(fx(-0.06), 0); x.quadraticCurveTo(fx(0), ty(d - 0.09), fx(0.06), 0); x.strokeStyle = '#7a4e10'; x.lineWidth = w + 1.6; x.stroke(); x.strokeStyle = '#f4c850'; x.lineWidth = w; x.stroke(); }
  x.fillStyle = '#7a4e10'; x.beginPath(); x.arc(fx(0), ty(1.33), 11, 0, 7); x.fill(); x.fillStyle = '#ffd75e'; x.beginPath(); x.arc(fx(0), ty(1.33), 9, 0, 7); x.fill(); x.fillStyle = '#fff6cc'; x.beginPath(); x.arc(fx(0) - 3, ty(1.33) - 3, 2.6, 0, 7); x.fill();
  const VV = (Y) => 0.012 + (Y - 1.12) * 0.36; // satin lapels (the same edge as ps2c.js paintBody) and a pink pocket square
  for (const s of [1, -1]) { x.beginPath(); x.moveTo(fx(s * VV(1.17)), ty(1.17)); x.lineTo(fx(s * VV(1.37)), ty(1.37)); x.lineTo(fx(s * (VV(1.41) + 0.078)), ty(1.41)); x.lineTo(fx(s * (VV(1.2) + 0.062)), ty(1.2)); x.closePath();
    const g = x.createLinearGradient(fx(s * 0.04), 0, fx(s * 0.18), 0); g.addColorStop(0, '#c9a877'); g.addColorStop(0.5, '#fff8e6'); g.addColorStop(1, '#cdb184'); x.fillStyle = g; x.fill(); x.strokeStyle = '#6a5334'; x.lineWidth = 2.2; x.stroke(); }
  x.fillStyle = '#e8407a'; x.beginPath(); x.moveTo(fx(0.155), ty(1.3)); x.lineTo(fx(0.162), ty(1.355)); x.lineTo(fx(0.178), ty(1.325)); x.lineTo(fx(0.194), ty(1.36)); x.lineTo(fx(0.212), ty(1.3)); x.closePath(); x.fill(); x.strokeStyle = '#7a1c3e'; x.lineWidth = 1.4; x.stroke();
}

export const LOOKS = {
  // Bryan: Neon Vice's Victory Vic Velour (the same face, assets/face_bryan.jpg) as the sketchiest salesman on the kade
  // (Tristan 2026-11-30; slicker 2026-12-24): hair gelled straight back until it shines, big amber aviators, a pencil moustache
  // over a very white grin, a fitted cream suit with satin lapels over a hot-pink shirt open to the sternum, two gold chains with
  // a medallion, a ring, a fat watch, polished cognac shoes. No belly, no sigaar in front of the smile.
  bryan: { tex: 512, skin: hex01(0xe6a880), hair: hex01(0x4a2c16), hs: 'gel', smile: 1, mouth: 'grin', calm: 0.6, body: 'slim', bling: 1, watch: 1, B: { nowatch: false, shoulders: 0.2 }, pxK: { nose: 0.8, jaw: 0.5, ear: 0.9 },
    tee: 0, jacket: hex01(0xeee4cc), shirt: hex01(0xe8407a), pants: hex01(0xeee4cc), shoes: hex01(0x9a5426), paintHead: bryanHead, paintBody: bryanBody },
  inspector: { tex: 512, skin: hex01(0xf0c8ae), hair: hex01(0x9a9088), hs: 'normal', glasses: 1, calm: 1, body: 'slim', B: { nowatch: true },
    shirt: hex01(0xe8e8e0), jacket: hex01(0x6a6e74), pants: hex01(0x5a5e64), shoes: hex01(0x1a1a1a),
    shirtPaint: { shirt: [0xe8, 0xe8, 0xe0], pants: [0x5a, 0x5e, 0x64], skin: [0xf0, 0xc8, 0xae], belt: [0x1a, 0x1a, 0x1a], vDepth: 1.4, chain: false, sleeves: 'long', buttons: true } },
  bailiff: { tex: 512, skin: hex01(0xe8b898), hair: hex01(0x2a2420), hs: 'buzz', stubble: 1, calm: 1, body: 'big', hat: 'fedora', hatC: hex01(0x1a1a1e), B: { nowatch: true },
    shirt: hex01(0x1a1a1e), jacket: hex01(0x1a1a1e), pants: hex01(0x1a1a1e), shoes: hex01(0x0a0a0a),
    shirtPaint: { shirt: [0x1a, 0x1a, 0x1e], pants: [0x1a, 0x1a, 0x1e], skin: [0xe8, 0xb8, 0x98], belt: [0x0a, 0x0a, 0x0a], vDepth: 1.42, chain: false, sleeves: 'long', buttons: true } },
};

export function createDealer(deps) {
  const { THREE, scene, box, cyl, lam, solid, addInteract, player, state, dialogue, choice, toast, beep, addMoney } = deps;
  const day = () => deps.day();
  const far = new THREE.Vector3(0, -99, 0);
  const V3 = (x, z) => new THREE.Vector3(x, 0, z + DZ); // garage frame -> world
  const D = () => { if (!state.dealer || typeof state.dealer !== 'object') state.dealer = {}; return state.dealer; };
  const ST = () => { const d = D(); const s = d.story && typeof d.story === 'object' ? d.story : (d.story = { s: 0, d: 0 }); s.s = s.s | 0; if (!Array.isArray(s.owned)) s.owned = []; return s; };
  const save = () => { if (deps.save) deps.save(); };
  const orders = () => (deps.orders ? deps.orders() : null);
  const rank = () => (deps.rank ? deps.rank() : 0);
  const localPrice = () => ST().s >= 4;

  const lot = new THREE.Group(), hi = new THREE.Group(); scene.add(lot); scene.add(hi); // hi: everything above the low walls (hidden inside)
  lot.position.z = hi.position.z = DZ;
  const inner = new THREE.Group(); lot.add(inner); inner.visible = false; // the pictures and the car on the lift: only drawn while Eddy is inside (the roof hides them anyway)
  const sol = (x0, x1, z0, z1) => solid(x0, x1, z0 + DZ, z1 + DZ); // a solid in the garage's frame
  const solB = (x0, x1, z0, z1) => sol(x0, x1, z0 - BACK, z1 - BACK), V3B = (x, z) => V3(x, z - BACK); // the back rooms: their old numbers, BACK further back
  const inB = (p) => { const z = p.z - DZ; return p.x > BLD.x0 && p.x < BLD.x1 && z > BLD.z0 && z < BLD.z1; };
  const inShow = (p) => inB(p);
  const onLot = (p) => p.x > PLOT.x0 && p.x < PLOT.x1 && p.z > PLOT.z0 && p.z < PLOT.z1;
  const inRect = (p, R) => p.x > R.x0 && p.x < R.x1 && p.z - DZ > R.z0 && p.z - DZ < R.z1; // R in the garage frame, p in the world

  // ================================================================== textures (drawn with a pen: ink lines, like the Spotprent cast)
  const tex = (w, h, draw, rep) => { const t = deps.canvasTex(w, h, draw); if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; } t.anisotropy = 4; return t; };
  let seed = 31; const r01 = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  function bricks(g, x0, y0, w, h, bw, bh, cols, mortar) { // running bond with a little colour play and an inked joint
    g.fillStyle = mortar; g.fillRect(x0, y0, w, h);
    for (let r = 0, y = y0; y < y0 + h; r++, y += bh) for (let x = x0 - (r % 2 ? bw / 2 : 0); x < x0 + w; x += bw) {
      g.fillStyle = cols[Math.floor(r01() * cols.length)]; g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
      if (r01() < 0.18) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 1, y + bh * 0.55, bw - 2, bh * 0.4); }
    }
  }
  const BRICK = ['#8a3220', '#7a2a1a', '#963a24', '#6e2616', '#a04428', '#83301e'];
  const brickTex = tex(256, 256, (g) => { bricks(g, 0, 0, 256, 256, 32, 10.67, BRICK, '#3a2a22'); g.strokeStyle = 'rgba(42,26,16,.18)'; g.lineWidth = 1; for (let i = 0; i < 40; i++) { const x = r01() * 256, y = r01() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 6 + r01() * 10, y - 4 - r01() * 6); g.stroke(); } }, true); // 1.6 m a tile
  const brickM = lam({ map: brickTex });
  // box UVs at world scale, so one brick material fits every wall (faces: +x -x +y -y +z -z)
  function scaleUV(geo, w, h, d, k = 1 / 1.6) {
    const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const j = f * 4 + i; uv.setXY(j, uv.getX(j) * dims[f][0] * k, uv.getY(j) * dims[f][1] * k); }
    uv.needsUpdate = true; return geo;
  }
  function bbox(w, h, d, m, x, y, z, parent, shadow = true) { const me = new THREE.Mesh(scaleUV(new THREE.BoxGeometry(w, h, d), w, h, d), m); me.position.set(x, y, z); me.castShadow = shadow; me.receiveShadow = true; parent.add(me); return me; }
  const plaster = lam({ color: 0xefe6d2 }), plasterB = lam({ color: 0xd8ccb0 }), stone = lam({ color: 0xd6d2c8 }), steel = lam({ color: 0x23262c }), cream = lam({ color: 0xf2e6c8 });
  const glassM = new THREE.MeshPhongMaterial({ color: 0x9ac0d8, transparent: true, opacity: 0.25, side: THREE.DoubleSide, shininess: 90, depthWrite: false });

  // ================================================================== round the building: the yard behind, iron gates in the two alleys, the bracket flag
  const FLAG = {};
  const light = new THREE.PointLight(0xfff2dc, 0, 28, 1.2); light.position.set(64, 3.2, -28.5); lot.add(light); // one light, always there (a changing light count recompiles every shader)
  const logoTex = (w, h, under, over) => { const t = deps.canvasTex(w, h, (g) => { if (under) under(g, w, h, null); }); t.userData.sign = true; // the logo, wherever it hangs: filled in once the SVGs have loaded
    logoImages().then((L) => { const im = L && L.dealer, g = t.image.getContext('2d'); g.clearRect(0, 0, w, h); if (under) under(g, w, h, im); if (over) over(g, w, h, im); t.needsUpdate = true; }); return t; };
  {
    const yz0 = PLOT.z0 - DZ, yz1 = BLD.z0 - 0.3; // the yard behind the garage, in the garage frame
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(PLOT.x1 - PLOT.x0, yz1 - yz0), lam({ color: 0x4a4642 })); yard.rotation.x = -Math.PI / 2; yard.position.set((PLOT.x0 + PLOT.x1) / 2, 0.012, (yz0 + yz1) / 2); lot.add(yard);
    for (const [x0, x1] of [[PLOT.x0, BLD.x0 - 0.3], [BLD.x1 + 0.3, PLOT.x1]]) { const a = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, BLD.z1 - BLD.z0), lam({ color: 0x5a5450 })); a.rotation.x = -Math.PI / 2; a.position.set((x0 + x1) / 2, 0.012, (BLD.z0 + BLD.z1) / 2); lot.add(a); }
    const K = kit();
    for (const [x0, x1] of [[PLOT.x0, BLD.x0 - 0.3], [BLD.x1 + 0.3, PLOT.x1]]) { // a black iron gate across each alley, spikes on top
      const z = BLD.z1 - 0.1, w = x1 - x0, cx = (x0 + x1) / 2;
      K.box(w, 0.06, 0.06, 0x18181a, cx, 1.9, z); K.box(w, 0.06, 0.06, 0x18181a, cx, 0.2, z);
      for (let x = x0 + 0.08; x < x1; x += 0.13) { K.box(0.03, 1.95, 0.03, 0x18181a, x, 1.0, z); K.cyl(0, 0.03, 0.1, 0x18181a, x, 2.02, z, 4); }
      sol(x0, x1, z - 0.1, z + 0.1);
    }
    lot.add(K.build());
    // a flag on a bracket out of the facade, over the pavement, by the roll door
    const fl = logoTex(256, 160, (g, w, h, im) => { g.fillStyle = '#1c2a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2b632'; g.fillRect(0, h - 14, w, 14); if (im) g.drawImage(im, w / 2 - 66, 8, 132, 132); });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 6), lam({ color: 0xd8dce2 })); pole.position.set(70.95, BLD.band + 1.6, BLD.z1 + 0.9); pole.rotation.x = 0.9; hi.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5, 1, 8), new THREE.MeshBasicMaterial({ map: fl, side: THREE.DoubleSide })); flag.geometry.translate(0, -0.75, 0); flag.position.set(70.95, BLD.band + 2.4, BLD.z1 + 1.85); flag.rotation.y = Math.PI / 2; hi.add(flag); FLAG.a = flag;
  }

  // ================================================================== the garage: brick shell, tower, name band, roof
  const LOW_EXT = 2.4, LOW_INT = 2.0; // what stays standing when the roof folds away: the outer walls to 2.4 m (pictures hang there), the partitions to 2.0 m
  const brickWall = (x0, x1, z0, z1, h = BLD.h, low = LOW_EXT) => { const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; bbox(w, low, d, brickM, cx, low / 2, cz, lot); bbox(w, h - low, d, brickM, cx, low + (h - low) / 2, cz, hi); sol(x0, x1, z0, z1); };
  const inWall = (x0, x1, z0, z1, h = BLD.band) => { const w = Math.max(0.2, x1 - x0), d = Math.max(0.2, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; box(w, LOW_INT, d, plaster, cx, LOW_INT / 2, cz, lot); box(w, 0.06, d + 0.03, plasterB, cx, 1.0, cz, lot, false); box(w + 0.02, 0.06, d + 0.04, plasterB, cx, LOW_INT, cz, lot, false); box(w, h - LOW_INT, d, plaster, cx, LOW_INT + (h - LOW_INT) / 2, cz, hi); sol(x0, x1, z0, z1); };
  const glassWall = (x0, x1, z0, z1, top = BLD.band - 0.25) => { const w = Math.max(0.12, x1 - x0), d = Math.max(0.12, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, along = w > d;
    bbox(w, 0.5, d, brickM, cx, 0.25, cz, lot); box(along ? w : 0.14, 0.08, along ? 0.36 : d, stone, cx, 0.54, cz, lot, false);
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(along ? w : d, top - 0.58), glassM); gp.position.set(cx, 0.58 + (top - 0.58) / 2, cz); if (!along) gp.rotation.y = Math.PI / 2; hi.add(gp);
    const L = along ? w : d, n = Math.max(2, Math.round(L / 0.62)); // steel glazing bars: tall panes, a transom
    for (let i = 0; i <= n; i++) { const t = -L / 2 + (L * i) / n; box(along ? 0.05 : 0.07, top - 0.58, along ? 0.07 : 0.05, steel, cx + (along ? t : 0), 0.58 + (top - 0.58) / 2, cz + (along ? 0 : t), i === 0 || i === n ? lot : hi, false); }
    for (const y of [0.6, top - 0.75, top]) box(along ? w : 0.07, 0.05, along ? 0.07 : d, steel, cx, y, cz, y < 1 ? lot : hi, false);
    sol(x0, x1, z0, z1); };
  {
    const fz = BLD.z1; // the facade line
    // back and sides
    brickWall(BLD.x0, BLD.x1, BLD.z0 - 0.3, BLD.z0); brickWall(BLD.x0 - 0.3, BLD.x0, BLD.z0, fz); brickWall(BLD.x1, BLD.x1 + 0.3, BLD.z0, fz);
    // the tower sits in the corner: brick cheeks either side of its round front, up to the cornice
    const cheek = (w, d, x, z) => { bbox(w, LOW_EXT, d, brickM, x, LOW_EXT / 2, z, lot); bbox(w, BLD.band - LOW_EXT, d, brickM, x, LOW_EXT + (BLD.band - LOW_EXT) / 2, z, hi); };
    for (const [a, b] of [[BLD.x0 - 0.3, TOWER.x - TOWER.r + 0.05], [TOWER.x + TOWER.r - 0.05, 57.65]]) { cheek(b - a, 0.36, (a + b) / 2, fz); sol(a, b, fz - 0.18, fz + 0.18); }
    for (const x of [TOWER.x - TOWER.r + 0.15, TOWER.x + TOWER.r - 0.15]) { cheek(0.3, 2.0, x, fz - 1.0); sol(x - 0.15, x + 0.15, fz - 2, fz); }
    // ground floor facade: shop windows, the glass doors, a pier, the roll door
    glassWall(57.5, DOOR.x0, fz - 0.15, fz + 0.15); glassWall(DOOR.x1, 70.3, fz - 0.15, fz + 0.15);
    for (const [a, b] of [[70.3, ROLL.x0], [ROLL.x1, BLD.x1 + 0.3]]) { bbox(b - a, BLD.band, 0.36, brickM, (a + b) / 2, BLD.band / 2, fz, lot); sol(a, b, fz - 0.18, fz + 0.18); }
    for (const [a, b] of [[DOOR.x0 - 0.12, DOOR.x0 + 0.04], [DOOR.x1 - 0.04, DOOR.x1 + 0.12]]) box(b - a, BLD.band - 0.25, 0.2, steel, (a + b) / 2, (BLD.band - 0.25) / 2, fz, lot, false);
    box(DOOR.x1 - DOOR.x0, 0.35, 0.2, steel, (DOOR.x0 + DOOR.x1) / 2, BLD.band - 0.4, fz, hi, false);
    // the glass doors, slid open behind the windows; a steel canopy over the entrance
    for (const [x, s] of [[DOOR.x0 - 1.0, -1], [DOOR.x1 + 1.0, 1]]) { const gp = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.7), glassM); gp.position.set(x, 1.4, fz - 0.32); hi.add(gp); box(2.0, 0.06, 0.05, steel, x, 2.75, fz - 0.32, hi, false); void s; }
    box(DOOR.x1 - DOOR.x0 + 1.6, 0.14, 1.3, steel, (DOOR.x0 + DOOR.x1) / 2, BLD.band - 0.05, fz + 0.65, hi);
    box(ROLL.x1 - ROLL.x0 + 0.2, 0.5, 0.5, lam({ color: 0x8a9098 }), (ROLL.x0 + ROLL.x1) / 2, BLD.band - 0.3, fz - 0.1, hi); // the rolled-up door drum
    // the name band over the ground floor: one painted elevation (brick, the tiled name, little windows, a soldier course)
    const bw = BLD.x1 - 57.5, bh = BLD.h - BLD.band;
    const bandTex = tex(2048, Math.round(2048 * bh / bw), (g, W, H) => {
      const k = W / bw; // px per metre
      bricks(g, 0, 0, W, H, 0.22 * k * 1.5, 0.068 * k * 1.5, BRICK, '#3a2a22');
      const soldier = (y, hh) => { g.fillStyle = '#3a2a22'; g.fillRect(0, y, W, hh); for (let x = 0; x < W; x += 0.075 * k * 1.5) { g.fillStyle = BRICK[Math.floor(r01() * BRICK.length)]; g.fillRect(x + 1, y + 1, 0.075 * k * 1.5 - 2, hh - 2); } g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(0, y, W, hh); };
      soldier(0, 0.32 * k); soldier(H - 0.26 * k, 0.26 * k);
      // the tiled name panel over the showroom: cream tiles, navy letters, a saffron rule, an inked frame
      const px0 = 0.35 * k, px1 = (70.3 - 57.5) * k, py0 = 0.55 * k, py1 = 1.55 * k;
      g.fillStyle = '#f2e6c8'; g.fillRect(px0, py0, px1 - px0, py1 - py0);
      g.strokeStyle = 'rgba(42,26,16,.25)'; g.lineWidth = 1; for (let x = px0; x < px1; x += 0.15 * k) { g.beginPath(); g.moveTo(x, py0); g.lineTo(x, py1); g.stroke(); } for (let y = py0; y < py1; y += 0.15 * k) { g.beginPath(); g.moveTo(px0, y); g.lineTo(px1, y); g.stroke(); }
      g.fillStyle = '#1c2a5a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${Math.round(0.72 * k)}px Arial Black, Arial, sans-serif`;
      const name = 'TRYSHTAHN AUTO', cx = (px0 + px1) / 2; const wid = g.measureText(name).width, sc = Math.min(1, (px1 - px0 - 0.5 * k) / wid);
      g.save(); g.translate(cx, (py0 + py1) / 2 + 0.03 * k); g.scale(sc, 1.25); g.fillText(name, 0, 0); g.restore();
      g.fillStyle = '#f2b632'; g.fillRect(px0, py1 - 0.09 * k, px1 - px0, 0.09 * k); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(px0, py0, px1 - px0, py1 - py0);
      g.fillStyle = '#fbf3dc'; g.font = `700 ${Math.round(0.2 * k)}px Arial, sans-serif`; g.textAlign = 'right'; g.fillText('EERLIJKE PRIJZEN*', px1, py1 + 0.2 * k); g.font = `italic 700 ${Math.round(0.11 * k)}px Georgia, serif`; g.fillText('*voor locals', px1, py1 + 0.36 * k);
      // Amsterdam School windows: tall and narrow, little panes, cream frames, stone sills
      for (let x = px0 + 0.4 * k; x < px1 - 0.6 * k; x += 1.15 * k) { const wy0 = 2.0 * k, wy1 = 3.1 * k, ww = 0.55 * k;
        g.fillStyle = '#22303e'; g.fillRect(x, wy0, ww, wy1 - wy0); g.strokeStyle = '#f2e6c8'; g.lineWidth = 0.05 * k; g.strokeRect(x, wy0, ww, wy1 - wy0);
        g.lineWidth = 0.025 * k; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x, wy0 + (wy1 - wy0) * i / 4); g.lineTo(x + ww, wy0 + (wy1 - wy0) * i / 4); g.stroke(); } g.beginPath(); g.moveTo(x + ww / 2, wy0); g.lineTo(x + ww / 2, wy1); g.stroke();
        g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 3, wy0 + 3, ww * 0.3, wy1 - wy0 - 6);
        g.fillStyle = '#d6d2c8'; g.fillRect(x - 0.05 * k, wy1, ww + 0.1 * k, 0.08 * k); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(x, wy0, ww, wy1 - wy0); }
      // over the roll door: WERKPLAATS on an enamel plate and a brick diamond
      const wx0 = (ROLL.x0 - 57.5) * k, wx1 = (ROLL.x1 - 57.5) * k;
      g.fillStyle = '#1c2a5a'; g.beginPath(); g.roundRect(wx0 + 0.6 * k, 0.6 * k, wx1 - wx0 - 1.2 * k, 0.62 * k, 0.12 * k); g.fill(); g.strokeStyle = '#fbf3dc'; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#fbf3dc'; g.textAlign = 'center'; g.font = `900 ${Math.round(0.36 * k)}px Arial Black, Arial`; g.fillText('WERKPLAATS', (wx0 + wx1) / 2, 0.93 * k);
      g.strokeStyle = '#5a1e10'; g.lineWidth = 0.09 * k; const dx = (wx0 + wx1) / 2, dy = 2.35 * k; g.beginPath(); g.moveTo(dx, dy - 0.6 * k); g.lineTo(dx + 0.9 * k, dy); g.lineTo(dx, dy + 0.6 * k); g.lineTo(dx - 0.9 * k, dy); g.closePath(); g.stroke();
      g.fillStyle = '#d6d2c8'; g.fillRect(0, H - 0.42 * k, W, 0.16 * k); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(0, H - 0.42 * k, W, 0.16 * k); // the stone lintel over the shop windows
    });
    const band = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.36), [brickM, brickM, brickM, brickM, lam({ map: bandTex }), brickM]); // plain UVs: the painted face is one picture, not a tile
    band.position.set(57.5 + bw / 2, BLD.band + bh / 2, fz); band.castShadow = true; band.receiveShadow = true; hi.add(band);
    // the cornice: a stone coping that sticks out, and the parapet round the roof
    box(BLD.x1 - BLD.x0 + 0.7, 0.18, 0.6, stone, (BLD.x0 + BLD.x1) / 2, BLD.h + 0.08, fz + 0.06, hi);
    for (const [x0, x1, z0, z1] of [[BLD.x0 - 0.3, BLD.x1 + 0.3, BLD.z0 - 0.3, BLD.z0], [BLD.x0 - 0.3, BLD.x0, BLD.z0, fz], [BLD.x1, BLD.x1 + 0.3, BLD.z0, fz]]) box(x1 - x0 + 0.1, 0.12, z1 - z0 + 0.1, stone, (x0 + x1) / 2, BLD.h + 0.06, (z0 + z1) / 2, hi, false);
    // the corner tower: a half-round front, open to the showroom on the ground floor, closed above; a stepped crown, the flag
    const T = TOWER;
    { const cylUV = (g, around, tall) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around / 1.6, uv.getY(i) * tall / 1.6); return g; }; // brick at world scale, so the tower shares the walls' material
      const brick2 = lam({ map: brickTex, side: THREE.DoubleSide });
      // the ground floor of the tower is glass between brick piers (low brick and stone stay in lot)
      const low = new THREE.Mesh(cylUV(new THREE.CylinderGeometry(T.r, T.r, 0.55, 24, 1, true, -Math.PI / 2, Math.PI), Math.PI * T.r, 0.55), brick2); low.position.set(T.x, 0.275, T.z); lot.add(low);
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(T.r - 0.02, T.r - 0.02, BLD.band - 0.85, 24, 1, true, -Math.PI / 2, Math.PI), glassM); gl.position.set(T.x, 0.55 + (BLD.band - 0.85) / 2, T.z); hi.add(gl);
      for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + Math.PI * i / 6; box(0.3, BLD.band, 0.3, brickM, T.x + Math.sin(a) * T.r, BLD.band / 2, T.z + Math.cos(a) * T.r, i === 0 || i === 6 ? lot : hi); }
      for (let a = -Math.PI / 2 + 0.12; a < Math.PI / 2; a += 0.26) { const x = T.x + Math.sin(a) * T.r, z = T.z + Math.cos(a) * T.r; sol(x - 0.32, x + 0.32, z - 0.32, z + 0.32); }
      const up = new THREE.Mesh(cylUV(new THREE.CylinderGeometry(T.r, T.r, T.h - BLD.band, 24, 1, false), 2 * Math.PI * T.r, T.h - BLD.band), brickM);
      up.position.set(T.x, BLD.band + (T.h - BLD.band) / 2, T.z); up.castShadow = true; hi.add(up);
      for (const [r, y, hh] of [[T.r + 0.18, T.h - 0.1, 0.22], [T.r - 0.35, T.h + 0.3, 0.6], [T.r - 0.9, T.h + 0.85, 0.5]]) cyl(r, r, hh, y > T.h ? brickM : stone, T.x, y, T.z, hi, 24);
      cyl(0.05, 0.05, 3.2, lam({ color: 0xd8dce2 }), T.x, T.h + 2.6, T.z, hi, 6);
      const ft = logoTex(256, 160, (g, w, h, im) => { g.fillStyle = '#1c2a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2b632'; g.fillRect(0, h - 14, w, 14); if (im) g.drawImage(im, w / 2 - 66, 8, 132, 132); });
      const tf = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0, 8, 1), new THREE.MeshBasicMaterial({ map: ft, side: THREE.DoubleSide })); tf.position.set(T.x + 0.82, T.h + 3.6, T.z); hi.add(tf); FLAG.b = tf;
      // the name down the tower front: a lit vertical panel, A U T O, and the logo disc above it
      const vt = tex(96, 512, (g, w, h) => { g.fillStyle = '#1c2a5a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2b632'; g.lineWidth = 5; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#ffe9a8'; g.font = '900 86px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; 'AUTO'.split('').forEach((c, i) => g.fillText(c, w / 2, 66 + i * 124)); });
      const vp = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 3.3), new THREE.MeshBasicMaterial({ map: vt })); vp.position.set(T.x, BLD.band + 2.4, T.z + T.r + 0.03); hi.add(vp);
      const lt = logoTex(256, 256, null, (g, w, h, im) => { if (im) g.drawImage(im, 0, 0, w, h); });
      const lp = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: lt, transparent: true })); lp.position.set(T.x, T.h - 1.2, T.z + T.r + 0.04); hi.add(lp); }
    // the flat roof: bitumen, a lantern light over the showroom, sawtooth skylights over the werkplaats, the logo painted big
    const roofT = tex(256, 256, (g, w, h) => { g.fillStyle = '#4a4a4c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1400; i++) { g.fillStyle = r01() < 0.5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.06)'; g.fillRect(r01() * w, r01() * h, 2, 2); } g.strokeStyle = 'rgba(20,20,20,.5)'; g.lineWidth = 2; for (let y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, true);
    const roofM = lam({ map: roofT }); roofT.repeat.set((BLD.x1 - BLD.x0) / 4, (BLD.z1 - BLD.z0) / 4);
    box(BLD.x1 - BLD.x0 + 0.6, 0.25, BLD.z1 - BLD.z0 + 0.3, roofM, (BLD.x0 + BLD.x1) / 2, BLD.h - 0.1, (BLD.z0 + BLD.z1) / 2 - 0.15, hi, false);
    const rl = logoTex(512, 512, null, (g, w, h, im) => { if (!im) return; g.globalAlpha = 0.92; g.drawImage(im, 0, 0, w, h); });
    const rlog = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), new THREE.MeshBasicMaterial({ map: rl, transparent: true, depthWrite: false })); rlog.rotation.x = -Math.PI / 2; rlog.position.set(62.2, BLD.h + 0.04, -32.5); hi.add(rlog);
    const sawGlass = new THREE.MeshPhongMaterial({ color: 0x5a7a98, shininess: 80, side: THREE.DoubleSide }), sawRoof = lam({ color: 0x5a5a5e, side: THREE.DoubleSide }), sawSide = lam({ color: 0x6a6a6e, side: THREE.DoubleSide });
    const tri = (P, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(P.length / 3 * 2).fill(0), 2)); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); hi.add(me); return me; };
    for (let i = 0; i < Math.floor((WP.z1 - WP.z0 - 1) / 3.6); i++) { const z = WP.z0 + 1.6 + i * 3.6; // a sawtooth: glass facing north, roofing facing south (separate meshes, so the static merge folds them together)
      const x0 = WP.x0 + 0.4, x1 = WP.x1 - 0.2, y0 = BLD.h + 0.03, y1 = BLD.h + 1.2, za = z - 1.5, zb = z + 1.5;
      tri([x0, y0, za, x1, y0, za, x1, y1, za, x0, y0, za, x1, y1, za, x0, y1, za], sawGlass);
      tri([x0, y1, za, x1, y1, za, x1, y0, zb, x0, y1, za, x1, y0, zb, x0, y0, zb], sawRoof);
      for (const x of [x0, x1]) tri([x, y0, za, x, y1, za, x, y0, zb], sawSide); }
    box(4.6, 0.7, 3.0, new THREE.MeshPhongMaterial({ color: 0x5a7a98, shininess: 80 }), 62.2, BLD.h + 0.35, -24.6, hi, false); box(4.9, 0.12, 3.3, stone, 62.2, BLD.h + 0.74, -24.6, hi, false); // a lantern light
  }

  // ================================================================== inside: walls, floors, rooms
  {
    // floors: marble checker in the showroom, herringbone in the office, rubber tiles in aftersales, concrete in the werkplaats
    const floor = (R, m, rx, ry, parent = inner) => { if (m.map) m.map.repeat.set(rx, ry); const f = new THREE.Mesh(new THREE.PlaneGeometry(R.x1 - R.x0, R.z1 - R.z0), m); f.rotation.x = -Math.PI / 2; f.position.set((R.x0 + R.x1) / 2, 0.03, (R.z0 + R.z1) / 2); f.receiveShadow = true; parent.add(f); return f; }; // the back rooms only draw while Eddy is inside
    const marble = tex(256, 256, (g, w) => { const s = w / 2; for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const dark = (x + y) % 2; g.fillStyle = dark ? '#1c1c20' : '#efece4'; g.fillRect(x * s, y * s, s, s); g.strokeStyle = dark ? 'rgba(255,255,255,.08)' : 'rgba(120,110,100,.22)'; g.lineWidth = 1.5; for (let k = 0; k < 3; k++) { g.beginPath(); let px = x * s + r01() * s, py = y * s; g.moveTo(px, py); for (let j = 0; j < 6; j++) { px += (r01() - 0.4) * 30; py += s / 6; g.lineTo(px, py); } g.stroke(); } } g.strokeStyle = 'rgba(42,26,16,.35)'; g.lineWidth = 1; g.strokeRect(0, 0, s, s); g.strokeRect(s, s, s, s); }, true);
    floor({ x0: SR.x0, x1: SR.x1, z0: SR.z0, z1: SR.z1 }, new THREE.MeshPhongMaterial({ map: marble, shininess: 60, specular: 0x333333 }), (SR.x1 - SR.x0) / 1.4, (SR.z1 - SR.z0) / 1.4, lot); // the showroom floor shows through the shop windows
    { const nook = new THREE.Mesh(new THREE.CircleGeometry(TOWER.r, 24, Math.PI, Math.PI), new THREE.MeshPhongMaterial({ map: marble.clone(), shininess: 60 })); nook.material.map.repeat.set(2.8, 2.8); nook.material.map.needsUpdate = true; nook.rotation.x = -Math.PI / 2; nook.position.set(TOWER.x, 0.031, TOWER.z); lot.add(nook); }
    const parquet = tex(256, 256, (g, w) => { g.fillStyle = '#5a3418'; g.fillRect(0, 0, w, w); const L = 64, Wd = 16; for (let y = -L; y < w + L; y += Wd) for (let x = -L; x < w + L; x += L) { for (const [ox, a] of [[0, 1], [L / 2, -1]]) { g.save(); g.translate(x + ox, y + (a > 0 ? 0 : Wd)); g.rotate(a * Math.PI / 4); g.fillStyle = ['#8a5428', '#7a4820', '#965e2e', '#6e401c'][Math.floor(r01() * 4)]; g.fillRect(0, 0, L * 0.7, Wd * 0.7); g.strokeStyle = 'rgba(42,26,16,.5)'; g.lineWidth = 1; g.strokeRect(0, 0, L * 0.7, Wd * 0.7); g.restore(); } } }, true);
    floor(OF, lam({ map: parquet }), (OF.x1 - OF.x0) / 1.6, (OF.z1 - OF.z0) / 1.6);
    const lino = tex(128, 128, (g, w) => { g.fillStyle = '#4a4c52'; g.fillRect(0, 0, w, w); g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 8; y < w; y += 16) for (let x = 8; x < w; x += 16) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); } g.strokeStyle = 'rgba(20,20,24,.6)'; g.lineWidth = 2; g.strokeRect(0, 0, w, w); }, true); // the aftersales floor: grey studded rubber tiles
    floor(PK, lam({ map: lino }), (PK.x1 - PK.x0) / 1.0, (PK.z1 - PK.z0) / 1.0);
    const conc = tex(256, 256, (g, w) => { g.fillStyle = '#8e8c88'; g.fillRect(0, 0, w, w); for (let i = 0; i < 1600; i++) { g.fillStyle = r01() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.07)'; g.fillRect(r01() * w, r01() * w, 2, 2); } for (let i = 0; i < 2; i++) { const x = 30 + r01() * (w - 60), y = 30 + r01() * (w - 60), r = 14 + r01() * 22; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(20,16,12,.55)'); gr.addColorStop(1, 'rgba(20,16,12,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.strokeStyle = 'rgba(42,26,16,.25)'; g.lineWidth = 2; g.strokeRect(0, 0, w, w); }, true);
    floor(WP, lam({ map: conc }), (WP.x1 - WP.x0) / 4.5, (WP.z1 - WP.z0) / 4.5);
    { const y = lam({ color: 0xf2c31a }); for (const [x, z, w, d] of [[74.55, -29.3, 3.6, 0.1], [74.55, -25.1, 3.6, 0.1], [72.75, -27.2, 0.1, 4.2], [76.35, -27.2, 0.1, 4.2]]) box(w, 0.01, d, y, x, 0.04, z, lot, false); }
    // interior walls (cream plaster, a dado line): the back of the showroom with two doors, office | aftersales, the werkplaats wall
    { const z0 = SR.z0 - 0.3, z1 = SR.z0; inWall(SR.x0, 55.0, z0, z1); glassWall(55.0, OFD.x0, z0, z1); inWall(OFD.x1, PKD.x0, z0, z1); inWall(PKD.x1, SR.x1, z0, z1); }
    inWall(OF.x1, PK.x0, OF.z0, SR.z0 - 0.3);
    inWall(SR.x1, WP.x0, WP.z0, WPD.z0); inWall(SR.x1, WP.x0, WPD.z1, SR.z1);
    box(OFD.x1 - OFD.x0, 0.3, 0.32, plasterB, (OFD.x0 + OFD.x1) / 2, 2.35, SR.z0 - 0.15, hi, false); box(PKD.x1 - PKD.x0, 0.3, 0.32, plasterB, (PKD.x0 + PKD.x1) / 2, 2.35, SR.z0 - 0.15, hi, false); box(0.32, 0.3, WPD.z1 - WPD.z0, plasterB, 70.75, 2.6, (WPD.z0 + WPD.z1) / 2, hi, false);
    // the door signs, on the showroom side (enamel, the way the whole building is signed)
    const plate = (txt, x, y, z, ry = 0, w = 1.0) => { const t = deps.signTex([{ t: txt, size: 40 }], '#1c2a5a', '#fbf3dc', 256, 64); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.rotation.y = ry; inner.add(m); return m; };
    plate('BRYAN · VERKOOP', BO.x0 + 1.4, 1.6, BO.z1 + 0.02, 0, 1.3); plate('ONDERDELEN & UPGRADES', 65.1, 0.62, -31.22 - BACK, 0, 2.4); plate('KANTOOR', OFD.x0 - 0.7, 1.6, SR.z0 + 0.02); plate('AFTERSALES', PKD.x1 + 0.8, 1.6, SR.z0 + 0.02, 0, 1.2); plate('WERKPLAATS', 70.57, 1.6, WPD.z0 - 0.75, -Math.PI / 2); plate('ALLEEN PERSONEEL', 70.93, 1.6, WPD.z0 - 0.8, Math.PI / 2, 1.3);
  }

  // ================================================================== furniture and the werkplaats: one vertex-coloured kit
  const SPOTS = {}; // named places for the story (where to stand, what to search)
  {
    const K = kit(), Kh = K; // one kit: the furniture stays when the roof folds away
    // the showroom: three turntables, the podium with its velvet rope, the round desk in the tower, a sofa, plants
    for (const { x, z } of Object.values(TT)) { K.cyl(2.3, 2.3, 0.1, 0x22252c, x, 0.08, z, 40); K.cyl(2.15, 2.15, 0.02, 0x3a3e46, x, 0.14, z, 40); K.cyl(2.32, 2.32, 0.03, 0xd8a83a, x, 0.05, z, 40); sol(x - 1.9, x + 1.9, z - 1.9, z + 1.9); }
    K.box(3.5, 0.08, 6.9, 0x1a1a1e, PODIUM.x, 0.04, PODIUM.z); K.box(3.25, 0.06, 6.65, 0x8a0a1e, PODIUM.x, 0.11, PODIUM.z); K.box(3.0, 0.04, 6.45, 0xd8a83a, PODIUM.x, 0.155, PODIUM.z); // a stepped plinth: black, royal red, gold
    { const z0 = PODIUM.z + 3.45, z1 = -16.9, L = z1 - z0, cz = (z0 + z1) / 2; K.box(2.3, 0.012, L, 0x8a0a1e, PODIUM.x, 0.038, cz); for (const sx of [-1.18, 1.18]) K.box(0.06, 0.014, L, 0xd8a83a, PODIUM.x + sx, 0.04, cz); } // the red carpet from the pavement through the glass doors to the plinth, gold edges
    for (const [x, z] of [[PODIUM.x - 1.9, PODIUM.z + 2.85], [PODIUM.x + 1.9, PODIUM.z + 2.85], [PODIUM.x - 1.9, PODIUM.z - 2.95], [PODIUM.x + 1.9, PODIUM.z - 2.95]]) { K.cyl(0.05, 0.05, 0.95, 0xd8a83a, x, 0.48, z, 8); K.cyl(0.14, 0.16, 0.05, 0xd8a83a, x, 0.03, z, 10); K.cyl(0.07, 0.07, 0.1, 0xd8a83a, x, 0.98, z, 8); }
    for (const [x0, z0, x1, z1] of [[PODIUM.x - 1.9, PODIUM.z - 2.95, PODIUM.x + 1.9, PODIUM.z - 2.95], [PODIUM.x - 1.9, PODIUM.z + 2.85, PODIUM.x - 1.9, PODIUM.z - 2.95], [PODIUM.x + 1.9, PODIUM.z + 2.85, PODIUM.x + 1.9, PODIUM.z - 2.95]]) { const L = Math.hypot(x1 - x0, z1 - z0); K.box(Math.abs(x1 - x0) > 0.1 ? L : 0.05, 0.05, Math.abs(z1 - z0) > 0.1 ? L : 0.05, 0x8a0a1e, (x0 + x1) / 2, 0.86, (z0 + z1) / 2); }
    SPOTS.podSol = sol(PODIUM.x - 1.95, PODIUM.x + 1.95, PODIUM.z - 3.05, PODIUM.z + 2.9);
    // the desk in the tower: a curved counter (segments), a brass lamp, a bowl of pepermuntjes, the brochure rack
    for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.42 + (Math.PI * 0.84 * i) / 8, r = 1.25; const dz = TOWER.z - 0.32 - Math.cos(a) * 0.42; K.box(0.48, 1.05, 0.45, 0x5a3018, TOWER.x + Math.sin(a) * r, 0.525, dz, -a); K.box(0.52, 0.05, 0.55, 0x2a1a10, TOWER.x + Math.sin(a) * r, 1.07, dz, -a); }
    sol(TOWER.x - 1.35, TOWER.x + 1.35, TOWER.z - 0.98, TOWER.z - 0.3);
    K.cyl(0.02, 0.06, 0.4, 0xd8a83a, TOWER.x - 0.8, 1.3, TOWER.z - 0.55, 6); K.cyl(0.12, 0.05, 0.12, 0x2a6a3a, TOWER.x - 0.8, 1.52, TOWER.z - 0.55, 10); K.cyl(0.12, 0.08, 0.06, 0xf2f2f2, TOWER.x + 0.6, 1.12, TOWER.z - 0.7, 10);
    K.box(0.6, 1.4, 0.3, 0x1c2a5a, 53.95, 0.7, -20.0); for (let i = 0; i < 3; i++) K.box(0.5, 0.02, 0.24, [0xf2b632, 0xfbf3dc, 0xc8102e][i], 53.95, 0.5 + i * 0.35, -19.88, 0, -0.3);
    // a Chesterfield and a low table for the customers, a ficus each side of the door
    K.box(2.0, 0.42, 0.85, 0x5a2414, 66.9, 0.21, -20.15); K.box(2.0, 0.45, 0.2, 0x5a2414, 66.9, 0.55, -19.8); for (const x of [65.9, 67.9]) K.box(0.2, 0.55, 0.85, 0x5a2414, x, 0.42, -20.15); K.box(1.0, 0.4, 0.55, 0x2a1a10, 66.9, 0.2, -21.25);
    for (const x of [DOOR.x0 - 0.4, DOOR.x1 + 0.4]) { K.cyl(0.24, 0.18, 0.4, 0xd8cfc0, x, 0.2, -19.65, 10); K.cyl(0.03, 0.03, 0.6, 0x4a3018, x, 0.7, -19.65, 5); K.geo(new THREE.IcosahedronGeometry(0.42, 0), 0x2f6a3a, x, 1.25, -19.65, 0, 0, 0, 1, 1.25, 1); sol(x - 0.25, x + 0.25, -19.9, -19.4); }
    sol(65.85, 67.95, -20.6, -19.55); sol(66.4, 67.4, -21.55, -20.95);
    // Bryan's office (2026-12-08, Tristan: "for the actual purchase Bryan asks you to step into his office"): a plaster box in the
    // back-left corner, a glass side to the showroom, BRYAN · VERKOOP on the door. His desk is its own group (it gets flipped, see
    // OFFICE below); his chair, a filing cabinet, the plant and a poster stay in the kit.
    inWall(BO.x0, BO.dx0, BO.z1 - 0.3, BO.z1); inWall(BO.dx1, BO.x1, BO.z1 - 0.3, BO.z1); glassWall(BO.x1 - 0.3, BO.x1, BO.z0, BO.z1 - 0.3);
    box(BO.dx1 - BO.dx0, 0.3, 0.32, plasterB, (BO.dx0 + BO.dx1) / 2, 2.35, BO.z1 - 0.15, hi, false);
    K.box(0.55, 0.08, 0.55, 0x1a1a1e, BO.bx - 0.35, 0.5, BO.dz); K.box(0.08, 0.7, 0.55, 0x1a1a1e, BO.bx - 0.62, 0.9, BO.dz); K.cyl(0.04, 0.04, 0.45, 0x8a8a8a, BO.bx - 0.35, 0.25, BO.dz, 6); // his chair, behind him
    K.box(0.5, 1.3, 0.6, 0xe8407a, 54.15, 0.65, BO.z1 - 0.75); for (let i = 0; i < 3; i++) K.box(0.4, 0.02, 0.02, 0x2a2a2e, 54.43, 0.35 + i * 0.4, BO.z1 - 0.75); sol(53.85, 54.45, BO.z1 - 1.1, BO.z1 - 0.4); // a pink filing cabinet, of course
    K.cyl(0.24, 0.18, 0.4, 0xd8cfc0, 54.4, 0.2, BO.z0 + 0.7, 10); K.cyl(0.03, 0.03, 0.6, 0x4a3018, 54.4, 0.7, BO.z0 + 0.7, 5); K.geo(new THREE.IcosahedronGeometry(0.42, 0), 0x2f6a3a, 54.4, 1.25, BO.z0 + 0.7, 0, 0, 0, 1, 1.25, 1); sol(54.15, 54.65, BO.z0 + 0.45, BO.z0 + 0.95);
    // the office: desk, two chairs, the safe, the key cabinet, a filing cabinet, a sofa, the window to the showroom
    const KB = { box: (w, h, d, c, x, y, z, ...r) => K.box(w, h, d, c, x, y, z - BACK, ...r), cyl: (a, b, h, c, x, y, z, ...r) => K.cyl(a, b, h, c, x, y, z - BACK, ...r), geo: (g, c, x, y, z, ...r) => K.geo(g, c, x, y, z - BACK, ...r) }, KhB = KB; // the back rooms, BACK further back
    KB.box(2.2, 0.08, 1.0, 0x4a2410, 57.6, 0.76, -32.4); KB.box(0.08, 0.72, 0.95, 0x3a1c0c, 56.55, 0.38, -32.4); KB.box(0.08, 0.72, 0.95, 0x3a1c0c, 58.65, 0.38, -32.4); KB.box(2.1, 0.6, 0.06, 0x3a1c0c, 57.6, 0.42, -32.85);
    KB.box(0.62, 0.08, 0.6, 0x1a1a1e, 57.6, 0.5, -33.4); KB.box(0.6, 0.85, 0.12, 0x1a1a1e, 57.6, 0.95, -33.72); KB.cyl(0.04, 0.04, 0.42, 0x8a8a8a, 57.6, 0.25, -33.4, 6);
    for (const x of [57.0, 58.2]) { KB.box(0.5, 0.06, 0.5, 0x7a1e14, x, 0.46, -31.5); KB.box(0.5, 0.5, 0.08, 0x7a1e14, x, 0.72, -31.25); }
    KB.box(0.4, 0.05, 0.3, 0x2a2a2e, 57.2, 0.82, -32.45); KB.box(0.36, 0.26, 0.03, 0x2a2a2e, 57.2, 0.97, -32.6); KB.box(0.3, 0.02, 0.22, 0xe8e0c8, 58.0, 0.81, -32.3); KB.cyl(0.05, 0.05, 0.1, 0xfbf3dc, 58.4, 0.85, -32.1, 8);
    KB.box(0.9, 1.1, 0.8, 0x3a3e44, 54.4, 0.55, -34.2); KB.cyl(0.13, 0.13, 0.05, 0xc8ccd2, 54.4, 0.7, -33.78, 12, Math.PI / 2); // the safe
    KB.box(0.9, 1.3, 0.12, 0x6a3a1a, 60.6, 1.55, -34.62); // the key cabinet on the wall
    KB.box(0.5, 1.3, 0.6, 0x8a8e94, 61.2, 0.65, -30.0); for (let i = 0; i < 3; i++) KB.box(0.4, 0.02, 0.02, 0x2a2a2e, 61.2, 0.35 + i * 0.4, -29.68);
    KB.box(1.8, 0.4, 0.8, 0x2a2018, 54.3, 0.2, -30.0, Math.PI / 2); KB.box(0.2, 0.42, 1.8, 0x2a2018, 53.95, 0.55, -30.0);
    KB.cyl(0.22, 0.18, 0.38, 0xd8cfc0, 60.9, 0.19, -28.4, 10); KB.geo(new THREE.IcosahedronGeometry(0.45, 0), 0x3a7a3a, 60.9, 1.0, -28.4, 0, 0, 0, 1, 1.4, 1);
    for (const [x0, x1, z0, z1] of [[56.45, 58.75, -32.95, -31.85], [57.25, 57.95, -33.8, -33.05], [53.9, 54.9, -34.65, -33.75], [60.9, 61.5, -30.35, -29.65], [53.8, 54.75, -30.95, -29.05], [60.6, 61.2, -28.7, -28.1]]) solB(x0, x1, z0, z1);
    SPOTS.desk = V3B(57.6, -31.6); SPOTS.safe = V3B(54.4, -33.4); SPOTS.keys = V3B(60.6, -34.0); SPOTS.chairT = V3B(57.6, -33.4);
    // Aftersales (2026-12-08, Tristan: "what's with the book section? make it an aftersales room with a Naknik who sells parts and
    // upgrades for the current car"; it was the Papierkamer): three steel racks of parts boxes, a navy counter with the till and the
    // fax, Smeerkees the Naknik behind it, an engine on a stand, stacks of tyres, the coffee machine stays
    const BOXC = [0xb08a5a, 0x9a7448, 0x1c2a5a, 0xc8102e, 0xb08a5a, 0xf2b632, 0x2a2a2e];
    for (const [i, x] of [[0, 63.2], [1, 65.8], [2, 68.4]]) { KB.box(2.2, 0.06, 0.62, 0x6a6e74, x, 0.03, -34.3); KhB.box(2.2, 2.3, 0.06, 0x6a6e74, x, 1.15, -34.62);
      for (let sh = 0; sh < 5; sh++) { const y = 0.2 + sh * 0.45, P = y + 0.2 > 1.05 ? KhB : KB; P.box(2.2, 0.03, 0.6, 0x8a8e94, x, y, -34.32);
        for (let j = 0; j < 6; j++) { if (r01() < 0.12) continue; const bx = x - 0.92 + j * 0.37; if ((i + sh + j) % 5 === 0) { for (let k = 0; k < 3; k++) P.cyl(0.07, 0.07, 0.2, [0x2a5a8a, 0xe8b020, 0xc8102e][k], bx - 0.1 + k * 0.1, y + 0.12, -34.3, 8); } // oil filters
          else P.box(0.32, 0.18 + r01() * 0.14, 0.42, BOXC[Math.floor(r01() * BOXC.length)], bx, y + 0.13, -34.3 + (r01() - 0.5) * 0.06, (r01() - 0.5) * 0.12); } }
      for (const sx of [-1.1, 1.1]) KB.box(0.05, 1.05, 0.62, 0x5a5e64, x + sx, 0.52, -34.3); solB(x - 1.12, x + 1.12, -34.7, -33.95); SPOTS['kast' + i] = V3B(x, -33.4); }
    // the counter: navy, a wooden top, a saffron stripe; the till, the fax, a parts catalogue, a bell
    KB.box(5.0, 1.0, 0.7, 0x1c2a5a, 65.1, 0.5, -31.6); KB.box(5.15, 0.06, 0.82, 0x4a2a14, 65.1, 1.03, -31.6); KB.box(5.0, 0.1, 0.02, 0xf2b632, 65.1, 0.82, -31.24);
    KB.box(0.42, 0.22, 0.36, 0x2a2a2e, 63.4, 1.17, -31.7); KB.box(0.3, 0.16, 0.03, 0x8ad0a0, 63.4, 1.34, -31.85, 0, -0.4); // the till
    KB.box(0.45, 0.2, 0.35, 0xe8e2d0, 66.9, 1.16, -31.7); KB.box(0.32, 0.02, 0.18, 0xffffff, 66.9, 1.27, -31.6, 0, -0.5); // the fax
    KB.box(0.42, 0.06, 0.3, 0xc8102e, 65.6, 1.09, -31.45, 0.2); KB.cyl(0.07, 0.08, 0.06, 0xd8a83a, 64.6, 1.09, -31.45, 10); // the catalogue and the bell
    solB(62.55, 67.65, -32.0, -31.2); SPOTS.fax = V3B(66.9, -30.6); SPOTS.balie = V3B(65.1, -30.55);
    // an engine on a stand (the block, the rocker cover, the red stand), stacks of tyres either side of the door
    { const ex = 69.3, ez = -30.6; KB.box(0.08, 0.7, 0.08, 0xc8102e, ex, 0.35, ez); KB.box(0.9, 0.06, 0.6, 0xc8102e, ex, 0.03, ez); KB.box(0.75, 0.5, 0.55, 0x4a4e56, ex, 0.95, ez); KB.box(0.7, 0.12, 0.3, 0xc8102e, ex, 1.26, ez); KB.cyl(0.18, 0.18, 0.06, 0x2a2a2e, ex + 0.4, 0.95, ez, 14, 0, 0, Math.PI / 2); solB(ex - 0.5, ex + 0.5, ez - 0.35, ez + 0.35); }
    for (const [tx, tz, n] of [[62.5, -28.7, 4], [63.3, -28.5, 3], [69.9, -32.4, 5]]) { for (let k = 0; k < n; k++) KB.cyl(0.33, 0.33, 0.22, 0x1a1a1c, tx, 0.11 + k * 0.23, tz, 14); KB.cyl(0.18, 0.18, 0.02, 0xc8ccd2, tx, n * 0.23 + 0.005, tz, 10); solB(tx - 0.35, tx + 0.35, tz - 0.35, tz + 0.35); }
    KB.box(0.6, 0.9, 0.5, 0x2a2a2e, 70.1, 0.45, -28.5); KB.box(0.55, 0.6, 0.45, 0x8a1e14, 70.1, 1.2, -28.5); KB.box(0.12, 0.08, 0.1, 0xfbf3dc, 70.1, 1.0, -28.2); solB(69.75, 70.45, -28.8, -28.2); SPOTS.koffie = V3B(69.6, -29.1);
    // the werkplaats: the two-post lift (its car comes later), the bench and tool wall, tyres, drums, the compressor
    for (const x of [72.6, 76.5]) { K.box(0.36, 3.0, 0.4, 0xc8102e, x, 1.5, -27.2); K.box(0.6, 0.06, 0.6, 0x3a3a3e, x, 0.03, -27.2); sol(x - 0.25, x + 0.25, -27.45, -26.95); }
    Kh.box(4.3, 0.2, 0.3, 0xc8102e, 74.55, 3.1, -27.2);
    KB.box(0.7, 0.92, 4.4, 0x6a4a2a, 77.75, 0.46, -31.4); KB.box(0.75, 0.06, 4.5, 0x3a2a1a, 77.75, 0.95, -31.4); solB(77.35, 78.2, -33.65, -29.15);
    KB.box(0.5, 0.35, 0.3, 0xc8102e, 77.7, 1.15, -32.6); SPOTS.toolbox = V3B(76.9, -33.0);
    for (let i = 0; i < 5; i++) KB.cyl(0.36, 0.36, 0.24, 0x1a1a1c, 71.6, 0.12 + i * 0.25, -33.8, 14); solB(71.2, 72.0, -34.2, -33.4);
    for (let i = 0; i < 3; i++) KB.cyl(0.3, 0.3, 0.88, [0x1f4fa0, 0xc8102e, 0x2f6a3a][i], 73.0 + i * 0.66, 0.44, -34.2, 12); solB(72.65, 74.65, -34.55, -33.85);
    K.box(0.5, 0.7, 0.8, 0xe8b020, 77.85, 0.35, -27.6); K.cyl(0.25, 0.25, 0.7, 0xe8b020, 77.6, 0.65, -28.4, 10, Math.PI / 2, Math.PI / 2); sol(77.45, 78.2, -28.8, -27.15);
    KB.box(0.7, 1.0, 1.6, 0x5a5e64, 71.4, 0.5, -30.5); solB(71.0, 71.8, -31.35, -29.65); SPOTS.lift = V3(74.55, -24.4);
    lot.add(K.build());
  }
  // wall dressing (canvases, the ink look): the tool wall, the certificates, the poster of the Phantom, the price cards
  {
    const wallPic = (t, w, h, x, y, z, ry = 0, parent = inner) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({ map: t })); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; };
    const tools = tex(512, 256, (g, w, h) => { g.fillStyle = '#c8a878'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(42,26,16,.35)'; for (let y = 10; y < h; y += 16) for (let x = 10; x < w; x += 16) g.fillRect(x, y, 3, 3);
      g.lineCap = 'round'; const T2 = [['#c8102e', 'span'], ['#2a2a2e', 'ham'], ['#1f4fa0', 'tang'], ['#c8102e', 'span'], ['#e8b020', 'scr'], ['#2a2a2e', 'span'], ['#1f4fa0', 'scr'], ['#2a2a2e', 'ham']];
      T2.forEach(([c, k], i) => { const x = 36 + i * 60, y = 40; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + 80, 22, 92, 0, 0, 7); g.stroke(); g.fillStyle = c; g.strokeStyle = INK;
        if (k === 'span') { g.fillRect(x - 4, y, 8, 150); g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.stroke(); } else if (k === 'ham') { g.fillStyle = '#8a5a2a'; g.fillRect(x - 5, y + 20, 10, 140); g.fillStyle = c; g.fillRect(x - 24, y, 48, 24); g.strokeRect(x - 24, y, 48, 24); } else if (k === 'tang') { g.lineWidth = 9; g.strokeStyle = c; g.beginPath(); g.moveTo(x - 10, y + 160); g.lineTo(x + 4, y); g.moveTo(x + 10, y + 160); g.lineTo(x - 4, y); g.stroke(); } else { g.fillRect(x - 6, y + 70, 12, 90); g.fillStyle = '#c8ccd2'; g.fillRect(x - 2, y, 4, 72); } });
      g.strokeStyle = INK; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); });
    wallPic(tools, 3.6, 1.2, 78.17, 1.65, -31.4 - BACK, -Math.PI / 2);
    const cert = tex(256, 192, (g, w, h) => { g.fillStyle = '#d8a83a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fbf6e8'; g.fillRect(14, 14, w - 28, h - 28); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#1c2a5a'; g.textAlign = 'center'; g.font = 'italic 700 20px Georgia, serif'; g.fillText('Verkoper van het Jaar', w / 2, 62); g.font = '900 34px Georgia, serif'; g.fillText('2004', w / 2, 104); g.font = '13px Georgia, serif'; g.fillText('Tryshtahn Auto', w / 2, 132); g.font = 'italic 11px Georgia, serif'; g.fillStyle = '#8a3220'; g.fillText('(enige deelnemer)', w / 2, 154); });
    wallPic(cert, 0.8, 0.6, 57.6, 1.75, -34.66 - BACK);
    const poster = tex(256, 352, (g, w, h) => { g.fillStyle = '#1c2a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2b632'; g.font = '900 40px Arial Black, Arial'; g.textAlign = 'center'; g.fillText('PHANTOM', w / 2, 52); g.fillStyle = '#d8b040'; g.strokeStyle = INK; g.lineWidth = 3;
      g.beginPath(); g.moveTo(30, 230); g.lineTo(40, 180); g.lineTo(90, 170); g.lineTo(120, 130); g.lineTo(200, 128); g.lineTo(222, 176); g.lineTo(232, 230); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#1c1c20'; for (const x of [70, 192]) { g.beginPath(); g.arc(x, 232, 22, 0, 7); g.fill(); g.stroke(); }
      g.fillStyle = '#9ad0f0'; g.beginPath(); g.moveTo(98, 168); g.lineTo(124, 136); g.lineTo(196, 134); g.lineTo(210, 168); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#fbf3dc'; g.font = 'italic 700 20px Georgia, serif'; g.fillText('Zo goed als nieuw.', w / 2, 296); g.font = '12px Arial'; g.fillText('Zo goed als betaald.', w / 2, 326); });
    wallPic(poster, 0.9, 1.24, 54.0, 1.55, -29.4, Math.PI / 2);
    const keysT = tex(192, 256, (g, w, h) => { g.fillStyle = '#6a3a1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8dcc0'; g.fillRect(10, 10, w - 20, h - 20); g.strokeStyle = INK; g.lineWidth = 2; g.strokeRect(10, 10, w - 20, h - 20); for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { const x = 34 + c * 40, y = 34 + r * 46; g.fillStyle = '#5a5a5e'; g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); if ((r * 4 + c) % 5 !== 3) { g.fillStyle = ['#c8102e', '#1f4fa0', '#2f6a3a', '#e8b020'][(r + c) % 4]; g.fillRect(x - 8, y + 6, 16, 12); g.fillStyle = '#c8ccd2'; g.fillRect(x - 2, y + 18, 4, 14); } } });
    wallPic(keysT, 0.85, 1.15, 60.6, 1.55, -34.55 - BACK);
    const map = tex(256, 192, (g, w, h) => { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5a8ab8'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(w / 2, h + 20, 60 + i * 34, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } g.fillStyle = '#c8102e'; g.beginPath(); g.arc(196, 70, 6, 0, 7); g.fill(); g.fillStyle = INK; g.font = '700 14px Georgia, serif'; g.fillText('KAASLAND', 12, 22); g.font = 'italic 11px Georgia, serif'; g.fillText('waar staat mijn auto?', 120, 182); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); });
    wallPic(map, 1.6, 1.2, 53.82, 1.6, -32.5 - BACK, Math.PI / 2);
    const memo = tex(256, 160, (g, w, h) => { g.fillStyle = '#f4f0e0'; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.font = '700 22px Georgia, serif'; g.fillText('AFTERSALES', 14, 34); g.font = 'italic 15px Georgia, serif'; ['1. Geen garantie.', '2. Zie regel 1.', '3. Koffie W 2, ook voor locals.'].forEach((l, i) => g.fillText(l, 18, 70 + i * 26)); g.strokeStyle = INK; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); });
    wallPic(memo, 0.9, 0.56, PKD.x1 + 1.4, 1.5, SR.z0 - 0.33, Math.PI);
  }

  // ================================================================== the cars: two turntables, the Phantom, a car on the lift, occasions
  const prof = {
    kombi: { n: 'Kaasland Kombi', W: 1.75, r: 0.1, wr: 0.31, body: [[-2.4, 0.3], [2.35, 0.3], [2.4, 0.85], [1.2, 0.95], [0.7, 1.48], [-2.3, 1.5], [-2.4, 0.95]], glass: [[1.15, 0.98], [0.7, 1.43], [-2.2, 1.45], [-2.3, 1.0]], lights: 'rect', d: { ws: [3, 4], rw: [6, 5, 0.1, 0.92], hood: [2, 3], grille: 'slats', gw: 0.75, gh: 0.17 } }, // the estate: printed windscreen and tailgate glass, shut lines, square lamps
    zuid: { ...PORSJEE, n: 'Zuidwester 911' }, // Henk's 911 shape (js/henk.js): frog-eye wings, fastback, whale tail; the lamps are added below
    // the Phantom after the real Rolls-Royce Phantom (VII): long and tall, an upright bonnet line, a short glasshouse set well back, a long rear door,
    // big wheels; the Pantheon grille, the Spirit of Ecstasy and the chrome bonnet strip are added below (dressCar)
    rolls: { n: 'Koninklijke Phantom', W: 2.12, r: 0.1, wr: 0.45, chromeHub: true, lights: 'rect', body: [[-3.1, 0.42], [3.15, 0.42], [3.22, 1.18], [1.3, 1.27], [0.5, 1.8], [-1.65, 1.82], [-2.5, 1.34], [-3.22, 1.25]], glass: [[1.2, 1.29], [0.52, 1.74], [-1.6, 1.76], [-2.3, 1.34]], d: { ws: [3, 4], rw: [6, 5, 0.15, 0.9], hood: [2, 3], boot: [7, 6] } }, // 6.4 m long, 1.85 m tall: bigger than anything on the kade
  };
  // the showroom extras makeCar does not know: the Zuidwester's frog-eye lamps, the Phantom's grille, mascot and bonnet strip
  const chromeM = new THREE.MeshStandardMaterial({ color: 0xe8ecf0, roughness: 0.12, metalness: 1 }), lampM = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, emissive: 0x888888, roughness: 0.1, metalness: 0.2 });
  let grilleTex = null;
  function dressCar(id, car) {
    if (id === 'zuid') for (const sd of [1, -1]) { const hl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI), lampM); hl.rotation.y = Math.PI / 2; hl.rotation.z = -0.35; hl.position.set(1.72, 0.74, sd * 0.58); car.add(hl);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.02, 6, 16), chromeM); ring.rotation.y = Math.PI / 2; ring.rotation.x = 0.35; ring.position.set(1.72, 0.74, sd * 0.58); car.add(ring); }
    if (id === 'rolls') {
      grilleTex = grilleTex || tex(128, 176, (g, w, h) => { g.fillStyle = '#0c0d10'; g.fillRect(0, 0, w, h); for (let x = 8; x < w - 4; x += 8) { const gr = g.createLinearGradient(x, 0, x + 6, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.5, '#9aa2ac'); gr.addColorStop(1, '#e4e8ee'); g.fillStyle = gr; g.fillRect(x, 4, 5, h - 8); } g.strokeStyle = '#f4f6f8'; g.lineWidth = 9; g.strokeRect(4, 4, w - 8, h - 8); });
      // the gold: deep, metallic, a clearcoat that holds the showroom lights
      const pm = car.userData.paint; if (pm) { pm.color.setHex(0xd9a640); if ('metalness' in pm) { pm.metalness = 0.82; pm.roughness = 0.2; } pm.emissive = new THREE.Color(0x3a2400); }
      const x = 3.24, gw = 0.74, gh = 0.62, gy = 0.86; // the Pantheon grille: a chrome temple front, upright, slats, a heavy surround and a cap
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.14, gh + 0.1, gw + 0.1), chromeM); frame.position.set(x - 0.05, gy, 0); car.add(frame);
      const face = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.2, metalness: 0.6 })); face.rotation.y = Math.PI / 2; face.position.set(x + 0.025, gy, 0); car.add(face);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, gw + 0.16), chromeM); cap.position.set(x - 0.06, gy + gh / 2 + 0.07, 0); car.add(cap);
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), new THREE.MeshStandardMaterial({ map: tex(64, 40, (g, w, h) => { g.fillStyle = '#e8ecf0'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1e'; g.font = '900 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('KK', w / 2, h / 2 + 2); }), metalness: 0.5, roughness: 0.3 }));
      badge.rotation.y = Math.PI / 2; badge.position.set(x + 0.03, gy + gh / 2 - 0.02, 0); car.add(badge); // the badge on the grille: KK, Koninklijke Kaasland
      // the Spirit of Ecstasy, bigger and proud: leaning into the wind, wings swept back, on a little plinth
      const lady = new THREE.Group(); lady.position.set(x - 0.08, gy + gh / 2 + 0.1, 0); car.add(lady);
      lady.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.04, 10), chromeM));
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.03, 0.17, 8), chromeM); body.position.set(0.02, 0.1, 0); body.rotation.z = 0.5; lady.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), chromeM); head.position.set(0.07, 0.18, 0); lady.add(head);
      for (const sd of [1, -1]) { const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.07), chromeM); wing.material.side = THREE.DoubleSide; wing.position.set(-0.03, 0.15, sd * 0.04); wing.rotation.set(sd * 0.55, 0, 0.55); lady.add(wing); }
      // chrome everywhere a Rolls has it: the bonnet strip, the window surrounds, the sills, a waistline; the coachline; coach-door handles
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.025, 0.09), chromeM); strip.position.set(2.25, 1.235, 0); strip.rotation.z = -Math.atan2(1.27 - 1.18, 3.22 - 1.3); car.add(strip);
      for (const sd of [1, -1]) {
        const zs = sd * 1.07;
        for (const [x0, y0, x1, y1] of [[1.2, 1.29, 0.52, 1.74], [0.52, 1.74, -1.6, 1.76], [-1.6, 1.76, -2.3, 1.34], [1.2, 1.3, -2.3, 1.34]]) { const l = Math.hypot(x1 - x0, y1 - y0), m = new THREE.Mesh(new THREE.BoxGeometry(l, 0.035, 0.025), chromeM); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, zs); m.rotation.z = Math.atan2(y1 - y0, x1 - x0); car.add(m); }
        const sill = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.07, 0.03), chromeM); sill.position.set(-0.05, 0.56, zs); car.add(sill);
        const waist = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.022, 0.02), chromeM); waist.position.set(0, 1.06, zs + sd * 0.004); car.add(waist);
        const coach = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.016, 0.012), new THREE.MeshStandardMaterial({ color: 0x5a3a10, roughness: 0.4 })); coach.position.set(0, 0.98, zs + sd * 0.006); car.add(coach);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.035), chromeM); handle.position.set(-0.5, 1.12, zs + sd * 0.01); car.add(handle); // the coach door: hinged at the back, its handle at the front
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.48), lampM); lamp.position.set(3.18, 1.07, sd * 0.66); car.add(lamp); // the slim daytime lamps above the main lights
      }
      { const roof = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.035, 1.96), new THREE.MeshStandardMaterial({ color: 0x14100c, roughness: 0.3, metalness: 0.4 })); roof.position.set(-0.57, 1.89, 0); car.add(roof); } // the two-tone: a black roof over the gold
      // the wheels: chrome discs and white walls
      const wr = 0.45; for (const [wx, sd] of [[2.0, 1], [2.0, -1], [-2.05, 1], [-2.05, -1]]) { const disc = new THREE.Mesh(new THREE.CylinderGeometry(wr * 0.62, wr * 0.62, 0.02, 20), chromeM); disc.rotation.x = Math.PI / 2; disc.position.set(wx, wr, sd * 1.09); car.add(disc);
        const ww = new THREE.Mesh(new THREE.RingGeometry(wr * 0.66, wr * 0.86, 24), new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.6, side: THREE.DoubleSide })); ww.position.set(wx, wr, sd * 1.085); car.add(ww); }
    }
    return car;
  }
  const MODELS = [
    { id: 'kombi', name: 'Kaasland Kombi', paint: 0xd8cca8, plate: 'TA-01-KK', others: 5000, prof: prof.kombi, x: 57.0, say: 'The Kombi. Boxy, honest, indestructible. Like me.' },
    { id: 'zuid', name: 'Zuidwester 911', paint: 0xc81e1e, plate: 'TA-91-ZW', others: 24000, prof: prof.zuid, x: 67.6, say: 'The Zuidwester. German engineering, Kaasland paperwork. Zero to frikandel in four seconds.' },
    { id: 'rolls', name: 'Koninklijke Phantom (gold)', paint: 0xd8b040, others: 250000, prof: prof.rolls, gold: true, say: 'The Phantom. Solid gold paint. The King of Kaasland has one. Well. Had one. Now I have it.' },
    // (2026-12-08, Tristan: "add one more car for sale") the super-SUV every footballer in Kaasland-Zuid parks on the pavement
    { id: 'urus', name: 'Uruskaas', paint: 0xe87a1a, plate: 'TA-88-UK', others: 60000, prof: FANCY_CARS.find((c) => c.n === 'Uruskaas'), say: 'The Uruskaas. A tractor company built it, now it is a supercar. Like me: I started with bicycles. Orange, because black is for people with something to hide.' },
  ];
  for (const M of MODELS) if (TT[M.id]) { M.x = TT[M.id].x; M.z = TT[M.id].z; }
  for (const c of MODELS) c.others *= MX; // car prices x M like Mo's vans (missed by the 2026-12-06 rescale): Kombi W 50.000, Zuidwester W 240.000, Uruskaas W 600.000, the Phantom W 2,5 miljoen
  const cars = [];
  const goldify = (c) => { if (c.userData.paint) { c.userData.paint.emissive = new THREE.Color(0x4a3400); c.userData.paint.color.setHex(0xe8c048); } };
  for (const M of MODELS.filter((m) => TT[m.id])) { const spin = new THREE.Group(); spin.position.set(M.x, 0.15, M.z); spin.rotation.y = M.x * 1.7; inner.add(spin); const c = dressCar(M.id, deps.makeCar({ profile: M.prof, paint: M.paint, rand: () => 0.5, plate: M.plate })); c.rotation.y = -Math.PI / 2; spin.add(c); cars.push({ ...M, spin }); }
  // the Phantom stands loose in the scene (no group) so it can be driven out in beat 3
  const PH = MODELS.find((m) => m.id === 'rolls'); let phantom = null, phantomV = null, phantomSol = null;
  function placePhantom(where) { // 'home' on the podium, 'hidden' under the dekzeil at Eddy's kerb, 'eddy' there too but uncovered and Eddy's
    if (!phantom) { phantom = dressCar('rolls', deps.makeCar({ profile: PH.prof, paint: PH.paint, rand: () => 0.5, plate: 'KONING-1' })); scene.add(phantom); }
    const home = where === 'home';
    const x = home ? PODIUM.x : HIDE.x, z = home ? PODIUM.z + DZ : HIDE.z;
    phantom.position.set(x, home ? 0.175 : 0, z); phantom.rotation.set(0, home ? -Math.PI / 2 : 0, 0); phantom.visible = where !== 'hidden'; phantom.userData.moved = false; // under the zeil only the zeil shows
    const half = phantom.userData.half || 2.85, W = phantom.userData.width || 2.0;
    if (phantomSol) { phantomSol.off = true; phantomSol.moved = true; }
    phantomSol = home ? null : solid(x - half, x + half, z - W / 2, z + W / 2);
    if (phantomV) { phantomV.B.x = x; phantomV.B.z = z; phantomV.B.h = phantom.rotation.y + Math.PI / 2; phantomV.solid = phantomSol; }
    tarp.visible = where === 'hidden'; tarp.position.set(HIDE.x, 0, HIDE.z);
  }
  // the dekzeil: a lumpy grey-green cover in the Phantom's shape
  const tarp = new THREE.Group(); scene.add(tarp); tarp.visible = false;
  { const m = lam({ color: 0x5a6a52 }); const b = new THREE.Mesh(new THREE.BoxGeometry(5.9, 1.25, 2.2, 6, 2, 3), m); const p = b.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 0) { p.setX(i, p.getX(i) * (p.getX(i) < 0 ? 1 : 0.92)); p.setZ(i, p.getZ(i) * 0.86); p.setY(i, y + Math.sin(p.getX(i) * 2.1) * 0.05 + (p.getX(i) > 1 ? -0.25 : 0)); } } b.geometry.computeVertexNormals(); b.position.y = 0.62; b.castShadow = true; tarp.add(b);
    const ropeM = lam({ color: 0xe8b020 }); for (const x of [-1.8, 0, 1.8]) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.025, 4, 16, Math.PI), ropeM); r.position.set(x, 0.1, 0); r.rotation.y = Math.PI / 2; r.scale.y = 1.15; tarp.add(r); } }
  const story0 = ST().phantom || 'home';
  placePhantom(story0 === 'home' && ST().s >= 3 ? 'hidden' : story0);
  // the "tijdelijk niet beschikbaar" card on the empty podium after beat 3
  const empty = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.0), new THREE.MeshBasicMaterial({ map: tex(256, 160, (g, w, h) => { g.fillStyle = '#fbf6e8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8a83a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#1c2a5a'; g.textAlign = 'center'; g.font = '900 26px Arial Black, Arial'; g.fillText('TIJDELIJK', w / 2, 58); g.fillText('UITVERKOCHT', w / 2, 92); g.font = 'italic 14px Georgia, serif'; g.fillStyle = '#8a3220'; g.fillText('vraag niet waarom', w / 2, 128); }) }));
  empty.position.set(PODIUM.x, 1.1, PODIUM.z + 2.25); empty.visible = false; lot.add(empty);
  { // the Phantom's stage: a crown plaque on the back wall and four brass uplighters at the plinth corners (drawn while Eddy is inside)
    const crown = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.9), new THREE.MeshBasicMaterial({ map: tex(384, 144, (g, w, h) => { g.fillStyle = '#1a1612'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d8a83a'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
      g.fillStyle = '#e8c048'; g.beginPath(); g.moveTo(w / 2 - 34, 58); g.lineTo(w / 2 - 34, 30); g.lineTo(w / 2 - 17, 44); g.lineTo(w / 2, 22); g.lineTo(w / 2 + 17, 44); g.lineTo(w / 2 + 34, 30); g.lineTo(w / 2 + 34, 58); g.closePath(); g.fill();
      g.textAlign = 'center'; g.font = 'italic 700 34px Georgia, serif'; g.fillText('De Koninklijke', w / 2, 96); g.font = '700 14px Georgia, serif'; g.fillText('PHANTOM · ZO GOED ALS BETAALD', w / 2, 124); }) }));
    crown.position.set(PODIUM.x, 1.55, SR.z0 + 0.04); inner.add(crown);
    const glowM = new THREE.MeshBasicMaterial({ color: 0xffd27a }), haloM = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
    for (const [dx, dz] of [[-1.62, -3.3], [1.62, -3.3], [-1.62, 3.3], [1.62, 3.3]]) { const u = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.1, 12), glowM); u.position.set(PODIUM.x + dx, 0.2, PODIUM.z + dz); inner.add(u); const h = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), haloM); h.rotation.x = -Math.PI / 2; h.position.set(PODIUM.x + dx, 0.19, PODIUM.z + dz); inner.add(h); SPOTS.cones = (SPOTS.cones || []).concat(u, h); } // brass uplighters at the plinth corners, warm halos
  }
  // a car up on the lift in the werkplaats, and two occasions in Eddy's bays (until he buys his own)
  const lifted = deps.makeCar({ model: 0, paint: 0x2f6a3a }); lifted.position.set(74.55, 1.75, -27.2); lifted.rotation.y = 0; inner.add(lifted);
  const occ = OWN_BAYS.slice(0, 2).map((b, i) => { const c = deps.makeCar({ model: i ? 6 : 3, paint: i ? 0xf2e8c8 : 0x1f4fa0 }); c.position.set(b.x, 0, b.z); c.rotation.y = i ? Math.PI : 0; scene.add(c); return c; });
  const occSol = OWN_BAYS.slice(0, 2).map((b, i) => { const c = occ[i], h = c.userData.half || 2.3, w = (c.userData.width || 1.8) / 2; return solid(b.x - h, b.x + h, b.z - w, b.z + w); });
  const priceCard = (txt, sub) => tex(256, 128, (g, w, h) => { g.fillStyle = '#fbf3dc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1c2a5a'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#c8102e'; g.textAlign = 'center'; g.font = '900 38px Arial Black, Arial'; g.fillText(txt, w / 2, 62); g.fillStyle = '#1c2a5a'; g.font = 'italic 700 16px Georgia, serif'; g.fillText(sub, w / 2, 100); });
  const cards = OWN_BAYS.slice(0, 2).map((b, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: priceCard(i ? 'W 39.500*' : 'W 14.500*', '*immigrant: dubbel') })); m.position.set(b.x + (i ? -1.2 : 1.2), 0.6, -4.3); m.rotation.x = -0.5; m.scale.set(1.25, 1.25, 1); scene.add(m); return m; }); // a card on the pavement by each occasion

  // ================================================================== people
  const tryshtahn = deps.makePerson(deps.LOOK_T, 1.08); scene.add(tryshtahn);
  const T_HOME = { x: TOWER.x, z: TOWER.z + 0.55, ry: Math.PI }; // behind the round desk, facing into the showroom
  const setT = (x, z, ry) => { tryshtahn.position.set(x, 0.03, z + DZ); tryshtahn.rotation.y = ry; }; // garage frame
  setT(T_HOME.x, T_HOME.z, T_HOME.ry);
  const bryan = deps.makePerson(LOOKS.bryan, 1.08); bryan.position.set(64.75, 0.03, -23.0 + DZ); bryan.rotation.y = -0.5; bryan.visible = false; scene.add(bryan); // on the showroom floor (drawn while Eddy is inside)
  const PEACE = { t: 0, w: 0 }; // now and then two fingers up: the right arm up, elbow bent, the hand by his face
  if (bryan.userData.ps2) bryan.userData.ps2.extra = (R, rot) => { const w = PEACE.w; if (w <= 0) return; rot('uarmR', [0, 0, 1], -1.25 * w); rot('uarmR', [1, 0, 0], -0.5 * w); rot('farmR', [0, 0, 1], -1.35 * w); rot('head', [0, 1, 0], -0.15 * w); };
  const inspector = deps.makePerson(LOOKS.inspector, 1.0); inspector.visible = false; scene.add(inspector);
  const bailiff = deps.makePerson(LOOKS.bailiff, 1.06); bailiff.visible = false; scene.add(bailiff);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.02), lam({ color: 0x8a5a2a })); clip.position.set(0.18, 1.05, 0.22); clip.rotation.x = -0.6; inspector.add(clip);
  const buyer = deps.passerBy(733); buyer.position.set(58.9, 0.03, -22.2 + DZ); buyer.rotation.y = Math.PI * 0.85; scene.add(buyer); buyer.visible = !D().seen;
  const myPrice = (M) => (localPrice() ? M.others : M.others * 2);

  // ================================================================== bought cars: Eddy's bays at the kerb
  const OWNABLE = MODELS.filter((m) => m.id !== 'rolls'); // bay i of OWN_BAYS for OWNABLE[i]
  const ownCars = {}; // id -> { g, v }
  function spawnOwned(id) {
    if (ownCars[id]) return ownCars[id];
    const i = OWNABLE.findIndex((m) => m.id === id); if (i < 0) return null; const M = OWNABLE[i], b = OWN_BAYS[i];
    if (occ[i]) { occ[i].visible = false; occSol[i].off = true; cards[i].visible = false; } // (the third bay has no occasion)
    const g = dressCar(M.id, deps.makeCar({ profile: M.prof, paint: M.paint, rand: () => 0.5 })); g.position.set(b.x, 0, b.z); g.rotation.y = i ? Math.PI : 0; scene.add(g);
    const sol = solid(b.x - (g.userData.half || 2.4), b.x + (g.userData.half || 2.4), b.z - (g.userData.width || 1.8) / 2, b.z + (g.userData.width || 1.8) / 2);
    const f = deps.fiets && deps.fiets(); const v = f ? f.adopt(g, { kind: 'car', name: `Jouw ${M.name}`, own: true, solid: sol, half: g.userData.half, width: g.userData.width }) : null;
    ownCars[id] = { g, v, sol }; applyMods(id); return ownCars[id];
  }

  // ================================================================== aftersales: Smeerkees the Naknik, parts and upgrades for Eddy's own cars
  // (2026-12-08, Tristan: "an aftersales room with a naknik there who sells parts and upgrades for the current car"). The current
  // car is the one of Eddy's own (the Tryshtahn cars he bought, and the Phantom once it is his) he drove last; another one is a
  // click away. Performance parts change how it drives in the street (bikes.js reads v.k), the respray and the wing show.
  // The van stays Garage Mo's patient (js/garage.js). Saved in ST().mods[id] and ST().curCar.
  const smeer = deps.makeNaknik ? deps.makeNaknik() : deps.makePerson(LOOKS.inspector, 0.8); smeer.position.set(65.1, 0.03, -32.6 - BACK + DZ); smeer.rotation.y = 0; smeer.visible = false; scene.add(smeer);
  const BASEK = { kombi: { vmax: 16, acc: 7.5, brake: 17, turn: 1.6, grip: 3 }, zuid: { vmax: 21, acc: 10.5, brake: 21, turn: 1.95, grip: 3.4 }, urus: { vmax: 22, acc: 10, brake: 20, turn: 1.6, grip: 3.3 }, rolls: { vmax: 19, acc: 8, brake: 17, turn: 1.35, grip: 3 } };
  const PARTS = [
    { id: 'motor', name: 'Engine tuning', max: 2, price: [3000, 8000], say: ['Stage one. A chip, a louder air filter, a sticker. Ten percent more top speed. The sticker is free.', 'Stage two. I opened her up. Do not ask what I put in. Twenty percent. Do not ask.'] },
    { id: 'uitlaat', name: 'Sports exhaust', price: [2000], say: ['Sports exhaust. She pulls harder off the line, and the whole kade hears you coming. Also the politie. Mostly the politie.'] },
    { id: 'banden', name: 'Sports tyres', price: [2500], say: ['Sticky tyres. Tighter corners, less sliding on the cobbles. In the rain, still sliding. It is Kaasland.'] },
    { id: 'remmen', name: 'Big brakes', price: [1800], say: ['Drilled discs, red callipers. She stops before the bollard now. Usually.'] },
    { id: 'spoiler', name: 'Rear wing', price: [1500], say: ['The wing. Does nothing at forty. Does nothing at a hundred. Looks like everything.'] },
    { id: 'kleur', name: 'Respray', price: [1200], again: true },
  ];
  const COLOURS = [['Saffraangeel', 0xf2b632], ['Grachtgroen', 0x2f6a4a], ['Nachtblauw', 0x1c2a5a], ['Shoarma-rood', 0xb0201a], ['Parelwit', 0xf2f0ea], ['Matzwart', 0x1a1a1e], ['Kaasoranje', 0xe87a1a]];
  const partPrice = (P, lvl) => P.price[Math.min(lvl, P.price.length - 1)] * MX * (localPrice() ? 1 : 2); // the same two columns as the front
  const mods = (id) => { const s = ST(); if (!s.mods || typeof s.mods !== 'object') s.mods = {}; return s.mods[id] || (s.mods[id] = {}); };
  function kOf(id) { const b = BASEK[id] || BASEK.kombi, m = mods(id), st = m.motor | 0;
    return { vmax: b.vmax * (1 + 0.1 * st) + (m.uitlaat ? 0.8 : 0), acc: b.acc * (m.uitlaat ? 1.25 : 1) * (1 + 0.06 * st), brake: b.brake + (m.remmen ? 7 : 0), turn: b.turn * (m.banden ? 1.12 : 1), grip: b.grip + (m.banden ? 1.4 : 0), rev: -5, r: 0.95, nose: 1.45 }; }
  function myCars() { const L = OWNABLE.filter((M) => ST().owned.includes(M.id) && ownCars[M.id]).map((M) => ({ id: M.id, name: M.name, g: ownCars[M.id].g, v: ownCars[M.id].v }));
    if (ST().phantom === 'eddy' && phantom) L.push({ id: 'rolls', name: 'Gouden Phantom', g: phantom, v: phantomV }); return L; }
  function addWing(id, g) {
    if (g.userData.wing) return; const half = g.userData.half || 2.4, W = (g.userData.width || 1.8) * 0.86; // car frame: nose at +x
    const S = { kombi: [0.32, 1.53, 1], urus: [0.55, 1.28, 1], zuid: [0.35, 0.98, 0], rolls: [0.45, 1.36, 0] }[id] || [0.4, 1.1, 0], roof = !!S[2], x = -half + S[0], y = S[1]; // the Kombi and the Uruskaas get a roof spoiler, the others a wing on the boot
    const m = new THREE.MeshStandardMaterial({ color: 0x1a1a1e, roughness: 0.3, metalness: 0.35 }), w = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, W), m); blade.position.set(x, y + (roof ? 0 : 0.2), 0); blade.rotation.z = 0.08; w.add(blade);
    if (!roof) for (const z of [-W * 0.32, W * 0.32]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.04), m); st.position.set(x + 0.05, y + 0.09, z); w.add(st); }
    g.add(w); g.userData.wing = w; }
  function applyMods(id) {
    const c = myCars().find((q) => q.id === id); if (!c) return; const m = mods(id);
    if (c.v) { c.v.k = Object.assign(c.v.k || {}, kOf(id)); }
    const pm = c.g.userData.paint; if (pm && m.kleur != null) { pm.color.setHex(m.kleur); if (pm.emissive) pm.emissive.setHex(0x000000); }
    if (m.spoiler) addWing(id, c.g);
  }
  const kmh = (id) => Math.round(kOf(id).vmax * 3.6);
  const SMEER_IDLE = ['Parts, upgrades, coffee. The coffee is the only thing here that is not an upgrade.', 'Tryshtahn sells you the car. I sell you the car again, one bolt at a time.', 'Bryan sends people back here crying. I give them a rag. The rag is also for sale.',
    'Your van? That is Garage Mo\'s patient. I do not touch vans. Vans have feelings.', 'Everything on these shelves fits every car. With a hammer.'];
  function smeerTalk() {
    const cars = myCars();
    if (!cars.length) return dialogue([['Smeerkees', 'Aftersales, Smeerkees, Naknik of the parts. Parts and upgrades, for your car.'], ['Eddy Jr.', 'I have a van.'], ['Smeerkees', 'The Oofmobiel? That is Garage Mo\'s patient, I do not touch vans. Buy a real car on the floor, Bryan will cry with joy. Then come back and we make it faster.']]);
    let cur = cars.find((q) => q.id === ST().curCar) || cars[cars.length - 1];
    const menu = () => {
      const m = mods(cur.id), opts = [], acts = [];
      for (const P of PARTS) {
        const lvl = m[P.id] | 0, max = P.max || 1;
        if (P.again) { opts.push(`${P.name} (${fmt(partPrice(P, 0))})`); acts.push(() => respray(P)); continue; }
        if (lvl >= max) { opts.push(`✓ ${P.name}${max > 1 ? ' stage ' + max : ''}: fitted`); acts.push(() => dialogue([['Smeerkees', 'Already on there. I can fit it twice, but then you pay twice and it does nothing twice.']], menu)); continue; }
        const p = partPrice(P, lvl); opts.push(`${P.name}${max > 1 ? ' stage ' + (lvl + 1) : ''} (${fmt(p)})`); acts.push(() => buyPart(P, lvl, p));
      }
      if (cars.length > 1) { opts.push('Another car'); acts.push(() => choice('Smeerkees', 'Which one goes on the lift?', [...cars.map((q) => q.name), 'Never mind'], (i) => { if (i < cars.length) { cur = cars[i]; ST().curCar = cur.id; save(); } menu(); })); }
      opts.push('Just looking'); acts.push(() => dialogue([['Smeerkees', pick(SMEER_IDLE)]]));
      choice('Smeerkees', `<i>Smeerkees wipes his hands on a rag that makes them dirtier.</i> Your <b>${cur.name}</b>: top ${kmh(cur.id)} km/u in the street. ${localPrice() ? 'Local price, Tryshtahn says. He went home early.' : 'Same price list as the front. You know which column.'}`, opts, (i) => acts[i] && acts[i]());
    };
    const buyPart = (P, lvl, p) => {
      if (state.money < p) return dialogue([['Smeerkees', `${fmt(p)}. You have ${fmt(state.money)}. I can fit half a part. Which half?`]], menu);
      addMoney(-p); mods(cur.id)[P.id] = lvl + 1; save(); applyMods(cur.id); beep(220, 0.06, 'square', 0.04); setTimeout(() => beep(330, 0.08, 'square', 0.04), 120);
      dialogue([['Smeerkees', P.say[Math.min(lvl, P.say.length - 1)]]], () => { toast('AFTERSALES', `${P.name}${(P.max || 1) > 1 ? ' stage ' + (lvl + 1) : ''} on your ${cur.name}${P.id === 'spoiler' ? '' : ` (top ${kmh(cur.id)} km/u)`}. It waits in its bay at the kerb.`, 3.5); menu(); });
    };
    const respray = (P) => {
      const p = partPrice(P, 0);
      choice('Smeerkees', `Respray, ${fmt(p)}. I do it in the werkplaats overnight. Overnight is twenty seconds. Which colour?`, [...COLOURS.map((c) => c[0]), 'Keep it'], (i) => {
        if (i >= COLOURS.length) return menu();
        if (state.money < p) return dialogue([['Smeerkees', 'Paint costs money. Primer is free, but then it is grey. You do not want grey.']], menu);
        addMoney(-p); mods(cur.id).kleur = COLOURS[i][1]; save(); applyMods(cur.id); beep(520, 0.1, 'sine', 0.04);
        dialogue([['Smeerkees', `${COLOURS[i][0]}. ${pick(['Beautiful. I would almost buy it myself. I cannot, I work here.', 'It is still wet. Do not lean on it. Do not let Bryan lean on it.', 'Same car, new car. That is aftersales.'])}`]], menu);
      });
    };
    menu();
  }
  addInteract({ pos: () => (inRect(player.position, PK) && !KEUR.on ? SPOTS.balie : far), r: 1.7, enabled: () => inRect(player.position, PK) && !KEUR.on, label: () => 'Smeerkees · parts & upgrades', act: smeerTalk });
  let lastRide = null;
  function trackCurrent() { const f = deps.fiets && deps.fiets(), c = f && f.current; if (c === lastRide) return; lastRide = c; if (!c) return; const q = myCars().find((x) => x.v === c); if (q && ST().curCar !== q.id) { ST().curCar = q.id; save(); } }
  let ownedReady = false;
  const ownedTick = () => { if (ownedReady || !(deps.fiets && deps.fiets())) return; ownedReady = true; for (const id of ST().owned) spawnOwned(id); if (ST().phantom === 'eddy' || K3.drive) adoptPhantom(); };
  function adoptPhantom() { const f = deps.fiets && deps.fiets(); if (!f || phantomV) return; phantomV = f.adopt(phantom, { kind: 'car', name: ST().phantom === 'eddy' ? 'Jouw Gouden Phantom' : 'Gouden Phantom', own: true, solid: phantomSol, half: phantom.userData.half || 2.85, width: phantom.userData.width || 2.0, enabled: () => K3.drive || ST().phantom === 'eddy' }); if (ST().phantom === 'eddy') applyMods('rolls'); }
  // ================================================================== buying a car: Bryan's office, the haggle, the immigrant tax, the table
  // (2026-12-08, Tristan: "for the actual purchase Bryan asks you to step into his office, then the negotiation phase starts; after
  // this Tryshtahn steps in and ups the price due to the immigrant tax he charges. Eddy flips out and flips the table.")
  // The haggle starts from the local price plus Bryan's "handling fee"; what Eddy gets off it survives the tax (the tax doubles the
  // deal, not the list price). With the local price (beat 4) Tryshtahn only sighs at the door.
  const desk = new THREE.Group(); desk.position.set(BO.dx - 0.5, 0, BO.dz); inner.add(desk); // pivots on its far edge, on Bryan's side
  { const wood = lam({ color: 0x5a2a14 }), dark = lam({ color: 0x2a1a10 }), add = (g, m, x, y, z, ry = 0) => { const me = new THREE.Mesh(g, m); me.position.set(x + 0.5, y, z); me.rotation.y = ry; desk.add(me); return me; };
    add(new THREE.BoxGeometry(1.0, 0.05, 1.6), wood, 0, 0.76, 0); add(new THREE.BoxGeometry(0.05, 0.72, 1.55), dark, 0.47, 0.37, 0); for (const z of [-0.76, 0.76]) add(new THREE.BoxGeometry(0.95, 0.72, 0.05), dark, 0, 0.37, z);
    add(new THREE.BoxGeometry(0.34, 0.01, 0.24), lam({ color: 0xfbf3dc }), 0.1, 0.79, 0.15, 0.2); add(new THREE.BoxGeometry(0.03, 0.02, 0.17), lam({ color: 0xd8a83a }), 0.12, 0.8, -0.18, 0.5); // the contract, the gold pen
    add(new THREE.BoxGeometry(0.06, 0.1, 0.42), lam({ color: 0xd8a83a }), 0.42, 0.83, 0.45); add(new THREE.BoxGeometry(0.22, 0.08, 0.18), lam({ color: 0xe8407a }), -0.2, 0.82, -0.5); // the nameplate, the pink phone
  }
  const deskSol = sol(BO.dx - 0.5, BO.dx + 0.5, BO.dz - 0.8, BO.dz + 0.8);
  const papers = []; { const pm = new THREE.MeshBasicMaterial({ color: 0xfbf3dc, side: THREE.DoubleSide }); for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.29), pm); p.visible = false; inner.add(p); papers.push({ m: p, v: new THREE.Vector3(), w: new THREE.Vector3() }); } }
  const OFFICE = { on: false, flip: -1 }; // flip: seconds since Eddy's hands hit the desk (-1: standing)
  function flipTable() {
    OFFICE.flip = 0; deskSol.off = true;
    for (const p of papers) { p.m.visible = true; p.m.position.set(BO.dx + (Math.random() - 0.5) * 0.4, 0.85, BO.dz + (Math.random() - 0.5) * 0.8); p.v.set(-1.5 - Math.random() * 2, 2.5 + Math.random() * 2.5, (Math.random() - 0.5) * 3); p.w.set(Math.random() * 9, Math.random() * 9, Math.random() * 9); }
    beep(70, 0.25, 'sawtooth', 0.09); setTimeout(() => beep(55, 0.3, 'square', 0.08), 260); setTimeout(() => beep(110, 0.12, 'triangle', 0.05), 420);
  }
  function flipStep(dt) {
    if (OFFICE.flip < 0) return; OFFICE.flip += dt; const t = Math.min(1, OFFICE.flip / 0.55);
    desk.rotation.z = (1 - (1 - t) * (1 - t)) * 1.95; desk.position.x = BO.dx - 0.5 - t * 0.15; // up and over onto Bryan's side
    for (const p of papers) if (p.m.visible && p.m.position.y > 0.04) { p.v.y -= 7 * dt; p.v.multiplyScalar(1 - dt * 1.2); p.m.position.addScaledVector(p.v, dt); p.m.rotation.x += p.w.x * dt; p.m.rotation.y += p.w.y * dt; p.m.rotation.z += p.w.z * dt; if (p.m.position.y <= 0.04) { p.m.position.y = 0.04; p.m.rotation.set(-Math.PI / 2, 0, Math.random() * 6); } }
  }
  function deskReset() { OFFICE.flip = -1; desk.rotation.z = 0; desk.position.x = BO.dx - 0.5; deskSol.off = false; for (const p of papers) p.m.visible = false; }
  const toOffice = () => { // Eddy in front of the desk, Bryan behind it
    player.position.set(BO.ex, 0, BO.dz + DZ); player.rotation.y = -Math.PI / 2; if (deps.snapCam) try { deps.snapCam(); } catch (e) { /* no snap */ }
    bryan.position.set(BO.bx, 0.03, BO.dz + DZ); bryan.rotation.y = Math.PI / 2; OFFICE.on = true; PEACE.w = 0;
  };
  const leaveOffice = () => { OFFICE.on = false; bryan.position.set(59.45, 0.03, -29.9 + DZ); BS.i = 4; BS.wait = 0.5; setT(T_HOME.x, T_HOME.z, T_HOME.ry); }; // out through the door, up the lane west of the podium
  function buy(M, who = 'Tryshtahn') {
    const B = who === 'Bryan', local = localPrice(), L0 = M.others;
    if (ST().owned.includes(M.id)) return dialogue([[who, 'You already have one! In your bay, out front. Polished it myself. With my sleeve.']]);
    if (state.money < myPrice(M)) return dialogue([[who, B ? pick(['Whoa, whoa. Love the enthusiasm, hate the wallet. Come back richer, friend.', `${fmt(myPrice(M))}, friend. You've got ${fmt(state.money)}. So close! Not really close.`]) : `${fmt(myPrice(M))}, Eddy. ${local ? 'Local price. ' : 'Immigrant price. '}You have ${fmt(state.money)}. I can count, it is my job.`]]);
    const intro = B ? [['Bryan', `The ${M.name}? Friend. FRIEND. Not out here, step into my office. We do this properly. Two fingers up!`]]
      : [['Tryshtahn', `The ${M.name}! Wonderful. Bryan does the paperwork. His office, in the back. I come and check. I always come and check.`]];
    dialogue(intro, () => { toOffice(); haggle(M, L0, local); });
  }
  function haggle(M, L0, local) {
    const r100 = (n) => Math.round(n / (100 * MX)) * 100 * MX; // whole hundreds (x M)
    let ask = r100(L0 * 1.1);
    dialogue([['Bryan', pick(['Sit, sit. Okay, you stand. Classic power move. I respect it.', 'Welcome to the office. The chair is for me, the view is for you.'])],
      ['Bryan', `The ${M.name}. List price ${fmt(L0)}, plus my handling fee. Handling. I handle. So: ${fmt(ask)}.`]], () => round1());
    const round1 = () => choice('Bryan', `<i>Bryan slides the contract over, pen first.</i> ${fmt(ask)}, friend. Do we have a deal?`, [`Deal (${fmt(ask)})`, `List price, no fee (${fmt(L0)})`, `Lowball: ${fmt(r100(L0 * 0.8))}`, 'Walk away'], (i) => {
      if (i === 0) return agreed(ask);
      if (i === 1) return dialogue([['Bryan', pick(['No fee? You\'re killing me. Fine. List price. Write that down, nobody believes me.', 'You know the list price. Respect. Okay. List price, no fee.'])]], () => agreed(L0));
      if (i === 2) { const ok = Math.random() < 0.5; ask = r100(L0 * (ok ? 0.95 : 1.04));
        return dialogue([['Bryan', ok ? `Ha! Eighty percent! Okay, okay. I like you. ${fmt(ask)}. That's under list. Don't tell my cousin.` : `Eighty percent? Friend. I have a cousin to feed. ${fmt(ask)}, final offer. Mostly final.`]], round2); }
      walkOut();
    });
    const round2 = () => choice('Bryan', `${fmt(ask)}. Two fingers up and we sign?`, [`Sign (${fmt(ask)})`, `Push once more: ${fmt(r100(L0 * 0.9))}`, 'Walk away'], (i) => {
      if (i === 0) return agreed(ask);
      if (i === 1) { const ok = Math.random() < 0.35; const p = ok ? r100(L0 * 0.9) : L0;
        return dialogue([['Bryan', ok ? `...You know what? Ninety percent. ${fmt(p)}. I am a terrible salesman today. I feel great.` : `No no no. Now it's list price, ${fmt(p)}, because you hurt my feelings.`]], () => agreed(p)); }
      walkOut();
    });
    const agreed = (deal) => {
      if (local) return dialogue([['Bryan', `${fmt(deal)}. SHAKE! Victory!`], ['Tryshtahn', '(in the doorway) Local price. Bryan, why is it under list? ...Fine. It hurts. Sign.']], () => { setT(BO.dx0 + 0.6, BO.z1 - 0.9, Math.PI); pay(M, deal, false); });
      setT(BO.dx0 + 0.6, BO.z1 - 0.8, Math.PI * 0.85); // Tryshtahn in the doorway
      dialogue([['Bryan', `${fmt(deal)}. Shake on it, friend. Two fingers up, that's a VICTO...`],
        ['Tryshtahn', 'STOP. Bryan. Bryan, Bryan, Bryan. Did you look at the papers? Look at the papers.'],
        ['Bryan', '...Oh no.'],
        ['Tryshtahn', `Immigrant. Immigrant tax, Bryan. It is policy. ${fmt(deal)} times two: ${fmt(deal * 2)}. I am not a monster, I let him keep the discount.`],
        ['Eddy Jr.', pick(['I was BORN on this street. Two hundred metres that way. You can SEE my dad\'s shop from your tower!', 'Double?! I have a Kaasland passport. I have a Kaasland library card. I have a Kaasland LIVER.', 'IMMIGRANT?! I went to the school on the corner! You sold my DAD a car!'])],
        ['Tryshtahn', 'Exactly what an immigrant would say.']], () => {
        flipTable(); dialogue([['Eddy Jr.', pick(['AAAAARGH!', 'ENOUGH!', 'TWO HUNDRED METRES!'])], ['Bryan', '(from under the desk) ...Two fingers up?'],
          ['Tryshtahn', pick(['That was oak. Real oak. I put it on your bill. ...Kidding! The price is the price.', 'You see, Bryan? Passion. Immigrants have passion. The price stays.', 'Feel better? Good. The tax does not care about your feelings. Neither do I. Lovingly.'])]], () => {
          if (state.money < deal * 2) return dialogue([['Tryshtahn', `${fmt(deal * 2)} and you have ${fmt(state.money)}. Come back when you are richer and calmer. Bryan, pick up the table.`]], () => { leaveOffice(); });
          choice('Tryshtahn', `${fmt(deal * 2)}. Immigrant price, with Bryan's discount. Sign, or walk.`, [`Sign anyway (${fmt(deal * 2)})`, 'Walk out'], (i) => { if (i === 0) pay(M, deal * 2, true); else walkOut(true); });
        });
      });
    };
    const walkOut = (flipped) => dialogue([[flipped ? 'Tryshtahn' : 'Bryan', flipped ? 'The car will be here tomorrow. Same price. The table, also tomorrow. Bryan, broom.' : pick(['No pressure, friend! Okay, a little pressure. She\'ll be here. Probably.', 'Walk away, walk away. They always come back. They ALWAYS come back.'])]], () => leaveOffice());
  }
  function pay(M, p, flipped) {
    addMoney(-p); ST().owned.push(M.id); save(); spawnOwned(M.id); const st = deps.stats && deps.stats(); if (st && st.add) try { st.add('carsBought'); } catch (e) { /* older stats */ }
    dialogue([['Bryan', pick([`SOLD! The ${M.name}! Two fingers up, friend, that's a victory!`, `Keys to the ${M.name}. Drive it like you stole it. Don't steal it.`, `The ${M.name} is yours. I'd cry, but I'm a professional.`])], ...(flipped ? [['Bryan', 'And, uh, the table. No charge. My cousin says no charge. My cousin is lying, check your bill.']] : []), ['Bryan', 'She\'s in your bay at the kerb, right out front. Tell your friends. Tell your enemies, I\'m not picky.']],
      () => { leaveOffice(); toast('GEKOCHT', `The ${M.name} is yours (${fmt(p)}). It waits in your bay at the kerb by the showroom. Smeerkees in aftersales sells parts and upgrades for it.`, 5); refresh(); });
  }


  // ================================================================== the story
  const K3 = { drive: false }; // beat 3: the Phantom is out of the showroom and on its way
  const KEUR = { on: false, t: 0, found: 0, has: [], searched: {}, inspT: 0, wp: 0, nag: 0 }; // beat 2
  const SEARCH = [ // the places a kentekenbewijs could be (three of them are, every time)
    { k: 'desk', at: () => SPOTS.desk, r: 1.4, label: 'Office desk · search the drawers', miss: ['Seventeen pens. All from other dealerships.', 'A bag of pepermuntjes and a parking ticket from 2009. Unpaid.'] },
    { k: 'safe', at: () => SPOTS.safe, r: 1.3, label: 'The safe · try the handle', miss: ['Locked. Of course. There is a note on it: "code = verjaardag". Whose birthday?', 'Locked. You hear something rattle inside. Probably cash. Probably not papers.'] },
    { k: 'kast0', at: () => SPOTS.kast0, r: 1.4, label: 'Parts rack A · dig', miss: ['Brake pads for a Kombi, a Zuidwester and a car labelled "de Belg". No papers.', 'A box of spark plugs. Under it, another box of spark plugs.'] },
    { k: 'kast1', at: () => SPOTS.kast1, r: 1.4, label: 'Parts rack B · dig', miss: ['Warranty cards for cars that do not exist. Very detailed ones.', 'A box marked "NIET OPENEN". It ticks. Eddy does not open it.'] },
    { k: 'kast2', at: () => SPOTS.kast2, r: 1.4, label: 'Parts rack C · dig', miss: ['Oil filters. Hundreds of them. Smeerkees counts them every morning, out loud.', 'A photo of Tryshtahn shaking hands with a man in a crown. The crown is cardboard.'] },
    { k: 'fax', at: () => SPOTS.fax, r: 1.3, label: 'The fax on the aftersales counter · check the tray', miss: ['A fax from Belgium: "Waar is mijn auto?" Underlined three times.', 'The fax prints one word as you watch: "MORGEN". Then it stops.'] },
    { k: 'koffie', at: () => SPOTS.koffie, r: 1.3, label: 'Coffee machine · look behind it', miss: ['A sticker: "KOFFIE W 2". Behind the machine, a second sticker: "W 2,50".', 'Dust. A lot of dust. And one stroopwafel, fossilised.'] },
    { k: 'toolbox', at: () => SPOTS.toolbox, r: 1.4, label: 'Werkplaats toolbox · rummage', miss: ['Spanners, a kroket in its paper, a Volendam bus timetable.', 'Somebody\'s lunch. He wrote "AFBLIJVEN" on it. In three languages.'] },
    { k: 'phantom', at: () => V3(PODIUM.x + 1.3, PODIUM.z + 1.0), r: 1.6, label: 'The Phantom · open the glovebox', miss: ['A box of tissues and a cassette: "Bhangra Hits 1994". Not papers.', 'The glovebox is full of other people\'s sunglasses.'] },
  ];
  function keurStart() {
    const s = ST(); KEUR.on = true; KEUR.t = 100; KEUR.found = 0; KEUR.searched = {}; KEUR.nag = 0;
    const ks = SEARCH.filter((q) => q.k !== 'safe' && (q.k !== 'phantom' || s.phantom === 'home' || !s.phantom)).map((q) => q.k); KEUR.has = []; while (KEUR.has.length < 3) { const k = pick(ks); if (!KEUR.has.includes(k)) KEUR.has.push(k); }
    inspector.visible = true; inspector.position.set(64.8, 0.03, -21.0 + DZ); KEUR.wp = 0; KEUR.inspT = 0;
    setT(66.4, -21.2, -Math.PI * 0.6); // by the sofa, away from the Phantom's glovebox
    toast('DE KEURING', 'Find 3 kentekenbewijzen somewhere in the building. 100 seconds. Tryshtahn keeps the inspector busy.', 5); refresh();
  }
  function keurEnd(win) {
    KEUR.on = false; const s = ST(); setT(T_HOME.x, T_HOME.z, T_HOME.ry);
    if (win) {
      s.s = 2; s.d = day(); s.keurDone = 1; save(); addMoney(600 * MX);
      dialogue([
        ['Inspecteur Van Dalen', 'Kombi: in order. Zuidwester: in order. The Phantom... also in order. That surprises me, meneer Tryshtahn. Professionally.'],
        ['Tryshtahn', 'Everything here is in order, inspecteur. Have another stroopwafel. Take the bag. Take two bags.'],
        ['Inspecteur Van Dalen', '...I will see myself out. Goedemiddag.'],
        ['Tryshtahn', 'EDDY. My brother. My hero. Where were they?'],
        ['Eddy Jr.', 'Everywhere. Your filing system is a crime scene.'],
        ['Tryshtahn', 'It is a system! Nobody can find anything, so nobody can take anything. Here. Six thousand. A local would get twelve thousand, but a local would not have found them.'],
        ['Tryshtahn', 'And because you are family now, almost: the financing department is OPEN. You want a car, you buy a car. Immigrant price, of course. Family is family, policy is policy.'],
      ], () => { inspector.visible = false; toast('KEURING GESLAAGD', `+${fmt(600 * MX)}. Tryshtahn now sells you cars: talk to him at the desk, bought cars wait at the kerb out front.`, 5); text(['Eddy', 'die inspecteur belde net', 'hij wil een Kadett kopen', 'ik zei immigrantenprijs', 'hij komt uit Zwolle', 'hij betaalde']); refresh(); });
    } else {
      s.keurFail = day(); save();
      dialogue([
        ['Inspecteur Van Dalen', 'No papers. No papers for anything. In thirty years I have never... I am writing this down. I am writing ALL of this down.'],
        ['Tryshtahn', 'Inspecteur, please, a stroopwafel, a Kombi for your wife...'],
        ['Inspecteur Van Dalen', 'Is that a bribe? It sounded like a bribe. A fine of fifteen hundred Wilders, and I come back tomorrow.'],
        ['Tryshtahn', 'Eddy. Tomorrow. Faster. My heart cannot do this twice.'],
      ], () => { inspector.visible = false; toast('KEURING MISLUKT', 'Tryshtahn paid the fine. The inspector comes back tomorrow: try again then.', 4); refresh(); });
    }
  }
  function searchAt(q) {
    if (KEUR.searched[q.k]) return toast('AL GEZOCHT', 'Nothing more here.', 1.4);
    KEUR.searched[q.k] = 1;
    if (KEUR.has.includes(q.k)) { KEUR.found++; beep(880, 0.08, 'sine', 0.05); setTimeout(() => beep(1320, 0.1, 'sine', 0.05), 90); toast(`KENTEKENBEWIJS ${KEUR.found}/3`, KEUR.found < 3 ? pick(['There! Folded into a menu of Shoarma Habibi.', 'Got one. It smells of motor oil and cumin.', 'Found it, under a stroopwafel. Of course.']) : 'That is all three. Bring them to Tryshtahn, fast.', 2.6); }
    else toast('NIETS', pick(q.miss), 2.4);
    refresh();
  }
  for (const q of SEARCH) addInteract({ pos: () => (KEUR.on && !KEUR.searched[q.k] ? q.at() : far), r: q.r, enabled: () => KEUR.on && !KEUR.searched[q.k] && inB(player.position), label: () => q.label, act: () => searchAt(q) });
  const text = (lines) => { try { const c = deps.chats && deps.chats(); if (c) c.text('tryshtahn', lines, 'showroom'); } catch (e) { /* no phone yet */ } };
  const refresh = () => { if (deps.refresh) deps.refresh(); };

  // Bryan works the floor (2026-12-08, Tristan: "Bryan needs to be an animated character like Eddy"): he strolls a loop past the
  // Zuidwester, along the glass front and round to the Kombi with the mocap walk, lingers at each car (peace sign now and then),
  // and stops to face Eddy when he comes close. The lane keeps clear of the turntables, the podium, the plants and the desk.
  // (2026-12-08 bigger showroom: he also takes the lane between the podium and the right-hand turntables back to the Uruskaas)
  const BW = [[64.75, -23.0, 2.2], [64.75, -28.4, 2.3], [64.75, -22.4, 0], [60.2, -22.3, 0], [59.75, -23.1, -2.25], [60.2, -21.0, 3.1], [64.75, -21.2, 0]].map(([x, z, f]) => ({ x, z: z + DZ, f }));
  const BS = { i: 0, wait: 2, v: 0 };
  function bryanWalk(dt, inside) {
    const P = player.position, b = bryan.position, near = inside && !KEUR.on && Math.hypot(P.x - b.x, P.z - b.z) < 3.2;
    if (OFFICE.on) { deps.animate(bryan, dt, 0); return; } // behind his desk
    const turnTo = (a, k) => { bryan.rotation.y += Math.atan2(Math.sin(a - bryan.rotation.y), Math.cos(a - bryan.rotation.y)) * Math.min(1, dt * k); };
    let v = 0;
    if (near || state.inDialogue) { turnTo(Math.atan2(P.x - b.x, P.z - b.z), 5); } // the peace sign keeps coming, now at Eddy
    else if (BS.wait > 0) { BS.wait -= dt; const w = BW[BS.i]; if (w.f) turnTo(w.f, 3); if (BS.wait <= 0) BS.i = (BS.i + 1) % BW.length; }
    else {
      const w = BW[BS.i], dx = w.x - b.x, dz = w.z - b.z, L = Math.hypot(dx, dz);
      if (L < 0.08) { BS.wait = w.f ? 3 + Math.random() * 4 : 0; if (!w.f) BS.i = (BS.i + 1) % BW.length; PEACE.t = 0; }
      else { v = 1.35; const st = Math.min(L, v * dt); b.x += dx / L * st; b.z += dz / L * st; turnTo(Math.atan2(dx, dz), 8); PEACE.w = 0; }
    }
    BS.v += (v - BS.v) * Math.min(1, dt * 6);
    deps.animate(bryan, dt, BS.v > 0.1 ? BS.v : 0);
  }
  // beat 1: Neef Bryan, the one who actually sells the cars (Tristan 2026-11-30: from Neon Vice's car salesman, Victory Vic)
  const metBryan = () => { const s = ST(); return !!(s.bryan || s.jasper); };
  const BRYAN_HI = ['Hey hey HEY! Look who\'s back! The showroom missed you. I missed you. My commission missed you.', 'Kick the tyres, friend. Kick \'em hard, they kick back.', 'Every car on this floor is pre-loved. By me. Personally.',
    'You\'ve got the look of somebody who needs a Zuidwester. Maybe two.', 'Peace, love and zero percent financing. Okay, not zero. Not even close.', 'My cousin sells cars like a hostage negotiation. I sell them like a party. Two fingers up!',
    'Rule of the floor: never buy from Tryshtahn on a Monday. Buy from me. Any day. Every deal\'s a win.', 'The car on the lift in the werkplaats? Don\'t ask. I don\'t do grease, friend. I do smiles.'];
  function bryanTalk() {
    const s = ST();
    if (KEUR.on) return dialogue([['Bryan', pick(['Papers? Friend, I sell the dream, the paperwork is my cousin\'s problem. Try the office. And aftersales. And the werkplaats. Good luck!', 'Inspecteur! Can I interest you in a test drive? No? A stroopwafel? Two fingers up! ...Eddy, GO.'])]]);
    if (!metBryan()) {
      return dialogue([
        ['Bryan', 'Hey hey HEY! Bryan, Tryshtahn Auto, and you just made the best decision of your life by walking in. Two fingers up, friend: one for the car, one for the price!'],
        ['Eddy Jr.', 'You work here?'],
        ['Bryan', 'Work? I SELL here. Tryshtahn owns the place, sure. But who actually moves the metal? This guy. His neef.'],
        ['Eddy Jr.', 'His neef. You.'],
        ['Bryan', 'By marriage. His aunt, my uncle, a wedding in Purmerend, three days, nobody remembers how. Family is family.'],
        ['Eddy Jr.', 'Does he give you the immigrant price too?'],
        ['Bryan', 'Me? Friend, I\'m from Volendam. I AM the local price.'],
        ['Eddy Jr.', 'I was born on this street. Two hundred metres that way.'],
        ['Bryan', 'And I believe you! Two fingers up: one for the street, one for you. Victory! ...He\'s still going to charge you double, though. I can\'t fix everything.'],
      ], () => { s.bryan = 1; s.s = Math.max(s.s, 1); s.d = day(); save(); toast('NEEF BRYAN', 'Tryshtahn owns the showroom, his neef Bryan sells the cars. Come back another day: Tryshtahn has a problem coming.', 4); refresh(); });
    }
    const L = BRYAN_HI.map((l) => ['Bryan', l]);
    if (s.s >= 3 && s.phantom !== 'home') L.push(['Bryan', 'The deurwaarder asked me about the Phantom. I sold him a Kombi. Two fingers up! He doesn\'t know yet.']);
    if (s.keurDone) {
      const opts = [], acts = [];
      for (const M of OWNABLE) if (!s.owned.includes(M.id)) { opts.push(`Sell me the ${M.name} (${fmt(myPrice(M))})`); acts.push(() => buy(M, 'Bryan')); }
      opts.push('Just chatting'); acts.push(() => dialogue([pick(L)]));
      return choice('Bryan', `<i>Bryan throws up two fingers.</i> ${pick(['Every deal\'s a win, friend!', 'What are we driving home today?', 'Hey hey HEY!'])}`, opts, (i) => acts[i] && acts[i]());
    }
    dialogue([pick(L)]);
  }
  addInteract({ pos: () => bryan.position, r: 1.9, enabled: () => inB(player.position) && !KEUR.on, label: () => (!metBryan() ? 'Bryan · "hey hey HEY!"' : 'Talk to Bryan'), act: bryanTalk });

  // beat availability, in story order
  const canKeur = () => { const s = ST(); return s.s === 1 && day() > (s.d | 0) && (!s.keurFail || day() > s.keurFail); };
  const canPhantom = () => { const s = ST(); return s.s === 2 && day() >= (s.d | 0) + 2 && rank() >= 2; };
  const canBailiff = () => { const s = ST(); return s.s === 3 && !s.bailiff && day() > (s.d | 0); };
  const canEre = () => { const s = ST(), o = orders(); return s.s === 3 && !!s.bailiff && !!(o && o.O().local); };
  // beat 3: the Phantom
  function phantomTalk() {
    dialogue([
      ['Tryshtahn', 'Eddy. Come. Into the office. Close the door. ...It is a wooden door. Close it properly.'],
      ['Tryshtahn', 'You know the Phantom. The golden one. The King of Kaasland had one, I always say.'],
      ['Eddy Jr.', 'You always say "had".'],
      ['Tryshtahn', 'Because I have it! But. Small detail. I never paid for it. Not the whole thing. Not... most of the thing.'],
      ['Tryshtahn', 'Tomorrow at eight o\'clock a deurwaarder comes. Meneer Dekker. Very serious man. He takes the Phantom, he takes my turntables, he takes my good stroopwafels.'],
      ['Eddy Jr.', 'So you want me to steal your own car.'],
      ['Tryshtahn', 'Borrow! From myself! Drive her out of the showroom, out of the glass doors, down the kade to your warehouse. Park her at your kerb. Bryan has a zeil, he "borrowed" it. Nobody looks for a golden Phantom outside a spice shed.'],
      ['Tryshtahn', 'Twenty thousand, when the deurwaarder has been and gone. A local would get forty. But a local has no warehouse with such an ugly kerb.'],
    ], () => choice('Tryshtahn', 'So? You take her?', ['Give me the keys.', 'Not now.'], (i) => {
      if (i !== 0) { ST().phantomAsked = 1; save(); return dialogue([['Tryshtahn', 'Eddy. Eight o\'clock. Tomorrow. My Phantom. Think about it fast.']]); }
      K3.drive = true; ST().phantomGo = day(); save(); adoptPhantom();
      dialogue([['Tryshtahn', 'Here, the keys. Gold too, of course. Slowly through the doors, she is wider than she looks. Like me.']], () => { toast('HET GOUDEN PHANTOM', 'Get in the Phantom on the podium, drive it out through the glass doors and park it at the kerb outside your warehouse (west end of the kade).', 6); refresh(); });
    }));
  }
  function phantomDelivered() {
    const s = ST(); const f = deps.fiets && deps.fiets(); if (f && f.current === phantomV) f.dismount();
    K3.drive = false; s.s = 3; s.d = day(); s.phantom = 'hidden'; save(); placePhantom('hidden');
    dialogue([['Eddy Jr.', '(A golden Phantom, at the kerb, outside a spice shed. Under a green zeil. Completely normal.)'], ['Eddy Jr.', '(Tomorrow the deurwaarder. Better go and look at that.)']],
      () => { toast('VERSTOPT', 'The Phantom is under a zeil outside your warehouse. Look in at the showroom tomorrow, when the deurwaarder comes.', 5); text(['eddy', 'ze staat goed?', 'onder het zeil?', 'niemand gezien?', 'ik slaap vannacht niet', 'ik slaap nooit']); refresh(); });
  }
  function bailiffScene() {
    const s = ST(); s.bailiff = 1; save();
    bailiff.visible = true; bailiff.position.set(PODIUM.x - 0.4, 0.03, -20.5 + DZ); bailiff.rotation.y = Math.PI; setT(PODIUM.x + 1.2, -20.6, -Math.PI * 0.7);
    dialogue([
      ['Deurwaarder Dekker', 'Meneer Tryshtahn. Dekker, gerechtsdeurwaarder. I am here for one Koninklijke Phantom, gold. It stands, according to my file, on a podium.'],
      ['Tryshtahn', 'A Phantom? Here? Look around, meneer Dekker. Kombi. Zuidwester. An orange Uruskaas. A sofa. This is a family business.'],
      ['Deurwaarder Dekker', 'There is a podium. With a velvet rope. And a sign that says "tijdelijk uitverkocht".'],
      ['Tryshtahn', 'Decoration. Very Kaasterdam School. Ask my neef, he has a diploma in podiums.'],
      ['Deurwaarder Dekker', '...I will be back, meneer Tryshtahn. Deurwaarders always come back. It is the only thing we enjoy.'],
      ['Tryshtahn', 'Goedemorgen! Drive safe! Mind the bollards! ...Eddy. EDDY. Did you see his face? Here. Twenty thousand. A local would get forty. A local would also be in prison.'],
    ], () => { bailiff.visible = false; setT(T_HOME.x, T_HOME.z, T_HOME.ry); addMoney(2000 * MX); s.d = day(); save(); toast('DE DEURWAARDER', `+${fmt(2000 * MX)}. The Phantom stays under its zeil at your kerb for now.`, 4); refresh(); });
  }
  function ereScene() {
    const s = ST();
    dialogue([
      ['Tryshtahn', 'Eddy. Into the office. No, not because of a problem. For once, not a problem.'],
      ['Tryshtahn', 'Eight cars. The keuring. The Phantom. You know what you are? You are a Kaaslander. A real one. I had it framed.'],
      ['Eddy Jr.', '"Ereburger van Tryshtahn Auto". ...I was born here, Tryshtahn.'],
      ['Tryshtahn', 'And finally it shows! From today the showroom has one price for you: the local price. It hurts me here. And here. Mostly in the wallet.'],
      ['Tryshtahn', 'And the Phantom. Meneer Dekker comes every week. Every week he finds a podium. Keep her. She is yours. The zeil too. A gift. Between locals.'],
      ['Eddy Jr.', 'You are giving me a car you never paid for.'],
      ['Tryshtahn', 'I am giving you a car I never paid for. That is how you know it is from the heart.'],
    ], () => { s.s = 4; s.d = day(); s.phantom = 'eddy'; save(); placePhantom('eddy'); adoptPhantom(); if (phantomV) phantomV.name = 'Jouw Gouden Phantom'; toast('EREBURGER', 'Local price at Tryshtahn Auto from now on, and the golden Phantom at your warehouse kerb is yours to drive.', 6); refresh(); });
  }

  // ================================================================== talking to Tryshtahn
  function firstVisit() {
    dialogue([
      ['Tryshtahn', 'My friend! Kaasland Kombi, full tank, new mats, fifty thousand Wilders. Special price. Today only.'],
      ['Customer', 'Deal! Fifty thousand. Here you go.'],
      ['Tryshtahn', 'Pleasure doing business! Drive safe, my brother, may your parking always be free!'],
      ['Eddy Jr.', 'Hi. I\'ll take one of those Kombis too.'],
      ['Tryshtahn', 'Ah! Welcome, welcome! The Kombi, for you... a hundred thousand Wilders.'],
      ['Eddy Jr.', 'He just paid fifty thousand. I heard it. I was standing right here.'],
      ['Tryshtahn', 'Yes, but he is from here. You are an immigrant to Kaasland. Immigrant price. Very standard. Everybody knows.'],
      ['Eddy Jr.', 'I was BORN on this street! My dad\'s shop is two hundred metres that way!'],
      ['Tryshtahn', 'Exactly what an immigrant would say. A hundred thousand. And I am being generous, because I like your face.'],
    ], () => { D().seen = 1; D().seenDay = day(); buyer.visible = false; save(); toast('TRYSHTAHN AUTO', 'The customer drove off in his W 50.000 Kombi. Your price: W 100.000. The guy in the pink blazer by the Zuidwester is Bryan, his neef. He actually sells the cars.', 5); });
  }
  function talk() {
    const s = ST();
    if (!D().seen) return firstVisit();
    if (KEUR.on) { if (KEUR.found >= 3) return keurEnd(true); return dialogue([['Tryshtahn', `${pick(['Inspecteur! Have you seen our coffee machine? It is from Italy. Well. Utrecht.', 'Another stroopwafel, inspecteur? They are warm. I warmed them. With my hands.', 'The papers are coming, inspecteur! My assistant is... organising them. Alphabetically. In Hebrew.'])}`], ['Tryshtahn', `(whispering) Eddy! ${3 - KEUR.found} more! Office, aftersales, werkplaats, anywhere! GO!`]]); }
    if (K3.drive) return dialogue([['Tryshtahn', 'Why are you still talking to me? The Phantom! The kerb! The zeil! Eight o\'clock!']]);
    if (canKeur()) {
      return dialogue([
        ['Tryshtahn', 'Eddy! Thank God. Do not look now. That man by the Zuidwester. Grey suit. Clipboard.'],
        ['Tryshtahn', 'KDW. Kaaslandse Dienst Wegverkeer. A keuring. He wants the kentekenbewijzen of all three cars. Now.'],
        ['Eddy Jr.', 'So give him the papers.'],
        ['Tryshtahn', 'The papers are... in the building. Somewhere. Office, aftersales, werkplaats, I am not a filing person, Eddy, I am a people person!'],
        ['Tryshtahn', 'I keep him busy. Stroopwafels, small talk, my cousin\'s holiday photos. You find three kentekenbewijzen. Quickly. Bring them to me.'],
      ], () => { inspector.visible = true; keurStart(); });
    }
    if (canPhantom() && !s.phantomAsked) return phantomTalk(); // once declined, it waits in the menu below
    if (canEre()) return ereScene();
    const ob = orders(), oo = ob ? ob.O() : null;
    if (ob && !(oo && oo.yes) && ob.talk()) return; // the side business (js/autobestel.js): the teaser and the pitch come first, once
    const opts = ['Just looking'], acts = [() => dialogue([['Tryshtahn', pick(['Eddy! My favourite immigrant! What can I overcharge you for today?', 'Welcome back! Prices went up since this morning. For you. Only for you.', 'My brother! You look like a man with a car-shaped hole in his heart. And a wallet-shaped hole I can make.', 'Have you met my cousin? In the werkplaats. He says "gezellig" too much. It is a medical condition.'])], ['Tryshtahn', `Today: the Kombi ${fmt(myPrice(cars[0]))}, the Zuidwester ${fmt(myPrice(cars[1]))}, the Uruskaas ${fmt(myPrice(cars[2]))}. ${localPrice() ? 'Local price. For you. It still hurts.' : 'Locals pay half. You are not a local.'}`]])];
    if (s.keurDone) for (const M of [...OWNABLE].reverse()) if (!s.owned.includes(M.id)) { opts.unshift(`Buy the ${M.name} (${fmt(myPrice(M))})`); acts.unshift(() => buy(M)); }
    if (!s.keurDone) { opts.unshift('Can I buy a car?'); acts.unshift(() => dialogue([['Tryshtahn', 'Financing department is closed for now. Come back soon, I will have paperwork. Lots of paperwork.'], ['Tryshtahn', 'Ask my neef Bryan how much paperwork. He will cry. Then he will try to sell you a Kombi.']])); }
    if (canPhantom() && s.phantomAsked) { opts.unshift('About the Phantom... give me the keys.'); acts.unshift(() => phantomTalk()); }
    if (ob && oo && oo.yes && rank() >= 2) { opts.unshift(oo.cur ? 'About the order...' : 'Any orders today?'); acts.unshift(() => { ob.talk(); }); } // the car orders, from the menu once agreed
    choice('Tryshtahn', `<i>Tryshtahn spreads his arms behind the round desk.</i> ${pick(['Eddy! Come, come.', 'My brother!', 'Welcome to Tryshtahn Auto. Eerlijke prijzen.'])}${metBryan() ? '' : ' <small>Have you met my neef Bryan? On the floor, in pink. You cannot miss him. Nobody can.</small>'}`, opts, (i) => acts[i] && acts[i]());
  }
  const tLabel = () => {
    if (!D().seen) return 'Listen in';
    if (KEUR.on) return KEUR.found >= 3 ? 'Tryshtahn · hand over the papers' : `Tryshtahn · ${KEUR.found}/3 papers`;
    if (canKeur()) return 'Tryshtahn · he looks nervous';
    if (canPhantom()) return 'Tryshtahn · "Eddy, a word"';
    if (canEre()) return 'Tryshtahn · he has a frame';
    return orders() && orders().O().cur ? 'Tryshtahn · bestelling' : 'Talk to Tryshtahn';
  };
  addInteract({ pos: () => (inB(player.position) || player.position.distanceTo(tryshtahn.position) < 2.6 ? tryshtahn.position : far), r: 2.5,
    enabled: () => (inB(player.position) || player.position.distanceTo(tryshtahn.position) < 2.6) && !bailiff.visible, label: tLabel, act: talk });
  cars.forEach((M) => addInteract({ pos: () => (inB(player.position) ? V3(M.x, M.z) : far), r: 2.75, enabled: () => inB(player.position) && !KEUR.on, label: () => `${M.name} · ${fmt(myPrice(M))} (locals: ${fmt(M.others)})`,
    act: () => dialogue([['Tryshtahn', M.say], ['Tryshtahn', ST().keurDone ? `For you: ${fmt(myPrice(M))}. Come to the desk, we do the paperwork. Some paperwork.` : `For you: ${fmt(myPrice(M))}. Not for sale yet, though. Paperwork.`]]) }));
  addInteract({ pos: () => (inB(player.position) && !K3.drive && phantom.parent && ST().phantom !== 'hidden' && ST().phantom !== 'eddy' && !KEUR.on ? V3(PODIUM.x, PODIUM.z + 3.75) : far), r: 1.4, enabled: () => inB(player.position) && !K3.drive && !KEUR.on && (ST().phantom || 'home') === 'home' && ST().s < 3,
    label: () => `${PH.name} · ${fmt(myPrice(PH))}`, act: () => dialogue([['Tryshtahn', PH.say], ['Tryshtahn', 'Not for sale. Not for you, not for a local, not for the King. She is... complicated.']]) });
  // the office things you can look at any time
  addInteract({ pos: () => (inRect(player.position, OF) && !KEUR.on ? SPOTS.keys : far), r: 1.3, enabled: () => inRect(player.position, OF) && !KEUR.on, label: () => 'Key cabinet · look', act: () => dialogue([['Eddy Jr.', pick(['(Forty hooks, thirty-one keys, nine labels that say "BELGIË".)', '(One hook says "PHANTOM". It is empty. The hook next to it says "PHANTOM 2". Also empty.)', '(A key on a pink keyring: "Monique". Eddy decides not to ask.)'])]]) });
  addInteract({ pos: () => (inRect(player.position, OF) && !KEUR.on ? V3B(57.6, -34.0) : far), r: 1.0, enabled: () => inRect(player.position, OF) && !KEUR.on, label: () => 'Certificate · read', act: () => dialogue([['Eddy Jr.', '(Verkoper van het Jaar 2004. In very small letters: "enige deelnemer". Only participant.)']]) });
  addInteract({ pos: () => (inRect(player.position, PK) && !KEUR.on ? SPOTS.koffie : far), r: 1.2, enabled: () => inRect(player.position, PK) && !KEUR.on, label: () => 'Coffee · W 2', act: () => { if (state.money < 2) return; addMoney(-2); dialogue([['Eddy Jr.', pick(['(It tastes of the Papierkamer. Of paper, mostly.)', '(Two Wilders. For the immigrant. Locals drink free, says a note in Bryan\'s handwriting.)', '(Hot. Brown. Technically coffee.)'])]]); } });

  // Jelle's door (js/jelle.js): once, the first time Eddy is in the werkplaats, when nothing else is on
  const jelle = createJelle({ THREE, scene, state, player, dialogue, toast, beep, save, makePerson: deps.makePerson, animate: deps.animate || (() => {}), makeCar: deps.makeCar, tryshtahn,
    inside: () => inB(player.position), home: () => setT(T_HOME.x, T_HOME.z, T_HOME.ry), done: () => !!D().jelle, setDone: () => { D().jelle = 1; save(); }, inWP: (p) => inRect(p, WP), busy: () => !!(deps.busy && deps.busy()),
    canStart: () => { const f = deps.fiets && deps.fiets(), o = orders(), oc = o && o.car; return !!D().seen && state.step === 'free' && !state.inDialogue && !state.inPC && !KEUR.on && !K3.drive && !canBailiff() && !(f && f.riding && f.riding()) && !(oc && oc.g && inRect(oc.g.position, WP)) && !(deps.busy && deps.busy()); } });
  // ================================================================== per frame
  let wasIn = false, t = 0, nagT = 0;
  const hud = document.createElement('div'); hud.id = 'keurhud';
  hud.style.cssText = 'position:fixed;left:50%;top:76px;transform:translateX(-50%);z-index:30;padding:6px 16px;border-radius:12px;background:rgba(28,42,90,.9);color:#fbf3dc;font:900 18px Arial Black,Arial,sans-serif;letter-spacing:1px;border:2px solid #f2b632;display:none;pointer-events:none;text-align:center';
  document.body.appendChild(hud);
  const INSP_WP = [[64.8, -21.0], [67.6, -22.0], [68.8, -21.0], [62.3, -20.6], [58.8, -21.6], [57.0, -22.0]];
  function update(dt) {
    t += dt; if (nagT > 0) nagT -= dt; ownedTick(); trackCurrent();
    const p = player.position, inside = inB(p);
    flipStep(dt); if (inside !== wasIn) { wasIn = inside; if (!inside && OFFICE.flip >= 0) deskReset(); // Bryan picks the table up once Eddy is gone
      hi.visible = !inside; inner.visible = inside; bryan.visible = inside || KEUR.on; smeer.visible = inside; if (phantom && !K3.drive && (ST().phantom || 'home') === 'home') phantom.visible = inside; light.intensity = inside ? 1.5 : 0; }
    if (deps.animate) { deps.animate(tryshtahn, dt); if (bryan.visible) { PEACE.t += dt; const ph = PEACE.t % 7; PEACE.w = ph < 0.4 ? ph / 0.4 : ph < 2.2 ? 1 : ph < 2.6 ? (2.6 - ph) / 0.4 : 0; bryanWalk(dt, inside); } if (buyer.visible) deps.animate(buyer, dt); if (smeer.visible) deps.animate(smeer, dt); if (inspector.visible) deps.animate(inspector, dt); if (bailiff.visible) deps.animate(bailiff, dt); }
    for (const c of cars) c.spin.rotation.y += dt * 0.25;
    if (Math.hypot(p.x - 62.25, p.z + 6.5) < 7 && !D().seen && !D().hinted) { D().hinted = 1; toast('TRYSHTAHN AUTO', 'Somebody is buying a car inside. Walk in and listen.', 3); }
    for (const fg of [FLAG.a, FLAG.b]) if (fg) { const pa = fg.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { const u = Math.abs(pa.getX(i)) + Math.abs(pa.getY(i)); pa.setZ(i, Math.sin(t * 3 + u * 3) * 0.08 * u); } pa.needsUpdate = true; }
    // beat 2: the inspector strolls the showroom, the clock runs
    if (KEUR.on) {
      KEUR.t -= dt; KEUR.inspT -= dt;
      const w = INSP_WP[KEUR.wp % INSP_WP.length], dx = w[0] - inspector.position.x, dz = w[1] + DZ - inspector.position.z, d = Math.hypot(dx, dz);
      if (d > 0.1 && KEUR.inspT <= 0) { const sp = Math.min(d, dt * 0.7); inspector.position.x += dx / d * sp; inspector.position.z += dz / d * sp; inspector.rotation.y = Math.atan2(dx, dz); }
      else if (KEUR.inspT <= 0) { KEUR.wp++; KEUR.inspT = 2.5 + Math.random() * 2; }
      tryshtahn.rotation.y = Math.atan2(inspector.position.x - tryshtahn.position.x, inspector.position.z - tryshtahn.position.z);
      hud.style.display = 'block'; hud.innerHTML = `DE KEURING · ${Math.max(0, Math.ceil(KEUR.t))} s · ${KEUR.found}/3 <span style="font:700 12px Arial;letter-spacing:0;display:block;color:#f2b632">${KEUR.found >= 3 ? 'Bring them to Tryshtahn!' : 'kentekenbewijzen'}</span>`;
      if (KEUR.t < 20 && !KEUR.nag) { KEUR.nag = 1; toast('TRYSHTAHN', '"Inspecteur! Have you seen my cousin\'s holiday photos? All four hundred?" (Twenty seconds!)', 3); }
      if (KEUR.t <= 0 && !state.inDialogue) { hud.style.display = 'none'; if (KEUR.found >= 3) keurEnd(true); else keurEnd(false); }
      if (!onLot(p) && !inside && nagT <= 0) { nagT = 6; toast('TRYSHTAHN', '"Eddy?! Where are you going? The papers are INSIDE!"', 3); }
    } else if (hud.style.display !== 'none') hud.style.display = 'none';
    SPOTS.podSol.off = K3.drive || ST().s >= 3;
    if (SPOTS.cones) { const on = !K3.drive && (ST().phantom || 'home') === 'home'; for (const c of SPOTS.cones) c.visible = on; } // the rope comes down for the drive out, and stays down once she is gone
    // beat 3: on the road with the Phantom
    if (K3.drive && phantomV) {
      const B = phantomV.B, f = deps.fiets && deps.fiets(), riding = f && f.current === phantomV;
      empty.visible = !inRect({ x: B.x, z: B.z }, { x0: PODIUM.x - 2, x1: PODIUM.x + 2, z0: PODIUM.z - 3.25, z1: PODIUM.z + 3.05 });
      if (riding && B.x > HIDE.x0 && B.x < HIDE.x1 && B.z > HIDE.z0 - 0.6 && B.z < HIDE.z1 + 0.6 && Math.abs(B.v) < 1.2) phantomDelivered();
    } else empty.visible = ST().s >= 3;
    // beat 3 next day: the deurwaarder is waiting at the podium when Eddy walks in
    if (inside && canBailiff() && !state.inDialogue && !KEUR.on) bailiffScene();
    jelle.update(dt); if (window.__sme && !window.__sme.jelle) window.__sme.jelle = jelle; // test hook: S.jelle.play()
  }
  function objective() {
    if (KEUR.on) return KEUR.found >= 3 ? 'Bring the three kentekenbewijzen to <b>Tryshtahn</b>, before the inspector runs out of stroopwafels.' : `<b>De Keuring</b>: find <b>${3 - KEUR.found}</b> more kentekenbewijs${3 - KEUR.found === 1 ? '' : 'zen'} in Tryshtahn's office, aftersales or the werkplaats. ${Math.max(0, Math.ceil(KEUR.t))} s left.`;
    if (K3.drive) { const f = deps.fiets && deps.fiets(); return f && phantomV && f.current === phantomV ? 'Drive the <b>golden Phantom</b> down the kade and park it at the kerb outside <b>your warehouse</b> (the green marker).' : 'Get in the <b>golden Phantom</b> on the podium and drive it out through the glass doors.'; }
    return '';
  }
  // a marker over the hiding place while the Phantom is on its way
  const hideMark = new THREE.Mesh(new THREE.PlaneGeometry(HIDE.x1 - HIDE.x0, HIDE.z1 - HIDE.z0), new THREE.MeshBasicMaterial({ map: tex(512, 224, (g, w, h) => { g.strokeStyle = '#5ae08a'; g.lineWidth = 14; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#5ae08a'; g.font = '900 64px Arial Black, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('PHANTOM', w / 2, h / 2); }), transparent: true, depthWrite: false, opacity: 0.8 }));
  hideMark.rotation.x = -Math.PI / 2; hideMark.position.set(HIDE.x, 0.05, HIDE.z); hideMark.renderOrder = 3; scene.add(hideMark);
  const _upd = update; const update2 = (dt) => { _upd(dt); hideMark.visible = K3.drive; if (K3.drive) hideMark.material.opacity = 0.55 + 0.3 * Math.sin(t * 5); };
  // after a reload in the middle of beat 3: the Phantom is back on its podium and the keys are still Eddy's
  if (ST().phantomGo && ST().s === 2) { K3.drive = true; }
  if (!K3.drive && (ST().phantom || 'home') === 'home') phantom.visible = false; // drawn once Eddy walks in
  try { const keep = (o) => o.parent !== lot && o.parent !== hi || o === empty || o === FLAG.a || o === FLAG.b || cards.includes(o); mergeStatic(lot, keep); mergeStatic(hi, keep); } catch (e) { /* merging is only an optimisation */ }

  const inside = () => inB(player.position);
  return { update: update2, cam: () => jelle.cam(), jelle, inside, inShow, onLot, objective, tryshtahn, bryan, cars, show: { ...BLD, cx: 62.25, cz: -27.5 }, phantom: () => phantom, phantomV: () => phantomV, ST,
    test: { lot, hi, inner, occ, keurStart, keurEnd, KEUR, SEARCH, phantomTalk, phantomDelivered, bailiffScene, ereScene, buy, spawnOwned, OFFICE, flipTable, deskReset, desk, smeerTalk: () => smeerTalk(), smeer, mods, kOf, applyMods, myCars, placePhantom, K3, canKeur, canPhantom, canBailiff, canEre, SPOTS, HIDE, adoptPhantom } };
}
