// The steering of everything on four wheels (js/bikes.js calls it once a frame). No DOM and no three.js, so it can be measured in node.
//
// It started as the model of Tristan's Redline 72 (2026-12-08): the front wheels stand at an angle, the car turns round its rear axle
// like a bicycle model, the yaw is capped at what the tyres hold, and the way it travels trails its nose a little. Two things made that
// a game of small corrections (2026-12-25: "with every tap you have to micro correct"):
//  · the wheel could turn three times further than the tyres could use at speed, so a tap was already most of a full turn. Now full
//    lock is exactly what the tyres hold at this speed, and a key press starts gently and winds on faster the longer it is held;
//  · nothing ever brought the nose back. A tap left the van a few degrees off the road for good, and the tap back was never the same
//    length. Now the van straightens up along the road once the hands are off the wheel (`road`: the way the road runs here): a tap
//    moves it over a bit and that is it. Only near the road's own direction, only at speed, never against a steering hand.
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ss = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export const AID = { rate: 1.9, max: 0.55, in: 12 * Math.PI / 180, out: 30 * Math.PI / 180 }; // how fast it straightens up (1/s), the most it turns for it (rad/s), and the angle to the road at which it lets go

// how far off the road's direction still counts as driving along it: 1 near it, 0 when he is turning off
export const along = (err) => 1 - ss((Math.abs(err) - AID.in) / (AID.out - AID.in));

// a finger or a stick: fine round the middle, all of it at the end
export const curve = (k) => Math.sign(k) * (0.45 * Math.abs(k) + 0.55 * Math.abs(k) ** 3);

// B: { v, h, hp, vh, yr, sa, aid }, H: { wb, lock, mu, resp, hold }, st: -1..1 (left is +), gm: grip (1 dry), road: { h, k } | null (its
// heading, either way round, and its bend in rad per metre going the way of h). Turns B and returns the step round the rear axle { x, z }.
const OUT = { x: 0, z: 0 };
export function steer(B, H, st, dt, gm = 1, road = null) {
  const av = Math.abs(B.v);
  if (B.hp !== B.h || B.vh == null) { B.vh = B.h; B.yr = 0; } // put down by a trip, a ramp or a crash: start straight
  const hold = H.mu * (1 + Math.max(0, av - 12) / 28) * (0.6 + 0.4 * gm) * 9.81 / Math.max(av, 3); // the most the tyres can turn it
  const lock = Math.min(H.lock / (1 + av / 22), Math.atan(hold * H.wb / Math.max(av, 3)));
  const fast = ss((av - 4) / 8), sa = B.sa || 0, on = Math.abs(st) > 0.03, back = !on || st * sa < 0 || Math.abs(st * lock) < Math.abs(sa);
  // winding on: at parking pace all of it in 0.4 s; at speed a tap gives a fraction, and half a second of holding gives all of it
  const rate = (back ? Math.max(2.2, lock * 6) : lock * ((1 - fast) * 2.4 + fast * (2.1 + 1.2 * Math.abs(sa) / lock))) * dt;
  B.sa = sa + Math.max(-rate, Math.min(rate, st * lock - sa));
  let want = B.v * Math.tan(B.sa) / H.wb; want = Math.sign(want) * Math.min(Math.abs(want), hold);
  // along the road: it takes the road's own bend, and straightens up once the hands are off
  let aid = 0;
  if (road && B.v > 0) {
    const flip = Math.abs(wrap(road.h - B.h)) > Math.PI / 2, err = wrap(road.h + (flip ? Math.PI : 0) - B.h), w = along(err) * ss((av - 4) / 5);
    B.aid = on ? 0 : Math.min(1, (B.aid || 0) + dt * 5);
    aid = w * ((road.k || 0) * (flip ? -1 : 1) * B.v + B.aid * Math.max(-AID.max, Math.min(AID.max, err * AID.rate)));
    want = Math.max(-hold, Math.min(hold, want + aid));
  }
  const ease = Math.abs(want) < Math.abs(B.yr) ? 1.7 : 1; // coming out of a turn the tyres let go sooner than they build up: no swing after the hands are off
  B.yr += (want - B.yr) * (1 - Math.exp(-dt * H.resp * ease * (0.5 + 0.5 * gm) * (1 + 2 * Math.max(0, 1 - av / 6)))); // at parking pace the tyres don't slip: the nose follows the wheel at once
  const h0 = B.h; B.h += B.yr * dt; B.hp = B.h;
  const a = H.wb / 2; OUT.x = a * (Math.sin(B.h) - Math.sin(h0)); OUT.z = a * (Math.cos(B.h) - Math.cos(h0)); // round the rear axle: backing into a bay the tail tracks in and the nose swings
  const d = wrap(B.h - B.vh), kv = H.hold * (0.5 + 0.5 * gm) * (1 + Math.max(0, av - 15) / 20); // the way it travels trails the nose (gm < 1: a wet or frozen road lets it run on)
  B.vh = av < 1 ? B.h : B.h - Math.max(-0.5, Math.min(0.5, d * Math.exp(-dt * kv)));
  return OUT;
}
