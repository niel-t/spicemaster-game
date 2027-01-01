// De rijkaart (2026-12-27, Tristan: "the map available where you are driving which exit goes where etc that would be helpful").
// The road map at the wheel: the A10 with every afrit and knooppunt by number and by where it leads, the 80 roads into the
// districts, the van and which way it is heading, the way still to go and your own afrit in yellow. KAART (touch), M or a tap on the
// exits top left opens it on a drive; the drive stands still behind it (main.js tick, like the pause menu) until it is closed.
// Nothing here is a second geography: the roads are js/kaasgeo.js (the lines js/ringweg.js drives), the picture under them is the
// Map of Kaasland's (js/kaasmap.js warm()). It is drawn once when it opens, never while driving.
import * as G from './kaasgeo.js';
import { toMap, SC } from './ringweg.js';
import { RAMP, DIV } from './wegplan.js';
import { PAL } from './mapstyle.js';
import { haagSVG } from './kaasmap.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const km = (m) => (m > 950 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.max(0, Math.round(m / 10) * 10)} m`);
const HW = Object.fromEntries(G.HIGHWAYS.map((h) => [h.id, h.pts]));

// Where an exit leads, for the map and for the HUD's list (js/ringweg.js hud()): { id, name, open, pick }. open(key): is that place
// open to Eddy yet; villa: the house off the A9 is his. pick: driving freely, the sat-nav can take him there.
export function leadsTo(e, open, villa) {
  if (e.kind === 'S') { const ok = !!e.road && (!!e.home || open(e.dest[0])); return { id: e.id, name: e.to || e.name, open: ok, pick: ok }; }
  const on = [], own = (k) => e.dest && e.dest.includes(k);
  if (own('air')) on.push('Schiptagat'); if (own('haag') && open('haag')) on.push('Den Kaas'); if (own('bazaar') && open('bazaar')) on.push('De Bazaar'); if (own('almere') && open('almere')) on.push('Almere');
  const house = own('villa') && villa;
  return { id: e.hw, name: on.join(' · ') || e.name.replace('Knooppunt ', 'Kp. '), open: house || (own('air') && open('air')) || on.some((n) => n !== 'Schiptagat'), pick: house || (own('haag') && open('haag')) || (own('bazaar') && open('bazaar')), house };
}

// each exit's label on the map: where its edge sits, in map units, and which edge (l, r: left / right middle; t: top centre), clear of the roads
const LAB = { S101: [434, 82, 'l'], A8: [640, 70, 'l'], S102: [900, 58, 't'], A1: [1168, 470, 'r'], A2: [980, 762, 'l'], S106: [828, 698, 'l'], S108: [638, 548, 'r'], S109: [494, 744, 'l'], S110: [354, 662, 'r'], A4: [246, 750, 'l'], S113: [44, 506, 'l'], A5: [52, 304, 'l'] };

