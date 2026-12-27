// Spice Master Eddy: controller (Gamepad API, standard mapping, Xbox labels) and touch (phones / tablets) input.
// Modelled on Neon Vice's input: both devices are translated into the same key events the keyboard sends,
// so every screen (story, PC, shop, kluis, missions) keeps one input path. Analog movement and twin-stick aim
// go through `virt`, which main.js and mission.js read every frame.
//
// Controller: left stick move · right stick aim (missions), zoom (street), scroll (menus) · RT attack · A interact / grab / confirm · B back
//             X reload · Y switch weapon · LB / L3 sprint · RB map · D-pad menus (or weapon slots, ▼ inventory) · Start pause · Back restart (street: the Shmokia)
//             missions: LT held = grenade (right stick aims, let go throws; no grenades: reload) · LT + Y grenade type · B spare plate (or the parking app) · R3 night vision
//             driving: RT gas · LT brake / reverse · left stick steer (js/bikes.js reads them analogue) · A get out · B horn · X cruise · ▲ ▼ cruise speed · Y banana · RB camera · Back map
// Touch:      left thumb move · right thumb aim (missions; push past the ring to fire) · ACTIE · SLAAN · RELOAD · WISSEL
//             GRANAAT (hold, drag to aim, let go to throw) · ▸ grenade type · PLAAT (spare plate) · NACHTZICHT
//             SPRINT (toggle) · KAART · INV · OPNIEUW · II (pause)

export const virt = { mx: 0, mz: 0, aim: null, nade: null }; // analog movement (-1..1, screen relative) and aim angle (rotation.y) or null
let mode = 'mouse'; // last device used: 'mouse' (keyboard + mouse), 'pad' or 'touch'
import { GFX_LABEL } from './post.js';
import { IS_TESLA } from './mobile.js';
let paused = false, ctx = null, pausedAt = 0;
const listeners = [];
export const inputMode = () => mode;
export const isPaused = () => paused;
export function onInputMode(fn) { listeners.push(fn); }
function setMode(m) { if (m === mode) return; mode = m; releaseAll(); document.body.classList.toggle('touch', m === 'touch'); document.body.classList.toggle('pad', m === 'pad'); for (const fn of listeners) fn(m); }

// ------------------------------------------------------------------ button glyphs per device
const GLYPH = {
  pad: { E: 'A', F: 'RT', R: 'X', Tab: 'Y', Esc: 'B', Escape: 'B', Backspace: 'BACK', M: 'RB', I: '▼', Shift: 'LB', Enter: 'A', N: 'Y', J: 'A', '1': '◀', '2': '▲', '3': '▶', skip: 'A', G: 'LT', Q: 'LT+Y', H: 'B', V: 'R3', B: 'B', T: 'BACK', C: 'X' }, // I was START: the inventory is D-pad ▼ (controller pass)
  touch: { G: 'GRANAAT', Q: '▸', H: 'PLAAT', B: 'TIK', T: 'SHMOKIA', V: 'NACHTZICHT', E: 'ACTIE', F: 'SLAAN', R: 'RELOAD', Tab: 'WISSEL', Esc: '✕', Backspace: 'OPNIEUW', M: 'KAART', I: 'INV', Shift: 'SPRINT', Enter: 'TIK', N: 'TIK', J: 'TIK', skip: 'TIK' },
  mouse: { Esc: 'ESC', Enter: 'ENTER', skip: 'E / SPACE / CLICK' },
};
export function glyph(k) { return (GLYPH[mode] && GLYPH[mode][k]) || GLYPH.mouse[k] || k; }
const CTL = {
  pad: 'Left stick move · Right stick aim · RT attack · A grab / throw · X reload · Y switch · LT grenade · B plate · LB sprint · Back restart',
  touch: 'Left thumb move · Right thumb aim, push past the ring to fire · ACTIE grab / throw · RELOAD · WISSEL · OPNIEUW',
  mouse: 'Mouse aim · click / F attack · E grab / throw · 1 · 2 · 3 / wheel weapons · R reload · Shift sprint · I inventory · Backspace restart',
};
// all three lines, the body class shows the one for the device in hand: the raid title banner is written once, and a key or tap a moment later must not leave the wrong one up (playtest U4)
export function controlsLine() { return Object.entries(CTL).map(([m, t]) => `<span class="ctl-${m}">${t}</span>`).join(''); }
{ const st = document.createElement('style'); st.textContent = 'body.touch .ctl-mouse,body.touch .ctl-pad,body.pad .ctl-mouse,body.pad .ctl-touch,body:not(.touch):not(.pad) .ctl-touch,body:not(.touch):not(.pad) .ctl-pad{display:none}' +
  'html.dev-tesla body.pad #help,html.dev-tesla body.pad #prompt{font-size:17px}html.dev-tesla body.pad #fts .hint{font-size:17px;padding:7px 16px}html.dev-tesla body.pad #fts .hint b{min-width:22px}'; document.head.appendChild(st); } // a car screen is read from arm\'s length: bigger pad hints (controller pass)

