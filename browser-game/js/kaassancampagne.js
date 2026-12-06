// Kaassan's campaigns (2026-12-06, Tristan: "more unique ads, and they should come from an ad type where a model poses with it").
// Every ad is the same kind of ad, the way the big houses do it: a model posing with the piece, the house's name and line, and the
// piece itself in a round inset with its price. Each house has its own campaign, with its own scene, model and pose:
//   rolkaas   a yachtsman in a navy blazer on deck, hand to his chin, the Kikker on his wrist        (sea, a sailing boat)
//   patat     a father and his son on a chesterfield, a cone of patat in father's hand              (panelled study)
//   omp       a rebel in a black turtleneck, arms crossed, the octagon on top                          (raw concrete)
//   kaartier  a woman in red, the Tenk at her cheek                                                    (a tower at dusk)
//   hutspot   a chef in whites holding up his stamper, the watch on the stamping arm                   (white tiles, a steaming pan)
//   rijkaard  a racing driver, helmet under his arm                                                    (red, chequers, speed lines)
//   kaassan   a bride-to-be touching her pendant                                                       (canal gables at dusk)
//   heren     a man in a dinner jacket, hand at his chin, the yellow Kaasslijpsel on his finger        (a single spotlight)
// Used for the shop-window posters, the boutique panels and totems inside, and the commercials on the video wall and the mupis.
import { BRANDS, watch2D, emblem, fmt, wrap, fitName, sparkle } from './kaassanads.js';

const INK = '#2a1810';
const C = {
  rolkaas: { scene: 'sea', models: [{ skin: '#e8b890', hair: '#c8a060', style: 'swept', outfit: 'blazer', col: '#1a2440', col2: '#f4f2ec', pose: 'chin', item: 'watch', stubble: 1 }] },
  patat: { scene: 'study', models: [{ skin: '#e8c0a0', hair: '#9a9a96', style: 'slick', outfit: 'suit', col: '#2a2a30', col2: '#f4f2ec', tie: '#5a1420', pose: 'hold', item: 'fries', beard: '#9a9a96' },
    { skin: '#f0c8a8', hair: '#6a4a2a', style: 'boy', outfit: 'sweater', col: '#6a8aa8', col2: '#f4f2ec', pose: 'wave', item: 'watch' }] },
  omp: { scene: 'concrete', models: [{ skin: '#c8946a', hair: '#141414', style: 'buzz', outfit: 'turtleneck', col: '#141416', pose: 'cross', item: 'watch', beard: '#141414' }] },
  kaartier: { scene: 'paris', models: [{ fem: 1, skin: '#f2d0b8', hair: '#1a1210', style: 'bob', outfit: 'dress', col: '#a8101e', pose: 'cheek', item: 'watch', lips: '#b0101c' }] },
  hutspot: { scene: 'tiles', models: [{ skin: '#d8a880', hair: '#2a1a10', style: 'slick', outfit: 'chef', col: '#f8f6f0', pose: 'raise', item: 'masher', stache: '#2a1a10' }] },
  rijkaard: { scene: 'race', models: [{ skin: '#e8c0a0', hair: '#3a2a1a', style: 'swept', outfit: 'race', col: '#c8101c', col2: '#f4f4f4', pose: 'hold', item: 'helmet' }] },
  kaassan: { scene: 'canal', models: [{ fem: 1, skin: '#e8b890', hair: '#5a3418', style: 'long', outfit: 'gown', col: '#f4f2ec', pose: 'neck', item: 'pendant', lips: '#c84a5a' }] },
  heren: { scene: 'spot', models: [{ skin: '#b8805a', hair: '#1a1410', style: 'slick', outfit: 'dinner', col: '#141418', col2: '#f4f2ec', tie: '#141418', pose: 'chin', item: 'ring', beard: '#1a1410' }] },
};
const PRODUCT = { kaassan: 'gem', heren: 'ring' }; // the rest show their house's watch in the inset

