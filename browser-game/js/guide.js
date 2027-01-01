// Shooki's guided tutorial (Tristan 2026-11-19): a click-through, one card at a time. Cousin Shooki talks from a Frutiger
// Aero card with his animated portrait; a glowing ring picks out the button or icon he means (the rest of the screen dims),
// or a bouncing arrow hangs over the thing in the street. A card either has Next (or Enter), or waits until Eddy does it.
// "Skip tutorial" drops the lot. Scripts follow the game: Chapter 0 (Dad, the junk, Kaasplaats, table, Naknik, the Russian)
// and then Shooki's tour of the spice trade (js/tutorial.js steps). state.guide = { done: { script: true }, off }.

import { cardBottom, touchWords } from './mobile.js';
const CONTENT_W = 0.25; // a px of window text or a table cell under the card costs a quarter of a px of button when it picks its spot (gameplay audit G11)
const BTN_W = 6; // a px of button costs six: a whole candidate card's text under the card beat a strip of hire button, and Shooki sat on Rooie Ronnie's (playtest 2026-12-11 D4)
export function createGuide(d) {
  const { state, beep } = d;
  const G = () => (state.guide && typeof state.guide === 'object' ? state.guide : (state.guide = { done: {}, off: false }));
  let card = null, ring = null, dim = null, arrow = null, av = null, avG = null, face = null;
  let cur = null, steps = [], i = 0, shown = null, talkUntil = 0, confirm = false, visible = false;

  function build() {
    const css = document.createElement('style');
    css.textContent = `
#guide{position:fixed;z-index:36;left:16px;bottom:44px;display:none;gap:12px;align-items:flex-start;width:min(440px,calc(100vw - 32px));box-sizing:border-box;padding:13px 15px 12px;border-radius:18px;color:#07304f;font:400 15px/1.42 "Segoe UI",Tahoma,Rubik,Arial,sans-serif;
  background:linear-gradient(180deg,rgba(255,255,255,.96) 0%,rgba(236,248,255,.93) 42%,rgba(204,236,255,.92) 54%,rgba(226,246,255,.95) 100%);border:1px solid rgba(255,255,255,.95);-webkit-backdrop-filter:blur(14px) saturate(1.6);backdrop-filter:blur(14px) saturate(1.6);
  box-shadow:0 0 0 2px rgba(80,170,230,.6),0 12px 32px rgba(0,40,80,.45),inset 0 1px 0 #fff,inset 0 -10px 20px rgba(90,180,240,.18);transition:left .25s ease,top .25s ease}
#guide::before{content:"";position:absolute;left:8px;right:8px;top:3px;height:34%;border-radius:15px 15px 50% 50%/15px 15px 10px 10px;pointer-events:none;background:linear-gradient(180deg,rgba(255,255,255,.9),rgba(255,255,255,0))}
#guide>*{position:relative}
#guide canvas{flex:none;width:72px;height:72px;border-radius:50%;background:linear-gradient(180deg,#bfe8ff,#5ab4ea);box-shadow:0 0 0 2px #fff,0 0 0 3px rgba(40,120,180,.5),0 4px 10px rgba(0,40,80,.3)}
#guide .g-body{flex:1;min-width:0}
#guide .g-from{font-weight:700;color:#0a6ab0;font-size:12px;letter-spacing:.05em;text-transform:uppercase;text-shadow:0 1px 0 #fff}#guide .g-from span{color:#4a7a9a;font-weight:400}
#guide .g-text{margin:3px 0 0}#guide .g-text b{color:#b8501a}
#guide .g-btns{margin-top:10px;display:flex;gap:10px;align-items:center;flex-wrap:wrap}
#guide button{font:600 14px "Segoe UI",Tahoma,Arial,sans-serif;color:#07304f;border:1px solid #5e9cc6;border-radius:10px;padding:5px 14px;cursor:pointer;background:linear-gradient(180deg,#fff 0%,#eef8fd 48%,#cfe9f8 52%,#e6f5fc 100%);box-shadow:inset 0 1px 0 #fff,0 1px 3px rgba(0,40,80,.22)}
#guide button:hover,#guide button:focus-visible{background:linear-gradient(180deg,#e6fbff,#8fe0ff 45%,#2fb4f0 52%,#7fe4ff);box-shadow:inset 0 1px 0 #fff,0 0 10px rgba(80,210,255,.8)}
#guide button small{opacity:.6;font-weight:400}
#guide .g-wait{font:600 13px "Segoe UI",Tahoma,Arial,sans-serif;color:#1b7a2a;padding:4px 0;animation:gPulse 1.4s ease-in-out infinite}#guide .g-wait::before{content:"";display:inline-block;width:8px;height:8px;margin-right:7px;border-radius:50%;background:#3cb043;vertical-align:1px} /* a status line, not a pill: the green "Walk to Dad" box looked like a button (playtest U8) */
#guide .g-skip{margin-left:auto;background:none!important;border:none!important;box-shadow:none!important;padding:2px 0!important;font:400 12px "Segoe UI",Tahoma,Arial!important;color:#3a6a8a!important;text-decoration:underline}
#guide .g-confirm{display:none;margin-top:9px;padding-top:8px;border-top:1px solid rgba(80,150,200,.35);font-size:13px}#guide .g-confirm button{margin:6px 8px 0 0;font-size:13px;padding:4px 11px}
#guide.g-dock{width:min(560px,calc(100vw - 16px));padding:8px 12px;gap:10px;align-items:center;transition:none}#guide.g-dock canvas{width:40px;height:40px}#guide.g-dock .g-text{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;font-size:14px}#guide.g-dock .g-btns{margin-top:5px}
#guide.ask .g-confirm{display:block}#guide.ask .g-btns{display:none}
#guidering{position:fixed;z-index:35;display:none;pointer-events:none;border-radius:12px;box-shadow:0 0 0 3px #fff,0 0 0 6px #2fb4f0,0 0 22px 8px rgba(80,210,255,.85);animation:gRing 1.3s ease-in-out infinite}
#guidedim{position:fixed;inset:0;z-index:34;display:none;pointer-events:none;background:rgba(4,24,44,.42);opacity:0;transition:opacity .2s}#guidedim.on{opacity:1}
#guidearrow{position:fixed;z-index:35;display:none;pointer-events:none;width:46px;height:58px;margin:-58px 0 0 -23px;transform-origin:23px 58px}
#guidearrow svg{display:block;animation:gBob .8s ease-in-out infinite alternate;filter:drop-shadow(0 4px 6px rgba(0,30,60,.45))}
@keyframes gRing{50%{box-shadow:0 0 0 3px #fff,0 0 0 8px #6fdcff,0 0 30px 12px rgba(80,210,255,.95)}}
@keyframes gPulse{0%,100%{opacity:1}50%{opacity:.6}}
@keyframes gBob{from{transform:translateY(-10px)}to{transform:translateY(0)}}
@keyframes gIn{from{transform:translateY(14px) scale(.97);opacity:0}to{transform:none;opacity:1}}
body.touch #guide button{min-height:44px}body.touch #guide .g-skip{min-height:44px;padding:0 8px!important;font-size:13px!important} /* 44 px on touch: Skip tutorial was 67x19 (playtest U7) */
@media (max-width:700px){#guide{font-size:13px;padding:10px 12px;gap:9px}#guide canvas{width:52px;height:52px}}`;
    document.head.appendChild(css);
    card = document.createElement('div'); card.id = 'guide';
    card.innerHTML = '<canvas width="144" height="144"></canvas><div class="g-body"><div class="g-from">Shooki <span></span></div><div class="g-text"></div>'
      + '<div class="g-btns"><button class="g-next">Next ▸ <small>Enter</small></button><span class="g-wait">Your move, bro</span><button class="g-skip">Skip tutorial</button></div>'
      + '<div class="g-confirm">Skip all of Shooki\'s lessons? The objective top left still tells you what\'s next, and the PC\'s Help menu has his tips.<br><button class="g-yes">Yes, skip</button><button class="g-no">Keep going</button></div></div>';
    ring = document.createElement('div'); ring.id = 'guidering';
    dim = document.createElement('div'); dim.id = 'guidedim'; // the dimmed screen around the ring: its own layer with a hole cut out (a 9999px box-shadow on the ring flickered, see dimAround)
    arrow = document.createElement('div'); arrow.id = 'guidearrow';
    arrow.innerHTML = '<svg width="46" height="58" viewBox="0 0 46 58"><defs><linearGradient id="gaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6fbff"/><stop offset=".45" stop-color="#8fe0ff"/><stop offset=".55" stop-color="#2fb4f0"/><stop offset="1" stop-color="#0a6ab0"/></linearGradient></defs><path d="M14 2h18v26h12L23 56 2 28h12z" fill="url(#gaG)" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M17 5h6v20h-6z" fill="#fff" opacity=".55"/></svg>';
    document.body.append(dim, ring, arrow, card);
    av = card.querySelector('canvas'); avG = av.getContext('2d');
    face = new Image(); face.src = './assets/face_shooki_sq.jpg';
    card.addEventListener('click', (e) => e.stopPropagation());
    card.addEventListener('pointerdown', (e) => e.stopPropagation());
    card.querySelector('.g-next').onclick = () => next();
    card.querySelector('.g-skip').onclick = () => { confirm = true; card.classList.add('ask'); };
    card.querySelector('.g-no').onclick = () => { confirm = false; card.classList.remove('ask'); };
    card.querySelector('.g-yes').onclick = () => skip();
    // Enter = Next (only on a card with a Next button, and not while somebody is talking)
    addEventListener('keydown', (e) => {
      if (!visible || confirm || e.repeat || e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
      const st = steps[i]; if (!st || st.wait) return;
      e.preventDefault(); e.stopImmediatePropagation(); next();
    }, true);
    requestAnimationFrame(frame);
  }

  // ---- the script
  function next() {
    const st = steps[i]; if (st && st.end) st.end();
    i++; shown = null; if (beep) beep(880, 0.05, 'triangle', 0.035);
    if (i >= steps.length) finish();
  }
  function finish() { if (cur) G().done[cur] = true; const last = steps[steps.length - 1]; cur = null; steps = []; i = 0; hide(); if (d.save) d.save(); if (last && last.after) last.after(); }
  function skip() { const g = G(); g.off = true; confirm = false; card.classList.remove('ask'); cur = null; steps = []; hide(); if (d.onSkip) d.onSkip(); if (d.save) d.save(); }

  const hide = () => { visible = false; if (card) { card.classList.remove('g-dock'); card.style.display = 'none'; ring.style.display = 'none'; arrow.style.display = 'none'; dimAround(null); } };
  const txt = (v) => touchWords(typeof v === 'function' ? v() : v); // touch screens name the touch buttons (js/mobile.js)
  function frame(now) {
    requestAnimationFrame(frame);
    if (G().off) { if (visible) hide(); return; }
    const s = d.current ? d.current() : null;
    if (!s) { if (cur) { G().done[cur] = true; cur = null; } if (visible) hide(); return; } // (a lesson that is current is not done, whatever the save says: it went quiet and the tour stood still)
    if (s.id !== cur) { if (cur) G().done[cur] = true; cur = s.id; steps = s.steps; i = 0; shown = null; }
    // steps already done (or not for this moment) fall through
    let guard = 0;
    while (i < steps.length && guard++ < 20 && ((steps[i].skip && steps[i].skip()) || (steps[i].wait && steps[i].wait()))) { const st = steps[i]; if (st.end) st.end(); i++; shown = null; }
    if (i >= steps.length) { finish(); return; }
    if (d.hidden && d.hidden()) { if (visible) hide(); return; }
    let st = steps[i];
    if (st.pc && !(d.pcReady && d.pcReady())) st = d.pcHint || st; // a PC lesson, but the PC is closed: back to the desk first
    draw(st, now);
  }
  function draw(st, now) {
    if (!visible) { visible = true; card.style.display = 'flex'; card.style.animation = 'gIn .28s ease-out'; }
    const key = cur + ':' + i + (st === steps[i] ? '' : ':hint'), text = txt(st.say);
    if (shown !== key || card.dataset.t !== text) {
      if (shown !== key) { talkUntil = performance.now() + Math.min(5000, Math.max(1200, text.replace(/<[^>]+>/g, '').length * 45)); card.style.animation = 'none'; void card.offsetWidth; card.style.animation = 'gIn .28s ease-out'; if (beep && shown) { beep(1180, 0.04, 'square', 0.025); setTimeout(() => beep(1480, 0.05, 'square', 0.025), 80); } }
      shown = key; card.dataset.t = text;
      card.querySelector('.g-text').innerHTML = text;
      const [k, total] = d.count ? d.count(cur, i) : [i + 1, steps.length]; card.querySelector('.g-from span').textContent = `· ${d.label ? d.label(cur) + ' · ' : ''}${k}/${total}`;
      card.querySelector('.g-next').style.display = st.wait ? 'none' : '';
      card.querySelector('.g-wait').style.display = st.wait ? '' : 'none';
      card.querySelector('.g-wait').textContent = st.wait ? (txt(st.doing) || 'Your move, bro') : '';
    }
    { const pad = document.body.classList.contains('pad'), nk = card.querySelector('.g-next small'), sk = card.querySelector('.g-skip'), a = pad ? 'Y' : 'Enter', b = pad ? 'Skip tutorial [Back]' : 'Skip tutorial'; if (nk.textContent !== a) nk.textContent = a; if (sk.textContent !== b) sk.textContent = b; } // a controller presses Y / Back (js/input.js, TUT-1)
    if (st.wait && typeof st.doing === 'function') { const w = card.querySelector('.g-wait'), t = txt(st.doing) || 'Your move, bro'; if (w.textContent !== t) w.textContent = t; } // a live count ("Sell all (3/6)") ticks up between sentences (playtest 2026-12-06)
    portrait(now);
    // what Shooki points at: an element (ring), or a spot in the street (arrow)
    const el = st.at ? (typeof st.at === 'string' ? document.querySelector(st.at) : st.at()) : null;
    const r = el && el.getClientRects().length ? el.getBoundingClientRect() : null;
    if (r && r.width > 0 && r.height > 0) {
      const p = st.pad ?? 6;
      Object.assign(ring.style, { display: 'block', left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + p * 2 + 'px', height: r.height + p * 2 + 'px' });
      dimAround(st.wait || st.dim === false ? null : [r.left - p, r.top - p, r.width + p * 2, r.height + p * 2]);
      arrow.style.display = 'none';
      place(r, st.avoid);
    } else {
      ring.style.display = 'none'; dimAround(null);
      const w = st.world ? st.world() : null, sp = w && d.project ? d.project(w) : null;
      if (sp) pointAt(sp); else arrow.style.display = 'none';
      place(null);
    }
  }
  // Dim everything but the ring's box: a full-screen layer clipped with an even-odd path (screen minus a rounded hole).
  // The old way, a 0 0 0 9999px box-shadow on the pulsing ring, repainted the whole screen every frame and Chrome drew it
  // only some of the time, so Eddy's PC screen flashed dark and light during the PC lessons. Only rewrites the clip when the box moves.
  let dimKey = '';
  function dimAround(b) {
    if (!dim) return;
    if (!b) { if (dimKey) { dimKey = ''; dim.classList.remove('on'); setTimeout(() => { if (!dimKey) dim.style.display = 'none'; }, 220); } return; }
    const [x, y, w, h] = b.map((v) => Math.round(v)), W = innerWidth, H = innerHeight, k = [x, y, w, h, W, H].join();
    if (k === dimKey) return;
    const r = Math.min(12, w / 2, h / 2);
    dim.style.clipPath = `path(evenodd, 'M0 0H${W}V${H}H0Z M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z')`;
    if (!dimKey) { dim.style.display = 'block'; void dim.offsetWidth; dim.classList.add('on'); }
    dimKey = k;
  }
  // the card goes next to what it talks about, never on top of it
  function place(r, avoid) {
    const cw = card.offsetWidth, ch = card.offsetHeight, W = innerWidth, H = innerHeight, m = 14;
    // a window is open and Shooki points at nothing in it: a compact card docked at the bottom edge; js/mobileui.js
    // shrinks the PC / shop / Overzicht by its height so it never covers a button (UX review 2026-12)
    const dock = !r && document.body.classList.contains('ui-modal');
    if (dock !== card.classList.contains('g-dock')) card.classList.toggle('g-dock', dock);
    if (dock) { const dw = card.offsetWidth, dh = card.offsetHeight; card.style.left = Math.round((W - dw) / 2) + 'px'; card.style.top = 'auto'; card.style.bottom = 'calc(8px + env(safe-area-inset-bottom))'; return; }
    let x = 16, y = H - ch - cardBottom(); // clear of the thumb controls on touch screens (js/mobile.js)
    if (r) {
      const opts = [[r.right + m, r.top], [r.left - cw - m, r.top], [r.left, r.bottom + m], [r.left, r.top - ch - m], [r.right - cw, r.bottom + m], [r.right - cw, r.top - ch - m], [W - cw - 8, H - ch - cardBottom()], [8, H - ch - cardBottom()]];
      const fits = opts.filter(([a, b]) => a >= 8 && b >= 8 && a + cw <= W - 8 && b + ch <= H - 8);
      // of the spots that fit, the one that hides the fewest other buttons (playtest 2026-12-06: the card sat on Wim's hire button)
      // what the window shows counts too, at a quarter: the card sat on the Kaasplaats bids and agency candidate 1's card, hiding no button (gameplay audit G11)
      const rects = (sel, w) => [...document.querySelectorAll(sel)].map((e) => [e.getBoundingClientRect(), w]).filter(([b]) => b.width && b.height && !(b.left >= r.left - 2 && b.right <= r.right + 2 && b.top >= r.top - 2 && b.bottom <= r.bottom + 2));
      const btns = [...rects('#pc button, #pc .icon, #shop button, #ovz button', BTN_W), ...rects('#winbody td, #winbody .well, #winbody .sol-card, #winbody p', CONTENT_W), ...(avoid ? rects(avoid, 1e4) : []), [r, 1e5]]; // a step's avoid (what the player wants next: the tour card sat on "Buy for 100 kg", playtest U8) and the ring itself stay clear
      const hides = ([a, b]) => btns.reduce((t, [q, w]) => t + w * Math.max(0, Math.min(a + cw, q.right) - Math.max(a, q.left)) * Math.max(0, Math.min(b + ch, q.bottom) - Math.max(b, q.top)), 0);
      const fit = (fits.length ? fits.map((o, k) => [o, hides(o) + k]).sort((p, q) => p[1] - q[1])[0][0] : null)
        || opts.map(([a, b]) => [Math.min(Math.max(8, a), W - cw - 8), Math.min(Math.max(8, b), H - ch - 8)]).find(([a, b]) => a + cw < r.left || a > r.right || b + ch < r.top || b > r.bottom);
      if (fit) [x, y] = fit;
    }
    x = Math.round(Math.min(Math.max(8, x), W - cw - 8)); y = Math.round(Math.min(Math.max(8, y), H - ch - 8));
    card.style.left = x + 'px'; card.style.top = y + 'px'; card.style.bottom = 'auto';
  }
  const HUD_SPOTS = ['#area', '#dstrip', '#objective', '#money', '#income', '#vandaag'];
  function pointAt(sp) {
    const W = innerWidth, H = innerHeight, m = 40;
    let { x, y } = sp, rot = 0;
    const on = !sp.behind && x > m && x < W - m && y > m + 50 && y < H - m;
    if (!on) { // off screen: the arrow sits on the edge and points the way
      const cx = W / 2, cy = H / 2; let dx = x - cx, dy = y - cy; if (sp.behind) { dx = -dx; dy = -dy; }
      const k = Math.min((W / 2 - m) / Math.abs(dx || 1e-3), (H / 2 - m) / Math.abs(dy || 1e-3));
      x = cx + dx * k; y = cy + dy * k; rot = Math.atan2(dy, dx) * 180 / Math.PI - 90;
      y += 29 * Math.cos(rot * Math.PI / 180); x -= 29 * Math.sin(rot * Math.PI / 180) * -1;
      // keep it off the HUD (location bar, clock, objective card, money): it slid under the clock in the playtest (2026-12-06)
      for (const sel of HUD_SPOTS) { const e = document.querySelector(sel); if (!e || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden') continue; const b = e.getBoundingClientRect(); if (b.width && b.height && x > b.left - 24 && x < b.right + 24 && y > b.top - 24 && y < b.bottom + 24) y = b.bottom + 34; }
      { const h = document.getElementById('help'); if (h && h.getClientRects().length && getComputedStyle(h).display !== 'none') { const t = h.getBoundingClientRect().top; if (y > t - 44) y = t - 44; } } // and off the key-hint bar along the bottom (playtest 2026-12-14 s1 #11)
    } else y -= 34; // hang above the head
    Object.assign(arrow.style, { display: 'block', left: x + 'px', top: y + 'px', transform: `rotate(${on ? 0 : rot}deg)` });
  }
  // Shooki's portrait: one cartoon frame, alive (breathing bob, a tilt, and a jaw bounce while he talks)
  function portrait(now) {
    if (!face.complete || !face.naturalWidth) return;
    const t = now / 1000, talking = now < talkUntil, S = 144;
    const bob = Math.sin(t * 1.9) * 2 + (talking ? Math.abs(Math.sin(t * 9.5)) * 3 : 0), tilt = Math.sin(t * 1.1) * 0.02 + (talking ? Math.sin(t * 3.7) * 0.025 : 0);
    const sq = talking ? 1 + Math.abs(Math.sin(t * 9.5)) * 0.035 : 1 + Math.sin(t * 1.9) * 0.006;
    avG.save(); avG.clearRect(0, 0, S, S); avG.beginPath(); avG.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); avG.clip();
    avG.translate(S / 2, S * 0.92); avG.rotate(tilt); avG.scale(1.06, 1.06 * sq); avG.translate(-S / 2, -S * 0.92 + bob);
    avG.drawImage(face, 0, 0, S, S); avG.restore();
  }

  // ---- what main.js asks
  const on = () => !G().off;
  const showing = () => visible;
  function migrate(saved) { state.guide = saved && typeof saved === 'object' ? { done: { ...(saved.done || {}) }, off: !!saved.off } : { done: {}, off: false }; }
  function reset() { state.guide = { done: {}, off: false }; }
  build();
  return { on, showing, migrate, reset, skip, next, get script() { return cur; }, get step() { return i; } };
}

// ---------------------------------------------------------------- the lessons
// c: { state, tutorial, near(v, r), icon(label), tab(id), pcReady(), pos: { dad, desk, door, russian, oof, shooki, joop, junk() }, isInShop(), money() }
export function lessons(c) {
  const { state, tutorial: tut } = c;
  const W = () => 'W ' + c.money().toLocaleString('nl-NL');
  const left = () => c.junkLeft();
  // worked on the day of the first raid: no raid until tomorrow, so he says how to get there (the card kept sending Eddy to the van)
  const SLEEP = 'You worked today, bro, and a raid takes a <b>whole day</b>. End the day first: <b>Dag afsluiten</b> in the <b>Kruidenbeurs</b> on the PC. Tomorrow we take Spekbuurt.';
  const sleepAt = () => (c.canRaid() || !c.pcReady() ? null : c.tab('beurs') ? c.q('#winbody [data-endday]') : c.icon('Kruidenbeurs'));
  const lost = () => (state.tut && state.tut.lost) | 0; // raids of Spekbuurt he walked or was carried out of (js/main.js raidLeft)
  const LOST = () => (lost() > 1 ? 'Again? Bro. Even the Lampas feel bad for you.' : 'You came back without the butcher. Happens, bro. My first time I ran too, and I was only there for a sandwich.');
  const S = {
    'c0:talk': [
      { say: 'Bro! It\'s me, cousin <b>Shooki</b>. Your dad called me: "help the boy". So I help. One thing at a time. Click <b>Next</b>, or just do what I say. Lost? Your <b>objective</b>, top left, always says what\'s next.' }, // the HUD-naming cards (objective, Wilders) went: they taught no action (gameplay audit G9)
      { world: c.pos.dad, wait: () => c.near(c.pos.dad(), 2.6), doing: 'Walk to Dad', say: 'Walk with <b>WASD</b> (or the arrow keys), run with <b>Shift</b>. Go to your dad, the old man in the warehouse.' },
      { world: c.pos.dad, wait: () => state.step !== 'talk', doing: 'Press E', say: 'Press <b>E</b> to talk to him. <b>E</b> works on everything: people, machines, the PC, the van.' },
    ],
    'c0:list': [
      { world: () => c.pos.junk(), wait: () => state.listed.size > 0, doing: 'List a machine', say: 'All this shoarma junk was Dad\'s. Walk up to a machine and press <b>E</b> to list it on Kaasplaats, the second-hand market.' },
      { world: () => c.pos.junk(), wait: () => state.step !== 'list', doing: () => `${left()} to go`, say: () => `See the price tag? Listed. <b>${left()} more</b>. Your objective counts them for you.` },
    ],
    'c0:sell': [
      { world: c.pos.desk, wait: () => c.pcReady(), doing: 'Go to the PC', say: 'All listed. Now the <b>Kaasdows XL</b> PC at the back of the warehouse. Walk over and press <b>E</b> to log in.' },
      { pc: true, at: () => document.querySelector('#winbody [data-sell]'), wait: () => state.step !== 'sell', doing: () => `Sell all (${state.sold.size}/6)`, say: 'Buyers <b>bid</b> what they want, more or less than you asked. Today you take them all: click <b>Sell</b>, all six, bro.' }, // folds in the bids card (gameplay audit G9)
    ],
    'c0:bazaar': [
      { world: c.pos.dad, skip: () => !!(state.bazaar && state.bazaar.visits), wait: () => state.step !== 'bazaar' || !!(state.bazaar && state.bazaar.visits), doing: 'Talk to Dad', say: () => `${W()}, and an empty warehouse. Log off and go to your dad, in front of the door. He wants to show you something before you get the keys. I know what it is, bro. Bring patience.` },
      { world: c.pos.dad, skip: () => !(state.bazaar && state.bazaar.visits), wait: () => state.step !== 'bazaar', doing: 'Talk to Dad', say: 'You got <b>paid</b>? By those people? Bro. Nobody gets paid there. Go to your dad, in front of the door. I think he has something in his pocket for you.' },
    ],
    'c0:hire': [
      { world: c.pos.desk, skip: () => state.table, wait: () => c.pcReady(), doing: 'Go to the PC', say: () => `The keys, boss! ${W()}, a whole warehouse, and not one bag of spice in it. You need two things: a <b>mixing table</b>, and a <b>Naknik</b> to work at it. Both on the PC at the back. Walk over and press <b>E</b>.` }, // (skip once the table is bought: after a reload Shooki sent Eddy back to the PC instead of to Dad)
      { pc: true, at: () => c.icon('mixing table'), wait: () => state.table || c.tab('shop'), doing: 'Open it', say: 'First a <b>mixing table</b>. No table, no spice. Click <b>Buy mixing table</b> on the desktop.' },
      { pc: true, at: '#tableBtn', wait: () => state.table, doing: 'Buy the table', say: 'Steel table, bowls, sacks. W 6.000. Buy it.' },
      { pc: true, at: () => c.icon('Naknik'), wait: () => state.naknik > 0 || c.tab('hire'), doing: 'Open it', say: 'Now somebody to mix. Open the <b>Naknik Uitzendbureau</b>.' },
      { pc: true, at: '#hireBtn', wait: () => state.naknik > 0, doing: 'Hire one', say: 'Pick one, bro. Every <b>Naknik</b> who climbed the stairs today has a face of their own, and their own <b>Mengen</b>, <b>Tempo</b> and <b>Werkethiek</b>. They tip vaten into the mixer and fill blue bags: 80 to 120 kg of blend a night, each at their own pace. You can lend a hand yourself. More Naknikim come when you have a bigger name.' },
      { at: '#pcoff', wait: () => !state.inPC, doing: 'Log off', say: 'That\'s the PC for now. Log off with the red button bottom right, or press <b>Esc</b>.' },
      // the first sale (playtest 2026-12-06): see spice turn into Wilders before the long walk; saves already past it skip these
      { world: () => c.pos.naknik() || c.pos.desk(), skip: () => !state.firstSale, wait: () => state.firstSale.mixed, doing: 'Talk to your Naknik', say: 'Your Naknik is at the table, and the table came with three sacks. Walk up and press <b>E</b>: first batch, bro.' },
      { world: () => (c.isInJoint && c.isInJoint() ? c.pos.schmatzel() : c.pos.jointDoor()), skip: () => !state.firstSale, wait: () => state.firstSale.sold, doing: 'Bring it to Schmatzel', say: 'Smell that? Take the bag next door to <b>Shoarma Schmatzel</b>. Walk into his joint, press <b>E</b>. He was Dad\'s first client.' },
      { skip: () => !state.firstSale, say: () => `That\'s the whole trade, bro: <b>spice in</b>, your <b>Naknik mixes</b>, the <b>client pays</b>. ${W()} now. From tomorrow Schmatzel orders every market day by himself. Now say goodbye to your dad.` },
      { world: c.pos.dad, wait: () => state.step === 'russian', doing: 'Talk to Dad', say: 'Your dad wants a last word before he goes. Talk to him.' },
    ],
    'c0:russian': [
      { world: c.pos.door, wait: () => c.isInShop() || state.metRussian, doing: 'Go to the pawn shop', say: '<b>The Russian</b>, Dad\'s old friend. His pawn shop is at the east end of the street, past the van. Walk in.' },
      { world: c.pos.russian, wait: () => state.metRussian, doing: 'Talk to him', say: 'That\'s him behind the counter. Press <b>E</b>. He talks a lot. Nod.' },
      { at: '#shopclose', dim: false, wait: () => state.step === 'free', doing: 'Esc to leave', say: 'His shop. Guns only work on <b>missions</b>; in the street you have the stick. Buy something if you want, or keep your Wilders. <b>Esc</b> to leave.' },
    ],
    'tour:shooki': [
      { world: c.pos.shooki, wait: () => !tut.at('shooki'), doing: 'Talk to Shooki', say: 'You\'re armed, bro! Now the real trade. I\'m outside the warehouse, come talk to me. I brought you something.' },
    ],
    'tour:beurs': [
      { world: c.pos.desk, wait: () => c.pcReady(), doing: 'Go to the PC', say: 'My sack is on your shelves. Back to the PC, I show you the <b>Kruidenbeurs</b>: the spice market.' },
      { pc: true, at: () => c.icon('Kruidenbeurs'), wait: () => c.tab('beurs'), doing: 'Open it', say: 'There. The new icon with the chart arrow. Open the <b>Kruidenbeurs</b>. Three spices for now: what <b>Kip Shoarma</b> needs.' }, // the spice-row card went (gameplay audit G9)
      { pc: true, at: () => c.stockCell(), say: () => `<b>${c.stockKg()} kilo</b> in stock: my sack. One Naknik mixes 80 to 120 a night, so that is about <b>${Math.max(1, Math.round(c.stockKg() / 100))} night${c.stockKg() >= 150 ? 's' : ''}</b>.` },
      { pc: true, at: () => c.q('#winbody [data-recipe]'), pad: 3, skip: () => c.ordered() || (c.tab('beurs') && !c.canOrder()), wait: () => c.ordered(), doing: 'Order spice', say: 'Nothing arrives the same day, bro: an order takes <b>two days</b>. So never wait until the shelf is empty. <b>Fill up</b> buys the right mix until the truck comes, plus two nights. Look here every morning, bro: is it green, press it.' }, // he does it instead of hearing about it (2026-12-27)
      { pc: true, at: () => c.q('#winbody [data-endday]', 1), say: 'Your <b>day</b>. One plan a day: a <b>raid</b> takes the whole day, or <b>work and deliveries</b> together. Then you sleep. Lying in bed all day? Once in three days, bro. The rest you hustle.', end: () => tut.next() },
    ],
    'tour:meng': [
      { pc: true, at: () => c.icon('Mengkamer'), wait: () => c.tab('meng'), doing: 'Open it', say: 'Now the <b>Mengkamer</b>: what your Naknik mixes tonight.' },
      { pc: true, at: () => c.q('#winbody [data-pol]', 1), say: '<b>Kip Shoarma</b>, Dad\'s classic, is already picked. Quality is the average stars of what goes in. <b>Cheapest first</b> saves money, <b>best first</b> keeps picky clients happy.', end: () => tut.next() }, // folds in the 'Mixing this' card (gameplay audit G9)
    ],
    'tour:raid': [
      { at: '#pcoff', wait: () => !state.inPC, doing: 'Log off', say: 'Enough reading. Time for work. Log off.' },
      { world: () => (c.canRaid() ? c.pos.oof() : c.pos.desk()), at: () => sleepAt(), wait: () => (c.canRaid() && c.inVan && c.inVan()) || !tut.at('raid'), doing: () => (c.canRaid() ? 'Get in the van' : 'End the day'), say: () => !c.canRaid() ? SLEEP : lost() ? `${LOST()} The <b>Oofmobiel</b> is out front (<b>E</b>). Same butcher, <b>Spekbuurt</b>. We go again.` : 'The <b>Oofmobiel</b> is out front. Get in (<b>E</b>). First job: <b>Spekbuurt</b>, a butcher west along the kade, full of Lampas. Take it, and they buy your spice.' },
      { world: () => (c.canRaid() ? null : c.pos.desk()), at: () => sleepAt(), wait: () => !tut.at('raid'), doing: () => (c.canRaid() ? 'Take Spekbuurt' : 'End the day'), say: () => !c.canRaid() ? SLEEP : lost() ? 'Back <b>west</b> along the kade to <b>Spekbuurt</b> (follow the arrow). This time slow, bro: stay out of their <b>yellow cones</b>, come from <b>behind</b>, <b>E</b> for a quiet takedown. One by one.' : 'Drive <b>west</b> along the kade to <b>Spekbuurt</b> (follow the arrow). Park by the butcher, get out (<b>E</b>), kick the door in. Inside: creep up behind them, <b>E</b> is a quiet takedown.' },
    ],
    'tour:rapport': [
      { world: c.pos.desk, wait: () => c.pcReady(), doing: 'Go to the PC', say: 'Spekbuurt is yours! Respect. A market day went by while you were out. To the PC: see who paid.' },
      { pc: true, at: () => c.icon('Dagrapport'), wait: () => c.tab('rapport'), doing: 'Open it', say: 'The <b>Dagrapport</b>. Open it.' },
      { pc: true, at: () => { const f = c.q('#winbody details[data-fold="rows"]'); if (f && !f.open) f.open = true; return f || c.table('Delivered'); }, pad: 2, say: 'Every client, every day. Schmatzel paid for your Kip Shoarma. Spekbuurt orders too, from <b>tonight</b>. Miss an order and they trust you less.' }, // "Who paid, client by client" opened and ringed: folded, the ring fell on the rest rota (playtest 2026-12-14 s1 #3)
      { pc: true, say: 'Watch the <b>heat</b> bars on this page. Angry gangs start price wars, lean on clients, and take joints back. Every Wilder clients pay makes your name: that\'s your <b>rank</b>.', end: () => tut.next() },
    ],
    'tour:crew': [
      { pc: true, at: () => c.icon('Naknik'), skip: () => state.naknik > 1 || c.noHire(), wait: () => state.naknik > 1 || c.tab('hire'), doing: 'Open it', say: () => `Two clients want about <b>${c.wantKg()} kilo</b> a night now. One Naknik mixes 80 to 120. See the problem? Open the <b>Naknik Uitzendbureau</b>.` },
      { pc: true, at: '#hireBtn', skip: () => state.naknik > 1 || c.noHire(), wait: () => state.naknik > 1, doing: 'Hire a second one', say: 'Hire a <b>second Naknik</b>. High <b>Tempo</b> is more kilos, high <b>Mengen</b> is fewer mistakes.' },
      { pc: true, say: () => (state.naknik > 1 ? 'Two at the tables. More hands eat more spice, bro: keep an eye on the <b>Kruidenbeurs</b> and order in time.' : 'More clients need more <b>Naknikim</b>. No place or no Wilders for one today: hire as soon as you can.'), end: () => tut.next() },
    ],
    'tour:jobs': [
      { pc: true, at: () => c.icon('Klusbord'), wait: () => c.tab('jobs'), doing: 'Open it', say: 'Last PC thing: the <b>Klusbord</b>.' },
      { pc: true, at: () => c.q('#winbody table.list, #winbody .well', 0), say: 'New jobs every market day: <b>spoed</b> orders pay extra for blend you have, <b>deals</b> are cheap spice, <b>stash</b> jobs pay for a raid. Jobs count as work: do one and you can sleep.', end: () => tut.next() },
    ],
    'tour:joop': [
      { at: '#pcoff', wait: () => !state.inPC, doing: 'Log off', say: 'That\'s the PC, bro. Log off.' },
      { world: c.pos.joop, wait: () => !tut.at('joop'), doing: 'Visit Ome Joop', say: 'One more. <b>Ome Joop</b> sits on the bench by the canal, south of the street. He ground spice for your dad for forty years. He explains rank. Then you\'re on your own, bro.' },
    ],
  };
  const NAMES = { c0: 'Proloog', tour: 'Spice trade' }; // the story's name for it (js/verhaal.js), not "Chapter 0" (playtest 2026-12-14 s1 #7)
  function current() {
    const st = state.step; if (!st || st === 'title') return null;
    const id = st === 'talk' ? 'c0:talk' : st === 'list' ? 'c0:list' : st === 'sell' ? 'c0:sell' : st === 'bazaar' ? (!(state.bazaar && state.bazaar.visits) || (state.bazaar.pre > 3 && c.home()) ? 'c0:bazaar' : null) : st === 'hire' || st === 'batch' || st === 'dad2' ? 'c0:hire' : st === 'russian' ? 'c0:russian'
      : st === 'free' && tut.active() && tut.step() ? 'tour:' + tut.step().id : null;
    return id && S[id] ? { id, steps: S[id] } : null;
  }
  const pcHint = { world: c.pos.desk, wait: null, doing: 'Back to the PC', say: 'Back to the PC at the back, bro. Press <b>E</b> at the desk. I wait.' };
  pcHint.wait = () => false;
  // the step counter runs over the whole chapter, not one script
  const count = (id, i) => { const g = String(id).split(':')[0], ids = Object.keys(S).filter((k) => k.startsWith(g + ':')), at = ids.indexOf(id); return [ids.slice(0, at).reduce((a, k) => a + S[k].length, 0) + i + 1, ids.reduce((a, k) => a + S[k].length, 0)]; };
  return { current, pcHint, count, label: (id) => NAMES[String(id).split(':')[0]] || 'Tutorial' };
}
// tips the guide already covers: held back while it runs (they still show later, or from the Help menu)
export const GUIDE_TIPS = ['start', 'step:list', 'step:sell', 'step:hire', 'step:russian', 'step:free', 'tab:sell', 'tab:shop', 'tab:hire', 'tab:beurs', 'tab:meng', 'tab:rapport', 'tab:jobs', 'shop', 'day'];
