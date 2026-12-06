import { trackEngine } from './enginesound.js';
// A 7.5-tonne box truck with a tail lift, built to be looked at from behind and above (js/goederen.js first, 2026-11-27):
// a cab-over cab with windscreen, door glass, doors with steps and handles, big mirrors on arms, grille and lamps; a hollow
// plywood-lined box with lashing rails and a strip light; the rear frame with the shutter rolled up, lamps, chevrons and an
// underrun bar; and the laadklep (tail lift), down on the street or folded up against the rear. Shared since 2026-12-06 by
// the goods trucks at Dock 1 (js/goederen.js) and Eddy's own jar truck at Laadplaats 2 (js/potjes.js), each in the livery of
// its (made-up) transport firm, with the stickers real Dutch trucks carry: the firm's website and phone along the box, the
// erkend-transporteur badge, a "Hoe rij ik?" number, the dode-hoek warning on the rear corners and the 80 speed disc.
// o: { col (box colour), bg, fg (livery colours, css), who (firm), line (strapline), rear (name over the shutter), plate,
//      freight: 'vats' | 'bags' | 'cartons', lift: 'down' | 'up', web, phone, addr, cab (cab colour, optional), eco (sticker text), logo (LOGOS key) }
let glassT, glassM, lampM, bayLightM;
function mats(THREE) { if (glassM) return;
  glassT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#9fc4de'); gr.addColorStop(0.35, '#4a6f8c'); gr.addColorStop(1, '#12202c'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(255,255,255,.28)'; x.beginPath(); x.moveTo(8, 64); x.lineTo(22, 64); x.lineTo(50, 0); x.lineTo(36, 0); x.fill(); x.fillStyle = 'rgba(255,255,255,.14)'; x.beginPath(); x.moveTo(30, 64); x.lineTo(36, 64); x.lineTo(64, 6); x.lineTo(64, 0); x.lineTo(58, 0); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(); // the sky in the windows
glassM = new THREE.MeshStandardMaterial({ map: glassT, roughness: 0.08, metalness: 0.35, envMapIntensity: 1.4 });
lampM = new THREE.MeshBasicMaterial({ color: 0xfff2c8 }); bayLightM = new THREE.MeshBasicMaterial({ color: 0xfff6dc });
}


