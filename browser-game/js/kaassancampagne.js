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
  omekaas: { scene: 'moon', models: [{ skin: '#e8c0a0', hair: '#6a4a2a', style: 'swept', outfit: 'space', col: '#f4f4f0', col2: '#c8ccd2', pose: 'hold', item: 'helmet', helmet: '#f4f4f0' }] },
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
  } else if (kind === 'moon') { // the moon is made of cheese, as everybody in Kaasland knows; the earth hangs in the black
    g.fillStyle = '#05060c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + (i % 3) * 0.2})`; g.fillRect((i * 97) % w, (i * 61) % (h * 0.6), 2, 2); }
    g.fillStyle = '#2a6ab8'; g.beginPath(); g.arc(w * 0.8, h * 0.18, w * 0.09, 0, 7); g.fill(); g.fillStyle = '#3a9a4a'; g.beginPath(); g.arc(w * 0.78, h * 0.17, w * 0.04, 0, 7); g.fill();
    const mg = g.createLinearGradient(0, h * 0.62, 0, h); mg.addColorStop(0, '#f2c84a'); mg.addColorStop(1, '#c8962a'); g.fillStyle = mg; g.beginPath(); g.moveTo(0, h * 0.7); g.quadraticCurveTo(w * 0.5, h * 0.6, w, h * 0.68); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
    for (const [x, y, r] of [[0.15, 0.8, 0.07], [0.45, 0.9, 0.05], [0.8, 0.82, 0.08], [0.6, 0.75, 0.03]]) { g.fillStyle = '#a8761a'; g.beginPath(); g.ellipse(w * x, h * y, w * r, w * r * 0.35, 0, 0, 7); g.fill(); }
    g.fillStyle = '#e8e4dc'; g.fillRect(w * 0.12, h * 0.55, w * 0.012, h * 0.17); g.fillStyle = '#c8101c'; g.fillRect(w * 0.132, h * 0.55, w * 0.1, h * 0.06); // a flag planted in it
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
  else if (M.outfit === 'space') { for (const yy of [5.2, 7.2]) { g.fillStyle = '#c8ccd2'; g.fillRect(X(-sh), Y(yy), 2 * sh * u, 0.25 * u); } g.fillStyle = '#c8101c'; g.fillRect(X(1.1), Y(4.6), 0.9 * u, 0.6 * u); g.fillStyle = '#2a4a8a'; g.fillRect(X(-2.1), Y(4.6), 0.9 * u, 0.6 * u); shape([[-1.2, 3.4], [-1.3, 4.4], [1.3, 4.4], [1.2, 3.4]], '#d8dce0'); }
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
    if (M.item === 'helmet') { const mx = A.Hd[0] + 0.3, my = A.Hd[1] - 0.2; disc(mx, my, 1.5, 1.35, '#f4f4f4'); g.fillStyle = M.outfit === 'space' ? '#d8b040' : '#c8101c'; g.beginPath(); g.ellipse(X(mx), Y(my - 0.25), 1.42 * u, 0.4 * u, 0, 0, 7); g.fill(); disc(mx + 0.5, my + 0.15, 0.8, 0.45, '#1a1a2a'); wristWatch(); }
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
  const hat = ms[0].outfit === 'chef' ? 0.09 : 0; return model2D(g, W * 0.5 + dx, H * (0.28 + hat), H * (0.68 - hat), ms[0], B, t);
}
// ===================================================================================================== the type
// (2026-12-06, Tristan: "the slogans more intertwined with the ads, different sizes, and the text and prices in the fonts of these
// brands"). Each house gets an open-licence face close to its own (assets/fonts/ks-*.woff2, licences next to them):
//   Rolkaas        Cormorant Garamond, a crisp old-style serif, caps for the name and the price, italic for the line
//   Patat Philippe Cinzel, Roman inscription caps, widely spaced, with a Cormorant italic line
//   Oude Mars P.   Josefin Sans, thin and very wide for the name, heavy for the one word that matters
//   Kaartier       Great Vibes, the joined-up script, with serif caps for the price
//   Hutspot        Michroma, wide and engineered, Rajdhani for the small print
//   Rijkaard Mild  Orbitron Black, slanted, Rajdhani caps
//   Kaassan        Bodoni Moda, the fashion Didone, caps for the name, italic for the line
const FONT_FILES = [['KS Marcellus', 'ks-marcellus-400', '400', 'normal'], ['KS Cormorant', 'ks-cormorant-700', '700', 'normal'], ['KS Cormorant', 'ks-cormorant-600i', '600', 'italic'], ['KS Cinzel', 'ks-cinzel-700', '700', 'normal'],
  ['KS Josefin', 'ks-josefin-300', '300', 'normal'], ['KS Josefin', 'ks-josefin-700', '700', 'normal'], ['KS Vibes', 'ks-greatvibes-400', '400', 'normal'], ['KS Michroma', 'ks-michroma-400', '400', 'normal'],
  ['KS Orbitron', 'ks-orbitron-900', '900', 'normal'], ['KS Rajdhani', 'ks-rajdhani-600', '600', 'normal'], ['KS Bodoni', 'ks-bodoni-700', '700', 'normal'], ['KS Bodoni', 'ks-bodoni-400i', '400', 'italic']];
