// Two vehicles that touch (2026-12-25: "crashes into other vehicles cause a bumping of both vehicles"). No three.js, no DOM.
//
// It used to be done in five places, each in its own way: the other car was put a metre further on, the van was thrown back, its speed cut to
// below the other's (so it fell back, pulled away and hit again), once a frame for as long as they touched. Now there is one rule for all
// of them. At a touch the two share their speed by weight, with hardly any bounce: they go on together, and from then on the one pushes
// the other as long as he keeps his foot down. What they overlap is eased out over a few frames, never in one jump.
export const MASS = { van: 1, car: 0.75, heavy: 6, police: 0.95 };
const BOUNCE = 0.06, EASE = 13, DEEP = 0.45, PART = 0.9; // DEEP: more overlap than this is taken out at once, so nobody ever drives through anybody

// closing: how fast they come together along the line of the touch; ma, mb: weights. Returns what a loses and what b gains (m/s).
export const share = (closing, ma, mb, bounce = BOUNCE) => { const J = Math.max(0, closing) * (1 + bounce) / (1 / ma + 1 / mb); return { a: J / ma, b: J / mb }; };
// how much of the overlap goes this frame
export const ease = (pen, dt) => Math.max(pen - DEEP, pen * (1 - Math.exp(-dt * EASE)));

// Along a road: a = the van { s, d, v, w: how fast it goes across (+d) }, b = the other { s, d, v, w }; ha, hb half lengths, wa, wb half
// widths, C: what this pair remembers between frames { t, side }. Moves both. Returns null or { side, sg, rel, first }: sg is which way a
// is pushed (+1: up the road, or to +d), first: a new touch (the caller does the damage, the noise and the police then, and only then).
export function meet(C, a, b, dims, dt, o = {}) {
  const { ha, hb, wa, wb, ma = MASS.van, mb = MASS.car } = dims, ds = a.s - b.s, dd = a.d - b.d, pl = ha + hb - Math.abs(ds), pw = wa + wb - Math.abs(dd);
  if (C.t > 0) C.t -= dt;
  if (!(pl > 0 && pw > 0)) { if (!(C.t > 0)) C.side = null; return null; }
  if (C.side == null) C.side = pw < pl; // nose to tail, or side by side: decided at the first touch, and it stays that for as long as they touch
  else if (C.side && pw > Math.min(wa, wb) * 1.5 && pl < 1) C.side = false; else if (!C.side && pw < 0.5 && pl > 1.2) C.side = true;
  const first = !(C.t > 0); C.t = o.again ?? 0.7; // (a pair that keeps touching is one crash, not sixty a second)
  const sg = Math.sign(C.side ? dd : ds) || 1, rel = C.side ? (b.w - a.w) * sg : (b.v - a.v) * sg, q = share(rel + (C.side ? PART : 0), ma, mb, C.side ? 0 : BOUNCE); // (side by side they also ease apart, or they would rub along for ever)
  const pen = ease(C.side ? pw : pl, dt), ka = o.fixed ? 1 : mb / (ma + mb), kb = 1 - ka;
  if (C.side) { a.w += sg * q.a; b.w -= sg * q.b; a.d += sg * pen * ka; b.d -= sg * pen * kb; }
  else { a.v += sg * q.a; b.v -= sg * q.b; a.s += sg * pen * ka; b.s -= sg * pen * kb; }
  return { side: C.side, sg, rel: Math.max(0, rel), dv: a.v - b.v, first };
}

// Two boxes on the ground: null, or { d: overlap, nx, nz: which way A is pushed out of B }. { x, z, ux, uz: length axis, h, w: half sizes }
export function boxHit(A, B) { // separating axes
  const dx = A.x - B.x, dz = A.z - B.z; let bd = Infinity, bx = 0, bz = 0;
  for (let i = 0; i < 4; i++) {
    const O = i < 2 ? A : B, ax = i % 2 ? -O.uz : O.ux, az = i % 2 ? O.ux : O.uz;
    const ra = A.h * Math.abs(A.ux * ax + A.uz * az) + A.w * Math.abs(-A.uz * ax + A.ux * az), rb = B.h * Math.abs(B.ux * ax + B.uz * az) + B.w * Math.abs(-B.uz * ax + B.ux * az);
    const c = dx * ax + dz * az, o = ra + rb - Math.abs(c); if (o <= 0) return null;
    if (o < bd) { bd = o; const s = Math.sign(c) || 1; bx = ax * s; bz = az * s; }
  }
  return { d: bd, nx: bx, nz: bz };
}

// The van's side of a touch, on its own state (js/bikes.js): a speed change (dx, dz) from outside goes into the pedals' speed as far as it
// lies along the nose; the rest turns the nose a little and becomes a slide to the side that dies out in a fifth of a second (B.sl, m/s)
export function shoveVan(B, dx, dz) { const fx = Math.sin(B.h), fz = Math.cos(B.h), lat = dx * fz - dz * fx; B.v += dx * fx + dz * fz;
  const av = Math.max(8, Math.abs(B.v)), t = Math.max(-0.1, Math.min(0.1, 0.35 * lat / av)), own = B.hp === B.h; B.h += t; if (own) B.hp = B.h; if (B.vh != null) B.vh += t; B.sl = Math.max(-9, Math.min(9, (B.sl || 0) + lat - t * av)); }
// Along a car's side or a rail: the nose comes round to the way (hx) it can go, so the next frame does not steer into it again
export function slideAlong(B, hx, dt, k = 9) { let d = Math.atan2(Math.sin(hx - B.h), Math.cos(hx - B.h)); if (Math.abs(d) > Math.PI / 2) d = Math.atan2(Math.sin(hx + Math.PI - B.h), Math.cos(hx + Math.PI - B.h));
  const t = d * (1 - Math.exp(-dt * k)), own = B.hp === B.h; B.h += t; if (own) B.hp = B.h; if (B.vh != null) B.vh += t; if (B.yr && B.yr * d < 0) B.yr *= Math.exp(-dt * k); }