// ------------------------------------------------------------------ synthetic keys (the same events the keyboard sends)
// again(code): one more keydown while the key stays held (gameplay audit R3). Touch and pad fire used to be press() taps, a keydown
// and a keyup every 0.12 s (pad 0.16 s): the keyup let go of the trigger at once, so an automatic never reached its hold-to-fire
// path (js/mission.js) and fired 7.7 rounds a second on touch and 6 on a pad against 12-13.7 with a mouse. Now F is held while the
// thumb (or RT) is past the ring, and again() pulls a semi-automatic's trigger at the old rate.
// key: on a pad, what a real keyboard puts in e.key (the chapter card reads e.key: 'KeyE' never closed it from a pad, controller pass); touch keeps its old events
const keyOf = (c) => (mode !== 'pad' ? c : /^Key[A-Z]$/.test(c) ? c[3].toLowerCase() : /^Digit\d$/.test(c) ? c[5] : { Space: ' ', Equal: '=', Minus: '-', ShiftLeft: 'Shift', ShiftRight: 'Shift' }[c] || c);
function again(code) { window.dispatchEvent(new KeyboardEvent('keydown', { code, key: keyOf(code), bubbles: true, cancelable: true })); }
function press(code) { const o = { code, key: keyOf(code), bubbles: true, cancelable: true }; window.dispatchEvent(new KeyboardEvent('keydown', o)); window.dispatchEvent(new KeyboardEvent('keyup', o)); }
const held = new Set();
function hold(code, on) {
  if (on === held.has(code)) return;
  if (on) held.add(code); else held.delete(code);
  window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code, key: keyOf(code), bubbles: true, cancelable: true }));
}
function releaseAll() {
  for (const c of [...held]) hold(c, false);
  virt.mx = virt.mz = 0; virt.aim = null; virt.nade = null; sprintOn = false; fireHeld = false;
  for (const s of sticks) s.reset && s.reset();
  updateTouchButtons && updateTouchButtons();
}

// ------------------------------------------------------------------ overlays (menus the D-pad navigates, the touch UI hides behind)
const $ = (id) => document.getElementById(id);
const shown = (el) => el && el.style.display !== 'none' && getComputedStyle(el).display !== 'none';
function overlay() {
  if (paused) return pauseEl;
  if (!ctx) return null;
  const st = ctx.state;
  if (st.step === 'title' && shown($('title'))) return $('title');
  const gd = $('guide'); if (shown(gd) && gd.classList.contains('ask')) return gd; // "Skip all of Shooki's lessons?": the D-pad picks Yes / Keep going (TUT-1)
  for (const id of ['ochtend', 'kroonCard', 'nieuwcard', 'ovz', 'bzov', 'nvInv', 'shop', 'pc', 'shmokia', 'ksview', 'vhcard', 'cjibPost', 't10card', 'smePlat', 'rijkaart', 'inricht']) if (shown($(id))) return $(id); // the chapter / ending card, the CJIB letters, the Top 10, the plattegrond and Inrichten had no D-pad focus: their buttons could not be reached from a pad (controller pass)
  const dl = $('dialogue'); if (shown(dl) && dl.querySelector('button')) return dl; // a choice box
  return null;
}
let focusEl = null, lastRect = null, lastRoot = null;
// Shooki's cards on a pad (TUT-1): Y is Next on his guide card, then OK on a tip; Back asks to skip the tutorial
function padY() {
  const g = $('guide'), n = shown(g) && !g.classList.contains('ask') ? g.querySelector('.g-next') : null;
  if (n && shown(n)) { n.click(); return true; }
  const t = $('shookitip'), ok = shown(t) ? t.querySelector('.st-ok') : null;
  if (ok) { ok.click(); return true; }
  return false;
}
function padSkip() { const g = $('guide'), k = shown(g) && !g.classList.contains('ask') ? g.querySelector('.g-skip') : null; if (k && shown(k)) { k.click(); return true; } return false; }
// [data-ksel]: the inventory's slots and rugzak cells, .gsR: the pawnshop's rows (divs: a pad could open both screens but pick nothing, controller pass)
const focusables = (root) => [...root.querySelectorAll('button, [data-pin], .icon, [data-t], [data-ksel], .gsR')].filter((el) => !el.disabled && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
function setFocus(el) {
  if (focusEl) focusEl.classList.remove('sme-focus');
  focusEl = el;
  if (el) { el.classList.add('sme-focus'); lastRect = el.getBoundingClientRect(); try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* old browsers */ } }
}
function ensureFocus(root) {
  if (!root || mode !== 'pad' || root === $('title')) { if (focusEl) setFocus(null); lastRoot = null; return; } // the start menu has its own highlight
  if (root !== lastRoot || (root === pauseEl && focusEl && !root.contains(focusEl))) { lastRoot = root; lastRect = null; if (focusEl && !root.contains(focusEl)) setFocus(null); } // a menu just opened: start on its default
  const list = focusables(root);
  if (focusEl && list.includes(focusEl)) return;
  if (!list.length) { setFocus(null); return; }
  const ir = focusEl && focusEl.dataset.ir && list.find((el) => el.dataset.ir === focusEl.dataset.ir); if (ir) { setFocus(ir); return; } // Inrichten redraws with a line more or less: stay on the same machine, not on the same spot
  if (lastRect && root.contains(document.elementFromPoint(lastRect.x + lastRect.width / 2, lastRect.y + lastRect.height / 2))) { // the menu re-rendered: stay where you were
    const cx = lastRect.x + lastRect.width / 2, cy = lastRect.y + lastRect.height / 2;
    let best = null, bd = 1e9; for (const el of list) { const r = el.getBoundingClientRect(), d = Math.hypot(r.x + r.width / 2 - cx, r.y + r.height / 2 - cy); if (d < bd) { bd = d; best = el; } }
    setFocus(best); return;
  }
  const skip = (el) => ['pcclose', 'shopclose'].includes(el.id) || el.classList.contains('start');
  setFocus(list.find((el) => el.dataset.t === 'cont' || el.dataset.t === 'no' || el.classList.contains('g-no') || el.dataset.p === 'resume' || el.dataset.p === 'back') || list.find((el) => !skip(el)) || list[0]);
}
// the right stick scrolls a menu: the scroll box round the focused button, else the menu's biggest one (a Dagrapport or a Krant is mostly text, no buttons to walk to)
let scrollBox = null, scrollKey = null;
function scrollMenu(root, dy, dt) {
  const k = root.id + '|' + (focusEl ? focusEl.className + focusEl.textContent.length : '');
  if (k !== scrollKey || !scrollBox || !root.contains(scrollBox)) {
    scrollKey = k; scrollBox = null; const can = (el) => el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(el).overflowY);
    for (let el = focusEl; el && el !== root.parentElement; el = el.parentElement) if (can(el)) { scrollBox = el; break; }
    if (!scrollBox) { let best = 0; for (const el of [root, ...root.querySelectorAll('div, section, ul, table')]) if (el.clientHeight > best && can(el)) { best = el.clientHeight; scrollBox = el; } }
  }
  if (scrollBox) scrollBox.scrollTop += dy * 1100 * dt;
}
function nav(dx, dy) {
  const root = overlay(); if (!root) return; const list = focusables(root); if (!list.length) return;
  if (!focusEl || !list.includes(focusEl)) { ensureFocus(root); return; }
  const r = focusEl.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
  let best = null, bs = 1e9;
  for (const el of list) {
    if (el === focusEl) continue;
    const q = el.getBoundingClientRect(), ex = q.x + q.width / 2 - cx, ey = q.y + q.height / 2 - cy;
    const along = ex * dx + ey * dy, across = Math.abs(ex * dy - ey * dx);
    if (along <= 2) continue;
    const s = along + across * 2.2; if (s < bs) { bs = s; best = el; }
  }
  if (best) { setFocus(best); beepNav(); }
}
function beepNav() { if (ctx && ctx.beep) ctx.beep(700, 0.03, 'square', 0.02); }

