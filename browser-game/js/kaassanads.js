// Kaassan's brands and their commercials (2026-12-06, Tristan: "make the shop, the interior, the watches and the commercials more notable").
// Every house in the Horlogesalon gets its own colours, emblem and slogan, painted on canvases by hand (no real logos):
//   Rolkaas          green and gold, a crown made of cheese        "Een kroon voor elke prestatie"
//   Patat Philippe   navy and cream, a paper cone of fries          "Je bezit nooit echt een Patat Philippe. Je bakt hem voor de volgende generatie."
//   Oude Mars Pikant black and steel, the octagon with its screws   "Wie de regels wil breken, moet ze eerst beheersen"
//   Kaartier         red and gold, a box with a bow                 "Liefde, maar dan vierkant"
//   Hutspot          black and yellow, a masher                     "De kunst van het stampen"
//   Rijkaard Mild    red and carbon, a chequered flag               "Een raceauto voor je pols"
//   Kaassan          canal blue and ice, the Gouda brilliant        "Gesleepen aan de gracht sinds 1879"
// Used for: the boutique panels and totems inside, the lit posters in the shop windows, and the animated commercials on the
// video wall and the two digital mupis on the kade (one canvas each, redrawn a few times a second only while Eddy can see it).
export const BRANDS = {
  rolkaas: { name: 'ROLKAAS', sub: 'Genève · Gouda', slogan: 'Een kroon voor elke prestatie', bg: '#0b4a2c', bg2: '#06301c', fg: '#e8c86a', ink: '#f4efe0', from: 48000, emblem: 'crown',
    watch: { shape: 'round', cs: '#c8ccd2', bz: '#1e7a3a', dial: '#101012', band: '#c8ccd2' } },
  patat: { name: 'PATAT PHILIPPE', sub: 'Genève', slogan: 'Je bezit nooit echt een Patat Philippe. Je bakt hem voor de volgende generatie.', bg: '#1a2a48', bg2: '#0e1830', fg: '#efe4c8', ink: '#efe4c8', from: 285000, emblem: 'fries',
    watch: { shape: 'oct', cs: '#d0d4da', dial: '#24506a', band: '#d0d4da' } },
  omp: { name: 'OUDE MARS PIKANT', sub: 'Le Brassus de Kaas', slogan: 'Wie de regels wil breken, moet ze eerst beheersen', bg: '#16171a', bg2: '#050506', fg: '#c8ccd2', ink: '#f4f4f4', from: 190000, emblem: 'octagon',
    watch: { shape: 'oct', cs: '#c8ccd2', dial: '#1c3a6a', band: '#c8ccd2', screws: true } },
  kaartier: { name: 'Kaartier', sub: 'Parijs · Purmerend', slogan: 'Liefde, maar dan vierkant', bg: '#8a1020', bg2: '#5a0812', fg: '#e8c86a', ink: '#f8eee0', from: 34000, emblem: 'box', script: true,
    watch: { shape: 'square', cs: '#e0b848', dial: '#f4efe4', band: '#1a1210', hand: '#2a3a8a' } },
  hutspot: { name: 'HUTSPOT', sub: 'Nyon · Ommen', slogan: 'De kunst van het stampen', bg: '#141416', bg2: '#000000', fg: '#f2c81a', ink: '#f4f4f4', from: 26000, emblem: 'masher',
    watch: { shape: 'round', cs: '#1a1a1c', bz: '#3a3a40', dial: '#2e2e34', band: '#141416', hand: '#f2c81a', screws: true } },
  rijkaard: { name: 'RIJKAARD MILD', sub: 'Les Breuleux · Zandvoort', slogan: 'Een raceauto voor je pols', bg: '#b0101c', bg2: '#1a1a1c', fg: '#ffffff', ink: '#ffffff', from: 1150000, emblem: 'flag',
    watch: { shape: 'tonneau', cs: '#2a2a2e', dial: '#b8bcc4', band: '#c8202a', ice: true } },
  omekaas: { name: 'OMEKAAS', sub: 'Biel · Bolsward', slogan: 'De eerste kaas op de maan', bg: '#0e2a5a', bg2: '#06142e', fg: '#d8dde4', ink: '#f4f6f8', from: 22000, emblem: 'moon',
    watch: { shape: 'round', cs: '#c8ccd2', bz: '#141416', dial: '#141416', band: '#c8ccd2' } },
  kaassan: { name: 'KAASSAN', sub: 'Diamonds · Kaasterdam', slogan: 'Gesleepen aan de gracht sinds 1879', bg: '#14284a', bg2: '#0a1630', fg: '#f4fbff', ink: '#d8c48a', from: 9500, emblem: 'gem' },
  heren: { name: 'KAASSAN', sub: 'Heren · De Kaasslijpsel', slogan: 'Voor mannen die niets meer hoeven te bewijzen', bg: '#101018', bg2: '#000000', fg: '#f6c84a', ink: '#f4efe0', from: 9500, emblem: 'gem' },
};
export const BRAND_OF = { Omekaas: 'omekaas', Rolkaas: 'rolkaas', 'Patat Philippe': 'patat', 'Oude Mars Pikant': 'omp', Kaartier: 'kaartier', Hutspot: 'hutspot', 'Rijkaard Mild': 'rijkaard', Kaassan: 'kaassan' };
export const fmt = (n) => `W ${Math.round(n).toLocaleString('nl-NL')}`;

