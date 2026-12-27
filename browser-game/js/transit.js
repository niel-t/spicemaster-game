// Map transitions (2026-12-04): one cover for every jump between places. Street ↔ district, the A10 and the other
// snelwegen, raids, the interiors (woning, shops, Pa's house, Henk's office, De Hal) and Schiptagat all go through here.
//
// The old fades (one copy per module) went black, built the new place, and faded back 60-120 ms later, so the first
// frames of the new place (shaders compiling, textures uploading, shadow maps) played out as a frozen picture or a stutter
// in full view. Here the cover stays up until the new place is warm: the game keeps drawing behind it (that is where the
// shaders compile and the textures upload) until two frames in a row come at the device's own pace with nothing new
// uploaded (smoothFrames). Only then does it lift. (Not renderer.compileAsync: it walks hidden objects too, so every
// mission level would compile against street lights.)
//
// Big jumps (a district, the snelweg, a raid, the airport) get a loading card: where you are going, a little painted
// Kaasland vignette, a spinner and a tip. A card stays up at least long enough to read the name. Small hops (a door into
// a shop) are a plain fade; if one turns out slow anyway, the card appears with whatever label it was given.
//
//   transit.setup({ warm: () => Promise, wide: () => void, info: () => renderer.info })    optional warm-up steps (wide: one wide-angle draw; info: upload counts for the lift)
//   transit.go(fn, opts) -> Promise                              cover, run fn (may return a promise), warm, lift
//     opts.card  { kicker, title, sub, theme, tip, min }          show the loading card from the start
//     opts.label 'Pandjeshuis Spasibo'                            title for the card if a small hop turns out slow
//     opts.hold  extra ms to keep the cover after warming
//   fadeTo(fn, hold) -> transit.go(fn, { hold })                 drop-in for the old module fades
//
// A go() while the cover is already up runs inline (one jump often starts another: wijk → rit → enterRing), so there is
// never a second fade on top of the first.

import { IS_PHONE } from './mobile.js';

const FADE_MS = 330;
const CARD_MIN = IS_PHONE ? 1500 : 1250; // ms the card stays up at the least, so the name can be read
const AUTO_CARD = 420; // a small hop still covering after this long gets the card
const SMOOTH = IS_PHONE ? 70 : 48; // a frame faster than this (ms) counts as smooth whatever the device's pace
const STEADY = 1.5; // ...and so does one under 1.5x the quickest covered frame: the device's own pace, not a fixed 48 ms that SwiftShader never met and a fast tablet met too early (playtest 2026-12-12 R6)
const FRAME_CAP = IS_PHONE ? 4000 : 2500; // never wait longer than this for smooth frames

let deps = { warm: null };
let phase = 'idle'; // idle | in | covered | out
let el = null, cardEl = null, artEl = null, queue = Promise.resolve();

