// The Map of Kaasland painted off the main thread (perf audit C10): paintKaasland() (js/kaasaerial.js) takes the best part of a
// second, and it ran in one go on the title screen and again on the first map open, freezing the menu or the PC desktop.
// Here it runs in a module Worker on an OffscreenCanvas; js/kaasaerial.js paintKaaslandAsync() posts the jobs and falls back to
// the main thread when this fails. paintKaasland and the modules it imports read a few page globals as they load (js/mobile.js:
// matchMedia, screen, document.documentElement for the device classes; canvases come from document.createElement), so the
// first job brings the page's values and they are stood in for here before the imports. The street plans depend on IS_PHONE:
// the worker checks it gets the same answer as the page, or the job fails and the page paints it itself.
let paint = null;
self.onmessage = async ({ data: d }) => {
  try {
    if (!paint) {
      const env = d.env;
      self.screen = env.screen; self.innerWidth = env.iw; self.innerHeight = env.ih;
      self.matchMedia = (q) => ({ matches: !!env.mq[q] });
      if (!('maxTouchPoints' in navigator)) { try { Object.defineProperty(navigator, 'maxTouchPoints', { value: env.mtp }); } catch (e) { /* only iPadOS-as-Mac reads it */ } }
      self.document = { documentElement: { classList: { toggle() {} } }, createElement: () => new OffscreenCanvas(1, 1) };
      const [{ paintKaasland }, { IS_PHONE }] = await Promise.all([import('./kaasaerial.js'), import('./mobile.js')]);
      if (IS_PHONE !== env.phone) throw new Error('IS_PHONE differs in the worker');
      paint = paintKaasland;
    }
    const cv = paint(d.opts);
    if (d.as === 'jpeg') self.postMessage({ id: d.id, out: await cv.convertToBlob({ type: 'image/jpeg', quality: 0.92 }) });
    else { const bm = cv.transferToImageBitmap(); self.postMessage({ id: d.id, out: bm }, [bm]); }
  } catch (e) { self.postMessage({ id: d.id, err: String(e && e.stack || e) }); }
};
