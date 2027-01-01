// Neon Vice-style screen pass for three.js (Neon Vice renderer.js: bloom, colour grade, PS1 retro mode).
// The scene renders into an HDR target; neon and lights over the threshold bleed into a blurred bloom layer, then one
// full-screen pass adds the bloom, a little extra saturation and a vignette, and applies the renderer's tone mapping.
// Modes: 'enhanced' (default), 'retro' (low resolution, 15-bit colour with ordered dithering), 'simple' (plain render, cheapest).
import * as THREE from '../vendor/three.module.min.js';
import { defaultGfx, msaaSamples } from './mobile.js';

const KEY = 'spiceMasterEddy.gfx';
export const GFX_MODES = ['enhanced', 'retro', 'simple'];
export const GFX_LABEL = { enhanced: 'ENHANCED', retro: 'PS1 RETRO', simple: 'SIMPEL' };

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const BRIGHT = `uniform sampler2D tSrc; uniform float uTh; varying vec2 vUv;
void main(){ vec3 c = texture2D(tSrc, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float k = smoothstep(uTh, uTh + 0.6, l); gl_FragColor = vec4(c * k, 1.0); }`;
const BLUR = `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 0.227;
  c += (texture2D(tSrc, vUv + uDir * 1.385).rgb + texture2D(tSrc, vUv - uDir * 1.385).rgb) * 0.316;
  c += (texture2D(tSrc, vUv + uDir * 3.231).rgb + texture2D(tSrc, vUv - uDir * 3.231).rgb) * 0.070;
  gl_FragColor = vec4(c, 1.0); }`;
// Spotprent ink (2026-12-06): the world gets the same pen line as the caricature cast. Edges come from the depth buffer: 1/z is
// affine in the stored depth and flat on every plane, so its Laplacian is ~0 on walls, roads and roofs and spikes at silhouettes and
// creases. Lines are cumin-ink brown, thinner and lighter with distance, and fade out before the fog so far streets stay soft.
// contact shadows (2026-12-24, graphics overhaul): ambient occlusion from the same depth buffer, at half resolution. Position and face normal come back out
// of the depth, ten taps on a spiral (turned per pixel) look for geometry standing up within 0.7 m, and a depth-aware blur removes the grain. It seats
// people, cars, crates and walls on the ground where the sun's own shadow does not reach. Fades out with distance, off in SIMPEL and RETRO.
const AO = `uniform sampler2D tDepth; uniform vec2 uProj; uniform vec2 uTexel; uniform float uNear; uniform float uFar; varying vec2 vUv;
float vz(vec2 uv){ float d = texture2D(tDepth, uv).x; return uNear * uFar / (uFar - (uFar - uNear) * d); }
vec3 at(vec2 uv){ float z = vz(uv); return vec3((uv * 2.0 - 1.0) * uProj * z, -z); }
void main(){
  vec3 p = at(vUv); float z = -p.z; if (z > 90.0) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }
  vec3 r = at(vUv + vec2(uTexel.x, 0.0)) - p, l = p - at(vUv - vec2(uTexel.x, 0.0)), t = at(vUv + vec2(0.0, uTexel.y)) - p, b = p - at(vUv - vec2(0.0, uTexel.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(b.z) ? t : b)); // the nearer neighbour on each axis: no halo normals on edges
  float a = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), occ = 0.0;
  const float R = 0.7; vec2 rad = min(vec2(0.12), R / (z * 2.0 * uProj));
  for (int i = 0; i < 10; i++) {
    float k = (float(i) + 0.5) / 10.0, th = a + float(i) * 2.39996;
    vec3 v = at(vUv + vec2(cos(th), sin(th)) * rad * k) - p; float d2 = dot(v, v);
    occ += max(0.0, dot(v, n) - 0.012 - 0.0012 * z) / (d2 + 0.02) * max(0.0, 1.0 - d2 / (R * R)) * 0.42;
  }
  float ao = clamp(1.0 - occ / 10.0 * 3.4, 0.0, 1.0);
  gl_FragColor = vec4(mix(ao, 1.0, smoothstep(45.0, 90.0, z)), z / 128.0, 0.0, 1.0);
}`;
const AOBLUR = `uniform sampler2D tSrc; uniform vec2 uDir; varying vec2 vUv;
void main(){ vec2 c = texture2D(tSrc, vUv).rg; float s = c.r, w = 1.0;
  for (int i = 1; i <= 3; i++) for (int j = -1; j <= 1; j += 2) { vec2 q = texture2D(tSrc, vUv + uDir * float(i * j)).rg; float k = max(0.0, 1.0 - abs(q.g - c.g) * 128.0 / (0.25 + c.g * 4.0)) * (1.0 - float(i) * 0.2); s += q.r * k; w += k; }
  gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`;