// ---- the scenes behind the model (x, y, w, h); t moves the waves, the steam, the speed lines in the commercials
function scene(g, kind, x, y, w, h, t = 0) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y);
  const grad = (a, b, c) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); if (c) { gr.addColorStop(0.6, b); gr.addColorStop(1, c); } else gr.addColorStop(1, b); return gr; };
  const lw = Math.max(1, h * 0.005);
  if (kind === 'sea') {
    g.fillStyle = grad('#bfe0e8', '#e8f2f0'); g.fillRect(0, 0, w, h); g.fillStyle = '#1e6a7a'; g.fillRect(0, h * 0.55, w, h * 0.45);
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = lw; for (let i = 0; i < 6; i++) { const yy = h * (0.6 + i * 0.04), off = (t * 20 + i * 37) % 60; g.beginPath(); for (let xx = -60 + off; xx < w; xx += 60) { g.moveTo(xx, yy); g.quadraticCurveTo(xx + 15, yy - 4, xx + 30, yy); } g.stroke(); }
    const bx = w * 0.16 + Math.sin(t * 0.3) * w * 0.03, by = h * 0.56; g.fillStyle = '#f4f2ec'; g.beginPath(); g.moveTo(bx, by - h * 0.26); g.lineTo(bx, by - h * 0.02); g.lineTo(bx + w * 0.1, by - h * 0.02); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(bx - w * 0.01, by - h * 0.22); g.lineTo(bx - w * 0.01, by - h * 0.02); g.lineTo(bx - w * 0.06, by - h * 0.02); g.closePath(); g.fill(); g.fillStyle = '#2a1a12'; g.fillRect(bx - w * 0.07, by - h * 0.015, w * 0.18, h * 0.022);
    g.fillStyle = '#8a6440'; g.fillRect(0, h * 0.84, w, h * 0.16); g.fillStyle = 'rgba(0,0,0,.2)'; for (let xx = 0; xx < w; xx += w * 0.08) g.fillRect(xx, h * 0.84, 2, h * 0.16);
  } else if (kind === 'study') {
    g.fillStyle = grad('#5a2e1a', '#3a1c10'); g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(232,200,106,.25)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) g.strokeRect(w * (0.04 + i * 0.2), h * 0.08, w * 0.16, h * 0.4);
    g.fillStyle = '#d8b878'; g.fillRect(w * 0.06, h * 0.1, w * 0.26, h * 0.22); g.fillStyle = '#6a8a5a'; g.fillRect(w * 0.08, h * 0.12, w * 0.22, h * 0.18); g.fillStyle = '#8ab0d0'; g.fillRect(w * 0.08, h * 0.12, w * 0.22, h * 0.08); // a polder in oils
    g.fillStyle = '#7a2018'; g.fillRect(0, h * 0.74, w, h * 0.26); g.fillStyle = 'rgba(0,0,0,.25)'; for (let xx = w * 0.05; xx < w; xx += w * 0.09) { g.beginPath(); g.arc(xx, h * 0.8, h * 0.01, 0, 7); g.fill(); } // the chesterfield
  } else if (kind === 'concrete') {
    g.fillStyle = grad('#a29f96', '#66645e'); g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let yy = h * 0.25; yy < h; yy += h * 0.25) { g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); g.stroke(); }
    for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.arc((i * 97) % w, (i * 53) % h, h * 0.008, 0, 7); g.fill(); }
    g.save(); g.globalAlpha = 0.16; emblem(g, 'octagon', w * 0.2, h * 0.35, w * 0.5, '#ffffff'); g.restore();
  } else if (kind === 'paris') {
    g.fillStyle = grad('#f2a878', '#c85a6a', '#5a2a4a'); g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,230,180,.7)'; g.beginPath(); g.arc(w * 0.8, h * 0.3, h * 0.07, 0, 7); g.fill();
    g.fillStyle = '#3a1a2a'; const ex = w * 0.14, ey = h * 0.78; g.beginPath(); g.moveTo(ex, ey - h * 0.55); g.lineTo(ex + w * 0.08, ey); g.lineTo(ex + w * 0.05, ey); g.lineTo(ex, ey - h * 0.2); g.lineTo(ex - w * 0.05, ey); g.lineTo(ex - w * 0.08, ey); g.closePath(); g.fill();
    for (let i = 0; i < 9; i++) g.fillRect(i * w * 0.12, h * (0.64 + (i % 3) * 0.03), w * 0.1, h * 0.4); g.fillStyle = '#1a0e14'; g.fillRect(0, h * 0.86, w, h * 0.14);
  } else if (kind === 'tiles') {
    g.fillStyle = '#f4f4f0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8d0d4'; g.lineWidth = 1.5; const ts = w * 0.08; for (let xx = 0; xx < w; xx += ts) { g.beginPath(); g.moveTo(xx, 0); g.lineTo(xx, h); g.stroke(); } for (let yy = 0; yy < h; yy += ts) { g.beginPath(); g.moveTo(0, yy); g.lineTo(w, yy); g.stroke(); }
    g.fillStyle = '#2a2a2e'; g.fillRect(0, h * 0.8, w, h * 0.2); g.fillStyle = '#8a8e94'; g.fillRect(w * 0.06, h * 0.66, w * 0.24, h * 0.14); g.beginPath(); g.ellipse(w * 0.18, h * 0.66, w * 0.12, h * 0.025, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = Math.max(2, w * 0.01); for (let i = 0; i < 3; i++) { const sx = w * (0.11 + i * 0.07), ph = t * 2 + i; g.beginPath(); g.moveTo(sx, h * 0.63); g.bezierCurveTo(sx + Math.sin(ph) * 10, h * 0.55, sx - Math.sin(ph) * 10, h * 0.5, sx, h * 0.42); g.stroke(); }
  } else if (kind === 'race') {
    g.fillStyle = grad('#c8101c', '#5a0810'); g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = Math.max(2, h * 0.012);
    for (let i = 0; i < 9; i++) { const yy = h * (0.08 + i * 0.09), xx = ((t * 400 + i * 113) % (w * 1.5)) - w * 0.3; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx + w * 0.3, yy); g.stroke(); }
    const cs = w * 0.07; for (let r = 0; r < 3; r++) for (let c = 0; c < Math.ceil(w / cs); c++) { g.fillStyle = (r + c) % 2 ? '#141414' : '#f4f4f4'; g.fillRect(c * cs, h - (3 - r) * cs, cs, cs); }
  } else if (kind === 'canal') {
    g.fillStyle = grad('#2a3a6a', '#c86a5a', '#f2b878'); g.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) { const gx = i * w * 0.14 - w * 0.02, gw = w * 0.13, gh = h * (0.32 + (i * 37 % 10) / 60), gy = h * 0.74 - gh; g.fillStyle = '#1a1a2a'; g.fillRect(gx, gy, gw, gh); g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + gw / 2, gy - h * 0.06); g.lineTo(gx + gw, gy); g.fill();
      g.fillStyle = 'rgba(255,214,120,.85)'; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) if ((i + r + c) % 3) g.fillRect(gx + gw * (0.2 + c * 0.38), gy + gh * (0.15 + r * 0.25), gw * 0.22, gh * 0.12); }
    g.fillStyle = '#1e3a5a'; g.fillRect(0, h * 0.74, w, h * 0.26); g.fillStyle = 'rgba(255,214,120,.4)'; for (let i = 0; i < 12; i++) g.fillRect((i * 71) % w, h * (0.78 + (i % 4) * 0.05), w * 0.05, 2);
  } else { // a single spotlight
    const gr = g.createRadialGradient(w * 0.55, h * 0.35, 0, w * 0.55, h * 0.35, h * 0.8); gr.addColorStop(0, '#3a3a4a'); gr.addColorStop(1, '#050508'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,240,200,.07)'; g.beginPath(); g.moveTo(w * 0.45, 0); g.lineTo(w * 0.65, 0); g.lineTo(w * 0.95, h); g.lineTo(w * 0.15, h); g.closePath(); g.fill();
  }
  g.restore();
}

