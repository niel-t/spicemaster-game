// Speech balloons, Frutiger Aero style (Tristan 2026-11-16): glossy glass, aqua gradient, soft top highlight, the same
// look as the Kaasdows XL Aero skin. They used to be canvas sprites in the 3D scene, which could slide off the edge of a
// phone screen and got blurry when the camera zoomed out. Now every balloon is an HTML element placed over its 3D anchor
// each frame and kept inside the screen; the tail keeps pointing at the speaker even when the balloon is pushed in.
//
// anchor()  -> an Object3D to parent to a person/car (same contract as the old sprite: .visible, .userData.life)
// say(anchor, text, col, life, name) -> show text; col tints the rim (orange = angry, blue = police, grey = muttering)
// sync(scene, camera) -> once per frame, after the camera moved
import * as THREE from '../vendor/three.module.min.js';

const CSS = `
#balloons { position: fixed; inset: 0; pointer-events: none; z-index: 6; overflow: hidden; contain: strict; }
.abal { position: absolute; left: 0; top: 0; box-sizing: border-box; max-width: min(220px, 52vw); padding: 5px 11px 6px; border-radius: 14px;
  font: 600 14px/1.22 "Segoe UI", Tahoma, "Rubik", Arial, sans-serif; color: #07304f; text-align: center; letter-spacing: .1px; overflow-wrap: anywhere;
  background: linear-gradient(180deg, rgba(255,255,255,.9) 0%, rgba(238,249,255,.86) 46%, rgba(196,234,255,.82) 54%, rgba(222,245,255,.88) 100%);
  border: 1px solid color-mix(in srgb, var(--c) 65%, #ffffff);
  box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--c) 38%, transparent), 0 3px 9px rgba(0,40,80,.26), inset 0 1px 0 #fff,
    inset 0 -5px 9px color-mix(in srgb, var(--c) 14%, transparent);
  -webkit-backdrop-filter: blur(5px) saturate(1.4); backdrop-filter: blur(5px) saturate(1.4); will-change: transform, opacity; transform-origin: 50% 100%; }
.abal::before { content: ""; position: absolute; left: 6px; right: 6px; top: 2px; height: 44%; border-radius: 11px 11px 50% 50% / 11px 11px 8px 8px;
  background: linear-gradient(180deg, rgba(255,255,255,.85), rgba(255,255,255,.08)); pointer-events: none; }
/* a Hebrew line + its transliteration (js/activists.js). At most 3 lines: a long rant ends in "..." instead of covering half a phone (2026-12-25) */
.abal .bt { position: relative; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; white-space: pre-line; unicode-bidi: plaintext; }
.abal .nm { position: relative; display: block; margin: -1px 0 0; font-size: 10px; font-weight: 700; letter-spacing: .4px; text-transform: uppercase;
  color: color-mix(in srgb, var(--c) 60%, #0a3a60); }
.abal .tl { position: absolute; bottom: -6px; width: 11px; height: 11px; margin-left: -5.5px; transform: rotate(45deg); border-radius: 0 0 3px 0;
  background: linear-gradient(135deg, rgba(200,236,255,.0) 50%, rgba(214,242,255,.9) 50%);
  border-right: 1px solid color-mix(in srgb, var(--c) 65%, #ffffff); border-bottom: 1px solid color-mix(in srgb, var(--c) 65%, #ffffff);
  box-shadow: 1.5px 1.5px 0 0 color-mix(in srgb, var(--c) 38%, transparent); }
.abal.loud { font-weight: 800; font-size: 15px; padding: 4px 12px 5px; }
.abal.long { text-align: left; }
@media (max-width: 700px), (max-height: 500px) {
  .abal { font-size: 12px; max-width: min(170px, 40vw); padding: 4px 9px 5px; border-radius: 12px; }
  .abal.loud { font-size: 13px; }
  .abal .nm { font-size: 9px; }
  .abal .bt { -webkit-line-clamp: 2; }
}`;

