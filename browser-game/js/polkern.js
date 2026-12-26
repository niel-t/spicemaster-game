// The brain of the snelweg politie (kaping op de A10, slice 3): the chase of js/snelpolitie.js in road coordinates, with no THREE, no
// DOM and no sound, so one set of rules drives the straight strip (the A4/A6 of js/rit.js) and the bends of the A10 (js/ringweg.js),
// and scratch/perf/pol-sim.cjs can step a thousand chases in node. s: metres along the road, d: metres across it (+ right), v: m/s.
// Who draws it: js/snelpolitie.js; who puts the road under it: js/rit.js (the strip) and js/ringpolitie.js (the A10).
import { share, ease, MASS } from './botsing.js';
export const VPOL = 160 / 3.6, ACC = 8.5; // electric: a brutal launch, then the limiter
export const ARREST = 1.6; // s stopped with a police car alongside
// G, the road: { mid: the middle lane, lw, vs: the vluchtstrook's middle, limit (km/u), s0: where the road starts (null: a ring), ring }
// h, what the outside does with it: { rnd, out(u, why), rammed(u), shoved(u) (they hit him), start(reason, o), more(reason, u), end(how), arrest(stars), away(), debate() -> s the
// radio needs, resume(), quiet(dt, gap) } and per step ctx: { van: { s, d, v, fwd }, up, cars: [{ s, d, v, half, truck, wreck, tgt }], works: [{ s, d }], damage(n), crash(n) }
export function polKern(h, half = 2.42) {
  const rnd = h.rnd || Math.random, S = { on: false, stars: 0, cool: 0, hold: 0, away: false, debate: null, debateCool: 0, t: 0, G: null, push: 0 }; // push 0..1: how keen they are to shove him (a kaping with crates in the back: 1)
  const units = []; for (let i = 0; i < 3; i++) units.push({ n: i + 1, half, mode: 'off', s: 0, d: 0, ry: 0, stop: false, v: 0, batt: 60, bumpT: 0, duw: 0, grace: 0, lt: 0 });
  const active = () => units.filter((u) => u.mode === 'chase');
  const laneD = (d) => S.G.mid + Math.max(-1, Math.min(1, Math.round((d - S.G.mid) / S.G.lw))) * S.G.lw;
  function spawn(u, van, cars, back0 = 75, front = 0) { // back0: m behind him; front: m ahead instead, waiting on the vluchtstrook
    const { mid, lw, vs, s0 } = S.G;
    u.mode = 'chase'; u.batt = 35 + rnd() * 55; u.bumpT = 1.5; u.duw = 0; u.stop = false; u.grace = 2.5;
    const back = van.s - back0 - active().length * 24, clear = (x, z) => !(cars || []).some((c) => Math.abs(c.d - z) < 1.6 && Math.abs(c.s - x) < c.half + 8) && !units.some((q) => q !== u && q.mode !== 'off' && Math.abs(q.d - z) < 1.6 && Math.abs(q.s - x) < 9);
    if (front) { u.s = van.s + front; u.d = vs; u.v = 8; }
    else if (s0 == null || back > s0 - 40) { const z = [mid + lw, mid, mid - lw, vs].find((zz) => clear(back, zz)) ?? vs; u.s = back; u.d = z; u.v = Math.min(VPOL, Math.abs(van.v) + 6); } // from behind, in a lane that is free
    else { u.s = van.s + 130; u.d = vs; u.v = 8; } // or waiting on the vluchtstrook ahead
    u.ry = 0;
  }
  function spawnFrom(u) { u.mode = 'chase'; u.stop = false; u.duw = 0; u.grace = 1.5; u.batt = 40 + rnd() * 50; u.bumpT = 2; u.v = 0; } // the parked car that joins
  // reason: 'flits', 'parked', 'hit', 'banaan', 'ram', 'kaping', 'goud' (js/goudvlucht.js). at: { van, cars, n: cars, back, front: m }; fromU: the parked car that joins
  function trigger(reason, at, fromU) {
    if (!S.on) {
      if (S.cool > 0 && reason !== 'ram' && reason !== 'parked' && reason !== 'kaping' && reason !== 'goud') return false;
      S.on = true; S.stars = reason === 'ram' ? 2 : 1; S.hold = 0; S.away = true; S.debate = null; S.debateCool = 0; S.t = 0; S.push = 0; // 'away' fires only after they were close once
      const free = units.filter((u) => u.mode !== 'chase' && u !== fromU); let n = at.n || S.stars; if (fromU) { spawnFrom(fromU); n--; } for (let i = 0; i < n && i < free.length; i++) spawn(free[i], at.van, at.cars, at.back, i === 0 && at.front);
      h.start(reason); return true;
    }
    if (S.stars >= 3) return false;
    S.stars++; const u = units.find((x) => x.mode !== 'chase'); if (u) spawn(u, at.van, at.cars); h.more(reason, u);
    return true;
  }
  // how: 'escape' (they give up), 'allout' (all of them wrecked or flat), 'afrit' (Eddy left the A10, where they can't follow)
  function end(how) { S.on = false; S.stars = 0; S.debate = null; S.cool = 25; S.hold = 0; for (const u of units) if (u.mode === 'chase') { u.mode = 'leave'; u.lt = 0; } h.end(how); }
  function out(u, why) { u.mode = 'out'; u.lt = 0; u.stop = false; h.out(u, why); if (!active().length) end('allout'); }
  function reset() { S.on = false; S.stars = 0; S.cool = 0; S.debate = null; S.hold = 0; for (const u of units) { u.mode = 'off'; u.stop = false; } }
  const hb = (ax, az, ahx, ahz, bx, bz, bhx, bhz) => Math.abs(ax - bx) < ahx + bhx && Math.abs(az - bz) < ahz + bhz;
  // one frame of the cars: where they want to be, the traffic, the touches
  function drive(dt, ctx) {
    const { van, cars, works } = ctx, { mid, lw, vs, ring } = S.G, sp = (ctx.sp = Math.abs(van.v)), at = { van, cars }; // (sp: before anybody touched him, for judge() too)
    for (const u of units) {
      if (u.mode === 'off') continue;
      if (u.mode === 'parked') { // waiting by a praatpaal, a man inside with a speed gun and a broodje kroket
        // (2026-12-09) the speed gun counts like a flitser: corrected more than 30 over the limit, on his own carriageway, driving past it
        const same = !ctx.up && van.fwd && Math.abs(van.d - u.d) < 14 && van.v > 0;
        if (same && u.s < van.s - 2 && u.s > van.s - 30 && sp * 3.6 - Math.max(3, sp * 3.6 * 0.03) > S.G.limit + 30) { if (S.on) { if (S.stars < 3) { S.stars++; spawnFrom(u); } else u.mode = 'off'; } else trigger('parked', at, u); }
        else if (!ctx.up && sp > 5 && hb(u.s, u.d, u.half, 1.0, van.s, van.d, 2.3, 1.0)) { ctx.damage(6); van.v *= 0.4; if (S.on) { S.stars = Math.min(3, S.stars + 1); spawnFrom(u); } else trigger('ram', at, u); }
        else if (ring && u.s < van.s - 260) u.mode = 'off'; // (the A10 goes round: not twice the same agent)
        continue;
      }
      if (u.mode === 'leave' || u.mode === 'out') { // off the throttle, onto the vluchtstrook, gone once out of sight
        u.v = Math.max(u.mode === 'out' ? 0 : 20, u.v - (u.mode === 'out' ? 14 : 6) * dt); u.lt += dt; u.stop = false;
        if (ring && u.mode === 'leave') { const q = ahead(u, laneD(u.d), cars, 12 + u.v * 0.5); if (q && q.s > u.s) u.v = Math.min(u.v, Math.max(0, q.v - 1)); if (!ctx.up && van.s > u.s && van.s - u.s < 12 + u.v * 0.5 && Math.abs(van.d - u.d) < 2.2) u.v = Math.min(u.v, Math.max(0, Math.abs(van.v) - 1)); u.s += u.v * dt; u.d += (laneD(u.d) - u.d) * Math.min(1, dt * 1.5); } // on the A10: just a car in the traffic again
        else { u.s += u.v * dt; u.d += (vs - u.d) * Math.min(1, dt * (u.mode === 'out' ? 3 : 0.8)); }
        if (Math.abs(u.s - van.s) > 220 || (ring && u.lt > 40)) u.mode = 'off'; continue;
      }
      // chase: slot 1 blocks ahead, slot 2 flanks, slot 3 sits on the bumper
      const act0 = active(), idx = act0.indexOf(u), dx0 = van.s - u.s, side = laneD(van.d) + (van.d > mid + 0.5 ? -lw : lw); let tx, tz = laneD(van.d), stopping = false;
      if (idx === 0) { tx = van.s + 13; if (u.s > van.s + 4 && Math.abs(u.d - van.d) < 2.2) stopping = true; else if (u.s < van.s + 6) tz = side; } // overtake in the next lane, then cut in
      else if (idx === 1) { const blk = act0[0], passing = blk && blk.s < van.s + 6 && Math.abs(blk.s - u.s) < 30; tx = passing ? van.s - 9 : van.s + 0.5; tz = passing ? laneD(van.d) : side; } // the flank waits while the blocker goes by
      else tx = van.s - 10;
      if (ring && sp < 6) { tx = van.s + [4.5, -4.5, -8][idx]; stopping = false; if (idx === 0 || van.d > vs - 1.5) tz = laneD(van.d); } // he stands (loading, say): pull up beside him, not 13 m on where nobody can arrest him
      if (u.duw > 0) { u.duw -= dt; tz = van.d; } else if ((u.bumpT -= dt) <= 0 && Math.abs(dx0) < 4 && Math.abs(u.d - van.d) < lw * 1.3) { u.bumpT = (4 + rnd() * 3) * (1 - 0.6 * S.push); if (rnd() < 0.55 + 0.35 * S.push) u.duw = 0.7; } // the duw: shove him off the lane
      if (S.push && !stopping && u.bumpT <= 0 && van.s - u.s > 4 && van.s - u.s < 24 && Math.abs(u.d - van.d) < 1.6) { tx = van.s; tz = van.d; } // on his bumper: into the back doors
      let vt = stopping ? Math.max(sp - 4, sp * 0.8) : Math.abs(van.v) + Math.max(-12, Math.min(30, (tx - u.s) * 0.9));
      // traffic: look ahead in the lane they are in and the lane they want; change lanes when one is free, otherwise slow down behind it
      const look = 7 + u.v * 0.32, blockIn = (z) => ahead(u, z, cars, look);
      for (const w of works) { const wx = w.s, gap = wx - 46 - u.s; if (Math.abs(tz - w.d) < 1.8 && gap < 12 + u.v * 0.3 && wx + 33 > u.s) tz = mid; } // they know where the works are (when they look up in time)
      const stay = Math.abs(u.d - vs) < 1 ? vs : laneD(u.d);
      if (Math.abs(tz - u.d) > 0.6 && blockIn(tz)) tz = stay; // not into a lane with somebody in it
      const bc = blockIn(u.d);
      if (bc && bc.s > u.s) {
        const gapA = bc.s - u.s - bc.half - u.half;
        const alt = [stay - lw, stay + lw, ...(stay > mid + 1 && stay < vs - 0.5 ? [vs] : [])].filter((z) => z >= mid - lw - 0.1 && z <= vs + 0.1 && !blockIn(z));
        if (alt.length) { tz = alt.sort((a, b) => Math.abs(a - van.d) - Math.abs(b - van.d))[0]; vt = Math.min(vt, bc.v + 2 + gapA * 0.6); } else { tz = stay; vt = Math.min(vt, bc.v - 1 + (gapA - 4) * 0.4); }
      }
      vt = ring && sp < 6 && u.s > tx + 3 ? -Math.min(9, (u.s - tx) * 0.5) : Math.max(0, Math.min(VPOL, vt)); /* (past a man who stands still: back up to him) */ u.v += Math.max(-16 * dt, Math.min(ACC * (1 - u.v / (VPOL + 4)) * dt * 1.6, vt - u.v)); u.s += u.v * dt;
      u.d += (tz - u.d) * Math.min(1, dt * (u.duw > 0 ? 3.2 : stopping ? 1.1 : 1.9)); u.d = Math.max(mid - lw * 1.2, Math.min(vs, u.d)); u.ry = -(tz - u.d) * 0.04; // the blocker is a beat late on a swerve
      u.stop = stopping || (ring && sp < 6 && idx === 0);
      for (const q of act0) if (q !== u && Math.abs(q.d - u.d) < 1.8 && q.s > u.s && q.s - u.s < u.half * 2 + 1.5) { u.v = Math.min(u.v, q.v - 0.5); u.s = Math.min(u.s, q.s - u.half * 2 - 1.5); } // no stacking on each other
      // the accu: 160 km/u eats it
      u.batt -= dt * (0.12 + 0.6 * (u.v / VPOL) ** 2); if (u.batt <= 0) { out(u, 'battery'); continue; }
      // hits: traffic and the works end a car, Eddy gets shoved or rams back
      const hitWork = works.some((w) => hb(u.s, u.d, u.half, 0.9, w.s + 18.5, w.d, 14.5, 1.4) || hb(u.s, u.d, u.half, 0.9, w.s + 0.4, w.d, 4.2, 1.2));
      if (u.grace > 0) u.grace -= dt;
      if (hitWork && u.grace <= 0) { out(u, 'works'); continue; }
      const hc = cars.find((c) => !c.wreck && hb(u.s, u.d, u.half, 0.95, c.s, c.d, c.half, 1.0));
      if (hc) { if (u.v - hc.v > 7 && u.s < hc.s && u.grace <= 0) { out(u, hc.truck ? 'truck' : 'car'); hc.v *= 0.6; continue; } if (u.s < hc.s) { u.v = Math.min(u.v, hc.v - 1); u.s = Math.min(u.s, hc.s - hc.half - u.half - 0.1); } else { hc.v = Math.min(hc.v, ring ? Math.max(0, u.v - 1) : u.v - 1); hc.s = Math.min(hc.s, u.s - hc.half - u.half - 0.1); } }
      if (!ctx.up && hb(u.s, u.d, u.half, 0.95, van.s, van.d, 2.3, 1.0)) { // (not while Eddy crosses over them on the viaduct)
        // (2026-12-25, js/botsing.js) speed shared by weight, the overlap eased out: a shove is a shove, not a rattle. van.kick: his slide to the side
        const behind = van.s < u.s - 1.5, beside = Math.abs(van.d - u.d) > 1.3, kick = (w) => { if (van.kick) van.kick(w); else van.d += w * 0.2; };
        if (beside) { const sg = Math.sign(van.d - u.d) || 1, e = ease(1.95 - Math.abs(van.d - u.d), dt); van.d += sg * e * 0.6; u.d -= sg * e * 0.4;
          if (u.duw > 0) { u.duw = 0; kick(sg * 3.4); ctx.damage(4); ctx.crash(7); if (h.shoved) h.shoved(u); } else if (van.w && van.w * sg < 0) kick(-van.w); } // he leans into them: he slides along, he does not go through
        else if (behind) { const rel = van.v - u.v, q = share(rel, MASS.van, stopping ? 1.8 : MASS.police); if (rel > 7) { ctx.damage(3); h.rammed(u); trigger('ram', at); if (h.kiss) h.kiss(); } van.v -= q.a; u.v += q.b; van.s -= ease(van.s + 2.35 + u.half - u.s, dt); }
        else { const rel = u.v - van.v, q = share(rel, MASS.van, MASS.police); if (rel > (S.push && u.bumpT <= 0 ? 1.2 : 3)) { u.bumpT = Math.max(u.bumpT, S.push ? 2.5 : -9); ctx.damage(4); ctx.crash(7); if (h.shoved) h.shoved(u); } van.v += Math.min(3, q.a); u.v -= q.b; u.s -= ease(u.s + u.half + 2.35 - van.s, dt); }
      }
    }
  }
  function ahead(u, z, cars, look) { let best = null; for (const c of cars) { if (c.wreck) continue; const a = c.s - u.s; if (Math.abs(c.d - z) < 2.0 && a > -(c.half + u.half + 1.5) && a < c.half + u.half + look && (!best || a < best.s - u.s)) best = c; } return best; }
  // how the chase stands: caught, shaken off, called off
  function judge(dt, ctx) {
    if (!S.on) return;
    const { van } = ctx, sp = ctx.sp, act = active(); if (!act.length) { end('allout'); return; }
    S.t += dt;
    const gap = Math.min(...act.map((u) => Math.hypot(van.s - u.s, van.d - u.d))); // (2026-12-05) not just along the road: off at the afrit he gets away from them
    if (h.siren) h.siren(dt, gap);
    // stopped with a police car alongside: arrested
    const near = !ctx.up && act.some((u) => Math.abs(u.s - van.s) < 9 && Math.abs(u.d - van.d) < 4.5);
    if (near && sp < 3.5) { if ((S.hold += dt) > ARREST) { S.on = false; for (const u of units) if (u.mode === 'chase') { u.mode = 'leave'; u.lt = 0; u.v = 0; } const st = S.stars; S.stars = 0; h.arrest(st, ctx); return; } } else S.hold = Math.max(0, S.hold - dt * 2);
    // out of sight: the radio debates it
    if (gap > 80 && !S.away && S.t > 3) { S.away = true; h.away(); }
    if (gap < 50) S.away = false;
    if (!S.debate && gap > 90 && S.debateCool <= 0 && S.t > 6) S.debate = { need: h.debate(), t: 0 };
    if (S.debate) {
      S.debate.t += dt;
      if (gap < 60) { S.debate = null; h.resume(); S.debateCool = 8; }
      else if (S.debate.t > S.debate.need) { if (gap > 75) { end('escape'); return; } S.debate = null; S.debateCool = 4; }
    } else h.chat(dt);
    if (S.G.maxT && S.t > S.G.maxT) { end('escape'); return; } // the A10 has no end: the officier van dienst stops it (so no chase can last for ever)
    h.shout(dt, gap);
  }
  function cool(dt) { if (S.cool > 0) S.cool -= dt; if (S.debateCool > 0) S.debateCool -= dt; }
  return { S, units, active, spawn, spawnFrom, trigger, end, reset, cool, drive, judge, laneD, use: (G) => { S.G = G; } };
}