// ---- a model from the waist up, drawn the Spotprent way: a big head, ink outlines, flat colour.
// cx = centre, top = crown, s = crown to waist. M = the model (above), B = the house. Returns where the piece is, for a sparkle.
export function model2D(g, cx, top, s, M, B, t = 0) {
  const u = s / 10, bob = Math.sin(t * 1.2) * 0.05, X = (v) => cx + v * u, Y = (v) => top + (v + bob) * u, lw = Math.max(1.5, u * 0.14);
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = lw;
  const shape = (pts, fill) => { g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); };
  const disc = (x, y, rx, ry, fill, rot = 0) => { g.beginPath(); g.ellipse(X(x), Y(y), rx * u, ry * u, rot, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } g.stroke(); };
  const dot = (x, y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(X(x), Y(y), r * u, 0, 7); g.fill(); };
  const fem = !!M.fem, sh = fem ? 2.3 : 2.75, open = M.outfit === 'dress' || M.outfit === 'gown';
  // the body
  shape([[-sh, 4.3], [-sh - 0.3, 10.6], [sh + 0.3, 10.6], [sh, 4.3], [0.9, 3.9], [-0.9, 3.9]], M.col);
  g.fillStyle = M.skin; g.fillRect(X(-0.7), Y(2.9), 1.4 * u, 1.2 * u); g.beginPath(); g.moveTo(X(-0.7), Y(2.9)); g.lineTo(X(-0.7), Y(4.0)); g.moveTo(X(0.7), Y(2.9)); g.lineTo(X(0.7), Y(4.0)); g.stroke();
  if (M.outfit === 'blazer' || M.outfit === 'suit' || M.outfit === 'dinner') {
    shape([[-0.9, 3.95], [0, 6.4], [0.9, 3.95]], M.col2); if (M.tie) shape([[-0.2, 4.2], [0.2, 4.2], [0.3, 6.0], [0, 6.5], [-0.3, 6.0]], M.tie);
    const lap = M.outfit === 'dinner' ? '#2e2e3a' : M.col; shape([[-0.95, 3.95], [-1.9, 4.4], [-0.6, 7.6], [0, 6.4]], lap); shape([[0.95, 3.95], [1.9, 4.4], [0.6, 7.6], [0, 6.4]], lap);
    if (M.outfit === 'blazer') for (const yy of [7.9, 9.1]) dot(0.5, yy, 0.16, '#d8b040');
    if (M.outfit === 'dinner') { shape([[-0.15, 3.95], [-0.7, 3.75], [-0.7, 4.25]], '#141418'); shape([[0.15, 3.95], [0.7, 3.75], [0.7, 4.25]], '#141418'); } // a bow tie
  } else if (M.outfit === 'turtleneck') { shape([[-1.0, 3.3], [-1.1, 4.5], [1.1, 4.5], [1.0, 3.3]], M.col); }
  else if (M.outfit === 'sweater') { shape([[-0.9, 3.95], [0, 4.9], [0.9, 3.95]], M.col2); g.strokeStyle = 'rgba(255,255,255,.3)'; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(X(-sh), Y(6 + k)); g.lineTo(X(sh), Y(6 + k)); g.stroke(); } g.strokeStyle = INK; }
  else if (open) { shape([[-1.5, 4.25], [0, 6.0], [1.5, 4.25], [1.0, 3.9], [-1.0, 3.9]], M.skin); if (M.outfit === 'dress') { shape([[-sh + 0.1, 4.3], [-1.4, 4.3], [-sh + 0.4, 5.6]], M.skin); shape([[sh - 0.1, 4.3], [1.4, 4.3], [sh - 0.4, 5.6]], M.skin); } }
  else if (M.outfit === 'chef') { for (const yy of [5.2, 6.6, 8.0]) for (const xx of [-0.7, 0.7]) dot(xx, yy, 0.15, '#2a2a2e'); shape([[-1.0, 3.5], [-1.0, 4.3], [1.0, 4.3], [1.0, 3.5]], '#f8f6f0'); }
  else if (M.outfit === 'race') { g.fillStyle = M.col2; g.fillRect(X(-0.35), Y(4.2), 0.7 * u, 6.4 * u); g.fillStyle = '#141414'; g.fillRect(X(1.0), Y(5.0), 1.2 * u, 0.6 * u); g.fillStyle = '#f2c81a'; g.fillRect(X(-2.2), Y(5.0), 1.1 * u, 0.6 * u); shape([[-1.0, 3.5], [-1.0, 4.3], [1.0, 4.3], [1.0, 3.5]], M.col); }
  // the head: hair behind, ears, face, features, hair on top
  const hy = 1.75, hrx = fem ? 1.15 : 1.25, hry = 1.5;
  if (M.style === 'long') shape([[-1.5, 0.8], [-1.95, 4.8], [-0.9, 4.3], [0.9, 4.3], [1.95, 4.8], [1.5, 0.8]], M.hair);
  if (M.style === 'bob') shape([[-1.6, 0.6], [-1.75, 3.1], [-0.9, 3.15], [0.9, 3.15], [1.75, 3.1], [1.6, 0.6]], M.hair);
  disc(-hrx * 0.95, hy + 0.15, 0.26, 0.36, M.skin); disc(hrx * 0.95, hy + 0.15, 0.26, 0.36, M.skin);
  disc(0, hy, hrx, hry, M.skin);
  if (M.stubble || M.beard) { g.save(); g.beginPath(); g.ellipse(X(0), Y(hy), hrx * u, hry * u, 0, 0, 7); g.clip(); g.fillStyle = M.beard || 'rgba(60,40,30,.25)'; g.globalAlpha = M.beard ? 0.9 : 1; g.beginPath(); g.ellipse(X(0), Y(hy + 1.3), hrx * u, 0.8 * u, 0, 0, 7); g.fill(); g.restore();
    g.fillStyle = M.skin; g.beginPath(); g.ellipse(X(0), Y(hy + 0.95), 0.42 * u, 0.18 * u, 0, 0, 7); g.fill(); }
  for (const sx of [-1, 1]) { // half-closed eyes: the model look
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(X(sx * 0.45), Y(hy - 0.05), 0.28 * u, 0.15 * u, 0, 0, 7); g.fill(); dot(sx * 0.42, hy - 0.02, 0.11, '#2a1a12');
    g.lineWidth = lw * 1.1; g.beginPath(); g.moveTo(X(sx * 0.17), Y(hy - 0.12)); g.quadraticCurveTo(X(sx * 0.45), Y(hy - 0.24), X(sx * 0.75), Y(hy - 0.08)); g.stroke();
    g.lineWidth = lw * (fem ? 1.0 : 1.8); g.beginPath(); g.moveTo(X(sx * 0.15), Y(hy - 0.45)); g.quadraticCurveTo(X(sx * 0.45), Y(hy - (sx > 0 ? 0.62 : 0.55)), X(sx * 0.8), Y(hy - 0.4)); g.stroke(); g.lineWidth = lw;
    if (fem) { g.beginPath(); g.moveTo(X(sx * 0.72), Y(hy - 0.1)); g.lineTo(X(sx * 0.88), Y(hy - 0.2)); g.stroke(); } }
  g.beginPath(); g.moveTo(X(0.05), Y(hy + 0.05)); g.quadraticCurveTo(X(fem ? 0.22 : 0.4), Y(hy + 0.58), X(-0.05), Y(hy + 0.62)); g.stroke(); // the nose (a proper Spotprent one on the men)
  if (fem) { g.fillStyle = M.lips || '#b03040'; g.beginPath(); g.ellipse(X(0), Y(hy + 0.92), 0.32 * u, 0.13 * u, 0, 0, 7); g.fill(); g.stroke(); }
  else { g.beginPath(); g.moveTo(X(-0.3), Y(hy + 0.92)); g.quadraticCurveTo(X(0), Y(hy + 0.98), X(0.32), Y(hy + 0.88)); g.stroke(); }
  if (M.stache) { g.fillStyle = M.stache; g.beginPath(); g.ellipse(X(-0.25), Y(hy + 0.76), 0.32 * u, 0.12 * u, 0.2, 0, 7); g.ellipse(X(0.25), Y(hy + 0.76), 0.32 * u, 0.12 * u, -0.2, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(220,90,80,.18)'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(X(sx * 0.7), Y(hy + 0.45), 0.25 * u, 0.15 * u, 0, 0, 7); g.fill(); }
  const top_ = { swept: [[-1.3, 1.3], [-1.35, 0.5], [-0.8, 0.0], [0.4, -0.15], [1.35, 0.35], [1.35, 1.1], [0.9, 0.55], [-0.2, 0.75], [-0.9, 0.7]], slick: [[-1.3, 1.2], [-1.25, 0.45], [-0.5, 0.1], [0.6, 0.1], [1.25, 0.45], [1.3, 1.2], [1.0, 0.6], [-1.0, 0.6]],
    buzz: [[-1.25, 1.0], [-1.1, 0.4], [0, 0.22], [1.1, 0.4], [1.25, 1.0], [0.9, 0.55], [-0.9, 0.55]], boy: [[-1.3, 1.3], [-1.3, 0.4], [-0.3, 0.1], [0.9, 0.2], [1.3, 0.8], [1.25, 1.2], [0.6, 0.7], [0.1, 0.95], [-0.4, 0.7], [-0.8, 1.0]],
    bob: [[-1.3, 1.6], [-1.2, 0.4], [0, 0.15], [1.2, 0.4], [1.3, 1.6], [1.0, 0.9], [0.2, 0.65], [-0.6, 0.9]], long: [[-1.25, 1.8], [-1.2, 0.4], [0, 0.1], [1.2, 0.4], [1.25, 1.8], [0.8, 0.8], [-0.2, 0.55], [-0.9, 0.95]] }[M.style];
  if (top_) shape(top_, M.hair);
  if (M.outfit === 'chef') { shape([[-1.0, 0.7], [-1.3, -1.2], [-0.6, -1.7], [0, -1.4], [0.6, -1.7], [1.3, -1.2], [1.0, 0.7]], '#f8f6f0'); shape([[-1.15, 0.75], [-1.15, 0.2], [1.15, 0.2], [1.15, 0.75]], '#f8f6f0'); }
  // the arms: [shoulder, elbow, wrist, hand]; the first arm shows the piece
  const P = {
    chin: [[[sh - 0.2, 4.6], [2.5, 7.6], [0.9, 3.9], [0.45, 3.1]], [[-sh + 0.2, 4.6], [-sh - 0.2, 7.8], [-sh, 10.6], null]],
    wave: [[[sh - 0.2, 4.6], [sh + 1.2, 5.8], [sh + 0.9, 2.6], [sh + 0.8, 1.8]], [[-sh + 0.2, 4.6], [-sh - 0.2, 7.8], [-sh, 10.6], null]],
    cheek: [[[sh - 0.2, 4.6], [2.4, 6.9], [1.4, 3.5], [1.1, 2.6]], [[-sh + 0.2, 4.6], [-sh - 0.1, 7.8], [-sh + 0.2, 10.6], null]],
    neck: [[[sh - 0.2, 4.6], [2.3, 7.2], [0.9, 5.2], [0.45, 4.7]], [[-sh + 0.2, 4.6], [-sh - 0.1, 7.8], [-sh + 0.2, 10.6], null]],
    cross: [[[-sh + 0.2, 4.6], [-sh - 0.2, 7.4], [1.5, 6.9], [2.1, 6.7]], [[sh - 0.2, 4.6], [sh + 0.2, 7.4], [-1.4, 7.4], [-2.0, 7.2]]],
    hold: [[[sh - 0.2, 4.6], [sh + 0.3, 7.8], [1.3, 7.5], [1.0, 6.9]], [[-sh + 0.2, 4.6], [-sh - 0.1, 7.8], [-sh + 0.2, 10.6], null]],
    raise: [[[sh - 0.2, 4.6], [sh + 1.3, 5.4], [sh + 1.1, 2.4], [sh + 1.1, 1.5]], [[-sh + 0.2, 4.6], [-sh - 0.1, 7.8], [-sh + 0.2, 10.6], null]],
  }[M.pose] || [];
  const sleeve = open ? M.skin : M.outfit === 'chef' ? '#f8f6f0' : M.col;
  const arm = ([S, E, W, Hd]) => { g.beginPath(); g.moveTo(X(S[0]), Y(S[1])); g.lineTo(X(E[0]), Y(E[1])); g.lineTo(X(W[0]), Y(W[1])); g.lineWidth = u * 1.15; g.strokeStyle = INK; g.stroke(); g.lineWidth = u * 1.15 - lw * 2; g.strokeStyle = sleeve; g.stroke(); g.lineWidth = lw; g.strokeStyle = INK;
    if (Hd) { disc(Hd[0], Hd[1], 0.55, 0.62, M.skin, Math.atan2(Hd[1] - W[1], Hd[0] - W[0]) + Math.PI / 2); g.lineWidth = lw * 0.7; for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(X(Hd[0] + k * 0.22), Y(Hd[1] - 0.35)); g.lineTo(X(Hd[0] + k * 0.22), Y(Hd[1] + 0.1)); g.stroke(); } g.lineWidth = lw; }
    return { S, E, W, Hd }; };
  if (P[1]) arm(P[1]);
  const A = P[0] ? arm(P[0]) : null;
  let at = null;
  const wristWatch = () => { if (!B.watch || !A) return; const ang = Math.atan2(-(A.W[0] - A.E[0]), A.W[1] - A.E[1]), wx = A.E[0] + (A.W[0] - A.E[0]) * 0.86, wy = A.E[1] + (A.W[1] - A.E[1]) * 0.86; watch2D(g, X(wx), Y(wy), u * 0.62, B.watch, 36000 + t * 60, ang); at = [X(wx), Y(wy)]; };
  if (A) {
    if (M.item === 'watch') wristWatch();
    if (M.item === 'ring') { const hx = A.Hd[0], hy2 = A.Hd[1] - 0.25; dot(hx, hy2, 0.2, '#e8c050'); g.fillStyle = '#f6c84a'; g.beginPath(); g.moveTo(X(hx - 0.32), Y(hy2 - 0.05)); g.lineTo(X(hx + 0.32), Y(hy2 - 0.4)); g.lineTo(X(hx + 0.32), Y(hy2 - 0.05)); g.closePath(); g.fill(); g.stroke(); at = [X(hx), Y(hy2 - 0.2)]; }
    if (M.item === 'fries') { const fx = A.Hd[0], fy = A.Hd[1] - 0.9; emblem(g, 'fries', X(fx), Y(fy), u * 1.8, '#f2c81a'); g.save(); g.translate(X(fx), Y(fy + 0.5)); g.fillStyle = '#f4f2ec'; g.beginPath(); g.moveTo(-u * 0.6, -u * 0.2); g.lineTo(u * 0.6, -u * 0.2); g.lineTo(0, u * 0.9); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    if (M.item === 'masher') { const mx = A.Hd[0], my = A.Hd[1]; g.lineWidth = u * 0.3; g.beginPath(); g.moveTo(X(mx), Y(my + 0.5)); g.lineTo(X(mx), Y(my - 2.2)); g.stroke(); g.lineWidth = lw; disc(mx, my - 2.4, 0.9, 0.35, '#c8ccd2'); wristWatch(); }
    if (M.item === 'helmet') { const mx = A.Hd[0] + 0.3, my = A.Hd[1] - 0.2; disc(mx, my, 1.5, 1.35, '#f4f4f4'); g.fillStyle = '#c8101c'; g.beginPath(); g.ellipse(X(mx), Y(my - 0.25), 1.42 * u, 0.4 * u, 0, 0, 7); g.fill(); disc(mx + 0.5, my + 0.15, 0.8, 0.45, '#1a1a2a'); wristWatch(); }
  }
  if (M.item === 'pendant') { g.strokeStyle = '#e8c050'; g.lineWidth = lw * 1.2; g.beginPath(); g.moveTo(X(-0.9), Y(3.95)); g.quadraticCurveTo(X(0), Y(5.6), X(0.9), Y(3.95)); g.stroke(); g.strokeStyle = INK; g.lineWidth = lw;
    g.fillStyle = '#f4fbff'; g.beginPath(); g.moveTo(X(0), Y(5.25)); g.lineTo(X(0.35), Y(5.6)); g.lineTo(X(0), Y(6.25)); g.lineTo(X(-0.35), Y(5.6)); g.closePath(); g.fill(); g.stroke(); at = [X(0), Y(5.7)];
    if (A) { dot(A.Hd[0], A.Hd[1] - 0.25, 0.18, '#e8e6ea'); g.fillStyle = '#f4fbff'; g.beginPath(); g.arc(X(A.Hd[0]), Y(A.Hd[1] - 0.45), 0.16 * u, 0, 7); g.fill(); g.stroke(); } } // and the solitaire on her hand
  g.restore();
  return at;
}

// ---- the piece in a round inset
function inset(g, key, x, y, r, t = 0) {
  const B = BRANDS[key], P = PRODUCT[key];
  g.save(); g.fillStyle = B.bg2; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = Math.max(2, r * 0.07); g.strokeStyle = B.fg; g.stroke(); g.beginPath(); g.arc(x, y, r * 0.94, 0, 7); g.clip();
  if (P === 'gem') emblem(g, 'gem', x, y, r * 1.2);
  else if (P === 'ring') { g.strokeStyle = '#e8c050'; g.lineWidth = r * 0.12; g.beginPath(); g.ellipse(x, y + r * 0.2, r * 0.45, r * 0.22, 0, 0, 7); g.stroke(); g.fillStyle = '#f6c84a'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x - r * 0.35, y - r * 0.05); g.lineTo(x + r * 0.35, y - r * 0.38); g.lineTo(x + r * 0.35, y - r * 0.05); g.closePath(); g.fill(); g.stroke(); }
  else watch2D(g, x, y, r * 0.42, B.watch, 36000 + t * 60, -0.3);
  g.restore();
}
function sparkles(g, at, r, t) { if (!at) return; for (let k = 0; k < 3; k++) { const ph = (t * 1.3 + k * 0.7) % 2; if (ph < 1) sparkle(g, at[0] + Math.cos(k * 2.3) * r * 1.4, at[1] + Math.sin(k * 1.7) * r, r * Math.sin(ph * Math.PI), Math.sin(ph * Math.PI)); } }
function models(g, key, W, H, dx, t, land) { // places the campaign's model(s) in a frame of W x H
  const CP = C[key], B = BRANDS[key], ms = CP.models;
  if (land) { if (ms.length === 2) { model2D(g, W * 0.64 + dx, H * 0.1, H * 1.0, ms[0], B, t); model2D(g, W * 0.87 + dx, H * 0.42, H * 0.66, ms[1], B, t); return null; } return model2D(g, W * 0.72 + dx, H * 0.06, H * 1.05, ms[0], B, t); }
  if (ms.length === 2) { model2D(g, W * 0.36 + dx, H * 0.31, H * 0.62, ms[0], B, t); model2D(g, W * 0.77 + dx, H * 0.52, H * 0.44, ms[1], B, t); return null; }
  const hat = ms[0].outfit === 'chef' ? 0.05 : 0; return model2D(g, W * 0.5 + dx, H * (0.28 + hat), H * (0.68 - hat), ms[0], B, t);
}
function header(g, B, W, H) { const band = g.createLinearGradient(0, 0, 0, H * 0.2); band.addColorStop(0, 'rgba(0,0,0,.6)'); band.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = band; g.fillRect(0, 0, W, H * 0.2);
  emblem(g, B.emblem, W / 2, H * 0.05, W * 0.12, B.fg); g.fillStyle = B.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; fitName(g, B, B.name, W * 0.86, W * 0.13); g.fillText(B.name, W / 2, H * 0.12); }