// deps: state, rit (js/rit.js), buurt() (the route light), open(key), villa(), aerial() (a promise of the painted map's URL), busy(), beep
export function createRijkaart(deps) {
  const { state, rit } = deps, leads = (e) => leadsTo(e, deps.open, deps.villa());
  const el = document.createElement('div'); el.id = 'rijkaart'; el.setAttribute('role', 'dialog'); document.body.appendChild(el);
  const st = document.createElement('style'); st.textContent = `
#rijkaart{position:fixed;inset:0;z-index:62;display:none;flex-direction:column;gap:8px;box-sizing:border-box;padding:calc(8px + env(safe-area-inset-top)) calc(10px + env(safe-area-inset-right)) calc(8px + env(safe-area-inset-bottom)) calc(10px + env(safe-area-inset-left));color:#f3e6c8;background:linear-gradient(180deg,#4a2e1a,#2e1c10);font:500 14px Rubik,Arial,sans-serif;touch-action:manipulation;user-select:none;-webkit-user-select:none}
#rijkaart .rh{display:flex;align-items:center;gap:12px;flex:0 0 auto;min-height:46px}#rijkaart .rt{font:400 22px Bungee,'Arial Black',sans-serif;color:#f2c14e;text-shadow:2px 2px 0 #2a170c;letter-spacing:1px}
#rijkaart .ri{flex:1;min-width:0;line-height:1.3}#rijkaart .ri b{color:#ffd36b}#rijkaart button{font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
#rijkaart .rc{flex:0 0 auto;min-height:46px;padding:0 20px;border-radius:23px;border:2px solid rgba(255,240,210,.85);color:#fff;font-weight:800;font-size:15px;text-shadow:0 1px 2px rgba(0,0,0,.5);background:linear-gradient(180deg,#8fd36a,#3f8f2a 50%,#2f7a1e 51%,#3a8a26)}
#rijkaart .rw{display:none;flex:0 0 auto;min-height:46px;padding:0 14px;border-radius:23px;border:1px solid rgba(255,226,170,.6);color:#f3e6c8;background:rgba(0,0,0,.3)}#rijkaart.aim .rw{display:block}
#rijkaart .rb{flex:1;min-height:0;display:flex;gap:10px;justify-content:center;align-items:flex-start}#rijkaart.under .rb{flex-direction:column;align-items:center;justify-content:flex-start}
#rijkaart .rm{position:relative;flex:0 0 auto;overflow:hidden;border-radius:10px;box-shadow:0 0 0 2px #7a4a26,0 0 0 4px #efe7d6;background:${PAL.land}}#rijkaart .rm svg{display:block;width:100%;height:100%}
#rijkaart .rx{position:absolute;display:flex;align-items:center;gap:6px;min-height:36px;padding:2px 9px 2px 4px;border-radius:9px;border:1.5px solid rgba(60,48,38,.45);background:rgba(255,253,247,.96);color:${PAL.ink};box-shadow:0 2px 5px rgba(50,30,10,.35);white-space:nowrap;text-align:left;font-size:13.5px;line-height:1.15}
#rijkaart .rx::after{content:'';position:absolute;inset:-6px}#rijkaart .rx.l{transform:translate(0,-50%)}#rijkaart .rx.r{transform:translate(-100%,-50%)}#rijkaart .rx.t{transform:translate(-50%,0)}
#rijkaart .rx b,#rijkaart .rl b{font-weight:800}#rijkaart small{display:block;font-weight:500;font-size:11.5px;opacity:.8}
#rijkaart i{font-style:normal;flex:0 0 auto;min-width:34px;box-sizing:border-box;padding:5px 5px;border-radius:5px;background:#14499a;color:#fff;font-weight:800;font-size:13px;line-height:1;text-align:center}#rijkaart i.k{background:#c8102e}
#rijkaart .shut{color:#6d6358}#rijkaart .rx.shut{background:rgba(236,230,218,.92)}#rijkaart .shut i{background:#8d867c}
#rijkaart .rx.me{z-index:2;border:2.5px solid #7a4a00;background:#ffd23a;color:#2a1a04;font-size:15.5px}#rijkaart .me small{opacity:1;font-weight:700}
#rijkaart .rx.num{gap:0;padding:0;min-height:0;border-radius:6px}#rijkaart .rx.num span{display:none}#rijkaart .rx.num i{padding:4px;min-width:0;font-size:11px}#rijkaart .rx.num::after{inset:-9px}
#rijkaart .rl{display:none;flex:1 1 0;min-width:0;min-height:0;max-width:420px;overflow:auto;flex-direction:column;gap:3px;align-self:stretch}#rijkaart.side .rl,#rijkaart.under .rl{display:flex}#rijkaart.under .rl{width:100%;max-width:520px;align-self:center}
#rijkaart .rl button{display:flex;align-items:center;gap:8px;flex:0 0 auto;min-height:36px;padding:2px 8px 2px 4px;border:1px solid rgba(255,226,170,.25);border-radius:8px;background:rgba(0,0,0,.22);color:#f3e6c8;text-align:left}#rijkaart .rl span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#rijkaart .rl small{flex:0 0 auto;font-size:12.5px;opacity:.9}
#rijkaart .rl .shut{color:#b8a88e}#rijkaart .rl .me{background:#ffd23a;color:#2a1a04;border-color:#fff}
@media (max-width:820px),(max-height:500px){#rijkaart{gap:6px;font-size:12.5px}#rijkaart .rt{font-size:16px}#rijkaart .rh,#rijkaart .rc,#rijkaart .rw{min-height:40px}#rijkaart .rh{gap:8px}#rijkaart .rc{padding:0 14px;font-size:13px}#rijkaart .rl button{min-height:32px}}
@media (max-width:480px){#rijkaart .rt{display:none}}
body.opkaart #freddyline{display:none!important} /* Pa's line waits with the drive */
body.riding.ritting #touchUI .tp[data-k=KeyM]{display:grid!important}`;
  document.head.appendChild(st);
  let on = false, at0 = 0, pick = '', url = null;

  // ---- where the van is and where it goes, in map units
  const trip = () => { const w = rit.ring(), a = w && rit.phase === 'aring' ? w.state.aimT : null; return a || rit.run.trip || null; };
  const free = () => !rit.run.trip && !rit.run.kpo && !rit.run.kp && !rit.run.gv && rit.phase === 'aring'; // just driving: an afrit tapped here is a route
  const near = (l, p) => { let b = 1e9, i = 0; l.forEach((q, k) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < b) { b = d; i = k; } }); return i; };
  const wrap = (v) => ((v % G.RING_LEN) + G.RING_LEN) % G.RING_LEN;
  const arcOf = (a, b, dir) => { const d = wrap(dir * (b - a)), pts = []; for (let k = 0; k < d; k += 6) pts.push(G.ringAt(a + dir * k)); pts.push(G.ringAt(b)); return pts; };
  const cut = (l, a, b) => { const i = near(l, a), j = near(l, b); return i <= j ? l.slice(i, j + 1) : l.slice(j, i + 1).reverse(); };
  function leg(key) { // key: where on the A4; without it, where this trip goes. The last stretch, off the ring: the A4 to the airport or on to Den Kaas, the A4 and the A9 to Eddy's house, the A1 and the A6 to Almere
    const a = key ? key : rit.run.route && rit.run.route.props === 'villa' ? 'villa' : rit.run.opts.theme === 'almere' ? 'almere' : ['haag', 'bazaar'].includes(rit.run.opts.theme) ? rit.run.opts.theme : 'air';
    if (a === 'villa') return [...cut(HW.A4, HW.A4[0], HW.A9[0]), ...cut(HW.A9, HW.A9[0], G.VILLA.pin), G.VILLA.pin];
    if (a === 'almere') return [...cut(HW.A1, HW.A1[0], HW.A6[0]), ...HW.A6]; if (a === 'haag') return HW.A4; if (a === 'bazaar') return HW.A5;
    return [...cut(HW.A4, HW.A4[0], [230, 762]), G.AIRPORT.pin]; }
  function where() {
    const B = rit.vehicle().B, w = rit.ring(), T = trip();
    if (rit.phase === 'aring') { const [lx, lz] = w.lOf(B.x, B.z), h = B.h - (w.anchor ? w.anchor.d : 0), p = toMap(lx, lz), r = w.state.cur;
      return { p, h, r, dir: r.kind === 'cross' ? (T ? w.crossDir(r.X.e, T) : 0) : r.dir, via: T && r.kind !== 'cross' ? w.viaOf(T.exit) : null, left: T ? w.toAfrit(T) : null, onRing: r.kind !== 'cross', s: r.kind === 'cross' ? r.X.e.s : G.ringS(...p) }; }
    if (rit.phase === 'ring') { const L = leg(), back = rit.run.villaBack, f = Math.max(0, Math.min(1, (B.x - rit.X0) / (rit.RAMP.EXIT0 - rit.X0))), A1 = rit.run.route.a === 'A6' ? 'A1' : 'A4', in1 = L.filter(([x, y]) => x < G.W - 8 && y < G.H - 10), V = in1.length > 1 ? in1 : L.slice(0, 2), l = back ? V.slice().reverse() : V; // the motorway strip runs straight east: how far along it is how far along the line
      const i = Math.min(l.length - 2, Math.floor((back ? 1 - f : f) * (l.length - 1))), a = l[i], b = l[i + 1], h = Math.atan2(b[0] - a[0], b[1] - a[1]); return { p: a, h, leg: back ? l.slice(i) : L.slice(i), hw: A1, dir: 0 }; }
    return { p: G.HOME, h: Math.PI / 2, dir: 0 };
  }
  // the way still to go: the road he is on, the ring the way he is going (or will), and the exit's own road
  function wayTo(P, T) {
    if (P.leg) return P.leg; if (!T) return null; const E = T.exit, L = G.crossLine(E), A4 = E.gate ? leg((rit.ring() && rit.ring().a4Key(T)) || E.gate) : null; // the A4 splits: Schiptagat, Den Kaas, or the A9
    if (A4 && P.r && P.r.kind === 'cross' && P.r.X.e === E) { const south = E.gate === 'haag' && P.p[1] > G.A4_SPLIT[1] + 10, end = A4[A4.length - 1]; return south && A4 !== HW.A4 ? [P.p, ...cut(HW.A4, P.p, G.A4_SPLIT), ...A4.slice(near(A4, G.A4_SPLIT))] : [P.p, ...cut(A4, P.p, end)]; }
    const out = A4 ? A4.slice(near(A4, E.at)) : E.kind === 'K' ? L.slice(0, near(L, E.at) + 1).reverse() : L.slice(near(L, E.at)), last = E.kind === 'K' && !A4 ? tail(E) : [];
    if (P.r && P.r.kind === 'cross') { const X = P.r.X.e, l = G.crossLine(X); if (X === E) return [P.p, ...cut(l, P.p, E.kind === 'K' ? l[0] : l[l.length - 1]), ...last]; return [P.p, ...cut(l, P.p, X.at), ...arcOf(X.s, E.s, P.dir), ...out, ...last]; }
    if (P.via) return [P.p, ...(P.r.kind === 'afrit' ? [] : arcOf(P.s, P.via.s, P.dir)), P.via.at, ...arcOf(P.via.s, E.s, -P.dir), ...out, ...last]; // round at the next exit (js/ringweg.js viaOf)
    if (P.r) return [P.p, ...(P.r.kind === 'afrit' && P.r.X.e === E ? [E.at] : arcOf(P.s, E.s, P.dir)), ...out, ...last];
    return null;
  }
  const tail = (E) => (rit.run.trip && E === rit.run.trip.exit ? leg().slice(8) : E.dest && E.dest.includes('villa') ? [...cut(HW.A4, G.crossLine(E)[0], HW.A9[0]), ...cut(HW.A9, HW.A9[0], G.VILLA.pin), G.VILLA.pin] : []);
  // every exit with how far it is from here, in driving order
  function exits(P) { const T = trip(), W2 = rit.ring(), Lr = (e) => { const X = W2 && W2.EXITS.find((q) => q.e === e); return X && P.dir ? X.ramps['afrit' + P.dir].Lr : RAMP; };
    return G.RING_EXITS.map((e) => { const l = Lr(e); let d = P.dir ? wrap(P.dir * (e.s - P.s)) * SC - l : null; if (d != null && d < (P.onRing ? DIV - l : 1 - l)) d += G.RING_LEN * SC; if (P.left != null && T && T.exit === e) d = P.left; if (P.r && !P.onRing && P.r.X.e === e) d = null; return { e, L: leads(e), d, me: P.leg ? e.hw === P.hw : !!T && T.exit === e, here: !!P.leg }; }).sort((a, b) => (a.d ?? -1) - (b.d ?? -1)); }

  // ---- drawing
  const dd = (l) => 'M' + l.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('L');
  const chev = (l, k, step, col) => { let s = '', acc = step * 0.6; for (let i = 1; i < l.length; i++) { const [ax, ay] = l[i - 1], [bx, by] = l[i], d = Math.hypot(bx - ax, by - ay); if (!d) continue; acc += d; if (acc < step) continue; acc = 0; s += `<path d="M-3,-4.2L2.6,0L-3,4.2" transform="translate(${bx.toFixed(1)},${by.toFixed(1)}) rotate(${(Math.atan2(by - ay, bx - ax) * 57.2958).toFixed(0)}) scale(${k.toFixed(2)})" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`; } return s; };
  function draw() {
    const P = where(), T = trip(), south = P.p[1] > G.H - 30 || (!!T && (T.key === 'haag' || T.fromKey === 'haag') && deps.open('haag')), GH = south ? G.DENKAAS.south : G.H; // to and from Den Kaas the picture runs on down the A4
    const vw = el.clientWidth - 20, W = innerWidth, H = innerHeight, small = W <= 820 || H <= 500, cs = getComputedStyle(el), hh = small ? 46 : 54, px = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight), py = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    const aw = Math.min(vw + 20 - px, W - px) - 8, ah = H - py - hh - 8; let sc = Math.min(aw / G.W, ah / GH); const side = aw - G.W * sc >= 236, under = !side && ah - GH * sc >= 170; if (!side && !under && sc < 0.62) sc = Math.min(sc, (aw - 240) / G.W);
    const list = side || under || aw - G.W * sc >= 236; el.classList.toggle('under', under); el.classList.toggle('side', list && !under);
    const X = exits(P), names = sc >= 0.66, k = Math.max(1, 0.86 / sc), way = wayTo(P, T), line = (l, a, b, w, x = '') => `<path d="${dd(l)}" fill="none" stroke="${a}" stroke-width="${(w + 3) * k}" ${x}/><path d="${dd(l)}" fill="none" stroke="${b}" stroke-width="${w * k}" ${x}/>`;
    const ring = [...HW.A10, HW.A10[0]], ahead = !way && P.dir ? arcOf(P.s, P.s + P.dir * 330, P.dir) : null;
    let s = `<svg viewBox="0 0 ${G.W} ${GH}" stroke-linejoin="round" stroke-linecap="round"><path d="${dd(G.RIVER)}Z" fill="${PAL.water}"/>${south ? `<rect y="${G.H - 2}" width="${G.W}" height="${GH - G.H + 2}" fill="#bcd8e0"/>${haagSVG()}` : ''}<image href="${url || ''}" width="${G.W}" height="${G.H}" opacity="${url ? 0.62 : 0}"/>`;
    for (const e of G.RING_EXITS) if (e.road) s += line(G.crossLine(e).slice(near(G.crossLine(e), e.at)), leads(e).open ? '#b98a2a' : '#8d867c', leads(e).open ? '#ffe08a' : '#d8d2c6', 4.5);
    for (const h of G.HIGHWAYS) if (!h.ring) s += line(h.pts, '#6a2a1e', '#e8643a', 5.5);
    s += line(ring, '#6a2a1e', '#e8643a', 9) + `<path d="${dd(ring)}" fill="none" stroke="#f8d8c0" stroke-width="${0.9 * k}"/>`;
    if (way) s += `<path d="${dd(way)}" fill="none" stroke="#2a1a04" stroke-width="${11 * k}"/><path d="${dd(way)}" fill="none" stroke="#ffd23a" stroke-width="${7.5 * k}"/>` + chev(way, 0.95 * k, 34 * k, '#5a3a08');
    if (ahead) s += chev(ahead, 1.25 * k, 30 * k, '#fff');
    if (names) for (const q of [...G.QUARTERS]) { const [x0, y0, x1, y1] = G.mapBox(q), e = G.exitFor(q), o = leads(e).open; s += `<text x="${(x0 + x1) / 2}" y="${(y0 + y1) / 2 + 5}" text-anchor="middle" font-size="${13.5 * k}" font-weight="900" font-family="Rubik,Arial" fill="${o ? PAL.ink : '#7d756a'}" stroke="#fffdf7" stroke-width="${3.6 * k}" paint-order="stroke">${esc(e.to)}</text>`; }
    if (deps.villa()) s += `<g transform="translate(${G.VILLA.pin[0]},${G.VILLA.pin[1] - 4}) scale(${1.5 * k})"><path d="M-6,1 L0,-5 L6,1 L6,6 L-6,6 Z" fill="#f2ead8" stroke="#6a2a1e" stroke-width="1.4"/><path d="M-7,1.5 L0,-5.6 L7,1.5" fill="none" stroke="#d2582e" stroke-width="2.2"/></g>`;
    if (way) { const g = way.slice().reverse().find((p) => p[0] < G.W && p[0] > 0 && p[1] < GH) || way[0], x = Math.max(14, Math.min(G.W - 14, g[0])), y = Math.max(40, Math.min(GH - 6, g[1])); /* off the picture (Almere, Den Kaas): where the road leaves it */ s += `<g transform="translate(${x},${y}) scale(${1.15 * k})"><path d="M0,0 C-3,-8 -11,-13 -11,-22 A11,11 0 0 1 11,-22 C11,-13 3,-8 0,0Z" fill="#ea4335" stroke="#fff" stroke-width="1.6"/><circle cy="-22" r="4.2" fill="#7a1a0e"/></g>`; }
    { const x = Math.max(14, Math.min(G.W - 14, P.p[0])), y = Math.max(14, Math.min(GH - 14, P.p[1])); s += `<g class="van" transform="translate(${x.toFixed(1)},${y.toFixed(1)}) scale(${1.25 * k})"><circle r="19" fill="rgba(26,115,232,.28)"/><circle r="12.5" fill="#fff" stroke="#0d3f8a" stroke-width="1"/><path transform="rotate(${(180 - P.h * 57.2958).toFixed(1)})" d="M0,-10L7.2,7.4L0,3.6L-7.2,7.4Z" fill="${PAL.you}"/></g>`; }
    s += '</svg>';
    const plate = (q) => `<i class="${q.e.kind === 'K' ? 'k' : ''}">${q.L.id}</i>`, dist = (q) => (q.d == null ? '' : q.d < 0 ? 'nu' : km(q.d)), cls = (q) => `${q.me ? 'me' : ''} ${q.L.open ? '' : 'shut'}`;
    for (const q of X) { const [x, y, a] = LAB[q.L.id], sub = [q.L.open ? '' : 'dicht', q.me ? (q.here ? 'you are on it' : 'jouw afrit') : '', q.L.open || q.me ? dist(q) : ''].filter(Boolean).join(' · '); s += `<button class="rx ${a} ${cls(q)} ${names ? '' : 'num'}" data-x="${q.L.id}" style="left:${x / G.W * 100}%;top:${y / GH * 100}%">${plate(q)}<span><b>${esc(q.L.name)}</b>${sub ? `<small>${sub}</small>` : ''}</span></button>`; }
    const m = el.querySelector('.rm'); m.style.width = `${Math.floor(G.W * sc)}px`; m.style.height = `${Math.floor(GH * sc)}px`; m.innerHTML = s;
    el.querySelector('.rl').innerHTML = list ? X.map((q) => `<button class="${cls(q)}" data-x="${q.L.id}">${plate(q)}<span>${esc(q.L.name)}</span><small>${q.L.open ? (q.me ? '◀ ' : '') + dist(q) : 'dicht'}</small></button>`).join('') : '';
    el.classList.toggle('aim', free() && !!T);
    const me = X.find((q) => q.me), clock = P.dir && P.r && T ? `, ${P.dir > 0 ? 'with the clock' : 'against the clock'}` : '', turn = P.via ? ` Turn round at <b>${esc(P.via.kind === 'K' ? P.via.hw : P.via.id)}</b>.` : '', to = rit.run.trip ? rit.run.opts.to : me ? me.L.house ? 'your house, over the A9' : me.L.name : '';
    const base = P.leg ? `To <b>${esc(rit.run.opts.to)}</b> over the ${rit.run.route.a}.` : T && me ? `To <b>${esc(to)}</b>: ${me.e.kind === 'K' ? 'Knooppunt' : 'afrit'} <b>${me.L.id}</b>${me.d != null ? ` in ${km(Math.max(0, me.d))}` : ''}${P.via ? '' : clock}.${turn}` : 'Just driving. Tap an afrit to put it in the sat-nav.';
    el.querySelector('.ri').innerHTML = pick || base;
  }
  function tap(id) {
    const e = G.RING_EXITS.find((q) => (q.kind === 'K' ? q.hw : q.id) === id), L = e && leads(e); if (!L) return;
    if (free() && L.pick) { const R = rit.ring().state; R.aimT = { exit: e }; rit.reanchored(); pick = ''; if (deps.beep) deps.beep(880, 0.05, 'triangle', 0.04); draw(); return; }
    const x = exits(where()).find((q) => q.e === e), n = e.kind === 'K' ? `The <b>${L.id}</b> at ${esc(e.name)}` : `Afrit <b>${L.id}</b>${e.street ? `, the ${esc(e.street)}` : ''}`;
    pick = `${n}: ${!L.open ? (e.dest ? `${esc(L.name)}, not open to Eddy yet.` : e.kind === 'K' ? 'out of Kaasland. Nothing for Eddy there.' : `${esc(L.name)}, closed.`) : `to <b>${esc(L.name)}</b>${L.house ? ' and your house (A9)' : ''}.`}${x && x.d != null ? ` ${km(Math.max(0, x.d))} from here.` : ''}`;
    draw();
  }
  function clear() { rit.ring().state.aimT = null; rit.reanchored(); const B = deps.buurt(); if (B) B.clearRoute(); pick = ''; draw(); }

  // ---- open and close. true: the drive answered the key, whether or not there is a map to show right now (a loading card, a talk)
  function open() {
    if (on) return true; if (!rit.active) return false; if (rit.run.over || !['aring', 'ring', 'street'].includes(rit.phase) || !rit.vehicle() || (deps.busy && deps.busy())) return true;
    on = true; at0 = performance.now(); pick = ''; state.inPC = true; el.style.display = 'flex'; document.body.classList.add('opkaart');
    el.innerHTML = `<div class="rh"><b class="rt">KAART</b><span class="ri"></span><button class="rw">Clear route</button><button class="rc" data-p="resume">✕ VERDER RIJDEN</button></div><div class="rb"><div class="rm"></div><div class="rl"></div></div>`;
    try { draw(); } catch (e) { console.error(e); close(); return true; } // (never a drive held behind a map that failed to draw)
    if (deps.beep) deps.beep(520, 0.05, 'triangle', 0.04);
    if (!url) deps.aerial().then((u) => { url = u; const i = el.querySelector('image'); if (on && i && u) { i.setAttribute('href', u); i.setAttribute('opacity', 0.62); } });
    return true;
  }
  function close() { if (!on) return; on = false; state.inPC = false; el.style.display = 'none'; el.innerHTML = ''; document.body.classList.remove('opkaart'); if (deps.beep) deps.beep(700, 0.05, 'triangle', 0.04); }
  el.addEventListener('click', (e) => { e.stopPropagation(); if (!on || performance.now() - at0 < 350) return; const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) tap(b.dataset.x); else if (b.className.includes('rw')) clear(); else close(); }); // (350 ms: the tap that opened it)
  for (const t of ['pointerdown', 'wheel']) el.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
  addEventListener('keydown', (e) => { if (!on) return; e.stopImmediatePropagation(); if (e.code !== 'F11' && e.code !== 'F5' && e.code !== 'F12') e.preventDefault(); if (e.repeat || performance.now() - at0 < 250) return;
    if (['Escape', 'KeyM', 'Enter', 'Space', 'KeyE'].includes(e.code)) close(); }, true); // (keyup goes through: a gas key let go behind the map is let go)
  addEventListener('resize', () => { if (on) draw(); });
  const hud = document.getElementById('rit'); if (hud) hud.addEventListener('pointerdown', (e) => { if (e.target.closest('.xs')) { e.preventDefault(); e.stopPropagation(); open(); } }); // a tap on the list of exits
  return { open, close, tap, leads, get on() { return on; } };
}
