// Richer world surfaces (2026-11-21): procedural textures painted once at load, a world-space "macro" tint that breaks up
// tiling on big surfaces, upscaled + weathered mission floors, and a static mesh merger that pays for the extra detail.
// Everything here is drawn on canvases (no new downloads) in the spice-trader palette: saffron, turmeric, paprika, cumin,
// cardamom, cream.
//   LOW: phones (coarse pointer and a small screen) get half-size textures and skip the street clutter that only adds
//   draw calls. The Graphics setting (js/post.js) keeps working on top: Simpel hides the clutter group live.
import * as THREE from '../vendor/three.module.min.js';

export const LOW = (() => {
  try { return matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900; } catch (e) { return false; }
})();
const RES = LOW ? 0.5 : 1;

// ------------------------------------------------------------------ small helpers
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const clamp = (v, a = 0, b = 255) => (v < a ? a : v > b ? b : v);
const smooth = (e0, e1, x) => { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };
// tileable value noise on an n×n lattice
function vnoise(n, rand) {
  const L = new Float32Array(n * n); for (let i = 0; i < L.length; i++) L[i] = rand();
  return (u, v) => { // u, v in lattice units, wraps at n
    const x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = (x, y) => L[(((y % n) + n) % n) * n + (((x % n) + n) % n)];
    const top = a(x0, y0) + (a(x0 + 1, y0) - a(x0, y0)) * sx, bot = a(x0, y0 + 1) + (a(x0 + 1, y0 + 1) - a(x0, y0 + 1)) * sx;
    return top + (bot - top) * sy;
  };
}
function fbm(S, rand, oct = 4, base = 4) { // S×S tileable fractal noise, 0..1
  const ns = []; for (let o = 0; o < oct; o++) ns.push(vnoise(base << o, rand));
  const out = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let v = 0, amp = 0.5, tot = 0;
    for (let o = 0; o < oct; o++) { const k = (base << o) / S; v += ns[o](x * k, y * k) * amp; tot += amp; amp *= 0.5; }
    out[y * S + x] = v / tot;
  }
  return out;
}
function texFrom(c, rx = 1, ry = 1, srgb = true) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = LOW ? 2 : 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// normal map canvas from a tileable height field (0..1)
function normalCanvas(H, S, strength = 2) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), img = g.createImageData(S, S), d = img.data;
  const h = (x, y) => H[((y + S) % S) * S + ((x + S) % S)];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (h(x - 1, y) - h(x + 1, y)) * strength, dy = (h(x, y - 1) - h(x, y + 1)) * strength, l = Math.hypot(dx, dy, 1), k = (y * S + x) * 4;
    d[k] = 128 + (dx / l) * 127; d[k + 1] = 128 - (dy / l) * 127; d[k + 2] = 128 + (1 / l) * 127; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
function canvasOf(S, fill) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); const img = g.createImageData(S, S); fill(img.data); g.putImageData(img, 0, 0); return c; }
const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());

