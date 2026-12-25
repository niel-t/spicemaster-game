#!/usr/bin/env node
// Driver for Spice Master Eddy (browser-game/): serves the game, boots it in headless Chromium (Playwright),
// loads a save (or a fresh game past the tutorial) and runs steps. Run from the repo root:
//   node .claude/skills/run-spicemaster-game/driver.mjs [options] [step ...]
// Options: --tablet (OnePlus Pad 3, 1203x860 touch) | --tesla (1920x1200 touch, Tesla UA) | --phone | --phonep (portrait 412x800) | default PC 1280x800; --hd (deviceScaleFactor 2, for screenshots a person sees);
//          --save <file|fresh|tutorial|none> (default browser-game/dev/saves/current-v2.json; tutorial = a new game at Chapter 0, nothing skipped); --out <dir> (default /tmp/sme-shots); --port <n>;
//          --q <0-5> (lock the auto-quality step: S.autoQ.lock, else SwiftShader's low fps walks it down to 5 and post to 'simple').
// Steps (in order): state · shot:NAME · wait:MS · gwait:SEC (game seconds) · key:CODE[:HOLDMS] · eval:JS (S = window.__sme) · ready · day[:N] ·
//          raid:LEVEL · heist:ID[,KIND][,real] · siege[:FACTION[,BARRICADE[,TRAP]]] · remix:ID[,MOD] · raidstate · arm:ID · stick:L|R,DX,DY[,MS] · exit ·
//          pc[:TAB[,desk]] · closepc · cards[:go] · story · talk · tap:X,Y · drive:gas|rev,MS|SECg[,STEER] · steer:K,MS|SECg · goto:X,Z[,VMAX[,SEC[,R]]] · nav[:SEC[,VMAX]] ·
//          tp:X,Z[,H] · road:KEY[,S[,D]] · giveup · perf[:SEC] · heap · weather:ID · quality:N|auto · snapshot:FILE · pad:SPEC[,MS|SECg] (a scripted standard gamepad) · repl (more steps from stdin, one per line; for tmux).
// Page errors print live as "ERROR ..." lines and again at the end; exit code 1 if the page threw (pageerror or console.error).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import readline from 'node:readline';
import net from 'node:net';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require(require.resolve('playwright', { paths: [process.cwd(), '/usr/lib/node_modules', '/usr/local/lib/node_modules'] }))); }

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '../../..'), GAME = resolve(ROOT, 'browser-game');
const argv = process.argv.slice(2), opt = { save: resolve(GAME, 'dev/saves/current-v2.json'), out: '/tmp/sme-shots', port: 0, view: 'pc', hd: false }, steps = [];
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--tablet') opt.view = 'tablet'; else if (a === '--tesla') opt.view = 'tesla'; else if (a === '--phone') opt.view = 'phone'; else if (a === '--phonep') opt.view = 'phonep'; else if (a === '--hd') opt.hd = true;
  else if (a === '--save') opt.save = argv[++i]; else if (a === '--out') opt.out = argv[++i]; else if (a === '--port') opt.port = +argv[++i]; else if (a === '--q') opt.q = +argv[++i];
  else steps.push(a);
}
if (!steps.length) steps.push('state', 'shot:home');
mkdirSync(opt.out, { recursive: true });