// the firms' logos, drawn on a canvas around (x, y) with radius r. All made up.
export const LOGOS = {
  // Groothandel Peper & Zn: a black peppercorn with a green leaf in a cream roundel, "& ZN" on a ribbon
  peper: (c, x, y, r) => { c.fillStyle = '#fff4e0'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.lineWidth = r * 0.08; c.strokeStyle = '#7a3a0a'; c.stroke();
    c.fillStyle = '#2a1a12'; c.beginPath(); c.arc(x - r * 0.12, y + r * 0.08, r * 0.42, 0, Math.PI * 2); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(x - r * 0.26, y - r * 0.06, r * 0.12, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#4a2a1a'; c.lineWidth = r * 0.03; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x - r * 0.12, y + r * 0.08, r * (0.14 + k * 0.06), -0.6 + k * 0.4, 0.4 + k * 0.4); c.stroke(); }
    c.fillStyle = '#3a9a3a'; c.beginPath(); c.ellipse(x + r * 0.34, y - r * 0.38, r * 0.3, r * 0.14, -0.7, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c2141e'; c.fillRect(x - r * 0.8, y + r * 0.5, r * 1.6, r * 0.32); c.fillStyle = '#fff'; c.font = `bold ${r * 0.26}px Georgia`; c.textAlign = 'center'; c.fillText('PEPER & ZN', x, y + r * 0.75); },
  // Kaasland Koerier: a cheese wedge with wings and speed lines, in a yellow disc
  koerier: (c, x, y, r) => { c.fillStyle = '#ffd23a'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); c.lineWidth = r * 0.08; c.strokeStyle = '#0a2a6a'; c.stroke();
    c.strokeStyle = '#0a2a6a'; c.lineWidth = r * 0.07; c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x - r * 0.85, y - r * 0.15 + k * r * 0.22); c.lineTo(x - r * 0.45, y - r * 0.15 + k * r * 0.22); c.stroke(); }
    c.fillStyle = '#f6a01a'; c.beginPath(); c.moveTo(x - r * 0.35, y + r * 0.4); c.lineTo(x + r * 0.6, y - r * 0.3); c.lineTo(x + r * 0.62, y + r * 0.4); c.closePath(); c.fill(); c.strokeStyle = '#0a2a6a'; c.lineWidth = r * 0.05; c.stroke();
    c.fillStyle = '#d88a10'; for (const [dx, dy, rr] of [[0.25, 0.18, 0.08], [0.45, 0.05, 0.06], [0.1, 0.3, 0.05]]) { c.beginPath(); c.arc(x + r * dx, y + r * dy, r * rr, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x + r * 0.2, y - r * 0.35, r * 0.3, r * 0.12, -0.5, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#0a2a6a'; c.lineWidth = r * 0.04; c.stroke(); },
  // Eddy's Kruiden: the saffron lozenge with the red chilli, from Dad's spice sacks
  eddy: (c, x, y, r) => { c.fillStyle = '#f4b81a'; c.strokeStyle = '#ffffff'; c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(x, y - r); c.lineTo(x + r, y); c.lineTo(x, y + r); c.lineTo(x - r, y); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#7a1712'; c.lineWidth = r * 0.04; c.beginPath(); c.moveTo(x, y - r * 0.84); c.lineTo(x + r * 0.84, y); c.lineTo(x, y + r * 0.84); c.lineTo(x - r * 0.84, y); c.closePath(); c.stroke();
    c.fillStyle = '#d6201a'; c.beginPath(); c.ellipse(x - r * 0.05, y - r * 0.3, r * 0.34, r * 0.15, -0.6, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#2f8a3a'; c.lineWidth = r * 0.08; c.beginPath(); c.moveTo(x + r * 0.22, y - r * 0.5); c.lineTo(x + r * 0.36, y - r * 0.6); c.stroke();
    c.fillStyle = '#7a1712'; c.fillRect(x - r * 0.95, y + r * 0.02, r * 1.9, r * 0.32); c.fillStyle = '#ffe9a8'; c.font = `bold ${r * 0.26}px Georgia`; c.textAlign = 'center'; c.fillText("EDDY'S", x, y + r * 0.27); },
};
// a Kaasland number plate: yellow, with the blue KL strip on the left
function plateTex(deps, txt) { return deps.canvasTex(256, 56, (c) => { c.fillStyle = '#f4c81c'; c.fillRect(0, 0, 256, 56); c.fillStyle = '#1a3a9a'; c.fillRect(0, 0, 34, 56); c.fillStyle = '#ffd23a'; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; c.beginPath(); c.arc(17 + Math.cos(a) * 8, 18 + Math.sin(a) * 8, 1.6, 0, Math.PI * 2); c.fill(); } c.fillStyle = '#fff'; c.font = 'bold 14px Arial'; c.textAlign = 'center'; c.fillText('KL', 17, 48); c.fillStyle = '#111'; c.font = 'bold 40px Arial'; c.fillText(txt, 146, 43); c.strokeStyle = '#111'; c.lineWidth = 3; c.strokeRect(1.5, 1.5, 253, 53); }); }
// the side of the box: the logo, the firm's name big, the strapline, a stripe in the second colour
function sideTex(deps, o) { return deps.canvasTex(1024, 360, (c) => { c.fillStyle = o.bg; c.fillRect(0, 0, 1024, 360); c.fillStyle = o.fg; c.fillRect(0, 300, 1024, 18);
  (LOGOS[o.logo] || LOGOS.eddy)(c, 170, 165, 125);
  c.fillStyle = o.fg; c.textAlign = 'left'; c.font = 'bold 84px Arial'; c.fillText(o.who.toUpperCase(), 330, 160, 670); c.font = 'italic 40px Georgia'; c.fillText(o.line, 334, 228, 660); }); }

export function makeBoxTruck(deps, o) {
const { THREE } = deps; mats(THREE);
  const C = o, kind = o.freight === 'vats' ? 'in' : 'out', g = new THREE.Group(), K = deps.kit();
  const WHT = o.cab || 0xf2f2ee, DARK = 0x24262a, STEEL = 0x9aa0a8, PLY = 0xc9a773, TYRE = 0x18181a, RIM = 0xc4c8ce;
  const X0 = -3.5, X1 = 1.72, W = 2.42, Y0 = 1.02, Y1 = 3.42, T = 0.06; // the box: rear, front, width, floor, roof, wall thickness
  // chassis: two rails, cross members, the fuel tank, a battery box, side underrun bars, mudflaps
  for (const s of [-1, 1]) K.box(7.0, 0.16, 0.1, DARK, 0.1, 0.62, s * 0.42);
  for (const x of [-3.0, -1.2, 0.4, 1.9]) K.box(0.1, 0.12, 0.84, DARK, x, 0.62, 0);
  K.cyl(0.26, 0.26, 0.9, STEEL, 0.55, 0.52, 0.86, 14, 0, 0, Math.PI / 2); K.box(0.6, 0.4, 0.5, 0x3a3e44, 0.5, 0.5, -0.92);
  for (const s of [-1, 1]) { K.box(1.5, 0.07, 0.05, STEEL, -0.45, 0.42, s * 1.2); K.box(1.5, 0.07, 0.05, STEEL, -0.45, 0.62, s * 1.2); for (const x of [-1.15, 0.25]) K.box(0.05, 0.3, 0.05, STEEL, x, 0.52, s * 1.2); }
  for (const s of [-1, 1]) { K.box(0.03, 0.42, 0.52, DARK, -2.92, 0.36, s * 0.93); K.box(0.03, 0.34, 0.42, DARK, 2.42, 0.34, s * 0.98); }
  // wheels: tyres with a rim, a hub and a ring of nuts; twins on the rear axle under black arches
  const wheel = (x, z, s) => { K.cyl(0.47, 0.47, 0.28, TYRE, x, 0.47, z, 18, Math.PI / 2); K.cyl(0.49, 0.49, 0.04, 0x0e0e10, x, 0.47, z, 18, Math.PI / 2); K.cyl(0.29, 0.29, 0.3, RIM, x, 0.47, z, 14, Math.PI / 2); K.cyl(0.2, 0.2, 0.31, 0x8a8e94, x, 0.47, z + s * 0.01, 12, Math.PI / 2); K.cyl(0.09, 0.09, 0.36, DARK, x, 0.47, z + s * 0.02, 8, Math.PI / 2);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; K.box(0.035, 0.035, 0.04, 0x5a5e64, x + Math.cos(a) * 0.15, 0.47 + Math.sin(a) * 0.15, z + s * 0.155); } };
  for (const s of [-1, 1]) { wheel(2.72, s * 1.03, s); wheel(-2.2, s * 1.05, s); wheel(-2.2, s * 0.74, s); K.box(0.06, 0.26, 0.66, DARK, -2.82, 0.86, s * 0.9); K.box(0.06, 0.26, 0.66, DARK, -1.58, 0.86, s * 0.9); }
  // the cab: a tilt cab with a raked windscreen, doors with a step, big mirrors on arms, a grille, lamps, a wind deflector
  K.box(1.86, 1.12, 2.3, WHT, 2.78, 1.22, 0); K.box(1.86, 0.98, 2.26, WHT, 2.78, 2.25, 0); K.box(1.9, 0.07, 2.3, WHT, 2.78, 2.76, 0); // (an upright cab-over front: the windscreen sits flush in it)
  K.box(0.34, 0.34, 2.44, DARK, 3.62, 0.58, 0); K.box(0.06, 0.5, 1.5, 0x101214, 3.72, 1.1, 0); for (let y = 0.92; y < 1.32; y += 0.09) K.box(0.03, 0.025, 1.4, 0x5a5e64, 3.755, y, 0); K.box(0.03, 0.14, 0.4, STEEL, 3.76, 1.46, 0); // bumper, grille, badge
  for (const s of [-1, 1]) { K.box(0.05, 0.22, 0.38, DARK, 3.73, 1.05, s * 0.95); K.box(0.04, 0.08, 0.2, 0xffa01a, 3.74, 0.86, s * 1.02); K.box(0.05, 0.1, 0.22, 0x101214, 3.8, 0.56, s * 0.8); // lamp housings, indicators, fog lamps
    K.box(0.012, 1.0, 0.012, 0x101214, 2.0, 1.6, s * 1.16); K.box(0.012, 0.012, 0.012, 0x101214, 2.0, 1.6, s * 1.16); K.box(0.9, 0.012, 0.012, 0x101214, 2.5, 1.1, s * 1.158); // door shut lines
    K.box(0.14, 0.04, 0.03, DARK, 2.2, 1.34, s * 1.165); K.box(0.6, 0.05, 0.22, DARK, 2.75, 0.74, s * 1.14); K.box(0.6, 0.05, 0.22, DARK, 2.75, 0.5, s * 1.14); // handle, steps
    K.box(0.05, 0.05, 0.42, DARK, 3.5, 2.38, s * 1.34); K.box(0.05, 0.05, 0.42, DARK, 3.5, 1.78, s * 1.34); K.box(0.07, 0.72, 0.2, DARK, 3.5, 2.08, s * 1.56); K.box(0.02, 0.6, 0.15, 0xb8c4d0, 3.46, 2.08, s * 1.56); // the mirror
    K.box(0.03, 0.04, 0.04, 0xffa01a, 3.2, 2.8, s * 1.0); }
  K.box(1.0, 0.07, 2.2, WHT, 2.5, 3.05, 0, 0, 0, 0.42); for (const s of [-1, 1]) K.box(0.9, 0.36, 0.05, WHT, 2.45, 2.92, s * 1.08); // the wind deflector
  K.box(0.3, 0.05, 2.16, DARK, 3.84, 2.68, 0); // sun visor
  for (const s of [-1, 1]) K.box(0.02, 0.02, 0.62, 0x101214, 3.75, 2.0, s * 0.42 + 0.1, 0, 0.22, 0); // wipers, parked
  // the box: hollow. Outer skin in the firm's colour, aluminium corner rails, plywood inside
  K.box(X1 - X0, T, W, C.col, (X0 + X1) / 2, Y1, 0); K.box(X1 - X0, T, W, 0x6a6e74, (X0 + X1) / 2, Y0, 0); K.box(T, Y1 - Y0, W, C.col, X1, (Y0 + Y1) / 2, 0);
  for (const s of [-1, 1]) { K.box(X1 - X0, Y1 - Y0, T, C.col, (X0 + X1) / 2, (Y0 + Y1) / 2, s * (W / 2 - T / 2)); K.box(X1 - X0 - 0.1, Y1 - Y0 - 0.1, 0.02, PLY, (X0 + X1) / 2, (Y0 + Y1) / 2, s * (W / 2 - T - 0.012));
    K.box(X1 - X0 + 0.04, 0.07, 0.07, STEEL, (X0 + X1) / 2, Y1, s * (W / 2 - 0.02)); K.box(X1 - X0 + 0.04, 0.09, 0.07, STEEL, (X0 + X1) / 2, Y0, s * (W / 2 - 0.02));
    for (const y of [1.45, 2.25]) K.box(X1 - X0 - 0.3, 0.07, 0.03, 0x7a8088, (X0 + X1) / 2, y, s * (W / 2 - T - 0.035)); // lashing rails
    for (let x = X0 + 0.5; x < X1; x += 0.52) K.box(0.03, Y1 - Y0 - 0.15, 0.012, 0xb8935e, x, (Y0 + Y1) / 2, s * (W / 2 - T - 0.026)); } // the seams of the lining
  K.box(0.02, Y1 - Y0 - 0.1, W - 0.16, PLY, X1 - T, (Y0 + Y1) / 2, 0); K.box(X1 - X0 - 0.1, 0.02, W - 0.16, 0xd8dce2, (X0 + X1) / 2, Y1 - T, 0); // bulkhead and ceiling
  for (let z = -0.9; z <= 0.91; z += 0.3) K.box(X1 - X0 - 0.1, 0.012, 0.03, 0x8a8e94, (X0 + X1) / 2, Y0 + T / 2 + 0.008, z); // the ribbed aluminium floor
  // the rear frame: steel posts and header, the shutter rolled up under the roof, lamps, chevrons, the underrun bar, the plate
  for (const s of [-1, 1]) { K.box(0.1, Y1 - Y0 + 0.06, 0.1, STEEL, X0, (Y0 + Y1) / 2, s * (W / 2 - 0.05)); K.box(0.05, 0.42, 0.16, 0x7a0a10, X0 - 0.03, 1.12, s * 1.0); K.box(0.06, 0.12, 0.14, 0xff2a1a, X0 - 0.04, 1.2, s * 1.0); K.box(0.06, 0.1, 0.14, 0xffa01a, X0 - 0.04, 1.06, s * 1.0); K.box(0.04, 0.05, 0.05, 0xff2a1a, X0 - 0.02, Y1 + 0.02, s * 1.1);
    for (let k = 0; k < 5; k++) K.box(0.03, 0.2, 0.09, k % 2 ? 0xf2c31a : 0xd8202a, X0 - 0.05, 1.5 + k * 0.36, s * (W / 2 - 0.05)); }
  K.box(0.12, 0.14, W, STEEL, X0, Y1 - 0.02, 0); K.cyl(0.15, 0.15, W - 0.24, 0xb8bcc2, X0 + 0.22, Y1 - 0.24, 0, 12, Math.PI / 2); K.box(0.04, 0.3, W - 0.24, 0xc8ccd2, X0 + 0.08, Y1 - 0.36, 0); K.box(0.05, 0.05, 0.3, DARK, X0 + 0.06, Y1 - 0.52, 0);
  K.box(0.1, 0.1, 2.3, STEEL, X0 - 0.02, 0.5, 0); for (const s of [-1, 1]) K.box(0.08, 0.3, 0.08, STEEL, X0 + 0.02, 0.66, s * 0.6);
  if (o.lift === 'up') { K.box(0.08, 1.5, 2.3, 0x9aa0a8, X0 - 0.12, 1.75, 0); for (let y = 1.1; y < 2.45; y += 0.16) K.box(0.012, 0.03, 2.2, 0x6a6e74, X0 - 0.17, y, 0); K.box(0.012, 0.08, 2.3, 0xf2c31a, X0 - 0.17, 2.48, 0); } else {
  // the tail lift: a ribbed platform down on the street, two arms, the roll-stops up, a control box
  K.box(1.55, 0.07, 2.3, 0x9aa0a8, X0 - 0.8, 0.3, 0); for (let x = X0 - 1.45; x < X0 - 0.1; x += 0.16) K.box(0.03, 0.012, 2.2, 0x6a6e74, x, 0.342, 0); K.box(0.08, 0.012, 2.3, 0xf2c31a, X0 - 1.52, 0.344, 0);
  for (const s of [-1, 1]) { K.box(0.62, 0.07, 0.08, DARK, X0 - 0.22, 0.52, s * 0.86, 0, 0, 0.7); K.box(0.05, 0.16, 0.5, 0xf2c31a, X0 - 1.5, 0.42, s * 0.75); K.box(0.04, 0.9, 0.04, 0xd8202a, X0 - 1.5, 0.78, s * 1.12); K.box(0.02, 0.16, 0.22, 0xf4f2ec, X0 - 1.5, 1.14, s * 1.12); }
  }
  K.box(0.14, 0.22, 0.1, 0xf2c31a, X0 + 0.25, 0.9, -1.27);
  const m = K.build(); if (m) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  // glass, lamps and the strip light in the bay (their own materials)
  const add = (geo, mat, x, y, z, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, z); q.rotation.set(0, ry, rz); g.add(q); return q; };
  add(new THREE.BoxGeometry(0.04, 0.7, 1.98), glassM, 3.715, 2.3, 0); // the windscreen, upright and flush
  for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.86, 0.62, 0.03), glassM, 2.66, 2.26, s * 1.135); add(new THREE.BoxGeometry(0.035, 0.16, 0.3), lampM, 3.765, 1.05, s * 0.95); }
  add(new THREE.BoxGeometry(3.6, 0.03, 0.14), bayLightM, (X0 + X1) / 2, Y1 - T - 0.03, 0);
  // the firm on both sides, over the cab doors and on the rear header; a Kaasland plate
  const lm = deps.lam({ map: sideTex(deps, o) });
  for (const s of [-1, 1]) { const p = add(new THREE.PlaneGeometry(4.5, 1.58), lm, (X0 + X1) / 2, 2.2, s * (W / 2 + 0.006), s < 0 ? Math.PI : 0); p.receiveShadow = true; }
  const small = deps.lam({ map: deps.canvasTex(128, 128, (c) => { c.clearRect(0, 0, 128, 128); (LOGOS[o.logo] || LOGOS.eddy)(c, 64, 64, 58); }), transparent: true }); // the logo on the cab doors
  for (const s of [-1, 1]) add(new THREE.PlaneGeometry(0.34, 0.34), small, 2.62, 1.38, s * 1.158, s < 0 ? Math.PI : 0);
  add(new THREE.PlaneGeometry(1.5, 0.2), deps.lam({ map: deps.signTex([{ t: o.rear, size: 44 }], C.bg, C.fg, 512, 68) }), X0 - 0.065, Y1 - 0.02, 0, -Math.PI / 2);
  const plm = deps.lam({ map: plateTex(deps, o.plate) }); add(new THREE.PlaneGeometry(0.52, 0.114), plm, X0 - 0.075, 0.5, 0, -Math.PI / 2); add(new THREE.PlaneGeometry(0.52, 0.114), plm, 3.795, 0.58, 0, Math.PI / 2); // number plates, rear and front
  // freight that stays in the bay: stacked deep against the bulkhead, strapped, with a hand pallet truck
  { const F = deps.kit(), vat = (x, y, z, c) => F.cyl(0.21, 0.21, 0.66, c, x, y, z, 10), bag = (x, y, z) => { F.box(0.86, 0.46, 0.96, 0x2f62b8, x, y, z); F.box(0.86, 0.05, 0.96, 0xf4f2ec, x, y + 0.25, z); };
    for (const [x, z] of [[1.05, -0.6], [1.05, 0.6], [-0.15, -0.6]]) { F.box(1.0, 0.12, 1.1, 0xb08a5a, x, Y0 + 0.1, z); if (kind === 'in') { for (const [dx, dz] of [[-0.25, -0.27], [0.25, -0.27], [-0.25, 0.27], [0.25, 0.27]]) { vat(x + dx, Y0 + 0.5, z + dz, 0xc8a05a); if (x > 0.5) vat(x + dx, Y0 + 1.18, z + dz, 0xb88a48); } } else { bag(x, Y0 + 0.4, z); if (x > 0.5) bag(x, Y0 + 0.92, z); } }
    F.box(0.02, 1.5, 2.2, 0xe8862c, 0.52, Y0 + 0.85, 0); F.box(0.9, 0.06, 0.5, 0xd8202a, -1.2, Y0 + 0.1, 0.62); F.box(0.05, 1.0, 0.05, 0xd8202a, -1.62, Y0 + 0.55, 0.62); F.box(0.05, 0.05, 0.3, 0x1a1a1a, -1.62, Y0 + 1.05, 0.62); // a strap, the pallet truck
    const fm = F.build(); if (fm) g.add(fm); }
  // what comes off (or goes on): pallets on the lift and on the street behind it
  const load = []; for (let i = 0; i < (o.lift === 'up' ? 0 : 4); i++) { const P = deps.kit(), onLift = i < 2, px = onLift ? X0 - 0.8 : X0 - 2.3, py = onLift ? 0.34 : 0.0, pz = (i % 2 ? 0.58 : -0.58);
    P.box(1.0, 0.12, 1.1, 0xb08a5a, px, py + 0.1, pz); for (const dz of [-0.45, 0, 0.45]) P.box(1.0, 0.08, 0.1, 0x9a7a4a, px, py + 0.04, pz + dz);
    if (kind === 'in') { for (const [dx, dz] of [[-0.25, -0.27], [0.25, -0.27], [-0.25, 0.27], [0.25, 0.27]]) { P.cyl(0.21, 0.21, 0.66, [0xc8a05a, 0xb88a48][(i + (dx > 0)) % 2], px + dx, py + 0.5, pz + dz, 10); P.cyl(0.215, 0.215, 0.04, 0x3a3e44, px + dx, py + 0.82, pz + dz, 10); } }
    else if (o.freight === 'cartons') { for (let k = 0; k < 6; k++) P.box(0.42, 0.3, 0.34, 0xc8a070, px + (k % 2 ? 0.22 : -0.22), py + 0.31 + Math.floor(k / 2) * 0.31, pz); }
    else { P.box(0.9, 0.5, 1.0, 0x2f62b8, px, py + 0.42, pz); P.box(0.9, 0.06, 1.0, 0xf4f2ec, px, py + 0.7, pz); P.box(0.92, 0.5, 0.04, 0xf4f2ec, px, py + 0.42, pz, 0, 0, 0); }
    const pm = P.build(); pm.castShadow = true; g.add(pm); load.push(pm); }
  stickers(deps, o, g, X0, X1, W, Y0, Y1);
  trackEngine(g, 'truck'); // a diesel six with a turbo (js/enginesound.js)
  return { g, load };
}