// ------------------------------------------------------------------ pause menu (Start / P / II)
const pauseEl = document.createElement('div'); pauseEl.id = 'smePause';
// full screen (phones lose a lot to the browser bars); iPhone Safari has no page full screen, so the button just isn't there
const fsOK = () => !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
const isFs = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
function toggleFs() {
  const d = document, el = d.documentElement;
  try { if (isFs()) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const p = (el.requestFullscreen || el.webkitRequestFullscreen).call(el, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* not allowed here */ }
}
function pauseHTML(help) {
  const m = ctx && ctx.getMission(), inM = m && m.active, canRestart = inM && (m.canRestart ? m.canRestart() : !ctx.state.spekbuurt);
  const b = (k, t, dis) => `<button data-p="${k}" ${dis ? 'disabled' : ''}>${t}</button>`;
  return `<div class="pbox"><div class="ph">PAUZE</div>${ctx && ctx.slot && !help ? `<div class="pslot">Slot ${ctx.slot()} · ${inM ? 'saves when the mission ends' : 'saves by itself'}</div>` : ''}${help ? `<div class="pcontrols">${controlsTable()}</div>${b('back', 'TERUG')}` :
    `${b('resume', 'VERDER')}${b('inv', 'INVENTARIS')}${b('map', 'KAART', inM)}${b('music', 'MUZIEK AAN / UIT')}${ctx && ctx.gfx ? b('gfx', 'GRAPHICS: ' + GFX_LABEL[ctx.gfx.mode]) : ''}${ctx && ctx.fonts ? b('fonts', 'LETTERTYPE: ' + (ctx.fonts.mode === 'aero' ? 'AERO' : 'KLASSIEK')) : ''}${inM ? b('restart', 'MISSIE OPNIEUW', !canRestart) : ''}${b('help', 'BESTURING')}${fsOK() ? b('fs', isFs() ? 'VOLLEDIG SCHERM UIT' : 'VOLLEDIG SCHERM') : ''}${ctx && ctx.toTitle ? b('title', 'OPSLAAN & HOOFDMENU', inM) : ''}`}</div>`;
}
export function controlsTable() {
  const rows = [['Move', 'WASD', 'Left stick', 'Left thumb'], ['Aim (missions)', 'Mouse', 'Right stick', 'Right thumb'], ['Attack / execute', 'Click / F', 'RT', 'SLAAN / push right thumb'],
    ['Interact / grab / throw', 'E', 'A', 'ACTIE'], ['Reload', 'R', 'X / LT', 'RELOAD'], ['Switch weapon', 'Wheel / Tab / 1-3', 'Y', 'WISSEL'], ['Sprint', 'Shift', 'LB / L3', 'SPRINT'],
    ['Map', 'M', 'RB (driving: Back)', 'KAART'], ['Inventory', 'I', '—', 'INV'], ['Back / close', 'Esc', 'B', '✕'], ['Grenade (hold, let go)', 'G · Q type', '—', 'GRANAAT (drag to aim) · ▸'], ['Spare plate', 'H', '—', 'PLAAT'], ['Phone', 'T', '—', 'SHMOKIA'], ['Restart mission', 'Backspace', 'Back', 'OPNIEUW'], ['Pause', 'P', 'Start', 'II']];
  return `<table><tr><th></th><th>Keyboard</th><th>Controller</th><th>Touch</th></tr>${rows.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th>${c}</th>`)).join('')}</tr>`).join('')}</table>`;
}
function canPause() { return ctx && ctx.state.step !== 'title' && !ctx.state.inDialogue && !overlay() && !(ctx.getMission() && ctx.getMission().arriving && ctx.getMission().arriving()); } // a raid's intro owns Esc (its OVERSLAAN skip), not the pause menu
export function setPaused(on) {
  if (on && !canPause()) return; if (!on && !paused) return;
  paused = on; pausedAt = performance.now(); releaseAll();
  pauseEl.innerHTML = on ? pauseHTML(false) : ''; pauseEl.style.display = on ? 'flex' : 'none';
  if (ctx && ctx.beep) ctx.beep(on ? 330 : 520, 0.06, 'triangle', 0.04);
}
pauseEl.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-p]'); if (!b || b.disabled || performance.now() - pausedAt < 400) return; // the tap that opened it
  const k = b.dataset.p;
  if (k === 'title') { if (!ctx.toTitle()) { b.textContent = 'OPSLAAN LUKT NU NIET'; b.disabled = true; } return; }
  if (k === 'help') { pauseEl.innerHTML = pauseHTML(true); return; }
  if (k === 'back') { pauseEl.innerHTML = pauseHTML(false); return; }
  if (k === 'gfx') { ctx.gfx.cycle(); pauseEl.innerHTML = pauseHTML(false); return; }
  if (k === 'fonts') { ctx.fonts.cycle(); pauseEl.innerHTML = pauseHTML(false); return; }
  if (k === 'fs') { toggleFs(); setTimeout(() => { if (paused) pauseEl.innerHTML = pauseHTML(false); }, 350); return; }
  setPaused(false);
  if (k === 'inv') press('KeyI'); else if (k === 'map') press('KeyM'); else if (k === 'music') press('KeyN'); else if (k === 'restart') press('Backspace');
});