const FINAL = `uniform sampler2D tScene; uniform sampler2D tAO; uniform float uAO; uniform sampler2D tBloom; uniform sampler2D tDepth; uniform float uBloom; uniform float uSat; uniform float uVig; uniform float uRetro;
uniform float uInk; uniform float uPaper; uniform vec2 uTexel; uniform float uNear; uniform float uFar; varying vec2 vUv;
float iz(vec2 uv){ float d = texture2D(tDepth, uv).x; return (uFar - (uFar - uNear) * d) / (uNear * uFar); }
float ink(){
  float c = iz(vUv); if (c <= 1.0 / uFar * 1.001) return 0.0; // sky / nothing drawn
  vec2 o = uTexel;
  float a = iz(vUv + vec2(o.x, 0.0)), b = iz(vUv - vec2(o.x, 0.0)), e = iz(vUv + vec2(0.0, o.y)), f = iz(vUv - vec2(0.0, o.y));
  float lap = abs(a + b + e + f - 4.0 * c) / c;               // creases and silhouettes
  float sil = max(max(abs(a - c), abs(b - c)), max(abs(e - c), abs(f - c))) / c; // depth jumps
  float z = 1.0 / c, fade = 1.0 - smoothstep(35.0, 110.0, z);
  return clamp(smoothstep(0.004, 0.022, lap) + smoothstep(0.03, 0.12, sil), 0.0, 1.0) * fade * uInk;
}
float bayer(vec2 p){ vec2 q = mod(floor(p), 4.0); int i = int(q.x + q.y * 4.0);
  float m[16]; m[0]=0.;m[1]=8.;m[2]=2.;m[3]=10.;m[4]=12.;m[5]=4.;m[6]=14.;m[7]=6.;m[8]=3.;m[9]=11.;m[10]=1.;m[11]=9.;m[12]=15.;m[13]=7.;m[14]=13.;m[15]=5.;
  for (int k = 0; k < 16; k++) if (k == i) return m[k] / 16.0; return 0.0; }
void main(){
  vec3 c = texture2D(tScene, vUv).rgb;
  if (uAO > 0.0) c *= mix(vec3(1.0), mix(vec3(0.30, 0.25, 0.26), vec3(1.0), texture2D(tAO, vUv).r), uAO);
  if (uInk > 0.0) { float k = ink(); c = mix(c, vec3(0.06, 0.04, 0.028) * (0.5 + 0.5 * c), k * 0.9); }
  c += texture2D(tBloom, vUv).rgb * uBloom;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat);
  c *= mix(vec3(0.985, 1.0, 1.02), vec3(1.03, 1.0, 0.955), smoothstep(0.02, 0.6, l)); c += vec3(0.008, 0.006, 0.004) * (1.0 - l); // Spice Master grade: saffron in the light, clear air in the shade (2026-12-24: the old one tinted everything yellow-brown)
  vec2 d = vUv - 0.5; c *= 1.0 - uVig * dot(d, d) * 1.5;
  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if (uInk > 0.0) { // newsprint grade: blacks lift to cumin ink, whites settle on cream paper, a fixed paper tooth
    vec3 g = gl_FragColor.rgb; float gl = dot(g, vec3(0.299, 0.587, 0.114));
    g = mix(vec3(gl), g, 0.92);
    g = mix(vec3(0.075, 0.058, 0.052), vec3(1.0, 0.985, 0.95), g);
    float p = fract(sin(dot(floor(gl_FragCoord.xy / uPaper), vec2(12.9898, 78.233))) * 43758.5453);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, g * (0.985 + p * 0.03), uInk);
  }
  if (uRetro > 0.5) { gl_FragColor.rgb = floor(gl_FragColor.rgb * 31.0 + bayer(gl_FragCoord.xy / 2.0)) / 31.0; }
}`;

