#!/usr/bin/env node
// Driver for Spice Master Eddy (browser-game/): serves the game, boots it in headless Chromium (Playwright),
// loads a save (or a fresh game past the tutorial) and runs steps. Run from the repo root:
//   node .claude/skills/run-spicemaster-game/driver.mjs [options] [step ...]
// Options: --tablet (OnePlus Pad 3, 1203x860 touch) | --phone | default PC 1280x800; --hd (deviceScaleFactor 2, for screenshots a person sees);
//          --save <file|fresh|none> (default browser-game/dev/saves/current-v2.json); --out <dir> (default /tmp/sme-shots); --port <n>.
// Steps (in order): state · shot:NAME · wait:MS · key:CODE[:HOLDMS] · eval:JS (S = window.__sme) · ready · day[:N] · raid:LEVEL · raidstate ·
//          arm:ID · stick:L|R,DX,DY[,MS] · exit · pc[:TAB] · closepc · tap:X,Y · repl (more steps from stdin, one per line; for tmux).
// Page errors print live as "ERROR ..." lines and again at the end; exit code 1 if the page threw (pageerror or console.error).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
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
  if (a === '--tablet') opt.view = 'tablet'; else if (a === '--phone') opt.view = 'phone'; else if (a === '--hd') opt.hd = true;
  else if (a === '--save') opt.save = argv[++i]; else if (a === '--out') opt.out = argv[++i]; else if (a === '--port') opt.port = +argv[++i];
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
  phone: { viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' },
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
async function dialogue(p) { // click through talk; a chapter card or night talk can start a moment after the last one closed, so look twice
  for (let round = 0, i = 0; round < 2 && i < 300; round++) { for (; i < 300; i++) { const more = await p.evaluate(() => { const S = window.__sme; if (S.state.inDialogue) { S.nextLine(); return true; } return false; }); if (!more) break; await sleep(120); } await sleep(800); if (await p.evaluate(() => window.__sme.state.inDialogue)) round = -1; } }

const summary = (p) => p.evaluate(async () => {
  const S = window.__sme, st = S.state, e = st.econ || {}, m = S.mission;
  let rank = null; try { rank = (await import('/js/economy.js')).rankOf(e.rep).name; } catch (x) { /* rankOf is a module export, not on S.econ */ }
  return { step: st.step, day: e.day, money: st.money, rep: Math.round(e.rep || 0), rank, raids: st.raids, owned: Object.keys(st.owned || {}).length, naknik: st.naknik, inDialogue: !!st.inDialogue, raid: m && m.active ? { alive: (m.enemies || []).filter((e) => e.userData.foe && e.userData.foe.alive).length } : null };
});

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
      await p.evaluate((id) => window.__sme.startLevel(id), arg || 'kroketkade');
      await waitFor(p, () => window.__sme.mission.active, 60000); await sleep(600);
      for (let i = 0, calm = 0; i < 60 && calm < 3; i++) { // skip the joint intro / drive-in: Escape only while it runs (a stray E in the raid picks up or throws)
        const s = await p.evaluate(() => { const S = window.__sme; if (S.state.inDialogue) return 'talk'; return S.mission.debugArr() ? 'arrive' : 'calm'; });
        if (s === 'arrive') await p.keyboard.press('Escape'); else if (s === 'talk') await p.evaluate(() => window.__sme.nextLine());
        calm = s === 'calm' ? calm + 1 : 0; await sleep(500);
      }
      await toTouch(p); await sleep(1500); log('raid', arg || 'kroketkade', JSON.stringify(await summary(p))); break; // M doesn't expose the level id: we print the one we asked for
    }
    case 'arm': { // debugGive alone fills the slot but neither selects it nor gives pocket ammo: select the slot, add 3 mags to state.pool[cal]
      const id = arg || 'smg', r = await p.evaluate(async (id) => { const S = window.__sme, { WD } = await import('/js/arsenal.js'); if (!WD[id]) return { error: 'no weapon ' + id + ' (keys of WD in js/arsenal.js)' }; S.mission.debugGive(id); const w = WD[id]; if (w.cal) S.state.pool[w.cal] = (S.state.pool[w.cal] | 0) + 3 * (w.mag || 8); return { slot: S.mission.debugP().slot, cal: w.cal || null, pool: w.cal ? S.state.pool[w.cal] : 0 }; }, id);
      if (r.error) throw new Error(r.error); if (r.slot !== 1) { await p.keyboard.press('Digit' + r.slot); await sleep(300); await toTouch(p); } // a melee is already in hand (debugGive sets useBat): Digit1 toggled it back to the Maboota
      log('arm', id, JSON.stringify({ ...r, held: await p.evaluate(() => { const h = window.__sme.mission.debugP().held; return h ? h.id : null; }) })); break;
    }
    case 'stick': { const [side, dx, dy, ms] = arg.split(','); await stick(p, side.toUpperCase(), +dx || 0, +dy || 0, +ms || 1000); log('stick', arg, JSON.stringify(await p.evaluate(() => [+window.__sme.player.position.x.toFixed(1), +window.__sme.player.position.z.toFixed(1)]))); break; }
    case 'exit': { // leave the raid without walking to the van (S.mission.testExit); a finished raid also ends the day
      await p.evaluate(() => window.__sme.mission.testExit()); await waitFor(p, () => !window.__sme.mission.active, 30000); await sleep(2500); await dialogue(p); log('exit', JSON.stringify(await summary(p))); break;
    }
    case 'raidstate': log('raidstate', await p.evaluate(() => { const S = window.__sme, m = S.mission; return JSON.stringify({ active: !!m.active, hp: S.state.hp ?? (m.debugP ? m.debugP().hp : null), alive: (m.enemies || []).filter((e) => e.userData.foe && e.userData.foe.alive).length, chasing: (m.enemies || []).filter((e) => e.userData.foe && e.userData.foe.alive && e.userData.foe.state !== 'idle').length }); })); break;
    case 'pc': await p.evaluate((t) => window.__sme.openPC(t || undefined), arg); await sleep(600); await p.evaluate(() => { const b = document.getElementById('pcboot'); if (b && b.style.display === 'flex') b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await sleep(1200); break; // skip the Kaasdows boot splash (first open of a day)
    case 'closepc': await p.evaluate(() => window.__sme.closePC()); await sleep(500); break;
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
  if (opt.save !== 'fresh' && opt.save !== 'none') {
    const raw = JSON.parse(readFileSync(resolve(opt.save), 'utf8')), sv = JSON.stringify(raw.save && raw.save.state ? raw.save : raw); // dev/saves wrap the save in {name, about, save}
    await ctx.addInitScript((s) => { if (!sessionStorage.getItem('smeLoaded')) { sessionStorage.setItem('smeLoaded', '1'); localStorage.setItem('spiceMasterEddy.save', s); } }, sv);
  } else await ctx.addInitScript(() => { if (!sessionStorage.getItem('smeLoaded')) { sessionStorage.setItem('smeLoaded', '1'); localStorage.clear(); } });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => err('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) err('console: ' + m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${port}/index.html`);
  await waitFor(p, () => window.__sme && window.__sme.state, 180000); await sleep(4000);
  if (opt.save === 'fresh') { // new game, then past Chapter 0's talk and the tutorial into free play
    await p.keyboard.press('KeyN'); await sleep(1500); await p.keyboard.press('KeyJ'); await sleep(3000); await dialogue(p);
    await p.evaluate(() => { const S = window.__sme; S.tutorial.skipAll(); S.state.step = 'free'; });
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