// the stickers: canvas decals on thin planes, a millimetre off the skin
function stickers(deps, o, g, X0, X1, W, Y0, Y1) {
  const { THREE } = deps, cv = deps.canvasTex;
  const put = (tex, w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), deps.lam({ map: tex, transparent: true })); m.position.set(x, y, z); m.rotation.y = ry; g.add(m); return m; };
  const side = (s) => (s < 0 ? Math.PI : 0), sz = (s) => s * (W / 2 + 0.01);
  // along the bottom of the box: website and phone
  const strip = cv(512, 48, (c) => { c.fillStyle = o.fg; c.fillRect(0, 0, 512, 48); c.fillStyle = o.bg; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText(`${o.web}  ·  ${o.phone}`, 256, 33); });
  // the erkend-transporteur badge (Kaaslandse Transport Logistiek), round
  const badge = cv(128, 128, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#1a3a7a'; c.lineWidth = 8; c.stroke(); c.fillStyle = '#1a3a7a'; c.font = 'bold 34px Arial'; c.textAlign = 'center'; c.fillText('KTL', 64, 64); c.font = 'bold 13px Arial'; c.fillText('ERKEND', 64, 86); c.fillText('TRANSPORTEUR', 64, 101); c.fillStyle = '#e8862c'; c.fillRect(30, 30, 68, 6); });
  // a green leaf: what the truck runs on
  const eco = cv(256, 96, (c) => { c.fillStyle = '#2f8a3a'; c.beginPath(); c.roundRect(4, 4, 248, 88, 18); c.fill(); c.fillStyle = '#d8f0b0'; c.beginPath(); c.ellipse(46, 48, 26, 16, -0.7, 0, Math.PI * 2); c.fill(); c.fillStyle = '#ffffff'; c.font = 'bold 22px Arial'; c.textAlign = 'left'; c.fillText(o.eco || 'Rijdt op', 82, 42); c.fillText(o.eco2 || 'frituurvet', 82, 70); });
  // the cab door: the firm and its address
  const door = cv(256, 96, (c) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, 256, 96); c.fillStyle = o.bg; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText(o.who, 128, 38); c.fillStyle = '#3a3a3a'; c.font = '16px Arial'; c.fillText(o.addr || 'Kaasland', 128, 64); c.fillText(o.phone, 128, 86); });
  for (const s of [-1, 1]) {
    put(strip, 4.6, 0.2, (X0 + X1) / 2, Y0 + 0.18, sz(s), side(s));
    put(badge, 0.42, 0.42, X1 - 0.45, Y1 - 0.42, sz(s) + s * 0.002, side(s));
    put(eco, 0.7, 0.26, X0 + 0.65, Y0 + 0.55, sz(s) + s * 0.002, side(s));
    put(door, 0.82, 0.31, 2.62, 1.77, s * 1.163, side(s));
  }
  // on the roof, for the view from above: the firm's name big, and its fleet number
  const roof = cv(512, 192, (c) => { c.fillStyle = o.bg; c.fillRect(0, 0, 512, 192); c.fillStyle = o.fg; c.fillRect(0, 160, 512, 14); (LOGOS[o.logo] || LOGOS.eddy)(c, 86, 86, 70); c.fillStyle = o.fg; c.font = 'bold 50px Arial'; c.textAlign = 'left'; c.fillText(o.who.toUpperCase(), 172, 100, 330); });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0 - 0.3, W - 0.3), deps.lam({ map: roof })); m.rotation.x = -Math.PI / 2; m.position.set((X0 + X1) / 2, Y1 + 0.035, 0); g.add(m); }
  // the rear: dode-hoek warnings on both corners, the 80 disc, "Hoe rij ik?"
  const dode = cv(128, 128, (c) => { c.fillStyle = '#f6d21a'; c.beginPath(); c.moveTo(64, 6); c.lineTo(124, 118); c.lineTo(4, 118); c.closePath(); c.fill(); c.strokeStyle = '#111'; c.lineWidth = 6; c.stroke(); c.fillStyle = '#111'; c.fillRect(30, 70, 34, 26); c.beginPath(); c.arc(84, 98, 10, 0, Math.PI * 2); c.arc(46, 102, 7, 0, Math.PI * 2); c.fill(); c.font = 'bold 13px Arial'; c.textAlign = 'center'; c.fillText('DODE HOEK', 64, 62); });
  const v80 = cv(96, 96, (c) => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(48, 48, 44, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#d8202a'; c.lineWidth = 9; c.stroke(); c.fillStyle = '#111'; c.font = 'bold 38px Arial'; c.textAlign = 'center'; c.fillText('80', 48, 62); });
  const hoe = cv(256, 64, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#111'; c.font = 'bold 20px Arial'; c.textAlign = 'center'; c.fillText('Hoe rij ik? Bel', 128, 26); c.fillStyle = o.bg; c.font = 'bold 22px Arial'; c.fillText(o.hoe || '0800-KAASKOP', 128, 54); });
  const rx = X0 - (o.lift === 'up' ? 0.22 : 0.07), ry = -Math.PI / 2;
  for (const s of [-1, 1]) put(dode, 0.36, 0.36, rx, Y0 + 0.75, s * 0.88, ry);
  put(v80, 0.3, 0.3, rx, Y0 + 1.3, 0.75, ry);
  put(hoe, 0.7, 0.18, rx, Y0 + 1.3, -0.55, ry);
}
