// Spice Master Eddy on phones and tablets: what kind of device this is, lighter graphics picked by itself,
// a camera that still shows the street when the phone is held upright, and where cards can sit without
// covering the thumb controls.
//
// Auto graphics: phones start on SIMPEL (no screen pass), tablets on ENHANCED without the 4x MSAA target.
// A small governor watches the frame rate and lowers the render resolution step by step when the device
// can't keep up (and raises it again when there's headroom). If even the lowest step is too slow and the
// player never picked a GRAPHICS mode, it drops the screen pass too. A mode picked in the pause menu wins.

const mq = (q) => { try { return matchMedia(q).matches; } catch (e) { return false; } };
const UA = (typeof navigator !== 'undefined' && navigator.userAgent) || '';
const IPAD_DESKTOP_UA = /Macintosh/.test(UA) && (navigator.maxTouchPoints || 0) > 1; // iPadOS pretends to be a Mac
// a Tesla's centre screen (controller pass): the in-car browser is Chromium on Linux, its UA has X11 and a "Tesla/<firmware>" token (older
// cars "QtCarBrowser"), and it may not report a coarse pointer. It is a big landscape touch screen on car hardware: treat it as a tablet
// (touch controls until a pad is used, no 4x MSAA target, 1024 shadows), not as a desktop PC.
export const IS_TESLA = /\bTesla\/|QtCarBrowser/.test(UA);
export const IS_TOUCH_DEVICE = (mq('(pointer: coarse)') && !mq('(pointer: fine)')) || /Android|iPhone|iPad|iPod|Mobile/i.test(UA) || IPAD_DESKTOP_UA || IS_TESLA;
const shortSide = () => Math.min(screen.width || innerWidth, screen.height || innerHeight);
export const IS_PHONE = IS_TOUCH_DEVICE && shortSide() < 600;
export const IS_TABLET = IS_TOUCH_DEVICE && !IS_PHONE;
document.documentElement.classList.toggle('dev-phone', IS_PHONE);
document.documentElement.classList.toggle('dev-tablet', IS_TABLET);
document.documentElement.classList.toggle('dev-tesla', IS_TESLA);

// ------------------------------------------------------------------ camera: portrait keeps a usable width of street
// The street camera is a fixed vertical field of view, so a phone held upright (aspect ~0.46) would see a strip
// a few metres wide. Below aspect 1 the vertical angle opens up until the horizontal view is ~80% of what a square
// screen shows.
export function fitFov(camera, base) {
  const a = camera.aspect || 1;
  let f = base;
  if (a < 1) f = Math.min(74, Math.max(base, 2 * Math.atan(Math.tan(base * 0.8 * Math.PI / 360) / a) * 180 / Math.PI));
  if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); }
}

// ------------------------------------------------------------------ cards (Shooki's guide and tips) on touch screens
// Distance from the bottom of the screen that stays clear of the left stick and the ACTIE button.
export function cardBottom() {
  if (!document.body.classList.contains('touch')) return 44;
  const W = innerWidth, H = innerHeight;
  if (H > W) return Math.round(Math.min(H * 0.33, 266)); // upright: above the stick, ACTIE and the prompt
  if (H <= 500) return 140; // phone on its side
  return 170;
}

// ------------------------------------------------------------------ auto graphics
const GFX_KEY = 'spiceMasterEddy.gfx';
export const userPickedGfx = () => { try { return !!localStorage.getItem(GFX_KEY); } catch (e) { return false; } };
export const defaultGfx = () => (IS_PHONE ? 'simple' : 'enhanced');
export const msaaSamples = () => (IS_TOUCH_DEVICE ? 0 : 4);
export const shadowSize = () => (IS_TOUCH_DEVICE ? 1024 : 2048); // (2026-12-11, playtest F2) tablets too: the fitted box (js/main.js fitShadowBox) is ~30 x 26 m at home, so 1024 is still ~3 cm a texel, and a quarter of the depth fill