// keyboard: P pauses, Esc pauses when nothing is open; while paused every key stops here (capture phase, registered first)
addEventListener('keydown', (e) => {
  if (e.isTrusted && mode !== 'mouse') setMode('mouse');
  if (!ctx) return;
  if (paused) {
    e.stopImmediatePropagation(); e.preventDefault();
    if (['Escape', 'KeyP'].includes(e.code)) setPaused(false);
    return;
  }
  if (e.code === 'KeyP' && canPause()) { e.stopImmediatePropagation(); setPaused(true); return; }
  if (e.code === 'Escape' && e.isTrusted && canPause() && !shown($('inrichten')) && !(ctx.getMission() && (ctx.getMission().invOpen() || (ctx.getMission().siegeDown && ctx.getMission().siegeDown())))) { e.stopImmediatePropagation(); setPaused(true); } // a lost siege's death screen owns Esc: give up the warehouse (playtest 2026-12-10 B4)
}, true);

// ------------------------------------------------------------------ gamepad
const PAD = { b: [], pb: [], lx: 0, ly: 0, rx: 0, ry: 0, navArm: true, navT: 0, rep: {}, fireT: 0, zoomT: 0 };
const DEAD = 0.22;
function dz(x, y) { const m = Math.hypot(x, y); if (m < DEAD) return [0, 0, 0]; const k = Math.min(1, (m - DEAD) / (1 - DEAD)) / m; return [x * k, y * k, Math.min(1, (m - DEAD) / (1 - DEAD))]; }
let padIdx = -1;
addEventListener('gamepadconnected', (e) => { padIdx = e.gamepad.index; if (ctx && ctx.toast) ctx.toast('CONTROLLER VERBONDEN', 'Left stick move · A interact · Start pause', 2.2); });
addEventListener('gamepaddisconnected', (e) => { if (e.gamepad.index === padIdx) padIdx = -1; if (mode === 'pad') releaseAll(); });
function getPad() {
  let gps = []; try { gps = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) { return null; }
  if (padIdx >= 0 && gps[padIdx] && gps[padIdx].connected) return gps[padIdx];
  for (const g of gps) if (g && g.connected) { padIdx = g.index; return g; }
  return null;
}
function pollPad(dt) {
  PAD.n = (PAD.n || 0) + 1; // polls, for the driver's pad: taps (a tap lasts until the game has read it twice)
  const gp = getPad(); if (!gp) { if (mode === 'pad' && held.size) releaseAll(); return; }
  const bt = (i) => { const b = gp.buttons[i]; return !!b && (b.pressed || b.value > 0.5); };
  PAD.pb = PAD.b; PAD.b = gp.buttons.map((_, i) => bt(i));
  const [lx, ly, lm] = dz(gp.axes[0] || 0, gp.axes[1] || 0), [rx, ry, rm] = dz(gp.axes[2] || 0, gp.axes[3] || 0);
  const edge = (i) => PAD.b[i] && !PAD.pb[i];
  if (PAD.lock) { if (lm || rm || PAD.b.some(Boolean)) return; PAD.lock = false; }
  if (lm > 0.3 || rm > 0.3 || PAD.b.some((v, i) => v && !PAD.pb[i])) setMode('pad');
  if (mode !== 'pad') return;
  const ov = overlay(), st = ctx.state, m = ctx.getMission();
  ensureFocus(ov);
  // menus: D-pad / left stick move the focus (re-armed by returning to neutral, then auto-repeat), A clicks, B goes back
  const dir = PAD.b[12] ? [0, -1] : PAD.b[13] ? [0, 1] : PAD.b[14] ? [-1, 0] : PAD.b[15] ? [1, 0] : lm > 0.55 && !(ov && ov.id === 'inricht') ? (Math.abs(lx) > Math.abs(ly) ? [Math.sign(lx), 0] : [0, Math.sign(ly)]) : null;
  if (ov && ov === $('title')) {
    virt.mx = virt.mz = 0; if (focusEl) setFocus(null);
    const vd = dir && dir[1] !== 0 ? dir[1] : 0;
    if (!vd) { PAD.navArm = true; PAD.navT = 0; }
    else if (PAD.navArm) { press(vd < 0 ? 'ArrowUp' : 'ArrowDown'); PAD.navArm = false; PAD.navT = 0.42; }
    else if ((PAD.navT -= dt) <= 0) { press(vd < 0 ? 'ArrowUp' : 'ArrowDown'); PAD.navT = 0.15; }
    if (edge(0)) press('Enter'); if (edge(1)) press('Escape'); if (edge(3)) press('KeyN');
    return;
  }
  if (ov) {
    virt.mx = virt.mz = 0; virt.aim = null; hold('ShiftLeft', false); fireHeld = false;
    if (ov.id === 'inricht') { const I = ctx.inricht && ctx.inricht(), k = edge(0) ? 'a' : edge(1) ? 'b' : null; if (I && I.pad(lx, ly, dt, k, focusEl && focusEl.dataset.ir) && (k || lx || ly || I.lifted)) return; } // Inrichten: the D-pad picks a machine, the left stick carries it, A puts it down, B puts it back (js/inrichten.js pad)
    if (!dir) { PAD.navArm = true; PAD.navT = 0; }
    else if (PAD.navArm) { nav(dir[0], dir[1]); PAD.navArm = false; PAD.navT = 0.42; }
    else if ((PAD.navT -= dt) <= 0) { nav(dir[0], dir[1]); PAD.navT = 0.13; }
    if (edge(0)) { if (focusEl) focusEl.click(); else press('Enter'); }
    if (edge(1)) press('Escape');
    if (edge(9) && paused) setPaused(false);
    if (edge(2) || edge(3)) { if (st.step === 'title') press('KeyN'); else if (edge(3)) padY(); } // X / Y on the title: New Game; Y elsewhere: Shooki's Next (a PC lesson)
    if (edge(8)) padSkip();
    if (ry) scrollMenu(ov, ry, dt);
    return;
  }
  // in the world
  virt.mx = lx; virt.mz = ly;
  const inM = !!(m && m.active), ride = document.body.classList.contains('riding'), lt = PAD.b[6];
  if (ride) { // at the wheel or on the bike: RT / LT / the left stick are js/bikes.js's analogue pedals and wheel; the buttons are the drive's keys
    virt.aim = null; hold('KeyF', false); hold('ShiftLeft', PAD.b[4] || PAD.b[10]); // LB: stand on the pedals (the bike)
    if (edge(0)) press('KeyE'); if (st.inDialogue) return;
    if (edge(1)) press('KeyH'); if (edge(2)) press('KeyC'); if (edge(3)) press('KeyB'); if (edge(5)) press('KeyV'); if (edge(8) && document.body.classList.contains('ritting')) press('KeyM'); // horn · cruise · banana · camera · Back: the road map (js/rijkaart.js)
    if (edge(12)) press('Equal'); if (edge(13)) press('Minus'); // cruise speed +5 / -5
    if (edge(9)) setPaused(true);
    return;
  }
  virt.aim = rm > 0.35 ? Math.atan2(rx, ry) : null;
  hold('ShiftLeft', PAD.b[4] || PAD.b[10]);
  if (edge(0)) press('KeyE');
  if (st.inDialogue) { hold('KeyF', false); hold('KeyG', false); return; }
  const rt = PAD.b[7];
  hold('KeyF', !!rt); // RT held: an automatic fires at its own rate (gameplay audit R3)
  if (rt && !PAD.pb[7]) PAD.fireT = 0.3; else if (rt && (PAD.fireT -= dt) <= 0) { again('KeyF'); PAD.fireT = 0.16; } // a semi-automatic: another pull, as before
  const tk = inM && m.touchKit, live = inM && !(m.frozen && m.frozen());
  if (live && tk && (tk.nades || held.has('KeyG'))) { // a mission with grenades: LT held is G, the right stick aims the throw like the touch drag (1.5-9 m), let go throws; Y while it is held picks the type
    if (lt && !PAD.pb[6]) virt.nade = null;
    hold('KeyG', !!lt); virt.nade = lt && rm > 0.2 ? { a: Math.atan2(rx, ry), m: rm } : null;
    if (lt && edge(3)) press('KeyQ');
  } else { hold('KeyG', false); if (edge(6)) press('KeyR'); }
  if (edge(2)) press('KeyR');
  if (edge(3) && !(lt && held.has('KeyG')) && !padY()) press('Tab');
  if (edge(5)) press('KeyM');
  if (edge(8) && (inM || !padSkip())) press(inM ? 'Backspace' : 'KeyT'); // Back: a mission's restart; on the street the Shmokia
  if (edge(9)) setPaused(true);
  if (edge(1)) press(live && tk && tk.park ? 'KeyB' : live && tk && tk.plate ? 'KeyH' : !inM && ctx.parkAsk && ctx.parkAsk() ? 'KeyB' : 'Escape'); // B: the parking app while the meter runs (on the street too, js/parkeren.js), else a spare plate, else back
  if (edge(11) && inM) press('KeyV'); // R3: night vision
  if (inM && ctx.getMission().kraak && ctx.getMission().kraak.on) { if (edge(14)) press('KeyZ'); if (edge(15)) press('KeyX'); if (edge(12)) press('Digit2'); if (edge(13)) press('KeyI'); return; } // De Grote Kraak: ◀ and ▶ call the two Naknikim (Y still switches weapon)
  if (edge(14)) press('Digit1'); if (edge(12)) press('Digit2'); if (edge(15)) press('Digit3'); if (edge(13)) press('KeyI');
  if (!inM && Math.abs(ry) > 0.5 && rm > 0.5 && Math.abs(ry) > Math.abs(rx)) { if ((PAD.zoomT -= dt) <= 0) { PAD.zoomT = 0.18; dispatchEvent(new WheelEvent('wheel', { deltaY: ry > 0 ? 100 : -100 })); } } else PAD.zoomT = 0; // the street: the right stick zooms (the mouse wheel's steps)
}