// ---- a watch, drawn: strap, case, bezel, dial, indices, hands at time t (seconds of the day). R = case radius in px
export function watch2D(g, cx, cy, R, w, t = 36000, tilt = 0) {
  g.save(); g.translate(cx, cy); g.rotate(tilt);
  const sh = w.shape || 'round';
  // the strap, up and down, a bit narrower than the case
  g.fillStyle = w.band; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = R * 0.05;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-R * 0.62, s * R * 0.7); g.lineTo(-R * 0.55, s * R * 2.3); g.lineTo(R * 0.55, s * R * 2.3); g.lineTo(R * 0.62, s * R * 0.7); g.closePath(); g.fill(); g.stroke();
    if (w.band === '#c8ccd2' || w.band === '#d0d4da' || w.band === '#e8c050') for (let k = 1; k < 6; k++) { g.strokeStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(-R * 0.6, s * (R * 0.7 + k * R * 0.28)); g.lineTo(R * 0.6, s * (R * 0.7 + k * R * 0.28)); g.stroke(); } }
  const path = (r) => { g.beginPath();
    if (sh === 'oct') for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    else if (sh === 'square') g.rect(-r * 0.82, -r * 1.05, r * 1.64, r * 2.1);
    else if (sh === 'tonneau') g.ellipse(0, 0, r * 0.86, r * 1.12, 0, 0, 7);
    else g.arc(0, 0, r, 0, 7);
    g.closePath(); };
  // case with a metal gradient, the bezel, the dial
  const mg = g.createLinearGradient(-R, -R, R, R); mg.addColorStop(0, '#ffffff'); mg.addColorStop(0.35, w.cs); mg.addColorStop(1, '#3a3a3a');
  path(R * 1.0); g.fillStyle = mg; g.fill(); g.lineWidth = R * 0.05; g.strokeStyle = 'rgba(0,0,0,.6)'; g.stroke();
  g.fillStyle = w.cs; g.fillRect(R * 0.92, -R * 0.12, R * 0.16, R * 0.24); // the crown
  if (w.ice) { path(R * 0.94); g.fillStyle = '#f4fbff'; g.fill(); for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; g.fillStyle = i % 2 ? '#cfe4f4' : '#ffffff'; g.beginPath(); g.arc(Math.cos(a) * R * 0.86, Math.sin(a) * R * 0.86 * (sh === 'tonneau' ? 1.25 : 1), R * 0.06, 0, 7); g.fill(); } }
  else if (w.bz) { path(R * 0.94); g.fillStyle = w.bz; g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.fillRect(Math.cos(a) * R * 0.84 - R * 0.025, Math.sin(a) * R * 0.84 - R * 0.025, R * 0.05, R * 0.05); } }
  path(R * 0.76); const dg = g.createRadialGradient(-R * 0.2, -R * 0.3, 0, 0, 0, R); dg.addColorStop(0, '#ffffff'); dg.addColorStop(0.08, w.dial); dg.addColorStop(1, w.dial); g.fillStyle = dg; g.fill();
  if (sh === 'oct' && w.screws) for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; g.fillStyle = '#f2f2f2'; g.beginPath(); g.arc(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88, R * 0.05, 0, 7); g.fill(); }
  if (sh === 'oct' && w.screws) { g.save(); path(R * 0.74); g.clip(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; for (let k = -R; k < R; k += R * 0.12) { g.beginPath(); g.moveTo(k, -R); g.lineTo(k, R); g.moveTo(-R, k); g.lineTo(R, k); g.stroke(); } g.restore(); } // the waffle dial
  const light = /^#(f|e|d|c|b)/i.test(w.dial);
  g.fillStyle = light ? '#222' : '#f4f2ec'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.save(); g.rotate(a); g.fillRect(-R * 0.025, -R * 0.68, R * 0.05, R * (i % 3 ? 0.1 : 0.16)); g.restore(); }
  const hand = (ang, len, wd, col) => { g.save(); g.rotate(ang); g.fillStyle = col; g.fillRect(-wd / 2, -len, wd, len + R * 0.1); g.restore(); };
  const h = (t / 3600) % 12, m = (t / 60) % 60, s = t % 60;
  hand(h / 12 * Math.PI * 2, R * 0.4, R * 0.09, w.hand || (light ? '#1a1a1a' : '#f4f2ec')); hand(m / 60 * Math.PI * 2, R * 0.6, R * 0.06, w.hand || (light ? '#1a1a1a' : '#f4f2ec')); hand(Math.floor(s) / 60 * Math.PI * 2, R * 0.66, R * 0.02, '#e8302a');
  g.fillStyle = '#d8b040'; g.beginPath(); g.arc(0, 0, R * 0.05, 0, 7); g.fill();
  // a glint across the glass
  g.save(); path(R * 0.76); g.clip(); const gl = g.createLinearGradient(-R, -R, R * 0.2, R * 0.2); gl.addColorStop(0, 'rgba(255,255,255,.35)'); gl.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(-R, -R, R * 2, R * 2); g.restore();
  g.restore();
}
// ---- each house's emblem (made up), centred at cx, cy, about s px wide
export function emblem(g, kind, cx, cy, s, col) {
  g.save(); g.translate(cx, cy); g.scale(s / 100, s / 100); g.fillStyle = col; g.strokeStyle = col; g.lineWidth = 5; g.lineJoin = 'round';
  if (kind === 'crown') { // a crown cut from a wheel of cheese, with holes
    g.beginPath(); g.moveTo(-46, 30); g.lineTo(-46, -14); g.lineTo(-30, 6); g.lineTo(-15, -34); g.lineTo(0, 0); g.lineTo(15, -34); g.lineTo(30, 6); g.lineTo(46, -14); g.lineTo(46, 30); g.closePath(); g.fill();
    for (const [x, y] of [[-46, -18], [-15, -38], [15, -38], [46, -18]]) { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'destination-out'; for (const [x, y, r] of [[-24, 18, 5], [4, 14, 6], [26, 20, 4], [-6, 24, 3]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over';
  } else if (kind === 'fries') { // a paper cone of patat, six fries sticking out
    for (let i = 0; i < 6; i++) { g.save(); g.rotate(-0.4 + i * 0.16); g.fillRect(-4, -48, 8, 40); g.restore(); }
    g.beginPath(); g.moveTo(-32, -12); g.lineTo(32, -12); g.lineTo(0, 46); g.closePath(); g.fill(); g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3; g.beginPath(); g.moveTo(-20, 0); g.lineTo(20, 0); g.stroke(); g.globalCompositeOperation = 'source-over';
  } else if (kind === 'octagon') {
    g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 42, Math.sin(a) * 42); } g.closePath(); g.lineWidth = 7; g.stroke();
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * 32, Math.sin(a) * 32, 4, 0, 7); g.fill(); }
    g.font = '700 30px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OMP', 0, 2);
  } else if (kind === 'box') { // a jewellery box with a bow
    g.fillRect(-36, -10, 72, 44); g.fillRect(-40, -22, 80, 14); g.globalCompositeOperation = 'destination-out'; g.fillRect(-4, -22, 8, 56); g.globalCompositeOperation = 'source-over';
    g.lineWidth = 5; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 14, -30, 14, 8, s * 0.4, 0, 7); g.stroke(); }
  } else if (kind === 'masher') { // a hutspot stamper
    g.fillRect(-5, -46, 10, 56); g.beginPath(); g.ellipse(0, -46, 12, 7, 0, 0, 7); g.fill(); g.lineWidth = 6; g.beginPath(); g.moveTo(-36, 12); g.quadraticCurveTo(0, 2, 36, 12); g.lineTo(28, 30); g.quadraticCurveTo(0, 22, -28, 30); g.closePath(); g.stroke();
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 12, 14); g.lineTo(i * 10, 28); g.stroke(); }
  } else if (kind === 'flag') { // a chequered flag on a pole
    g.fillRect(-40, -44, 6, 92); for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) if ((r + c) % 2) g.fillRect(-34 + c * 12, -44 + r * 12, 12, 12);
    g.lineWidth = 2; g.strokeRect(-34, -44, 72, 48);
  } else if (kind === 'moon') { // a crescent moon made of cheese, with its holes
    g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(18, -10, 38, 0, Math.PI * 2); g.fill();
    for (const [x, y, r] of [[-26, 10, 6], [-14, 26, 4], [-30, -12, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over';
  } else if (kind === 'gem') { // the Kaassan brilliant with its Gouda table
    g.fillStyle = '#f4fbff'; g.strokeStyle = '#8aa8c8'; g.lineWidth = 3; g.beginPath(); g.moveTo(-44, -10); g.lineTo(-24, -34); g.lineTo(24, -34); g.lineTo(44, -10); g.lineTo(0, 50); g.closePath(); g.fill(); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.moveTo(-44, -10); g.lineTo(44, -10); g.moveTo(-24, -34); g.lineTo(-12, -10); g.lineTo(0, 50); g.lineTo(12, -10); g.lineTo(24, -34); g.stroke();
    g.fillStyle = '#f6c12a'; g.beginPath(); g.moveTo(-18, -16); g.lineTo(18, -28); g.lineTo(18, -16); g.closePath(); g.fill();
  }
  g.restore();
}
export function wrap(g, text, maxW) { const out = []; let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
function nameFont(B, px) { return B.script ? `italic 700 ${px}px Georgia, "Times New Roman", serif` : `700 ${px}px Georgia, "Times New Roman", serif`; }
export function fitName(g, B, txt, maxW, px) { let s = px; do { g.font = nameFont(B, s); s -= 2; } while (g.measureText(txt).width > maxW && s > 10); }
export function sparkle(g, x, y, r, a = 1) { g.save(); g.globalAlpha = a; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.22, y - r * 0.22); g.lineTo(x + r, y); g.lineTo(x + r * 0.22, y + r * 0.22); g.lineTo(x, y + r); g.lineTo(x - r * 0.22, y + r * 0.22); g.lineTo(x - r, y); g.lineTo(x - r * 0.22, y - r * 0.22); g.closePath(); g.fill(); g.restore(); }