const port = opt.port || 9100 + Math.floor(Math.random() * 800);
const srv = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', GAME], { stdio: 'ignore' });
const errs = [];
const err = (m) => { errs.push(m); console.log('ERROR', m); }; // live, so a repl user sees which step threw
const log = (...a) => console.log(...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const VIEWS = {
  pc: { viewport: { width: 1280, height: 800 } },
  // the game treats Android without "Mobile" as a tablet: touch UI on, tablet layout (not the phone one)
  tablet: { viewport: { width: 1203, height: 860 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; OPD2403) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' },
  // a Tesla's centre screen (Model 3/Y, 1920x1200 landscape, touch), the in-car Chromium's UA shape (X11 Linux + a Tesla/ firmware token)
  tesla: { viewport: { width: 1920, height: 1200 }, hasTouch: true, userAgent: 'Mozilla/5.0 (X11; GNU/Linux) AppleWebKit/537.36 (KHTML, like Gecko) Chromium/136.0.7103.92 Chrome/136.0.7103.92 Safari/537.36 Tesla/2025.20.6-a2d1f5a9c6' },
  phone: { viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' },
  // the same phone held upright (Tristan plays portrait in Chrome on Android: a 1080x2410 screen at ~2.6 dpr, minus the browser bars)
  phonep: { viewport: { width: 412, height: 800 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' },
};

async function waitFor(p, fn, ms = 120000, arg) { await p.waitForFunction(fn, arg, { timeout: ms, polling: 250 }); }
async function touchAt(p, x, y) { const c = await p.context().newCDPSession(p); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] }); await sleep(80); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(400); await c.detach(); }
// the game shows the controls of the last device used (input.js setMode): our key presses flip a touch view to keyboard, so tap the left edge (the move stick: harmless) to flip it back
const toTouch = (p) => (opt.view === 'pc' ? null : touchAt(p, 40, Math.round(VIEWS[opt.view].viewport.height / 2)));
// a CDP touch drag on a thumbstick zone (#tzL move, #tzR aim/fire): down near its inner corner, slide DX,DY px, hold MS, lift
async function stick(p, side, dx, dy, ms) {
  const r = await p.evaluate((id) => { const z = document.getElementById(id), b = z && z.getBoundingClientRect(); return b && b.width && getComputedStyle(z).display !== 'none' ? [b.left, b.top, b.right, b.bottom] : null; }, side === 'R' ? 'tzR' : 'tzL');
  if (!r) throw new Error('stick: #tz' + side + ' is not shown (touch views in a raid only: --tablet or --phone)');
  const x = side === 'R' ? r[2] - 120 : r[0] + 120, y = r[3] - 120, c = await p.context().newCDPSession(p), at = (k) => [{ x: x + dx * k, y: y + dy * k, id: 3 }];
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
  for (let k = 1; k <= 4; k++) { await sleep(30); await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(k / 4) }); }
  await sleep(ms); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await sleep(200);
}
// game time: the game steps min(frame dt, 0.05 s) per frame (js/main.js animate loop), so under SwiftShader (2-15 fps) it runs at 0.1-0.3x wall time.
// window.__gt mirrors that clamp (it also counts paused frames); window.__fr counts frames. Anything "stuck"/"timeout" below uses it, never wall time.
// a scripted standard-mapping gamepad (Xbox layout): navigator.getGamepads is wrapped in an init script and returns it once a pad: step has
// "plugged it in" (gamepadconnected fires then); until then the browser's own list, so no other step changes. SPEC: names joined by + (a b x y lb rb lt rt
// back start l3 r3 home up down left right = buttons 0-16; lx ly rx ry = axes), each with =VALUE (default 1); *N repeats a tap. Hold: none = a tap
// (two frames down, two up), MS wall ms, or SECg game seconds. pad:on / pad:off plug it in / out; pad:? prints the input mode, the open menu and the focused button.
const PADB = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right', 'home'], PADA = ['lx', 'ly', 'rx', 'ry'];
function fakePad() {
  const nat = navigator.getGamepads ? navigator.getGamepads.bind(navigator) : () => [];
  const P = window.__pad = { on: false, b: new Array(17).fill(0), ax: [0, 0, 0, 0], t: 0 };
  const snap = () => ({ id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)', index: 0, connected: true, mapping: 'standard', timestamp: P.t, axes: P.ax.slice(), buttons: P.b.map((v) => ({ pressed: v > 0.5, touched: v > 0, value: v })), vibrationActuator: null });
  navigator.getGamepads = () => (P.on ? [snap(), null, null, null] : nat());
  P.plug = (on) => { if (P.on === on) return; P.on = on; const e = new Event(on ? 'gamepadconnected' : 'gamepaddisconnected'); e.gamepad = snap(); e.gamepad.connected = on; dispatchEvent(e); };
  P.set = (k, v) => { P.t = performance.now(); const i = ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'back', 'start', 'l3', 'r3', 'up', 'down', 'left', 'right', 'home'].indexOf(k); if (i >= 0) P.b[i] = v; else P.ax[['lx', 'ly', 'rx', 'ry'].indexOf(k)] = v; };
}
const frames = (p, n) => p.waitForFunction((f) => (window.__smeInput && window.__smeInput.PAD.n != null ? window.__smeInput.PAD.n : window.__fr) >= f, n, { timeout: 60000, polling: 30 }).catch(() => {}); // the game's own pad polls (js/input.js PAD.n), else frames: a 2-frame tap on the driver's rAF count missed a poll now and then
async function padStep(p, arg) {
  const [spec, holdA] = arg.split(','), q = await p.evaluate(() => !!window.__pad); if (!q) throw new Error('pad: no fake pad (init script missing)');
  if (spec === '?') { log('pad', JSON.stringify(await p.evaluate(() => { const I = window.__smeInput, o = I && I.overlay(), f = I && I.focus; return { mode: document.body.classList.contains('pad') ? 'pad' : document.body.classList.contains('touch') ? 'touch' : 'mouse', plugged: window.__pad.on, menu: o ? o.id || o.className : null, focus: f ? (f.id ? '#' + f.id + ' ' : '') + String(f.textContent || f.dataset.t || '').trim().replace(/\s+/g, ' ').slice(0, 60) : null }; }))); return; }
  if (spec === 'on' || spec === 'off') { await p.evaluate((on) => window.__pad.plug(on), spec === 'on'); await sleep(300); log('pad', spec); return; }
  const m = /^(.*?)(?:\*(\d+))?$/.exec(spec), reps = +(m[2] || 1), set = m[1].split('+').filter(Boolean).map((t) => { const [k, v] = t.split('='); if (!PADB.includes(k) && !PADA.includes(k)) throw new Error('pad: ' + k + ' is not one of ' + PADB.concat(PADA).join(' ')); return [k, v === undefined ? 1 : +v]; });
  await p.evaluate(() => window.__pad.plug(true));
  const put = (on) => p.evaluate(([set, on]) => { for (const [k, v] of set) window.__pad.set(k, on ? v : 0); const I = window.__smeInput; return I && I.PAD.n != null ? I.PAD.n : window.__fr; }, [set, on]);
  for (let r = 0; r < reps; r++) {
    const f0 = await put(true); if (holdA) { const H = holdOf(holdA, 300); await hold(p, H.ms, H.gsec); } else await frames(p, f0 + 2);
    const f1 = await put(false); await frames(p, f1 + 2); await sleep(holdA ? 150 : 60);
  }
  log('pad', arg, JSON.stringify(await p.evaluate(() => { const S = window.__sme, I = window.__smeInput, o = I && I.overlay(), f = I && I.focus; return { menu: o ? o.id : null, focus: f ? String(f.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) : null, x: +S.player.position.x.toFixed(1), z: +S.player.position.z.toFixed(1), ...(S.fiets && S.fiets.riding() ? { v: +S.fiets.state.v.toFixed(2) } : {}) }; })));
}
const gameT = (p) => p.evaluate(() => window.__gt || 0);
async function gwait(p, sec, wallMax = Math.max(60000, sec * 20000)) { const g0 = await gameT(p), t0 = Date.now(); while ((await gameT(p)) - g0 < sec && Date.now() - t0 < wallMax) await sleep(250); }
const PC_TABS = ['sell', 'shop', 'hire', 'inkoop', 'beurs', 'meng', 'rapport', 'loods', 'jobs', 'ideas', 'werk', 'garage', 'plan', 'map', 'buurt', 'krant', 'woning', 'potjes', 'tender', 'bank', 'rep', 'bills', 'media', 'wijzer']; // the pcTab ids js/main.js renderPCInner draws (PC_TITLE + rep, bills)
// skip a joint intro / drive-in: Escape only while it runs (a stray E in the raid picks up or throws), click through talk
async function skipIntro(p) {
  await waitFor(p, () => window.__sme.mission.active, 60000); await sleep(600);
  for (let i = 0, calm = 0; i < 60 && calm < 3; i++) {
    const s = await p.evaluate(() => { const S = window.__sme; if (S.state.inDialogue) return 'talk'; return S.mission.debugArr() ? 'arrive' : 'calm'; });
    if (s === 'arrive') await p.keyboard.press('Escape'); else if (s === 'talk') await p.evaluate(() => window.__sme.nextLine());
    calm = s === 'calm' ? calm + 1 : 0; await sleep(500);
  }
  await toTouch(p); await sleep(1500);
}
// hold touch pedals (#fts, js/bikes.js: the bike, a borrowed car and the Oofmobiel share them) with real CDP touches; on PC, the keys
// a hold is wall MS, or game seconds when the arg ends in g ("4g"): at SwiftShader's 0.1-0.3x a 3000 ms hold is under 1 game s, too short to turn (playtest 2026-12-12 q3)
const holdOf = (a, dflt) => (/g$/.test(a || '') ? { ms: 0, gsec: parseFloat(a) || 1 } : { ms: +a || dflt, gsec: 0 });
const hold = (p, ms, gsec) => (gsec ? gwait(p, gsec) : sleep(ms));
async function pedals(p, gas, rev, steer, ms, gsec) {
  if (opt.view === 'pc') { const ks = [gas && 'KeyW', rev && 'KeyS', steer > 0.1 && 'KeyD', steer < -0.1 && 'KeyA'].filter(Boolean); for (const k of ks) await p.keyboard.down(k); await hold(p, ms, gsec); for (const k of ks) await p.keyboard.up(k); return; }
  const r = await p.evaluate(() => { const b = (id) => { const e = document.getElementById(id), q = e && e.getBoundingClientRect(); return q && q.width ? [q.left + q.width / 2, q.top + q.height / 2, q.width] : null; }; return { gas: b('ftsGas'), rev: b('ftsRev'), steer: b('ftsSteer') }; });
  const pts = []; if (gas) pts.push(r.gas); if (rev) pts.push(r.rev); if (steer) pts.push(r.steer && [r.steer[0] + Math.max(-1, Math.min(1, steer)) * r.steer[2] * 0.3, r.steer[1]]); // steerAt: k = offset / (0.3 width), so K = 1 is full lock to the right
  if (pts.some((x) => !x)) throw new Error('pedals: #fts pedals are not shown (mount first: eval:S.fiets.mount(), or S.driveOof())');
  const c = await p.context().newCDPSession(p), tp = pts.map(([x, y], i) => ({ x: Math.round(x), y: Math.round(y), id: 11 + i }));
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp }); await hold(p, ms, gsec); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await c.detach(); await sleep(200);
}
const rideState = (p) => p.evaluate(() => { const S = window.__sme, B = S.fiets.state; return { riding: !!S.fiets.riding(), x: +(+B.x).toFixed(1), z: +(+B.z).toFixed(1), v: +(+B.v).toFixed(2), h: +(+B.h).toFixed(2), gt: +(window.__gt || 0).toFixed(2) }; });
// autopilot in the page (after scratch p9/ap.js, ped.js): steer at the target, hold speed under VMAX, brake to a stop on it. Touch views press the
// #fts pedals with pointer events, PC the WASD keys. Stuck = under 0.5 m in 4 game s with the gas on: reverse 1.5 game s, steering the other way.
function autopilot(cfg) {
  const S = window.__sme, F = S.fiets, touch = document.body.classList.contains('touch'), ap = window.__ap2 = { log: [], done: null, held: {}, keys: {}, pid: 70, hist: [], rev: 0, g0: window.__gt || 0 };
  const ev = (el, type, x, y, id) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: 'touch', clientX: x, clientY: y }));
  const up = (id) => { const q = ap.held[id]; if (!q) return; delete ap.held[id]; ev(document.getElementById(id), 'pointerup', 0, 0, q); };
  const down = (id, k = 0) => { const el = document.getElementById(id), r = el && el.getBoundingClientRect(); if (!r || !r.width) { up(id); return; } const x = r.left + r.width / 2 + k * r.width * 0.3, y = r.top + r.height / 2; if (ap.held[id]) { ev(el, 'pointermove', x, y, ap.held[id]); return; } ap.held[id] = ++ap.pid; ev(el, 'pointerdown', x, y, ap.held[id]); };
  const key = (c, d) => { if (!!ap.keys[c] === d) return; ap.keys[c] = d; window.dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c, key: c, bubbles: true })); };
  const ctl = (gas, rev, st) => { if (touch) { if (gas) down('ftsGas'); else up('ftsGas'); if (rev) down('ftsRev'); else up('ftsRev'); if (st) down('ftsSteer', st); else up('ftsSteer'); } else { key('KeyW', gas); key('KeyS', rev); key('KeyD', st > 0); key('KeyA', st < 0); } };
  const end = (why) => { clearInterval(ap.iv); ctl(false, false, 0); const B = F.state; ap.done = { why, x: +B.x.toFixed(1), z: +B.z.toFixed(1), v: +B.v.toFixed(2), gameS: +((window.__gt || 0) - ap.g0).toFixed(1), stuck: ap.log.length, ...(cfg.nav ? { src: ap.src || null, trip: !!S.oofDrive.active } : {}) }; };
  // nav: the target the game's sat-nav shows: on the ring road the route guide's path (js/ringweg.js path, the ground arrows) 14 m ahead, else the street beacon (S.buurt.route)
  ap.od0 = !!(S.oofDrive && S.oofDrive.active);
  const tgt = (B) => { if (!cfg.nav) return { x: cfg.x, z: cfg.z, final: true }; const od = S.oofDrive, rw = od && od.active && od.ring ? od.ring() : null;
    if (rw && rw.on && rw.path) { const P = rw.path(6, 110); if (P && P.length > 1) { let b = P[P.length - 1]; for (const q of P) if (Math.hypot(q[0] - B.x, q[1] - B.z) > 14) { b = q; break; } ap.src = 'ring'; return { x: b[0], z: b[1], final: false }; } }
    const rt = S.buurt && S.buurt.route; if (rt) { ap.src = 'route ' + (rt.name || ''); return { x: rt.x, z: rt.z, final: !od || !od.active }; } return null; };
  ap.stop = () => end('stopped');
  ap.iv = setInterval(() => {
    const B = F.state, gt = window.__gt || 0; if (!F.riding()) return end(cfg.nav && ap.od0 && !S.oofDrive.active ? 'trip over' : 'not riding');
    if (S.state.inDialogue || S.state.inPC) { ctl(false, false, 0); return; }
    if (gt - ap.g0 > cfg.sec) return end('timeout');
    if (cfg.nav && ap.od0 && !S.oofDrive.active) return end('trip over');
    const T = tgt(B); if (!T) return end(ap.src ? 'route done' : 'no route');
    const dx = T.x - B.x, dz = T.z - B.z, d = Math.hypot(dx, dz);
    if (T.final && d < cfg.r) { ctl(false, B.v > 0.3, 0); if (Math.abs(B.v) < 0.3) end('arrived'); return; }
    let e = Math.atan2(dx, dz) - B.h; while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI;
    const st = Math.abs(e) > 0.05 ? Math.max(-1, Math.min(1, -e * 2.5)) : 0;
    if (ap.rev > gt) { ctl(false, true, -st); return; }
    const vm = Math.min(cfg.vmax, Math.abs(e) > 0.7 ? 3 : Math.abs(e) > 0.3 ? 6 : cfg.vmax, T.final ? Math.max(1.5, d * 0.4) : cfg.vmax);
    ctl(B.v < vm, B.v > vm + 2, st);
    ap.hist.push([gt, B.x, B.z]); while (ap.hist.length > 2 && gt - ap.hist[1][0] > 4) ap.hist.shift();
    const h = ap.hist[0]; if (gt - h[0] > 4 && Math.hypot(B.x - h[1], B.z - h[2]) < 0.5) { ap.rev = gt + 1.5; ap.hist = []; ap.log.push(`stuck at ${B.x.toFixed(1)},${B.z.toFixed(1)} (game ${(gt - ap.g0).toFixed(1)} s)`); }
  }, 80);
  return touch ? 'touch' : 'keys';
}
async function dialogue(p) { // click through talk; a chapter card or night talk can start a moment after the last one closed, so look twice
  for (let round = 0, i = 0; round < 2 && i < 300; round++) { for (; i < 300; i++) { const more = await p.evaluate(() => { const S = window.__sme; if (S.state.inDialogue) { S.nextLine(); return true; } return false; }); if (!more) break; await sleep(120); } await sleep(800); if (await p.evaluate(() => window.__sme.state.inDialogue)) round = -1; } }