// ------------------------------------------------------------------ touch
let lastTouch = 0, sprintOn = false, fireHeld = false, fireT = 0, fireT0 = false;
const sticks = [];
const ui = document.createElement('div'); ui.id = 'touchUI';
ui.innerHTML = `
  <div class="tzone" id="tzL"><div class="tbase"><div class="tknob"></div></div></div>
  <div class="tzone" id="tzR"><div class="tbase ring"><div class="tknob"></div></div></div>
  <div class="tb big" id="tbE" data-k="KeyE">ACTIE</div>
  <div class="tb big" id="tbF" data-k="KeyF">SLAAN</div>
  <div class="tb" id="tbR" data-k="KeyR">RELOAD</div>
  <div class="tb" id="tbW" data-k="Tab">WISSEL</div>
  <div class="tb" id="tbN" data-k="KeyV">NACHT<br>ZICHT</div>
  <div class="tb" id="tbG" data-k="nade">GRANAAT<small></small></div>
  <div class="tb" id="tbQ" data-k="KeyQ">&#9656;</div>
  <div class="tb" id="tbH" data-k="KeyH">PLAAT</div>
  <div class="tpills"><div class="tp" data-k="pause">II</div><div class="tp tpovz" data-k="Tab">OVERZICHT</div><div class="tp" data-k="KeyM">KAART</div><div class="tp" data-k="KeyI">INV</div><div class="tp" id="tpRestart" data-k="Backspace">OPNIEUW</div><div class="tp" id="tbS" data-k="sprint">SPRINT</div></div>`;
