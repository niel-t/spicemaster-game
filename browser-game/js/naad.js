// De naad (2026-12-09, Tristan: "district driving should feel the same as highway driving, and the switch between them seamless
// both ways, maybe even open world if possible"). No loading card between a quarter and the snelweg any more.
//
// The world is not one map: every district town (js/wijk.js) lives in its own patch far from the home streets, and the roads of
// the map (js/ringweg.js, the A10, its aansluitingen and the stadsroutes) live in theirs. Rebuilding Kaasland as one continuous
// map would mean moving every town and every system that knows its coordinates, and drawing all of it at once is more than a
// phone can carry. So the pieces are stitched instead, the way a portal is in a game engine:
//   - each stadsroute ends at a gate; the town of that quarter (or the home kade, for the Eddylaan) has a neck where its first
//     street widens into the same 2x2 road. The whole road network is laid down (turned and moved as one group: ringweg
//     setAnchor) so that its gate lies exactly on the town's neck. Both are drawn, so from the stadsroute you see the town ahead,
//     and from the town the stadsroute running out to the A10.
//   - when the van rolls through the gate, nothing moves at all: the trip ends (js/rit.js seamOut) and the town takes over the van
//     where it is, at the speed it is doing, with the camera untouched. The other way round the trip starts where the van is.
//   - away from any town the network goes back to where it was built. That jump (the van, the camera, the whole network, all
//     together) happens on the stadsroute ~300 m from the gate, past the fog, so nothing can be seen to move; only the sun and the
//     sky would turn with it, and they are turned back (sunYaw) and let drift back over a minute.
//   - the trade-off: each town and the network are built the first time they are needed (a moment's hitch; trips that were planned
//     on the PC build their town while the menu is up), and both stay in memory once built.
// The Schiptagat and Almere motorways (js/rit.js "old snelweg") still go through their card.

