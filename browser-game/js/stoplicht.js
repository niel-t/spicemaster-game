// Verkeerslichten (Tristan 2026-12-07: "create stoplights in the city, at intersections"). Where a dwarsstraat crosses one of a
// district's long streets in the middle of the grid (a real crossroads, not a rotonde or a T), four Dutch traffic lights stand
// on the corners: a dark grey mast with a black three-lamp head (red on top) on a dark back board with a thin white edge facing the traffic coming in on the right, a small
// bike light under it, and a white wachtknop box for walkers. A white stop line runs across each incoming lane.
//
// All the lights in a district run on one clock (cycle() below): the long street gets green, amber, a moment of all-red, then
// the dwarsstraat gets its turn. The lamps of each colour and direction share one material and one merged mesh, so the whole
// district costs a handful of draw calls; tick() only swaps six colours. js/straatleven.js asks phase('main') and stops the
// street traffic at the stop line on red (and on amber when there is still room to stop).

const CYCLE = [['main', 'green', 12], ['main', 'amber', 3], ['all', 'red', 2], ['side', 'green', 7], ['side', 'amber', 3], ['all', 'red', 2]];
const LEN = CYCLE.reduce((s, c) => s + c[2], 0);
const ON = { red: 0xff2a1e, amber: 0xffb020, green: 0x2aff6a }, OFF = { red: 0x3a1210, amber: 0x3a2a10, green: 0x0e2e18 };

// where the lights are for a time t (seconds): 'green' | 'amber' | 'red' for the long street ('main') or the dwarsstraat ('side')
export function phaseAt(t, axis) {
  let u = ((t % LEN) + LEN) % LEN;
  for (const [who, col, d] of CYCLE) { if (u < d) return who === axis ? col : 'red'; u -= d; }
  return 'red';
}
export const now = () => performance.now() / 1000;
export const phase = (axis) => phaseAt(now(), axis);

// deps: THREE, kit; list: [{ x, z, n, s }] junctions, with a dwarsstraat to the north and / or the south. dims, from the middle of the long
// street: n, s: the kerbs at its lanes, west, east: [z0, z1] of the lane that way; hwS: half the dwarsstraat; stopM: how far from the
// centre the long street's stop lines lie, stopS: how far from the lanes the dwarsstraat's (both behind the zebras)
export function buildLights(deps, list, dims, parent) {
  const { THREE } = deps, K = deps.kit(), low = deps.low, WH = 0xf4f2ec, POLE = 0x3a3e44, HEAD = 0x15171a;
  const { n, s, west, east, hwS, stopM, stopS } = dims, mats = {}, geos = {};
  for (const a of ['main', 'side']) for (const c of ['red', 'amber', 'green']) { mats[a + c] = new THREE.MeshBasicMaterial({ color: OFF[c] }); geos[a + c] = []; }
  const lampDisc = (axis, col, x, y, z, ry, r) => { const g = new THREE.CircleGeometry(r, low ? 10 : 16); g.rotateY(ry).translate(x, y, z); geos[axis + col].push(g.toNonIndexed()); };
  // one light: the mast at (x, z), the head facing direction ry (the way the light shines, towards the oncoming driver)
  const light = (axis, x, z, ry) => {
    const fx = Math.sin(ry), fz = Math.cos(ry); // a unit vector along the way the lamps face
    K.cyl(0.07, 0.08, 3.3, POLE, x, 1.65, z, 8); K.cyl(0.13, 0.15, 0.18, POLE, x, 0.09, z, 8);
    // the head: a black box with a white-edged back board, three lamps with little visors
    K.box(0.62, 1.32, 0.04, 0x2a2c30, x - fx * 0.13, 2.86, z - fz * 0.13, ry); K.box(0.58, 1.28, 0.02, WH, x - fx * 0.105, 2.86, z - fz * 0.105, ry); K.box(0.52, 1.22, 0.03, HEAD, x - fx * 0.09, 2.86, z - fz * 0.09, ry); // dark back, a thin white edge on the front
    K.box(0.34, 1.08, 0.24, HEAD, x, 2.86, z, ry);
    [['red', 3.21], ['amber', 2.86], ['green', 2.51]].forEach(([c, y]) => { lampDisc(axis, c, x + fx * 0.125, y, z + fz * 0.125, ry, 0.12);
      if (!low) K.box(0.3, 0.03, 0.14, HEAD, x + fx * 0.19, y + 0.14, z + fz * 0.19, ry); });
    // the bike light: three small lamps lower down, on an arm round the side of the mast
    const sx = Math.cos(ry), sz = -Math.sin(ry); // sideways
    K.box(0.2, 0.62, 0.16, HEAD, x + sx * 0.22, 1.72, z + sz * 0.22, ry);
    [['red', 1.92], ['amber', 1.72], ['green', 1.52]].forEach(([c, y]) => lampDisc(axis, c, x + sx * 0.22 + fx * 0.085, y, z + sz * 0.22 + fz * 0.085, ry, 0.065));
    // the wachtknop for walkers, on the pavement side of the mast
    K.box(0.16, 0.26, 0.12, 0xe8e6e0, x - sx * 0.12, 1.05, z - sz * 0.12, ry); K.box(0.06, 0.06, 0.02, 0x1a1a1a, x - sx * 0.12 + fx * 0.065, 1.08, z - sz * 0.12 + fz * 0.065, ry);
  };
  // a stop line across the incoming half of a road: (cx, cz) its middle, along: 'x' when the road runs along x
  const stopLine = (cx, cz, w, alongX) => K.box(alongX ? 0.3 : w, 0.012, alongX ? w : 0.3, WH, cx, 0.05, cz);
  for (const J of list) {
    const { x, z } = J;
    // the long street: eastbound traffic keeps to the south half (z > centre), westbound to the north half
    light('main', x - stopM + 0.4, z + s + 0.7, -Math.PI / 2); stopLine(x - stopM, z + (east[0] + east[1]) / 2, east[1] - east[0] - 0.3, true);
    light('main', x + stopM - 0.4, z + n - 0.7, Math.PI / 2); stopLine(x + stopM, z + (west[0] + west[1]) / 2, west[1] - west[0] - 0.3, true);
    // the dwarsstraat: southbound keeps west (x < centre), northbound east
    if (J.n) { light('side', x - hwS - 0.7, z + n - stopS + 0.4, Math.PI); stopLine(x - hwS / 2, z + n - stopS, hwS - 0.3, false); }
    if (J.s) { light('side', x + hwS + 0.7, z + s + stopS - 0.4, 0); stopLine(x + hwS / 2, z + s + stopS, hwS - 0.3, false); }
  }
  const out = [];
  const km = K.build(); if (km) { km.castShadow = !low; parent.add(km); out.push(km); }
  for (const k of Object.keys(geos)) if (geos[k].length) { const m = new THREE.Mesh(merge(THREE, geos[k]), mats[k]); parent.add(m); out.push(m); }
  let last = '';
  // swap the colours to the clock (cheap: six materials)
  function tick() {
    const pm = phase('main'), ps = phase('side'), key = pm + ps; if (key === last) return; last = key;
    for (const c of ['red', 'amber', 'green']) { mats['main' + c].color.setHex(pm === c ? ON[c] : OFF[c]); mats['side' + c].color.setHex(ps === c ? ON[c] : OFF[c]); }
  }
  tick();
  return { meshes: out, tick, list, stopM };
}

function merge(THREE, geos) {
  let n = 0; for (const g of geos) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * s); let o = 0; for (const g of geos) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  for (const g of geos) g.dispose(); out.computeBoundingSphere(); return out;
}