let fontsP = null;
export function brandFonts() { // loads once; resolves when they are in (or failed: the canvases then fall back to Georgia/Arial)
  if (fontsP) return fontsP;
  if (typeof FontFace === 'undefined' || typeof document === 'undefined') return (fontsP = Promise.resolve());
  return (fontsP = Promise.all(FONT_FILES.map(([fam, f, w, st]) => new FontFace(fam, `url(assets/fonts/${f}.woff2)`, { weight: w, style: st }).load().then((ff) => { document.fonts.add(ff); }).catch(() => {}))));
}
// role -> [family, weight, style, letter spacing (em), capitals, fallback]
const SERIF = 'Georgia, "Times New Roman", serif', SANS = 'Arial, sans-serif';
const TYPE = {
  rolkaas: { name: ['KS Cormorant', 700, 'normal', 0.08, 1, SERIF], line: ['KS Cormorant', 600, 'italic', 0, 0, SERIF], big: ['KS Cormorant', 700, 'normal', 0.02, 1, SERIF], small: ['KS Cormorant', 700, 'normal', 0.12, 1, SERIF], price: ['KS Cormorant', 700, 'normal', 0.1, 1, SERIF] },
  patat: { name: ['KS Cinzel', 700, 'normal', 0.12, 1, SERIF], line: ['KS Cormorant', 600, 'italic', 0, 0, SERIF], big: ['KS Cinzel', 700, 'normal', 0.06, 1, SERIF], small: ['KS Cinzel', 700, 'normal', 0.14, 1, SERIF], price: ['KS Cinzel', 700, 'normal', 0.12, 1, SERIF] },
  omp: { name: ['KS Josefin', 300, 'normal', 0.32, 1, SANS], line: ['KS Josefin', 300, 'normal', 0.06, 0, SANS], big: ['KS Josefin', 700, 'normal', 0.02, 1, SANS], small: ['KS Josefin', 700, 'normal', 0.22, 1, SANS], price: ['KS Josefin', 700, 'normal', 0.22, 1, SANS] },
  kaartier: { name: ['KS Vibes', 400, 'normal', 0, 0, SERIF], line: ['KS Cormorant', 600, 'italic', 0, 0, SERIF], big: ['KS Vibes', 400, 'normal', 0, 0, SERIF], small: ['KS Cormorant', 700, 'normal', 0.18, 1, SERIF], price: ['KS Cormorant', 700, 'normal', 0.14, 1, SERIF] },
  hutspot: { name: ['KS Michroma', 400, 'normal', 0.1, 1, SANS], line: ['KS Rajdhani', 600, 'normal', 0.08, 1, SANS], big: ['KS Michroma', 400, 'normal', 0.0, 1, SANS], small: ['KS Rajdhani', 600, 'normal', 0.12, 1, SANS], price: ['KS Michroma', 400, 'normal', 0.04, 1, SANS] },
  rijkaard: { name: ['KS Orbitron', 900, 'normal', 0.06, 1, SANS], line: ['KS Rajdhani', 600, 'normal', 0.06, 1, SANS], big: ['KS Orbitron', 900, 'italic', 0.0, 1, SANS], small: ['KS Rajdhani', 600, 'normal', 0.12, 1, SANS], price: ['KS Orbitron', 900, 'normal', 0.04, 1, SANS] },
  kaassan: { name: ['KS Bodoni', 700, 'normal', 0.18, 1, SERIF], line: ['KS Bodoni', 400, 'italic', 0.01, 0, SERIF], big: ['KS Bodoni', 700, 'normal', 0.02, 1, SERIF], small: ['KS Bodoni', 700, 'normal', 0.24, 1, SERIF], price: ['KS Bodoni', 700, 'normal', 0.14, 1, SERIF] },
};
TYPE.heren = TYPE.kaassan;
TYPE.omekaas = { name: ['KS Marcellus', 400, 'normal', 0.16, 1, SERIF], line: ['KS Cormorant', 600, 'italic', 0, 0, SERIF], big: ['KS Marcellus', 400, 'normal', 0.04, 1, SERIF], small: ['KS Marcellus', 400, 'normal', 0.2, 1, SERIF], price: ['KS Marcellus', 400, 'normal', 0.12, 1, SERIF] };
function setType(g, key, role, px) {
  const [fam, w, st, sp, , fb] = TYPE[key][role]; g.font = `${st} ${w} ${Math.max(6, Math.round(px))}px "${fam}", ${fb}`;
  if ('letterSpacing' in g) g.letterSpacing = `${(sp * px).toFixed(1)}px`;
}
const caps = (key, role, t) => (TYPE[key][role][4] ? t.toUpperCase() : t);
// the words of each campaign, laid into the picture: some big behind the model (drawn before the figure, so the head and shoulders
// cut into them), some small, some turned, one boxed, one bent round her head. x, y are fractions of the poster; s of its width.
//   r: role (name/line/big/small/price)   a: align   rot: radians   behind: under the model   arc: radius (fraction of width)
//   box: a rule round the word   stroke: an outline   c: colour
const LAYOUT = {
  rolkaas: [{ t: 'Een kroon', r: 'big', s: 0.21, x: 0.5, y: 0.335, behind: 1, c: '#ffffff', stroke: '#0b4a2c' }, { t: 'voor elke', r: 'line', s: 0.08, x: 0.5, y: 0.83, c: '#ffffff' }, { t: 'prestatie', r: 'big', s: 0.15, x: 0.5, y: 0.925, c: '#e8c86a' }],
  patat: [{ t: 'Je bezit nooit écht', r: 'small', s: 0.042, x: 0.08, y: 0.235, a: 'left', c: '#efe4c8' }, { t: 'een Patat Philippe.', r: 'small', s: 0.042, x: 0.08, y: 0.28, a: 'left', c: '#efe4c8' },
    { t: 'Je bakt hem voor', r: 'line', s: 0.075, x: 0.5, y: 0.845, c: '#ffffff' }, { t: 'de volgende generatie.', r: 'line', s: 0.088, x: 0.5, y: 0.925, c: '#efe4c8' }],
  omp: [{ t: 'Breken', r: 'big', s: 0.25, x: 0.5, y: 0.43, behind: 1, c: 'rgba(255,255,255,.3)' }, { t: 'Wie de regels wil breken,', r: 'small', s: 0.04, x: 0.06, y: 0.865, a: 'left', c: '#ffffff' }, { t: 'moet ze eerst beheersen', r: 'small', s: 0.04, x: 0.06, y: 0.915, a: 'left', c: '#c8ccd2' }],
  kaartier: [{ t: 'Liefde,', r: 'big', s: 0.26, x: 0.04, y: 0.6, a: 'left', rot: -0.2, c: '#ffffff', stroke: '#5a0812' }, { t: 'maar dan', r: 'line', s: 0.075, x: 0.93, y: 0.845, a: 'right', c: '#ffffff' }, { t: 'vierkant', r: 'small', s: 0.07, x: 0.93, y: 0.925, a: 'right', box: 1, c: '#e8c86a' }],
  hutspot: [{ t: 'Hutspot', r: 'big', s: 0.24, x: 0.5, y: 0.5, behind: 1, c: 'rgba(20,20,22,.12)' }, { t: 'De kunst van het', r: 'line', s: 0.06, x: 0.5, y: 0.83, c: '#ffffff' }, { t: 'Stampen', r: 'big', s: 0.15, x: 0.5, y: 0.915, rot: -0.07, c: '#f2c81a', stroke: '#141416' }],
  rijkaard: [{ t: 'Een raceauto', r: 'big', s: 0.12, x: 0.05, y: 0.255, a: 'left', rot: -0.09, behind: 1, c: '#ffffff' }, { t: 'voor je pols', r: 'line', s: 0.09, x: 0.95, y: 0.9, a: 'right', rot: -0.09, c: '#ffffff', stroke: '#141414' }],
  kaassan: [{ t: 'Gesleepen aan de gracht', r: 'line', s: 0.075, x: 0.5, y: 0.41, arc: 0.36, c: '#f4fbff', stroke: '#14284a' }, { t: 'sinds 1879', r: 'small', s: 0.045, x: 0.5, y: 0.93, c: '#d8c48a' }],
  omekaas: [{ t: 'De eerste kaas', r: 'big', s: 0.15, x: 0.5, y: 0.33, behind: 1, c: '#ffffff' }, { t: 'op de maan', r: 'line', s: 0.085, x: 0.5, y: 0.86, c: '#ffffff' }, { t: 'Biel · Bolsward · 1848', r: 'small', s: 0.036, x: 0.5, y: 0.93, c: '#d8dde4' }],
  heren: [{ t: 'Voor mannen die', r: 'line', s: 0.065, x: 0.5, y: 0.255, c: '#f4efe0' }, { t: 'Niets', r: 'big', s: 0.27, x: 0.5, y: 0.47, behind: 1, c: 'rgba(246,200,74,.8)' }, { t: 'meer hoeven te bewijzen.', r: 'line', s: 0.068, x: 0.5, y: 0.925, c: '#f4efe0' }],
};
function drawWord(g, key, L, x, y, px, alpha = 1, fw = 0) { // fw: the frame's width (fits the word inside it, sets the arc's radius)
  const t = caps(key, L.r, L.t); setType(g, key, L.r, px);
  if (fw && !L.arc) { const room = (L.a === 'left' ? 0.96 * fw - x : L.a === 'right' ? x - 0.04 * fw : 0.94 * fw) / Math.cos(L.rot || 0); let w = g.measureText(t).width; while (w > room && px > 6) { px *= 0.94; setType(g, key, L.r, px); w = g.measureText(t).width; } }
  g.save(); g.globalAlpha *= alpha; g.textBaseline = 'middle';
  if (L.arc) { // bent round a centre below the line
    const R = L.arc * (fw || 300), cy = y + R; g.textAlign = 'center'; let total = 0; const ws = [...t].map((ch) => { const w = g.measureText(ch).width; total += w; return w; }); let a = -total / R / 2;
    [...t].forEach((ch, i) => { const aa = a + ws[i] / R / 2; g.save(); g.translate(x + Math.sin(aa) * R, cy - Math.cos(aa) * R); g.rotate(aa); if (L.stroke) { g.lineWidth = px * 0.12; g.strokeStyle = L.stroke; g.strokeText(ch, 0, 0); } g.fillStyle = L.c; g.fillText(ch, 0, 0); g.restore(); a += ws[i] / R; });
  } else {
    g.translate(x, y); if (L.rot) g.rotate(L.rot); g.textAlign = L.a || 'center';
    if (L.stroke) { g.lineJoin = 'round'; g.lineWidth = px * 0.1; g.strokeStyle = L.stroke; g.strokeText(t, 0, 0); }
    g.fillStyle = L.c; g.fillText(t, 0, 0);
    if (L.box) { const w = g.measureText(t).width, x0 = (L.a === 'right' ? -w : L.a === 'left' ? 0 : -w / 2) - px * 0.35; g.strokeStyle = L.c; g.lineWidth = Math.max(1.5, px * 0.06); g.strokeRect(x0, -px * 0.75, w + px * 0.7, px * 1.5); }
  }
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.restore();
}
function header(g, key, W, H, alpha = 1) {
  const B = BRANDS[key]; const band = g.createLinearGradient(0, 0, 0, H * 0.2); band.addColorStop(0, 'rgba(0,0,0,.6)'); band.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = band; g.fillRect(0, 0, W, H * 0.2);
  g.save(); g.globalAlpha = alpha; emblem(g, B.emblem, W / 2, H * 0.045, W * 0.11, B.fg);
  let px = W * (key === 'kaartier' ? 0.17 : 0.11); const nm = caps(key, 'name', B.name); setType(g, key, 'name', px); while (g.measureText(nm).width > W * 0.9 && px > 8) { px -= 1; setType(g, key, 'name', px); }
  g.fillStyle = B.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm, W / 2, H * 0.12); if ('letterSpacing' in g) g.letterSpacing = '0px'; g.restore();
}
function priceTag(g, key, x, y, px, txt, maxW = 0) { setType(g, key, 'price', px); if (maxW) while (g.measureText(caps(key, 'price', txt)).width > maxW && px > 6) { px *= 0.93; setType(g, key, 'price', px); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = BRANDS[key].fg; g.fillText(caps(key, 'price', txt), x, y); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
const shade = (g, W, H, y0) => { const gr = g.createLinearGradient(0, H * y0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.45, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,.8)'); g.fillStyle = gr; g.fillRect(0, H * y0, W, H * (1 - y0)); };

// ---- a tall poster: the campaign as a print ad, into g at x, y, w, h
export function paintPanel(g, key, x, y, w, h, o = {}) {
  const t = o.t || 0, LY = LAYOUT[key];
  g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  scene(g, C[key].scene, 0, 0, w, h, t);
  for (const L of LY) if (L.behind) drawWord(g, key, L, L.x * w, L.y * h, L.s * w, 1, w);
  sparkles(g, models(g, key, w, h, 0, t, false), w * 0.04, t + 0.4);
  shade(g, w, h, 0.72); header(g, key, w, h);
  for (const L of LY) if (!L.behind) drawWord(g, key, L, L.x * w, L.y * h, L.s * w, 1, w);
  if (o.price) { inset(g, key, w * 0.82, h * 0.66, w * 0.12, t); priceTag(g, key, w * 0.8, h * 0.755, w * 0.04, `vanaf ${fmt(BRANDS[key].from)}`, w * 0.34); }
  g.strokeStyle = BRANDS[key].fg; g.lineWidth = Math.max(2, w * 0.01); g.strokeRect(w * 0.02, w * 0.02, w * 0.96, h - w * 0.04);
  g.restore();
}

// ---- the commercials: one campaign after another, landscape (the video wall) or portrait (the mupis). The model slides in, the
// camera eases closer, the big words behind the model fade up, the rest of the line comes in word block by block, the inset pops
// up with the price in the house's own type, then a cut to black and the next house.
export const ORDER = ['rolkaas', 'kaartier', 'patat', 'omekaas', 'kaassan', 'omp', 'hutspot', 'heren', 'rijkaard'];
export function makeAds(deps, W, H, { fps = 8, portrait = false, order = ORDER, start = 0 } = {}) {
  const THREE = deps.THREE, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  brandFonts();
  const SLIDE = 7; let t = start * SLIDE, acc = 1;
  function frame() {
    const k = Math.floor(t / SLIDE) % order.length, u = (t % SLIDE) / SLIDE, key = order[k], B = BRANDS[key], lt = t % SLIDE, LY = LAYOUT[key];
    const ease = 1 - Math.pow(1 - Math.min(1, u * 3.5), 3), zoom = 1 + u * 0.08, pop = u > 0.35 ? Math.min(1, (u - 0.35) * 6) : 0;
    const inAt = (i) => Math.max(0, Math.min(1, u * 7 - 0.6 - i * 0.55)); // each block of words a moment after the last
    const price = key === 'kaassan' ? 'gratis rondleiding · 9-17' : `vanaf ${fmt(B.from)}`;
    if (portrait) {
      g.save(); g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2); scene(g, C[key].scene, 0, 0, W, H, lt);
      LY.forEach((L, i) => { if (L.behind) drawWord(g, key, L, L.x * W, L.y * H, L.s * W * (0.9 + 0.1 * ease), inAt(i), W); });
      sparkles(g, models(g, key, W, H, (1 - ease) * W * 0.6, lt, false), W * 0.05, lt); g.restore();
      shade(g, W, H, 0.72); header(g, key, W, H, Math.min(1, u * 4));
      LY.forEach((L, i) => { if (!L.behind) { const a = inAt(i); drawWord(g, key, L, L.x * W + (1 - a) * W * 0.08 * (L.a === 'right' ? 1 : -1), L.y * H, L.s * W, a, W); } });
      if (pop) { inset(g, key, W * 0.82, H * 0.66, W * 0.12 * pop, lt); g.globalAlpha = pop; priceTag(g, key, W * 0.8, H * 0.755, W * 0.04, price, W * 0.34); g.globalAlpha = 1; }
    } else {
      const U = H * 0.62; // the words keep their poster sizes relative to this
      g.save(); g.translate(W * 0.7, H / 2); g.scale(zoom, zoom); g.translate(-W * 0.7, -H / 2); scene(g, C[key].scene, 0, 0, W, H, lt);
      LY.forEach((L, i) => { if (L.behind) drawWord(g, key, { ...L, a: 'center', rot: 0 }, W * 0.68, H * 0.42, L.s * U * 1.25 * (0.9 + 0.1 * ease), inAt(i), L.arc ? H * 0.9 : W * 0.6); });
      sparkles(g, models(g, key, W, H, (1 - ease) * W * 0.5, lt, true), H * 0.06, lt); g.restore();
      const side = g.createLinearGradient(0, 0, W * 0.56, 0); side.addColorStop(0, 'rgba(0,0,0,.72)'); side.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = side; g.fillRect(0, 0, W * 0.56, H);
      const tx = W * 0.05; g.save(); g.globalAlpha = Math.min(1, u * 4); emblem(g, B.emblem, tx + H * 0.07, H * 0.15, H * 0.13, B.fg);
      let px = H * (key === 'kaartier' ? 0.2 : 0.13); const nm = caps(key, 'name', B.name); setType(g, key, 'name', px); while (g.measureText(nm).width > W * 0.4 && px > 8) { px -= 1; setType(g, key, 'name', px); }
      g.fillStyle = B.fg; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(nm, tx + H * 0.16, H * 0.16); if ('letterSpacing' in g) g.letterSpacing = '0px'; g.restore();
      let yy = H * 0.36; LY.forEach((L, i) => { if (L.behind) return; const px2 = L.s * U * (L.r === 'big' ? 0.8 : 1.15), a = inAt(i); yy += px2 * 0.62; drawWord(g, key, { ...L, a: 'left', arc: 0, rot: 0 }, tx + (1 - a) * -W * 0.04, yy, px2, a, W * 0.5); yy += px2 * 0.62; });
      if (pop) { inset(g, key, W * 0.47, H * 0.74, H * 0.15 * pop, lt); g.globalAlpha = pop; priceTag(g, key, W * 0.47, H * 0.94, H * 0.055, price, W * 0.3); g.globalAlpha = 1; }
    }
    if (u < 0.05) { g.fillStyle = '#000'; g.globalAlpha = 1 - u / 0.05; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
    tex.needsUpdate = true;
  }
  frame();
  return { tex, tick(dt) { t += dt; acc += dt; if (acc < 1 / fps) return; acc = 0; frame(); } };
}

// ---- a boutique fascia (the shop-in-shop's name board): the house's colours, its emblem, its name in its own type
export function paintFascia(g, key, x, y, w, h) {
  const B = BRANDS[key]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, B.bg); bg.addColorStop(1, B.bg2); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = B.fg; g.lineWidth = Math.max(2, h * 0.04); g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
  emblem(g, B.emblem, h * 0.62, h * 0.5, h * 0.55, B.fg); emblem(g, B.emblem, w - h * 0.62, h * 0.5, h * 0.55, B.fg);
  let px = h * (key === 'kaartier' ? 0.7 : 0.48); const nm = caps(key, 'name', key === 'heren' ? 'Kaassan Heren' : key === 'kaassan' ? 'Kaassan Diamanten' : B.name); setType(g, key, 'name', px);
  while (g.measureText(nm).width > w - h * 2.4 && px > 6) { px -= 1; setType(g, key, 'name', px); }
  g.fillStyle = B.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm, w / 2, h * 0.53); if ('letterSpacing' in g) g.letterSpacing = '0px';
  g.restore();
}