// the quality ladder, one step down per 2 s under 40 fps and back up after 10 s over 57: the pixel ratio, and the sun's
// shadow (map size, redrawn every n-th frame). A shadow redraw is ~400 draw calls on the home street, about twice the scene
// pass, so its cadence is the strongest lever after resolution. Shadows are never switched off: that recompiles every lit shader.
const STEPS = [
  { pr: 1, sh: 2048, every: 2 }, // as before (perf audit A2: every other frame)
  { pr: 0.85, sh: 2048, every: 2 },
  { pr: 0.85, sh: 1024, every: 3 },
  { pr: 0.72, sh: 1024, every: 3 },
  { pr: 0.72, sh: 1024, every: 4 },
  { pr: 0.6, sh: 1024, every: 4 },
];
export function createAutoQuality(renderer, post) {
  const base = Math.min(devicePixelRatio || 1, IS_TOUCH_DEVICE ? 1.5 : 2);
  let step = 0, acc = 0, frames = 0, good = 0, last = 0, hold = 0, dropped = false, sun = null, locked = null; // locked: a step the ladder may not leave (tests: under SwiftShader every window is < 40 fps, so force() alone slides back down one window later)
  const apply = () => {
    const S = STEPS[step], pr = Math.max(0.75, base * S.pr); if (Math.abs(renderer.getPixelRatio() - pr) > 0.01) renderer.setPixelRatio(pr); // three.js resizes the drawing buffer itself
    post.ao = step < 3; // contact shadows go before the resolution gets really low (js/post.js)
    if (!sun) return;
    const sz = Math.min(shadowSize(), S.sh), sh = sun.shadow;
    if (sh.mapSize.x !== sz) { sh.mapSize.set(sz, sz); if (sh.map) { sh.map.dispose(); sh.map = null; } sh.needsUpdate = true; } // a new map of the new size, drawn this very frame (no frame without one)
  };
  apply();
  // call once per rendered frame; `busy` frames (title, loading, a paused game) don't count
  function tick(now, busy) {
    if (locked !== null) return;
    if (!last || busy || document.hidden) { last = now; acc = frames = 0; return; }
    const dt = now - last; last = now;
    if (dt > 250) { acc = frames = 0; return; } // a hitch (tab switch, level build), not the steady frame rate
    acc += dt; frames++;
    if (acc < 2000) return;
    const fps = frames * 1000 / acc; acc = frames = 0;
    if (hold > 0) { hold--; return; } // let a change settle before judging again
    if (fps < 40 && step < STEPS.length - 1) { step++; good = 0; hold = 1; apply(); return; }
    if (fps < 28 && step === STEPS.length - 1 && !dropped && post.mode !== 'simple' && !userPickedGfx()) { dropped = true; post.setAuto('simple'); hold = 1; return; }
    if (fps > 57) { if (++good >= 5 && step > 0) { step--; good = 0; hold = 1; apply(); } } else good = 0;
  }
  return { tick, attachSun: (s) => { sun = s; apply(); }, force: (n) => { step = Math.max(0, Math.min(STEPS.length - 1, n)); good = 0; hold = 1; apply(); }, /* test hook: __sme.autoQ.force(2) */ lock: (n) => { locked = n == null || n === false ? null : Math.max(0, Math.min(STEPS.length - 1, n | 0)); if (locked !== null) { step = locked; apply(); } return locked; }, /* test hook: __sme.autoQ.lock(0) holds a step (no auto drop to 'simple' either), lock(null) frees it */ get locked() { return locked; }, get shadowEvery() { return STEPS[step].every; }, get step() { return step; }, get scale() { return STEPS[step].pr; }, get pixelRatio() { return renderer.getPixelRatio(); }, base };
}

