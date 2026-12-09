#!/usr/bin/env node
// Driver for Spice Master Eddy (browser-game/): serves the game, boots it in headless Chromium (Playwright),
// loads a save (or a fresh game past the tutorial) and runs steps. Run from the repo root:
//   node .claude/skills/run-spicemaster-game/driver.mjs [options] [step ...]
// Options: --tablet (OnePlus Pad 3, 1203x860 touch) | --phone | default PC 1280x800; --hd (deviceScaleFactor 2, for screenshots a person sees);
//          --save <file|fresh|none> (default browser-game/dev/saves/current-v2.json); --out <dir> (default /tmp/sme-shots); --port <n>.
// Steps (in order): state · shot:NAME · wait:MS · key:CODE[:HOLDMS] · eval:JS (S = window.__sme) · day[:N] · raid:LEVEL · raidstate ·
//          pc[:TAB] · closepc · tap:X,Y · repl (more steps from stdin, one per line; for tmux).
// Exit code 1 if the page threw (pageerror or console.error), with the messages printed.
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
async function dialogue(p) { for (let i = 0; i < 200; i++) { const more = await p.evaluate(() => { const S = window.__sme; if (S.state.inDialogue) { S.nextLine(); return true; } return false; }); if (!more) return; await sleep(120); } }

const summary = (p) => p.evaluate(async () => {
  const S = window.__sme, st = S.state, e = st.econ || {}, m = S.mission;
  let rank = null; try { rank = (await import('/js/economy.js')).rankOf(e.rep).name; } catch (x) { /* rankOf is a module export, not on S.econ */ }
  return { step: st.step, day: e.day, money: st.money, rep: Math.round(e.rep || 0), rank, raids: st.raids, owned: Object.keys(st.owned || {}).length, naknik: st.naknik, inDialogue: !!st.inDialogue, raid: m && m.active ? { alive: (m.enemies || []).filter((e) => e.userData.foe && e.userData.foe.alive).length } : null };
});

async function run(p, step) {
  const [cmd, ...rest] = step.split(':'), arg = rest.join(':');
  switch (cmd) {
    case 'state': log('state', JSON.stringify(await summary(p))); break;
    case 'shot': { const f = resolve(opt.out, (arg || 'shot') + '.png'); await p.screenshot({ path: f }); log('shot', f); break; }
    case 'wait': await sleep(+arg || 1000); break;
    case 'key': { const [code, hold] = arg.split(':'); if (hold) { await p.keyboard.down(code); await sleep(+hold); await p.keyboard.up(code); } else await p.keyboard.press(code); await sleep(150); break; }
    case 'eval': { const r = await p.evaluate((src) => { const S = window.__sme; const v = (0, eval)(`(S) => (${src})`)(S); try { return JSON.stringify(v); } catch (x) { return String(v); } }, arg); log('eval', r); break; }
    case 'day': for (let i = 0; i < (+arg || 1); i++) { await p.evaluate(() => window.__sme.econ.endDay()); await sleep(1500); await dialogue(p); } log('day', JSON.stringify(await summary(p))); break;
    case 'raid': {
      await p.evaluate((id) => window.__sme.startLevel(id), arg || 'kroketkade');
      await waitFor(p, () => window.__sme.mission.active, 60000);
      for (let i = 0; i < 6; i++) { await p.keyboard.press('KeyE'); await sleep(700); } // skip the drive-in and the level title
      await dialogue(p); await toTouch(p); await sleep(2500); log('raid', arg || 'kroketkade', JSON.stringify(await summary(p))); break; // M doesn't expose the level id: we print the one we asked for
    }
    case 'raidstate': log('raidstate', await p.evaluate(() => { const S = window.__sme, m = S.mission; return JSON.stringify({ active: !!m.active, hp: S.state.hp ?? (m.debugP ? m.debugP().hp : null), alive: (m.enemies || []).filter((e) => e.userData.foe && e.userData.foe.alive).length, chasing: (m.enemies || []).filter((e) => e.userData.foe && e.userData.foe.alive && e.userData.foe.state !== 'idle').length }); })); break;
    case 'pc': await p.evaluate((t) => window.__sme.openPC(t || undefined), arg); await sleep(600); await p.evaluate(() => { const b = document.getElementById('pcboot'); if (b && b.style.display === 'flex') b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); }); await sleep(1200); break; // skip the Kaasdows boot splash (first open of a day)
    case 'closepc': await p.evaluate(() => window.__sme.closePC()); await sleep(500); break;
    case 'tap': { const [x, y] = arg.split(',').map(Number); await touchAt(p, x, y); break; } // a real touch (CDP), not a mouse click
    case 'repl': {
      const rl = readline.createInterface({ input: process.stdin, terminal: false }); log('repl ready: one step per line (e.g. shot:x, eval:S.state.money, day, raid:spekbuurt); "quit" ends');
      for await (const line of rl) { const s = line.trim(); if (!s) continue; if (s === 'quit') break; try { await run(p, s); } catch (x) { log('error', x.message); } log('ok'); }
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
  p.on('pageerror', (e) => errs.push('pageerror: ' + String(e).slice(0, 300)));
  p.on('console', (m) => { if (m.type() === 'error' && !/favicon|404/.test(m.text())) errs.push('console: ' + m.text().slice(0, 300)); });
  await p.goto(`http://127.0.0.1:${port}/index.html`);
  await waitFor(p, () => window.__sme && window.__sme.state, 180000); await sleep(4000);
  if (opt.save === 'fresh') { // new game, then past Chapter 0's talk and the tutorial into free play
    await p.keyboard.press('KeyN'); await sleep(1500); await p.keyboard.press('KeyJ'); await sleep(3000); await dialogue(p);
    await p.evaluate(() => { const S = window.__sme; S.tutorial.skipAll(); S.state.step = 'free'; });
  } else if (opt.save !== 'none') { await p.keyboard.press('Enter'); await sleep(6000); await dialogue(p); } // "continue" on the title
  await toTouch(p);
  for (const s of steps) await run(p, s);
} catch (x) { errs.push('driver: ' + x.message); }
finally { if (browser) await browser.close(); srv.kill(); }
if (errs.length) { log('ERRORS (' + errs.length + ')'); for (const e of errs.slice(0, 20)) log(' ', e); process.exit(1); }
log('no page errors');
process.exit(0);