const summary = (p) => p.evaluate(async () => {
  const S = window.__sme, st = S.state, e = st.econ || {}, m = S.mission;
  let rank = null; try { rank = S.econ.rank ? S.econ.rank().name : (await import('/js/economy.js')).rankOf(e.rep).name; } catch (x) { /* econ.rank() is the story-gated rank (T1 A3); older trees only have the rankOf export */ }
  return { step: st.step, day: e.day, money: st.money, rep: Math.round(e.rep || 0), rank, raids: st.raids, owned: Object.keys(st.owned || {}).length, naknik: st.naknik, inDialogue: !!st.inDialogue, raid: m && m.active ? { alive: (m.enemies || []).filter((e) => e.userData.foe && e.userData.foe.alive).length } : null };
});

// where the story stands: the chapter (js/verhaal.js now), the act flags, and the rank the game uses (econ.rank(): rep capped by the story, T1 A3) next to the one the rep alone would give
const story = (p) => p.evaluate(async () => {
  const S = window.__sme, st = S.state, e = S.econ.ensure(), V = S.verhaal, n = V && V.now(), { RANKS } = await import('/js/economy.js'), r = S.econ.rank();
  const strip = (h) => String(h || '').replace(/<[^>]+>/g, '');
  return { chapter: n ? { id: n.ch.id, n: n.ch.n, name: n.ch.name, next: n.next ? strip(n.next.t) : null, end: n.end } : null, acts: { district1: !!st.district1, act1: !!st.act1, act2: !!st.act2, act3: !!st.act3, finale: !!st.finale, ngp: st.ngp | 0 },
    rank: { name: r.name, i: r.i, raw: RANKS[r.raw][1], wait: r.wait ? `${r.wait.act}: ${r.wait.who}` : null, next: r.next ? `${r.next[1]} at ${r.next[0]}` : null }, rep: Math.round(e.rep || 0), day: e.day, card: V && V.isOpen() ? (V.ending() ? 'ending' : 'chapter') : null };
});