export function createNaad(deps) {
  // deps: rit (the trip, js/rit.js), wijk (js/wijk.js), fiets (the ride system), player, home: { seam() -> {x,z,h}|null, vehicle(),
  //       here() (out in the street, not in a room), depart(sm), arrive(sm) }, townDepart(key, dest, sm), open(key), cam(T, dth), sunYaw(dth), setBounds(box), fogFar(), busy()
  const { rit, wijk, fiets } = deps;
  let anchorKey = null, ghostKey = null, shown = false;
  const ring = () => (rit.ring ? rit.ring() : null);
  const placeOf = (key) => (key === 'home' ? deps.home.seam() : wijk.seamOf(key));
  const canStitch = (key) => !!key && !!ring() && !!placeOf(key) && (key === 'home' || deps.open(key));
  // where a point lies relative to a seam: a = metres into the town past the gate, l = metres to its right
  const rel = (s, x, z) => { const fx = Math.sin(s.h), fz = Math.cos(s.h), dx = x - s.x, dz = z - s.z; return { a: dx * fx + dz * fz, l: -dx * fz + dz * fx }; };

  // lay the network down at a quarter's gate (key) or back where it was built (null). teleport: the van is on the network, so it,
  // the camera and the light go along (the network and everything on it moves as one, nothing visible changes)
  function anchorTo(key, teleport) {
    const rw = ring(); if (!rw) return;
    const old = rw.anchor ? { x: rw.anchor.x, z: rw.anchor.z, d: rw.anchor.d } : { x: 0, z: 0, d: 0 };
    let na = null; if (key) { const g = rw.gateOf(key), p = placeOf(key); if (!g || !p) return; na = rw.anchorFor(g, p.x, p.z, p.h); }
    const nd = na ? na.d : 0, dth = nd - old.d;
    if (teleport) {
      const oc = Math.cos(old.d), os = Math.sin(old.d), nc = Math.cos(nd), ns = Math.sin(nd), nx = na ? na.x : 0, nz = na ? na.z : 0;
      const T = (x, z) => { const dx = x - old.x, dz = z - old.z, lx = oc * dx - os * dz, lz = os * dx + oc * dz; return [nx + nc * lx + ns * lz, nz - ns * lx + nc * lz]; };
      const v = rit.vehicle && rit.vehicle(), B = v && v.B;
      if (B) { [B.x, B.z] = T(B.x, B.z); B.h += dth; if (B.hp != null) B.hp += dth; if (B.vh != null) B.vh += dth; const o = v.obj; if (o) { const [ox, oz] = T(o.position.x, o.position.z); o.position.x = ox; o.position.z = oz; o.rotation.y += dth; } }
      { const p = deps.player.position, [px, pz] = T(p.x, p.z); p.x = px; p.z = pz; }
      deps.cam(T, dth); deps.sunYaw(dth); if (rit.reanchored) rit.reanchored();
    }
    rw.setAnchor(na); anchorKey = key;
    if (rit.active && rit.phase === 'aring') deps.setBounds(rw.boxW());
  }
  function ghost(key) { // the town of the quarter ahead (or just left) drawn while the van is on its stadsroute
    if (ghostKey && ghostKey !== key) { wijk.ghost(ghostKey, false); ghostKey = null; }
    if (key && key !== 'home' && ghostKey !== key) { wijk.ghost(key, true); ghostKey = key; }
  }
  function show(on, key) { const rw = ring(); if (!rw) return; if (on && !shown) { const g = rw.gateOf(key); if (g) rw.preview(g.e, null); shown = true; } else if (!on && shown) { if (!rit.active) rw.stop(); shown = false; } }
  const sight = () => Math.min(260, (deps.fogFar ? deps.fogFar() : 150) + 60); // how far off the other side has to be drawn

  function tick() {
    const rw = ring(); if (!rw) { if (wijk.active && wijk.town && wijk.town.seam && rit.prebuild) rit.prebuild(); return; } // a town reached some other way (a snelreis): its stadsroute needs the network
    const bd = rw.root.userData.backdrop, onRing = rit.active && rit.phase === 'aring'; if (bd) bd.visible = onRing; // a town has its own skyline
    if (onRing) {
      const st = rw.state, r = st.cur; let want = null, bkey = null;
      const g = r && (r.kind === 'cross' || r.kind === 'afrit') ? rw.gateOf(r.X.e) : null;
      if (g) { const key = g.key, k4 = g.back ? rw.a4Key(st.trip) : key; // (the A4 leads on to Schiptagat and the A9 too: Den Kaas is built only for who goes there)
        if (canStitch(key) && (!k4 || k4 === key || (g.back && st.trip.fromKey === key))) { // (or who comes out of it: Den Kaas to Schiptagat)
          bkey = key; if (r.kind === 'cross') { const d = rw.gateDist(g, st.s); if (d < 280 || (anchorKey === key && d < 330)) want = key; } } }
      if (bkey && bkey !== 'home' && !wijk.towns[bkey]) { wijk.ghost(bkey, true); wijk.ghost(bkey, false); } // built on the afrit at the latest (a hitch the first time; a planned trip built it earlier)
      if (rit.pol && rit.pol.on) want = anchorKey; // the snelweg politie lives in the snelweg's own coordinates: no moving the network under a chase
      if (want !== anchorKey) anchorTo(want, true);
      ghost(want); shown = !!want; return;
    }
    const v = fiets.current, B = fiets.state, riding = !!(fiets.riding && fiets.riding());
    let key = null, s = null, mine = false;
    if (wijk.active && wijk.town && wijk.town.seam) { key = wijk.town.key; s = wijk.town.seam; mine = riding && v === wijk.vehicle(); if (ghostKey === key) ghostKey = null; }
    else if (!rit.active && !wijk.active && deps.home.seam() && deps.home.here()) { key = 'home'; s = deps.home.seam(); mine = riding && v === deps.home.vehicle(); }
    if (ghostKey && ghostKey !== key) ghost(null);
    if (!key || !canStitch(key)) { if (anchorKey && !rit.active) { show(false); anchorTo(null, false); } return; }
    const px = riding ? B.x : deps.player.position.x, pz = riding ? B.z : deps.player.position.z, q = rel(s, px, pz), dist = Math.hypot(px - s.x, pz - s.z), far = sight();
    const near = dist < far || (anchorKey === key && dist < far + 40);
    if (near) { if (anchorKey !== key) { show(false); anchorTo(key, false); } show(true, key); }
    else if (anchorKey) { show(false); anchorTo(null, false); }
    // out through the gate, at the wheel: the trip starts where the van is
    if (near && mine && q.a < -1.2 && Math.abs(q.l) < 7.4 && Math.sin(B.h) * Math.sin(s.h) + Math.cos(B.h) * Math.cos(s.h) < -0.2 && !(deps.busy && deps.busy())) out(key, B);
  }
  function out(key, B) {
    const rw = ring(), g = rw.gateOf(key), sm = { x: B.x, z: B.z, h: B.h, v: B.v, vh: B.vh, yr: B.yr, sa: B.sa, from: g.e };
    shown = false; // the network is the trip's now
    if (key === 'home') { deps.home.depart(sm); return; }
    const L = wijk.leaveSeam(); ghostKey = key; // the town stays drawn behind the van
    deps.townDepart(key, L ? L.dest : null, sm);
  }
  function arrive(res) { // js/rit.js: the van rolled through a gate; the quarter takes it on
    const sm = res.seam, key = res.place; shown = true; // the network stays drawn behind it until it is out of sight
    if (key === 'home') { deps.home.arrive(sm, res); return; }
    if (ghostKey === key) ghostKey = null; wijk.enter(key, { seam: sm, target: res.target || null });
  }
  const gateAt = (e, out) => { const rw = ring(), g = rw && rw.gateOf(e); return g && anchorKey === g.key && canStitch(g.key) ? (out ? 0.3 : 5) : 9; }; // js/ringweg.js: where a gate counts as reached. Stitched, heading in: 5 m short of the seam, so a van stopped on the yellow ring (2.5 m past this, js/ringweg.js guide) has arrived, and still inside the town's rect (8 m) and the kade's neck clamp (6 m), so the hand-over moves nothing (playtest 2026-12-10 B1: was 0.3 for both, the ring sat at 9). out (facing away from the quarter): 0.3, or a van that just left (out() at 1.2 m) would be handed straight back
  const seamGate = (e) => { const rw = ring(), g = rw && rw.gateOf(e); return g && anchorKey === g.key && canStitch(g.key) ? g.key : null; };
  function hide() { if (rit.active) return; if (shown) show(false); if (anchorKey) anchorTo(null, false); if (ghostKey) ghost(null); } // a raid: its level stands at x 300, where the Eddylaan would be drawn
  return { tick, hide, arrive, gateAt, seamGate, ready: () => !!ring(), get anchor() { return anchorKey; }, get ghost() { return ghostKey; } };
}