// ---- a tall poster: the campaign as a print ad, into g at x, y, w, h
export function paintPanel(g, key, x, y, w, h, o = {}) {
  const B = BRANDS[key], t = o.t || 0;
  g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  scene(g, C[key].scene, 0, 0, w, h, t); sparkles(g, models(g, key, w, h, 0, t, false), w * 0.04, t + 0.4); header(g, B, w, h);
  g.fillStyle = 'rgba(0,0,0,.62)'; g.fillRect(0, h * 0.85, w, h * 0.15); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `italic 600 ${Math.round(w * 0.05)}px Georgia, serif`;
  wrap(g, B.slogan, w * 0.9).slice(0, 2).forEach((l, i, a) => g.fillText(l, w / 2, h * (a.length > 1 ? 0.885 : 0.91) + i * w * 0.06));
  if (o.price) { inset(g, key, w * 0.8, h * 0.69, w * 0.13, t); g.fillStyle = B.fg; g.font = `700 ${Math.round(w * 0.042)}px Arial, sans-serif`; g.fillText(`vanaf ${fmt(B.from)}`, w * 0.8, h * 0.8); }
  g.strokeStyle = B.fg; g.lineWidth = Math.max(2, w * 0.01); g.strokeRect(w * 0.02, w * 0.02, w * 0.96, h - w * 0.04);
  g.restore();
}