// ------------------------------------------------------------------ klinkers: Dutch brick pavers in herringbone
// tone: 'red' (paprika and cumin bricks, the street in the Drive photos) or 'grey' (parking bays, mixed with a few red)
export function klinker(tone = 'red') {
  return once('klinker' + tone, () => {
    const S = Math.round(512 * RES), U = S / 16, rand = rng(tone === 'red' ? 7 : 11), N = fbm(S, rand, 4, 8);
    const H = new Float32Array(S * S), col = new Uint8ClampedArray(S * S * 3);
    const PAL = tone === 'red'
      ? [[150, 72, 50], [128, 60, 44], [168, 92, 60], [112, 58, 46], [140, 84, 62], [96, 52, 42]]
      : [[132, 126, 118], [116, 110, 104], [148, 142, 132], [104, 98, 94], [126, 116, 106], [138, 128, 116], [122, 104, 92]];
    const hash = (a, b, k) => { let h = (a * 73856093) ^ (b * 19349663) ^ (k * 83492791); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const u = x / U, v = y / U, a = Math.floor(u), b = Math.floor(v), s = (((a - b) % 4) + 4) % 4;
      let x0, y0, w, h, id;
      if (s < 2) { x0 = a - s; y0 = b; w = 2; h = 1; id = hash(((x0 % 16) + 16) % 16, ((y0 % 16) + 16) % 16, 1); }
      else { x0 = a; y0 = s === 3 ? b : b - 1; w = 1; h = 2; id = hash(((x0 % 16) + 16) % 16, ((y0 % 16) + 16) % 16, 2); }
      const lx = (u - x0) / w, ly = (v - y0) / h, ex = Math.min(lx, 1 - lx) * w, ey = Math.min(ly, 1 - ly) * h, e = Math.min(ex, ey); // distance to the brick edge, in cell units
      const joint = e < 0.06, bevel = smooth(0.04, 0.16, e), n = N[y * S + x];
      const p = PAL[Math.floor(id * PAL.length) % PAL.length], shade = 0.88 + id * 0.16 + (n - 0.5) * 0.28 - (1 - bevel) * 0.18;
      const k = (y * S + x) * 3;
      if (joint) { const j = 0.75 + n * 0.4; col[k] = 150 * j; col[k + 1] = 138 * j; col[k + 2] = 112 * j; H[y * S + x] = 0.05 + n * 0.05; } // sand in the joints
      else { col[k] = clamp(p[0] * shade); col[k + 1] = clamp(p[1] * shade); col[k + 2] = clamp(p[2] * shade); H[y * S + x] = 0.35 + bevel * 0.5 + (n - 0.5) * 0.12 + id * 0.06; }
    }
    // a few dark spots of chewing gum and old oil, and moss creeping into some joints
    const map = canvasOf(S, (d) => { for (let i = 0; i < S * S; i++) { d[i * 4] = col[i * 3]; d[i * 4 + 1] = col[i * 3 + 1]; d[i * 4 + 2] = col[i * 3 + 2]; d[i * 4 + 3] = 255; } });
    const g = map.getContext('2d');
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(30,24,20,${0.12 + rand() * 0.2})`; g.beginPath(); g.arc(rand() * S, rand() * S, 1 + rand() * 2.5 * RES * 2, 0, 7); g.fill(); }
    for (let i = 0; i < 6; i++) { const x = rand() * S, y = rand() * S, r = (10 + rand() * 26) * RES * 2, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(20,16,12,.22)'); gr.addColorStop(1, 'rgba(20,16,12,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    return { map, normal: normalCanvas(H, S, 3) };
  });
}

// ------------------------------------------------------------------ asphalt: aggregate, tar-sealed cracks, patches
export function asphalt(tint = 'grey') {
  return once('asphalt' + tint, () => {
    const S = Math.round(512 * RES), rand = rng(tint === 'grey' ? 3 : 5), N = fbm(S, rand, 5, 4), H = new Float32Array(S * S);
    const base = tint === 'grey' ? [70, 70, 74] : [138, 64, 52]; // grey road, red fietspad (a weathered brick red, not signal red)
    const map = canvasOf(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const n = N[i], gr = rand(), stone = gr > 0.93 ? (rand() - 0.3) * 70 : 0, v = (n - 0.5) * 34 + stone + (gr - 0.5) * 16;
        d[i * 4] = clamp(base[0] + v); d[i * 4 + 1] = clamp(base[1] + v * 0.95); d[i * 4 + 2] = clamp(base[2] + v * 0.9); d[i * 4 + 3] = 255;
        H[i] = n * 0.4 + (gr > 0.93 ? 0.25 : 0) + gr * 0.08;
      }
    });
    const g = map.getContext('2d');
    // patches: slightly darker newer squares of tar
    // (patches and long cracks are decals now, placed at random along the road: in the tile they repeated every 6 m)
    // tar-sealed cracks: dark glossy wiggles
    g.lineCap = 'round';
    for (let i = 0; i < (tint === 'grey' ? 1 : 1); i++) {
      let x = rand() * S, y = rand() * S, a = rand() * 6.3; g.strokeStyle = 'rgba(16,16,18,.3)'; g.lineWidth = (1 + rand() * 1.2) * RES * 2; g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 9; k++) { a += (rand() - 0.5) * 0.9; x += Math.cos(a) * 7 * RES * 2; y += Math.sin(a) * 7 * RES * 2; g.lineTo(x, y); }
      g.stroke();
    }
    return { map, normal: normalCanvas(H, S, 2.5) };
  });
}

// ------------------------------------------------------------------ painted clapboard with wood grain (Zaanse houses)
export function clapboard() {
  return once('clap', () => {
    const W = Math.round(256 * RES), Hh = W * 2, rand = rng(21), c = document.createElement('canvas'); c.width = W; c.height = Hh; const g = c.getContext('2d');
    const board = Hh / 16;
    for (let y = 0; y < Hh; y += board) {
      const gr = g.createLinearGradient(0, y, 0, y + board); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.7, '#e6e6e6'); gr.addColorStop(0.94, '#b8b8b8'); gr.addColorStop(1, '#6a6a6a');
      g.fillStyle = gr; g.fillRect(0, y, W, board);
      for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(90,80,70,${0.03 + rand() * 0.05})`; g.fillRect(rand() * W, y + rand() * board * 0.8, 20 + rand() * 60, 1); } // grain under the paint
      if (rand() < 0.5) { const x = rand() * W; g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x, y, 1.5, board); } // butt joint
    }
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(120,100,80,${0.08 + rand() * 0.12})`; const x = rand() * W, y = Math.floor(rand() * 16) * board + board - 3; g.fillRect(x, y, 2 + rand() * 8, 2); } // paint chips at the board edges
    const vg = g.createLinearGradient(0, Hh * 0.82, 0, Hh); vg.addColorStop(0, 'rgba(70,60,50,0)'); vg.addColorStop(1, 'rgba(70,60,50,.18)'); g.fillStyle = vg; g.fillRect(0, 0, W, Hh); // splash grime at the bottom of each repeat
    return c;
  });
}

// ------------------------------------------------------------------ stone coping / hardsteen (Belgian bluestone) for plinths and quays
export function hardsteen() {
  return once('hardsteen', () => {
    const S = Math.round(256 * RES), rand = rng(31), N = fbm(S, rand, 5, 4), H = new Float32Array(S * S);
    const map = canvasOf(S, (d) => {
      for (let i = 0; i < S * S; i++) {
        const x = i % S, n = N[i], fleck = rand() > 0.97 ? 30 : 0, joint = x % (S / 2) < 2 ? -40 : 0, v = 96 + (n - 0.5) * 40 + fleck + joint;
        d[i * 4] = clamp(v * 0.92); d[i * 4 + 1] = clamp(v * 0.95); d[i * 4 + 2] = clamp(v); d[i * 4 + 3] = 255; H[i] = n * 0.6 + (joint ? -0.3 : 0) + (fleck ? 0.1 : 0);
      }
    });
    return { map, normal: normalCanvas(H, S, 2) };
  });
}

// ------------------------------------------------------------------ decals: drain gully, manhole, oil stain, tree grate, leaf litter
export function decal(kind) {
  return once('decal' + kind, () => {
    const S = Math.round(128 * Math.max(RES, 0.75)) * (kind === 'manhole' || kind === 'grate' ? 2 : 1), c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), rand = rng(kind.length * 17);
    const s = S / 128; g.scale(s, s);
    if (kind === 'gully') { // kolk: cast iron grate in a kerb-side frame
      g.fillStyle = '#4a4844'; g.fillRect(8, 30, 112, 68); g.fillStyle = '#1c1c1e'; g.fillRect(16, 38, 96, 52);
      g.fillStyle = '#5a5854'; for (let x = 20; x < 108; x += 9) g.fillRect(x, 38, 4, 52); g.fillRect(16, 62, 96, 4);
      g.fillStyle = 'rgba(160,110,60,.25)'; for (let i = 0; i < 30; i++) g.fillRect(16 + rand() * 96, 38 + rand() * 52, 2, 2); // rust
    } else if (kind === 'manhole') {
      g.translate(64, 64); g.fillStyle = '#3e3c3a'; g.beginPath(); g.arc(0, 0, 62, 0, 7); g.fill(); g.fillStyle = '#56524c'; g.beginPath(); g.arc(0, 0, 54, 0, 7); g.fill();
      g.strokeStyle = '#34322e'; g.lineWidth = 3; for (let r = 14; r < 54; r += 10) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.stroke(); }
      for (let k = 0; k < 12; k++) { g.save(); g.rotate(k * Math.PI / 6); g.fillStyle = '#34322e'; g.fillRect(-1.5, -54, 3, 40); g.restore(); }
      g.fillStyle = '#6a665e'; g.font = '900 13px Arial'; g.textAlign = 'center'; g.fillText('KAASLAND', 0, 5);
      g.fillStyle = 'rgba(150,100,50,.2)'; for (let i = 0; i < 40; i++) g.fillRect(-50 + rand() * 100, -50 + rand() * 100, 2, 2);
    } else if (kind === 'oil') {
      for (let i = 0; i < 7; i++) { const x = 30 + rand() * 68, y = 30 + rand() * 68, r = 10 + rand() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(14,12,10,.55)'); gr.addColorStop(0.7, 'rgba(14,12,10,.25)'); gr.addColorStop(1, 'rgba(14,12,10,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    } else if (kind === 'grate') { // round cast-iron tree grate with radial slots
      g.translate(64, 64); g.fillStyle = '#2e2c2a'; g.beginPath(); g.arc(0, 0, 63, 0, 7); g.fill();
      g.fillStyle = '#4a4640'; g.beginPath(); g.arc(0, 0, 60, 0, 7); g.fill(); g.fillStyle = '#3a2a1c'; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill();
      g.strokeStyle = '#1e1c1a'; g.lineWidth = 3; for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); g.lineTo(Math.cos(a) * 56, Math.sin(a) * 56); g.stroke(); }
      for (const r of [28, 42]) { g.beginPath(); g.arc(0, 0, r, 0, 7); g.lineWidth = 4; g.strokeStyle = '#56524a'; g.stroke(); }
    } else if (kind === 'patch') { // a newer square of tar where the road was opened up: darker, crisp sealed edges
      const P = [[14 + rand() * 8, 30 + rand() * 6], [112 - rand() * 8, 32 + rand() * 6], [114 - rand() * 6, 96 - rand() * 8], [16 + rand() * 6, 98 - rand() * 6]];
      g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fillStyle = 'rgba(20,20,24,.11)'; g.fill(); g.strokeStyle = 'rgba(8,8,10,.22)'; g.lineWidth = 2; g.stroke();
      for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(${rand() < 0.5 ? '10,10,12' : '90,90,96'},${0.1 + rand() * 0.15})`; g.fillRect(18 + rand() * 92, 34 + rand() * 60, 1.5, 1.5); }
    } else if (kind === 'crack') { // tar-sealed crack: a glossy dark wiggle with branches
      g.lineCap = 'round'; g.strokeStyle = 'rgba(12,12,14,.32)';
      const run = (x, y, a, n, w) => { g.lineWidth = w; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < n; k++) { a += (rand() - 0.5) * 0.9; x += Math.cos(a) * 7; y += Math.sin(a) * 7; g.lineTo(x, y); if (w > 1.2 && rand() < 0.12) { g.stroke(); run(x, y, a + (rand() < 0.5 ? 1 : -1), 4, w * 0.6); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); } } g.stroke(); };
      run(8, 64, (rand() - 0.5) * 0.4, 16, 1.8);
    } else if (kind === 'leaves') { // fallen linden leaves in saffron and turmeric
      for (let i = 0; i < 38; i++) { const x = rand() * 128, y = rand() * 128; g.save(); g.translate(x, y); g.rotate(rand() * 6.3); g.fillStyle = ['#d89a2a', '#e8b84a', '#b8782a', '#8a9a3a', '#c8602a'][i % 5]; g.globalAlpha = 0.7 + rand() * 0.3; g.beginPath(); g.ellipse(0, 0, 5, 3, 0, 0, 7); g.fill(); g.restore(); }
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  });
}