const TIPS = {
  drive: ['Press <b>C</b> for cruise control, <b>+</b> and <b>−</b> to set it. Handy past a flitspaal.', 'Max <b>100</b> on the A10, 120 on the A4 and the A6. A flitser knows the difference.', 'The snelweg politie does not follow you off the A10. Any afrit is a way out.', 'The afrit is always on the <b>right</b>. Miss it and the knooppunt costs you fifteen seconds.', 'Honk (<b>H</b>) at a flitser in earshot: Eddy rants, and there is a claxonbonus in it.', 'Trucks keep right. The works close a lane. Plan your gap early.', '<b>B</b> drops a banana. The car behind you will not enjoy it.', 'Mo\'s turbo takes the begrenzer out. The CJIB will notice.'],
  wijk: ['Every joint has its own door. Walk up and knock.', 'The way back to the A10 is where you came in: the yellow patch at the west end of the first street.', 'Park in a bay. The scan car writes tickets, two open tickets and they clamp the van.', 'Your own van comes along: <b>E</b> at the Oofmobiel and drive it through the district.', 'Shops keep their own hours. Most are shut at night.', 'Keep the Maboota holstered in public. Somebody always calls Bakker.'],
  raid: ['The faint floor cones show where they look. A small mark over a head: he has nearly seen you.', 'Counters, bars and racks stop bullets. Tables and sofas don\'t.', 'Stand still for accurate shots. Running throws your aim off.', 'Run into a door to swing it. A fast door knocks people flat.', 'The Maboota is quiet. Gunshots wake up the whole floor.', 'Press <b>R</b> while reloading and hit the green window for an instant reload.'],
  air: ['Yellow bay at Aankomst to pick up, blue bay at Vertrek to drop off.', 'Kiss &amp; Ride is free. P1 Kort Parkeren is not.', 'The A4 oprit home is at the far end of the forecourt.'],
  home: ['Sleep ends the day. Your Naknikim mix overnight and the clients pay in the morning.', 'A raid takes the whole day. Deliveries and warehouse work fit in one.', 'Orders arrive two days later. Express is one day, at a price.', 'Pa\'s rule number one: never sell the good stuff to Nabil.', 'Krant voor het Kaasvolk on the PC: weather, the Snackbarbarometer and you.'],
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export function tipFor(kind) { return pick(TIPS[kind] || TIPS.home); }

const CSS = `
#smeTransit{position:fixed;inset:0;z-index:45;background:#120a04;opacity:0;pointer-events:none;transition:opacity ${FADE_MS}ms ease;display:grid;place-items:center}
#smeTransit.on{opacity:1;pointer-events:auto}
#smeTransit .tcard{display:none;width:min(440px,88vw);box-sizing:border-box;padding:14px 16px 14px;border-radius:14px;text-align:center;color:#f3e6c8;background:linear-gradient(180deg,#4a2e1a,#2e1c10);box-shadow:0 0 0 2px #7a4a26,0 14px 40px rgba(0,0,0,.55);transform:translateY(6px) scale(.98);transition:transform .35s ease}
#smeTransit.card .tcard{display:block}
#smeTransit.on.card .tcard{transform:none}
#smeTransit canvas{display:block;width:100%;height:auto;aspect-ratio:3/1;border-radius:9px;box-shadow:0 0 0 2px #7a4a26,inset 0 0 0 1px rgba(0,0,0,.4);background:#2e1c10}
#smeTransit .tk{margin-top:11px;font:700 12px "Rubik",Arial,sans-serif;letter-spacing:3px;color:#e9d3a0;text-transform:uppercase;opacity:.85}
#smeTransit .tt{margin-top:3px;font:400 clamp(24px,7vw,36px)/1.05 "Bungee","Arial Black",Impact,sans-serif;letter-spacing:1px;color:#f2c14e;text-shadow:2px 2px 0 #b5442a,4px 4px 0 #2a170c;text-transform:uppercase;overflow-wrap:break-word}
#smeTransit .ts{margin-top:5px;font:italic 500 14px "Rubik",Arial,sans-serif;color:#e9d3a0;min-height:1.2em}
#smeTransit .tb{position:relative;height:8px;margin:12px 6px 0;border-radius:6px;background:rgba(0,0,0,.35);box-shadow:inset 0 1px 2px rgba(0,0,0,.5);overflow:hidden}
#smeTransit .tb b{position:absolute;left:0;top:0;bottom:0;width:34%;border-radius:6px;background:linear-gradient(180deg,#f6d36a,#e8a33d 55%,#b5442a);animation:tSlide 1.15s ease-in-out infinite alternate;will-change:transform}
@keyframes tSlide{from{transform:translateX(-10%)}to{transform:translateX(205%)}}
#smeTransit .tp{margin-top:10px;font:500 13px/1.35 "Rubik",Arial,sans-serif;color:#d9c49a;min-height:2.7em}
#smeTransit .tp i{font-style:normal;font-weight:700;color:#f2c14e;letter-spacing:1px;margin-right:6px}
html.aero #smeTransit{background:radial-gradient(circle at 50% 46%,#fff0c8 0%,#f2b84b 22%,#c2601e 52%,#5a2410 80%,#24120a 100%)}
html.aero #smeTransit .tcard{background:linear-gradient(180deg,rgba(90,56,30,.72),rgba(46,28,16,.82) 50%,rgba(30,18,10,.88) 51%,rgba(46,28,16,.84));border:1px solid rgba(255,230,180,.55);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 14px 40px rgba(40,14,4,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
html.aero #smeTransit canvas{box-shadow:0 0 0 1px rgba(255,236,190,.7),0 3px 10px rgba(0,0,0,.35)}
html.aero #smeTransit .tb{border:1px solid rgba(255,240,210,.6);border-radius:999px;background:linear-gradient(180deg,rgba(0,0,0,.5),rgba(255,255,255,.12))}
html.aero #smeTransit .tb b{border-radius:999px;background:var(--ag-gel,linear-gradient(180deg,#fff1c8,#f2b84b 49%,#df8d1c 51%,#ffc865));box-shadow:inset 0 1px 0 rgba(255,255,255,.7)}
@media (max-height:460px){#smeTransit canvas{display:none}#smeTransit .tcard{padding-top:10px}}
@media (prefers-reduced-motion:reduce){#smeTransit .tb b{animation:none;width:100%}}
`;

function ensure() {
  if (el) return;
  const st = document.createElement('style'); st.id = 'smeTransitCss'; st.textContent = CSS; document.head.appendChild(st);
  el = document.createElement('div'); el.id = 'smeTransit'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
  el.innerHTML = '<div class="tcard"><canvas width="480" height="160"></canvas><div class="tk"></div><div class="tt"></div><div class="ts"></div><div class="tb"><b></b></div><div class="tp"></div></div>';
  document.body.appendChild(el); cardEl = el.querySelector('.tcard'); artEl = el.querySelector('canvas');
}

// ---------------------------------------------------------------- the painted vignette (one canvas, redrawn per card)
const THEMES = {
  home: { sky: ['#f6c978', '#e98a4a'], water: '#3d5a66', houses: [0x8a4a32, 0x6e3a2a, 0x9a5a3a, 0x5a3a2e, 0xa0644a], kind: 'canal' },
  lampas: { sky: ['#f2d08a', '#d8783e'], water: '#405c64', houses: [0x8a4a32, 0x7a3a2a, 0x5a3426, 0x9a5a3a, 0xb8a080], kind: 'canal', sign: 'FRITUUR' },
  nosh: { sky: ['#cfe6f2', '#f2c8d0'], water: '#5a8090', houses: [0xf2c8d0, 0xcfe8d8, 0xf6e7b0, 0xc8dcf2, 0xe8d0f0], kind: 'canal', sign: 'HAVERMELK' },
  docks: { sky: ['#8a96a4', '#3a4450'], water: '#283640', houses: [0x3a4450, 0x4a4038, 0x2e3a44, 0x5a5048], kind: 'docks' },
  sand: { sky: ['#f6deaa', '#e0a060'], water: '#4a6470', houses: [0xc87848, 0xd8a868, 0xa06040, 0xe8d2a0, 0x8a5a3a], kind: 'canal', sign: 'THEEHUIS' },
  pijp: { sky: ['#f4d8a0', '#e08c5a'], water: '#3d5a66', houses: [0x8a4a3a, 0x9a5a44, 0x6a3a30, 0x7a4a38, 0xa0644a], kind: 'market' },
  haag: { sky: ['#dfe8ee', '#a8bccc'], water: '#4a6a78', houses: [0xf2efe6, 0xe8e2d2, 0xd8d4c8, 0xc8a080, 0xf4f2ec], kind: 'canal', sign: 'BRASSERIE' },
  almere: { sky: ['#cfe2ee', '#a8c8dc'], water: '#5a7a88', houses: [0xe8d8a8, 0xd8c8a0, 0xc8b898, 0xe0d0b8], kind: 'polder' },
  air: { sky: ['#bcd8ee', '#7fa8cc'], water: '#5a6a72', houses: [], kind: 'air' },
  snelweg: { sky: ['#f2c070', '#c8603a'], water: '#3a3a3e', houses: [], kind: 'road' },
  raid: { sky: ['#2a1e3a', '#120a1a'], water: '#141a24', houses: [0x3a2a2a, 0x2a2430, 0x40302a, 0x2e2a36], kind: 'night' },
  room: { sky: ['#f6c978', '#e98a4a'], water: '#3d5a66', houses: [0x8a4a32, 0x6e3a2a, 0x9a5a3a], kind: 'canal' },
};
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
function shade(c, k) { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(r)},${f(g)},${f(b)})`; }

function paint(themeKey, seedStr) {
  const T = THEMES[themeKey] || THEMES.home, cv = artEl, g = cv.getContext('2d'), W = cv.width, H = cv.height;
  let s = 7; for (const ch of String(seedStr || themeKey)) s = (s * 31 + ch.charCodeAt(0)) % 2147483647; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const sky = g.createLinearGradient(0, 0, 0, H * 0.72); sky.addColorStop(0, T.sky[0]); sky.addColorStop(1, T.sky[1]); g.fillStyle = sky; g.fillRect(0, 0, W, H);
  const night = T.kind === 'night';
  if (night) { g.fillStyle = 'rgba(255,240,200,.8)'; for (let i = 0; i < 40; i++) g.fillRect(rnd() * W, rnd() * H * 0.45, 1.2, 1.2); g.fillStyle = '#f0e6c8'; g.beginPath(); g.arc(W * 0.82, 30, 13, 0, 7); g.fill(); }
  else { g.fillStyle = 'rgba(255,248,225,.55)'; g.beginPath(); g.arc(W * 0.8, 36, 18, 0, 7); g.fill(); for (let i = 0; i < 3; i++) { const cx = rnd() * W, cy = 18 + rnd() * 30; g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(cx, cy, 34, 8, 0, 0, 7); g.ellipse(cx + 18, cy - 5, 20, 8, 0, 0, 7); g.fill(); } }
  const base = H * 0.72;
  if (T.kind === 'road') { // the A10: asphalt in perspective, a blue gantry, a van's tail lights
    g.fillStyle = '#6a7a58'; g.fillRect(0, base - 18, W, 18);
    g.fillStyle = '#3a3a40'; g.beginPath(); g.moveTo(W * 0.46, base - 18); g.lineTo(W * 0.54, base - 18); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill();
    g.strokeStyle = '#f2f0e8'; g.lineWidth = 2; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(W * 0.5 + k * W * 0.012, base - 18); g.lineTo(W * 0.5 + k * W * 0.3, H); g.stroke(); }
    g.setLineDash([8, 10]); g.beginPath(); g.moveTo(W * 0.5, base - 18); g.lineTo(W * 0.5, H); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#9aa0a8'; g.fillRect(W * 0.22, 26, 4, base - 30); g.fillRect(W * 0.78 - 4, 26, 4, base - 30); g.fillRect(W * 0.22, 26, W * 0.56, 4);
    g.fillStyle = '#1f4fa0'; g.fillRect(W * 0.27, 32, W * 0.2, 30); g.fillRect(W * 0.53, 32, W * 0.2, 30);
    g.fillStyle = '#e8eef8'; g.font = 'bold 15px Rubik, Arial, sans-serif'; g.textAlign = 'center'; const [road, dir] = String(seedStr || 'A10|CENTRUM').split('|'); g.fillText(road, W * 0.37, 52); g.font = `bold ${dir && dir.length > 10 ? 11 : 14}px Rubik, Arial, sans-serif`; g.fillText((dir || 'CENTRUM').toUpperCase(), W * 0.63, 52);
    g.fillStyle = '#e8e4da'; g.fillRect(W * 0.46, H - 34, W * 0.08, 22); g.fillStyle = '#d42a1a'; g.fillRect(W * 0.462, H - 20, 6, 4); g.fillRect(W * 0.528, H - 20, 6, 4);
    return;
  }
  if (T.kind === 'air') { // Schiptagat: the tower, a terminal, a plane climbing out
    g.fillStyle = '#7a8a6a'; g.fillRect(0, base, W, H - base); g.fillStyle = '#4a4e54'; g.fillRect(0, base + 14, W, 14); g.strokeStyle = '#f2f0e8'; g.setLineDash([12, 12]); g.beginPath(); g.moveTo(0, base + 21); g.lineTo(W, base + 21); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#d8dce0'; g.fillRect(W * 0.08, base - 30, W * 0.5, 30); g.fillStyle = '#6a8aa8'; for (let x = W * 0.1; x < W * 0.56; x += 12) g.fillRect(x, base - 24, 8, 10);
    g.fillStyle = '#1f3a8a'; g.fillRect(W * 0.08, base - 34, W * 0.5, 5);
    g.fillStyle = '#c8ccd0'; g.fillRect(W * 0.7, base - 80, 10, 80); g.fillStyle = '#5a7a98'; g.fillRect(W * 0.7 - 9, base - 96, 28, 16); g.fillStyle = '#c8ccd0'; g.fillRect(W * 0.7 - 11, base - 100, 32, 5);
    g.save(); g.translate(W * 0.33, 40); g.rotate(-0.18); g.fillStyle = '#f4f6f8'; g.beginPath(); g.ellipse(0, 0, 40, 6, 0, 0, 7); g.fill(); g.fillStyle = '#1f3a8a'; g.beginPath(); g.moveTo(-6, 0); g.lineTo(-22, 18); g.lineTo(-14, 18); g.lineTo(8, 0); g.fill(); g.beginPath(); g.moveTo(-34, -2); g.lineTo(-42, -14); g.lineTo(-36, -14); g.lineTo(-26, -3); g.fill(); g.restore();
    return;
  }
  if (T.kind === 'polder') { // Almere: flat, tidy, a wind turbine and a woonboulevard
    g.fillStyle = '#8aa860'; g.fillRect(0, base - 6, W, H - base + 6);
    for (let i = 0, x = 6; x < W; i++) { const w = 60 + rnd() * 50, h = 22 + rnd() * 26, c = T.houses[i % T.houses.length]; g.fillStyle = hex(c); g.fillRect(x, base - h, w, h); g.fillStyle = shade(c, 0.7); g.fillRect(x, base - h, w, 4); g.fillStyle = '#5a7a98'; for (let wx = x + 6; wx < x + w - 8; wx += 12) g.fillRect(wx, base - h + 10, 7, 6); x += w + 10 + rnd() * 20; }
    g.strokeStyle = '#f2f4f6'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.86, base - 4); g.lineTo(W * 0.86, base - 90); g.stroke(); g.lineWidth = 2.5; for (let k = 0; k < 3; k++) { const a = 0.4 + k * 2.094; g.beginPath(); g.moveTo(W * 0.86, base - 90); g.lineTo(W * 0.86 + Math.cos(a) * 34, base - 90 + Math.sin(a) * 34); g.stroke(); }
    g.fillStyle = T.water; g.fillRect(0, H - 22, W, 22);
    return;
  }
  // canal city (also the docks, the market and the raid at night): a row of gabled houses on a quay, mirrored in the gracht
  let x = -6 - rnd() * 20;
  while (x < W) {
    const docks = T.kind === 'docks', w = docks ? 46 + rnd() * 30 : 24 + rnd() * 16, h = docks ? 46 + rnd() * 24 : 50 + rnd() * 40, c = T.houses[Math.floor(rnd() * T.houses.length)] || 0x8a4a32, top = base - h;
    g.fillStyle = hex(c); g.fillRect(x, top, w, h);
    const gable = docks ? 0 : Math.floor(rnd() * 4); g.beginPath(); // 0 flat/warehouse, 1 spout, 2 step, 3 bell
    if (gable === 1) { g.moveTo(x, top); g.lineTo(x + w / 2, top - 14); g.lineTo(x + w, top); }
    else if (gable === 2) { const st = w / 6; g.moveTo(x, top); for (let k = 0; k < 3; k++) { g.lineTo(x + st * k, top - 5 * (k + 1)); g.lineTo(x + st * (k + 1), top - 5 * (k + 1)); } for (let k = 2; k >= 0; k--) { g.lineTo(x + w - st * (k + 1), top - 5 * (k + 1)); g.lineTo(x + w - st * k, top - 5 * (k + 1)); } g.lineTo(x + w, top); }
    else if (gable === 3) { g.moveTo(x, top); g.quadraticCurveTo(x + 2, top - 12, x + w * 0.3, top - 12); g.lineTo(x + w * 0.35, top - 20); g.lineTo(x + w * 0.65, top - 20); g.lineTo(x + w * 0.7, top - 12); g.quadraticCurveTo(x + w - 2, top - 12, x + w, top); }
    else { g.moveTo(x, top); g.lineTo(x + w, top); g.lineTo(x + w, top - 4); g.lineTo(x, top - 4); }
    g.fill();
    if (gable) { g.fillStyle = '#efe6d2'; g.fillRect(x + w / 2 - 1, top - (gable === 3 ? 20 : 10), 2, 6); } // the hijsbalk
    const lit = night ? 0.35 : 0;
    for (let wy = top + 8; wy < base - 16; wy += 13) for (let wx = x + 4; wx < x + w - 7; wx += 9) { g.fillStyle = rnd() < lit ? '#ffd27a' : night ? '#1a1c28' : '#2e3e4a'; g.fillRect(wx, wy, 5, 8); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(wx, wy, 5, 1); }
    if (docks) { g.fillStyle = shade(c, 0.65); g.fillRect(x + w / 2 - 7, base - 18, 14, 18); }
    else { g.fillStyle = shade(c, 0.55); g.fillRect(x + w / 2 - 3, base - 12, 6, 12); }
    x += w + (docks ? 4 : 0);
  }
  if (T.kind === 'docks') { g.strokeStyle = '#d8a030'; g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.72, base); g.lineTo(W * 0.72, 26); g.lineTo(W * 0.96, 26); g.moveTo(W * 0.72, 40); g.lineTo(W * 0.6, 26); g.stroke(); g.lineWidth = 1; g.beginPath(); g.moveTo(W * 0.92, 26); g.lineTo(W * 0.92, 60); g.stroke(); }
  if (T.kind === 'market') { const cols = ['#c8402a', '#f2f0e8', '#2a6a3a', '#f2c14e']; for (let i = 0; i < 8; i++) { const mx = 14 + i * 58; g.fillStyle = cols[i % 4]; g.beginPath(); g.moveTo(mx, base - 14); g.lineTo(mx + 40, base - 14); g.lineTo(mx + 46, base - 4); g.lineTo(mx - 6, base - 4); g.fill(); } }
  if (night) { g.fillStyle = 'rgba(232,60,40,.45)'; g.beginPath(); g.arc(W * 0.5, base - 6, 26, 0, 7); g.fill(); g.fillStyle = '#ffcf6a'; g.fillRect(W * 0.5 - 5, base - 14, 10, 14); g.fillStyle = 'rgba(60,110,255,.35)'; g.beginPath(); g.arc(W * 0.2, base - 4, 18, 0, 7); g.fill(); }
  if (T.sign) { g.font = 'bold 10px Rubik, Arial, sans-serif'; const tw = g.measureText(T.sign).width + 10; g.fillStyle = '#1c120a'; g.fillRect(W * 0.3, base - 30, tw, 13); g.fillStyle = '#f2c14e'; g.textAlign = 'left'; g.fillText(T.sign, W * 0.3 + 5, base - 20); }
  g.fillStyle = '#6a5a4a'; g.fillRect(0, base, W, 5); // the kade
  const wtr = g.createLinearGradient(0, base + 5, 0, H); wtr.addColorStop(0, T.water); wtr.addColorStop(1, shade(parseInt(T.water.slice(1), 16), 0.6)); g.fillStyle = wtr; g.fillRect(0, base + 5, W, H - base - 5);
  g.save(); g.globalAlpha = 0.22; g.translate(0, base * 2 + 10); g.scale(1, -1); g.drawImage(cv, 0, 0, W, base, 0, base * 0.55, W, base * 0.45); g.restore(); // a squashed reflection
  g.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 14; i++) g.fillRect(rnd() * W, base + 10 + rnd() * (H - base - 14), 10 + rnd() * 18, 1.4);
  if (T.kind !== 'docks') { g.strokeStyle = '#3a2a1e'; g.lineWidth = 5; g.beginPath(); g.arc(W * 0.12, H + 12, 34, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); } // a brug at the edge
}

function showCard(c) {
  ensure();
  el.querySelector('.tk').innerHTML = c.kicker || '';
  { const tt = el.querySelector('.tt'), n = Math.max(...String(c.title || '').split(/\s+/).map((w) => w.length)); tt.textContent = c.title || ''; // a long single word (Kipkruidenkwartier) gets a smaller size, never a break mid-word
    tt.style.fontSize = n > 15 ? 'clamp(18px,5vw,27px)' : n > 11 ? 'clamp(21px,6vw,31px)' : ''; }
  el.querySelector('.ts').innerHTML = c.sub || '';
  el.querySelector('.tp').innerHTML = c.tip === '' ? '' : `<i>TIP</i>${c.tip || tipFor(c.tips || (c.theme === 'snelweg' ? 'drive' : c.theme === 'raid' ? 'raid' : c.theme === 'air' ? 'air' : c.theme === 'home' || c.theme === 'room' ? 'home' : 'wijk'))}`;
  try { paint(c.theme || 'home', c.art || c.title); } catch (e) { /* a vignette is decoration */ }
  el.classList.add('card');
}

const frame = () => new Promise((r) => { let done = false; const f = (raf) => { if (!done) { done = true; r(raf); } }; requestAnimationFrame(() => f(true)); setTimeout(() => f(false), 250); }); // a hidden tab has no frames (resolves false on the timeout)
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// let the game draw behind the cover until it runs at its own pace: two frames in a row under the smooth mark (48 ms, or 1.5x
// the quickest frame so far: not a median, which the 2-3 s first draws drag up) with nothing new uploaded in them
// (geometries, textures, programs unchanged), so the heavy first real draw and its uploads stay under the cover. Each lift
// goes to window.__coverLog (why: smooth = the fixed mark, steady = the device's pace, cap; the frames; ms spent building,
// warming and covered) for a check on a real tablet (playtest 2026-12-12 R6)
async function smoothFrames(cap) {
  const t0 = performance.now(), gaps = [], up = () => { const i = deps.info && deps.info(); return i ? [i.memory.geometries, i.memory.textures, (i.programs || []).length] : [0, 0, 0]; };
  let calm = 0, last = t0, m0 = up(), why = 'cap', mark = SMOOTH, fast = Infinity, end = t0 + cap;
  while (performance.now() < end) {
    const raf = await frame(), n = performance.now(); if (!raf) continue; // a timeout (a hidden tab, or a frame over 250 ms): no gap yet, the next frame's gap spans it (else a slow frame split into 250 + 20 ms and the 20 set the pace)
    const g = n - last, m = up(); last = n; gaps.push(g); if (gaps.length === 1) end = n + cap; // the cap runs from the end of the first real draw: a 3 s first draw (SwiftShader) used up the whole cap and the cover lifted on the very next frame
    fast = Math.min(fast, g); mark = Math.max(SMOOTH, fast * STEADY); calm = m[2] === m0[2] && m[1] === m0[1] && m[0] - m0[0] < 10 ? calm + 1 : 0; m0 = m; // no shader compiled, no texture, at most a few meshes: on the snelweg the van drives under the card and keeps streaming a few
    const k = gaps.length; if (k >= 3 && calm >= 2 && gaps[k - 1] < mark && gaps[k - 2] < mark) { why = gaps[k - 1] < SMOOTH && gaps[k - 2] < SMOOTH ? 'smooth' : 'steady'; break; } // (3: the first real draw is never its own yardstick)
  }
  const L = window.__coverLog || (window.__coverLog = []), e = { why, ms: Math.round(performance.now() - t0), frames: gaps.map(Math.round), mark: Math.round(mark), up: m0.join('/') }; L.push(e); if (L.length > 30) L.shift(); return e;
}

async function run(fn, o) {
  ensure();
  const t0 = performance.now();
  if (o.card) showCard(o.card); else el.classList.remove('card');
  phase = 'in'; el.classList.add('on');
  await wait(FADE_MS + 20);
  phase = 'covered';
  if (o.card) await frame(); // the card is painted before the build can block the thread
  let tc = performance.now(), cardShown = !!o.card, cardAt = o.card ? t0 : 0;
  const auto = setInterval(() => { if (!cardShown && performance.now() - tc > AUTO_CARD) { cardShown = true; cardAt = performance.now(); showCard({ kicker: 'Even geduld', title: o.label || 'Kaasland', theme: o.theme || 'home', tip: undefined }); } }, 100);
  try { await fn(); } catch (e) { console.error('transition', e); }
  const tb = performance.now();
  try { if (deps.warm) await Promise.race([deps.warm(), wait(IS_PHONE ? 9000 : 6000)]); } catch (e) { /* warm-up is an optimisation */ }
  if (deps.wide) { await frame(); try { deps.wide(); } catch (e) { /* optional */ } } // one draw with a wide lens: what is just off screen compiles and uploads now, not a second after the cover lifts
  const tw = performance.now(), log = await smoothFrames(FRAME_CAP);
  clearInterval(auto);
  if (cardShown) { const min = (o.card && o.card.min) || CARD_MIN, left = Math.max(min - (performance.now() - t0), cardAt + 700 - performance.now()); if (left > 0) await wait(left); } // a card that popped up late still stays long enough to read
  if (o.hold) await wait(o.hold);
  Object.assign(log, { to: (o.card && o.card.title) || o.label || '', build: Math.round(tb - tc), warm: Math.round(tw - tb), covered: Math.round(performance.now() - t0) }); // ms: the new place built, warmed up, and the cover in all
  phase = 'out'; el.classList.remove('on');
  await wait(FADE_MS);
  if (phase === 'out') { phase = 'idle'; el.classList.remove('card'); }
}

export const transit = {
  setup(d) { Object.assign(deps, d); ensure(); },
  get busy() { return phase !== 'idle'; },
  get covered() { return phase === 'covered'; },
  get holding() { return phase === 'in' || phase === 'covered'; }, // the world should wait (a raid's van holds back until the card lifts)
  go(fn, o = {}) {
    if (phase === 'covered') { // already behind the cover: one jump started another
      if (o.card && !el.classList.contains('card')) showCard(o.card);
      try { return Promise.resolve(fn()); } catch (e) { console.error('transition', e); return Promise.resolve(); }
    }
    const p = queue.then(() => run(fn, o)); queue = p.catch(() => {}); return p;
  },
  card: showCard,
};
export const fadeTo = (fn, hold) => transit.go(fn, hold ? { hold } : {});