// ---- the commercials: one campaign after another, landscape (the video wall) or portrait (the mupis). The model slides in, the
// camera eases closer, the line types itself in, the inset pops up with the price, then a cut to black and the next house.
export const ORDER = ['rolkaas', 'kaartier', 'patat', 'kaassan', 'omp', 'hutspot', 'heren', 'rijkaard'];
export function makeAds(deps, W, H, { fps = 8, portrait = false, order = ORDER, start = 0 } = {}) {
  const THREE = deps.THREE, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const SLIDE = 7; let t = start * SLIDE, acc = 1;
  function frame() {
    const k = Math.floor(t / SLIDE) % order.length, u = (t % SLIDE) / SLIDE, key = order[k], B = BRANDS[key], lt = t % SLIDE;
    const ease = 1 - Math.pow(1 - Math.min(1, u * 3.5), 3), zoom = 1 + u * 0.08, line = B.slogan.slice(0, Math.floor(B.slogan.length * Math.min(1, u * 2.5))), pop = u > 0.35 ? Math.min(1, (u - 0.35) * 6) : 0;
    const foot = key === 'kaassan' ? 'GRATIS RONDLEIDING · 9-17' : `vanaf ${fmt(B.from)} · bij Kaassan`;
    if (portrait) {
      g.save(); g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2); scene(g, C[key].scene, 0, 0, W, H, lt); sparkles(g, models(g, key, W, H, (1 - ease) * W * 0.6, lt, false), W * 0.05, lt); g.restore();
      g.globalAlpha = Math.min(1, u * 4); header(g, B, W, H); g.globalAlpha = 1;
      if (pop) inset(g, key, W * 0.8, H * 0.68, W * 0.13 * pop, lt);
      g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, H * 0.84, W, H * 0.16); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.font = `italic 600 ${Math.round(W * 0.055)}px Georgia, serif`;
      wrap(g, line, W * 0.9).slice(0, 2).forEach((l, i) => g.fillText(l, W / 2, H * 0.87 + i * W * 0.065)); g.fillStyle = B.fg; g.font = `700 ${Math.round(W * 0.04)}px Arial, sans-serif`; g.fillText(foot, W / 2, H * 0.975);
    } else {
      g.save(); g.translate(W * 0.7, H / 2); g.scale(zoom, zoom); g.translate(-W * 0.7, -H / 2); scene(g, C[key].scene, 0, 0, W, H, lt); sparkles(g, models(g, key, W, H, (1 - ease) * W * 0.5, lt, true), H * 0.06, lt); g.restore();
      const side = g.createLinearGradient(0, 0, W * 0.56, 0); side.addColorStop(0, 'rgba(0,0,0,.72)'); side.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = side; g.fillRect(0, 0, W * 0.56, H);
      g.textAlign = 'left'; g.textBaseline = 'middle'; const tx = W * 0.05;
      g.globalAlpha = Math.min(1, u * 4); emblem(g, B.emblem, tx + H * 0.07, H * 0.16, H * 0.14, B.fg); g.fillStyle = B.fg; fitName(g, B, B.name, W * 0.42, H * 0.15); g.fillText(B.name, tx + H * 0.17, H * 0.17);
      g.fillStyle = '#ffffff'; g.font = `600 ${Math.round(H * 0.045)}px Arial, sans-serif`; g.fillText(B.sub.toUpperCase(), tx + H * 0.17, H * 0.28); g.globalAlpha = 1;
      g.font = `italic 600 ${Math.round(H * 0.075)}px Georgia, serif`; wrap(g, line, W * 0.42).slice(0, 3).forEach((l, n) => g.fillText(l, tx, H * 0.45 + n * H * 0.1));
      if (pop) inset(g, key, W * 0.47, H * 0.74, H * 0.15 * pop, lt);
      g.fillStyle = B.fg; g.font = `700 ${Math.round(H * 0.055)}px Arial, sans-serif`; g.fillText(key === 'kaassan' ? 'Gratis rondleiding door de slijperij · 9-17' : `vanaf ${fmt(B.from)} · nu bij Kaassan Diamonds`, tx, H * 0.9);
    }
    if (u < 0.05) { g.fillStyle = '#000'; g.globalAlpha = 1 - u / 0.05; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    tex.needsUpdate = true;
  }
  frame();
  return { tex, tick(dt) { t += dt; acc += dt; if (acc < 1 / fps) return; acc = 0; frame(); } };
}