// ------------------------------------------------------------------ words: Shooki's cards name the touch buttons on a touch screen
export const isTouchUI = () => document.body.classList.contains('touch');
export function touchWords(html) {
  if (html && document.body.classList.contains('pad')) return padWords(html);
  if (!html || !isTouchUI()) return html;
  return String(html)
    .replace(/<b>WASD<\/b> \(or the arrow keys\)/g, 'your <b>left thumb</b>').replace(/<b>WASD<\/b>/g, '<b>left thumb</b>')
    .replace(/<b>Shift<\/b>/g, '<b>SPRINT</b>')
    .replace(/\b([Pp])ress <b>E<\/b>/g, (m, p) => (p === 'P' ? 'Tap' : 'tap') + ' <b>ACTIE</b>').replace(/<b>E<\/b>/g, '<b>ACTIE</b>').replace(/\(E\)/g, '(ACTIE)')
    .replace(/, or press <b>Esc<\/b>/g, '').replace(/<b>Esc<\/b>/g, '<b>✕</b>').replace(/\bEsc to\b/g, '✕ to')
    .replace(/<b>T<\/b>/g, '<b>SHMOKIA</b>').replace(/\(<b>B<\/b>\)/g, '(tap the blue <b>P</b> box)')
    .replace(/<b>mouse wheel<\/b> zoom/g, '<b>pinch</b> to zoom')
    .replace(/\bClick\b/g, 'Tap').replace(/\bclick\b/g, 'tap')
    .replace(/\b([Pp])ress E\b/g, (m, p) => (p === 'P' ? 'Tap' : 'tap') + ' ACTIE').replace(/\bE grabs\b/g, 'ACTIE grabs').replace(/ N: night vision\./g, ' NACHTZICHT: night vision.').replace(/\bPress R\b/g, 'Tap RELOAD').replace(/\(Shift\)/g, '(the SPRINT button)').replace(/\bPress I\b/g, 'Tap INV') // plain-text keys: tutorial chips, raid objectives, death tips, toasts (playtest U4); the heist banner's bare "E grabs" and "N:" too (playtest 2026-12-09, section 4)
    .replace(/ \(<b>1<\/b>\)/g, ''); // "holstered (1)": on touch SLAAN draws and the stick tucks itself away (playtest U4)
}

// ------------------------------------------------------------------ words: the same texts with the controller's buttons (js/input.js, controller pass)
export function padWords(html) {
  return String(html)
    .replace(/<b>Mouse<\/b> aims, <b>click<\/b> or <b>F<\/b> attacks/g, 'The <b>right stick</b> aims, <b>RT</b> attacks').replace(/<b>1 2 3<\/b> weapons/g, '<b>D-pad ◀ ▲ ▶</b> or <b>Y</b> weapons')
    .replace(/<b>W<\/b> gas, <b>S<\/b> brake and reverse, <b>A D<\/b> steer, <b>H<\/b> horn/g, '<b>RT</b> gas, <b>LT</b> brake and reverse, the <b>left stick</b> steers, <b>B</b> horn')
    .replace(/<b>WASD<\/b> \(or the arrow keys\)/g, 'the <b>left stick</b>').replace(/<b>WASD<\/b>/g, '<b>left stick</b>')
    .replace(/<b>Shift<\/b>/g, '<b>LB</b>').replace(/\(Shift\)/g, '(LB)')
    .replace(/<b>E<\/b>/g, '<b>A</b>').replace(/\(E\)/g, '(A)').replace(/\b([Pp])ress E\b/g, '$1ress A').replace(/\bE grabs\b/g, 'A grabs')
    .replace(/<b>Esc<\/b>/g, '<b>B</b>').replace(/\bEsc to\b/g, 'B to')
    .replace(/<b>T<\/b>/g, '<b>BACK</b>').replace(/<b>N<\/b> for night vision/g, '<b>R3</b> for night vision').replace(/ N: night vision\./g, ' R3: night vision.')
    .replace(/<b>R<\/b>/g, '<b>X</b>').replace(/\bPress R\b/g, 'Press X').replace(/<b>F<\/b>/g, '<b>RT</b>').replace(/<b>Backspace<\/b>/g, '<b>BACK</b>').replace(/\bPress I\b/g, 'Press ▼').replace(/<b>H<\/b>/g, '<b>B</b>')
    .replace(/<b>mouse wheel<\/b> zoom/g, '<b>right stick</b> zoom').replace(/\bClick <b>Next<\/b>/g, 'Press <b>Y</b> for <b>Next</b>').replace(/ \(<b>1<\/b>\)/g, ' (<b>◀</b>)')
    .replace(/\(E to /g, '(A to ').replace(/\bE on each\b/g, 'A on each').replace(/\bE to get (out|in)\b/g, 'A to get $1').replace(/\bE get out\b/g, 'A get out')
    .replace(/\bClick\b/g, 'Pick').replace(/\bclick\b/g, 'pick');
}