function makeStick(zone, onMove, onEnd) {
  const base = zone.querySelector('.tbase'), knob = zone.querySelector('.tknob'), R = 56;
  const s = { id: null, ox: 0, oy: 0, x0: 0, y0: 0, t0: 0, moved: 0 };
  s.reset = () => { s.id = null; base.classList.remove('on'); base.style.left = base.style.top = ''; knob.style.transform = ''; onEnd(s, true); };
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault(); if (s.id !== null) return; s.id = e.pointerId; try { zone.setPointerCapture(e.pointerId); } catch (_) { /* fine */ }
    const r = zone.getBoundingClientRect(); s.ox = e.clientX; s.oy = e.clientY; s.x0 = e.clientX; s.y0 = e.clientY; s.t0 = performance.now(); s.moved = 0;
    base.classList.add('on'); base.style.left = (e.clientX - r.left) + 'px'; base.style.top = (e.clientY - r.top) + 'px'; onMove(s, 0, 0, 0);
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== s.id) return; e.preventDefault();
    let dx = e.clientX - s.ox, dy = e.clientY - s.oy; const d = Math.hypot(dx, dy); s.moved = Math.max(s.moved, Math.hypot(e.clientX - s.x0, e.clientY - s.y0));
    if (d > R) { dx = dx / d * R; dy = dy / d * R; }
    knob.style.transform = `translate(${dx}px,${dy}px)`; onMove(s, dx / R, dy / R, Math.min(1, d / R));
  });
  const end = (e) => { if (e.pointerId !== s.id) return; const tap = s.moved < 12 && performance.now() - s.t0 < 300; const at = [e.clientX, e.clientY]; s.reset(); if (tap) onEnd(s, false, at); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  sticks.push(s); return s;
}
let updateTouchButtons = null;
function setupTouch() {
  document.body.appendChild(ui);
  makeStick($('tzL'), (s, x, y, m) => { const k = m < 0.12 ? 0 : Math.min(1, 0.3 + m) / m; virt.mx = x * k; virt.mz = y * k; }, (s, cancel, at) => { // analog stick: a short push walks, past ~70% it's a full jog
    virt.mx = virt.mz = 0;
    if (at && ctx && !(ctx.getMission() && ctx.getMission().active)) { // a quick tap on the street: same as clicking that spot
      const c = ctx.canvas; c.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: at[0], clientY: at[1], pointerType: 'mouse', button: 0, isPrimary: true }));
    }
  });
  makeStick($('tzR'), (s, x, y, m) => { virt.aim = m > 0.2 ? Math.atan2(x, y) : virt.aim; fireHeld = m > 0.7; $('tzR').classList.toggle('fire', fireHeld); }, () => { virt.aim = null; fireHeld = false; $('tzR').classList.remove('fire'); });
  ui.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-k]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    const k = b.dataset.k; b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 140);
    if (k === 'nade') { virt.nade = null; hold('KeyG', true); const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, R = 110;
      const mv = (ev) => { if (ev.pointerId !== id) return; const dx = ev.clientX - x0, dy = ev.clientY - y0, d = Math.hypot(dx, dy); virt.nade = d > 14 ? { a: Math.atan2(dx, dy), m: Math.min(1, d / R) } : null; }; // drag off the button to aim the throw: direction like the aim stick, distance with the drag (gameplay audit R11)
      const up = (ev) => { if (ev.pointerId !== id) return; if (ev.type === 'pointercancel') virt.nade = null; hold('KeyG', false); virt.nade = null; removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); };
      addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true); } // held like G: let go to throw where you aim
    else if (k === 'pause') setPaused(true);
    else if (k === 'sprint') { sprintOn = !sprintOn; hold('ShiftLeft', sprintOn); updateTouchButtons(); }
    else press(k);
  });
  ui.addEventListener('contextmenu', (e) => e.preventDefault());
  ui.addEventListener('touchstart', (e) => { if (e.target.closest('[data-k], .tzone')) e.preventDefault(); }, { passive: false }); // no emulated click after a button tap
  updateTouchButtons = () => { $('tbS').classList.toggle('active', sprintOn); };
  // two fingers on the street: pinch to zoom (the same steps as the mouse wheel)
  const fingers = new Map(); let pd = 0;
  const spread = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  const pinchOK = () => mode === 'touch' && ui.style.display === 'block' && ui.classList.contains('street');
  addEventListener('pointerdown', (e) => { if (e.pointerType !== 'touch') return; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size === 2) pd = spread(); }, true);
  addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size !== 2 || !pinchOK() || !pd) return;
    const d = spread(); if (Math.abs(d / pd - 1) < 0.12) return;
    dispatchEvent(new WheelEvent('wheel', { deltaY: d > pd ? -100 : 100 })); pd = d;
    for (const st of sticks) if (st.id !== null) st.reset(); // a pinch, not a walk
  }, true);
  const lift = (e) => { fingers.delete(e.pointerId); if (fingers.size < 2) pd = 0; };
  addEventListener('pointerup', lift, true); addEventListener('pointercancel', lift, true);
}
addEventListener('touchstart', () => { lastTouch = performance.now(); setMode('touch'); }, { passive: true, capture: true });
for (const ev of ['touchmove', 'touchend', 'touchcancel']) addEventListener(ev, () => { lastTouch = performance.now(); }, { passive: true, capture: true });
for (const ev of ['mousemove', 'mousedown', 'wheel']) addEventListener(ev, (e) => {
  if (!e.isTrusted || performance.now() - lastTouch < 900 || (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents)) return; // the browser's emulated mouse events after a tap
  if (ev === 'mousemove' && Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0) < 3) return;
  if (mode !== 'mouse') setMode('mouse');
}, { passive: true, capture: true });
document.addEventListener('gesturestart', (e) => e.preventDefault()); // iOS pinch zoom
const lostFocus = () => { releaseAll(); PAD.lock = true; }; // the controller re-arms only after everything is back to neutral
addEventListener('blur', lostFocus);
document.addEventListener('visibilitychange', () => { if (document.hidden) lostFocus(); });
const refit = () => setTimeout(() => dispatchEvent(new Event('resize')), 120);
addEventListener('orientationchange', refit);
if (window.visualViewport) visualViewport.addEventListener('resize', refit);