export function createBalloons() {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const layer = document.createElement('div'); layer.id = 'balloons'; document.body.appendChild(layer);
  const all = new Set(), v = new THREE.Vector3(), placed = [];
  // on touch the buttons sit above this layer (#touchUI z 8): balloons step up off them instead of hiding behind them (playtest U3).
  // Their rects are read twice a second, not every frame.
  let btns = [], btnsAt = -1e9;
  function buttons() {
    const now = performance.now(); if (now - btnsAt < 500) return btns; btnsAt = now; btns = [];
    const ui = document.body.classList.contains('touch') && document.getElementById('touchUI'); if (!ui || getComputedStyle(ui).display === 'none') return btns;
    for (const b of ui.querySelectorAll('.tb, .tp, .tbcap')) { const r = b.getBoundingClientRect(); if (r.width > 0 && r.height > 0) btns.push([r.left - 4, r.top - 4, r.width + 8, r.height + 8]); }
    return btns;
  }
  // ACTIE's caption ("Pak: UZI", js/main.js #tbE .tbcap) sits outside its button's box and hid a balloon (playtest 2026-12-11 R8): .tbcap above.
  // The raid banner (TRAY SHIELD, ...) and the boss bar: a balloon that lands on them drops below instead (U2). Read with the buttons.
  let tops = [], topsAt = -1e9;
  function keepOut() {
    const now = performance.now(); if (now - topsAt < 500) return tops; topsAt = now; tops = [];
    for (const id of ['nvBanner', 'nvBoss']) { const e = document.getElementById(id); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || +cs.opacity < 0.1) continue;
      const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.bottom < innerHeight / 2) tops.push([r.left - 4, r.top - 4, r.width + 8, r.height + 8, 1]); } // 1: step below only
    // the HUD corners (objective/steps, hearts and guns, the score pill): a foe balloon clamped to the screen edge sat on the left column (pt14 s2 #8).
    // Also the minimap, the money pill, Shooki's tip and the guide: a street balloon sat on the minimap (2026-12-25)
    for (const id of ['objective', 'nvHud', 'nvScore', 'smeMini', 'money', 'aeroMoney', 'shookitip', 'guide']) { const e = document.getElementById(id); if (!e) continue; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.1) continue;
      const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) tops.push([r.left - 4, r.top - 4, r.width + 8, r.height + 8]); }
    return tops;
  }

  function anchor() {
    const a = new THREE.Object3D(); a.visible = false;
    a.userData = { life: 0, op: 1, el: null, w: 0, h: 0, balloon: true };
    all.add(a); return a;
  }
  function el(a) {
    const u = a.userData; if (u.el) return u.el;
    const d = document.createElement('div'); d.className = 'abal'; d.style.opacity = '0';
    d.innerHTML = '<b class="nm"></b><span class="bt"></span><i class="tl"></i>'; layer.appendChild(d);
    u.el = d; return d;
  }
  // A raid alarm had 10+ foe balloons up at once on Dadelplein, the same line four times, over the banner and the boss bar (playtest
  // 2026-12-10 U2). Anchors marked crowd (mission.js: every foe; boss: true for a boss) share CROWD_CAP slots: a line no foe said in
  // the last CROWD_SAME ms takes a free slot, or the weakest one (the boss before the rest, then nearest the screen centre, i.e. Eddy;
  // the newer line on a tie). Decided once when a line starts, so balloons never flicker in and out as Eddy walks.
  const CROWD_CAP = 3, CROWD_SAME = 4500, saidAt = new Map(); let cam = null;
  function crowdRank(a) { // smaller = keep: [boss first, distance from the screen centre in 150 px steps]
    if (!cam) return [a.userData.boss ? 0 : 1, 0];
    a.getWorldPosition(v); v.project(cam); return [a.userData.boss ? 0 : 1, Math.round(Math.hypot(v.x * innerWidth, v.y * innerHeight) / 2 / 150)];
  }
  function crowdSlot(a, t) {
    const u = a.userData, now = performance.now();
    if (now - (saidAt.get(t) ?? -1e9) < CROWD_SAME && !(u.life > 0 && u.text === t)) return false;
    if (!(u.life > 0 && a.visible)) {
      const live = []; for (const b of all) if (b !== a && b.userData.crowd && b.userData.life > 0 && b.visible && rootOf(b)) live.push(b);
      if (live.length >= CROWD_CAP) {
        const r = crowdRank(a), cmp = (p, q) => p[0] - q[0] || p[1] - q[1];
        let worst = null, wr = null; for (const b of live) { const br = crowdRank(b); if (!worst || cmp(br, wr) > 0 || (cmp(br, wr) === 0 && b.userData.at < worst.userData.at)) { worst = b; wr = br; } }
        if (cmp(r, wr) > 0) return false;
        worst.userData.life = 0; worst.visible = false; hide(worst);
      }
    }
    saidAt.set(t, now); u.at = now; u.text = t; return true;
  }
  function say(a, text, col = '#e8a33d', life = 2.2, name = '') {
    const u = a.userData, t = String(text);
    if (u.crowd && !crowdSlot(a, t)) return;
    const d = el(a);
    d.style.setProperty('--c', col);
    d.querySelector('.bt').textContent = t;
    const nm = d.querySelector('.nm'); nm.textContent = name || ''; nm.style.display = name ? 'block' : 'none';
    const letters = t.replace(/[^A-Za-zÀ-ÿ]/g, '');
    d.classList.toggle('loud', t.length <= 18 && letters.length > 2 && letters === letters.toUpperCase());
    d.classList.toggle('long', t.length > 70);
    d.style.display = 'block'; u.w = d.offsetWidth; u.h = d.offsetHeight; // measured once per line, not per frame
    u.life = Math.max(life, 0.8 + Math.min(t.length, 90) * 0.05); u.op = 1; a.visible = true; u.at = performance.now(); u.on = false; // u.on: holds a street slot (sync)
  }
  function hide(a) { const u = a.userData; u.on = false; if (u.el && u.el.style.display !== 'none') u.el.style.display = 'none'; }
  function rootOf(o) { for (let n = o; n; n = n.parent) { if (!n.visible) return null; if (n.isScene) return n; } return null; }

  // Where a balloon goes when its spot is taken (playtest 2026-12-11 R2: an arguing pair 1.3 m apart printed both lines on one spot, and
  // two balloons pushed below the TRAY SHIELD banner landed on each other). It used to step up only, then the top clamp and the banner put it
  // back on the other one. Now a small search: from the spot, for the box it overlaps most, try above it, below it, left and right of it,
  // 3 steps deep; the first spot nothing overlaps wins, the cheapest move first (up < down < sideways). Banner/boss boxes (r[4]) only send it below.
  function overlap(l, t, w, h) { let a = 0, big = null, ba = 0; for (const r of placed) { const ox = Math.min(l + w, r[0] + r[2]) - Math.max(l, r[0]), oy = Math.min(t + h, r[1] + r[3]) - Math.max(t, r[1]); if (ox > 0 && oy > 0) { a += ox * oy; if (ox * oy > ba) { ba = ox * oy; big = r; } } } return [a, big]; }
  function spot(l0, t0, w, h, W, H, pad, top) {
    const cl = (l) => Math.min(Math.max(l, pad), W - w - pad), ct = (t) => Math.min(Math.max(t, top), H - h - pad), q = [[l0, t0, 0]]; let best = q[0], bc = Infinity;
    for (let i = 0; i < q.length && i < 64; i++) {
      const [l, t, dep] = q[i], [a, r] = overlap(l, t, w, h), c = a * 4 + Math.abs(l - l0) * 1.3 + (t < t0 ? t0 - t : (t - t0) * 1.6);
      if (c < bc) { bc = c; best = q[i]; } if (!r || dep >= 3) continue;
      q.push([l, ct(r[1] + r[3] + 4), dep + 1]); if (!r[4]) q.push([l, ct(r[1] - h - 4), dep + 1], [cl(r[0] - w - 6), t, dep + 1], [cl(r[0] + r[2] + 6), t, dep + 1]);
    }
    return best;
  }

  function sync(scene, camera) {
    const W = innerWidth, H = innerHeight, pad = 8, top = 64; // keep clear of the objective and money HUD
    placed.length = 0; cam = camera;
    const show = [];
    if (all.size) for (const r of buttons()) placed.push(r);
    if (all.size) for (const r of keepOut()) placed.push(r);
    for (const a of all) {
      const u = a.userData;
      if (!(u.life > 0) || rootOf(a) !== scene) { hide(a); continue; }
      a.getWorldPosition(v); v.project(camera);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H;
      if (v.z > 1 || x < -W * 0.25 || x > W * 1.25 || y < -H * 0.25 || y > H * 1.25) { hide(a); continue; } // behind the camera or far off-screen
      show.push([a, x, y]);
    }
    // A busy street had 6-9 balloons up at once on a phone, over the minimap and each other (Tristan 2026-12-25: "sometimes the screen is
    // completely filled"). Only STREET_CAP show at a time (raid foes have their own three crowd slots, see crowdSlot). Eddy's own line always
    // shows; then a balloon already up keeps its slot until its line ends (no flicker); then the speaker nearest Eddy (the screen centre).
    // A line still waiting when a slot frees shows if it has over a second left; speakers far from Eddy (FAR_PX on screen) wait until he walks closer.
    const cap = (W < 760 || H < 520) ? 2 : 3, farPx = Math.hypot(W, H) * 0.42, cx = W / 2, cy = H / 2;
    let used = 0; const want = [];
    for (const s of show) { const u = s[0].userData; s[3] = Math.hypot(s[1] - cx, s[2] - cy);
      if (hero && rootIs(s[0], hero)) { u.on = true; continue; }
      if (u.crowd) continue; if (u.on) used++; else want.push(s); }
    want.sort((p, q) => p[3] - q[3]);
    for (const s of want) { const u = s[0].userData, fresh = performance.now() - u.at < 300;
      if (used >= cap && fresh && s[3] < Math.min(W, H) * 0.22) { // someone right next to Eddy (who he talks to) takes the slot of the farthest balloon
        let far = null; for (const o of show) if (o[0].userData.on && !o[0].userData.crowd && !(hero && rootIs(o[0], hero)) && (!far || o[3] > far[3])) far = o;
        if (far && far[3] > s[3]) { far[0].userData.life = 0; hide(far[0]); used--; } }
      if (used < cap && s[3] < farPx && (u.life > 1 || fresh)) { u.on = true; used++; } }
    for (let i = show.length - 1; i >= 0; i--) { const a = show[i][0], u = a.userData; if (!u.crowd && !u.on) { hide(a); show.splice(i, 1); } }
    show.sort((p, q) => q[2] - p[2]); // nearest the bottom first; later ones stack above if they overlap
    for (const [a, x, y] of show) {
      const u = a.userData, d = u.el, w = u.w, h = u.h;
      const [left, tp] = spot(Math.min(Math.max(x - w / 2, pad), W - w - pad), Math.min(Math.max(y - h - 10, top), H - h - pad), w, h, W, H, pad, top);
      placed.push([left, tp, w, h]);
      if (d.style.display === 'none') d.style.display = 'block';
      d.style.transform = `translate3d(${left | 0}px, ${tp | 0}px, 0)`;
      d.style.opacity = String(Math.min(1, u.op, u.life * 4));
      const tl = d.lastChild, tx = Math.min(Math.max(x - left, 16), w - 16), below = y > tp + h - 2;
      tl.style.left = tx + 'px'; tl.style.display = below ? 'block' : 'none';
    }
  }
  // the player: his anchor never waits for a street slot
  let hero = null; const setHero = (o) => { hero = o; };
  function rootIs(a, o) { for (let n = a.parent; n; n = n.parent) if (n === o) return true; return false; }
  return { anchor, say, sync, hide, setHero };
}
