// De lucht (2026-12-09, Tristan: "sky must not be red, blue with clouds"). A dome round the camera: a Dutch sky going from deep
// blue overhead to a pale haze at the horizon, with cumulus clouds drifting by. It is drawn first, without depth, so everything
// stands in front of it. The weather, dusk and night still decide the light: the dome is tinted by how far scene.background
// has moved from the clear-day blue (js/kaasweer.js greys it for rain, oranges it at dusk, turns it navy at night), and the
// clouds thicken as the sky greys.
const BASE = 0x8fc2ea, HAZE = 0xd6e6f0; // the clear-day sky (scene.background) and the haze at the horizon (scene.fog)
export const SKY_BG = BASE, SKY_FOG = HAZE;
export function createSky(THREE, scene, R = 270) {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 512; const g = cv.getContext('2d'), W = cv.width, H = cv.height;
  let seed = 977; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const gr = g.createLinearGradient(0, 0, 0, H / 2); gr.addColorStop(0, '#3a78cc'); gr.addColorStop(0.55, '#5a9ade'); gr.addColorStop(0.88, '#86bbe8'); gr.addColorStop(0.97, '#bcd8ee'); gr.addColorStop(1, '#d6e6f0');
  g.fillStyle = gr; g.fillRect(0, 0, W, H / 2); g.fillStyle = '#d6e6f0'; g.fillRect(0, H / 2, W, H / 2);
  const puff = (x, y, r, a) => { for (const dx of [-W, 0, W]) { const c = g.createRadialGradient(x + dx, y, r * 0.15, x + dx, y, r); c.addColorStop(0, `rgba(255,255,255,${a})`); c.addColorStop(0.6, `rgba(250,252,255,${a * 0.75})`); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.beginPath(); g.arc(x + dx, y, r, 0, 7); g.fill(); } };
  const shade = (x, y, r) => { for (const dx of [-W, 0, W]) { const c = g.createRadialGradient(x + dx, y, 1, x + dx, y, r); c.addColorStop(0, 'rgba(160,175,198,.32)'); c.addColorStop(1, 'rgba(160,175,198,0)'); g.fillStyle = c; g.beginPath(); g.arc(x + dx, y, r, 0, 7); g.fill(); } }; // the grey belly
  for (let k = 0; k < 34; k++) { const y = 110 + rnd() * 128, x = rnd() * W, w = 18 + rnd() * 46 * ((y - 90) / 150); // cumulus: smaller towards the horizon, none near the top (the pole stretches them)
    for (let p = 0; p < 4; p++) shade(x + (rnd() - 0.5) * w * 1.4, y + w * 0.12, w * 0.45);
    for (let p = 0; p < 10; p++) puff(x + (rnd() - 0.5) * w * 1.7, y - rnd() * w * 0.4, w * (0.28 + rnd() * 0.3), 0.9); }
  for (let k = 0; k < 10; k++) { const x = rnd() * W, y = 70 + rnd() * 40; for (let p = 0; p < 6; p++) puff(x + p * 22 + rnd() * 10, y + rnd() * 6, 16 + rnd() * 14, 0.35); } // high thin streaks
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false, depthTest: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 20), mat); mesh.frustumCulled = false; mesh.renderOrder = -100; mesh.name = 'lucht'; scene.add(mesh);
  const base = new THREE.Color(BASE), tint = new THREE.Color(); let t = 0;
  function update(camera, dt = 0.016) {
    mesh.position.copy(camera.position); const s = Math.min(1, (camera.far * 0.8) / R); mesh.scale.setScalar(s);
    const bg = scene.background; mesh.visible = !!(bg && bg.isColor);
    if (!mesh.visible) return;
    tint.setRGB(Math.min(1.25, bg.r / base.r), Math.min(1.25, bg.g / base.g), Math.min(1.25, bg.b / base.b)); mat.color.copy(tint); // the weather's and the hour's sky
    t += dt; tex.offset.x = (t * 0.0012) % 1; // the clouds drift
  }
  return { mesh, update };
}