// ------------------------------------------------------------------ macro variation: big surfaces stop looking tiled
// Multiplies the surface colour by soft world-space noise (two scales) so 140 m of paving or a level floor shows
// sun-bleached and dirty patches instead of one repeating tile. One shader chunk, shared program per material type.
const MACRO_VS = 'varying vec3 vMacroW;';
const MACRO_FS = `varying vec3 vMacroW; uniform float uMacroAmt; uniform float uMacroScale; uniform float uMacroGrime;
float mcH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float mcN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mcH(i), mcH(i + vec2(1.0, 0.0)), f.x), mix(mcH(i + vec2(0.0, 1.0)), mcH(i + vec2(1.0, 1.0)), f.x), f.y); }`;
export function macro(m, amt = 0.16, scale = 0.12, grime = 0) { // grime: darker splash zone at the foot of walls
  if (!m || m.userData.macro) return m;
  m.userData.macro = true;
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uMacroAmt = { value: amt }; sh.uniforms.uMacroScale = { value: scale }; sh.uniforms.uMacroGrime = { value: grime };
    sh.vertexShader = MACRO_VS + '\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvMacroW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = MACRO_FS + '\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 mp = vec2(vMacroW.x + vMacroW.y * 0.6, vMacroW.z - vMacroW.y * 0.6) * uMacroScale; float mn = mcN(mp) * 0.65 + mcN(mp * 3.7 + 11.0) * 0.35;
        diffuseColor.rgb *= 1.0 + (mn - 0.5) * 2.0 * uMacroAmt; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04, 0.98, 0.9), smoothstep(0.55, 0.85, mcN(mp * 0.5 + 3.0)) * uMacroAmt * 2.0);
        diffuseColor.rgb *= 1.0 - uMacroGrime * (1.0 - smoothstep(0.0, 0.55, vMacroW.y)); }`);
  };
  m.customProgramCacheKey = () => 'macro' + (prev ? prev.toString().length : 0);
  m.needsUpdate = true;
  return m;
}

// ------------------------------------------------------------------ road wear (2026-12-06 art pass): darker polished wheel paths in each
// lane, a dirty damp gutter along both kerbs and a lighter dry crown, all from the strip's own across-the-road uv (v 0..1 kerb to kerb),
// so one material serves the home street, the districts and the roam streets without any extra texture.
export function roadWear(m, lanes = 2) {
  if (!m || m.userData.road) return m;
  m.userData.road = true;
  const prev = m.onBeforeCompile, prevKey = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev(sh, r);
    sh.uniforms.uLanes = { value: lanes };
    sh.vertexShader = 'varying float vRoadV;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvRoadV = uv.y;');
    sh.fragmentShader = 'varying float vRoadV; uniform float uLanes;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float lv = fract(vRoadV * uLanes); // 0..1 across one lane
        float wheel = exp(-pow((lv - 0.27) / 0.07, 2.0)) + exp(-pow((lv - 0.73) / 0.07, 2.0));
        float edge = min(vRoadV, 1.0 - vRoadV), gutter = 1.0 - smoothstep(0.0, 0.07, edge);
        diffuseColor.rgb *= (1.0 - wheel * 0.11) * (1.0 - gutter * 0.22);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.92, 0.94, 1.0), gutter * 0.5); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n{ float lv2 = fract(vRoadV * uLanes); roughnessFactor *= 1.0 - 0.18 * (exp(-pow((lv2 - 0.27) / 0.07, 2.0)) + exp(-pow((lv2 - 0.73) / 0.07, 2.0))); }');
  };
  m.customProgramCacheKey = () => 'road' + prevKey;
  m.needsUpdate = true;
  return m;
}

// ------------------------------------------------------------------ PBR-ish material from a {map, normal} pair
export function surface(pair, rx, ry, opt = {}) {
  const m = new THREE.MeshStandardMaterial({ map: texFrom(pair.map, rx, ry), color: opt.color ?? 0xffffff, roughness: opt.rough ?? 0.92, metalness: 0 });
  if (pair.normal && !LOW) { m.normalMap = texFrom(pair.normal, rx, ry, false); const k = opt.nscale ?? 0.9; m.normalScale.set(k, k); }
  return opt.macro === false ? m : macro(m, opt.macroAmt ?? 0.14, opt.macroScale ?? 0.1);
}
export function clapTexture(rx = 1, ry = 3) { return texFrom(clapboard(), rx, ry); }

// ------------------------------------------------------------------ mission floors: crisp 4× redraw + wear + a bump map
// Levels paint their floors as 64×64 canvas drawings. enrichFloor() runs the same drawing at 4× scale (so lines stay sharp
// instead of being magnified), then lays fine grain, scuffs and a vignette of grime over it, and derives a height map
// from the brightness so grout lines and planks catch the light.
export function enrichFloor(draw, key) {
  const K = LOW ? 2 : 4, S = 64 * K, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.save(); g.scale(K, K); try { draw(g, 64, 64); } catch (e) { /* a level's drawing that needs the 64 px canvas */ } g.restore();
  const rand = rng(key ? [...key].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7) : 9), N = fbm(S, rand, 4, 4);
  const img = g.getImageData(0, 0, S, S), d = img.data, H = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) {
    const n = N[i], gr = rand(), k = 1 + (n - 0.5) * 0.16 + (gr - 0.5) * 0.07;
    d[i * 4] = clamp(d[i * 4] * k); d[i * 4 + 1] = clamp(d[i * 4 + 1] * k); d[i * 4 + 2] = clamp(d[i * 4 + 2] * k);
    H[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255 * 0.7 + n * 0.3;
  }
  g.putImageData(img, 0, 0);
  g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = K * 0.5; for (let i = 0; i < 10; i++) { g.beginPath(); const x = rand() * S, y = rand() * S; g.moveTo(x, y); g.quadraticCurveTo(x + (rand() - 0.5) * S * 0.3, y + (rand() - 0.5) * S * 0.3, x + (rand() - 0.5) * S * 0.4, y + (rand() - 0.5) * S * 0.4); g.stroke(); } // scuffs
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOW ? 2 : 8;
  if (!LOW) NORMALS.set(t.source, new THREE.CanvasTexture(normalCanvas(H, S, 3.5)));
  return t;
}
// (2026-12-24, graphics overhaul) floors with real material: the level still paints a 64 px swatch, which now only sets the palette and pattern. By the
// floor's name it is laid as street bricks (elleboogverband, herringbone, or running bond), as staggered boards with grain, knots and nail heads, or as
// glazed tiles with a rounded edge, a slightly different tone per tile and grout that catches the light. Anything else keeps enrichFloor().
const BRICKY = /^(brick|cobble|sidecobble|cellar|cellarbrick)$/, BOARDS = /^(panel|pine|planks|wood|deck|quay|sidequay|pier|redwood|timber|parquet)$/;
const TILED = { tiles: 4, kitchen: 4, coldtile: 4, brew: 4, orange: 4, shoptile: 4, friettile: 4, deli: 4, lounge: 0, checker: 2, checkbw: 2 };
export function floorArt(key, draw) {
  const kind = BRICKY.test(key) ? 'brick' : BOARDS.test(key) ? 'board' : TILED[key] ? 'tile' : key === 'asphalt' ? 'asphalt' : '';
  if (!kind) return enrichFloor(draw, key);
  const src = document.createElement('canvas'); src.width = src.height = 64; const sg = src.getContext('2d', { willReadFrequently: true });
  try { draw(sg, 64, 64); } catch (e) { return enrichFloor(draw, key); }
  const P = sg.getImageData(0, 0, 64, 64).data, px = (x, y) => { const k = ((y & 63) * 64 + (x & 63)) * 4; return [P[k], P[k + 1], P[k + 2]]; };
  const S = Math.round(512 * RES), rand = rng([...key].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)), N = once('floorN', () => fbm(S, rng(21), 5, 4));
  const H = new Float32Array(S * S), hash = (a, b, k) => { let h = (a * 73856093) ^ (b * 19349663) ^ (k * 83492791); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const avg = [0, 0, 0]; for (let i = 0; i < 4096; i++) for (let a = 0; a < 3; a++) avg[a] += P[i * 4 + a] / 4096;
  let c;
  if (kind === 'asphalt') { const a = asphalt('grey'), t = new THREE.CanvasTexture(a.map); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOW ? 2 : 8; if (!LOW) NORMALS.set(t.source, new THREE.CanvasTexture(a.normal)); return t; }
  if (kind === 'brick') {
    const lum = (avg[0] + avg[1] + avg[2]) / 3, lift = lum < 90 ? 1.32 : 1.1, run = /^cellar/.test(key), U = S / 12; // the swatches were very dark: klinkers are mid-toned, and night comes from the lights
    const warm = [[1.07, 0.97, 0.91], [0.95, 0.93, 0.95], [1.1, 1.02, 0.95], [0.88, 0.87, 0.89], [1.04, 0.99, 0.96], [1.0, 1.0, 1.02]];
    c = canvasOf(S, (d) => {
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = x / U, v = y / U; let x0, y0, w, h, or;
        if (run) { const row = Math.floor(v), o = row & 1; x0 = Math.floor((u - o) / 2) * 2 + o; y0 = row; w = 2; h = 1; or = 1; }
        else { const a = Math.floor(u), b = Math.floor(v), s = (((a - b) % 4) + 4) % 4; if (s < 2) { x0 = a - s; y0 = b; w = 2; h = 1; or = 1; } else { x0 = a; y0 = s === 3 ? b : b - 1; w = 1; h = 2; or = 2; } }
        const id = hash(((x0 % 12) + 12) % 12, ((y0 % 12) + 12) % 12, or), id2 = (id * 97.3) % 1, n = N[y * S + x], q = y * S + x, k = q * 4;
        const lx = (u - x0) / w, ly = (v - y0) / h, wob = (n - 0.5) * 0.05, e = Math.min(Math.min(lx, 1 - lx) * w, Math.min(ly, 1 - ly) * h) + wob, bev = smooth(0.05, 0.2, e);
        if (e < 0.065) { const j = 0.5 + n * 0.45; d[k] = clamp(avg[0] * j + 34); d[k + 1] = clamp(avg[1] * j + 30); d[k + 2] = clamp(avg[2] * j + 24); H[q] = 0.1 + n * 0.08; }
        else { const t = warm[Math.floor(id * 6) % 6], g = lift * (0.9 + id2 * 0.2 + (n - 0.5) * 0.26 - (1 - bev) * 0.2 + (rand() - 0.5) * 0.09); d[k] = clamp(avg[0] * t[0] * g); d[k + 1] = clamp(avg[1] * t[1] * g); d[k + 2] = clamp(avg[2] * t[2] * g); H[q] = 0.4 + bev * 0.4 + (n - 0.5) * 0.16 + id * 0.1; }
        d[k + 3] = 255;
      }
    });
  } else if (kind === 'board') {
    const up = /^(deck|pier)$/.test(key), cols = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (up ? px(i * 8 + 4, 36) : px(36, i * 8 + 4))), B = 8, bw = S / B;
    c = canvasOf(S, (d) => {
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const al = up ? y : x, ac = up ? x : y, b = Math.floor(ac / bw), cut = Math.floor(hash(b, 3, 5) * S), seg = ((al - cut + S) % S), id = hash(b, 1, 9), f = (ac % bw) / bw, n = N[y * S + x];
        const warp = N[((b * 61 + (al >> 2)) % S) * S + ((ac >> 1) + b * 37) % S], ring = Math.sin((f * 5 + warp * 9 + id * 20) * 3.1) * 0.5 + 0.5, fine = N[((ac * 7 + b * 13) % S) * S + ((al >> 3) % S)];
        const kx = (seg - S * (0.25 + 0.5 * id)) / (bw * 0.5), ky = (f - 0.3 - id * 0.4) * 2.4, kn = id > 0.45 ? Math.exp(-(kx * kx + ky * ky) * 7) : 0; // a knot in about half the boards
        const e = Math.min(f, 1 - f) * bw, end = Math.min(seg, S - seg), gap = Math.min(e, end), q = y * S + x, k = q * 4, C = cols[b];
        let g = 0.86 + id * 0.22 + (ring - 0.5) * 0.16 + (fine - 0.5) * 0.24 + (n - 0.5) * 0.16 - kn * 0.42;
        const j = smooth(0.6 * RES, 3.4 * RES, gap), nail = Math.hypot(end - 9 * RES, Math.min(f, 1 - f) * bw - bw * 0.22) < 1.7 * RES;
        if (nail) g *= 0.45; g *= 0.3 + 0.7 * j;
        d[k] = clamp(C[0] * g * 1.05); d[k + 1] = clamp(C[1] * g); d[k + 2] = clamp(C[2] * g * 0.96); d[k + 3] = 255;
        H[q] = 0.2 + j * 0.55 + (ring - 0.5) * 0.09 + (fine - 0.5) * 0.12 - kn * 0.1;
      }
    });
  } else {
    const T = TILED[key], tw = S / T, sw = 64 / T, plain = px(sw / 2, sw / 2);
    const dk = plain.map((v) => v * 0.62); // grout
    c = canvasOf(S, (d) => {
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const a = Math.floor(x / tw), b = Math.floor(y / tw), C = px(a * sw + sw / 2, b * sw + sw / 2), id = hash(a, b, 3), n = N[y * S + x], q = y * S + x, k = q * 4;
        const ex = Math.min(x % tw, tw - 1 - (x % tw)), ey = Math.min(y % tw, tw - 1 - (y % tw)), e = Math.min(ex, ey) / RES, r = 7, cr = ex / RES < r && ey / RES < r ? r - Math.hypot(r - ex / RES, r - ey / RES) : e, bev = smooth(1.6, 6, cr);
        if (cr < 1.8) { const j = 0.8 + n * 0.4; d[k] = clamp(dk[0] * j + 8); d[k + 1] = clamp(dk[1] * j + 6); d[k + 2] = clamp(dk[2] * j); H[q] = 0.1; }
        else { const vein = Math.abs(n - 0.5) < 0.012 ? 0.05 : 0, g = 0.95 + (id - 0.5) * 0.1 + (n - 0.5) * 0.12 - (1 - bev) * 0.1 - vein + (1 - (y % tw) / tw) * 0.05; d[k] = clamp(C[0] * g); d[k + 1] = clamp(C[1] * g); d[k + 2] = clamp(C[2] * g * 0.99); H[q] = 0.3 + bev * 0.5 + (n - 0.5) * 0.05; }
        d[k + 3] = 255;
      }
    });
  }
  const g = c.getContext('2d');
  for (let i = 0; i < (kind === 'tile' ? 5 : 8); i++) { const x = rand() * S, y = rand() * S, r = (14 + rand() * 40) * RES, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(24,16,10,.13)'); gr.addColorStop(1, 'rgba(24,16,10,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } // worn, spilled on
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOW ? 2 : 8;
  if (!LOW) NORMALS.set(t.source, new THREE.CanvasTexture(normalCanvas(H, S, kind === 'board' ? 2.2 : 3)));
  return t;
}
const NORMALS = new WeakMap(); // floor texture source -> its normal map (clones share the source)
export function normalOf(t) { const n = t && NORMALS.get(t.source); if (!n) return null; const c = n.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.copy(t.repeat); return c; }

// ------------------------------------------------------------------ static merge: one mesh per material look inside a group
// The street's houses are built from dozens of little boxes, each with its own material clone. mergeStatic() bakes the
// plain ones (no texture flagged as a sign, no additive glow) into one mesh per look, which pays for the new detail.
// bake(): one part's attribute straight into the merged array, unrolled from its index and moved by its matrix. It gives
// the same numbers as toNonIndexed() + applyMatrix4() + a copy (positions: the full matrix with the w divide; normals: the
// normal matrix, then normalised), without the two throwaway geometries per part that made a house cost ~11 ms to merge.
const NM = new THREE.Matrix3(), BV = new THREE.Vector3();
// (gameplay audit F2/F3) a kit mesh with coarse parts (a part's geometry carries userData.shadow, the tree crowns) gets a position-only
// copy built from those: js/rootcull.js draws it into the sun's shadow map in its place. A linden's crown is 3.2k triangles of
// detail-2 blobs; its shadow from detail-1 blobs looks the same at the map's 2-4 cm texels and costs a quarter. Kept here, not in
// userData, so a clone() never carries it (and never draws a stale copy)
export const SHADOW_GEO = new WeakMap();
function bake(arr, off, size, name, g, mx) {
  const a = g.attributes[name], idx = g.index, n = idx ? idx.count : a.count, ia = idx ? idx.array : null, flat = !a.isInterleavedBufferAttribute && !a.normalized;
  const src = a.array, isz = a.itemSize, pos = name === 'position', nor = name === 'normal';
  if (pos || nor) { // the matrix arithmetic of three's Vector3.applyMatrix4 / applyMatrix3 + normalize, written out in the same order (same numbers, no calls per vertex)
    const r = pos ? mx.elements : NM.getNormalMatrix(mx).elements;
    for (let i = 0; i < n; i++) {
      const v = ia ? ia[i] : i, o = (off + i) * size; let x, y, z;
      if (flat) { x = src[v * isz]; y = src[v * isz + 1]; z = src[v * isz + 2]; } else { BV.fromBufferAttribute(a, v); x = BV.x; y = BV.y; z = BV.z; }
      if (pos) { const w = 1 / (r[3] * x + r[7] * y + r[11] * z + r[15]); arr[o] = (r[0] * x + r[4] * y + r[8] * z + r[12]) * w; arr[o + 1] = (r[1] * x + r[5] * y + r[9] * z + r[13]) * w; arr[o + 2] = (r[2] * x + r[6] * y + r[10] * z + r[14]) * w; }
      else { const X = r[0] * x + r[3] * y + r[6] * z, Y = r[1] * x + r[4] * y + r[7] * z, Z = r[2] * x + r[5] * y + r[8] * z, q = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); arr[o] = X * q; arr[o + 1] = Y * q; arr[o + 2] = Z * q; }
    }
    return off + n;
  }
  for (let i = 0; i < n; i++) {
    const v = ia ? ia[i] : i, o = (off + i) * size;
    if (flat) { for (let k = 0; k < size; k++) arr[o + k] = k < isz ? src[v * isz + k] : 0; }
    else { for (let k = 0; k < size; k++) arr[o + k] = k < isz ? a.getComponent(v, k) : 0; }
  }
  return off + n;
}
export function mergeStatic(group, keep = () => false) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), buckets = new Map(), drop = [];
  group.traverse((o) => {
    if (!o.isMesh || o === group || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || o.geometry.userData.lod || keep(o)) return; // (a kit with a far LOD draws a range of its arrays: bake() would take both crowns)
    const m = o.material; if (m.blending !== THREE.NormalBlending || (m.map && m.map.userData && m.map.userData.sign) || m.userData.baseOp !== undefined) return;
    let p = o.parent, ok = true; while (p && p !== group) { if (!p.visible) ok = false; p = p.parent; } if (!ok || (!o.visible && !o.userData.lodFar)) return; // lodFar: a hidden coarse twin (js/vehicles.js farTyre), merged as the far draw range
    const key = [m.type, m.color ? m.color.getHex() : 0, m.map ? m.map.uuid : '', m.normalMap ? m.normalMap.uuid : '', m.bumpMap ? m.bumpMap.uuid : '', m.emissive ? m.emissive.getHex() : '', m.transparent, m.side, m.flatShading, m.vertexColors, o.castShadow, m.userData.mergeKey || ''].join('|');
    if (!buckets.has(key)) buckets.set(key, { m, cast: o.castShadow, recv: o.receiveShadow, parts: [], objs: [] });
    const mx = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld);
    buckets.get(key).parts.push({ g: o.geometry, mx, kd: o.userData.lodNear ? 1 : o.userData.lodFar ? 2 : 0 }); buckets.get(key).objs.push(o);
  });
  for (const b of buckets.values()) {
    if (b.parts.length < 2) continue;
    const lod = b.parts.some((p) => p.kd === 2); if (lod) b.parts.sort((x, y) => [0, -1, 1][x.kd] - [0, -1, 1][y.kd]); // fine twins first, then the rest, then the coarse twins: a near and a far draw range (js/rootcull.js)
    drop.push(...b.objs);
    const names = ['position', 'normal', 'uv', 'color'].filter((n) => b.parts.every((p) => p.g.attributes[n]));
    let total = 0; for (const p of b.parts) total += p.g.index ? p.g.index.count : p.g.attributes.position.count;
    const geo = new THREE.BufferGeometry();
    for (const n of names) {
      const size = b.parts[0].g.attributes[n].itemSize, arr = new Float32Array(total * size); let off = 0;
      for (const p of b.parts) off = bake(arr, off, size, n, p.g, p.mx);
      geo.setAttribute(n, new THREE.BufferAttribute(arr, size));
    }
    geo.computeBoundingSphere();
    if (lod) { const n = (p) => (p.g.index ? p.g.index.count : p.g.attributes.position.count); let nA = 0, nC = 0; for (const p of b.parts) { if (p.kd === 1) nA += n(p); if (p.kd === 2) nC += n(p); } geo.setDrawRange(0, total - nC); geo.userData.lod = [0, total - nC, nA, total - nA, 1]; } // [.., 1]: it moves (a car): distance from its sphere each frame
    const mesh = new THREE.Mesh(geo, b.m); mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.userData.merged = true; group.add(mesh);
  }
  for (const o of drop) o.parent.remove(o);
  return group;
}

// ------------------------------------------------------------------ vertex-coloured detail kit: one geometry, one material
// Builders push coloured boxes / cylinders into a kit; build() returns a single mesh (vertexColors) for one draw call.
export function kit() {
  // each part is kept as (geometry, matrix, colour) and only baked at build(): straight into the merged arrays, unrolled and
  // moved by bake() above. The numbers are the ones the old per-part toNonIndexed() + clone() + applyMatrix4() gave, without
  // three throwaway geometries per box (a 120 m street piece pushes ~300 boxes). A geometry must not change after push().
  const parts = [], tmp = new THREE.Object3D(), col = new THREE.Color(), shapes = new Map();
  const shape = (t, a, b, c, d, make) => { const k = t + a + '|' + b + '|' + c + '|' + d; let g = shapes.get(k); if (!g) shapes.set(k, (g = make())); return g; }; // the same box or cylinder again (180 bollards a street piece): one geometry, baked once per use
  function push(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, rz); tmp.scale.set(sx, sy, sz); tmp.updateMatrix(); col.set(color);
    parts.push({ geo, mx: tmp.matrix.clone(), r: col.r, g: col.g, b: col.b, canopy: !!geo.userData.canopy, jitter: geo.userData.jitter || 0 });
  }
  function paint(c, pos, nor, o, n, p) { // vertex colours, from the baked (moved) normals and positions, as before
    if (p.canopy) { // leaf mass, painted like a spotprent: dark hollow underneath, sunlit crown, smooth across facets
      for (let i = 0; i < n; i++) {
        const j = (o + i) * 3, ny = nor[j + 1], lit = Math.max(0, nor[j] * 0.35 + ny * 0.8 + nor[j + 2] * 0.25), w = Math.sin(pos[j] * 2.1 + pos[j + 2] * 1.7) * 0.04;
        const v = 0.58 + lit * 0.55 + w, sun = Math.max(0, ny - 0.55) * 0.5; // the top catches warm light
        c[j] = p.r * v + sun * 0.16; c[j + 1] = p.g * v + sun * 0.1; c[j + 2] = p.b * v * 0.92;
      }
    } else for (let i = 0; i < n; i++) { const j = (o + i) * 3, v = 0.92 + ((i * 2654435761) % 97) / 97 * 0.16 * p.jitter; c[j] = p.r * v; c[j + 1] = p.g * v; c[j + 2] = p.b * v; }
  }
  // detail(FAR): what is under a pixel or two wide from FAR metres on is left out there (js/rootcull.js): bars, gutters and laths
  // whole, and of plates (windows, doors, fences, roofs, paint on the road) the edges
  let far = 0;
  const sides = (w, h, d, which, on) => shape('s' + which + on, w, h, d, 0, () => { const b = new THREE.BoxGeometry(w, h, d), g = new THREE.BufferGeometry(), ix = []; for (let f = 0; f < 6; f++) if ((which & (1 << f) ? 1 : 0) === on) for (let i = 0; i < 6; i++) ix.push(b.index.getX(f * 6 + i)); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, b.attributes[k]); g.setIndex(ix); return g; }); // some faces of a box: +x -x +y -y +z -z are bits 0 to 5
  function fineBox(w, h, d, color, x, y, z, ry, rx, rz) {
    const lo = Math.min(w, h, d), hi = Math.max(w, h, d), mid = w + h + d - lo - hi, flat = h <= 0.06 && y < 0.3 && !rx && !rz; // flat: painted on the ground
    if (flat || (lo <= 0.16 && mid >= 0.2)) { const f = flat || h === lo ? 12 : w === lo ? 3 : 48; push(sides(w, h, d, flat ? 4 : f, 1), color, x, y, z, rx, ry, rz); push(sides(w, h, d, f, 0), color, x, y, z, rx, ry, rz); } // (nobody sees the underside of paint)
    else { push(shape('b', w, h, d, 0, () => new THREE.BoxGeometry(w, h, d)), color, x, y, z, rx, ry, rz); if (mid >= 0.2) return; }
    parts[parts.length - 1].slight = true;
  }
  const api = {
    detail(m = 85) { far = m; return api; },
    box(w, h, d, color, x, y, z, ry = 0, rx = 0, rz = 0) { if (far) fineBox(w, h, d, color, x, y, z, ry, rx, rz); else push(shape('b', w, h, d, 0, () => new THREE.BoxGeometry(w, h, d)), color, x, y, z, rx, ry, rz); },
    cyl(rt, rb, h, color, x, y, z, seg = 8, rx = 0, ry = 0, rz = 0) { push(shape('c', rt, rb, h, seg, () => new THREE.CylinderGeometry(rt, rb, h, seg)), color, x, y, z, rx, ry, rz); },
    geo(g, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { push(g, color, x, y, z, rx, ry, rz, sx, sy, sz); },
    get count() { return parts.length; },
    // the same mesh as build(), baked over k calls (one a frame, js/roam.js): a slice of the parts each, into arrays sized up
    // front; the last call makes the mesh, which mesh() then returns (null for an empty kit, as build() does)
    buildSteps(k = 1, mat) {
      let st = null, m = null; const steps = [];
      for (let s = 0; s < k; s++) steps.push(() => {
        if (!st) { const fine = parts.filter((p) => p.geo.userData.shadow), ord = fine.length ? [...fine.map((p) => [p, p.geo, 1]), ...parts.filter((p) => !p.geo.userData.shadow).map((p) => [p, p.geo, 0]), ...fine.map((p) => [p, p.geo.userData.shadow, 2])] : far ? [...parts.filter((p) => !p.slight).map((p) => [p, p.geo, 0]), ...parts.filter((p) => p.slight).map((p) => [p, p.geo, 0])] : parts.map((p) => [p, p.geo, 0]); // crowns first, then the rest, then the crowns again coarse: the far LOD is a draw range of the same arrays (js/rootcull.js, Almere frame pass)
          const cnt = ord.map(([, g]) => (g.index ? g.index.count : g.attributes.position.count)), at = []; let total = 0, nA = 0, nC = 0; ord.forEach(([, , kd], i) => { at.push(total); total += cnt[i]; if (kd === 1) nA += cnt[i]; if (kd === 2) nC += cnt[i]; });
          let nBig = 0; if (far && !fine.length) ord.forEach(([p], i) => { if (!p.slight) nBig += cnt[i]; });
          st = { n: ord.length, nBig, ord, cnt, at, total, nA, nC, pos: new Float32Array(total * 3), nor: new Float32Array(total * 3), uv: new Float32Array(total * 2), c: new Float32Array(total * 3) };
          if (fine.length) { const sat = []; let sn = 0; for (const [p, g, kd] of ord) { if (kd === 2) continue; const sg = kd ? p.geo.userData.shadow : g; sat.push(sn); sn += sg.index ? sg.index.count : sg.attributes.position.count; } st.sat = sat; st.sp = new Float32Array(sn * 3); } } // the coarse shadow copy (SHADOW_GEO)
        if (!st.n) return;
        const { pos, nor, uv, c, cnt, at, ord } = st;
        for (let q = Math.floor((st.n * s) / k), q1 = Math.floor((st.n * (s + 1)) / k); q < q1; q++) { const [p, g, kd] = ord[q], off = at[q];
          bake(pos, off, 3, 'position', g, p.mx); bake(nor, off, 3, 'normal', g, p.mx); if (g.attributes.uv) bake(uv, off, 2, 'uv', g, p.mx); // no uv: zeros, as before
          paint(c, pos, nor, off, cnt[q], p); if (st.sp && kd !== 2) bake(st.sp, st.sat[q], 3, 'position', kd ? p.geo.userData.shadow : g, p.mx); }
        if (s < k - 1) return;
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
        if (st.nC) { geo.setDrawRange(0, st.total - st.nC); geo.userData.lod = [0, st.total - st.nC, st.nA, st.total - st.nA]; } // [near start, count, far start, count] (vertices): js/rootcull.js picks one by the camera's distance
        if (st.nBig && st.nBig < st.total) geo.userData.lod = [0, st.total, 0, st.nBig, 0, far];
        parts.length = 0; shapes.clear(); geo.computeBoundingSphere();
        m = new THREE.Mesh(geo, mat || kitMat()); m.castShadow = true; m.receiveShadow = true;
        if (st.sp) { const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(st.sp, 3)); sg.computeBoundingSphere(); SHADOW_GEO.set(m, sg); }
      });
      return { steps, mesh: () => m };
    },
    build(mat) { const b = api.buildSteps(1, mat); b.steps[0](); return b.mesh(); },
    // the same mesh cut into blocks of S metres (by where each triangle lies), so what is off screen is skipped: for a kit of hundreds of metres
    buildBlocks(S = 110, mat) {
      const m = api.build(mat); if (!m) return []; const g = m.geometry, L = g.userData.lod, big = L ? L[3] / 3 : 0; if ((L && !L[5]) || SHADOW_GEO.has(m)) return [m]; // big: the triangles that stay far away (detail) come first, in every block too
      const A = [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]].map(([k, n]) => [k, n, g.attributes[k].array]), P = A[0][2], T = P.length / 9, key = new Int32Array(T), size = new Map();
      for (let t = 0, i = 0; t < T; t++, i += 9) { const a = P[i], b = P[i + 3], c = P[i + 6], d = P[i + 2], e = P[i + 5], f = P[i + 8], long = Math.max(a, b, c) - Math.min(a, b, c) > S || Math.max(d, e, f) - Math.min(d, e, f) > S, k = long ? 1e9 : Math.floor((a + b + c) / 3 / S) * 4096 + Math.floor((d + e + f) / 3 / S); key[t] = k; // (a guard rail as long as the road goes into a mesh of its own)
        size.set(k, (size.get(k) || 0) + 1); }
      if (size.size < 2) return [m];
      const cut = new Map(); for (const [k, n] of size) cut.set(k, { at: 0, big: 0, a: A.map(([, d]) => new Float32Array(n * 3 * d)) });
      for (let t = 0; t < T; t++) { const c = cut.get(key[t]); for (let q = 0; q < 4; q++) { const n = A[q][1] * 3, src = A[q][2], dst = c.a[q]; for (let j = 0, s = t * n, e = c.at * n; j < n; j++) dst[e + j] = src[s + j]; } c.at++; if (t < big) c.big++; }
      return [...cut.values()].map((c) => { const b = new THREE.BufferGeometry(); A.forEach(([k, d], q) => b.setAttribute(k, new THREE.BufferAttribute(c.a[q], d))); b.computeBoundingSphere(); if (L && c.big && c.big < c.at) b.userData.lod = [0, c.at * 3, 0, c.big * 3, 0, L[5]]; const o = new THREE.Mesh(b, m.material); o.castShadow = o.receiveShadow = true; return o; });
    },
  };
  return api;
}
export function kitMat() { return once('kitMat', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.05 })); }

// lumpy canopy blob: an icosphere with its vertices pushed in and out (shared, so the trees cost one geometry)
export function blobGeo(seed = 1, detail = 1) {
  return once('blob' + seed + '_' + detail, () => {
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, r = rng(seed), seen = new Map();
    for (let i = 0; i < p.count; i++) {
      const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; if (!seen.has(k)) seen.set(k, 0.82 + r() * 0.32);
      const s = seen.get(k); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.9, p.getZ(i) * s);
    }
    const nr = g.attributes.normal; // soft shading: normals from the sphere direction, not the facets
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i) / 0.9, p.getZ(i)).normalize(); nr.setXYZ(i, v.x, v.y, v.z); }
    g.userData.jitter = 1; g.userData.canopy = true; if (detail > 1) g.userData.shadow = blobGeo(seed, 1); return g; // shadow: the kit's coarse caster (SHADOW_GEO)
  });
}

// ------------------------------------------------------------------ canal ripples (Klassiek water; Aero has its own in aeroworld.js)
export function rippleNormal() {
  return once('ripple', () => {
    const S = Math.round(256 * RES), rand = rng(41), N = fbm(S, rand, 3, 4), H = new Float32Array(S * S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] = Math.sin((x / S) * Math.PI * 8 + N[y * S + x] * 6) * 0.25 + N[y * S + x] * 0.6;
    const t = texFrom(normalCanvas(H, S, 1.6), 30, 1.6, false); return t;
  });
}