function updateTouchUI(dt) {
  const m = ctx.getMission(), st = ctx.state;
  document.body.classList.toggle('in-mission', !!(m && m.active)); // the street-only touch buttons (SHMOKIA) step aside
  const on = mode === 'touch' && st.step !== 'title' && !overlay() && !st.inDialogue && !paused && !(m && m.active && m.arriving && m.arriving()); // not during a raid's dossier / drive-in: OPNIEUW there dropped Eddy in early, and a tap skips anyway (playtest U6)
  ui.style.display = on ? 'block' : 'none';
  const inM = !!(m && m.active);
  stackLeft(inM); // also while the sticks are hidden (GET READY, a results screen, a dialogue): the objective and hearts panels sat on each other there (playtest 2026-12-11 R6)
  if (!on) { if (mode === 'touch' && (fireHeld || virt.mx || virt.mz || sprintOn)) releaseAll(); return; } // only the touch sticks are released here
  ui.classList.toggle('mission', inM); ui.classList.toggle('street', !inM);
  const tk = inM && m.touchKit; // grenades and spare plates: their buttons only show when there's something to use
  ui.classList.toggle('nades', !!(tk && tk.nades)); ui.classList.toggle('ntypes', !!(tk && tk.types > 1)); ui.classList.toggle('plate', !!(tk && tk.plate));
  if (tk && tk.nades) { const sm = $('tbG').querySelector('small'), t = `${tk.nade} ×${tk.nades}`; if (sm.textContent !== t) sm.textContent = t; }
  ui.classList.toggle('armed', st.kit.includes('maboota'));
  ui.classList.toggle('nvok', inM && !!m.nvOK); // a Nachtklus with night-vision goggles: a NACHTZICHT button
  layoutMission(inM);
  $('tpRestart').style.display = inM && (m.canRestart ? m.canRestart() : !st.spekbuurt) ? '' : 'none';
  hold('KeyF', fireHeld && inM); // held: an automatic fires at its own rate
  if (fireHeld && inM) { if ((fireT -= dt) <= 0) { if (fireT0) again('KeyF'); fireT0 = true; fireT = 0.12; } } else { fireT = 0; fireT0 = false; } // the first pull is the hold's own keydown
}