const INK = (() => { try { const q = new URLSearchParams(location.search).get('ink'); if (q !== null) return +q; const v = localStorage.getItem('spiceMasterEddy.ink'); return v === null ? 1 : +v; } catch (e) { return 1; } })();
const AO_K = (() => { try { const q = new URLSearchParams(location.search).get('ao'); return q === null ? 1 : +q; } catch (e) { return 1; } })(); // ?ao=0 compares without
export const bootGfx = () => load(); // the graphics mode at boot: main.js asks for canvas antialiasing only when 'simple' draws straight to the screen (perf audit A4)
function load() { try { const m = localStorage.getItem(KEY); return GFX_MODES.includes(m) ? m : defaultGfx(); } catch (e) { return defaultGfx(); } } // phones start light (js/mobile.js)

export function createPost(renderer) {
  let mode = load();
  const opts = { type: THREE.HalfFloatType, depthBuffer: false };
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: msaaSamples() });
  rt.depthTexture = new THREE.DepthTexture(1, 1); rt.depthTexture.type = THREE.UnsignedIntType; // read by the ink pass (resolved from MSAA)
  const bA = new THREE.WebGLRenderTarget(1, 1, opts), bB = new THREE.WebGLRenderTarget(1, 1, opts);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), qs = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
  const mk = (fs, uniforms, toneMapped = false) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, toneMapped });
  const brightM = mk(BRIGHT, { tSrc: { value: null }, uTh: { value: 0.85 } });
  const blurM = mk(BLUR, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
  const finalM = mk(FINAL, { tScene: { value: rt.texture }, tBloom: { value: bA.texture }, uBloom: { value: 0.9 }, uSat: { value: INK > 0 ? 1.04 : 1.12 }, uVig: { value: 0.4 }, uRetro: { value: 0 },
    tDepth: { value: rt.depthTexture }, uInk: { value: INK }, uPaper: { value: 1 }, uTexel: { value: new THREE.Vector2() }, uNear: { value: 0.5 }, uFar: { value: 300 } }, true);
  const aoO = { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType }, aA = new THREE.WebGLRenderTarget(1, 1, aoO), aB = new THREE.WebGLRenderTarget(1, 1, aoO);
  const aoM = mk(AO, { tDepth: { value: rt.depthTexture }, uProj: { value: new THREE.Vector2() }, uTexel: { value: new THREE.Vector2() }, uNear: { value: 0.5 }, uFar: { value: 300 } });
  const aoBlurM = mk(AOBLUR, { tSrc: { value: null }, uDir: { value: new THREE.Vector2() } });
  Object.assign(finalM.uniforms, { tAO: { value: aB.texture }, uAO: { value: 1 } });
  let ao = true, sunK = 0;
  const size = new THREE.Vector2(); let w = 0, h = 0, m0 = '';
  function fit() {
    renderer.getDrawingBufferSize(size);
    if (size.x === w && size.y === h && mode === m0) return;
    w = size.x; h = size.y; m0 = mode;
    const retro = mode === 'retro', k = retro ? 1 / 3 : 1;
    rt.setSize(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)));
    rt.samples = retro ? 0 : msaaSamples();
    rt.texture.minFilter = rt.texture.magFilter = retro ? THREE.NearestFilter : THREE.LinearFilter; rt.texture.needsUpdate = true;
    const bw = Math.max(8, w >> 2), bh = Math.max(8, h >> 2); bA.setSize(bw, bh); bB.setSize(bw, bh);
    aA.setSize(Math.max(4, w >> 1), Math.max(4, h >> 1)); aB.setSize(Math.max(4, w >> 1), Math.max(4, h >> 1));
    finalM.uniforms.uRetro.value = retro ? 1 : 0;
    const px = retro ? 1 : Math.max(1.25, Math.min(2.2, renderer.getPixelRatio() * 1.1)); // line width ~1 css px
    finalM.uniforms.uTexel.value.set(px / rt.width, px / rt.height); finalM.uniforms.uPaper.value = Math.max(1, renderer.getPixelRatio());
  }
  // until every one of these materials has its program. renderer.compileAsync does the same, but throws in its timer, and then never answers, when a
  // material is disposed while it waits: the end of a raid, which clears its level behind the loading card. The card then sat out its full 6 s (2027-01-01)
  const compiled = (mats) => new Promise((done) => { const look = () => { for (const m of mats) { const p = renderer.properties.get(m).currentProgram; if (!p || p.isReady()) mats.delete(m); } if (mats.size) setTimeout(look, 10); else done(); }; setTimeout(look, 10); });
  function pass(mat, target) { quad.material = mat; renderer.setRenderTarget(target); renderer.render(qs, cam); }
  return {
    get mode() { return mode; },
    set mode(m) { if (!GFX_MODES.includes(m)) return; mode = m; try { localStorage.setItem(KEY, m); } catch (e) { /* settings are optional */ } },
    setAuto(m) { if (GFX_MODES.includes(m)) mode = m; }, // the auto graphics (js/mobile.js): not saved, so the player's own pick still wins later
    cycle() { this.mode = GFX_MODES[(GFX_MODES.indexOf(mode) + 1) % GFX_MODES.length]; return mode; },
    // compile every material in the scene for the target the next frame draws into, off the main thread where the browser
    // can (KHR_parallel_shader_compile); without it this still compiles, just in one go, as the first frame did. Capped at 25 s.
    async warm(scene, camera, target = null) { // target: the scene whose lights and fog count, when `scene` is only part of it
      if (mode === 'simple') renderer.setRenderTarget(null); else { fit(); renderer.setRenderTarget(rt); }
      try { await Promise.race([compiled(renderer.compile(scene, camera, target)), new Promise((r) => setTimeout(r, 25000))]); } finally { renderer.setRenderTarget(null); }
    },
    render(scene, camera) {
      if (mode === 'simple') { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      fit();
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      brightM.uniforms.uTh.value = 0.85 + 0.75 * Math.min(1, sunK / 3); // in full sun only real lights glow, not every white awning
      brightM.uniforms.tSrc.value = rt.texture; pass(brightM, bA);
      for (let i = 0; i < 2; i++) {
        blurM.uniforms.tSrc.value = bA.texture; blurM.uniforms.uDir.value.set(1.5 / bA.width, 0); pass(blurM, bB);
        blurM.uniforms.tSrc.value = bB.texture; blurM.uniforms.uDir.value.set(0, 1.5 / bA.height); pass(blurM, bA);
      }
      const doAO = ao && AO_K > 0 && mode === 'enhanced' && camera.isPerspectiveCamera; finalM.uniforms.uAO.value = doAO ? AO_K : 0;
      if (doAO) {
        const u = aoM.uniforms; u.uNear.value = camera.near; u.uFar.value = camera.far; u.uProj.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]); u.uTexel.value.set(1 / aA.width, 1 / aA.height); pass(aoM, aA);
        aoBlurM.uniforms.tSrc.value = aA.texture; aoBlurM.uniforms.uDir.value.set(1 / aA.width, 0); pass(aoBlurM, aB);
        aoBlurM.uniforms.tSrc.value = aB.texture; aoBlurM.uniforms.uDir.value.set(0, 1 / aA.height); pass(aoBlurM, aA); finalM.uniforms.tAO.value = aA.texture;
      }
      finalM.uniforms.uNear.value = camera.near; finalM.uniforms.uFar.value = camera.far;
      pass(finalM, null);
    },
    set sun(v) { sunK = v; }, // the sun's strength this frame (js/main.js)
    get ao() { return ao; }, set ao(v) { ao = !!v; }, // js/mobile.js switches it off on a struggling device
    get ink() { return finalM.uniforms.uInk.value; }, set ink(v) { finalM.uniforms.uInk.value = v; },
  };
}