async function runPc(p, tab) { // openPC, then skip the Kaasdows boot splash (first open of a day)
  if (tab && !PC_TABS.includes(tab)) log('WARN pc:' + tab + ' is not a tab id (' + PC_TABS.join(' ') + '): the window stays empty');
  await p.evaluate((t) => window.__sme.openPC(t || undefined), tab); await sleep(600); await p.evaluate(() => { const b = document.getElementById('pcboot'); if (b && b.style.display === 'flex') b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await sleep(1200);
}

async function run(p, step) {
  const [cmd, ...rest] = step.split(':'), arg = rest.join(':');
  switch (cmd) {
    case 'state': log('state', JSON.stringify(await summary(p))); break;
    case 'shot': { const f = resolve(opt.out, (arg || 'shot') + '.png'); await p.screenshot({ path: f, timeout: 120000 }); /* SwiftShader under load can take over 30 s for one frame */ log('shot', f); break; }
    case 'wait': await sleep(+arg || 1000); break;
    case 'key': { const [code, hold] = arg.split(':'); if (hold) { await p.keyboard.down(code); await sleep(+hold); await p.keyboard.up(code); } else await p.keyboard.press(code); await sleep(150); break; }
    case 'eval': { const r = await p.evaluate((src) => { const S = window.__sme; const v = (0, eval)(`(S) => (${src})`)(S); try { return JSON.stringify(v); } catch (x) { return String(v); } }, arg); log('eval', r); break; }
    case 'ready': { // trade-ready: tutorial off and a mixing table (both hide PC icons; the dev save sits at tutorial 1/19, --save fresh has no table and W 0)
      await dialogue(p); log('ready', JSON.stringify(await p.evaluate(() => { const S = window.__sme, st = S.state; S.tutorial.skipAll(); let free = false; if (!st.table) { const m = st.money; S.buyTable(); if (!st.table) { st.money = 1e9; S.buyTable(); st.money = m; free = true; } } S.updateObjective(); return { tutorial: !!S.tutorial.active(), table: !!st.table, tableFree: free, money: st.money }; }))); await dialogue(p); break;
    }
    case 'day': { // endDay() alone leaves the morning truck on the dock (the clock unloads it at 09:00): unload it too, like a played day
      let kg = 0; for (let i = 0; i < (+arg || 1); i++) { await p.evaluate(() => window.__sme.econ.endDay()); await sleep(1500); await dialogue(p); kg += await p.evaluate(() => window.__sme.econ.receive()); }
      log('day', JSON.stringify({ ...(await summary(p)), received: +kg.toFixed(1) })); break;
    }
    case 'raid': {
      await p.evaluate((id) => { window.__raidEnd = null; window.__sme.startLevel(id); }, arg || 'kroketkade');
      await skipIntro(p); log('raid', arg || 'kroketkade', JSON.stringify(await summary(p))); break; // M doesn't expose the level id: we print the one we asked for
    }
    case 'heist': { // a Nachtklus straight in, no Plannenbord or drive (js/heist.js go builds the same opts). KIND: kratten (default) recept bug stroom spook kas ruim blokaas; blokaashal = Blokaas Specijeren
      // ",real": through the game's own S.heists.go (real onEnd: payout, hot crates, suspicion, the day ends), with only the drive and the clock skipped
      const parts = arg.split(','), real = parts.includes('real'), [id = 'spekbuurt', kind0] = parts.filter((x) => x !== 'real'), r = await p.evaluate(([id, kind0, real]) => {
        const S = window.__sme, st = S.state; if (!S.LEVELS[id]) return { error: 'no level ' + id + ' (keys of S.LEVELS)' }; if (!S.econ.canRaid()) return { error: 'S.econ.canRaid() is false: one raid a market day (run day first)' };
        const lf = String(S.LEVELS[id].faction || '').toLowerCase(), lvFac = ['noshgey', 'abdavissies', 'paravim', 'blokaas'].includes(lf) ? lf : 'lampas'; // levels name their faction in capitals (js/levels/*.js); none = Lampas turf
        if (!['russian', 'free'].includes(st.step)) st.step = 'free'; if (!st.kit.includes('maboota')) S.giveMaboota(); S.closePC();
        const h = S.heists.ensure(), t = (h.targets || []).find((x) => x.id === id && (!kind0 || (x.kind || 'kratten') === kind0)) || (h.targets || []).find((x) => x.id === id) || {}, bt = id === 'blokaashal' ? (S.blokaas && S.blokaas.heistTarget()) || { faction: 'blokaas', kind: 'blokaas', docs: [{ id: 'recepten', name: 'Recepten', col: 1 }], absent: [] } : null;
        const kind = kind0 || (bt ? 'blokaas' : t.kind || 'kratten'), b = bt || t, faction = b.faction || lvFac; window.__raidEnd = null;
        if (real) { // today's target if it is on the Plannenbord, else one added for the night; one-shot patches skip the Oofmobiel drive and the wait for dark, and copy the result to raidstate.end
          let n = h.targets.findIndex((x) => x === t); if (n < 0) { h.targets.push({ id, title: (S.LEVELS[id].name || id) + ' (driver)', faction, kind, safe: true }); n = h.targets.length - 1; } h.plans[id] = S.econ.ensure().day;
          const od = S.oofDrive, os = od.start, K = S.klok, kn = K && K.isNight, M = S.mission, me = M.enter; let drove = false;
          od.start = (o) => { od.start = os; drove = true; o.onDone({ arrived: true }); }; if (K) K.isNight = () => true;
          M.enter = (lid, o) => { M.enter = me; if (o && o.heist) { const f = o.heist.onEnd; o.heist.onEnd = (res) => { window.__raidEnd = res; return f && f(res); }; } return me.call(M, lid, o); };
          try { S.heists.go(n); } finally { if (K) K.isNight = kn; if (!drove) { od.start = os; M.enter = me; } }
          if (!drove) return { error: 'heist real: S.heists.go refused ' + id + ' (a locked job: rank, act or tools; see the toast)' };
          return { id, kind, faction, real: true, title: h.targets[n].title };
        }
        S.mission.enter(id, { heist: { title: b.title || id + ' (driver)', day: S.econ.ensure().day, cap: 3, cased: true, nv: true, faction, kind, safe: kind !== 'blokaas', special: kind === 'recept' ? 'book' : null, blackout: kind === 'stroom', extra: 0, docs: b.docs, absent: b.absent, onEnd: (res) => { window.__raidEnd = res; } } });
        return { id, kind, faction, onPlannenbord: !!t.id };
      }, [id, kind0, real]);
      if (r.error) throw new Error(r.error); await skipIntro(p); log('heist', JSON.stringify({ ...r, ...(await summary(p)) })); break;
    }
    case 'siege': { // the warehouse defence (js/main.js updateSiege, without the three choices); results land in window.__raidEnd, not siegeOver (no real losses)
      const [fac = 'abdavissies', bar = 'front', trap = 'bay'] = arg ? arg.split(',') : [], r = await p.evaluate(([fac, bar, trap]) => {
        const S = window.__sme, st = S.state, FN = { lampas: 'Lampas', noshgey: 'Noshgey Kariot', abdavissies: 'Abdavissies' }; if (!FN[fac]) return { error: 'faction: lampas | noshgey | abdavissies' };
        if (!['russian', 'free'].includes(st.step)) st.step = 'free'; if (!st.kit.includes('maboota')) S.giveMaboota(); S.closePC(); st.naknik = Math.max(st.naknik | 0, 3); // known to work with 3 Naknikim (they fight beside Eddy)
        window.__raidEnd = null; S.mission.enter('warehouse', { defend: { faction: FN[fac], looks: fac, barricade: bar, trap, naknik: st.naknik, rank: S.econ.rank().i, names: (st.crew || []).map((c) => c && c.name).filter(Boolean), onEnd: (res) => { window.__raidEnd = res; } } });
        return { faction: fac, barricade: bar, trap, naknik: st.naknik, rank: S.econ.rank().i };
      }, [fac, bar, trap]);
      if (r.error) throw new Error(r.error); await skipIntro(p); log('siege', JSON.stringify({ ...r, ...(await summary(p)) })); break;
    }
    case 'remix': { // an owned joint's remix (js/mission.js rollRemix: guards reshuffled, MOD from REMIX_MODS); an unowned ID is S.own()ed first (pays like a take)
      const [id = 'kroketkade', mod] = arg.split(','), r = await p.evaluate(([id, mod]) => {
        const S = window.__sme, st = S.state, M = S.mission; if (!S.LEVELS[id]) return { error: 'no level ' + id }; if (!S.econ.canRaid()) return { error: 'S.econ.canRaid() is false: one raid a market day (run day first)' };
        if (mod && !M.REMIX_MODS[mod]) return { error: 'mod: ' + Object.keys(M.REMIX_MODS).join(' | ') };
        const owned = !!(st.owned && st.owned[id]); if (!owned) S.own(id);
        if (!['russian', 'free'].includes(st.step)) st.step = 'free'; if (!st.kit.includes('maboota')) S.giveMaboota(); S.closePC();
        const rx = M.remixFor(id, S.econ.ensure().day); if (mod) rx.mod = mod; window.__raidEnd = null; M.enter(id, { remix: rx });
        return { id, mod: rx.mod, ownedBefore: owned }; // M.remix is set a frame later: raidstate shows it
      }, [id, mod]);
      if (r.error) throw new Error(r.error); await skipIntro(p); log('remix', JSON.stringify({ ...r, ...(await summary(p)) })); break;
    }
    case 'arm': { // debugGive alone fills the slot but neither selects it nor gives pocket ammo: select the slot, add 3 mags to state.pool[cal]
      const id = arg || 'smg', r = await p.evaluate(async (id) => { const S = window.__sme, { WD } = await import('/js/arsenal.js'); if (!WD[id]) return { error: 'no weapon ' + id + ' (keys of WD in js/arsenal.js)' }; S.mission.debugGive(id); const w = WD[id]; if (w.cal) S.state.pool[w.cal] = (S.state.pool[w.cal] | 0) + 3 * (w.mag || 8); return { slot: S.mission.debugP().slot, cal: w.cal || null, pool: w.cal ? S.state.pool[w.cal] : 0 }; }, id);
      if (r.error) throw new Error(r.error); if (r.slot !== 1) { await p.keyboard.press('Digit' + r.slot); await sleep(300); await toTouch(p); } // a melee is already in hand (debugGive sets useBat): Digit1 toggled it back to the Maboota
      log('arm', id, JSON.stringify({ ...r, held: await p.evaluate(() => { const h = window.__sme.mission.debugP().held; return h ? h.id : null; }) })); break;
    }
    case 'stick': { const [side, dx, dy, ms] = arg.split(','); await stick(p, side.toUpperCase(), +dx || 0, +dy || 0, +ms || 1000); log('stick', arg, JSON.stringify(await p.evaluate(() => [+window.__sme.player.position.x.toFixed(1), +window.__sme.player.position.z.toFixed(1)]))); break; }
    case 'exit': { // leave the raid without walking to the van (S.mission.testExit); leaving a raid ends the day, cleared or not (main.js raidLeft)
      const d0 = await p.evaluate(() => ({ day: window.__sme.econ.ensure().day, dead: !!window.__sme.mission.debugP().dead }));
      if (arg === 'van') { // the way a player leaves: Eddy to the Oofmobiel and E (a heist: stash the bag, then "drive home with the haul", which runs the heist's onEnd: payout, raidstate.end; testExit skips it)
        for (let i = 0; i < 4 && (await p.evaluate(() => window.__sme.mission.active)); i++) { await p.evaluate(() => { const S = window.__sme, v = S.mission.van.position; S.player.position.set(v.x, 0, v.z); }); await sleep(600); await p.keyboard.press('KeyE'); await sleep(2500); }
        await toTouch(p);
      } else await p.evaluate(() => window.__sme.mission.testExit()); await waitFor(p, () => !window.__sme.mission.active, 30000); await sleep(2500); await dialogue(p); const s1 = await summary(p);
      log('exit', JSON.stringify({ ...s1, dayEnded: s1.day > d0.day, ...(d0.dead ? { died: true } : {}) })); if (d0.dead && !(s1.day > d0.day)) log('WARN exit: the day did not end (a left raid ends it: main.js raidLeft)'); break;
    }
    case 'raidstate': log('raidstate', await p.evaluate(() => { const S = window.__sme, m = S.mission; return JSON.stringify({ active: !!m.active, hp: S.state.hp ?? (m.debugP ? m.debugP().hp : null), alive: (m.enemies || []).filter((e) => e.userData.foe && e.userData.foe.alive).length, chasing: (m.enemies || []).filter((e) => e.userData.foe && e.userData.foe.alive && e.userData.foe.state !== 'idle').length, remix: m.remix && !m.heist ? m.remix.mod || true : undefined, heist: m.heist ? { faction: m.heist.faction, kind: m.heist.kind, bag: (m.heist.bag || []).filter((x) => x !== '-').length, banked: (m.heist.banked || []).length, alarm: Math.round(m.heist.alarm || 0), loud: !!m.heist.loud } : undefined, dead: m.debugP && m.debugP().dead ? true : undefined, end: window.__raidEnd || undefined }); })); break; // end: a heist / siege onEnd result. A heist runs on a 'nacht' remix inside (js/mission.js enter), so remix is only shown outside heists
    case 'pc': { const [tab0, where] = arg.split(','); if (where === 'desk') log('pc desk', JSON.stringify(await p.evaluate(() => { const S = window.__sme; if (S.mission.active) return { error: 'in a raid' }; if (S.wijk && S.wijk.active) return { warn: 'in a district: the desk is at home (S.wijk.leave(true) first)' }; if (S.fiets.riding()) S.fiets.dismount(); S.player.position.set(-8.8, 0, -18.6); S.player.rotation.y = Math.PI; S.snapCam(); return { at: [-8.8, -18.6] }; }))); await runPc(p, tab0 || ''); break; } // the desk's E spot (js/main.js addInteract desk): openPC alone opens the PC wherever Eddy stands
    case 'closepc': await p.evaluate(() => window.__sme.closePC()); await sleep(500); break;
    case 'cards': { // close the queued cards: "Nieuw op je pc" (js/hub.js nextCard: only a button closes them; "cards" = Later on each, "cards:go" = Laat zien on the first)
      // and the story cards (js/verhaal.js #vhcard): a chapter card (a click on it, after its 0.6 s guard; its opening scene is clicked through) and the ending card (its GO ON button only)
      const seen = []; let idle = await gameT(p);
      for (let i = 0; i < 40; i++) {
        const t = await p.evaluate((go) => {
          const vc = document.getElementById('vhcard'); if (vc && vc.style.display === 'flex') { const g = vc.querySelector('[data-vcgo]'), k = vc.querySelector('.vc-k'), n = vc.querySelector('.vc-t'); (g || vc).click(); return { story: (g ? 'ending: ' : 'chapter: ') + (k ? k.textContent : '?') + ' · ' + (n ? n.textContent : '?'), open: vc.style.display === 'flex' }; }
          const oc = document.getElementById('ochtend'); if (oc && oc.style.display === 'flex') { const n = oc.querySelectorAll('.oc-r').length; oc.querySelector('.go').click(); return oc.style.display === 'flex' ? { story: 'morning', open: true } : { name: `morning card (${n} lines)` }; } // js/ochtend.js: its 0.35 s guard, then one click
          const nc = document.getElementById('nieuwcard'); if (!nc || nc.style.display !== 'block') return null; const t = nc.querySelector('.nc-t'), b = nc.querySelector(go ? '.go' : '.later'); const name = t ? t.textContent : '?'; b.click(); return { name };
        }, arg === 'go');
        if (t && t.story) { if (t.open) { await sleep(500); continue; } seen.push(t.story); await dialogue(p); idle = await gameT(p); } // still open: its 0.6 s guard, try again
        else if (t) { seen.push(t.name); idle = await gameT(p); if (arg === 'go') break; } else if ((await gameT(p)) - idle > 1.5) break; // the hub shows the next one within 0.25 game s
        await sleep(400);
      }
      log('cards', JSON.stringify(seen)); break;
    }
    case 'story': log('story', JSON.stringify(await story(p))); break;
    case 'talk': await dialogue(p); log('talk', JSON.stringify(await summary(p))); break; // click through open dialogue (choices stay open: key:Digit1)
    case 'gwait': await gwait(p, +arg || 1); break;
    case 'drive': { const [ped = 'gas', ms, st] = arg.split(','); if (!['gas', 'rev'].includes(ped)) throw new Error('drive:gas|rev,MS|SECg[,STEER]'); const a = await rideState(p), H = holdOf(ms, 1500); await pedals(p, ped === 'gas', ped === 'rev', +st || 0, H.ms, H.gsec); log('drive', arg, JSON.stringify({ from: a, to: await rideState(p) })); break; }
    case 'steer': { const [k, ms] = arg.split(','); const a = await rideState(p), H = holdOf(ms, 1000); await pedals(p, false, false, +k || 0, H.ms, H.gsec); log('steer', arg, JSON.stringify({ from: a, to: await rideState(p) })); break; }
    case 'goto': case 'nav': { // autopilot to X,Z (goto: VMAX m/s default 8, SEC game s default 90, R arrival radius m default 3: 1 parks on a patch or bay) or along the sat-nav (nav:SEC,VMAX)
      const nav = cmd === 'nav', a = arg.split(',').map(Number), [x, z, vmax, sec, r] = nav ? [0, 0, a[1], a[0]] : a; if (!nav && (!Number.isFinite(x) || !Number.isFinite(z))) throw new Error('goto:X,Z[,VMAX[,SEC[,R]]]');
      if (!(await p.evaluate(() => window.__sme.fiets.riding()))) throw new Error(cmd + ': not riding (eval:S.fiets.mount() for the bike, S.driveOof() for the van)');
      const S0 = sec || (nav ? 120 : 90), how = await p.evaluate(`(${autopilot})(${JSON.stringify({ x, z, vmax: vmax || (nav ? 12 : 8), sec: S0, r: r || 3, nav })})`);
      const t0 = Date.now(); let d = null; while (!(d = await p.evaluate(() => window.__ap2.done)) && Date.now() - t0 < Math.max(120000, S0 * 15000)) await sleep(500);
      if (!d) { await p.evaluate(() => window.__ap2.stop()); d = await p.evaluate(() => window.__ap2.done); d.why = 'wall timeout'; }
      log(cmd, arg, how, JSON.stringify({ ...d, wallS: Math.round((Date.now() - t0) / 1000), log: await p.evaluate(() => window.__ap2.log) })); break;
    }
    case 'tp': { // teleport: the ridden bike/van (fiets state) or Eddy on foot; H = heading (rad, 0 = +z)
      const [x, z, h] = arg.split(',').map(Number); if (!Number.isFinite(x) || !Number.isFinite(z)) throw new Error('tp:X,Z[,H]');
      log('tp', JSON.stringify(await p.evaluate(([x, z, h]) => { const S = window.__sme; if (S.fiets.riding()) { const B = S.fiets.state; B.x = x; B.z = z; if (Number.isFinite(h)) B.h = B.hp = B.vh = h; B.v = 0; } else { S.player.position.set(x, 0, z); if (Number.isFinite(h)) S.player.rotation.y = h; } S.snapCam(); return { riding: !!S.fiets.riding(), x, z }; }, [x, z, h]))); break;
    }
    case 'road': { // onto a ring road (the snelweg) during a trip: KEY = a gate key or road name (js/ringweg.js GATES), S m along it (default the middle, at most 300), D m from its centre line (2.5). From the oprit goto sticks at x~324 (playtest 2026-12-12 q4). After scratch play-q4 __s1.tp
      const [key, sS, dS] = arg.split(','); log('road', JSON.stringify(await p.evaluate(([key, sS, dS]) => {
        const S = window.__sme, od = S.oofDrive, rw = od && od.ring && od.ring(); if (!od.active || !rw) return { error: 'no trip: eval:(S.player.position.set(0,0,-4), S.driveOof(), S.driveNow(null,"pijp"), 1) first (startDrive alone only plans it: the trip starts at the oprit)' };
        const g = rw.GATES.find((q) => q.key === key || (q.X && q.X.K && q.X.K.name === key)); if (!g) return { error: 'road: KEY is one of ' + rw.GATES.map((q) => q.key).join(' ') };
        const K = g.X.K, B = S.fiets.state, R = rw.state, A = rw.anchor, s = sS ? +sS : Math.min(300, K.L / 2), d = dS ? +dS : 2.5, P = rw.pos(K, s, d), a = rw.at(K, s), w = rw.wOf(P[0], P[1]), h = Math.atan2(a.tx, a.tz) + (A ? A.d : 0);
        R.i = null; R.y = P[2]; R.cur = K; B.x = w[0]; B.z = w[1]; B.h = B.hp = B.vh = h; B.v = 0; S.snapCam(); return { road: K.name, L: +K.L.toFixed(1), s, d, x: +w[0].toFixed(1), z: +w[1].toFixed(1), ringOn: !!rw.on };
      }, [key || '', sS, dS]))); break;
    }
    case 'giveup': { // turn the trip round (S.oofDrive.giveUp asks first: Omkeren is answer 1; without it the trip silently stays on)
      const was = await p.evaluate(() => { const od = window.__sme.oofDrive; if (!od.active) return false; od.giveUp(); return true; }); if (!was) { log('giveup', 'no trip'); break; }
      await sleep(500); await p.keyboard.press('Digit1'); await toTouch(p); await waitFor(p, () => !window.__sme.oofDrive.active, 120000).catch(() => {}); await sleep(1500); await dialogue(p);
      log('giveup', JSON.stringify({ trip: await p.evaluate(() => !!window.__sme.oofDrive.active), ...(await summary(p)) })); break;
    }
    case 'weather': log('weather', JSON.stringify(await p.evaluate((id) => { const W = window.__sme.world; W.debugSet(id); return W.weather().id; }, arg || 'bewolkt'))); break; // lock today's weather (js/kaasweer.js debugSet; ids: keys of WEATHER), for steady perf numbers; tomorrow rolls again
    case 'heap': { // V8 heap after a forced GC (CDP; performance.memory is quantised and lags), plus the renderer's GPU object counts
      const c = await p.context().newCDPSession(p); await c.send('HeapProfiler.enable'); await c.send('HeapProfiler.collectGarbage'); const u = await c.send('Runtime.getHeapUsage'); const dom = await c.send('Memory.getDOMCounters').catch(() => null); await c.detach();
      const g = await p.evaluate(() => { const m = window.__sme.renderer.info.memory; return { geometries: m.geometries, textures: m.textures, programs: (window.__sme.renderer.info.programs || []).length }; });
      log('heap', JSON.stringify({ usedMB: +(u.usedSize / 1048576).toFixed(1), totalMB: +(u.totalSize / 1048576).toFixed(1), ...(dom ? { nodes: dom.nodes, listeners: dom.jsEventListeners } : {}), ...g })); break;
    }
    case 'perf': { // renderer.info per frame (shadow passes and post included: autoReset off, so every render call of a frame counts) over SEC game seconds;
      // shadow = what WebGLShadowMap.render added (wrapped for the window: three calls it from inside renderer.render), main = the rest (scene + post), passes = renderer.render calls a frame
      const sec = +arg || 5, r = await p.evaluate(async (sec) => {
        const S = window.__sme, R = S.renderer, I = R.info, ar = I.autoReset; I.autoReset = false; I.reset();
        const sm = R.shadowMap, smOwn = Object.prototype.hasOwnProperty.call(sm, 'render'), smR = sm.render, rOwn = Object.prototype.hasOwnProperty.call(R, 'render'), rR = R.render, sh = { calls: 0, triangles: 0, n: 0 }; let passes = 0;
        sm.render = function (...a) { const c0 = I.render.calls, t0 = I.render.triangles; const out = smR.apply(this, a); if (I.render.calls > c0) sh.n++; sh.calls += I.render.calls - c0; sh.triangles += I.render.triangles - t0; return out; };
        R.render = function (...a) { passes++; return rR.apply(this, a); };
        const g0 = window.__gt, f0 = window.__fr, t0 = performance.now(); await new Promise((ok) => { const c = () => (window.__gt - g0 >= sec || performance.now() - t0 > Math.max(60000, sec * 20000) ? ok() : setTimeout(c, 100)); c(); });
        if (smOwn) sm.render = smR; else delete sm.render; if (rOwn) R.render = rR; else delete R.render;
        const fr = Math.max(1, window.__fr - f0), wall = (performance.now() - t0) / 1000, gs = window.__gt - g0, per = (k) => Math.round(I.render[k] / fr); const out = { frames: fr, wallS: +wall.toFixed(1), gameS: +gs.toFixed(1), fps: +(fr / wall).toFixed(1), speed: +(gs / wall).toFixed(2), calls: per('calls'), triangles: per('triangles'),
          main: { calls: Math.round((I.render.calls - sh.calls) / fr), triangles: Math.round((I.render.triangles - sh.triangles) / fr) }, shadow: { calls: Math.round(sh.calls / fr), triangles: Math.round(sh.triangles / fr), framesWithShadow: sh.n, perUpdate: sh.n ? { calls: Math.round(sh.calls / sh.n), triangles: Math.round(sh.triangles / sh.n) } : null }, passes: +(passes / fr).toFixed(2), sunShadow: !!(R.shadowMap.enabled), points: per('points'), lines: per('lines'), geometries: I.memory.geometries, textures: I.memory.textures, programs: (I.programs || []).length, px: +R.getPixelRatio().toFixed(2), q: S.autoQ.step, locked: S.autoQ.locked ?? null, post: S.post && S.post.mode };
        I.autoReset = ar; return out;
      }, sec);
      log('perf', JSON.stringify(r)); break;
    }
    case 'quality': { const r = await p.evaluate((a) => { const q = window.__sme.autoQ; if (!q.lock) return 'no autoQ.lock in this build'; q.lock(a === 'auto' ? null : +a); return { step: q.step, locked: q.locked, px: +window.__sme.renderer.getPixelRatio().toFixed(2) }; }, arg || '0'); log('quality', JSON.stringify(r)); break; }
    case 'snapshot': { // write the save to a file (a --save file later): survives a container restart, unlike the browser's localStorage. writeSave first; in a raid it is refused, so you get the last save
      const f = resolve(opt.out, arg || 'snapshot.json'), r = await p.evaluate(() => { const S = window.__sme; const fresh = !!S.writeSave(); return { fresh, text: S.save.export() }; });
      if (!r.text) throw new Error('snapshot: no save in localStorage'); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, r.text); const d = JSON.parse(r.text);
      log('snapshot', f, JSON.stringify({ bytes: r.text.length, fresh: r.fresh, day: d.state && d.state.econ && d.state.econ.day, money: d.state && d.state.money })); break;
    }
    case 'pad': await padStep(p, arg); break;
    case 'tap': { const [x, y] = arg.split(',').map(Number); await touchAt(p, x, y); break; } // a real touch (CDP), not a mouse click
    case 'repl': {
      const rl = readline.createInterface({ input: process.stdin, terminal: false }); log('repl ready: one step per line (e.g. shot:x, eval:S.state.money, day, raid:spekbuurt); "quit" ends');
      for await (const line of rl) { const s = line.trim(); if (!s) continue; if (s === 'quit') break; try { await run(p, s); } catch (x) { log('ERROR step', s + ':', x.message); } log('ok'); } // "ok" = this line is done, send the next
      break;
    }
    default: throw new Error('unknown step ' + step);
  }
}

let browser;
try {
  for (let i = 0; i < 60; i++) { const up = await new Promise((r) => { const c = net.connect(port, '127.0.0.1', () => { c.end(); r(true); }); c.on('error', () => r(false)); }); if (up) break; await sleep(150); } // not fetch(): its keep-alive socket trips an assertion when the server is killed
  browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ ...VIEWS[opt.view], deviceScaleFactor: opt.hd ? 2 : 1 });
  if (!['fresh', 'tutorial', 'none'].includes(opt.save)) {
    const raw = JSON.parse(readFileSync(resolve(opt.save), 'utf8')), sv = JSON.stringify(raw.save && raw.save.state ? raw.save : raw); // dev/saves wrap the save in {name, about, save}
    await ctx.addInitScript((s) => { if (!sessionStorage.getItem('smeLoaded')) { sessionStorage.setItem('smeLoaded', '1'); localStorage.setItem('spiceMasterEddy.save', s); } }, sv);
  } else await ctx.addInitScript(() => { if (!sessionStorage.getItem('smeLoaded')) { sessionStorage.setItem('smeLoaded', '1'); localStorage.clear(); } });
  await ctx.addInitScript(fakePad); // pad: steps (inert until one plugs it in)
  await ctx.addInitScript(() => { let last = 0; window.__gt = 0; window.__fr = 0; const f = (t) => { if (last) window.__gt += Math.min((t - last) / 1000, 0.05); last = t; window.__fr++; requestAnimationFrame(f); }; requestAnimationFrame(f); }); // game seconds (see gameT)
  const p = await ctx.newPage();
  p.on('pageerror', (e) => err('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) err('console: ' + m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${port}/index.html`);
  await waitFor(p, () => window.__sme && window.__sme.state, 180000);
  if (opt.q != null) log('quality', JSON.stringify(await p.evaluate((n) => { const q = window.__sme.autoQ; return q.lock ? { locked: q.lock(n) } : 'no autoQ.lock in this build'; }, opt.q))); // before the title: the ladder starts judging once a save runs
  await sleep(4000);
  if (opt.save === 'fresh' || opt.save === 'tutorial') { // new game; fresh goes on past Chapter 0's talk and the tutorial into free play, tutorial stops at Chapter 0's first line (talk clicks through)
    for (let i = 0; i < 6 && (await p.evaluate(() => window.__sme.state.step === 'title')); i++) { await p.keyboard.press('KeyN'); await sleep(1500); await p.keyboard.press('KeyJ'); await sleep(3000); }
    if (opt.save === 'fresh') { await dialogue(p); await p.evaluate(() => { const S = window.__sme; S.tutorial.skipAll(); S.state.step = 'free'; }); }
    else log('tutorial', JSON.stringify(await p.evaluate(() => { const S = window.__sme; return { step: S.state.step, inDialogue: !!S.state.inDialogue, tutorial: !!S.tutorial.active() }; })));
  } else if (opt.save !== 'none') { // "continue" on the title; a slow boot can drop the first Enter, so press until the save is in
    for (let i = 0; i < 12 && (await p.evaluate(() => window.__sme.state.step === 'title')); i++) { await p.keyboard.press('Enter'); await sleep(2500); }
    await sleep(3000); await dialogue(p);
  }
  await toTouch(p);
  for (const s of steps) await run(p, s);
} catch (x) { err('driver: ' + x.message); }
finally { if (browser) await browser.close(); srv.kill(); }
if (errs.length) { log('ERRORS (' + errs.length + ')'); for (const e of errs.slice(0, 20)) log(' ', e); process.exit(1); }
log('no page errors');
process.exit(0);