// touch screens on a mission: the objective, the health / weapon panel and the parking box share the top-left corner,
// so they stack under each other (the objective can be one line or four). The Nachtklus strip (alarm, bag) goes in a
// row of its own under the area name and the money, and the score box and the floor plan stack down the right side,
// so nothing piles up on an upright phone (2026-11-28 phone pass).
let stackT = 0, stacked = false, stackNow = false, stackRO = null;
const STK = ['objective', 'nvHud', 'nvPark', 'nvHeist', 'nvScore', 'nvMap'];
function stackLeft(inM) {
  const els = STK.map($).filter(Boolean), map = $('nvMap');
  const ban = $('nvBanner'), boss = $('nvBoss'), reset = () => { for (const el of els) el.style.top = ''; if (ban) ban.style.removeProperty('top'); if (boss) boss.style.top = ''; if (map) map.style.left = map.style.right = map.style.transformOrigin = ''; document.body.classList.remove('in-heist'); };
  if (!inM || mode !== 'touch') { if (stacked) { reset(); stacked = false; } return; }
  if (!stackRO && window.ResizeObserver) { stackRO = new ResizeObserver(() => { stackNow = true; }); for (const id of ['objective', 'nvHud', 'nvPark', 'nvBoss']) if ($(id)) stackRO.observe($(id)); } // a panel that grows (a weapon change opens the hearts strip) restacks at once: the boss bar sat on it until the next pass (R6)
  const now = performance.now(); if (!stackNow && now < stackT) return; stackT = now + 100; stackNow = false; stacked = true; // ten times a second is plenty (wall time: six frames was 3 s at a slow frame rate)
  const vis = (el) => el && shown(el) && el.style.opacity !== '0';
  const bot = (el) => (vis(el) ? el.getBoundingClientRect().bottom : 0);
  const put = (el, y) => { const t = Math.round(y) + 'px'; if (el.style.top !== t) el.style.top = t; };
  const land = innerWidth > innerHeight && innerHeight <= 500; // a phone on its side: the mission buttons take the right side's middle
  const tab = innerWidth > 820 && innerHeight > 500; // a tablet: the Nachtklus strip stays a slim block at the top centre, clear of both columns (playtest 2026-12-10 U1)
  let y0 = Math.max(bot($('area')), bot($('money')), 8) + 6;
  const yNight = Math.max(y0, bot($('income')) + 4, bot($('kit')) + 4); // the night-job strip also clears the line and kit under the money (playtest 2026-11-28)
  const hs = $('nvHeist'), heist = vis(hs);
  document.body.classList.toggle('in-heist', heist);
  if (heist) { if (land) put(hs, 8); else if (tab) put(hs, 14); else { put(hs, yNight); y0 = hs.getBoundingClientRect().bottom + 6; } }
  if (map) { const l = land ? 'calc(12px + env(safe-area-inset-left))' : ''; if (map.style.left !== l) { map.style.left = l; map.style.right = land ? 'auto' : ''; map.style.transformOrigin = land ? 'left top' : ''; } }
  let y = y0;
  for (const id of land ? ['objective', 'nvHud', 'nvPark', 'nvMap'] : ['objective', 'nvHud', 'nvPark']) { const el = $(id); if (!vis(el)) continue; put(el, y); y = el.getBoundingClientRect().bottom + 8; }
  if (tab && vis(boss)) { const b = boss.getBoundingClientRect(), yL = Math.max(0, ...['objective', 'nvHud', 'nvPark'].map($).filter((el) => vis(el) && el.getBoundingClientRect().right > b.left).map((el) => el.getBoundingClientRect().bottom)); put(boss, Math.min(Math.max(36, yL + 6, heist ? bot(hs) + 6 : 0), innerHeight * 0.35)); y = Math.max(y, boss.getBoundingClientRect().bottom + 4); } // the boss bar under the hearts strip, not on it (playtest 2026-12-10 U3), and under the Nachtklus strip (ALARM! · BAG 3/3, playtest 2026-12-12 R4); the banner goes under both
  if (ban && !land) { const t = Math.round(Math.max(innerHeight * 0.13, Math.min(y + 4, innerHeight * 0.4))) + 'px'; if (ban.style.top !== t) ban.style.setProperty('top', t, 'important'); } // raid banners (level title, BINNEN, IS YOURS) go under the top-left stack, not over it (playtest U2)
  y = Math.max(y0, bot($('kit')) + 4);
  for (const id of land ? ['nvScore'] : ['nvScore', 'nvMap']) { const el = $(id); if (!vis(el)) continue; put(el, y); y = el.getBoundingClientRect().bottom + 8; }
}
// mission buttons: one row from the right edge, just above the thumb zones, wrapping upward only when the row would
// cross into the left half (the night-vision, grenade and plate buttons come and go, so CSS alone can't place them)
let lastLay = '';
function layoutMission(inM) {
  const ids = ['tbE', 'tbR', 'tbW', 'tbN', 'tbG', 'tbQ', 'tbH', 'krCalls']; // krCalls: the two Naknikim of De Grote Kraak (js/kraakpost.js)
  const els = ids.map($).filter((el) => el && inM && getComputedStyle(el).display !== 'none');
  const key = inM ? els.map((el) => el.id).join() + innerWidth + 'x' + innerHeight : '';
  if (key === lastLay) return; lastLay = key;
  for (const id of ids) { const el = $(id); if (el) el.style.right = el.style.bottom = ''; }
  if (!inM) return;
  const W = innerWidth, H = innerHeight, gap = 8, maxW = W * (W > H ? 0.6 : 0.96);
  let x = 14, y = H > W ? Math.min(H * 0.58 + 8, 200) : H <= 500 ? Math.round(H * 0.5) : H * 0.58 + 8, rowH = 0; // upright: just above the aim stick's resting spot, in thumb reach (2026-11-28)
  for (const el of els) {
    const w = el.offsetWidth, h = el.offsetHeight;
    if (x + w > maxW && x > 14) { x = 14; y += rowH + gap; rowH = 0; }
    el.style.right = `calc(${x}px + env(safe-area-inset-right))`; el.style.bottom = `calc(${Math.round(y)}px + env(safe-area-inset-bottom))`;
    x += w + gap; rowH = Math.max(rowH, h);
  }
}

// ------------------------------------------------------------------ boot
export function initInput(c) {
  ctx = c;
  document.body.appendChild(pauseEl); pauseEl.style.display = 'none';
  setupTouch();
  if ((matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches) || IS_TESLA) setMode('touch'); // a Tesla screen may report a fine pointer: start on touch, the first pad button switches (controller pass)
  let last = performance.now();
  const loop = (t) => { const dt = Math.min(0.05, (t - last) / 1000); last = t; try { pollPad(dt); updateTouchUI(dt); if (mode !== 'pad' && focusEl) setFocus(null); } catch (e) { console.error(e); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
export const _test = { press, hold, overlay, nav, get focus() { return focusEl; }, setMode, PAD, virt };
window.__smeInput = _test;
